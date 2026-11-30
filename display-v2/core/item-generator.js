/**
 * Minest Visual Engine v0.1 + V2 — Universal Item Generator, Schema Validator,
 * Orthogonal Carrier × Material Compatibility Matrix & Automated Preset Recommender
 *
 * Implements `Minest_Visual_Engine_Blueprint_v0.1`:
 *  - Strict `item.schema.json` validation & normalization (`id`, `title`, `subtitle`, `tags`, `groupId`, `status`, `relations`, `assets`)
 *  - True Carrier × Material orthogonality ("同一球体可以用木、金属、玻璃材质")
 *  - Explicit Compatibility Matrix & Whitelist (`verified`, `candidate`, `adapted`, `needs-validation`)
 *  - 6-Step Automated Workflow:
 *      1. Validate schema, IDs, hierarchy & asset safety
 *      2. Analyze dataset features (count, length distribution, tags/groups, relations, assets, device)
 *      3. Recommend 2–4 validated ViewPresets with explicit reasons & readability scores
 *      4. Local preview telemetry & readability check
 *      5. User fine-tuning & ViewPreset persistence (`specs/view-preset.json` compatible)
 *      6. Offline self-contained bundle export (`manifest` + `items` + `viewPreset` + `v2Scene`)
 *  - Includes the 100-English-Word MVP test dataset (`createMvp100WordsList`).
 */

export const ITEM_SCHEMA_VERSION = '0.1';
export const VIEW_PRESET_VERSION = '0.1';

/**
 * 7 Universal Carriers (unifying Visual Engine v0.1 & Display System V2)
 *Aliases (`wood-plaque` -> `plaque`, `crystal-sphere` -> `sphere`, `material-card` -> `card`) remain 100% supported.
 */
export const UNIVERSAL_CARRIERS = [
  { id: 'frameless', v2Alias: 'frameless-text', label: '无边框文本 Frameless', icon: 'Aa', desc: '纯粹悬浮立体字，最高关键词权重，零边框干扰' },
  { id: 'capsule', v2Alias: 'capsule-pill', label: '圆润胶囊 Capsule', icon: '💊', desc: '适合短词、标签与紧凑清单元件' },
  { id: 'material-card', v2Alias: 'card', label: '立体卡片 Card', icon: '🗂', desc: '正反双面排版，支持翻转查看释义与标签状态' },
  { id: 'wood-plaque', v2Alias: 'plaque', label: '铭文牌匾 Plaque', icon: '🪧', desc: '横向宽幅牌匾，带边框铆钉与雕刻凹凸感' },
  { id: 'crystal-sphere', v2Alias: 'sphere', label: '球体载体 Sphere', icon: '🔮', desc: '可配玻璃内雕、实木车削球、拉丝金属球或石球' },
  { id: 'ribbon', v2Alias: 'ribbon', label: '曲面丝带 Ribbon', icon: '🎗', desc: '优雅S型曲面横幅，适合标题、格言与短语流' },
  { id: 'stele', v2Alias: 'stele', label: '纪念石碑 Stele', icon: '🪨', desc: '竖向方尖碑体带底座，适合核心概念与术语立碑' }
];

export const CARRIER_ALIAS_MAP = {
  plaque: 'wood-plaque',
  'wood-plaque': 'wood-plaque',
  sphere: 'crystal-sphere',
  'crystal-sphere': 'crystal-sphere',
  card: 'material-card',
  'material-card': 'material-card',
  frameless: 'frameless',
  'frameless-text': 'frameless',
  capsule: 'capsule',
  'capsule-pill': 'capsule',
  ribbon: 'ribbon',
  stele: 'stele'
};

/**
 * 26 Universal Materials across 6 Material Families — EVERY Material carries a distinct `silhouette` form
 * ("不同材质对应的外形和形态都需要有变化，不能都一样的长方形")!
 */
