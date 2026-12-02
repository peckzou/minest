/* Magic Type Workshop — High-Detail 3D Mecha-Industrial Transformation Turret (type3d/diorama-machines.js)
   Upgraded for theatrical ~2.55s multi-stage mechanical transformation ("变身感") & dense industrial part count:
     · Expanded 2.68m × 1.26m Sunken Machine Pit with split motorized blast-doors, 12-tooth meshing brass spur gears,
       telescoping side hydraulic damper cylinders, 4 corner pneumatic clamp-dogs, and dual rotating strobe beacons.
     · Every one of the 6 Heavy Industrial Fabrication Rigs contains 60–90+ 3D mechanical parts organized into
       10 independently articulated sub-assemblies that fold & unfold in a 7-stage wave:
         1. Front 4 Perimeter Micro-Instruments (gooseneck lamp, dial indicator, safety visor, laser/vernier probe)
         2. Multi-Tool Indexing Turret / Spindle / Extruder / Toggle-Press Ram (with 360° calibration spin!)
         3. Telescoping Upper Cross-Bridge & Drive Motor Housing
         4. Main Twin-Column Portal Gantry + Diagonal Hydraulic Struts + Segmented Cable Drag-Chain
         5. Left Hinged Auxiliary Wing Tower (ATC carousel / spool dryer / foil unwinder / HV gas flask / resonator / servo arm)
         6. Right Hinged Auxiliary Wing Tower (cyclone chip extractor / 8-spoke flywheel / chiller / mirror tower / servo arm)
         7. Pantograph X-Scissor Lift Worktable + Self-Centering Motorized Vise Jaws
         8. Ribbed Cast-Iron, Walnut & Brass Base Deck pivoting around the rear geared pillow-block axle
     · Real second-order spring-damper inertia, visible overshoot & damped rebound, console micro-tremor,
       and full mid-flight interruptibility. Zero external URLs. */

export const RIG_SPECS = {
  print: {
    id: 'print',
    badge: 'COREXY · 3D FOUNDRY',
    title: '双塔多喷头 3D 熔丝铸造机',
    accent: 0x5cc8ff,
    modes: ['print']
  },
  carve: {
    id: 'carve',
    badge: '5-AXIS · CNC MILL',
    title: '五轴自动换刀精雕铣削中心',
    accent: 0xf2a649,
    modes: ['carve', 'stone', 'rune']
  },
  card: {
    id: 'card',
    badge: 'FOLIO · TOGGLE PRESS',
    title: '画廊重型曲柄烫金压印制卡机',
    accent: 0xf0c45a,
    modes: ['card']
  },
  neon: {
    id: 'neon',
    badge: 'HV · PLASMA MANIFOLD',
    title: '高压惰性气体弯管轰击台',
    accent: 0xff5a2a,
    modes: ['neon', 'install']
  },
  laser: {
    id: 'laser',
    badge: 'GALVO · CRYSTAL ETCH',
    title: '双振镜光学内雕与六爪卡盘',
    accent: 0x5affb0,
    modes: ['trophy', 'orb', 'ice']
  },
  synth: {
    id: 'synth',
    badge: 'HEX-FLUX · ASSEMBLER',
    title: '六相磁阵双机械臂合成台',
    accent: 0xc58aff,
    modes: ['jelly', 'blocks', 'build', 'grow']
  }
};

export function rigKindForMode(mode) {
  for (const [k, spec] of Object.entries(RIG_SPECS)) {
    if (spec.modes.includes(mode)) return k;
  }
  return 'neon';
}

/** Sub-stepped second-order underdamped spring-damper integrator */
export function stepSpring(val, vel, target, stiffness, damping, dt) {
  const steps = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / steps;
  let x = val, v = vel;
  for (let i = 0; i < steps; i++) {
    const a = -stiffness * (x - target) - damping * v;
    v += a * h;
    x += v * h;
  }
  return [x, v];
}

