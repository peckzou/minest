/**
 * Minest Universal Display System V2 — 10 Distinct Underlying Host Paradigms (`core/host-paradigms.js`)
 *
 * Architectural Distinction:
 *  A Host Paradigm is NOT a background theme or room skin!
 *  Each of the 10 Host Paradigms is an independent spatial/interactive operating engine with its own:
 *   - Spatial coordinate & layout model (Kanban columns, Holo hemisphere/constellation, Infinite 2D XY canvas,
 *     Cover Flow perspective rail, 3D Force Graph, Z-depth Timeline corridor, Mechanical Rolodex/Split-Flap,
 *     Multi-fixture 3D Museum, Faceted Periodic Matrix, and 360° Spotlight Recall Arena)
 *   - Dedicated user gestures & HUD controls
 *   - Persisted per-paradigm state (`paradigmState[id]`) stored cleanly without mutating `ContentItem` IDs or text!
 */

import { resolveMaterialSpec, UNIVERSAL_CARRIERS } from './item-generator.js?v=10p10';
import { getSilhouetteCssClipPath } from './material-silhouettes.js?v=10p10';

export const HOST_PARADIGMS = [
  {
    id: 'kanban-board',
    no: '01',
    icon: '📋',
    name: 'Trello 看板系统',
    en: 'Kanban Board',
    engineType: 'dom-interactive',
    badge: '基准 · 多列流转',
    summary: 'Trello 横向多列分组拖拽工作流，每张卡片直接呈现 26 种异形材质剪影。',
    controlsHint: '拖拽卡片跨列 · ‹/› 移列 · ＋新建列'
  },
  {
    id: 'holo-console',
    no: '02',
    icon: '🌐',
    name: '全息操作台',
    en: 'Spatial Home Holo Console',
    engineType: 'webgl-holo',
    badge: '基准 · 四模全息',
    summary: 'Spatial Home 全息投射台：穹顶面板 · 构词拆解 · 知识星图 · 单词光环，支持直连原生 Holo-Lab 2.0。',
    controlsHint: '切换 4 种全息子模式 · ⚡ 原生全息台'
  },
  {
    id: 'infinite-canvas',
    no: '03',
    icon: '🗺️',
    name: '3D 战略推演沙盘桌',
    en: '3D Tactical Sandtable',
    engineType: 'webgl-sandtable',
    badge: '三维推演 · 光桥连线',
    summary: '三维发光指挥沙盘桌：直接在 3D 台面拖拽滑动立体棋子、架设三维抛物线光纤桥、一键抬升生疏难点高台。',
    controlsHint: '拖移沙盘立体棋子 · 🔗 架设三维光桥 · ⛰ 难点高台抬升'
  },
  {
    id: 'cover-flow',
    no: '04',
    icon: '🏛️',
    name: '3D 记忆宫殿建筑馆',
    en: '3D Memory Palace Loci',
    engineType: 'webgl-palace',
    badge: '位置记忆 · 空间默写',
    summary: '古罗马位置记忆法（Method of Loci）三维五殿建筑群：圆厅 · 柱廊 · 喷泉水庭 · 碑林 · 圣坛，内置空间遮罩默写巡检。',
    controlsHint: '①–⑤ 殿室穿梭 · 🧠 开启位置默写点击图腾揭晓'
  },
  {
    id: 'knowledge-galaxy',
    no: '05',
    icon: '🪐',
    name: '3D 浑天引力星系仪',
    en: '3D Celestial Orrery',
    engineType: 'webgl-custom',
    badge: '引力轨道 · 核心跃迁',
    summary: '三维黄铜浑天仪星系：学科恒星核与掌握度引力轨道分层（生疏词居外彗星带、精通词跃迁黄金内轨）。',
    controlsHint: '☀ 恒星系 / 🎯 引力轨 · ★跃迁内层核心轨道'
  },
  {
    id: 'chrono-timeline',
    no: '06',
    icon: '🧬',
    name: '3D 艾宾浩斯螺旋塔',
    en: '3D Ebbinghaus Spiral Tower',
    engineType: 'webgl-custom',
    badge: '五层周期 · 螺旋晋升',
    summary: '围绕时间光柱盘旋上升的五层艾宾浩斯记忆高塔（D0 初识 → +1d → +3d → +7d → +30d 殿堂），支持螺旋电梯升降与晋升。',
    controlsHint: '滚轮/滑尺螺旋升降 · ⬆ 沿记忆塔晋升一层'
  },
  {
    id: 'mechanical-atelier',
    no: '07',
    icon: '⚙️',
    name: '3D 齿轮莱特纳分拣机',
    en: '3D Drum & Leitner Sorter',
    engineType: 'webgl-machinery',
    badge: '三维转鼓 · 弹射分拣',
    summary: '三维黄铜啮合齿轮转鼓 + 实体生疏/巩固/精通三格莱特纳分拣槽：按键或点槽即将展品抛物线弹射入箱并支持单箱特训。',
    controlsHint: '滚轮拨动转鼓 · 点 🔴/🔵/🟢 3D 分拣槽弹射归箱 · 点顶栏箱号单练'
  },
  {
    id: 'curated-museum',
    no: '08',
    icon: '🖼️',
    name: '3D 多装置策展博物院',
    en: 'Multi-Fixture 3D Museum',
    engineType: 'webgl-museum',
    badge: '空间布展 · WASD漫步',
    summary: '三维多装置空间策展馆：全息屏墙 + 行星旋转轨道 + 模块化展架同馆联展，支持地面防碰撞移位与第一人称漫步。',
    controlsHint: '👆聚焦 / ✋换槽 / ✥移装置 / 🚶WASD漫步'
  },
  {
    id: 'periodic-matrix',
    no: '09',
    icon: '📊',
    name: '3D 动态升降矩阵城',
    en: '3D Kinetic Pin-Matrix City',
    engineType: 'webgl-matrix',
    badge: 'inFORM · 洼地雷达',
    summary: 'inFORM 式三维可升降棱柱高程矩阵城：柱体物理高度随「难点高耸 / 掌握海拔 / 词长复杂度」实时伸缩，一键锁定薄弱洼地。',
    controlsHint: '切换 3 种三维高程指标 · 🎯 寻洼锁定短板 · ★⬆ 实时拔高柱体'
  },
  {
    id: 'focus-arena',
    no: '10',
    icon: '🎯',
    name: '3D 靶台闯关与双生室',
    en: '3D Gauntlet & Dual-Compare Lab',
    engineType: 'webgl-custom',
    badge: '三台闯关 · A/B对照',
    summary: '三维实战实验室：支持「三选一立体升降靶台闯关（答错下沉、答对金光升起）」、「左右双转台 A/B 概念对照」与「360°特写」。',
    controlsHint: '🎯 点击3D靶台闯关 · ⚖ 双转台对照 · 👁 模糊回忆'
  },
  {
    id: 'curio-shelf',
    no: '11',
    icon: '🗄️',
    name: '3D 博古陈列架',
    en: '3D Curio & Treasure Shelf',
    engineType: 'webgl-shelf',
    badge: '多宝珍格 · 层架传送',
    summary: '三维实体博古多宝阁 / 悬浮玻璃架 / 标本柜：按器物形态定制黄铜三足托环、挂杆与微倾展托，支持拖放换格、层板传送带与空中 360° 把玩。',
    controlsHint: '拖拽 3D 器物换格 · ⛓ 层板传送带 · 🔍 取下把玩 · 🎲 器物混排'
  },
  {
    id: 'conveyor-belt',
    no: '12',
    icon: '⛓️',
    name: '3D 回转传送带流水线',
    en: '3D Conveyor Belt Loop',
    engineType: 'webgl-conveyor',
    badge: '环形回转 · 龙门过检',
    summary: '三维机械履带回转传送系统：支持环形回转、蛇形三阶、斜坡流水三种物理轨道，配备前窗光学检视龙门架、悬停减速与点击磁浮驻留。',
    controlsHint: '🔁环形 / 🐍蛇形 / 📐斜坡 · 滚轮拨带 · 点击器物磁浮驻留 · ⇄正反转'
  }
];