export const UNIVERSAL_MATERIALS = [
  // 1. Paper & Organic Craft Family (纸笺 / 皮革)
  { id: 'paper-ivory', alias: 'paper', family: 'paper', silhouette: 'deckle-arch', label: '棉浆毛边拱笺 Ivory Deckle', base: '#fbf8f1', secondary: '#ebe3d3', rim: '#d4c8b0', text: '#1c1917', sub: '#57534e', accent: '#0284c7', roughness: 0.78, metalness: 0.02, translucent: false },
  { id: 'paper-kraft', alias: 'kraft', family: 'paper', silhouette: 'luggage-tag', label: '复古牛皮吊牌 Kraft Hangtag', base: '#cfa878', secondary: '#b88d5a', rim: '#8f683c', text: '#271709', sub: '#4a3018', accent: '#9a3412', roughness: 0.84, metalness: 0.02, translucent: false },
  { id: 'saddle-leather', alias: 'leather', family: 'paper', silhouette: 'saddle-badge', label: '植鞣马鞍皮章 Saddle Leather', base: '#8c4a27', secondary: '#5c2c14', rim: '#d4af37', text: '#fef3c7', sub: '#fde68a', accent: '#f59e0b', gold: '#fbbf24', roughness: 0.62, metalness: 0.08, translucent: false },

  // 2. Wood, Bamboo & Lacquer Family (原木 / 竹简 / 雕漆)
  { id: 'oak', alias: 'wood-engraved', family: 'wood', silhouette: 'live-edge', label: '白橡原木随形板 Live-Edge Oak', base: '#c69c6d', secondary: '#8d6239', rim: '#734d28', text: '#2c1908', sub: '#4d3016', accent: '#d97706', gold: '#e5c158', roughness: 0.58, metalness: 0.06, translucent: false },
  { id: 'walnut', alias: 'wood-walnut', family: 'wood', silhouette: 'hex-shield', label: '黑胡桃六角盾 Walnut Escutcheon', base: '#5d3e28', secondary: '#382213', rim: '#2b190d', text: '#f6e7c8', sub: '#dfd0b2', accent: '#f59e0b', gold: '#ecc968', roughness: 0.48, metalness: 0.08, translucent: false },
  { id: 'cherry', alias: 'wood-cherry', family: 'wood', silhouette: 'scroll-waist', label: '樱桃木收腰堂匾 Cherry Cartouche', base: '#9e5136', secondary: '#6a2f1b', rim: '#532212', text: '#fff2df', sub: '#fed7aa', accent: '#fbbf24', gold: '#f3cf72', roughness: 0.44, metalness: 0.08, translucent: false },
  { id: 'ebony', alias: 'wood-ebony', family: 'wood', silhouette: 'jade-gui', label: '乌木鎏金尖首圭 Ebony Ritual Gui', base: '#242228', secondary: '#131216', rim: '#c49d42', text: '#f7dfa0', sub: '#e2c57c', accent: '#f59e0b', gold: '#f5d98e', roughness: 0.32, metalness: 0.18, translucent: false },
  { id: 'bamboo-slip', alias: 'bamboo', family: 'wood', silhouette: 'bamboo-culm', label: '楚简韦编竹牌 Aged Bamboo Slip', base: '#d4b475', secondary: '#a38246', rim: '#6e5223', text: '#1f160a', sub: '#4a3519', accent: '#b45309', gold: '#eab308', roughness: 0.52, metalness: 0.04, translucent: false },
  { id: 'crimson-lacquer', alias: 'lacquer', family: 'wood', silhouette: 'cloud-begonia', label: '故宫朱漆海棠牌 Cinnabar Lacquer', base: '#991b1b', secondary: '#5c0b0b', rim: '#eab308', text: '#fef08a', sub: '#fde68a', accent: '#facc15', gold: '#fde047', roughness: 0.12, metalness: 0.12, translucent: false },

  // 3. Metal & Liquid Alloy Family (锻金 / 铜锈 / 液态水银)
  { id: 'brushed-brass', alias: 'metal', family: 'metal', silhouette: 'baroque-plaque', label: '巴洛克拉丝黄铜 Baroque Brass', base: '#b89342', secondary: '#8f6d24', rim: '#ebd07c', text: '#1a1204', sub: '#3d2c0b', accent: '#fef08a', gold: '#fef08a', roughness: 0.24, metalness: 0.88, translucent: false },
  { id: 'titanium-silver', alias: 'titanium', family: 'metal', silhouette: 'cyber-octagon', label: '钛银斜切机甲牌 Cyber Titanium', base: '#94a3b8', secondary: '#64748b', rim: '#e2e8f0', text: '#0f172a', sub: '#1e293b', accent: '#38bdf8', gold: '#f8fafc', roughness: 0.22, metalness: 0.90, translucent: false },
  { id: 'obsidian-foil', alias: 'obsidian', family: 'metal', silhouette: 'crystal-shard', label: '黑曜金缮碎晶牌 Obsidian Shard', base: '#151822', secondary: '#0c0e15', rim: '#d97706', text: '#fef3c7', sub: '#fcd34d', accent: '#f59e0b', gold: '#fbbf24', roughness: 0.22, metalness: 0.65, translucent: false },
  { id: 'hammered-copper', alias: 'copper', family: 'metal', silhouette: 'heraldic-crest', label: '锻打紫铜绿锈盾 Patina Copper', base: '#b4532a', secondary: '#7c2d12', rim: '#2dd4bf', text: '#fff7ed', sub: '#99f6e4', accent: '#2dd4bf', gold: '#fcd34d', roughness: 0.34, metalness: 0.84, translucent: false },
  { id: 'liquid-mercury', alias: 'mercury', family: 'metal', silhouette: 'mercury-blob', label: '液态流银水银滴 Liquid Mercury', base: '#e2e8f0', secondary: '#94a3b8', rim: '#ffffff', text: '#090d16', sub: '#1e293b', accent: '#38bdf8', gold: '#ffffff', roughness: 0.04, metalness: 0.98, translucent: false },

  // 4. Crystal, Amber & Nacre Shell Family (宝石水晶 / 虫珀 / 螺钿)
  { id: 'clear-glass', alias: 'glass', family: 'glass', silhouette: 'emerald-cut', label: '八角祖母绿水晶 Emerald-Cut Crystal', base: '#e0f2fe', secondary: '#0284c7', rim: '#d6b254', text: '#ffffff', sub: '#bae6fd', accent: '#38bdf8', glow: '#7dd3fc', roughness: 0.06, metalness: 0.08, translucent: true, ior: 1.54 },
  { id: 'smoked-quartz', alias: 'smoked-glass', family: 'glass', silhouette: 'quartz-wand', label: '双尖六棱紫烟晶 Quartz Prism Wand', base: '#cbd5e1', secondary: '#6d28d9', rim: '#c4ccd8', text: '#f8fafc', sub: '#ddd6fe', accent: '#a78bfa', glow: '#c4b5fd', roughness: 0.08, metalness: 0.10, translucent: true, ior: 1.55 },
  { id: 'rose-quartz', alias: 'rose-glass', family: 'glass', silhouette: 'lotus-petal', label: '粉晶莲瓣随形石 Lotus Rose Quartz', base: '#ffe4ef', secondary: '#e11d48', rim: '#dfb0a2', text: '#fff5f7', sub: '#fecdd3', accent: '#fb7185', glow: '#fda4af', roughness: 0.08, metalness: 0.08, translucent: true, ior: 1.50 },
  { id: 'emerald-ice', alias: 'emerald-glass', family: 'glass', silhouette: 'rhombus-gem', label: '翠玉菱芒冰晶石 Rhombus Ice Gem', base: '#dcfce7', secondary: '#059669', rim: '#d4af37', text: '#f0fdf4', sub: '#a7f3d0', accent: '#34d399', glow: '#6ee7b7', roughness: 0.08, metalness: 0.08, translucent: true, ior: 1.54 },
  { id: 'amber-fossil', alias: 'amber', family: 'glass', silhouette: 'amber-drop', label: '波罗的海水滴珀 Baltic Amber Drop', base: '#f59e0b', secondary: '#92400e', rim: '#fde68a', text: '#fffbeb', sub: '#fef3c7', accent: '#fbbf24', glow: '#fcd34d', roughness: 0.09, metalness: 0.05, translucent: true, ior: 1.55 },
  { id: 'mother-of-pearl', alias: 'nacre', family: 'glass', silhouette: 'scallop-fan', label: '深海螺钿扇贝母 Nacre Shell Fan', base: '#f0fdfa', secondary: '#c084fc', rim: '#67e8f9', text: '#0f172a', sub: '#334155', accent: '#e879f9', glow: '#a5f3fc', roughness: 0.14, metalness: 0.22, translucent: false, ior: 1.53 },

  // 5. Jade, Porcelain, Wax Seal & Terracotta Family (白玉 / 白瓷 / 火漆 / 秦砖)
  { id: 'hetian-jade', alias: 'jade', family: 'stone', silhouette: 'jade-pendant', label: '羊脂白玉鹅卵佩 Hetian Nephrite', base: '#ecfdf5', secondary: '#a7f3d0', rim: '#6ee7b7', text: '#064e3b', sub: '#047857', accent: '#10b981', gold: '#d4af37', roughness: 0.18, metalness: 0.04, translucent: false },
  { id: 'porcelain', alias: 'ceramic', family: 'stone', silhouette: 'begonia-vase', label: '青花梅瓶开光瓷 Blue-White Porcelain', base: '#f8fafc', secondary: '#dbeafe', rim: '#2563eb', text: '#0f172a', sub: '#1e3a8a', accent: '#1d4ed8', roughness: 0.10, metalness: 0.05, translucent: false },
  { id: 'granite-stele', alias: 'stone', family: 'stone', silhouette: 'arch-stele', label: '圆首青灰古石碑 Arch Granite Stele', base: '#646b73', secondary: '#454a52', rim: '#88919b', text: '#f8fafc', sub: '#cbd5e1', accent: '#eab308', gold: '#facc15', roughness: 0.76, metalness: 0.06, translucent: false },
  { id: 'wax-seal', alias: 'wax', family: 'stone', silhouette: 'melted-wax', label: '勃艮第火漆印章 Melted Sealing Wax', base: '#881337', secondary: '#4c0519', rim: '#be123c', text: '#ffe4e6', sub: '#fda4af', accent: '#fbbf24', gold: '#fcd34d', roughness: 0.36, metalness: 0.08, translucent: false },
  { id: 'terracotta-clay', alias: 'terracotta', family: 'stone', silhouette: 'archaic-seal', label: '秦风古陶缺角砖 Terracotta Seal', base: '#b4533c', secondary: '#7f3322', rim: '#d97757', text: '#fff7ed', sub: '#fed7aa', accent: '#fdba74', gold: '#fbbf24', roughness: 0.86, metalness: 0.03, translucent: false },

  // 6. Hologram / Sci-Fi Visor Family (全息折角视窗)
  { id: 'frosted-acrylic', alias: 'projection', family: 'holo', silhouette: 'holo-visor', label: '全息折角视窗片 Holo Visor Hex', base: '#162238', secondary: '#0c1526', rim: '#38bdf8', text: '#f8fafc', sub: '#7dd3fc', accent: '#38bdf8', glow: '#38bdf8', roughness: 0.16, metalness: 0.24, translucent: true }
];

