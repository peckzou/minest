/**
 * Minest Universal Display System V2 — Graphics-First Immersive Visual Studio (`studio/app.js`)
 *
 * Pure Visual / Icon-Driven Spatial UI:
 *  - 100vw × 100vh Full-Bleed Stage (zero permanent text sidebars)
 *  - VisionOS-style Bottom SVG Schematic Dock for all 10 Underlying Host Paradigms
 *  - Collapsible Floating Visual Craft Palette: 7 SVG Carrier Silhouettes × 16 3D Material Orbs × 6 Live `Aa` Craft Tiles
 *  - Compact Top-Left Dataset Pill + Top-Right Icon Actions (`🎨`, `⊞`, `↶`, `↷`, `⤓`)
 */

import { getItemAdapterSpec } from '../core/adapters.js?v=10p10';
import {
  computeHostBerthPlacements,
  EXHIBITION_HOST_SYSTEMS,
  getExhibitionHostSpec
} from '../core/exhibition-hosts-spec.js?v=10p10';
import {
  cloneState,
  StateHistoryManager,
  V2PersistenceStore
} from '../core/history.js?v=10p10';
import {
  getHostParadigmSpec,
  HOST_PARADIGM_IDS,
  HOST_PARADIGMS
} from '../core/host-paradigms.js?v=10p10';
import {
  analyzeDatasetFeatures,
  buildOfflineBundle,
  createMvp100WordsList,
  evaluateCompatibility,
  parseUserRawInputToItems,
  recommendViewPresets,
  resolveMaterialSpec,
  UNIVERSAL_CARRIERS,
  UNIVERSAL_MATERIALS
} from '../core/item-generator.js?v=10p10';
import {
  applyTemplateToNewList,
  createAcceptance30List,
  createBlueprintExampleList,
  createDefaultSceneState,
  defaultAppearanceForIndex,
  defaultDisplayTitle,
  DISPLAY_TYPES,
  dockDisplaysToHostSystem,
  exportV2Config,
  importV2Config,
  normalizeAppearance,
  projectBoardToLists
} from '../core/schema.js?v=10p10';
import {
  CARRIER_VISUALS,
  computeMaterialOrbStyle,
  MOTION_MODE_VISUALS,
  PARADIGM_VISUALS,
  TEXT_CRAFT_VISUALS
} from '../core/visual-glyphs.js?v=10p10';
import { ConveyorBelt3DEngine } from '../paradigms/conveyor-engine.js?v=10p10';
import { HoloConsoleEngine } from '../paradigms/holo-console-engine.js?v=10p10';
import { KanbanBoardEngine } from '../paradigms/kanban-engine.js?v=10p10';
import { MachineryAndMatrix3DEngine } from '../paradigms/machinery-matrix-engines.js?v=10p10';
import { SandtableAndPalace3DEngine } from '../paradigms/sandtable-palace-engines.js?v=10p10';
import { CurioShelf3DEngine } from '../paradigms/shelf-engine.js?v=10p10';
import { Spatial3DParadigmsEngine } from '../paradigms/spatial3d-paradigms.js?v=10p10';
import { ExhibitionSpaceManager } from '../render/exhibition.js?v=10p10';
import { Accessible2DRenderer } from '../render/fallback2d.js?v=10p10';

const BLUEPRINT_EXAMPLE_JSON = {
  version: '2.0-concept',
  listId: 'english-civics-01',
  items: [
    {
      id: 'item-executive',
      text: 'Executive',
      carrier: { type: 'wood-plaque', material: 'oak', textEffect: 'engraved' },
      adapter: { bounds: [1.4, 0.5, 0.1], readableFace: 'front', anchors: ['back', 'bottom'], supports: ['select', 'rotate'] }
    },
    {
      id: 'item-legislative',
      text: 'Legislative',
      carrier: { type: 'crystal-sphere', material: 'clear-glass', textEffect: 'internal-etch' },
      adapter: { bounds: [0.8, 0.8, 0.8], readableFace: 'camera-facing', anchors: ['bottom', 'center'], supports: ['select', 'spin'] }
    }
  ],
  displays: [
    {
      id: 'display-01',
      type: 'orbital-carousel',
      itemIds: ['item-executive', 'item-legislative'],
      composition: { mode: 'auto', minGap: 0.25, preserveReadability: true },
      motion: { mode: 'orbit', speed: 0.12, focusBehavior: 'pause-and-enlarge' }
    }
  ],
  exhibition: {
    id: 'gallery-01',
    type: 'gallery',
    paradigm: 'holo-console',
    displayIds: ['display-01'],
    environment: { lighting: 'soft-museum', navigation: 'orbit' }
  }
};

const V01_EXAMPLE_ITEMS_JSON = [
  { id: 'word-001', title: 'Photosynthesis', subtitle: '光合作用', tags: ['science'], groupId: 'biology', status: 'learning', relations: ['word-002'], assets: [] },
  { id: 'word-002', title: 'Chlorophyll', subtitle: '叶绿素', tags: ['science'], groupId: 'biology', status: 'mastered', relations: ['word-001'], assets: [] },
  { id: 'word-003', title: 'Respiration', subtitle: '细胞呼吸', tags: ['science'], groupId: 'biology', status: 'reviewing', relations: ['word-001'], assets: [] }
];

