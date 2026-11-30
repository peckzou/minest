/**
 * Minest Universal Display System V2 — 3D Display Structure Renderer
 *
 * Implements the 3 MVP Display Structures:
 *  1. `holo-wall`        — Curved/modular Holographic Matrix Wall with glowing slot anchors & scanline frame
 *  2. `modular-shelf`    — Architectural Multi-Tier Museum Shelf with warm under-lit planks & upright stanchions
 *  3. `orbital-carousel` — Multi-Ring Planetary / Orbital Carousel with kinetic rings & central energy spire
 */

import * as THREE from 'three';
import { sampleConveyorStadiumPose } from '../core/adapters.js?v=10p10';

const headerSignCache = new Map();

export function buildDisplayStructureGroup(display, composed) {
  const group = new THREE.Group();
  group.name = `display-${display.id}`;
  group.userData = {
    v2Kind: 'display',
    displayId: display.id,
    displayType: composed.displayType
  };

  const frameGroup = new THREE.Group();
  frameGroup.name = 'structure-frame';
  group.add(frameGroup);

  const slotsAnchorGroup = new THREE.Group();
  slotsAnchorGroup.name = 'slot-markers';
  group.add(slotsAnchorGroup);

  const itemsContainer = new THREE.Group();
  itemsContainer.name = 'items-container';
  group.add(itemsContainer);

  if (composed.displayType === 'holo-wall') {
    populateHoloWallStructure(frameGroup, slotsAnchorGroup, display, composed);
  } else if (composed.displayType === 'orbital-carousel') {
    populateOrbitalCarouselStructure(frameGroup, slotsAnchorGroup, display, composed);
  } else if (composed.displayType === 'conveyor-belt') {
    populateConveyorBeltStructure(frameGroup, slotsAnchorGroup, display, composed);
  } else {
    populateModularShelfStructure(frameGroup, slotsAnchorGroup, display, composed);
  }

  // Selection footprint outline on floor (shown when moving display in Gallery)
  const [bw, , bd] = composed.structureBounds;
  const footprintGeo = new THREE.RingGeometry(Math.max(bw, bd) * 0.48, Math.max(bw, bd) * 0.51, 56);
  const footprintMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide
  });
  const footprint = new THREE.Mesh(footprintGeo, footprintMat);
  footprint.name = 'display-footprint-ring';
  footprint.rotation.x = -Math.PI / 2;
  footprint.position.y = 0.02;
  group.add(footprint);

  // Tag frame meshes with displayId so clicking a display frame selects/drags the Display Structure
  frameGroup.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.v2Kind = 'display-frame';
      obj.userData.displayId = display.id;
    }
  });

  group.position.set(
    Number(display.transform?.x) || 0,
    Number(display.transform?.y) || 0,
    Number(display.transform?.z) || 0
  );
  group.rotation.y = Number(display.transform?.rotY) || 0;

  return group;
}

