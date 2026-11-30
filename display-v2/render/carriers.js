/**
 * Minest Universal Display System V2 + Visual Engine v0.1
 * Physically-Based (PBR) 7-Carrier × 26-Material Non-Rectangular 3D Morphology & GPU Shader Engine (`render/carriers.js`)
 *
 * Every one of the 26 Materials drives BOTH its physical surface shader (`MeshPhysicalMaterial`)
 * AND its custom 3D non-rectangular `ExtrudeGeometry` silhouette + structural hardware:
 *  - `hetian-jade`     -> Oval Nephrite Jade Pendant + gold bail ring + swaying silk tassel
 *  - `bamboo-slip`     -> Split-Bamboo Culm + raised 3D bamboo joint ridges (`竹节`)
 *  - `crimson-lacquer` -> 8-Lobed Imperial Begonia Medallion (`海棠花窗雕漆`) with mirror clearcoat
 *  - `amber-fossil`    -> Asymmetric Cabochon Teardrop Golden Amber Gem
 *  - `hammered-copper` -> Heraldic Knight Shield with hand-forged dimples & verdigris rim
 *  - `saddle-leather`  -> Tapered Stitched Leather Badge + 3D brass eyelet grommet
 *  - `wax-seal`        -> 9-Lobe Melted Burgundy Sealing Wax + 3D raised intaglio stamp ring
 *  - `mother-of-pearl` -> Scallop Shell Fan with full rainbow nacre `iridescence: 1.0`
 *  - `terracotta-clay` -> Stepped-Corner Archaic Qin Terracotta Seal Brick
 *  - `liquid-mercury`  -> Morphing Liquid Chrome Blob with real-time GPU surface-tension ripple shader!
 *  - Plus custom live-edge oak, walnut hex-shield, ebony pointed Gui, crystal shard, quartz wand, emerald-cut, and silk swallowtail ribbon!
 */

import * as THREE from 'three';
import { resolveMaterialSpec } from '../core/item-generator.js?v=10p10';
import { getSilhouetteContourPoints } from '../core/material-silhouettes.js?v=10p10';
import { getItemTypographyTextures, getMaterialPBRSet } from './textures.js?v=10p10';

let sharedGeo = null;
let sharedMountMat = null;
const pooledMaterials = new Map();
const pooledSilhouetteGeos = new Map();

export const ribbonWindUniforms = {
  uTime: { value: 0 },
  uWindAmp: { value: 1.0 }
};

function markShared(resource) {
  resource.userData = resource.userData || {};
  resource.userData.shared = true;
  return resource;
}

function getPooledMaterial(key, factory) {
  if (!pooledMaterials.has(key)) {
    pooledMaterials.set(key, markShared(factory()));
  }
  return pooledMaterials.get(key);
}

/**
 * Builds a pooled, beveled 3D `ExtrudeGeometry` for ANY of the 26 non-rectangular silhouettes
 * with upright, un-mirrored `[0..1] × [0..1]` planar UVs on both front (`+Z`) and back (`-Z`) caps!
 *  - Material Group 0: Front & Back Caps (`faceMat`)
 *  - Material Group 1: Chamfered Bevels & Extruded Side Walls (`rimMat`)
 */
function getSilhouetteExtrudedGeometry(silhouette = 'live-edge', width = 0.88, height = 1.16, depth = 0.048, bevel = 0.015) {
  const key = `sil:${silhouette}:${width.toFixed(3)}:${height.toFixed(3)}:${depth.toFixed(3)}`;
  if (pooledSilhouetteGeos.has(key)) {
    return pooledSilhouetteGeos.get(key);
  }

  const pts = getSilhouetteContourPoints(silhouette, 56);
  const shape = new THREE.Shape();
  pts.forEach(([nx, ny], idx) => {
    const x = nx * width;
    const y = ny * height;
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 24
  });

  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  const spanW = width * 1.04;
  const spanH = height * 1.04;

  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const nz = norm.getZ(i);
    const u = nz < -0.4 ? 0.5 - px / spanW : 0.5 + px / spanW;
    const v = 0.5 + py / spanH;
    uv.setXY(i, Math.max(0.01, Math.min(0.99, u)), Math.max(0.01, Math.min(0.99, v)));
  }
  uv.needsUpdate = true;

  markShared(geo);
  pooledSilhouetteGeos.set(key, geo);
  return geo;
}

function createRibbonClothGeometry(width = 1.56, height = 0.50, segX = 64, segY = 14) {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5);
    const ny = y / (height * 0.5);
    const baseZ = Math.sin(nx * Math.PI * 0.92) * 0.085 + (1 - ny * ny) * 0.018;
    const baseY = y + Math.cos(nx * Math.PI * 0.85) * 0.024;
    pos.setY(i, baseY);
    pos.setZ(i, baseZ);
  }
  geo.computeVertexNormals();
  return markShared(geo);
}

