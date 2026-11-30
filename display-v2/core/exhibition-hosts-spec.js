/**
 * Minest Universal Display System V2 — Layer 3: 12 Underlying Exhibition Host Systems & Spatial Structures
 *
 * Principle:
 *  Layer 3 is NOT a background color or lighting tint! Each Exhibition Host System defines:
 *   1. Underlying architectural geometry & kinetic spatial structure (built in `render/exhibition-hosts.js`)
 *   2. Dedicated structural berths (`singleBerth` & `trioBerths`) with exact `[x, y, z, rotY]` docking transforms
 *      so Display Structures mount onto real stages, wall-bays, emitter nodes, floating decks, or sky islands!
 *   3. Native Subsystem Bridge (`nativeBridge`) for direct live integration with Minest's standalone host workbenches
 *      (such as `ec6-board-2` Kanban Studio and `holo-lab-2` Holo Console MK II).
 */

export const EXHIBITION_HOST_SYSTEMS = [
  {
    id: 'kanban-studio',
    no: '01',
    name: '研习看板工坊',
    en: 'Kanban Pinboard Studio',
    icon: '📌',
    statusBadge: '已接入原生看板',
    category: '生产力与研习宿主',
    desc: '三联胡桃木框软木/亚麻壁龛墙、黄铜画廊射灯导轨与中央实木分拣台；支持一键切入原生研习布告栏 2.0。',
    bounds: [26, 20],
    atmosphere: {
      bg: '#1c1613',
      fog: '#1c1613',
      fogDensity: 0.014,
      hemiSky: '#fef3c7',
      hemiGround: '#451a03',
      hemiIntensity: 0.92,
      keyColor: '#fde68a',
      keyIntensity: 1.55,
      keyPos: [4, 11, 8],
      accentColor: '#f59e0b',
      accentIntensity: 0.75
    },
    singleBerth: { x: 0, y: 0.0, z: -2.2, rotY: 0, label: '主研习看板中龛' },
    trioBerths: [
      { x: -6.8, y: 0.0, z: -3.6, rotY: 0.28, label: '左翼软木壁龛' },
      { x: 0.0, y: 0.0, z: 1.4, rotY: 0.0, label: '中央卡片分拣岛台' },
      { x: 6.8, y: 0.0, z: -3.6, rotY: -0.28, label: '右翼软木壁龛' }
    ],
    cameraOverview: { pos: [0, 4.2, 12.2], target: [0, 2.0, -1.5] },
    nativeBridge: {
      appId: 'ec6-board-2',
      label: '🔗 切入原生研习看板 MK II',
      url: '../ec6-board-2/',
      protocol: 'minest-v2'
    }
  },
  {
    id: 'holo-console',
    no: '02',
    name: '全息星图操作台',
    en: 'Holo Console MK II',
    icon: '🌐',
    statusBadge: '已接入全息操作台',
    category: '全息投影宿主',
    desc: '三轴异速自转万向节天球环、二十面体测地线穹顶笼、往复体扫描光幕与刻度罗盘底座；直连原生全息操作台 2.0。',
    bounds: [28, 24],
    atmosphere: {
      bg: '#030812',
      fog: '#030812',
      fogDensity: 0.015,
      hemiSky: '#67e8f9',
      hemiGround: '#081426',
      hemiIntensity: 0.80,
      keyColor: '#bae6fd',
      keyIntensity: 1.35,
      keyPos: [3, 12, 7],
      accentColor: '#38bdf8',
      accentIntensity: 1.15
    },
    singleBerth: { x: 0, y: 0.36, z: 0.0, rotY: 0, label: '天球万向节投影核心' },
    trioBerths: [
      { x: -6.9, y: 0.24, z: -2.8, rotY: 0.42, label: '左翼全息发射基座' },
      { x: 0.0, y: 0.36, z: 0.0, rotY: 0.0, label: '中央万向节投影核心' },
      { x: 6.9, y: 0.24, z: -2.8, rotY: -0.42, label: '右翼全息发射基座' }
    ],
    cameraOverview: { pos: [0, 4.6, 13.0], target: [0, 2.2, -0.6] },
    nativeBridge: {
      appId: 'holo-lab-2',
      label: '⚡ 切入原生全息操作台 MK II',
      url: '../holo-lab-2/?boot=1',
      protocol: 'holo-lab'
    }
  },
  {
    id: 'classical-rotunda',
    no: '03',
    name: '古典万神殿穹顶院',
    en: 'Pantheon Classical Rotunda',
    icon: '🏛',
    statusBadge: '环形柱廊结构',
    category: '博物馆建筑宿主',
    desc: '12 根多立克凹槽石柱围合环形神殿、半圆藻井穹顶、中央天窗圣光束（Oculus）与大理石放射拼花圣坛。',
    bounds: [28, 28],
    atmosphere: {
      bg: '#1c2029',
      fog: '#1c2029',
      fogDensity: 0.012,
      hemiSky: '#fffbeb',
      hemiGround: '#475569',
      hemiIntensity: 1.05,
      keyColor: '#fef3c7',
      keyIntensity: 1.75,
      keyPos: [0, 15, 4],
      accentColor: '#eab308',
      accentIntensity: 0.65
    },
    singleBerth: { x: 0, y: 0.32, z: 0, rotY: 0, label: '穹顶天光中央圣坛' },
    trioBerths: [
      { x: -6.4, y: 0.22, z: -3.2, rotY: 0.48, label: '西柱廊大理石台座' },
      { x: 0.0, y: 0.32, z: 1.2, rotY: 0.0, label: '穹顶天光中央圣坛' },
      { x: 6.4, y: 0.22, z: -3.2, rotY: -0.48, label: '东柱廊大理石台座' }
    ],
    cameraOverview: { pos: [0, 4.5, 12.8], target: [0, 2.1, -0.8] },
    nativeBridge: null
  },
  {
    id: 'grand-library',
    no: '04',
    name: '双层古典藏书院',
    en: 'Two-Tier Grand Library Hall',
    icon: '📚',
    statusBadge: '双层书廊结构',
    category: '学术典藏宿主',
    desc: '挑高双层胡桃木通顶书墙（内置 280+ 实例化精装书脊）、二层黄铜凭栏回廊、导轨滑梯与穹顶枝形吊灯。',
    bounds: [26, 22],
    atmosphere: {
      bg: '#18120d',
      fog: '#18120d',
      fogDensity: 0.014,
      hemiSky: '#fde68a',
      hemiGround: '#3b1d0a',
      hemiIntensity: 0.88,
      keyColor: '#fed7aa',
      keyIntensity: 1.60,
      keyPos: [-4, 11, 7],
      accentColor: '#d97706',
      accentIntensity: 0.85
    },
    singleBerth: { x: 0, y: 0.0, z: -0.6, rotY: 0, label: '中庭学术阅览主位' },
    trioBerths: [
      { x: -6.6, y: 0.0, z: -3.2, rotY: 0.34, label: '左翼藏书阁展位' },
      { x: 0.0, y: 0.0, z: 1.6, rotY: 0.0, label: '中庭绿绒阅览台位' },
      { x: 6.6, y: 0.0, z: -3.2, rotY: -0.34, label: '右翼藏书阁展位' }
    ],
    cameraOverview: { pos: [0, 4.4, 12.4], target: [0, 2.2, -1.2] },
    nativeBridge: null
  },
  {
    id: 'botanical-conservatory',
    no: '05',
    name: '维多利亚玻璃温室花园',
    en: 'Victorian Botanical Conservatory',
    icon: '🌿',
    statusBadge: '铁艺玻璃拱廊',
    category: '自然生态宿主',
    desc: '古典锻铁肋拱透明玻璃穹顶、中央汉白玉八角活水喷泉池、四周阶梯式常绿花坛与自然天光草坪。',
    bounds: [28, 24],
    atmosphere: {
      bg: '#cfe8f7',
      fog: '#cfe8f7',
      fogDensity: 0.010,
      hemiSky: '#ffffff',
      hemiGround: '#3f6212',
      hemiIntensity: 1.18,
      keyColor: '#fffbeb',
      keyIntensity: 1.70,
      keyPos: [6, 14, 8],
      accentColor: '#10b981',
      accentIntensity: 0.50
    },
    singleBerth: { x: 0, y: 0.26, z: 0.0, rotY: 0, label: '温室中央花泉台' },
    trioBerths: [
      { x: -6.8, y: 0.0, z: -3.2, rotY: 0.36, label: '西翼铁艺花廊' },
      { x: 0.0, y: 0.26, z: 1.8, rotY: 0.0, label: '温室水景前坪' },
      { x: 6.8, y: 0.0, z: -3.2, rotY: -0.36, label: '东翼铁艺花廊' }
    ],
    cameraOverview: { pos: [0, 4.5, 12.8], target: [0, 2.0, -0.8] },
    nativeBridge: null
  },
  {
    id: 'clockwork-atrium',
    no: '06',
    name: '机械齿轮珍品阁',
    en: 'Clockwork Horology Vault',
    icon: '⚙️',
    statusBadge: '动态啮合齿轮组',
    category: '精密机械宿主',
    desc: '五组巨型黄铜与黑钢啮合传动齿轮墙实时咬合运转、擒纵长摆锤、铜管立柱与发条转盘展座。',
    bounds: [26, 22],
    atmosphere: {
      bg: '#16120e',
      fog: '#16120e',
      fogDensity: 0.015,
      hemiSky: '#fcd34d',
      hemiGround: '#291d12',
      hemiIntensity: 0.84,
      keyColor: '#fde68a',
      keyIntensity: 1.60,
      keyPos: [5, 11, 8],
      accentColor: '#f59e0b',
      accentIntensity: 0.95
    },
    singleBerth: { x: 0, y: 0.22, z: -0.4, rotY: 0, label: '主发条传动转台' },
    trioBerths: [
      { x: -6.8, y: 0.22, z: -3.2, rotY: 0.34, label: '左从动铜轮展座' },
      { x: 0.0, y: 0.22, z: 1.6, rotY: 0.0, label: '中央主发条转台' },
      { x: 6.8, y: 0.22, z: -3.2, rotY: -0.34, label: '右从动铜轮展座' }
    ],
    cameraOverview: { pos: [0, 4.3, 12.6], target: [0, 2.2, -1.0] },
    nativeBridge: null
  },
  {
    id: 'celestial-orrery',
    no: '07',
    name: '天文星象仪穹顶馆',
    en: 'Celestial Orrery Planetarium',
    icon: '🪐',
    statusBadge: '三球天体运行仪',
    category: '宇宙星象宿主',
    desc: '深空 320 颗恒星点阵天幕、倾斜黄道十二宫铜环、高空实时公转的日地月三球星象仪与环形观星阶梯。',
    bounds: [28, 26],
    atmosphere: {
      bg: '#050816',
      fog: '#050816',
      fogDensity: 0.011,
      hemiSky: '#93c5fd',
      hemiGround: '#0f172a',
      hemiIntensity: 0.82,
      keyColor: '#e0f2fe',
      keyIntensity: 1.45,
      keyPos: [-5, 13, 6],
      accentColor: '#818cf8',
      accentIntensity: 1.05
    },
    singleBerth: { x: 0, y: 0.20, z: 0, rotY: 0, label: '天球星象仪子午台' },
    trioBerths: [
      { x: -7.0, y: 0.16, z: -3.0, rotY: 0.42, label: '晨星黄道节点' },
      { x: 0.0, y: 0.20, z: 1.6, rotY: 0.0, label: '子午线核心星坛' },
      { x: 7.0, y: 0.16, z: -3.0, rotY: -0.42, label: '暮星黄道节点' }
    ],
    cameraOverview: { pos: [0, 4.6, 13.2], target: [0, 2.3, -0.6] },
    nativeBridge: null
  },
  {
    id: 'amphitheater-stage',
    no: '08',
    name: '环形剧场聚焦舞台',
    en: 'Stepped Amphitheater Stage',
    icon: '🎭',
    statusBadge: '聚光桁架与阶梯看台',
    category: '演艺叙事宿主',
    desc: '五层半圆形剧场阶梯座席、中央抬升黑曜木主舞台、顶部金属灯光桁架（Truss）与四束体积追光锥。',
    bounds: [28, 24],
    atmosphere: {
      bg: '#0e0c16',
      fog: '#0e0c16',
      fogDensity: 0.015,
      hemiSky: '#e2e8f0',
      hemiGround: '#1e1b4b',
      hemiIntensity: 0.76,
      keyColor: '#fff7ed',
      keyIntensity: 1.80,
      keyPos: [0, 13, 6],
      accentColor: '#f43f5e',
      accentIntensity: 0.88
    },
    singleBerth: { x: 0, y: 0.46, z: -0.6, rotY: 0, label: '聚光灯中央主舞台' },
    trioBerths: [
      { x: -6.5, y: 0.26, z: -2.8, rotY: 0.38, label: '左翼副舞台' },
      { x: 0.0, y: 0.46, z: 0.6, rotY: 0.0, label: '中央抬升聚焦主舞台' },
      { x: 6.5, y: 0.26, z: -2.8, rotY: -0.38, label: '右翼副舞台' }
    ],
    cameraOverview: { pos: [0, 4.8, 13.0], target: [0, 2.0, -0.8] },
    nativeBridge: null
  },
  {
    id: 'zen-water-pavilion',
    no: '09',
    name: '东方枯山水镜面水院',
    en: 'Floating Zen Water Pavilion',
    icon: '🏮',
    statusBadge: '水上浮台与栈桥',
    category: '东方庭院宿主',
    desc: '镜面静水庭池、三座桧木水上浮台由朱漆栈桥相连、枯山水白砂景石、木格栅回廊与暖光町家纸灯笼。',
    bounds: [28, 24],
    atmosphere: {
      bg: '#131922',
      fog: '#131922',
      fogDensity: 0.014,
      hemiSky: '#fed7aa',
      hemiGround: '#1e293b',
      hemiIntensity: 0.90,
      keyColor: '#ffedd5',
      keyIntensity: 1.50,
      keyPos: [6, 11, 7],
      accentColor: '#fb923c',
      accentIntensity: 0.78
    },
    singleBerth: { x: 0, y: 0.24, z: 0.0, rotY: 0, label: '镜水中央桧木浮台' },
    trioBerths: [
      { x: -6.8, y: 0.24, z: -3.0, rotY: 0.32, label: '西侧听松水榭台' },
      { x: 0.0, y: 0.24, z: 1.6, rotY: 0.0, label: '中央临水主浮台' },
      { x: 6.8, y: 0.24, z: -3.0, rotY: -0.32, label: '东侧观月水榭台' }
    ],
    cameraOverview: { pos: [0, 4.3, 12.8], target: [0, 1.9, -0.8] },
    nativeBridge: null
  },
  {
    id: 'sky-rail-concourse',
    no: '10',
    name: '云端磁浮轨道枢纽厅',
    en: 'Sky-Rail Transit Concourse',
    icon: '🚄',
    statusBadge: '动态穿梭磁浮列车',
    category: '交通流线宿主',
    desc: '大跨度抛物线钢构玻璃穹顶站厅、中央岛式候车展台，两侧高架轨道桥上流光磁浮列车定时穿梭滑行。',
    bounds: [30, 24],
    atmosphere: {
      bg: '#0c1626',
      fog: '#0c1626',
      fogDensity: 0.013,
      hemiSky: '#bae6fd',
      hemiGround: '#1e293b',
      hemiIntensity: 0.95,
      keyColor: '#f8fafc',
      keyIntensity: 1.55,
      keyPos: [5, 13, 8],
      accentColor: '#06b6d4',
      accentIntensity: 0.92
    },
    singleBerth: { x: 0, y: 0.20, z: 0.0, rotY: 0, label: '中央岛式主站台' },
    trioBerths: [
      { x: -6.6, y: 0.20, z: -3.0, rotY: 0.26, label: '一号站台北段' },
      { x: 0.0, y: 0.20, z: 1.6, rotY: 0.0, label: '中央换乘大厅岛台' },
      { x: 6.6, y: 0.20, z: -3.0, rotY: -0.26, label: '二号站台北段' }
    ],
    cameraOverview: { pos: [0, 4.6, 13.0], target: [0, 2.2, -0.8] },
    nativeBridge: null
  },
  {
    id: 'deep-sea-observatory',
    no: '11',
    name: '深海全景水下观测站',
    en: 'Abyssal Dome Observatory',
    icon: '🌊',
    statusBadge: '弧形耐压肋骨与气泡流',
    category: '深海科幻宿主',
    desc: '深海钛合金耐压环肋舱室、巨幅亚克力海底观景幕窗、声呐海图圆台，舱外发光浮游生物与气泡群持续升腾。',
    bounds: [28, 24],
    atmosphere: {
      bg: '#041424',
      fog: '#041424',
      fogDensity: 0.018,
      hemiSky: '#22d3ee',
      hemiGround: '#082f49',
      hemiIntensity: 0.86,
      keyColor: '#67e8f9',
      keyIntensity: 1.35,
      keyPos: [0, 12, 6],
      accentColor: '#0ea5e9',
      accentIntensity: 1.10
    },
    singleBerth: { x: 0, y: 0.22, z: 0.0, rotY: 0, label: '声呐海图核心圆台' },
    trioBerths: [
      { x: -6.8, y: 0.14, z: -3.0, rotY: 0.36, label: '左舷深海观测舱位' },
      { x: 0.0, y: 0.22, z: 1.6, rotY: 0.0, label: '中央声呐圆台' },
      { x: 6.8, y: 0.14, z: -3.0, rotY: -0.36, label: '右舷深海观测舱位' }
    ],
    cameraOverview: { pos: [0, 4.3, 12.6], target: [0, 2.0, -0.8] },
    nativeBridge: null
  },
  {
    id: 'floating-sky-archipelago',
    no: '12',
    name: '浮空云岛群落圣殿',
    en: 'Floating Sky Archipelago',
    icon: '🏝',
    statusBadge: '三浮岛虹桥互联',
    category: '奇幻开放宿主',
    desc: '三座错落悬浮于暮色云海之上的晶岩浮空岛（中主岛抬升 + 左右翼岛），由发光能量虹桥相连，每岛承载一套装置。',
    bounds: [32, 26],
    atmosphere: {
      bg: '#1b1638',
      fog: '#1b1638',
      fogDensity: 0.009,
      hemiSky: '#fde68a',
      hemiGround: '#4c1d95',
      hemiIntensity: 1.05,
      keyColor: '#fef3c7',
      keyIntensity: 1.70,
      keyPos: [8, 15, 9],
      accentColor: '#38bdf8',
      accentIntensity: 0.90
    },
    singleBerth: { x: 0, y: 0.85, z: 0.4, rotY: 0, label: '中央主浮空圣岛' },
    trioBerths: [
      { x: -7.6, y: 0.42, z: -3.4, rotY: 0.38, label: '左翼晨曦浮岛' },
      { x: 0.0, y: 0.85, z: 1.6, rotY: 0.0, label: '中央云巅主浮岛' },
      { x: 7.6, y: 0.42, z: -3.4, rotY: -0.38, label: '右翼星辉浮岛' }
    ],
    cameraOverview: { pos: [0, 5.4, 14.2], target: [0, 2.4, -0.6] },
    nativeBridge: null
  }
];