class VisualStudioApp {
  constructor() {
    this.store = new V2PersistenceStore();
    this.availableLists = [
      createAcceptance30List(),
      createMvp100WordsList(),
      createBlueprintExampleList()
    ];
    this.viewEngine = '3d'; // '3d' | '2d'
    this.paletteOpen = false;
    this.paletteScope = 'all'; // 'single' | 'all'

    const savedActiveListId = this.store.loadActiveListId();
    const matchedBuiltin = savedActiveListId
      ? this.availableLists.find((l) => l.id === savedActiveListId)
      : null;
    this.activeList = matchedBuiltin || this.availableLists[0];
    this.pendingSavedListId = matchedBuiltin ? null : savedActiveListId;

    const saved = this.store.loadScene(this.activeList.id);
    const initialState = saved
      ? importV2Config(saved, this.availableLists).state
      : createDefaultSceneState(this.activeList, { showcaseMode: 'gallery-trio', paradigm: 'holo-console' });

    if (!HOST_PARADIGM_IDS.includes(initialState.exhibition?.paradigm)) {
      initialState.exhibition.paradigm = 'holo-console';
    }

    this.history = new StateHistoryManager(initialState);
    this.selectedItemId = this.activeList.items[0]?.id || null;
    this.selectedDisplayId = initialState.displays[0]?.id || null;

    this.stageWrapEl = document.getElementById('stage-wrap');
    this.paradigmDockEl = document.getElementById('paradigm-dock');
    this.stageBodyEl = document.getElementById('stage-body');
    this.viewportEl = document.getElementById('webgl-viewport');
    this.holoHostEl = document.getElementById('holo-console-host');
    this.sandPalaceHostEl = document.getElementById('sandtable-palace-host');
    this.spatial3dHostEl = document.getElementById('spatial3d-host');
    this.machineryMatrixHostEl = document.getElementById('machinery-matrix-host');
    this.shelfHostEl = document.getElementById('shelf-host');
    this.conveyorHostEl = document.getElementById('conveyor-host');
    this.paletteEl = document.getElementById('visual-palette');
    this.listPopoverEl = document.getElementById('list-popover');
    this.focusCardEl = document.getElementById('focus-card');
    this.telemetryEl = document.getElementById('telemetry-pill');

    const handleSelectFromParadigm = (item) => {
      if (item) {
        this.selectedItemId = item.id;
        this.paletteScope = 'single';
      }
      const pid = this.getActiveParadigmId();
      if (this.viewEngine === '3d') {
        if (pid === 'holo-console') this.holoEngine?.render(this.activeList, this.getState(), this.selectedItemId);
        if (['knowledge-galaxy', 'chrono-timeline', 'focus-arena'].includes(pid)) {
          this.spatial3dEngine?.render(this.activeList, this.getState(), this.selectedItemId);
        }
      }
      this.updateTopIslands();
      if (this.paletteOpen) this.renderVisualPalette();
    };

    // 1. Accessible 2D Grid/List Renderer
    this.fallback2d = new Accessible2DRenderer(this.stageBodyEl, {
      onSelectItem: handleSelectFromParadigm
    });

    // 2. Paradigm 01: Authentic Trello Kanban Board
    this.kanbanEngine = new KanbanBoardEngine(this.stageBodyEl, { onSelectItem: handleSelectFromParadigm });

    // 3. Paradigms 02–10: True 3D Spatial Operating Workbenches (sharing 2 WebGL contexts total!)
    try {
      this.holoEngine = new HoloConsoleEngine(this.holoHostEl, { onSelectItem: handleSelectFromParadigm });
      this.sandPalaceEngine = new SandtableAndPalace3DEngine(this.sandPalaceHostEl, { onSelectItem: handleSelectFromParadigm });
      this.spatial3dEngine = new Spatial3DParadigmsEngine(this.spatial3dHostEl, { onSelectItem: handleSelectFromParadigm });
      this.machineryMatrixEngine = new MachineryAndMatrix3DEngine(this.machineryMatrixHostEl, { onSelectItem: handleSelectFromParadigm });
      this.shelfEngine = new CurioShelf3DEngine(this.shelfHostEl, {
        onSelectItem: handleSelectFromParadigm,
        onMix3DShelfCarriers: () => this.mix3DShelfShowcase(),
        onOpenQuickGenerator: () => document.getElementById('btn-quick-gen')?.click()
      });
      this.conveyorEngine = new ConveyorBelt3DEngine(this.conveyorHostEl, {
        onSelectItem: handleSelectFromParadigm,
        onMix3DShelfCarriers: () => this.mix3DShelfShowcase()
      });

      this.space = new ExhibitionSpaceManager(this.viewportEl, {
        onSelectItem: (item, displayId) => {
          if (item) {
            this.selectedItemId = item.id;
            this.paletteScope = 'single';
          } else {
            this.selectedItemId = null;
          }
          if (displayId) this.selectedDisplayId = displayId;
          if (this.getActiveParadigmId() === 'curated-museum') {
            this.renderFocusCard(item);
          }
          this.updateTopIslands();
          if (this.paletteOpen) this.renderVisualPalette();
        },
        onSelectDisplay: (displayId) => {
          this.selectedDisplayId = displayId;
          this.renderFocusCard(null);
          if (this.paletteOpen) this.renderVisualPalette();
        },
        onMoveDisplay: (displayId, pos) => {
          this.mutateState('移动装置', (draft) => {
            const d = draft.displays.find((x) => x.id === displayId);
            if (d) {
              d.transform.x = pos.x;
              d.transform.z = pos.z;
            }
          });
        },
        onSwapOrMoveItem: ({ itemId, fromDisplayId, toDisplayId, targetItemId }) => {
          this.handleItemSlotTransfer(itemId, fromDisplayId, toDisplayId, targetItemId);
        }
      });
      this.space.setPaused(true);
    } catch {
      this.holoEngine = null;
      this.sandPalaceEngine = null;
      this.spatial3dEngine = null;
      this.machineryMatrixEngine = null;
      this.shelfEngine = null;
      this.conveyorEngine = null;
      this.space = null;
    }

    this.nativePodOpen = false;
    this.bindGlobalUI();
    this.bindNativeHostSubsystemBridge();
    this.syncEverything({ keepCamera: false });
    this.loadExternalBoards();

    window.MinestDisplayStudioV2 = this;
  }

  getActiveParadigmId() {
    const p = this.getState().exhibition?.paradigm;
    return HOST_PARADIGM_IDS.includes(p) ? p : 'holo-console';
  }

  setParadigm(paradigmId) {
    if (!HOST_PARADIGM_IDS.includes(paradigmId)) return;
    this.closeNativeHostPod();
    if (this.viewEngine === '2d') {
      this.viewEngine = '3d';
    }
    const spec = getHostParadigmSpec(paradigmId);
    this.mutateState(spec.name, (draft) => {
      draft.exhibition.paradigm = paradigmId;
    }, null, false);
  }

  toggleViewEngine() {
    this.viewEngine = this.viewEngine === '2d' ? '3d' : '2d';
    this.syncEverything({ keepCamera: true });
  }

  mix3DShelfShowcase() {
    const curatedPairs = [
      { type: 'crystal-sphere', material: 'clear-glass', textEffect: 'internal-etch' },
      { type: 'material-card', material: 'hetian-jade', textEffect: 'gold-inlay' },
      { type: 'stele', material: 'obsidian', textEffect: 'gold-inlay' },
      { type: 'capsule', material: 'amber-fossil', textEffect: 'internal-etch' },
      { type: 'wood-plaque', material: 'crimson-lacquer', textEffect: 'gold-inlay' },
      { type: 'ribbon', material: 'silk-ribbon', textEffect: 'gold-inlay' },
      { type: 'material-card', material: 'bamboo-slip', textEffect: 'engraved' },
      { type: 'crystal-sphere', material: 'liquid-mercury', textEffect: 'embossed' },
      { type: 'stele', material: 'porcelain', textEffect: 'printed' },
      { type: 'material-card', material: 'mother-of-pearl', textEffect: 'embossed' },
      { type: 'capsule', material: 'brass', textEffect: 'engraved' },
      { type: 'material-card', material: 'wax-seal', textEffect: 'embossed' }
    ];
    this._shelfMixSeed = ((this._shelfMixSeed || 0) + 1) % curatedPairs.length;
    this.mutateState('博古架 3D 器物混排', (draft) => {
      this.activeList.items.forEach((it, idx) => {
        const pick = curatedPairs[(idx + this._shelfMixSeed) % curatedPairs.length];
        draft.appearances[it.id] = normalizeAppearance(pick);
      });
    });
  }

