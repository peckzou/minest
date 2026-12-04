/* School City interiors — the page: a school one walks through as the little person of the School City.
   index.html?school=<id>&lang=zh|en  (optional for checks: &space=<id> start there, &poi=<id> open that card, &debug=1)
   The scene is data (scenes/<id>.js, see plan.js for its shape); this file draws it, walks it and talks to the host.
   Protocol, type 'minest-interior', always posted to location.origin and only read from the parent at that origin:
     frame → host  { op:'hello', school } · { op:'ready', school, space } · { op:'poi', school, poi, title }
                   { op:'skill', school, skill } · { op:'leave', school }
     host → frame  { op:'close' }   (the host is taking the frame away: stop drawing)
     frame → host  { op:'ready', school, error:'missing' | 'webgl' }  when there is nothing to show (the page says so too)
   Opened on its own (no parent), ✕ and the way out go to ../school-city/.
   Which scene: plan.js SCENE_FILES[school] is loaded on demand; it sets SchoolInteriorScenes[school]. */
import * as THREE from 'three';
import { Batch, Atlas, KIT, meshes, materials, figureParts, nameTag, trusses, INK } from './kit.js';

const P = window.SchoolInteriorPlan, W = window.SchoolInteriorWords, SCENES = (window.SchoolInteriorScenes = window.SchoolInteriorScenes || {});
const qs = new URLSearchParams(location.search), $ = (id) => document.getElementById(id);
const store = (() => { try { return window.localStorage; } catch (e) { return null; } })();
const lang = W.pickLang({ param: qs.get('lang'), chosen: store && (() => { try { return store.getItem(W.LANG_KEY); } catch (e) { return null; } })(), browser: navigator.languages || [navigator.language] });
const T = (k, v) => W.t(lang, k, v), say = (o) => W.pick(lang, o);
const schoolId = /^[a-z0-9-]{1,24}$/.test(qs.get('school') || '') ? qs.get('school') : '';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
const host = window.parent !== window ? window.parent : null;
document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en';

function send(op, d) { if (!host) return; try { host.postMessage(Object.assign({ type: 'minest-interior', op, school: schoolId }, d || {}), location.origin); } catch (e) { /* an opaque origin (file://): nobody to tell */ } }
let stopped = false;
addEventListener('message', (e) => {
  if (!host || e.source !== host || e.origin !== location.origin) return;
  const m = e.data; if (!m || m.type !== 'minest-interior') return;
  if (m.op === 'close') { stopped = true; closeCard(true); }
});
function leave() { if (host) send('leave'); else location.href = '../school-city/'; }

/* ---------------------------------------------------------------- the words on the page */
function words() {
  $('leave').setAttribute('aria-label', T('leave')); $('leave').title = T('leave');
  $('recenter').setAttribute('aria-label', T('recenter')); $('recenter').title = T('recenter');
  $('card-x').setAttribute('aria-label', T('close'));
  $('stick').setAttribute('aria-label', T('stick'));
  $('c').setAttribute('aria-label', T('canvas'));
  document.title = 'Minest · ' + T('title');
}
function message(text) { const m = $('msg'); m.hidden = false; m.textContent = ''; const p = document.createElement('p'); p.textContent = text; const b = document.createElement('button'); b.type = 'button'; b.textContent = T('outside'); b.onclick = leave; m.append(p, b); $('shade').classList.add('off'); }
let toastTimer = 0;
function toast(text, ms = 2600) { const h = $('hint'); h.textContent = text; h.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { h.hidden = true; }, ms); }

/* ---------------------------------------------------------------- start */
words();
$('leave').onclick = leave;
send('hello');
function loadScript(src) { return new Promise((ok) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ok; document.head.appendChild(s); }); }

/* ---------------------------------------------------------------- the world */
let R, scene3, camera, sun, hemi, atlas, mats, S, space, grid, root, hero, markers, ring, dirty = 2, walls = [], ceilDeco = null, buildings = [], doorPicks = [], poisHere = [], reactors = [], occ = [], visited = new Set(), said = new Set(), focus = null, cardPoi = null;
const cam = { yaw: 0, pitch: .62, dist: 6.5, yawT: 0, pitchT: .62, distT: 6.5, aim: new THREE.Vector3(), aimT: new THREE.Vector3() }, eye = new THREE.Vector3();
const PITCH = [12 * Math.PI / 180, 70 * Math.PI / 180], DIST = [1.8, 12];
const FLOOR = { wood: ['#d9b88a', '#b99265', 'planks'], parquet: ['#c99a64', '#a47548', 'parquet'], tile: ['#e8e1d2', '#c9bfab', 'tiles'], terrazzo: ['#e6ddd0', '#cbbfae', 'tiles2'],
  carpet: ['#a85a52', '#8f4a44', 'none'], stone: ['#d6cfc2', '#b4ab9b', 'flags'], marble: ['#ece7dd', '#bdb4a4', 'checker'], grass: ['#b5d39b', '#94b87c', 'none'], brick: ['#c98a6c', '#a46a50', 'bricks'], asphalt: ['#9a968f', '#86827b', 'none'] };

