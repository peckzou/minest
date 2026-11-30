/**
 * Minest Universal Display System V2 — Layer 3: 12 Architectural & Kinetic Exhibition Host Builders
 *
 * Every Host System builds real, unmistakable 3D spatial architecture, structural pedestals/stages,
 * and frame-driven kinetic host mechanisms (gimbal rings, meshing gears, orrery planets, maglev trains,
 * rising ocean bubbles, floating sky islands & light bridges).
 */

import * as THREE from 'three';
import { getExhibitionHostSpec } from '../core/exhibition-hosts-spec.js';

export function buildExhibitionHostScene(hostId) {
  const spec = getExhibitionHostSpec(hostId);
  const root = new THREE.Group();
  root.name = `host-system-${spec.id}`;
  const animators = []; // Array of `(dt, elapsed) => void`

  // Common raycastable ground collider plane (invisible when custom floor/water/clouds are used, or visible floor)
  const [W, D] = spec.bounds;
  const floorCollider = new THREE.Mesh(
    new THREE.PlaneGeometry(W + 12, D + 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  floorCollider.rotation.x = -Math.PI / 2;
  floorCollider.name = 'gallery-floor-collider';
  root.add(floorCollider);

  switch (spec.id) {
    case 'kanban-studio':
      buildKanbanStudio(root, animators, spec);
      break;
    case 'holo-console':
      buildHoloConsole(root, animators, spec);
      break;
    case 'classical-rotunda':
      buildClassicalRotunda(root, animators, spec);
      break;
    case 'grand-library':
      buildGrandLibrary(root, animators, spec);
      break;
    case 'botanical-conservatory':
      buildBotanicalConservatory(root, animators, spec);
      break;
    case 'clockwork-atrium':
      buildClockworkAtrium(root, animators, spec);
      break;
    case 'celestial-orrery':
      buildCelestialOrrery(root, animators, spec);
      break;
    case 'amphitheater-stage':
      buildAmphitheaterStage(root, animators, spec);
      break;
    case 'zen-water-pavilion':
      buildZenWaterPavilion(root, animators, spec);
      break;
    case 'sky-rail-concourse':
      buildSkyRailConcourse(root, animators, spec);
      break;
    case 'deep-sea-observatory':
      buildDeepSeaObservatory(root, animators, spec);
      break;
    case 'floating-sky-archipelago':
      buildFloatingSkyArchipelago(root, animators, spec);
      break;
    default:
      buildHoloConsole(root, animators, spec);
      break;
  }

  return {
    hostId: spec.id,
    spec,
    root,
    floorCollider,
    step(dt, elapsed, reducedMotion = false) {
      if (reducedMotion) return;
      for (const fn of animators) {
        fn(dt, elapsed);
      }
    },
    dispose() {
      root.traverse((obj) => {
        if (!obj.isMesh && !obj.isLine && !obj.isPoints) return;
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          m?.map?.dispose?.();
          m?.dispose?.();
        }
      });
    }
  };
}

/* ───────────────────────── 01 · Kanban Pinboard Studio (研习看板工坊) ───────────────────────── */
function buildKanbanStudio(root, animators, spec) {
  void animators;
  const walnut = new THREE.MeshStandardMaterial({ color: '#4a2f1d', roughness: 0.48, metalness: 0.08 });
  const cork = new THREE.MeshStandardMaterial({ color: '#b58858', roughness: 0.88, metalness: 0.02 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#241d19', roughness: 0.82 });
  const brass = new THREE.MeshStandardMaterial({ color: '#d4a947', roughness: 0.26, metalness: 0.85 });
  const rugMat = new THREE.MeshStandardMaterial({ color: '#2b394a', roughness: 0.90 });

  // Warm parquet floor + woven study area rug
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 26), new THREE.MeshStandardMaterial({ color: '#3b281a', roughness: 0.52 }));
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  const rug = new THREE.Mesh(new THREE.BoxGeometry(16, 0.03, 10), rugMat);
  rug.position.set(0, 0.015, -0.5);
  root.add(rug);

  // Studio walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(28, 8.2, 0.4), wallMat);
  backWall.position.set(0, 4.1, -7.8);
  root.add(backWall);

  // 3 Giant Walnut-Framed Cork Pinboard Bays + Overhead Brass Picture Lamps
  const baySpecs = [
    { x: -7.2, z: -6.9, ry: 0.24, w: 6.4 },
    { x: 0.0, z: -7.4, ry: 0.0, w: 7.4 },
    { x: 7.2, z: -6.9, ry: -0.24, w: 6.4 }
  ];
  for (const b of baySpecs) {
    const g = new THREE.Group();
    g.position.set(b.x, 3.6, b.z);
    g.rotation.y = b.ry;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.35, 5.2, 0.18), walnut);
    const board = new THREE.Mesh(new THREE.BoxGeometry(b.w, 4.8, 0.22), cork);
    board.position.z = 0.04;

    // Kanban column divider strips on corkboard
    for (const cx of [-b.w * 0.25, 0, b.w * 0.25]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 4.5, 0.25), walnut);
      strip.position.set(cx, 0, 0.05);
      g.add(strip);
    }

    // Brass gallery lamp bar above each pinboard
    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, b.w * 0.65, 16), brass);
    lampArm.rotation.z = Math.PI / 2;
    lampArm.position.set(0, 2.85, 0.45);
    const lampGlow = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.62, 0.05, 0.12),
      new THREE.MeshBasicMaterial({ color: '#fef08a' })
    );
    lampGlow.position.set(0, 2.81, 0.45);

    g.add(frame, board, lampArm, lampGlow);
    root.add(g);
  }

  // Low Oak Sorting Plinth under central berth
  const centerMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.44 });
  for (const berth of spec.trioBerths) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.08, 3.2), centerMat);
    pad.position.set(berth.x, 0.04, berth.z);
    pad.rotation.y = berth.rotY;
    root.add(pad);
  }
}

