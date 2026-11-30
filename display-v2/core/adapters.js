/**
 * Minest Universal Display System V2 — Display Adapter & Composition Engine
 *
 * Implements Coordination Principles 1, 4, 5:
 *  - Item Carrier declares bounds, readableFace, anchors, supported interactions, safe margin & min readable scale.
 *  - Display Structure declares slot constraints, accepted anchors, max envelope, and geometry rules.
 *  - Incompatible anchor combinations automatically receive an adapter mount (holo-cradle, ring-collar, easel-stand, levitation-pad).
 *  - Composition solves collision-free slot positions, adaptive scaling, and emits explicit readability warnings when constrained.
 */

export const CARRIER_ADAPTER_SPECS = {
  frameless: {
    type: 'frameless',
    label: '无边框文本 Frameless',
    bounds: [1.32, 0.44, 0.06],
    readableFace: 'front',
    anchors: ['back', 'center', 'bottom'],
    supports: ['select', 'float'],
    safeMargin: 0.06,
    minReadableScale: 0.56
  },
  capsule: {
    type: 'capsule',
    label: '圆润胶囊 Capsule',
    bounds: [1.26, 0.48, 0.22],
    readableFace: 'front',
    anchors: ['back', 'bottom', 'center'],
    supports: ['select', 'rotate', 'float'],
    safeMargin: 0.07,
    minReadableScale: 0.55
  },
  'wood-plaque': {
    type: 'wood-plaque',
    label: '铭文牌匾 Plaque',
    bounds: [1.44, 0.54, 0.12], // [width, height, depth] in meters
    readableFace: 'front',
    anchors: ['back', 'bottom'],
    supports: ['select', 'rotate', 'float'],
    safeMargin: 0.08,
    minReadableScale: 0.58
  },
  'crystal-sphere': {
    type: 'crystal-sphere',
    label: '球体载体 Sphere',
    bounds: [0.86, 0.94, 0.86],
    readableFace: 'camera-facing',
    anchors: ['bottom', 'center'],
    supports: ['select', 'spin', 'float'],
    safeMargin: 0.10,
    minReadableScale: 0.62
  },
  'material-card': {
    type: 'material-card',
    label: '立体卡片 Card',
    bounds: [0.88, 1.18, 0.06],
    readableFace: 'front',
    anchors: ['back', 'bottom', 'center', 'top'],
    supports: ['select', 'flip', 'spin', 'float'],
    safeMargin: 0.07,
    minReadableScale: 0.55
  },
  ribbon: {
    type: 'ribbon',
    label: '曲面丝带 Ribbon',
    bounds: [1.48, 0.46, 0.18],
    readableFace: 'front',
    anchors: ['back', 'center', 'top'],
    supports: ['select', 'float'],
    safeMargin: 0.07,
    minReadableScale: 0.56
  },
  stele: {
    type: 'stele',
    label: '纪念石碑 Stele',
    bounds: [0.76, 1.24, 0.24],
    readableFace: 'front',
    anchors: ['bottom'],
    supports: ['select', 'rotate'],
    safeMargin: 0.09,
    minReadableScale: 0.60
  }
};

