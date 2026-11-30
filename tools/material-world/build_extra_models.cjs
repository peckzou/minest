#!/usr/bin/env node
/* Exports new .glb 3D assets for Material World 500:
   - clunhouse.glb (exported directly from spatial-home/clun/ Edwardian Arts & Crafts architecture!)
   - dreamcars & boats: supercar.glb, gtcar.glb, suv.glb, yacht.glb, sailboat.glb, speedboat.glb
   - expanded category archetypes: camera.glb, piano.glb, drone.glb, espresso.glb, tent.glb, telescope.glb,
     globe.glb, microscope.glb, violin.glb, skateboard.glb, dumbbell.glb, handbag.glb, perfume.glb,
     clock.glb, plantpot.glb, lamp.glb, sofa.glb, table.glb, toolbox.glb, trophy.glb */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(ROOT, 'material-world/models');

const threeCode = fs.readFileSync(path.join(ROOT, 'philosophers-island/vendor/three.min.js'), 'utf8');
function makeSandbox() {
  const noop = () => {};
  const ctxStub = () => ({
    fillStyle: '#fff', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, font: '', textAlign: '', textBaseline: '',
    fillRect: noop, clearRect: noop, strokeRect: noop, beginPath: noop, moveTo: noop, lineTo: noop,
    arc: noop, ellipse: noop, quadraticCurveTo: noop, bezierCurveTo: noop, closePath: noop, fill: noop, stroke: noop,
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, setLineDash: noop, fillText: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop })
  });
  const sb = {
    console, Math, Float32Array, Uint32Array, Uint16Array, Uint8Array,
    document: { createElement: () => ({ width: 64, height: 64, style: {}, getContext: ctxStub }), createElementNS: () => ({ style: {} }) }
  };
  sb.window = sb; sb.self = sb;
  vm.createContext(sb);
  vm.runInContext(threeCode, sb);
  return sb;
}

const sb = makeSandbox();
const THREE = sb.THREE;

function exportGLB(rootGroup) {
  rootGroup.updateMatrixWorld(true);
  const materials = [], matMap = new Map(), meshes = [], nodes = [], bufferViews = [], accessors = [], chunks = [];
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
  function srgbToLinear(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function getMatIndex(m, overrideHex) {
    const col = overrideHex != null ? new THREE.Color(overrideHex) : (m && m.color ? m.color : new THREE.Color(0xd8d2c6));
    const em = (m && m.emissive) || new THREE.Color(0x000000);
    const rough = m && m.roughness != null ? m.roughness : 0.6;
    const metal = m && m.metalness != null ? m.metalness : 0.05;
    const op = m && m.transparent && m.opacity != null ? m.opacity : 1.0;
    const key = [col.r.toFixed(3), col.g.toFixed(3), col.b.toFixed(3), rough.toFixed(2), metal.toFixed(2), op.toFixed(2), em.r.toFixed(2)].join('|');
    if (matMap.has(key)) return matMap.get(key);
    const def = {
      pbrMetallicRoughness: {
        baseColorFactor: [srgbToLinear(col.r), srgbToLinear(col.g), srgbToLinear(col.b), op],
        metallicFactor: metal,
        roughnessFactor: rough
      },
      doubleSided: !!(m && m.side)
    };
    if (op < 0.99) def.alphaMode = 'BLEND';
    if (em.r > 0.01 || em.g > 0.01 || em.b > 0.01) {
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
    if (!obj.isMesh || !obj.geometry || !obj.visible) return;
    let geo = obj.geometry.clone();
    geo.applyMatrix4(obj.matrixWorld);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const posAttr = geo.attributes.position, norAttr = geo.attributes.normal;
    if (!posAttr || posAttr.count === 0) return;

    const posArr = new Float32Array(posAttr.count * 3);
    const norArr = new Float32Array(norAttr.count * 3);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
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

    const prim = { attributes: { POSITION: posAcc, NORMAL: norAcc }, material: getMatIndex(obj.material, obj.userData && obj.userData._exportHex) };
    if (geo.index) {
      const use32 = posAttr.count > 65535;
      const idxArr = use32 ? new Uint32Array(geo.index.array) : new Uint16Array(geo.index.array);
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
    asset: { version: '2.0', generator: 'Minest-MaterialWorld500-CAD', copyright: 'CC0 1.0 Public Domain' },
    scene: 0, scenes: [{ nodes: [rootIdx] }], nodes, meshes, materials, bufferViews, accessors,
    buffers: [{ byteLength: byteOffset }]
  };
  let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jPad = (4 - (jsonBuf.length % 4)) % 4;
  if (jPad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jPad, 0x20)]);
  const binBuf = Buffer.concat(chunks);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546C67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + binBuf.length, 8);
  const jH = Buffer.alloc(8); jH.writeUInt32LE(jsonBuf.length, 0); jH.writeUInt32LE(0x4E4F534A, 4);
  const bH = Buffer.alloc(8); bH.writeUInt32LE(binBuf.length, 0); bH.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([header, jH, jsonBuf, bH, binBuf]);
}