/* ───────────────────────── 02 · Holo Console MK II (全息星图操作台) ───────────────────────── */
function buildHoloConsole(root, animators, spec) {
  const darkDeck = new THREE.MeshStandardMaterial({ color: '#091220', roughness: 0.30, metalness: 0.78 });
  const cyanLine = new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.42 });
  const cyanGlow = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.62, side: THREE.DoubleSide });
  const amberGlow = new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.55, side: THREE.DoubleSide });

  // Dark metallic command floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 32), new THREE.MeshStandardMaterial({ color: '#050b16', roughness: 0.25, metalness: 0.65 }));
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  // Central Recessed Holo Projector Console Well + Floor Azimuth Dial (72 radial ticks)
  const consoleBase = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.2, 0.34, 64), darkDeck);
  consoleBase.position.y = 0.17;
  root.add(consoleBase);

  const outerDial = new THREE.Mesh(new THREE.RingGeometry(6.4, 6.52, 96), cyanGlow);
  outerDial.rotation.x = -Math.PI / 2;
  outerDial.position.y = 0.03;
  root.add(outerDial);

  const tickPositions = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r0 = 5.4;
    const r1 = i % 6 === 0 ? 6.25 : 5.82;
    tickPositions.push(Math.cos(a) * r0, 0.04, Math.sin(a) * r0, Math.cos(a) * r1, 0.04, Math.sin(a) * r1);
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPositions, 3));
  const dialTicks = new THREE.LineSegments(tickGeo, cyanLine);
  root.add(dialTicks);

  // Flanking Holo Emitter Pedestals for side berths
  for (const idx of [0, 2]) {
    const b = spec.trioBerths[idx];
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.24, 40), darkDeck);
    ped.position.set(b.x, 0.12, b.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.45, 2.58, 48), cyanGlow);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(b.x, 0.25, b.z);
    root.add(ped, ring);
  }

  // 3 Tilted Counter-Rotating 3D Gimbal Rings (authentic `holo-lab-2` rig!)
  const gimbalCenter = new THREE.Group();
  gimbalCenter.position.set(0, 3.2, -0.4);
  root.add(gimbalCenter);

  const gimbalConfigs = [
    { r: 8.6, tiltX: 0.22, tiltZ: 0.08, speed: 0.14, mat: cyanGlow },
    { r: 9.3, tiltX: -0.48, tiltZ: 0.35, speed: -0.10, mat: amberGlow },
    { r: 10.0, tiltX: 0.38, tiltZ: -0.42, speed: 0.07, mat: cyanGlow }
  ];
  const spinningRings = [];
  for (const cfg of gimbalConfigs) {
    const holder = new THREE.Group();
    holder.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, 0.045, 12, 96), cfg.mat);
    ringMesh.rotation.x = Math.PI / 2;
    holder.add(ringMesh);
    gimbalCenter.add(holder);
    spinningRings.push({ mesh: ringMesh, speed: cfg.speed });
  }

  // Geodesic Projection Dome Cage
  const cageGeo = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(11.2, 2));
  const cage = new THREE.LineSegments(cageGeo, new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.12 }));
  cage.position.set(0, 2.4, -0.4);
  cage.scale.set(1.15, 0.68, 1.0);
  root.add(cage);

  // Oscillating Horizontal Volumetric Scan Ring
  const scanRing = new THREE.Mesh(
    new THREE.RingGeometry(8.1, 8.24, 96),
    new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  scanRing.rotation.x = -Math.PI / 2;
  root.add(scanRing);

  animators.push((dt, elapsed) => {
    for (const sr of spinningRings) {
      sr.mesh.rotation.z += dt * sr.speed;
    }
    dialTicks.rotation.y = elapsed * 0.03;
    scanRing.position.y = 2.6 + Math.sin(elapsed * 0.75) * 2.1;
  });
}

