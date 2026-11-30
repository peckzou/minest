/* Magic Type Workshop — the display bay and the gallery door (the three.js and HUD side of type3d/gallery.js).
   installGallery(ctx) is called once by workshop.html with the workshop's own parts (scene, materials, the job
   helpers, the store); it adds to the room, right of the finished-goods shelf:
     · a door in the back wall with a roller shutter and a sign — the gallery is behind it
     · the bay in front of the door, where one display structure stands at a time
   and what happens there, each as a thing you watch:
     MOUNT      the shutter rolls up, an empty display is wheeled in; the boxes of a list leave the shelf one by one,
                open in front of their slot, the word stands up in it, the box folds away
     ROLL OUT   the shutter rolls up, the loaded display is wheeled through into the light, the shutter comes down
     BRING BACK the same, the other way          BACK TO SHELF  each word is boxed again and flies home to a free slot
     ENTER      the typist walks to the door, it opens, and the gallery itself opens: the Visual Studio
                (display-v2-plus/), given what was rolled out — the displays, and each word in the carrier and
                material its craft stands for (gallery.js CRAFT_LOOK)
   What is where is always read from the items (gallery.js): sync() builds the bay from the data, the jobs only animate. */
import { DISPLAY_KINDS, kindOf, slotPose, ORBIT, galleryDisplays, bayDisplay, mountPlan, applyMount, applyShip, newDisplayId, studioScenes } from './gallery.js';

