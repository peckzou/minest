/**
 * Minest Universal Display System V2 — Paradigm 02: Spatial Home Holo Console (`paradigms/holo-console-engine.js`)
 *
 * Dedicated holographic projection workbench modeled directly on Spatial Home's `holo-lab-2`:
 *  - Shares a single `ParadigmWebGLCore` (`THREE.WebGLRenderer` + `RoomEnvironment` + `OrbitControls`)
 *    with `spatial3d-paradigms.js` so the entire V2 Studio uses at most 2 WebGL contexts total.
 *  - Four interactive holographic sub-modes operating on live V2 `ContentItem` + 7×16 `Carrier × Material`:
 *     1. `panels`        — 悬浮面板 (Dome 穹顶 / Arc 曲面弧墙 / Grid 空间矩阵 / Stack 景深层叠)
 *     2. `breakdown`     — 构词拆解 (Central 1.85× carrier + orbiting morpheme/chunk/relation hologram shards)
 *     3. `constellation` — 知识星图 (3D category star-clusters + glowing filament network + reticle lock-on)
 *     4. `rings`         — 单词光环 (3 concentric tilted counter-rotating rings with wheel/drag spin inertia)
 *  - Seamless 1-click bridge (`⚡ 原生 Holo-Lab 2.0`) embedding `../holo-lab-2/index.html?boot=1`
 *    and streaming the live V2 `ContentList` via Spatial Home's `{ holo: 1, op: 'content' }` postMessage protocol.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/orbit';
import { RoomEnvironment } from 'three/env';
import { getItemAdapterSpec } from '../core/adapters.js?v=10p10';
import { normalizeAppearance } from '../core/schema.js?v=10p10';
import {
  buildItemCarrierGroup,
  stepCarrierItemDynamics,
  stepGlobalMaterialDynamics
} from '../render/carriers.js?v=10p10';

let _sharedCore = null;

/**
 * Singleton WebGL core shared across Paradigms 02, 05, 06, and 10.
 * Moving `core.renderer.domElement` into whichever host container is active avoids WebGL context bloat.
 */