export const DISPLAY_CONSTRAINTS = {
  'holo-wall': {
    type: 'holo-wall',
    label: '全息屏幕墙 Holo Wall',
    category: 'static',
    acceptedAnchors: ['back'],
    fallbackMounts: {
      frameless: { mountType: 'holo-clip', label: '全息悬浮锚点 Holo Anchor', extraHeight: 0.0, offsetZ: 0.08 },
      capsule: { mountType: 'holo-clip', label: '全息胶囊卡座 Capsule Clip', extraHeight: 0.0, offsetZ: 0.12 },
      'crystal-sphere': { mountType: 'holo-cradle', label: '全息磁悬浮托环 Holo Cradle', extraHeight: 0.10, offsetZ: 0.36 },
      'wood-plaque': { mountType: 'wall-bracket', label: '隐形背挂扣 Wall Bracket', extraHeight: 0.0, offsetZ: 0.08 },
      'material-card': { mountType: 'holo-clip', label: '全息光栅卡扣 Holo Clip', extraHeight: 0.0, offsetZ: 0.06 },
      ribbon: { mountType: 'holo-clip', label: '全息丝带悬扣 Ribbon Pin', extraHeight: 0.0, offsetZ: 0.10 },
      stele: { mountType: 'holo-cradle', label: '重型碑体承托架 Stele Bracket', extraHeight: 0.06, offsetZ: 0.18 }
    },
    slotEnvelope: [1.50, 1.26, 0.95],
    recommendedMax: 50,
    hardMax: 120
  },
  'modular-shelf': {
    type: 'modular-shelf',
    label: '模块化陈列架 Modular Shelf',
    category: 'static',
    acceptedAnchors: ['bottom'],
    fallbackMounts: {
      frameless: { mountType: 'easel-stand', label: '隐形亚克力字托 Acrylic Stand', extraHeight: 0.05, tiltX: -0.10 },
      capsule: { mountType: 'ring-collar', label: '胶囊防滚底座 Capsule Rest', extraHeight: 0.04, tiltX: 0 },
      'crystal-sphere': { mountType: 'ring-collar', label: '黄铜防滚底座 Brass Collar', extraHeight: 0.06, tiltX: 0 },
      'wood-plaque': { mountType: 'easel-stand', label: '微倾展示托架 Easel Stand', extraHeight: 0.05, tiltX: -0.14 },
      'material-card': { mountType: 'easel-stand', label: '微倾亚克力底座 Card Stand', extraHeight: 0.05, tiltX: -0.16 },
      ribbon: { mountType: 'easel-stand', label: '丝带立柱展托 Ribbon Stand', extraHeight: 0.08, tiltX: -0.08 },
      stele: { mountType: 'direct', label: '原生碑座直立 Plinth Base', extraHeight: 0.02, tiltX: 0 }
    },
    slotEnvelope: [1.48, 1.26, 0.92],
    recommendedMax: 50,
    hardMax: 120
  },
  'orbital-carousel': {
    type: 'orbital-carousel',
    label: '行星旋转轨道 Orbital Carousel',
    category: 'dynamic',
    acceptedAnchors: ['center'],
    fallbackMounts: {
      frameless: { mountType: 'levitation-pad', label: '引力光环字托 Holo Emitter', extraHeight: 0.06 },
      capsule: { mountType: 'levitation-pad', label: '磁浮胶囊托盘 Capsule Halo', extraHeight: 0.06 },
      'crystal-sphere': { mountType: 'levitation-pad', label: '引力光环托盘 Gravity Halo', extraHeight: 0.06 },
      'wood-plaque': { mountType: 'levitation-pad', label: '万向悬浮挂架 Gimbal Yoke', extraHeight: 0.08 },
      'material-card': { mountType: 'levitation-pad', label: '磁浮夹持底座 Mag-Float Clip', extraHeight: 0.06 },
      ribbon: { mountType: 'levitation-pad', label: '流光丝带悬浮环 Ribbon Halo', extraHeight: 0.06 },
      stele: { mountType: 'levitation-pad', label: '反重力碑座托盘 Stele Pad', extraHeight: 0.08 }
    },
    slotEnvelope: [1.46, 1.26, 0.96],
    recommendedMax: 48,
    hardMax: 120
  },
  'conveyor-belt': {
    type: 'conveyor-belt',
    label: '回转传送带 Conveyor Belt',
    category: 'dynamic',
    acceptedAnchors: ['bottom', 'center'],
    fallbackMounts: {
      frameless: { mountType: 'easel-stand', label: '传送磁吸字托 Belt Pallet', extraHeight: 0.06, tiltX: -0.08 },
      capsule: { mountType: 'ring-collar', label: '传送防滚卡托 Belt Cradle', extraHeight: 0.05, tiltX: 0 },
      'crystal-sphere': { mountType: 'ring-collar', label: '传送防滑黄铜托环 Belt Ring', extraHeight: 0.07, tiltX: 0 },
      'wood-plaque': { mountType: 'easel-stand', label: '传送微倾托盘 Belt Easel', extraHeight: 0.06, tiltX: -0.10 },
      'material-card': { mountType: 'easel-stand', label: '传送磁吸立托 Belt Clip', extraHeight: 0.06, tiltX: -0.12 },
      ribbon: { mountType: 'easel-stand', label: '传送挂架托盘 Belt Stand', extraHeight: 0.08, tiltX: -0.06 },
      stele: { mountType: 'direct', label: '传送碑体稳固托盘 Belt Plinth', extraHeight: 0.04, tiltX: 0 }
    },
    slotEnvelope: [1.46, 1.26, 0.94],
    recommendedMax: 52,
    hardMax: 120
  }
};