/* ───────────────────────── 03 · Classical Pantheon Rotunda (古典万神殿穹顶院) ───────────────────────── */
function buildClassicalRotunda(root, animators, spec) {
  void animators;
  const marble = new THREE.MeshStandardMaterial({ color: '#e5e0d5', roughness: 0.36, metalness: 0.04 });
  const darkMarble = new THREE.MeshStandardMaterial({ color: '#333942', roughness: 0.30, metalness: 0.08 });
  const gold = new THREE.MeshStandardMaterial({ color: '#c9a227', roughness: 0.28, metalness: 0.80 });

  // Circular inlaid marble floor
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 14.5, 0.16, 64), darkMarble);
  floor.position.y = -0.08;
  root.add(floor);

  for (const r of [4.2, 8.6, 12.2]) {
    const inlay = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.14, 64), gold);
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.y = 0.01;
    root.add(inlay);
  }

  // 12 Fluted Doric Columns in a grand colonnade circle (radius 11.4m, leaving front viewing arc open)
  const colGeo = new THREE.CylinderGeometry(0.42, 0.50, 7.2, 20);
  const capGeo = new THREE.BoxGeometry(1.24, 0.32, 1.24);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    // Leave front camera doorway clear around angle 0 (+Z)
    if (Math.cos(a) > 0.78) continue;
    const x = Math.sin(a) * 11.4;
    const z = Math.cos(a) * 11.4 - 0.8;
    const col = new THREE.Mesh(colGeo, marble);
    col.position.set(x, 3.6, z);
    const cap = new THREE.Mesh(capGeo, marble);
    cap.position.set(x, 7.3, z);
    const base = new THREE.Mesh(capGeo, marble);
    base.position.set(x, 0.16, z);
    root.add(col, cap, base);
  }

  // Entablature Cornice Ring + Coffered Dome Wireframe + Central Oculus Light Shaft
  const cornice = new THREE.Mesh(new THREE.TorusGeometry(11.4, 0.45, 12, 64), marble);
  cornice.rotation.x = Math.PI / 2;
  cornice.position.set(0, 7.55, -0.8);
  root.add(cornice);

  const dome = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.SphereGeometry(11.4, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    new THREE.LineBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.22 })
  );
  dome.position.set(0, 7.5, -0.8);
  root.add(dome);

  const lightShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 4.2, 11.5, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })
  );
  lightShaft.position.set(0, 5.8, 1.0);
  root.add(lightShaft);

  // Temple Marble Podiums at berths
  const centerAltar = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.32, 48), marble);
  centerAltar.position.set(spec.trioBerths[1].x, 0.16, spec.trioBerths[1].z);
  root.add(centerAltar);

  for (const idx of [0, 2]) {
    const b = spec.trioBerths[idx];
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 3.0), marble);
    plinth.position.set(b.x, 0.11, b.z);
    plinth.rotation.y = b.rotY;
    root.add(plinth);
  }
}