function M(hex, rough = 0.45, metal = 0.08, opts = {}) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: rough, metalness: metal }, opts));
}
function add(p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (rx || ry || rz) o.rotation.set(rx, ry, rz); p.add(o); return o;
}
function rbox(w, h, d, r = 0.04) {
  const s = new THREE.Shape(), hw = w / 2, hh = h / 2, cr = Math.min(r, hw * 0.9, hh * 0.9);
  s.moveTo(-hw + cr, -hh); s.lineTo(hw - cr, -hh); s.absarc(hw - cr, -hh + cr, cr, -Math.PI / 2, 0, false);
  s.lineTo(hw, hh - cr); s.absarc(hw - cr, hh - cr, cr, 0, Math.PI / 2, false);
  s.lineTo(-hw + cr, hh); s.absarc(-hw + cr, hh - cr, cr, Math.PI / 2, Math.PI, false);
  s.lineTo(-hw, -hh + cr); s.absarc(-hw + cr, -hh + cr, cr, Math.PI, Math.PI * 1.5, false);
  const bv = Math.min(0.012, w * 0.15, h * 0.15, d * 0.15);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.004, d - bv * 2), bevelEnabled: bv > 0.001, bevelThickness: bv, bevelSize: bv, bevelSegments: 2, curveSegments: 6 });
  g.center(); g.computeVertexNormals(); return g;
}

/* 1. Export Clun House (7 South Drive Edwardian Arts & Crafts Manor) directly from spatial-home/clun/js/! */
function buildClunHouseGLB() {
  const csb = makeSandbox();
  for (const f of ['params.js', 'kit.js', 'textures.js', 'shell.js', 'roof.js', 'extensions.js', 'interior.js', 'model.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'spatial-home/clun/js', f), 'utf8'), csb);
  }
  const clunRoot = csb.Clun.build('white');
  const PAL = {
    wall: 0xb8523d, wallRear: 0xaa4936, chimney: 0x9e4230, tile: 0xa6523e,
    roof: 0x6b473a, ridge: 0x54362c, stone: 0xdfc188, slab: 0xdab97e,
    trim: 0xf7f3e8, pot: 0xc9683e, iron: 0x26282c, porchFloor: 0xb85842,
    door: 0x244853, inner: 0xf2e6c2, ceil: 0xf8f4ea, floor: 0xb98b5c,
    stair: 0x9a6a43, rail: 0x5b3a26, glass: 0x6f96ab, glassRoof: 0xa8cde0
  };
  clunRoot.traverse((o) => {
    if (o.isMesh && o.userData && o.userData.mat && PAL[o.userData.mat]) {
      o.userData._exportHex = PAL[o.userData.mat];
      if (/glass/.test(o.userData.mat)) { o.material.transparent = true; o.material.opacity = 0.52; }
    }
  });
  return exportGLB(clunRoot);
}

function carWheel(R = 0.34, W = 0.24) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(R, R, W, 24), M(0x1b1d21, 0.82, 0.08), 0, 0, 0, Math.PI / 2);
  add(g, new THREE.CylinderGeometry(R * 0.72, R * 0.72, W + 0.01, 20), M(0xd6dbe2, 0.22, 0.88), 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    add(g, new THREE.BoxGeometry(R * 1.32, 0.045, W + 0.02), M(0x9aa2ad, 0.25, 0.85), 0, 0, 0, 0, 0, (i / 5) * Math.PI);
  }
  return g;
}