export function getItemAdapterSpec(appearance = {}) {
  const base = CARRIER_ADAPTER_SPECS[appearance.type] || CARRIER_ADAPTER_SPECS['material-card'];
  const userScale = Number.isFinite(+appearance.scale) ? +appearance.scale : 1.0;
  return {
    type: base.type,
    bounds: base.bounds.map((v) => +(v * userScale).toFixed(3)),
    readableFace: base.readableFace,
    anchors: base.anchors.slice(),
    supports: base.supports.slice(),
    safeMargin: base.safeMargin,
    minReadableScale: base.minReadableScale
  };
}

/**
 * Resolve adapter compatibility between an Item Carrier and a Display Structure.
 * Never rejects a valid carrier; supplies a concrete mount adapter when direct anchors differ
 * or when standing stability/readability needs assistance (Principle 5).
 */
export function resolveAdapterCompatibility(appearance, displayType, autoMount = true) {
  const itemSpec = getItemAdapterSpec(appearance);
  const dispSpec = DISPLAY_CONSTRAINTS[displayType] || DISPLAY_CONSTRAINTS['modular-shelf'];
  const directAnchor = itemSpec.anchors.find((a) => dispSpec.acceptedAnchors.includes(a)) || null;
  const fallback = dispSpec.fallbackMounts[itemSpec.type] || { mountType: 'universal-tray', label: '通用托盘', extraHeight: 0.05 };

  // Even when bottom anchor matches modular-shelf, a sphere needs a ring-collar to not roll and cards need a slight tilt for readability!
  const needsStabilityMount =
    !directAnchor ||
    (displayType === 'modular-shelf' && (itemSpec.type === 'crystal-sphere' || itemSpec.type === 'material-card' || itemSpec.type === 'wood-plaque')) ||
    (displayType === 'orbital-carousel');

  if (!autoMount && !directAnchor) {
    return {
      compatible: false,
      directAnchor: null,
      mountType: 'none',
      mountLabel: '未启用转换底座',
      extraHeight: 0,
      offsetZ: 0,
      tiltX: 0,
      note: `${CARRIER_ADAPTER_SPECS[itemSpec.type]?.label || itemSpec.type} 缺少 ${dispSpec.acceptedAnchors.join('/')} 锚点，建议开启自动底座适配`
    };
  }

  return {
    compatible: true,
    directAnchor: directAnchor || dispSpec.acceptedAnchors[0],
    mountType: needsStabilityMount ? fallback.mountType : 'direct',
    mountLabel: needsStabilityMount ? fallback.label : '原生锚点直连',
    extraHeight: fallback.extraHeight || 0,
    offsetZ: fallback.offsetZ || 0,
    tiltX: fallback.tiltX || 0,
    note: directAnchor
      ? `锚点 ${directAnchor} 匹配（辅助件：${fallback.label}）`
      : `已自动补全「${fallback.label}」转换 ${itemSpec.anchors[0]} → ${dispSpec.acceptedAnchors[0]}`
  };
}

