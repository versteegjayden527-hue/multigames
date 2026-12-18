const express = require("express");
const megaWorld = require("./fred-car-megaworld.js");
const http = require("http");
const path = require("path");
const crypto = require("crypto");
const { Server } = require("socket.io");
const {installPacketGuard}=require("./fred-packet-guard.cjs");
const {recordCarPose,forgetCarPose,installCarPunch}=require("./fred-car-foot.cjs");

if(process.env.FRED_STATE_FILE){const rel=path.relative(__dirname,path.resolve(process.env.FRED_STATE_FILE));if(!rel.startsWith(".."+path.sep)&&rel!=="..")throw Error("FRED_STATE_FILE must be outside public site directory");}
const store=require("./fred-store.cjs")();
const rankings=new Map(Object.entries(store.get("rankings",{})));
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: true, methods: ["GET", "POST"] },
  pingInterval: 10000,
  pingTimeout: 20000
});

const PORT = process.env.PORT || 3000;
const rooms = new Map();
const roomLocks=new Set();const lockedRoom=(game,code)=>roomLocks.has(game+":"+code);const unlockRemovedRoom=(game,code)=>roomLocks.delete(game+":"+code);
const adminSessions = new Set();
const krillAdminTokens = new Map();
function revokeKrillAdmin(socket){ if(socket.data.krillAdminToken) krillAdminTokens.delete(socket.data.krillAdminToken); delete socket.data.krillAdminToken; }
function validKrillAdmin(token){ if(typeof token!=="string"||token.length!==64)return false; const id=krillAdminTokens.get(token); const owner=id&&io.sockets.sockets.get(id); return !!(owner?.connected&&owner.data.isAdmin&&adminSessions.has(id)&&owner.data.krillAdminToken===token); }
// Only the new private owner credential is accepted; never expose it in static files.
const ADMIN_PASSWORD = process.env.FRED_OWNER_PASSWORD || "";
const ownerLoginAttempts = new Map();
function revokeOwner(socket){
  revokeKrillAdmin(socket);socket.data.isAdmin=false;socket.data.adminTools={};adminSessions.delete(socket.id);
}
function ownerLoginAllowed(socket){
  const now=Date.now(),key=socket.handshake.address||"unknown";
  for(const [k,v] of ownerLoginAttempts)if(v.until<=now)ownerLoginAttempts.delete(k);
  let a=ownerLoginAttempts.get(key);
  if(!a){if(ownerLoginAttempts.size>=10000)return false;a={count:0,until:now+60000};ownerLoginAttempts.set(key,a);}
  if(a.count>=8)return false;a.count++;return true;
}
const COLORS = [0x2f7de1, 0xd9402f, 0x2fc4c4, 0xd98a2f];
// Damage/rate limits are enforced by the server, never accepted from the client.
// Weapon order must match WEAPONS in index.html.
const WEAPON_RULES = [{"damage": 19, "head": 2, "interval": 240, "pel": 1, "fall": [30, 60, 0.55]}, {"damage": 9, "head": 1.8, "interval": 60, "pel": 1, "fall": [20, 50, 0.4]}, {"damage": 12, "head": 2, "interval": 100, "pel": 1}, {"damage": 6, "head": 1.4, "interval": 900, "pel": 9, "fall": [4, 12, 0.12]}, {"damage": 50, "head": 2.6, "interval": 1500, "pel": 1}, {"damage": 34, "head": 2.2, "interval": 500, "pel": 1, "fall": [40, 80, 0.7]}, {"damage": 32, "head": 1, "interval": 450, "pel": 1}, null, null, null, {"damage": 36, "head": 1, "interval": 700, "pel": 1}, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null];
WEAPON_RULES.push(...[{"damage": 5, "head": 1.5, "interval": 75, "pel": 1, "fall": [3, 7, 0]}, {"damage": 22, "head": 1.5, "interval": 150, "pel": 1}, {"damage": 21, "head": 1.5, "interval": 190, "pel": 1}, {"damage": 28, "head": 1.5, "interval": 380, "pel": 1}, {"damage": 7, "head": 1.5, "interval": 750, "pel": 7, "fall": [3, 10, 0.12]}, {"damage": 9, "head": 1.5, "interval": 65, "pel": 1}, {"damage": 18, "head": 1.5, "interval": 300, "pel": 1}, {"damage": 13, "head": 1.5, "interval": 110, "pel": 1}, {"damage": 23, "head": 1, "interval": 330, "pel": 1}, {"damage": 35, "head": 1, "interval": 550, "pel": 1}, {"damage": 18, "head": 1, "interval": 180, "pel": 1}, {"damage": 43, "head": 1, "interval": 850, "pel": 1}, {"damage": 32, "head": 1, "interval": 650, "pel": 1}, {"damage": 25, "head": 1, "interval": 500, "pel": 1}, null, null, {"damage": 30, "head": 1.8, "interval": 250, "pel": 1}, {"damage": 37.5, "head": 1.7, "interval": 1000, "pel": 1}, {"damage": 50, "head": 1, "interval": 250, "pel": 1}, {"damage": 45, "head": 1, "interval": 600, "pel": 1}, {"damage": 8, "head": 1.5, "interval": 50, "pel": 1}, {"damage": 20, "head": 1.5, "interval": 600, "pel": 1}]);
WEAPON_RULES[51].damage=40;
WEAPON_RULES[53].interval=85;
const SHOOTER_KITS=[[1,2,3,4],[0,5],[6,9,10],[8,11]];
const EXTRA_WEAPONS=[{"id": 32, "n": "Flamethrower", "cat": 0, "base": 1, "color": 15164720, "dmg": 5, "rate": 0.075, "mag": 100, "res": 300, "reload": 2.5, "pel": 1, "kind": "flame", "auto": true, "head": 1.5, "reach": 0}, {"id": 33, "n": "Paintball Gun", "cat": 0, "base": 2, "color": 15224235, "dmg": 22, "rate": 0.15, "mag": 16, "res": 48, "reload": 2.4, "pel": 1, "kind": "paint", "auto": true, "head": 1.5, "reach": 0}, {"id": 34, "n": "Energy Rifle", "cat": 0, "base": 2, "color": 3595241, "dmg": 21, "rate": 0.19, "mag": 30, "res": 120, "reload": 1.8, "pel": 1, "kind": "energy", "auto": false, "head": 1.5, "reach": 0}, {"id": 35, "n": "Exogun", "cat": 1, "base": 5, "color": 10778869, "dmg": 28, "rate": 0.38, "mag": 6, "res": 30, "reload": 1.5, "pel": 1, "kind": "energy", "auto": false, "head": 1.5, "reach": 0}, {"id": 36, "n": "Shorty", "cat": 1, "base": 3, "color": 12174025, "dmg": 7, "rate": 0.75, "mag": 2, "res": 24, "reload": 1.5, "pel": 7, "kind": "shotgun", "auto": false, "head": 1.5, "reach": 0}, {"id": 37, "n": "Uzi", "cat": 1, "base": 1, "color": 5660272, "dmg": 9, "rate": 0.065, "mag": 24, "res": 120, "reload": 1.3, "pel": 1, "kind": "auto", "auto": true, "head": 1.5, "reach": 0}, {"id": 38, "n": "Daggers", "cat": 1, "base": 0, "color": 9560808, "dmg": 18, "rate": 0.3, "mag": 8, "res": 40, "reload": 1.1, "pel": 1, "kind": "throw", "auto": false, "head": 1.5, "reach": 0}, {"id": 39, "n": "Energy Pistols", "cat": 1, "base": 0, "color": 4453037, "dmg": 13, "rate": 0.11, "mag": 24, "res": 120, "reload": 1.6, "pel": 1, "kind": "energy", "auto": true, "head": 1.5, "reach": 0}, {"id": 40, "n": "Fists", "cat": 2, "base": 6, "color": 2450633, "dmg": 23, "rate": 0.33, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "melee", "auto": false, "head": 1, "reach": 2.15}, {"id": 41, "n": "Katana", "cat": 2, "base": 6, "color": 12109544, "dmg": 35, "rate": 0.55, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "dash", "auto": false, "head": 1, "reach": 2.15}, {"id": 42, "n": "Chainsaw", "cat": 2, "base": 6, "color": 16228923, "dmg": 18, "rate": 0.18, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "melee", "auto": true, "head": 1, "reach": 2.15}, {"id": 43, "n": "Battle Axe", "cat": 2, "base": 6, "color": 3705323, "dmg": 43, "rate": 0.85, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "melee", "auto": false, "head": 1, "reach": 2.15}, {"id": 44, "n": "Spear", "cat": 2, "base": 10, "color": 15591621, "dmg": 32, "rate": 0.65, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "dash", "auto": false, "head": 1, "reach": 2.6}, {"id": 45, "n": "Trowel", "cat": 2, "base": 6, "color": 9480122, "dmg": 25, "rate": 0.5, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "melee", "auto": false, "head": 1, "reach": 2.15}, {"id": 46, "n": "Jump Pad", "cat": 3, "base": 8, "color": 4241660, "dmg": 0, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "jump", "auto": false, "head": 1, "reach": 0}, {"id": 47, "n": "Satchel", "cat": 3, "base": 8, "color": 5602392, "dmg": 0, "rate": 1, "mag": 1, "res": 0, "reload": 99, "pel": 1, "kind": "jump", "auto": false, "head": 1, "reach": 0}, {"id": 48, "n": "Bow", "cat": 0, "base": 4, "color": 12090438, "dmg": 30, "rate": 0.25, "mag": 1, "res": 30, "reload": 0.19, "pel": 1, "kind": "charge", "auto": false, "head": 1.8, "reach": 0}, {"id": 49, "n": "Crossbow", "cat": 0, "base": 4, "color": 6863832, "dmg": 37.5, "rate": 1, "mag": 1, "res": 20, "reload": 1.15, "pel": 1, "kind": "bolt", "auto": false, "head": 1.7, "reach": 0}, {"id": 50, "n": "RPG", "cat": 0, "base": 3, "color": 6584888, "dmg": 50, "rate": 0.25, "mag": 1, "res": 17, "reload": 1.04, "pel": 1, "kind": "rocket", "auto": false, "head": 1, "reach": 0}, {"id": 51, "n": "Grenade Launcher", "cat": 0, "base": 3, "color": 14126643, "dmg": 45, "rate": 0.6, "mag": 6, "res": 24, "reload": 2.5, "pel": 1, "kind": "lob", "auto": false, "head": 1, "reach": 0}, {"id": 52, "n": "Minigun", "cat": 0, "base": 2, "color": 6056057, "dmg": 8, "rate": 0.05, "mag": 300, "res": 0, "reload": 99, "pel": 1, "kind": "spin", "auto": true, "head": 1.5, "reach": 0}, {"id": 53, "n": "Burst Rifle", "cat": 0, "base": 2, "color": 10211439, "dmg": 20, "rate": 0.6, "mag": 12, "res": 60, "reload": 1.6, "pel": 1, "kind": "burst", "auto": false, "head": 1.5, "reach": 0}];
for(const w of EXTRA_WEAPONS)SHOOTER_KITS[w.cat].push(w.id);
const EXTRA_MELEE=Object.fromEntries(EXTRA_WEAPONS.filter(w=>w.cat===2).map(w=>[w.id,w.reach]));
const DEFAULT_KIT=[2,0,40,8];
const LOADOUT_MS=20000;
const MAP_IDS=['duel','yard','towers','neon','temple','castle'];
const mapVotes=r=>Object.fromEntries(MAP_IDS.map(m=>[m,[...(r.mapVotes||new Map()).entries()].filter(([id,v])=>v===m&&r.players.has(id)).length]));
function winningMap(r,fallback){const votes=mapVotes(r),max=Math.max(...Object.values(votes));return max===0?fallback: votes[fallback]===max?fallback:MAP_IDS.find(m=>votes[m]===max);}
const ratingOf=s=>s?.data.rating??1000;
const saveRankings=()=>store.set("rankings",Object.fromEntries(rankings));
function rankBoard(){return [...rankings.values()].filter(x=>x.games>0).sort((a,b)=>b.rating-a.rating).slice(0,50).map(({name,rating,games})=>({name,rating,games}));}
app.get("/api/fred-ranked",(_req,res)=>res.json(rankBoard()));


