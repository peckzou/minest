/* City room — the inside of a building of the little city: a small exhibition one walks through. Drawn for Minest (not
   part of Little City), in the same ink-and-pastel manner. It keeps nothing: the page around it (tools/city-mode) says
   what is shown and is told what was tapped.
     in   { type:'minest-room', op:'room', name, size, theme, lang, slots:{ id:{ k, card:{ t, z, d, img } } } }   op:'room' again redraws what changed
          op:'select' { slot } · op:'go' { slot } · op:'mode' { mode:'whole'|'walk' } · op:'turn' { by } · op:'zoom' { by } · op:'home'
     out  op:'hello' · op:'ready' · op:'tap' { slot } (its stand or its empty place) · op:'at' { slot } (arrived in front of it) · op:'door' */
import * as THREE from 'three';
const P = window.CityRoomPlan, INK = 0x3a2f2a, H = 3.3, parentWin = window.parent;
const send = (op, d) => { if (parentWin !== window) parentWin.postMessage(Object.assign({ type: 'minest-room', op }, d || {}), '*'); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const canvas = document.getElementById('c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#f2ede3');
const camera = new THREE.PerspectiveCamera(38, 1, .05, 80);
scene.add(new THREE.HemisphereLight(0xffffff, 0xe6d7c0, 2.1));
const sun = new THREE.DirectionalLight(0xfff3dc, 1.5); sun.position.set(5, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 26 }); scene.add(sun);

/* ---- drawing things: flat colour and an ink line round it */
const mats = new Map(), lineMat = new THREE.LineBasicMaterial({ color: INK });
const mat = (c, o) => { const k = c + JSON.stringify(o || 0); if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial(Object.assign({ color: c }, o))); return mats.get(k); };
function mesh(geo, material, x, y, z, o = {}) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = o.cast !== false; m.receiveShadow = true;
  if (o.ink !== false) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, o.angle || 30), lineMat));
  return m;
}
const box = (w, h, d, c, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), mat(c), x, y, z, o);
const cyl = (r1, r2, h, c, x, y, z, o) => mesh(new THREE.CylinderGeometry(r1, r2, h, 20), mat(c), x, y, z, o);
const ball = (r, c, x, y, z, o) => mesh(new THREE.SphereGeometry(r, 18, 14), mat(c), x, y, z, Object.assign({ ink: false }, o));
function wipe(g) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own && o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); g.clear(); }

/* ---- a card's picture */
function wrap(x, text, width, max) {   // words, or characters where there are no spaces
  const parts = String(text || '').match(/[⺀-鿿＀-￯]|[^\s⺀-鿿＀-￯]+\s*/g) || [], lines = []; let line = '';
  for (const p of parts) { if (line && x.measureText(line + p).width > width) { lines.push(line.trim()); line = p; if (lines.length === max) break; } else line += p; }
  if (lines.length < max && line.trim()) lines.push(line.trim()); else if (lines.length === max) lines[max - 1] = lines[max - 1].replace(/.{1,2}$/, '…');
  return lines;
}
const FONT = "ui-rounded,'SF Pro Rounded','PingFang SC',system-ui,sans-serif", SKY = ['#fde2cf', '#d8ecd9', '#d9e6f6', '#f8dbe0', '#fbeec2', '#e4dcf3'];
function paint(cv, card, img) {
  const x = cv.getContext('2d'), W = cv.width, Hh = cv.height; let n = 0; for (const c of String(card.t)) n = (n * 31 + c.codePointAt(0)) >>> 0;
  x.fillStyle = img ? '#fdfaf3' : SKY[n % SKY.length]; x.fillRect(0, 0, W, Hh); x.textAlign = 'center'; x.fillStyle = '#3a2f2a';
  let y = 0;
  if (img) { const k = Math.min(W * .9 / img.width, Hh * .6 / img.height), w = img.width * k, h = img.height * k; x.drawImage(img, (W - w) / 2, Hh * .05 + (Hh * .6 - h) / 2, w, h); y = Hh * .66; }
  const big = img ? 38 : 60; x.font = `800 ${big}px ${FONT}`;
  const t = wrap(x, card.t, W * .86, img ? 2 : 3); const z = card.z && card.z !== card.t ? card.z : '';
  if (!img) y = Hh * (card.d ? .2 : .36) - (t.length - 1) * 12;
  t.forEach((l, i) => x.fillText(l, W / 2, y + big + i * big * 1.12)); y += big + (t.length - 1) * big * 1.12;
  if (z) { x.font = `700 ${big * .68}px ${FONT}`; x.fillStyle = '#6b5a4e'; wrap(x, z, W * .86, 1).forEach(l => { y += big * .95; x.fillText(l, W / 2, y); }); }
  if (card.d && !img) { x.font = `500 30px ${FONT}`; x.fillStyle = '#4d4038'; y += 24; wrap(x, card.d, W * .84, 5).forEach(l => { y += 40; if (y < Hh - 20) x.fillText(l, W / 2, y); }); }
}
function cardFace(card, w, h, tall) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); paint(cv, card, null);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: tall ? THREE.DoubleSide : THREE.FrontSide })); m.userData.own = true;
  if (card.img) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { try { paint(cv, card, im); tex.needsUpdate = true; dirty = 2; } catch (e) {} }; im.src = card.img; }
  return m;
}

