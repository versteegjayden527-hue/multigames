(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  if (!window.THREE) {
    $('msg').textContent = '3D-engine ontbreekt';
    $('status').textContent = '3D-engine ontbreekt. Controleer de serverupdate.';
    return;
  }
  const Course = window.Blockblast;
  const CLIENT_BUILD = 'fred-motion-25';
  if (!Course || Course.build !== CLIENT_BUILD) {
    $('status').textContent = Course ? 'Blockdash-versies verschillen. Vervang alle spelbestanden en vernieuw de pagina.' : 'blockdash-course.js ontbreekt. Upload alle spelbestanden.';
    return;
  }
  const T = THREE,
    s = new T.Scene();
  s.background = new T.Color(0x160c33);
  const c = new T.PerspectiveCamera(49, innerWidth / innerHeight, .1, 180);
  let r;
  try {
    r = new T.WebGLRenderer({antialias:true,stencil:true});
  } catch (error) {
    $('status').textContent = 'Deze browser kon 3D niet starten (WebGL). Open de game in Safari of Chrome met 3D-ondersteuning.';
    for (const id of ['play','practice','party','openParty']) $(id).disabled=true;
    console.error('Blockblast 3D:', error);
    return;
  }
  r.outputEncoding = T.sRGBEncoding;
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.setSize(innerWidth, innerHeight);
  document.body.prepend(r.domElement);
  s.add(new T.HemisphereLight(0xd3ebff, 0x665689, .79));
  const light = new T.DirectionalLight(0xffedcf, 1.04);
  light.position.set(-5, 12, 8);
  s.add(light);
  const rimLight = new T.DirectionalLight(0x82e0ec, .42);
  rimLight.position.set(6, 5, -8);
  s.add(rimLight);
  const mat = (color, emissive = 0) => new T.MeshStandardMaterial({
    color: new T.Color(color).convertSRGBToLinear(),
    emissive: new T.Color(emissive).convertSRGBToLinear(),
    roughness: .79
  });
  const boxGeo = new T.BoxGeometry(1, 1, 1);
  const box = (w, h, d, m, x, y, z, parent = s) => {
    const a = new T.Mesh(boxGeo, m);
    a.scale.set(w, h, d);
    a.position.set(x, y, z);
    parent.add(a);
    return a;
  };
  // Original procedural artwork: one tiled floor texture, one skyline texture, rounded platform and tubes.
  function tex(w, h, draw) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const t = new T.CanvasTexture(cv);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
    return t;
  }
  const floorTex = tex(1024, 1536, (g, w, h) => {
    g.fillStyle = '#0c092a';
    g.fillRect(0, 0, w, h);
    for (let row = 0; row < 18; row++) for (let col = 0; col < Course.lanes; col++) {
      const l = col * w / Course.lanes,
        t = row * h / 18,
        cw = w / Course.lanes,
        ch = h / 18;
      let tone = g.createLinearGradient(0, t, 0, t + ch);
      tone.addColorStop(0, '#2c2176');
      tone.addColorStop(.21, '#1c154f');
      tone.addColorStop(1, '#100d39');
      g.fillStyle = tone;
      g.fillRect(l + 1, t + 1, cw - 2, ch - 2);
      g.strokeStyle = '#7241ee';
      g.lineWidth = 2.7;
      g.strokeRect(l + 2, t + 2, cw - 4, ch - 4);
      g.strokeStyle = '#e65fea';
      g.lineWidth = 1.5;
      g.strokeRect(l + 4, t + 4, cw - 8, ch - 8);
      g.fillStyle = '#ffffff';
      g.fillRect(l - 1.6, t - 1.6, 3.2, 3.2);
    }
    const shade = g.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, '#fb50ee4f');
    shade.addColorStop(.07, '#af5aff00');
    shade.addColorStop(.88, '#af5aff00');
    shade.addColorStop(1, '#ff24cd52');
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < Course.lanes; i++) {
      const x = (i + .5) * w / Course.lanes;
      for (let j = 0; j < 2; j++) {
        g.strokeStyle = j ? '#ffcaff' : '#f955ff';
        g.lineWidth = 4;
        const y = h - 28 + j * 10;
        g.beginPath();
        g.moveTo(x - 15, y);
        g.lineTo(x, y - 8);
        g.lineTo(x + 15, y);
        g.stroke();
      }
    }
  });
  const tileMat = new T.MeshBasicMaterial({
      map: floorTex
    }),
    baseMat = mat(0x30216e),
    rimMat = new T.MeshBasicMaterial({
      color: 0xff4cf1
    }),
    rimOuter = new T.MeshBasicMaterial({
      color: 0xe500e2
    });
  function outline(w, d, rad) {
    const sh = new T.Shape(),
      x = -w / 2,
      y = -d / 2;
    sh.moveTo(x + rad, y);
    sh.lineTo(x + w - rad, y);
    sh.quadraticCurveTo(x + w, y, x + w, y + rad);
    sh.lineTo(x + w, y + d - rad);
    sh.quadraticCurveTo(x + w, y + d, x + w - rad, y + d);
    sh.lineTo(x + rad, y + d);
    sh.quadraticCurveTo(x, y + d, x, y + d - rad);
    sh.lineTo(x, y + rad);
    sh.quadraticCurveTo(x, y, x + rad, y);
    return sh;
  }
  function deck(w, d, depth, y, m) {
    const geo = new T.ExtrudeGeometry(outline(w, d, .55), {
        depth,
        bevelEnabled: false,
        curveSegments: 5
      }),
      a = new T.Mesh(geo, m);
    a.rotation.x = -Math.PI / 2;
    a.position.y = y;
    s.add(a);
    return a;
  }
  deck(18.35, 26.35, .43, -.46, baseMat);
  deck(18.27, 26.27, .065, -.045, rimOuter);
  deck(18.12, 26.12, .025, .02, rimMat);
  const tileGeo = new T.ShapeGeometry(outline(17.91, 25.91, .43), 6);
  const pos = tileGeo.attributes.position,
    uv = tileGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 17.91 + .5, pos.getY(i) / 25.91 + .5);
  const tiles = new T.Mesh(tileGeo, tileMat);
  tiles.rotation.x = -Math.PI / 2;
  tiles.position.y = .049;
  s.add(tiles);
  const railGlowMat = new T.MeshBasicMaterial({
    color: 0x7aff87,
    transparent: true,
    opacity: .15,
    depthWrite: false,
    blending: T.AdditiveBlending
  });
  const {end:LASER_END,radius:LASER_RADIUS,x:LASER_X,heights:LASER_HEIGHTS}=Course.rail;
  const railGlow = new T.CylinderGeometry(.229, .229, LASER_END*2, 12),
    ringBand = new T.CylinderGeometry(.292, .292, .053, 24);
  const railGeo = new T.CylinderGeometry(LASER_RADIUS, LASER_RADIUS, LASER_END*2, 12),
    railCore = new T.CylinderGeometry(.075, .075, LASER_END*2, 10),
    railMat = new T.MeshBasicMaterial({
      color: 0x72ff65
    }),
    railLight = new T.MeshBasicMaterial({
      color: 0xe2ffce
    }),
    railEndGeo = new T.SphereGeometry(.28, 14, 9),
    railEndMat = mat(0xc855db, 0x43004c);
  for (const x of [-LASER_X, LASER_X]) for (const y of LASER_HEIGHTS) {
    const rail = new T.Mesh(railGeo, railMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(x, y, 0);
    s.add(rail);
    const halo = new T.Mesh(railGlow, railGlowMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.copy(rail.position);
    s.add(halo);
    const core = new T.Mesh(railCore, railLight);
    core.rotation.x = Math.PI / 2;
    core.position.set(x, y + .035, 0);
    s.add(core);
    for (const z of [-LASER_END, LASER_END]) {
      const end = new T.Mesh(railEndGeo, railEndMat);
      end.scale.y = .7;
      end.position.set(x, y, z);
      s.add(end);
      const band = new T.Mesh(ringBand, railLight);
      band.position.copy(end.position);
      s.add(band);
    }
  }
  let seed = 31415;
  function rnd() {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  const skyTex = tex(1024, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1b092b');
    grad.addColorStop(.32, '#fd3793');
    grad.addColorStop(.53, '#85289c');
    grad.addColorStop(1, '#170828');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let y = 95; y < 260; y += 15) {
      g.fillStyle = 'rgba(255,24,164,.36)';
      g.fillRect(0, y, w, 5);
    }
    for (let i = 0; i < 420; i++) {
      const x = rnd() * w,
        y = rnd() * h;
      g.fillStyle = 'rgba(255,218,250,' + (.10 + rnd() * .45) + ')';
      g.fillRect(x, y, 1 + rnd() * 1.8, 1 + rnd() * 1.8);
    }
  });
  const sky = new T.Mesh(new T.CylinderGeometry(82, 82, 125, 48, 1, true), new T.MeshBasicMaterial({
    map: skyTex,
    side: T.BackSide,
    depthWrite: false
  }));
  sky.position.y = -13;
  sky.renderOrder = -10;
  s.add(sky);
  const cityTex = tex(64, 128, (g, w, h) => {
      g.fillStyle = '#130d25';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#983cba';
      g.fillRect(0, 0, w, 2);
      g.fillStyle = '#512d80';
      g.fillRect(0, 0, 1, h);
      g.fillStyle = 'transparent';
      g.fillRect(0, 0, w, h);
      for (let y = 6; y < 124; y += 8) for (let x = 5; x < 60; x += 8) {
        g.fillStyle = rnd() > .55 ? rnd() > .78 ? '#dc5fb6' : '#56429a' : '#201731';
        g.fillRect(x, y, 2, 4);
      }
    }),
    cityMat = new T.MeshBasicMaterial({
      map: cityTex,
      color: 0xf7deff
    });
  const skyline = new T.InstancedMesh(boxGeo, cityMat, 64),
    tower = new T.Object3D();
  for (let i = 0; i < 64; i++) {
    const a = i * Math.PI / 32,
      rad = 38 + rnd() * 12,
      h = 10 + rnd() * 17,
      w = 1.4 + rnd() * 2.9;
    tower.position.set(Math.cos(a) * rad, h / 2 - 17, Math.sin(a) * rad);
    tower.scale.set(w, h, w);
    tower.updateMatrix();
    skyline.setMatrixAt(i, tower.matrix);
  }
  skyline.instanceMatrix.needsUpdate = true;
  s.add(skyline);
  const starPos = [];
  for (let i = 0; i < 780; i++) starPos.push((rnd() - .5) * 140, -3 - rnd() * 30, (rnd() - .5) * 140);
  const starGeo = new T.BufferGeometry();
  starGeo.setAttribute('position', new T.Float32BufferAttribute(starPos, 3));
  s.add(new T.Points(starGeo, new T.PointsMaterial({
    color: 0xf0c6ef,
    size: .105,
    transparent: true,
    opacity: .65
  })));
  // Shared low-poly avatar geometry, with a curved cap, sneakers and a double stripe.
  const avatarGeo = new T.SphereGeometry(1, 22, 15),
    avatarMats = {
      skin: mat(0xffcb98),
      dark: mat(0x32383f),
      grey: mat(0x66757c),
      light: mat(0x87969d),
      white: mat(0xe5e8e5),
      eyes: mat(0x20282d),
      peach: mat(0xffa66e)
    };
  function sphere(p, m, x, y, z, sx, sy, sz) {
    let o = new T.Mesh(avatarGeo, m);
    o.scale.set(sx, sy, sz);
    o.position.set(x, y, z);
    p.add(o);
    return o;
  }
  const gloveMat = mat(0xe83e40),
    shieldMat = new T.MeshStandardMaterial({
      color: 0x56dfff,
      transparent: true,
      opacity: .22,
      roughness: .5
    });
  const contactMap = tex(64, 64, (g, w, h) => {
    const shade = g.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    shade.addColorStop(0, 'rgba(9,19,29,.84)');
    shade.addColorStop(.5, 'rgba(9,19,29,.56)');
    shade.addColorStop(1, 'rgba(9,19,29,0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
  });
  const shadowGeo = new T.PlaneGeometry(1.25, 1.25); // A soft pulse and a handful of dust motes mark jumps, glides and contacts.

  const symbols = {
    hug:'<path d="M12 19 3 10C-1 3 9 1 12 7C15 1 25 3 21 10Z M2 14Q3 21 10 21 M22 14Q21 21 14 21"/>',
    banana:'<path d="M16 3 19 2 20 6Q23 19 6 21L2 18Q16 16 17 6Z M5 19Q18 17 19 7"/>',
    punch: '<path d="M7 17v-4L4 9Q3 5 7 6l1-2q2-2 4 0 3-2 5 1 4-1 4 4l-1 5-3 3zm1 0v4h9v-4M7 12l4-1 2 2"/>',
    slide: '<path d="M3 19h18M3 9h6M2 13h4M10 5l5 4v3l5 2v2H8l-1-2 5-5"/>',
    shield: '<path d="M12 2l9 4-1 8-3 5-5 3-5-3-3-5-1-8zM8 12l3 3 6-7"/>',
    power: '<path d="M3 12l9-9 9 9M6 17l6-6 6 6M8 21h8"/>',
    slap: '<path d="M6 13V6q1-3 3 0v5-7q1-3 3 0v7-7q2-2 3 0v7-5q2-2 3 0v9q0 7-7 6l-4-1-5-8q0-2 2-1z"/>',
    ball: '<circle cx="12" cy="12" r="9"/><path d="M6 11q1-4 5-5m-2 14q9-2 10-13"/>',
    rewind: '<path d="M12 5l-9 7 9 7zm9 0-9 7 9 7z"/>',
    boost: '<path d="M14 2L4 14h7l-1 8 10-12h-7z"/>',
    invis: '<path d="M4 20V10a8 8 0 0 1 16 0v10l-4-3-4 4-4-4zM9 10v2m6-2v2"/>',
    spin: '<path d="M12 12a2 2 0 0 0-4 0 5 5 0 0 0 10 0 7 7 0 0 0-14 0 9 9 0 0 0 16 6M20 22v-5h-5"/>',
    shutdown: '<path d="M12 3v9m-5-7a9 9 0 1 0 10 0"/>'
  };
  const tones = {
    hug:'#ff518f',banana:'#ffbd17',
    punch: '#ff4e62',
    slide: '#15c3e4',
    shield: '#5b92ff',
    power: '#ffa61e',
    slap: '#ff7754',
    ball: '#458aff',
    rewind: '#8f75ff',
    boost: '#ffae20',
    invis: '#b678ff',
    spin: '#00ceae',
    shutdown: '#ef53af'
  };
  function glyph(k) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + symbols[k] + '</svg>';
  }
  const badgeMaps = {};
  for (const k of Object.keys(symbols)) {
    badgeMaps[k] = tex(112, 112, g => {
      g.fillStyle = '#fff';
      g.beginPath();
      g.roundRect(6, 5, 100, 85, 21);
      g.fill();
      g.beginPath();
      g.moveTo(40, 84);
      g.lineTo(56, 108);
      g.lineTo(72, 84);
      g.fill();
      g.translate(21, 12);
      g.scale(2.93, 2.93);
      g.strokeStyle = tones[k];
      g.lineWidth = 2.3;
      g.lineJoin = g.lineCap = 'round';
      for (const [, d] of symbols[k].matchAll(/ d="([^"]+)"/g)) g.stroke(new Path2D(d));
      if (k === 'ball') {
        g.beginPath();
        g.arc(12, 12, 9, 0, Math.PI * 2);
        g.stroke();
      }
    });
  }
  const punchIcon = badgeMaps.punch;
  const moteGeo = new T.SphereGeometry(1, 7, 5),
    dustMat = new T.MeshBasicMaterial({
      color: 0xe9f9ff
    });
  const ringGeo = new T.RingGeometry(.914, 1, 48),
    mobileFX = [];
  function puff(a, n, h = .18) {
    if (mobileFX.length > 65) return;
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(moteGeo, dustMat),
        angle = i * 6.283 / n;
      m.scale.setScalar(.079);
      m.position.set(a.x + .18 * Math.sin(angle), a.y + h, a.z + .18 * Math.cos(angle));
      s.add(m);
      mobileFX.push({
        m,
        vx: Math.sin(angle) * 1.3 - a.vx * .12,
        vz: Math.cos(angle) * 1.3 - a.vz * .12,
        life: .27,
        t: 0
      });
    }
  }
  function diveDust(a, count) {
    // Motes originate at the trailing feet and stay close to the floor.
    puff({
      x: a.x - .52 * Math.sin(a.dir), y: a.y, z: a.z - .52 * Math.cos(a.dir),
      vx: a.vx * .35, vz: a.vz * .35
    }, count, .09);
  }
  function pulse(a, kind) {
    const m = new T.Mesh(ringGeo, new T.MeshBasicMaterial({
      color: tones[kind],
      transparent: true,
      opacity: 1,
      depthWrite: false,
      side: T.DoubleSide
    }));
    m.rotation.x = -Math.PI * .5;
    m.position.set(a.x, a.y + .15, a.z);
    s.add(m);
    mobileFX.push({
      m,
      ring: kind === 'shutdown' ? Course.abilityRange.shutdown : kind === 'spin' ? 1.85 : kind === 'shield' ? 1.6 : 1.04,
      t: 0,
      life: .36
    });
  }
  function animateFX(dt) {
    for (let i = mobileFX.length - 1; i >= 0; i--) {
      const f = mobileFX[i],
        m = f.m;
      f.t += dt;
      const u = Math.min(1, f.t / f.life);
      if (f.ring) {
        m.scale.setScalar(.2 + (f.ring - .2) * (2 - u) * u);
        m.material.opacity = 1 - u;
      } else {
        m.position.x += f.vx * dt;
        m.position.y += dt * (1.15 - u);
        m.position.z += f.vz * dt;
        m.scale.setScalar(.079 * (1 - u));
      }
      if (u >= 1) {
        s.remove(m);
        if (f.ring) m.material.dispose();
        mobileFX.splice(i, 1);
      }
    }
  }
  function person(shirt, hat) {
    const g = new T.Group(),
      body = new T.Group();
    s.add(g);
    g.add(body);
    const own = shirt === 0xf77a20,
      cloth = mat(shirt),
      hood = mat(hat),
      skin = avatarMats.skin,
      boot = avatarMats.dark;
    const head = new T.Group();
    head.position.y = .99;
    body.add(head);
    // One continuous rounded head, with small ears, curved cap and inset facial details.
    sphere(head, skin, 0, .20, .015, .365, .365, .345);
    for (const x of [-1, 1]) sphere(head, skin, x * .336, .155, .006, .071, .105, .068);
    sphere(head, hood, 0, .405, -.025, .385, .186, .353);
    sphere(head, hood, 0, .322, .232, .327, .055, .244);
    sphere(head, hood, 0, .57, -.03, .057, .032, .057);
    if (own) {
      sphere(head, avatarMats.white, 0, .45, .287, .086, .07, .025);
      sphere(head, hood, 0, .45, .304, .041, .034, .014);
      sphere(head, avatarMats.dark, 0, .31, -.34, .12, .046, .017);
      sphere(head, avatarMats.white, 0, .32, -.35, .116, .017, .014);
      for (const sign of [-1, 1]) {
        const stripe = sphere(body, avatarMats.white, .063 * sign, .715, -.23, .023, .087, .015);
        stripe.rotation.z = .69 * sign;
        sphere(head, avatarMats.white, .112 * sign - .008, .21, .348, .009, .013, .007);
      }
    }
    for (const x of [-.112, .112]) {
      sphere(head, avatarMats.eyes, x, .195, .329, .032, .054, .022);
    }
    sphere(head, skin, 0, .119, .351, .059, .047, .049);
    const smile = mat(0x924c36);
    sphere(head, smile, 0, .051, .327, .066, .013, .012);
    // Rounded tapered shirt, short chunky legs and mitten-like hands.
    const pants = mat(own ? 0x387de1 : 0x344caf);
    sphere(body, pants, 0, .425, -.012, .259, .175, .207);
    sphere(body, cloth, 0, .695, -.015, .285, .315, .225);
    sphere(body, cloth, 0, .87, -.022, .24, .14, .208);
    sphere(body, skin, 0, .978, 0, .125, .09, .13);
    const legs = [],
      arms = [];
    for (const x of [-1, 1]) {
      const l = new T.Group();
      l.position.set(x * .13, .43, 0);
      body.add(l);
      sphere(l, pants, 0, -.116, 0, .124, .199, .126);
      sphere(l, boot, 0, -.314, .062, .141, .113, .191);
      sphere(l, own ? avatarMats.white : avatarMats.grey, 0, -.382, .069, .141, .042, .177);
      legs.push(l);
      const a = new T.Group();
      a.position.set(x * .24, .80, -.006);
      body.add(a);
      sphere(a, cloth, x * .048, -.062, 0, .129, .15, .128);
      sphere(a, skin, x * .081, -.196, .012, .102, .136, .105);
      sphere(a, skin, x * .087, -.30, .025, .113, .105, .108);
      sphere(a, skin, x * .03, -.264, .079, .049, .062, .059);
      arms.push(a);
    }
    const ballMesh = sphere(g, mat(0x43c9ea, 0x123752), 0, .46, 0, .46, .46, .46);
    ballMesh.visible = false;
    const shadow = new T.Mesh(shadowGeo, new T.MeshBasicMaterial({
      map: contactMap,
      transparent: true,
      opacity: .72,
      depthWrite: false
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = .056;
    g.add(shadow);
    const glove = sphere(arms[1], gloveMat, .08, -.30, .025, .15, .15, .15);
    glove.visible = false;
    const bubble = sphere(g, shieldMat, 0, .76, 0, .68, .91, .68);
    bubble.visible = false;
    const icon = new T.Sprite(new T.SpriteMaterial({
      map: punchIcon,
      depthTest: false
    }));
    icon.position.set(0, 2.13, 0);
    icon.scale.set(.84, .84, 1);
    icon.visible = false;
    g.add(icon);
    const floorMeshes = [];
    if (typeof body.traverse === 'function') body.traverse(o => {
      if (o.isMesh && o.geometry === avatarGeo) floorMeshes.push(o);
    });
    return {
      g,
      icon,
      body,
      head,
      legs,
      arms,
      glove,
      bubble,
      ballMesh,
      shadow,
      floorMeshes,
      x: 0,
      z: 0,
      y: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      fall: false,
      dir: 0,
      ground: true,
      support: null,
      dive: 0,
      usedDive: false,
      recover: 0,
      phase: 0,
      pose: 0,
      tilt: 0,
      stumble: 0,
      down: 0,
      spikeReady:false, downSpan: 0, slip: 0, hazard: 0, hardLaunch: 0,
      cd: {},
      attack: null,
      shield: 0,
      impulse: 0,
      slide: 0,
      clutch: 0,
      rearReturn: false,
      rearDiveReturn: false,
      spikeGrace: 0,
      jumpBuffer: 0,
      coyote: 0,
      powerLanding: false,
      ball: 0,
      boost: 0,
      invis: 0,
      disabled: 0
    };
  }
  const lobbyScene = new T.Scene();
  lobbyScene.background = tex(1280, 768, (g, w, h) => {
    const wash = g.createRadialGradient(w * .32, h * .47, 20, w * .32, h * .47, w * .84);
    wash.addColorStop(0, '#31c9fc');
    wash.addColorStop(.4, '#236ee3');
    wash.addColorStop(.83, '#302596');
    wash.addColorStop(1, '#601a97');
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9f8ff18';
    g.lineWidth = 3;
    for (let j = -1; j < 10; j++) for (let i = -1; i < 14; i++) {
      g.save();
      g.translate(i * 115 + j % 2 * 52, j * 110);
      g.rotate(-.30);
      g.strokeRect(-22, -22, 44, 44);
      g.restore();
    }
  });
  lobbyScene.add(new T.HemisphereLight(0xfffaff, 0x8dabef, .70));
  const lobbyLight = new T.DirectionalLight(0xffefd7, .90);
  lobbyLight.position.set(-3, 6, 4);
  lobbyScene.add(lobbyLight);
  const lobbyCamera = new T.PerspectiveCamera(36, innerWidth / innerHeight, .1, 30),
    preview = person(0xf77a20, 0x65d32f);
  s.remove(preview.g);
  lobbyScene.add(preview.g);
  preview.shadow.scale.set(1.7, 1.3, 1);
  preview.shadow.position.y = .002;
  preview.g.position.set(0, 0, 0);
  preview.g.rotation.y = 0;
  // One size for the local player, bots and remote avatars.
  const AVATAR_SIZE = .90, BODY_RADIUS = .285, BODY_HEIGHT = 1.40, DUCK_HEIGHT = 1.22;
  const p = person(0xf77a20, 0x65d32f),
    bot = person(0xffaf68, 0xf6c0a1);
  p.body.scale.setScalar(AVATAR_SIZE);
  bot.body.scale.setScalar(AVATAR_SIZE);
  const botPool = [bot, ...Array.from({
    length: 23
  }, (_, i) => person([0xff395c, 0x446aff, 0x58e3a8, 0xb86afd, 0xffd24b, 0xeeeeee][i % 6], [0xf5c13b, 0x344c95, 0xee5685, 0xa7dd37][i % 4]))];
  let bots = botPool.slice(0, 12),
    botCount = 12,
    partyHost = false,
    partyOwner = null;
  for (const b of botPool) b.g.visible = false;
  let mode = "classic",
    party = null,
    nextClockSync = 0,
    clockSyncPending = false,
    peers = new Map(),
    brokenOnline = new Set(),
    deaths = 0;
  const roomClock = Course.roomClock();
  let drill = -1;
  let walls = [],
    keys = {},
    joy = {
      x: 0,
      y: 0
    },
    running = false,
    time = 0,
    ended = false,
    clock = 0, countdownEnd = 0;
  $('buildLabel').textContent = 'Versie ' + CLIENT_BUILD;
  $('drill').options[0].text='All '+Course.standard+' patterns';
  for (const [title,start,end] of [
    ['Run 1 · 11-39-41',0,10],['Run 2 · 11-44-22',10,22],['Run 3 · 11-46-02',22,Course.standard]
  ]){
    const group=document.createElement('optgroup');
    group.label=title;
    for(let i=start;i<end;i++){
      const label=Course.courses[i].name;
      group.appendChild(new Option(label,i));
    }
    $('drill').appendChild(group);
  }
  // A single beveled tile texture per colour: soft bright borders, no individual edge draw call.
  const wallGeo = new T.BoxGeometry(1.96, 1.28, 1.05, 3, 3, 3),
    wp = wallGeo.attributes.position,
    wn = wallGeo.attributes.normal;
  for (let i = 0; i < wp.count; i++) {
    const x = wp.getX(i),
      y = wp.getY(i),
      z = wp.getZ(i),
      cx = Math.max(-.935, Math.min(.935, x)),
      cy = Math.max(-.595, Math.min(.595, y)),
      cz = Math.max(-.48, Math.min(.48, z)),
      dx = x - cx,
      dy = y - cy,
      dz = z - cz,
      n = Math.hypot(dx, dy, dz) || 1;
    wp.setXYZ(i, cx + .045 * dx / n, cy + .045 * dy / n, cz + .045 * dz / n);
    if (dx || dy || dz) wn.setXYZ(i, dx / n, dy / n, dz / n);
  }
  wp.needsUpdate = wn.needsUpdate = true;
  const wallMats = [0x318bff, 0xffbc1c, 0xff217e, 0x993dff, 0x7fdf23, 0x04c9db, 0xff784d, 0x5260d9, 0xe43949, 0xc98dff].map(color => {
    const rgb = [color >> 16 & 255, color >> 8 & 255, color & 255],
      shade = k => 'rgb(' + rgb.map(n => Math.round(n * k)).join(',') + ')',
      bright = 'rgb(' + rgb.map(n => Math.round(n + (255 - n) * .58)).join(',') + ')';
    const map = tex(128, 128, (g, w, h) => {
      g.fillStyle = bright;
      g.fillRect(0, 0, w, h);
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, shade(1));
      grad.addColorStop(1, shade(.84));
      g.fillStyle = grad;
      g.fillRect(4, 4, w - 8, h - 8);
      g.fillStyle = 'rgba(255,255,255,.26)';
      g.fillRect(5, 5, w - 10, 3);
      g.fillRect(5, 7, 2, h - 15);
      g.fillStyle = 'rgba(43,15,84,.13)';
      g.fillRect(5, h - 10, w - 10, 5);
      g.strokeStyle = shade(.91);
      g.lineWidth = 1;
      g.strokeRect(5, 5, w - 10, h - 10);
    });
    return new T.MeshStandardMaterial({
      color: 0xffffff,
      map,
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: .08,
      roughness: .7
    });
  });
  // Put the fracture in the tile texture, including its sides and top.
  // This replaces ten little meshes per block with six shared materials.
  const crackedMats = wallMats.map(base => {
    const map=tex(128,128,(g,w,h)=>{
      g.drawImage(base.map.image,0,0,w,h);
      const paths=[
        [[48,0],[61,22],[55,38],[76,54],[65,76],[85,98],[77,114],[80,128]],
        [[55,38],[34,47],[25,65],[0,71]],
        [[76,54],[92,47],[110,26],[128,23]],
        [[65,76],[47,97],[32,99],[22,128]],
        [[85,98],[103,91],[119,100],[128,98]]
      ];
      for(const path of paths){
        g.beginPath();
        const edge=(x,y,n)=>g.lineTo(x+n,y);
        path.forEach(([x,y],i)=>edge(x,y,i?2:1));
        for(let i=path.length-1;i>=0;i--)edge(...path[i],i===2?-4:-1);
        g.closePath();
        g.fillStyle='rgba(35,12,44,.78)';
        g.fill();
      }
    });
    const m=base.clone();
    m.map=m.emissiveMap=map;
    return m;
  });
  const barMat = mat(0x56ef59, 0x126031),
    barGeo = new T.CylinderGeometry(.23, .23, 1, 12);
  const steelMat = mat(0x393746),
    boltGeo = new T.SphereGeometry(.17, 8, 6),
    boltMat = mat(0xe4e9f4);
  const spikeMat = mat(0xffede0, 0x43242b),
    spikeGeo = new T.CylinderGeometry(0, Course.cone.radius, Course.cone.height, 12),
    wallPool = [];
  // Mark only opaque obstacle pixels. A closer character clears the mark,
  // so a silhouette can never paint over a visible face or the local player.
  for (const m of [...wallMats, ...crackedMats, barMat, steelMat, boltMat, spikeMat]) {
    m.stencilWrite = true;
    m.stencilRef = 1;
    m.stencilZPass = T.ReplaceStencilOp;
  }
  for (const piece of [...p.floorMeshes, p.ballMesh]) {
    piece.material.stencilWrite = true;
    piece.material.stencilZPass = T.ZeroStencilOp;
  }
  // Most rows inside a chamber use two tiles. Grow pooled rows only
  // as needed, and allocate the steel hardware only on a steel tile.
  function tile(w,i) {
    if(w.parts[i])return w.parts[i];
    const m=new T.Mesh(wallGeo,wallMats[0]);
    w.parts.push(m);
    w.group.add(m);
    return m;
  }
  function hardware(m) {
    if(m.userData.hardware)return m.userData.hardware;
    const g=new T.Group();
    m.add(g);
    m.userData.hardware=g;
    const top=new T.Mesh(spikeGeo,spikeMat);
    top.position.y=.64+Course.cone.height/2;
    g.add(top);
    g.userData.top=top;
    for(const sign of [-1,1]){
      const bolt=new T.Mesh(spikeGeo,spikeMat);
      bolt.rotation.x=sign*Math.PI/2;bolt.scale.y=.21/Course.cone.height;
      bolt.position.z=sign*.63;
      bolt.scale.z=1;
      g.add(bolt);
      const side=new T.Mesh(spikeGeo,spikeMat);
      side.rotation.z=-sign*Math.PI/2;
      const length=Course.cone.side/m.scale.x;
      side.scale.y=length/Course.cone.height;
      side.position.x=sign*(.98+length/2);
      g.add(side);
      g.userData[sign]=side;
    }
    return g;
  }
  function exposed(w,side) {
    return side.neighbour<0 || w.blocks[side.neighbour].broken;
  }
  function newWall() {
    const group = new T.Group(), parts = [], bars = [];
    for (let i = 0; i < 4; i++) {
      const b = new T.Mesh(barGeo, barMat);
      b.rotation.z = Math.PI / 2;
      b.visible = false;
      group.add(b);
      bars.push(b);
    }
    group.visible = false;
    s.add(group);
    return {
      group,
      parts,
      bars,
      blocks: [],
      born: 0,
      prevZ: -15
    };
  }
  function release(w) {
    for (const a of [p,...bots]){
      if(a.support?.w===w)a.support=null;
      if(a.hazardWall===w)a.lastHazard=a.hazardWall=null;
    }
    w.group.visible = false;
    if (!party && Number.isInteger(w.id)) for (let i = 0; i < w.blocks.length; i++) brokenOnline.delete(w.id + ':' + i);
    wallPool.push(w);
  }
  for (let i = 0; i < 6; i++) wallPool.push(newWall());
  function reportBreak(w, b) {
    const q = {
        wave: w.id,
        part: w.blocks.indexOf(b)
      },
      code = party;
    function transmit(retry) {
      if (!party || party !== code || !sock.connected || !walls.includes(w) || w.id !== q.wave || w.blocks[q.part] !== b) return;
      sendPose();
      sock.emit('bd:break', q, ok => {
        if (ok || party !== code || w.id !== q.wave || w.blocks[q.part] !== b || brokenOnline.has(q.wave + ':' + q.part)) return;
        if (!retry) setTimeout(() => transmit(true), 42);else {
          b.broken = false;
          b.mesh.visible = true;
        }
      });
    }
    transmit(false);
  }
  function wave(event) {
    const w = wallPool.pop() || newWall(),
      color = wallMats[event.color ?? 0];
    w.born = event.born;
    w.id = event.id;
    w.course = event.course;
    let k = 0,
      nbar = 0;
    w.blocks = event.parts.map((part, index) => {
      const mesh = part.bar ? w.bars[nbar++] : tile(w,k++);
      mesh.position.set(part.x, (part.h + part.bottom) / 2, 0);
      if (part.bar) {
        mesh.material = barMat;
        mesh.scale.y = part.half * 2;
      } else {
        mesh.material = part.steel ? steelMat : part.cracked ? crackedMats[event.color] : color;
        mesh.scale.x = part.half / .98;
        mesh.scale.z = part.depth / .525;
        if (part.steel) {
          const g=hardware(mesh);
          g.visible=true;
          g.userData.top.visible=part.spike;
          for(const sign of [-1,1])g.userData[sign].visible=false;
        } else if (mesh.userData.hardware) mesh.userData.hardware.visible=false;
      }
      const broken = part.cracked && brokenOnline.has(w.id + ':' + index);
      mesh.visible = !broken;
      return {
        ...part,
        mesh,
        material: mesh.material,
        broken
      };
    });
    for (; k < w.parts.length; k++) w.parts[k].visible = false;
    for (; nbar < w.bars.length; nbar++) w.bars[nbar].visible = false;
    w.group.position.set(0, event.y, event.z);
    w.prevZ = event.z;
    w.prevY = event.y;
    w.group.visible = true;
    walls.push(w);
    return w;
  }
  function syncWaves(t, snap=false) {
    const events = Course.active(t, mode === 'practice' ? drill : -1);
    for (let i = walls.length - 1; i >= 0; i--) {
      const w = walls[i],
        ev = events.find(e => e.id === w.id);
      if (!ev) {
        walls.splice(i, 1);
        release(w);
        continue;
      }
      w.prevZ = snap ? ev.z : w.group.position.z;
      w.prevY = snap ? ev.y : w.group.position.y;
      w.group.position.set(0, ev.y, ev.z);
    }
    for (const ev of events) if (!walls.some(w => w.id === ev.id)) wave(ev);
  }
  function resetActor(a, x, z) {
    if(a.held||a.carry)releaseGrip(a);
    a.jumpLoad = 0;
    a.gestureLeft = a.gestureKind = a.gestureCd = 0;
    a.gestureAir = a.gestureAirUsed = false;
    Object.assign(a, {
      x,
      z,
      y: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      fall: false,
      ground: true,
      support: null,
      playerSupport: null,
      spawnVersion: (a.spawnVersion || 0) + 1,
      dive: 0,
      usedDive: false,
      recover: 0,
      phase: 0,
      pose: 0,
      tilt: 0,
      stumble: 0,
      down: 0,
      spikeReady:false, downSpan: 0, slip: 0, hazard: 0, hardLaunch: 0,
      lastHazard:null, hazardWall:null, kickBlend:0,
      dir: Math.PI,
      cd: {},
      attack: null,
      shield: 0,
      impulse: 0,
      slide: 0,
      clutch: 0,
      rearReturn: false,
      rearDiveReturn: false,
      spikeGrace: 0,
      jumpBuffer: 0,
      coyote: 0,
      powerLanding: false,
      inputX: 0,
      inputZ: 0,
      wallRide: 0,
      wallHopped: false,
      hopContact: 0,
      gait: 0,
      lean: 0,
      visualDir: Math.PI,
      tucked: false,
      landing: 0,
      wasGround: true,
      diveStop: 0,
      diveAir: false,
      duck: 0,
      diveRest: 0,
      launchPower: 1,
      diveAge: 0,
      diveVisual: 0,
      diveBlend: 0,
      diveGravity: GRAVITY,
      risingFromDive: false,
      jumpBase: null,
      groundGlide: 0,
      edgePush: 0,
      emoteJump: 0,
      facePush: 0,
      waitedForWall:false,
      levelTime: 0,
      wallRelease: 0,
      pendingRelease: 0,
      ball: 0,
      boost: 0,
      invis: 0,
      disabled: 0,
      history: [],
      historyTick: 0,
      underGrace: 0,
      underWall: null,
      ballHit: false
    });
    a.edgeDive = a.badge = a.trail = 0;
    a.g.position.set(x, 0, z);
    a.g.rotation.set(0, a.dir, 0);
    a.body.rotation.set(0, 0, 0);
    a.body.position.set(0, 0, 0);
    a.body.scale.setScalar(AVATAR_SIZE);
    a.head.position.y=.99;
    a.head.rotation.set(0, 0, 0);
    for (const limb of [...a.arms, ...a.legs]) limb.rotation.set(0, 0, 0);
    for(const leg of a.legs)leg.position.y=.43;
    a.body.position.x=a.body.position.z=0;
    a.glove.visible = a.bubble.visible = a.ballMesh.visible = a.icon.visible = false;
    a.body.visible = true;
  }
  function normalizeCount(n) {
    const k = Number(n);
    return Number.isFinite(k) ? Math.max(0, Math.min(24, Math.round(k))) : 12;
  }
  function spawnBot(b, i) {
    const spots = [-7, -4.7, -2.35, 0, 2.35, 4.7, 7];
    const x = spots[i % 7],
      z = 2.2 - Math.floor(i / 7) * 2.1;
    if (walls.length) resetSafe(b, x, z);
    else resetActor(b, x, z);
    b.homeX = x;
    b.homeZ = z;
    b.g.visible = true;
  }
  function applyBotCount(n, fresh = false) {
    botCount = normalizeCount(n);
    const old = bots.length;
    bots = botPool.slice(0, botCount);
    for (let i = 0; i < botPool.length; i++) {
      const b = botPool[i];
      if (i >= botCount || party && !partyHost) {
        b.g.visible = false;
        continue;
      }
      if (fresh || i >= old) spawnBot(b, i);
    }
    $('botCount').value = String(botCount);
    $('liveBotCount').value = String(botCount);
    $('liveBotCount').disabled = !!party && !partyHost;
    $('botSettings').hidden = !running;
    $('botHint').textContent = party && !partyHost ? 'Partyhost bepaalt het aantal bots.' : '';
  }
  function refreshPartySettings(q) {
    if (!party || !q) return;
    const was = partyHost;
    partyOwner = q.host;
    partyHost = !!sock && q.host === sock.id;
    applyBotCount(q.botCount, partyHost && !was);
    if (partyHost && !was) {
      for (const [i, b] of bots.entries()) {
        const a = peers.get('bot:' + i),
          pose = a?.target;
        if (pose) {
          Object.assign(b, {
            x: pose.x,
            y: pose.y,
            z: pose.z,
            dir: pose.dir,
            ground: pose.ground,
            fall: pose.y < -3.4
          });
          b.g.visible = pose.y > -5;
          s.remove(a.g);
          peers.delete('bot:' + i);
        }
      }
    }
  }
  $('liveBotCount').onchange = () => {
    $('liveBotCount').blur();
    const n = normalizeCount($('liveBotCount').value);
    if (party) {
      if (partyHost) sock.emit('bd:botCount', {bots:n});else $('liveBotCount').value = String(botCount);
    } else applyBotCount(n);
  };
  $('botCount').onchange = () => {
    const n = normalizeCount($('botCount').value);
    if (party && partyHost) sock.emit('bd:botCount', {bots:n});else if (!party) botCount = n;
  };
  let coach = {};
  function reportEdge(text) {
    coach.result = text;
    coach.until = time + 2.2;
    coach.active = false;
  }
  function edgeGuide() {
    if (coach.until > time) return coach.result;
    if (p.underWall || p.clutch) return 'Blijf naar het veld sturen';
    if (p.edgeDive > 0) return 'Duik klaar · houd richting vast';
    if (p.fall || p.y < EDGE_DEPTH) return 'Te laat';
    if (p.z > Course.rear && !p.support && !p.playerSupport) {
      if (p.usedDive) return 'Duik al gebruikt';
      if (faceAtLip(p) && !underWindow(p)) return p.y < -1.40 ? 'Te laat' : 'Wacht tot je zakt';
      if (p.y > .1 && !canQueueUnder(p)) return 'Wacht tot je zakt';
      return 'Duik nu · ' + Math.round((coach.elapsed || 0) * 1000) + ' ms';
    }
    return 'Laat je achteruit duwen · stuur naar het veld en tik bij “Duik nu”';
  }
  function nearRimDrill() {
    return false;
  }
  function trainingEdge() {
    return false;
  }
  $('leaveRound').onclick = () => {
    if (party) sock?.emit('bd:leave');
    party = null;
    partyHost = false;
    partyOwner = null;
    brokenOnline.clear();
    for (const a of peers.values()) s.remove(a.g);
    peers.clear();
    running = false;
    ended = true;
    clearInputs();
    $('menu').hidden = false;
    $('msg').textContent = $('abilityStatus').textContent = '';
    $('menu').querySelector('p').classList.remove('result');
    $('menu').querySelector('p').textContent = 'Ontwijk de muren en blijf op het platform.';
    $('play').textContent = 'CLASSIC';
  };
  function reset() {
    for(const v of peels.values())s.remove(v.mesh);
    peels.clear();
    for (let w of walls) release(w);
    animateFX(3);
    animateFragments(3);
    walls = [];
    coach = {};
    resetActor(p, 0, nearRimDrill() ? 11.4 : 5);
    applyBotCount(botCount, true);
    time = 0;
    deaths = 0;
    clock = 3; countdownEnd = performance.now()+3000;
    go = 0;
    ended = false;
    running = true;
    keys = {};
    joy = {
      x: 0,
      y: 0
    };
    camX = p.x;
    camZ = p.z; camY=0;
    $('score').textContent = mode === 'classic' ? botCount ? '0/' + botCount : 'Solo' : '0×';
    $('timer').textContent = '00:00:00';
    $('status').textContent = '';
    $('abilityStatus').textContent = '';
    abilityNotice = 0;
    $('menu').hidden = true;
    $('msg').textContent = '3';
    syncWaves(nearRimDrill() ? 4.90 : 0);
  }
  const MOVE_SPEED = 6.7,
    // Timed against the side-on dive in the supplied clip (13.47 to 14.34).
    // Durations are seconds; a lane spans 1.5 world units.
    DIVE_SPEED = 10.1,
    DIVE_TIME = .56,
    WALL_RETURN_SPEED = 12.35,
    DIVE_EXTENSION = .073,
    GROUND_GLIDE_TIME = .19,
    GLIDE_RISE_TIME = .095,
    DIVE_CHAIN_TIME = .13,
    SLIDE_SPEED = Course.slide.speed,
    GRAVITY = 21,
    EDGE_REACH = Course.clutch.freeReach,
    EDGE_DEPTH = Course.clutch.minDepth;
  function outside(a) {
    // The actual outer deck is 18.35 by 26.35. Include its visible rim.
    const dx = Math.abs(a.x) - 9.175,
      dz = Math.abs(a.z) - 13.175;
    if (dx > 0 || dz > 0) return Math.hypot(Math.max(0, dx), Math.max(0, dz));
    // Same quadratic corner shape as outline(); no square invisible corner.
    if (dx > -.55 && dz > -.55) {
      const corner = 1 - Math.sqrt(Math.max(0, -dx / .55)) - Math.sqrt(Math.max(0, -dz / .55));
      if (corner > 1e-8) return corner * .55;
    }
    return 0;
  }
  function onDeck(a) {
    return outside(a) === 0;
  }
  // Absolute final floor constraint. Apply before movement and after ALL collision
  // resolution, including early-return paths. Never resurrect a genuine outside fall.
  function recoverDeck(a) {
    if (!onDeck(a)) return;
    if (a.fall || a.y < 0) {
      const rising = !a.fall && a.vy > 0;
      a.y = 0;
      a.fall = false;
      a.support = null;
      a.playerSupport = null;
      if (!rising) {
        a.vy = 0;
        a.ground = true;
        a.coyote = 0;
        a.wallHopped = false;
        a.clutch = 0;
        a.rearReturn = false;
        a.rearDiveReturn = false;
      }
    }
  }
  function ejectLaser(a, oldX) {
    // Eliminate towards the side, rather than letting an eliminated avatar sink
    // vertically through the visible rim. Do not recover a laser elimination.
    const sign = Math.sign(a.x) || Math.sign(oldX) || 1;
    a.x = sign * Math.max(Math.abs(a.x), 9.175 + .012);
    a.vx = sign * Math.max(1.4, Math.abs(a.vx));
    a.fall = true;
    a.dive = a.slide = a.groundGlide = 0;
    a.diveAir = false;
    a.tucked = false;
    a.support = a.playerSupport = null;
    a.vy = -6;
    if(a.hardLaunch>0){
      // A hard punch remains visible as a real flight through the beam,
      // not an instant teleport back to the practice spawn.
      a.vx=sign*Math.min(22,Math.max(4,Math.abs(a.vx)));
      a.vz=clamp(a.vz,-12,12);
    }else a.y = -5.1;
    a.impulse = 0;
    a.ground = false;
  }
  function inward(a, ix, iz) {
    let x = Math.abs(a.x) > 9.175 ? -Math.sign(a.x) : 0,
      z = Math.abs(a.z) > 13.175 ? -Math.sign(a.z) : 0;
    if (!x && !z && outside(a) > 0) {
      x = -Math.sign(a.x) * .707;
      z = -Math.sign(a.z) * .707;
    }
    return x * ix + z * iz > .12;
  }
  function inputDirection(a) {
    const ix = a.inputX || 0,
      iz = a.inputZ || 0;
    return Math.hypot(ix, iz) > .12 ? Math.atan2(ix, iz) : a.dir;
  }
  function availableDive(a){
    return Course.divePower(a.diveRest);
  }
  function beginDive(a, returning = false) {
    // Charge only an accepted dive. Repeated inputs in the air do not drain it.
    a.launchPower=availableDive(a);
    a.diveRest=Course.recovery;
    const dir = inputDirection(a),
      fx = Math.sin(dir),
      fz = Math.cos(dir);
    const forward = fx * a.vx + fz * a.vz;
    a.dir = dir;
    a.ground = false;
    a.support = a.playerSupport = null;
    a.coyote = a.jumpBuffer = 0;
    a.diveAir = true;
    a.kickBlend=0;
    a.diveAge = 0;
    a.usedDive = a.tucked = true;
    a.groundGlide = a.slide = a.diveStop = a.diveVisual = 0;
    a.levelTime = 0;
    a.diveGravity = GRAVITY;
    const specialArc = returning || a.wallHopped || a.powerLanding || a.ball > 0;
    a.dive = specialArc ? .34 : DIVE_TIME;
    if (!returning) {
      if (specialArc) {
        // Preserve the established clearance for wallhops and ability jumps.
        a.vy = a.vy > 0 ? Math.min(2.85, a.vy * .44) : Math.max(-2.7, a.vy * .62);
      } else {
        // Blend out of a low dive as the take-off rises. Use height measured
        // from the take-off surface, including starts on top of moving blocks.
        const height = Math.max(0, a.y - (a.jumpBase ?? a.y));
        const weight = clamp((a.vy - 3.8) / 2.1, 0, 1);
        const low = weight * weight * (3 - 2 * weight);
        // Even taps registered on the same display frame get a short, low arc.
        const skim = clamp(1.95 - 4.55 * height, -2.95, 1.95);
        const vertical = clamp(a.vy * .6, -3.2, 1.05);
        // Keep a shallow, continuous arc. A late dive never reverses a fall.
        const gravity = 10.45 + 2.7 * Math.max(0, vertical) - 2.85 * Math.min(0, vertical);
        a.diveGravity = gravity + (GRAVITY - gravity) * low;
        a.vy = vertical + (skim - vertical) * low;
      }
    }
    const baseSpeed = returning ? 8.15 : specialArc ? 7.65 : DIVE_SPEED;
    // Retain a little of the incoming run in the actual dive direction.
    const carry = specialArc ? clamp((forward - MOVE_SPEED) * .34, 0, .7)
      : clamp((forward - MOVE_SPEED) * .29, -.36, .51);
    const speed = (baseSpeed + carry)*a.launchPower;
    a.vx = fx * speed;
    a.vz = fz * speed;
    if (a.z > Course.rear && fz < -.18) a.rearReturn = a.rearDiveReturn = true;
    if(a.attack?.kind==='punch'&&!a.attack.hit&&!a.attack.slidePunch){
      a.attack.divingPunch=true;
      a.attack.moveReleased=true;
      a.attack.aim=dir;
    }
    if (a === p) {
      a.trail = 0;
      if(party && sock.connected)sendPose();
    }
  }
  function faceAtLip(a) {
    return walls.find(w => {
      const {z, y} = w.group.position;
      // Do not mistake a sinking collider that's already below the player
      // for an overhead obstacle. Any remaining solid upper tier still counts.
      return z > 11.65 && z <= a.z && w.blocks.some(b => !b.broken && !b.cracked && !b.bar &&
        b.h + y > a.y + .035 && Math.abs(a.x - b.x) < b.half + BODY_RADIUS &&
        a.z - z <= b.depth + BODY_RADIUS + .18);
    });
  }
  // Only a moving face can carry a jumper this far off the back.
  // Never extend the reach of a free fall at a side or corner.
  function pushedAtRear(a) {
    return a.facePush > 0 && a.z > Course.rear && Math.abs(a.x) <= 9.175 && faceAtLip(a);
  }
  // A short input lead, measured in seconds to full prone clearance.
  function underWindow(a) {
    const lead = Course.clutch.underLead;
    return a.vy < -2.6 && a.y >= Course.clutch.underMinY &&
      a.y + lead * a.vy - .5 * GRAVITY * lead * lead <= Course.clutch.underStartY;
  }
  function canQueueUnder(a) {
    return a.inputZ <= -Course.clutch.underMinAim && underWindow(a) && outside(a) <= Course.clutch.pushedReach && pushedAtRear(a);
  }
  function releasedAtRear(a, edge) {
    // Restore the ordinary input window when a retreating face stopped
    // pushing you. No auto-rescue or extra reach for walking off the edge.
    return a.wallRelease > 0 && a.z > Course.rear && Math.abs(a.x) <= 9.175 &&
      edge <= Course.clutch.releaseReach && a.inputZ <= -.85 && !faceAtLip(a);
  }
  function inReach(a, edge) {
    return a.y >= EDGE_DEPTH && (edge <= EDGE_REACH ||
      edge <= Course.clutch.pushedReach && pushedAtRear(a) || releasedAtRear(a, edge));
  }
  function tryEdgeDive(a) {
    const wall = faceAtLip(a);
    const released = !wall && releasedAtRear(a, outside(a));
    if (availableDive(a) < Course.clutch.returnPower) return;
    if (wall && !canQueueUnder(a)) {
      if (a === p && trainingEdge()) coach.miss = a.inputZ > -.86 ? 'Richt meer naar het veld' : a.y < -1.14 ? 'Te laat' : 'Te vroeg';
      return;
    }
    if (a === p && trainingEdge() && coach.active && coach.tap == null)
      coach.tap = Math.round(coach.elapsed * 1000);
    // Buffer only the player's directed input. The entire prone body must pass below
    // a solid block before the return stroke starts.
    if (wall && a.y > Course.clutch.underStartY) {
      a.edgeDive = Course.clutch.underBuffer;
      a.jumpBuffer = 0;
      return;
    }
    a.clutch = 1;
    a.recover = a.stumble = a.impulse = a.edgeDive = 0;
    beginDive(a, true);
    a.underWall = wall || null;
    a.underGrace = wall ? Course.clutch.underGrace : 0;
    a.vy = wall ? -.25 : Math.max(4.4, Math.sqrt(Math.max(0, -2 * GRAVITY * a.y)) + 1.15);
    if (released) {
      // The descending wall has carried the player farther than a free edge
      // slip. Use the existing normal dive speed, with just enough lift to
      // reach the lip from this distance. Only a timed inward input gets it.
      const speed = WALL_RETURN_SPEED*a.launchPower;
      a.vx = Math.sin(a.dir) * speed;
      a.vz = Math.cos(a.dir) * speed;
      const travel = clamp((a.z - Course.rear + .08) / Math.max(1, -a.vz * .91), .13, .43);
      a.dive = Math.max(a.dive, travel + .04);
      a.vy = Math.min(7.7, Math.max(a.vy, (.14 - a.y + .5 * GRAVITY * travel * travel) / travel + .25));
      a.wallRelease = 0;
    }
  }
  function hopSurface(a) {
    return walls.some(w => w.blocks.some(b => {
      if (b.broken || b.bar || b.spike || b.h < 2.5) return false;
      const h = b.h + w.group.position.y;
      if (a.z < w.group.position.z || a.y < h - Course.clutch.wallHopMaxGap || a.y > h - Course.clutch.wallHopMinGap ||
          Math.abs(a.x - b.x) > b.half - .08 ||
          Math.abs(a.z - w.group.position.z) > b.depth + BODY_RADIUS + .065) return false;
      // A solid third tier closes the ledge. Broken windows remain usable.
      return !w.blocks.some(q => !q.broken && !q.cracked && q.x === b.x && Math.abs(q.bottom - b.h) < .01);
    }));
  }
  // Only fold under a clear one-tile tunnel. Solid lower tiles keep their
  // own collision and still require an actual break or a route around them.
  function tunnel(a,margin=0){
    if (!a.ground || a.ball || a.fall) return false;
    return walls.some(w=>Math.abs(a.z-w.group.position.z)<=1.05+BODY_RADIUS+margin &&
      w.blocks.some(b=>!b.broken && !b.bar && b.bottom>0 &&
        b.bottom+w.group.position.y-a.y>=DUCK_HEIGHT &&
        b.bottom+w.group.position.y-a.y<BODY_HEIGHT &&
        Math.abs(a.x-b.x)<b.half+BODY_RADIUS+margin &&
        Math.abs(a.z-w.group.position.z)<b.depth+BODY_RADIUS+margin &&
        !w.blocks.some(q=>!q.broken && q.x===b.x && q.h===b.bottom)));
  }
  function lowClearance(a) {
    return walls.some(w => w.blocks.some(b => {
      const underside = b.bottom + w.group.position.y;
      return !b.broken && solidOverlap(a, b, w.group.position.z) &&
        underside > a.y + .65 && underside < a.y + BODY_HEIGHT;
    }));
  }
  // Test the prone body against every layer at the face. The actual
  // collision solver still decides whether each brittle block breaks.
  function rimRoute(a, wall) {
    if (!wall || a.y < -.10) return false;
    const floor = wall.group.position.y;
    return wall.blocks.every(b => b.broken || b.cracked ||
      Math.abs(a.x - b.x) >= b.half + BODY_RADIUS ||
      a.y >= b.h + floor || a.y + .66 <= b.bottom + floor);
  }
  function leaveBlockVelocity(a, ix, iz) {
    // Use the nearby face, not an arbitrary burst. A walk-away jump must
    // outrun a moving block so contact doesn't erase the horizontal takeoff.
    if (!a.ground || a.support || Math.abs(iz) < .64) return;
    const sign = Math.sign(iz);
    for (const w of walls) {
      const dz = a.z - w.group.position.z;
      if (sign * dz <= 0) continue;
      for (const b of w.blocks) {
        const bottom = b.bottom + w.group.position.y, top = b.h + w.group.position.y;
        if (b.broken || b.bar || a.y >= top - .015 || a.y + BODY_HEIGHT <= bottom ||
            Math.abs(a.x - b.x) > b.half + BODY_RADIUS ||
            Math.abs(dz) > b.depth + BODY_RADIUS + .12) continue;
        const outward = sign > 0 ? Math.max(Course.speed + .56, MOVE_SPEED * Math.abs(iz)) : MOVE_SPEED * Math.abs(iz);
        a.vz = sign * Math.max(outward, a.vz * sign);
        a.vx += (ix * MOVE_SPEED - a.vx) * .55;
        return;
      }
    }
  }
  function returnBlocked(a,frac=1) {
    return walls.some(w=>{
      const wz=w.prevZ+(w.group.position.z-w.prevZ)*frac;
      const wy=w.prevY+(w.group.position.y-w.prevY)*frac;
      return wz>Course.rear-1 && wz<a.z && w.blocks.some(b=>!b.broken && !b.cracked &&
        b.h+wy>a.y-.025 && b.bottom+wy<a.y+.66 && Math.abs(a.x-b.x)<b.half+BODY_RADIUS);
    });
  }
  function returnLine(a) {
    // Limit the horizontal glide to a single inward dive from a real jump.
    if (a.jumpBase == null || a.y <= .015 || a.z <= Course.rear ||
        a.inputZ > -Course.clutch.returnMinAim || a.z-Course.rear>Course.clutch.returnReach || availableDive(a)<Course.clutch.returnPower || a.ball || a.impulse || a.usedDive) return false;
    const dist=a.z-Course.rear;
    if(dist>3.85 && a.wallRelease<=0 && a.pendingRelease<=0)return false;
    const speed=WALL_RETURN_SPEED*availableDive(a);
    const time=(dist+.08)/(-a.inputZ*speed*.89);
    if(time>Course.clutch.returnTime)return false;
    beginDive(a,true);
    a.vx=Math.sin(a.dir)*speed;
    a.vz=Math.cos(a.dir)*speed;
    // A shallow arc returns to deck level just after the lip.
    // Avoid suspending the player at the top of the jump.
    a.vy=clamp((.12-a.y)/time+.5*GRAVITY*time,-3.2,5.75);
    a.levelTime=0;
    a.dive=Math.max(a.dive,time+.03);
    a.pendingRelease=a.wallRelease=0;
    return true;
  }
  function bounceSurface(a) {
    let y = onDeck(a) ? 0 : -Infinity;
    for (const w of walls) for (const b of w.blocks) {
      const top = b.h + w.group.position.y;
      if (!b.broken && !b.spike && a.y >= top &&
          solidOverlap(a, b, w.group.position.z)) y = Math.max(y, top);
    }
    return y;
  }
  function jumpActor(a) {
    if(a.held)return; if(a.carry)releaseGrip(a,true);
    a.gestureLeft = 0;
    if (a.fall || a.down > 0 || a.impulse > .15 || a.stumble > .12 || a.edgeDive > 0) return;
    let slideExit = false;
    if (a.slide > 0) {
      // Jump-cancel only with real support, the usual coyote time, or a fresh
      // unused dive from an actual jump. It cannot grant an extra air jump.
      if (!(a.ground || a.coyote > 0 || (a.jumpBase != null && !a.usedDive && a.y > .10))) return;
      if (a.slide > Course.timing.slide[2] - Course.slide.cancel) {
        a.emoteJump = Course.slide.cancel + .02;
        return;
      }
      a.slide = a.emoteJump = 0;
      if (a.attack?.kind === 'slide') a.attack = null;
      a.tucked = false;
      slideExit = true;
    }
    const edge = outside(a),
      ix = a.inputX || 0,
      iz = a.inputZ || 0;
    if (a.z > Course.rear) a.rearReturn = true;
    if (edge > 0 && !a.support && !a.playerSupport && !a.usedDive && !a.clutch && a.y >= EDGE_DEPTH) {
      // A diagonal return is eligible only when its projected landing is
      // on the deck. Never snap to a lane or steer through an occupied face.
      const diagonal=Math.abs(ix)>=.55;
      const backToDeck=iz<=-Course.clutch.returnMinAim && Math.abs(a.x+ix*(a.z-Course.rear+.08)/-iz)<9.12;
      if (a.jumpBase != null && a.y>.015 && a.z>Course.rear && iz<=-Course.clutch.returnMinAim &&
          edge<=Course.clutch.returnReach && (!diagonal || backToDeck && !returnBlocked(a))) {
        if (returnBlocked(a)) {
          if (!a.pendingRelease && !a.waitedForWall) {
            a.pendingRelease=Course.clutch.waitBuffer;
            a.waitedForWall=true;
          }
          return;
        }
        if(returnLine(a)) return;
      }
      if (releasedAtRear(a, edge)) {
        tryEdgeDive(a);
        return;
      }
      const droppingWall = a.wallRelease > 0 && edge <= Course.clutch.releaseReach && iz <= -.85 && faceAtLip(a);
      if (droppingWall && droppingWall.group.position.y < 0) {
        // Keep only an explicit tap made during the drop. When the solid
        // face clears, consume it once if the player is still aiming inward.
        a.pendingRelease = Course.clutch.releaseBuffer;
        return;
      }
    }
    if (edge > 0 && a.z > Course.rear && !a.support && !a.playerSupport &&
        !a.usedDive && !a.clutch && iz < -.62 && edge <= EDGE_REACH &&
        rimRoute(a, faceAtLip(a))) {
      // A low window needs a flat entry. A high dive keeps the jump arc.
      if (a.y <= .1) {
        beginDive(a, true);
        a.vy = 1.6;
      } else beginDive(a);
      return;
    }
    if (edge > 0 && !a.support && !a.playerSupport && a.y > .1 &&
        iz < -.12 && !a.usedDive && !a.clutch && pushedAtRear(a)) {
      // An early tap aimed straight at a solid face would consume the only dive.
      // Let the player tap again on descent. Keep sideways escape dives available.
      if (canQueueUnder(a)) tryEdgeDive(a);
      else if (Math.abs(ix) > .55) beginDive(a);
      return;
    }
    const lateTakeoff=a.coyote>0 && a.jumpBase==null && !a.usedDive && !a.clutch;
    if (edge > 0 && !lateTakeoff && !a.support && !a.playerSupport && a.y <= .1) {
      if (!a.clutch && !a.usedDive && inReach(a, edge) && inward(a, ix, iz)) tryEdgeDive(a);
      return;
    }
    if (a.recover > 0) {
      a.jumpBuffer = .105;
      return;
    }
    if (a.ground || lateTakeoff) {
      // A deliberate second tap can chain the next jump after the short landing skid.
      if (tunnel(a) || a.tucked && a.diveStop > 0 && lowClearance(a)) {
        // Keep a queued jump until there is room to stand, without renewing it.
        if (!a.jumpBuffer) a.jumpBuffer = .16;
        return;
      }
      if (a.groundGlide > GROUND_GLIDE_TIME - DIVE_CHAIN_TIME) {
        a.jumpBuffer = .16;
        return;
      }
      if (a.attack || slideExit) {
        if (a.attack) a.attack.moveReleased = true;
        const tap = Math.hypot(ix, iz);
        if (tap > .20 && ix * a.vx + iz * a.vz < MOVE_SPEED * .70 * tap) {
          a.vx = ix * MOVE_SPEED * .70;
          a.vz = iz * MOVE_SPEED * .70;
        }
      }
      leaveBlockVelocity(a, ix, iz);
      a.jumpBuffer = a.coyote = a.groundGlide = a.diveStop = a.dive = 0;
      a.tucked = a.ground = a.usedDive = a.diveAir = false;
      a.support = a.playerSupport = null;
      a.waitedForWall=false;
      a.jumpBase = a.y;
      if (a.ball > 0) a.vy = 12.4;
      else {
        // Preserve the takeoff height without teleporting the feet to deck level.
        const lostHeight = lateTakeoff && a.facePush>0 ? Math.max(0,-a.y) : 0;
        const strength = Math.max(.23,1 - .24 * Math.max(0,a.jumpLoad - .65));
        a.vy = Math.sqrt(9.35**2 + 46*lostHeight)*strength;
        a.jumpLoad = Math.min(4,a.jumpLoad + 1);
      }
      if (a === p) puff(a, 3);
      return;
    }
    if (a.ball > 0 && a.vy < 0) {
      // A late tap charges the next physical bounce. Not a mid-air jump.
      const surface = bounceSurface(a);
      if (Number.isFinite(surface) && a.y >= surface &&
          a.y - surface <= -a.vy * .10 + .5 * GRAVITY * .10 * .10) a.jumpBuffer = .11;
      return;
    }
    if (!a.usedDive && !a.wallHopped && a.jumpBase != null && a.hopContact > 0 &&
        iz <= -Course.clutch.wallHopMinAim && Math.abs(a.vy) <= Course.clutch.wallHopMaxVy && hopSurface(a)) {
      a.wallHopped = true;
      a.wallRide = .3;
      a.vy = Course.clutch.wallHopUp;
      a.jumpBuffer = 0;
      a.hopContact = 0;
      return;
    }
    if (!a.usedDive && a.y > EDGE_DEPTH) beginDive(a);else if (a.vy < 0 && a.y < .45 && !a.clutch) a.jumpBuffer = DIVE_CHAIN_TIME + .075;
  }
  let cameraYaw = 0,
    cameraPitch = .62,
    cameraDrag = null;
  function worldInput(x, z) {
    const co = Math.cos(cameraYaw),
      si = Math.sin(cameraYaw);
    return [x * co + z * si, -x * si + z * co];
  }
  function readInput() {
    let x = joy.x + (isHeld('right') ? 1 : 0) - (isHeld('left') ? 1 : 0),
      z = joy.y + (isHeld('backward') ? 1 : 0) - (isHeld('forward') ? 1 : 0),
      n = Math.max(1, Math.hypot(x, z));
    return worldInput(x / n, z / n);
  }
  function jump() {
    if (!running || clock > 0 || ended || !$('settingsPanel').hidden || !$('loadout').hidden) return;
    [p.inputX, p.inputZ] = readInput();
    jumpActor(p);
  }
  const ABILITIES = Course.cooldown;
  const abilityNames = {
    power: "Power Jump",
    ball: "Ball",
    invis: "Invisibility",
    shutdown: "Shutdown"
  };
  let abilityNotice = 0;
  function notice(text) {
    $('abilityStatus').textContent = text;
    abilityNotice = 1.6;
  }
  const punchInfo = Course.contact;
  function clearShot(a, b) {
    for (const w of walls) for (const q of w.blocks) {
      if (!q.broken && Course.blocksStrike(a,b,q,w.group.position.z,w.group.position.y)) return false;
    }
    return true;
  }
  function cancelEmotes(a,duration=Course.shutdownTime) {
    a.disabled=Math.max(a.disabled||0,duration);
    a.attack=null;
    a.gestureLeft=0;
    a.ball=a.boost=a.invis=a.slide=a.emoteJump=0;
    a.powerLanding=false;
    // Do not remove ordinary jump or dive momentum.
  }
  function knock(a, dx, dz, force, up, stun, knockdown = false, slip = 0, hardLaunch = false, confirmed = false) {
    if ((!confirmed && a.shield > 0) || a.fall) return false;
    if(a.held||a.carry)releaseGrip(a);
    a.spikeReady=false;
    // A weak hit cannot stop an ongoing hard launch.
    if(a.hardLaunch>0 && !hardLaunch){
      if(knockdown){
        a.down=Math.max(a.down||0,stun);a.downSpan=Math.max(a.downSpan||0,a.down);
        a.impulse=Math.max(a.impulse||0,stun);
      }
      return true;
    }
    a.gestureLeft = 0;
    a.attack = null;
    a.edgeDive = 0;
    a.underWall = null;
    a.jumpBuffer = a.coyote = a.emoteJump = 0;
    a.vx = dx * force;
    a.vz = dz * force;
    a.vy = up;
    a.ground = false;
    a.support = null;
    a.playerSupport = null;
    a.dive = a.slide = a.groundGlide = 0;
    a.diveAir = false;
    a.tucked = false;
    a.diveStop = 0;
    a.recover = 0;
    a.impulse = Math.max(a.impulse||0,stun);
    a.stumble = Math.max(a.stumble||0,stun);
    const oldDown=a.down||0;
    a.down = Math.max(oldDown,knockdown ? stun : 0);
    a.downSpan = Math.max(oldDown>0?a.downSpan||0:0,a.down);
    a.hardLaunch = hardLaunch?stun:0;
    a.slip = slip > 0 ? stun + slip : 0;
    a.hazard = 0;
    if (knockdown) {
      a.dir = Math.atan2(-dx, -dz);
      a.pendingRelease = a.levelTime = a.wallRelease = a.underGrace = 0;
      a.wallRide = a.hopContact = a.clutch = a.edgePush = 0;
      a.ball = a.boost = a.invis = 0;
      a.powerLanding=false;
      a.jumpBase = null;
      a.kickBlend = a.diveVisual = a.diveBlend = 0;
      a.risingFromDive = false;
    }
    a.usedDive = false;
    return true;
  }
  function rebound(a){
    if(!Course.canRebound(a))return false;
    a.spikeReady=false;
    a.hazard=a.down=a.impulse=a.stumble=a.slip=0;
    a.vx*=.44; a.vz*=.44; a.vy=12.4;
    if(a.hazardWall && a.z>a.hazardWall.group.position.z)a.vz=Course.speed;
    a.ground=false; a.usedDive=false; a.jumpBase=a.y;
    a.cd.punch=Course.cooldown.punch;
    if(a===p){
      notice('Spike launch!');
      emoteFX(a,'punch');
      if(party && sock?.connected){sock.emit('bd:rebound');sendPose();}
    }
    return true;
  }
  const fragments = [],
    fragmentGeo = new T.BoxGeometry(.19, .19, .19);
  function scatter(w, b) {
    for (let i = 0; i < 11 && fragments.length < 160; i++) {
      const m = new T.Mesh(fragmentGeo, b.material);
      m.position.set(b.x + (rnd() - .5) * 1.3, (b.bottom + b.h) / 2 + w.group.position.y + (rnd() - .5) * .8, w.group.position.z + (rnd() - .5) * .8);
      s.add(m);
      fragments.push({
        m,
        x: (rnd() - .5) * 5,
        y: 2 + rnd() * 3,
        z: (rnd() - .5) * 5,
        t: .55 + rnd() * .3
      });
    }
  }
  function animateFragments(dt) {
    for (let i = fragments.length - 1; i >= 0; i--) {
      const f = fragments[i];
      f.t -= dt;
      f.y -= 14 * dt;
      f.m.position.x += f.x * dt;
      f.m.position.y += f.y * dt;
      f.m.position.z += f.z * dt;
      f.m.rotation.x += dt * 6;
      f.m.rotation.z += dt * 3;
      if (f.t <= 0) {
        s.remove(f.m);
        fragments.splice(i, 1);
      }
    }
  }
  function breakBlock(w, b, actor = p) {
    if (b.broken) return;
    scatter(w, b);
    b.broken = true;
    b.mesh.visible = false;
    if (actor === p && party && sock?.connected && Number.isInteger(w.id)) {
      reportBreak(w, b);
    }
  }
  function performAbility(a, kind) {
    if(a.carry && kind==='hug'){releaseGrip(a,true);a.attack=null;return true;}
    if(a.held || a.carry)return false;
    if(kind==='punch' && rebound(a))return true;
    if (a.gestureLeft > 0) return false;
    const slidePunch = kind === 'punch' && a.slide > 0;
    if (!Object.hasOwn(ABILITIES, kind) || a.fall || a.down > 0 || a.impulse > .15 ||
        a.disabled > 0 || a.cd[kind] > 0 || (a.attack && !(slidePunch && a.attack.kind === 'slide'))) return false;
    const divingPunch = kind === 'punch' && !slidePunch && Course.isDiveStrike(a);
    const superPunch = divingPunch && !a.ground && !a.clutch &&
      Course.superWindow(a.diveAge, Math.hypot(a.vx, a.vz));
    const highPunch = superPunch && a.y > .48;
    if (kind === 'punch' || kind === 'slap') a.dir = divingPunch && Math.hypot(a.vx,a.vz)>.4 ? Math.atan2(a.vx,a.vz) : inputDirection(a);
    if (a.edgeDive > 0 || a.underWall || a.ball > 0 && kind !== 'shield') return false;
    if(kind==='hug'||kind==='banana')a.dir=inputDirection(a);
    a.cd[kind] = ABILITIES[kind];
    emoteFX(a,kind);
    if (kind === 'slide') {
      // Retain a little speed on a running start. No vertical boost and
      // no free extra dive when transitioning from a previous dive.
      const dir=inputDirection(a);
      const forward=Math.sin(dir)*a.vx+Math.cos(dir)*a.vz;
      const speed=Math.min(Course.slide.maxSpeed,SLIDE_SPEED+Math.max(0,forward)*Course.slide.boost);
      a.tucked = true;
      a.slide = Course.timing.slide[2];
      a.groundGlide = 0;
      a.dive = 0;
      a.diveAir = false;
      a.diveVisual = 0;
      a.dir = dir;
      a.vx = Math.sin(dir) * speed;
      a.vz = Math.cos(dir) * speed;
      a.diveStop = a.emoteJump = a.jumpBuffer = a.recover = 0;
      a.attack = makeAttack(kind);
      if (a === p && party && sock.connected) {
        // Register the slide at button-down, even if a Punch replaces the
        // kick before its first contact frame.
        sendPose();
        sock.emit('bd:ability', {kind,windup:true});
      }
    } else {
      a.attack = makeAttack(kind, superPunch, highPunch, slidePunch);
      a.attack.divingPunch=divingPunch;
      if(divingPunch)a.attack.moveReleased=true;
      if (kind === 'punch') {
        a.attack.aim = a.dir;
        if (a === p && party && sock.connected) {
          sendPose();
          // Send the input once. The server runs the contact window itself,
          // including when the mobile browser renders only a few frames.
          sock.emit('bd:punch', {aim:a.attack.aim,superPunch,slidePunch,divingPunch,diveAge:a.diveAge});
        }
        // Even a regular Punch during a dive must keep its momentum. The
        // narrow Superpunch timing still determines the stronger knockback.
        if (!divingPunch && !slidePunch) {a.vx *= .58; a.vz *= .58;}
      } else if (a.levelTime <= 0 && !a.clutch) {
        a.vx *= .65;
        a.vz *= .65;
      }
    }
    return true;
  }
  function ability(kind) {
    if (running && clock <= 0 && !ended && !(p.gestureLeft > 0) && $('settingsPanel').hidden && $('loadout').hidden && selectedAbilities.includes(kind)) {
      [p.inputX, p.inputZ] = readInput();
      performAbility(p, kind);
    }
  }
  function makeAttack(kind, superPunch = false, highPunch = false, slidePunch = false) {
    const duration = Course.timing[kind][2];
    return {
      kind,
      superPunch,
      highPunch,
      slidePunch,
      victims:kind==='slide'?new Set():null,
      duration,
      t: duration,
      hit: false
    };
  }
  function emoteFX(a, kind) {
    if (kind !== 'invis') a.invis = 0;
    a.badge = .82;
    a.icon.material.map = badgeMaps[kind] || punchIcon;
    if (['spin', 'shutdown', 'shield', 'power', 'rewind', 'boost', 'ball', 'invis'].includes(kind)) pulse(a, kind);
  }
  function releaseGrip(a,notify=false){
    const from=a.held||a,to=from.carry;
    if(!to)return;
    from.carry=to.held=null;
    if(notify&&party&&from===p)sock.emit('bd:release');
  }
  function grip(a,b){
    if(a.held||a.carry||b.held||b.carry||b.down>0)return;
    a.carry=b;b.held=a;
    a.holdTime=b.holdTime=1.45;
    b.attack=null;b.gestureLeft=b.jumpBuffer=b.slide=b.dive=b.groundGlide=0;
    b.tucked=b.diveAir=false;b.vx=b.vz=0;
  }
  const peels=new Map();
  const peelGeo=new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(0,.23,0),new T.Vector3(.025,.04,0),new T.Vector3(.18,0,0),new T.Vector3(.34,.055,0)
  ]),10,.058,6,false),peelMat=new T.MeshStandardMaterial({color:0xffdb14,emissive:0x624100});
  function spawnPeel(q,id){
    removePeel(id);
    const mesh=new T.Group();
    for(let i=0;i<3;i++){
      const leaf=new T.Mesh(peelGeo,peelMat);
      leaf.rotation.y=i*2*Math.PI/3;mesh.add(leaf);
    }
    mesh.position.set(q.x,q.y,q.z);s.add(mesh);peels.set(id,{q,mesh});
  }
  function removePeel(id){
    const v=peels.get(id);if(v)s.remove(v.mesh);peels.delete(id);
  }
  function stepPeels(dt){
    if(!peels.size)return;
    const rows=party?[]:walls.map(w=>({parts:w.blocks,z:w.group.position.z,y:w.group.position.y}));
    for(const [id,{q,mesh}] of peels){
      const hit=Course.advancePeel(q,dt,rows,party?[]:[p,...bots]);
      if(hit){
        if(hit!==true){
          const h=Course.slipHit(q,hit);
          knock(hit,h.dx,h.dz,h.force,h.up,h.stun,true,h.slip);
          puff(hit,6,.45);
        }
        removePeel(id);
      }else{
        mesh.position.set(q.x,q.y,q.z);mesh.rotation.z=q.rest?0:q.age*12;
        mesh.rotation.y=q.age*4;
        if(q.rest)mesh.rotation.y=1;
      }
    }
  }

  function connect(a, at) {
    const {kind,highPunch}=at;
    let superPunch=at.superPunch && at.duration-at.t<=Course.superContactEnd;
    if(kind==='punch' && !at.slidePunch && Course.isDiveStrike(a))at.divingPunch=true;
    const aim = kind === 'punch' && Number.isFinite(at.aim) ? {x:a.x,y:a.y,z:a.z,fall:a.fall,dir:at.aim} : a;
    const find=precision=>(a === p ? bots : [p]).filter(b => !at.victims?.has(b) && b.g.visible && !b.fall && b.shield <= 0 && punchInfo(aim, b, kind, precision) && (kind==='shutdown'||clearShot(a, b))).sort((b, c) => Math.hypot(b.x - a.x, b.z - a.z) - Math.hypot(c.x - a.x, c.z - a.z));
    let candidates=find(superPunch);
    // Precision misses still count as ordinary dive punches in the full cone.
    if(superPunch&&!candidates.length){superPunch=false;candidates=find(false);}
    for (const b of candidates) {
      if (at.victims) at.victims.add(b);
      else at.hit=true;
      if(kind==='hug'){grip(a,b);break;}else {
        const q = Course.impact(aim, b, kind, superPunch, highPunch, at.slidePunch, at.divingPunch);
        knock(b, q.dx, q.dz, q.force, q.up, q.stun, q.knockdown, q.slip, q.hardLaunch);
        puff(b, 6, .82);
      }
      if (!['slide', 'spin', 'shutdown', 'shield','slap'].includes(kind)) break;
    }
    if (at.hit && a === p && kind==='punch'){
      if(superPunch)notice(highPunch ? 'High punch!' : 'Low punch!');
      else if(at.divingPunch)notice('Duikpunch!');
    }
  }
  function updateAbilities(a, dt) {
    for (const k of Object.keys(ABILITIES)) a.cd[k] = Math.max(0, (a.cd[k] || 0) - dt);
    a.shield = Math.max(0, a.shield - dt);
    const at = a.attack;
    if (!at) return;
    const kind = at.kind,
      [open, normalClose, duration] = Course.timing[kind];
    const close = normalClose;
    const start = duration - at.t;
    at.t -= dt;
    if (!at.hit && duration - at.t >= open && start < close && (kind!=='slide'||party)) {
      if(kind==='banana'){
        at.hit=true;
        if(party){sendPose();sock.emit('bd:ability',{kind});}
        else spawnPeel(Course.peel(a,a),'solo');
      }else if (a === p && party) {
        if (kind !== 'punch' && (at.lastTry === undefined || at.lastTry - at.t >= .046)) {
          const retry = kind === 'slide' || at.lastTry !== undefined;
          at.lastTry = at.t;
          sendPose();
          sock.emit('bd:ability', {
            kind,
            superPunch: at.superPunch,
            highPunch: at.highPunch,
            retry
          });
        }
      } else if (party && partyHost) {
        const index = bots.indexOf(a);
        if (index >= 0 && kind === 'punch') {
          at.hit = true;
          sock.emit('bd:botAttack', {
            index,
            target: a.botTarget || sock.id,
            x: a.x,
            y: a.y,
            z: a.z,
            dir: a.dir
          });
        }
      } else connect(a, at);
    }
    if (at.t <= 0) a.attack = null;
  }
  function sendPose() {
    sock.emit('bd:pose', {
      gestureKind:p.gestureLeft > 0 ? p.gestureKind : 0,
      gestureLeft:p.gestureLeft || 0,
      x: p.x,
      y: p.y,
      z: p.z,
      dir: p.dir,
      dive: p.diveAir && !p.ground,
      diveAge: p.diveAge,
      spikeReady:p.spikeReady, hazard: p.hazard,
      prone: p.diveAir || p.tucked,
      glide: p.groundGlide > 0,
      slide: p.slide > 0,
      ground: p.ground,
      fall: p.fall
    });
  }
  const sock = typeof io === 'function' ? io() : null;
  let partyTicket = 0, partyConnecting = false, publicParty = false;
  const inviteCode = new URLSearchParams(location.search).get('party');
  if (inviteCode && /^[A-Z0-9]{6}$/i.test(inviteCode)) $('room').value = inviteCode.toUpperCase();
  $('copyParty').onclick = async () => {
    if (!party || publicParty) return;
    const url = new URL('blockdash.html', location.href);
    url.searchParams.set('party', party);
    try {
      await navigator.clipboard.writeText(url.href);
      $('copyParty').textContent = 'Gekopieerd!';
      setTimeout(() => { $('copyParty').textContent = 'Kopieer uitnodiging'; }, 1800);
    } catch {
      $('copyParty').textContent = 'Code: ' + party;
    }
  };
  function applyBrokenSnapshot(keys) {
    if (!Array.isArray(keys)) return;
    const authoritative=new Set(keys.filter(k=>typeof k==='string' && /^\d+:\d+$/.test(k)));
    // Keep confirmed breaks when rewinding a few frames during clock correction.
    // Prune old IDs only after the server forgets them and they are off-stage.
    const activeIds=new Set(walls.map(w=>String(w.id)));
    for(const k of brokenOnline)if(!authoritative.has(k)&&!activeIds.has(k.split(':')[0]))brokenOnline.delete(k);
    for(const k of authoritative)brokenOnline.add(k);
    for(const w of walls)for(const [i,b] of w.blocks.entries())
      if(b.cracked&&brokenOnline.has(w.id+':'+i)){b.broken=true;b.mesh.visible=false;}
  }
  function syncRoomClock(now) {
    if(!party||!sock?.connected||clockSyncPending||now<nextClockSync)return;
    const roomCode=party, ticket=partyTicket, sentAt=performance.now();
    clockSyncPending=true;nextClockSync=now+1800;
    sock.timeout(2500).emit('bd:clock',{code:roomCode},(err,res)=>{
      if(ticket!==partyTicket||roomCode!==party)return;
      clockSyncPending=false;
      if(err||!res||res.code!==party||res.drill!==drill)return;
      roomClock.observe(res.elapsed,sentAt,performance.now());
      applyBrokenSnapshot(res.broken);
    });
  }
  function cancelPartyJoin() {
    partyTicket++;
    partyConnecting = false;
    clockSyncPending = false;
    $('party').disabled = $('openParty').disabled = false;
  }
  function solo(m) {
    cancelPartyJoin();
    if (sock?.connected) sock.emit('bd:leave');
    party = null;
    partyHost = false;
    partyOwner = null;
    brokenOnline.clear();
    for (const a of peers.values()) s.remove(a.g);
    peers.clear();
    mode = m;
    botCount = normalizeCount($('botCount').value);
    reset();
  }
  $('play').onclick = () => solo('classic');
  $('practice').onclick = () => {
    drill = Number($('drill').value);
    solo('practice');
  };
  async function joinParty(open) {
    if (partyConnecting) return;
    if (!sock) {
      $('status').textContent = 'Socket.IO ontbreekt. Open Blockblast op je Render-site, niet als los HTML-bestand.';
      return;
    }
    const code = open ? '' : $('room').value.trim().toUpperCase().replace(/\s+/g,'');
    if (code && !/^[A-Z0-9]{6}$/.test(code)) {
      $('status').textContent = 'Vul de kamercode van zes tekens in, of maak een kamer met een leeg veld.';
      return;
    }
    const ticket = ++partyTicket;
    partyConnecting = true;
    $('party').disabled = $('openParty').disabled = true;
    $('status').textContent = sock.connected ? 'Party openen…' : 'Verbinding met de server maken…';
    if (!sock.connected) {
      const connected = await new Promise(resolve => {
        let timer;
        const done = yes => { clearTimeout(timer); sock.off('connect', onConnect); resolve(yes); };
        const onConnect = () => done(true);
        sock.once('connect', onConnect);
        timer = setTimeout(() => done(false), 7900);
        sock.connect();
      });
      if (ticket !== partyTicket) return;
      if (!connected) {
        cancelPartyJoin();
        $('status').textContent = 'Geen verbinding met de Render-server. Laad de site opnieuw en probeer dan nog eens.';
        return;
      }
    }
    const joinSentAt=performance.now();
    sock.timeout(6500).emit('bd:join',
      {code,open,drill:open||code?-1:Number($('drill').value),bots:normalizeCount($('botCount').value),build:CLIENT_BUILD}, (err,res) => {
      if (ticket !== partyTicket) return;
      cancelPartyJoin();
      if (err || !res) {
        $('status').textContent = 'De server is bereikbaar, maar Party antwoordt niet. Controleer de Blockblast-regel in server.js en deploy opnieuw.';
        return;
      }
      if (!res.ok) {
        $('status').textContent = res.error || 'De server heeft het Party-bericht niet geaccepteerd.';
        return;
      }
      if (res.build !== CLIENT_BUILD) {
        sock.emit('bd:leave');
        $('status').textContent = 'De server gebruikt een andere Blockblast-versie. Werk alle vier bestanden samen bij.';
        return;
      }
      publicParty = res.open === true;
      drill = !publicParty && Number.isInteger(res.drill) ? res.drill : -1;
      party = res.code;
      partyOwner = res.host;
      partyHost = res.host === sock.id;
      botCount = normalizeCount(res.botCount);
      roomClock.reset();
      roomClock.observe(res.elapsed,joinSentAt,performance.now());
      nextClockSync=0;
      clockSyncPending=false;
      mode = 'practice';
      reset();
      brokenOnline = new Set(Array.isArray(res.broken) ? res.broken : []);
      clock = 0;
      time = roomClock.read(performance.now());
      syncWaves(time,true);
      for (const w of walls) for (const [i, b] of w.blocks.entries()) if (b.cracked && brokenOnline.has(w.id + ':' + i)) {
        b.broken = true;
        b.mesh.visible = false;
      }
      resetSafe(p, 0, 5);
      $('msg').textContent = 'GO!';
      go = .65;
      syncRoomClock(performance.now());
    });
  }
  $('party').onclick = () => joinParty(false);
  $('openParty').onclick = () => joinParty(true);
  $('room').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); joinParty(false); } });
  if (sock) {
    sock.on('bd:settings', refreshPartySettings);
    sock.on('bd:botDisabled', q => {
      if (partyHost && Number.isInteger(q?.index) && bots[q.index]) cancelEmotes(bots[q.index],Course.shutdownTime);
    });
    sock.on('bd:botImpact', q => {
      if (!partyHost || !q || !Number.isInteger(q.index) || !['dx', 'dz', 'force', 'up', 'stun'].every(k => Number.isFinite(q[k]))) return;
      const b = bots[q.index];
      if (b) knock(b, q.dx, q.dz, q.force, q.up, q.stun, q.knockdown, q.slip, q.hardLaunch,true);
    });
    sock.on('bd:poses', rows => {
      if (!party) return;
      let ids = new Set();
      for (const q of rows) {
        if(q.id===sock.id){
          if(q.disabledLeft>0 && !(p.disabled>0))cancelEmotes(p,Math.min(Course.shutdownTime,q.disabledLeft));
          continue;
        }
        if(partyHost && String(q.id).startsWith('bot:')) continue;
        ids.add(q.id);
        let a = peers.get(q.id);
        if (!a) {
          const i = Number(q.index) - 1;
          a = q.bot ? i < 0 ? person(0xffaf68, 0xf6c0a1) : person([0xff395c, 0x446aff, 0x58e3a8, 0xb86afd, 0xffd24b, 0xeeeeee][i % 6], [0xf5c13b, 0x344c95, 0xee5685, 0xa7dd37][i % 4]) : person(0x49b8ff, 0xffd12a);
          peers.set(q.id, a);
        }
        a.g.visible = q.y > -5;
        a.target = {
          x: q.x,
          gestureKind: q.gestureKind || 0,
          gestureLeft: q.gestureLeft || 0,
          y: q.y,
          z: q.z,
          dir: q.dir,
          ground: q.ground,
          dive: q.dive === true,
          prone: q.prone === true,
          glide: q.glide === true,
          slide: q.slide === true,
          down: q.down || 0,
          hardLaunch: q.launchLeft>0,
          downSpan: q.downSpan || Course.punchDownTime,
          fall: q.fall === true,
          collidable: q.collidable !== false,
          received: Date.now(),
          disabledLeft:q.disabledLeft||0,
          ball: q.ball === true,
          invis: q.invis === true
        };
        if (q.bot && q.attack && a.lastBotAttack !== q.attack) {
          a.attack = makeAttack(q.attack);
          a.attack.hit = true;
          emoteFX(a, q.attack);
        }
        a.lastBotAttack = q.attack || null;
        if (!a.ready) {
          const initialY = onDeck(q) ? Math.max(0, q.y) : q.y;
          a.g.position.set(q.x, initialY, q.z);
          a.x = q.x;
          a.y = initialY;
          a.z = q.z;
          a.g.rotation.y = q.dir;
          a.ready = true;
        }
      }
      for (const [id, a] of peers) if (!ids.has(id)) {
        s.remove(a.g);
        peers.delete(id);
      }
    });
    sock.on('bd:impact', q => {
      if (!party || !q || !['dx', 'dz', 'force', 'up', 'stun'].every(k => Number.isFinite(q[k]))) return;
      if (knock(p, q.dx, q.dz, q.force, q.up, q.stun, q.knockdown, q.slip,q.hardLaunch,true)) puff(p, 6, .82);
    });
    sock.on('bd:disabled', ms => {
      if (party && Number.isFinite(ms)) cancelEmotes(p,clamp(ms / 1000,0,3));
    });
    const actorById=id=>id===sock.id?p:partyHost&&id.startsWith('bot:')?bots[Number(id.slice(4))]:peers.get(id);
    sock.on('bd:grip',({from,to})=>{
      const a=actorById(from),b=to&&actorById(to);
      if(a&&b)grip(a,b);else if(a?.carry)releaseGrip(a);
    });
    sock.on('bd:peel',({id,q})=>{if(q)spawnPeel(q,id);else removePeel(id);});
    sock.on('bd:abilityFx', q => {
      if (!party || !q || !Object.hasOwn(ABILITIES, q.kind)) return;
      // Start the remote reaction on confirmed contact. The next 50 ms
      // pose update remains authoritative for the rest of the animation.
      if(q.kind==='punch' && q.hit && q.down>0){
        const hit=peers.get(q.victim);
        if(hit?.target){
          hit.target.downSpan=hit.target.down=q.down;
          hit.target.hardLaunch=q.hardLaunch===true;
          hit.target.hitReceived=Date.now();
          hit.attack=null;
        }
      }
      if (q.id === sock.id) {
        if (q.hit && p.attack?.kind === q.kind) {
          if(q.kind!=='slide')p.attack.hit=true;
          if (q.kind === 'punch') puff(p,4,.72);
          if (q.superPunch) notice(q.highPunch ? 'High punch!' : 'Low punch!');
          else if(q.kind==='punch'&&q.hardLaunch)notice('Duikpunch!');
        }
        return;
      }
      const a = peers.get(q.id);
      if (!a || q.retry) return;
      emoteFX(a, q.kind);
      if (q.kind === 'shield') a.shield = 2;else if (q.kind === 'ball') a.ball = 2.8;else if (q.kind === 'invis') a.invis = 2.4;else if (Course.timing[q.kind]) {
        a.attack = makeAttack(q.kind, q.superPunch, q.highPunch, q.slidePunch);
        a.attack.hit = true;
      }
    });
    sock.on('bd:broken', q => {
      if (!party || !q || !Number.isInteger(q.wave) || !Number.isInteger(q.part)) return;
      brokenOnline.add(q.wave + ':' + q.part);
      const w = walls.find(w => w.id === q.wave),
        b = w?.blocks[q.part];
      if (b?.cracked && !b.broken) {
        scatter(w, b);
        b.broken = true;
        b.mesh.visible = false;
      }
    });
    sock.on('disconnect', () => {
      const wasParty = party, wasOpen = publicParty;
      party = null;
      partyHost = false;
      partyOwner = null;
      brokenOnline.clear();
      for (const a of peers.values()) s.remove(a.g);
      peers.clear();
      applyBotCount(botCount, true);
      $('msg').textContent = 'Verbinding verbroken';
      if (wasParty) {
        $('leaveRound').click();
        $('room').value = wasOpen ? '' : wasParty;
        $('status').textContent = wasOpen ? 'Verbinding verbroken. Kies Open multiplayer om opnieuw mee te doen.' : 'Verbinding verbroken. Kies Privéparty om opnieuw mee te doen.';
      }
    });
  }
  let sent = 0;
  function resetSafe(a, preferredX, preferredZ) {
    const others=playerColliders(a);
    const xs=[preferredX,...Array.from({length:Course.lanes},(_,i)=>Course.laneCenter(i))
      .sort((x,y)=>Math.abs(x-preferredX)-Math.abs(y-preferredX))];
    const zs=[preferredZ,3,1,-1,-3,-5,7,9,-7,-9,11,-11];
    // Prefer a clear runway. In a crowded maze, progressively shorten the
    // look-ahead without ever choosing the inside of a moving wall.
    for(const horizon of [.72,.38,.12,0]) for(const z of zs) {
      const nearby=walls.filter(w=>w.group.position.z<=z+1.6 &&
        w.group.position.z>=z-1.6-Course.speed*horizon);
      for(const x of xs){
        if(others.some(b=>Math.hypot(x-b.x,z-b.z)<(horizon?1.12:.60)))continue;
        if(nearby.some(w=>w.blocks.some(b=>{
          if(b.broken || b.bottom+w.group.position.y>=BODY_HEIGHT ||
            b.h+w.group.position.y<=0 || Math.abs(x-b.x)>b.half+BODY_RADIUS+(b.steel?Course.cone.side:.05))return false;
          const dz=z-w.group.position.z, gap=b.depth+BODY_RADIUS+.09;
          return dz>=-gap && dz<=gap+Course.speed*horizon;
        })))continue;
        resetActor(a,x,z);
        return;
      }
    }
    resetActor(a,0,-12);
  }
  function respawn() {
    if (trainingEdge() && coach.active) {
      reportEdge(coach.tap == null ? (coach.miss || 'Gemist · stuur naar het veld en tik bij “Duik nu”') : 'Gemist · duik na ' + coach.tap + ' ms');
    }
    const cooldowns = p.cd;
    deaths++;
    resetSafe(p, 0, nearRimDrill() ? 11.4 : 5);
    camX = p.x;
    camZ = p.z; camY=0;
    p.cd = cooldowns;
  }
  onkeydown = e => {
    if (!$('settingsPanel').hidden) {
      if (e.code === 'Escape') {
        e.preventDefault();
        if (bindingTarget) {
          bindingTarget = null;
          renderControls();
        } else closeSettings();
        return;
      }
      if (bindingTarget) {
        e.preventDefault();
        if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) assignControl(bindingTarget, e.code);
        return;
      }
      return;
    }
    if(e.code==='Escape'&&!$('loadout').hidden){$('closeLoadout').click();return;}
    if (!running || !$('menu').hidden || !$('loadout').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName || '')) return;
    const action = actionFor(e.code);
    if (!action) return;
    e.preventDefault();
    if (e.repeat || (action === 'taunt' && keys[e.code])) return;
    keys[e.code] = true;
    if (action === 'taunt') return toggleTaunt();
    if (action === 'jump') jump();else if (selectedAbilities.includes(action)) ability(action);
  };
  onkeyup = e => keys[e.code] = false;
  onblur = () => {
    keys = {};
    joy = {
      x: 0,
      y: 0
    };
    pointer = null;
    $('knob').style.transform = '';
  };
  $('jump').onpointerdown = e => {
    e.preventDefault();
    jump();
  };
  for (const k of Object.keys(ABILITIES)) $(k).onpointerdown = e => {
    e.preventDefault();
    ability(k);
  };
  let selectedAbilities = Object.keys(ABILITIES);
  try {
    const saved = JSON.parse(localStorage.getItem('bd-loadout'));
    if (Array.isArray(saved) && saved.length === 4 && new Set(saved).size === 4 && saved.every(k => Object.hasOwn(ABILITIES, k))) selectedAbilities = saved;
  } catch (_) {}
  function paintButtons() {
    for (const k of Object.keys(ABILITIES)) {
      const el = $(k);
      if (el.dataset.ready !== '1') {
        el.innerHTML = glyph(k) + '<span></span><i></i>';
        el.setAttribute('aria-label', controlNames[k]);
        el.style.setProperty('--tone', tones[k]);
        el.dataset.ready = '1';
      }
      if(el.hidden)continue;
      if(k==="punch")el.classList.toggle("rebound",Course.canRebound(p));
      const v = k==='hug' && p.carry ? 0 : Math.max(p.cd[k] || 0, p.disabled || 0, k==="punch" && Course.canRebound(p) ? 0 : p.down || 0);
      const caption = v > 0 ? v <= 1 ? (Math.ceil(v*10)/10).toFixed(1) : String(Math.ceil(v)) : keyLabel(controlMap[k][0]);
      const label=el.querySelector('span');
      if(label.textContent!==caption)label.textContent=caption;
      el.querySelector('i').style.setProperty('--remain', Math.round(Math.min(1, v / ABILITIES[k]) * 360) + 'deg');
      el.disabled = v > 0 || p.gestureLeft > 0;
      el.classList.toggle('taunt-locked', v === 0 && p.gestureLeft > 0);
    }
  }
  function showAbilityPage() {
    for (const k of Object.keys(ABILITIES)) {
      const i = selectedAbilities.indexOf(k);
      $(k).hidden = i < 0;
      $(k).setAttribute('data-slot', String(i));
      $(k).style.order = i;
    }
  }
  const abilityHint = {
    punch: 'Sla iemand omver. Punch tijdens Slide voor 6× de afstand.',
    slide: 'Laat spelers uitglijden en breek lage blokken met barsten.',
    hug:'Grab a nearby player. Tap again to release.',
    banana:'Throw a peel. A direct hit or a step on it trips a player.'
  };
  function openLoadout() {
    clearInputs();
    const grid = $('loadoutGrid');
    grid.textContent = '';
    for (const k of Object.keys(ABILITIES)) {
      const b = document.createElement('button');
      const name = abilityNames[k] || k[0].toUpperCase() + k.slice(1);
      b.innerHTML = glyph(k) + '<strong>' + name + '</strong><small>' + abilityHint[k] + '</small>';
      b.style.setProperty('--tone', tones[k]);
      b.setAttribute('aria-pressed', String(selectedAbilities.includes(k)));
      b.setAttribute('data-active', selectedAbilities.includes(k) ? '1' : '0');
      b.onclick = () => {
        selectedAbilities=[k,...selectedAbilities.filter(x=>x!==k)];
        showAbilityPage();
        openLoadout();
      };
      grid.appendChild(b);
    }
    $('loadout').hidden = false;
  }
  $('moreAbilities').onclick = openLoadout;
  $('openLoadout').onclick = openLoadout;
  $('closeLoadout').onclick = () => {
    if (selectedAbilities.length < 4) for (const k of Object.keys(ABILITIES)) if (!selectedAbilities.includes(k) && selectedAbilities.length < 4) selectedAbilities.push(k);
    try {
      localStorage.setItem('bd-loadout', JSON.stringify(selectedAbilities));
    } catch (_) {}
    showAbilityPage();
    $('loadout').hidden = true;
  }; // Local keyboard bindings; gameplay and emote cooldowns remain unchanged.
  const DEFAULT_CONTROLS = {
    forward: ['KeyW', 'ArrowUp'],
    backward: ['KeyS', 'ArrowDown'],
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    jump: ['Space'],
    punch: ['KeyF'],
    slide: ['KeyQ'],
    hug:['KeyE'],banana:['KeyR'],
    taunt: ['KeyY']
  };
  const controlNames = {
    forward: 'Vooruit',
    backward: 'Achteruit',
    left: 'Links',
    right: 'Rechts',
    jump: 'Springen / duiken',
    punch: 'Punch',
    slide: 'Slide',
    hug:'Hug',banana:'Banana',
    taunt: 'Taunt starten / stoppen'
  };
  const defaultControls = () => Object.fromEntries(Object.entries(DEFAULT_CONTROLS).map(([k, v]) => [k, [...v]]));
  const validCode = code => typeof code === 'string' && /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Enter|Backspace|Tab)$/.test(code) && code !== 'Tab';
  function validateControls(raw) {
    if (!raw || typeof raw !== 'object') return defaultControls();
    const found = new Set(),
      out = {};
    for (const k of Object.keys(DEFAULT_CONTROLS)) {
      // Preserve older key layouts, including any action already bound to Y.
      let v = raw[k] || (k==='hug'?raw.shield:k==='banana'?raw.power:null);
      if (k === 'taunt' && !Object.hasOwn(raw,k)) {
        const free = [...'YABCDEFGHIJKLMNOPQRSTUVWXZ0123456789']
          .map(c => /[0-9]/.test(c) ? 'Digit'+c : 'Key'+c).find(code => !found.has(code));
        if (free) v = [free];
      }
      if (!Array.isArray(v) || v.length < 1 || v.length > 2 || v.some(x => !validCode(x) || found.has(x)) || new Set(v).size !== v.length) return defaultControls();
      out[k] = [...v];
      v.forEach(x => found.add(x));
    }
    return out;
  }
  let controlMap = defaultControls(),
    bindingTarget = null,
    cameraSensitivity = 1;
  try {
    controlMap = validateControls(JSON.parse(localStorage.getItem('bd-controls-v1')));
    const raw = localStorage.getItem('bd-camera-sensitivity');
    if (raw !== null && Number.isFinite(Number(raw))) cameraSensitivity = clamp(Number(raw), .5, 2);
  } catch (_) {}
  function actionFor(code) {
    return Object.keys(controlMap).find(k => controlMap[k].includes(code));
  }
  function isHeld(k) {
    return controlMap[k].some(code => keys[code]);
  }
  function keyLabel(code) {
    return code.replace(/^Key|^Digit/, '').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ArrowLeft', '←').replace('ArrowRight', '→').replace('Space', 'Spatie').replace('ShiftLeft', 'Shift L').replace('ShiftRight', 'Shift R').replace('Numpad', 'Num ');
  }
  function bindingLabel(k) {
    return controlMap[k].map(keyLabel).join(' / ');
  }
  function refreshControlHints() {
    for (const k of ['jump', ...Object.keys(ABILITIES)]) {
      $(k).title = controlNames[k] + ' · ' + bindingLabel(k);
      $(k).setAttribute('data-key', bindingLabel(k));
    }
    $('controlSummary').textContent = 'Bewegen: ' + ['forward', 'left', 'backward', 'right'].map(bindingLabel).join(' · ') + ' | Springen / duiken: ' + bindingLabel('jump');
  }
  function saveControls() {
    try {
      localStorage.setItem('bd-controls-v1', JSON.stringify(controlMap));
      localStorage.setItem('bd-camera-sensitivity', String(cameraSensitivity));
    } catch (_) {}
    refreshControlHints();
  }
  function clearInputs() {
    keys = {};
    joy = {
      x: 0,
      y: 0
    };
    pointer = null;
    $('knob').style.transform = '';
    cameraDrag = null;
  }
  function renderControls(message = '') {
    const grid = $('controlsGrid');
    grid.textContent = '';
    for (const k of Object.keys(DEFAULT_CONTROLS)) {
      const name = document.createElement('span');
      name.textContent = controlNames[k];
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = bindingTarget === k ? 'Druk op een toets…' : bindingLabel(k);
      b.setAttribute('aria-label', controlNames[k] + ': ' + b.textContent);
      b.setAttribute('data-listening', bindingTarget === k ? '1' : '0');
      b.onclick = () => {
        bindingTarget = k;
        clearInputs();
        renderControls();
      };
      grid.appendChild(name);
      grid.appendChild(b);
    }
    $('bindingStatus').textContent = message || (bindingTarget ? 'Druk op je nieuwe toets. Esc annuleert.' : 'Klik op een toets om die aan te passen.');
    $('cameraSensitivity').value = String(cameraSensitivity);
    $('cameraValue').textContent = Math.round(cameraSensitivity * 100) + '%';
  }
  function assignControl(k, code) {
    if (!validCode(code)) {
      renderControls('Deze toets is niet beschikbaar. Kies een andere toets.');
      return false;
    }
    const conflict = actionFor(code);
    if (conflict && conflict !== k) {
      renderControls('Deze toets is al in gebruik voor ' + controlNames[conflict] + '. Kies een andere.');
      return false;
    }
    controlMap[k] = [code];
    bindingTarget = null;
    saveControls();
    renderControls('Toets opgeslagen.');
    return true;
  }
  function openSettings() {
    clearInputs();
    bindingTarget = null;
    $('loadout').hidden = true;
    $('settingsPanel').hidden = false;
    renderControls();
  }
  function closeSettings() {
    clearInputs();
    bindingTarget = null;
    $('settingsPanel').hidden = true;
    saveControls();
  }
  $('openSettings').onclick = openSettings;
  $('liveSettings').onclick = openSettings;
  $('closeSettings').onclick = closeSettings;
  $('resetControls').onclick = () => {
    controlMap = defaultControls();
    cameraSensitivity = 1;
    bindingTarget = null;
    clearInputs();
    saveControls();
    renderControls('Standaardinstellingen hersteld.');
  };
  $('cameraSensitivity').oninput = e => {
    cameraSensitivity = clamp(Number(e.target.value) || 1, .5, 2);
    $('cameraValue').textContent = Math.round(cameraSensitivity * 100) + '%';
    saveControls();
  };
  refreshControlHints();
  showAbilityPage();
  paintButtons();
  let pointer = null;
  function stick(e) {
    let b = $('stick').getBoundingClientRect(),
      range = b.width * .34,
      x = (e.clientX - b.left - b.width / 2) / range,
      y = (e.clientY - b.top - b.height / 2) / range,
      d = Math.hypot(x,y);
    // Keep fine movement near the centre without rotating on thumb jitter.
    const deflection=clamp((d-.07)/.93,0,1);
    const scale=deflection*(.78+.22*deflection)/Math.max(d,.001);
    joy={x:x*scale,y:y*scale};
    $('knob').style.transform = `translate(${joy.x * range}px,${joy.y * range}px)`;
  }
  $('stick').onpointerdown = e => {
    if (pointer !== null) return;
    pointer = e.pointerId;
    try {
      $('stick').setPointerCapture(pointer);
    } catch (_) {}
    stick(e);
  };
  $('stick').onpointermove = e => {
    if (e.pointerId === pointer) stick(e);
  };
  for (let k of ['onpointerup', 'onpointercancel', 'onlostpointercapture']) $('stick')[k] = e => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    joy = {
      x: 0,
      y: 0
    };
    $('knob').style.transform = '';
  };

  function keepPoseAboveDeck(a) {
    if (!onDeck(a) || a.y > 1.8 || !a.body.visible || !a.floorMeshes?.length) return;
    a.body.updateWorldMatrix(true, true);
    let low = Infinity;
    for (const mesh of a.floorMeshes) {
      if (mesh.visible === false) continue;
      const m = mesh.matrixWorld.elements;
      low = Math.min(low, m[13] - Math.hypot(m[1], m[5], m[9]));
    }
    // All avatar pieces are scaled spheres. Their exact vertical extent is the
    // norm of the second matrix row. Correct only the display, not the physics.
    const lift = .049 - low;
    if (lift > 0) a.body.position.y += lift / Math.max(.5, a.g.matrixWorld.elements[5]);
  }
  function poseActor(a, dt, pace) {
    const blend = 1 - Math.exp(-dt * 23);
    const crouching=tunnel(a,.14);
    a.duck=(a.duck||0)+((crouching?1:0)-(a.duck||0))*(1-Math.exp(-dt*28));
    if(crouching && tunnel(a))a.duck=1;
    const planted=a.ground && !a.fall && !a.down && !a.dive && !a.tucked &&
      !a.slide && !a.groundGlide && !a.ball && !a.impulse;
    const wantedGait=planted?clamp(pace/MOVE_SPEED,0,1):0;
    a.gait = (a.gait || 0) + (wantedGait - (a.gait || 0)) * (1 - Math.exp(-dt * 14));
    const run = a.down > 0 ? 0 : a.gait*(1-.48*clamp((a.slip||0)/Course.slide.slip,0,1));
    const facing = Number.isFinite(a.visualDir) ? a.visualDir : a.dir;
    // Take the short way around the circle. Preserve exact attack aim.
    const runningHeading=planted && pace>.35 && Math.hypot(a.vx,a.vz)>.35;
    const velocityYaw=runningHeading?Math.atan2(a.vx,a.vz):a.dir;
    const gap=Math.atan2(Math.sin(velocityYaw-a.dir),Math.cos(velocityYaw-a.dir));
    const look=a.dir+(!a.attack && Math.abs(gap)<1.9?.48*gap:0);
    const turnDelta=Math.atan2(Math.sin(look-facing),Math.cos(look-facing));
    a.visualDir = facing + turnDelta * (1 - Math.exp(-dt * (a.attack || a.diveAir ? 33 : 17)));
    const lean = a.ground && !a.attack && !a.tucked ? clamp(-turnDelta * .20, -.23, .23) * run : 0;
    a.lean = (a.lean || 0) + (lean - (a.lean || 0)) * (1 - Math.exp(-dt * 15));
    if (a.wasGround === false && a.ground) a.landing = 1;
    a.wasGround = a.ground;
    a.landing = Math.max(0, (a.landing || 0) - dt * 7.5);
    const compress = Math.sin(Math.PI * (a.landing || 0)),
      air = !a.ground && !a.fall;
    const diving = a.dive > 0 || a.diveAir && !a.ground || a.slide > 0 || a.groundGlide > 0 || a.tucked,
      settling = a.diveStop > 0;
    a.diveVisual = diving ? Math.min(.5, (a.diveVisual || 0) + dt) : 0;
    const smooth = t => {
      t = Math.max(0, Math.min(1, t));
      return t * t * (3 - 2 * t);
    };
    // Use one timed curve for the whole skeleton. A second easing pass over
    // this curve would delay both the extension and the return to running.
    const sliding=a.slide>0;
    // Keep the feet out in front during the slide and as it clears a tunnel.
    // Avoid swapping directly to a face-first dive on the last kick frame.
    const kick=sliding || (a.kickBlend>.1 && a.tucked && !a.diveAir && !a.groundGlide && !a.dive);
    const kickIn=kick?smooth(a.diveVisual/.085):0;
    a.kickBlend=kick?kickIn:Math.max(0,(a.kickBlend||0)-dt*8.5);
    const divePose=!kick && (diving || settling || a.risingFromDive);
    a.risingFromDive=!kick && settling && !diving;
    const target=diving?smooth(a.diveVisual/DIVE_EXTENSION):settling?smooth(a.diveStop/GLIDE_RISE_TIME):0;
    a.diveBlend=divePose?target:kick?a.kickBlend:a.kickBlend>0?smooth(a.kickBlend):0;
    const f=a.diveBlend, easing=divePose?1:blend,
      feetFirst=kick || (a.kickBlend>0 && !divePose),
      mix=(u,v)=>u+(v-u)*f;
    // Footfalls follow travelled ground distance. Freeze the cycle in the
    // air, on a moving wall and when the player pushes into a solid face.
    if(planted)a.phase=(a.phase+Math.min(pace,7.6)*dt*2*Math.PI/(1.68+.72*run))%(2*Math.PI);
    const stride=Math.sin(a.phase)*run,
      transfer=Math.cos(a.phase)*run,
      ascent=clamp(a.vy/7,-1,1);
    a.body.position.x+=(-.022*transfer*(1-f)-a.body.position.x)*blend;
    const contact = a.groundGlide > 0 ? 1 - Math.min(1,a.groundGlide / GROUND_GLIDE_TIME) : 0;
    const brace = smooth((a.diveVisual - .18) / .34);
    const pitch = mix(a.stumble > 0 ? .30 : air ? .10 - .15 * ascent : .13 * run + .14 * compress,
      feetFirst ? -1.36 : 1.485 - .068 * ascent + .046 * compress);
    a.pose += (pitch - a.pose) * easing;
    const stoop=a.duck*(1-f);
    a.body.rotation.x = a.pose+.34*stoop;
    a.head.position.y=.99-.12*stoop;
    const lift = mix(air ? .015 : .052 * transfer * transfer - .035 * compress,
      feetFirst ? .19 : a.ground ? .347 - .025 * compress + .033 * contact : .39);
    a.body.position.y += (lift - a.body.position.y) * easing;
    a.body.position.z += ((feetFirst ? .58 : -.73) * f - a.body.position.z) * easing;
    a.body.scale.set(AVATAR_SIZE*(1+.025*compress*(1-f)),
      AVATAR_SIZE*(1-.055*compress*(1-f)-.12*stoop),AVATAR_SIZE);
    a.head.rotation.x += (mix(air ? -.05 * ascent : -.25*stoop, feetFirst ? .60 : -.85 + .14 * brace) - a.head.rotation.x) * easing;
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1;
      const swing=Math.max(0,-sign*transfer);
      const leg=mix(air?-.22+.20*sign*ascent:stride*sign*.85+.18*swing-.20*compress,
        feetFirst?.10+.12*sign:.12+.075*sign*(1-contact)+.08*compress);
      const arm=mix(air?-.45-.30*ascent:-stride*sign*.72-.10,
        feetFirst?.75+sign*.22:-3.03+.36*brace+.12*contact);
      a.legs[i].position.y+=(.43+.073*swing*(1-f)-a.legs[i].position.y)*blend;
      a.legs[i].rotation.z+=(sign*.10*(feetFirst?f:0)-a.legs[i].rotation.z)*blend;
      a.legs[i].rotation.x += (leg - a.legs[i].rotation.x) * easing;
      a.arms[i].rotation.x += (arm - a.arms[i].rotation.x) * easing;
      a.arms[i].rotation.z += (mix(sign * (air ? .48 : .12), sign * (feetFirst ? .48 : .32 + .39 * brace)) - a.arms[i].rotation.z) * easing;
    }
    if (a.down > 0) {
      // Pivot around the hips, land on the back, then tuck the legs to rise.
      const age = (a.downSpan || Course.punchDownTime) - a.down;
      const flat = smooth(age / .16) * smooth(a.down / .23);
      const bend = Math.sin(Math.PI * smooth(a.down / .24));
      a.pose += (-1.52 + .23 * bend - a.pose) * flat;
      a.body.rotation.x = a.pose;
      a.body.position.z += (.64 - a.body.position.z) * flat;
      a.body.position.y += (.35 + .075 * bend - a.body.position.y) * flat;
      a.head.rotation.x += (.24 - a.head.rotation.x) * flat;
      for (let i=0;i<2;i++) {
        const side = i ? 1 : -1;
        a.legs[i].rotation.x += (-.32 - .62 * bend + .12 * side - a.legs[i].rotation.x) * flat;
        a.arms[i].rotation.z += (side * 1.12 - a.arms[i].rotation.z) * flat;
        a.arms[i].rotation.x += (-.28 - a.arms[i].rotation.x) * flat;
      }
    }
    a.ballMesh.visible = a.ball > 0;
    a.body.visible = !(a.ball > 0) && !(a.invis > 0 && a !== p);
    let surface = outside(a) === 0 ? 0 : -Infinity;
    for (const w of walls) for (const b of w.blocks) {
      const top = b.h + w.group.position.y;
      if (!b.broken && top <= a.y + .025 && top > surface && Math.abs(a.x - b.x) <= b.half && Math.abs(a.z - w.group.position.z) <= b.depth) surface = top;
    }
    if (a.playerSupport) surface = Math.max(surface, a.playerSupport.top);
    const clearance = Math.max(0, a.y - surface);
    a.shadow.visible = clearance < 4.2 && !(a.invis > 0 && a !== p);
    if (a.shadow.visible) {
      a.shadow.position.y = surface + .057 - a.y;
      const w = 1 + clearance * .15;
      a.shadow.scale.set(w, w * (1 + .52 * f), 1);
      a.shadow.material.opacity = .77 / (1 + clearance * .55);
    }
    a.badge = Math.max(0, (a.badge || 0) - dt);
    a.glove.visible = a.attack?.kind === 'punch';
    a.icon.visible = a.badge > 0 && (!a.invis || a === p);
    a.icon.position.y = 2.15 + .09 * Math.sin(Math.min(1, (.82 - a.badge) * 6) * Math.PI);
    a.icon.scale.setScalar(.87 * Math.min(1, a.badge * 9));
    a.bubble.visible = a.shield > 0;
    a.body.rotation.y = .092*stride*(1-f);
    if (a.attack) {
      const at = a.attack,
        [open,, duration] = Course.timing[at.kind];
      const elapsed = duration - at.t,
        fwd = clamp(elapsed / open, 0, 1);
      const reach = elapsed < open ? fwd * fwd : 1 - smooth((elapsed - open) / (duration - open));
      if(at.kind==='banana'){
        a.arms[1].rotation.x=-2.7+4*(1-at.t/at.duration);
      }else if(at.kind==='hug'){
        for(const arm of a.arms)arm.rotation.x=-1.38;
      }else if (at.kind === 'punch' || at.kind === 'slap') {
        // The shoulder follows the body in the air so a low punch stays horizontal.
        const slap = at.kind === 'slap';
        a.arms[1].rotation.x = -a.pose - 1.6 * reach;
        a.arms[1].rotation.z = slap ? 1.2 - 2 * reach : .15 * (1 - reach);
        a.body.rotation.y = slap ? .68 * reach - .32 : -.32 * reach;
        a.glove.scale.setScalar((at.superPunch || at.slidePunch ? .29 : .22) * (1 + .45 * reach));
      } else if (at.kind === 'spin') {
        a.body.rotation.y = elapsed / duration * 4 * Math.PI;
        a.arms[0].rotation.z = -1.52;
        a.arms[1].rotation.z = 1.52;
      } else if (at.kind === 'shutdown') {
        a.arms[0].rotation.z = -.5 - reach;
        a.arms[1].rotation.z = .5 + reach;
      }
    }
    if (a === p) {
      a.trail = Math.max(0, (a.trail || 0) - dt);
      if (!a.trail && a.groundGlide > 0 && a.ground) {
        diveDust(a, 2);
        a.trail = .058;
      } else if (!a.trail && (a.slide > 0 || a.boost > 0 && !a.diveAir)) {
        puff(a, 2, a.ground ? .12 : .35);
        a.trail = .063;
      }
    }
    a.g.position.set(a.x, a.y, a.z);
    a.g.rotation.y = a.visualDir;
    a.g.rotation.z = a.down > 0 ? 0 : a.stumble > 0 ? Math.sin(a.stumble * 14) * .24 : a.lean;
    poseTaunt(a);
    keepPoseAboveDeck(a);
  }
  const PLAYER_HEAD_RADIUS = .45,
    PLAYER_BODY_DIAMETER = BODY_RADIUS*2+.09;
  function playerHeight(a) {
    return a.ball > 0 ? .90 : a.down > .16 || a.slide > 0 || a.groundGlide > 0 || a.dive > 0 || a.tucked || a.diveAir ? .70 : a.duck > .5 ? DUCK_HEIGHT : BODY_HEIGHT;
  }
  function playerColliders(a) {
    const list = !party || partyHost ? [p, ...bots] : [p];
    if (party) for (const b of peers.values()) if (b.ready && b.target && b.target.y > -3.4 && b.target.fall !== true && b.target.collidable !== false && Date.now() - (b.target.received || 0) < 600) list.push(b);
    return a.hardLaunch>0?[]:list.filter(b => b !== a && b.g.visible && !b.fall && b.y > -3.4 && !(b.hardLaunch>0) && !b.target?.hardLaunch);
  }
  function playerContact(a, other, oldX, oldY, oldZ, bodyH) {
    // A trip must not turn its victim into a stationary wall. Allow the
    // feet to pass a falling player, including the round trip to the host.
    if(a.slide>0 && a.attack?.kind==='slide' && !(other.shield>0) &&
      (a.attack.victims.has(other) || other.down>0 ||
       (party && Course.contact(a,other,'slide') && clearShot(a,other))))return;
    const top = other.y + playerHeight(other),
      dx = a.x - other.x,
      dz = a.z - other.z,
      d = Math.hypot(dx, dz);
    const diameter = a.tucked || other.tucked || a.down>0 || other.down>0 ? BODY_RADIUS*2 : PLAYER_BODY_DIAMETER;
    if (d >= diameter || a.y >= top - .012 || a.y + bodyH <= other.y + .012) return;
    // A descending foot contact gets resolved as a landing, not a side bounce.
    if (oldY >= top - .055 && a.vy <= 0 && d <= PLAYER_HEAD_RADIUS) return;
    if (a.vy > 0 && oldY + bodyH <= other.y + .02 && d < PLAYER_HEAD_RADIUS) {
      a.y = other.y - bodyH;
      a.vy = 0;
      return;
    }
    // Separate horizontal bodies without adding knockback or fighting the dive animation.
    let nx = dx,
      nz = dz,
      len = d;
    if (len < .0001) {
      nx = oldX - other.x;
      nz = oldZ - other.z;
      len = Math.hypot(nx, nz);
    }
    if (len < .0001) {
      nx = -Math.sin(a.dir);
      nz = -Math.cos(a.dir);
      len = 1;
    }
    nx /= len;
    nz /= len;
    a.x = other.x + nx * diameter;
    a.z = other.z + nz * diameter;
    const toward = a.vx * nx + a.vz * nz;
    if (toward < 0) {
      a.vx -= toward * nx;
      a.vz -= toward * nz;
    }
  }
  function solidOverlap(a, b, wz) {
    return Math.abs(a.x - b.x) < b.half + BODY_RADIUS && Math.abs(a.z - wz) < b.depth + BODY_RADIUS;
  }
  function laserContact(a, oldX, oldY, oldZ, bodyH) {
    return !a.fall && Course.hitsRail(a,oldX,oldY,oldZ,bodyH,BODY_RADIUS);
  }
  // The round caps on the front are harmless. Tips and rods interrupt
  // inputs, cancel a queued combo, and share the normal fall/recovery pose.
  function hazardHit(a,b,dx,dz,force,up){
    if(a.shield>0 || a.lastHazard===b || a.hazard>0)return false;
    const stun=b.bar?Course.hazard.bar:Course.hazard.spike;
    if(!knock(a,dx,dz,force,up,stun,true))return false;
    a.spikeReady=!b.bar && !a.hardLaunch;
    a.hazard=stun;
    a.lastHazard=b;
    a.hazardWall=walls.find(w=>w.blocks.includes(b));
    a.spikeGrace=stun+.07;
    a.usedDive=true;
    a.rearDiveReturn=false;
    if(a===p){
      puff(a,5,.55);
      if(party && sock?.connected)sendPose();
    }
    return true;
  }
  function sideSpike(a,w,b,wz,wy,bodyH) {
    const {side,radius}=Course.cone;
    if(a.shield>0 || a.spikeGrace>0 || Math.abs(a.z-wz)>radius+BODY_RADIUS)return false;
    const y=wy+(b.bottom+b.h)*.5;
    for(const flank of b.flanks){
      const dx=(a.x-b.x)*flank.sign-b.half;
      if(dx<0 || dx>=side+BODY_RADIUS || !exposed(w,flank))continue;
      const r=radius*(1-clamp((dx-BODY_RADIUS)/side,0,1));
      if(Math.hypot(Math.max(0,Math.abs(a.z-wz)-BODY_RADIUS),Math.max(0,a.y-y,y-a.y-bodyH))>r)continue;
      // Bounce back out through the opening, slightly away from the point.
      return hazardHit(a,b,.30*flank.sign,(a.z<wz?-1:1)*.954,8.35,3.55);
    }
    return false;
  }
  function spikeContact(a,b,top,bodyH,wz) {
    const {height,radius}=Course.cone;
    if(!b.spike || a.shield>0 || a.spikeGrace>0 || a.y+bodyH<top || a.y>top+height)return false;
    const r=radius*(1-clamp((a.y-top)/height,0,1));
    if(Math.hypot((a.x-b.x)/(BODY_RADIUS+r*b.half/.98),
      (a.z-wz)/(BODY_RADIUS+r*b.depth/.525))>1)return false;
    const x=clamp((a.x-b.x)*.68,-.32,.32);
    return hazardHit(a,b,x,(a.z<wz?-1:1)*Math.sqrt(1-x*x),8.65,5.25);
  }
  function barContact(a,b,bodyH,wz,oldWz,oldZ,bottom,top){
    if(a.shield>0 || a.hazard>0 || a.lastHazard===b)return false;
    const dy=Math.max(0,a.y-(top-b.depth),bottom+b.depth-a.y-bodyH);
    if(dy>=b.depth)return false;
    const reach=BODY_RADIUS+Math.sqrt(b.depth*b.depth-dy*dy);
    if(Math.abs(a.z-wz)>=reach)return false;
    const side=oldZ<oldWz?-1:1;
    const approach=clamp((Course.speed-a.vz)*side*.16,0,1.5);
    // A hit from below must not lift the player through the cylinder.
    const up=a.y+bodyH<bottom+b.depth?-.65:3.85;
    if(!hazardHit(a,b,0,side,7.50+approach,up))return false;
    a.z=wz+side*(reach+.002);
    return true;
  }
  function stepActor(a, ix, iz, dt, frac, frameDt) {
    // A final gate is deliberately separate from the contact solver: a block,
    // another player or a state transition can never bypass the deck constraint.
    recoverDeck(a);
    const before = {
        x: a.x,
        y: a.y,
        z: a.z
      },
      wasFalling = a.fall;
    stepActorContacts(a, ix, iz, dt, frac, frameDt);
    if (a === p && trainingEdge() && a.z > Course.rear && !a.support && !a.playerSupport) {
      if (!coach.active) coach = {active:true, elapsed:0};
      else coach.elapsed += dt;
    }
    if (onDeck(a)) {
      if (!onDeck(before) && (wasFalling || a.y < 0 && Math.max(before.y, a.y) < EDGE_DEPTH)) {
        a.x = before.x;
        a.z = before.z;
        a.vx = a.vz = 0;
        a.fall = true;
        a.ground = false;
        a.support = a.playerSupport = null;
      } else recoverDeck(a);
    }
  }
  function stepActorContacts(a, ix, iz, dt, frac, frameDt) {
    if (stepTaunt(a, dt)) ix = iz = 0;
    if (a.ground) a.jumpLoad = Math.max(0,a.jumpLoad - dt * 5);
    let grounded = a.ground;
    const oldY = a.y,
      oldX = a.x,
      oldZ = a.z;
    if(a.down>0)ix=iz=0;
    // Allow a new hit after leaving the hazard and approaching it again.
    if(a.hazardWall && a.spikeGrace<=0){
      const b=a.lastHazard;
      if(Math.abs(a.z-a.hazardWall.group.position.z)>b.depth+BODY_RADIUS+.35 ||
         Math.abs(a.x-b.x)>b.half+BODY_RADIUS+.65)a.lastHazard=a.hazardWall=null;
    }
    const n = Math.max(1, Math.hypot(ix, iz));
    ix /= n;
    iz /= n;
    a.inputX = ix;
    a.inputZ = iz;
    const input = Math.hypot(ix, iz);
    for (const k of ['diveRest', 'recover', 'stumble', 'down','slip','hazard', 'impulse','hardLaunch', 'slide', 'spikeGrace', 'jumpBuffer', 'coyote', 'wallRide', 'ball', 'boost', 'invis', 'disabled', 'underGrace', 'edgeDive', 'facePush', 'wallRelease', 'pendingRelease', 'edgePush', 'hopContact', 'diveStop', 'groundGlide', 'emoteJump']) a[k] = Math.max(0, (a[k] || 0) - dt);
    if (a.pendingRelease > 0) {
      if (iz > -Course.clutch.returnMinAim || a.y < EDGE_DEPTH || a.fall || a.usedDive) a.pendingRelease = 0;
      else if (a.jumpBase!=null && a.y>.015) {
        if (!returnBlocked(a,frac)) returnLine(a);
      }
      else if (releasedAtRear(a, outside(a))) {
        a.pendingRelease = 0;
        tryEdgeDive(a);
      }
    }
    if (a.edgeDive > 0 && a.y <= Course.clutch.underStartY) {
      if (iz <= -Course.clutch.underMinAim && inReach(a, outside(a)) && canQueueUnder(a)) tryEdgeDive(a);
      else {
        a.edgeDive = 0;
        if (a === p && coach.active) coach.tap = null;
      }
    }
    if (a.emoteJump > 0 && a.slide <= Course.timing.slide[2] - Course.slide.cancel) {
      a.emoteJump = 0;
      if (a.ground || a.coyote > 0 || (a.jumpBase != null && !a.usedDive && a.y > .10)) jumpActor(a);
      grounded = a.ground;
    }
    let diving = a.dive > 0 || a.diveAir && !grounded || a.slide > 0 || a.groundGlide > 0;
    if (a.diveAir && !grounded) a.diveAge = Math.min(1, (a.diveAge || 0) + dt);
    a.dive = Math.max(0, a.dive - dt);
    if (a.fall) {
      a.vy -= GRAVITY * dt;
      a.y += a.vy * dt;
      a.x += a.vx * dt;
      a.z += a.vz * dt;
      // Eliminated actors falling outside the deck must not drift back underneath it.
      if (a.y < 0 && outside({
        x: oldX,
        z: oldZ
      }) > 0 && outside(a) === 0) {
        a.x = oldX;
        a.z = oldZ;
        a.vx = a.vz = 0;
      }
      return;
    }
    const strike = a.attack;
    const poseLock = strike && !strike.moveReleased && !strike.superPunch &&
      strike.duration - strike.t < (strike.kind === 'punch' ? .105 : .13);
    if (!diving && a.recover <= 0 && a.impulse <= 0 && !poseLock) {
      const speed = a.stumble > 0 ? 2.1 : a.ball > 0 ? 7.2 : a.boost > 0 ? 7.6 : MOVE_SPEED,
        // Preserve the established air steering and vertical jump curve.
        // On the ground accelerate smoothly; release has a short, firm stop.
        grip = 1-.82*clamp(a.slip/Course.slide.slip,0,1),
        reversing=ix*a.vx+iz*a.vz<-.5,
        k = 1 - Math.exp(-dt * (grounded ? grip*(input < .08 ? 27 : reversing ? 31 : 23) : input < .08 ? 3.8 : reversing ? 14 : 11.5));
      a.vx += (ix * speed - a.vx) * k;
      a.vz += (iz * speed - a.vz) * k;
    } else if (diving && a.impulse <= 0) {
      const gliding = a.groundGlide > 0;
      const drag = Math.exp(-dt * (gliding ? 2.45 : a.slide > 0 ? Course.slide.drag : a.dive > 0 ? .43 : 1.04));
      a.vx *= drag;
      a.vz *= drag;
      if (input > .08) {
        const angle = Math.atan2(a.vx, a.vz),
          want = Math.atan2(ix, iz),
          d = Math.atan2(Math.sin(want - angle), Math.cos(want - angle)),
          v = Math.hypot(a.vx, a.vz),
          // Keep the launch direction stable and let the player trim the line.
          // After landing, steer again as the hands push off the ground.
          turn = gliding ? 2.2 + 5.1 * (1 - Math.min(1,a.groundGlide / GROUND_GLIDE_TIME))
            : a.slide > 0 ? Course.slide.turn : a.clutch ? 2.26 : 2.05 * Math.min(1, input * 1.7),
          ang = angle + clamp(d, -dt * turn, dt * turn);
        a.vx = Math.sin(ang) * v;
        a.vz = Math.cos(ang) * v;
      }
    } else {
      const drag = Math.exp(-dt * (a.impulse > 0 ? (a.hardLaunch>0?.85:1.7) : 5));
      a.vx *= drag;
      a.vz *= drag;
    }
    if (input > .08 && a.impulse <= 0) {
      const d = diving && Math.hypot(a.vx, a.vz) > .05 ? Math.atan2(a.vx, a.vz) : Math.atan2(ix, iz);
      a.dir += Math.atan2(Math.sin(d - a.dir), Math.cos(d - a.dir)) * (1 - Math.exp(-dt * 22));
      a.dir = Math.atan2(Math.sin(a.dir), Math.cos(a.dir));
    }
    if (a.support && walls.includes(a.support.w) && !a.support.b.broken) {
      const w = a.support.w;
      a.z += (w.group.position.z - w.prevZ) * dt / Math.max(frameDt, .0001);
      a.y += (w.group.position.y - w.prevY) * dt / Math.max(frameDt, .0001);
      if (onDeck(a) && a.y < 0) {
        a.y = 0;
        a.support = null;
      }
    }
    const colliders = playerColliders(a),
      ride = a.playerSupport;
    a.playerSupport = null;
    if (grounded && ride && colliders.includes(ride.actor) && ride.version === ride.actor.spawnVersion) {
      const b = ride.actor,
        top = b.y + playerHeight(b),
        dx = b.x - ride.x,
        dz = b.z - ride.z,
        dy = top - ride.top;
      if (Math.hypot(dx, dz) < .85 && Math.abs(dy) < .65 && Math.hypot(a.x - ride.x, a.z - ride.z) <= PLAYER_HEAD_RADIUS + .04) {
        a.x += dx;
        a.z += dz;
        a.y += dy;
      }
    }
    const startY = a.y;
    a.x += a.vx * dt;
    a.z += a.vz * dt;
    if (a.z > 13.175 || oldZ > 13.175) {
      a.rearReturn = true;
      if (!(a.diveAir || a.dive > 0 || a.groundGlide > 0)) a.rearDiveReturn = false;
    }
    if (a.rearReturn && a.usedDive && a.diveAir && a.vz < -.5) a.rearDiveReturn = true;
    // Return only after a directed dive. The lip is a vertical boundary while below it.
    if (a.rearReturn && (!a.rearDiveReturn || a.y < -.12) && a.z <= 13.175) {
      a.z = 13.181;
      if (!a.rearDiveReturn) a.vz = Math.max(0, a.vz);
    }
    // The gentler acceleration is exclusive to the active free dive.
    // Impacts, edge returns, normal jumps and long falls use ordinary gravity.
    const normalJump = a.jumpBase != null && !a.usedDive && !a.wallHopped &&
      !a.ball && !a.impulse && !a.powerLanding;
    const gravity = a.diveAir && a.dive > 0 ? a.diveGravity : normalJump ? (a.jumpBase < 0 && a.rearReturn ? 21.8 : a.vy < 0 ? 24.7 : 23.6) : GRAVITY;
    if (a.levelTime>0 && a.diveAir && a.dive>0 && !a.impulse && a.z>Course.rear) {
      a.levelTime=Math.max(0,a.levelTime-dt);
      a.vy=0;
    } else {
      a.levelTime=0;
      a.vy -= gravity * dt * (a.gestureAir && a.gestureLeft>.17 && a.vy<0 ? .35 : 1);
    }
    a.y += a.vy * dt;
    a.ground = false;
    a.support = null;
    a.playerSupport = null;
    let land = -Infinity,
      support = null;
    // Classify vertical contacts by crossing a surface, measured relative to the moving wall.
    // A side hit consumes upward momentum, so holding jump into a face cannot scale it.
    const previousFraction = frac - dt / Math.max(frameDt, .0001);
    const compact = diving || a.diveAir && !grounded || a.tucked && (a.recover > 0 || lowClearance(a));
    a.tucked = compact;
    if (compact && !diving && grounded && !a.recover && a.diveStop > 0) {
      // Begin the get-up motion only after leaving the low passage.
      a.diveStop = GLIDE_RISE_TIME;
    }
    // A ground step can enter a broken lower cell at walking speed. Check
    // the interpolated wall below, including the first frame of overlap.
    const walking = grounded && a.vy<=0 && !a.ball && !compact;
    const bodyH = compact || a.down > .16 ? .66 : a.ball > 0 ? .85 : BODY_HEIGHT;
    for (const b of colliders) playerContact(a, b, oldX, startY, oldZ, bodyH);
    if (laserContact(a, oldX, oldY, oldZ, bodyH)) {
      ejectLaser(a, oldX);
      return;
    }
    for (const w of walls) {
      const shiftZ = w.group.position.z - w.prevZ,
        shiftY = w.group.position.y - w.prevY;
      const wz = w.prevZ + shiftZ * frac,
        wy = w.prevY + shiftY * frac;
      if(Math.abs(a.z-wz)>1.05+BODY_RADIUS)continue;
      const oldWz = w.prevZ + shiftZ * previousFraction,
        oldWy = w.prevY + shiftY * previousFraction;
      for (const b of w.blocks) {
        if (b.broken) continue;
        if(b.steel && !a.spikeGrace && !a.hazard && a.lastHazard!==b){
          const gap=Math.abs(a.z-wz)-b.depth-BODY_RADIUS;
          const mid=wy+(b.bottom+b.h)/2;
          const miss=Math.hypot(Math.max(0,Math.abs(a.x-b.x)-BODY_RADIUS),Math.max(0,a.y-mid,mid-a.y-bodyH));
          if(gap>=-.08 && gap<.21 && miss<Course.cone.radius*(1-Math.max(0,gap)/.21)
            && hazardHit(a,b,0,a.z<wz?-1:1,5.25,3.8))return;
        }
        if (b.steel && sideSpike(a,w,b,wz,wy,bodyH)) return;
        if (!solidOverlap(a,b,wz)) continue;
        const top = b.h + wy,
          bottom = b.bottom + wy,
          oldTop = b.h + oldWy,
          oldBottom = b.bottom + oldWy;
        if (b.bar && barContact(a,b,bodyH,wz,oldWz,oldZ,bottom,top))return;
        if (spikeContact(a,b,top,bodyH,wz))return;
        const oldGap = oldY - oldTop,
          newGap = a.y - top;
        if (!b.bar && oldGap >= -.002 && newGap <= .0001 && newGap <= oldGap + .0001) {
          if (top > land) {
            land = top;
            support = {
              w,
              b
            };
          }
          continue;
        }
        if (a.y >= top || a.y + bodyH <= bottom) continue;
        if (walking && !b.bar && b.bottom>0 && startY+DUCK_HEIGHT<=bottom) continue;
        const xHalf = b.half + BODY_RADIUS,
          barHeight = b.bar ? Math.max(0,bottom+b.depth-(a.y+bodyH),a.y-(bottom+b.depth)) : 0,
          zHalf = b.bar ? Math.sqrt(Math.max(0,b.depth*b.depth-barHeight*barHeight))+BODY_RADIUS : b.depth + BODY_RADIUS;
        if (b.bar && Math.abs(a.z-wz)>=zHalf) continue;
        const wasInside = Math.abs(oldX - b.x) < xHalf && Math.abs(oldZ - oldWz) < zHalf;
        if (wasInside && oldY + bodyH <= oldBottom + .002 && a.y + bodyH >= bottom) {
          a.y = bottom - bodyH;
          a.vy = Math.min(0, a.vy);
          continue;
        }
        // Hit a tile face with the centre of the compact body. A corner scrape stops the dive.
        const sideEntry = Math.abs(oldX-b.x)>=xHalf-.0001 && Math.abs(oldZ-oldWz)<zHalf;
        const aligned = sideEntry ? Math.abs(a.z-wz)<b.depth-.105 : Math.abs(a.x-b.x)<b.half-.14;
        const chest = a.y+bodyH*.5;
        if (b.cracked && (a.ball > 0 || diving && aligned && chest>bottom+.065 && chest<top-.065 &&
            (sideEntry ? a.vx*(b.x-a.x)>1 : a.vz*(wz-a.z)>1))) {
          if (!party || a === p) {
            breakBlock(w, b, a);
            continue;
          } /* Party bots cannot locally remove shared walls. */
        }
        if(!a.ground && a.gestureLeft>0 && a.vy<0)a.vy=Math.max(a.vy,-3);
        const enteredZ = Math.abs(oldZ - oldWz) >= zHalf - .0001;
        const enteredX = Math.abs(oldX - b.x) >= xHalf - .0001;
        const depthX = xHalf - Math.abs(a.x - b.x),
          depthZ = zHalf - Math.abs(a.z - wz);
        if (enteredZ || !enteredX && depthZ <= depthX) {
          a.z = wz + (oldZ >= oldWz ? 1 : -1) * (zHalf + .001);
          a.vz = 0;
          if (a.z > wz && iz < -.68 && !b.bar && !b.spike) a.hopContact = Course.clutch.wallHopContact;
          if (a.z > Course.rear && a.z > wz && shiftZ > 0 && !b.bar && !b.cracked) {
            a.facePush = .064;
            a.wallRelease = .17;
          }
        } else {
          a.x = b.x + (oldX >= b.x ? 1 : -1) * (xHalf + .001);
          a.vx = 0;
        }
        const sinkingLip = a.z > 12.25 && wz + b.depth > 12.375 && shiftY < 0 && a.z >= wz;
        if (sinkingLip) a.edgePush = .18;
        // At the sinking lip, keep the vertical jump while the face still pushes horizontally.
        if (a.vy > 0 && !sinkingLip && a.z<=Course.rear && !a.clutch && a.y + bodyH < top - .12) a.vy *= Math.exp(-dt * 2.5);
        if (diving || a.diveAir) {
          if (a.attack?.kind === "slide" || a.attack?.slidePunch) a.attack = null;
          a.emoteJump=0;
          a.dive = 0;
          a.diveAir = false;
          a.tucked = false;
          a.slide = 0;
          a.groundGlide = 0;
          a.recover = .12;
          a.diveStop = .10;
          a.stumble = .10;
          diving = false;
        }
      }
    }
    if (support && !solidOverlap(a, support.b, support.w.prevZ + (support.w.group.position.z - support.w.prevZ) * frac)) {
      support = null;
      land = -Infinity;
    }
    if (a.underWall) {
      const w = a.underWall;
      const cleared = !walls.includes(w) || w.blocks.every(b => b.broken || Math.abs(a.x - b.x) >= b.half + BODY_RADIUS || a.z < w.prevZ + (w.group.position.z - w.prevZ) * frac - b.depth - BODY_RADIUS);
      // Adjoining rows in L and fork formations form one continuous ceiling.
      // Delay the upward stroke until the last overlapping tile has passed.
      const blocked = cleared && walls.some(row => row !== w && row.blocks.some(b =>
        !b.broken && b.bottom === 0 && solidOverlap(a, b,
          row.prevZ + (row.group.position.z - row.prevZ) * frac)));
      if (cleared && !blocked && a.underGrace > 0 && a.vz < 0 && a.y >= -2.15) {
        a.vy = Math.sqrt(Math.max(0, -2 * GRAVITY * a.y)) + 1.3;
        a.underWall = null;
        a.underGrace = 0;
      } else if (!a.underGrace || !a.diveAir || a.y < -2.15) {
        a.underWall = null;
        a.rearDiveReturn = false;
      }
    }

    // Only land on a head from above; no climbing vertically through other players.
    let playerSupport = null;
    for (const b of colliders) {
      const top = b.y + playerHeight(b);
      if (a.vy <= 0 && startY >= top - .055 && a.y <= top + .0001 && Math.hypot(a.x - b.x, a.z - b.z) <= PLAYER_HEAD_RADIUS && top > land) {
        land = top;
        support = null;
        playerSupport = {
          actor: b,
          x: b.x,
          z: b.z,
          top,
          version: b.spawnVersion
        };
      }
    }
    if (a.rearReturn && (!a.rearDiveReturn || a.y < -.12) && a.z <= 13.175) {
      a.z = 13.181;
      if (!a.rearDiveReturn) a.vz = Math.max(0, a.vz);
    }
    const edge = outside(a),
      onFloor = edge === 0;
    // The deck is a hard floor for every live actor already over it. Resolve
    // after all wall/player contacts, including a sinking wall carrying a rider.
    // A deep fall from OUTSIDE is not a valid re-entry or a free rescue.
    const wasOnFloor = outside({
      x: oldX,
      z: oldZ
    }) === 0;
    if (onFloor && a.y < 0 && !wasOnFloor && Math.max(oldY, startY, a.y) < EDGE_DEPTH) {
      a.x = oldX;
      a.z = oldZ;
      a.vx = a.vz = 0;
      a.fall = true;
      a.ground = false;
      a.support = a.playerSupport = null;
      a.dive = a.slide = a.groundGlide = 0;
      a.diveAir = false;
      a.tucked = false;
      return;
    }
    if (onFloor && a.y <= 0 && land <= 0) {
      a.y = 0;
      support = null;
      playerSupport = null;
      if (a.vy > 0 && a.clutch) land = -Infinity;else land = 0;
    }
    if (onFloor && land < 0) {
      land = -Infinity;
      support = null;
      playerSupport = null;
    }
    if (land > -Infinity) {
      a.y = land;
      a.jumpBase = null;
      a.vy = 0;
      a.coyote = 0;
      a.ground = true;
      a.wallHopped = false;
      a.support = support;
      a.playerSupport = playerSupport;
      if (onFloor && land >= 0) {
        if (a === p && a.rearDiveReturn) {
          if (trainingEdge() && coach.active) {
            reportEdge(coach.tap == null ? 'Terug op het veld' : 'Gelukt · duik na ' + coach.tap + ' ms');
          }
          puff(a, 7);
        }
        a.edgeDive = a.wallRelease = a.pendingRelease = 0;
        a.underWall = null;
        a.clutch = 0;
        a.rearReturn = false;
        a.rearDiveReturn = false;
      }
      if (a.powerLanding) {
        a.powerLanding = false;
        pulse(a, 'power');
        for (const k of Object.keys(ABILITIES)) if (k !== 'power') a.cd[k] = 0;
      }
      if (a.usedDive && !grounded && (a.diveAir || a.dive > 0) && Math.hypot(a.vx, a.vz) > 1.2 * (a.launchPower || 1)) {
        if (a === p) {
          diveDust(a, 5);
          a.trail = .058;
        }
        const speed = Math.hypot(a.vx, a.vz),
          lip = support && !support.b.spike && !support.b.bar &&
            [support.b.half-Math.abs(a.x-support.b.x),
             support.b.depth-Math.abs(a.z-(support.w.prevZ+(support.w.group.position.z-support.w.prevZ)*frac))]
              .some(gap=>gap>=-.06 && gap<=.095) && speed>4.5,
          landingSpeed = Math.min((lip?9.4:8.15) * (a.launchPower||1), speed * (lip?1.06:.96));
        a.groundGlide = GROUND_GLIDE_TIME + (lip?.115:0);
        a.recover = 0;
        a.diveStop = a.groundGlide + GLIDE_RISE_TIME;
        a.tucked = true;
        a.dive = 0;
        a.vx *= landingSpeed / speed;
        a.vz *= landingSpeed / speed;
        a.dir = Math.atan2(a.vx, a.vz);
      }
      a.diveAir = false;
      a.usedDive = false;
      if (a.jumpBuffer > 0 && a.recover <= 0 && a.groundGlide <= GROUND_GLIDE_TIME - DIVE_CHAIN_TIME) {
        jumpActor(a);
      } else if (a.ball > 0 && a.ball < 2.74) {
        a.vy = 8.1;
        a.ground = false;
        a.support = null;
        a.playerSupport = null;
        a.usedDive = false;
      }
    } else {
      // Only a moving wall pushing the feet beyond the rear lip
      // permits the late takeoff visible in the recordings.
      if (grounded) a.coyote = a.facePush>0 && a.z>Course.rear ? .205 : .095;
    }
    // Allow steering and diving while falling. Only enter irreversible fall beyond the real recovery envelope.
    if (a.y < -3.4 || edge > 4.5 && a.y < -.4) {
      a.fall = true;
      a.dive = 0;
      a.diveAir = false;
      a.tucked = false;
      a.support = null;
    }
  }
  function move(a, x, z, dt) {
    if (dt <= 0) return;
    if (a === p) {
      a.historyTick = (a.historyTick || 0) + dt;
      if (a.historyTick > .09) {
        a.historyTick = 0;
        (a.history || (a.history = [])).push({
          t: time,
          x: a.x,
          y: a.y,
          z: a.z,
          safe: a.ground && !a.support && !a.playerSupport && outside(a) === 0 && Math.abs(a.y) < .06
        });
        while (a.history.length > 32) a.history.shift();
      }
    }
    updateAbilities(a, dt);
    if(a.carry){
      a.holdTime-=dt;
      if(a.holdTime<=0||a.fall||a.carry.fall||!clearShot(a,a.carry))releaseGrip(a,true);
      else {x*=.66;z*=.66;}
    }
    if(a.held){
      const b=a.held;
      if(b.fall||a.fall||Math.hypot(b.x-a.x,b.z-a.z)>2.25||Math.abs(a.y-b.y)>1.3|| (a.holdTime-=dt)<=0)releaseGrip(a);
      else {x=4*(b.x+.68*Math.sin(b.dir)-a.x);z=4*(b.z+.68*Math.cos(b.dir)-a.z);}
    }
    const steps = Course.physicsSteps(dt,a.vx,a.vz),
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      stepActor(a, x, z, h, (i + 1) / steps, dt);
      if(!party && a.slide>0 && a.attack?.kind==='slide'){
        const [start,end,total]=Course.timing.slide;
        if(total-a.slide>=start && total-a.slide<=end)connect(a,a.attack);
      }
    }
    if (!party && a.ball > 0) for (const b of a === p ? bots : [p]) {
      if (b.fall || !b.g.visible || a.ballHits.has(b)) continue;
      const dx = b.x - a.x,
        dz = b.z - a.z,
        d = Math.hypot(dx, dz);
      if (d > .01 && d < 1.1 && Math.abs(a.y - b.y) < .8 && clearShot(a, b) && knock(b, dx / d, dz / d, 6, 3, .35)) a.ballHits.add(b);
    }
    poseActor(a,dt,Math.hypot(a.vx,a.vz));
  }
  function animatePeers(dt) {
    for (const a of peers.values()) {
      if (!a.target) continue;
      const q = a.target,
        k = 1 - Math.exp(-dt * (q.hardLaunch?35:15)),
        dx = q.x - a.g.position.x,
        dz = q.z - a.g.position.z;
      a.x = a.g.position.x + dx * k;
      a.z = a.g.position.z + dz * k;
      a.vy = (q.y - a.g.position.y) * 15;
      a.y = a.g.position.y + (q.y - a.g.position.y) * k;
      if (onDeck(a) && a.y < 0) a.y = 0;
      a.fall = q.fall === true;
      a.dir = q.dir;
      a.ground = typeof q.ground === "boolean" ? q.ground : q.y < .08;
      a.dive = q.dive ? .15 : 0;
      a.tucked = q.prone === true || q.dive === true;
      a.diveAir = a.tucked && !a.ground;
      const justLanded = q.glide && !a.groundGlide;
      a.diveStop = q.glide || q.prone && a.ground ? GLIDE_RISE_TIME : Math.max(0, (a.diveStop || 0) - dt);
      a.groundGlide = q.glide ? justLanded ? GROUND_GLIDE_TIME : Math.max(.001, a.groundGlide - dt) : 0;
      a.slide = q.slide ? .15 : 0;
      a.ball = q.ball ? .15 : 0;
      a.invis = q.invis ? .15 : 0;
      a.down = Math.max(0, q.down - (Date.now() - (q.hitReceived??q.received)) / 1000);
      a.downSpan=q.downSpan||Course.punchDownTime;
      a.gestureKind = q.gestureKind;
      a.gestureAir = !a.ground;
      a.gestureLeft = q.gestureKind && !a.down && !a.fall ?
        Math.max(0, q.gestureLeft - (Date.now() - q.received) / 1000) : 0;
      if (a.gestureLeft > 0 && !a.gestureAir) {
        a.x = q.x;
        a.z = q.z;
      }
      a.disabled=Math.max(0,(q.disabledLeft||0)-(Date.now()-q.received)/1000);
      if (a.disabled>0)cancelEmotes(a,a.disabled);
      if (a.down > 0) a.attack = null;
      a.stumble = a.down;
      a.shield = Math.max(0, a.shield - dt);
      if (a.attack) {
        a.attack.t -= dt;
        if (a.attack.t <= 0) a.attack = null;
      }
      poseActor(a, dt, a.gestureLeft > 0 ? 0 : Math.min(10, Math.hypot(dx, dz) * k / Math.max(dt, .001)));
    }
  }
  function finish(win) {
    if(!$('settingsPanel').hidden)closeSettings();
    if(!$('loadout').hidden)$('closeLoadout').click();
    $("score").textContent = bots.filter(b => b.y < -5).length + "/" + bots.length;
    ended = true;
    running = false;
    $('play').textContent = 'OPNIEUW';
    $('menu').hidden = false;
    $('menu').querySelector('p').classList.add('result');
    $('menu').querySelector('p').textContent = (win ? 'Gewonnen · ' : 'Afgevallen · ') + Math.floor(time) + ' seconden';
    $('msg').textContent = '';
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let camX = p.x,
    camZ = p.z, camY=0,
    go = 0,
    last = performance.now(),
    failed = false,
    renderRatio = Math.min(devicePixelRatio, 2),
    fpsMean = 60,
    qualityAge = 0;
  // Batch the animated limbs of all other players in one draw. Keep the original
  // transforms for animation, head contacts and exact clearance from the floor.
  const crowd = new T.InstancedMesh(new T.SphereGeometry(1, 16, 11), new T.MeshStandardMaterial({
    roughness: .79
  }), 40 * 40);
  crowd.instanceMatrix.setUsage(T.DynamicDrawUsage);
  crowd.setColorAt(0, new T.Color(0xffffff));
  crowd.instanceColor.setUsage(T.DynamicDrawUsage);
  crowd.frustumCulled = false;
  crowd.count = 0;
  crowd.material.stencilWrite = true;
  crowd.material.stencilZPass = T.ZeroStencilOp;
  s.add(crowd);
  // One extra batched draw, using the live pose matrices. GreaterDepth only
  // fills hidden fragments. Clear the stencil once per covered pixel so
  // overlapping limbs don't build up opacity.
  const behindWall = new T.InstancedMesh(crowd.geometry, new T.MeshBasicMaterial({
    color: 0xe7fbff, transparent: true, opacity: .73, depthWrite: false,
    depthFunc: T.GreaterDepth, stencilWrite: true, stencilRef: 1,
    stencilFunc: T.EqualStencilFunc, stencilZPass: T.ZeroStencilOp
  }), 1);
  behindWall.instanceMatrix = crowd.instanceMatrix;
  behindWall.frustumCulled = false;
  behindWall.visible = false;
  behindWall.renderOrder = 1;
  s.add(behindWall);
  function drawCrowd() {
    let n = 0;
    function add(a) {
      if (!a.g.visible || a.invis > 0) return;
      if (a.ballMesh.visible) {
        a.ballMesh.layers.set(1);
        a.ballMesh.updateWorldMatrix(true, false);
        crowd.setMatrixAt(n, a.ballMesh.matrixWorld);
        crowd.setColorAt(n++, a.ballMesh.material.color);
        return;
      }
      if (!a.body.visible) return;
      a.body.updateWorldMatrix(true, true);
      for (const piece of a.floorMeshes) {
        piece.layers.set(1);
        if (!piece.visible) continue;
        crowd.setMatrixAt(n, piece.matrixWorld);
        crowd.setColorAt(n++, piece.material.color);
      }
    }
    if (!party || partyHost) for (const a of bots) add(a);
    for (const a of peers.values()) add(a);
    behindWall.count = n;
    behindWall.visible = n > 0 && walls.length > 0;
    crowd.count = n;
    crowd.visible = n > 0;
    if (n) {
      crowd.instanceMatrix.needsUpdate = true;
      crowd.instanceColor.needsUpdate = true;
    }
  }
  // Flattened contact shadows follow each grounded wall segment, including broken gaps.
  const wallShadows = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
    map: contactMap,
    transparent: true,
    opacity: .91,
    depthWrite: false
  }), 200);
  wallShadows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  wallShadows.frustumCulled = false;
  wallShadows.count = 0;
  s.add(wallShadows);
  const shadeTile = new T.Object3D();
  shadeTile.rotation.x = -Math.PI * .5;
  function shadeWalls() {
    let n = 0;
    for (const w of walls) {
      const z = w.group.position.z;
      if (Math.abs(z) > 12.91) continue;
      for (const b of w.blocks) {
        if (b.broken || b.bottom > .5) continue;
        const depth = Math.min(13.04 - Math.abs(z), b.depth + .81);
        shadeTile.scale.set(b.half * 2.85, depth * 2, 1);
        shadeTile.position.set(b.x, .055, z);
        shadeTile.updateMatrix();
        wallShadows.setMatrixAt(n++, shadeTile.matrix);
      }
    }
    wallShadows.count = n;
    wallShadows.visible = n > 0;
    wallShadows.instanceMatrix.needsUpdate = true;
  }
  // Dim only the blocks that actually cross the line from camera to player.
  const ghostMaterials = new Map();
  function followVisibility() {
    const dx = c.position.x - p.x,
      dy = c.position.y - p.y - .72,
      dz = c.position.z - p.z;
    for (const w of walls) for (const b of w.blocks) {
      const m = b.mesh;
      if (!m.visible) continue;
      const z = w.group.position.z - p.z;
      let lo = 0.012,
        hi = .99;
      function slab(v, d, half) {
        if (Math.abs(d) < 1e-6) return Math.abs(v) <= half;
        const near = (v - half) / d,
          far = (v + half) / d;
        lo = Math.max(lo, Math.min(near, far));
        hi = Math.min(hi, Math.max(near, far));
        return hi >= lo;
      }
      const cover = slab(z, dz, b.depth + .19) && slab(b.x - p.x, dx, b.half + .21) && slab(m.position.y + w.group.position.y - p.y - .72, dy, (b.h - b.bottom) / 2 + .24);
      if (cover) {
        if (!ghostMaterials.has(b.material)) {
          const ghost = b.material.clone();
          ghost.transparent = true;
          ghost.opacity = .16;
          ghost.depthWrite = false;
          ghost.stencilWrite = false;
          ghostMaterials.set(b.material, ghost);
        }
        m.material = ghostMaterials.get(b.material);
      } else m.material = b.material;
      if (b.steel) {
        const g=m.userData.hardware;
        g.visible=!cover;
        for(const side of b.flanks) g.userData[side.sign].visible=exposed(w,side);
      }
    }
  }
  function camera(dt) {
    const k = 1 - Math.exp(-dt * 18);
    camY += (clamp(p.y,-2,5.5)*.84-camY)*(1-Math.exp(-dt*13));
    camX += (clamp(p.x, -9.6, 9.6) - camX) * k;
    camZ += (clamp(p.z, -16, Course.rear+5.9) - camZ) * k;
    const portrait = c.aspect < 1.15,
      wide = c.aspect > 1.8;
    const fov = portrait ? 62 : 47;
    if (c.fov !== fov) {
      c.fov = fov;
      c.updateProjectionMatrix();
    }
    const dist = portrait ? 15.7 : 12.45,
      flat = dist * Math.cos(cameraPitch);
    c.position.set(camX + Math.sin(cameraYaw) * flat, dist * Math.sin(cameraPitch) + 1.4 + camY, camZ + Math.cos(cameraYaw) * flat);
    const focusY = .86 + camY;
    c.lookAt(camX - Math.sin(cameraYaw) * .85, focusY, camZ - Math.cos(cameraYaw) * .85);
  }
  r.domElement.addEventListener('pointerdown', e => {
    if (!running || !$('settingsPanel').hidden || !$('loadout').hidden || cameraDrag) return;
    cameraDrag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY
    };
    r.domElement.setPointerCapture(e.pointerId);
  });
  r.domElement.addEventListener('pointermove', e => {
    if (cameraDrag?.id !== e.pointerId) return;
    cameraYaw -= (e.clientX - cameraDrag.x) * .006 * cameraSensitivity;
    cameraPitch = clamp(cameraPitch + (e.clientY - cameraDrag.y) * .004 * cameraSensitivity, .34, 1.05);
    cameraDrag.x = e.clientX;
    cameraDrag.y = e.clientY;
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) r.domElement.addEventListener(ev, e => {
    if (cameraDrag?.id === e.pointerId) cameraDrag = null;
  });
  $('cameraReset').onclick = () => {
    cameraYaw = 0;
    cameraPitch = .62;
  };
  const nameProjection = new T.Vector3();
  // The narrow partitions run lengthwise. Steer for the next gate, not
  // a different gap in every tile of the same partition. The cache lasts
  // one simulation frame and can be shared by the whole crowd.
  function lanesAt(w,cache) {
    if(cache.has(w)) return cache.get(w);
    const open=[], weak=[];
    for(let i=0;i<Course.lanes;i++){
      const x=Course.laneCenter(i);
      const q=w.blocks.find(b=>!b.broken && Math.abs(b.x-x)<b.half+BODY_RADIUS &&
        b.bottom<(b.bar?BODY_HEIGHT:DUCK_HEIGHT));
      if(!q)open.push(x);
      else if(q.cracked && q.bottom===0)weak.push(x);
    }
    const route={open,weak};
    cache.set(w,route);
    return route;
  }
  function steerBot(b,index,cache) {
    const w=walls.find(w=>w.group.position.z<b.z+.82 && w.group.position.z>b.z-11 &&
      !(Course.courses[w.course]?.maze && w.blocks.length<=4));
    let target=b.homeX??2,goal=b.homeZ??3;
    if(w){
      const {open,weak}=lanesAt(w,cache);
      const choices=open.length?open:weak, ahead=b.z-w.group.position.z;
      if(choices.length){
        target=choices.reduce((a,x)=>Math.abs(a-b.x)<Math.abs(x-b.x)?a:x);
        const dx=target-b.x;
        const canDive=!party && b.ground && !b.down && !b.recover && !b.groundGlide &&
          !b.stumble && !b.attack && !tunnel(b);
        const divider=canDive && Math.abs(dx)>1 && walls.some(row=>
          Course.courses[row.course]?.maze && row.blocks.length<=4 &&
          Math.abs(row.group.position.z-b.z)<1.02 &&
          row.blocks.some(q=>!q.broken && q.cracked && !q.bottom &&
            (q.x-b.x)*dx>0 && Math.abs(q.x-b.x)<1.43));
        if(canDive && (divider || !open.length && Math.abs(dx)<.27 && ahead>0 && ahead<1.6)){
          b.inputX=divider?Math.sign(dx):0;
          b.inputZ=divider?0:-1;
          jumpActor(b);
          if(!b.ground && !b.usedDive)jumpActor(b);
        }
        // Keep the bot on its line in an opened one-tile tunnel.
        if(ahead<1.8 && Math.abs(dx)<.32)goal=b.z;
      } else {
        if(ahead>0 && ahead<3.2+index%3*.25 && b.ground)jumpActor(b);
        if(ahead<1.6 && !b.ground && !b.usedDive && b.vy<.8)jumpActor(b);
      }
    }
    return [clamp((target-b.x)*2.5,-1,1),clamp((goal-b.z)*.5,-1,1)];
  }
  function tick(now, dt) {
    $('leaveRound').hidden = !running;
    $('copyParty').hidden = !running || !party || publicParty;
    $('back').hidden = running;
    const scoreMode = mode === 'practice' ? 'Respawns' : 'Uitgeschakeld';
    if($('scoreLabel').textContent!==scoreMode)$('scoreLabel').textContent=scoreMode;
    $('abilityStatus').hidden = !running;
    $('msg').hidden = !running;
    const prompt=p.down>0?'':p.ground?'spring':p.usedDive?'':'duik';
    $('jump').disabled=p.down>0;
    if($('jump').dataset.action!==prompt)$('jump').dataset.action=prompt;
    const maze=mode==='practice' && Course.courses[drill]?.maze;
    $('guide').hidden = !running || clock > 0 || !maze || time > 4;
    $('botSettings').style.visibility = $('guide').hidden ? 'visible' : 'hidden';
    if (!$('guide').hidden) $('guide').textContent =
      'Duik door de barsten. Ook de tussenwanden kunnen breken.';
    $('hud').hidden = !running;
    $('botSettings').hidden = !running || clock > 0;
    for (const id of ['stick', 'jump', 'abilities', 'moreAbilities', 'cameraReset', 'liveSettings']) $(id).hidden = !running || clock > 0;
    if (running && !ended) {
      if (clock > 0) {
        clock = clamp((countdownEnd-now)/1000,0,3);
        if (clock > 0) $('msg').textContent = Math.ceil(clock);else {
          go = .65;
          $('msg').textContent = 'GO!';
        }
      } else {
        const oldTime=time;
        if(party)syncRoomClock(now);
        time = party ? roomClock.read(now) : time + dt;
        // A sleeping phone or a large clock correction must never create a huge
        // swept collider from a wall that was already elsewhere.
        const snap=!!party && Math.abs(time-oldTime-dt)>.12;
        syncWaves(time + (!party && nearRimDrill() ? 4.90 : 0),snap);
        animatePeers(dt);
        if (go > 0) {
          go -= dt;
          if (go <= 0) $('msg').textContent = '';
        }
        move(p, ...readInput(), dt);
        if (trainingEdge()) $("guide").textContent = edgeGuide();
        const lanesThisFrame=new Map();
        if (!party || partyHost) for (const [i, b] of bots.entries()) {
          if (b.fall) {
            if (mode === 'practice' && b.y < -5) resetSafe(b, b.homeX, b.homeZ);else if (b.y > -5) move(b, 0, 0, dt);
            b.g.visible = b.y > -5;
            continue;
          }
          const [botX,botZ]=steerBot(b,i,lanesThisFrame);
          if (time > 4 && i % 3 === 0) {
            const humans = party ? [{
              id: sock.id,
              a: p
            }, ...[...peers.entries()].filter(([id, a]) => !String(id).startsWith('bot:') && a.target).map(([id, a]) => ({
              id,
              a
            }))] : [{
              id: null,
              a: p
            }];
            const target = humans.filter(q => q.a.y > -1.42 && punchInfo(b, q.a) && clearShot(b, q.a)).sort((u, v) => Math.hypot(u.a.x - b.x, u.a.z - b.z) - Math.hypot(v.a.x - b.x, v.a.z - b.z))[0];
            if (target) {
              b.botTarget = target.id;
              performAbility(b, 'punch');
            }
          }
          move(b,botX,botZ,dt);
          b.g.visible = !b.fall || b.y > -5;
        }
        stepPeels(dt);
        const eliminated = party && !partyHost ? [...peers.entries()].filter(([id, b]) => String(id).startsWith('bot:') && b.target?.y < -5).length : bots.filter(b => b.y < -5).length;
        $('score').textContent = mode === 'practice' ? String(deaths) + '×' : !botCount ? 'Solo' : eliminated + '/' + botCount;
        $('timer').textContent = `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(Math.floor(time % 60)).padStart(2, '0')}:${String(Math.floor(time * 100) % 100).padStart(2, '0')}`;
        if (p.y < -5) {
          if (mode === 'practice') respawn();else finish(false);
        } else if (mode === 'classic' && botCount > 0 && eliminated === botCount) finish(true);
        if (mode === 'practice') $('score').textContent = party ? (publicParty ? 'Open' : party) + ' · ' + botCount + ' bots · ' + deaths + '×' : deaths + '×';
        if (party && now - sent > 50) {
          sent = now;
          sendPose();
          if (partyHost) sock.emit('bd:botPoses', {rows:bots.map(b => ({
            x: b.x,
            y: b.y,
            z: b.z,
            dir: b.dir,
            ground: b.ground,
            hazard: b.hazard,
            fall: b.fall,
            dive: b.diveAir && !b.ground,
            prone: b.diveAir || b.tucked,
            glide: b.groundGlide > 0,
            slide: b.slide > 0,
            ball: b.ball > 0,
            attack: b.attack?.kind || null
          }))});
        }
        if (abilityNotice > 0) {
          abilityNotice -= dt;
          if (abilityNotice <= 0) $("abilityStatus").textContent = "";
        }
        paintButtons();
      }
    }
    paintTaunt();
    if (!running || clock > 0) animatePeers(dt);
    animateFragments(dt);
    animateFX(dt);
    camera(dt);
    if (running) {
      followVisibility();
      shadeWalls();
      drawCrowd();
      r.render(s, c);
    } else {
      preview.g.rotation.y = Math.sin(now * .0008) * .16;
      lobbyCamera.aspect = c.aspect;
      lobbyCamera.updateProjectionMatrix();
      const portrait = c.aspect < 1.1;
      const dist = portrait ? 6.55 : 4.65;
      const focusX = portrait ? 0 : c.aspect * .65;
      lobbyCamera.position.set(focusX, portrait ? .62 : 1.23, dist);
      lobbyCamera.lookAt(focusX, portrait ? -.22 : .82, 0);
      preview.body.position.y = .014 * Math.sin(now * .004);
      preview.arms[0].rotation.z = -.24;
      preview.arms[1].rotation.z = .24;
      r.render(lobbyScene, lobbyCamera);
    }
    const label = $("playerName");
    if (running && label) {
      const v = nameProjection.set(p.x, p.y + 1.9, p.z).project(c);
      label.hidden = p.badge > 0 || p.fall || v.z > 1 || v.z < -1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1;
      label.style.left = (v.x * .5 + .5) * 100 + "%";
      label.style.top = (-v.y * .5 + .5) * 100 + "%";
    } else if (label) label.hidden = true;
  }

  const tauntButton = $('bdGesture');
  const tauntNames = ['Zwaaien', 'Juichen', 'Dansen'];
  let nextTaunt = 0;

  function tauntBlocked(a) {
    return a.held || a.carry || a.fall || a.attack || a.down > 0 || a.stumble > 0 || a.impulse > 0 ||
      a.dive > 0 || a.diveAir || a.slide > 0 || a.groundGlide > 0 || a.tucked ||
      a.ball > 0 || a.disabled > 0 || a.slip > 0 || a.edgeDive > 0 || a.underWall ||
      a.pendingRelease > 0 || a.emoteJump > 0 || a.clutch > 0;
  }
  function stopWalking(a) {
    // Leave the keys and joystick alone. The next step reads any held input.
    a.inputX = a.inputZ = a.vx = a.vz = 0;
  }
  function stepTaunt(a, dt) {
    if (a !== p) return false;
    a.gestureCd = Math.max(0, a.gestureCd - dt);
    if (a.ground) a.gestureAirUsed = false;
    if (!(a.gestureLeft > 0)) return false;
    if (tauntBlocked(a) || a.gestureAir === a.ground) {
      a.gestureLeft = 0;
      return false;
    }
    a.gestureLeft = Math.max(0, a.gestureLeft - dt);
    stopWalking(a);
    return true;
  }
  function tauntVisible() {
    return running && clock <= 0 && !ended && $('menu').hidden &&
      $('loadout').hidden && $('settingsPanel').hidden;
  }
  function canStartTaunt() {
    return p.gestureCd <= 0 && !tauntBlocked(p) &&
      (p.ground || (!p.gestureAirUsed && p.y >= 0));
  }
  function toggleTaunt() {
    if (!tauntVisible()) return;
    // A second press is a cancel, even on the first frame of the cooldown.
    if (p.gestureLeft > 0) {
      p.gestureLeft = 0;
    } else {
      if (!canStartTaunt()) return;
      p.gestureAir = !p.ground;
      p.gestureAirUsed = p.gestureAir;
      if(p.gestureAir && p.vy<0)p.vy*=.48;
      p.gestureKind = 1 + nextTaunt;
      nextTaunt = (nextTaunt + 1) % tauntNames.length;
      p.gestureLeft = p.gestureAir ? .27 : 1.35;
      p.gestureCd = p.gestureAir ? 1.15 : 1.8;
      p.jumpBuffer = 0;
      stopWalking(p);
    }
    paintTaunt();
    paintButtons();
    if (party && sock?.connected) sendPose();
  }
  function paintTaunt() {
    const b = tauntButton;
    b.hidden = !tauntVisible();
    if (b.hidden) return;
    const active = p.gestureLeft > 0;
    b.disabled = !active && !canStartTaunt();
    const label = active ? 'Stop' : p.gestureCd > 0 ?
      (Math.ceil(p.gestureCd * 10) / 10).toFixed(1) + ' s' : p.ground ? 'Taunt' : 'Rem';
    const key = bindingLabel('taunt');
    if (b.textContent !== label || b.dataset.key !== key) {
      b.textContent = label;
      b.dataset.key = key;
      b.title = (active ? 'Taunt stoppen' : tauntNames[nextTaunt]) + ' · ' + key;
      b.setAttribute('aria-label', active ? 'Taunt stoppen' : p.ground ? 'Taunt starten' : 'Afremmen');
      b.setAttribute('aria-pressed', String(active));
    }
  }
  function poseTaunt(a) {
    if(a.carry||a.held){
      const b=a.carry||a.held;
      a.g.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
      for(let i=0;i<2;i++){a.arms[i].rotation.x=-1.35;a.arms[i].rotation.z=(i?1:-1)*.52;}
      return;
    }
    if (!(a.gestureLeft > 0) || a.down > 0 || a.fall || a.attack || !a.arms?.[1]) return;
    const t = Math.max(0, (a.gestureAir ? .27 : 1.35) - a.gestureLeft);
    const k = Math.min(1, t * (a.gestureAir ? 18 : 8), a.gestureLeft * (a.gestureAir ? 14 : 6));
    const blend = k * k * (3 - 2 * k);
    const wave = a.gestureKind === 1;
    const dance = a.gestureKind === 3;
    const beat = Math.sin(t * (dance ? 11 : 15));
    for (let i = 0; i < 2; i++) {
      const r = a.arms[i].rotation, side = i ? 1 : -1;
      const lift = wave ? (i ? 2.45 + .40 * beat : .28) :
        dance ? 1.51 + side * .76 * beat : 2.46 + .25 * beat;
      r.z += (side * lift - r.z) * blend;
      r.x += ((dance ? .42 * side * Math.cos(11*t) : -.16) - r.x) * blend;
    }
    if (a.head) a.head.rotation.x += ((wave ? -.10 : .13 * beat) - a.head.rotation.x) * blend;
    if (a.body && dance) a.body.rotation.y += (.38 * beat - a.body.rotation.y) * blend;
  }
  // The thumb controlling the joystick may still be down. Accept a second
  // pointer, but don't toggle twice on its subsequent synthetic click.
  tauntButton.onpointerdown = e => {
    if (e.button !== 0) return;
    e.preventDefault();
    toggleTaunt();
  };
  tauntButton.onclick = e => {
    if (e.detail === 0 && !e.pointerType) toggleTaunt();
  };

  function loop(now) {
    requestAnimationFrame(loop);
    const raw = (now - last) / 1000,
      dt = clamp(raw, 0, .10);
    last = now;
    if (running && raw > 0 && raw < .3) {
      fpsMean += (Math.min(120, 1 / raw) - fpsMean) * .035;
      qualityAge += raw;
      if (qualityAge > 2.5) {
        qualityAge = 0;
        const max = Math.min(devicePixelRatio, 2),
          min = Math.min(max, .8),
          want = fpsMean < 31 ? Math.max(min, renderRatio - .15) : fpsMean > 54 ? Math.min(max, renderRatio + .1) : renderRatio;
        if (Math.abs(want - renderRatio) > .03) {
          renderRatio = want;
          r.setPixelRatio(renderRatio);
        }
      }
    }
    if (failed && !running) return;
    try {
      tick(now, dt);
      failed = false;
    } catch (err) {
      running = false;
      failed = true;
      console.error('Block Dash frame:', err);
      $('menu').hidden = false;
      $('msg').textContent = '';
      $('status').textContent = 'Spel onderbroken: ' + (err?.message || err) + '. Probeer opnieuw.';
    }
  }
  p.g.position.set(0, 0, 5);
  bot.g.position.set(2, 0, 3);
  requestAnimationFrame(loop);
  onresize = () => {
    c.aspect = innerWidth / innerHeight;
    c.updateProjectionMatrix();
    r.setSize(innerWidth, innerHeight);
  };
})();
