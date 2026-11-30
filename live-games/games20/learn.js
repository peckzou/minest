/* Minest Games 20 · the ten learning games (a student plays alone; each is also a Live level)
   💧 水滴旅行 Droplet Journey   answer to travel the river down to the sea
   🫧 泡泡升空 Bubble Pop        pop the bubble with the right word before it floats away
   🌧 接雨滴   Rain Catcher      slide the bucket under the right drop
   🧺 分类漂流 Sort It           send each card to the bin it belongs in
   🔗 排排队   Chain Reaction    put the steps in order (or repeat a chain from memory)
   🔡 拼写水塔 Spell It          build the word from tiles
   🔍 错误侦探 Error Detective   find the mistake in a sentence and fix it
   🗺 图解标注 Label It          put the labels on the picture
   🎧 听音寻词 Listen Up         hear the word, find it
   🏔 登顶挑战 Summit            mixed questions up a mountain; a miss slides you back and comes round again */
(function () {
  'use strict';
  const G = window.MinestGames20; if (!G) return;
  const { ui, mix, pick, esc } = G;

  /* ---- question makers --------------------------------------------------------------------------------------------- */
  function qTerm(ctx, c) { const m = G.mcq(ctx.deck, c, 'term'); return { card: c, kicker: ctx.T('哪个词是这个意思？', 'Which word means this?'), text: c.def, options: m.options, answer: c.term }; }
  function qDef(ctx, c) { const m = G.mcq(ctx.deck, c, 'def'); return { card: c, kicker: ctx.T('它是什么意思？', 'What does it mean?'), text: c.term, sub: c.py, options: m.options, answer: c.def, say: c.term }; }
  function qPic(ctx, c) { const m = G.mcq(ctx.deck, c, 'term'); return { card: c, kicker: ctx.T('图上画的是什么？', 'What does the picture show?'), text: '', img: c.img, options: m.options, answer: c.term }; }
  function qCloze(ctx, c) {
    const z = G.cloze(c), m = G.mcq(ctx.deck, c, 'term');
    return { card: c, kicker: ctx.T('哪个词填进去才对？', 'Which word fits the gap?'), text: z.before + '＿＿' + z.after, html: esc(z.before) + '<span class="g20-gap"></span>' + esc(z.after), sub: ctx.deck.zh ? z.en.replace(new RegExp(c.def.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '…') : '', options: m.options, answer: c.term, yes: c.sent };
  }
  function qNext(ctx, order, i) {
    const d = ctx.deck, c = d.byId[order.ids[i]], n = d.byId[order.ids[i + 1]], others = mix(d.cards.filter(x => x.id !== n.id && x.id !== c.id)).slice(0, 3);
    return { card: n, kicker: order.title, text: ctx.T('「' + c.term + '」之后是哪一步？', 'What comes after “' + c.term + '”?'), options: mix([n].concat(others)).map(x => ({ text: x.term, sub: x.py, ok: x.id === n.id })), answer: n.term };
  }
  function qCause(ctx, r) {
    const d = ctx.deck, a = d.byId[r.from], b = d.byId[r.to], others = mix(d.cards.filter(x => x.id !== a.id && x.id !== b.id && !d.relations.some(q => q.from === a.id && q.to === x.id))).slice(0, 3);
    return { card: b, kicker: ctx.T('想一想因果', 'Think: cause and effect'), text: ctx.T('「' + a.term + '」会带来什么？', 'What does “' + a.term + '” lead to?'), options: mix([b].concat(others)).map(x => ({ text: x.term, sub: x.py, ok: x.id === b.id })), answer: b.term, yes: r.why, explain: r.why };
  }
  /* n questions, every askable card before any repeats, the kinds taking turns; steps and causes woven in */
  function mixed(ctx, n, deep) {
    const d = ctx.deck, out = [], cards = G.rounds(d.askable, n);
    cards.forEach((c, i) => {
      const kinds = [qTerm, qDef]; if (c.img) kinds.push(qPic); if (G.cloze(c) && d.askable.length >= 3) kinds.push(qCloze);
      out.push(kinds[i % kinds.length](ctx, c));
    });
    if (deep) {
      const extra = [];
      d.orders.forEach(o => { for (let i = 0; i + 1 < o.ids.length; i++) extra.push(qNext(ctx, o, i)); });
      d.relations.filter(r => r.type === 'causes' || r.type === 'leads-to' || r.type === 'flows-into').forEach(r => extra.push(qCause(ctx, r)));
      mix(extra).slice(0, Math.floor(n / 3)).forEach((q, i) => { out[Math.min(out.length - 1, 2 + i * 3)] = q; });
    }
    return out;
  }
  function again(ctx, c, not) { const kinds = [qTerm, qDef].concat(c.img ? [qPic] : []).filter(k => k !== not); return pick(kinds)(ctx, c); }
  /* one question in a cloud with its answers; one try, then what was right */
  function ask(ctx, box, q, done) {
    const T = ctx.T;
    box.innerHTML = ui.cloud({ kicker: q.kicker, text: q.text, html: q.html, sub: q.sub, img: q.img }) + '<div data-opts></div>';
    if (q.say) ctx.say(q.say);
    const o = ui.options(ctx, box.querySelector('[data-opts]'), q.options, opt => {
      if (opt.ok) { ctx.right(q.card, typeof q.pts === 'function' ? q.pts() : q.pts); ui.explain(ctx, box, true, q.yes || T('对了！', 'Right!'), () => done(true), q.yes ? 1900 : 900); return true; }
      ctx.wrong(q.card); o.lock(); o.reveal();
      ui.explain(ctx, box, false, q.explain || T('答案是：', 'The answer: ') + q.answer, () => done(false));
      return false;
    }, q.options.some(x => x.img) ? 'pics' : '');
  }
  const twoPane = (scene) => '<div class="g20-two"><div class="g20-scene">' + scene + '</div><div class="g20-panel" data-panel></div></div>';

  /* ---- 1 · 💧 Droplet Journey --------------------------------------------------------------------------------------- */
  G.add({
    id: 'journey', kind: 'learn', icon: '💧', color: '#1f8fe0', name: '水滴旅行', nameEn: 'Droplet Journey', tag: '答对一题，水滴往大海流一站', tagEn: 'Each right answer carries the droplet one stop to the sea',
    start(ctx) {
      const T = ctx.T, n = Math.min(8, Math.max(5, ctx.deck.askable.length)), qs = mixed(ctx, n, true);
      const pts = Array.from({ length: n + 1 }, (_, i) => [40 + i * (520 / n), 96 + 44 * Math.sin(i * 1.25 + .6)]);
      let path = 'M' + pts[0].join(' '); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], mx = (a[0] + b[0]) / 2; path += ' C' + mx + ' ' + a[1] + ' ' + mx + ' ' + b[1] + ' ' + b[0] + ' ' + b[1]; }
      ctx.stage.innerHTML = twoPane('<svg viewBox="0 0 600 190" class="g20-map" role="img" aria-label="' + T('通往大海的河', 'The river to the sea') + '"><path d="M0 150 Q150 120 300 150 T600 140 V190 H0Z" fill="#8fdca8"/><path d="' + path + '" fill="none" stroke="#bfe6ff" stroke-width="22" stroke-linecap="round"/><path class="g20-flow" d="' + path + '" fill="none" stroke="#2f9be8" stroke-width="14" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>' +
        pts.map((p, i) => i === n ? '<text x="' + (p[0] - 4) + '" y="' + (p[1] + 12) + '" font-size="34" text-anchor="middle">🌊</text>' : '<circle class="g20-stop" data-stop="' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="9"/>').join('') + '<g class="g20-drop" data-drop><path d="M0 -20 C12 -4 14 4 14 9 A14 14 0 0 1 -14 9 C-14 4 -12 -4 0 -20Z" fill="#fff" stroke="#1668b8" stroke-width="3"/><circle cx="-4" cy="6" r="2.2" fill="#10243e"/><circle cx="5" cy="6" r="2.2" fill="#10243e"/><path d="M-3 12 q3.5 3 7 0" stroke="#10243e" stroke-width="1.8" fill="none" stroke-linecap="round"/></g></svg>');
      const panel = ctx.stage.querySelector('[data-panel]'), drop = ctx.stage.querySelector('[data-drop]'), flow = ctx.stage.querySelector('.g20-flow');
      let i = 0, lives = 3;
      function move() { const p = pts[i]; drop.style.transform = 'translate(' + p[0] + 'px,' + (p[1] - 12) + 'px)'; flow.style.strokeDashoffset = 100 - i / n * 100; ctx.stage.querySelectorAll('[data-stop]').forEach(s => s.classList.toggle('on', +s.dataset.stop < i)); }
      function next() {
        ctx.progress(i, n); ctx.hearts(lives, 3); move();
        if (i >= n) return ctx.after(900, () => ctx.finish());
        ask(ctx, panel, qs[i], ok => {
          if (ok) { i++; ctx.sfx('move'); } else { lives--; qs[i] = again(ctx, qs[i].card); if (lives <= 0) { ctx.hearts(0, 3); return ctx.finish({ cleared: false }); } }
          next();
        });
      }
      next();
    }
  });

  /* ---- 2 · 🫧 Bubble Pop --------------------------------------------------------------------------------------------- */
  G.add({
    id: 'bubbles', kind: 'learn', icon: '🫧', color: '#14a3b8', name: '泡泡升空', nameEn: 'Bubble Pop', tag: '在泡泡飘走之前，戳破对的那个', tagEn: 'Pop the right bubble before it floats away',
    start(ctx) {
      const T = ctx.T, d = ctx.deck, cards = G.rounds(d.askable, Math.min(8, Math.max(6, d.askable.length)));
      let i = 0;
      function round() {
        ctx.progress(i, cards.length);
        if (i >= cards.length) return ctx.finish();
        const c = cards[i], m = G.mcq(d, c, 'term'), lanes = mix([0, 1, 2, 3]).slice(0, m.options.length), secs = Math.max(6.5, 10 - i * .35);
        let over = false, missed = false;
        ctx.stage.innerHTML = '<div class="g20-bub">' + ui.cloud({ small: true, kicker: T('戳破这个意思的词', 'Pop the word that means'), text: c.def }) + '<div class="g20-bubfield" data-field>' +
          m.options.map((o, k) => '<button type="button" class="g20-bubble" data-k="' + k + '" style="--lane:' + lanes[k] + ';--secs:' + (secs + (k % 2) * .8) + 's;--delay:' + (k * .35) + 's;--sway:' + (k % 2 ? 1 : -1) + '"><kbd>' + (k + 1) + '</kbd><span>' + esc(o.text) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span></button>').join('') + '</div></div>';
        const field = ctx.stage.querySelector('[data-field]'), btns = Array.from(field.querySelectorAll('.g20-bubble'));
        function end(ok, text) { if (over) return; over = true; btns.forEach(b => { b.disabled = true; if (m.options[+b.dataset.k].ok) b.classList.add('ok'); else b.classList.add('fade'); }); ui.explain(ctx, ctx.stage.querySelector('.g20-bub'), ok, text, () => { i++; round(); }, ok ? 800 : 1900); }
        function pop(k) {
          const b = btns[k]; if (over || !b || b.disabled) return;
          if (m.options[k].ok) { b.classList.add('pop'); ctx.sfx('pop'); if (!missed) ctx.right(c); else ctx.sfx('good'); end(true, T('啪！', 'Pop!') + ' ' + c.term + ' = ' + c.def); }
          else { b.disabled = true; b.classList.add('burst'); if (!missed) { missed = true; ctx.wrong(c); } else ctx.sfx('bad'); }
        }
        btns.forEach((b, k) => { b.onclick = () => pop(k); b.addEventListener('animationend', e => { if (e.animationName === 'g20rise' && m.options[k].ok && !over) { if (!missed) ctx.wrong(c); end(false, T('飘走了…是 ', 'It floated away… it was ') + c.term); } }); });
        ctx.keys(e => { const k = '1234'.indexOf(e.key); if (k >= 0) { pop(k); return true; } });
      }
      round();
    }
  });

  /* ---- 3 · 🌧 Rain Catcher ------------------------------------------------------------------------------------------- */
  G.add({
    id: 'rain', kind: 'learn', icon: '🌧', color: '#4267d6', name: '接雨滴', nameEn: 'Rain Catcher', tag: '把水桶移到对的雨滴下面', tagEn: 'Slide the bucket under the right raindrop',
    start(ctx) {
      const T = ctx.T, d = ctx.deck, cards = G.rounds(d.askable, Math.min(8, Math.max(6, d.askable.length)));
      let i = 0, lane = 1, stop = null;
      function round() {
        if (stop) stop();
        ctx.progress(i, cards.length);
        if (i >= cards.length) return ctx.finish();
        const c = cards[i], m = G.mcq(d, c, 'term', 3), n = m.options.length, secs = Math.max(5, 8 - i * .3);
        lane = Math.min(lane, n - 1);
        ctx.stage.innerHTML = '<div class="g20-rain">' + ui.cloud({ small: true, kicker: T('接住这个意思的词', 'Catch the word that means'), text: c.def }) + '<div class="g20-lanes" data-lanes style="--n:' + n + '">' +
          m.options.map((o, k) => '<button type="button" class="g20-lane" data-k="' + k + '" aria-label="' + esc(o.text) + '"><span class="g20-rdrop" data-drop><b>' + esc(o.text) + '</b>' + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span></button>').join('') +
          '<span class="g20-bucket" data-bucket aria-hidden="true">🪣</span></div><p class="g20-tip">' + T('点一条雨道，或按 ← →', 'Tap a lane, or press ← →') + '</p></div>';
        const lanes = ctx.stage.querySelector('[data-lanes]'), drops = Array.from(lanes.querySelectorAll('[data-drop]')), bucket = lanes.querySelector('[data-bucket]');
        let t = 0, over = false;
        const put = () => { bucket.style.setProperty('--lane', lane); };
        put();
        lanes.querySelectorAll('.g20-lane').forEach(b => { b.onclick = () => { if (!over) { lane = +b.dataset.k; put(); ctx.sfx('click'); } }; });
        ctx.keys(e => { if (over) return; if (e.key === 'ArrowLeft') { lane = Math.max(0, lane - 1); put(); return true; } if (e.key === 'ArrowRight') { lane = Math.min(n - 1, lane + 1); put(); return true; } const k = '123'.indexOf(e.key); if (k >= 0 && k < n) { lane = k; put(); return true; } });
        stop = ctx.frame(dt => {
          if (over) return;
          t += dt / secs;
          const h = lanes.clientHeight - 118;
          drops.forEach(el => { el.style.transform = 'translateY(' + Math.min(1, t) * h + 'px)'; });
          if (t >= 1) {
            over = true; const ok = m.options[lane].ok;
            drops.forEach((el, k) => el.classList.add(m.options[k].ok ? 'ok' : 'fade'));
            if (ok) { ctx.right(c); bucket.classList.add('got'); } else ctx.wrong(c);
            ui.explain(ctx, ctx.stage.querySelector('.g20-rain'), ok, ok ? T('接住了！', 'Caught it!') + ' ' + c.term : T('要接的是 ', 'The one to catch was ') + c.term, () => { i++; round(); }, ok ? 800 : 1900);
          }
        });
      }
      round();
    }
  });

  /* ---- 4 · 🧺 Sort It ------------------------------------------------------------------------------------------------- */
  function sortPlan(d, T) {
    const cats = Object.keys(d.cats).filter(k => d.cats[k].length >= 2).slice(0, 3);
    if (cats.length >= 2) {
      const pool = d.cards.filter(c => cats.indexOf(c.cat) >= 0);
      return { mode: 'cat', bins: cats.map(k => ({ k, label: k })), items: G.rounds(pool, Math.min(10, Math.max(6, pool.length))).map(c => ({ card: c, bin: c.cat, face: c.term, sub: c.py, img: c.img })) };
    }
    const items = G.rounds(d.askable, Math.min(10, Math.max(6, d.askable.length))).map((c, i) => {
      const truth = (i + Math.floor(Math.random() * 2)) % 2 === 0, other = G.lures(d, c, 1)[0];
      return { card: c, bin: truth || !other ? 'y' : 'n', face: c.term, sub: c.py, pair: truth || !other ? c.def : other.def };
    });
    return { mode: 'pair', bins: [{ k: 'y', label: T('✓ 对', '✓ True') }, { k: 'n', label: T('✗ 不对', '✗ False') }], items };
  }
  G.sortPlan = sortPlan;
  G.add({
    id: 'sort', kind: 'learn', icon: '🧺', color: '#e58a1f', name: '分类漂流', nameEn: 'Sort It', tag: '把每张卡片送进它该去的篮子', tagEn: 'Send each card to the bin it belongs in',
    start(ctx) {
      const T = ctx.T, plan = sortPlan(ctx.deck, T);
      let i = 0;
      function round() {
        ctx.progress(i, plan.items.length);
        if (i >= plan.items.length) return ctx.finish();
        const it = plan.items[i];
        ctx.stage.innerHTML = '<div class="g20-sort"><p class="g20-kicker">' + (plan.mode === 'cat' ? T('它属于哪一类？', 'Which group does it belong to?') : T('这一对配得对吗？', 'Is this pair right?')) + '</p>' +
          '<button type="button" class="g20-card" data-tile>' + (it.img ? '<img alt="" src="' + esc(it.img) + '">' : '') + '<b>' + esc(it.face) + '</b>' + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + (it.pair ? '<span class="pair">' + esc(it.pair) + '</span>' : '') + '</button>' +
          '<div class="g20-bins">' + plan.bins.map((b, k) => '<button type="button" class="g20-bin" data-slot="' + esc(b.k) + '"><kbd>' + (k + 1) + '</kbd>' + esc(b.label) + '</button>').join('') + '</div><p class="g20-tip">' + T('拖过去，或直接点篮子', 'Drag it over, or tap a bin') + '</p></div>';
        const box = ctx.stage.querySelector('.g20-sort'), tile = box.querySelector('[data-tile]');
        let over = false;
        function drop(slot) {
          if (over) return true; over = true;
          const ok = slot.dataset.slot === it.bin, right = box.querySelector('[data-slot="' + CSS.escape(it.bin) + '"]');
          tile.classList.add('placed', ok ? 'ok' : 'no'); right.classList.add('ok'); if (!ok) slot.classList.add('no');
          if (ok) ctx.right(it.card); else ctx.wrong(it.card);
          ui.explain(ctx, box, ok, plan.mode === 'cat' ? it.face + ' → ' + it.bin : it.card.term + ' = ' + it.card.def, () => { i++; round(); }, ok ? 750 : 1900);
          return true;
        }
        ui.place(ctx, box, (t, slot) => drop(slot), () => tile);
        ctx.keys(e => { let k = '123'.indexOf(e.key); if (plan.bins.length === 2) { if (e.key === 'ArrowLeft') k = 0; if (e.key === 'ArrowRight') k = 1; } const s = box.querySelectorAll('[data-slot]')[k]; if (k >= 0 && s) { drop(s); return true; } });
      }
      round();
    }
  });

  /* ---- 5 · 🔗 Chain Reaction ----------------------------------------------------------------------------------------- */
  G.add({
    id: 'chain', kind: 'learn', icon: '🔗', color: '#7a52e0', name: '排排队', nameEn: 'Chain Reaction', tag: '按先后顺序点亮每一步', tagEn: 'Tap the steps in the order they happen',
    need(d, T) { return d.orders.length || d.cards.length >= 4 ? '' : T('至少需要 4 张词卡', 'Needs at least 4 cards'); },
    start(ctx) {
      const T = ctx.T, d = ctx.deck, rounds = [];
      if (d.orders.length) d.orders.slice(0, 2).forEach(o => { const ids = o.ids.slice(0, 6); rounds.push({ title: o.title, ids, face: 'pic' }, { title: o.title, ids, face: 'term' }); if (ids.every(id => d.byId[id].def)) rounds.push({ title: o.title, ids, face: 'def' }); });
      else [3, 4, 5].forEach(n => rounds.push({ memory: true, ids: mix(d.cards).slice(0, Math.min(n, d.cards.length)).map(c => c.id), face: 'term' }));
      const total = rounds.reduce((s, r) => s + r.ids.length, 0);
      let ri = 0, done = 0;
      const face = (c, f) => (f === 'pic' && c.img ? '<img alt="" src="' + esc(c.img) + '">' : '') + '<b>' + esc(f === 'def' ? c.def : c.term) + '</b>' + (f !== 'def' && c.py ? '<small>' + esc(c.py) + '</small>' : '');
      function round() {
        if (ri >= rounds.length) return ctx.finish();
        const r = rounds[ri], cards = r.ids.map(id => d.byId[id]);
        let order = mix(cards); if (order.map(c => c.id).join() === r.ids.join()) order.reverse();
        let at = 0, slips = {}, ready = !r.memory;
        ctx.progress(done, total);
        ctx.stage.innerHTML = '<div class="g20-chain"><p class="g20-kicker">' + esc(r.memory ? T('看好顺序，再照着点一遍', 'Watch the order, then tap it back') : r.title) + '</p><h2 class="g20-h">' + (r.memory ? T('记住这条链', 'Remember this chain') : r.face === 'def' ? T('只看意思，排出先后', 'Only the meanings now: put them in order') : T('哪一步在前？按顺序点', 'What happens first? Tap them in order')) + '</h2>' +
          '<ol class="g20-links">' + cards.map((c, k) => '<li data-link="' + k + '"><span>' + (k + 1) + '</span></li>').join('') + '</ol>' +
          '<div class="g20-pool' + (r.face === 'def' ? ' wide' : '') + '">' + order.map(c => '<button type="button" class="g20-card small" data-id="' + esc(c.id) + '">' + face(c, r.face) + '</button>').join('') + '</div></div>';
        const box = ctx.stage.querySelector('.g20-chain'), btn = id => box.querySelector('[data-id="' + CSS.escape(id) + '"]');
        function tap(b) {
          if (!ready || b.disabled) return;
          const want = cards[at];
          if (b.dataset.id === want.id) {
            b.disabled = true; b.classList.add('ok'); const li = box.querySelector('[data-link="' + at + '"]'); li.innerHTML = '<span>' + (at + 1) + '</span>' + face(want, r.face === 'pic' ? 'term' : r.face); li.classList.add('on');
            if (slips[at]) ctx.sfx('good'); else ctx.right(want);
            if (r.face !== 'def') ctx.say(want.term);
            at++; done++; ctx.progress(done, total);
            if (at >= cards.length) { ready = false; box.querySelector('.g20-links').classList.add('whole'); ui.explain(ctx, box, true, cards.map(c => c.term).join(' → '), () => { ri++; round(); }, 1700); }
          } else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); if (!slips[at]) { slips[at] = 1; ctx.wrong(want); } else ctx.sfx('bad'); if (r.memory) show(); }
        }
        function show() {   // the chain lights up one card at a time
          ready = false; box.classList.add('watch');
          cards.forEach((c, k) => { ctx.after(500 + k * 850, () => { const b = btn(c.id); b.classList.add('flash'); ctx.sfx('tick'); ctx.after(600, () => b.classList.remove('flash')); }); });
          ctx.after(500 + cards.length * 850 + 200, () => { ready = true; box.classList.remove('watch'); ctx.note(T('轮到你了', 'Your turn')); });
        }
        box.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => tap(b); });
        ctx.keys(e => { const k = '123456'.indexOf(e.key), b = box.querySelectorAll('[data-id]')[k]; if (k >= 0 && b) { tap(b); return true; } });
        if (r.memory) show();
      }
      round();
    }
  });

  /* ---- 6 · 🔡 Spell It ------------------------------------------------------------------------------------------------- */
  function spellable(c) { const t = c.term; if (c.zh) { const ch = Array.from(t); return ch.length >= 2 && ch.length <= 6 && ch.every(G.han); } return /^[A-Za-z][A-Za-z ]{2,15}$/.test(t) && t.replace(/ /g, '').length >= 3; }
  G.add({
    id: 'spell', kind: 'learn', icon: '🔡', color: '#d6456b', name: '拼写水塔', nameEn: 'Spell It', tag: '用字块把词拼出来', tagEn: 'Build the word from its tiles',
    need(d, T) { return d.askable.filter(spellable).length >= 3 ? '' : T('需要 3 个能拼的词（2–6 个汉字或 3–14 个字母）', 'Needs 3 words that can be spelled (3–14 letters)'); },
    start(ctx) {
      const T = ctx.T, d = ctx.deck, pool = d.askable.filter(spellable), cards = G.rounds(pool, Math.min(6, Math.max(5, pool.length)));
      const allCh = Array.from(new Set(pool.reduce((a, c) => a.concat(Array.from(c.term)), [])));
      let i = 0;
      function round() {
        ctx.progress(i, cards.length);
        if (i >= cards.length) return ctx.finish();
        const c = cards[i], chars = Array.from(c.zh ? c.term : c.term.toLowerCase()), need = chars.map((ch, k) => ({ ch, k })).filter(x => x.ch !== ' ');
        const decoys = mix(c.zh ? allCh.filter(x => chars.indexOf(x) < 0) : 'aeiorstnl'.split('').filter(x => chars.indexOf(x) < 0)).slice(0, 2);
        const tiles = mix(need.map(x => x.ch).concat(decoys));
        let at = 0, slipped = false;
        ctx.stage.innerHTML = '<div class="g20-spell">' + ui.cloud({ small: true, kicker: T('把这个词拼出来', 'Spell the word for'), img: c.img, text: c.def, sub: c.zh ? c.py : '' }) +
          '<div class="g20-slots" aria-label="' + T('要拼的词', 'The word') + '">' + chars.map((ch, k) => ch === ' ' ? '<i class="sp"></i>' : '<span class="g20-slot" data-at="' + k + '"></span>').join('') + '</div>' +
          '<div class="g20-tiles">' + tiles.map((ch, k) => '<button type="button" class="g20-tilebtn" data-ch="' + esc(ch) + '">' + esc(ch) + '</button>').join('') + '</div>' +
          '<div class="g20-row"><button type="button" class="g20-btn quiet" data-hint>' + T('💡 给我下一个', '💡 Show me the next one') + '</button></div></div>';
        const box = ctx.stage.querySelector('.g20-spell');
        function miss() { if (!slipped) { slipped = true; ctx.wrong(c); } else ctx.sfx('bad'); }
        function fill(b) {
          const x = need[at]; b.disabled = true; b.classList.add('used');
          const s = box.querySelector('[data-at="' + x.k + '"]'); s.textContent = c.zh ? x.ch : c.term[x.k]; s.classList.add('on'); ctx.sfx('click'); at++;
          if (at >= need.length) { if (!slipped) ctx.right(c, 15); else ctx.sfx('good'); ctx.say(c.term); box.querySelectorAll('.g20-tilebtn').forEach(t => { t.disabled = true; }); ui.explain(ctx, box, true, c.term + ' = ' + c.def, () => { i++; round(); }, 1300); }
        }
        function tap(b) { if (!b || b.disabled || at >= need.length) return; if (b.dataset.ch === need[at].ch) fill(b); else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); miss(); } }
        const free = ch => Array.from(box.querySelectorAll('.g20-tilebtn')).filter(t => !t.disabled && t.dataset.ch === ch)[0];
        box.querySelectorAll('.g20-tilebtn').forEach(b => { b.onclick = () => tap(b); });
        box.querySelector('[data-hint]').onclick = () => { if (at < need.length) { miss(); fill(free(need[at].ch)); } };
        ctx.keys(e => { if (e.key.length !== 1 || e.metaKey || e.ctrlKey) return; const b = free(e.key.toLowerCase()); if (b) { tap(b); return true; } if (/[a-z]/i.test(e.key) && !c.zh) { miss(); return true; } });
      }
      round();
    }
  });

  /* ---- 7 · 🔍 Error Detective ---------------------------------------------------------------------------------------- */
  function words(text, zh) {
    if (!text) return [];
    try { if (zh && window.Intl && Intl.Segmenter) return Array.from(new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)).map(x => x.segment); } catch (e) {}
    return zh ? Array.from(text) : text.split(/(\s+)/);
  }
  function caseFiles(d, T, n) {
    const out = d.questions.map(q => { const p = q.statement.split(q.wrong); return { card: d.byId[q.id], before: p[0], wrong: q.wrong, after: p[1], fix: q.fix, lures: q.lures.slice(0, 2), why: q.why }; });
    mix(d.askable).forEach(c => {
      if (out.length >= n || out.some(o => o.card.id === c.id)) return;
      const others = G.lures(d, c, 3); if (others.length < 2) return;
      const z = G.cloze(c);
      if (z) out.push({ card: c, before: z.before, wrong: others[0].term, after: z.after, fix: c.term, lures: others.slice(1, 3).map(x => x.term), why: c.sent });
      else out.push({ card: c, before: c.term + T(' 的意思是 ', ' means '), wrong: others[0].def, after: T('。', '.'), fix: c.def, lures: others.slice(1, 3).map(x => x.def), why: c.term + ' = ' + c.def });
    });
    return mix(out).slice(0, n);
  }
  G.caseFiles = caseFiles;
  G.add({
    id: 'detective', kind: 'learn', icon: '🔍', color: '#0f8a6c', name: '错误侦探', nameEn: 'Error Detective', tag: '找出句子里的错，再把它改对', tagEn: 'Find the mistake in the sentence, then fix it',
    start(ctx) {
      const T = ctx.T, d = ctx.deck, files = caseFiles(d, T, 6);
      let i = 0;
      function round() {
        ctx.progress(i, files.length);
        if (i >= files.length) return ctx.finish();
        const f = files[i], zh = G.han(f.before + f.wrong + f.after);
        const segs = words(f.before, zh).map(t => ({ t })).concat([{ t: f.wrong, bad: true }], words(f.after, zh).map(t => ({ t })));
        let slipped = false;
        ctx.stage.innerHTML = '<div class="g20-case"><p class="g20-kicker">' + T('第 ' + (i + 1) + ' 号案件：这句话哪里错了？', 'Case ' + (i + 1) + ': which part is wrong?') + '</p><p class="g20-statement">' +
          segs.map((s, k) => /^[\s。，、！？.,!?；;：:]*$/.test(s.t) ? '<span>' + esc(s.t) + '</span>' : '<button type="button" class="g20-word" data-k="' + k + '">' + esc(s.t) + '</button>').join('') + '</p><div data-fix></div></div>';
        const box = ctx.stage.querySelector('.g20-case'), fixBox = box.querySelector('[data-fix]');
        const miss = () => { if (!slipped) { slipped = true; ctx.wrong(f.card); } else ctx.sfx('bad'); };
        function end() { if (!slipped) ctx.right(f.card, 15); else ctx.sfx('good'); ui.explain(ctx, box, true, f.why || T('破案了！', 'Case closed!'), () => { i++; round(); }, 2100); }
        box.querySelectorAll('.g20-word').forEach(b => {
          b.onclick = () => {
            if (!segs[+b.dataset.k].bad) { b.disabled = true; b.classList.add('fine'); miss(); return; }
            box.querySelectorAll('.g20-word').forEach(x => { x.disabled = true; }); b.classList.add('caught'); ctx.sfx('pop');
            fixBox.innerHTML = '<p class="g20-kicker">' + T('找到了！应该换成什么？', 'Found it! What should it say?') + '</p><div data-o></div>';
            ui.options(ctx, fixBox.querySelector('[data-o]'), mix([{ text: f.fix, ok: true }].concat(f.lures.map(t => ({ text: t })))), (o, btn) => {
              if (!o.ok) { miss(); return false; }
              b.textContent = f.fix; b.classList.add('fixed'); end(); return true;
            });
          };
        });
        ctx.keys(() => {});
      }
      round();
    }
  });

  /* ---- 8 · 🗺 Label It -------------------------------------------------------------------------------------------------- */
  function labelPlan(d) {
    const rounds = [];
    if (d.diagram) rounds.push({ kind: 'diagram', title: d.diagram.title, img: d.diagram.img, slots: d.diagram.labels.map(l => ({ card: d.byId[l.id], x: l.x, y: l.y })) });
    const pics = d.cards.filter(c => c.img), on = d.diagram ? d.diagram.labels.map(l => l.id) : [];
    const rest = mix(pics.filter(c => on.indexOf(c.id) < 0)).concat(mix(pics.filter(c => on.indexOf(c.id) >= 0)));
    for (let k = 0; k + 3 <= rest.length && rounds.length < 3; k += 4) rounds.push({ kind: 'pics', slots: rest.slice(k, k + 4).map(c => ({ card: c })) });
    if (!rounds.length) { const a = mix(d.askable); for (let k = 0; k + 3 <= a.length && rounds.length < 2; k += 4) rounds.push({ kind: 'defs', slots: a.slice(k, k + 4).map(c => ({ card: c })) }); }
    return rounds;
  }
  G.labelPlan = labelPlan;
  G.add({
    id: 'label', kind: 'learn', icon: '🗺', color: '#2b9a4b', name: '图解标注', nameEn: 'Label It', tag: '把词语标签贴到图上对的位置', tagEn: 'Put each label where it belongs on the picture',
    need(d, T) { return labelPlan(d).length ? '' : T('需要图片，或至少 3 张有释义的词卡', 'Needs pictures, or 3 cards with a meaning'); },
    start(ctx) {
      const T = ctx.T, d = ctx.deck, rounds = labelPlan(d), total = rounds.reduce((s, r) => s + r.slots.length, 0);
      let ri = 0, done = 0;
      function round() {
        ctx.progress(done, total);
        if (ri >= rounds.length) return ctx.finish();
        const r = rounds[ri], slips = {}; let left = r.slots.length;
        const extra = r.kind === 'diagram' ? mix(d.cards.filter(c => !r.slots.some(s => s.card.id === c.id))).slice(0, 1) : [];
        const tiles = mix(r.slots.map(s => s.card).concat(extra));
        ctx.stage.innerHTML = '<div class="g20-label"><p class="g20-kicker">' + esc(r.kind === 'diagram' ? r.title : r.kind === 'pics' ? T('每张图叫什么？', 'What is each picture called?') : T('每个意思配哪个词？', 'Which word goes with each meaning?')) + '</p>' +
          (r.kind === 'diagram' ? '<div class="g20-diagram"><img alt="" src="' + esc(r.img) + '">' + r.slots.map((s, k) => '<button type="button" class="g20-pin" data-slot="' + esc(s.card.id) + '" style="left:' + s.x * 100 + '%;top:' + s.y * 100 + '%" aria-label="' + T('位置 ', 'Spot ') + (k + 1) + '">' + (k + 1) + '</button>').join('') + '</div>'
            : '<div class="g20-targets">' + r.slots.map(s => '<button type="button" class="g20-target" data-slot="' + esc(s.card.id) + '">' + (r.kind === 'pics' ? '<img alt="" src="' + esc(s.card.img) + '">' : '<span>' + esc(s.card.def) + '</span>') + '<em></em></button>').join('') + '</div>') +
          '<div class="g20-tiles">' + tiles.map(c => '<button type="button" class="g20-tilebtn word" data-tile="' + esc(c.id) + '">' + esc(c.term) + '</button>').join('') + '</div><p class="g20-tip">' + T('拖到位置上，或先点标签再点位置', 'Drag a label onto its spot, or tap the label and then the spot') + '</p></div>';
        const box = ctx.stage.querySelector('.g20-label');
        ui.place(ctx, box, (tile, slot) => {
          if (slot.classList.contains('done')) return false;
          const c = d.byId[slot.dataset.slot];
          if (tile.dataset.tile !== slot.dataset.slot) { if (!slips[c.id]) { slips[c.id] = 1; ctx.wrong(c); } else ctx.sfx('bad'); return false; }
          tile.classList.add('placed'); tile.disabled = true; slot.classList.add('done');
          if (r.kind === 'diagram') slot.textContent = c.term; else slot.querySelector('em').textContent = c.term;
          if (slips[c.id]) ctx.sfx('good'); else ctx.right(c);
          ctx.say(c.term); done++; left--; ctx.progress(done, total);
          if (!left) ui.explain(ctx, box, true, T('全部贴对了！', 'Every label is in place!'), () => { ri++; round(); }, 1300);
          return true;
        });
        ctx.keys(() => {});
      }
      round();
    }
  });

  /* ---- 9 · 🎧 Listen Up ------------------------------------------------------------------------------------------------- */
  G.add({
    id: 'echo', kind: 'learn', icon: '🎧', color: '#c0409a', name: '听音寻词', nameEn: 'Listen Up', tag: '听一听，找到你听到的词', tagEn: 'Listen, then find the word you heard',
    need(d, T) { return d.cards.length >= 3 ? '' : T('至少需要 3 张词卡', 'Needs at least 3 cards'); },
    start(ctx) {
      const T = ctx.T, d = ctx.deck, voice = G.canSpeak(), cards = G.rounds(d.cards, Math.min(8, Math.max(6, d.cards.length)));
      let i = 0;
      function round() {
        ctx.progress(i, cards.length);
        if (i >= cards.length) return ctx.finish();
        const c = cards[i], others = G.lures(d, c, 3, d.cards), opts = mix([c].concat(others)), pics = i % 2 === 1 && opts.every(x => x.img);
        ctx.stage.innerHTML = '<div class="g20-echo"><div class="g20-cloud"><p class="g20-kicker">' + (voice ? T('听到的是哪一个？', 'Which one did you hear?') : T('这台设备不能朗读，看提示找词', 'This device cannot read aloud: use the clue')) + '</p>' +
          (voice ? '<div class="g20-row"><button type="button" class="g20-btn big" data-say>🔊 ' + T('再听一遍', 'Hear it again') + '</button><button type="button" class="g20-btn quiet" data-slow>🐢 ' + T('慢一点', 'Slower') + '</button></div>' : '<p class="g20-ask">' + esc(c.py || c.def || c.term.slice(0, 1) + '…') + '</p>') + '</div><div data-o></div></div>';
        const box = ctx.stage.querySelector('.g20-echo'), say = r => ctx.say(c.say || c.term, r);
        if (voice) { box.querySelector('[data-say]').onclick = () => say(.9); box.querySelector('[data-slow]').onclick = () => say(.55); ctx.after(350, () => say(.9)); }
        const o = ui.options(ctx, box.querySelector('[data-o]'), opts.map(x => pics ? { text: '', img: x.img, ok: x.id === c.id } : { text: x.term, ok: x.id === c.id }), opt => {
          if (opt.ok) { ctx.right(c); ui.explain(ctx, box, true, c.term + (c.py ? ' · ' + c.py : '') + (c.def ? ' = ' + c.def : ''), () => { i++; round(); }, 1300); return true; }
          ctx.wrong(c); o.lock(); o.reveal(); ui.explain(ctx, box, false, T('刚才念的是：', 'That was: ') + c.term + (c.py ? ' · ' + c.py : ''), () => { i++; round(); });
          return false;
        }, pics ? 'pics' : '');
        ctx.keys(e => { const j = '1234'.indexOf(e.key), b = box.querySelectorAll('.g20-opt')[j]; if (j >= 0 && b) { b.click(); return true; } if (voice && (e.key === ' ' || e.key === 'r')) { say(.9); return true; } });
      }
      round();
    }
  });

  /* ---- 10 · 🏔 Summit ---------------------------------------------------------------------------------------------------- */
  G.add({
    id: 'summit', kind: 'learn', icon: '🏔', color: '#5a6b86', name: '登顶挑战', nameEn: 'Summit', tag: '混合题型一路向上，答错会滑下一格', tagEn: 'Mixed questions all the way up; a miss slides you back a ledge',
    start(ctx) {
      const T = ctx.T, top = 8, cap = 14, queue = mixed(ctx, top, true);
      const pts = Array.from({ length: top + 1 }, (_, i) => [56 + i * 60 + (i % 2) * 14, 168 - i * 17]);
      ctx.stage.innerHTML = twoPane('<svg viewBox="0 0 600 190" class="g20-map" role="img" aria-label="' + T('通往山顶的路', 'The way to the summit') + '"><path d="M0 190 L150 120 L250 150 L420 40 L470 20 L540 20 L600 70 V190Z" fill="#7d8ea8"/><path d="M420 40 L470 20 L540 20 L566 42 L530 36 L500 50 L470 34 L440 52Z" fill="#fff"/><path d="M0 190 L150 120 L250 150 L330 104 L330 190Z" fill="#6b7c96"/>' +
        '<polyline points="' + pts.map(p => p.join(',')).join(' ') + '" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="3 9" stroke-linecap="round"/>' + pts.map((p, i) => i === top ? '<text x="' + p[0] + '" y="' + (p[1] - 2) + '" font-size="30" text-anchor="middle">🚩</text>' : '<circle class="g20-stop" data-stop="' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="8"/>').join('') +
        '<text class="g20-climber" data-climber font-size="30" text-anchor="middle">🧗</text></svg>');
      const panel = ctx.stage.querySelector('[data-panel]'), me = ctx.stage.querySelector('[data-climber]');
      let at = 0, asked = 0, t0 = 0;
      function move() { const p = pts[at]; me.style.transform = 'translate(' + p[0] + 'px,' + (p[1] - 10) + 'px)'; ctx.stage.querySelectorAll('[data-stop]').forEach(s => s.classList.toggle('on', +s.dataset.stop < at)); }
      function next() {
        ctx.progress(at, top); move();
        if (at >= top || asked >= cap || !queue.length) return ctx.after(800, () => ctx.finish({ cleared: at >= top || asked < cap }));
        const q = queue.shift(); asked++; t0 = Date.now(); q.pts = () => Date.now() - t0 < 6000 ? 15 : 10;   // quick answers are worth more
        ask(ctx, panel, q, ok => {
          if (ok) { at++; ctx.sfx('move'); } else { at = Math.max(0, at - 1); queue.splice(Math.min(2, queue.length), 0, again(ctx, q.card)); }
          while (queue.length < top - at) queue.push(again(ctx, pick(ctx.deck.askable)));
          next();
        });
      }
      next();
    }
  });
})();