export const MATERIAL_FAMILIES = [
  { id: 'all', label: '全部材质' },
  { id: 'paper', label: '📄 纸质' },
  { id: 'wood', label: '🪵 木纹' },
  { id: 'metal', label: '🪙 金属' },
  { id: 'glass', label: '💎 玻璃水晶' },
  { id: 'stone', label: '🪨 石瓷' },
  { id: 'holo', label: '🌌 全息投影' }
];

/**
 * 6 Universal Text Attachment / Craft Modes
 */
export const UNIVERSAL_TEXT_EFFECTS = [
  { id: 'printed', label: '高清印制 Printed', families: ['paper', 'stone', 'wood', 'metal', 'holo'] },
  { id: 'engraved', label: '深雕蚀刻 Engraved', families: ['wood', 'stone', 'metal'] },
  { id: 'gold-inlay', label: '鎏金描金 Gold Inlay', families: ['wood', 'stone', 'metal', 'paper'] },
  { id: 'embossed', label: '浮雕压印 Embossed', families: ['paper', 'metal', 'stone', 'wood'] },
  { id: 'internal-etch', label: '内部激光内雕 Internal Etch', families: ['glass', 'holo'] },
  { id: 'neon-ink', label: '全息发光投影 Holo Projection', families: ['holo', 'glass', 'metal'] }
];