function injectRibbonWindShader(material, phaseSeed = 0) {
  material.customProgramCacheKey = () => 'minest-ribbon-wind-v2';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = ribbonWindUniforms.uTime;
    shader.uniforms.uWindAmp = ribbonWindUniforms.uWindAmp;
    shader.uniforms.uSeed = { value: phaseSeed };

    shader.vertexShader = `
      uniform float uTime;
      uniform float uWindAmp;
      uniform float uSeed;
    ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `
      #include <beginnormal_vertex>
      float rNx = clamp(position.x / 0.78, -1.0, 1.0);
      float rWing = smoothstep(0.12, 0.98, abs(rNx));
      float rPhase1 = rNx * 4.8 - uTime * 3.1 + uSeed;
      float rPhase2 = rNx * 9.6 - uTime * 5.4 + position.y * 4.2 + uSeed * 1.7;
      float rAmp1 = (0.022 + 0.072 * rWing) * uWindAmp;
      float rAmp2 = (0.028 * rWing) * uWindAmp;
      float dZdx = (cos(rPhase1) * (4.8 / 0.78) * rAmp1) + (cos(rPhase2) * (9.6 / 0.78) * rAmp2);
      objectNormal = normalize(vec3(objectNormal.x - dZdx * 0.75, objectNormal.y, objectNormal.z));
      `
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float bNx = clamp(position.x / 0.78, -1.0, 1.0);
      float bWing = smoothstep(0.12, 0.98, abs(bNx));
      float bWave1 = sin(bNx * 4.8 - uTime * 3.1 + uSeed) * (0.022 + 0.072 * bWing);
      float bWave2 = sin(bNx * 9.6 - uTime * 5.4 + position.y * 4.2 + uSeed * 1.7) * (0.028 * bWing);
      float bLift  = cos(bNx * 3.6 - uTime * 2.5 + uSeed) * (0.024 * bWing);
      transformed.z += (bWave1 + bWave2) * uWindAmp;
      transformed.y += bLift * uWindAmp;
      `
    );
  };
  return material;
}

/**
 * Real-time GPU surface-tension ripple shader for `liquid-mercury`!
 * Gently morphs silhouette edges and perturbs normals so chrome highlights flow like living liquid metal.
 */
function injectMercuryRippleShader(material, phaseSeed = 0) {
  material.customProgramCacheKey = () => 'minest-liquid-mercury-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = ribbonWindUniforms.uTime;
    shader.uniforms.uWindAmp = ribbonWindUniforms.uWindAmp;
    shader.uniforms.uSeed = { value: phaseSeed };

    shader.vertexShader = `
      uniform float uTime;
      uniform float uWindAmp;
      uniform float uSeed;
    ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `
      #include <beginnormal_vertex>
      float mW1 = cos(position.x * 6.5 + uTime * 2.8 + uSeed) * 0.14 * uWindAmp;
      float mW2 = sin(position.y * 6.0 - uTime * 2.3 + uSeed) * 0.14 * uWindAmp;
      objectNormal = normalize(objectNormal + vec3(mW1, mW2, 0.0));
      `
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float mRad = length(position.xy);
      float mEdge = smoothstep(0.14, 0.52, mRad);
      float mPulse = sin(position.x * 5.8 + position.y * 4.6 - uTime * 3.0 + uSeed) * 0.024 * mEdge * uWindAmp;
      transformed.xy += normalize(position.xy + vec2(0.0001)) * mPulse;
      transformed.z += sin(mRad * 9.0 - uTime * 3.4 + uSeed) * 0.012 * uWindAmp;
      `
    );
  };
  return material;
}

function ensureSharedResources() {
  if (sharedGeo) return;

  const capBody = new THREE.CapsuleGeometry(0.22, 0.80, 14, 28);
  capBody.rotateZ(Math.PI / 2);
  capBody.scale(1, 1, 0.46);

  const spherePatch = new THREE.CylinderGeometry(0.418, 0.418, 0.34, 32, 1, true, -0.82, 1.64);

  sharedGeo = {
    framelessPlane: markShared(new THREE.PlaneGeometry(1.30, 0.46)),

    capsuleBody: markShared(capBody),
    capsuleTrimRing: markShared(new THREE.TorusGeometry(0.215, 0.014, 10, 28)),
    capsuleFace: markShared(new THREE.PlaneGeometry(1.04, 0.37)),

    plaqueStud: markShared(new THREE.SphereGeometry(0.022, 12, 10)),
    grommetRing: markShared(new THREE.TorusGeometry(0.042, 0.013, 12, 24)),
    waxStampRing: markShared(new THREE.TorusGeometry(0.32, 0.018, 12, 40)),
    bambooRidgeH: markShared(new THREE.CylinderGeometry(0.016, 0.016, 0.74, 10)),
    bambooRidgeV: markShared(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 10)),

    sphereGlass: markShared(new THREE.SphereGeometry(0.41, 36, 28)),
    sphereFaceted: markShared(new THREE.IcosahedronGeometry(0.415, 1)),
    sphereCoreDisc: markShared(new THREE.PlaneGeometry(0.64, 0.64)),
    sphereInnerRingA: markShared(new THREE.TorusGeometry(0.30, 0.008, 12, 44)),
    sphereInnerRingB: markShared(new THREE.TorusGeometry(0.24, 0.006, 10, 40)),
    sphereCollarTop: markShared(new THREE.TorusGeometry(0.23, 0.022, 12, 32)),
    sphereCollar: markShared(new THREE.CylinderGeometry(0.22, 0.29, 0.11, 28)),
    sphereOpaquePatch: markShared(spherePatch),

    ribbonCloth: createRibbonClothGeometry(1.56, 0.50, 64, 14),
    ribbonClasp: markShared(new THREE.TorusGeometry(0.055, 0.014, 12, 24)),
    ribbonCord: markShared(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 8)),
    ribbonTasselKnot: markShared(new THREE.SphereGeometry(0.026, 12, 10)),
    ribbonTasselSkirt: markShared(new THREE.ConeGeometry(0.038, 0.15, 14)),

    steleCrown: markShared(new THREE.BoxGeometry(0.72, 0.08, 0.19)),
    stelePlinthUpper: markShared(new THREE.BoxGeometry(0.76, 0.08, 0.22)),
    stelePlinthLower: markShared(new THREE.BoxGeometry(0.84, 0.09, 0.28)),

    ringCollar: markShared(new THREE.TorusGeometry(0.24, 0.032, 12, 28)),
    easelBase: markShared(new THREE.BoxGeometry(0.56, 0.035, 0.34)),
    easelLip: markShared(new THREE.BoxGeometry(0.56, 0.06, 0.035)),
    easelBack: markShared(new THREE.BoxGeometry(0.16, 0.42, 0.03)),
    holoCradleRing: markShared(new THREE.TorusGeometry(0.36, 0.018, 10, 32)),
    holoCradleArm: markShared(new THREE.BoxGeometry(0.06, 0.06, 0.34)),
    levitationPad: markShared(new THREE.CylinderGeometry(0.34, 0.26, 0.05, 24)),
    levitationGlow: markShared(new THREE.RingGeometry(0.22, 0.33, 28)),

    focusRing: markShared(new THREE.RingGeometry(0.52, 0.58, 36))
  };

  sharedMountMat = {
    brass: markShared(new THREE.MeshPhysicalMaterial({
      color: '#d4af37',
      roughness: 0.22,
      metalness: 0.92,
      clearcoat: 0.45,
      envMapIntensity: 1.9
    })),
    darkMetal: markShared(new THREE.MeshPhysicalMaterial({
      color: '#243044',
      roughness: 0.34,
      metalness: 0.78,
      clearcoat: 0.25,
      envMapIntensity: 1.4
    })),
    silkGoldTassel: markShared(new THREE.MeshPhysicalMaterial({
      color: '#eab308',
      roughness: 0.36,
      metalness: 0.35,
      sheen: 1.0,
      sheenRoughness: 0.25,
      sheenColor: new THREE.Color('#fef08a')
    })),
    silkJadeTassel: markShared(new THREE.MeshPhysicalMaterial({
      color: '#dc2626',
      roughness: 0.38,
      metalness: 0.15,
      sheen: 1.0,
      sheenRoughness: 0.25,
      sheenColor: new THREE.Color('#fca5a5')
    })),
    holoCyan: markShared(new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.75 })),
    focusGold: markShared(new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.85, side: THREE.DoubleSide }))
  };
}