export const HOST_PARADIGM_IDS = HOST_PARADIGMS.map((p) => p.id);

export function getHostParadigmSpec(id) {
  return HOST_PARADIGMS.find((p) => p.id === id) || HOST_PARADIGMS[0];
}

/**
 * Shared CSS variables & badge metadata for rendering any V2 Item's Carrier × Material skin in 2D/CSS-3D paradigms
 * (`kanban-board`, `infinite-canvas`, `cover-flow`, `mechanical-atelier`, `periodic-matrix`).
 */
export function computeItemVisualSkinVars(appearance = {}) {
  const mat = resolveMaterialSpec(appearance.material);
  const carrier = UNIVERSAL_CARRIERS.find((c) => c.id === appearance.type) || UNIVERSAL_CARRIERS[2];
  const isGlassOrHolo = mat.family === 'glass' || mat.family === 'holo';

  let bg;
  if (mat.family === 'wood') {
    bg = `repeating-linear-gradient(12deg, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 2px, transparent 2px, transparent 9px), linear-gradient(145deg, ${mat.base}, ${mat.secondary || mat.base})`;
  } else if (mat.family === 'metal') {
    bg = `linear-gradient(125deg, ${mat.secondary || mat.base} 0%, ${mat.base} 32%, ${mat.rim} 50%, ${mat.base} 68%, ${mat.secondary || mat.base} 100%)`;
  } else if (mat.family === 'glass') {
    bg = `linear-gradient(135deg, rgba(255,255,255,0.24) 0%, rgba(18,40,76,0.52) 48%, rgba(12,24,48,0.74) 100%)`;
  } else if (mat.family === 'holo') {
    bg = `linear-gradient(135deg, rgba(14,165,233,0.28) 0%, rgba(15,23,42,0.84) 55%, rgba(139,92,246,0.26) 100%)`;
  } else if (mat.id === 'porcelain') {
    bg = `radial-gradient(circle at 30% 25%, #ffffff 0%, #f1f5f9 68%, #dbeafe 100%)`;
  } else if (mat.family === 'stone') {
    bg = `radial-gradient(rgba(255,255,255,0.07) 1px, transparent 0) 0 0 / 8px 8px, linear-gradient(145deg, ${mat.base}, ${mat.secondary || mat.base})`;
  } else if (appearance.type === 'ribbon') {
    bg = `linear-gradient(105deg, ${mat.secondary || mat.base} 0%, ${mat.base} 28%, #ffffff33 48%, ${mat.base} 72%, ${mat.secondary || mat.base} 100%)`;
  } else {
    bg = `linear-gradient(145deg, ${mat.base}, ${mat.secondary || mat.base})`;
  }

  const fg = isGlassOrHolo || appearance.type === 'frameless' ? '#f8fafc' : mat.text;
  const sub = isGlassOrHolo || appearance.type === 'frameless' ? '#cbd5e1' : (mat.sub || mat.text);
  const clipPath = appearance.type === 'ribbon' || appearance.type === 'capsule' || appearance.type === 'frameless'
    ? 'none'
    : getSilhouetteCssClipPath(mat.silhouette || 'live-edge');

  return {
    mat,
    carrier,
    isGlassOrHolo,
    silhouette: mat.silhouette || 'live-edge',
    clipPath,
    cssText: [
      `--sk-bg:${bg}`,
      `--sk-solid:${mat.base}`,
      `--sk-rim:${mat.rim}`,
      `--sk-fg:${fg}`,
      `--sk-sub:${sub}`,
      `--sk-acc:${mat.accent || '#38bdf8'}`,
      `--sk-gold:${mat.gold || '#f5c451'}`,
      `--sk-clip:${clipPath}`
    ].join(';')
  };
}

/**
 * Derive a 1–2 letter "Elemental Symbol" (like Periodic Table `Ph`, `Ex`, `Or`, `生`) from an item's title.
 */
export function deriveElementSymbol(title = '') {
  const clean = String(title || '').trim();
  if (!clean) return 'It';
  if (/[\u4e00-\u9fa5]/.test(clean[0])) {
    return clean.slice(0, 1);
  }
  const words = clean.replace(/[^a-zA-Z\s]/g, '').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).slice(0, 2).replace(/^./, (c) => c.toUpperCase());
  }
  const w = words[0] || clean;
  return w.length >= 2 ? w[0].toUpperCase() + w[1].toLowerCase() : w[0].toUpperCase();
}