  async loadExternalBoards() {
    try {
      if (window.MinestV2Bridge && typeof window.MinestV2Bridge.hello === 'function') {
        const payload = await window.MinestV2Bridge.hello();
        if (payload && Array.isArray(payload.boards) && payload.boards.length > 0) {
          this.store.hydrateFromBridgePayload(payload);
          const closeBtn = document.getElementById('btn-close-host');
          if (closeBtn) closeBtn.hidden = false;
          this.mergeExternalLists(projectBoardToLists(payload.boards));
          return;
        }
      }
    } catch {}

    try {
      const res = await fetch('../default_boards_extracted.json');
      if (res.ok) {
        const boards = await res.json();
        this.mergeExternalLists(projectBoardToLists(boards));
      }
    } catch {}
  }

  mergeExternalLists(newLists) {
    const existingIds = new Set(this.availableLists.map((l) => l.id));
    for (const lst of newLists) {
      if (!existingIds.has(lst.id)) {
        this.availableLists.push(lst);
        existingIds.add(lst.id);
      }
    }
    if (this.pendingSavedListId && !this.history.canUndo()) {
      const targetId = this.pendingSavedListId;
      this.pendingSavedListId = null;
      if (this.availableLists.some((l) => l.id === targetId)) {
        this.switchList(targetId);
        return;
      }
    }
    if (!this.listPopoverEl.hidden) this.renderListPopover();
  }

  getState() {
    return this.history.getState();
  }

  mutateState(label, mutator, coalesceKey = null, keepCamera = true) {
    const draft = cloneState(this.getState());
    mutator(draft);
    this.history.commit(draft, label, coalesceKey);
    this.store.saveScene(this.activeList.id, this.getState());
    this.syncEverything({ keepCamera });
  }

  switchList(listId, customState = null) {
    const nextList = this.availableLists.find((l) => l.id === listId);
    if (!nextList) return;
    const prevParadigm = this.getActiveParadigmId();
    this.activeList = nextList;
    this.selectedItemId = nextList.items[0]?.id || null;

    let nextState = customState;
    if (!nextState) {
      const persisted = this.store.loadScene(nextList.id);
      nextState = persisted
        ? importV2Config(persisted, this.availableLists).state
        : createDefaultSceneState(nextList, {
            showcaseMode: nextList.items.length >= 6 ? 'gallery-trio' : 'single-display',
            paradigm: prevParadigm
          });
    }

    this.history.replaceBaseline(nextState);
    this.selectedDisplayId = nextState.displays[0]?.id || null;
    this.store.saveScene(nextList.id, nextState);
    this.listPopoverEl.hidden = true;
    this.syncEverything({ keepCamera: false });
  }

  setShowcaseLayoutMode(mode) {
    const current = this.getState();
    const allItemIds = this.activeList.items.map((it) => it.id);
    this.mutateState(mode, (draft) => {
      if (mode === 'single-display') {
        const hostId = draft.exhibition?.hostSystem || 'holo-console';
        const berth = computeHostBerthPlacements(hostId, 1)[0];
        const primaryType = current.displays.find((d) => d.id === this.selectedDisplayId)?.type || 'orbital-carousel';
        draft.displays = [
          {
            id: 'display-01',
            title: defaultDisplayTitle(primaryType),
            type: primaryType,
            theme: 'museum-brass',
            itemIds: allItemIds,
            composition: { mode: 'auto', minGap: 0.24, columns: allItemIds.length > 40 ? 10 : 6, rings: allItemIds.length > 40 ? 4 : 3, preserveReadability: true, autoMount: true },
            motion: {
              mode: primaryType === 'orbital-carousel' ? 'orbit' : (primaryType === 'holo-wall' ? 'pulse-grid' : 'static'),
              speed: primaryType === 'orbital-carousel' ? 0.20 : 0.16,
              focusBehavior: 'pause-and-enlarge',
              compensateOrientation: true
            },
            transform: { x: berth.x, y: berth.y, z: berth.z, rotY: berth.rotY },
            slotOverrides: {}
          }
        ];
      } else {
        const fresh = createDefaultSceneState(this.activeList, {
          showcaseMode: 'gallery-trio',
          paradigm: 'curated-museum',
          hostSystem: draft.exhibition?.hostSystem || 'holo-console',
          appearances: draft.appearances
        });
        draft.displays = fresh.displays;
      }
      draft.exhibition.displayIds = draft.displays.map((d) => d.id);
      this.selectedDisplayId = draft.displays[0]?.id || null;
    }, null, false);
  }

  handleItemSlotTransfer(itemId, fromDisplayId, toDisplayId, targetItemId) {
    this.mutateState('换槽', (draft) => {
      const fromDisp = draft.displays.find((d) => d.id === fromDisplayId);
      const toDisp = draft.displays.find((d) => d.id === toDisplayId);
      if (!fromDisp || !toDisp) return;

      if (fromDisplayId === toDisplayId) {
        const arr = fromDisp.itemIds.slice();
        const i = arr.indexOf(itemId);
        const j = targetItemId ? arr.indexOf(targetItemId) : arr.length - 1;
        if (i >= 0 && j >= 0 && i !== j) {
          const tmp = arr[i];
          arr[i] = arr[j];
          arr[j] = tmp;
          fromDisp.itemIds = arr;
          fromDisp.composition.mode = 'manual';
        }
      } else {
        fromDisp.itemIds = fromDisp.itemIds.filter((id) => id !== itemId);
        const targetIdx = targetItemId ? toDisp.itemIds.indexOf(targetItemId) : -1;
        if (targetIdx >= 0) toDisp.itemIds.splice(targetIdx, 0, itemId);
        else toDisp.itemIds.push(itemId);
      }
    });
  }

