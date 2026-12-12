'use strict';

const crypto = require('crypto');
module.exports = function installLiberty(io) {
  const ns = io.of('/liberty'),
    rooms = new Map(),
    CAP = 8,
    channel = r => 'liberty:' + r.code;
  const num = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const angle = v => Math.atan2(Math.sin(v), Math.cos(v));
  const name = v => typeof v === 'string' ? v.replace(/[<>\x00-\x1f]/g, '').trim().slice(0, 20) || 'Speler' : 'Speler';
  const info = r => ({
    code: r.code,
    visibility: r.visibility,
    count: r.members.size,
    capacity: CAP,
    host: r.host,
    hostName: r.members.get(r.host)?.name,
    spawn: r.spawn,
    pvp: r.pvp
  });
  const roster = r => ({
    ...info(r),
    members: [...r.members].map(([id, m]) => ({
      id,
      name: m.name,
      slot: m.slot
    }))
  });
  const ack = cb => typeof cb === 'function' ? cb : () => {};
  const get = s => rooms.get(s.data.libertyCode);
  function leave(s) {
    const r = get(s);
    delete s.data.libertyCode;
    if (!r) return;
    s.leave(channel(r));
    r.members.delete(s.id);
    if (!r.members.size) {
      rooms.delete(r.code);
      return;
    }
    if (r.host === s.id) r.host = r.members.keys().next().value;
    ns.to(channel(r)).emit('members', roster(r));
  }
  function join(s, r, n, cb) {
    if (!r) return cb({
      ok: false,
      error: 'Room niet gevonden.'
    });
    if (get(s) === r) return cb({
      ok: true,
      ...roster(r),
      slot: r.members.get(s.id).slot,
      id: s.id
    });
    if (r.members.size >= CAP) return cb({
      ok: false,
      error: 'Room is vol.'
    });
    leave(s);
    let slot = 0;
    while ([...r.members.values()].some(m => m.slot === slot)) slot++;
    r.members.set(s.id, {
      name: name(n),
      slot,
      last: 0,
      state: null,
      lastAction: 0,
      hp: 100,
      protectedUntil: Date.now() + 2500
    });
    s.data.libertyCode = r.code;
    s.join(channel(r));
    cb({
      ok: true,
      ...roster(r),
      slot,
      id: s.id
    });
    ns.to(channel(r)).emit('members', roster(r));
  }
  function pose(v) {
    if (!v || !num(v.x, -3000, 3000) || !num(v.z, -3000, 3000) || !num(v.y, -50, 600) || !num(v.a, -1e8, 1e8)) return null;
    return {
      x: v.x,
      y: v.y,
      z: v.z,
      a: angle(v.a),
      pitch: num(v.pitch, -.8, .8) ? v.pitch : 0
    };
  }
  ns.on('connection', s => {
    let lastRequest = 0;
    function limited(cb) {
      const t = Date.now();
      if (t - lastRequest < 250) {
        cb({
          ok: false,
          error: 'Probeer opnieuw.'
        });
        return true;
      }
      lastRequest = t;
      return false;
    }
    s.on('create', (d, cb) => {
      cb = ack(cb);
      if (limited(cb)) return;
      if (rooms.size >= 250) return cb({
        ok: false,
        error: 'Server is vol.'
      });
      let code;
      do {
        code = crypto.randomBytes(3).toString('hex').toUpperCase();
      } while (rooms.has(code));
      const r = {
        code,
        visibility: d?.visibility === 'public' ? 'public' : 'private',
        spawn: d?.spawn === 1 ? 1 : 0,
        pvp: d?.pvp === true,
        host: s.id,
        members: new Map()
      };
      rooms.set(code, r);
      join(s, r, d?.name, cb);
    });
    s.on('join', (d, cb) => {
      cb = ack(cb);
      if (limited(cb)) return;
      join(s, rooms.get(typeof d?.code === 'string' ? d.code.trim().toUpperCase() : ''), d?.name, cb);
    });
    s.on('list', (_d, cb) => {
      cb = ack(cb);
      if (limited(cb)) return;
      cb({
        ok: true,
        rooms: [...rooms.values()].filter(r => r.visibility === 'public' && r.members.size < CAP).slice(0, 50).map(info)
      });
    });
    s.on('leave', (_d, cb) => {
      leave(s);
      ack(cb)({
        ok: true
      });
    });
    s.on('pose', d => {
      const r = get(s),
        m = r?.members.get(s.id),
        t = Date.now();
      if (!m || t - m.last < 40) return;
      const p = pose(d),
        car = pose(d?.car);
      if (!p || !car || typeof d.inCar !== 'boolean') return;
      const damage = {};
      for (const k of ['front', 'back', 'left', 'right']) damage[k] = num(d.damage?.[k], 0, 1) ? d.damage[k] : 0;
      const paint = Array.isArray(d.paint) && d.paint.length === 3 && d.paint.every(x => num(x, 0, 1)) ? d.paint : [.68, .1, .08];
      if (d.inCar) Object.assign(car, p);
      m.state = {
        ...p,
        car,
        inCar: d.inCar,
        walking: d.walking === true,
        speed: num(d.speed, -40, 40) ? d.speed : 0,
        armed: d.armed === true,
        crouched: !d.inCar && d.crouched===true,
        jumping: !d.inCar && d.jumping===true,
        damage,
        paint
      };
      m.last = t;
    });
    s.on('action', d => {
      const r = get(s),
        m = r?.members.get(s.id),
        t = Date.now(),
        p = m?.state;
      if (!p || p.inCar || t - m.last > 900 || !['punch', 'shot'].includes(d?.kind) || t - m.lastAction < (d.kind === 'shot' ? 250 : 420)) return;
      m.lastAction = t;
      const a = angle(num(d.a, -1e8, 1e8) ? d.a : p.a);
      if (Math.abs(angle(a - p.a)) > .6) return;
      const shot = d.kind === 'shot',
        len = shot && num(d.len, .1, 34) ? d.len : shot ? 26 : 0;
      const pitch=shot && num(d.pitch,-1.55,1.55) ? d.pitch : 0;
      ns.to(channel(r)).emit('action', {
        pitch,crouched:p.crouched,
        id: s.id,
        kind: d.kind,
        x: p.x,
        y: p.y,
        z: p.z,
        a,
        len
      });
      if (!r.pvp || typeof d.target !== 'string' || d.target === s.id) return;
      const victim = r.members.get(d.target),
        v = victim?.state;
      if (!v || v.inCar || t - victim.last > 900 || t < victim.protectedUntil) return;
      const dx = v.x - p.x,
        dz = v.z - p.z,
        forward = dx * Math.sin(a) + dz * Math.cos(a),
        side = Math.abs(dx * Math.cos(a) - dz * Math.sin(a));
      if (forward<0 || side>1.05) return;
      if (shot) {
        const distance=forward/Math.max(.02,Math.cos(pitch));
        const height=p.y+(p.crouched?.73:1.26)-Math.sin(pitch)*distance;
        if (distance>Math.min(34,len+1.5) || height<v.y-.28 || height>v.y+(v.crouched?1.13:1.66)+.28) return;
      } else if (Math.abs(v.y-p.y)>1.5 || forward>2.15) return;
      victim.hp = clamp(victim.hp - (shot ? 28 : 18), 0, 100);
      const respawn = victim.hp === 0;
      if (respawn) {
        victim.hp = 100;
        victim.protectedUntil = t + 4000;
        victim.state = null;
      }
      ns.to(channel(r)).emit('hit', {
        id: d.target,
        by: s.id,
        hp: victim.hp,
        respawn,
        kind: d.kind
      });
    });
    s.on('disconnect', () => leave(s));
  });
  const timer = setInterval(() => {
    const t = Date.now();
    for (const r of rooms.values()) {
      const states = [];
      for (const [id, m] of r.members) if (m.state && t - m.last < 3000) states.push({
        id,
        name: m.name,
        slot: m.slot,
        hp: m.hp,
        ...m.state
      });
      ns.to(channel(r)).volatile.emit('snapshot', states);
    }
  }, 67);
  timer.unref?.();
  return {
    rooms,
    ns,
    close: () => clearInterval(timer)
  };
};
