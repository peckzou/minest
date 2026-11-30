/**
 * Minest Universal Display System V2 — Command Undo/Redo Stack, Persistence & Three-Level Template Store
 *
 * Supports:
 *  - Coalesced live parameter editing (sliders/drags merge into one clean Undo step)
 *  - Independent templates for Level 1 (Item Carrier), Level 2 (Display Structure), and Level 3 (Exhibition Space)
 *  - Dual persistence: standalone `localStorage` + embedded `MinestV2Bridge.send('ls', ...)`
 */

import { applyTemplateToNewList, normalizeAppearance } from './schema.js';

export const STORAGE_KEYS = {
  SCENE_PREFIX: 'minest.v2.scene.',
  ACTIVE_LIST: 'minest.v2.activeListId',
  TEMPLATES: 'minest.v2.templates.v1'
};

export class StateHistoryManager {
  constructor(initialState, maxDepth = 60) {
    this.past = [];
    this.present = cloneState(initialState);
    this.future = [];
    this.maxDepth = maxDepth;
    this.lastCoalesceKey = null;
    this.lastCoalesceAt = 0;
  }

  getState() {
    return this.present;
  }

  /**
   * Commit a new state onto the undo stack.
   * Pass `coalesceKey` (e.g. `"display-speed:display-01"` or `"drag:display-01"`) while scrubbing sliders or dragging
   * so intermediate frames update live without flooding the undo stack!
   */
  commit(nextState, label = '修改参数', coalesceKey = null) {
    const next = cloneState(nextState);
    if (JSON.stringify(next) === JSON.stringify(this.present)) {
      return this.present;
    }

    const now = Date.now();
    const shouldCoalesce =
      coalesceKey &&
      this.lastCoalesceKey === coalesceKey &&
      now - this.lastCoalesceAt < 900 &&
      this.past.length > 0;

    if (!shouldCoalesce) {
      this.past.push({ state: cloneState(this.present), label });
      if (this.past.length > this.maxDepth) {
        this.past.shift();
      }
    }

    this.present = next;
    this.future = [];
    this.lastCoalesceKey = coalesceKey;
    this.lastCoalesceAt = now;
    return this.present;
  }

  replaceBaseline(nextState) {
    this.past = [];
    this.present = cloneState(nextState);
    this.future = [];
    this.lastCoalesceKey = null;
  }

  canUndo() {
    return this.past.length > 0;
  }

  canRedo() {
    return this.future.length > 0;
  }

  undo() {
    if (!this.canUndo()) return null;
    const prev = this.past.pop();
    this.future.push({ state: cloneState(this.present), label: prev.label });
    this.present = prev.state;
    this.lastCoalesceKey = null;
    return { state: this.present, label: prev.label };
  }

  redo() {
    if (!this.canRedo()) return null;
    const next = this.future.pop();
    this.past.push({ state: cloneState(this.present), label: next.label });
    this.present = next.state;
    this.lastCoalesceKey = null;
    return { state: this.present, label: next.label };
  }
}

export const BUILTIN_TEMPLATES = {
  item: [
    {
      id: 'tpl-item-oak-engraved',
      name: '馆藏白橡深雕牌',
      builtin: true,
      config: { type: 'wood-plaque', material: 'oak', textEffect: 'engraved', localMotion: 'none', scale: 1.0 }
    },
    {
      id: 'tpl-item-ebony-gold',
      name: '乌木描金铭牌',
      builtin: true,
      config: { type: 'wood-plaque', material: 'ebony', textEffect: 'gold-inlay', localMotion: 'subtle-tilt', scale: 1.02 }
    },
    {
      id: 'tpl-item-crystal-holo',
      name: '高透全息内雕球',
      builtin: true,
      config: { type: 'crystal-sphere', material: 'clear-glass', textEffect: 'internal-etch', localMotion: 'gentle-float', scale: 1.0 }
    },
    {
      id: 'tpl-item-rose-crystal',
      name: '粉晶金丝记忆球',
      builtin: true,
      config: { type: 'crystal-sphere', material: 'rose-quartz', textEffect: 'gold-filament', localMotion: 'gentle-float', scale: 1.0 }
    },
    {
      id: 'tpl-item-acrylic-neon',
      name: '磨砂霓虹全息卡',
      builtin: true,
      config: { type: 'material-card', material: 'frosted-acrylic', textEffect: 'neon-ink', localMotion: 'subtle-tilt', scale: 1.0 }
    },
    {
      id: 'tpl-item-porcelain-card',
      name: '青花白瓷压印卡',
      builtin: true,
      config: { type: 'material-card', material: 'porcelain', textEffect: 'embossed', localMotion: 'none', scale: 1.0 }
    }
  ],
  display: [
    {
      id: 'tpl-disp-holo-matrix',
      name: '弧形全息矩阵墙',
      builtin: true,
      config: {
        type: 'holo-wall',
        theme: 'cyber',
        composition: { mode: 'auto', minGap: 0.24, columns: 5, preserveReadability: true, autoMount: true },
        motion: { mode: 'pulse-grid', speed: 0.2, focusBehavior: 'pause-and-enlarge', compensateOrientation: true }
      }
    },
    {
      id: 'tpl-disp-oak-shelf',
      name: '博物院橡木多层架',
      builtin: true,
      config: {
        type: 'modular-shelf',
        theme: 'warm-oak',
        composition: { mode: 'auto', minGap: 0.22, columns: 5, preserveReadability: true, autoMount: true },
        motion: { mode: 'static', speed: 0, focusBehavior: 'pause-and-enlarge', compensateOrientation: false }
      }
    },
    {
      id: 'tpl-disp-dual-orbit',
      name: '双环行星引力轨道',
      builtin: true,
      config: {
        type: 'orbital-carousel',
        theme: 'museum-brass',
        composition: { mode: 'auto', minGap: 0.30, rings: 2, preserveReadability: true, autoMount: true },
        motion: { mode: 'orbit', speed: 0.22, focusBehavior: 'pause-and-enlarge', compensateOrientation: true }
      }
    }
  ],
  exhibition: [
    {
      id: 'tpl-exh-trio-museum',
      name: '三大装置联展馆（全息+轨道+展架）',
      builtin: true,
      mode: 'gallery-trio',
      lighting: 'soft-museum',
      floorStyle: 'museum-parquet'
    },
    {
      id: 'tpl-exh-cyber-orbit',
      name: '全息星环沉浸厅（全量单轨道）',
      builtin: true,
      mode: 'single-orbit',
      lighting: 'cyber-holo',
      floorStyle: 'dark-slate'
    },
    {
      id: 'tpl-exh-warm-archive',
      name: '古典藏书博物架厅（全量展架）',
      builtin: true,
      mode: 'single-shelf',
      lighting: 'warm-oak-study',
      floorStyle: 'museum-parquet'
    }
  ]
};

