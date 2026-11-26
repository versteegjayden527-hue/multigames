const express = require("express");
const http = require("http");
const path = require("path");
const crypto = require("crypto");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: true, methods: ["GET", "POST"] },
  pingInterval: 10000,
  pingTimeout: 20000
});

const PORT = process.env.PORT || 3000;
const rooms = new Map();
const adminSessions = new Set();
const loginAttempts = new Map();
const bannedAddresses = new Map();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const ADMIN_SIGNING_KEY = process.env.ADMIN_SIGNING_KEY || ADMIN_PASSWORD;
const COLORS = [0x2f7de1, 0xd9402f, 0x2fc4c4, 0xd98a2f];

app.use(express.json({ limit: "20kb" }));
app.use(express.static(__dirname, { extensions: ["html"] }));
app.get("/health", (_req, res) => res.json({ ok: true, rooms: rooms.size }));

// Owner-only server administration. The password is read only from Render
// environment variables; it is never sent to or embedded in the browser.
function requestAddress(req) {
  return String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "")
    .split(",")[0].trim();
}
function safeEqual(a, b) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function getAdminToken(req) {
  const header = String(req.headers.authorization || "");
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}
function requireAdmin(req, res, next) {
  const token = getAdminToken(req);
  if (!token || !adminSessions.has(token)) {
    return res.status(401).json({ error: "Niet ingelogd als eigenaar." });
  }
  next();
}
function adminPlayerList() {
  return [...io.sockets.sockets.values()].map(s => ({
    id: s.id,
    name: rooms.get(s.data.roomCode)?.players.get(s.id)?.name || "Speler",
    room: s.data.roomCode || ""
  }));
}
app.post("/api/admin/login", (req, res) => {
  if (!ADMIN_PASSWORD) return res.status(503).json({ error: "Admin is nog niet ingesteld. Voeg ADMIN_PASSWORD toe in Render." });
  const address = requestAddress(req);
  const now = Date.now();
  const attempt = loginAttempts.get(address) || { count: 0, until: 0 };
  if (attempt.until > now) return res.status(429).json({ error: "Te veel pogingen. Probeer later opnieuw." });
  if (!safeEqual(req.body?.password || "", ADMIN_PASSWORD)) {
    attempt.count += 1;
    if (attempt.count >= 6) { attempt.count = 0; attempt.until = now + 10 * 60 * 1000; }
    loginAttempts.set(address, attempt);
    return res.status(401).json({ error: "Onjuist wachtwoord." });
  }
  loginAttempts.delete(address);
  const token = crypto.randomBytes(32).toString("hex");
  adminSessions.add(token);
  res.json({ ok: true, token });
});
app.get("/api/admin/state", requireAdmin, (_req, res) => {
  res.json({ ok: true, players: adminPlayerList(), rooms: rooms.size });
});
app.post("/api/admin/kick", requireAdmin, (req, res) => {
  const target = io.sockets.sockets.get(String(req.body?.id || ""));
  if (!target) return res.status(404).json({ error: "Speler niet gevonden." });
  target.emit("room-error", { message: "Je bent door de eigenaar uit de server verwijderd." });
  target.disconnect(true);
  res.json({ ok: true });
});
app.post("/api/admin/ban", requireAdmin, (req, res) => {
  const target = io.sockets.sockets.get(String(req.body?.id || ""));
  if (!target) return res.status(404).json({ error: "Speler niet gevonden." });
  const address = String(target.handshake.headers["x-forwarded-for"] || target.handshake.address || "")
    .split(",")[0].trim();
  if (address) bannedAddresses.set(address, Date.now() + 24 * 60 * 60 * 1000);
  target.emit("room-error", { message: "Je bent tijdelijk geblokkeerd door de eigenaar." });
  target.disconnect(true);
  res.json({ ok: true, durationHours: 24 });
});

function cleanName(value) {
  return String(value || "Speler").replace(/[<>]/g, "").trim().slice(0, 18) || "Speler";
}
function code() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result;
  do {
    result = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  } while (rooms.has(result));
  return result;
}
function publicRoom(room) {
  return {
    code: room.code,
    visibility: room.visibility,
    count: room.players.size,
    hostName: room.players.get(room.hostId)?.name || "Host"
  };
}
function roomInfo(room, socketId) {
  return {
    code: room.code,
    visibility: room.visibility,
    hostId: room.hostId,
    isHost: room.hostId === socketId,
    players: [...room.players.entries()].map(([id, p]) => ({ id, name: p.name, color: p.color })),
    settings: room.settings
  };
}
function sendRoomUpdate(room) {
  io.to(room.code).emit("room-update", {
    ...roomInfo(room, room.hostId),
    isHost: false
  });
  const host = io.sockets.sockets.get(room.hostId);
  if (host) host.emit("room-update", roomInfo(room, room.hostId));
  for (const id of room.players.keys()) {
    if (id === room.hostId) continue;
    const s = io.sockets.sockets.get(id);
    if (s) s.emit("room-update", roomInfo(room, id));
  }
}
function leaveRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.roomCode = null;
  if (!room) return;
  room.players.delete(socket.id);
  io.to(code).emit("player-left", { id: socket.id });
  if (room.players.size === 0) {
    rooms.delete(code);
    return;
  }
  if (room.hostId === socket.id) room.hostId = room.players.keys().next().value;
  if (room.started) {
    room.started = false;
    io.to(code).emit("room-error", { message: "De host heeft de kamer verlaten. Maak een nieuw potje aan." });
  }
  for (const id of room.players.keys()) {
    const s = io.sockets.sockets.get(id);
    if (s) s.emit("room-update", roomInfo(room, id));
  }
}
function joinRoom(socket, room, name) {
  if (!room) return socket.emit("room-error", { message: "Kamer niet gevonden." });
  if (room.started) return socket.emit("room-error", { message: "Dit potje is al bezig." });
  if (room.players.size >= 4) return socket.emit("room-error", { message: "Deze kamer zit vol (maximaal 4 spelers)." });
  if (socket.data.roomCode) leaveRoom(socket);
  room.players.set(socket.id, { name: cleanName(name), color: COLORS[room.players.size % COLORS.length] });
  socket.data.roomCode = room.code;
  socket.join(room.code);
  socket.emit("room-joined", roomInfo(room, socket.id));
  for (const id of room.players.keys()) {
    const s = io.sockets.sockets.get(id);
    if (s) s.emit("room-update", roomInfo(room, id));
  }
}
io.use((socket, next) => {
  const address = String(socket.handshake.headers["x-forwarded-for"] || socket.handshake.address || "")
    .split(",")[0].trim();
  const until = bannedAddresses.get(address) || 0;
  if (until > Date.now()) return next(new Error("Je bent tijdelijk geblokkeerd."));
  if (until) bannedAddresses.delete(address);
  next();
});

