/**
 * Minest Universal Display System V2 — Content Model & Decoupled Configuration Schema
 *
 * Principle:
 *  - Content stays strictly independent of visual appearance, display apparatus, and exhibition space.
 *  - Item IDs are stable across carrier swaps, display switches, gallery moves, and list re-applications.
 *  - Supports Minest Board/Column/Card projection (read-only, zero mutation), V2 blueprint JSON import/export,
 *    and the 30-item mixed-material acceptance dataset.
 */

import {
  computeHostBerthPlacements,
  EXHIBITION_HOST_IDS,
  getExhibitionHostSpec
} from './exhibition-hosts-spec.js';
import { HOST_PARADIGM_IDS } from './host-paradigms.js';
import {
  evaluateCompatibility,
  resolveCarrierId,
  resolveMaterialSpec,
  UNIVERSAL_CARRIERS,
  UNIVERSAL_MATERIALS,
  UNIVERSAL_TEXT_EFFECTS
} from './item-generator.js';

export const SCHEMA_VERSION = '2.0';

export const CARRIER_TYPES = UNIVERSAL_CARRIERS.map((c) => c.id);
export const MVP_TRIO_CARRIERS = ['wood-plaque', 'crystal-sphere', 'material-card'];
export const DISPLAY_TYPES = ['holo-wall', 'modular-shelf', 'orbital-carousel', 'conveyor-belt'];
export const LIGHTING_PRESETS = ['host-default', 'soft-museum', 'cyber-holo', 'warm-oak-study', 'daylight-atrium'];
export const NAVIGATION_MODES = ['orbit', 'walk'];

// Orthogonal Material & Text Effect accessors: every carrier can now use ANY of the 16 universal materials!
export const CARRIER_MATERIALS = Object.fromEntries(
  CARRIER_TYPES.map((ct) => [ct, UNIVERSAL_MATERIALS])
);

export const TEXT_EFFECTS = Object.fromEntries(
  CARRIER_TYPES.map((ct) => [ct, UNIVERSAL_TEXT_EFFECTS])
);

export const LOCAL_MOTIONS = [
  { id: 'none', label: '静止 Static' },
  { id: 'gentle-float', label: '微浮呼吸 Float' },
  { id: 'slow-spin', label: '缓慢自转 Slow Spin' },
  { id: 'subtle-tilt', label: '轻柔摇摆 Tilt Sway' },
  { id: 'conveyor', label: '回转传送带 Conveyor' },
  { id: 'flip', label: '翻转交互 Flip' },
  { id: 'fade', label: '柔和渐显 Fade' }
];

const CURATED_MIX_MATERIALS = {
  'wood-plaque': ['bamboo-slip', 'crimson-lacquer', 'oak', 'walnut', 'cherry', 'ebony', 'hammered-copper', 'terracotta-clay'],
  'crystal-sphere': ['clear-glass', 'amber-fossil', 'smoked-quartz', 'rose-quartz', 'emerald-ice', 'liquid-mercury', 'hetian-jade'],
  'material-card': ['wax-seal', 'hetian-jade', 'mother-of-pearl', 'saddle-leather', 'porcelain', 'obsidian-foil', 'brushed-brass', 'titanium-silver', 'frosted-acrylic', 'paper-ivory', 'paper-kraft']
};

export function defaultAppearanceForIndex(index = 0) {
  const type = MVP_TRIO_CARRIERS[index % MVP_TRIO_CARRIERS.length];
  const matPool = CURATED_MIX_MATERIALS[type];
  const matId = matPool[Math.floor(index / 3) % matPool.length];
  const matSpec = resolveMaterialSpec(matId);
  const compat = evaluateCompatibility({
    carrier: type,
    material: matSpec.id,
    textEffect: null,
    motion: type === 'crystal-sphere' ? 'gentle-float' : (type === 'material-card' ? 'subtle-tilt' : 'none')
  });
  return {
    type: compat.resolved.carrier,
    material: compat.resolved.material,
    textEffect: compat.resolved.textEffect,
    localMotion: compat.resolved.motion,
    scale: 1.0,
    compatibilityStatus: compat.status
  };
}

