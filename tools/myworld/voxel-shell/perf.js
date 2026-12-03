/* Mobile caps for the worlds whose engine is closed (Hobbiton's bundle, the React worlds Giethoorn and Lauterbrunnen), as Santorini's:
   pixel ratio at most 1.5 on a phone, no antialiasing on a phone (a hidden page gets no animation frames from the browser).
   It sits at the top of <head>, so the bundle sees the capped devicePixelRatio and the antialias flag when it makes its renderer.
   Nothing in their scene is changed. The number of people cannot be capped from outside (they are inside the bundle). */
(function () {
  'use strict';
  if (window.__voxelPerf) return; window.__voxelPerf = 1;
  var isTouch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
  var real = window.devicePixelRatio || 1;
  try { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: function () { return Math.min(real, isTouch ? 1.5 : 2); } }); } catch (e) {}
  var gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, opt) {
    if (isTouch && /webgl/.test(String(type))) opt = Object.assign({}, opt, { antialias: !isTouch });
    return gc.call(this, type, opt);
  };
  window.__voxelPerf = { isTouch: isTouch, ratio: Math.min(real, isTouch ? 1.5 : 2) };
})();
