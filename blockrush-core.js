/* Original fixed-timestep Block Rush arena simulation. World units: x/z horizontal, y up. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BlockRushCore = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const DT = 1 / 60, LIMIT = 100, HALF_X = 8, HALF_Z = 9;
  const RADIUS = .43, BODY = .99, GRAVITY = 23.5;
  const WALK = 6.5, JUMP = 8.65, DASH = 13.8, DIVE_TICKS = 17, RECOVERY_TICKS = 10;
  const WALL_D = .82, ENTER_Z = -13.3;
  const MATERIAL = {
    S: ['solid', 2.85], L: ['low', .70], C: ['cracked', 2.08], X: ['spike', 2.85],
  };
  // Each eight-cell wall keeps a full-size gap; low pieces and cracks are alternate routes.
  // Entry stages teach gaps, then jumps and cracking, then mixed and spike walls.
  const SETS = [
    ['SS..SSLL','L..SSSSL','SSLL..SS','..SSSSLL','LLSSSS..','SS..LLSS'],
    ['SS..CCSS','CL.SSSL.','S..LLSCC','LLSC..SS','S.CCSS..','SSLLS..C'],
    ['SX..SCLS','SSC.LXX.','X.LSSS.C','XSS..CXL','S..XLLSS','LXCSS..S','XC.LLS.S'],
    ['XXSL.SCX','S.XCC.SX','SLX.C.SX','LXS.SX.C','XSLC..XX','X.CXS.LX','CX.SLXX.','S.XLXS.C'],
  ];
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const moveToward = (a,b,by) => a < b ? Math.min(a + by, b) : Math.max(a - by, b);
  const finite = n => typeof n === 'number' && Number.isFinite(n) ? n : 0;
  function hash(x) {
    x = Math.imul(x ^ x >>> 16, 0x7feb352d);
    x = Math.imul(x ^ x >>> 15, 0x846ca68b);
    return (x ^ x >>> 16) >>> 0;
  }
  function seedToUint(seed) {
    if (typeof seed === 'number' && Number.isFinite(seed)) return seed >>> 0;
    let n = 2166136261;
    for (const c of String(seed ?? 'blockrush')) n = Math.imul(n ^ c.codePointAt(0), 16777619);
    return n >>> 0;
  }
  function create(seed, players) {
    const ids = new Set(), people = [];
    for (const item of Array.isArray(players) ? players : []) {
      if (!item || item.id == null || ids.has(String(item.id))) continue;
      const id = String(item.id);
      ids.add(id);
      const n = people.length;
      // Four columns wide, alternating rows. Initial rows all face the incoming walls.
      people.push({
        id, name: String(item.name ?? ('Player '+(n+1))).slice(0,40), color: item.color ?? '#5bd4ff',
        bot: !!item.bot, x: (n%4-1.5)*2.65, y: 0, z: clamp(Math.floor(n/4)*1.8-1.4,-5,6),
        yaw: Math.PI, alive: true, grounded: true, diving: false,
        vx:0, vy:0, vz:0, diveTicks:0, recovery:0, dashX:0, dashZ:-1,
        jumpDown:false, diveDown:false, usedDive:false, botWave:0, botX:0, botLate:false, botSkill:.55+(hash(seedToUint(seed)^Math.imul(n+1,48917))%450)/1000,
        out:false, eliminatedAt:null, wallsCleared:0, cracked:0,
      });
    }
    const empty = people.length === 0;
    return {seed:seedToUint(seed), tick:0, time:0, wave:0, nextWaveTick:96,
      players:people, blocks:[], phase:empty?'ended':'playing', winner:null, endReason:empty?'empty':null,
      breakout:0, hazards:[]};
  }
  function spawn(state) {
    const wave = ++state.wave;
    const stage = wave <= 3 ? 0 : wave <= 7 ? 1 : wave <= 13 ? 2 : 3;
    const pool = SETS[stage], rand = hash(state.seed ^ Math.imul(wave, 0x35d9197d));
    let pattern = pool[((rand >>> 5) + wave) % pool.length];
    if (rand & 1) pattern = [...pattern].reverse().join('');
    const speed = 4.5 + Math.min(wave * .265, 5.2);
    const gapSeconds = clamp(4.95 - .117 * (wave-1), 2.92, 4.95);
    const event = {id:wave, z:ENTER_Z, speed, pattern, crossed:false};
    state.hazards.push(event);
    for (let lane=0; lane<8; lane++) {
      const mat = MATERIAL[pattern[lane]];
      if (!mat) continue;
      state.blocks.push({id:`${wave}:${lane}`, wave, x:lane*2-7, y:0, z:ENTER_Z, w:1.98,
        h:mat[1], d:WALL_D, kind:mat[0], broken:false});
    }
    state.nextWaveTick = state.tick + Math.round(gapSeconds / DT);
  }
  function inArena(x,z) {
    return Math.abs(x) <= HALF_X + .06 && Math.abs(z) <= HALF_Z + .06;
  }
  function eliminated(state,p) {
    p.alive=false; p.grounded=false; p.diving=false; p.diveTicks=0;
    p.eliminatedAt=state.time;
  }
  function botIntent(state,p) {
    const incoming = state.hazards.find(w => w.z < p.z+.16);
    const i=state.players.indexOf(p);
    const homeX=((i%4)-1.5)*2.65,homeZ=Math.floor(i/4)*1.6-.9;
    const difference=p.z-homeZ;
    let dz = clamp(-difference * .6, -.88, .88);
    if (!incoming) {
      p.botWave=0;
      return {x: clamp((homeX-p.x)*.34,-.6,.6), z:dz, jump:false, dive:false};
    }
    const distance = p.z - incoming.z;
    // Bots use stable targets for the whole wall, otherwise equally good holes jitter.
    if (p.botWave !== incoming.id) {
      p.botWave=incoming.id;
      const lapse=hash(state.seed ^ Math.imul(incoming.id*101+state.players.indexOf(p)*31,0xb36a97c5))%1000 / 1000;
      p.botLate=incoming.id>5 && lapse<(1-p.botSkill)*.74 + .08;
      let rank = Infinity, chosen = p.x;
      for (let lane=0;lane<8;lane++) {
        const c = incoming.pattern[lane];
        if (c!=='L' && c!=='.') continue;
        const center = 2*lane-7;
        const noise = (hash(state.seed ^ Math.imul(incoming.id*29+lane*11+state.players.indexOf(p),0x6daaa5d1))%1000)/1000;
        const score=Math.abs(center-p.x)*(distance<3?1.64:.88)+(c==='L'?2.4:0)+noise*(1.9-p.botSkill);
        if(score<rank){rank=score;chosen=center;}
      }
      p.botX=chosen+((i%3)-1)*.26;
    }
    const lane=clamp(Math.round((p.botX+7)/2),0,7);
    const pace = incoming.speed + (dz<0?1.5:0);
    // Let wide late moves start early, but don't crowd the entry rail.
    const action = distance <= (p.botLate ? 2.15+p.botSkill*1.1 : Math.max(9,Math.abs(p.botX-p.x)*1.7));
    const aimSpeed=.78+p.botSkill*.22;
    const dx = action ? clamp((p.botX-p.x)*1.45,-aimSpeed,aimSpeed) : 0;
    if (distance<4) dz=clamp(dz,-.24,.35);
    const miss = Math.abs(p.botX-p.x);
    return {x:dx,z:dz,jump:incoming.pattern[lane]==='L' && p.grounded && p.recovery===0 && miss<.76 && distance>0 && distance<pace*(p.botLate?.14:.325),
      dive: false};
  }
  function inputFor(state,p,inputs) {
    if (p.bot) return botIntent(state,p);
    return inputs && Object.hasOwn(inputs,p.id) && inputs[p.id] && typeof inputs[p.id]==='object' ? inputs[p.id] : {};
  }
  function movePlayer(state,p,blocks,keys) {
    const ax = clamp(finite(keys.x), -1, 1), az = clamp(finite(keys.z), -1, 1);
    const length = Math.hypot(ax,az), nx = ax / Math.max(1,length), nz = az / Math.max(1,length);
    const jump = keys.jump===true && !p.jumpDown, dive = keys.dive===true && !p.diveDown;
    p.jumpDown=keys.jump===true; p.diveDown=keys.dive===true;
    if (p.recovery>0) p.recovery--;
    if (length>.08 && !p.diving && !p.out) p.yaw=Math.atan2(nx,nz);
    if (jump && p.grounded && p.recovery===0 && !p.out) {
      p.vy=JUMP; p.grounded=false; p.usedDive=false;
    }
    if (dive && !p.grounded && !p.out && !p.usedDive && p.recovery===0 && p.y>-.18) {
      p.diveTicks=DIVE_TICKS; p.diving=true; p.usedDive=true;
      p.dashX=Math.sin(p.yaw); p.dashZ=Math.cos(p.yaw);
      p.vy=jump && p.y<.10 ? 4.45 : Math.min(p.vy,1.3);
    }
    if (p.diving && p.diveTicks>0) {
      p.vx=p.dashX*DASH; p.vz=p.dashZ*DASH;
      p.diveTicks--;
    } else {
      p.diving=false;
      const v = WALK*(p.recovery>0?.29:1);
      const acceleration = (p.grounded?46:32)*DT;
      p.vx=moveToward(p.vx,nx*v,acceleration);
      p.vz=moveToward(p.vz,nz*v,acceleration);
    }
    const oldX=p.x, oldZ=p.z, oldY=p.y;
    p.x+=p.vx*DT; p.z+=p.vz*DT;
    p.vy-=GRAVITY*DT; p.y+=p.vy*DT;
    p.grounded=false;
    // Solid tops support landing; no upward teleport through a wall's face.
    let support=inArena(p.x,p.z)&&oldY>=-.025&&!p.out ? 0 : -Infinity;
    if (!p.out) for (const b of blocks) {
      if (b.broken || b.kind==='spike') continue;
      const minZ=b.z-b.d/2-RADIUS, maxZ=b.z+b.d/2+RADIUS;
      if(p.z < minZ+.15 || p.z > maxZ-.15 || Math.abs(p.x-b.x)>b.w/2+RADIUS-.15) continue;
      if (oldY>=b.h-.025 && p.y<=b.h && p.vy<=0) support=Math.max(support,b.h);
    }
    const wasDiving=p.diving;
    if(p.vy<=0 && p.y<=support){
      p.y=support; p.vy=0; p.grounded=true; p.usedDive=false;
      // A dash that reaches ground ends with a short, visible recovery.
      if(wasDiving){p.recovery=RECOVERY_TICKS;p.diving=false;p.diveTicks=0;p.vx*=.38;p.vz*=.38;}
    }
    if(!p.out) for (const b of blocks) {
      if (b.broken || p.y>=b.h-.024 || p.y+BODY<=b.y+.012) continue;
      const l=b.x-b.w*.5-RADIUS, r=b.x+b.w*.5+RADIUS, front=b.z+b.d*.5+RADIUS, back=b.z-b.d*.5-RADIUS;
      if(p.x<=l || p.x>=r || p.z<=back || p.z>=front) continue;
      if(b.kind==='spike'){eliminated(state,p);return;}
      if(b.kind==='cracked' && (wasDiving||p.diving)){
        b.broken=true; b.brokenAt=state.time; p.cracked++; state.breakout++;
        continue;
      }
      // A wall that catches a player in front pushes them, but an intentional side scrape slides.
      // Compare against the previous wall position to avoid snapping through a moving wall.
      let displaced=false;
      if (oldX<=l && p.z<front-.14) {p.x=l-.001;p.vx=Math.min(0,p.vx);displaced=true;}
      if (oldX>=r && p.z<front-.14) {p.x=r+.001;p.vx=Math.max(0,p.vx);displaced=true;}
      if (displaced) continue;
      if (oldZ<=back-(b.speedPad||0)+.012 || (oldZ < b.z && p.vz > 0)) {p.z=back-.001;p.vz=Math.min(p.vz,b.speed||0);}
      else {p.z=front+.001;p.vz=Math.max(p.vz,b.speed||0);}
    }
    if (!inArena(p.x,p.z) && p.y<=.03 && !p.out) {
      p.out=true; p.grounded=false; p.diving=false; p.diveTicks=0;
    }
    if (p.y < -2.35 || Math.abs(p.x)>HALF_X+7 || Math.abs(p.z)>HALF_Z+7) eliminated(state,p);
  }
  function end(state,winner,reason) {
    state.phase='ended'; state.winner=winner?.id??null;state.endReason=reason;
  }
  function step(state, inputs) {
    if (!state || state.phase!=='playing') return state;
    state.tick++;
    state.time=state.tick*DT;
    if (state.tick>=state.nextWaveTick && state.time<LIMIT-5) spawn(state);
    const speedLookup=new Map();
    for (const w of state.hazards) {
      w.z+=w.speed*DT;
      speedLookup.set(w.id,w);
    }
    for (const b of state.blocks) {
      const w=speedLookup.get(b.wave);
      if (w) {
        b.z=w.z; b.speed=w.speed; b.speedPad=w.speed*DT;
      }
    }
    for(const p of state.players) if(p.alive) movePlayer(state,p,state.blocks,inputFor(state,p,inputs));
    for (const w of state.hazards) if (!w.crossed && w.z>HALF_Z+2.25) {
      w.crossed=true;
      for(const p of state.players) if(p.alive&&!p.out) p.wallsCleared++;
    }
    state.blocks=state.blocks.filter(b=>b.z<HALF_Z+6);
    state.hazards=state.hazards.filter(w=>w.z<HALF_Z+6);
    const alive=state.players.filter(p=>p.alive), safe=alive.filter(p=>!p.out);
    if (!alive.length) {
      end(state,null,'all-out');
    } else if (alive.length===1 && safe.length===1 && state.players.length>1) {
      end(state,alive[0],'last-standing');
    } else if (state.tick>=LIMIT/DT) {
      const humans=state.players.filter(p=>!p.bot);
      // A solo practice clears the challenge by surviving the whole course,
      // even if its practice ghosts have also reached the time limit.
      if (humans.length===1 && safe.includes(humans[0])) {
        end(state,humans[0],'time');
      } else {
        const ranked=safe.slice().sort((a,b)=>b.wallsCleared-a.wallsCleared||b.cracked-a.cracked);
        const best=ranked[0], next=ranked[1];
        end(state,best&&(!next||best.wallsCleared>next.wallsCleared||best.cracked>next.cracked)?best:null,'time');
      }
    }
    return state;
  }
  return {create,step,DT,LIMIT,HALF_X,HALF_Z};
});