export function normalizeAppearance(raw = {}, fallbackIndex = 0) {
  const def = defaultAppearanceForIndex(fallbackIndex);
  const rawType = raw.type ? resolveCarrierId(raw.type) : def.type;
  const rawMat = raw.material ? resolveMaterialSpec(raw.material).id : def.material;
  const localMotion = LOCAL_MOTIONS.some((m) => m.id === raw.localMotion) ? raw.localMotion : def.localMotion;
  const compat = evaluateCompatibility({
    carrier: rawType,
    material: rawMat,
    textEffect: raw.textEffect || null,
    motion: localMotion
  });
  const scale = Number.isFinite(+raw.scale) ? Math.min(1.6, Math.max(0.55, +raw.scale)) : 1.0;
  return {
    type: compat.resolved.carrier,
    material: compat.resolved.material,
    textEffect: compat.resolved.textEffect,
    localMotion: compat.resolved.motion,
    scale,
    compatibilityStatus: compat.status,
    compatibilityNotes: compat.notes
  };
}

/**
 * Project a Minest Board + Column (or all columns) into stable, read-only ContentItems.
 * Never mutates or duplicates the underlying board/card objects.
 */
export function projectBoardToLists(boards = []) {
  const lists = [];
  for (const board of boards || []) {
    if (!board || board.archived || !Array.isArray(board.columns)) continue;
    const labelMap = new Map((board.labelDefinitions || []).map((l) => [l.id, l]));
    const allBoardItems = [];

    for (const col of board.columns) {
      if (!col || !Array.isArray(col.cards)) continue;
      const colItems = [];
      for (const card of col.cards) {
        if (!card || !card.id) continue;
        const labels = (card.labels || []).map((lid) => labelMap.get(lid)?.name || lid);
        const item = Object.freeze({
          id: String(card.id),
          ref: `${col.id}/${card.id}`,
          boardId: String(board.id),
          listId: String(col.id),
          listTitle: String(col.title || 'Untitled List'),
          text: String(card.title || 'Untitled').trim(),
          subtitle: String(card.desc || '').trim(),
          category: labels[0] || String(col.title || ''),
          mastery: Number.isFinite(+card.mastery) ? +card.mastery : (card.complete ? 5 : 3),
          complete: Boolean(card.complete),
          checklistCount: Array.isArray(card.checklistItems) ? card.checklistItems.length : 0,
          coverColor: (card.cover && card.cover.type === 'color' ? card.cover.value : card.color) || col.color || '#38bdf8'
        });
        colItems.push(item);
        allBoardItems.push(item);

        // Also expose stack sub-items when a board needs deeper item pools without mutating card.stack
        if (Array.isArray(card.stack)) {
          for (const sub of card.stack) {
            if (!sub || !sub.id) continue;
            allBoardItems.push(Object.freeze({
              id: String(sub.id),
              ref: `${col.id}/${sub.id}`,
              boardId: String(board.id),
              listId: String(col.id),
              listTitle: String(col.title || 'Untitled List'),
              text: String(sub.title || 'Untitled').trim(),
              subtitle: String(sub.desc || `Part of ${card.title}`).trim(),
              category: String(card.title || col.title || ''),
              mastery: Number.isFinite(+sub.mastery) ? +sub.mastery : (sub.complete ? 5 : 3),
              complete: Boolean(sub.complete),
              checklistCount: 0,
              coverColor: col.color || '#38bdf8'
            }));
          }
        }
      }
      if (colItems.length > 0) {
        lists.push({
          id: `${board.id}::${col.id}`,
          boardId: String(board.id),
          columnId: String(col.id),
          title: `${board.title} · ${col.title}`,
          shortTitle: String(col.title || 'List'),
          source: 'minest-board',
          items: colItems
        });
      }
    }

    if (allBoardItems.length > 0) {
      lists.unshift({
        id: `${board.id}::*`,
        boardId: String(board.id),
        columnId: '*',
        title: `${board.title}（整板 ${allBoardItems.length} 项）`,
        shortTitle: String(board.title || 'Board'),
        source: 'minest-board',
        items: allBoardItems
      });
    }
  }
  return lists;
}

