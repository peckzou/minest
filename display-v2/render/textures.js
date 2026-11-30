/**
 * Minest Universal Display System V2 — High-Fidelity Procedural PBR Surface & Typography Baker (`render/textures.js`)
 *
 * Bakes physically-grounded Albedo (`map`), Micro-Relief Height (`bumpMap`), and Specular Variance (`roughnessMap`)
 * textures for all 7 Universal Carriers × 16 Universal Materials × 6 Text Crafts:
 *  - Authentic Silk Jacquard Twill + Swallowtail Cutout + Gold Embroidery Stitches for `ribbon`
 *  - Multi-ring Cathedral Wood Grain & Medullary Rays for `oak`, `walnut`, `cherry`, `ebony`
 *  - Directional Hairline Brushed Metal & Meteorite Foil Veins for `brushed-brass`, `titanium-silver`, `obsidian-foil`
 *  - Celadon-White Glaze + Blue-and-White Filigree for `porcelain` & Chiselled Mineral Relief for `granite-stele`
 *  - Laid Cotton Deckle Fibers for `paper-ivory`, `paper-kraft`
 *  - Optical Caustics & Holographic Micro-Circuits for `glass` & `holo`
 */

import * as THREE from 'three';
import { resolveMaterialSpec } from '../core/item-generator.js?v=10p10';
import { traceSilhouetteOnCanvas } from '../core/material-silhouettes.js?v=10p10';

const texCache = new Map();
const surfaceCache = new Map();
const pbrSurfaceCache = new Map();

export function clearTextureCache() {
  for (const entry of texCache.values()) {
    entry.map?.dispose();
    entry.bumpMap?.dispose();
    entry.roughnessMap?.dispose();
  }
  texCache.clear();
}

export function getTextureCacheStats() {
  return { typographyTextures: texCache.size, surfaceTextures: pbrSurfaceCache.size };
}

function splitLinesSmart(ctx, text, maxWidth, maxLines = 2) {
  const clean = String(text || '').trim() || 'Untitled';
  const hasSpaces = /\s/.test(clean);
  const tokens = hasSpaces ? clean.split(/(\s+)/).filter((t) => t.length > 0) : Array.from(clean);

  const out = [];
  let line = '';
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const next = line + tok;
    if (ctx.measureText(next.trim()).width <= maxWidth || !line.trim()) {
      line = next;
    } else {
      if (out.length === maxLines - 1) {
        let trimmed = line.trim();
        while (trimmed.length > 2 && ctx.measureText(trimmed + '…').width > maxWidth) {
          trimmed = trimmed.slice(0, -1).trim();
        }
        out.push(trimmed + '…');
        return out;
      }
      out.push(line.trim());
      line = tok.trimStart();
    }
  }
  if (line.trim()) out.push(line.trim());
  return out.slice(0, maxLines);
}

/**
 * Generates synchronized `{ map, bumpMap, roughnessMap, albedoCanvas, bumpCanvas, roughCanvas }`
 * for any of the 16 Universal Materials (plus optional `'silk'` weave mode for ribbons).
 */
