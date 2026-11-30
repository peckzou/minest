/**
 * Minest Universal Display System V2 — 26 Material-Driven Non-Rectangular Silhouettes (`core/material-silhouettes.js`)
 *
 * Principle: "不同材质对应的外形和形态都需要有变化，不能都一样的长方形"
 * Every material defines an authentic physical `silhouette` contour in normalized `[-0.5 .. +0.5]` coordinates.
 * This single geometric source of truth drives:
 *  1. 3D beveled `THREE.ExtrudeGeometry` solid meshes (`render/carriers.js`)
 *  2. Contour-hugging borders, stitches, copper patina & gold filigree in `render/textures.js`
 *  3. CSS `clip-path` & tactile card contours across 2D/CSS-3D paradigms & palette swatches (`host-paradigms.js`, `visual-glyphs.js`)
 */

/**
 * Generates an array of `[nx, ny]` points in `[-0.5 .. 0.5]` (CCW, Y-up for 3D; Y-inverted for Canvas/CSS)
 * for any of the 26 silhouette archetypes.
 */
export function getSilhouetteContourPoints(silhouette = 'live-edge', segments = 48) {
  const pts = [];

  switch (silhouette) {
    case 'jade-pendant': {
      // Warm organic oval egg/pebble Jade Bi pendant (narrower top crown, fuller lower belly)
      for (let i = 0; i < segments; i++) {
        const a = (i / segments) * Math.PI * 2;
        const ny = Math.sin(a) * 0.48;
        const taper = 1 - 0.14 * Math.sin(a);
        const nx = Math.cos(a) * 0.44 * taper;
        pts.push([nx, ny]);
      }
      return pts;
    }

    case 'melted-wax': {
      // 9-lobe organic melted sealing wax medallion (asymmetric pooled rim!)
      const n = 64;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const r = 0.44 + 0.036 * Math.sin(a * 7 + 0.6) + 0.022 * Math.cos(a * 11 - 0.4);
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      return pts;
    }

    case 'cloud-begonia': {
      // Imperial 8-lobed Begonia / Ruyi Cloud Medallion (`故宫海棠花窗`)
      const n = 72;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const lobe = 0.42 + 0.055 * Math.abs(Math.cos(a * 4));
        const rx = lobe * (1.02 - 0.06 * Math.pow(Math.sin(a), 2));
        const ry = lobe * (1.02 - 0.06 * Math.pow(Math.cos(a), 2));
        pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
      }
      return pts;
    }

    case 'amber-drop': {
      // Asymmetric Baltic Amber Cabochon Teardrop Gem
      const n = 56;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const y = Math.sin(a) * 0.48;
        const tear = 0.86 - 0.24 * Math.sin(a) + 0.05 * Math.cos(a * 3 + 0.5);
        const x = Math.cos(a) * 0.45 * tear + 0.02 * Math.sin(a * 2);
        pts.push([x, y]);
      }
      return pts;
    }

    case 'scallop-fan': {
      // Fluted Scallop / Abalone Mother-of-Pearl Shell Fan
      const n = 68;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const topFan = Math.sin(a) > -0.25 ? 0.035 * Math.cos(a * 9) : 0;
        const baseTaper = Math.sin(a) < -0.2 ? 0.80 : 1.04;
        const r = (0.44 + topFan) * baseTaper;
        pts.push([Math.cos(a) * r * 1.04, Math.sin(a) * 0.46]);
      }
      return pts;
    }

    case 'mercury-blob': {
      // Organic Liquid Chrome Mercury Droplet
      const n = 64;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const r = 0.43 + 0.045 * Math.sin(a * 3 + 0.8) + 0.03 * Math.cos(a * 5 - 1.1);
        pts.push([Math.cos(a) * r * 1.04, Math.sin(a) * r]);
      }
      return pts;
    }

    case 'heraldic-crest':
      // Hammered Copper Knight Crest Shield (curved crown + pointed bottom keel)
      return [
        [-0.44, 0.44], [0, 0.49], [0.44, 0.44],
        [0.47, 0.14], [0.40, -0.18], [0.22, -0.38],
        [0, -0.50],
        [-0.22, -0.38], [-0.40, -0.18], [-0.47, 0.14]
      ];

    case 'hex-shield':
      // Carved Black Walnut Hexagonal Escutcheon
      return [
        [-0.32, 0.48], [0.32, 0.48],
        [0.48, 0.18], [0.40, -0.32],
        [0, -0.49],
        [-0.40, -0.32], [-0.48, 0.18]
      ];

    case 'crystal-shard':
      // Asymmetric Faceted Volcanic Obsidian Shard
      return [
        [-0.14, 0.50], [0.28, 0.43], [0.48, 0.12],
        [0.39, -0.34], [0.08, -0.50], [-0.35, -0.40],
        [-0.48, -0.04], [-0.38, 0.34]
      ];

    case 'quartz-wand':
      // Double-Terminated Hexagonal Quartz Crystal Prism
      return [
        [0, 0.50], [0.40, 0.30], [0.42, -0.28],
        [0, -0.50], [-0.42, -0.28], [-0.40, 0.30]
      ];

    case 'emerald-cut':
      // Step-Cut Octagonal Optical Crystal Gem
      return [
        [-0.28, 0.48], [0.28, 0.48], [0.47, 0.28], [0.47, -0.28],
        [0.28, -0.48], [-0.28, -0.48], [-0.47, -0.28], [-0.47, 0.28]
      ];

    case 'rhombus-gem':
      // Faceted Lozenge / Star-Diamond Emerald Ice
      return [
        [0, 0.50], [0.36, 0.24], [0.48, 0], [0.36, -0.24],
        [0, -0.50], [-0.36, -0.24], [-0.48, 0], [-0.36, 0.24]
      ];

    case 'lotus-petal': {
      // Soft Pointed Ogee Lotus Petal (Rose Quartz)
      const n = 52;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const y = Math.sin(a) * 0.49;
        const pinch = 1 - 0.22 * Math.pow(Math.max(0, Math.sin(a)), 2);
        const x = Math.cos(a) * 0.45 * pinch;
        pts.push([x, y]);
      }
      return pts;
    }

    case 'jade-gui':
      // Ancient Imperial Pointed Ritual Tablet (`尖首玉圭/乌木笏`)
      return [
        [0, 0.50], [0.43, 0.24], [0.41, -0.46],
        [-0.41, -0.46], [-0.43, 0.24]
      ];

    case 'luggage-tag':
      // Tapered Kraft Hang-Tag
      return [
        [-0.24, 0.49], [0.24, 0.49], [0.46, 0.26],
        [0.46, -0.44], [0.38, -0.49], [-0.38, -0.49],
        [-0.46, -0.44], [-0.46, 0.26]
      ];

    case 'saddle-badge':
      // Stitched Cognac Saddle Leather Escutcheon Badge
      return [
        [-0.36, 0.47], [0.36, 0.47], [0.47, 0.32],
        [0.45, -0.18], [0.26, -0.43], [0, -0.50],
        [-0.26, -0.43], [-0.45, -0.18], [-0.47, 0.32]
      ];

    case 'bamboo-culm':
      // Concave Split-Bamboo Scroll Slip with notched waist joints
      return [
        [-0.40, 0.49], [0.40, 0.49],
        [0.43, 0.26], [0.38, 0.22], [0.42, 0],
        [0.38, -0.22], [0.43, -0.26], [0.40, -0.49],
        [-0.40, -0.49], [-0.43, -0.26], [-0.38, -0.22],
        [-0.42, 0], [-0.38, 0.22], [-0.43, 0.26]
      ];

    case 'baroque-plaque':
      // Scooped-Corner Baroque Brass Cartouche
      return [
        [-0.32, 0.48], [0.32, 0.48], [0.38, 0.38], [0.48, 0.32],
        [0.48, -0.32], [0.38, -0.38], [0.32, -0.48], [-0.32, -0.48],
        [-0.38, -0.38], [-0.48, -0.32], [-0.48, 0.32], [-0.38, 0.38]
      ];

    case 'cyber-octagon':
      // Asymmetric Sci-Fi Titanium Mecha Plate (deep top-right & bottom-left 45° cuts + side notches)
      return [
        [-0.46, 0.48], [0.22, 0.48], [0.48, 0.22],
        [0.48, -0.08], [0.42, -0.14], [0.48, -0.20],
        [0.48, -0.48], [-0.22, -0.48], [-0.48, -0.22],
        [-0.48, 0.14], [-0.42, 0.20], [-0.48, 0.26]
      ];

    case 'holo-visor':
      // Futuristic Holographic HUD Visor Hex
      return [
        [-0.34, 0.48], [0.34, 0.48], [0.49, 0.20],
        [0.42, -0.36], [0.22, -0.48], [-0.22, -0.48],
        [-0.42, -0.36], [-0.49, 0.20]
      ];

    case 'begonia-vase':
      // Blue-and-White Porcelain Lantern / Mei-Ping Medallion
      return [
        [-0.24, 0.49], [0.24, 0.49], [0.30, 0.38],
        [0.48, 0.18], [0.44, -0.24], [0.28, -0.48],
        [-0.28, -0.48], [-0.44, -0.24], [-0.48, 0.18], [-0.30, 0.38]
      ];

    case 'arch-stele': {
      // Rounded Arch-Top Monumental Granite Stele (`圆首碑碣`)
      const archPts = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI;
        archPts.push([Math.cos(a) * 0.44, 0.14 + Math.sin(a) * 0.35]);
      }
      return [...archPts, [-0.46, -0.48], [0.46, -0.48]];
    }

    case 'archaic-seal':
      // Qin/Han Terracotta Tile with archaic corner steps (`瓦当古砖`)
      return [
        [-0.34, 0.48], [0, 0.50], [0.34, 0.48],
        [0.34, 0.38], [0.47, 0.38], [0.45, -0.38],
        [0.34, -0.38], [0.34, -0.48], [-0.34, -0.48],
        [-0.34, -0.38], [-0.45, -0.38], [-0.47, 0.38], [-0.34, 0.38]
      ];

    case 'scroll-waist':
      // Concave-Waist Classical Cherry Plaque
      return [
        [-0.42, 0.48], [0, 0.50], [0.42, 0.48],
        [0.48, 0.26], [0.39, 0], [0.48, -0.26],
        [0.42, -0.48], [0, -0.50], [-0.42, -0.48],
        [-0.48, -0.26], [-0.39, 0], [-0.48, 0.26]
      ];

    case 'deckle-arch': {
      // Deckle-Edge Torn Rag Paper Arch
      const topArch = [];
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * Math.PI;
        const deckle = (i % 2 === 0 ? 0.012 : -0.008);
        topArch.push([Math.cos(a) * (0.45 + deckle), 0.16 + Math.sin(a) * (0.32 + deckle)]);
      }
      return [
        ...topArch,
        [-0.45, -0.18], [-0.47, -0.34], [-0.44, -0.48],
        [-0.15, -0.46], [0.16, -0.49], [0.45, -0.47], [0.46, -0.22]
      ];
    }

    case 'live-edge':
    default: {
      // Natural Live-Edge Organic Wood Bark Slab
      return [
        [-0.44, 0.45], [-0.18, 0.49], [0.14, 0.46], [0.45, 0.48],
        [0.48, 0.18], [0.44, -0.12], [0.47, -0.45],
        [0.16, -0.49], [-0.19, -0.45], [-0.46, -0.47],
        [-0.48, -0.14], [-0.43, 0.16]
      ];
    }
  }
}