/**
 * Compose all items assigned to a Display Structure:
 *  1. Computes adaptive scale per item so heterogeneous shapes fit cleanly without forced material unification.
 *  2. Enforces `minGap` and zero bounding-box/chord overlap across all slots.
 *  3. Emits explicit readability/capacity warnings if density forces scales near limits.
 */
export function composeDisplay(display, itemsById, appearances = {}) {
  const dispType = DISPLAY_CONSTRAINTS[display.type] ? display.type : 'modular-shelf';
  const dispSpec = DISPLAY_CONSTRAINTS[dispType];
  const comp = display.composition || {};
  const minGap = Number.isFinite(+comp.minGap) ? Math.max(0.08, +comp.minGap) : 0.24;
  const preserveReadability = comp.preserveReadability !== false;
  const autoMount = comp.autoMount !== false;

  const validIds = (display.itemIds || []).filter((id) => itemsById.has(id));
  const warnings = [];

  if (validIds.length > dispSpec.recommendedMax) {
    warnings.push({
      level: 'info',
      code: 'HIGH_DENSITY',
      message: `${display.title || dispSpec.label} 当前装载 ${validIds.length} 项（推荐 ≤ ${dispSpec.recommendedMax} 项），已自动扩展层高/轨道半径以维持可读间距。`
    });
  }

  // Pre-compute each item's adapter, fitted scale, and effective bounding box
  const prepared = validIds.map((id, index) => {
    const item = itemsById.get(id);
    const app = appearances[id] || { type: 'material-card', scale: 1 };
    const spec = getItemAdapterSpec(app);
    const adapter = resolveAdapterCompatibility(app, dispType, autoMount);

    if (!adapter.compatible) {
      warnings.push({
        level: 'warning',
        code: 'INCOMPATIBLE_MOUNT',
        itemId: id,
        message: `「${item.text}」：${adapter.note}`
      });
    }

    const env = dispSpec.slotEnvelope;
    const rawFit = Math.min(
      env[0] / Math.max(0.1, spec.bounds[0]),
      env[1] / Math.max(0.1, spec.bounds[1] + adapter.extraHeight),
      env[2] / Math.max(0.1, spec.bounds[2])
    );

    let fittedScale = Math.min(1.12, rawFit);
    if (preserveReadability && fittedScale < spec.minReadableScale) {
      warnings.push({
        level: 'warning',
        code: 'READABILITY_FLOOR',
        itemId: id,
        message: `「${item.text}」原缩放 ${fittedScale.toFixed(2)} 低于最小可读阈值 ${spec.minReadableScale}，已锁定可读下限并扩大插槽间距。`
      });
      fittedScale = spec.minReadableScale;
    }

    // Text density readability advisory for very long text on compact spheres
    if (spec.type === 'crystal-sphere' && (item.text || '').length > 26) {
      warnings.push({
        level: 'info',
        code: 'LONG_TEXT_COMPACT_CARRIER',
        itemId: id,
        message: `「${item.text.slice(0, 18)}…」字数较长，水晶球内雕已自动启用双行摘要排版（点击聚焦可读全文）。`
      });
    }

    const effBounds = [
      +(spec.bounds[0] * fittedScale + spec.safeMargin * 2).toFixed(3),
      +((spec.bounds[1] + adapter.extraHeight) * fittedScale + spec.safeMargin * 2).toFixed(3),
      +(spec.bounds[2] * fittedScale + spec.safeMargin * 2).toFixed(3)
    ];

    return {
      itemId: id,
      slotIndex: index,
      item,
      appearance: app,
      spec,
      adapter,
      fittedScale: +fittedScale.toFixed(3),
      effBounds
    };
  });

  if (dispType === 'holo-wall') {
    return layoutHoloWall(display, prepared, minGap, warnings);
  }
  if (dispType === 'orbital-carousel') {
    return layoutOrbitalCarousel(display, prepared, minGap, warnings);
  }
  if (dispType === 'conveyor-belt') {
    return layoutConveyorBelt(display, prepared, minGap, warnings);
  }
  return layoutModularShelf(display, prepared, minGap, warnings);
}

