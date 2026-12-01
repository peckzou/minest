/**
 * Minest Universal Display System V2 — Breakthrough Spatial Engines 05, 06 & 10 (`paradigms/spatial3d-paradigms.js`)
 *
 *  - `05 · knowledge-galaxy` -> **3D Celestial Orrery & Mastery Gravity System (`三维浑天运行仪与引力星系`)**:
 *      Category Suns with brass ecliptic rings + planetary orbits whose radius encodes Mastery (`Lv.5` inner golden core,
 *      `Lv.1` outer comet belt); boosting mastery physically pulls planets inward!
 *  - `06 · chrono-timeline`  -> **3D Ebbinghaus Ascending Spiral Tower (`三维艾宾浩斯螺旋记忆塔`)**:
 *      5-stratum (`Day 0 -> +1d -> +3d -> +7d -> +30d`) 3D helical staircase rising around a luminous chrono-core,
 *      with helical camera flight & 1-click upward stratum promotion (`⬆ 晋升`).
 *  - `10 · focus-arena`      -> **3D Quiz Gauntlet, A/B Dual-Turntable Compare & 360° Recall (`三维靶台闯关与双台对照室`)**:
 *      1. `🎯 闯关` (`gauntlet`): 3 pedestals rise in 3D (`1 target + 2 distractors`); click the matching 3D artifact
 *         from its definition clue — wrong pedestals sink into the floor, right pedestal ascends in gold!
 *      2. `⚖ 对照` (`compare`): Left & Right synchronized 3D turntables comparing two items side-by-side in 3D!
 *      3. `👁 特写` (`recall`): 2.1× 360° hero turntable + frosted blur recall bar + `🔴 🔵 🟢` rating orbs.
 */

import * as THREE from 'three';
import { stepCarrierItemDynamics, stepGlobalMaterialDynamics } from '../render/carriers.js?v=10p10';
import { buildStandaloneCarrierGroup, getSharedParadigmWebGLCore } from './holo-console-engine.js?v=10p10';

const PALETTE = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#f472b6', '#fb923c', '#2dd4bf'];
const SPIRAL_STRATA = [
  { lv: 1, tag: 'D0 初识', color: '#f43f5e' },
  { lv: 2, tag: '+1d 复现', color: '#fb923c' },
  { lv: 3, tag: '+3d 巩固', color: '#38bdf8' },
  { lv: 4, tag: '+7d 深化', color: '#a78bfa' },
  { lv: 5, tag: '+30d 殿堂', color: '#10b981' }
];

export class Spatial3DParadigmsEngine {
  constructor(rootEl, callbacks = {}) {
    this.root = rootEl;
    this.callbacks = callbacks;
    this.core = getSharedParadigmWebGLCore();

    this.mode = 'knowledge-galaxy'; // 'knowledge-galaxy' | 'chrono-timeline' | 'focus-arena'
    this.active = false;
    this._ctx = null;
    this.sceneKey = '';

    // Shared live mastery adjustments across 05, 06, 10
    this.masteryOverrides = new Map(); // itemId -> 1..5

    // 05 Celestial Orrery state
    this.orreryLayout = 'solar'; // 'solar' (Multi-Sun Subject Systems) | 'gravity' (Central Mastery Gravity Well)
    this.galaxyCatFilter = 'ALL';

    // 06 Ebbinghaus Spiral Tower state
    this.spiralAltitude = 0.25; // 0..1 helical elevator progress
    this.spiralMaxHeight = 12.5;

    // 10 Arena state (`gauntlet` | `compare` | `recall`)
    this.arenaSubMode = 'gauntlet';
    this.recallMasked = true;
    this.autoTour = false;
    this.autoTourTimer = 0;
    this.compareRightIdx = 1;

    // Gauntlet 3-pedestal quiz state
    this.quizTargetId = null;
    this.quizOptionIds = [];
    this.quizSunkIds = new Set();
    this.quizSolved = false;
    this.quizStreak = 0;
    this.quizScore = 0;

    this.scene = new THREE.Scene();
    this.scene.environment = this.core.envTexture;
    this.worldGroup = new THREE.Group();
    this.edgesGroup = new THREE.Group();
    this.itemsGroup = new THREE.Group();
    this.scene.add(this.worldGroup, this.edgesGroup, this.itemsGroup);

    this.setupLights();

    this.nodes = [];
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
    this.hemiLight = new THREE.HemisphereLight('#e0f2fe', '#0f172a', 0.98);
    this.keyLight = new THREE.DirectionalLight('#fff7ed', 1.6);
    this.keyLight.position.set(5, 12, 8);
    this.spotLight = new THREE.SpotLight('#fef3c7', 3.4, 28, Math.PI * 0.25, 0.45, 1);
    this.spotLight.position.set(0, 8.2, 3.8);
    this.rimLight = new THREE.PointLight('#38bdf8', 1.7, 24);
    this.rimLight.position.set(-4, 4, -4);
    this.scene.add(this.hemiLight, this.keyLight, this.spotLight, this.rimLight);
  }

  buildDOM() {
    this.root.innerHTML = `
      <div class="v2-s3d-workbench">
        <div class="v2-s3d-stage" data-s3d-stage>
          <div class="v2-s3d-tophud" data-s3d-tophud></div>
          <div class="v2-s3d-bottomhud" data-s3d-bottomhud></div>
        </div>
      </div>
    `;
    this.stageEl = this.root.querySelector('[data-s3d-stage]');
    this.topHudEl = this.root.querySelector('[data-s3d-tophud]');
    this.bottomHudEl = this.root.querySelector('[data-s3d-bottomhud]');
  }