export function installDioramaMachines(ctx) {
  const { THREE, scene, M, glassMat, std, canvasTex, mesh, B, C, V, clamp, reduce, PLAT, TOP_Y, RAIL_Z, sfx } = ctx;
  const lerp = (a, b, k) => a + (b - a) * k;

  // Enlarged Transformation Pit centered at (PLAT.x, TOP_Y, RAIL_Z)
  const BAY_W = 2.68, BAY_D = 1.26;
  const HINGE_Z = RAIL_Z - BAY_D * 0.5 + 0.06; // Rear geared pivot axle
  const HINGE_Y = TOP_Y + 0.008;
  const LOCAL_CENTER_Z = RAIL_Z - HINGE_Z;     // +0.57m forward of rear hinge axle

  const root = new THREE.Group();
  root.name = 'diorama-turret-root';
  scene.add(root);

  // Rich industrial materials
  const darkCast = std({ color: 0x191b1f, roughness: 0.46, metalness: 0.76, envMapIntensity: 0.72 });
  const gunmetal = std({ color: 0x2f353d, roughness: 0.30, metalness: 0.88, envMapIntensity: 0.88 });
  const brushedSteel = std({ color: 0xc2c9d2, roughness: 0.20, metalness: 0.94, envMapIntensity: 1.05 });
  const chrome = std({ color: 0xe6edf5, roughness: 0.10, metalness: 0.98, envMapIntensity: 1.2 });
  const anodizedRed = std({ color: 0xa8241c, roughness: 0.28, metalness: 0.72, envMapIntensity: 0.85 });
  const anodizedBlue = std({ color: 0x1e4b7a, roughness: 0.28, metalness: 0.75, envMapIntensity: 0.85 });
  const pitWellMat = std({ color: 0x07080a, roughness: 0.88, metalness: 0.35 });

  // Helper: Sculpted 12-tooth brass/steel spur gear
  function makeSpurGear(radius, thickness, teeth, mat) {
    const g = new THREE.Group();
    mesh(C(radius * 0.86, thickness, 24), mat, g).rotation.z = Math.PI / 2;
    mesh(C(radius * 0.38, thickness * 1.35, 16), darkCast, g).rotation.z = Math.PI / 2;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const t = mesh(B(thickness * 0.92, radius * 0.24, radius * 0.20), mat, g, 0, Math.cos(a) * radius * 0.90, Math.sin(a) * radius * 0.90);
      t.rotation.x = -a;
    }
    return g;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     1. SUNKEN TRANSFORMATION PIT, SPLIT BLAST DOORS, SPUR GEARS & HYDRAULICS
     ═══════════════════════════════════════════════════════════════════════════ */
  const bayRim = new THREE.Group();
  bayRim.position.set(PLAT.x, TOP_Y, RAIL_Z);
  root.add(bayRim);

  // Illuminated recessed pit floor texture (visible when blast doors slide open!)
  const pitFloorTex = canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = '#07090d'; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(201,162,74,0.16)'; x.lineWidth = 1.5;
    for (let i = 0; i <= w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
    for (let j = 0; j <= h; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
    // Hazard stripes along front & rear pit edges
    for (let i = -h; i < w + h; i += 28) {
      x.fillStyle = 'rgba(215, 145, 35, 0.32)';
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 14, 0); x.lineTo(i - 6, 22); x.lineTo(i - 20, 22); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(i, h - 22); x.lineTo(i + 14, h - 22); x.lineTo(i - 6, h); x.lineTo(i - 20, h); x.closePath(); x.fill();
    }
  });
  mesh(B(BAY_W - 0.08, 0.008, BAY_D - 0.08), std({ map: pitFloorTex, roughness: 0.65, metalness: 0.4 }), bayRim, 0, 0.001, 0);
  // Glowing amber pit sub-busbars
  const pitGlowMat = new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: 0.45 });
  for (const sz of [-0.36, 0.36]) mesh(B(BAY_W - 0.32, 0.006, 0.018), pitGlowMat, bayRim, 0, 0.006, sz);

  // Heavy beveled cast-iron & brass coaming frame + bolt rivets around the 2.68m × 1.26m pit
  for (const sx of [-1, 1]) {
    mesh(B(0.055, 0.034, BAY_D + 0.06), darkCast, bayRim, sx * (BAY_W * 0.5), 0.017, 0);
    mesh(B(0.028, 0.040, BAY_D + 0.02), M.brass, bayRim, sx * (BAY_W * 0.5 - 0.018), 0.020, 0);
    // Brass gear-rack teeth along left & right bay rails
    for (let z = -BAY_D * 0.44; z <= BAY_D * 0.44; z += 0.085) {
      mesh(B(0.022, 0.014, 0.036), M.brass, bayRim, sx * (BAY_W * 0.5 - 0.042), 0.022, z);
    }
  }
  for (const sz of [-1, 1]) {
    mesh(B(BAY_W + 0.06, 0.034, 0.055), darkCast, bayRim, 0, 0.017, sz * (BAY_D * 0.5));
    mesh(B(BAY_W + 0.02, 0.040, 0.024), M.brass, bayRim, 0, 0.020, sz * (BAY_D * 0.5 - 0.016));
  }

  // Split Motorized Sliding Pit Blast-Doors (slide apart ±0.58m during transformation!)
  const doorTex = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#1e2229'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#3b424e'; x.lineWidth = 4;
    for (let y = 24; y < h; y += 42) { x.beginPath(); x.moveTo(8, y); x.lineTo(w - 8, y); x.stroke(); }
    x.strokeStyle = '#b8863b'; x.lineWidth = 6; x.strokeRect(4, 4, w - 8, h - 8);
  });
  const doorMat = std({ map: doorTex, roughness: 0.42, metalness: 0.78 });
  const pitDoorW = (BAY_W - 0.16) * 0.5;
  const pitDoorL = mesh(B(pitDoorW, 0.014, BAY_D - 0.16), doorMat, bayRim, -pitDoorW * 0.5, 0.009, 0);
  const pitDoorR = mesh(B(pitDoorW, 0.014, BAY_D - 0.16), doorMat, bayRim, pitDoorW * 0.5, 0.009, 0);

  // Heavy Rear Geared Hinge Shaft + 4 Pillow-Block Bearing Towers + Twin Meshing Spur Gears
  mesh(C(0.028, BAY_W + 0.28, 20).rotateZ(Math.PI / 2), chrome, root, PLAT.x, HINGE_Y + 0.028, HINGE_Z);
  for (const hx of [-BAY_W * 0.46, -BAY_W * 0.18, BAY_W * 0.18, BAY_W * 0.46]) {
    mesh(B(0.11, 0.085, 0.12), darkCast, root, PLAT.x + hx, HINGE_Y + 0.036, HINGE_Z);
    mesh(C(0.042, 0.115, 18).rotateZ(Math.PI / 2), M.brass, root, PLAT.x + hx, HINGE_Y + 0.032, HINGE_Z);
  }
  const driveGears = [];
  for (const sx of [-1, 1]) {
    const mainG = makeSpurGear(0.11, 0.032, 12, M.brass);
    mainG.position.set(PLAT.x + sx * (BAY_W * 0.49), HINGE_Y + 0.038, HINGE_Z);
    root.add(mainG);
    const idlerG = makeSpurGear(0.075, 0.028, 9, brushedSteel);
    idlerG.position.set(PLAT.x + sx * (BAY_W * 0.49), HINGE_Y + 0.038, HINGE_Z + 0.175);
    root.add(idlerG);
    driveGears.push({ mainG, idlerG, sx });
  }

  // Twin Telescoping Side Hydraulic Damper Cylinders (left & right of the bay)
  const bayPistons = [];
  for (const sx of [-1, 1]) {
    const base = new THREE.Group();
    base.position.set(PLAT.x + sx * (BAY_W * 0.46), TOP_Y + 0.028, RAIL_Z + 0.18);
    root.add(base);
    mesh(B(0.06, 0.04, 0.08), darkCast, base);
    const barrel = new THREE.Group();
    base.add(barrel);
    mesh(C(0.026, 0.28, 14), anodizedRed, barrel, 0, 0.14, 0);
    mesh(C(0.030, 0.03, 14), M.brass, barrel, 0, 0.27, 0);
    const rodPiston = mesh(C(0.014, 0.30, 12), chrome, barrel, 0, 0.28, 0);
    bayPistons.push({ base, barrel, rodPiston, sx });
  }

  // Rear Bay Trapdoor Shutter + Twin Rotating Strobe Beacons
  const bayFlap = new THREE.Group();
  bayFlap.position.set(PLAT.x, HINGE_Y + 0.015, HINGE_Z - 0.05);
  root.add(bayFlap);
  mesh(B(BAY_W - 0.16, 0.020, 0.28), gunmetal, bayFlap, 0, 0, -0.14);
  mesh(B(BAY_W - 0.12, 0.026, 0.024), M.brass, bayFlap, 0, 0.005, -0.28);

  const beaconGlassMat = new THREE.MeshBasicMaterial({ color: 0x48ff7a });
  const beacons = [];
  for (const sx of [-1, 1]) {
    const bx = PLAT.x + sx * (BAY_W * 0.5 + 0.06), bz = HINGE_Z - 0.02;
    mesh(C(0.036, 0.07, 16), darkCast, root, bx, TOP_Y + 0.035, bz);
    mesh(C(0.040, 0.016, 16), M.brass, root, bx, TOP_Y + 0.072, bz);
    const dome = mesh(C(0.028, 0.055, 16), beaconGlassMat, root, bx, TOP_Y + 0.105, bz);
    const reflector = mesh(B(0.038, 0.042, 0.010), chrome, root, bx, TOP_Y + 0.105, bz);
    beacons.push({ dome, reflector });
  }

  // 4 Heavy Corner Pneumatic Clamp-Dogs (front-left, front-right, mid-left, mid-right)
  const latches = [];
  for (const [sx, zOff] of [[-1, BAY_D * 0.5 + 0.01], [1, BAY_D * 0.5 + 0.01], [-1, 0.16], [1, 0.16]]) {
    const isFront = zOff > 0.3;
    const lg = new THREE.Group();
    lg.position.set(PLAT.x + sx * (isFront ? BAY_W * 0.38 : BAY_W * 0.50), TOP_Y + 0.026, RAIL_Z + zOff);
    if (!isFront) lg.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
    root.add(lg);
    mesh(B(0.11, 0.034, 0.07), darkCast, lg, 0, 0, 0);
    const paw = new THREE.Group();
    paw.position.set(0, 0.018, -0.012);
    lg.add(paw);
    mesh(B(0.068, 0.022, 0.095), M.brass, paw, 0, 0.008, -0.032);
    mesh(B(0.048, 0.028, 0.026), brushedSteel, paw, 0, -0.004, -0.072);
    mesh(C(0.014, 0.076, 12).rotateZ(Math.PI / 2), chrome, paw, 0, 0.008, 0.01);
    latches.push({ paw, sx });
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     2. SHARED ARTICULATED CHASSIS BUILDER (10 MOVING SUB-ASSEMBLIES PER RIG!)
     ═══════════════════════════════════════════════════════════════════════════ */
  function createArticulatedRigChassis(spec) {
    const pivot = new THREE.Group();
    pivot.position.set(PLAT.x, HINGE_Y, HINGE_Z);
    root.add(pivot);

    const DECK_W = BAY_W - 0.24; // 2.44 m wide!
    const DECK_D = BAY_D - 0.18; // 1.08 m deep!

    const deck = new THREE.Group();
    deck.position.set(0, 0.034, LOCAL_CENTER_Z);
    pivot.add(deck);

    // Multi-layered heavy cast-iron + inlaid walnut + brass rib base deck
    mesh(B(DECK_W, 0.056, DECK_D), darkCast, deck, 0, 0, 0);
    mesh(B(DECK_W - 0.12, 0.018, DECK_D - 0.12), M.walnut, deck, 0, 0.034, 0);
    // Structural underside cast-iron stiffening ribs (visible when flipping!)
    for (let rx = -DECK_W * 0.38; rx <= DECK_W * 0.38; rx += DECK_W * 0.253) {
      mesh(B(0.045, 0.042, DECK_D - 0.08), gunmetal, deck, rx, -0.038, 0);
    }
    for (const sz of [-1, 1]) {
      mesh(B(DECK_W + 0.02, 0.024, 0.026), M.brass, deck, 0, 0.028, sz * (DECK_D * 0.5 - 0.01));
    }
    for (const sx of [-1, 1]) {
      mesh(B(0.026, 0.024, DECK_D), M.brass, deck, sx * (DECK_W * 0.5 - 0.01), 0.028, 0);
    }
    // 4 Rear Geared Hinge Knuckles
    for (const kx of [-DECK_W * 0.40, -DECK_W * 0.14, DECK_W * 0.14, DECK_W * 0.40]) {
      mesh(B(0.075, 0.048, 0.16), M.brass, deck, kx, -0.006, -LOCAL_CENTER_Z + 0.07);
    }

    // Engraved Brass Nameplate + Illuminated Telemetry Strip on Front Lip
    const plateTex = canvasTex(384, 48, (x, w, h) => {
      x.fillStyle = '#926b26'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#3d2808'; x.lineWidth = 4; x.strokeRect(3, 3, w - 6, h - 6);
      x.fillStyle = '#1f1303'; x.font = '700 20px ui-monospace, Menlo, monospace';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(spec.badge, w / 2, h / 2 + 1);
    });
    mesh(new THREE.PlaneGeometry(0.46, 0.056), std({ map: plateTex, roughness: 0.35, metalness: 0.72 }), deck, 0, 0.002, DECK_D * 0.5 + 0.004);

    const glowStripMat = new THREE.MeshBasicMaterial({ color: spec.accent, transparent: true, opacity: 0.85 });
    mesh(B(DECK_W - 0.56, 0.008, 0.020), glowStripMat, deck, 0, 0.045, DECK_D * 0.5 - 0.035);

    // SUB-ASSEMBLY 1: Pantograph X-Scissor Lift + Elevating Worktable (`workBed`)
    const scissorArms = [];
    for (const sx of [-0.52, 0.52]) {
      for (const dir of [-1, 1]) {
        const arm = mesh(B(0.024, 0.018, 0.46), brushedSteel, deck, sx, 0.056, 0.02);
        scissorArms.push({ arm, dir });
      }
    }
    const workBed = new THREE.Group();
    workBed.position.set(0, 0.046, 0.02);
    deck.add(workBed);

    // SUB-ASSEMBLY 2 & 3: Left & Right Hinged Auxiliary Wing Towers (`wingL`, `wingR`)
    // Folded inward `±1.52 rad` onto the deck when stowed; fan outward to `0 rad` when deployed!
    const wingL = new THREE.Group();
    wingL.position.set(-DECK_W * 0.39, 0.048, -0.04);
    deck.add(wingL);
    mesh(B(0.14, 0.032, 0.22), M.brass, wingL, 0, 0.016, 0); // Heavy brass hinge shoe

    const wingR = new THREE.Group();
    wingR.position.set(DECK_W * 0.39, 0.048, -0.04);
    deck.add(wingR);
    mesh(B(0.14, 0.032, 0.22), M.brass, wingR, 0, 0.016, 0);

    // SUB-ASSEMBLY 4: Main Twin-Column Portal Gantry (`gantryPivot`) + Diagonal Hydraulic Struts + Cable Drag-Chain
    const gantryPivot = new THREE.Group();
    gantryPivot.position.set(0, 0.052, -0.34);
    deck.add(gantryPivot);
    // 3 Rear Bulkhead Brass Docking Sockets on back of Gantry Base (mating with Rear Wall Conduits!)
    for (const rx of [-0.66, 0, 0.66]) {
      mesh(B(0.085, 0.075, 0.045), darkCast, gantryPivot, rx, 0.16, -0.045);
      mesh(C(0.026, 0.042, 14).rotateX(Math.PI / 2), M.brass, gantryPivot, rx, 0.16, -0.072);
    }

    // Diagonal telescoping hydraulic support struts bracing the gantry
    const gantryStruts = [];
    for (const sx of [-0.78, 0.78]) {
      const stCyl = mesh(C(0.022, 0.44, 12), anodizedBlue, deck, sx, 0.16, -0.10);
      stCyl.rotation.x = -0.62;
      const stRod = mesh(C(0.012, 0.42, 10), chrome, gantryPivot, sx, 0.34, 0.16);
      stRod.rotation.x = 0.62;
      gantryStruts.push({ stCyl, stRod });
    }

    // Segmented Industrial Cable Drag-Chain along left gantry column
    const dragChain = new THREE.Group();
    dragChain.position.set(-0.88, 0.12, 0.04);
    gantryPivot.add(dragChain);
    for (let i = 0; i < 11; i++) {
      const a = (i / 10) * Math.PI * 0.5;
      const lk = mesh(B(0.042, 0.048, 0.055), darkCast, dragChain, 0, i * 0.068, Math.sin(a) * 0.08);
      mesh(B(0.046, 0.010, 0.020), M.brass, lk, 0, 0, 0.026);
    }

    // SUB-ASSEMBLY 5: Telescoping Upper Cross-Bridge (`upperBridge`)
    const upperBridge = new THREE.Group();
    upperBridge.position.set(0, 0.92, 0.02);
    gantryPivot.add(upperBridge);

    // SUB-ASSEMBLY 6: Plunging Toolhead Carriage (`headCarrier`) + 360° Indexing Revolver (`turret`)
    const headCarrier = new THREE.Group();
    headCarrier.position.set(0, 0.84, 0.16);
    gantryPivot.add(headCarrier);

    const turret = new THREE.Group();
    headCarrier.add(turret);

    // SUB-ASSEMBLY 7..10: 4 Spring-Hinged Foreground Micro-Instruments (`frontProps`) along front of deck!
    const frontProps = [];
    // Prop 0 (Front-Left): Articulated Brass Gooseneck Work Spotlight
    {
      const p = new THREE.Group(); p.position.set(-0.88, 0.045, DECK_D * 0.41); deck.add(p);
      mesh(C(0.045, 0.024, 16), M.brass, p, 0, 0.012, 0);
      mesh(C(0.010, 0.22, 10), M.copper, p, 0, 0.12, -0.02).rotation.x = -0.25;
      const shade = mesh(new THREE.ConeGeometry(0.052, 0.085, 16, 1, true), M.shade, p, 0, 0.24, -0.07);
      shade.rotation.x = 0.75;
      mesh(new THREE.SphereGeometry(0.020, 10, 8), M.bulb, p, 0, 0.23, -0.08);
      frontProps.push(p);
    }
    // Prop 1 (Mid-Left): Magnetic-Base Dial Indicator & Probe Arm
    {
      const p = new THREE.Group(); p.position.set(-0.46, 0.045, DECK_D * 0.42); deck.add(p);
      mesh(B(0.065, 0.055, 0.055), anodizedRed, p, 0, 0.028, 0);
      mesh(C(0.007, 0.20, 8), chrome, p, 0, 0.13, 0);
      mesh(C(0.036, 0.018, 20).rotateX(Math.PI / 2), M.brass, p, 0.03, 0.20, 0.01);
      mesh(C(0.030, 0.020, 20).rotateX(Math.PI / 2), M.dial, p, 0.03, 0.20, 0.012);
      frontProps.push(p);
    }
    // Prop 2 (Mid-Right): Brass-Framed Optical Safety Shield Visor
    {
      const p = new THREE.Group(); p.position.set(0.46, 0.045, DECK_D * 0.42); deck.add(p);
      for (const sx of [-0.13, 0.13]) mesh(C(0.008, 0.18, 8), M.brass, p, sx, 0.09, 0);
      mesh(B(0.28, 0.016, 0.016), M.brass, p, 0, 0.18, 0);
      mesh(B(0.25, 0.14, 0.006), glassMat, p, 0, 0.105, 0);
      frontProps.push(p);
    }
    // Prop 3 (Front-Right): Precision Vernier Caliper & Micro-Manifold Gauge
    {
      const p = new THREE.Group(); p.position.set(0.88, 0.045, DECK_D * 0.41); deck.add(p);
      mesh(C(0.042, 0.03, 16), gunmetal, p, 0, 0.015, 0);
      mesh(C(0.012, 0.16, 10), M.brass, p, 0, 0.095, 0);
      mesh(C(0.044, 0.024, 22).rotateX(Math.PI / 2), M.brass, p, 0, 0.19, 0);
      mesh(C(0.036, 0.026, 22).rotateX(Math.PI / 2), M.dial, p, 0, 0.19, 0.003);
      frontProps.push(p);
    }

    return {
      pivot, deck, scissorArms, workBed, wingL, wingR,
      gantryPivot, gantryStruts, dragChain, upperBridge,
      headCarrier, turret, frontProps, glowStripMat,
      DECK_W, DECK_D
    };
  }

  const rigs = {};

  /* ── RIG 1: PRINT (Dual-Tower CoreXY Multi-Nozzle 3D Filament Foundry) ── */
  {
    const R = createArticulatedRigChassis(RIG_SPECS.print);
    // Heated copper-trace borosilicate glass build bed + 4 anodized leveling wheels
    const gridTex = canvasTex(512, 256, (x, w, h) => {
      x.fillStyle = '#0d1520'; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(92,200,255,0.25)'; x.lineWidth = 1;
      for (let i = 0; i <= w; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
      for (let j = 0; j <= h; j += 16) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
      x.strokeStyle = 'rgba(92,200,255,0.78)'; x.lineWidth = 3; x.strokeRect(8, 8, w - 16, h - 16);
      x.beginPath(); x.arc(w / 2, h / 2, 42, 0, Math.PI * 2); x.stroke();
    });
    mesh(B(1.66, 0.024, 0.64), gunmetal, R.workBed, 0, 0.012, 0);
    mesh(B(1.58, 0.012, 0.58), std({ map: gridTex, roughness: 0.14, metalness: 0.42 }), R.workBed, 0, 0.030, 0);
    for (const sx of [-0.74, 0.74]) for (const sz of [-0.26, 0.26]) {
      mesh(C(0.036, 0.016, 18), anodizedRed, R.workBed, sx, -0.004, sz);
    }

    // Left Wing: Twin-Spool Heated Filament Dryer Tower + Tension Rollers
    const spools = [];
    let activeSpoolMat = null;
    mesh(B(0.08, 0.64, 0.12), gunmetal, R.wingL, -0.04, 0.34, 0);
    for (const [dy, col, isPrimary] of [[0.24, 0xf2eee4, true], [0.52, 0x5cc8ff, false]]) {
      const sp = new THREE.Group(); sp.position.set(0.05, dy, 0); R.wingL.add(sp);
      mesh(C(0.115, 0.062, 28).rotateZ(Math.PI / 2), darkCast, sp);
      const smat = std({ color: col, roughness: 0.34, emissive: col, emissiveIntensity: isPrimary ? 0.15 : 0.04 });
      if (isPrimary) activeSpoolMat = smat;
      mesh(C(0.098, 0.050, 24).rotateZ(Math.PI / 2), smat, sp);
      mesh(C(0.028, 0.072, 16).rotateZ(Math.PI / 2), M.brass, sp);
      spools.push(sp);
    }

    // Right Wing: Stepper Drive Rack, Belt Idlers & Purge Chute
    mesh(B(0.12, 0.56, 0.24), darkCast, R.wingR, 0.02, 0.30, 0);
    for (let i = 0; i < 3; i++) {
      mesh(B(0.09, 0.09, 0.09), gunmetal, R.wingR, -0.02, 0.14 + i * 0.15, 0);
      mesh(C(0.032, 0.024, 16), M.brass, R.wingR, -0.02, 0.20 + i * 0.15, 0);
    }

    // Gantry Columns + Linear Guide Rails + Upper Bridge Motors
    const colH = 0.96;
    for (const sx of [-0.82, 0.82]) {
      mesh(B(0.075, colH, 0.095), gunmetal, R.gantryPivot, sx, colH * 0.5, 0);
      mesh(C(0.014, colH - 0.04, 12), chrome, R.gantryPivot, sx * 0.92, colH * 0.5, 0.035);
      mesh(C(0.012, colH - 0.04, 12), M.brass, R.gantryPivot, sx * 1.06, colH * 0.5, 0);
    }
    mesh(B(1.82, 0.075, 0.12), darkCast, R.upperBridge, 0, 0, 0);
    for (const zOff of [-0.03, 0.055]) mesh(C(0.014, 1.68, 14).rotateZ(Math.PI / 2), chrome, R.upperBridge, 0, -0.06, zOff);
    for (const sx of [-0.82, 0.82]) mesh(C(0.048, 0.09, 18), M.brass, R.upperBridge, sx, 0.07, 0);

    // 3-Nozzle Revolving Volcano Extruder Turret + Heatsink Fins + Twin Part-Cooling Blowers + Cryo-Quench Ring
    mesh(B(0.20, 0.13, 0.14), gunmetal, R.headCarrier, 0, 0.04, 0);
    for (let f = 0; f < 5; f++) mesh(B(0.16, 0.008, 0.12), brushedSteel, R.turret, 0, -0.02 - f * 0.018, 0);
    const hotNozzleMat = new THREE.MeshBasicMaterial({ color: 0x7ae4ff });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const nz = new THREE.Group(); nz.position.set(Math.sin(a) * 0.048, -0.13, Math.cos(a) * 0.048); R.turret.add(nz);
      mesh(B(0.038, 0.035, 0.038), M.copper, nz);
      mesh(new THREE.ConeGeometry(0.018, 0.048, 14).rotateX(Math.PI), M.brass, nz, 0, -0.04, 0);
    }
    mesh(new THREE.SphereGeometry(0.018, 12, 10), hotNozzleMat, R.turret, 0, -0.18, 0.048);
    const coolRingMat = new THREE.MeshBasicMaterial({ color: 0x5cc8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const coolRing = mesh(new THREE.TorusGeometry(0.22, 0.014, 10, 32).rotateX(Math.PI / 2), coolRingMat, R.headCarrier, 0, -0.22, 0);

    rigs.print = { ...R, spools, activeSpoolMat, hotNozzleMat, coolRing, coolRingMat, headHomeY: 0.86, headDropDist: 0.20 };
  }

  /* ── RIG 2: CARVE (5-Axis CNC & Rotary ATC Milling Center) ── */
  {
    const R = createArticulatedRigChassis(RIG_SPECS.carve);
    // 6-Slot Cast-Iron T-Bed + Self-Centering Motorized Vise Jaws
    mesh(B(1.70, 0.036, 0.66), gunmetal, R.workBed, 0, 0.018, 0);
    for (let i = -2; i <= 2; i++) mesh(B(1.62, 0.008, 0.022), M.brass, R.workBed, 0, 0.038, i * 0.11);
    const jaws = [];
    for (const sx of [-1, 1]) {
      const jg = new THREE.Group(); jg.position.set(sx * 0.72, 0.058, 0); R.workBed.add(jg);
      mesh(B(0.11, 0.064, 0.44), M.brass, jg);
      mesh(B(0.03, 0.072, 0.44), chrome, jg, -sx * 0.06, 0.004, 0);
      mesh(C(0.016, 0.20, 12).rotateZ(Math.PI / 2), brushedSteel, jg, sx * 0.12, 0, 0);
      jaws.push({ g: jg, sx });
    }

    // Left Wing: 6-Tool Automatic Tool-Changer (ATC) Rotary Carousel!
    const atcWheel = new THREE.Group(); atcWheel.position.set(0.04, 0.44, 0); R.wingL.add(atcWheel);
    mesh(C(0.028, 0.42, 14), darkCast, R.wingL, 0.04, 0.22, 0);
    mesh(C(0.16, 0.028, 24), M.brass, atcWheel);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const tx = Math.cos(a) * 0.125, tz = Math.sin(a) * 0.125;
      mesh(C(0.022, 0.045, 12), gunmetal, atcWheel, tx, -0.02, tz);
      mesh(new THREE.ConeGeometry(0.014, 0.085, 10).rotateX(Math.PI), chrome, atcWheel, tx, -0.075, tz);
    }

    // Right Wing: Copper Cyclone Dust-Collector & Articulated Coolant Nozzle
    const cyclone = new THREE.Group(); R.wingR.add(cyclone);
    mesh(C(0.095, 0.34, 20), M.copper, cyclone, 0, 0.38, 0);
    mesh(new THREE.ConeGeometry(0.095, 0.20, 20).rotateX(Math.PI), M.copper, cyclone, 0, 0.14, 0);
    mesh(C(0.038, 0.18, 14), brushedSteel, cyclone, 0, 0.58, 0);

    // Heavy Ribbed Cast-Iron Portal Arch + Finned High-Speed Spindle + Swing-Down Buffing/Gilding Finish Wheel
    const colH = 0.94;
    for (const sx of [-0.84, 0.84]) {
      mesh(B(0.095, colH, 0.15), darkCast, R.gantryPivot, sx, colH * 0.5, 0);
      mesh(B(0.045, colH * 0.84, 0.032), M.brass, R.gantryPivot, sx, colH * 0.48, 0.082);
    }
    mesh(B(1.86, 0.105, 0.16), darkCast, R.upperBridge, 0, 0, 0);
    for (const dy of [-0.03, 0.04]) mesh(C(0.018, 1.68, 14).rotateZ(Math.PI / 2), chrome, R.upperBridge, 0, dy, 0.095);

    mesh(B(0.22, 0.16, 0.15), darkCast, R.headCarrier, 0, 0.04, 0);
    const spindle = new THREE.Group(); R.turret.add(spindle);
    mesh(C(0.068, 0.19, 24), brushedSteel, spindle, 0, -0.04, 0);
    mesh(C(0.076, 0.036, 24), M.brass, spindle, 0, 0.04, 0);
    mesh(C(0.034, 0.052, 6), gunmetal, spindle, 0, -0.15, 0);
    mesh(new THREE.ConeGeometry(0.022, 0.11, 8).rotateX(Math.PI), chrome, spindle, 0, -0.22, 0);

    // Auxiliary Swing-Down Polishing / Gilding / Arcane-Charge Finish Head
    const finishArm = new THREE.Group(); finishArm.position.set(0.16, -0.04, 0.06); finishArm.rotation.z = 1.25; R.headCarrier.add(finishArm);
    mesh(C(0.010, 0.18, 10), M.brass, finishArm, 0, -0.09, 0);
    const buffWheel = mesh(C(0.055, 0.026, 20).rotateX(Math.PI / 2), std({ color: 0xf4dfb0, roughness: 0.55, metalness: 0.35 }), finishArm, 0, -0.19, 0);
    const finishHaloMat = new THREE.MeshBasicMaterial({ color: 0xffd269, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const finishHalo = mesh(new THREE.TorusGeometry(0.12, 0.012, 8, 28).rotateX(Math.PI / 2), finishHaloMat, finishArm, 0, -0.20, 0);

    rigs.carve = { ...R, spindle, atcWheel, jaws, cyclone, finishArm, buffWheel, finishHalo, finishHaloMat, headHomeY: 0.84, headDropDist: 0.21 };
  }

  /* ── RIG 3: CARD PRESS (Heavy Eccentric Toggle-Press, Foil-Stamper & Die-Cut Line) ── */
  {
    const R = createArticulatedRigChassis(RIG_SPECS.card);
    // Illuminated Precision Folio Registration Bed
    const regTex = canvasTex(512, 320, (x, w, h) => {
      x.fillStyle = '#18120c'; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(240,196,90,0.55)'; x.lineWidth = 3; x.strokeRect(18, 18, w - 36, h - 36);
      x.setLineDash([10, 6]); x.strokeRect(52, 36, w - 104, h - 72); x.setLineDash([]);
      for (let gx = 80; gx < w - 60; gx += 48) for (let gy = 60; gy < h - 50; gy += 48) {
        x.fillStyle = 'rgba(240,196,90,0.22)'; x.beginPath(); x.arc(gx, gy, 3, 0, Math.PI * 2); x.fill();
      }
      x.fillStyle = '#f0c45a'; x.font = '700 18px ui-monospace, Menlo, monospace';
      x.fillText('GALLERY FOLIO · HOT-FOIL & DIE-CUT PLATEN', 34, h - 28);
    });
    mesh(B(1.74, 0.032, 0.70), darkCast, R.workBed, 0, 0.016, 0);
    mesh(B(1.64, 0.012, 0.62), std({ map: regTex, roughness: 0.28, metalness: 0.35 }), R.workBed, 0, 0.036, 0);
    for (const [rx, rz] of [[-0.76, -0.26], [0.76, -0.26], [-0.76, 0.26], [0.76, 0.26]]) {
      mesh(B(0.075, 0.028, 0.075), M.brass, R.workBed, rx, 0.042, rz);
    }

    // Left Wing: Twin Gold & Custom-Pigment Metallic Foil Unwind Reels + Tension Dancer Rollers
    const foilSpools = [];
    const rigFoilMat = std({ color: 0x9f1239, roughness: 0.26, metalness: 0.68, emissive: 0x9f1239, emissiveIntensity: 0.16 });
    mesh(B(0.08, 0.60, 0.16), darkCast, R.wingL, -0.02, 0.32, 0);
    for (const [dy, mat] of [[0.24, rigFoilMat], [0.48, M.brass]]) {
      const rl = mesh(C(0.085, 0.24, 24).rotateX(Math.PI / 2), mat, R.wingL, 0.06, dy, 0);
      foilSpools.push(rl);
    }

    // Right Wing: Monumental 8-Spoke Cast-Iron & Brass Press Flywheel + Blank Feeder Stack
    const flywheel = new THREE.Group(); flywheel.position.set(0.06, 0.42, 0); R.wingR.add(flywheel);
    mesh(B(0.09, 0.46, 0.14), darkCast, R.wingR, -0.02, 0.24, 0);
    mesh(new THREE.TorusGeometry(0.24, 0.032, 12, 36).rotateY(Math.PI / 2), M.brass, flywheel);
    mesh(C(0.055, 0.08, 18).rotateZ(Math.PI / 2), darkCast, flywheel);
    for (let k = 0; k < 8; k++) {
      const sp = mesh(B(0.018, 0.46, 0.024), brushedSteel, flywheel);
      sp.rotation.x = (k * Math.PI) / 8;
    }

    // Gantry: Twin Heavy Press Frames + Foil/Ink Distribution Rollers + Heated Brass Stamping Chase
    const colH = 0.92;
    for (const sx of [-0.82, 0.82]) {
      mesh(B(0.09, colH, 0.14), darkCast, R.gantryPivot, sx, colH * 0.5, 0);
      mesh(B(0.03, colH * 0.88, 0.04), M.brass, R.gantryPivot, sx * 1.03, colH * 0.48, 0);
    }
    mesh(B(1.82, 0.095, 0.16), darkCast, R.upperBridge, 0, 0, 0);
    const inkRollers = [
      mesh(C(0.048, 1.48, 24).rotateZ(Math.PI / 2), M.brass, R.upperBridge, 0, -0.14, 0.08),
      mesh(C(0.038, 1.48, 20).rotateZ(Math.PI / 2), M.copper, R.upperBridge, 0, -0.24, 0.04),
    ];

    // Wide Heated Stamping Chase Head + 4 Chrome Guide Rods + Optical QC Scan Curtain
    mesh(B(0.86, 0.068, 0.44), darkCast, R.turret, 0, -0.10, 0);
    const diePlateMat = std({ color: 0xd9a83e, roughness: 0.22, metalness: 0.88, emissive: 0x000000 });
    mesh(B(0.88, 0.028, 0.46), diePlateMat, R.turret, 0, -0.145, 0);
    for (const sx of [-0.32, 0.32]) for (const sz of [-0.14, 0.14]) {
      mesh(C(0.020, 0.22, 12), chrome, R.turret, sx, 0.01, sz);
    }
    const cardScanMat = new THREE.MeshBasicMaterial({ color: 0xffdf7a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const cardScanBar = mesh(B(1.18, 0.012, 0.045), cardScanMat, R.workBed, 0, 0.062, 0);

    rigs.card = { ...R, flywheel, foilSpools, rigFoilMat, inkRollers, diePlateMat, cardScanBar, cardScanMat, headHomeY: 0.82, headDropDist: 0.20, stampPulse: 0 };
  }

  /* ── RIG 4: NEON (High-Voltage Noble-Gas Glass-Bending & Bombardment Manifold) ── */
  {
    const R = createArticulatedRigChassis(RIG_SPECS.neon);
    // Refractory Firebrick Hearth + Heavy Copper Busbars + 8 Ceramic HV Stand-offs
    mesh(B(1.66, 0.030, 0.62), darkCast, R.workBed, 0, 0.015, 0);
    for (const sz of [-0.20, 0.20]) mesh(B(1.56, 0.016, 0.038), M.copper, R.workBed, 0, 0.036, sz);
    for (let i = -3; i <= 3; i++) {
      mesh(C(0.022, 0.052, 14), M.cream, R.workBed, i * 0.22, 0.048, -0.20);
    }

    // Left & Right Wings: Twin Glowing Noble-Gas Fractionation Columns + Traveling Arc Rings!
    const gasGlowMats = [], arcRings = [];
    for (const W of [R.wingL, R.wingR]) {
      for (const dz of [-0.10, 0.10]) {
        mesh(C(0.068, 0.50, 22), glassMat, W, 0, 0.30, dz);
        const gm = new THREE.MeshBasicMaterial({ color: 0xff5a2a, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false });
        gasGlowMats.push(gm);
        mesh(C(0.046, 0.44, 16), gm, W, 0, 0.30, dz);
        const ar = mesh(new THREE.TorusGeometry(0.058, 0.008, 8, 20).rotateX(Math.PI / 2), gm, W, 0, 0.30, dz);
        arcRings.push(ar);
        for (const dy of [0.05, 0.55]) mesh(C(0.076, 0.032, 20), M.brass, W, 0, dy, dz);
      }
      mesh(new THREE.TorusGeometry(0.09, 0.010, 8, 24), M.copper, W, 0, 0.30, 0);
    }

    const colH = 0.94;
    for (const sx of [-0.80, 0.80]) mesh(C(0.032, colH, 16), M.brass, R.gantryPivot, sx, colH * 0.5, 0);
    mesh(C(0.028, 1.72, 16).rotateZ(Math.PI / 2), M.copper, R.upperBridge, 0, 0, 0);

    // Quad Articulated Ribbon-Burner Plasma Torch Array
    mesh(B(0.42, 0.056, 0.12), M.brass, R.turret, 0, -0.02, 0);
    const torches = [], flameMat = new THREE.MeshBasicMaterial({ color: 0x6ce0ff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const sx of [-0.15, -0.05, 0.05, 0.15]) {
      const torch = new THREE.Group(); torch.position.set(sx, -0.08, 0); torch.rotation.z = sx * 1.2; R.turret.add(torch);
      mesh(C(0.016, 0.13, 12), M.copper, torch);
      const flame = mesh(new THREE.ConeGeometry(0.020, 0.085, 12).rotateX(Math.PI), flameMat, torch, 0, -0.095, 0);
      torches.push({ torch, flame, sx });
    }

    rigs.neon = { ...R, gasGlowMats, arcRings, torches, flameMat, headHomeY: 0.84, headDropDist: 0.18 };
  }

  /* ── RIG 5: LASER (Dual-Galvo Optical Gimbal & 6-Jaw Self-Centering Crystal Chuck) ── */
  {
    const R = createArticulatedRigChassis(RIG_SPECS.laser);
    const chuck = new THREE.Group(); chuck.position.set(0, 0.028, 0); R.workBed.add(chuck);
    mesh(C(0.42, 0.038, 42), brushedSteel, chuck);
    mesh(new THREE.TorusGeometry(0.43, 0.016, 12, 48).rotateX(Math.PI / 2), M.brass, chuck, 0, 0.014, 0);
    const chuckJaws = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const jaw = mesh(B(0.058, 0.036, 0.18), M.brass, chuck, Math.sin(a) * 0.29, 0.032, Math.cos(a) * 0.29);
      jaw.rotation.y = a;
      chuckJaws.push({ jaw, a });
    }

    // Left Wing: Coherent Laser Resonator Barrel; Right Wing: 45° Dichroic Mirror Tower
    mesh(C(0.065, 0.56, 20), brushedSteel, R.wingL, 0, 0.32, 0);
    for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(0.074, 0.010, 8, 20).rotateX(Math.PI / 2), M.brass, R.wingL, 0, 0.14 + i * 0.12, 0);
    mesh(B(0.11, 0.52, 0.11), gunmetal, R.wingR, 0, 0.28, 0);
    const mirror45 = mesh(C(0.07, 0.02, 24), glassMat, R.wingR, -0.02, 0.56, 0);
    mirror45.rotation.z = Math.PI / 4;

    const colH = 0.96;
    for (const sx of [-0.78, 0.78]) mesh(B(0.068, colH, 0.11), brushedSteel, R.gantryPivot, sx, colH * 0.5, 0);
    mesh(B(1.70, 0.075, 0.13), brushedSteel, R.upperBridge, 0, 0, 0);

    mesh(B(0.22, 0.14, 0.18), gunmetal, R.turret, 0, -0.02, 0);
    mesh(C(0.058, 0.11, 24), chrome, R.turret, 0, -0.11, 0);
    const laserRingMat = new THREE.MeshBasicMaterial({ color: 0x5affb0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    mesh(new THREE.TorusGeometry(0.056, 0.010, 10, 32).rotateX(Math.PI / 2), laserRingMat, R.turret, 0, -0.17, 0);

    // Live 3D Optical Laser Ray Path (Resonator -> Mirror -> Galvo Head -> Workpiece!) + Cryo/Optical Curtain
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x5affb0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const crossBeam = mesh(C(0.006, 1.92, 8).rotateZ(Math.PI / 2), beamMat, R.deck, 0, 0.60, -0.04);
    const downBeam = mesh(C(0.008, 1.0, 8).translate(0, -0.5, 0), beamMat, R.turret, 0, -0.17, 0);
    const laserSheetMat = new THREE.MeshBasicMaterial({ color: 0x7ef7ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const laserSheet = mesh(new THREE.PlaneGeometry(1.15, 0.48), laserSheetMat, R.workBed, 0, 0.25, 0.02);

    rigs.laser = { ...R, chuck, chuckJaws, laserRingMat, beamMat, crossBeam, downBeam, laserSheet, laserSheetMat, headHomeY: 0.86, headDropDist: 0.19 };
  }

  /* ── RIG 6: SYNTH (6-Coil Magnetic Matrix & Dual Articulated Servo Manipulator Arms) ── */
  {
    const R = createArticulatedRigChassis(RIG_SPECS.synth);
    mesh(B(1.68, 0.030, 0.64), gunmetal, R.workBed, 0, 0.015, 0);
    const coilRings = [];
    for (const cx of [-0.48, 0, 0.48]) for (const cz of [-0.14, 0.14]) {
      mesh(new THREE.TorusGeometry(0.12, 0.012, 8, 28).rotateX(Math.PI / 2), M.copper, R.workBed, cx, 0.034, cz);
      const fm = new THREE.MeshBasicMaterial({ color: 0xc58aff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const fr = mesh(new THREE.TorusGeometry(0.10, 0.009, 8, 24).rotateX(Math.PI / 2), fm, R.workBed, cx, 0.044, cz);
      coilRings.push({ fr, fm, cx, cz });
    }

    // Left & Right Wings: Articulated Multi-Joint Servo Manipulator Arms (live animated!)
    const servoArms = [];
    for (const [W, sgn] of [[R.wingL, 1], [R.wingR, -1]]) {
      mesh(C(0.065, 0.12, 18), M.brass, W, 0, 0.06, 0);
      const lower = new THREE.Group(); lower.position.set(0, 0.12, 0); lower.rotation.z = -sgn * 0.28; W.add(lower);
      mesh(B(0.055, 0.34, 0.065), gunmetal, lower, 0, 0.17, 0);
      mesh(new THREE.SphereGeometry(0.046, 14, 10), M.brass, lower, 0, 0.35, 0);
      const upper = new THREE.Group(); upper.position.set(0, 0.35, 0); upper.rotation.z = -sgn * 0.65; lower.add(upper);
      mesh(B(0.044, 0.28, 0.052), brushedSteel, upper, 0, 0.14, 0);
      const claws = [];
      for (const py of [-0.028, 0.028]) claws.push(mesh(B(0.014, 0.08, 0.018), M.brass, upper, py, 0.31, 0));
      const emitterMat = new THREE.MeshBasicMaterial({ color: 0xc58aff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
      mesh(new THREE.SphereGeometry(0.022, 10, 8), emitterMat, upper, 0, 0.30, 0);
      servoArms.push({ lower, upper, claws, emitterMat, sgn });
    }

    const colH = 0.94;
    for (const sx of [-0.80, 0.80]) {
      mesh(C(0.038, colH, 16), gunmetal, R.gantryPivot, sx, colH * 0.5, 0);
      mesh(new THREE.SphereGeometry(0.055, 16, 12), M.brass, R.gantryPivot, sx, colH, 0);
    }
    mesh(B(1.72, 0.065, 0.10), M.brass, R.upperBridge, 0, 0, 0);

    mesh(C(0.11, 0.075, 24), M.brass, R.turret, 0, -0.02, 0);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      mesh(C(0.022, 0.12, 12), chrome, R.turret, Math.cos(a) * 0.07, -0.10, Math.sin(a) * 0.07);
    }
    const synthHaloMat = new THREE.MeshBasicMaterial({ color: 0xc58aff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const synthHalo = mesh(new THREE.TorusGeometry(0.26, 0.014, 10, 32).rotateX(Math.PI / 2), synthHaloMat, R.headCarrier, 0, -0.22, 0);

    rigs.synth = { ...R, coilRings, servoArms, synthHalo, synthHaloMat, headHomeY: 0.84, headDropDist: 0.19 };
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     2B. 6 SWAPPABLE BACK-WALL CRAFT SUPPLY INSTALLATIONS + REAR-ONLY PIPES!
     · Each mode family owns its own dedicated wall installation inside the
       3.48m × 1.28m Walnut & Brass Back-Wall Bay (`z = -1.29`):
         - `neon`  : Classic Twin Noble-Gas Columns + 5 Gauges + 3 Brass Valves
         - `print` : 6-Spool Polymer Rack + Twin Silica Dryers + Bowden Header
         - `carve` : Overhead Riveted Cyclone Suction Trunk + Saw/Chisel Wall Rack
         - `card`  : Master Paper/Silk Web Roll + 3 Foil Rolls + Hanging Proofs
         - `laser` : Precision Optical Collimator Rail + Helical Copper Cryo Dewars
         - `synth` : Slate Copper-Busbar Knife-Switchboard + Toroid Coils + Flasks
     · All connecting pipes sit STRICTLY AT THE REAR (`z = -1.25 .. -0.92`) in
       muted rubber, satin copper, steel & aged brass — zero foreground clutter!
     ═══════════════════════════════════════════════════════════════════════════ */
  const periphRoot = new THREE.Group();
  periphRoot.name = 'backwall-installations-and-rear-pipes';
  root.add(periphRoot);

  const zb = -1.31, cxR = PLAT.x;
  const matteRubber = std({ color: 0x1e2024, roughness: 0.82, metalness: 0.12 });
  const slateMat = std({ color: 0x22262c, roughness: 0.68, metalness: 0.25 });

  function makeWallPlaque(parent, label) {
    const tex = canvasTex(384, 52, (x, w, h) => {
      x.fillStyle = '#9b7231'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#5b3d12'; x.lineWidth = 3; x.strokeRect(3, 3, w - 6, h - 6);
      x.fillStyle = '#3a240a'; x.font = '700 18px ui-monospace, Menlo, monospace';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(label, w / 2, h / 2 + 1);
    });
    mesh(new THREE.PlaneGeometry(0.66, 0.082), std({ map: tex, roughness: 0.42, metalness: 0.58 }), parent, 0, -0.16, 0.036);
  }

  function makeWallDial(parent, lx, ly, r) {
    const z = 0.036;
    mesh(C(r, 0.045, 24).rotateX(Math.PI / 2), M.iron, parent, lx, ly, z);
    mesh(new THREE.CircleGeometry(r * 0.86, 24), M.dial, parent, lx, ly, z + 0.024);
    mesh(new THREE.TorusGeometry(r * 0.93, r * 0.07, 8, 28), M.brass, parent, lx, ly, z + 0.024);
    const nGeo = B(r * 0.72, r * 0.05, 0.006);
    nGeo.translate(r * 0.3, 0, 0);
    const needle = mesh(nGeo, M.iron, parent, lx, ly, z + 0.030);
    return { m: needle, a: 2.3 };
  }

  // Shared Lower Rear Header Bar & 3 Brass Handwheel Valves (`y = 1.64, z = -1.22`)
  mesh(C(0.022, 2.92, 12).rotateZ(Math.PI / 2), M.brass, periphRoot, cxR, 1.62, -1.24);
  const wallValves = [];
  for (const fx of [cxR - 0.66, cxR, cxR + 0.66]) {
    mesh(B(0.07, 0.07, 0.06), darkCast, periphRoot, fx, 1.62, -1.24);
    const vg = new THREE.Group();
    vg.position.set(fx, 1.62, -1.19);
    periphRoot.add(vg);
    mesh(new THREE.TorusGeometry(0.042, 0.007, 8, 22), M.brass, vg);
    mesh(B(0.082, 0.008, 0.006), M.brass, vg);
    mesh(B(0.008, 0.082, 0.006), M.brass, vg);
    wallValves.push({ g: vg, x: fx, spin: 0 });
  }

  const wallBays = {};
  function createWallBayShell() {
    // Hinged at top cornice (`y = 2.80, z = -1.29`) so each wall bay folds smoothly in/out!
    const piv = new THREE.Group();
    piv.position.set(cxR, 2.80, zb + 0.02);
    piv.visible = false;
    periphRoot.add(piv);
    return piv;
  }

  /* ── WALL 1: NEON (Preserving the Classic Twin Noble-Gas Columns & 5 Dials!) ── */
  {
    const W = createWallBayShell();
    makeWallPlaque(W, 'NOBLE GAS · HV MANIFOLD');
    const gasMats = [], needles = [];
    for (const sx of [-1, 1]) {
      const lx = sx * 1.42, ly = -0.62, lz = 0.06;
      mesh(C(0.09, 0.05, 20), M.brass, W, lx, ly - 0.32, lz);
      mesh(C(0.09, 0.05, 20), M.brass, W, lx, ly + 0.32, lz);
      for (const a of [0.8, 2.4, 4.0, 5.6]) {
        mesh(C(0.006, 0.60, 6), M.brass, W, lx + Math.cos(a) * 0.085, ly, lz + Math.sin(a) * 0.085);
      }
      mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.60, 24, 1, true), glassMat, W, lx, ly, lz);
      const gm = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      gasMats.push(gm);
      mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.56, 16, 1, true), gm, W, lx, ly, lz);
      mesh(C(0.016, 0.42, 10), M.brass, W, lx, ly + 0.52, lz);
    }
    mesh(C(0.015, 2.84, 10).rotateZ(Math.PI / 2), M.copper, W, 0, -0.10, 0.04);
    for (const [dx, dy, r] of [[-0.82, -0.62, 0.14], [-0.34, -0.62, 0.11], [0.34, -0.62, 0.11], [0.82, -0.62, 0.14], [0, -0.50, 0.10]]) {
      needles.push(makeWallDial(W, dx, dy, r));
    }
    wallBays.neon = { piv: W, gasMats, needles };
  }

  /* ── WALL 2: PRINT (6-Spool Polymer Filament Rack + Bowden Sight-Header + Twin Silica Dryers) ── */
  {
    const W = createWallBayShell();
    makeWallPlaque(W, 'POLYMER · FILAMENT DRYER RACK');
    const wallSpools = [], spoolMats = [], needles = [];
    for (const ry of [-0.42, -0.86]) {
      mesh(C(0.014, 2.24, 12).rotateZ(Math.PI / 2), brushedSteel, W, 0, ry, 0.09);
      for (const bx of [-1.08, 0, 1.08]) mesh(B(0.04, 0.04, 0.11), darkCast, W, bx, ry, 0.045);
    }
    const spoolCols = [0xe8e2d5, 0x2c3036, 0xc89d54, 0xa8b0b8, 0x7c8794, 0xd4b88c];
    [[-0.74, -0.42], [0, -0.42], [0.74, -0.42], [-0.74, -0.86], [0, -0.86], [0.74, -0.86]].forEach(([sx, sy], idx) => {
      const sp = new THREE.Group(); sp.position.set(sx, sy, 0.09); W.add(sp);
      mesh(C(0.14, 0.014, 24).rotateX(Math.PI / 2), darkCast, sp, 0, 0, -0.028);
      mesh(C(0.14, 0.014, 24).rotateX(Math.PI / 2), darkCast, sp, 0, 0, 0.028);
      const sm = std({ color: spoolCols[idx], roughness: 0.40, emissive: spoolCols[idx], emissiveIntensity: idx === 1 ? 0.22 : 0.04 });
      spoolMats.push(sm);
      mesh(C(0.118, 0.048, 22).rotateX(Math.PI / 2), sm, sp);
      mesh(C(0.032, 0.068, 14).rotateX(Math.PI / 2), M.brass, sp);
      wallSpools.push(sp);
      mesh(C(0.005, 0.36, 6), matteRubber, W, sx * 0.65, sy - 0.22, 0.05).rotation.z = sx * 0.32;
    });
    // Illuminated Bowden Supply Manifold Tube across lower wall bay
    const bowdenMat = std({ color: 0xe8e2d5, emissive: 0xe8e2d5, emissiveIntensity: 0.35, roughness: 0.25 });
    mesh(C(0.014, 1.96, 12).rotateZ(Math.PI / 2), bowdenMat, W, 0, -1.04, 0.08);
    // Sliding Brass Active-Spool Selector Ring
    const spoolSelector = mesh(new THREE.TorusGeometry(0.155, 0.010, 8, 28), M.brass, W, -0.74, -0.42, 0.125);
    const silicaMat = std({ color: 0xb87a28, roughness: 0.65 });
    for (const sx of [-1.42, 1.42]) {
      mesh(C(0.085, 0.56, 20), glassMat, W, sx, -0.64, 0.06);
      mesh(C(0.068, 0.48, 16), silicaMat, W, sx, -0.66, 0.06);
      mesh(C(0.092, 0.042, 20), M.brass, W, sx, -0.35, 0.06);
      mesh(C(0.092, 0.042, 20), M.brass, W, sx, -0.93, 0.06);
    }
    needles.push(makeWallDial(W, -1.12, -0.64, 0.09), makeWallDial(W, 1.12, -0.64, 0.09));
    wallBays.print = { piv: W, wallSpools, spoolMats, bowdenMat, spoolSelector, needles };
  }

  /* ── WALL 3: CARVE (Riveted Cyclone Exhaust Trunk + Sliding 4-Billet Timber/Stone Magazine) ── */
  {
    const W = createWallBayShell();
    makeWallPlaque(W, 'CYCLONE · BILLET & CHIP VAULT');
    const needles = [];
    mesh(C(0.072, 2.68, 18).rotateZ(Math.PI / 2), brushedSteel, W, 0, -0.38, 0.08);
    for (const fx of [-1.15, -0.55, 0.55, 1.15]) {
      mesh(new THREE.TorusGeometry(0.078, 0.010, 8, 22).rotateY(Math.PI / 2), M.brass, W, fx, -0.38, 0.08);
    }
    mesh(C(0.16, 0.09, 24).rotateX(Math.PI / 2), darkCast, W, 0, -0.38, 0.09);
    mesh(new THREE.TorusGeometry(0.16, 0.012, 8, 28), M.brass, W, 0, -0.38, 0.138);
    const impeller = new THREE.Group(); impeller.position.set(0, -0.38, 0.135); W.add(impeller);
    for (let k = 0; k < 6; k++) {
      const b = mesh(B(0.24, 0.022, 0.008), M.brass, impeller);
      b.rotation.z = (k * Math.PI) / 6;
    }
    for (const [bx, r] of [[-1.32, 0.13], [-0.96, 0.105], [-0.66, 0.082]]) {
      mesh(C(r, 0.006, 28).rotateX(Math.PI / 2), brushedSteel, W, bx, -0.76, 0.035);
      mesh(C(0.024, 0.012, 14).rotateX(Math.PI / 2), M.brass, W, bx, -0.76, 0.040);
    }
    // 4-Slot Sliding Timber & Mineral Billet Magazine (indexes smoothly on sub-option change!)
    mesh(B(0.86, 0.026, 0.09), M.brass, W, -0.05, -0.96, 0.07);
    const billetCarriage = new THREE.Group(); billetCarriage.position.set(-0.05, -0.82, 0.08); W.add(billetCarriage);
    const billetMats = [];
    [0xb5793f, 0x5e3b23, 0xdcbb88, 0x2b211c].forEach((bHex, bi) => {
      const bm = std({ color: bHex, roughness: 0.58, emissive: bHex, emissiveIntensity: bi === 0 ? 0.22 : 0.02 });
      billetMats.push(bm);
      mesh(B(0.14, 0.22, 0.055), bm, billetCarriage, (bi - 1.5) * 0.18, 0, 0);
      mesh(B(0.15, 0.022, 0.065), M.brass, billetCarriage, (bi - 1.5) * 0.18, -0.11, 0);
    });
    for (const dx of [0.92, 1.36]) {
      mesh(C(0.10, 0.28, 18), M.copper, W, dx, -0.66, 0.08);
      mesh(new THREE.ConeGeometry(0.10, 0.22, 18).rotateX(Math.PI), M.copper, W, dx, -0.91, 0.08);
      mesh(C(0.032, 0.18, 12), brushedSteel, W, dx, -0.48, 0.08);
    }
    needles.push(makeWallDial(W, 0.52, -0.76, 0.11));
    wallBays.carve = { piv: W, impeller, billetCarriage, billetMats, needles };
  }

  /* ── WALL 4: CARD (Master Paper/Silk Web Roll + 3 Foil Spools + Hanging Proofs) ── */
  {
    const W = createWallBayShell();
    makeWallPlaque(W, 'FOLIO MILL · WEB & FOIL VAULT');
    const foilRolls = [], hangingProofs = [], proofMats = [], needles = [];
    for (const sx of [-0.66, 0.66]) mesh(B(0.05, 0.14, 0.14), darkCast, W, sx, -0.42, 0.07);
    const webRoll = new THREE.Group(); webRoll.position.set(0, -0.42, 0.10); W.add(webRoll);
    mesh(C(0.11, 1.22, 24).rotateZ(Math.PI / 2), std({ color: 0xefe6d2, roughness: 0.78 }), webRoll);
    const webBandMat = std({ color: 0x9f1239, roughness: 0.32, metalness: 0.25, emissive: 0x9f1239, emissiveIntensity: 0.24 });
    mesh(C(0.114, 0.48, 24).rotateZ(Math.PI / 2), webBandMat, webRoll);
    mesh(C(0.024, 1.36, 14).rotateZ(Math.PI / 2), M.brass, webRoll);
    foilRolls.push(webRoll);

    [[-0.44, 0xd4a537], [-0.68, 0xb91c1c], [-0.92, 0xcbd5e1]].forEach(([fy, col]) => {
      const fr = mesh(C(0.052, 0.46, 20).rotateZ(Math.PI / 2), std({ color: col, roughness: 0.25, metalness: 0.72 }), W, -1.24, fy, 0.07);
      foilRolls.push(fr);
    });

    mesh(C(0.004, 0.92, 8).rotateZ(Math.PI / 2), M.brass, W, 1.12, -0.58, 0.06);
    [0x991b1b, 0xc89d3c, 0x1e4ed8, 0x10b981].forEach((cHex, i) => {
      const pg = new THREE.Group(); pg.position.set(0.76 + i * 0.24, -0.58, 0.06); W.add(pg);
      mesh(B(0.02, 0.035, 0.02), M.brass, pg, 0, -0.01, 0);
      const pm = std({ color: cHex, roughness: 0.38, emissive: cHex, emissiveIntensity: i === 0 ? 0.20 : 0.04 });
      proofMats.push(pm);
      mesh(B(0.16, 0.23, 0.006), pm, pg, 0, -0.14, 0);
      mesh(B(0.12, 0.18, 0.008), M.cream, pg, 0, -0.14, 0.002);
      hangingProofs.push(pg);
    });
    needles.push(makeWallDial(W, -0.32, -0.84, 0.11), makeWallDial(W, 0.32, -0.84, 0.11));
    wallBays.card = { piv: W, foilRolls, webBandMat, hangingProofs, proofMats, needles };
  }

  /* ── WALL 5: LASER (Precision Optical Collimator Rail + 4-Filter Turret + Cryo Dewars) ── */
  {
    const W = createWallBayShell();
    makeWallPlaque(W, 'OPTICAL BENCH · CRYO DEWAR');
    const lenses = [], needles = [];
    mesh(B(2.16, 0.055, 0.06), brushedSteel, W, 0, -0.54, 0.06);
    const collimatorGlowMat = new THREE.MeshBasicMaterial({ color: 0x5affb0, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
    mesh(C(0.012, 2.12, 12).rotateZ(Math.PI / 2), collimatorGlowMat, W, 0, -0.48, 0.09);
    for (const lx of [-0.78, -0.26, 0.26, 0.78]) {
      const lg = new THREE.Group(); lg.position.set(lx, -0.54, 0.09); W.add(lg);
      mesh(B(0.07, 0.10, 0.05), darkCast, lg, 0, -0.04, 0);
      mesh(new THREE.TorusGeometry(0.078, 0.012, 10, 24), M.brass, lg, 0, 0.06, 0);
      mesh(C(0.072, 0.012, 20).rotateX(Math.PI / 2), glassMat, lg, 0, 0.06, 0);
      lenses.push(lg);
    }
    // 4-Position Dichroic Filter Turret Wheel at center of optical rail!
    const filterWheel = new THREE.Group(); filterWheel.position.set(0, -0.48, 0.125); W.add(filterWheel);
    mesh(C(0.11, 0.012, 24).rotateX(Math.PI / 2), M.brass, filterWheel);
    [0xe8f4ff, 0x7ef2ff, 0xf2cf73, 0xc084fc].forEach((fHex, fi) => {
      const a = (fi / 4) * Math.PI * 2;
      mesh(C(0.032, 0.016, 16).rotateX(Math.PI / 2), std({ color: fHex, emissive: fHex, emissiveIntensity: 0.55, roughness: 0.1 }), filterWheel, Math.cos(a) * 0.062, Math.sin(a) * 0.062, 0);
    });
    for (const sx of [-1.38, 1.38]) {
      mesh(C(0.10, 0.62, 22), brushedSteel, W, sx, -0.64, 0.07);
      mesh(C(0.106, 0.036, 22), M.brass, W, sx, -0.33, 0.07);
      mesh(C(0.106, 0.036, 22), M.brass, W, sx, -0.95, 0.07);
      for (let c = 0; c < 5; c++) {
        mesh(new THREE.TorusGeometry(0.112, 0.008, 8, 22).rotateX(Math.PI / 2), M.copper, W, sx, -0.82 + c * 0.09, 0.07);
      }
    }
    needles.push(makeWallDial(W, -0.48, -0.88, 0.10), makeWallDial(W, 0.48, -0.88, 0.10));
    wallBays.laser = { piv: W, lenses, filterWheel, collimatorGlowMat, needles };
  }

  /* ── WALL 6: SYNTH (Slate Busbar Knife-Switchboard + Toroid Coils + Color-Reactive Bio-Flasks) ── */
  {
    const W = createWallBayShell();
    makeWallPlaque(W, 'HEX-FLUX · BUSBAR & SYNTHESIS');
    const knifeArms = [], flaskMats = [], needles = [];
    mesh(B(1.96, 0.72, 0.028), slateMat, W, 0, -0.64, 0.03);
    for (const by of [-0.42, -0.52, -0.62]) {
      mesh(B(1.80, 0.018, 0.014), M.copper, W, 0, by, 0.05);
    }
    for (const kx of [-0.56, 0, 0.56]) {
      mesh(B(0.06, 0.08, 0.03), M.brass, W, kx, -0.78, 0.05);
      const ka = new THREE.Group(); ka.position.set(kx, -0.80, 0.06); W.add(ka);
      mesh(B(0.018, 0.16, 0.010), M.copper, ka, 0, 0.08, 0);
      mesh(C(0.016, 0.07, 10).rotateZ(Math.PI / 2), darkCast, ka, 0, 0.16, 0.02);
      knifeArms.push(ka);
    }
    for (const tx of [-0.82, 0.82]) {
      mesh(new THREE.TorusGeometry(0.095, 0.026, 10, 24), M.copper, W, tx, -0.78, 0.06);
    }
    for (const [sx, col] of [[-1.38, 0xff5f8f], [1.38, 0x9b7bff]]) {
      mesh(new THREE.SphereGeometry(0.11, 18, 14), glassMat, W, sx, -0.76, 0.08);
      const fm = std({ color: col, emissive: col, emissiveIntensity: 0.38, roughness: 0.25, transparent: true, opacity: 0.84 });
      flaskMats.push(fm);
      mesh(new THREE.SphereGeometry(0.092, 16, 12), fm, W, sx, -0.78, 0.08);
      mesh(C(0.036, 0.24, 14), glassMat, W, sx, -0.56, 0.08);
      mesh(C(0.046, 0.03, 14), M.brass, W, sx, -0.44, 0.08);
    }
    needles.push(makeWallDial(W, -0.28, -0.88, 0.09), makeWallDial(W, 0.28, -0.88, 0.09));
    wallBays.synth = { piv: W, knifeArms, flaskMats, needles };
  }

  /* ── CLEAN REAR-ONLY BULKHEAD DOCKING CONDUITS WITH SUB-OPTION SIGHT-GLASS & PURGE PULSE (`z = -1.25 .. -0.92`) ── */
  const rearCouplers = [];
  const sightGlassMat = std({ color: 0xff5a2a, emissive: 0xff5a2a, emissiveIntensity: 0.55, roughness: 0.18 });
  const purgeRingMat = new THREE.MeshBasicMaterial({ color: 0xff5a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const dx of [-0.66, 0, 0.66]) {
    const wx = cxR + dx;
    mesh(C(0.016, 0.68, 12), M.copper, periphRoot, wx, 1.28, -1.24);
    // Illuminated Glass Sight-Tube Window on Rear Riser (shows live gas / polymer / pigment color!)
    mesh(C(0.022, 0.22, 14), sightGlassMat, periphRoot, wx, 1.28, -1.235);
    mesh(B(0.085, 0.085, 0.065), darkCast, periphRoot, wx, TOP_Y + 0.16, -1.23);
    mesh(C(0.032, 0.04, 14).rotateX(Math.PI / 2), M.brass, periphRoot, wx, TOP_Y + 0.16, -1.195);

    const bellows = mesh(C(0.022, 1.0, 12).rotateX(Math.PI / 2).translate(0, 0, 0.5), matteRubber, periphRoot, wx, TOP_Y + 0.16, -1.19);
    const head = new THREE.Group();
    head.position.set(wx, TOP_Y + 0.16, -1.18);
    periphRoot.add(head);
    mesh(C(0.030, 0.048, 14).rotateX(Math.PI / 2), M.brass, head, 0, 0, 0);
    mesh(C(0.025, 0.022, 14).rotateX(Math.PI / 2), sightGlassMat, head, 0, 0, 0.018);
    mesh(C(0.022, 0.032, 12).rotateX(Math.PI / 2), brushedSteel, head, 0, 0, 0.032);
    const purgeRing = mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 20), purgeRingMat, periphRoot, wx, TOP_Y + 0.16, -1.19);
    rearCouplers.push({ wx, dx, bellows, head, purgeRing, curZ: -1.18 });
  }

  const PUFF_N = 18;
  const puffGeo = new THREE.SphereGeometry(0.018, 8, 6);
  const puffMat = std({ color: 0xd8cfc2, roughness: 0.9, transparent: true, opacity: 0.45 });
  const puffMesh = new THREE.InstancedMesh(puffGeo, puffMat, PUFF_N);
  puffMesh.frustumCulled = false;
  periphRoot.add(puffMesh);
  const puffs = Array.from({ length: PUFF_N }, () => ({ p: V(), v: V(), life: 0, max: 0.4 }));
  let puffIdx = 0;
  const _pmx = new THREE.Matrix4(), _pms = V(), _pmq = new THREE.Quaternion();
  for (let i = 0; i < PUFF_N; i++) { _pmx.makeScale(0.0001, 0.0001, 0.0001); puffMesh.setMatrixAt(i, _pmx); }
  puffMesh.instanceMatrix.needsUpdate = true;

  function emitRearPuffs() {
    if (reduce) return;
    for (const rc of rearCouplers) {
      for (let k = 0; k < 4; k++) {
        const pf = puffs[puffIdx++ % PUFF_N];
        pf.p.set(rc.wx, TOP_Y + 0.16, rc.curZ);
        pf.v.set((Math.random() - 0.5) * 0.45, 0.18 + Math.random() * 0.42, (Math.random() - 0.5) * 0.25);
        pf.max = 0.28 + Math.random() * 0.20;
        pf.life = pf.max;
      }
    }
  }

  const rightWingAnim = new THREE.Group();
  rightWingAnim.position.set(2.06, TOP_Y + 0.04, 0.78);
  rightWingAnim.visible = false;
  periphRoot.add(rightWingAnim);
  const guillotineArm = mesh(B(0.016, 0.08, 0.44), chrome, rightWingAnim, 0, 0.03, 0);

  /* ═══════════════════════════════════════════════════════════════════════════
     3. MULTI-STAGE KINEMATIC STATE & ~2.55s WAVE TRANSFORMATION ENGINE
     ═══════════════════════════════════════════════════════════════════════════ */
  const states = {};
  for (const k of Object.keys(rigs)) {
    states[k] = {
      active: false,
      visible: false,
      phase: 'stowed',
      timer: 0,
      deckPitch: -1.76, deckVel: 0,
      bedOpen: 0, bedVel: 0,
      wingLOpen: 0, wingLVel: 0,
      wingROpen: 0, wingRVel: 0,
      gantryUp: 0, gantryVel: 0,
      bridgeUp: 0, bridgeVel: 0,
      headLock: 0, headVel: 0,
      turretSpin: 0, turretVel: 0,
      propsOpen: [0, 0, 0, 0],
      propsVel: [0, 0, 0, 0],
      wallOpen: 0, wallVel: 0,
      foldSfx: false,
      gearDownSfx: false,
      gearUpSfx: false,
      slamFired: false,
      bedSoundFired: false,
      wingLSound: false,
      wingRSound: false,
      gantrySoundFired: false,
      headSoundFired: false,
      propSound: [false, false, false, false],
      headX: 0,
    };
    rigs[k].pivot.visible = false;
  }
  root.traverse(o => { o.userData.noNav = true; });

  let currentRigId = rigKindForMode(ctx.initialMode || 'neon');
  let latchOpen = 0, latchVel = 0;
  let doorSlide = 0, doorVel = 0;
  let chassisShake = 0, shakeVel = 0;
  let umbCoupled = 1, umbVel = 0, umbSnapFired = true;
  let workDip = 0, workDipVel = 0;
  let wallLevel = 0.18;
  let lastGasSpec = { edge: [1.0, 0.1, 0.025] };
  let transitionCount = 0;
  const _sockW = V();

  function applyWallTransform(id) {
    const wb = wallBays[id], st = states[id];
    if (!wb) return;
    const vis = st.visible && st.wallOpen > 0.01;
    wb.piv.visible = vis;
    if (!vis) return;
    const w = clamp(st.wallOpen, 0, 1.15);
    wb.piv.rotation.x = -(1 - w) * 1.38;
    wb.piv.scale.set(1, Math.max(0.05, 0.35 + 0.65 * w), Math.max(0.05, w));
  }

  // Boot initial rig & matching back-wall installation in locked ready pose
  {
    const st = states[currentRigId];
    st.active = true; st.visible = true; st.phase = 'locked';
    st.deckPitch = 0; st.bedOpen = 1; st.wingLOpen = 1; st.wingROpen = 1;
    st.gantryUp = 1; st.bridgeUp = 1; st.headLock = 1; st.turretSpin = 0;
    st.propsOpen = [1, 1, 1, 1];
    st.wallOpen = 1;
    st.slamFired = st.bedSoundFired = st.wingLSound = st.wingRSound = st.gantrySoundFired = st.headSoundFired = true;
    rigs[currentRigId].pivot.visible = true;
    applyRigTransforms(currentRigId);
    applyWallTransform(currentRigId);
  }

  function applyRigTransforms(id) {
    const R = rigs[id], st = states[id];
    R.pivot.visible = st.visible;
    if (!st.visible) return;

    R.pivot.rotation.x = st.deckPitch;

    const b = clamp(st.bedOpen, 0, 1.28);
    const liftY = 0.044 + 0.068 * b;
    R.workBed.position.y = liftY;
    R.workBed.scale.set(0.84 + 0.16 * clamp(b, 0.01, 1.15), 1, 0.80 + 0.20 * clamp(b, 0.01, 1.15));
    for (const sc of R.scissorArms) {
      sc.arm.position.y = 0.036 + 0.034 * b;
      sc.arm.rotation.x = sc.dir * (0.06 + 0.26 * b);
    }
    if (R.jaws) {
      const clampTight = st.clampAmt || 0;
      for (const j of R.jaws) j.g.position.x = j.sx * (0.82 - 0.14 * clamp(b, 0, 1.15) - 0.14 * clampTight);
    }

    R.wingL.rotation.z = -(1 - st.wingLOpen) * 1.48;
    R.wingL.scale.setScalar(0.55 + 0.45 * clamp(st.wingLOpen, 0.05, 1.2));
    R.wingR.rotation.z = (1 - st.wingROpen) * 1.48;
    R.wingR.scale.setScalar(0.55 + 0.45 * clamp(st.wingROpen, 0.05, 1.2));

    const g = st.gantryUp;
    R.gantryPivot.rotation.x = (1 - g) * 1.48;
    for (const s of R.gantryStruts) {
      s.stCyl.rotation.x = -0.25 - 0.42 * clamp(g, 0, 1.2);
    }

    R.upperBridge.position.y = 0.82 + 0.14 * st.bridgeUp;

    const h = st.headLock;
    const extraStamp = R.stampPulse ? Math.sin(R.stampPulse * Math.PI) * 0.24 : 0;
    const livePlunge = id === currentRigId ? workDip : 0;
    R.headCarrier.position.y = R.headHomeY + (1 - h) * 0.24 - h * R.headDropDist - extraStamp - livePlunge;
    R.headCarrier.position.x = st.headX;
    R.turret.rotation.y = st.turretSpin + (st.liveYaw || 0);
    R.turret.rotation.x = (1 - clamp(h, 0, 1.18)) * -0.65 + (st.livePitch || 0);

    for (let i = 0; i < 4; i++) {
      const po = st.propsOpen[i];
      const P = R.frontProps[i];
      P.rotation.x = (1 - po) * 1.52 + (st.propNod && i === 0 ? st.propNod : 0);
      P.scale.setScalar(Math.max(0.01, 0.4 + 0.6 * clamp(po, 0, 1.25)));
    }
  }

  function switchToMode(mode, { silent = false } = {}) {
    const nextRigId = rigKindForMode(mode);
    if (nextRigId === currentRigId && states[nextRigId].phase !== 'retracting') {
      return false;
    }

    const prevId = currentRigId;
    currentRigId = nextRigId;
    transitionCount++;

    if (reduce || silent) {
      for (const k of Object.keys(states)) {
        const on = k === nextRigId;
        const s = states[k];
        s.active = on; s.visible = on; s.phase = on ? 'locked' : 'stowed';
        s.deckPitch = on ? 0 : -1.76; s.deckVel = 0;
        s.bedOpen = on ? 1 : 0; s.bedVel = 0;
        s.wingLOpen = on ? 1 : 0; s.wingLVel = 0;
        s.wingROpen = on ? 1 : 0; s.wingRVel = 0;
        s.gantryUp = on ? 1 : 0; s.gantryVel = 0;
        s.bridgeUp = on ? 1 : 0; s.bridgeVel = 0;
        s.headLock = on ? 1 : 0; s.headVel = 0;
        s.turretSpin = 0; s.turretVel = 0;
        s.propsOpen = on ? [1, 1, 1, 1] : [0, 0, 0, 0];
        s.propsVel = [0, 0, 0, 0];
        s.wallOpen = on ? 1 : 0; s.wallVel = 0;
        applyRigTransforms(k);
        applyWallTransform(k);
      }
      umbCoupled = 1; umbVel = 0; umbSnapFired = true;
      return true;
    }

    umbSnapFired = false;
    emitRearPuffs();
    if (sfx && sfx.playPipeUncouple) sfx.playPipeUncouple();

    if (prevId && prevId !== nextRigId && states[prevId].visible) {
      const out = states[prevId];
      out.active = false;
      out.phase = 'retracting';
      out.timer = 0;
      out.foldSfx = false;
      out.gearDownSfx = false;
    }

    const inc = states[nextRigId];
    const wasMidFlight = inc.visible && inc.phase === 'retracting';
    inc.active = true;
    inc.visible = true;
    inc.phase = 'deploying';
    inc.timer = wasMidFlight ? 0.80 : 0;
    if (!wasMidFlight) {
      inc.deckPitch = -1.76; inc.deckVel = 0;
      inc.bedOpen = 0; inc.bedVel = 0;
      inc.wingLOpen = 0; inc.wingLVel = 0;
      inc.wingROpen = 0; inc.wingRVel = 0;
      inc.gantryUp = 0; inc.gantryVel = 0;
      inc.bridgeUp = 0; inc.bridgeVel = 0;
      inc.headLock = 0; inc.headVel = 0;
      inc.turretSpin = Math.PI * 2; inc.turretVel = 0;
      inc.propsOpen = [0, 0, 0, 0];
      inc.propsVel = [0, 0, 0, 0];
      inc.wallOpen = 0; inc.wallVel = 0;
    }
    inc.gearUpSfx = false;
    inc.slamFired = false;
    inc.bedSoundFired = false;
    inc.wingLSound = false;
    inc.wingRSound = false;
    inc.gantrySoundFired = false;
    inc.headSoundFired = false;
    inc.propSound = [false, false, false, false];

    latchOpen = 1;
    if (sfx) sfx.playLatchUnlock();
    applyRigTransforms(nextRigId);
    applyWallTransform(nextRigId);
    return true;
  }

  function pulseWall(worldX) {
    let best = wallValves[0];
    for (const v of wallValves) if (Math.abs(v.x - worldX) < Math.abs(best.x - worldX)) best = v;
    best.spin += 3.2;
  }

  function updateWall(dt, time, gasSpec, active, level) {
    wallLevel = level;
    if (gasSpec) lastGasSpec = gasSpec;
    for (const v of wallValves) {
      v.spin *= Math.exp(-dt * 3);
      v.g.rotation.z += v.spin * dt;
    }
  }

  function triggerCardStamp() {
    if (rigs.card) {
      rigs.card.stampPulse = 0.001;
      if (sfx) sfx.playCardPressStamp();
    }
    shakeVel -= 0.06;
  }

  function triggerWorkPulse(strength = 1) {
    const s = clamp(Number(strength) || 1, 0.2, 2);
    const st = states[currentRigId];
    if (st && st.visible) {
      st.headVel -= 0.55 * s;
    }
    workDipVel += 0.45 * s;
    if (currentRigId === 'card' && rigs.card) {
      rigs.card.stampPulse = 0.001;
    }
    shakeVel -= 0.04 * s;
  }

  let subColorObj = new THREE.Color(0xff5a2a);
  let subColorHexStr = '#ff5a2a';
  let subPurgeT = 2.0;
  let subSlotIdx = 0;
  let filterWheelTarget = 0;
  let billetTargetX = -0.05;
  let spoolTargetPos = { x: -0.74, y: -0.42 };
  let knifeFlipPulse = 0;

  /** Trigger synchronized sub-option switching FX across rear supply pipes, back-wall installation & active rig! */
  function triggerSubOptionSwitch(hexColor, subIdx = 0, opts = {}) {
    const clean = typeof hexColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(hexColor) ? hexColor.toLowerCase() : '#ff5a2a';
    subColorHexStr = clean;
    subColorObj.set(clean);
    subSlotIdx = Math.max(0, Math.min(5, Number(subIdx) || 0));
    subPurgeT = 0;

    // 1. Rear Sight-Glass Supply Conduits & Purge Pulse Rings
    sightGlassMat.color.copy(subColorObj);
    sightGlassMat.emissive.copy(subColorObj);
    purgeRingMat.color.copy(subColorObj);
    puffMat.color.copy(subColorObj).lerp(new THREE.Color(0xffffff), 0.45);
    for (const v of wallValves) v.spin += 4.5;
    if (!opts.silent) {
      emitRearPuffs();
      if (sfx && sfx.playSubOptionSwitch) sfx.playSubOptionSwitch(currentRigId);
    }

    // 2. PRINT: Index active wall polymer spool + Bowden tube + rig primary filament spool!
    if (wallBays.print) {
      const coords = [[-0.74, -0.42], [0, -0.42], [0.74, -0.42], [-0.74, -0.86], [0, -0.86], [0.74, -0.86]];
      const sIdx = subSlotIdx % 6;
      spoolTargetPos = { x: coords[sIdx][0], y: coords[sIdx][1] };
      wallBays.print.bowdenMat.color.copy(subColorObj);
      wallBays.print.bowdenMat.emissive.copy(subColorObj);
      wallBays.print.spoolMats.forEach((sm, idx) => {
        if (idx === sIdx) { sm.color.copy(subColorObj); sm.emissive.copy(subColorObj); sm.emissiveIntensity = 0.42; }
        else sm.emissiveIntensity = 0.03;
      });
    }
    if (rigs.print && rigs.print.activeSpoolMat) {
      rigs.print.activeSpoolMat.color.copy(subColorObj);
      rigs.print.activeSpoolMat.emissive.copy(subColorObj);
    }
    if (currentRigId === 'print' && states.print.visible && !opts.silent) {
      states.print.turretSpin += (Math.PI * 2) / 3;
    }

    // 3. CARVE: Slide wall 4-slot timber/stone billet carriage + spin ATC 6-tool carousel!
    if (wallBays.carve) {
      const bIdx = subSlotIdx % 4;
      billetTargetX = -0.05 - (bIdx - 1.5) * 0.18;
      wallBays.carve.billetMats.forEach((bm, idx) => {
        if (idx === bIdx) { bm.color.copy(subColorObj); bm.emissive.copy(subColorObj); bm.emissiveIntensity = 0.30; }
        else bm.emissiveIntensity = 0.02;
      });
    }
    if (rigs.carve && rigs.carve.atcWheel && currentRigId === 'carve' && !opts.silent) {
      rigs.carve.atcSpinBoost = 2.6;
    }

    // 4. CARD: Tint Master Web Roll + Rig Foil Unwind Reel + Hanging Proofs + spin web feed!
    if (wallBays.card) {
      wallBays.card.webBandMat.color.copy(subColorObj);
      wallBays.card.webBandMat.emissive.copy(subColorObj);
      if (wallBays.card.proofMats[0]) {
        wallBays.card.proofMats[0].color.copy(subColorObj);
        wallBays.card.proofMats[0].emissive.copy(subColorObj);
      }
    }
    if (rigs.card && rigs.card.rigFoilMat) {
      rigs.card.rigFoilMat.color.copy(subColorObj);
      rigs.card.rigFoilMat.emissive.copy(subColorObj);
    }

    // 5. LASER: Rotate 4-filter dichroic crystal wheel 90° + shift collimator rail & laser wavelength!
    filterWheelTarget = (subSlotIdx % 4) * (Math.PI / 2);
    if (wallBays.laser) {
      wallBays.laser.collimatorGlowMat.color.copy(subColorObj);
    }

    // 6. SYNTH: Snap copper knife-switches + shift reagent flasks, magnetic coils & servo emitters!
    knifeFlipPulse = 1.0;
    if (wallBays.synth) {
      wallBays.synth.flaskMats.forEach((fm, idx) => {
        fm.color.copy(subColorObj).offsetHSL(idx * 0.08, 0, 0);
        fm.emissive.copy(fm.color);
      });
    }
    if (rigs.synth) {
      rigs.synth.synthHaloMat.color.copy(subColorObj);
      for (const cr of rigs.synth.coilRings) cr.fm.color.copy(subColorObj);
      for (const sa of rigs.synth.servoArms) sa.emitterMat.color.copy(subColorObj);
    }

    // Gentle tactile head nod on active rig
    if (!opts.silent) {
      workDipVel += 0.22;
      shakeVel -= 0.018;
    }
  }

  let anyTransitioningNow = false;

  function update(dt, time, arg3 = false, arg4 = 0) {
    let activeX = PLAT.x, activeY = PLAT.y + 0.12, forming = false, finishing = false, finishProg = 0;
    let ctl = { lever: false, valve: false, sw: false }, mode = 'neon', gasColor = null, craftStep = -1;
    if (arg3 && typeof arg3 === 'object') {
      activeX = arg3.activeX ?? PLAT.x;
      activeY = arg3.activeY ?? (PLAT.y + 0.12);
      forming = !!arg3.forming;
      finishing = !!arg3.finishing;
      finishProg = Number(arg3.finishProg) || 0;
      if (arg3.ctl) ctl = arg3.ctl;
      if (arg3.mode) mode = arg3.mode;
      gasColor = arg3.gasColor || null;
      if (arg3.craftStep !== undefined) craftStep = arg3.craftStep;
    } else {
      forming = !!arg3;
      activeX = PLAT.x + (Number(arg4) || 0);
    }
    void activeY;

    const workBusy = forming || finishing || ctl.lever || ctl.valve || craftStep >= 0;
    const dipTarget = forming ? 0.11 + 0.025 * Math.sin(time * 22) : finishing ? 0.07 : craftStep === 2 ? 0.16 : craftStep >= 0 ? 0.06 : 0;
    [workDip, workDipVel] = stepSpring(workDip, workDipVel, dipTarget, 260, 22, dt);

    [chassisShake, shakeVel] = stepSpring(chassisShake, shakeVel, 0, 620, 26, dt);
    root.position.y = chassisShake;

    let anyTransitioning = false;
    let pitNeedOpen = false;
    let dominantPitch = 0;
    let readyToCouple = true;

    for (const [id, st] of Object.entries(states)) {
      if (!st.visible) continue;
      const R = rigs[id];

      if (st.phase === 'retracting') {
        anyTransitioning = true;
        pitNeedOpen = true;
        readyToCouple = false;
        st.timer += dt;

        if (!st.foldSfx && st.timer > 0.08) {
          st.foldSfx = true;
          if (sfx && sfx.playFoldRetract) sfx.playFoldRetract();
        }
        [st.wallOpen, st.wallVel] = stepSpring(st.wallOpen, st.wallVel, 0, 260, 22, dt);

        for (let i = 0; i < 4; i++) {
          [st.propsOpen[i], st.propsVel[i]] = stepSpring(st.propsOpen[i], st.propsVel[i], 0, 380, 26, dt);
        }
        [st.headLock, st.headVel] = stepSpring(st.headLock, st.headVel, 0, 340, 24, dt);
        if (st.timer > 0.08) {
          [st.wingLOpen, st.wingLVel] = stepSpring(st.wingLOpen, st.wingLVel, 0, 290, 22, dt);
          [st.wingROpen, st.wingRVel] = stepSpring(st.wingROpen, st.wingRVel, 0, 290, 22, dt);
          [st.bridgeUp, st.bridgeVel] = stepSpring(st.bridgeUp, st.bridgeVel, 0, 300, 22, dt);
        }
        if (st.timer > 0.16) {
          [st.gantryUp, st.gantryVel] = stepSpring(st.gantryUp, st.gantryVel, 0, 260, 20, dt);
          [st.bedOpen, st.bedVel] = stepSpring(st.bedOpen, st.bedVel, 0, 280, 22, dt);
        }

        if (st.timer > 0.34) {
          if (!st.gearDownSfx) {
            st.gearDownSfx = true;
            if (sfx && sfx.playGearDrive) sfx.playGearDrive(false);
          }
          [st.deckPitch, st.deckVel] = stepSpring(st.deckPitch, st.deckVel, -1.80, 155, 16, dt);
          dominantPitch = st.deckPitch;
        }
        if (st.deckPitch < -1.66 || st.timer > 1.02) {
          st.visible = false;
          st.phase = 'stowed';
          R.pivot.visible = false;
          if (wallBays[id]) wallBays[id].piv.visible = false;
          continue;
        }
      } else if (st.phase === 'deploying') {
        anyTransitioning = true;
        st.timer += dt;
        if (st.timer < 1.34) pitNeedOpen = true;
        if (st.timer < 2.24) readyToCouple = false;

        if (st.timer >= 0.65) {
          [st.wallOpen, st.wallVel] = stepSpring(st.wallOpen, st.wallVel, 1, 165, 14.5, dt);
        }

        if (st.timer >= 0.76) {
          if (!st.gearUpSfx) {
            st.gearUpSfx = true;
            if (sfx && sfx.playGearDrive) sfx.playGearDrive(true);
          }
          [st.deckPitch, st.deckVel] = stepSpring(st.deckPitch, st.deckVel, 0, 138, 12.6, dt);
          dominantPitch = st.deckPitch;
          if (!st.slamFired && st.deckPitch > -0.08) {
            st.slamFired = true;
            shakeVel = -0.22;
            if (sfx) sfx.playDeckSlam(1.1);
          }
        }

        if (st.timer >= 1.32) {
          if (!st.bedSoundFired) { st.bedSoundFired = true; if (sfx) sfx.playSubAssemblyPop(0); }
          [st.bedOpen, st.bedVel] = stepSpring(st.bedOpen, st.bedVel, 1, 210, 15.5, dt);
        }

        if (st.timer >= 1.50) {
          if (!st.wingLSound) { st.wingLSound = true; if (sfx) sfx.playSubAssemblyPop(1); }
          [st.wingLOpen, st.wingLVel] = stepSpring(st.wingLOpen, st.wingLVel, 1, 185, 13.5, dt);
        }

        if (st.timer >= 1.66) {
          if (!st.wingRSound) { st.wingRSound = true; if (sfx) sfx.playSubAssemblyPop(2); }
          [st.wingROpen, st.wingRVel] = stepSpring(st.wingROpen, st.wingRVel, 1, 185, 13.5, dt);
        }

        if (st.timer >= 1.80) {
          if (!st.gantrySoundFired) { st.gantrySoundFired = true; if (sfx) sfx.playSubAssemblyPop(3); }
          [st.gantryUp, st.gantryVel] = stepSpring(st.gantryUp, st.gantryVel, 1, 175, 12.8, dt);
        }
        if (st.timer >= 1.94) {
          [st.bridgeUp, st.bridgeVel] = stepSpring(st.bridgeUp, st.bridgeVel, 1, 220, 15.0, dt);
        }

        if (st.timer >= 2.06) {
          if (!st.headSoundFired) {
            st.headSoundFired = true;
            latchOpen = 0;
            if (sfx) sfx.playToolheadLock();
          }
          [st.headLock, st.headVel] = stepSpring(st.headLock, st.headVel, 1, 240, 15.5, dt);
          [st.turretSpin, st.turretVel] = stepSpring(st.turretSpin, st.turretVel, 0, 190, 15.0, dt);
        }

        for (let i = 0; i < 4; i++) {
          const pt = 2.16 + i * 0.075;
          if (st.timer >= pt) {
            if (!st.propSound[i]) {
              st.propSound[i] = true;
              if (i % 2 === 0 && sfx) sfx.playSubAssemblyPop(4 + i);
            }
            [st.propsOpen[i], st.propsVel[i]] = stepSpring(st.propsOpen[i], st.propsVel[i], 1, 260, 15.5, dt);
          }
        }

        if (
          st.timer > 2.68 &&
          Math.abs(st.deckPitch) < 0.005 &&
          Math.abs(st.gantryUp - 1) < 0.008 &&
          Math.abs(st.headLock - 1) < 0.008 &&
          Math.abs(st.propsOpen[3] - 1) < 0.01
        ) {
          st.deckPitch = 0; st.bedOpen = 1; st.wingLOpen = 1; st.wingROpen = 1;
          st.gantryUp = 1; st.bridgeUp = 1; st.headLock = 1; st.turretSpin = 0;
          st.propsOpen = [1, 1, 1, 1];
          st.wallOpen = 1;
          st.phase = 'locked';
          latchOpen = 0;
        }
      }

      const isCur = id === currentRigId && st.phase === 'locked';
      const sweepX = finishing ? Math.sin(finishProg * Math.PI * 2 - Math.PI / 2) * 0.56 : 0;
      const wantX = isCur
        ? (forming ? clamp(activeX - PLAT.x, -0.68, 0.68) : finishing ? sweepX : craftStep === 1 ? Math.sin(time * 8) * 0.42 : 0)
        : 0;
      st.headX += (wantX - st.headX) * (1 - Math.exp(-dt * (forming || finishing || craftStep >= 0 ? 15 : 4)));
      st.liveYaw = isCur && !reduce ? (forming ? Math.sin(time * 16) * 0.14 : finishing ? Math.sin(time * 8) * 0.22 : 0) : 0;
      st.livePitch = isCur && !reduce ? (forming ? Math.cos(time * 19) * 0.06 : 0) : 0;
      st.propNod = isCur && !reduce && workBusy ? -0.18 + Math.sin(time * 6) * 0.06 : 0;

      const wb = wallBays[id];
      if (wb && wb.needles) {
        wb.needles.forEach((n, idx) => {
          const tgt = 2.35 - (isCur && workBusy ? 1.35 : wallLevel * 1.4) - idx * 0.18 + (reduce ? 0 : Math.sin(time * 1.4 + idx) * 0.03);
          n.a += (tgt - n.a) * (1 - Math.exp(-dt * 4));
          n.m.rotation.z = n.a;
        });
      }

      const subSurge = subPurgeT < 0.75 ? (1 - subPurgeT / 0.75) : 0;

      if (id === 'print') {
        if (!reduce && R.spools) {
          const spRate = isCur && forming ? 5.8 : isCur && subSurge > 0 ? 7.5 * subSurge : isCur && ctl.sw ? 1.6 : 0.35;
          R.spools[0].rotation.x += dt * spRate;
          R.spools[1].rotation.x -= dt * spRate * 0.85;
          if (wb && wb.wallSpools) {
            wb.wallSpools.forEach((ws, idx) => { ws.rotation.z += dt * (isCur && (forming || subSurge > 0) ? 3.2 : 0.15) * (idx % 2 ? -1 : 1); });
          }
        }
        if (wb && wb.spoolSelector) {
          wb.spoolSelector.position.x += (spoolTargetPos.x - wb.spoolSelector.position.x) * (1 - Math.exp(-dt * 14));
          wb.spoolSelector.position.y += (spoolTargetPos.y - wb.spoolSelector.position.y) * (1 - Math.exp(-dt * 14));
          wb.bowdenMat.emissiveIntensity = 0.28 + subSurge * 0.95;
        }
        if (R.hotNozzleMat) {
          if (isCur && subSurge > 0.15) R.hotNozzleMat.color.copy(subColorObj);
          else if (isCur && (forming || ctl.sw)) R.hotNozzleMat.color.setHex(forming ? 0xff9436 : 0xffd27a);
          else R.hotNozzleMat.color.copy(subColorObj);
        }
        if (R.coolRing) {
          const showCool = isCur && (finishing || ctl.valve || subSurge > 0.25);
          R.coolRingMat.color.copy(subSurge > 0.25 ? subColorObj : new THREE.Color(0x5cc8ff));
          R.coolRingMat.opacity += ((showCool ? 0.68 : 0) - R.coolRingMat.opacity) * (1 - Math.exp(-dt * 12));
          R.coolRing.position.y = -0.18 - (finishing ? Math.sin(finishProg * Math.PI) * 0.14 : 0.05 * Math.sin(time * 8));
          R.coolRing.scale.setScalar(1 + 0.18 * Math.sin(time * 14));
        }
      }

      if (id === 'carve') {
        const wantClamp = isCur && (ctl.sw || forming || finishing || subSurge > 0.3) ? 1 : 0;
        st.clampAmt = (st.clampAmt || 0) + (wantClamp - (st.clampAmt || 0)) * (1 - Math.exp(-dt * 12));
        if (wb && wb.billetCarriage) {
          wb.billetCarriage.position.x += (billetTargetX - wb.billetCarriage.position.x) * (1 - Math.exp(-dt * 14));
        }
        if (R.atcSpinBoost > 0) R.atcSpinBoost = Math.max(0, R.atcSpinBoost - dt * 3.5);
        if (!reduce) {
          R.spindle.rotation.y += dt * (isCur && forming ? 42 : isCur && ctl.sw ? 18 : 4.0);
          R.atcWheel.rotation.y += dt * (st.phase === 'deploying' ? 4.5 : (R.atcSpinBoost || 0) * 4.2 + (isCur && forming ? 1.4 : 0.2));
          if (wb && wb.impeller) wb.impeller.rotation.z -= dt * (isCur && (forming || finishing || subSurge > 0.2) ? 18 : 2.2);
          if (R.cyclone && isCur && (forming || finishing)) {
            R.cyclone.position.x = Math.sin(time * 48) * 0.004;
          } else if (R.cyclone) R.cyclone.position.x = 0;
        }
        if (R.finishArm) {
          const finOn = isCur && (finishing || ctl.valve);
          const tgtRot = finOn ? 0.0 : 1.25;
          R.finishArm.rotation.z += (tgtRot - R.finishArm.rotation.z) * (1 - Math.exp(-dt * 12));
          if (!reduce && finOn) R.buffWheel.rotation.z += dt * 26;
          R.finishHaloMat.color.copy(subSurge > 0.2 ? subColorObj : new THREE.Color(mode === 'rune' ? 0x62d8ff : mode === 'stone' ? 0xffcf4a : 0xffb86c));
          R.finishHaloMat.opacity += ((finOn ? 0.72 : 0) - R.finishHaloMat.opacity) * (1 - Math.exp(-dt * 12));
        }
      }

      if (id === 'card') {
        const activePress = isCur && (forming || finishing || R.stampPulse > 0 || craftStep >= 0 || subSurge > 0.15);
        if (!reduce) {
          R.flywheel.rotation.x += dt * (activePress ? 9.5 : 1.1);
          for (const rl of R.foilSpools) rl.rotation.z += dt * (activePress ? 5.4 : 0.25);
          for (const ir of R.inkRollers) ir.rotation.x += dt * (activePress ? 6.2 : 0.4);
          if (wb && wb.foilRolls) {
            for (const fr of wb.foilRolls) fr.rotation.x += dt * (activePress ? 3.4 : 0.12);
          }
          if (wb && wb.hangingProofs) {
            wb.hangingProofs.forEach((hp, idx) => {
              hp.rotation.z = Math.sin(time * (activePress ? 5.2 : 1.3) + idx * 1.1) * (activePress ? 0.11 : 0.025);
            });
          }
        }
        R.diePlateMat.emissive.setHex(isCur && (ctl.sw || forming || craftStep === 2) ? 0x552804 : 0x000000);
        const scanOn = isCur && (finishing || ctl.valve || craftStep === 0 || craftStep === 3 || subSurge > 0.3);
        if (subSurge > 0.3) R.cardScanMat.color.copy(subColorObj);
        else R.cardScanMat.color.setHex(craftStep === 0 ? 0xff7a3c : 0x6ef7ff);
        R.cardScanMat.opacity += ((scanOn ? 0.68 : 0) - R.cardScanMat.opacity) * (1 - Math.exp(-dt * 14));
        R.cardScanBar.position.z = Math.sin(time * 7.5) * 0.24;
      }

      if (id === 'neon') {
        if (!reduce && R.torches) {
          const hot = isCur && (forming || ctl.lever);
          R.flameMat.color.setHex(hot ? 0xffa44a : 0x6ce0ff);
          R.torches.forEach((tc, idx) => {
            tc.torch.rotation.z = tc.sx * (hot ? 0.45 : 1.2) + (hot ? Math.sin(time * 24 + idx) * 0.08 : 0);
            tc.flame.scale.set(1, hot ? 1.85 + 0.35 * Math.sin(time * 38 + idx) : 0.85, 1);
          });
          R.arcRings.forEach((ar, idx) => {
            const sp = isCur && (finishing || ctl.valve || ctl.sw || subSurge > 0.1) ? 3.4 : 0.6;
            ar.position.y = 0.08 + ((time * sp + idx * 0.25) % 1) * 0.44;
          });
        }
        const gc = gasColor || lastGasSpec.edge;
        if (R.gasGlowMats && gc) {
          const mult = (isCur && (finishing || ctl.valve || ctl.sw) ? 1.2 : 0.72) + subSurge * 0.65;
          for (const gm of R.gasGlowMats) gm.color.setRGB(gc[0] * mult, gc[1] * mult, gc[2] * mult);
        }
        if (wb && wb.gasMats && gc) {
          const fl = reduce ? 1 : 0.85 + 0.15 * Math.sin(time * 13.1) * Math.sin(time * 7.3);
          for (const gm of wb.gasMats) gm.color.setRGB(gc[0], gc[1], gc[2]).multiplyScalar((0.22 + wallLevel * 0.50 + subSurge * 0.55) * fl);
        }
      }

      if (id === 'laser') {
        const tight = isCur && (ctl.sw || forming || finishing) ? 1 : 0;
        st.chuckTight = (st.chuckTight || 0) + (tight - (st.chuckTight || 0)) * (1 - Math.exp(-dt * 12));
        for (const cj of R.chuckJaws) {
          const rad = 0.29 - 0.055 * st.chuckTight;
          cj.jaw.position.set(Math.sin(cj.a) * rad, 0.032, Math.cos(cj.a) * rad);
        }
        if (wb && wb.filterWheel) {
          wb.filterWheel.rotation.z += (filterWheelTarget - wb.filterWheel.rotation.z) * (1 - Math.exp(-dt * 12));
        }
        if (!reduce) {
          R.chuck.rotation.y += dt * (isCur && forming ? 3.2 : isCur && finishing ? 5.0 : 0.42);
          if (wb && wb.lenses) {
            wb.lenses.forEach((lg, idx) => {
              lg.position.x = [-0.78, -0.26, 0.26, 0.78][idx] + (isCur && (workBusy || subSurge > 0.1) ? Math.sin(time * 5.0 + idx) * 0.07 : 0);
            });
          }
        }
        R.beamMat.color.copy(subColorObj);
        R.laserRingMat.color.copy(subColorObj);
        const fireBeam = isCur && (forming || ctl.lever || subSurge > 0.2);
        R.beamMat.opacity += ((fireBeam ? 0.82 : isCur && ctl.sw ? 0.22 : 0) - R.beamMat.opacity) * (1 - Math.exp(-dt * 18));
        R.downBeam.scale.y = Math.max(0.18, 0.44 - workDip);
        const sheetOn = isCur && (finishing || ctl.valve);
        R.laserSheetMat.color.copy(subColorObj);
        R.laserSheetMat.opacity += ((sheetOn ? 0.34 : 0) - R.laserSheetMat.opacity) * (1 - Math.exp(-dt * 12));
        R.laserSheet.position.y = 0.16 + 0.14 * Math.sin(time * 6.5);
      }

      if (id === 'synth') {
        if (knifeFlipPulse > 0) knifeFlipPulse = Math.max(0, knifeFlipPulse - dt * 2.4);
        if (!reduce && R.servoArms) {
          R.servoArms.forEach((sa, idx) => {
            const reach = isCur && (forming || finishing || ctl.lever || ctl.valve || subSurge > 0.2);
            const ph = time * (forming ? 9.5 : 5.0) + idx * Math.PI;
            const tgtLower = reach ? -sa.sgn * (0.58 + 0.16 * Math.sin(ph)) : -sa.sgn * 0.28;
            const tgtUpper = reach ? -sa.sgn * (0.95 + 0.24 * Math.cos(ph * 1.3)) : -sa.sgn * 0.65;
            sa.lower.rotation.z += (tgtLower - sa.lower.rotation.z) * (1 - Math.exp(-dt * 10));
            sa.lower.rotation.y = reach ? Math.sin(ph * 0.7) * 0.28 : 0;
            sa.upper.rotation.z += (tgtUpper - sa.upper.rotation.z) * (1 - Math.exp(-dt * 12));
            const pinch = reach ? 0.014 + 0.014 * Math.abs(Math.sin(ph * 2)) : 0.028;
            sa.claws[0].position.x = -pinch;
            sa.claws[1].position.x = pinch;
            sa.emitterMat.opacity = reach ? 0.90 : 0.30;
          });
          R.coilRings.forEach((cr, idx) => {
            const pulse = isCur && (workBusy || subSurge > 0.1) ? 0.32 + 0.55 * Math.max(0, Math.sin(time * 9 - idx * 0.9)) : 0.06;
            cr.fm.opacity = pulse;
            const sc = 0.85 + 0.35 * ((time * 1.8 + idx * 0.17) % 1);
            cr.fr.scale.setScalar(sc);
          });
          if (wb && wb.knifeArms) {
            const closed = isCur && (workBusy || ctl.sw) && knifeFlipPulse < 0.5;
            wb.knifeArms.forEach(ka => {
              const tgt = closed ? 0.04 : knifeFlipPulse > 0.5 ? 0.95 : 0.68;
              ka.rotation.x += (tgt - ka.rotation.x) * (1 - Math.exp(-dt * 15));
            });
          }
        }
        const haloOn = isCur && (finishing || ctl.valve || subSurge > 0.25);
        R.synthHaloMat.opacity += ((haloOn ? 0.68 : 0) - R.synthHaloMat.opacity) * (1 - Math.exp(-dt * 12));
        R.synthHalo.position.y = -0.18 - 0.14 * Math.sin(time * 7);
      }

      if (R.stampPulse > 0) {
        R.stampPulse += dt * 3.0;
        if (R.stampPulse >= 1) R.stampPulse = 0;
      }

      applyRigTransforms(id);
      applyWallTransform(id);
    }

    anyTransitioningNow = anyTransitioning;

    const coupleGoal = readyToCouple ? 1 : 0;
    if (readyToCouple && !umbSnapFired && umbCoupled < 0.65) {
      umbSnapFired = true;
      emitRearPuffs();
      if (sfx && sfx.playPipeCouple) sfx.playPipeCouple();
    }
    [umbCoupled, umbVel] = stepSpring(umbCoupled, umbVel, coupleGoal, readyToCouple ? 230 : 310, readyToCouple ? 16 : 22, dt);
    const cClamped = clamp(umbCoupled, 0, 1.05);

    if (subPurgeT < 1.2) subPurgeT += dt * 1.65;
    const purgeActive = subPurgeT < 1.0;
    purgeRingMat.opacity = purgeActive ? Math.sin(subPurgeT * Math.PI) * 0.92 : 0;
    sightGlassMat.emissiveIntensity = 0.42 + (purgeActive ? Math.sin(subPurgeT * Math.PI) * 1.15 : 0.12 * Math.sin(time * 3.2));

    const activeRigObj = rigs[currentRigId];
    activeRigObj.pivot.updateMatrixWorld(true);
    rearCouplers.forEach(rc => {
      _sockW.set(rc.dx, 0.16, -0.075);
      activeRigObj.gantryPivot.localToWorld(_sockW);
      const parkedZ = -1.19;
      const dockedZ = Math.max(-1.16, Math.min(-0.88, _sockW.z));
      rc.curZ = parkedZ + (dockedZ - parkedZ) * cClamped;
      rc.head.position.set(rc.wx, TOP_Y + 0.16, rc.curZ);
      const len = Math.max(0.02, rc.curZ - (-1.20));
      rc.bellows.scale.set(1, 1, len);
      rc.purgeRing.visible = purgeActive;
      if (purgeActive) {
        rc.purgeRing.position.set(rc.wx, TOP_Y + 0.16, lerp(-1.22, rc.curZ, subPurgeT));
        rc.purgeRing.scale.setScalar(0.85 + 0.55 * Math.sin(subPurgeT * Math.PI));
      }
    });

    let anyPuff = false;
    for (let i = 0; i < PUFF_N; i++) {
      const pf = puffs[i];
      if (pf.life > 0) {
        anyPuff = true;
        pf.life -= dt;
        pf.p.addScaledVector(pf.v, dt);
        pf.v.multiplyScalar(Math.exp(-dt * 4));
        const k = Math.max(0, pf.life / pf.max);
        const sc = (1 - k) * 1.6 + 0.3;
        _pmx.compose(pf.p, _pmq, _pms.set(sc, sc, sc));
      } else {
        _pmx.makeScale(0.0001, 0.0001, 0.0001);
      }
      puffMesh.setMatrixAt(i, _pmx);
    }
    if (anyPuff) puffMesh.instanceMatrix.needsUpdate = true;

    if (!reduce) {
      const cardActive = currentRigId === 'card' && workBusy;
      guillotineArm.rotation.x = -0.28 + (cardActive ? Math.abs(Math.sin(time * 6.5)) * 0.42 : 0.04 * Math.sin(time * 1.4));
    }

    [doorSlide, doorVel] = stepSpring(doorSlide, doorVel, pitNeedOpen ? 1 : 0, 240, 20, dt);
    const dOff = clamp(doorSlide, 0, 1.08) * 0.56;
    pitDoorL.position.x = -pitDoorW * 0.5 - dOff;
    pitDoorR.position.x = pitDoorW * 0.5 + dOff;
    pitGlowMat.opacity = 0.24 + 0.55 * clamp(doorSlide, 0, 1);

    for (const dg of driveGears) {
      dg.mainG.rotation.x = dominantPitch * 2.2;
      dg.idlerG.rotation.x = -dominantPitch * 3.1;
    }
    for (const bp of bayPistons) {
      const comp = clamp(-dominantPitch / 1.8, 0, 1);
      bp.barrel.rotation.x = -0.38 - comp * 0.55;
      bp.rodPiston.position.y = 0.28 - comp * 0.14;
    }

    const flapTarget = pitNeedOpen ? -0.78 : 0;
    bayFlap.rotation.x += (flapTarget - bayFlap.rotation.x) * (1 - Math.exp(-dt * 14));

    [latchOpen, latchVel] = stepSpring(latchOpen, latchVel, anyTransitioning ? 1 : 0, 320, 22, dt);
    for (const L of latches) {
      L.paw.rotation.x = -0.85 * clamp(latchOpen, -0.1, 1.3);
    }

    beaconGlassMat.color.setHex(anyTransitioning ? 0xff9a24 : 0x48ff7a);
    for (const bc of beacons) {
      bc.reflector.rotation.y += dt * (anyTransitioning ? 14 : workBusy ? 6.5 : 1.5);
    }
  }

  return {
    root,
    rigs,
    wallBays,
    switchToMode,
    pulseWall,
    updateWall,
    triggerCardStamp,
    triggerWorkPulse,
    triggerSubOptionSwitch,
    get subColor() { return subColorHexStr; },
    update,
    get activeRig() { return currentRigId; },
    get isTransitioning() { return anyTransitioningNow; },
    get benchShake() { return chassisShake || 0; },
    get umbilicalCoupled() { return +umbCoupled.toFixed(3); },
    get state() {
      const st = states[currentRigId];
      return {
        activeRig: currentRigId,
        badge: RIG_SPECS[currentRigId].badge,
        title: RIG_SPECS[currentRigId].title,
        phase: st.phase,
        deckPitch: +st.deckPitch.toFixed(3),
        bedOpen: +st.bedOpen.toFixed(3),
        wingLOpen: +st.wingLOpen.toFixed(3),
        wingROpen: +st.wingROpen.toFixed(3),
        gantryUp: +st.gantryUp.toFixed(3),
        headLock: +st.headLock.toFixed(3),
        wallOpen: +st.wallOpen.toFixed(3),
        umbilicals: +umbCoupled.toFixed(3),
        transitions: transitionCount,
      };
    },
  };
}