function start(sc, renderer) {
  S = sc; R = renderer;
  R.setPixelRatio(Math.min(coarse ? 1.5 : 2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.outputColorSpace = THREE.SRGBColorSpace;
  scene3 = new THREE.Scene(); camera = new THREE.PerspectiveCamera(44, 1, .05, 400);
  hemi = new THREE.HemisphereLight(0xffffff, 0xe6d7c0, 2.0); scene3.add(hemi);
  sun = new THREE.DirectionalLight(0xfff3dc, 1.55); sun.castShadow = true; sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; scene3.add(sun, sun.target);
  atlas = new Atlas(2048); mats = materials(atlas);
  $('school').textContent = say(S.name);
  hero = makeHero(); scene3.add(hero.g);
  const mk = new THREE.MeshLambertMaterial({ color: 0xffffff });
  markers = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.14, 0), mk, 24); markers.count = 0; markers.frustumCulled = false; scene3.add(markers);
  ring = new THREE.Mesh(new THREE.RingGeometry(.36, .46, 32), new THREE.MeshBasicMaterial({ color: 0xf2a33d, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene3.add(ring);
  addEventListener('resize', resize); resize();
  hands();
  const first = P.space(S, qs.get('space')) ? qs.get('space') : S.spawn.space;
  enter(first, first === S.spawn.space ? { x: S.spawn.x, z: S.spawn.z, yaw: P.FACE[S.spawn.face] != null ? P.FACE[S.spawn.face] * Math.PI / 180 : Math.PI } : null);
  const want = (S.pois || []).find((p) => p.id === qs.get('poi'));
  if (want) { if (want.space !== space.id) enter(want.space, null); const st = P.standOf(grid, want); if (st) { hero.x = st.x; hero.z = st.z; hero.y = P.heightAt(grid, st); } openCard(want); snapCamera(); }
  $('shade').classList.add('off');
  if (!cardPoi) $('c').focus({ preventScroll: true });   // keys (WASD, E, Esc) work at once, inside the School City's frame too
  toast(coarse ? T('hintTouch') : T('hint'), 6000);
  addEventListener('storage', (e) => { if (e.key === W.CHARACTER_KEY) { dressHero(); dirty = 2; } });
  requestAnimationFrame(loop);
  setTimeout(() => send('ready', { space: space.id }), 0);
  if (qs.get('debug')) window.__interiorDebug = { walkTo: (x, z) => walkTo({ x, z }, null), act: () => act(), enter: (id) => enter(id, null), near: () => near && (near.poi ? 'poi:' + near.poi.id : 'door:' + near.door.id), way: () => hero.way.length };
}
function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 56 : 44; camera.updateProjectionMatrix(); dirty = 2; }

/* ---------------------------------------------------------------- building a space */
function dispose(o) { o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.userData.ownMat && m.material) m.material.dispose(); }); }
const ctx = () => ({ lang, text: say, space, theme: P.THEMES[space.theme] || P.THEMES.paper });
function sized(it) { const s = P.size(it), k = P.KIT[it.k]; return Object.assign({}, it, { w: s.w || it.w || 1, d: s.d || it.d || 1, h: s.h || (k && k.on === 'wall' ? 1 : it.h) || 0 }); }
function wallFrame(wall) { const o = P.onWall(space, wall, 0, 0); return { x: o.x, z: o.z, ry: o.ry, len: o.len, sign: wall === 'N' || wall === 'E' ? 1 : -1, nx: o.nx, nz: o.nz }; }

