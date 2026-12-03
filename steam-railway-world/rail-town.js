// Villages, station, trees and the small things beside the line.
(function () {
  'use strict';
  const T = window.THREE, R = window.SteamRail, K = window.SteamRailKit;
  const { mat, add, box, cyl, cone, sph, beam, bake } = K;
  const glow = new T.MeshStandardMaterial({ color: 0x2a2620, emissive: 0xffc46b, emissiveIntensity: 0, roughness: 0.4 });
  const lamp = new T.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffd58a, emissiveIntensity: 0.15, roughness: 0.4 });
  const WALLS = [0xe8dcc4, 0xd9b99a, 0xc9d2c4, 0xf0e6d2, 0xb86f52, 0xd8c9a8, 0x9fb0b8, 0xe2c7a0], ROOFS = [0x8a3b2c, 0x5b3a2e, 0x46525c, 0x7a4a2c, 0x3e4a3c];
  function prism(w, h, d) { return K.cached('prism', () => { const s = new T.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g; }); }
  function gable(parent, w, h, d, m, x, y, z) { const o = add(parent, prism(), m, x, y, z); o.scale.set(w, h, d); return o; }
  function windows(parent, w, d, y, rows, cols, depthCols) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) { const x = (c + 0.5) / cols * w - w / 2; for (const s of [-1, 1]) box(parent, 0.26, 0.34, 0.04, glow, x, y + r * 0.8, s * (d / 2 + 0.01)); }
      for (let c = 0; c < depthCols; c++) { const z = (c + 0.5) / depthCols * d - d / 2; for (const s of [-1, 1]) box(parent, 0.04, 0.34, 0.26, glow, s * (w / 2 + 0.01), y + r * 0.8, z); }
    }
  }
  function house(parent, r, x, z, yaw, opt = {}) {
    const g = new T.Group(), w = opt.w || 1.5 + r() * 0.9, d = opt.d || 1.3 + r() * 0.6, floors = opt.floors || (r() < 0.35 ? 2 : 1), h = floors * 0.8 + 0.3;
    const wall = mat(opt.wall || WALLS[(r() * WALLS.length) | 0], 0.9), roof = mat(opt.roof || ROOFS[(r() * ROOFS.length) | 0], 0.8);
    box(g, w + 0.1, 0.5, d + 0.1, mat(0x77726a, 1), 0, -0.2, 0);
    box(g, w, h, d, wall, 0, h / 2, 0);
    gable(g, d + 0.3, 0.75 + r() * 0.3, w + 0.3, roof, 0, h, 0).rotation.y = Math.PI / 2;
    box(g, 0.24, 0.7, 0.24, mat(0x7c4a3a, 0.9), w * 0.28, h + 0.55, 0);
    box(g, 0.3, 0.52, 0.05, mat(0x4a2f22, 0.8), -w * 0.2, 0.26, d / 2 + 0.01);
    windows(g, w, d, 0.5, floors, 2, 1);
    if (opt.porch || r() < 0.4) { box(g, w * 0.6, 0.05, 0.5, roof, 0, 0.72, d / 2 + 0.25); for (const s of [-1, 1]) box(g, 0.05, 0.7, 0.05, mat(0xf0ece2), s * w * 0.27, 0.36, d / 2 + 0.45); }
    g.position.set(x, R.height(x, z).h, z); g.rotation.y = yaw; parent.add(g); return g;
  }
  function church(parent, x, z, yaw) {
    const g = new T.Group(), white = mat(0xf2efe6, 0.85), roof = mat(0x46525c, 0.7);
    box(g, 2.2, 0.5, 4.2, mat(0x77726a, 1), 0, -0.2, 0); box(g, 2, 1.7, 4, white, 0, 0.85, 0);
    gable(g, 2.3, 1.2, 4.3, roof, 0, 1.7, 0);
    box(g, 1.1, 3.4, 1.1, white, 0, 1.7, 2.3); box(g, 0.7, 0.5, 0.05, glow, 0, 2.6, 2.86);
    const sp = cone(g, 0.85, 2.3, roof, 0, 4.55, 2.3); sp.rotation.y = Math.PI / 4;
    box(g, 0.05, 0.5, 0.05, mat(0xd8b24a, 0.3, 0.9), 0, 5.9, 2.3); box(g, 0.28, 0.05, 0.05, mat(0xd8b24a, 0.3, 0.9), 0, 5.98, 2.3);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(g, 0.04, 0.8, 0.3, glow, s * 1.01, 0.95, -1.5 + i);
    g.position.set(x, R.height(x, z).h, z); g.rotation.y = yaw; parent.add(g);
  }
  function tank(parent, x, z, yaw) {
    const g = new T.Group(), wood = mat(0x6b4a2e, 0.9), iron = mat(0x2c2c2e, 0.5, 0.7);
    for (const a of [-1, 1]) for (const b of [-1, 1]) beam(g, [a * 0.7, 0, b * 0.7], [a * 0.55, 2.2, b * 0.55], 0.14, wood);
    for (const a of [-1, 1]) { beam(g, [a * 0.7, 0.3, -0.7], [a * 0.55, 2, 0.6], 0.06, wood); beam(g, [-0.7, 0.3, a * 0.7], [0.6, 2, a * 0.55], 0.06, wood); }
    box(g, 1.7, 0.12, 1.7, wood, 0, 2.25, 0); cyl(g, 0.95, 1.5, mat(0x7a5232, 0.85), 0, 3.05, 0);
    for (const y of [2.6, 3.05, 3.5]) cyl(g, 0.97, 0.05, iron, 0, y, 0);
    cone(g, 1.08, 0.5, mat(0x4a3a2c, 0.8), 0, 4.05, 0);
    beam(g, [0.9, 2.5, 0], [2.0, 1.9, 0], 0.09, iron);
    g.position.set(x, R.height(x, z).h, z); g.rotation.y = yaw; parent.add(g);
  }
  function signal(parent, line, i, sideSign, list) {
    const p = line.samples[i], g = new T.Group(), white = mat(0xf0ece2, 0.7), black = mat(0x1f2022, 0.6);
    cyl(g, 0.05, 2.6, white, 0, 1.3, 0); cyl(g, 0.09, 0.3, black, 0, 0.15, 0);
    const arm = new T.Group(); arm.position.set(0, 2.35, 0.06); arm.userData.live = true; g.add(arm);
    const blade = box(arm, 0.78, 0.15, 0.03, mat(0xc2281f, 0.6), 0.34, 0, 0); box(arm, 0.1, 0.16, 0.035, white, 0.56, 0, 0);
    const red = add(g, K.unit.sph, new T.MeshStandardMaterial({ color: 0x300808, emissive: 0xff2a1a, emissiveIntensity: 1.6 }), 0, 2.02, 0.07); red.scale.setScalar(0.065); red.userData.live = true;
    const green = add(g, K.unit.sph, new T.MeshStandardMaterial({ color: 0x08300c, emissive: 0x2aff5a, emissiveIntensity: 0 }), 0, 1.84, 0.07); green.scale.setScalar(0.065); green.userData.live = true;
    g.position.set(p.x + p.tz * 1.25 * sideSign, p.y - R.BED, p.z - p.tx * 1.25 * sideSign); g.rotation.y = Math.atan2(p.tx, p.tz) + Math.PI;
    parent.add(g); list.push({ line, i, arm, red: red.material, green: green.material, clear: 0 });
  }
  function lampPost(parent, x, y, z, lights) { cyl(parent, 0.035, 1.5, mat(0x1f2a24, 0.5, 0.6), x, y + 0.75, z); sph(parent, 0.1, lamp, x, y + 1.56, z); if (lights) lights.push([x, y + 1.56, z]); }
  function person(parent, r, x, y, z) {
    const g = new T.Group(), c = [0x8a2f2a, 0x2f4a6a, 0x3f5a3a, 0xb08a3a, 0x4a3a52, 0xd8d2c4][(r() * 6) | 0];
    cyl(g, 0.075, 0.3, mat(0x2b2b33, 0.9), 0, 0.15, 0); cyl(g, 0.085, 0.28, mat(c, 0.9), 0, 0.43, 0); sph(g, 0.07, mat(0xe2b697, 0.8), 0, 0.64, 0);
    if (r() < 0.5) cyl(g, 0.085, 0.03, mat(0x2a2420, 0.9), 0, 0.7, 0);
    g.position.set(x, y, z); parent.add(g);
  }

  function station(parent, signals, lights) {
    const line = R.lines[0], g = new T.Group(); g.name = 'Station'; parent.add(g);
    const y = 0.3 - R.BED, plat = mat(0xa39c8d, 0.9), brick = mat(0x9c4a36, 0.9), roof = mat(0x3f4a4a, 0.7), trim = mat(0xf0ece2, 0.8), green = mat(0x2f4a3a, 0.7);
    // platform beside the south straight, x from -30 to -6
    box(g, 26, 0.42, 2.4, plat, -18, y + 0.21, 25.45); box(g, 26, 0.02, 0.18, mat(0xe8d86a, 0.8), -18, y + 0.43, 26.5);
    box(g, 26, 0.42, 1.8, plat, -18, y + 0.21, 30.2);
    // main building
    const b = new T.Group(); b.position.set(-18, y + 0.42, 22.4); g.add(b);
    box(b, 9, 2.2, 2.6, brick, 0, 1.1, 0); box(b, 9.1, 0.14, 2.7, trim, 0, 0.07, 0); box(b, 9.1, 0.14, 2.7, trim, 0, 2.2, 0);
    const rf = gable(b, 3.2, 1.2, 9.6, roof, 0, 2.27, 0); rf.rotation.y = Math.PI / 2;
    box(b, 2.2, 3.9, 2.2, brick, 0, 1.95, 0.3); const cap = cone(b, 1.75, 1.3, roof, 0, 4.55, 0.3); cap.rotation.y = Math.PI / 4;
    const face = add(b, new T.CircleGeometry(0.5, 24), new T.MeshStandardMaterial({ color: 0xf6f0dc, emissive: 0xfff0c0, emissiveIntensity: 0.2 }), 0, 3.25, 1.41); face.name = 'StationClock';
    box(b, 0.03, 0.34, 0.02, mat(0x111111), 0, 3.4, 1.43); box(b, 0.24, 0.03, 0.02, mat(0x111111), 0.1, 3.25, 1.43);
    for (let i = 0; i < 8; i++) { if (i === 3 || i === 4) continue; box(b, 0.5, 0.9, 0.05, glow, -3.95 + i * 1.13, 1.2, 1.31); box(b, 0.62, 0.08, 0.08, trim, -3.95 + i * 1.13, 0.7, 1.32); }
    box(b, 0.8, 1.4, 0.05, mat(0x3a2418, 0.7), 0, 0.7, 1.42);
    for (const s of [-1, 1]) box(b, 0.3, 0.8, 0.3, mat(0x7c4a3a, 0.9), s * 3.2, 3.2, 0);
    // canopy
    box(g, 20, 0.1, 3.0, green, -18, y + 2.75, 24.9); box(g, 20, 0.28, 0.05, trim, -18, y + 2.6, 26.4);
    for (let i = 0; i <= 8; i++) { const x = -28 + i * 2.5; cyl(g, 0.06, 2.3, green, x, y + 1.57, 26.1); beam(g, [x, y + 2.3, 26.1], [x + 0.5, y + 2.7, 26.1], 0.04, green); beam(g, [x, y + 2.3, 26.1], [x - 0.5, y + 2.7, 26.1], 0.04, green); }
    const sign = K.canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#1f3a2c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8d8a0'; c.lineWidth = 4; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#f2e6c0'; c.font = 'bold 30px Georgia, serif'; c.textAlign = 'center'; c.fillText('MINEST VALE', w / 2, 43); });
    for (const x of [-25, -11]) add(g, new T.PlaneGeometry(2.2, 0.55), new T.MeshStandardMaterial({ map: sign, roughness: 0.7 }), x, y + 2.3, 26.42);
    // footbridge over the tracks
    const fb = mat(0x34423a, 0.6, 0.3);
    for (const z of [26.2, 29.8]) for (const x of [-7.6, -6.4]) cyl(g, 0.07, 3.1, fb, x, y + 1.97, z);
    box(g, 1.4, 0.1, 4.6, fb, -7, y + 3.5, 28);
    for (const x of [-7.65, -6.35]) { box(g, 0.04, 0.04, 4.6, fb, x, y + 4.1, 28); for (let k = 0; k <= 9; k++) box(g, 0.03, 0.6, 0.03, fb, x, y + 3.8, 25.75 + k * 0.5); }
    for (const [z0, dir] of [[25.7, -1], [30.3, 1]]) { for (let k = 0; k < 10; k++) box(g, 0.34, 0.08, 0.9, fb, -7.85 - k * 0.32, y + 3.45 - k * 0.31, z0 + dir * 0.3); K.beam(g, [-7.7, y + 4.1, z0 + dir * 0.75], [-10.9, y + 1.0, z0 + dir * 0.75], 0.04, fb); }
    const r = R.rng(21);
    for (let i = 0; i < 9; i++) lampPost(g, -29 + i * 2.75, y + 0.42, 24.6, i % 2 ? lights : null);
    for (let i = 0; i < 26; i++) person(g, r, -29.5 + r() * 23, y + 0.42, 24.6 + r() * 1.6);
    for (let i = 0; i < 6; i++) person(g, r, -29 + r() * 22, y + 0.42, 29.8 + r() * 1.2);
    for (let i = 0; i < 5; i++) { const x = -27 + i * 4.4; box(g, 1.0, 0.06, 0.32, mat(0x6b4a2e, 0.8), x, y + 0.72, 24.45); box(g, 1.0, 0.3, 0.05, mat(0x6b4a2e, 0.8), x, y + 0.9, 24.3); for (const s of [-1, 1]) box(g, 0.05, 0.3, 0.3, fb, x + s * 0.42, y + 0.57, 24.45); }
    for (let i = 0; i < 7; i++) box(g, 0.34 + r() * 0.2, 0.26 + r() * 0.2, 0.3, mat([0x6b3f2a, 0x7a5a36, 0x3d4a52][i % 3], 0.8), -9.5 - r() * 2.5, y + 0.58, 24.5 + r() * 0.8);
    tank(g, -34, 25.6, 0);
    // goods shed and signal box
    const shed = new T.Group(); shed.position.set(-36.5, y, 30.8); g.add(shed);
    box(shed, 5, 1.9, 2.6, mat(0x7a5a3c, 0.9), 0, 0.95, 0); gable(shed, 3, 0.9, 5.4, mat(0x5b3a2e, 0.8), 0, 1.9, 0).rotation.y = Math.PI / 2; box(shed, 1.5, 1.4, 0.05, mat(0x4a3526, 0.8), 0, 0.7, -1.32);
    const sb = new T.Group(); sb.position.set(-3, y, 25.2); g.add(sb);
    box(sb, 1.8, 1.3, 1.5, brick, 0, 0.65, 0); box(sb, 2.0, 1.0, 1.7, trim, 0, 1.8, 0); box(sb, 1.9, 0.6, 0.04, glow, 0, 1.85, 0.86); box(sb, 0.04, 0.6, 1.5, glow, 1.01, 1.85, 0); gable(sb, 2.0, 0.6, 2.3, roof, 0, 2.3, 0).rotation.y = Math.PI / 2;
    signal(g, line, R.nearest(line, -33, 27).i, -1, signals); signal(g, line, R.nearest(line, 5, 28).i, -1, signals);
    bake(g);
  }

  function village(parent, name, r, roads, lights, taken, extra) {
    const g = new T.Group(); g.name = name; parent.add(g);
    const placed = [];
    R.ROADS.filter(rd => roads.includes(rd.id)).forEach(rd => {
      const S = rd.samples;
      for (let i = 2; i < S.length - 2; i += 1) for (const side of [-1, 1]) {
        if (r() > 0.42) continue;
        const a = S[i - 1], b = S[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), nx = (b.z - a.z) / l * side, nz = -(b.x - a.x) / l * side, off = 1.9 + r() * 0.7;
        const x = S[i].x + nx * off, z = S[i].z + nz * off, h = R.height(x, z).h;
        if (h < 0.05 || R.riverDist(x, z) < 6.5 || R.reserved(x, z, 1)) continue;
        if (Math.abs(R.height(x + 1, z).h - R.height(x - 1, z).h) + Math.abs(R.height(x, z + 1).h - R.height(x, z - 1).h) > 0.5) continue;
        if (R.lines.some(ln => R.nearest(ln, x, z).d < 3.2)) continue;
        if (R.ROADS.some(o => o !== rd && o.samples.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 2.6))) continue;
        if (placed.concat(taken).some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 6.2)) continue;
        placed.push([x, z]); house(g, r, x, z, Math.atan2(-nx, -nz));
        const px = S[i].x + nx * 0.85, pz = S[i].z + nz * 0.85;
        if (r() < 0.45) lampPost(g, px + 1.2 * nz, R.height(px, pz).h, pz - 1.2 * nx, r() < 0.4 ? lights : null);
        if (r() < 0.7) person(g, r, px, R.height(px, pz).h, pz);
        if (r() < 0.5) { const fx = x - nx * 1.6, fz = z - nz * 1.6, fm = mat(0xf0ece2, 0.8); for (let k = -2; k <= 2; k++) box(g, 0.05, 0.3, 0.05, fm, fx + nz * k * 0.5, R.height(fx, fz).h + 0.15, fz - nx * k * 0.5); }
      }
    });
    if (extra) extra(g);
    bake(g); return placed;
  }

  function trees(scene, r, quality, taken) {
    const max = quality === 'low' ? 2600 : 9500, pines = [], rounds = [];
    for (let tries = 0; pines.length + rounds.length < max && tries < max * 14; tries++) {
      const x = (r() * 2 - 1) * (R.SIZE.x - 0.8), z = (r() * 2 - 1) * (R.SIZE.z - 0.8), H = R.height(x, z);
      if (H.hole || H.h < 0.12 || H.h > 12.5) continue;
      const dens = R.fbm(x * 0.12 + 9, z * 0.12 + 2, 3), hi = R.smooth(2.5, 5, H.h);
      if (r() > (dens - 0.34) * 2.6 + hi * 0.45) continue;
      if (Math.abs(R.height(x + 0.6, z).h - R.height(x - 0.6, z).h) + Math.abs(R.height(x, z + 0.6).h - R.height(x, z - 0.6).h) > 2.4) continue;
      if (R.lines.some(l => R.nearest(l, x, z).d < 2.7)) continue;
      if (z > 21 && z < 32 && x > -40 && x < 0) continue;
      if (R.roadDist(x, z) < 1.3 || R.reserved(x, z)) continue;
      if (taken.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 5)) continue;
      (r() < 0.25 + hi * 0.6 ? pines : rounds).push([x, H.h, z, 0.55 + r() * 0.5, r()]);
    }
    const g = new T.Group(); g.name = 'Trees'; scene.add(g);
    // foliage keeps a rounded, uneven outline and smooth shading, so a crown reads as leaves rather than a moulded solid
    const soften = (geo, f) => { const P = geo.attributes.position, Nn = geo.attributes.normal, p = new T.Vector3(), n = new T.Vector3(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); f(p, n); P.setXYZ(i, p.x, p.y, p.z); Nn.setXYZ(i, n.x, n.y, n.z); } return geo; };
    const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3(), c = new T.Color(), UP = new T.Vector3(0, 1, 0);
    const inst = (geo, m, list, f) => { const o = new T.InstancedMesh(geo, m, list.length); list.forEach((t, i) => { f(t); q.setFromAxisAngle(UP, t[4] * 6.28); o.setMatrixAt(i, m4.compose(v, q, s)); if (m.userData.tint) o.setColorAt(i, c.setHSL(m.userData.tint[0] + (t[4] - 0.5) * m.userData.tint[3], m.userData.tint[1], m.userData.tint[2] + (t[4] - 0.5) * 0.1).convertSRGBToLinear()); }); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    const SF = window.SteamRailSurface, trunk = SF.apply(new T.MeshStandardMaterial({ color: 0x2a1c12, roughness: 1 }), 'wood', { scale: 0.4 }), pineM = SF.apply(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), 'leaf', { scale: 0.7, bump: 1.3, macro: 0.5 }), leafM = SF.apply(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), 'leaf', { bump: 1.2, macro: 0.5 });
    pineM.userData.tint = [0.36, 0.3, 0.2, 0.06]; leafM.userData.tint = [0.26, 0.34, 0.3, 0.14];
    const coneG = soften(new T.ConeGeometry(1, 1, 8, 2), (p, n) => { const a = Math.atan2(p.z, p.x), k = 1 + 0.16 * Math.sin(a * 5 + p.y * 9) + 0.1 * Math.sin(a * 11 + 2); p.x *= k; p.z *= k; p.y -= 0.12 * Math.hypot(p.x, p.z) * (0.6 + 0.4 * Math.sin(a * 7)); n.set(p.x, 0.55, p.z).normalize(); });
    const blob = soften(new T.IcosahedronGeometry(1, 1), (p, n) => { const k = 1 + 0.2 * Math.sin(p.x * 4.1 + p.y * 2.3) * Math.sin(p.z * 3.7 + 1.3) + 0.12 * Math.sin(p.y * 7 + p.x * 5); n.copy(p).normalize(); p.multiplyScalar(k); n.lerp(p.clone().normalize(), 0.3).normalize(); });
    const tr = new T.CylinderGeometry(0.6, 1, 1, 7);
    inst(tr, trunk, pines, t => { v.set(t[0], t[1] + 0.3 * t[3], t[2]); s.set(0.09 * t[3], 0.7 * t[3], 0.09 * t[3]); });
    [[0.62, 1.2, 0.95], [0.48, 1.05, 1.6], [0.32, 0.9, 2.2]].forEach(L => inst(coneG, pineM, pines, t => { v.set(t[0], t[1] + L[2] * t[3], t[2]); s.set(L[0] * t[3], L[1] * t[3], L[0] * t[3]); }));
    inst(tr, trunk, rounds, t => { v.set(t[0], t[1] + 0.4 * t[3], t[2]); s.set(0.1 * t[3], 0.9 * t[3], 0.1 * t[3]); });
    inst(blob, leafM, rounds, t => { v.set(t[0], t[1] + 1.25 * t[3], t[2]); s.set(0.72 * t[3], 0.8 * t[3], 0.72 * t[3]); });
    inst(blob, leafM, rounds, t => { v.set(t[0] + 0.3 * t[3], t[1] + 1.65 * t[3], t[2] + 0.2 * t[3]); s.setScalar(0.48 * t[3]); });
    return pines.length + rounds.length;
  }

  function build(scene, quality) {
    const town = new T.Group(); town.name = 'Town'; scene.add(town);
    const signals = [], lights = [], r = R.rng(77);
    station(town, signals, lights);
    let taken = [[-24, 12.5], [-24, 11], [20.6, 9]];
    taken = taken.concat(village(town, 'Village-Vale', r, ['valley', 'station', 'back', 'chapel'], lights, taken, g => church(g, -23.5, 11.6, 0.2)));
    taken = taken.concat(village(town, 'Village-Eastbank', r, ['east', 'east2'], lights, taken, g => {
      // a mill on the river bank with a turning wheel
      const m = new T.Group(); m.position.set(20.6, R.height(20.6, 9).h, 9); g.add(m);
      box(m, 2.4, 2.6, 3, mat(0x9a8f7c, 0.95), 0, 1.3, 0); const rf = add(m, K.cached('prism'), mat(0x5b3a2e, 0.8), 0, 2.6, 0); rf.scale.set(3.3, 1.1, 2.7); rf.rotation.y = Math.PI / 2;
      const wheel = new T.Group(); wheel.name = 'MillWheel'; wheel.userData.live = true; wheel.position.set(-1.5, 0.5, 0); m.add(wheel);
      const wm = mat(0x5a3f28, 0.9); for (const wx of [-0.2, 0.2]) { const rim = add(wheel, new T.TorusGeometry(1.25, 0.06, 6, 24), wm); rim.rotation.y = Math.PI / 2; rim.position.x = wx; }
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, p = box(wheel, 0.46, 0.05, 0.4, wm, 0, Math.cos(a) * 1.25, Math.sin(a) * 1.25); p.rotation.x = a; const sp = box(wheel, 0.05, 1.25, 0.05, wm, 0, Math.cos(a) * 0.62, Math.sin(a) * 0.62); sp.rotation.x = a; }
    }));
    taken = taken.concat(village(town, 'Village-Highfold', r, ['high'], lights, taken));
    R.LAY.villages.forEach(v => { taken = taken.concat(village(town, v.name, R.rng(v.seed), v.roads, lights, taken)); });
    // hill halt on the upper line
    const hl = R.lines[1], hp = hl.samples[R.nearest(hl, -28, 2).i], halt = new T.Group(); halt.name = 'Halt'; town.add(halt);
    halt.position.set(hp.x - hp.tz * 1.9, hp.y - R.BED, hp.z + hp.tx * 1.9); halt.rotation.y = Math.atan2(hp.tx, hp.tz) - Math.PI / 2;
    box(halt, 7, 0.4, 1.4, mat(0xa39c8d, 0.9), 0, 0.2, 0); box(halt, 2.4, 1.5, 1.1, mat(0xd8c9a8, 0.9), 0, 1.15, -0.4); box(halt, 3, 0.08, 1.9, mat(0x5b3a2e, 0.8), 0, 1.95, -0.1); box(halt, 0.5, 0.6, 0.04, glow, 0.5, 1.2, 0.16);
    for (let i = 0; i < 5; i++) person(halt, r, -3 + r() * 6, 0.4, 0.1 + r() * 0.4);
    lampPost(halt, -3, 0.4, -0.4, lights); lampPost(halt, 3, 0.4, -0.4, lights); bake(halt);
    signal(town, hl, R.nearest(hl, -20, 0).i, 1, signals); signal(town, hl, R.nearest(hl, 28, -5).i, 1, signals);
    signal(town, R.lines[0], R.nearest(R.lines[0], 30, -31).i, -1, signals); signal(town, R.lines[0], R.nearest(R.lines[0], 56, 6).i, -1, signals);
    tank(town, 40, -3, 0.5);
    // fences and telegraph poles beside the main line, a lighthouse-like fire tower on the east peak
    const misc = new T.Group(); misc.name = 'Lineside'; town.add(misc);
    const pole = mat(0x4a3526, 0.9); R.lines.forEach((line, li) => { for (let i = 0; i < line.samples.length; i += 32) { const p = line.samples[i]; if (p.kind !== 'open') continue; const x = p.x - p.tz * 1.7, z = p.z + p.tx * 1.7, y = R.height(x, z).h; if (y < 0 || Math.abs(y - p.y) > 1.2 || (li === 0 && z > 23 && x < 0 && x > -40) || R.reserved(x, z)) continue; cyl(misc, 0.04, 2.3, pole, x, y + 1.15, z); const a = box(misc, 0.7, 0.05, 0.05, pole, x, y + 2.1, z); a.rotation.y = Math.atan2(p.tx, p.tz) + Math.PI / 2; } });
    const fx = 44, fz = -24, fy = R.height(fx, fz).h; for (const a of [-1, 1]) for (const b of [-1, 1]) beam(misc, [fx + a * 0.6, fy - 0.3, fz + b * 0.6], [fx + a * 0.4, fy + 2.4, fz + b * 0.4], 0.08, pole);
    box(misc, 1.3, 0.8, 1.3, mat(0x7a5a3c, 0.9), fx, fy + 2.8, fz); box(misc, 1.34, 0.3, 1.34, glow, fx, fy + 2.9, fz); cone(misc, 1.1, 0.5, mat(0x5b3a2e), fx, fy + 3.45, fz).rotation.y = Math.PI / 4;
    // cows, hay, boats
    const cow = (x, z, yaw) => { const y = R.height(x, z).h; if (y < 0.1) return; const c = new T.Group(); box(c, 0.5, 0.26, 0.22, mat(r() < 0.5 ? 0xf0ece2 : 0x5a3a28, 0.9), 0, 0.3, 0); box(c, 0.16, 0.16, 0.16, mat(0x2a2420, 0.9), 0.3, 0.38, 0); for (const a of [-0.18, 0.18]) for (const b of [-0.07, 0.07]) box(c, 0.05, 0.2, 0.05, mat(0x2a2420), a, 0.1, b); c.position.set(x, y, z); c.rotation.y = yaw; misc.add(c); };
    for (let i = 0; i < 12; i++) cow(-52 + r() * 6, 2 + r() * 12, r() * 6.3);
    for (let i = 0; i < 10; i++) cow(38 + r() * 6, 22 + r() * 3, r() * 6.3);
    for (let i = 0; i < 9; i++) { const x = 37 + r() * 6, z = 1 + r() * 4, y = R.height(x, z).h; if (y > 0.1) { const b = cyl(misc, 0.32, 0.5, mat(0xd8b85a, 1), x, y + 0.3, z); b.rotation.z = Math.PI / 2; } }
    for (const [x, z, yaw] of [[11.6, 18, 0.3], [13.4, -14, -0.2], [14.5, 36, 0.5]]) { const b = new T.Group(); box(b, 0.5, 0.16, 1.2, mat(0x7a4a2c, 0.8), 0, 0, 0); box(b, 0.4, 0.04, 0.2, mat(0xd8c9a8), 0, 0.1, 0); b.position.set(x, R.WATER + 0.05, z); b.rotation.y = yaw; misc.add(b); person(b, r, 0, 0.1, -0.2); }
    bake(misc);
    const count = trees(scene, R.rng(5), quality, taken);
    R.lines.forEach((line, li) => { if (li < 2) return; for (let k = 0; k < 4; k++) { const i = Math.floor((k + 0.37) / 4 * line.samples.length); if (line.samples[i].kind === 'open' && !R.reserved(line.samples[i].x, line.samples[i].z)) signal(town, line, i, -1, signals); } });
    const extras = window.SteamRailExtras.build(scene, town, { glow, lamp, lights, person, lampPost, house, church, tank, r, quality });
    return { town, signals, lights, glow, lamp, trees: count, extras };
  }
  window.SteamRailTown = { build };
})();