function layoutHoloWall(display, prepared, minGap, warnings) {
  const count = Math.max(1, prepared.length);
  const cols = Math.min(count, Math.max(2, Number(display.composition?.columns) || (count > 18 ? 6 : 5)));
  const rows = Math.max(1, Math.ceil(count / cols));

  const maxCellW = prepared.reduce((m, p) => Math.max(m, p.effBounds[0]), 1.15);
  const maxCellH = prepared.reduce((m, p) => Math.max(m, p.effBounds[1]), 0.95);
  const stepX = +(maxCellW + minGap).toFixed(3);
  const stepY = +(maxCellH + minGap * 0.9).toFixed(3);

  const wallWidth = Math.max(3.6, cols * stepX + 0.9);
  const wallHeight = Math.max(2.6, rows * stepY + 1.15);
  const baseBottom = 0.85;
  // Gentle concave arc when wide (>= 4 columns) so edge items remain comfortably readable!
  const curveDepth = cols >= 4 ? Math.min(0.65, cols * 0.08) : 0;

  const slots = prepared.map((p, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const rowCount = r === rows - 1 ? (count - r * cols) : cols;
    const normX = cols > 1 ? (c - (rowCount - 1) / 2) / ((cols - 1) / 2) : 0;
    const localX = (c - (rowCount - 1) / 2) * stepX;
    // Top-to-bottom reading order
    const localY = baseBottom + (rows - 1 - r + 0.5) * stepY;
    const arcZ = curveDepth * (1 - normX * normX * 0.85) - curveDepth * 0.5;
    const arcYaw = -normX * (curveDepth * 0.28);

    const ov = display.slotOverrides?.[p.itemId] || {};
    return {
      ...p,
      row: r,
      col: c,
      basePosition: [
        +(localX + (ov.dx || 0)).toFixed(3),
        +(localY + (ov.dy || 0)).toFixed(3),
        +(0.18 + p.adapter.offsetZ + arcZ + (ov.dz || 0)).toFixed(3)
      ],
      baseRotation: [0, +arcYaw.toFixed(3), 0]
    };
  });

  return {
    displayId: display.id,
    displayType: 'holo-wall',
    structureBounds: [+(wallWidth + 0.4).toFixed(2), +(wallHeight + 0.4).toFixed(2), 1.4],
    metrics: { cols, rows, stepX, stepY, wallWidth, wallHeight, curveDepth },
    slots,
    warnings
  };
}

function layoutModularShelf(display, prepared, minGap, warnings) {
  const count = Math.max(1, prepared.length);
  const cols = Math.min(count, Math.max(2, Number(display.composition?.columns) || (count > 18 ? 6 : 5)));
  const rows = Math.max(1, Math.ceil(count / cols));

  const maxCellW = prepared.reduce((m, p) => Math.max(m, p.effBounds[0]), 1.12);
  const maxCellH = prepared.reduce((m, p) => Math.max(m, p.effBounds[1]), 0.96);
  const maxCellD = prepared.reduce((m, p) => Math.max(m, p.effBounds[2]), 0.65);

  const stepX = +(maxCellW + minGap).toFixed(3);
  const tierHeight = +(maxCellH + Math.max(0.22, minGap * 0.85)).toFixed(3);
  const shelfWidth = Math.max(3.4, cols * stepX + 0.72);
  const shelfDepth = Math.max(1.05, maxCellD + 0.36);
  const plinthHeight = 0.48;
  const totalHeight = plinthHeight + rows * tierHeight + 0.52;

  const slots = prepared.map((p, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const rowCount = r === rows - 1 ? (count - r * cols) : cols;
    const localX = (c - (rowCount - 1) / 2) * stepX;
    // Top shelf first for eye-level priority, down to lower shelves
    const plankTopY = plinthHeight + (rows - 1 - r) * tierHeight + 0.06;
    const itemCenterY = plankTopY + (p.spec.bounds[1] * p.fittedScale) * 0.5 + p.adapter.extraHeight;

    const ov = display.slotOverrides?.[p.itemId] || {};
    return {
      ...p,
      row: r,
      col: c,
      plankY: +plankTopY.toFixed(3),
      basePosition: [
        +(localX + (ov.dx || 0)).toFixed(3),
        +(itemCenterY + (ov.dy || 0)).toFixed(3),
        +(0.06 + (ov.dz || 0)).toFixed(3)
      ],
      baseRotation: [p.adapter.tiltX || 0, 0, 0]
    };
  });

  return {
    displayId: display.id,
    displayType: 'modular-shelf',
    structureBounds: [+(shelfWidth + 0.3).toFixed(2), +totalHeight.toFixed(2), +(shelfDepth + 0.3).toFixed(2)],
    metrics: { cols, rows, stepX, tierHeight, shelfWidth, shelfDepth, plinthHeight, totalHeight },
    slots,
    warnings
  };
}