function build() {
  if (root) { scene3.remove(root); dispose(root); }
  root = new THREE.Group(); scene3.add(root); atlas.reset(); walls = []; buildings = []; doorPicks = []; reactors = []; ceilDeco = null; ceilingGroups.length = 0;
  const C = ctx(), th = C.theme, w = space.w, d = space.d, H = space.height || 0, stat = new Batch(atlas), lv = P.levels(space);
  scene3.background = new THREE.Color(space.outdoor ? '#e6efe9' : '#f2ede3');
  // the floor
  const F = FLOOR[space.floor] || FLOOR.wood;
  if (space.outdoor) stat.box(w + 90, .1, d + 90, '#e9e4d4', 0, -.16, 0, { ink: false });
  stat.box(w, .2, d, F[0], 0, -.1, 0, { ink: !space.outdoor });
  floorLines(stat, F, w, d);
  // items
  const doorsRef = new Map();
  for (const raw of P.expand(space)) {
    const it = sized(raw), k = P.KIT[it.k], draw = KIT[it.k]; if (!k || !draw) continue;
    if (k.on === 'floor') {
      const y = typeof it.y === 'number' ? it.y : (k.lv ? 0 : P.groundAt(lv.filter((l) => !(Math.abs(l.x - it.x) < 1e-6 && Math.abs(l.z - it.z) < 1e-6 && k.lv)), it.x, it.z));
      if (P.reactOf(it) && it.k !== 'building') { reactive(it, root, new THREE.Vector3(it.x, y, it.z), P.rotOf(it) * Math.PI / 180, P.reactOf(it).kind === 'swing' ? it.h : 0, C, (b) => draw(b, it, C)); continue; }
      if (it.k === 'building') { const b = new Batch(atlas); b.push(it.x, y, it.z, P.rotOf(it) * Math.PI / 180); draw(b, it, C); b.pop(); buildings.push({ b, it }); continue; }
      stat.push(it.x, y, it.z, P.rotOf(it) * Math.PI / 180); draw(stat, it, C); stat.pop();
    } else if (k.on === 'ceiling' && P.reactOf(it)) { reactive(it, root, new THREE.Vector3(it.x || 0, H, it.z || 0), 0, 0, C, (b) => draw(b, it, C)); }
    else if (k.on === 'ceiling') { ceilDeco = ceilDeco || new Batch(atlas); ceilDeco.push(it.x || 0, H, it.z || 0); draw(ceilDeco, it, C); ceilDeco.pop(); }
    else if (!space.outdoor) { (doorsRef.get(it.wall) || doorsRef.set(it.wall, []).get(it.wall)).push(it); }
  }
  // walls, with their doors and what hangs on them
  if (!space.outdoor) for (const wl of P.WALLS) buildWall(wl, doorsRef.get(wl) || [], stat, C, th);
  // ceilings
  if (!space.outdoor) buildCeiling(H, th);
  // portals outdoors: a mat and a name
  for (const dr of space.doors || []) if (!dr.wall) {
    const f = { N: Math.PI, S: 0, E: Math.PI / 2, W: -Math.PI / 2 }[dr.face] || 0;
    stat.push(dr.x, P.groundAt(lv, dr.x, dr.z), dr.z, f); stat.box(1.6, .03, 1, dr.blocked ? '#cfc6b4' : '#e8c15a', 0, .015, .1, { ink: true });
    const lab = doorLabel(dr); if (lab) { const sw = Math.min(3, .5 + [...lab].length * (lang === 'zh' ? .28 : .14)), o = { bg: dr.exit ? '#fbeec2' : '#fdfaf3' }; stat.box(.08, 2.9, .08, '#8a5d3e', -sw / 2 - .02, 1.45, .2); stat.box(.08, 2.9, .08, '#8a5d3e', sw / 2 + .02, 1.45, .2); stat.sign(lab, sw, .42, 0, 2.7, .225, o); stat.sign(lab, sw, .42, 0, 2.7, .175, Object.assign({ ry: Math.PI }, o)); }
    stat.pop(); addPick(dr, new THREE.Vector3(dr.x, 1, dr.z), 0);
  }
  // into meshes
  const m = meshes(stat, mats); for (const k in m) if (m[k]) root.add(m[k]);
  for (const bd of buildings) {
    const own = { solid: mats.solid.clone(), ink: mats.ink.clone(), glass: mats.glass, atlas: mats.atlas }; own.solid.transparent = false;
    const mm = meshes(bd.b, mats, own), g = new THREE.Group(); for (const k in mm) if (mm[k]) { mm[k].userData.ownMat = k === 'solid' || k === 'ink'; g.add(mm[k]); }
    const a = P.rotOf(bd.it) * Math.PI / 180; bd.g = g; bd.mats = [own.solid, own.ink]; bd.fade = 1; bd.box = { x: bd.it.x, z: bd.it.z, hw: bd.it.w / 2 + .3, hd: bd.it.d / 2 + .3, c: Math.cos(a), s: Math.sin(a), h: bd.it.h * 1.4 + 2 }; root.add(g);
  }
  if (ceilDeco) { const cm = meshes(ceilDeco, mats, { cast: false }); ceilDeco = new THREE.Group(); for (const k in cm) if (cm[k]) { cm[k].castShadow = false; ceilDeco.add(cm[k]); } root.add(ceilDeco); }
  // light: one sun with shadows over this space
  const span = Math.min(60, Math.max(w, d) / 2 + 3); sun.position.set(span * .5, Math.max(14, span * 1.4), span * .7); sun.target.position.set(0, 0, 0);
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: span * 4 }); sun.shadow.camera.updateProjectionMatrix();
  hemi.intensity = space.outdoor ? 2.2 : 2.0;
  occ = P.occluders(space);
  // points of interest
  poisHere = (S.pois || []).filter((p) => p.space === space.id).map((p) => ({ p, stand: P.standOf(grid, p) }));
  markers.count = poisHere.length; paintMarkers();
  // the name of the place
  $('where').textContent = say(space.name);
  const rep = $('rep'); rep.hidden = !space.representative; rep.textContent = space.representative ? T('representative') : '';
  found();
  dirty = 2;
}
function paintMarkers() {
  const m = new THREE.Matrix4(), c = new THREE.Color();
  poisHere.forEach((o, i) => { m.makeTranslation(o.p.x, o.p.y + .45, o.p.z); markers.setMatrixAt(i, m); markers.setColorAt(i, c.set(visited.has(o.p.id) ? '#9bc77d' : '#f2a33d')); });
  markers.instanceMatrix.needsUpdate = true; if (markers.instanceColor) markers.instanceColor.needsUpdate = true; markers.computeBoundingSphere();
}
function found() { const all = (S.pois || []).length; $('found').textContent = all ? T('found', { n: visited.size, all }) : ''; }
function floorLines(b, F, w, d) {
  const pts = [], hw = w / 2, hd = d / 2, kind = F[2];
  if (kind === 'planks') { for (let z = -hd + .2; z < hd; z += .2) pts.push(-hw, .002, z, hw, .002, z); }
  else if (kind === 'parquet') { for (let z = -hd; z < hd; z += .6) for (let x = -hw; x < hw; x += .6) { const k = (Math.round((x + hw) / .6) + Math.round((z + hd) / .6)) % 2; for (let s = .15; s < .6; s += .15) if (k) pts.push(x + s, .002, z, x + s, .002, Math.min(hd, z + .6)); else pts.push(x, .002, z + s, Math.min(hw, x + .6), .002, z + s); } }
  else if (kind === 'tiles' || kind === 'tiles2' || kind === 'flags' || kind === 'checker') { const s = kind === 'tiles' ? .5 : kind === 'flags' ? 1.2 : kind === 'checker' ? 1 : .8; for (let x = -hw + s; x < hw; x += s) pts.push(x, .002, -hd, x, .002, hd); for (let z = -hd + s; z < hd; z += s) pts.push(-hw, .002, z, hw, .002, z);
    if (kind === 'checker') for (let x = -hw, i = 0; x < hw - .01; x += s, i++) for (let z = -hd, j = 0; z < hd - .01; z += s, j++) if ((i + j) % 2) b.box(Math.min(s, hw - x), .004, Math.min(s, hd - z), F[1], x + Math.min(s, hw - x) / 2, .001, z + Math.min(s, hd - z) / 2, { ink: false }); }
  else if (kind === 'bricks') { for (let z = -hd, r = 0; z < hd; z += .3, r++) { pts.push(-hw, .002, z, hw, .002, z); for (let x = -hw + (r % 2 ? .3 : 0); x < hw; x += .6) pts.push(x, .002, z, x, .002, Math.min(hd, z + .3)); } }
  if (pts.length) b.lines(pts, F[1]);
}
function doorLabel(dr) {
  if (dr.label) return say(dr.label);
  if (dr.exit) return T('outside');
  if (dr.blocked) return '';
  const o = P.linkOf(S, space.id + ':' + dr.id), t = o && P.door(S, o); return t ? say(t.space.name) : '';
}
function addPick(dr, pos, ry, w = 1.6, h = 2.6) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .5), new THREE.MeshBasicMaterial({ visible: false })); m.position.copy(pos); m.rotation.y = ry; m.userData.door = dr; m.userData.ownMat = true; root.add(m); doorPicks.push(m); return m;
}
function buildWall(wl, items, stat, C, th) {
  const f = wallFrame(wl), H = space.height, t = .22, len = f.len, b = new Batch(atlas), base = stat;
  const doors = (space.doors || []).filter((dr) => dr.wall === wl).map((dr) => ({ dr, x: f.sign * (dr.at || 0), w: dr.w || 1.2, h: Math.min(H - .2, dr.h || (dr.style === 'grand' ? 3.4 : 2.4)) })).sort((a, z) => a.x - z.x);
  b.push(f.x, 0, f.z, f.ry); base.push(f.x, 0, f.z, f.ry);
  // the solid runs between the openings, with a wainscot, a chair rail and the stub that always stays
  let x0 = -len / 2 - t; const runs = [];
  for (const o of doors) { runs.push([x0, o.x - o.w / 2]); x0 = o.x + o.w / 2; } runs.push([x0, len / 2 + t]);
  for (const [a, z] of runs) if (z - a > .01) {
    const cx = (a + z) / 2, L = z - a;
    b.box(L, 1, t, th[1], cx, .5, -t / 2, { ink: false }); b.box(L, H - 1, t, th[0], cx, 1 + (H - 1) / 2, -t / 2, { ink: false });
    b.box(L, .06, .05, th[2], cx, 1, .02, { ink: false });
    b.lines([a, H, 0, z, H, 0, a, H, -t, z, H, -t, a, 1.03, .045, z, 1.03, .045, a, 0, 0, a, H, 0, z, 0, 0, z, H, 0]);
    base.box(L, .22, t + .02, th[2], cx, .11, -t / 2, { cast: false });
  }
  for (const o of doors) {
    const dr = o.dr, x = o.x, dw = o.w, dh = o.h, st = dr.style || 'plain';
    if (H - dh > .01) { b.box(dw, H - dh, t, th[0], x, dh + (H - dh) / 2, -t / 2, { ink: false }); b.lines([x - dw / 2, H, 0, x + dw / 2, H, 0]); }
    b.box(.12, dh + .12, .08, th[2], x - dw / 2 - .06, (dh + .12) / 2, .03); b.box(.12, dh + .12, .08, th[2], x + dw / 2 + .06, (dh + .12) / 2, .03); b.box(dw + .36, .14, .1, th[2], x, dh + .07, .03);
    if (st === 'arch' || st === 'grand') for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; b.box(.14, .14, .08, th[2], x - Math.cos(a) * dw / 2, dh + .12 + Math.sin(a) * dw * .35, .03, { rz: a }); }
    const leaf = dr.blocked ? '#8f6b52' : th[3], leaves = st === 'double' || st === 'grand' ? 2 : 1;
    if (dr.blocked) { for (let i = 0; i < leaves; i++) b.box(dw / leaves - .02, dh - .02, .06, leaf, x - dw / 2 + dw / leaves * (i + .5), dh / 2, -t / 2); }
    else {
      b.box(dw, dh, .02, dr.exit ? '#fff6d8' : '#fbf6ea', x, dh / 2, -t + .01, { ink: false });   // light beyond
      for (let i = 0; i < leaves; i++) { const s = leaves === 2 ? (i ? 1 : -1) : -1, hx = x + s * dw / 2, lw = dw / leaves; b.push(hx, 0, 0, s * -1.75); b.box(lw, dh - .04, .05, st === 'glass' ? '#cfe3ef' : leaf, -s * lw / 2, dh / 2, .03); b.ball(.035, '#d8b45a', -s * (lw - .1), 1.0, .07); b.pop(); }
    }
    const lab = doorLabel(dr); if (lab && dh + .62 < H) b.sign(lab, Math.min(dw + .8, .5 + [...lab].length * (lang === 'zh' ? .25 : .12)), .36, x, dh + .42, .04, { bg: dr.exit ? '#fbeec2' : '#fdfaf3' });
    const at = new THREE.Vector3(x, dh / 2, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), f.ry).add(new THREE.Vector3(f.x, 0, f.z));
    addPick(dr, at, f.ry, dw + .3, dh).userData.wall = wl;
  }
  const later = [];
  for (const raw of items) { const it = sized(raw); if (P.reactOf(it)) { later.push(it); continue; } b.push(f.sign * (it.at || 0), 0, 0); KIT[it.k](b, it, C); b.pop(); }
  b.pop(); base.pop();
  const m = meshes(b, mats), g = new THREE.Group(); for (const k in m) if (m[k]) g.add(m[k]);
  for (const it of later) {   // reactive things on the wall go with the wall when it is cut away
    const yc = typeof it.y === 'number' ? it.y : 1.5, pos = new THREE.Vector3(f.sign * (it.at || 0), 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), f.ry).add(new THREE.Vector3(f.x, 0, f.z));
    reactive(it, g, pos, f.ry, P.reactOf(it).kind === 'swing' ? yc + (it.h || 1) / 2 : yc, C, (bb) => KIT[it.k](bb, it, C));
  }
  g.userData.wall = wl; g.userData.p = new THREE.Vector3(f.x, 0, f.z); g.userData.n = new THREE.Vector3(f.nx, 0, f.nz); root.add(g); walls.push(g);
}
function buildCeiling(H, th) {
  const w = space.w, d = space.d, kind = space.ceiling || 'flat', light = new THREE.Color(th[0]).lerp(new THREE.Color('#ffffff'), .35);
  const deco = new Batch(atlas);
  if (kind === 'none') return;
  if (kind !== 'hammerbeam' && kind !== 'vault') {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: light })); plane.rotation.x = Math.PI / 2; plane.position.y = H; plane.userData.ownMat = true; root.add(plane);
  }
  if (kind === 'tile') { const pts = []; for (let x = -w / 2 + .6; x < w / 2; x += .6) pts.push(x, H - .005, -d / 2, x, H - .005, d / 2); for (let z = -d / 2 + 1.2; z < d / 2; z += 1.2) pts.push(-w / 2, H - .005, z, w / 2, H - .005, z); deco.lines(pts, '#c9bfab'); }
  if (kind === 'beams' || kind === 'coffered') { const c = th[2]; for (let z = -d / 2 + 1.8; z < d / 2 - .5; z += 1.8) deco.box(w, .3, .25, c, 0, H - .15, z); if (kind === 'coffered') for (let x = -w / 2 + 1.8; x < w / 2 - .5; x += 1.8) deco.box(.25, .3, d, c, x, H - .15, 0); }
  if (kind === 'vault') { const n = 14, r = w / 2; for (let i = 0; i < n; i++) { const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, am = (a0 + a1) / 2, seg = 2 * r * Math.sin(Math.PI / n / 2) + .02; deco.box(seg, .12, d, th[0], -Math.cos(am) * r, H + Math.sin(am) * r * .6, 0, { rz: -(Math.PI / 2 - am) * .9 + 0, ink: i % 2 === 0 }); } }
  if (kind === 'hammerbeam') {
    const rise = w * .45, c = '#6b4630', slope = Math.atan2(rise, w / 2), L = Math.hypot(w / 2, rise);
    for (const s of [-1, 1]) { deco.push(s * w / 4, H + rise / 2, 0, 0, 0, s * slope); deco.box(L + .4, .1, d, '#8a6446', 0, 0, 0, { ink: false }); deco.pop(); }
    const pts = []; for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const x = s * w / 2 * (1 - i / 6), y = H + rise * i / 6 - .08; pts.push(x, y, -d / 2, x, y, d / 2); } deco.lines(pts, '#4f3524');
    deco.push(0, H, 0); trusses(deco, w, d, Math.max(2, Math.round(d / 3.6)), rise, c); deco.pop();
    for (const z of [-d / 2, d / 2]) { deco.push(0, H, z, z < 0 ? 0 : Math.PI); deco.prism(w, rise, .2, th[0], 0, 0, -.1); deco.pop(); }
  }
  if (!deco.empty()) { const g = new THREE.Group(), m = meshes(deco, mats, { cast: false }); for (const k in m) if (m[k]) { m[k].castShadow = false; g.add(m[k]); } g.userData.ceil = true; root.add(g); ceilingGroups.push(g); }
}
const ceilingGroups = [];