/**
 * Official 30-Item Mixed Acceptance Dataset (Civics + Literacy + Science + Cognitive Models)
 * Specifically designed for the V2 README acceptance test:
 * "验收样本：30 个混合材质 Item，切换三个装置、移动到同一展厅；内容和 Item ID 不变，交互可用，保存后可复原。"
 */
const ACCEPTANCE_30_RAW = [
  ['item-01-executive', 'Executive', 'Enforces federal laws and directs national policy', 'Civics'],
  ['item-02-legislative', 'Legislative', 'Bicameral Congress drafting statutes and budgets', 'Civics'],
  ['item-03-judicial', 'Judicial', 'Constitutional interpretation and judicial review', 'Civics'],
  ['item-04-federalism', 'Federalism', 'Shared sovereignty between national and state levels', 'Civics'],
  ['item-05-checks', 'Checks & Balances', 'Mutual constitutional limits across three branches', 'Civics'],
  ['item-06-bill-rights', 'Bill of Rights', 'First ten amendments safeguarding civil liberties', 'Civics'],
  ['item-07-due-process', 'Due Process', 'Fair legal procedures guaranteed by 5th & 14th Amendments', 'Civics'],
  ['item-08-suffrage', 'Universal Suffrage', 'Expansion of voting rights across amendments', 'Civics'],
  ['item-09-phoneme', 'Phoneme', 'Smallest unit of spoken sound distinguishing meaning', 'Literacy'],
  ['item-10-morpheme', 'Morpheme', 'Smallest meaningful morphological unit in language', 'Literacy'],
  ['item-11-orthography', 'Orthographic Mapping', 'Bonding spellings, pronunciations, and meanings in memory', 'Literacy'],
  ['item-12-prosody', 'Reading Prosody', 'Expressive pitch, stress, and phrasing during fluent reading', 'Literacy'],
  ['item-13-scaffolding', 'ZPD Scaffolding', 'Vygotskian guided support gradually released to learner', 'Pedagogy'],
  ['item-14-metacognition', 'Metacognition', 'Monitoring and regulating ones own comprehension strategies', 'Pedagogy'],
  ['item-15-dual-coding', 'Dual Coding', 'Combining verbal propositions with spatial visual anchors', 'Cognition'],
  ['item-16-retrieval', 'Active Retrieval', 'Strengthening memory traces via effortful recall', 'Cognition'],
  ['item-17-spaced-rep', 'Spaced Practice', 'Expanding review intervals to halt forgetting curves', 'Cognition'],
  ['item-18-interleaving', 'Interleaving', 'Mixing related problem types to sharpen discrimination', 'Cognition'],
  ['item-19-photosynthesis', 'Photosynthesis', 'Chloroplast conversion of photons into chemical energy', 'Science'],
  ['item-20-water-cycle', 'Hydrologic Cycle', 'Evaporation, condensation, precipitation, and runoff', 'Science'],
  ['item-21-tectonics', 'Plate Tectonics', 'Lithospheric slab motion driving earthquakes and ridges', 'Science'],
  ['item-22-homeostasis', 'Homeostasis', 'Dynamic self-regulation maintaining internal equilibrium', 'Science'],
  ['item-23-entropy', 'Thermodynamic Entropy', 'Measure of microscopic disorder in isolated systems', 'Science'],
  ['item-24-place-value', 'Base-Ten Place Value', 'Positional numeral scaling by powers of ten', 'Mathematics'],
  ['item-25-proportionality', 'Proportional Reasoning', 'Multiplicative invariance across equivalent ratios', 'Mathematics'],
  ['item-26-congruence', 'Geometric Congruence', 'Isometric rigid transformations preserving distance and angle', 'Mathematics'],
  ['item-27-primary-source', 'Primary Source', 'Firsthand historical artifact or contemporary testimony', 'History'],
  ['item-28-opportunity-cost', 'Opportunity Cost', 'Value of the next best alternative foregone in a choice', 'Economics'],
  ['item-29-counterpoint', 'Musical Counterpoint', 'Interdependent polyphonic voices harmonizing in motion', 'Arts'],
  ['item-30-perspective', 'Linear Perspective', 'Orthogonal convergence toward a horizon vanishing point', 'Arts']
];