/* ---- the room */
let R = null, sz = 'm', G = null, slotList = [], shown = new Map(), selected = null, dirty = 2;
const shell = new THREE.Group(), things = new THREE.Group(), people = new THREE.Group(), walls = []; scene.add(shell, things, people);
const ring = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 40), new THREE.MeshBasicMaterial({ color: 0xf2a33d, transparent: true, opacity: .9, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; ring.visible = false; scene.add(ring);
const doorPick = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.5), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })); doorPick.userData.door = true;

function buildShell(theme) {
  wipe(shell); walls.length = 0; const S = P.SIZES[sz], T = P.THEMES[theme] || P.THEMES.paper, w = S.w, d = S.d, hw = w / 2, hd = d / 2;
  shell.add(box(w + .4, .3, d + .4, T[3], 0, -.15, 0, { cast: false }));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(T[2])); floor.rotation.x = -Math.PI / 2; floor.position.y = .003; floor.receiveShadow = true; floor.userData.floor = true; shell.add(floor);
  const pts = []; for (let z = -hd + .8; z < hd; z += .8) pts.push(-hw, .008, z, hw, .008, z); for (let z = -hd, k = 0; z < hd - .01; z += .8, k++) for (let x = -hw + (k % 2 ? 1.1 : 2.2); x < hw; x += 2.2) pts.push(x, .008, z, x, .008, Math.min(hd, z + .8));
  const fl = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: T[3] })); fl.userData.own = true; shell.add(fl);
  const rug = mesh(new THREE.CylinderGeometry(1, 1, .02, 40), mat(T[4]), 0, .015, hd * .55, { cast: false, angle: 60 }); rug.scale.set(1.5, 1, .8); shell.add(rug);
  const wall = (len, x, z, a, nx, nz, hole) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; g.userData.n = new THREE.Vector3(nx, 0, nz); g.userData.p = new THREE.Vector3(x, 0, z);
    const part = (x0, x1, y0, y1, c) => g.add(box(x1 - x0, y1 - y0, .16, c, (x0 + x1) / 2, (y0 + y1) / 2, -.08, { cast: false, angle: 80 }));
    const L = len / 2;
    if (hole) { part(-L, -.75, 0, H, T[0]); part(.75, L, 0, H, T[0]); part(-.75, .75, 2.45, H, T[0]);
      g.add(box(.14, 2.5, .26, T[5], -.8, 1.25, -.08), box(.14, 2.5, .26, T[5], .8, 1.25, -.08), box(1.74, .16, .26, T[5], 0, 2.52, -.08));
      const leaf = new THREE.Group(); leaf.position.set(-.73, 0, -.08); leaf.rotation.y = -1.9; leaf.add(box(1.4, 2.4, .08, T[4], .7, 1.2, 0), ball(.06, '#e8c15a', 1.25, 1.15, .07)); g.add(leaf);
      doorPick.position.set(0, 1.25, 0); g.add(doorPick);
    } else {
      part(-L, L, 0, 1.0, T[1]); part(-L, L, 1.0, H, T[0]); g.add(box(len, .08, .22, T[5], 0, 1.0, -.06, { cast: false }));
      if (Math.abs(a) > 1) { for (const k of sz === 's' ? [] : [0]) { const win = new THREE.Group(); win.position.set(k, 2.35, .01); win.add(box(1.1, 1, .05, '#a7d1f0', 0, 0, 0), box(1.1, .06, .08, T[5], 0, 0, .02), box(.06, 1, .08, T[5], 0, 0, .02)); if (P.SIZES[sz].side % 2 === 0) g.add(win); } }
    }
    g.add(box(len, .16, .24, T[5], 0, .08, -.06, { cast: false }), box(len, .14, .26, T[5], 0, H - .07, -.07, { cast: false }));
    shell.add(g); walls.push(g);
  };
  wall(w, 0, -hd, 0, 0, 1); wall(d, -hw, 0, Math.PI / 2, 1, 0); wall(d, hw, 0, -Math.PI / 2, -1, 0); wall(w, 0, hd, Math.PI, 0, -1, true);
}