export class V2PersistenceStore {
  constructor(storage = null, bridge = null) {
    this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : createMemoryStorage());
    this.bridge = bridge || (typeof window !== 'undefined' ? window.MinestV2Bridge : null);
    this.remoteLs = {};
  }

  hydrateFromBridgePayload(helloPayload) {
    if (helloPayload && helloPayload.ls && typeof helloPayload.ls === 'object') {
      this.remoteLs = { ...helloPayload.ls };
    }
  }

  readRaw(key) {
    if (this.remoteLs && this.remoteLs[key] != null) {
      return this.remoteLs[key];
    }
    try {
      return this.storage.getItem(key);
    } catch {
      return null;
    }
  }

  writeRaw(key, value) {
    const str = typeof value === 'string' ? value : JSON.stringify(value);
    this.remoteLs[key] = str;
    try {
      this.storage.setItem(key, str);
    } catch {
      // Ignore quota errors in private mode; bridge sync still runs
    }
    try {
      if (this.bridge && typeof this.bridge.send === 'function' && this.bridge.live && this.bridge.live()) {
        this.bridge.send('ls', { key, value: str });
      }
    } catch {
      // Safe fallback when standalone
    }
  }

  saveScene(listId, sceneState) {
    this.writeRaw(STORAGE_KEYS.SCENE_PREFIX + listId, sceneState);
    this.writeRaw(STORAGE_KEYS.ACTIVE_LIST, String(listId));
  }

  loadScene(listId) {
    const raw = this.readRaw(STORAGE_KEYS.SCENE_PREFIX + listId);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  loadActiveListId() {
    return this.readRaw(STORAGE_KEYS.ACTIVE_LIST) || null;
  }

  loadTemplates() {
    const raw = this.readRaw(STORAGE_KEYS.TEMPLATES);
    let custom = { item: [], display: [], exhibition: [] };
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        custom = {
          item: Array.isArray(parsed.item) ? parsed.item : [],
          display: Array.isArray(parsed.display) ? parsed.display : [],
          exhibition: Array.isArray(parsed.exhibition) ? parsed.exhibition : []
        };
      } catch {
        // Keep empty custom templates
      }
    }
    return {
      item: [...BUILTIN_TEMPLATES.item, ...custom.item],
      display: [...BUILTIN_TEMPLATES.display, ...custom.display],
      exhibition: [...BUILTIN_TEMPLATES.exhibition, ...custom.exhibition]
    };
  }

  saveCustomTemplate(level, entry) {
    const raw = this.readRaw(STORAGE_KEYS.TEMPLATES);
    let custom = { item: [], display: [], exhibition: [] };
    if (raw) {
      try {
        custom = JSON.parse(raw) || custom;
      } catch {}
    }
    if (!Array.isArray(custom[level])) custom[level] = [];
    const idx = custom[level].findIndex((t) => t.id === entry.id);
    if (idx >= 0) custom[level][idx] = entry;
    else custom[level].push(entry);
    this.writeRaw(STORAGE_KEYS.TEMPLATES, custom);
    return this.loadTemplates();
  }

  applySavedExhibitionTemplate(templateEntry, targetList) {
    if (templateEntry.snapshot) {
      return applyTemplateToNewList(templateEntry.snapshot, targetList);
    }
    return null;
  }
}

export function applyItemTemplateToTargets(state, templateConfig, targetItemIds = []) {
  const next = cloneState(state);
  targetItemIds.forEach((id, idx) => {
    next.appearances[id] = normalizeAppearance(templateConfig, idx);
  });
  return next;
}

export function cloneState(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}
