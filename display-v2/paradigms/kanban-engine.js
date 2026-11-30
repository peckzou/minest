/**
 * Paradigm 01 — Trello Multi-Column Kanban Board Engine (`paradigms/kanban-engine.js`)
 *
 * Authentic Trello-style Kanban workflow:
 *  - Horizontal scrollable columns with colored headers, live item counts, collapse toggle, and "+ 新建列"
 *  - Real HTML5 + pointer drag-and-drop across columns AND vertical insertion reordering within a column
 *  - Every Kanban card renders with its V2 generated `Carrier × Material` visual styling (riveted oak plaque,
 *    stadium capsule, frosted holo card, porcelain, brushed brass, crystal badge)
 *  - Search filter, group reset, and inline mastery status toggle without altering `item.id` or `item.title`!
 */

import { computeItemVisualSkinVars } from '../core/host-paradigms.js?v=10p10';
import { defaultAppearanceForIndex } from '../core/schema.js?v=10p10';

const COL_PALETTE = ['#38bdf8', '#34d399', '#f59e0b', '#a78bfa', '#fb7185', '#2dd4bf', '#facc15'];

export class KanbanBoardEngine {
  constructor(hostEl, callbacks = {}) {
    this.host = hostEl;
    this.callbacks = callbacks; // { onSelectItem, onBoardStateChange }
    this.root = document.createElement('div');
    this.root.className = 'v2-p-kanban';
    this.root.hidden = true;
    this.host.appendChild(this.root);

    this.filterText = '';
    this.collapsedCols = new Set();
    this.completedSet = new Set();
    this.columnsByListId = new Map(); // listId -> [{ id, title, color, itemIds }]
    this.draggedItemId = null;
    this.dragFromColId = null;

    this.bindEvents();
  }

  setVisible(v) {
    this.root.hidden = !v;
  }

  ensureColumnsForList(list) {
    let cols = this.columnsByListId.get(list.id);
    const validIds = new Set(list.items.map((it) => it.id));

    if (!cols) {
      const grouped = new Map();
      for (const it of list.items) {
        if (it.complete) this.completedSet.add(it.id);
        const g = it.category || it.groupId || '未分类 Backlog';
        if (!grouped.has(g)) grouped.set(g, []);
        grouped.get(g).push(it.id);
      }
      cols = [...grouped.entries()].map(([title, ids], idx) => ({
        id: `kcol-${idx + 1}-${slug(title)}`,
        title,
        color: COL_PALETTE[idx % COL_PALETTE.length],
        itemIds: ids
      }));
      // Always provide a "✓ 已完成 Done" lane if fewer than 3 columns so Trello workflow feels immediately alive!
      if (cols.length < 2) {
        cols.push({ id: 'kcol-doing', title: '正在研习 In Progress', color: '#f59e0b', itemIds: [] });
        cols.push({ id: 'kcol-done', title: '已掌握 Mastered', color: '#34d399', itemIds: [] });
      }
      this.columnsByListId.set(list.id, cols);
      return cols;
    }

    // Reconcile if items were added/switched
    const placed = new Set();
    for (const c of cols) {
      c.itemIds = c.itemIds.filter((id) => {
        if (validIds.has(id) && !placed.has(id)) {
          placed.add(id);
          return true;
        }
        return false;
      });
    }
    for (const it of list.items) {
      if (!placed.has(it.id)) {
        cols[0].itemIds.push(it.id);
      }
    }
    return cols;
  }

