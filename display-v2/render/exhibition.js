/**
 * Minest Universal Display System V2 — Layer 3 Exhibition Space Manager
 *
 * Orchestrates:
 *  - Dynamic mounting of all 12 Underlying Exhibition Host Systems (`render/exhibition-hosts.js`)
 *    with per-frame kinetic host structures (gimbal rings, meshing gears, orrery, maglev trains, ocean bubbles, sky islands)
 *  - Host-native atmosphere lighting + optional manual lighting override (`soft-museum`, `cyber-holo`, `warm-oak-study`, `daylight-atrium`)
 *  - Dual Navigation (`orbit` via OrbitControls + `walk` via WASD / click-floor walkthrough)
 *  - Interactive Raycasting (Item Focus/Pause/Enlarge, Item Slot Drag-and-Swap, Orbital Spin, Display Berth Move with Collision Avoidance)
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/orbit';
import { RoomEnvironment } from 'three/env';
import { composeDisplay, resolveGalleryPlacementCollision } from '../core/adapters.js';
import { getExhibitionHostSpec } from '../core/exhibition-hosts-spec.js';
import { UnifiedMotionCoordinator } from '../core/motion.js';
import { applyPoseToItemGroup, buildItemCarrierGroup, stepGlobalMaterialDynamics } from './carriers.js?v=10p10';
import { buildDisplayStructureGroup, updateDisplayStructureVisuals } from './displays.js';
import { buildExhibitionHostScene } from './exhibition-hosts.js';

export const GALLERY_BOUNDS = [28, 24];

const LIGHTING_OVERRIDES = {
  'soft-museum': {
    bg: '#161b26',
    fog: '#161b26',
    fogDensity: 0.016,
    hemiSky: '#f8fafc',
    hemiGround: '#334155',
    hemiIntensity: 0.88,
    keyColor: '#fff7ed',
    keyIntensity: 1.55,
    keyPos: [6, 12, 8],
    accentColor: '#38bdf8',
    accentIntensity: 0.55
  },
  'cyber-holo': {
    bg: '#050b16',
    fog: '#050b16',
    fogDensity: 0.016,
    hemiSky: '#38bdf8',
    hemiGround: '#0f172a',
    hemiIntensity: 0.76,
    keyColor: '#bae6fd',
    keyIntensity: 1.30,
    keyPos: [4, 11, 7],
    accentColor: '#a855f7',
    accentIntensity: 1.05
  },
  'warm-oak-study': {
    bg: '#1c1510',
    fog: '#1c1510',
    fogDensity: 0.015,
    hemiSky: '#fde68a',
    hemiGround: '#451a03',
    hemiIntensity: 0.88,
    keyColor: '#fed7aa',
    keyIntensity: 1.65,
    keyPos: [-5, 11, 7],
    accentColor: '#f59e0b',
    accentIntensity: 0.78
  },
  'daylight-atrium': {
    bg: '#dbeafe',
    fog: '#dbeafe',
    fogDensity: 0.010,
    hemiSky: '#ffffff',
    hemiGround: '#94a3b8',
    hemiIntensity: 1.15,
    keyColor: '#fffbeb',
    keyIntensity: 1.75,
    keyPos: [7, 14, 9],
    accentColor: '#0ea5e9',
    accentIntensity: 0.38
  }
};

export class ExhibitionSpaceManager {
  constructor(containerEl, callbacks = {}) {
    this.container = containerEl;
    this.callbacks = callbacks;

    this.motion = new UnifiedMotionCoordinator();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.15, 140);
    this.camera.position.set(0, 4.4, 12.6);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = false;
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environment = this.envTexture;
    roomEnv.dispose?.();
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(0, 2.0, -0.6);
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 32;
    this.controls.maxPolarAngle = Math.PI * 0.495;

    this.rootArchitecture = new THREE.Group();
    this.gizmoRoot = new THREE.Group();
    this.displaysRoot = new THREE.Group();
    this.scene.add(this.rootArchitecture, this.gizmoRoot, this.displaysRoot);

    this.setupGizmos();
    this.setupLights();

    this.activeHostInstance = null;
    this.hostClock = 0;
    this.mountHostSystem('holo-console');

    this.currentList = null;
    this.currentState = null;
    this.itemsById = new Map();
    this.composedByDisplayId = new Map();
    this.displayGroups = new Map();
    this.itemGroups = new Map();

    this.toolMode = 'interact';
    this.selectedItemId = null;
    this.selectedDisplayId = null;
    this.cameraGlide = null;

    this.navMode = 'orbit';
    this.walkKeys = new Set();
    this.walkYaw = 0;
    this.walkPitch = -0.05;
    this.walkTargetPos = null;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.dragAction = null;

    this.frameCounter = 0;
    this.fpsAccum = 0;
    this.lastFrameTime = performance.now();
    this.disposed = false;
    this.paused = false;

    this.bindEvents();
    this.handleResize();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  setPaused(paused) {
    const next = Boolean(paused);
    if (this.paused === next) return;
    this.paused = next;
    this.walkKeys.clear();
    if (!next && !this.disposed) {
      this.lastFrameTime = performance.now();
      this.handleResize();
      requestAnimationFrame(this.animate);
    }
  }

  setupGizmos() {
    this.gridHelper = new THREE.GridHelper(28, 28, '#38bdf8', '#334155');
    this.gridHelper.position.y = 0.025;
    this.gridHelper.material.transparent = true;
    this.gridHelper.material.opacity = 0.28;
    this.gridHelper.visible = false;
    this.gizmoRoot.add(this.gridHelper);

    this.walkRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.30, 32),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    this.walkRing.rotation.x = -Math.PI / 2;
    this.walkRing.position.y = 0.03;
    this.walkRing.visible = false;
    this.gizmoRoot.add(this.walkRing);
  }

  setupLights() {
    this.hemiLight = new THREE.HemisphereLight('#f8fafc', '#334155', 0.88);
    this.hemiLight.position.set(0, 12, 0);

    this.keyLight = new THREE.DirectionalLight('#fff7ed', 1.55);
    this.keyLight.position.set(6, 12, 8);

    this.accentLightL = new THREE.PointLight('#38bdf8', 6, 26);
    this.accentLightL.position.set(-7.5, 5.2, 2.5);

    this.accentLightR = new THREE.PointLight('#f59e0b', 5, 26);
    this.accentLightR.position.set(7.5, 5.2, 2.5);

    this.scene.add(this.hemiLight, this.keyLight, this.accentLightL, this.accentLightR);
  }

  mountHostSystem(hostId) {
    const spec = getExhibitionHostSpec(hostId);
    if (this.activeHostInstance && this.activeHostInstance.hostId === spec.id) {
      return false;
    }

    if (this.activeHostInstance) {
      this.rootArchitecture.remove(this.activeHostInstance.root);
      this.activeHostInstance.dispose();
    }

    this.activeHostInstance = buildExhibitionHostScene(spec.id);
    this.rootArchitecture.add(this.activeHostInstance.root);
    this.floorMesh = this.activeHostInstance.floorCollider;
    return true;
  }

  applyAtmosphere(hostId, lightingPreset = 'host-default') {
    const hostSpec = getExhibitionHostSpec(hostId);
    const cfg = (lightingPreset && lightingPreset !== 'host-default' && LIGHTING_OVERRIDES[lightingPreset])
      ? LIGHTING_OVERRIDES[lightingPreset]
      : hostSpec.atmosphere;

    this.scene.background = new THREE.Color(cfg.bg);
    this.scene.fog = new THREE.FogExp2(cfg.fog, cfg.fogDensity || 0.015);
    this.hemiLight.color.set(cfg.hemiSky);
    this.hemiLight.groundColor.set(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;
    this.keyLight.color.set(cfg.keyColor);
    this.keyLight.intensity = cfg.keyIntensity;
    this.keyLight.position.set(cfg.keyPos[0], cfg.keyPos[1], cfg.keyPos[2]);
    this.accentLightL.color.set(cfg.accentColor);
    this.accentLightL.intensity = cfg.accentIntensity * 10;
    this.accentLightR.intensity = cfg.accentIntensity * 7;
  }

  getActiveBounds() {
    return this.activeHostInstance?.spec?.bounds || GALLERY_BOUNDS;
  }

  setNavigationMode(mode = 'orbit') {
    const next = mode === 'walk' ? 'walk' : 'orbit';
    if (this.navMode === next) return;
    this.navMode = next;
    this.walkTargetPos = null;
    this.walkRing.visible = false;

    if (next === 'walk') {
      this.controls.enabled = false;
      this.camera.position.set(0, 1.82, 9.2);
      this.walkYaw = 0;
      this.walkPitch = -0.04;
      this.syncWalkCameraRotation();
    } else {
      this.controls.enabled = true;
      this.fitGalleryOverview();
    }
  }

  setToolMode(mode = 'interact') {
    this.toolMode = mode;
    this.gridHelper.visible = mode === 'move-display';
    this.renderer.domElement.style.cursor = mode === 'move-display' ? 'move' : (mode === 'drag-item' ? 'grab' : 'default');
  }

  syncScene(list, state, options = {}) {
    const listChanged = !this.currentList || this.currentList.id !== list.id;
    this.currentList = list;
    this.currentState = state;
    this.itemsById = new Map((list.items || []).map((it) => [it.id, it]));

    const hostId = state.exhibition?.hostSystem || 'holo-console';
    const hostSwitched = this.mountHostSystem(hostId);

    const env = state.exhibition?.environment || {};
    this.applyAtmosphere(hostId, env.lighting || 'host-default');
    if (env.navigation && env.navigation !== this.navMode) {
      this.setNavigationMode(env.navigation);
    }

    if (this.selectedItemId && !this.itemsById.has(this.selectedItemId)) {
      this.selectedItemId = null;
      this.motion.setFocused(null, null);
    }

    const structFingerprint = JSON.stringify({
      listId: list.id,
      showAdapters: env.showAdapters !== false,
      appearances: state.appearances,
      displays: (state.displays || []).map((d) => ({
        id: d.id,
        title: d.title,
        type: d.type,
        theme: d.theme,
        itemIds: d.itemIds,
        composition: d.composition,
        slotOverrides: d.slotOverrides
      }))
    });

    if (structFingerprint === this._lastStructFingerprint) {
      for (const disp of state.displays || []) {
        const dGroup = this.displayGroups.get(disp.id);
        if (dGroup) {
          dGroup.position.set(
            Number(disp.transform?.x) || 0,
            Number(disp.transform?.y) || 0,
            Number(disp.transform?.z) || 0
          );
          dGroup.rotation.y = Number(disp.transform?.rotY) || 0;
        }
      }
      if (hostSwitched && this.navMode === 'orbit') {
        this.fitGalleryOverview();
      }
      return;
    }
    this._lastStructFingerprint = structFingerprint;

    this.disposeTransientDisplayMeshes();
    while (this.displaysRoot.children.length > 0) {
      this.displaysRoot.remove(this.displaysRoot.children[0]);
    }
    this.composedByDisplayId.clear();
    this.displayGroups.clear();
    this.itemGroups.clear();

    const allWarnings = [];
    for (const disp of state.displays || []) {
      const composed = composeDisplay(disp, this.itemsById, state.appearances);
      this.composedByDisplayId.set(disp.id, composed);
      if (composed.warnings.length) {
        allWarnings.push(...composed.warnings.map((w) => ({ ...w, displayId: disp.id })));
      }

      const dGroup = buildDisplayStructureGroup(disp, composed);
      const itemsContainer = dGroup.getObjectByName('items-container');

      for (const slot of composed.slots) {
        const iGroup = buildItemCarrierGroup(slot, disp.id, { showAdapters: env.showAdapters !== false });
        itemsContainer.add(iGroup);
        this.itemGroups.set(slot.itemId, iGroup);
      }

      this.displaysRoot.add(dGroup);
      this.displayGroups.set(disp.id, dGroup);
    }

    if (!this.selectedDisplayId || !this.displayGroups.has(this.selectedDisplayId)) {
      this.selectedDisplayId = state.displays?.[0]?.id || null;
    }

    if ((listChanged || hostSwitched) && !options.keepCamera && this.navMode === 'orbit') {
      this.fitGalleryOverview();
    }

    if (this.callbacks.onWarnings) {
      this.callbacks.onWarnings(allWarnings);
    }
  }

  disposeTransientDisplayMeshes() {
    this.displaysRoot.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.geometry && !obj.geometry.userData?.shared) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && !m.userData?.shared && !m.map) {
            m.dispose();
          }
        }
      }
    });
  }

  fitGalleryOverview() {
    if (!this.currentState || !this.currentState.displays?.length) return;
    this.navMode = 'orbit';
    this.controls.enabled = true;
    const hostSpec = this.activeHostInstance?.spec;
    const count = this.currentState.displays.length;
    if (hostSpec && count > 1) {
      const [px, py, pz] = hostSpec.cameraOverview.pos;
      const [tx, ty, tz] = hostSpec.cameraOverview.target;
      this.startCameraGlide(new THREE.Vector3(px, py, pz), new THREE.Vector3(tx, ty, tz));
    } else {
      const berthY = Number(this.currentState.displays[0]?.transform?.y) || 0;
      const berthZ = Number(this.currentState.displays[0]?.transform?.z) || 0;
      this.startCameraGlide(
        new THREE.Vector3(0, 3.4 + berthY, berthZ + 8.6),
        new THREE.Vector3(0, 1.85 + berthY, berthZ)
      );
    }
  }

  focusOnDisplay(displayId) {
    const disp = this.currentState?.displays?.find((d) => d.id === displayId);
    const composed = this.composedByDisplayId.get(displayId);
    if (!disp || !composed) return;
    this.selectedDisplayId = displayId;
    const tx = Number(disp.transform?.x) || 0;
    const ty = Number(disp.transform?.y) || 0;
    const tz = Number(disp.transform?.z) || 0;
    const rotY = Number(disp.transform?.rotY) || 0;
    const dist = Math.max(4.8, Math.max(composed.structureBounds[0], composed.structureBounds[1]) * 1.15);
    const camPos = new THREE.Vector3(
      tx + Math.sin(rotY) * dist,
      ty + Math.max(2.2, composed.structureBounds[1] * 0.56),
      tz + Math.cos(rotY) * dist
    );
    const target = new THREE.Vector3(tx, ty + Math.max(1.5, composed.structureBounds[1] * 0.45), tz);
    if (this.navMode === 'orbit') {
      this.startCameraGlide(camPos, target);
    }
  }

  selectAndFocusItem(itemId, glideCamera = false) {
    if (!itemId || !this.itemsById.has(itemId)) {
      this.selectedItemId = null;
      this.motion.setFocused(null, null);
      if (this.callbacks.onSelectItem) this.callbacks.onSelectItem(null, null);
      return;
    }

    const iGroup = this.itemGroups.get(itemId);
    const displayId = iGroup?.userData?.displayId || null;
    this.selectedItemId = itemId;
    if (displayId) this.selectedDisplayId = displayId;
    this.motion.setFocused(itemId, displayId);

    if (glideCamera && iGroup && this.navMode === 'orbit') {
      const worldPos = new THREE.Vector3();
      iGroup.getWorldPosition(worldPos);
      const disp = this.currentState?.displays?.find((d) => d.id === displayId);
      const rotY = Number(disp?.transform?.rotY) || 0;
      const offset = new THREE.Vector3(Math.sin(rotY) * 2.5, 0.30, Math.cos(rotY) * 2.5);
      this.startCameraGlide(worldPos.clone().add(offset), worldPos);
    }

    if (this.callbacks.onSelectItem) {
      this.callbacks.onSelectItem(this.itemsById.get(itemId), displayId);
    }
  }

  startCameraGlide(position, target) {
    if (this.currentState?.exhibition?.environment?.reducedMotion) {
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
      this.cameraGlide = null;
      return;
    }
    this.cameraGlide = {
      fromPos: this.camera.position.clone(),
      toPos: position.clone(),
      fromTarget: this.controls.target.clone(),
      toTarget: target.clone(),
      t: 0
    };
  }

  bindEvents() {
    const dom = this.renderer.domElement;

    this._onResize = () => this.handleResize();
    window.addEventListener('resize', this._onResize);

    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this.handleResize());
      this._ro.observe(this.container);
    }

    this._onKeyDown = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        this.walkKeys.add(e.code);
      } else if (e.code === 'Escape' && this.selectedItemId) {
        this.selectAndFocusItem(null);
      }
    };
    this._onKeyUp = (e) => this.walkKeys.delete(e.code);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);

    dom.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
  }

  updateNDC(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  raycastScene(e) {
    this.updateNDC(e);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const itemMeshes = [];
    for (const g of this.itemGroups.values()) itemMeshes.push(g);
    const itemHits = this.raycaster.intersectObjects(itemMeshes, true);
    if (itemHits.length > 0) {
      const obj = itemHits[0].object;
      if (obj.userData?.itemId) {
        return { kind: 'item', itemId: obj.userData.itemId, displayId: obj.userData.displayId, point: itemHits[0].point };
      }
    }

    const frameHits = this.raycaster.intersectObjects(this.displaysRoot.children, true);
    for (const hit of frameHits) {
      const ud = hit.object.userData || {};
      if (ud.displayId) {
        return { kind: 'display', displayId: ud.displayId, point: hit.point };
      }
    }

    if (this.floorMesh) {
      const floorHit = this.raycaster.intersectObject(this.floorMesh, false)[0];
      if (floorHit) {
        return { kind: 'floor', point: floorHit.point };
      }
    }

    return null;
  }

  onPointerDown(e) {
    if (e.button !== 0) return;
    this.cameraGlide = null;
    const hit = this.raycastScene(e);

    if (this.navMode === 'walk') {
      this.dragAction = {
        type: 'walk-look',
        startX: e.clientX,
        startY: e.clientY,
        startYaw: this.walkYaw,
        startPitch: this.walkPitch,
        moved: false,
        hit
      };
      return;
    }

    if (this.toolMode === 'move-display' && hit && (hit.kind === 'display' || hit.kind === 'item')) {
      const displayId = hit.displayId;
      const disp = this.currentState?.displays?.find((d) => d.id === displayId);
      if (disp) {
        this.selectedDisplayId = displayId;
        if (this.callbacks.onSelectDisplay) this.callbacks.onSelectDisplay(displayId);
        const floorPt = new THREE.Vector3();
        this.raycaster.ray.intersectPlane(this.floorPlane, floorPt);
        this.dragAction = {
          type: 'move-display',
          displayId,
          offsetX: (disp.transform?.x || 0) - floorPt.x,
          offsetZ: (disp.transform?.z || 0) - floorPt.z,
          moved: false
        };
        this.controls.enabled = false;
        return;
      }
    }

    if ((this.toolMode === 'drag-item' || e.altKey) && hit?.kind === 'item') {
      this.dragAction = {
        type: 'drag-item',
        itemId: hit.itemId,
        fromDisplayId: hit.displayId,
        startX: e.clientX,
        startY: e.clientY,
        moved: false
      };
      this.controls.enabled = false;
      this.renderer.domElement.style.cursor = 'grabbing';
      return;
    }

    if (this.toolMode === 'interact' && hit?.kind === 'display') {
      const disp = this.currentState?.displays?.find((d) => d.id === hit.displayId);
      this.selectedDisplayId = hit.displayId;
      if (this.callbacks.onSelectDisplay) this.callbacks.onSelectDisplay(hit.displayId);
      if (disp?.type === 'orbital-carousel' || disp?.type === 'conveyor-belt') {
        this.dragAction = {
          type: 'spin-orbit',
          displayId: hit.displayId,
          lastX: e.clientX,
          moved: false
        };
        this.controls.enabled = false;
        return;
      }
    }

    this.dragAction = {
      type: 'click-candidate',
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      hit
    };
  }

  onPointerMove(e) {
    if (!this.dragAction) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        const hit = this.raycastScene(e);
        this.motion.setHovered(hit?.kind === 'item' ? hit.itemId : null);
        if (this.toolMode === 'interact') {
          this.renderer.domElement.style.cursor = hit?.kind === 'item' ? 'pointer' : 'default';
        }
      }
      return;
    }

    const act = this.dragAction;
    if (act.type === 'walk-look') {
      const dx = e.clientX - act.startX;
      const dy = e.clientY - act.startY;
      if (Math.hypot(dx, dy) > 4) act.moved = true;
      this.walkYaw = act.startYaw - dx * 0.0042;
      this.walkPitch = Math.max(-0.65, Math.min(0.55, act.startPitch - dy * 0.0035));
      this.syncWalkCameraRotation();
      return;
    }

    if (act.type === 'move-display') {
      this.updateNDC(e);
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const floorPt = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.floorPlane, floorPt)) {
        act.moved = true;
        const displaysWithComp = (this.currentState?.displays || []).map((d) => ({
          display: d,
          composed: this.composedByDisplayId.get(d.id)
        })).filter((x) => x.composed);

        const safePos = resolveGalleryPlacementCollision(
          displaysWithComp,
          act.displayId,
          { x: Math.round((floorPt.x + act.offsetX) * 4) / 4, z: Math.round((floorPt.z + act.offsetZ) * 4) / 4 },
          this.getActiveBounds()
        );
        const dGroup = this.displayGroups.get(act.displayId);
        if (dGroup) {
          dGroup.position.x = safePos.x;
          dGroup.position.z = safePos.z;
        }
        act.latestPos = safePos;
      }
      return;
    }

    if (act.type === 'spin-orbit') {
      const dx = e.clientX - act.lastX;
      if (Math.abs(dx) > 1) act.moved = true;
      act.lastX = e.clientX;
      this.motion.nudgeDisplayPhase(act.displayId, dx * 0.011);
      return;
    }

    if (act.type === 'drag-item') {
      if (Math.hypot(e.clientX - act.startX, e.clientY - act.startY) > 5) {
        act.moved = true;
      }
      const target = this.findNearestSlotUnderPointer(e, act.itemId);
      act.dropTarget = target;
      this.motion.setHovered(target?.targetItemId || act.itemId);
      return;
    }

    if (act.type === 'click-candidate') {
      if (Math.hypot(e.clientX - act.startX, e.clientY - act.startY) > 6) {
        act.moved = true;
      }
    }
  }

  onPointerUp(e) {
    if (!this.dragAction) return;
    const act = this.dragAction;
    this.dragAction = null;

    if (this.navMode === 'orbit') {
      this.controls.enabled = true;
    }

    if (act.type === 'walk-look' && !act.moved) {
      if (act.hit?.kind === 'item') {
        const nextId = this.selectedItemId === act.hit.itemId ? null : act.hit.itemId;
        this.selectAndFocusItem(nextId, false);
      } else if (act.hit?.kind === 'floor') {
        const bounds = this.getActiveBounds();
        const halfW = bounds[0] * 0.5 - 1.0;
        const halfD = bounds[1] * 0.5 - 1.0;
        this.walkTargetPos = new THREE.Vector3(
          Math.max(-halfW, Math.min(halfW, act.hit.point.x)),
          1.82,
          Math.max(-halfD, Math.min(halfD, act.hit.point.z))
        );
        this.walkRing.position.set(this.walkTargetPos.x, 0.03, this.walkTargetPos.z);
        this.walkRing.visible = true;
      }
      return;
    }

    if (act.type === 'move-display' && act.moved && act.latestPos) {
      if (this.callbacks.onMoveDisplay) {
        this.callbacks.onMoveDisplay(act.displayId, act.latestPos);
      }
      return;
    }

    if (act.type === 'drag-item') {
      this.renderer.domElement.style.cursor = this.toolMode === 'drag-item' ? 'grab' : 'default';
      if (act.moved && act.dropTarget && this.callbacks.onSwapOrMoveItem) {
        this.callbacks.onSwapOrMoveItem({
          itemId: act.itemId,
          fromDisplayId: act.fromDisplayId,
          toDisplayId: act.dropTarget.displayId,
          targetItemId: act.dropTarget.targetItemId
        });
      } else if (!act.moved) {
        this.selectAndFocusItem(act.itemId, false);
      }
      return;
    }

    if (act.type === 'click-candidate' && !act.moved) {
      if (act.hit?.kind === 'item') {
        const toggleId = this.selectedItemId === act.hit.itemId ? null : act.hit.itemId;
        this.selectAndFocusItem(toggleId, false);
      } else if (act.hit?.kind === 'display') {
        this.selectedDisplayId = act.hit.displayId;
        this.selectAndFocusItem(null, false);
        if (this.callbacks.onSelectDisplay) this.callbacks.onSelectDisplay(act.hit.displayId);
      } else {
        this.selectAndFocusItem(null, false);
      }
    }
    void e;
  }

  findNearestSlotUnderPointer(e, draggedItemId) {
    this.updateNDC(e);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const otherGroups = [];
    for (const [id, g] of this.itemGroups.entries()) {
      if (id !== draggedItemId) otherGroups.push(g);
    }
    const hits = this.raycaster.intersectObjects(otherGroups, true);
    if (hits.length > 0 && hits[0].object.userData?.itemId) {
      return {
        displayId: hits[0].object.userData.displayId,
        targetItemId: hits[0].object.userData.itemId
      };
    }

    const dispHits = this.raycaster.intersectObjects(this.displaysRoot.children, true);
    for (const h of dispHits) {
      if (h.object.userData?.displayId) {
        return {
          displayId: h.object.userData.displayId,
          targetItemId: null
        };
      }
    }
    return null;
  }

  syncWalkCameraRotation() {
    const euler = new THREE.Euler(this.walkPitch, this.walkYaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
  }

  stepWalkNavigation(dt) {
    if (this.navMode !== 'walk') return;
    const speed = 4.5 * dt;
    let fwd = 0;
    let strafe = 0;
    if (this.walkKeys.has('KeyW') || this.walkKeys.has('ArrowUp')) fwd += 1;
    if (this.walkKeys.has('KeyS') || this.walkKeys.has('ArrowDown')) fwd -= 1;
    if (this.walkKeys.has('KeyA') || this.walkKeys.has('ArrowLeft')) strafe -= 1;
    if (this.walkKeys.has('KeyD') || this.walkKeys.has('ArrowRight')) strafe += 1;

    if (fwd !== 0 || strafe !== 0) {
      this.walkTargetPos = null;
      this.walkRing.visible = false;
      const sin = Math.sin(this.walkYaw);
      const cos = Math.cos(this.walkYaw);
      this.camera.position.x += (-sin * fwd + cos * strafe) * speed;
      this.camera.position.z += (-cos * fwd - sin * strafe) * speed;
    } else if (this.walkTargetPos) {
      const dx = this.walkTargetPos.x - this.camera.position.x;
      const dz = this.walkTargetPos.z - this.camera.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.15) {
        this.walkTargetPos = null;
        this.walkRing.visible = false;
      } else {
        const step = Math.min(dist, speed);
        this.camera.position.x += (dx / dist) * step;
        this.camera.position.z += (dz / dist) * step;
      }
    }

    const bounds = this.getActiveBounds();
    const halfW = bounds[0] * 0.5 - 0.9;
    const halfD = bounds[1] * 0.5 - 0.9;
    this.camera.position.x = Math.max(-halfW, Math.min(halfW, this.camera.position.x));
    this.camera.position.z = Math.max(-halfD, Math.min(halfD, this.camera.position.z));
    this.camera.position.y = 1.82;
  }

  handleResize() {
    if (!this.container || this.disposed) return;
    const w = Math.max(200, this.container.clientWidth || window.innerWidth);
    const h = Math.max(200, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  animate(now) {
    if (this.disposed || this.paused) return;
    requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    if (this.cameraGlide && this.navMode === 'orbit') {
      this.cameraGlide.t = Math.min(1, this.cameraGlide.t + dt * 2.4);
      const ease = 1 - Math.pow(1 - this.cameraGlide.t, 3);
      this.camera.position.lerpVectors(this.cameraGlide.fromPos, this.cameraGlide.toPos, ease);
      this.controls.target.lerpVectors(this.cameraGlide.fromTarget, this.cameraGlide.toTarget, ease);
      if (this.cameraGlide.t >= 1) this.cameraGlide = null;
    }

    if (this.navMode === 'orbit' && this.controls.enabled) {
      this.controls.update();
    } else if (this.navMode === 'walk') {
      this.stepWalkNavigation(dt);
    }

    if (this.currentState) {
      const reducedMotion = Boolean(this.currentState.exhibition?.environment?.reducedMotion);
      if (!reducedMotion) this.hostClock += dt;

      // Step Layer-3 Underlying Host Kinetic Architecture & PBR Silk/Crystal Shader Dynamics
      stepGlobalMaterialDynamics(this.hostClock, reducedMotion);
      this.activeHostInstance?.step(dt, this.hostClock, reducedMotion);

      // Step Layer-2 & Layer-1 Unified Motion Coordinator
      this.motion.step(dt, this.currentState.displays, { reducedMotion });

      const camPos = [this.camera.position.x, this.camera.position.y, this.camera.position.z];

      for (const disp of this.currentState.displays) {
        const composed = this.composedByDisplayId.get(disp.id);
        const dGroup = this.displayGroups.get(disp.id);
        if (!composed || !dGroup) continue;

        const distToDisp = Math.hypot(
          camPos[0] - dGroup.position.x,
          camPos[2] - dGroup.position.z
        );
        const lodTier = distToDisp < 16 ? 'full' : (distToDisp < 26 ? 'simplified' : 'static');

        const activeId = this.motion.focusedDisplayId === disp.id ? this.motion.focusedItemId : this.motion.hoveredItemId;
        const activeSlot = activeId ? composed.slots.find((s) => s.itemId === activeId) : null;

        for (const slot of composed.slots) {
          const iGroup = this.itemGroups.get(slot.itemId);
          if (!iGroup) continue;
          const pose = this.motion.computeSlotPose(slot, disp, {
            cameraWorldPos: camPos,
            reducedMotion,
            lodTier,
            focusedBaseAngle: activeSlot?.baseAngle ?? null,
            focusedRingIndex: activeSlot?.ringIndex ?? null
          });
          applyPoseToItemGroup(iGroup, pose, this.selectedItemId === slot.itemId, this.hostClock, reducedMotion);
        }

        updateDisplayStructureVisuals(
          dGroup,
          this.motion.displayPhases.get(disp.id),
          this.selectedDisplayId === disp.id,
          this.toolMode === 'move-display' && this.selectedDisplayId === disp.id
        );
      }
    }

    this.renderer.render(this.scene, this.camera);

    this.frameCounter++;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 0.6) {
      const fps = Math.round(this.frameCounter / this.fpsAccum);
      this.frameCounter = 0;
      this.fpsAccum = 0;
      if (this.callbacks.onTelemetry) {
        this.callbacks.onTelemetry({
          fps,
          drawCalls: this.renderer.info.render.calls,
          triangles: this.renderer.info.render.triangles,
          displays: this.displayGroups.size,
          items: this.itemGroups.size,
          hostName: this.activeHostInstance?.spec?.name || 'Host'
        });
      }
    }
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this._ro?.disconnect();
    this.activeHostInstance?.dispose();
    this.controls.dispose();
    this.renderer.dispose();
  }
}
