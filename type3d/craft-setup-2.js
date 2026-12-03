/* Type Workshop 2.0 — one physical pre-production line for every craft.
   Step 1: drag the material library and pull the brass commit lever.
   Step 2: drag the type-face blocks and commit.
   Step 3: touch a real well on the workshop palette.
   Only then is the craft-specific machine ready. The pure data/state helpers are exported for regression tests. */
export const FONT_FACES = [
  { id: 'industrial', zh: '工业正体', sx: 1, slant: 0 },
  { id: 'condensed', zh: '机械窄体', sx: 0.78, slant: 0 },
  { id: 'wide', zh: '展示宽体', sx: 1.2, slant: 0 },
  { id: 'italic', zh: '速度斜体', sx: 1, slant: -0.11 },
];
const BASE = {
  neon: [['borosilicate','硼硅玻璃',0xd8f7ff],['quartz','石英管',0xf4f1e2],['opal','乳白玻璃',0xf2d9bd],['smoke','烟灰玻璃',0x71909a],['ruby','红宝石玻璃',0xd12c48]],
  print: [['white-resin','白色合成肌理',0xf2f5f4],['carbon','碳纤维',0x26323a],['titanium','钛合金粉',0xa8b4bd],['ceramic','陶瓷浆料',0xd9d4c7],['amber-polymer','琥珀聚合物',0xd28730]],
  carve: [['walnut','黑胡桃',0x493123],['oak','白橡木',0xb89264],['aluminium','航空铝',0xaeb9c1],['brass','黄铜',0xb98435],['obsidian','黑曜石',0x1a2027]],
  card: [['silk','丝带织锦',0xb62558],['brass','锻金金属',0xc8992f],['ivory','象牙纸',0xe8ddc5],['carbon','碳纤维',0x242d35],['holo','全息薄膜',0x5ecbe8]],
  install: [['copper-wire','紫铜导线',0xb5673a],['brass','黄铜灯座',0xb98435],['steel','不锈钢架',0xaab4bc],['acrylic','亚克力罩',0xbfe8f2],['blackened','发黑钢',0x23292e]],
  jelly: [['gelatin','明胶',0xf2c9d0],['agar','琼脂',0xdff0d2],['silicone','食品硅胶',0xcfe6f5],['pectin','果胶',0xf5c86a],['konjac','魔芋胶',0xe9e4da]],
  blocks: [['abs','ABS 塑料',0xd83a34],['maple','枫木',0xd9b98a],['aluminium','阳极铝',0x9fb6c9],['rubber','软胶',0x2f6fb5],['glow','夜光树脂',0xa8f0b0]],
  build: [['red-brick','红砖',0xa8492f],['concrete','清水混凝土',0xa9aaa6],['steel-beam','工字钢',0x5c6670],['glass-block','玻璃砖',0xa7dce8],['sandstone','砂岩',0xcfb184]],
  ice: [['clear-ice','透明冰',0xd6f1fb],['frost','霜冰',0xeef7fa],['glacier','冰川蓝冰',0x7fc4e6],['dry-ice','干冰',0xe9edf0],['black-ice','黑冰',0x2a3a48]],
  stone: [['marble','大理石',0xe9e6df],['granite','花岗岩',0x8a8a88],['basalt','玄武岩',0x33373b],['jade','青玉',0x7fb59a],['travertine','洞石',0xd6c4a4]],
  rune: [['slate','板岩',0x3d444b],['bone','兽骨',0xe5dcc6],['bronze','青铜',0x7d6a3d],['obsidian','黑曜石',0x1a2027],['moonstone','月光石',0xc9d7ee]],
  grow: [['moss','苔藓',0x5c8a3e],['ivy','常春藤',0x2f6b3a],['bamboo','竹',0xa9b96a],['coral','珊瑚',0xe8826b],['mycelium','菌丝',0xe9e2d0]],
  orb: [['crystal','水晶',0xdff4fa],['amber','琥珀',0xd28730],['plasma','等离子玻璃',0x9a7cf0],['pearl','珍珠',0xf1ece2],['smoke','烟晶',0x5a6068]],
  trophy: [['gold','镀金',0xd4a83a],['silver','纯银',0xc9cfd4],['bronze','青铜',0x9a6a3a],['crystal','水晶',0xdff4fa],['ebony','乌木底座',0x221a16]],
};const FALLBACK = [['alloy','拉丝合金',0x9eaab4],['glass','光学玻璃',0x6cc7dc],['ceramic','工程陶瓷',0xdad8cc],['carbon','碳纤维',0x26323a],['crystal','人造晶体',0x8ad9ce]];
export function materialsFor(mode) { return (BASE[mode] || FALLBACK).map(([id, zh, color]) => ({ id, zh, color })); }
export function clampIndex(i, n) { return Math.max(0, Math.min(n - 1, i)); }
export function newSetup(mode = 'neon') { return { mode, step: 0, material: materialsFor(mode)[0].id, font: FONT_FACES[0].id, color: null, ready: false }; }
export function advanceSetup(s) { if (s.ready) return s; s.step++; if (s.step >= 3) { s.step = 3; s.ready = true; } return s; }
/* the commit lever: its throw (radians, at rest → pulled home), the drag that pulls it home, and how far counts as pulled */
export const LEVER_THROW = [-0.5, 1.15], LEVER_DRAG_PX = 120, LEVER_COMMIT = 0.6;
export function leverPull(dy) { return Math.max(0, Math.min(1, dy / LEVER_DRAG_PX)); }
export function getCraftMaterial(mode, id) { const list = materialsFor(mode); return list.find(x => x.id === id) || list[0]; }
export function getFontFace(id) { return FONT_FACES.find(x => x.id === id) || FONT_FACES[0]; }

