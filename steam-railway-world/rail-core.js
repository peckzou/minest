// The layout plan of the steam railway: lines, river, land heights. No drawing here, so it also runs in node for tests.
(function (root) {
  'use strict';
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

  const SIZE = { x: 64, z: 40 };           // half extents of the table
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
    const line = { id, samples: S, length, step: length / count };
    // position and heading at any distance along the line
    line.at = (s, out = {}) => {
      s = ((s % length) + length) % length;
      const f = s / line.step, i = Math.floor(f) % count, t = f - Math.floor(f), a = S[i], b = S[(i + 1) % count];
      out.x = lerp(a.x, b.x, t); out.y = lerp(a.y, b.y, t); out.z = lerp(a.z, b.z, t); out.tx = lerp(a.tx, b.tx, t); out.tz = lerp(a.tz, b.tz, t); out.grade = lerp(a.grade, b.grade, t); out.i = i;
      return out;
    };
    return line;
  }
  function nearest(line, x, z, hint) {
    const S = line.samples; let best = 1e9, bi = 0;
    for (let i = 0; i < S.length; i += 4) { const d = (S[i].x - x) ** 2 + (S[i].z - z) ** 2; if (d < best) { best = d; bi = i; } }
    for (let i = bi - 4; i <= bi + 4; i++) { const k = (i + S.length) % S.length, d = (S[k].x - x) ** 2 + (S[k].z - z) ** 2; if (d < best) { best = d; bi = k; } }
    return { d: Math.sqrt(best), i: bi };
  }

  const MAIN = [[-52, 24], [-30, 28], [-6, 28], [12, 27.5], [34, 28], [53, 21], [57, 0], [52, -20], [35, -31], [12, -31], [-8, -31], [-30, -29.5], [-49, -25], [-58, -8], [-58, 8]].map(p => [p[0], 0.3, p[1]]);
  const HILL = [[-42, 11, 4.0], [-28, 2, 4.0], [-8, -2, 4.2], [14, -3, 4.6], [32, -6, 5.0], [43, -15, 5.4], [37, -25, 5.8], [22, -23, 6.0], [10, -21, 6.2], [-6, -19, 6.4], [-22, -17, 6.4], [-37, -13, 6.0], [-47, -4, 5.2], [-48, 5, 4.5]].map(p => [p[0], p[2], p[1]]);
  const lines = [makeLine('main', MAIN), makeLine('hill', HILL)];
  const RIVER = [[7, -44], [12, -31], [11, -21], [14, -9], [13, 2], [10, 14], [13, 27.5], [17, 44]];
  const river = (() => { const out = []; for (let i = 0; i < RIVER.length - 1; i++) for (let k = 0; k < 24; k++) { const t = k / 24; out.push({ x: lerp(RIVER[i][0], RIVER[i + 1][0], t), z: lerp(RIVER[i][1], RIVER[i + 1][1], t) }); } return out; })();
  // soften the river corners
  for (let pass = 0; pass < 12; pass++) for (let i = 1; i < river.length - 1; i++) { river[i].x = (river[i - 1].x + river[i].x * 2 + river[i + 1].x) / 4; }
  function riverDist(x, z) { let best = 1e9; for (let i = 0; i < river.length; i += 2) { const d = (river[i].x - x) ** 2 + (river[i].z - z) ** 2; if (d < best) best = d; } return Math.sqrt(best); }
  const WATER = -0.55;

  // land before the railway is cut into it
  function natural(x, z) {
    let h = 0.12 + fbm(x * 0.09 + 3, z * 0.09 + 7) * 0.5;
    const shelf = smooth(9, 0, z) * smooth(-30.5, -25, z) * smooth(51, 45, x) * smooth(-56, -50, x);
    h += shelf * (4.6 + fbm(x * 0.07, z * 0.07) * 1.6);
    const peak = (cx, cz, rx, rz, hh) => hh * Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
    const rough = 0.72 + fbm(x * 0.16 + 11, z * 0.16 + 5) * 0.56;
    h += (peak(-35, -21, 10, 8, 11) + peak(-25, -24, 8, 6, 6) + peak(-44, -12, 6, 6, 5)) * rough;
    h += (peak(44, -24, 8.5, 7.5, 9.5) + peak(38, -16, 5, 5, 3)) * rough;
    h += peak(-10, -10, 7, 5, 2.2) + peak(27, -15, 6, 5, 1.6);
    h += (fbm(x * 0.4, z * 0.4, 3) - 0.5) * 0.9 * smooth(2, 9, h);
    const rd = riverDist(x, z);
    h = lerp(-1.3, h, smooth(1.6, 7.5, rd));
    return h;
  }
  // which stretches are tunnels and bridges
  const BRIDGES = [
    { line: 0, x: 13, z: 27.5, half: 6.5, kind: 'truss' }, { line: 0, x: 12, z: -31, half: 5, kind: 'girder' },
    { line: 1, x: 14, z: -3, half: 10.5, kind: 'trestle' }, { line: 1, x: 10.4, z: -21, half: 10, kind: 'viaduct' }
  ];
  lines.forEach((line, li) => {
    const S = line.samples, n = S.length;
    S.forEach(p => { p.nat = natural(p.x, p.z); p.kind = p.nat > p.y + 3.1 ? 'tunnel' : 'open'; });
    // drop tunnels too short to be worth a portal
    let i = 0;
    while (i < n) { if (S[i].kind !== 'tunnel') { i++; continue; } let j = i; while (j < n && S[j].kind === 'tunnel') j++; if ((j - i) * line.step < 6) for (let k = i; k < j; k++) S[k].kind = 'open'; i = j; }
    BRIDGES.filter(b => b.line === li).forEach(b => {
      const c = nearest(line, b.x, b.z).i, h = Math.round(b.half / line.step);
      b.i0 = (c - h + n) % n; b.i1 = (c + h) % n; b.c = c; b.count = 2 * h;
      for (let k = -h; k <= h; k++) S[(c + k + n) % n].kind = 'bridge';
    });
    line.tunnels = [];
    for (let k = 0; k < n; k++) if (S[k].kind === 'tunnel' && S[(k + n - 1) % n].kind !== 'tunnel') { let j = k, c = 0; while (S[j % n].kind === 'tunnel' && c < n) { j++; c++; } line.tunnels.push({ i0: k, count: c }); }
    // how strongly the land is levelled to the track here: fades out towards portals and bridge ends
    const ramp = Math.round(1.5 / line.step);
    S.forEach((p, k) => { let w = p.kind === 'open' ? 1 : 0; if (w) for (let d = 1; d <= ramp; d++) { const a = S[(k + d) % n].kind, b = S[(k - d + n) % n].kind; if (a !== 'open' || b !== 'open') { w = (d - 1) / ramp; if (a === 'tunnel' || b === 'tunnel') p.portal = true; break; } } p.level = w; });
  });
  const BED = 0.34;                         // rail top sits this far above the levelled land
  function height(x, z) {
    let h = natural(x, z), hole = false, roofY = 0, roofK = 0;
    const cuts = [];
    for (const line of lines) {
      const near = nearest(line, x, z);
      if (near.d > 7) continue;
      const p = line.samples[near.i], base = p.y - BED;
      if (p.kind === 'tunnel') { const k = smooth(4, 2, near.d); if (k > roofK) { roofK = k; roofY = base + 3.3; } continue; }
      const side = Math.max(2.4, Math.abs(h - base) * 1.25 + 1.2);
      if (p.portal && near.d < 1.5) hole = true;
      cuts.push({ d: near.d, w: smooth(1.25 + side, 1.25, near.d) * p.level, base });
    }
    // the nearer line has the last word where two run side by side
    cuts.sort((a, b) => b.d - a.d).forEach(c => { h = lerp(h, c.base, c.w); });
    if (roofK > 0) h = Math.max(h, lerp(h, roofY, roofK));
    return { h, hole };
  }
  // village streets and the valley road; the road crosses the river on its own bridge
  const ROAD_BRIDGE = { x0: 3.5, x1: 17.5, z: 14, y: 0.62 };
  const ROADS = [
    { id: 'valley', pts: [[-36, 15], [-18, 15], [-4, 14], [3.5, 14], [17.5, 14], [24, 14.6], [34, 15.5], [45, 18]] },
    { id: 'station', pts: [[-18, 23], [-18, 8.5]] }, { id: 'back', pts: [[-28, 20.5], [-28, 9.5]] }, { id: 'chapel', pts: [[-9, 20.5], [-9, 9]] },
    { id: 'east', pts: [[34, 22.5], [34, 7.5]] }, { id: 'east2', pts: [[27, 21], [27, 10]] }, { id: 'high', pts: [[-7, -11.5], [9, -11]] }
  ].map(r => { const S = []; for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5); for (let k = 0; k < n; k++) S.push({ x: lerp(a[0], b[0], k / n), z: lerp(a[1], b[1], k / n) }); } const e = r.pts[r.pts.length - 1]; S.push({ x: e[0], z: e[1] }); return { id: r.id, samples: S }; });
  function roadDist(x, z) { let best = 1e9; for (const r of ROADS) for (let i = 0; i < r.samples.length; i += 2) { const d = (r.samples[i].x - x) ** 2 + (r.samples[i].z - z) ** 2; if (d < best) best = d; } return Math.sqrt(best); }
  function roadY(x, z) { const b = ROAD_BRIDGE; if (Math.abs(z - b.z) < 1.2 && x > b.x0 - 2.5 && x < b.x1 + 2.5) { const t = smooth(b.x0 - 2.5, b.x0 + 1, x) * smooth(b.x1 + 2.5, b.x1 - 1, x); return lerp(height(x, z).h, b.y, t) + 0.05; } return height(x, z).h + 0.05; }
  // ground kept clear of houses and trees: [x, z, radius]
  const RESERVED = [[-1.5, 19.5, 5.2], [47.5, 12.5, 7.5], [-30, -8, 4.5], [24.5, -12.5, 5], [-43, 17, 5.5], [40, -3, 3.5]];
  const reserved = (x, z, pad = 0) => RESERVED.some(r => (r[0] - x) ** 2 + (r[1] - z) ** 2 < (r[2] + pad) ** 2);
  const api = { ROADS, ROAD_BRIDGE, roadDist, roadY, RESERVED, reserved, clamp, smooth, lerp, rng, fbm, SIZE, lines, river, riverDist, natural, height, nearest, BRIDGES, WATER, BED };
  root.SteamRail = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
