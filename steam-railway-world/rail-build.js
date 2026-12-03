// Land, water, track, tunnels and bridges of the steam railway.
(function () {
  'use strict';
  const T = window.THREE, R = window.SteamRail, S = window.SteamRailSurface;
  const mats = new Map();
  function mat(color, rough = 0.85, metal = 0, extra) {
    const key = color + '|' + rough + '|' + metal + '|' + (extra ? JSON.stringify(extra) : '');
    if (!mats.has(key)) { const m = new T.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra)); m.color.convertSRGBToLinear(); if (extra && extra.emissive) m.emissive.convertSRGBToLinear(); const kind = S.guess(color, rough, metal, extra); if (kind) S.apply(m, kind, metal >= 0.8 ? { colour: 0.5, macro: 0.3 } : null); mats.set(key, m); }
    return mats.get(key);
  }
  function add(parent, geo, m, x = 0, y = 0, z = 0) { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
  const geos = new Map();
  const unit = { box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 14), cyl8: new T.CylinderGeometry(1, 1, 1, 8), cone: new T.ConeGeometry(1, 1, 10), sph: new T.SphereGeometry(1, 12, 8) };
  function box(parent, w, h, d, m, x = 0, y = 0, z = 0) { const o = add(parent, unit.box, m, x, y, z); o.scale.set(w, h, d); return o; }
  function cyl(parent, r, h, m, x = 0, y = 0, z = 0, r2) { const o = add(parent, r2 === undefined ? unit.cyl : cached('c' + (r2 / r).toFixed(3), () => new T.CylinderGeometry(r2 / r, 1, 1, 14)), m, x, y, z); o.scale.set(r, h, r); return o; }
  function cone(parent, r, h, m, x = 0, y = 0, z = 0) { const o = add(parent, unit.cone, m, x, y, z); o.scale.set(r, h, r); return o; }
  function sph(parent, r, m, x = 0, y = 0, z = 0) { const o = add(parent, unit.sph, m, x, y, z); o.scale.setScalar(r); return o; }
  function cached(key, make) { if (!geos.has(key)) geos.set(key, make()); return geos.get(key); }
  // a straight member between two points
  const _a = new T.Vector3(), _b = new T.Vector3(), _up = new T.Vector3(0, 1, 0);
  function beam(parent, a, b, w, m, d = w) {
    _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]);
    const len = _a.distanceTo(_b), o = add(parent, unit.box, m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    o.scale.set(w, len, d); o.quaternion.setFromUnitVectors(_up, _b.sub(_a).normalize());
    return o;
  }
  // merge the still meshes of a group into one mesh per material
  function bake(group, keep) {
    group.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(group.matrixWorld).invert(), by = new Map(), gone = [], m4 = new T.Matrix4();
    group.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.live || (keep && keep(o))) return;
      let up = o.parent, live = false; while (up && up !== group) { if (up.userData.live) live = true; up = up.parent; }
      if (live) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld));
      if (!by.has(o.material)) by.set(o.material, []);
      by.get(o.material).push(g); gone.push(o);
    });
    gone.forEach(o => o.parent.remove(o));
    by.forEach((list, m) => {
      let n = 0; list.forEach(g => { n += g.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let at = 0;
      list.forEach(g => { pos.set(g.attributes.position.array, at * 3); nor.set(g.attributes.normal.array, at * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, at * 2); at += g.attributes.position.count; g.dispose(); });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o);
    });
    return group;
  }
  // a cross-section carried along a stretch of a line; profile is [[sideways, up], ...] joined in order
  function sweep(line, i0, count, profile, m, every = 1) {
    const S = line.samples, n = S.length, rows = Math.floor(count / every) + 1, segs = profile.length - 1;
    const pos = new Float32Array(rows * segs * 2 * 3), uv = new Float32Array(rows * segs * 2 * 2), idx = [];
    for (let r = 0; r < rows; r++) {
      const p = S[(i0 + r * every) % n], nx = p.tz, nz = -p.tx;
      for (let k = 0; k < segs; k++) for (let e = 0; e < 2; e++) {
        const q = profile[k + e], o = ((r * segs + k) * 2 + e) * 3;
        pos[o] = p.x + nx * q[0]; pos[o + 1] = p.y + q[1]; pos[o + 2] = p.z + nz * q[0];
        uv[o / 3 * 2] = q[0]; uv[o / 3 * 2 + 1] = p.s;
      }
    }
    for (let r = 0; r < rows - 1; r++) for (let k = 0; k < segs; k++) { const a = (r * segs + k) * 2, b = a + 1, c = a + segs * 2, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true;
    return o;
  }
  function canvasTex(w, h, draw, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } t.anisotropy = 4; return t; }
  function speckle(base, dots, size = 128) { return canvasTex(size, size, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); const r = R.rng(size + dots.length); for (let i = 0; i < 2600; i++) { x.fillStyle = dots[(r() * dots.length) | 0]; const s = 1 + r() * 2.2; x.fillRect(r() * w, r() * h, s, s); } }, [1, 1]); }
  function stoneTex() { return canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#8d8778'; x.fillRect(0, 0, w, h); const r = R.rng(9); for (let row = 0; row < 8; row++) for (let c = -1; c < 5; c++) { const g = 118 + r() * 46 | 0; x.fillStyle = `rgb(${g + 8},${g + 2},${g - 12})`; x.fillRect(c * 64 + (row % 2) * 32 + 2, row * 32 + 2, 60, 28); } }, [1, 1]); }

  function buildLand(scene, quality) {
    const step = quality === 'low' ? 1.5 : 0.75, nx = Math.round(R.SIZE.x * 2 / step) + 1, nz = Math.round(R.SIZE.z * 2 / step) + 1;
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), hole = new Uint8Array(nx * nz), H = new Float32Array(nx * nz);
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      const x = -R.SIZE.x + ix * step, z = -R.SIZE.z + iz * step, k = iz * nx + ix, r = R.height(x, z);
      pos[k * 3] = x; pos[k * 3 + 1] = r.h; pos[k * 3 + 2] = z; H[k] = r.h; hole[k] = r.hole ? 1 : 0;
    }
    const c = new T.Color(), grass = [new T.Color(0x5d7f3a), new T.Color(0x76913f), new T.Color(0x4f7136)], rock = new T.Color(0x8a8272), rock2 = new T.Color(0x6f6a60), snow = new T.Color(0xf2f4f6), sand = new T.Color(0xb7a57a), dirt = new T.Color(0x7c6a4c), bed = new T.Color(0x3d5a4e);
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      const k = iz * nx + ix, x = pos[k * 3], z = pos[k * 3 + 2], h = H[k];
      const hx = H[iz * nx + Math.min(nx - 1, ix + 1)] - H[iz * nx + Math.max(0, ix - 1)], hz = H[Math.min(nz - 1, iz + 1) * nx + ix] - H[Math.max(0, iz - 1) * nx + ix];
      const slope = Math.hypot(hx, hz) / (2 * step), n = R.fbm(x * 0.35, z * 0.35, 3), n2 = R.fbm(x * 1.3 + 40, z * 1.3, 2);
      c.copy(grass[0]).lerp(grass[1], R.smooth(0.3, 0.7, n)).lerp(grass[2], R.smooth(0.55, 0.8, n2) * 0.6);
      c.lerp(dirt, R.smooth(0.62, 0.78, n2) * 0.35);
      if (h > 7) c.lerp(new T.Color(0x47663a), R.smooth(7, 10, h) * 0.6);
      c.lerp(n2 > 0.5 ? rock : rock2, R.smooth(0.75, 1.25, slope));
      c.lerp(snow, R.smooth(12.2 + n * 2, 13.6 + n * 2, h) * (1 - R.smooth(1.6, 2.6, slope) * 0.7));
      c.lerp(sand, R.smooth(0.15, -0.3, h)); c.lerp(bed, R.smooth(-0.5, -1.1, h));
      for (const line of R.lines) { const near = R.nearest(line, x, z); if (near.d < 2.2 && line.samples[near.i].kind === 'open') c.lerp(dirt, R.smooth(2.2, 1.2, near.d) * 0.75); }
      c.convertSRGBToLinear(); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    const idx = [];
    for (let iz = 0; iz < nz - 1; iz++) for (let ix = 0; ix < nx - 1; ix++) { const a = iz * nx + ix, b = a + 1, d = a + nx, e = d + 1; if (hole[a] && hole[b] && hole[d] && hole[e]) continue; idx.push(a, d, b, b, d, e); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const uvs = new Float32Array(nx * nz * 2); for (let k = 0; k < nx * nz; k++) { uvs[k * 2] = pos[k * 3] * 0.5; uvs[k * 2 + 1] = pos[k * 3 + 2] * 0.5; }
    g.setAttribute('uv', new T.BufferAttribute(uvs, 2));
    const land = new T.Mesh(g, S.apply(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, map: speckle('#e9e9e4', ['#ffffff', '#d2d4c8', '#c4c8b4', '#f4f1e6']) }), 'grass', { macro: 0.4 }));
    land.receiveShadow = true; land.castShadow = true; land.name = 'Land';
    scene.add(land);
    // the cut edge of the scenery, like the plaster profile of a model layout
    const edge = [], ecol = [], eidx = [], base = -2.2, earth = new T.Color(0x5b4632).convertSRGBToLinear();
    const side = (get, count) => { const o = edge.length / 3; for (let i = 0; i < count; i++) { const p = get(i); edge.push(p[0], p[1], p[2], p[0], base, p[2]); ecol.push(earth.r, earth.g, earth.b, earth.r * 0.7, earth.g * 0.7, earth.b * 0.7); if (i) { const a = o + (i - 1) * 2; eidx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } };
    const P = k => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
    side(i => P((nz - 1) * nx + i), nx); side(i => P(nx - 1 - i), nx); side(i => P(i * nx), nz); side(i => P((nz - 1 - i) * nx + nx - 1), nz);
    const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute(edge, 3)); eg.setAttribute('color', new T.Float32BufferAttribute(ecol, 3)); eg.setIndex(eidx); eg.computeVertexNormals();
    scene.add(new T.Mesh(eg, S.apply(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide }), 'rock', { scale: 0.6 })));
    // water
    const ripple = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#7f7fff'; x.fillRect(0, 0, w, h); const r = R.rng(4); for (let i = 0; i < 260; i++) { const px = r() * w, py = r() * h, l = 10 + r() * 30; const gr = x.createLinearGradient(px, py - 3, px, py + 3); gr.addColorStop(0, '#6f86ff'); gr.addColorStop(1, '#8f78ff'); x.fillStyle = gr; x.fillRect(px, py, l, 3); } }, [26, 16]);
    ripple.encoding = T.LinearEncoding;
    const water = new T.Mesh(new T.PlaneGeometry(R.SIZE.x * 2 - 0.2, R.SIZE.z * 2 - 0.2), new T.MeshStandardMaterial({ color: 0x1d4a55, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.86, normalMap: ripple, normalScale: new T.Vector2(0.5, 0.5) }));
    water.rotation.x = -Math.PI / 2; water.position.y = R.WATER; water.name = 'Water'; scene.add(water);
    return { land, water, ripple };
  }

  function buildTrack(scene, quality) {
    const g = new T.Group(); g.name = 'Track'; scene.add(g);
    const ballast = S.apply(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, map: speckle('#8f8a82', ['#6e6a63', '#a8a299', '#5d5953', '#b9b2a6'], 64) }), 'gravel', { scale: 0.5 });
    ballast.map.repeat.set(2, 2);
    const rail = mat(0xb9bcc0, 0.32, 0.9), centre = mat(0x2a2a2c, 0.5, 0.7), tie = mat(0x4a3526, 0.9);
    const stone = S.apply(new T.MeshStandardMaterial({ color: 0x9a9384, roughness: 0.95 }), 'stone'); stone.color.convertSRGBToLinear();
    const dark = new T.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 1, side: T.DoubleSide });
    const railProfile = o => [[o - 0.03, -0.09], [o - 0.03, 0], [o + 0.03, 0], [o + 0.03, -0.09]];
    R.lines.forEach(line => {
      const S = line.samples, n = S.length;
      // open stretches get ballast; tunnels too (a plain floor); bridges carry the rails on their own deck
      let i = 0; const start = S.findIndex((p, k) => p.gap && !S[(k + 1) % n].gap) + 1;
      for (let c = 0; c < n;) { const k = (start + c) % n; if (S[k].gap) { c++; continue; } let len = 0; while (c + len < n && !S[(start + c + len) % n].gap) len++; g.add(sweep(line, (k + n - 1) % n, len + 1, [[-1.05, -R.BED - 0.03], [-0.68, -0.1], [0.68, -0.1], [1.05, -R.BED - 0.03]], ballast)); c += len; }
      // a joined line lays rails only where it is not on the other line's
      const r0 = line.joined ? n - 1 : 0, rn = line.joined ? S.findIndex(p => p.shared) + 2 : n;
      [-0.3, 0.3].forEach(o => g.add(sweep(line, r0, rn, railProfile(o), rail)));
      g.add(sweep(line, r0, rn, railProfile(0), centre));
      const ties = new T.InstancedMesh(unit.box, tie, Math.floor(n / 2)), m4 = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(1.0, 0.06, 0.15), v = new T.Vector3();
      for (let k = 0; k < ties.count; k++) { const p = S[k * 2]; if (p.shared) { ties.setMatrixAt(k, m4.makeScale(0, 0, 0)); continue; } q.setFromAxisAngle(_up, Math.atan2(p.tx, p.tz) + Math.PI / 2); m4.compose(v.set(p.x, p.y - 0.115, p.z), q, s); ties.setMatrixAt(k, m4); }
      ties.receiveShadow = true; g.add(ties);
      // tunnels: a dark lining and a stone portal at each mouth
      const ramp = Math.round(1.5 / line.step), arch = [];
      for (let a = 0; a <= 12; a++) { const t = a / 12 * Math.PI; arch.push([Math.cos(t) * 1.3, 1.25 + Math.sin(t) * 1.3]); }
      const lining = [[1.3, -R.BED]].concat(arch, [[-1.3, -R.BED]]);
      line.tunnels.forEach(tn => {
        const a = (tn.i0 - ramp + n) % n, len = tn.count + ramp * 2;
        g.add(sweep(line, a, len, lining, dark, 2));
        [[a, 1], [(a + len) % n, -1]].forEach(([k, dir]) => {
          const p = S[k], sh = new T.Shape();
          sh.moveTo(-2.7, -1.2); sh.lineTo(2.7, -1.2); sh.lineTo(2.5, 3.5); sh.lineTo(0, 3.9); sh.lineTo(-2.5, 3.5); sh.closePath();
          const hole = new T.Path(); hole.moveTo(-1.22, -R.BED); hole.lineTo(-1.22, 1.25); hole.absarc(0, 1.25, 1.22, Math.PI, 0, true); hole.lineTo(1.22, -R.BED); hole.closePath(); sh.holes.push(hole);
          const face = add(g, new T.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: 10 }), stone, p.x, p.y, p.z);
          face.rotation.y = Math.atan2(p.tx * dir, p.tz * dir); face.name = 'Portal';
          const rim = add(g, new T.TorusGeometry(1.32, 0.13, 6, 14, Math.PI), mat(0x6f695d, 0.9), p.x, p.y + 1.25, p.z); rim.rotation.y = face.rotation.y;
          const cap = box(g, 5.6, 0.22, 0.75, mat(0x6f695d, 0.9), p.x, p.y + 3.75, p.z); cap.rotation.y = face.rotation.y;
        });
      });
    });
    buildBridges(g, stone);
    return g;
  }

  function buildBridges(g, stone) {
    const steel = mat(0x5a2a22, 0.6, 0.5), black = mat(0x2a2c2e, 0.6, 0.5), timber = mat(0x6b4a2e, 0.9), deckM = mat(0x4b3a2a, 0.9);
    R.BRIDGES.forEach(b => {
      const line = R.lines[b.line], S = line.samples, n = S.length, grp = new T.Group(); grp.name = 'Bridge-' + b.kind; g.add(grp);
      const P = k => S[(b.i0 + k + n) % n], a = P(0), z = P(b.count), mid = P(b.count / 2 | 0);
      grp.add(sweep(line, b.i0, b.count, [[-0.75, -0.3], [-0.75, -0.14], [0.75, -0.14], [0.75, -0.3], [-0.75, -0.3]], deckM));
      // stone abutments under both ends
      [[a, 1], [z, -1]].forEach(([p, dir]) => { const ground = Math.min(R.height(p.x + p.tx * dir * 1.2, p.z + p.tz * dir * 1.2).h, R.WATER) - 0.4, h = p.y - 0.3 - ground; const o = box(grp, 2.3, h, 1.6, stone, p.x - p.tx * dir * 0.5, ground + h / 2, p.z - p.tz * dir * 0.5); o.rotation.y = Math.atan2(p.tx, p.tz); });
      const side = (p, o, dy) => [p.x + p.tz * o, p.y + dy, p.z - p.tx * o];
      if (b.kind === 'truss') {
        const panels = 8, hgt = 2.9;
        for (const o of [-0.95, 0.95]) {
          for (let k = 0; k <= panels; k++) {
            const p = P(Math.round(k / panels * b.count)), q = P(Math.round(Math.min(panels, k + 1) / panels * b.count)), top = k > 0 && k < panels;
            if (k < panels) { beam(grp, side(p, o, -0.2), side(q, o, -0.2), 0.16, steel); if (k > 0 && k < panels - 1) beam(grp, side(p, o, hgt), side(q, o, hgt), 0.16, steel); }
            if (top) beam(grp, side(p, o, -0.2), side(p, o, hgt), 0.11, steel);
            if (k === 0) beam(grp, side(p, o, -0.2), side(q, o, hgt), 0.17, steel);
            else if (k === panels - 1) beam(grp, side(p, o, hgt), side(q, o, -0.2), 0.17, steel);
            else if (k < panels - 1) beam(grp, k < panels / 2 ? side(p, o, hgt) : side(p, o, -0.2), k < panels / 2 ? side(q, o, -0.2) : side(q, o, hgt), 0.08, steel);
          }
        }
        for (let k = 1; k < panels; k++) { const p = P(Math.round(k / panels * b.count)); beam(grp, side(p, -0.95, hgt), side(p, 0.95, hgt), 0.1, steel); if (k < panels - 1) { const q = P(Math.round((k + 1) / panels * b.count)); beam(grp, side(p, k % 2 ? -0.95 : 0.95, hgt), side(q, k % 2 ? 0.95 : -0.95, hgt), 0.05, steel); } }
      } else if (b.kind === 'girder') {
        for (const o of [-0.85, 0.85]) grp.add(sweep(line, b.i0, b.count, [[o - 0.05, -0.45], [o - 0.05, 0.42], [o + 0.05, 0.42], [o + 0.05, -0.45]], black));
        [0.33, 0.67].forEach(t => { const p = P(Math.round(t * b.count)), h = p.y - 0.45 + 1.6; const o = box(grp, 2.2, h, 0.9, stone, p.x, p.y - 0.45 - h / 2, p.z); o.rotation.y = Math.atan2(p.tx, p.tz); });
      } else if (b.kind === 'flyover') {
        // the upper track crossing the lower one: plate girders with a handrail on steel bents set clear of the track below
        for (const o of [-0.85, 0.85]) { grp.add(sweep(line, b.i0, b.count, [[o - 0.05, -0.6], [o - 0.05, 0.3], [o + 0.05, 0.3], [o + 0.05, -0.6]], steel)); grp.add(sweep(line, b.i0, b.count, [[o - 0.02, 0.86], [o - 0.02, 0.9], [o + 0.02, 0.9], [o + 0.02, 0.86]], black)); }
        for (let k = 0; k <= 18; k++) { const p = P(Math.round(k / 18 * b.count)); for (const o of [-0.85, 0.85]) beam(grp, side(p, o, 0.3), side(p, o, 0.88), 0.03, black); }
        [0.08, 0.27, 0.73, 0.92].forEach(t => { const p = P(Math.round(t * b.count)), ground = R.height(p.x, p.z).h - 0.1, h = p.y - 0.6 - ground;
          for (const o of [-0.8, 0.8]) beam(grp, side(p, o, -0.6), side(p, o * 1.25, -0.6 - h), 0.2, steel);
          beam(grp, side(p, -1, -0.68), side(p, 1, -0.68), 0.24, steel); beam(grp, side(p, -0.8, -0.6), side(p, 1, -0.6 - h), 0.07, steel); beam(grp, side(p, 0.8, -0.6), side(p, -1, -0.6 - h), 0.07, steel);
          const f = box(grp, 3, 0.3, 0.9, stone, p.x, ground + 0.1, p.z); f.rotation.y = Math.atan2(p.tx, p.tz); });
      } else if (b.kind === 'trestle') {
        const every = Math.round(1.4 / line.step);
        for (const o of [-0.5, 0.5]) grp.add(sweep(line, b.i0, b.count, [[o - 0.07, -0.55], [o - 0.07, -0.3], [o + 0.07, -0.3], [o + 0.07, -0.55]], timber));
        let prev = null;
        for (let k = every; k < b.count; k += every) {
          const p = P(k), ground = Math.max(R.height(p.x, p.z).h, -1.3) - 0.2, top = p.y - 0.55, h = top - ground, spread = 0.55 + h * 0.2;
          if (h < 0.5) { prev = null; continue; }
          beam(grp, side(p, -0.3, -0.55), side(p, -0.3, -0.55 - h), 0.13, timber); beam(grp, side(p, 0.3, -0.55), side(p, 0.3, -0.55 - h), 0.13, timber);
          beam(grp, side(p, -0.62, -0.55), side(p, -spread, -0.55 - h), 0.13, timber); beam(grp, side(p, 0.62, -0.55), side(p, spread, -0.55 - h), 0.13, timber);
          beam(grp, side(p, -0.8, -0.62), side(p, 0.8, -0.62), 0.16, timber);
          for (let y = 1.3; y < h - 0.2; y += 1.3) { const w = 0.62 + (spread - 0.62) * y / h + 0.12; beam(grp, side(p, -w, -0.55 - y), side(p, w, -0.55 - y), 0.07, timber, 0.12); if (y + 1.3 < h) { const w2 = 0.62 + (spread - 0.62) * (y + 1.3) / h; beam(grp, side(p, -w, -0.55 - y), side(p, w2, -0.55 - y - 1.3), 0.05, timber, 0.1); } }
          if (prev) for (let y = 1.3; y < Math.min(h, prev.h) - 0.2; y += 2.6) for (const o of [-1, 1]) { const w = 0.62 + 0.2 * y; beam(grp, side(prev.p, o * w, -0.55 - y), side(p, o * w, -0.55 - y), 0.06, timber, 0.1); }
          prev = { p, h };
        }
      } else {
        // stone viaduct: a wall along the chord with round arches cut through it
        const len = Math.hypot(z.x - a.x, z.z - a.z), top = -0.3, deep = Math.min(a.y, z.y) + 1.6, spans = 5, pier = 0.9, span = (len - pier * (spans + 1)) / spans, sh = new T.Shape();
        sh.moveTo(0, top); sh.lineTo(len, top); sh.lineTo(len, -deep); sh.lineTo(0, -deep); sh.closePath();
        for (let k = 0; k < spans; k++) { const x0 = pier + k * (span + pier), r = span / 2, spring = top - 0.7 - r, h = new T.Path(); h.moveTo(x0, -deep - 1); h.lineTo(x0, spring); h.absarc(x0 + r, spring, r, Math.PI, 0, true); h.lineTo(x0 + span, -deep - 1); h.closePath(); sh.holes.push(h); }
        const wall = add(grp, new T.ExtrudeGeometry(sh, { depth: 1.7, bevelEnabled: false, curveSegments: 14 }), stone, 0, 0, 0), yaw = Math.atan2(z.x - a.x, z.z - a.z);
        wall.rotation.y = yaw - Math.PI / 2; wall.position.set(a.x - Math.cos(yaw) * 0.85, (a.y + z.y) / 2, a.z + Math.sin(yaw) * 0.85);
        for (const o of [-0.85, 0.85]) grp.add(sweep(line, b.i0, b.count, [[o - 0.07, -0.3], [o - 0.07, 0.25], [o + 0.07, 0.25], [o + 0.07, -0.3]], stone));
      }
      bake(grp);
    });
  }
  window.SteamRailKit = { mat, add, box, cyl, cone, sph, beam, bake, sweep, canvasTex, speckle, stoneTex, unit, cached };
  window.SteamRailBuild = { buildLand, buildTrack };
})();