export function getMaterialPBRSet(materialId = 'oak', variant = 'solid') {
  const spec = resolveMaterialSpec(materialId);
  const cacheKey = `pbr:${spec.id}:${variant}`;
  if (pbrSurfaceCache.has(cacheKey)) {
    return pbrSurfaceCache.get(cacheKey);
  }

  const w = 512;
  const h = 256;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const ctx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d');

  // Neutral baselines: mid-height 128 in bump, spec.roughness in roughCanvas
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);
  const baseRoughByte = Math.round(Math.max(0.04, Math.min(0.98, spec.roughness)) * 255);
  rctx.fillStyle = `rgb(${baseRoughByte},${baseRoughByte},${baseRoughByte})`;
  rctx.fillRect(0, 0, w, h);

  // Rich directional base gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, shadeHex(spec.base, 10));
  grad.addColorStop(0.5, spec.base);
  grad.addColorStop(1, spec.secondary || shadeHex(spec.base, -18));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  let seed = hashCode(`${spec.id}:${variant}`);
  const rand = () => {
    seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    return seed / 4294967296;
  };

  if (variant === 'silk') {
    // Authentic woven silk satin diagonal twill + lustrous fold sheen!
    const sheenGrad = ctx.createLinearGradient(0, 0, w, 0);
    sheenGrad.addColorStop(0.0, shadeHex(spec.base, -18));
    sheenGrad.addColorStop(0.24, shadeHex(spec.base, 24));
    sheenGrad.addColorStop(0.5, spec.base);
    sheenGrad.addColorStop(0.76, shadeHex(spec.base, 28));
    sheenGrad.addColorStop(1.0, shadeHex(spec.base, -16));
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(0, 0, w, h);

    // Fine diagonal silk warp/weft threads in both albedo and bump!
    bctx.strokeStyle = 'rgba(255,255,255,0.28)';
    bctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = -h; x < w + h; x += 5) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h * 0.65, h); ctx.stroke();
      bctx.beginPath(); bctx.moveTo(x, 0); bctx.lineTo(x + h * 0.65, h); bctx.stroke();
    }
    bctx.strokeStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < h; y += 6) {
      bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(w, y); bctx.stroke();
    }
  } else if (spec.id === 'bamboo-slip') {
    // Aged split-bamboo longitudinal vascular fibers + horizontal bamboo node joints (`竹节`)
    for (let x = 0; x < w; x += 3) {
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(92,64,24,0.14)' : 'rgba(255,248,220,0.14)';
      ctx.lineWidth = 1 + rand();
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      bctx.strokeStyle = rand() > 0.5 ? '#969696' : '#6c6c6c';
      bctx.beginPath(); bctx.moveTo(x, 0); bctx.lineTo(x, h); bctx.stroke();
    }
    for (const ny of [h * 0.23, h * 0.77]) {
      ctx.fillStyle = 'rgba(78, 52, 18, 0.34)';
      ctx.fillRect(0, ny - 5, w, 10);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, ny); ctx.lineTo(w, ny); ctx.stroke();
      bctx.fillStyle = '#e8e8e8';
      bctx.fillRect(0, ny - 4, w, 8);
    }
  } else if (spec.id === 'crimson-lacquer') {
    // Deep mirror imperial cinnabar lacquer (`故宫雕漆`) + subtle gold cloud dust
    const lacq = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.65);
    lacq.addColorStop(0, '#b91c1c');
    lacq.addColorStop(0.65, '#7f1d1d');
    lacq.addColorStop(1, '#3b0707');
    ctx.fillStyle = lacq;
    ctx.fillRect(0, 0, w, h);
    rctx.fillStyle = '#141414';
    rctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
      ctx.beginPath(); ctx.arc(rand() * w, rand() * h, 0.8 + rand() * 1.8, 0, Math.PI * 2); ctx.fill();
    }
  } else if (spec.id === 'hammered-copper') {
    // Hand-forged dimpled copper (`锤目纹`) + turquoise verdigris edge patina (`铜绿`)
    for (let i = 0; i < 160; i++) {
      const cx = rand() * w;
      const cy = rand() * h;
      const cr = 10 + rand() * 16;
      const dg = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, cr);
      dg.addColorStop(0, 'rgba(255,210,175,0.22)');
      dg.addColorStop(1, 'rgba(60,18,6,0.18)');
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();

      const bg = bctx.createRadialGradient(cx, cy, 1, cx, cy, cr);
      bg.addColorStop(0, '#525252');
      bg.addColorStop(0.85, '#9e9e9e');
      bg.addColorStop(1, '#808080');
      bctx.fillStyle = bg;
      bctx.beginPath(); bctx.arc(cx, cy, cr, 0, Math.PI * 2); bctx.fill();
    }
    // Edge verdigris oxidation
    const pat = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.24, w * 0.5, h * 0.5, w * 0.58);
    pat.addColorStop(0, 'rgba(45,212,191,0)');
    pat.addColorStop(1, 'rgba(45,212,191,0.42)');
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
  } else if (spec.id === 'liquid-mercury') {
    // Mirror-chrome liquid metal ripples
    const chrome = ctx.createLinearGradient(0, 0, w, h);
    chrome.addColorStop(0, '#ffffff');
    chrome.addColorStop(0.25, '#94a3b8');
    chrome.addColorStop(0.5, '#f8fafc');
    chrome.addColorStop(0.75, '#475569');
    chrome.addColorStop(1, '#ffffff');
    ctx.fillStyle = chrome;
    ctx.fillRect(0, 0, w, h);
    rctx.fillStyle = '#080808';
    rctx.fillRect(0, 0, w, h);
  } else if (spec.id === 'saddle-leather') {
    // Full-grain cognac pebble leather (`荔枝纹植鞣革`)
    for (let i = 0; i < 520; i++) {
      const lx = rand() * w;
      const ly = rand() * h;
      const lr = 2 + rand() * 3.5;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(45,18,6,0.14)' : 'rgba(255,210,160,0.08)';
      ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
      bctx.fillStyle = '#a4a4a4';
      bctx.beginPath(); bctx.arc(lx, ly, lr * 0.85, 0, Math.PI * 2); bctx.fill();
    }
  } else if (spec.id === 'hetian-jade') {
    // Warm translucent nephrite mutton-fat jade with soft cloud floccules (`羊脂玉棉絮纹`)
    const jadeGrad = ctx.createRadialGradient(w * 0.45, h * 0.4, 16, w * 0.5, h * 0.5, w * 0.62);
    jadeGrad.addColorStop(0, '#ffffff');
    jadeGrad.addColorStop(0.55, '#d1fae5');
    jadeGrad.addColorStop(1, '#6ee7b7');
    ctx.fillStyle = jadeGrad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.ellipse(rand() * w, rand() * h, 14 + rand() * 28, 5 + rand() * 10, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    rctx.fillStyle = '#222222';
    rctx.fillRect(0, 0, w, h);
  } else if (spec.id === 'wax-seal') {
    // Melted burgundy sealing wax with raised circular intaglio ridge
    const waxGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.1, w * 0.5, h * 0.5, w * 0.52);
    waxGrad.addColorStop(0, '#9f1239');
    waxGrad.addColorStop(0.72, '#881337');
    waxGrad.addColorStop(1, '#4c0519');
    ctx.fillStyle = waxGrad;
    ctx.fillRect(0, 0, w, h);
    bctx.strokeStyle = '#ececec';
    bctx.lineWidth = 14;
    bctx.beginPath();
    bctx.ellipse(w * 0.5, h * 0.5, w * 0.34, h * 0.35, 0, 0, Math.PI * 2);
    bctx.stroke();
  } else if (spec.id === 'terracotta-clay') {
    // Fired Qin terracotta coarse mineral grit
    for (let i = 0; i < 780; i++) {
      const tx = rand() * w;
      const ty = rand() * h;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(55,18,10,0.18)' : 'rgba(255,215,185,0.10)';
      ctx.fillRect(tx, ty, 2 + rand() * 3, 2 + rand() * 3);
      bctx.fillStyle = rand() > 0.5 ? '#505050' : '#adadad';
      bctx.fillRect(tx, ty, 2.5, 2.5);
    }
  } else if (spec.id === 'amber-fossil') {
    // Golden Baltic Amber resin swirls & botanical inclusions
    const amb = ctx.createRadialGradient(w * 0.48, h * 0.42, 12, w * 0.5, h * 0.5, w * 0.6);
    amb.addColorStop(0, '#fef08a');
    amb.addColorStop(0.45, '#f59e0b');
    amb.addColorStop(1, '#78350f');
    ctx.fillStyle = amb;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = rand() > 0.4 ? 'rgba(120,53,15,0.24)' : 'rgba(254,249,195,0.35)';
      ctx.beginPath(); ctx.arc(rand() * w, rand() * h, 2 + rand() * 8, 0, Math.PI * 2); ctx.fill();
    }
  } else if (spec.id === 'mother-of-pearl') {
    // Iridescent abalone nacre rainbow bands
    const nacre = ctx.createLinearGradient(0, 0, w, h);
    nacre.addColorStop(0, '#ecfeff');
    nacre.addColorStop(0.28, '#f5d0fe');
    nacre.addColorStop(0.54, '#ccfbf1');
    nacre.addColorStop(0.78, '#ddd6fe');
    nacre.addColorStop(1, '#fef9c3');
    ctx.fillStyle = nacre;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 45; i++) {
      const y = (i / 45) * h;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(232,121,249,0.16)' : 'rgba(45,212,191,0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.35, y + 16, w * 0.65, y - 16, w, y);
      ctx.stroke();
    }
  } else if (spec.family === 'wood') {
    // Rich cathedral wood grain rings + vessel pores + medullary rays
    for (let i = 0; i < 135; i++) {
      const y = (i / 135) * h + (rand() - 0.5) * 4;
      const darkRing = i % 3 === 0;
      ctx.strokeStyle = darkRing ? (spec.secondary || shadeHex(spec.base, -32)) : shadeHex(spec.base, 14);
      ctx.globalAlpha = darkRing ? (0.22 + rand() * 0.22) : (0.10 + rand() * 0.12);
      ctx.lineWidth = darkRing ? (1.2 + rand() * 2.6) : (0.8 + rand() * 1.5);

      const arch = Math.sin((y / h) * Math.PI) * (18 + rand() * 16);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.28, y + arch, w * 0.72, y - arch * 0.8, w, y + (rand() - 0.5) * 5);
      ctx.stroke();

      bctx.strokeStyle = darkRing ? '#4a4a4a' : '#a8a8a8';
      bctx.lineWidth = ctx.lineWidth;
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.bezierCurveTo(w * 0.28, y + arch, w * 0.72, y - arch * 0.8, w, y);
      bctx.stroke();

      if (darkRing) {
        rctx.strokeStyle = '#c8c8c8'; // Wood pore valleys are slightly rougher
        rctx.lineWidth = ctx.lineWidth;
        rctx.beginPath();
        rctx.moveTo(0, y);
        rctx.bezierCurveTo(w * 0.28, y + arch, w * 0.72, y - arch * 0.8, w, y);
        rctx.stroke();
      }
    }
    // Wood pores / flecks
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < 180; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const len = 6 + rand() * 18;
      ctx.fillStyle = shadeHex(spec.base, -42);
      ctx.fillRect(px, py, len, 1.3);
      bctx.fillStyle = '#282828';
      bctx.fillRect(px, py, len, 1.5);
    }
    ctx.globalAlpha = 1;
  } else if (spec.family === 'metal') {
    // Anisotropic brushed metal sheen + micro-grooves
    const metalBand = ctx.createLinearGradient(0, 0, w, h * 0.4);
    metalBand.addColorStop(0, shadeHex(spec.base, -18));
    metalBand.addColorStop(0.35, shadeHex(spec.base, 32));
    metalBand.addColorStop(0.55, spec.base);
    metalBand.addColorStop(0.82, shadeHex(spec.base, 22));
    metalBand.addColorStop(1, shadeHex(spec.base, -22));
    ctx.fillStyle = metalBand;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 240; i++) {
      const y = rand() * h;
      const hi = i % 2 === 0;
      ctx.strokeStyle = hi ? '#ffffff' : '#000000';
      ctx.globalAlpha = 0.04 + rand() * 0.06;
      ctx.lineWidth = 0.8 + rand() * 0.9;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + (rand() - 0.5) * 1.5); ctx.stroke();

      bctx.strokeStyle = hi ? '#a4a4a4' : '#5c5c5c';
      bctx.lineWidth = 1;
      bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(w, y + (rand() - 0.5) * 1.5); bctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Gold kintsugi foil veins on obsidian-foil
    if (spec.id === 'obsidian-foil') {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
      bctx.strokeStyle = '#e5e5e5';
      rctx.strokeStyle = '#202020';
      for (let v = 0; v < 5; v++) {
        ctx.lineWidth = 1.2 + rand() * 1.8;
        bctx.lineWidth = ctx.lineWidth;
        rctx.lineWidth = ctx.lineWidth;
        let vx = rand() * w;
        let vy = 0;
        ctx.beginPath(); ctx.moveTo(vx, vy);
        bctx.beginPath(); bctx.moveTo(vx, vy);
        rctx.beginPath(); rctx.moveTo(vx, vy);
        while (vy < h) {
          vy += 24 + rand() * 28;
          vx += (rand() - 0.5) * 44;
          ctx.lineTo(vx, vy);
          bctx.lineTo(vx, vy);
          rctx.lineTo(vx, vy);
        }
        ctx.stroke(); bctx.stroke(); rctx.stroke();
      }
    }
  } else if (spec.family === 'paper') {
    // Laid cotton rag paper watermark lines + organic deckle fibers
    ctx.strokeStyle = 'rgba(0,0,0,0.025)';
    bctx.strokeStyle = '#747474';
    for (let y = 0; y < h; y += 7) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(w, y); bctx.stroke();
    }
    for (let i = 0; i < 380; i++) {
      const fx = rand() * w;
      const fy = rand() * h;
      const fl = 3 + rand() * 9;
      const fa = rand() * Math.PI;
      ctx.strokeStyle = rand() > 0.45 ? 'rgba(120,90,55,0.065)' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl); ctx.stroke();

      bctx.strokeStyle = rand() > 0.5 ? '#969696' : '#6a6a6a';
      bctx.beginPath(); bctx.moveTo(fx, fy); bctx.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl); bctx.stroke();
    }
  } else if (spec.family === 'stone') {
    if (spec.id === 'porcelain') {
      // Translucent celadon-white vitreous pooling glaze + subtle crackle (`冰裂纹`)
      const rad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.65);
      rad.addColorStop(0, '#ffffff');
      rad.addColorStop(0.75, '#f1f5f9');
      rad.addColorStop(1, '#dbeafe');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(96, 165, 250, 0.11)';
      bctx.strokeStyle = '#767676';
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 26; i++) {
        const cx = rand() * w;
        const cy = rand() * h;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + (rand() - 0.5) * 90, cy + (rand() - 0.5) * 70);
        ctx.stroke();
      }
    } else {
      // Carved granite mineral crystals (quartz + mica + dark hornblende) & chiselled relief
      for (let i = 0; i < 650; i++) {
        const gx = rand() * w;
        const gy = rand() * h;
        const gr = 0.8 + rand() * 2.8;
        const bright = rand() > 0.52;
        ctx.fillStyle = bright ? 'rgba(255,255,255,0.12)' : 'rgba(10,14,20,0.18)';
        ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();

        bctx.fillStyle = bright ? '#b2b2b2' : '#444444';
        bctx.beginPath(); bctx.arc(gx, gy, gr * 1.1, 0, Math.PI * 2); bctx.fill();

        rctx.fillStyle = bright ? '#555555' : '#e0e0e0'; // Mica sparkles smoother!
        rctx.beginPath(); rctx.arc(gx, gy, gr, 0, Math.PI * 2); rctx.fill();
      }
    }
  } else {
    // Glass / Crystal / Holo caustics & micro-grid
    const caustic = ctx.createLinearGradient(0, 0, w, h);
    caustic.addColorStop(0, hexWithAlpha(spec.base, 0.85));
    caustic.addColorStop(0.48, hexWithAlpha(spec.accent || '#7dd3fc', 0.35));
    caustic.addColorStop(1, hexWithAlpha(spec.secondary || spec.base, 0.82));
    ctx.fillStyle = caustic;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = hexWithAlpha(spec.accent || '#38bdf8', 0.18);
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 2;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 2;

  const bundle = { map, bumpMap, roughnessMap, albedoCanvas, bumpCanvas, roughCanvas };
  pbrSurfaceCache.set(cacheKey, bundle);
  surfaceCache.set(`surf:${spec.id}`, map);
  return bundle;
}