function makeStand(slot, e) {   // what stands at a place: its fixture and its card; or the mark of an empty one
  const g = new THREE.Group(); g.position.set(slot.x, 0, slot.z); g.rotation.y = slot.a; g.userData.slot = slot.id;
  const hit = new THREE.Mesh(slot.on === 'wall' ? new THREE.BoxGeometry(1.7, 2.1, .3) : new THREE.CylinderGeometry(.6, .6, 2, 10), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(0, slot.on === 'wall' ? 1.7 : 1, slot.on === 'wall' ? .15 : 0); hit.userData.own = true; g.add(hit);
  const card = e && e.card, k = P.kindOf(slot, e && e.k);
  if (!card) {
    const dash = new THREE.LineSegments(new THREE.EdgesGeometry(slot.on === 'wall' ? new THREE.PlaneGeometry(1.1, 1.35) : new THREE.CircleGeometry(.45, 24)), new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: .38 })); dash.userData.own = true;
    if (slot.on === 'wall') dash.position.set(0, 1.9, .02); else { dash.rotation.x = -Math.PI / 2; dash.position.y = .02; }
    const plus = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-.12, 0, 0, .12, 0, 0, 0, -.12, 0, 0, .12, 0], 3)), dash.material); dash.add(plus); g.add(dash); return g;
  }
  const face = (w, h, x, y, z, tall) => { const f = cardFace(card, w, h, tall); f.position.set(x, y, z); g.add(f); return f; };
  if (k === 'frame') { g.add(box(1.22, 1.5, .08, '#9a6b4a', 0, 1.92, .05), box(1.1, 1.38, .02, '#fdfaf3', 0, 1.92, .09, { cast: false })); face(1.02, 1.3, 0, 1.92, .104); }
  else if (k === 'shelf') { g.add(box(1.5, .07, .42, '#c99764', 0, 1.22, .22), box(.06, .26, .3, '#9a6b4a', -.55, 1.07, .16), box(.06, .26, .3, '#9a6b4a', .55, 1.07, .16));
    const c = new THREE.Group(); c.position.set(-.12, 1.26, .2); c.rotation.x = -.16; c.add(box(.86, 1.06, .05, '#fdfaf3', 0, .53, 0)); const f = cardFace(card, .8, 1, false); f.position.set(0, .53, .028); c.add(f); g.add(c);
    g.add(box(.08, .42, .28, '#d98a6c', .42, 1.47, .22), box(.08, .36, .28, '#7b96cf', .51, 1.44, .22), box(.08, .4, .28, '#9bcd76', .6, 1.46, .22)); }
  else if (k === 'banner') { g.add(cyl(.035, .035, 1.3, '#7a5540', 0, 2.72, .1)); g.children[g.children.length - 1].rotation.z = Math.PI / 2; g.add(box(1.1, 1.72, .03, '#fdfaf3', 0, 1.84, .09)); face(1.02, 1.62, 0, 1.84, .108); }
  else if (k === 'case') { g.add(box(.9, .8, .9, '#9a6b4a', 0, .4, 0), box(.98, .08, .98, '#c99764', 0, .84, 0)); const gl = mesh(new THREE.BoxGeometry(.84, .95, .84), mat('#dff0fa', { transparent: true, opacity: .22, depthWrite: false }), 0, 1.36, 0, { cast: false }); g.add(gl); face(.6, .76, 0, 1.3, 0, true); }
  else if (k === 'easel') { for (const x of [-.42, .42]) { const l = cyl(.03, .04, 1.95, '#9a6b4a', x * .62, .95, .05); l.rotation.z = -x * .35; g.add(l); } const bk = cyl(.03, .04, 1.95, '#9a6b4a', 0, .93, -.3); bk.rotation.x = .33; g.add(bk); g.add(box(1, .06, .16, '#c99764', 0, .72, .12)); const c = new THREE.Group(); c.position.set(0, .75, .12); c.rotation.x = -.12; c.add(box(.94, 1.14, .05, '#fdfaf3', 0, .57, 0)); const f = cardFace(card, .88, 1.08, false); f.position.set(0, .57, .028); c.add(f); g.add(c); }
  else { g.add(cyl(.36, .42, .12, '#dfd5c5', 0, .06, 0), cyl(.28, .3, .82, '#f4eee3', 0, .52, 0), cyl(.4, .36, .1, '#dfd5c5', 0, .98, 0)); g.add(box(.72, .92, .06, '#9a6b4a', 0, 1.5, 0)); face(.66, .86, 0, 1.5, .034); }
  if (slot.on === 'wall') g.traverse(o => { o.castShadow = false; });   // the sun comes through the wall: its frames would throw shadows on the floor
  return g;
}
function blocks() { return slotList.filter(s => s.on === 'floor' && R && R.slots[s.id] && R.slots[s.id].card).map(s => ({ x: s.x, z: s.z, r: .68 })); }
function setRoom(m) {
  const was = R; R = { name: String(m.name || ''), size: P.SIZES[m.size] ? m.size : 'm', theme: P.THEMES[m.theme] ? m.theme : 'paper', lang: m.lang === 'zh' ? 'zh' : 'en', slots: m.slots && typeof m.slots === 'object' ? m.slots : {} };
  const fresh = !was || was.size !== R.size; sz = R.size;
  if (fresh || was.theme !== R.theme) buildShell(R.theme);
  if (fresh) { for (const o of shown.values()) { wipe(o.g); things.remove(o.g); } shown.clear(); slotList = P.slots(sz); }
  for (const s of slotList) {
    const e = R.slots[s.id], key = JSON.stringify(e && e.card ? [P.kindOf(s, e.k), e.card] : null), o = shown.get(s.id);
    if (o && o.key === key) continue; if (o) { wipe(o.g); things.remove(o.g); }
    const g = makeStand(s, e); things.add(g); shown.set(s.id, { key, g }); if (!fresh && e && e.card && !calm) { g.scale.setScalar(.6); g.userData.pop = 1; }
  }
  canvas.style.filter = typeof m.css === 'string' && /^[a-z0-9 ().-]*$/i.test(m.css) ? m.css : '';   // the coat of the town it stands in
  G = P.grid(sz, blocks()); document.documentElement.lang = R.lang === 'zh' ? 'zh-Hans' : 'en';
  const n = document.getElementById('name'); n.hidden = !R.name; n.textContent = R.name;
  if (fresh) { start(); home(true); } else for (const p of crowd) { if (!P.clear(G, p.g.position, p.g.position)) { const q = P.path(G, p.g.position, p.g.position)[0]; if (q) p.g.position.set(q.x, 0, q.z); } p.way = []; if (p.goal) go(p, p.goal.x, p.goal.z, p.then); }
  dirty = 2;
}

