(function () {
  'use strict';
  if (window.MinestMotion) return;
  var preference = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var active = new Set();
  var time = Object.freeze({ press: 110, exit: 160, fade: 180, enter: 220, sheet: 240, reveal: 260, transition: 280, emphasis: 320,
    effect: 420, rebound: 460, flourish: 520, spin: 700, notice: 1500 });
  var ease = Object.freeze({
    out: function (k) { return 1 - Math.pow(1 - k, 3); },
    io: function (k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
    spring: function (k) { return k === 1 ? 1 : 1 - Math.exp(-6.5 * k) * Math.cos(10.5 * k); },
    bell: function (k) { return Math.sin(Math.PI * k); },
    shake: function (k) { return Math.sin(k * Math.PI * 5) * (1 - k); },
    cssOut: 'cubic-bezier(.2,.85,.25,1)'
  });
  function reduced() { return !!(preference && preference.matches); }
  function tween(duration, draw, done, delay) {
    var raf, startTimer, endTimer, start, ended = false;
    function cancel() {
      if (ended) return;
      ended = true;
      active.delete(finish);
      clearTimeout(startTimer); clearTimeout(endTimer); cancelAnimationFrame(raf);
    }
    function finish() { if (ended) return; cancel(); draw(1); if (done) done(); }
    function frame(now) {
      if (now - start >= duration || reduced()) return finish();
      draw(Math.max(0, (now - start) / duration));
      if (!ended) raf = requestAnimationFrame(frame);
    }
    function begin() {
      start = performance.now(); draw(0);
      if (ended) return;
      raf = requestAnimationFrame(frame);
      endTimer = setTimeout(finish, duration + 160);
    }
    if (reduced() || duration <= 0) finish();
    else { active.add(finish); if (delay) startTimer = setTimeout(begin, delay); else begin(); }
    return cancel;
  }
  function animate(element, frames, duration) {
    if (reduced() || !element.animate) return;
    var animation = element.animate(frames, { duration: duration, easing: ease.cssOut });
    function stop() { animation.cancel(); active.delete(stop); }
    active.add(stop);
    animation.onfinish = animation.oncancel = function () { active.delete(stop); };
  }
  if (preference) {
    var changed = function () { if (reduced()) active.forEach(function (finish) { finish(); }); };
    if (preference.addEventListener) preference.addEventListener('change', changed);
    else if (preference.addListener) preference.addListener(changed);
  }
  var gesture = Object.freeze({
    dragSlop: 6,
    start: function (e) {
      if (e.isPrimary === false || e.button > 0) return null;
      return { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    },
    owns: function (p, e) { return !!p && p.id === e.pointerId; },
    distance: function (p, e) { return Math.hypot(e.clientX - p.x, e.clientY - p.y); },
    tap: function (p, e, slop) { return this.owns(p, e) && this.distance(p, e) <= slop && performance.now() - p.t <= 900; }
  });
  window.MinestMotion = Object.freeze({ time: time, ease: ease, reduced: reduced, tween: tween, animate: animate, gesture: gesture });
})();