export function getSharedParadigmWebGLCore() {
  if (_sharedCore) return _sharedCore;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.domElement.className = 'v2-paradigm-gl-canvas';

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
  roomEnv.dispose?.();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(48, 1, 0.15, 180);
  camera.position.set(0, 1.8, 9.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;

  _sharedCore = {
    renderer,
    envTexture,
    camera,
    controls,
    activeOwner: null,
    attachTo(stageEl, owner) {
      if (_sharedCore.activeOwner && _sharedCore.activeOwner !== owner) {
        _sharedCore.activeOwner.onCoreDetached?.();
      }
      _sharedCore.activeOwner = owner;
      if (renderer.domElement.parentElement !== stageEl) {
        stageEl.insertBefore(renderer.domElement, stageEl.firstChild);
      }
      _sharedCore.resize(stageEl);
    },
    resize(stageEl) {
      if (!stageEl) return;
      const w = Math.max(240, stageEl.clientWidth || window.innerWidth - 360);
      const h = Math.max(220, stageEl.clientHeight || window.innerHeight - 120);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
  };

  window.addEventListener('resize', () => {
    const parent = renderer.domElement.parentElement;
    if (parent && _sharedCore.activeOwner) {
      _sharedCore.resize(parent);
    }
  });

  return _sharedCore;
}

export function buildStandaloneCarrierGroup(item, appearanceRaw, idx = 0, showAdapters = false) {
  const appearance = normalizeAppearance(appearanceRaw, idx);
  const spec = getItemAdapterSpec(appearance);
  const slot = {
    slotIndex: idx,
    itemId: item.id,
    item,
    appearance,
    spec,
    adapter: { mountType: 'direct', compatible: true }
  };
  return buildItemCarrierGroup(slot, 'paradigm-stage', { showAdapters });
}

export class HoloConsoleEngine {
  constructor(rootEl, callbacks = {}) {
    this.root = rootEl;
    this.callbacks = callbacks;
    this.core = getSharedParadigmWebGLCore();

    this.subMode = 'panels'; // 'panels' | 'breakdown' | 'constellation' | 'rings'
    this.panelFormation = 'dome'; // 'dome' | 'arc' | 'grid' | 'stack'
    this.scanlinesOn = true;
    this.nativeBridgeOpen = false;
    this.ringSpinVelocity = 0.26;
    this.ringSpinAngle = 0;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#020813');
    this.scene.fog = new THREE.FogExp2('#020813', 0.022);
    this.scene.environment = this.core.envTexture;

    this.consoleRig = new THREE.Group();
    this.itemsGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.scene.add(this.consoleRig, this.itemsGroup, this.fxGroup);

    this.setupLightsAndEmitterRig();

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.pointerDownPos = null;

    this.itemNodes = []; // { item, group, targetPos, targetRot, baseScale, ringIdx, angle }
    this.shardMeshes = [];
    this.sceneKey = '';
    this._ctx = null;
    this.active = false;
    this.clock = 0;
    this.lastTime = performance.now();
    this.cameraGlide = null;

    this.buildDOM();
    this.bindEvents();
    this.animate = this.animate.bind(this);
  }

  setupLightsAndEmitterRig() {
    const hemi = new THREE.HemisphereLight('#7dd3fc', '#020617', 0.92);
    const key = new THREE.DirectionalLight('#e0f2fe', 1.35);
    key.position.set(4, 10, 8);
    const upGlow = new THREE.PointLight('#38bdf8', 2.4, 18);
    upGlow.position.set(0, -1.5, 0);
    this.scene.add(hemi, key, upGlow);

    // Spatial Home Holographic Emitter Console Pedestal
    const baseMat = new THREE.MeshStandardMaterial({ color: '#09192c', roughness: 0.28, metalness: 0.82 });
    const cyanLineMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    const softBeamMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.075,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const platter = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.1, 0.28, 48), baseMat);
    platter.position.y = -2.55;
    const lensCore = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.35, 0.12, 36),
      new THREE.MeshBasicMaterial({ color: '#67e8f9', transparent: true, opacity: 0.55 })
    );
    lensCore.position.y = -2.38;

    this.outerGimbal = new THREE.Mesh(new THREE.RingGeometry(3.55, 3.64, 64), cyanLineMat);
    this.outerGimbal.rotation.x = -Math.PI / 2;
    this.outerGimbal.position.y = -2.39;

    this.innerGimbal = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.13, 48), cyanLineMat);
    this.innerGimbal.rotation.x = -Math.PI / 2;
    this.innerGimbal.position.y = -2.36;

    const beamCone = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 1.2, 6.4, 36, 1, true), softBeamMat);
    beamCone.position.y = 0.75;

    const polarGrid = new THREE.PolarGridHelper(7.5, 12, 6, 64, '#0ea5e9', '#082f49');
    polarGrid.position.y = -2.40;
    polarGrid.material.transparent = true;
    polarGrid.material.opacity = 0.34;

    // Reticle halo for locked item
    this.reticleGroup = new THREE.Group();
    const r1 = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.73, 40),
      new THREE.MeshBasicMaterial({ color: '#6fe3ff', transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    const r2 = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 0.86, 32),
      new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    this.reticleGroup.add(r1, r2);
    this.reticleGroup.visible = false;
    this.scene.add(this.reticleGroup);

    this.consoleRig.add(platter, lensCore, this.outerGimbal, this.innerGimbal, beamCone, polarGrid);
  }

  buildDOM() {
    this.root.innerHTML = `
      <div class="v2-holo-workbench">
        <div class="v2-holo-stage" data-holo-stage>
          <div class="v2-holo-scanlines" data-holo-scan></div>
          <div class="v2-holo-vignette"></div>

          <!-- Compact Floating Hologram Card -->
          <aside class="v2-holo-detail" data-holo-detail hidden></aside>

          <!-- Native holo-lab-2 Direct Bridge Container -->
          <div class="v2-holo-native-wrap" data-holo-native hidden>
            <iframe class="v2-holo-iframe" data-holo-iframe title="Holo Console MK II"></iframe>
            <button type="button" class="v2-exit-native-btn" data-holo-act="toggle-native" title="返回">↩</button>
          </div>

          <!-- Minimal Graphic Holo Dock -->
          <div class="v2-holo-dock">
            <div class="v2-holo-tools" data-holo-tools></div>
            <div class="v2-holo-modes" role="tablist" aria-label="全息子模式">
              <button type="button" class="is-on" data-holo-mode="panels" title="悬浮面板">
                <i>✦</i><b>穹顶</b>
              </button>
              <button type="button" data-holo-mode="breakdown" title="构词拆解">
                <i>❖</i><b>拆解</b>
              </button>
              <button type="button" data-holo-mode="constellation" title="知识星图">
                <i>✶</i><b>星图</b>
              </button>
              <button type="button" data-holo-mode="rings" title="单词光环">
                <i>◎</i><b>光环</b>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.stageEl = this.root.querySelector('[data-holo-stage]');
    this.scanEl = this.root.querySelector('[data-holo-scan]');
    this.statEl = null;
    this.detailEl = this.root.querySelector('[data-holo-detail]');
    this.toolsEl = this.root.querySelector('[data-holo-tools]');
    this.nativeWrapEl = this.root.querySelector('[data-holo-native]');
    this.iframeEl = this.root.querySelector('[data-holo-iframe]');
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const modeBtn = e.target.closest('[data-holo-mode]');
      if (modeBtn) {
        this.setSubMode(modeBtn.getAttribute('data-holo-mode'));
        return;
      }

      const formBtn = e.target.closest('[data-holo-formation]');
      if (formBtn) {
        this.panelFormation = formBtn.getAttribute('data-holo-formation');
        this.sceneKey = '';
        if (this._ctx) this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
        return;
      }

      const actBtn = e.target.closest('[data-holo-act]');
      if (actBtn) {
        const act = actBtn.getAttribute('data-holo-act');
        if (act === 'toggle-scan') {
          this.scanlinesOn = !this.scanlinesOn;
          this.scanEl.style.display = this.scanlinesOn ? '' : 'none';
          this.renderToolsBar();
        } else if (act === 'reset-cam') {
          this.resetCameraForSubMode();
        } else if (act === 'prev-item' || act === 'next-item') {
          this.stepSelectedItem(act === 'next-item' ? 1 : -1);
        } else if (act === 'spin-boost') {
          this.ringSpinVelocity = 1.35;
        } else if (act === 'toggle-native') {
          this.toggleNativeHoloLab(!this.nativeBridgeOpen);
        } else if (act === 'close-detail') {
          this.detailEl.hidden = true;
        }
        return;
      }

      const jumpBtn = e.target.closest('[data-holo-select]');
      if (jumpBtn && this._ctx) {
        const id = jumpBtn.getAttribute('data-holo-select');
        const item = this._ctx.list.items.find((x) => x.id === id) || null;
        if (item) this.callbacks.onSelectItem?.(item);
      }
    });

    this.stageEl.addEventListener('pointerdown', (e) => {
      if (e.target !== this.core.renderer.domElement) return;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    this.stageEl.addEventListener('pointerup', (e) => {
      if (!this.pointerDownPos || e.target !== this.core.renderer.domElement) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      this.pointerDownPos = null;
      if (dist > 6) return;

      const rect = this.core.renderer.domElement.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.core.camera);

      const targets = this.itemNodes.map((n) => n.group);
      const hits = this.raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj && !obj.userData?.itemId) obj = obj.parent;
        const id = obj?.userData?.itemId;
        if (id && this._ctx) {
          const item = this._ctx.list.items.find((x) => x.id === id) || null;
          if (item) {
            this.callbacks.onSelectItem?.(item);
            this.focusCameraOnItem(id);
          }
        }
      }
    });

    this.stageEl.addEventListener('wheel', (e) => {
      if (this.subMode === 'rings' && !this.nativeBridgeOpen) {
        this.ringSpinVelocity += (e.deltaY > 0 ? 1 : -1) * 0.22;
      }
    }, { passive: true });

    window.addEventListener('message', (e) => {
      if (e.data && e.data.holo === 1 && e.data.op === 'ready' && this.nativeBridgeOpen) {
        this.pushContentToNativeHoloLab();
      }
    });
  }

  setActive(active) {
    this.active = Boolean(active);
    if (this.active) {
      if (!this.nativeBridgeOpen) {
        this.core.attachTo(this.stageEl, this);
        this.resetCameraForSubMode(true);
      }
      this.lastTime = performance.now();
      requestAnimationFrame(this.animate);
    }
  }

  onCoreDetached() {
    this.active = false;
  }

  setSubMode(mode) {
    if (!['panels', 'breakdown', 'constellation', 'rings'].includes(mode)) return;
    this.subMode = mode;
    this.nativeBridgeOpen = false;
    this.nativeWrapEl.hidden = true;
    this.core.attachTo(this.stageEl, this);

    this.root.querySelectorAll('[data-holo-mode]').forEach((btn) => {
      btn.classList.toggle('is-on', btn.getAttribute('data-holo-mode') === mode);
    });
    this.sceneKey = '';
    this.resetCameraForSubMode();
    if (this._ctx) {
      this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
    }
  }

  resetCameraForSubMode(immediate = false) {
    const presets = {
      panels: { pos: [0, 0.9, 8.8], target: [0, 0.5, 0] },
      breakdown: { pos: [0, 0.6, 6.2], target: [0, 0.35, 0] },
      constellation: { pos: [0, 1.8, 10.6], target: [0, 0.4, 0] },
      rings: { pos: [0, 2.7, 9.4], target: [0, 0.1, 0] }
    };
    const p = presets[this.subMode] || presets.panels;
    if (immediate) {
      this.core.camera.position.set(...p.pos);
      this.core.controls.target.set(...p.target);
      this.core.controls.update();
      this.cameraGlide = null;
    } else {
      this.cameraGlide = {
        t: 0,
        fromPos: this.core.camera.position.clone(),
        toPos: new THREE.Vector3(...p.pos),
        fromTarget: this.core.controls.target.clone(),
        toTarget: new THREE.Vector3(...p.target)
      };
    }
  }

  focusCameraOnItem(itemId) {
    const node = this.itemNodes.find((n) => n.item.id === itemId);
    if (!node || this.subMode === 'breakdown') return;
    const wp = node.group.position.clone();
    const dir = wp.clone().sub(new THREE.Vector3(0, 0.4, 0));
    if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
    dir.normalize();
    const camPos = wp.clone().addScaledVector(dir, this.subMode === 'constellation' ? 3.8 : 4.2);
    camPos.y = Math.max(-0.5, wp.y + 0.55);
    this.cameraGlide = {
      t: 0,
      fromPos: this.core.camera.position.clone(),
      toPos: camPos,
      fromTarget: this.core.controls.target.clone(),
      toTarget: wp
    };
  }

  stepSelectedItem(delta) {
    if (!this._ctx || !this._ctx.list?.items?.length) return;
    const items = this._ctx.list.items;
    const curIdx = Math.max(0, items.findIndex((x) => x.id === this._ctx.selectedItemId));
    const next = items[(curIdx + delta + items.length) % items.length];
    if (next) {
      this.render(this._ctx.list, this._ctx.state, next.id);
      this.callbacks.onSelectItem?.(next);
    }
  }

  toggleNativeHoloLab(open) {
    this.nativeBridgeOpen = Boolean(open);
    this.nativeWrapEl.hidden = !this.nativeBridgeOpen;
    if (this.nativeBridgeOpen) {
      const targetSrc = '../holo-lab-2/index.html?boot=1';
      if (!this.iframeEl.getAttribute('src')) {
        this.iframeEl.setAttribute('src', targetSrc);
        this.iframeEl.addEventListener('load', () => this.pushContentToNativeHoloLab(), { once: true });
      } else {
        this.pushContentToNativeHoloLab();
      }
    } else {
      this.core.attachTo(this.stageEl, this);
      this.lastTime = performance.now();
      requestAnimationFrame(this.animate);
    }
    this.renderToolsBar();
  }

  pushContentToNativeHoloLab() {
    if (!this.iframeEl?.contentWindow || !this._ctx?.list) return;
    const list = this._ctx.list;
    const grouped = new Map();
    for (const it of list.items) {
      const cat = it.category || list.shortTitle || 'Core';
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat).push({
        id: it.id,
        word: it.text,
        title: it.text,
        meaning: it.subtitle || '',
        desc: it.subtitle || '',
        tags: [cat, `M${it.mastery || 3}`]
      });
    }
    const listsPayload = [...grouped.entries()].map(([name, words], idx) => ({
      id: `v2-holo-${idx}`,
      title: name,
      words
    }));
    try {
      this.iframeEl.contentWindow.postMessage({
        holo: 1,
        op: 'content',
        data: {
          lists: listsPayload,
          knowledge: list.items.map((it) => ({
            id: it.id,
            title: it.text,
            body: it.subtitle || '',
            category: it.category || 'V2'
          }))
        }
      }, '*');
      this.iframeEl.contentWindow.postMessage({ holo: 1, op: 'boot' }, '*');
    } catch {}
  }

  render(list, state, selectedItemId = null) {
    if (!list) return;
    const activeId = selectedItemId || list.items[0]?.id || null;
    this._ctx = { list, state, selectedItemId: activeId };

    if (this.nativeBridgeOpen) {
      this.pushContentToNativeHoloLab();
    }

    const nextKey = JSON.stringify({
      listId: list.id,
      len: list.items.length,
      subMode: this.subMode,
      formation: this.panelFormation,
      breakdownFocus: this.subMode === 'breakdown' ? activeId : '',
      apps: list.items.map((it) => state.appearances[it.id])
    });

    if (nextKey !== this.sceneKey) {
      this.sceneKey = nextKey;
      this.rebuildHologramField(list, state, activeId);
    }

    this.updateSelectionHighlight(activeId);
    this.renderToolsBar();
    this.renderDetailCard(list, state, activeId);
    if (this.statEl) {
      const modeNames = {
        panels: `悬浮面板 · ${this.panelFormation.toUpperCase()}`,
        breakdown: '构词与语义拆解',
        constellation: '三维知识星图',
        rings: '同心单词光环'
      };
      this.statEl.textContent = `${modeNames[this.subMode]} · ${list.items.length} 词条`;
    }
  }

  clearHologramField() {
    while (this.itemsGroup.children.length) {
      this.itemsGroup.remove(this.itemsGroup.children[0]);
    }
    while (this.fxGroup.children.length) {
      const ch = this.fxGroup.children[0];
      this.fxGroup.remove(ch);
      if (ch.geometry && !ch.geometry.userData?.shared) ch.geometry.dispose?.();
      if (ch.material && !ch.material.userData?.shared) {
        if (ch.material.map) ch.material.map.dispose?.();
        ch.material.dispose?.();
      }
    }
    this.itemNodes = [];
    this.shardMeshes = [];
  }

  rebuildHologramField(list, state, activeId) {
    this.clearHologramField();
    const items = list.items;
    if (!items.length) return;

    if (this.subMode === 'panels') {
      this.buildPanelsField(items, state);
    } else if (this.subMode === 'breakdown') {
      this.buildBreakdownField(items, state, activeId);
    } else if (this.subMode === 'constellation') {
      this.buildConstellationField(items, state);
    } else if (this.subMode === 'rings') {
      this.buildRingsField(items, state);
    }
  }

  buildPanelsField(items, state) {
    const n = items.length;
    const cols = Math.max(4, Math.ceil(Math.sqrt(n * 1.45)));
    const rows = Math.ceil(n / cols);

    items.forEach((item, idx) => {
      const group = buildStandaloneCarrierGroup(item, state.appearances[item.id], idx, false);
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const u = cols > 1 ? (col / (cols - 1)) * 2 - 1 : 0;
      const v = rows > 1 ? (row / (rows - 1)) * 2 - 1 : 0;

      const pos = new THREE.Vector3();
      const rot = new THREE.Euler();

      if (this.panelFormation === 'dome') {
        const az = u * 1.28;
        const el = -v * 0.56 + 0.14;
        const R = 5.4;
        pos.set(
          Math.sin(az) * Math.cos(el) * R,
          Math.sin(el) * R + 0.55,
          -Math.cos(az) * Math.cos(el) * R + 3.4
        );
        const lookDummy = new THREE.Object3D();
        lookDummy.position.copy(pos);
        lookDummy.lookAt(0, 0.7, 7.5);
        rot.copy(lookDummy.rotation);
      } else if (this.panelFormation === 'arc') {
        const az = u * 1.45;
        const R = 5.8;
        pos.set(Math.sin(az) * R, -v * 1.65 + 0.6, -Math.cos(az) * R + 3.6);
        rot.set(0, -az * 0.85, 0);
      } else if (this.panelFormation === 'stack') {
        const layer = idx % 4;
        const lane = Math.floor(idx / 4);
        pos.set(((lane % 5) - 2) * 1.65, (Math.floor(lane / 5) - 1) * 1.25 + 0.5, -layer * 1.35 + 1.2);
        rot.set(0, 0, 0);
      } else {
        // grid
        pos.set(u * (cols * 0.78), -v * (rows * 0.66) + 0.65, 0);
        rot.set(0, 0, 0);
      }

      group.position.copy(pos);
      group.rotation.copy(rot);
      const baseScale = n > 40 ? 0.72 : 0.88;
      group.scale.setScalar(baseScale);
      this.itemsGroup.add(group);
      this.itemNodes.push({ item, group, basePos: pos.clone(), baseRot: rot.clone(), baseScale });
    });
  }

  buildBreakdownField(items, state, activeId) {
    const target = items.find((x) => x.id === activeId) || items[0];
    const targetIdx = Math.max(0, items.indexOf(target));

    // Hero carrier in center
    const centerGroup = buildStandaloneCarrierGroup(target, state.appearances[target.id], targetIdx, false);
    centerGroup.position.set(0, 0.45, 0);
    centerGroup.scale.setScalar(1.82);
    this.itemsGroup.add(centerGroup);
    this.itemNodes.push({
      item: target,
      group: centerGroup,
      basePos: new THREE.Vector3(0, 0.45, 0),
      baseRot: new THREE.Euler(0, 0, 0),
      baseScale: 1.82
    });

    // Extract morphemes / syllables / semantic shards around the center item
    const shards = extractWordBreakdownShards(target, items);
    const linePoints = [];

    shards.forEach((sh, i) => {
      const angle = (i / shards.length) * Math.PI * 2 - Math.PI * 0.5;
      const radius = sh.ring === 'inner' ? 2.45 : 3.55;
      const sx = Math.cos(angle) * radius;
      const sy = 0.45 + Math.sin(angle) * (sh.ring === 'inner' ? 1.45 : 1.95);
      const sz = Math.sin(angle * 2) * 0.55;

      const mesh = createHoloShardSprite(sh.kind, sh.main, sh.sub, sh.color);
      mesh.position.set(sx, sy, sz);
      this.fxGroup.add(mesh);
      this.shardMeshes.push({ mesh, basePos: mesh.position.clone(), phase: i * 0.8 });

      linePoints.push(new THREE.Vector3(0, 0.45, 0), new THREE.Vector3(sx, sy, sz));
    });

    // Glowing holographic connector beams
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    const lineMat = new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.62 });
    this.fxGroup.add(new THREE.LineSegments(lineGeo, lineMat));

    // Analyzer orbit rings around disassembled word
    const rA = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.012, 10, 64),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.35 })
    );
    rA.position.y = 0.45;
    this.fxGroup.add(rA);
  }

  buildConstellationField(items, state) {
    const categories = [...new Set(items.map((it) => it.category || 'Core'))];
    const catCounts = new Map();
    for (const it of items) {
      const cat = it.category || 'Core';
      catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
    }
    const catCenters = new Map();
    const palette = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#f472b6', '#fb923c'];

    categories.forEach((cat, cIdx) => {
      const theta = (cIdx / Math.max(1, categories.length)) * Math.PI * 2;
      const rad = categories.length === 1 ? 0 : 3.7;
      catCenters.set(cat, {
        center: new THREE.Vector3(Math.cos(theta) * rad, ((cIdx % 3) - 1) * 1.1 + 0.5, Math.sin(theta) * rad - 0.5),
        color: palette[cIdx % palette.length],
        total: Math.max(1, catCounts.get(cat) || 1),
        members: []
      });
    });

    items.forEach((item, idx) => {
      const cat = item.category || 'Core';
      const cluster = catCenters.get(cat);
      const localIdx = cluster.members.length;
      // Clamped golden-angle spherical scatter around constellation center (guarantees zero NaN!)
      const cosPhi = Math.max(-1, Math.min(1, 1 - 2 * ((localIdx + 0.5) / cluster.total)));
      const phi = Math.acos(cosPhi);
      const theta = Math.PI * (1 + Math.sqrt(5)) * localIdx;
      const r = 1.25 + (localIdx % 3) * 0.52;

      const pos = new THREE.Vector3(
        cluster.center.x + Math.sin(phi) * Math.cos(theta) * r,
        cluster.center.y + Math.cos(phi) * r * 0.72,
        cluster.center.z + Math.sin(phi) * Math.sin(theta) * r
      );

      const group = buildStandaloneCarrierGroup(item, state.appearances[item.id], idx, false);
      group.position.copy(pos);
      const baseScale = 0.72;
      group.scale.setScalar(baseScale);
      this.itemsGroup.add(group);

      const node = { item, group, basePos: pos.clone(), baseRot: new THREE.Euler(), baseScale, billboard: true };
      this.itemNodes.push(node);
      cluster.members.push(node);
    });

    // Constellation filaments within each cluster + cross-cluster bridges
    const segPts = [];
    for (const cluster of catCenters.values()) {
      const m = cluster.members;
      for (let i = 0; i < m.length; i++) {
        if (i + 1 < m.length) {
          segPts.push(m[i].basePos, m[i + 1].basePos);
        }
        if (i + 2 < m.length && i % 2 === 0) {
          segPts.push(m[i].basePos, m[i + 2].basePos);
        }
      }
      // Cluster label beacon
      const label = createHoloShardSprite('CONSTELLATION', cluster.members[0]?.item.category || '星团', `${m.length} 颗词星`, cluster.color);
      label.position.copy(cluster.center).add(new THREE.Vector3(0, 1.75, 0));
      label.scale.multiplyScalar(0.85);
      this.fxGroup.add(label);
    }

    const clustersArr = [...catCenters.values()];
    for (let i = 0; i < clustersArr.length; i++) {
      const a = clustersArr[i].members[0];
      const b = clustersArr[(i + 1) % clustersArr.length]?.members[0];
      if (a && b && a !== b) segPts.push(a.basePos, b.basePos);
    }

    if (segPts.length >= 2) {
      const geo = new THREE.BufferGeometry().setFromPoints(segPts);
      const mat = new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.42 });
      this.fxGroup.add(new THREE.LineSegments(geo, mat));
    }
  }

  buildRingsField(items, state) {
    const ringCount = items.length > 18 ? 3 : (items.length > 8 ? 2 : 1);
    const ringRadii = [3.1, 4.7, 6.25];
    const ringHeights = [1.15, 0.25, -0.65];

    for (let r = 0; r < ringCount; r++) {
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(ringRadii[r], 0.016, 12, 84),
        new THREE.MeshBasicMaterial({ color: r % 2 === 0 ? '#38bdf8' : '#818cf8', transparent: true, opacity: 0.45 })
      );
      torus.rotation.x = Math.PI / 2;
      torus.position.y = ringHeights[r];
      this.fxGroup.add(torus);
    }

    items.forEach((item, idx) => {
      const rIdx = idx % ringCount;
      const inRingIdx = Math.floor(idx / ringCount);
      const totalInRing = Math.ceil((items.length - rIdx) / ringCount);
      const angle = (inRingIdx / Math.max(1, totalInRing)) * Math.PI * 2;

      const group = buildStandaloneCarrierGroup(item, state.appearances[item.id], idx, false);
      const R = ringRadii[rIdx];
      const y = ringHeights[rIdx];
      group.position.set(Math.sin(angle) * R, y, Math.cos(angle) * R);
      group.rotation.y = angle;
      const baseScale = 0.80;
      group.scale.setScalar(baseScale);
      this.itemsGroup.add(group);

      this.itemNodes.push({
        item,
        group,
        basePos: group.position.clone(),
        baseRot: group.rotation.clone(),
        baseScale,
        ringIdx: rIdx,
        ringRadius: R,
        ringY: y,
        baseAngle: angle
      });
    });
  }

  updateSelectionHighlight(activeId) {
    let lockedNode = null;
    for (const node of this.itemNodes) {
      const isSel = node.item.id === activeId;
      const halo = node.group.getObjectByName('selection-halo');
      if (halo) halo.visible = isSel;
      if (isSel) lockedNode = node;
    }
    if (lockedNode) {
      this.reticleGroup.visible = true;
      this.reticleGroup.position.copy(lockedNode.group.position);
    } else {
      this.reticleGroup.visible = false;
    }
  }

  renderToolsBar() {
    if (!this.toolsEl) return;
    let modeControls = '';
    if (this.subMode === 'panels') {
      const forms = [
        ['dome', '◐', '穹顶'],
        ['arc', '⌒', '弧幕'],
        ['grid', '⊞', '矩阵'],
        ['stack', '⧉', '景深']
      ];
      modeControls = forms.map(([id, glyph, tip]) => `
        <button type="button" class="holo-chip ${this.panelFormation === id ? 'is-on' : ''}" data-holo-formation="${id}" title="${tip}">${glyph}</button>
      `).join('') + '<span class="holo-sep"></span>';
    } else if (this.subMode === 'breakdown') {
      modeControls = `
        <button type="button" class="holo-chip" data-holo-act="prev-item" title="上一词">◀</button>
        <button type="button" class="holo-chip is-on" data-holo-act="next-item" title="下一词">▶</button>
        <span class="holo-sep"></span>
      `;
    } else if (this.subMode === 'rings') {
      modeControls = `
        <button type="button" class="holo-chip" data-holo-act="spin-boost" title="加速旋转">🌀</button>
        <span class="holo-sep"></span>
      `;
    }

    this.toolsEl.innerHTML = `
      ${modeControls}
      <button type="button" class="holo-chip ${this.scanlinesOn ? 'is-on' : ''}" data-holo-act="toggle-scan" title="扫描线">≡</button>
      <button type="button" class="holo-chip" data-holo-act="reset-cam" title="重置镜头">⟲</button>
      <button type="button" class="holo-chip holo-native-btn ${this.nativeBridgeOpen ? 'is-on' : ''}" data-holo-act="toggle-native" title="切入原生 Holo-Lab 2.0">⚡</button>
    `;
  }

  renderDetailCard(list, state, activeId) {
    if (!this.detailEl) return;
    const item = list.items.find((x) => x.id === activeId);
    if (!item) {
      this.detailEl.hidden = true;
      return;
    }
    const peers = list.items.filter((x) => x.id !== item.id && x.category === item.category).slice(0, 4);

    this.detailEl.hidden = false;
    this.detailEl.innerHTML = `
      <div class="hd-top">
        <i>${esc(item.category || 'HOLO')}</i>
        <span>${'★'.repeat(item.mastery || 3)}</span>
        <button type="button" data-holo-act="close-detail" title="收起">×</button>
      </div>
      <h3>${esc(item.text)}</h3>
      ${item.subtitle ? `<div class="hd-sub">${esc(item.subtitle)}</div>` : ''}
      ${peers.length ? `
        <div class="hd-peers">
          <div class="hd-peer-chips">
            ${peers.map((p) => `<button type="button" data-holo-select="${esc(p.id)}">${esc(p.text)}</button>`).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  animate(now) {
    if (!this.active) return;
    requestAnimationFrame(this.animate);
    if (this.nativeBridgeOpen) return;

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
    for (let i = 0; i < this.itemNodes.length; i++) {
      stepCarrierItemDynamics(this.itemNodes[i].group, this.clock, i, reducedMotion);
    }
    if (!reducedMotion) {
      this.outerGimbal.rotation.z = this.clock * 0.14;
      this.innerGimbal.rotation.z = -this.clock * 0.28;

      if (this.subMode === 'rings') {
        this.ringSpinAngle += this.ringSpinVelocity * dt;
        this.ringSpinVelocity += (0.24 - this.ringSpinVelocity) * Math.min(1, dt * 1.8);
        for (const node of this.itemNodes) {
          const dir = node.ringIdx % 2 === 0 ? 1 : -0.75;
          const a = node.baseAngle + this.ringSpinAngle * dir;
          node.group.position.set(
            Math.sin(a) * node.ringRadius,
            node.ringY + Math.sin(this.clock * 1.6 + node.baseAngle) * 0.08,
            Math.cos(a) * node.ringRadius
          );
          node.group.lookAt(this.core.camera.position.x, node.group.position.y, this.core.camera.position.z);
        }
      } else if (this.subMode === 'breakdown') {
        const hero = this.itemNodes[0];
        if (hero) {
          hero.group.rotation.y = Math.sin(this.clock * 0.65) * 0.32;
          hero.group.position.y = 0.45 + Math.sin(this.clock * 1.5) * 0.07;
        }
        for (const sh of this.shardMeshes) {
          sh.mesh.position.y = sh.basePos.y + Math.sin(this.clock * 1.8 + sh.phase) * 0.08;
        }
      } else if (this.subMode === 'constellation') {
        for (const node of this.itemNodes) {
          node.group.lookAt(this.core.camera.position);
        }
      } else {
        // panels gentle holographic hover
        for (let i = 0; i < this.itemNodes.length; i++) {
          const node = this.itemNodes[i];
          node.group.position.y = node.basePos.y + Math.sin(this.clock * 1.4 + i * 0.45) * 0.05;
        }
      }

      if (this.reticleGroup.visible) {
        const locked = this.itemNodes.find((n) => n.item.id === this._ctx?.selectedItemId);
        if (locked) {
          this.reticleGroup.position.copy(locked.group.position);
          this.reticleGroup.lookAt(this.core.camera.position);
          this.reticleGroup.children[0].rotation.z = this.clock * 0.9;
          this.reticleGroup.children[1].rotation.z = -this.clock * 0.55;
        }
      }
    }

    this.core.renderer.render(this.scene, this.core.camera);
  }
}

function extractWordBreakdownShards(item, allItems) {
  const word = String(item.text || '').trim();
  const shards = [];

  if (/^[a-zA-Z\-\s]+$/.test(word) && word.length >= 4) {
    const clean = word.toLowerCase().replace(/[^a-z]/g, '');
    const prefixes = ['inter', 'trans', 'super', 'under', 'photo', 'tele', 'micro', 'bio', 'geo', 'anti', 'auto', 'con', 'pre', 'pro', 'sub', 're', 'un', 'in', 'ex', 'de'];
    const suffixes = ['tion', 'sion', 'ment', 'ness', 'able', 'ible', 'ology', 'graph', 'sphere', 'sis', 'ive', 'ous', 'al', 'er', 'or', 'ic', 'ly'];
    const pref = prefixes.find((p) => clean.startsWith(p) && clean.length - p.length >= 3);
    const suff = suffixes.find((s) => clean.endsWith(s) && clean.length - s.length >= 3);

    if (pref) shards.push({ ring: 'inner', kind: '前缀 PREFIX', main: `${pref}-`, sub: '构词词首', color: '#38bdf8' });
    const stemStart = pref ? pref.length : 0;
    const stemEnd = suff ? clean.length - suff.length : clean.length;
    const stem = clean.slice(stemStart, Math.max(stemStart + 2, stemEnd));
    shards.push({ ring: 'inner', kind: '词根 STEM', main: stem, sub: `${clean.length} 字母核心`, color: '#67e8f9' });
    if (suff) shards.push({ ring: 'inner', kind: '后缀 SUFFIX', main: `-${suff}`, sub: '词性词尾', color: '#a78bfa' });
  } else {
    const chars = [...word].slice(0, 3);
    chars.forEach((ch, idx) => {
      shards.push({ ring: 'inner', kind: `语素 0${idx + 1}`, main: ch, sub: '核心字元', color: '#38bdf8' });
    });
  }

  shards.push({
    ring: 'outer',
    kind: '核心释义 MEANING',
    main: (item.subtitle || '核心概念').slice(0, 18),
    sub: item.category || '学科词条',
    color: '#34d399'
  });

  shards.push({
    ring: 'outer',
    kind: '学科维度 DOMAIN',
    main: item.category || 'General',
    sub: `掌握度 ★${item.mastery || 3}/5`,
    color: '#fbbf24'
  });

  const peers = allItems.filter((x) => x.id !== item.id && x.category === item.category).slice(0, 2);
  peers.forEach((p) => {
    shards.push({
      ring: 'outer',
      kind: '同族关联 PEER',
      main: p.text.slice(0, 16),
      sub: (p.subtitle || '').slice(0, 14),
      color: '#f472b6'
    });
  });

  return shards;
}

function createHoloShardSprite(kicker, mainText, subText, accent = '#38bdf8') {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(4, 18, 36, 0.86)';
  roundRect(ctx, 8, 8, 368, 144, 22);
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.font = '700 18px -apple-system, "PingFang SC", sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText(String(kicker).slice(0, 22), 26, 42);

  ctx.font = '800 32px -apple-system, "PingFang SC", sans-serif';
  ctx.fillStyle = '#f0f9ff';
  ctx.fillText(String(mainText).slice(0, 16), 26, 88);

  ctx.font = '500 20px -apple-system, "PingFang SC", sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(String(subText || '').slice(0, 22), 26, 124);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.95, 0.82, 1);
  return sprite;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