function layoutOrbitalCarousel(display, prepared, minGap, warnings) {
  const count = Math.max(1, prepared.length);
  const requestedRings = Number(display.composition?.rings) || (count > 22 ? 3 : (count > 9 ? 2 : 1));
  const ringCount = count <= 5 ? 1 : Math.min(4, Math.max(1, requestedRings));

  const maxSpan = prepared.reduce((m, p) => Math.max(m, Math.hypot(p.effBounds[0], p.effBounds[2])), 1.15);
  const maxH = prepared.reduce((m, p) => Math.max(m, p.effBounds[1]), 0.95);

  const rings = [];
  let cursor = 0;
  // Distribute items across rings (outer/lower rings get slightly more slots as circumference grows)
  const weights = Array.from({ length: ringCount }, (_, r) => 1 + r * 0.32);
  const weightSum = weights.reduce((a, b) => a + b, 0);

  for (let r = 0; r < ringCount; r++) {
    const remaining = count - cursor;
    const ringsLeft = ringCount - r;
    const share = r === ringCount - 1
      ? remaining
      : Math.max(1, Math.min(remaining - (ringsLeft - 1), Math.round((count * weights[r]) / weightSum)));
    const ringItems = prepared.slice(cursor, cursor + share);
    cursor += share;

    // Solve collision-free radius from chord length: 2 * R * sin(pi / N) >= maxSpan + minGap
    const n = Math.max(1, ringItems.length);
    const minRadiusFromChord = n === 1
      ? 1.5
      : (maxSpan + minGap) / (2 * Math.sin(Math.PI / n));
    const radius = +Math.max(1.85 + r * 0.85, minRadiusFromChord).toFixed(3);
    const ringY = +(1.18 + (ringCount - 1 - r) * (maxH + Math.max(0.32, minGap))).toFixed(3);
    const direction = r % 2 === 0 ? 1 : -0.78; // Alternating harmonic orbital velocity

    rings.push({
      ringIndex: r,
      radius,
      ringY,
      direction,
      count: n,
      items: ringItems
    });
  }

  const slots = [];
  for (const ring of rings) {
    ring.items.forEach((p, k) => {
      const baseAngle = (k / ring.count) * Math.PI * 2;
      const x = Math.sin(baseAngle) * ring.radius;
      const z = Math.cos(baseAngle) * ring.radius;
      const ov = display.slotOverrides?.[p.itemId] || {};
      slots.push({
        ...p,
        ringIndex: ring.ringIndex,
        ringCount: ring.count,
        ringRadius: ring.radius,
        ringY: ring.ringY,
        ringDirection: ring.direction,
        baseAngle: +baseAngle.toFixed(4),
        basePosition: [
          +(x + (ov.dx || 0)).toFixed(3),
          +(ring.ringY + (ov.dy || 0)).toFixed(3),
          +(z + (ov.dz || 0)).toFixed(3)
        ],
        baseRotation: [0, +baseAngle.toFixed(4), 0]
      });
    });
  }

  const outerRadius = rings.reduce((m, r) => Math.max(m, r.radius), 2.0) + maxSpan * 0.65;
  const topY = rings.reduce((m, r) => Math.max(m, r.ringY), 1.6) + maxH * 0.85;

  return {
    displayId: display.id,
    displayType: 'orbital-carousel',
    structureBounds: [+(outerRadius * 2).toFixed(2), +topY.toFixed(2), +(outerRadius * 2).toFixed(2)],
    metrics: { ringCount, outerRadius: +outerRadius.toFixed(3), topY: +topY.toFixed(3), rings: rings.map(({ items, ...rest }) => rest) },
    slots,
    warnings
  };
}