export function createAcceptance30List() {
  return {
    id: 'acceptance-mixed-30',
    boardId: 'v2-acceptance',
    columnId: 'mixed-30',
    title: 'V2 验收样本 · 30 混合材质关键词 (Civics & EC-6)',
    shortTitle: '30 项验收样本',
    source: 'v2-builtin',
    items: ACCEPTANCE_30_RAW.map(([id, text, subtitle, category], idx) => Object.freeze({
      id,
      ref: `mixed-30/${id}`,
      boardId: 'v2-acceptance',
      listId: 'mixed-30',
      listTitle: '30 项验收样本',
      text,
      subtitle,
      category,
      mastery: (idx % 5) + 1,
      complete: idx % 4 === 0,
      checklistCount: idx % 3,
      coverColor: ['#38bdf8', '#f59e0b', '#34d399', '#a78bfa', '#fb7185'][idx % 5]
    }))
  };
}

export function createBlueprintExampleList() {
  return {
    id: 'english-civics-01',
    boardId: 'v2-blueprint',
    columnId: 'english-civics-01',
    title: '蓝图示例 · English Civics (specs/example-config.json)',
    shortTitle: 'English Civics',
    source: 'v2-blueprint',
    items: [
      Object.freeze({
        id: 'item-executive',
        ref: 'english-civics-01/item-executive',
        boardId: 'v2-blueprint',
        listId: 'english-civics-01',
        listTitle: 'English Civics',
        text: 'Executive',
        subtitle: 'President, Cabinet & federal law enforcement',
        category: 'Civics',
        mastery: 5,
        complete: true,
        checklistCount: 2,
        coverColor: '#f59e0b'
      }),
      Object.freeze({
        id: 'item-legislative',
        ref: 'english-civics-01/item-legislative',
        boardId: 'v2-blueprint',
        listId: 'english-civics-01',
        listTitle: 'English Civics',
        text: 'Legislative',
        subtitle: 'Senate & House of Representatives enacting laws',
        category: 'Civics',
        mastery: 4,
        complete: false,
        checklistCount: 2,
        coverColor: '#38bdf8'
      }),
      Object.freeze({
        id: 'item-judicial',
        ref: 'english-civics-01/item-judicial',
        boardId: 'v2-blueprint',
        listId: 'english-civics-01',
        listTitle: 'English Civics',
        text: 'Judicial',
        subtitle: 'Supreme Court & constitutional review',
        category: 'Civics',
        mastery: 4,
        complete: false,
        checklistCount: 2,
        coverColor: '#a78bfa'
      })
    ]
  };
}

/**
 * Create a clean, complete V2 Scene State for a given Content List.
 * Notice how `appearances` is keyed by `item.id` (decoupled from `item` content),
 * `displays` reference `itemIds` without copying text, and `exhibition` places `displayIds` in space.
 */
