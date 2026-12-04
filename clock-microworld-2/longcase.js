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
  // The Berlin's trunk door: straight sides, a shouldered ogee rising to a broad crown.
  function trunkOutline(w, bottom, spring, rise) {
    const s=new T.Shape(), h=w/2;
    s.moveTo(-h,bottom); s.lineTo(h,bottom); s.lineTo(h,spring);
    s.bezierCurveTo(h*.78,spring,h*.62,spring+rise*.9,0,spring+rise);
    s.bezierCurveTo(-h*.62,spring+rise*.9,-h*.78,spring,-h,spring);
    s.closePath();
    return s;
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
  // Hermle Berlin 01210-031171 proportions: 2200 × 710 × 360 mm, arched moon dial 280 × 396 mm,
  // Cast gilt scrollwork on a canvas: a C-scroll curling into an eye, shadow, gilt and a highlight.
  function castScroll(c,x,y,r,a0,dir,w) {
    const pts=[];
    for(let i=0;i<=30;i++) {
      const t=i/30, a=a0+dir*t*Math.PI*2.4, rr=r*(1-.78*t);
      pts.push([x+rr*Math.cos(a),y+rr*Math.sin(a)]);
    }
    return {pts,w};
  }
  function gild(c,strokes,shadow='rgba(0,0,0,.75)') {
    const pass=(style,extra,dx,dy,scale=1) => {
      c.strokeStyle=style;
      for(const s of strokes) {
        c.lineWidth=s.w*scale+extra;
        c.beginPath(); s.pts.forEach(([x,y],i) => i ? c.lineTo(x+dx,y+dy) : c.moveTo(x+dx,y+dy)); c.stroke();
      }
    };
    c.lineCap='round'; c.lineJoin='round';
    if(shadow) pass(shadow,2,1.5,2);
    pass('#6a4813',2,0,0);
    pass('#c99d45',0,0,0);
    pass('#e8c878',0,-.4,-.5,.55);
    pass('rgba(255,244,200,.8)',0,-.8,-1,.2);
  }
  // W-1171-type movement (plates 220 × 152 mm, 40 mm apart), nine tubes, lyre pendulum.
  const dialHeight=1.64, dialScale=.28/.605, dialSquare=.3025, dialArch=.2507, lunette=.165;
  const MOVE=.055;
  function fitUV(geometry) {
    const uv=geometry.attributes.uv, pos=geometry.attributes.position;
    geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox;
    for(let i=0;i<uv.count;i++) uv.setXY(i,
      (pos.getX(i)-min.x)/(max.x-min.x),(pos.getY(i)-min.y)/(max.y-min.y));
    return geometry;
  }
  const flat=(parent,mat,shape,x,y,z) => mesh(parent,fitUV(new T.ShapeGeometry(shape,48)),mat,x,y,z,false);
  const hash=n => { const s=Math.sin(n*12.9898)*43758.5453; return s-Math.floor(s); };
  function texture(name, srgb=false, onLoad) {
    if (!root.Image) return;
    const map=new T.TextureLoader().load('assets/'+name,onLoad);
    if (srgb) map.encoding=T.sRGBEncoding;
    map.anisotropy=4;
    return map;
  }
  function burl(c,w,h,tone='#5a3018') {
    c.fillStyle=tone; c.fillRect(0,0,w,h);
    for(let i=0;i<1700;i++){
      const x=hash(i)*w, y=hash(i+.37)*h, r=3+hash(i+.71)*16;
      c.strokeStyle=i%3 ? 'rgba(28,12,4,.22)' : 'rgba(196,128,70,.16)';
      c.lineWidth=.6+hash(i+.11)*1.4;
      c.beginPath(); c.ellipse(x,y,r,r*(.45+hash(i+.5)*.5),hash(i+.9)*6.3,0,6.3); c.stroke();
    }
    for(let i=0;i<420;i++){
      c.fillStyle=i%2 ? 'rgba(20,8,2,.45)' : 'rgba(230,160,90,.18)';
      c.beginPath(); c.arc(hash(i+3.3)*w,hash(i+7.1)*h,.8+hash(i+1.9)*2.2,0,6.3); c.fill();
    }
  }
  const marquetryLeaf=(c,x,y,a,s,tone) => {
    c.fillStyle=tone; c.strokeStyle='rgba(60,30,10,.6)'; c.lineWidth=Math.max(1,s*.05);
    c.save(); c.translate(x,y); c.rotate(a);
    c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(s*.5,-s*.42,s,0); c.quadraticCurveTo(s*.5,s*.42,0,0);
    c.fill(); c.stroke();
    c.strokeStyle='rgba(90,50,20,.5)'; c.beginPath(); c.moveTo(s*.1,0); c.lineTo(s*.85,0); c.stroke();
    c.restore();
  };
  const marquetryFlower=(c,x,y,s,tone='#e3a27a') => {
    for(let i=0;i<5;i++) {
      const a=i*1.2566-Math.PI/2;
      c.fillStyle=i%2 ? tone : '#eeb894'; c.strokeStyle='rgba(80,35,15,.65)'; c.lineWidth=Math.max(1,s*.06);
      c.beginPath(); c.ellipse(x+s*.55*Math.cos(a),y+s*.55*Math.sin(a),s*.5,s*.36,a,0,6.3); c.fill(); c.stroke();
    }
    c.fillStyle='#f4dc9e'; c.beginPath(); c.arc(x,y,s*.26,0,6.3); c.fill();
    c.fillStyle='rgba(120,60,20,.7)'; c.beginPath(); c.arc(x,y,s*.1,0,6.3); c.fill();
  };
  // A vine along a path of canvas points: pale stem, alternating leaves, small flowers and curled tendrils.
  function vine(c,pts,s,seed=1) {
    c.lineCap='round'; c.strokeStyle='#e2c58e'; c.lineWidth=s*.11;
    c.beginPath(); pts.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y)); c.stroke();
    for(let i=2;i<pts.length-1;i+=2) {
      const [x,y]=pts[i], [px,py]=pts[i-1], a=Math.atan2(y-py,x-px), side=(i/2)%2 ? 1 : -1;
      marquetryLeaf(c,x,y,a+side*.9,s*(.75+hash(seed+i)*.35),hash(seed+i*.7)>.5 ? '#d6a466' : '#eed39c');
      if(i%6===4) {
        const fx=x-Math.sin(a)*side*s*.75, fy=y+Math.cos(a)*side*s*.75;
        c.strokeStyle='#e2c58e'; c.lineWidth=s*.07;
        c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo((x+fx)/2+Math.cos(a)*s*.3,(y+fy)/2+Math.sin(a)*s*.3,fx,fy); c.stroke();
        marquetryFlower(c,fx,fy,s*(.32+hash(seed+i*.3)*.12),hash(seed+i*1.3)>.5 ? '#e39b72' : '#f0c39a');
      } else if(i%6===0) {
        c.strokeStyle='#e8cf9a'; c.lineWidth=s*.05;
        c.beginPath(); c.arc(x+Math.sin(a)*side*s*.3,y-Math.cos(a)*side*s*.3,s*.16,a,a+side*4.2,side<0); c.stroke();
      }
    }
  }
  // Light-wood floral marquetry spray, symmetric about the centre, as on the Berlin plinth.
  function marquetry(c,w,h,spread) {
    for(const side of [-1,1]) {
      for(const [lift,len,amp] of [[0,1,.16],[-.18,.62,.1],[.17,.55,.09]]) {
        const pts=[];
        for(let i=0;i<=26;i++) {
          const t=i/26*len, x=w/2+side*(t*w*spread+h*.04), y=h*(.52+lift*t)-Math.sin(t*Math.PI*2.4)*h*amp;
          pts.push([x,y]);
        }
        vine(c,pts,h*.15,side*7+lift*13);
      }
    }
    marquetryFlower(c,w/2,h*.5,h*.12);
    for(const side of [-1,1]) marquetryLeaf(c,w/2+side*h*.08,h*.66,side>0 ? .5 : Math.PI-.5,h*.15,'#d6a466');
  }
  function createCase(parent, brass, bright, dark) {
    const group=turn(parent,'Burr walnut Berlin case',0,0,0);
    const mobile=root.matchMedia?.('(max-width: 760px), (pointer: coarse)').matches;
    const lacquer={metalness:0,roughness:.48,clearcoat:.85,clearcoatRoughness:.12,envMapIntensity:.8};
    const veneer=material(0x5a3420,0,.5,{clearcoat:.8,clearcoatRoughness:.14,envMapIntensity:.8});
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
      veneer.color.setRGB(.27,.175,.125);
      cross.color.copy(veneer.color);
    });
    texture('veneer-roughness.jpg',false,map=>applyVeneer('roughnessMap',map));
    const edge=material(0x2e1a0f,0,.44,{clearcoat:.8,clearcoatRoughness:.15,envMapIntensity:.8});
    const burr=painted(512,512,c=>burl(c,512,512),{metalness:0,roughness:.5,clearcoat:.85,clearcoatRoughness:.12,envMapIntensity:.8});
    const glass=material(0xe7eef2,.10,.12,{
      transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.4
    });
    const interior=material(0x2c1a10,0,.85);
    function facing(parent,mat,shape,x,y,z,depth,bevel) {
      const item=profile(parent,mat,shape,x,y,z,depth,bevel);
      fitUV(item.geometry);
      return item;
    }
    function mould(y,w,d,h,zc=0) {
      for(const [height,width,depth,mat] of [[-.43,.92,.95,edge],[-.27,.97,.98,veneer],
        [-.04,1,1,cross],[.20,.97,.98,edge],[.39,.91,.93,veneer]]) {
        facing(group,mat,panel(w*width,d*depth,.012),0,y+h*height,zc,h*.19,.003).rotation.x=Math.PI/2;
      }
    }
    // Turned brass column bases and capitals on walnut shafts.
    const capital=(x,y,z,flip=1) => {
      const item=mesh(group,new T.LatheGeometry([[0,0],[.026,0],[.027,.004],[.023,.008],[.027,.013],[.027,.018],
        [.022,.022],[.019,.029],[.023,.033],[.021,.038],[.019,.040],[0,.040]].map(([u,v])=>new T.Vector2(u,v)),40),bright,x,y,z);
      item.scale.y=flip;
      return item;
    };
    function column(x,z,y0,y1,r=.018) {
      const shaft=mesh(group,new T.CylinderGeometry(r,r,y1-y0-.07,28),edge,x,(y0+y1)/2,z);
      shaft.name='Turned walnut column';
      capital(x,y0,z); capital(x,y1,z,-1);
    }
    function sideWindows(y0,y1,x,zBack,zFront) {
      for(const side of [-1,1]) {
        const sx=side*x, h=y1-y0, d=zFront-zBack, zc=(zBack+zFront)/2;
        box(group,veneer,sx,y0+.025,zc,.022,.05,d);
        box(group,veneer,sx,y1-.025,zc,.022,.05,d);
        box(group,veneer,sx,(y0+y1)/2,zBack+.022,.022,h,.044);
        box(group,veneer,sx,(y0+y1)/2,zFront-.022,.022,h,.044);
        const pane=box(group,glass,sx,(y0+y1)/2,zc,.004,h-.1,d-.088);
        pane.castShadow=false;
        pane.name='Side glass';
      }
    }
    // A sweep: a moulding profile [outward, forward] carried along a path of points with their own axes.
    function sweep(parent,mat,path,prof) {
      const pos=[], uv=[], index=[], n=prof.length;
      path.forEach(({p,u,v},i) => prof.forEach(([a,b],j) => {
        pos.push(p[0]+u[0]*a+v[0]*b,p[1]+u[1]*a+v[1]*b,p[2]+u[2]*a+v[2]*b);
        uv.push(i/(path.length-1),j/(n-1));
      }));
      for(let i=0;i<path.length-1;i++) for(let j=0;j<n-1;j++) {
        const a=i*n+j, b=a+n;
        index.push(a,b,a+1,a+1,b,b+1);
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      return mesh(parent,geometry,mat);
    }
    const twoSided=m => { const c=m.clone(); c.side=T.DoubleSide; return c; };

    // Plinth: skirt on bracket feet, moulding, walnut base with a cut-cornered inlaid burr panel.
    const skirt=hw => {
      const s=new T.Shape();
      s.moveTo(-hw,0); s.lineTo(-hw+.075,0);
      s.quadraticCurveTo(-hw+.078,.03,-hw+.098,.032); s.lineTo(hw-.098,.032);
      s.quadraticCurveTo(hw-.078,.03,hw-.075,0);
      s.lineTo(hw,0); s.lineTo(hw,.105); s.lineTo(-hw,.105); s.closePath();
      return s;
    };
    facing(group,edge,skirt(.33),0,0,.15,.03,.004).name='Shaped bracket-foot skirt';
    for(const side of [-1,1]) {
      const sideSkirt=turn(group,'Side skirt',side*.30,0,0);
      sideSkirt.rotation.y=side*Math.PI/2;
      facing(sideSkirt,edge,skirt(.18),0,0,0,.03,.004);
    }
    box(group,interior,0,.06,-.165,.62,.09,.02);
    mould(.12,.64,.355,.036);
    box(group,veneer,0,.29,0,.60,.33,.32);
    const notched=(w,h,r) => {
      const s=new T.Shape(), x=w/2, y=h/2;
      s.moveTo(-x+r,-y); s.lineTo(x-r,-y); s.absarc(x,-y,r,Math.PI,Math.PI/2,true);
      s.lineTo(x,y-r); s.absarc(x,y,r,-Math.PI/2,-Math.PI,true);
      s.lineTo(-x+r,y); s.absarc(-x,y,r,0,-Math.PI/2,true);
      s.lineTo(-x,-y+r); s.absarc(-x,-y,r,Math.PI/2,0,true);
      s.closePath();
      return s;
    };
    const plinth=painted(1024,448,c => { burl(c,1024,448,'#4a2612'); marquetry(c,1024,448,.4); },lacquer);
    facing(group,edge,surround(notched(.50,.225,.032),notched(.48,.205,.026)),0,.29,.16,.008,.002);
    facing(group,plinth,notched(.48,.205,.026),0,.29,.16,.004,.001).name='Floral marquetry plinth panel';
    for(const side of [-1,1]) {
      const sidePanel=turn(group,'Plinth side panel',side*.301,.29,0);
      sidePanel.rotation.y=side*Math.PI/2;
      facing(sidePanel,burr,notched(.23,.2,.024),0,0,0,.004,.002);
    }
    mould(.475,.64,.35,.04);
    mould(.505,.575,.33,.026);
    // Trunk: glazed sides, front frame with columns, a glazed arched door with brass bead.
    box(group,interior,0,1.2,-.165,.50,1.52,.02).name='Backboard';
    sideWindows(.52,1.36,.248,-.155,.105);
    const trunkFrame=surround(panel(.46,.84,.002),trunkOutline(.352,-.405,.225,.14));
    facing(group,veneer,trunkFrame,0,.94,.105,.022,.004).name='Trunk front frame';
    for(const side of [-1,1]) column(side*.236,.142,.52,1.36,.017);
    const trunkDoor=turn(group,'Hinged trunk door',.176,0,.128);
    const door=turn(trunkDoor,'Glazed arched trunk door',-.176,.94,0);
    facing(door,edge,surround(trunkOutline(.352,-.405,.225,.14),trunkOutline(.29,-.375,.225,.108)),0,0,0,.022,.004);
    facing(door,bright,surround(trunkOutline(.298,-.379,.225,.112),trunkOutline(.29,-.375,.225,.108)),0,0,.022,.002,.001);
    mesh(door,new T.ShapeGeometry(trunkOutline(.292,-.376,.225,.109),48),glass,0,0,.010,false).name='Trunk door glass';
    for(const y of [-.25,.18]) {
      box(door,bright,.168,y,.024,.010,.05,.006);
      mesh(door,new T.CylinderGeometry(.0035,.0035,.056,16),bright,.172,y,.028);
    }
    facing(door,brass,panel(.020,.040,.008),-.158,-.02,.022,.003,.001);
    const key=turn(door,'Door key with tassel',-.158,-.03,.03);
    box(key,bright,0,0,.006,.004,.004,.012);
    mesh(key,new T.TorusGeometry(.008,.002,6,18),bright,0,-.010,.012);
    rod(key,material(0xd8d2c4,0,.9),[0,-.018,.012],[0,-.06,.012],.003);
    mesh(key,new T.ConeGeometry(.009,.05,14),material(0xe4ddcc,0,.95),0,-.08,.012);
    // Waist and hood.
    mould(1.375,.56,.33,.03,-.005);
    mould(1.41,.60,.345,.034,-.005);
    sideWindows(1.43,1.86,.268,-.16,.12);
    box(group,interior,0,1.66,-.168,.52,.48,.02);
    const hoodFrame=surround(panel(.56,.475,.002),hoodOutline(.404,-.2225,.11,.122));
    facing(group,veneer,hoodFrame,0,1.6675,.122,.026,.004).name='Hood front frame';
    for(const side of [-1,1]) column(side*.247,.148,1.435,1.855,.018);
    // Entablature over the columns: three steps on the corners, sides and back, clear of the door.
    for(const [y0,h,out] of [[1.858,.012,.004],[1.870,.016,.014],[1.886,.014,.024]]) {
      const half=.285+out;
      for(const side of [-1,1]) {
        box(group,cross,side*(.205+half)/2,y0+h/2,.13+out/2,half-.205,h,.04+out);
        box(group,veneer,side*(half-.01),y0+h/2,-.02+out/2,.02,h,.30+out);
      }
      box(group,veneer,0,y0+h/2,-.16,2*half,h,.02);
    }
    // Bell-top bonnet: flat ears, a concave sweep and a broad dome, under one heavy moulding.
    const crest=new T.Path();
    crest.moveTo(-.355,1.995); crest.lineTo(-.30,1.995);
    crest.bezierCurveTo(-.25,1.995,-.228,2.066,-.168,2.092);
    crest.bezierCurveTo(-.108,2.118,-.08,2.2,0,2.2);
    crest.bezierCurveTo(.08,2.2,.108,2.118,.168,2.092);
    crest.bezierCurveTo(.228,2.066,.25,1.995,.30,1.995);
    crest.lineTo(.355,1.995);
    const crestPts=crest.getSpacedPoints(220);
    const Zt=.15, mouldDepth=.052;
    const path=crestPts.map((p,i) => {
      const a=crestPts[Math.max(0,i-1)], b=crestPts[Math.min(crestPts.length-1,i+1)];
      const tx=b.x-a.x, ty=b.y-a.y, l=Math.hypot(tx,ty);
      return { p:[p.x,p.y,Zt], u:[-ty/l,tx/l,0], v:[0,0,1] };
    });
    const corniceProfile=[[-mouldDepth,0],[-mouldDepth,.006],[-.047,.006],[-.047,.009],[-.040,.011],[-.034,.015],
      [-.028,.021],[-.022,.028],[-.016,.034],[-.011,.037],[-.008,.038],[-.008,.042],[-.003,.042],[-.003,.045],
      [0,.045],[0,.045],[0,-.32],[0,-.32],[-mouldDepth,-.32],[-mouldDepth,-.32],[-mouldDepth,0]];
    const bonnetTop=sweep(group,twoSided(veneer),path,corniceProfile);
    bonnetTop.name='Bonnet top';
    for(const end of [path[0],path[path.length-1]]) {
      const cap=new T.Shape(corniceProfile.filter((q,i,all) => !i || q[0]!==all[i-1][0] || q[1]!==all[i-1][1]).slice(0,-1).map(([a,b]) => new T.Vector2(b,a)));
      const item=mesh(group,new T.ShapeGeometry(cap),twoSided(veneer),end.p[0],end.p[1],Zt);
      item.rotation.y=-Math.PI/2;
    }
    // The body under the moulding, and the inlaid burr tympanum over the door.
    const under=crestPts.map(p => p.clone());
    path.forEach(({u},i) => { under[i].x+=u[0]*-mouldDepth; under[i].y+=u[1]*-mouldDepth; });
    const body=new T.Shape([new T.Vector2(-.355,1.905),...under,new T.Vector2(.355,1.905)]);
    profile(group,edge,body,0,0,-.17,Zt+.17,0);
    const tymp=under.filter(p => Math.abs(p.x)<=.285);
    const tympanum=new T.Shape([new T.Vector2(-.285,1.90),new T.Vector2(-.285,tymp[0].y),...tymp,
      new T.Vector2(.285,tymp[tymp.length-1].y),new T.Vector2(.285,1.90)]);
    const top=Math.max(...tymp.map(p => p.y));
    const pediment=painted(1024,448,c => {
      burl(c,1024,448,'#4a2612');
      const U=x=>(x+.285)/.57*1024, V=y=>(top-y)/(top-1.90)*448;
      for(const side of [-1,1]) {
        const pts=[];
        for(let i=0;i<=22;i++) {
          const x=side*(.012+i/22*.255), y=1.925+.165*Math.pow(Math.cos(x/.30*Math.PI/2),1.6);
          pts.push([U(x),V(y)]);
        }
        vine(c,pts,46,side*5);
      }
      marquetryFlower(c,U(0),V(2.088),30);
    },lacquer);
    flat(group,pediment,tympanum,0,0,Zt+.0015).name='Floral marquetry tympanum';
    // Hood door: walnut frame round the dial, brass bead, glass, hinges on the right, brass escutcheon on the left.
    const hoodDoor=turn(group,'Hinged glazed hood door',.202,0,.150);
    const hood=turn(hoodDoor,'Arched glazed hood door',-.202,dialHeight,0);
    facing(hood,veneer,surround(hoodOutline(.40,-.195,.14,.185),hoodOutline(.30,-.162,.14,.13)),0,0,0,.022,.004);
    facing(hood,bright,surround(hoodOutline(.308,-.166,.14,.134),hoodOutline(.30,-.162,.14,.13)),0,0,.022,.002,.001);
    mesh(hood,new T.ShapeGeometry(hoodOutline(.302,-.163,.14,.131),48),glass,0,0,.010,false).name='Hood door glass';
    for(const y of [-.12,.10]) {
      box(hoodDoor,bright,-.004,dialHeight+y,.024,.010,.04,.005);
      mesh(hoodDoor,new T.CylinderGeometry(.0035,.0035,.046,16),bright,0,dialHeight+y,.028);
    }
    const escutcheon=new T.Shape();
    escutcheon.moveTo(0,-.05);
    escutcheon.bezierCurveTo(.012,-.03,.004,-.012,.009,0); escutcheon.bezierCurveTo(.004,.012,.012,.03,0,.05);
    escutcheon.bezierCurveTo(-.012,.03,-.004,.012,-.009,0); escutcheon.bezierCurveTo(-.004,-.012,-.012,-.03,0,-.05);
    facing(hood,bright,escutcheon,-.182,-.02,.022,.003,.001).name='Brass hood escutcheon';
    return {group,hoodDoor,trunkDoor};
  }
  // The Berlin dial, after the maker's photographs: a gilt plate whose square corners and centre are pierced
  // scrollwork over a black ground; a black arch band where gilt numerals 5 … 25 sit in oval cartouches inside
  // a braided border; a starry blue moon disc between two engraved hemispheres standing on a gilt bar; a
  // silvered chapter ring with a railway minute track, engraved flowers and applied gilt Roman numerals, each
  // in its own round boss; blackened steel hands.
  const dialRing={out:.262,in:.170,boss:.2075,bossR:.036,bar:.034};
  function createDial(parent, brass, bright, steel) {
    const dial = turn(parent, 'Hermle-style arched moon-phase dial', 0, dialHeight, .135);
    dial.scale.setScalar(dialScale);
    const S=dialSquare, A=dialArch, L=lunette, top=S+A, R=dialRing;
    const outline=() => {
      const s=new T.Shape();
      s.moveTo(-S,-S); s.lineTo(S,-S); s.lineTo(S,S); s.lineTo(A,S);
      s.absarc(0,S,A,0,Math.PI,false); s.lineTo(-S,S); s.closePath();
      return s;
    };
    const moonWindow=() => {
      const p=new T.Path();
      p.moveTo(L,S); p.absarc(0,S,L,0,Math.PI,false); p.closePath();
      return p;
    };
    const plate=outline(); plate.holes.push(moonWindow());
    const facePlate=outline(); facePlate.holes.push(moonWindow());
    const compact=root.matchMedia?.('(max-width: 760px), (pointer: coarse)').matches;
    const W=compact ? 1024 : 1536, k=W/(2*S), H=Math.round((top+S)*k);
    const X=x=>(x+S)*k, Y=y=>(top-y)*k, P=v=>v*k;
    const arbors=[[0,-.108],[-.1296,-.0648],[.1296,-.0648]], secondsAt=.095;

    // Pierced scrollwork: C-scrolls curling into an eye, joined by curved stems with small leaves, laid out
    // without overlaps in one quarter and mirrored, as cast frets are.
    function volute(out,x,y,r,a0,dir,w) {
      const pts=[];
      for(let i=0;i<=40;i++) {
        const t=i/40, a=a0+dir*t*Math.PI*2.5, rr=r*(1-.8*t);
        pts.push([x+rr*Math.cos(a),y+rr*Math.sin(a)]);
      }
      out.push({pts:pts.slice(0,16),w},{pts:pts.slice(15,29),w:w*.8},{pts:pts.slice(28),w:w*.58});
      return pts[0];
    }
    function bend(out,a,b,bulge,w) {
      const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2, dx=b[0]-a[0], dy=b[1]-a[1];
      const cx=mx-dy*bulge, cy=my+dx*bulge, pts=[];
      for(let i=0;i<=16;i++) {
        const t=i/16, u=1-t;
        pts.push([u*u*a[0]+2*u*t*cx+t*t*b[0],u*u*a[1]+2*u*t*cy+t*t*b[1]]);
      }
      out.push({pts,w});
      const [lx,ly]=pts[8], n=Math.hypot(dx,dy)||1;
      for(const side of [-1,1]) {
        const nx=-dy/n*side, ny=dx/n*side, len=Math.hypot(dx,dy)*.22;
        out.push({pts:[[lx,ly],[lx+nx*len*.55+dx/n*len*.35,ly+ny*len*.55+dy/n*len*.35],
          [lx+nx*len*.6+dx/n*len*.85,ly+ny*len*.6+dy/n*len*.85]],w:w*.55});
      }
    }
    function scrollField(seed,inside,box,rMin,rMax,w) {
      const nodes=[], out=[];
      for(let i=0;i<4000 && nodes.length<220;i++) {
        const x=box[0]+hash(seed+i*1.37)*(box[2]-box[0]), y=box[1]+hash(seed+i*2.11+.5)*(box[3]-box[1]);
        const r=rMin+(rMax-rMin)*hash(seed+i*.93+.21);
        if(!inside(x,y,r*.55) || nodes.some(n=>Math.hypot(n.x-x,n.y-y)<(n.r+r)*.97)) continue;
        nodes.push({x,y,r});
      }
      nodes.forEach((n,i) => {
        n.start=volute(out,n.x,n.y,n.r,hash(seed+i*5.3)*tau,hash(seed+i*3.1)>.5 ? 1 : -1,w);
        let best=null, d=1e9;
        for(let j=0;j<i;j++) {
          const m=nodes[j], e=Math.hypot(m.x-n.x,m.y-n.y);
          if(e<d) { d=e; best=m; }
        }
        if(best && d<(n.r+best.r)*2.6) {
          const a=Math.atan2(n.start[1]-best.y,n.start[0]-best.x);
          bend(out,n.start,[best.x+best.r*Math.cos(a),best.y+best.r*Math.sin(a)],(i%2 ? .28 : -.28),w*.85);
        }
      });
      return out;
    }
    function fret(c,strokes,map) {
      const pass=(style,extra,dx,dy,scale=1) => {
        c.strokeStyle=style;
        for(const s of strokes) {
          c.lineWidth=P(s.w)*scale+extra;
          c.beginPath();
          s.pts.forEach(([x,y],i) => { const [u,v]=map(x,y); i ? c.lineTo(u+dx,v+dy) : c.moveTo(u+dx,v+dy); });
          c.stroke();
        }
      };
      c.lineCap='round'; c.lineJoin='round';
      pass('rgba(0,0,0,.8)',2.5,1.6,2.2);
      pass('#5c3f12',1.6,0,0);
      pass('#c49a42',0,0,0);
      pass('#dcb862',0,-.35,-.45,.62);
      pass('rgba(255,240,190,.8)',0,-.9,-1.1,.22);
    }
    const goldFill=(c,x0,y0,x1,y1) => {
      const g=c.createLinearGradient(x0,y0,x1,y1);
      g.addColorStop(0,'#f6dc93'); g.addColorStop(.4,'#c89a40'); g.addColorStop(.62,'#ebc874'); g.addColorStop(1,'#93682a');
      return g;
    };
    const ring=(c,x,y,r0,r1,a0=0,a1=tau) => {
      c.beginPath(); c.arc(x,y,r1,a0,a1); c.arc(x,y,r0,a1,a0,true); c.closePath();
    };
    function engravedSpray(c,x,y,a,s) {
      c.save(); c.translate(x,y); c.rotate(a);
      c.strokeStyle='rgba(38,32,22,.85)'; c.lineWidth=Math.max(1,s*.05); c.lineCap='round';
      for(let i=0;i<5;i++) {
        const b=i*tau/5;
        c.beginPath(); c.ellipse(Math.cos(b)*s*.2,Math.sin(b)*s*.2,s*.2,s*.11,b,0,tau); c.stroke();
      }
      c.beginPath(); c.arc(0,0,s*.07,0,tau); c.stroke();
      for(const side of [-1,1]) {
        c.beginPath(); c.moveTo(0,s*.3*side);
        c.bezierCurveTo(s*.35,s*.55*side,-s*.25,s*.85*side,s*.08,s*1.05*side); c.stroke();
        for(const t of [.55,.85]) {
          c.beginPath(); c.ellipse(s*.12*(t>.6 ? -1 : 1),s*t*side,s*.13,s*.05,side*.9,0,tau); c.stroke();
        }
        c.beginPath(); c.arc(s*.15,s*1.1*side,s*.07,0,tau); c.stroke();
      }
      c.restore();
    }

    const face=painted(W,H,c => {
      const cx=X(0), cy=Y(0);
      c.fillStyle='#08090f'; c.fillRect(0,0,W,H);
      // Square corners below the bar.
      const corner=scrollField(11,(x,y,m) => x<S-.012-m && y<S-.012-m && Math.hypot(x,y)>R.out+.008+m,[0,0,S,S],.0095,.019,.0062);
      for(const [sx,sy] of [[1,1],[-1,1],[1,-1],[-1,-1]]) {
        c.save(); c.beginPath();
        const y0=sy>0 ? S-R.bar : -S;
        c.rect(Math.min(X(0),X(sx*S)),Math.min(Y(0),Y(sy>0 ? y0 : -S)),P(S),Math.abs(Y(0)-Y(y0)));
        c.arc(cx,cy,P(R.out),0,tau,true); c.clip();
        fret(c,corner,(x,y) => [X(sx*x),Y(sy*y)]);
        c.restore();
      }
      // Centre: an eightfold gilt rosette.
      const rose=scrollField(23,(x,y,m) => { const a=Math.atan2(y,x); return a>-.02 && a<Math.PI/8+.02 && Math.hypot(x,y)<R.in-.012-m && Math.hypot(x,y)>.03+m; },
        [0,0,R.in,R.in*.45],.0075,.014,.0048);
      c.save(); c.beginPath(); c.arc(cx,cy,P(R.in-.006),0,tau); c.clip();
      for(let i=0;i<8;i++) for(const f of [1,-1]) {
        const a=i*Math.PI/4;
        fret(c,rose,(x,y) => { y*=f; return [X(x*Math.cos(a)-y*Math.sin(a)),Y(x*Math.sin(a)+y*Math.cos(a))]; });
      }
      c.restore();
      c.fillStyle=goldFill(c,cx-P(.03),cy-P(.03),cx+P(.03),cy+P(.03));
      c.beginPath(); c.arc(cx,cy,P(.03),0,tau); c.fill();

      // Arch band: black ground, braided gilt border, numerals 5 … 25 of the moon's age in oval cartouches.
      const ax=X(0), ay=Y(S), r0=L+.008, r1=A-.012, mid=(r0+r1)/2, amp=(r1-r0)*.36, step=5/29.5*Math.PI;
      const ageAngle=age => Math.PI+age/29.5*Math.PI;
      const braid=[];
      for(const sgn of [1,-1]) {
        const pts=[];
        for(let i=0;i<=360;i++) {
          const a=Math.PI+i/360*Math.PI, s=(a-ageAngle(5))/step, r=mid+sgn*amp*Math.cos(Math.PI*s);
          pts.push([r*Math.cos(a),-r*Math.sin(a)]);
        }
        braid.push({pts,w:.0062});
      }
      for(let age=2.5;age<29.5;age+=5) for(const sgn of [1,-1]) {
        const a=ageAngle(age), r=mid+sgn*(r1-r0)*.33;
        volute(braid,r*Math.cos(a),-r*Math.sin(a),(r1-r0)*.17,a+(sgn>0 ? 0 : Math.PI),sgn,.0048);
      }
      c.save(); ring(c,ax,ay,P(r0),P(r1),Math.PI,tau); c.clip();
      fret(c,braid,(x,y) => [X(x),Y(S+y)]);
      for(const age of [5,10,15,20,25]) {
        const a=ageAngle(age), x=ax+P(mid)*Math.cos(a), y=ay+P(mid)*Math.sin(a);
        c.save(); c.translate(x,y); c.rotate(a+Math.PI/2);
        c.fillStyle='#05060a'; c.strokeStyle=goldFill(c,-P(.03),-P(.03),P(.03),P(.03)); c.lineWidth=P(.0045);
        c.beginPath(); c.ellipse(0,0,P(.029),P(.025),0,0,tau); c.fill(); c.stroke();
        c.font=`bold ${Math.round(P(.035))}px Georgia, "Times New Roman", serif`;
        c.textAlign='center'; c.textBaseline='middle';
        c.fillStyle='rgba(0,0,0,.8)'; c.fillText(String(age),1.5,2.5);
        c.fillStyle=goldFill(c,0,-P(.016),0,P(.016)); c.fillText(String(age),0,1);
        c.restore();
      }
      c.restore();
      for(const [a,b] of [[r1,A],[L,r0]]) {
        c.fillStyle=goldFill(c,ax-P(A),ay-P(A),ax+P(A),ay);
        ring(c,ax,ay,P(a),P(b),Math.PI,tau); c.fill();
      }
      // The gilt bar the hemispheres stand on, with the maker's script under the moon setting nut.
      c.fillStyle=goldFill(c,0,Y(S),0,Y(S-R.bar));
      c.fillRect(X(-S),Y(S),P(2*S),P(R.bar));
      c.strokeStyle='rgba(70,46,12,.75)'; c.lineWidth=Math.max(1,P(.0012));
      for(const y of [S-.003,S-R.bar+.003]) { c.beginPath(); c.moveTo(X(-S+.006),Y(y)); c.lineTo(X(S-.006),Y(y)); c.stroke(); }
      c.fillStyle='#3b2709'; c.textAlign='center'; c.textBaseline='middle';
      c.font=`italic ${Math.round(P(.0145))}px "Snell Roundhand", "Brush Script MT", Georgia, cursive`;
      c.fillText('Minest',cx,Y(S-R.bar*.68));

      // Chapter ring: silvered, railway minute track, five-minute dots, bosses, engraved flowers, gilt rims.
      const sil=c.createRadialGradient(cx,cy,P(R.in),cx,cy,P(R.out));
      sil.addColorStop(0,'#f1e9d4'); sil.addColorStop(.6,'#ebe1c8'); sil.addColorStop(1,'#ddd0b0');
      c.fillStyle=sil; ring(c,cx,cy,P(R.in),P(R.out)); c.fill();
      for(let i=0;i<90;i++) {
        c.strokeStyle=i%2 ? 'rgba(255,252,240,.10)' : 'rgba(120,100,60,.06)'; c.lineWidth=1;
        c.beginPath(); c.arc(cx,cy,P(R.in+(R.out-R.in)*i/90),0,tau); c.stroke();
      }
      c.strokeStyle='#16120c'; c.lineWidth=Math.max(1.2,P(.0013));
      for(const r of [.2588,.2462]) { c.beginPath(); c.arc(cx,cy,P(r),0,tau); c.stroke(); }
      c.fillStyle='#16120c';
      for(let i=0;i<60;i+=2) {
        const a0=-Math.PI/2+i*tau/60, a1=a0+tau/60;
        ring(c,cx,cy,P(.2474),P(.2576),a0,a1); c.fill();
      }
      for(let i=0;i<12;i++) {
        const a=i*Math.PI/6;
        c.beginPath(); c.arc(cx+P(.2405)*Math.sin(a),cy-P(.2405)*Math.cos(a),P(.0026),0,tau); c.fill();
      }
      for(let i=0;i<12;i++) {
        const a=i*Math.PI/6, x=cx+P(R.boss)*Math.sin(a), y=cy-P(R.boss)*Math.cos(a);
        const g=c.createRadialGradient(x-P(.008),y-P(.01),P(.004),x,y,P(R.bossR));
        g.addColorStop(0,'#f8f2e2'); g.addColorStop(1,'#e2d6b8');
        c.fillStyle=g; c.beginPath(); c.arc(x,y,P(R.bossR),0,tau); c.fill();
        c.strokeStyle='rgba(40,32,20,.8)'; c.lineWidth=Math.max(1,P(.0011)); c.stroke();
        c.strokeStyle='rgba(255,255,255,.55)'; c.beginPath(); c.arc(x,y,P(R.bossR-.0018),Math.PI*.9,Math.PI*1.6); c.stroke();
        const b=a+Math.PI/12;
        engravedSpray(c,cx+P(R.boss)*Math.sin(b),cy-P(R.boss)*Math.cos(b),b,P(.021));
      }
      c.fillStyle=goldFill(c,cx-P(R.in),cy-P(R.in),cx+P(R.in),cy+P(R.in));
      ring(c,cx,cy,P(R.in-.008),P(R.in)); c.fill();
      ring(c,cx,cy,P(R.out),P(R.out+.004)); c.fill();
      // Seconds ring at the top of the centre.
      const sx=cx, sy=Y(secondsAt);
      c.fillStyle=sil; ring(c,sx,sy,P(.037),P(.056)); c.fill();
      c.strokeStyle='#16120c';
      for(const r of [.0555,.0375]) { c.lineWidth=Math.max(1,P(.0009)); c.beginPath(); c.arc(sx,sy,P(r),0,tau); c.stroke(); }
      for(let i=0;i<60;i++) {
        const a=i*tau/60, r0=(i%5 ? .0515 : .049);
        c.lineWidth=i%5 ? Math.max(.8,P(.0006)) : Math.max(1.2,P(.0011));
        c.beginPath(); c.moveTo(sx+P(r0)*Math.sin(a),sy-P(r0)*Math.cos(a)); c.lineTo(sx+P(.0555)*Math.sin(a),sy-P(.0555)*Math.cos(a)); c.stroke();
      }
      c.fillStyle='#16120c'; c.font=`${Math.round(P(.0085))}px Georgia, serif`; c.textAlign='center'; c.textBaseline='middle';
      for(let n=10;n<=60;n+=10) {
        const a=n/60*tau;
        c.fillText(String(n),sx+P(.0435)*Math.sin(a),sy-P(.0435)*Math.cos(a));
      }
      // Winding holes with turned collars.
      for(const [x,y] of arbors) {
        c.fillStyle=goldFill(c,X(x-.016),Y(y+.016),X(x+.016),Y(y-.016));
        c.beginPath(); c.arc(X(x),Y(y),P(.0165),0,tau); c.fill();
        c.fillStyle='#050505'; c.beginPath(); c.arc(X(x),Y(y),P(.0105),0,tau); c.fill();
      }
      // Gilt border of the plate.
      c.strokeStyle=goldFill(c,0,0,W,H); c.lineWidth=P(.012);
      c.beginPath();
      const e=.006;
      c.moveTo(X(-A+e),Y(S)); c.lineTo(X(-S+e),Y(S)); c.lineTo(X(-S+e),Y(-S+e)); c.lineTo(X(S-e),Y(-S+e)); c.lineTo(X(S-e),Y(S));
      c.lineTo(X(A-e),Y(S)); c.stroke();
    },{metalness:.62,roughness:.36,envMapIntensity:.85});
    profile(dial,brass,plate,0,0,-.016,.016,.003).name='Brass dial plate';
    flat(dial,face,facePlate,0,0,.006);
    // A dark mask board fills the hood opening around the plate, as on the clock.
    const board=new T.Shape();
    board.moveTo(-.37,-.40); board.lineTo(.37,-.40); board.lineTo(.37,.62); board.lineTo(-.37,.62); board.closePath();
    board.holes.push(outline());
    mesh(dial,new T.ShapeGeometry(board,32),material(0x3a2012,0,.6,{clearcoat:.5,clearcoatRoughness:.2}),0,0,-.03,false).name='Dial mask board';

    // Moon disc: 59 teeth, two engraved gilt moons on a starry blue sky, one tooth a day.
    const moonR=.178, moonAt=.095, moonFace=.052;
    const moon=turn(dial,'Moon-phase disc (59 teeth)',0,S,-.006);
    const sky=painted(1024,1024,c => {
      const g=c.createRadialGradient(512,512,60,512,512,512);
      g.addColorStop(0,'#1f3a96'); g.addColorStop(.7,'#16287a'); g.addColorStop(1,'#0c1650');
      c.fillStyle=g; c.fillRect(0,0,1024,1024);
      const star=(x,y,r,fill,edge) => {
        c.beginPath();
        for(let j=0;j<10;j++) { const a=-Math.PI/2+j*Math.PI/5, rr=j%2 ? r*.42 : r; c.lineTo(x+rr*Math.cos(a),y+rr*Math.sin(a)); }
        c.closePath(); c.fillStyle=fill; c.fill();
        if(edge) { c.strokeStyle=edge; c.lineWidth=1.4; c.stroke(); }
      };
      for(let i=0;i<1100;i++) {
        const x=hash(i+.13)*1024, y=hash(i+.57)*1024, big=hash(i+.91);
        const r=big>.93 ? 10+hash(i+.3)*8 : big>.75 ? 5+hash(i+.3)*4 : 1.6+hash(i+.3)*2.6;
        star(x,y,r,big>.97 ? '#0b1030' : i%5 ? '#f2d688' : '#fff3cf',big>.93 ? '#8a6420' : null);
      }
      const fy=moonAt/(2*moonR)*1024, fr=moonFace/(2*moonR)*1024;
      for(const y of [512-fy,512+fy]) {
        c.save(); c.translate(512,y); if(y>512) c.rotate(Math.PI);
        const m=c.createRadialGradient(-fr*.3,-fr*.35,fr*.1,0,0,fr);
        m.addColorStop(0,'#fff0b8'); m.addColorStop(.55,'#e6bd62'); m.addColorStop(1,'#a77a2c');
        c.fillStyle=m; c.beginPath(); c.arc(0,0,fr,0,tau); c.fill();
        c.strokeStyle='rgba(92,60,16,.75)'; c.lineWidth=2.2; c.stroke();
        c.lineWidth=2.4; c.lineCap='round';
        for(const sx of [-1,1]) {
          c.beginPath(); c.moveTo(sx*fr*.5,-fr*.14); c.quadraticCurveTo(sx*fr*.3,-fr*.26,sx*fr*.1,-fr*.13); c.stroke();
          c.beginPath(); c.moveTo(sx*fr*.47,-fr*.1); c.quadraticCurveTo(sx*fr*.3,-fr*.02,sx*fr*.13,-fr*.1); c.stroke();
          c.beginPath(); c.moveTo(sx*fr*.56,-fr*.33); c.quadraticCurveTo(sx*fr*.32,-fr*.42,sx*fr*.1,-fr*.3); c.stroke();
          c.beginPath(); c.arc(sx*fr*.42,fr*.22,fr*.13,0,tau); c.strokeStyle='rgba(150,96,30,.35)'; c.stroke();
          c.strokeStyle='rgba(92,60,16,.75)';
        }
        c.beginPath(); c.moveTo(0,-fr*.1); c.quadraticCurveTo(-fr*.07,fr*.12,fr*.04,fr*.16); c.stroke();
        c.beginPath(); c.moveTo(-fr*.22,fr*.36); c.quadraticCurveTo(0,fr*.44,fr*.22,fr*.36); c.stroke();
        c.beginPath(); c.moveTo(-fr*.12,fr*.42); c.quadraticCurveTo(0,fr*.47,fr*.12,fr*.42); c.stroke();
        c.restore();
      }
    },{metalness:.3,roughness:.42});
    mesh(moon,new T.CircleGeometry(moonR,96),sky,0,0,0,false);
    // Engraved silvered hemispheres: the Americas on the left, Europe, Africa and Asia on the right.
    const lands=[
      [[[-.75,.62],[-.62,.46],[-.46,.3],[-.26,.2],[-.06,.12],[.04,.04],[.0,.18],[-.06,.27],[.1,.3],[.16,.4],[.27,.47],[.36,.6],
        [.3,.78],[.06,.7],[-.05,.82],[-.32,.9],[-.58,.82]],[[.44,.86],[.6,.8],[.55,.66],[.4,.72]],[[.12,.12],[.42,.09],[.52,0],[.1,0]]],
      [[[-.55,.08],[-.62,.3],[-.46,.45],[-.15,.48],[.04,.46],[.16,.3],[.3,.16],[.2,0],[-.46,0]],
        [[-.5,.6],[-.44,.72],[-.3,.86],[0,.92],[.4,.9],[.7,.72],[.82,.5],[.62,.34],[.48,.14],[.36,.1],[.26,.3],[.06,.5],[-.3,.56]]]
    ];
    const hemiR=.074, hemiX=.09;
    [-1,1].forEach((side,index) => {
      const map=painted(512,256,c => {
        const g=c.createLinearGradient(0,0,512,256);
        g.addColorStop(0,'#f0ecdf'); g.addColorStop(1,'#c9c1aa');
        c.fillStyle=g; c.fillRect(0,0,512,256);
        const U=x=>256+x*256, V=y=>256-y*256;
        c.fillStyle='rgba(150,130,90,.28)'; c.strokeStyle='rgba(50,42,28,.85)'; c.lineWidth=1.6;
        for(const land of lands[index]) {
          c.beginPath(); land.forEach(([x,y],i) => i ? c.lineTo(U(x),V(y)) : c.moveTo(U(x),V(y))); c.closePath(); c.fill(); c.stroke();
        }
        c.strokeStyle='rgba(50,42,28,.6)'; c.lineWidth=1.1;
        for(let i=1;i<6;i++) { c.beginPath(); c.ellipse(256,256,256*Math.sin(i*Math.PI/12),256,0,Math.PI,tau); c.stroke(); }
        c.beginPath(); c.moveTo(256,0); c.lineTo(256,256); c.stroke();
        for(let i=1;i<6;i++) {
          const y=Math.sin(i*Math.PI/12), w=Math.cos(i*Math.PI/12);
          c.beginPath(); c.moveTo(U(-w),V(y)); c.lineTo(U(w),V(y)); c.stroke();
        }
        c.fillStyle='rgba(40,34,22,.8)'; c.font='italic 13px Georgia, serif'; c.textAlign='center';
        const labels=index ? [['EUROPA',-.05,.74],['AFRICA',-.2,.24],['ASIA',.45,.6]] : [['NORTH',-.25,.6],['AMERICA',-.2,.5],['ATLANTIC',.45,.25]];
        for(const [t,x,y] of labels) c.fillText(t,U(x),V(y));
      },{metalness:.45,roughness:.38});
      const hump=new T.Shape();
      hump.moveTo(hemiR,0); hump.absarc(0,0,hemiR,0,Math.PI,false); hump.closePath();
      flat(dial,map,hump,side*hemiX,S,.008).name='Hemisphere hump';
      mesh(dial,new T.TorusGeometry(hemiR,.0035,8,40,Math.PI),bright,side*hemiX,S,.009);
    });
    cylinder(dial,bright,0,S-.011,.010,.0075,.007).name='Moon setting nut';
    // Raised gilt rims of the chapter ring and moon window.
    mesh(dial,new T.TorusGeometry(R.out+.002,.0022,6,120),bright,0,0,.007);
    mesh(dial,new T.TorusGeometry(R.in-.004,.0038,6,120),brass,0,0,.007);
    mesh(dial,new T.TorusGeometry(L+.004,.0035,6,60,Math.PI),bright,0,S,.007);
    // Applied gilt Roman numerals, read from the centre (VI upside down), one in each boss.
    function numeral(text,h) {
      const thick=h*.17, thin=h*.075, serif=h*.075, shapes=[], quad=pts => {
        const s=new T.Shape(); s.moveTo(...pts[0]); for(const p of pts.slice(1)) s.lineTo(...p); s.closePath(); shapes.push(s);
      };
      let x=0;
      for(const ch of text) {
        const w=ch==='I' ? thick+serif*1.4 : h*.6;
        const bars=(x0,x1) => { quad([[x0,0],[x1,0],[x1,serif],[x0,serif]]); quad([[x0,h-serif],[x1,h-serif],[x1,h],[x0,h]]); };
        if(ch==='I') {
          const m=x+w/2;
          quad([[m-thick/2,0],[m+thick/2,0],[m+thick/2,h],[m-thick/2,h]]); bars(x,x+w);
        } else if(ch==='V') {
          const m=x+w/2;
          quad([[x+w*.04,h],[x+w*.04+thick,h],[m+thick*.35,0],[m-thick*.35,0]]);
          quad([[x+w*.96-thin,h],[x+w*.96,h],[m+thin*.3,thin*.4],[m-thin*.2,thin*.4]]);
          quad([[x-w*.04,h-serif],[x+w*.12+thick,h-serif],[x+w*.12+thick,h],[x-w*.04,h]]);
          quad([[x+w*.86-thin,h-serif],[x+w*1.04,h-serif],[x+w*1.04,h],[x+w*.86-thin,h]]);
        } else {
          quad([[x+w*.06,h],[x+w*.06+thick,h],[x+w*.94,0],[x+w*.94-thick,0]]);
          quad([[x+w*.94-thin,h],[x+w*.94,h],[x+w*.06+thin,0],[x+w*.06,0]]);
          bars(x-w*.04,x+w*.36); bars(x+w*.64,x+w*1.04);
        }
        x+=w+h*.06;
      }
      const geometry=new T.ExtrudeGeometry(shapes,{depth:.0032,bevelEnabled:true,bevelThickness:.0007,bevelSize:.0005,bevelSegments:1,curveSegments:2});
      geometry.translate(-(x-h*.06)/2,-h/2,0);
      return geometry;
    }
    ['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'].forEach((s,i) => {
      const a=i*Math.PI/6;
      const item=mesh(dial,numeral(s,.049),bright,R.boss*Math.sin(a),R.boss*Math.cos(a),.0065,false);
      item.rotation.z=-a;
      item.name='Applied gilt numeral '+s;
    });

    const keys=[];
    for (const [x,y] of arbors) {
      cylinder(dial,bright,x,y,.010,.015,.008);
      box(dial,steel,x,y,.016,.010,.010,.008);
      const key=turn(dial,'Removable winding crank',x,y,.019);
      cylinder(key,steel,0,0,.024,.008,.049);
      const arm=box(key,brass,0,.030,.048,.012,.068,.013);
      arm.name='Forged key crank';
      cylinder(key,brass,0,.060,.068,.010,.043);
      cylinder(key,steel,0,.060,.089,.013,.018);
      key.visible=false;
      keys.push(key);
    }
    const blackSteel=material(0x0b0b0d,.55,.3,{clearcoat:.6,clearcoatRoughness:.2});
    const lever=(x,name) => {
      const g=turn(dial,name,x,-.04,.012);
      cylinder(g,bright,0,0,0,.006,.005);
      box(g,blackSteel,0,.013,.003,.005,.026,.003);
      return g;
    };
    const melodyLever=lever(.283,'Chime selection lever'), silentLever=lever(-.283,'Chime/silent lever');
    const seconds = turn(dial,'Subsidiary seconds hand',0,secondsAt,.024);
    box(seconds,blackSteel,0,.016,0,.0035,.05,.003);
    cylinder(seconds,blackSteel,0,0,.004,.005,.004);
    const hour = turn(dial,'Hour hand',0,0,.020);
    const minute = turn(dial,'Minute hand',0,0,.027);
    // Pierced serpentine hands: a scrolled heart on the hour hand, a smaller one on the minute hand.
    for (const [hand, length, width, heart] of [[hour,.168,.016,.62],[minute,.246,.009,.66]]) {
      const s = new T.Shape(), at=length*heart, wide=width*(hand===hour ? 2.2 : 2.9);
      s.moveTo(-width*.55,-.04); s.lineTo(width*.55,-.04);
      s.bezierCurveTo(width*.5,length*.25,width*.35,at-wide*1.4,width*.4,at-wide*.95);
      s.bezierCurveTo(wide*1.2,at-wide*1.2,wide*1.15,at+wide*.15,wide*.35,at+wide*.55);
      s.bezierCurveTo(width*.6,at+wide*.75,width*.35,length*.9,0,length);
      s.bezierCurveTo(-width*.35,length*.9,-width*.6,at+wide*.75,-wide*.35,at+wide*.55);
      s.bezierCurveTo(-wide*1.15,at+wide*.15,-wide*1.2,at-wide*1.2,-width*.4,at-wide*.95);
      s.bezierCurveTo(-width*.35,at-wide*1.4,-width*.5,length*.25,-width*.55,-.04);
      s.closePath();
      for(const side of [-1,1]) {
        const hole=new T.Path();
        hole.absellipse(side*wide*.42,at-wide*.15,wide*.27,wide*.36,0,tau,side<0);
        s.holes.push(hole);
      }
      const eye=new T.Path(); eye.absellipse(0,at+wide*.62,width*.22,wide*.22,0,tau,true); s.holes.push(eye);
      profile(hand,blackSteel,s,0,0,0,.004,.001);
      const collar=new T.Path(); collar.absarc(0,0,width*1.25,0,tau,false);
      profile(hand,blackSteel,new T.Shape(collar.getPoints(24)),0,0,0,.004,.0008);
    }
    cylinder(dial,bright,0,0,.036,.012,.010);
    return { dial, hour, minute, seconds, moon, keys, melodyLever, silentLever };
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

  // Chime programmes. Bells 1 (low) … 8 (high) are a major octave on tubes 1–8; tube 0 is the hour tube.
  // Quarter sequences after the 8-bell Whittington (Herschede) and St Michael's tables, and the
  // Westminster quarters mapped onto the same octave (4-bell D G A B → bells 1 4 5 6).
  const westminster=[[4,3,2,1],[2,4,3,1],[2,3,4,2],[4,2,3,1],[1,3,4,2]].map(p=>p.map(b=>[0,1,4,5,6][b]));
  const TUNES=[
    { id:'westminster', name:'Westminster', label:'西敏寺', gap:.74,
      quarters:[[0],[1,2],[3,4,0],[1,2,3,4]].map(q=>q.map(i=>westminster[i])) },
    { id:'whittington', name:'Whittington', label:'惠廷顿', gap:.40,
      quarters:[[[8,7,6,5,4,3,2,1]],
        [[8,2,7,3,6,4,5,1],[8,6,4,2,7,5,3,1]],
        [[8,7,4,3,6,5,2,1],[2,4,6,8,5,2,3,1],[8,7,6,5,4,3,2,1]],
        [[8,2,7,3,6,4,5,1],[8,6,4,2,7,5,3,1],[8,7,4,3,6,5,2,1],[2,4,6,8,5,2,3,1]]] },
    { id:'stmichael', name:'St. Michael', label:'圣米迦勒', gap:.40,
      quarters:[[[8,7,6,5,4,3,2,1]],
        [[8,2,3,4,7,5,6,1],[5,4,3,6,2,7,8,1]],
        [[7,8,3,4,2,5,6,1],[5,7,3,8,4,2,6,1],[8,7,6,5,4,3,2,1]],
        [[8,2,3,4,7,5,6,1],[5,4,3,6,2,7,8,1],[7,8,3,4,2,5,6,1],[5,7,3,8,4,2,6,1]]] }
  ];
  const TUBE_HZ=[146.83,...[0,2,4,5,7,9,11,12].map(s=>293.66*2**(s/12))];

  function createLongcase(parent) {
    const brass = material(0xb08a4a,.95,.52,{envMapIntensity:.95});
    const bright = material(0xd0a85c,1,.40,{envMapIntensity:1.05});
    const steel = material(0x1b2f58,.92,.36,{envMapIntensity:1});
    const nickel = material(0xa9aba6,.95,.40,{envMapIntensity:1});
    const dark = material(0x3f2517,.78,.52);
    const forgedIron = material(0x2b2f36,.85,.62,{envMapIntensity:.8});
    const tubeBrass = material(0xd6b46c,1,.24,{envMapIntensity:1.15});
    const leather = material(0x5a2a1e,0,.9);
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
    for (const mat of [brass,bright,steel,nickel,tubeBrass]) mat.roughnessMap=metalRoughness;
    const fileMarks = painted(256,256,c => {
      c.fillStyle='#736d65'; c.fillRect(0,0,256,256);
      for(let i=0;i<340;i++) {
        const y=i*47%256;
        c.strokeStyle=i%3?'rgba(219,199,166,.23)':'rgba(41,38,36,.37)';
        c.lineWidth=.5+i%3*.43;
        c.beginPath(); c.moveTo(0,y); c.lineTo(256,y+(i%11)-5); c.stroke();
      }
    }).map;
    const filed = brass.clone();
    for(const mat of [filed,forgedIron]){
      mat.bumpMap=fileMarks;
      mat.bumpScale=.0005;
    }
    const cable = material(0x8d8f91,.9,.42);
    const turned = points => new T.LatheGeometry(points.map(([a,b])=>new T.Vector2(a,b)),28);
    function screw(parent,x,y,z,r,slotTurn=0) {
      const head=mesh(parent,turned([[0,0],[r,0],[r,r*.24],[r*.82,r*.48],[r*.42,r*.62],[0,r*.66]]),steel,x,y,z);
      head.rotation.x=Math.PI/2;
      box(parent,dark,x,y,z+r*.60,r*1.72,r*.20,r*.20).rotation.z=slotTurn;
      return head;
    }
    const {group:frame,hoodDoor,trunkDoor} = createCase(parent,brass,bright,dark);
    const face = createDial(parent,brass,bright,steel);
    const m = turn(parent,'Eight-day three-train tubular chime movement',0,dialHeight,.070);
    m.scale.setScalar(MOVE);
    const structures = turn(m,'Plates and four pillars',0,0,0);
    const plateShape = () => {
      const s=new T.Shape();
      for (const [i,[x,y]] of [[-1.92,-1.25],[1.92,-1.25],[2.0,-1.17],[2.0,1.43],
        [1.92,1.51],[-1.92,1.51],[-2.0,1.43],[-2.0,-1.17]].entries()) s[i ? 'lineTo' : 'moveTo'](x,y);
      s.closePath();
      return s;
    };
    profile(structures,brass,plateShape(),0,0,-.4535,.07,.02).name = 'Solid rear movement plate';
    const plaque = painted(480,100,c => {
      c.fillStyle='#4e3320'; c.fillRect(0,0,480,100);
      c.strokeStyle='#c29660'; c.lineWidth=3; c.strokeRect(5,5,470,90);
      c.textAlign='center'; c.fillStyle='#deb679'; c.font='37px Georgia'; c.fillText('M I N E S T',240,47);
      c.font='15px Georgia'; c.fillText('8 - D A Y   •   3 - T R A I N   •   9   T U B E S',240,73);
    },{metalness:.52});
    mesh(structures,new T.PlaneGeometry(1.5,.31),plaque,0,1.30,.468,false).name='Engraved maker’s plate';
    for(const [x,y] of [[-1.82,-1.10],[1.82,-1.10],[-1.82,1.36],[1.82,1.36]]) {
      const pillar=mesh(structures,new T.LatheGeometry([[0,-.36],[.110,-.36],[.112,-.33],
        [.075,-.30],[.064,-.26],[.088,-.22],[.108,-.18],[.080,-.15],[.059,-.09],
        [.059,.09],[.086,.14],[.102,.17],[.082,.20],[.065,.25],[.079,.29],[.110,.33],[0,.36]]
        .map(([a,b])=>new T.Vector2(a,b)),32),brass,x,y,0);
      pillar.name='Turned movement pillar';
      pillar.rotation.x=Math.PI/2;
      cylinder(structures,bright,x,y,.47,.10,.06).name='Pillar nut';
      cylinder(structures,bright,x,y,-.47,.10,.06);
    }
    for(const side of [-1,1]) box(structures,brass,side*1.6,-1.48,0,.22,.46,.5).name='Movement mounting bracket';
    const module = .01684;
    const arbors = [];
    function arbor(name,x,y) {
      const g = turn(m,name,x,y,0);
      arbors.push(g);
      const shaft=mesh(g,turned([[0,-.47],[.013,-.47],[.013,-.43],[.027,-.42],[.031,-.38],[.036,-.18],
        [.040,0],[.036,.18],[.031,.38],[.027,.42],[.013,.43],[.013,.47],[0,.47]]),nickel,0,0,0);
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
    const cableRadius=.13;
    function drum(g) {
      const barrel=turn(g,'Cable drum',0,0,0);
      cylinder(barrel,brass,0,0,-.195,cableRadius-.006,.27);
      for(let i=0;i<20;i++) molding(barrel,cable,0,0,-.318+i*.0135,cableRadius,.006);
      for(const z of [-.345,-.045]) cylinder(barrel,bright,0,0,z,cableRadius+.05,.03);
      gear(barrel,24,-.02,false,.016).name='24-tooth winding ratchet';
      rod(g,forgedIron,[.21,.16,.03],[.15,.06,.03],.020).name='Ratchet click';
      screw(g,.21,.16,.045,.026,.6);
      const clickSpring=mesh(g,new T.TorusGeometry(.25,.008,6,22,1.35),steel,0,0,.03);
      clickSpring.name='Click spring';
      clickSpring.rotation.z=.72;
      box(g,nickel,0,0,.82,.098,.098,.70).name='Winding square';
      return barrel;
    }
    // Going train (centre): 96/12 · 64/8 · 60/8, 30-tooth escape wheel, one turn a minute.
    const center = arbor('Going • centre wheel',0,0);
    const great = arbor('Going • great wheel and cable drum',0,-(96+12)*module/2);
    const goingDrum=drum(great);
    gear(great,96,.12,true,module,Math.PI/2);
    gear(center,12,.096,false,module,Math.PI/2+Math.PI/12);
    const third = link(center,64,8,.95,'Going • third wheel',-.10);
    const escape = link(third,60,8,2.2,'Going • escape wheel',.05);
    gear(escape,30,.22,true,.017,0,.032);
    // Hour strike train (left): 84/12 to the eight-pin wheel, pallet, warning, fly.
    const strikeGreat = arbor('Strike • great wheel and cable drum',-1.091,-.545);
    const strikeDrum=drum(strikeGreat);
    const strikeWheelTeeth=84, strikePinionLeaves=12, hammerPins=8;
    const pin = link(strikeGreat,strikeWheelTeeth,strikePinionLeaves,1.45,'Strike • pin wheel',.26,
      .01575);
    const pallet = link(pin,48,6,.95,'Strike • pallet wheel',-.20);
    const warning = link(pallet,44,8,2.0,'Strike • warning wheel',.02);
    const fly = link(warning,36,8,2.6,'Strike • fan fly',.30);
    cylinder(pin,brass,0,0,.10,.30,.04);
    for(let i=0;i<hammerPins;i++){
      const a=(i+.70)*tau/hammerPins;
      cylinder(pin,nickel,.264*Math.cos(a),.264*Math.sin(a),.15,.026,.08);
    }
    box(fly,nickel,0,0,.33,.58,.042,.030);
    for(const x of [-.29,.29]) box(fly,bright,x,.063,.33,.27,.175,.018);
    cylinder(warning,bright,0,0,-.13,.144,.042);
    cylinder(warning,steel,.103,0,-.08,.023,.09);
    // Chime train (right): 80/10 to the cylinder drive, warning wheel, fly.
    const chimeGreat = arbor('Chime • great wheel and cable drum',1.091,-.545);
    const chimeDrum=drum(chimeGreat);
    const second = link(chimeGreat,80,10,1.4,'Chime • second wheel and cylinder drive',.26,.015);
    const chimeWarning = link(second,60,6,1.9,'Chime • warning wheel',.14,.015);
    const chimeFly = link(chimeWarning,40,8,1.2,'Chime • fan fly',-.18,.015);
    box(chimeFly,nickel,0,0,-.24,.52,.040,.030);
    for(const x of [-.26,.26]) box(chimeFly,bright,x,.058,-.24,.24,.16,.018);
    const drive=turn(m,'Bevel drive to the chime cylinder',second.position.x,second.position.y,.40);
    rod(drive,steel,[0,0,0],[0,1.55-second.position.y,0],.035);
    mesh(drive,new T.CylinderGeometry(.06,.13,.08,20),bright,0,.08,0);
    mesh(drive,new T.CylinderGeometry(.13,.06,.08,20),bright,0,1.55-second.position.y,0);

    const bridge = turn(m,'Cutaway front plate bearings',0,0,0);
    const front=plateShape();
    for (const side of [-1,1]) {
      const opening=new T.Path();
      for (const [i,[x,y]] of [[.22,-1.02],[1.72,-1.02],[1.80,-.94],[1.80,1.22],[1.72,1.30],[.22,1.30],
        [.16,1.24],[.16,-.96]].entries()) opening[i ? 'lineTo' : 'moveTo'](side*x,y);
      opening.closePath();
      front.holes.push(opening);
    }
    profile(bridge,brass,front,0,0,.3795,.07,.016).name='Skeletonised front plate';
    for (const y of [-.52,.52]) screw(bridge,0,y,.47,.05,y);
    const ax = escape.position.x, ay = escape.position.y+.29;
    for(const g of arbors){
      const {x,y}=g.position;
      cylinder(structures,dark,x,y,-.45,.11,.03);
      cylinder(structures,bright,x,y,-.47,.074,.021);
    }
    for(const [x,y,side] of [[ax,ay,1],[fly.position.x,fly.position.y,-1],[chimeFly.position.x,chimeFly.position.y,1],
      [strikeGreat.position.x,strikeGreat.position.y,-1],[chimeGreat.position.x,chimeGreat.position.y,1],
      [pin.position.x,pin.position.y,-1],[second.position.x,second.position.y,1]]) {
      const stop=side*1.84;
      rod(bridge,brass,[stop,y,.40],[x,y,.40],.055);
      cylinder(bridge,brass,x,y,.40,.12,.07);
      molding(bridge,bright,x,y,.44,.066,.012);
      cylinder(bridge,nickel,x,y,.45,.028,.03);
    }
    // Graham deadbeat anchor; the crutch reaches behind the back plate to the pendulum leader.
    const anchor = turn(m,'Graham deadbeat anchor and crutch',ax,ay,.22);
    const anchorShape=new T.Shape();
    anchorShape.moveTo(-.283,-.21);
    anchorShape.quadraticCurveTo(-.19,.06,0,.071);
    anchorShape.quadraticCurveTo(.19,.06,.283,-.21);
    anchorShape.lineTo(.237,-.248);
    anchorShape.quadraticCurveTo(.13,.016,0,-.005);
    anchorShape.quadraticCurveTo(-.13,.016,-.224,-.245);
    anchorShape.closePath();
    profile(anchor,nickel,anchorShape,0,0,-.02,.045,.009);
    rod(anchor,nickel,[0,0,.05],[0,0,-1.17],.022);
    rod(anchor,steel,[0,0,-1.17],[0,-1.45,-1.17],.030);
    for(const side of [-1,1]) rod(anchor,nickel,[side*.07,-1.45,-1.17],[side*.07,-1.45,-1.32],.022);
    const suspend=turn(m,'Seconds pendulum and suspension spring',ax,ay+.32,-1.25);
    const pendulum=suspend;
    const cock=turn(structures,'Back cock carrying the suspension',ax,ay+.36,-.80);
    box(cock,brass,0,0,0,.44,.10,.70);
    box(cock,brass,0,-.12,-.40,.30,.30,.08);
    for (const side of [-1,1]) {
      box(cock,brass,side*.17,-.10,.30,.10,.28,.08);
      screw(cock,side*.17,-.14,.34,.034,side);
    }
    rod(pendulum,steel,[0,0,0],[0,-.42,0],.012).name='Suspension spring';
    box(pendulum,brass,0,-.9,0,.16,.96,.03);
    rod(pendulum,brass,[0,-1.35,0],[0,-8.4,0],.055).name='Pendulum rod';
    // Lyre: a wide pierced brass plate, crested with horn scrolls, S-shaped cheeks, strings between.
    const lyre=turn(pendulum,'Lyre pendulum',0,-8.4,0);
    const lyreArt=painted(512,640,c => {
      const P=(x,y)=>[256+x,y], strokes=[], strings=[];
      for(const side of [-1,1]) {
        const S=(x,y)=>[256+side*x,y];
        const curve=(pts,w) => strokes.push({pts:pts.map(([x,y])=>S(x,y)),w});
        const bez=(p0,p1,p2,p3,n=24) => Array.from({length:n+1},(_,i)=>{ const t=i/n,u=1-t;
          return [u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]; });
        curve(bez([0,40],[60,0],[190,10],[205,70]),20);
        strokes.push({...castScroll(c,...S(165,92),42,side>0 ? -.3 : Math.PI+.3,side,18)});
        curve(bez([95,135],[250,170],[80,300],[150,360]),22);
        curve(bez([150,360],[230,420],[120,520],[60,560]),20);
        strokes.push({...castScroll(c,...S(92,530),36,side>0 ? 2.4 : Math.PI-2.4,-side,16)});
        strokes.push({...castScroll(c,...S(150,250),30,side>0 ? 0 : Math.PI,side,12)});
        strokes.push({...castScroll(c,...S(80,420),26,side>0 ? Math.PI : 0,-side,11)});
        curve([[20,132],[110,132]],18);
        curve([[30,575],[110,560]],16);
      }
      strokes.push({pts:[P(0,585),P(0,630)],w:24});
      for(const x of [-60,-36,-12,12,36,60]) strings.push({pts:[P(x,140),P(x,565)],w:6});
      gild(c,strings,'rgba(0,0,0,.5)');
      gild(c,strokes);
      c.fillStyle='#d9b360'; c.strokeStyle='#6a4813'; c.lineWidth=3;
      for(const [y,r] of [[132,28],[575,22],[34,20]]) { c.beginPath(); c.arc(256,y,r,0,tau); c.fill(); c.stroke(); }
    },{metalness:.85,roughness:.3,alphaTest:.5,side:T.DoubleSide});
    const plate=mesh(lyre,new T.PlaneGeometry(5.1,6.4),lyreArt,0,-3.2,.03,true);
    plate.name='Pierced brass lyre plate';
    rod(pendulum,brass,[0,-14.4,0],[0,-18.75,0],.055);
    const bobY=-18.75;
    const bob=mesh(pendulum,turned([[0,-.12],[.9,-.11],[1.7,-.07],[1.98,-.02],[2.0,.02],[1.85,.07],[1.0,.12],[0,.14]]),
      bright,0,bobY,0);
    bob.name='Pendulum bob';
    bob.rotation.x=Math.PI/2;
    const filigree=painted(512,512,c => {
      c.fillStyle='#14110c'; c.fillRect(0,0,512,512);
      const strokes=[];
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4, ca=Math.cos(a), sa=Math.sin(a);
        const at=(r,o)=>[256+r*Math.cos(a+o),256+r*Math.sin(a+o)];
        strokes.push(castScroll(c,...at(70,0),34,a+1.6,1,13));
        strokes.push(castScroll(c,...at(150,.2),40,a+2.2,-1,13));
        strokes.push(castScroll(c,...at(150,-.2),40,a-2.2,1,13));
        strokes.push(castScroll(c,...at(215,Math.PI/8),30,a+Math.PI,1,11));
        strokes.push({pts:[at(100,0),at(122,.12),at(150,.2)].map(p=>p),w:11});
        strokes.push({pts:[[256+ca*20,256+sa*20],at(60,0)],w:12});
      }
      gild(c,strokes);
      c.strokeStyle='#c99d45'; c.lineWidth=12;
      c.beginPath(); c.arc(256,256,246,0,tau); c.stroke();
      c.fillStyle='#d9b360'; c.beginPath(); c.arc(256,256,22,0,tau); c.fill();
    },{metalness:.75,roughness:.36});
    mesh(pendulum,new T.CircleGeometry(1.3,64),filigree,0,bobY,.145,false).name='Pierced bob centre';
    molding(pendulum,brass,0,bobY,.14,1.33,.06);
    const rating=mesh(pendulum,new T.CylinderGeometry(.13,.13,.18,20),brass,0,bobY-2.12,0);
    rating.name='Pendulum regulator';
    rod(pendulum,brass,[0,bobY-2.0,0],[0,bobY-2.3,0],.04);
    // Three cable weights, Ø60 × 278 mm brass shells on 2:1 pulleys.
    const weights=[];
    const pulleyR=.15, shellR=.545, shellL=5.05, wz=-.12;
    const weightBand=painted(512,128,c => {
      c.fillStyle='#14110c'; c.fillRect(0,0,512,128);
      const strokes=[];
      for(let i=0;i<6;i++) {
        const x=i*512/6+42;
        strokes.push(castScroll(c,x-18,44,26,Math.PI*.9,1,9),castScroll(c,x+18,84,26,-Math.PI*.1,1,9));
        strokes.push({pts:[[x-40,70],[x,62],[x+40,58]],w:9});
      }
      gild(c,strokes);
      c.fillStyle='#c99d45'; c.fillRect(0,0,512,8); c.fillRect(0,120,512,8);
    },{metalness:.75,roughness:.34});
    for(const [g,side] of [[great,1],[strikeGreat,-1],[chimeGreat,1]]){
      const edgeX=g.position.x+side*cableRadius, x=edgeX-side*pulleyR*(g===great ? 1 : -1);
      const pulley=turn(m,'Cable pulley and driving weight',x,-6,wz);
      cylinder(pulley,brass,0,0,0,pulleyR,.10);
      molding(pulley,nickel,0,0,0,pulleyR-.006,.016);
      for (const z of [-.08,.08]) box(pulley,nickel,0,-.12,z,.06,.36,.014);
      mesh(pulley,turned([[0,0],[shellR+.04,0],[shellR+.04,.10],[shellR-.06,.16],[.12,.24],[0,.26]]),bright,0,-.55,0)
        .rotation.x=Math.PI;
      const shell=mesh(pulley,new T.CylinderGeometry(shellR,shellR,shellL,40),bright,0,-.55-shellL/2,0);
      shell.name='Brass weight shell';
      const bandTop=-.55-shellL*.05, bandBottom=-.55-shellL*.24;
      mesh(pulley,new T.CylinderGeometry(shellR+.012,shellR+.012,bandTop-bandBottom,48,1,true),weightBand,0,(bandTop+bandBottom)/2,0)
        .name='Pierced weight band';
      for(const y of [bandTop,bandBottom,-.55-shellL*.9]) mesh(pulley,new T.CylinderGeometry(shellR+.03,shellR+.03,.09,40),brass,0,y,0);
      mesh(pulley,turned([[0,0],[shellR+.04,0],[shellR+.04,.10],[.2,.22],[.06,.40],[0,.46]]),bright,0,-.55-shellL,0)
        .rotation.x=Math.PI;
      const pulleyLine=mesh(m,new T.CylinderGeometry(.014,.014,1,8),cable,edgeX,0,wz);
      const anchorLine=mesh(m,new T.CylinderGeometry(.014,.014,1,8),cable,x+(x-edgeX),0,wz);
      weights.push({g,pulley,lines:[pulleyLine,anchorLine],tops:[g.position.y,-1.78]});
    }

    // Motion work, hour snail and a falling rack on the strike side.
    const motion = turn(m,'Dial motion work',0,0,0);
    const intermediate = turn(motion,'Minute wheel and pinion',.432,0,0);
    const sleeve = turn(motion,'Hour wheel on cannon-pinion sleeve',0,0,0);
    const cannon = turn(motion,'Cannon pinion',0,0,0);
    gear(cannon,12,.50,false,.018,Math.PI);
    gear(intermediate,36,.524,true,.018,Math.PI/36);
    gear(intermediate,10,.76,false,.01728);
    gear(sleeve,40,.78,true,.01728,Math.PI+Math.PI/40);
    cylinder(cannon,nickel,0,0,.97,.037,.50);
    cylinder(sleeve,brass,0,0,.92,.085,.22);
    const snail = turn(sleeve,'12-step hour snail',0,0,.86);
    const rack = turn(m,'Falling rack and tail',-.25,.86,.89);
    const rackPitch=.028, footRadius=.026;
    const foot=new T.Vector2(-.17,-.85);
    const steps=Array.from({length:12},(_,i)=>{
      const hour=i+1;
      const contact=foot.clone().rotateAround(new T.Vector2(),hour*rackPitch)
        .add(new T.Vector2(rack.position.x,rack.position.y));
      // The shoe sits left of the arbor, so measure from π to keep clear of atan2's ±π seam.
      return { angle: Math.atan2(-contact.y,-contact.x)+Math.PI+hour*tau/12, radius: contact.length()-footRadius };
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
    rackShape.quadraticCurveTo(-.38,.28,-.87,.11);
    for(let i=0;i<12;i++){
      const a=-.04-i*rackPitch;
      for(const [r,d] of [[.88,.23],[.96,0],[.96,-.64],[.88,-.79]])
        rackShape.lineTo(-r*Math.cos(a+d*rackPitch),r*Math.sin(a+d*rackPitch));
    }
    rackShape.quadraticCurveTo(-.28,-.45,0,0);
    const rackOpening=new T.Path();
    rackOpening.absellipse(-.48,-.045,.24,.104,-.04,Math.PI*2-.04,false,.06);
    rackShape.holes.push(rackOpening);
    profile(rack,filed,rackShape,0,0,0,.061,.008);
    rod(rack,nickel,[0,-.037,0],[foot.x,foot.y,0],.023);
    mesh(rack,new T.SphereGeometry(footRadius,20,12),nickel,foot.x,foot.y,0).name='Rack tail contact shoe';
    rod(pallet,nickel,[0,0,.47],[0,0,1.0],.022);
    const gathering=turn(pallet,'Gathering pallet',0,0,.96);
    cylinder(gathering,steel,0,0,0,.072,.06);
    box(gathering,nickel,-.091,0,0,.19,.048,.077);
    box(gathering,nickel,-.19,.042,0,.06,.090,.077);
    const hook=turn(m,'Pivoted rack hook',-1.38,.98,1.02);
    rod(hook,steel,[0,0,0],[.23,-.30,0],.033);
    rod(hook,nickel,[.23,-.30,0],[.30,-.27,0],.028);
    const lever=turn(m,'Warning and locking lever',-1.69,1.03,.50);
    rod(lever,steel,[0,0,0],[.34,-.36,0],.032);
    rod(lever,nickel,[.34,-.36,0],[.47,-.33,0],.024);

    // Chime cylinder on the top of the movement and a bank of nine hammers over the tubes.
    const laneX=i=>-1.6+i*.4, tubeX=i=>-2.91+i*.7275, tuneShift=.12;
    const cylinderGroup=turn(m,'Chime cylinder',0,1.80,0);
    for(const side of [-1,1]) {
      box(structures,brass,side*1.92,1.66,0,.10,.36,.30).name='Cylinder bearing post';
      cylinder(structures,bright,side*1.86,1.80,0,.05,.05).rotation.set(0,Math.PI/2,0);
    }
    const drum3=mesh(cylinderGroup,new T.CylinderGeometry(.22,.22,3.6,40),brass,0,0,0);
    drum3.rotation.z=Math.PI/2;
    drum3.name='Pinned chime barrel';
    for(const x of [-1.8,1.8]) mesh(cylinderGroup,new T.CylinderGeometry(.25,.25,.05,40),bright,x,0,0).rotation.z=Math.PI/2;
    const pinCount=TUNES.reduce((n,t)=>n+t.quarters.flat(2).length,0);
    const pins=new T.InstancedMesh(new T.CylinderGeometry(.018,.018,.10,6),nickel,pinCount);
    pins.name='Chime pins (three tunes)';
    const place=new T.Object3D();
    let pinIndex=0;
    TUNES.forEach((tune,t) => {
      let g=0;
      tune.quarters.forEach(quarter => quarter.forEach(phrase => {
        phrase.forEach((bell,n) => {
          const phi=tau*(g+.1+.8*n/phrase.length)/10;
          place.position.set(laneX(bell)+(t-1)*tuneShift,.25*Math.cos(phi),-.25*Math.sin(phi));
          place.rotation.set(-phi,0,0);
          place.updateMatrix();
          pins.setMatrixAt(pinIndex++,place.matrix);
        });
        g++;
      }));
    });
    cylinderGroup.add(pins);
    const pivotY=2.75, pivotZ=-2.2, tubeZ=-2.82, tubeTop=2.2, tubeR=.227;
    rod(structures,brass,[tubeX(0)-.2,pivotY,pivotZ],[tubeX(8)+.2,pivotY,pivotZ],.045).name='Hammer bank arbor';
    for(const side of [-1,1]) rod(structures,brass,[side*1.9,1.51,-.40],[side*1.9,pivotY,pivotZ],.05).name='Hammer bank post';
    const hammers=[];
    for(let i=0;i<9;i++){
      const h=turn(m,i ? 'Chime hammer '+i : 'Hour hammer',tubeX(i),pivotY,pivotZ);
      cylinder(h,brass,0,0,0,.05,.12).rotation.set(0,Math.PI/2,0);
      rod(h,steel,[0,0,0],[laneX(i)-tubeX(i),2.03-pivotY,-pivotZ],.022).name='Hammer tail';
      rod(h,steel,[0,0,0],[0,-.70,tubeZ+tubeR+.10-pivotZ+.02],.024);
      const head=turn(h,'Hammer head',0,-.70,tubeZ+tubeR+.10-pivotZ);
      cylinder(head,brass,0,0,.03,.085,.14);
      cylinder(head,leather,0,0,-.05,.08,.03);
      hammers.push(h);
    }
    const lifter=turn(m,'Hour hammer lifting rod',laneX(0),0,.30);
    rod(lifter,steel,[0,.30,0],[0,2.0,0],.03);
    rod(lifter,steel,[0,2.0,0],[0,2.0,-.30],.03);
    rod(lifter,nickel,[0,.30,0],[pin.position.x-laneX(0)+.2,pin.position.y+.12,0],.028);
    const tubeRack=turn(structures,'Tube rack',0,tubeTop+.42,tubeZ);
    box(tubeRack,material(0x3a1d10,0,.5),0,0,0,6.6,.22,.34);
    const tubes=[];
    for(let i=0;i<9;i++){
      const length=(i ? .78*2**(-[0,2,4,5,7,9,11,12][i-1]/24) : 1.08)/MOVE;
      const tube=turn(m,'Tubular chime • tube '+i,tubeX(i),tubeTop,tubeZ);
      mesh(tube,new T.CylinderGeometry(tubeR,tubeR,length,28,1,true),tubeBrass,0,-length/2,0).material.side=T.DoubleSide;
      mesh(tube,new T.CylinderGeometry(tubeR+.02,tubeR+.02,.12,28),bright,0,-.06,0);
      mesh(tube,new T.CylinderGeometry(tubeR+.01,tubeR+.01,.06,28),bright,0,-length+.03,0);
      rod(m,cable,[tubeX(i),tubeTop+.32,tubeZ],[tubeX(i),tubeTop,tubeZ],.012);
      tube.userData.length=length;
      tubes.push(tube);
    }
    const seatWood=material(0x4a3020,0,.74);
    seatWood.bumpMap=fileMarks;
    seatWood.bumpScale=.0012;
    const streetWood=material(0x3d2819,0,.8);
    box(m,seatWood,0,-1.74,.19,9.0,.08,1.75).name='Oak seatboard';
    const town = turn(m,'Miniature houses on the seatboard',0,-1.705,.20);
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
    // The weight cables pass down through the seatboard: the walker goes round them.
    for(const {lines} of weights) for(const line of lines)
      townBlocks.push([line.position.x-town.position.x,line.position.z-town.position.z,.03,.03]);

    const startClock=14*3600+3594;
    const chimeLead=.85, phraseRest=1.0, ringOut=.8, strikeLead=1.2;
    const strikePeriod=1.6, warningTime=.85, impact=.70;
    const hourCount = hour => hour % 12 || 12;
    const clamp = n => Math.max(0,Math.min(1,n));
    const ease = n => n*n*(3-2*n);
    const interp = (points,x) => {
      for(let i=1;i<points.length;i++){
        const [x0,y0]=points[i-1], [x1,y1]=points[i];
        if(x<=x1) return y0+(y1-y0)*clamp((x-x0)/Math.max(1e-9,x1-x0));
      }
      return points.at(-1)[1];
    };
    // Reserves in drum turns. The chime barrel turns once an hour (ten phrases: 1+2+3+4), so a
    // full wind of 24 turns pays for 8 days whichever tune is selected; the strike pays per blow.
    const goingSecondsPerTurn=8*3600, strikeBlowsPerTurn=hammerPins*strikeWheelTeeth/strikePinionLeaves;
    const phrasesPerTurn=80, full=24, quarterStart=[0,1,3,6], moonAge=10;
    // Delivered fully wound, as in the maker's photographs: the weights hang at the top, the lyre in view.
    const reserve=[full,full,full], winding=[0,0,0], sway=[0,0,0], rung=new Array(9).fill(-99);
    let lastTime=0, clockTime=0, stoppedAt=0, melody=0, silenced=false, nightOff=true;
    let nextQuarter=Math.floor(startClock/900)+1;
    let event, queuedDemo, strikes=0, phrasesRun=6, cylinderAt=6, lockTime=0;
    // Automatic night shut-off: quiet after 22:00 until the 07:00 chime.
    const night = q => { const t=(q*900)%86400; return t>22*3600 || t<7*3600; };
    function program(quarter,count) {
      const tune=TUNES[melody], notes=[], phrases=[];
      let t=chimeLead;
      for(const phrase of tune.quarters[quarter-1]) {
        const start=t;
        phrase.forEach((tube,n) => notes.push({t:start+n*tune.gap,tube}));
        t=start+phrase.length*tune.gap;
        phrases.push({start,end:t});
        t+=phraseRest;
      }
      const chimeEnd=t-phraseRest+ringOut;
      const strikeStart=count ? chimeEnd+strikeLead : chimeEnd;
      const turns=[[0,0]];
      phrases.forEach(({start,end},j) => turns.push([start,j+.1],[end,j+.9]));
      turns.push([chimeEnd,phrases.length]);
      return { tune, quarter, count, notes, phrases, turns, chimeEnd, strikeStart, first:quarterStart[quarter-1],
        end: strikeStart+(count ? warningTime+count*strikePeriod : 0) };
    }
    function release(time,quarter,count,automatic=false) {
      event={last:time,age:0,automatic,heardNotes:0,heardBlows:0,...program(quarter,count)};
    }
    function deliver(time,heard) {
      const e=event;
      while(e.heardNotes<e.notes.length && e.notes[e.heardNotes].t<=e.age+1e-9) {
        const note=e.notes[e.heardNotes++];
        rung[note.tube]=time;
        heard?.({kind:'chime',tube:note.tube,n:e.heardNotes,total:e.notes.length,quarter:e.quarter,tune:e.tune.name});
      }
      const progress=Math.max(0,(e.age-e.strikeStart-warningTime)/strikePeriod);
      const blows=e.count && e.age>=e.strikeStart ? Math.min(e.count,Math.floor(progress+(1-impact))) : 0;
      while(e.heardBlows<blows) {
        e.heardBlows++;
        rung[0]=time;
        heard?.({kind:'strike',tube:0,n:e.heardBlows,count:e.count});
      }
    }
    function updateChime(time,before,heard) {
      for (;;) {
        const due=nextQuarter*900-startClock-chimeLead;
        if (!event && clockTime>=due) {
          const q=nextQuarter++, quarter=q%4 || 4;
          if (silenced || nightOff && night(q)) {
            cylinderAt=(quarterStart[quarter-1]+quarter)%10;
            continue;
          }
          release(Math.max(lastTime+Math.max(0,due-before),lockTime),quarter,quarter===4 ? hourCount(q/4) : 0,true);
        }
        if (!event || event.last>time) break;
        let left=time-event.last;
        while (left>1e-9 && event.age<event.end) {
          const chiming=event.age<event.chimeEnd, striking=!chiming && event.age>=event.strikeStart;
          const segment=(chiming ? event.chimeEnd : striking ? event.end : event.strikeStart)-event.age;
          const rate=chiming ? event.phrases.length/(phrasesPerTurn*event.chimeEnd)
            : striking ? event.count/(strikeBlowsPerTurn*(event.end-event.strikeStart)) : 0;
          const train=chiming ? 2 : 1;
          const step=Math.min(left,segment,rate ? reserve[train]/rate : Infinity);
          if (step<=0) break;
          if (rate) reserve[train]=Math.max(0,reserve[train]-step*rate);
          event.age+=step;
          left-=step;
        }
        deliver(time-left,heard);
        if (event.end-event.age>1e-9) {
          event.last=time;
          break;
        }
        lockTime=time-left;
        phrasesRun+=event.phrases.length;
        strikes+=event.count;
        cylinderAt=(event.first+event.phrases.length)%10;
        event=null;
        if (queuedDemo) {
          const atPlayback=Math.min(clockTime,before+Math.max(0,lockTime-lastTime));
          release(lockTime,4,hourCount(Math.floor((startClock+atPlayback)/3600)));
          queuedDemo=false;
        }
      }
      const e=event, age=e?.age ?? 0;
      const turned=e ? interp(e.turns,age) : 0;
      cylinderGroup.rotation.x=tau*(e ? e.first+turned : cylinderAt)/10;
      cylinderGroup.position.x=-(melody-1)*tuneShift;
      chimeGreat.rotation.z=-tau*(phrasesRun+turned)/phrasesPerTurn;
      second.rotation.z=-chimeGreat.rotation.z*80/10;
      chimeWarning.rotation.z=-second.rotation.z*60/6;
      chimeFly.rotation.z=-chimeWarning.rotation.z*40/8;
      for (let i=1;i<9;i++) {
        let lift=0, rebound=0;
        if (e) for (const note of e.notes) {
          if (note.tube!==i) continue;
          const d=age-note.t;
          if (d<=-.34 || d>=.16) continue;
          lift=Math.max(lift,d<-.06 ? ease(clamp((d+.34)/.28)) : d<0 ? 1-ease(clamp((d+.06)/.06)) : 0);
          if (d>=0) rebound=Math.max(rebound,Math.sin(Math.PI*clamp(d/.14)));
        }
        hammers[i].rotation.x=-.16*lift-.03*rebound;
      }
      const count=e?.count ?? 0, strikeAge=count ? age-e.strikeStart : -1;
      const warningProgress=strikeAge>=0 ? clamp(strikeAge/warningTime) : 0;
      const progress=strikeAge>warningTime ? (strikeAge-warningTime)/strikePeriod : 0;
      const cycle=progress%1;
      const advance=progress+.10*warningProgress*(1-clamp(progress/.22));
      pin.rotation.z=-tau*(strikes+advance)/hammerPins;
      strikeGreat.rotation.z=-pin.rotation.z*strikePinionLeaves/strikeWheelTeeth;
      pallet.rotation.z=-pin.rotation.z*48/6;
      warning.rotation.z=-pallet.rotation.z*44/8;
      fly.rotation.z=-warning.rotation.z*36/8;
      const lifting=strikeAge>=0 && progress<count ? ease(clamp((cycle-.22)/.31)) : 0;
      const falling=ease(clamp((cycle-.59)/(impact-.59)));
      const rebound=strikeAge>=0 && cycle>impact && progress<count ? Math.sin(Math.PI*clamp((cycle-impact-.015)/.13)) : 0;
      hammers[0].rotation.x=-.16*lifting*(1-falling)-.03*rebound;
      lifter.position.y=.22*lifting*(1-falling);
      const gathered=Math.floor(progress)+ease(clamp((cycle-.79)/.20));
      rack.rotation.z=rackPitch*Math.max(0,count-gathered)*ease(clamp((warningProgress-.69)/.31));
      hook.rotation.z=strikeAge>=0 ? -.21*(1-clamp((warningProgress-.84)/.16))*ease(warningProgress) : 0;
      lever.rotation.z=strikeAge>=0 ? .23*ease(warningProgress)*(1-ease(clamp((progress-count+.24)/.24))) : 0;
      for (let i=0;i<9;i++) {
        const ringing=Math.max(0,time-rung[i]);
        tubes[i].rotation.x=.012*Math.exp(-ringing*1.3)*Math.sin(ringing*9.5);
      }
      const stalled=e && (age<e.chimeEnd ? reserve[2]<=0 : age>=e.strikeStart && reserve[1]<=0);
      return { active: Boolean(e), quarter: e?.quarter ?? 0, count, notes: e ? e.heardNotes : 0,
        blows: e ? e.heardBlows : 0, tune: (e?.tune ?? TUNES[melody]).name,
        phase: !e ? 'locked' : stalled ? 'stalled' : age<e.chimeEnd ? 'chiming'
          : age<e.strikeStart+warningTime ? 'warning' : 'striking' };
    }
    function update(time, onBlow) {
      const before=clockTime;
      const running=Math.min(time-lastTime,reserve[0]*goingSecondsPerTurn);
      clockTime+=running;
      reserve[0]=Math.max(0,reserve[0]-running/goingSecondsPerTurn);
      if (reserve[0]>0 || running>0) stoppedAt=lastTime+running;
      // Deadbeat: the escape wheel steps forward and rests, without recoil.
      const beat = Math.floor(clockTime), f = clockTime-beat;
      const step = Math.min(f/.105,1);
      const escapeTurns = (beat+step*step*(3-2*step))/60;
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
      face.moon.rotation.z = -(moonAge+Math.floor(timeOfDay/86400)-14.75)*Math.PI/29.5;
      const coasting=Math.max(0,time-stoppedAt);
      const swing=Math.sin(Math.PI*(clockTime+coasting))*Math.exp(-coasting/2.2);
      pendulum.rotation.z = .030*swing;
      anchor.rotation.z = -.135*swing;
      const chimeState=updateChime(time,before,onBlow);
      const lastSway=lastTime;
      lastTime=time;
      for(const [i,{pulley,lines,tops}] of weights.entries()){
        pulley.position.y=-15.4+reserve[i]*tau*cableRadius/2;
        sway[i]*=Math.exp(-Math.max(0,time-lastSway)*.9);
        pulley.rotation.z=.05*sway[i]*Math.sin(time*5.3+i);
        lines.forEach((line,j) => {
          const high=tops[j], low=pulley.position.y;
          line.scale.y = high-low;
          line.position.y = (high+low)/2;
        });
      }
      return chimeState;
    }
    const controls = {
      select(index) {
        melody=(index%TUNES.length+TUNES.length)%TUNES.length;
        face.melodyLever.rotation.z=[.4,0,-.4][melody];
        cylinderGroup.position.x=-(melody-1)*tuneShift;
        return TUNES[melody];
      },
      nightShutOff(on) {
        nightOff=Boolean(on);
        return nightOff;
      },
      silence(on) {
        silenced=Boolean(on);
        face.silentLever.rotation.z=silenced ? -.4 : .4;
        return silenced;
      }
    };
    controls.select(0);
    controls.silence(false);
    return {
      frame, face, hoodDoor, trunkDoor, movement: m, update, town, townBlocks, tunes: TUNES, tubeHz: TUBE_HZ,
      hammers, tubes, ...controls,
      get melody() { return melody; },
      get silenced() { return silenced; },
      levels: () => reserve.map(turns=>turns/full),
      wind(train, radians) {
        const turns=Math.min(Math.max(0,radians)/tau,full-reserve[train]);
        reserve[train]+=turns;
        if (turns>0) sway[train]=Math.min(1,sway[train]+turns*4);
        const previous=winding[train];
        winding[train]+=turns;
        [goingDrum,strikeDrum,chimeDrum][train].rotation.z = -tau*winding[train];
        return Math.floor(winding[train]*24)-Math.floor(previous*24);
      },
      demo(time) {
        const count=hourCount(Math.floor((startClock+clockTime)/3600));
        if (!event) release(time,4,count);
        else if (event.automatic) queuedDemo=true;
      }
    };
  }
  root.ClockLongcase = { createLongcase, material, mesh, box, TUNES };
})(window);
