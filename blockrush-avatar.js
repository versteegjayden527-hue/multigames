/* Block Rush: original courier-style avatars built from compact vertex-colored meshes. */
(function (root) {
  'use strict';
  const geometryByThree = new WeakMap();
  const PI = Math.PI;
  const minmax = (x, a, b) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const follow = (a, b, dt, sharpness = 13) => mix(a, b, 1 - Math.exp(-sharpness * dt));

  function library(T) {
    if (geometryByThree.has(T)) return geometryByThree.get(T);
    function triangle(a, b, c) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3));
      g.computeVertexNormals();
      return g;
    }
    const raw = {
      round: new T.SphereGeometry(1, 12, 8),
      pill: new T.SphereGeometry(1, 9, 6),
      cap: new T.SphereGeometry(1, 14, 8, 0, PI * 2, 0, PI * .59),
      box: new T.BoxGeometry(1, 1, 1),
      diamond: new T.CylinderGeometry(1, 1, 1, 4),
      flashA: triangle([-.047,.044,0],[.008,.072,0],[-.012,-.013,0]),
      flashB: triangle([-.012,-.013,0],[.045,.014,0],[-.016,-.074,0]),
    };
    const smilePoints = Array.from({length: 9}, (_, i) => {
      const u = i/8;
      return new T.Vector3((u-.5)*.084, -.111 + .020*(2*u-1)**2, .243 + .007*(1-(2*u-1)**2));
    });
    raw.smile = new T.TubeGeometry(new T.CatmullRomCurve3(smilePoints), 8, .009, 4, false);
    const geo = raw;
    const material = new T.MeshStandardMaterial({vertexColors:true, roughness:.74, metalness:0});
    const result = {geo,material};
    geometryByThree.set(T,result);
    return result;
  }

  function palette(T, color) {
    const ink = new T.Color(0x263244), cream = new T.Color(0xfff1d0), main = new T.Color(color == null ? 0x448cea : color);
    const hsl = main.getHSL({h:0,s:0,l:0});
    if (hsl.l < .18 || hsl.l > .77) {
      main.setHSL(hsl.s < .08 ? .58 : hsl.h, Math.max(hsl.s, .58), .48);
    }
    const colors = {
      main,
      shine: main.clone().lerp(cream,.37),
      side: main.clone().lerp(ink,.55),
      ink, cream,
      skin: new T.Color(0xf6bf92),
      ear: new T.Color(0xe59072),
      lip: new T.Color(0x8c514b),
      blush: new T.Color(0xf49b8f),
      lens: new T.Color(0x45495f),
      gleam: new T.Color(0xe2f3fc),
      gold: new T.Color(0xffdc69),
    };
    for(const c of Object.values(colors))c.convertSRGBToLinear();
    return colors;
  }

  function create(THREE, color, isLocal) {
    const T = THREE, {geo,material} = library(T), c = palette(T,color);
    const group = new T.Group(); group.name = 'BlockRushCourier';
    const rig = new T.Group(); rig.position.y = .52; group.add(rig);
    const pivot = (x,y,z) => {const g=new T.Group();g.position.set(x,y,z);rig.add(g);return g;};
    const torso = pivot(0,0,0);
    const head = pivot(0,.295,.015);
    const arms = [pivot(-.226,.126,.006),pivot(.226,.126,.006)];
    const legs = [pivot(-.107,-.217,0),pivot(.107,-.217,0)];

    // One mesh per moving segment. Limbs, trim and face don't add separate draw calls.
    function skin(parent, draw) {
      const p=[], n=[], col=[], indices=[], e=new T.Euler(), q=new T.Quaternion(), matrix=new T.Matrix4(), normal=new T.Matrix3();
      const v=new T.Vector3(), s=new T.Vector3(), pos=new T.Vector3();
      function part(shape,tint,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
        pos.set(x,y,z);s.set(sx,sy,sz);e.set(rx,ry,rz);q.setFromEuler(e);
        matrix.compose(pos,q,s);normal.getNormalMatrix(matrix);
        const geometry=geo[shape],gp=geometry.attributes.position,gn=geometry.attributes.normal,C=c[tint],offset=p.length/3;
        const index=geometry.index?.array;
        if(index){for(const i of index)indices.push(offset+i);}
        else {for(let i=0;i<gp.count;i++)indices.push(offset+i);}
        for(let i=0;i<gp.count;i++){
          v.fromBufferAttribute(gp,i).applyMatrix4(matrix);p.push(v.x,v.y,v.z);
          v.fromBufferAttribute(gn,i).applyNormalMatrix(normal);n.push(v.x,v.y,v.z);
          col.push(C.r,C.g,C.b);
        }
      }
      draw(part);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      g.setAttribute('color',new T.Float32BufferAttribute(col,3));
      g.setIndex(indices);
      g.computeBoundingSphere();
      const mesh=new T.Mesh(g,material);mesh.castShadow=!!isLocal;mesh.receiveShadow=false;
      parent.add(mesh);
    }

    skin(torso, part=>{
      part('round','side',0,-.153,-.014,.205,.117,.154);
      part('round','main',0,.020,-.006,.232,.235,.176);
      part('round','shine',0,.105,.061,.174,.144,.123);
      part('pill','cream',0,.079,.186,.018,.116,.014);
      part('pill','gold',0,.155,.190,.032,.029,.015);
      part('pill','ink',0,.246,.008,.127,.039,.096);
      part('pill','cream',-.119,-.050,.147,.033,.014,.017,0,.24,.14);
      part('pill','cream', .119,-.050,.147,.033,.014,.017,0,-.24,-.14);
      // Rounded messenger pouch, cream patch and a two-piece embroidered lightning mark.
      part('round','side',0,.029,-.157,.143,.169,.069);
      part('diamond','cream',0,.043,-.222,.102,.017,.102,-PI/2);
      part('flashA','side',0,.037,-.233,1,1,1);
      part('flashB','side',0,.037,-.233,1,1,1);
    });

    skin(head,part=>{
      part('round','skin',0,.020,.023,.255,.248,.232);
      part('pill','skin',-.249,-.023,.022,.051,.067,.041,0,0,-.09);
      part('pill','skin', .249,-.023,.022,.051,.067,.041,0,0,.09);
      part('pill','ear',-.274,-.028,.051,.023,.037,.015);
      part('pill','ear', .274,-.028,.051,.023,.037,.015);
      part('pill','side',0,.093,.027,.265,.079,.240);
      part('cap','main',0,.111,.023,.270,.267,.249);
      part('pill','shine',0,.071,.213,.246,.028,.141,.10);
      part('pill','main',0,.071,.307,.157,.020,.091,.11);
      part('pill','cream',0,.372,.026,.057,.025,.054);
      part('pill','ink',0,.139,-.223,.105,.039,.019);
      part('pill','gold',0,.139,-.242,.050,.020,.014);
      // Eyes sit beneath the raised cap rim rather than being a decal.
      for(const d of [-1,1]){
        part('pill','blush',d*.146,-.054,.205,.044,.020,.015,0,d*.27,0);
        part('pill','cream',d*.085,.011,.233,.061,.062,.032,0,d*.17,0);
        part('pill','lens',d*.085,.010,.257,.038,.049,.015,0,d*.17,0);
        part('pill','gleam',d*.085-.009,.027,.270,.012,.014,.006,0,d*.17,0);
      }
      part('pill','ear',0,-.042,.239,.040,.026,.026);
      part('smile','lip',0,0,.014,1,1,1);
    });

    for(let i=0;i<2;i++){
      const side=i*2-1;
      skin(arms[i],part=>{
        part('pill','main',side*.025,-.091,0,.085,.139,.081,0,0,side*.13);
        part('pill','cream',side*.039,-.175,.003,.069,.061,.064,0,0,side*.13);
        part('pill','skin',side*.054,-.215,.010,.070,.075,.069,0,0,side*.13);
        part('pill','ear',side*.013,-.225,.046,.026,.041,.034);
      });
      skin(legs[i],part=>{
        part('pill','side',0,-.097,-.005,.091,.136,.096,0,0,-side*.1);
        part('pill','cream',0,-.244,.053,.107,.049,.158,0,side*.06,0);
        part('pill','main',0,-.204,.053,.104,.074,.150,0,side*.06,0);
        part('pill','shine',0,-.186,.100,.090,.034,.100,0,side*.06,0);
        part('pill','gold',0,-.162,.097,.050,.017,.021,0,side*.06,0);
      });
    }
    return {
      group, rig, torso, head, arms, legs, time:0,
      speed:0, runPhase:0, air:0, dive:0, fall:0, squash:0, last:null,
    };
  }

  function animate(avatar, p, step, t) {
    const dt=minmax(Number(step)||0,0,.075);
    avatar.time+=dt;
    const prev=avatar.last;
    let speed=Number.isFinite(p.speed)? Math.abs(p.speed) : Math.hypot(p.vx||0,p.vz||0);
    let vy=p.vy||0;
    if(prev&&dt>0){
      const dx=(p.x||0)-prev.x,dz=(p.z||0)-prev.z;
      const diff=Math.hypot(dx,dz);
      if(!Number.isFinite(p.speed)&&!Number.isFinite(p.vx)&&!Number.isFinite(p.vz)) speed=diff>2.5?0:diff/dt;
      if(!Number.isFinite(p.vy))vy=((p.y||0)-prev.y)/dt;
    }
    const grounded = p.grounded === undefined ? !!p.onGround : !!p.grounded;
    const diving = typeof p.diving==='number'?p.diving>0:!!p.diving;
    const alive=p.alive!==false;
    avatar.speed=follow(avatar.speed,minmax(speed,0,11),dt,10);
    if(grounded&&prev&&!prev.grounded&&alive)avatar.squash=Math.min(.13,.06+Math.abs(vy)*.011);
    avatar.squash=follow(avatar.squash,0,dt,11);
    avatar.air=follow(avatar.air,grounded?0:1,dt);
    avatar.dive=follow(avatar.dive,diving&&alive?1:0,dt,15);
    avatar.fall=follow(avatar.fall,alive?0:1,dt,7);
    avatar.runPhase=(avatar.runPhase+dt*(6+avatar.speed*2))%(2*PI);
    const elapsed=avatar.time,phase=avatar.runPhase;
    const run=minmax(avatar.speed/4,0,1.12)*(1-avatar.air)*(1-avatar.dive)*(1-avatar.fall);
    const idle=Math.sin(elapsed*3.1)*(1-minmax(run,0,1));
    const stride=Math.sin(phase), bounce=Math.abs(Math.sin(phase));
    const jump=Math.tanh(vy*.18)*avatar.air, d=avatar.dive, f=avatar.fall;
    avatar.rig.position.y=.52 + bounce*.048*run + idle*.011 - avatar.squash*.52 - .050*d;
    avatar.rig.rotation.x=.14*run+.10*jump+1.34*d+1.16*f;
    avatar.rig.rotation.z=Math.sin(phase)*.07*run+idle*.023+.32*f*Math.sin(elapsed*6);
    avatar.rig.scale.set(1+.48*avatar.squash,1-avatar.squash,1+.32*avatar.squash);
    avatar.torso.rotation.y=-stride*.09*run;
    avatar.head.rotation.x=-.06*run-.23*d-.15*jump + idle*.020;
    avatar.head.rotation.z=-avatar.rig.rotation.z*.42;
    avatar.head.rotation.y=avatar.torso.rotation.y*-.52;
    for(let i=0;i<2;i++){
      const side=i*2-1,a=avatar.arms[i].rotation,l=avatar.legs[i].rotation;
      a.x=-stride*.68*run*side-(.58+.18*side)*avatar.air*(1-d)-2.13*d+f*.42*Math.sin(elapsed*11+i);
      a.z=side*(.10+.56*avatar.air+.26*d+.37*f);
      a.y=side*(.06+.18*d);
      l.x=stride*.68*run*side+avatar.air*(-.23+.40*side)*(1-d)+(.22+.12*side)*d+f*.22*Math.cos(elapsed*9+i);
      l.z=side*(.065+.10*avatar.air+.09*d);
      l.y=side*.035;
    }
    avatar.last={x:p.x||0,y:p.y||0,z:p.z||0,grounded};
  }

  root.BlockRushAvatar=Object.freeze({create,animate});
})(typeof window==='object'?window:globalThis);