function getShellMaterial(matSpec, slotIndex = 0) {
  const seedKey = matSpec.id === 'liquid-mercury' ? `:${slotIndex % 7}` : '';
  return getPooledMaterial(`pbr-shell:${matSpec.id}${seedKey}`, () => {
    if (matSpec.id === 'liquid-mercury') {
      const m = new THREE.MeshPhysicalMaterial({
        color: '#f1f5f9',
        roughness: 0.03,
        metalness: 0.99,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        iridescence: 0.25,
        envMapIntensity: 2.6
      });
      return injectMercuryRippleShader(m, (slotIndex % 7) * 0.9);
    }

    if (matSpec.id === 'mother-of-pearl') {
      const pbr = getMaterialPBRSet(matSpec.id, 'solid');
      return new THREE.MeshPhysicalMaterial({
        map: pbr.map,
        bumpMap: pbr.bumpMap,
        bumpScale: 0.008,
        roughness: 0.12,
        metalness: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        iridescence: 1.0,
        iridescenceIOR: 1.48,
        envMapIntensity: 2.1
      });
    }

    if (matSpec.family === 'glass') {
      return new THREE.MeshPhysicalMaterial({
        color: matSpec.base,
        transparent: true,
        opacity: matSpec.id === 'amber-fossil' ? 0.56 : 0.35,
        roughness: 0.05,
        metalness: 0.05,
        ior: matSpec.ior || 1.54,
        reflectivity: 0.98,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        iridescence: matSpec.id === 'amber-fossil' ? 0.12 : 0.38,
        iridescenceIOR: 1.34,
        specularIntensity: 1.0,
        envMapIntensity: 2.35,
        depthWrite: false
      });
    }

    if (matSpec.family === 'holo') {
      return new THREE.MeshPhysicalMaterial({
        color: matSpec.base,
        transparent: true,
        opacity: 0.64,
        roughness: 0.14,
        metalness: 0.25,
        clearcoat: 0.95,
        clearcoatRoughness: 0.08,
        iridescence: 0.92,
        iridescenceIOR: 1.44,
        emissive: new THREE.Color(matSpec.accent || '#38bdf8'),
        emissiveIntensity: 0.16,
        envMapIntensity: 2.0,
        depthWrite: false
      });
    }

    const pbr = getMaterialPBRSet(matSpec.id, 'solid');

    if (matSpec.family === 'metal') {
      return new THREE.MeshPhysicalMaterial({
        map: pbr.map,
        bumpMap: pbr.bumpMap,
        bumpScale: matSpec.id === 'hammered-copper' ? 0.028 : 0.015,
        roughnessMap: pbr.roughnessMap,
        roughness: matSpec.roughness,
        metalness: matSpec.id === 'obsidian-foil' ? 0.68 : 0.90,
        clearcoat: 0.36,
        clearcoatRoughness: 0.16,
        envMapIntensity: 2.05
      });
    }

    if (matSpec.id === 'porcelain' || matSpec.id === 'hetian-jade' || matSpec.id === 'crimson-lacquer') {
      return new THREE.MeshPhysicalMaterial({
        map: pbr.map,
        bumpMap: pbr.bumpMap,
        bumpScale: 0.008,
        roughness: matSpec.roughness,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: matSpec.id === 'hetian-jade' ? 0.09 : 0.03,
        sheen: matSpec.id === 'hetian-jade' ? 0.55 : 0.15,
        sheenColor: new THREE.Color(matSpec.id === 'hetian-jade' ? '#ecfdf5' : '#fef08a'),
        ior: 1.54,
        envMapIntensity: 1.85
      });
    }

    if (matSpec.family === 'wood') {
      return new THREE.MeshPhysicalMaterial({
        map: pbr.map,
        bumpMap: pbr.bumpMap,
        bumpScale: 0.024,
        roughnessMap: pbr.roughnessMap,
        roughness: matSpec.roughness,
        metalness: matSpec.metalness,
        clearcoat: matSpec.id === 'ebony' ? 0.72 : 0.38,
        clearcoatRoughness: matSpec.id === 'ebony' ? 0.14 : 0.28,
        sheen: 0.22,
        sheenColor: new THREE.Color(matSpec.gold || '#fde68a'),
        envMapIntensity: 1.35
      });
    }

    return new THREE.MeshPhysicalMaterial({
      map: pbr.map,
      bumpMap: pbr.bumpMap,
      bumpScale: matSpec.id === 'wax-seal' || matSpec.id === 'terracotta-clay' ? 0.036 : (matSpec.family === 'stone' ? 0.032 : 0.018),
      roughnessMap: pbr.roughnessMap,
      roughness: matSpec.roughness,
      metalness: matSpec.metalness,
      clearcoat: matSpec.id === 'wax-seal' ? 0.42 : 0,
      sheen: matSpec.id === 'saddle-leather' ? 0.5 : (matSpec.family === 'paper' ? 0.35 : 0.05),
      sheenRoughness: 0.65,
      envMapIntensity: 1.15
    });
  });
}