export function getMaterialSurfaceTexture(materialId = 'oak') {
  return getMaterialPBRSet(materialId, 'solid').map;
}

export const getWoodSurfaceTexture = getMaterialSurfaceTexture;

/**
 * Bake or retrieve cached `{ map, bumpMap, roughnessMap }` for ANY (Item × Carrier × Material × TextEffect).
 */
export function getItemTypographyTextures(item, appearance) {
  const matSpec = resolveMaterialSpec(appearance.material);
  const titleText = item.title || item.text || 'Untitled';
  const key = [
    appearance.type,
    matSpec.id,
    appearance.textEffect,
    item.id,
    titleText,
    item.subtitle || '',
    item.category || '',
    item.mastery || 0
  ].join('|');

  if (texCache.has(key)) {
    return texCache.get(key);
  }

  let result;
  if (appearance.type === 'frameless') {
    result = bakeFramelessTextures(item, appearance, matSpec);
  } else if (appearance.type === 'ribbon') {
    result = bakeSilkRibbonBannerTextures(item, appearance, matSpec);
  } else if (appearance.type === 'crystal-sphere' && matSpec.translucent) {
    result = bakeTranslucentCoreTextures(item, appearance, matSpec);
  } else if (appearance.type === 'crystal-sphere' && !matSpec.translucent) {
    result = bakeOpaqueSphereBadgeTextures(item, appearance, matSpec);
  } else if (appearance.type === 'wood-plaque' || appearance.type === 'capsule') {
    result = bakeHorizontalBannerTextures(item, appearance, matSpec);
  } else {
    result = bakeVerticalTabletTextures(item, appearance, matSpec);
  }

  texCache.set(key, result);
  return result;
}