export function installCraftSetup(ctx) {
  const { THREE, scene, M, std, canvasTex, mesh, B, C, V, sm, reduce, mode, onAdvance, onChange } = ctx;
  const root = new THREE.Group(); root.position.set(3.72, 0.9, 1.62); scene.add(root);
  { const ped = mesh(B(0.5, 0.86, 0.34), M.iron, scene, 3.72, 0.43, 1.62); ped.userData.setupStand = true; mesh(B(0.9, 0.03, 0.5), M.brass, scene, 3.72, 0.015, 1.62); }
  const dark = std({ color: 0x1c2932, roughness: 0.28, metalness: 0.84, envMapIntensity: 1.1 });
  const cyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 1.3, 1.8), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  mesh(B(1.4, 0.1, 0.7), dark, root); mesh(B(1.44, 0.025, 0.74), M.brass, root, 0, 0.055, 0);
  const titleC = document.createElement('canvas'); titleC.width = 768; titleC.height = 128; const titleT = new THREE.CanvasTexture(titleC); titleT.colorSpace = THREE.SRGBColorSpace;
  const title = mesh(new THREE.PlaneGeometry(1.22, 0.2), std({ map: titleT, emissive: 0x166080, emissiveIntensity: 0.4, roughness: 0.35, metalness: 0.5 }), root, 0, 0.36, -0.3); title.rotation.x = -0.3; mesh(B(1.3, 0.3, 0.02), dark, root, 0, 0.35, -0.325).rotation.x = -0.3;
  // Four physical step gates, each has a rail lamp. Step 4 is the craft-specific machine already in the room.
  const lamps = [];
  for (let i = 0; i < 4; i++) { const x = -0.48 + i * 0.32; mesh(C(0.055, 0.018, 20), M.iron, root, x, 0.085, 0.27); const l = mesh(new THREE.TorusGeometry(0.052, 0.008, 7, 24), cyan.clone(), root, x, 0.1, 0.27); l.rotation.x = Math.PI / 2; lamps.push(l); }
  const materialRoot = new THREE.Group(), fontRoot = new THREE.Group(); root.add(materialRoot, fontRoot); materialRoot.position.set(-0.13, 0.12, 0.02); fontRoot.position.copy(materialRoot.position);
  const matItems = [], fontItems = [];
  function sample(item, i, parent, isFont) {
    const g = new THREE.Group(); parent.add(g); const m = std({ color: item.color || 0xd6e5e8, roughness: isFont ? 0.28 : 0.44, metalness: isFont ? 0.7 : 0.38, envMapIntensity: 1.1 });
    if (isFont) { const bar = mesh(B(0.18, 0.18, 0.06), m, g); const c = canvasTex(128, 128, (x,w,h) => { x.fillStyle='#16212a';x.fillRect(0,0,w,h);x.fillStyle='#dff8ff';x.font=`${item.id==='condensed'?'700 82px Impact':'700 68px system-ui'}`;x.textAlign='center';x.textBaseline='middle';x.transform(1,item.slant||0,0,1,0,0);x.fillText('A',w/2,h/2+4); }); const p=mesh(new THREE.PlaneGeometry(.14,.14),new THREE.MeshBasicMaterial({map:c}),g,0,0,.032); void bar;void p; }
    else { mesh(B(0.2, 0.13, 0.08), m, g); for(let k=0;k<4;k++) mesh(B(.034,.01,.084), M.steel,g,-.065+k*.043,.072,0); }
    const h = mesh(B(0.24,0.24,0.15),hitMat,g); h.userData.setupItem={kind:isFont?'font':'material',index:i}; return { g, item, hit:h };
  }
  // The arrays are rebuilt on begin(mode), because every craft owns a real material library.
  function clear(parent, arr) { while(parent.children.length){const o=parent.children.pop();o.traverse(n=>n.geometry&&n.geometry.dispose());} arr.length=0; }
  function buildMaterials() { clear(materialRoot, matItems); materialsFor(state.mode).forEach((m,i)=>matItems.push(sample(m,i,materialRoot,false))); }
  FONT_FACES.forEach((f,i)=>fontItems.push(sample(f,i,fontRoot,true)));
  // Real commit lever beside the slider.
  const leverPivot = new THREE.Group(); leverPivot.position.set(0.62,0.12,0.05); root.add(leverPivot); mesh(C(.022,.3,12),M.steel,leverPivot,0,.15,0); mesh(new THREE.SphereGeometry(.058,16,12),M.brass,leverPivot,0,.33,0);
  mesh(B(.11,.05,.2),M.iron,root,.62,.105,.07); for(const sx of[-1,1]) mesh(B(.012,.07,.2),M.brass,root,.62+sx*.05,.125,.07);      // the gate the lever travels in
  const confirmHit=mesh(B(.24,.5,.42),hitMat,root,.62,.3,.12); confirmHit.userData.setupConfirm=true;
  const pickables=[confirmHit], state=newSetup(mode()), index={material:0,font:0}, target={material:0,font:0}; let drag=null, leverKick=0, pull=0, pullS=0;
  // Only the samples of the step in hand can be picked: the hidden set sits in the same place.
  function rebuildPicks(){pickables.length=1;const k=activeKind();(k==='material'?matItems:k==='font'?fontItems:[]).forEach(x=>pickables.push(x.hit));}
  function drawTitle(){const x=titleC.getContext('2d'), names=['01 MATERIAL · 拖动选材','02 TYPEFACE · 拖动选字体','03 COLOR · 去调色盘取色','04 FABRICATE · 实物机器制作'];x.clearRect(0,0,768,128);x.fillStyle='#11202a';x.fillRect(0,0,768,128);x.strokeStyle='#42d7ff';x.lineWidth=5;x.strokeRect(4,4,760,120);x.fillStyle='#dff8ff';x.font='700 30px ui-monospace,Menlo,monospace';x.fillText(names[state.step],32,52);x.fillStyle='#ffb24e';x.font='600 21px ui-monospace,Menlo,monospace';const val=state.step===0?getCraftMaterial(state.mode,state.material).zh:state.step===1?getFontFace(state.font).zh:state.step===2?(state.color||'等待取色'):'READY';x.fillText(val,32,91);titleT.needsUpdate=true;}
  function begin(id){Object.assign(state,newSetup(id));index.material=index.font=0;target.material=target.font=0;buildMaterials();rebuildPicks();drawTitle();sync();return state;}
  function activeKind(){return state.step===0?'material':state.step===1?'font':null;}
  function sync(){rebuildPicks();materialRoot.visible=state.step===0;fontRoot.visible=state.step===1;for(let i=0;i<4;i++){lamps[i].material.opacity=i<state.step||state.ready?1:i===state.step?.72:.14;} if(onChange)onChange({...state});}
  function commit(){if(state.step>1||state.ready)return false;leverKick=Math.max(leverKick,1.6);const k=activeKind();if(k==='material')state.material=materialsFor(state.mode)[index.material].id;else state.font=FONT_FACES[index.font].id;advanceSetup(state);drawTitle();sync();if(onAdvance)onAdvance({...state});return true;}
  function cycle(dir){const k=activeKind();if(!k)return false;const n=(k==='material'?materialsFor(state.mode):FONT_FACES).length;index[k]=(index[k]+dir+n)%n;if(k==='material')state.material=materialsFor(state.mode)[index[k]].id;else state.font=FONT_FACES[index[k]].id;drawTitle();sync();return true;}
  function chooseColor(hex){if(state.step!==2||!hex)return false;state.color=hex;advanceSetup(state);drawTitle();sync();if(onAdvance)onAdvance({...state});return true;}
  /* the lever is pulled, not tapped: drag it down through its gate; past LEVER_COMMIT of the throw it commits on release (a plain tap still works) */
  function pointerDown(hit,x,y=0){const u=hit&&hit.userData;if(u&&u.setupConfirm){if(state.step>1||state.ready)return false;drag={kind:'lever',y0:y,x0:x,moved:false};pull=0;return true;}if(!u||!u.setupItem||u.setupItem.kind!==activeKind())return false;drag={kind:u.setupItem.kind,x0:x,start:target[u.setupItem.kind]};return true;}
  function pointerMove(x,y=0){if(!drag)return false;if(drag.kind==='lever'){const d=y-drag.y0;if(Math.hypot(x-drag.x0,d)>6)drag.moved=true;pull=leverPull(d);return true;}const list=drag.kind==='material'?materialsFor(state.mode):FONT_FACES;target[drag.kind]=Math.max(0,Math.min(list.length-1,drag.start-(x-drag.x0)/70));return true;}
  function pointerUp(cancel){if(!drag)return false;const k=drag.kind;if(k==='lever'){const go=!cancel&&(!drag.moved||pull>=LEVER_COMMIT);drag=null;if(go){leverKick=Math.max(1,pull);pull=0;return commit();}pull=0;return true;}index[k]=Math.round(target[k]);target[k]=index[k];if(k==='material')state.material=materialsFor(state.mode)[index[k]].id;else state.font=FONT_FACES[index[k]].id;drag=null;drawTitle();sync();return true;}
  begin(state.mode);
  return {root,pickables,state,begin,commit,get pull(){return pull;},cycle,chooseColor,pointerDown,pointerMove,pointerUp,get dragging(){return!!drag;},update(dt,time){for(const [kind,arr,group] of [['material',matItems,materialRoot],['font',fontItems,fontRoot]]){const a=kind==='material'?index.material:index.font;target[kind]+=(a-target[kind])*(drag&&drag.kind===kind?0:1-Math.exp(-dt*12));arr.forEach((o,i)=>{const d=i-target[kind],focus=Math.max(0,1-Math.abs(d));o.g.position.set(d*.27,focus*.055,Math.abs(d)*-.035);o.g.rotation.y=-d*.22;o.g.scale.setScalar(.82+focus*.26);});}leverKick*=Math.exp(-dt*5);pullS+=(Math.max(pull,Math.min(1,leverKick))-pullS)*(reduce?1:1-Math.exp(-dt*(drag?30:14)));leverPivot.rotation.x=LEVER_THROW[0]+(LEVER_THROW[1]-LEVER_THROW[0])*pullS;title.material.emissiveIntensity=.35+(state.ready?.35:Math.sin(time*3)*.08);}};
}