/* ───────────────────────── 04 · Two-Tier Grand Library Hall (双层古典藏书院) ───────────────────────── */
function buildGrandLibrary(root, animators, spec) {
  const mahogany = new THREE.MeshStandardMaterial({ color: '#422615', roughness: 0.44, metalness: 0.08 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#29160b', roughness: 0.52 });
  const brass = new THREE.MeshStandardMaterial({ color: '#d4a743', roughness: 0.25, metalness: 0.85 });
  const baize = new THREE.MeshStandardMaterial({ color: '#1b4d3e', roughness: 0.78 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 26), darkWood);
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  // Green baize reading carpet in center
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(10, 0.03, 7), baize);
  carpet.position.set(0, 0.015, 0.5);
  root.add(carpet);

  // 2-Story Bookcase Walls (Back, Left, Right) + Mezzanine Balcony at y = 3.8m
  const wallConfigs = [
    { x: 0, z: -8.2, ry: 0, w: 22 },
    { x: -11.2, z: -1.0, ry: Math.PI / 2, w: 15 },
    { x: 11.2, z: -1.0, ry: -Math.PI / 2, w: 15 }
  ];

  const bookTransforms = [];
  const bookColors = [];
  const palette = ['#8b2635', '#1f4e78', '#2e5a44', '#8c6239', '#4a3560', '#b38b34'];

  for (const wc of wallConfigs) {
    const wg = new THREE.Group();
    wg.position.set(wc.x, 0, wc.z);
    wg.rotation.y = wc.ry;

    const backing = new THREE.Mesh(new THREE.BoxGeometry(wc.w, 7.6, 0.5), mahogany);
    backing.position.set(0, 3.8, -0.25);
    wg.add(backing);

    // Mezzanine walkway deck & brass rail
    const deck = new THREE.Mesh(new THREE.BoxGeometry(wc.w, 0.18, 1.4), mahogany);
    deck.position.set(0, 3.8, 0.55);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, wc.w, 12), brass);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 4.65, 1.18);
    wg.add(deck, rail);

    // Shelf ledges across 2 stories
    for (const sy of [0.9, 1.9, 2.9, 4.8, 5.8, 6.8]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(wc.w - 0.4, 0.08, 0.46), darkWood);
      shelf.position.set(0, sy, 0.12);
      wg.add(shelf);

      // Populate Instanced book clusters along shelves
      const cols = Math.floor((wc.w - 1.4) / 0.55);
      for (let c = 0; c < cols; c++) {
        if ((c + Math.round(sy)) % 3 === 0) continue;
        const localPos = new THREE.Vector3(-wc.w * 0.5 + 1.0 + c * 0.55, sy + 0.24, 0.14);
        localPos.applyAxisAngle(new THREE.Vector3(0, 1, 0), wc.ry);
        localPos.add(new THREE.Vector3(wc.x, 0, wc.z));
        bookTransforms.push({ pos: localPos, ry: wc.ry });
        bookColors.push(palette[(c + Math.round(sy * 3)) % palette.length]);
      }
    }
    root.add(wg);
  }

  // Single-draw-call InstancedMesh for all ~260 library books!
  if (bookTransforms.length > 0) {
    const bookGeo = new THREE.BoxGeometry(0.38, 0.42, 0.26);
    const bookMat = new THREE.MeshStandardMaterial({ roughness: 0.65 });
    const inst = new THREE.InstancedMesh(bookGeo, bookMat, bookTransforms.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    bookTransforms.forEach((bt, idx) => {
      dummy.position.copy(bt.pos);
      dummy.rotation.set(0, bt.ry, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      col.set(bookColors[idx]);
      inst.setColorAt(idx, col);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    root.add(inst);
  }

  // Rolling Brass Library Ladder gliding gently on the back shelf rail
  const ladder = new THREE.Group();
  const stileGeo = new THREE.CylinderGeometry(0.03, 0.03, 3.9, 8);
  const sL = new THREE.Mesh(stileGeo, brass); sL.position.x = -0.24;
  const sR = new THREE.Mesh(stileGeo, brass); sR.position.x = 0.24;
  ladder.add(sL, sR);
  for (let r = -1.5; r <= 1.5; r += 0.45) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.48, 8), brass);
    rung.rotation.z = Math.PI / 2;
    rung.position.y = r;
    ladder.add(rung);
  }
  ladder.position.set(-3.2, 1.95, -7.55);
  ladder.rotation.x = -0.14;
  root.add(ladder);

  animators.push((_dt, elapsed) => {
    ladder.position.x = Math.sin(elapsed * 0.25) * 4.5;
  });
  void spec;
}

