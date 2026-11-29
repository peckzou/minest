/* FX strip (tools/fx-strip): tapping the Dock's Light FX / Card FX opens a row of effects that springs out of the
   button, instead of stepping to the next effect. The buttons themselves are unchanged; the Dock (and the Looks fan)
   still reach them as before, and they call MinestFxStrip.toggle(kind, button) first.
     open    the effects fly out of the tapped button, one after another, with a little overshoot
     pick    the ring slides to the effect, the icon pops and sparks; a shock wave runs over the board from it,
             the cards pop in order of their distance from it
     close   the same button again, a tap anywhere else, or Esc: the effects fold back into the button */
(function () {
  if (window.MinestFxStrip) return;
  var SVG_SMASH = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.2 1.6 8.9 4.4l2.4.4-1.9 2.2 2.8.3M13.9 3.2l-2.6 1.6M14.6 8.2l-2.4-1.2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="10" r="4.6" fill="currentColor"/><circle cx="4.6" cy="8.5" r="1.3" fill="#fff" opacity=".85"/></svg>';
  var SVG_INK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M9.2 3.2c-2.3 3-4 5.3-4 7.6a4.8 4.8 0 0 0 9.6 0c0-2.3-1.7-4.6-4-7.6a.97.97 0 0 0-1.6 0z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="8.4" cy="11.4" r=".95" fill="currentColor"/><circle cx="11.4" cy="12.6" r=".75" fill="currentColor" opacity=".75"/></svg>';
  // [mode, glyph, label, colour] — the colours are the Dock button's own colours for each mode
  var OFF = ['none', '⊘', 'off', '#d1d5db'];
  var LIGHT = [OFF, ['lasers', '⟡', 'lasers', '#bf5af2'], ['firework', '✺', 'firework', '#ff9f0a'], ['spotlight', '◎', 'spotlight', '#ffd60a'],
    ['neon', '◈', 'neon', '#ff3a1a'], ['aurora', '≈', 'aurora', '#34e3a4'], ['meteor', '☄', 'meteor', '#7db8ff'], ['disco', '❖', 'disco', '#ff5fc4'], ['gallery', '◒', 'gallery', '#facc15']];
  var BOARD = [OFF, ['liq', '≋', 'liq', '#0a84ff'], ['smash', SVG_SMASH, 'smash', '#ff453a'], ['ink', SVG_INK, 'ink', '#a1a1aa'], ['ripple', '◌', 'ripple', '#5ab0ff'],
    ['holo', '◇', 'holo', '#c084fc'], ['float', '⇡', 'float', '#818cf8'], ['wave', '∿', 'wave', '#2dd4bf']];   // no List Wallet (2026-11-29)
  var COVER = [OFF, BOARD[1], BOARD[2]];
  var NAME = { light: 'Light FX', card: 'Card FX' };

  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var K = 1;   // slow motion factor (MinestFxStrip.slow(4) to look at it)
  var root, row, cap, ring, kind = null, anchor = null, origin = null, closing = 0, lastDown = null, shut = null;
  var ENTRY = { light: '.dock-fx-tab:not([title^="Card"]), .mn-bapp[aria-label^="Light FX"], .mn-looks-fan .miv-fan-item[title^="Light FX"]',
    card: '.dock-fx-tab[title^="Card"], .mn-bapp[aria-label^="Card FX"], .mn-looks-fan .miv-fan-item[title^="Card FX"]' };

  function sound(n) { try { if (window.SoundEngine && SoundEngine.play) SoundEngine.play(n); } catch (e) {} }
  function haptic(n) { try { if (window.MinestNative && MinestNative.haptic) MinestNative.haptic(n || 'light'); } catch (e) {} }
  function anim(el, frames, o) {
    if (!el.animate) return null;
    if (RM) return el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: o.fill });
    var opt = {}; for (var k in o) opt[k] = o[k];
    opt.duration = (o.duration || 0) * K; opt.delay = (o.delay || 0) * K;
    try { return el.animate(frames, opt); } catch (e) { return null; }
  }
  function centre(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }

  // ------------------------------------------------------------------ what each kind reads and sets
  function coverflow() { return !!document.querySelector('.perspective-stage') && typeof window.__setCoverCardMode === 'function'; }
  function modes(k) { return k === 'light' ? LIGHT : (coverflow() ? COVER : BOARD); }
  function available(k) {
    if (k === 'light') return !!(window.FBFX && window.FBFX.setMode);
    return coverflow() || typeof window.__setBoardCardMode === 'function';
  }
  function current(k) {
    if (k === 'light') return (window.FBFX && window.FBFX.mode) || 'none';
    if (coverflow()) return (window.__getCoverCardMode && window.__getCoverCardMode()) || 'none';
    return (window.__getBoardCardMode && window.__getBoardCardMode()) || 'none';
  }
  function apply(k, m) {
    if (k === 'light') { window.FBFX.setMode(m); sound('click'); }
    else if (coverflow()) {
      window.__setCoverCardMode(m);
      sound(m === 'smash' ? 'glass_crack' : m === 'liq' ? 'slide' : 'click');
    } else window.__setBoardCardMode(m);
    if (typeof window.__syncFxTab === 'function') setTimeout(window.__syncFxTab, 40);
  }
  function find(k, m) { var a = modes(k); for (var i = 0; i < a.length; i++) if (a[i][0] === m) return a[i]; return a[0]; }

  // ------------------------------------------------------------------ the strip
  function build() {
    if (root) return;
    root = document.createElement('div'); root.className = 'mn-fxs'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'false');
    root.innerHTML = '<div class="mn-fxs-scrim"></div><div class="mn-fxs-veil"></div><div class="mn-fxs-bar"><div class="mn-fxs-cap" aria-live="polite"></div><div class="mn-fxs-row" role="listbox"></div></div>';
    document.body.appendChild(root);
    row = root.querySelector('.mn-fxs-row'); cap = root.querySelector('.mn-fxs-cap');
    root.querySelector('.mn-fxs-scrim').addEventListener('click', function (e) { e.stopPropagation(); root.classList.remove('eat'); close(); });
    row.addEventListener('click', function (e) {
      var c = e.target.closest && e.target.closest('.mn-fxs-chip'); if (!c) return;
      e.stopPropagation(); pick(c);
    });
    row.addEventListener('keydown', function (e) {
      var cs = [].slice.call(row.querySelectorAll('.mn-fxs-chip')), i = cs.indexOf(document.activeElement);
      if (e.key === 'ArrowRight' && i < cs.length - 1) { cs[i + 1].focus(); e.preventDefault(); }
      if (e.key === 'ArrowLeft' && i > 0) { cs[i - 1].focus(); e.preventDefault(); }
    });
  }
  // the strip sits just above whatever Dock is showing at the bottom
  // the strip sits just above a Dock at the bottom, and beside a Dock standing at a side
  function place() {
    var bottom = 16, left = 0, right = 0, docks = document.querySelectorAll('.mn-bdock, .ios-bottom-tab-bar'), side = [];
    for (var i = 0; i < docks.length; i++) {
      var r = docks[i].getBoundingClientRect();
      if (!r.width || !r.height || r.bottom <= 0 || r.top >= innerHeight) continue;
      if (r.height > r.width) side.push(r);
      else if (r.top > innerHeight * .55) bottom = Math.max(bottom, innerHeight - r.top + 10);
    }
    var bandTop = innerHeight - bottom - 100;
    side.forEach(function (r) {
      if (r.bottom < bandTop) return;
      if (r.left + r.width / 2 > innerWidth / 2) right = Math.max(right, innerWidth - r.left + 4);
      else left = Math.max(left, r.right + 4);
    });
    root.style.setProperty('--mn-fxs-bottom', bottom + 'px');
    root.style.setProperty('--mn-fxs-veil', (bottom + 130) + 'px');
    var bar = root.querySelector('.mn-fxs-bar'); bar.style.left = left + 'px'; bar.style.right = right + 'px';
  }
  // what the person sees of the button: the button, else its copy in the Dock, else the Looks icon that holds it
  function seen(k) {
    var c = [anchor, document.querySelector('.mn-bdock .mn-bapp[aria-label^="' + NAME[k] + '"]'), document.querySelector('.mn-bdock .mn-looks-btn')];
    for (var i = 0; i < c.length; i++) if (c[i]) { var p = centre(c[i]); if (p.w && p.h) return p; }
    return null;
  }
  function caption(k, m, roll) {
    var s = document.createElement('span'), it = find(k, m);
    s.appendChild(document.createTextNode(NAME[k] + ' · '));
    var b = document.createElement('b'); b.textContent = it[2]; s.appendChild(b);
    var old = [].slice.call(cap.children);
    cap.appendChild(s);
    if (!roll) { old.forEach(function (o) { o.remove(); }); return; }
    anim(s, [{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,.9,.3,1)' });
    old.forEach(function (o) {
      var a = anim(o, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-100%)', opacity: 0 }], { duration: 280, easing: 'ease-in', fill: 'forwards' });
      if (a) a.onfinish = function () { o.remove(); }; else o.remove();
    });
  }
  function ringTo(chip, instant) {
    if (!chip) return;
    ring.style.setProperty('--hue', chip.style.getPropertyValue('--hue'));
    if (instant) { ring.style.transition = 'none'; void ring.offsetWidth; }
    ring.style.transform = 'translateX(' + (chip.offsetLeft - 1) + 'px)';
    if (instant) { void ring.offsetWidth; ring.style.transition = ''; }
  }

  function open(k, btn) {
    build();
    if (closing) { clearTimeout(closing); closing = 0; }
    kind = k; anchor = btn || null;
    var cur = current(k), list = modes(k);
    place();
    row.innerHTML = '';
    list.forEach(function (it) {
      var c = document.createElement('button'); c.type = 'button'; c.className = 'mn-fxs-chip' + (it[0] === cur ? ' on' : '');
      c.setAttribute('role', 'option'); c.setAttribute('aria-selected', it[0] === cur ? 'true' : 'false'); c.setAttribute('aria-label', NAME[k] + ': ' + it[2]);
      c.dataset.m = it[0]; c.style.setProperty('--hue', it[3]);
      var i = document.createElement('i'); i.innerHTML = it[1]; c.appendChild(i);
      var t = document.createElement('span'); t.textContent = it[2]; c.appendChild(t);
      row.appendChild(c);
    });
    ring = document.createElement('div'); ring.className = 'mn-fxs-ring'; row.appendChild(ring);
    root.setAttribute('aria-label', NAME[k]);
    root.classList.add('open');
    var sel = row.querySelector('.mn-fxs-chip.on');
    row.scrollLeft = 0;
    if (sel && sel.offsetLeft + 60 > row.clientWidth) row.scrollLeft = sel.offsetLeft - row.clientWidth / 2 + 26;
    ringTo(sel, true);
    caption(k, cur, false);
    // where the finger was (the Dock icon, or the Looks fan's item); else the button; else the bottom middle
    origin = (lastDown && Date.now() - lastDown.t < 1200) ? { x: lastDown.x, y: lastDown.y } : seen(k);
    if (!origin) origin = { x: innerWidth / 2, y: innerHeight - 30 };
    var chips = row.querySelectorAll('.mn-fxs-chip');
    for (var n = 0; n < chips.length; n++) (function (c, n) {
      var p = centre(c);
      anim(c, [
        { transform: 'translate(' + (origin.x - p.x) + 'px,' + (origin.y - p.y) + 'px) scale(.2) rotate(-40deg)', opacity: 0 },
        { opacity: 1, offset: .35 },
        { transform: 'none', opacity: 1 }
      ], { duration: 420, delay: n * 30, easing: 'cubic-bezier(.25,1.35,.45,1)', fill: 'backwards' });
    })(chips[n], n);
    setTimeout(function () { if (ring) ring.classList.add('ready'); }, (RM ? 0 : 240) * K);
    anim(cap, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 120, easing: 'ease-out', fill: 'backwards' });
    haptic('light');
    document.addEventListener('keydown', onKey, true);
    if (sel) try { sel.focus({ preventScroll: true }); } catch (e) {}
  }

  function close() {
    if (!kind || !root) return;
    var k = kind; kind = null; shut = { k: k, t: Date.now(), by: shut && Date.now() - shut.t < 50 ? shut.by : null };
    document.removeEventListener('keydown', onKey, true);
    var to = seen(k) || origin || { x: innerWidth / 2, y: innerHeight - 30 };
    var chips = row.querySelectorAll('.mn-fxs-chip'), n = chips.length;
    if (ring) ring.classList.remove('ready');
    for (var i = 0; i < n; i++) (function (c, i) {
      var p = centre(c);
      anim(c, [{ transform: 'none', opacity: 1 }, { transform: 'translate(' + (to.x - p.x) + 'px,' + (to.y - p.y) + 'px) scale(.2)', opacity: 0 }],
        { duration: 260, delay: (n - 1 - i) * 18, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    })(chips[i], i);
    anim(cap, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    root.classList.remove('open');
    closing = setTimeout(function () {
      closing = 0; if (kind) return;
      row.innerHTML = ''; cap.innerHTML = '';
      if (cap.getAnimations) cap.getAnimations().forEach(function (a) { a.cancel(); });
    }, (RM ? 220 : 260 + n * 18 + 40) * K);
    if (anchor && document.activeElement && root.contains(document.activeElement)) try { anchor.focus({ preventScroll: true }); } catch (e) {}
  }

  function pick(chip) {
    var k = kind, m = chip.dataset.m;
    if (!k || m === current(k)) return;
    var it = find(k, m), hue = it[3], p = centre(chip);
    [].forEach.call(row.querySelectorAll('.mn-fxs-chip'), function (c) { var on = c === chip; c.classList.toggle('on', on); c.setAttribute('aria-selected', on ? 'true' : 'false'); });
    ringTo(chip, false);
    caption(k, m, true);
    haptic('medium');
    anim(chip.querySelector('i'), [{ transform: 'scale(1)' }, { transform: 'scale(1.28)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
    if (!RM) { sparks(p, hue); shock(p, hue, m === 'none'); }
    apply(k, m);
    if (k === 'card' && !RM) ripple(p);
  }
  function fx(cls, p, hue) {
    var d = document.createElement('div'); d.className = cls; d.style.setProperty('--hue', hue);
    d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; document.body.appendChild(d); return d;
  }
  function sparks(p, hue) {
    for (var i = 0; i < 12; i++) {
      var s = fx('mn-fxs-spark', p, hue), a = i / 12 * Math.PI * 2, r = 30 + Math.random() * 18;
      var an = anim(s, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * r + 'px,' + Math.sin(a) * r + 'px) scale(.2)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' });
      (function (s) { if (an) an.onfinish = function () { s.remove(); }; else s.remove(); })(s);
    }
  }
  // a ring of light, and a soft bloom of the effect's colour, spread over the screen from the effect
  function shock(p, hue, off) {
    var far = Math.hypot(Math.max(p.x, innerWidth - p.x), Math.max(p.y, innerHeight - p.y));
    var w = fx('mn-fxs-wave', p, hue);
    var a = anim(w, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(' + (far / 20) + ')', opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    if (a) a.onfinish = function () { w.remove(); }; else w.remove();
    if (off) return;
    var bl = fx('mn-fxs-bloom', p, hue);
    var b = anim(bl, [{ transform: 'scale(.4)', opacity: .9 }, { transform: 'scale(' + (far / 30) + ')', opacity: 0 }], { duration: 640, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    if (b) b.onfinish = function () { bl.remove(); }; else bl.remove();
  }
  // the cards on screen pop as the wave reaches them (nearest first); 'add' keeps any transform an effect gives them
  function ripple(p) {
    var cards = document.querySelectorAll('[data-card-id], .coverflow-card-item'), n = 0;
    for (var i = 0; i < cards.length && n < 60; i++) {
      var c = cards[i], r = c.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      if (c.parentElement && c.parentElement.closest('[data-card-id]')) continue;
      n++;
      var d = Math.hypot(r.left + r.width / 2 - p.x, r.top + r.height / 2 - p.y);
      var o = { duration: 460, delay: 60 + d * .55, easing: 'cubic-bezier(.3,1.4,.5,1)' };
      try { o.composite = 'add'; anim(c, [{ transform: 'scale(1)' }, { transform: 'scale(.9)', offset: .35 }, { transform: 'scale(1)' }], o); }
      catch (e) { delete o.composite; anim(c, [{ transform: 'scale(1)' }, { transform: 'scale(.9)', offset: .35 }, { transform: 'scale(1)' }], o); }
    }
  }
  function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }

  // the last press anywhere: the effects fly out from under the finger, even when the press was on the Dock's copy.
  // A press outside the row folds the strip away at once, wherever it lands: the Dock (and Looks) can sit above the
  // strip, so a tap there never reached the strip's backdrop and the strip stayed open over the Looks fan. A press on
  // the backdrop is eaten (it would otherwise open the card under it); anything else goes on to what was pressed.
  document.addEventListener('pointerdown', function (e) {
    lastDown = { x: e.clientX, y: e.clientY, t: Date.now() };
    if (!kind || !root) return;
    var t = e.target && e.target.closest ? e.target : null;
    if (t && t.closest('.mn-fxs-bar')) return;
    if (t && t.closest('.mn-fxs-scrim')) { root.classList.add('eat'); setTimeout(function () { if (root) root.classList.remove('eat'); }, 700); }
    shut = { t: Date.now(), by: t };
    close();
  }, true);
  // the press that folded the strip was on this kind's own button: its tap must not open it again
  function justShut(k) {
    var s = shut; if (!s || Date.now() - s.t > 800 || s.k !== k || !s.by) return false;
    shut = null; return !!s.by.closest(ENTRY[k]);
  }
  addEventListener('resize', function () { if (kind) close(); });
  // the Dock's own Card FX (and the Looks fan, which taps it) opens the strip before the Dock forwards the tap: in
  // landscape the Dock forwards it to the top bar's Card FX, which steps instead (that button on its own is unchanged)
  window.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('.mn-bdock .mn-bapp[aria-label^="Card FX"]');
    if (!b || !window.MinestFxStrip || !window.MinestFxStrip.toggle('card', b)) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  window.MinestFxStrip = {
    // the Dock's Light FX / Card FX call this first; false = nothing to pick from here, the button keeps its old step
    toggle: function (k, btn) {
      if (!available(k)) return false;
      if (kind === k) { close(); return true; }
      if (!kind && justShut(k)) return true;
      if (kind) { close(); setTimeout(function () { open(k, btn); }, 200 * K); return true; }
      open(k, btn); return true;
    },
    open: function (k, btn) { if (!available(k)) return false; open(k, btn); return true; },
    close: close,
    get kind() { return kind; },
    slow: function (f) { K = f > 0 ? f : 1; if (root) root.style.setProperty('--mn-fxs-k', K); return K; }
  };
})();