function getRimMaterial(matSpec, slotIndex = 0) {
  const seedKey = matSpec.id === 'liquid-mercury' ? `:${slotIndex % 7}` : '';
  return getPooledMaterial(`pbr-rim:${matSpec.id}${seedKey}`, () => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: matSpec.rim,
      roughness: matSpec.id === 'liquid-mercury' ? 0.03 : Math.max(0.14, matSpec.roughness * 0.65),
      metalness: matSpec.id === 'liquid-mercury'
        ? 0.99
        : (matSpec.family === 'metal' || matSpec.id === 'ebony' || matSpec.id === 'crimson-lacquer' || matSpec.family === 'glass' ? 0.88 : Math.max(0.28, matSpec.metalness)),
      clearcoat: matSpec.id === 'porcelain' || matSpec.id === 'hetian-jade' || matSpec.id === 'crimson-lacquer' || matSpec.family === 'glass' ? 0.95 : 0.38,
      iridescence: matSpec.id === 'mother-of-pearl' ? 1.0 : 0,
      emissive: matSpec.family === 'holo' ? new THREE.Color('#38bdf8') : new THREE.Color('#000000'),
      emissiveIntensity: matSpec.family === 'holo' ? 0.32 : 0,
      envMapIntensity: matSpec.id === 'liquid-mercury' ? 2.6 : 1.8
    });
    if (matSpec.id === 'liquid-mercury') {
      injectMercuryRippleShader(mat, (slotIndex % 7) * 0.9);
    }
    return mat;
  });
}

function getFaceMaterial(item, appearance, matSpec, slotIndex = 0) {
  const { map, bumpMap, roughnessMap } = getItemTypographyTextures(item, appearance);
  const titleText = item.title || item.text || '';
  const seedKey = matSpec.id === 'liquid-mercury' ? `:${slotIndex % 7}` : '';
  const key = `pbr-face:${appearance.type}|${item.id}|${matSpec.id}|${appearance.textEffect}|${titleText}|${item.subtitle || ''}${seedKey}`;

  return getPooledMaterial(key, () => {
    const isGold = appearance.textEffect === 'gold-inlay';
    const isNeon = appearance.textEffect === 'neon-ink';
    const isGlazed = ['porcelain', 'hetian-jade', 'crimson-lacquer', 'mother-of-pearl', 'liquid-mercury'].includes(matSpec.id);

    const mat = new THREE.MeshPhysicalMaterial({
      map,
      bumpMap: bumpMap || null,
      bumpScale: appearance.textEffect === 'engraved' ? -0.026 : 0.022,
      roughnessMap: roughnessMap || null,
      roughness: matSpec.id === 'liquid-mercury' ? 0.05 : (isGlazed ? 0.12 : matSpec.roughness * 0.88),
      metalness: matSpec.id === 'liquid-mercury' ? 0.95 : (isGold ? 0.54 : (matSpec.family === 'metal' ? 0.84 : matSpec.metalness * 0.65)),
      clearcoat: isGlazed || matSpec.family === 'glass' || matSpec.family === 'holo' ? 0.96 : (matSpec.family === 'wood' ? 0.36 : 0.16),
      clearcoatRoughness: 0.06,
      iridescence: matSpec.id === 'mother-of-pearl' ? 1.0 : (matSpec.family === 'holo' ? 0.78 : (matSpec.family === 'glass' ? 0.32 : 0)),
      iridescenceIOR: 1.46,
      transparent: matSpec.translucent && appearance.type !== 'crystal-sphere',
      opacity: matSpec.translucent && appearance.type !== 'crystal-sphere' ? (matSpec.id === 'amber-fossil' ? 0.92 : 0.88) : 1.0,
      emissive: isNeon ? new THREE.Color(matSpec.accent || '#38bdf8') : new THREE.Color('#000000'),
      emissiveIntensity: isNeon ? 0.28 : 0,
      envMapIntensity: matSpec.id === 'liquid-mercury' ? 2.5 : (matSpec.family === 'metal' || matSpec.family === 'glass' ? 1.95 : 1.35)
    });

    if (matSpec.id === 'liquid-mercury') {
      injectMercuryRippleShader(mat, (slotIndex % 7) * 0.9);
    }
    return mat;
  });
}

/**
 * Adds authentic physical 3D hardware attachments matched to the material's craft tradition!
 */