const TEXT_EFFECT_ALIAS_MAP = {
  'raised-relief': 'embossed',
  'foil-stamp': 'gold-inlay',
  'holo-core': 'neon-ink',
  'gold-filament': 'gold-inlay',
  projection: 'neon-ink'
};

export function resolveCarrierId(rawCarrier) {
  if (!rawCarrier) return 'material-card';
  return CARRIER_ALIAS_MAP[rawCarrier] || (UNIVERSAL_CARRIERS.some((c) => c.id === rawCarrier) ? rawCarrier : 'material-card');
}

export function resolveMaterialSpec(rawMaterial) {
  if (!rawMaterial) return UNIVERSAL_MATERIALS[0];
  return (
    UNIVERSAL_MATERIALS.find((m) => m.id === rawMaterial || m.alias === rawMaterial) ||
    UNIVERSAL_MATERIALS[0]
  );
}

export function resolveTextEffectId(rawEffect, materialSpec) {
  const mapped = TEXT_EFFECT_ALIAS_MAP[rawEffect] || rawEffect;
  const found = UNIVERSAL_TEXT_EFFECTS.find((f) => f.id === mapped);
  if (found) return found.id;
  // Default best craft for the material family
  switch (materialSpec?.family) {
    case 'wood':
    case 'stone':
      return 'engraved';
    case 'glass':
      return 'internal-etch';
    case 'holo':
      return 'neon-ink';
    case 'metal':
      return 'embossed';
    default:
      return 'printed';
  }
}

/**
 * Explicit Compatibility Matrix & Whitelist Solver (Section 09 & `specs/compatibility.csv`)
 * Evaluates `(carrier, material, textEffect, layout, motion)` and returns:
 *  - `status`: `'verified' | 'candidate' | 'adapted' | 'needs-validation'`
 *  - `resolved`: safe normalized `{ carrier, material, textEffect, layout, motion }`
 *  - `notes`: human-readable explanation if adapted or flagged
 */
export function evaluateCompatibility({
  carrier = 'material-card',
  material = 'paper-ivory',
  textEffect = null,
  layout = 'grid',
  motion = 'none'
} = {}) {
  const resolvedCarrier = resolveCarrierId(carrier);
  const matSpec = resolveMaterialSpec(material);
  let resolvedEffect = resolveTextEffectId(textEffect, matSpec);
  const notes = [];
  let status = 'verified';

  // Rule 1: `internal-etch` requires a translucent/glass/holo medium; opaque wood/metal/stone spheres or plaques adapt to `engraved`!
  if (resolvedEffect === 'internal-etch' && !matSpec.translucent) {
    resolvedEffect = matSpec.family === 'paper' ? 'printed' : 'engraved';
    status = 'adapted';
    notes.push(`不透明材质「${matSpec.label}」不支持内部激光内雕，已自动适配为「${resolvedEffect === 'engraved' ? '深雕蚀刻' : '高清印制'}」以保证可读性。`);
  }

  // Rule 2: `frameless` carrier has no background plate, so dark-on-dark recessed engraving adapts to luminous/high-contrast `embossed` or `neon-ink`
  if (resolvedCarrier === 'frameless' && resolvedEffect === 'engraved') {
    resolvedEffect = matSpec.family === 'holo' || matSpec.family === 'glass' ? 'neon-ink' : 'embossed';
    status = 'adapted';
    notes.push('无边框悬浮字无背板衬底，蚀刻阴文已自动转为高对比立体浮雕/发光字。');
  }

  // Rule 3: From `specs/compatibility.csv`: `sphere + glass + cover-flow/orbital + flip` -> `needs-validation` (flipping a symmetrical sphere is redundant; spin/float is preferred)
  let resolvedMotion = motion || 'none';
  if (resolvedCarrier === 'crystal-sphere' && resolvedMotion === 'flip') {
    status = status === 'adapted' ? 'adapted' : 'needs-validation';
    resolvedMotion = 'gentle-float';
    notes.push('球体载体翻转（Flip）视觉区分度低（compatibility.csv: needs-validation），已建议使用微浮/自转并以正面内雕保持可读。');
  }

  // Rule 4: Paper material on outdoor/heavy `stele` carrier -> candidate warning
  if (resolvedCarrier === 'stele' && matSpec.family === 'paper' && status === 'verified') {
    status = 'candidate';
    notes.push('石碑形态搭配纸质表面属于实验性候选组合（Candidate）。');
  }

  return {
    status,
    compatible: true,
    resolved: {
      carrier: resolvedCarrier,
      material: matSpec.id,
      materialFamily: matSpec.family,
      textEffect: resolvedEffect,
      layout: layout || 'grid',
      motion: resolvedMotion
    },
    notes
  };
}

