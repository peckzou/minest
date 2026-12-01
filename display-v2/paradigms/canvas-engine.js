/**
 * Paradigm 03 — Infinite Spatial Canvas / Whiteboard Engine (`paradigms/canvas-engine.js`)
 *
 * Miro / FigJam / Muse style infinite 2D zoomable & pannable spatial board:
 *  - Pan (`drag background`) + cursor-centered Wheel Zoom (`0.35x` .. `2.20x`)
 *  - Freeform drag any generated Item Carrier node anywhere on the infinite board
 *  - Translucent Category Zone Frames + live SVG Bezier semantic relation curves
 *  - Interactive "🔗 连线模式": click Node A then Node B to create/toggle a live semantic connection!
 *  - One-click layout generators: `✨ 主题星团分区` (Cluster Zones) & `🌀 放射思维导图` (Radial Mindmap)
 */

import { computeItemVisualSkinVars } from '../core/host-paradigms.js?v=10p10';
import { defaultAppearanceForIndex } from '../core/schema.js?v=10p10';

export class InfiniteCanvasEngine {
  constructor(hostEl, callbacks = {}) {
    this.host = hostEl;
    this.callbacks = callbacks;
    this.root = document.createElement('div');
    this.root.className = 'v2-p-canvas';
    this.root.hidden = true;
    this.host.appendChild(this.root);

    this.panX = 80;
    this.panY = 70;
    this.zoom = 0.86;
    this.linkMode = false;
    this.linkSourceId = null;

    this.layoutsByListId = new Map(); // listId -> { positions: Map<id, {x,y}>, zones: [], customEdges: [] }
    this.dragState = null;

    this.buildShell();
    this.bindEvents();
  }

  buildShell() {
    this.root.innerHTML = `
      <div class="ic-toolbar">
        <button type="button" class="v2-glass-icon" data-ic-act="cluster" title="主题分区排布">⊞</button>
        <button type="button" class="v2-glass-icon" data-ic-act="mindmap" title="放射导图排布">✴</button>
        <button type="button" class="v2-glass-icon" id="btn-ic-link-mode" title="连线两节点">🔗</button>
        <button type="button" class="v2-glass-icon" data-ic-act="fit" title="居中全览">⟲</button>
        <span class="ic-zoom-readout" id="ic-zoom-label">86%</span>
      </div>
      <div class="ic-surface" id="ic-surface">
        <div class="ic-world" id="ic-world">
          <div class="ic-zones" id="ic-zones"></div>
          <svg class="ic-edges" id="ic-edges" width="4000" height="3000" viewBox="-1000 -800 4000 3000"></svg>
          <div class="ic-nodes" id="ic-nodes"></div>
        </div>
      </div>
    `;
    this.surfaceEl = this.root.querySelector('#ic-surface');
    this.worldEl = this.root.querySelector('#ic-world');
    this.zonesEl = this.root.querySelector('#ic-zones');
    this.edgesSvg = this.root.querySelector('#ic-edges');
    this.nodesEl = this.root.querySelector('#ic-nodes');
    this.zoomLabel = this.root.querySelector('#ic-zoom-label');
  }

  setVisible(v) {
    this.root.hidden = !v;
  }

  ensureLayout(list, mode = 'cluster') {
    let data = this.layoutsByListId.get(list.id);
    if (!data || data.count !== list.items.length) {
      data = this.computeLayout(list, mode);
      this.layoutsByListId.set(list.id, data);
    }
    return data;
  }