export const EXHIBITION_HOST_IDS = EXHIBITION_HOST_SYSTEMS.map((h) => h.id);

export function getExhibitionHostSpec(hostId) {
  return (
    EXHIBITION_HOST_SYSTEMS.find((h) => h.id === hostId) ||
    EXHIBITION_HOST_SYSTEMS[1] // Default to `holo-console` or `kanban-studio`
  );
}

/**
 * Compute ideal structural docking transforms `[x, y, z, rotY]` for `n` Display Structures
 * when migrating into a new Layer-3 Exhibition Host System!
 */
export function computeHostBerthPlacements(hostId, displayCount = 3) {
  const host = getExhibitionHostSpec(hostId);
  if (displayCount <= 1) {
    return [{ ...host.singleBerth }];
  }
  const berths = host.trioBerths;
  const out = [];
  for (let i = 0; i < displayCount; i++) {
    if (i < berths.length) {
      out.push({ ...berths[i] });
    } else {
      // Additional displays beyond 3 arrange along an outer arc
      const extraIdx = i - berths.length;
      const angle = ((extraIdx + 1) / (displayCount - 1)) * Math.PI - Math.PI * 0.5;
      out.push({
        x: +(Math.sin(angle) * 8.5).toFixed(2),
        y: berths[0].y,
        z: +(Math.cos(angle) * 4.2 + 2.5).toFixed(2),
        rotY: +(-angle * 0.6).toFixed(3),
        label: `扩展泊位 #${i + 1}`
      });
    }
  }
  return out;
}