function attachMaterialSignatureHardware(group, matSpec, width, height) {
  if (matSpec.id === 'hetian-jade') {
    // Jade pendant top gold bail + swaying crimson silk tassel at bottom!
    const bail = new THREE.Mesh(sharedGeo.grommetRing, sharedMountMat.brass);
    bail.position.set(0, height * 0.50, 0);
    group.add(bail);

    const tasselPivot = new THREE.Group();
    tasselPivot.name = 'ribbon-tassel';
    tasselPivot.position.set(0, -height * 0.48, 0);
    const cord = new THREE.Mesh(sharedGeo.ribbonCord, sharedMountMat.brass);
    cord.position.y = -0.06;
    const knot = new THREE.Mesh(sharedGeo.ribbonTasselKnot, sharedMountMat.brass);
    knot.position.y = -0.12;
    const skirt = new THREE.Mesh(sharedGeo.ribbonTasselSkirt, sharedMountMat.silkJadeTassel);
    skirt.position.y = -0.20;
    tasselPivot.add(cord, knot, skirt);
    group.add(tasselPivot);
  } else if (matSpec.id === 'saddle-leather' || matSpec.id === 'paper-kraft') {
    // Brass hangtag eyelet grommet at top
    const eyelet = new THREE.Mesh(sharedGeo.grommetRing, sharedMountMat.brass);
    eyelet.position.set(0, height * 0.41, 0);
    group.add(eyelet);
  } else if (matSpec.id === 'bamboo-slip') {
    // Raised 3D bamboo culm joint ridges (`竹节`)
    const rimMat = getRimMaterial(matSpec);
    if (width > height) {
      for (const bx of [-width * 0.27, width * 0.27]) {
        const ridge = new THREE.Mesh(sharedGeo.bambooRidgeV, rimMat);
        ridge.position.set(bx, 0, 0.032);
        group.add(ridge);
      }
    } else {
      for (const by of [-height * 0.25, height * 0.25]) {
        const ridge = new THREE.Mesh(sharedGeo.bambooRidgeH, rimMat);
        ridge.rotation.z = Math.PI / 2;
        ridge.position.set(0, by, 0.032);
        group.add(ridge);
      }
    }
  } else if (matSpec.id === 'wax-seal') {
    // Raised 3D sealing-wax intaglio ring
    const waxRing = new THREE.Mesh(sharedGeo.waxStampRing, getRimMaterial(matSpec));
    waxRing.scale.set(width * 0.92, height * 0.92, 1);
    waxRing.position.z = 0.032;
    group.add(waxRing);
  }
}

export function buildItemCarrierGroup(slot, displayId, options = {}) {
  ensureSharedResources();

  const slotIdx = slot.slotIndex || 0;
  const matSpec = resolveMaterialSpec(slot.appearance.material);

  const root = new THREE.Group();
  root.name = `item-${slot.itemId}`;
  root.userData = {
    v2Kind: 'item',
    itemId: slot.itemId,
    displayId,
    slotIndex: slotIdx,
    carrierType: slot.appearance.type,
    materialId: matSpec.id,
    materialFamily: matSpec.family,
    silhouette: matSpec.silhouette,
    localMotion: slot.appearance.localMotion || 'none'
  };

  const carrierGroup = new THREE.Group();
  carrierGroup.name = 'carrier-body';
  root.add(carrierGroup);

  const type = slot.appearance.type;

  switch (type) {
    case 'frameless':
      populateFrameless(carrierGroup, slot.item, slot.appearance, matSpec);
      break;
    case 'capsule':
      populateCapsule(carrierGroup, slot.item, slot.appearance, matSpec, slotIdx);
      break;
    case 'wood-plaque':
      populatePlaque(carrierGroup, slot.item, slot.appearance, matSpec, slotIdx);
      break;
    case 'crystal-sphere':
      populateSphere(carrierGroup, slot.item, slot.appearance, matSpec, slotIdx);
      break;
    case 'ribbon':
      populateRibbon(carrierGroup, slot.item, slot.appearance, matSpec, slotIdx);
      break;
    case 'stele':
      populateStele(carrierGroup, slot.item, slot.appearance, matSpec, slotIdx);
      break;
    default:
      populateCard(carrierGroup, slot.item, slot.appearance, matSpec, slotIdx);
      break;
  }

  if (options.showAdapters !== false && slot.adapter && slot.adapter.mountType !== 'direct') {
    const mount = buildAdapterMountMesh(slot);
    if (mount) {
      mount.name = 'adapter-mount';
      root.add(mount);
    }
  }

  const halo = new THREE.Mesh(sharedGeo.focusRing, sharedMountMat.focusGold);
  halo.name = 'selection-halo';
  halo.visible = false;
  if (type === 'crystal-sphere' || type === 'stele') {
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = type === 'stele' ? -0.62 : -0.43;
  } else {
    halo.position.z = -0.10;
    halo.scale.set(['wood-plaque', 'ribbon', 'capsule', 'frameless'].includes(type) ? 1.35 : 0.96, 0.80, 1);
  }
  root.add(halo);

  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.itemId = slot.itemId;
      obj.userData.displayId = displayId;
    }
  });

  return root;
}

function populateFrameless(group, item, appearance, matSpec) {
  const { map } = getItemTypographyTextures(item, appearance);
  const title = item.title || item.text || '';
  const frontKey = `frameless-f:${item.id}|${matSpec.id}|${appearance.textEffect}|${title}`;
  const sideKey = `frameless-s:${item.id}|${matSpec.id}|${appearance.textEffect}|${title}`;

  const frontMat = getPooledMaterial(frontKey, () => new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    alphaTest: 0.06,
    side: THREE.DoubleSide
  }));

  const sideMat = getPooledMaterial(sideKey, () => new THREE.MeshBasicMaterial({
    map,
    color: new THREE.Color(matSpec.rim || '#38bdf8').multiplyScalar(0.65),
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide
  }));

  for (let s = -2; s <= 2; s++) {
    const slice = new THREE.Mesh(sharedGeo.framelessPlane, sideMat);
    slice.position.z = s * 0.009;
    group.add(slice);
  }
  const front = new THREE.Mesh(sharedGeo.framelessPlane, frontMat);
  front.position.z = 0.025;
  const back = new THREE.Mesh(sharedGeo.framelessPlane, frontMat);
  back.position.z = -0.025;
  back.rotation.y = Math.PI;
  group.add(front, back);
}

