/**
 * Minest Universal Display System V2 — Graphics-First SVG Schematics & Tactile Swatch Renderer (`core/visual-glyphs.js`)
 *
 * Replaces text-heavy dropdowns and prose cards with pure visual icons:
 *  - 10 Paradigm Vector Schematics (`PARADIGM_SVGS` + 2-char micro labels)
 *  - 7 Carrier Geometric Silhouettes (`CARRIER_SVGS`)
 *  - 16 Tactile 3D-Shaded Material Sphere CSS Generators (`computeMaterialOrbStyle`)
 *  - 6 Live Typographic `Aa` Craft Tiles (`TEXT_CRAFT_TILES`)
 */

import { getSilhouetteCssClipPath } from './material-silhouettes.js?v=10p10';

export const PARADIGM_VISUALS = {
  'kanban-board': {
    short: '看板',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="6" height="19" rx="1.8"/><rect x="11" y="4" width="6" height="13" rx="1.8"/><rect x="19" y="4" width="6" height="16" rx="1.8"/></svg>`
  },
  'holo-console': {
    short: '全息',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><ellipse cx="14" cy="22" rx="9" ry="2.6"/><path d="M6 21L10 9h8l4 12" stroke-opacity=".55"/><circle cx="14" cy="11" r="4.2"/><path d="M8.5 6.5a9 9 0 0 1 11 0"/></svg>`
  },
  'infinite-canvas': {
    short: '沙盘',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18l11-5 11 5-11 5-11-5z"/><circle cx="9" cy="15" r="1.6"/><circle cx="19" cy="16" r="1.6"/><path d="M9 13.5c2-6 8-6 10 1"/></svg>`
  },
  'cover-flow': {
    short: '宫殿',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11a9 7 0 0 1 18 0"/><path d="M4 11h20M7 11v10M14 11v10M21 11v10M4 21h20M3 24h22"/></svg>`
  },
  'knowledge-galaxy': {
    short: '浑天',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="14" cy="14" r="3.2"/><ellipse cx="14" cy="14" rx="10.5" ry="4.5" transform="rotate(-24 14 14)"/><ellipse cx="14" cy="14" rx="10.5" ry="4.5" transform="rotate(32 14 14)" stroke-opacity=".55"/><circle cx="22" cy="10" r="1.6" fill="currentColor"/></svg>`
  },
  'chrono-timeline': {
    short: '螺旋',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M14 3v22" stroke-opacity=".45"/><path d="M7 22c0-3 14-3 14-6s-14-3-14-6 14-3 14-5.5"/><path d="M11 5l3-2.5L17 5"/></svg>`
  },
  'mechanical-atelier': {
    short: '分拣',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="10" r="5.2"/><circle cx="14" cy="10" r="1.8"/><path d="M4 20h5v4H4zM11.5 20h5v4h-5zM19 20h5v4h-5z"/></svg>`
  },
  'curated-museum': {
    short: '展馆',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10L14 4l10 6"/><path d="M6 10v11M11.5 10v11M16.5 10v11M22 10v11M3.5 21.5h21"/></svg>`
  },
  'periodic-matrix': {
    short: '矩阵',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="14" width="4.5" height="9" rx="1"/><rect x="11.5" y="6" width="5" height="17" rx="1"/><rect x="19.5" y="10" width="4.5" height="13" rx="1"/><path d="M3 23.5h22"/></svg>`
  },
  'focus-arena': {
    short: '擂台',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="17" width="5.5" height="6" rx="1"/><rect x="11.2" y="13" width="5.6" height="10" rx="1"/><rect x="19" y="17" width="5.5" height="6" rx="1"/><circle cx="14" cy="8" r="2.6"/></svg>`
  },
  'curio-shelf': {
    short: '博古',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="21" height="20" rx="1.6"/><path d="M3.5 11h21M3.5 18h21M11 4v7M17.5 11v7M10 18v6"/><circle cx="14" cy="14.5" r="2.1"/><circle cx="7.2" cy="7.6" r="1.4"/></svg>`
  },
  'conveyor-belt': {
    short: '传送',
    svg: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="13" width="23" height="7" rx="3.5"/><circle cx="6.5" cy="16.5" r="1.5"/><circle cx="14" cy="16.5" r="1.5"/><circle cx="21.5" cy="16.5" r="1.5"/><rect x="10.5" y="6.5" width="7" height="6.5" rx="1.2"/><path d="M18.5 9.5h3.5l-1.5-1.5M22 9.5L20.5 11"/></svg>`
  }
};