  getMastery(item) {
    return this.masteryOverrides.get(item.id) ?? item.mastery ?? 3;
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const actBtn = e.target.closest('[data-s3d-act]');
      if (actBtn) {
        this.handleAction(actBtn.getAttribute('data-s3d-act'), actBtn);
        return;
      }

      const jumpBtn = e.target.closest('[data-s3d-jump]');
      if (jumpBtn && this._ctx) {
        const ratio = parseFloat(jumpBtn.getAttribute('data-s3d-jump'));
        if (Number.isFinite(ratio)) this.scrubSpiralElevator(ratio);
        return;
      }

      const rateBtn = e.target.closest('[data-s3d-rate]');
      if (rateBtn && this._ctx) {
        const stars = Number(rateBtn.getAttribute('data-s3d-rate'));
        const id = this._ctx.selectedItemId || this._ctx.list.items[0]?.id;
        if (id) {
          this.masteryOverrides.set(id, stars);
          this.stepItem(1);
        }
      }
    });

    this.root.addEventListener('input', (e) => {
      if (e.target.matches('[data-s3d-zslider]')) {
        this.scrubSpiralElevator(parseFloat(e.target.value));
      }
    });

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

      const hits = this.raycaster.intersectObjects(this.itemsGroup.children, true);
      if (!hits.length) return;
      let obj = hits[0].object;
      while (obj && !obj.userData?.itemId) obj = obj.parent;
      const id = obj?.userData?.itemId;
      const item = this._ctx.list.items.find((x) => x.id === id);
      if (!item) return;

      // In Gauntlet 3-pedestal quiz mode, clicking a 3D pedestal answers the challenge!
      if (this.mode === 'focus-arena' && this.arenaSubMode === 'gauntlet') {
        this.evaluateGauntletGuess(id);
        return;
      }

      this.callbacks.onSelectItem?.(item);
      if (this.mode === 'knowledge-galaxy') {
        this.flyToNode(id);
      } else if (this.mode === 'chrono-timeline') {
        const node = this.nodes.find((n) => n.item.id === id);
        if (node) this.scrubSpiralElevator(node.heightRatio);
      }
    });

    this.stageEl.addEventListener('wheel', (e) => {
      if (this.mode === 'chrono-timeline' && e.target === this.core.renderer.domElement) {
        e.preventDefault();
        const delta = (e.deltaY > 0 ? -1 : 1) * 0.045;
        this.scrubSpiralElevator(Math.min(1, Math.max(0, this.spiralAltitude + delta)));
      }
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (!this.active || this.mode !== 'focus-arena') return;
      if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return;
      if (e.code === 'Space' && this.arenaSubMode === 'recall') {
        e.preventDefault();
        this.recallMasked = !this.recallMasked;
        this.renderHUD();
      } else if (e.key === 'ArrowRight') {
        this.stepItem(1);
      } else if (e.key === 'ArrowLeft') {
        this.stepItem(-1);
      } else if (['1', '2', '3'].includes(e.key) && this._ctx) {
        if (this.arenaSubMode === 'gauntlet' && this.quizOptionIds[Number(e.key) - 1]) {
          this.evaluateGauntletGuess(this.quizOptionIds[Number(e.key) - 1]);
        } else if (this.arenaSubMode === 'recall') {
          const map = { '1': 2, '2': 4, '3': 5 };
          const id = this._ctx.selectedItemId || this._ctx.list.items[0]?.id;
          if (id) {
            this.masteryOverrides.set(id, map[e.key]);
            this.stepItem(1);
          }
        }
      }
    });
  }

  handleAction(act, btn) {
    if (!this._ctx) return;
    if (act === 'orrery-solar' || act === 'orrery-gravity') {
      this.orreryLayout = act === 'orrery-solar' ? 'solar' : 'gravity';
      this.sceneKey = '';
      this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
    } else if (act === 'galaxy-cat') {
      this.galaxyCatFilter = btn.getAttribute('data-cat') || 'ALL';
      this.updateSelectionVisuals();
      this.renderHUD();
    } else if (act === 'promote-mastery') {
      const item = this._ctx.list.items.find((x) => x.id === this._ctx.selectedItemId) || this._ctx.list.items[0];
      if (item) {
        const nextM = Math.min(5, (this.getMastery(item) % 5) + 1);
        this.masteryOverrides.set(item.id, nextM);
        this.sceneKey = '';
        this.render(this._ctx.list, this._ctx.state, item.id);
        if (this.mode === 'chrono-timeline') {
          this.scrubSpiralElevator((nextM - 1) / 4);
        }
      }
    } else if (act === 'arena-submode') {
      this.arenaSubMode = btn.getAttribute('data-sub') || 'gauntlet';
      if (this.arenaSubMode === 'gauntlet') this.dealGauntletRound(this._ctx.list, true);
      this.sceneKey = '';
      this.resetCameraForMode(false);
      this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
    } else if (act === 'quiz-choice') {
      this.evaluateGauntletGuess(btn.getAttribute('data-id'));
    } else if (act === 'quiz-next') {
      this.dealGauntletRound(this._ctx.list, true);
      this.sceneKey = '';
      this.render(this._ctx.list, this._ctx.state, this.quizTargetId);
    } else if (act === 'compare-next-b') {
      this.compareRightIdx = (this.compareRightIdx + 1) % Math.max(1, this._ctx.list.items.length);
      this.sceneKey = '';
      this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
    } else if (act === 'reset-cam') {
      this.resetCameraForMode(false);
    } else if (act === 'prev-item') {
      this.stepItem(-1);
    } else if (act === 'next-item') {
      this.stepItem(1);
    } else if (act === 'toggle-mask') {
      this.recallMasked = !this.recallMasked;
      this.renderHUD();
    } else if (act === 'toggle-tour') {
      this.autoTour = !this.autoTour;
      this.autoTourTimer = 0;
      this.renderHUD();
    }
  }

  setModeAndActivate(mode, active) {
    const modeChanged = this.mode !== mode;
    this.mode = mode;
    this.active = Boolean(active);
    if (this.active) {
      this.core.attachTo(this.stageEl, this);
      this.core.controls.enableZoom = true;
      if (modeChanged) {
        this.sceneKey = '';
        this.resetCameraForMode(true);
      }
      this.lastTime = performance.now();
      requestAnimationFrame(this.animate);
    }
  }

  onCoreDetached() {
    this.active = false;
  }

  resetCameraForMode(immediate = false) {
    let cfg;
    if (this.mode === 'knowledge-galaxy') {
      cfg = { pos: [0, 5.2, 12.8], target: [0, 0, 0] };
    } else if (this.mode === 'chrono-timeline') {
      const y = this.spiralAltitude * this.spiralMaxHeight;
      cfg = { pos: [0, y + 2.6, 8.2], target: [0, y + 0.6, 0] };
    } else if (this.arenaSubMode === 'gauntlet') {
      cfg = { pos: [0, 1.9, 6.8], target: [0, 0.7, 0] };
    } else if (this.arenaSubMode === 'compare') {
      cfg = { pos: [0, 1.75, 6.4], target: [0, 0.65, 0] };
    } else {
      cfg = { pos: [0, 1.35, 4.35], target: [0, 0.55, 0] };
    }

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

  stepItem(delta) {
    if (!this._ctx?.list?.items?.length) return;
    const items = this._ctx.list.items;
    if (this.mode === 'focus-arena' && this.arenaSubMode === 'gauntlet') {
      this.dealGauntletRound(this._ctx.list, true);
      this.sceneKey = '';
      this.render(this._ctx.list, this._ctx.state, this.quizTargetId);
      return;
    }
    const curIdx = Math.max(0, items.findIndex((x) => x.id === this._ctx.selectedItemId));
    const nextIdx = (curIdx + delta + items.length) % items.length;
    const nextItem = items[nextIdx];
    if (this.mode === 'focus-arena') this.recallMasked = true;
    if (nextItem) {
      this.render(this._ctx.list, this._ctx.state, nextItem.id);
      this.callbacks.onSelectItem?.(nextItem);
    }
  }

  scrubSpiralElevator(ratio) {
    this.spiralAltitude = Math.min(1, Math.max(0, ratio));
    const y = this.spiralAltitude * this.spiralMaxHeight;
    const orbitAngle = this.spiralAltitude * Math.PI * 1.4;
    this.cameraGlide = {
      t: 0,
      fromPos: this.core.camera.position.clone(),
      toPos: new THREE.Vector3(Math.sin(orbitAngle) * 7.8, y + 2.4, Math.cos(orbitAngle) * 7.8),
      fromTarget: this.core.controls.target.clone(),
      toTarget: new THREE.Vector3(0, y + 0.6, 0)
    };
    const slider = this.bottomHudEl?.querySelector('[data-s3d-zslider]');
    if (slider) slider.value = String(this.spiralAltitude);
  }

  flyToNode(itemId) {
    const node = this.nodes.find((n) => n.item.id === itemId);
    if (!node) return;
    const wp = node.group.position.clone();
    const camPos = wp.clone().add(new THREE.Vector3(0, 1.8, 4.6));
    this.cameraGlide = {
      t: 0,
      fromPos: this.core.camera.position.clone(),
      toPos: camPos,
      fromTarget: this.core.controls.target.clone(),
      toTarget: wp
    };
  }

  dealGauntletRound(list, advanceTarget = false) {
    const items = list.items;
    if (!items.length) return;
    let tIdx = items.findIndex((x) => x.id === this.quizTargetId);
    if (tIdx < 0 || advanceTarget) {
      tIdx = (tIdx + 1) % items.length;
    }
    const target = items[tIdx];
    this.quizTargetId = target.id;
    this.quizSunkIds.clear();
    this.quizSolved = false;

    const pool = items.filter((x) => x.id !== target.id);
    const d1 = pool[(tIdx * 3 + 2) % Math.max(1, pool.length)] || target;
    const d2 = pool[(tIdx * 5 + 7) % Math.max(1, pool.length)] || target;
    const opts = [target.id];
    if (!opts.includes(d1.id)) opts.push(d1.id);
    if (!opts.includes(d2.id)) opts.push(d2.id);

    // Deterministic rotation of target slot across Left / Center / Right
    const shift = tIdx % opts.length;
    this.quizOptionIds = opts.map((_, i) => opts[(i + shift) % opts.length]);
  }

  evaluateGauntletGuess(guessedId) {
    if (!this._ctx || !guessedId || this.quizSolved) return;
    if (guessedId === this.quizTargetId) {
      this.quizSolved = true;
      this.quizStreak++;
      this.quizScore++;
      this.masteryOverrides.set(guessedId, 5);
      for (const oid of this.quizOptionIds) {
        if (oid !== this.quizTargetId) this.quizSunkIds.add(oid);
      }
      this.renderHUD();
      setTimeout(() => {
        if (!this.active || this.mode !== 'focus-arena' || this.arenaSubMode !== 'gauntlet' || !this._ctx) return;
        this.dealGauntletRound(this._ctx.list, true);
        this.sceneKey = '';
        this.render(this._ctx.list, this._ctx.state, this.quizTargetId);
      }, 950);
    } else {
      this.quizStreak = 0;
      this.quizSunkIds.add(guessedId);
      this.renderHUD();
    }
  }

  render(list, state, selectedItemId = null) {
    if (!list) return;
    const activeId = selectedItemId || list.items[0]?.id || null;
    this._ctx = { list, state, selectedItemId: activeId };

    if (this.mode === 'focus-arena' && this.arenaSubMode === 'gauntlet' && (!this.quizTargetId || !list.items.some((x) => x.id === this.quizTargetId))) {
      this.dealGauntletRound(list, false);
    }

    const key = JSON.stringify({
      mode: this.mode,
      listId: list.id,
      len: list.items.length,
      orreryLayout: this.orreryLayout,
      arenaSub: this.arenaSubMode,
      quizOpts: this.mode === 'focus-arena' && this.arenaSubMode === 'gauntlet' ? this.quizOptionIds : null,
      cmpB: this.mode === 'focus-arena' && this.arenaSubMode === 'compare' ? this.compareRightIdx : 0,
      arenaItem: this.mode === 'focus-arena' && this.arenaSubMode !== 'gauntlet' ? activeId : '',
      overrides: [...this.masteryOverrides.entries()],
      apps: list.items.map((it) => state.appearances[it.id])
    });

    if (key !== this.sceneKey) {
      this.sceneKey = key;
      this.rebuildScene(list, state, activeId);
    }

    this.updateSelectionVisuals();
    this.renderHUD();
  }

  clearSceneGroups() {
    for (const grp of [this.worldGroup, this.edgesGroup, this.itemsGroup]) {
      while (grp.children.length) {
        const ch = grp.children[0];
        grp.remove(ch);
        if (ch.geometry && !ch.geometry.userData?.shared) ch.geometry.dispose?.();
        if (ch.material && !ch.material.userData?.shared) ch.material.dispose?.();
      }
    }
    this.nodes = [];
  }

  rebuildScene(list, state, activeId) {
    this.clearSceneGroups();
    if (this.mode === 'knowledge-galaxy') {
      this.buildCelestialOrrery(list, state);
    } else if (this.mode === 'chrono-timeline') {
      this.buildEbbinghausSpiralTower(list, state);
    } else {
      this.buildFocusArena(list, state, activeId);
    }
  }

  /* ─────────────────────── 05 · 3D Celestial Orrery & Gravity System ─────────────────────── */

  buildCelestialOrrery(list, state) {
    this.scene.background = new THREE.Color('#030712');
    this.scene.fog = new THREE.FogExp2('#030712', 0.016);
    this.spotLight.intensity = 0;

    const brassRingMat = new THREE.MeshPhysicalMaterial({ color: '#d4af37', roughness: 0.25, metalness: 0.9 });
    // Outer Celestial Armillary Meridian & Colure Rings
    const armillaryA = new THREE.Mesh(new THREE.TorusGeometry(8.1, 0.026, 12, 96), brassRingMat);
    armillaryA.name = 'armillary-outer-a';
    armillaryA.rotation.set(0.52, 0.2, 0);
    const armillaryB = new THREE.Mesh(new THREE.TorusGeometry(8.45, 0.022, 12, 96), brassRingMat);
    armillaryB.name = 'armillary-outer-b';
    armillaryB.rotation.set(-0.46, -0.35, 0.3);
    this.worldGroup.add(armillaryA, armillaryB);

    const items = list.items;

    if (this.orreryLayout === 'gravity') {
      // Single Grand Central Mastery Sun: Lv.5 inner golden core -> Lv.1 outer comet belt!
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(0.82, 32, 24),
        new THREE.MeshBasicMaterial({ color: '#fde047' })
      );
      this.worldGroup.add(sun);

      for (let m = 1; m <= 5; m++) {
        const rad = 2.0 + (5 - m) * 1.35;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.018, 10, 72), brassRingMat);
        ring.rotation.x = Math.PI / 2;
        this.worldGroup.add(ring);
      }

      items.forEach((item, idx) => {
        const m = this.getMastery(item);
        const orbitR = 2.0 + (5 - m) * 1.35;
        const angle = (idx / Math.max(1, items.length)) * Math.PI * 2 + m * 0.7;
        const group = buildStandaloneCarrierGroup(item, state.appearances[item.id], idx, false);
        group.scale.setScalar(0.76);
        group.position.set(Math.cos(angle) * orbitR, ((idx % 3) - 1) * 0.35, Math.sin(angle) * orbitR);
        this.itemsGroup.add(group);
        this.nodes.push({
          item,
          cat: item.category || 'General',
          group,
          sunCenter: new THREE.Vector3(0, 0, 0),
          orbitR,
          baseAngle: angle,
          orbitSpeed: 0.12 + m * 0.05,
          yOffset: ((idx % 3) - 1) * 0.35
        });
      });
    } else {
      // Multi-Sun Subject Solar Systems (`学科恒星系`) + Brass Ecliptic Armillary Rings!
      const cats = [...new Set(items.map((it) => it.category || 'General'))];
      const systems = new Map();

      cats.forEach((cat, cIdx) => {
        const a = (cIdx / Math.max(1, cats.length)) * Math.PI * 2;
        const sysR = cats.length === 1 ? 0 : 4.8;
        const center = new THREE.Vector3(Math.cos(a) * sysR, ((cIdx % 2) - 0.5) * 1.4, Math.sin(a) * sysR);
        const col = PALETTE[cIdx % PALETTE.length];

        const sunCore = new THREE.Mesh(
          new THREE.SphereGeometry(0.38, 24, 18),
          new THREE.MeshBasicMaterial({ color: col })
        );
        sunCore.position.copy(center);

        const orbitTrack = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.015, 10, 56), brassRingMat);
        orbitTrack.rotation.x = Math.PI / 2;
        orbitTrack.position.copy(center);
        this.worldGroup.add(sunCore, orbitTrack);

        systems.set(cat, { center, color: col, count: 0 });
      });

      // Cross-sun wormhole bridge ring
      if (cats.length > 1) {
        const grandEcliptic = new THREE.Mesh(
          new THREE.TorusGeometry(4.8, 0.022, 10, 84),
          new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.32 })
        );
        grandEcliptic.rotation.x = Math.PI / 2;
        this.worldGroup.add(grandEcliptic);
      }

      items.forEach((item, idx) => {
        const cat = item.category || 'General';
        const sys = systems.get(cat);
        const localIdx = sys.count++;
        const m = this.getMastery(item);
        const orbitR = 1.25 + (5 - m) * 0.28 + (localIdx % 2) * 0.45;
        const angle = localIdx * 1.35;

        const group = buildStandaloneCarrierGroup(item, state.appearances[item.id], idx, false);
        group.scale.setScalar(0.72);
        group.position.set(sys.center.x + Math.cos(angle) * orbitR, sys.center.y, sys.center.z + Math.sin(angle) * orbitR);
        this.itemsGroup.add(group);

        this.nodes.push({
          item,
          cat,
          group,
          sunCenter: sys.center.clone(),
          orbitR,
          baseAngle: angle,
          orbitSpeed: 0.22 + (idx % 4) * 0.04,
          yOffset: ((localIdx % 3) - 1) * 0.22
        });
      });
    }
  }

  /* ─────────────────────── 06 · 3D Ebbinghaus Ascending Spiral Tower ─────────────────────── */

  buildEbbinghausSpiralTower(list, state) {
    this.scene.background = new THREE.Color('#070b16');
    this.scene.fog = new THREE.FogExp2('#070b16', 0.020);
    this.spotLight.intensity = 0;

    this.spiralMaxHeight = 12.0;

    // Central luminous Chrono-Core Pillar + 5 Ebbinghaus Altitude Terrace Rings
    const corePillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.42, this.spiralMaxHeight + 2.4, 24),
      new THREE.MeshPhysicalMaterial({ color: '#0ea5e9', roughness: 0.2, metalness: 0.6, clearcoat: 0.9, transparent: true, opacity: 0.55 })
    );
    corePillar.position.y = this.spiralMaxHeight * 0.5;
    this.worldGroup.add(corePillar);

    SPIRAL_STRATA.forEach((st, idx) => {
      const y = (idx / (SPIRAL_STRATA.length - 1)) * this.spiralMaxHeight;
      const terrace = new THREE.Mesh(
        new THREE.TorusGeometry(3.45, 0.04, 12, 64),
        new THREE.MeshPhysicalMaterial({ color: st.color, roughness: 0.25, metalness: 0.65, emissive: new THREE.Color(st.color), emissiveIntensity: 0.25 })
      );
      terrace.rotation.x = Math.PI / 2;
      terrace.position.y = y;
      this.worldGroup.add(terrace);
    });

    // Helical spine ribbon connecting base to summit
    const helixPts = [];
    for (let i = 0; i <= 90; i++) {
      const t = i / 90;
      const a = t * Math.PI * 6;
      helixPts.push(new THREE.Vector3(Math.sin(a) * 3.25, t * this.spiralMaxHeight, Math.cos(a) * 3.25));
    }
    const helixCurve = new THREE.CatmullRomCurve3(helixPts);
    this.worldGroup.add(new THREE.Mesh(
      new THREE.TubeGeometry(helixCurve, 120, 0.03, 8, false),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.5 })
    ));

    // Place items along the ascending 3D spiral according to their Mastery Stratum (Lv.1 base -> Lv.5 summit!)
    const sorted = list.items.map((item, origIdx) => ({ item, origIdx, m: this.getMastery(item) }))
      .sort((a, b) => a.m - b.m || a.origIdx - b.origIdx);

    const stepMat = new THREE.MeshPhysicalMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.7 });

    sorted.forEach(({ item, origIdx, m }, sIdx) => {
      const t = sorted.length <= 1 ? 0.5 : sIdx / (sorted.length - 1);
      const angle = t * Math.PI * 6;
      const y = ((m - 1) / 4) * this.spiralMaxHeight * 0.72 + t * this.spiralMaxHeight * 0.28;
      const R = 3.25;
      const px = Math.sin(angle) * R;
      const pz = Math.cos(angle) * R;

      // Cantilevered spiral stair step + smoked-glass tread pad from central pillar!
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, R), stepMat);
      beam.position.set(px * 0.5, y - 0.52, pz * 0.5);
      beam.rotation.y = angle;
      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.05, 0.62),
        new THREE.MeshPhysicalMaterial({ color: '#38bdf8', roughness: 0.16, metalness: 0.3, transparent: true, opacity: 0.36 })
      );
      tread.position.set(px, y - 0.48, pz);
      tread.rotation.y = angle;
      this.worldGroup.add(beam, tread);

      const group = buildStandaloneCarrierGroup(item, state.appearances[item.id], origIdx, false);
      group.position.set(px, y, pz);
      group.rotation.y = angle;
      group.scale.setScalar(0.84);
      this.itemsGroup.add(group);

      this.nodes.push({ item, group, baseY: y, heightRatio: y / Math.max(1, this.spiralMaxHeight) });
    });
  }

  /* ─────────────────────── 10 · 3D Gauntlet Quiz, A/B Compare & Recall Arena ─────────────────────── */

  buildFocusArena(list, state, activeId) {
    this.scene.background = new THREE.Color('#090d18');
    this.scene.fog = new THREE.FogExp2('#090d18', 0.022);
    this.spotLight.intensity = 3.8;

    const stageMat = new THREE.MeshPhysicalMaterial({ color: '#131b2e', roughness: 0.24, metalness: 0.78, clearcoat: 0.5 });
    const brassMat = new THREE.MeshPhysicalMaterial({ color: '#eab308', roughness: 0.22, metalness: 0.9 });

    if (this.arenaSubMode === 'gauntlet') {
      // 3-Pedestal 3D Target Gauntlet (`左 / 中 / 右` 3D Quiz Pedestals!)
      const xs = [-2.55, 0, 2.55];
      this.quizOptionIds.forEach((oid, slotI) => {
        const item = list.items.find((x) => x.id === oid);
        if (!item) return;
        const x = xs[slotI] ?? 0;

        const pod = new THREE.Group();
        pod.position.set(x, 0, 0);

        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.98, 0.52, 36), stageMat);
        col.position.y = -0.58;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.025, 12, 48), brassMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = -0.32;
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.92, 4.4, 24, 1, true),
          new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        beam.position.y = 1.85;
        pod.add(col, rim, beam);

        const carrier = buildStandaloneCarrierGroup(item, state.appearances[item.id], slotI, true);
        carrier.position.y = 0.68;
        carrier.scale.setScalar(1.38);
        pod.add(carrier);

        this.itemsGroup.add(pod);
        this.nodes.push({ item, pod, group: carrier, slotI, curY: 0 });
      });
      return;
    }

    if (this.arenaSubMode === 'compare') {
      // Left & Right Synchronized 3D Comparative Turntables (`A vs B`)!
      const itemA = list.items.find((x) => x.id === activeId) || list.items[0];
      const itemB = list.items[this.compareRightIdx % list.items.length] || list.items[0];

      [
        { it: itemA, x: -2.05, idx: 0 },
        { it: itemB, x: 2.05, idx: 1 }
      ].forEach(({ it, x, idx }) => {
        if (!it) return;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 0.24, 44), stageMat);
        base.position.set(x, -0.75, 0);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.024, 12, 56), brassMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, -0.63, 0);
        this.worldGroup.add(base, ring);

        const carrier = buildStandaloneCarrierGroup(it, state.appearances[it.id], idx, true);
        carrier.position.set(x, 0.65, 0);
        carrier.scale.setScalar(1.52);
        this.itemsGroup.add(carrier);
        this.nodes.push({ item: it, group: carrier });
      });

      // Glowing semantic bridge arc between Turntable A & B
      const arcCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-2.05, 1.45, 0),
        new THREE.Vector3(0, 2.35, -0.4),
        new THREE.Vector3(2.05, 1.45, 0)
      );
      this.edgesGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(arcCurve, 32, 0.024, 8, false),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.72 })
      ));
      return;
    }

    // SubMode `recall`: Hero 2.1x 360° Turntable Stage
    const target = list.items.find((x) => x.id === activeId) || list.items[0];
    if (!target) return;
    const idx = Math.max(0, list.items.indexOf(target));

    const stageBase = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.65, 0.26, 56), stageMat);
    stageBase.position.y = -0.82;
    this.turntableRing = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.028, 14, 72), brassMat);
    this.turntableRing.rotation.x = Math.PI / 2;
    this.turntableRing.position.y = -0.69;

    const coneBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 2.45, 6.2, 36, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.055,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    coneBeam.position.y = 2.3;
    this.worldGroup.add(stageBase, this.turntableRing, coneBeam);

    const heroGroup = buildStandaloneCarrierGroup(target, state.appearances[target.id], idx, true);
    heroGroup.position.set(0, 0.82, 0);
    heroGroup.scale.setScalar(2.1);
    this.itemsGroup.add(heroGroup);
    this.nodes.push({ item: target, group: heroGroup });
  }

  updateSelectionVisuals() {
    if (!this._ctx) return;
    const activeId = this._ctx.selectedItemId;
    for (const node of this.nodes) {
      if (this.mode === 'knowledge-galaxy') {
        node.group.visible = this.galaxyCatFilter === 'ALL' || node.cat === this.galaxyCatFilter;
      }
      const halo = node.group?.getObjectByName('selection-halo');
      if (halo) halo.visible = node.item.id === activeId && this.mode !== 'focus-arena';
    }
  }

  renderHUD() {
    if (!this._ctx || !this.topHudEl || !this.bottomHudEl) return;
    const { list, selectedItemId } = this._ctx;
    const activeItem = list.items.find((x) => x.id === selectedItemId) || list.items[0];
    const activeIdx = Math.max(0, list.items.indexOf(activeItem));

    if (this.mode === 'knowledge-galaxy') {
      const cats = ['ALL', ...new Set(list.items.map((it) => it.category || 'General'))];
      const curM = activeItem ? this.getMastery(activeItem) : 3;
      this.topHudEl.innerHTML = `
        <div class="s3d-pill-bar">
          <button type="button" class="s3d-btn ${this.orreryLayout === 'solar' ? 'is-on' : ''}" data-s3d-act="orrery-solar" title="多恒星学科太阳系">☀ 恒星系</button>
          <button type="button" class="s3d-btn ${this.orreryLayout === 'gravity' ? 'is-on' : ''}" data-s3d-act="orrery-gravity" title="按掌握度引力轨道分层">🎯 引力轨</button>
          ${activeItem ? `<button type="button" class="s3d-btn is-on" data-s3d-act="promote-mastery" title="提升掌握度并跃迁至内层核心轨道">★${curM} 跃迁</button>` : ''}
          <button type="button" class="s3d-btn" data-s3d-act="reset-cam" title="重置镜头">⟲</button>
        </div>
      `;
      this.bottomHudEl.innerHTML = `
        <div class="s3d-pill-bar">
          ${cats.slice(0, 7).map((c) => `
            <button type="button" class="s3d-btn ${this.galaxyCatFilter === c ? 'is-on' : ''}" data-s3d-act="galaxy-cat" data-cat="${esc(c)}">
              ${c === 'ALL' ? '✦ ALL' : esc(c)}
            </button>
          `).join('')}
        </div>
      `;
    } else if (this.mode === 'chrono-timeline') {
      const curM = activeItem ? this.getMastery(activeItem) : 3;
      this.topHudEl.innerHTML = `
        <div class="s3d-pill-bar">
          <button type="button" class="s3d-btn" data-s3d-act="prev-item" title="上一项">◀</button>
          <b style="color:#f8fafc;font-size:12.5px">${esc(activeItem?.text || '')}</b>
          <button type="button" class="s3d-btn is-on" data-s3d-act="promote-mastery" title="沿艾宾浩斯螺旋塔晋升一层">⬆ Lv.${curM}</button>
          <button type="button" class="s3d-btn" data-s3d-act="next-item" title="下一项">▶</button>
        </div>
      `;
      this.bottomHudEl.innerHTML = `
        <div class="s3d-timeline-dock">
          <div class="s3d-milestones">
            ${SPIRAL_STRATA.map((st, idx) => `
              <button type="button" class="s3d-btn" data-s3d-jump="${(idx / 4).toFixed(2)}">${st.tag}</button>
            `).join('')}
          </div>
          <div class="s3d-scrubber-row">
            <span>D0</span>
            <input type="range" min="0" max="1" step="0.01" value="${this.spiralAltitude}" data-s3d-zslider />
            <span>+30d</span>
          </div>
        </div>
      `;
    } else {
      // Mode 10: 3-Mode Arena (`🎯 闯关` | `⚖ 对照` | `👁 特写`)
      const subBar = `
        <button type="button" class="s3d-btn ${this.arenaSubMode === 'gauntlet' ? 'is-on' : ''}" data-s3d-act="arena-submode" data-sub="gauntlet">🎯 闯关</button>
        <button type="button" class="s3d-btn ${this.arenaSubMode === 'compare' ? 'is-on' : ''}" data-s3d-act="arena-submode" data-sub="compare">⚖ 对照</button>
        <button type="button" class="s3d-btn ${this.arenaSubMode === 'recall' ? 'is-on' : ''}" data-s3d-act="arena-submode" data-sub="recall">👁 特写</button>
      `;

      if (this.arenaSubMode === 'gauntlet') {
        const target = list.items.find((x) => x.id === this.quizTargetId) || list.items[0];
        this.topHudEl.innerHTML = `
          <div class="s3d-pill-bar">
            ${subBar}
            <span class="s3d-badge">🔥 ${this.quizStreak} · ✓ ${this.quizScore}</span>
            <button type="button" class="s3d-btn" data-s3d-act="quiz-next" title="换一题">↻</button>
          </div>
        `;
        this.bottomHudEl.innerHTML = target ? `
          <div class="v2-arena-card">
            <div style="text-align:center;font-size:13.5px;color:#fef9c3;font-weight:700">
              ${esc(target.subtitle || `学科：${target.category || 'Core'} · 点击上方对应的 3D 立体展台！`)}
            </div>
            <div class="arena-actions">
              ${this.quizOptionIds.map((oid, idx) => {
                const it = list.items.find((x) => x.id === oid);
                const sunk = this.quizSunkIds.has(oid);
                const won = this.quizSolved && oid === this.quizTargetId;
                return `
                  <button
                    type="button"
                    class="s3d-btn ${won ? 'is-on' : ''}"
                    style="${sunk ? 'opacity:.3;text-decoration:line-through' : ''}"
                    data-s3d-act="quiz-choice"
                    data-id="${esc(oid)}"
                  >
                    ${idx + 1}. ${esc(it?.text || '')}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : '';
      } else if (this.arenaSubMode === 'compare') {
        const itemB = list.items[this.compareRightIdx % list.items.length] || list.items[0];
        this.topHudEl.innerHTML = `
          <div class="s3d-pill-bar">
            ${subBar}
            <button type="button" class="s3d-btn" data-s3d-act="reset-cam">⟲</button>
          </div>
        `;
        this.bottomHudEl.innerHTML = `
          <div class="v2-arena-card">
            <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;text-align:center">
              <div>
                <b style="color:#67e8f9;font-size:14px">${esc(activeItem?.text || '')}</b>
                <div style="font-size:11px;color:#94a3b8">${esc((activeItem?.subtitle || activeItem?.category || '').slice(0, 24))}</div>
              </div>
              <span class="s3d-badge">VS</span>
              <div>
                <b style="color:#fde047;font-size:14px">${esc(itemB?.text || '')}</b>
                <div style="font-size:11px;color:#94a3b8">${esc((itemB?.subtitle || itemB?.category || '').slice(0, 24))}</div>
              </div>
            </div>
            <div class="arena-actions">
              <button type="button" class="s3d-btn" data-s3d-act="next-item">⇄ 切换左台 A</button>
              <button type="button" class="s3d-btn is-on" data-s3d-act="compare-next-b">⇄ 切换右台 B</button>
            </div>
          </div>
        `;
      } else {
        const curMastery = activeItem ? this.getMastery(activeItem) : 3;
        const reviewedCount = this.masteryOverrides.size;
        this.topHudEl.innerHTML = `
          <div class="s3d-pill-bar">
            ${subBar}
            <span class="s3d-sub"><b>${activeIdx + 1}/${list.items.length}</b></span>
            ${reviewedCount > 0 ? `<span class="s3d-badge">✓ ${reviewedCount}</span>` : ''}
            <button type="button" class="s3d-btn ${this.autoTour ? 'is-on' : ''}" data-s3d-act="toggle-tour">${this.autoTour ? '⏸' : '▶'}</button>
          </div>
        `;
        this.bottomHudEl.innerHTML = activeItem ? `
          <div class="v2-arena-card">
            <div class="arena-word-row">
              <button type="button" class="v2-glass-icon" data-s3d-act="prev-item">◀</button>
              <div class="arena-title-stack">
                <h2>${esc(activeItem.text)}</h2>
                <span class="arena-stars">${'★'.repeat(curMastery)}${'☆'.repeat(Math.max(0, 5 - curMastery))}</span>
              </div>
              <button type="button" class="v2-glass-icon" data-s3d-act="next-item">▶</button>
            </div>
            <button type="button" class="arena-blur-box ${this.recallMasked ? 'is-masked' : ''}" data-s3d-act="toggle-mask">
              <span class="arena-blur-text">${esc(activeItem.subtitle || activeItem.category || '—')}</span>
              <i class="arena-eye-pill">${this.recallMasked ? '👁' : '🙈'}</i>
            </button>
            <div class="arena-actions">
              <button type="button" class="arena-orb rate-hard" data-s3d-rate="2">🔴</button>
              <button type="button" class="arena-orb rate-good" data-s3d-rate="4">🔵</button>
              <button type="button" class="arena-orb rate-easy" data-s3d-rate="5">🟢</button>
            </div>
          </div>
        ` : '';
      }
    }
  }

  animate(now) {
    if (!this.active) return;
    requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.clock += dt;

    if (this.cameraGlide) {
      this.cameraGlide.t = Math.min(1, this.cameraGlide.t + dt * 2.8);
      const ease = 1 - Math.pow(1 - this.cameraGlide.t, 3);
      this.core.camera.position.lerpVectors(this.cameraGlide.fromPos, this.cameraGlide.toPos, ease);
      this.core.controls.target.lerpVectors(this.cameraGlide.fromTarget, this.cameraGlide.toTarget, ease);
      if (this.cameraGlide.t >= 1) this.cameraGlide = null;
    }
    this.core.controls.update();

    const reducedMotion = Boolean(this._ctx?.state?.exhibition?.environment?.reducedMotion);
    stepGlobalMaterialDynamics(this.clock, reducedMotion);
    for (let i = 0; i < this.nodes.length; i++) {
      stepCarrierItemDynamics(this.nodes[i].group, this.clock, i, reducedMotion);
    }

    if (!reducedMotion) {
      if (this.mode === 'knowledge-galaxy') {
        for (const n of this.nodes) {
          const a = n.baseAngle + this.clock * n.orbitSpeed;
          n.group.position.set(
            n.sunCenter.x + Math.cos(a) * n.orbitR,
            n.sunCenter.y + n.yOffset,
            n.sunCenter.z + Math.sin(a) * n.orbitR
          );
          n.group.lookAt(this.core.camera.position);
        }
        const armA = this.worldGroup.getObjectByName('armillary-outer-a');
        const armB = this.worldGroup.getObjectByName('armillary-outer-b');
        if (armA) armA.rotation.z = this.clock * 0.08;
        if (armB) armB.rotation.y = -this.clock * 0.06;
      } else if (this.mode === 'chrono-timeline') {
        for (let i = 0; i < this.nodes.length; i++) {
          this.nodes[i].group.position.y = this.nodes[i].baseY + Math.sin(this.clock * 1.6 + i * 0.5) * 0.04;
        }
      } else if (this.mode === 'focus-arena') {
        if (this.arenaSubMode === 'gauntlet') {
          for (const n of this.nodes) {
            const isSunk = this.quizSunkIds.has(n.item.id);
            const isWon = this.quizSolved && n.item.id === this.quizTargetId;
            const targetY = isSunk ? -2.2 : (isWon ? 0.45 : 0);
            n.curY += (targetY - n.curY) * Math.min(1, dt * 7.0);
            n.pod.position.y = n.curY;
            n.group.rotation.y = Math.sin(this.clock * 0.9 + n.slotI) * 0.28;
          }
        } else if (this.arenaSubMode === 'compare') {
          for (const n of this.nodes) {
            n.group.rotation.y += dt * 0.38;
          }
        } else {
          const hero = this.nodes[0];
          if (hero) {
            hero.group.rotation.y += dt * 0.42;
            hero.group.position.y = 0.82 + Math.sin(this.clock * 1.6) * 0.05;
          }
          if (this.turntableRing) this.turntableRing.rotation.z = this.clock * 0.3;
          if (this.autoTour) {
            this.autoTourTimer += dt;
            if (this.autoTourTimer >= 3.6) {
              this.autoTourTimer = 0;
              this.stepItem(1);
              this.recallMasked = false;
              this.renderHUD();
            }
          }
        }
      }
    }

    this.core.renderer.render(this.scene, this.core.camera);
  }
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