export function createDefaultSceneState(list, options = {}) {
  const targetList = list || createAcceptance30List();
  const itemIds = targetList.items.map((it) => it.id);
  const appearances = {};
  targetList.items.forEach((it, idx) => {
    appearances[it.id] = normalizeAppearance(options.appearances?.[it.id], idx);
  });

  const hostId = EXHIBITION_HOST_IDS.includes(options.hostSystem) ? options.hostSystem : 'holo-console';
  const hostSpec = getExhibitionHostSpec(hostId);
  const mode = options.showcaseMode || 'gallery-trio'; // 'single-display' | 'gallery-trio'
  let displays;

  if (mode === 'gallery-trio' && itemIds.length >= 6) {
    const berths = computeHostBerthPlacements(hostId, 3);
    const third = Math.ceil(itemIds.length / 3);
    const sliceA = itemIds.slice(0, third);
    const sliceB = itemIds.slice(third, third * 2);
    const sliceC = itemIds.slice(third * 2);
    displays = [
      {
        id: 'display-holo-01',
        title: '全息屏幕墙 Holo Wall',
        type: 'holo-wall',
        theme: 'cyber',
        itemIds: sliceA,
        composition: { mode: 'auto', minGap: 0.24, columns: 5, preserveReadability: true, autoMount: true },
        motion: { mode: 'pulse-grid', speed: 0.18, focusBehavior: 'pause-and-enlarge', compensateOrientation: true },
        transform: { x: berths[0].x, y: berths[0].y, z: berths[0].z, rotY: berths[0].rotY },
        slotOverrides: {}
      },
      {
        id: 'display-orbit-01',
        title: '行星旋转轨道 Orbital Carousel',
        type: 'orbital-carousel',
        theme: 'museum-brass',
        itemIds: sliceB,
        composition: { mode: 'auto', minGap: 0.32, rings: 2, preserveReadability: true, autoMount: true },
        motion: { mode: 'orbit', speed: 0.22, focusBehavior: 'pause-and-enlarge', compensateOrientation: true },
        transform: { x: berths[1].x, y: berths[1].y, z: berths[1].z, rotY: berths[1].rotY },
        slotOverrides: {}
      },
      {
        id: 'display-shelf-01',
        title: '模块化陈列架 Modular Shelf',
        type: 'modular-shelf',
        theme: 'warm-oak',
        itemIds: sliceC,
        composition: { mode: 'auto', minGap: 0.22, columns: 5, preserveReadability: true, autoMount: true },
        motion: { mode: 'static', speed: 0, focusBehavior: 'pause-and-enlarge', compensateOrientation: false },
        transform: { x: berths[2].x, y: berths[2].y, z: berths[2].z, rotY: berths[2].rotY },
        slotOverrides: {}
      }
    ];
  } else {
    const berth = computeHostBerthPlacements(hostId, 1)[0];
    displays = [
      {
        id: 'display-01',
        title: '主陈列装置 Primary Display',
        type: options.displayType || 'orbital-carousel',
        theme: 'museum-brass',
        itemIds: itemIds.slice(),
        composition: { mode: 'auto', minGap: 0.28, columns: 6, rings: 2, preserveReadability: true, autoMount: true },
        motion: { mode: 'orbit', speed: 0.20, focusBehavior: 'pause-and-enlarge', compensateOrientation: true },
        transform: { x: berth.x, y: berth.y, z: berth.z, rotY: berth.rotY },
        slotOverrides: {}
      }
    ];
  }

  return {
    version: SCHEMA_VERSION,
    listId: targetList.id,
    appearances,
    displays,
    exhibition: {
      id: 'gallery-01',
      title: `${hostSpec.name} · ${hostSpec.en}`,
      type: 'gallery',
      paradigm: HOST_PARADIGM_IDS.includes(options.paradigm) ? options.paradigm : 'holo-console',
      hostSystem: hostId,
      displayIds: displays.map((d) => d.id),
      environment: {
        lighting: 'host-default',
        navigation: 'orbit',
        reducedMotion: false,
        showAdapters: true,
        floorStyle: 'museum-parquet'
      }
    }
  };
}

/**
 * Validate and normalize an imported V2 JSON config (including `specs/example-config.json` from the blueprint!)
 * against a target ContentList (or construct virtual ContentItems if the JSON brings inline `items[].text`).
 */
