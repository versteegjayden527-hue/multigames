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
const krillAdminTokens = new Map();
function revokeKrillAdmin(socket){ if(socket.data.krillAdminToken) krillAdminTokens.delete(socket.data.krillAdminToken); delete socket.data.krillAdminToken; }
function validKrillAdmin(token){ if(typeof token!=="string"||token.length!==64)return false; const id=krillAdminTokens.get(token); const owner=id&&io.sockets.sockets.get(id); return !!(owner?.connected&&owner.data.isAdmin&&adminSessions.has(id)&&owner.data.krillAdminToken===token); }
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const COLORS = [0x2f7de1, 0xd9402f, 0x2fc4c4, 0xd98a2f];
// Damage/rate limits are enforced by the server, never accepted from the client.
// Weapon order must match WEAPONS in index.html.
const WEAPON_RULES = [
  {
    "damage": 19,
    "head": 2,
    "interval": 240,
    "pel": 1,
    "fall": [
      30,
      60,
      0.55
    ]
  },
  {
    "damage": 10,
    "head": 1.8,
    "interval": 65,
    "pel": 1,
    "fall": [
      20,
      50,
      0.4
    ]
  },
  {
    "damage": 16,
    "head": 2,
    "interval": 100,
    "pel": 1
  },
  {
    "damage": 6,
    "head": 1.4,
    "interval": 900,
    "pel": 9,
    "fall": [
      4,
      12,
      0.12
    ]
  },
  {
    "damage": 70,
    "head": 2.6,
    "interval": 1200,
    "pel": 1
  },
  {
    "damage": 34,
    "head": 2.2,
    "interval": 500,
    "pel": 1,
    "fall": [
      40,
      80,
      0.7
    ]
  },
  {
    "damage": 32,
    "head": 1,
    "interval": 450,
    "pel": 1
  },
  {
    "damage": 45,
    "head": 1,
    "interval": 800,
    "pel": 1
  },
  null,
  null,
  {
    "damage": 36,
    "head": 1,
    "interval": 700,
    "pel": 1
  },
  null,
  {
    "damage": 14,
    "head": 1.8,
    "interval": 85,
    "pel": 1
  },
  {
    "damage": 18,
    "head": 1.9,
    "interval": 130,
    "pel": 1
  },
  {
    "damage": 24,
    "head": 2,
    "interval": 230,
    "pel": 1
  },
  {
    "damage": 13,
    "head": 1.6,
    "interval": 95,
    "pel": 1
  },
  {
    "damage": 11,
    "head": 1.6,
    "interval": 77,
    "pel": 1
  },
  {
    "damage": 9,
    "head": 1.7,
    "interval": 57,
    "pel": 1,
    "fall": [
      20,
      50,
      0.4
    ]
  },
  {
    "damage": 12,
    "head": 1.8,
    "interval": 87,
    "pel": 1,
    "fall": [
      20,
      50,
      0.4
    ]
  },
  {
    "damage": 8,
    "head": 1.6,
    "interval": 52,
    "pel": 1,
    "fall": [
      20,
      50,
      0.4
    ]
  },
  {
    "damage": 7,
    "head": 1.35,
    "interval": 720,
    "pel": 8,
    "fall": [
      4,
      12,
      0.12
    ]
  },
  {
    "damage": 10,
    "head": 1.3,
    "interval": 1100,
    "pel": 6,
    "fall": [
      4,
      12,
      0.12
    ]
  },
  {
    "damage": 48,
    "head": 1.7,
    "interval": 950,
    "pel": 1
  },
  {
    "damage": 54,
    "head": 1.65,
    "interval": 1600,
    "pel": 1
  },
  {
    "damage": 32,
    "head": 1.8,
    "interval": 400,
    "pel": 1
  },
  {
    "damage": 20,
    "head": 1.9,
    "interval": 190,
    "pel": 1
  },
  {
    "damage": 16,
    "head": 1.8,
    "interval": 180,
    "pel": 1,
    "fall": [
      30,
      60,
      0.55
    ]
  },
  {
    "damage": 13,
    "head": 1.7,
    "interval": 140,
    "pel": 1,
    "fall": [
      30,
      60,
      0.55
    ]
  },
  {
    "damage": 32,
    "head": 2,
    "interval": 400,
    "pel": 1
  },
  {
    "damage": 40,
    "head": 1.8,
    "interval": 650,
    "pel": 1,
    "fall": [
      30,
      60,
      0.55
    ]
  },
  {
    "damage": 8,
    "head": 1.6,
    "interval": 85,
    "pel": 1,
    "fall": [
      30,
      60,
      0.55
    ]
  },
  {
    "damage": 27,
    "head": 2,
    "interval": 320,
    "pel": 1
  }
];
const SHOOTER_KITS=[[1, 2, 3, 4, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25], [0, 5, 26, 27, 28, 29, 30, 31], [6, 7, 10], [8, 9, 11]];
const DEFAULT_KIT=[2,0,6,8];
const LOADOUT_MS=20000;

