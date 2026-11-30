/**
 * Minest Universal Display System V2 — Spatial Breakthrough Engines 07 & 09 (`paradigms/machinery-matrix-engines.js`)
 *
 * Replaces flat CSS cards & HTML tables with functional 3D Spatial Apparatuses:
 *  - `07 · mechanical-atelier` -> **3D Brass Cogwheel Drum & Leitner Sorting Machine (`三维齿轮转鼓莱特纳分拣机`)**:
 *      Rotating 3D cylindrical brass drum with meshing cogwheels + **3 physical 3D Leitner Sorting Trays (`🔴 生疏 · 🔵 巩固 · 🟢 精通`)**!
 *      Sorting an item physically launches a 3D token off the drum along a parabolic trajectory into the target 3D tray,
 *      stacking visibly inside each tray and allowing 1-click weak-bin drilling!
 *  - `09 · periodic-matrix`    -> **3D Kinetic Pin-Sculpture & Elevation Matrix City (`三维动态升降高程矩阵城`)**:
 *      `inFORM`-style 3D telescoping prismatic towers arranged by element group & sequence; switching metrics
 *      (`★ 掌握度海拔` / `⚠ 薄弱优先高台` / `📏 复杂度高程`) smoothly morphs the 3D skyline height in real time!
 */

import * as THREE from 'three';
import { stepCarrierItemDynamics, stepGlobalMaterialDynamics } from '../render/carriers.js?v=10p10';
import { buildStandaloneCarrierGroup, getSharedParadigmWebGLCore } from './holo-console-engine.js?v=10p10';

const BIN_SPECS = [
  { box: 1, icon: '🔴', label: '生疏', x: -3.05, z: 2.35, color: '#f43f5e' },
  { box: 2, icon: '🔵', label: '巩固', x: 0.0, z: 2.55, color: '#38bdf8' },
  { box: 3, icon: '🟢', label: '精通', x: 3.05, z: 2.35, color: '#10b981' }
];

export class MachineryAndMatrix3DEngine {
  constructor(rootEl, callbacks = {}) {
    this.root = rootEl;
    this.callbacks = callbacks;
    this.core = getSharedParadigmWebGLCore();

    this.mode = 'mechanical-atelier'; // 'mechanical-atelier' (07) | 'periodic-matrix' (09)
    this.active = false;
    this._ctx = null;
    this.sceneKey = '';

    // 07 Mechanical Leitner Sorter state
    this.drumIndex = 0;
    this.drumAngle = 0;
    this.targetDrumAngle = 0;
    this.leitnerFilter = 0; // 0 = ALL, 1|2|3 = drill specific Leitner box
    this.leitnerBoxes = new Map(); // itemId -> 1|2|3
    this.flyingTokens = []; // { mesh, from, mid, to, t }
    this.binStacksGroup = new THREE.Group();

    // 09 Kinetic Pin-Matrix City state
    this.elevationMetric = 'gap'; // 'gap' (weakest tallest!) | 'mastery' | 'length'
    this.cityGroupFilter = 'ALL';
    this.masteryBoosts = new Map(); // itemId -> 1..5

    this.scene = new THREE.Scene();
    this.scene.environment = this.core.envTexture;
    this.rigGroup = new THREE.Group();
    this.drumRotor = new THREE.Group();
    this.itemsGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.scene.add(this.rigGroup, this.drumRotor, this.binStacksGroup, this.itemsGroup, this.fxGroup);

    this.setupLights();

    this.nodes = [];
    this.gears = [];
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.pointerDown = null;
    this.cameraGlide = null;
    this.clock = 0;
    this.lastTime = performance.now();

    this.buildDOM();
    this.bindEvents();
    this.animate = this.animate.bind(this);
  }

  setupLights() {
    const hemi = new THREE.HemisphereLight('#fef3c7', '#0f172a', 1.0);
    const key = new THREE.DirectionalLight('#fffbeb', 1.75);
    key.position.set(5, 11, 8);
    const rim = new THREE.PointLight('#38bdf8', 1.7, 26);
    rim.position.set(-5, 4, -3);
    this.scene.add(hemi, key, rim);
  }

