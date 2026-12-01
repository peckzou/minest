/**
 * Minest Universal Display System V2 — Paradigm 11: 3D Curio & Treasure Shelf Apparatus (`paradigms/shelf-engine.js`)
 *
 * Dedicated 3D Spatial Shelf System for Placing, Curating, Drag-Swapping & Inspecting 3D Items:
 *  1. Three Physical 3D Shelf Architectures:
 *     - `duobaoge` (`🪵 多宝博古阁`): Rosewood joinery, staggered curio niches, central Moon-Gate (`圆月龛`) & brass brackets
 *     - `floating` (`🏛 悬浮玻璃架`): Brushed-brass twin uprights + beveled smoked-glass tiers + warm LED strip rails
 *     - `apothecary` (`🧪 标本陈列柜`): Deep dark-oak Wunderkammer cubbies + velvet alcove backboards + brass slot tags
 *  2. Tailored 3D Micro-Stands per Carrier Morphology:
 *     - `crystal-sphere` / `core-stone` -> Brass Ring Tripod Cradle
 *     - `capsule` -> Twin-Notch Velvet Saddle Stand
 *     - `ribbon` -> Top-Mounted Brass Suspension Crossbar (swallowtail silk hangs & sways freely)
 *     - `wood-plaque` / `metal-plate` / `material-card` / `frameless` -> Angled Museum Display Easel
 *  3. True Spatial Shelf Interactions:
 *     - Direct 3D Drag-and-Drop across occupied & empty shelf cubbies (`空展格`) with live holographic berth highlight
 *     - Click an empty cubby to place the currently selected 3D item onto that exact shelf slot (or `+ 新物入架`)
 *     - `🔍 取下把玩` Pull-Off-Shelf Inspection: glides any 3D item off its stand into mid-air for 360° close-up rotation
 *     - 1-Click Curatorial Sorting (`📂 学科分格` / `★ 掌握分层`) & `🎲 立体器物混搭` showcase + 3 lighting moods
 */

import * as THREE from 'three';
import { stepCarrierItemDynamics, stepGlobalMaterialDynamics } from '../render/carriers.js?v=10p10';
import { buildStandaloneCarrierGroup, getSharedParadigmWebGLCore } from './holo-console-engine.js?v=10p10';

const CABINET_STYLES = [
  { id: 'duobaoge', icon: '🪵', label: '博古多宝阁', wood: '#3b1f14', trim: '#d4af37', back: '#1c110d', bg: '#0c0908' },
  { id: 'floating', icon: '🏛', label: '悬浮玻璃架', wood: '#1e293b', trim: '#eab308', back: '#0f172a', bg: '#070b14' },
  { id: 'apothecary', icon: '🧪', label: '标本陈列柜', wood: '#231815', trim: '#b45309', back: '#31101d', bg: '#09070d' }
];

const LIGHT_MOODS = [
  { id: 'warm', icon: '🕯', label: '暖光', keyColor: '#fef3c7', stripColor: '#fbbf24', rimColor: '#f59e0b' },
  { id: 'gallery', icon: '❄', label: '美术馆', keyColor: '#f8fafc', stripColor: '#e0f2fe', rimColor: '#38bdf8' },
  { id: 'neon', icon: '🌌', label: '流光', keyColor: '#e0e7ff', stripColor: '#22d3ee', rimColor: '#c084fc' }
];

const SLOTS_PER_BAY = 18; // 6 cols × 3 tiers (+ empty cubbies for free 3D placement!)

export class CurioShelf3DEngine {
  constructor(rootEl, callbacks = {}) {
    this.root = rootEl;
    this.callbacks = callbacks;
    this.core = getSharedParadigmWebGLCore();

    this.active = false;
    this._ctx = null;
    this.sceneKey = '';

    this.cabinetStyle = 'duobaoge'; // 'duobaoge' | 'floating' | 'apothecary'
    this.lightMood = 'warm';
    this.conveyorMode = false; // Dynamic tier conveyor belt mode on the 3D Shelf!
    this.conveyorPhase = 0;
    this.bayIndex = 0;
    this.inspectingItemId = null; // When set, pulls that 3D item forward off the shelf for 360° close-up inspection!

    // Per-list slot assignment map (`listId -> Map<slotGlobalIdx, itemId>`) — never mutates ContentItem!
    this.slotAssignmentsByList = new Map();

    this.scene = new THREE.Scene();
    this.scene.environment = this.core.envTexture;
    this.cabinetGroup = new THREE.Group();
    this.slotsGroup = new THREE.Group();
    this.itemsGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.scene.add(this.cabinetGroup, this.slotsGroup, this.itemsGroup, this.fxGroup);

    this.setupLights();

    this.slotDefs = []; // { localIdx, globalIdx, x, y, z, w, h, hitbox, highlightMesh, isHeroMoon }
    this.itemNodes = []; // { item, slotGlobalIdx, wrapper, group, homePos, curPos, targetPos, curScale, targetScale }

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.65);
    this.draggingNode = null;
    this.hoveredSlotGlobalIdx = null;
    this.pointerDownInfo = null;
    this.lastClickTime = 0;
    this.lastClickedId = null;
    this.cameraGlide = null;

