(async () => {
  'use strict';

  const canvas = document.getElementById('game'),
    status = document.getElementById('status'),
    stats = document.getElementById('stats');
  const P = LibertyPhysics,
    net = window.LibertyOnline;
  const remotes = () => net?.players() || [],
    remoteCars = () => net?.cars() || [];
  try {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance'
    });
    if (!gl) throw Error('WebGL 2 is niet beschikbaar. Gebruik Chrome of Edge met hardwareversnelling.');
    const vs = `#version 300 es
precision highp float;layout(location=0) in vec3 aPos;layout(location=1) in vec2 aUV;layout(location=2) in float aTex;uniform mat4 uVP,uModel;out vec2 vUV;out vec3 vWorld;flat out int vTex;void main(){vec4 w=uModel*vec4(aPos,1.);vWorld=w.xyz;vUV=aUV;vTex=int(aTex);gl_Position=uVP*w;}`;
    const fs = `#version 300 es
precision highp float;in vec2 vUV;in vec3 vWorld;flat in int vTex;uniform sampler2D uAtlas;uniform vec3 uEye,uPaint;
uniform bool uTraffic;
out vec4 outColor;void main(){vec3 c;if(vTex>=0){int i=vTex%256;vec2 origin=vec2(float(i%16),float(i/16))*128.;c=texture(uAtlas,(origin+vec2(4.5)+fract(vUV)*119.)/2048.).rgb;}else if(vTex==-1)c=uPaint;else if(vTex==-2)c=vec3(.10,.18,.23);else if(vTex==-3)c=vec3(.05,.055,.06);else if(vTex==-4)c=vec3(.72,.74,.72);else if(vTex==-5)c=vec3(.94,.80,.49);else if(vTex==-7)c=vec3(.73,.49,.33);else if(vTex==-8)c=vec3(.16,.18,.23);else if(vTex==-9)c=vec3(.74,.055,.04);else if(vTex==-10)c=vec3(1.,.80,.24);else c=vec3(.12,.29,.39);vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));float l=.72+.28*abs(dot(n,normalize(vec3(.4,.85,.3))));c*=l;float distanceToEye=distance(vWorld,uEye);
if(uTraffic && distanceToEye>106.){
  float fade=smoothstep(106.,136.,distanceToEye);
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  if(noise<fade) discard;
}
float fog=smoothstep(180.,390.,distanceToEye);outColor=vec4(mix(c,vec3(.62,.75,.83),fog),vTex==-2?.40:1.);}`;
    function shader(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      return s;
    }
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vs));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const U = Object.fromEntries(['uVP', 'uModel', 'uEye', 'uAtlas', 'uPaint', 'uTraffic'].map(k => [k, gl.getUniformLocation(program, k)]));
    gl.uniform1i(U.uAtlas, 0);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.clearColor(.62, .75, .83, 1);
    const identity = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const I = identity();
    function mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
      return o;
    }
    function norm(a) {
      let d = Math.hypot(...a) || 1;
      return a.map(x => x / d);
    }
    function cross(a, b) {
      return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    }
    function dot(a, b) {
      return a.reduce((s, x, i) => s + x * b[i], 0);
    }
    function view(e, t) {
      const z = norm(e.map((x, i) => x - t[i])),
        x = norm(cross([0, 1, 0], z)),
        y = cross(z, x);
      return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
    }
    function persp(aspect,fov) {
      let f = 1 / Math.tan(fov*Math.PI/360),
        n = .25,
        F = 450;
      return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]);
    }
    function model(x, y, z, a, p = 0) {
      const s = Math.sin(a),
        c = Math.cos(a),
        q = Math.sin(p),
        r = Math.cos(p);
      return new Float32Array([c, 0, -s, 0, s * q, r, c * q, 0, s * r, -q, c * r, 0, x, y, z, 1]);
    }
    function gpu(data) {
      const vao = gl.createVertexArray(),
        b = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      for (const [i, n, off] of [[0, 3, 0], [1, 2, 12], [2, 1, 20]]) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 24, off);
      }
      gl.bindVertexArray(null);
      return {
        vao,
        b,
        n: data.length / 6
      };
    }
    function meshBox(out, x, y, z, w, h, d, id) {
      const v = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(a => [x + a[0] * w / 2, y + a[1] * h / 2, z + a[2] * d / 2]);
      for (const i of [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 1, 5, 6, 1, 6, 2, 0, 3, 7, 0, 7, 4]) out.push(...v[i], 0, 0, id);
    }
    // Beveled sedan shell, slanted glazing, separate tires, rims and lighting.
    function tri(out, a, b, c, id) {
      for (const v of [a, b, c]) out.push(...v, 0, 0, id);
    }
    function quad(out, a, b, c, d, id) {
      tri(out, a, b, c, id);
      tri(out, a, c, d, id);
    }
    function rings(out, sections, id) {
      const vs = sections.map(([z, w, lo, hi]) => [[-w * .82, lo, z], [w * .82, lo, z], [w, (lo + hi) * .5, z], [w * .9, hi, z], [-w * .9, hi, z], [-w, (lo + hi) * .5, z]]);
      for (let j = 1; j < vs.length; j++) for (let i = 0; i < 6; i++) quad(out, vs[j - 1][i], vs[j - 1][(i + 1) % 6], vs[j][(i + 1) % 6], vs[j][i], id);
      for (const row of [vs[0], vs.at(-1)]) for (let i = 1; i < 5; i++) tri(out, row[0], row[i], row[i + 1], id);
    }
    function cylinderX(out, x, y, z, r, w, id) {
      for (let i = 0; i < 20; i++) {
        const a = i * Math.PI / 10,
          b = (i + 1) * Math.PI / 10,
          A = [y + Math.cos(a) * r, z + Math.sin(a) * r],
          B = [y + Math.cos(b) * r, z + Math.sin(b) * r];
        quad(out, [x - w / 2, ...A], [x + w / 2, ...A], [x + w / 2, ...B], [x - w / 2, ...B], id);
        for (const q of [-1, 1]) tri(out, [x + q * w / 2, y, z], [x + q * w / 2, ...A], [x + q * w / 2, ...B], id);
      }
    }
    const carData = [];
    rings(carData, [[-2, .72, .36, .78], [-1.78, .87, .29, .91], [-.9, .9, .29, .96], [.8, .9, .29, .96], [1.68, .87, .31, .89], [2, .75, .39, .68]], -1);
    const cab = [[-.99, .74, .91, 1.05], [-.57, .67, 1.03, 1.48], [.55, .65, 1.03, 1.47], [1.04, .74, .91, 1.04]];
    const glassData = [];
    rings(glassData, cab, -2);
    rings(carData, [[-.6, .65, 1.46, 1.52], [.55, .64, 1.45, 1.51]], -1);
    for (const side of [-1, 1]) {
      meshBox(carData, side * .73, 1.13, -.06, .08, .42, .09, -1);
      meshBox(carData, side * .97, 1.02, .68, .22, .12, .19, -1);
      meshBox(carData, side * .89, .84, -.32, .035, .065, .22, -4);
      meshBox(carData, side * .89, .84, .48, .035, .065, .22, -4);
      meshBox(carData, side * .56, .72, 1.99, .37, .15, .06, -5);
      meshBox(carData, side * .56, .72, -1.99, .35, .15, .06, -9);
    }
    meshBox(carData, 0, .49, 1.99, 1.5, .15, .12, -4);
    meshBox(carData, 0, .49, -1.99, 1.5, .15, .12, -4);
    meshBox(carData, 0, .66, 2.025, .6, .18, .025, -3);
    meshBox(carData, 0, .56, -2.06, .42, .13, .025, -4);
    const tireData = [];
    for (const side of [-1, 1]) for (const z of [-1.23, 1.23]) {
      cylinderX(tireData, side * .86, .37, z, .37, .25, -3);
      cylinderX(tireData, side * 1, .37, z, .235, .025, -4);
      cylinderX(tireData, side * 1.018, .37, z, .11, .015, -8);
    }
    const car = gpu(new Float32Array(carData)),
      playerShell = gpu(new Float32Array(carData)),
      remoteShell = gpu(new Float32Array(carData)),
      tires = gpu(new Float32Array(tireData)),
      glass = gpu(new Float32Array(glassData));
    const driverData = [];
    rings(driverData, [[-.12, .15, .86, 1.18], [.10, .16, .86, 1.18]], -1);
    rings(driverData, [[-.10, .10, 1.18, 1.39], [.09, .11, 1.18, 1.39]], -7);
    meshBox(driverData, 0, .96, .20, .29, .12, .25, -7);
    const driverMesh = gpu(new Float32Array(driverData));
    function deformDamage(d, shell = playerShell) {
      const a = new Float32Array(carData);
      for (let i = 0; i < a.length; i += 6) {
        let x = a[i],
          y = a[i + 1],
          z = a[i + 2];
        const front = Math.max(0, (z - .65) / 1.4),
          back = Math.max(0, (-z - .65) / 1.4),
          side = Math.max(0, (Math.abs(x) - .35) / .66),
          wave = .67 + .33 * Math.sin(x * 11 + z * 4 + y * 7);
        a[i + 2] = z - front * d.front * .42 * wave + back * d.back * .42 * wave;
        a[i] = x - Math.sign(x) * side * (x < 0 ? d.left : d.right) * .24 * wave;
        a[i + 1] = y + (front * d.front + back * d.back) * .10 * Math.sin(x * 8 + z * 5);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, shell.b);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, a);
    }
    const humanBody = [];
    rings(humanBody, [[-.15, .22, .78, 1.31], [.12, .24, .8, 1.36]], -1);
    meshBox(humanBody, 0, .78, 0, .39, .22, .25, -8);
    meshBox(humanBody,0,1.34,0,.18,.16,.17,-7);
    meshBox(humanBody,0,.82,0,.405,.055,.27,-3);
    const headData = [];
    rings(headData, [[-.11, .12, 1.39, 1.64], [.1, .135, 1.38, 1.66]], -7);
    rings(headData,[[-.128,.13,1.51,1.66],[-.045,.14,1.55,1.70],[.11,.133,1.625,1.675]],-3);
    for (const side of [-1,1]) {
      meshBox(headData,side*.13,1.505,-.014,.045,.081,.047,-7);
      meshBox(headData,side*.058,1.535,.103,.027,.02,.014,-3);
    }
    const bodyMesh = gpu(new Float32Array(humanBody)),
      headMesh = gpu(new Float32Array(headData));
    const limbData = [];
    meshBox(limbData, 0, -.32, 0, .135, .64, .145, -8);
    meshBox(limbData, 0, -.665, .04, .16, .11, .26, -3);
    const legMesh = gpu(new Float32Array(limbData));
    const thigh=[],shin=[];
    meshBox(thigh,0,-.165,0,.15,.34,.16,-8);
    meshBox(shin,0,-.165,0,.14,.34,.15,-8);
    meshBox(shin,0,-.33,.045,.16,.1,.26,-3);
    const thighMesh=gpu(new Float32Array(thigh)), shinMesh=gpu(new Float32Array(shin));
    const armData = [];
    meshBox(armData, 0, -.17, 0, .125, .34, .13, -1);
    meshBox(armData, 0, -.38, 0, .115, .14, .12, -7);
    const armMesh = gpu(new Float32Array(armData));
    const propData = [];
    meshBox(propData, 0, -.52, .055, .10, .26, .12, -8);
    meshBox(propData, 0, -.43, .10, .08, .105, .17, -3);
    const propMesh = gpu(new Float32Array(propData));
    const fxData = [];
    meshBox(fxData, 0, 0, .5, .035, .035, 1, -10);
    const fxMesh = gpu(new Float32Array(fxData));
    const lampData = [],
      fenceData = [],
      glassPanelData = [],
      shedData = [],
      chunkData = [],
      crackData = [];
    meshBox(lampData, 0, .12, 0, .38, .24, .38, -4);
    meshBox(lampData, 0, 2.1, 0, .13, 4.2, .13, -4);
    meshBox(lampData, 0, 4.1, .42, .13, .13, .85, -4);
    meshBox(lampData, 0, 4.02, .85, .39, .17, .48, -5);
    for (const x of [-1, 1]) meshBox(fenceData, x, .65, 0, .10, 1.3, .12, -4);
    for (const y of [.23, 1.12]) meshBox(fenceData, 0, y, 0, 2.1, .08, .08, -4);
    for (let x = -.85; x <= .9; x += .19) meshBox(fenceData, x, .65, 0, .035, 1.12, .035, -4);
    for (const x of [-.9, .9]) meshBox(glassPanelData, x, 1, 0, .09, 2, .12, -4);
    meshBox(glassPanelData, 0, 1.95, 0, 1.9, .09, .13, -4);
    meshBox(glassPanelData, 0, 1, 0, 1.7, 1.75, .045, -2);
    meshBox(shedData, 0, .95, 0, 1.9, 1.9, 1.75, -1);
    meshBox(shedData, 0, 1.99, 0, 2.08, .18, 1.98, -4);
    meshBox(shedData, 0, .92, .89, .73, 1.55, .045, -3);
    meshBox(shedData, .6, 1.29, .89, .42, .45, .05, -2);
    meshBox(chunkData, 0, 0, 0, 1, 1, 1, -1);
    // irregular impact scar and radiating fissures, slightly in front of the original facade
    for (let j = 0; j < 9; j++) {
      const a = j * Math.PI * 2 / 9,
        b = (j + 1) * Math.PI * 2 / 9,
        r = .21 + j % 3 * .06;
      crackData.push(0, 0, 0, 0, 0, -1, Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, -1, Math.cos(b) * (.23 + (j + 1) % 3 * .06), Math.sin(b) * (.23 + (j + 1) % 3 * .06), 0, 0, 0, -1);
      const u = [Math.cos(a) * r, Math.sin(a) * r],
        v = [Math.cos(a + .13) * .46, Math.sin(a + .13) * .46],
        w = [Math.cos(a - .10) * (.62 + j % 3 * .10), Math.sin(a - .10) * (.62 + j % 3 * .10)];
      for (const [q, e] of [[u, v], [v, w]]) {
        const dx = e[0] - q[0],
          dy = e[1] - q[1],
          l = Math.hypot(dx, dy) || 1,
          ox = -dy / l * .012,
          oy = dx / l * .012;
        crackData.push(q[0] + ox, q[1] + oy, 0, 0, 0, -1, q[0] - ox, q[1] - oy, 0, 0, 0, -1, e[0], e[1], 0, 0, 0, -1);
      }
    }
    const bin=[], bollard=[];
    meshBox(bin,0,.45,0,.6,.81,.56,-1);
    meshBox(bin,0,.9,0,.69,.1,.63,-8);
    meshBox(bin,0,.7,.284,.34,.12,.02,-3);
    meshBox(bollard,0,.41,0,.15,.82,.15,-8);
    meshBox(bollard,0,.71,0,.16,.12,.16,-10);
    meshBox(bollard,0,.04,0,.28,.08,.28,-4);
    let fallen=[];
    const destructMeshes = {
      bin:gpu(new Float32Array(bin)),bollard:gpu(new Float32Array(bollard)),
      lamp: gpu(new Float32Array(lampData)),
      fence: gpu(new Float32Array(fenceData)),
      glass: gpu(new Float32Array(glassPanelData)),
      shed: gpu(new Float32Array(shedData)),
      chunk: gpu(new Float32Array(chunkData)),
      scar: gpu(new Float32Array(crackData))
    };
    const streetProps = new Map(),
      visitedProps = new Set(),
      scars = new Map();
    let debris = [],
      destructTimer = 0,
      brokenCount = 0;
    function hideTriangle(tile, t) {
      if (t < 0 || t >= tile.flags.length) return;
      tile.flags[t]=0;
      const i = t * 18,
        d = tile.data.subarray(i, i + 18),
        v = new Float32Array(d);
      for (let j = 1; j < 3; j++) v.set(v.subarray(0, 6), j * 6);
      gl.bindBuffer(gl.ARRAY_BUFFER, tile.b);
      gl.bufferSubData(gl.ARRAY_BUFFER, i * 4, v);
    }
    function rnd(n) {
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    }
    function seedProps() {
      // deterministic positions on verified sidewalks; never on road or bridges
      const gx = Math.floor(p.x / 7),
        gz = Math.floor(p.z / 7);
      let budget = 70;
      for (let ring = 0; ring <= 14 && budget > 0; ring++) for (let dx = -ring; dx <= ring && budget > 0; dx++) for (let dz = -ring; dz <= ring && budget > 0; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
        const ix = gx + dx,
          iz = gz + dz,
          key = ix + ',' + iz;
        if (visitedProps.has(key)) continue;
        const seed = ix * 92821 + iz * 68917,
          x = ix * 7 + 1 + rnd(seed) * 5,
          z = iz * 7 + 1 + rnd(seed + 1) * 5;
        if (!ready(x, z)) continue;
        visitedProps.add(key);
        budget--;
        const tiles = active(x, z),
          h = P.floor(tiles, x, z, p.y, 2.5, 4);
        if (h === null || P.sidewalk(tiles, x, z, h) === null) continue;
        let a = null;
        for (let k = 0; k < 8; k++) {
          const q = k * Math.PI / 4;
          if ([1.5, 2.8, 4].some(d => P.road(tiles, x + Math.sin(q) * d, z + Math.cos(q) * d, h, .7, .7) !== null)) {
            a = q;
            break;
          }
        }
        if (a === null) continue;
        const kinds = ['lamp','fence','glass','shed','bin','bollard','fence','lamp'];
        const kind=kinds[Math.floor(rnd(seed+2)*kinds.length)];
        const [w,d]=({lamp:[.2,.2],fence:[1.05,.1],glass:[.94,.09],shed:[1.05,.99],bin:[.32,.3],bollard:[.12,.12]})[kind];
        const facing = a;
        let ok = true;
        for (const u of [-w, 0, w]) for (const v of [-d, 0, d]) {
          const xx = x + Math.cos(facing) * u + Math.sin(facing) * v,
            zz = z - Math.sin(facing) * u + Math.cos(facing) * v;
          if (P.sidewalk(tiles, xx, zz, h) === null || P.wall(tiles, xx, zz, h, .22)) {
            ok = false;
            break;
          }
        }
        if (!ok || [...streetProps.values()].some(o => Math.abs(o.y - h) < 2 && Math.hypot(o.x - x, o.z - z) < 3.2)) continue;
        if (Math.hypot(x-p.x,z-p.z)<22 || [playerCar, ...traffic, ...remoteCars(), ...peds, ...remotes()].some(c => Math.abs(c.y - h) < 2 && Math.hypot(c.x - x, c.z - z) < 3.5)) {
          continue;
        }
        streetProps.set(key, {
          key,
          x,
          y: h,
          z,
          a: facing,
          kind,
          w,
          d,
          broken: false,
          hp: kind === 'shed' ? 2 : 1
        });
      }
    }
    function propContains(o, x, z, r = 0) {
      const dx = x - o.x,
        dz = z - o.z,
        s = Math.sin(o.a),
        c = Math.cos(o.a);
      return Math.abs(dx * c - dz * s) < o.w + r && Math.abs(dx * s + dz * c) < o.d + r;
    }
    function propHit(car) {
      for (const o of streetProps.values()) {
        if (o.broken || Math.abs(o.y - car.y) > 1.5 || Math.hypot(o.x - car.x, o.z - car.z) > 4.4) continue;
        for (const l of [-1.5, 0, 1.5]) if (propContains(o, car.x + Math.sin(car.a) * l, car.z + Math.cos(car.a) * l, .88)) return o;
      }
      return null;
    }
    function fragments(o, power, a, kind = o.kind) {
      const color = kind === 'glass' ? [.36, .66, .76] : kind === 'lamp' || kind === 'fence' ? [.53, .55, .57] : [.46, .39, .32];
      for (let j = 0; j < (kind === 'glass' ? 18 : 12); j++) {
        const n = (Math.random() - .5) * 2;
        debris.push({
          x: o.x + (Math.random() - .5) * .8,
          y: o.y + .35 + Math.random() * (kind === 'lamp' ? 2.8 : 1.2),
          z: o.z + (Math.random() - .5) * .8,
          vx: Math.sin(a) * power * .35 + n * 3,
          vz: Math.cos(a) * power * .35 + (Math.random() - .5) * 5,
          vy: 1 + Math.random() * 4,
          a: Math.random() * 6,
          pitch: Math.random() * 3,
          size: kind === 'glass' ? .07 + Math.random() * .13 : .10 + Math.random() * .23,
          color,
          ttl: 3 + Math.random() * 2,
          kind
        });
      }

      if (debris.length > 220) debris.splice(0, debris.length - 220);
    }
    function removeFaces(key,first,count) {
      let ids=destroyedPanels.get(key);
      if (!ids) destroyedPanels.set(key,ids=new Set());
      const tile=loaded.get(key);
      for (let i=first;i<first+count;i++) {
        if (ids.has(i)) continue;
        ids.add(i);
        if (tile) hideTriangle(tile,i);
      }
    }
    function knockDown(o,impact,a) {
      fragments(o,impact,a);
      if (['lamp','fence','bollard','bin'].includes(o.kind)) {
        fallen.push({x:o.x,y:o.y,z:o.z,kind:o.kind,a,age:0,
          speed:Math.min(3.2,impact*.16),scale:o.height?o.height/4.2:1});
      }
      brokenCount++;
    }
    function damageProp(o,impact,a) {
      const threshold={shed:9,fence:3.5,lamp:3,glass:2.5,bin:2,bollard:2.5};
      if (impact<threshold[o.kind]) return false;
      o.hp-=impact>=16?2:1;
      if (o.hp>0) {
        fragments(o,impact,a);
        return false;
      }
      o.broken=true;
      knockDown(o,impact,a);
      return true;
    }
    function damageMap(hit,impact,a) {
      if (!hit || impact<3) return false;
      const fixture=streetFixture(hit);
      if (fixture) {
        const [x,y,z,height,,ranges]=fixture;
        for (const [key,first,count] of ranges) removeFaces(key,first,count);
        knockDown({x,y,z,height,a,kind:'lamp'},impact,a);
        return true;
      }
      if (hit.kind==='fence' && impact>=3.5) {
        const faces=P.fenceOpening(active(hit.x,hit.z),hit);
        if (faces.length) {
          for (const [key,t] of faces) removeFaces(key,t,1);
          knockDown({...hit,y:hit.lo},impact,a);
          return true;
        }
      }
      if (hit.kind==='glass') {
        const ids=P.panelTriangles(hit);
        if (ids.length) {
          for (const t of ids) removeFaces(hit.tile.key,t,1);
          knockDown(hit,impact,a);
          return true;
        }
      }

      const key = hit.tile.key + ':' + Math.round(hit.x * 2) + ':' + Math.round(hit.y * 2) + ':' + Math.round(hit.z * 2);
      if (!scars.has(key) && impact >= 7) {
        const side = Math.sin(a) * hit.nx + Math.cos(a) * hit.nz > 0 ? -1 : 1,
          nx = hit.nx * side,
          nz = hit.nz * side;
        scars.set(key, {
          x: hit.x + nx * .035,
          y: hit.y,
          z: hit.z + nz * .035,
          a: Math.atan2(nx, nz),
          scale: Math.min(2.2, .8 + impact * .06)
        });
        fragments({
          ...hit,
          kind: 'wall'
        }, impact, a);
        if (scars.size > 500) scars.delete(scars.keys().next().value);
      }
      return false;
    }
    function updateDestruction(dt) {
      for (const o of fallen) {
        o.age+=dt;
        o.x+=Math.sin(o.a)*o.speed*dt;
        o.z+=Math.cos(o.a)*o.speed*dt;
        o.speed*=Math.exp(-dt*4);
      }
      fallen=fallen.filter(o=>o.age<6);
      destructTimer -= dt;
      if (destructTimer <= 0) {
        destructTimer = .30;
        seedProps();
      }
      for (const b of debris) {
        b.ttl -= dt;
        const old = b.y;
        b.vy -= 12 * dt;
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        b.y += b.vy * dt;
        b.pitch += dt * 3;
        const h = P.landing(active(b.x, b.z), b.x, b.z, old, b.y);
        if (h !== null && b.vy < 0) {
          b.y = h + b.size * .5;
          b.vy *= -.22;
          b.vx *= .65;
          b.vz *= .65;
          if (Math.abs(b.vy) < .7) {
            b.vy = 0;
            b.pitch = 1.5;
          }
        }
      }
      debris = debris.filter(b => b.ttl > 0 && b.y > -17);
    }
    function drawDestruction() {
      for (const o of fallen) {
        const angle=Math.min(Math.PI*.5,o.age*2+o.age*o.age*3.5);
        const sink=Math.max(0,o.age-5);
        const mat=model(o.x,o.y+.1-sink,o.z,o.a,angle);
        for (let j=4;j<=6;j++) mat[j]*=o.scale;
        draw(destructMeshes[o.kind],mat,[.22,.42,.36]);
      }
      for (const o of streetProps.values()) {
        if (o.broken || Math.hypot(o.x - p.x, o.z - p.z) > 100) continue;
        if (o.kind === 'glass') {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
        }
        draw(destructMeshes[o.kind], model(o.x, o.y, o.z, o.a), o.kind === 'bin' ? [.12,.42,.33] : o.kind === 'shed' ? [.48, .46, .39] : [.6, .64, .65]);
        if (o.kind === 'glass') {
          gl.depthMask(true);
          gl.disable(gl.BLEND);
        }
      }
      for (const o of scars.values()) {
        if (Math.hypot(o.x - p.x, o.z - p.z) > 100) continue;
        const mat = model(o.x, o.y, o.z, o.a);
        for (let i = 0; i < 12; i++) if (i % 4 !== 3) mat[i] *= o.scale;
        draw(destructMeshes.scar, mat, [.095, .075, .065]);
      }
      for (const b of debris) {
        const mat = model(b.x, b.y, b.z, b.a, b.pitch);
        for (let i = 0; i < 12; i++) if (i % 4 !== 3) mat[i] *= i >= 4 && i < 8 && b.length ? b.length : b.size;
        draw(destructMeshes.chunk, mat, b.color);
      }
    }
    function draw(g, m, paint) {
      gl.uniform3fv(U.uPaint, paint);
      gl.uniformMatrix4fv(U.uModel, false, m);
      gl.bindVertexArray(g.vao);
      gl.drawArrays(gl.TRIANGLES, 0, g.n);
    }
    function drawCar(c, player = false, shell = null) {
      const mat = model(c.x, (c.visualY ?? c.y) + .02, c.z, c.a, c.pitch || 0);
      const paint = c.paint || [.68, .10, .08];
      draw(shell || (player ? playerShell : car), mat, paint);
      draw(tires, mat, paint);
      if (player ? inCar : c.occupied !== false) draw(driverMesh, mul(mat, model(-.32, 0, .18, 0)), c.driverPaint || [.20, .36, .61]);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      draw(glass, mat, paint);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    function drawPerson(c, time) {
      let base = model(c.x, c.y + .015, c.z, c.a);
      if (c.stun > 0) base = mul(base, model(0, .23, 0, 0, Math.PI * .48));
      const jumping=c.jumping || c.grounded===false;
      const duck=c.duck||0;
      const stride=c.stride??(time*8+(c.phase||0));
      const walk=c.walking ? Math.sin(stride)*(.51-duck*.3) : 0;
      const paint=c.paint||[.16,.37,.55];
      const torso=mul(base,model(0,-duck*.5,0,0,.1*duck));
      draw(bodyMesh,torso,paint);
      draw(headMesh,torso,paint);
      for (const side of [-1,1]) {
        if (duck>.01 || jumping) {
          const legAngle=jumping ? -.65+side*.4 : -duck*1.25+side*walk;
          const hip=mul(base,model(side*.12,.72-duck*.5,0,0,legAngle));
          const knee=mul(hip,model(0,-.335,0,0,jumping?1.32:duck*2.48));
          draw(thighMesh,hip,paint);
          draw(shinMesh,knee,paint);
        } else draw(legMesh,mul(base,model(side*.12,.72,0,0,side*walk)),paint);
        const reaching=side===-1 && (c.swing>0 || c.armed);
        const armAngle=reaching ? (c.armed ? -1.53-(c.pitch||0) : -1.38) : jumping?-.55:-side*walk*.75;
        const arm=mul(torso,model(side*.27,1.25,0,0,armAngle));
        draw(armMesh,arm,paint);
        if (side===-1 && c.armed) draw(propMesh,arm,paint);
      }
    }

    const seaData = [];
    meshBox(seaData, 0, -12.1, -600, 5000, .2, 5000, -6);
    const sea = gpu(new Float32Array(seaData));
    const m = await fetch('liberty-manifest.json?v=restore1').then(r => {
      if (!r.ok) throw Error('Kaartbestanden ontbreken');
      return r.json();
    });
    const streets = await fetch('liberty-streets.json?v=city2').then(r=>{
      if (!r.ok) throw Error('Verkeersgegevens ontbreken. Upload liberty-streets.json.');
      return r.json();
    });
    if (streets.triangles!==m.triangles) throw Error('Verkeersgegevens passen niet bij deze stadskaart.');
    const packs = new Map();
    async function asset(name) {
      const f = m.files[name];
      if (!f) throw Error('Kaartbestand ontbreekt: ' + name);
      const url = 'liberty-map-' + f.part + '.bin?v=restore1';
      let bytes;
      if (packs.has(url)) {
        const whole = await packs.get(url);
        bytes = whole.slice(f.offset, f.offset + f.length);
      } else {
        const r = await fetch(url, {
          headers: {
            Range: `bytes=${f.offset}-${f.offset + f.length - 1}`
          }
        });
        if (!r.ok) throw Error('Kaartpakket ontbreekt: ' + url);
        if (r.status === 206) {
          bytes = await r.arrayBuffer();
        } else {
          const whole = r.arrayBuffer();
          packs.set(url, whole);
          try {
            bytes = (await whole).slice(f.offset, f.offset + f.length);
          } catch (e) {
            packs.delete(url);
            throw e;
          }
        }
      }
      if (bytes.byteLength !== f.length) throw Error('Onvolledig kaartbestand: ' + name);
      if (f.gzip) {
        bytes = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      }
      if (bytes.byteLength !== f.size) throw Error('Beschadigd kaartbestand: ' + name);
      return bytes;
    }
    await asset('atlas0.jpg');
    const atlases = await Promise.all(Array.from({
      length: m.atlases
    }, (_, i) => new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        resolve(t);
      };
      im.onerror = () => reject(Error('Texture ' + i + ' ontbreekt'));
      asset('atlas' + i + '.jpg').then(b => {
        const u = URL.createObjectURL(new Blob([b], {
          type: 'image/jpeg'
        }));
        im.addEventListener('load', () => URL.revokeObjectURL(u), {
          once: true
        });
        im.addEventListener('error', () => URL.revokeObjectURL(u), {
          once: true
        });
        im.src = u;
      }).catch(reject);
    })));
    const destroyedPanels = new Map();
    const loaded = new Map(),
      pending = new Map();
    let loading = 0,
      epoch = 0;
    function load(k) {
      if (loaded.has(k)) return Promise.resolve();
      if (pending.has(k)) return pending.get(k);
      const gen = epoch;
      loading++;
      const q = asset(k + '.bin').then(b => {
        if (gen !== epoch) return;
        const d = new Float32Array(b);
        if (d.length !== m.tiles[k].n * 18) throw Error('Kaartdeel beschadigd: ' + k);
        const p = P.index(d),
          g = gpu(d);
        const tile = {
          ...p,
          ...g,
          key: k,
          groups: m.tiles[k].groups
        };
        loaded.set(k, tile);
        areas.clear();
        for (const id of destroyedPanels.get(k) || []) hideTriangle(tile, id);
      }).catch(e => {
        status.textContent = e.message;
        throw e;
      }).finally(() => {
        pending.delete(k);
        loading--;
      });
      pending.set(k, q);
      return q;
    }
    const tileBounds = Object.keys(m.tiles).filter(k=>k!=='global').map(key=>{
      const [i,j] = key.split('_').map(Number);
      return {key,x:(i+.5)*m.size,z:(j+.5)*m.size};
    });
    function near(x,z,r) {
      const out = ['global'];
      for (const tile of tileBounds) {
        const dx = Math.max(0, Math.abs(tile.x-x)-m.size/2);
        const dz = Math.max(0, Math.abs(tile.z-z)-m.size/2);
        if (dx*dx+dz*dz<=r*r) out.push(tile.key);
      }
      return out;
    }
    // A tile can extend 63.3 m beyond the grid line. Reuse 16 m cell
    // queries across pedestrians, vehicles and camera probes in the same area.
    const areas = new Map();
    function area(x,z) {
      const i=Math.floor(x/16), j=Math.floor(z/16), id=i*10000+j;
      if (areas.has(id)) return areas.get(id);
      const keys=near(i*16+8,j*16+8,90);
      const tiles=keys.map(k=>loaded.get(k)).filter(Boolean);
      const a={tiles,ready:tiles.length===keys.length};
      areas.set(id,a);
      return a;
    }
    function active(x,z) { return area(x,z).tiles; }
    function ready(x,z) { return area(x,z).ready; }
    function prefetch(x,z) {
      const ahead = Math.sign(speed||1)*Math.min(150,45+Math.abs(speed)*4);
      const fx = x+Math.sin(p.a)*ahead, fz = z+Math.cos(p.a)*ahead;
      const queue = new Set([...near(x,z,155),...near(fx,fz,205),...near(x,z,292)]);
      for (const key of queue) {
        if (loading>=4) break;
        if (!loaded.has(key) && !pending.has(key)) load(key).catch(()=>{});
      }
      const keep = new Set(near(x,z,442));
      for (const [k,t] of loaded) {
        if (keep.has(k)) continue;
        gl.deleteBuffer(t.b);
        gl.deleteVertexArray(t.vao);
        loaded.delete(k);
        areas.clear();
      }
    }
    function streamingSpeed(target) {
      if (!target && !speed) return 0;
      const direction=Math.sign(speed||target);
      const stoppingDistance=4+speed*speed/36;
      const sx=Math.sin(p.a)*direction,sz=Math.cos(p.a)*direction;
      for (let d=2;d<=stoppingDistance+2;d+=2) {
        if (ready(p.x+sx*d,p.z+sz*d)) continue;
        status.textContent='Weg voor je laden…';
        return Math.sign(target)*Math.min(Math.abs(target),Math.sqrt(36*Math.max(0,d-4)));
      }
      return target;
    }

    const spawns = [{
      x: -350,
      z: -494,
      y: 8.24,
      a: Math.PI / 2
    }, {
      x: 150,
      z: -342,
      y: 7.49,
      a: Math.PI / 2
    }];
    let p = {
        ...spawns[0]
      },
      lastSafe = {
        ...p
      },
      speed = 0,
      fallV = 0,
      airborne = false,
      which = 0,
      paused = true,
      inCar = true,
      playerCar = p,
      walker = null,
      peds = [],
      traffic = [],
      effects = [],
      clock = 0,
      fpsDisplay = 0,
      actionWait = 0,
      spawnTimer = 0,
      damage = {
        front: 0,
        back: 0,
        left: 0,
        right: 0
      },
      hitCount = 0;
    const paintOptions = [[.16, .35, .57], [.54, .20, .16], [.27, .44, .28], [.64, .63, .54], [.18, .18, .22], [.72, .47, .12]];
    const playerPaint = [.68, .10, .08];
    function clearDamage() {
      damage = {
        front: 0,
        back: 0,
        left: 0,
        right: 0
      };
      deformDamage(damage);
    }
    function dent(power, side) {
      if (power < 2.8) return;
      damage[side] = Math.min(1, damage[side] + Math.min(.5, power * .024));
      hitCount++;
      deformDamage(damage);
    }
    // Each point was checked on this map for road width or walkable pavement.
    const sector = 64;
    function indexPoints(points) {
      const byCell = new Map();
      for (const point of points) {
        const key = Math.floor(point[0]/sector) + ',' + Math.floor(point[2]/sector);
        if (!byCell.has(key)) byCell.set(key,[]);
        byCell.get(key).push(point);
      }
      return byCell;
    }
    const carPoints = indexPoints(streets.cars);
    const pedestrianPoints = indexPoints(streets.people);
    const fixtureRanges = new Map();
    for (const fixture of streets.fixtures) {
      for (const [key,first,count] of fixture[5]) {
        if (!fixtureRanges.has(key)) fixtureRanges.set(key,[]);
        fixtureRanges.get(key).push({first,end:first+count,fixture});
      }
    }
    function streetFixture(hit) {
      if (![110,376,473].includes(hit.material)) return null;
      const ranges = fixtureRanges.get(hit.tile.key) || [];
      return ranges.find(r => hit.t >= r.first && hit.t < r.end)?.fixture;
    }

    function populate(cars, initial) {
      const group = cars ? traffic : peds;
      const limit = cars ? 22 : 34;
      if (group.length >= limit) return;
      const points = cars ? carPoints : pedestrianPoints;
      const candidates = [];
      const direction = speed < -1 ? -1 : 1;
      const sx = direction*Math.sin(p.a), sz = direction*Math.cos(p.a);
      const cx = Math.floor(p.x/sector), cz = Math.floor(p.z/sector);
      for (let i=cx-3;i<=cx+3;i++) for (let j=cz-3;j<=cz+3;j++) {
        const entries = points.get(i+','+j);
        if (!entries) continue;
        for (const point of entries) {
          const [x,y,z] = point;
          const dx = x-p.x, dz = z-p.z, dist = Math.hypot(dx,dz);
          if (dist > 186 || dist < (initial ? 23 : 148) || Math.abs(y-p.y)>7+dist*.09) continue;
          const ahead = (dx*sx+dz*sz)/dist;
          // Give each starting driver a clear stretch of road.
          if (initial && cars && dist<58 && ahead>0 && Math.abs(dx*sz-dz*sx)<2.9) continue;
          if (!ready(x,z)) continue;
          const score = Math.random()*100 + ahead*(initial?18:47)
            - (initial?dist*.36:0) - Math.abs(y-p.y)*2;
          candidates.push({point,score});
        }
      }
      candidates.sort((a,b)=>b.score-a.score);
      const vehicles = [playerCar,...traffic,...remoteCars()];
      const walkers = [...peds,...remotes().filter(v=>!v.inCar)];
      let left = initial ? limit : 4;
      for (const {point} of candidates) {
        const [x,y,z,heading] = point;
        const a = heading*Math.PI/(cars ? 12 : 8);
        const actor = {x,y,z,a};
        if (overlapsSpawn(actor,vehicles,cars?10:3) || overlapsSpawn(actor,walkers,cars?3:2.6)) continue;
        if (cars ? propHit(actor) : propAt(x,y,z,.32,1.66)) continue;
        const tiles = active(x,z);
        const h = cars ? P.vehiclePose(tiles,x,z,y,a) : P.sidewalk(tiles,x,z,y);
        if (h === null || Math.abs(h-y)>.45) continue;
        const paint = () => paintOptions[Math.floor(Math.random()*paintOptions.length)];
        Object.assign(actor,{
          y:h,paint:paint(),driverPaint:paint(),occupied:true,phase:Math.random()*6,
          walking:true,stun:0,swing:0,speed:cars?5+Math.random()*5:1.1+Math.random()*.7,
          turn:0,renderedAt:null
        });
        group.push(actor);
        (cars ? vehicles : walkers).push(actor);
        if (group.length === limit || --left === 0) break;
      }
    }
    function populateArea() {
      peds = [];
      traffic = [];
      seedProps();
      populate(true,true);
      populate(false,true);
      spawnTimer = .25;
    }
    // A fresh actor, including a network player who just teleported, must be
    // drawn before it can stop the player. Don't arm it while already overlapping.
    function recordDraw(actor, carMode) {
      const warped = actor.drawX !== undefined && Math.hypot(actor.drawX-actor.x,actor.drawZ-actor.z)>12;
      actor.drawX=actor.x;
      actor.drawZ=actor.z;
      if (actor.renderedAt == null || warped) {
        actor.renderedAt = clock;
        actor.solid = false;
      }
      if (!actor.solid && clock-actor.renderedAt >= .65) {
        const gap = carMode ? 5 : 3.2;
        actor.solid = Math.hypot(actor.x-p.x,actor.z-p.z)>gap;
      }
    }
    function solidCars() {
      return [...traffic,...remoteCars()].filter(c=>c.solid);
    }
    function overlapsSpawn(o,others,margin) {
      return others.some(c=>Math.abs(c.y-o.y)<2 && Math.hypot(c.x-o.x,c.z-o.z)<margin);
    }
    const propHeight={lamp:4.2,glass:2,fence:1.3,shed:2.08,bin:.97,bollard:.86};
    function propAt(x,y,z,r,height) {
      for (const o of streetProps.values()) {
        if (o.broken || y >= o.y+propHeight[o.kind] || y+height<=o.y) continue;
        if (propContains(o,x,z,r)) return true;
      }
      return false;
    }
    function walkBlocked(x,y,z,h) {
      if (P.bodyBlocked(active(x,z),x,z,y,h) || propAt(x,y,z,.25,h)) return true;
      for (const c of [playerCar,...solidCars()]) {
        if (y<c.y+1.5 && y+h>c.y+.14 && P.carContains(c,x,z,.25)) return true;
      }
      return remotes().some(v=>!v.inCar && v.solid && Math.abs(v.y-y)<1.35 && Math.hypot(v.x-x,v.z-z)<.48);
    }
    function footSurface(x,z,y,up,down) {
      let result=P.floor(active(x,z),x,z,y,up,down);
      for (const o of streetProps.values()) {
        if (o.broken || !propContains(o,x,z,.245)) continue;
        const top=o.y+propHeight[o.kind];
        if (top<=y+up && top>=y-down && (result===null || result<top)) result=top;
      }
      return result;
    }
    function walkStep(dx,dz,height) {
      const x=p.x+dx,z=p.z+dz;
      if (!ready(x,z)) return false;
      const ground=p.grounded ? footSurface(x,z,p.y,.39,.48) : null;
      const y=ground??p.y;
      if (walkBlocked(x,y,z,height)) return false;
      p.x=x; p.z=z; p.y=y;
      if (ground===null) p.grounded=false;
      return true;
    }
    function walk(dt,gas,back,left,right) {
      const aim=aiming();
      const crouch=crouchToggle || keys.has('ControlLeft') || keys.has('ControlRight');
      const wantsCrouch=crouch && p.grounded && jumpBuffer<=0;
      const blockedStand=p.crouched && walkBlocked(p.x,p.y,p.z,1.66);
      const duck=wantsCrouch || blockedStand;
      if (p.crouched!==duck) {
        p.crouched=duck;
        syncUI();
      }
      p.duck+=(Number(duck)-p.duck)*(1-Math.exp(-dt*17));
      const height=duck?1.13:1.66;
      if (jumpBuffer>0 && p.grounded && !duck && p.stun<=0) {
        crouchToggle=false;
        p.vy=6.05;
        p.grounded=false;
        jumpBuffer=0;
      }
      jumpBuffer=Math.max(0,jumpBuffer-dt);
      const side=Number(left)-Number(right);
      const lateral=aim ? side : 0;
      if (!aim) p.a+=side*dt*2.4;
      look(0,(Number(keys.has('KeyK'))-Number(keys.has('KeyI')))*dt*480,false);
      const forward=Number(gas)-Number(back);
      const sprint=keys.has('ShiftLeft') || keys.has('ShiftRight');
      const pace=p.stun>0?0:duck?1.55:aim?2.45:sprint?5.4:3.1;
      const dist=pace*dt/Math.max(1,Math.hypot(forward,lateral));
      const dx=(Math.sin(p.a)*forward+Math.cos(p.a)*lateral)*dist;
      const dz=(Math.cos(p.a)*forward-Math.sin(p.a)*lateral)*dist;
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.14));
      const oldX=p.x,oldZ=p.z;
      for (let i=0;i<n && (dx||dz);i++) {
        if (walkStep(dx/n,dz/n,height)) continue;
        if (dx) walkStep(dx/n,0,height);
        if (dz) walkStep(0,dz/n,height);
      }
      if (!p.grounded) {
        const tiles=active(p.x,p.z);
        const nextY=p.y+p.vy*dt-7.5*dt*dt;
        p.vy-=15*dt;
        if (nextY>p.y) {
          const head=p.y+height;
          const clearance=P.trace(tiles,[p.x,head-.01,p.z],[0,1,0],nextY-p.y+.02);
          if (clearance < nextY-p.y+.02 || walkBlocked(p.x,nextY,p.z,height)) p.vy=0;
          else p.y=nextY;
        } else {
          const floor=footSurface(p.x,p.z,p.y,.025,p.y-nextY+.025);
          p.y=floor??nextY;
          if (floor!==null) {
            p.vy=0;
            p.grounded=true;
          }
        }
        if (p.y < -16) { recover(); return; }
      }
      const moved=Math.hypot(p.x-oldX,p.z-oldZ);
      p.walking=p.grounded && moved>.0001;
      p.stride+=moved*3.1;
      p.pitch=aimPitch;
      p.armed=aim || (p.armed && p.swing>0);
      if (keys.has('KeyF')) act(false);
      if (keys.has('KeyG')) act(true);
    }

    function cameraFrame(dt) {
      const rear=keys.has('KeyM') && !aiming() ? -1 : 1;
      const sin=Math.sin(p.a)*rear,cos=Math.cos(p.a)*rear;
      const tiles=active(p.x,p.z);
      aimZoom+=(Number(aiming())-aimZoom)*(1-Math.exp(-dt*16));
      if (!inCar) {
        const rise=aimPitch, back=3.65-1.6*aimZoom;
        const axis=[sin*Math.cos(rise),Math.sin(rise),cos*Math.cos(rise)];
        const offset=Math.min(.56+.12*aimZoom,.25+canvas.clientWidth/canvas.clientHeight*.46);
        const center=[p.x,p.y+1.56-.53*p.duck,p.z];
        const move=[-cos*offset-axis[0]*back,.23*(1-aimZoom)-axis[1]*back,sin*offset-axis[2]*back];
        const distance=Math.hypot(...move), path=norm(move);
        const stop=P.trace(tiles,center,path,distance+.15);
        const use=Math.max(.08,Math.min(distance,stop-.15));
        eye=center.map((v,i)=>v+path[i]*use);
        return {eye,axis,fov:60-16*aimZoom,hideSelf:use<.74};
      }
      let desired=[p.x-sin*8,p.y+4.4,p.z-cos*8];
      const center=[p.x,p.y+1.5,p.z];
      const path=norm(desired.map((v,i)=>v-center[i]));
      const stop=P.trace(tiles,center,path,8.85);
      if (stop<8.85) desired=center.map((v,i)=>v+path[i]*Math.max(.35,stop-.32));
      if (!lastView || stop<8.85 || Math.hypot(eye[0]-desired[0],eye[2]-desired[2])>30 || P.wall(tiles,eye[0],eye[2],eye[1]-.7,.32)) eye=desired;
      else eye=eye.map((v,i)=>v+(desired[i]-v)*(1-Math.exp(-dt*9)));
      const axis=norm([p.x+sin*4-eye[0],p.y+1.1-eye[1],p.z+cos*4-eye[2]]);
      return {eye,axis,fov:60,hideSelf:false};
    }
    const keys = new Set();
    const ui = id => document.getElementById(id);
    const accepted = new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space',
      'KeyW','KeyA','KeyS','KeyD','KeyR','KeyM','KeyE','KeyF','KeyG','KeyC',
      'KeyI','KeyK','ControlLeft','ControlRight','ShiftLeft','ShiftRight','Escape']);
    let aimHeld=false, aimToggle=false, crouchToggle=false, aimPitch=-.055;
    let lookPointer=null, jumpBuffer=0, aimZoom=0, lastView=null;
    const aiming = () => !inCar && (aimHeld || aimToggle);
    function updateReadout() {
      const percent=Math.round(Object.values(damage).reduce((a,b)=>a+b,0)*25);
      const mode=inCar ? Math.round(Math.abs(speed)*3.6)+' km/u' : p.crouched?'Gehurkt':'Te voet';
      const fps=fpsDisplay && canvas.clientWidth>670 ? ' · '+fpsDisplay+' FPS' : '';
      stats.textContent=mode+' · schade '+percent+'% · '+brokenCount+' gesloopt · '+traffic.length+' auto’s · '+peds.length+' NPC’s'+fps;
    }
    function syncUI() {
      updateReadout();
      document.body.classList.toggle('walking',!inCar);
      ui('enter').textContent=inCar?'Uitstappen':'Instappen';
      ui('footActions').hidden=inCar;
      ui('crosshair').hidden=inCar;
      ui('aim').setAttribute('aria-pressed',String(aiming()));
      ui('crouch').setAttribute('aria-pressed',String(!!walker?.crouched));
      ui('brake').hidden=!inCar;
      ui('jump').hidden=inCar;
      ui('forward').setAttribute('aria-label',inCar?'Gas':'Vooruit');
      ui('help').textContent=inCar
        ? 'WASD / pijlen · Spatie rem · E uitstappen · M achterom · R herstellen'
        : 'E instappen · Spatie springen · C hurken · Shift rennen · Rechtermuis mikken · Klik / G schieten · F slaan';
    }
    function releaseLook() {
      aimHeld=false;
      lookPointer=null;
      if (document.pointerLockElement===canvas) document.exitPointerLock();
      syncUI();
    }
    function clearInput() {
      keys.clear();
      jumpBuffer=0;
      aimToggle=false;
      crouchToggle=false;
      releaseLook();
    }
    function changeMode() {
      clearInput();
      aimPitch=-.055;
      aimZoom=0;
      lastView=null;
      actionWait=0;
    }
    function toggleCar() {
      if (paused || net?.menu()) return;
      if (inCar) {
        if (airborne || Math.abs(speed)>2.5) {
          status.textContent='Rem eerst af om uit te stappen.';
          return;
        }
        for (const side of [-1,1]) {
          const x=p.x+Math.cos(p.a)*side*1.6,z=p.z-Math.sin(p.a)*side*1.6;
          const tiles=active(x,z);
          const h=P.personPose(tiles,x,z,p.y);
          if (h===null || !ready(x,z) || P.bodyBlocked(tiles,x,z,h,1.66)
            || propAt(x,h,z,.26,1.66)
            || [...traffic,...remoteCars()].some(c=>Math.abs(c.y-h)<1.5 && P.carContains(c,x,z))) continue;
          walker={x,z,y:h,a:p.a,paint:[.20,.36,.61],stun:0,swing:0,vy:0,
            grounded:true,crouched:false,duck:0,armed:false,walking:false,stride:0};
          playerCar=p;
          p=walker;
          inCar=false;
          speed=0;
          changeMode();
          return;
        }
        status.textContent='Geen vrije ruimte naast de auto.';
      } else {
        if (!p.grounded || Math.hypot(p.x-playerCar.x,p.z-playerCar.z)>3.4 || Math.abs(p.y-playerCar.y)>1.5) {
          status.textContent='Ga naast je auto staan om in te stappen.';
          return;
        }
        p=playerCar;
        walker=null;
        inCar=true;
        speed=0;
        changeMode();
      }
    }
    function press(code) {
      if (net?.menu() || paused) return;
      keys.add(code);
      if (code==='KeyR') recover();
      if (code==='KeyE') toggleCar();
      if (code==='Escape') clearInput();
      if (inCar) return;
      if (code==='Space') jumpBuffer=.14;
      if (code==='KeyC') crouchToggle=!crouchToggle;
      if (code==='KeyF') act(false);
      if (code==='KeyG') act(true);
    }
    window.addEventListener('keydown',e=>{
      if (net?.menu() || ['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName) || !accepted.has(e.code)) return;
      if (e.metaKey || e.altKey || (e.ctrlKey && e.code==='KeyR')) return;
      e.preventDefault();
      if (!e.repeat) press(e.code);
    });
    window.addEventListener('keyup',e=>keys.delete(e.code));
    document.addEventListener('visibilitychange',()=>{
      if (document.hidden) clearInput();
    });
    window.addEventListener('blur',clearInput);
    for (const b of document.querySelectorAll('[data-key]')) {
      b.onpointerdown=e=>{
        if (b.disabled || net?.menu()) return;
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        press(b.dataset.key);
      };
      b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.key);
    }
    ui('enter').onclick=toggleCar;
    ui('aim').onclick=()=>{
      if (inCar || paused || net?.menu()) return;
      aimToggle=!aimToggle;
      syncUI();
    };
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    function look(dx,dy,touch) {
      if (paused || inCar || net?.menu()) return;
      const scale=touch ? 2.5/Math.max(360,canvas.clientHeight) : .0032;
      const sensitivity=scale*(aiming()?.68:1);
      p.a-=dx*sensitivity;
      aimPitch=Math.max(-1.04,Math.min(.83,aimPitch-dy*sensitivity));
    }
    canvas.addEventListener('pointerdown',e=>{
      if (paused || inCar || net?.menu()) return;
      if (e.pointerType==='mouse') {
        if (e.button===2) {
          aimHeld=true;
          syncUI();
          canvas.requestPointerLock?.()?.catch(()=>{});
        }
      } else if (!lookPointer) {
        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
        lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY};
      }
    });
    window.addEventListener('mousemove',e=>{
      if (!aimHeld && !(aimToggle && e.target===canvas)) return;
      // Some browsers report a cursor warp when entering pointer lock.
      if (document.pointerLockElement===canvas && Math.hypot(e.movementX,e.movementY)>Math.max(240,canvas.clientWidth*.38)) return;
      look(e.movementX,e.movementY,false);
    });
    window.addEventListener('mousedown',e=>{
      if (e.button===0 && e.target===canvas && !e.sourceCapabilities?.firesTouchEvents) act(true);
    });
    window.addEventListener('mouseup',e=>{ if (e.button===2 && aimHeld) releaseLook(); });
    document.addEventListener('pointerlockchange',()=>{
      if (document.pointerLockElement!==canvas) aimHeld=false;
      else if (!aimHeld) document.exitPointerLock();
      syncUI();
    });
    canvas.addEventListener('pointermove',e=>{
      if (lookPointer?.id!==e.pointerId) return;
      look(e.clientX-lookPointer.x,e.clientY-lookPointer.y,true);
      lookPointer.x=e.clientX;
      lookPointer.y=e.clientY;
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) {
      canvas.addEventListener(event,e=>{if (lookPointer?.id===e.pointerId) lookPointer=null;});
    }
    ui('menu').onclick=()=>{
      const open=ui('options').hidden;
      ui('options').hidden=!open;
      ui('menu').setAttribute('aria-expanded',String(open));
    };
    ui('options').addEventListener('click',e=>{
      if (e.target.closest('button,a')) {
        ui('options').hidden=true;
        ui('menu').setAttribute('aria-expanded','false');
      }
    });

    let spawnRequest=0;
    async function spawn(i, slot = 0) {
      const request=++spawnRequest;
      paused = true;
      speed = 0;
      fallV = 0;
      airborne = false;
      const s = {
        ...spawns[i]
      };
      s.x += Math.sin(s.a) * 6 * slot;
      s.z += Math.cos(s.a) * 6 * slot;
      status.textContent = 'Startgebied laden…';
      try {
        await Promise.all(near(s.x,s.z,182).map(load));
      } catch (error) {
        if (request!==spawnRequest) return;
        paused=false;
        throw error;
      }
      if (request!==spawnRequest) return;
      let h = P.vehiclePose(active(s.x, s.z), s.x, s.z, s.y, s.a);
      if (h === null) h = P.pose(active(s.x, s.z), s.x, s.z, s.y, s.a);
      if (h === null) {
        paused = false;
        throw Error('Startplek is geblokkeerd');
      }
      which=i;
      p = {
        ...s,
        y: h,
        visualY: h,
        paint: playerPaint,
        pitch: 0
      };
      playerCar = p;
      walker = null;
      inCar = true;
      changeMode();
      populateArea();
      prefetch(p.x,p.z);
      effects = [];
      lastSafe = {
        ...p
      };
      clearDamage();
      syncUI();
      paused = false;
      status.textContent = 'Vrij rijden · kaartdelen laden automatisch';
    }
    await spawn(0);
    function recover() {
      if (paused) return;
      if (ready(lastSafe.x, lastSafe.z) && P.vehiclePose(active(lastSafe.x, lastSafe.z), lastSafe.x, lastSafe.z, lastSafe.y, lastSafe.a) !== null) {
        p = {
          ...lastSafe,
          visualY: lastSafe.y,
          paint: playerPaint,
          pitch: 0
        };
        playerCar = p;
        walker = null;
        inCar = true;
        speed = 0;
        fallV = 0;
        airborne = false;
        clearDamage();
        changeMode();
        populateArea();
      } else spawn(which).catch(e => status.textContent = e.message);
    }
    document.getElementById('reset').onclick = recover;
    document.getElementById('switch').onclick = () => {
      if (!paused) spawn(1 - which).catch(e => status.textContent = e.message);
    };
    function intersectWorld(start,dir,range) {
      let distance=P.trace(active(p.x,p.z),start,dir,range);
      let target=null;
      for (const o of streetProps.values()) {
        if (o.broken) continue;
        distance=Math.min(distance,P.boxDistance(start,dir,o,o.w,propHeight[o.kind],o.d));
      }
      for (const c of [playerCar,...traffic,...remoteCars()]) {
        distance=Math.min(distance,P.boxDistance(start,dir,c,.91,1.5,2));
      }
      for (const n of [...peds,...remotes()]) {
        if (n.inCar || n.stun>0) continue;
        const d=P.boxDistance(start,dir,n,.29,n.crouched?1.13:1.66,.22);
        if (d>=distance) continue;
        distance=d;
        target=n;
      }
      return {distance,target};
    }
    function shootFromView() {
      const cam=cameraFrame(0);
      const ray=intersectWorld(cam.eye,cam.axis,38);
      const focus=cam.eye.map((v,i)=>v+cam.axis[i]*ray.distance);
      const start=[p.x-.25*Math.cos(p.a),p.y+1.26-.53*p.duck,p.z+.25*Math.sin(p.a)];
      const line=focus.map((v,i)=>v-start[i]);
      const dir=norm(line);
      const len=Math.min(34,Math.hypot(...line)+.02);
      const {distance,target}=intersectWorld(start,dir,len);
      const a=Math.atan2(dir[0],dir[2]);
      const pitch=-Math.asin(dir[1]);
      effects.push({x:start[0],y:start[1],z:start[2],a,pitch,len:distance,ttl:.1});
      return {target,a,pitch,len:distance};
    }
    function punchTarget() {
      const start=[p.x,p.y+(p.crouched?.78:1.12),p.z];
      const axis=[Math.sin(p.a),0,Math.cos(p.a)];
      let best=1.75, target=null;
      for (const n of [...peds,...remotes()]) {
        if (n.inCar || n.stun>0 || Math.abs(n.y-p.y)>1.3) continue;
        const line=[n.x-p.x,n.y+(n.crouched?.65:1)-start[1],n.z-p.z];
        const d=Math.hypot(...line);
        if (d>best || dot(line,axis)<0 || Math.abs(line[0]*axis[2]-line[2]*axis[0])>.8) continue;
        if (intersectWorld(start,norm(line),d+.02).target!==n) continue;
        best=d;
        target=n;
      }
      return {target,a:p.a,pitch:0,len:0};
    }
    function act(shoot) {
      if (paused || inCar || net?.menu() || actionWait>0 || walker.stun>0 || keys.has('KeyM')&&!aiming()) return;
      actionWait=shoot?.28:.47;
      walker.swing=shoot?.18:.30;
      walker.armed=shoot;
      const {target,a,pitch,len}=shoot?shootFromView():punchTarget();
      if (target && !target.id) {
        target.stun=shoot?4:2.5;
        target.walking=false;
        target.a=p.a;
      }
      net?.action({kind:shoot?'shot':'punch',a,pitch,len,target:target?.id});
    }

    function updateWorld(dt) {
      spawnTimer -= dt;
      actionWait = Math.max(0, actionWait - dt);
      if (walker) {
        walker.swing = Math.max(0, walker.swing - dt);
        walker.stun = Math.max(0, (walker.stun || 0) - dt);
      }
      effects = effects.filter(e => (e.ttl -= dt) > 0);
      peds = peds.filter(c=>Math.hypot(c.x-p.x,c.z-p.z)<209);
      traffic = traffic.filter(c=>!c.remove && Math.hypot(c.x-p.x,c.z-p.z)<220);
      if (spawnTimer<=0) {
        spawnTimer=.22;
        populate(true,false);
        populate(false,false);
      }
      for (const n of peds) {
        n.stun = Math.max(0, n.stun - dt);
        n.walking = false;
        if (n.stun > 0) continue;
        let x = n.x + Math.sin(n.a) * n.speed * dt,
          z = n.z + Math.cos(n.a) * n.speed * dt;
        const h = P.sidewalk(active(x, z), x, z, n.y);
        if (h !== null && !propAt(x,h,z,.25,1.66) && ![playerCar, ...traffic, ...remoteCars()].some(c => Math.abs(c.y - n.y) < 1.5 && P.carContains(c, x, z, .55))) {
          n.x = x;
          n.z = z;
          n.y = h;
          n.walking = true;
        } else {
          n.a += Math.PI * (.5 + Math.random() * .7);
        }
      }
      for (const c of traffic) {
        let blocked = false,
          trafficAhead = false;
        const dx = Math.sin(c.a) * c.speed * dt,
          dz = Math.cos(c.a) * c.speed * dt,
          n = Math.max(1, Math.ceil(c.speed * dt / .23));
        for (let i = 0; i < n; i++) {
          const x = c.x + dx / n,
            z = c.z + dz / n,
            tiles = active(x, z),
            h = P.road(tiles, x, z, c.y, .7, .8) === null ? null : P.vehiclePose(tiles, x, z, c.y, c.a),
            next = {
              ...c,
              x,
              z,
              y: h ?? c.y
            };
          trafficAhead = [playerCar, ...traffic, ...remoteCars()].some(o => o !== c && P.carsOverlap(o, next)) || !inCar && Math.abs(p.y - next.y) < 1.4 && P.carContains(next, p.x, p.z, .8);
          if (h === null || !ready(x, z) || trafficAhead || propHit(next)) {
            blocked = true;
            break;
          }
          c.x = x;
          c.z = z;
          c.y = h;
        }
        if (trafficAhead) {
          c.turn = 0;
        } else if (blocked) {
          c.turn += dt;
          if (c.turn > .7) {
            const choices = [-Math.PI / 4, Math.PI / 4, -Math.PI / 2, Math.PI / 2, Math.PI].sort(() => Math.random() - .5);
            const a = choices.map(d => c.a + d).find(a => P.roadRoute(active(c.x, c.z), c.x, c.z, c.y, a, [0, 2, 4, 7]) && ![playerCar, ...traffic, ...remoteCars()].some(o => o !== c && P.carsOverlap(o, {
              ...c,
              a
            })));
            if (a !== undefined) {
              c.a = a;
              c.turn = 0;
            } else if (c.turn > 4 && Math.hypot(c.x - p.x, c.z - p.z) > 155) c.remove = true;
          }
        } else c.turn = 0;
        c.visualY = Math.max(c.y - .07, (c.visualY ?? c.y) + (c.y - (c.visualY ?? c.y)) * Math.min(1, dt * 11));
      }
    }
    net?.attach({
      clearKeys: clearInput,
      spawn,
      which: () => which,
      effect: d => {
        if (d.kind === 'shot') effects.push({
          x: d.x - Math.cos(d.a)*.25,
          y: d.y + (d.crouched?.73:1.26),
          z: d.z + Math.sin(d.a)*.25,
          pitch: d.pitch||0,
          a: d.a,
          len: d.len,
          ttl: .12
        });
      },
      hit: d => {
        if (d.respawn) {
          recover();
          return;
        }
        if (!inCar && walker) {
          walker.stun = .22;
          keys.clear();
        }
      }
    });
    let prev = performance.now(),
      frames = 0,
      elapsed = 0,
      quality = 1,
      check = 0,
      eye = [p.x - 8 * Math.sin(p.a), p.y + 4, p.z - 8 * Math.cos(p.a)],
      pitch = 0,
      safeTimer = 0;
    function resize() {
      const d = Math.min(devicePixelRatio || 1, 1.5) * quality,
        w = Math.max(1, Math.floor(canvas.clientWidth * d)),
        h = Math.max(1, Math.floor(canvas.clientHeight * d));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }
    function tick(now) {
      const raw = (now - prev) / 1000,
        dt = Math.max(0,Math.min(.05,raw));
      prev = now;
      frames++;
      elapsed += raw;
      check += dt;
      safeTimer += dt;
      if (check > .22) {
        check = 0;
        if (!paused) prefetch(p.x, p.z);
      }
      if (!paused) {
        clock += dt;
        const gas = keys.has('ArrowUp') || keys.has('KeyW'),
          back = keys.has('ArrowDown') || keys.has('KeyS'),
          left = keys.has('ArrowLeft') || keys.has('KeyA'),
          right = keys.has('ArrowRight') || keys.has('KeyD');
        if (inCar) {
          const desiredSpeed=gas?27:back?-9:0;
          const safeSpeed=streamingSpeed(desiredSpeed);
          const target=airborne ? speed : keys.has('Space') ? 0 : safeSpeed;
          const accel = keys.has('Space') || safeSpeed!==desiredSpeed ? 27 : target === 0 ? 5 : 12;
          speed += Math.max(-accel * dt, Math.min(accel * dt, target - speed));
          const turn = (Number(left) - Number(right)) * Math.sign(speed) * Math.min(1.4, Math.abs(speed) * .23) * dt,
            a = p.a + turn;
          if (!airborne && Math.abs(turn) > 0 && P.vehicleStep(active(p.x, p.z), p.x, p.z, p.y, a).kind !== 'blocked' && !solidCars().some(c => P.carsOverlap(c, {
            ...p,
            a
          }))) p.a = a;
          const dist = speed * dt,
            n = Math.max(1, Math.ceil(Math.abs(dist) / .20));
          for (let i = 0; i < n; i++) {
            const dx = Math.sin(p.a) * dist / n,
              dz = Math.cos(p.a) * dist / n,
              x = p.x + dx,
              z = p.z + dz;
            if (!ready(x, z)) {
              speed = 0;
              break;
            }
            const tiles = active(x, z);
            let step = P.vehicleStep(tiles, x, z, p.y, p.a, airborne, speed);
            const prop = propHit({
              ...p,
              x,
              z
            });
            if (prop) {
              const impact = Math.abs(speed);
              if (damageProp(prop, impact, p.a + (speed < 0 ? Math.PI : 0))) {
                dent(impact * .35, speed >= 0 ? 'front' : 'back');
                speed *= .80;
              } else {
                dent(impact * .6, speed >= 0 ? 'front' : 'back');
                speed = 0;
                break;
              }
            }
            for (let contact=0;step.kind==='blocked' && contact<4;contact++) {
              const h = P.vehicleContact(tiles, x, z, p.y, p.a, speed);
              if (damageMap(h, Math.abs(speed), p.a + (speed < 0 ? Math.PI : 0))) {
                dent(Math.abs(speed) * .35, speed >= 0 ? 'front' : 'back');
                speed *= .78;
                step = P.vehicleStep(tiles, x, z, p.y, p.a, airborne, speed);
              } else break;
            }
            const next = {
              ...p,
              x,
              z,
              y: step.y
            };
            const crash = solidCars().find(c => P.carsOverlap(c, next));
            if (step.kind === 'blocked' || crash) {
              const impact = Math.abs(speed);
              let side = speed >= 0 ? 'front' : 'back';
              if (crash) {
                const cross = (crash.x - p.x) * Math.cos(p.a) - (crash.z - p.z) * Math.sin(p.a);
                if (Math.abs(cross) > 1.1) side = cross < 0 ? 'left' : 'right';
              }
              dent(impact, side);
              speed = 0;
              break;
            }
            p.x = x;
            p.z = z;
            p.y = step.y;
            if (step.kind === 'air' && !airborne) {
              airborne = true;
              fallV = 0;
            }
            for (const ped of peds) if (ped.solid && ped.stun <= 0 && Math.abs(ped.y - p.y) < 1.3 && P.carContains(p, ped.x, ped.z, .23)) {
              ped.stun = 3;
              ped.walking = false;
              speed *= .83;
            }
          }
          if (airborne) {
            fallV -= 13 * dt;
            const to = p.y + fallV * dt,
              h = P.landing(active(p.x, p.z), p.x, p.z, p.y, to);
            if (h !== null && fallV < 0) {
              dent(Math.max(0, -fallV - 4), 'front');
              p.y = h;
              fallV = 0;
              airborne = false;
            } else p.y = to;
            if (p.y < -16) {
              recover();
              fallV = 0;
              airborne = false;
            }
          }
          if (!airborne && safeTimer > 1.5 && Math.abs(speed) > 1 && Math.hypot(p.x - lastSafe.x, p.z - lastSafe.z) > 12) {
            safeTimer = 0;
            lastSafe = {
              ...p
            };
          }
          const t = active(p.x, p.z),
            f = P.floor(t, p.x + Math.sin(p.a), p.z + Math.cos(p.a), p.y, .8, 1.1),
            b = P.floor(t, p.x - Math.sin(p.a), p.z - Math.cos(p.a), p.y, .8, 1.1);
          if (airborne) pitch += (Math.max(-.1, Math.min(.45, -fallV * .045)) - pitch) * Math.min(1, dt * 4);else if (f !== null && b !== null) pitch += (Math.max(-.25, Math.min(.25, Math.atan2(b - f, 2))) - pitch) * Math.min(1, dt * 8);
          p.pitch = pitch;
          p.visualY = Math.max(p.y - .07, (p.visualY ?? p.y) + (p.y - (p.visualY ?? p.y)) * Math.min(1, dt * 13));
        } else {
          walk(dt,gas,back,left,right);
        }
        updateWorld(dt);
        updateDestruction(dt);
      }
      net?.advance(dt, paused ? null : {
        x: p.x,
        y: p.y,
        z: p.z,
        a: p.a,
        pitch: p.pitch || 0,
        speed,
        inCar,
        walking: !!p.walking,
        armed: !!p.armed,
        crouched: !!p.crouched,
        jumping: !inCar && !p.grounded,
        car: {
          x: playerCar.x,
          y: playerCar.y,
          z: playerCar.z,
          a: playerCar.a,
          pitch: playerCar.pitch || 0
        },
        damage,
        paint: playerPaint
      });
      lastView=cameraFrame(dt);
      resize();
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const focus=eye.map((v,i)=>v+lastView.axis[i]);
      const vp=mul(persp(canvas.width/canvas.height,lastView.fov),view(eye,focus));
      gl.uniformMatrix4fv(U.uVP, false, vp);
      gl.uniform3fv(U.uEye, eye);
      gl.uniformMatrix4fv(U.uModel, false, I);
      gl.bindVertexArray(sea.vao);
      gl.bindTexture(gl.TEXTURE_2D, atlases[0]);
      gl.drawArrays(gl.TRIANGLES, 0, sea.n);
      for (const k of near(p.x, p.z, 390)) {
        const t = loaded.get(k);
        if (!t) continue;
        gl.bindVertexArray(t.vao);
        for (const [page, start, count] of t.groups) {
          gl.bindTexture(gl.TEXTURE_2D, atlases[page]);
          gl.drawArrays(gl.TRIANGLES, start * 3, count * 3);
        }
      }
      gl.bindTexture(gl.TEXTURE_2D, atlases[0]);
      drawDestruction();
      drawCar(playerCar, true);
      gl.uniform1i(U.uTraffic,1);
      for (const c of traffic) {
        if (Math.hypot(c.x-eye[0],c.z-eye[2])>139) continue;
        drawCar(c);
        recordDraw(c,true);
      }
      for (const n of peds) {
        if (Math.hypot(n.x-eye[0],n.z-eye[2])>138) continue;
        drawPerson(n,clock);
        recordDraw(n,false);
      }
      gl.uniform1i(U.uTraffic,0);
      if (!inCar && !lastView.hideSelf) drawPerson(walker, clock);
      for (const v of remotes()) {
        if (Math.hypot(v.car.x - p.x, v.car.z - p.z) < 390) {
          deformDamage(v.damage, remoteShell);
          drawCar({
            ...v.car,
            paint: v.paint,
            occupied: v.inCar
          }, false, remoteShell);
          recordDraw(v.car,true);
        }
        if (!v.inCar && Math.hypot(v.x - p.x, v.z - p.z) < 390) { drawPerson(v,clock); recordDraw(v,false); }
      }
      net?.showNames(vp, p);
      for (const e of effects) {
        const mat = model(e.x, e.y, e.z, e.a,e.pitch||0);
        mat[8] *= e.len;
        mat[9] *= e.len;
        mat[10] *= e.len;
        draw(fxMesh, mat, [1, .8, .2]);
      }
      if (elapsed >= 1) {
        const fps = frames / elapsed;
        fpsDisplay=Math.round(fps);
        if (fps < 35) quality = Math.max(.55, quality - .10);else if (fps > 55) quality = Math.min(1, quality + .05);
        if (!paused) updateReadout();
        if (!paused) status.textContent = loading ? 'Nieuwe kaartdelen laden…' : 'Liberty City · ' + loaded.size + ' gebieden actief';
        frames = 0;
        elapsed = 0;
      }
      window.libertyDebug = {
        ...p,
        speed,
        inCar,
        airborne,
        fallV,
        damage: {
          ...damage
        },
        hitCount,
        traffic: traffic.length,
        peds: peds.length,
        loaded: loaded.size,
        remotePlayers: remotes().length,
        aiming: aiming(), aimPitch, fov:lastView.fov,
        brokenCount,
        streetProps: streetProps.size,
        facadeScars: scars.size,
        debris: debris.length,
        ready: ready(p.x, p.z)
      };
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      paused = true;
      status.textContent = 'Grafisch geheugen verloren. Herlaad de pagina.';
    });
  } catch (e) {
    console.error(e);
    status.textContent = 'Liberty City: ' + e.message;
    stats.textContent = 'Starten mislukt';
  }
})();