/* ───────────────────────── 05 · Victorian Botanical Conservatory (维多利亚玻璃温室花园) ───────────────────────── */
function buildBotanicalConservatory(root, animators, spec) {
  const wroughtIron = new THREE.MeshStandardMaterial({ color: '#1f3a33', roughness: 0.42, metalness: 0.72 });
  const stone = new THREE.MeshStandardMaterial({ color: '#e7e5e4', roughness: 0.55 });
  const grass = new THREE.MeshStandardMaterial({ color: '#365314', roughness: 0.88 });
  const foliage = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.75 });
  const waterMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.78 });

  // Stone conservatory floor + lush side lawn beds
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 28), stone);
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  for (const sx of [-10.6, 10.6]) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 20), grass);
    bed.position.set(sx, 0.175, -1);
    root.add(bed);
    for (let z = -8; z <= 6; z += 3.5) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 1.4, 10), new THREE.MeshStandardMaterial({ color: '#5c4033' }));
      trunk.position.set(sx, 0.9, z);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), foliage);
      crown.position.set(sx, 2.0, z);
      root.add(trunk, crown);
    }
  }

  // Wrought-Iron Ribbed Barrel-Vault Glass Arches
  for (let z = -9; z <= 7; z += 4) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(12.2, 0.12, 10, 48, Math.PI), wroughtIron);
    arch.position.set(0, 0, z);
    root.add(arch);
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 18, 12), wroughtIron);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, 12.2, -1);
  root.add(ridge);

  // Central Octagonal White-Marble Fountain + Animated Ripple Rings
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.26, 8), stone);
  basin.position.set(0, 0.13, spec.trioBerths[1].z);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 2.95, 0.28, 8), waterMat);
  water.position.set(0, 0.13, spec.trioBerths[1].z);
  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(1.2, 1.35, 32),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.set(0, 0.28, spec.trioBerths[1].z);
  root.add(basin, water, ripple);

  animators.push((_dt, elapsed) => {
    const s = 0.6 + ((elapsed * 0.45) % 1) * 1.6;
    ripple.scale.setScalar(s);
    ripple.material.opacity = (1 - ((elapsed * 0.45) % 1)) * 0.6;
  });
}

/* ───────────────────────── 06 · Clockwork Horology Vault (机械齿轮珍品阁) ───────────────────────── */
function buildClockworkAtrium(root, animators, spec) {
  const brass = new THREE.MeshStandardMaterial({ color: '#c89d3c', roughness: 0.25, metalness: 0.86 });
  const copper = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.32, metalness: 0.80 });
  const bluedSteel = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.34, metalness: 0.78 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 26), new THREE.MeshStandardMaterial({ color: '#171310', roughness: 0.42, metalness: 0.35 }));
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  // Helper to build a real 3D toothed horology gear
  function makeGear(radius, teeth, mat) {
    const g = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.10, 10, 48), mat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, 0.16, 20), mat);
    hub.rotation.x = Math.PI / 2;
    g.add(rim, hub);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.9, radius * 0.08, 0.08), mat);
      spoke.rotation.z = a;
      g.add(spoke);
    }
    const toothGeo = new THREE.BoxGeometry(radius * 0.16, radius * 0.22, 0.14);
    for (let t = 0; t < teeth; t++) {
      const a = (t / teeth) * Math.PI * 2;
      const tooth = new THREE.Mesh(toothGeo, mat);
      tooth.position.set(Math.cos(a) * (radius + radius * 0.12), Math.sin(a) * (radius + radius * 0.12), 0);
      tooth.rotation.z = a + Math.PI / 2;
      g.add(tooth);
    }
    return g;
  }

  // 5 Giant Interlocking Clockwork Gears on the Vault Backdrop
  const gearSpecs = [
    { r: 3.4, teeth: 24, x: 0, y: 4.4, z: -7.8, speed: 0.22, mat: brass },
    { r: 2.2, teeth: 16, x: -4.9, y: 2.9, z: -7.6, speed: -0.33, mat: copper },
    { r: 2.2, teeth: 16, x: 4.9, y: 2.9, z: -7.6, speed: -0.33, mat: copper },
    { r: 1.6, teeth: 12, x: -7.6, y: 5.1, z: -7.4, speed: 0.44, mat: bluedSteel },
    { r: 1.6, teeth: 12, x: 7.6, y: 5.1, z: -7.4, speed: 0.44, mat: bluedSteel }
  ];
  const gears = gearSpecs.map((gs) => {
    const g = makeGear(gs.r, gs.teeth, gs.mat);
    g.position.set(gs.x, gs.y, gs.z);
    root.add(g);
    return { g, speed: gs.speed };
  });

  // Grand Escapement Pendulum overhead
  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, 9.2, -7.1);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 5.6, 10), bluedSteel);
  rod.position.y = -2.8;
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.18, 32), brass);
  bob.rotation.x = Math.PI / 2;
  bob.position.y = -5.6;
  pendulumPivot.add(rod, bob);
  root.add(pendulumPivot);

  // Brass Turntable Plinths at all 3 berths
  for (const b of spec.trioBerths) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.22, 40), bluedSteel);
    base.position.set(b.x, 0.11, b.z);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.05, 10, 48), brass);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(b.x, 0.22, b.z);
    root.add(base, bezel);
  }

  animators.push((dt, elapsed) => {
    for (const item of gears) {
      item.g.rotation.z += dt * item.speed;
    }
    pendulumPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.22;
  });
}