/* ---------------------------------------------------------------- reactive props: things that move when the hero comes near
   group (placed and turned like the item) → pivot (what moves; at the item's base, or its top for 'swing') → the meshes */
function reactive(it, parent, pos, ry, pivotY, C, draw) {
  const rc = P.reactOf(it), b = new Batch(atlas); b.push(0, -pivotY, 0); draw(b); b.pop();
  const own = rc.kind === 'glow' ? { solid: mats.solid.clone() } : {}, m = meshes(b, mats, own);
  const group = new THREE.Group(), pivot = new THREE.Group(); group.position.copy(pos); group.rotation.y = ry; pivot.position.y = pivotY; pivot.userData.y0 = pivotY; group.add(pivot);
  for (const k in m) if (m[k]) { if (k === 'solid' && own.solid) m[k].userData.ownMat = true; pivot.add(m[k]); }
  parent.add(group); group.updateMatrixWorld(true);
  const wp = new THREE.Vector3(); group.getWorldPosition(wp);
  reactors.push({ it, rc, group, pivot, x: wp.x, z: wp.z, near: 0, t: 0, spin: 0, mat: own.solid || null, key: space.id + ':' + it.src + ':' + (it.x ?? it.at ?? 0) + ':' + (it.z ?? 0) });
}
const GLOW = new THREE.Color('#ffcf5a');
function reactStep(dt) {
  if (!reactors.length) return false;
  let busyR = false;
  for (const o of reactors) {
    const on = Math.hypot(hero.x - o.x, hero.z - o.z) <= o.rc.r, aim = on ? 1 : 0, was = o.near;
    o.near = calm ? aim : o.near + (aim - o.near) * Math.min(1, dt * 5); if (Math.abs(o.near - aim) < .002) o.near = aim;
    if (on && o.rc.say && !said.has(o.key)) { said.add(o.key); toast(say(o.rc.say), 3200); }
    const k = o.near, a = o.rc.amount, sp = o.rc.speed, p = o.pivot; let moving = k !== was;
    if (k > 0 && !calm) { o.t += dt * sp; moving = true; }
    switch (o.rc.kind) {
      case 'bob': p.position.y = (calm ? 0 : Math.abs(Math.sin(o.t * 5)) * .12 * a * k) + p.userData.y0; break;
      case 'spin': if (!calm) o.spin += dt * sp * 2.2 * k; p.rotation.y = o.spin; if (k === 0) o.spin %= Math.PI * 2; break;
      case 'wiggle': p.rotation.z = calm ? 0 : Math.sin(o.t * 9) * .1 * a * k; break;
      case 'swing': p.rotation.x = calm ? 0 : Math.sin(o.t * 3.2) * .3 * a * k; break;
      case 'pop': p.scale.setScalar(1 + .14 * a * k); break;
      case 'glow': if (o.mat) o.mat.emissive.copy(GLOW).multiplyScalar(.45 * a * k); break;
      case 'custom': { const fn = S.reactors && S.reactors[o.rc.fn]; if (typeof fn === 'function') { try { if (fn({ group: o.group, pivot: p, item: o.it, near: k, on, t: o.t, dt, calm })) moving = true; } catch (e) { o.rc.kind = 'off'; } } break; }
    }
    if (moving) busyR = true;
  }
  return busyR;
}