function populateCapsule(group, item, appearance, matSpec, slotIdx = 0) {
  const shellMat = getShellMaterial(matSpec, slotIdx);
  const rimMat = getRimMaterial(matSpec, slotIdx);
  const faceMat = getFaceMaterial(item, appearance, matSpec, slotIdx);

  const pill = new THREE.Mesh(sharedGeo.capsuleBody, shellMat);
  group.add(pill);

  const ringL = new THREE.Mesh(sharedGeo.capsuleTrimRing, rimMat);
  ringL.rotation.y = Math.PI / 2;
  ringL.scale.set(0.46, 1, 1);
  ringL.position.x = -0.40;

  const ringR = ringL.clone();
  ringR.position.x = 0.40;
  group.add(ringL, ringR);

  const front = new THREE.Mesh(sharedGeo.capsuleFace, faceMat);
  front.position.z = 0.106;
  const back = new THREE.Mesh(sharedGeo.capsuleFace, faceMat);
  back.position.z = -0.106;
  back.rotation.y = Math.PI;
  group.add(front, back);
}

/**
 * 3. Custom-Silhouetted Horizontal Plaque (`wood-plaque`) — morphs into Begonia, Live-Edge Bark, Bamboo Slip, Baroque Cartouche, Heraldic Crest, etc.!
 */
function populatePlaque(group, item, appearance, matSpec, slotIdx = 0) {
  const rimMat = getRimMaterial(matSpec, slotIdx);
  const faceMat = getFaceMaterial(item, appearance, matSpec, slotIdx);
  const sil = matSpec.silhouette || 'live-edge';

  const geo = getSilhouetteExtrudedGeometry(sil, 1.44, 0.56, 0.072, 0.018);
  const plaqueMesh = new THREE.Mesh(geo, [faceMat, rimMat]);
  group.add(plaqueMesh);

  if (['live-edge', 'baroque-plaque', 'cyber-octagon', 'scroll-waist'].includes(sil)) {
    for (const [sx, sy] of [[-0.54, 0.16], [0.54, 0.16], [-0.54, -0.16], [0.54, -0.16]]) {
      const stud = new THREE.Mesh(sharedGeo.plaqueStud, sharedMountMat.brass);
      stud.position.set(sx, sy, 0.045);
      stud.scale.set(1, 1, 0.55);
      group.add(stud);
    }
  }

  attachMaterialSignatureHardware(group, matSpec, 1.44, 0.56);
}

/**
 * 4. Sphere / Faceted Crystal / Liquid Mercury Orb (`crystal-sphere`)
 */
function populateSphere(group, item, appearance, matSpec, slotIdx = 0) {
  const rimMat = getRimMaterial(matSpec, slotIdx);
  const useFaceted = ['obsidian-foil', 'emerald-ice', 'smoked-quartz'].includes(matSpec.id);
  const outerGeo = useFaceted ? sharedGeo.sphereFaceted : sharedGeo.sphereGlass;

  if (matSpec.translucent) {
    const { map } = getItemTypographyTextures(item, appearance);
    const coreKey = `sphere-core:${item.id}|${matSpec.id}|${appearance.textEffect}|${item.title || item.text}`;
    const coreMat = getPooledMaterial(coreKey, () => new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    }));
    const core = new THREE.Mesh(sharedGeo.sphereCoreDisc, coreMat);
    core.name = 'sphere-core-disc';
    core.position.y = 0.03;
    core.renderOrder = 1;
    group.add(core);

    const glowHex = matSpec.glow || matSpec.accent || '#7dd3fc';
    const innerRingMat = getPooledMaterial(`sphere-ring:${matSpec.id}`, () => new THREE.MeshBasicMaterial({
      color: glowHex,
      transparent: true,
      opacity: 0.58
    }));

    const ringA = new THREE.Mesh(sharedGeo.sphereInnerRingA, innerRingMat);
    ringA.name = 'gyro-ring-a';
    ringA.position.y = 0.03;
    ringA.rotation.set(Math.PI * 0.34, 0.2, 0);

    const ringB = new THREE.Mesh(sharedGeo.sphereInnerRingB, innerRingMat);
    ringB.name = 'gyro-ring-b';
    ringB.position.y = 0.03;
    ringB.rotation.set(-Math.PI * 0.28, 0, Math.PI * 0.22);
    group.add(ringA, ringB);

    const globe = new THREE.Mesh(outerGeo, getShellMaterial(matSpec, slotIdx));
    globe.position.y = 0.03;
    globe.renderOrder = 2;
    group.add(globe);
  } else {
    const solidGlobe = new THREE.Mesh(outerGeo, getShellMaterial(matSpec, slotIdx));
    solidGlobe.position.y = 0.03;
    group.add(solidGlobe);

    const patchMat = getFaceMaterial(item, appearance, matSpec, slotIdx);
    const frontPatch = new THREE.Mesh(sharedGeo.sphereOpaquePatch, patchMat);
    frontPatch.position.y = 0.03;
    const backPatch = new THREE.Mesh(sharedGeo.sphereOpaquePatch, patchMat);
    backPatch.position.y = 0.03;
    backPatch.rotation.y = Math.PI;
    group.add(frontPatch, backPatch);
  }

  const collarTop = new THREE.Mesh(sharedGeo.sphereCollarTop, sharedMountMat.brass);
  collarTop.rotation.x = Math.PI / 2;
  collarTop.position.y = -0.325;
  const collar = new THREE.Mesh(sharedGeo.sphereCollar, rimMat);
  collar.position.y = -0.385;
  group.add(collarTop, collar);
}