/**
 * Sample a closed horizontal stadium-loop conveyor track (`u` in `[0, 1)`):
 *  - Front straight (`z = +turnRadius`, moving `-X -> +X`, facing `+Z`)
 *  - Right semicircular drum (`(+straightLen/2, 0)`, turning `+Z -> +X -> -Z`)
 *  - Back return straight (`z = -turnRadius`, moving `+X -> -X`, facing `-Z`)
 *  - Left semicircular drum (`(-straightLen/2, 0)`, turning `-Z -> -X -> +Z`)
 */
export function sampleConveyorStadiumPose(uRaw, straightLen = 4.4, turnRadius = 1.45) {
  const u = ((uRaw % 1) + 1) % 1;
  const arcLen = Math.PI * turnRadius;
  const totalLen = 2 * straightLen + 2 * arcLen;
  const s = u * totalLen;
  const halfL = straightLen * 0.5;

  if (s < straightLen) {
    return { x: -halfL + s, z: turnRadius, yaw: 0 };
  }
  if (s < straightLen + arcLen) {
    const theta = (s - straightLen) / turnRadius; // 0 -> PI
    return {
      x: halfL + Math.sin(theta) * turnRadius,
      z: Math.cos(theta) * turnRadius,
      yaw: theta
    };
  }
  if (s < 2 * straightLen + arcLen) {
    const d = s - (straightLen + arcLen);
    return { x: halfL - d, z: -turnRadius, yaw: Math.PI };
  }
  const theta = Math.PI + (s - (2 * straightLen + arcLen)) / turnRadius; // PI -> 2*PI
  return {
    x: -halfL + Math.sin(theta) * turnRadius,
    z: Math.cos(theta) * turnRadius,
    yaw: theta
  };
}

function layoutConveyorBelt(display, prepared, minGap, warnings) {
  const count = Math.max(1, prepared.length);
  const maxSpan = prepared.reduce((m, p) => Math.max(m, Math.hypot(p.effBounds[0], p.effBounds[2])), 1.18);
  const maxH = prepared.reduce((m, p) => Math.max(m, p.effBounds[1]), 0.95);

  const stepArc = maxSpan + minGap + 0.18;
  const minPerimeter = Math.max(10.5, count * stepArc);
  const turnRadius = +Math.max(1.38, ((maxSpan + minGap) * 1.45) / Math.PI).toFixed(3);
  const straightLen = +Math.max(3.4, (minPerimeter - 2 * Math.PI * turnRadius) * 0.5 + 0.4).toFixed(3);
  const beltTopY = 0.94;

  const slots = prepared.map((p, idx) => {
    const u = idx / count;
    const pose = sampleConveyorStadiumPose(u, straightLen, turnRadius);
    const itemCenterY = beltTopY + (p.spec.bounds[1] * p.fittedScale) * 0.5 + p.adapter.extraHeight;
    const ov = display.slotOverrides?.[p.itemId] || {};
    return {
      ...p,
      beltProgress: +u.toFixed(5),
      straightLen,
      turnRadius,
      beltTopY,
      basePosition: [
        +(pose.x + (ov.dx || 0)).toFixed(3),
        +(itemCenterY + (ov.dy || 0)).toFixed(3),
        +(pose.z + (ov.dz || 0)).toFixed(3)
      ],
      baseRotation: [p.adapter.tiltX || 0, +pose.yaw.toFixed(4), 0]
    };
  });

  const boundW = straightLen + turnRadius * 2 + maxSpan + 0.4;
  const boundD = turnRadius * 2 + maxSpan + 0.4;
  const boundH = beltTopY + maxH + 0.7;

  return {
    displayId: display.id,
    displayType: 'conveyor-belt',
    structureBounds: [+boundW.toFixed(2), +boundH.toFixed(2), +boundD.toFixed(2)],
    metrics: { straightLen, turnRadius, beltTopY, count },
    slots,
    warnings
  };
}

