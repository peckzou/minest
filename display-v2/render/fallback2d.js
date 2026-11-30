/**
 * Minest Visual Engine v0.1 — Progressive Enhancement & Accessible 2D Renderer (`List` & `Grid`)
 *
 * Implements Blueprint Sections 01, 03, 08:
 *  - Not forced into 3D: renders the exact same ContentItems & Carrier × Material presets in crisp tactile 2D DOM.
 *  - Smooth 100+ item scrolling via CSS `content-visibility: auto`.
 *  - Keyboard & VoiceOver accessible (`role="list"`, `role="listitem"`, `tabindex="0"`, Enter/Space flip & select, Arrow key focus).
 *  - Supports `layout: 'list' | 'grid'` and `motion: 'none' | 'flip' | 'fade'` with automatic `reducedMotion` fallback.
 */

import { resolveMaterialSpec, UNIVERSAL_CARRIERS } from '../core/item-generator.js';
import { defaultAppearanceForIndex } from '../core/schema.js';

export class Accessible2DRenderer {
  constructor(hostEl, callbacks = {}) {
    this.host = hostEl;
    this.callbacks = callbacks; // { onSelectItem }
    this.layout = 'grid'; // 'list' | 'grid'
    this.motion = 'flip'; // 'none' | 'flip' | 'fade'
    this.searchQuery = '';
    this.groupFilter = 'all';
    this.flippedIds = new Set();

    this.root = document.createElement('div');
    this.root.className = 'v2-2d-stage';
    this.root.hidden = true;
    this.host.appendChild(this.root);

    this.bindEvents();
  }

  setVisible(visible) {
    this.root.hidden = !visible;
  }

  isVisible() {
    return !this.root.hidden;
  }

  setMode({ layout, motion } = {}) {
    if (layout === 'list' || layout === 'grid') this.layout = layout;
    if (motion) this.motion = motion;
  }

  render(list, state, selectedItemId = null) {
    this._lastArgs = { list, state, selectedItemId };
    if (this.root.hidden || !list) return;

    const reducedMotion = Boolean(state.exhibition?.environment?.reducedMotion);
    const effectiveMotion = reducedMotion ? 'none' : this.motion;
    const groups = [...new Set((list.items || []).map((it) => it.groupId || it.category).filter(Boolean))];

    const q = this.searchQuery.trim().toLowerCase();
    const filtered = (list.items || []).filter((it) => {
      if (this.groupFilter !== 'all' && (it.groupId || it.category) !== this.groupFilter) return false;
      if (!q) return true;
      return (
        String(it.title || it.text).toLowerCase().includes(q) ||
        String(it.subtitle || '').toLowerCase().includes(q) ||
        String(it.id).toLowerCase().includes(q)
      );
    });

    this.root.innerHTML = `
      <div class="v2-2d-toolbar" role="region" aria-label="2D 视图筛选与布局栏">
        <div class="v2-2d-seg" role="group" aria-label="2D 布局切换">
          <button type="button" class="v2-chip ${this.layout === 'grid' ? 'is-on' : ''}" data-2d-layout="grid">⊞ 网格 Grid</button>
          <button type="button" class="v2-chip ${this.layout === 'list' ? 'is-on' : ''}" data-2d-layout="list">☰ 列表 List</button>
        </div>
        <div class="v2-2d-seg" role="group" aria-label="2D 动效切换">
          <button type="button" class="v2-chip ${effectiveMotion === 'none' ? 'is-on' : ''}" data-2d-motion="none">静止 None</button>
          <button type="button" class="v2-chip ${effectiveMotion === 'flip' ? 'is-on' : ''}" data-2d-motion="flip">翻转 Flip</button>
          <button type="button" class="v2-chip ${effectiveMotion === 'fade' ? 'is-on' : ''}" data-2d-motion="fade">渐显 Fade</button>
          <button type="button" class="v2-chip ${effectiveMotion === 'conveyor' ? 'is-on' : ''}" data-2d-motion="conveyor">⛓ 传送带 Conveyor</button>
        </div>
        <input type="search" class="v2-2d-search" placeholder="筛选关键词 / 释义 (${filtered.length}/${list.items.length})…" value="${esc(this.searchQuery)}" aria-label="搜索关键词" />
        <select class="v2-2d-group-sel" aria-label="按分组筛选">
          <option value="all">全部分组 (${groups.length})</option>
          ${groups.map((g) => `<option value="${esc(g)}" ${this.groupFilter === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}
        </select>
      </div>

      <div class="v2-2d-collection is-${this.layout} motion-${effectiveMotion}" role="list" aria-label="${esc(list.title)}">
        ${filtered.map((it, idx) => this.renderItemMarkup(it, state.appearances[it.id] || defaultAppearanceForIndex(idx), idx, it.id === selectedItemId, effectiveMotion)).join('')}
      </div>
    `;
  }

  renderItemMarkup(item, appearance, index, isSelected, effectiveMotion) {
    const mat = resolveMaterialSpec(appearance.material);
    const carrierInfo = UNIVERSAL_CARRIERS.find((c) => c.id === appearance.type) || UNIVERSAL_CARRIERS[2];
    const isFlipped = this.flippedIds.has(item.id);
    const title = item.title || item.text || 'Untitled';
    const statusLabel = item.status || (item.complete ? 'mastered' : 'learning');

    const styleVars = [
      `--it-bg:${mat.base}`,
      `--it-bg2:${mat.secondary || mat.base}`,
      `--it-rim:${mat.rim}`,
      `--it-fg:${mat.text}`,
      `--it-sub:${mat.sub || mat.text}`,
      `--it-acc:${mat.accent || '#38bdf8'}`,
      `--it-delay:${Math.min(index * 16, 360)}ms`
    ].join(';');

    const aria = `${title}${item.subtitle ? `，${item.subtitle}` : ''}，载体 ${carrierInfo.label}，材质 ${mat.label}，状态 ${statusLabel}`;

    return `
      <article
        class="v2-2d-item carrier-${esc(appearance.type)} fam-${esc(mat.family)} fx-${esc(appearance.textEffect)} ${isSelected ? 'is-selected' : ''} ${isFlipped ? 'is-flipped' : ''}"
        style="${styleVars}"
        role="listitem"
        tabindex="0"
        data-item-id="${esc(item.id)}"
        aria-label="${esc(aria)}"
      >
        <div class="v2-2d-card-inner">
          <div class="v2-2d-face v2-2d-front">
            <header class="v2-2d-meta">
              <span class="v2-2d-cat">${esc(item.category || item.groupId || 'ITEM')}</span>
              <span class="v2-2d-status status-${esc(statusLabel)}">${esc(statusLabel)}</span>
            </header>
            <h4 class="v2-2d-title">${esc(title)}</h4>
            ${item.subtitle ? `<p class="v2-2d-sub">${esc(item.subtitle)}</p>` : ''}
            <footer class="v2-2d-foot">
              <span>${carrierInfo.icon} ${esc(mat.id)}</span>
              <code>${esc(item.id)}</code>
            </footer>
          </div>
          ${effectiveMotion === 'flip' ? `
            <div class="v2-2d-face v2-2d-back" aria-hidden="${!isFlipped}">
              <div class="v2-2d-back-label">释义与结构关系 · 背面</div>
              <strong>${esc(title)}</strong>
              <p>${esc(item.subtitle || '暂无补充释义')}</p>
              <div class="v2-2d-tags">
                ${(item.tags || []).map((t) => `<span>#${esc(t)}</span>`).join('')}
                ${(item.relations || []).length ? `<span>关联: ${esc(item.relations.join(', '))}</span>` : ''}
              </div>
            </div>
          ` : ''}
        </div>
      </article>
    `;
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const layoutBtn = e.target.closest('[data-2d-layout]');
      if (layoutBtn) {
        this.layout = layoutBtn.getAttribute('data-2d-layout');
        if (this._lastArgs) this.render(this._lastArgs.list, this._lastArgs.state, this._lastArgs.selectedItemId);
        if (this.callbacks.onModeChange) this.callbacks.onModeChange({ layout: this.layout, motion: this.motion });
        return;
      }

      const motionBtn = e.target.closest('[data-2d-motion]');
      if (motionBtn) {
        this.motion = motionBtn.getAttribute('data-2d-motion');
        if (this._lastArgs) this.render(this._lastArgs.list, this._lastArgs.state, this._lastArgs.selectedItemId);
        if (this.callbacks.onModeChange) this.callbacks.onModeChange({ layout: this.layout, motion: this.motion });
        return;
      }

      const card = e.target.closest('.v2-2d-item');
      if (card) {
        this.activateCard(card);
      }
    });