/**
 * 5. Non-Rectangular Material-Silhouetted Medallion / Token / Pendant (`material-card`)
 *    Automatically adopts the exact physical silhouette of whichever of the 26 materials is selected!
 */
function populateCard(group, item, appearance, matSpec, slotIdx = 0) {
  const rimMat = getRimMaterial(matSpec, slotIdx);
  const faceMat = getFaceMaterial(item, appearance, matSpec, slotIdx);
  const sil = matSpec.silhouette || 'deckle-arch';

  // Round/medallion silhouettes use balanced proportions; elongated crystals/tags use portrait proportions!
  const isRoundMedallion = ['melted-wax', 'cloud-begonia', 'scallop-fan', 'mercury-blob'].includes(sil);
  const w = isRoundMedallion ? 0.98 : 0.90;
  const h = isRoundMedallion ? 0.98 : 1.16;
  const depth = ['melted-wax', 'hetian-jade', 'amber-fossil', 'mercury-blob'].includes(sil) ? 0.058 : 0.038;
  const bevel = ['jade-pendant', 'amber-drop', 'lotus-petal', 'mercury-blob'].includes(sil) ? 0.024 : 0.013;

  const geo = getSilhouetteExtrudedGeometry(sil, w, h, depth, bevel);
  const shapedBody = new THREE.Mesh(geo, [faceMat, rimMat]);
  group.add(shapedBody);

  attachMaterialSignatureHardware(group, matSpec, w, h);
}

/**
 * 6. Silk Swallowtail Ribbon Banner + GPU Real-Time Wind Waves + Swaying Silk Tassel
 */
function populateRibbon(group, item, appearance, matSpec, slotIndex = 0) {
  const { map, bumpMap, roughnessMap } = getItemTypographyTextures(item, appearance);
  const titleText = item.title || item.text || '';
  const phaseSeed = (slotIndex % 11) * 0.65;
  const key = `silk-ribbon:${item.id}|${matSpec.id}|${appearance.textEffect}|${titleText}|${item.subtitle || ''}|${slotIndex % 11}`;

  const silkRibbonMat = getPooledMaterial(key, () => {
    const isMetal = matSpec.family === 'metal';
    const isGlass = matSpec.family === 'glass' || matSpec.family === 'holo';
    const sheenHex = matSpec.gold || matSpec.accent || '#fef08a';

    const mat = new THREE.MeshPhysicalMaterial({
      map,
      bumpMap,
      bumpScale: 0.018,
      roughnessMap,
      roughness: matSpec.id === 'liquid-mercury' ? 0.05 : (isMetal ? 0.24 : (isGlass ? 0.12 : 0.40)),
      metalness: matSpec.id === 'liquid-mercury' ? 0.96 : (isMetal ? 0.85 : (appearance.textEffect === 'gold-inlay' ? 0.32 : 0.06)),
      sheen: isMetal ? 0.25 : 1.0,
      sheenRoughness: 0.24,
      sheenColor: new THREE.Color(sheenHex),
      clearcoat: isGlass || matSpec.id === 'crimson-lacquer' ? 0.92 : 0.24,
      clearcoatRoughness: 0.12,
      iridescence: matSpec.id === 'mother-of-pearl' ? 1.0 : (matSpec.family === 'holo' ? 0.85 : (isGlass ? 0.35 : 0.12)),
      alphaTest: 0.32,
      transparent: isGlass && matSpec.translucent,
      opacity: isGlass && matSpec.translucent ? 0.88 : 1.0,
      side: THREE.DoubleSide,
      emissive: appearance.textEffect === 'neon-ink' ? new THREE.Color(matSpec.accent || '#38bdf8') : new THREE.Color('#000000'),
      emissiveIntensity: appearance.textEffect === 'neon-ink' ? 0.26 : 0,
      envMapIntensity: isMetal || isGlass ? 1.95 : 1.38
    });

    return injectRibbonWindShader(mat, phaseSeed);
  });

  const bannerMesh = new THREE.Mesh(sharedGeo.ribbonCloth, silkRibbonMat);
  bannerMesh.name = 'ribbon-cloth';
  group.add(bannerMesh);

  const clasp = new THREE.Mesh(sharedGeo.ribbonClasp, sharedMountMat.brass);
  clasp.position.set(0, 0.28, 0.02);
  group.add(clasp);

  const tasselPivot = new THREE.Group();
  tasselPivot.name = 'ribbon-tassel';
  tasselPivot.position.set(0, -0.22, 0.02);

  const cord = new THREE.Mesh(sharedGeo.ribbonCord, sharedMountMat.brass);
  cord.position.y = -0.07;
  const knot = new THREE.Mesh(sharedGeo.ribbonTasselKnot, sharedMountMat.brass);
  knot.position.y = -0.14;
  const skirt = new THREE.Mesh(sharedGeo.ribbonTasselSkirt, sharedMountMat.silkGoldTassel);
  skirt.position.y = -0.23;

  tasselPivot.add(cord, knot, skirt);
  group.add(tasselPivot);
}

/**
 * 7. Custom-Silhouetted Monumental Stele (`stele`) on dual-tier architectural plinth
 */
