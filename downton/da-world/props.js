/* Downton Abbey (Highclere Castle) — mesh details (props engine from the Neuschwanstein world) the 1 m voxels cannot carry, read from world.props, plus the far landscape.
 *   chandeliers: the Byzantine crown of the Throne Hall (gilded, two tiers, 96 candles), rings in the Singers' Hall, small ones in the rooms
 *   murals: painted panels in gilded frames (stylised, painted in code: saints / apostles / Parzival / Grail / Tristan / Lohengrin /
 *     Tannhaeuser / minstrels / forest). They are NOT copies of the real paintings, which are by several painters (see README).
 *   the apse of the Throne Hall: a gold-mosaic half-cylinder with a figure in majesty and kings, a starry half dome
 *   the mosaic floor of the Throne Hall (one big painted plane), candelabra, the palm-tree capital of the stair column, a swan
 *   far away: the rounded downs of north Hampshire as a low-poly ring.
 * All candles of all chandeliers are 2 InstancedMeshes (wax + flame); every chandelier is merged into one mesh per material.
 * Exposes DAProps = { build(world, THREE, scene, opts) -> { update(dt, time, cam, night), stats() } }. */
(function (root) {
  'use strict';
  function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function build(world, T, scene, opts) {
    opts = opts || {};
    const group = new T.Group(); group.name = 'da-props'; scene.add(group);
    const P = world.props, made = { meshes: 0, textures: 0 };
    const gold = new T.MeshPhongMaterial({ color: 0xd9ad48, specular: 0xfff0b0, shininess: 70, emissive: 0x3a2a08 });
    const goldD = new T.MeshPhongMaterial({ color: 0xa8802c, specular: 0xffe0a0, shininess: 50, emissive: 0x241804 });
    const wax = new T.MeshLambertMaterial({ color: 0xf6efdc, emissive: 0x2a2416 });
    const flameM = new T.MeshBasicMaterial({ color: 0xffd47a });
    const crystal = new T.MeshPhongMaterial({ color: 0xcfe2ff, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.75, emissive: 0x223044 });

    /* ---------------- merge helper: many small parts -> one geometry per material ---------------- */
    function Merger() { this.list = []; }
    Merger.prototype.add = function (geo, m) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); this.list.push(g); };
    Merger.prototype.mesh = function (mat) {
      if (!this.list.length) return null; let n = 0; this.list.forEach((g) => { n += g.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
      this.list.forEach((g) => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); });
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.computeBoundingSphere();
      const me = new T.Mesh(geo, mat); group.add(me); made.meshes++; return me;
    };
    const M = (x, y, z, rx, ry, rz, sx, sy, sz) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx || 1, sy || 1, sz || 1));
    const mGold = new Merger(), mGoldD = new Merger(), mCrys = new Merger();
    const candleXf = [], flameXf = [];

    /* ---------------- chandeliers ---------------- */
    const torus = (r, t) => new T.TorusGeometry(r, t, 6, Math.max(16, Math.round(r * 18)));
    const cyl = (r0, r1, h, s) => new T.CylinderGeometry(r0, r1, h, s || 8);
    const sph = (r) => new T.SphereGeometry(r, 10, 8);
    P.chandeliers.forEach((c) => {
      const { x, y, z, r } = c, top = c.top != null ? c.top : y + 3;
      mGoldD.add(cyl(0.025, 0.025, top - y, 6), M(x, (top + y) / 2, z));                         // the chain
      if (c.kind === 'crown') {
        // the Throne Hall crown: two gilded rings with arches, gables and spikes, a ball and a cross below
        for (const [ry, rr, th] of [[0, r, 0.12], [0.55, r, 0.08], [-0.35, r * 0.96, 0.06]]) mGold.add(torus(rr, th), M(x, y + ry, z, Math.PI / 2));
        const n = 16; for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2, cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
          mGold.add(cyl(0.04, 0.04, 0.9, 6), M(cx, y + 0.1, cz));                                 // posts
          mGold.add(new T.ConeGeometry(0.16, 0.5, 4), M(cx, y + 0.85, cz, 0, a));                 // gables / spikes
          mCrys.add(sph(0.07), M(cx, y - 0.45, cz));
          if (i % 2 === 0) mGoldD.add(cyl(0.012, 0.012, Math.hypot(r, top - y - 0.5), 4), M((cx + x) / 2, (y + 0.6 + top) / 2, (cz + z) / 2, 0, -a, Math.atan2(r, top - y - 0.6)));   // chains to the top
        }
        mGold.add(sph(0.35), M(x, y - 1.0, z)); mGold.add(cyl(0.05, 0.05, 0.8, 6), M(x, y - 1.6, z)); mGold.add(new T.BoxGeometry(0.5, 0.06, 0.06), M(x, y - 1.75, z));
        // candles on both rings (96 in all)
        const per = Math.round(c.candles / 2);
        for (const [ry, rr] of [[0.2, r], [0.75, r * 0.98]]) for (let i = 0; i < per; i++) { const a = (i + 0.5) / per * Math.PI * 2; candleXf.push([x + Math.cos(a) * rr, y + ry, z + Math.sin(a) * rr, 0.13]); }
      } else {
        const tiers = c.kind === 'ring' ? [[0, r], [0.5, r * 0.6]] : [[0, r]];
        tiers.forEach(([ry, rr]) => mGold.add(torus(rr, 0.05), M(x, y + ry, z, Math.PI / 2)));
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mGoldD.add(cyl(0.012, 0.012, top - y, 4), M(x + Math.cos(a) * r * 0.5, (y + top) / 2, z + Math.sin(a) * r * 0.5, 0, 0, Math.atan2(r * 0.5, top - y) * (i & 1 ? 1 : -1))); }
        mGold.add(sph(0.12), M(x, y - 0.15, z));
        let k = 0; tiers.forEach(([ry, rr], t) => { const per = Math.round(c.candles * (t === 0 ? 0.66 : 0.34)); for (let i = 0; i < per && k < c.candles; i++, k++) { const a = (i + 0.5) / per * Math.PI * 2; candleXf.push([x + Math.cos(a) * rr, y + ry + 0.05, z + Math.sin(a) * rr, 0.1]); } });
      }
    });
    // candelabra (standing) and coloured glow points
    const glows = [];
    P.candles.forEach((c) => {
      if (!c.h) { glows.push(c); return; }
      mGold.add(cyl(0.05, 0.16, c.h, 8), M(c.x, c.y + c.h / 2, c.z)); mGold.add(cyl(0.22, 0.22, 0.05, 10), M(c.x, c.y + 0.03, c.z));
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, rr = i === 4 ? 0 : 0.28; const xx = c.x + Math.cos(a) * rr, zz = c.z + Math.sin(a) * rr; if (rr) mGold.add(cyl(0.02, 0.02, rr * 2, 4), M((xx + c.x) / 2, c.y + c.h, (zz + c.z) / 2, 0, -a, Math.PI / 2)); candleXf.push([xx, c.y + c.h + 0.02, zz, 0.12]); }
    });
    // the palm-tree capital of the stair column (the column ends in a palm whose fronds carry the vault)
    P.palms.forEach((p) => {
      const h = p.top - p.y; mGold.add(cyl(0.35, 0.45, 0.4, 10), M(p.x, p.y, p.z));
      const leaf = new T.BoxGeometry(2.6, 0.08, 0.5); leaf.translate(1.3, 0, 0);
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; mGold.add(leaf, M(p.x, p.y + h * 0.35 + (i & 1) * 0.4, p.z, 0, -a, 0.55 + (i & 1) * 0.25)); }
      const pm = new T.MeshPhongMaterial({ color: 0x6f9a5a, specular: 0xd0e0a0, shininess: 30 }); const leafs = new Merger();
      for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * Math.PI * 2; leafs.add(leaf, M(p.x, p.y + h * 0.5, p.z, 0, -a, 0.35)); }
      leafs.mesh(pm);
    });
    // the swan (Ludwig's emblem; the Schwanstein of the castle's name)
    P.swans.forEach((s) => {
      const wm = new T.MeshPhongMaterial({ color: 0xf8f8f4, specular: 0xffffff, shininess: 40 }), mw = new Merger();
      const body = sph(0.32); mw.add(body, M(s.x, s.y + 0.3, s.z, 0, 0, 0, 1.3, 0.75, 0.8));
      for (let k = 0; k < 8; k++) { const t = k / 7; mw.add(sph(0.07), M(s.x + 0.32 - Math.sin(t * Math.PI) * 0.18, s.y + 0.45 + t * 0.55, s.z)); }
      mw.add(sph(0.09), M(s.x + 0.28, s.y + 1.02, s.z)); mw.mesh(wm);
      mGold.add(new T.ConeGeometry(0.04, 0.16, 6), M(s.x + 0.42, s.y + 1.0, s.z, 0, 0, -Math.PI / 2)); mGold.add(cyl(0.35, 0.4, 0.1, 12), M(s.x, s.y + 0.02, s.z));
    });
    mGold.mesh(gold); mGoldD.mesh(goldD); mCrys.mesh(crystal);
    // candles + flames: 2 instanced meshes for every candle in the castle
    let flames = null, candlesMesh = null;
    if (candleXf.length) {
      const cg = cyl(0.025, 0.025, 1, 6); cg.translate(0, 0.5, 0); const fg = new T.ConeGeometry(0.035, 0.11, 6); fg.translate(0, 0.055, 0);
      candlesMesh = new T.InstancedMesh(cg, wax, candleXf.length); flames = new T.InstancedMesh(fg, flameM, candleXf.length);
      const m = new T.Matrix4();
      candleXf.forEach((c, i) => { m.makeScale(1, c[3], 1).setPosition(c[0], c[1], c[2]); candlesMesh.setMatrixAt(i, m); m.makeTranslation(c[0], c[1] + c[3], c[2]); flames.setMatrixAt(i, m); });
      group.add(candlesMesh, flames); made.meshes += 2;
    }
    // coloured glow (the grotto)
    glows.forEach((g) => { const sm = new T.SpriteMaterial({ map: glowTex(), color: g.glow || 0xffd080, transparent: true, depthWrite: false, blending: T.AdditiveBlending }); const sp = new T.Sprite(sm); sp.scale.set(2.4, 2.4, 1); sp.position.set(g.x, g.y + 1.6, g.z); group.add(sp); });

    /* ---------------- painted panels ---------------- */
    const muralCache = {};
    function muralTex(theme, k) {
      const key = theme + k; if (muralCache[key]) return muralCache[key];
      const c = document.createElement('canvas'); c.width = 256; c.height = 256; paintMural(c.getContext('2d'), theme, k); const t = new T.CanvasTexture(c);
      if (T.sRGBEncoding !== undefined) t.encoding = T.sRGBEncoding; t.anisotropy = 4; muralCache[key] = t; made.textures++; return t;
    }
    let mi = 0;
    P.murals.forEach((m) => {
      const tex = muralTex(m.theme, mi++ % 3), mat = new T.MeshLambertMaterial({ map: tex }), g = new T.PlaneGeometry(m.w, m.h), me = new T.Mesh(g, mat);
      const o = 0.02;
      if (m.face === '+z') me.position.set(m.x + m.w / 2, m.y + m.h / 2, m.z + o);
      else if (m.face === '-z') { me.position.set(m.x + m.w / 2, m.y + m.h / 2, m.z - o); me.rotation.y = Math.PI; }
      else if (m.face === '+x') { me.position.set(m.x + o, m.y + m.h / 2, m.z + m.w / 2); me.rotation.y = Math.PI / 2; }
      else { me.position.set(m.x - o, m.y + m.h / 2, m.z + m.w / 2); me.rotation.y = -Math.PI / 2; }
      group.add(me); made.meshes++;
    });

    /* ---------------- the apse: gold mosaic and a starry half dome ---------------- */
    if (P.apse) {
      const a = P.apse, R = a.r - 0.62, spring = a.y0 + (a.y1 - a.y0 - R);
      const ct = document.createElement('canvas'); ct.width = 1024; ct.height = 256; paintApse(ct.getContext('2d')); const at = new T.CanvasTexture(ct); if (T.sRGBEncoding !== undefined) at.encoding = T.sRGBEncoding; made.textures++;
      const wall = new T.Mesh(new T.CylinderGeometry(R, R, spring - a.y0, 40, 1, true, Math.PI, Math.PI), new T.MeshPhongMaterial({ map: at, side: T.BackSide, specular: 0x8a6a20, shininess: 30, emissive: 0x1a1204 }));
      wall.position.set(a.cx, (a.y0 + spring) / 2, a.cz); group.add(wall);
      const cd = document.createElement('canvas'); cd.width = 512; cd.height = 256; paintDome(cd.getContext('2d')); const dt = new T.CanvasTexture(cd); if (T.sRGBEncoding !== undefined) dt.encoding = T.sRGBEncoding; made.textures++;
      const dome = new T.Mesh(new T.SphereGeometry(R, 32, 12, -Math.PI / 2, Math.PI, 0, Math.PI / 2), new T.MeshPhongMaterial({ map: dt, side: T.BackSide, shininess: 10, emissive: 0x0a0c18 }));
      dome.position.set(a.cx, spring, a.cz); group.add(dome); made.meshes += 2;
    }
    /* ---------------- the mosaic floor ---------------- */
    P.mosaic.forEach((f) => {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 768; paintFloor(c.getContext('2d')); const t = new T.CanvasTexture(c); if (T.sRGBEncoding !== undefined) t.encoding = T.sRGBEncoding; t.anisotropy = 8; made.textures++;
      const me = new T.Mesh(new T.PlaneGeometry(f.x1 - f.x0, f.z1 - f.z0), new T.MeshLambertMaterial({ map: t })); me.rotation.x = -Math.PI / 2; me.position.set((f.x0 + f.x1) / 2, f.y, (f.z0 + f.z1) / 2); me.receiveShadow = true; group.add(me); made.meshes++;
    });

    /* ---------------- far landscape: the downs ---------------- */
    const far = buildLand(world, T, LAND, opts); scene.add(far.group); made.meshes += far.n;   // visual v2

    function update(dt, time, cam, night) {
      if (flames) { const f = 0.85 + Math.sin(time * 13.1) * 0.06 + Math.sin(time * 7.3) * 0.05; flameM.color.setRGB(1, 0.8 * f, 0.45 * f).convertSRGBToLinear(); }
      far.group.position.set(0, 0, 0);
    }
    return { group, update, stats: () => ({ meshes: made.meshes, textures: made.textures, candles: candleXf.length, murals: P.murals.length, chandeliers: P.chandeliers.length }) };
  }

  /* ================= painting ================= */
  let _glow = null;
  function glowTex() { if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); _glow = new THREE.CanvasTexture(c); return _glow; }
  function frame(x, w, h) { x.lineWidth = 12; x.strokeStyle = '#b8862e'; x.strokeRect(6, 6, w - 12, h - 12); x.lineWidth = 3; x.strokeStyle = '#f2d27a'; x.strokeRect(13, 13, w - 26, h - 26); x.strokeStyle = '#6a4a14'; x.strokeRect(3, 3, w - 6, h - 6); }
  function figure(x, cx, base, hgt, robe, halo, r) {   // a standing robed figure, simple and flat like the Nazarene style it stands for
    x.fillStyle = robe; x.beginPath(); x.moveTo(cx - hgt * 0.16, base); x.lineTo(cx + hgt * 0.16, base); x.lineTo(cx + hgt * 0.09, base - hgt * 0.72); x.lineTo(cx - hgt * 0.09, base - hgt * 0.72); x.closePath(); x.fill();
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(cx - 1, base - hgt * 0.7, 2, hgt * 0.7);
    x.fillStyle = '#e8c8a8'; x.beginPath(); x.arc(cx, base - hgt * 0.8, hgt * 0.075, 0, 7); x.fill();
    if (halo) { x.strokeStyle = '#f6d36a'; x.lineWidth = 3; x.beginPath(); x.arc(cx, base - hgt * 0.8, hgt * 0.12, 0, 7); x.stroke(); }
    x.fillStyle = robe; x.fillRect(cx - hgt * 0.13, base - hgt * 0.68, hgt * 0.26, hgt * 0.07);
  }
  function landscape(x, w, h, r, sky, hills) {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
    hills.forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let k = 0; k <= 16; k++) x.lineTo(k / 16 * w, h * (0.55 + i * 0.12) - Math.sin(k * 0.9 + i * 2 + r() * 0.5) * h * 0.06); x.lineTo(w, h); x.fill(); });
  }
  function tree(x, cx, base, s, col) { x.fillStyle = '#4a3420'; x.fillRect(cx - s * 0.05, base - s * 0.4, s * 0.1, s * 0.4); x.fillStyle = col; x.beginPath(); x.arc(cx, base - s * 0.55, s * 0.28, 0, 7); x.fill(); }
  function castle(x, cx, base, s) { x.fillStyle = '#f2efe6'; x.fillRect(cx - s * 0.3, base - s * 0.5, s * 0.6, s * 0.5); x.fillRect(cx + s * 0.18, base - s * 0.85, s * 0.12, s * 0.85); x.fillStyle = '#5a6a7e'; x.beginPath(); x.moveTo(cx + s * 0.16, base - s * 0.85); x.lineTo(cx + s * 0.24, base - s * 1.1); x.lineTo(cx + s * 0.32, base - s * 0.85); x.fill(); x.beginPath(); x.moveTo(cx - s * 0.32, base - s * 0.5); x.lineTo(cx, base - s * 0.72); x.lineTo(cx + s * 0.32, base - s * 0.5); x.fill(); }
  function paintMural(x, theme, k) {
    const w = 256, h = 256, r = rng(theme.length * 131 + k * 17 + 5);
    if (theme === 'saints' || theme === 'apostles') {   // gold ground, arcade, standing figures with haloes
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e9c25a'); g.addColorStop(1, '#b8862e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 300; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,240,180,.35)' : 'rgba(120,80,20,.25)'; x.fillRect(r() * w, r() * h, 2, 2); }
      const n = theme === 'saints' ? 2 : 3, robes = ['#2a4a8a', '#8a2a2a', '#3a6a3a', '#6a3a7a', '#a87a2a'];
      for (let i = 0; i < n; i++) { const cx = (i + 0.5) / n * w; x.fillStyle = 'rgba(40,30,80,.55)'; x.beginPath(); x.arc(cx, 80, w / n * 0.38, Math.PI, 0); x.lineTo(cx + w / n * 0.38, 230); x.lineTo(cx - w / n * 0.38, 230); x.fill(); figure(x, cx, 226, 170, robes[(i + k) % robes.length], true, r); }
      x.fillStyle = '#6a2018'; x.fillRect(0, 232, w, 24);
    } else if (theme === 'parzival' || theme === 'grail' || theme === 'tannhauser') {
      landscape(x, w, h, r, ['#9ec4e8', '#f2e2c0'], ['#7a9a5a', '#5a7a44', '#3e5a30']);
      for (let i = 0; i < 5; i++) tree(x, 20 + r() * 216, 200 + r() * 30, 50 + r() * 30, ['#3e6a34', '#4a7a3a', '#2e5428'][i % 3]);
      if (theme === 'grail') { castle(x, 150, 140, 90); x.fillStyle = '#f6d36a'; x.beginPath(); x.arc(70, 70, 22, 0, 7); x.fill(); x.fillStyle = '#d9ad48'; x.fillRect(62, 70, 16, 30); }
      else castle(x, 190, 150, 70);
      figure(x, 90 + k * 20, 236, 140, theme === 'tannhauser' ? '#7a2a5a' : '#8a2a2a', false, r);
      x.fillStyle = '#9aa0a8'; x.fillRect(84 + k * 20, 150, 4, 70);   // a spear
    } else if (theme === 'tristan') {   // night garden in blue
      landscape(x, w, h, r, ['#1a2448', '#3a4a7a'], ['#2a3a5a', '#1e2c48']);
      x.fillStyle = '#f2ecd0'; x.beginPath(); x.arc(200, 50, 16, 0, 7); x.fill();
      for (let i = 0; i < 40; i++) { x.fillStyle = '#f6eebc'; x.fillRect(r() * w, r() * 120, 1.5, 1.5); }
      figure(x, 100, 236, 130, '#3a4a9a', false, r); figure(x, 150, 236, 120, '#d8d0e8', false, r);
    } else if (theme === 'lohengrin') {   // the swan knight on the lake
      landscape(x, w, h, r, ['#a8cce8', '#e8f0f6'], ['#6a8a9a']);
      x.fillStyle = '#4a7aa8'; x.fillRect(0, 170, w, 86); for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(r() * w, 175 + r() * 80, 10, 1.5); }
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(120, 196, 34, 12, 0, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(146, 192); x.quadraticCurveTo(170, 170, 156, 150); x.stroke();
      x.fillStyle = '#7a5a2a'; x.beginPath(); x.moveTo(60, 210); x.lineTo(110, 210); x.lineTo(100, 222); x.lineTo(68, 222); x.fill(); figure(x, 84, 210, 90, '#c8ccd8', false, r);
    } else if (theme === 'minstrels') {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8a3a2a'); g.addColorStop(1, '#4a1a12'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) figure(x, 40 + i * 58, 236, 120 + r() * 30, ['#d8b048', '#2a4a8a', '#3a6a3a', '#e8e0d0'][i], false, r);
      x.fillStyle = '#d9ad48'; x.fillRect(0, 0, w, 16); x.fillRect(0, 240, w, 16);
    } else if (theme === 'portrait') {   // a country-house portrait: a figure on a dark ground in a gilt frame
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a2e24'); g.addColorStop(1, '#1e1812'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(120,90,60,.35)'; x.beginPath(); x.ellipse(128, 120, 90, 110, 0, 0, 7); x.fill();
      const robe = ['#2a3a5a', '#5a1a1a', '#1a1a1a', '#4a5a3a', '#e8dcc8'][(k + theme.length) % 5];
      x.fillStyle = robe; x.beginPath(); x.moveTo(60, 256); x.quadraticCurveTo(128, 120, 196, 256); x.fill();
      x.fillStyle = '#e6c8a8'; x.beginPath(); x.ellipse(128, 104, 30, 38, 0, 0, 7); x.fill();
      x.fillStyle = k % 2 ? '#3a2a1a' : '#c8b48a'; x.beginPath(); x.ellipse(128, 80, 34, 22, 0, Math.PI, 0); x.fill();
      x.fillStyle = '#f2ece0'; x.fillRect(112, 140, 32, 10);
    } else if (theme === 'equestrian') {   // after the great equestrian portrait of the Dining Room: a rider on a grey horse under an arch
      landscape(x, w, h, r, ['#8aa0b8', '#d8c8a0'], ['#6a7a4a', '#4a5a34']);
      x.fillStyle = 'rgba(40,30,20,.6)'; x.fillRect(0, 0, 40, h); x.fillRect(w - 40, 0, 40, h);
      x.fillStyle = '#d8d4cc'; x.beginPath(); x.ellipse(128, 170, 62, 30, 0, 0, 7); x.fill();
      x.fillRect(72, 170, 10, 60); x.fillRect(96, 175, 10, 55); x.fillRect(150, 175, 10, 55); x.fillRect(174, 170, 10, 60);
      x.beginPath(); x.moveTo(176, 160); x.lineTo(206, 110); x.lineTo(220, 120); x.lineTo(196, 170); x.fill();
      x.fillStyle = '#5a4a3a'; x.fillRect(200, 104, 18, 8);
      x.fillStyle = '#3a3a44'; x.fillRect(116, 104, 24, 50); x.fillStyle = '#e6c8a8'; x.beginPath(); x.arc(128, 96, 11, 0, 7); x.fill(); x.fillStyle = '#2a1a10'; x.beginPath(); x.arc(128, 90, 12, Math.PI, 0); x.fill();
      x.strokeStyle = '#8a7a6a'; x.lineWidth = 3; x.beginPath(); x.moveTo(140, 120); x.lineTo(176, 100); x.stroke();
    } else if (theme === 'landscape' || theme === 'hunt') {   // an English landscape: downs, a lake, trees; the hunt adds riders and hounds
      landscape(x, w, h, r, ['#9ab8d8', '#efe6cc'], ['#8aa060', '#6a8a48', '#4e6a38']);
      x.fillStyle = '#7a9ab4'; x.fillRect(30, 180, 120, 18);
      for (let i = 0; i < 6; i++) tree(x, 20 + r() * 216, 170 + r() * 40, 46 + r() * 40, ['#3e5a2e', '#4a6a34', '#5a7a3e'][i % 3]);
      if (theme === 'hunt') for (let i = 0; i < 3; i++) { const hx = 60 + i * 60; x.fillStyle = '#6a4a2a'; x.fillRect(hx, 200, 30, 12); x.fillRect(hx + 2, 212, 4, 14); x.fillRect(hx + 24, 212, 4, 14); x.fillStyle = '#b8201c'; x.fillRect(hx + 10, 186, 10, 14); }
    } else if (theme === 'forest') {   // the stage backdrop: a forest clearing
      landscape(x, w, h, r, ['#bcd8ec', '#eaf2e0'], ['#7a9a5a', '#5a7a44']);
      for (let i = 0; i < 18; i++) tree(x, r() * w, 160 + r() * 90, 50 + r() * 70, ['#3e6a34', '#4a7a3a', '#2e5428', '#5a8a44'][i % 4]);
    }
    frame(x, w, h);
  }
  function paintApse(x) {
    const w = 1024, h = 256, r = rng(77);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f2cf6a'); g.addColorStop(1, '#c0902e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,245,200,.35)' : 'rgba(120,80,10,.22)'; x.fillRect(Math.floor(r() * w / 3) * 3, Math.floor(r() * h / 3) * 3, 2, 2); }
    // palm trees between the figures, a figure in majesty in the middle, kings at the sides
    for (let i = 0; i < 7; i++) { const cx = (i + 0.5) / 7 * w; if (i === 3) { x.fillStyle = '#2a4a8a'; x.beginPath(); x.ellipse(cx, 120, 70, 110, 0, 0, 7); x.fill(); figure(x, cx, 240, 220, '#f2f0ea', true, r); } else figure(x, cx, 244, 170, ['#8a2a2a', '#2a4a8a', '#3a6a3a', '', '#6a3a7a', '#8a2a2a', '#2a4a8a'][i], true, r); }
    for (let i = 0; i < 6; i++) { const cx = (i + 1) / 7 * w; x.strokeStyle = '#3e6a34'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx, 250); x.lineTo(cx, 120); x.stroke(); for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(cx, 120); x.quadraticCurveTo(cx + Math.cos(k) * 30, 100, cx + Math.cos(k) * 46, 120 + Math.sin(k) * 10); x.stroke(); } }
    x.fillStyle = '#6a2018'; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10);
  }
  function paintDome(x) {
    const w = 512, h = 256, r = rng(91);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1a2a6a'); g.addColorStop(1, '#2a4a9a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { const sx = r() * w, sy = r() * h, s = 2 + r() * 3; x.fillStyle = '#f6d36a'; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, rr = k & 1 ? s * 0.4 : s; x.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } x.fill(); }
    x.fillStyle = '#f6d36a'; x.fillRect(0, h - 12, w, 12);
  }
  function paintFloor(x) {   // the mosaic floor: a great circle with the animals and plants of the world (here abstracted), a border
    const w = 1024, h = 768, r = rng(13);
    x.fillStyle = '#e8e2d2'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { x.fillStyle = ['rgba(200,190,170,.5)', 'rgba(255,255,250,.5)'][i & 1]; x.fillRect(Math.floor(r() * w / 4) * 4, Math.floor(r() * h / 4) * 4, 3, 3); }
    x.lineWidth = 26; x.strokeStyle = '#2a4a7a'; x.strokeRect(20, 20, w - 40, h - 40); x.lineWidth = 8; x.strokeStyle = '#b8862e'; x.strokeRect(46, 46, w - 92, h - 92);
    for (let k = 0; k < 40; k++) { const t = k / 40; x.fillStyle = k & 1 ? '#8a2a2a' : '#3a6a3a'; x.beginPath(); x.arc(70 + t * (w - 140), 70, 10, 0, 7); x.fill(); x.beginPath(); x.arc(70 + t * (w - 140), h - 70, 10, 0, 7); x.fill(); }
    const cx = w / 2, cy = h / 2;
    [[300, '#c8b07a'], [280, '#2a4a7a'], [262, '#e8e2d2'], [190, '#3a6a3a'], [176, '#e8e2d2'], [110, '#b8862e'], [96, '#2a4a7a']].forEach(([rr, c]) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill(); });
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, px = cx + Math.cos(a) * 222, py = cy + Math.sin(a) * 222; x.fillStyle = ['#8a2a2a', '#3a6a3a', '#b8862e', '#2a4a7a'][k % 4]; x.beginPath(); x.ellipse(px, py, 26, 14, a, 0, 7); x.fill(); x.fillStyle = '#e8e2d2'; x.beginPath(); x.arc(px + Math.cos(a) * 14, py + Math.sin(a) * 14, 5, 0, 7); x.fill(); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; x.strokeStyle = '#3a6a3a'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110); x.lineTo(cx + Math.cos(a) * 170, cy + Math.sin(a) * 170); x.stroke(); }
    x.fillStyle = '#f6d36a'; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90); x.lineTo(cx + Math.cos(a + 0.3) * 40, cy + Math.sin(a + 0.3) * 40); x.fill(); }
  }

  /* visual v2: the Highclere estate in the north Hampshire downs — open parkland, then chalk downs (Siddown Hill behind Heaven's Gate,
   * Beacon Hill to the south-east with its hill fort), beech hangers, big arable fields with hedges, brick-and-flint villages. */
  const LAND = {
    name: 'da-far', seed: 1842, R: 2600, blend: 160, riverLen: 700, maxCell: 150,
    hills(x, z, d, N) {
      const a = N.smooth(140, 1500, d), f = N.fbm(x * 0.0011 + 1.3, z * 0.0011 + 4.2, 4);
      const beacon = 95 * Math.exp(-(((x - N.cx - 900) / 380) ** 2 + ((z - N.cz - 1050) / 320) ** 2));
      const siddown = 45 * Math.exp(-(((x + 260) / 420) ** 2 + ((z + 220) / 300) ** 2));
      return 37 + (8 + 62 * a) * f * f * 1.6 + 6 * N.fbm(x * 0.005, z * 0.005, 3) + beacon + siddown;
    },
    wood(x, z, h, sl, N) { return N.fbm(x * 0.0021 + 2, z * 0.0021 + 9, 3) + sl * 0.7 > 0.64; },
    ground(x, z, h, sl, N) {
      if (h < N.WY + 0.2) return [60, 82, 78];
      const n = N.fbm(x * 0.01, z * 0.01, 3);
      if (this.wood(x, z, h, sl, N)) return [42 + n * 16, 62 + n * 18, 34 + n * 8];
      const chalk = N.smooth(0.25, 0.6, sl) * 40;
      return [104 + n * 28 + chalk, 132 + n * 24 + chalk * 0.8, 64 + n * 14 + chalk * 0.7];
    },
    farm(x, z, h, sl, N) { return Math.hypot(x - N.cx, z - N.cz) > 330; },   // the park round the house stays grass
    fields: { size: 70, rot: -0.28, aspect: 1.25, wall: 0, wallCol: [0, 0, 0], hedge: [48, 70, 34], stripes: 0.6,
      kinds: [[0.25, [108, 138, 62]], [0.14, [94, 124, 54]], [0.24, [204, 178, 104]], [0.12, [186, 160, 92]], [0.15, [212, 200, 162]], [0.06, [150, 124, 92]], [0.04, [196, 184, 80]]] },
    canopy: [[44, 68, 34], [54, 80, 40], [38, 58, 30], [64, 86, 44]],
    trees: [
      { geo: 'blob1', share: 0.88, size: [3.4, 7], tall: 0.85, hedge: 0.45, cols: [[52, 82, 38], [64, 94, 44], [44, 72, 34], [78, 100, 48]], ok: (x, z, h, sl, N, wood) => wood || N.hsh(Math.floor(x * 3), Math.floor(z * 3)) < 0.02 },
      { geo: 'blob1', share: 0.12, size: [4, 7.5], tall: 0.55, hedge: 0.5, cols: [[36, 56, 36], [44, 64, 40]], ok: (x, z, h, sl, N, wood) => !wood && Math.hypot(x - N.cx, z - N.cz) < 700 }   // cedars of Lebanon in the park: wide, flat, dark
    ],
    treeR: 1300,
    hamlets: [[-760, 640, 12, 70], [940, -560, 12, 70], [-1150, -950, 9, 55], [1300, 300, 8, 50], [200, -1250, 10, 60]],
    walls: [[168, 96, 72], [182, 110, 84], [204, 198, 186], [156, 88, 66]],
    roofs: [[112, 70, 56], [96, 64, 54], [88, 86, 90]]
  };

  /* ================= the far landscape (visual v2) =================
   * One continuous terrain round the map instead of a flat floor and a ring of low-poly hills: the ground outside starts at the
   * map's own edge heights (rivers that leave the map run on in a channel), then rolls out into the country of the world (cfg.hills).
   * One painted texture (base colour from height and slope, then fields, hedges, walls, woods and hamlets; denser near the map by a
   * warped mapping), low-poly trees and houses as instanced meshes. Colours are written in sRGB; the app linearises the scene. */
  function buildLand(world, T, cfg, opts) {
    opts = opts || {};
    const group = new T.Group(); group.name = cfg.name; let n = 0;
    const W = world.W, D = world.D, hm = world.hm, WY = world.WATER_Y;
    const small = !!(opts.isTouch || opts.low), R = cfg.R || 2600, cx = W / 2, cz = D / 2, SEED = cfg.seed || 7;
    const r = rng(SEED);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const hsh = (x, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(SEED, 1013904223); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const vn = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z); let fx = x - xi, fz = z - zi; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz); const a = hsh(xi, zi), b = hsh(xi + 1, zi), c = hsh(xi, zi + 1), d = hsh(xi + 1, zi + 1); return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz; };
    const fbm = (x, z, o) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < (o || 4); i++) { s += a * vn(x, z); t += a; x = x * 2.03 + 17.1; z = z * 2.03 + 3.7; a *= 0.5; } return s / t; };
    const N = { vn, fbm, smooth, hsh, clamp, WY, W, D, cx, cz };
    // the map's edge: ground height and water along the border (a few samples along it, wider further out)
    const edgeH = (x, z) => hm[clamp(Math.floor(x), 0, W - 1) + W * clamp(Math.floor(z), 0, D - 1)];
    function edge(x, z, d) {
      const qx = clamp(x, 0, W), qz = clamp(z, 0, D), tx = (qx === x) ? 1 : 0, tz = (qz === z) ? 1 : 0, s = Math.min(9, 0.6 + d * 0.04);
      let sum = 0, mx = -1e9, wet = 0;
      for (let i = -2; i <= 2; i++) {
        const sx = qx + tx * i * s, sz = qz + tz * i * s;
        const h = Math.max(edgeH(sx - 0.5, sz - 0.5), edgeH(sx + 0.5, sz - 0.5), edgeH(sx - 0.5, sz + 0.5), edgeH(sx + 0.5, sz + 0.5));
        sum += h; if (i === 0) mx = h; if (edgeH(sx, sz) < WY) wet += 0.2;
      }
      return { h: d < 3 ? mx : sum / 5, wet };
    }
    const BL = cfg.blend || 140, RL = cfg.riverLen || 700;
    function height(x, z) {
      const qx = clamp(x, 0, W), qz = clamp(z, 0, D), d = Math.hypot(x - qx, z - qz);
      const e = edge(x, z, d), hills = cfg.hills(x, z, d, N);
      let h = e.h + (hills - e.h) * smooth(0, BL, d);
      if (e.wet > 0) { const m = clamp(e.wet * 1.6, 0, 1) * (1 - smooth(RL * 0.6, RL, d)); h += (Math.min(h, WY - 1.3) - h) * m; }
      if (cfg.lakes) for (const L of cfg.lakes) { const q = Math.hypot((x - L[0]) / L[2], (z - L[1]) / L[3]); if (q < 1.25) h += (Math.min(h, WY - 3) - h) * (1 - smooth(0.85, 1.25, q)); }
      return h;
    }
    // texture mapping: separable warp, three times denser at the map than at the rim
    const K = 2, g = (s) => s * (1 + K) / (1 + K * Math.abs(s)), gi = (u) => u / (1 + K - K * Math.abs(u));
    const U = (x) => (g(clamp((x - cx) / R, -1, 1)) + 1) / 2, V = (z) => (g(clamp((z - cz) / R, -1, 1)) + 1) / 2;
    const UX = (u) => cx + gi(u * 2 - 1) * R, VZ = (v) => cz + gi(v * 2 - 1) * R;

    /* ---- the terrain mesh: grid lines on the map's edges, fine near the map, growing outwards ---- */
    function lines(lo, hi, fine) {
      const a = []; for (let v = lo; v < hi - 1e-6; v += fine) a.push(v); a.push(hi);
      const L = [], Rr = []; let s = fine, v = lo; while (v > lo - R) { s = Math.min(s * 1.12, cfg.maxCell || 150); v -= s; L.push(Math.max(v, cx - R)); if (v <= cx - R) break; }
      s = fine; v = hi; while (v < hi + R) { s = Math.min(s * 1.12, cfg.maxCell || 150); v += s; Rr.push(Math.min(v, cx + R)); if (v >= cx + R) break; }
      return L.reverse().concat(a, Rr);
    }
    const fine = small ? 4 : 2, XS = lines(0, W, fine), ZS = lines(0, D, fine);
    const nx = XS.length, nz = ZS.length, HT = new Float32Array(nx * nz);
    const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = XS[i], z = ZS[j], k = i + nx * j, inside = x > 0 && x < W && z > 0 && z < D;
      const h = inside ? (hm[clamp(Math.floor(x), 0, W - 1) + W * clamp(Math.floor(z), 0, D - 1)] - 3) : height(x, z);
      HT[k] = h; pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; uv[k * 2] = U(x); uv[k * 2 + 1] = 1 - V(z);
    }
    const idx = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      if (XS[i] >= 0 && XS[i + 1] <= W && ZS[j] >= 0 && ZS[j + 1] <= D) continue;   // under the map: no ground
      const a = i + nx * j, b = a + 1, c = a + nx, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const tg = new T.BufferGeometry();
    tg.setAttribute('position', new T.BufferAttribute(pos, 3)); tg.setAttribute('uv', new T.BufferAttribute(uv, 2));
    tg.setIndex(idx); tg.computeVertexNormals(); tg.computeBoundingSphere();

    /* ---- the painted ground ---- */
    const TS = small ? 1024 : 2048, cv = document.createElement('canvas'); cv.width = cv.height = TS;
    const x2 = cv.getContext('2d');
    const P = (x, z) => [U(x) * TS, V(z) * TS];
    {   // base colour from height, slope and noise (a coarse image, smoothed up)
      const BS = small ? 192 : 320, bc = document.createElement('canvas'); bc.width = bc.height = BS;
      const bx = bc.getContext('2d'), img = bx.createImageData(BS, BS);
      for (let j = 0; j < BS; j++) for (let i = 0; i < BS; i++) {
        const x = UX((i + 0.5) / BS), z = VZ((j + 0.5) / BS), h = height(x, z), e = 3;
        const sl = Math.hypot(height(x + e, z) - h, height(x, z + e) - h) / e;
        const c = cfg.ground(x, z, h, sl, N), o = (i + BS * j) * 4;
        img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
      }
      bx.putImageData(img, 0, 0); x2.imageSmoothingEnabled = true; x2.drawImage(bc, 0, 0, TS, TS);
    }
    const rgb = (c, k) => 'rgb(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k) + ')';
    const isWood = (x, z, h, sl) => cfg.wood ? cfg.wood(x, z, h, sl, N) : false;
    const farmable = (x, z) => { const h = height(x, z), sl = Math.abs(height(x + 6, z) - h) / 6 + Math.abs(height(x, z + 6) - h) / 6; return h > WY + 0.6 && sl < (cfg.farmSlope || 0.3) && !isWood(x, z, h, sl) && (!cfg.farm || cfg.farm(x, z, h, sl, N)); };
    const hedgeLines = [];
    if (cfg.fields) {   // the patchwork: a jittered, slightly turned grid of fields with hedges or dry-stone walls between
      const F = cfg.fields, cs = F.size, rot = F.rot || 0.3, co = Math.cos(rot), si = Math.sin(rot), M = Math.ceil(R * 1.45 / cs);
      const corner = (i, j) => { const ju = (hsh(i * 3 + 1, j * 7 + 2) - 0.5) * cs * 0.55, jv = (hsh(i * 5 + 3, j * 11 + 9) - 0.5) * cs * 0.55, u = i * cs + ju, v = j * cs * (F.aspect || 1.35) + jv; return [cx + u * co - v * si, cz + u * si + v * co]; };
      for (let j = -M; j < M; j++) for (let i = -M; i < M; i++) {
        const q = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)];
        const mx = (q[0][0] + q[2][0]) / 2, mz = (q[0][1] + q[2][1]) / 2;
        if (Math.abs(mx - cx) > R || Math.abs(mz - cz) > R) continue;
        if (mx > -cs * 0.3 && mx < W + cs * 0.3 && mz > -cs * 0.3 && mz < D + cs * 0.3) continue;
        if (!farmable(mx, mz)) continue;
        const pr = hsh(i + 911, j + 377); let acc = 0, col = F.kinds[0][1];
        for (const kk of F.kinds) { acc += kk[0]; if (pr < acc) { col = kk[1]; break; } }
        const k = 0.92 + hsh(i + 5, j + 51) * 0.16;
        x2.fillStyle = rgb(col, k); x2.beginPath(); q.forEach((p, n) => { const s = P(p[0], p[1]); if (n) x2.lineTo(s[0], s[1]); else x2.moveTo(s[0], s[1]); }); x2.closePath(); x2.fill();
        if (F.stripes && hsh(i + 71, j + 13) < F.stripes) {   // tramlines / mowing stripes
          x2.strokeStyle = rgb(col, k * 0.88); x2.lineWidth = Math.max(1, TS / 2048);
          for (let t = 0.15; t < 1; t += 0.17) { const a = [q[0][0] + (q[3][0] - q[0][0]) * t, q[0][1] + (q[3][1] - q[0][1]) * t], b = [q[1][0] + (q[2][0] - q[1][0]) * t, q[1][1] + (q[2][1] - q[1][1]) * t]; const sa = P(a[0], a[1]), sb = P(b[0], b[1]); x2.beginPath(); x2.moveTo(sa[0], sa[1]); x2.lineTo(sb[0], sb[1]); x2.stroke(); }
        }
        hedgeLines.push([q[0], q[1]], [q[1], q[2]]); if (!farmable(mx - cs * co, mz - cs * si)) hedgeLines.push([q[3], q[0]]); if (!farmable(mx + cs * si, mz - cs * co)) hedgeLines.push([q[2], q[3]]);
      }
      hedgeLines.forEach((L, n) => {
        const wall = F.wall && hsh(n, 7) < F.wall, a = P(L[0][0], L[0][1]), b = P(L[1][0], L[1][1]);
        x2.strokeStyle = rgb(wall ? F.wallCol : F.hedge, 0.9 + hsh(n, 3) * 0.2); x2.lineWidth = Math.max(1, (wall ? 1.2 : 2.2) * TS / 2048 * (1.6 - Math.min(1, Math.hypot(L[0][0] - cx, L[0][1] - cz) / R)));
        x2.beginPath(); x2.moveTo(a[0], a[1]); x2.lineTo(b[0], b[1]); x2.stroke();
      });
    }
    if (cfg.wood) {   // canopies: many small dabs where the woods are
      const dab = small ? 6000 : 16000;
      for (let i = 0; i < dab; i++) {
        const u = r(), v = r(), x = UX(u), z = VZ(v); if (x > -4 && x < W + 4 && z > -4 && z < D + 4) continue;
        const h = height(x, z); if (h < WY + 0.5 || !isWood(x, z, h, 0) || !isWood(x + 25, z, h, 0) || !isWood(x - 25, z, h, 0)) continue;
        const c = cfg.canopy[Math.floor(r() * cfg.canopy.length)], s = P(x, z), rad = Math.max(1, (3 + r() * 4) * TS / 2048 * (1 + K * (1 - Math.min(1, Math.hypot(x - cx, z - cz) / R))) * 0.6);
        x2.fillStyle = rgb(c, 0.8 + r() * 0.35); x2.beginPath(); x2.arc(s[0], s[1], rad, 0, 7); x2.fill();
      }
    }
    /* ---- trees (instanced): in the woods, along hedges, a few in the open ---- */
    const dummy = new T.Object3D(), col = new T.Color();
    const kinds = cfg.trees || [];
    const TN = Math.round((opts.low ? 500 : opts.isTouch ? 800 : 2800) * (cfg.treeMul || 1));
    kinds.forEach((kd) => {
      const geo = kd.geo === 'cone' ? new T.ConeGeometry(1, 2.8, 6, 1) : new T.IcosahedronGeometry(1, kd.geo === 'blob1' && !small ? 1 : 0);
      if (kd.geo === 'cone') geo.translate(0, 1.2, 0); else geo.scale(1, kd.tall || 0.85, 1);
      const cnt = Math.round(TN * kd.share), mesh = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ color: 0xffffff }), cnt);
      let k = 0, tries = 0;
      while (k < cnt && tries++ < cnt * 40) {
        let x, z;
        if (hedgeLines.length && r() < (kd.hedge || 0)) { const L = hedgeLines[Math.floor(r() * hedgeLines.length)], t = r(); x = L[0][0] + (L[1][0] - L[0][0]) * t; z = L[0][1] + (L[1][1] - L[0][1]) * t; }
        else { const a = r() * Math.PI * 2, dd = 8 + Math.pow(r(), 1.6) * (cfg.treeR || 1200); const qx = clamp(cx + Math.cos(a) * (dd + W / 2), -1e9, 1e9); x = qx; z = cz + Math.sin(a) * (dd + D / 2); }
        if (x > -3 && x < W + 3 && z > -3 && z < D + 3) continue;
        const h = height(x, z); if (h < WY + 0.6) continue;
        const sl = Math.abs(height(x + 4, z) - h) / 4;
        if (!kd.ok(x, z, h, sl, N, isWood(x, z, h, sl))) continue;
        const s = kd.size[0] + r() * (kd.size[1] - kd.size[0]);
        dummy.position.set(x, h + (kd.geo === 'cone' ? -0.3 : s * 0.55), z); dummy.rotation.set(0, r() * 6.28, 0); dummy.scale.set(s, s * (0.9 + r() * 0.3), s); dummy.updateMatrix();
        { const sp = P(x, z), rad = Math.max(1, s * 0.8 * TS / (2 * R) * (1 + K) / Math.pow(1 + K * Math.min(1, Math.hypot(x - cx, z - cz) / R), 2)); x2.fillStyle = 'rgba(20,32,14,0.45)'; x2.beginPath(); x2.arc(sp[0], sp[1], rad, 0, 7); x2.fill(); }   // contact shade under the tree
        mesh.setMatrixAt(k, dummy.matrix); col.setRGB(...kd.cols[Math.floor(r() * kd.cols.length)].map((v) => v / 255 * (0.85 + r() * 0.25))); mesh.setColorAt(k, col); k++;
      }
      mesh.count = k; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.frustumCulled = false; mesh.name = cfg.name + '-trees'; group.add(mesh); n++;
    });

    if (cfg.paint) cfg.paint(x2, P, N, height, r);
    const tex = new T.CanvasTexture(cv); tex.anisotropy = small ? 2 : 8;
    const groundMat = new T.MeshLambertMaterial({ map: tex });
    const ground = new T.Mesh(tg, groundMat); ground.receiveShadow = true; ground.name = cfg.name + '-ground'; group.add(ground); n++;

    /* ---- hamlets (instanced walls and roofs) ---- */
    if (cfg.hamlets && cfg.hamlets.length) {
      const list = [];
      cfg.hamlets.forEach((hm0) => {
        const [hx, hz, cnt, spread] = hm0, m = Math.round(cnt * (small ? 0.6 : 1));
        for (let i = 0, t = 0; i < m && t < m * 30; t++) {
          const a = r() * 6.28, dd = Math.sqrt(r()) * spread, x = cx + hx + Math.cos(a) * dd, z = cz + hz + Math.sin(a) * dd;
          const h = height(x, z); if (h < WY + 0.8) continue;
          const sl = Math.abs(height(x + 5, z) - h) / 5; if (sl > 0.35) continue;
          list.push([x, h, z, r() < 0.5 ? 0 : Math.PI / 2, 5 + r() * 4, 4 + r() * 2.5, 8 + r() * 8]); i++;
        }
      });
      const wallG = new T.BoxGeometry(1, 1, 1); wallG.translate(0, 0.5, 0);
      const roofG = new T.CylinderGeometry(1, 1, 1, 3, 1); roofG.rotateX(Math.PI / 2); roofG.rotateZ(Math.PI); roofG.translate(0, 0.5, 0);   // a gable prism along z: base 1.73 wide at y 0, ridge at y 1.5
      const wm = new T.InstancedMesh(wallG, new T.MeshLambertMaterial({ color: 0xffffff }), list.length), rm = new T.InstancedMesh(roofG, new T.MeshLambertMaterial({ color: 0xffffff }), list.length);
      list.forEach((b, i) => {
        const [x, h, z, ry, w, ht, L] = b;
        dummy.position.set(x, h - 0.6, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(w, ht + 0.6, L); dummy.updateMatrix(); wm.setMatrixAt(i, dummy.matrix);
        col.setRGB(...cfg.walls[Math.floor(r() * cfg.walls.length)].map((v) => v / 255 * (0.9 + r() * 0.15))); wm.setColorAt(i, col);
        dummy.position.set(x, h + ht, z); dummy.scale.set(w / 1.6, w * 0.42, L * 1.04); dummy.updateMatrix(); rm.setMatrixAt(i, dummy.matrix);
        col.setRGB(...cfg.roofs[Math.floor(r() * cfg.roofs.length)].map((v) => v / 255 * (0.9 + r() * 0.15))); rm.setColorAt(i, col);
      });
      [wm, rm].forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.frustumCulled = false; m.name = cfg.name + '-houses'; group.add(m); n++; });
    }
    return { group, n, height, tris: idx.length / 3 };
  }

  root.DAProps = { build };
})(window);