io.on("connection", (socket) => {
  socket.data.roomCode = null;
  socket.data.lastHitAt = 0;

  socket.on("create-room", (data = {}) => {
    if (socket.data.roomCode) leaveRoom(socket);
    const room = {
      code: code(),
      visibility: data.visibility === "public" ? "public" : "private",
      hostId: socket.id,
      started: false,
      settings: {
        diff: ["easy", "normal", "hard"].includes(data.settings?.diff) ? data.settings.diff : "normal",
        limit: [10, 15, 25].includes(Number(data.settings?.limit)) ? Number(data.settings.limit) : 15
      },
      players: new Map()
    };
    rooms.set(room.code, room);
    joinRoom(socket, room, data.name);
    socket.emit("room-created", roomInfo(room, socket.id));
  });

  socket.on("join-room", (data = {}) => {
    joinRoom(socket, rooms.get(String(data.code || "").toUpperCase()), data.name);
  });

  socket.on("quick-join", (data = {}) => {
    const room = [...rooms.values()].find(r => r.visibility === "public" && !r.started && r.players.size < 4);
    if (!room) return socket.emit("room-error", { message: "Geen openbare kamer beschikbaar. Maak er zelf één aan." });
    joinRoom(socket, room, data.name);
  });

  socket.on("list-public-rooms", () => {
    socket.emit("public-rooms", [...rooms.values()]
      .filter(r => r.visibility === "public" && !r.started && r.players.size < 4)
      .map(publicRoom));
  });

  socket.on("start-match", (data = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id) return socket.emit("room-error", { message: "Alleen de host kan het potje starten." });
    if (room.players.size < 2) return socket.emit("room-error", { message: "Wacht tot er minstens één vriend meedoet." });
    room.started = true;
    room.settings = {
      diff: ["easy", "normal", "hard"].includes(data.settings?.diff) ? data.settings.diff : room.settings.diff,
      limit: [10, 15, 25].includes(Number(data.settings?.limit)) ? Number(data.settings.limit) : room.settings.limit
    };
    const roster = [...room.players.entries()].map(([id, p]) => ({ id, name: p.name, color: p.color }));
    io.to(room.code).emit("match-start", { code: room.code, players: roster, settings: room.settings });
  });

  socket.on("player-state", (state = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !room.started || !room.players.has(socket.id)) return;
    const safe = {
      id: socket.id,
      name: room.players.get(socket.id).name,
      x: clampNum(state.x, -60, 60), y: clampNum(state.y, 0, 35), z: clampNum(state.z, -60, 60),
      yaw: clampNum(state.yaw, -1000, 1000), pitch: clampNum(state.pitch, -2, 2),
      hp: clampNum(state.hp, 0, 100), alive: !!state.alive, w: Math.floor(clampNum(state.w, 0, 5)),
      kills: Math.floor(clampNum(state.kills, 0, 9999)), deaths: Math.floor(clampNum(state.deaths, 0, 9999)),
      cr: clampNum(state.cr, 0, 1), crouching: !!state.crouching, sprinting: !!state.sprinting,
      scoped: !!state.scoped, invincible: !!state.invincible, spawnProt: clampNum(state.spawnProt, 0, 5),
      flashT: clampNum(state.flashT, 0, 1)
    };
    socket.to(room.code).emit("player-state", safe);
  });

  socket.on("player-hit", (data = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !room.started || !room.players.has(socket.id)) return;
    const targetId = String(data.targetId || "");
    if (!room.players.has(targetId) || targetId === socket.id) return;
    const now = Date.now();
    if (now - socket.data.lastHitAt < 25) return;
    socket.data.lastHitAt = now;
    io.to(room.code).emit("player-hit", {
      attackerId: socket.id,
      targetId,
      damage: clampNum(data.damage, 0, 150),
      head: !!data.head,
      weapon: Math.floor(clampNum(data.weapon, 0, 5))
    });
  });

  socket.on("leave-room", () => {
    leaveRoom(socket);
    socket.emit("room-left");
  });
  socket.on("disconnect", () => leaveRoom(socket));
});
function clampNum(v, min, max) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min;
}

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Fred's Madness multiplayer server draait op poort ${PORT}`);
});