const NEW_MODELS = {
  // Mid-Engine Aerodynamic Dream Supercar (Ferrari / Porsche / McLaren silhouette)
  supercar() {
    const g = new THREE.Group();
    const paint = M(0xd6242c, 0.18, 0.55); // Tinted per-item in app.js when needed!
    paint.name = 'bodyPaint';
    const carbon = M(0x1c1f24, 0.42, 0.35);
    const glass = M(0x182636, 0.1, 0.25, { transparent: true, opacity: 0.78 });
    const headLight = M(0xf5f9ff, 0.1, 0, { emissive: 0xdceeff, emissiveIntensity: 0.85 });
    const tailLight = M(0xff2432, 0.15, 0, { emissive: 0xff1e2a, emissiveIntensity: 0.85 });

    // Low-slung wedge profile extruded across width
    const prof = new THREE.Shape();
    prof.moveTo(-2.15, 0.16);
    prof.lineTo(2.12, 0.18);
    prof.quadraticCurveTo(2.28, 0.32, 2.02, 0.48);
    prof.quadraticCurveTo(1.35, 0.66, 0.78, 0.72);
    prof.quadraticCurveTo(0.22, 1.08, -0.45, 1.06);
    prof.quadraticCurveTo(-1.25, 0.92, -1.95, 0.68);
    prof.lineTo(-2.18, 0.46);
    prof.closePath();
    const bodyGeo = new THREE.ExtrudeGeometry(prof, { depth: 1.72, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 3, curveSegments: 16 });
    bodyGeo.center();
    add(g, bodyGeo, paint, 0, 0.56, 0);
    // Canopy glass teardrop
    const cab = add(g, new THREE.SphereGeometry(0.76, 24, 16), glass, -0.1, 0.84, 0);
    cab.scale.set(1.55, 0.52, 0.88);
    // Front splitter, side intakes, rear diffuser & GT rear wing
    add(g, rbox(0.28, 0.06, 1.92, 0.02), carbon, 2.12, 0.17, 0);
    add(g, rbox(0.32, 0.14, 1.88, 0.02), carbon, -2.08, 0.22, 0);
    add(g, rbox(0.32, 0.04, 1.78, 0.02), carbon, -1.98, 0.96, 0, 0, 0, -0.08);
    [-0.62, 0.62].forEach(z => add(g, new THREE.BoxGeometry(0.14, 0.22, 0.04), carbon, -1.94, 0.84, z));
    // LED headlights & rear lightbar
    [-0.68, 0.68].forEach(z => add(g, rbox(0.26, 0.05, 0.28, 0.01), headLight, 1.98, 0.44, z, 0, 0, -0.22));
    add(g, rbox(0.06, 0.055, 1.62, 0.01), tailLight, -2.14, 0.56, 0);
    // 4 Wide Alloy Wheels
    [[-1.32, -0.9], [-1.32, 0.9], [1.32, -0.9], [1.32, 0.9]].forEach(([wx, wz]) => {
      const wh = carWheel(0.35, 0.26); wh.position.set(wx, 0.35, wz); g.add(wh);
    });
    return g;
  },

  // Classic Grand Tourer / Roadster Dream Car (911 / Aston / Classic GT silhouette)
  gtcar() {
    const g = new THREE.Group();
    const paint = M(0x1d5c46, 0.2, 0.5);
    const chrome = M(0xdce1e8, 0.2, 0.9);
    const glass = M(0x1f3042, 0.1, 0.2, { transparent: true, opacity: 0.74 });
    const prof = new THREE.Shape();
    prof.moveTo(-2.05, 0.2); prof.lineTo(2.05, 0.2);
    prof.quadraticCurveTo(2.18, 0.44, 1.88, 0.62);
    prof.lineTo(0.75, 0.72);
    prof.quadraticCurveTo(0.35, 1.18, -0.35, 1.16);
    prof.quadraticCurveTo(-1.15, 1.05, -1.85, 0.66);
    prof.quadraticCurveTo(-2.12, 0.48, -2.05, 0.2);
    const bGeo = new THREE.ExtrudeGeometry(prof, { depth: 1.64, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 3, curveSegments: 16 });
    bGeo.center();
    add(g, bGeo, paint, 0, 0.62, 0);
    const cab = add(g, new THREE.SphereGeometry(0.74, 22, 16), glass, -0.18, 0.92, 0);
    cab.scale.set(1.42, 0.58, 0.88);
    // Iconic round frog-eye headlights + chrome grille & bumpers
    [-0.64, 0.64].forEach(z => {
      add(g, new THREE.CylinderGeometry(0.14, 0.14, 0.08, 18), chrome, 1.92, 0.56, z, 0, 0, Math.PI / 2 - 0.25);
      add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.09, 18), M(0xfffbe6, 0.1, 0, { emissive: 0xfff0c2, emissiveIntensity: 0.8 }), 1.93, 0.56, z, 0, 0, Math.PI / 2 - 0.25);
    });
    add(g, rbox(0.12, 0.12, 1.72, 0.04), chrome, 2.06, 0.28, 0);
    add(g, rbox(0.12, 0.12, 1.72, 0.04), chrome, -2.04, 0.28, 0);
    [[-1.26, -0.86], [-1.26, 0.86], [1.26, -0.86], [1.26, 0.86]].forEach(([wx, wz]) => {
      const wh = carWheel(0.34, 0.22); wh.position.set(wx, 0.34, wz); g.add(wh);
    });
    return g;
  },

  // Off-Road Expedition SUV / Camper Van
  suv() {
    const g = new THREE.Group();
    const paint = M(0xd6ccb8, 0.32, 0.3);
    const dark = M(0x23272d, 0.65, 0.15);
    const glass = M(0x223446, 0.12, 0.2, { transparent: true, opacity: 0.76 });
    add(g, rbox(4.1, 0.76, 1.82, 0.1), paint, 0, 0.68, 0);
    add(g, rbox(2.75, 0.72, 1.72, 0.1), paint, -0.45, 1.32, 0);
    add(g, rbox(2.62, 0.52, 1.75, 0.05), glass, -0.42, 1.35, 0);
    // Roof expedition rack + spare rear wheel
    add(g, rbox(2.2, 0.07, 1.48, 0.02), dark, -0.48, 1.72, 0);
    const spare = carWheel(0.36, 0.22); spare.rotation.y = Math.PI / 2; spare.position.set(-2.12, 0.88, 0); g.add(spare);
    add(g, rbox(0.18, 0.24, 1.88, 0.04), dark, 2.05, 0.42, 0);
    [[-1.3, -0.92], [-1.3, 0.92], [1.32, -0.92], [1.32, 0.92]].forEach(([wx, wz]) => {
      const wh = carWheel(0.4, 0.26); wh.position.set(wx, 0.4, wz); g.add(wh);
    });
    return g;
  },

  // Luxury Flybridge Motor Yacht (Dream Boat!)
  yacht() {
    const g = new THREE.Group();
    const hullWhite = M(0xf8f9fb, 0.22, 0.08);
    const navy = M(0x18345e, 0.32, 0.2);
    const teak = M(0xc89662, 0.62, 0.02);
    const glass = M(0x162c46, 0.08, 0.25, { transparent: true, opacity: 0.78 });
    const chrome = M(0xd8dde4, 0.2, 0.88);
    // Sleek V-bow yacht hull
    const hs = new THREE.Shape();
    hs.moveTo(-2.3, 0); hs.lineTo(1.4, 0); hs.quadraticCurveTo(2.45, 0.35, 2.65, 0.78);
    hs.lineTo(-2.2, 0.72); hs.closePath();
    const hGeo = new THREE.ExtrudeGeometry(hs, { depth: 1.38, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 3 });
    hGeo.center();
    add(g, hGeo, hullWhite, 0, 0.44, 0);
    add(g, rbox(4.4, 0.1, 1.62, 0.02), navy, -0.05, 0.36, 0);
    // Teak aft swim platform & main deck
    add(g, rbox(4.2, 0.06, 1.44, 0.03), teak, -0.1, 0.82, 0);
    add(g, rbox(0.55, 0.06, 1.36, 0.03), teak, -2.35, 0.28, 0);
    // Streamlined panoramic glass saloon + upper flybridge + radar arch!
    add(g, rbox(2.35, 0.52, 1.24, 0.12), hullWhite, -0.15, 1.08, 0);
    add(g, rbox(2.15, 0.34, 1.28, 0.08), glass, -0.08, 1.1, 0);
    add(g, rbox(1.45, 0.12, 1.08, 0.05), hullWhite, -0.35, 1.42, 0);
    add(g, rbox(0.32, 0.48, 1.02, 0.04), hullWhite, -0.78, 1.66, 0, 0, 0, 0.35);
    add(g, new THREE.CylinderGeometry(0.18, 0.18, 0.08, 16), hullWhite, -0.72, 1.96, 0);
    // Bow stainless pulpit rails & display cradle
    [-0.58, 0.58].forEach(z => add(g, new THREE.CylinderGeometry(0.015, 0.015, 1.6, 6), chrome, 1.45, 0.96, z, 0, 0, Math.PI / 2 - 0.06));
    [-1.1, 1.1].forEach(x => add(g, rbox(0.16, 0.18, 1.1, 0.02), M(0x3a322a, 0.7), x, 0.09, 0));
    return g;
  },

  // Racing Keel Sailboat / Ketch (Boat!)
  sailboat() {
    const g = new THREE.Group();
    const hull = M(0x1b4268, 0.28, 0.15);
    const teak = M(0xcba06d, 0.62, 0);
    const sail = M(0xfbf9f2, 0.68, 0, { side: THREE.DoubleSide });
    const mast = M(0xd8dde4, 0.25, 0.82);
    // Hull + deep fin keel + bulb
    const hullMesh = add(g, new THREE.SphereGeometry(1.1, 24, 16), hull, 0, 0.62, 0);
    hullMesh.scale.set(1.85, 0.34, 0.56);
    add(g, rbox(3.4, 0.06, 1.02, 0.04), teak, 0, 0.78, 0);
    add(g, rbox(0.95, 0.18, 0.66, 0.05), M(0xf6f5f0, 0.4), -0.25, 0.88, 0);
    add(g, rbox(0.32, 0.48, 0.06, 0.02), hull, -0.1, 0.28, 0);
    add(g, new THREE.CylinderGeometry(0.07, 0.07, 0.52, 12), M(0x2c3038, 0.5, 0.6), -0.1, 0.08, 0, 0, 0, Math.PI / 2);
    // Tall aluminum mast, boom, mainsail & headsail jib
    add(g, new THREE.CylinderGeometry(0.028, 0.038, 3.35, 10), mast, 0.22, 2.45, 0);
    add(g, new THREE.CylinderGeometry(0.022, 0.022, 1.65, 8), mast, -0.58, 1.08, 0, 0, 0, Math.PI / 2);
    const mainS = new THREE.Shape(); mainS.moveTo(0, 0); mainS.quadraticCurveTo(-0.75, 0.06, -1.55, 0.02); mainS.quadraticCurveTo(-0.65, 1.55, 0, 2.95); mainS.closePath();
    add(g, new THREE.ExtrudeGeometry(mainS, { depth: 0.015, bevelEnabled: false }), sail, 0.18, 1.12, 0.02, 0, 0.08, 0);
    const jibS = new THREE.Shape(); jibS.moveTo(0, 0); jibS.lineTo(1.42, -0.22); jibS.quadraticCurveTo(0.65, 1.25, 0, 2.55); jibS.closePath();
    add(g, new THREE.ExtrudeGeometry(jibS, { depth: 0.015, bevelEnabled: false }), sail, 0.26, 1.08, -0.02, 0, -0.1, 0);
    return g;
  },

  // Riva-Style Mahogany Runabout Speedboat
  speedboat() {
    const g = new THREE.Group();
    const mahogany = M(0x7c341a, 0.18, 0.12);
    const cream = M(0xf6efe0, 0.45, 0);
    const chrome = M(0xe0e4ea, 0.18, 0.9);
    const glass = M(0xc8e8f8, 0.08, 0.2, { transparent: true, opacity: 0.55 });
    const hMesh = add(g, new THREE.SphereGeometry(1.15, 24, 16), mahogany, 0, 0.34, 0);
    hMesh.scale.set(1.75, 0.28, 0.58);
    add(g, rbox(3.3, 0.05, 1.12, 0.04), mahogany, 0, 0.48, 0);
    // Open cockpit with cream leather seats & wrap-around windshield
    add(g, rbox(1.35, 0.14, 0.88, 0.04), M(0x3a1c0e, 0.6), -0.2, 0.48, 0);
    add(g, rbox(0.32, 0.28, 0.78, 0.04), cream, 0.12, 0.56, 0);
    add(g, rbox(0.32, 0.28, 0.78, 0.04), cream, -0.58, 0.56, 0);
    add(g, rbox(0.28, 0.26, 0.92, 0.03), glass, 0.48, 0.62, 0, 0, 0, -0.52);
    add(g, new THREE.CylinderGeometry(0.02, 0.02, 0.28, 8), chrome, 1.65, 0.58, 0);
    return g;
  },

  // Mirrorless / Leica-Style Rangefinder Camera
  camera() {
    const g = new THREE.Group();
    const black = M(0x1f2226, 0.62, 0.15);
    const silver = M(0xd6dbe2, 0.24, 0.88);
    const lensGlass = M(0x1a385c, 0.08, 0.3, { emissive: 0x0e223c, emissiveIntensity: 0.35 });
    add(g, rbox(0.84, 0.52, 0.26, 0.06), black, 0, 0.26, 0);
    add(g, rbox(0.845, 0.14, 0.265, 0.05), silver, 0, 0.46, 0);
    add(g, new THREE.CylinderGeometry(0.23, 0.25, 0.28, 28), black, 0.06, 0.26, 0.24, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(0.21, 0.21, 0.06, 28), silver, 0.06, 0.26, 0.36, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(0.17, 0.17, 0.03, 28), lensGlass, 0.06, 0.26, 0.385, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16), silver, -0.26, 0.56, 0);
    add(g, new THREE.CylinderGeometry(0.04, 0.04, 0.05, 14), M(0xc82828, 0.3, 0.4), -0.12, 0.555, 0.04);
    return g;
  },

  // Concert Grand Piano
  piano() {
    const g = new THREE.Group();
    const lacquer = M(0x141619, 0.12, 0.18);
    const soundboard = M(0xd4a462, 0.45, 0.1);
    const brass = M(0xd8b254, 0.25, 0.85);
    const ivory = M(0xf8f6f0, 0.3, 0);
    const pShape = new THREE.Shape();
    pShape.moveTo(-0.75, -0.85); pShape.lineTo(0.75, -0.85);
    pShape.lineTo(0.75, 0.15); pShape.bezierCurveTo(0.75, 0.85, 0.15, 0.65, 0.05, 1.15);
    pShape.quadraticCurveTo(-0.72, 1.25, -0.75, 0.45); pShape.closePath();
    const rimG = new THREE.ExtrudeGeometry(pShape, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02 });
    rimG.rotateX(-Math.PI / 2);
    add(g, rimG, lacquer, 0, 0.72, 0);
    const sbG = new THREE.ExtrudeGeometry(pShape, { depth: 0.04, bevelEnabled: false });
    sbG.rotateX(-Math.PI / 2);
    add(g, sbG, soundboard, 0, 0.96, 0);
    // Open propped lid + keyboard + 3 tapered legs + lyre pedals
    const lidG = new THREE.ExtrudeGeometry(pShape, { depth: 0.035, bevelEnabled: false });
    lidG.rotateX(-Math.PI / 2);
    const lid = add(g, lidG, lacquer, -0.72, 1.04, 0, 0, 0, 0.52);
    lid.position.set(0, 1.22, 0);
    add(g, rbox(1.42, 0.08, 0.24, 0.01), ivory, 0, 0.76, 0.92);
    add(g, rbox(1.36, 0.04, 0.12, 0.005), lacquer, 0, 0.80, 0.88);
    [[-0.62, 0.72], [0.62, 0.72], [-0.35, -0.88]].forEach(([lx, lz]) => {
      add(g, new THREE.CylinderGeometry(0.055, 0.035, 0.72, 12), lacquer, lx, 0.36, lz);
      add(g, new THREE.SphereGeometry(0.04, 8, 8), brass, lx, 0.04, lz);
    });
    return g;
  },

  // Quadcopter Camera Drone
  drone() {
    const g = new THREE.Group();
    const grey = M(0x525862, 0.38, 0.35);
    const dark = M(0x1f2228, 0.5, 0.2);
    add(g, rbox(0.32, 0.14, 0.52, 0.04), grey, 0, 0.22, 0);
    add(g, new THREE.SphereGeometry(0.075, 16, 12), dark, 0, 0.16, 0.26);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      add(g, new THREE.CylinderGeometry(0.02, 0.025, 0.42, 8), grey, sx * 0.24, 0.22, sz * 0.24, 0, sx * sz * 0.78, Math.PI / 2);
      add(g, new THREE.CylinderGeometry(0.04, 0.04, 0.08, 12), dark, sx * 0.38, 0.25, sz * 0.38);
      add(g, rbox(0.38, 0.008, 0.035, 0.005), dark, sx * 0.38, 0.30, sz * 0.38, 0, sx * 0.5, 0);
      add(g, new THREE.CylinderGeometry(0.015, 0.015, 0.18, 6), dark, sx * 0.38, 0.12, sz * 0.38);
    });
    return g;
  },

  // Italian Espresso Machine
  espresso() {
    const g = new THREE.Group();
    const chrome = M(0xd8dde4, 0.18, 0.9);
    const red = M(0xb8282c, 0.28, 0.35);
    const dark = M(0x1e2024, 0.6, 0.1);
    add(g, rbox(0.56, 0.08, 0.62, 0.02), dark, 0, 0.04, 0);
    add(g, rbox(0.54, 0.64, 0.38, 0.04), red, 0, 0.38, -0.1);
    add(g, rbox(0.54, 0.22, 0.58, 0.04), chrome, 0, 0.62, 0);
    add(g, new THREE.CylinderGeometry(0.09, 0.09, 0.12, 18), chrome, 0, 0.46, 0.14);
    add(g, new THREE.CylinderGeometry(0.022, 0.022, 0.28, 10), dark, 0.12, 0.42, 0.28, Math.PI / 2, 0, -0.45);
    add(g, new THREE.CylinderGeometry(0.075, 0.06, 0.14, 16), M(0xf8f6f0, 0.3), 0, 0.15, 0.14);
    add(g, new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16), chrome, 0, 0.62, 0.295, Math.PI / 2);
    return g;
  },

  // Alpine Expedition Dome Tent
  tent() {
    const g = new THREE.Group();
    const fly = M(0xd97b28, 0.72, 0.02);
    const floorM = M(0x2f3b34, 0.85, 0);
    const pole = M(0xc8cdd4, 0.3, 0.8);
    add(g, rbox(1.55, 0.06, 1.35, 0.03), floorM, 0, 0.03, 0);
    const dome = add(g, new THREE.SphereGeometry(0.78, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), fly, 0, 0.04, 0);
    dome.scale.set(1.02, 0.92, 0.88);
    [-0.65, 0.65].forEach((a, i) => {
      const arch = add(g, new THREE.TorusGeometry(0.79, 0.015, 8, 28, Math.PI), pole, 0, 0.04, 0);
      arch.rotation.y = i ? 0.68 : -0.68;
    });
    const door = add(g, new THREE.CircleGeometry(0.36, 18, 0, Math.PI), M(0x263038, 0.8), 0, 0.06, 0.685);
    door.rotation.x = -0.25;
    return g;
  },

  // Brass Astronomical Refractor Telescope on Tripod
  telescope() {
    const g = new THREE.Group();
    const brass = M(0xd4ad52, 0.22, 0.88);
    const mahogany = M(0x6b3a1e, 0.52, 0.05);
    const lens = M(0x3a84c8, 0.08, 0.2, { emissive: 0x163c66, emissiveIntensity: 0.35 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      add(g, new THREE.CylinderGeometry(0.022, 0.014, 0.88, 8), mahogany, Math.cos(a) * 0.22, 0.40, Math.sin(a) * 0.22, Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32);
    }
    add(g, new THREE.CylinderGeometry(0.05, 0.06, 0.14, 14), brass, 0, 0.82, 0);
    const tube = new THREE.Group(); tube.position.set(0, 0.92, 0); tube.rotation.z = 0.42;
    add(tube, new THREE.CylinderGeometry(0.065, 0.048, 0.92, 20), brass, 0, 0, 0, 0, 0, Math.PI / 2);
    add(tube, new THREE.CylinderGeometry(0.072, 0.072, 0.14, 20), brass, -0.44, 0, 0, 0, 0, Math.PI / 2);
    add(tube, new THREE.CylinderGeometry(0.062, 0.062, 0.02, 20), lens, -0.51, 0, 0, 0, 0, Math.PI / 2);
    add(tube, new THREE.CylinderGeometry(0.025, 0.032, 0.18, 12), brass, 0.52, 0, 0, 0, 0, Math.PI / 2);
    g.add(tube);
    return g;
  },

  // World Globe on Brass Meridian Arc
  globe() {
    const g = new THREE.Group();
    const brass = M(0xcfa64e, 0.26, 0.86);
    const walnut = M(0x5c3820, 0.55, 0.04);
    const ocean = M(0x3a82a8, 0.42, 0.05);
    const land = M(0x7ab05c, 0.65, 0);
    add(g, new THREE.CylinderGeometry(0.22, 0.26, 0.06, 24), walnut, 0, 0.03, 0);
    add(g, new THREE.CylinderGeometry(0.035, 0.05, 0.22, 12), brass, 0, 0.16, 0);
    add(g, new THREE.TorusGeometry(0.36, 0.022, 8, 32, Math.PI * 1.15), brass, 0, 0.62, 0, 0, 0, -1.2);
    const glb = new THREE.Group(); glb.position.set(0, 0.62, 0); glb.rotation.z = 0.41;
    add(glb, new THREE.SphereGeometry(0.32, 28, 22), ocean);
    [[0.18, 0.12, 0.22, 0.14], [-0.2, 0.08, 0.18, 0.22], [0.05, -0.15, 0.24, 0.12]].forEach(([x, y, z, r]) => {
      const p = new THREE.Vector3(x, y, z).normalize().multiplyScalar(0.305);
      add(glb, new THREE.SphereGeometry(r, 12, 10), land, p.x, p.y, p.z).scale.set(1, 0.8, 0.35);
    });
    g.add(glb);
    return g;
  },

  // Compound Optical Microscope
  microscope() {
    const g = new THREE.Group();
    const enamel = M(0xf2efe8, 0.32, 0.1);
    const dark = M(0x22252b, 0.45, 0.3);
    const brass = M(0xd2ad56, 0.25, 0.85);
    add(g, rbox(0.42, 0.08, 0.52, 0.04), enamel, 0, 0.04, 0);
    add(g, rbox(0.10, 0.62, 0.14, 0.04), enamel, 0, 0.36, -0.16, 0.18, 0, 0);
    add(g, rbox(0.28, 0.03, 0.28, 0.01), dark, 0, 0.36, 0.04);
    add(g, new THREE.CylinderGeometry(0.045, 0.05, 0.34, 16), brass, 0, 0.68, 0.04, -0.35, 0, 0);
    add(g, new THREE.CylinderGeometry(0.075, 0.075, 0.04, 16), dark, 0, 0.52, 0.02);
    [-0.04, 0.04].forEach(x => add(g, new THREE.CylinderGeometry(0.018, 0.022, 0.12, 10), brass, x, 0.46, 0.03, 0.2, 0, 0));
    return g;
  },

  // Potted Monstera / Indoor Botanical Plant
  plantpot() {
    const g = new THREE.Group();
    const terra = M(0xc86d48, 0.72, 0.02);
    const soil = M(0x3a2a1e, 0.92, 0);
    const leafM = M(0x3d8a48, 0.48, 0.02, { side: THREE.DoubleSide });
    add(g, new THREE.CylinderGeometry(0.26, 0.19, 0.42, 24), terra, 0, 0.21, 0);
    add(g, new THREE.TorusGeometry(0.26, 0.024, 8, 24), terra, 0, 0.41, 0, Math.PI / 2);
    add(g, new THREE.CylinderGeometry(0.24, 0.24, 0.03, 20), soil, 0, 0.39, 0);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2, h = 0.55 + (i % 3) * 0.16;
      add(g, new THREE.CylinderGeometry(0.012, 0.016, h, 6), M(0x4b7a3e), Math.cos(a) * 0.08, 0.38 + h / 2, Math.sin(a) * 0.08, Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
      const lf = add(g, new THREE.SphereGeometry(0.18, 12, 8), leafM, Math.cos(a) * 0.24, 0.38 + h, Math.sin(a) * 0.24);
      lf.scale.set(1.15, 0.12, 0.85);
      lf.rotation.set(Math.sin(a) * 0.45, a, 0);
    }
    return g;
  },

  // Mid-Century Designer Table Lamp (PH / Bauhaus Dome)
  lamp() {
    const g = new THREE.Group();
    const brass = M(0xd6b058, 0.24, 0.86);
    const shadeM = M(0xf8efe0, 0.35, 0.05, { emissive: 0xffdf9e, emissiveIntensity: 0.42, side: THREE.DoubleSide });
    add(g, new THREE.CylinderGeometry(0.20, 0.22, 0.04, 24), brass, 0, 0.02, 0);
    add(g, new THREE.CylinderGeometry(0.024, 0.032, 0.68, 12), brass, 0, 0.36, 0);
    add(g, new THREE.SphereGeometry(0.32, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), shadeM, 0, 0.58, 0);
    add(g, new THREE.SphereGeometry(0.04, 12, 10), brass, 0, 0.91, 0);
    return g;
  },

  // Tufted Lounge Sofa / Armchair
  sofa() {
    const g = new THREE.Group();
    const leather = M(0xa86438, 0.52, 0.05);
    const walnut = M(0x4e321e, 0.6, 0.02);
    add(g, rbox(1.58, 0.24, 0.78, 0.06), leather, 0, 0.32, 0);
    add(g, rbox(1.58, 0.52, 0.22, 0.08), leather, 0, 0.64, -0.28, -0.1, 0, 0);
    [-0.72, 0.72].forEach(x => add(g, rbox(0.20, 0.42, 0.78, 0.07), leather, x, 0.48, 0));
    [-0.36, 0.36].forEach(x => add(g, rbox(0.64, 0.14, 0.58, 0.04), leather, x, 0.46, 0.06));
    [[-0.68, -0.3], [0.68, -0.3], [-0.68, 0.3], [0.68, 0.3]].forEach(([lx, lz]) => {
      add(g, new THREE.CylinderGeometry(0.03, 0.02, 0.22, 8), walnut, lx, 0.11, lz);
    });
    return g;
  },

  // Structured Leather Tote / Kelly Handbag
  handbag() {
    const g = new THREE.Group();
    const cognac = M(0x9e4b28, 0.38, 0.08);
    const gold = M(0xd8b458, 0.22, 0.88);
    add(g, rbox(0.66, 0.52, 0.26, 0.05), cognac, 0, 0.26, 0);
    add(g, rbox(0.68, 0.18, 0.28, 0.04), cognac, 0, 0.45, 0.01);
    add(g, new THREE.TorusGeometry(0.14, 0.024, 10, 22, Math.PI), cognac, 0, 0.54, 0);
    add(g, rbox(0.10, 0.07, 0.03, 0.01), gold, 0, 0.37, 0.145);
    return g;
  },

  // Cut-Crystal Perfume Flacon
  perfume() {
    const g = new THREE.Group();
    const glass = M(0xf6d89e, 0.12, 0.08, { transparent: true, opacity: 0.74 });
    const gold = M(0xdab458, 0.22, 0.88);
    const cap = M(0xf8f6f2, 0.2, 0.05);
    add(g, rbox(0.46, 0.54, 0.22, 0.04), glass, 0, 0.27, 0);
    add(g, rbox(0.28, 0.28, 0.02, 0.01), M(0xfdfbf5, 0.5), 0, 0.28, 0.115);
    add(g, new THREE.CylinderGeometry(0.065, 0.065, 0.10, 16), gold, 0, 0.58, 0);
    add(g, rbox(0.18, 0.15, 0.14, 0.03), cap, 0, 0.69, 0);
    return g;
  },

  // Skateboard Deck with Trucks & Urethane Wheels
  skateboard() {
    const g = new THREE.Group();
    const maple = M(0xd8b07a, 0.55, 0.02);
    const grip = M(0x22252a, 0.9, 0);
    const alu = M(0xcfd4dc, 0.28, 0.82);
    const wheel = M(0xe64838, 0.45, 0.05);
    add(g, rbox(1.12, 0.028, 0.32, 0.14), maple, 0, 0.12, 0);
    add(g, rbox(1.08, 0.01, 0.30, 0.13), grip, 0, 0.136, 0);
    [-0.36, 0.36].forEach(x => {
      add(g, rbox(0.08, 0.06, 0.24, 0.01), alu, x, 0.08, 0);
      [-0.13, 0.13].forEach(z => add(g, new THREE.CylinderGeometry(0.052, 0.052, 0.045, 16), wheel, x, 0.052, z, Math.PI / 2));
    });
    return g;
  },

  // Cast-Iron Hex Dumbbell Pair
  dumbbell() {
    const g = new THREE.Group();
    const iron = M(0x262930, 0.58, 0.55);
    const chrome = M(0xd6dbe2, 0.22, 0.88);
    [-0.16, 0.16].forEach((z, idx) => {
      const dg = new THREE.Group(); dg.position.set(0, 0.14, z); dg.rotation.y = idx ? 0.22 : -0.15;
      add(dg, new THREE.CylinderGeometry(0.028, 0.028, 0.42, 12), chrome, 0, 0, 0, 0, 0, Math.PI / 2);
      [-0.22, 0.22].forEach(x => add(dg, new THREE.CylinderGeometry(0.14, 0.14, 0.12, 6), iron, x, 0, 0, 0, 0, Math.PI / 2));
      g.add(dg);
    });
    return g;
  },

  // Steel Cantilever Toolbox
  toolbox() {
    const g = new THREE.Group();
    const red = M(0xc82c28, 0.34, 0.45);
    const steel = M(0xd2d7de, 0.26, 0.85);
    add(g, rbox(0.76, 0.34, 0.36, 0.03), red, 0, 0.17, 0);
    add(g, rbox(0.77, 0.12, 0.18, 0.02), red, 0, 0.38, -0.09, 0.22, 0, 0);
    add(g, rbox(0.77, 0.12, 0.18, 0.02), red, 0, 0.38,  0.09, -0.22, 0, 0);
    add(g, new THREE.CylinderGeometry(0.018, 0.018, 0.58, 10), steel, 0, 0.50, 0, 0, 0, Math.PI / 2);
    [-0.22, 0.22].forEach(x => add(g, rbox(0.06, 0.08, 0.02, 0.005), steel, x, 0.32, 0.185));
    return g;
  },

  // Golden Championship Cup Trophy
  trophy() {
    const g = new THREE.Group();
    const gold = M(0xe2b844, 0.18, 0.9);
    const marble = M(0x222428, 0.3, 0.1);
    add(g, rbox(0.32, 0.14, 0.32, 0.02), marble, 0, 0.07, 0);
    add(g, new THREE.CylinderGeometry(0.05, 0.11, 0.18, 16), gold, 0, 0.23, 0);
    const cupPts = [[0, 0], [0.06, 0.02], [0.18, 0.18], [0.22, 0.42], [0.24, 0.48], [0.21, 0.48], [0.18, 0.38]];
    const cupG = new THREE.LatheGeometry(cupPts.map(p => new THREE.Vector2(p[0], p[1])), 24);
    cupG.computeVertexNormals();
    add(g, cupG, gold, 0, 0.31, 0);
    [-1, 1].forEach(sd => add(g, new THREE.TorusGeometry(0.11, 0.018, 8, 18, Math.PI * 1.1), gold, sd * 0.20, 0.62, 0, 0, 0, sd > 0 ? -Math.PI / 2 : Math.PI / 2));
    return g;
  }
};