/**
 * Verify zero pair-wise AABB/Sphere intersection among slots in a composed Display.
 * Used by both Studio diagnostics and automated acceptance unit tests!
 */
export function verifyDisplayCollisionFree(composed, tolerance = 0.02) {
  const collisions = [];
  const slots = composed.slots || [];
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      const dx = Math.abs(a.basePosition[0] - b.basePosition[0]);
      const dy = Math.abs(a.basePosition[1] - b.basePosition[1]);
      const dz = Math.abs(a.basePosition[2] - b.basePosition[2]);

      // Use physical carrier bounds (without extra padding margin) to check actual mesh overlap
      const aw = a.spec.bounds[0] * a.fittedScale;
      const ah = a.spec.bounds[1] * a.fittedScale;
      const ad = a.spec.bounds[2] * a.fittedScale;
      const bw = b.spec.bounds[0] * b.fittedScale;
      const bh = b.spec.bounds[1] * b.fittedScale;
      const bd = b.spec.bounds[2] * b.fittedScale;

      if (
        dx < (aw + bw) * 0.5 - tolerance &&
        dy < (ah + bh) * 0.5 - tolerance &&
        dz < (ad + bd) * 0.5 - tolerance
      ) {
        collisions.push({ a: a.itemId, b: b.itemId, dx, dy, dz });
      }
    }
  }
  return { ok: collisions.length === 0, collisions };
}

/**
 * Verify Display-to-Display footprints inside an Exhibition Space so Gallery placement never overlaps.
 */
export function resolveGalleryPlacementCollision(displaysWithComposition, movingId, candidatePos, galleryBounds = [28, 22]) {
  const halfW = galleryBounds[0] * 0.5 - 1.2;
  const halfD = galleryBounds[1] * 0.5 - 1.2;
  let x = Math.max(-halfW, Math.min(halfW, candidatePos.x));
  let z = Math.max(-halfD, Math.min(halfD, candidatePos.z));

  const moving = displaysWithComposition.find((d) => d.display.id === movingId);
  if (!moving) return { x, z, collidedWith: null };

  const mRadius = Math.max(moving.composed.structureBounds[0], moving.composed.structureBounds[2]) * 0.42;
  let firstCollision = null;

  for (let pass = 0; pass < 2; pass++) {
    for (const other of displaysWithComposition) {
      if (other.display.id === movingId) continue;
      const ox = other.display.transform?.x || 0;
      const oz = other.display.transform?.z || 0;
      const oRadius = Math.max(other.composed.structureBounds[0], other.composed.structureBounds[2]) * 0.42;
      const minDist = mRadius + oRadius + 0.55;
      const dx = x - ox;
      const dz = z - oz;
      const dist = Math.hypot(dx, dz);
      if (dist < minDist) {
        if (!firstCollision) firstCollision = other.display.id;
        const nx = dist > 0.001 ? dx / dist : 0;
        const nz = dist > 0.001 ? dz / dist : 1;
        x = ox + nx * minDist;
        z = oz + nz * minDist;
      }
    }
  }

  return {
    x: +Math.max(-halfW, Math.min(halfW, x)).toFixed(2),
    z: +Math.max(-halfD, Math.min(halfD, z)).toFixed(2),
    collidedWith: firstCollision
  };
}