/* ───────────────────────── 07 · Celestial Orrery Planetarium (天文星象仪穹顶馆) ───────────────────────── */
function buildCelestialOrrery(root, animators, spec) {
  const brass = new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.26, metalness: 0.85 });
  const nightStone = new THREE.MeshStandardMaterial({ color: '#0b1120', roughness: 0.35, metalness: 0.45 });

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.16, 64), nightStone);
  floor.position.y = -0.08;
  root.add(floor);

  // 320-Star Constellation Dome (`THREE.Points` — 1 draw call!)
  const starPts = [];
  let s = 42;
  const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 320; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = rand() * Math.PI * 0.46;
    const r = 17.5;
    starPts.push(
      Math.sin(phi) * Math.cos(theta) * r,
      Math.cos(phi) * r + 0.5,
      Math.sin(phi) * Math.sin(theta) * r - 1.0
    );
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#e0f2fe', size: 0.14, transparent: true, opacity: 0.88 }));
  root.add(stars);

  // Kinetic Overhead Orrery (Sun + Orbiting Earth & Moon + Armillary Ecliptic Bands)
  const orrery = new THREE.Group();
  orrery.position.set(0, 6.8, -0.6);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 20), new THREE.MeshBasicMaterial({ color: '#fde047' }));
  const ecliptic = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.04, 10, 80), brass);
  ecliptic.rotation.x = Math.PI / 2 + 0.18;
  orrery.add(sun, ecliptic);

  const earthArm = new THREE.Group();
  const planet = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.3 }));
  planet.position.set(4.6, 0, 0);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4.6, 8), brass);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(2.3, 0, 0);
  earthArm.add(rod, planet);
  orrery.add(earthArm);
  root.add(orrery);

  // Stargazer Meridian Platforms
  for (const b of spec.trioBerths) {
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, b.y || 0.2, 40), nightStone);
    dais.position.set(b.x, (b.y || 0.2) * 0.5, b.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.5, 2.6, 48), new THREE.MeshBasicMaterial({ color: '#818cf8', side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(b.x, (b.y || 0.2) + 0.01, b.z);
    root.add(dais, ring);
  }

  animators.push((dt) => {
    earthArm.rotation.y += dt * 0.35;
    stars.rotation.y += dt * 0.015;
  });
}

/* ───────────────────────── 08 · Stepped Amphitheater Stage (环形剧场聚焦舞台) ───────────────────────── */
function buildAmphitheaterStage(root, animators, spec) {
  void animators;
  const stageWood = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.28, metalness: 0.20 });
  const stepStone = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.65 });
  const brass = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.3, metalness: 0.85 });
  const trussMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.8 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 28), new THREE.MeshStandardMaterial({ color: '#0f0d15', roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  // Central Raised Performance Stage (`y = 0.46m`) + Brass Footlight Rim
  const mainStage = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.46, 48), stageWood);
  mainStage.position.set(0, 0.23, spec.trioBerths[1].z);
  const stageRim = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.04, 10, 64), brass);
  stageRim.rotation.x = Math.PI / 2;
  stageRim.position.set(0, 0.46, spec.trioBerths[1].z);
  root.add(mainStage, stageRim);

  // Flanking Side Wing Stages
  for (const idx of [0, 2]) {
    const b = spec.trioBerths[idx];
    const wing = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, b.y, 36), stageWood);
    wing.position.set(b.x, b.y * 0.5, b.z);
    root.add(wing);
  }

  // 5 Semicircular Stepped Amphitheater Tiers wrapping behind the stage
  for (let t = 0; t < 5; t++) {
    const rIn = 8.8 + t * 1.15;
    const h = 0.38 + t * 0.42;
    const tier = new THREE.Mesh(
      new THREE.CylinderGeometry(rIn + 1.1, rIn + 1.1, h, 48, 1, false, Math.PI * 0.55, Math.PI * 0.90),
      stepStone
    );
    tier.position.set(0, h * 0.5, 0);
    root.add(tier);
  }

  // Overhead Box-Truss Lighting Rig + Volumetric Spotlight Cones
  const trussRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.12, 8, 48), trussMat);
  trussRing.rotation.x = Math.PI / 2;
  trussRing.position.set(0, 7.6, -0.4);
  root.add(trussRing);

  const coneMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0.06,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  for (const sx of [-4.5, 0, 4.5]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7.4, 24, 1, true), coneMat);
    cone.position.set(sx, 3.9, sx === 0 ? spec.trioBerths[1].z : -2.8);
    root.add(cone);
  }
}