app.get("/vendor/three.min.js", (_req, res) => res.sendFile(path.join(path.dirname(require.resolve("three")), "three.min.js")));
require('./krillion-extra.cjs').register(app);
// Do not serve backend implementation or dependency manifests as public files.
app.use((req,res,next)=>{let pathname;try{pathname=decodeURIComponent(req.path);}catch{return res.sendStatus(400);}if(/(?:^|\/)(?:server\.js|package(?:-lock)?\.json)$/i.test(pathname)||/\.cjs$/i.test(pathname))return res.sendStatus(404);next();});
require("./fred-regions-online.cjs")(io,app,__dirname);
app.use("/fred-ai", (_req,res)=>res.sendStatus(404));
// Hairball Arena — independent routes and physics; keep the other games.
app.use("/hairball", require("./hairball/route.cjs"));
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
const capacity=room=>room.settings.format==="ffa3"?3:2*(room.settings.teamSize||1);
const canUseShooterAdmin=(room,socket)=>!!(socket?.data.isAdmin&&adminSessions.has(socket.id)&&!room?.ranked);
const matchFormat=room=>room.settings.format==="ffa3"?"1v1v1":`${room.settings.teamSize||1}v${room.settings.teamSize||1}`;
function publicRoom(room) {
  return {
    code: room.code,
    visibility: room.visibility,
    count: room.players.size, capacity:capacity(room), format:matchFormat(room),
    hostName: room.players.get(room.hostId)?.name || "Host", ranked:!!room.ranked
  };
}
function roomInfo(room, socketId) {
  return {
    code: room.code,
    visibility: room.visibility,
    hostId: room.hostId,
    isHost: room.hostId === socketId,
    players: [...room.players.entries()].map(([id, p]) => ({ id, name: p.name, color: p.color })),
    settings: room.settings,capacity:capacity(room),format:matchFormat(room),eventMode:room.eventMode||"normal", mapVotes:mapVotes(room), ranked:!!room.ranked, started:room.started, rating:ratingOf(io.sockets.sockets.get(socketId))
  };
}
function sendRoomUpdate(room) {
  const host = io.sockets.sockets.get(room.hostId);
  if (host) host.emit("room-update", roomInfo(room, room.hostId));
  for (const id of room.players.keys()) {
    if (id === room.hostId) continue;
    const s = io.sockets.sockets.get(id);
    if (s) s.emit("room-update", roomInfo(room, id));
  }
}
function abortShooterStart(room,message){room.started=false;room.choosingKit=false;room.roundOver=true;room.matchId=(room.matchId||0)+1;room.readyPlayers=new Set();io.to(room.code).emit('room-error',{message,reset:true});sendRoomUpdate(room);}
function leaveRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.roomCode = null;
  if (!room) return;
  room.players.delete(socket.id);room.mapVotes?.delete(socket.id);
  io.to(code).emit("player-left", { id: socket.id });
  if (room.players.size === 0) {
    rooms.delete(code);unlockRemovedRoom("shooters",code);
    return;
  }
  if (room.hostId === socket.id) room.hostId = room.players.keys().next().value;
  if (room.started) {
    abortShooterStart(room,"Een speler heeft de wedstrijd verlaten. Start opnieuw.");
    return;
  }
  for (const id of room.players.keys()) {
    const s = io.sockets.sockets.get(id);
    if (s) s.emit("room-update", roomInfo(room, id));
  }
}
function joinRoom(socket, room, name) {
  if(typeof name!=="string"||!name.replace(/[<>]/g,"").trim())return socket.emit("room-error",{message:"Vul eerst je naam in."});
  if (!room) return socket.emit("room-error", { message: "Kamer niet gevonden." });
  if (socket.data.roomCode === room.code && room.players.has(socket.id)) return socket.emit("room-joined", roomInfo(room, socket.id));
  if (lockedRoom("shooters",room.code))return socket.emit("room-error",{message:"Deze kamer is gesloten door de admin."});
  if (room.started) return socket.emit("room-error", { message: "Dit potje is al bezig." });
  if (room.players.size >= capacity(room)) return socket.emit("room-error", { message: "Deze kamer zit vol (maximaal het gekozen aantal spelers)." });
  if (socket.data.roomCode) leaveRoom(socket);
  if(!room.hostId)room.hostId=socket.id;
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
const CAR_ROUTE=[[0,0],[40,0],[40,40],[0,40],[0,0]];
function raceView(r){return {startAt:r.race.startAt,route:CAR_ROUTE,players:[...r.members].map(([id,name])=>({id,name,checkpoint:r.race.progress.get(id)?.checkpoint||0,ms:r.race.progress.get(id)?.ms??null}))};}

io.on("connection", (socket) => {
 installPacketGuard(socket);
 require("./fred-car-event.cjs")(io,sideRooms,socket);
 installCarPunch(io,sideRooms,socket);require("./fred-car-shot.cjs")(io,sideRooms,socket);
 const info=r=>({code:r.code,host:r.host,started:r.started,visibility:r.visibility,...(r.mode==='car'?{noPolice:r.noPolice===true}:{}),members:[...r.members].map(([id,name])=>({id,name}))});
 const update=r=>io.to('side:'+r.code).emit('side-update',info(r));
 const sideLeave=()=>{const r=sideRooms.get(socket.data.sideCode);if(!r)return;socket.leave('side:'+r.code);r.members.delete(socket.id);forgetCarPose(r,socket.id);socket.data.sideCode=null;socket.data.sideLast=0;io.to('side:'+r.code).emit('side-left',socket.id);if(!r.members.size){sideRooms.delete(r.code);unlockRemovedRoom(r.mode,r.code);}else{if(r.host===socket.id)r.host=r.members.keys().next().value;update(r);}};
 socket.on('side-list',(d={})=>socket.emit('side-list',[...sideRooms.values()].filter(r=>r.mode===d.mode&&r.visibility==='public'&&!lockedRoom(r.mode,r.code)&&r.members.size<6).map(info)));
 socket.on('side-join',(d={})=>{if(typeof d.name!=='string'||!d.name.replace(/[<>]/g,'').trim())return socket.emit('side-error','Vul eerst je naam in.');if(!['car','gun'].includes(d.mode))return;if(!d.code&&sideRooms.size>=1000)return socket.emit('side-error','Kamerlimiet bereikt');let r;if(d.code){r=sideRooms.get(String(d.code).trim().toUpperCase());if(!r||r.mode!==d.mode||r.members.size>=6)return socket.emit('side-error','Kamer niet gevonden of vol');}else{let c;do{c=crypto.randomBytes(3).toString('hex').toUpperCase();}while(sideRooms.has(c));r={code:c,mode:d.mode,host:socket.id,started:false,visibility:d.visibility==='public'?'public':'private',...(d.mode==='car'?{noPolice:d.noPolice===true}:{}),members:new Map()};sideRooms.set(c,r);}if(socket.data.sideCode===r.code)return;if(lockedRoom(r.mode,r.code))return socket.emit('side-error','Deze kamer is gesloten door de admin.');sideLeave();r.members.set(socket.id,cleanName(d.name));socket.data.sideCode=r.code;socket.join('side:'+r.code);socket.emit('side-joined',info(r));if(r.race)socket.emit('car-race',raceView(r));update(r);});
 socket.on('car-race-start',()=>{const r=sideRooms.get(socket.data.sideCode);if(r?.mode!=='car'||!r.started||r.host!==socket.id||r.members.size<2)return;const now=Date.now();if(r.race&&now-r.race.startAt<180000&&[...r.members.keys()].some(id=>r.race.progress.get(id)?.ms==null))return;r.race={startAt:now+5000,progress:new Map()};io.to('side:'+r.code).emit('car-race',raceView(r));});
 socket.on('car-police-setting',(d={})=>{const r=sideRooms.get(socket.data.sideCode);if(r?.mode!=='car'||r.started||r.host!==socket.id||!r.members.has(socket.id)||typeof d.off!=='boolean')return;r.noPolice=d.off;update(r);});
 socket.on('side-start',()=>{const r=sideRooms.get(socket.data.sideCode);if(!r||r.host!==socket.id||r.started)return;r.started=true;update(r);io.to('side:'+r.code).emit('side-start');});
 const driftView=r=>({endAt:r.drift.endAt,players:[...r.members].map(([id,name])=>({id,name,score:Math.round(r.drift.scores.get(id)||0)})).sort((a,b)=>b.score-a.score)});
 socket.on('car-drift-start',()=>{const r=sideRooms.get(socket.data.sideCode);if(r?.mode!=='car'||!r.started||r.host!==socket.id||r.members.size<2||r.drift?.endAt>Date.now())return;r.drift={endAt:Date.now()+60000,scores:new Map(),last:new Map()};io.to('side:'+r.code).emit('car-drift',driftView(r));setTimeout(()=>{if(sideRooms.get(r.code)===r&&r.drift.endAt<=Date.now())io.to('side:'+r.code).emit('car-drift',driftView(r));},60000);});
 const gunRoom=()=>{const r=sideRooms.get(socket.data.sideCode);return r?.mode==='gun'&&r.started&&r.members.has(socket.id)?r:null;};
 const gunWorld=r=>{if(!r.world)r.world=Array.from({length:15},(_,id)=>({id,gen:0,x:-40+(id%5)*20,z:-35+Math.floor(id/5)*30,deadUntil:0}));return r.world;};
 socket.on('gun-boss-start',()=>{const r=gunRoom();if(!r||r.host!==socket.id)return;const world=gunWorld(r);if(world[15])return;const gen=r.bossGen=(r.bossGen||0)+1;world[15]={id:15,gen,x:-20,z:-20,deadUntil:0,boss:true,hp:20};r.bossHits=new Map();io.to('side:'+r.code).emit('gun-world',world);});
 socket.on('gun-sync',()=>{const r=gunRoom();if(r)socket.emit('gun-world',gunWorld(r));});
 socket.on('gun-kill',(d={})=>{const r=gunRoom();if(!r||!d||!Number.isInteger(d.id)||d.id<0||d.id>15||!Number.isInteger(d.gen))return;const n=gunWorld(r)[d.id];const pay={pistol:5,revolver:9,smg:4,ak:6,shotgun:6,sniper:25,granaat:12,rpg:18,minigun:3};if(!n||n.gen!==d.gen||n.deadUntil||!Object.hasOwn(pay,d.weapon))return;if(n.boss){const now=Date.now();if(now-(socket.data.lastBossHit||0)<100)return;socket.data.lastBossHit=now;const damage=d.head===true?2:1;n.hp=Math.max(0,n.hp-damage);r.bossHits.set(socket.id,(r.bossHits.get(socket.id)||0)+damage);io.to('side:'+r.code).emit('gun-boss-hp',{hp:n.hp});if(n.hp>0)return;n.deadUntil=now+10000;for(const [id] of r.bossHits){if(r.members.has(id))io.sockets.sockets.get(id)?.emit('gun-boss-reward',{pay:200});}io.to('side:'+r.code).emit('gun-killed',{killerId:socket.id,id:n.id,gen:n.gen,pay:0,head:d.head===true});setTimeout(()=>{if(sideRooms.get(r.code)!==r||r.world[15]!==n)return;r.world.pop();io.to('side:'+r.code).emit('gun-world',r.world);},10000);return;}n.deadUntil=Date.now()+10000;io.to('side:'+r.code).emit('gun-killed',{killerId:socket.id,id:n.id,gen:n.gen,pay:pay[d.weapon]*(d.head===true?2:1),head:d.head===true});setTimeout(()=>{if(sideRooms.get(r.code)!==r)return;n.gen++;n.deadUntil=0;io.to('side:'+r.code).emit('gun-world',r.world);},10000);});
 socket.on('side-leave',sideLeave);socket.on('disconnect',sideLeave);
 socket.on('side-state',(d={})=>{const r=sideRooms.get(socket.data.sideCode);if(!r||!r.started||!r.members.has(socket.id)||!d||![d.x,d.y,d.z,d.yaw].every(Number.isFinite)||Date.now()-(socket.data.sideLast||0)<70)return;socket.data.sideLast=Date.now();if(r.mode==='car'&&r.drift?.endAt>Date.now()&&Number.isFinite(d.x)&&Number.isFinite(d.z)){const now=Date.now(),prev=r.drift.last.get(socket.id);r.drift.last.set(socket.id,{x:d.x,z:d.z,t:now,drifting:d.drifting===true});if(prev&&d.driving===true&&d.drifting===true&&prev.drifting){const dt=(now-prev.t)/1000,dist=Math.hypot(d.x-prev.x,d.z-prev.z);if(dt>0&&dt<1&&dist>=dt*3&&dist<=dt*120){r.drift.scores.set(socket.id,(r.drift.scores.get(socket.id)||0)+dist);io.to('side:'+r.code).emit('car-drift',driftView(r));}}}if(r.mode==='car'&&r.race&&Date.now()>=r.race.startAt&&Date.now()-r.race.startAt<=180000&&d.driving===true&&Number.isFinite(d.x)&&Number.isFinite(d.z)){let p=r.race.progress.get(socket.id);if(!p)r.race.progress.set(socket.id,p={checkpoint:0,ms:null});const cp=CAR_ROUTE[p.checkpoint];if(cp&&Math.hypot(d.x-cp[0],d.z-cp[1])<7&&Math.abs(Number(d.y)||0)<4){p.checkpoint++;if(p.checkpoint===CAR_ROUTE.length)p.ms=Date.now()-r.race.startAt;io.to('side:'+r.code).emit('car-race',raceView(r));}}const safe={id:socket.id,name:r.members.get(socket.id),x:clampNum(d.x,-10000,10000),y:clampNum(d.y,-100,1000),z:clampNum(d.z,-10000,10000),yaw:clampNum(d.yaw,-100000,100000),score:clampNum(d.score,0,1e9),skin:Math.floor(clampNum(d.skin,0,9)),driving:d.driving===true};if(r.mode==='car'){safe.x=clampNum(d.x,-megaWorld.LIMIT,megaWorld.LIMIT);safe.z=clampNum(d.z,-megaWorld.LIMIT,megaWorld.LIMIT);safe.y=clampNum(d.y,0,95);safe.walkSpeed=safe.driving?0:clampNum(d.walkSpeed,0,8);safe.carColor=typeof d.carColor==='string'&&/^#[a-f0-9]{6}$/i.test(d.carColor)?d.carColor:'';safe.onGround=d.onGround!==false;safe.footWeapon=typeof d.footWeapon==='string'&&Object.hasOwn(require("./fred-car-weapons.js").weapons,d.footWeapon)?d.footWeapon:'';recordCarPose(r,safe);}socket.to('side:'+r.code).emit('side-state',safe);});

  socket.data.roomCode = null;
  socket.on("rank-identify",(d={},cb)=>{if(typeof cb!=="function")return;if(socket.data.rankToken)return cb({token:socket.data.rankToken,rating:ratingOf(socket)});if(socket.data.roomCode||typeof d?.name!=="string"||!d.name.trim())return cb({error:"Vul eerst je naam in buiten een kamer"});let token=typeof d?.token==="string"?d.token:"",entry=rankings.get(token);if(!entry){if(rankings.size>=10000)return cb({error:"Ranked-profielen vol"});token=crypto.randomBytes(24).toString("hex");entry={name:cleanName(d?.name),rating:1000,games:0};rankings.set(token,entry);saveRankings();}if([...io.sockets.sockets.values()].some(s=>s!==socket&&s.data.rankToken===token))return cb({error:"Ranked-profiel is al verbonden"});socket.data.rankToken=token;socket.data.rating=entry.rating;cb({token,rating:entry.rating});});
  socket.data.lastHitAt = 0;
  socket.data.lastWeaponShotAt = Array(WEAPON_RULES.length).fill(0);
  socket.data.shotgunWindowStart = 0;
  socket.data.shotgunHitsInWindow = 0;
  socket.data.isAdmin = false;socket.data.adminTools={};

  // Owner-only tools: password is checked on the server and never stored in the browser.
  socket.on("admin-login", (data = {}) => {
    if (ADMIN_PASSWORD.length<16) return socket.emit("admin-login-result", { ok: false, message: "Eigenaarlogin is niet ingesteld. Stel FRED_OWNER_PASSWORD in (minimaal 16 tekens)." });
    if (!ownerLoginAllowed(socket)) {revokeOwner(socket);return socket.emit("admin-login-result", {ok:false,message:"Te veel pogingen. Probeer over een minuut opnieuw."});}
    const supplied = Buffer.from(typeof data?.password==="string"&&data.password.length<=1024?data.password:"");
    const expected = Buffer.from(ADMIN_PASSWORD);
    const valid = supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
    if (!valid) {revokeOwner(socket);return socket.emit("admin-login-result", { ok: false, message: "Onjuist eigenaarwachtwoord." });}
    // One active owner session. A new successful login invalidates all older sessions and tokens.
    for(const id of [...adminSessions])if(id!==socket.id){const previous=io.sockets.sockets.get(id);if(previous){revokeOwner(previous);previous.emit("admin-logout-result");}else adminSessions.delete(id);}
    ownerLoginAttempts.delete(socket.handshake.address||"unknown");
    socket.data.isAdmin = true;
    socket.data.adminTools={};
    adminSessions.add(socket.id);
    revokeKrillAdmin(socket);
    socket.data.krillAdminToken=crypto.randomBytes(32).toString("hex");
    krillAdminTokens.set(socket.data.krillAdminToken,socket.id);
    socket.emit("admin-login-result", { ok: true, krillAdminToken:socket.data.krillAdminToken, message: "Je bent ingelogd als eigenaar." });
  });

  const adminPlayerList=()=>[...io.sockets.sockets.values()].flatMap(peer=>{
    const r=rooms.get(peer.data.roomCode),p=r?.players.get(peer.id),side=sideRooms.get(peer.data.sideCode),sideName=side?.members.get(peer.id);
    if(peer.id===socket.id)return [];
    if(p)return [{id:peer.id,name:p.name,room:r.code,game:"shooters"}];
    if(sideName)return [{id:peer.id,name:sideName,room:side.code,game:side.mode}];
    return [];
  });
  socket.on("admin-list-players", () => {
    if (!socket.data.isAdmin || !adminSessions.has(socket.id)) return;
    socket.emit("admin-player-list",adminPlayerList());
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
    socket.emit("admin-player-list",adminPlayerList());
  });

  socket.on('admin-freeze',(d={})=>{if(!socket.data.isAdmin||!adminSessions.has(socket.id))return;const r=rooms.get(socket.data.roomCode),target=r?.players.get(d.id);if(!r?.started||r.roundOver||r.ranked||!target?.pose||target.hp<=0||d.id===socket.id)return socket.emit('admin-action-result',{message:'Freeze alleen in dezelfde actieve niet-Ranked-wedstrijd.'});const ms=d.value===false?0:5000;target.freezeUntil=Date.now()+ms;io.sockets.sockets.get(d.id)?.emit('admin-freeze-result',{ms,round:r.round,matchId:r.matchId});socket.emit('admin-action-result',{message:ms?'Speler 5 seconden bevroren.':'Speler vrijgegeven.'});});
  socket.on("admin-teleport",(d={})=>{if(!socket.data.isAdmin||!adminSessions.has(socket.id))return;const r=rooms.get(socket.data.roomCode),me=r?.players.get(socket.id),target=r?.players.get(d.id);if(!r?.started||r.ranked||!me||me.hp<=0||!target?.pose||target.hp<=0||d.id===socket.id)return socket.emit("admin-action-result",{message:"Teleport alleen naar een levende speler in dezelfde niet-Ranked-wedstrijd."});const pos={x:clampNum(target.pose.x,-58,58),y:clampNum(target.pose.y+2,0,35),z:clampNum(target.pose.z,-58,58)};socket.emit("admin-teleport-result",pos);socket.emit("admin-action-result",{message:"Teleport uitgevoerd."});});
  socket.on("admin-tools", (d={})=>{
    const authenticated=socket.data.isAdmin===true&&adminSessions.has(socket.id);
    if(!authenticated)return socket.emit("admin-tools-result",{ok:false,authenticated:false,message:"Log opnieuw in als eigenaar."});
    const room=rooms.get(socket.data.roomCode);
    if(room?.ranked)return socket.emit("admin-tools-result",{ok:false,authenticated:true,flags:socket.data.adminTools,message:"Adminvoordelen zijn uitgeschakeld in Ranked."});
    socket.data.adminTools={invincible:d?.invincible===true,fly:d?.fly===true,aimbot:d?.aimbot===true,invisible:d?.invisible===true,speed:d?.speed===true,lowGravity:d?.lowGravity===true};
    socket.emit("admin-tools-result",{ok:true,authenticated:true,flags:socket.data.adminTools,message:"Admin commands bijgewerkt. Vliegen: 1 omhoog, 2 omlaag."});
    if(room?.started&&Object.values(socket.data.adminTools).some(Boolean))io.to(room.code).emit("admin-practice-notice",{message:"Eigenaar gebruikt adminvoordelen in deze niet-Ranked-wedstrijd."});
  });
  socket.on("admin-logout", () => {
    revokeKrillAdmin(socket);
    socket.data.isAdmin = false;socket.data.adminTools={};
    adminSessions.delete(socket.id);
    socket.emit("admin-logout-result");
  });

  socket.on("create-room", (data = {}) => {
    if(typeof data.name!=="string"||!data.name.replace(/[<>]/g,"").trim())return socket.emit("room-error",{message:"Vul eerst je naam in."});
    if(rooms.size>=1000)return socket.emit("room-error",{message:"Kamerlimiet bereikt. Probeer later opnieuw."});
    if (socket.data.roomCode) leaveRoom(socket);
    const room = {
      code: code(),
      visibility: data.visibility === "public" ? "public" : "private",
      hostId: socket.id,
      ranked:data.visibility==='public'&&data.ranked===true&&data.settings?.format!=="ffa3", mapVotes:new Map(),
      started: false,
      settings: {
        format:data.settings?.format==="ffa3"?"ffa3":"teams",
        teamSize: data.settings?.format==="ffa3"?1:[1,2,3].includes(+data.settings?.teamSize)?+data.settings.teamSize:1,
        map: MAP_IDS.includes(data.settings?.map)?data.settings.map:"duel",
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
    const room = [...rooms.values()].find(r => r.visibility === "public" && !r.started && !lockedRoom("shooters",r.code) && r.players.size < capacity(r) && (!data.settings?.format || (data.settings.format==="ffa3"?r.settings.format==="ffa3":r.settings.format!=="ffa3"&&r.settings.teamSize===Number(data.settings.teamSize))));
    if (!room) return socket.emit("room-error", { message: "Geen openbare kamer beschikbaar. Maak er zelf één aan." });
    joinRoom(socket, room, data.name);
  });

  socket.on("list-public-rooms", () => {
    socket.emit("public-rooms", [...rooms.values()]
      .filter(r => r.visibility === "public" && !r.started && !lockedRoom("shooters",r.code) && r.players.size < capacity(r))
      .map(publicRoom));
  });

  socket.on('map-vote',(d={})=>{const r=rooms.get(socket.data.roomCode);if(!r||r.started||!r.players.has(socket.id)||!MAP_IDS.includes(d.map))return;r.mapVotes.set(socket.id,d.map);sendRoomUpdate(r);});
  socket.on("start-match", (data = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id) return socket.emit("room-error", { message: "Alleen de host kan het potje starten." });
    if (room.started || room.players.size !== capacity(room)) return socket.emit("room-error", { message: "Wacht tot alle spelers aanwezig zijn." });
    room.started = true;
    room.matchId = (room.matchId || 0) + 1;
    room.settings = {
      teamSize:room.settings.teamSize,format:room.settings.format||"teams",
      damage:room.visibility==='private'&&[.5,1,2].includes(+data.settings?.damage)?+data.settings.damage:1,
      gravity:room.visibility==='private'&&[.5,1,1.5].includes(+data.settings?.gravity)?+data.settings.gravity:1,
      rounds:room.visibility==='private'&&[1,3,5,7].includes(+data.settings?.rounds)?+data.settings.rounds:5,
      map: winningMap(room,MAP_IDS.includes(data.settings?.map)?data.settings.map:room.settings.map),
      diff: ["easy", "normal", "hard"].includes(data.settings?.diff) ? data.settings.diff : room.settings.diff,
      limit: [5, 10, 15, 25].includes(Number(data.settings?.limit)) ? Number(data.settings.limit) : room.settings.limit
    };
    if(room.eventMode==='lowGravity')room.settings.gravity=.5;if(room.eventMode==='doubleDamage')room.settings.damage=2;
    room.score=Array(room.settings.format==="ffa3"?3:2).fill(0);room.round=1;room.roundOver=true;room.choosingKit=true;room.readyPlayers=new Set();
    for(const id of room.players.keys()){const peer=io.sockets.sockets.get(id);if(peer){peer.data.lastWeaponShotAt=Array(WEAPON_RULES.length).fill(0);peer.data.pelletWindows={};}}
    const roster = [...room.players.entries()].map(([id,p],i)=>{p.team=room.settings.format==="ffa3"?i:i%2;p.pose=null;p.lastPoseSeq=null;p.freezeUntil=0;p.hp=150;p.kit=DEFAULT_KIT.slice();p.utilityUsed=false;p.shieldUntil=0;p.color=[0x398bff,0xe34b50,0x32cf90][p.team];return {id,name:p.name,color:p.color,team:p.team};});
    room.protectUntil=Date.now()+LOADOUT_MS+1500;
    io.to(room.code).emit("match-start", { code: room.code, visibility: room.visibility, players: roster, ranked:!!room.ranked, settings: room.settings,loadoutMs:LOADOUT_MS,matchId:room.matchId });
    const matchId=room.matchId;
    setTimeout(()=>{if(!room.started||room.matchId!==matchId||rooms.get(room.code)!==room)return;
      if(room.readyPlayers.size!==room.players.size){abortShooterStart(room,"Niet alle spelers konden de arena laden. Probeer opnieuw.");return;}
      room.choosingKit=false;room.roundOver=false;room.protectUntil=Date.now()+1500;
      if([...room.players.keys()].some(id=>{const peer=io.sockets.sockets.get(id);return canUseShooterAdmin(room,peer)&&Object.values(peer.data.adminTools||{}).some(Boolean)}))io.to(room.code).emit('admin-practice-notice',{message:'Eigenaar gebruikt adminvoordelen in deze niet-Ranked-wedstrijd.'});
      for(const p of room.players.values()){p.pose=null;p.lastPoseSeq=null;}
      io.to(room.code).emit('round-start',{round:1,score:room.score,kits:Object.fromEntries([...room.players].map(([id,p])=>[id,p.kit]))});
    },LOADOUT_MS);
  });

  socket.on('shooter-start-ready',(d={})=>{const r=rooms.get(socket.data.roomCode);if(r?.started&&r.choosingKit&&r.matchId===d.matchId&&r.players.has(socket.id))r.readyPlayers.add(socket.id);});
  socket.on('shooter-start-failed',(d={})=>{const r=rooms.get(socket.data.roomCode);if(!r?.started||!r.players.has(socket.id)||(d.matchId!=null&&d.matchId!==r.matchId))return;const msg=String(d.message||'Onbekende fout').slice(0,200);console.warn('Shooter start failed',r.code,msg);abortShooterStart(r,'Startfout: '+msg);});
  socket.on('shooter-kit',(d={})=>{
    const r=rooms.get(socket.data.roomCode),p=r?.players.get(socket.id),kit=d?.kit;
    if(!r?.started||!r.choosingKit||!p||!Array.isArray(kit)||kit.length!==4||!kit.every((w,i)=>Number.isInteger(w)&&SHOOTER_KITS[i].includes(w)))return;
    p.kit=kit.slice();
  });
  socket.on("player-state", (state = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !room.started || room.choosingKit || room.roundOver || !room.players.has(socket.id)) return;
    if (!state || ![state.x,state.y,state.z,state.yaw,state.pitch].every(Number.isFinite)) return;
    if (state.round != null && state.round !== room.round) return;
    const player=room.players.get(socket.id);
    if(player.hp<=0)return;
    if(player.freezeUntil>Date.now()&&player.pose)return;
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
      scoped: !!state.scoped, invisible:canUseShooterAdmin(room,socket)&&!!socket.data.adminTools?.invisible, invincible: canUseShooterAdmin(room,socket)&&!!socket.data.adminTools?.invincible, spawnProt: clampNum(state.spawnProt, 0, 5),
      flashT: clampNum(state.flashT, 0, 1), vx: clampNum(state.vx,-40,40), vz: clampNum(state.vz,-40,40), onGround: state.onGround!==false, sliding: !!state.sliding,reloadT:clampNum(state.reloadT,0,5),vmKick:clampNum(state.vmKick,0,1)
    };
    room.players.get(socket.id).pose=safe;safe.team=room.players.get(socket.id).team;socket.to(room.code).emit("player-state", safe);
  });

  socket.on("use-utility", (d={})=>{
    const r=rooms.get(socket.data.roomCode),p=r?.players.get(socket.id);
    if(!r?.started||r.choosingKit||r.roundOver||!p||p.freezeUntil>Date.now()||p.hp<=0||p.utilityUsed||!SHOOTER_KITS[3].includes(d.weapon)||!p.kit?.includes(d.weapon))return;
    p.utilityUsed=true;if(d.weapon===8)p.hp=Math.min(150,p.hp+40);else if(d.weapon===9)p.shieldUntil=Date.now()+3000;else if(d.weapon===11)p.hornUntil=Date.now()+5000;
    io.to(r.code).emit('utility-result',{id:socket.id,weapon:d.weapon,hp:p.hp});
  });
  socket.on("player-hit", (data = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !room.started || !room.players.has(socket.id)||!data||data.round!==room.round) return;
    const targetId = String(data.targetId || "");
    if (!room.players.has(targetId) || targetId === socket.id || room.roundOver || Date.now()<room.protectUntil) return;
    const attacker=room.players.get(socket.id),target=room.players.get(targetId);
    if(attacker.freezeUntil>Date.now()||attacker.team===target.team||attacker.hp<=0||target.hp<=0||Date.now()<(target.shieldUntil||0))return;
    const targetSocket=io.sockets.sockets.get(targetId);
    if(canUseShooterAdmin(room,targetSocket)&&targetSocket.data.adminTools?.invincible)return;
    const now = Date.now();
    const weapon = data.weapon;
    if(weapon===9||!Number.isInteger(weapon)||!WEAPON_RULES[weapon]||!attacker.kit?.includes(weapon))return;
    const rule = WEAPON_RULES[weapon];
    const a=attacker.pose,b=target.pose;
    if(!a||!b)return;
    if(b.w===9&&SHOOTER_KITS.slice(0,2).some(g=>g.includes(weapon))){const dx=a.x-b.x,dz=a.z-b.z;if(-Math.sin(b.yaw)*dx-Math.cos(b.yaw)*dz>Math.hypot(dx,dz)*.45)return;}
    const dist=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
    if(weapon===32&&dist>10.5)return;
    if(SHOOTER_KITS[2].includes(weapon)){
      const reach={6:1.8,7:2.1,10:2.2,...EXTRA_MELEE}[weapon];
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
    const backstab=weapon===6&&(-Math.sin(b.yaw)*(a.x-b.x)-Math.cos(b.yaw)*(a.z-b.z))<-.6;
    const damage = (weapon === 4 && head || backstab ? 150 : rule.damage * (head ? rule.head : 1) * (rule.fall?Math.max(rule.fall[2],1-Math.max(0,dist-rule.fall[0])/rule.fall[1]):1))*(room.settings.damage||1);
    target.hp=Math.max(0,target.hp-damage);
    io.to(room.code).emit("player-hit", {
      attackerId: socket.id,
      targetId, round:room.round,
      damage, hp:target.hp,
      head,
      weapon
    });
    if([...room.players.values()].every(p=>p.team===attacker.team||p.hp<=0)){
      room.roundOver=true;const winner=attacker.team;room.score[winner]++;const finished=room.score[winner]>=(room.settings.rounds||5);
      if(finished&&room.ranked){const teams=[0,1].map(t=>[...room.players].filter(([,p])=>p.team===t));const avg=teams.map(t=>t.reduce((n,[id])=>n+ratingOf(io.sockets.sockets.get(id)),0)/Math.max(1,t.length));for(const [id,p] of room.players){const s=io.sockets.sockets.get(id);if(!s)continue;const before=ratingOf(s),expected=1/(1+10**((avg[1-p.team]-avg[p.team])/400));s.data.rating=Math.max(0,Math.round(before+32*((p.team===winner?1:0)-expected)));if(s.data.rankToken){const entry=rankings.get(s.data.rankToken);if(entry){entry.name=p.name;entry.rating=s.data.rating;entry.games++;}}s.emit('rank-result',{rating:s.data.rating,delta:s.data.rating-before});}}
      if(finished&&room.ranked)saveRankings();
      const clutch=room.settings.teamSize>1&&[...room.players.values()].filter(p=>p.team===winner&&p.hp>0).length===1?socket.id:null;io.to(room.code).emit('round-result',{winner,score:room.score,round:room.round,finished,breakMs:10000,clutch});
      if(finished){room.started=false;room.choosingKit=false;room.readyPlayers.clear();sendRoomUpdate(room);return;}
      const matchId=room.matchId;if(!finished)setTimeout(()=>{if(rooms.get(room.code)!==room||!room.started||room.matchId!==matchId)return;room.round++;room.roundOver=false;room.protectUntil=Date.now()+1500;for(const id of room.players.keys()){const peer=io.sockets.sockets.get(id);if(peer){peer.data.lastWeaponShotAt=Array(WEAPON_RULES.length).fill(0);peer.data.pelletWindows={};}}for(const p of room.players.values()){p.pose=null;p.lastPoseSeq=null;p.freezeUntil=0;p.hp=150;p.utilityUsed=false;p.shieldUntil=0;}io.to(room.code).emit('round-start',{round:room.round,score:room.score});},10000);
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

const krillRecords=store.get('krillionRecords',{});
app.get('/api/krillion-records',(_req,res)=>res.json(Object.values(krillRecords).sort((a,b)=>b.points-a.points).slice(0,100)));
require("./fred-arcade.cjs")(io);
const krillRooms=require("./krillion-race")(io,{validAdmin:validKrillAdmin,isLocked:code=>lockedRoom("krillion",code),onRemoved:code=>unlockRemovedRoom("krillion",code),onFinished(mode,rows){for(const row of rows){const key=mode+'|'+row.name.toLowerCase();if(!Object.hasOwn(krillRecords,key)||row.points>krillRecords[key].points)krillRecords[key]={...row,mode};}const entries=Object.entries(krillRecords).sort((a,b)=>b[1].points-a[1].points).slice(0,500);for(const key of Object.keys(krillRecords))delete krillRecords[key];Object.assign(krillRecords,Object.fromEntries(entries));store.set('krillionRecords',krillRecords);}});
require("./fred-social.cjs")(io,{store,createDuel(){if(rooms.size>=1000)return null;const c=code();const r={code:c,visibility:'private',hostId:null,ranked:false,mapVotes:new Map(),started:false,settings:{teamSize:1,map:'duel',diff:'normal',limit:15},players:new Map()};rooms.set(c,r);setTimeout(()=>{if(rooms.get(c)===r&&!r.players.size){rooms.delete(c);unlockRemovedRoom("shooters",c);}},300000).unref();return c;},resetRoom(c){const r=rooms.get(c);if(!r?.started||r.visibility!=='private'||r.ranked)return false;abortShooterStart(r,'Admin heeft de wedstrijd teruggezet naar de lobby.');return true;},setEvent(c,value){const r=rooms.get(c);if(!r||r.started||r.visibility!=='private'||!['normal','lowGravity','doubleDamage'].includes(value))return false;r.eventMode=value;sendRoomUpdate(r);return true;},validAdmin:validKrillAdmin,isLocked:lockedRoom,setLocked(game,code,value){if(roomLocks.size>=2000&&!roomLocks.has(game+":"+code)&&value)return false;const key=game+":"+code;if(value)roomLocks.add(key);else roomLocks.delete(key);return true;},roomList:()=>[...[...rooms.values()].map(r=>({code:r.code,game:"shooters",players:r.players.size,started:r.started})),...[...sideRooms.values()].map(r=>({code:r.code,game:r.mode,players:r.members.size,started:r.started})),...krillRooms()]});
require("./blockdash-party.cjs")(io);
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Fred's Madness multiplayer server draait op poort ${PORT}`);
});
