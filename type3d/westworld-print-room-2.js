/* Type Workshop 2.0 — room-scale Westworld fabrication cell.
   The 1.0 PrintLetter still lays its white skeleton truss layer by layer. This surrounds that process with the room it
   belongs in: scanning hoops, material towers, articulated service arms, a full-width gantry and an assembly floor.
   It unfolds only for `print`; no second tiny model is placed on the desk. */
export function installWestworldPrintRoom(ctx) {
  const { THREE, scene, M, std, mesh, B, C, reduce, activeMode, activity } = ctx;
  const root = new THREE.Group(); scene.add(root); root.visible = false;
  const cyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 1.2, 1.8), transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
  const white = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.4, 2.6) });
  const dark = std({ color: 0x101a22, metalness: 0.88, roughness: 0.23, envMapIntensity: 1.15 });
  const arms = [], scanRings = [], feeds = [];
  // A 7.2m production floor surrounding the existing central transformation bay.
  mesh(B(7.2, 0.045, 2.55), dark, root, 0.25, 0.035, -0.3);
  for (const z of [-1.36, 0.78]) { const rail = mesh(B(7.05, 0.026, 0.045), cyan, root, 0.25, 0.07, z); rail.renderOrder = 2; }
  for (let i = 0; i < 3; i++) {
    const ring = mesh(new THREE.TorusGeometry(1, 0.012, 8, 96), cyan.clone(), root, 0.12, 1.2 + i * 0.4, -0.5);
    ring.rotation.x = Math.PI / 2; ring.scale.set(1.62, 0.66, 1); scanRings.push(ring);
  }
  // Six white polymer/ceramic feed towers, three per side.
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = 0.12 + sx * (2.15 + i * 0.4), g = new THREE.Group(); g.position.set(x, 1.62, -1.16); g.scale.setScalar(0.72); root.add(g);
    mesh(C(0.16, 1.34, 24), glass(), g, 0, 0.71, 0); const fill = mesh(C(0.13, 0.76, 20), white, g, 0, 0.43, 0); mesh(C(0.18, 0.06, 20), M.iron, g, 0, 1.4, 0); mesh(C(0.2, 0.04, 20), M.brass, g, 0, 0.04, 0); feeds.push({ fill, phase: i + (sx > 0 ? 1.3 : 0) });
  }
  function glass() { return std({ color: 0x86d8ee, emissive: 0x174050, emissiveIntensity: 0.4, transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.12, depthWrite: false }); }
  // Four room-scale robot arms reach over the bay.
  for (const [x, y, z, sx, flip] of [[-2.7, 0.78, -1.02, 1, 0], [2.95, 0.78, -1.02, -1, 0], [-1.25, 2.76, 0.2, 1, 1], [1.5, 2.76, 0.2, -1, 1]]) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(flip ? 0.62 : 0.7); if (flip) g.rotation.x = Math.PI; root.add(g); mesh(C(0.28, 0.11, 24), M.iron, g, 0, 0.055, 0); mesh(new THREE.TorusGeometry(0.23, 0.025, 8, 32), cyan, g, 0, 0.12, 0).rotation.x = Math.PI / 2;
    const shoulder = new THREE.Group(); shoulder.position.y = 0.16; shoulder.rotation.z = sx * -0.7; g.add(shoulder); mesh(B(0.2, 1.15, 0.2), M.steel, shoulder, 0, 0.55, 0); mesh(C(0.18, 0.22, 20), M.brass, shoulder, 0, 1.12, 0).rotation.z = Math.PI / 2;
    const fore = new THREE.Group(); fore.position.y = 1.14; fore.rotation.z = sx * 1.0; shoulder.add(fore); mesh(B(0.16, 0.9, 0.16), M.iron, fore, 0, 0.44, 0); const tool = mesh(C(0.09, 0.24, 16, 0.04), cyan, fore, 0, 0.96, 0); arms.push({ g, shoulder, fore, tool, phase: arms.length * 1.7, sx });
  }
  // Ceiling gantry spans the whole room instead of a small tabletop printer.
  for (const z of [-1.1, 0.34]) mesh(B(7.1, 0.11, 0.14), M.iron, root, 0.2, 2.82, z);
  for (const x of [-3.25, 3.65]) mesh(B(0.14, 2.8, 0.18), M.steel, root, x, 1.4, -0.38);
  const carriage = new THREE.Group(); carriage.position.set(0, 2.72, -0.38); root.add(carriage); mesh(B(0.7, 0.2, 1.35), M.iron, carriage); mesh(C(0.09, 1.2, 18, 0.035), cyan, carriage, 0, -0.65, 0);
  const state = { open: 0 };
  return { root, state, update(dt, time) {
    const on = activeMode() === 'print' ? 1 : 0; state.open += (on - state.open) * (1 - Math.exp(-dt * 4.8)); root.visible = state.open > 0.015; if (!root.visible) return;
    root.scale.set(1, Math.max(0.02, state.open), 1); root.position.y = (1 - state.open) * -0.32;
    const a = activity ? activity() : 0, motion = reduce ? 0 : state.open;
    scanRings.forEach((r, i) => { r.position.y = 1.55 + Math.sin(time * 0.5 + i * 2.1) * 0.5 * motion + (reduce ? (i - 1) * 0.4 : 0); r.material.opacity = 0.22 + a * 0.4; });
    arms.forEach((r, i) => { const wave = Math.sin(time * 0.65 + r.phase); r.shoulder.rotation.z = r.sx * (-0.66 + wave * 0.11 * motion + a * 0.05); r.fore.rotation.z = r.sx * (0.92 - wave * 0.2 * motion); r.tool.material.opacity = 0.45 + 0.35 * Math.sin(time * 4 + i); });
    feeds.forEach(f => { f.fill.scale.y = 0.82 + 0.15 * Math.sin(time * 0.4 + f.phase) * motion; });
    carriage.position.x = Math.sin(time * 0.31) * 2.55 * motion; carriage.position.z = -0.38 + Math.sin(time * 0.47) * 0.32 * motion;
  }};
}
