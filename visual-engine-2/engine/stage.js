/* Minest Universal Display System V2 — the hall in the page: every display drawn from engine/space.js's
   composition, the orbits turned, Items and displays dragged. A face is the 0.1 engine's (MinestVisualEngine.face),
   so the surfaces are still Minest's card styles. The stage keeps nothing of its own but what is turned over and
   how far each orbit has turned; every change goes out through the callbacks and comes back as a new config. */
(function () {
  'use strict';
  var DS = window.MinestDisplaySystem, VE = window.MinestVisualEngine;
  if (!DS || !VE || DS.mountHall) return;
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function px(n) { return Math.round(n * 10) / 10 + 'px'; }

  DS.mountHall = function (host, opts) {
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    var flipped = {}, turns = {}, orbits = [], sel = null, cfg = null, zoom = 1, raf = 0, last = 0, lightRaf = 0, drag = null, justDragged = false, enterTimer = 0;
    function hasLib() { return !!(window.MinestCardStyles && document.getElementById('cs-style-sheet')); }

    function render(items, config, selection, enter) {
      cfg = config; sel = selection; zoom = cfg.space.zoom;
      var byId = {}, index = {}, layouts = {}, issues = [], keep = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute('data-id') : null;
      items.forEach(function (it, i) { byId[it.id] = it; index[it.id] = i; });
      var motion = mq.matches && cfg.motion !== 'none' ? cfg.reduceMotionFallback : cfg.motion, flip = motion === 'flip';
      cfg.displays.forEach(function (d) {
        var entries = d.itemIds.map(function (id) { return { item: byId[id], look: DS.lookOf(cfg, byId[id], index[id]) }; });
        entries.forEach(function (e) { if (e.look.fallback) issues.push(e.item); });
        layouts[d.id] = DS.compose(d, entries); layouts[d.id].entries = entries;
      });
      var plan = DS.hall(cfg, layouts), hall = el('div', 'ud-hall');
      hall.style.width = px(plan.w); hall.style.height = px(plan.h); hall.style.zoom = zoom; hall.style.setProperty('--z', zoom);
      hall.setAttribute('data-light', cfg.space.lighting); hall.setAttribute('data-motion', motion); hall.setAttribute('data-lib', hasLib() ? '1' : '0');
      orbits = [];
      var n = 0;
      cfg.displays.forEach(function (d) {
        var L = layouts[d.id], at = plan.pos[d.id], st = el('section', 'ud-station'), head = el('header', 'ud-st-h'), name = el('button', 'ud-st-name'), body = el('div', 'ud-body');
        st.setAttribute('data-type', d.type); st.setAttribute('data-display', d.id); st.setAttribute('aria-label', d.name);
        st.style.left = px(at.x); st.style.top = px(at.y); st.style.width = px(L.w);
        name.type = 'button'; name.appendChild(el('b', '', d.name)); name.appendChild(el('span', '', DS.find(DS.displays, d.type).zh + ' ' + d.itemIds.length));
        if (sel && sel.kind === 'display' && sel.id === d.id) name.setAttribute('aria-current', 'true');
        head.appendChild(name); st.appendChild(head);
        body.style.height = px(L.h);
        L.extras.forEach(function (x) { var e = el('i', 'ud-' + x.kind); e.style.cssText = 'left:' + px(x.x) + ';top:' + px(x.y) + ';width:' + px(x.w) + ';height:' + px(x.h); body.appendChild(e); });
        if (!L.slots.length) body.appendChild(el('p', 'ud-empty', '空装置：把条目拖进来，或在右边把条目移到这里。'));
        var ring = d.type === 'orbit' ? { id: d.id, speed: d.speed, parts: [], state: turns[d.id] || (turns[d.id] = { a: 0, v: 0 }) } : null;
        L.slots.forEach(function (s, k) {
          var e = L.entries[k], it = e.item, b = el('button', 've-item ud-item'), fl = el('span', 've-flipper');
          b.type = 'button'; b.setAttribute('data-id', it.id); b.setAttribute('data-carrier', e.look.carrier); b.tabIndex = k ? -1 : 0;
          b.setAttribute('aria-label', it.subtitle ? it.title + '，' + it.subtitle : it.title);
          if (flip && e.look.carrier !== 'text') b.setAttribute('aria-pressed', flipped[it.id] ? 'true' : 'false');
          if (sel && sel.kind === 'item' && sel.id === it.id) b.setAttribute('aria-current', 'true');
          b.style.width = px(s.w); b.style.height = px(s.h); b.style.setProperty('--i', Math.min(n++, 30));
          if (ring) { b.style.left = px(s.cx - s.w / 2); b.style.top = px(s.cy - s.h / 2); ring.parts.push({ el: b, slot: s }); }
          else { b.style.left = px(s.x); b.style.top = px(s.y); }
          var front = VE.face(it, 'front', e.look); front.querySelector('.ve-title').style.fontSize = DS.titleSize(it, e.look.carrier) + 'px';
          fl.appendChild(front); if (flip && e.look.carrier !== 'text') fl.appendChild(VE.face(it, 'back', e.look));   /* borderless text has no back */
          if (e.look.carrier === 'sphere') fl.appendChild(el('i', 'ud-gloss'));
          b.appendChild(fl);
          if (s.mount) b.appendChild(el('i', 'ud-mount ud-mount-' + s.mount));
          body.appendChild(b);
        });
        if (ring) { orbits.push(ring); place(ring); }
        st.appendChild(body); hall.appendChild(st);
      });
      host.textContent = ''; host.appendChild(hall);
      clearTimeout(enterTimer);
      if (enter && motion === 'fade') { hall.classList.add('ud-enter'); enterTimer = setTimeout(function () { hall.classList.remove('ud-enter'); }, 1200); }
      if (keep) { var again = item(keep); if (again) { rove(again); again.focus({ preventScroll: true }); } }
      run();
      return { issues: issues, motion: motion };
    }

    function item(id) { return host.querySelector('.ud-item[data-id="' + String(id).replace(/["\\]/g, '\\$&') + '"]'); }
    function rove(b) { var t = b.parentNode.querySelector('.ud-item[tabindex="0"]'); if (t) t.tabIndex = -1; b.tabIndex = 0; }

    /* ---- orbits: the ring turns, the Items keep their face to the viewer; selecting or focusing one brings it
       to the front and holds the ring there; letting go lets it turn again ---- */
    function target(ring) {
      var hold = sel && sel.kind === 'item' ? sel.id : null, f = document.activeElement;
      if (f && f.classList && f.classList.contains('ud-item') && f.matches(':focus-visible')) hold = f.getAttribute('data-id');
      for (var i = 0; i < ring.parts.length; i++) if (ring.parts[i].el.getAttribute('data-id') === hold) return ring.parts[i];
      return null;
    }
    function place(ring, held) {
      ring.parts.forEach(function (p) {
        var q = DS.pose(p.slot.angle + p.slot.dir * ring.state.a, p.slot.r), big = p === held ? 1.18 : 1, st = p.el.style;
        st.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) scale(' + (q.scale * big).toFixed(3) + ')';
        st.zIndex = Math.round(q.depth * 100) + 100 + (p === held ? 100 : 0); st.opacity = q.opacity.toFixed(2);
      });
    }
    function tick(now) {
      raf = 0; if (!orbits.length || document.hidden) return;
      var dt = last ? (now - last) / 1000 : 0; last = now;
      orbits.forEach(function (ring) {
        var held = target(ring);
        DS.orbitStep(ring.state, dt, { speed: ring.speed, calm: mq.matches, target: held ? DS.frontAngle(held.slot) : null });
        place(ring, held);
      });
      raf = requestAnimationFrame(tick);
    }
    function run() { if (!raf && orbits.length) { last = 0; raf = requestAnimationFrame(tick); } }

    /* ---- pointer: tap, drag an Item to another slot or display (mouse and pen), drag a display by its head ---- */
    function onDown(e) {
      if (e.button) return;
      var head = e.target.closest('.ud-st-h'), b = e.target.closest('.ud-item');
      if (head) drag = { kind: 'display', el: head.parentNode, id: head.parentNode.getAttribute('data-display'), x0: e.clientX, y0: e.clientY, left: parseFloat(head.parentNode.style.left), top: parseFloat(head.parentNode.style.top), on: false, ptr: e.pointerId };
      else if (b && e.pointerType !== 'touch' && b.closest('.ud-station').getAttribute('data-type') !== 'orbit') drag = { kind: 'item', el: b, id: b.getAttribute('data-id'), x0: e.clientX, y0: e.clientY, on: false, ptr: e.pointerId };
    }
    function onMove(e) {
      if (!mq.matches && !lightRaf) lightRaf = requestAnimationFrame(function () {
        lightRaf = 0; var x = e.clientX / (window.innerWidth || 1) * 100, y = e.clientY / (window.innerHeight || 1) * 100;
        host.style.setProperty('--cs-px', x.toFixed(1) + '%'); host.style.setProperty('--cs-py', y.toFixed(1) + '%'); host.style.setProperty('--cs-ang', Math.round(90 + (x - 50) * 1.6 + (y - 50) * .8) + 'deg');
      });
      if (!drag || e.pointerId !== drag.ptr) return;
      var dx = (e.clientX - drag.x0) / zoom, dy = (e.clientY - drag.y0) / zoom;
      if (!drag.on) { if (Math.abs(dx) + Math.abs(dy) < 6) return; drag.on = true; drag.el.classList.add('ud-dragging'); try { host.setPointerCapture(drag.ptr); } catch (err) {} }
      if (drag.kind === 'display') { drag.el.style.left = px(drag.left + dx); drag.el.style.top = px(drag.top + dy); }
      else drag.el.style.translate = px(dx) + ' ' + px(dy);
    }
    function onUp(e) {
      var d = drag; drag = null; if (!d || !d.on) return;
      justDragged = true; setTimeout(function () { justDragged = false; }, 0);
      d.el.classList.remove('ud-dragging');
      if (d.kind === 'display') { opts.onMoveDisplay(d.id, parseFloat(d.el.style.left), parseFloat(d.el.style.top)); return; }
      d.el.style.pointerEvents = 'none';
      var under = document.elementFromPoint(e.clientX, e.clientY), over = under && under.closest('.ud-item'), st = under && under.closest('.ud-station');
      d.el.style.pointerEvents = ''; d.el.style.translate = '';
      if (!st || (over && over === d.el)) return;
      var to = cfgDisplay(st.getAttribute('data-display')), at = over ? to.itemIds.indexOf(over.getAttribute('data-id')) : null, from = DS.where(cfg, d.id);
      if (over && from.display === to && from.index < at) at--;      /* taking it out first moves the rest up one */
      opts.onMoveItem(d.id, to.id, at);
    }
    function cfgDisplay(id) { return DS.find(cfg.displays, id); }
    function onClick(e) {
      if (justDragged) return;
      var b = e.target.closest('.ud-item'), name = e.target.closest('.ud-st-name');
      if (b) {
        var id = b.getAttribute('data-id');
        if (b.hasAttribute('aria-pressed')) { flipped[id] = !flipped[id]; b.setAttribute('aria-pressed', flipped[id] ? 'true' : 'false'); }
        rove(b); opts.onSelect({ kind: 'item', id: id });
      } else if (name) opts.onSelect({ kind: 'display', id: name.closest('.ud-station').getAttribute('data-display') });
      else if (e.target.closest('.ud-hall') && !e.target.closest('.ud-station')) opts.onSelect(null);
    }
    /* one tab stop per display; the arrows walk its Items in order */
    function onKey(e) {
      var b = e.target.closest('.ud-item'); if (!b) return;
      var all = [].slice.call(b.parentNode.querySelectorAll('.ud-item')), i = all.indexOf(b), to = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = all[i + 1];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = all[i - 1];
      else if (e.key === 'Home') to = all[0];
      else if (e.key === 'End') to = all[all.length - 1];
      else return;
      e.preventDefault();
      if (to) { rove(to); to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    }
    function onVis() { if (!document.hidden) run(); }

    host.addEventListener('pointerdown', onDown); host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerup', onUp); host.addEventListener('pointercancel', onUp);
    host.addEventListener('click', onClick); host.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);

    return {
      render: render,
      /* another selection on what is already drawn */
      select: function (s) {
        sel = s;
        [].forEach.call(host.querySelectorAll('[aria-current]'), function (n) { n.removeAttribute('aria-current'); });
        var n = !s ? null : s.kind === 'item' ? item(s.id) : host.querySelector('.ud-station[data-display="' + s.id + '"] .ud-st-name');
        if (n) n.setAttribute('aria-current', 'true');
      },
      reveal: function (kind, id) {
        var n = kind === 'item' ? item(id) : host.querySelector('.ud-station[data-display="' + id + '"]');
        if (n) n.scrollIntoView({ block: 'nearest', inline: 'center', behavior: mq.matches ? 'auto' : 'smooth' });
        if (n && kind === 'item') { rove(n); n.focus({ preventScroll: true }); }
      },
      turn: function (id) { return turns[id]; },
      destroy: function () { cancelAnimationFrame(raf); clearTimeout(enterTimer); document.removeEventListener('visibilitychange', onVis); host.textContent = ''; }
    };
  };
})();