    this.root.addEventListener('input', (e) => {
      if (e.target.classList.contains('v2-2d-search')) {
        this.searchQuery = e.target.value;
        if (this._lastArgs) {
          this.render(this._lastArgs.list, this._lastArgs.state, this._lastArgs.selectedItemId);
          const input = this.root.querySelector('.v2-2d-search');
          if (input) {
            input.focus();
            input.setSelectionRange(this.searchQuery.length, this.searchQuery.length);
          }
        }
      }
    });

    this.root.addEventListener('change', (e) => {
      if (e.target.classList.contains('v2-2d-group-sel')) {
        this.groupFilter = e.target.value;
        if (this._lastArgs) this.render(this._lastArgs.list, this._lastArgs.state, this._lastArgs.selectedItemId);
      }
    });

    // Keyboard accessibility: Enter/Space flips & selects; Arrow keys navigate items
    this.root.addEventListener('keydown', (e) => {
      const card = e.target.closest('.v2-2d-item');
      if (!card) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.activateCard(card);
      } else if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
        const all = [...this.root.querySelectorAll('.v2-2d-item')];
        const idx = all.indexOf(card);
        if (idx < 0) return;
        e.preventDefault();
        const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
        const next = all[(idx + delta + all.length) % all.length];
        next?.focus();
      }
    });
  }

  activateCard(cardEl) {
    const id = cardEl.getAttribute('data-item-id');
    if (!id) return;
    if (this.motion === 'flip' && !this._lastArgs?.state?.exhibition?.environment?.reducedMotion) {
      if (this.flippedIds.has(id)) this.flippedIds.delete(id);
      else this.flippedIds.add(id);
      cardEl.classList.toggle('is-flipped', this.flippedIds.has(id));
    }
    if (this.callbacks.onSelectItem && this._lastArgs?.list) {
      const item = this._lastArgs.list.items.find((x) => x.id === id) || null;
      this.callbacks.onSelectItem(item, null);
    }
  }
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}