    this.clock = 0;
    this.lastTime = performance.now();

    this.buildDOM();
    this.bindEvents();
    this.animate = this.animate.bind(this);
  }

  setupLights() {
    this.hemiLight = new THREE.HemisphereLight('#fffbeb', '#0f172a', 1.05);
    this.keyLight = new THREE.DirectionalLight('#fef3c7', 1.75);
    this.keyLight.position.set(4.5, 8.5, 9.5);
    this.rimLight = new THREE.PointLight('#f59e0b', 1.6, 24);
    this.rimLight.position.set(-6, 3.5, 5);
    this.inspectSpot = new THREE.SpotLight('#fffbeb', 0, 14, Math.PI / 5, 0.45, 1.1);
    this.inspectSpot.position.set(0, 2.8, 6.8);
    this.scene.add(this.hemiLight, this.keyLight, this.rimLight, this.inspectSpot, this.inspectSpot.target);
  }

  applyLightingMood() {
    const mood = LIGHT_MOODS.find((m) => m.id === this.lightMood) || LIGHT_MOODS[0];
    const style = CABINET_STYLES.find((s) => s.id === this.cabinetStyle) || CABINET_STYLES[0];
    this.scene.background = new THREE.Color(style.bg);
    this.scene.fog = new THREE.FogExp2(style.bg, 0.018);
    this.keyLight.color.set(mood.keyColor);
    this.rimLight.color.set(mood.rimColor);
    this.inspectSpot.color.set(mood.keyColor);
  }

  buildDOM() {
    this.root.innerHTML = `
      <div class="v2-s3d-workbench">
        <div class="v2-s3d-stage" data-shelf-stage>
          <div class="v2-s3d-tophud" data-shelf-tophud></div>
          <div class="v2-s3d-bottomhud" data-shelf-bottomhud></div>
        </div>
      </div>
    `;
    this.stageEl = this.root.querySelector('[data-shelf-stage]');
    this.topHudEl = this.root.querySelector('[data-shelf-tophud]');
    this.bottomHudEl = this.root.querySelector('[data-shelf-bottomhud]');
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-shelf-act]');
      if (!btn || !this._ctx) return;
      const act = btn.getAttribute('data-shelf-act');

      if (act === 'style') {
        this.cabinetStyle = btn.getAttribute('data-style') || 'duobaoge';
        this.sceneKey = '';
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
      } else if (act === 'mood') {
        const idx = LIGHT_MOODS.findIndex((m) => m.id === this.lightMood);
        this.lightMood = LIGHT_MOODS[(idx + 1) % LIGHT_MOODS.length].id;
        this.sceneKey = '';
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
      } else if (act === 'sort-cat') {
        this.organizeShelfBy('category');
      } else if (act === 'sort-mastery') {
        this.organizeShelfBy('mastery');
      } else if (act === 'toggle-conveyor') {
        this.conveyorMode = !this.conveyorMode;
        this.sceneKey = '';
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
      } else if (act === 'showcase-3d') {
        this.callbacks.onMix3DShelfCarriers?.();
      } else if (act === 'add-item') {
        this.callbacks.onOpenQuickGenerator?.();
      } else if (act === 'toggle-inspect') {
        const targetId = this._ctx.selectedItemId || this._ctx.list.items[0]?.id;
        if (targetId) {
          this.inspectingItemId = this.inspectingItemId === targetId ? null : targetId;
          this.syncInspectionTargets();
          this.renderHUD();
        }
      } else if (act === 'prev-bay' || act === 'next-bay') {
        const totalBays = this.getTotalBays(this._ctx.list);
        this.bayIndex = (this.bayIndex + (act === 'next-bay' ? 1 : -1) + totalBays) % totalBays;
        this.inspectingItemId = null;
        this.sceneKey = '';
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
      } else if (act === 'reset-cam') {
        this.inspectingItemId = null;
        this.syncInspectionTargets();
        this.resetCamera(false);
        this.renderHUD();
      }
    });

    this.stageEl.addEventListener('pointerdown', (e) => {
      if (e.target !== this.core.renderer.domElement || !this._ctx) return;
      this.pointerDownInfo = { x: e.clientX, y: e.clientY, dragged: false };

      const hitItemNode = this.raycastItemNode(e);
      if (hitItemNode && !this.inspectingItemId) {
        this.draggingNode = hitItemNode;
        this.core.controls.enabled = false;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.active || !this.draggingNode || !this._ctx) return;
      const moved = Math.hypot(e.clientX - (this.pointerDownInfo?.x || 0), e.clientY - (this.pointerDownInfo?.y || 0));
      if (moved < 5 && !this.pointerDownInfo?.dragged) return;
      if (this.pointerDownInfo) this.pointerDownInfo.dragged = true;

      const rect = this.core.renderer.domElement.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.core.camera);

      const planePt = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.dragPlane, planePt)) {
        this.draggingNode.curPos.set(
          Math.max(-5.8, Math.min(5.8, planePt.x)),
          Math.max(-2.6, Math.min(3.2, planePt.y)),
          0.95
        );
        this.draggingNode.targetPos.copy(this.draggingNode.curPos);
      }

      // Highlight whichever shelf cubby berth is under the cursor!
      const hitSlot = this.raycastSlot(e);
      this.setHoveredSlot(hitSlot ? hitSlot.globalIdx : null);
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.active) return;

      if (this.draggingNode) {
        const draggedNode = this.draggingNode;
        const wasDragged = Boolean(this.pointerDownInfo?.dragged);
        this.draggingNode = null;
        this.core.controls.enabled = true;

        if (wasDragged && this._ctx) {
          const targetSlot = this.raycastSlot(e);
          this.setHoveredSlot(null);
          if (targetSlot && targetSlot.globalIdx !== draggedNode.slotGlobalIdx) {
            this.moveOrSwapItemToSlot(draggedNode.item.id, targetSlot.globalIdx);
            this.pointerDownInfo = null;
            return;
          }
          // Snap back smoothly to home cubby stand
          draggedNode.targetPos.copy(draggedNode.homePos);
          this.pointerDownInfo = null;
          return;
        }
        this.setHoveredSlot(null);
      }

      if (!this.pointerDownInfo) return;
      const moved = Math.hypot(e.clientX - this.pointerDownInfo.x, e.clientY - this.pointerDownInfo.y);
      this.pointerDownInfo = null;
      if (moved > 6 || e.target !== this.core.renderer.domElement || !this._ctx) return;

      // 1. Did user click a 3D item on the shelf (or the currently inspected mid-air item)?
      const hitNode = this.raycastItemNode(e);
      if (hitNode) {
        const now = performance.now();
        const isDouble = this.lastClickedId === hitNode.item.id && (now - this.lastClickTime) < 360;
        this.lastClickedId = hitNode.item.id;
        this.lastClickTime = now;

        if (this.inspectingItemId === hitNode.item.id || isDouble) {
          this.inspectingItemId = this.inspectingItemId === hitNode.item.id ? null : hitNode.item.id;
        } else if (this.inspectingItemId) {
          this.inspectingItemId = hitNode.item.id;
        }
        this._ctx.selectedItemId = hitNode.item.id;
        this.callbacks.onSelectItem?.(hitNode.item);
        this.syncInspectionTargets();
        this.updateSelectionVisuals(hitNode.item.id);
        this.renderHUD();
        return;
      }

      // 2. Did user click an EMPTY shelf cubby? Place the currently selected 3D item right onto that cubby!
      const hitSlot = this.raycastSlot(e);
      if (hitSlot && this._ctx.selectedItemId) {
        const slotMap = this.ensureSlotMap(this._ctx.list);
        if (!slotMap.has(hitSlot.globalIdx)) {
          this.inspectingItemId = null;
          this.moveOrSwapItemToSlot(this._ctx.selectedItemId, hitSlot.globalIdx);
          return;
        }
      }

      // Clicking outside while inspecting puts the 3D item gently back onto its shelf stand
      if (this.inspectingItemId) {
        this.inspectingItemId = null;
        this.syncInspectionTargets();
        this.renderHUD();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.key === 'Escape' && this.inspectingItemId) {
        this.inspectingItemId = null;
        this.syncInspectionTargets();
        this.renderHUD();
      }
    });
  }

  raycastItemNode(e) {
    const rect = this.core.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.core.camera);
    const hits = this.raycaster.intersectObjects(this.itemsGroup.children, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData?.itemId) o = o.parent;
      if (o?.userData?.itemId) {
        return this.itemNodes.find((n) => n.item.id === o.userData.itemId) || null;
      }
    }
    return null;
  }

  raycastSlot(e) {
    const rect = this.core.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.core.camera);
    const hitboxes = this.slotDefs.map((s) => s.hitbox);
    const hits = this.raycaster.intersectObjects(hitboxes, false);
    if (!hits.length) return null;
    const gIdx = hits[0].object.userData?.slotGlobalIdx;
    return this.slotDefs.find((s) => s.globalIdx === gIdx) || null;
  }

  setHoveredSlot(globalIdx) {
    this.hoveredSlotGlobalIdx = globalIdx;
    for (const s of this.slotDefs) {
      s.highlightMesh.visible = s.globalIdx === globalIdx;
    }
  }

  setActive(active) {
    const becomingActive = Boolean(active) && !this.active;
    this.active = Boolean(active);
    if (this.active) {
      this.core.attachTo(this.stageEl, this);
      this.core.controls.enableZoom = true;
      if (becomingActive) {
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
    const toPos = new THREE.Vector3(0, 0.55, 8.35);
    const toTarget = new THREE.Vector3(0, 0.25, 0);
    if (immediate) {
      this.core.camera.position.copy(toPos);
      this.core.controls.target.copy(toTarget);
      this.core.controls.update();
      this.cameraGlide = null;
    } else {
      this.cameraGlide = {
        t: 0,
        fromPos: this.core.camera.position.clone(),
        toPos,
        fromTarget: this.core.controls.target.clone(),
        toTarget
      };
    }
  }

  getTotalBays(list) {
    // Always reserve at least 3 empty cubbies so the user can freely drag & place 3D items into empty slots!
    return Math.max(1, Math.ceil((list.items.length + 3) / SLOTS_PER_BAY));
  }

  ensureSlotMap(list) {
    let map = this.slotAssignmentsByList.get(list.id);
    const validIds = new Set(list.items.map((x) => x.id));

    if (!map) {
      map = new Map();
      list.items.forEach((it, idx) => map.set(idx, it.id));
      this.slotAssignmentsByList.set(list.id, map);
      return map;
    }

    // Remove deleted items & append any newly generated 3D items into the first free shelf cubby!
    const placedIds = new Set();
    for (const [slotIdx, id] of [...map.entries()]) {
      if (!validIds.has(id) || placedIds.has(id)) {
        map.delete(slotIdx);
      } else {
        placedIds.add(id);
      }
    }

    let cursor = 0;
    for (const it of list.items) {
      if (!placedIds.has(it.id)) {
        while (map.has(cursor)) cursor++;
        map.set(cursor, it.id);
        placedIds.add(it.id);
      }
    }
    return map;
  }

  moveOrSwapItemToSlot(itemId, targetGlobalIdx) {
    if (!this._ctx) return;
    const map = this.ensureSlotMap(this._ctx.list);
    let fromSlot = null;
    for (const [sIdx, id] of map.entries()) {
      if (id === itemId) {
        fromSlot = sIdx;
        break;
      }
    }
    const occupantId = map.get(targetGlobalIdx) || null;
    if (fromSlot !== null) map.delete(fromSlot);
    map.set(targetGlobalIdx, itemId);
    if (occupantId && fromSlot !== null && occupantId !== itemId) {
      map.set(fromSlot, occupantId);
    }

    this.sceneKey = '';
    this.render(this._ctx.list, this._ctx.state, itemId);
  }

  organizeShelfBy(criterion) {
    if (!this._ctx) return;
    const items = [...this._ctx.list.items];
    if (criterion === 'mastery') {
      // Highest mastery treasures on top tier (slots 0..5), reviewing middle, hard drill bottom!
      items.sort((a, b) => (b.mastery || 3) - (a.mastery || 3));
    } else {
      items.sort((a, b) => String(a.category || '').localeCompare(String(b.category || '')));
    }
    const map = new Map();
    items.forEach((it, idx) => map.set(idx, it.id));
    this.slotAssignmentsByList.set(this._ctx.list.id, map);
    this.bayIndex = 0;
    this.inspectingItemId = null;
    this.sceneKey = '';
    this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
  }

  render(list, state, selectedItemId = null) {
    if (!list) return;
    const activeId = selectedItemId || list.items[0]?.id || null;
    this._ctx = { list, state, selectedItemId: activeId };

    const totalBays = this.getTotalBays(list);
    if (this.bayIndex >= totalBays) this.bayIndex = 0;
    const slotMap = this.ensureSlotMap(list);

    const key = JSON.stringify({
      listId: list.id,
      len: list.items.length,
      style: this.cabinetStyle,
      conveyor: this.conveyorMode,
      mood: this.lightMood,
      bay: this.bayIndex,
      slots: [...slotMap.entries()],
      apps: list.items.map((it) => state.appearances[it.id])
    });

    if (key !== this.sceneKey) {
      this.sceneKey = key;
      this.rebuildShelfScene(list, state, slotMap);
    }

    this.syncInspectionTargets();
    this.updateSelectionVisuals(activeId);
    this.renderHUD();
  }

  clearScene() {
    for (const grp of [this.cabinetGroup, this.slotsGroup, this.itemsGroup, this.fxGroup]) {
      while (grp.children.length) {
        const ch = grp.children[0];
        grp.remove(ch);
        if (ch.geometry && !ch.geometry.userData?.shared) ch.geometry.dispose?.();
        if (ch.material && !ch.material.userData?.shared) ch.material.dispose?.();
      }
    }
    this.slotDefs = [];
    this.itemNodes = [];
  }

  rebuildShelfScene(list, state, slotMap) {
    this.clearScene();
    this.applyLightingMood();

    const style = CABINET_STYLES.find((s) => s.id === this.cabinetStyle) || CABINET_STYLES[0];
    const mood = LIGHT_MOODS.find((m) => m.id === this.lightMood) || LIGHT_MOODS[0];

    const woodMat = new THREE.MeshPhysicalMaterial({
      color: style.wood,
      roughness: this.cabinetStyle === 'duobaoge' ? 0.28 : 0.36,
      metalness: this.cabinetStyle === 'floating' ? 0.65 : 0.12,
      clearcoat: this.cabinetStyle === 'duobaoge' ? 0.65 : 0.25
    });
    const trimMat = new THREE.MeshPhysicalMaterial({
      color: style.trim,
      roughness: 0.22,
      metalness: 0.90
    });
    const backMat = new THREE.MeshPhysicalMaterial({
      color: style.back,
      roughness: 0.65,
      metalness: 0.1
    });
    const glassShelfMat = new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.36,
      clearcoat: 1.0
    });
    const stripMat = new THREE.MeshBasicMaterial({ color: mood.stripColor });

    // Cabinet overall dimensions: 6 columns × 3 tiers (`W = 10.6`, `H = 5.4`, `D = 1.18`)
    const cols = 6;
    const rows = 3;
    const cellW = 1.68;
    const cellH = 1.62;
    const totalW = cols * cellW + 0.36;
    const totalH = rows * cellH + 0.36;
    const depth = 1.18;
    const centerY = 0.28;

    // Gallery floor + subtle reflective plinth beneath the cabinet
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 18),
      new THREE.MeshPhysicalMaterial({ color: '#090d16', roughness: 0.26, metalness: 0.45, clearcoat: 0.5 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = centerY - totalH * 0.5 - 0.32;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.5, 0.30, depth + 0.42), woodMat);
    plinth.position.set(0, centerY - totalH * 0.5 - 0.16, 0);
    this.cabinetGroup.add(floor, plinth);

    if (this.cabinetStyle !== 'floating') {
      // Solid architectural backboard + top & outer side walls + brass corner brackets
      const backBoard = new THREE.Mesh(new THREE.BoxGeometry(totalW, totalH, 0.08), backMat);
      backBoard.position.set(0, centerY, -depth * 0.5 + 0.04);
      this.cabinetGroup.add(backBoard);

      for (const sx of [-totalW * 0.5 + 0.06, totalW * 0.5 - 0.06]) {
        const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, totalH, depth), woodMat);
        sideWall.position.set(sx, centerY, 0);
        this.cabinetGroup.add(sideWall);
      }
      for (const sy of [centerY - totalH * 0.5 + 0.06, centerY + totalH * 0.5 - 0.06]) {
        const capBoard = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.12, 0.12, depth + 0.08), woodMat);
        capBoard.position.set(0, sy, 0);
        this.cabinetGroup.add(capBoard);
      }
      // 4 Brass Corner Plates
      for (const [cx, cy] of [
        [-totalW * 0.5, centerY + totalH * 0.5],
        [totalW * 0.5, centerY + totalH * 0.5],
        [-totalW * 0.5, centerY - totalH * 0.5],
        [totalW * 0.5, centerY - totalH * 0.5]
      ]) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, depth + 0.12), trimMat);
        corner.position.set(cx, cy, 0);
        this.cabinetGroup.add(corner);
      }
    } else {
      // Floating Smoked-Glass & Brushed-Brass Uprights!
      for (let u = 0; u <= 3; u++) {
        const ux = -totalW * 0.46 + (u / 3) * totalW * 0.92;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, totalH + 0.3, 16), trimMat);
        post.position.set(ux, centerY, -depth * 0.34);
        const frontPost = post.clone();
        frontPost.position.z = depth * 0.34;
        this.cabinetGroup.add(post, frontPost);
      }
    }

    // Horizontal Shelf Planks + Warm Recessed Under-Shelf LED Light Strips
    for (let r = 0; r <= rows; r++) {
      const py = centerY + (rows * 0.5 - r) * cellH;
      if (r > 0 && r < rows) {
        const plank = new THREE.Mesh(
          new THREE.BoxGeometry(totalW - 0.16, 0.075, depth - 0.04),
          this.cabinetStyle === 'floating' ? glassShelfMat : woodMat
        );
        // Staggered Duobaoge stepped aesthetic: alternate subtle depth offset!
        plank.position.set(0, py, 0);
        this.cabinetGroup.add(plank);
      }
      if (r < rows) {
        // Under-shelf warm LED light bar illuminating every tier of 3D items!
        const ledBar = new THREE.Mesh(new THREE.BoxGeometry(totalW - 0.4, 0.022, 0.04), stripMat);
        ledBar.position.set(0, py - 0.055, depth * 0.32);
        this.cabinetGroup.add(ledBar);
      }
    }

    // Vertical Cubby Partitions (open horizontal lanes when `conveyorMode` is ON, + spinning brass end-rollers!)
    this.tierRollers = [];
    for (let r = 0; r < rows; r++) {
      const rowCenterY = centerY + ((rows - 1) * 0.5 - r) * cellH;
      const floorY = rowCenterY - cellH * 0.5 + 0.04;
      if (this.conveyorMode) {
        // Brass end drive rollers + rubber belt track along the entire shelf tier!
        const beltStrip = new THREE.Mesh(
          new THREE.BoxGeometry(totalW - 0.36, 0.032, 0.62),
          new THREE.MeshPhysicalMaterial({ color: '#111827', roughness: 0.45, metalness: 0.6 })
        );
        beltStrip.position.set(0, floorY + 0.015, 0.12);
        this.cabinetGroup.add(beltStrip);
        for (const rx of [-totalW * 0.5 + 0.24, totalW * 0.5 - 0.24]) {
          const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.68, 18), trimMat);
          roller.rotation.x = Math.PI / 2;
          roller.position.set(rx, floorY + 0.02, 0.12);
          roller.userData.tierDir = r % 2 === 0 ? 1 : -1;
          this.cabinetGroup.add(roller);
          this.tierRollers.push(roller);
        }
        continue;
      }
      for (let c = 1; c < cols; c++) {
        if (this.cabinetStyle === 'floating') continue;
        // In Duobaoge style, create asymmetric stepped curio joinery while keeping clean cubby berths!
        const heightScale = this.cabinetStyle === 'duobaoge' && ((r + c) % 3 === 0) ? 0.72 : 1.0;
        const div = new THREE.Mesh(new THREE.BoxGeometry(0.065, cellH * heightScale, depth - 0.10), woodMat);
        const yShift = heightScale < 1 ? (r % 2 === 0 ? -cellH * 0.14 : cellH * 0.14) : 0;
        div.position.set(-cols * 0.5 * cellW + c * cellW, rowCenterY + yShift, 0);
        this.cabinetGroup.add(div);
      }
    }

    // Build the 18 Interactive 3D Cubby Berths for the current Bay (`row 0 = top tier .. row 2 = bottom tier`)
    const itemById = new Map(list.items.map((x) => [x.id, x]));
    const hitGeo = new THREE.BoxGeometry(cellW * 0.92, cellH * 0.90, depth * 0.9);
    hitGeo.userData.shared = true;
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    hitMat.userData.shared = true;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const localIdx = r * cols + c;
        const globalIdx = this.bayIndex * SLOTS_PER_BAY + localIdx;
        const sx = (c - (cols - 1) * 0.5) * cellW;
        const sy = centerY + ((rows - 1) * 0.5 - r) * cellH;
        const floorY = sy - cellH * 0.5 + 0.04;

        // Centerpiece Moon-Gate Circular Frame (`圆月多宝龛`) in Duobaoge style!
        const isHeroMoon = this.cabinetStyle === 'duobaoge' && r === 1 && (c === 2 || c === 3);
        if (isHeroMoon) {
          const moonRing = new THREE.Mesh(
            new THREE.TorusGeometry(cellH * 0.44, 0.032, 12, 48),
            trimMat
          );
          moonRing.position.set(sx, sy, depth * 0.36);
          this.cabinetGroup.add(moonRing);
        }

        const hitbox = new THREE.Mesh(hitGeo, hitMat);
        hitbox.position.set(sx, sy, 0.1);
        hitbox.userData.slotGlobalIdx = globalIdx;
        this.slotsGroup.add(hitbox);

        const highlightMesh = new THREE.Mesh(
          new THREE.BoxGeometry(cellW * 0.90, cellH * 0.88, depth * 0.78),
          new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.85 })
        );
        highlightMesh.position.set(sx, sy, 0.08);
        highlightMesh.visible = false;
        this.slotsGroup.add(highlightMesh);

        const occupantId = slotMap.get(globalIdx);
        const occupant = occupantId ? itemById.get(occupantId) : null;

        if (!occupant) {
          // Subtle Brass Empty-Cubby Berth Pad (`空展格` inviting 3D item placement!)
          const emptyPad = new THREE.Mesh(
            new THREE.RingGeometry(0.22, 0.28, 28),
            new THREE.MeshBasicMaterial({ color: style.trim, side: THREE.DoubleSide, transparent: true, opacity: 0.30 })
          );
          emptyPad.rotation.x = -Math.PI / 2;
          emptyPad.position.set(sx, floorY + 0.02, 0.08);
          this.slotsGroup.add(emptyPad);
        } else {
          const app = state.appearances[occupant.id] || {};
          const itemIdx = list.items.indexOf(occupant);
          const wrapper = new THREE.Group();
          const homePos = new THREE.Vector3(sx, sy - 0.03, 0.12);
          wrapper.position.copy(homePos);
          wrapper.userData.itemId = occupant.id;

          // Attach micro-stand to wrapper in conveyorMode so stand & 3D item ride the belt together!
          const stand = buildShelfMicroStand(
            app.type || 'material-card',
            this.conveyorMode ? (floorY - (sy - 0.03)) : floorY,
            this.conveyorMode ? ((sy + cellH * 0.5 - 0.06) - (sy - 0.03)) : (sy + cellH * 0.5 - 0.06),
            this.conveyorMode ? 0 : sx,
            trimMat
          );
          if (this.conveyorMode) {
            stand.position.z = -0.12;
            wrapper.add(stand);
          } else {
            this.slotsGroup.add(stand);
          }

          const carrier = buildStandaloneCarrierGroup(occupant, app, itemIdx, false);
          if (['wood-plaque', 'metal-plate', 'material-card'].includes(app.type || 'material-card')) {
            carrier.rotation.x = -0.14; // Museum easel display angle!
          }
          const baseScale = isHeroMoon ? 0.94 : 0.84;
          wrapper.scale.setScalar(baseScale);
          wrapper.add(carrier);
          this.itemsGroup.add(wrapper);

          this.itemNodes.push({
            item: occupant,
            row: r,
            spanW: cols * cellW,
            slotGlobalIdx: globalIdx,
            wrapper,
            group: carrier,
            homePos,
            curPos: homePos.clone(),
            targetPos: homePos.clone(),
            baseScale,
            curScale: baseScale,
            targetScale: baseScale
          });
        }

        this.slotDefs.push({ localIdx, globalIdx, x: sx, y: sy, floorY, hitbox, highlightMesh, isHeroMoon });
      }
    }
  }

  syncInspectionTargets() {
    let inspectedNode = null;
    for (const n of this.itemNodes) {
      if (n.item.id === this.inspectingItemId) {
        inspectedNode = n;
        n.targetPos.set(0, 0.38, 4.45);
        n.targetScale = 1.68;
      } else {
        n.targetPos.copy(n.homePos);
        n.targetScale = n.baseScale;
        n.wrapper.rotation.y = 0;
      }
    }
    if (inspectedNode) {
      this.inspectSpot.intensity = 4.2;
      this.inspectSpot.target.position.set(0, 0.38, 4.45);
    } else {
      this.inspectSpot.intensity = 0;
    }
  }

  updateSelectionVisuals(activeId) {
    for (const n of this.itemNodes) {
      const halo = n.group.getObjectByName('selection-halo');
      if (halo) halo.visible = n.item.id === activeId && n.item.id !== this.inspectingItemId;
    }
  }

  renderHUD() {
    if (!this._ctx || !this.topHudEl || !this.bottomHudEl) return;
    const { list, selectedItemId } = this._ctx;
    const activeItem = list.items.find((x) => x.id === selectedItemId) || list.items[0];
    const totalBays = this.getTotalBays(list);
    const mood = LIGHT_MOODS.find((m) => m.id === this.lightMood) || LIGHT_MOODS[0];

    this.topHudEl.innerHTML = `
      <div class="s3d-pill-bar">
        ${CABINET_STYLES.map((cs) => `
          <button type="button" class="s3d-btn ${this.cabinetStyle === cs.id ? 'is-on' : ''}" data-shelf-act="style" data-style="${cs.id}" title="${cs.label}">
            ${cs.icon} ${cs.id === 'duobaoge' ? '多宝' : (cs.id === 'floating' ? '玻璃' : '标本')}
          </button>
        `).join('')}
        <button type="button" class="s3d-btn ${this.conveyorMode ? 'is-on' : ''}" data-shelf-act="toggle-conveyor" title="开启博古架层板回转传送带动态模式">⛓ 传送</button>
        <button type="button" class="s3d-btn" data-shelf-act="showcase-3d" title="一键混搭立体器物（水晶球/原石/胶囊/玉佩/竹简/丝带）入架">🎲 混排</button>
        <button type="button" class="s3d-btn" data-shelf-act="sort-mastery" title="按掌握度分层（顶层精通珍藏 · 下层重点攻克）">★</button>
        <button type="button" class="s3d-btn" data-shelf-act="mood" title="切换柜内灯光氛围">${mood.icon}</button>
        <button type="button" class="s3d-btn" data-shelf-act="reset-cam" title="正视全柜">⟲</button>
      </div>
    `;

    this.bottomHudEl.innerHTML = `
      <div class="s3d-pill-bar">
        ${totalBays > 1 ? `
          <button type="button" class="s3d-btn" data-shelf-act="prev-bay" title="上一展柜">◀</button>
          <span class="s3d-badge">${this.bayIndex + 1}/${totalBays} 柜</span>
          <button type="button" class="s3d-btn" data-shelf-act="next-bay" title="下一展柜">▶</button>
        ` : `<span class="s3d-badge">拖放换格 · 点空格入架</span>`}
        ${activeItem ? `
          <b style="color:#fef3c7;font-size:13px">${esc(activeItem.text)}</b>
          ${activeItem.subtitle ? `<span class="s3d-sub">· ${esc(activeItem.subtitle.slice(0, 22))}</span>` : ''}
          <button type="button" class="s3d-btn ${this.inspectingItemId === activeItem.id ? 'is-on' : ''}" data-shelf-act="toggle-inspect" title="从博古架取下至空中 360° 微距把玩">
            🔍 ${this.inspectingItemId === activeItem.id ? '放回原格' : '取下把玩'}
          </button>
        ` : ''}
      </div>
    `;
  }

  animate(now) {
    if (!this.active) return;
    requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.clock += dt;

    if (this.cameraGlide) {
      this.cameraGlide.t = Math.min(1, this.cameraGlide.t + dt * 2.5);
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

    const beltActive = this.conveyorMode && !reducedMotion && !this.inspectingItemId && !this.draggingNode;
    if (beltActive) {
      this.conveyorPhase += dt * 0.85;
      if (this.tierRollers) {
        for (const r of this.tierRollers) {
          r.rotation.z -= dt * 2.8 * (r.userData.tierDir || 1);
        }
      }
    }

    for (let i = 0; i < this.itemNodes.length; i++) {
      const n = this.itemNodes[i];
      if (this.conveyorMode && n.item.id !== this.inspectingItemId && n !== this.draggingNode) {
        const dir = n.row % 2 === 0 ? 1 : -1;
        const halfSpan = n.spanW * 0.5;
        let wrappedX = ((n.homePos.x + this.conveyorPhase * dir + halfSpan) % n.spanW + n.spanW) % n.spanW - halfSpan;
        n.curPos.set(wrappedX, n.homePos.y, n.homePos.z);
        n.targetPos.copy(n.curPos);
      } else if (n !== this.draggingNode) {
        n.curPos.lerp(n.targetPos, Math.min(1, dt * 8.5));
      }
      n.curScale += (n.targetScale - n.curScale) * Math.min(1, dt * 8.5);
      n.wrapper.position.copy(n.curPos);
      n.wrapper.scale.setScalar(n.curScale);

      if (n.item.id === this.inspectingItemId && !reducedMotion) {
        n.wrapper.rotation.y += dt * 0.58;
        n.wrapper.position.y += Math.sin(this.clock * 2.0) * 0.03;
      }
      stepCarrierItemDynamics(n.group, this.clock, i, reducedMotion);
    }

    this.core.renderer.render(this.scene, this.core.camera);
  }
}