  syncEverything({ keepCamera = true } = {}) {
    const state = this.getState();
    const paradigmId = this.getActiveParadigmId();
    const is2D = this.viewEngine === '2d';

    this.renderGraphicParadigmDock(paradigmId);
    this.updateTopIslands();

    this.fallback2d.setVisible(is2D);
    this.kanbanEngine.setVisible(!is2D && paradigmId === 'kanban-board');

    const isHolo = !is2D && paradigmId === 'holo-console' && Boolean(this.holoEngine);
    const isSandPalace = !is2D && ['infinite-canvas', 'cover-flow'].includes(paradigmId) && Boolean(this.sandPalaceEngine);
    const isS3D = !is2D && ['knowledge-galaxy', 'chrono-timeline', 'focus-arena'].includes(paradigmId) && Boolean(this.spatial3dEngine);
    const isMachineryMatrix = !is2D && ['mechanical-atelier', 'periodic-matrix'].includes(paradigmId) && Boolean(this.machineryMatrixEngine);
    const isShelf = !is2D && paradigmId === 'curio-shelf' && Boolean(this.shelfEngine);
    const isConveyor = !is2D && paradigmId === 'conveyor-belt' && Boolean(this.conveyorEngine);
    const isMuseum = !is2D && paradigmId === 'curated-museum' && Boolean(this.space);

    this.holoHostEl.hidden = !isHolo;
    this.sandPalaceHostEl.hidden = !isSandPalace;
    this.spatial3dHostEl.hidden = !isS3D;
    this.machineryMatrixHostEl.hidden = !isMachineryMatrix;
    if (this.shelfHostEl) this.shelfHostEl.hidden = !isShelf;
    if (this.conveyorHostEl) this.conveyorHostEl.hidden = !isConveyor;
    this.viewportEl.hidden = !isMuseum;
    document.getElementById('floating-3d-tools').hidden = !isMuseum || this.nativePodOpen;

    this.space?.setPaused(!isMuseum);
    if (!isHolo) this.holoEngine?.setActive(false);
    if (!isSandPalace) this.sandPalaceEngine?.setModeAndActivate(this.sandPalaceEngine.mode, false);
    if (!isS3D) this.spatial3dEngine?.setModeAndActivate(this.spatial3dEngine.mode, false);
    if (!isMachineryMatrix) this.machineryMatrixEngine?.setModeAndActivate(this.machineryMatrixEngine.mode, false);
    if (!isShelf) this.shelfEngine?.setActive(false);
    if (!isConveyor) this.conveyorEngine?.setActive(false);

    if (is2D) {
      this.fallback2d.render(this.activeList, state, this.selectedItemId);
      this.focusCardEl.hidden = true;
    } else if (paradigmId === 'kanban-board') {
      this.kanbanEngine.render(this.activeList, state, this.selectedItemId);
      this.focusCardEl.hidden = true;
    } else if (paradigmId === 'holo-console') {
      if (this.holoEngine) {
        this.holoEngine.setActive(true);
        this.holoEngine.render(this.activeList, state, this.selectedItemId);
      } else {
        this.fallback2d.setVisible(true);
        this.fallback2d.render(this.activeList, state, this.selectedItemId);
      }
      this.focusCardEl.hidden = true;
    } else if (['infinite-canvas', 'cover-flow'].includes(paradigmId)) {
      if (this.sandPalaceEngine) {
        this.sandPalaceEngine.setModeAndActivate(paradigmId, true);
        this.sandPalaceEngine.render(this.activeList, state, this.selectedItemId);
      } else {
        this.fallback2d.setVisible(true);
        this.fallback2d.render(this.activeList, state, this.selectedItemId);
      }
      this.focusCardEl.hidden = true;
    } else if (['knowledge-galaxy', 'chrono-timeline', 'focus-arena'].includes(paradigmId)) {
      if (this.spatial3dEngine) {
        this.spatial3dEngine.setModeAndActivate(paradigmId, true);
        this.spatial3dEngine.render(this.activeList, state, this.selectedItemId);
      } else {
        this.fallback2d.setVisible(true);
        this.fallback2d.render(this.activeList, state, this.selectedItemId);
      }
      this.focusCardEl.hidden = true;
    } else if (['mechanical-atelier', 'periodic-matrix'].includes(paradigmId)) {
      if (this.machineryMatrixEngine) {
        this.machineryMatrixEngine.setModeAndActivate(paradigmId, true);
        this.machineryMatrixEngine.render(this.activeList, state, this.selectedItemId);
      } else {
        this.fallback2d.setVisible(true);
        this.fallback2d.render(this.activeList, state, this.selectedItemId);
      }
      this.focusCardEl.hidden = true;
    } else if (paradigmId === 'curio-shelf') {
      if (this.shelfEngine) {
        this.shelfEngine.setActive(true);
        this.shelfEngine.render(this.activeList, state, this.selectedItemId);
      } else {
        this.fallback2d.setVisible(true);
        this.fallback2d.render(this.activeList, state, this.selectedItemId);
      }
      this.focusCardEl.hidden = true;
    } else if (paradigmId === 'conveyor-belt') {
      if (this.conveyorEngine) {
        this.conveyorEngine.setActive(true);
        this.conveyorEngine.render(this.activeList, state, this.selectedItemId);
      } else {
        this.fallback2d.setVisible(true);
        this.fallback2d.render(this.activeList, state, this.selectedItemId);
      }
      this.focusCardEl.hidden = true;
    } else if (paradigmId === 'curated-museum') {
      if (this.space) {
        this.space.syncScene(this.activeList, state, { keepCamera });
        const item = this.selectedItemId ? this.activeList.items.find((x) => x.id === this.selectedItemId) : null;
        this.renderFocusCard(item);
      }
      const isTrio = state.displays.length >= 2;
      document.getElementById('btn-museum-trio-quick')?.classList.toggle('is-active', isTrio);
      document.getElementById('btn-museum-single-quick')?.classList.toggle('is-active', !isTrio);
    }

    if (this.paletteOpen) this.renderVisualPalette();
    if (!this.listPopoverEl.hidden) this.renderListPopover();
  }

  /**
   * Bottom VisionOS-style Graphic Dock: custom SVG schematic icons + 2-char micro labels!
   */
  renderGraphicParadigmDock(activeParadigmId) {
    if (!this.paradigmDockEl) return;
    this.paradigmDockEl.innerHTML = HOST_PARADIGMS.map((p) => {
      const vis = PARADIGM_VISUALS[p.id] || { short: p.name.slice(0, 2), svg: '' };
      const active = this.viewEngine === '3d' && p.id === activeParadigmId;
      return `
        <button
          type="button"
          class="v2-gdock-tile ${active ? 'is-active' : ''}"
          data-dock-paradigm="${p.id}"
          title="${esc(p.no)} · ${esc(p.name)}"
          aria-label="${esc(p.name)}"
        >
          <span class="gdock-svg">${vis.svg}</span>
          <small>${esc(vis.short)}</small>
        </button>
      `;
    }).join('');
  }