/**
 * Step 1 of Automated Workflow: Validate & Normalize raw Item input against `specs/item.schema.json`.
 */
export function validateAndNormalizeItems(rawInput, defaultGroupId = 'general') {
  const arr = Array.isArray(rawInput) ? rawInput : (rawInput && typeof rawInput === 'object' ? [rawInput] : []);
  const errors = [];
  const warnings = [];
  const seenIds = new Set();
  const normalized = [];

  arr.forEach((raw, idx) => {
    if (!raw || typeof raw !== 'object') {
      errors.push(`第 ${idx + 1} 项不是有效对象`);
      return;
    }

    const rawTitle = String(raw.title ?? raw.text ?? '').trim();
    let rawId = String(raw.id ?? '').trim();

    if (!rawTitle) {
      errors.push(`第 ${idx + 1} 项缺少必填字段 title (minLength: 1)`);
      return;
    }

    if (!rawId) {
      rawId = `item-${idx + 1}-${slugify(rawTitle)}`;
      warnings.push(`「${rawTitle}」未提供 id，已自动生成稳定 ID: ${rawId}`);
    }

    if (seenIds.has(rawId)) {
      const dedup = `${rawId}-${idx + 1}`;
      warnings.push(`检测到重复 ID "${rawId}"，已去重为 "${dedup}"`);
      rawId = dedup;
    }
    seenIds.add(rawId);

    const tags = Array.isArray(raw.tags)
      ? raw.tags.map((t) => String(t).trim()).filter(Boolean)
      : (raw.category ? [String(raw.category).trim()] : []);

    const relations = Array.isArray(raw.relations)
      ? raw.relations.map((r) => String(r).trim()).filter(Boolean)
      : [];

    const assets = Array.isArray(raw.assets)
      ? raw.assets.map((a) => String(a).trim()).filter(Boolean)
      : [];

    // License / external asset safety check (Section 07 & 09)
    for (const assetUrl of assets) {
      if (/^https?:\/\//i.test(assetUrl)) {
        warnings.push(`「${rawTitle}」引用了外部在线资源 (${assetUrl.slice(0, 36)}…)，离线模式需本地缓存且请确认版权许可。`);
      }
    }

    const status = String(raw.status || (raw.complete ? 'mastered' : 'learning'));
    const groupId = raw.groupId !== undefined ? raw.groupId : (raw.listId || defaultGroupId);
    const subtitle = String(raw.subtitle ?? raw.desc ?? '').trim();

    // Conforms to BOTH `item.schema.json` (title, tags, groupId, status, relations, assets) AND V2 `ContentItem` (text, category, mastery)
    normalized.push(Object.freeze({
      id: rawId,
      title: rawTitle,
      text: rawTitle,
      subtitle,
      tags,
      groupId: groupId ? String(groupId) : null,
      status,
      relations,
      assets,
      // V2 bridge fields
      ref: raw.ref || `${groupId || 'list'}/${rawId}`,
      boardId: String(raw.boardId || 'visual-engine'),
      listId: String(groupId || 'default'),
      listTitle: String(raw.listTitle || groupId || 'Generated List'),
      category: tags[0] || String(groupId || 'General'),
      mastery: statusToMastery(status, raw.mastery),
      complete: status === 'mastered' || Boolean(raw.complete),
      checklistCount: raw.checklistCount || 0,
      coverColor: raw.coverColor || '#38bdf8'
    }));
  });

  return {
    valid: errors.length === 0 && normalized.length > 0,
    errors,
    warnings,
    items: normalized
  };
}

/**
 * Strict pure validator for `specs/item.schema.json` (checks exact v0.1 schema compliance).
 */
export function validateStrictItemSchemaV01(item) {
  const allowedKeys = new Set(['id', 'title', 'subtitle', 'tags', 'groupId', 'status', 'relations', 'assets']);
  const errors = [];
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    return { valid: false, errors: ['Item must be an object'] };
  }
  if (typeof item.id !== 'string' || item.id.trim().length < 1) {
    errors.push('id must be a non-empty string');
  }
  if (typeof item.title !== 'string' || item.title.trim().length < 1) {
    errors.push('title must be a non-empty string');
  }
  for (const k of Object.keys(item)) {
    if (!allowedKeys.has(k)) {
      errors.push(`additionalProperties not allowed: "${k}"`);
    }
  }
  if (item.tags !== undefined && (!Array.isArray(item.tags) || !item.tags.every((t) => typeof t === 'string'))) {
    errors.push('tags must be an array of strings');
  }
  if (item.groupId !== undefined && item.groupId !== null && typeof item.groupId !== 'string') {
    errors.push('groupId must be string or null');
  }
  if (item.relations !== undefined && (!Array.isArray(item.relations) || !item.relations.every((r) => typeof r === 'string'))) {
    errors.push('relations must be an array of strings');
  }
  if (item.assets !== undefined && (!Array.isArray(item.assets) || !item.assets.every((a) => typeof a === 'string'))) {
    errors.push('assets must be an array of strings');
  }
  return { valid: errors.length === 0, errors };
}