export function importV2Config(rawConfig, availableLists = []) {
  if (!rawConfig || typeof rawConfig !== 'object') {
    throw new Error('Invalid V2 config: expected JSON object');
  }

  let matchedList = availableLists.find((l) => l.id === rawConfig.listId) || null;
  if (!matchedList && Array.isArray(rawConfig.items) && rawConfig.items.length > 0) {
    matchedList = {
      id: String(rawConfig.listId || 'imported-list'),
      boardId: 'imported',
      columnId: String(rawConfig.listId || 'imported-list'),
      title: `导入清单 · ${rawConfig.listId || 'Custom'}`,
      shortTitle: String(rawConfig.listId || 'Custom'),
      source: 'imported-json',
      items: rawConfig.items.map((it, i) => Object.freeze({
        id: String(it.id || `item-${i + 1}`),
        ref: `${rawConfig.listId || 'imported'}/${it.id || `item-${i + 1}`}`,
        boardId: 'imported',
        listId: String(rawConfig.listId || 'imported-list'),
        listTitle: String(rawConfig.listId || 'Custom'),
        text: String(it.text || it.title || `Item ${i + 1}`),
        subtitle: String(it.subtitle || ''),
        category: String(it.category || 'Imported'),
        mastery: Number.isFinite(+it.mastery) ? +it.mastery : 4,
        complete: Boolean(it.complete),
        checklistCount: 0,
        coverColor: '#38bdf8'
      }))
    };
  }
  if (!matchedList) {
    matchedList = availableLists[0] || createAcceptance30List();
  }

  const appearances = {};
  matchedList.items.forEach((it, idx) => {
    const fromMap = rawConfig.appearances?.[it.id];
    const fromArray = Array.isArray(rawConfig.items)
      ? rawConfig.items.find((x) => x.id === it.id)?.carrier
      : null;
    appearances[it.id] = normalizeAppearance(fromMap || fromArray || {}, idx);
  });

  const validItemIds = new Set(matchedList.items.map((it) => it.id));
  const rawDisplays = Array.isArray(rawConfig.displays) && rawConfig.displays.length
    ? rawConfig.displays
    : createDefaultSceneState(matchedList, { showcaseMode: 'single-display' }).displays;

  const displays = rawDisplays.map((d, idx) => {
    const type = DISPLAY_TYPES.includes(d.type) ? d.type : 'orbital-carousel';
    const filteredIds = (Array.isArray(d.itemIds) ? d.itemIds : []).filter((id) => validItemIds.has(id));
    const defaultX = (idx - (rawDisplays.length - 1) / 2) * 5.2;
    return {
      id: String(d.id || `display-0${idx + 1}`),
      title: String(d.title || defaultDisplayTitle(type)),
      type,
      theme: String(d.theme || 'museum-brass'),
      itemIds: filteredIds.length ? filteredIds : matchedList.items.map((it) => it.id),
      composition: {
        mode: d.composition?.mode === 'manual' ? 'manual' : 'auto',
        minGap: Number.isFinite(+d.composition?.minGap) ? Math.max(0.08, +d.composition.minGap) : 0.25,
        columns: Number.isFinite(+d.composition?.columns) ? Math.max(1, Math.round(+d.composition.columns)) : 5,
        rings: Number.isFinite(+d.composition?.rings) ? Math.max(1, Math.min(4, Math.round(+d.composition.rings))) : 2,
        preserveReadability: d.composition?.preserveReadability !== false,
        autoMount: d.composition?.autoMount !== false
      },
      motion: {
        mode: String(d.motion?.mode || (type === 'orbital-carousel' ? 'orbit' : (type === 'conveyor-belt' ? 'conveyor' : (type === 'holo-wall' ? 'pulse-grid' : 'static')))),
        speed: Number.isFinite(+d.motion?.speed) ? Math.max(0, Math.min(1.2, +d.motion.speed)) : (type === 'orbital-carousel' || type === 'conveyor-belt' ? 0.22 : 0),
        focusBehavior: String(d.motion?.focusBehavior || 'pause-and-enlarge'),
        compensateOrientation: d.motion?.compensateOrientation !== false
      },
      transform: {
        x: Number.isFinite(+d.transform?.x) ? +d.transform.x : defaultX,
        y: Number.isFinite(+d.transform?.y) ? +d.transform.y : 0,
        z: Number.isFinite(+d.transform?.z) ? +d.transform.z : 0,
        rotY: Number.isFinite(+d.transform?.rotY) ? +d.transform.rotY : 0
      },
      slotOverrides: d.slotOverrides && typeof d.slotOverrides === 'object' ? { ...d.slotOverrides } : {}
    };
  });

  const env = rawConfig.exhibition?.environment || {};
  const rawHost = rawConfig.exhibition?.hostSystem;
  const hostSystem = EXHIBITION_HOST_IDS.includes(rawHost) ? rawHost : 'holo-console';
  const rawParadigm = rawConfig.exhibition?.paradigm;
  const paradigm = HOST_PARADIGM_IDS.includes(rawParadigm) ? rawParadigm : 'holo-console';
  const hostSpec = getExhibitionHostSpec(hostSystem);
  const lighting = LIGHTING_PRESETS.includes(env.lighting) ? env.lighting : 'host-default';
  const navigation = NAVIGATION_MODES.includes(env.navigation) ? env.navigation : 'orbit';

  return {
    list: matchedList,
    state: {
      version: SCHEMA_VERSION,
      listId: matchedList.id,
      appearances,
      displays,
      exhibition: {
        id: String(rawConfig.exhibition?.id || 'gallery-01'),
        title: String(rawConfig.exhibition?.title || `${hostSpec.name} · ${hostSpec.en}`),
        type: 'gallery',
        paradigm,
        hostSystem,
        displayIds: displays.map((d) => d.id),
        environment: {
          lighting,
          navigation,
          reducedMotion: Boolean(env.reducedMotion),
          showAdapters: env.showAdapters !== false,
          floorStyle: String(env.floorStyle || 'museum-parquet')
        }
      }
    }
  };
}

