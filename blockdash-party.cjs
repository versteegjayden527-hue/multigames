'use strict';

module.exports = function (io) {
  const key = Symbol.for('fred.blockblast.party');
  if (io[key]) return;
  io[key] = true;
  const rooms = new Map(), cancelers=new Map(),
    {performance}=require('node:perf_hooks'),
    crypto = require('crypto'),
    Course = require('./blockdash-course.js'),
    cd = Object.fromEntries(Object.entries(Course.cooldown).map(([k, v]) => [k, v * 1000]));
  const botCount = n => Number.isFinite(n) ? Math.max(0, Math.min(24, Math.round(n))) : 12;
  const targets = r => [...r.players.values(), ...r.bots.values()];
  function busy(r,id){
    return r?.grips?.some(g=>g.from===id||g.to===id);
  }
  function release(r,id){
    if(!r?.grips)return;
    r.grips=r.grips.filter(g=>{
      if(g.from!==id&&g.to!==id)return true;
      io.to('bd:'+r.code).emit('bd:grip',{from:g.from,to:null});
      return false;
    });
  }
  function impact(r, b, q) {
    release(r,b.id);
    const now=Date.now();
    if (!b.bot) b.hitAt = now;
    if(q.knockdown){
      b.spikeAt=0;
      b.downSpan=Math.max(b.downUntil>now?b.downSpan||0:0,q.stun);
      b.downUntil=Math.max(b.downUntil||0,now+q.stun*1000);
      b.gestureKind=b.gestureLeft=0;
      b.ball=b.invis=b.slide=false;
      if(!b.bot)cancelers.get(b.id)?.();
    }
    if(q.hardLaunch)b.launchUntil=now+q.stun*1000;
    if (b.bot) io.to(r.host).emit('bd:botImpact', {
      ...q,
      index: b.index
    });else io.to(b.id).emit('bd:impact', q);
  }
  // Obstacle contacts use the same local movement solver as the host's
  // bots. A pose may report a short lock on its own actor only.
  function fallState(old,p,now){
    const t=Number.isFinite(p.hazard)?Math.min(Course.hazard.spike,Math.max(0,p.hazard)):0;
    const until=t>0?now+1000*t:0;
    if(until>(old?.downUntil||0))return {downUntil:until,downSpan:Math.max(t,old?.downUntil>now?old.downSpan||0:0)};
    return {downUntil:old?.downUntil||0,downSpan:old?.downSpan||0};
  }
  const elapsed=r=>Math.max(0,performance.now()-r.start);
  function active(r) { return Course.active(elapsed(r)/1000,r.drill); }
  function cancelTarget(r,b,now) {
    b.disabled=now+Course.shutdownTime*1000;
    b.gestureKind=b.gestureLeft=0;b.attack=null;b.ball=b.invis=b.slide=false;
    if(b.bot)io.to(r.host).emit('bd:botDisabled',{index:b.index});
    else {
      cancelers.get(b.id)?.();
      io.to(b.id).emit('bd:disabled',Course.shutdownTime*1000);
    }
  }
  function clear(r, a, b, now) {
    for (const w of active(r, now)) for (const [i,q] of w.parts.entries()) {
      if (!r.broken.has(w.id + ':' + i) && Course.blocksStrike(a,b,q,w.z,w.y)) return false;
    }
    return true;
  }
  io.on('connection', s => {
    let room = null,
      last = 0,
      cool = {},
      shieldUntil = 0,
      powerAt = 0,
      powerAir = false,
      ballUntil = 0,
      invisUntil = 0,
      ballHits = new Set(),
      strike = null, pendingPunch = null;
    function leave() {
      if (!room) return;
      release(room,s.id);room.players.delete(s.id);
      s.leave('bd:' + room.code);
      if (!room.players.size) rooms.delete(room.code);else if (room.host === s.id) {
        room.host = room.players.keys().next().value;
        io.to('bd:' + room.code).emit('bd:settings', {
          host: room.host,
          botCount: room.botCount
        });
      }
      room = null;
      cool = {};
      shieldUntil = 0;
      last = 0;
      powerAt = 0;
      powerAir = false;
      ballUntil = 0;
      invisUntil = 0;
      ballHits.clear();
      strike = pendingPunch = null;
    }
    s.on('bd:leave', leave);
    cancelers.set(s.id,()=>{
      strike=pendingPunch=null;ballUntil=powerAt=invisUntil=0;powerAir=false;ballHits.clear();
    });
    s.on('disconnect',()=>{leave();cancelers.delete(s.id);});
    s.on('bd:clock',(q,ack)=>{
      if(typeof ack!=='function')return;
      if(!room||q?.code!==room.code)return ack(null);
      ack({code:room.code,drill:room.drill,elapsed:elapsed(room),broken:[...room.broken.keys()]});
    });
    s.on('bd:join', (config, ack) => {
      if (typeof ack !== 'function') return;
      if (!config || config.build !== Course.build) return ack({
        ok:false, error:'Andere Blockblast-versie. Vernieuw de pagina en gebruik dezelfde update.'
      });
      let {code} = config;
      const n = config.bots;
      const open = config.open === true;
      if (typeof code !== 'string' || (code !== '' && !/^[A-Z0-9]{6}$/.test(code)) || (open && code)) return ack({
        ok:false, error:'Ongeldige code'
      });
      let r = open ? [...rooms.values()].find(x => x.open && x.players.size < 12)
                   : (code ? rooms.get(code) : undefined);
      if (code && (!r || r.open)) return ack({
        ok:false, error:'Privéparty niet gevonden. Houd het spel bij de host open en controleer de code.'
      });
      if (room === r && r) return ack({
        ok: true,
        build: Course.build,
        drill: r.drill,
        code: r.code,
        open: r.open,
        elapsed: elapsed(r),
        host: r.host,
        botCount: r.botCount,
        broken: [...r.broken.keys()]
      });
      if (r?.players.size >= 12) return ack({
        ok: false,
        error: 'Party vol'
      });
      if (!r && rooms.size >= 200) return ack({
        ok: false,
        error: 'Server vol'
      });
      leave();
      if (!r) {
        do {
          code = crypto.randomBytes(3).toString('hex').toUpperCase();
        } while (rooms.has(code));
        r = {
          code,
          open,
          start: performance.now(),
          // The host chooses only when creating a private room. Joining
          // clients always receive the room's schedule, including late joins.
          drill: !open && Number.isInteger(config.drill) && config.drill >= 0 &&
            config.drill < Course.standard ? config.drill : -1,
          players: new Map(),
          broken: new Map(),
          host: s.id,
          botCount: botCount(n),
          bots: new Map(),
          botCooldown: new Map()
        };
        rooms.set(code, r);
      }
      room = r;
      r.players.set(s.id, {
        id: s.id,
        x: 0,
        y: 0,
        z: 5,
        dir: 0,
        dive: false,
        speed: 0,
        stamp: Date.now(),
        shield: 0
      });
      s.join('bd:' + r.code);
      ack({
        ok: true,
        build: Course.build,
        drill: r.drill,
        code: r.code,
        open: r.open,
        elapsed: elapsed(r),
        host: r.host,
        botCount: r.botCount,
        broken: [...r.broken.keys()]
      });
    });
    s.on('bd:botCount', q => {
      if (!room || room.host !== s.id || !Number.isInteger(q?.bots)) return;
      room.botCount = botCount(q.bots);
      for (const [id, b] of room.bots) if (b.index >= room.botCount) {
        room.bots.delete(id);
        room.botCooldown.delete(id);
      }
      io.to('bd:' + room.code).emit('bd:settings', {
        host: room.host,
        botCount: room.botCount
      });
    });
    s.on('bd:botPoses', q => {
      const now = Date.now(), rows=q?.rows;
      if (!room || room.host !== s.id || !Array.isArray(rows) || rows.length !== room.botCount || now - (room.botStamp || 0) < 35) return;
      room.botStamp = now;
      for (let i = 0; i < rows.length; i++) {
        const q = rows[i];
        if (!q || !['x', 'y', 'z', 'dir'].every(k => Number.isFinite(q[k]))) continue;
        const id = 'bot:' + i,
          cap = (v, k) => Math.max(-k, Math.min(k, v));
        room.bots.set(id, {
          id,
          index: i,
          ...fallState(room.bots.get(id),q,now),
          disabled:room.bots.get(id)?.disabled||0,
          launchUntil:room.bots.get(id)?.launchUntil||0,
          bot: true,
          x: cap(q.x, 20),
          y: cap(q.y, 15),
          z: cap(q.z, 27),
          dir: cap(q.dir, 7),
          ground: q.ground === true,
          dive: q.dive === true,
          prone: q.prone === true,
          fall: q.fall === true,
          glide: q.glide === true,
          slide: q.slide === true,
          ball: q.ball === true,
          attack: q.attack === 'punch' ? 'punch' : null,
          stamp: now,
          shield: 0
        });
      }
    });
    s.on('bd:botAttack', q => {
      const now = Date.now();
      if (!room || room.host !== s.id || !q || !Number.isInteger(q.index) || !['x', 'y', 'z', 'dir'].every(k => Number.isFinite(q[k]))) return;
      const a = room.bots.get('bot:' + q.index),
        b = room.players.get(q.target);
      if (!a || !b || now - a.stamp > 350 || now - b.stamp > 350 || a.fall || b.fall || a.y < -1.42 || b.y < -1.42 || b.shield > now || now < (room.botCooldown.get(a.id) || 0) || Math.hypot(a.x - q.x, a.z - q.z) > .9 || Math.abs(a.y - q.y) > .9) return;
      if (a.downUntil > now || a.disabled>now || !Course.contact(q, b) || !clear(room, q, b, now)) return;
      room.botCooldown.set(a.id, now + cd.punch);
      impact(room, b, Course.impact(q,b,'punch',false,false,false,a.dive&&!a.ground&&!a.slide&&!a.glide));
    });
    s.on('bd:pose', p => {
      const now = Date.now();
      if (!room || !p || !['x', 'y', 'z', 'dir'].every(k => typeof p[k] === 'number' && Number.isFinite(p[k]))) return;
      const previous=room.players.get(s.id);
      // A dive transition must arrive even directly after a normal pose.
      const freshDive=p.dive===true && p.ground===false && p.prone===true && !p.slide && !p.fall &&
        !previous.dive && now>=(previous.downUntil||0) && now-(previous.diveEdgeAt||0)>=60;
      const freshGlide=p.glide===true && previous.dive && !previous.glide;
      const gestureChanged=Number.isInteger(p.gestureKind)&&p.gestureKind>=0&&p.gestureKind<=3&&
        p.gestureKind!==(previous.gestureKind||0)&&now-(previous.gestureAt||0)>=40;
      if(now-last<15&&!gestureChanged&&!freshDive&&!freshGlide&&!(p.hazard>0&&!(previous.downUntil>now)))return;
      last = now;
      const clamp = (v, n) => Math.max(-n, Math.min(n, v)),
        old = room.players.get(s.id),
        x = clamp(p.x, 20),
        z = clamp(p.z, 27),
        moved = Math.hypot(x-old.x,z-old.z),
        speed = Math.min(24,moved/Math.max(.035,(now-old.stamp)/1000)),
        diving = p.dive === true && !p.ground && !p.slide && !p.fall && !(old.downUntil>now),
        diveAge = diving && Number.isFinite(p.diveAge) ? Math.min(1,Math.max(0,p.diveAge)) : 0,
        diveDelta = diveAge-(old.diveAge||0),
        sameDive = diving && old.dive && old.diveAt && diveDelta >= -.015,
        diveSpeed = sameDive ? (diveDelta >= .008 && diveDelta <= .24 ?
          Math.min(14,moved/diveDelta) : diveDelta < .008 ? old.diveSpeed||0 : 0) : 0;
      if(p.hazard>0){
        strike=pendingPunch=null;
        ballUntil=powerAt=0;
      }
      if (powerAt && now - powerAt < 4500) {
        if (p.ground === false && p.y > old.y + .03) powerAir = true;
        if (powerAir && p.ground === true && now - powerAt > 300 && p.y <= old.y + .1) {
          for (const k of Object.keys(cd)) if (k !== 'power') cool[k] = 0;
          powerAt = 0;
          powerAir = false;
        }
      } else if (powerAt) {
        powerAt = 0;
        powerAir = false;
      }
      room.players.set(s.id, {
        id: s.id,
        x,
        y: clamp(p.y, 15),
        z,
        dir: clamp(p.dir, 7),
        ground: p.ground === true,
        gestureAt:gestureChanged?now:old.gestureAt||0,
        gestureKind: !(old.disabled>now) && !p.fall &&
          Number.isInteger(p.gestureKind) && p.gestureKind >= 1 && p.gestureKind <= 3 ? p.gestureKind : 0,
        gestureLeft: Number.isFinite(p.gestureLeft) ? Math.min(Course.tauntDuration, Math.max(0, p.gestureLeft)) : 0,
        dive: diving,
        prone: p.prone === true,
        fall: p.fall === true,
        glide: p.glide === true,
        slide: p.slide === true,
        speed,
        diveAt: diving ? (sameDive ? old.diveAt : now-Math.min(.09,diveAge)*1000) : 0,
        diveAge,
        diveSpeed,
        diveEdgeAt:freshDive?now:old.diveEdgeAt||0,
        recentDiveUntil:diving?now+190:old.recentDiveUntil||0,
        launchUntil:old.launchUntil||0,
        stamp: now,
        shield: shieldUntil,
        disabled: old.disabled || 0,
        hitAt: old.hitAt || 0,
        spikeAt:p.spikeReady && p.hazard>0 && !(old.downUntil>now) ?
          now-1000*Math.max(0,Course.hazard.spike-p.hazard) : p.hazard>0?old.spikeAt:0,
        ...fallState(old,p,now),
        ball: ballUntil > now,
        invis: invisUntil > now
      });
      if(pendingPunch&&!pendingPunch.hit&&!pendingPunch.slidePunch&&
          now-pendingPunch.start<=Course.timing.punch[1]*1000 && diving){
        if(!pendingPunch.divePunch)pendingPunch.aim=Math.atan2(Math.sin(p.dir),Math.cos(p.dir));
        pendingPunch.divePunch=true;
      }
      if (ballUntil > now) {
        const a = room.players.get(s.id);
        for (const b of targets(room)) {
          const dx = b.x - a.x,
            dz = b.z - a.z,
            d = Math.hypot(dx, dz);
          if (a.fall || b.fall || b === a || d < .01 || d >= 1.1 || Math.abs(a.y - b.y) >= .8 || b.shield > now || ballHits.has(b.id) || now - b.stamp > 350 || !clear(room, a, b, now)) continue;
          ballHits.add(b.id);
          impact(room, b, {
            dx: dx / d,
            dz: dz / d,
            force: 6,
            up: 3,
            stun: .35
          });
        }
      }
    });
    s.on('bd:release',()=>{if(room?.grips?.some(g=>g.from===s.id))release(room,s.id);});
    s.on('bd:rebound',()=>{
      const a=room?.players.get(s.id),now=Date.now();
      if(!a?.spikeAt || a.fall || now-a.spikeAt<22 || now-a.spikeAt>235 || a.downUntil<=now ||
          a.disabled>now || cool.punch>now || a.launchUntil>now)return;
      a.spikeAt=a.downUntil=a.downSpan=0;
      cool.punch=now+cd.punch-100;
      io.to('bd:'+room.code).emit('bd:abilityFx',{id:s.id,kind:'punch',hit:false,retry:false});
    });
    s.on('bd:punch', q => {
      const now = Date.now(), r = room, a = r?.players.get(s.id);
      if (busy(r,s.id) || !a || !q || !Number.isFinite(q.aim) || Math.abs(q.aim)>Math.PI+.001 ||
          a.fall || a.y < -1.65 || now-a.stamp>350 ||
          now<(cool.punch||0) || now<(a.disabled||0) || now<a.downUntil) return;
      cool.punch=now+cd.punch-100;
      invisUntil=0;
      const eligible=(me,pressed)=>{
        if(!me.dive || me.ground || !me.diveAt || me.diveAt>pressed)return false;
        const age=(pressed-me.diveAt)/1000;
        if(!Number.isFinite(q.diveAge))return Course.superWindow(age,me.speed,.028);
        // Prefer the press-time game clock, corroborated by the server's
        // latest dive age and motion. Browser frames can take much longer
        // than a simulation step, so wall-clock speed alone loses valid hits.
        return age<=.7 && Math.abs(me.diveAge-q.diveAge)<=.095 &&
          Course.superWindow(q.diveAge,Math.max(me.speed,me.diveSpeed));
      };
      // Only a slide registered here can prime a combo. An immediate second
      // tap can arrive before the first slide pose passes the pose rate limit.
      const slideAge = strike?.kind === 'slide' ? now-strike.start : Infinity;
      const slidePunch = q.slidePunch === true && strike?.windup === true &&
        slideAge <= Course.timing.slide[2]*1000+55 && (a.slide || slideAge <= 80);
      const aimedSuper=!slidePunch && q.superPunch===true;
      const eligibleDive=me=>!slidePunch&&!me.slide&&!me.ball&&
        ((me.dive&&!me.ground&&me.diveAt>0) ||
          (me.glide&&me.recentDiveUntil>=Date.now()));
      const shot={start:now,aim:q.aim,hit:false,slidePunch,
        divePunch:eligibleDive(a),superPunch:aimedSuper && eligible(a,now)};
      strike=null;
      pendingPunch=shot;
      const details={id:s.id,kind:'punch',slidePunch};
      io.to('bd:'+r.code).emit('bd:abilityFx',{...details,superPunch:shot.superPunch,hit:false,retry:false});
      function contact(planned){
        if(room!==r||pendingPunch!==shot||shot.hit)return;
        const t=Date.now(), me=r.players.get(s.id);
        const [open,close]=Course.timing.punch;
        if(!me||me.fall||me.downUntil>t||me.y< -1.65||t-me.stamp>350||t<(me.disabled||0)||me.hitAt>shot.start)return;
        // A pose just before the punch can be rate-limited. Accept a newer
        // motion sample only if it corroborates a dive already begun at press.
        // Neither the timing nor the angle of Superpunch is widened.
        if(aimedSuper && eligible(me,shot.start)) shot.superPunch=true;
        if(eligibleDive(me))shot.divePunch=true;
        if(planned>close||t-shot.start>close*1000+55)return;
        const a={...me,dir:shot.aim};
        let precision=shot.superPunch&&planned<=Course.superContactEnd&&t-shot.start<=Course.superContactEnd*1000+35;
        const find=prec=>targets(r).filter(p=>p.id!==s.id&&p.shield<=t&&t-p.stamp<=350&&
          Course.contact(a,p,'punch',prec)&&clear(r,a,p,t))
          .sort((x,y)=>Math.hypot(x.x-a.x,x.z-a.z)-Math.hypot(y.x-a.x,y.z-a.z))[0];
        let b=find(precision);
        if(!b&&precision){precision=false;b=find(false);}
        if(!b)return;
        shot.hit=true;
        const highPunch=precision&&a.y>.48&&!a.glide&&!a.slide;
        const effect=Course.impact(a,b,'punch',precision,highPunch,shot.slidePunch,shot.divePunch);
        impact(r,b,effect);
        io.to('bd:'+r.code).emit('bd:abilityFx',{...details,superPunch:precision,highPunch,
          hit:true,retry:true,victim:b.id,down:effect.stun,hardLaunch:effect.hardLaunch});
      }
      const [open,end]=Course.timing.punch;
      for(let elapsed=open;elapsed<=end;elapsed+=.040) {
        const planned=elapsed;
        setTimeout(()=>contact(planned),Math.round(planned*1000)).unref();
      }
    });
    s.on('bd:ability', q => {
      const now = Date.now();
      if (!room || busy(room,s.id) || !q || q.kind === 'punch' || !Object.hasOwn(cd, q.kind)) return;
      const a = room.players.get(s.id),
        kind = q.kind,
        repeat = q.retry === true;
      if (!a || a.fall || now - a.stamp > 350 || a.y < -1.65 || now < (a.disabled || 0) || now < a.downUntil) return;
      if (repeat) {
        const window = Course.timing[kind];
        if (!window || !strike || strike.kind !== kind || strike.hit ||
            (strike.windup && now - strike.start < window[0]*1000 - 20) ||
            now - strike.start > ((strike.superPunch ? Course.superContactEnd : window[1]) - (strike.windup ? 0 : window[0])) * 1000 + (strike.superPunch ? 18 : 55) ||
            now - strike.last < 30) return;
        strike.last = now;
      } else {
        if (now < (cool[kind] || 0)) return;
        if (kind === 'slide' && q.windup !== true) return;
        cool[kind] = now + cd[kind] - 100;
        strike = {
          kind,
          start: now,
          last: kind === 'slide' ? 0 : now,
          windup: kind === 'slide',
          victims:kind==='slide'?new Set():null,
          hit: false,
          superPunch: kind === 'punch' && q.superPunch === true && a.dive && !a.ground &&
            a.diveAt > 0 && Course.superWindow((now - a.diveAt) / 1000 - Course.timing.punch[0], a.speed, .028),
          highPunch: a.y > .48 && !a.glide && !a.slide
        };
      }
      if (strike.windup && !repeat) {
        invisUntil = 0;
        io.to('bd:' + room.code).emit('bd:abilityFx', {id:s.id, kind, hit:false, retry:false});
        return;
      }
      let hit = false;
      const superPunch = strike.superPunch;
      if(kind==='banana'){
        if(repeat)return;
        const id=crypto.randomUUID(),q=Course.peel(a,s.id);
        (room.peels??=new Map()).set(id,{q,last:now});
        io.to('bd:'+room.code).emit('bd:peel',{id,q});
        hit=true;
      }else{
        const nearby=targets(room).filter(b=>b!==a&&!strike.victims?.has(b.id)&&now-b.stamp<=350&&
          Course.contact(a,b,kind)&&clear(room,a,b,now)).sort((b,c)=>Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(a.x-c.x,a.z-c.z));
        for(const b of nearby){
          if(kind==='hug'){
            if(busy(room,b.id)||b.downUntil>now)continue;
            const g={from:s.id,to:b.id,end:now+1450};
            (room.grips??=[]).push(g);
            io.to('bd:'+room.code).emit('bd:grip',g);
            hit=true;break;
          }
          strike.victims.add(b.id);
          impact(room,b,Course.impact(a,b,kind));
          hit=true;
        }
      }
      strike.hit = kind!=='slide' && (hit || !Course.timing[kind]);
      if (!repeat || hit) io.to('bd:' + room.code).emit('bd:abilityFx', {
        id: s.id,
        kind,
        superPunch,
        highPunch: strike.highPunch,
        hit,
        retry: repeat
      });
    });
    s.on('bd:break', (q, ack) => {
      const finish = accepted => {
        if (typeof ack === 'function') ack(accepted);
      };
      const now = Date.now();
      if (!room || !q || !Number.isInteger(q.wave) || !Number.isInteger(q.part) || q.wave < 0 || q.part < 0) return finish(false);
      const a = room.players.get(s.id),
        w = active(room, now).find(w => w.id === q.wave),
        b = w?.parts[q.part],
        key = q.wave + ':' + q.part;
      if (room.broken.has(key)) return finish(true);
      const compact = a.dive || a.slide || a.prone && (!a.ground || a.glide) || ballUntil > now || now < (cool.slide || 0) - 8500;
      if (!b?.cracked || now < a.downUntil || !compact || now - a.stamp > 350 || a.fall || Math.abs(a.x - b.x) > b.half + .75 || Math.abs(a.z - w.z) > b.depth + 1.9 || a.y > b.h + w.y + .35 || a.y + 1 < b.bottom + w.y) return finish(false);
      room.broken.set(key, now);
      io.to('bd:' + room.code).emit('bd:broken', {
        wave: q.wave,
        part: q.part
      });
      finish(true);
    });
  });
  const timer = setInterval(() => {
    let now = Date.now();
    for (const r of rooms.values()) {
      for(const g of r.grips||[]){
        const a=r.players.get(g.from),b=r.players.get(g.to)||r.bots.get(g.to);
        if(!a||!b||g.end<=now||a.fall||b.fall||a.downUntil>now||b.downUntil>now||
          now-a.stamp>550||now-b.stamp>550||Math.hypot(a.x-b.x,a.z-b.z)>2.25||
          Math.abs(a.y-b.y)>1.3||!clear(r,a,b,now))release(r,g.from);
      }
      if(r.peels?.size){
        const rows=active(r).map(w=>({...w,parts:w.parts.filter((_,i)=>!r.broken.has(w.id+':'+i))}));
        const actors=targets(r).filter(a=>now-a.stamp<400&&!(a.downUntil>now));
        for(const [id,v] of r.peels){
          const hit=Course.advancePeel(v.q,(now-v.last)/1000,rows,actors);
          v.last=now;
          if(hit){
            if(hit!==true)impact(r,hit,Course.slipHit(v.q,hit));
            r.peels.delete(id);io.to('bd:'+r.code).emit('bd:peel',{id,q:null});
          }
        }
      }
      for (const [k, t] of r.broken) if (now - t > 15000) r.broken.delete(k);
      io.to('bd:' + r.code).emit('bd:poses', targets(r).map(a => ({
        ...a,
        // Don't extend a taunt when the same pose is broadcast again.
        disabledLeft:Math.max(0,((a.disabled||0)-now)/1000),
        gestureLeft: a.gestureKind && !(a.downUntil > now) && !(a.disabled>now) ?
          Math.max(0, a.gestureLeft - (now - a.stamp) / 1000) : 0,
        down: Math.max(0, ((a.downUntil || 0) - now)/1000),
        launchLeft: Math.max(0,((a.launchUntil||0)-now)/1000),
        collidable: now - a.stamp < 600 && !a.fall && !(a.launchUntil>now)
      })));
    }
  }, 50);
  timer.unref();
};