function populateHoloWallStructure(frameGroup, slotsGroup, display, composed) {
  const { wallWidth, wallHeight, curveDepth } = composed.metrics;

  const baseMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.35, metalness: 0.72 });
  const emitterMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.78 });
  const screenMat = new THREE.MeshPhysicalMaterial({
    color: '#0c243c',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.38,
    roughness: 0.12,
    metalness: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  // Base emitter plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(wallWidth + 0.35, 0.26, 0.95), baseMat);
  plinth.position.set(0, 0.13, -curveDepth * 0.25);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  frameGroup.add(plinth);

  const emitterStrip = new THREE.Mesh(new THREE.BoxGeometry(wallWidth, 0.035, 0.08), emitterMat);
  emitterStrip.position.set(0, 0.27, 0.05);
  frameGroup.add(emitterStrip);

  // Side vertical pylons
  const pylonGeo = new THREE.BoxGeometry(0.14, wallHeight + 0.15, 0.24);
  for (const dir of [-1, 1]) {
    const pylon = new THREE.Mesh(pylonGeo, baseMat);
    pylon.position.set(dir * (wallWidth * 0.5 + 0.08), (wallHeight + 0.15) * 0.5, -curveDepth * 0.4);
    pylon.castShadow = true;
    frameGroup.add(pylon);
  }

  // Translucent curved/flat holo screen
  const segs = 28;
  const planeGeo = new THREE.PlaneGeometry(wallWidth, wallHeight - 0.35, segs, 6);
  if (curveDepth > 0.01) {
    const pos = planeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const nx = pos.getX(i) / (wallWidth * 0.5);
      const z = curveDepth * (1 - nx * nx * 0.85) - curveDepth * 0.5;
      pos.setZ(i, z);
    }
    planeGeo.computeVertexNormals();
  }
  const screen = new THREE.Mesh(planeGeo, screenMat);
  screen.position.set(0, wallHeight * 0.5 + 0.18, -0.04);
  frameGroup.add(screen);

  // Top header sign
  const sign = createHeaderSignMesh(display.title || 'Holo Wall', '#0f172a', '#38bdf8');
  sign.position.set(0, wallHeight + 0.28, 0.06);
  frameGroup.add(sign);

  // Slot drop targets / glowing holo sockets
  const socketGeo = new THREE.RingGeometry(0.16, 0.20, 32);
  composed.slots.forEach((slot) => {
    const socketMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide
    });
    const socket = new THREE.Mesh(socketGeo, socketMat);
    socket.position.set(slot.basePosition[0], slot.basePosition[1], slot.basePosition[2] - 0.12);
    socket.rotation.y = slot.baseRotation[1];
    socket.userData = { v2Kind: 'slot-target', displayId: display.id, slotIndex: slot.slotIndex, itemId: slot.itemId };
    slotsGroup.add(socket);
  });
}