function populateStele(group, item, appearance, matSpec, slotIdx = 0) {
  const rimMat = getRimMaterial(matSpec, slotIdx);
  const faceMat = getFaceMaterial(item, appearance, matSpec, slotIdx);
  const sil = matSpec.silhouette || 'arch-stele';

  const geo = getSilhouetteExtrudedGeometry(sil, 0.74, 1.04, 0.13, 0.018);
  const steleBody = new THREE.Mesh(geo, [faceMat, rimMat]);
  steleBody.position.y = 0.05;

  const plinthUpper = new THREE.Mesh(sharedGeo.stelePlinthUpper, rimMat);
  plinthUpper.position.y = -0.50;
  const plinthLower = new THREE.Mesh(sharedGeo.stelePlinthLower, rimMat);
  plinthLower.position.y = -0.58;

  group.add(steleBody, plinthUpper, plinthLower);
}

function buildAdapterMountMesh(slot) {
  const mountType = slot.adapter?.mountType;
  const halfH = slot.spec.bounds[1] * 0.5;
  const g = new THREE.Group();

  if (mountType === 'ring-collar') {
    const ring = new THREE.Mesh(sharedGeo.ringCollar, sharedMountMat.brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -halfH + 0.02;
    g.add(ring);
    return g;
  }

  if (mountType === 'easel-stand') {
    const base = new THREE.Mesh(sharedGeo.easelBase, sharedMountMat.darkMetal);
    base.position.set(0, -halfH - 0.02, 0.02);
    const lip = new THREE.Mesh(sharedGeo.easelLip, sharedMountMat.brass);
    lip.position.set(0, -halfH + 0.01, 0.16);
    const strut = new THREE.Mesh(sharedGeo.easelBack, sharedMountMat.darkMetal);
    strut.position.set(0, -halfH + 0.18, -0.10);
    strut.rotation.x = 0.26;
    g.add(base, lip, strut);
    return g;
  }

  if (mountType === 'holo-cradle') {
    const ring = new THREE.Mesh(sharedGeo.holoCradleRing, sharedMountMat.holoCyan);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.18;
    const arm = new THREE.Mesh(sharedGeo.holoCradleArm, sharedMountMat.darkMetal);
    arm.position.set(0, -0.18, -0.32);
    g.add(ring, arm);
    return g;
  }

  if (mountType === 'levitation-pad') {
    const pad = new THREE.Mesh(sharedGeo.levitationPad, sharedMountMat.darkMetal);
    pad.position.y = -halfH - 0.08;
    const glow = new THREE.Mesh(sharedGeo.levitationGlow, sharedMountMat.holoCyan);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -halfH - 0.052;
    g.add(pad, glow);
    return g;
  }

  return null;
}

export function stepGlobalMaterialDynamics(clockSeconds = 0, reducedMotion = false) {
  ribbonWindUniforms.uTime.value = reducedMotion ? 0 : clockSeconds;
  ribbonWindUniforms.uWindAmp.value = reducedMotion ? 0.25 : 1.0;
}

export function stepCarrierItemDynamics(itemGroup, clockSeconds = 0, seedIdx = 0, reducedMotion = false) {
  if (!itemGroup) return;
  const body = itemGroup.getObjectByName('carrier-body');
  if (!body) return;

  if (reducedMotion) {
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    return;
  }

  const cType = itemGroup.userData?.carrierType;
  const matId = itemGroup.userData?.materialId;
  const localMotion = itemGroup.userData?.localMotion || 'none';
  const phase = clockSeconds * 1.8 + seedIdx * 0.73;

  // Swaying tassels on Silk Ribbon AND Hetian Jade Pendant!
  if (cType === 'ribbon' || matId === 'hetian-jade') {
    const tassel = body.getObjectByName('ribbon-tassel');
    if (tassel) {
      tassel.rotation.z = Math.sin(clockSeconds * 2.9 + seedIdx) * 0.18;
      tassel.rotation.x = Math.cos(clockSeconds * 2.2 + seedIdx * 0.6) * 0.10;
    }
    if (cType === 'ribbon') {
      body.rotation.z = Math.sin(clockSeconds * 1.4 + seedIdx) * 0.025;
    }
  }

  if (cType === 'crystal-sphere') {
    const rA = body.getObjectByName('gyro-ring-a');
    const rB = body.getObjectByName('gyro-ring-b');
    if (rA) rA.rotation.z = clockSeconds * 0.85 + seedIdx;
    if (rB) rB.rotation.y = -clockSeconds * 0.65 + seedIdx;
  }

  if (localMotion === 'gentle-float' || matId === 'liquid-mercury') {
    body.position.y = Math.sin(phase) * 0.045;
  } else if (localMotion === 'slow-spin') {
    body.rotation.y = clockSeconds * 0.48 + seedIdx * 0.3;
  } else if (localMotion === 'subtle-tilt') {
    body.rotation.z = Math.sin(phase * 0.8) * 0.045;
    body.rotation.x = Math.cos(phase * 0.6) * 0.03;
  }
}

export function applyPoseToItemGroup(itemGroup, pose, isSelected = false, clockSeconds = 0, reducedMotion = false) {
  itemGroup.position.set(pose.position[0], pose.position[1], pose.position[2]);
  itemGroup.rotation.set(pose.rotation[0], pose.rotation[1], pose.rotation[2]);
  itemGroup.scale.setScalar(pose.scale);

  stepCarrierItemDynamics(itemGroup, clockSeconds, itemGroup.userData?.slotIndex || 0, reducedMotion);

  const halo = itemGroup.getObjectByName('selection-halo');
  if (halo) {
    const activeLevel = Math.max(isSelected ? 0.9 : 0, pose.hoverBlend, pose.focusBlend);
    halo.visible = activeLevel > 0.05;
  }
}