export function toStrictItemJsonV01(item) {
  return {
    id: String(item.id),
    title: String(item.title || item.text),
    subtitle: String(item.subtitle || ''),
    tags: Array.isArray(item.tags) ? item.tags : (item.category ? [item.category] : []),
    groupId: item.groupId ?? item.listId ?? null,
    status: String(item.status || (item.complete ? 'mastered' : 'learning')),
    relations: Array.isArray(item.relations) ? item.relations : [],
    assets: Array.isArray(item.assets) ? item.assets : []
  };
}

/**
 * Step 2 of Automated Workflow: Analyze dataset features (quantity, text length, hierarchy, relations, assets, device).
 */
export function analyzeDatasetFeatures(items = [], deviceEnv = {}) {
  const count = items.length;
  const titleLengths = items.map((it) => (it.title || it.text || '').length);
  const subLengths = items.map((it) => (it.subtitle || '').length);
  const avgTitleLen = count ? +(titleLengths.reduce((a, b) => a + b, 0) / count).toFixed(1) : 0;
  const maxTitleLen = count ? Math.max(...titleLengths) : 0;
  const avgSubLen = count ? +(subLengths.reduce((a, b) => a + b, 0) / count).toFixed(1) : 0;

  const groups = new Set(items.map((it) => it.groupId || it.category).filter(Boolean));
  const withRelations = items.filter((it) => Array.isArray(it.relations) && it.relations.length > 0).length;
  const withAssets = items.filter((it) => Array.isArray(it.assets) && it.assets.length > 0).length;

  let lengthProfile = 'short-keyword'; // <= 14 chars avg
  if (avgTitleLen > 24 || avgSubLen > 45) lengthProfile = 'dense-definition';
  else if (avgTitleLen > 14 || avgSubLen > 15) lengthProfile = 'phrase-with-gloss';

  return {
    count,
    avgTitleLen,
    maxTitleLen,
    avgSubLen,
    groupCount: groups.size,
    relationCount: withRelations,
    assetCount: withAssets,
    lengthProfile,
    prefersReducedMotion: Boolean(deviceEnv.reducedMotion),
    isLargeSet: count >= 50
  };
}

/**
 * Step 3 of Automated Workflow: Recommend 2–4 validated ViewPresets tailored to the dataset's features!
 */
export function recommendViewPresets(features) {
  const recs = [];

  if (features.isLargeSet) {
    // 50–100+ vocabulary items -> prioritize scannable crisp cards, capsules, and high-density grid/shelf
    recs.push({
      id: 'preset-vocab-paper-grid',
      version: VIEW_PRESET_VERSION,
      name: '词汇速览白卡网格 (Paper Card · Grid)',
      reason: `检测到 ${features.count} 项大容量词表，高对比棉浆白卡配合网格/多层架最利于快速扫读与翻转自测`,
      readabilityScore: 98,
      carrier: 'material-card',
      material: 'paper-ivory',
      textEffect: 'printed',
      layout: 'grid',
      displayType: 'modular-shelf',
      motion: features.prefersReducedMotion ? 'none' : 'flip',
      interaction: ['tap', 'focus', 'flip'],
      accessibility: { reduceMotionFallback: 'none' }
    });
    recs.push({
      id: 'preset-capsule-metal-wall',
      version: VIEW_PRESET_VERSION,
      name: '钛银胶囊全息矩阵 (Capsule · Holo Wall)',
      reason: `平均词长 ${features.avgTitleLen} 字符，紧凑圆润胶囊在弧形矩阵墙上拥有极佳视觉密度`,
      readabilityScore: 94,
      carrier: 'capsule',
      material: 'titanium-silver',
      textEffect: 'embossed',
      layout: 'wall',
      displayType: 'holo-wall',
      motion: 'none',
      interaction: ['tap', 'focus'],
      accessibility: { reduceMotionFallback: 'none' }
    });
  }

  if (features.lengthProfile === 'dense-definition' || features.avgSubLen >= 18) {
    recs.push({
      id: 'preset-walnut-plaque-shelf',
      version: VIEW_PRESET_VERSION,
      name: '博物院胡桃木铭牌架 (Walnut Plaque · Shelf)',
      reason: '包含完整释义副标题，宽幅深雕胡桃木牌匾 + 暖光展架能稳重呈现主副双层文本',
      readabilityScore: 96,
      carrier: 'wood-plaque',
      material: 'walnut',
      textEffect: 'gold-inlay',
      layout: 'grid',
      displayType: 'modular-shelf',
      motion: 'none',
      interaction: ['tap', 'focus'],
      accessibility: { reduceMotionFallback: 'none' }
    });
  } else {
    recs.push({
      id: 'wood-grid',
      version: VIEW_PRESET_VERSION,
      name: '经典白橡雕刻牌 (Oak Plaque · Grid)',
      reason: '蓝图标准候选预设（specs/view-preset.json），适合短关键词高权重展示',
      readabilityScore: 95,
      carrier: 'wood-plaque',
      material: 'oak',
      textEffect: 'engraved',
      layout: 'grid',
      displayType: 'modular-shelf',
      motion: features.prefersReducedMotion ? 'none' : 'fade',
      interaction: ['tap', 'focus'],
      accessibility: { reduceMotionFallback: 'none' }
    });
  }

  // Always offer an iconic 3D Sphere showcase (demonstrating glass OR wood/metal sphere orthogonality)
  recs.push({
    id: 'preset-crystal-orbit',
    version: VIEW_PRESET_VERSION,
    name: '高透水晶内雕星环 (Crystal Sphere · Orbit)',
    reason: '360° 面向相机补偿内雕球配合同心引力轨道，适合核心概念沉浸导览',
    readabilityScore: 91,
    carrier: 'crystal-sphere',
    material: 'clear-glass',
    textEffect: 'internal-etch',
    layout: 'orbit',
    displayType: 'orbital-carousel',
    motion: features.prefersReducedMotion ? 'none' : 'gentle-float',
    interaction: ['tap', 'focus', 'spin'],
    accessibility: { reduceMotionFallback: 'none' }
  });

  // Offer frameless/stele option as 4th recommendation
  recs.push({
    id: 'preset-frameless-holo',
    version: VIEW_PRESET_VERSION,
    name: '无边框全息悬浮字 (Frameless · Projection)',
    reason: '零外框干扰，纯关键词发光视觉锚点，支持一键降级为极简无障碍列表',
    readabilityScore: 93,
    carrier: 'frameless',
    material: 'frosted-acrylic',
    textEffect: 'neon-ink',
    layout: 'list',
    displayType: 'holo-wall',
    motion: 'none',
    interaction: ['tap', 'focus'],
    accessibility: { reduceMotionFallback: 'none' }
  });

  return recs.slice(0, 4);
}

