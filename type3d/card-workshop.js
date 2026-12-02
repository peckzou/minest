/* Magic Type Workshop — Integrated Gallery Card & Artifact Forge (type3d/card-workshop.js)
   Brings the Gallery's Signature Card & Artifact Styles (Silk Ribbon, Forged Brass, Brushed Titanium,
   Liquid Mercury, Hetian Jade Pendant, Melted Wax Seal, Mother-of-Pearl, Cinnabar Lacquer, Ink Wash, etc.)
   and 6 3D Carrier Morphologies directly onto the Workshop's production floor with a genuine 4-Step
   Physical Fabrication Ceremony + Special Effects:
     Step 1 · 胚料落台与异形裁切 (Blank Drop & Die-Cut / Laser Perimeter Slice + Sparks / Silk Unfurl)
     Step 2 · 肌理织造与数控铣削 (Silk Loom Shuttle Weave / CNC Metal Brushing Sparks / Jade Lapping)
     Step 3 · 重压铭文与烫金内雕 (Heated Brass Intaglio Die Plunge + 24K Gold Foil Shockwave Ring)
     Step 4 · 流光抛光与双面质检 (Optical QC Laser Scan Curtain + Specular Lustre Sweep & Showcase Turn)
   Pure schema helpers (GALLERY_CARD_STYLES, GALLERY_CARD_CARRIERS, CRAFT_STEPS, normalizeCardSpec,
   cardStudioLook) remain 100% safe to import in Node unit tests and type3d/gallery.js.
   Zero external URLs. */

export const CRAFT_STEPS = [
  { index: 0, id: 'cut', zh: '① 异形裁切', en: 'Die-Cut & Blank' },
  { index: 1, id: 'forge', zh: '② 肌理锻造', en: 'Weave & CNC Mill' },
  { index: 2, id: 'stamp', zh: '③ 重压烫金', en: 'Foil & Emboss' },
  { index: 3, id: 'qc', zh: '④ 流光质检', en: 'Glaze & QC Scan' }
];

export const GALLERY_CARD_STYLES = [
  {
    id: 'silk-ribbon',
    zh: '丝带锦缎',
    en: 'Silk Brocade',
    accent: '#e11d48',
    edgeHex: 0xd9a83e,
    v2Material: 'crimson-lacquer',
    v2Effect: 'gold-inlay',
    preferredCarrier: 'ribbon',
    fxKind: 'silk',
    roughness: 0.28,
    metalness: 0.24
  },
  {
    id: 'brass-metal',
    zh: '锻金金属',
    en: 'Forged Brass',
    accent: '#eab308',
    edgeHex: 0xc89d3c,
    v2Material: 'brushed-brass',
    v2Effect: 'embossed',
    fxKind: 'metal',
    roughness: 0.20,
    metalness: 0.90
  },
  {
    id: 'titanium',
    zh: '拉丝钛板',
    en: 'Cyber Titanium',
    accent: '#94a3b8',
    edgeHex: 0x8d95a2,
    v2Material: 'titanium-silver',
    v2Effect: 'engraved',
    fxKind: 'metal',
    roughness: 0.22,
    metalness: 0.90
  },
  {
    id: 'liquid-mercury',
    zh: '流银金属',
    en: 'Liquid Mercury',
    accent: '#cbd5e1',
    edgeHex: 0xe2e8f0,
    v2Material: 'liquid-mercury',
    v2Effect: 'embossed',
    fxKind: 'metal',
    roughness: 0.08,
    metalness: 0.96
  },
  {
    id: 'lacquer',
    zh: '朱漆描金',
    en: 'Lacquer & Gold',
    accent: '#dc2626',
    edgeHex: 0x5c0c09,
    v2Material: 'crimson-lacquer',
    v2Effect: 'gold-inlay',
    fxKind: 'lacquer',
    roughness: 0.16,
    metalness: 0.22
  },
  {
    id: 'jade-tassel',
    zh: '羊脂玉佩',
    en: 'Hetian Jade',
    accent: '#10b981',
    edgeHex: 0xa7f3d0,
    v2Material: 'hetian-jade',
    v2Effect: 'gold-inlay',
    fxKind: 'jade',
    roughness: 0.18,
    metalness: 0.06
  },
  {
    id: 'wax-seal',
    zh: '火漆印章',
    en: 'Sealing Wax',
    accent: '#be123c',
    edgeHex: 0x6b0f28,
    v2Material: 'wax-seal',
    v2Effect: 'embossed',
    fxKind: 'wax',
    roughness: 0.34,
    metalness: 0.10
  },
  {
    id: 'nacre-shell',
    zh: '深海螺钿',
    en: 'Mother of Pearl',
    accent: '#c084fc',
    edgeHex: 0x67e8f9,
    v2Material: 'mother-of-pearl',
    v2Effect: 'gold-inlay',
    fxKind: 'jade',
    roughness: 0.15,
    metalness: 0.30
  },
  {
    id: 'ink-wash',
    zh: '水墨山水',
    en: 'Ink Wash',
    accent: '#57534e',
    edgeHex: 0xd6cbb4,
    v2Material: 'paper-ivory',
    v2Effect: 'printed',
    fxKind: 'paper',
    roughness: 0.74,
    metalness: 0.04
  },
  {
    id: 'walnut',
    zh: '胡桃镶嵌',
    en: 'Walnut Inlay',
    accent: '#b45309',
    edgeHex: 0x3b2110,
    v2Material: 'walnut',
    v2Effect: 'engraved',
    fxKind: 'wood',
    roughness: 0.46,
    metalness: 0.12
  },
  {
    id: 'terrazzo',
    zh: '水磨彩石',
    en: 'Terrazzo',
    accent: '#e07a5f',
    edgeHex: 0xd8cfc2,
    v2Material: 'porcelain',
    v2Effect: 'printed',
    fxKind: 'jade',
    roughness: 0.32,
    metalness: 0.06
  },
  {
    id: 'riso',
    zh: '孔版叠印',
    en: 'Risograph',
    accent: '#ff5a8a',
    edgeHex: 0xefe6d2,
    v2Material: 'paper-kraft',
    v2Effect: 'printed',
    fxKind: 'paper',
    roughness: 0.80,
    metalness: 0.02
  },
  {
    id: 'blueprint',
    zh: '工程蓝图',
    en: 'Blueprint',
    accent: '#3b82f6',
    edgeHex: 0x163b88,
    v2Material: 'frosted-acrylic',
    v2Effect: 'printed',
    fxKind: 'holo',
    roughness: 0.42,
    metalness: 0.15
  },
  {
    id: 'acrylic',
    zh: '侧光亚克力',
    en: 'Edge-lit Acrylic',
    accent: '#22d3ee',
    edgeHex: 0x164e63,
    v2Material: 'frosted-acrylic',
    v2Effect: 'neon-ink',
    fxKind: 'holo',
    roughness: 0.14,
    metalness: 0.28
  }
];

export const GALLERY_CARD_CARRIERS = [
  { id: 'card', zh: '立体卡片', en: 'Card', v2Carrier: 'material-card', aspect: 0.75, w: 3.1, h: 4.1 },
  { id: 'ribbon', zh: '曲面丝带', en: '3D Ribbon', v2Carrier: 'ribbon', aspect: 2.05, w: 4.95, h: 2.38 },
  { id: 'plaque', zh: '铭文牌匾', en: 'Plaque', v2Carrier: 'wood-plaque', aspect: 1.52, w: 4.4, h: 2.88 },
  { id: 'capsule', zh: '圆润胶囊', en: 'Capsule', v2Carrier: 'capsule', aspect: 1.75, w: 4.5, h: 2.56 },
  { id: 'stele', zh: '圆首石碑', en: 'Stele', v2Carrier: 'stele', aspect: 0.68, w: 2.85, h: 4.25 },
  { id: 'orb', zh: '内雕晶球', en: 'Crystal Orb', v2Carrier: 'crystal-sphere', aspect: 1.0, w: 3.4, h: 3.4 }
];

const STYLE_MAP = new Map(GALLERY_CARD_STYLES.map(s => [s.id, s]));
const CARRIER_MAP = new Map(GALLERY_CARD_CARRIERS.map(c => [c.id, c]));

export function getCardStyle(id) {
  return STYLE_MAP.get(id) || GALLERY_CARD_STYLES[0];
}

export function getCardCarrier(id) {
  return CARRIER_MAP.get(id) || GALLERY_CARD_CARRIERS[0];
}

export function normalizeCardSpec(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const style = STYLE_MAP.has(raw.style) ? raw.style : 'lacquer';
  const carrier = CARRIER_MAP.has(raw.carrier) ? raw.carrier : 'card';
  const subtitle = typeof raw.subtitle === 'string' ? raw.subtitle.trim().slice(0, 80) : '';
  const tag = typeof raw.tag === 'string' ? raw.tag.trim().slice(0, 28) : '';
  const depth = Number.isFinite(+raw.depth) ? Math.min(3.0, Math.max(0.6, +raw.depth)) : 1.35;
  const customColor = typeof raw.customColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.customColor)
    ? raw.customColor.toLowerCase()
    : '';
  const out = { style, carrier, subtitle, tag, depth };
  if (customColor) out.customColor = customColor;
  return out;
}

/** Maps a Workshop item with cardSpec to a valid Display V2 appearance object */
export function cardStudioLook(cardSpec) {
  const spec = normalizeCardSpec(cardSpec);
  if (!spec) return null;
  const st = getCardStyle(spec.style);
  const cr = getCardCarrier(spec.carrier);
  return {
    type: cr.v2Carrier,
    material: st.v2Material,
    textEffect: st.v2Effect,
    localMotion: cr.id === 'orb' || cr.id === 'ribbon' ? 'gentle-float' : 'subtle-tilt',
    scale: 1
  };
}

const DEFAULT_MEANINGS = {
  DREAM: '梦境 · 远方构想与灵光',
  OCEAN: '深海 · 潮汐与无垠蓝域',
  LIGHT: '光束 · 破晓折射的微芒',
  MAGIC: '奇想 · 工坊里的造物炼金',
  HOPE: '希冀 · 穿越迷雾的微光',
  WONDER: '惊叹 · 对未知结构的好奇',
  CREATE: '造物 · 从草图到立体器物',
  EXPLORE: '探索 · 跨越边界的漫游',
  DISCOVER: '发现 · 藏于细节中的秩序',
  IMAGINE: '想象 · 在脑海搭建新空间',
  CRAFT: '匠艺 · 金属与木材的温度',
  MINEST: '展陈 · 多维知识空间引擎'
};

export function suggestSubtitle(word) {
  const w = String(word || '').trim().toUpperCase();
  return DEFAULT_MEANINGS[w] || ('Gallery Artifact · ' + (w ? w.length + ' letters forged in 3D' : 'Studio Edition'));
}