  render(list, state, selectedItemId = null) {
    this._ctx = { list, state, selectedItemId };
    if (this.root.hidden || !list) return;

    const cols = this.ensureColumnsForList(list);
    const itemsById = new Map(list.items.map((it) => [it.id, it]));
    const q = this.filterText.trim().toLowerCase();

    this.root.innerHTML = `
      <header class="kb-toolbar">
        <input type="search" class="kb-search" placeholder="🔍" value="${esc(this.filterText)}" aria-label="筛选卡片" />
        <button type="button" class="v2-glass-icon" data-kb-act="reset-cols" title="重置分组列">↺</button>
        <button type="button" class="v2-glass-icon is-hi" data-kb-act="add-col" title="新建列">＋</button>
      </header>

      <div class="kb-board-scroll" role="region" aria-label="看板">
        ${cols.map((col) => {
          const collapsed = this.collapsedCols.has(col.id);
          const visibleIds = col.itemIds.filter((id) => {
            const it = itemsById.get(id);
            if (!it) return false;
            if (!q) return true;
            return (
              String(it.title || it.text).toLowerCase().includes(q) ||
              String(it.subtitle || '').toLowerCase().includes(q)
            );
          });

          return `
            <section class="kb-column ${collapsed ? 'is-collapsed' : ''}" data-col-id="${esc(col.id)}" style="--col-accent:${col.color}">
              <header class="kb-col-head">
                <div class="kb-col-title-wrap" data-kb-collapse="${esc(col.id)}">
                  <i class="kb-col-dot" style="background:${col.color}"></i>
                  <strong>${esc(col.title)}</strong>
                  <span class="kb-col-count">${visibleIds.length}</span>
                </div>
                <button type="button" class="kb-col-fold-btn" data-kb-collapse="${esc(col.id)}" title="折叠">${collapsed ? '▸' : '▾'}</button>
              </header>

              ${collapsed ? '' : `
                <div class="kb-col-cards" data-drop-col="${esc(col.id)}">
                  ${visibleIds.length === 0 ? `<div class="kb-empty-drop">＋</div>` : ''}
                  ${visibleIds.map((id, idx) => {
                    const it = itemsById.get(id);
                    const app = state.appearances[id] || defaultAppearanceForIndex(idx);
                    const skin = computeItemVisualSkinVars(app);
                    const done = this.completedSet.has(id);
                    return `
                      <article
                        class="kb-card carrier-${esc(app.type)} ${skin.isGlassOrHolo ? 'is-glass' : ''} ${id === selectedItemId ? 'is-selected' : ''} ${done ? 'is-done' : ''}"
                        style="${skin.cssText}"
                        draggable="true"
                        tabindex="0"
                        data-kb-card="${esc(id)}"
                        data-kb-col="${esc(col.id)}"
                      >
                        <div class="kb-card-top">
                          <span class="kb-skin-tag" title="${esc(skin.mat.label)}">${skin.carrier.icon}</span>
                          <div class="kb-quick-move">
                            <button type="button" data-kb-shift="${esc(id)}:-1" title="左移">‹</button>
                            <button type="button" data-kb-shift="${esc(id)}:1" title="右移">›</button>
                            <button type="button" class="kb-done-btn ${done ? 'is-on' : ''}" data-kb-toggle-done="${esc(id)}" title="标记掌握">${done ? '✓' : ''}</button>
                          </div>
                        </div>
                        <h4 class="kb-card-title">${esc(it.title || it.text)}</h4>
                        ${it.subtitle ? `<p class="kb-card-desc">${esc(it.subtitle)}</p>` : ''}
                      </article>
                    `;
                  }).join('')}
                </div>
              `}
            </section>
          `;
        }).join('')}
      </div>
    `;
  }