/**
 * Tailored physical 3D stand inside each shelf cubby matching the item's 3D carrier form!
 */
function buildShelfMicroStand(carrierType, floorY, ceilingY, sx, brassMat) {
  const g = new THREE.Group();
  const velvetMat = new THREE.MeshPhysicalMaterial({ color: '#1e1b2e', roughness: 0.85, metalness: 0.05 });

  if (carrierType === 'crystal-sphere' || carrierType === 'core-stone') {
    // 3D Brass Ring Cradle + 3 Tripod Feet for Spheres & Raw Gems!
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 10, 32), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(sx, floorY + 0.14, 0.12);
    g.add(ring);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.16, 8), brassMat);
      leg.position.set(sx + Math.cos(a) * 0.22, floorY + 0.07, 0.12 + Math.sin(a) * 0.22);
      g.add(leg);
    }
  } else if (carrierType === 'capsule') {
    // Twin Velvet Saddle Pillars for 3D Capsules
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.30), velvetMat);
    pad.position.set(sx, floorY + 0.025, 0.12);
    g.add(pad);
    for (const ox of [-0.22, 0.22]) {
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.18), brassMat);
      fork.position.set(sx + ox, floorY + 0.11, 0.12);
      g.add(fork);
    }
  } else if (carrierType === 'stele') {
    // Stepped Stone Monument Base for 3D Obelisk / Stele!
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.42), velvetMat);
    base.position.set(sx, floorY + 0.04, 0.12);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.30), brassMat);
    collar.position.set(sx, floorY + 0.10, 0.12);
    g.add(base, collar);
  } else if (carrierType === 'ribbon') {
    // Overhead Brass Suspension Crossbar so Swallowtail Silk Ribbons hang from the cubby ceiling!
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.92, 12), brassMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(sx, ceilingY - 0.10, 0.12);
    g.add(bar);
  } else {
    // Classic Museum Velvet Plinth + Brass Front Lip Easel for Custom-Silhouetted Plaques & Cards
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.36), velvetMat);
    plinth.position.set(sx, floorY + 0.03, 0.12);
    const frontLip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.045, 0.035), brassMat);
    frontLip.position.set(sx, floorY + 0.075, 0.27);
    const backSupport = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.04), brassMat);
    backSupport.rotation.x = -0.18;
    backSupport.position.set(sx, floorY + 0.21, -0.02);
    g.add(plinth, frontLip, backSupport);
  }
  return g;
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