export const CARRIER_VISUALS = {
  frameless: {
    short: '无框',
    svg: `<svg viewBox="0 0 44 32" fill="none"><text x="22" y="21" text-anchor="middle" fill="currentColor" font-size="16" font-weight="900" letter-spacing="1">Aa</text><path d="M8 25h28" stroke="currentColor" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="2 2"/></svg>`
  },
  capsule: {
    short: '胶囊',
    svg: `<svg viewBox="0 0 44 32" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="8" width="34" height="16" rx="8" fill="currentColor" fill-opacity=".14"/><path d="M13 16h18" stroke-linecap="round"/></svg>`
  },
  'material-card': {
    short: '卡片',
    svg: `<svg viewBox="0 0 44 32" fill="none" stroke="currentColor" stroke-width="2"><rect x="11" y="4" width="22" height="24" rx="3.5" fill="currentColor" fill-opacity=".14"/><path d="M16 12h12M16 17h8" stroke-linecap="round"/></svg>`
  },
  'wood-plaque': {
    short: '牌匾',
    svg: `<svg viewBox="0 0 44 32" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="7" width="36" height="18" rx="2.5" fill="currentColor" fill-opacity=".14"/><rect x="7" y="10" width="30" height="12" rx="1" stroke-opacity=".5" stroke-width="1.2"/></svg>`
  },
  'crystal-sphere': {
    short: '球体',
    svg: `<svg viewBox="0 0 44 32" fill="none" stroke="currentColor" stroke-width="2"><circle cx="22" cy="15" r="10.5" fill="currentColor" fill-opacity=".15"/><ellipse cx="22" cy="15" rx="10.5" ry="3.8" stroke-opacity=".45" stroke-width="1.2"/><path d="M17 9.5a5 5 0 0 1 4-2" stroke-linecap="round"/></svg>`
  },
  ribbon: {
    short: '丝带',
    svg: `<svg viewBox="0 0 44 32" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 10l5 5-5 5c8-3 12 3 19 0s11-3 19 0l-5-5 5-5c-8 3-12-3-19 0S11 7 3 10z" fill="currentColor" fill-opacity=".22" stroke-linejoin="round"/></svg>`
  },
  stele: {
    short: '方碑',
    svg: `<svg viewBox="0 0 44 32" fill="none" stroke="currentColor" stroke-width="2"><rect x="13" y="4" width="18" height="20" rx="2" fill="currentColor" fill-opacity=".15"/><path d="M9 24h26v4H9z" stroke-linejoin="round"/></svg>`
  }
};

export const TEXT_CRAFT_VISUALS = [
  { id: 'engraved', short: '阴刻', css: 'color:#cbd5e1;text-shadow:0 1px 0 rgba(255,255,255,.35),0 -1px 1px rgba(0,0,0,.9)' },
  { id: 'embossed', short: '浮雕', css: 'color:#f8fafc;text-shadow:0 2px 3px rgba(0,0,0,.85),0 -1px 0 rgba(255,255,255,.4)' },
  { id: 'gold-inlay', short: '鎏金', css: 'color:#fde047;text-shadow:0 0 8px rgba(250,204,21,.55),0 1px 2px #000' },
  { id: 'neon-ink', short: '霓虹', css: 'color:#67e8f9;text-shadow:0 0 10px #38bdf8,0 0 18px #0284c7' },
  { id: 'internal-etch', short: '内雕', css: 'color:rgba(224,242,254,.92);letter-spacing:1px;text-shadow:0 0 6px rgba(186,230,253,.65)' },
  { id: 'printed', short: '精印', css: 'color:#e2e8f0;font-family:Georgia,serif' }
];

export const MOTION_MODE_VISUALS = [
  { id: 'none', icon: '⏹', short: '静止' },
  { id: 'gentle-float', icon: '🌊', short: '微浮' },
  { id: 'slow-spin', icon: '🔄', short: '自转' },
  { id: 'subtle-tilt', icon: '⚖', short: '摇摆' },
  { id: 'conveyor', icon: '⛓', short: '传送带' }
];

export function computeMaterialOrbStyle(mat, includeSilhouetteClip = false) {
  const clipCss = includeSilhouetteClip && mat.silhouette
    ? `clip-path: ${getSilhouetteCssClipPath(mat.silhouette)}; border-radius: 2px;`
    : '';
  if (mat.id === 'liquid-mercury') {
    return `${clipCss} background: conic-gradient(from 45deg at 42% 38%, #ffffff, #64748b, #f8fafc, #334155, #ffffff);`;
  }
  if (mat.id === 'mother-of-pearl') {
    return `${clipCss} background: linear-gradient(135deg, #ecfeff 0%, #f5d0fe 32%, #99f6e4 66%, #fef08a 100%);`;
  }
  if (mat.family === 'glass' || mat.family === 'holo') {
    return `${clipCss} background: radial-gradient(circle at 32% 28%, #ffffff 0%, ${mat.accent || '#7dd3fc'} 28%, rgba(15,35,66,0.75) 68%, ${mat.rim} 100%); box-shadow: inset 0 0 8px rgba(125,211,252,.65);`;
  }
  if (mat.family === 'metal') {
    return `${clipCss} background: radial-gradient(circle at 30% 28%, #fffbeb 0%, ${mat.base} 42%, ${mat.rim} 88%);`;
  }
  return `${clipCss} background: radial-gradient(circle at 32% 28%, rgba(255,255,255,0.55) 0%, ${mat.base} 38%, ${mat.secondary || mat.rim} 85%, #090d16 100%);`;
}
