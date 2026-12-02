(function (root) {
  'use strict';
  const T = root.THREE;
  const material = (hex, metalness, roughness, extra) => new T.MeshPhysicalMaterial({
    color: new T.Color(hex).convertSRGBToLinear(), metalness, roughness, ...extra
  });
  function mesh(parent, geometry, mat, x = 0, y = 0, z = 0, shadow = true) {
    const item = new T.Mesh(geometry, mat);
    item.position.set(x, y, z);
    item.castShadow = shadow;
    item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  const box = (parent, mat, x, y, z, w, h, d) => mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);
  const tau = 2 * Math.PI;
  const turn = (parent, name, x, y, z) => {
    const group = new T.Group();
    group.name = name;
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };
  function cylinder(parent, mat, x, y, z, r, depth, top = r) {
    const item = mesh(parent, new T.CylinderGeometry(top, r, depth, 48), mat, x, y, z);
    item.rotation.x = Math.PI / 2;
    return item;
  }
  function molding(parent, mat, x, y, z, radius, wire) {
    return mesh(parent, new T.TorusGeometry(radius, wire, 8, 72), mat, x, y, z);
  }
  function rod(parent, mat, a, b, radius) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const mid = start.clone().lerp(end, .5);
    const item = mesh(parent, new T.CylinderGeometry(radius, radius, start.distanceTo(end), 12),
      mat, mid.x, mid.y, mid.z);
    item.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize());
    return item;
  }
  function arch(width, height) {
    const r = width / 2, y = height / 2 - r;
    const s = new T.Shape();
    s.moveTo(-r, -height / 2); s.lineTo(r, -height / 2); s.lineTo(r, y);
    s.absarc(0, y, r, 0, Math.PI, false); s.lineTo(-r, -height / 2);
    return s;
  }
  function moldingFrame(parent, mat, x, y, z, w, h, thickness, depth) {
    for (const side of [-1,1]) {
      box(parent,mat,x+side*(w-thickness)/2,y,z,thickness,h,depth);
      box(parent,mat,x,y+side*(h-thickness)/2,z,w-2*thickness,thickness,depth);
    }
  }
  function profile(parent, mat, shape, x, y, z, depth, bevel) {
    return mesh(parent, new T.ExtrudeGeometry(shape, {
      depth, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel,
      bevelSegments: 2, curveSegments: 36
    }), mat, x, y, z);
  }
  function panel(w,h,corner) {
    const s=new T.Shape(), x=w/2, y=h/2;
    s.moveTo(-x+corner,-y); s.lineTo(x-corner,-y); s.lineTo(x,-y+corner);
    s.lineTo(x,y-corner); s.lineTo(x-corner,y); s.lineTo(-x+corner,y);
    s.lineTo(-x,y-corner); s.lineTo(-x,-y+corner); s.closePath();
    return s;
  }
  function surround(outer, inner) {
    outer.holes.push(new T.Path(inner.getPoints().reverse()));
    return outer;
  }
  function hoodOutline(w, bottom, spring, rise) {
    const shape=new T.Shape();
    shape.moveTo(-w/2,bottom); shape.lineTo(w/2,bottom); shape.lineTo(w/2,spring);
    shape.absellipse(0,spring,w/2,rise,0,Math.PI,false);
    shape.closePath();
    return shape;
  }
  function painted(w, h, draw, options) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'));
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.anisotropy = 8;
    return material(0xffffff, .12, .46, { map, ...options });
  }
  function createCase(parent, brass, bright, dark) {
    const group = turn(parent, 'Figured mahogany longcase', 0, 0, 0);
    const mahogany = painted(384, 768, c => {
      const pixels = c.createImageData(384,768);
      for (let y=0;y<768;y++) for (let x=0;x<384;x++) {
        const v=y/768, u=(x-192)/192;
        const flame = u + .13*Math.sin(12*v+u*3)+.052*Math.cos(v*29-u*8);
        const ribbon=Math.cos(flame*27)+.45*Math.cos(flame*76);
        const grain=Math.sin(345*flame+Math.sin(v*36)*.85);
        const shine=8*Math.sin(v*74 + 18*Math.abs(u)**1.8)*Math.cos(2.9*u);
        const g=8*ribbon+3*grain+shine*.65+1.4*Math.sin(x*59+y*113);
        const i=(y*384+x)*4;
        pixels.data.set([72+g*1.5,31+g*.91,19+g*.63,255],i);
      }
      c.putImageData(pixels,0,0);
    }, { metalness: 0, roughness: .39, clearcoat: .34, clearcoatRoughness: .28 });
    mahogany.bumpMap = mahogany.map;
    mahogany.bumpScale = .00085;
    const band = mahogany.clone();
    band.map = mahogany.map.clone();
    band.map.center.set(.5,.5); band.map.rotation = Math.PI/2;
    band.map.needsUpdate = true;
    band.bumpMap = band.map;
    const edge = material(0x4d2416, .03, .36, { clearcoat: .42, clearcoatRoughness:.26 });
    const inlay = material(0xc39657, .54, .33);
    const glass = material(0xbcdadc, .71, .17, {
      transparent:true, opacity:.17, depthWrite:false, side:T.DoubleSide, envMapIntensity:1.7
    });
    const hinge = (parent,x,y,z) => {
      for(const side of [-1,1]) {
        profile(parent,brass,panel(.026,.044,.008),x+side*.017,y,z,.004,.0015);
        cylinder(parent,dark,x+side*.018,y,z+.006,.003,.003);
      }
      mesh(parent,new T.CylinderGeometry(.007,.007,.059,16),bright,x,y,z+.009);
      for(const end of [-1,1])
        mesh(parent,new T.SphereGeometry(.008,16,8),brass,x,y+end*.029,z+.009);
    };
    const ormolu = (x,y,z,side) => {
      const mount=turn(group,'Chased ormolu leaf mount',x,y,z);
      for(let i=0;i<4;i++) {
        const leaf=new T.Shape(), dy=i*.022;
        leaf.moveTo(0,dy);
        leaf.quadraticCurveTo(.021,dy+.028,.045,dy+.014);
        leaf.quadraticCurveTo(.026,dy+.008,.012,dy-.005);
        leaf.closePath();
        profile(mount,brass,leaf,0,0,0,.003,.001);
      }
      mount.scale.x=side;
      cylinder(mount,bright,0,.069,.002,.008,.005);
    };
    const trim = (y, w, h, d) => {
      box(group, band, 0, y, -.005, w, h, d);
      box(group, edge, 0, y + h * .38, 0, w + .018, h * .18, d + .026);
      if (w>.73) box(group,inlay,0,y+h*.22,d/2+.013,w-.023,.004,.006);
    };
    box(group, mahogany, 0, 1.29, -.232, .69, 2.47, .115);
    for (const side of [-1, 1]) {
      box(group, mahogany, side * .294, 1.01, -.018, .068, 1.32, .36);
      box(group, band, side * .252, 1.03, .192, .075, 1.27, .042);
      ormolu(side*.237,1.414,.244,side);
      ormolu(side*.237,.514,.244,side);
      ormolu(side*.224,.216,.283,side);
      const foot = new T.Shape();
      foot.moveTo(0,0); foot.lineTo(.095,0);
      foot.bezierCurveTo(.076,.019,.112,.045,.195,.067);
      foot.lineTo(.195,.091); foot.lineTo(0,.091); foot.closePath();
      for (const z of [-.205,.197]) profile(group,edge,foot,side*.374,0,z,.052,.005).scale.x=-side;
      const column = mesh(group, new T.CylinderGeometry(.030,.038,.51,36), mahogany, side*.349,2.029,.199);
      for (let i = 0; i < 10; i++) {
        const a = i * tau / 10;
        const x = column.position.x + .035*Math.cos(a), z = .199 + .035*Math.sin(a);
        rod(group, edge, [x,1.79,z],[x,2.27,z],.0037);
      }
      for (const y of [1.767,2.289]) {
        mesh(group,new T.LatheGeometry([[0,-.025],[.047,-.025],[.047,-.015],[.035,-.011],
          [.038,0],[.053,.013],[.053,.024],[0,.024]].map(([x,y])=>new T.Vector2(x,y)),32),
          brass,side*.349,y,.199);
      }
      box(group, mahogany, side*.383,2.025,-.037,.07,.58,.39);
      const scroll = new T.Shape();
      scroll.moveTo(.403,0); scroll.bezierCurveTo(.390,.104,.233,.105,.183,.177);
      scroll.bezierCurveTo(.147,.228,.049,.203,.059,.151);
      scroll.bezierCurveTo(.068,.110,.135,.116,.128,.151);
      scroll.bezierCurveTo(.124,.172,.085,.165,.089,.145);
      scroll.bezierCurveTo(.063,.160,.089,.189,.126,.171);
      scroll.bezierCurveTo(.163,.153,.111,.072,.048,.094);
      scroll.bezierCurveTo(.110,.025,.183,.092,.210,.111);
      scroll.bezierCurveTo(.26,.067,.337,.068,.366,0); scroll.closePath();
      profile(group,edge,scroll,0,2.339,.178,.073,.009).scale.x=side;
      const carve=new T.Shape();
      carve.moveTo(.383,.021);
      carve.bezierCurveTo(.307,.081,.207,.072,.171,.151);
      carve.bezierCurveTo(.152,.191,.107,.198,.082,.164);
      carve.bezierCurveTo(.105,.213,.161,.201,.189,.149);
      carve.bezierCurveTo(.223,.088,.321,.092,.383,.021);
      profile(group,inlay,carve,0,2.339,.254,.003,.0015).scale.x=side;
      mesh(group,new T.LatheGeometry([[0,0],[.026,0],[.026,.015],[.012,.023],[.021,.047],
        [.023,.067],[.016,.085],[.008,.096],[0,.111]].map(([x,y])=>new T.Vector2(x,y)),32),
        bright,side*.325,2.439,.202);
    }
    for (const [y,w,h,d] of [[.103,.80,.046,.54],[.157,.755,.071,.495],[.274,.706,.24,.444],
      [.397,.74,.054,.49],[1.633,.662,.065,.45],[1.719,.82,.062,.49],[2.316,.825,.061,.49]]) trim(y,w,h,d);
    profile(group,edge,panel(.561,.188,.022),0,.264,.213,.027,.009);
    profile(group,inlay,surround(panel(.511,.149,.016),panel(.495,.133,.013)),0,.264,.250,.003,.001);
    profile(group,band,panel(.477,.120,.014),0,.264,.249,.016,.009);
    profile(group,mahogany,panel(.445,.089,.011),0,.264,.268,.006,.004);
    profile(group, edge, arch(.806,.432),0,2.315,-.217,.387,.012);
    profile(group, edge, arch(.700,.382),0,2.309,.205,.033,.007);
    profile(group, edge, arch(.668,.366),0,2.306,.245,.011,.003);
    mesh(group,new T.LatheGeometry([[0,0],[.032,0],[.032,.014],[.015,.022],[.024,.067],
      [.037,.096],[.022,.13],[.011,.153],[0,.168]].map(([x,y])=>new T.Vector2(x,y)),40),
      brass,0,2.442,.158);
    const trunk=turn(group,'Raised-panel glazed trunk door',0,1.014,.219);
    profile(trunk,edge,surround(panel(.516,1.157,.024),panel(.389,.896,.018)),0,0,0,.021,.008);
    profile(trunk,band,surround(panel(.493,1.134,.020),panel(.424,1.045,.017)),0,0,.022,.008,.004);
    profile(trunk,inlay,surround(panel(.437,.928,.023),panel(.426,.917,.019)),0,.048,.022,.004,.001);
    mesh(trunk,new T.ShapeGeometry(panel(.410,.918,.015)),glass,0,.048,.016,false);
    profile(trunk,mahogany,panel(.369,.064,.013),0,-.516,.023,.011,.006);
    for (const y of [-.414,.450]) hinge(trunk,-.246,y,.036);
    profile(trunk,brass,panel(.031,.056,.010),.229,0,.037,.005,.002);
    cylinder(trunk,dark,.229,.005,.044,.004,.003);
    box(trunk,dark,.229,-.001,.047,.004,.011,.002);
    const hoodDoor=turn(group,'Hinged glazed hood door',-.321,0,.366);
    const hood=turn(hoodDoor,'Bevelled arched glazing and pierced apron',.321,2.048,0);
    profile(hood,edge,surround(hoodOutline(.674,-.363,.251,.205),hoodOutline(.604,-.308,.25,.184)),
      0,0,0,.012,.006);
    profile(hood,band,surround(hoodOutline(.650,-.351,.251,.198),hoodOutline(.621,-.326,.25,.187)),
      0,0,.016,.006,.003);
    profile(hood,inlay,surround(hoodOutline(.622,-.324,.25,.186),hoodOutline(.613,-.316,.25,.183)),
      0,0,.018,.004,.001);
    mesh(hood,new T.ShapeGeometry(hoodOutline(.615,-.317,.25,.184)),glass,0,0,.012,false);
    const apron=panel(.392,.035,.012);
    for(let i=-5;i<=5;i++) {
      const cut=new T.Path(), x=i*.031;
      cut.moveTo(x-.011,0); cut.lineTo(x,.011); cut.lineTo(x+.011,0);
      cut.lineTo(x,-.011); cut.closePath();
      apron.holes.push(cut);
    }
    profile(hood,brass,apron,0,-.333,.024,.004,.0015);
    for(const y of [1.799,2.274]) hinge(hoodDoor,.003,y,.025);
    profile(hoodDoor,brass,panel(.026,.047,.009),.641,2.054,.027,.006,.002);
    mesh(hoodDoor,new T.SphereGeometry(.011,20,12),bright,.641,2.054,.044);
    return { group, hoodDoor };
  }
  function createDial(parent, brass, bright, steel) {
    const dial = turn(parent, 'Silvered dial and moon aperture', 0, 2.048, .307);
    const face = painted(768,768,c => {
      const grad = c.createRadialGradient(342,257,50,384,384,465);
      grad.addColorStop(0,'#ad834f'); grad.addColorStop(.62,'#c4a175'); grad.addColorStop(1,'#8f6737');
      c.fillStyle = grad; c.fillRect(0,0,768,768);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle='#d6cbbc'; c.beginPath(); c.arc(384,384,350,0,tau); c.fill();
      c.fillStyle='#b29262'; c.beginPath(); c.arc(384,384,244,0,tau); c.fill();
      for(let i=0;i<50;i++){
        c.strokeStyle=i%2?'rgba(83,58,26,.10)':'rgba(251,226,181,.16)';
        c.beginPath(); c.arc(384,384,140+i*2.04,0,tau); c.stroke();
      }
      for (const r of [350,334,316,252,244]) {
        c.lineWidth = r === 316 ? 1 : 3; c.strokeStyle = '#43311c';
        c.beginPath(); c.arc(384,384,r,0,tau); c.stroke();
      }
      for (let i = 0; i < 60; i++) {
        const a = i*tau/60 - Math.PI/2;
        c.lineWidth = i % 5 ? 1.6 : 4;
        c.beginPath(); c.moveTo(384+322*Math.cos(a),384+322*Math.sin(a));
        c.lineTo(384+349*Math.cos(a),384+349*Math.sin(a)); c.stroke();
      }
      c.fillStyle='#2a2118'; c.font='bold 55px Georgia';
      ['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'].forEach((s,i) => {
        const a = i*tau/12;
        c.fillText(s,384+283*Math.sin(a),386-283*Math.cos(a));
      });
      c.font='24px Georgia'; c.fillText('M I N E S T',384,431);
      c.font='15px Georgia'; c.fillText('E I G H T   D A Y S',384,459);
      c.fillStyle='#d8ccba'; c.beginPath(); c.arc(384,264,67,0,tau); c.fill();
      c.strokeStyle='#543c24'; c.lineWidth=2;
      for (const r of [66,57]) { c.beginPath(); c.arc(384,264,r,0,tau); c.stroke(); }
      for(let i=0;i<60;i++){
        const a=i*tau/60;
        const r=i%5?58:53;
        c.beginPath(); c.moveTo(384+r*Math.sin(a),264-r*Math.cos(a));
        c.lineTo(384+64*Math.sin(a),264-64*Math.cos(a)); c.stroke();
      }
      c.fillStyle='#352719'; c.font='15px Georgia';
      for(let i=0;i<4;i++){
        const a=i*tau/4;
        c.fillText(i?i*15:60,384+41*Math.sin(a),264-41*Math.cos(a));
      }
      for (const [x,y] of [[54,54],[714,54],[54,714],[714,714]]) {
        for (let i=0;i<7;i++) {
          const a=i*tau/7, dx=15*Math.cos(a), dy=15*Math.sin(a);
          c.fillStyle=i%2?'#d7ac61':'#bd8b43';
          c.strokeStyle='#69451f'; c.lineWidth=2;
          c.beginPath(); c.ellipse(x+dx,y+dy,24,8,a,0,tau); c.fill(); c.stroke();
        }
        c.fillStyle='#f0cf82'; c.beginPath(); c.arc(x,y,8,0,tau); c.fill();
      }
    });
    box(dial,brass,0,0,-.008,.605,.605,.016);
    mesh(dial,new T.PlaneGeometry(.579,.579),face,0,0,.002,false);
    const keys=[];
    for (const x of [-.12,.186]) {
      cylinder(dial,bright,x,-.083,.006,.013,.008);
      box(dial,steel,x,-.083,.012,.009,.009,.008);
      const key=turn(dial,'Removable winding crank',x,-.083,.019);
      cylinder(key,steel,0,0,.024,.007,.049);
      const arm=box(key,brass,0,.027,.048,.011,.062,.013);
      arm.name='Forged key crank';
      cylinder(key,brass,0,.054,.068,.009,.043);
      cylinder(key,steel,0,.054,.089,.012,.018);
      key.visible=false;
      keys.push(key);
    }
    const date = painted(256,512,c => {
      c.fillStyle='#d4c29e'; c.fillRect(0,0,256,512);
      c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#302316'; c.font='11px Georgia';
      for(let i=0;i<31;i++) c.fillText(i+1,128,(i+.5)*512/31);
    },{ metalness:.18 });
    date.map.repeat.set(.22,1/31);
    date.map.offset.x = .39;
    mesh(dial,new T.PlaneGeometry(.054,.030),date,0,-.115,.005,false);
    moldingFrame(dial,brass,0,-.115,.010,.064,.041,.006,.009);
    const moon = painted(512,512,c => {
      const sky=c.createRadialGradient(265,262,38,256,256,310);
      sky.addColorStop(0,'#385165'); sky.addColorStop(1,'#0e1726');
      c.fillStyle=sky; c.fillRect(0,0,512,512);
      c.fillStyle='#d8b572';
      for(let i=0;i<100;i++) {
        const x=(i*197)%510, y=(i*89+43)%509;
        c.fillRect(x,y,i%3+1,i%3+1);
      }
      for (const y of [86,426]) {
        const gold=c.createRadialGradient(232,y-22,7,256,y,57);
        gold.addColorStop(0,'#fbdda2'); gold.addColorStop(1,'#a57032');
        c.fillStyle=gold; c.beginPath(); c.arc(256,y,57,0,tau); c.fill();
        c.fillStyle='rgba(122,72,30,.40)';
        for(const [dx,dy,r] of [[-22,-16,12],[18,-26,8],[24,18,18],[-13,23,7]]) {
          c.beginPath(); c.arc(256+dx,y+dy,r,0,tau); c.fill();
        }
        c.strokeStyle='rgba(255,230,171,.54)'; c.lineWidth=2;
        c.beginPath(); c.arc(256,y,55,.65,4.4); c.stroke();
      }
    },{ metalness:.42, roughness:.52 });
    moon.map.center.set(.5,.5);
    const lunette = new T.Shape();
    lunette.moveTo(-.265,.288); lunette.lineTo(.265,.288);
    lunette.absellipse(0,.288,.265,.138,0,Math.PI,false);
    const geometry = new T.ShapeGeometry(lunette);
    const uv = geometry.getAttribute('uv'), pos = geometry.getAttribute('position');
    for(let i=0;i<uv.count;i++) uv.setXY(i,.5+pos.getX(i)/.56,.60+(pos.getY(i)-.288)/.46);
    mesh(dial,geometry,moon,0,0,.015,false);
    profile(dial,bright,surround(hoodOutline(.555,.286,.288,.147),hoodOutline(.529,.292,.293,.136)),
      0,0,.014,.004,.0015);
    for(const x of [-.159,.159]){
      const s = new T.Shape();
      s.moveTo(-.101,0); s.absellipse(0,0,.101,.038,0,Math.PI,false); s.closePath();
      profile(dial,brass,s,x,.287,.016,.006,.0015);
    }
    const seconds = turn(dial,'Subsidiary seconds hand',0,.090,.024);
    box(seconds,steel,0,.014,0,.0036,.069,.004);
    cylinder(seconds,bright,0,0,.004,.006,.005);
    const hour = turn(dial,'Hour hand',0,0,.020);
    const minute = turn(dial,'Minute hand',0,0,.027);
    for (const [hand, length, width] of [[hour,.162,.017],[minute,.219,.010]]) {
      const s = new T.Shape();
      s.moveTo(-width,-.035); s.lineTo(width,-.035); s.lineTo(width,length*.7);
      s.lineTo(width*1.6,length*.74); s.lineTo(0,length); s.lineTo(-width*1.6,length*.74);
      s.lineTo(-width,length*.7); s.closePath();
      profile(hand,steel,s,0,0,0,.004,.001);
    }
    cylinder(dial,bright,0,0,.036,.014,.010);
    return { dial, hour, minute, seconds, moon: moon.map, date: date.map, keys };
  }

  function wheelShape(teeth, module, open, rake) {
    const pitch = teeth * module / 2;
    const root = pitch - module * 1.05, tip = pitch + module * .89;
    const base = pitch * Math.cos(Math.PI / 9);
    const involute = r => {
      const roll = Math.acos(Math.min(1,base / r));
      return Math.tan(roll) - roll;
    };
    const shape = new T.Shape();
    const point = (r,a,first) => shape[first ? 'moveTo' : 'lineTo'](r*Math.cos(a),r*Math.sin(a));
    for (let i=0; i<teeth; i++) {
      const a = i*tau/teeth, half = Math.PI / (2*teeth);
      point(root,a-half*1.6,i===0);
      for(let j=0;j<=3;j++) {
        const r = root+(tip-root)*j/3, flank = half+involute(pitch)-involute(r);
        point(r,a-flank+rake*j/3,false);
      }
      for(let j=3;j>=0;j--) {
        const r = root+(tip-root)*j/3, flank = half+involute(pitch)-involute(r);
        point(r,a+flank+rake*j/3,false);
      }
      point(root,a+half*1.6,false);
    }
    shape.closePath();
    if (open) for (let i=0;i<4;i++) {
      const start=i*tau/4+.16, end=(i+1)*tau/4-.16;
      const hole = new T.Path(), inner = root*.30, outer = root*.79;
      hole.absarc(0,0,outer,start,end,false);
      hole.lineTo(inner*Math.cos(end),inner*Math.sin(end));
      hole.absarc(0,0,inner,end,start,true);
      hole.closePath(); shape.holes.push(hole);
    }
    return shape;
  }

  function createLongcase(parent) {
    const brass = material(0xa46c30,.96,.39);
    const bright = material(0xddad60,.96,.28);
    const steel = material(0x253b57,.84,.27);
    const nickel = material(0xabb1ac,.93,.31);
    const dark = material(0x3f2517,.78,.52);
    const forgedIron = material(0x323842,.78,.55);
    const castBronze = material(0xad6431,.93,.40);
    const fileMarks = painted(256,256,c => {
      c.fillStyle='#736d65'; c.fillRect(0,0,256,256);
      for(let i=0;i<340;i++) {
        const y=i*47%256;
        c.strokeStyle=i%3?'rgba(219,199,166,.23)':'rgba(41,38,36,.37)';
        c.lineWidth=.5+i%3*.43;
        c.beginPath(); c.moveTo(0,y); c.lineTo(256,y+(i%11)-5); c.stroke();
      }
    }).map;
    const castTexture=painted(128,128,c=>{
      const image=c.createImageData(128,128);
      for(let i=0;i<128*128;i++){
        const v=128+Math.round(21*Math.sin(i*17.23)+14*Math.cos(i*i*.016));
        image.data.set([v,v,v,255],i*4);
      }
      c.putImageData(image,0,0);
    }).map;
    castBronze.bumpMap=castTexture;
    castBronze.bumpScale=.0016;
    const filed = brass.clone();
    for(const mat of [filed,forgedIron]){
      mat.bumpMap=fileMarks;
      mat.bumpScale=.0018;
    }
    const cord = material(0xa18b65,.1,.8);
    const {group:frame,hoodDoor} = createCase(parent,brass,bright,dark);
    const face = createDial(parent,brass,bright,steel);
    const m = turn(parent,'Eight-day movement',0,2.048,0);
    m.scale.setScalar(.15);
    const structures = turn(m,'Plate and four turned pillars',0,0,0);
    const plate = new T.Shape();
    for (const [i,[x,y]] of [[-1.95,-1.02],[1.95,-1.02],[2.05,-.92],[2.05,1.20],
      [1.95,1.32],[-1.95,1.32],[-2.05,1.22],[-2.05,-.92]].entries()) {
      plate[i ? 'lineTo' : 'moveTo'](x,y);
    }
    plate.closePath();
    profile(structures,brass,plate,0,0,-.94,.10,.025).name = 'Solid rear movement plate';
    const plaque = painted(480,100,c => {
      c.fillStyle='#4e3320'; c.fillRect(0,0,480,100);
      c.strokeStyle='#c29660'; c.lineWidth=3; c.strokeRect(5,5,470,90);
      c.textAlign='center'; c.fillStyle='#deb679'; c.font='37px Georgia'; c.fillText('M I N E S T',240,47);
      c.font='15px Georgia'; c.fillText('E I G H T  D A Y   •   N º  0 0 1',240,73);
    },{metalness:.52});
    box(structures,brass,0,1.166,-.801,1.30,.279,.061);
    mesh(structures,new T.PlaneGeometry(1.26,.263),plaque,0,1.166,-.768,false).name='Engraved maker’s plate';
    for (const x of [-1.89,1.89]) for (const y of [-.88,1.17]) {
      cylinder(structures,brass,x,y,-.24,.083,1.25);
      for(const z of [-.77,-.56,.12,.41]) cylinder(structures,bright,x,y,z,.124,.07);
      cylinder(structures,steel,x,y,.48,.074,.06);
      box(structures,nickel,x,y,.514,.082,.014,.006);
    }
    const module = .018;
    const arbors = [];
    function arbor(name,x,y) {
      const g = turn(m,name,x,y,0);
      arbors.push(g);
      cylinder(g,nickel,0,0,-.18,.033,1.63);
      return g;
    }
    function gear(g,teeth,z,open=true,mod=module,phase=0,rake=0) {
      const item = profile(g,open ? bright : steel,wheelShape(teeth,mod,open,rake),0,0,z,
        open ? .036 : .091,open ? mod*.15 : mod*.12);
      item.name = open ? 'Crossed wheel • '+teeth+' teeth' : 'Hardened pinion • '+teeth+' leaves';
      item.rotation.z = phase;
      cylinder(g,brass,0,0,z+.064,teeth*mod*(open?.118:.20),.08);
      return item;
    }
    function link(g,n,pin,dir,name,z) {
      const x=g.position.x + (n+pin)*module/2*Math.cos(dir);
      const y=g.position.y + (n+pin)*module/2*Math.sin(dir);
      const follower=arbor(name,x,y);
      gear(g,n,z,true,module,dir);
      gear(follower,pin,z-.024,false,module,dir+Math.PI/pin);
      return follower;
    }
    function drum(g) {
      const barrel=turn(g,'Winding drum',0,0,0);
      cylinder(barrel,brass,0,0,-.59,.105,.37);
      for(let i=0;i<20;i++) molding(barrel,cord,0,0,-.753+i*.017,.107,.010);
      for(const z of [-.77,-.40]) cylinder(barrel,bright,0,0,z,.162,.034);
      gear(barrel,24,-.366,false,.012).name='24-tooth winding ratchet';
      rod(g,forgedIron,[.17,.13,-.30],[.125,.041,-.30],.020);
      return barrel;
    }
    const center = arbor('Going • centre wheel',0,0);
    const great = arbor('Going • great wheel and cable drum',-.80,-Math.sqrt(.972**2-.8**2));
    const goingDrum=drum(great);
    const greatLine=Math.atan2(-great.position.y,-great.position.x);
    gear(great,96,-.31,true,module,greatLine);
    gear(center,12,-.334,false,module,greatLine+Math.PI/12);
    const third = link(center,64,8,1.99,'Going • third wheel',-.03);
    const escape = link(third,60,8,.50,'Going • escape wheel',.26);
    gear(escape,30,.56,true,.017,0,.032);

    const strikeGreat = arbor('Strike • great wheel and cable drum',1.24,-.55);
    const strikeDrum=drum(strikeGreat);
    const pin = link(strikeGreat,72,12,1.69,'Strike • pin wheel',-.30);
    const pallet = link(pin,48,6,2.43,'Strike • pallet wheel',.0);
    const warning = link(pallet,44,8,.03,'Strike • warning wheel',.30);
    const fly = link(warning,36,8,2.36,'Strike • fan fly',.59);
    cylinder(pin,brass,0,0,.43,.30,.046);
    molding(pin,bright,0,0,.47,.27,.014);
    for(let i=0;i<8;i++){
      const a=(i+.70)*tau/8;
      cylinder(pin,nickel,.264*Math.cos(a),.264*Math.sin(a),.52,.026,.125);
    }
    box(fly,nickel,0,0,.50,.58,.042,.040);
    for(const x of [-.29,.29]) box(fly,bright,x,.063,.50,.27,.175,.023);
    cylinder(warning,bright,0,0,.44,.144,.042);
    cylinder(warning,steel,.103,0,.49,.023,.126);

    const bridge = turn(m,'Cutaway front plate bearings',0,0,0);
    for (const side of [-1,1]) {
      const section=new T.Shape();
      section.moveTo(0,-1.02); section.lineTo(.31,-1.02); section.lineTo(.31,1.32);
      section.lineTo(.04,1.32); section.lineTo(-.02,1.24); section.lineTo(.08,.86);
      section.lineTo(0,.28); section.lineTo(.09,-.18); section.lineTo(-.04,-.81); section.closePath();
      profile(bridge,brass,section,side===1?1.77:-1.77,0,.45,.07,.016).scale.x=side;
      for(const y of [-.88,1.17]){
        cylinder(bridge,steel,side*1.89,y,.539,.086,.036);
        box(bridge,nickel,side*1.89,y,.559,.102,.014,.007);
      }
    }
    rod(bridge,brass,[-1.84,-.90,.45],[-1.20,-.90,.45],.05);
    rod(bridge,brass,[1.20,-.90,.45],[1.84,-.90,.45],.05);
    const ax = escape.position.x, ay = escape.position.y+.29;
    for(const g of arbors){
      const {x,y}=g.position;
      cylinder(structures,dark,x,y,-.81,.11,.03);
      cylinder(structures,bright,x,y,-.783,.074,.021);
      molding(structures,brass,x,y,-.768,.049,.010);
    }
    for(const [x,y,z,side] of [[ax,ay,.84,-1],[fly.position.x,fly.position.y,.63,1],
      [great.position.x,great.position.y,.41,-1],[strikeGreat.position.x,strikeGreat.position.y,.41,1]]) {
      const stop=side*1.89;
      rod(bridge,brass,[stop,y,z],[x,y,z],.060);
      cylinder(bridge,brass,x,y,z,.133,.074);
      molding(bridge,bright,x,y,z+.041,.073,.013);
      cylinder(bridge,dark,x,y,z+.041,.047,.018);
      cylinder(bridge,nickel,x,y,z+.057,.030,.043);
    }
    for(const g of [great,strikeGreat]){
      box(g,nickel,0,0,1.04,.098,.098,.54).name='Winding square';
      molding(bridge,brass,g.position.x,g.position.y,.79,.082,.013);
    }
    const anchor = turn(m,'Recoil anchor and crutch',ax,ay,.68);
    const anchorShape=new T.Shape();
    anchorShape.moveTo(-.283,-.21);
    anchorShape.quadraticCurveTo(-.19,.06,0,.071);
    anchorShape.quadraticCurveTo(.19,.06,.283,-.21);
    anchorShape.lineTo(.237,-.248);
    anchorShape.quadraticCurveTo(.13,.016,0,-.005);
    anchorShape.quadraticCurveTo(-.13,.016,-.224,-.245);
    anchorShape.closePath();
    profile(anchor,nickel,anchorShape,0,0,-.08,.045,.009);
    rod(anchor,steel,[0,0,-.17],[0,-1.84,-.20],.030);
    rod(anchor,nickel,[-.084,-1.84,-.20],[.084,-1.84,-.20],.037);
    const pendulum=turn(m,'Seconds pendulum and suspension spring',ax,ay,-.52);
    box(structures,nickel,ax,ay+.14,-.53,.072,.28,.028);
    rod(pendulum,nickel,[0,0,0],[0,-6.626,0],.033);
    cylinder(pendulum,brass,0,-6.626,0,.596,.13,.54);
    cylinder(pendulum,bright,0,-6.626,.075,.475,.043);
    molding(pendulum,brass,0,-6.626,.104,.425,.022);
    const rating=mesh(pendulum,new T.CylinderGeometry(.082,.082,.092,28),brass,0,-7.27,0);
    rating.name='Pendulum regulator';
    const weights=[];
    for(const g of [great,strikeGreat]){
      const x=g.position.x-.098;
      const pulley=turn(m,'Cable pulley and driving weight',x,-3.05,-.60);
      cylinder(pulley,brass,0,0,.07,.17,.12);
      molding(pulley,nickel,0,0,.02,.163,.017);
      rod(pulley,nickel,[0,-.10,0],[0,-.35,0],.026);
      mesh(pulley,new T.CylinderGeometry(.209,.209,.96,40),brass,0,-.82,0);
      for(const y of [-.35,-1.29]) mesh(pulley,new T.CylinderGeometry(.224,.224,.064,40),bright,0,y,0);
      const lines=[-.12,.12].map(offset=>mesh(m,new T.CylinderGeometry(.012,.012,1,8),cord,x+offset,0,-.60));
      weights.push({g,pulley,lines});
    }

    const motion = turn(m,'Dial motion work',0,0,0);
    const intermediate = turn(motion,'Minute wheel and pinion',-.432,0,0);
    const sleeve = turn(motion,'Hour wheel on cannon-pinion sleeve',0,0,0);
    const cannon = turn(motion,'Cannon pinion',0,0,0);
    gear(cannon,12,1.025,false,.018,Math.PI);
    gear(intermediate,36,1.048,true,.018,Math.PI/36);
    gear(intermediate,10,1.28,false,.01728);
    gear(sleeve,40,1.30,true,.01728,Math.PI+Math.PI/40);
    cylinder(cannon,nickel,0,0,1.53,.037,.89);
    cylinder(sleeve,brass,0,0,1.41,.085,.24);
    const snail = turn(sleeve,'12-step hour snail',0,0,1.43);
    const rack = turn(m,'Falling rack and tail',.25,.86,1.46);
    const rackPitch=.028, footRadius=.026;
    const foot=new T.Vector2(.17,-.85);
    const steps=Array.from({length:12},(_,i)=>{
      const hour=i+1;
      const contact=foot.clone().rotateAround(new T.Vector2(),-hour*rackPitch)
        .add(new T.Vector2(rack.position.x,rack.position.y));
      return { angle: Math.atan2(contact.y,contact.x)+hour*tau/12, radius: contact.length()-footRadius };
    });
    const snailShape = new T.Shape();
    for(let i=0;i<steps.length;i++){
      const {angle,radius}=steps[i];
      const before=i ? steps[i-1].angle : steps.at(-1).angle-tau;
      const after=i+1<steps.length ? steps[i+1].angle : steps[0].angle+tau;
      snailShape.absarc(0,0,radius,(before+angle)/2,(angle+after)/2,false);
    }
    snailShape.closePath();
    const snailMetal=filed.clone();
    snailMetal.color.copy(dark.color);
    profile(snail,snailMetal,snailShape,0,0,0,.072,0);
    const rackShape=new T.Shape();
    rackShape.moveTo(0,0);
    rackShape.quadraticCurveTo(.38,.28,.87,.11);
    for(let i=0;i<12;i++){
      const a=-.04-i*rackPitch;
      for(const [r,d] of [[.88,.23],[.96,0],[.96,-.64],[.88,-.79]])
        rackShape.lineTo(r*Math.cos(a+d*rackPitch),r*Math.sin(a+d*rackPitch));
    }
    rackShape.quadraticCurveTo(.28,-.45,0,0);
    const rackOpening=new T.Path();
    rackOpening.absellipse(.48,-.045,.24,.104,-.04,Math.PI*2-.04,true,-.06);
    rackShape.holes.push(rackOpening);
    profile(rack,filed,rackShape,0,0,0,.061,.008);
    rod(rack,nickel,[0,-.037,0],[foot.x,foot.y,0],.023);
    mesh(rack,new T.SphereGeometry(footRadius,20,12),nickel,foot.x,foot.y,0).name='Rack tail contact shoe';
    const gathering=turn(pallet,'Gathering pallet',0,0,1.53);
    cylinder(gathering,steel,0,0,0,.072,.06);
    box(gathering,nickel,.091,0,0,.19,.048,.077);
    box(gathering,nickel,.19,.042,0,.06,.090,.077);
    const hook=turn(m,'Pivoted rack hook',1.38,.98,1.61);
    rod(hook,steel,[0,0,0],[-.23,-.30,0],.033);
    rod(hook,nickel,[-.23,-.30,0],[-.30,-.27,0],.028);
    const lever=turn(m,'Warning and locking lever',1.69,1.03,.89);
    rod(lever,steel,[0,0,0],[-.34,-.36,0],.032);
    rod(lever,nickel,[-.34,-.36,0],[-.47,-.33,0],.024);
    const hammer=turn(m,'Hammer and pin-lift tail',1.662,.60,.59);
    rod(hammer,forgedIron,[0,0,0],[-.065,-.401,-.034],.028);
    rod(hammer,forgedIron,[0,0,0],[.323,.469,-.25],.036);
    cylinder(hammer,forgedIron,.323,.469,-.25,.086,.111);
    const bell=mesh(m,new T.LatheGeometry([
      [0,.39],[.09,.39],[.135,.33],[.19,.30],[.28,.25],[.36,.14],[.415,0],
      [.429,0],[.428,.063],[.375,.195],[.295,.29],[.18,.355],[.12,.42],[0,.42]
    ].map(([x,y])=>new T.Vector2(x,y)),64),castBronze,1.66,1.069,-.02);
    bell.name='Cast bronze strike bell';
    rod(m,nickel,[1.66,1.07,-.02],[1.66,1.54,-.02],.040);
    molding(m,brass,1.66,1.085,-.02,.415,.020).rotation.x=Math.PI/2;
    const city = turn(m,'Miniature houses on the seatboard',0,-1.46,.29);
    box(city,dark,0,-.035,-.10,4.12,.08,1.75);
    const glazing = material(0xc98d42,.15,.51,{ emissive: 0xa75e26, emissiveIntensity:.45 });
    for(let i=0;i<27;i++) {
      const x=(i%9-4)*.40+(i%2)*.06,z=.29-Math.floor(i/9)*.26,h=.056+(i*19%7)*.015;
      box(city,i%3?dark:brass,x,h/2,z,.135,h,.116);
      const roof=mesh(city,new T.ConeGeometry(.105,.056,4),steel,x,h+.025,z);
      roof.rotation.y=Math.PI/4;
      for(const dx of [-.035,.035]) box(city,glazing,x+dx,h*.64,z+.059,.023,.032,.006);
    }
    const startClock=2*3600+3594;
    const strikePeriod=1.18, warningTime=.85, impact=.70;
    const hourCount = hour => hour % 12 || 12;
    const clamp = n => Math.max(0,Math.min(1,n));
    const ease = n => n*n*(3-2*n);
    const goingSecondsPerTurn=8*3600, strikeBlowsPerTurn=48, full=24;
    const reserve=[8,7], winding=[0,0];
    let lastTime=0, clockTime=0, stoppedAt=0;
    let nextHour=Math.floor(startClock/3600)+1;
    let event, queuedDemo, strikes=0, delivered=0, lockTime=0;
    function release(time,count,automatic=false) {
      event={last:time,age:0,count,automatic};
      delivered=0;
    }
    function updateStrike(time, before, onBlow) {
      for (;;) {
        const due=nextHour*3600-startClock-warningTime;
        if (!event && clockTime>=due) {
          release(Math.max(lastTime+Math.max(0,due-before),lockTime),hourCount(nextHour++),true);
        }
        if (!event || event.last>time) break;
        const end=warningTime+event.count*strikePeriod;
        const cost=event.count/(strikeBlowsPerTurn*end);
        const elapsed=Math.min(time-event.last,end-event.age,reserve[1]/cost);
        reserve[1]=Math.max(0,reserve[1]-elapsed*cost);
        event.age+=elapsed;
        if (end-event.age>1e-9) {
          event.last=time;
          break;
        }
        for (;delivered<event.count;delivered++) onBlow?.(delivered+1,event.count);
        strikes+=event.count;
        lockTime=event.last+elapsed;
        event=null;
        if (queuedDemo) {
          const atPlayback=Math.min(clockTime,before+Math.max(0,lockTime-lastTime));
          release(lockTime,hourCount(Math.floor((startClock+atPlayback)/3600)));
          queuedDemo=false;
        }
      }
      const age=event?.age ?? 0;
      const warningProgress=event ? clamp(age/warningTime) : 0;
      const progress=Math.max(0,(age-warningTime)/strikePeriod);
      const cycle=progress%1;
      const count=event?.count ?? 0;
      const blows=Math.min(count,Math.floor(progress+(1-impact)));
      for (;delivered<blows;delivered++) onBlow?.(delivered+1,count);
      const advance=progress + .10*warningProgress*(1-clamp(progress/.22));
      pin.rotation.z=-tau*(strikes+advance)/8;
      strikeGreat.rotation.z=-pin.rotation.z*12/72;
      pallet.rotation.z=-pin.rotation.z*48/6;
      warning.rotation.z=-pallet.rotation.z*44/8;
      fly.rotation.z=-warning.rotation.z*36/8;
      const lifting=ease(clamp((cycle-.22)/.31));
      const falling=ease(clamp((cycle-.59)/(impact-.59)));
      hammer.rotation.z=-.37*lifting*(1-falling);
      const gathered=Math.floor(progress)+ease(clamp((cycle-.79)/.20));
      rack.rotation.z=-rackPitch*(count-gathered)*ease(clamp((warningProgress-.69)/.31));
      hook.rotation.z=event ? .21*(1-clamp((warningProgress-.84)/.16))*ease(warningProgress) : 0;
      lever.rotation.z=event ? -.23*ease(warningProgress)*(1-ease(clamp((progress-count+.24)/.24))) : 0;
      return { active: Boolean(event), count, blows: event ? delivered : 0,
        phase: !event ? 'locked' : reserve[1]<=0 ? 'stalled' : age<warningTime ? 'warning' : 'striking' };
    }
    function update(time, onBlow) {
      const before=clockTime;
      const running=Math.min(time-lastTime,reserve[0]*goingSecondsPerTurn);
      clockTime+=running;
      reserve[0]=Math.max(0,reserve[0]-running/goingSecondsPerTurn);
      if (reserve[0]>0 || running>0) stoppedAt=lastTime+running;
      const beat = Math.floor(clockTime), f = clockTime-beat;
      const step = Math.min(f/.105,1);
      const escapeTurns = (beat+step*step*(3-2*step))/60 - .0018*Math.sin(f*Math.PI);
      escape.rotation.z = -tau*escapeTurns;
      third.rotation.z = -escape.rotation.z * 8/60;
      center.rotation.z = -third.rotation.z * 8/64;
      great.rotation.z = -center.rotation.z * 12/96;
      const timeOfDay = startClock + clockTime;
      cannon.rotation.z = face.minute.rotation.z = -tau * timeOfDay/3600;
      intermediate.rotation.z = -cannon.rotation.z/3;
      sleeve.rotation.z = face.hour.rotation.z = -tau * timeOfDay/(12*3600);
      face.seconds.rotation.z = escape.rotation.z - tau*(startClock%60)/60;
      face.moon.rotation = .14 - tau * timeOfDay / (59 * 86400);
      face.date.offset.y = (30-Math.floor(timeOfDay/86400)%31)/31;
      const coasting=Math.max(0,time-stoppedAt);
      const swing=Math.sin(Math.PI*(clockTime+coasting))*Math.exp(-coasting/2.2);
      pendulum.rotation.z = .037*swing;
      anchor.rotation.z = -.135*swing;
      const strikeState=updateStrike(time,before,onBlow);
      lastTime=time;
      for(const [i,{g,pulley,lines}] of weights.entries()){
        pulley.position.y=-6.28+reserve[i]/full*4.24;
        lines.forEach(line => {
          const high=g.position.y;
          line.scale.y = high-pulley.position.y;
          line.position.y = (high+pulley.position.y)/2;
        });
      }
      return strikeState;
    }
    return {
      frame, face, hoodDoor, movement: m, update,
      levels: () => reserve.map(turns=>turns/full),
      wind(train, radians) {
        const turns=Math.min(Math.max(0,radians)/tau,full-reserve[train]);
        reserve[train]+=turns;
        const previous=winding[train];
        winding[train]+=turns;
        (train ? strikeDrum : goingDrum).rotation.z = -tau*winding[train];
        return Math.floor(winding[train]*24)-Math.floor(previous*24);
      },
      demo(time) {
        const count=hourCount(Math.floor((startClock+clockTime)/3600));
        if (!event) release(time,count);
        else if (event.automatic) queuedDemo=true;
      }
    };
  }
  root.ClockLongcase = { createLongcase, material, mesh, box };
})(window);