/**
 * Converts a material silhouette into a CSS `clip-path: polygon(...)` string
 * so 2D / CSS-3D cards & palette gems immediately adopt the exact non-rectangular form!
 */
const cssClipCache = new Map();

export function getSilhouetteCssClipPath(silhouette = 'live-edge') {
  if (cssClipCache.has(silhouette)) return cssClipCache.get(silhouette);
  const pts = getSilhouetteContourPoints(silhouette, 32);
  const poly = pts.map(([nx, ny]) => {
    const px = ((nx + 0.5) * 100).toFixed(1);
    const py = ((0.5 - ny) * 100).toFixed(1);
    return `${px}% ${py}%`;
  }).join(', ');
  const res = `polygon(${poly})`;
  cssClipCache.set(silhouette, res);
  return res;
}

/**
 * Traces the silhouette contour onto a 2D Canvas `[x, y, w, h]` (with optional inset `pad` in px)
 * for contour-hugging borders, stitches, patina edges, and gold filigree!
 */
export function traceSilhouetteOnCanvas(ctx, silhouette, x, y, w, h, pad = 0) {
  const pts = getSilhouetteContourPoints(silhouette, 56);
  const iw = Math.max(10, w - pad * 2);
  const ih = Math.max(10, h - pad * 2);
  const ox = x + pad;
  const oy = y + pad;

  ctx.beginPath();
  pts.forEach(([nx, ny], idx) => {
    const px = ox + (nx + 0.5) * iw;
    const py = oy + (0.5 - ny) * ih;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}
