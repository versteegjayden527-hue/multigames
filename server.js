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
const WEAPON_RULES = [{"damage": 19, "head": 2, "interval": 240, "pel": 1, "fall": [30, 60, 0.55]}, {"damage": 9, "head": 1.8, "interval": 60, "pel": 1, "fall": [20, 50, 0.4]}, {"damage": 12, "head": 2, "interval": 100, "pel": 1}, {"damage": 6, "head": 1.4, "interval": 900, "pel": 9, "fall": [4, 12, 0.12]}, {"damage": 50, "head": 2.6, "interval": 1500, "pel": 1}, {"damage": 34, "head": 2.2, "interval": 500, "pel": 1, "fall": [40, 80, 0.7]}, {"damage": 32, "head": 1, "interval": 450, "pel": 1}, null, null, null, {"damage": 36, "head": 1, "interval": 700, "pel": 1}, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null];
WEAPON_RULES.push(...[{"damage": 5, "head": 1.5, "interval": 75, "pel": 1, "fall": [3, 7, 0]}, {"damage": 22, "head": 1.5, "interval": 150, "pel": 1}, {"damage": 21, "head": 1.5, "interval": 190, "pel": 1}, {"damage": 28, "head": 1.5, "interval": 380, "pel": 1}, {"damage": 7, "head": 1.5, "interval": 750, "pel": 7, "fall": [3, 10, 0.12]}, {"damage": 9, "head": 1.5, "interval": 65, "pel": 1}, {"damage": 18, "head": 1.5, "interval": 300, "pel": 1}, {"damage": 13, "head": 1.5, "interval": 110, "pel": 1}, {"damage": 23, "head": 1, "interval": 330, "pel": 1}, {"damage": 35, "head": 1, "interval": 550, "pel": 1}, {"damage": 18, "head": 1, "interval": 180, "pel": 1}, {"damage": 43, "head": 1, "interval": 850, "pel": 1}, {"damage": 32, "head": 1, "interval": 650, "pel": 1}, {"damage": 25, "head": 1, "interval": 500, "pel": 1}, null, null, {"damage": 30, "head": 1.8, "interval": 250, "pel": 1}, {"damage": 37.5, "head": 1.7, "interval": 1000, "pel": 1}, {"damage": 50, "head": 1, "interval": 250, "pel": 1}, {"damage": 45, "head": 1, "interval": 600, "pel": 1}, {"damage": 8, "head": 1.5, "interval": 50, "pel": 1}, {"damage": 20, "head": 1.5, "interval": 600, "pel": 1}]);
const SHOOTER_KITS=[[1,2,3,4],[0,5],[6,9,10],[8,11]];
const EXTRA_WEAPONS=[{"id": 32, "n": "Flamethrower", "cat": 0, "base": 1, "color": 15164720, "dmg": 5, "rate": 0.075, "mag": 100, "res": 300, "reload": 2.5, "pel": 1, "kind": "flame", "auto": true, "head": 1.5, "reach": 0}, {"id": 33, "n": "Paintball Gun", "cat": 0, "base": 2, "color": 15224235, "dmg": 22, "rate": 0.15, "mag": 16, "res": 48, "reload": 2.4, "pel": 1, "kind": "paint", "auto": true, "head": 1.5, "reach": 0}, {"id": 34, "n": "Energy Rifle", "cat": 0, "base": 2, "color": 3595241, "dmg": 21, "rate": 0.19, "mag": 30, "res": 120, "reload": 1.8, "pel": 1, "kind": "energy", "auto": false, "head": 1.5, "reach": 0}, {"id": 35, "n": "Exogun", "cat": 1, "base": 5, "color": 10778869, "dmg": 28, "rate": 0.38, "mag": 6, "res": 30, "reload": 1.5, "pel": 1, "kind": "energy", "auto": false, "head": 1.5, "reach": 0}, {"id": 36, "n": "Shorty", "cat": 1, "base": 3, "color": 12174025, "dmg": 7, "rate": 0.75, "mag": 2, "res": 24, "reload": 1.5, "pel": 7, "kind": "shotgun", "auto": false, "head": 1.5, "reach": 0}, {"id": 37, "n": "Uzi", "cat": 1, "base": 1, "color": 5660272, "dmg": 9, "rate": 0.065, "mag": 24, "res": 120, "reload": 1.3, "pel": 1, "kind": "auto", "auto": true, "head": 1.5, "reach": 0}, {"id": 38, "n": "Daggers", "cat": 1, "base": 0, "color": 9560808, "dmg": 18, "rate": 0.3, "mag": 8, "res": 40, "reload": 1.1, "pel": 1, "kind": "throw", "auto": false, "head": 1.5, "reach": 0}, {"id": 39, "n": "Energy Pistols", "cat": 1, "base": 0, "color": 4453037, "dmg": 13, "rate": 0.11, "mag": 24, "res": 120, "reload": 1.6, "pel": 1, "kind": "energy", "auto": true, "head": 1.5, "reach": 0}, {"id": 40, "n": "Fists", "cat": 2, "base": 6, "color": 2450633, "dmg": 23, "rate": 0.33, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "melee", "auto": false, "head": 1, "reach": 2.15}, {"id": 41, "n": "Katana", "cat": 2, "base": 6, "color": 12109544, "dmg": 35, "rate": 0.55, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "dash", "auto": false, "head": 1, "reach": 2.15}, {"id": 42, "n": "Chainsaw", "cat": 2, "base": 7, "color": 16228923, "dmg": 18, "rate": 0.18, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "melee", "auto": true, "head": 1, "reach": 2.15}, {"id": 43, "n": "Battle Axe", "cat": 2, "base": 7, "color": 3705323, "dmg": 43, "rate": 0.85, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "melee", "auto": false, "head": 1, "reach": 2.15}, {"id": 44, "n": "Spear", "cat": 2, "base": 10, "color": 15591621, "dmg": 32, "rate": 0.65, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "dash", "auto": false, "head": 1, "reach": 2.6}, {"id": 45, "n": "Trowel", "cat": 2, "base": 7, "color": 9480122, "dmg": 25, "rate": 0.5, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "melee", "auto": false, "head": 1, "reach": 2.15}, {"id": 46, "n": "Jump Pad", "cat": 3, "base": 8, "color": 4241660, "dmg": 0, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "jump", "auto": false, "head": 1, "reach": 0}, {"id": 47, "n": "Satchel", "cat": 3, "base": 8, "color": 5602392, "dmg": 42, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "satchel", "auto": false, "head": 1, "reach": 0}, {"id": 48, "n": "Bow", "cat": 0, "base": 4, "color": 12090438, "dmg": 30, "rate": 0.25, "mag": 1, "res": 30, "reload": 0.19, "pel": 1, "kind": "charge", "auto": false, "head": 1.8, "reach": 0}, {"id": 49, "n": "Crossbow", "cat": 0, "base": 4, "color": 6863832, "dmg": 37.5, "rate": 1, "mag": 1, "res": 20, "reload": 1.15, "pel": 1, "kind": "bolt", "auto": false, "head": 1.7, "reach": 0}, {"id": 50, "n": "RPG", "cat": 0, "base": 3, "color": 6584888, "dmg": 50, "rate": 0.25, "mag": 1, "res": 17, "reload": 1.04, "pel": 1, "kind": "rocket", "auto": false, "head": 1, "reach": 0}, {"id": 51, "n": "Grenade Launcher", "cat": 0, "base": 3, "color": 14126643, "dmg": 45, "rate": 0.6, "mag": 6, "res": 24, "reload": 2.5, "pel": 1, "kind": "lob", "auto": false, "head": 1, "reach": 0}, {"id": 52, "n": "Minigun", "cat": 0, "base": 2, "color": 6056057, "dmg": 8, "rate": 0.05, "mag": 300, "res": 0, "reload": 99, "pel": 1, "kind": "spin", "auto": true, "head": 1.5, "reach": 0}, {"id": 53, "n": "Burst Rifle", "cat": 0, "base": 2, "color": 10211439, "dmg": 20, "rate": 0.6, "mag": 12, "res": 60, "reload": 1.6, "pel": 1, "kind": "burst", "auto": false, "head": 1.5, "reach": 0}, {"id": 54, "n": "Disruption", "cat": 0, "base": 2, "kind": "pulse", "color": 10577407, "dmg": 19, "rate": 0.17, "mag": 35, "res": 140, "reload": 1.5, "pel": 1, "auto": true, "head": 1.5, "reach": 0}, {"id": 55, "n": "Disruptor", "cat": 1, "base": 5, "kind": "pulse", "color": 14370559, "dmg": 24, "rate": 0.29, "mag": 16, "res": 64, "reload": 1.5, "pel": 1, "auto": true, "head": 1.5, "reach": 0}, {"id": 56, "n": "Flare Gun", "cat": 1, "base": 5, "kind": "flare", "color": 16737328, "dmg": 38, "rate": 0.85, "mag": 1, "res": 4, "reload": 1.5, "pel": 1, "auto": false, "head": 1.5, "reach": 0}, {"id": 57, "n": "Spray", "cat": 1, "base": 1, "kind": "paint", "color": 6941320, "dmg": 7, "rate": 0.065, "mag": 36, "res": 144, "reload": 1.5, "pel": 1, "auto": true, "head": 1.5, "reach": 0}, {"id": 58, "n": "Battle Rifle", "cat": 0, "base": 2, "kind": "rifle", "color": 15247421, "dmg": 25, "rate": 0.22, "mag": 20, "res": 80, "reload": 1.5, "pel": 1, "auto": false, "head": 1.5, "reach": 0}, {"id": 59, "n": "Bat", "cat": 2, "base": 7, "kind": "club", "color": 15318608, "dmg": 42, "rate": 0.7, "mag": 1, "res": 0, "reload": 99, "pel": 1, "auto": false, "head": 1, "reach": 2.2}, {"id": 60, "n": "Warpstone", "cat": 3, "base": 8, "kind": "warp", "color": 12473343, "dmg": 0, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "auto": false, "head": 1, "reach": 0}, {"id": 61, "n": "Grappling Hook", "cat": 3, "base": 8, "kind": "grapple", "color": 9791466, "dmg": 0, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "auto": false, "head": 1, "reach": 0}, {"id": 62, "n": "Holodome", "cat": 3, "base": 8, "kind": "dome", "color": 4771583, "dmg": 0, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "auto": false, "head": 1, "reach": 0}, {"id": 63, "n": "Freeze Ray", "cat": 3, "base": 8, "kind": "freeze", "color": 10480383, "dmg": 12, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "auto": false, "head": 1, "reach": 0}, {"id": 64, "n": "Grenade", "cat": 3, "base": 8, "kind": "grenade", "color": 6323535, "dmg": 46, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "auto": false, "head": 1, "reach": 0}, {"id": 65, "n": "Lightning Bolt", "cat": 3, "base": 8, "kind": "lightning", "color": 14478420, "dmg": 36, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "auto": false, "head": 1, "reach": 0}, {"id": 66, "n": "Subspace Tripmine", "cat": 3, "base": 8, "kind": "mine", "color": 16026361, "dmg": 40, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "auto": false, "head": 1, "reach": 0}, {"id": 67, "n": "Molotov", "cat": 3, "base": 8, "kind": "molotov", "color": 16746810, "dmg": 36, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "auto": false, "head": 1, "reach": 0}, {"id": 68, "n": "Energy Grenade", "cat": 3, "base": 8, "kind": "storm", "color": 6934527, "dmg": 32, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "auto": false, "head": 1, "reach": 0}, {"id": 69, "n": "Permafrost", "cat": 0, "base": 2, "kind": "ice", "color": 8775423, "dmg": 24, "rate": 0.24, "mag": 24, "res": 96, "reload": 1.5, "pel": 1, "auto": true, "head": 1.5, "reach": 0}, {"id": 70, "n": "Slingshot", "cat": 1, "base": 0, "kind": "sling", "color": 16436040, "dmg": 29, "rate": 0.48, "mag": 10, "res": 40, "reload": 1.5, "pel": 1, "auto": false, "head": 1.5, "reach": 0}];
for(const w of EXTRA_WEAPONS){
 SHOOTER_KITS[w.cat].push(w.id);
 if(w.id>=54||w.id===47)WEAPON_RULES[w.id]={damage:w.dmg,head:w.head,interval:Math.round(w.rate*1000),pel:1};
}
const combat=require('./shooters-rules.js');
for(const [id,r] of Object.entries(combat.weapons)){
 WEAPON_RULES[id]={damage:r.body,interval:r.interval*1000,pel:r.pellets};
}
const EXTRA_MELEE=Object.fromEntries(EXTRA_WEAPONS.filter(w=>w.cat===2).map(w=>[w.id,w.reach]));
const DEFAULT_KIT=[2,0,40,8];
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
    const roster = [...room.players.entries()].map(([id,p],i)=>{p.team=i%2;p.pose=null;p.lastPoseSeq=null;p.fieldCooldown={};p.smokeRound=0;p.hp=combat.maxHP;p.kit=DEFAULT_KIT.slice();p.utilityUsed=false;p.shieldUntil=0;p.color=p.team?0xe34b50:0x398bff;return {id,name:p.name,color:p.color,team:p.team};});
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
      scoped: !!state.scoped, invincible: socket.data.isAdmin && !!socket.data.adminTools?.invincible, spawnProt: clampNum(state.spawnProt, 0, 5),
      flashT: clampNum(state.flashT, 0, 1), vx: clampNum(state.vx,-40,40), vz: clampNum(state.vz,-40,40), onGround: state.onGround!==false, sliding: !!state.sliding,reloadT:clampNum(state.reloadT,0,5),vmKick:clampNum(state.vmKick,0,1)
    };
    room.players.get(socket.id).pose=safe;safe.team=room.players.get(socket.id).team;const peers=socket.to(room.code);(state.critical===true?peers:peers.volatile).emit("player-state",safe);
  });

  socket.on('shooter-field',(f={})=>{
    const room=rooms.get(socket.data.roomCode),p=room?.players.get(socket.id);
    if(!room?.started||room.roundOver||room.round!==f.round||!p?.pose||p.hp<=0||!p.kit.includes(f.weapon)||![54,55,68,69].includes(f.weapon))return;
    if(![f.x,f.y,f.z,f.yaw].every(Number.isFinite)||Math.hypot(f.x-p.pose.x,f.y-p.pose.y,f.z-p.pose.z)>36)return;
    if(f.weapon===68&&(!p.utilityUsed||p.smokeRound===room.round))return;
    if(f.weapon===68)p.smokeRound=room.round;
    if(f.weapon===54||f.weapon===69){p.fieldCooldown??={};if(Date.now()<(p.fieldCooldown[f.weapon]||0))return;p.fieldCooldown[f.weapon]=Date.now()+(f.weapon===54?30000:3000);}
    if(f.weapon===55&&Date.now()-(p.lastPortal||0)<190)return;
    p.lastPortal=Date.now();socket.to(room.code).emit('shooter-field',{round:room.round,weapon:f.weapon,slot:f.slot===1?1:0,x:f.x,y:f.y,z:f.z,yaw:f.yaw,owner:socket.id});
  });
  socket.on("use-utility", (d={})=>{
    const r=rooms.get(socket.data.roomCode),p=r?.players.get(socket.id);
    if(!r?.started||r.roundOver||!p||p.hp<=0||p.utilityUsed||!SHOOTER_KITS[3].includes(d.weapon)||!p.kit?.includes(d.weapon))return;
    p.utilityUsed=true;p.utilityWeapon=d.weapon;p.utilityTargets=new Set();if(d.weapon===8)p.hp=Math.min(combat.maxHP,p.hp+25);else if(d.weapon===9||d.weapon===62)p.shieldUntil=Date.now()+3000;else if(d.weapon===11)p.hornUntil=Date.now()+5000;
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
    if(targetSocket?.data.isAdmin&&targetSocket.data.adminTools?.invincible)return;
    const now = Date.now();
    const weapon = data.weapon;
    if(!Number.isInteger(weapon)||!WEAPON_RULES[weapon]||!attacker.kit?.includes(weapon))return;
    const rule = WEAPON_RULES[weapon];
    const utility=SHOOTER_KITS[3].includes(weapon);
    if(utility&&(!attacker.utilityUsed||attacker.utilityWeapon!==weapon||(!rule.damage&&weapon!==63)||attacker.utilityTargets.has(targetId)))return;
    const a=attacker.pose,b=target.pose;
    if(!a||!b)return;
    if(weapon!==35&&b.w===9&&SHOOTER_KITS.slice(0,2).some(g=>g.includes(weapon))){const dx=a.x-b.x,dz=a.z-b.z;if(-Math.sin(b.yaw)*dx-Math.cos(b.yaw)*dz>Math.hypot(dx,dz)*.45)return;}
    const dist=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
    if(weapon===32&&dist>10.5)return;
    if(SHOOTER_KITS[2].includes(weapon)){
      const reach={6:1.8,7:2.1,9:1.9,10:2.2,...EXTRA_MELEE}[weapon];
      if(dist>reach||Math.abs(a.y-b.y)>1.2)return;
      const dx=b.x-a.x,dz=b.z-a.z,flat=Math.hypot(dx,dz);
      if(flat>.001&&(-Math.sin(a.yaw)*dx-Math.cos(a.yaw)*dz)/flat<.45)return;
    }

    // Per-weapon cooldown prevents clients from inventing arbitrary fire rates.
    if(utility){attacker.utilityTargets.add(targetId);}
    else if([35,50,51].includes(weapon)&&data.impact){
      const o=data.impact,radius={35:1.75,50:4.48,51:3.36}[weapon];
      if(![o.x,o.y,o.z].every(Number.isFinite)||Math.hypot(o.x-b.x,o.y-b.y-.85,o.z-b.z)>radius+.9)return;
      const batches=attacker.blasts??={};let batch=batches[weapon];
      if(!batch||now-batch.at>=rule.interval*.9)batch=batches[weapon]={at:now,origin:o,targets:new Set()};
      if(batch.targets.has(targetId)||Math.hypot(o.x-batch.origin.x,o.y-batch.origin.y,o.z-batch.origin.z)>.2)return;
      batch.targets.add(targetId);socket.data.lastWeaponShotAt[weapon]=now;
    }else if (weapon === 3 || rule.pel>1) {
      const windows=socket.data.pelletWindows||(socket.data.pelletWindows={});
      let w=windows[weapon];if(!w||now-w.start>=rule.interval){w=windows[weapon]={start:now,count:0};}
      if(w.count>=(rule.pel||9))return;w.count++;
    } else {
      if (now - socket.data.lastWeaponShotAt[weapon] < rule.interval * 0.9) return;
      socket.data.lastWeaponShotAt[weapon] = now;
    }
    // The client may report hit location, but cannot choose its own damage value.
    const head=weapon===6?combat.behind(a,b):data.head===true;
    const damage=combat.damage(weapon,head,dist,data.charge);
    applyDamage(damage,head);
    if([32,56,67].includes(weapon)&&target.hp>0){
      const epoch=target.burnEpoch=(target.burnEpoch||0)+1, round=room.round,match=room.matchId;
      for(let tick=1;tick<=5;tick++)setTimeout(()=>{
        if(target.burnEpoch!==epoch||room.round!==round||room.matchId!==match||room.roundOver||!room.started||target.hp<=0||
           room.players.get(targetId)!==target||room.players.get(socket.id)!==attacker||Date.now()<(target.shieldUntil||0)||targetSocket?.data.adminTools?.invincible)return;
        applyDamage(5,false);
      },400*tick);
    }
    function applyDamage(damage,head){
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
      const matchId=room.matchId;if(!finished)setTimeout(()=>{if(!room.started||room.matchId!==matchId)return;room.round++;room.roundOver=false;room.protectUntil=Date.now()+1500;for(const p of room.players.values()){p.pose=null;p.lastPoseSeq=null;p.fieldCooldown={};p.smokeRound=0;p.hp=combat.maxHP;p.utilityUsed=false;p.shieldUntil=0;}io.to(room.code).emit('round-start',{round:room.round,score:room.score});},10000);
    }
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