app.get("/vendor/three.min.js", (_req, res) => res.sendFile(path.join(path.dirname(require.resolve("three")), "three.min.js")));
require('./krillion-extra.cjs').register(app);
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
    count: room.players.size, capacity:2*(room.settings.teamSize||1),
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
    io.to(code).emit("room-error", { message: "Een speler heeft de wedstrijd verlaten. Start opnieuw.", reset: true });
  }
  for (const id of room.players.keys()) {
    const s = io.sockets.sockets.get(id);
    if (s) s.emit("room-update", roomInfo(room, id));
  }
}
function joinRoom(socket, room, name) {
  if (!room) return socket.emit("room-error", { message: "Kamer niet gevonden." });
  if (socket.data.roomCode === room.code && room.players.has(socket.id)) return socket.emit("room-joined", roomInfo(room, socket.id));
  if (room.started) return socket.emit("room-error", { message: "Dit potje is al bezig." });
  if (room.players.size >= 2*(room.settings.teamSize||1)) return socket.emit("room-error", { message: "Deze kamer zit vol (maximaal het gekozen aantal spelers)." });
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
const sideRooms=new Map();
io.on("connection", (socket) => {
 const info=r=>({code:r.code,host:r.host,started:r.started,visibility:r.visibility,members:[...r.members].map(([id,name])=>({id,name}))});
 const update=r=>io.to('side:'+r.code).emit('side-update',info(r));
 const sideLeave=()=>{const r=sideRooms.get(socket.data.sideCode);if(!r)return;socket.leave('side:'+r.code);r.members.delete(socket.id);socket.data.sideCode=null;io.to('side:'+r.code).emit('side-left',socket.id);if(!r.members.size)sideRooms.delete(r.code);else{if(r.host===socket.id)r.host=r.members.keys().next().value;update(r);}};
 socket.on('side-list',(d={})=>socket.emit('side-list',[...sideRooms.values()].filter(r=>r.mode===d.mode&&r.visibility==='public'&&r.members.size<6).map(info)));
 socket.on('side-join',(d={})=>{if(!['car','gun'].includes(d.mode))return;let r;if(d.code){r=sideRooms.get(String(d.code).trim().toUpperCase());if(!r||r.mode!==d.mode||r.members.size>=6)return socket.emit('side-error','Kamer niet gevonden of vol');}else{let c;do{c=crypto.randomBytes(3).toString('hex').toUpperCase();}while(sideRooms.has(c));r={code:c,mode:d.mode,host:socket.id,started:false,visibility:d.visibility==='public'?'public':'private',members:new Map()};sideRooms.set(c,r);}if(socket.data.sideCode===r.code)return;sideLeave();r.members.set(socket.id,cleanName(d.name));socket.data.sideCode=r.code;socket.join('side:'+r.code);socket.emit('side-joined',info(r));update(r);});
 socket.on('side-start',()=>{const r=sideRooms.get(socket.data.sideCode);if(!r||r.host!==socket.id||r.started)return;r.started=true;update(r);io.to('side:'+r.code).emit('side-start');});
 const gunRoom=()=>{const r=sideRooms.get(socket.data.sideCode);return r?.mode==='gun'&&r.started&&r.members.has(socket.id)?r:null;};
 const gunWorld=r=>{if(!r.world)r.world=Array.from({length:15},(_,id)=>({id,gen:0,x:-40+(id%5)*20,z:-35+Math.floor(id/5)*30,deadUntil:0}));return r.world;};
 socket.on('gun-sync',()=>{const r=gunRoom();if(r)socket.emit('gun-world',gunWorld(r));});
 socket.on('gun-kill',(d={})=>{const r=gunRoom();if(!r||!d)return;const n=gunWorld(r)[d.id];const pay={pistol:5,revolver:9,smg:4,ak:6,shotgun:6,sniper:25,granaat:12,rpg:18,minigun:3};if(!n||n.gen!==d.gen||n.deadUntil||!Object.hasOwn(pay,d.weapon))return;n.deadUntil=Date.now()+10000;io.to('side:'+r.code).emit('gun-killed',{id:n.id,gen:n.gen,pay:pay[d.weapon]*(d.head===true?2:1),head:d.head===true});setTimeout(()=>{if(sideRooms.get(r.code)!==r)return;n.gen++;n.deadUntil=0;io.to('side:'+r.code).emit('gun-world',r.world);},10000);});
 socket.on('side-leave',sideLeave);socket.on('disconnect',sideLeave);
 socket.on('side-state',(d={})=>{const r=sideRooms.get(socket.data.sideCode);if(!r||!r.started||!r.members.has(socket.id)||Date.now()-(socket.data.sideLast||0)<70)return;socket.data.sideLast=Date.now();socket.to('side:'+r.code).emit('side-state',{id:socket.id,name:r.members.get(socket.id),x:clampNum(d.x,-10000,10000),y:clampNum(d.y,-100,1000),z:clampNum(d.z,-10000,10000),yaw:clampNum(d.yaw,-100000,100000),score:clampNum(d.score,0,1e9),skin:Math.floor(clampNum(d.skin,0,9)),driving:d.driving===true});});

  socket.data.roomCode = null;
  socket.data.lastHitAt = 0;
  socket.data.lastWeaponShotAt = Array(WEAPON_RULES.length).fill(0);
  socket.data.shotgunWindowStart = 0;
  socket.data.shotgunHitsInWindow = 0;
  socket.data.isAdmin = false;socket.data.adminTools={};

  // Owner-only tools: password is checked on the server and never stored in the browser.
  socket.on("admin-login", (data = {}) => {
    if (!ADMIN_PASSWORD) return socket.emit("admin-login-result", { ok: false, message: "Admin is nog niet ingesteld. Voeg ADMIN_PASSWORD toe bij Environment op je hosting." });
    const supplied = Buffer.from(String(data.password || ""));
    const expected = Buffer.from(ADMIN_PASSWORD);
    const valid = supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
    if (!valid) {revokeKrillAdmin(socket);socket.data.isAdmin=false;socket.data.adminTools={};adminSessions.delete(socket.id);return socket.emit("admin-login-result", { ok: false, message: "Onjuist adminwachtwoord." });}
    socket.data.isAdmin = true;
    socket.data.adminTools={};
    adminSessions.add(socket.id);
    revokeKrillAdmin(socket);
    socket.data.krillAdminToken=crypto.randomBytes(32).toString("hex");
    krillAdminTokens.set(socket.data.krillAdminToken,socket.id);
    socket.emit("admin-login-result", { ok: true, krillAdminToken:socket.data.krillAdminToken, message: "Je bent ingelogd als eigenaar." });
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

  socket.on("admin-tools", (d={})=>{
    const authenticated=socket.data.isAdmin===true&&adminSessions.has(socket.id);
    if(!authenticated)return socket.emit("admin-tools-result",{ok:false,authenticated:false,message:"Log opnieuw in als eigenaar."});
    const room=rooms.get(socket.data.roomCode);
    if(room?.started&&room.visibility!=="private")return socket.emit("admin-tools-result",{ok:false,authenticated:true,flags:socket.data.adminTools,message:"Admin commands werken alleen in training en privékamers."});
    socket.data.adminTools={invincible:d?.invincible===true,fly:d?.fly===true,aimbot:d?.aimbot===true};
    socket.emit("admin-tools-result",{ok:true,authenticated:true,flags:socket.data.adminTools,message:"Admin commands bijgewerkt. Vliegen: 1 omhoog, 2 omlaag."});
  });
  socket.on("admin-logout", () => {
    revokeKrillAdmin(socket);
    socket.data.isAdmin = false;socket.data.adminTools={};
    adminSessions.delete(socket.id);
    socket.emit("admin-logout-result");
  });

  socket.on("create-room", (data = {}) => {
    if (socket.data.roomCode) leaveRoom(socket);
    const room = {
      code: code(),
      visibility: data.visibility === "public" ? "public" : "private",
      hostId: socket.id,
      started: false,
      settings: {
        teamSize: [1,2,3].includes(+data.settings?.teamSize)?+data.settings.teamSize:1,
        map: ["duel","yard","towers","neon","temple","castle"].includes(data.settings?.map) ? data.settings.map : "duel",
      diff: ["easy", "normal", "hard"].includes(data.settings?.diff) ? data.settings.diff : "normal",
        limit: [5, 10, 15, 25].includes(Number(data.settings?.limit)) ? Number(data.settings.limit) : 15
      },
      players: new Map()
    };
    rooms.set(room.code, room);
    joinRoom(socket, room, data.name);
    socket.emit("room-created", roomInfo(room, socket.id));
  });

  socket.on("join-room", (data = {}) => {
    joinRoom(socket, rooms.get(String(data.code || "").trim().toUpperCase()), data.name);
  });

  socket.on("quick-join", (data = {}) => {
    const room = [...rooms.values()].find(r => r.visibility === "public" && !r.started && r.players.size < 2*(r.settings.teamSize||1));
    if (!room) return socket.emit("room-error", { message: "Geen openbare kamer beschikbaar. Maak er zelf één aan." });
    joinRoom(socket, room, data.name);
  });

  socket.on("list-public-rooms", () => {
    socket.emit("public-rooms", [...rooms.values()]
      .filter(r => r.visibility === "public" && !r.started && r.players.size < 2*(r.settings.teamSize||1))
      .map(publicRoom));
  });

  socket.on("start-match", (data = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id) return socket.emit("room-error", { message: "Alleen de host kan het potje starten." });
    if (room.started || room.players.size !== 2*room.settings.teamSize) return socket.emit("room-error", { message: "Wacht tot beide teams volledig zijn." });
    room.started = true;
    room.matchId = (room.matchId || 0) + 1;
    room.settings = {
      teamSize:room.settings.teamSize,
      map: ["duel","yard","towers","neon","temple","castle"].includes(data.settings?.map) ? data.settings.map : "duel",
      diff: ["easy", "normal", "hard"].includes(data.settings?.diff) ? data.settings.diff : room.settings.diff,
      limit: [5, 10, 15, 25].includes(Number(data.settings?.limit)) ? Number(data.settings.limit) : room.settings.limit
    };
    room.score=[0,0];room.round=1;room.roundOver=true;room.choosingKit=true;
    const roster = [...room.players.entries()].map(([id,p],i)=>{p.team=i%2;p.pose=null;p.lastPoseSeq=null;p.hp=100;p.kit=DEFAULT_KIT.slice();p.utilityUsed=false;p.shieldUntil=0;p.color=p.team?0xe34b50:0x398bff;return {id,name:p.name,color:p.color,team:p.team};});
    room.protectUntil=Date.now()+LOADOUT_MS+1500;
    io.to(room.code).emit("match-start", { code: room.code, visibility: room.visibility, players: roster, settings: room.settings,loadoutMs:LOADOUT_MS });
    const matchId=room.matchId;
    setTimeout(()=>{if(!room.started||room.matchId!==matchId||rooms.get(room.code)!==room)return;
      room.choosingKit=false;room.roundOver=false;room.protectUntil=Date.now()+1500;
      for(const p of room.players.values()){p.pose=null;p.lastPoseSeq=null;}
      io.to(room.code).emit('round-start',{round:1,score:room.score,kits:Object.fromEntries([...room.players].map(([id,p])=>[id,p.kit]))});
    },LOADOUT_MS);
  });

  socket.on('shooter-kit',(d={})=>{
    const r=rooms.get(socket.data.roomCode),p=r?.players.get(socket.id),kit=d?.kit;
    if(!r?.started||!r.choosingKit||!p||!Array.isArray(kit)||kit.length!==4||!kit.every((w,i)=>Number.isInteger(w)&&SHOOTER_KITS[i].includes(w)))return;
    p.kit=kit.slice();
  });
  socket.on("player-state", (state = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !room.started || room.choosingKit || !room.players.has(socket.id)) return;
    if (!state || ![state.x,state.y,state.z,state.yaw,state.pitch].every(Number.isFinite)) return;
    if (state.round != null && state.round !== room.round) return;
    const player=room.players.get(socket.id);
    if (Number.isSafeInteger(state.seq) && player.lastPoseSeq != null && state.seq <= player.lastPoseSeq) return;
    if (Number.isSafeInteger(state.seq)) player.lastPoseSeq=state.seq;
    const safe = {
      id: socket.id, round: room.round, seq: Number.isSafeInteger(state.seq) ? state.seq : undefined,
      name: room.players.get(socket.id).name,
      x: clampNum(state.x, -60, 60), y: clampNum(state.y, 0, 35), z: clampNum(state.z, -60, 60),
      yaw: Math.atan2(Math.sin(state.yaw),Math.cos(state.yaw)), pitch: clampNum(state.pitch, -2, 2),
      hp: room.players.get(socket.id).hp, alive: room.players.get(socket.id).hp>0, w: player.kit?.includes(state.w)?state.w:(player.kit?.[0]??2),
      kills: Math.floor(clampNum(state.kills, 0, 9999)), deaths: Math.floor(clampNum(state.deaths, 0, 9999)),
      cr: clampNum(state.cr, 0, 1), crouching: !!state.crouching, sprinting: false,
      scoped: !!state.scoped, invincible: room.visibility==="private" && socket.data.isAdmin && !!socket.data.adminTools?.invincible, spawnProt: clampNum(state.spawnProt, 0, 5),
      flashT: clampNum(state.flashT, 0, 1), vx: clampNum(state.vx,-40,40), vz: clampNum(state.vz,-40,40), onGround: state.onGround!==false, sliding: !!state.sliding
    };
    room.players.get(socket.id).pose=safe;safe.team=room.players.get(socket.id).team;socket.to(room.code).emit("player-state", safe);
  });

  socket.on("use-utility", (d={})=>{
    const r=rooms.get(socket.data.roomCode),p=r?.players.get(socket.id);
    if(!r?.started||r.roundOver||!p||p.hp<=0||p.utilityUsed||![8,9,11].includes(d.weapon)||!p.kit?.includes(d.weapon))return;
    p.utilityUsed=true;if(d.weapon===8)p.hp=Math.min(100,p.hp+40);else if(d.weapon===9)p.shieldUntil=Date.now()+3000;else p.hornUntil=Date.now()+5000;
    io.to(r.code).emit('utility-result',{id:socket.id,weapon:d.weapon,hp:p.hp});
  });
  socket.on("player-hit", (data = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !room.started || !room.players.has(socket.id)||!data||data.round!==room.round) return;
    const targetId = String(data.targetId || "");
    if (!room.players.has(targetId) || targetId === socket.id || room.roundOver || Date.now()<room.protectUntil) return;
    const attacker=room.players.get(socket.id),target=room.players.get(targetId);
    if(attacker.team===target.team||attacker.hp<=0||target.hp<=0||Date.now()<(target.shieldUntil||0))return;
    const targetSocket=io.sockets.sockets.get(targetId);
    if(room.visibility==="private"&&targetSocket?.data.isAdmin&&targetSocket.data.adminTools?.invincible)return;
    const now = Date.now();
    const weapon = data.weapon;
    if(!Number.isInteger(weapon)||!WEAPON_RULES[weapon]||!attacker.kit?.includes(weapon))return;
    const rule = WEAPON_RULES[weapon];
    const a=attacker.pose,b=target.pose;
    if(!a||!b)return;
    const dist=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
    if([6,7,10].includes(weapon)){
      const reach={6:1.8,7:2.1,10:2.2}[weapon];
      if(dist>reach||Math.abs(a.y-b.y)>1.2)return;
      const dx=b.x-a.x,dz=b.z-a.z,flat=Math.hypot(dx,dz);
      if(flat>.001&&(-Math.sin(a.yaw)*dx-Math.cos(a.yaw)*dz)/flat<.45)return;
    }

    // Per-weapon cooldown prevents clients from inventing arbitrary fire rates.
    if (weapon === 3 || rule.pel>1) {
      const windows=socket.data.pelletWindows||(socket.data.pelletWindows={});
      let w=windows[weapon];if(!w||now-w.start>=rule.interval){w=windows[weapon]={start:now,count:0};}
      if(w.count>=(rule.pel||9))return;w.count++;
    } else {
      if (now - socket.data.lastWeaponShotAt[weapon] < rule.interval * 0.9) return;
      socket.data.lastWeaponShotAt[weapon] = now;
    }
    // The client may report hit location, but cannot choose its own damage value.
    const head = data.head === true;
    const damage = weapon === 4 && head ? 100 : rule.damage * (head ? rule.head : 1) * (rule.fall?Math.max(rule.fall[2],1-Math.max(0,dist-rule.fall[0])/rule.fall[1]):1);
    target.hp=Math.max(0,target.hp-damage);
    io.to(room.code).emit("player-hit", {
      attackerId: socket.id,
      targetId, round:room.round,
      damage, hp:target.hp,
      head,
      weapon
    });
    if([...room.players.values()].filter(p=>p.team===target.team).every(p=>p.hp<=0)){
      room.roundOver=true;const winner=attacker.team;room.score[winner]++;const finished=room.score[winner]>=5;
      io.to(room.code).emit('round-result',{winner,score:room.score,round:room.round,finished,breakMs:10000});
      const matchId=room.matchId;if(!finished)setTimeout(()=>{if(!room.started||room.matchId!==matchId)return;room.round++;room.roundOver=false;room.protectUntil=Date.now()+1500;for(const p of room.players.values()){p.pose=null;p.lastPoseSeq=null;p.hp=100;p.utilityUsed=false;p.shieldUntil=0;}io.to(room.code).emit('round-start',{round:room.round,score:room.score});},10000);
    }
  });

  socket.on("leave-room", () => {
    leaveRoom(socket);
    socket.emit("room-left");
  });
  socket.on("disconnect", () => { revokeKrillAdmin(socket);adminSessions.delete(socket.id); leaveRoom(socket); });
});
function clampNum(v, min, max) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min;
}

require("./krillion-race")(io,{validAdmin:validKrillAdmin});
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Fred's Madness multiplayer server draait op poort ${PORT}`);
});