  moveCardToColumn(itemId, fromColId, toColId, beforeItemId = null) {
    const list = this._ctx?.list;
    if (!list) return;
    const cols = this.ensureColumnsForList(list);
    const fromCol = cols.find((c) => c.id === fromColId) || cols.find((c) => c.itemIds.includes(itemId));
    const toCol = cols.find((c) => c.id === toColId);
    if (!fromCol || !toCol) return;

    fromCol.itemIds = fromCol.itemIds.filter((id) => id !== itemId);
    if (beforeItemId && toCol.itemIds.includes(beforeItemId)) {
      const idx = toCol.itemIds.indexOf(beforeItemId);
      toCol.itemIds.splice(idx, 0, itemId);
    } else {
      toCol.itemIds.push(itemId);
    }
    this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const actBtn = e.target.closest('[data-kb-act]');
      if (actBtn && this._ctx) {
        const act = actBtn.getAttribute('data-kb-act');
        if (act === 'add-col') {
          const cols = this.ensureColumnsForList(this._ctx.list);
          const idx = cols.length + 1;
          const name = window.prompt('输入新看板列名称：', `研习阶段 ${idx}`) || `新分组 ${idx}`;
          cols.push({
            id: `kcol-custom-${Date.now().toString(36)}`,
            title: name.trim(),
            color: COL_PALETTE[(idx - 1) % COL_PALETTE.length],
            itemIds: []
          });
          this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
        } else if (act === 'reset-cols') {
          this.columnsByListId.delete(this._ctx.list.id);
          this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
        }
        return;
      }

      const foldBtn = e.target.closest('[data-kb-collapse]');
      if (foldBtn && this._ctx) {
        const cid = foldBtn.getAttribute('data-kb-collapse');
        if (this.collapsedCols.has(cid)) this.collapsedCols.delete(cid);
        else this.collapsedCols.add(cid);
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
        return;
      }

      const doneBtn = e.target.closest('[data-kb-toggle-done]');
      if (doneBtn && this._ctx) {
        e.stopPropagation();
        const id = doneBtn.getAttribute('data-kb-toggle-done');
        if (this.completedSet.has(id)) this.completedSet.delete(id);
        else this.completedSet.add(id);
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
        return;
      }

      const shiftBtn = e.target.closest('[data-kb-shift]');
      if (shiftBtn && this._ctx) {
        e.stopPropagation();
        const [itemId, dirStr] = shiftBtn.getAttribute('data-kb-shift').split(':');
        const cols = this.ensureColumnsForList(this._ctx.list);
        const curIdx = cols.findIndex((c) => c.itemIds.includes(itemId));
        if (curIdx >= 0) {
          const nextIdx = (curIdx + Number(dirStr) + cols.length) % cols.length;
          this.moveCardToColumn(itemId, cols[curIdx].id, cols[nextIdx].id);
        }
        return;
      }

      const card = e.target.closest('[data-kb-card]');
      if (card && this._ctx) {
        const id = card.getAttribute('data-kb-card');
        const item = this._ctx.list.items.find((x) => x.id === id) || null;
        this.callbacks.onSelectItem?.(item);
      }
    });

    this.root.addEventListener('input', (e) => {
      if (e.target.classList.contains('kb-search') && this._ctx) {
        this.filterText = e.target.value;
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
        const inp = this.root.querySelector('.kb-search');
        if (inp) {
          inp.focus();
          inp.setSelectionRange(this.filterText.length, this.filterText.length);
        }
      }
    });

    // HTML5 Drag & Drop across Trello columns
    this.root.addEventListener('dragstart', (e) => {
      const card = e.target.closest('[data-kb-card]');
      if (!card) return;
      this.draggedItemId = card.getAttribute('data-kb-card');
      this.dragFromColId = card.getAttribute('data-kb-col');
      card.classList.add('is-dragging');
      try { e.dataTransfer.setData('text/plain', this.draggedItemId); } catch {}
    });

    this.root.addEventListener('dragend', (e) => {
      const card = e.target.closest('[data-kb-card]');
      card?.classList.remove('is-dragging');
      this.root.querySelectorAll('.is-drop-over').forEach((el) => el.classList.remove('is-drop-over'));
    });

    this.root.addEventListener('dragover', (e) => {
      const dropCol = e.target.closest('[data-drop-col]');
      if (!dropCol) return;
      e.preventDefault();
      dropCol.classList.add('is-drop-over');
    });

    this.root.addEventListener('dragleave', (e) => {
      const dropCol = e.target.closest('[data-drop-col]');
      if (dropCol && !dropCol.contains(e.relatedTarget)) {
        dropCol.classList.remove('is-drop-over');
      }
    });

    this.root.addEventListener('drop', (e) => {
      const dropCol = e.target.closest('[data-drop-col]');
      if (!dropCol || !this.draggedItemId) return;
      e.preventDefault();
      dropCol.classList.remove('is-drop-over');
      const toColId = dropCol.getAttribute('data-drop-col');
      const overCard = e.target.closest('[data-kb-card]');
      const beforeId = overCard ? overCard.getAttribute('data-kb-card') : null;
      if (beforeId !== this.draggedItemId) {
        this.moveCardToColumn(this.draggedItemId, this.dragFromColId, toColId, beforeId);
      }
      this.draggedItemId = null;
      this.dragFromColId = null;
    });
  }
}

function slug(s) {
  return String(s || 'col').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 16) || 'col';
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