  buildDOM() {
    this.root.innerHTML = `
      <div class="v2-s3d-workbench">
        <div class="v2-s3d-stage" data-mm-stage>
          <div class="v2-s3d-tophud" data-mm-tophud></div>
          <div class="v2-s3d-bottomhud" data-mm-bottomhud></div>
        </div>
      </div>
    `;
    this.stageEl = this.root.querySelector('[data-mm-stage]');
    this.topHudEl = this.root.querySelector('[data-mm-tophud]');
    this.bottomHudEl = this.root.querySelector('[data-mm-bottomhud]');
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const actBtn = e.target.closest('[data-mm-act]');
      if (!actBtn || !this._ctx) return;
      const act = actBtn.getAttribute('data-mm-act');

      if (act === 'drum-prev' || act === 'drum-next') {
        this.stepDrum(act === 'drum-next' ? 1 : -1);
      } else if (act === 'sort-box') {
        const box = Number(actBtn.getAttribute('data-box'));
        this.sortCurrentDrumItemToBox(box);
      } else if (act === 'filter-box') {
        this.leitnerFilter = Number(actBtn.getAttribute('data-box') || 0);
        this.drumIndex = 0;
        this.sceneKey = '';
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
      } else if (act === 'city-metric') {
        this.elevationMetric = actBtn.getAttribute('data-metric') || 'gap';
        this.recomputeCityTargetHeights();
        this.renderHUD();
      } else if (act === 'city-focus-weak') {
        this.focusWeakestCityTower();
      } else if (act === 'city-boost') {
        this.boostSelectedTowerMastery();
      } else if (act === 'city-cat') {
        this.cityGroupFilter = actBtn.getAttribute('data-cat') || 'ALL';
        this.recomputeCityTargetHeights();
        this.renderHUD();
      } else if (act === 'reset-cam') {
        this.resetCamera(false);
      }
    });

    this.stageEl.addEventListener('wheel', (e) => {
      if (this.mode === 'mechanical-atelier' && e.target === this.core.renderer.domElement) {
        e.preventDefault();
        const now = performance.now();
        if (now - (this._lastWheel || 0) < 85) return;
        this._lastWheel = now;
        this.stepDrum(e.deltaY > 0 ? 1 : -1);
      }
    }, { passive: false });

    this.stageEl.addEventListener('pointerdown', (e) => {
      if (e.target !== this.core.renderer.domElement) return;
      this.pointerDown = { x: e.clientX, y: e.clientY };
    });

    this.stageEl.addEventListener('pointerup', (e) => {
      if (!this.pointerDown || e.target !== this.core.renderer.domElement || !this._ctx) return;
      const moved = Math.hypot(e.clientX - this.pointerDown.x, e.clientY - this.pointerDown.y);
      this.pointerDown = null;
      if (moved > 6) return;

      const rect = this.core.renderer.domElement.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.core.camera);

      // 1. Check if user clicked one of the 3 physical 3D Leitner Sorting Trays!
      if (this.mode === 'mechanical-atelier') {
        const rigHits = this.raycaster.intersectObjects(this.rigGroup.children, true);
        for (const h of rigHits) {
          let o = h.object;
          while (o && !o.userData?.leitnerBin) o = o.parent;
          if (o?.userData?.leitnerBin) {
            this.sortCurrentDrumItemToBox(o.userData.leitnerBin);
            return;
          }
        }
      }

      // 2. Check item hit in Drum or Matrix City
      const searchTargets = this.mode === 'mechanical-atelier' ? this.drumRotor.children : this.itemsGroup.children;
      const hits = this.raycaster.intersectObjects(searchTargets, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj && !obj.userData?.itemId) obj = obj.parent;
        const id = obj?.userData?.itemId;
        const item = this._ctx.list.items.find((x) => x.id === id);
        if (item) {
          this.callbacks.onSelectItem?.(item);
          if (this.mode === 'mechanical-atelier') {
            const deckIdx = this.nodes.findIndex((n) => n.item.id === id);
            if (deckIdx >= 0) this.goToDrumIndex(deckIdx);
          } else {
            this.flyToCityNode(id);
          }
          this.renderHUD();
        }
      }
    });

    window.addEventListener('keydown', (e) => {
      if (!this.active || this.mode !== 'mechanical-atelier') return;
      if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return;
      if (['1', '2', '3'].includes(e.key)) {
        this.sortCurrentDrumItemToBox(Number(e.key));
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        this.stepDrum(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        this.stepDrum(-1);
      }
    });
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
    }
  }

  onCoreDetached() {
    this.active = false;
  }

  resetCamera(immediate = false) {
    const cfg = this.mode === 'mechanical-atelier'
      ? { pos: [0, 3.05, 8.85], target: [0, 0.25, 1.05] }
      : { pos: [0, 7.6, 10.8], target: [0, 0.9, 0] };
    if (immediate) {
      this.core.camera.position.set(...cfg.pos);
      this.core.controls.target.set(...cfg.target);
      this.core.controls.update();
      this.cameraGlide = null;
    } else {
      this.cameraGlide = {
        t: 0,
        fromPos: this.core.camera.position.clone(),
        toPos: new THREE.Vector3(...cfg.pos),
        fromTarget: this.core.controls.target.clone(),
        toTarget: new THREE.Vector3(...cfg.target)
      };
    }
  }

  render(list, state, selectedItemId = null) {
    if (!list) return;
    const activeId = selectedItemId || list.items[0]?.id || null;
    this._ctx = { list, state, selectedItemId: activeId };

    const key = JSON.stringify({
      mode: this.mode,
      listId: list.id,
      len: list.items.length,
      leitnerFilter: this.leitnerFilter,
      apps: list.items.map((it) => state.appearances[it.id])
    });

    if (key !== this.sceneKey) {
      this.sceneKey = key;
      this.rebuildScene(list, state);
    }

    if (this.mode === 'periodic-matrix') {
      this.recomputeCityTargetHeights();
      this.updateCitySelection(activeId);
    }
    this.renderHUD();
  }

  clearAll() {
    for (const grp of [this.rigGroup, this.drumRotor, this.binStacksGroup, this.itemsGroup, this.fxGroup]) {
      while (grp.children.length) {
        const ch = grp.children[0];
        grp.remove(ch);
        if (ch.geometry && !ch.geometry.userData?.shared) ch.geometry.dispose?.();
        if (ch.material && !ch.material.userData?.shared) ch.material.dispose?.();
      }
    }
    this.nodes = [];
    this.gears = [];
    this.flyingTokens = [];
  }

  rebuildScene(list, state) {
    this.clearAll();
    if (this.mode === 'mechanical-atelier') {
      this.buildMechanicalLeitnerMachine(list, state);
    } else {
      this.buildKineticMatrixCity(list, state);
    }
  }

  /* ─────────────────────── 07 · 3D Brass Drum & Leitner Sorter ─────────────────────── */

  getFilteredDrumItems(list) {
    if (!this.leitnerFilter) return list.items;
    const matched = list.items.filter((it) => (this.leitnerBoxes.get(it.id) || 0) === this.leitnerFilter);
    return matched.length ? matched : list.items;
  }

  buildMechanicalLeitnerMachine(list, state) {
    this.scene.background = new THREE.Color('#0c0a09');
    this.scene.fog = new THREE.FogExp2('#0c0a09', 0.022);

    const brassMat = new THREE.MeshPhysicalMaterial({ color: '#d4af37', roughness: 0.24, metalness: 0.90, clearcoat: 0.4 });
    const darkIronMat = new THREE.MeshPhysicalMaterial({ color: '#1c1917', roughness: 0.42, metalness: 0.78 });
    const walnutDeskMat = new THREE.MeshPhysicalMaterial({ color: '#291d16', roughness: 0.36, metalness: 0.15, clearcoat: 0.45 });

    // Workbench surface
    const desk = new THREE.Mesh(new THREE.BoxGeometry(15, 0.3, 10), walnutDeskMat);
    desk.position.set(0, -1.65, 1.0);
    this.rigGroup.add(desk);

    // Central horizontal brass axle + twin A-frame stanchions + meshing cogwheels
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.6, 24), brassMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 1.25, -0.5);
    this.rigGroup.add(axle);

    for (const sx of [-2.65, 2.65]) {
      const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 2.85, 16), darkIronMat);
      stanchion.position.set(sx, -0.15, -0.5);
      this.rigGroup.add(stanchion);

      const gear = create3DCogwheel(0.92, 16, brassMat);
      gear.rotation.y = Math.PI / 2;
      gear.position.set(sx * 0.92, 1.25, -0.5);
      this.rigGroup.add(gear);
      this.gears.push({ mesh: gear, speed: 1.0 });

      const pinion = create3DCogwheel(0.48, 9, darkIronMat);
      pinion.rotation.y = Math.PI / 2;
      pinion.position.set(sx * 0.96, 0.12, 0.25);
      this.rigGroup.add(pinion);
      this.gears.push({ mesh: pinion, speed: -1.85 });
    }

    // Front golden inspection frame reticle
    const frameRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.025, 12, 48),
      new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.68 })
    );
    frameRing.position.set(0, 1.25, 2.02);
    this.rigGroup.add(frameRing);

    // 3 Physical 3D Leitner Sorting Chutes / Trays (`🔴 Box 1`, `🔵 Box 2`, `🟢 Box 3`)!
    BIN_SPECS.forEach((b) => {
      const trayGroup = new THREE.Group();
      trayGroup.position.set(b.x, -1.32, b.z);
      trayGroup.userData.leitnerBin = b.box;

      const trayBase = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.22, 1.55), darkIronMat);
      const trayRim = new THREE.Mesh(
        new THREE.BoxGeometry(2.25, 0.10, 1.65),
        new THREE.MeshPhysicalMaterial({ color: b.color, roughness: 0.25, metalness: 0.55, emissive: new THREE.Color(b.color), emissiveIntensity: 0.24 })
      );
      trayRim.position.y = 0.12;
      trayBase.userData.leitnerBin = b.box;
      trayRim.userData.leitnerBin = b.box;
      // Inclined brass chute guide rail from drum window down to each Leitner tray
      const chuteCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(b.x * 0.25, 0.15, 0.65),
        new THREE.Vector3(b.x * 0.65, -0.55, b.z * 0.58),
        new THREE.Vector3(b.x, -1.16, b.z - 0.65)
      );
      const chuteRail = new THREE.Mesh(
        new THREE.TubeGeometry(chuteCurve, 18, 0.024, 8, false),
        new THREE.MeshPhysicalMaterial({ color: '#d4af37', roughness: 0.26, metalness: 0.88 })
      );
      this.rigGroup.add(chuteRail);
      trayGroup.add(trayBase, trayRim);
      this.rigGroup.add(trayGroup);
    });

    // Mount active deck around the 3D cylindrical brass drum!
    this.drumRotor.position.set(0, 1.25, -0.5);
    const deck = this.getFilteredDrumItems(list);
    const R = 2.35;

    deck.forEach((item, idx) => {
      const theta = (idx / Math.max(1, deck.length)) * Math.PI * 2;
      const spoke = new THREE.Group();
      spoke.position.set(0, Math.sin(theta) * R, Math.cos(theta) * R);
      spoke.rotation.x = -theta;

      const carrier = buildStandaloneCarrierGroup(item, state.appearances[item.id], idx, false);
      carrier.scale.setScalar(0.86);
      spoke.add(carrier);
      this.drumRotor.add(spoke);

      this.nodes.push({ item, spoke, group: carrier, theta });
    });

    this.drumIndex = Math.min(this.drumIndex, Math.max(0, deck.length - 1));
    this.goToDrumIndex(this.drumIndex, true);
    this.rebuildBinStacks();
  }

  goToDrumIndex(idx, immediate = false) {
    if (!this.nodes.length) return;
    const n = this.nodes.length;
    this.drumIndex = ((idx % n) + n) % n;
    this.targetDrumAngle = (this.drumIndex / n) * Math.PI * 2;
    if (immediate) this.drumAngle = this.targetDrumAngle;
    const activeNode = this.nodes[this.drumIndex];
    if (activeNode && this._ctx) {
      this._ctx.selectedItemId = activeNode.item.id;
      this.callbacks.onSelectItem?.(activeNode.item);
    }
    this.renderHUD();
  }

  stepDrum(delta) {
    this.goToDrumIndex(this.drumIndex + delta);
  }

  sortCurrentDrumItemToBox(boxNum) {
    if (!this.nodes.length || !this._ctx) return;
    const curNode = this.nodes[this.drumIndex];
    if (!curNode) return;
    const bin = BIN_SPECS.find((b) => b.box === boxNum) || BIN_SPECS[1];

    this.leitnerBoxes.set(curNode.item.id, boxNum);

    // Spawn physical 3D parabolic flying token from the drum front window straight into the target 3D Leitner Tray!
    const flyToken = buildStandaloneCarrierGroup(curNode.item, this._ctx.state.appearances[curNode.item.id], this.drumIndex, false);
    flyToken.scale.setScalar(0.62);
    const from = new THREE.Vector3(0, 1.25, 1.85);
    const to = new THREE.Vector3(bin.x + (Math.random() - 0.5) * 0.4, -1.02, bin.z);
    const mid = new THREE.Vector3(bin.x * 0.55, 2.35, 2.55);
    flyToken.position.copy(from);
    this.fxGroup.add(flyToken);
    this.flyingTokens.push({ mesh: flyToken, from, mid, to, t: 0 });

    this.rebuildBinStacks();
    this.stepDrum(1);
  }

  rebuildBinStacks() {
    while (this.binStacksGroup.children.length) {
      const ch = this.binStacksGroup.children[0];
      this.binStacksGroup.remove(ch);
      ch.geometry?.dispose?.();
      ch.material?.dispose?.();
    }
    const slabGeo = new THREE.BoxGeometry(1.55, 0.065, 1.05);
    BIN_SPECS.forEach((b) => {
      let count = 0;
      for (const v of this.leitnerBoxes.values()) {
        if (v === b.box) count++;
      }
      const slabs = Math.min(12, count);
      const mat = new THREE.MeshPhysicalMaterial({ color: b.color, roughness: 0.3, metalness: 0.35 });
      for (let s = 0; s < slabs; s++) {
        const m = new THREE.Mesh(slabGeo, mat);
        m.position.set(b.x, -1.14 + s * 0.075, b.z);
        m.rotation.y = (s % 2 === 0 ? 1 : -1) * 0.04;
        this.binStacksGroup.add(m);
      }
    });
  }

  /* ─────────────────────── 09 · 3D Kinetic Pin-Sculpture Matrix City ─────────────────────── */

  getEffectiveMastery(item) {
    return this.masteryBoosts.get(item.id) ?? item.mastery ?? 3;
  }

  buildKineticMatrixCity(list, state) {
    this.scene.background = new THREE.Color('#060a14');
    this.scene.fog = new THREE.FogExp2('#060a14', 0.018);

    const items = list.items;
    const cols = Math.max(5, Math.min(10, Math.ceil(Math.sqrt(items.length * 1.35))));
    const rows = Math.ceil(items.length / cols);
    const stepX = 1.48;
    const stepZ = 1.48;

    const basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(cols * stepX + 2.2, 0.28, rows * stepZ + 2.2),
      new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.25, metalness: 0.65, clearcoat: 0.6 })
    );
    basePlate.position.y = -0.15;
    this.rigGroup.add(basePlate);

    const pillarGeo = new THREE.BoxGeometry(1.06, 1.0, 1.06);
    pillarGeo.userData.shared = true;

    items.forEach((item, idx) => {
      const c = idx % cols;
      const r = Math.floor(idx / cols);
      const x = (c - (cols - 1) * 0.5) * stepX;
      const z = (r - (rows - 1) * 0.5) * stepZ;

      const towerMat = new THREE.MeshPhysicalMaterial({
        color: '#1e293b',
        roughness: 0.22,
        metalness: 0.55,
        clearcoat: 0.7,
        emissive: new THREE.Color('#38bdf8'),
        emissiveIntensity: 0.18
      });

      const pillar = new THREE.Mesh(pillarGeo, towerMat);
      pillar.position.set(x, 0.5, z);
      pillar.userData.itemId = item.id;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.94, 0.06, 0.94),
        new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.2, metalness: 0.85 })
      );
      cap.position.set(x, 1.03, z);
      cap.userData.itemId = item.id;
      this.itemsGroup.add(pillar, cap);

      const carrier = buildStandaloneCarrierGroup(item, state.appearances[item.id], idx, false);
      carrier.position.set(x, 1.35, z);
      carrier.rotation.x = -0.34;
      carrier.scale.setScalar(0.68);
      this.itemsGroup.add(carrier);

      this.nodes.push({
        item,
        pillar,
        cap,
        group: carrier,
        x,
        z,
        curH: 0.8,
        targetH: 1.2
      });
    });

    this.recomputeCityTargetHeights(true);
  }

  recomputeCityTargetHeights(immediate = false) {
    if (this.mode !== 'periodic-matrix') return;
    for (const n of this.nodes) {
      const m = this.getEffectiveMastery(n.item);
      const cat = n.item.category || 'General';
      const filteredOut = this.cityGroupFilter !== 'ALL' && cat !== this.cityGroupFilter;

      let h;
      let hex;
      if (this.elevationMetric === 'gap') {
        // Weakest items tower highest as urgent priority beacons!
        h = 0.45 + (6 - m) * 0.68;
        hex = m <= 2 ? '#f43f5e' : (m === 3 ? '#f59e0b' : '#10b981');
      } else if (this.elevationMetric === 'length') {
        const len = String(n.item.text || '').length;
        h = 0.45 + Math.min(3.6, len * 0.19);
        hex = '#a78bfa';
      } else {
        h = 0.45 + m * 0.65;
        hex = m >= 4 ? '#10b981' : (m === 3 ? '#38bdf8' : '#f43f5e');
      }

      if (filteredOut) {
        h = 0.18;
        hex = '#1e293b';
      }

      n.targetH = h;
      n.pillar.material.color.set(hex);
      n.pillar.material.emissive.set(hex);
      n.pillar.material.emissiveIntensity = filteredOut ? 0.02 : 0.22;
      if (immediate) n.curH = h;
    }
  }

  focusWeakestCityTower() {
    if (!this.nodes.length) return;
    let weakest = this.nodes[0];
    for (const n of this.nodes) {
      if (this.getEffectiveMastery(n.item) < this.getEffectiveMastery(weakest.item)) {
        weakest = n;
      }
    }
    this.callbacks.onSelectItem?.(weakest.item);
    this.flyToCityNode(weakest.item.id);
    this.renderHUD();
  }

  boostSelectedTowerMastery() {
    if (!this._ctx) return;
    const item = this._ctx.list.items.find((x) => x.id === this._ctx.selectedItemId) || this._ctx.list.items[0];
    if (!item) return;
    const nextM = (this.getEffectiveMastery(item) % 5) + 1;
    this.masteryBoosts.set(item.id, nextM);
    this.recomputeCityTargetHeights(false);
    this.renderHUD();
  }

  flyToCityNode(itemId) {
    const n = this.nodes.find((x) => x.item.id === itemId);
    if (!n) return;
    this.updateCitySelection(itemId);
    const target = new THREE.Vector3(n.x, n.targetH + 0.4, n.z);
    const cam = new THREE.Vector3(n.x, n.targetH + 3.2, n.z + 4.4);
    this.cameraGlide = {
      t: 0,
      fromPos: this.core.camera.position.clone(),
      toPos: cam,
      fromTarget: this.core.controls.target.clone(),
      toTarget: target
    };
  }

  updateCitySelection(activeId) {
    for (const n of this.nodes) {
      const halo = n.group?.getObjectByName('selection-halo');
      if (halo) halo.visible = n.item.id === activeId;
    }
  }

  renderHUD() {
    if (!this._ctx || !this.topHudEl || !this.bottomHudEl) return;
    const { list, selectedItemId } = this._ctx;

    if (this.mode === 'mechanical-atelier') {
      const counts = { 1: 0, 2: 0, 3: 0 };
      for (const v of this.leitnerBoxes.values()) counts[v] = (counts[v] || 0) + 1;
      const curNode = this.nodes[this.drumIndex];

      this.topHudEl.innerHTML = `
        <div class="s3d-pill-bar">
          <button type="button" class="s3d-btn ${this.leitnerFilter === 0 ? 'is-on' : ''}" data-mm-act="filter-box" data-box="0">ALL ${list.items.length}</button>
          ${BIN_SPECS.map((b) => `
            <button type="button" class="s3d-btn ${this.leitnerFilter === b.box ? 'is-on' : ''}" data-mm-act="filter-box" data-box="${b.box}" title="仅装载该分拣箱特训">
              ${b.icon} ${counts[b.box]}
            </button>
          `).join('')}
          <button type="button" class="s3d-btn" data-mm-act="reset-cam" title="正视机台">⟲</button>
        </div>
      `;

      this.bottomHudEl.innerHTML = curNode ? `
        <div class="s3d-pill-bar">
          <button type="button" class="v2-glass-icon" data-mm-act="drum-prev" title="拨转上一档">▲</button>
          <b style="color:#fef9c3;font-size:14px;padding:0 6px">${esc(curNode.item.text)}</b>
          <button type="button" class="v2-glass-icon" data-mm-act="drum-next" title="拨转下一档">▼</button>
          <span class="v2-divider"></span>
          ${BIN_SPECS.map((b) => `
            <button type="button" class="s3d-btn" data-mm-act="sort-box" data-box="${b.box}" title="弹射分拣入 ${b.label} 槽 (快捷键 ${b.box})">
              ${b.icon} ${b.label}
            </button>
          `).join('')}
        </div>
      ` : '';
    } else {
      const activeItem = list.items.find((x) => x.id === selectedItemId) || list.items[0];
      const curM = activeItem ? this.getEffectiveMastery(activeItem) : 3;
      const cats = ['ALL', ...new Set(list.items.map((it) => it.category || 'General'))];

      this.topHudEl.innerHTML = `
        <div class="s3d-pill-bar">
          <button type="button" class="s3d-btn ${this.elevationMetric === 'gap' ? 'is-on' : ''}" data-mm-act="city-metric" data-metric="gap" title="薄弱难点高耸突显">⚠ 难点高耸</button>
          <button type="button" class="s3d-btn ${this.elevationMetric === 'mastery' ? 'is-on' : ''}" data-mm-act="city-metric" data-metric="mastery" title="掌握度摩天峰">★ 掌握海拔</button>
          <button type="button" class="s3d-btn ${this.elevationMetric === 'length' ? 'is-on' : ''}" data-mm-act="city-metric" data-metric="length" title="词汇复杂度海拔">📏 词长海拔</button>
          <button type="button" class="s3d-btn" data-mm-act="city-focus-weak" title="飞往最薄弱词条柱">🎯 寻洼</button>
          <button type="button" class="s3d-btn" data-mm-act="reset-cam" title="俯瞰全城">⟲</button>
        </div>
      `;

      this.bottomHudEl.innerHTML = `
        <div class="s3d-pill-bar">
          ${cats.slice(0, 6).map((c) => `
            <button type="button" class="s3d-btn ${this.cityGroupFilter === c ? 'is-on' : ''}" data-mm-act="city-cat" data-cat="${esc(c)}">
              ${c === 'ALL' ? '✦' : esc(c)}
            </button>
          `).join('')}
          ${activeItem ? `
            <span class="v2-divider"></span>
            <b style="color:#f8fafc;font-size:12.5px">${esc(activeItem.text)}</b>
            <button type="button" class="s3d-btn is-on" data-mm-act="city-boost" title="点击升降该柱掌握度等级">★${curM} ⬆</button>
          ` : ''}
        </div>
      `;
    }
  }

  animate(now) {
    if (!this.active) return;
    requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.clock += dt;

    if (this.cameraGlide) {
      this.cameraGlide.t = Math.min(1, this.cameraGlide.t + dt * 2.6);
      const ease = 1 - Math.pow(1 - this.cameraGlide.t, 3);
      this.core.camera.position.lerpVectors(this.cameraGlide.fromPos, this.cameraGlide.toPos, ease);
      this.core.controls.target.lerpVectors(this.cameraGlide.fromTarget, this.cameraGlide.toTarget, ease);
      if (this.cameraGlide.t >= 1) this.cameraGlide = null;
    }
    this.core.controls.update();

    const reducedMotion = Boolean(this._ctx?.state?.exhibition?.environment?.reducedMotion);
    stepGlobalMaterialDynamics(this.clock, reducedMotion);

    if (this.mode === 'mechanical-atelier') {
      // Shortest angular delta rotation for the brass drum + synchronized gear meshing!
      let diff = this.targetDrumAngle - this.drumAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const stepRot = diff * Math.min(1, dt * 8.5);
      this.drumAngle += stepRot;
      this.drumRotor.rotation.x = this.drumAngle;

      for (const g of this.gears) {
        g.mesh.rotation.x += stepRot * g.speed * 1.8 + (reducedMotion ? 0 : dt * 0.12 * g.speed);
      }

      // Parabolic flight of sorted cards into the 3 physical 3D Leitner Trays!
      for (let i = this.flyingTokens.length - 1; i >= 0; i--) {
        const ft = this.flyingTokens[i];
        ft.t = Math.min(1, ft.t + dt * 2.4);
        const u = 1 - ft.t;
        ft.mesh.position.set(
          u * u * ft.from.x + 2 * u * ft.t * ft.mid.x + ft.t * ft.t * ft.to.x,
          u * u * ft.from.y + 2 * u * ft.t * ft.mid.y + ft.t * ft.t * ft.to.y,
          u * u * ft.from.z + 2 * u * ft.t * ft.mid.z + ft.t * ft.t * ft.to.z
        );
        ft.mesh.rotation.x = ft.t * Math.PI * 0.45;
        ft.mesh.scale.setScalar(0.62 * (1 - ft.t * 0.35));
        if (ft.t >= 1) {
          this.fxGroup.remove(ft.mesh);
          this.flyingTokens.splice(i, 1);
        }
      }

      for (let i = 0; i < this.nodes.length; i++) {
        const nd = this.nodes[i];
        const isFront = i === this.drumIndex;
        const targetS = isFront ? 1.32 : 0.82;
        const curS = nd.group.scale.x + (targetS - nd.group.scale.x) * Math.min(1, dt * 9.0);
        nd.group.scale.setScalar(curS);
        const targetZ = isFront ? 0.42 : 0.0;
        nd.group.position.z += (targetZ - nd.group.position.z) * Math.min(1, dt * 9.0);
        stepCarrierItemDynamics(nd.group, this.clock, i, reducedMotion);
      }
    } else {
      // Smoothly telescope 3D Matrix City prismatic pillars toward `targetH`!
      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        n.curH += (n.targetH - n.curH) * Math.min(1, dt * 7.5);
        n.pillar.scale.y = Math.max(0.1, n.curH);
        n.pillar.position.y = n.curH * 0.5;
        if (n.cap) n.cap.position.y = n.curH + 0.03;
        n.group.position.y = n.curH + 0.50 + (reducedMotion ? 0 : Math.sin(this.clock * 1.6 + i * 0.4) * 0.03);
        stepCarrierItemDynamics(n.group, this.clock, i, reducedMotion);
      }
    }

    this.core.renderer.render(this.scene, this.core.camera);
  }
}

function create3DCogwheel(radius, teethCount, material) {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.12, 10, 36), material);
  g.add(rim);
  for (let s = 0; s < 4; s++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.85, radius * 0.09, radius * 0.08), material);
    spoke.rotation.z = (s / 4) * Math.PI;
    g.add(spoke);
  }
  const toothGeo = new THREE.BoxGeometry(radius * 0.16, radius * 0.22, radius * 0.14);
  for (let t = 0; t < teethCount; t++) {
    const a = (t / teethCount) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, material);
    tooth.position.set(Math.cos(a) * (radius + radius * 0.12), Math.sin(a) * (radius + radius * 0.12), 0);
    tooth.rotation.z = a;
    g.add(tooth);
  }
  return g;
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
