// Surfaces of the steam railway: every material gets a relief, a mottled colour and an uneven sheen
// drawn across it in its own space (no UVs needed), so brick reads as brick and iron as iron.
(function () {
  'use strict';
  const T = window.THREE, N = 256;
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t), mod = (a, n) => ((a % n) + n) % n, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), step = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  // value noise that repeats every `p` cells; u, v in 0..1
  function noise(u, v, p, seed) { const x = u * p, y = v * p, ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy), g = (a, b) => hash(mod(a, p), mod(b, p), seed); return (g(ix, iy) * (1 - fx) + g(ix + 1, iy) * fx) * (1 - fy) + (g(ix, iy + 1) * (1 - fx) + g(ix + 1, iy + 1) * fx) * fy; }
  function fbm(u, v, p, seed, oct = 4) { let a = 0.5, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * noise(u, v, p << i, seed + i * 7); n += a; a *= 0.5; } return s / n; }
  // distance to the nearest of one point per cell, repeating; returns [nearest, second, id]
  function cells(u, v, p, seed) { const x = u * p, y = v * p, ix = Math.floor(x), iy = Math.floor(y); let d1 = 9, d2 = 9, id = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = ix + i, cy = iy + j, a = mod(cx, p), b = mod(cy, p), px = cx + 0.15 + 0.7 * hash(a, b, seed), py = cy + 0.15 + 0.7 * hash(a, b, seed + 1), d = Math.hypot(px - x, py - y); if (d < d1) { d2 = d1; d1 = d; id = hash(a, b, seed + 2); } else if (d < d2) d2 = d; } return [d1, d2, id]; }

  // each kind: f(u, v) -> [height 0..1, colour multiplier, roughness offset]; size = world units per repeat; depth = relief in world units
  const KINDS = {
    rough: { size: 1.4, depth: 0.02, f: (u, v) => { const n = fbm(u, v, 8, 1, 5); return [n, 0.86 + n * 0.28, (n - 0.5) * 0.3]; } },
    plaster: { size: 1.6, depth: 0.012, f: (u, v) => { const n = fbm(u, v, 6, 3, 5), fine = noise(u, v, 96, 5), st = fbm(u, v * 0.25, 16, 8, 2); return [n * 0.6 + fine * 0.4, 0.9 + n * 0.14 + (st - 0.5) * 0.12, (fine - 0.5) * 0.25]; } },
    brick: { size: 1.3, depth: 0.03, f: (u, v) => { const rows = 10, cols = 4, r = Math.floor(v * rows), x = u * cols + (r % 2) * 0.5, c = Math.floor(x), fx = x - c, fy = v * rows - r, e = Math.min(fx, 1 - fx) * 0.25 * rows / cols * 4, edge = Math.min(e * 2.2, fy, 1 - fy), face = step(0.05, 0.16, edge), id = hash(mod(c, cols), r, 11), n = fbm(u, v, 32, 13, 3); return [face * (0.75 + id * 0.25) + n * 0.12, face ? (0.74 + id * 0.42 + (n - 0.5) * 0.2) * face + 1.28 * (1 - face) : 1.28, (1 - face) * 0.2 + (n - 0.5) * 0.3]; } },
    stone: { size: 2.2, depth: 0.05, f: (u, v) => { const rows = 6, r = Math.floor(v * rows), cols = 3, x = u * cols + hash(r, 0, 21) * 0.8, c = Math.floor(x), fx = x - c, fy = v * rows - r, edge = Math.min(Math.min(fx, 1 - fx) * 1.6, fy, 1 - fy), face = step(0.03, 0.14, edge), id = hash(mod(c, cols), r, 23), n = fbm(u, v, 12, 25, 5); return [face * (0.6 + id * 0.25) + n * 0.3, (0.78 + id * 0.36 + (n - 0.5) * 0.3) * (0.62 + 0.38 * face), (n - 0.5) * 0.3]; } },
    wood: { size: 1.2, depth: 0.018, f: (u, v) => { const rows = 6, r = Math.floor(v * rows), fy = v * rows - r, gap = step(0.0, 0.1, Math.min(fy, 1 - fy)), id = hash(r, 3, 31), uu = mod(u + id, 1), grain = fbm(uu * 0.5, v * 6, 8, 33 + r, 4), fine = noise(uu, v, 128, 35), end = step(0.0, 0.012, Math.abs(mod(u + id * 3.1, 1) - 0.5)); const g = gap * end; return [g * (0.7 + grain * 0.3), (0.76 + id * 0.3 + (grain - 0.5) * 0.5 + (fine - 0.5) * 0.1) * (0.55 + 0.45 * g), (grain - 0.5) * 0.4]; } },
    shingle: { size: 1.1, depth: 0.035, f: (u, v) => { const rows = 8, r = Math.floor(v * rows), cols = 6, x = u * cols + (r % 2) * 0.5, c = Math.floor(x), fx = x - c, fy = v * rows - r, id = hash(mod(c, cols), r, 41), side = step(0.0, 0.08, Math.min(fx, 1 - fx)), n = fbm(u, v, 24, 43, 3); return [(1 - fy) * side * (0.8 + id * 0.2) + n * 0.1, (0.78 + id * 0.34 + (n - 0.5) * 0.2) * (0.7 + 0.3 * side) * (0.82 + 0.18 * (1 - fy)), (id - 0.5) * 0.3]; } },
    plate: { size: 1.8, depth: 0.012, f: (u, v) => { const px = mod(u * 2, 1), py = mod(v * 2, 1), ex = Math.min(px, 1 - px), ey = Math.min(py, 1 - py), seam = step(0.0, 0.02, Math.min(ex, ey)), rx = mod(px * 8 + 0.5, 1) - 0.5, ry = mod(py * 8 + 0.5, 1) - 0.5, onRow = (ey < 0.075 && ey > 0.02) || (ex < 0.075 && ex > 0.02), rd = onRow ? Math.hypot(ey < 0.075 ? rx / 8 : ex - 0.047, ey < 0.075 ? ey - 0.047 : ry / 8) : 1, rivet = 1 - step(0.008, 0.02, rd), n = fbm(u, v, 8, 51, 5), streak = fbm(u * 1, v * 0.12, 32, 53, 3), id = hash(Math.floor(u * 2), Math.floor(v * 2), 55); return [seam * 0.5 + rivet * 0.5 + n * 0.08, (0.8 + n * 0.3 + (streak - 0.5) * 0.35 + (id - 0.5) * 0.1) * (0.6 + 0.4 * seam), (n - 0.5) * 0.5 + (streak - 0.5) * 0.4]; } },
    paint: { size: 2.0, depth: 0.004, f: (u, v) => { const n = fbm(u, v, 6, 61, 5), fine = noise(u, v, 128, 63), streak = fbm(u, v * 0.1, 48, 65, 3); return [n * 0.5 + fine * 0.5, 0.86 + n * 0.16 + (streak - 0.5) * 0.24, (n - 0.5) * 0.45 + (streak - 0.5) * 0.35]; } },
    polish: { size: 0.8, depth: 0.002, f: (u, v) => { const sc = fbm(u * 0.05, v, 64, 71, 3), n = fbm(u, v, 6, 73, 4); return [sc, 0.84 + n * 0.3, (sc - 0.5) * 0.35 + (n - 0.5) * 0.4]; } },
    leaf: { size: 1.1, depth: 0.09, f: (u, v) => { const c = cells(u, v, 9, 81), c2 = cells(u, v, 22, 85), n = fbm(u, v, 8, 83, 3), lump = 1 - clamp(c[0] * 1.3, 0, 1), tw = 1 - clamp(c2[0] * 1.4, 0, 1); return [lump * 0.65 + tw * 0.35, 0.55 + lump * 0.4 + tw * 0.3 + (c[2] - 0.5) * 0.25 + (n - 0.5) * 0.15, (c[2] - 0.5) * 0.2]; } },
    rock: { size: 3.2, depth: 0.14, f: (u, v) => { const n = fbm(u, v, 5, 91, 6), rid = 1 - Math.abs(fbm(u, v * 2, 6, 93, 5) * 2 - 1), strata = noise(u * 0.2, v, 14, 95), crack = step(0.0, 0.07, Math.abs(fbm(u * 1.5, v, 3, 97, 3) - 0.5)); return [(rid * 0.5 + n * 0.5) * (0.5 + 0.5 * crack), (0.72 + n * 0.34 + (strata - 0.5) * 0.3) * (0.6 + 0.4 * crack), (n - 0.5) * 0.3]; } },
    coal: { size: 0.7, depth: 0.06, f: (u, v) => { const c = cells(u, v, 10, 101); return [1 - clamp(c[0] * 1.4, 0, 1), 0.5 + c[2] * 1.3, -c[2] * 0.6]; } },
    gravel: { size: 0.9, depth: 0.05, f: (u, v) => { const c = cells(u, v, 22, 111), n = fbm(u, v, 6, 113, 3); return [1 - clamp(c[0] * 1.5, 0, 1), (0.62 + c[2] * 0.7) * (0.75 + 0.25 * step(0.0, 0.12, c[1] - c[0])) * (0.9 + n * 0.2), (c[2] - 0.5) * 0.2]; } },
    grass: { size: 2.4, depth: 0.06, f: (u, v) => { const n = fbm(u, v, 6, 121, 5), c = cells(u, v, 26, 123), tuft = 1 - clamp(c[0] * 1.3, 0, 1), fine = noise(u, v, 128, 125); return [tuft * 0.6 + n * 0.4, 0.74 + tuft * 0.22 + n * 0.22 + (fine - 0.5) * 0.16 + (c[2] - 0.5) * 0.14, (n - 0.5) * 0.2]; } }
  };
  const cache = {};
  function texture(kind) {
    if (cache[kind]) return cache[kind];
    const K = KINDS[kind], H = new Float32Array(N * N), d = new Uint8Array(N * N * 4), C = new Float32Array(N * N), Rg = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = K.f((x + 0.5) / N, (y + 0.5) / N); H[y * N + x] = r[0]; C[y * N + x] = r[1]; Rg[y * N + x] = r[2]; }
    let gmax = 1e-6; const G = new Float32Array(N * N * 2);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, gx = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * N / 2, gy = (H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]) * N / 2; G[k * 2] = gx; G[k * 2 + 1] = gy; gmax = Math.max(gmax, Math.abs(gx), Math.abs(gy)); }
    gmax = Math.min(gmax, 24);
    for (let k = 0; k < N * N; k++) { d[k * 4] = clamp(128 + G[k * 2] / gmax * 127, 0, 255); d[k * 4 + 1] = clamp(128 + G[k * 2 + 1] / gmax * 127, 0, 255); d[k * 4 + 2] = clamp(C[k] * 127.5, 0, 255); d[k * 4 + 3] = clamp(128 + Rg[k] * 255, 0, 255); }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return (cache[kind] = { tex: t, slope: gmax * K.depth / K.size, size: K.size });
  }
  let macroTex = null;
  function macro() { if (macroTex) return macroTex; const d = new Uint8Array(128 * 128 * 4); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const k = (y * 128 + x) * 4, u = x / 128, v = y / 128; d[k] = fbm(u, v, 4, 201, 5) * 255; d[k + 1] = fbm(u, v, 5, 203, 4) * 255; d[k + 2] = fbm(u, v * 0.2, 24, 205, 3) * 255; d[k + 3] = 255; } macroTex = new T.DataTexture(d, 128, 128, T.RGBAFormat); macroTex.wrapS = macroTex.wrapT = T.RepeatWrapping; macroTex.magFilter = T.LinearFilter; macroTex.minFilter = T.LinearMipmapLinearFilter; macroTex.generateMipmaps = true; macroTex.needsUpdate = true; return macroTex; }

  // `lite` (set by the page for small screens and GPUs with few varyings) keeps colour and roughness and drops the relief, which needs three more varyings
  const api = { lite: false };
  const VERT_HEAD = 'varying vec3 vSP; varying vec3 vSN;\n#ifdef SURF_RELIEF\n varying mat3 vSM;\n#endif\n';
  const VERT_BODY = '\n#ifdef USE_INSTANCING\n vSP = (instanceMatrix * vec4(transformed, 1.0)).xyz; vSN = normalize(mat3(instanceMatrix) * objectNormal);\n #ifdef SURF_RELIEF\n vSM = normalMatrix * mat3(instanceMatrix);\n #endif\n#else\n vSP = transformed * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); vSN = objectNormal;\n #ifdef SURF_RELIEF\n vSM = normalMatrix;\n #endif\n#endif\n';
  const FRAG_HEAD = 'varying vec3 vSP; varying vec3 vSN;\n#ifdef SURF_RELIEF\n varying mat3 vSM;\n#endif\n uniform sampler2D sTex; uniform sampler2D sMacro; uniform vec4 sAmt; uniform vec2 sDim;\n';
  const FRAG_MAP = '\n vec3 sW = pow(abs(normalize(vSN)), vec3(6.0)); sW /= (sW.x + sW.y + sW.z); vec3 sQ = vSP / sDim.x;\n vec4 sX = texture2D(sTex, sQ.zy), sY = texture2D(sTex, sQ.xz), sZ = texture2D(sTex, sQ.xy);\n vec4 sD = sX * sW.x + sY * sW.y + sZ * sW.z;\n vec3 sG = (vec3(0.0, sX.g, sX.r) - vec3(0.0, 0.5, 0.5)) * sW.x + (vec3(sY.r, 0.0, sY.g) - vec3(0.5, 0.0, 0.5)) * sW.y + (vec3(sZ.r, sZ.g, 0.0) - vec3(0.5, 0.5, 0.0)) * sW.z;\n vec3 sP = vSP * 0.045; vec4 sL = texture2D(sMacro, sP.xz + sP.y * vec2(0.31, 0.17));\n diffuseColor.rgb *= mix(1.0, sD.b * 2.0, sAmt.x) * (1.0 + (sL.r - 0.5) * sAmt.w + (sL.b - 0.5) * sAmt.w * 0.7);\n';
  const FRAG_ROUGH = '\n roughnessFactor = clamp(roughnessFactor + (sD.a - 0.5) * sAmt.z + (sL.g - 0.5) * sAmt.z * 0.6, 0.05, 1.0);\n';
  const FRAG_NORMAL = '\n#ifdef SURF_RELIEF\n normal = normalize(normal - (vSM * sG) * (sAmt.y * sDim.y * (gl_FrontFacing ? 1.0 : -1.0)));\n#endif\n';
  function patch(shader) {
    const s = this.userData.surface, t = texture(s.kind);
    shader.uniforms.sTex = { value: t.tex }; shader.uniforms.sMacro = { value: macro() };
    shader.uniforms.sAmt = { value: new T.Vector4(s.colour, s.bump * 2 * t.slope, s.rough, s.macro) }; shader.uniforms.sDim = { value: new T.Vector2(t.size * s.scale, 1 / s.scale) };
    const head = api.lite ? '' : '#define SURF_RELIEF\n';
    shader.vertexShader = head + VERT_HEAD + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + VERT_BODY);
    shader.fragmentShader = head + FRAG_HEAD + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>' + FRAG_MAP).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + FRAG_ROUGH).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + FRAG_NORMAL);
  }
  // give a standard material the surface of `kind`
  function apply(m, kind, o) {
    if (!KINDS[kind]) return m;
    m.userData.surface = Object.assign({ kind, colour: 1, bump: 1, rough: 1, macro: 0.22, scale: 1 }, o);
    m.onBeforeCompile = patch; m.customProgramCacheKey = () => 'rail-surface' + (api.lite ? '-lite' : '');
    return m;
  }
  // what a plain colour is most likely made of
  const hsl = { h: 0, s: 0, l: 0 }, col = new T.Color();
  function guess(color, rough, metal, extra) {
    if (extra && (extra.emissive !== undefined || extra.transparent)) return null;
    col.set(color).getHSL(hsl); const h = hsl.h * 360, s = hsl.s, l = hsl.l;
    if (extra && extra.flatShading) return l < 0.12 ? 'coal' : h > 70 && h < 170 ? 'leaf' : 'rock';
    if (metal >= 0.8) return 'polish';
    if (metal >= 0.25) return 'plate';
    if (s < 0.14) return l < 0.2 ? 'paint' : l < 0.42 ? 'shingle' : rough >= 0.9 ? 'stone' : 'plaster';
    if (h < 20 || h > 345) return rough < 0.75 ? 'paint' : l < 0.3 ? 'shingle' : 'brick';
    if (h < 48) return l >= 0.6 ? 'plaster' : rough < 0.5 ? 'paint' : 'wood';
    if (h > 180 && h < 260 && s < 0.32 && rough >= 0.7) return 'shingle';
    if (rough <= 0.75) return 'paint';
    return 'rough';
  }
  window.SteamRailSurface = Object.assign(api, { KINDS, apply, guess, texture });
})();