  computeLayout(list, mode = 'cluster') {
    const positions = new Map();
    const zones = [];
    const existing = this.layoutsByListId.get(list.id);
    const customEdges = existing ? existing.customEdges : [];

    if (mode === 'mindmap') {
      const n = list.items.length;
      zones.push({ title: `${list.shortTitle || '核心导图'}`, x: 420, y: 270, w: 260, h: 110, isHub: true });
      list.items.forEach((it, idx) => {
        const ring = idx < 10 ? 0 : (idx < 28 ? 1 : 2);
        const radius = 310 + ring * 255;
        const ringTotal = ring === 0 ? Math.min(10, n) : (ring === 1 ? Math.min(18, n - 10) : n - 28);
        const ringIdx = ring === 0 ? idx : (ring === 1 ? idx - 10 : idx - 28);
        const angle = (ringIdx / Math.max(1, ringTotal)) * Math.PI * 2 - Math.PI / 2;
        positions.set(it.id, {
          x: Math.round(450 + Math.cos(angle) * radius),
          y: Math.round(280 + Math.sin(angle) * radius * 0.78)
        });
      });
    } else {
      // Cluster by category/groupId into spacious Miro Zone Frames
      const groups = new Map();
      for (const it of list.items) {
        const g = it.category || it.groupId || 'General';
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g).push(it);
      }
      const groupEntries = [...groups.entries()];
      const zoneCols = Math.max(2, Math.ceil(Math.sqrt(groupEntries.length)));

      groupEntries.forEach(([gName, gItems], gIdx) => {
        const zc = gIdx % zoneCols;
        const zr = Math.floor(gIdx / zoneCols);
        const innerCols = Math.min(3, Math.max(2, Math.ceil(Math.sqrt(gItems.length))));
        const innerRows = Math.ceil(gItems.length / innerCols);
        const zoneW = innerCols * 230 + 48;
        const zoneH = innerRows * 136 + 68;
        const zx = zc * 760 + 40;
        const zy = zr * 520 + 40;

        zones.push({ title: `${gName} (${gItems.length})`, x: zx, y: zy, w: zoneW, h: zoneH });
        gItems.forEach((it, k) => {
          positions.set(it.id, {
            x: zx + 24 + (k % innerCols) * 230,
            y: zy + 50 + Math.floor(k / innerCols) * 136
          });
        });
      });
    }

