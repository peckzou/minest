/* Magic Type Workshop 2.0 — Stark-style fabrication gallery and armored threshold (the three.js and HUD side of type3d/gallery.js).
   installGallery(ctx) is called once by workshop.html with the workshop's own parts (scene, materials, the job
   helpers, the store); it adds to the room, right of the finished-goods shelf:
     · a door in the back wall — twin armored leaves that slide into the wall — and a sign — the gallery is behind it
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
  const { GDOOR, HALL } = ctx;
  /* the bay is left of the door, so the doorway is free to walk through; a display is wheeled over to the door (FRONT), then through it */
  const K = 1.35, DOOR = { x: GDOOR.x, w: GDOOR.w, h: GDOOR.h, z: -1.35 }, BAY = V(DOOR.x - 1.95, 0, 0.12), FRONT = V(DOOR.x, 0, 0.12), OUT = V(DOOR.x, 0, -3.0), STAND = { x: DOOR.x - 2.85, z: 1.3 };
  const cyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.1, 1.5) }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0) });
  const state = { open: 0, openTo: 0, turn: 0, group: null, type: null, displayId: null, moving: false, mounted: new Map(), panel: { listId: undefined } };

  /* ---- shared Stark-lab materials ---- */
  const T = {
    armor: std({ color: 0x1c2830, roughness: 0.26, metalness: 0.94, envMapIntensity: 1.25 }),
    plate: std({ color: 0x35454f, roughness: 0.34, metalness: 0.9, envMapIntensity: 1.1 }),
    rib: std({ color: 0x24323b, roughness: 0.3, metalness: 0.92, envMapIntensity: 1.1 }),
    dark: std({ color: 0x0a1014, roughness: 0.5, metalness: 0.8, envMapIntensity: 0.6 }),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 1.15, 1.75), transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false }),
    soft: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.8, 1.3), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    line: new THREE.LineBasicMaterial({ color: new THREE.Color(0.2, 1.3, 1.9), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x9fe4ff, transparent: true, opacity: 0.07, roughness: 0.04, metalness: 0.1, envMapIntensity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
    status: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.75, 0.1) }),
  };
  const AMBER = new THREE.Color(1.9, 0.75, 0.1), CYAN = new THREE.Color(0.2, 1.5, 2.1);
  const hazard = canvasTex(256, 32, (x, w, hh) => { x.fillStyle = '#11161a'; x.fillRect(0, 0, w, hh); x.fillStyle = '#e0a21c'; for (let i = -2; i < 12; i++) { x.beginPath(); x.moveTo(i * 32, hh); x.lineTo(i * 32 + 16, hh); x.lineTo(i * 32 + 16 + hh, 0); x.lineTo(i * 32 + hh, 0); x.fill(); } });
  const hazardMat = std({ map: hazard, roughness: 0.5, metalness: 0.5 });

  /* ---- the door: twin armored leaves that part and slide into pockets inside the wall ---- */
  const door = new THREE.Group(); door.position.set(DOOR.x, 0, DOOR.z); scene.add(door); door.userData.galleryCam = true;
  const doorParts = [];      // every mesh a tap can land on
  const dm = (...a) => { const m = mesh(...a); m.userData.gallery = true; doorParts.push(m); return m; };
  for (const sx of [-1, 1]) {
    dm(B(0.22, DOOR.h + 0.12, 0.16), T.armor, door, sx * (DOOR.w / 2 + 0.11), (DOOR.h + 0.12) / 2, 0.08);                 // jamb
    dm(B(0.035, DOOR.h - 0.3, 0.02), T.status, door, sx * (DOOR.w / 2 + 0.11), DOOR.h / 2, 0.165);                        // status strip: amber sealed, cyan open
    dm(B(0.34, 0.1, 0.24), T.plate, door, sx * (DOOR.w / 2 + 0.13), 0.05, 0.07);                                           // foot
    const gus = dm(B(0.5, 0.09, 0.16), T.plate, door, sx * (DOOR.w / 2 - 0.08), DOOR.h - 0.1, 0.09); gus.rotation.z = sx * -Math.PI / 4;   // corner gusset
    for (const y of [0.5, 1.2, 1.9]) { const p = dm(C(0.045, 0.3, 14), M.steel, door, sx * (DOOR.w / 2 + 0.3), y, 0.07); void p; dm(B(0.16, 0.07, 0.1), T.plate, door, sx * (DOOR.w / 2 + 0.25), y + 0.19, 0.07); }   // hydraulic rams
  }
  dm(B(DOOR.w + 0.7, 0.26, 0.24), T.armor, door, 0, DOOR.h + 0.19, 0.07);                                                  // header
  dm(B(DOOR.w + 0.5, 0.05, 0.02), hazardMat, door, 0, DOOR.h + 0.1, 0.195);
  for (const sx of [-1, 1]) dm(B(0.16, 0.05, 0.03), T.status, door, sx * (DOOR.w / 2 + 0.05), DOOR.h + 0.24, 0.195);
  mesh(B(DOOR.w + 0.44, 0.012, 0.42), hazardMat, door, 0, 0.007, 0.36);                                                    // threshold
  const light = new THREE.Object3D(); door.add(light);      // (the doorway is a real opening into the hall: nothing painted in it)
  const shutter = new THREE.Group(); door.add(shutter);     // the state machine still drives one door: `state.open` 0…1
  const LW = DOOR.w / 2 - 0.012, LZ = -0.085;      // the leaves run between the workshop's wall and the hall's
  function leaf(sx) {       // sx: which way its meeting edge faces (+1 = the left leaf)
    const g = new THREE.Group(); g.position.set(-sx * DOOR.w / 4, DOOR.h / 2, LZ); shutter.add(g);
    dm(B(LW, DOOR.h, 0.07), T.armor, g, 0, 0, 0);
    for (const y of [-0.74, 0, 0.74]) {
      dm(B(LW - 0.2, 0.6, 0.024), T.plate, g, -sx * 0.03, y, 0.055);
      for (const s of [-1, 1]) { const ch = dm(B(0.46, 0.035, 0.012), M.steel, g, -sx * 0.03 + s * 0.2, y, 0.07); ch.rotation.z = s * sx * 0.62; }     // chevrons pointing at the seam
      for (const bx of [-1, 1]) for (const by of [-1, 1]) dm(C(0.018, 0.016, 8).rotateX(Math.PI / 2), M.steel, g, -sx * 0.03 + bx * (LW / 2 - 0.15), y + by * 0.25, 0.07);
    }
    dm(B(0.06, DOOR.h - 0.06, 0.03), T.rib, g, sx * (LW / 2 - 0.03), 0, 0.05);                                             // the meeting stile
    dm(B(0.016, DOOR.h - 0.24, 0.012), T.glow, g, sx * (LW / 2 - 0.075), 0, 0.066);
    dm(B(0.016, DOOR.h - 0.24, 0.006), T.glow, g, sx * (LW / 2 - 0.05), 0, -0.038);                                         // …and seen from inside the hall
    dm(B(LW - 0.1, 0.1, 0.012), hazardMat, g, 0, -DOOR.h / 2 + 0.1, 0.052);
    for (const y of [-0.44, 0.38]) dm(B(0.3, 0.05, 0.03), M.steel, g, sx * (LW / 2 - 0.2), y, 0.062);                     // lock bolts
    const ring = dm(new THREE.TorusGeometry(0.19, 0.022, 10, 28, Math.PI), T.rib, g, sx * LW / 2, 1.14 - DOOR.h / 2, 0.055); ring.rotation.z = sx * Math.PI / 2;     // half of the reactor lock
    dm(new THREE.CircleGeometry(0.15, 28, sx > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), T.glow, g, sx * LW / 2, 1.14 - DOOR.h / 2, 0.07);
    return g;
  }
  const gateL = leaf(1), gateR = leaf(-1);
  const handle = new THREE.Group(); handle.position.set(0, 1.14, LZ + 0.085); shutter.add(handle);                         // the lock's hub: turns, then lets go
  dm(C(0.075, 0.03, 24).rotateX(Math.PI / 2), M.steel, handle, 0, 0, 0);
  for (let i = 0; i < 3; i++) { const sp = dm(B(0.3, 0.022, 0.014), T.rib, handle, 0, 0, 0.012); sp.rotation.z = i * Math.PI / 3; }
  const doorLamp = new THREE.PointLight(0x63ddff, 0, 7, 2); doorLamp.position.set(DOOR.x, 1.5, DOOR.z + 0.5); scene.add(doorLamp);
  for (const sx of [-1, 1]) mesh(B(0.03, 0.006, 3.4), M.steel, scene, DOOR.x + sx * 0.54, 0.003, -1.3);      // the floor rails the displays roll on run on into the hall
  const signC = document.createElement('canvas'); signC.width = 512; signC.height = 96;
  const signTex = new THREE.CanvasTexture(signC); signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = mesh(new THREE.PlaneGeometry(1.5, 0.281), std({ map: signTex, roughness: 0.4, metalness: 0.6 }), door, 0, DOOR.h + 0.38, 0.03); sign.userData.gallery = true;
  let signKey = '';
  function drawSign() {
    const out = galleryDisplays(DB.items).filter(d => d.shipped), n = out.reduce((s, d) => s + d.items.length, 0), key = out.length + ':' + n;
    if (key === signKey) return; signKey = key;
    const x = signC.getContext('2d'), w = 512, hh = 96;
    x.fillStyle = '#13232c'; x.fillRect(0, 0, w, hh); x.strokeStyle = '#42d7ff'; x.lineWidth = 5; x.strokeRect(4, 4, w - 8, hh - 8);
    x.fillStyle = '#d8f8ff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 40px ui-monospace, Menlo, monospace'; x.fillText('G A L L E R Y', w / 2, 36);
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
    const S = modeOf(it).build(it.word, it.look, it), s = scaleOf(it, it.loc.type, it.loc.slot);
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
    drawSign(); if (hall.live) hallSync();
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

  /* ---- the gallery hall: a room behind the back wall, entered by the door. Every display that was rolled out stands
     in it with its words; on the left wall hangs the register of everything made — each word, its craft, where it is.
     The words in it are live objects, so they are stood up when someone is at the door or inside, and put away after. ---- */
  const HW = HALL.x1 - HALL.x0, HD = HALL.z1 - HALL.z0, HCX = (HALL.x0 + HALL.x1) / 2, HCZ = (HALL.z0 + HALL.z1) / 2;
  const floorTex = canvasTex(256, 256, (x, w, hh) => { x.fillStyle = '#6f7d86'; x.fillRect(0, 0, w, hh); x.strokeStyle = '#1a2228'; x.lineWidth = 5; x.strokeRect(0, 0, w, hh); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1.5; x.strokeRect(5, 5, w - 10, hh - 10);
    x.fillStyle = '#39454d'; for (const [a, b] of [[16, 16], [w - 16, 16], [16, hh - 16], [w - 16, hh - 16]]) { x.beginPath(); x.arc(a, b, 4, 0, 7); x.fill(); } });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(HW / 1.175, HD / 1.15);
  const hallMat = { wall: std({ color: 0x0f181e, roughness: 0.38, metalness: 0.82, envMapIntensity: 0.8 }), floor: std({ color: 0x1b2a33, map: floorTex, roughness: 0.22, metalness: 0.88, envMapIntensity: 1.1 }), ceil: std({ color: 0x0b1319, roughness: 0.5, metalness: 0.7 }),
    lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.1, 3.0) }) };
  const live = [];        // what moves in the hall while someone is there: fn(dt, time)
  const ghost = o => { o.userData.noNav = true; return o; };      // light, not a thing: nobody walks round it
  { const pl = (w, h2, x, y, z, rx, ry, m) => { const o = mesh(new THREE.PlaneGeometry(w, h2), m, scene, x, y, z); o.rotation.set(rx, ry, 0); return o; };
    pl(HW, HD, HCX, 0.002, HCZ, -Math.PI / 2, 0, hallMat.floor); pl(HW, HD, HCX, HALL.h, HCZ, Math.PI / 2, 0, hallMat.ceil);
    pl(HW, HALL.h, HCX, HALL.h / 2, HALL.z0, 0, 0, hallMat.wall);                                                   // far wall
    pl(HD, HALL.h, HALL.x0, HALL.h / 2, HCZ, 0, Math.PI / 2, hallMat.wall); pl(HD, HALL.h, HALL.x1, HALL.h / 2, HCZ, 0, -Math.PI / 2, hallMat.wall);
    const dl = DOOR.x - DOOR.w / 2, dr = DOOR.x + DOOR.w / 2;                                                         // the door wall, seen from inside
    pl(dl - HALL.x0, HALL.h, (HALL.x0 + dl) / 2, HALL.h / 2, HALL.z1, 0, Math.PI, hallMat.wall); pl(HALL.x1 - dr, HALL.h, (dr + HALL.x1) / 2, HALL.h / 2, HALL.z1, 0, Math.PI, hallMat.wall);
    pl(DOOR.w, HALL.h - DOOR.h, DOOR.x, (HALL.h + DOOR.h) / 2, HALL.z1, 0, Math.PI, hallMat.wall);
    /* inside, the doorway is framed in armor too (the leaves' pockets are between this wall and the workshop's) */
    for (const sx of [-1, 1]) { mesh(B(0.2, DOOR.h + 0.1, 0.12), T.armor, scene, DOOR.x + sx * (DOOR.w / 2 + 0.1), (DOOR.h + 0.1) / 2, HALL.z1 - 0.06); mesh(B(0.03, DOOR.h - 0.3, 0.02), T.status, scene, DOOR.x + sx * (DOOR.w / 2 + 0.1), DOOR.h / 2, HALL.z1 - 0.13); }
    mesh(B(DOOR.w + 0.6, 0.22, 0.12), T.armor, scene, DOOR.x, DOOR.h + 0.16, HALL.z1 - 0.06);
    /* structure: portal frames — a rib up each side wall and a beam across the ceiling — with conduits between them */
    const RIBS = [HALL.z1 - 0.6, HALL.z1 - 2.85, HALL.z1 - 5.1, HALL.z1 - 7.35, HALL.z0 + 0.3], regZ = HCZ - 0.6;
    for (const z of RIBS) {
      mesh(B(HW, 0.16, 0.26), T.rib, scene, HCX, HALL.h - 0.08, z); mesh(B(HW - 0.6, 0.012, 0.03), T.glow, scene, HCX, HALL.h - 0.166, z);
      for (const sx of [-1, 1]) { if (sx < 0 && Math.abs(z - regZ) < 3.0) continue;       // the register hangs on the left wall
        const x = sx < 0 ? HALL.x0 + 0.12 : HALL.x1 - 0.12;
        mesh(B(0.24, HALL.h, 0.32), T.rib, scene, x, HALL.h / 2, z); mesh(B(0.012, HALL.h - 0.7, 0.05), T.glow, scene, x - sx * 0.125, HALL.h / 2, z);
        const br = mesh(B(0.7, 0.1, 0.2), T.plate, scene, x - sx * 0.3, HALL.h - 0.36, z); br.rotation.z = sx * Math.PI / 4; }
    }
    for (const sx of [-1, 1]) for (const [y, r] of [[3.28, 0.04], [3.14, 0.025], [0.2, 0.05]]) mesh(C(r, HD - 0.1, 10).rotateX(Math.PI / 2), y < 1 ? T.plate : M.steel, scene, sx < 0 ? HALL.x0 + 0.1 : HALL.x1 - 0.1, y, HCZ);
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const z = (RIBS[i] + RIBS[i + 1]) / 2; if (sx < 0 && Math.abs(z - regZ) < 3.0) continue;      // wall panels between the ribs
      const x = sx < 0 ? HALL.x0 + 0.03 : HALL.x1 - 0.03; mesh(B(0.05, 2.5, 1.7), T.plate, scene, x, 1.6, z); }
    for (const [x, z] of [[HALL.x0 + 2.3, HCZ + 2], [HCX, HCZ + 2], [HALL.x1 - 2.3, HCZ + 2], [HALL.x0 + 2.3, HCZ - 2.2], [HCX, HCZ - 2.2], [HALL.x1 - 2.3, HCZ - 2.2]]) mesh(B(1.5, 0.03, 0.5), hallMat.lamp, scene, x, HALL.h - 0.02, z);
    for (const [x, z] of [[HALL.x0 + 2.6, HCZ + 1], [HALL.x1 - 2.6, HCZ - 1.2]]) { const l = new THREE.PointLight(0x7ee8ff, 19, 17, 2); l.position.set(x, HALL.h - 0.5, z); scene.add(l); }
    /* the floor: light lines beside the aisle, and a pad of light at every place a display can stand */
    for (const sx of [-1, 1]) mesh(B(0.03, 0.012, HD - 1.2), T.glow, scene, DOOR.x + sx * 0.66, 0.012, HCZ);
  }
  /* the far wall: an arc reactor turning behind a wall of glass */
  { const R = new THREE.Group(); R.position.set(HCX, 1.95, HALL.z0 + 0.2); scene.add(R);
    mesh(C(1.45, 0.06, 48).rotateX(Math.PI / 2), T.dark, R, 0, 0, -0.1);
    mesh(new THREE.TorusGeometry(1.3, 0.075, 12, 64), T.rib, R); mesh(new THREE.TorusGeometry(1.0, 0.022, 8, 64), T.glow, R, 0, 0, 0.04);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, c = mesh(B(0.36, 0.2, 0.16), i % 2 ? T.plate : M.brass, R, Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0.03); c.rotation.z = a + Math.PI / 2; }
    const core = mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.25, 1.7) }), R, 0, 0, 0.02);
    mesh(new THREE.TorusGeometry(0.46, 0.035, 10, 40), T.rib, R, 0, 0, 0.04);
    const spin = [0.62, 0.8].map((r, i) => { const g = new THREE.Group(); R.add(g); for (let k = 0; k < 3; k++) { const s = mesh(new THREE.TorusGeometry(r, 0.018, 8, 20, 1.25), T.glow, g, 0, 0, 0.06); s.rotation.z = k * Math.PI * 2 / 3 + i; } return g; });
    const rl = new THREE.PointLight(0x58d8ff, 6, 9, 2); rl.position.set(HCX, 1.95, HALL.z0 + 1.0); scene.add(rl);
    live.push((dt, t) => { spin[0].rotation.z += dt * 0.5; spin[1].rotation.z -= dt * 0.32; const p = 1 + 0.12 * Math.sin(t * 2.3); core.scale.setScalar(p); rl.intensity = 6 * p; });
    const gz = HALL.z0 + 0.52, n = 4, gw = (HW - 0.9) / n;
    for (let i = 0; i < n; i++) mesh(new THREE.PlaneGeometry(gw - 0.06, 3.3), T.glass, scene, HALL.x0 + 0.45 + (i + 0.5) * gw, 1.75, gz);
    for (let i = 0; i <= n; i++) mesh(B(0.05, 3.4, 0.05), T.rib, scene, HALL.x0 + 0.45 + i * gw, 1.75, gz);
    for (const y of [0.07, 3.43]) mesh(B(HW - 0.85, 0.06, 0.07), T.rib, scene, HCX, y, gz); }
  /* overhead: a gantry runs the length of the aisle, its scanner sweeping a sheet of light over what is on show */
  { for (const sx of [-1, 1]) mesh(B(0.06, 0.06, HD - 0.5), T.rib, scene, DOOR.x + sx * 0.95, 3.81, HCZ);
    const tr = new THREE.Group(); tr.position.set(DOOR.x, 0, HCZ); scene.add(tr);
    mesh(B(2.1, 0.07, 0.3), T.plate, tr, 0, 3.79, 0); mesh(B(0.7, 0.07, 0.2), T.armor, tr, 0, 3.72, 0); mesh(B(0.6, 0.012, 0.04), T.glow, tr, 0, 3.68, 0);
    const sheet = ghost(mesh(new THREE.PlaneGeometry(7.6, 3.66), T.soft.clone(), tr, 0, 1.84, 0)); sheet.material.opacity = 0.05;
    const edge = ghost(mesh(B(7.6, 0.012, 0.012), T.glow, tr, 0, 0.02, 0));
    let ph = 0; live.push((dt) => { ph += dt * 0.11; const u = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2); tr.position.z = lerp(HALL.z1 - 1.2, HALL.z0 + 1.5, u); void edge; });
    /* four assembly arms hang from the beams over the rows, each working at the display below it */
    for (const [i, zz] of [HALL.z1 - 2.9, HALL.z1 - 5.5].entries()) for (const sx of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(DOOR.x + sx * 2.3, HALL.h - 0.16, zz + 0.45); scene.add(sh);
      mesh(C(0.16, 0.12, 18), T.plate, sh, 0, 0.02, 0); const a1 = new THREE.Group(); sh.add(a1);
      mesh(B(0.11, 0.62, 0.11), T.rib, a1, 0, -0.33, 0); mesh(C(0.085, 0.16, 14).rotateX(Math.PI / 2), M.brass, a1, 0, -0.64, 0);
      const a2 = new THREE.Group(); a2.position.y = -0.64; a1.add(a2); mesh(B(0.085, 0.5, 0.085), T.armor, a2, 0, -0.27, 0); mesh(C(0.05, 0.12, 12), T.glow, a2, 0, -0.56, 0, 0, 0, 0);
      const k = i * 2 + (sx > 0 ? 1 : 0); live.push((dt, t) => { a1.rotation.z = sx * (0.5 + 0.22 * Math.sin(t * 0.5 + k * 1.7)); a1.rotation.x = 0.18 * Math.sin(t * 0.37 + k); a2.rotation.z = -sx * (0.9 + 0.3 * Math.sin(t * 0.8 + k * 2.3)); });
    } }
  /* live holograms. Two projector plinths inside the door, and three data screens floating off the right wall, all drawn from the store */
  const holo = { screens: [], next: 0, at: 0 };
  { for (const sx of [-1, 1]) { const g = new THREE.Group(); g.position.set(DOOR.x + sx * 3.75, 0, HALL.z1 - 1.05); scene.add(g);
      mesh(C(0.34, 0.42, 28, 0.27), T.armor, g, 0, 0.21, 0); mesh(new THREE.TorusGeometry(0.27, 0.014, 8, 40).rotateX(Math.PI / 2), T.glow, g, 0, 0.43, 0);
      ghost(mesh(new THREE.ConeGeometry(0.5, 1.0, 28, 1, true).rotateX(Math.PI), T.soft, g, 0, 0.93, 0));
      const body = new THREE.Group(); body.position.y = 1.42; g.add(body);
      body.add(new THREE.LineSegments(new THREE.EdgesGeometry(sx < 0 ? new THREE.IcosahedronGeometry(0.34, 1) : new THREE.TorusKnotGeometry(0.22, 0.07, 48, 6), 1), T.line));
      const rings = [0, 1].map(i => { const r = ghost(mesh(new THREE.TorusGeometry(0.46 + i * 0.07, 0.006, 6, 48), T.glow, body)); r.rotation.x = Math.PI / 2 + (i ? 0.5 : -0.4); return r; });
      live.push((dt, t) => { body.rotation.y += dt * 0.5 * sx; body.position.y = 1.42 + 0.04 * Math.sin(t * 1.3 + sx); rings[0].rotation.z += dt * 0.9; rings[1].rotation.z -= dt * 0.6; }); }
    const SZ = [HALL.z1 - 1.72, HALL.z1 - 3.98, HALL.z1 - 6.22];
    SZ.forEach((z, i) => { const c = document.createElement('canvas'); c.width = 512; c.height = 300; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = ghost(mesh(new THREE.PlaneGeometry(1.75, 1.025), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), scene, HALL.x1 - 0.42, 1.95, z)); m.rotation.y = -Math.PI / 2;
      mesh(B(0.16, 0.06, 1.8), T.armor, scene, HALL.x1 - 0.14, 1.32, z); mesh(B(0.02, 0.012, 1.7), T.glow, scene, HALL.x1 - 0.23, 1.35, z);
      holo.screens.push({ c, tex, i }); }); }
  const onShow = () => galleryDisplays(DB.items).filter(d => d.shipped);
  function drawScreen(s, t) {
    const x = s.c.getContext('2d'), W2 = 512, H2 = 300, out = onShow(), words = out.flatMap(d => d.items);
    x.clearRect(0, 0, W2, H2); x.fillStyle = 'rgba(8,40,58,.55)'; x.fillRect(0, 0, W2, H2);
    x.strokeStyle = '#42d7ff'; x.lineWidth = 3; x.strokeRect(3, 3, W2 - 6, H2 - 6); x.fillStyle = '#42d7ff'; for (const [a, b] of [[3, 3], [W2 - 27, 3], [3, H2 - 9], [W2 - 27, H2 - 9]]) x.fillRect(a, b, 24, 6);
    x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '700 22px ui-monospace, Menlo, monospace'; x.fillStyle = '#d9f8ff';
    x.fillText(['ON SHOW', 'ARC OUTPUT', 'NOW SCANNING'][s.i], 22, 30); x.textAlign = 'right'; x.fillStyle = (t * 2 | 0) % 2 ? '#60ffd0' : '#1d6f66'; x.fillText('● LIVE', W2 - 22, 30); x.textAlign = 'left';
    if (s.i === 0) {
      x.font = '700 64px ui-monospace, Menlo, monospace'; x.fillStyle = '#d9f8ff'; x.fillText(String(out.length).padStart(2, '0'), 22, 96); x.fillText(String(words.length).padStart(2, '0'), 200, 96);
      x.font = '600 15px ui-monospace, Menlo, monospace'; x.fillStyle = '#70d9ef'; x.fillText('DISPLAYS', 22, 140); x.fillText('WORDS', 200, 140); x.fillText(`${HALL_SPOTS - Math.min(HALL_SPOTS, out.length)} BAYS FREE`, 350, 140);
      out.slice(0, 6).forEach((d, i) => { const y = 170 + i * 20, k = kindOf(d.type), w = 260 * d.items.length / k.cap; x.fillStyle = 'rgba(66,215,255,.22)'; x.fillRect(150, y - 6, 260, 12); x.fillStyle = '#42d7ff'; x.fillRect(150, y - 6, w * (0.92 + 0.08 * Math.sin(t * 3 + i)), 12);
        x.fillStyle = '#d9f8ff'; x.font = '600 13px ui-monospace, Menlo, monospace'; x.fillText(k.label.toUpperCase().slice(0, 13), 22, y); x.fillText(`${d.items.length}/${k.cap}`, 424, y); });
      if (!out.length) { x.fillStyle = '#70d9ef'; x.font = '600 16px ui-monospace, Menlo, monospace'; x.fillText('NOTHING ROLLED OUT YET', 22, 200); }
    } else if (s.i === 1) {
      x.strokeStyle = 'rgba(66,215,255,.25)'; x.lineWidth = 1; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 64, 56); x.lineTo(i * 64, 236); x.stroke(); } for (let j = 0; j < 4; j++) { x.beginPath(); x.moveTo(16, 56 + j * 60); x.lineTo(W2 - 16, 56 + j * 60); x.stroke(); }
      for (const [amp, f, col, lw] of [[40, 1, '#42d7ff', 3], [22, 2.7, '#60ffd0', 1.5]]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); for (let px = 16; px <= W2 - 16; px += 4) { const u = px / 60 * f - t * 2.2 * f, y = 146 + amp * (Math.sin(u) * 0.7 + Math.sin(u * 2.31 + 1) * 0.3); px === 16 ? x.moveTo(px, y) : x.lineTo(px, y); } x.stroke(); }
      x.font = '700 30px ui-monospace, Menlo, monospace'; x.fillStyle = '#d9f8ff'; x.fillText((3.0 + 0.04 * Math.sin(t * 1.9)).toFixed(3) + ' GJ/s', 22, 268);
      x.font = '600 15px ui-monospace, Menlo, monospace'; x.fillStyle = '#70d9ef'; x.textAlign = 'right'; x.fillText('CORE STABLE', W2 - 22, 268); x.textAlign = 'left';
    } else {
      const it = words.length ? words[(t / 2.4 | 0) % words.length] : null, f = (t / 2.4) % 1;
      if (it) { const fs = Math.min(84, 430 / Math.max(3, it.word.length) * 1.5); x.font = `700 ${fs}px ui-monospace, Menlo, monospace`; x.textAlign = 'center'; x.fillStyle = '#d9f8ff'; x.fillText(it.word.slice(0, 14), W2 / 2, 138);
        x.fillStyle = 'rgba(96,255,208,.8)'; x.fillRect(40, 80 + f * 120, W2 - 80, 2);
        x.strokeStyle = '#60ffd0'; x.lineWidth = 3; for (const [a, b, sa, sb] of [[40, 80, 1, 1], [W2 - 40, 80, -1, 1], [40, 200, 1, -1], [W2 - 40, 200, -1, -1]]) { x.beginPath(); x.moveTo(a + sa * 26, b); x.lineTo(a, b); x.lineTo(a, b + sb * 26); x.stroke(); }
        x.font = '600 16px ui-monospace, Menlo, monospace'; x.fillStyle = '#70d9ef'; x.fillText(`${(it.mode || 'neon').toUpperCase()} · ${kindOf(it.loc.type).label.toUpperCase()} · SLOT ${it.loc.slot + 1}`, W2 / 2, 240);
        x.fillText(`${Math.round(f * 100)}%  INTEGRITY OK`, W2 / 2, 266); x.textAlign = 'left';
      } else { x.font = '600 18px ui-monospace, Menlo, monospace'; x.fillStyle = '#70d9ef'; x.fillText('NO WORK IN THE HALL', 22, 150); x.fillText('ROLL A DISPLAY OUT', 22, 180); }
    }
    for (let y = (t * 40 | 0) % 6; y < H2; y += 6) { x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, y, W2, 1); }
    s.tex.needsUpdate = true;
  }
  function holoTick(dt, t) { for (const f of live) f(reduce ? 0 : dt, reduce ? 0 : t); if ((holo.at -= dt) > 0) return; holo.at = reduce ? 1.2 : 0.07; drawScreen(holo.screens[holo.next++ % 3], reduce ? Math.floor(t / 2.4) * 2.4 : t); }
  /* the register of all works, on the left wall */
  const regC = document.createElement('canvas'); regC.width = 2048; regC.height = 1024;
  const regTex = new THREE.CanvasTexture(regC); regTex.colorSpace = THREE.SRGBColorSpace; regTex.anisotropy = 8;
  const reg = mesh(new THREE.PlaneGeometry(5.6, 2.8), new THREE.MeshBasicMaterial({ map: regTex, color: new THREE.Color(0.55, 0.95, 1.25), transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false }),     /* unlit: the lamp beside it washed the writing out */ scene, HALL.x0 + 0.045, 1.75, HCZ - 0.6); reg.rotation.y = Math.PI / 2;
  mesh(B(0.05, 2.92, 5.72), T.dark, scene, HALL.x0 + 0.0, 1.75, HCZ - 0.6); for (const y of [0.26, 3.24]) mesh(B(0.08, 0.06, 5.8), T.rib, scene, HALL.x0 + 0.04, y, HCZ - 0.6);
  let regKey = '';
  function drawRegister() {
    const items = [...DB.items].sort((a, b) => (a.made || 0) - (b.made || 0)), key = items.map(it => it.id + (it.loc ? it.loc.kind + (it.loc.shipped ? 1 : 0) : '') + it.use).join('|');
    if (key === regKey) return; regKey = key;
    const x = regC.getContext('2d'), W2 = 2048, H2 = 1024;
    x.fillStyle = '#07141c'; x.fillRect(0, 0, W2, H2); x.strokeStyle = '#42d7ff'; x.lineWidth = 8; x.strokeRect(10, 10, W2 - 20, H2 - 20); x.fillStyle = '#d9f8ff'; x.textBaseline = 'middle';
    x.font = '700 62px ui-monospace, Menlo, monospace'; x.fillText('A L L   W O R K S', 70, 78);
    x.font = '500 30px ui-monospace, Menlo, monospace'; x.fillStyle = '#70d9ef';
    const shown = items.filter(it => it.loc && it.loc.kind === 'gallery' && it.loc.shipped).length;
    x.fillText(items.length ? `${items.length} made · ${shown} standing in this hall · the rest in the workshop` : 'Nothing made yet — the typewriter is through the door', 70, 138);
    x.fillStyle = '#42d7ff'; x.fillRect(70, 170, W2 - 140, 3);
    /* written across the whole board, as large as the number of works allows */
    const [cols, rows] = [[3, 6], [4, 10], [4, 20], [6, 30]].find(([c, r]) => c * r >= items.length) || [6, 30], cw = (W2 - 140) / cols, rh = 800 / rows, fs = Math.min(54, rh * 0.5);
    items.slice(0, cols * rows).forEach((it, i) => { const c = i % cols, r = Math.floor(i / cols), px = 70 + c * cw, py = 196 + (r + 0.5) * rh, k = it.loc && it.loc.kind;
      const where = k === 'gallery' ? (it.loc.shipped ? 'here' : 'display bay') : k === 'shelf' ? 'shelf ' + (it.loc.slot + 1) : k === 'room' ? 'room' : k === 'city' ? 'city' : 'bench';
      x.font = `700 ${fs}px ui-monospace, Menlo, monospace`; x.fillStyle = k === 'gallery' && it.loc.shipped ? '#60ffd0' : '#d9f8ff'; x.fillText(it.word.slice(0, 14), px, py - fs * 0.22);
      x.font = `500 ${fs * 0.5}px ui-monospace, Menlo, monospace`; x.fillStyle = '#70d9ef'; x.fillText(`${(it.mode || 'neon')} · ${where}`.toUpperCase(), px, py + fs * 0.5); });
    if (items.length > cols * rows) { x.font = '500 24px ui-monospace, Menlo, monospace'; x.fillStyle = '#70d9ef'; x.fillText(`… and ${items.length - cols * rows} more`, 70, H2 - 14); }
    regTex.needsUpdate = true;
  }
  /* the displays that were rolled out, standing in rows facing the door */
  const hall = { live: false, idle: 0, shown: new Map(), empty: new Map() }, HALL_CAP = 60;
  /* every place in the hall has its stand from the start — holo wall, shelf, orbit in turn — empty until a display is rolled out to it */
  const EMPTY_TYPES = ['holo', 'shelf', 'orbit'];
  const dropStand = g => { g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); g.removeFromParent(); };
  /* four to a row, two each side of the aisle that runs on from the door; three rows */
  const HALL_SPOTS = 12, AISLE = [-3.1, -1.5, 1.5, 3.1];
  const hallSpot = i => V(DOOR.x + AISLE[i % 4], 0, HALL.z1 - 2.9 - Math.floor(i / 4) * 2.6);
  function hallClear() { for (const [, d] of hall.shown) { for (const m of d.words) m.S.dispose(); d.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); d.g.removeFromParent(); } hall.shown.clear(); for (const [, e] of hall.empty) dropStand(e.g); hall.empty.clear(); }
  function hallSync() {
    drawRegister();
    const out = galleryDisplays(DB.items).filter(d => d.shipped).reverse().slice(-HALL_SPOTS), want = new Map(out.map((d, i) => [d.id, { d, i }]));
    for (const [id, sh] of [...hall.shown]) { const w = want.get(id); if (!w || w.d.type !== sh.type || w.d.items.map(it => it.id + ':' + it.loc.slot).join() !== sh.key) { for (const m of sh.words) m.S.dispose(); sh.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); sh.g.removeFromParent(); hall.shown.delete(id); } }
    let standing = [...hall.shown.values()].reduce((n, d) => n + d.words.length, 0);
    for (const [id, { d, i }] of want) {
      let sh = hall.shown.get(id);
      if (!sh) { const g = buildDisplay(d.type); g.userData.galleryCam = false; g.position.copy(hallSpot(i)); scene.add(g);
        sh = { g, type: d.type, key: d.items.map(it => it.id + ':' + it.loc.slot).join(), words: [], turn: 0 }; hall.shown.set(id, sh);
        for (const it of d.items) { if (standing >= HALL_CAP) break; const S = modeOf(it).build(it.word, it.look, it); sh.words.push({ S, s: scaleOf(it, d.type, it.loc.slot), slot: it.loc.slot }); standing++; } }
      sh.g.position.copy(hallSpot(i));
    }
    for (let i = 0; i < HALL_SPOTS; i++) { const taken = i < out.length, e = hall.empty.get(i);
      if (taken && e) { dropStand(e.g); hall.empty.delete(i); }
      else if (!taken && !e) { const type = EMPTY_TYPES[i % 3], g = buildDisplay(type); g.userData.galleryCam = false; g.position.copy(hallSpot(i)); scene.add(g); hall.empty.set(i, { g, type, turn: i }); } }
  }
  function hallTick(dt, hp) {
    const near = hp.z < -1.3 || state.open > 0.15;
    if (near) { hall.idle = 0; if (!hall.live) { hall.live = true; hallSync(); } } else if (hall.live && (hall.idle += dt) > 2.5) { hall.live = false; hallClear(); }
    if (!hall.live) return;
    if (!reduce) for (const [, e] of hall.empty) if (e.type === 'orbit') { e.turn += dt * 0.1; const r = e.g.userData.rings; if (r[0]) r[0].rotation.y = e.turn; if (r[1]) r[1].rotation.y = -e.turn; }
    for (const [, sh] of hall.shown) {
      if (sh.type === 'orbit') { if (!reduce) sh.turn += dt * 0.22; const r = sh.g.userData.rings; if (r[0]) r[0].rotation.y = sh.turn; if (r[1]) r[1].rotation.y = -sh.turn; }
      for (const m of sh.words) { const p = slotPose(sh.type, m.slot, sh.turn); m.S.s = m.s; m.S.root.position.set(sh.g.position.x + p.x * K, p.y * K + PLANK_H * m.s, sh.g.position.z + p.z * K + 0.52 * m.s); m.S.root.rotation.y = 0; }
    }
  }

  /* ---- jobs ---- */
  function* shutterTo(v) { state.openTo = v; let t = 0; while (Math.abs(state.open - v) > 0.01 && t < 4) t += yield; }
  function* rollIn(type, id) {
    state.moving = true; ctx.focus(door);
    yield* shutterTo(1);
    const g = setDisplay(type, id, OUT); ctx.focus(g); place();
    yield* glide(g, FRONT, reduce ? 0.5 : 2.0); yield* glide(g, BAY, reduce ? 0.4 : 1.5);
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
      yield* glide(state.group, FRONT, reduce ? 0.4 : 1.5); yield* glide(state.group, OUT, reduce ? 0.5 : 2.2);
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
      yield* glide(g, FRONT, reduce ? 0.5 : 2.0); yield* glide(g, BAY, reduce ? 0.4 : 1.5);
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
    if (to) { if (!walked && ctx.flowAway('At the display bay…')) { walked = true; hero.goTo(STAND.x, STAND.z, -0.9, false); } }     // (a typist already up and about stays where he is)     // already up and walking about: he goes over, and stays up after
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
    state.openTo = 1;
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
    state.openTo = 0;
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
      h('div', { class: 'acts' }, btn('▸ Walk into the gallery', () => { if (ctx.walkTo(DOOR.x, HALL.z1 - 2.2)) ctx.openPanel(null); }, { title: 'The hall behind the door: every display that was rolled out, and the register of all works' }),
        btn('Open in the Visual Studio', enter, { disabled: !out.length, title: 'The 3D studio and the flat views, with what is on show' }))));
  }

  function update(dt, time) {
    const hp = ctx.heroPos(), atDoor = hp.z < -1.3 || (hp.z < 1.25 && Math.abs(hp.x - DOOR.x) < 1.3), want = Math.max(state.openTo, atDoor ? 1 : 0);
    state.open += Math.max(-dt / (reduce ? 0.2 : 0.9), Math.min(dt / (reduce ? 0.2 : 0.9), want - state.open));
    hallTick(dt, hp);
    const o = sm(Math.max(0, Math.min(1, state.open)));
    /* the lock turns and lets go, then the leaves part into the wall */
    const raw = Math.max(0, Math.min(1, state.open)), un = sm(Math.min(1, raw / 0.22)), sl = sm(Math.max(0, (raw - 0.18) / 0.82)), run = sl * (DOOR.w / 2 + 0.02);
    gateL.position.x = -DOOR.w / 4 - run; gateR.position.x = DOOR.w / 4 + run; handle.rotation.z = un * Math.PI * 0.75; handle.visible = sl < 0.03; doorLamp.intensity = 2.8 * o;
    T.status.color.lerpColors(AMBER, CYAN, un);
    if (hall.live) holoTick(dt, time);
    if (state.type === 'orbit' && state.group) { if (!reduce) state.turn += dt * 0.22; const r = state.group.userData.rings; if (r[0]) r[0].rotation.y = state.turn; if (r[1]) r[1].rotation.y = -state.turn; }
    place();
    /* with the Gallery panel open and nothing else going on, the eye rests on the bay (or the door) */
    const rest = ctx.panel() === 'gal' && !ov && ctx.idle() ? (state.group || door) : null;
    if (rest && !ctx.focused()) { ctx.focus(rest); resting = rest; }
    else if (resting && (!rest || ctx.focused() !== resting)) { if (ctx.focused() === resting) ctx.focus(null); resting = null; }
  }
  let resting = null;

  drawSign();
  /** where the camera stands for the bay (k grows on a narrow screen: further back) */
  const _look = V(DOOR.x - 1.1, 1.2, -0.3), _eye = V();
  const view = k => ({ look: _look, eye: _eye.set(_look.x - 1.55 * k, _look.y + 0.75 * k, _look.z + 3.9 * k) });
  /** what a tap can land on: the door and the display — the Gallery panel opens */
  const pickables = () => { const out = [light, shutter, sign, ...(handle.visible ? doorParts : doorParts.filter(m => m.parent !== handle))]; if (state.group) state.group.traverse(o => { if (o.isMesh) out.push(o); }); return out; };
  return { sync, update, render, mount, ship, bringBack, dismount, enter, leave, pickables, view,
    get hall() { return { live: hall.live, stands: hall.shown.size + hall.empty.size, displays: hall.shown.size, standing: [...hall.shown.values()].reduce((n, d) => n + d.words.length, 0) }; },
    get state() { const d = bayDisplay(DB.items); return { open: +state.open.toFixed(2), moving: state.moving, bay: d ? { id: d.id, type: d.type, n: d.items.length } : null, standing: state.mounted.size, shipped: galleryDisplays(DB.items).filter(x => x.shipped).length, overlay: !!ov, scenes: scenes() }; } };
}
