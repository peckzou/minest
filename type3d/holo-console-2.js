/* Type Workshop 2.0 — pure digital Holo Workbench, the third complete workspace.
   This is not a card preview. It translates the shared Item production state into a Stark-style control environment:
   craft ring, material/font/color controls, process gate, segmented progress, and an exploded Item model. The rig uses
   the established Holo Console MK II language: gimbals, geodesic shell, scan plane, reticle, inertia and floating HUDs. */
export const HOLO_CONTROLS = ['material', 'font', 'color', 'confirm', 'fabricate', 'explode'];
export const HOLO_CRAFTS = ['neon','print','carve','install','jelly','blocks','build','ice','stone','rune','grow','card','orb','trophy'];
export function radialPose(i, n, r = 1) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return { x: Math.cos(a) * r, z: Math.sin(a) * r, a }; }

export function installHoloConsole(ctx) {
  const { THREE, scene, M, std, canvasTex, mesh, B, C, reduce, getState, onAction, onCraft, at } = ctx;
  const root = new THREE.Group(); root.position.set(at.x, 0, at.z); scene.add(root); root.visible = false;
  const cyan = new THREE.Color(0x42d7ff), amber = new THREE.Color(0xffac45), green = new THREE.Color(0x52ff9a);
  const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const dark = std({ color: 0x0c161e, metalness: 0.9, roughness: 0.22, envMapIntensity: 1.25 });
  const hitMat = new THREE.MeshBasicMaterial({ visible: false }), pickables = [];
  // 6.2m circular floor console.
  mesh(C(3.1, 0.16, 64), dark, root, 0, 0.08, 0); const floorRing = mesh(new THREE.RingGeometry(2.5, 3.02, 96), glow(0x42d7ff, 0.23), root, 0, 0.17, 0); floorRing.rotation.x = -Math.PI / 2;
  for (const r of [1.15, 1.8, 2.42]) { const q = mesh(new THREE.RingGeometry(r - 0.012, r + 0.012, 96), glow(r === 1.8 ? 0xffac45 : 0x42d7ff, 0.45), root, 0, 0.19, 0); q.rotation.x = -Math.PI / 2; }
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, long = i % 4 === 0; const t = mesh(B(long ? 0.025 : 0.012, 0.015, long ? 0.24 : 0.13), glow(i % 4 ? 0x42d7ff : 0xffac45, 0.55), root, Math.cos(a) * 2.72, 0.195, Math.sin(a) * 2.72); t.rotation.y = -a; }
  // Central Item as a manipulable exploded assembly.
  const item = new THREE.Group(); item.position.set(0, 1.68, 0); root.add(item);
  const parts = [];
  const part = (geo, mat, x, y, z, axis) => { const g = new THREE.Group(); g.userData.base = new THREE.Vector3(x,y,z); g.userData.axis = new THREE.Vector3(...axis); item.add(g); mesh(geo, mat, g); parts.push(g); return g; };
  part(B(1.15,0.72,0.05), glow(0x42d7ff,.28), 0,0,0,[0,0,1]);
  part(new THREE.TorusGeometry(.46,.025,8,48), glow(0xffac45,.8), 0,0,.06,[0,0,1]);
  part(new THREE.IcosahedronGeometry(.58,1), new THREE.MeshBasicMaterial({color:cyan,wireframe:true,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}), 0,0,0,[0,1,0]);
  for(let i=0;i<4;i++){const a=i/4*Math.PI*2;part(B(.15,.48,.08),glow(i&1?0x42d7ff:0xffac45,.68),Math.cos(a)*.34,Math.sin(a)*.2,.08,[Math.cos(a),Math.sin(a),.25]);}
  const gimbals=[];for(const [r,rx,ry] of [[.8,.55,0],[.94,0,.9],[1.08,1.15,.25]]){const q=mesh(new THREE.TorusGeometry(r,.012,8,80),glow(r>.95?0xffac45:0x42d7ff,.46),item);q.rotation.set(rx,ry,0);gimbals.push(q);}
  const scan=mesh(new THREE.RingGeometry(.9,.93,72),glow(0x42d7ff,.35),item);scan.rotation.x=Math.PI/2;
  // A live digital word/status slate, replacing the old artifact-preview card.
  const slateC=document.createElement('canvas');slateC.width=1024;slateC.height=512;const slateT=new THREE.CanvasTexture(slateC);slateT.colorSpace=THREE.SRGBColorSpace;
  const slate=mesh(new THREE.PlaneGeometry(2.35,1.18),new THREE.MeshBasicMaterial({map:slateT,transparent:true,opacity:.74,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),root,0,2.7,-1.0);slate.rotation.x=-.12;
  function plate(text,color='#42d7ff',w=.72,h=.22){const t=canvasTex(512,144,(x,W,H)=>{x.fillStyle='#08161f';x.fillRect(0,0,W,H);x.strokeStyle=color;x.lineWidth=6;x.strokeRect(4,4,W-8,H-8);x.fillStyle='#e6fbff';x.font='700 28px ui-monospace,Menlo,monospace';x.textAlign='center';x.textBaseline='middle';x.fillText(text,W/2,H/2+1)});return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.78,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));}
  // Left control stack: every plate is an operation, not a content card.
  const controls=[];HOLO_CONTROLS.forEach((id,i)=>{const labels={material:'01 MATERIAL / 材质',font:'02 TYPEFACE / 字体',color:'03 COLOR / 颜色',fabricate:'04 FABRICATE / 制作',confirm:'LOCK STEP ▸ 锁定这一步',explode:'EXPLODED VIEW / 爆炸图'};const g=new THREE.Group();g.position.set(-2.25,2.72-i*.42,-.15);g.rotation.y=.2;root.add(g);const p=plate(labels[id],id==='fabricate'?'#52ff9a':id==='explode'||id==='confirm'?'#ffac45':'#42d7ff',1.48,.29);g.add(p);const h=mesh(B(1.55,.34,.18),hitMat,g);h.userData.holoAction=id;pickables.push(h);controls.push({id,g,p});});
  // Right progress ladder.
  const progress=[];for(let i=0;i<12;i++){const y=.75+i*.18;const m=glow(i<8?0x42d7ff:0xffac45,.13);const p=mesh(B(.85,.09,.035),m,root,2.2,y,-.05);progress.push(p);}const progressLabel=plate('ITEM PROGRESS', '#42d7ff',1.18,.25);progressLabel.position.set(2.2,3.05,-.05);root.add(progressLabel);
  // Craft ring: 14 real holographic keys around the operator.
  const craftKeys=[];HOLO_CRAFTS.forEach((id,i)=>{const q=radialPose(i,HOLO_CRAFTS.length,2.18);const g=new THREE.Group();g.position.set(q.x,.48,q.z);g.rotation.y=-q.a+Math.PI/2;root.add(g);const p=plate(id.toUpperCase(),'#42d7ff',.52,.2);p.rotation.x=-.55;g.add(p);const h=mesh(B(.58,.28,.2),hitMat,g);h.userData.holoCraft=id;pickables.push(h);craftKeys.push({id,g,p});});
  root.traverse(o => { o.userData.noNav = true; });
  const state={active:false,explode:false,explodeA:0,pulse:0,selectedCraft:'neon'};
  function select(obj){const u=obj&&obj.userData;if(!u)return false;if(u.holoAction){if(u.holoAction==='explode')state.explode=!state.explode;else if(onAction)onAction(u.holoAction);state.pulse=1;return true;}if(u.holoCraft){state.selectedCraft=u.holoCraft;if(onCraft)onCraft(u.holoCraft);state.pulse=1;return true;}return false;}
  let slateKey = '';
  function redraw(st) {
    const setup = st.setup || {}, pct = Math.round((st.progress || 0) * 100), key = [st.mode, st.word, setup.step, setup.ready, st.materialZh, st.fontZh, st.colorHex, st.fab, pct].join('|');
    if (key === slateKey) return; slateKey = key;
    const x = slateC.getContext('2d'); x.clearRect(0, 0, 1024, 512); x.fillStyle = 'rgba(4,18,26,.84)'; x.fillRect(0, 0, 1024, 512); x.strokeStyle = '#42d7ff'; x.lineWidth = 6; x.strokeRect(8, 8, 1008, 496);
    x.fillStyle = '#c9f7ff'; x.font = '700 30px ui-monospace,Menlo,monospace'; x.fillText('MINEST · DIGITAL FABRICATION CORE · ' + String(st.mode || '').toUpperCase(), 44, 58);
    x.fillStyle = '#fff'; x.font = '800 92px system-ui,sans-serif'; x.fillText(String(st.word || 'ITEM').slice(0, 12), 44, 172);
    const rows = [['01 材质', st.materialZh || '—'], ['02 字体', st.fontZh || '—'], ['03 颜色', st.colorHex || '—'], ['04 制作', st.fab ? '制作中…' : setup.ready ? '就绪' : '等待']];
    rows.forEach(([k, v], i) => { const px = 44 + i * 240, done = i < (setup.step || 0) || setup.ready, now = !setup.ready && i === (setup.step || 0);
      x.fillStyle = done ? '#52ff9a' : now ? '#ffb24e' : '#40606d'; x.fillRect(px, 232, 212, 12);
      x.font = '600 22px ui-monospace,Menlo,monospace'; x.fillText(k, px, 280); x.fillStyle = '#e6fbff'; x.font = '700 28px "PingFang SC",system-ui,sans-serif'; x.fillText(String(v).slice(0, 8), px, 322);
      if (i === 2 && st.colorHex) { x.fillStyle = st.colorHex; x.fillRect(px + 150, 298, 40, 28); } });
    x.fillStyle = '#16303c'; x.fillRect(44, 392, 936, 26); x.fillStyle = st.fab ? '#52ff9a' : '#42d7ff'; x.fillRect(44, 392, 936 * Math.max(0, Math.min(1, st.progress || 0)), 26);
    x.fillStyle = '#71d9ef'; x.font = '600 24px ui-monospace,Menlo,monospace'; x.fillText(`PROGRESS ${pct}%  ·  ${setup.ready ? (st.fab ? 'FABRICATING' : 'READY — 点「制作」') : '点当前步骤切换选项，点「锁定」进入下一步'}`, 44, 462);
    slateT.needsUpdate = true;
  }
  return{root,pickables,state,select,setActive(v){state.active=!!v;root.visible=state.active;},update(dt,time){if(!state.active)return;const st=getState?getState():{};state.selectedCraft=st.mode||state.selectedCraft;state.explodeA+=(Number(state.explode)-state.explodeA)*(reduce?1:1-Math.exp(-dt*6));parts.forEach((p,i)=>{p.position.copy(p.userData.base).addScaledVector(p.userData.axis,state.explodeA*(.28+i*.045));});const motion=reduce?0:1;item.rotation.y=time*.13*motion;gimbals.forEach((g,i)=>g.rotation.z=time*(.08+i*.035)*(i&1?-1:1)*motion);scan.position.y=Math.sin(time*1.3)*.7;floorRing.rotation.z=time*.035*motion;state.pulse=Math.max(0,state.pulse-dt*2.5);item.scale.setScalar(1+state.pulse*.08);const prog=Math.max(0,Math.min(1,st.progress||0));progress.forEach((p,i)=>{p.material.opacity=i<Math.round(prog*12)?.9:.1;p.scale.x=i<Math.round(prog*12)?1:.55;});controls.forEach((c,i)=>{const current=st.setup&&!st.setup.ready&&i===st.setup.step;c.p.material.opacity=current?.98:.58;c.g.position.x=-2.25+(current?.12:0);if(c.id==='confirm')c.p.material.opacity=st.setup&&!st.setup.ready?.95:.3;if(c.id==='fabricate')c.p.material.opacity=st.setup&&st.setup.ready?1:.3;});craftKeys.forEach(k=>{const on=k.id===state.selectedCraft;k.p.material.opacity=on?1:.42;k.g.position.y=.48+(on?.12:0);});redraw(st);}};
}
