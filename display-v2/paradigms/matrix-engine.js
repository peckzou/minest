/**
 * Paradigm 09 — Periodic Elemental Table & Faceted Pivot Matrix (`paradigms/matrix-engine.js`)
 *
 * Scientific bird's-eye analytical workbench for 30–100+ items:
 *  - Mode A: `periodic` — Mendeleev-inspired Elemental Tile Table (atomic number `#01..#100`, bold 2-letter
 *    Elemental Symbol `Ex`, `Ph`, `Or`, full keyword & interactive category highlight filter + hover Loupe zoom!)
 *  - Mode B: `pivot` — 2D Cross-Tabulation Matrix (`Rows = Category / Group` × `Columns = Mastery Stage`)
 *  - Color Lens: switch between `material` (V2 Carrier × Material skin) and `heatmap` (Mastery 1–5 thermal color scale)
 */

import { computeItemVisualSkinVars, deriveElementSymbol } from '../core/host-paradigms.js?v=10p10';
import { defaultAppearanceForIndex } from '../core/schema.js?v=10p10';

const HEATMAP_COLORS = {
  1: { bg: '#450a0a', rim: '#f87171', fg: '#fecaca' },
  2: { bg: '#431407', rim: '#fb923c', fg: '#fed7aa' },
  3: { bg: '#3f2e05', rim: '#facc15', fg: '#fef08a' },
  4: { bg: '#083344', rim: '#38bdf8', fg: '#bae6fd' },
  5: { bg: '#064e3b', rim: '#34d399', fg: '#a7f3d0' }
};

export class PeriodicMatrixEngine {
  constructor(hostEl, callbacks = {}) {
    this.host = hostEl;
    this.callbacks = callbacks;
    this.root = document.createElement('div');
    this.root.className = 'v2-p-matrix';
    this.root.hidden = true;
    this.host.appendChild(this.root);

    this.matrixMode = 'periodic'; // 'periodic' | 'pivot'
    this.colorLens = 'material';  // 'material' | 'heatmap'
    this.highlightGroup = null;

    this.bindEvents();
  }

  setVisible(v) {
    this.root.hidden = !v;
  }

  render(list, state, selectedItemId = null) {
    this._ctx = { list, state, selectedItemId };
    if (this.root.hidden || !list) return;

    const groups = [...new Set(list.items.map((it) => it.category || it.groupId || 'General'))];

    this.root.innerHTML = `
      <header class="mx-topbar">
        <div class="v2-2d-seg">
          <button type="button" class="v2-chip ${this.matrixMode === 'periodic' ? 'is-on' : ''}" data-mx-mode="periodic" title="元素周期阵列">🧪 周期</button>
          <button type="button" class="v2-chip ${this.matrixMode === 'pivot' ? 'is-on' : ''}" data-mx-mode="pivot" title="交叉透视矩阵">📊 透视</button>
        </div>
        <div class="v2-2d-seg">
          <button type="button" class="v2-chip ${this.colorLens === 'material' ? 'is-on' : ''}" data-mx-lens="material" title="载体材质原色">🎨</button>
          <button type="button" class="v2-chip ${this.colorLens === 'heatmap' ? 'is-on' : ''}" data-mx-lens="heatmap" title="掌握度热力图">🔥</button>
        </div>
        <div class="mx-group-pills">
          <button type="button" class="v2-fam-tab ${!this.highlightGroup ? 'is-on' : ''}" data-mx-grp="">ALL</button>
          ${groups.slice(0, 10).map((g) => `
            <button type="button" class="v2-fam-tab ${this.highlightGroup === g ? 'is-on' : ''}" data-mx-grp="${esc(g)}">${esc(g)}</button>
          `).join('')}
        </div>
      </header>

      <div class="mx-body">
        ${this.matrixMode === 'periodic'
          ? this.renderPeriodicGrid(list, state, selectedItemId)
          : this.renderPivotTable(list, state, groups, selectedItemId)}
      </div>
    `;
  }