/* ---- people */
const crowd = []; let me = null;
function person(coat, hair, skin, legs) {
  const g = new THREE.Group(), l = box(.15, .42, .17, legs, -.1, .21, 0), r = box(.15, .42, .17, legs, .1, .21, 0);
  l.geometry.translate(0, -.21, 0); r.geometry.translate(0, -.21, 0); for (const q of [l, r]) { q.position.y = .42; q.children[0].geometry.translate(0, -.21, 0); }
  const body = cyl(.16, .25, .56, coat, 0, .68, 0, { angle: 40 }), head = ball(.2, skin, 0, 1.14, 0), hat = mesh(new THREE.SphereGeometry(.215, 18, 10, 0, Math.PI * 2, 0, Math.PI * .52), mat(hair), 0, 1.16, -.02, { ink: false });
  const a1 = box(.1, .4, .12, coat, -.25, .74, 0), a2 = box(.1, .4, .12, coat, .25, .74, 0), eyes = new THREE.Group();
  for (const x of [-.07, .07]) eyes.add(ball(.024, '#3a2f2a', x, 1.13, .19, { cast: false }));
  g.add(l, r, body, head, hat, a1, a2, eyes); g.userData.parts = { l, r, a1, a2, body };
  return { g, way: [], yaw: Math.PI, t: Math.random() * 9, speed: 1.5, wait: 0, then: null, goal: null };
}
const LOOKS = [['#e08a4f', '#5a3b2a', '#f4cfae', '#4b5a7a'], ['#7bb38a', '#2f2a28', '#e3b48c', '#6b5a4e'], ['#8f86c7', '#c98a3d', '#f7dcc4', '#3f4a5e'], ['#d98aa0', '#3a2f2a', '#c98f68', '#5b6b4a'], ['#e8c15a', '#7a3b2e', '#f4cfae', '#43506b']];
function start() {
  for (const p of crowd) { wipe(p.g); people.remove(p.g); } crowd.length = 0;
  const d = P.door(sz); me = person('#c9483f', '#3a2f2a', '#f6d3b3', '#35508a'); me.g.scale.setScalar(1.08); me.g.position.set(d.x, 0, d.z + .9); me.g.userData.me = true; crowd.push(me); people.add(me.g);
  const n = { s: 1, m: 2, l: 4 }[sz]; for (let i = 0; i < n; i++) { const p = person(...LOOKS[i % LOOKS.length]), q = P.path(G, { x: (Math.random() - .5) * 4, z: Math.random() - 1 }, { x: 0, z: 0 })[0] || d; p.g.position.set(q.x, 0, q.z); p.speed = .95; p.wait = Math.random() * 3; crowd.push(p); people.add(p.g); }
  go(me, 0, d.z - 1.2);
}
function go(p, x, z, then) { p.goal = { x, z }; p.then = then || null; p.way = P.path(G, p.g.position, { x, z }).slice(1); if (!p.way.length) arrive(p); }
function arrive(p) { const f = p.then; p.then = null; p.goal = null; if (f) f(); }
function face(p, s) { p.look = Math.atan2(s.x - p.g.position.x, s.z - p.g.position.z); }
function visitorsThink(p) {
  const full = slotList.filter(s => R.slots[s.id] && R.slots[s.id].card), s = full.length && Math.random() < .85 ? full[Math.floor(Math.random() * full.length)] : null, S = P.SIZES[sz];
  if (s) { const q = P.stand(s); go(p, q.x + (Math.random() - .5) * .9, q.z + (Math.random() - .5) * .3, () => { face(p, s); p.wait = 2.5 + Math.random() * 5; }); }
  else go(p, (Math.random() - .5) * S.w * .7, (Math.random() - .5) * S.d * .6, () => { p.wait = 1 + Math.random() * 3; });
}
function stepPerson(p, dt) {
  const g = p.g; let moving = false;
  if (p.way.length) {
    const w = p.way[0], dx = w.x - g.position.x, dz = w.z - g.position.z, d = Math.hypot(dx, dz), st = p.speed * dt; moving = true; p.look = Math.atan2(dx, dz);
    if (d <= st) { g.position.x = w.x; g.position.z = w.z; p.way.shift(); if (!p.way.length) arrive(p); } else { g.position.x += dx / d * st; g.position.z += dz / d * st; }
  } else if (p !== me) { p.wait -= dt; if (p.wait <= 0 && !p.goal) { p.wait = 1; visitorsThink(p); } }
  if (p.look != null) { let t = ((p.look - p.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; p.yaw += t * Math.min(1, dt * 9); g.rotation.y = p.yaw; }
  p.t += dt * (moving ? p.speed * 6.2 : 1.6); const q = g.userData.parts, sw = moving ? Math.sin(p.t) * .55 : 0;
  q.l.rotation.x = sw; q.r.rotation.x = -sw; q.a1.rotation.x = -sw * .8; q.a2.rotation.x = sw * .8; q.body.scale.y = 1 + (moving ? Math.abs(Math.cos(p.t)) * .03 : Math.sin(p.t) * .012);
  return moving;
}

/* ---- the camera: the whole room from above and in front, or walking behind the little person */
const cam = { mode: 'whole', az: .3, el: .62, dist: 12, yaw: Math.PI, pitch: .12 }, eye = new THREE.Vector3(), aim = new THREE.Vector3(), wantEye = new THREE.Vector3(), wantAim = new THREE.Vector3();
let lookAtSlot = null;
function fitDist() { const S = P.SIZES[sz], a = camera.aspect; return Math.max((S.w * .62 + S.d * .3) / Math.min(1.5, a) * 1.9, S.d * 1.45 + 4.6); }
function home(now) { cam.mode = 'whole'; cam.az = .3; cam.el = .62; cam.dist = fitDist(); lookAtSlot = null; if (now) { place(); eye.copy(wantEye); aim.copy(wantAim); } dirty = 2; }
function place() {
  if (lookAtSlot) {
    const s = lookAtSlot, wide = camera.aspect < .9 ? 3.1 : 2.4, y = s.on === 'wall' ? 1.88 : 1.4; wantAim.set(s.x, y, s.z); wantEye.set(s.x + Math.sin(s.a) * wide, y + .15, s.z + Math.cos(s.a) * wide);
    const S = P.SIZES[sz]; wantEye.x = Math.max(-S.w / 2 + .25, Math.min(S.w / 2 - .25, wantEye.x)); wantEye.z = Math.max(-S.d / 2 + .25, Math.min(S.d / 2 - .25, wantEye.z));
  } else if (cam.mode === 'walk' && me) {
    const S = P.SIZES[sz], p = me.g.position, f = new THREE.Vector3(Math.sin(cam.yaw), 0, Math.cos(cam.yaw)); wantAim.set(p.x + f.x * 1.6, 1.45 - cam.pitch * 1.6, p.z + f.z * 1.6);
    let back = 3.1; while (back > .3 && (Math.abs(p.x - f.x * back) > S.w / 2 - .2 || Math.abs(p.z - f.z * back) > S.d / 2 - .2)) back -= .1;
    wantEye.set(p.x - f.x * back, 2.05 + cam.pitch, p.z - f.z * back);
  } else { wantAim.set(0, .95, .1); const c = Math.cos(cam.el) * cam.dist; wantEye.set(Math.sin(cam.az) * c, .95 + Math.sin(cam.el) * cam.dist, Math.cos(cam.az) * c); }
}
function hideWalls() { for (const w of walls) { const to = eye.clone().sub(w.userData.p); w.visible = to.dot(w.userData.n) > -.02; for (const s of slotList) { const o = shown.get(s.id); if (o && s.on === 'wall' && Math.abs(Math.sin(s.a) - w.userData.n.x) < .01 && Math.abs(Math.cos(s.a) - w.userData.n.z) < .01) o.g.visible = w.visible; } } }

/* ---- hands */
const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), touches = new Map(); let pinch = 0, moved = 0;
function pick(x, y) {
  const r = canvas.getBoundingClientRect(); v2.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); ray.setFromCamera(v2, camera);
  for (const h of ray.intersectObjects([things, shell], true)) {
    let o = h.object, seen = true; for (let q = o; q; q = q.parent) if (!q.visible) seen = false; if (!seen || o.isLine) continue;
    if (o.userData.door) return { door: true }; if (o.userData.floor) return { floor: h.point };
    while (o && !o.userData.slot) o = o.parent; if (o) return { slot: o.userData.slot };
    if (h.object.parent && h.object.parent.userData.n) { const w = h.object.parent; if (w.userData.p.z > 0 && Math.abs(h.point.x) < .9) return { door: true }; return null; }
  }
  return null;
}
function tap(x, y) {
  const h = pick(x, y); if (!h || !me) { if (lookAtSlot) { lookAtSlot = null; dirty = 2; } return; }
  if (h.slot) { send('tap', { slot: h.slot }); goSlot(h.slot, true); }
  else if (h.door) leave();
  else { lookAtSlot = null; go(me, h.floor.x, h.floor.z); }
}
function goSlot(id, closer) {
  const s = slotList.find(q => q.id === id); if (!s || !me) return; lookAtSlot = null; const p = P.stand(s);
  go(me, p.x, p.z, () => { face(me, s); send('at', { slot: id }); if (closer && R.slots[id] && R.slots[id].card) lookAtSlot = s; });
}
function leave() { const d = P.door(sz); lookAtSlot = null; go(me, d.x, d.z, () => { me.way = [{ x: d.x, z: d.z + 1.1 }]; me.then = () => send('door'); document.getElementById('shade').classList.remove('off'); }); }
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touches.size === 1) moved = 0; else { moved = 99; const [a, b] = [...touches.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
canvas.addEventListener('pointermove', e => {
  const t = touches.get(e.pointerId); if (!t) return; const dx = e.clientX - t.x, dy = e.clientY - t.y; t.x = e.clientX; t.y = e.clientY; dirty = 2;
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch && d) zoom(pinch / d); pinch = d; return; }
  moved += Math.abs(dx) + Math.abs(dy); if (moved < 8) return; lookAtSlot = null;
  if (cam.mode === 'walk') { cam.yaw -= dx * .006; cam.pitch = Math.max(-.3, Math.min(.9, cam.pitch + dy * .004)); } else { cam.az -= dx * .006; cam.el = Math.max(.18, Math.min(1.35, cam.el + dy * .005)); }
});
const up = (e, t) => { if (!touches.delete(e.pointerId)) return; pinch = 0; if (t && moved < 8 && !touches.size) tap(e.clientX, e.clientY); };
canvas.addEventListener('pointerup', e => up(e, true)); canvas.addEventListener('pointercancel', e => up(e, false));
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
for (const k of ['gesturestart', 'contextmenu']) addEventListener(k, e => e.preventDefault());
function zoom(k) { cam.dist = Math.max(4, Math.min(fitDist() * 1.5, cam.dist * k)); lookAtSlot = null; dirty = 2; }
const keys = new Set();
addEventListener('keydown', e => { if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)) { keys.add(e.code); e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function walkKeys(dt) {
  if (!keys.size || !me || !G) return; const f = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0), s = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0); if (!f && !s) return;
  const a = cam.mode === 'walk' ? cam.yaw : cam.az + Math.PI, l = Math.hypot(f, s), vx = (Math.sin(a) * f - Math.cos(a) * s) / l, vz = (Math.cos(a) * f + Math.sin(a) * s) / l, p = me.g.position, st = 2.2 * dt; lookAtSlot = null; me.way = []; me.goal = null; me.then = null;
  for (const [x, z] of [[vx, vz], [vx, 0], [0, vz]]) { const q = { x: p.x + x * st, z: p.z + z * st }; if ((x || z) && P.clear(G, q, q)) { p.x = q.x; p.z = q.z; break; } } me.look = Math.atan2(vx, vz); me.t += dt * 8;
}