  updateTopIslands() {
    const state = this.getState();
    const shortName = (this.activeList.shortTitle || this.activeList.title || 'List').slice(0, 12);
    const lblList = document.getElementById('lbl-active-list');
    const lblCount = document.getElementById('lbl-active-count');
    if (lblList) lblList.textContent = shortName;
    if (lblCount) lblCount.textContent = String(this.activeList.items.length);

    document.getElementById('btn-undo').disabled = !this.history.canUndo();
    document.getElementById('btn-redo').disabled = !this.history.canRedo();
    document.getElementById('btn-engine-toggle')?.classList.toggle('is-hi', this.viewEngine === '2d');
    document.getElementById('btn-toggle-palette')?.classList.toggle('is-open', this.paletteOpen);

    const sampleApp = this.getActiveSampleAppearance();
    const matSpec = resolveMaterialSpec(sampleApp.material);
    const orbEl = document.getElementById('active-mat-orb');
    if (orbEl) orbEl.setAttribute('style', computeMaterialOrbStyle(matSpec, true));

    const nav = state.exhibition?.environment?.navigation || 'orbit';
    document.getElementById('btn-nav-orbit')?.classList.toggle('is-active', nav === 'orbit');
    document.getElementById('btn-nav-walk')?.classList.toggle('is-active', nav === 'walk');
  }

