#!/usr/bin/env node
/* Builds real binary glTF 2.0 (.glb) 3D models for the 30 bespoke items in material-world/models/,
   complementing the 20 CC0 Poly Pizza .glb models so all 50 items are standalone .glb 3D assets. */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(ROOT, 'material-world/models');

// Load Three.js r128 in Node
const threeCode = fs.readFileSync(path.join(ROOT, 'philosophers-island/vendor/three.min.js'), 'utf8');
const sandbox = { window: {}, self: {}, document: { createElementNS: () => ({ style: {} }) }, console, Math, Float32Array, Uint32Array, Uint16Array, Uint8Array };
sandbox.window = sandbox; sandbox.self = sandbox;
vm.createContext(sandbox);
vm.runInContext(threeCode, sandbox);
const THREE = sandbox.THREE;

/* ---- Binary glTF 2.0 (.glb) Exporter ---- */
function exportGLB(rootGroup) {
  rootGroup.updateMatrixWorld(true);
  const materials = [];
  const matMap = new Map();
  const meshes = [];
  const nodes = [];
  const bufferViews = [];
  const accessors = [];
  const chunks = [];
  let byteOffset = 0;

  function pushBuf(typedArr, target) {
    const buf = Buffer.from(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength);
    const pad = (4 - (buf.length % 4)) % 4;
    const viewIdx = bufferViews.length;
    const bv = { buffer: 0, byteOffset, byteLength: buf.length };
    if (target) bv.target = target;
    bufferViews.push(bv);
    chunks.push(buf);
    if (pad) chunks.push(Buffer.alloc(pad));
    byteOffset += buf.length + pad;
    return viewIdx;
  }

  function srgbToLinear(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function getMatIndex(m) {
    const col = m.color || new THREE.Color(0xffffff);
    const em = m.emissive || new THREE.Color(0x000000);
    const rough = m.roughness != null ? m.roughness : 0.6;
    const metal = m.metalness != null ? m.metalness : 0.0;
    const op = m.transparent && m.opacity != null ? m.opacity : 1.0;
    const key = [col.r.toFixed(3), col.g.toFixed(3), col.b.toFixed(3), rough.toFixed(2), metal.toFixed(2), op.toFixed(2), em.r.toFixed(2), em.g.toFixed(2), em.b.toFixed(2)].join('|');
    if (matMap.has(key)) return matMap.get(key);
    const def = {
      pbrMetallicRoughness: {
        baseColorFactor: [srgbToLinear(col.r), srgbToLinear(col.g), srgbToLinear(col.b), op],
        metallicFactor: metal,
        roughnessFactor: rough
      },
      doubleSided: !!m.side
    };
    if (op < 0.999) def.alphaMode = 'BLEND';
    if (em.r > 0.001 || em.g > 0.001 || em.b > 0.001) {
      const ei = m.emissiveIntensity != null ? m.emissiveIntensity : 1;
      def.emissiveFactor = [Math.min(1, srgbToLinear(em.r) * ei), Math.min(1, srgbToLinear(em.g) * ei), Math.min(1, srgbToLinear(em.b) * ei)];
    }
    const idx = materials.length;
    materials.push(def);
    matMap.set(key, idx);
    return idx;
  }

  const childIndices = [];
  rootGroup.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const geo = obj.geometry.clone();
    geo.applyMatrix4(obj.matrixWorld);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const posAttr = geo.attributes.position;
    const norAttr = geo.attributes.normal;
    if (!posAttr || posAttr.count === 0) return;

    const posArr = new Float32Array(posAttr.count * 3);
    const norArr = new Float32Array(norAttr.count * 3);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
      posArr[i * 3] = x; posArr[i * 3 + 1] = y; posArr[i * 3 + 2] = z;
      if (x < min[0]) min[0] = x; if (y < min[1]) min[1] = y; if (z < min[2]) min[2] = z;
      if (x > max[0]) max[0] = x; if (y > max[1]) max[1] = y; if (z > max[2]) max[2] = z;
      const nx = norAttr.getX(i), ny = norAttr.getY(i), nz = norAttr.getZ(i);
      const nl = Math.hypot(nx, ny, nz) || 1;
      norArr[i * 3] = nx / nl; norArr[i * 3 + 1] = ny / nl; norArr[i * 3 + 2] = nz / nl;
    }

    const posView = pushBuf(posArr, 34962);
    const posAcc = accessors.length;
    accessors.push({ bufferView: posView, componentType: 5126, count: posAttr.count, type: 'VEC3', min, max });

    const norView = pushBuf(norArr, 34962);
    const norAcc = accessors.length;
    accessors.push({ bufferView: norView, componentType: 5126, count: norAttr.count, type: 'VEC3' });

    const prim = { attributes: { POSITION: posAcc, NORMAL: norAcc }, material: getMatIndex(obj.material || {}) };
    if (geo.index) {
      const idxSrc = geo.index.array;
      const use32 = posAttr.count > 65535;
      const idxArr = use32 ? new Uint32Array(idxSrc) : new Uint16Array(idxSrc);
      const idxView = pushBuf(idxArr, 34963);
      const idxAcc = accessors.length;
      accessors.push({ bufferView: idxView, componentType: use32 ? 5125 : 5123, count: idxArr.length, type: 'SCALAR' });
      prim.indices = idxAcc;
    }

    const meshIdx = meshes.length;
    meshes.push({ primitives: [prim] });
    const nodeIdx = nodes.length;
    nodes.push({ mesh: meshIdx });
    childIndices.push(nodeIdx);
  });

  const rootIdx = nodes.length;
  nodes.push({ name: 'Root', children: childIndices });

  const gltf = {
    asset: { version: '2.0', generator: 'Minest-MaterialWorld-CAD-1.0', copyright: 'CC0 1.0 Public Domain' },
    scene: 0,
    scenes: [{ nodes: [rootIdx] }],
    nodes,
    meshes,
    materials,
    bufferViews,
    accessors,
    buffers: [{ byteLength: byteOffset }]
  };

  let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jPad = (4 - (jsonBuf.length % 4)) % 4;
  if (jPad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jPad, 0x20)]);
  const binBuf = Buffer.concat(chunks);

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546C67, 0); // 'glTF'
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jHeader = Buffer.alloc(8);
  jHeader.writeUInt32LE(jsonBuf.length, 0);
  jHeader.writeUInt32LE(0x4E4F534A, 4); // 'JSON'

  const bHeader = Buffer.alloc(8);
  bHeader.writeUInt32LE(binBuf.length, 0);
  bHeader.writeUInt32LE(0x004E4942, 4); // 'BIN\0'

  return Buffer.concat([header, jHeader, jsonBuf, bHeader, binBuf]);
}

/* ---- Geometry & Material Helpers ---- */
function M(hex, rough = 0.55, metal = 0.0, opts = {}) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: rough, metalness: metal }, opts));
}

function roundRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2, hh = h / 2, cr = Math.min(r, hw * 0.95, hh * 0.95);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.absarc(hw - cr, -hh + cr, cr, -Math.PI / 2, 0, false);
  s.lineTo(hw, hh - cr);
  s.absarc(hw - cr, hh - cr, cr, 0, Math.PI / 2, false);
  s.lineTo(-hw + cr, hh);
  s.absarc(-hw + cr, hh - cr, cr, Math.PI / 2, Math.PI, false);
  s.lineTo(-hw, -hh + cr);
  s.absarc(-hw + cr, -hh + cr, cr, Math.PI, Math.PI * 1.5, false);
  return s;
}

function rboxGeo(w, h, d, r = 0.04, bevel = 0.015) {
  const small = Math.max(w, h, d) < 0.22;
  const bv = Math.min(bevel, w * 0.2, h * 0.2, d * 0.2);
  const g = new THREE.ExtrudeGeometry(roundRectShape(Math.max(0.004, w - bv * 2), Math.max(0.004, h - bv * 2), r), {
    depth: Math.max(0.002, d - bv * 2),
    bevelEnabled: bv > 0.001,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: small ? 1 : 2,
    curveSegments: small ? 4 : 6
  });
  g.center();
  g.computeVertexNormals();
  return g;
}

function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function tube(parent, pts, r, mat, segs = 32, radSegs = 12, closed = false) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), closed);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, r, radSegs, closed), mat);
  parent.add(m);
  return m;
}

function lathe(parent, pts, mat, segs = 36) {
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), segs);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  parent.add(m);
  return m;
}