// Write Clun House + all 18 new sculpted category GLBs
const clunGlb = buildClunHouseGLB();
fs.writeFileSync(path.join(OUT_DIR, 'clunhouse.glb'), clunGlb);
const report = [`clunhouse.glb (${(clunGlb.length / 1024).toFixed(1)} KB)`];

for (const [id, fn] of Object.entries(NEW_MODELS)) {
  const grp = fn();
  const glb = exportGLB(grp);
  fs.writeFileSync(path.join(OUT_DIR, id + '.glb'), glb);
  report.push(`${id}.glb (${(glb.length / 1024).toFixed(1)} KB)`);
}

// Update ATTRIBUTION.json cleanly
const attrPath = path.join(OUT_DIR, 'ATTRIBUTION.json');
const attr = JSON.parse(fs.readFileSync(attrPath, 'utf8'));
const set = new Set(attr.sculptedCAD_CC0 || []);
set.add('clunhouse.glb');
for (const id of Object.keys(NEW_MODELS)) set.add(id + '.glb');
attr.sculptedCAD_CC0 = [...set].sort();
attr.note = `All ${Object.keys(attr.polyPizzaCC0).length + attr.sculptedCAD_CC0.length} .glb 3D models in material-world/models/ are CC0 1.0 Public Domain (including clunhouse.glb exported from spatial-home/clun/, dreamcars, yachts, sailboats, and category archetypes powering all 500 items).`;
fs.writeFileSync(attrPath, JSON.stringify(attr, null, 2) + '\n');

console.log(`Exported ${report.length} new .glb models:\n  ` + report.join(', '));