/* ---------------------------------------------------------------- the little person */
function makeHero() {
  const g = new THREE.Group(), pose = new THREE.Group(); g.add(pose);
  const h = { g, pose, x: 0, z: 0, y: 0, yaw: Math.PI, way: [], then: null, t: 0, moving: false, run: false, parts: null, tag: null };
  return h;
}
const heroMats = { solid: new THREE.MeshLambertMaterial({ vertexColors: true }), ink: new THREE.LineBasicMaterial({ vertexColors: true }), hull: new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }) }, headHull = new THREE.SphereGeometry(1, 16, 12);
function dressHero() {
  const ch = W.readCharacter(store), pose = hero.pose;
  pose.traverse((o) => { if (o.geometry && o.geometry !== headHull) o.geometry.dispose(); }); pose.clear();
  if (hero.tag) { hero.tag.material.map.dispose(); hero.tag.material.dispose(); hero.g.remove(hero.tag); hero.tag = null; }
  const f = figureParts(ch, atlas), group = (b, x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = meshes(b, heroMats); for (const k in m) if (m[k]) { if (m[k].isMesh) m[k].castShadow = true; p.add(m[k]); } pose.add(p); return p; };
  hero.parts = { body: group(f.body, 0, 0), legL: group(f.legL, -f.hipX, f.hip), legR: group(f.legR, f.hipX, f.hip), armL: group(f.armL, -f.shoulderX, f.shoulder), armR: group(f.armR, f.shoulderX, f.shoulder) };
  // the round of the head in ink, as the town's pen draws it: a hull just bigger than the head, seen from inside
  const hull = new THREE.Mesh(headHull, heroMats.hull); hull.position.set(0, .975, -.005); hull.scale.set(.172, .172, .172); hero.parts.body.add(hull);
  if (ch.name) { const t = nameTag(ch.name), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t.tex, depthTest: false, transparent: true })); s.scale.set(.2 * t.aspect, .2, 1); s.position.y = 1.45; s.renderOrder = 5; hero.g.add(s); hero.tag = s; }
}

/* ---------------------------------------------------------------- moving between spaces */
let busy = false;
function enter(id, at) {
  const sp = P.space(S, id); if (!sp) return;
  space = sp; grid = P.grid(space); closeCard(true); build();
  if (!hero.parts) dressHero();
  let p = at;
  if (!p) { const ref = (space.doors || []).find((dr) => P.linkOf(S, space.id + ':' + dr.id)) || (space.doors || [])[0]; const s = ref ? P.doorSpot(space, ref) : { x: 0, z: 0, nx: 0, nz: 1 }; p = { x: s.x, z: s.z, yaw: Math.atan2(s.nx, s.nz) }; }
  const q = P.freeAt(grid, p) ? p : P.nearest(grid, p) || { x: 0, z: 0 };
  hero.x = q.x; hero.z = q.z; hero.y = P.heightAt(grid, q); hero.yaw = p.yaw != null ? p.yaw : hero.yaw; hero.way = []; hero.then = null; hero.walked = false; hero.rest = 0; near = null; $('prompt').hidden = true;
  cam.yaw = cam.yawT = hero.yaw; cam.pitchT = space.outdoor ? .5 : .66; cam.distT = space.outdoor ? 9 : Math.min(7.5, Math.max(4.5, Math.max(space.w, space.d) * .45));
  if (space.height > 7) cam.pitchT = .42;
  snapCamera(); dirty = 2;
  if (window.__interior) window.__interior.space = space.id; statsTimer = 0;   // read at once, not a frame later
}
function through(dr) {
  if (busy) return;
  if (dr.blocked) { toast(dr.stairs ? T('stairsUp') : T('closed')); return; }
  if (dr.exit) { leave(); return; }
  const o = P.linkOf(S, space.id + ':' + dr.id), t = o && P.door(S, o); if (!t) return;
  busy = true; const sh = $('shade');
  const go = () => { const s = P.doorSpot(t.space, t.door); enter(t.space.id, { x: s.x, z: s.z, yaw: Math.atan2(s.nx, s.nz) }); sh.classList.add('off'); busy = false; };
  if (calm) go(); else { sh.classList.remove('off'); setTimeout(go, 260); }
}

