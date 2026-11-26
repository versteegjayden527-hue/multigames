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
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const COLORS = [0x2f7de1, 0xd9402f, 0x2fc4c4, 0xd98a2f];
// Damage/rate limits are enforced by the server, never accepted from the client.
// Weapon order must match WEAPONS in index.html.
const WEAPON_RULES = [
  { damage: 26, head: 2, interval: 240 }, // pistol
  { damage: 14, head: 1.8, interval: 65 }, // SMG
  { damage: 22, head: 2, interval: 100 }, // assault rifle
  { damage: 12, head: 1.4, interval: 900 }, // shotgun (per hit event)
  { damage: 80, head: 2.6, interval: 1200 }, // sniper
  { damage: 50, head: 2.2, interval: 500 } // revolver
];

app.use(express.static(__dirname, { extensions: ["html"] }));
app.get("/health", (_req, res) => res.json({ ok: true, rooms: rooms.size }));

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
io.on("connection", (socket) => {
  socket.data.roomCode = null;
  socket.data.lastHitAt = 0;
  socket.data.lastWeaponShotAt = Array(WEAPON_RULES.length).fill(0);
  socket.data.shotgunWindowStart = 0;
  socket.data.shotgunHitsInWindow = 0;
  socket.data.isAdmin = false;

  // Owner-only tools: password is checked on the server and never stored in the browser.
  socket.on("admin-login", (data = {}) => {
    if (!ADMIN_PASSWORD) return socket.emit("admin-login-result", { ok: false, message: "Admin is nog niet ingesteld. Voeg ADMIN_PASSWORD toe bij Environment op je hosting." });
    const supplied = Buffer.from(String(data.password || ""));
    const expected = Buffer.from(ADMIN_PASSWORD);
    const valid = supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
    if (!valid) return socket.emit("admin-login-result", { ok: false, message: "Onjuist adminwachtwoord." });
    socket.data.isAdmin = true;
    adminSessions.add(socket.id);
    socket.emit("admin-login-result", { ok: true, message: "Je bent ingelogd als eigenaar." });
  });

  socket.on("admin-list-players", () => {
    if (!socket.data.isAdmin || !adminSessions.has(socket.id)) return;
    const players = [];
    for (const [id, playerSocket] of io.sockets.sockets) {
      if (id === socket.id) continue;
      const room = rooms.get(playerSocket.data.roomCode);
      const player = room?.players.get(id);
      if (player) players.push({ id, name: player.name, room: room.code });
    }
    socket.emit("admin-player-list", players);
  });

  socket.on("admin-kick-player", (data = {}) => {
    if (!socket.data.isAdmin || !adminSessions.has(socket.id)) return;
    const targetId = String(data.id || "");
    const target = io.sockets.sockets.get(targetId);
    if (!target || targetId === socket.id) return socket.emit("admin-action-result", { message: "Speler niet gevonden." });
    target.emit("admin-kicked", { message: "Je bent door de eigenaar uit de game verwijderd." });
    leaveRoom(target);
    target.disconnect(true);
    socket.emit("admin-action-result", { message: "Speler verwijderd." });
    socket.emit("admin-player-list", [...io.sockets.sockets.values()].flatMap(s => {
      const room = rooms.get(s.data.roomCode);
      const player = room?.players.get(s.id);
      return player ? [{ id: s.id, name: player.name, room: room.code }] : [];
    }));
  });

  socket.on("admin-logout", () => {
    socket.data.isAdmin = false;
    adminSessions.delete(socket.id);
  });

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
    const weapon = Math.floor(clampNum(data.weapon, 0, WEAPON_RULES.length - 1));
    const rule = WEAPON_RULES[weapon];
    // Per-weapon cooldown prevents clients from inventing arbitrary fire rates.
    if (weapon === 3) {
      // A shotgun blast reports separate pellets; allow at most nine pellet hits
      // inside one 900 ms firing window.
      if (now - socket.data.shotgunWindowStart >= rule.interval) {
        socket.data.shotgunWindowStart = now;
        socket.data.shotgunHitsInWindow = 0;
      }
      if (socket.data.shotgunHitsInWindow >= 9) return;
      socket.data.shotgunHitsInWindow++;
    } else {
      if (now - socket.data.lastWeaponShotAt[weapon] < rule.interval * 0.9) return;
      socket.data.lastWeaponShotAt[weapon] = now;
    }
    // The client may report hit location, but cannot choose its own damage value.
    const head = data.head === true;
    const damage = weapon === 4 && head ? 200 : rule.damage * (head ? rule.head : 1);
    io.to(room.code).emit("player-hit", {
      attackerId: socket.id,
      targetId,
      damage,
      head,
      weapon
    });
  });

  socket.on("leave-room", () => {
    leaveRoom(socket);
    socket.emit("room-left");
  });
  socket.on("disconnect", () => { adminSessions.delete(socket.id); leaveRoom(socket); });
});
function clampNum(v, min, max) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min;
}

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Fred's Madness multiplayer server draait op poort ${PORT}`);
});