    return { count: list.items.length, positions, zones, customEdges };
  }

  applyTransform() {
    this.worldEl.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
    this.surfaceEl.style.backgroundPosition = `${this.panX}px ${this.panY}px`;
    if (this.zoomLabel) this.zoomLabel.textContent = `${Math.round(this.zoom * 100)}%`;
  }

  render(list, state, selectedItemId = null) {
    this._ctx = { list, state, selectedItemId };
    if (this.root.hidden || !list) return;

    const layout = this.ensureLayout(list);
    this.zonesEl.innerHTML = layout.zones.map((z) => `
      <div class="ic-zone-frame ${z.isHub ? 'is-hub' : ''}" style="left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px">
        <span class="ic-zone-label">${esc(z.title)}</span>
      </div>
    `).join('');

    this.nodesEl.innerHTML = list.items.map((it, idx) => {
      const pos = layout.positions.get(it.id) || { x: 80 + idx * 40, y: 80 };
      const app = state.appearances[it.id] || defaultAppearanceForIndex(idx);
      const skin = computeItemVisualSkinVars(app);
      const isLinkSrc = this.linkSourceId === it.id;
      return `
        <div
          class="ic-node carrier-${esc(app.type)} ${skin.isGlassOrHolo ? 'is-glass' : ''} ${it.id === selectedItemId ? 'is-selected' : ''} ${isLinkSrc ? 'is-link-src' : ''}"
          style="left:${pos.x}px;top:${pos.y}px;${skin.cssText}"
          data-ic-node="${esc(it.id)}"
        >
          <div class="ic-node-meta">
            <span>${skin.carrier.icon}</span>
            <span>${esc(it.category || '')}</span>
          </div>
          <strong>${esc(it.title || it.text)}</strong>
          ${it.subtitle ? `<small>${esc(it.subtitle.slice(0, 42))}</small>` : ''}
        </div>
      `;
    }).join('');

    this.redrawEdges(list, layout);
    this.applyTransform();
  }

  redrawEdges(list, layout) {
    const edges = [];
    const validIds = new Set(list.items.map((x) => x.id));

    // 1. Item schema `relations`
    for (const it of list.items) {
      for (const relId of it.relations || []) {
        if (validIds.has(relId)) edges.push([it.id, relId, false]);
      }
    }
    // 2. Sequential chain within small sets if zero explicit relations so the graph shows flow
    if (edges.length === 0 && list.items.length <= 36) {
      for (let i = 0; i < list.items.length - 1; i++) {
        if ((list.items[i].category || '') === (list.items[i + 1].category || '')) {
          edges.push([list.items[i].id, list.items[i + 1].id, false]);
        }
      }
    }
    // 3. User-created custom links
    for (const [a, b] of layout.customEdges) {
      if (validIds.has(a) && validIds.has(b)) edges.push([a, b, true]);
    }

    const paths = edges.map(([aId, bId, isCustom]) => {
      const p1 = layout.positions.get(aId);
      const p2 = layout.positions.get(bId);
      if (!p1 || !p2) return '';
      const x1 = p1.x + 102;
      const y1 = p1.y + 48;
      const x2 = p2.x + 102;
      const y2 = p2.y + 48;
      const dx = Math.abs(x2 - x1) * 0.45;
      return `<path d="M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}" stroke="${isCustom ? '#f59e0b' : 'rgba(56,189,248,0.48)'}" stroke-width="${isCustom ? 3 : 2}" fill="none" stroke-dasharray="${isCustom ? 'none' : '6 4'}" />`;
    }).join('');

    this.edgesSvg.innerHTML = paths;
  }

  fitToScreen() {
    if (!this._ctx?.list) return;
    const layout = this.ensureLayout(this._ctx.list);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of layout.positions.values()) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x + 210);
      maxY = Math.max(maxY, p.y + 110);
    }
    if (!Number.isFinite(minX)) return;
    const rect = this.surfaceEl.getBoundingClientRect();
    const contentW = Math.max(400, maxX - minX + 120);
    const contentH = Math.max(300, maxY - minY + 120);
    this.zoom = Math.max(0.38, Math.min(1.15, Math.min(rect.width / contentW, rect.height / contentH)));
    this.panX = Math.round((rect.width - (maxX + minX) * this.zoom) * 0.5);
    this.panY = Math.round((rect.height - (maxY + minY) * this.zoom) * 0.5);
    this.applyTransform();
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const actBtn = e.target.closest('[data-ic-act]');
      if (actBtn && this._ctx) {
        const act = actBtn.getAttribute('data-ic-act');
        if (act === 'cluster' || act === 'mindmap') {
          this.layoutsByListId.set(this._ctx.list.id, this.computeLayout(this._ctx.list, act));
          this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
          this.fitToScreen();
        } else if (act === 'fit') {
          this.fitToScreen();
        }
        return;
      }

      if (e.target.id === 'btn-ic-link-mode') {
        this.linkMode = !this.linkMode;
        this.linkSourceId = null;
        e.target.classList.toggle('v2-btn-primary', this.linkMode);
        e.target.textContent = this.linkMode ? '🔗 请点击两个节点连线…' : '🔗 连线模式';
        return;
      }
    });

    this.surfaceEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = this.surfaceEl.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const prevZoom = this.zoom;
      const nextZoom = Math.max(0.35, Math.min(2.2, prevZoom * Math.exp(-e.deltaY * 0.0014)));
      this.panX = mx - ((mx - this.panX) / prevZoom) * nextZoom;
      this.panY = my - ((my - this.panY) / prevZoom) * nextZoom;
      this.zoom = nextZoom;
      this.applyTransform();
    }, { passive: false });

    this.surfaceEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const nodeEl = e.target.closest('[data-ic-node]');
      if (nodeEl && this._ctx) {
        const id = nodeEl.getAttribute('data-ic-node');
        if (this.linkMode) {
          if (!this.linkSourceId) {
            this.linkSourceId = id;
            this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
          } else if (this.linkSourceId !== id) {
            const layout = this.ensureLayout(this._ctx.list);
            layout.customEdges.push([this.linkSourceId, id]);
            this.linkSourceId = null;
            this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
          }
          return;
        }

        const layout = this.ensureLayout(this._ctx.list);
        const startPos = layout.positions.get(id) || { x: 0, y: 0 };
        this.dragState = {
          type: 'node',
          id,
          el: nodeEl,
          startX: e.clientX,
          startY: e.clientY,
          origX: startPos.x,
          origY: startPos.y,
          moved: false
        };
      } else {
        this.dragState = {
          type: 'pan',
          startX: e.clientX,
          startY: e.clientY,
          origPanX: this.panX,
          origPanY: this.panY
        };
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.dragState) return;
      if (this.dragState.type === 'pan') {
        this.panX = this.dragState.origPanX + (e.clientX - this.dragState.startX);
        this.panY = this.dragState.origPanY + (e.clientY - this.dragState.startY);
        this.applyTransform();
      } else if (this.dragState.type === 'node' && this._ctx) {
        const dx = (e.clientX - this.dragState.startX) / this.zoom;
        const dy = (e.clientY - this.dragState.startY) / this.zoom;
        if (Math.hypot(dx, dy) > 3) this.dragState.moved = true;
        const nx = Math.round(this.dragState.origX + dx);
        const ny = Math.round(this.dragState.origY + dy);
        const layout = this.ensureLayout(this._ctx.list);
        layout.positions.set(this.dragState.id, { x: nx, y: ny });
        this.dragState.el.style.left = `${nx}px`;
        this.dragState.el.style.top = `${ny}px`;
        this.redrawEdges(this._ctx.list, layout);
      }
    });

    window.addEventListener('pointerup', () => {
      if (!this.dragState) return;
      const st = this.dragState;
      this.dragState = null;
      if (st.type === 'node' && !st.moved && this._ctx) {
        const item = this._ctx.list.items.find((x) => x.id === st.id) || null;
        this.callbacks.onSelectItem?.(item);
      }
    });
  }
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
