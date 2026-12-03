/* Type Workshop 2.0 — the Westworld fabrication lab around the Print craft.
   The 1.0 PrintLetter still lays its white skeleton truss layer by layer on the bay; that printer is the core and nothing
   here may stand between it and the eye. Every piece is therefore behind the letters (z < -0.6), beside the bay, or above
   the bridge crane (y > 2.05). Left to right along the back of the console runs one line:
     material feed (polymer silos, mixer, header pipe) → ring scanner + two robot arms round the printer →
     overhead shuttle → culture pods where finished lattices cure.
   Root-local metres equal world metres; the lab unfolds only while the mode is `print`. */
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function installWestworldPrintRoom(ctx) {
  const { THREE, scene, M, std, mesh, B, C, reduce, activeMode, activity } = ctx;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t);
  const DECK = 0.78, CX = 0.12, BACK = -1.1;          // console deck top, centre of the print bay, the line's depth
  const WORK = { y0: 0.9, y1: 1.3, z: -0.47 };          // where the letters stand (0.14-scale sculpture on the workbed)

  const root = new THREE.Group(); root.name = 'westworld-print-room'; scene.add(root); root.visible = false;

  /* ── materials: white ceramic, black joints, milky polymer, clear glass; light is used sparingly so nothing blooms over the letters ── */
  const ceramic = std({ color: 0x7f878d, roughness: 0.5, metalness: 0.05, envMapIntensity: 0.3 });
  const joint = std({ color: 0x0d1013, roughness: 0.42, metalness: 0.55, envMapIntensity: 0.9 });
  const chrome = std({ color: 0x8a939a, roughness: 0.3, metalness: 0.9, envMapIntensity: 0.6 });
  const hose = std({ color: 0x1a1f24, roughness: 0.6, metalness: 0.2, envMapIntensity: 0.5 });
  const milk = std({ color: 0x8e9492, roughness: 0.4, metalness: 0, emissive: 0x3a3e40, emissiveIntensity: 0.3, envMapIntensity: 0.25 });
  const glass = std({ color: 0x7fa6b3, transparent: true, opacity: 0.13, roughness: 0.08, metalness: 0.1, envMapIntensity: 0.6, depthWrite: false, side: THREE.DoubleSide });
  const bath = std({ color: 0x8fa0a3, transparent: true, opacity: 0.3, roughness: 0.3, metalness: 0, emissive: 0x1c2a2e, emissiveIntensity: 0.3, envMapIntensity: 0.2, depthWrite: false });
  const bone = std({ color: 0xa9aba6, roughness: 0.6, metalness: 0, emissive: 0x4a4c48, emissiveIntensity: 0.3, envMapIntensity: 0.2 });
  const glowMat = (r, g, b, o = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), transparent: o < 1, opacity: o, depthWrite: o >= 1 });
  const lamp = glowMat(1.05, 1.2, 1.35);                 // the few small lights that are allowed to bloom
  const dim = glowMat(0.4, 0.55, 0.62);

  /* ── static geometry merged per material (as the page's own S / flushStatic) ── */
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), UP = V3(0, 1, 0);
  function batcher(parent) {
    const map = new Map();
    const put = (geo, mat) => { let a = map.get(mat); if (!a) map.set(mat, a = []); a.push(geo.index ? geo.toNonIndexed() : geo); return geo; };
    const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { geo.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s)); return put(geo, mat); };
    const rod = (a, b, r, mat, seg = 10) => { const d = b.clone().sub(a), l = Math.max(1e-4, d.length()), g = new THREE.CylinderGeometry(r, r, l, seg, 1);
      g.applyMatrix4(_m.compose(a.clone().add(b).multiplyScalar(0.5), _q.setFromUnitVectors(UP, d.normalize()), _s)); return put(g, mat); };
    const pipe = (pts, r, mat, seg = 40) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35), seg, r, 8, false), mat);
    const flush = () => { for (const [mat, geos] of map) { const g = mergeGeometries(geos, false); geos.forEach(x => x.dispose()); if (!g) continue; const m = new THREE.Mesh(g, mat); if (mat.transparent) m.renderOrder = 3; parent.add(m); } map.clear(); };
    return { add, rod, pipe, flush };
  }
  const S = batcher(root);
  const sphere = (r, seg = 14) => new THREE.SphereGeometry(r, seg, Math.max(6, seg >> 1));
  const torus = (R, r, seg = 72) => new THREE.TorusGeometry(R, r, 10, seg);

  /* ═════════ 1 · material feed: three polymer silos, a mixer, and the header pipe to the print cell ═════════ */
  const silos = [], SILO_X = [-3.08, -2.7, -2.32], HEAD_Y = 2.9, HEAD_Z = -1.27;
  SILO_X.forEach((x, i) => {
    S.add(C(0.17, 0.05, 28), joint, x, DECK + 0.025, BACK); S.add(C(0.15, 0.07, 28), ceramic, x, DECK + 0.085, BACK);
    S.add(C(0.135, 1.0, 28, 0.135), glass, x, DECK + 0.62, BACK);
    S.add(C(0.15, 0.06, 28), ceramic, x, DECK + 1.15, BACK); S.add(C(0.06, 0.07, 16), joint, x, DECK + 1.21, BACK);
    for (const a of [0.4, 2.5, 4.6]) S.rod(V3(x + Math.cos(a) * 0.148, DECK + 0.12, BACK + Math.sin(a) * 0.148), V3(x + Math.cos(a) * 0.148, DECK + 1.12, BACK + Math.sin(a) * 0.148), 0.007, chrome, 6);
    const fill = mesh(new THREE.CylinderGeometry(0.122, 0.122, 1, 24).translate(0, 0.5, 0), milk, root, x, DECK + 0.125, BACK);
    const gauge = mesh(B(0.012, 0.2, 0.012), dim, root, x + 0.1, DECK + 0.3, BACK + 0.125);
    silos.push({ fill, gauge, level: 0.62 + 0.1 * i, phase: i * 1.9 });
    // riser from the silo cap to the header on the wall
    S.pipe([V3(x, DECK + 1.24, BACK), V3(x, DECK + 1.5, BACK - 0.03), V3(x, HEAD_Y - 0.2, HEAD_Z + 0.03), V3(x + 0.12, HEAD_Y, HEAD_Z)], 0.02, ceramic, 24);
  });
  // mixer / dosing pump between the silos and the cell
  { const x = -1.82; S.add(B(0.34, 0.3, 0.26), ceramic, x, DECK + 0.15, BACK - 0.02); S.add(B(0.36, 0.03, 0.28), joint, x, DECK + 0.015, BACK - 0.02);
    S.add(C(0.07, 0.03, 24), joint, x - 0.06, DECK + 0.17, BACK + 0.115, Math.PI / 2); S.add(C(0.016, 0.26, 12), chrome, x + 0.1, DECK + 0.43, BACK - 0.02);
    S.add(B(0.1, 0.012, 0.004), lamp, x + 0.08, DECK + 0.24, BACK + 0.112);
    S.pipe([V3(SILO_X[2] + 0.17, DECK + 0.07, BACK), V3(-2.02, DECK + 0.07, BACK + 0.02), V3(x - 0.17, DECK + 0.1, BACK - 0.02)], 0.016, hose, 16);
    S.pipe([V3(x + 0.1, DECK + 0.56, BACK - 0.02), V3(x + 0.1, DECK + 1.3, BACK - 0.08), V3(x + 0.1, HEAD_Y - 0.25, HEAD_Z + 0.02), V3(x + 0.22, HEAD_Y, HEAD_Z)], 0.02, ceramic, 24); }
  S.rod(V3(SILO_X[0] + 0.1, HEAD_Y, HEAD_Z), V3(CX - 0.16, HEAD_Y, HEAD_Z), 0.028, ceramic, 12);
  for (let x = -2.9; x < CX - 0.3; x += 0.62) { S.add(C(0.036, 0.03, 12), joint, x, HEAD_Y, HEAD_Z, 0, 0, Math.PI / 2); S.add(B(0.02, 0.02, 0.07), joint, x, HEAD_Y, HEAD_Z - 0.045); }
  S.add(B(0.34, 0.16, 0.14), ceramic, CX, HEAD_Y, HEAD_Z + 0.01); S.add(B(0.36, 0.02, 0.15), joint, CX, HEAD_Y - 0.09, HEAD_Z + 0.01);
  const manifoldLight = mesh(B(0.2, 0.012, 0.004), lamp.clone(), root, CX, HEAD_Y + 0.02, HEAD_Z + 0.083);
  // polymer travelling along the header: a few beads that only move while a letter is being laid
  const beads = []; for (let i = 0; i < 7; i++) beads.push(mesh(sphere(0.034, 10), bone, root, 0, HEAD_Y, HEAD_Z));

  /* ═════════ 2 · ring scanner: a hoop standing behind the printer, a gimbal ring inside it, and a scan line on the back plane ═════════ */
  const HOOP = { x: CX, y: 1.7, z: -1.12, R: 0.68 };
  S.add(torus(HOOP.R, 0.024, 96), ceramic, HOOP.x, HOOP.y, HOOP.z);
  S.add(torus(HOOP.R + 0.03, 0.006, 96), joint, HOOP.x, HOOP.y, HOOP.z - 0.02);
  S.add(B(0.3, 0.05, 0.22), joint, HOOP.x, DECK + 0.025, HOOP.z); S.add(B(0.2, HOOP.y - HOOP.R - DECK - 0.07, 0.14), ceramic, HOOP.x, (HOOP.y - HOOP.R + DECK) / 2, HOOP.z);
  for (const sy of [-1, 1]) S.add(C(0.05, 0.09, 20), joint, HOOP.x, HOOP.y + sy * HOOP.R, HOOP.z);
  for (const sx of [-1, 1]) { S.add(B(0.06, 0.09, 0.07), joint, HOOP.x + sx * HOOP.R, HOOP.y, HOOP.z); S.rod(V3(HOOP.x + sx * (HOOP.R + 0.02), HOOP.y, HOOP.z - 0.03), V3(HOOP.x + sx * (HOOP.R + 0.02), HOOP.y, -1.34), 0.014, joint, 8); }
  S.pipe([V3(CX, HEAD_Y - 0.09, HEAD_Z + 0.02), V3(CX, HEAD_Y - 0.25, HOOP.z - 0.02), V3(CX, HOOP.y + HOOP.R + 0.05, HOOP.z)], 0.014, hose, 12);
  const gimbal = new THREE.Group(); gimbal.position.set(HOOP.x, HOOP.y, HOOP.z); root.add(gimbal);
  { const G = batcher(gimbal); G.add(torus(HOOP.R - 0.1, 0.011, 80), ceramic);
    for (const a of [0.45, Math.PI - 0.45, Math.PI + 0.9, -0.9]) { const r = HOOP.R - 0.1; G.add(B(0.05, 0.07, 0.05), joint, Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, a); G.add(B(0.012, 0.03, 0.006), lamp, Math.cos(a) * (r - 0.03), Math.sin(a) * (r - 0.03), 0.026, 0, 0, a); }
    G.flush(); }
  const runner = mesh(sphere(0.02, 10), lamp, root);                                         // the read head circling the hoop
  const scanMat = glowMat(0.6, 0.8, 0.95, 0.3); scanMat.depthWrite = false;
  const scanLine = mesh(B(1.3, 0.004, 0.004), scanMat, root, CX - 0.06, 1, WORK.z - 0.16);   // behind the letters: it marks the layer, never covers it

  /* ═════════ 3 · robot arms: two on the deck at the back corners of the bay, two hanging from a ceiling rail ═════════ */
  const _inv = new THREE.Matrix4(), _t = new THREE.Vector3();
  function makeArm({ x, y, z, hang = false, L1 = 0.66, L2 = 0.6, tool = 0.17, sensor = false }) {
    const mount = new THREE.Group(); mount.position.set(x, y, z); if (hang) mount.rotation.x = Math.PI; root.add(mount);
    const Bm = batcher(mount); Bm.add(C(0.12, 0.04, 28), joint, 0, 0.02, 0); Bm.add(C(0.095, 0.03, 28, 0.08), ceramic, 0, 0.055, 0); Bm.flush();
    const yaw = new THREE.Group(); yaw.position.y = 0.07; mount.add(yaw);
    const SH = 0.17, By = batcher(yaw); By.add(C(0.075, 0.1, 24, 0.062), ceramic, 0, 0.05, 0); By.add(B(0.05, 0.12, 0.2), ceramic, 0, 0.13, 0); By.add(C(0.062, 0.215, 22), joint, 0, SH, 0, Math.PI / 2); By.flush();
    const sh = new THREE.Group(); sh.position.y = SH; yaw.add(sh);
    const Bs = batcher(sh); Bs.add(C(0.04, L1, 16, 0.034), ceramic, L1 / 2, 0, 0, 0, 0, -Math.PI / 2); Bs.add(B(L1 * 0.5, 0.05, 0.1), ceramic, L1 * 0.3, 0, 0);
    Bs.rod(V3(0.06, 0.05, 0.035), V3(L1 - 0.05, 0.045, 0.035), 0.008, hose, 6); Bs.add(C(0.05, 0.17, 20), joint, L1, 0, 0, Math.PI / 2); Bs.flush();
    const el = new THREE.Group(); el.position.x = L1; sh.add(el);
    const Be = batcher(el); Be.add(C(0.032, L2, 16, 0.022), ceramic, L2 / 2, 0, 0, 0, 0, -Math.PI / 2); Be.rod(V3(0.05, 0.04, -0.028), V3(L2 - 0.04, 0.03, -0.028), 0.006, hose, 6); Be.add(sphere(0.036, 14), joint, L2, 0, 0); Be.flush();
    const wr = new THREE.Group(); wr.position.x = L2; el.add(wr);
    const Bw = batcher(wr); const tipMat = lamp.clone();
    if (sensor) { Bw.add(B(0.1, 0.07, 0.07), joint, 0.07, 0, 0); Bw.add(C(0.026, 0.03, 16), chrome, 0.13, 0, 0, 0, 0, Math.PI / 2); }
    else { Bw.add(C(0.024, 0.07, 14, 0.018), ceramic, 0.05, 0, 0, 0, 0, -Math.PI / 2); Bw.add(C(0.006, tool - 0.08, 8, 0.003), chrome, 0.08 + (tool - 0.08) / 2, 0, 0, 0, 0, -Math.PI / 2); }
    Bw.flush(); const tip = mesh(sensor ? torus(0.02, 0.004, 20) : sphere(0.008, 8), tipMat, wr, sensor ? 0.147 : tool, 0, 0, 0, sensor ? Math.PI / 2 : 0, 0);
    const arm = { mount, yaw, sh, el, wr, tipMat, target: V3(x, y + (hang ? -0.8 : 0.8), z + 0.2), aim: -1.2,
      solve() {   // two-link IK in the plane through the base; the tool keeps the absolute angle `aim`
        mount.updateMatrix(); _t.copy(arm.target).applyMatrix4(_inv.copy(mount.matrix).invert()); _t.y -= 0.07 + SH;
        yaw.rotation.y = Math.atan2(-_t.z, _t.x);
        const r = Math.hypot(_t.x, _t.z) - tool * Math.cos(arm.aim), h = _t.y - tool * Math.sin(arm.aim);
        const d = clamp(Math.hypot(r, h), Math.abs(L1 - L2) + 0.03, L1 + L2 - 0.02), phi = Math.atan2(h, r);
        const a1 = phi + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), rel = -(Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)));
        sh.rotation.z = a1; el.rotation.z = rel; wr.rotation.z = arm.aim - a1 - rel;
      } };
    return arm;
  }
  const ARM_Z = -1.06, RAIL = { y: 3.02, z: -0.68, x0: CX - 1.75, x1: CX + 1.75 };
  const deckArms = [makeArm({ x: CX - 1.2, y: DECK, z: ARM_Z }), makeArm({ x: CX + 1.2, y: DECK, z: ARM_Z })];
  for (const a of deckArms) { const x = a.mount.position.x; S.pipe([V3(CX + Math.sign(x - CX) * 0.15, HEAD_Y - 0.08, HEAD_Z + 0.03), V3(x * 0.7 + CX * 0.3, 2.55, HEAD_Z + 0.04), V3(x + Math.sign(x - CX) * 0.2, 1.5, -1.3), V3(x + Math.sign(x - CX) * 0.16, DECK + 0.08, ARM_Z - 0.1), V3(x + Math.sign(x - CX) * 0.05, DECK + 0.05, ARM_Z - 0.02)], 0.013, hose, 40); }
  // ceiling rail hung from the roof beam, with two carriages
  S.add(B(RAIL.x1 - RAIL.x0, 0.07, 0.1), ceramic, (RAIL.x0 + RAIL.x1) / 2, RAIL.y + 0.035, RAIL.z); S.add(B(RAIL.x1 - RAIL.x0 + 0.04, 0.012, 0.12), joint, (RAIL.x0 + RAIL.x1) / 2, RAIL.y - 0.004, RAIL.z);
  for (const x of [RAIL.x0 + 0.1, CX - 0.6, CX + 0.6, RAIL.x1 - 0.1]) S.add(B(0.05, 3.42 - RAIL.y - 0.07, 0.05), joint, x, (3.42 + RAIL.y + 0.07) / 2, RAIL.z);
  const hangArms = [makeArm({ x: CX - 0.95, y: RAIL.y - 0.01, z: RAIL.z, hang: true, L1: 0.5, L2: 0.46, sensor: true }), makeArm({ x: CX + 0.95, y: RAIL.y - 0.01, z: RAIL.z, hang: true, L1: 0.5, L2: 0.46, sensor: true })];
  hangArms.forEach((a, i) => { a.home = a.mount.position.x; a.side = i ? 1 : -1; });

  /* ═════════ 4 · culture pods: finished lattices cure in a milky bath ═════════ */
  const pods = [], POD_X = [1.98, 2.42, 2.86, 3.3];
  const latticeGeo = (() => { const g = [], bar = (a, b) => { const d = b.clone().sub(a), l = d.length(), c = new THREE.CylinderGeometry(0.006, 0.006, l, 5, 1); c.applyMatrix4(_m.compose(a.clone().add(b).multiplyScalar(0.5), _q.setFromUnitVectors(UP, d.normalize()), _s)); g.push(c.toNonIndexed()); };
    const w = 0.075, d = 0.035, n = 6, h = 0.075;   // the same truss the printer lays: decks joined by leaning struts
    for (let i = 0; i <= n; i++) { const y = (i - n / 2) * h, s = i % 2 ? 1 : -1; bar(V3(-w, y, d * s), V3(w, y, -d * s)); bar(V3(-w, y, -d * s), V3(-w, y, d * s)); bar(V3(w, y, -d * s), V3(w, y, d * s));
      if (i < n) { bar(V3(-w, y, d * s), V3(-w * 0.4, y + h, d * s)); bar(V3(w, y, -d * s), V3(w * 0.4, y + h, -d * s)); bar(V3(0, y, 0), V3(0, y + h, 0)); } }
    return mergeGeometries(g, false); })();
  POD_X.forEach((x, i) => {
    S.add(C(0.17, 0.05, 28), joint, x, DECK + 0.025, BACK); S.add(C(0.155, 0.06, 28), ceramic, x, DECK + 0.08, BACK);
    S.add(C(0.14, 0.78, 28), glass, x, DECK + 0.5, BACK); S.add(sphere(0.14, 24).scale(1, 0.55, 1), glass, x, DECK + 0.89, BACK);
    S.add(C(0.05, 0.05, 16), joint, x, DECK + 0.985, BACK); S.add(torus(0.146, 0.008, 40), chrome, x, DECK + 0.89, BACK, Math.PI / 2);
    mesh(C(0.128, 0.7, 24), bath, root, x, DECK + 0.47, BACK).renderOrder = 2;
    const spec = mesh(latticeGeo, bone, root, x, DECK + 0.48, BACK); spec.rotation.y = i * 0.9;
    const ring = mesh(torus(0.158, 0.006, 40), lamp.clone(), root, x, DECK + 0.118, BACK, Math.PI / 2);
    const bubbles = []; for (let k = 0; k < 3; k++) bubbles.push(mesh(sphere(0.009, 6), dim, root, x, DECK + 0.2, BACK));
    pods.push({ x, spec, ring, bubbles, phase: i * 1.37, fresh: 0 });
    if (i) S.pipe([V3(POD_X[i - 1] + 0.17, DECK + 0.06, BACK - 0.08), V3((POD_X[i - 1] + x) / 2, DECK + 0.045, BACK - 0.14), V3(x - 0.17, DECK + 0.06, BACK - 0.08)], 0.012, hose, 10);
  });

  /* ═════════ 5 · the line itself: an overhead shuttle carries each lattice from the print cell to a pod ═════════ */
  const TRACK = { y: 2.66, z: -1.25, x0: CX - 0.5, x1: POD_X[3] + 0.2 };
  S.add(B(TRACK.x1 - TRACK.x0, 0.06, 0.07), ceramic, (TRACK.x0 + TRACK.x1) / 2, TRACK.y, TRACK.z); S.add(B(TRACK.x1 - TRACK.x0, 0.012, 0.085), joint, (TRACK.x0 + TRACK.x1) / 2, TRACK.y - 0.036, TRACK.z);
  for (let x = TRACK.x0 + 0.15; x < TRACK.x1; x += 0.82) S.add(B(0.04, 0.05, 0.1), joint, x, TRACK.y, TRACK.z - 0.05);
  const shuttle = new THREE.Group(); shuttle.position.set(CX, TRACK.y - 0.04, TRACK.z + 0.02); root.add(shuttle);
  { const G = batcher(shuttle); G.add(B(0.2, 0.07, 0.12), ceramic, 0, -0.04, 0); G.add(B(0.21, 0.014, 0.125), joint, 0, -0.08, 0); G.add(B(0.05, 0.008, 0.004), lamp, 0, -0.04, 0.062); G.flush(); }
  const cable = mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 6).translate(0, -0.5, 0), chrome, shuttle, 0, -0.085, 0.05);
  const cradle = new THREE.Group(); shuttle.add(cradle); cradle.position.set(0, -0.3, 0.05);
  { const G = batcher(cradle); G.add(torus(0.07, 0.006, 28), chrome, 0, 0, 0, Math.PI / 2); G.add(C(0.012, 0.03, 8), joint, 0, 0.015, 0);
    for (const a of [0, 2.1, 4.2]) G.rod(V3(Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07), V3(Math.cos(a) * 0.05, -0.13, Math.sin(a) * 0.05), 0.004, chrome, 5); G.flush(); }
  const cargo = mesh(latticeGeo, bone, cradle, 0, -0.1, 0); cargo.scale.setScalar(0.42);
  // station beacons along the back edge: feed · scan · print · culture
  const beacons = [[-2.7, DECK + 1.26], [CX, HOOP.y + HOOP.R + 0.07], [CX - 1.2, DECK + 0.012], [CX + 1.2, DECK + 0.012], [2.64, DECK + 1.06]].map(([x, y], i) => {
    const b = mesh(i === 2 || i === 3 ? torus(0.128, 0.005, 40) : B(0.16, 0.01, 0.01), lamp.clone(), root, x, y, i === 1 ? HOOP.z + 0.05 : i === 2 || i === 3 ? ARM_Z : BACK + (i === 4 ? -0.16 : 0.16));
    if (i === 2 || i === 3) b.rotation.x = Math.PI / 2; return b; });
  S.rod(V3(POD_X[0] - 0.1, DECK + 1.06, BACK - 0.16), V3(POD_X[3] + 0.1, DECK + 1.06, BACK - 0.16), 0.012, ceramic, 8);
  for (const x of [POD_X[0] - 0.22, POD_X[3] + 0.22]) S.rod(V3(x, DECK, BACK - 0.16), V3(x, DECK + 1.06, BACK - 0.16), 0.012, ceramic, 8);
  S.rod(V3(POD_X[0] - 0.22, DECK + 1.06, BACK - 0.16), V3(POD_X[3] + 0.22, DECK + 1.06, BACK - 0.16), 0.012, ceramic, 8);
  S.flush();

  /* ── animation ── */
  const state = { open: 0, act: 0, flow: 0, cycle: 0, pod: 0, carried: false };
  const SHUTTLE_T = 11;       // seconds for one print-cell → pod → print-cell run
  const glow = (m, k) => m.color.setRGB(1.05 * k, 1.2 * k, 1.35 * k);
  function update(dt, time) {
    const on = activeMode() === 'print' ? 1 : 0; state.open += (on - state.open) * (1 - Math.exp(-dt * 4.8)); root.visible = state.open > 0.015; if (!root.visible) return;
    const o = sm(clamp(state.open, 0, 1)); root.scale.set(1, Math.max(0.02, o), 1);
    const a = activity ? activity() : 0; state.act += (a - state.act) * (1 - Math.exp(-dt * 3.2));
    const act = state.act, mo = reduce ? 0 : 1, t = reduce ? 0 : time;
    state.flow += dt * (0.12 + act * 0.9) * mo;

    // feed: the silos breathe and drain a little while printing; beads run down the header
    silos.forEach((s, i) => { const lv = s.level + 0.035 * Math.sin(t * 0.35 + s.phase) - 0.1 * act * (0.5 + 0.5 * Math.sin(t * 0.9 + s.phase)); s.fill.scale.y = clamp(lv, 0.2, 0.95); s.gauge.scale.y = 0.4 + 2.4 * clamp(lv, 0.2, 0.95); s.gauge.position.y = DECK + 0.13 + s.gauge.scale.y * 0.1; });
    const hx0 = SILO_X[0] + 0.2, hx1 = CX - 0.22;
    beads.forEach((b, i) => { const u = (state.flow * 0.5 + i / beads.length) % 1; b.position.x = lerp(hx0, hx1, u); b.visible = act > 0.04 || reduce; b.scale.setScalar(reduce ? 1 : clamp(act * 1.4, 0.01, 1) * (0.75 + 0.25 * Math.sin(u * 40))); });
    glow(manifoldLight.material, 0.35 + 0.65 * act * (0.6 + 0.4 * Math.sin(t * 9)));

    // scanner: the gimbal swings about its vertical axis (never further forward than the letters), a read head runs the hoop, the line marks the layer
    gimbal.rotation.y = Math.sin(t * (0.45 + act * 0.5)) * 0.62 * mo; gimbal.rotation.z = t * 0.12;
    const ra = t * (0.8 + act * 1.6) + 1; runner.position.set(HOOP.x + Math.cos(ra) * HOOP.R, HOOP.y + Math.sin(ra) * HOOP.R, HOOP.z + 0.03);
    const su = reduce ? 0.5 : 0.5 + 0.5 * Math.sin(t * (0.7 + act * 1.1)); scanLine.position.y = lerp(WORK.y0 + 0.01, WORK.y1, su); scanMat.opacity = 0.14 + 0.42 * act;

    // deck arms tend the letters from behind and above; idle they fold back to the wall
    deckArms.forEach((r, i) => { const side = i ? 1 : -1, bx = r.mount.position.x, ph = t * 0.9 + i * 2.4;
      const wx = CX + side * (0.34 + 0.24 * Math.sin(ph * 0.7)) , wy = WORK.y1 + 0.2 + 0.05 * Math.sin(ph * 5.5) * mo, wz = WORK.z - 0.22 + 0.05 * Math.sin(ph * 1.3);
      const px = bx - side * 0.3, py = DECK + 1.0 + 0.04 * Math.sin(ph * 0.5), pz = ARM_Z + 0.12;
      r.target.set(lerp(px, wx, act), lerp(py, wy, act), lerp(pz, wz, act)); r.aim = lerp(-0.5, -1.25, act); r.solve(); glow(r.tipMat, 0.25 + act * (0.75 + 0.25 * Math.sin(ph * 11))); });
    // ceiling arms ride the rail above the crane and watch the cell
    hangArms.forEach((r, i) => { const ph = t * 0.33 + i * 3.1; r.mount.position.x = r.home + 0.3 * Math.sin(ph) * mo;
      r.target.set(CX + r.side * (0.42 + 0.14 * Math.sin(ph * 1.7)), lerp(2.42, 2.2, act) + 0.04 * Math.sin(ph * 2.3), -0.86 + 0.05 * Math.sin(ph * 1.1)); r.aim = -1.35; r.solve(); glow(r.tipMat, 0.4 + 0.6 * act); });

    // shuttle: lift a lattice at the cell, carry it along the track, lower it over the next pod, come back empty
    if (!reduce) state.cycle += dt / SHUTTLE_T; if (state.cycle >= 1) { state.cycle -= 1; state.pod = (state.pod + 1) % pods.length; }
    const c = reduce ? 0.3 : state.cycle, P = pods[state.pod], x0 = CX + 0.35, k = c < 0.12 ? 0 : c < 0.45 ? sm((c - 0.12) / 0.33) : c < 0.62 ? 1 : c < 0.95 ? 1 - sm((c - 0.62) / 0.33) : 0;
    shuttle.position.x = lerp(x0, P.x, k);
    const drop = c < 0.12 ? 0.18 * (1 - sm(c / 0.12)) : c >= 0.45 && c < 0.62 ? 0.5 * Math.sin(Math.PI * (c - 0.45) / 0.17) : 0;
    cradle.position.y = -0.22 - drop; cable.scale.y = 0.14 + drop; cargo.visible = c < 0.535; cargo.rotation.y = t * 0.6;
    if (c >= 0.535 && c < 0.62) P.fresh = 1;
    pods.forEach((p, i) => { p.fresh = Math.max(0, p.fresh - dt * 0.25); p.spec.rotation.y += dt * (0.25 + p.fresh * 1.2) * mo; p.spec.position.y = DECK + 0.48 + 0.035 * Math.sin(t * 0.6 + p.phase);
      glow(p.ring.material, 0.3 + 0.7 * p.fresh + 0.08 * Math.sin(t * 1.5 + p.phase));
      p.bubbles.forEach((b, j) => { const u = (t * (0.11 + 0.03 * j) + p.phase * 0.37 + j * 0.31) % 1; b.position.set(p.x + 0.07 * Math.sin(j * 2.2 + p.phase + u * 5), DECK + 0.16 + u * 0.62, BACK + 0.07 * Math.cos(j * 1.7 + p.phase)); b.visible = !reduce; }); });

    // beacons chase down the line while it runs
    beacons.forEach((b, i) => { const st = i < 2 ? i : i < 4 ? 2 : 3, w = 0.5 + 0.5 * Math.sin(t * 2.2 - st * 1.3); glow(b.material, 0.22 + act * 0.78 * w + (st === 3 ? 0.5 * P.fresh : 0)); });
  }
  return { root, state, update };
}