function drawStyledGlyphLine(ctx, bctx, rctx, line, x, y, fx, matSpec) {
  const goldColor = matSpec.gold || '#f6d365';
  const glowColor = matSpec.glow || matSpec.accent || '#38bdf8';

  if (fx === 'engraved') {
    // Sunlit bottom bevel + deep recessed shadow top bevel
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillText(line, x, y + 2.8);
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    ctx.fillText(line, x, y - 2.6);
    ctx.fillStyle = matSpec.text;
    ctx.fillText(line, x, y);
    if (bctx) {
      bctx.fillStyle = '#0c0c0c'; // Deep carved trench
      bctx.fillText(line, x, y);
    }
    if (rctx) {
      rctx.fillStyle = '#dcdcdc'; // Matte carved interior
      rctx.fillText(line, x, y);
    }
  } else if (fx === 'gold-inlay') {
    ctx.shadowColor = 'rgba(0,0,0,0.52)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = goldColor;
    ctx.fillText(line, x, y);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#fffbeb';
    ctx.strokeText(line, x, y - 0.8);
    if (bctx) {
      bctx.fillStyle = '#f5f5f5'; // Raised metallic leaf
      bctx.fillText(line, x, y);
    }
    if (rctx) {
      rctx.fillStyle = '#181818'; // Mirror-smooth metallic gold reflection!
      rctx.fillText(line, x, y);
    }
  } else if (fx === 'embossed') {
    ctx.shadowColor = 'rgba(0,0,0,0.48)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = matSpec.text;
    ctx.fillText(line, x, y);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    if (bctx) {
      bctx.fillStyle = '#ffffff'; // High raised relief
      bctx.fillText(line, x, y);
    }
    if (rctx) {
      rctx.fillStyle = '#383838';
      rctx.fillText(line, x, y);
    }
  } else if (fx === 'neon-ink' || fx === 'internal-etch') {
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(6, 12, 28, 0.78)';
    ctx.strokeText(line, x, y);
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(line, x, y);
    ctx.shadowBlur = 0;
  } else {
    ctx.fillStyle = matSpec.text;
    ctx.fillText(line, x, y);
    if (rctx) {
      rctx.fillStyle = '#323232'; // Glossy ink sheen on matte paper!
      rctx.fillText(line, x, y);
    }
  }
}

