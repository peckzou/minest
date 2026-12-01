/**
 * Paradigm 07 — Mechanical Atelier: Rotary Rolodex Drum & Split-Flap Departure Board (`paradigms/mechanical-engine.js`)
 *
 * Two authentic tactile mechanical machines in one engine:
 *  1. `rolodex`: Cards notched onto a horizontal brass axle hub; turning the wheel rifles cards over the top
 *     with paper-spring angles (`rolAngle`) and A–Z index tabs!
 *  2. `split-flap`: Solari airport/train-station mechanical Split-Flap departure board with row-by-row clack animation!
 */

import { computeItemVisualSkinVars } from '../core/host-paradigms.js?v=10p10';
import { defaultAppearanceForIndex } from '../core/schema.js?v=10p10';

export class MechanicalAtelierEngine {
  constructor(hostEl, callbacks = {}) {
    this.host = hostEl;
    this.callbacks = callbacks;
    this.root = document.createElement('div');
    this.root.className = 'v2-p-mechanical';
    this.root.hidden = true;
    this.host.appendChild(this.root);

    this.machineType = 'rolodex'; // 'rolodex' | 'split-flap'
    this.currentIndex = 0;
    this.flapPage = 0;
    this.clackSeed = 0;

    this.bindEvents();
  }

  setVisible(v) {
    this.root.hidden = !v;
  }

  render(list, state, selectedItemId = null) {
    this._ctx = { list, state, selectedItemId };
    if (this.root.hidden || !list || !list.items.length) return;

    if (selectedItemId) {
      const idx = list.items.findIndex((x) => x.id === selectedItemId);
      if (idx >= 0) {
        this.currentIndex = idx;
        this.flapPage = Math.floor(idx / 10);
      }
    }
    this.currentIndex = Math.max(0, Math.min(list.items.length - 1, this.currentIndex));

    const letters = [...new Set(list.items.map((it) => String(it.title || it.text)[0]?.toUpperCase()).filter(Boolean))].slice(0, 18);

    this.root.innerHTML = `
      <header class="mech-topbar">
        <div class="v2-2d-seg">
          <button type="button" class="v2-chip ${this.machineType === 'rolodex' ? 'is-on' : ''}" data-mech-mode="rolodex" title="Rolodex 转轮">📇 转轮</button>
          <button type="button" class="v2-chip ${this.machineType === 'split-flap' ? 'is-on' : ''}" data-mech-mode="split-flap" title="Split-Flap 翻牌墙">🛫 翻牌</button>
        </div>
        <div class="cf-az-bar">
          ${letters.map((ch) => `<button type="button" class="cf-az-btn" data-mech-letter="${esc(ch)}">${esc(ch)}</button>`).join('')}
        </div>
        <div class="mech-crank-btns">
          <button type="button" class="v2-glass-icon" data-mech-step="-1" title="上一档">▲</button>
          <button type="button" class="v2-glass-icon is-hi" data-mech-step="1" title="下一档">▼</button>
        </div>
      </header>

      <div class="mech-stage">
        ${this.machineType === 'rolodex'
          ? this.renderRolodexMarkup(list, state)
          : this.renderSplitFlapMarkup(list, state)}
      </div>
    `;
  }

  renderRolodexMarkup(list, state) {
    // Render cards around `currentIndex` on the horizontal axle:
    // rel = 0 stands upright facing reader (-12deg tilt back); rel > 0 packed behind; rel < 0 flipped forward flat (+108deg)!
    const cardsHtml = [];
    const start = Math.max(0, this.currentIndex - 5);
    const end = Math.min(list.items.length - 1, this.currentIndex + 7);

    for (let i = end; i >= start; i--) {
      const rel = i - this.currentIndex;
      const item = list.items[i];
      const app = state.appearances[item.id] || defaultAppearanceForIndex(i);
      const skin = computeItemVisualSkinVars(app);

      let rotX;
      let ty;
      let tz;
      if (rel === 0) {
        rotX = -10;
        ty = -18;
        tz = 45;
      } else if (rel > 0) {
        rotX = -18 - Math.min(52, rel * 8);
        ty = -18 - rel * 4;
        tz = 30 - rel * 16;
      } else {
        // Flipped forward onto the front rest!
        const depth = Math.abs(rel);
        rotX = 104 + Math.min(35, depth * 6);
        ty = 26 + depth * 3;
        tz = 40 - depth * 10;
      }
      const zIdx = rel === 0 ? 60 : (rel < 0 ? 50 - Math.abs(rel) : 40 - rel);

      cardsHtml.push(`
        <article
          class="rolo-card carrier-${esc(app.type)} ${rel === 0 ? 'is-active' : ''}"
          style="transform: translate3d(-50%, ${ty}px, ${tz}px) rotateX(${rotX}deg); z-index:${zIdx}; ${skin.cssText}"
          data-mech-pick="${i}"
        >
          <header class="rolo-tab">
            <span>INDEX · #${String(i + 1).padStart(3, '0')}</span>
            <span>${skin.carrier.icon} ${esc(item.category || 'CARD')}</span>
          </header>
          <h3>${esc(item.title || item.text)}</h3>
          <p>${esc(item.subtitle || '')}</p>
          <footer class="rolo-notches">
            <i class="rolo-punch"></i>
            <i class="rolo-punch"></i>
          </footer>
        </article>
      `);
    }

    return `
      <div class="rolo-machine">
        <div class="rolo-knob rolo-knob-l" title="左旋钮"></div>
        <div class="rolo-axle"></div>
        <div class="rolo-knob rolo-knob-r" title="右旋钮"></div>
        <div class="rolo-drum">${cardsHtml.join('')}</div>
        <div class="rolo-base-stand">
          <span>${this.currentIndex + 1} / ${list.items.length}</span>
        </div>
      </div>
    `;
  }