function populateModularShelfStructure(frameGroup, slotsGroup, display, composed) {
  const { rows, tierHeight, shelfWidth, shelfDepth, plinthHeight, totalHeight } = composed.metrics;
  const isDark = display.theme === 'slate-gallery';

  const woodMat = new THREE.MeshStandardMaterial({
    color: isDark ? '#2d3340' : '#a47449',
    roughness: 0.48,
    metalness: 0.10
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: isDark ? '#94a3b8' : '#29303d',
    roughness: 0.34,
    metalness: 0.76
  });
  const backMat = new THREE.MeshStandardMaterial({
    color: isDark ? '#181c24' : '#f5efe6',
    roughness: 0.72,
    metalness: 0.04
  });
  const ledMat = new THREE.MeshBasicMaterial({ color: '#fef3c7' });

  // Solid architectural base plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(shelfWidth, plinthHeight, shelfDepth), metalMat);
  plinth.position.set(0, plinthHeight * 0.5, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  frameGroup.add(plinth);

  // Back gallery panel
  const backH = totalHeight - plinthHeight - 0.15;
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(shelfWidth - 0.16, backH, 0.06), backMat);
  backPanel.position.set(0, plinthHeight + backH * 0.5, -shelfDepth * 0.44);
  backPanel.receiveShadow = true;
  frameGroup.add(backPanel);

  // 4 corner anodized stanchions
  const postGeo = new THREE.BoxGeometry(0.08, totalHeight, 0.08);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, metalMat);
      post.position.set(sx * (shelfWidth * 0.5 - 0.04), totalHeight * 0.5, sz * (shelfDepth * 0.46));
      post.castShadow = true;
      frameGroup.add(post);
    }
  }

  // Horizontal shelf planks + warm museum LED strip under each plank
  const plankGeo = new THREE.BoxGeometry(shelfWidth - 0.04, 0.06, shelfDepth - 0.06);
  const ledGeo = new THREE.BoxGeometry(shelfWidth - 0.24, 0.015, 0.04);
  for (let r = 0; r <= rows; r++) {
    const y = plinthHeight + r * tierHeight + 0.03;
    const plank = new THREE.Mesh(plankGeo, woodMat);
    plank.position.set(0, y, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    frameGroup.add(plank);

    if (r > 0) {
      const led = new THREE.Mesh(ledGeo, ledMat);
      led.position.set(0, y - 0.038, 0.12);
      frameGroup.add(led);
    }
  }

  // Top fascia sign
  const sign = createHeaderSignMesh(display.title || 'Modular Shelf', '#231c14', '#f5d076');
  sign.position.set(0, totalHeight + 0.18, shelfDepth * 0.42);
  frameGroup.add(sign);

  // Subtle slot mats on shelves for drag-and-drop visual targeting
  const matGeo = new THREE.CircleGeometry(0.22, 28);
  composed.slots.forEach((slot) => {
    const padMat = new THREE.MeshBasicMaterial({
      color: '#d97706',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide
    });
    const pad = new THREE.Mesh(matGeo, padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(slot.basePosition[0], (slot.plankY || 0.5) + 0.008, slot.basePosition[2]);
    pad.userData = { v2Kind: 'slot-target', displayId: display.id, slotIndex: slot.slotIndex, itemId: slot.itemId };
    slotsGroup.add(pad);
  });
}

function populateOrbitalCarouselStructure(frameGroup, slotsGroup, display, composed) {
  const { outerRadius, topY, rings } = composed.metrics;

  const brassMat = new THREE.MeshStandardMaterial({ color: '#c8a248', roughness: 0.26, metalness: 0.84 });
  const darkBaseMat = new THREE.MeshStandardMaterial({ color: '#1b2232', roughness: 0.36, metalness: 0.65 });
  const coreGlowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.65 });

  // Stepped circular museum pedestal
  const baseOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.34, 0.22, 48), darkBaseMat);
  baseOuter.position.y = 0.11;
  baseOuter.receiveShadow = true;
  baseOuter.castShadow = true;
  frameGroup.add(baseOuter);

  const baseTrim = new THREE.Mesh(new THREE.TorusGeometry(1.20, 0.025, 14, 56), brassMat);
  baseTrim.rotation.x = Math.PI / 2;
  baseTrim.position.y = 0.22;
  frameGroup.add(baseTrim);

  // Central kinetic spire column
  const spireH = Math.max(2.2, topY - 0.35);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, spireH, 28), darkBaseMat);
  spire.position.y = spireH * 0.5 + 0.15;
  spire.castShadow = true;
  frameGroup.add(spire);

  const energyColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, spireH * 0.92, 20), coreGlowMat);
  energyColumn.position.y = spireH * 0.5 + 0.2;
  frameGroup.add(energyColumn);

  // Top finial crown + floating title sign
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), brassMat);
  finial.position.y = spireH + 0.34;
  frameGroup.add(finial);

  const sign = createHeaderSignMesh(display.title || 'Orbital Carousel', '#131b2e', '#7dd3fc');
  sign.position.set(0, spireH + 0.78, 0);
  frameGroup.add(sign);

  // Concentric orbital tracks (stored by ringIndex so updateDisplayStructureMotion rotates them smoothly!)
  const ringGroups = [];
  for (const r of rings) {
    const rg = new THREE.Group();
    rg.name = `orbit-ring-${r.ringIndex}`;
    rg.position.y = r.ringY - 0.38;
    rg.userData = { ringIndex: r.ringIndex, direction: r.direction };

    const track = new THREE.Mesh(new THREE.TorusGeometry(r.radius, 0.024, 14, 72), brassMat);
    track.rotation.x = Math.PI / 2;
    rg.add(track);

    const glowTrack = new THREE.Mesh(
      new THREE.TorusGeometry(r.radius, 0.010, 8, 72),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.55 })
    );
    glowTrack.rotation.x = Math.PI / 2;
    glowTrack.position.y = 0.022;
    rg.add(glowTrack);

    // 4 subtle radial spokes connecting spire to orbital ring
    const spokeGeo = new THREE.CylinderGeometry(0.014, 0.014, r.radius, 8);
    spokeGeo.rotateZ(Math.PI / 2);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, brassMat);
      spoke.position.set(Math.sin(a) * r.radius * 0.5, 0, Math.cos(a) * r.radius * 0.5);
      spoke.rotation.y = a - Math.PI / 2;
      rg.add(spoke);
    }

    frameGroup.add(rg);
    ringGroups.push(rg);
  }

  frameGroup.userData.ringGroups = ringGroups;
  frameGroup.userData.outerRadius = outerRadius;
  void slotsGroup;
}