/**
 * Step 6 of Automated Workflow: Package offline-ready self-contained JSON bundle with manifest & hash.
 */
export function buildOfflineBundle(list, viewPreset, v2SceneState) {
  const strictItems = (list.items || []).map(toStrictItemJsonV01);
  const payloadStr = JSON.stringify({ items: strictItems, viewPreset });
  return {
    manifest: {
      packageFormat: 'minest-visual-bundle',
      version: '0.1+2.0',
      createdAt: new Date().toISOString(),
      itemCount: strictItems.length,
      offlineReady: strictItems.every((it) => it.assets.every((a) => !/^https?:\/\//i.test(a))),
      contentHash: fnv1aHex(payloadStr),
      license: 'user-local-content'
    },
    listMeta: {
      id: list.id,
      title: list.title,
      shortTitle: list.shortTitle
    },
    items: strictItems,
    viewPreset: viewPreset || recommendViewPresets(analyzeDatasetFeatures(list.items))[0],
    v2Scene: v2SceneState
  };
}

/**
 * Parse rapid plain-text lines (e.g. `"Photosynthesis | 光合作用 | science,EC6"`) OR JSON array into validated Items!
 * Powers the interactive "新建 / 批量生成 Item" creator inside Studio.
 */
export function parseUserRawInputToItems(rawText, groupId = 'custom-list') {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return validateAndNormalizeItems([], groupId);

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const itemsArr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.items) ? parsed.items : [parsed]);
    return validateAndNormalizeItems(itemsArr, groupId);
  }

  // Line-based DSL: `Title | Subtitle | tag1, tag2 | status`
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const objects = lines.map((line, idx) => {
    const parts = line.split('|').map((p) => p.trim());
    const title = parts[0] || `Word ${idx + 1}`;
    const subtitle = parts[1] || '';
    const tags = parts[2] ? parts[2].split(/[,，]/).map((s) => s.trim()).filter(Boolean) : [];
    const status = parts[3] || 'learning';
    return {
      id: `gen-${idx + 1}-${slugify(title)}`,
      title,
      subtitle,
      tags,
      groupId,
      status,
      relations: [],
      assets: []
    };
  });

  return validateAndNormalizeItems(objects, groupId);
}

/**
 * Official 100-English-Word MVP Benchmark Dataset (Section 08: "MVP 仅使用 100 个英语单词作为同一份测试数据")
 */