function spokedWheel(R, tireR, spokes = 12, rimMat = M(0xd8dde4, 0.28, 0.8), tireMat = M(0x202328, 0.85, 0.05)) {
  const g = new THREE.Group();
  add(g, new THREE.TorusGeometry(R, tireR, 14, 36), tireMat);
  add(g, new THREE.TorusGeometry(R - tireR * 0.75, tireR * 0.35, 10, 36), rimMat);
  add(g, new THREE.CylinderGeometry(tireR * 1.1, tireR * 1.1, tireR * 1.4, 16), rimMat, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    add(g, new THREE.CylinderGeometry(tireR * 0.14, tireR * 0.14, (R - tireR) * 1.92, 6), rimMat, 0, 0, 0, 0, 0, a);
  }
  return g;
}

function legoBrick(studX, studZ, height, colorHex) {
  const g = new THREE.Group();
  const unit = 0.22;
  const w = studX * unit, d = studZ * unit, h = height;
  const bodyMat = M(colorHex, 0.26, 0.02);
  add(g, rboxGeo(w, h, d, 0.018, 0.008), bodyMat, 0, h / 2, 0);
  for (let ix = 0; ix < studX; ix++) {
    for (let iz = 0; iz < studZ; iz++) {
      const sx = (ix - (studX - 1) / 2) * unit;
      const sz = (iz - (studZ - 1) / 2) * unit;
      add(g, new THREE.CylinderGeometry(unit * 0.3, unit * 0.3, unit * 0.2, 20), bodyMat, sx, h + unit * 0.1, sz);
    }
  }
  return g;
}