  renderListPopover() {
    if (!this.listPopoverEl) return;
    this.listPopoverEl.innerHTML = `
      <div class="v2-pop-grid">
        ${this.availableLists.map((lst) => `
          <button type="button" class="v2-list-tile ${lst.id === this.activeList.id ? 'is-selected' : ''}" data-pick-list="${esc(lst.id)}">
            <b>${esc((lst.shortTitle || lst.title).slice(0, 16))}</b>
            <span>${lst.items.length}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  /**
   * Floating Graphic Craft Palette: 7 SVG Carrier Silhouettes × 16 3D Material Orbs × 6 Live `Aa` Tiles!
   */
  renderVisualPalette() {
    if (!this.paletteEl) return;
    const state = this.getState();
    const sampleApp = this.getActiveSampleAppearance();
    const selectedItem = this.selectedItemId
      ? this.activeList.items.find((x) => x.id === this.selectedItemId)
      : null;
    const paradigmId = this.getActiveParadigmId();

    const recs = recommendViewPresets(analyzeDatasetFeatures(this.activeList.items));

    let extraRow = '';
    if (paradigmId === 'kanban-board') {
      extraRow = `
        <div class="vp-context-row">
          <button type="button" class="vp-pill-btn" id="btn-vp-ec6">📋 原生 EC-6 看板</button>
        </div>
      `;
    } else if (paradigmId === 'holo-console') {
      extraRow = `
        <div class="vp-context-row">
          <button type="button" class="vp-pill-btn" id="btn-vp-holo">⚡ 原生 Holo-Lab 2.0</button>
        </div>
      `;
    } else if (paradigmId === 'curio-shelf') {
      extraRow = `
        <div class="vp-context-row">
          <button type="button" class="vp-pill-btn" id="btn-vp-shelf-mix">🎲 博古架 3D 器物混排</button>
        </div>
      `;
    } else if (paradigmId === 'curated-museum') {
      const curHost = state.exhibition?.hostSystem || 'holo-console';
      const curDisp = state.displays.find((d) => d.id === this.selectedDisplayId) || state.displays[0];
      extraRow = `
        <div class="vp-sec-bar"><span>展具与展馆</span></div>
        <div class="vp-disp-icons">
          ${DISPLAY_TYPES.map((dt) => {
            const g = dt === 'holo-wall' ? '🔮' : (dt === 'orbital-carousel' ? '🎠' : (dt === 'conveyor-belt' ? '⛓' : '📚'));
            return `<button type="button" class="vp-icon-chip ${curDisp?.type === dt ? 'is-on' : ''}" data-vp-disp="${dt}" title="${dt}">${g}</button>`;
          }).join('')}
          <span class="v2-divider"></span>
          ${EXHIBITION_HOST_SYSTEMS.slice(0, 6).map((h) => `
            <button type="button" class="vp-icon-chip ${curHost === h.id ? 'is-on' : ''}" data-vp-arch="${h.id}" title="${esc(h.name)}">${h.icon}</button>
          `).join('')}
        </div>
      `;
    }

    this.paletteEl.innerHTML = `
      <header class="vp-head">
        <div class="vp-scope-seg" title="切换作用范围：单件 / 全部">
          <button type="button" class="${this.paletteScope === 'single' ? 'is-on' : ''}" data-vp-scope="single" title="仅改当前选中项">
            ◉ ${esc((selectedItem?.text || '单件').slice(0, 9))}
          </button>
          <button type="button" class="${this.paletteScope === 'all' ? 'is-on' : ''}" data-vp-scope="all" title="批量应用至全部">
            ⊞ 全部
          </button>
        </div>
        <button type="button" class="v2-glass-icon" id="btn-vp-mix" title="随机三态混搭">🎲</button>
        <button type="button" class="v2-glass-icon" id="btn-vp-close" title="收起">✕</button>
      </header>

      <!-- AI Quick Preset Dots -->
      <div class="vp-presets-strip">
        ${recs.map((r) => {
          const m = resolveMaterialSpec(r.material);
          return `
            <button type="button" class="vp-preset-chip" data-vp-rec="${esc(r.id)}" title="${esc(r.name)}">
              <i style="${computeMaterialOrbStyle(m)}"></i>
              <span>${esc(r.name.slice(0, 4))}</span>
            </button>
          `;
        }).join('')}
      </div>

      <!-- 7 Carrier SVG Silhouettes -->
      <div class="vp-carriers-grid">
        ${UNIVERSAL_CARRIERS.map((c) => {
          const vis = CARRIER_VISUALS[c.id] || { short: c.id, svg: '' };
          return `
            <button
              type="button"
              class="vp-carrier-card ${sampleApp.type === c.id ? 'is-selected' : ''}"
              data-vp-carrier="${c.id}"
              title="${esc(c.label)}"
            >
              <div class="vp-carrier-svg">${vis.svg}</div>
              <small>${esc(vis.short)}</small>
            </button>
          `;
        }).join('')}
      </div>

      <!-- 26 Custom-Silhouetted Material Gems -->
      <div class="vp-orbs-grid">
        ${UNIVERSAL_MATERIALS.map((m) => `
          <button
            type="button"
            class="vp-mat-orb ${sampleApp.material === m.id ? 'is-selected' : ''}"
            data-vp-mat="${m.id}"
            title="${esc(m.label)}"
            aria-label="${esc(m.label)}"
          >
            <i style="${computeMaterialOrbStyle(m, true)}"></i>
          </button>
        `).join('')}
      </div>

      <!-- 6 Live Typographic Craft Tiles -->
      <div class="vp-crafts-grid">
        ${TEXT_CRAFT_VISUALS.map((fx) => `
          <button
            type="button"
            class="vp-craft-tile ${sampleApp.textEffect === fx.id ? 'is-selected' : ''}"
            data-vp-fx="${fx.id}"
            title="${esc(fx.short)}"
          >
            <b style="${fx.css}">Aa</b>
            <small>${esc(fx.short)}</small>
          </button>
        `).join('')}
      </div>

      <!-- Dynamic Motion Modes (incl. Conveyor Belt!) -->
      <div class="vp-sec-bar"><span>动态模式</span></div>
      <div class="vp-motions-row">
        ${MOTION_MODE_VISUALS.map((mv) => {
          const isConvActive = mv.id === 'conveyor' && (
            paradigmId === 'conveyor-belt' ||
            (paradigmId === 'curio-shelf' && this.shelfEngine?.conveyorMode) ||
            sampleApp.localMotion === 'conveyor'
          );
          const isSelected = isConvActive || (mv.id !== 'conveyor' && sampleApp.localMotion === mv.id);
          return `
            <button
              type="button"
              class="vp-motion-chip ${isSelected ? 'is-selected' : ''}"
              data-vp-motion="${mv.id}"
              title="动态模式：${esc(mv.short)}"
            >
              <span>${mv.icon}</span>
              <small>${esc(mv.short)}</small>
            </button>
          `;
        }).join('')}
      </div>

      ${extraRow}
    `;
  }

  getActiveSampleAppearance() {
    const state = this.getState();
    if (this.paletteScope === 'single' && this.selectedItemId && state.appearances[this.selectedItemId]) {
      return state.appearances[this.selectedItemId];
    }
    const firstId = this.activeList.items[0]?.id;
    return state.appearances[firstId] || defaultAppearanceForIndex(0);
  }

  applyGeneratorPatchToTargets(patch, actionLabel) {
    const targetIds = this.paletteScope === 'single' && this.selectedItemId
      ? [this.selectedItemId]
      : this.activeList.items.map((x) => x.id);

    this.mutateState(actionLabel, (draft) => {
      targetIds.forEach((id, idx) => {
        const cur = draft.appearances[id] || defaultAppearanceForIndex(idx);
        const merged = { ...cur, ...patch };
        if (patch.material && !patch.textEffect) merged.textEffect = null;
        draft.appearances[id] = normalizeAppearance(merged, idx);
      });
    });
  }

  bindNativeHostSubsystemBridge() {
    const iframe = document.getElementById('native-host-iframe');
    document.getElementById('btn-exit-native-host')?.addEventListener('click', () => this.closeNativeHostPod());

    window.addEventListener('message', (e) => {
      if (!this.nativePodOpen || !iframe || e.source !== iframe.contentWindow) return;
      const msg = e.data;
      if (!msg || typeof msg !== 'object') return;

      if (msg.holo === 1 && msg.op === 'ready') {
        const holoPayload = {
          lists: [{
            key: this.activeList.id,
            title: this.activeList.title,
            source: 'kanban',
            items: this.activeList.items.map((it) => ({
              id: it.id,
              title: it.title || it.text,
              text: it.subtitle || '',
              learned: Boolean(it.complete),
              tags: Array.isArray(it.tags) ? it.tags : (it.category ? [it.category] : [])
            }))
          }],
          charts: [],
          knowledge: this.activeList.items.slice(0, 40).map((it) => ({
            id: `k-${it.id}`,
            title: it.title || it.text,
            text: it.subtitle || '',
            tags: [],
            board: this.activeList.shortTitle || 'V2'
          })),
          works: []
        };
        iframe.contentWindow.postMessage({ holo: 1, op: 'content', data: holoPayload }, '*');
        iframe.contentWindow.postMessage({ holo: 1, op: 'boot' }, '*');
      }

      if (msg.type === 'minest-v2') {
        if (msg.op === 'hello') {
          const grouped = new Map();
          for (const it of this.activeList.items) {
            const g = it.category || it.groupId || 'Core';
            if (!grouped.has(g)) grouped.set(g, []);
            grouped.get(g).push({ id: it.id, title: it.title || it.text, desc: it.subtitle || '', complete: Boolean(it.complete), mastery: it.mastery || 3, labels: [] });
          }
          const synthBoard = {
            id: `v2-board-${this.activeList.id}`,
            title: this.activeList.title,
            columns: [...grouped.entries()].map(([gName, cards], idx) => ({ id: `col-${idx + 1}`, title: gName, cards }))
          };
          iframe.contentWindow.postMessage({ type: 'minest-v2', re: msg.id, data: { boards: [synthBoard], active: synthBoard.id, ls: {} } }, '*');
        } else if (msg.op === 'close') {
          this.closeNativeHostPod();
        }
      }
    });
  }

  openNativeHostPod(url) {
    const pod = document.getElementById('native-host-pod');
    const iframe = document.getElementById('native-host-iframe');
    this.nativePodOpen = true;
    pod.hidden = false;
    document.getElementById('floating-3d-tools').hidden = true;
    iframe.src = url;
  }

  closeNativeHostPod() {
    if (!this.nativePodOpen) return;
    const pod = document.getElementById('native-host-pod');
    const iframe = document.getElementById('native-host-iframe');
    this.nativePodOpen = false;
    iframe.src = 'about:blank';
    pod.hidden = true;
    this.syncEverything({ keepCamera: true });
  }

  bindGlobalUI() {
    // Bottom Graphic Paradigm Dock
    this.paradigmDockEl?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dock-paradigm]');
      if (btn) this.setParadigm(btn.getAttribute('data-dock-paradigm'));
    });

    // Top-Left Dataset Popover & Quick Generator
    document.getElementById('btn-list-popover')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.listPopoverEl.hidden = !this.listPopoverEl.hidden;
      if (!this.listPopoverEl.hidden) this.renderListPopover();
    });
    this.listPopoverEl?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-list]');
      if (btn) this.switchList(btn.getAttribute('data-pick-list'));
    });
    document.getElementById('btn-quick-gen')?.addEventListener('click', () => this.openItemGeneratorModal());

    // Top-Right Craft Palette Toggle
    document.getElementById('btn-toggle-palette')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.paletteOpen = !this.paletteOpen;
      this.paletteEl.hidden = !this.paletteOpen;
      this.updateTopIslands();
      if (this.paletteOpen) this.renderVisualPalette();
    });

    // Palette Delegate Clicks
    this.paletteEl?.addEventListener('click', (e) => {
      if (e.target.closest('#btn-vp-close')) {
        this.paletteOpen = false;
        this.paletteEl.hidden = true;
        this.updateTopIslands();
        return;
      }
      if (e.target.closest('#btn-vp-mix')) {
        this.mutateState('混搭材质', (draft) => {
          this.activeList.items.forEach((it, idx) => {
            draft.appearances[it.id] = defaultAppearanceForIndex(idx);
          });
        });
        return;
      }
      if (e.target.closest('#btn-vp-ec6')) {
        this.openNativeHostPod('../ec6-board-2/index.html');
        return;
      }
      if (e.target.closest('#btn-vp-holo')) {
        this.openNativeHostPod('../holo-lab-2/index.html?boot=1');
        return;
      }

      const scopeBtn = e.target.closest('[data-vp-scope]');
      if (scopeBtn) {
        this.paletteScope = scopeBtn.getAttribute('data-vp-scope');
        this.renderVisualPalette();
        return;
      }

      const recBtn = e.target.closest('[data-vp-rec]');
      if (recBtn) {
        const recs = recommendViewPresets(analyzeDatasetFeatures(this.activeList.items));
        const rec = recs.find((r) => r.id === recBtn.getAttribute('data-vp-rec'));
        if (rec) {
          const compat = evaluateCompatibility(rec);
          this.mutateState(rec.name, (draft) => {
            this.activeList.items.forEach((it, idx) => {
              draft.appearances[it.id] = normalizeAppearance({
                type: compat.resolved.carrier,
                material: compat.resolved.material,
                textEffect: compat.resolved.textEffect,
                localMotion: compat.resolved.motion
              }, idx);
            });
          });
        }
        return;
      }

      const cBtn = e.target.closest('[data-vp-carrier]');
      if (cBtn) {
        this.applyGeneratorPatchToTargets({ type: cBtn.getAttribute('data-vp-carrier') }, '载体');
        return;
      }
      const mBtn = e.target.closest('[data-vp-mat]');
      if (mBtn) {
        this.applyGeneratorPatchToTargets({ material: mBtn.getAttribute('data-vp-mat') }, '材质');
        return;
      }
      const fxBtn = e.target.closest('[data-vp-fx]');
      if (fxBtn) {
        this.applyGeneratorPatchToTargets({ textEffect: fxBtn.getAttribute('data-vp-fx') }, '工艺');
        return;
      }
      const motBtn = e.target.closest('[data-vp-motion]');
      if (motBtn) {
        const nextMot = motBtn.getAttribute('data-vp-motion') || 'none';
        this.applyGeneratorPatchToTargets({ localMotion: nextMot }, `动态模式: ${nextMot}`);
        if (nextMot === 'conveyor') {
          if (this.viewEngine === '2d') {
            this.fallback2d.setMode({ motion: 'conveyor' });
            this.syncEverything({ keepCamera: true });
          } else if (this.getActiveParadigmId() === 'curio-shelf' && this.shelfEngine) {
            this.shelfEngine.conveyorMode = true;
            this.shelfEngine.sceneKey = '';
            this.syncEverything({ keepCamera: true });
          } else if (this.getActiveParadigmId() === 'curated-museum') {
            this.mutateState('切换传送带展具', (draft) => {
              const d = draft.displays.find((x) => x.id === this.selectedDisplayId) || draft.displays[0];
              if (d) {
                d.type = 'conveyor-belt';
                d.title = defaultDisplayTitle('conveyor-belt');
                d.motion.mode = 'conveyor';
                d.motion.speed = 0.24;
              }
            });
          } else {
            this.setParadigm('conveyor-belt');
          }
        } else if (this.getActiveParadigmId() === 'curio-shelf' && this.shelfEngine?.conveyorMode) {
          this.shelfEngine.conveyorMode = false;
          this.shelfEngine.sceneKey = '';
          this.syncEverything({ keepCamera: true });
        }
        return;
      }
      const dispBtn = e.target.closest('[data-vp-disp]');
      if (dispBtn) {
        const nextType = dispBtn.getAttribute('data-vp-disp');
        this.mutateState('切换装置', (draft) => {
          const d = draft.displays.find((x) => x.id === this.selectedDisplayId) || draft.displays[0];
          if (!d) return;
          d.type = nextType;
          d.title = defaultDisplayTitle(nextType);
          d.motion.mode = nextType === 'orbital-carousel' ? 'orbit' : (nextType === 'conveyor-belt' ? 'conveyor' : (nextType === 'holo-wall' ? 'pulse-grid' : 'static'));
          d.motion.speed = nextType === 'orbital-carousel' || nextType === 'conveyor-belt' ? 0.22 : (nextType === 'holo-wall' ? 0.16 : 0);
        });
        return;
      }
      const archBtn = e.target.closest('[data-vp-arch]');
      if (archBtn) {
        const hostId = archBtn.getAttribute('data-vp-arch');
        const spec = getExhibitionHostSpec(hostId);
        this.mutateState(spec.name, (d) => dockDisplaysToHostSystem(d, hostId), null, false);
        return;
      }
      if (e.target.closest('#btn-vp-shelf-mix')) {
        this.mix3DShelfShowcase();
      }
    });

    // Close popover when clicking stage
    document.addEventListener('pointerdown', (e) => {
      if (!this.listPopoverEl.hidden && !this.listPopoverEl.contains(e.target) && !e.target.closest('#btn-list-popover')) {
        this.listPopoverEl.hidden = true;
      }
    });

    document.getElementById('btn-engine-toggle')?.addEventListener('click', () => this.toggleViewEngine());

    const doUndo = () => {
      const res = this.history.undo();
      if (res) {
        this.store.saveScene(this.activeList.id, res.state);
        this.syncEverything({ keepCamera: true });
      }
    };
    const doRedo = () => {
      const res = this.history.redo();
      if (res) {
        this.store.saveScene(this.activeList.id, res.state);
        this.syncEverything({ keepCamera: true });
      }
    };
    document.getElementById('btn-undo')?.addEventListener('click', doUndo);
    document.getElementById('btn-redo')?.addEventListener('click', doRedo);

    window.addEventListener('keydown', (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) doRedo();
        else doUndo();
      }
    });

    // Museum Floating Tools
    document.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.space?.setToolMode(btn.dataset.tool);
        document.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });
    document.getElementById('btn-nav-orbit')?.addEventListener('click', () => {
      this.mutateState('环绕', (d) => { d.exhibition.environment.navigation = 'orbit'; });
    });
    document.getElementById('btn-nav-walk')?.addEventListener('click', () => {
      this.mutateState('漫步', (d) => { d.exhibition.environment.navigation = 'walk'; });
    });
    document.getElementById('btn-fit-all')?.addEventListener('click', () => this.space?.fitGalleryOverview());
    document.getElementById('btn-museum-trio-quick')?.addEventListener('click', () => this.setShowcaseLayoutMode('gallery-trio'));
    document.getElementById('btn-museum-single-quick')?.addEventListener('click', () => this.setShowcaseLayoutMode('single-display'));

    document.getElementById('btn-close-host')?.addEventListener('click', () => {
      if (window.MinestV2Bridge) window.MinestV2Bridge.close();
    });

    // Export / Bundle Modal
    const modal = document.getElementById('json-modal');
    const textarea = document.getElementById('json-textarea');
    const getCurrentViewPresetJson = () => {
      const sample = this.getActiveSampleAppearance();
      return {
        id: `preset-${sample.type}-${sample.material}`,
        version: '0.1',
        carrier: sample.type,
        material: sample.material,
        textEffect: sample.textEffect,
        layout: this.getActiveParadigmId(),
        motion: sample.localMotion,
        interaction: ['tap', 'focus'],
        accessibility: { reduceMotionFallback: 'none' }
      };
    };

    document.getElementById('btn-json-io')?.addEventListener('click', () => {
      const bundle = buildOfflineBundle(this.activeList, getCurrentViewPresetJson(), exportV2Config(this.getState(), this.activeList, getItemAdapterSpec));
      textarea.value = JSON.stringify(bundle, null, 2);
      modal.showModal();
    });
    document.getElementById('btn-show-v2-json')?.addEventListener('click', () => {
      textarea.value = JSON.stringify(exportV2Config(this.getState(), this.activeList, getItemAdapterSpec), null, 2);
    });
    document.getElementById('btn-show-preset-json')?.addEventListener('click', () => {
      textarea.value = JSON.stringify(getCurrentViewPresetJson(), null, 2);
    });
    document.getElementById('btn-show-offline-bundle')?.addEventListener('click', () => {
      const bundle = buildOfflineBundle(this.activeList, getCurrentViewPresetJson(), exportV2Config(this.getState(), this.activeList, getItemAdapterSpec));
      textarea.value = JSON.stringify(bundle, null, 2);
    });
    document.getElementById('btn-load-blueprint-json')?.addEventListener('click', () => {
      textarea.value = JSON.stringify(BLUEPRINT_EXAMPLE_JSON, null, 2);
    });
    document.getElementById('btn-download-bundle')?.addEventListener('click', () => {
      const bundle = buildOfflineBundle(this.activeList, getCurrentViewPresetJson(), exportV2Config(this.getState(), this.activeList, getItemAdapterSpec));
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${this.activeList.id}-bundle.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
    document.getElementById('btn-json-close')?.addEventListener('click', () => modal.close());
    document.getElementById('btn-copy-json')?.addEventListener('click', () => navigator.clipboard?.writeText(textarea.value));
    document.getElementById('btn-apply-json')?.addEventListener('click', () => {
      try {
        const parsed = JSON.parse(textarea.value);
        if (parsed.manifest?.packageFormat === 'minest-visual-bundle' && parsed.v2Scene) {
          const imported = importV2Config({ ...parsed.v2Scene, items: parsed.items }, this.availableLists);
          if (!this.availableLists.some((l) => l.id === imported.list.id)) this.availableLists.push(imported.list);
          this.switchList(imported.list.id, imported.state);
        } else {
          const imported = importV2Config(parsed, this.availableLists);
          if (!this.availableLists.some((l) => l.id === imported.list.id)) this.availableLists.push(imported.list);
          this.switchList(imported.list.id, imported.state);
        }
        modal.close();
      } catch (err) {
        alert(err.message);
      }
    });

    this.bindItemGeneratorModal();
    void applyTemplateToNewList;
  }

  bindItemGeneratorModal() {
    const genModal = document.getElementById('item-gen-modal');
    const genArea = document.getElementById('item-gen-textarea');
    const genReport = document.getElementById('item-gen-validation');
    const titleInp = document.getElementById('inp-gen-list-title');

    const defaultLines = [
      'Photosynthesis | 光合作用 | science | learning',
      'Plate Tectonics | 板块构造 | earth | reviewing',
      'Due Process | 正当程序 | civics | mastered',
      'Orthographic Mapping | 正字法映射 | literacy | learning'
    ].join('\n');

    const runValidationPreview = () => {
      try {
        const res = parseUserRawInputToItems(genArea.value, 'generated');
        if (!res.valid) {
          genReport.innerHTML = `<span style="color:#f87171">✖ ${esc(res.errors[0] || 'Error')}</span>`;
          return null;
        }
        genReport.innerHTML = `<span style="color:#34d399">✓ ${res.items.length} items ready</span>`;
        return res;
      } catch (e) {
        genReport.innerHTML = `<span style="color:#f87171">✖ ${esc(e.message)}</span>`;
        return null;
      }
    };

    this.openItemGeneratorModal = () => {
      if (!genArea.value.trim()) genArea.value = defaultLines;
      runValidationPreview();
      genModal.showModal();
    };

    document.getElementById('btn-item-gen-close')?.addEventListener('click', () => genModal.close());
    document.getElementById('btn-gen-sample-v01')?.addEventListener('click', () => {
      genArea.value = JSON.stringify(V01_EXAMPLE_ITEMS_JSON, null, 2);
      titleInp.value = 'Biology v0.1';
      runValidationPreview();
    });
    genArea?.addEventListener('input', runValidationPreview);

    document.getElementById('btn-gen-commit')?.addEventListener('click', () => {
      const res = runValidationPreview();
      if (!res || !res.valid) return;
      const listId = `gen-list-${Date.now().toString(36)}`;
      const title = titleInp.value.trim() || 'Custom List';
      const newList = {
        id: listId,
        boardId: 'item-generator',
        columnId: listId,
        title,
        shortTitle: title.slice(0, 14),
        source: 'generator',
        items: res.items
      };
      this.availableLists.unshift(newList);

      const topRec = recommendViewPresets(analyzeDatasetFeatures(newList.items))[0];
      const baseState = createDefaultSceneState(newList, {
        showcaseMode: newList.items.length >= 6 ? 'gallery-trio' : 'single-display',
        paradigm: this.getActiveParadigmId()
      });
      newList.items.forEach((it, idx) => {
        baseState.appearances[it.id] = normalizeAppearance({
          type: topRec.carrier,
          material: topRec.material,
          textEffect: topRec.textEffect,
          localMotion: topRec.motion
        }, idx);
      });

      genModal.close();
      this.switchList(newList.id, baseState);
    });
  }

  renderFocusCard(item) {
    if (!item || this.getActiveParadigmId() !== 'curated-museum') {
      this.focusCardEl.hidden = true;
      return;
    }
    this.focusCardEl.hidden = false;
    this.focusCardEl.innerHTML = `
      <div class="v2-focus-head">
        <h3>${esc(item.title || item.text)}</h3>
        <div class="v2-focus-actions">
          <button type="button" class="v2-glass-icon" id="btn-focus-camera" title="特写">🔍</button>
          <button type="button" class="v2-glass-icon" id="btn-focus-resume" title="关闭">✕</button>
        </div>
      </div>
      ${item.subtitle ? `<p class="v2-focus-desc">${esc(item.subtitle)}</p>` : ''}
    `;
    document.getElementById('btn-focus-resume')?.addEventListener('click', () => {
      this.selectedItemId = null;
      this.space?.selectAndFocusItem(null);
      this.renderFocusCard(null);
    });
    document.getElementById('btn-focus-camera')?.addEventListener('click', () => {
      this.space?.selectAndFocusItem(item.id, true);
    });
  }
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

new VisualStudioApp();