/* ---------------------------------------------------------------- the card of a point of interest */
function openCard(p) {
  cardPoi = p; const c = $('card'); $('card-t').textContent = say(p.title); $('card-p').textContent = say(p.text);
  const sn = S.sourceNames || {}; $('card-src').textContent = T('sources') + ': ' + (p.src || []).map((id) => (sn[id] ? say(sn[id]) : id)).join(' · ');
  const sp = P.space(S, p.space), rp = $('card-rep'); rp.hidden = !(sp && sp.representative); rp.textContent = rp.hidden ? '' : T('representative');
  const sk = $('card-skills'); sk.textContent = '';
  for (const id of p.skills || []) {
    const name = say((S.skillNames || {})[id]) || id;
    if (host) { const b = document.createElement('button'); b.type = 'button'; b.className = 'skill'; b.textContent = T('trySkill') + name; b.onclick = () => send('skill', { skill: id }); sk.appendChild(b); }
    else { const s = document.createElement('span'); s.className = 'skill off'; s.textContent = T('skillHere') + name; sk.appendChild(s); }
  }
  c.hidden = false; $('card-x').focus({ preventScroll: true });
  const first = !visited.has(p.id); visited.add(p.id); paintMarkers(); found();
  send('poi', { poi: p.id, title: say(p.title), first });
  const st = P.standOf(grid, p) || { x: hero.x, z: hero.z };
  hero.yaw = Math.atan2(p.x - st.x, p.z - st.z);
  focus = { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(p.x - st.x, p.z - st.z), dist: clamp(Math.hypot(p.x - st.x, p.z - st.z) + 2.4, 3, 7) };
  if (Math.hypot(p.x - st.x, p.z - st.z) < .05) focus.yaw = hero.yaw;
  dirty = 2;
}
function closeCard(quiet) {
  if (!cardPoi) return; cardPoi = null; focus = null; $('card').hidden = true; cam.yawT = cam.yaw; dirty = 2; if (!quiet) $('c').focus({ preventScroll: true });
}
$('card-x').onclick = () => closeCard();

/* ---------------------------------------------------------------- hands: keys, pointer, stick, prompt */
const keys = new Set(), stick = { id: null, x: 0, y: 0, ox: 0, oy: 0, r: 52 };
let drag = null, pinch = null, lastHand = 0;
const pointers = new Map();
function hands() {
  const cv = $('c');
  addEventListener('keydown', (e) => {
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { e.preventDefault(); if (cardPoi) closeCard(); else leave(); return; }
    if ((k === 'e' || k === 'enter') && !(e.target && e.target.tagName === 'BUTTON' && k === 'enter')) { e.preventDefault(); if (cardPoi) closeCard(); else act(); return; }
    if (k === 'h') { recenter(); return; }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { if (k.startsWith('arrow')) e.preventDefault(); keys.add(k); hero.way = []; hero.then = null; if (cardPoi && k !== 'shift') closeCard(true); dirty = 1; }
  });
  addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); });
  addEventListener('blur', () => { keys.clear(); });
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() });
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: cam.distT }; drag = null; }
    else if (pointers.size === 1) drag = { moved: false };
  });
  cv.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pinch && pointers.size >= 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); cam.distT = clamp(pinch.dist * pinch.d / Math.max(20, d), DIST[0], DIST[1]); lastHand = performance.now(); dirty = 1; return; }
    if (drag && (drag.moved || Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 7)) { drag.moved = true; cam.yawT -= dx * .0065; cam.pitchT = clamp(cam.pitchT + dy * .005, PITCH[0], PITCH[1]); if (cardPoi) closeCard(true); lastHand = performance.now(); dirty = 1; }
  });
  const up = (e) => {
    const p = pointers.get(e.pointerId); if (!p) return; pointers.delete(e.pointerId);
    if (drag && !drag.moved && !pinch && performance.now() - p.t < 600) tap(e.clientX, e.clientY);
    if (!pointers.size) { drag = null; pinch = null; }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); drag = null; pinch = null; });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); cam.distT = clamp(cam.distT * Math.exp(e.deltaY * .0012), DIST[0], DIST[1]); lastHand = performance.now(); dirty = 1; }, { passive: false });
  cv.tabIndex = 0;
  // the stick: its own pointer, bottom left
  const st = $('stick'), knob = $('knob'); st.hidden = !coarse;
  addEventListener('touchstart', () => { st.hidden = false; }, { once: true, passive: true });
  st.addEventListener('pointerdown', (e) => { e.preventDefault(); st.setPointerCapture(e.pointerId); const r = st.getBoundingClientRect(); stick.id = e.pointerId; stick.ox = r.left + r.width / 2; stick.oy = r.top + r.height / 2; stick.r = r.width * .42; moveStick(e); hero.way = []; hero.then = null; if (cardPoi) closeCard(true); });
  const moveStick = (e) => { if (e.pointerId !== stick.id) return; let x = e.clientX - stick.ox, y = e.clientY - stick.oy; const l = Math.hypot(x, y); if (l > stick.r) { x *= stick.r / l; y *= stick.r / l; } stick.x = x / stick.r; stick.y = y / stick.r; knob.style.transform = `translate(${x}px, ${y}px)`; dirty = 1; };
  st.addEventListener('pointermove', moveStick);
  const endStick = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
  st.addEventListener('pointerup', endStick); st.addEventListener('pointercancel', endStick);
  $('prompt').addEventListener('click', () => act());
  $('recenter').addEventListener('click', () => recenter());
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function recenter() { cam.yawT = hero.yaw; cam.pitchT = space.outdoor ? .5 : (space.height > 7 ? .42 : .66); cam.distT = space.outdoor ? 9 : 6.5; dirty = 1; }