/* ==== 3D & UI Installation inside type3d/workshop.html ==== */
export function installCardWorkshop(ctx) {
  const {
    THREE, scene, M, glassMat, std, mesh,
    DB, reduce, h, $, notice, sfx
  } = ctx;

  // Quick-select Craft Archetype Presets ("丝带卡片 · 金属卡片 · 羊脂玉佩 · 火漆印章")
  const QUICK_PRESETS = [
    { label: '🎗 丝带卡片', style: 'silk-ribbon', carrier: 'ribbon', tag: 'SILK RIBBON' },
    { label: '🪙 锻金卡片', style: 'brass-metal', carrier: 'card', tag: 'FORGED BRASS' },
    { label: '⚙ 钛银机甲卡', style: 'titanium', carrier: 'plaque', tag: 'CYBER METAL' },
    { label: '💧 流银金属卡', style: 'liquid-mercury', carrier: 'card', tag: 'LIQUID CHROME' },
    { label: '🟢 羊脂玉佩', style: 'jade-tassel', carrier: 'card', tag: 'HETIAN JADE' },
    { label: '💮 火漆印章', style: 'wax-seal', carrier: 'card', tag: 'WAX SEAL' },
    { label: '🐚 螺钿扇牌', style: 'nacre-shell', carrier: 'plaque', tag: 'NACRE FAN' },
    { label: '🏮 朱漆描金卡', style: 'lacquer', carrier: 'card', tag: 'LACQUER GOLD' }
  ];

  // Draft state for the Card Studio panel
  const draft = {
    word: 'DREAM',
    subtitle: DEFAULT_MEANINGS.DREAM,
    tag: 'SILK RIBBON',
    style: 'silk-ribbon',
    carrier: 'ribbon',
    depth: 1.40,
    customColor: '',
    flipped: false
  };

  let liveStepIdx = -1; // -1 = idle/done, 0..3 = active fabrication step

  function paintStyleBackground(g, W, H, stId, isBack, texProg = 1, sheenPhase = 0.5, customColor = '') {
    g.save();
    // During Step 1..2 (`texProg < 1`), substrate starts as raw base and progressively weaves/mills across!
    if (stId === 'silk-ribbon') {
      const bg = g.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#9f1239');
      bg.addColorStop(0.38, '#be123c');
      bg.addColorStop(0.55, '#e11d48');
      bg.addColorStop(0.75, '#9f1239');
      bg.addColorStop(1, '#58081e');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      // Woven satin diagonal twill + brocade threads revealed by `texProg`
      const weaveW = Math.max(8, W * texProg);
      g.save();
      g.beginPath(); g.rect(0, 0, weaveW, H); g.clip();
      g.strokeStyle = 'rgba(255, 228, 196, 0.11)';
      g.lineWidth = 1.5;
      for (let x = -H; x < W + H; x += 10) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H * 0.65, H); g.stroke();
      }
      // Double gold-thread embroidered borders along top & bottom of ribbon
      g.strokeStyle = '#facc15';
      g.lineWidth = 4;
      g.setLineDash([12, 5]);
      g.beginPath(); g.moveTo(20, 26); g.lineTo(W - 20, 26); g.moveTo(20, H - 26); g.lineTo(W - 20, H - 26); g.stroke();
      g.setLineDash([]);
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(253, 224, 71, 0.65)';
      g.strokeRect(24, 36, W - 48, H - 72);
      g.restore();
    } else if (stId === 'brass-metal') {
      const bg = g.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#855d14');
      bg.addColorStop(0.28, '#d4a537');
      bg.addColorStop(0.50, '#fef08a');
      bg.addColorStop(0.72, '#b88628');
      bg.addColorStop(1, '#6b490c');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      const millW = Math.max(8, W * texProg);
      g.save();
      g.beginPath(); g.rect(0, 0, millW, H); g.clip();
      for (let y = 0; y < H; y += 3) {
        g.fillStyle = y % 6 === 0 ? 'rgba(255,255,240,0.18)' : 'rgba(60,35,5,0.10)';
        g.fillRect(0, y, W, 1.4);
      }
      g.strokeStyle = '#422804';
      g.lineWidth = 4;
      g.strokeRect(24, 24, W - 48, H - 48);
      g.strokeStyle = '#fef08a';
      g.lineWidth = 2;
      g.strokeRect(32, 32, W - 64, H - 64);
      for (const [cx, cy] of [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]]) {
        g.fillStyle = '#78500d';
        g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#fef9c3'; g.lineWidth = 1.8; g.stroke();
      }
      g.restore();
    } else if (stId === 'liquid-mercury') {
      const bg = g.createRadialGradient(W * 0.36, H * 0.30, 18, W * 0.52, H * 0.52, Math.max(W, H) * 0.78);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.25, '#dbeafe');
      bg.addColorStop(0.48, '#64748b');
      bg.addColorStop(0.72, '#f1f5f9');
      bg.addColorStop(1, '#1e293b');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      // Concentric liquid surface-tension chrome ripples
      g.strokeStyle = 'rgba(255,255,255,0.52)';
      g.lineWidth = 3;
      for (let r = 48; r < Math.max(W, H) * 0.55 * texProg; r += 42) {
        g.beginPath();
        g.ellipse(W * 0.5, H * 0.5, r * 1.12, r * 0.86, 0.22, 0, Math.PI * 2);
        g.stroke();
      }
    } else if (stId === 'jade-tassel') {
      const bg = g.createRadialGradient(W * 0.42, H * 0.35, 16, W * 0.5, H * 0.55, Math.max(W, H) * 0.75);
      bg.addColorStop(0, '#f0fdf4');
      bg.addColorStop(0.45, '#bbf7d0');
      bg.addColorStop(0.82, '#6ee7b7');
      bg.addColorStop(1, '#10b981');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      // Translucent nephrite cloud veins + gold filigree rim
      g.strokeStyle = 'rgba(255,255,255,0.45)';
      g.lineWidth = 12;
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.arc(W * (0.25 + i * 0.11), H * (0.3 + (i % 3) * 0.2), 48, 0.4, 2.5);
        g.stroke();
      }
      g.strokeStyle = '#d4af37';
      g.lineWidth = 4;
      g.strokeRect(30, 30, W - 60, H - 60);
    } else if (stId === 'wax-seal') {
      const bg = g.createRadialGradient(W * 0.45, H * 0.40, 15, W * 0.5, H * 0.5, Math.max(W, H) * 0.68);
      bg.addColorStop(0, '#be123c');
      bg.addColorStop(0.58, '#881337');
      bg.addColorStop(1, '#3b0414');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      // Raised circular wax intaglio ring
      const rad = Math.min(W, H) * 0.41;
      g.strokeStyle = '#fbbf24';
      g.lineWidth = 5;
      g.beginPath(); g.arc(W / 2, H / 2, rad, 0, Math.PI * 2 * texProg); g.stroke();
      g.lineWidth = 2;
      g.beginPath(); g.arc(W / 2, H / 2, rad * 0.90, 0, Math.PI * 2 * texProg); g.stroke();
    } else if (stId === 'nacre-shell') {
      const bg = g.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#ecfeff');
      bg.addColorStop(0.32, '#f5d0fe');
      bg.addColorStop(0.64, '#bae6fd');
      bg.addColorStop(1, '#ddd6fe');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      // Radial scallop fan ribs
      g.strokeStyle = 'rgba(255,255,255,0.65)';
      g.lineWidth = 3;
      for (let i = -7; i <= 7; i++) {
        g.beginPath();
        g.moveTo(W * 0.5, H * 0.96);
        g.lineTo(W * 0.5 + i * (W * 0.08), H * 0.06);
        g.stroke();
      }
      g.strokeStyle = '#0891b2';
      g.lineWidth = 3.5;
      g.strokeRect(24, 24, W - 48, H - 48);
    } else if (stId === 'ink-wash') {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#f8f3e8');
      bg.addColorStop(1, '#e9dec8');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(85,72,56,0.045)';
      for (let i = 0; i < 160; i++) {
        const x = (i * 97) % W, y = (i * 151) % H;
        g.fillRect(x, y, 16 + (i % 18), 1.5);
      }
      g.fillStyle = 'rgba(194, 51, 31, 0.85)';
      g.beginPath();
      g.arc(W * (isBack ? 0.26 : 0.74), H * 0.22, Math.min(W, H) * 0.075 * texProg, 0, Math.PI * 2);
      g.fill();
      const m1 = g.createLinearGradient(0, H * 0.42, 0, H * 0.92);
      m1.addColorStop(0, 'rgba(41, 37, 36, 0.38)');
      m1.addColorStop(1, 'rgba(41, 37, 36, 0.02)');
      g.fillStyle = m1;
      g.beginPath();
      g.moveTo(0, H * 0.58); g.lineTo(W * 0.18, H * 0.44); g.lineTo(W * 0.34, H * 0.52);
      g.lineTo(W * 0.54, H * 0.35); g.lineTo(W * 0.74, H * 0.49); g.lineTo(W * 0.88, H * 0.41);
      g.lineTo(W, H * 0.52); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
      const m2 = g.createLinearGradient(0, H * 0.62, 0, H);
      m2.addColorStop(0, 'rgba(28, 25, 23, 0.72)');
      m2.addColorStop(1, 'rgba(28, 25, 23, 0.06)');
      g.fillStyle = m2;
      g.beginPath();
      g.moveTo(0, H * 0.78); g.lineTo(W * 0.22, H * 0.64); g.lineTo(W * 0.42, H * 0.73);
      g.lineTo(W * 0.65, H * 0.59); g.lineTo(W * 0.84, H * 0.71); g.lineTo(W, H * 0.65);
      g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(68, 64, 60, 0.38)';
      g.lineWidth = 3;
      g.strokeRect(22, 22, W - 44, H - 44);
    } else if (stId === 'lacquer') {
      const bg = g.createRadialGradient(W * 0.32, H * 0.14, W * 0.05, W * 0.5, H * 0.55, Math.max(W, H) * 0.85);
      bg.addColorStop(0, '#c82922');
      bg.addColorStop(0.48, '#89140f');
      bg.addColorStop(1, '#3b0604');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#e9c46a';
      g.lineWidth = 4.5;
      g.strokeRect(24, 24, (W - 48) * texProg, H - 48);
      g.lineWidth = 2;
      g.globalAlpha = 0.78;
      g.strokeRect(36, 36, (W - 72) * texProg, H - 72);
      g.globalAlpha = 1;
    } else if (stId === 'titanium') {
      const bg = g.createLinearGradient(0, 0, W, H * 0.35);
      bg.addColorStop(0, '#78808c');
      bg.addColorStop(0.38, '#cfd5de');
      bg.addColorStop(0.54, '#f4f7fb');
      bg.addColorStop(0.76, '#a5aeb9');
      bg.addColorStop(1, '#68707c');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      for (let y = 0; y < H * texProg; y += 3) {
        g.fillStyle = (y % 6 === 0) ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.09)';
        g.fillRect(0, y, W, 1.4);
      }
      g.strokeStyle = 'rgba(15,23,42,0.34)';
      g.lineWidth = 3;
      g.strokeRect(22, 22, W - 44, H - 44);
      for (const [cx, cy] of [[42, 42], [W - 42, 42], [42, H - 42], [W - 42, H - 42]]) {
        g.fillStyle = '#475569';
        g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#e2e8f0'; g.lineWidth = 1.5; g.stroke();
      }
    } else if (stId === 'walnut') {
      const bg = g.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#78492a');
      bg.addColorStop(0.4, '#563119');
      bg.addColorStop(0.72, '#693f23');
      bg.addColorStop(1, '#432411');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(28, 13, 5, 0.26)';
      g.lineWidth = 2.4;
      for (let i = 0; i < Math.floor(38 * texProg); i++) {
        const y0 = (i / 38) * H;
        g.beginPath();
        g.moveTo(0, y0);
        g.bezierCurveTo(W * 0.33, y0 + Math.sin(i * 0.7) * 14, W * 0.66, y0 - Math.cos(i * 0.6) * 14, W, y0 + 4);
        g.stroke();
      }
      g.strokeStyle = '#e9c46a';
      g.lineWidth = 5;
      g.strokeRect(28, 28, W - 56, H - 56);
    } else if (stId === 'terrazzo') {
      g.fillStyle = '#f3ede2';
      g.fillRect(0, 0, W, H);
      const colors = ['#e07a5f', '#3d405b', '#81b29a', '#f2cc8f', '#a8a29e'];
      for (let i = 0; i < Math.floor(85 * texProg); i++) {
        const cx = ((i * 137 + 41) % (W - 40)) + 20;
        const cy = ((i * 193 + 29) % (H - 40)) + 20;
        const r = 8 + (i % 16);
        g.fillStyle = colors[i % colors.length];
        g.beginPath();
        g.moveTo(cx - r, cy - r * 0.4); g.lineTo(cx + r * 0.3, cy - r);
        g.lineTo(cx + r, cy + r * 0.2); g.lineTo(cx + r * 0.1, cy + r * 0.9);
        g.lineTo(cx - r * 0.8, cy + r * 0.5); g.closePath(); g.fill();
      }
      const veil = g.createRadialGradient(W * 0.5, H * 0.5, W * 0.08, W * 0.5, H * 0.5, W * 0.62);
      veil.addColorStop(0, 'rgba(247, 243, 235, 0.88)');
      veil.addColorStop(1, 'rgba(247, 243, 235, 0.22)');
      g.fillStyle = veil;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#e07a5f';
      g.lineWidth = 4;
      g.strokeRect(20, 20, W - 40, H - 40);
    } else if (stId === 'riso') {
      g.fillStyle = '#f5efe0';
      g.fillRect(0, 0, W, H);
      g.save();
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = 'rgba(255, 90, 138, 0.48)';
      g.beginPath(); g.arc(W * 0.60, H * 0.34, Math.min(W, H) * 0.28 * texProg, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(56, 189, 248, 0.46)';
      g.beginPath(); g.arc(W * 0.40, H * 0.44, Math.min(W, H) * 0.26 * texProg, 0, Math.PI * 2); g.fill();
      g.restore();
      g.strokeStyle = '#1f2a7a';
      g.lineWidth = 4;
      g.strokeRect(22, 22, W - 44, H - 44);
    } else if (stId === 'blueprint') {
      const bg = g.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
      bg.addColorStop(0, '#1e4ed8');
      bg.addColorStop(1, '#0b2559');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(234, 242, 255, 0.20)';
      g.lineWidth = 1.6;
      for (let x = 0; x < W * texProg; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 0; y < H * texProg; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.strokeStyle = 'rgba(234, 242, 255, 0.55)';
      g.lineWidth = 2.2;
      g.strokeRect(24, 24, W - 48, H - 48);
    } else {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.75, '#091220');
      bg.addColorStop(1, '#0d3b4c');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      const glow = g.createRadialGradient(W * 0.5, H * 1.04, 10, W * 0.5, H * 0.96, W * 0.72);
      glow.addColorStop(0, 'rgba(34, 211, 238, 0.85)');
      glow.addColorStop(0.45, 'rgba(34, 211, 238, 0.24)');
      glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#67e8f9';
      g.lineWidth = 4;
      g.strokeRect(20, 20, W - 40, H - 40);
    }

    // Artisan Palette Custom Pigment Glaze (preserves underlying weave, brushed metal & veining!)
    if (customColor) {
      g.save();
      g.globalCompositeOperation = 'color';
      g.globalAlpha = 0.72;
      g.fillStyle = customColor;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 0.24;
      g.fillStyle = customColor;
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 0.88;
      g.strokeStyle = customColor;
      g.lineWidth = 5;
      g.strokeRect(22, 22, W - 44, H - 44);
      g.restore();
    }

    // Specular sheen band controlled by sheenPhase
    if (sheenPhase > 0.01 && sheenPhase < 0.99) {
      const sx = -W * 0.3 + sheenPhase * W * 1.6;
      const sh = g.createLinearGradient(sx - 95, 0, sx + 95, H * 0.45);
      sh.addColorStop(0, 'rgba(255,255,255,0)');
      sh.addColorStop(0.5, 'rgba(255,255,255,0.32)');
      sh.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sh;
      g.fillRect(0, 0, W, H);
    }
    g.restore();
  }

  function styleTypography(stId) {
    switch (stId) {
      case 'silk-ribbon':
        return { fg: '#fef08a', sub: '#fde68a', pillBg: 'rgba(60,5,18,0.65)', pillFg: '#fde047', pillBorder: '#facc15', font: '"Songti SC","STSong",Georgia,serif', shadow: 'rgba(0,0,0,0.68)' };
      case 'brass-metal':
        return { fg: '#241402', sub: '#452704', pillBg: 'rgba(42,24,4,0.18)', pillFg: '#241402', pillBorder: '#78500d', font: '"Cinzel","Didot",Georgia,serif', shadow: 'rgba(255,251,210,0.85)' };
      case 'liquid-mercury':
        return { fg: '#0f172a', sub: '#1e293b', pillBg: 'rgba(15,23,42,0.16)', pillFg: '#0f172a', pillBorder: '#475569', font: '"SF Pro Display","Helvetica Neue",sans-serif', shadow: 'rgba(255,255,255,0.92)' };
      case 'jade-tassel':
        return { fg: '#064e3b', sub: '#047857', pillBg: 'rgba(6,78,59,0.14)', pillFg: '#064e3b', pillBorder: '#b45309', font: '"Kaiti SC","STKaiti","Songti SC",serif', shadow: 'rgba(255,255,255,0.75)' };
      case 'wax-seal':
        return { fg: '#fde68a', sub: '#fecdd3', pillBg: 'rgba(45,4,16,0.58)', pillFg: '#fcd34d', pillBorder: '#fbbf24', font: 'Georgia,"Times New Roman",serif', shadow: 'rgba(0,0,0,0.75)' };
      case 'nacre-shell':
        return { fg: '#1e1b4b', sub: '#4c1d95', pillBg: 'rgba(255,255,255,0.55)', pillFg: '#312e81', pillBorder: '#0891b2', font: '"Avenir Next","PingFang SC",sans-serif', shadow: 'rgba(255,255,255,0.9)' };
      case 'ink-wash':
        return { fg: '#1c1917', sub: '#44403c', pillBg: '#b91c1c', pillFg: '#fff7ed', font: '"Kaiti SC","STKaiti","Songti SC",Georgia,serif', shadow: 'rgba(255,255,255,0.4)' };
      case 'lacquer':
        return { fg: '#f6df96', sub: '#ecd082', pillBg: 'rgba(20,4,2,0.55)', pillFg: '#f6df96', pillBorder: '#e9c46a', font: '"Songti SC","STSong",Georgia,serif', shadow: 'rgba(0,0,0,0.65)' };
      case 'titanium':
        return { fg: '#18202c', sub: '#334155', pillBg: 'rgba(15,23,42,0.14)', pillFg: '#0f172a', pillBorder: '#334155', font: '"SF Pro Display","Helvetica Neue","PingFang SC",sans-serif', shadow: 'rgba(255,255,255,0.72)' };
      case 'walnut':
        return { fg: '#f6e7c8', sub: '#e2c99e', pillBg: '#d9b25f', pillFg: '#2d1806', font: 'Georgia,"Songti SC",serif', shadow: 'rgba(0,0,0,0.7)' };
      case 'terrazzo':
        return { fg: '#292524', sub: '#57534e', pillBg: '#c8553d', pillFg: '#ffffff', font: '"Avenir Next","PingFang SC",sans-serif', shadow: 'rgba(255,255,255,0.8)' };
      case 'riso':
        return { fg: '#1f2a7a', sub: '#9d174d', pillBg: '#1f2a7a', pillFg: '#f5efe0', font: '"Futura","Helvetica Neue","PingFang SC",sans-serif', shadow: 'rgba(255,90,138,0.45)' };
      case 'blueprint':
        return { fg: '#eaf2ff', sub: '#93c5fd', pillBg: 'rgba(11,37,89,0.65)', pillFg: '#eaf2ff', pillBorder: '#93c5fd', font: 'ui-monospace,"SF Mono",Menlo,monospace', shadow: 'rgba(0,0,0,0.45)' };
      default:
        return { fg: '#ffffff', sub: '#a5f3fc', pillBg: 'rgba(8,51,68,0.72)', pillFg: '#67e8f9', pillBorder: '#22d3ee', font: '"SF Pro Rounded","PingFang SC",sans-serif', shadow: 'rgba(34,211,238,0.78)' };
    }
  }

  function paintCardFace(canvas, word, spec, isBack, texProg = 1, stampReveal = 1, sheen = 0.5) {
    const g = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    g.clearRect(0, 0, W, H);
    paintStyleBackground(g, W, H, spec.style, isBack, texProg, sheen, spec.customColor || '');

    if (stampReveal <= 0.01) return;

    const tp = styleTypography(spec.style);
    const title = String(word || 'DREAM').trim() || 'DREAM';
    const sub = spec.subtitle || suggestSubtitle(title);
    const tag = (spec.tag || getCardStyle(spec.style).zh).toUpperCase();

    g.save();
    if (stampReveal < 0.999) {
      g.beginPath();
      g.rect(0, 0, W, Math.max(2, H * stampReveal));
      g.clip();
    }

    if (!isBack) {
      g.font = `700 ${Math.round(Math.min(W, H) * 0.036)}px ui-monospace, Menlo, monospace`;
      const tw = g.measureText(tag).width;
      const pw = tw + 34, ph = Math.round(Math.min(W, H) * 0.068);
      const px = 54, py = 44;
      g.fillStyle = tp.pillBg;
      g.beginPath();
      g.roundRect(px, py, pw, ph, 8);
      g.fill();
      if (tp.pillBorder) {
        g.strokeStyle = tp.pillBorder;
        g.lineWidth = 2;
        g.stroke();
      }
      g.fillStyle = tp.pillFg;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(tag, px + pw / 2, py + ph / 2 + 1);

      g.font = `600 ${Math.round(Math.min(W, H) * 0.030)}px ui-monospace, Menlo, monospace`;
      g.fillStyle = tp.sub;
      g.textAlign = 'right';
      g.fillText('MTW · 4-STEP FORGE', W - 54, py + ph / 2);

      const maxTextW = W * 0.78;
      let fs = Math.round(Math.min(W * 0.24, H * 0.23));
      g.font = `800 ${fs}px ${tp.font}`;
      while (g.measureText(title).width > maxTextW && fs > 34) {
        fs -= 4;
        g.font = `800 ${fs}px ${tp.font}`;
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = tp.shadow;
      g.shadowBlur = spec.style === 'acrylic' ? 22 : 5;
      g.shadowOffsetY = spec.style === 'acrylic' ? 0 : 2;
      g.fillStyle = tp.fg;
      g.fillText(title, W / 2, H * 0.49);

      g.shadowBlur = 0;
      g.shadowOffsetY = 0;
      g.fillStyle = tp.sub;
      g.globalAlpha = 0.45;
      g.fillRect(W * 0.28, H * 0.62, W * 0.44, 2.5);
      g.globalAlpha = 1;

      const subFs = Math.round(Math.min(W, H) * 0.045);
      g.font = `600 ${subFs}px "PingFang SC", ${tp.font}`;
      g.fillStyle = tp.sub;
      const clippedSub = sub.length > 26 ? sub.slice(0, 26) + '…' : sub;
      g.fillText(clippedSub, W / 2, H * 0.72);

      g.font = `600 ${Math.round(Math.min(W, H) * 0.028)}px ui-monospace, Menlo, monospace`;
      g.globalAlpha = 0.74;
      g.fillText(`${getCardStyle(spec.style).zh} · ${getCardCarrier(spec.carrier).zh}`, W / 2, H - 48);
    } else {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = tp.sub;
      g.font = `700 ${Math.round(Math.min(W, H) * 0.034)}px ui-monospace, Menlo, monospace`;
      g.fillText('REVERSE · STUDY & CRAFT SPEC', W / 2, 70);

      g.fillStyle = tp.fg;
      g.font = `800 ${Math.round(Math.min(W, H) * 0.095)}px ${tp.font}`;
      g.fillText(title, W / 2, H * 0.34);

      g.font = `600 ${Math.round(Math.min(W, H) * 0.052)}px "PingFang SC", ${tp.font}`;
      g.fillStyle = tp.fg;
      const lines = [];
      for (let i = 0; i < sub.length; i += 14) lines.push(sub.slice(i, i + 14));
      lines.slice(0, 3).forEach((ln, idx) => {
        g.fillText(ln, W / 2, H * 0.50 + idx * (Math.min(W, H) * 0.072));
      });

      const sr = Math.round(Math.min(W, H) * 0.085);
      g.strokeStyle = tp.pillBg === '#b91c1c' ? '#b91c1c' : tp.fg;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(W / 2, H * 0.80, sr, 0, Math.PI * 2);
      g.stroke();
      g.font = `700 ${Math.round(sr * 0.34)}px ui-monospace, Menlo, monospace`;
      g.fillStyle = g.strokeStyle;
      g.fillText('MINEST', W / 2, H * 0.80 - sr * 0.18);
      g.fillText('WORKSHOP', W / 2, H * 0.80 + sr * 0.22);
    }
    g.restore();
  }

  /** Material-aware non-rectangular 2D contour for ExtrudeGeometry */
  function makeArtifactShape(carrierId, styleId, w, h) {
    const sh = new THREE.Shape();
    const hw = w / 2, hh = h / 2;

    // Special Material-Driven Silhouettes when paired with `card` or `plaque`!
    if (carrierId === 'card' || carrierId === 'plaque') {
      if (styleId === 'jade-tassel') {
        // Organic Oval Nephrite Jade Bi Pendant
        const pts = [];
        for (let i = 0; i <= 56; i++) {
          const a = (i / 56) * Math.PI * 2;
          const taper = 1 - 0.13 * Math.sin(a);
          pts.push(new THREE.Vector2(Math.cos(a) * hw * 0.92 * taper, Math.sin(a) * hh * 0.96));
        }
        sh.setFromPoints(pts);
        return sh;
      }
      if (styleId === 'wax-seal') {
        // 9-Lobe Melted Burgundy Sealing Wax Medallion
        const pts = [], rad = Math.min(hw, hh) * 0.96;
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          const r = rad * (0.92 + 0.055 * Math.sin(a * 7 + 0.6) + 0.032 * Math.cos(a * 11 - 0.4));
          pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
        }
        sh.setFromPoints(pts);
        return sh;
      }
      if (styleId === 'liquid-mercury') {
        // Morphing Organic Liquid-Chrome Droplet
        const pts = [];
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          const m = 0.90 + 0.06 * Math.sin(a * 3 + 0.8) + 0.04 * Math.cos(a * 5 - 1.1);
          pts.push(new THREE.Vector2(Math.cos(a) * hw * m, Math.sin(a) * hh * m));
        }
        sh.setFromPoints(pts);
        return sh;
      }
      if (styleId === 'nacre-shell') {
        // Fluted Abalone Scallop Shell Fan
        const pts = [];
        for (let i = 0; i <= 68; i++) {
          const a = (i / 68) * Math.PI * 2;
          const flute = Math.sin(a) > -0.2 ? 0.045 * Math.cos(a * 9) : 0;
          const taper = Math.sin(a) < -0.25 ? 0.78 : 1.0;
          pts.push(new THREE.Vector2(Math.cos(a) * hw * (0.94 + flute) * taper, Math.sin(a) * hh * 0.94));
        }
        sh.setFromPoints(pts);
        return sh;
      }
      if (styleId === 'brass-metal') {
        // Scooped-Corner Baroque Forged Brass Cartouche
        const c = Math.min(hw, hh) * 0.24;
        sh.moveTo(-hw + c, -hh);
        sh.lineTo(hw - c, -hh);
        sh.quadraticCurveTo(hw - c * 0.3, -hh + c * 0.3, hw, -hh + c);
        sh.lineTo(hw, hh - c);
        sh.quadraticCurveTo(hw - c * 0.3, hh - c * 0.3, hw - c, hh);
        sh.lineTo(-hw + c, hh);
        sh.quadraticCurveTo(-hw + c * 0.3, hh - c * 0.3, -hw, hh - c);
        sh.lineTo(-hw, -hh + c);
        sh.quadraticCurveTo(-hw + c * 0.3, -hh + c * 0.3, -hw + c, -hh);
        sh.closePath();
        return sh;
      }
      if (styleId === 'titanium') {
        // Cyber-Octagon Asymmetric 45° Mecha Plate
        const cBig = Math.min(w, h) * 0.22, cSm = Math.min(w, h) * 0.08;
        sh.moveTo(-hw + cSm, hh);
        sh.lineTo(hw - cBig, hh);
        sh.lineTo(hw, hh - cBig);
        sh.lineTo(hw, -hh + cSm);
        sh.lineTo(hw - cSm, -hh);
        sh.lineTo(-hw + cBig, -hh);
        sh.lineTo(-hw, -hh + cBig);
        sh.lineTo(-hw, hh - cSm);
        sh.closePath();
        return sh;
      }
      if (styleId === 'lacquer') {
        // Imperial 8-Lobed Begonia Medallion
        const pts = [];
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const lobe = 0.88 + 0.09 * Math.abs(Math.cos(a * 4));
          pts.push(new THREE.Vector2(Math.cos(a) * hw * lobe, Math.sin(a) * hh * lobe));
        }
        sh.setFromPoints(pts);
        return sh;
      }
    }

    if (carrierId === 'plaque') {
      const c = Math.min(w, h) * 0.16;
      sh.moveTo(-hw + c, -hh); sh.lineTo(hw - c, -hh); sh.lineTo(hw, -hh + c); sh.lineTo(hw, hh - c);
      sh.lineTo(hw - c, hh); sh.lineTo(-hw + c, hh); sh.lineTo(-hw, hh - c); sh.lineTo(-hw, -hh + c);
      sh.closePath();
    } else if (carrierId === 'capsule') {
      const r = hh, straight = Math.max(0.1, hw - r);
      sh.absarc(straight, 0, r, -Math.PI / 2, Math.PI / 2, false);
      sh.absarc(-straight, 0, r, Math.PI / 2, Math.PI * 1.5, false);
      sh.closePath();
    } else if (carrierId === 'stele') {
      const r = hw, bodyTop = hh - r;
      sh.moveTo(-hw, -hh); sh.lineTo(hw, -hh); sh.lineTo(hw, bodyTop);
      sh.absarc(0, bodyTop, r, 0, Math.PI, false);
      sh.lineTo(-hw, -hh); sh.closePath();
    } else {
      const r = Math.min(w, h) * 0.085;
      sh.moveTo(-hw + r, -hh); sh.lineTo(hw - r, -hh); sh.quadraticCurveTo(hw, -hh, hw, -hh + r);
      sh.lineTo(hw, hh - r); sh.quadraticCurveTo(hw, hh, hw - r, hh); sh.lineTo(-hw + r, hh);
      sh.quadraticCurveTo(-hw, hh, -hw, hh - r); sh.lineTo(-hw, -hh + r); sh.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      sh.closePath();
    }
    return sh;
  }

  /** True 3D S-Curved Swallowtail Silk Ribbon Geometry (with swallowtail V-cuts & wave normal) */
  function createCurvedSilkRibbonGeo(W, H, zOffset = 0, mirrorU = false) {
    const segX = 48, segY = 12;
    const geo = new THREE.PlaneGeometry(W, H, segX, segY);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const baseXY = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const nx = x / (W * 0.5); // -1 .. +1
      const ny = y / (H * 0.5); // -1 .. +1
      // Swallowtail V-notch cut inward at left & right ribbon tips!
      const swallowCut = (1 - Math.abs(ny)) * W * 0.085;
      if (nx > 0.72) x -= swallowCut * ((nx - 0.72) / 0.28);
      else if (nx < -0.72) x += swallowCut * ((-nx - 0.72) / 0.28);
      baseXY[i * 2] = x;
      baseXY[i * 2 + 1] = y;
      const waveZ = Math.sin(nx * Math.PI * 0.95) * 0.34 + (1 - ny * ny) * 0.06 + zOffset;
      const waveY = y + Math.cos(nx * Math.PI * 0.85) * 0.12;
      pos.setXYZ(i, x, waveY, waveZ);
      const uVal = (x + W * 0.5) / W;
      uv.setXY(i, mirrorU ? 1 - uVal : uVal, (y + H * 0.5) / H);
    }
    geo.computeVertexNormals();
    geo.userData.baseXY = baseXY;
    geo.userData.W = W;
    geo.userData.H = H;
    geo.userData.zOffset = zOffset;
    return geo;
  }

  function deformSilkRibbonGeo(geo, time, unfurl = 1) {
    const pos = geo.attributes.position;
    const baseXY = geo.userData.baseXY;
    const W = geo.userData.W, zOff = geo.userData.zOffset;
    const uSpan = Math.max(0.08, unfurl);
    for (let i = 0; i < pos.count; i++) {
      const bx = baseXY[i * 2] * uSpan;
      const by = baseXY[i * 2 + 1];
      const nx = bx / (W * 0.5);
      const flutter = Math.sin(nx * 2.8 - time * 3.2) * 0.08 * (0.3 + 0.7 * Math.abs(nx));
      const waveZ = Math.sin(nx * Math.PI * 0.95) * 0.34 + flutter + zOff;
      const waveY = by + Math.cos(nx * Math.PI * 0.85) * 0.12 + Math.cos(nx * 2.2 - time * 2.6) * 0.04;
      pos.setXYZ(i, bx, waveY, waveZ);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  /** Build a 3D Gallery Artifact / Card Sculpture with Interactive Physical Stages:
      Stage 0: Raw Uncut Material Sheet slides onto platen (`progress: 0 -> 0.10`)
      Stage 1: Heavy Steel Die-Cutter slams down, 4 corner scraps shear & fly off, silhouette emerges (`0.10 -> 0.36`)
      Stage 2: Reciprocating Airbrush sprays colored mist (`0.36 -> 0.58`) + Print Roller typesets Word (`0.58 -> 0.78`)
      Stage 3: Heated Brass Foil Stamp + 24K Gold Shockwave + Optical QC Scan (`0.78 -> 1.00`, settled!) */
  function buildCardSculpture(wordInput, look = {}, rawSpec = null, opts = {}) {
    let word = String(wordInput || 'DREAM').trim() || 'DREAM';
    const instant = !!opts.instant || !!reduce;
    const spec = normalizeCardSpec(rawSpec || draft);
    const st = getCardStyle(spec.style);
    const cr = getCardCarrier(spec.carrier);
    const isRibbon = cr.id === 'ribbon';

    const STAGE_STOPS = [0.10, 0.36, 0.78, 1.0];
    let targetStage = instant ? 3 : (typeof opts.targetStage === 'number' ? Math.max(0, Math.min(3, opts.targetStage)) : 3);
    let maxProgress = STAGE_STOPS[targetStage];

    const root = new THREE.Group();
    root.name = 'gallery-card-sculpture';
    scene.add(root);

    const spinGroup = new THREE.Group();
    root.add(spinGroup);

    const isWide = cr.aspect >= 1.25;
    const cw = isWide ? 768 : 576;
    const ch = isWide ? 512 : 768;

    const frontC = document.createElement('canvas');
    frontC.width = cw; frontC.height = ch;
    const backC = document.createElement('canvas');
    backC.width = cw; backC.height = ch;

    paintCardFace(frontC, word, spec, false, instant ? 1 : 0.18, instant ? 1 : 0, 0.25);
    paintCardFace(backC, word, spec, true, 1, 1, 0.5);

    const frontTex = new THREE.CanvasTexture(frontC);
    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.anisotropy = 4;
    const backTex = new THREE.CanvasTexture(backC);
    backTex.colorSpace = THREE.SRGBColorSpace;
    backTex.anisotropy = 4;

    const W = cr.w, H = cr.h;
    const centerY = H * 0.52 + 0.22;
    const thick = (cr.id === 'orb' ? 0.16 : 0.22) * spec.depth;

    const edgeMat = std({
      color: spec.customColor ? new THREE.Color(spec.customColor).multiplyScalar(0.75) : st.edgeHex,
      roughness: st.roughness,
      metalness: st.metalness,
      envMapIntensity: 1.05
    });
    const frontMat = std({
      map: frontTex,
      roughness: st.roughness,
      metalness: st.metalness * 0.65,
      envMapIntensity: 1.0,
      side: isRibbon ? THREE.FrontSide : THREE.FrontSide,
      emissive: spec.style === 'acrylic' ? new THREE.Color(0x083344) : new THREE.Color(0x000000),
      emissiveIntensity: spec.style === 'acrylic' ? 0.65 : 0
    });
    const backMat = std({
      map: backTex,
      roughness: st.roughness,
      metalness: st.metalness * 0.65,
      envMapIntensity: 0.9
    });

    const ownedGeos = [];
    const artifactBody = new THREE.Group();
    artifactBody.position.set(0, centerY, 0);
    spinGroup.add(artifactBody);

    let ribbonFrontGeo = null, ribbonBackGeo = null, tasselGroup = null;

    if (isRibbon) {
      // True 3D S-Curved Double-Sided Silk Swallowtail Ribbon + Gold Piping Rim + Brass Ribbon Stand!
      ribbonFrontGeo = createCurvedSilkRibbonGeo(W, H, 0.025, false);
      ribbonBackGeo = createCurvedSilkRibbonGeo(W, H, -0.025, true);
      ownedGeos.push(ribbonFrontGeo, ribbonBackGeo);
      const rf = mesh(ribbonFrontGeo, frontMat, artifactBody);
      const rb = mesh(ribbonBackGeo, backMat, artifactBody);
      rb.rotation.y = Math.PI;
      rb.scale.x = -1; // keep matching S-curve phase on reverse side!
      void rf;
      // Twin brass display stanchions cradling the silk ribbon
      for (const sx of [-W * 0.26, W * 0.26]) {
        const rod = mesh(new THREE.CylinderGeometry(0.035, 0.045, centerY * 0.92, 12), M.brass, spinGroup, sx, centerY * 0.46, -0.14);
        ownedGeos.push(rod.geometry);
      }
      const base = mesh(new THREE.BoxGeometry(W * 0.64, 0.10, 0.44), M.walnut, spinGroup, 0, 0.05, -0.12);
      ownedGeos.push(base.geometry);
    } else {
      const cardW = cr.id === 'orb' ? W * 0.62 : W;
      const cardH = cr.id === 'orb' ? H * 0.76 : H;
      const shape = makeArtifactShape(cr.id === 'orb' ? 'card' : cr.id, spec.style, cardW, cardH);

      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: thick,
        bevelEnabled: true,
        bevelThickness: 0.045 * spec.depth,
        bevelSize: 0.042 * spec.depth,
        bevelSegments: 3,
        curveSegments: 24
      });
      extrudeGeo.translate(0, 0, -thick / 2);
      ownedGeos.push(extrudeGeo);
      mesh(extrudeGeo, edgeMat, artifactBody, 0, 0, 0);

      const faceShapeGeo = new THREE.ShapeGeometry(shape, 24);
      {
        const uv = faceShapeGeo.attributes.uv;
        const pos = faceShapeGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          uv.setXY(i, (pos.getX(i) + cardW / 2) / cardW, (pos.getY(i) + cardH / 2) / cardH);
        }
        uv.needsUpdate = true;
      }
      const backShapeGeo = faceShapeGeo.clone();
      ownedGeos.push(faceShapeGeo, backShapeGeo);

      const zCap = thick / 2 + 0.046 * spec.depth;
      mesh(faceShapeGeo, frontMat, artifactBody, 0, 0, zCap);
      const bf = mesh(backShapeGeo, backMat, artifactBody, 0, 0, -zCap);
      bf.rotation.y = Math.PI;

      // Extra 3D Physical Hardware per Specialty Material!
      if (spec.style === 'jade-tassel') {
        // Golden Crown Bail Ring + Swaying Crimson Silk Tassel!
        const bailGeo = new THREE.TorusGeometry(0.24, 0.045, 10, 24);
        ownedGeos.push(bailGeo);
        mesh(bailGeo, M.brass, artifactBody, 0, cardH * 0.50, 0);
        tasselGroup = new THREE.Group();
        tasselGroup.position.set(0, -cardH * 0.48, 0);
        artifactBody.add(tasselGroup);
        const knotGeo = new THREE.SphereGeometry(0.11, 12, 10);
        const plumeGeo = new THREE.CylinderGeometry(0.06, 0.16, 0.68, 14);
        ownedGeos.push(knotGeo, plumeGeo);
        const silkRed = std({ color: 0xb91c1c, roughness: 0.45 });
        mesh(knotGeo, M.brass, tasselGroup, 0, -0.06, 0);
        mesh(plumeGeo, silkRed, tasselGroup, 0, -0.44, 0);
      } else if (spec.style === 'wax-seal') {
        // 3D Raised Wax Intaglio Stamp Ridge Ring!
        const waxRingGeo = new THREE.TorusGeometry(Math.min(cardW, cardH) * 0.38, 0.055, 10, 36);
        ownedGeos.push(waxRingGeo);
        mesh(waxRingGeo, edgeMat, artifactBody, 0, 0, zCap + 0.02);
      } else if (st.fxKind === 'metal') {
        // 4 Raised 3D Precision Metal Rivets on Corners!
        const rivGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.05, 8).rotateX(Math.PI / 2);
        ownedGeos.push(rivGeo);
        for (const [rx, ry] of [[-cardW * 0.36, cardH * 0.36], [cardW * 0.36, cardH * 0.36], [-cardW * 0.36, -cardH * 0.36], [cardW * 0.36, -cardH * 0.36]]) {
          mesh(rivGeo, M.brass, artifactBody, rx, ry, zCap + 0.015);
        }
      }

      // Base Plinth / Crystal Sphere Shell
      if (cr.id === 'stele') {
        const pg = new THREE.BoxGeometry(W * 1.18, 0.28, thick * 2.4);
        ownedGeos.push(pg);
        mesh(pg, M.iron, spinGroup, 0, 0.14, 0);
      } else if (cr.id === 'orb') {
        const sg = new THREE.SphereGeometry(W * 0.56, 28, 20);
        const fg = new THREE.CylinderGeometry(W * 0.28, W * 0.34, 0.24, 24);
        ownedGeos.push(sg, fg);
        mesh(sg, glassMat, spinGroup, 0, centerY, 0);
        mesh(fg, M.brass, spinGroup, 0, 0.12, 0);
      } else {
        const cg = new THREE.BoxGeometry(W * 0.72, 0.12, thick * 1.9 + 0.18);
        ownedGeos.push(cg);
        mesh(cg, M.brass, spinGroup, 0, 0.06, 0);
      }
    }

    /* ── PHYSICAL 4-STAGE BENCH TOOLS: RAW SHEET -> DIE-CUTTER & SCRAPS -> AIRBRUSH & PRINT -> FOIL STAMP (`fxGroup`) ── */
    const fxGroup = new THREE.Group();
    fxGroup.position.set(0, centerY, 0);
    fxGroup.visible = !instant;
    root.add(fxGroup);

    // Pickable bounding box so clicking the 3D card/blank on the bench advances the active step or flips when finished!
    const cardHitGeo = new THREE.BoxGeometry(W * 1.18, H * 1.16, Math.max(0.65, thick * 3.0));
    ownedGeos.push(cardHitGeo);
    const cardHitMesh = mesh(cardHitGeo, new THREE.MeshBasicMaterial({ visible: false }), root, 0, centerY, 0);

    // Stage 0: Uncut Rectangular Raw Material Stock Sheet (visible until Die-Cutter shears at p = 0.21!)
    const rawC = document.createElement('canvas');
    rawC.width = 256; rawC.height = 256;
    paintStyleBackground(rawC.getContext('2d'), 256, 256, spec.style, false, 0.35, 0.3, spec.customColor || '');
    const rawTex = new THREE.CanvasTexture(rawC);
    rawTex.colorSpace = THREE.SRGBColorSpace;
    const rawStockMat = std({
      map: rawTex,
      roughness: Math.min(0.9, st.roughness + 0.15),
      metalness: st.metalness * 0.55
    });
    const rawSheetGeo = new THREE.BoxGeometry(W * 1.18, H * 1.16, Math.max(0.08, thick * 0.65));
    ownedGeos.push(rawSheetGeo);
    const rawSheetMesh = mesh(rawSheetGeo, rawStockMat, fxGroup, 0, 0, 0);
    // Dashed brass crop-marks frame on raw sheet
    const cropFrameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(W * 1.02, H * 1.02, Math.max(0.09, thick * 0.7)));
    ownedGeos.push(cropFrameGeo);
    const cropLineMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.7 });
    const cropLines = new THREE.LineSegments(cropFrameGeo, cropLineMat);
    rawSheetMesh.add(cropLines);

    // Stage 1: Heavy Steel Perimeter Die-Cutter Frame + 4 Sheared Corner Scrap Strips!
    const dieCutHead = new THREE.Group();
    dieCutHead.visible = false;
    fxGroup.add(dieCutHead);
    const dieBladeGeo = new THREE.BoxGeometry(W * 1.08, H * 1.06, 0.18);
    const dieBarGeo = new THREE.CylinderGeometry(0.055, 0.055, W * 1.32, 16).rotateZ(Math.PI / 2);
    ownedGeos.push(dieBladeGeo, dieBarGeo);
    const dieSteelMat = std({ color: 0x334155, roughness: 0.22, metalness: 0.92 });
    mesh(dieBladeGeo, dieSteelMat, dieCutHead, 0, 0, 0.12);
    mesh(dieBarGeo, M.brass, dieCutHead, 0, H * 0.56, 0.24);
    mesh(dieBarGeo, M.brass, dieCutHead, 0, -H * 0.56, 0.24);

    // 4 Physical Corner/Edge Scrap Pieces that shear off and fly away when cut!
    const scrapGeo = new THREE.BoxGeometry(W * 0.34, H * 0.26, 0.05);
    ownedGeos.push(scrapGeo);
    const scraps = [
      { m: mesh(scrapGeo, rawStockMat, fxGroup), ox: -W * 0.48, oy: H * 0.46, vx: -2.4, vy: 1.6, vz: 0.9, rz: 6.5 },
      { m: mesh(scrapGeo, rawStockMat, fxGroup), ox: W * 0.48, oy: H * 0.46, vx: 2.4, vy: 1.7, vz: 0.8, rz: -6.5 },
      { m: mesh(scrapGeo, rawStockMat, fxGroup), ox: -W * 0.48, oy: -H * 0.46, vx: -2.2, vy: 0.7, vz: 1.1, rz: 5.2 },
      { m: mesh(scrapGeo, rawStockMat, fxGroup), ox: W * 0.48, oy: -H * 0.46, vx: 2.2, vy: 0.8, vz: 1.0, rz: -5.2 },
    ];
    for (const sc of scraps) sc.m.visible = false;

    const fxColorHex = spec.customColor ? new THREE.Color(spec.customColor).getHex()
      : st.fxKind === 'silk' ? 0xfacc15
      : st.fxKind === 'metal' ? 0xff9e2c
      : st.fxKind === 'jade' ? 0x6ee7b7
      : st.fxKind === 'wax' ? 0xfb7185
      : new THREE.Color(st.accent).getHex();

    const fxAddMat = new THREE.MeshBasicMaterial({
      color: fxColorHex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const cutRingGeo = new THREE.TorusGeometry(Math.max(W, H) * 0.50, 0.035, 8, 42);
    ownedGeos.push(cutRingGeo);
    const cutRing = mesh(cutRingGeo, fxAddMat, fxGroup, 0, 0, 0.24);

    // Stage 2A: Reciprocating 3D Airbrush Spray Head + Volumetric Pigment Mist Cone!
    const airbrushRig = new THREE.Group();
    airbrushRig.visible = false;
    fxGroup.add(airbrushRig);
    const abBodyGeo = new THREE.CylinderGeometry(0.065, 0.045, 0.48, 16).rotateX(Math.PI / 2);
    const abCupGeo = new THREE.CylinderGeometry(0.11, 0.05, 0.22, 16);
    const sprayConeGeo = new THREE.ConeGeometry(0.56, 1.05, 22, 1, true).rotateX(Math.PI / 2);
    ownedGeos.push(abBodyGeo, abCupGeo, sprayConeGeo);
    mesh(abBodyGeo, dieSteelMat, airbrushRig, 0, 0, 1.15);
    mesh(abCupGeo, M.brass, airbrushRig, 0, 0.16, 1.22);
    const sprayMat = new THREE.MeshBasicMaterial({
      color: spec.customColor || st.accent,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const sprayCone = mesh(sprayConeGeo, sprayMat, airbrushRig, 0, 0, 0.54);

    // Stage 2B: Typography Inkjet / Letterpress Print Roller sweeping top-to-bottom!
    const typeRollerGeo = new THREE.CylinderGeometry(0.095, 0.095, W * 1.16, 20).rotateZ(Math.PI / 2);
    ownedGeos.push(typeRollerGeo);
    const typeRoller = mesh(typeRollerGeo, M.brass, fxGroup, 0, 0, 0.34);
    typeRoller.visible = false;

    // Stage 3: Plunging Heated Brass Intaglio Stamp Die + 24K Gold Foil Shockwave + Optical QC Scan!
    const dieGeo = new THREE.BoxGeometry(W * 0.88, H * 0.84, 0.24);
    const shockGeo = new THREE.TorusGeometry(Math.min(W, H) * 0.45, 0.045, 8, 36);
    const qcBarGeo = new THREE.PlaneGeometry(W * 1.18, 0.22);
    ownedGeos.push(dieGeo, shockGeo, qcBarGeo);
    const stampDie = mesh(dieGeo, M.brass, fxGroup, 0, 0, 1.4);
    stampDie.visible = false;
    const goldShockMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const goldShock = mesh(shockGeo, goldShockMat, fxGroup, 0, 0, 0.24);
    goldShock.visible = false;
    const qcMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const qcBar = mesh(qcBarGeo, qcMat, fxGroup, 0, 0, 0.38);
    qcBar.visible = false;

    // 24-Particle Burst Pool (Mist Droplets / Metal Sparks / Silk Golden Threads / Foil Glints)
    const PART_N = 24;
    const partGeo = st.fxKind === 'silk'
      ? new THREE.BoxGeometry(0.18, 0.022, 0.022)
      : new THREE.SphereGeometry(0.042, 8, 6);
    ownedGeos.push(partGeo);
    const partMesh = new THREE.InstancedMesh(partGeo, fxAddMat, PART_N);
    partMesh.frustumCulled = false;
    fxGroup.add(partMesh);
    const _mx = new THREE.Matrix4(), _pv = new THREE.Vector3(), _pq = new THREE.Quaternion(), _pe = new THREE.Euler(), _ps = new THREE.Vector3();

    const TOTAL_DUR = 3.10;
    let progress = instant ? 1 : 0.002;
    let settled = instant;
    let curStep = instant ? -1 : 0;
    let shearSfxFired = false, spraySfxFired = false, stampSfxFired = false;
    let lastPainted = -1;
    let flipAngle = 0;
    let flipTarget = 0;
    let sVal = 0.1;

    if (!instant) {
      artifactBody.visible = false;
      liveStepIdx = 0;
      updateStepBanner(0, word, st.zh);
    }

    const sculp = {
      root,
      tubes: [],
      fin: { done: true, a: 1 },
      isCardSculpture: true,
      cardSpec: spec,
      pickables: [cardHitMesh],
      onDispose: null,
      onSettled: null,
      get word() { return word; },
      get stage() { return settled ? 3 : targetStage; },
      get progress() { return progress; },
      get pausedAtStage() { return !settled && Math.abs(progress - maxProgress) < 0.004; },
      get craftStep() { return settled || Math.abs(progress - maxProgress) < 0.004 ? -1 : curStep; },
      get s() { return sVal; },
      set s(v) { sVal = v; root.scale.setScalar(v); },
      advanceToStage(stIdx) {
        const clamped = Math.max(0, Math.min(3, Number(stIdx) || 0));
        if (clamped <= targetStage && settled) return false;
        targetStage = Math.max(targetStage, clamped);
        maxProgress = STAGE_STOPS[targetStage];
        if (targetStage < 3) settled = false;
        fxGroup.visible = true;
        return true;
      },
      advanceNextStage() {
        if (settled) return 'settled';
        if (progress < maxProgress - 0.02) {
          // Fast-chain to the next stop if clicked mid-animation
          targetStage = Math.min(3, targetStage + 1);
          maxProgress = STAGE_STOPS[targetStage];
          return 'queued-' + targetStage;
        }
        if (targetStage < 3) {
          targetStage += 1;
          maxProgress = STAGE_STOPS[targetStage];
          return 'stage-' + targetStage;
        }
        return 'settled';
      },
      setWord(nextWord, triggerPrintPass = false) {
        word = String(nextWord || 'DREAM').trim() || 'DREAM';
        if (triggerPrintPass && !settled && targetStage < 2) {
          targetStage = 2;
          maxProgress = STAGE_STOPS[2];
        }
        const tp = settled ? 1 : Math.min(1, Math.max(0.20, (progress - 0.34) / 0.24));
        const sr = settled ? 1 : progress < 0.56 ? 0 : Math.min(1, (progress - 0.56) / 0.20);
        lastPainted = -1;
        paintCardFace(frontC, word, spec, false, tp, sr, 0.52);
        paintCardFace(backC, word, spec, true, 1, 1, 0.5);
        frontTex.needsUpdate = true;
        backTex.needsUpdate = true;
      },
      finish() {
        targetStage = 3;
        maxProgress = 1;
        progress = 1;
        settled = true;
        curStep = -1;
        fxGroup.visible = false;
        rawSheetMesh.visible = false;
        artifactBody.visible = true;
        artifactBody.scale.set(1, 1, 1);
        if (isRibbon) {
          deformSilkRibbonGeo(ribbonFrontGeo, 0, 1);
          deformSilkRibbonGeo(ribbonBackGeo, 0, 1);
        }
        paintCardFace(frontC, word, spec, false, 1, 1, 0.52);
        paintCardFace(backC, word, spec, true, 1, 1, 0.5);
        frontTex.needsUpdate = true;
        backTex.needsUpdate = true;
      },
      allSettled() { return settled; },
      formingLetter() {
        if (settled || Math.abs(progress - maxProgress) < 0.004) return null;
        return new THREE.Vector3(root.position.x, root.position.y + centerY * sVal, root.position.z);
      },
      flip() {
        flipTarget = Math.abs(flipTarget) < 0.1 ? Math.PI : 0;
        if (sfx) sfx.playSwitchClick();
      },
      setFlipped(flag) {
        flipTarget = flag ? Math.PI : 0;
      },
      setCustomColor(hex) {
        const clean = typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toLowerCase() : '';
        if (clean) spec.customColor = clean; else delete spec.customColor;
        edgeMat.color.copy(clean ? new THREE.Color(clean).multiplyScalar(0.75) : new THREE.Color(st.edgeHex));
        sprayMat.color.set(clean || st.accent);
        fxAddMat.color.set(clean || st.accent);
        paintStyleBackground(rawC.getContext('2d'), 256, 256, spec.style, false, 0.35, 0.3, clean);
        rawTex.needsUpdate = true;
        const tp = settled ? 1 : Math.min(1, Math.max(0.20, (progress - 0.34) / 0.24));
        const sr = settled ? 1 : progress < 0.56 ? 0 : Math.min(1, (progress - 0.56) / 0.20);
        lastPainted = -1;
        paintCardFace(frontC, word, spec, false, tp, sr, 0.52);
        paintCardFace(backC, word, spec, true, 1, 1, 0.5);
        frontTex.needsUpdate = true;
        backTex.needsUpdate = true;
      },
      update(dt, time) {
        if (!settled) {
          if (progress < maxProgress) {
            progress = Math.min(maxProgress, progress + dt / TOTAL_DUR);
          }
          const isMoving = progress < maxProgress - 0.002;
          const nextStep = progress <= 0.105 ? 0 : progress <= 0.365 ? 1 : progress <= 0.785 ? 2 : 3;
          if (nextStep !== curStep) {
            curStep = nextStep;
            liveStepIdx = curStep;
            updateStepBanner(curStep, word, st.zh);
          }

          // STAGE 0 (`0 .. 0.10`): Raw Uncut Sheet slides onto platen from rear web feeder
          if (progress <= 0.21) {
            const slideP = Math.min(1, progress / 0.10);
            rawSheetMesh.visible = true;
            rawSheetMesh.position.set(0, (1 - slideP) * 0.35, -(1 - slideP) * 1.45);
            cropLineMat.opacity = 0.45 + 0.35 * Math.sin(time * 6);
            artifactBody.visible = false;
          } else {
            rawSheetMesh.visible = false;
            artifactBody.visible = true;
          }

          // STAGE 1 (`0.10 .. 0.36`): Heavy Steel Die-Cutter Shear + 4 Flying Scrap Strips!
          const inCut = progress > 0.10 && progress < 0.36 && isMoving;
          dieCutHead.visible = inCut;
          cutRing.visible = inCut;
          if (inCut) {
            const pCut = (progress - 0.10) / 0.26;
            if (pCut > 0.35 && !shearSfxFired) {
              shearSfxFired = true;
              if (sfx && sfx.playDieCutShear) sfx.playDieCutShear();
              if (ctx.onStampImpact) ctx.onStampImpact();
            }
            const plunge = Math.sin(pCut * Math.PI);
            dieCutHead.position.set(0, (1 - plunge) * 0.45, 1.35 - plunge * 1.18);
            cutRing.scale.setScalar(0.45 + 0.60 * pCut);
            fxAddMat.opacity = 0.85 * plunge;
          }

          // Animate 4 sheared scrap trimmings flying & tumbling off the platen (`0.21 .. 0.48`)
          const scrapActive = progress >= 0.21 && progress < 0.48;
          for (const sc of scraps) {
            sc.m.visible = scrapActive;
            if (scrapActive) {
              const stT = (progress - 0.21) * 3.1;
              sc.m.position.set(
                sc.ox + sc.vx * stT,
                sc.oy + sc.vy * stT - 4.8 * stT * stT,
                0.08 + sc.vz * stT
              );
              sc.m.rotation.set(stT * 5.0, stT * 3.5, sc.rz * stT);
              sc.m.scale.setScalar(Math.max(0.01, 1 - stT * 0.95));
            }
          }

          if (artifactBody.visible) {
            const appearP = Math.min(1, (progress - 0.20) / 0.14);
            if (isRibbon) {
              deformSilkRibbonGeo(ribbonFrontGeo, time, 0.35 + 0.65 * appearP);
              deformSilkRibbonGeo(ribbonBackGeo, time, 0.35 + 0.65 * appearP);
            } else {
              artifactBody.scale.setScalar(0.84 + 0.16 * appearP);
            }
          }

          // STAGE 2A (`0.36 .. 0.58`): Reciprocating Airbrush Spraying Colored Pigment Mist!
          const inSpray = progress > 0.36 && progress <= 0.58 && isMoving;
          airbrushRig.visible = inSpray;
          if (inSpray) {
            if (!spraySfxFired) {
              spraySfxFired = true;
              if (sfx && sfx.playAirbrushMist) sfx.playAirbrushMist();
            }
            const pSp = (progress - 0.36) / 0.22;
            const sweepX = Math.sin(pSp * Math.PI * 3 - Math.PI / 2) * W * 0.44;
            const sweepY = (0.38 - pSp * 0.76) * H;
            airbrushRig.position.set(sweepX, sweepY, 0.12);
            airbrushRig.rotation.y = Math.cos(pSp * Math.PI * 3) * 0.18;
            sprayMat.opacity = 0.52 + 0.18 * Math.sin(time * 28);
            sprayCone.scale.set(0.85 + 0.2 * Math.sin(time * 22), 1, 0.85 + 0.2 * Math.cos(time * 22));
            fxAddMat.opacity = 0.78;
          } else {
            sprayMat.opacity = 0;
          }

          // STAGE 2B (`0.58 .. 0.78`): Typography Roller Imprinting Word, Tag & Subtitle!
          const inType = progress > 0.58 && progress < 0.78 && isMoving;
          typeRoller.visible = inType;
          if (inType) {
            const pTy = (progress - 0.58) / 0.20;
            typeRoller.position.set(0, (0.50 - pTy * 1.0) * H, 0.28);
            typeRoller.rotation.x = time * 18;
            fxAddMat.opacity = 0.55;
          }

          // STAGE 3 (`0.78 .. 1.00`): Heated Brass Foil Stamp + 24K Gold Shockwave + Optical QC Scan!
          const inStamp = progress > 0.78 && progress < 0.92 && isMoving;
          stampDie.visible = inStamp;
          goldShock.visible = inStamp;
          if (inStamp) {
            const pSt = (progress - 0.78) / 0.14;
            if (!stampSfxFired) {
              stampSfxFired = true;
              if (sfx && sfx.playCraftStep) sfx.playCraftStep(2);
              if (ctx.onStampImpact) ctx.onStampImpact();
            }
            const plunge = Math.sin(pSt * Math.PI);
            stampDie.position.z = 1.62 - plunge * 1.30;
            goldShock.scale.setScalar(0.35 + pSt * 1.55);
            goldShockMat.opacity = 0.92 * (1 - pSt);
          }

          const inQc = progress >= 0.90 && progress < 1.0 && isMoving;
          qcBar.visible = inQc;
          if (inQc) {
            const pQc = (progress - 0.90) / 0.10;
            qcBar.position.y = (0.52 - pQc * 1.04) * H;
            qcMat.opacity = 0.88 * Math.sin(pQc * Math.PI);
          }

          // Update 24 Mist / Spark / Foil Particles only while a stage is actively moving!
          if (isMoving && progress > 0.12) {
            for (let i = 0; i < PART_N; i++) {
              const a = (i / PART_N) * Math.PI * 2 + time * 6.2;
              const r = (0.24 + ((progress * 4.0 + i * 0.09) % 1) * 0.62) * Math.max(W, H) * 0.48;
              _pv.set(Math.cos(a) * r, Math.sin(a) * r * 0.75, 0.26 + Math.sin(time * 9 + i) * 0.18);
              _pe.set(0, 0, a);
              _pq.setFromEuler(_pe);
              _mx.compose(_pv, _pq, _ps.setScalar(0.55 + 0.45 * Math.sin(time * 16 + i)));
              partMesh.setMatrixAt(i, _mx);
            }
          } else {
            for (let i = 0; i < PART_N; i++) {
              _mx.makeScale(0.0001, 0.0001, 0.0001);
              partMesh.setMatrixAt(i, _mx);
            }
          }
          partMesh.instanceMatrix.needsUpdate = true;

          // Progressive Canvas Texture Imprint synced to Airbrush (`0.36..0.58`) & Typography (`0.58..0.78`)!
          if (Math.abs(progress - lastPainted) > 0.024 || Math.abs(progress - maxProgress) < 0.004) {
            lastPainted = progress;
            const texProg = progress <= 0.36 ? 0.20 : Math.min(1, 0.20 + ((progress - 0.36) / 0.22) * 0.80);
            const stampRev = progress <= 0.57 ? 0 : Math.min(1, (progress - 0.57) / 0.20);
            const sheen = progress > 0.88 ? (progress - 0.88) / 0.12 : 0.25;
            paintCardFace(frontC, word, spec, false, texProg, stampRev, sheen);
            frontTex.needsUpdate = true;
          }

          if (progress >= 0.999) {
            settled = true;
            curStep = -1;
            liveStepIdx = -1;
            fxGroup.visible = false;
            rawSheetMesh.visible = false;
            artifactBody.visible = true;
            paintCardFace(frontC, word, spec, false, 1, 1, 0.52);
            frontTex.needsUpdate = true;
            if (sfx && sfx.playCraftStep) sfx.playCraftStep(3);
            updateStepBanner(-1, word, st.zh);
            if (sculp.onSettled) {
              const fn = sculp.onSettled;
              sculp.onSettled = null;
              fn(sculp);
            }
          }
        }

        // Continuous subtle 3D silk wave on ribbon & tassel sway on jade pendant!
        if (!reduce) {
          if (isRibbon && artifactBody.visible) {
            deformSilkRibbonGeo(ribbonFrontGeo, time, 1);
            deformSilkRibbonGeo(ribbonBackGeo, time, 1);
          }
          if (tasselGroup && artifactBody.visible) {
            tasselGroup.rotation.z = Math.sin(time * 2.4) * 0.12;
          }
        }

        // Smooth springy 180° flip + showcase sway
        const diff = flipTarget - flipAngle;
        if (Math.abs(diff) > 0.002) {
          flipAngle += diff * Math.min(1, dt * 10);
        } else {
          flipAngle = flipTarget;
        }
        const showcaseYaw = reduce ? 0 : Math.sin(time * 1.4) * 0.045;
        spinGroup.rotation.y = flipAngle + showcaseYaw;
      },
      dispose() {
        frontTex.dispose();
        backTex.dispose();
        rawTex.dispose();
        for (const g of ownedGeos) g.dispose();
        frontMat.dispose();
        backMat.dispose();
        edgeMat.dispose();
        rawStockMat.dispose();
        cropLineMat.dispose();
        dieSteelMat.dispose();
        sprayMat.dispose();
        fxAddMat.dispose();
        goldShockMat.dispose();
        qcMat.dispose();
        root.removeFromParent();
        if (sculp.onDispose) sculp.onDispose(sculp);
      }
    };
    sculp.s = 0.1;
    root.traverse(o => { o.userData.noNav = true; });
    return sculp;
  }

  function updateStepBanner(stepIdx, word, styleZh) {
    const bar = document.getElementById('csStepBar');
    if (!bar) return;
    const pills = bar.querySelectorAll('[data-cstep]');
    pills.forEach(p => {
      const idx = Number(p.dataset.cstep);
      p.classList.toggle('on', idx === stepIdx);
      p.classList.toggle('done', stepIdx === -1 ? false : idx < stepIdx);
    });
    const status = bar.querySelector('.cs-step-status');
    if (status) {
      status.textContent = stepIdx >= 0
        ? `正在锻造「${word}」(${styleZh}) · ${CRAFT_STEPS[stepIdx].zh}`
        : `四步精工就绪：裁切 → 肌理织造/铣削 → 重压烫金 → 流光质检`;
    }
  }

  /* ---- Render the integrated #pCards panel in the Workshop HUD ---- */
  function renderPanel(force = false) {
    const el = $('pCards');
    if (!el || el.hidden) return;
    if (!force && document.activeElement && el.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
    el.replaceChildren();

    const activeList = ctx.activeList();
    const listEntries = activeList ? activeList.entries : [];

    // 1. Header & Switch-to-Card-Press Action
    const head = h('div', { class: 'card-studio-head' },
      h('div', {},
        h('div', { class: 'cs-kicker' }, 'GALLERY ARTIFACT FORGE · 藏品与制卡精工线'),
        h('div', { class: 'cs-sub' }, '支持丝带锦缎、锻金/拉丝/流银金属卡、羊脂玉佩、火漆印章等 14 种材质 × 6 种立体形态四步精工锻造。')
      ),
      h('button', {
        class: 'sbtn primary',
        type: 'button',
        onclick: () => {
          ctx.switchToCardRig();
          previewOnBench(true);
        }
      }, '⚙ 切换制卡机')
    );
    el.append(head);

    // Live 4-Step Fabrication Progress Strip
    const stepBar = h('div', { id: 'csStepBar', class: 'cs-step-bar' },
      h('div', { class: 'cs-step-row' },
        ...CRAFT_STEPS.map(st => h('span', {
          class: 'cs-step-pill' + (liveStepIdx === st.index ? ' on' : ''),
          'data-cstep': String(st.index)
        }, st.zh))
      ),
      h('div', { class: 'cs-step-status' }, '四步精工就绪：裁切 → 肌理织造/铣削 → 重压烫金 → 流光质检')
    );
    el.append(stepBar);

    // Quick Specialty Archetype Chips (丝带卡片 · 金属卡片 · 羊脂玉佩 · 火漆印章…)
    const presetRow = h('div', { class: 'cs-chips', style: 'margin-top:8px' });
    for (const pr of QUICK_PRESETS) {
      const on = draft.style === pr.style && draft.carrier === pr.carrier;
      presetRow.append(h('button', {
        type: 'button',
        class: 'cs-chip' + (on ? ' on' : ''),
        onclick: () => {
          draft.style = pr.style;
          draft.carrier = pr.carrier;
          draft.tag = pr.tag;
          draft.customColor = '';
          previewOnBench(true);
          renderPanel(true);
        }
      }, pr.label));
    }
    el.append(h('div', { class: 'cs-sec-lbl' }, '一键特制藏品配方 · SIGNATURE ARTIFACT PRESETS'), presetRow);

    // 2. Quick Word Picker from Active List + Custom Title / Meaning / Tag inputs
    if (listEntries.length) {
      const chips = h('div', { class: 'cs-chips' });
      listEntries.slice(0, 12).forEach(entry => {
        const on = draft.word.toUpperCase() === entry.text.toUpperCase();
        chips.append(h('button', {
          type: 'button',
          class: 'cs-chip' + (on ? ' on' : ''),
          onclick: () => {
            draft.word = entry.text;
            draft.subtitle = suggestSubtitle(entry.text);
            if (activeList) draft.tag = activeList.title.slice(0, 16).toUpperCase();
            previewOnBench(true);
            renderPanel(true);
          }
        }, entry.text));
      });
      el.append(h('div', { class: 'cs-sec-lbl' }, `当前词单选词 · ${activeList.title}`), chips);
    }

    const formRow = h('div', { class: 'cs-form-grid' },
      h('label', { class: 'cs-field' },
        h('span', {}, '正面主词 · WORD'),
        h('input', {
          type: 'text',
          maxLength: 18,
          value: draft.word,
          oninput: e => {
            draft.word = e.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, '').slice(0, 16) || 'DREAM';
          },
          onchange: () => previewOnBench(true)
        })
      ),
      h('label', { class: 'cs-field' },
        h('span', {}, '角标标签 · TAG'),
        h('input', {
          type: 'text',
          maxLength: 20,
          value: draft.tag,
          oninput: e => { draft.tag = e.target.value.slice(0, 20); },
          onchange: () => previewOnBench(false)
        })
      ),
      h('label', { class: 'cs-field full' },
        h('span', {}, '副标题 / 背面释义 · SUBTITLE & REVERSE NOTE'),
        h('input', {
          type: 'text',
          maxLength: 60,
          value: draft.subtitle,
          oninput: e => { draft.subtitle = e.target.value.slice(0, 60); },
          onchange: () => previewOnBench(false)
        })
      )
    );
    el.append(formRow);

    // 3. 14 Signature Gallery Card & Artifact Materials
    el.append(h('div', { class: 'cs-sec-lbl' }, '14 款画廊藏品材质 · GALLERY ARTIFACT MATERIALS'));
    const styleGrid = h('div', { class: 'cs-style-grid' });
    for (const st of GALLERY_CARD_STYLES) {
      const on = draft.style === st.id;
      const sw = h('button', {
        type: 'button',
        class: 'cs-style-btn' + (on ? ' on' : ''),
        onclick: () => {
          draft.style = st.id;
          draft.customColor = '';
          if (st.preferredCarrier) draft.carrier = st.preferredCarrier;
          previewOnBench(true);
          renderPanel(true);
        }
      },
        h('span', { class: 'cs-dot', style: `background:${st.accent}` }),
        h('span', { class: 'cs-st-zh' }, st.zh),
        h('span', { class: 'cs-st-en' }, st.en)
      );
      styleGrid.append(sw);
    }
    el.append(styleGrid);

    // 4. 6 3D Carrier Silhouettes + Thickness + Flip
    el.append(h('div', { class: 'cs-sec-lbl' }, '立体载体形态与厚度 · 3D CARRIER & DEPTH'));
    const carrierRow = h('div', { class: 'cs-carrier-grid' });
    for (const cr of GALLERY_CARD_CARRIERS) {
      const on = draft.carrier === cr.id;
      carrierRow.append(h('button', {
        type: 'button',
        class: 'cs-carrier-btn' + (on ? ' on' : ''),
        onclick: () => {
          draft.carrier = cr.id;
          previewOnBench(true);
          renderPanel(true);
        }
      }, `${cr.zh} · ${cr.en}`));
    }
    el.append(carrierRow);

    const depthRow = h('div', { class: 'cs-depth-row' },
      h('span', { class: 'cs-depth-lbl' }, `板材厚度 ${draft.depth.toFixed(2)}×`),
      h('input', {
        type: 'range',
        min: '0.7',
        max: '2.6',
        step: '0.05',
        value: String(draft.depth),
        oninput: e => {
          draft.depth = parseFloat(e.target.value) || 1.4;
          const lbl = depthRow.querySelector('.cs-depth-lbl');
          if (lbl) lbl.textContent = `板材厚度 ${draft.depth.toFixed(2)}×`;
        },
        onchange: () => previewOnBench(false)
      }),
      h('button', {
        type: 'button',
        class: 'sbtn',
        onclick: () => {
          draft.flipped = !draft.flipped;
          ctx.flipBenchCard();
        }
      }, '↻ 翻转正反面')
    );
    el.append(depthRow);

    // 5. Production Actions: 4-Step Forge Preview / Forge & Pack to Shelf / Batch Forge List
    const actRow = h('div', { class: 'cs-actions' },
      h('button', {
        type: 'button',
        class: 'sbtn primary',
        onclick: () => {
          previewOnBench(true);
        }
      }, '🔨 四步精工试制'),
      h('button', {
        type: 'button',
        class: 'sbtn primary',
        onclick: () => {
          ctx.pressAndPackCard({ ...draft });
        }
      }, '📦 精工锻造并上架'),
      activeList && listEntries.length ? h('button', {
        type: 'button',
        class: 'sbtn',
        onclick: () => {
          const count = ctx.batchPressActiveList({ ...draft });
          if (count > 0) renderPanel();
        }
      }, `🗂 整单批量锻造 (${listEntries.length})`) : null
    );
    el.append(actRow);
  }

  function previewOnBench(announce = false, targetStage = 3) {
    ctx.pressCardOnBench({ ...draft }, announce, targetStage);
  }

  function setCustomColor(hex) {
    draft.customColor = typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toLowerCase() : '';
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     3D SKEUOMORPHIC WORKBENCH SAMPLE SELECTOR + DIE WHEEL + 4-STAGE PRESS BAR
     · Left-Front Console (`x = -0.78, z = 0.36`): 14 Real 3D Beveled Material
       Sample Plates in a CoverFlow / Tailor's Swatch Fan (drag/swipe left-right
       or click paddles!) + 6-Carrier Brass Die-Cutter Wheel.
     · Central Platen Lip (`x = PLAT.x, z = 0.065`): 4 Tactile Brass Step Levers
       (`① 选材上料`, `② 模具裁切`, `③ 喷绘印字`, `④ 烫金上架`).
     ═══════════════════════════════════════════════════════════════════════════ */
  const bench3D = (() => {
    const topY = ctx.TOP_Y ?? 0.78;
    const platX = ctx.PLAT ? ctx.PLAT.x : 0.12;
    const mkBox = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const mkCyl = (r, h, s = 18) => new THREE.CylinderGeometry(r, r, h, s);

    function makePlateTex(w, h, drawFn) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      drawFn(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    }

    // 1. SAMPLE SWATCH ARCHIVE & DIE-WHEEL STATION (`x = -0.78, y = topY, z = 0.36`)
    const sampleRoot = new THREE.Group();
    sampleRoot.position.set(-0.78, topY, 0.36);
    sampleRoot.rotation.y = 0.20;
    scene.add(sampleRoot);

    mesh(mkBox(0.58, 0.024, 0.32), M.walnut, sampleRoot, 0, 0.012, 0);
    mesh(mkBox(0.60, 0.012, 0.34), M.brass, sampleRoot, 0, 0.006, 0);

    const frontPlaqueTex = makePlateTex(512, 56, (g, w, h) => {
      g.fillStyle = '#8b6520'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#3a2408'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
      g.fillStyle = '#1d1103'; g.font = '700 21px "PingFang SC", ui-monospace, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('SAMPLE ARCHIVE · 左右拨动小样选材', w / 2, h / 2 + 1);
    });
    mesh(new THREE.PlaneGeometry(0.46, 0.046), std({ map: frontPlaqueTex, roughness: 0.36, metalness: 0.68 }), sampleRoot, -0.03, 0.026, 0.161, -0.25);

    // Pop-up hinged cradle holding the 14 physical sample swatches
    const fanCradle = new THREE.Group();
    fanCradle.position.set(-0.065, 0.026, -0.01);
    sampleRoot.add(fanCradle);

    // Curved brass swatch rail & side stanchions
    mesh(new THREE.TorusGeometry(0.165, 0.007, 8, 32, Math.PI), M.brass, fanCradle, 0, 0.01, -0.02);
    for (const [px, dir, lbl] of [[-0.195, -1, '◀'], [0.195, 1, '▶']]) {
      const pad = new THREE.Group();
      pad.position.set(px, 0.055, 0.045);
      fanCradle.add(pad);
      mesh(mkCyl(0.024, 0.022, 18).rotateX(Math.PI / 2), M.brass, pad);
      const pTex = makePlateTex(96, 96, (g, w, h) => {
        g.fillStyle = '#1f1610'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#eab308'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
        g.fillStyle = '#fde68a'; g.font = '700 48px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(lbl, w / 2, h / 2 + 2);
      });
      mesh(mkCyl(0.020, 0.025, 18).rotateX(Math.PI / 2), std({ map: pTex, roughness: 0.35 }), pad, 0, 0, 0.003);
      const pHit = mesh(mkCyl(0.038, 0.05, 12).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ visible: false }), pad);
      pHit.userData.swatchStep = dir;
      pad.userData.dir = dir;
    }

    // Build 14 Real 3D Beveled Sample Swatch Plates!
    const swatchGeo = mkBox(0.106, 0.152, 0.010);
    const grommetGeo = new THREE.TorusGeometry(0.011, 0.003, 6, 16);
    const swatchCards = [];
    const pickables = [];

    // Collect paddle hits
    fanCradle.traverse(o => { if (o.userData && o.userData.swatchStep) pickables.push(o); });

    GALLERY_CARD_STYLES.forEach((st, idx) => {
      const holder = new THREE.Group();
      fanCradle.add(holder);

      const swTex = makePlateTex(192, 272, (g, w, h) => {
        paintStyleBackground(g, w, h, st.id, false, 1, 0.54, '');
        // Top brass index header
        g.fillStyle = 'rgba(15, 10, 6, 0.76)';
        g.fillRect(0, 0, w, 40);
        g.fillStyle = '#fde68a';
        g.font = '700 17px ui-monospace, Menlo, monospace';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(`SAMPLE ${String(idx + 1).padStart(2, '0')}`, w / 2, 21);
        // Large tactile center glyph preview
        g.fillStyle = 'rgba(255,255,255,0.92)';
        g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 8;
        g.font = '800 56px Georgia, serif';
        g.fillText('Aa', w / 2, h * 0.46);
        g.shadowBlur = 0;
        // Bottom engraved label band
        g.fillStyle = 'rgba(14, 9, 6, 0.86)';
        g.fillRect(0, h - 68, w, 68);
        g.strokeStyle = st.accent; g.lineWidth = 3;
        g.beginPath(); g.moveTo(12, h - 68); g.lineTo(w - 12, h - 68); g.stroke();
        g.fillStyle = '#fff8eb';
        g.font = '700 22px "PingFang SC", sans-serif';
        g.fillText(st.zh, w / 2, h - 42);
        g.fillStyle = st.accent;
        g.font = '600 14px ui-monospace, Menlo, monospace';
        g.fillText(st.en.toUpperCase().slice(0, 14), w / 2, h - 17);
      });

      const faceMat = std({
        map: swTex,
        roughness: st.roughness,
        metalness: st.metalness * 0.72,
        emissive: new THREE.Color(st.accent),
        emissiveIntensity: 0.05
      });
      const sideMat = std({ color: st.edgeHex, roughness: st.roughness, metalness: st.metalness });
      const tile = new THREE.Mesh(swatchGeo, [sideMat, sideMat, sideMat, sideMat, faceMat, sideMat]);
      tile.position.set(0, 0.082, 0);
      tile.castShadow = true;
      holder.add(tile);
      mesh(grommetGeo, M.brass, holder, 0, 0.158, 0);

      const hit = mesh(mkBox(0.116, 0.168, 0.032), new THREE.MeshBasicMaterial({ visible: false }), holder, 0, 0.084, 0);
      hit.userData.swatchIdx = idx;
      hit.userData.swatchDrag = true;
      pickables.push(hit);

      swatchCards.push({ st, idx, holder, tile, faceMat, hit });
    });

    // Wide drag-swipe sensor over the swatch fan for effortless finger/mouse flicking
    const dragZone = mesh(mkBox(0.38, 0.22, 0.09), new THREE.MeshBasicMaterial({ visible: false }), fanCradle, 0, 0.09, 0.03);
    dragZone.userData.swatchDrag = true;
    pickables.push(dragZone);

    // 6-Carrier Brass Die-Template Wheel on Right Side of Sample Tray (`x = +0.205`)
    const diePod = new THREE.Group();
    diePod.position.set(0.205, 0.032, 0.01);
    diePod.rotation.x = 0.35;
    sampleRoot.add(diePod);
    mesh(mkCyl(0.068, 0.016, 24), M.iron, diePod, 0, 0, 0);
    const dieWheel = new THREE.Group();
    dieWheel.position.set(0, 0.014, 0);
    diePod.add(dieWheel);
    mesh(mkCyl(0.058, 0.010, 24), M.brass, dieWheel);
    GALLERY_CARD_CARRIERS.forEach((cr, ci) => {
      const a = (ci / 6) * Math.PI * 2;
      const sx = Math.cos(a) * 0.038, sz = Math.sin(a) * 0.038;
      const miniGeo = cr.id === 'orb' ? new THREE.SphereGeometry(0.011, 10, 8)
        : cr.id === 'ribbon' ? mkBox(0.024, 0.006, 0.011)
        : mkBox(0.016, 0.007, 0.020);
      mesh(miniGeo, ci % 2 ? M.copper : M.steel, dieWheel, sx, 0.008, sz, 0, -a);
    });
    const dieHit = mesh(mkCyl(0.074, 0.05, 16), new THREE.MeshBasicMaterial({ visible: false }), diePod, 0, 0.018, 0);
    dieHit.userData.dieCycle = true;
    pickables.push(dieHit);

    // 2. FRONT-PLATEN 4-STAGE PHYSICAL LEVER BAR (`x = platX, y = topY + 0.024, z = 0.065`)
    const stageBar = new THREE.Group();
    stageBar.position.set(platX, topY + 0.024, 0.065);
    scene.add(stageBar);

    const stageDeck = new THREE.Group();
    stageDeck.rotation.x = 0.42;
    stageBar.add(stageDeck);
    mesh(mkBox(0.84, 0.026, 0.115), M.iron, stageDeck, 0, 0, 0);
    mesh(mkBox(0.86, 0.010, 0.125), M.brass, stageDeck, 0, -0.008, 0);

    const STAGE_BTNS = [
      { idx: 0, zh: '① 选材上料', en: 'STOCK',  col: 0xf59e0b },
      { idx: 1, zh: '② 模具裁切', en: 'DIE-CUT', col: 0xff4d2a },
      { idx: 2, zh: '③ 喷绘印字', en: 'SPRAY',   col: 0x38bdf8 },
      { idx: 3, zh: '④ 烫金上架', en: 'STAMP',   col: 0x2dd48f },
    ];
    const stageControls = [];
    STAGE_BTNS.forEach((sb, i) => {
      const bx = (i - 1.5) * 0.20;
      const g = new THREE.Group();
      g.position.set(bx, 0.014, 0);
      stageDeck.add(g);

      const pTex = makePlateTex(192, 88, (ctx2, w, h) => {
        ctx2.fillStyle = '#1b140e'; ctx2.fillRect(0, 0, w, h);
        ctx2.strokeStyle = '#c9a24a'; ctx2.lineWidth = 4; ctx2.strokeRect(3, 3, w - 6, h - 6);
        ctx2.fillStyle = '#fff5e0'; ctx2.font = '700 24px "PingFang SC", sans-serif';
        ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
        ctx2.fillText(sb.zh, w / 2, 32);
        ctx2.fillStyle = '#d4af37'; ctx2.font = '700 16px ui-monospace, Menlo, monospace';
        ctx2.fillText(sb.en, w / 2, 65);
      });
      mesh(new THREE.PlaneGeometry(0.175, 0.076), std({ map: pTex, roughness: 0.35 }), g, 0, 0.002, 0.012, -Math.PI / 2);

      // Mini tactile brass lever & jewel LED at top of each stage slot
      const ledMat = std({ color: sb.col, emissive: sb.col, emissiveIntensity: 0.15, roughness: 0.2 });
      mesh(new THREE.SphereGeometry(0.010, 10, 8), ledMat, g, -0.068, 0.008, -0.036);
      const leverArm = new THREE.Group();
      leverArm.position.set(0.062, 0.008, -0.034);
      g.add(leverArm);
      mesh(mkCyl(0.004, 0.038, 8), M.steel, leverArm, 0, 0.018, 0);
      mesh(new THREE.SphereGeometry(0.011, 10, 8), M.brass, leverArm, 0, 0.038, 0);

      const hit = mesh(mkBox(0.19, 0.06, 0.115), new THREE.MeshBasicMaterial({ visible: false }), g, 0, 0.018, 0);
      hit.userData.cardStageBtn = sb.idx;
      pickables.push(hit);

      stageControls.push({ sb, ledMat, leverArm, hit, kick: 0 });
    });

    const N = GALLERY_CARD_STYLES.length;
    let fanPos = Math.max(0, GALLERY_CARD_STYLES.findIndex(s => s.id === draft.style));
    let fanVel = 0;
    let targetFan = fanPos;
    let dragState = null;
    let lastRiffleIdx = Math.round(fanPos);
    let fanOpen = 0, barOpen = 0, dieRot = 0;

    function wrapDelta(a, b, mod) {
      let d = ((a - b) % mod + mod) % mod;
      if (d > mod / 2) d -= mod;
      return d;
    }

    function commitSampleIndex(rawIdx, announce = true) {
      const normIdx = ((Math.round(rawIdx) % N) + N) % N;
      targetFan = normIdx;
      const st = GALLERY_CARD_STYLES[normIdx];
      const changed = draft.style !== st.id;
      draft.style = st.id;
      draft.customColor = '';
      if (st.preferredCarrier) draft.carrier = st.preferredCarrier;
      draft.tag = st.en.toUpperCase().slice(0, 16);
      if (ctx.getMode && ctx.getMode() !== 'card') ctx.switchToCardRig();
      if (ctx.onSubOptionChange) ctx.onSubOptionChange(st.accent, normIdx);
      // Load Stage 0 Raw Uncut Sheet onto the platen ready for interactive cutting!
      ctx.pressCardOnBench({ ...draft }, false, 0);
      renderPanel(true);
      if (announce && changed) {
        notice(`已选材质小样：「${st.zh}」(${ getCardCarrier(draft.carrier).zh }) · 请点击台面「② 模具裁切」开始制作`);
      }
      return st;
    }

    function stepSample(delta) {
      if (sfx && sfx.playSwatchRiffle) sfx.playSwatchRiffle();
      commitSampleIndex(targetFan + delta, true);
    }

    function cycleDieCarrier() {
      if (ctx.getMode && ctx.getMode() !== 'card') ctx.switchToCardRig();
      const ci = GALLERY_CARD_CARRIERS.findIndex(c => c.id === draft.carrier);
      const next = GALLERY_CARD_CARRIERS[(ci + 1) % GALLERY_CARD_CARRIERS.length];
      draft.carrier = next.id;
      if (sfx) sfx.playSwitchClick();
      const st = getCardStyle(draft.style);
      if (ctx.onSubOptionChange) ctx.onSubOptionChange(st.accent, ci + 1);
      ctx.pressCardOnBench({ ...draft }, false, 0);
      renderPanel(true);
      notice(`已切换裁切模具：「${next.zh} · ${next.en}」· 点击「② 模具裁切」冲压成型`);
    }

    function triggerStageButton(stIdx) {
      if (ctx.getMode && ctx.getMode() !== 'card') ctx.switchToCardRig();
      const ctlObj = stageControls[stIdx];
      if (ctlObj) ctlObj.kick = 1;
      if (ctx.onStageAction) ctx.onStageAction(stIdx);
    }

    function startDrag(clientX, hitObj) {
      if (ctx.getMode && ctx.getMode() !== 'card') {
        ctx.switchToCardRig();
        ctx.pressCardOnBench({ ...draft }, false, 0);
        return true;
      }
      dragState = {
        startX: clientX,
        lastX: clientX,
        startFan: fanPos,
        moved: false,
        clickedSwatchIdx: hitObj && typeof hitObj.userData.swatchIdx === 'number' ? hitObj.userData.swatchIdx : null
      };
      return true;
    }

    function moveDrag(clientX) {
      if (!dragState) return false;
      const dx = clientX - dragState.startX;
      if (Math.abs(dx) > 6) dragState.moved = true;
      if (dragState.moved) {
        // Dragging right pulls left-hand samples to center (`-dx / 54`)
        fanPos = ((dragState.startFan - dx / 54) % N + N) % N;
        targetFan = fanPos;
        const curRound = ((Math.round(fanPos) % N) + N) % N;
        if (curRound !== lastRiffleIdx) {
          lastRiffleIdx = curRound;
          if (sfx && sfx.playSwatchRiffle) sfx.playSwatchRiffle();
        }
      }
      dragState.lastX = clientX;
      return dragState.moved;
    }

    function endDrag() {
      if (!dragState) return false;
      const st = dragState;
      dragState = null;
      if (st.moved) {
        commitSampleIndex(fanPos, true);
      } else if (st.clickedSwatchIdx !== null) {
        if (sfx && sfx.playSwatchRiffle) sfx.playSwatchRiffle();
        commitSampleIndex(st.clickedSwatchIdx, true);
      }
      return true;
    }

    sampleRoot.traverse(o => { o.userData.noNav = true; });
    stageBar.traverse(o => { o.userData.noNav = true; });

    return {
      sampleRoot,
      stageBar,
      swatchCards,
      stageControls,
      pickables,
      stepSample,
      commitSampleIndex,
      cycleDieCarrier,
      triggerStageButton,
      startDrag,
      moveDrag,
      endDrag,
      get isDragging() { return !!dragState; },
      syncFromDraft() {
        const idx = GALLERY_CARD_STYLES.findIndex(s => s.id === draft.style);
        if (idx >= 0) targetFan = idx;
      },
      update(dt, time, isCardMode, activeCardSculp) {
        const wantFan = isCardMode ? 1 : 0.16;
        fanOpen += (wantFan - fanOpen) * (1 - Math.exp(-dt * 9));
        fanCradle.scale.set(1, Math.max(0.18, fanOpen), 1);
        fanCradle.rotation.x = -1.15 * (1 - fanOpen) + 0.14 * fanOpen;

        const wantBar = isCardMode ? 1 : 0;
        barOpen += (wantBar - barOpen) * (1 - Math.exp(-dt * 10));
        stageBar.visible = barOpen > 0.02;
        stageBar.scale.set(1, Math.max(0.01, barOpen), Math.max(0.01, barOpen));

        // Smooth modular CoverFlow spring detent
        if (!dragState) {
          const d = wrapDelta(targetFan, fanPos, N);
          const f = d * 140 - fanVel * 16;
          fanVel += f * dt;
          fanPos = ((fanPos + fanVel * dt) % N + N) % N;
          if (Math.abs(d) < 0.003 && Math.abs(fanVel) < 0.02) {
            fanPos = ((targetFan % N) + N) % N;
            fanVel = 0;
          }
        }

        swatchCards.forEach(sc => {
          const d = wrapDelta(sc.idx, fanPos, N);
          const absD = Math.abs(d);
          sc.holder.visible = absD < 3.45;
          if (!sc.holder.visible) return;
          const focus = Math.max(0, 1 - absD);
          sc.holder.position.set(
            d * 0.048 + Math.sign(d) * Math.min(absD, 1) * 0.014,
            0.008 + focus * 0.024 - absD * 0.004,
            0.054 - absD * 0.022
          );
          sc.holder.rotation.set(
            -0.08 * (1 - focus),
            -d * 0.34,
            -d * 0.09
          );
          const s = 0.82 + focus * 0.28;
          sc.holder.scale.setScalar(s);
          sc.faceMat.emissiveIntensity = focus > 0.6 ? 0.24 + 0.08 * Math.sin(time * 4) : 0.03;
        });

        // Die wheel target angle from carrier
        const ci = Math.max(0, GALLERY_CARD_CARRIERS.findIndex(c => c.id === draft.carrier));
        const wantDie = -(ci / 6) * Math.PI * 2;
        dieRot += wrapDelta(wantDie, dieRot, Math.PI * 2) * (1 - Math.exp(-dt * 12));
        dieWheel.rotation.y = dieRot;

        // Stage bar LEDs & lever kicks
        const curSt = activeCardSculp ? (activeCardSculp.allSettled() ? 3 : activeCardSculp.stage) : -1;
        stageControls.forEach((sc, idx) => {
          sc.kick *= Math.exp(-dt * 7);
          const isDone = curSt >= idx;
          const isNext = curSt + 1 === idx || (curSt === 3 && idx === 3);
          sc.leverArm.rotation.x = -0.35 + sc.kick * 0.85 + (isDone ? 0.25 : 0);
          sc.ledMat.emissiveIntensity = isDone ? 1.15 : isNext ? 0.65 + 0.45 * Math.sin(time * 6) : 0.12;
        });
      }
    };
  })();

  return {
    draft,
    bench3D,
    buildCardSculpture,
    render: renderPanel,
    previewOnBench,
    setCustomColor
  };
}