/**
 * Dedicated Silk Swallowtail Ribbon Texture Baker (`ribbon` carrier):
 *  - Alpha-cutout swallowtail V-notched ends (`燕尾分叉丝带`)
 *  - Woven jacquard silk twill texture + lustrous fold highlights (or metallic/wood/glass ribbon texture!)
 *  - Double-stitched gold/rim embroidery selvedge along top & bottom edges
 */
function bakeSilkRibbonBannerTextures(item, appearance, matSpec) {
  const w = 1024;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d');

  // Use silk jacquard weave for paper/holo/wood or native metal/stone/glass PBR base
  const variant = ['paper', 'holo'].includes(matSpec.family) ? 'silk' : 'solid';
  const pbr = getMaterialPBRSet(matSpec.id, variant);

  // Build swallowtail silhouette path (deep V-notch on left & right ends + graceful arched top/bottom)
  const notchDepth = 96;
  const padY = 26;
  const defineSwallowtailPath = (c) => {
    c.beginPath();
    c.moveTo(14, padY);
    c.quadraticCurveTo(w * 0.5, padY - 10, w - 14, padY);
    c.lineTo(w - 14 - notchDepth, h * 0.5);
    c.lineTo(w - 14, h - padY);
    c.quadraticCurveTo(w * 0.5, h - padY + 10, 14, h - padY);
    c.lineTo(14 + notchDepth, h * 0.5);
    c.closePath();
  };

  ctx.save();
  defineSwallowtailPath(ctx);
  ctx.clip();

  ctx.drawImage(pbr.albedoCanvas, 0, 0, w, h);
  bctx.drawImage(pbr.bumpCanvas, 0, 0, w, h);
  rctx.drawImage(pbr.roughCanvas, 0, 0, w, h);

  // Add silk satin wave highlight bands so folds shimmer richly
  const silkFold = ctx.createLinearGradient(0, 0, w, 0);
  silkFold.addColorStop(0.0, 'rgba(0,0,0,0.24)');
  silkFold.addColorStop(0.18, 'rgba(255,255,255,0.22)');
  silkFold.addColorStop(0.36, 'rgba(0,0,0,0.10)');
  silkFold.addColorStop(0.52, 'rgba(255,255,255,0.18)');
  silkFold.addColorStop(0.72, 'rgba(0,0,0,0.12)');
  silkFold.addColorStop(0.86, 'rgba(255,255,255,0.24)');
  silkFold.addColorStop(1.0, 'rgba(0,0,0,0.24)');
  ctx.fillStyle = silkFold;
  ctx.fillRect(0, 0, w, h);

  // Embroidered gold / accent selvedge stitch lines along top & bottom edges
  const fx = appearance.textEffect;
  const trimColor = fx === 'gold-inlay' || matSpec.family === 'paper' || matSpec.family === 'wood'
    ? (matSpec.gold || '#eab308')
    : (matSpec.accent || matSpec.rim);

  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(36, padY + 14);
  ctx.quadraticCurveTo(w * 0.5, padY + 4, w - 36, padY + 14);
  ctx.moveTo(36, h - padY - 14);
  ctx.quadraticCurveTo(w * 0.5, h - padY - 4, w - 36, h - padY - 14);
  ctx.stroke();

  // Fine dashed embroidery inner stitch
  ctx.setLineDash([9, 6]);
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.moveTo(64, padY + 24);
  ctx.quadraticCurveTo(w * 0.5, padY + 14, w - 64, padY + 24);
  ctx.moveTo(64, h - padY - 24);
  ctx.quadraticCurveTo(w * 0.5, h - padY - 14, w - 64, h - padY - 24);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Raised stitch relief in bumpMap
  bctx.strokeStyle = '#dcdcdc';
  bctx.lineWidth = 4;
  bctx.beginPath();
  bctx.moveTo(36, padY + 14);
  bctx.quadraticCurveTo(w * 0.5, padY + 4, w - 36, padY + 14);
  bctx.moveTo(36, h - padY - 14);
  bctx.quadraticCurveTo(w * 0.5, h - padY - 4, w - 36, h - padY - 14);
  bctx.stroke();

  // Typography in safe central banner zone (away from swallowtail notches)
  const title = item.title || item.text || 'Untitled';
  const len = title.length;
  const fontSize = len <= 10 ? 78 : (len <= 18 ? 62 : 48);
  ctx.font = `800 ${fontSize}px Georgia, "Noto Serif SC", -apple-system, serif`;
  bctx.font = ctx.font;
  rctx.font = ctx.font;
  const lines = splitLinesSmart(ctx, title, w - 290, 2);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  rctx.textAlign = 'center';
  rctx.textBaseline = 'middle';

  const centerY = item.subtitle ? h * 0.45 : h * 0.50;
  const lineGap = fontSize * 1.10;
  const startY = centerY - ((lines.length - 1) * lineGap) / 2;

  lines.forEach((line, idx) => {
    drawStyledGlyphLine(ctx, bctx, rctx, line, w / 2, startY + idx * lineGap, fx, matSpec);
  });

  if (item.subtitle) {
    ctx.font = '600 24px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = matSpec.sub || matSpec.text;
    const subLine = splitLinesSmart(ctx, item.subtitle, w - 320, 1)[0] || '';
    ctx.fillText(subLine, w / 2, h - 68);
  }

  ctx.restore();

  // Crisp swallowtail rim outline
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 4.5;
  defineSwallowtailPath(ctx);
  ctx.stroke();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 2;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 2;

  return { map, bumpMap, roughnessMap };
}

