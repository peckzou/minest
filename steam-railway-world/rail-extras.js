// Roads, the fair, the engine shed, the mine, the sawmill, the farm: the working corners of the layout.
(function () {
  'use strict';
  const T = window.THREE, R = window.SteamRail, K = window.SteamRailKit, Tr = () => window.SteamRailTrain;
  const { mat, add, box, cyl, cone, sph, beam, bake } = K;
  const live = o => { o.userData.live = true; return o; };
  const at = (g, x, z, dy = 0) => { g.position.set(x, R.height(x, z).h + dy, z); return g; };

  function roads(scene) {
    const g = new T.Group(); g.name = 'Roads'; scene.add(g);
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, map: K.speckle('#a39a88', ['#8f8676', '#b5ac98', '#7f786a'], 64) });
    R.ROADS.forEach(rd => {
      const S = rd.samples, n = S.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
      for (let i = 0; i < n; i++) {
        const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (b.z - a.z) / l * 0.6, nz = -(b.x - a.x) / l * 0.6;
        for (const [k, s] of [[0, -1], [1, 1]]) { const x = S[i].x + nx * s, z = S[i].z + nz * s; pos.set([x, R.roadY(x, z), z], i * 6 + k * 3); uv.set([k, i * 0.4], i * 4 + k * 2); }
        if (i) { const o = (i - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
      }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      const o = new T.Mesh(geo, m); o.receiveShadow = true; g.add(o);
    });
    // stone road bridge of three arches
    const b = R.ROAD_BRIDGE, len = b.x1 - b.x0 + 3, sh = new T.Shape(), stone = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, map: K.stoneTex() }); stone.map.repeat.set(0.6, 0.6);
    sh.moveTo(0, 0.25); sh.quadraticCurveTo(len / 2, 0.75, len, 0.25); sh.lineTo(len, -2.2); sh.lineTo(0, -2.2); sh.closePath();
    const span = (len - 4 * 0.8) / 3; for (let k = 0; k < 3; k++) { const x0 = 0.8 + k * (span + 0.8), h = new T.Path(); h.moveTo(x0, -3); h.lineTo(x0, -0.9); h.absellipse(x0 + span / 2, -0.9, span / 2, 0.95, Math.PI, 0, true); h.lineTo(x0 + span, -3); h.closePath(); sh.holes.push(h); }
    const wall = add(g, new T.ExtrudeGeometry(sh, { depth: 1.7, bevelEnabled: false, curveSegments: 12 }), stone, b.x0 - 1.5, b.y - 0.28, b.z - 0.85); wall.name = 'RoadBridge';
    for (const s of [-1, 1]) box(g, len, 0.3, 0.14, stone, (b.x0 + b.x1) / 2, b.y + 0.2, b.z + s * 0.8);
    return g;
  }
  function car(color) {
    const g = new T.Group(), c = mat(color, 0.35, 0.4), k = mat(0x151515, 0.6);
    box(g, 0.42, 0.2, 0.95, c, 0, 0.26, 0); box(g, 0.4, 0.22, 0.42, c, 0, 0.46, -0.1); box(g, 0.36, 0.15, 0.3, k, 0, 0.45, -0.1).scale.x = 0.43; box(g, 0.46, 0.04, 0.5, k, 0, 0.59, -0.1);
    for (const s of [-1, 1]) for (const z of [-0.3, 0.32]) { const w = cyl(g, 0.11, 0.06, k, s * 0.22, 0.11, z); w.rotation.z = Math.PI / 2; }
    for (const s of [-1, 1]) sph(g, 0.04, mat(0xfff1cf, 0.3, 0, { emissive: 0xffe2a0, emissiveIntensity: 1.5 }), s * 0.13, 0.3, 0.48);
    bake(g); return g;
  }

  function fair(town, cx, cz, ctx) {
    const g = new T.Group(); g.name = 'Fair'; at(g, cx, cz); town.add(g);
    const red = mat(0xb8322a, 0.5), white = mat(0xf2ede0, 0.6), gold = mat(0xd8b24a, 0.3, 0.9), blue = mat(0x2f5a8a, 0.5), bulbs = ctx.lamp;
    // big wheel
    const fw = new T.Group(); fw.position.set(-1.6, 0, -1.5); g.add(fw);
    for (const s of [-1, 1]) { beam(fw, [-1.3, 0, s * 0.5], [0, 3.3, s * 0.36], 0.1, white); beam(fw, [1.3, 0, s * 0.5], [0, 3.3, s * 0.36], 0.1, white); }
    const wheel = live(new T.Group()); wheel.name = 'BigWheel'; wheel.position.y = 3.3; fw.add(wheel);
    for (const s of [-1, 1]) { const rim = add(wheel, new T.TorusGeometry(2.7, 0.045, 6, 40), red); rim.position.z = s * 0.28; const r2 = add(wheel, new T.TorusGeometry(1.5, 0.03, 6, 30), white); r2.position.z = s * 0.28; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; beam(wheel, [0, 0, s * 0.28], [Math.cos(a) * 2.7, Math.sin(a) * 2.7, s * 0.28], 0.03, white); sph(wheel, 0.06, bulbs, Math.cos(a + 0.26) * 2.7, Math.sin(a + 0.26) * 2.7, s * 0.3); } }
    const hub = cyl(wheel, 0.2, 0.8, gold, 0, 0, 0); hub.rotation.x = Math.PI / 2;
    const cabins = [];
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, c = live(new T.Group()); c.position.set(Math.cos(a) * 2.7, Math.sin(a) * 2.7, 0); wheel.add(c); box(c, 0.36, 0.28, 0.42, [red, blue, gold, white][k % 4], 0, -0.3, 0); box(c, 0.4, 0.04, 0.46, white, 0, -0.06, 0); cabins.push(c); }
    // carousel
    const ca = new T.Group(); ca.position.set(2.3, 0, -0.4); g.add(ca);
    cyl(ca, 1.5, 0.14, mat(0x6b4a2e, 0.8), 0, 0.07, 0);
    const spin = live(new T.Group()); spin.name = 'Carousel'; ca.add(spin);
    cyl(spin, 0.16, 1.9, gold, 0, 1.05, 0); const top = cone(spin, 1.65, 0.75, red, 0, 2.3, 0); cyl(spin, 1.65, 0.16, white, 0, 1.9, 0); sph(spin, 0.1, gold, 0, 2.72, 0);
    const horses = [];
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, h = live(new T.Group()); h.position.set(Math.cos(a) * 1.1, 0.7, Math.sin(a) * 1.1); h.rotation.y = -a; spin.add(h); box(h, 0.12, 0.16, 0.36, k % 2 ? white : mat(0x8a5a36, 0.6), 0, 0, 0); box(h, 0.08, 0.2, 0.1, k % 2 ? white : mat(0x8a5a36, 0.6), 0, 0.14, 0.16); cyl(h, 0.015, 1.5, gold, 0, 0.4, 0); horses.push(h); sph(spin, 0.05, bulbs, Math.cos(a) * 1.6, 1.86, Math.sin(a) * 1.6); }
    // striped tents, stalls, string lights, people
    const tent = (x, z, r, c) => { cyl(g, r, 0.8, white, x, 0.4, z); cone(g, r * 1.15, r * 0.9, c, x, 0.8 + r * 0.45, z); cyl(g, 0.012, 0.5, gold, x, 1.1 + r * 0.9, z); const f = box(g, 0.2, 0.1, 0.01, c, x + 0.1, 1.28 + r * 0.9, z); };
    tent(-3.4, 2.2, 0.9, red); tent(0.3, 2.6, 1.15, blue); tent(3.4, 2.5, 0.8, red);
    for (let k = 0; k < 4; k++) { const x = -2.4 + k * 1.5; box(g, 0.9, 0.5, 0.5, [red, blue][k % 2], x, 0.25, 0.9); box(g, 1.05, 0.05, 0.7, white, x, 1.0, 0.95); for (const s of [-1, 1]) box(g, 0.03, 1, 0.03, white, x + s * 0.45, 0.5, 1.2); }
    const posts = [[-4.2, 0.3], [-1, 1.6], [1.8, 1.7], [4.3, 0.6]]; posts.forEach(p => cyl(g, 0.03, 2, white, p[0], 1, p[1]));
    for (let i = 0; i < posts.length - 1; i++) for (let k = 0; k <= 8; k++) { const t = k / 8; sph(g, 0.045, bulbs, R.lerp(posts[i][0], posts[i + 1][0], t), 2 - Math.sin(t * Math.PI) * 0.35, R.lerp(posts[i][1], posts[i + 1][1], t)); }
    for (let i = 0; i < 34; i++) ctx.person(g, ctx.r, -4 + ctx.r() * 8, 0, -0.2 + ctx.r() * 3.4);
    ctx.lights.unshift([cx, R.height(cx, cz).h + 2.5, cz]);
    bake(g);
    return (dt, time) => { wheel.rotation.z += dt * 0.22; cabins.forEach(c => { c.rotation.z = -wheel.rotation.z; }); spin.rotation.y += dt * 0.7; horses.forEach((h, k) => { h.position.y = 0.7 + Math.sin(time * 2.4 + k * 1.7) * 0.14; }); };
  }

  function shed(town, cx, cz, ctx) {
    const g = new T.Group(); g.name = 'EngineShed'; at(g, cx, cz, 0.02); town.add(g);
    const brick = mat(0x8f4532, 0.9), roof = mat(0x3a4040, 0.7), rail = mat(0xb9bcc0, 0.32, 0.9), tie = mat(0x4a3526, 0.9), conc = mat(0x8d8778, 0.95);
    const track = (parent, len, z0 = 0) => { for (const s of [-0.3, 0.3]) box(parent, 0.06, 0.08, len, rail, s, 0.12, z0 + len / 2); for (let k = 0; k < len / 0.5; k++) box(parent, 1.0, 0.06, 0.15, tie, 0, 0.05, z0 + 0.25 + k * 0.5); };
    cyl(g, 2.9, 0.1, conc, 0, 0.0, 0); add(g, new T.TorusGeometry(2.85, 0.1, 6, 40), conc, 0, 0.08, 0).rotation.x = Math.PI / 2; cyl(g, 2.7, 0.04, mat(0x4a463e, 1), 0, 0.04, 0);
    const table = live(new T.Group()); table.name = 'Turntable'; table.position.y = 0.08; g.add(table);
    box(table, 1.3, 0.16, 5.3, mat(0x2c2c2e, 0.6, 0.5), 0, 0.02, 0); track(table, 5.3, -2.65);
    for (const s of [-1, 1]) for (let k = -4; k <= 4; k++) box(table, 0.03, 0.4, 0.03, mat(0x2c2c2e), s * 0.62, 0.3, k * 0.6);
    for (const s of [-1, 1]) box(table, 0.03, 0.03, 4.8, mat(0x2c2c2e), s * 0.62, 0.5, 0);
    box(table, 0.5, 0.6, 0.5, mat(0x34503c, 0.7), 0.95, 0.4, 2.2);
    // five stalls fanned on the west side, a lead out to the main line on the east
    const stalls = 5, loco = [];
    for (let k = 0; k < stalls; k++) {
      const a = Math.PI / 2 + (k - 2) * 0.33, arm = new T.Group(); arm.rotation.y = a + Math.PI; g.add(arm); const inner = new T.Group(); inner.rotation.y = 0; arm.add(inner);
      // arm's +z points away from the centre
      track(arm, 6.6, 2.9);
      box(arm, 2.3, 2.6, 0.3, brick, 0, 1.3, 9.6); for (const s of [-1, 1]) box(arm, 0.26, 2.6, 5, brick, s * 1.25, 1.3, 7.1);
      box(arm, 2.76, 0.14, 5.4, roof, 0, 2.67, 7.1); box(arm, 2.5, 0.5, 0.2, brick, 0, 2.35, 4.7); box(arm, 1.2, 0.5, 0.04, ctx.glow, 0, 2.0, 9.42);
      cyl(arm, 0.16, 0.9, mat(0x2c2c2e, 0.6), 0, 3.1, 7.6);
      if (k === 1 || k === 3) { const l = Tr().locomotive({ body: k === 1 ? 0x6a1f1c : 0x1f3a5a, wheel: 0x2a2c2e }); l.position.set(0, 0.16, k === 1 ? 6.6 : 5.4); l.rotation.y = Math.PI; arm.add(l); live(l); loco.push(l); }
    }
    const lead = new T.Group(); lead.rotation.y = Math.PI / 2; g.add(lead); track(lead, 5.4, 2.9);
    // coaling tower, ash pit, water crane, crew
    const ct = new T.Group(); ct.position.set(3.6, 0, -4.2); g.add(ct);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(ct, 0.16, 2.6, 0.16, tie, a * 0.7, 1.3, b * 0.7);
    box(ct, 1.9, 1.5, 1.9, mat(0x5a4632, 0.9), 0, 3.3, 0); const cr = add(ct, K.cached('prism'), roof, 0, 4.05, 0); cr.scale.set(2.2, 0.7, 2.2); beam(ct, [0.9, 2.7, 0], [1.9, 1.7, 0], 0.2, mat(0x2c2c2e));
    const heap = sph(g, 1.1, mat(0x121214, 1, 0, { flatShading: true }), 5.6, 0, -4.4); heap.scale.y = 0.45;
    cyl(g, 0.07, 1.7, mat(0x2c2c2e, 0.5, 0.6), 4.2, 0.85, 1.6); beam(g, [4.2, 1.65, 1.6], [4.2, 1.65, 0.6], 0.08, mat(0x2c2c2e, 0.5, 0.6));
    for (let i = 0; i < 7; i++) { const a = ctx.r() * 6.3, d = 3.2 + ctx.r() * 1.4; ctx.person(g, ctx.r, Math.cos(a) * d + 1, 0.05, Math.sin(a) * d); }
    for (const p of [[3.4, 3.3], [3.4, -2.6], [-1, -4.6]]) ctx.lampPost(g, p[0], 0.05, p[1], null);
    ctx.lights.unshift([cx, R.height(cx, cz).h + 2.6, cz]);
    bake(g, o => { let p = o; while (p) { if (p.name === 'Locomotive') return true; p = p.parent; } return false; });
    let angle = 0, target = 0, hold = 4, k = 0;
    return dt => { hold -= dt; if (hold < 0) { k = (k + 1) % 6; target = k === 5 ? 0 : (k - 2) * 0.33; hold = 9; } angle += R.clamp(target - angle, -dt * 0.16, dt * 0.16); table.rotation.y = angle + Math.PI / 2; };
  }

  function mine(town, cx, cz, ctx) {
    const g = new T.Group(); g.name = 'Mine'; at(g, cx, cz, 0.1); town.add(g);
    const wood = mat(0x6b4a2e, 0.9), dark = mat(0x3a2c20, 0.9), iron = mat(0x2c2c2e, 0.6, 0.5), coal = mat(0x121214, 1, 0, { flatShading: true });
    cyl(g, 3.6, 0.5, mat(0x5a5248, 1), 0, -0.2, 0);
    // head frame with a turning winding wheel
    for (const a of [-1, 1]) { beam(g, [a * 0.8, 0, -0.8], [a * 0.35, 4.4, -0.2], 0.16, wood); beam(g, [a * 0.8, 0, 0.6], [a * 0.35, 4.4, -0.2], 0.16, wood); beam(g, [a * 0.35, 4.4, -0.2], [a * 0.5, 0, 2.6], 0.12, wood); }
    for (const y of [1.2, 2.4, 3.6]) { beam(g, [-0.8 + y * 0.1, y, -0.72 + y * 0.13], [0.8 - y * 0.1, y, -0.72 + y * 0.13], 0.08, wood); beam(g, [-0.8 + y * 0.1, y, 0.6 - y * 0.18], [0.8 - y * 0.1, y, 0.6 - y * 0.18], 0.08, wood); }
    const wheel = live(new T.Group()); wheel.name = 'WindingWheel'; wheel.position.set(0, 4.5, -0.2); g.add(wheel);
    const rim = add(wheel, new T.TorusGeometry(0.62, 0.05, 6, 24), iron); rim.rotation.y = Math.PI / 2; for (let k = 0; k < 4; k++) { const s = box(wheel, 0.04, 1.2, 0.04, iron, 0, 0, 0); s.rotation.x = k * Math.PI / 4; }
    box(g, 1.2, 0.5, 1.1, dark, 0, 0.25, -0.1);
    // winding house, tipple over a loading chute, tubs on a tramway, spoil heaps
    box(g, 2, 1.6, 1.6, mat(0x8f4532, 0.9), 0.2, 0.8, 3.2); const rf = add(g, K.cached('prism'), mat(0x3a4040, 0.7), 0.2, 1.6, 3.2); rf.scale.set(1.9, 0.7, 2.3); rf.rotation.y = Math.PI / 2; box(g, 0.5, 0.5, 0.04, ctx.glow, 0.2, 0.9, 2.39); cyl(g, 0.16, 1.4, mat(0x7c4a3a, 0.9), 0.9, 2.4, 3.4);
    box(g, 1.5, 1.3, 1.5, wood, -2.3, 2.0, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, 0.12, 1.4, 0.12, wood, -2.3 + a * 0.65, 0.7, b * 0.65); const chute = box(g, 0.6, 0.08, 1.5, iron, -2.3, 1.05, -1.2); chute.rotation.x = 0.5; beam(g, [-0.5, 1.6, -0.1], [-1.6, 2.5, 0], 0.3, wood, 0.1);
    for (let k = 0; k < 3; k++) { box(g, 0.4, 0.3, 0.6, iron, 1.6 + k * 0.1, 0.3, -1.2 - k * 0.8); const c = sph(g, 0.2, coal, 1.6 + k * 0.1, 0.48, -1.2 - k * 0.8); c.scale.y = 0.5; }
    for (const s of [-0.15, 0.15]) box(g, 0.03, 0.04, 3.4, iron, 1.65 + s, 0.1, -1.9);
    for (const [x, z, s] of [[2.6, 1.2, 1.2], [-1.4, -2.6, 0.9], [3, -0.6, 0.8]]) { const h = sph(g, s, coal, x, 0, z); h.scale.y = 0.5; }
    for (let i = 0; i < 6; i++) ctx.person(g, ctx.r, -1 + ctx.r() * 3.4, 0.05, -1.6 + ctx.r() * 3);
    ctx.lampPost(g, 1.6, 0.05, 1.6, ctx.lights);
    bake(g);
    return (dt, time) => { wheel.rotation.x += dt * Math.sin(time * 0.25) * 2.2; };
  }

  function sawmill(town, cx, cz, ctx) {
    const g = new T.Group(); g.name = 'Sawmill'; at(g, cx, cz, 0.1); g.rotation.y = 0.2; town.add(g);
    const wood = mat(0x7a5a3c, 0.9), plank = mat(0xd0a66a, 0.8), log = mat(0x8a6238, 0.9), iron = mat(0x2c2c2e, 0.5, 0.6);
    cyl(g, 4.2, 0.5, mat(0x7a6a4c, 1), 0, -0.2, 0);
    // open shed
    for (const a of [-1, 1]) for (let k = 0; k < 4; k++) box(g, 0.14, 1.9, 0.14, wood, -2.4 + k * 1.6, 0.95, a * 1.1);
    const rf = add(g, K.cached('prism'), mat(0x5b3a2e, 0.8), 0, 1.9, 0); rf.scale.set(2.9, 0.9, 5.6); rf.rotation.y = Math.PI / 2;
    box(g, 4.4, 0.3, 0.7, wood, 0, 0.45, 0);
    const blade = live(cyl(g, 0.5, 0.02, mat(0xc6c8cc, 0.25, 0.95), 0.3, 0.75, 0)); blade.rotation.x = Math.PI / 2; blade.name = 'SawBlade';
    const carriage = live(new T.Group()); carriage.position.set(0, 0.72, 0.28); g.add(carriage); const l = cyl(carriage, 0.17, 1.8, log, 0, 0, 0); l.rotation.z = Math.PI / 2;
    cyl(g, 0.14, 1.6, iron, -2.6, 2.3, 0.4); box(g, 0.9, 0.8, 0.7, iron, -2.6, 0.4, 0.4);
    // log pile, sawn planks, sawdust
    for (let r = 0; r < 3; r++) for (let k = 0; k < 5 - r; k++) { const p = cyl(g, 0.17, 2.4, log, 1 + (k + r * 0.5) * 0.36 - 0.7, 0.17 + r * 0.3, -2.6); p.rotation.x = Math.PI / 2; }
    for (let s = 0; s < 3; s++) for (let k = 0; k < 5; k++) box(g, 0.7, 0.07, 1.9, plank, -2.6 + s * 0.9, 0.08 + k * 0.09, 2.6);
    const dust = sph(g, 0.6, mat(0xd8b87a, 1), 1.6, 0, 1.2); dust.scale.y = 0.4;
    for (let i = 0; i < 5; i++) ctx.person(g, ctx.r, -2.5 + ctx.r() * 5, 0.05, 1.3 + ctx.r() * 0.8);
    ctx.lampPost(g, 2.9, 0.05, 1.5, ctx.lights);
    bake(g);
    return (dt, time) => { blade.rotation.y += dt * 30; carriage.position.x = Math.sin(time * 0.5) * 1.1; };
  }

  function farm(town, cx, cz, ctx) {
    const g = new T.Group(); g.name = 'Farm'; at(g, cx, cz); town.add(g);
    const white = mat(0xf2ede0, 0.8), red = mat(0x8f2a22, 0.8);
    // windmill
    const mill = new T.Group(); mill.position.set(-1, 0, -2.6); g.add(mill);
    cyl(mill, 0.95, 3.2, white, 0, 1.6, 0, 0.6); cone(mill, 0.72, 0.8, mat(0x5b3a2e, 0.8), 0, 3.6, 0); box(mill, 0.3, 0.5, 0.04, ctx.glow, 0, 1.4, 0.83);
    const sails = live(new T.Group()); sails.name = 'Windmill'; sails.position.set(0, 3.15, 0.75); mill.add(sails);
    for (let k = 0; k < 4; k++) { const s = new T.Group(); s.rotation.z = k * Math.PI / 2; sails.add(s); box(s, 0.06, 2.3, 0.05, mat(0x4a3526), 0, 1.15, 0); box(s, 0.5, 1.7, 0.02, mat(0xe8dcc4, 0.9), 0.26, 1.35, 0); }
    // barn, silo, ploughed strips
    box(g, 2.6, 1.5, 1.9, red, 2.8, 0.75, -2.4); const rf = add(g, K.cached('prism'), mat(0x3a3a3c, 0.8), 2.8, 1.5, -2.4); rf.scale.set(2.2, 1, 2.8); rf.rotation.y = Math.PI / 2; box(g, 0.8, 1, 0.04, white, 2.8, 0.5, -1.44);
    cyl(g, 0.5, 2.4, mat(0xb8b4aa, 0.6, 0.4), 4.7, 1.2, -2.6); sph(g, 0.5, mat(0xb8b4aa, 0.6, 0.4), 4.7, 2.4, -2.6);
    const crops = [0x9fb050, 0xd8b85a, 0x6f8f3a, 0x8a6a42];
    for (let f = 0; f < 4; f++) for (let k = 0; k < 9; k++) { const x = -3.6 + f * 2.3 + 0.1, z = 0.4 + k * 0.42; const y = R.height(cx + x + 1, cz + z).h - g.position.y; if (y > 0.6) continue; box(g, 2.0, 0.12, 0.2, mat(crops[f], 1), x + 1, y + 0.05, z); }
    const fm = mat(0x6b4a2e, 0.9); for (let k = 0; k <= 20; k++) { const x = -3.8 + k * 0.48, y = R.height(cx + x, cz + 4.4).h - g.position.y; box(g, 0.05, 0.4, 0.05, fm, x, y + 0.2, 4.4); if (k < 20) box(g, 0.48, 0.03, 0.03, fm, x + 0.24, y + 0.3, 4.4); }
    for (let i = 0; i < 4; i++) ctx.person(g, ctx.r, -3 + ctx.r() * 8, 0, 0.2 + ctx.r() * 3.6);
    bake(g);
    return dt => { sails.rotation.z += dt * 0.9; };
  }

  function rocks(scene, quality) {
    const r = R.rng(31), max = quality === 'low' ? 500 : 1300, list = [];
    for (let tries = 0; list.length < max && tries < max * 30; tries++) {
      const x = (r() * 2 - 1) * (R.SIZE.x - 1), z = (r() * 2 - 1) * (R.SIZE.z - 1), H = R.height(x, z); if (H.hole) continue;
      const slope = Math.hypot(R.height(x + 0.5, z).h - R.height(x - 0.5, z).h, R.height(x, z + 0.5).h - R.height(x, z - 0.5).h);
      const shore = H.h < 0.1 && H.h > -0.7;
      if (slope < 1.0 && !(shore && r() < 0.08)) continue;
      if (R.lines.some(l => R.nearest(l, x, z).d < 1.5)) continue;
      list.push([x, H.h, z, shore ? 0.15 + r() * 0.3 : (0.3 + r() * 0.9 * Math.min(1.6, slope)) * (H.h > 11 ? 0.55 : 1), r()]);
    }
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), o = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), m, list.length), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color();
    list.forEach((t, i) => { q.setFromEuler(e.set(t[4] * 6, t[4] * 17, t[4] * 29)); o.setMatrixAt(i, m4.compose(new T.Vector3(t[0], t[1] + t[3] * 0.1, t[2]), q, new T.Vector3(t[3], t[3] * (0.5 + t[4] * 0.5), t[3] * (0.7 + t[4] * 0.5)))); o.setColorAt(i, c.setHSL(0.09, 0.08 + t[4] * 0.08, t[1] > 12.5 ? 0.82 : 0.42 + t[4] * 0.2).convertSRGBToLinear()); });
    o.castShadow = o.receiveShadow = true; o.name = 'Rocks'; scene.add(o); return list.length;
  }

  function build(scene, town, ctx) {
    roads(scene);
    const updates = [fair(town, -1.5, 19.5, ctx), shed(town, 47.5, 12.5, ctx), mine(town, -30, -8, ctx), sawmill(town, 24.5, -12.5, ctx), farm(town, -43, 17, ctx)];
    const valley = R.ROADS[0].samples, cars = [0x8a1f1a, 0x1f3a5a, 0x2f4a3a, 0xd8c9a8].map((c, i) => { const o = car(c); scene.add(o); return { o, s: i * 37 + 9, dir: i % 2 ? -1 : 1, v: 1.5 + i * 0.25 }; });
    updates.push(dt => cars.forEach(c => { c.s += c.v * dt * 2 * c.dir; const n = valley.length - 1; if (c.s > n - 1) { c.s = n - 1; c.dir = -1; } if (c.s < 1) { c.s = 1; c.dir = 1; } const i = Math.floor(c.s), t = c.s - i, a = valley[i], b = valley[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (b.z - a.z) / l * 0.28 * c.dir, nz = -(b.x - a.x) / l * 0.28 * c.dir, x = R.lerp(a.x, b.x, t) - nx, z = R.lerp(a.z, b.z, t) - nz; c.o.position.set(x, R.roadY(x, z), z); c.o.rotation.y = Math.atan2((b.x - a.x) * c.dir, (b.z - a.z) * c.dir); }));
    // a hot-air balloon drifting over the valley
    const bal = new T.Group(); bal.name = 'Balloon'; scene.add(bal);
    const env = sph(bal, 1.6, mat(0xc8402e, 0.7), 0, 0, 0); env.scale.y = 1.15; const band = sph(bal, 1.62, mat(0xf2e6c0, 0.7), 0, 0, 0); band.scale.set(1, 0.3, 1); cone(bal, 0.9, 1.3, mat(0xc8402e, 0.7), 0, -1.9, 0).rotation.x = Math.PI; box(bal, 0.4, 0.3, 0.4, mat(0x7a5a36, 0.9), 0, -3, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) beam(bal, [a * 0.18, -2.85, b * 0.18], [a * 0.5, -1.7, b * 0.5], 0.015, mat(0x2a2420));
    updates.push((dt, time) => { bal.position.set(Math.sin(time * 0.045) * 30, 17 + Math.sin(time * 0.3) * 0.8, 6 + Math.cos(time * 0.06) * 14); });
    const rockCount = rocks(scene, ctx.quality);
    return { update: (dt, time) => updates.forEach(u => u(dt, time)), rocks: rockCount, cars };
  }
  window.SteamRailExtras = { build };
})();
