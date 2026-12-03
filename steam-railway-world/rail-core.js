// The layout plan of the steam railway: lines, river, land heights. No drawing here, so it also runs in node for tests.
(function (root) {
  'use strict';
  const LAY = root.SteamRailLayout || require('./layout.js');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(ix, iz) { let h = (ix * 374761393 + iz * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    return lerp(lerp(hash(ix, iz), hash(ix + 1, iz), u), lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v);
  }
  const fbm = (x, z, o = 4) => { let a = 0.5, f = 1, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, z * f); n += a; a *= 0.5; f *= 2.03; } return s / n; };

  const SIZE = LAY.size;
  const CELL = 8;
  // closed Catmull-Rom through [x, y, z] points, sampled evenly by length
  function makeLine(id, pts, step = 0.25) {
    const n = pts.length, raw = [];
    const cr = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
    for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n];
      for (let k = 0; k < 40; k++) { const t = k / 40; raw.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), cr(a[2], b[2], c[2], d[2], t)]); }
    }
    const cum = [0];
    for (let i = 1; i <= raw.length; i++) { const p = raw[i % raw.length], q = raw[i - 1]; cum.push(cum[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); }
    const length = cum[raw.length], count = Math.round(length / step), S = [];
    let j = 0;
    for (let i = 0; i < count; i++) {
      const s = i / count * length;
      while (cum[j + 1] < s) j++;
      const t = (s - cum[j]) / (cum[j + 1] - cum[j]), p = raw[j], q = raw[(j + 1) % raw.length];
      S.push({ x: lerp(p[0], q[0], t), y: lerp(p[1], q[1], t), z: lerp(p[2], q[2], t), s });
    }
    for (let i = 0; i < count; i++) { const a = S[(i + count - 1) % count], b = S[(i + 1) % count], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; S[i].tx = (b.x - a.x) / l; S[i].tz = (b.z - a.z) / l; S[i].grade = (b.y - a.y) / l; }
    const line = { id, samples: S, length, step: length / count, grid: new Map() };
    S.forEach((p, i) => { const k = Math.floor(p.x / CELL) * 4096 + Math.floor(p.z / CELL); let c = line.grid.get(k); if (!c) line.grid.set(k, c = []); c.push(i); });
    // position and heading at any distance along the line
    line.at = (s, out = {}) => {
      s = ((s % length) + length) % length;
      const f = s / line.step, i = Math.floor(f) % count, t = f - Math.floor(f), a = S[i], b = S[(i + 1) % count];
      out.x = lerp(a.x, b.x, t); out.y = lerp(a.y, b.y, t); out.z = lerp(a.z, b.z, t); out.tx = lerp(a.tx, b.tx, t); out.tz = lerp(a.tz, b.tz, t); out.grade = lerp(a.grade, b.grade, t); out.i = i;
      return out;
    };
    return line;
  }
  // the nearest sample of a line to a point; exact within CELL of the line, { d: 99 } when the line is further off than that
  function nearest(line, x, z) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), S = line.samples; let best = 1e9, bi = -1;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = line.grid.get((cx + a) * 4096 + cz + b); if (c) for (const i of c) { const d = (S[i].x - x) ** 2 + (S[i].z - z) ** 2; if (d < best) { best = d; bi = i; } } }
    return bi < 0 ? { d: 99, i: 0 } : { d: Math.sqrt(best), i: bi };
  }

  const FLAT = { sidings: 1, roundhouse: 1, display: 1, museum: 1, coaling: 1, works: 1, pavilion: 1, hotel: 1, signalbox: 1, minirail: 1 };
  const PADS = LAY.places.concat(LAY.additions.places).filter(p => FLAT[p.type] && isFinite(p.x) && isFinite(p.z)).map(p => ({ x: p.x, z: p.z, r: p.r || 5 }));
  // heights for a line drawn without them: follow the land a little above it, eased along the line
  function withHeights(def) {
    if (def.pts.every(p => p.length > 2)) return def.pts.map(p => [p[0], p[2], p[1]]);
    if (def.y !== undefined) return def.pts.map(p => [p[0], def.y, p[1]]);
    let ys = def.pts.map(p => clamp(natural0(p[0], p[1]) + 0.5, 0.3, 9));
    for (let k = 0; k < 3; k++) ys = ys.map((y, i) => (ys[(i + ys.length - 1) % ys.length] + y * 2 + ys[(i + 1) % ys.length]) / 4);
    return def.pts.map((p, i) => [p[0], ys[i], p[1]]);
  }
  const RIVER = LAY.river;
  const river = (() => { const out = []; for (let i = 0; i < RIVER.length - 1; i++) for (let k = 0; k < 24; k++) { const t = k / 24; out.push({ x: lerp(RIVER[i][0], RIVER[i + 1][0], t), z: lerp(RIVER[i][1], RIVER[i + 1][1], t) }); } return out; })();
  // soften the river corners
  for (let pass = 0; pass < 12; pass++) for (let i = 1; i < river.length - 1; i++) { river[i].x = (river[i - 1].x + river[i].x * 2 + river[i + 1].x) / 4; }
  // A joined line leaves an existing line at its first node and comes back to that line at its last; the nodes between
  // are free points. The loop is closed along the line it left, so a train thrown onto it at the switch is back on its
  // own rails when it gets round: on that stretch the joined line is the other line, sample for sample.
  function joined(def, built) {
    const N = def.nodes, base = built.find(l => l.id === N[0].on && !l.joined); if (!base || N[N.length - 1].on !== N[0].on) return null;
    const ia = nearest(base, N[0].x, N[0].z).i, ib = nearest(base, N[N.length - 1].x, N[N.length - 1].z).i, n = base.samples.length, a = base.samples[ia], b = base.samples[ib];
    const back = (ia - ib + n) % n; if (back * base.step < 30 || nearest(base, N[0].x, N[0].z).d > 4 || nearest(base, N[N.length - 1].x, N[N.length - 1].z).d > 4) return null;
    const free = N.slice(1, -1).map(q => [q.x, 0, q.z]), pts = [[a.x, a.y, a.z]].concat(free, [[b.x, b.y, b.z]]);
    // the free points climb evenly from where the line leaves to where it comes back
    let tot = 0; const d = [0]; for (let k = 1; k < pts.length; k++) { tot += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][2] - pts[k - 1][2]); d.push(tot); }
    for (let k = 1; k < pts.length - 1; k++) pts[k][1] = lerp(a.y, b.y, d[k] / tot);
    const gap = Math.max(1, Math.round(4 / base.step)); for (let k = gap; k < back - gap / 2; k += gap) { const q = base.samples[(ib + k) % n]; pts.push([q.x, q.y, q.z]); }
    return { pts, base, ia, ib };
  }
  const lines = [];
  LAY.lines.forEach(def => {
    let j = null; if (def.nodes) { j = joined(def, lines); if (!j) return; }
    const l = makeLine(def.id, j ? j.pts : withHeights(def)); l.name = def.name; l.user = !!def.user; l.twin = def.twin; l.def = def;
    if (!j) { lines.push(l); return; }
    const base = j.base, S = l.samples, B = base.samples, b = B[j.ib];
    l.joined = true; l.thrown = !!(def.add && def.add.thrown); l.from = base; l.fromS = B[j.ia].s; l.backS = b.s;
    // where it is back on the other line's rails: from there to the end of the loop
    let kb = 0, best = 1e9; S.forEach((p, k) => { const dd = Math.hypot(p.x - b.x, p.z - b.z); if (k > 8 && dd < best) { best = dd; kb = k; } }); l.joinS = S[kb].s;
    // by distance along the line, not by the nearest rail: where the line crosses itself there are two decks
    const nB = B.length, span = ((l.fromS - l.backS) % base.length + base.length) % base.length;
    for (let k = kb; k < S.length; k++) { const p = S[k], q = B[(j.ib + Math.round((p.s - l.joinS) / (l.length - l.joinS) * span / base.step)) % nB], w = clamp(Math.min(p.s - l.joinS, l.length - p.s) / 6, 0, 1); p.shared = q; p.x = lerp(p.x, q.x, w); p.y = lerp(p.y, q.y, w); p.z = lerp(p.z, q.z, w); }
    lines.push(l);
  });
  // a joined line whose own line has gone, or has moved away from under its ends, is dropped rather than kept unseen
  { const lost = LAY.lines.filter(d => d.nodes && d.add && !lines.some(l => l.def === d)); lost.forEach(d => LAY.remove(d.add.id)); if (lost.length) LAY.save(); }
  function riverDist(x, z) { let best = 1e9; for (let i = 0; i < river.length; i += 2) { const d = (river[i].x - x) ** 2 + (river[i].z - z) ** 2; if (d < best) best = d; } return Math.sqrt(best); }
  const WATER = -0.55;

  // land before the railway is cut into it
  function natural0(x, z) {
    let h = 0.12 + fbm(x * 0.09 + 3, z * 0.09 + 7) * 0.5;
    const shelf = smooth(9, 0, z) * smooth(-30.5, -25, z) * smooth(51, 45, x) * smooth(-56, -50, x);
    h += shelf * (4.6 + fbm(x * 0.07, z * 0.07) * 1.6);
    const peak = (cx, cz, rx, rz, hh) => hh * Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
    const rough = 0.72 + fbm(x * 0.16 + 11, z * 0.16 + 5) * 0.56;
    h += (peak(-35, -21, 10, 8, 11) + peak(-25, -24, 8, 6, 6) + peak(-44, -12, 6, 6, 5)) * rough;
    h += (peak(44, -24, 8.5, 7.5, 9.5) + peak(38, -16, 5, 5, 3)) * rough;
    h += peak(-10, -10, 7, 5, 2.2) + peak(27, -15, 6, 5, 1.6);
    h += (fbm(x * 0.4, z * 0.4, 3) - 0.5) * 0.9 * smooth(2, 9, h);
    // the wider country round the old valley: rolling ground, four ranges, a lake, level ground at the flyover
    const out = Math.max(smooth(60, 80, Math.abs(x)), smooth(38, 52, Math.abs(z)));
    h += out * fbm(x * 0.035 + 20, z * 0.035 + 9, 3) * 1.1;
    h += (peak(-133, -6, 8, 13, 10) + peak(-98, -48, 13, 11, 12) + peak(-104, -40, 7, 6, 5) + peak(110, -64, 11, 9, 9.5) + peak(108, 62, 10, 9, 8) + peak(-88, 56, 9, 6, 3.5)) * rough;
    h += peak(116, 0, 6, 6, 2.4);
    h = lerp(h, -1.5, smooth(1, 0.35, ((x + 96) / 13) ** 2 + ((z - 12) / 9.5) ** 2));
    const f = LAY.flyover; h = lerp(h, -0.04, smooth(17, 9, Math.hypot(x - f.x, z - f.z)));
    // yards, sheds and halls stand on level ground
    for (const p of PADS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 7) h = lerp(h, 0.22, smooth(p.r + 7, p.r + 1, d)); }
    return h;
  }
  function natural(x, z) {
    return lerp(-1.3, natural0(x, z), smooth(1.6, 7.5, riverDist(x, z)));
  }
  // which stretches are tunnels and bridges
  const BRIDGES = LAY.bridges.map(b => { const o = Object.assign({}, b, { line: lines.findIndex(l => l.id === b.line) }); if (b.river) { let best = 1e9; for (const p of river) if (Math.abs(p.z - b.z) < best) { best = Math.abs(p.z - b.z); o.x = p.x; } } return o; });
  // a line the visitor laid gets a girder bridge wherever it meets the river
  lines.forEach((line, li) => { if (!line.user) return; const S = line.samples, n = S.length; let k = S.findIndex(p => riverDist(p.x, p.z) > 4); if (k < 0) return;
    for (let c = 0; c < n; c++) { const i = (k + c) % n; if (S[i].shared || riverDist(S[i].x, S[i].z) > 3.4) continue; let len = 0; while (len < n && !S[(i + len) % n].shared && riverDist(S[(i + len) % n].x, S[(i + len) % n].z) <= 3.4) len++; const m = S[(i + (len >> 1)) % n]; BRIDGES.push({ line: li, x: m.x, z: m.z, y: m.y, half: len * line.step / 2 + 2, kind: 'girder' }); c += len; } });
  lines.forEach((line, li) => {
    const S = line.samples, n = S.length;
    S.forEach(p => { p.nat = natural(p.x, p.z); p.kind = p.nat > p.y + 3.1 ? 'tunnel' : 'open'; });
    // the second track of a double line goes underground exactly where the first does
    const twin = line.twin && lines.find(l => l.id === line.twin);
    if (twin) S.forEach(p => { p.kind = twin.samples[nearest(twin, p.x, p.z).i].kind === 'tunnel' ? 'tunnel' : 'open'; });
    // drop tunnels too short to be worth a portal
    let i = 0;
    while (i < n) { if (S[i].kind !== 'tunnel') { i++; continue; } let j = i; while (j < n && S[j].kind === 'tunnel') j++; if ((j - i) * line.step < 6) for (let k = i; k < j; k++) S[k].kind = 'open'; i = j; }
    BRIDGES.filter(b => b.line === li).forEach(b => {
      let c = 0, bd = 1e9; S.forEach((p, i) => { const d = (p.x - b.x) ** 2 + (p.z - b.z) ** 2 + (b.y === undefined ? 0 : (p.y - b.y) ** 2 * 25); if (d < bd) { bd = d; c = i; } });
      const h = Math.round(b.half / line.step);
      b.i0 = (c - h + n) % n; b.i1 = (c + h) % n; b.c = c; b.count = 2 * h;
      for (let k = -h; k <= h; k++) S[(c + k + n) % n].kind = 'bridge';
    });
    // a joined line is the other line where it runs on its rails; that line builds the tunnel or the bridge there
    if (line.joined) S.forEach(p => { if (p.shared) p.kind = p.shared.kind === 'open' ? 'open' : 'lent'; });
    S.forEach(p => { p.gap = p.kind === 'bridge' || p.kind === 'lent'; });
    line.tunnels = [];
    for (let k = 0; k < n; k++) if (S[k].kind === 'tunnel' && S[(k + n - 1) % n].kind !== 'tunnel') { let j = k, c = 0; while (S[j % n].kind === 'tunnel' && c < n) { j++; c++; } line.tunnels.push({ i0: k, count: c }); }
    // how strongly the land is levelled to the track here: fades out towards portals and bridge ends
    const ramp = Math.round(1.5 / line.step);
    S.forEach((p, k) => { let w = p.kind === 'open' ? 1 : 0; if (w) for (let d = 1; d <= ramp; d++) { const a = S[(k + d) % n].kind, b = S[(k - d + n) % n].kind; if (a !== 'open' || b !== 'open') { w = (d - 1) / ramp; if (a === 'tunnel' || b === 'tunnel') p.portal = true; break; } } p.level = w; });
  });
  const BED = 0.34;                         // rail top sits this far above the levelled land
  function height(x, z) {
    let h = natural(x, z), hole = false, roofY = 0, roofK = 0;
    const cuts = [], caps = [];
    for (const line of lines) {
      const near = nearest(line, x, z);
      if (near.d > 7) continue;
      const p = line.samples[near.i], base = p.y - BED;
      if (p.kind === 'lent') continue;
      if (p.kind === 'tunnel') { const k = smooth(4, 2, near.d); if (k > roofK) { roofK = k; roofY = base + 3.3; } continue; }
      const side = Math.max(2.4, Math.abs(h - base) * 1.25 + 1.2);
      if (p.portal && near.d < 1.5) hole = true;
      if (p.kind === 'bridge' && near.d < 2.6) caps.push({ d: near.d, base });
      cuts.push({ d: near.d, w: smooth(1.25 + side, 1.25, near.d) * p.level, base });
    }
    // the nearer line has the last word where two run side by side
    cuts.sort((a, b) => b.d - a.d).forEach(c => { h = lerp(h, c.base, c.w); });
    if (roofK > 0) h = Math.max(h, lerp(h, roofY, roofK));
    // a bank never stands higher than the deck of a bridge that runs into it
    for (const c of caps) h = Math.min(h, lerp(h, c.base - 0.12, smooth(2.6, 1.5, c.d)));
    return { h, hole };
  }
  // village streets and the valley road; the road crosses the river on its own bridge
  const ROAD_BRIDGE = { x0: 3.5, x1: 17.5, z: 14, y: 0.62 };
  const ROADS = LAY.roads.map(r => { const S = []; for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5); for (let k = 0; k < n; k++) S.push({ x: lerp(a[0], b[0], k / n), z: lerp(a[1], b[1], k / n) }); } const e = r.pts[r.pts.length - 1]; S.push({ x: e[0], z: e[1] }); return { id: r.id, samples: S }; });
  function roadDist(x, z) { let best = 1e9; for (const r of ROADS) for (let i = 0; i < r.samples.length; i += 2) { const d = (r.samples[i].x - x) ** 2 + (r.samples[i].z - z) ** 2; if (d < best) best = d; } return Math.sqrt(best); }
  function roadY(x, z) { const b = ROAD_BRIDGE; if (Math.abs(z - b.z) < 1.2 && x > b.x0 - 2.5 && x < b.x1 + 2.5) { const t = smooth(b.x0 - 2.5, b.x0 + 1, x) * smooth(b.x1 + 2.5, b.x1 - 1, x); return lerp(height(x, z).h, b.y, t) + 0.05; } return height(x, z).h + 0.05; }
  // ground kept clear of houses and trees: [x, z, radius]
  const RESERVED = [[40, -3, 3.5]].concat(LAY.places.concat(LAY.additions.places).filter(p => p.r).map(p => [p.x, p.z, p.r]));
  const reserved = (x, z, pad = 0) => RESERVED.some(r => (r[0] - x) ** 2 + (r[1] - z) ** 2 < (r[2] + pad) ** 2);
  const api = { LAY, models: {}, natural0, ROADS, ROAD_BRIDGE, roadDist, roadY, RESERVED, reserved, clamp, smooth, lerp, rng, fbm, SIZE, lines, river, riverDist, natural, height, nearest, BRIDGES, WATER, BED };
  root.SteamRail = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