/* ---- every frame */
let last = performance.now(), lastW = 0, lastH = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.06, (now - last) / 1000); last = now; if (!R || document.hidden) return;
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  if (w !== lastW || h !== lastH) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); const k = lastW ? cam.dist / fitDistAt(lastW / lastH) : 1; lastW = w; lastH = h; cam.dist = fitDist() * k; dirty = 2; }
  walkKeys(dt); for (const p of crowd) stepPerson(p, dt);
  for (const o of shown.values()) if (o.g.userData.pop) { const s = Math.min(1, o.g.scale.x + dt * 2.4); o.g.scale.setScalar(s); if (s === 1) o.g.userData.pop = 0; }
  const fov = cam.mode === 'walk' && !lookAtSlot ? 58 : 38; if (Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * (calm ? 1 : Math.min(1, dt * 6)); camera.updateProjectionMatrix(); }
  place(); const k = calm ? 1 : 1 - Math.exp(-dt * 5.5); eye.lerp(wantEye, k); aim.lerp(wantAim, k); camera.position.copy(eye); camera.lookAt(aim); hideWalls();
  if (selected) { ring.visible = true; const s = slotList.find(q => q.id === selected); if (s) { const p = s.on === 'floor' ? s : P.stand(s); ring.position.x = p.x; ring.position.z = p.z; ring.scale.setScalar(1 + Math.sin(now * .004) * .05); } else ring.visible = false; } else ring.visible = false;
  renderer.render(scene, camera);
}
function fitDistAt(a) { const S = P.SIZES[sz]; return Math.max((S.w * .62 + S.d * .3) / Math.min(1.5, a) * 1.9, S.d * 1.45 + 4.6); }
requestAnimationFrame(frame);