const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
function tap(x, y) {
  const r = $('c').getBoundingClientRect(); v2.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); ray.setFromCamera(v2, camera);
  if (markers.count) { const h = ray.intersectObject(markers, false)[0]; if (h && h.instanceId != null) { const o = poisHere[h.instanceId]; if (o) return walkTo(o.stand || o.p, () => openCard(o.p)); } }
  if (cardPoi) closeCard(true);
  // a door in a wall that is cut away (between the eye and the hero) cannot be tapped: the ray would meet it first
  const shown = (wl) => !wl || walls.some((g) => g.userData.wall === wl && g.visible);
  const hd = ray.intersectObjects(doorPicks, false).find((h) => shown(h.object.userData.wall));
  // the floor, then the raised ground under the point
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p = new THREE.Vector3();
  let hitFloor = ray.ray.intersectPlane(plane, p) ? p.clone() : null;
  if (hitFloor) { const hh = P.heightAt(grid, hitFloor); if (hh > 0 && P.freeAt(grid, hitFloor)) { plane.constant = -hh; if (ray.ray.intersectPlane(plane, p)) hitFloor = p.clone(); } }
  if (hd && (!hitFloor || hd.distance < ray.ray.origin.distanceTo(hitFloor) + .5)) { const dr = hd.object.userData.door, s = P.doorSpot(space, dr); return walkTo(s, () => through(dr)); }
  if (hitFloor && Math.abs(hitFloor.x) < space.w / 2 && Math.abs(hitFloor.z) < space.d / 2) { walkTo({ x: hitFloor.x, z: hitFloor.z }, null); ring.position.set(hitFloor.x, P.heightAt(grid, hitFloor) + .03, hitFloor.z); ring.visible = true; }
}
function walkTo(to, then) {
  const way = P.path(grid, { x: hero.x, z: hero.z }, to); hero.then = then || null;
  if (!way.length) { hero.way = []; if (then) { const end = { x: hero.x, z: hero.z }; if (Math.hypot(end.x - to.x, end.z - to.z) < 1.2) then(); } return; }
  hero.way = way.slice(1); if (!hero.way.length) { const f = hero.then; hero.then = null; if (f) f(); }
  dirty = 1;
}
let near = null;
function act() { if (cardPoi) return closeCard(); if (!near) return; if (near.poi) openCard(near.poi); else through(near.door); }
function nearest() {
  let best = null, bd = 1e9;
  for (const o of poisHere) { const s = o.stand || o.p, d = Math.min(Math.hypot(hero.x - s.x, hero.z - s.z) * 1.2, Math.hypot(hero.x - o.p.x, hero.z - o.p.z)); if (d < 1.7 && d < bd) { bd = d; best = { poi: o.p, at: s }; } }
  for (const dr of space.doors || []) { const s = P.doorSpot(space, dr), d = Math.hypot(hero.x - s.x, hero.z - s.z); if (d < 1.1 && d < bd) { bd = d; best = { door: dr, at: s }; } }
  return best;
}
function showPrompt() {
  const n = cardPoi ? null : nearest(), b = $('prompt');
  if ((n && near && (n.poi || n.door) === (near.poi || near.door)) || (!n && !near)) return;
  near = n; if (!n) { b.hidden = true; return; }
  const k = coarse ? '' : 'E · ';
  b.textContent = n.poi ? k + T('look') + '「' + say(n.poi.title) + '」' : n.door.exit ? k + T('leave') : n.door.blocked ? k + (doorLabel(n.door) || T('closed')) : k + T('enter') + ' ' + doorLabel(n.door);
  b.hidden = false;
}