  renderPeriodicGrid(list, state, selectedItemId) {
    return `
      <div class="mx-periodic-grid" role="list">
        ${list.items.map((it, idx) => {
          const symbol = deriveElementSymbol(it.title || it.text);
          const grp = it.category || it.groupId || 'General';
          const dimmed = this.highlightGroup && this.highlightGroup !== grp;
          const styleStr = this.computeTileStyle(it, state.appearances[it.id] || defaultAppearanceForIndex(idx));
          return `
            <button
              type="button"
              class="mx-elem-tile ${it.id === selectedItemId ? 'is-selected' : ''} ${dimmed ? 'is-dimmed' : ''}"
              style="${styleStr}"
              data-mx-item="${esc(it.id)}"
              title="${esc(it.title || it.text)} — ${esc(it.subtitle || '')}"
            >
              <div class="mx-elem-top">
                <span>${idx + 1}</span>
                <small>${esc(grp.slice(0, 7))}</small>
              </div>
              <strong class="mx-elem-sym">${esc(symbol)}</strong>
              <span class="mx-elem-name">${esc(it.title || it.text)}</span>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  renderPivotTable(list, state, groups, selectedItemId) {
    const tiers = [
      { label: 'Lv.1–2 初识 New', match: (m) => m <= 2 },
      { label: 'Lv.3 研习中 Learning', match: (m) => m === 3 },
      { label: 'Lv.4 熟悉 Reviewing', match: (m) => m === 4 },
      { label: 'Lv.5 精通 Mastered', match: (m) => m >= 5 }
    ];

    return `
      <table class="mx-pivot-table">
        <thead>
          <tr>
            <th>学科 / 分组</th>
            ${tiers.map((t) => `<th>${esc(t.label)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${groups.map((grp) => {
            if (this.highlightGroup && this.highlightGroup !== grp) return '';
            const rowItems = list.items.filter((it) => (it.category || it.groupId || 'General') === grp);
            return `
              <tr>
                <th class="mx-row-head">${esc(grp)} <small>(${rowItems.length})</small></th>
                ${tiers.map((tier) => {
                  const cellItems = rowItems.filter((it) => tier.match(it.mastery || 3));
                  return `
                    <td>
                      <div class="mx-pivot-cell">
                        ${cellItems.map((it) => {
                          const styleStr = this.computeTileStyle(it, state.appearances[it.id] || defaultAppearanceForIndex(0));
                          return `
                            <button type="button" class="mx-mini-chip ${it.id === selectedItemId ? 'is-selected' : ''}" style="${styleStr}" data-mx-item="${esc(it.id)}">
                              <b>${esc(deriveElementSymbol(it.title || it.text))}</b> ${esc(it.title || it.text)}
                            </button>
                          `;
                        }).join('')}
                      </div>
                    </td>
                  `;
                }).join('')}
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  computeTileStyle(item, appearance) {
    if (this.colorLens === 'heatmap') {
      const m = Math.max(1, Math.min(5, item.mastery || 3));
      const hc = HEATMAP_COLORS[m];
      return `--sk-bg:${hc.bg};--sk-rim:${hc.rim};--sk-fg:${hc.fg};--sk-sub:${hc.fg}`;
    }
    return computeItemVisualSkinVars(appearance).cssText;
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const modeBtn = e.target.closest('[data-mx-mode]');
      if (modeBtn && this._ctx) {
        this.matrixMode = modeBtn.getAttribute('data-mx-mode');
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
        return;
      }

      const lensBtn = e.target.closest('[data-mx-lens]');
      if (lensBtn && this._ctx) {
        this.colorLens = lensBtn.getAttribute('data-mx-lens');
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
        return;
      }

      const grpBtn = e.target.closest('[data-mx-grp]');
      if (grpBtn && this._ctx) {
        const g = grpBtn.getAttribute('data-mx-grp');
        this.highlightGroup = g || null;
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
        return;
      }

      const itemBtn = e.target.closest('[data-mx-item]');
      if (itemBtn && this._ctx) {
        const id = itemBtn.getAttribute('data-mx-item');
        const item = this._ctx.list.items.find((x) => x.id === id) || null;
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