const MVP_100_WORDS_DATA = [
  ['Abundance', '充裕；丰富', 'academic'], ['Accelerate', '加速；促进', 'science'], ['Accessible', '可访问的；易理解的', 'design'],
  ['Accommodate', '容纳；适配', 'academic'], ['Accumulate', '积累；积聚', 'academic'], ['Accurate', '精确的；准确的', 'science'],
  ['Achieve', '实现；达成', 'general'], ['Acknowledge', '承认；致谢', 'academic'], ['Acquire', '习得；获得', 'pedagogy'],
  ['Adapt', '适应；改编', 'biology'], ['Adequate', '充足的；适当的', 'academic'], ['Adjacent', '毗邻的；邻近的', 'math'],
  ['Adjust', '校准；微调', 'design'], ['Advocate', '倡导；拥护', 'civics'], ['Aesthetic', '审美的；美学的', 'arts'],
  ['Aggregate', '聚合；总计', 'math'], ['Algorithm', '算法；计算法则', 'computing'], ['Allocate', '分配；拨出', 'economics'],
  ['Alter', '改变；变更', 'general'], ['Ambiguous', '模棱两可的；歧义的', 'literacy'], ['Amendment', '宪法修正案', 'civics'],
  ['Analogy', '类比；比拟', 'cognition'], ['Analyze', '分析；剖析', 'academic'], ['Annotate', '批注；注释', 'literacy'],
  ['Anticipate', '预期；预见', 'cognition'], ['Apparatus', '装置；仪器', 'science'], ['Arbitrary', '任意的；武断的', 'logic'],
  ['Architecture', '架构；建筑学', 'design'], ['Articulate', '清晰表达；铰接', 'literacy'], ['Artifact', '人工制品；文物', 'history'],
  ['Assemble', '组装；集合', 'design'], ['Assess', '评估；评定', 'pedagogy'], ['Atmosphere', '大气层；氛围', 'science'],
  ['Attribute', '属性；归因于', 'logic'], ['Authentic', '真实的；原汁原味的', 'pedagogy'], ['Autonomous', '自主的；自治的', 'civics'],
  ['Balance', '平衡；均衡', 'science'], ['Benchmark', '基准；参照标准', 'computing'], ['Biodiversity', '生物多样性', 'biology'],
  ['Boundary', '边界；分界线', 'geography'], ['Calibrate', '标定；校准', 'science'], ['Capacity', '容量；承载力', 'math'],
  ['Catalyst', '催化剂；促成因素', 'science'], ['Category', '范畴；类别', 'logic'], ['Chronology', '年代学；时间序列', 'history'],
  ['Circulation', '循环；流通', 'biology'], ['Clarify', '阐明；澄清', 'literacy'], ['Coherent', '连贯的；一致的', 'literacy'],
  ['Collaborate', '协作；合作', 'pedagogy'], ['Collision', '碰撞；冲突', 'physics'], ['Compensate', '补偿；抵消', 'physics'],
  ['Competence', '胜任力；核心素养', 'pedagogy'], ['Complement', '互补；补充物', 'math'], ['Component', '组件；要素', 'computing'],
  ['Compose', '编排；谱写；组成', 'arts'], ['Comprehend', '理解；领悟', 'literacy'], ['Concentric', '同心的', 'math'],
  ['Conclude', '推断；总结', 'logic'], ['Condensation', '凝结；浓缩', 'science'], ['Configure', '配置；设定', 'computing'],
  ['Consensus', '共识；一致意见', 'civics'], ['Conserve', '守恒；保护', 'science'], ['Consistent', '始终如一的；相容的', 'logic'],
  ['Constraint', '约束条件；限制', 'design'], ['Construct', '构建；概念构念', 'pedagogy'], ['Context', '语境；上下文', 'literacy'],
  ['Contrast', '对比；反差', 'arts'], ['Converge', '收敛；汇聚', 'math'], ['Coordinate', '协调；坐标', 'math'],
  ['Criterion', '准则；评判标准', 'logic'], ['Cultivate', '培养；耕作', 'pedagogy'], ['Curate', '策展；精选整理', 'arts'],
  ['Cycle', '周期；循环', 'science'], ['Decelerate', '减速；放缓', 'physics'], ['Decode', '解码；拼读识词', 'literacy'],
  ['Deduce', '演绎；推论', 'logic'], ['Define', '定义；界定', 'academic'], ['Demonstrate', '演示；证明', 'pedagogy'],
  ['Density', '密度；稠密度', 'physics'], ['Derive', '推导；源自', 'math'], ['Dimension', '维度；尺寸', 'math'],
  ['Discrete', '离散的；分立的', 'math'], ['Distinguish', '辨别；区分', 'cognition'], ['Distribute', '分布；分发', 'economics'],
  ['Diverse', '多样的；异构的', 'civics'], ['Dynamic', '动态的；有活力的', 'physics'], ['Ecosystem', '生态系统', 'biology'],
  ['Elaborate', '详尽阐述；精巧的', 'literacy'], ['Equilibrium', '平衡态；均衡', 'science'], ['Evaluate', '评价；求值', 'pedagogy'],
  ['Evidence', '证据；佐证', 'logic'], ['Evolve', '演化；渐进发展', 'biology'], ['Explicit', '明确的；显式的', 'literacy'],
  ['fluency', '流畅度；流利性', 'literacy'], ['Foundation', '地基；基础', 'architecture'], ['Framework', '框架；体系结构', 'computing'],
  ['Friction', '摩擦力；阻力', 'physics'], ['Generate', '生成；产生', 'computing'], ['Gravity', '引力；重力', 'physics'],
  ['Hierarchy', '层级体系；等级', 'design']
];

export function createMvp100WordsList() {
  const rawItems = MVP_100_WORDS_DATA.map(([w, sub, tag], idx) => ({
    id: `word-${String(idx + 1).padStart(3, '0')}`,
    title: w.charAt(0).toUpperCase() + w.slice(1),
    subtitle: sub,
    tags: [tag, 'MVP-100'],
    groupId: tag,
    status: idx % 5 === 0 ? 'mastered' : (idx % 3 === 0 ? 'reviewing' : 'learning'),
    relations: idx > 0 ? [`word-${String(idx).padStart(3, '0')}`] : [],
    assets: []
  }));
  const { items } = validateAndNormalizeItems(rawItems, 'mvp-100');
  return {
    id: 'mvp-english-100',
    boardId: 'visual-engine-v0.1',
    columnId: 'mvp-100',
    title: 'Visual Engine v0.1 · 100 英语核心词验收样本',
    shortTitle: '100 英语单词 (v0.1 MVP)',
    source: 'v0.1-mvp-100',
    items
  };
}

function slugify(str) {
  return String(str || 'item')
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24) || 'item';
}

function statusToMastery(status, fallback) {
  if (Number.isFinite(+fallback)) return +fallback;
  switch (status) {
    case 'mastered': return 5;
    case 'reviewing': return 4;
    case 'learning': return 3;
    default: return 2;
  }
}

function fnv1aHex(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
