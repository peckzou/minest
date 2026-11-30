/* Philosophers' Island · Quest — the knowledge backpack, worn. A small leather pack on the explorer's back in third
   person (V): it follows the figure app.js draws where the player stands, fills out a little as concepts come in, carries
   one rolled scroll per unlocked tool (up to three) and its clasp glows when something new went in. Clicking the pack
   key or pressing Z opens it. Nothing of the island's own figure is changed; the pack is its own small group. */
(function (root) {
  'use strict';
  var P = root.PIQuest; if (!P) return;
  var V = null, T = null, g = null, parts = {}, flash = 0, lastN = -1;
  function build() {
    var L = function (c) { return new T.MeshLambertMaterial({ color: c }); }, box = function (w, h, d, m, x, y, z) { var b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
    var leather = L(0x8a5a36), dark = L(0x5e3c22), brass = new T.MeshBasicMaterial({ color: 0xe9c46a }), paper = L(0xf3ecd6);
    g = new T.Group(); var pack = new T.Group(); pack.position.set(0, 1.02, -0.27); g.add(pack); parts.pack = pack;
    parts.body = box(0.40, 0.46, 0.20, leather, 0, 0, 0); pack.add(parts.body);
    pack.add(box(0.42, 0.16, 0.22, dark, 0, 0.17, 0));                    // the flap
    pack.add(box(0.26, 0.17, 0.06, dark, 0, -0.10, -0.12));               // the front pocket
    parts.clasp = box(0.07, 0.07, 0.03, brass, 0, 0.08, -0.115); pack.add(parts.clasp);
    [-0.13, 0.13].forEach(function (x) { g.add(box(0.06, 0.52, 0.035, dark, x, 1.06, 0.165)); g.add(box(0.06, 0.035, 0.36, dark, x, 1.33, 0)); });   // straps over the shoulders
    parts.scrolls = [-0.12, 0, 0.12].map(function (x) { var s = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.3, 8), paper); s.position.set(x, 0.33, 0.01); s.rotation.z = x * 1.6; s.visible = false; pack.add(s); return s; });
    g.visible = false; V.scene.add(g);
  }
  function refresh() {
    var n = P.Q.items('concept').length, t = Object.keys(P.Q.tools()).length;
    if (lastN >= 0 && n + t > lastN) flash = 1; lastN = n + t;
    var f = Math.min(1, n / 20); parts.body.scale.set(1, 1, 1 + f * 0.7); parts.body.position.z = -f * 0.07;
    parts.scrolls.forEach(function (s, i) { s.visible = t > i * 3; });
  }
  function tick() {
    requestAnimationFrame(tick); if (!g) return;
    var S = V.S, you = V.explorer ? V.explorer() : null, p = V.player, moving;
    if (you) {   /* wherever app.js draws the explorer: third person, the landing, the round table, a walk with a philosopher */
      g.visible = you.y > -40; if (!g.visible) return; var sit = S.talk && S.talk.mode !== 'walk' ? 0.3 : 0;
      g.position.set(you.x, you.y - sit, you.z); g.rotation.y = you.yaw; moving = !S.talk && !S.cine && Math.hypot(p.vel.x, p.vel.z) > 0.6;
    } else {
      var on = S.tp && S.mode === 'walk' && !S.sit && !S.talk && !S.cine && S.tpD > 1.1; g.visible = !!on; if (!on) return;
      g.position.set(p.pos.x, p.pos.y, p.pos.z); g.rotation.y = p.yaw + Math.PI; moving = Math.hypot(p.vel.x, p.vel.z) > 0.6;
    }
    g.scale.setScalar(0.98);
    parts.pack.position.y = 1.02 + (moving ? Math.sin(performance.now() / 95) * 0.012 : 0);
    flash *= 0.985; var k = 1 + flash * (0.8 + 0.6 * Math.sin(performance.now() / 120)); parts.clasp.scale.set(k, k, 1);
  }
  function attach(v) { if (V) return; V = v; T = root.THREE; build(); refresh(); P.Q.on(refresh); tick(); }
  var prev = P.onIsland; P.onIsland = function (v) { if (prev) prev(v); attach(v); };
  if (P.island()) attach(P.island());
  P.pack3d = { group: function () { return g; } };
})(window);