/* ───────────────────────── 09 · Floating Zen Water Pavilion (东方枯山水镜面水院) ───────────────────────── */
function buildZenWaterPavilion(root, animators, spec) {
  void animators;
  const waterMat = new THREE.MeshStandardMaterial({ color: '#0f2336', roughness: 0.06, metalness: 0.55 });
  const hinoki = new THREE.MeshStandardMaterial({ color: '#9c6f44', roughness: 0.52 });
  const lacquer = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.35 });
  const lanternGlow = new THREE.MeshBasicMaterial({ color: '#fed7aa' });

  // Mirror Water Basin
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(34, 28), waterMat);
  pool.rotation.x = -Math.PI / 2;
  root.add(pool);

  // 3 Floating Hinoki Timber Decks at berths + Connecting Red-Trimmed Timber Bridges
  for (const b of spec.trioBerths) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, b.y, 4.2), hinoki);
    deck.position.set(b.x, b.y * 0.5, b.z);
    deck.rotation.y = b.rotY;
    root.add(deck);

    // Warm Japanese Lantern posts at deck corners
    for (const cx of [-2.5, 2.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.3, 0.10), lacquer);
      post.position.set(b.x + cx * Math.cos(b.rotY), 0.65, b.z - cx * Math.sin(b.rotY) + 1.8);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.24), lanternGlow);
      lamp.position.copy(post.position);
      lamp.position.y = 1.42;
      root.add(post, lamp);
    }
  }

  // Timber Bridges linking center pavilion to left & right pavilions
  for (const side of [-1, 1]) {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.10, 1.1), hinoki);
    bridge.position.set(side * 3.6, 0.20, -0.7);
    bridge.rotation.y = side * -0.56;
    root.add(bridge);
  }

  // Shoji Lattice Screen Colonnade along rear edge
  const shojiMat = new THREE.MeshBasicMaterial({ color: '#fef3c7', transparent: true, opacity: 0.68 });
  for (let x = -10; x <= 10; x += 2.5) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.8, 0.12), lacquer);
    frame.position.set(x, 1.9, -8.2);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.5), shojiMat);
    paper.position.set(x, 1.9, -8.12);
    root.add(frame, paper);
  }
}

/* ───────────────────────── 10 · Sky-Rail Transit Concourse (云端磁浮轨道枢纽厅) ───────────────────────── */
function buildSkyRailConcourse(root, animators, spec) {
  const steel = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.30, metalness: 0.82 });
  const platformMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.38, metalness: 0.28 });
  const safetyLine = new THREE.MeshBasicMaterial({ color: '#38bdf8' });

  // Central Concourse Platform Island + Guide Strips
  const concourse = new THREE.Mesh(new THREE.BoxGeometry(22, 0.20, 18), platformMat);
  concourse.position.set(0, 0.10, -0.5);
  root.add(concourse);

  for (const sx of [-10.6, 10.6]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 17.6), safetyLine);
    line.position.set(sx, 0.10, -0.5);
    root.add(line);
  }

  // Parabolic Steel Station Arches overhead
  for (let z = -8; z <= 6; z += 3.5) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.14, 10, 48, Math.PI), steel);
    arch.position.set(0, 0, z);
    root.add(arch);
  }

  // Twin Maglev Viaduct Tracks on Left (-12.5m) and Right (+12.5m) + Gliding Illuminated Shuttle Trains!
  const trains = [];
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 36), steel);
    beam.position.set(side * 12.4, 1.6, -1);
    root.add(beam);

    const train = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.1, 6.8),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.2, metalness: 0.6 })
    );
    const windowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.34, 0.32, 6.2),
      new THREE.MeshBasicMaterial({ color: '#7dd3fc' })
    );
    windowStrip.position.y = 0.12;
    train.add(body, windowStrip);
    train.position.set(side * 12.4, 2.38, side * 8);
    root.add(train);
    trains.push({ train, dir: side });
  }

  animators.push((_dt, elapsed) => {
    trains.forEach((tr, idx) => {
      const cycle = ((elapsed * 0.22 + idx * 0.5) % 1) * 2 - 1; // -1 .. +1
      tr.train.position.z = cycle * 17 * tr.dir;
    });
  });
  void spec;
}