function bakeFramelessTextures(item, appearance, matSpec) {
  const w = 1024;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const title = item.title || item.text || 'Keyword';
  const fx = appearance.textEffect;
  const mainFill = fx === 'gold-inlay' ? (matSpec.gold || '#fde047') : (matSpec.family === 'paper' ? '#f8fafc' : matSpec.base);
  const strokeFill = matSpec.family === 'holo' || matSpec.family === 'glass' ? (matSpec.accent || '#38bdf8') : (matSpec.rim || '#090d16');

  const len = title.length;
  const fontSize = len <= 10 ? 108 : (len <= 18 ? 82 : 64);
  ctx.font = `900 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  const lines = splitLinesSmart(ctx, title, w - 110, 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const centerY = item.subtitle ? h * 0.46 : h * 0.52;
  const gap = fontSize * 1.08;
  const startY = centerY - ((lines.length - 1) * gap) / 2;

  lines.forEach((line, idx) => {
    const y = startY + idx * gap;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 15;
    ctx.strokeStyle = 'rgba(6, 10, 22, 0.90)';
    ctx.strokeText(line, w / 2, y + 4);

    ctx.lineWidth = 5.5;
    ctx.strokeStyle = strokeFill;
    ctx.strokeText(line, w / 2, y);

    ctx.shadowColor = matSpec.glow || matSpec.accent || '#38bdf8';
    ctx.shadowBlur = fx === 'neon-ink' ? 24 : 8;
    ctx.fillStyle = matSpec.translucent ? '#ffffff' : (luminanceHex(mainFill) < 0.25 ? '#f8fafc' : mainFill);
    ctx.fillText(line, w / 2, y);
    ctx.shadowBlur = 0;
  });

  if (item.subtitle) {
    ctx.font = '600 28px -apple-system, BlinkMacSystemFont, sans-serif';
    const sub = splitLinesSmart(ctx, item.subtitle, w - 140, 1)[0] || '';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(6, 10, 22, 0.88)';
    ctx.strokeText(sub, w / 2, h - 46);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(sub, w / 2, h - 46);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, bumpMap: null, roughnessMap: null };
}

function bakeTranslucentCoreTextures(item, appearance, matSpec) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const glowColor = appearance.textEffect === 'gold-inlay' ? '#fde68a' : (matSpec.glow || matSpec.accent || '#7dd3fc');

  const radial = ctx.createRadialGradient(cx, cy, 18, cx, cy, size * 0.46);
  radial.addColorStop(0, hexWithAlpha(glowColor, appearance.textEffect === 'neon-ink' ? 0.45 : 0.28));
  radial.addColorStop(0.7, hexWithAlpha(matSpec.secondary || '#0284c7', 0.12));
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = hexWithAlpha(glowColor, 0.72);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.41, 0, Math.PI * 2);
  ctx.stroke();

  const title = item.title || item.text || 'Untitled';
  const len = title.length;
  const fontSize = len <= 9 ? 60 : (len <= 16 ? 48 : 38);
  ctx.font = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  const lines = splitLinesSmart(ctx, title, size * 0.72, 2);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const gap = fontSize * 1.14;
  const startY = cy - ((lines.length - 1) * gap) / 2;

  lines.forEach((line, idx) => {
    const y = startY + idx * gap;
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(8, 15, 32, 0.80)';
    ctx.strokeText(line, cx, y);
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 14;
    ctx.fillStyle = appearance.textEffect === 'gold-inlay' ? '#fef08a' : '#ffffff';
    ctx.fillText(line, cx, y);
    ctx.shadowBlur = 0;
  });

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, bumpMap: null, roughnessMap: null };
}

function bakeOpaqueSphereBadgeTextures(item, appearance, matSpec) {
  const w = 768;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d');

  const pbr = getMaterialPBRSet(matSpec.id, 'solid');
  ctx.drawImage(pbr.albedoCanvas, 0, 0, w, h);
  bctx.drawImage(pbr.bumpCanvas, 0, 0, w, h);
  rctx.drawImage(pbr.roughCanvas, 0, 0, w, h);

  ctx.strokeStyle = appearance.textEffect === 'gold-inlay' ? (matSpec.gold || '#f5d061') : matSpec.rim;
  ctx.lineWidth = 8;
  roundRect(ctx, 18, 18, w - 36, h - 36, 48);
  ctx.stroke();

  const title = item.title || item.text || 'Untitled';
  const fontSize = title.length <= 10 ? 70 : (title.length <= 18 ? 54 : 44);
  ctx.font = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, Georgia, serif`;
  bctx.font = ctx.font;
  rctx.font = ctx.font;
  const lines = splitLinesSmart(ctx, title, w - 110, 2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
  rctx.textAlign = 'center'; rctx.textBaseline = 'middle';

  const gap = fontSize * 1.12;
  const cy = item.subtitle ? h * 0.45 : h * 0.52;
  const startY = cy - ((lines.length - 1) * gap) / 2;
  lines.forEach((line, idx) => {
    drawStyledGlyphLine(ctx, bctx, rctx, line, w / 2, startY + idx * gap, appearance.textEffect, matSpec);
  });

  if (item.subtitle) {
    ctx.font = '500 24px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = matSpec.sub || matSpec.text;
    const sub = splitLinesSmart(ctx, item.subtitle, w - 130, 1)[0] || '';
    ctx.fillText(sub, w / 2, h - 48);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return {
    map,
    bumpMap: new THREE.CanvasTexture(bumpCanvas),
    roughnessMap: new THREE.CanvasTexture(roughCanvas)
  };
}

function bakeHorizontalBannerTextures(item, appearance, matSpec) {
  const w = 1024;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d');

  const pbr = getMaterialPBRSet(matSpec.id, 'solid');
  ctx.drawImage(pbr.albedoCanvas, 0, 0, w, h);
  bctx.drawImage(pbr.bumpCanvas, 0, 0, w, h);
  rctx.drawImage(pbr.roughCanvas, 0, 0, w, h);

  const fx = appearance.textEffect;
  const borderCol = fx === 'gold-inlay' || matSpec.id === 'crimson-lacquer'
    ? (matSpec.gold || '#f5d061')
    : matSpec.rim;
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 7;
  if (appearance.type === 'capsule') {
    roundRect(ctx, 22, 20, w - 44, h - 40, 160);
    ctx.stroke();
  } else {
    traceSilhouetteOnCanvas(ctx, matSpec.silhouette || 'live-edge', 0, 0, w, h, 34);
    if (matSpec.id === 'saddle-leather') ctx.setLineDash([12, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  bctx.strokeStyle = '#d8d8d8';
  bctx.lineWidth = 7;
  if (appearance.type === 'capsule') {
    roundRect(bctx, 22, 20, w - 44, h - 40, 160);
  } else {
    traceSilhouetteOnCanvas(bctx, matSpec.silhouette || 'live-edge', 0, 0, w, h, 34);
  }
  bctx.stroke();

  if (item.category) {
    ctx.font = '700 21px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = fx === 'gold-inlay' ? (matSpec.gold || '#f5d061') : (matSpec.sub || matSpec.text);
    ctx.globalAlpha = 0.82;
    ctx.fillText(String(item.category).toUpperCase(), w / 2, 78);
    ctx.globalAlpha = 1;
  }

  const title = item.title || item.text || 'Untitled';
  const len = title.length;
  const fontSize = len <= 10 ? 76 : (len <= 18 ? 60 : 46);
  const useSerif = matSpec.family === 'wood' || matSpec.family === 'stone';
  ctx.font = `800 ${fontSize}px ${useSerif ? 'Georgia, "Noto Serif SC", serif' : '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'}`;
  bctx.font = ctx.font;
  rctx.font = ctx.font;
  const lines = splitLinesSmart(ctx, title, w * 0.64, 2);

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
  rctx.textAlign = 'center'; rctx.textBaseline = 'middle';

  const centerY = item.subtitle ? h * 0.49 : h * 0.53;
  const lineGap = fontSize * 1.12;
  const startY = centerY - ((lines.length - 1) * lineGap) / 2;

  lines.forEach((line, idx) => {
    drawStyledGlyphLine(ctx, bctx, rctx, line, w / 2, startY + idx * lineGap, fx, matSpec);
  });

  if (item.subtitle) {
    ctx.font = '500 23px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = matSpec.sub || matSpec.text;
    const subLine = splitLinesSmart(ctx, item.subtitle, w * 0.60, 1)[0] || '';
    ctx.fillText(subLine, w / 2, h - 68);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return {
    map,
    bumpMap: new THREE.CanvasTexture(bumpCanvas),
    roughnessMap: new THREE.CanvasTexture(roughCanvas)
  };
}

function bakeVerticalTabletTextures(item, appearance, matSpec) {
  const w = 640;
  const h = 860;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d');

  const pbr = getMaterialPBRSet(matSpec.id, 'solid');
  ctx.drawImage(pbr.albedoCanvas, 0, 0, w, h);
  bctx.drawImage(pbr.bumpCanvas, 0, 0, w, h);
  rctx.drawImage(pbr.roughCanvas, 0, 0, w, h);

  const fx = appearance.textEffect;
  const accent = fx === 'gold-inlay' || matSpec.id === 'crimson-lacquer'
    ? (matSpec.gold || '#f5c451')
    : (matSpec.accent || '#38bdf8');
  const isStele = appearance.type === 'stele';
  const sil = matSpec.silhouette || (isStele ? 'arch-stele' : 'deckle-arch');

  // Contour-hugging custom silhouette border (replaces uniform rectangle!)
  ctx.strokeStyle = fx === 'neon-ink' || fx === 'gold-inlay' || matSpec.id === 'crimson-lacquer' ? accent : matSpec.rim;
  ctx.lineWidth = isStele ? 11 : 8;
  if (matSpec.id === 'saddle-leather') ctx.setLineDash([12, 8]);
  traceSilhouetteOnCanvas(ctx, sil, 0, 0, w, h, 42);
  ctx.stroke();
  ctx.setLineDash([]);

  if (matSpec.id === 'porcelain' || matSpec.id === 'crimson-lacquer' || fx === 'gold-inlay') {
    ctx.strokeStyle = hexWithAlpha(accent, 0.55);
    ctx.lineWidth = 3;
    traceSilhouetteOnCanvas(ctx, sil, 0, 0, w, h, 58);
    ctx.stroke();
  }

  bctx.strokeStyle = isStele ? '#3c3c3c' : '#d8d8d8';
  bctx.lineWidth = 8;
  traceSilhouetteOnCanvas(bctx, sil, 0, 0, w, h, 42);
  bctx.stroke();

  // Centered category badge (safe inside pointed/tapered/oval silhouettes!)
  ctx.font = '700 21px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = luminanceHex(matSpec.base) > 0.6 ? matSpec.text : accent;
  ctx.fillText((item.category || 'CONCEPT').toUpperCase().slice(0, 15), w / 2, 165);

  const mastery = Math.max(1, Math.min(5, item.mastery || 3));
  ctx.font = '600 19px sans-serif';
  ctx.fillText('★'.repeat(mastery) + '☆'.repeat(5 - mastery), w / 2, 202);

  const title = item.title || item.text || 'Untitled';
  const len = title.length;
  const fontSize = len <= 9 ? 68 : (len <= 16 ? 52 : 42);
  ctx.font = `800 ${fontSize}px ${isStele || matSpec.family === 'wood' ? 'Georgia, "Noto Serif SC", serif' : '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'}`;
  bctx.font = ctx.font;
  rctx.font = ctx.font;
  const lines = splitLinesSmart(ctx, title, w * 0.62, 3);

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
  rctx.textAlign = 'center'; rctx.textBaseline = 'middle';

  const lineGap = fontSize * 1.16;
  const blockCenterY = item.subtitle ? 395 : 445;
  const startY = blockCenterY - ((lines.length - 1) * lineGap) / 2;

  lines.forEach((line, idx) => {
    drawStyledGlyphLine(ctx, bctx, rctx, line, w / 2, startY + idx * lineGap, fx, matSpec);
  });

  if (item.subtitle) {
    ctx.font = '500 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const subLines = splitLinesSmart(ctx, item.subtitle, w * 0.58, 2);
    ctx.fillStyle = matSpec.sub || matSpec.text;
    subLines.forEach((sl, i) => {
      ctx.fillText(sl, w / 2, 575 + i * 38);
    });
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return {
    map,
    bumpMap: new THREE.CanvasTexture(bumpCanvas),
    roughnessMap: new THREE.CanvasTexture(roughCanvas)
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hashCode(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function hexWithAlpha(hex, alpha) {
  const c = String(hex || '#38bdf8').replace('#', '');
  const n = parseInt(c.length === 3 ? c.split('').map((x) => x + x).join('') : c, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function shadeHex(hex, delta) {
  const c = String(hex || '#1e293b').replace('#', '');
  const n = parseInt(c.length === 3 ? c.split('').map((x) => x + x).join('') : c, 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp(((n >> 16) & 255) + delta);
  const g = clamp(((n >> 8) & 255) + delta);
  const b = clamp((n & 255) + delta);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function luminanceHex(hex) {
  const c = String(hex || '#ffffff').replace('#', '');
  const n = parseInt(c.length === 3 ? c.split('').map((x) => x + x).join('') : c, 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
