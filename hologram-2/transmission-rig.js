/* Yuexian, an original orbital dancer. All curves and costume pieces are procedural. */
export const crown = 3.28;

export function makeFigure(T) {
  const root = new T.Group();
  const shared = {
    time: { value: 0 }, ceiling: { value: 0 }, contact: { value: new T.Vector3() },
    pulse: { value: -1 }
  };
  function signal(color, opacity = 1) {
    return new T.ShaderMaterial({
      uniforms: { ...shared, pigment: { value: new T.Color(color) }, opacity: { value: opacity } },
      side: T.DoubleSide, transparent: opacity < 1, depthWrite: opacity >= .85,
      vertexShader: `
        varying vec3 p, n;
        void main() {
          p = (modelMatrix * vec4(position, 1.)).xyz;
          // Keep lighting continuous across the two differently oriented viewports.
          vec3 eyeNormal = normalize(normalMatrix * normal);
          n = vec3(dot(viewMatrix[0].xyz, eyeNormal), dot(viewMatrix[1].xyz, eyeNormal), dot(viewMatrix[2].xyz, eyeNormal));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `
        uniform float time, ceiling, pulse, opacity;
        uniform vec3 pigment, contact;
        varying vec3 p, n;
        void main() {
          float row = floor(p.y * 84.) / 84.;
          if (row > ceiling) discard;
          vec3 N = normalize(n) * (gl_FrontFacing ? 1. : -1.);
          float light = max(dot(N, normalize(vec3(-.48,.78,.55))), 0.);
          float rim = pow(1. - abs(dot(N, normalize(cameraPosition-p))), 2.);
          float scan = .92 + .08 * cos(p.y * 244. - time * 3.);
          float glint = pow(max(dot(N, normalize(vec3(-.36,.61,.71))), 0.), 14.);
          vec3 ink = pigment * (.34 + light * .69) + vec3(.09,.40,.63) * rim + vec3(.12,.21,.26) * glint;
          float front = 1. - smoothstep(0., .065, ceiling - row);
          float wave = pulse < 0. ? 0. : (1.-smoothstep(.01,.07,abs(distance(p,contact)-pulse*1.45))) * (1.-pulse);
          gl_FragColor = vec4(ink * scan + vec3(.52,.91,1.) * (front + wave), opacity);
        }`
    });
  }
  const porcelain=signal('#a3dcdd'), silk=signal('#328da7'), ribbon=signal('#67c8cf',.69);
  const hair=signal('#24405d'), piping=signal('#b2f2e8'), copper=signal('#ffb782'), sole=signal('#35516e');
  function group(parent,x,y,z) {
    const g=new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
  }
  function mesh(parent,geo,mat,x,y,z) {
    const m=new T.Mesh(geo,mat); m.position.set(x,y,z); parent.add(m); return m;
  }
  const unitSphere=new T.SphereGeometry(1,24,16);
  function ball(p,m,x,y,z,a,b,c) {
    const o=mesh(p,unitSphere,m,x,y,z);
    o.scale.set(a,b,c); return o;
  }
  function shell(p,m,x,y,z,profile,depth=1) {
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),32);
    const o=mesh(p,g,m,x,y,z); o.scale.z=depth; return o;
  }
  function thread(p,m,coords,r) {
    const path=new T.CatmullRomCurve3(coords.map(a=>new T.Vector3(...a)));
    return mesh(p,new T.TubeGeometry(path,20,r,6,false),m,0,0,0);
  }
  // A fluted bell, cut higher at the front to expose the dancer's footwork.
  function pleats(parent,mat,radius,length,phase) {
    const g=new T.PlaneGeometry(1,1,72,12), pos=g.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const a=(pos.getX(i)+.5)*Math.PI*2, t=.5-pos.getY(i);
      const fluting=Math.cos(12*a+phase+t*.6);
      const r=.207+(radius-.207)*Math.pow(t,.82)+.034*t*fluting;
      pos.setXYZ(i,r*Math.sin(a),.04-t*(length-.148*Math.cos(a)+.052*fluting),r*Math.cos(a)*.86);
    }
    g.computeVertexNormals();
    return mesh(parent,g,mat,0,0,0);
  }
  const hips=group(root,0,1.50,0);
  const skirt=group(hips,0,.075,0);
  pleats(skirt,silk,.435,.36,.4); pleats(skirt,ribbon,.558,.425,2.1);
  const torso=group(hips,0,.03,0);
  shell(torso,silk,0,0,0,[[.18,-.12],[.206,-.035],[.179,.14],[.164,.24],[.231,.43],[.244,.52],[.183,.59],[.09,.626]],.77);
  shell(torso,copper,0,.105,0,[[.198,-.022],[.20,-.006],[.19,.015]],.79);
  for(const s of [-1,1]) {
    thread(torso,piping,[[s*.19,.53,.1],[s*.105,.46,.159],[s*.058,.34,.131],[s*.14,.17,.096]],.01);
    thread(torso,copper,[[s*.155,.552,.124],[s*.095,.518,.16],[0,.496,.184]],.006);
  }
  ball(torso,copper,0,.48,.183,.026,.047,.013);
  shell(torso,porcelain,0,.59,0,[[.087,0],[.076,.125],[.10,.175]],.9);
  const head=group(torso,0,.746,0);
  shell(head,porcelain,0,0,0,[[.041,-.035],[.087,-.009],[.137,.058],[.17,.146],[.167,.24],[.132,.293],[.05,.332]],.92);
  ball(head,porcelain,0,.117,.148,.029,.043,.041);
  thread(head,copper,[[-.044,.066,.135],[-.008,.061,.15],[.034,.068,.139]],.006);
  for(const s of [-1,1]) {
    thread(head,hair,[[s*.026,.166,.151],[s*.075,.158,.147],[s*.12,.172,.113]],.009);
    thread(head,hair,[[s*.037,.20,.15],[s*.082,.211,.137],[s*.116,.207,.119]],.006);
    ball(head,porcelain,s*.161,.142,-.002,.025,.051,.025);
    ball(head,copper,s*.17,.083,.009,.017,.023,.016);
  }
  const haircap=mesh(head,new T.SphereGeometry(1,32,18,0,Math.PI*2,0,Math.PI*.52),hair,0,.202,-.01);
  haircap.scale.set(.175,.154,.164); haircap.rotation.x=-.29;
  ball(head,hair,-.084,.238,-.159,.137,.114,.097);
  thread(head,copper,[[-.148,.215,.076],[-.105,.302,.089],[0,.34,.073],[.12,.284,.076],[.164,.211,.025]],.009);
  // An open crescent comb and a loose star pin read in silhouette, even at projector scale.
  thread(head,copper,[[-.13,.23,-.13],[-.234,.33,-.11],[-.225,.435,-.08],[-.141,.498,-.047]],.017);
  ball(head,piping,-.115,.462,-.042,.024,.024,.024);

  function leg(s) {
    const joint=group(hips,s*.113,0,0);
    shell(joint,porcelain,0,0,0,[[.078,-.57],[.089,-.48],[.112,-.30],[.122,-.16],[.1,-.025]],.99);
    const knee=group(joint,0,-.555,0);
    ball(knee,porcelain,0,-.005,0,.081,.096,.081);
    shell(knee,porcelain,0,0,0,[[.044,-.526],[.05,-.46],[.087,-.27],[.094,-.17],[.07,-.043]],.95);
    const foot=group(knee,0,-.514,0);
    ball(foot,silk,0,-.072,.04,.063,.134,.076);
    ball(foot,sole,0,-.165,.078,.05,.062,.049);
    for(const sd of [-1,1]) thread(knee,copper,[[sd*.043,-.485,.02],[sd*.018,-.403,.06],[-sd*.064,-.31,.029]],.009);
    return {joint,knee,foot};
  }
  const legs=[leg(-1),leg(1)];
  function arm(s) {
    const shoulder=group(torso,s*.222,.521,0);
    ball(shoulder,porcelain,0,-.021,0,.086,.09,.086);
    shell(shoulder,porcelain,0,0,0,[[.052,-.331],[.068,-.241],[.083,-.096],[.08,-.023]],.95);
    shell(shoulder,ribbon,0,0,0,[[.11,-.137],[.096,-.081],[.087,-.012]],.91);
    const elbow=group(shoulder,0,-.321,0);
    ball(elbow,porcelain,0,-.005,0,.054,.06,.057);
    shell(elbow,porcelain,0,0,0,[[.033,-.292],[.047,-.164],[.057,-.062],[.05,-.012]],.98);
    shell(elbow,copper,0,-.262,0,[[.039,-.013],[.042,.014]],1);
    const hand=group(elbow,0,-.297,0);
    ball(hand,porcelain,0,-.04,0,.043,.059,.029);
    for(let i=0;i<4;i++) {
      ball(hand,porcelain,(i-1.5)*.021,-.096+Math.abs(1-i)*.005,.009,.011,.053-i*.005,.012).rotation.z=(i-1.5)*.102;
    }
    ball(hand,porcelain,-s*.036,-.044,.016,.016,.04,.017).rotation.z=-s*.48;
    return {shoulder,elbow,hand};
  }
  const arms=[arm(-1),arm(1)];
  function pose(t, strength, aim, turn) {
    const sway=Math.sin(t*1.02), beat=Math.sin(t*.58);
    root.rotation.y=turn+.18*beat;
    torso.rotation.z=.095+.071*sway-strength*.08;
    torso.rotation.y=-.19+.16*beat;
    head.rotation.y=.19+.22*Math.sin(t*.63)+strength*aim*.5;
    head.rotation.z=-.17+.07*beat;
    skirt.rotation.y=-.07+.17*Math.sin(t*1.02-.26);
    skirt.rotation.z=.045*sway;
    legs[0].joint.rotation.z=.095;
    legs[0].knee.rotation.x=.08;
    legs[0].foot.rotation.x=.22;
    legs[1].joint.rotation.set(-.29+.14*beat,0,.83+.10*sway);
    legs[1].knee.rotation.x=1.25+.17*beat;
    legs[1].foot.rotation.x=.46;
    arms[0].shoulder.rotation.set(-.16,0,-2.53-.26*beat+.56*strength);
    arms[0].elbow.rotation.set(-.24,0,-.86+.15*sway);
    arms[0].hand.rotation.z=-.37;
    arms[1].shoulder.rotation.set(-.32-.75*strength,0,1.20+.28*sway+.28*strength);
    arms[1].elbow.rotation.set(-.39-.66*strength,0,.47+.29*beat);
    arms[1].hand.rotation.z=-.27+.22*sway;
  }
  return {root,shared,pose};
}
