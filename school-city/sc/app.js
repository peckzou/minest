/* Minest · 学校之城 — the page: camera, tools, school panels, lessons and the skill book. */
(function () {
  'use strict';
  var P = window.SchoolCityPlan, S = window.SchoolCitySchools, B = window.SchoolCityBuild, T = window.THREE;
  var KEY_WORLD = 'minest.schoolcity.world.v1', KEY_LEARNED = 'minest.schoolcity.learned.v1';

  // ---------------------------------------------------------------- state

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode: keep going without saving */ } }
  function fetchStore(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  var world = (fetchStore(KEY_WORLD) && P.deserialize(fetchStore(KEY_WORLD))) || P.presetWorld();
  var learned = {};
  try { learned = JSON.parse(fetchStore(KEY_LEARNED) || '{}') || {}; } catch (e) { learned = {}; }
  var res = P.resolve(world);
  var tool = 'look', history = [], selectedCell = null;
  var ALL_SKILLS = [];
  S.SCHOOLS.forEach(function (s) { s.skills.forEach(function (k) { ALL_SKILLS.push(k.id); }); });

  var ROLE_NAMES = {
    home: ['🏠', '住家'], dock: ['⚓', '码头'], pillar: ['🏛', '柱子'], arch: ['🌉', '石拱'], clock: ['🕰', '钟楼'],
    gate: ['⛩', '清华二校门'], spire: ['⛪', '牛津尖塔'], hoover: ['🗼', '胡佛塔'], bell: ['🔔', '音乐学院钟楼']
  };

  // ---------------------------------------------------------------- DOM helpers

  function $(id) { return document.getElementById(id); }
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') el.className = attrs[k];
      else if (k === 'text') el.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }

  var toastTimer = 0;
  function toast(text) {
    var t = $('toast');
    t.textContent = text; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2800);
  }

  // ---------------------------------------------------------------- the view

  var canvas = $('gl');
  var view = B.create(canvas);
  var cam = { target: new T.Vector3(0, 0.5, 1), radius: 40, theta: 0.62, phi: 0.92 };
  var fly = null;

  function placeCamera() {
    var c = view.camera, sp = Math.sin(cam.phi);
    c.position.set(cam.target.x + cam.radius * sp * Math.sin(cam.theta), cam.target.y + cam.radius * Math.cos(cam.phi), cam.target.z + cam.radius * sp * Math.cos(cam.theta));
    c.lookAt(cam.target);
  }

  function resize() {
    view.resize(window.innerWidth, window.innerHeight);
    if (window.innerWidth < 640 && cam.radius === 40) cam.radius = 54;
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------------------------------------------------------------- labels over the schools

  var labels = [];
  function schoolOf(id) { return S.byId(id); }

  function buildLabels() {
    var box = $('labels');
    box.textContent = '';
    labels = res.schools.map(function (sc) {
      var s = res.structures[sc.structure], info = schoolOf(sc.school);
      var top = s.maxY + (s.kind === 'tower' || s.kind === 'lighthouse' ? 2.2 : 1.9);
      if (sc.school === 'mit' || sc.school === 'stanford' || sc.school === 'oxford') {
        res.structures.forEach(function (t) { var r = res.roles[t.id]; if (r.partOf === s.id || t.id === s.id) top = Math.max(top, t.maxY + 2.3); });
      }
      var done = info.skills.filter(function (k) { return learned[k.id]; }).length;
      var el = h('button', { class: 'label' + (info.uni ? ' uni' : '') + (done === info.skills.length ? ' done' : ''), type: 'button',
        onclick: function (e) { e.stopPropagation(); select(s.cells[0]); } },
        [h('span', { class: 'li', text: info.icon }), info.short, done ? h('em', { text: done + '/' + info.skills.length }) : null]);
      box.appendChild(el);
      return { el: el, pos: new T.Vector3(view.wx((s.box.minX + s.box.maxX) / 2), top, view.wz((s.box.minZ + s.box.maxZ) / 2)) };
    });
  }

  var v3 = new T.Vector3();
  function placeLabels() {
    var w = window.innerWidth, hh = window.innerHeight;
    labels.forEach(function (l) {
      v3.copy(l.pos).project(view.camera);
      if (v3.z > 1) { l.el.style.display = 'none'; return; }
      l.el.style.display = '';
      l.el.style.transform = 'translate(-50%,-100%) translate(' + ((v3.x + 1) / 2 * w).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * hh).toFixed(1) + 'px)';
    });
  }

  // ---------------------------------------------------------------- refreshing after a change

  function schoolSet() { var o = {}; res.schools.forEach(function (s) { o[s.school] = 1; }); return o; }

  function refresh(announce) {
    var before = schoolSet();
    res = P.resolve(world);
    view.rebuild(world, res);
    buildLabels();
    updateCount();
    if (announce) {
      var after = schoolSet(), fresh = Object.keys(after).filter(function (k) { return !before[k]; });
      var gone = Object.keys(before).filter(function (k) { return !after[k]; });
      if (fresh.length) toast('🎉 新学校出现：' + fresh.map(function (k) { return schoolOf(k).icon + ' ' + schoolOf(k).name; }).join('、'));
      else if (gone.length) toast('这所学校变回了普通房子：' + gone.map(function (k) { return schoolOf(k).name; }).join('、'));
    }
    if (selectedCell !== null) {
      if (res.at[selectedCell] === undefined) closePanel(); else renderPanel();
    }
  }

  function commit(change) {
    var snap = P.serialize(world);
    if (!change()) return false;
    history.push(snap);
    if (history.length > 80) history.shift();
    store(KEY_WORLD, P.serialize(world));
    refresh(true);
    return true;
  }

  function undo() {
    var snap = history.pop();
    if (!snap) { toast('没有可以撤销的了'); return; }
    world = P.deserialize(snap) || world;
    store(KEY_WORLD, P.serialize(world));
    refresh(true);
  }

  function replaceWorld(w, text) {
    history.push(P.serialize(world));
    world = w;
    store(KEY_WORLD, P.serialize(world));
    closePanel();
    refresh(false);
    toast(text);
  }

  function updateCount() {
    var n = ALL_SKILLS.filter(function (id) { return learned[id]; }).length;
    $('bookCount').textContent = n + '/' + ALL_SKILLS.length;
    $('schoolCount').textContent = Object.keys(schoolSet()).length + '/' + S.SCHOOLS.length;
  }

  // ---------------------------------------------------------------- picking

  var ray = new T.Raycaster(), ndc = new T.Vector2();
  function pick(clientX, clientY) {
    ndc.set(clientX / window.innerWidth * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, view.camera);
    var hits = ray.intersectObjects(view.pickables.concat([view.ground]), false);
    for (var i = 0; i < hits.length; i++) {
      var hit = hits[i];
      if (hit.object === view.ground) {
        var c = hit.instanceId;
        if (c === undefined) continue;
        return { type: 'ground', x: c % P.N, z: Math.floor(c / P.N) };
      }
      var cell = hit.object.userData.cell;
      if (cell === undefined) continue;
      var n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new T.Vector3(0, 1, 0);
      var d;
      if (n.y > 0.35) d = [0, 1, 0];
      else if (n.y < -0.7) d = [0, -1, 0];
      else if (Math.abs(n.x) > Math.abs(n.z)) d = [Math.sign(n.x), 0, 0];
      else d = [0, 0, Math.sign(n.z)];
      return { type: 'block', cell: cell, x: P.kx(cell), y: P.ky(cell), z: P.kz(cell), d: d };
    }
    return null;
  }

  function targetOf(hit) {
    if (!hit) return null;
    if (hit.type === 'ground') return { x: hit.x, y: 0, z: hit.z };
    return { x: hit.x + hit.d[0], y: hit.y + hit.d[1], z: hit.z + hit.d[2] };
  }

  function hover(e) {
    var hit = pick(e.clientX, e.clientY);
    view.showGhost(null); view.showRing(null);
    if (!hit) return;
    if (tool === 'block') {
      var t = targetOf(hit);
      view.showGhost(t.x, t.y, t.z, P.canPlace(world, t.x, t.y, t.z));
    } else if (tool === 'erase' && hit.type === 'block') {
      view.showGhost(hit.x, hit.y, hit.z, false);
    } else if ((tool === 'path' || tool === 'lake' || tool === 'tree') && hit.type === 'ground') {
      view.showRing(hit.x, hit.z);
    }
  }

  function tap(e) {
    var hit = pick(e.clientX, e.clientY);
    if (tool === 'look') {
      if (hit && hit.type === 'block') select(hit.cell); else closePanel();
      return;
    }
    if (!hit) return;
    if (tool === 'block') {
      var t = targetOf(hit);
      if (!commit(function () { return P.place(world, t.x, t.y, t.z); })) toast('这里放不了：方块要放在地上、方块上，或贴着另一块的侧面');
    } else if (tool === 'erase') {
      if (hit.type === 'block') commit(function () { return P.remove(world, hit.x, hit.y, hit.z); });
      else commit(function () {
        return P.removeTree(world, hit.x, hit.z) || P.setGround(world, hit.x, hit.z, P.G.GRASS);
      });
    } else if (hit.type === 'ground') {
      var x = hit.x, z = hit.z;
      if (P.isCoast(x, z)) { toast('那是大海'); return; }
      if (tool === 'path') commit(function () { return P.setGround(world, x, z, P.G.PATH); });
      if (tool === 'lake') commit(function () { return P.setGround(world, x, z, P.G.LAKE); });
      if (tool === 'tree') { if (!commit(function () { return P.plantTree(world, x, z); })) toast('树要种在空草地上'); }
    }
    hover(e);
  }

  // ---------------------------------------------------------------- camera controls

  var pointers = {}, drag = null, pinch = null;
  function count() { return Object.keys(pointers).length; }
  function pan(dx, dy) {
    var k = cam.radius / window.innerHeight * 1.1;
    var right = new T.Vector3(Math.cos(cam.theta), 0, -Math.sin(cam.theta));
    var fwd = new T.Vector3(-Math.sin(cam.theta), 0, -Math.cos(cam.theta));
    cam.target.addScaledVector(right, -dx * k).addScaledVector(fwd, dy * k);
    cam.target.x = Math.max(-16, Math.min(16, cam.target.x));
    cam.target.z = Math.max(-16, Math.min(16, cam.target.z));
  }
  function zoom(f) { cam.radius = Math.max(9, Math.min(80, cam.radius * f)); }

  canvas.addEventListener('pointerdown', function (e) {
    canvas.setPointerCapture(e.pointerId);
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    fly = null;
    if (count() === 1) drag = { x: e.clientX, y: e.clientY, moved: false, pan: e.button === 2 || e.shiftKey };
    else if (count() === 2) {
      if (drag) drag.moved = true;
      var p = Object.keys(pointers).map(function (k) { return pointers[k]; });
      pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2 };
    }
  });
  canvas.addEventListener('pointermove', function (e) {
    var p = pointers[e.pointerId];
    if (!p) { if (e.pointerType === 'mouse') hover(e); return; }
    var dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (count() === 2 && pinch) {
      var q = Object.keys(pointers).map(function (k) { return pointers[k]; });
      var d = Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y), mx = (q[0].x + q[1].x) / 2, my = (q[0].y + q[1].y) / 2;
      if (d > 0 && pinch.d > 0) zoom(pinch.d / d);
      pan(mx - pinch.mx, my - pinch.my);
      pinch = { d: d, mx: mx, my: my };
      return;
    }
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) { drag.moved = true; view.showGhost(null); }
    if (!drag.moved) return;
    if (drag.pan) pan(dx, dy);
    else {
      cam.theta -= dx * 0.006;
      cam.phi = Math.max(0.25, Math.min(1.35, cam.phi - dy * 0.005));
    }
  });
  function up(e) {
    if (!pointers[e.pointerId]) return;
    var single = count() === 1;
    delete pointers[e.pointerId];
    if (count() < 2) pinch = null;
    if (single && drag && !drag.moved && e.type === 'pointerup') tap(e);
    if (count() === 0) drag = null;
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', function () { if (!count()) { view.showGhost(null); view.showRing(null); } });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('wheel', function (e) { e.preventDefault(); fly = null; zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });

  function flyTo(s) {
    fly = {
      from: cam.target.clone(), to: new T.Vector3(view.wx((s.box.minX + s.box.maxX) / 2), s.minY + 1, view.wz((s.box.minZ + s.box.maxZ) / 2)),
      r0: cam.radius, r1: Math.min(cam.radius, 24), t: 0
    };
  }

  // ---------------------------------------------------------------- tools

  var TOOLS = [
    ['look', '👆', '查看'], ['block', '🧱', '方块'], ['path', '🛣', '道路'], ['tree', '🌳', '种树'], ['lake', '💧', '挖湖'], ['erase', '⛏', '拆除']
  ];
  var HINTS = {
    look: '点一栋楼，看它为什么是这所学校、能学什么。拖动旋转，双指或滚轮缩放，右键或 Shift 拖动平移。',
    block: '点地面放方块，点方块的顶面往上叠，点侧面往旁边接。',
    path: '点草地铺路。学校的空地要挨着路，学生也沿着路走。',
    tree: '在空草地上种树。小房子身边有两棵树就成了幼儿园。',
    lake: '点草地挖湖。湖边 2 格内的塔会变成北大的博雅塔。',
    erase: '点方块拆掉它（它上面没人托着的也会一起掉下来），点地面去掉树、路或湖。'
  };
  function setTool(id) {
    tool = id;
    Array.prototype.forEach.call(document.querySelectorAll('#tools [data-tool]'), function (b) { b.setAttribute('aria-pressed', b.dataset.tool === id ? 'true' : 'false'); });
    $('hint').textContent = HINTS[id];
    view.showGhost(null); view.showRing(null);
    canvas.style.cursor = id === 'look' ? 'grab' : 'crosshair';
  }
  var bar = $('tools');
  TOOLS.forEach(function (t, i) {
    bar.appendChild(h('button', { type: 'button', 'data-tool': t[0], 'aria-pressed': 'false', title: t[2] + '（' + (i + 1) + '）', onclick: function () { setTool(t[0]); } },
      [h('span', { class: 'ti', text: t[1] }), h('span', { class: 'tl', text: t[2] })]));
  });
  bar.appendChild(h('span', { class: 'sep' }));
  bar.appendChild(h('button', { type: 'button', title: '撤销（Ctrl+Z）', onclick: undo }, [h('span', { class: 'ti', text: '↶' }), h('span', { class: 'tl', text: '撤销' })]));
  bar.appendChild(h('button', { type: 'button', title: '重新搭好整座学校之城', onclick: function () {
    if (window.confirm('把小城恢复成搭好的学校之城？（学过的技能会保留）')) replaceWorld(P.presetWorld(), '🏙 学校之城搭好了：12 所学校都在');
  } }, [h('span', { class: 'ti', text: '🏙' }), h('span', { class: 'tl', text: '学校之城' })]));
  bar.appendChild(h('button', { type: 'button', title: '清空成一座空岛，自己从头搭', onclick: function () {
    if (window.confirm('清空小城，从一座空岛开始？（可以撤销，学过的技能会保留）')) { replaceWorld(P.emptyWorld(), '🏝 一座空岛。选“方块”开始搭吧'); setTool('block'); }
  } }, [h('span', { class: 'ti', text: '🏝' }), h('span', { class: 'tl', text: '空岛' })]));

  window.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else closePanel(); return; }
    if (!$('modal').hidden || e.target.tagName === 'INPUT') return;
    var n = +e.key;
    if (n >= 1 && n <= TOOLS.length) setTool(TOOLS[n - 1][0]);
  });

  // ---------------------------------------------------------------- the school panel

  function select(cell) {
    var id = res.at[cell];
    if (id === undefined) return;
    var r = res.roles[id];
    // A tower or gate that belongs to a school opens that school.
    if (r.partOf !== undefined) cell = res.structures[r.partOf].cells[0];
    selectedCell = cell;
    renderPanel();
  }

  function closePanel() { selectedCell = null; $('panel').hidden = true; }

  function renderPanel() {
    var panel = $('panel'), id = res.at[selectedCell];
    if (id === undefined) { closePanel(); return; }
    var s = res.structures[id], r = res.roles[id];
    panel.textContent = '';
    var close = h('button', { class: 'x', type: 'button', 'aria-label': '关闭', onclick: closePanel, text: '×' });
    if (!r.school) {
      var nm = ROLE_NAMES[r.role] || ['▫', r.role];
      panel.appendChild(h('header', null, [h('span', { class: 'pi', text: nm[0] }), h('div', null, [h('b', { text: nm[1] }), h('small', { text: s.cells.length + ' 块方块' })]), close]));
      panel.appendChild(h('div', { class: 'why' }, [h('b', { text: '为什么是它？' }), h('p', { text: r.why })]));
      panel.appendChild(h('p', { class: 'note', text: '想让它变成学校？打开“技能册”看每所学校的搭法。' }));
      panel.hidden = false;
      return;
    }
    var info = schoolOf(r.school);
    var done = info.skills.filter(function (k) { return learned[k.id]; }).length;
    panel.style.setProperty('--school', info.color);
    panel.appendChild(h('header', null, [h('span', { class: 'pi', text: info.icon }),
      h('div', null, [h('b', { text: info.name }), h('small', { text: info.en })]), close]));
    panel.appendChild(h('p', { class: 'motto', text: info.motto }));
    panel.appendChild(h('div', { class: 'why' }, [h('b', { text: '为什么是它？' }), h('p', { text: r.why })]));
    panel.appendChild(h('h4', { text: '在这里能学的技能 · ' + done + '/' + info.skills.length }));
    var list = h('div', { class: 'skills' });
    info.skills.forEach(function (k) {
      list.appendChild(h('button', { type: 'button', class: 'skill' + (learned[k.id] ? ' got' : ''), onclick: function () { openLesson(info, k); } },
        [h('span', { class: 'si', text: k.icon }), h('span', { class: 'sn', text: k.name }), h('span', { class: 'ss', text: learned[k.id] ? '✓ 学会了' : '去上课 →' })]));
    });
    panel.appendChild(list);
    if (done === info.skills.length) panel.appendChild(h('div', { class: 'diploma', text: '🎓 已从' + info.name + '毕业' }));
    panel.hidden = false;
  }

  // ---------------------------------------------------------------- lessons

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  var lastFocus = null;
  function openModal() {
    lastFocus = document.activeElement;
    $('modal').hidden = false;
    var f = $('sheet').querySelector('button:not(.x)') || $('sheet').querySelector('button');
    if (f) f.focus();
  }
  function closeModal() {
    $('modal').hidden = true;
    if (lastFocus && lastFocus.isConnected) lastFocus.focus();
  }
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) closeModal(); });

  function sheetHead(icon, title, sub) {
    return h('header', null, [h('span', { class: 'pi', text: icon }), h('div', null, [h('b', { text: title }), h('small', { text: sub })]),
      h('button', { class: 'x', type: 'button', 'aria-label': '关闭', onclick: closeModal, text: '×' })]);
  }

  function openLesson(info, k) {
    var sheet = $('sheet');
    sheet.textContent = '';
    sheet.style.setProperty('--school', info.color);
    sheet.appendChild(sheetHead(k.icon, k.name, info.name + ' · ' + info.en));
    sheet.appendChild(h('div', { class: 'lesson' }, [h('p', { text: k.lesson })]));
    sheet.appendChild(h('div', { class: 'row' }, [h('button', { type: 'button', class: 'primary', text: '学完了，考考我 →', onclick: function () { quiz(info, k, 0); } })]));
    openModal();
  }

  function quiz(info, k, i) {
    var sheet = $('sheet'), q = k.quiz[i];
    sheet.textContent = '';
    sheet.appendChild(sheetHead(k.icon, k.name, '小测 ' + (i + 1) + ' / ' + k.quiz.length));
    sheet.appendChild(h('p', { class: 'q', text: q.q }));
    var opts = h('div', { class: 'opts' }), right = q.options[q.a], fb = h('p', { class: 'fb', 'aria-live': 'polite' });
    shuffle(q.options).forEach(function (o) {
      opts.appendChild(h('button', { type: 'button', class: 'opt', text: o, onclick: function (e) {
        var b = e.currentTarget;
        if (o === right) {
          b.classList.add('ok');
          Array.prototype.forEach.call(opts.children, function (c) { c.disabled = true; });
          fb.textContent = '答对了！';
          setTimeout(function () { if (i + 1 < k.quiz.length) quiz(info, k, i + 1); else pass(info, k); }, 650);
        } else {
          b.classList.add('no'); b.disabled = true;
          fb.textContent = '再想想。可以回看课文：' + k.lesson.slice(0, 60) + '…';
        }
      } }));
    });
    sheet.appendChild(opts);
    sheet.appendChild(fb);
    var first = opts.querySelector('button');
    if (first) first.focus();
  }

  function pass(info, k) {
    var was = learned[k.id];
    learned[k.id] = learned[k.id] || Date.now();
    store(KEY_LEARNED, JSON.stringify(learned));
    var done = info.skills.filter(function (s) { return learned[s.id]; }).length;
    var sheet = $('sheet');
    sheet.textContent = '';
    sheet.appendChild(sheetHead('✅', '学会了：' + k.name, info.name));
    var kids = [h('p', { class: 'big', text: was ? '复习完成！' : '新技能 +1' })];
    if (done === info.skills.length) kids.push(h('div', { class: 'diploma', text: '🎓 ' + info.name + ' 毕业证：三项技能全部学会' }));
    var uniDone = S.SCHOOLS.filter(function (s) { return s.uni; }).every(function (s) { return s.skills.every(function (x) { return learned[x.id]; }); });
    if (uniDone) kids.push(h('div', { class: 'diploma gold', text: '🏆 七所名校全部毕业！你是学校之城的学霸' }));
    sheet.appendChild(h('div', { class: 'lesson' }, kids));
    var nextSkill = info.skills.filter(function (s) { return !learned[s.id]; })[0];
    sheet.appendChild(h('div', { class: 'row' }, [
      nextSkill ? h('button', { type: 'button', class: 'primary', text: '下一课：' + nextSkill.name, onclick: function () { openLesson(info, nextSkill); } }) : null,
      h('button', { type: 'button', text: '回到小城', onclick: closeModal })
    ]));
    var f = sheet.querySelector('.row button'); if (f) f.focus();
    updateCount();
    buildLabels();
    if (selectedCell !== null) renderPanel();
  }

  // ---------------------------------------------------------------- the skill book and the building guide

  function openBook() {
    var sheet = $('sheet'), built = {};
    res.schools.forEach(function (s) { built[s.school] = built[s.school] || s.structure; });
    sheet.textContent = '';
    sheet.style.removeProperty('--school');
    var n = ALL_SKILLS.filter(function (id) { return learned[id]; }).length;
    sheet.appendChild(sheetHead('📖', '技能册 · 建造指南', '学会 ' + n + ' / ' + ALL_SKILLS.length + ' 项技能 · 建成 ' + Object.keys(built).length + ' / ' + S.SCHOOLS.length + ' 所学校'));
    sheet.appendChild(h('details', { class: 'rules' }, [
      h('summary', { text: '方块怎么变成建筑？（Little City 的规则）' }),
      h('p', { text: '所有方块都一样，变成什么，看它放在哪、挨着什么。先给每块方块定种类（从上往下，先符合的算）：' }),
      h('ol', null, [
        h('li', { text: '放在水面那一层 → 码头' }),
        h('li', { text: '悬空，最长 3 块，两头都搭在方块上 → 拱' }),
        h('li', { text: '竖着叠 4 块以上、四周不挨别的楼、顶上是空的、离海 2 格内 → 灯塔' }),
        h('li', { text: '竖着叠 3 块以上、四周不挨别的楼 → 塔' }),
        h('li', { text: '其余 → 楼房' })
      ]),
      h('p', { text: '挨在一起的同种方块合成一栋楼。再看这栋楼的形状和邻居决定它是哪所学校：楼顶只剩一块 → 圆顶；围住空地 → 庭院；挨着塔 → 尖塔、钟楼；挨着空地和路 → 操场；挨着树 → 幼儿园……' })
    ]));
    var grid = h('div', { class: 'book' });
    S.SCHOOLS.forEach(function (info) {
      var done = info.skills.filter(function (k) { return learned[k.id]; }).length, at = built[info.id];
      var card = h('section', { class: 'card' + (at !== undefined ? ' built' : ''), style: '--school:' + info.color }, [
        h('header', null, [h('span', { class: 'pi', text: info.icon }), h('div', null, [h('b', { text: info.name }), h('small', { text: info.en })]),
          h('span', { class: 'state', text: at !== undefined ? '已建成' : '未建成' })]),
        h('p', { class: 'build', text: '怎么搭：' + info.build }),
        h('ul', null, info.skills.map(function (k) { return h('li', { class: learned[k.id] ? 'got' : '', text: (learned[k.id] ? '✓ ' : '○ ') + k.icon + ' ' + k.name }); })),
        at !== undefined
          ? h('button', { type: 'button', class: 'primary', text: done === info.skills.length ? '🎓 回母校看看' : '去这所学校上课', onclick: function () {
              var s = res.structures[at];
              closeModal(); setTool('look'); flyTo(s); selectedCell = s.cells[0]; renderPanel();
            } })
          : h('p', { class: 'note', text: '先在小城里把它搭出来，才能入学。' })
      ]);
      grid.appendChild(card);
    });
    sheet.appendChild(grid);
    openModal();
  }
  $('bookBtn').addEventListener('click', openBook);

  // ---------------------------------------------------------------- start

  setTool('look');
  refresh(false);
  placeCamera();
  var last = performance.now(), clockT = 0;
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now; clockT += dt;
    if (fly) {
      fly.t = Math.min(1, fly.t + dt * 1.8);
      var e = fly.t * fly.t * (3 - 2 * fly.t);
      cam.target.lerpVectors(fly.from, fly.to, e);
      cam.radius = fly.r0 + (fly.r1 - fly.r0) * e;
      if (fly.t >= 1) fly = null;
    }
    placeCamera();
    view.update(dt, clockT);
    view.renderer.render(view.scene, view.camera);
    placeLabels();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  $('boot').hidden = true;
  if (!fetchStore('minest.schoolcity.seen')) { store('minest.schoolcity.seen', '1'); toast('欢迎来到学校之城：点一所学校，看它为什么长成这样，再进去学技能'); }

  window.SchoolCity = { get world() { return world; }, get res() { return res; }, setTool: setTool, openBook: openBook, select: select, undo: undo,
    tapAt: function (x, y) { tap({ clientX: x, clientY: y }); } };
})();