/* ---------------------------------------------------------------- each frame */
let last = performance.now(), loopShown = false;
const tmp = new THREE.Vector3();
function loop(now) {
  if (stopped) return; requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  let active = step(dt);
  active = camStep(dt) || active;
  active = fadeStep(dt) || active;
  active = reactStep(dt) || active;
  if (!active && !dirty) return;
  dirty = Math.max(0, dirty - 1);
  R.render(scene3, camera);
  stats();
  if (!loopShown) { loopShown = true; document.body.classList.add('ready'); }
}
function input() {
  let ix = 0, iz = 0;
  if (keys.has('w') || keys.has('arrowup')) iz += 1; if (keys.has('s') || keys.has('arrowdown')) iz -= 1;
  if (keys.has('d') || keys.has('arrowright')) ix += 1; if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
  let run = keys.has('shift');
  if (stick.id != null) { const l = Math.hypot(stick.x, stick.y); if (l > .12) { ix = stick.x; iz = -stick.y; run = l > .92; } }
  return { ix, iz, run };
}
function step(dt) {
  if (!grid || busy) return false;
  const { ix, iz, run } = input(); let moving = false, mx = 0, mz = 0;
  const speed = run ? 3.3 : 1.6;
  if (ix || iz) {
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), rx = -Math.cos(cam.yaw), rz = Math.sin(cam.yaw), l = Math.max(1, Math.hypot(ix, iz));
    mx = (fx * iz + rx * ix) / l * speed * dt; mz = (fz * iz + rz * ix) / l * speed * dt; moving = true; ring.visible = false;
    if (iz > .3 && performance.now() - lastHand > 1500) cam.yawT += angle(Math.atan2(mx, mz) - cam.yawT) * Math.min(1, dt * 1.2);
  } else if (hero.way.length) {
    const w = hero.way[0], dx = w.x - hero.x, dz = w.z - hero.z, d = Math.hypot(dx, dz); moving = true;
    let left = d; for (let i = 1; i < hero.way.length; i++) left += Math.hypot(hero.way[i].x - hero.way[i - 1].x, hero.way[i].z - hero.way[i - 1].z);
    hero.far = left > 4.5; const st = (hero.far ? 3.1 : 1.8) * dt;   // a long way is run, the last metres walked
    if (d <= st) { mx = dx; mz = dz; hero.way.shift(); } else { mx = dx / d * st; mz = dz / d * st; }
    if (performance.now() - lastHand > 1500 && !focus) cam.yawT += angle(Math.atan2(dx, dz) - cam.yawT) * Math.min(1, dt * .9);
  }
  if (moving) {
    const n = Math.max(1, Math.ceil(Math.hypot(mx, mz) / (P.G * .4))); let p = { x: hero.x, z: hero.z };
    for (let i = 0; i < n; i++) p = P.slide(grid, p, mx / n, mz / n);
    const gone = Math.hypot(p.x - hero.x, p.z - hero.z);
    if (gone > 1e-4) hero.yaw += angle(Math.atan2(p.x - hero.x, p.z - hero.z) - hero.yaw) * Math.min(1, dt * 12);
    else if (hero.way.length) { const end = hero.way[hero.way.length - 1]; hero.way = []; walkTo(end, hero.then); }
    hero.x = p.x; hero.z = p.z;
    if (!hero.way.length && hero.then && !(ix || iz)) { const f = hero.then; hero.then = null; ring.visible = false; f(); }
    else if (!hero.way.length && !(ix || iz)) ring.visible = false;
  }
  const gy = P.heightAt(grid, hero); hero.y += (gy - hero.y) * (calm ? 1 : Math.min(1, dt * 14));
  hero.moving = moving; hero.t += dt * (moving ? (run || (hero.far && hero.way.length) ? 15 : 10) : 2);
  if (moving) { hero.walked = true; hero.rest = 0; } else hero.rest = (hero.rest || 0) + dt;
  pose(moving);
  showPrompt();
  // a spark not seen yet opens its card by itself once the hero stops beside it
  if (!moving && hero.walked && !cardPoi && near && near.poi && !visited.has(near.poi.id) && hero.rest > .35 && Math.hypot(hero.x - near.at.x, hero.z - near.at.z) < .9) openCard(near.poi);
  return moving || Math.abs(gy - hero.y) > .002;
}
function pose(moving) {
  hero.g.position.set(hero.x, hero.y, hero.z); hero.g.rotation.y = hero.yaw;
  const q = hero.parts; if (!q) return;
  const sw = moving && !calm ? Math.sin(hero.t) * .6 : 0;
  q.legL.rotation.x = sw; q.legR.rotation.x = -sw; q.armL.rotation.x = -sw * .8; q.armR.rotation.x = sw * .8;
  hero.pose.position.y = moving && !calm ? Math.abs(Math.cos(hero.t)) * .025 : 0;
}
function angle(a) { return ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; }
function camTargets() {
  if (focus) {   // over the shoulder, a little to the side, and lower on a tall screen so the thing sits above the card
    const tall = innerHeight > innerWidth * 1.1; cam.aimT.set(focus.x, focus.y - (tall ? .55 : 0), focus.z);
    return { yaw: focus.yaw + .5, pitch: .34, dist: focus.dist };
  }
  cam.aimT.set(hero.x, hero.y + .8, hero.z); return { yaw: cam.yawT, pitch: cam.pitchT, dist: cam.distT };
}
function snapCamera() { const t = camTargets(); cam.yaw = t.yaw; cam.pitch = t.pitch; cam.dist = t.dist; cam.aim.copy(cam.aimT); placeCamera(); }
function camStep(dt) {
  const t = camTargets(), k = calm ? 1 : 1 - Math.exp(-dt * 7);
  const dy = angle(t.yaw - cam.yaw), dp = t.pitch - cam.pitch, dd = t.dist - cam.dist, da = cam.aim.distanceTo(cam.aimT);
  const moving = Math.abs(dy) > 1e-3 || Math.abs(dp) > 1e-3 || Math.abs(dd) > 1e-3 || da > 1e-3;
  cam.yaw += dy * k; cam.pitch += dp * k; cam.dist += dd * k; cam.aim.lerp(cam.aimT, calm ? 1 : 1 - Math.exp(-dt * 10));
  if (!focus) cam.yawT = cam.yaw + angle(cam.yawT - cam.yaw);
  placeCamera();
  return moving;
}
function placeCamera() {
  // the eye behind the hero, pulled in front of anything tall in between (a gate, a tree, a book stack)
  const at = (dist) => { const c = Math.cos(cam.pitch) * dist; eye.set(cam.aim.x - Math.sin(cam.yaw) * c, cam.aim.y + Math.sin(cam.pitch) * dist, cam.aim.z - Math.cos(cam.yaw) * c); };
  at(cam.dist);
  if (occ.length) { const t = P.firstHit(occ, cam.aim, eye); if (t < 1) at(Math.max(1, t * cam.dist - .3)); }
  camera.position.copy(eye); camera.lookAt(cam.aim);
  // the walls between the eye and the room are cut away; the ceiling's beams show only from under them
  for (const w of walls) { const on = tmp.copy(eye).sub(w.userData.p).dot(w.userData.n) > -.05; if (w.visible !== on) { w.visible = on; dirty = Math.max(dirty, 1); } }
  const under = space && eye.y < (space.height || 0) - .05; for (const g of ceilingGroups) if (g.parent) g.visible = under;
}
function fadeStep(dt) {
  if (!buildings.length) return false;
  let busyFade = false; const ax = hero.x, az = hero.z, ex = eye.x, ez = eye.z;
  for (const bd of buildings) {
    const hit = segHitsBox(ax, az, ex, ez, bd.box) && eye.y < bd.box.h + 6 ? .22 : 1;
    if (Math.abs(bd.fade - hit) > .005) { bd.fade += (hit - bd.fade) * (calm ? 1 : Math.min(1, dt * 6)); busyFade = true; } else bd.fade = hit;
    const tr = bd.fade < .999; for (const m of bd.mats) { if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = bd.fade; m.depthWrite = !tr; }
  }
  return busyFade;
}
function segHitsBox(ax, az, bx, bz, o) {   // does the ground line from a to b cross the turned box?
  const loc = (x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * o.c - dz * o.s, dx * o.s + dz * o.c]; };
  const [x0, z0] = loc(ax, az), [x1, z1] = loc(bx, bz); let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
  for (const [p, q] of [[-dx, x0 + o.hw], [dx, o.hw - x0], [-dz, z0 + o.hd], [dz, o.hd - z0]]) { if (Math.abs(p) < 1e-9) { if (q < 0) return false; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); if (t0 > t1) return false; } }
  return t1 > .02;
}
let statsTimer = 0;
function stats() {
  const i = R.info.render; window.__interior = { school: schoolId, space: space && space.id, calls: i.calls, triangles: i.triangles, lang, hero: { x: +hero.x.toFixed(2), z: +hero.z.toFixed(2) }, poi: cardPoi && cardPoi.id, atlasFull: atlas.full };
  if (qs.get('debug') && performance.now() - statsTimer > 300) { statsTimer = performance.now(); const d = $('debug'); d.hidden = false; d.textContent = `${space.id} · calls ${i.calls} · tris ${i.triangles} · ${R.getPixelRatio()}x`; }
}
/* ---------------------------------------------------------------- go (last, so every binding above exists) */
(async () => {
  const file = P.sceneFile(schoolId);   // 'demo' is the engine's own test scene, never a school
  if (file && !SCENES[schoolId]) await loadScript(file);
  const scene = SCENES[schoolId];
  if (!scene || scene.id !== schoolId) { message(T('missing')); send('ready', { error: 'missing' }); return; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !coarse || (devicePixelRatio || 1) < 2, powerPreference: 'high-performance' }); } catch (e) { message(T('noGL')); send('ready', { error: 'webgl' }); return; }
  start(scene, renderer);
})();
export { INK };
