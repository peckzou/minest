/* Minest Visual Engine 0.1 — the renderer: Items + ViewPreset → one view in the page.
   Layout, Render, Bind interactions of the pipeline (Validate, Normalize, Resolve are engine/core.js).
   The surfaces are Minest's own card styles: a face is a .cs-prev with data-s, which is how
   tools/cover-modes/card-styles.js and card-styles-3/materials.js draw one material on one element.
   Without those scripts the same view is a plain, readable list. */
(function () {
  'use strict';
  var VE = window.MinestVisualEngine;
  if (!VE || VE.mount) return;

  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  /* how large a title is set: by its length, and by its longest word, which must not be cut in two on a narrow carrier */
  function size(t) {
    var w = t.split(/\s+/).reduce(function (m, x) { return Math.max(m, x.length); }, 0), n = Math.max(t.length, w >= 12 ? 27 : w >= 9 ? 17 : 0);
    return n <= 8 ? 's' : n <= 16 ? 'm' : n <= 26 ? 'l' : 'xl';
  }

  /* one face of one carrier. look: { carrier, material, style, layout } — style is the card style that draws the surface */
  function face(it, side, p) {
    var f = el('span', 've-face ve-' + side), surface = p.carrier !== 'text';
    if (surface) { f.className += ' cs-prev'; f.setAttribute('data-s', p.style); }
    else f.setAttribute('data-ink', p.material);
    if (surface && p.carrier === 'plaque') { f.appendChild(el('i', 've-pin')); f.appendChild(el('i', 've-pin')); }
    if (side === 'back') {
      f.setAttribute('aria-hidden', 'true');
      f.appendChild(el('span', 'cs-pt ve-answer', it.subtitle || it.title));
      if (it.tags.length) { var row = el('span', 've-tags'); it.tags.slice(0, 3).forEach(function (t) { row.appendChild(el('span', 'cs-pl ve-tag', t)); }); f.appendChild(row); }
      return f;
    }
    var title = el('span', 'cs-pt ve-title', it.title); title.setAttribute('data-len', size(it.title)); f.appendChild(title);
    if (p.layout === 'list' && it.subtitle) f.appendChild(el('span', 've-sub', it.subtitle));
    if (it.tags.length && p.carrier !== 'capsule') f.appendChild(el('span', 'cs-pl ve-tag', it.tags[0]));
    return f;
  }
  VE.face = face; VE.titleSize = size;

  VE.mount = function (host, opts) {
    opts = opts || {};
    var items = [], byId = {}, preset = null, res = null, selected = null, flipped = {}, enterTimer = 0, lightRaf = 0, lightAt = null;
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    function hasLib() { return !!(window.MinestCardStyles && document.getElementById('cs-style-sheet')); }

    function draw(animate) {
      res = VE.resolvePreset(preset, { reducedMotion: mq.matches });
      var p = res.preset, motion = res.motion, flip = motion === 'flip', n = 0, order = [], groups = {};
      var look = { carrier: p.carrier, material: p.material, style: res.material.style, layout: p.layout };
      host.className = 've-view';
      host.setAttribute('data-carrier', p.carrier); host.setAttribute('data-material', p.material);
      host.setAttribute('data-layout', p.layout); host.setAttribute('data-motion', motion);
      host.setAttribute('data-lib', hasLib() ? '1' : '0');
      host.textContent = '';
      items.forEach(function (it) { var g = it.groupId || ''; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(it); });
      order.forEach(function (g) {
        var sec = el('section', 've-group'), ul = el('ul', 've-items');
        sec.setAttribute('aria-label', g || '未分组'); ul.setAttribute('role', 'list');
        if (order.length > 1 || g) { var h = el('h3', 've-gh', g || '未分组'); h.appendChild(el('small', '', String(groups[g].length))); sec.appendChild(h); }
        groups[g].forEach(function (it) {
          var li = el('li', 've-cell'), b = el('button', 've-item'), fl = el('span', 've-flipper');
          li.style.setProperty('--i', Math.min(n++, 24));
          b.type = 'button'; b.setAttribute('data-id', it.id); b.tabIndex = -1;
          b.setAttribute('aria-label', it.subtitle ? it.title + '，' + it.subtitle : it.title);
          if (flip) b.setAttribute('aria-pressed', flipped[it.id] ? 'true' : 'false');
          if (it.id === selected) b.setAttribute('aria-current', 'true');
          fl.appendChild(face(it, 'front', look));
          if (flip) fl.appendChild(face(it, 'back', look));
          b.appendChild(fl); li.appendChild(b); ul.appendChild(li);
        });
        sec.appendChild(ul); host.appendChild(sec);
      });
      var first = btn(selected) || host.querySelector('.ve-item'); if (first) first.tabIndex = 0;
      clearTimeout(enterTimer);
      if (animate && motion === 'fade') { host.classList.add('ve-enter'); enterTimer = setTimeout(function () { host.classList.remove('ve-enter'); }, 1100); }
      if (opts.onDraw) opts.onDraw(res);
    }

    function btn(id) { return id == null ? null : host.querySelector('.ve-item[data-id="' + String(id).replace(/["\\]/g, '\\$&') + '"]'); }
    function select(id, focus) {
      var old = btn(selected), now = btn(id);
      if (old) old.removeAttribute('aria-current');
      selected = now ? id : null;
      if (now) { now.setAttribute('aria-current', 'true'); rove(now); if (focus) { now.focus({ preventScroll: true }); now.scrollIntoView({ block: 'nearest', behavior: mq.matches ? 'auto' : 'smooth' }); } }
      if (opts.onSelect) opts.onSelect(selected == null ? null : byId[selected], selected == null ? [] : byId[selected].relations.map(function (r) { return byId[r]; }).filter(Boolean));
    }
    function rove(b) { var t = host.querySelector('.ve-item[tabindex="0"]'); if (t) t.tabIndex = -1; b.tabIndex = 0; }

    function onClick(e) {
      var b = e.target.closest && e.target.closest('.ve-item'); if (!b || !host.contains(b)) return;
      var id = b.getAttribute('data-id');
      if (b.hasAttribute('aria-pressed')) { flipped[id] = !flipped[id]; b.setAttribute('aria-pressed', flipped[id] ? 'true' : 'false'); }
      select(id, false);
    }
    /* one tab stop for the whole view; the arrows walk it the way it is laid out */
    function onKey(e) {
      var b = e.target.closest && e.target.closest('.ve-item'); if (!b) return;
      var all = [].slice.call(host.querySelectorAll('.ve-item')), i = all.indexOf(b), to = null;
      if (e.key === 'ArrowRight') to = all[i + 1];
      else if (e.key === 'ArrowLeft') to = all[i - 1];
      else if (e.key === 'Home') to = all[0];
      else if (e.key === 'End') to = all[all.length - 1];
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var down = e.key === 'ArrowDown', r = b.getBoundingClientRect(), cx = r.left + r.width / 2, best = Infinity, row = null;
        for (var j = down ? i + 1 : i - 1; j >= 0 && j < all.length; j += down ? 1 : -1) {
          var q = all[j].getBoundingClientRect();
          if (down ? q.top < r.bottom - 2 : q.bottom > r.top + 2) continue;      /* still on this row */
          if (row == null) row = q.top; else if (Math.abs(q.top - row) > 2) break;   /* past the next row */
          var d = Math.abs(q.left + q.width / 2 - cx); if (d < best) { best = d; to = all[j]; }
        }
      } else return;
      e.preventDefault();
      if (to) { rove(to); to.focus(); }
    }
    /* the light on foil, metal and lacquer follows the pointer; it is still when the pointer is */
    function onMove(e) {
      lightAt = e; if (lightRaf || mq.matches) return;
      lightRaf = requestAnimationFrame(function () {
        lightRaf = 0;
        var w = window.innerWidth || 1, h = window.innerHeight || 1, x = lightAt.clientX / w * 100, y = lightAt.clientY / h * 100;
        host.style.setProperty('--cs-px', x.toFixed(1) + '%'); host.style.setProperty('--cs-py', y.toFixed(1) + '%');
        host.style.setProperty('--cs-ang', Math.round(90 + (x - 50) * 1.6 + (y - 50) * .8) + 'deg');
      });
    }
    function onCalm() { draw(false); }

    host.addEventListener('click', onClick); host.addEventListener('keydown', onKey);
    host.addEventListener('pointermove', onMove, { passive: true });
    if (mq.addEventListener) mq.addEventListener('change', onCalm);

    return {
      /* the same items under another preset: nothing is copied, what is selected and turned over stays so */
      setPreset: function (p, animate) { preset = p; draw(animate !== false); return res; },
      setItems: function (list) {
        items = list; byId = {}; flipped = {}; selected = null;
        items.forEach(function (it) { byId[it.id] = it; });
        if (preset) draw(true);
        if (opts.onSelect) opts.onSelect(null, []);
      },
      select: select,
      resolved: function () { return res; },
      destroy: function () {
        host.removeEventListener('click', onClick); host.removeEventListener('keydown', onKey); host.removeEventListener('pointermove', onMove);
        if (mq.removeEventListener) mq.removeEventListener('change', onCalm);
        clearTimeout(enterTimer); host.textContent = '';
      }
    };
  };
})();