/* ───────────────────────── 11 · Abyssal Dome Observatory (深海全景水下观测站) ───────────────────────── */
function buildDeepSeaObservatory(root, animators, spec) {
  const hull = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.34, metalness: 0.78 });
  const cyanRim = new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.55 });

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.16, 56), hull);
  floor.position.y = -0.08;
  root.add(floor);

  // Titanium Pressure-Hull Ribs & Viewport Rings
  for (let z = -8.5; z <= 6.5; z += 3.0) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(12.4, 0.18, 10, 48, Math.PI), hull);
    rib.position.set(0, 0, z);
    root.add(rib);
  }

  // Central Sonar Bathymetry Dais + Side Pods
  for (const b of spec.trioBerths) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, b.y, 40), hull);
    pod.position.set(b.x, b.y * 0.5, b.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.45, 2.58, 48), cyanRim);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(b.x, b.y + 0.01, b.z);
    root.add(pod, ring);
  }

  // 140 Rising Bioluminescent Bubbles & Plankton outside the dome
  const count = 140;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = 13.0 + (i % 5) * 1.1;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = (i % 20) * 0.55;
    positions[i * 3 + 2] = Math.sin(a) * r - 1.0;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const bubbles = new THREE.Points(
    bubbleGeo,
    new THREE.PointsMaterial({ color: '#67e8f9', size: 0.18, transparent: true, opacity: 0.72 })
  );
  root.add(bubbles);

  animators.push((dt) => {
    const arr = bubbleGeo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] += dt * (0.55 + (i % 3) * 0.25);
      if (arr[i * 3 + 1] > 11.5) arr[i * 3 + 1] = 0.2;
    }
    bubbleGeo.attributes.position.needsUpdate = true;
  });
}

/* ───────────────────────── 12 · Floating Sky Archipelago (浮空云岛群落圣殿) ───────────────────────── */
function buildFloatingSkyArchipelago(root, animators, spec) {
  const turf = new THREE.MeshStandardMaterial({ color: '#3f6212', roughness: 0.80 });
  const cliff = new THREE.MeshStandardMaterial({ color: '#57534e', roughness: 0.86 });
  const crystal = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.78 });
  const bridgeMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.52, side: THREE.DoubleSide });
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.92, transparent: true, opacity: 0.76 });

  // Build 3 Sculpted Floating Islands right under the 3 Trio Berths!
  const islandSpecs = [
    { berth: spec.trioBerths[0], r: 3.8 },
    { berth: spec.trioBerths[1], r: 4.8 },
    { berth: spec.trioBerths[2], r: 3.8 }
  ];

  islandSpecs.forEach(({ berth, r }) => {
    const ig = new THREE.Group();
    ig.position.set(berth.x, berth.y, berth.z);

    // Grass crown slab
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, 0.36, 10), turf);
    top.position.y = -0.18;

    // Inverted tapered rocky spire underneath
    const spire = new THREE.Mesh(new THREE.ConeGeometry(r * 0.90, r * 0.95, 9), cliff);
    spire.rotation.x = Math.PI;
    spire.position.y = -0.36 - r * 0.47;

    // Glowing levitation crystal shard at tip
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), crystal);
    gem.position.y = -0.45 - r * 0.95;

    ig.add(top, spire, gem);
    root.add(ig);
  });

  // Glowing Bifrost Energy Light-Bridges connecting Left <-> Center <-> Right Sky Islands!
  for (const targetBerth of [spec.trioBerths[0], spec.trioBerths[2]]) {
    const center = spec.trioBerths[1];
    const p1 = new THREE.Vector3(center.x, center.y - 0.02, center.z);
    const p2 = new THREE.Vector3(targetBerth.x, targetBerth.y - 0.02, targetBerth.z);
    const mid = p1.clone().lerp(p2, 0.5);
    const len = p1.distanceTo(p2);
    const bridge = new THREE.Mesh(new THREE.PlaneGeometry(1.15, len), bridgeMat);
    bridge.position.copy(mid);
    bridge.lookAt(p2);
    bridge.rotateX(Math.PI / 2);
    root.add(bridge);
  }

  // Drifting Cloud Clusters in the sky sea below
  const clouds = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + (i % 3) * 0.5, 1), cloudMat);
    puff.scale.set(1.8, 0.55, 1.2);
    puff.position.set(Math.cos(a) * 13.5, -2.4 + (i % 3) * 0.8, Math.sin(a) * 11.5 - 1.0);
    clouds.add(puff);
  }
  root.add(clouds);

  animators.push((dt) => {
    clouds.rotation.y += dt * 0.025;
  });
}
