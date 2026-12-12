(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  let room = null,
    socket = null,
    bridge = null,
    busy = false,
    states = new Map(),
    labels = new Map(),
    lastSend = 0,
    hp = 100;
  const panel = $('partyPanel'),
    notice = $('partyNotice'),
    list = $('partyList');
  function msg(t) {
    notice.textContent = t;
  }
  function show() {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) {
      bridge?.clearKeys();
      if (!room) msg(socket?.connected ? 'Kies een room.' : 'Verbinding maken…');
    }
  }
  $('partyOpen').onclick = show;
  $('partyClose').onclick = show;
  function clear() {
    states.clear();
    for (const l of labels.values()) l.remove();
    labels.clear();
  }
  function update() {
    $('partyOpen').textContent = room ? `Party ${room.code} · ${room.count}/${room.capacity}` : 'Multiplayer';
    $('partyLeave').disabled = !room;
    $('partyRoster').textContent = room ? `${room.visibility === 'public' ? 'Openbaar' : 'Privé'} · ${room.code} · PvP ${room.pvp ? 'aan' : 'uit'} · ${room.members.map(m => m.name).join(', ')}` : 'Solo · Geen room';
    $('partyHP').textContent = room && room.pvp ? 'HP ' + hp : '';
  }
  function reset(t) {
    room = null;
    hp = 100;
    clear();
    update();
    msg(t);
  }
  function connect() {
    if (socket) return socket;
    if (typeof io !== 'function') {
      msg('Multiplayer vereist de Render-server (Socket.IO ontbreekt).');
      return null;
    }
    socket = io('/liberty', {
      autoConnect: false
    });
    socket.on('connect', () => msg('Verbonden · kies een room.'));
    socket.on('connect_error', () => msg('Server niet bereikbaar. Controleer of de nieuwste server is gedeployed.'));
    socket.on('disconnect', () => reset('Verbinding verbroken. Je speelt nu solo; join opnieuw om samen te spelen.'));
    socket.on('members', r => {
      if (room?.code !== r.code) return;
      room = {
        ...room,
        ...r
      };
      const ids = new Set(r.members.map(m => m.id));
      for (const id of states.keys()) if (!ids.has(id)) {
        states.delete(id);
        labels.get(id)?.remove();
        labels.delete(id);
      }
      update();
    });
    socket.on('snapshot', rows => {
      if (!room || !Array.isArray(rows)) return;
      const now = performance.now(),
        seen = new Set();
      for (const row of rows) {
        if (row.id === socket.id) {
          hp = row.hp;
          continue;
        }
        seen.add(row.id);
        let old = states.get(row.id);
        if (!old) {
          old = {
            ...row,
            car: {
              ...row.car
            },
            target: row,
            last: now,
            swing: 0,
            stun: 0
          };
          states.set(row.id, old);
        }
        old.target = row;
        old.last = now;
      }
      for (const [id, v] of states) if (!seen.has(id) && now - v.last > 350) {
        states.delete(id);
        labels.get(id)?.remove();
        labels.delete(id);
      }
      update();
    });
    socket.on('action', d => {
      if (!room || d.id === socket.id) return;
      const v = states.get(d.id);
      if (v) {
        v.swing = d.kind === 'shot' ? .20 : .32;
        v.armed = d.kind === 'shot';
      }
      bridge?.effect(d);
    });
    socket.on('hit', d => {
      if (!room) return;
      if (d.id === socket.id) {
        hp = d.hp;
        bridge?.hit(d);
        update();
      } else {
        const v = states.get(d.id);
        if (v) v.stun = d.respawn ? .55 : .18;
      }
    });
    socket.connect();
    return socket;
  }
  $('partyOpen').addEventListener('click', () => {
    if (!panel.hidden) connect();
  });
  function request(event, data, done) {
    if (!bridge) {
      msg('De stadskaart wordt nog geladen.');
      return;
    }
    const s = connect();
    if (!s || busy) return;
    if (!s.connected) {
      msg('Nog geen verbinding. Probeer opnieuw zodra verbonden.');
      return;
    }
    busy = true;
    s.timeout(5000).emit(event, data, (err, result) => {
      busy = false;
      if (err || !result?.ok) {
        msg(result?.error || 'Server reageert niet.');
        return;
      }
      done(result);
    });
  }
  const playerName = () => ($('partyName').value.trim() || 'Speler').slice(0, 20);
  function joined(r) {
    if (room?.code === r.code) {
      panel.hidden = true;
      return;
    }
    room = r;
    hp = 100;
    clear();
    update();
    msg('Room ' + r.code + ' · deel deze code met je vrienden.');
    bridge?.spawn(r.spawn, r.slot).catch(e => msg('Startplek: ' + e.message));
    panel.hidden = true;
  }
  $('partyCreate').onclick = () => request('create', {
    name: playerName(),
    visibility: $('partyVisibility').value,
    pvp: $('partyPvP').checked,
    spawn: bridge?.which() || 0
  }, joined);
  $('partyJoin').onclick = () => request('join', {
    name: playerName(),
    code: $('partyCode').value
  }, joined);
  $('partyRefresh').onclick = () => request('list', {}, r => {
    list.replaceChildren();
    if (!r.rooms.length) {
      list.textContent = 'Geen openbare rooms.';
      return;
    }
    for (const v of r.rooms) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${v.hostName} · ${v.count}/${v.capacity} · ${v.code} · ${v.pvp ? 'PvP' : 'Vrij rijden'}`;
      b.onclick = () => request('join', {
        code: v.code,
        name: playerName()
      }, joined);
      list.append(b);
    }
  });
  $('partyLeave').onclick = () => request('leave', {}, () => reset('Room verlaten. Je speelt nu solo.'));
  try {
    $('partyName').value = localStorage.getItem('fredLibertyName') || '';
    $('partyName').addEventListener('change', () => localStorage.setItem('fredLibertyName', playerName()));
  } catch {}
  function smooth(o, t, dt) {
    if (!o || !t) return;
    const k = Math.hypot(o.x - t.x, o.z - t.z) > 20 ? 1 : 1 - Math.exp(-dt * 15);
    for (const n of ['x', 'y', 'z', 'pitch']) o[n] = (o[n] || 0) + ((t[n] || 0) - (o[n] || 0)) * k;
    const d = Math.atan2(Math.sin(t.a - o.a), Math.cos(t.a - o.a));
    o.a += d * k;
  }
  function advance(dt, pose) {
    if (!room || !socket?.connected) return;
    const now = performance.now();
    if (now - lastSend >= 66) {
      lastSend = now;
      if (pose) socket.volatile.emit('pose', pose);
    }
    for (const [id, v] of states) {
      if (now - v.last > 3000) {
        states.delete(id);
        labels.get(id)?.remove();
        labels.delete(id);
        continue;
      }
      smooth(v, v.target, dt);
      smooth(v.car, v.target.car, dt);
      for (const k of ['inCar', 'walking', 'crouched', 'jumping', 'damage', 'paint', 'speed', 'name']) v[k] = v.target[k];
      v.duck=(v.duck||0)+(Number(!!v.crouched)-(v.duck||0))*(1-Math.exp(-dt*17));
      v.swing = Math.max(0, v.swing - dt);
      v.stun = Math.max(0, v.stun - dt);
      if (v.swing === 0) v.armed = v.target.armed;
    }
  }
  function showNames(vp, local) {
    for (const [id, v] of states) {
      let l = labels.get(id);
      if (!l) {
        l = document.createElement('div');
        l.className = 'remoteName';
        $('partyLabels').append(l);
        labels.set(id, l);
      }
      const x = v.x,
        y = v.y + 2.25,
        z = v.z,
        w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15],
        nx = (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w,
        ny = (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w;
      const visible = w > 0 && Math.abs(nx) < 1.1 && Math.abs(ny) < 1.1 && Math.hypot(x - local.x, z - local.z) < 100;
      l.hidden = !visible;
      if (visible) {
        l.textContent = v.name;
        l.style.left = (nx + 1) * 50 + '%';
        l.style.top = (1 - ny) * 50 + '%';
      }
    }
  }
  window.LibertyOnline = {
    attach: b => {
      bridge = b;
    },
    advance,
    players: () => [...states.values()],
    cars: () => [...states.values()].map(v => v.car),
    showNames,
    active: () => !!room,
    menu: () => !panel.hidden,
    action: d => {
      if (room && socket?.connected) socket.emit('action', d);
    }
  };
  update();
})();