let opened = false;
addEventListener('message', e => {
  const m = e.data; if (e.source !== parentWin || !m || m.type !== 'minest-room') return;
  if (m.op === 'room') { setRoom(m); if (!opened) { opened = true; requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('shade').classList.add('off'); send('ready'); })); } }
  else if (!R) return;
  else if (m.op === 'select') selected = typeof m.slot === 'string' ? m.slot : null;
  else if (m.op === 'go') goSlot(m.slot, m.closer !== false);
  else if (m.op === 'mode') { lookAtSlot = null; cam.mode = m.mode === 'walk' ? 'walk' : 'whole'; if (cam.mode === 'walk' && me) cam.yaw = me.yaw; dirty = 2; }
  else if (m.op === 'turn') { const a = (m.by === -1 ? -1 : 1) * Math.PI / 6; lookAtSlot = null; if (cam.mode === 'walk') cam.yaw -= a; else cam.az += a; }
  else if (m.op === 'zoom') zoom(m.by === -1 ? 1.2 : 1 / 1.2);
  else if (m.op === 'home') home(false);
  else if (m.op === 'leave') leave();
});
window.__room = { state: () => ({ name: R && R.name, size: sz, mode: cam.mode, near: lookAtSlot && lookAtSlot.id, selected, me: me && { x: me.g.position.x, z: me.g.position.z, walking: !!me.way.length }, people: crowd.length, shown: R ? Object.keys(R.slots).filter(k => R.slots[k].card) : [] }), screen: id => { const s = slotList.find(q => q.id === id); if (!s) return null; const v = new THREE.Vector3(s.x, s.on === 'wall' ? 1.9 : 1, s.z).project(camera), r = canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; } };
send('hello');