/**
 * Dock all Display Structures in `stateDraft` onto the structural berths of a Layer-3 Exhibition Host System.
 */
export function dockDisplaysToHostSystem(stateDraft, hostId) {
  const validHostId = EXHIBITION_HOST_IDS.includes(hostId) ? hostId : 'holo-console';
  const spec = getExhibitionHostSpec(validHostId);
  const berths = computeHostBerthPlacements(validHostId, stateDraft.displays.length);
  stateDraft.exhibition.hostSystem = validHostId;
  stateDraft.exhibition.title = `${spec.name} · ${spec.en}`;
  stateDraft.exhibition.environment.lighting = 'host-default';
  stateDraft.displays.forEach((disp, idx) => {
    const b = berths[idx] || berths[0];
    disp.transform = {
      x: b.x,
      y: b.y,
      z: b.z,
      rotY: b.rotY
    };
  });
  return stateDraft;
}

export function exportV2Config(state, list, adapterLookup) {
  const items = (list?.items || []).map((it) => {
    const carrier = state.appearances[it.id] || defaultAppearanceForIndex(0);
    const adapter = adapterLookup ? adapterLookup(carrier) : undefined;
    return {
      id: it.id,
      text: it.text,
      subtitle: it.subtitle,
      carrier: { ...carrier },
      ...(adapter ? { adapter } : {})
    };
  });

  return {
    version: SCHEMA_VERSION,
    listId: state.listId,
    appearances: JSON.parse(JSON.stringify(state.appearances)),
    items,
    displays: JSON.parse(JSON.stringify(state.displays)),
    exhibition: JSON.parse(JSON.stringify(state.exhibition))
  };
}

export function defaultDisplayTitle(type) {
  switch (type) {
    case 'holo-wall': return '全息屏幕墙 Holo Wall';
    case 'modular-shelf': return '模块化陈列架 Modular Shelf';
    case 'orbital-carousel': return '行星旋转轨道 Orbital Carousel';
    case 'conveyor-belt': return '回转传送带 Conveyor Belt';
    default: return '陈列装置 Display';
  }
}

/**
 * Apply an existing Scene/Template onto a brand-new ContentList WITHOUT altering the new list's items or IDs!
 * Preserves carrier distribution pattern, display structures, composition, motion, and gallery arrangement.
 */
export function applyTemplateToNewList(templateState, newList) {
  const oldAppearanceValues = Object.values(templateState.appearances || {});
  const nextAppearances = {};
  newList.items.forEach((it, idx) => {
    const pattern = oldAppearanceValues.length
      ? oldAppearanceValues[idx % oldAppearanceValues.length]
      : defaultAppearanceForIndex(idx);
    nextAppearances[it.id] = normalizeAppearance(pattern, idx);
  });

  const nDisplays = Math.max(1, (templateState.displays || []).length);
  const newItemIds = newList.items.map((it) => it.id);
  const chunkSize = Math.ceil(Math.max(1, newItemIds.length) / nDisplays);

  const nextDisplays = (templateState.displays || []).map((disp, idx) => {
    const assigned = nDisplays === 1
      ? newItemIds.slice()
      : newItemIds.slice(idx * chunkSize, (idx + 1) * chunkSize);
    return {
      ...JSON.parse(JSON.stringify(disp)),
      itemIds: assigned,
      slotOverrides: {}
    };
  });

  return {
    version: SCHEMA_VERSION,
    listId: newList.id,
    appearances: nextAppearances,
    displays: nextDisplays,
    exhibition: JSON.parse(JSON.stringify(templateState.exhibition))
  };
}
