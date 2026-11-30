/**
 * Minest Universal Display System V2 — Spatial Breakthrough Engines 03 & 04 (`paradigms/sandtable-palace-engines.js`)
 *
 * Replaces flat 2D/CSS cards with genuine 3D Spatial Operating Workbenches:
 *  - `03 · infinite-canvas` -> **3D War-Room Tactical Sandtable (`三维战略推演沙盘桌`)**:
 *      Illuminated 3D tabletop with category terrain plateaus, direct raycast 3D piece sliding on the table,
 *      interactive 3D parabolic fiber-optic bridge builder (`🔗`), and priority elevation lift (`⛰`).
 *  - `04 · cover-flow`      -> **3D Memory Palace Loci Architecture (`三维记忆宫殿建筑馆`)**:
 *      5 distinct walkable 3D architectural chambers (`① 圆厅 · ② 柱廊 · ③ 水庭 · ④ 碑林 · ⑤ 圣坛`)
 *      implementing the Method of Loci, with 1-click chamber flight and **Spatial Loci Recall Test (`🧠`)**!
 */

import * as THREE from 'three';
import { stepCarrierItemDynamics, stepGlobalMaterialDynamics } from '../render/carriers.js?v=10p10';
import { buildStandaloneCarrierGroup, getSharedParadigmWebGLCore } from './holo-console-engine.js?v=10p10';

const ZONE_PALETTE = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#f472b6', '#fb923c', '#2dd4bf', '#60a5fa'];

const PALACE_CHAMBERS = [
  { id: 0, badge: '①', name: '圆厅', center: [0, 0, 6.2], cam: [0, 2.35, 11.2], look: [0, 1.15, 5.6], color: '#38bdf8' },
  { id: 1, badge: '②', name: '柱廊', center: [-7.2, 0, 0.2], cam: [-2.6, 2.25, 2.6], look: [-7.4, 1.2, 0.0], color: '#a78bfa' },
  { id: 2, badge: '③', name: '水庭', center: [0, 0, -0.6], cam: [0, 2.6, 4.4], look: [0, 1.05, -1.0], color: '#2dd4bf' },
  { id: 3, badge: '④', name: '碑林', center: [7.2, 0, 0.2], cam: [2.6, 2.25, 2.6], look: [7.4, 1.2, 0.0], color: '#fbbf24' },
  { id: 4, badge: '⑤', name: '圣坛', center: [0, 0.85, -7.8], cam: [0, 3.15, -2.6], look: [0, 1.95, -8.0], color: '#f472b6' }
];

export class SandtableAndPalace3DEngine {
  constructor(rootEl, callbacks = {}) {
    this.root = rootEl;
    this.callbacks = callbacks;
    this.core = getSharedParadigmWebGLCore();

    this.mode = 'infinite-canvas'; // 'infinite-canvas' (03 Sandtable) | 'cover-flow' (04 Memory Palace)
    this.active = false;
    this._ctx = null;
    this.sceneKey = '';

    // 03 Sandtable state
    this.sandFormation = 'zones'; // 'zones' | 'rings'
    this.terrainPriorityLift = false;
    this.linkMode = false;
    this.linkSourceId = null;
    this.sandPositionsByList = new Map(); // listId -> Map<itemId, {x, z}>
    this.customBridgesByList = new Map(); // listId -> Array<[idA, idB]>
    this.draggingNode = null;
    this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    // 04 Memory Palace Loci state
    this.activeChamberIdx = 0;
    this.lociTestMode = false;
    this.lociRevealedIds = new Set();

    this.scene = new THREE.Scene();
    this.scene.environment = this.core.envTexture;
    this.archGroup = new THREE.Group();
    this.bridgesGroup = new THREE.Group();
    this.itemsGroup = new THREE.Group();
    this.scene.add(this.archGroup, this.bridgesGroup, this.itemsGroup);

    this.setupLights();

    this.nodes = []; // { item, group, puck, pos, chamberIdx }
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.pointerDownInfo = null;
    this.cameraGlide = null;
    this.clock = 0;
    this.lastTime = performance.now();

    this.buildDOM();
    this.bindEvents();
    this.animate = this.animate.bind(this);
  }

  setupLights() {
    this.hemi = new THREE.HemisphereLight('#e0f2fe', '#0f172a', 1.05);
    this.keyLight = new THREE.DirectionalLight('#fff7ed', 1.65);
    this.keyLight.position.set(6, 13, 9);
    this.fillLight = new THREE.PointLight('#38bdf8', 1.8, 28);
    this.fillLight.position.set(0, 5, 2);
    this.warmAltarLight = new THREE.PointLight('#fbbf24', 2.0, 20);
    this.warmAltarLight.position.set(0, 4.2, -7.8);
    this.scene.add(this.hemi, this.keyLight, this.fillLight, this.warmAltarLight);
  }

