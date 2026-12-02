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
  const dialHeight=1.884, dialScale=.305/.605;
  function texture(name, srgb=false, onLoad) {
    if (!root.Image) return;
    const map=new T.TextureLoader().load('assets/'+name,onLoad);
    if (srgb) map.encoding=T.sRGBEncoding;
    map.anisotropy=4;
    return map;
  }
  function createCase(parent, brass, bright, dark) {
    const group=turn(parent,'Figured mahogany longcase',0,0,0);
    const mobile=root.matchMedia?.('(max-width: 760px), (pointer: coarse)').matches;
    const veneer=material(0x4a2014,0,.58,{clearcoat:.72,clearcoatRoughness:.17,envMapIntensity:.8});
    const cross=veneer.clone();
    function applyVeneer(name,map) {
      veneer[name]=map;
      cross[name]=map.clone();
      cross[name].rotation=Math.PI/2;
      cross[name].center.set(.5,.5);
      cross[name].needsUpdate=true;
      veneer.needsUpdate=cross.needsUpdate=true;
    }
    texture(mobile?'veneer-mobile.jpg':'veneer.jpg',true,map=>{
      applyVeneer('map',map);
      veneer.color.setRGB(.30,.215,.175);
      cross.color.copy(veneer.color);
    });
    texture('veneer-roughness.jpg',false,map=>applyVeneer('roughnessMap',map));
    const edge=material(0x35170f,0,.5,{clearcoat:.7,clearcoatRoughness:.18,envMapIntensity:.8});
    const inlay=material(0xb28a52,.02,.5,{clearcoat:.6,clearcoatRoughness:.2});
    const cloth=material(0x24120f,0,.96);
    const glass=material(0xe7eef2,.10,.12,{
      transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.4
    });
    function facing(parent,mat,shape,x,y,z,depth,bevel) {
      const item=profile(parent,mat,shape,x,y,z,depth,bevel);
      if(mat!==veneer && mat!==cross) return item;
      const g=item.geometry, uv=g.attributes.uv, pos=g.attributes.position;
      g.computeBoundingBox();
      const {min,max}=g.boundingBox;
      for(let i=0;i<uv.count;i++) uv.setXY(i,(pos.getX(i)-min.x)/(max.x-min.x),
        (pos.getY(i)-min.y)/(max.y-min.y));
      return item;
    }
    function mould(y,w,d,h) {
      for(const [height,width,depth,mat] of [[-.43,.92,.95,edge],[-.27,.97,.98,veneer],
        [-.04,1,1,cross],[.20,.97,.98,edge],[.39,.91,.93,veneer]]) {
        facing(group,mat,panel(w*width,d*depth,.019),0,y+h*height,.008,h*.19,.003).rotation.x=Math.PI/2;
      }
    }
    function fret(parent,x,y,z,scale=1) {
      const frame=panel(.102,.101,.022);
      for (let i=0;i<5;i++) for (let j=0;j<5;j++) {
        const px=(i-2)*.016,py=(j-2)*.016;
        if (Math.abs(i-2)+Math.abs(j-2)>3) continue;
        const cut=new T.Path();
        cut.absellipse(px,py,.006,.007,0,tau,true,(i+j)*Math.PI/4);
        frame.holes.push(cut);
      }
      const inset=turn(parent,'Pierced sound fret',x,y,z);
      inset.scale.setScalar(scale);
      facing(inset,cloth,panel(.101,.100,.022),0,0,-.006,.002,.001);
      facing(inset,bright,frame,0,0,0,.003,.0013);
    }
    box(group,veneer,0,1.08,-.099,.344,1.25,.049);
    for (const side of [-1,1]) {
      box(group,veneer,side*.155,1.097,.007,.049,1.159,.215);
      box(group,cross,side*.181,1.100,.116,.018,1.138,.024);
      const foot=new T.Shape();
      foot.moveTo(.286,0); foot.lineTo(.254,0); foot.quadraticCurveTo(.246,.059,.202,.058);
      foot.lineTo(.161,.057); foot.lineTo(.161,.085); foot.lineTo(.275,.085); foot.closePath();
      for(const z of [-.095,.099]) facing(group,edge,foot,0,0,z,.029,.004).scale.x=side;
    }
    box(group,veneer,0,.336,-.006,.467,.395,.234);
    facing(group,edge,panel(.445,.364,.013),0,.341,.119,.009,.004);
    facing(group,veneer,surround(panel(.431,.351,.016),panel(.402,.325,.015)),0,.341,.131,.007,.003);
    facing(group,veneer,panel(.387,.308,.012),0,.341,.136,.006,.004);
    for(const [y,w,d,h] of [[.082,.572,.281,.032],[.119,.548,.271,.045],[.171,.510,.252,.045],
      [.546,.479,.241,.036],[.584,.438,.235,.057],[1.636,.439,.257,.062],[1.681,.505,.272,.031],
      [2.136,.527,.268,.039]]) mould(y,w,d,h);
    const trunkDoor=turn(group,'Hinged trunk door',.178,.625,.150);
    const door=turn(trunkDoor,'Solid break-arch trunk door',-.178,0,-.032);
    const trunkShape=(w,b,s,r)=>hoodOutline(w,b,s,r);
    facing(door,edge,trunkShape(.359,0,.908,.116),0,0,0,.016,.005);
    facing(door,cross,surround(trunkShape(.332,.014,.905,.103),trunkShape(.310,.028,.902,.095)),0,0,.018,.006,.002);
    facing(door,inlay,surround(trunkShape(.310,.028,.902,.095),trunkShape(.302,.034,.901,.091)),0,0,.019,.004,.001);
    facing(door,veneer,trunkShape(.298,.038,.899,.089),0,0,.019,.008,.004);
    for(const y of [.18,.82]) {
      box(door,dark,.175,y,.026,.013,.039,.006);
      mesh(door,new T.CylinderGeometry(.0035,.0035,.045,16),bright,.178,y,.032);
    }
    facing(door,brass,panel(.021,.038,.008),-.142,.47,.031,.003,.001);
    cylinder(door,dark,-.142,.475,.035,.003,.002);
    box(door,dark,-.142,.471,.036,.003,.008,.001);
    box(group,veneer,0,1.903,-.119,.455,.426,.036);
    for(const side of [-1,1]) {
      const x=side*.218;
      box(group,edge,x,1.889,-.031,.040,.402,.160);
      box(group,glass,x,1.899,.002,.041,.240,.144);
      const panelGroup=turn(group,'Side sound fret',side*.244,1.927,-.009);
      panelGroup.rotation.y=side*Math.PI/2;
      fret(panelGroup,0,0,0,1.17);
      mesh(group,new T.CylinderGeometry(.017,.022,.386,40),veneer,x,1.906,.136);
      for(let i=0;i<16;i++) {
        const a=i*tau/16, cx=x+.019*Math.cos(a), z=.136+.019*Math.sin(a);
        rod(group,edge,[cx,1.722,z],[cx,2.092,z],.0019);
        rod(group,brass,[cx,1.730,z],[cx,1.839,z],.0013);
      }
      for(const y of [1.718,2.104]) {
        mesh(group,new T.LatheGeometry([[0,-.016],[.022,-.016],[.027,-.01],[.021,-.003],
          [.027,.005],[.028,.011],[.02,.016],[0,.016]].map(([u,v])=>new T.Vector2(u,v)),32),brass,x,y,.136);
      }
    }
    const crest=new T.Shape();
    crest.moveTo(-.246,-.013); crest.lineTo(.246,-.013); crest.lineTo(.227,.032);
    crest.bezierCurveTo(.144,.076,.097,.071,.077,.232);
    crest.bezierCurveTo(.050,.274,-.050,.274,-.077,.232);
    crest.bezierCurveTo(-.097,.071,-.144,.076,-.227,.032); crest.closePath();
    facing(group,edge,crest,0,2.167,-.086,.218,.006);
    facing(group,veneer,crest,0,2.167,.132,.005,.003);
    const forehead=hoodOutline(.416,-.065,0,.138);
    facing(group,cross,surround(forehead,hoodOutline(.382,-.060,0,.118)),0,2.052,.139,.012,.003);
    fret(group,0,2.319,.144,.88);
    for(const [x,y] of [[0,2.404],[-.203,2.168],[.203,2.168]]) {
      mesh(group,new T.LatheGeometry([[0,0],[.027,0],[.028,.012],[.013,.021],[.011,.031],
        [.022,.044],[.030,.060],[.026,.079],[.014,.089],[.006,.094],[.003,.164],[0,.185]]
        .map(([u,v])=>new T.Vector2(u,v)),40),bright,x,y,.121);
    }
    const hoodDoor=turn(group,'Hinged glazed hood door',.194,0,.178);
    const hood=turn(hoodDoor,'Bevelled arched glazing',-.194,dialHeight,0);
    const outer=hoodOutline(.391,-.192,.147,.123), inner=hoodOutline(.322,-.161,.147,.083);
    facing(hood,veneer,surround(outer,inner),0,0,0,.011,.004);
    facing(hood,inlay,surround(hoodOutline(.346,-.171,.148,.095),hoodOutline(.332,-.164,.148,.087)),
      0,0,.012,.002,.0015);
    mesh(hood,new T.ShapeGeometry(hoodOutline(.328,-.164,.147,.087)),glass,0,0,.007,false);
    for(const y of [dialHeight-.128,dialHeight+.113]) {
      box(hoodDoor,brass,-.004,y,.013,.018,.025,.005);
      mesh(hoodDoor,new T.CylinderGeometry(.004,.004,.030,16),bright,0,y,.017);
    }
    facing(hood,brass,panel(.012,.022,.004),-.179,-.017,.010,.003,.001);
    cylinder(hood,dark,-.179,-.017,.016,.0025,.002);
    return {group,hoodDoor,trunkDoor};
  }
  function createDial(parent, brass, bright, steel) {
    const dial = turn(parent, 'Silvered Ellicott dial and strike/silent arch', 0, dialHeight, .160);
    dial.scale.setScalar(dialScale);
    const face = painted(768,768,c => {
      const grad = c.createRadialGradient(342,257,50,384,384,465);
      grad.addColorStop(0,'#ad834f'); grad.addColorStop(.62,'#c4a175'); grad.addColorStop(1,'#8f6737');
      c.fillStyle = grad; c.fillRect(0,0,768,768);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle='#c7c2b3'; c.beginPath(); c.arc(384,384,350,0,tau); c.fill();
      c.fillStyle='#b5a571'; c.beginPath(); c.arc(384,384,244,0,tau); c.fill();
      for(let i=0;i<6000;i++){
        const a=i*2.39996323,r=244*Math.sqrt((i+.5)/6000);
        c.fillStyle=i%3?'rgba(72,52,23,.13)':'rgba(251,230,171,.43)';
        c.fillRect(384+r*Math.cos(a),384+r*Math.sin(a),1.7,1.4);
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
      c.font='italic 23px Georgia'; c.fillText('John Ellicott',384,430);
      c.font='17px Georgia'; c.fillText('LONDON',384,456);
      c.font='16px Georgia';
      for(let i=1;i<=12;i++){
        const a=i*tau/12;
        c.fillText(i*5,384+361*Math.sin(a),384-361*Math.cos(a));
      }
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
    },{metalness:.24,roughness:.67,envMapIntensity:.42});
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
    const crown=hoodOutline(.605,.296,.297,.147);
    profile(dial,brass,crown,0,0,-.008,.017,.004);
    const selector=painted(512,512,c=>{
      c.fillStyle='#b9b5a3'; c.fillRect(0,0,512,512);
      const halo=c.createRadialGradient(208,190,30,256,256,256);
      halo.addColorStop(0,'#d4cfbf'); halo.addColorStop(1,'#92867a');
      c.fillStyle=halo; c.fillRect(0,0,512,512);
      c.strokeStyle='#4f493f'; c.lineWidth=3;
      for(const rad of [218,228]) { c.beginPath(); c.arc(256,256,rad,0,tau); c.stroke(); }
      c.fillStyle='#383027'; c.textAlign='center'; c.font='43px Georgia';
      c.fillText('STRIKE',256,139); c.fillText('SILENT',256,397);
      for(const y of [190,323]) { c.beginPath(); c.arc(256,y,4,0,tau); c.fill(); }
    },{metalness:.39,roughness:.66,envMapIntensity:.42});
    cylinder(dial,bright,0,.362,.012,.071,.014);
    const selectorFace=new T.CircleGeometry(.068,72);
    mesh(dial,selectorFace,selector,0,.362,.020,false);
    box(dial,steel,0,.376,.024,.003,.028,.003);
    cylinder(dial,bright,0,.362,.028,.006,.005);
    for(const [x,y,scale] of [[-.232,-.233,1],[.232,-.233,1],[-.231,.224,1],[.231,.224,1],[-.114,.340,.64],[.114,.340,.64]]) {
      const ornament=turn(dial,'Pierced gilt foliate spandrel',x,y,.008);
      ornament.scale.setScalar(scale);
      for(let i=0;i<6;i++){
        const leaf=new T.Shape();
        leaf.moveTo(0,0);
        leaf.bezierCurveTo(.016,.012,.042,.027,.051,.009);
        leaf.bezierCurveTo(.027,.009,.028,-.006,0,0);
        profile(ornament,bright,leaf,0,0,0,.004,.0013).rotation.z=i*tau/6;
      }
      cylinder(ornament,brass,0,0,.006,.009,.005);
    }
    const seconds = turn(dial,'Subsidiary seconds hand',0,.090,.024);
    box(seconds,steel,0,.014,0,.0036,.069,.004);
    cylinder(seconds,bright,0,0,.004,.006,.005);
    const hour = turn(dial,'Hour hand',0,0,.020);
    const minute = turn(dial,'Minute hand',0,0,.027);
    for (const [hand, length, width] of [[hour,.162,.017],[minute,.219,.010]]) {
      const s = new T.Shape();
      s.moveTo(-width*.5,-.035); s.lineTo(width*.5,-.035);
      s.bezierCurveTo(width*.48,length*.28,width*.33,length*.42,width*.74,length*.62);
      s.bezierCurveTo(width*2.05,length*.74,width*.73,length*.82,0,length);
      s.bezierCurveTo(-width*.73,length*.82,-width*2.05,length*.74,-width*.74,length*.62);
      s.bezierCurveTo(-width*.33,length*.42,-width*.48,length*.28,-width*.5,-.035);
      s.closePath();
      const pierced=new T.Path();
      pierced.absellipse(0,length*.70,width*.40,length*.043,0,tau,true);
      s.holes.push(pierced);
      profile(hand,steel,s,0,0,0,.004,.001);
    }
    cylinder(dial,bright,0,0,.036,.014,.010);
    return { dial, hour, minute, seconds, date: date.map, keys };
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
    const brass = material(0xb08a4a,.95,.52,{envMapIntensity:.95});
    const bright = material(0xd0a85c,1,.40,{envMapIntensity:1.05});
    const steel = material(0x1b2f58,.92,.36,{envMapIntensity:1});
    const nickel = material(0xa9aba6,.95,.40,{envMapIntensity:1});
    const dark = material(0x3f2517,.78,.52);
    const forgedIron = material(0x2b2f36,.85,.62,{envMapIntensity:.8});
    const castBronze = material(0x94643c,.95,.55,{envMapIntensity:.9});
    const metalRoughness=painted(256,256,c => {
      c.fillStyle='#c4c4c4'; c.fillRect(0,0,256,256);
      for(let i=0;i<900;i++) {
        const x=i*73%256, y=i*151%256, shade=i%4;
        c.fillStyle=shade===0?'rgba(255,255,255,.045)':shade===1?'rgba(70,70,70,.045)':'rgba(150,150,150,.04)';
        c.beginPath(); c.ellipse(x,y,3+i%17,1+i%5,i*.7,0,tau); c.fill();
      }
      for(let i=0;i<260;i++) {
        const y=i*97%256;
        c.strokeStyle=i%2?'rgba(235,235,235,.10)':'rgba(90,90,90,.10)';
        c.lineWidth=.6;
        c.beginPath(); c.moveTo(i*41%256,y); c.lineTo(i*41%256+30+i%60,y+(i%5)-2); c.stroke();
      }
    }).map;
    metalRoughness.encoding=T.LinearEncoding;
    metalRoughness.wrapS=metalRoughness.wrapT=T.RepeatWrapping;
    for (const mat of [brass,bright,steel,nickel,castBronze]) mat.roughnessMap=metalRoughness;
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
      mat.bumpScale=.0005;
    }
    const cord = material(0xa18b65,.1,.8);
    const turned = points => new T.LatheGeometry(points.map(([a,b])=>new T.Vector2(a,b)),28);
    function screw(parent,x,y,z,r,slotTurn=0) {
      const head=mesh(parent,turned([[0,0],[r,0],[r,r*.24],[r*.82,r*.48],[r*.42,r*.62],[0,r*.66]]),steel,x,y,z);
      head.rotation.x=Math.PI/2;
      box(parent,dark,x,y,z+r*.60,r*1.72,r*.20,r*.20).rotation.z=slotTurn;
      return head;
    }
    const {group:frame,hoodDoor,trunkDoor} = createCase(parent,brass,bright,dark);
    const face = createDial(parent,brass,bright,steel);
    const m = turn(parent,'Eight-day movement',0,dialHeight,.008);
    m.scale.setScalar(.075);
    const structures = turn(m,'Plate and five knopped pillars',0,0,0);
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
    for(const [x,y] of [[-1.89,-.88],[1.89,-.88],[-1.89,1.17],[1.89,1.17],[0,-.99]]) {
      const pillar=mesh(structures,new T.LatheGeometry([[0,-.65],[.110,-.65],[.112,-.60],
        [.075,-.54],[.064,-.47],[.088,-.40],[.108,-.33],[.080,-.28],[.059,-.16],
        [.059,.17],[.086,.26],[.102,.30],[.082,.37],[.065,.46],[.079,.53],[.110,.59],[0,.65]]
        .map(([a,b])=>new T.Vector2(a,b)),32),brass,x,y,-.21);
      pillar.name='Turned baluster pillar';
      pillar.rotation.x=Math.PI/2;
      for(const z of [-.77,.39]) cylinder(structures,bright,x,y,z,.124,.053);
      screw(structures,x,y,.536,.082,x*2+y).name='Slotted pillar screw';
    }
    const module = .018;
    const arbors = [];
    function arbor(name,x,y) {
      const g = turn(m,name,x,y,0);
      arbors.push(g);
      const shaft=mesh(g,turned([[0,-.815],[.013,-.815],[.013,-.762],[.027,-.752],[.031,-.70],[.036,-.30],
        [.040,0],[.036,.30],[.031,.70],[.027,.752],[.013,.762],[.013,.815],[0,.815]]),nickel,0,0,-.18);
      shaft.name='Tapered arbor with turned pivots';
      shaft.rotation.x=Math.PI/2;
      return g;
    }
    function gear(g,teeth,z,open=true,mod=module,phase=0,rake=0) {
      const item = profile(g,open ? bright : steel,wheelShape(teeth,mod,open,rake),0,0,z,
        open ? .036 : .091,open ? mod*.15 : mod*.12);
      item.name = open ? 'Crossed wheel • '+teeth+' teeth' : 'Hardened pinion • '+teeth+' leaves';
      item.rotation.z = phase;
      const hub=teeth*mod*(open?.118:.20);
      if (open) mesh(g,turned([[0,-.04],[hub,-.04],[hub,-.014],[hub*.84,-.004],[hub*.74,.026],[hub*.52,.04],[0,.04]]),
        brass,0,0,z+.064).rotation.x=Math.PI/2;
      else cylinder(g,brass,0,0,z+.064,hub,.08);
      return item;
    }
    function link(g,n,pin,dir,name,z,mod=module) {
      const x=g.position.x + (n+pin)*mod/2*Math.cos(dir);
      const y=g.position.y + (n+pin)*mod/2*Math.sin(dir);
      const follower=arbor(name,x,y);
      gear(g,n,z,true,mod,dir);
      gear(follower,pin,z-.024,false,mod,dir+Math.PI/pin);
      return follower;
    }
    const cableRadius=.1125;
    function drum(g) {
      const barrel=turn(g,'Winding drum',0,0,0);
      cylinder(barrel,brass,0,0,-.59,cableRadius-.006,.37);
      for(let i=0;i<24;i++) molding(barrel,cord,0,0,-.755+i*.014,cableRadius,.006);
      for(const z of [-.77,-.40]) cylinder(barrel,bright,0,0,z,.162,.034);
      gear(barrel,24,-.366,false,.012).name='24-tooth winding ratchet';
      rod(g,forgedIron,[.17,.13,-.30],[.125,.041,-.30],.020).name='Ratchet click';
      screw(g,.17,.13,-.285,.026,.6);
      const clickSpring=mesh(g,new T.TorusGeometry(.215,.008,6,22,1.35),steel,0,0,-.30);
      clickSpring.name='Click spring';
      clickSpring.rotation.z=.72;
      screw(g,.215*Math.cos(2.07),.215*Math.sin(2.07),-.292,.02,1.2);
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
    const strikeWheelTeeth=84, strikePinionLeaves=12, hammerPins=8;
    const pin = link(strikeGreat,strikeWheelTeeth,strikePinionLeaves,1.69,'Strike • pin wheel',-.30,
      module*84/(strikeWheelTeeth+strikePinionLeaves));
    const pallet = link(pin,48,6,2.43,'Strike • pallet wheel',.0);
    const warning = link(pallet,44,8,.03,'Strike • warning wheel',.30);
    const fly = link(warning,36,8,2.36,'Strike • fan fly',.59);
    cylinder(pin,brass,0,0,.43,.30,.046);
    molding(pin,bright,0,0,.47,.27,.014);
    for(let i=0;i<hammerPins;i++){
      const a=(i+.70)*tau/hammerPins;
      cylinder(pin,nickel,.264*Math.cos(a),.264*Math.sin(a),.52,.026,.125);
    }
    box(fly,nickel,0,0,.50,.58,.042,.040);
    for(const x of [-.29,.29]) box(fly,bright,x,.063,.50,.27,.175,.023);
    cylinder(warning,bright,0,0,.44,.144,.042);
    cylinder(warning,steel,.103,0,.49,.023,.126);

    const bridge = turn(m,'Cutaway front plate bearings',0,0,0);
    const front=new T.Shape();
    for (const [i,[x,y]] of [[-1.95,-1.02],[1.95,-1.02],[2.05,-.92],[2.05,1.20],
      [1.95,1.32],[-1.95,1.32],[-2.05,1.22],[-2.05,-.92]].entries()) front[i ? 'lineTo' : 'moveTo'](x,y);
    front.closePath();
    for (const side of [-1,1]) {
      const opening=new T.Path();
      for (const [i,[x,y]] of [[.17,-.76],[1.66,-.76],[1.73,-.69],[1.73,1.07],[1.66,1.14],[.17,1.14],
        [.13,1.08],[.13,-.70]].entries()) opening[i ? 'lineTo' : 'moveTo'](side*x,y);
      opening.closePath();
      front.holes.push(opening);
    }
    profile(bridge,brass,front,0,0,.45,.07,.016).name='Skeletonised front plate';
    for (const y of [-.52,.52]) screw(bridge,0,y,.536,.05,y);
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
    const cock=turn(structures,'Back cock carrying the suspension',ax,ay+.30,-.66);
    box(cock,brass,0,0,0,.44,.085,.46);
    box(cock,brass,0,.03,.20,.13,.11,.09);
    for (const side of [-1,1]) {
      box(cock,brass,side*.17,-.11,-.20,.10,.30,.07);
      screw(cock,side*.17,-.16,-.165,.034,side);
    }
    const bobY=-.994/m.scale.y;
    rod(pendulum,brass,[0,0,0],[0,bobY-.79,0],.033);
    const bob=mesh(pendulum,new T.LatheGeometry([[0,-.14],[.32,-.112],[.62,-.064],
      [.725,-.017],[.73,.014],[.63,.058],[.34,.11],[0,.139]].map(([a,b])=>new T.Vector2(a,b)),64),
      bright,0,bobY,0);
    bob.name='Pendulum bob';
    bob.rotation.x=Math.PI/2;
    const rating=mesh(pendulum,new T.CylinderGeometry(.082,.082,.092,28),brass,0,bobY-.79,0);
    rating.name='Pendulum regulator';
    const weights=[];
    for(const g of [great,strikeGreat]){
      const x=g.position.x-.098;
      const pulley=turn(m,'Cable pulley and driving weight',x,-3.05,-.60);
      cylinder(pulley,brass,0,0,.07,.17,.12);
      molding(pulley,nickel,0,0,.02,.163,.017);
      rod(pulley,nickel,[0,-.10,0],[0,-.35,0],.026);
      for (const z of [-.02,.16]) box(pulley,nickel,0,-.09,z,.05,.34,.012);
      mesh(pulley,new T.TorusGeometry(.055,.014,8,20,Math.PI),nickel,0,-.30,0).rotation.z=Math.PI;
      mesh(pulley,turned([[0,0],[.224,0],[.20,.05],[.09,.085],[0,.09]]),bright,0,-.318,0);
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
    snailMetal.color.copy(nickel.color).multiplyScalar(.55);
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
    mesh(hammer,turned([[0,-.07],[.074,-.07],[.092,-.052],[.068,-.022],[.068,.022],[.092,.052],[.074,.07],[0,.07]]),
      forgedIron,.323,.469,-.25).rotation.x=Math.PI/2;
    const hammerSpring=turn(m,'Hammer spring and stop',1.90,.10,.59);
    rod(hammerSpring,steel,[0,0,0],[-.20,.36,0],.013);
    rod(hammerSpring,steel,[-.20,.36,0],[-.31,.41,0],.011);
    screw(hammerSpring,0,0,.02,.04,.4);
    cylinder(hammerSpring,nickel,-.02,.70,0,.022,.12);
    const rackSpring=turn(m,'Rack spring',-.42,.98,1.46);
    rod(rackSpring,steel,[0,0,0],[.55,.02,0],.010);
    screw(rackSpring,0,0,.015,.032,1);
    const bell=mesh(m,new T.LatheGeometry([
      [0,.39],[.09,.39],[.135,.33],[.19,.30],[.28,.25],[.36,.14],[.415,0],
      [.429,0],[.428,.063],[.375,.195],[.295,.29],[.18,.355],[.12,.42],[0,.42]
    ].map(([x,y])=>new T.Vector2(x,y)),64),castBronze,1.66,1.069,-.02);
    bell.name='Cast bronze strike bell';
    const bellStand=turn(structures,'Bell standard fixed to the rear plate',1.66,1.10,-.85);
    box(bellStand,forgedIron,0,.018,.044,.20,.29,.083);
    rod(bellStand,forgedIron,[0,.05,.10],[0,.27,.42],.045);
    rod(bellStand,forgedIron,[0,.27,.42],[0,.27,.83],.045);
    rod(bellStand,nickel,[0,-.03,.83],[0,.44,.83],.040);
    cylinder(bellStand,nickel,0,-.015,.096,.049,.022);
    box(bellStand,dark,0,-.015,.109,.076,.012,.004);
    molding(m,brass,1.66,1.085,-.02,.415,.020).rotation.x=Math.PI/2;
    const seatWood=material(0x4a3020,0,.74);
    seatWood.bumpMap=fileMarks;
    seatWood.bumpScale=.0012;
    const streetWood=material(0x3d2819,0,.8);
    box(m,seatWood,0,-1.495,.19,4.12,.08,1.75).name='Oak seatboard';
    const town = turn(m,'Miniature houses on the seatboard',0,-1.46,.29);
    town.visible=false;
    const glazing = material(0xc98d42,.15,.51,{ emissive: 0xffa040, emissiveIntensity:1.1 });
    const plaster=[0xd8c7a3,0xc9a777,0xb9c2bd,0xcf9b7c].map(c=>material(c,0,.86));
    const roofing=[material(0x47525d,.1,.68),material(0x8a4a33,0,.8)];
    const lampGlow=new T.MeshBasicMaterial({color:0xffd58a});
    const cobble=material(0x77716a,0,.9);
    box(town,streetWood,0,.006,-.10,4.10,.002,1.73);
    for (const z of [.38,-.38]) box(town,cobble,0,.0075,z,4.0,.003,.20);
    box(town,cobble,0,.0075,-.02,.22,.003,1.5);
    const cobbles=painted(256,256,c => {
      c.fillStyle='#6a645d'; c.fillRect(0,0,256,256);
      for (let row=0;row<16;row++) for (let col=0;col<16;col++) {
        const tone=128+(row*37+col*61)%34;
        c.fillStyle='rgb('+tone+','+(tone-6)+','+(tone-14)+')';
        c.beginPath(); c.ellipse(col*16+8+(row%2)*8,row*16+8,6.6,6.2,(row+col)*.7,0,tau); c.fill();
      }
    },{metalness:0,roughness:.92}).map;
    cobbles.wrapS=cobbles.wrapT=T.RepeatWrapping;
    cobble.color.set(0xffffff);
    cobble.map=cobbles;
    cobbles.repeat.set(18,1.4);
    cobbles.anisotropy=16;
    const lampIron=material(0x23262b,.6,.55);
    const halo=painted(64,64,c => {
      const g=c.createRadialGradient(32,32,1,32,32,32);
      g.addColorStop(0,'rgba(255,214,140,.9)'); g.addColorStop(.35,'rgba(255,170,80,.28)'); g.addColorStop(1,'rgba(255,150,60,0)');
      c.fillStyle=g; c.fillRect(0,0,64,64);
    }).map;
    const haloMaterial=new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const glowAt=(parent,x,y,z,size) => {
      const sprite=new T.Sprite(haloMaterial);
      sprite.position.set(x,y,z);
      sprite.scale.setScalar(size);
      parent.add(sprite);
    };
    const timber=material(0x2e2019,0,.8), stone=material(0x6f6a64,0,.9), sill=material(0xbfb49c,0,.8);
    const leaf=material(0x3f6a3a,0,.9), bloom=material(0xb5392f,0,.7), shutter=material(0x2f5046,0,.8);
    const doors=[0x5a2b1e,0x1f3a4a,0x33482c].map(c=>material(c,0,.6));
    const part=(g,mat,x,y,z,w,h,d,turnZ=0) => { const item=box(g,mat,x,y,z,w,h,d); item.rotation.z=turnZ; return item; };
    function casement(g,x,y,z,w,h,lit,dress) {
      part(g,timber,x,y,z,w+.010,h+.010,.004);
      part(g,lit ? glazing : steel,x,y,z+.0015,w,h,.004);
      part(g,timber,x,y,z+.003,.003,h,.003);
      part(g,timber,x,y+h*.12,z+.003,w,.003,.003);
      part(g,sill,x,y-h/2-.006,z+.004,w+.018,.005,.012);
      if (dress===1) for (const side of [-1,1]) part(g,shutter,x+side*(w/2+.011),y,z+.001,.014,h+.006,.004);
      if (dress===2) {
        part(g,timber,x,y-h/2-.014,z+.008,w+.012,.012,.014);
        for (let k=-2;k<=2;k++) mesh(g,new T.SphereGeometry(.005,6,5),k%2 ? bloom : leaf,x+k*w*.2,y-h/2-.006,z+.010,false);
      }
    }
    const townBlocks=[[0,.38,.085,.085],[0,.66,.10,.10]];
    let houses=0;
    for (const [z,face] of [[.62,-1],[.14,1],[-.14,-1],[-.62,1]]) for (let col=-6;col<6;col++) {
      const x=(col+.5)*.31+Math.sign(col+.5)*.06, i=houses++;
      if (z===-.62 && x>-1.45 && x<-.15) continue;
      const w=.18+(i*7%4)*.012, d=.15, storeys=1+(i*5%3>0), ground=.085, upper=storeys>1 ? .07+(i%3)*.01 : 0;
      const h=ground+upper, roofH=.065+(i%3)*.012, f=d/2;
      const g=turn(town,'House',x,0,z);
      g.rotation.y=face>0 ? 0 : Math.PI;
      part(g,stone,0,.012,0,w+.008,.014,d+.008);
      part(g,i%4===3 ? stone : plaster[i%4],0,.005+ground/2,0,w,ground,d);
      if (upper) {
        part(g,plaster[(i+1)%4],0,.005+ground+upper/2,.006,w+.012,upper,d+.012);
        part(g,timber,0,.005+ground,f+.008,w+.018,.008,.012);
        for (const side of [-1,1]) {
          part(g,timber,side*(w/2+.002),.005+ground+upper/2,f+.013,.008,upper,.004);
          part(g,timber,side*w*.30,.005+ground+upper*.5,f+.013,.006,upper*1.12,.003,side*.55);
        }
        part(g,timber,0,.005+h-.004,f+.013,w+.012,.007,.004);
        for (const wx of [-w*.24,w*.24]) casement(g,wx,.005+ground+upper*.52,f+.013,.034,.038,(i+Math.round(wx*50))%4>0,(i+(wx>0))%3);
      }
      for (const side of [-1,1]) part(g,timber,side*(w/2-.003),.005+ground/2,f+.001,.008,ground,.004);
      const front=upper ? f+.006 : f, top=.005+h;
      const gable=new T.Shape();
      gable.moveTo(-w/2-.022,0); gable.lineTo(w/2+.022,0); gable.lineTo(0,roofH); gable.closePath();
      mesh(g,new T.ExtrudeGeometry(gable,{depth:d+.05,bevelEnabled:false}),roofing[i%2],0,top,-f-.02);
      const pitch=Math.atan2(roofH,w/2+.022), slope=Math.hypot(roofH,w/2+.022);
      for (const side of [-1,1]) {
        for (const t of [.25,.5,.75]) part(g,timber,side*(w/2+.022)*(1-t),top+roofH*t+.003,.005,slope*.012+.004,.004,d+.052,-side*pitch);
        part(g,timber,side*(w/4+.011),top+roofH/2,front+.022,slope,.007,.005,-side*pitch);
      }
      part(g,timber,0,top+roofH+.002,.005,.01,.008,d+.056);
      part(g,plaster[i%4],0,top+roofH*.3,front+.016,w*.5,roofH*.5,.004);
      if (roofH>.07) casement(g,0,top+roofH*.3,front+.018,.022,.024,i%2,0);
      part(g,stone,w*.27,top+roofH*.72,-.03,.028,roofH*.9,.028);
      part(g,timber,w*.27,top+roofH*1.18,-.03,.034,.006,.034);
      mesh(g,new T.CylinderGeometry(.008,.010,.018,10),roofing[1],w*.27,top+roofH*1.18+.012,-.03);
      const dx=-w*.25;
      part(g,stone,dx,.008,f+.014,.052,.008,.026);
      part(g,timber,dx,.005+.034,f+.002,.042,.066,.005);
      part(g,doors[i%3],dx,.005+.031,f+.004,.032,.058,.005);
      mesh(g,new T.SphereGeometry(.0028,8,6),bright,dx+.010,.034,f+.008,false);
      if (i%2) {
        part(g,lampIron,dx,.085,f+.012,.003,.003,.02);
        mesh(g,new T.SphereGeometry(.005,8,6),lampGlow,dx,.080,f+.022,false);
        glowAt(g,dx,.080,f+.024,.05);
      }
      casement(g,w*.2,.005+ground*.56,f+.002,.042,.04,i%5>0,(i+1)%3);
      if (i%4===1) {
        part(g,lampIron,w/2+.02,.005+ground-.006,f+.012,.04,.003,.003);
        part(g,i%8===1 ? bright : sill,w/2+.024,.005+ground-.026,f+.012,.032,.026,.003);
      }
      for (const wx of [-w*.24,w*.24]) part(g,(i+(wx>0))%3 ? glazing : steel,wx,.005+h*.55,-f-.002,.03,.034,.004);
      townBlocks.push([x,z,w/2+.026,d/2+.03]);
    }
    for (let i=-3;i<=3;i++) for (const z of [.47,-.29]) {
      const x=i*.62+.31*(z>0);
      cylinder(town,lampIron,x,.012,z,.008,.012).rotation.x=0;
      rod(town,lampIron,[x,.005,z],[x,.092,z],.0035);
      rod(town,lampIron,[x-.012,.084,z],[x+.012,.084,z],.002);
      mesh(town,new T.CylinderGeometry(.009,.006,.014,6),lampGlow,x,.099,z,false);
      mesh(town,new T.ConeGeometry(.012,.008,6),lampIron,x,.110,z);
      glowAt(town,x,.099,z,.11);
      const light=new T.PointLight(0xffb060,i%2 ? 0 : .55,.05,2);
      light.position.set(x,.09,z);
      town.add(light);
    }
    for (let i=0;i<10;i++) {
      const x=-1.75+i*.39, z=i%2 ? .285 : -.475;
      rod(town,timber,[x,.005,z],[x,.05,z],.006);
      for (const [dx,dy,r] of [[0,.07,.03],[.018,.058,.022],[-.02,.06,.02]])
        mesh(town,new T.SphereGeometry(r,10,8),leaf,x+dx,dy,z+dx*.5);
      mesh(town,new T.CylinderGeometry(.011,.009,.022,10),timber,x+.07,.016,z).name='Barrel';
      mesh(town,new T.TorusGeometry(.0105,.0012,4,12),lampIron,x+.07,.02,z).rotation.x=Math.PI/2;
      if (i%3===0) { part(town,timber,x-.08,.022,z,.05,.004,.016); for (const s of [-1,1]) part(town,lampIron,x-.08+s*.02,.013,z,.004,.016,.014); }
    }
    const basin=turn(town,'Fountain on the plaza',0,.005,.38);
    mesh(basin,new T.CylinderGeometry(.07,.075,.02,24),stone,0,.01,0);
    mesh(basin,new T.CylinderGeometry(.06,.06,.004,24),material(0x5d8ea0,.2,.2),0,.019,0,false);
    mesh(basin,new T.CylinderGeometry(.008,.012,.05,12),stone,0,.04,0);
    mesh(basin,new T.CylinderGeometry(.028,.01,.008,16),brass,0,.066,0);
    mesh(basin,new T.SphereGeometry(.008,10,8),bright,0,.076,0);
    const tower=turn(town,'Town clock tower',0,.005,.66);
    part(tower,stone,0,.02,0,.15,.04,.15);
    part(tower,plaster[0],0,.19,0,.12,.30,.12);
    for (const y of [.12,.24,.34]) part(tower,timber,0,y,0,.128,.008,.128);
    part(tower,plaster[2],0,.385,0,.14,.09,.14);
    mesh(tower,new T.ConeGeometry(.115,.13,4),roofing[0],0,.495,0).rotation.y=Math.PI/4;
    rod(tower,bright,[0,.56,0],[0,.60,0],.003);
    mesh(tower,new T.SphereGeometry(.007,8,6),bright,0,.60,0);
    const townHands=[];
    for (const turnY of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
      const dialFace=turn(tower,'Tower dial',0,.385,0);
      dialFace.rotation.y=turnY;
      mesh(dialFace,new T.CylinderGeometry(.05,.05,.004,28),sill,0,0,.072).rotation.x=Math.PI/2;
      molding(dialFace,bright,0,0,.074,.05,.004);
      const hands=[[.036,.005],[.026,.007]].map(([length,width]) => {
        const hand=turn(dialFace,'Tower hand',0,0,.077);
        part(hand,timber,0,length/2,0,width,length,.002);
        return hand;
      });
      townHands.push(hands);
      glowAt(dialFace,0,0,.09,.16);
    }
    part(tower,doors[0],0,.035,-.061,.04,.07,.004);
    // One mesh per material: the town is a few thousand small static parts.
    town.updateMatrixWorld(true);
    const toTown=new T.Matrix4().copy(town.matrixWorld).invert(), batches=new Map(), spent=[];
    town.traverse(item => {
      if (!item.isMesh) return;
      for (let up=item.parent;up!==town;up=up.parent) if (up.name==='Tower hand') return;
      const geometry=item.geometry.index ? item.geometry.toNonIndexed() : item.geometry.clone();
      geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(toTown,item.matrixWorld));
      if (!batches.has(item.material)) batches.set(item.material,[]);
      batches.get(item.material).push(geometry);
      spent.push(item);
    });
    for (const item of spent) { item.parent.remove(item); item.geometry.dispose(); }
    for (const [mat,parts] of batches) {
      const merged=new T.BufferGeometry();
      for (const [name,size] of [['position',3],['normal',3],['uv',2]]) {
        const data=new Float32Array(parts.reduce((sum,g) => sum+g.attributes.position.count,0)*size);
        let at=0;
        for (const g of parts) { data.set(g.attributes[name].array,at); at+=g.attributes[name].array.length; }
        merged.setAttribute(name,new T.BufferAttribute(data,size));
      }
      for (const g of parts) g.dispose();
      mesh(town,merged,mat,0,0,0,mat!==lampGlow);
    }
    const startClock=2*3600+3594;
    const strikePeriod=1.18, warningTime=.85, impact=.70;
    const hourCount = hour => hour % 12 || 12;
    const clamp = n => Math.max(0,Math.min(1,n));
    const ease = n => n*n*(3-2*n);
    const goingSecondsPerTurn=8*3600, strikeBlowsPerTurn=hammerPins*strikeWheelTeeth/strikePinionLeaves, full=24;
    const reserve=[8,7], winding=[0,0];
    let lastTime=0, clockTime=0, stoppedAt=0;
    let nextHour=Math.floor(startClock/3600)+1;
    let event, queuedDemo, strikes=0, delivered=0, lockTime=0, rung=-99;
    const sway=[0,0];
    function release(time,count,automatic=false) {
      event={last:time,age:0,count,automatic};
      delivered=0;
    }
    function updateStrike(time, before, heard) {
      const onBlow=(n,count)=>{ rung=time; heard?.(n,count); };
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
        for (;delivered<event.count;delivered++) onBlow(delivered+1,event.count);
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
      for (;delivered<blows;delivered++) onBlow(delivered+1,count);
      const advance=progress + .10*warningProgress*(1-clamp(progress/.22));
      pin.rotation.z=-tau*(strikes+advance)/hammerPins;
      strikeGreat.rotation.z=-pin.rotation.z*strikePinionLeaves/strikeWheelTeeth;
      pallet.rotation.z=-pin.rotation.z*48/6;
      warning.rotation.z=-pallet.rotation.z*44/8;
      fly.rotation.z=-warning.rotation.z*36/8;
      const lifting=ease(clamp((cycle-.22)/.31));
      const falling=ease(clamp((cycle-.59)/(impact-.59)));
      const rebound=event && cycle>impact && progress<count ? Math.sin(Math.PI*clamp((cycle-impact-.015)/.13)) : 0;
      hammer.rotation.z=-.37*lifting*(1-falling)-.055*rebound;
      const ringing=Math.max(0,time-rung), shiver=Math.exp(-ringing*2.6)*Math.sin(ringing*61);
      bell.rotation.z=.016*shiver;
      bell.scale.setScalar(1+.006*shiver);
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
      for (const [minute,hour] of townHands) {
        minute.rotation.z=-tau*timeOfDay/3600;
        hour.rotation.z=-tau*timeOfDay/(12*3600);
      }
      cannon.rotation.z = face.minute.rotation.z = -tau * timeOfDay/3600;
      intermediate.rotation.z = -cannon.rotation.z/3;
      sleeve.rotation.z = face.hour.rotation.z = -tau * timeOfDay/(12*3600);
      face.seconds.rotation.z = escape.rotation.z - tau*(startClock%60)/60;
      face.date.offset.y = (30-Math.floor(timeOfDay/86400)%31)/31;
      const coasting=Math.max(0,time-stoppedAt);
      const swing=Math.sin(Math.PI*(clockTime+coasting))*Math.exp(-coasting/2.2);
      pendulum.rotation.z = .037*swing;
      anchor.rotation.z = -.135*swing;
      const strikeState=updateStrike(time,before,onBlow);
      const lastSway=lastTime;
      lastTime=time;
      for(const [i,{g,pulley,lines}] of weights.entries()){
        pulley.position.y=-12.56+reserve[i]*tau*cableRadius/2;
        sway[i]*=Math.exp(-Math.max(0,time-lastSway)*.9);
        pulley.rotation.z=.05*sway[i]*Math.sin(time*5.3+i);
        lines.forEach(line => {
          const high=g.position.y;
          line.scale.y = high-pulley.position.y;
          line.position.y = (high+pulley.position.y)/2;
        });
      }
      return strikeState;
    }
    return {
      frame, face, hoodDoor, trunkDoor, movement: m, update, town, townBlocks,
      levels: () => reserve.map(turns=>turns/full),
      wind(train, radians) {
        const turns=Math.min(Math.max(0,radians)/tau,full-reserve[train]);
        reserve[train]+=turns;
        if (turns>0) sway[train]=Math.min(1,sway[train]+turns*4);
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