export function installGallery(ctx) {
  const { THREE, scene, M, glassMat, std, canvasTex, mesh, B, C, V, sm, lerp, reduce, DB, byId, listById, inFlight, shelfBoxes, startTraveller, glide, tween, wait,
    persist, notice, allocSlot, crateHome, Crate, packDims, listTitleOf, modeOf, wordUnits, PLANK_H, hero, h, btn, $ } = ctx;
  /* K: the displays are built a third larger than gallery.js's unit sizes — the words on them read from across the room */
  const K = 1.35, DOOR = { x: 7.45, w: 1.92, h: 2.32, z: -1.35 }, BAY = V(DOOR.x, 0, -0.2), OUT = V(DOOR.x, 0, -2.9), STAND = { x: 5.85, z: 0.45 };
  const cyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.1, 1.5) }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0) });
  const state = { open: 0, openTo: 0, turn: 0, group: null, type: null, displayId: null, moving: false, mounted: new Map(), panel: { listId: undefined } };

  /* ---- the door ---- */
  const door = new THREE.Group(); door.position.set(DOOR.x, 0, DOOR.z); scene.add(door); door.userData.galleryCam = true;
  for (const sx of [-1, 1]) mesh(B(0.1, DOOR.h + 0.1, 0.08), M.walnut, door, sx * (DOOR.w / 2 + 0.05), (DOOR.h + 0.1) / 2, 0.04);
  mesh(B(DOOR.w + 0.2, 0.12, 0.09), M.walnut, door, 0, DOOR.h + 0.11, 0.045);
  const light = mesh(new THREE.PlaneGeometry(DOOR.w, DOOR.h), glow, door, 0, DOOR.h / 2, 0.006);                   // the gallery's light, seen when the shutter is up
  const slats = canvasTex(64, 256, (x, w, hh) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#5b4a38' : '#6d5a45'; x.fillRect(0, i * 16, w, 16); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, i * 16, w, 2); x.fillStyle = 'rgba(255,230,190,.12)'; x.fillRect(0, i * 16 + 2, w, 2); } });
  const shutter = mesh(B(DOOR.w, DOOR.h, 0.03).translate(0, -DOOR.h / 2, 0), std({ map: slats, roughness: 0.55, metalness: 0.35 }), door, 0, DOOR.h, 0.03);
  mesh(B(DOOR.w + 0.06, 0.1, 0.1), M.iron, door, 0, DOOR.h + 0.02, 0.06);                                          // the roller housing
  const handle = mesh(B(0.3, 0.03, 0.03), M.brass, shutter, 0, -DOOR.h + 0.16, 0.03);
  for (const m of [light, shutter, handle]) m.userData.gallery = true;
  const doorLamp = new THREE.PointLight(0xffe2b8, 0, 5, 2); doorLamp.position.set(DOOR.x, 1.5, DOOR.z + 0.5); scene.add(doorLamp);
  for (const sx of [-1, 1]) mesh(B(0.03, 0.006, 1.6), M.steel, scene, DOOR.x + sx * 0.54, 0.003, (DOOR.z + BAY.z) / 2 - 0.1);   // the floor rails the displays roll on
  const signC = document.createElement('canvas'); signC.width = 512; signC.height = 96;
  const signTex = new THREE.CanvasTexture(signC); signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = mesh(new THREE.PlaneGeometry(1.5, 0.281), std({ map: signTex, roughness: 0.4, metalness: 0.6 }), door, 0, DOOR.h + 0.38, 0.03); sign.userData.gallery = true;
  let signKey = '';
  function drawSign() {
    const out = galleryDisplays(DB.items).filter(d => d.shipped), n = out.reduce((s, d) => s + d.items.length, 0), key = out.length + ':' + n;
    if (key === signKey) return; signKey = key;
    const x = signC.getContext('2d'), w = 512, hh = 96;
    x.fillStyle = '#9b7231'; x.fillRect(0, 0, w, hh); x.strokeStyle = '#5b3d12'; x.lineWidth = 5; x.strokeRect(4, 4, w - 8, hh - 8);
    x.fillStyle = '#2d1c08'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 40px ui-monospace, Menlo, monospace'; x.fillText('G A L L E R Y', w / 2, 36);
    x.font = '600 19px ui-monospace, Menlo, monospace'; x.fillText(out.length ? `${out.length} DISPLAY${out.length > 1 ? 'S' : ''} · ${n} WORD${n > 1 ? 'S' : ''} ON SHOW` : 'NOTHING ON SHOW YET', w / 2, 74);
    signTex.needsUpdate = true;
  }

  /* ---- the three display structures, each on casters ---- */
  function casters(g, w, d) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mesh(C(0.035, 0.03, 12).rotateZ(Math.PI / 2), M.iron, g, sx * (w / 2 - 0.06), 0.035, sz * (d / 2 - 0.05)); mesh(B(0.03, 0.05, 0.03), M.steel, g, sx * (w / 2 - 0.06), 0.085, sz * (d / 2 - 0.05)); } }
  function buildDisplay(type) {
    const g = new THREE.Group(); g.userData.rings = [];
    if (type === 'holo') {
      mesh(B(1.3, 0.05, 0.34), M.iron, g, 0, 0.125, 0); casters(g, 1.3, 0.34);
      for (const sx of [-1, 1]) mesh(B(0.04, 1.36, 0.04), M.steel, g, sx * 0.63, 0.83, -0.02);
      mesh(B(1.3, 0.04, 0.05), M.steel, g, 0, 1.5, -0.02);
      mesh(new THREE.PlaneGeometry(1.22, 1.3), glassMat, g, 0, 0.84, -0.02);
      for (const y of [1.16, 0.8, 0.44]) { mesh(B(1.2, 0.01, 0.12), cyan, g, 0, y - 0.006, 0.05); }
      for (let i = 0; i <= 4; i++) mesh(B(0.004, 1.26, 0.004), cyan, g, (i - 2) * 0.285 - 0.0, 0.84, -0.018);
    } else if (type === 'shelf') {
      mesh(B(1.3, 0.06, 0.34), M.walnut, g, 0, 0.13, 0); casters(g, 1.3, 0.34);
      for (const sx of [-1, 1]) mesh(B(0.04, 1.3, 0.3), M.walnut, g, sx * 0.63, 0.78, 0);
      for (const y of [0.94, 0.5]) mesh(B(1.22, 0.024, 0.3), M.oak, g, 0, y - 0.012, 0);
      mesh(B(1.3, 0.04, 0.32), M.walnut, g, 0, 1.45, 0);
      for (const y of [0.3, 0.74, 1.2]) mesh(B(1.22, 0.05, 0.012), M.oak, g, 0, y, -0.14);
    } else {
      mesh(C(0.34, 0.05, 32), M.iron, g, 0, 0.125, 0); casters(g, 0.62, 0.62);
      mesh(C(0.035, 1.3, 16), M.brass, g, 0, 0.8, 0); mesh(new THREE.SphereGeometry(0.06, 16, 12), M.brass, g, 0, 1.48, 0);
      for (let r = 0; r < 2; r++) {
        const ring = new THREE.Group(); ring.position.y = ORBIT.y[r]; g.add(ring); g.userData.rings.push(ring);
        mesh(new THREE.TorusGeometry(ORBIT.r, 0.011, 8, 48).rotateX(Math.PI / 2), M.brass, ring, 0, -0.012, 0);
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + r * Math.PI / 5; mesh(C(0.115, 0.012, 20), M.walnut, ring, Math.sin(a) * ORBIT.r, -0.006, Math.cos(a) * ORBIT.r);
          const arm = mesh(B(0.012, 0.012, ORBIT.r), M.brass, ring, Math.sin(a) * ORBIT.r / 2, -0.02, Math.cos(a) * ORBIT.r / 2); arm.rotation.y = a; }
      }
    }
    g.traverse(o => { o.userData.gallery = true; });
    g.scale.setScalar(K); g.userData.galleryCam = true;
    return g;
  }
  function dropDisplay() { if (!state.group) return; state.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); state.group.removeFromParent(); state.group = null; state.type = null; state.displayId = null; }
  function setDisplay(type, id, at) { if (state.group && state.type === type) { state.displayId = id; if (at) state.group.position.copy(at); return state.group; } dropDisplay(); state.group = buildDisplay(type); state.type = type; state.displayId = id; state.group.position.copy(at || BAY); scene.add(state.group); return state.group; }

  /* ---- the words standing on the display ---- */
  const scaleOf = (it, type, slot) => Math.min(0.07 * K, slotPose(type, slot).w * K / Math.max(0.4, wordUnits(it.word)));
  function stand(it) {
    const S = modeOf(it).build(it.word, it.look), s = scaleOf(it, it.loc.type, it.loc.slot);
    const m = { S, s, k: 1, slot: it.loc.slot }; state.mounted.set(it.id, m); return m;
  }
  function unstand(id) { const m = state.mounted.get(id); if (m) { m.S.dispose(); state.mounted.delete(id); } }
  function place() {
    const g = state.group; if (!g) return;
    for (const [, m] of state.mounted) { const p = slotPose(state.type, m.slot, state.turn), s = m.s * m.k; m.S.s = Math.max(0.0005, s);
      m.S.root.position.set(g.position.x + p.x * K, g.position.y + p.y * K + PLANK_H * s, g.position.z + p.z * K + 0.52 * s); m.S.root.rotation.y = 0; }    // on the orbit the ring turns, the word keeps facing the room
  }

  /** the bay as the data says it is (no animation): the display that has not been rolled out, and its words */
  function sync() {
    drawSign();
    if (state.moving) return;
    const d = bayDisplay(DB.items);
    if (!d) { for (const id of [...state.mounted.keys()]) unstand(id); dropDisplay(); return; }
    setDisplay(d.type, d.id);
    const want = new Map(d.items.filter(it => !inFlight.has(it.id)).map(it => [it.id, it]));
    for (const [id, m] of [...state.mounted]) { const it = byId(id), here = it && it.loc && it.loc.kind === 'gallery' && it.loc.display === d.id;     /* a word recalled or moved elsewhere is gone from here at once */
      if (!here || (it.loc.slot !== m.slot && !inFlight.has(id))) unstand(id); }
    for (const [id, it] of want) if (!state.mounted.has(id)) stand(it);
    place();
  }

  /* ---- jobs ---- */
  function* shutterTo(v) { state.openTo = v; let t = 0; while (Math.abs(state.open - v) > 0.01 && t < 4) t += yield; }
  function* rollIn(type, id) {
    state.moving = true; ctx.focus(door);
    yield* shutterTo(1);
    const g = setDisplay(type, id, OUT); ctx.focus(g); place();
    yield* glide(g, BAY, reduce ? 0.6 : 2.2);
    yield* shutterTo(0);
    state.moving = false; ctx.focus(null);
  }
  function* mountOne(it, delay) {
    yield* wait(delay);
    const crate = shelfBoxes.get(it.id) || null, p = slotPose(it.loc.type, it.loc.slot, state.turn), g = state.group;
    const front = V(g.position.x + p.x * K, g.position.y + p.y * K, g.position.z + p.z * K + 0.2);
    let c = crate;
    if (c) { shelfBoxes.delete(it.id); c.highlight(false); if (c.homeKey && c.homeKey.startsWith('main:')) yield* glide(c.group, V(c.group.position.x, c.group.position.y, -0.56), 0.35); }
    else { c = new Crate(it, packDims(it.word), listTitleOf(it)); c.compact(); c.group.position.set(5.2, 0.9, -0.5); }
    yield* glide(c.group, front, reduce ? 0.4 : 1.0, 0.3, 0.8);
    c.expand(); c.showLabel(1);
    yield* tween(0.2, e => c.showLabel(1 - e));
    yield* tween(0.35, e => c.setLid(1 - e));
    if (byId(it.id) === it && it.loc && it.loc.kind === 'gallery') { const m = stand(it); m.k = 0.001; yield* tween(0.5, e => { m.k = Math.max(0.001, sm(e)); }); m.k = 1; }   // the word stands up out of its box
    yield* tween(0.3, e => c.setBuild(1 - e));
    c.dispose(); inFlight.delete(it.id);
  }
  function* afterAll(ids, then) { let t = 0; while (ids.some(id => inFlight.has(id)) && t < 60) t += yield; then(); }

  function listsReady() {      // what can be mounted: boxed words on the shelf, by list
    const out = new Map();
    for (const it of DB.items) if (it.use === 'stored' && it.loc && it.loc.kind === 'shelf' && !inFlight.has(it.id)) { const k = it.listId || null; out.set(k, (out.get(k) || 0) + 1); }
    return out;
  }
  /** MOUNT: the boxed words of a list onto a display (a new one of `type` is wheeled in when the bay is empty) */
  function mount(listId = null, type = 'shelf') {
    if (state.moving) { notice('Still moving — try again in a moment'); return false; }
    let d = bayDisplay(DB.items);
    if (d && (d.listId || null) !== listId) { notice('The display in the bay holds another list — roll it out first'); return false; }
    const id = d ? d.id : newDisplayId(), kind = d ? d.type : kindOf(type).id, l = listById(listId);
    const plan = mountPlan(DB.items, { listId, type: kind, displayId: id, entryOrder: l ? l.entries.map(e => e.id) : [], busy: inFlight });
    if (!plan.mount.length) { notice(d ? 'This display is full, or nothing of this list is boxed on the shelf' : 'Nothing of this list is boxed on the shelf yet'); return false; }
    const items = plan.mount.map(m => { const it = byId(m.id); applyMount(it, id, kind, m.slot); inFlight.add(it.id); persist(it); return it; });
    walk(true);
    startTraveller((function* () {
      if (!d) yield* rollIn(kind, id); else setDisplay(kind, id);
      ctx.focus(state.group);
      items.forEach((it, i) => startTraveller(mountOne(it, i * (reduce ? 0.15 : 0.55))));
      yield* afterAll(items.map(it => it.id), () => { ctx.focus(null); walk(false); sync(); ctx.refresh(); if (plan.left) notice(`${plan.left} more did not fit — roll this display out and mount the rest on another`); });
    })());
    ctx.refresh(); return true;
  }
  /** ROLL OUT: the display in the bay goes through the door; its words are in the gallery */
  function ship(displayId) {
    const d = galleryDisplays(DB.items).find(x => x.id === displayId); if (!d || d.shipped) return false;
    if (state.moving || d.items.some(it => inFlight.has(it.id))) { notice('Still moving — try again in a moment'); return false; }
    const inBay = state.displayId === d.id && state.group;
    const done = () => { for (const it of d.items) { applyShip(it, true); persist(it); } };
    if (!inBay) { done(); sync(); ctx.refresh(); return true; }
    state.moving = true; walk(true);
    startTraveller((function* () {
      ctx.focus(state.group);
      yield* shutterTo(1);
      yield* glide(state.group, OUT, reduce ? 0.6 : 2.6);
      done(); for (const id of [...state.mounted.keys()]) unstand(id); dropDisplay();
      ctx.focus(door); yield* shutterTo(0);
      state.moving = false; ctx.focus(null); walk(false); sync(); ctx.refresh();
      notice(`Rolled out — ${d.items.length} word${d.items.length > 1 ? 's' : ''} on show in the gallery`);
    })());
    return true;
  }
  /** BRING BACK: a display in the gallery is wheeled into the bay again */
  function bringBack(displayId) {
    const d = galleryDisplays(DB.items).find(x => x.id === displayId); if (!d || !d.shipped) return false;
    if (state.moving) { notice('Still moving — try again in a moment'); return false; }
    if (bayDisplay(DB.items)) { notice('The bay is taken — roll that display out, or put its words back on the shelf'); return false; }
    for (const it of d.items) { applyShip(it, false); persist(it); }
    state.moving = true; walk(true);
    startTraveller((function* () {
      ctx.focus(door); yield* shutterTo(1);
      const g = setDisplay(d.type, d.id, OUT); for (const it of d.items) if (!state.mounted.has(it.id)) stand(it); place(); ctx.focus(g);
      yield* glide(g, BAY, reduce ? 0.6 : 2.4);
      yield* shutterTo(0);
      state.moving = false; ctx.focus(null); walk(false); sync(); ctx.refresh();
    })());
    ctx.refresh(); return true;
  }
  /** BACK TO SHELF: every word of a display is boxed again and goes home (as many as the shelf has room for) */
  function dismount(displayId) {
    const d = galleryDisplays(DB.items).find(x => x.id === displayId); if (!d) return false;
    if (state.moving || d.items.some(it => inFlight.has(it.id))) { notice('Still moving — try again in a moment'); return false; }
    const inBay = state.displayId === d.id && state.group; let full = 0; const going = [];
    for (const it of d.items) {
      const loc = allocSlot(DB.items, ctx.SHELVES, it.id); if (!loc) { full++; continue; }
      const m = state.mounted.get(it.id), from = m ? m.S.root.position.clone() : V(DOOR.x, 1.0, DOOR.z + 0.2);
      it.use = 'stored'; it.pack = 'boxed'; it.loc = loc; it.updated = Date.now(); inFlight.add(it.id); persist(it); going.push({ it, from });
    }
    if (!going.length) { notice('The shelf is full'); return false; }
    if (!inBay) state.openTo = 1;
    going.forEach(({ it, from }, i) => startTraveller((function* () {
      yield* wait(i * (reduce ? 0.1 : 0.4));
      const m = state.mounted.get(it.id); if (m) { yield* tween(0.3, e => { m.k = Math.max(0.001, 1 - sm(e)); }); unstand(it.id); }
      const c = new Crate(it, packDims(it.word), listTitleOf(it)), hm = crateHome(it); c.compact(); c.group.position.copy(from); c.group.scale.setScalar(0.001);
      yield* tween(0.25, e => c.group.scale.setScalar(Math.max(0.001, 0.8 * e)));
      if (hm) { yield* glide(c.group, V(hm.pos.x, hm.pos.y, hm.shelf ? -0.56 : hm.pos.z), reduce ? 0.4 : 1.0, 0.3, hm.scale); if (hm.shelf) yield* glide(c.group, hm.pos, 0.35); c.homeKey = hm.key; }
      inFlight.delete(it.id);
      if (hm && byId(it.id) === it && it.use === 'stored' && !shelfBoxes.has(it.id)) shelfBoxes.set(it.id, c); else c.dispose();
    })()));
    startTraveller(afterAll(going.map(x => x.it.id), () => { state.openTo = 0; sync(); ctx.refresh(); if (full) notice(`The shelf is full — ${full} word${full > 1 ? 's' : ''} stayed on the display`); }));
    ctx.refresh(); return true;
  }

  /* the typist goes over to the bay while things happen there, and back to the typewriter after (only from the typewriter) */
  let walked = false;
  function walk(to) {
    if (to) { if (!walked && (ctx.flowAway('At the display bay…') || ctx.roaming())) { walked = !ctx.roaming(); hero.goTo(STAND.x, STAND.z, -0.9, false); } }     // already up and walking about: he goes over, and stays up after
    else if (walked) { walked = false; ctx.flowBack(); }
  }

  /* ---- ENTER: the gallery itself — the Visual Studio, given what was rolled out ---- */
  let ov = null, frame = null;
  const css = document.createElement('style');
  css.textContent = '#galOv{position:fixed;inset:0;z-index:60;background:#02060d;opacity:0;transition:opacity .5s ease}#galOv.on{opacity:1}#galOv iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}' +
    '#galOv .back{all:unset;position:absolute;z-index:2;left:max(14px,env(safe-area-inset-left));top:calc(max(12px,env(safe-area-inset-top)) + 54px);cursor:pointer;padding:10px 18px;border-radius:999px;font:600 12px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:#f1e7d8;background:rgba(18,12,8,.86);border:1px solid #c98a3a;box-shadow:0 6px 20px rgba(0,0,0,.5)}' +
    '#galOv .back:focus-visible{outline:2px solid #ffb36b;outline-offset:3px}@media (prefers-reduced-motion:reduce){#galOv{transition:none}}';
  document.head.appendChild(css);
  const scenes = () => studioScenes(DB.lists, DB.items);
  function enter() {
    if (ov) return true;
    if (!scenes().length) { notice('Nothing is on show yet — mount a list on a display and roll it out'); return false; }
    walk(true); if (walked) hero.goTo(DOOR.x - 1.05, DOOR.z + 1.05, 0.5, false);
    state.openTo = 1; ctx.focus(door);
    ov = h('div', { id: 'galOv', role: 'dialog', 'aria-label': 'Gallery' });
    frame = h('iframe', { title: 'Gallery — Visual Studio', allow: 'fullscreen; gyroscope; accelerometer', src: new URL('../display-v2-plus/index.html?from=workshop', import.meta.url).href });
    const back = h('button', { class: 'back', type: 'button', onclick: leave }, '⟵ Back to the workshop');
    ov.append(frame, back); document.body.append(ov);
    setTimeout(() => { if (ov) { ov.classList.add('on'); back.focus(); } }, reduce ? 0 : 900);      // the shutter is up first
    return true;
  }
  function leave() {
    if (!ov) return; const o = ov; ov = null; frame = null;
    o.classList.remove('on'); setTimeout(() => o.remove(), reduce ? 0 : 500);
    /* the studio's frame had the keyboard: take it back now. Otherwise the window gets it back on your next click, the
       workshop re-reads its store on that (its own 'focus' handler) and redraws its panels under the click, which is lost. */
    try { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); window.focus(); } catch (e) { /* not ours to focus */ }
    state.openTo = 0; ctx.focus(null); walk(false);
  }
  addEventListener('message', e => {
    if (!frame || e.source !== frame.contentWindow) return; const m = e.data; if (!m || typeof m !== 'object') return;
    if (m.type === 'minest-v2') {       // the studio asks who holds it (v2-bridge): this workshop, with no boards of its own to add
      if (m.op === 'hello' && m.id) frame.contentWindow.postMessage({ type: 'minest-v2', re: m.id, data: { boards: [], active: null, ls: {} } }, '*');
      else if (m.op === 'close') leave();
    } else if (m.type === 'minest-ve' && m.op === 'studio-ready') frame.contentWindow.postMessage({ type: 'minest-ve', op: 'open-scenes', data: { scenes: scenes(), from: 'Type Workshop' } }, '*');
  });
  addEventListener('keydown', e => { if (ov && e.key === 'Escape') { e.stopPropagation(); leave(); } }, true);

  /* ---- the Gallery panel ---- */
  function render() {
    const p = $('pGal'); if (!p || p.hidden) return;
    const all = galleryDisplays(DB.items), bay = all.find(d => !d.shipped) || null, out = all.filter(d => d.shipped), ready = listsReady();
    const title = id => (id ? listTitleOf({ listId: id }) : 'Free typing'), words = n => `${n} word${n === 1 ? '' : 's'}`;
    p.replaceChildren(h('h3', null, h('span', null, 'Gallery'), btn('×', () => ctx.openPanel(null))));
    p.append(h('div', { class: 'sec' }, h('div', { class: 'muted' }, 'List → word → display → gallery. Words boxed on the shelf are mounted on a display here, and the display is rolled out through the door.')));
    const sec = (name, ...kids) => h('div', { class: 'sec' }, h('div', null, name), ...kids);
    if (bay) {
      const k = kindOf(bay.type), more = ready.get(bay.listId || null) || 0, room = k.cap - bay.items.length;
      p.append(sec('In the bay', h('div', { class: 'item sel' },
        h('div', { class: 'row2' }, h('span', { class: 'w' }, k.label), h('span', null, `${bay.items.length}/${k.cap}`)),
        h('div', { class: 's' }, title(bay.listId) + ' · ' + bay.items.map(it => it.word).slice(0, 6).join(' · ') + (bay.items.length > 6 ? ' …' : '')),
        h('div', { class: 'acts' }, btn('▸ Roll out to the gallery', () => ship(bay.id)), more && room ? btn(`+ Mount ${Math.min(more, room)} more`, () => mount(bay.listId || null, bay.type)) : null, btn('↩ Back to the shelf', () => dismount(bay.id))))));
    } else {
      const lists = [...ready.keys()];
      if (!lists.length) p.append(sec('Mount a list', h('div', { class: 'muted' }, DB.items.length ? 'Nothing is boxed on the shelf right now.' : 'Nothing made yet — type a list, make its words, and they are boxed onto the shelf.')));
      else {
        if (state.panel.listId === undefined || !ready.has(state.panel.listId)) state.panel.listId = lists[0];
        const sel = h('select', { 'aria-label': 'List to mount', onchange: e => { state.panel.listId = e.target.value === '' ? null : e.target.value; render(); } }, lists.map(id => h('option', { value: id || '' }, `${title(id)} · ${words(ready.get(id))} boxed`)));
        sel.value = state.panel.listId || '';
        p.append(sec('Mount a list', sel, h('div', { class: 'muted' }, 'on'), h('div', { class: 'acts' }, DISPLAY_KINDS.map(k => btn(`${k.label} · ${k.cap}`, () => mount(state.panel.listId, k.id))))));
      }
    }
    p.append(sec(`In the gallery · ${out.length}`, out.length ? out.map(d => h('div', { class: 'item' },
      h('div', { class: 'row2' }, h('span', { class: 'w' }, kindOf(d.type).label), h('span', null, words(d.items.length))),
      h('div', { class: 's' }, title(d.listId) + ' · ' + d.items.map(it => it.word).slice(0, 6).join(' · ') + (d.items.length > 6 ? ' …' : '')),
      h('div', { class: 'acts' }, btn('Bring back', () => bringBack(d.id)), btn('↩ Back to the shelf', () => dismount(d.id))))) : h('div', { class: 'muted' }, 'Nothing has been rolled out yet.'),
      h('div', { class: 'acts' }, btn('▸ Enter the gallery', enter, { disabled: !out.length, title: 'The Visual Studio, with what is on show' }))));
  }

  function update(dt, time) {
    state.open += Math.max(-dt / (reduce ? 0.2 : 0.9), Math.min(dt / (reduce ? 0.2 : 0.9), state.openTo - state.open));
    const o = sm(Math.max(0, Math.min(1, state.open)));
    shutter.scale.y = Math.max(0.03, 1 - 0.97 * o); glow.color.setRGB(0.95 * o, 0.78 * o, 0.56 * o); doorLamp.intensity = 3.2 * o;
    if (state.type === 'orbit' && state.group) { if (!reduce) state.turn += dt * 0.22; const r = state.group.userData.rings; if (r[0]) r[0].rotation.y = state.turn; if (r[1]) r[1].rotation.y = -state.turn; }
    place();
    /* with the Gallery panel open and nothing else going on, the eye rests on the bay (or the door) */
    const want = ctx.panel() === 'gal' && !ov && ctx.idle() ? (state.group || door) : null;
    if (want && !ctx.focused()) { ctx.focus(want); resting = want; }
    else if (resting && (!want || ctx.focused() !== resting)) { if (ctx.focused() === resting) ctx.focus(null); resting = null; }
  }
  let resting = null;

  drawSign();
  /** where the camera stands for the bay (k grows on a narrow screen: further back) */
  const _look = V(DOOR.x - 0.25, 1.2, -0.55), _eye = V();
  const view = k => ({ look: _look, eye: _eye.set(_look.x - 1.55 * k, _look.y + 0.75 * k, _look.z + 3.9 * k) });
  /** what a tap can land on: the door and the display — the Gallery panel opens */
  const pickables = () => { const out = [light, shutter, handle, sign]; if (state.group) state.group.traverse(o => { if (o.isMesh) out.push(o); }); return out; };
  return { sync, update, render, mount, ship, bringBack, dismount, enter, leave, pickables, view,
    get state() { const d = bayDisplay(DB.items); return { open: +state.open.toFixed(2), moving: state.moving, bay: d ? { id: d.id, type: d.type, n: d.items.length } : null, standing: state.mounted.size, shipped: galleryDisplays(DB.items).filter(x => x.shipped).length, overlay: !!ov, scenes: scenes() }; } };
}