function populateConveyorBeltStructure(frameGroup, slotsGroup, display, composed) {
  const { straightLen = 4.4, turnRadius = 1.45, beltTopY = 0.94 } = composed.metrics;
  const halfL = straightLen * 0.5;

  const darkMetal = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.34, metalness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.25, metalness: 0.88 });
  const slatMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.65 });

  // Support stanchion legs
  for (const lx of [-halfL, 0, halfL]) {
    for (const lz of [-turnRadius * 0.75, turnRadius * 0.75]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, beltTopY - 0.14, 14), darkMetal);
      leg.position.set(lx, (beltTopY - 0.14) * 0.5, lz);
      frameGroup.add(leg);
    }
  }

  // Left & Right spinning brass drive drums
  const drums = [];
  for (const dx of [-halfL, halfL]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(turnRadius * 0.88, turnRadius * 0.88, 0.22, 32), brassMat);
    drum.position.set(dx, beltTopY - 0.14, 0);
    frameGroup.add(drum);
    drums.push(drum);
  }

  // Front & back brushed-brass guide rails
  for (const rz of [-turnRadius, turnRadius]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(straightLen, 0.12, 0.08), brassMat);
    rail.position.set(0, beltTopY - 0.10, rz + (rz > 0 ? 0.34 : -0.34));
    frameGroup.add(rail);
  }

  // Animated 3D conveyor belt slats marching along the closed stadium track!
  const slats = [];
  const slatCount = 36;
  const slatGeo = new THREE.BoxGeometry(0.28, 0.05, 0.56);
  for (let i = 0; i < slatCount; i++) {
    const u = i / slatCount;
    const p = sampleConveyorStadiumPose(u, straightLen, turnRadius);
    const slat = new THREE.Mesh(slatGeo, i % 6 === 0 ? brassMat : slatMat);
    slat.position.set(p.x, beltTopY - 0.03, p.z);
    slat.rotation.y = p.yaw;
    slat.userData.baseU = u;
    frameGroup.add(slat);
    slats.push(slat);
  }

  const sign = createHeaderSignMesh(display.title || 'CONVEYOR BELT', '#0f172a', '#fbbf24');
  sign.position.set(0, beltTopY + 1.85, 0);
  frameGroup.add(sign);

  frameGroup.userData.conveyorSpec = { straightLen, turnRadius, beltTopY, slats, drums };
  void slotsGroup;
}

/**
 * Sync moving display parts (Orbital Carousel tracks, Conveyor Belt slats/drums & selection footprint ring) per frame.
 */
export function updateDisplayStructureVisuals(displayGroup, motionPhaseState, isSelectedDisplay = false, isMovingDisplay = false) {
  const frameGroup = displayGroup.getObjectByName('structure-frame');
  const ringGroups = frameGroup?.userData?.ringGroups;
  if (Array.isArray(ringGroups) && motionPhaseState) {
    const totalPhase = (motionPhaseState.phase || 0) + (motionPhaseState.manualOffset || 0);
    for (const rg of ringGroups) {
      const dir = rg.userData.direction || 1;
      rg.rotation.y = totalPhase * dir;
    }
  }

  const conv = frameGroup?.userData?.conveyorSpec;
  if (conv && motionPhaseState) {
    const totalPhase = (motionPhaseState.phase || 0) + (motionPhaseState.manualOffset || 0);
    const uShift = totalPhase / (Math.PI * 2);
    for (const slat of conv.slats) {
      const p = sampleConveyorStadiumPose(slat.userData.baseU + uShift, conv.straightLen, conv.turnRadius);
      slat.position.set(p.x, conv.beltTopY - 0.03, p.z);
      slat.rotation.y = p.yaw;
    }
    for (const drum of conv.drums) {
      drum.rotation.y = -totalPhase;
    }
  }

  const footprint = displayGroup.getObjectByName('display-footprint-ring');
  if (footprint && footprint.material) {
    footprint.material.opacity = isMovingDisplay ? 0.85 : (isSelectedDisplay ? 0.35 : 0.0);
  }
}

function createHeaderSignMesh(title, bgHex, fgHex) {
  const key = `${title}|${bgHex}|${fgHex}`;
  let tex = headerSignCache.get(key);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 768, 128);
    ctx.strokeStyle = fgHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 748, 108);
    ctx.font = '700 40px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fgHex;
    ctx.fillText(String(title).slice(0, 32), 384, 66);
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    headerSignCache.set(key, tex);
  }

  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.35), mat);
  return mesh;
}