  renderSplitFlapMarkup(list, state) {
    const pageSize = 10;
    const totalPages = Math.max(1, Math.ceil(list.items.length / pageSize));
    this.flapPage = Math.max(0, Math.min(totalPages - 1, this.flapPage));
    const slice = list.items.slice(this.flapPage * pageSize, (this.flapPage + 1) * pageSize);

    return `
      <div class="flap-board" data-clack="${this.clackSeed}">
        <header class="flap-board-head">
          <span>DEPARTURES · MINEST SPLIT-FLAP DISPLAY</span>
          <span>PAGE ${this.flapPage + 1} / ${totalPages} · TOTAL ${list.items.length} ITEMS</span>
        </header>
        <div class="flap-rows">
          ${slice.map((it, k) => {
            const globalIdx = this.flapPage * pageSize + k;
            const app = state.appearances[it.id] || defaultAppearanceForIndex(globalIdx);
            const skin = computeItemVisualSkinVars(app);
            const active = globalIdx === this.currentIndex;
            const chars = String(it.title || it.text).toUpperCase().padEnd(18, ' ').slice(0, 18).split('');

            return `
              <div class="flap-row ${active ? 'is-selected' : ''}" data-mech-pick="${globalIdx}" style="--row-delay:${k * 28}ms">
                <span class="flap-num">${String(globalIdx + 1).padStart(2, '0')}</span>
                <div class="flap-cells" aria-label="${esc(it.title || it.text)}">
                  ${chars.map((ch) => `<b class="flap-cell">${ch === ' ' ? '&nbsp;' : esc(ch)}</b>`).join('')}
                </div>
                <span class="flap-gloss">${esc((it.subtitle || '').slice(0, 34))}</span>
                <span class="flap-cat" style="color:${skin.mat.accent || '#facc15'}">${skin.carrier.icon} ${esc((it.category || 'GEN').slice(0, 10).toUpperCase())}</span>
                <i class="flap-lamp ${it.complete ? 'is-green' : 'is-amber'}"></i>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  stepBy(delta) {
    if (!this._ctx?.list) return;
    if (this.machineType === 'split-flap') {
      const totalPages = Math.max(1, Math.ceil(this._ctx.list.items.length / 10));
      this.flapPage = (this.flapPage + delta + totalPages) % totalPages;
      this.currentIndex = this.flapPage * 10;
      this.clackSeed++;
    } else {
      const n = this._ctx.list.items.length;
      this.currentIndex = (this.currentIndex + delta + n) % n;
    }
    const item = this._ctx.list.items[this.currentIndex];
    this.render(this._ctx.list, this._ctx.state, item?.id);
    if (item) this.callbacks.onSelectItem?.(item);
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const modeBtn = e.target.closest('[data-mech-mode]');
      if (modeBtn && this._ctx) {
        this.machineType = modeBtn.getAttribute('data-mech-mode');
        this.clackSeed++;
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
        return;
      }

      const stepBtn = e.target.closest('[data-mech-step]');
      if (stepBtn) {
        this.stepBy(Number(stepBtn.getAttribute('data-mech-step')));
        return;
      }

      const letterBtn = e.target.closest('[data-mech-letter]');
      if (letterBtn && this._ctx) {
        const ch = letterBtn.getAttribute('data-mech-letter');
        const idx = this._ctx.list.items.findIndex((it) => String(it.title || it.text).toUpperCase().startsWith(ch));
        if (idx >= 0) {
          this.currentIndex = idx;
          this.flapPage = Math.floor(idx / 10);
          this.clackSeed++;
          const item = this._ctx.list.items[idx];
          this.render(this._ctx.list, this._ctx.state, item?.id);
          this.callbacks.onSelectItem?.(item);
        }
        return;
      }

      const pickEl = e.target.closest('[data-mech-pick]');
      if (pickEl && this._ctx) {
        const idx = Number(pickEl.getAttribute('data-mech-pick'));
        this.currentIndex = idx;
        const item = this._ctx.list.items[idx];
        this.render(this._ctx.list, this._ctx.state, item?.id);
        this.callbacks.onSelectItem?.(item);
      }
    });

    this.root.addEventListener('wheel', (e) => {
      if (this.root.hidden) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) < 6) return;
      const now = performance.now();
      if (now - (this._lastWheel || 0) < 75) return;
      this._lastWheel = now;
      this.stepBy(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
  }
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
