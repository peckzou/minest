/* Duo fold console audit — run in the page (headless or the browser console): MinestFoldAudit()
   For every button of the My World levels console (aside.wf): is it whole (not cut by a box that cannot scroll), is
   its label whole, can a finger reach it (nothing on top of it), is it big enough. And for the scene half: what lies
   on top of it that is not the scene. Returns { level, buttons, issues: [{kind, what, where}], scene: [...] }. */
window.MinestFoldAudit = function (opts) {
  opts = opts || {};
  var wf = document.querySelector('aside.wf, .wf'), out = { level: window.MinestWorldFold && MinestWorldFold.level ? MinestWorldFold.level() : 0, buttons: 0, issues: [], scene: [] };
  if (!wf) { out.issues.push({ kind: 'NO-CONSOLE' }); return out; }
  var W = wf.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
  function name(b) { var t = (b.getAttribute('aria-label') || b.textContent || b.title || '').replace(/\s+/g, ' ').trim().slice(0, 28); return (t || b.className || b.tagName) + sel(b); }
  function sel(b) { var a = ['data-wfhud', 'data-wfpop', 'data-wfter', 'data-wf', 'data-wfgo', 'data-act'].map(function (k) { return b.hasAttribute(k) ? '[' + k + '=' + b.getAttribute(k) + ']' : ''; }).join(''); var p = b.closest('.wf-acts,.wf-menu,.wf81-tools,.wf-h,.wf-pop,.wf-main,.wf-body'); return ' ' + a + (p ? ' in .' + p.className.split(' ')[0] : ''); }
  function shown(e) { if (!e.offsetWidth && !e.offsetHeight) return false; var cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; }
  [].slice.call(wf.querySelectorAll('button, [role=button], a[href], select, input')).forEach(function (b) {
    if (!shown(b)) return; out.buttons++;
    var r = b.getBoundingClientRect(), vis = { l: r.left, t: r.top, r: r.right, b: r.bottom }, hard = false, soft = false;
    var bx = { l: r.left, r: r.right }, by = { t: r.top, b: r.bottom };   // the box that must fit, per axis: the button, or the scroller it lives in
    for (var p = b.parentElement; p; p = p.parentElement) {
      var cs = getComputedStyle(p), pr = p.getBoundingClientRect(), ox = cs.overflowX, oy = cs.overflowY;
      if (ox !== 'visible') {
        var cutX = bx.l < pr.left - 1 || bx.r > pr.right + 1, scX = (ox === 'auto' || ox === 'scroll') && p.scrollWidth > p.clientWidth + 1;
        if (cutX) { if (scX) soft = true; else hard = true; }
        if (scX) bx = { l: pr.left, r: pr.right };
        vis.l = Math.max(vis.l, pr.left); vis.r = Math.min(vis.r, pr.right);
      }
      if (oy !== 'visible') {
        var cutY = by.t < pr.top - 1 || by.b > pr.bottom + 1, scY = (oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight + 1;
        if (cutY) { if (scY) soft = true; else hard = true; }
        if (scY) by = { t: pr.top, b: pr.bottom };
        vis.t = Math.max(vis.t, pr.top); vis.b = Math.min(vis.b, pr.bottom);
      }
      if (p === wf) break;
    }
    if (bx.r > vw + 1 || by.b > vh + 1 || bx.l < -1 || by.t < -1) hard = true;   // beyond the screen itself
    vis.l = Math.max(vis.l, 0); vis.t = Math.max(vis.t, 0); vis.r = Math.min(vis.r, vw); vis.b = Math.min(vis.b, vh);
    var where = [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)].join(',');
    if (hard) out.issues.push({ kind: 'CUT', what: name(b), where: where });
    else if (soft && (vis.r - vis.l < r.width - 2 || vis.b - vis.t < r.height - 2)) out.hidden = (out.hidden || 0) + 1;   // in a box that scrolls, out of sight now
    if (vis.r - vis.l < 4 || vis.b - vis.t < 4) return;   // scrolled out of a scrolling box: reachable by scrolling
    if (Math.min(r.width, r.height) < 36) out.issues.push({ kind: 'SMALL', what: name(b), where: where });
    [].slice.call(b.querySelectorAll('span, b, small')).concat([b]).forEach(function (t) {
      if (!t.clientWidth) return; var cs = getComputedStyle(t);
      if ((cs.overflowX !== 'visible' && t.scrollWidth > t.clientWidth + 1) || (cs.overflowY !== 'visible' && t.scrollHeight > t.clientHeight + 2)) out.issues.push({ kind: 'LABEL', what: name(b), where: where + ' text ' + t.scrollWidth + 'x' + t.scrollHeight + ' in ' + t.clientWidth + 'x' + t.clientHeight });
    });
    var cx = (vis.l + vis.r) / 2, cy = (vis.t + vis.b) / 2, top = document.elementFromPoint(cx, cy);
    if (top && top !== b && !b.contains(top) && !top.contains(b)) out.issues.push({ kind: 'COVERED', what: name(b), where: where + ' by ' + (top.tagName + '.' + String(top.className).split(' ')[0]) });
  });
  // the scene half: anything on top of it that is not the scene itself
  var seen = {}, hinge = W.top;
  for (var y = 20; y < hinge - 10; y += 34) for (var x = 20; x < vw; x += 34) {
    var e = document.elementFromPoint(x, y); if (!e) continue;
    var ctl = e.closest('button, [role=button], .mn-toast, .wf, .wf-back, .mn-bdock, [class*=hud-], [class*=chip], [class*=tip], [class*=bar]'); if (!ctl || /(^| )mn-(dsp|pv)( |$)/.test(ctl.className)) continue;
    var k = ctl.tagName + '.' + String(ctl.className).split(' ').slice(0, 2).join('.'); if (seen[k]) { seen[k].n++; continue; }
    var cr = ctl.getBoundingClientRect(); seen[k] = { what: k + ' "' + (ctl.getAttribute('aria-label') || ctl.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24) + '"', where: [Math.round(cr.left), Math.round(cr.top), Math.round(cr.width), Math.round(cr.height)].join(','), n: 1 }; out.scene.push(seen[k]);
  }
  out.console = [Math.round(W.left), Math.round(W.top), Math.round(W.width), Math.round(W.height)].join(',');
  return out;
};