/* ---- 30 Sculpted Models ---- */
const BUILDERS = {
  // 1. Pampers Diaper + Pack
  diaper() {
    const g = new THREE.Group();
    const softWhite = M(0xfaf9f5, 0.88, 0);
    const aqua = M(0x28b5a8, 0.55, 0);
    const pastelYellow = M(0xf6dc86, 0.65, 0);
    // Packaged bag behind + sculpted folded diaper in front
    add(g, rboxGeo(0.62, 0.52, 0.34, 0.06, 0.03), aqua, -0.14, 0.26, -0.14);
    add(g, rboxGeo(0.56, 0.18, 0.35, 0.03, 0.01), softWhite, -0.14, 0.34, -0.14);
    add(g, new THREE.TorusGeometry(0.11, 0.02, 10, 24, Math.PI), softWhite, -0.14, 0.52, -0.14);
    // Sculpted diaper shell in foreground
    const shell = new THREE.Group();
    shell.position.set(0.18, 0.18, 0.18);
    const body = add(shell, new THREE.SphereGeometry(0.24, 28, 22), softWhite);
    body.scale.set(1.15, 0.78, 0.92);
    // Waistband & leg cuffs
    const waist = add(shell, new THREE.CylinderGeometry(0.25, 0.23, 0.07, 28, 1, true), aqua, 0, 0.11, 0);
    waist.scale.set(1.12, 1, 0.88);
    [-1, 1].forEach(s => {
      add(shell, rboxGeo(0.09, 0.055, 0.12, 0.015, 0.008), pastelYellow, s * 0.25, 0.1, 0.05, 0, s * 0.3, 0);
      const cuff = add(shell, new THREE.TorusGeometry(0.13, 0.022, 10, 24, Math.PI * 1.15), softWhite, s * 0.14, -0.04, 0.02, 0.2, Math.PI / 2, -0.5);
      cuff.scale.set(1, 1.1, 0.8);
    });
    g.add(shell);
    return g;
  },

  // 2. Folded Knit Baby Blanket
  blanket() {
    const g = new THREE.Group();
    const rose = M(0xeab5c1, 0.92, 0);
    const cream = M(0xf7f1e6, 0.92, 0);
    const sage = M(0xb8ceb8, 0.92, 0);
    // Three softly stacked folded layers with rolled U-folds
    const layers = [[0, 0.07, 0, rose, 0], [0.02, 0.2, -0.01, cream, 0.06], [-0.01, 0.33, 0.01, rose, -0.04]];
    layers.forEach(([x, y, z, m, ry]) => {
      const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry;
      add(grp, rboxGeo(0.78, 0.12, 0.58, 0.05, 0.035), m);
      const roll = add(grp, new THREE.CylinderGeometry(0.062, 0.062, 0.76, 20), m, 0, 0, 0.27, 0, 0, Math.PI / 2);
      roll.scale.set(1, 1, 1.05);
      g.add(grp);
    });
    // Ribbon band tied around with bow
    add(g, rboxGeo(0.12, 0.41, 0.62, 0.02, 0.01), sage, 0, 0.2, 0);
    [-1, 1].forEach(s => add(g, new THREE.TorusGeometry(0.07, 0.022, 10, 20), sage, s * 0.07, 0.42, 0.05, 0.4, 0, s * 0.5));
    return g;
  },

  // 3. IKEA Baby Crib with Slatted Sides, Mattress & Mobile
  crib() {
    const g = new THREE.Group();
    const birch = M(0xdcc096, 0.62, 0.02);
    const white = M(0xf6f5f0, 0.55, 0);
    const linen = M(0xeae4d7, 0.88, 0);
    const sky = M(0x9ec4dc, 0.85, 0);
    const W = 1.24, D = 0.72, H = 0.82;
    // 4 corner posts
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      add(g, rboxGeo(0.055, H, 0.055, 0.012, 0.006), birch, sx * W / 2, H / 2, sz * D / 2);
    });
    // Top & bottom rails
    [-1, 1].forEach(sz => {
      add(g, rboxGeo(W, 0.045, 0.04, 0.01, 0.005), birch, 0, H - 0.03, sz * D / 2);
      add(g, rboxGeo(W, 0.05, 0.04, 0.01, 0.005), birch, 0, 0.2, sz * D / 2);
      for (let i = -5; i <= 5; i++) {
        add(g, new THREE.CylinderGeometry(0.011, 0.011, H - 0.24, 10), white, i * 0.098, 0.2 + (H - 0.24) / 2, sz * D / 2);
      }
    });
    // Solid panelled head/foot ends
    [-1, 1].forEach(sx => {
      add(g, rboxGeo(0.04, H - 0.16, D, 0.01, 0.005), white, sx * W / 2, 0.16 + (H - 0.16) / 2, 0);
      add(g, rboxGeo(0.05, 0.048, D + 0.02, 0.01, 0.005), birch, sx * W / 2, H - 0.02, 0);
    });
    // Mattress, pillow & baby quilt
    add(g, rboxGeo(W - 0.08, 0.12, D - 0.08, 0.03, 0.02), linen, 0, 0.28, 0);
    add(g, rboxGeo(0.26, 0.06, 0.44, 0.025, 0.02), white, -0.4, 0.36, 0);
    add(g, rboxGeo(0.68, 0.05, D - 0.1, 0.025, 0.02), sky, 0.16, 0.35, 0);
    // Hanging mobile arm + stars
    tube(g, [[0.3, H, -D / 2], [0.3, H + 0.36, -D / 2 + 0.06], [0.15, H + 0.44, 0]], 0.014, birch, 20, 8);
    add(g, new THREE.TorusGeometry(0.14, 0.01, 8, 24), birch, 0.15, H + 0.36, 0, Math.PI / 2);
    [[0.14, 0, 0xf2c96b], [-0.14, 0, 0xe89ca5], [0, 0.14, 0x89b8d6], [0, -0.14, 0xa8cca3]].forEach(([dx, dz, c]) => {
      add(g, new THREE.OctahedronGeometry(0.042, 0), M(c, 0.5), 0.15 + dx, H + 0.24, dz);
    });
    return g;
  },

  // 4. Baby Stroller
  stroller() {
    const g = new THREE.Group();
    const alu = M(0xcfd4dc, 0.3, 0.75);
    const slate = M(0x465568, 0.78, 0.02);
    const cream = M(0xf0ebe1, 0.8, 0);
    const leather = M(0x6e4730, 0.55, 0.05);
    // 4 wheels (swivel front, larger rear)
    [-0.24, 0.24].forEach(z => {
      const rw = spokedWheel(0.16, 0.032, 8, alu); rw.position.set(-0.28, 0.19, z); g.add(rw);
      const fw = spokedWheel(0.12, 0.028, 6, alu); fw.position.set(0.32, 0.15, z * 0.85); g.add(fw);
      tube(g, [[-0.28, 0.19, z], [0.02, 0.48, z], [-0.38, 0.96, z]], 0.018, alu, 16, 8);
      tube(g, [[0.32, 0.15, z * 0.85], [0.05, 0.46, z]], 0.016, alu, 12, 8);
    });
    // Push leatherette handlebar & front bumper bar
    tube(g, [[-0.38, 0.96, -0.24], [-0.42, 0.98, 0], [-0.38, 0.96, 0.24]], 0.022, leather, 16, 10);
    tube(g, [[0.22, 0.56, -0.22], [0.3, 0.58, 0], [0.22, 0.56, 0.22]], 0.018, leather, 16, 8);
    // Seat & backrest & canopy
    add(g, rboxGeo(0.42, 0.08, 0.42, 0.03, 0.015), slate, 0.06, 0.44, 0, 0, 0, -0.1);
    add(g, rboxGeo(0.08, 0.44, 0.41, 0.03, 0.015), slate, -0.14, 0.64, 0, 0, 0, 0.35);
    add(g, rboxGeo(0.34, 0.06, 0.36, 0.02, 0.01), cream, 0.05, 0.48, 0, 0, 0, -0.1);
    // Curved arched sun canopy
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 16, 0, Math.PI, 0, Math.PI * 0.62), slate);
    canopy.rotation.set(0.2, -Math.PI / 2, 0);
    canopy.scale.set(0.95, 1.05, 1.1);
    canopy.position.set(-0.04, 0.72, 0);
    canopy.material.side = THREE.DoubleSide;
    g.add(canopy);
    // Under-seat storage basket
    add(g, rboxGeo(0.44, 0.08, 0.38, 0.02, 0.01), M(0x323942, 0.85), -0.02, 0.22, 0);
    return g;
  },

  // 5. Baby Pacifier
  pacifier() {
    const g = new THREE.Group();
    const shieldMat = M(0xe8c374, 0.35, 0.02);
    const knobMat = M(0xf5efe2, 0.4, 0);
    const silicone = M(0xfbf6e8, 0.18, 0, { transparent: true, opacity: 0.68 });
    const grp = new THREE.Group();
    grp.position.y = 0.28;
    grp.rotation.x = -0.35;
    // Butterfly curved shield
    const sh = add(grp, rboxGeo(0.56, 0.36, 0.045, 0.16, 0.015), shieldMat, 0, 0, 0);
    sh.scale.z = 0.8;
    add(grp, new THREE.SphereGeometry(0.11, 20, 16), knobMat, 0, 0, 0.04).scale.set(1, 1, 0.65);
    // Grab ring
    add(grp, new THREE.TorusGeometry(0.13, 0.024, 12, 28), knobMat, 0, -0.08, 0.11, 0.55, 0, 0);
    // Silicone bulb teat on back
    const teat = lathe(grp, [[0, 0], [0.06, 0], [0.055, 0.1], [0.095, 0.2], [0.085, 0.28], [0.04, 0.33], [0, 0.34]], silicone, 28);
    teat.rotation.x = -Math.PI / 2;
    teat.position.z = -0.02;
    g.add(grp);
    return g;
  },

  // 6. Baby Rattle
  rattle() {
    const g = new THREE.Group();
    const maple = M(0xdcb888, 0.55, 0);
    const coral = M(0xdf7b68, 0.4, 0);
    const mint = M(0x7ab8a8, 0.4, 0);
    const gold = M(0xe8c164, 0.4, 0);
    const grp = new THREE.Group();
    grp.position.y = 0.38;
    grp.rotation.z = 0.38;
    grp.rotation.x = 0.2;
    lathe(grp, [[0, -0.34], [0.055, -0.33], [0.065, -0.28], [0.04, -0.18], [0.042, 0.04], [0.07, 0.08], [0, 0.09]], maple, 28);
    add(grp, new THREE.TorusGeometry(0.19, 0.028, 14, 32), maple, 0, 0.26, 0);
    // Colorful wooden beads sliding on the ring
    [[0.7, coral], [1.57, mint], [2.45, gold]].forEach(([a, m]) => {
      add(grp, new THREE.TorusGeometry(0.052, 0.022, 12, 20), m, Math.cos(a) * 0.19, 0.26 + Math.sin(a) * 0.19, 0, 0, Math.PI / 2, a);
    });
    add(grp, new THREE.SphereGeometry(0.075, 20, 16), coral, 0, 0.26, 0);
    g.add(grp);
    return g;
  },

  // 7. Child Safety Car Seat
  carseat() {
    const g = new THREE.Group();
    const shell = M(0x2d323a, 0.5, 0.1);
    const fabric = M(0x4b5563, 0.85, 0);
    const bolster = M(0x647080, 0.82, 0);
    const strap = M(0xd8cfc2, 0.7, 0);
    const red = M(0xc83e37, 0.4, 0);
    // ISOFIX base
    add(g, rboxGeo(0.54, 0.14, 0.62, 0.04, 0.02), shell, 0, 0.07, 0);
    // Seat bucket + angled backrest
    add(g, rboxGeo(0.5, 0.12, 0.5, 0.04, 0.02), fabric, 0, 0.18, 0.04, -0.12, 0, 0);
    add(g, rboxGeo(0.5, 0.68, 0.12, 0.05, 0.025), fabric, 0, 0.5, -0.18, -0.22, 0, 0);
    // Deep side-impact wings & headrest
    [-1, 1].forEach(s => {
      add(g, rboxGeo(0.09, 0.56, 0.3, 0.04, 0.02), bolster, s * 0.23, 0.46, -0.06, -0.2, 0, 0);
      add(g, rboxGeo(0.08, 0.22, 0.46, 0.03, 0.015), bolster, s * 0.22, 0.24, 0.06, -0.1, 0, 0);
      // 5-point harness straps
      add(g, rboxGeo(0.045, 0.38, 0.02, 0.008, 0.004), strap, s * 0.08, 0.44, -0.08, -0.22, 0, -s * 0.08);
    });
    add(g, rboxGeo(0.36, 0.22, 0.14, 0.05, 0.025), bolster, 0, 0.74, -0.19, -0.22, 0, 0);
    add(g, rboxGeo(0.08, 0.07, 0.03, 0.015, 0.006), red, 0, 0.27, 0.02, -0.2, 0, 0);
    return g;
  },

  // 8. LEGO DUPLO Large Bricks
  duplo() {
    const g = new THREE.Group();
    const b1 = legoBrick(2, 4, 0.26, 0xd93831); b1.position.set(-0.08, 0, 0.05); b1.rotation.y = 0.15; g.add(b1);
    const b2 = legoBrick(2, 2, 0.26, 0xf2c22e); b2.position.set(-0.08, 0.26, -0.12); b2.rotation.y = 0.15; g.add(b2);
    const b3 = legoBrick(2, 2, 0.26, 0x3b86d1); b3.position.set(0.32, 0, -0.1); b3.rotation.y = -0.35; g.add(b3);
    const b4 = legoBrick(2, 2, 0.26, 0x5ab04a); b4.position.set(0.06, 0.26, 0.18); b4.rotation.y = 0.15; g.add(b4);
    g.scale.setScalar(1.15);
    return g;
  },

  // 9. Wax Crayons + Box
  crayon() {
    const g = new THREE.Group();
    const boxYellow = M(0xf0c243, 0.55, 0);
    const boxGreen = M(0x2f7d4a, 0.55, 0);
    add(g, rboxGeo(0.48, 0.54, 0.14, 0.02, 0.008), boxYellow, -0.14, 0.27, -0.08, -0.15, 0.2, 0);
    add(g, rboxGeo(0.485, 0.16, 0.145, 0.01, 0.004), boxGreen, -0.14, 0.16, -0.06, -0.15, 0.2, 0);
    const cols = [0xd93b3b, 0x2e77c7, 0x3aa35b, 0xe8832a];
    cols.forEach((c, i) => {
      const cg = new THREE.Group();
      const wax = M(c, 0.45, 0);
      const wrap = M(c, 0.78, 0);
      const dark = M(0x222222, 0.6, 0);
      lathe(cg, [[0, 0], [0.042, 0], [0.042, 0.42], [0.04, 0.44], [0.012, 0.55], [0, 0.56]], wax, 20);
      add(cg, new THREE.CylinderGeometry(0.0435, 0.0435, 0.34, 20), wrap, 0, 0.22, 0);
      add(cg, new THREE.CylinderGeometry(0.0445, 0.0445, 0.025, 20), dark, 0, 0.34, 0);
      add(cg, new THREE.CylinderGeometry(0.0445, 0.0445, 0.025, 20), dark, 0, 0.1, 0);
      if (i < 3) {
        cg.position.set(-0.24 + i * 0.11, 0.26, -0.08);
        cg.rotation.set(-0.15, 0.2, 0);
      } else {
        cg.position.set(0.12, 0.042, 0.14);
        cg.rotation.set(Math.PI / 2, 0, -0.55);
      }
      g.add(cg);
    });
    return g;
  },

  // 10. Classic Black-and-White Soccer Ball
  ball() {
    const g = new THREE.Group();
    const R = 0.34;
    const white = M(0xf6f5f0, 0.42, 0.02);
    const black = M(0x1f2226, 0.48, 0.04);
    add(g, new THREE.SphereGeometry(R, 40, 32), white, 0, R, 0);
    // 12 icosahedral pentagon caps slightly raised for authentic football pattern
    const phi = (1 + Math.sqrt(5)) / 2;
    const verts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ];
    verts.forEach(([vx, vy, vz]) => {
      const v = new THREE.Vector3(vx, vy, vz).normalize();
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.33, R * 0.35, 0.018, 5), black);
      cap.position.copy(v).multiplyScalar(R * 0.992).add(new THREE.Vector3(0, R, 0));
      cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      g.add(cap);
    });
    return g;
  },

  // 11. Kids' Red Tricycle
  tricycle() {
    const g = new THREE.Group();
    const red = M(0xcf342d, 0.35, 0.2);
    const chrome = M(0xd8dde4, 0.25, 0.85);
    const dark = M(0x23262b, 0.75, 0.05);
    const fw = spokedWheel(0.22, 0.036, 12, chrome); fw.position.set(0.32, 0.25, 0); g.add(fw);
    [-0.22, 0.22].forEach(z => {
      const rw = spokedWheel(0.14, 0.032, 8, chrome); rw.position.set(-0.3, 0.17, z); g.add(rw);
    });
    // Rear axle & step deck
    add(g, new THREE.CylinderGeometry(0.018, 0.018, 0.44, 12), chrome, -0.3, 0.17, 0, Math.PI / 2);
    add(g, rboxGeo(0.14, 0.025, 0.36, 0.02, 0.005), red, -0.32, 0.19, 0);
    // Curved spine frame & front fork
    tube(g, [[-0.3, 0.19, 0], [-0.04, 0.42, 0], [0.24, 0.56, 0]], 0.026, red, 20, 10);
    [-0.055, 0.055].forEach(z => tube(g, [[0.32, 0.25, z], [0.25, 0.55, z * 0.4]], 0.016, chrome, 10, 8));
    tube(g, [[0.24, 0.54, 0], [0.2, 0.74, 0]], 0.02, chrome, 8, 10);
    // Swept handlebars + grips + brass bell
    tube(g, [[0.14, 0.74, -0.24], [0.2, 0.75, 0], [0.14, 0.74, 0.24]], 0.016, chrome, 16, 8);
    [-1, 1].forEach(s => {
      add(g, new THREE.CylinderGeometry(0.024, 0.024, 0.09, 12), dark, 0.14, 0.74, s * 0.22, Math.PI / 2);
      // Front wheel pedals
      add(g, rboxGeo(0.06, 0.02, 0.08, 0.005, 0.003), dark, 0.32 + s * 0.06, 0.25 - s * 0.05, s * 0.09);
    });
    add(g, new THREE.SphereGeometry(0.032, 14, 10), M(0xe2b94c, 0.25, 0.8), 0.19, 0.78, 0.08);
    // Saddle
    tube(g, [[-0.06, 0.41, 0], [-0.1, 0.53, 0]], 0.018, chrome, 6, 8);
    add(g, rboxGeo(0.2, 0.055, 0.16, 0.04, 0.018), dark, -0.11, 0.55, 0);
    return g;
  },

  // 12. Precision Interlocking LEGO Bricks
  lego() {
    const g = new THREE.Group();
    const unit = 0.16;
    function stdBrick(sx, sz, col) {
      const bg = new THREE.Group();
      const w = sx * unit, d = sz * unit, h = 0.19;
      const m = M(col, 0.22, 0.02);
      add(bg, rboxGeo(w, h, d, 0.01, 0.005), m, 0, h / 2, 0);
      for (let x = 0; x < sx; x++) for (let z = 0; z < sz; z++) {
        add(bg, new THREE.CylinderGeometry(unit * 0.29, unit * 0.29, 0.035, 20), m, (x - (sx - 1) / 2) * unit, h + 0.017, (z - (sz - 1) / 2) * unit);
      }
      return bg;
    }
    const r = stdBrick(4, 2, 0xd62828); r.position.set(-0.08, 0, 0.04); r.rotation.y = 0.2; g.add(r);
    const b = stdBrick(4, 2, 0x1d6fd6); b.position.set(0.08, 0.19, 0.01); b.rotation.y = 0.2; g.add(b);
    const y = stdBrick(2, 2, 0xf4c41c); y.position.set(-0.08, 0.38, 0.04); y.rotation.y = 0.2; g.add(y);
    const w = stdBrick(3, 2, 0xf4f3ee); w.position.set(0.28, 0, -0.24); w.rotation.y = -0.45; g.add(w);
    g.scale.setScalar(1.3);
    return g;
  },

  // 13. Classic #2 Hexagonal Pencil Pair
  pencil() {
    const g = new THREE.Group();
    function onePencil(paintHex) {
      const pg = new THREE.Group();
      add(pg, new THREE.CylinderGeometry(0.042, 0.042, 0.78, 6), M(paintHex, 0.45, 0), 0, 0.52, 0);
      add(pg, new THREE.CylinderGeometry(0.012, 0.042, 0.13, 18), M(0xdcb888, 0.7, 0), 0, 0.975, 0);
      add(pg, new THREE.ConeGeometry(0.012, 0.055, 16), M(0x282a2e, 0.4, 0.2), 0, 1.065, 0);
      add(pg, new THREE.CylinderGeometry(0.044, 0.044, 0.075, 20), M(0xd8b45a, 0.28, 0.82), 0, 0.095, 0);
      add(pg, new THREE.CylinderGeometry(0.041, 0.041, 0.065, 20), M(0xe38c96, 0.8, 0), 0, 0.032, 0);
      return pg;
    }
    const p1 = onePencil(0xeab538); p1.position.set(-0.08, 0.04, 0); p1.rotation.set(0.15, 0, -0.35); g.add(p1);
    const p2 = onePencil(0x3a6ea5); p2.position.set(0.12, 0.042, 0.08); p2.rotation.set(Math.PI / 2, 0, 0.45); g.add(p2);
    // Brass pencil sharpener beside them
    add(g, rboxGeo(0.14, 0.09, 0.1, 0.015, 0.006), M(0xc8a24b, 0.3, 0.8), -0.18, 0.045, 0.18, 0, 0.4, 0);
    return g;
  },

  // 14. Spiral-Bound School Notebook + Fountain Pen
  notebook() {
    const g = new THREE.Group();
    const cover = M(0x2d5d8b, 0.65, 0);
    const paper = M(0xf8f5ec, 0.85, 0);
    const wire = M(0xc8cdd4, 0.3, 0.8);
    const band = M(0x1b3b5a, 0.7, 0);
    add(g, rboxGeo(0.62, 0.022, 0.84, 0.025, 0.005), cover, 0, 0.012, 0);
    add(g, rboxGeo(0.59, 0.075, 0.81, 0.01, 0.004), paper, 0.012, 0.06, 0);
    add(g, rboxGeo(0.62, 0.022, 0.84, 0.025, 0.005), cover, 0, 0.11, 0);
    add(g, rboxGeo(0.26, 0.006, 0.16, 0.01, 0.002), paper, 0.03, 0.124, -0.12);
    add(g, rboxGeo(0.035, 0.128, 0.85, 0.008, 0.003), band, 0.22, 0.062, 0);
    for (let i = -7; i <= 7; i++) {
      add(g, new THREE.TorusGeometry(0.032, 0.006, 8, 18), wire, -0.31, 0.062, i * 0.05, 0, Math.PI / 2, 0);
    }
    return g;
  },

  // 15. Drafting Ruler & Set Square
  ruler() {
    const g = new THREE.Group();
    const wood = M(0xdcb47c, 0.55, 0.02);
    const brass = M(0xcfa852, 0.28, 0.8);
    const tickMat = M(0x3a2d1e, 0.7, 0);
    // 30cm bevelled wooden ruler with brass edge
    const rg = new THREE.Group();
    rg.position.set(0, 0.025, 0.08);
    rg.rotation.y = 0.22;
    add(rg, rboxGeo(0.96, 0.028, 0.13, 0.008, 0.004), wood);
    add(rg, rboxGeo(0.96, 0.012, 0.018, 0.002, 0.002), brass, 0, 0.008, 0.058);
    for (let i = -14; i <= 14; i++) {
      const len = i % 5 === 0 ? 0.042 : 0.024;
      add(rg, new THREE.BoxGeometry(0.005, 0.004, len), tickMat, i * 0.031, 0.015, 0.05 - len / 2);
    }
    g.add(rg);
    // Translucent teal drafting triangle behind it
    const tri = new THREE.Shape();
    tri.moveTo(-0.34, 0); tri.lineTo(0.34, 0); tri.lineTo(-0.34, 0.46); tri.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-0.22, 0.09); hole.lineTo(0.1, 0.09); hole.lineTo(-0.22, 0.31); hole.closePath();
    tri.holes.push(hole);
    const tg = new THREE.ExtrudeGeometry(tri, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
    add(g, tg, M(0x7ac4d0, 0.2, 0, { transparent: true, opacity: 0.62 }), 0.04, 0.018, -0.1, -0.35, -0.15, 0);
    return g;
  },

  // 16. Classic Diamond-Frame Bicycle
  bicycle() {
    const g = new THREE.Group();
    const frame = M(0x2f6f58, 0.32, 0.35);
    const chrome = M(0xd8dde4, 0.24, 0.85);
    const leather = M(0x6e4429, 0.58, 0.04);
    const dark = M(0x1f2226, 0.8, 0.05);
    const R = 0.29;
    const rw = spokedWheel(R, 0.032, 16, chrome, dark); rw.position.set(-0.48, R + 0.03, 0); g.add(rw);
    const fw = spokedWheel(R, 0.032, 16, chrome, dark); fw.position.set(0.48, R + 0.03, 0); g.add(fw);
    // Diamond frame: seat tube, top tube, down tube, head tube, chainstays, seatstays
    const bb = [-0.08, 0.3, 0], st = [-0.22, 0.68, 0], ht = [0.35, 0.68, 0], hb = [0.38, 0.56, 0], ra = [-0.48, R + 0.03, 0];
    tube(g, [bb, st], 0.018, frame, 8, 10);
    tube(g, [st, ht], 0.017, frame, 8, 10);
    tube(g, [bb, hb], 0.02, frame, 8, 10);
    tube(g, [hb, [0.34, 0.73, 0]], 0.021, frame, 8, 10);
    [-0.04, 0.04].forEach(z => {
      tube(g, [[ra[0], ra[1], z], [bb[0], bb[1], z * 0.6]], 0.012, frame, 8, 8);
      tube(g, [[ra[0], ra[1], z], [st[0], st[1] - 0.04, z * 0.4]], 0.011, frame, 8, 8);
      tube(g, [[0.48, R + 0.03, z], [hb[0], hb[1], z * 0.4]], 0.014, frame, 10, 8);
    });
    // Stem + swept town handlebars + leather grips
    tube(g, [[0.34, 0.73, 0], [0.32, 0.84, 0], [0.37, 0.85, 0]], 0.014, chrome, 10, 8);
    tube(g, [[0.26, 0.84, -0.22], [0.37, 0.85, -0.08], [0.37, 0.85, 0.08], [0.26, 0.84, 0.22]], 0.013, chrome, 20, 8);
    [-1, 1].forEach(s => add(g, new THREE.CylinderGeometry(0.019, 0.019, 0.09, 12), leather, 0.28, 0.84, s * 0.19, 0, 0.4 * s, Math.PI / 2));
    // Seatpost + leather Brooks-style saddle
    tube(g, [st, [-0.24, 0.78, 0]], 0.014, chrome, 6, 8);
    add(g, rboxGeo(0.23, 0.05, 0.14, 0.04, 0.015), leather, -0.25, 0.8, 0);
    // Crankset + chainring + pedals
    add(g, new THREE.CylinderGeometry(0.085, 0.085, 0.012, 24), chrome, bb[0], bb[1], 0.045, Math.PI / 2);
    [-1, 1].forEach(s => {
      tube(g, [[bb[0], bb[1], s * 0.055], [bb[0] + s * 0.1, bb[1] - s * 0.08, s * 0.065]], 0.011, chrome, 6, 8);
      add(g, rboxGeo(0.065, 0.018, 0.08, 0.005, 0.003), dark, bb[0] + s * 0.1, bb[1] - s * 0.08, s * 0.1);
    });
    return g;
  },

  // 17. Analog Mechanical Wristwatch
  watch() {
    const g = new THREE.Group();
    const steel = M(0xd8dde3, 0.22, 0.88);
    const dial = M(0xf8f5ed, 0.35, 0.05);
    const strap = M(0x5c3a24, 0.68, 0.04);
    const hand = M(0x1f2836, 0.3, 0.6);
    const stand = M(0xe6dfd3, 0.7, 0);
    add(g, new THREE.CylinderGeometry(0.16, 0.19, 0.03, 28), stand, 0, 0.015, 0);
    const wg = new THREE.Group();
    wg.position.set(0, 0.28, 0);
    wg.rotation.x = -0.32;
    add(wg, rboxGeo(0.2, 0.24, 0.24, 0.07, 0.025), stand, 0, 0, -0.02);
    const band = add(wg, new THREE.TorusGeometry(0.19, 0.045, 12, 32), strap, 0, 0, -0.02);
    band.rotation.y = Math.PI / 2;
    band.scale.set(1.0, 1.05, 1.15);
    add(wg, new THREE.CylinderGeometry(0.18, 0.18, 0.06, 36), steel, 0, 0, 0.22, Math.PI / 2);
    add(wg, new THREE.TorusGeometry(0.172, 0.016, 12, 36), steel, 0, 0, 0.252);
    add(wg, new THREE.CylinderGeometry(0.16, 0.16, 0.01, 36), dial, 0, 0, 0.25, Math.PI / 2);
    add(wg, new THREE.CylinderGeometry(0.022, 0.022, 0.03, 14), steel, 0.195, 0, 0.22, 0, 0, Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      add(wg, new THREE.BoxGeometry(0.009, i % 3 === 0 ? 0.03 : 0.018, 0.006), hand, Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0.258, 0, 0, -a);
    }
    add(wg, new THREE.BoxGeometry(0.012, 0.085, 0.008), hand, -0.025, 0.025, 0.262, 0, 0, 0.8);
    add(wg, new THREE.BoxGeometry(0.009, 0.12, 0.008), hand, 0.04, 0.035, 0.265, 0, 0, -0.75);
    g.add(wg);
    return g;
  },

  // 18. Nintendo Switch Console with Neon Joy-Cons
  switch() {
    const g = new THREE.Group();
    const body = M(0x22252a, 0.42, 0.15);
    const bezel = M(0x111317, 0.2, 0.1);
    const screenGlow = M(0x4ba3e3, 0.2, 0, { emissive: 0x1d4f7a, emissiveIntensity: 0.55 });
    const joyBlue = M(0x00b4dc, 0.35, 0.02);
    const joyRed = M(0xff4554, 0.35, 0.02);
    const btnMat = M(0x2a2d34, 0.45, 0.05);
    // Dock behind + Console angled in front
    add(g, rboxGeo(0.58, 0.34, 0.16, 0.025, 0.01), M(0x2b2e34, 0.55, 0.1), 0, 0.17, -0.06);
    const sw = new THREE.Group();
    sw.position.set(0, 0.28, 0.04);
    sw.rotation.x = -0.18;
    add(sw, rboxGeo(0.62, 0.36, 0.042, 0.02, 0.008), body);
    add(sw, rboxGeo(0.56, 0.31, 0.01, 0.012, 0.003), bezel, 0, 0, 0.02);
    add(sw, rboxGeo(0.5, 0.27, 0.008, 0.006, 0.002), screenGlow, 0, 0, 0.023);
    // Left Blue & Right Red Joy-Cons with rounded outer curve
    add(sw, rboxGeo(0.14, 0.36, 0.044, 0.055, 0.01), joyBlue, -0.37, 0, 0);
    add(sw, rboxGeo(0.14, 0.36, 0.044, 0.055, 0.01), joyRed, 0.37, 0, 0);
    // Analog thumbsticks & buttons
    [[-0.37, 0.08], [0.37, -0.03]].forEach(([x, y]) => {
      add(sw, new THREE.CylinderGeometry(0.016, 0.016, 0.026, 14), btnMat, x, y, 0.028, Math.PI / 2);
      add(sw, new THREE.CylinderGeometry(0.032, 0.03, 0.012, 18), btnMat, x, y, 0.042, Math.PI / 2);
    });
    const dOffsets = [[0, 0.026], [0, -0.026], [-0.026, 0], [0.026, 0]];
    dOffsets.forEach(([dx, dy]) => {
      add(sw, new THREE.CylinderGeometry(0.011, 0.011, 0.012, 12), btnMat, -0.37 + dx, -0.05 + dy, 0.026, Math.PI / 2);
      add(sw, new THREE.CylinderGeometry(0.011, 0.011, 0.012, 12), btnMat, 0.37 + dx, 0.07 + dy, 0.026, Math.PI / 2);
    });
    g.add(sw);
    return g;
  },

  // 19. Regulation Basketball
  basketball() {
    const g = new THREE.Group();
    const R = 0.35;
    const orange = M(0xd86228, 0.68, 0.02);
    const seam = M(0x1c1d20, 0.75, 0.02);
    add(g, new THREE.SphereGeometry(R, 40, 32), orange, 0, R, 0);
    // Equator, meridian, and two curved side ribs
    add(g, new THREE.TorusGeometry(R * 0.996, 0.009, 8, 48), seam, 0, R, 0);
    add(g, new THREE.TorusGeometry(R * 0.996, 0.009, 8, 48), seam, 0, R, 0, Math.PI / 2, 0, 0);
    add(g, new THREE.TorusGeometry(R * 0.996, 0.009, 8, 48), seam, 0, R, 0, 0, Math.PI / 2, 0);
    [-1, 1].forEach(s => {
      const r = R * 0.82;
      add(g, new THREE.TorusGeometry(r, 0.0085, 8, 40), seam, s * Math.sqrt(R * R - r * r), R, 0, 0, Math.PI / 2, 0);
    });
    return g;
  },

  // 20. Iconic Fluted Contour Coca-Cola Glass Bottle
  coke() {
    const g = new THREE.Group();
    const cola = M(0x230d07, 0.2, 0.05);
    const georgiaGlass = M(0xb8ded0, 0.08, 0.1, { transparent: true, opacity: 0.45 });
    const labelRed = M(0xd62027, 0.28, 0.05);
    const whiteBand = M(0xf8f6f2, 0.3, 0);
    const capGold = M(0xd62027, 0.32, 0.65);
    // Dark cola liquid inside
    lathe(g, [[0, 0.03], [0.16, 0.03], [0.185, 0.1], [0.175, 0.28], [0.138, 0.44], [0.185, 0.62], [0.19, 0.76], [0.12, 0.96], [0.062, 1.1], [0, 1.1]], cola, 36);
    // Outer contour glass shell
    lathe(g, [[0, 0], [0.19, 0], [0.215, 0.08], [0.205, 0.28], [0.165, 0.44], [0.215, 0.62], [0.22, 0.78], [0.145, 1.0], [0.082, 1.18], [0.078, 1.36], [0.092, 1.38], [0.072, 1.4]], georgiaGlass, 36);
    // Red & white wave band + crimped crown cap
    add(g, new THREE.CylinderGeometry(0.222, 0.214, 0.18, 36, 1, true), labelRed, 0, 0.7, 0);
    add(g, new THREE.CylinderGeometry(0.224, 0.221, 0.025, 36, 1, true), whiteBand, 0, 0.69, 0, 0.06, 0, 0.08);
    add(g, new THREE.CylinderGeometry(0.094, 0.1, 0.055, 24), capGold, 0, 1.41, 0);
    return g;
  },

  // 21. Coca-Cola Aluminum Can
  can() {
    const g = new THREE.Group();
    const canRed = M(0xd62027, 0.26, 0.35);
    const alu = M(0xd9dde2, 0.22, 0.88);
    const white = M(0xf8f6f2, 0.3, 0.1);
    lathe(g, [[0, 0.02], [0.16, 0.02], [0.21, 0.06], [0.24, 0.1], [0.24, 0.78], [0.195, 0.87], [0.195, 0.89]], canRed, 36);
    lathe(g, [[0, 0], [0.17, 0], [0.21, 0.04], [0.18, 0.02], [0, 0.02]], alu, 32);
    lathe(g, [[0, 0.885], [0.195, 0.885], [0.205, 0.9], [0.19, 0.905], [0, 0.89]], alu, 32);
    // Iconic dynamic ribbon wave band
    add(g, new THREE.CylinderGeometry(0.242, 0.242, 0.05, 36, 1, true), white, 0, 0.46, 0, 0.12, 0, -0.1);
    // Pull tab on top
    add(g, rboxGeo(0.075, 0.012, 0.12, 0.02, 0.003), alu, 0, 0.9, 0.03);
    return g;
  },

  // 22. Optical Eyeglasses
  glasses() {
    const g = new THREE.Group();
    const frame = M(0x3a2c22, 0.35, 0.1);
    const gold = M(0xd4b26a, 0.25, 0.82);
    const lens = M(0xdcebf5, 0.1, 0.05, { transparent: true, opacity: 0.38 });
    const grp = new THREE.Group();
    grp.position.set(0, 0.16, 0.1);
    [-1, 1].forEach(s => {
      add(grp, new THREE.TorusGeometry(0.15, 0.018, 12, 32), frame, s * 0.2, 0, 0);
      add(grp, new THREE.CylinderGeometry(0.145, 0.145, 0.008, 32), lens, s * 0.2, 0, 0, Math.PI / 2);
      // Hinges & curved temples going back
      add(grp, rboxGeo(0.03, 0.022, 0.03, 0.004, 0.002), gold, s * 0.36, 0.02, -0.01);
      tube(grp, [[s * 0.36, 0.02, -0.02], [s * 0.35, 0.02, -0.44], [s * 0.33, -0.08, -0.54]], 0.012, frame, 18, 8);
    });
    // Keyhole nose bridge
    tube(grp, [[-0.06, 0.02, 0.01], [0, 0.055, 0.02], [0.06, 0.02, 0.01]], 0.014, gold, 12, 8);
    g.add(grp);
    return g;
  },

  // 23. Apple iPhone Pro on MagSafe Stand
  iphone() {
    const g = new THREE.Group();
    const titanium = M(0x8e8d8a, 0.28, 0.82);
    const backGlass = M(0x3c3d42, 0.32, 0.15);
    const screen = M(0x162238, 0.12, 0.05, { emissive: 0x24467a, emissiveIntensity: 0.45 });
    const pill = M(0x060709, 0.15, 0);
    const alu = M(0xd8dce2, 0.28, 0.8);
    // Sleek MagSafe aluminum pedestal stand
    add(g, new THREE.CylinderGeometry(0.18, 0.2, 0.025, 32), alu, 0, 0.012, -0.05);
    tube(g, [[0, 0.02, -0.08], [0, 0.48, -0.02]], 0.018, alu, 8, 12);
    const ip = new THREE.Group();
    ip.position.set(0, 0.54, 0.04);
    ip.rotation.x = -0.22;
    add(ip, rboxGeo(0.46, 0.94, 0.052, 0.075, 0.008), titanium);
    add(ip, rboxGeo(0.43, 0.91, 0.008, 0.065, 0.002), screen, 0, 0, 0.025);
    add(ip, rboxGeo(0.13, 0.036, 0.006, 0.018, 0.001), pill, 0, 0.39, 0.029);
    // Triple Pro Camera bump on rear
    add(ip, rboxGeo(0.21, 0.22, 0.018, 0.045, 0.005), backGlass, 0.09, 0.31, -0.03);
    [[0.04, 0.36], [0.04, 0.26], [0.135, 0.31]].forEach(([cx, cy]) => {
      add(ip, new THREE.CylinderGeometry(0.04, 0.04, 0.02, 20), titanium, cx, cy, -0.04, Math.PI / 2);
      add(ip, new THREE.CylinderGeometry(0.03, 0.03, 0.022, 20), pill, cx, cy, -0.042, Math.PI / 2);
    });
    g.add(ip);
    return g;
  },

  // 24. Apple AirPods Pro Case + Sculpted Earbuds
  airpods() {
    const g = new THREE.Group();
    const white = M(0xf8f8fa, 0.16, 0.02);
    const hinge = M(0xc8ccd2, 0.22, 0.85);
    const grille = M(0x1e2024, 0.5, 0.2);
    const led = M(0x3ad865, 0.2, 0, { emissive: 0x28b850, emissiveIntensity: 0.8 });
    // Rounded pebble charging case
    add(g, rboxGeo(0.56, 0.42, 0.22, 0.11, 0.035), white, 0, 0.21, -0.05);
    // Slightly open hinged top lid
    const lid = new THREE.Group();
    lid.position.set(0, 0.39, -0.15);
    lid.rotation.x = -0.55;
    add(lid, rboxGeo(0.56, 0.17, 0.22, 0.1, 0.032), white, 0, 0.08, 0.1);
    g.add(lid);
    add(g, rboxGeo(0.14, 0.03, 0.015, 0.005, 0.002), hinge, 0, 0.38, -0.162);
    add(g, new THREE.SphereGeometry(0.01, 10, 8), led, 0, 0.24, 0.062);
    // Two sculpted AirPods Pro buds standing in front
    [-1, 1].forEach(s => {
      const bud = new THREE.Group();
      bud.position.set(s * 0.22, 0.2, 0.2);
      bud.rotation.set(0.1, -s * 0.4, s * 0.18);
      const head = add(bud, new THREE.SphereGeometry(0.095, 22, 18), white, 0, 0.2, 0);
      head.scale.set(1.0, 0.88, 1.25);
      add(bud, new THREE.SphereGeometry(0.068, 18, 14), M(0xeeeff2, 0.55, 0), 0, 0.2, 0.11);
      add(bud, new THREE.CylinderGeometry(0.028, 0.025, 0.22, 16), white, -s * 0.02, 0.08, -0.03, 0.15, 0, -s * 0.15);
      add(bud, rboxGeo(0.018, 0.045, 0.01, 0.006, 0.002), grille, 0, 0.24, -0.08);
      g.add(bud);
    });
    return g;
  },

  // 25. Nike Running Sneakers Pair
  sneakers() {
    const g = new THREE.Group();
    function oneShoe(side) {
      const sg = new THREE.Group();
      const foam = M(0xf6f5f2, 0.65, 0);
      const waffle = M(0x282b30, 0.85, 0);
      const upper = M(0xe35d25, 0.72, 0);
      const accent = M(0xf8f7f4, 0.45, 0);
      const airWin = M(0x8fd4f0, 0.15, 0, { transparent: true, opacity: 0.6 });
      // Sculpted sole footprint
      const sole = new THREE.Shape();
      sole.moveTo(-0.34, -0.11);
      sole.bezierCurveTo(-0.1, -0.13, 0.22, -0.14, 0.36, -0.07);
      sole.bezierCurveTo(0.42, 0, 0.42, 0.04, 0.36, 0.09);
      sole.bezierCurveTo(0.2, 0.14, -0.1, 0.12, -0.34, 0.1);
      sole.bezierCurveTo(-0.4, 0.06, -0.4, -0.06, -0.34, -0.11);
      const waffleGeo = new THREE.ExtrudeGeometry(sole, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
      waffleGeo.rotateX(-Math.PI / 2);
      add(sg, waffleGeo, waffle, 0, 0.012, 0);
      const midGeo = new THREE.ExtrudeGeometry(sole, { depth: 0.065, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 3 });
      midGeo.rotateX(-Math.PI / 2);
      add(sg, midGeo, foam, 0, 0.032, 0);
      add(sg, rboxGeo(0.14, 0.032, 0.23, 0.012, 0.004), airWin, -0.2, 0.055, 0);
      // Contoured mesh upper + collar + tongue + laces
      const toe = add(sg, new THREE.SphereGeometry(0.17, 24, 18), upper, 0.1, 0.14, 0);
      toe.scale.set(1.65, 0.72, 0.78);
      const heel = add(sg, new THREE.CylinderGeometry(0.12, 0.135, 0.18, 22, 1, false, Math.PI * 0.35, Math.PI * 1.3), upper, -0.22, 0.17, 0);
      heel.rotation.y = Math.PI / 2;
      add(sg, new THREE.TorusGeometry(0.105, 0.025, 10, 22), foam, -0.2, 0.25, 0, Math.PI / 2 + 0.18, 0, 0);
      add(sg, rboxGeo(0.18, 0.04, 0.12, 0.02, 0.008), upper, -0.05, 0.25, 0, 0, 0, -0.45);
      // Side speed stripe + 4 white laces
      [-1, 1].forEach(z => add(sg, rboxGeo(0.28, 0.035, 0.012, 0.01, 0.003), accent, -0.04, 0.16, z * 0.125, 0, 0, 0.15));
      for (let i = 0; i < 4; i++) {
        add(sg, rboxGeo(0.022, 0.016, 0.13, 0.005, 0.002), accent, -0.08 + i * 0.055, 0.235 - i * 0.018, 0);
      }
      return sg;
    }
    const L = oneShoe(-1); L.position.set(-0.02, 0, -0.17); L.rotation.y = 0.12; g.add(L);
    const R = oneShoe(1); R.position.set(0.04, 0, 0.17); R.rotation.y = -0.18; g.add(R);
    return g;
  },

  // 26. Folded Indigo Denim Jeans
  jeans() {
    const g = new THREE.Group();
    const denim = M(0x334f78, 0.9, 0);
    const darkDenim = M(0x273e60, 0.9, 0);
    const cuff = M(0x8fa4bf, 0.85, 0);
    const stitch = M(0xd49b42, 0.6, 0.1);
    const copper = M(0xc87d4b, 0.3, 0.85);
    // Bottom folded leg + top folded hip section with pockets, belt loops & rivets
    add(g, rboxGeo(0.68, 0.09, 0.54, 0.04, 0.025), darkDenim, 0, 0.045, 0.02);
    add(g, rboxGeo(0.66, 0.1, 0.52, 0.04, 0.025), denim, 0, 0.135, 0);
    add(g, rboxGeo(0.67, 0.045, 0.53, 0.015, 0.008), darkDenim, 0, 0.19, -0.18);
    // Two back patch pockets with gold topstitching
    [-0.16, 0.16].forEach(x => {
      add(g, rboxGeo(0.21, 0.018, 0.24, 0.02, 0.005), darkDenim, x, 0.19, 0.06);
      add(g, rboxGeo(0.19, 0.006, 0.01, 0.002, 0.001), stitch, x, 0.2, 0.05);
      add(g, new THREE.CylinderGeometry(0.009, 0.009, 0.01, 10), copper, x - 0.085, 0.2, -0.04);
      add(g, new THREE.CylinderGeometry(0.009, 0.009, 0.01, 10), copper, x + 0.085, 0.2, -0.04);
    });
    // Belt loops + leather waist patch
    [-0.26, 0, 0.26].forEach(x => add(g, rboxGeo(0.025, 0.055, 0.025, 0.004, 0.002), denim, x, 0.195, -0.24));
    add(g, rboxGeo(0.11, 0.015, 0.07, 0.006, 0.002), M(0x8c5634, 0.65), 0.16, 0.212, -0.19);
    // Rolled selvedge cuff showing at front edge
    add(g, rboxGeo(0.3, 0.065, 0.09, 0.02, 0.01), cuff, -0.15, 0.04, 0.27);
    return g;
  },

  // 27. Apple MacBook Pro Unibody Laptop
  macbook() {
    const g = new THREE.Group();
    const alu = M(0xd2d6dc, 0.26, 0.84);
    const keyWell = M(0x1d1f23, 0.6, 0.1);
    const keys = M(0x141619, 0.45, 0.05);
    const bezel = M(0x0f1115, 0.18, 0.05);
    const screen = M(0x284e82, 0.15, 0.05, { emissive: 0x2c5690, emissiveIntensity: 0.45 });
    // Base deck
    add(g, rboxGeo(0.96, 0.036, 0.66, 0.045, 0.008), alu, 0, 0.02, 0);
    // Recessed black keyboard well + rows of keys + Force Touch trackpad
    add(g, rboxGeo(0.82, 0.006, 0.3, 0.015, 0.002), keyWell, 0, 0.039, -0.09);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 12; c++) {
        add(g, rboxGeo(0.056, 0.006, 0.045, 0.006, 0.001), keys, -0.365 + c * 0.066, 0.043, -0.205 + r * 0.056);
      }
    }
    add(g, rboxGeo(0.34, 0.004, 0.21, 0.016, 0.001), M(0xc4c9d0, 0.3, 0.8), 0, 0.039, 0.19);
    // Open Retina display lid
    const lid = new THREE.Group();
    lid.position.set(0, 0.036, -0.32);
    lid.rotation.x = -0.24;
    add(lid, rboxGeo(0.96, 0.63, 0.022, 0.045, 0.005), alu, 0, 0.315, 0);
    add(lid, rboxGeo(0.92, 0.59, 0.006, 0.032, 0.002), bezel, 0, 0.315, 0.011);
    add(lid, rboxGeo(0.88, 0.54, 0.005, 0.012, 0.001), screen, 0, 0.315, 0.013);
    g.add(lid);
    return g;
  },

  // 28. IKEA BILLY Bookcase Filled with Curated Books & Objects
  billy() {
    const g = new THREE.Group();
    const birch = M(0xe6d6b8, 0.62, 0.02);
    const back = M(0xdfd0b2, 0.72, 0);
    const W = 0.76, H = 1.48, D = 0.28, t = 0.028;
    // Side panels, top, kickplate, back panel & 5 shelves
    [-1, 1].forEach(s => add(g, rboxGeo(t, H, D, 0.004, 0.002), birch, s * (W / 2 - t / 2), H / 2, 0));
    add(g, rboxGeo(W, 0.07, D - 0.02, 0.004, 0.002), birch, 0, 0.035, 0);
    add(g, rboxGeo(W - t, H - 0.04, 0.016, 0.002, 0.001), back, 0, H / 2 + 0.01, -D / 2 + 0.012);
    const shelves = [0.07, 0.36, 0.68, 1.0, 1.26, H - t / 2];
    shelves.forEach(y => add(g, rboxGeo(W - t * 2, t, D - 0.01, 0.003, 0.002), birch, 0, y, 0.005));
    // Books & ceramic vase arranged neatly on shelves
    const palette = [0x365578, 0xb84a3d, 0x4f7a5e, 0xd4a24c, 0x5c4f78, 0xc97b56, 0xe8e2d5];
    [0.085, 0.375, 0.695, 1.015].forEach((sy, si) => {
      let x = -W / 2 + 0.06;
      for (let b = 0; b < 7 - (si % 2) * 2; b++) {
        const bw = 0.038 + ((si * 5 + b * 3) % 3) * 0.012;
        const bh = 0.2 + ((si + b) % 3) * 0.025;
        add(g, rboxGeo(bw, bh, 0.19, 0.005, 0.002), M(palette[(si * 3 + b) % palette.length], 0.68), x + bw / 2, sy + bh / 2, 0.01);
        x += bw + 0.006;
      }
      if (si === 2) {
        lathe(g, [[0, sy], [0.055, sy], [0.075, sy + 0.08], [0.045, sy + 0.16], [0.055, sy + 0.2], [0.035, sy + 0.2]], M(0xd8cfc0, 0.45), 20).position.set(0.18, 0, 0.02);
      }
    });
    return g;
  },

  // 29. Apple Watch Series with Sport Band & Digital Crown
  applewatch() {
    const g = new THREE.Group();
    const caseAlu = M(0x32363e, 0.25, 0.85);
    const glass = M(0x0b0e14, 0.12, 0.05);
    const band = M(0xd96b38, 0.62, 0.02);
    const crown = M(0x464b54, 0.28, 0.85);
    const redRing = M(0xff375f, 0.2, 0, { emissive: 0xff2a55, emissiveIntensity: 0.75 });
    const greenRing = M(0x98f000, 0.2, 0, { emissive: 0x7ad600, emissiveIntensity: 0.75 });
    const blueRing = M(0x00d8ff, 0.2, 0, { emissive: 0x00b4e0, emissiveIntensity: 0.75 });
    add(g, new THREE.CylinderGeometry(0.18, 0.2, 0.025, 28), M(0xe4e0d8, 0.4), 0, 0.012, 0);
    const wg = new THREE.Group();
    wg.position.set(0, 0.34, 0);
    wg.rotation.x = -0.25;
    const loop = add(wg, new THREE.TorusGeometry(0.2, 0.055, 14, 36), band, 0, 0, -0.03);
    loop.rotation.y = Math.PI / 2;
    loop.scale.set(1.0, 1.08, 1.15);
    add(wg, rboxGeo(0.29, 0.35, 0.08, 0.075, 0.018), caseAlu, 0, 0, 0.24);
    add(wg, rboxGeo(0.25, 0.31, 0.015, 0.062, 0.006), glass, 0, 0, 0.282);
    add(wg, new THREE.TorusGeometry(0.085, 0.013, 10, 28), redRing, 0, 0, 0.294);
    add(wg, new THREE.TorusGeometry(0.06, 0.013, 10, 28), greenRing, 0, 0, 0.294);
    add(wg, new THREE.TorusGeometry(0.036, 0.012, 10, 28), blueRing, 0, 0, 0.294);
    add(wg, new THREE.CylinderGeometry(0.028, 0.028, 0.028, 18), crown, 0.155, 0.055, 0.24, 0, 0, Math.PI / 2);
    g.add(wg);
    return g;
  },

  // 31. Classic Edison / LED Light Bulb with Brass Screw Base
  lightbulb() {
    const g = new THREE.Group();
    const brass = M(0xcfa852, 0.28, 0.85);
    const darkIns = M(0x1f2126, 0.4, 0.2);
    const glass = M(0xfff8e6, 0.1, 0.02, { transparent: true, opacity: 0.52, emissive: 0xffdf9e, emissiveIntensity: 0.25 });
    const filament = M(0xffcf5c, 0.2, 0, { emissive: 0xffb833, emissiveIntensity: 0.95 });
    add(g, new THREE.CylinderGeometry(0.05, 0.08, 0.035, 24), darkIns, 0, 0.018, 0);
    lathe(g, [[0.08, 0.035], [0.115, 0.06], [0.105, 0.085], [0.118, 0.11], [0.105, 0.135], [0.118, 0.16], [0.11, 0.19], [0.125, 0.21]], brass, 28);
    // Glowing stem & twin filament loops inside
    add(g, new THREE.CylinderGeometry(0.018, 0.024, 0.24, 14), M(0xdce6ee, 0.2, 0, { transparent: true, opacity: 0.6 }), 0, 0.32, 0);
    add(g, new THREE.TorusGeometry(0.055, 0.008, 8, 24, Math.PI * 1.3), filament, 0, 0.47, 0, 0, 0, -0.2);
    // Classic A19 pear glass envelope
    lathe(g, [[0.122, 0.21], [0.135, 0.3], [0.22, 0.44], [0.25, 0.56], [0.23, 0.68], [0.16, 0.77], [0.07, 0.81], [0, 0.82]], glass, 36);
    return g;
  },

  // 30. Iconic Tesla Supercharger Stall with Red Arch & Docked Cable
  charger() {
    const g = new THREE.Group();
    const white = M(0xf5f6f8, 0.25, 0.06);
    const red = M(0xcf242e, 0.3, 0.12);
    const slate = M(0x23262b, 0.65, 0.2);
    const silver = M(0xcfd4dc, 0.25, 0.85);
    // Outer white rounded obelisk with signature hollow center window!
    const outer = roundRectShape(0.68, 1.72, 0.22);
    const win = roundRectShape(0.32, 1.02, 0.14);
    // Offset hole upward slightly
    const holePts = win.getPoints(24).map(p => new THREE.Vector2(p.x, p.y + 0.14));
    const holePath = new THREE.Path(holePts);
    outer.holes.push(holePath);
    const stallGeo = new THREE.ExtrudeGeometry(outer, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.025, bevelSegments: 4, curveSegments: 18 });
    stallGeo.center();
    stallGeo.computeVertexNormals();
    add(g, stallGeo, white, 0, 0.92, 0);
    // Crimson inner arch lining inside the hollow window
    const innerRing = roundRectShape(0.35, 1.05, 0.15);
    const innerHole = new THREE.Path(roundRectShape(0.28, 0.98, 0.12).getPoints(20));
    innerRing.holes.push(innerHole);
    const redGeo = new THREE.ExtrudeGeometry(innerRing, { depth: 0.2, bevelEnabled: false, curveSegments: 16 });
    redGeo.center();
    add(g, redGeo, red, 0, 1.06, 0);
    // Heavy slate base plinth
    add(g, rboxGeo(0.76, 0.08, 0.36, 0.03, 0.01), slate, 0, 0.04, 0);
    // Thick black charging cable looping from top-inner arch to docked NACS handle
    tube(g, [[0.0, 1.48, 0], [0.11, 1.24, 0.06], [0.13, 0.82, 0.08], [0.06, 0.62, 0.02], [0.12, 0.72, 0]], 0.022, slate, 28, 10);
    add(g, rboxGeo(0.055, 0.16, 0.065, 0.015, 0.005), slate, 0.12, 0.76, 0, 0, 0, 0.2);
    add(g, new THREE.CylinderGeometry(0.018, 0.022, 0.06, 14), silver, 0.13, 0.84, 0, 0, 0, 0.2);
    return g;
  }
};

/* ---- Build all 30 GLBs & write ATTRIBUTION.json ---- */
fs.mkdirSync(OUT_DIR, { recursive: true });
const built = [];
for (const [id, fn] of Object.entries(BUILDERS)) {
  const grp = fn();
  const glb = exportGLB(grp);
  const outPath = path.join(OUT_DIR, id + '.glb');
  fs.writeFileSync(outPath, glb);
  built.push(`${id}.glb (${(glb.length / 1024).toFixed(1)} KB)`);
}
console.log(`Built ${built.length} sculpted .glb models:\n  ` + built.join(', '));