  buildDOM() {
    this.root.innerHTML = `
      <div class="v2-s3d-workbench">
        <div class="v2-s3d-stage" data-sp-stage>
          <div class="v2-s3d-tophud" data-sp-tophud></div>
          <div class="v2-s3d-bottomhud" data-sp-bottomhud></div>
        </div>
      </div>
    `;
    this.stageEl = this.root.querySelector('[data-sp-stage]');
    this.topHudEl = this.root.querySelector('[data-sp-tophud]');
    this.bottomHudEl = this.root.querySelector('[data-sp-bottomhud]');
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const actBtn = e.target.closest('[data-sp-act]');
      if (!actBtn) return;
      const act = actBtn.getAttribute('data-sp-act');

      if (act === 'sand-zones' || act === 'sand-rings') {
        this.sandFormation = act === 'sand-zones' ? 'zones' : 'rings';
        if (this._ctx) this.sandPositionsByList.delete(this._ctx.list.id);
        this.sceneKey = '';
        if (this._ctx) this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
      } else if (act === 'sand-lift') {
        this.terrainPriorityLift = !this.terrainPriorityLift;
        this.sceneKey = '';
        if (this._ctx) this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
      } else if (act === 'sand-link') {
        this.linkMode = !this.linkMode;
        this.linkSourceId = null;
        this.renderHUD();
      } else if (act === 'reset-cam') {
        this.resetCamera(false);
      } else if (act === 'palace-room') {
        const idx = Number(actBtn.getAttribute('data-room') || 0);
        this.flyToChamber(idx);
      } else if (act === 'palace-prev') {
        this.flyToChamber((this.activeChamberIdx + PALACE_CHAMBERS.length - 1) % PALACE_CHAMBERS.length);
      } else if (act === 'palace-next') {
        this.flyToChamber((this.activeChamberIdx + 1) % PALACE_CHAMBERS.length);
      } else if (act === 'palace-loci-test') {
        this.lociTestMode = !this.lociTestMode;
        this.lociRevealedIds.clear();
        this.applyLociVeilState();
        this.renderHUD();
      }
    });

    this.stageEl.addEventListener('pointerdown', (e) => {
      if (e.target !== this.core.renderer.domElement) return;
      this.pointerDownInfo = { x: e.clientX, y: e.clientY, dragged: false };

      if (this.mode === 'infinite-canvas' && !this.linkMode) {
        const hitNode = this.raycastNode(e);
        if (hitNode) {
          this.draggingNode = hitNode;
          this.dragPlane.constant = -hitNode.baseY;
          this.core.controls.enabled = false;
        }
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.active || !this.draggingNode || !this._ctx) return;
      if (this.pointerDownInfo && Math.hypot(e.clientX - this.pointerDownInfo.x, e.clientY - this.pointerDownInfo.y) > 4) {
        this.pointerDownInfo.dragged = true;
      }
      const rect = this.core.renderer.domElement.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.core.camera);

      const hitPt = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.dragPlane, hitPt)) {
        const clampedX = Math.max(-7.2, Math.min(7.2, hitPt.x));
        const clampedZ = Math.max(-4.8, Math.min(4.8, hitPt.z));
        this.draggingNode.pos.x = clampedX;
        this.draggingNode.pos.z = clampedZ;
        this.draggingNode.wrapper.position.x = clampedX;
        this.draggingNode.wrapper.position.z = clampedZ;

        const posMap = this.sandPositionsByList.get(this._ctx.list.id);
        if (posMap) posMap.set(this.draggingNode.item.id, { x: clampedX, z: clampedZ });
        this.rebuildSandtableBridges(this._ctx.list);
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.active) return;
      if (this.draggingNode) {
        this.draggingNode = null;
        this.core.controls.enabled = true;
      }
      if (!this.pointerDownInfo) return;
      const wasDragged = this.pointerDownInfo.dragged || Math.hypot(e.clientX - this.pointerDownInfo.x, e.clientY - this.pointerDownInfo.y) > 6;
      this.pointerDownInfo = null;
      if (wasDragged || e.target !== this.core.renderer.domElement) return;

      const hitNode = this.raycastNode(e);
      if (!hitNode || !this._ctx) return;

      if (this.mode === 'infinite-canvas' && this.linkMode) {
        if (!this.linkSourceId) {
          this.linkSourceId = hitNode.item.id;
        } else if (this.linkSourceId !== hitNode.item.id) {
          const bridges = this.ensureCustomBridges(this._ctx.list.id);
          const idx = bridges.findIndex(([a, b]) => (
            (a === this.linkSourceId && b === hitNode.item.id) ||
            (b === this.linkSourceId && a === hitNode.item.id)
          ));
          if (idx >= 0) bridges.splice(idx, 1);
          else bridges.push([this.linkSourceId, hitNode.item.id]);
          this.linkSourceId = null;
          this.rebuildSandtableBridges(this._ctx.list);
        }
        this.updateSelectionVisuals(hitNode.item.id);
        this.renderHUD();
        return;
      }

      if (this.mode === 'cover-flow' && this.lociTestMode) {
        this.lociRevealedIds.add(hitNode.item.id);
        this.applyLociVeilState();
      }

      this.callbacks.onSelectItem?.(hitNode.item);
      this.updateSelectionVisuals(hitNode.item.id);
      this.renderHUD();
    });
  }

  raycastNode(e) {
    const rect = this.core.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.core.camera);
    const hits = this.raycaster.intersectObjects(this.itemsGroup.children, true);
    if (!hits.length) return null;
    let obj = hits[0].object;
    while (obj && !obj.userData?.itemId) obj = obj.parent;
    const id = obj?.userData?.itemId;
    return this.nodes.find((n) => n.item.id === id) || null;
  }

  setModeAndActivate(mode, active) {
    const changed = this.mode !== mode;
    this.mode = mode;
    this.active = Boolean(active);
    if (this.active) {
      this.core.attachTo(this.stageEl, this);
      this.core.controls.enableZoom = true;
      if (changed) {
        this.sceneKey = '';
        this.resetCamera(true);
      }
      this.lastTime = performance.now();
      requestAnimationFrame(this.animate);
    } else {
      this.core.controls.enabled = true;
    }
  }

  onCoreDetached() {
    this.active = false;
    this.core.controls.enabled = true;
  }

  resetCamera(immediate = false) {
    if (this.mode === 'infinite-canvas') {
      const toPos = new THREE.Vector3(0, 8.2, 9.6);
      const toTarget = new THREE.Vector3(0, 0.2, 0.3);
      if (immediate) {
        this.core.camera.position.copy(toPos);
        this.core.controls.target.copy(toTarget);
        this.core.controls.update();
        this.cameraGlide = null;
      } else {
        this.cameraGlide = { t: 0, fromPos: this.core.camera.position.clone(), toPos, fromTarget: this.core.controls.target.clone(), toTarget };
      }
    } else {
      this.flyToChamber(this.activeChamberIdx, immediate);
    }
  }

  flyToChamber(idx, immediate = false) {
    const ch = PALACE_CHAMBERS[idx] || PALACE_CHAMBERS[0];
    this.activeChamberIdx = ch.id;
    const toPos = new THREE.Vector3(...ch.cam);
    const toTarget = new THREE.Vector3(...ch.look);
    if (immediate) {
      this.core.camera.position.copy(toPos);
      this.core.controls.target.copy(toTarget);
      this.core.controls.update();
      this.cameraGlide = null;
    } else {
      this.cameraGlide = { t: 0, fromPos: this.core.camera.position.clone(), toPos, fromTarget: this.core.controls.target.clone(), toTarget };
    }
    this.renderHUD();
  }

  ensureCustomBridges(listId) {
    if (!this.customBridgesByList.has(listId)) {
      this.customBridgesByList.set(listId, []);
    }
    return this.customBridgesByList.get(listId);
  }

  render(list, state, selectedItemId = null) {
    if (!list) return;
    const activeId = selectedItemId || list.items[0]?.id || null;
    this._ctx = { list, state, selectedItemId: activeId };

    const key = JSON.stringify({
      mode: this.mode,
      listId: list.id,
      len: list.items.length,
      sandFormation: this.sandFormation,
      lift: this.terrainPriorityLift,
      apps: list.items.map((it) => state.appearances[it.id])
    });

    if (key !== this.sceneKey) {
      this.sceneKey = key;
      this.rebuildWorld(list, state);
    }

    if (this.mode === 'cover-flow') {
      this.applyLociVeilState();
    }
    this.updateSelectionVisuals(activeId);
    this.renderHUD();
  }

  clearGroups() {
    for (const grp of [this.archGroup, this.bridgesGroup, this.itemsGroup]) {
      while (grp.children.length) {
        const ch = grp.children[0];
        grp.remove(ch);
        if (ch.geometry && !ch.geometry.userData?.shared) ch.geometry.dispose?.();
        if (ch.material && !ch.material.userData?.shared) ch.material.dispose?.();
      }
    }
    this.nodes = [];
  }

  rebuildWorld(list, state) {
    this.clearGroups();
    if (this.mode === 'infinite-canvas') {
      this.buildTacticalSandtable(list, state);
    } else {
      this.buildMemoryPalace(list, state);
    }
  }

  /* ─────────────────────── 03 · 3D War-Room Tactical Sandtable ─────────────────────── */

  buildTacticalSandtable(list, state) {
    this.scene.background = new THREE.Color('#060b16');
    this.scene.fog = new THREE.FogExp2('#060b16', 0.018);

    // 1. Physical 3D War-Room Command Table + Brass Rim + Topographic Grid
    const tableSlab = new THREE.Mesh(
      new THREE.BoxGeometry(15.8, 0.36, 10.8),
      new THREE.MeshPhysicalMaterial({ color: '#0c1629', roughness: 0.22, metalness: 0.55, clearcoat: 0.85 })
    );
    tableSlab.position.y = -0.20;

    const brassFrame = new THREE.Mesh(
      new THREE.BoxGeometry(16.2, 0.26, 11.2),
      new THREE.MeshPhysicalMaterial({ color: '#c8a44b', roughness: 0.25, metalness: 0.88 })
    );
    brassFrame.position.y = -0.24;

    const grid = new THREE.GridHelper(15.4, 22, '#0ea5e9', '#1e293b');
    grid.scale.z = 10.4 / 15.4;
    grid.position.y = 0.005;
    grid.material.transparent = true;
    grid.material.opacity = 0.42;

    // Brass corner turrets + central tactical compass rose + sweeping radar line
    const brassHardwareMat = new THREE.MeshPhysicalMaterial({ color: '#d4af37', roughness: 0.22, metalness: 0.92 });
    for (const [bx, bz] of [[-7.85, -5.35], [7.85, -5.35], [-7.85, 5.35], [7.85, 5.35]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.46, 16), brassHardwareMat);
      post.position.set(bx, -0.06, bz);
      this.archGroup.add(post);
    }
    const compassOuter = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.22, 64), new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.28 }));
    compassOuter.rotation.x = -Math.PI / 2;
    compassOuter.position.y = 0.008;

    const radarArm = new THREE.Group();
    radarArm.name = 'sandtable-radar';
    const sweepBeam = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 0.22),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    sweepBeam.rotation.x = -Math.PI / 2;
    sweepBeam.position.set(2.3, 0.012, 0);
    radarArm.add(sweepBeam);

    this.archGroup.add(brassFrame, tableSlab, grid, compassOuter, radarArm);

    // 2. Compute or restore 3D tabletop X-Z coordinates + category terrain plateaus
    let posMap = this.sandPositionsByList.get(list.id);
    const groups = new Map();
    for (const it of list.items) {
      const g = it.category || it.groupId || 'Core';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(it);
    }
    const groupEntries = [...groups.entries()];

    if (!posMap || posMap.size !== list.items.length) {
      posMap = new Map();
      if (this.sandFormation === 'rings') {
        list.items.forEach((it, idx) => {
          const ring = idx < 8 ? 0 : (idx < 20 ? 1 : 2);
          const rad = 1.9 + ring * 1.85;
          const totalInRing = ring === 0 ? Math.min(8, list.items.length) : (ring === 1 ? Math.min(12, list.items.length - 8) : list.items.length - 20);
          const localIdx = ring === 0 ? idx : (ring === 1 ? idx - 8 : idx - 20);
          const a = (localIdx / Math.max(1, totalInRing)) * Math.PI * 2;
          posMap.set(it.id, { x: Math.cos(a) * rad * 1.25, z: Math.sin(a) * rad * 0.82 });
        });
      } else {
        const zCols = Math.max(2, Math.ceil(Math.sqrt(groupEntries.length * 1.3)));
        const zRows = Math.ceil(groupEntries.length / zCols);
        groupEntries.forEach(([, gItems], gIdx) => {
          const gc = gIdx % zCols;
          const gr = Math.floor(gIdx / zCols);
          const cx = zCols === 1 ? 0 : ((gc / (zCols - 1)) - 0.5) * 11.2;
          const cz = zRows === 1 ? 0 : ((gr / (zRows - 1)) - 0.5) * 7.0;
          const innerCols = Math.max(2, Math.ceil(Math.sqrt(gItems.length)));
          gItems.forEach((it, k) => {
            const ox = ((k % innerCols) - (innerCols - 1) * 0.5) * 1.35;
            const oz = (Math.floor(k / innerCols) - (Math.ceil(gItems.length / innerCols) - 1) * 0.5) * 1.25;
            posMap.set(it.id, {
              x: Math.max(-7.0, Math.min(7.0, cx + ox)),
              z: Math.max(-4.5, Math.min(4.5, cz + oz))
            });
          });
        });
      }
      this.sandPositionsByList.set(list.id, posMap);
    }

    // Draw glowing category zone rings on the sandtable
    if (this.sandFormation === 'zones') {
      groupEntries.forEach(([gName, gItems], gIdx) => {
        let sx = 0;
        let sz = 0;
        gItems.forEach((it) => {
          const p = posMap.get(it.id);
          sx += p.x;
          sz += p.z;
        });
        sx /= gItems.length;
        sz /= gItems.length;
        const zonePad = new THREE.Mesh(
          new THREE.CylinderGeometry(1.75, 1.88, 0.08, 32),
          new THREE.MeshPhysicalMaterial({
            color: ZONE_PALETTE[gIdx % ZONE_PALETTE.length],
            transparent: true,
            opacity: 0.18,
            roughness: 0.3
          })
        );
        zonePad.position.set(sx, 0.04, sz);
        this.archGroup.add(zonePad);
        void gName;
      });
    }

    // 3. Place 3D Sculpted Artifacts on Tactical Magnetic Pucks
    const puckGeo = new THREE.CylinderGeometry(0.38, 0.44, 0.09, 24);
    const pillarGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.0, 18);

    list.items.forEach((item, idx) => {
      const xz = posMap.get(item.id) || { x: 0, z: 0 };
      const mastery = item.mastery || 3;
      // In Terrain Priority Lift mode, low-mastery items rise onto elevated command columns!
      const elev = this.terrainPriorityLift ? Math.max(0, (5 - mastery) * 0.38) : 0;
      const baseY = 0.08 + elev;

      const wrapper = new THREE.Group();
      wrapper.position.set(xz.x, baseY, xz.z);
      wrapper.userData.itemId = item.id;

      const accent = elev > 0.4 ? '#f43f5e' : '#38bdf8';
      const puck = new THREE.Mesh(
        puckGeo,
        new THREE.MeshPhysicalMaterial({ color: '#1e293b', roughness: 0.28, metalness: 0.8, emissive: new THREE.Color(accent), emissiveIntensity: 0.22 })
      );
      puck.userData.itemId = item.id;
      const selBeacon = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.025, 10, 32),
        new THREE.MeshBasicMaterial({ color: '#fbbf24' })
      );
      selBeacon.name = 'puck-select-ring';
      selBeacon.rotation.x = Math.PI / 2;
      selBeacon.position.y = 0.05;
      selBeacon.visible = false;
      wrapper.add(puck, selBeacon);

      if (elev > 0.05) {
        const riser = new THREE.Mesh(
          pillarGeo,
          new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.3, metalness: 0.7 })
        );
        riser.scale.y = elev;
        riser.position.y = -elev * 0.5;
        wrapper.add(riser);
      }

      const carrier = buildStandaloneCarrierGroup(item, state.appearances[item.id], idx, false);
      carrier.position.set(0, 0.56, 0);
      carrier.rotation.x = -0.38; // Angled toward commander's tactical viewpoint!
      carrier.scale.setScalar(0.76);
      wrapper.add(carrier);

      this.itemsGroup.add(wrapper);
      this.nodes.push({
        item,
        wrapper,
        group: carrier,
        puck,
        pos: new THREE.Vector3(xz.x, baseY + 0.56, xz.z),
        baseY
      });
    });

    this.rebuildSandtableBridges(list);
  }

  rebuildSandtableBridges(list) {
    while (this.bridgesGroup.children.length) {
      const ch = this.bridgesGroup.children[0];
      this.bridgesGroup.remove(ch);
      ch.geometry?.dispose?.();
      ch.material?.dispose?.();
    }

    const nodeById = new Map(this.nodes.map((n) => [n.item.id, n]));
    const pairs = [];

    // 1. Intra-category sequential command chain
    const byCat = new Map();
    for (const n of this.nodes) {
      const c = n.item.category || 'Core';
      if (!byCat.has(c)) byCat.set(c, []);
      byCat.get(c).push(n.item.id);
    }
    for (const ids of byCat.values()) {
      for (let i = 0; i < ids.length - 1; i++) {
        pairs.push([ids[i], ids[i + 1], false]);
      }
    }

    // 2. User-built custom fiber-optic laser arches (`🔗`)
    for (const [a, b] of this.ensureCustomBridges(list.id)) {
      pairs.push([a, b, true]);
    }

    for (const [idA, idB, isCustom] of pairs) {
      const na = nodeById.get(idA);
      const nb = nodeById.get(idB);
      if (!na || !nb) continue;
      const pA = new THREE.Vector3(na.wrapper.position.x, na.baseY + 0.35, na.wrapper.position.z);
      const pB = new THREE.Vector3(nb.wrapper.position.x, nb.baseY + 0.35, nb.wrapper.position.z);
      const dist = pA.distanceTo(pB);
      const mid = pA.clone().add(pB).multiplyScalar(0.5);
      mid.y += Math.min(2.6, 0.55 + dist * 0.28);

      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      const tubeGeo = new THREE.TubeGeometry(curve, 24, isCustom ? 0.032 : 0.014, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: isCustom ? '#fbbf24' : '#38bdf8',
        transparent: true,
        opacity: isCustom ? 0.92 : 0.42
      });
      this.bridgesGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
    }
  }

  /* ─────────────────────── 04 · 3D Memory Palace Loci Architecture ─────────────────────── */

  buildMemoryPalace(list, state) {
    this.scene.background = new THREE.Color('#090d18');
    this.scene.fog = new THREE.FogExp2('#090d18', 0.020);

    const marbleMat = new THREE.MeshPhysicalMaterial({ color: '#1e293b', roughness: 0.22, metalness: 0.35, clearcoat: 0.8 });
    const pillarMat = new THREE.MeshPhysicalMaterial({ color: '#334155', roughness: 0.32, metalness: 0.45 });
    const goldMat = new THREE.MeshPhysicalMaterial({ color: '#d4af37', roughness: 0.22, metalness: 0.9 });

    // Grand Marble Promenade Floor connecting all 5 Loci Chambers + Golden Pilgrimage Path
    const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.25, 22), marbleMat);
    mainFloor.position.y = -0.14;
    this.archGroup.add(mainFloor);

    const pathPts = PALACE_CHAMBERS.map((c) => new THREE.Vector3(c.center[0], c.center[1] + 0.03, c.center[2]));
    const pathCurve = new THREE.CatmullRomCurve3(pathPts);
    this.archGroup.add(new THREE.Mesh(
      new THREE.TubeGeometry(pathCurve, 64, 0.045, 8, false),
      new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.45 })
    ));

    // Distinct 3D Architectural Landmarks for each of the 5 Loci Chambers!
    PALACE_CHAMBERS.forEach((ch, cIdx) => {
      const [cx, cy, cz] = ch.center;
      const roomRing = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 2.75, 48),
        new THREE.MeshBasicMaterial({ color: ch.color, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
      );
      roomRing.rotation.x = -Math.PI / 2;
      roomRing.position.set(cx, cy + 0.02, cz);
      this.archGroup.add(roomRing);

      if (cIdx === 0) {
        // ① Entry Rotunda: 6 classical perimeter columns
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.6, 16), pillarMat);
          col.position.set(cx + Math.cos(a) * 3.1, 1.8, cz + Math.sin(a) * 3.1);
          this.archGroup.add(col);
        }
      } else if (cIdx === 1 || cIdx === 3) {
        // ② Colonnade & ④ Obelisk Archive: Monumental Arch Portal / Twin Obelisks
        for (const oz of [-2.4, 2.4]) {
          const obelisk = new THREE.Mesh(new THREE.ConeGeometry(0.32, 4.2, 4), cIdx === 3 ? goldMat : pillarMat);
          obelisk.position.set(cx, 2.1, cz + oz);
          this.archGroup.add(obelisk);
        }
      } else if (cIdx === 2) {
        // ③ Astral Fountain Atrium: Central glowing crystal fountain basin + rising water spire
        const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.42, 32), marbleMat);
        basin.position.set(cx, 0.21, cz);
        const spire = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.55, 0),
          new THREE.MeshPhysicalMaterial({ color: '#67e8f9', roughness: 0.05, clearcoat: 1.0, iridescence: 0.8 })
        );
        spire.name = 'palace-fountain-gem';
        spire.position.set(cx, 1.35, cz);
        this.archGroup.add(basin, spire);
      } else if (cIdx === 4) {
        // ⑤ Sanctum Altar: 3-tier stepped golden sanctuary dais + grand halo arch
        for (let step = 0; step < 3; step++) {
          const dais = new THREE.Mesh(
            new THREE.BoxGeometry(6.2 - step * 0.9, 0.30, 4.6 - step * 0.7),
            step === 2 ? goldMat : marbleMat
          );
          dais.position.set(cx, step * 0.28 + 0.14, cz);
          this.archGroup.add(dais);
        }
        const haloArch = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.08, 14, 48, Math.PI), goldMat);
        haloArch.position.set(cx, 0.85, cz - 1.6);
        this.archGroup.add(haloArch);
      }
    });

    // Distribute items across the 5 Architectural Loci Alcoves on Marble Pedestals
    const pedGeo = new THREE.CylinderGeometry(0.30, 0.38, 0.78, 20);
    const items = list.items;
    const perRoom = Math.ceil(items.length / PALACE_CHAMBERS.length);

    items.forEach((item, idx) => {
      const roomIdx = Math.min(PALACE_CHAMBERS.length - 1, Math.floor(idx / Math.max(1, perRoom)));
      const ch = PALACE_CHAMBERS[roomIdx];
      const localIdx = idx - roomIdx * perRoom;
      const roomTotal = Math.min(perRoom, items.length - roomIdx * perRoom);

      // Semicircular alcove arrangement facing the room's camera!
      const span = Math.PI * 0.92;
      const angleOffset = roomTotal <= 1 ? 0 : ((localIdx / (roomTotal - 1)) - 0.5) * span;
      const baseFacing = Math.atan2(ch.cam[0] - ch.center[0], ch.cam[2] - ch.center[2]);
      const theta = baseFacing + Math.PI + angleOffset;
      const radius = 2.25;

      const px = ch.center[0] + Math.sin(theta) * radius;
      const pz = ch.center[2] + Math.cos(theta) * radius;
      const py = ch.center[1];

      const wrapper = new THREE.Group();
      wrapper.position.set(px, py, pz);
      wrapper.userData.itemId = item.id;

      const ped = new THREE.Mesh(pedGeo, marbleMat);
      ped.position.y = 0.39;
      ped.userData.itemId = item.id;
      wrapper.add(ped);

      const carrier = buildStandaloneCarrierGroup(item, state.appearances[item.id], idx, false);
      carrier.position.y = 1.32;
      carrier.lookAt(ch.cam[0], py + 1.32, ch.cam[2]);
      carrier.scale.setScalar(0.86);
      wrapper.add(carrier);

      // Mystery Veil Orb used during Spatial Loci Recall Test (`🧠`)
      const veil = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.46, 1),
        new THREE.MeshPhysicalMaterial({
          color: ch.color,
          roughness: 0.15,
          metalness: 0.25,
          clearcoat: 1.0,
          wireframe: true
        })
      );
      veil.name = 'loci-veil';
      veil.position.y = 1.32;
      veil.visible = false;
      veil.userData.itemId = item.id;
      wrapper.add(veil);

      this.itemsGroup.add(wrapper);
      this.nodes.push({
        item,
        wrapper,
        group: carrier,
        veil,
        chamberIdx: roomIdx,
        baseY: py,
        pos: new THREE.Vector3(px, py + 1.32, pz)
      });
    });
  }

  applyLociVeilState() {
    for (const n of this.nodes) {
      if (!n.veil) continue;
      const hiddenByTest = this.lociTestMode && !this.lociRevealedIds.has(n.item.id);
      n.group.visible = !hiddenByTest;
      n.veil.visible = hiddenByTest;
    }
  }

  updateSelectionVisuals(activeId) {
    for (const n of this.nodes) {
      const isSel = n.item.id === activeId || n.item.id === this.linkSourceId;
      const halo = n.group.getObjectByName('selection-halo');
      if (halo) halo.visible = isSel;
      const puckRing = n.wrapper?.getObjectByName('puck-select-ring');
      if (puckRing) puckRing.visible = isSel;
    }
  }

  renderHUD() {
    if (!this._ctx || !this.topHudEl || !this.bottomHudEl) return;
    const { list, selectedItemId } = this._ctx;
    const activeItem = list.items.find((x) => x.id === selectedItemId) || list.items[0];
    const customBridgeCount = this.ensureCustomBridges(list.id).length;

    if (this.mode === 'infinite-canvas') {
      this.topHudEl.innerHTML = `
        <div class="s3d-pill-bar">
          <button type="button" class="s3d-btn ${this.sandFormation === 'zones' ? 'is-on' : ''}" data-sp-act="sand-zones" title="学科战区沙盘">⊞ 战区</button>
          <button type="button" class="s3d-btn ${this.sandFormation === 'rings' ? 'is-on' : ''}" data-sp-act="sand-rings" title="同心环阵">◎ 环阵</button>
          <button type="button" class="s3d-btn ${this.terrainPriorityLift ? 'is-on' : ''}" data-sp-act="sand-lift" title="生疏难点高台抬升">⛰ 高台</button>
          <button type="button" class="s3d-btn ${this.linkMode ? 'is-on' : ''}" data-sp-act="sand-link" title="点击两枚棋子架设三维光桥">
            🔗 ${customBridgeCount > 0 ? customBridgeCount : ''}
          </button>
          <button type="button" class="s3d-btn" data-sp-act="reset-cam" title="俯瞰归位">⟲</button>
        </div>
      `;
      this.bottomHudEl.innerHTML = activeItem ? `
        <div class="s3d-pill-bar">
          <span class="s3d-badge">${esc(activeItem.category || 'ZONE')}</span>
          <b style="color:#f8fafc;font-size:13px">${esc(activeItem.text)}</b>
          ${activeItem.subtitle ? `<span class="s3d-sub">· ${esc(activeItem.subtitle.slice(0, 28))}</span>` : ''}
        </div>
      ` : '';
    } else {
      const recalled = this.lociRevealedIds.size;
      this.topHudEl.innerHTML = `
        <div class="s3d-pill-bar">
          <button type="button" class="s3d-btn" data-sp-act="palace-prev" title="上一殿室">◀</button>
          ${PALACE_CHAMBERS.map((c) => `
            <button type="button" class="s3d-btn ${this.activeChamberIdx === c.id ? 'is-on' : ''}" data-sp-act="palace-room" data-room="${c.id}">
              ${c.badge} ${c.name}
            </button>
          `).join('')}
          <button type="button" class="s3d-btn" data-sp-act="palace-next" title="下一殿室">▶</button>
          <button type="button" class="s3d-btn ${this.lociTestMode ? 'is-on' : ''}" data-sp-act="palace-loci-test" title="开启空间位置记忆默写测试">
            🧠 ${this.lociTestMode ? `${recalled}/${list.items.length}` : '默写'}
          </button>
        </div>
      `;
      this.bottomHudEl.innerHTML = activeItem ? `
        <div class="s3d-pill-bar">
          <span class="s3d-badge">${PALACE_CHAMBERS[this.activeChamberIdx]?.badge || '①'} ${PALACE_CHAMBERS[this.activeChamberIdx]?.name || ''}</span>
          <b style="color:#fef9c3;font-size:13px">${this.lociTestMode && !this.lociRevealedIds.has(activeItem.id) ? '？？？ 点击殿内图腾揭晓记忆' : esc(activeItem.text)}</b>
          ${(!this.lociTestMode || this.lociRevealedIds.has(activeItem.id)) && activeItem.subtitle
            ? `<span class="s3d-sub">· ${esc(activeItem.subtitle.slice(0, 28))}</span>`
            : ''}
        </div>
      ` : '';
    }
  }

  animate(now) {
    if (!this.active) return;
    requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.clock += dt;

    if (this.cameraGlide) {
      this.cameraGlide.t = Math.min(1, this.cameraGlide.t + dt * 2.4);
      const ease = 1 - Math.pow(1 - this.cameraGlide.t, 3);
      this.core.camera.position.lerpVectors(this.cameraGlide.fromPos, this.cameraGlide.toPos, ease);
      this.core.controls.target.lerpVectors(this.cameraGlide.fromTarget, this.cameraGlide.toTarget, ease);
      if (this.cameraGlide.t >= 1) this.cameraGlide = null;
    }
    if (this.core.controls.enabled) {
      this.core.controls.update();
    }

    const reducedMotion = Boolean(this._ctx?.state?.exhibition?.environment?.reducedMotion);
    stepGlobalMaterialDynamics(this.clock, reducedMotion);
    for (let i = 0; i < this.nodes.length; i++) {
      stepCarrierItemDynamics(this.nodes[i].group, this.clock, i, reducedMotion);
      if (this.nodes[i].veil?.visible && !reducedMotion) {
        this.nodes[i].veil.rotation.y = this.clock * 1.1 + i * 0.5;
      }
    }

    const fountainGem = this.archGroup.getObjectByName('palace-fountain-gem');
    if (fountainGem && !reducedMotion) {
      fountainGem.rotation.y = this.clock * 0.8;
      fountainGem.position.y = 1.35 + Math.sin(this.clock * 2.0) * 0.10;
    }
    const radar = this.archGroup.getObjectByName('sandtable-radar');
    if (radar && !reducedMotion) {
      radar.rotation.y = -this.clock * 0.55;
    }

    this.core.renderer.render(this.scene, this.core.camera);
  }
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
