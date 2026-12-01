/* Minest Visual Engine inside a host — the flat pages' side of it (visual-engine/, visual-engine-2/).
   Two hosts are understood, and with neither the page runs on its own as before:
     the 3D studio   display-v2 opened through display-v2-plus/: it sends its list and scene ({ type: 'minest-ve',
                     op: 'scene' }), takes a selection, and takes a look back ('apply')
     Minest          a 2.0 page in Minest's frame (v2-bridge/bridge.js): it gives its boards
   MinestVisualEngineEmbed.connect(page, boot) calls boot(host) once: host is null, or
     { kind: 'studio', scene, onScene(fn), select(id), apply(json), close() }   scene: bridge/display-v2.js fromStudio()
     { kind: 'minest', items }
   Opened on its own, boot(null) is called at once and nothing here does anything more. */
(function () {
  'use strict';
  if (window.MinestVisualEngineEmbed) return;
  var P = window.parent, framed = !!P && P !== window;
  function post(m) { try { P.postMessage(Object.assign({ type: 'minest-ve' }, m), '*'); } catch (e) {} }

  window.MinestVisualEngineEmbed = {
    framed: framed,
    connect: function (page, boot) {
      if (!framed) { boot(null); return; }
      var VE = window.MinestVisualEngine, B = window.MinestVisualEngineBridge, done = false, listeners = [], raw = null;
      /* Minest's card styles are materials before the first scene is read: a scene read without them would take the
         base material for the studio's glass, lacquer, porcelain …, and not find its way back */
      if (window.MinestCardStyles) VE.addLibraryMaterials(window.MinestCardStyles.styles);
      function scene(data) { raw = data; var s = B.fromStudio(data.list, data.state); s.selected = data.selectedItemId || null; s.raw = data; return s; }
      function start(host) { if (done) return; done = true; boot(host); }
      window.addEventListener('message', function (e) {
        var m = e.data; if (e.source !== P || !m || m.type !== 'minest-ve' || m.op !== 'scene' || !m.data || !m.data.list) return;
        var s = scene(m.data);
        if (!s.items.length) return;
        if (!done) start({ kind: 'studio', scene: s,
          onScene: function (fn) { listeners.push(fn); },
          select: function (id) { post({ op: 'select', id: id }); },
          apply: function (json) { post({ op: 'apply', data: json }); },
          close: function () { post({ op: 'close' }); },
          raw: function () { return raw; } });
        else listeners.forEach(function (fn) { fn(s); });
      });
      post({ op: 'ready', page: page });
      /* Minest itself: its boards, when no studio has answered by then */
      var bridge = window.MinestV2Bridge;
      if (bridge && bridge.hello) bridge.hello().then(function (r) {
        if (done || !r || !Array.isArray(r.boards) || !r.boards.length) return;
        var items = VE.normalize(VE.fromBoards(r.boards)).items;
        if (items.length) start({ kind: 'minest', items: items, close: function () { bridge.close(); } });
      });
      setTimeout(function () { start(null); }, 1500);   /* a frame that is neither: on its own */
    }
  };
})();
