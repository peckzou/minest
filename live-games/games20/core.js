/* Minest Games 20 · core
   Twenty games on one small engine: ten learning games a student plays alone (they are also Live levels the teacher
   can light up) and ten teaching games the teacher runs on the classroom screen with teams.
   - deck(board)      any Minest board / word list → a deck; a knowledge pack (pack-water.js) adds pictures, steps,
                      causes, categories and "spot the mistake" statements to the cards it knows by name.
   - add(game)        a game registers itself (learn.js, teach.js); open(id, deck) plays it; hub(board) is the lobby.
   - Live             learning games are pushed into MinestLive.levels and started through MinestLiveTeach, so stars,
                      coins and unlocks stay Live's own (minest:arcade-done / minest:arcade-closed). */
(function () {
  'use strict';
  if (window.MinestGames20) return;
  const G = { version: '1.0', games: [], packs: [] };
  const BEST = 'minest.games20.best', MUTE = 'minest.games20.mute';

  /* ---- small things ---------------------------------------------------------------------------------------------- */
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const han = s => /[\u3400-\u9fff]/.test(String(s || ''));
  const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function mix(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function plain(s) { return String(s || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/<[^>]*>/g, ' ').replace(/[#*_`>|]+/g, '').replace(/[ \t]+/g, ' ').trim(); }
  function short(s, n) { s = plain(s).split(/\n/)[0].trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }
  const svgUrl = (inner, box) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (box || '0 0 240 180') + '">' + inner + '</svg>');
  Object.assign(G, { esc, han, norm, mix, pick, clamp, plain, svgUrl });

  /* ---- knowledge packs: what a word list alone cannot say -------------------------------------------------------- */
  G.registerPack = function (p) { if (p && p.id && !G.packs.some(x => x.id === p.id)) G.packs.push(p); };

  /* ---- a deck ------------------------------------------------------------------------------------------------------ */
  G.deck = function (board) {
    const cards = [], seen = new Set();
    function add(c) {
      if (!c) return;
      const term = String(c.title || '').trim(), k = norm(term);
      if (!term || seen.has(k)) return; seen.add(k);
      let def = short(c.en || c.meaning || c.desc || c.description || '', 90);
      if (norm(def) === k) def = '';
      const cover = c.cover && c.cover.type === 'image' && typeof c.cover.value === 'string' ? c.cover.value : '';
      cards.push({ id: String(c.id ?? 'c' + cards.length), term, def, py: String(c.pinyin || '').trim(), sent: String(c.sent || c.sentence || '').trim(), sentEn: String(c.sentEn || '').trim(),
        img: cover || (typeof c.image === 'string' ? c.image : ''), cat: String(c.category || '').trim(), hint: String(c.hint || '').trim(), related: [], zh: han(term) });
      (c.stack || []).forEach(add);
    }
    ((board && board.columns) || []).forEach(col => (col.cards || []).forEach(add));
    const d = { id: String((board && board.id) || 'deck'), title: (board && board.title) || 'Minest', cards, orders: [], relations: [], questions: [], diagram: null, pack: null };
    d.zh = cards.filter(c => c.zh).length * 2 >= cards.length;
    enrich(d);
    cards.forEach(c => { if (c.sent && c.sent.indexOf(c.term) < 0) c.sent = ''; });
    d.byId = {}; cards.forEach(c => { d.byId[c.id] = c; });
    d.askable = cards.filter(c => c.def);
    d.cats = {}; cards.forEach(c => { if (c.cat) (d.cats[c.cat] = d.cats[c.cat] || []).push(c); });
    return d;
  };
  function enrich(d) {
    let best = null, bestN = 0;
    G.packs.forEach(p => {
      const map = {}; p.words.forEach(w => { map[norm(w.zh)] = w; map[norm(w.en)] = w; });
      const n = d.cards.filter(c => map[norm(c.term)]).length;
      if (n > bestN) { best = { p, map }; bestN = n; }
    });
    if (!best || bestN < 3) return;
    const p = best.p, of = {};   // pack word (by zh) → card
    d.pack = p.id;
    d.cards.forEach(c => {
      const w = best.map[norm(c.term)]; if (!w) return;
      const zh = c.zh; of[w.zh] = c; c.key = w.zh;
      if (!c.def) c.def = zh ? w.en : w.zh;
      if (!c.py && zh) c.py = w.py || '';
      if (!c.img && w.art) c.img = svgUrl(w.art);
      if (!c.cat) c.cat = (zh ? w.cat : w.catEn) || '';
      if (!c.sent) { c.sent = zh ? w.sent || '' : w.sentEn || ''; if (zh && !c.sentEn) c.sentEn = w.sentEn || ''; }
      if (!c.hint) c.hint = (zh ? w.hint : w.hintEn) || '';
      c.say = zh ? w.zh : w.en; c._rel = w.related || [];
    });
    d.cards.forEach(c => { c.related = (c._rel || []).map(k => of[k] && of[k].term).filter(Boolean); delete c._rel; });
    const zhUI = d.zh, tx = (o, k) => (zhUI ? o[k] : o[k + 'En']) || o[k] || '';
    (p.orders || []).forEach(o => { const ids = o.words.map(k => of[k] && of[k].id).filter(Boolean); if (ids.length >= 3) d.orders.push({ title: tx(o, 'title'), ids }); });
    (p.relations || []).forEach(r => { if (of[r.from] && of[r.to]) d.relations.push({ from: of[r.from].id, to: of[r.to].id, type: r.type, why: tx(r, 'why') }); });
    (p.questions || []).forEach(q => {
      const c = of[q.word]; if (!c) return; const s = zhUI ? q : q.en; if (!s || !s.statement) return;
      if (s.statement.split(s.wrong).length !== 2) return;
      d.questions.push({ id: c.id, statement: s.statement, wrong: s.wrong, fix: s.fix, why: s.why || '', lures: s.lures || [] });
    });
    if (p.diagram) { const labels = p.diagram.labels.map(l => of[l.word] && { id: of[l.word].id, x: l.x, y: l.y }).filter(Boolean); if (labels.length >= 3) d.diagram = { img: svgUrl(p.diagram.art, p.diagram.box), labels, title: tx(p.diagram, 'title') }; }
  }

  /* ---- questions --------------------------------------------------------------------------------------------------- */
  /* other cards to stand beside the right one: the same category first, so a wrong option is never a give-away */
  G.lures = function (d, card, n, pool) {
    const rest = mix((pool || d.askable).filter(c => c.id !== card.id && norm(c.term) !== norm(card.term) && norm(c.def) !== norm(card.def)));
    const same = rest.filter(c => card.cat && c.cat === card.cat), other = rest.filter(c => !(card.cat && c.cat === card.cat));
    return same.concat(other).slice(0, n);
  };
  /* dir 'term': the meaning is shown, pick the word · dir 'def': the word is shown, pick the meaning */
  G.mcq = function (d, card, dir, n) {
    const others = G.lures(d, card, (n || 4) - 1), f = dir === 'def' ? 'def' : 'term';
    return { card, dir: f, prompt: f === 'term' ? card.def : card.term, sub: f === 'def' ? card.py : '', answer: card[f], options: mix([card].concat(others)).map(c => ({ text: c[f], sub: f === 'term' ? c.py : '', ok: c.id === card.id, card: c })) };
  };
  /* the sentence with its word taken out */
  G.cloze = function (card) { if (!card.sent || card.sent.split(card.term).length !== 2) return null; const p = card.sent.split(card.term); return { before: p[0], after: p[1], en: card.sentEn || '' }; };
  /* a round list of n cards from the pool: every card once before any card twice */
  G.rounds = function (pool, n) { let out = []; while (pool.length && out.length < n) out = out.concat(mix(pool)); return out.slice(0, n); };
  G.stars = function (c, w) { const a = c + w ? c / (c + w) : 0; return a >= 0.9 ? 3 : a >= 0.75 ? 2 : a >= 0.6 ? 1 : 0; };

  /* ---- sound and voice --------------------------------------------------------------------------------------------- */
  let actx = null;
  const muted = () => { try { return localStorage.getItem(MUTE) === '1'; } catch (e) { return false; } };
  const TONES = { good: [[660, 0], [880, .09]], bad: [[196, 0], [147, .12]], pop: [[520, 0]], tick: [[880, 0]], click: [[440, 0]], win: [[523, 0], [659, .1], [784, .2], [1046, .32]], lose: [[330, 0], [262, .16], [196, .32]], move: [[392, 0], [494, .07]] };
  G.sfx = function (kind) {
    if (muted()) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      actx = actx || new AC(); if (actx.state === 'suspended') actx.resume();
      (TONES[kind] || TONES.click).forEach(n => {
        const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + n[1];
        o.type = kind === 'bad' || kind === 'lose' ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(n[0], t);
        g.gain.setValueAtTime(kind === 'bad' || kind === 'lose' ? .05 : kind === 'tick' ? .04 : .11, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + .24);
      });
    } catch (e) {}
  };
  G.canSpeak = () => !!(window.speechSynthesis && window.SpeechSynthesisUtterance && !window.__mnNoVoice);
  G.say = function (text, rate) {
    try {
      if (!G.canSpeak() || !text || muted()) return false;
      const u = new SpeechSynthesisUtterance(String(text)); u.lang = han(text) ? 'zh-CN' : 'en-US'; u.rate = rate || .9;
      speechSynthesis.cancel(); speechSynthesis.speak(u); return true;
    } catch (e) { return false; }
  };

  /* ---- best results ------------------------------------------------------------------------------------------------ */
  function bestAll() { try { return JSON.parse(localStorage.getItem(BEST) || '{}') || {}; } catch (e) { return {}; } }
  G.best = (d, id) => bestAll()[d.id + '|' + id] || null;
  function saveBest(d, id, stars, score) {
    try { const all = bestAll(), k = d.id + '|' + id, b = all[k] || { stars: 0, score: 0 }; all[k] = { stars: Math.max(b.stars, stars), score: Math.max(b.score, score) }; localStorage.setItem(BEST, JSON.stringify(all)); } catch (e) {}
  }

  /* ---- games ------------------------------------------------------------------------------------------------------- */
  G.add = function (g) { if (!G.games.some(x => x.id === g.id)) { G.games.push(g); registerLive(); } };
  G.game = id => G.games.filter(g => g.id === id)[0] || null;
  /* why a game cannot be played with this deck ('' when it can) */
  G.why = function (g, d) {
    const zh = d.zh;
    if (d.cards.length < 3) return zh ? '至少需要 3 张词卡' : 'Needs at least 3 cards';
    if (g.need) return g.need(d, (a, b) => zh ? a : b) || '';
    return d.askable.length >= 3 ? '' : zh ? '至少 3 张词卡的背面要有释义' : 'At least 3 cards need a meaning on the back';
  };

  /* ---- one run ------------------------------------------------------------------------------------------------------ */
  let run = null;
  function root() { return document.getElementById('mn-g20'); }
  function mount() {
    let r = root();
    if (!r) { r = document.createElement('div'); r.id = 'mn-g20'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); document.body.appendChild(r); }
    return r;
  }
  function clearRun() {
    if (!run) return;
    run.dead = true;
    run.timers.forEach(clearTimeout); run.ticks.forEach(clearInterval); run.frames.forEach(cancelAnimationFrame);
    run.offs.forEach(f => { try { f(); } catch (e) {} });
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    document.querySelectorAll('.g20-ghost').forEach(e => e.remove());
    run = null;
  }
  G.active = () => !!run;
  G.close = function () { clearRun(); hubState = null; const r = root(); if (r) r.remove(); };

  G.open = function (id, deck, opts) {
    const g = G.game(id); opts = opts || {};
    if (!g || !deck || G.why(g, deck)) return false;
    clearRun();
    const r = mount(), zh = deck.zh, T = (a, b) => zh ? a : b;
    r.className = 'g20 g20-' + g.kind + ' g20-game-' + g.id; r.setAttribute('aria-label', T(g.name, g.nameEn));
    r.style.setProperty('--g20-hue', g.color || '#1f6feb');
    r.innerHTML = '<div class="g20-sky" aria-hidden="true"><i></i><i></i><i></i></div><header class="g20-hud"><button type="button" class="g20-exit" data-g20-exit>' + T('← 退出', '← Leave') + '</button>' +
      '<b class="g20-title"><span aria-hidden="true">' + g.icon + '</span> ' + esc(T(g.name, g.nameEn)) + '</b><span class="g20-gauge" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></span>' +
      '<span class="g20-count" data-g20-count></span><span class="g20-hearts" data-g20-hearts></span><span class="g20-score" data-g20-score>' + (g.kind === 'learn' ? '⭐ 0' : '') + '</span>' +
      '<button type="button" class="g20-mute" data-g20-mute aria-pressed="' + muted() + '" title="' + T('声音', 'Sound') + '">' + (muted() ? '🔇' : '🔊') + '</button></header>' +
      '<main class="g20-stage" data-g20-stage></main><p class="g20-live" role="status" aria-live="polite"></p>';
    const me = run = { g, deck, opts, c: 0, w: 0, combo: 0, bestCombo: 0, score: 0, missed: {}, timers: new Set(), ticks: new Set(), frames: new Set(), offs: [], dead: false, done: false, keys: [] };
    const $ = s => r.querySelector(s);
    const ctx = {
      game: g, deck, opts, T, root: r, stage: $('[data-g20-stage]'), esc, alive: () => !me.dead,
      after(ms, fn) { const t = setTimeout(() => { me.timers.delete(t); if (!me.dead) fn(); }, ms); me.timers.add(t); return t; },
      every(ms, fn) { const t = setInterval(() => { if (!me.dead) fn(); }, ms); me.ticks.add(t); return () => { clearInterval(t); me.ticks.delete(t); }; },
      frame(fn) { let last = 0, id = 0, on = true; const step = t => { if (me.dead || !on) return; const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t; fn(dt); id = requestAnimationFrame(step); me.frames.add(id); }; id = requestAnimationFrame(step); me.frames.add(id); return () => { on = false; cancelAnimationFrame(id); }; },
      on(el, ev, fn, o) { el.addEventListener(ev, fn, o); me.offs.push(() => el.removeEventListener(ev, fn, o)); },
      keys(fn) { me.keys = [fn]; },
      progress(i, n) { const p = n ? clamp(Math.round(i / n * 100), 0, 100) : 0; $('.g20-gauge i').style.width = p + '%'; $('.g20-gauge').setAttribute('aria-valuenow', p); $('[data-g20-count]').textContent = n ? Math.min(i + 1, n) + ' / ' + n : ''; },
      hearts(n, max) { $('[data-g20-hearts]').innerHTML = n == null ? '' : '<span aria-label="' + n + ' ' + T('条命', 'lives') + '">' + '❤️'.repeat(Math.max(0, n)) + '<span class="off">' + '🤍'.repeat(Math.max(0, (max || n) - n)) + '</span></span>'; },
      note(t) { $('.g20-live').textContent = t || ''; },
      sfx: G.sfx, say: G.say,
      right(card, pts) {
        me.c++; me.combo++; me.bestCombo = Math.max(me.bestCombo, me.combo);
        me.score += (pts || 10) + Math.min(10, (me.combo - 1) * 2);
        $('[data-g20-score]').textContent = '⭐ ' + me.score; G.sfx('good'); judge(card, true);
      },
      wrong(card) { me.w++; me.combo = 0; if (card) me.missed[card.id] = card; G.sfx('bad'); judge(card, false); },
      stats: () => ({ c: me.c, w: me.w, combo: me.combo, score: me.score }),
      finish(o) { finish(me, ctx, o || {}); },
      exit() { leave(me); }
    };
    me.ctx = ctx;
    function judge(card, ok) {
      if (!opts.live || !card) return;
      try { window.dispatchEvent(new CustomEvent('minest:study-activity', { detail: { source: 'arcade', mode: opts.key, type: 'judge', cardId: card.id, result: ok ? 'mastered' : 'again' } })); } catch (e) {}
    }
    $('[data-g20-exit]').onclick = () => leave(me);
    $('[data-g20-mute]').onclick = e => { const m = !muted(); try { localStorage.setItem(MUTE, m ? '1' : '0'); } catch (x) {} e.currentTarget.textContent = m ? '🔇' : '🔊'; e.currentTarget.setAttribute('aria-pressed', m); if (m) try { speechSynthesis.cancel(); } catch (x) {} };
    try { g.start(ctx); } catch (e) { console.error('[games20]', g.id, e); clearRun(); r.remove(); return false; }
    return true;
  };
  window.addEventListener('keydown', e => {
    if (!run || !root()) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); leave(run); return; }
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const f = run.keys[0]; if (f && f(e) === true) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  function leave(me) {
    if (!me || run !== me) return;
    const live = me.opts.live, reported = me.done, back = me.opts.onExit;
    clearRun();
    if (live) { const r = root(); if (r) r.remove(); if (!reported) window.dispatchEvent(new CustomEvent('minest:arcade-closed')); return; }
    if (back) back(); else G.close();
  }
  function finish(me, ctx, o) {
    if (me.done || me.dead) return; me.done = true;
    const T = ctx.T, total = me.c + me.w, cleared = o.cleared !== false, stars = cleared ? G.stars(me.c, me.w) : 0, passed = cleared && stars > 0;
    const acc = total ? Math.round(me.c / total * 100) : 0, missed = Object.keys(me.missed).map(k => me.missed[k]);
    me.timers.forEach(clearTimeout); me.ticks.forEach(clearInterval); me.frames.forEach(cancelAnimationFrame); me.keys = [];
    G.sfx(passed ? 'win' : 'lose');
    if (passed) saveBest(me.deck, me.g.id, stars, me.score);
    const head = passed ? T(['过关！', '漂亮！', '太棒了！'][stars - 1], ['Cleared!', 'Nicely done!', 'Brilliant!'][stars - 1]) : T('再试一次', 'Try once more');
    ctx.stage.innerHTML = '<section class="g20-result' + (passed ? ' win' : '') + '"><div class="g20-stars" aria-label="' + stars + ' / 3">' + [1, 2, 3].map(i => '<span class="' + (i <= stars ? 'on' : '') + '" style="--i:' + i + '">★</span>').join('') + '</div>' +
      '<h2>' + head + '</h2><p class="g20-sum">' + T('答对 ' + me.c + ' · 答错 ' + me.w + ' · 正确率 ' + acc + '%', me.c + ' right · ' + me.w + ' wrong · ' + acc + '% correct') + (me.bestCombo > 2 ? T(' · 最长连对 ' + me.bestCombo, ' · best streak ' + me.bestCombo) : '') + '</p>' +
      (!passed ? '<p class="g20-sum">' + T('正确率到 60% 就能过关。', 'Reach 60% correct to clear the level.') + '</p>' : '') +
      (missed.length ? '<div class="g20-review"><h3>' + T('再看一眼这几张', 'Look at these again') + '</h3><ul>' + missed.slice(0, 6).map(c => '<li><b>' + esc(c.term) + '</b>' + (c.py ? '<small>' + esc(c.py) + '</small>' : '') + '<span>' + esc(c.def) + '</span></li>').join('') + '</ul></div>' : '') +
      (me.opts.live ? '' : '<div class="g20-row"><button type="button" class="g20-btn" data-again>' + T('再玩一次', 'Play again') + '</button><button type="button" class="g20-btn quiet" data-back>' + T('回到游戏大厅', 'Back to the games') + '</button></div>') + '</section>';
    ctx.note(head);
    if (me.opts.live) {
      window.dispatchEvent(new CustomEvent('minest:arcade-done', { detail: { mode: me.opts.key, cleared: cleared, score: me.score * 10, combo: me.bestCombo, c: me.c, w: me.w } }));
      setTimeout(() => { if (run === me) { clearRun(); const r = root(); if (r) r.remove(); } }, 1300);   // Live's own result comes next
      return;
    }
    const again = ctx.stage.querySelector('[data-again]'); again.onclick = () => G.open(me.g.id, me.deck, me.opts); again.focus();
    ctx.stage.querySelector('[data-back]').onclick = () => leave(me);
    if (me.opts.onDone) me.opts.onDone({ id: me.g.id, stars, c: me.c, w: me.w, score: me.score });
  }

  /* ---- parts every game shares ------------------------------------------------------------------------------------- */
  const ui = G.ui = {};
  /* the question lives in a cloud */
  ui.cloud = function (o) {
    return '<div class="g20-cloud' + (o.small ? ' small' : '') + '">' + (o.kicker ? '<p class="g20-kicker">' + esc(o.kicker) + '</p>' : '') + (o.img ? '<img class="g20-pic" alt="" src="' + esc(o.img) + '">' : '') +
      '<p class="g20-ask' + (String(o.text || '').length > 26 ? ' long' : '') + '">' + (o.html || esc(o.text)) + '</p>' + (o.sub ? '<p class="g20-sub">' + esc(o.sub) + '</p>' : '') + '</div>';
  };
  /* answer buttons: tap, or keys 1–4. onPick(option, button) → true when right */
  ui.options = function (ctx, box, options, onPick, cls) {
    box.innerHTML = '<div class="g20-options ' + (cls || '') + '">' + options.map((o, i) => '<button type="button" class="g20-opt" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd>' + (o.img ? '<img alt="" src="' + esc(o.img) + '">' : '') + '<span>' + esc(o.text) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span></button>').join('') + '</div>';
    let locked = false;
    const btns = Array.from(box.querySelectorAll('.g20-opt'));
    function choose(i) {
      if (locked || !btns[i] || btns[i].disabled) return;
      const ok = onPick(options[i], btns[i]);
      if (ok) { locked = true; btns[i].classList.add('ok'); btns.forEach(b => { b.disabled = true; }); }
      else { btns[i].classList.add('no'); btns[i].disabled = true; }
    }
    btns.forEach((b, i) => { b.onclick = () => choose(i); });
    ctx.keys(e => { const i = '1234'.indexOf(e.key); if (i >= 0 && i < btns.length) { choose(i); return true; } });
    return { lock() { locked = true; btns.forEach(b => { b.disabled = true; }); }, reveal() { btns.forEach((b, i) => { if (options[i].ok) b.classList.add('ok'); }); } };
  };
  /* tiles go to slots: drag one, or tap a tile then a slot. place(tile, slot) → true when it may stay */
  ui.place = function (ctx, box, place, auto) {
    let sel = null, drag = null;
    const setSel = t => { if (sel) sel.classList.remove('sel'); sel = t; if (t) t.classList.add('sel'); };
    const slotAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('[data-slot]') : null; };
    function drop(tile, slot) { setSel(null); if (!slot || !box.contains(slot)) return; if (!place(tile, slot)) { tile.classList.remove('shake'); void tile.offsetWidth; tile.classList.add('shake'); } }
    ctx.on(box, 'pointerdown', e => {
      const t = e.target.closest('[data-tile]'); if (!t || t.disabled || t.classList.contains('placed')) return;
      drag = { t, x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId };
    });
    ctx.on(window, 'pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
        const b = drag.t.getBoundingClientRect(), g = drag.t.cloneNode(true);
        g.className += ' g20-ghost'; g.removeAttribute('data-tile'); g.style.width = b.width + 'px'; g.style.height = b.height + 'px';
        drag.dx = drag.x - b.left; drag.dy = drag.y - b.top; document.body.appendChild(g); drag.ghost = g; drag.t.classList.add('lift'); setSel(null);
      }
      drag.ghost.style.transform = 'translate(' + (e.clientX - drag.dx) + 'px,' + (e.clientY - drag.dy) + 'px) rotate(-3deg) scale(1.06)';
      const s = slotAt(e.clientX, e.clientY); box.querySelectorAll('[data-slot].hover').forEach(x => { if (x !== s) x.classList.remove('hover'); }); if (s) s.classList.add('hover');
    });
    const up = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null; box.querySelectorAll('[data-slot].hover').forEach(x => x.classList.remove('hover'));
      if (!d.ghost) return;   // a tap: the click below handles it
      d.ghost.remove(); d.t.classList.remove('lift'); d.t.dataset.dragged = '1'; setTimeout(() => { delete d.t.dataset.dragged; }, 0);
      if (e.type === 'pointerup') drop(d.t, slotAt(e.clientX, e.clientY));
    };
    ctx.on(window, 'pointerup', up); ctx.on(window, 'pointercancel', up);
    ctx.on(box, 'click', e => {
      const t = e.target.closest('[data-tile]'), s = e.target.closest('[data-slot]');
      if (t && !t.disabled && !t.classList.contains('placed')) { if (t.dataset.dragged) return; setSel(sel === t ? null : t); G.sfx('click'); return; }
      if (s && (sel || auto)) { const t0 = sel || auto(); if (t0) drop(t0, s); }
    });
    return { clear: () => setSel(null) };
  };
  /* a short pause that shows what was right, then the next thing */
  ui.explain = function (ctx, box, ok, text, next, ms) {
    const el = document.createElement('p'); el.className = 'g20-explain ' + (ok ? 'ok' : 'no'); el.textContent = text; box.appendChild(el); ctx.note(text);
    ctx.after(ms || (ok ? 1100 : 2200), next);
  };
  ui.burst = function (ctx, el) { if (!el) return; el.classList.remove('g20-burst'); void el.offsetWidth; el.classList.add('g20-burst'); };

  /* ---- teams, for the teaching games ------------------------------------------------------------------------------- */
  const TEAM = [['🐬', '海豚队', 'Dolphins', '#1f6feb'], ['🦊', '狐狸队', 'Foxes', '#f2762e'], ['🐸', '青蛙队', 'Frogs', '#22a559'], ['🦉', '猫头鹰队', 'Owls', '#8a4fd8']];
  /* ask how many teams, then go(teams). teams[i] = {icon, name, color, score} */
  ui.teams = function (ctx, o, go) {
    const T = ctx.T, min = o.min || 2, max = o.max || 4;
    if (min === max) return go(make(min));
    function make(n) { return TEAM.slice(0, n).map(t => ({ icon: t[0], name: T(t[1], t[2]), color: t[3], score: 0 })); }
    ctx.stage.innerHTML = '<section class="g20-setup"><h2>' + esc(o.title) + '</h2><p>' + esc(o.how) + '</p><p class="g20-kicker">' + T('分成几队？', 'How many teams?') + '</p><div class="g20-row">' +
      Array.from({ length: max - min + 1 }, (_, i) => '<button type="button" class="g20-btn big" data-n="' + (min + i) + '">' + (min + i) + ' ' + T('队', 'teams') + '<small>' + TEAM.slice(0, min + i).map(t => t[0]).join(' ') + '</small></button>').join('') + '</div></section>';
    ctx.stage.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => { G.sfx('click'); go(make(+b.dataset.n)); }; });
    ctx.keys(e => { const n = +e.key; if (n >= min && n <= max) { go(make(n)); return true; } });
    ctx.stage.querySelector('[data-n]').focus();
  };
  ui.scoreboard = function (teams, turn) {
    return '<div class="g20-teams">' + teams.map((t, i) => '<div class="g20-team' + (i === turn ? ' turn' : '') + '" style="--team:' + t.color + '" data-team="' + i + '"><span aria-hidden="true">' + t.icon + '</span><b>' + esc(t.name) + '</b><output>' + t.score + '</output></div>').join('') + '</div>';
  };
  /* the podium that ends a teaching game */
  ui.podium = function (ctx, teams, line) {
    const T = ctx.T, top = Math.max.apply(null, teams.map(t => t.score)), win = teams.filter(t => t.score === top), order = teams.slice().sort((a, b) => b.score - a.score);
    run.done = true; run.keys = []; G.sfx('win');
    ctx.stage.innerHTML = '<section class="g20-result win"><div class="g20-trophy" aria-hidden="true">🏆</div><h2>' + (win.length > 1 ? T('平局！', 'A tie!') : esc(win[0].icon + ' ' + win[0].name) + T(' 获胜！', ' win!')) + '</h2>' + (line ? '<p class="g20-sum">' + esc(line) + '</p>' : '') +
      '<ol class="g20-podium">' + order.map(t => '<li style="--team:' + t.color + '"><span>' + t.icon + ' ' + esc(t.name) + '</span><b>' + t.score + '</b></li>').join('') + '</ol>' +
      '<div class="g20-row"><button type="button" class="g20-btn" data-again>' + T('再来一局', 'Play again') + '</button><button type="button" class="g20-btn quiet" data-back>' + T('回到游戏大厅', 'Back to the games') + '</button></div></section>';
    const me = run; ctx.stage.querySelector('[data-again]').onclick = () => G.open(me.g.id, me.deck, me.opts); ctx.stage.querySelector('[data-back]').onclick = () => leave(me);
    ctx.stage.querySelector('[data-again]').focus();
  };
  /* the end of a whole-class game that keeps no score */
  ui.done = function (ctx, title, line) {
    const T = ctx.T, me = run; me.done = true; me.keys = []; G.sfx('win');
    ctx.stage.innerHTML = '<section class="g20-result win"><div class="g20-trophy" aria-hidden="true">🎉</div><h2>' + esc(title) + '</h2>' + (line ? '<p class="g20-sum">' + esc(line) + '</p>' : '') +
      '<div class="g20-row"><button type="button" class="g20-btn" data-again>' + T('再来一局', 'Play again') + '</button><button type="button" class="g20-btn quiet" data-back>' + T('回到游戏大厅', 'Back to the games') + '</button></div></section>';
    ctx.stage.querySelector('[data-again]').onclick = () => G.open(me.g.id, me.deck, me.opts); ctx.stage.querySelector('[data-back]').onclick = () => leave(me);
    ctx.stage.querySelector('[data-again]').focus();
  };
  /* a countdown ring; done() when it runs out. returns {stop, left} */
  ui.timer = function (ctx, el, secs, done) {
    let left = secs; el.classList.add('g20-timer'); el.textContent = left;
    const stop = ctx.every(1000, () => { left--; el.textContent = Math.max(0, left); el.classList.toggle('low', left <= 5); if (left <= 5 && left > 0) G.sfx('tick'); if (left <= 0) { stop(); done(); } });
    return { stop, left: () => left };
  };

  /* ---- the lobby ---------------------------------------------------------------------------------------------------- */
  let hubState = null;
  G.hub = function (board, opts) {
    opts = opts || {};
    const deck = board && board.cards && board.askable ? board : G.deck(board);
    clearRun();
    const r = mount(), zh = deck.zh, T = (a, b) => zh ? a : b, role = opts.role === 'student' ? 'student' : 'teacher';
    hubState = { deck, opts, tab: (hubState && hubState.deck === deck && hubState.tab) || opts.tab || (role === 'student' ? 'learn' : 'teach') };
    const tab = role === 'student' ? 'learn' : hubState.tab, list = G.games.filter(g => g.kind === tab);
    r.className = 'g20 g20-hub'; r.setAttribute('aria-label', T('游戏大厅', 'Games')); r.style.removeProperty('--g20-hue');
    r.innerHTML = '<div class="g20-sky" aria-hidden="true"><i></i><i></i><i></i></div><div class="g20-hubwrap"><header class="g20-hubhead">' + (opts.onClose || !opts.fixed ? '<button type="button" class="g20-exit" data-close>' + T('← 返回', '← Back') + '</button>' : '') +
      '<div><h1>' + esc(deck.title) + '</h1><p>' + T(deck.cards.length + ' 张词卡', deck.cards.length + ' cards') + (deck.pack ? T(' · 已接上知识包：图片、步骤、因果', ' · knowledge pack on: pictures, steps, causes') : '') + '</p></div></header>' +
      (role === 'teacher' ? '<div class="g20-tabs" role="tablist"><button type="button" role="tab" aria-selected="' + (tab === 'teach') + '" data-tab="teach">' + T('教学游戏 · 全班一起', 'Teaching games · whole class') + '</button><button type="button" role="tab" aria-selected="' + (tab === 'learn') + '" data-tab="learn">' + T('学习游戏 · 学生自己闯', 'Learning games · on their own') + '</button></div>' : '') +
      '<p class="g20-hubnote">' + (tab === 'teach' ? T('投到大屏幕上，分队抢答。空格键揭晓，方向键换题。', 'Put it on the big screen and play in teams. Space reveals, arrow keys move on.') : role === 'teacher' ? T('这十个也在 Live 关卡里，点亮就进学生的闯关地图。', 'These ten are Live levels too: light one up and it joins the students\' map.') : T('挑一个开始，三颗星等你拿。', 'Pick one. Three stars are waiting.')) + '</p>' +
      '<div class="g20-grid">' + list.map(g => {
        const why = G.why(g, deck), b = G.best(deck, g.id);
        return '<button type="button" class="g20-tile' + (why ? ' off' : '') + '" data-game="' + g.id + '" style="--g20-hue:' + g.color + '"' + (why ? ' aria-disabled="true"' : '') + '><span class="ic" aria-hidden="true">' + g.icon + '</span><b>' + esc(T(g.name, g.nameEn)) + '</b><small>' + esc(why || T(g.tag, g.tagEn)) + '</small>' +
          (g.kind === 'learn' ? '<em aria-label="' + (b ? b.stars : 0) + ' / 3">' + [1, 2, 3].map(i => '<i class="' + (b && i <= b.stars ? 'on' : '') + '">★</i>').join('') + '</em>' : '<em class="who">' + esc(T(g.who || '全班', g.whoEn || 'Whole class')) + '</em>') + '</button>';
      }).join('') + '</div></div>';
    r.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { hubState.tab = b.dataset.tab; G.hub(deck, opts); }; });
    r.querySelectorAll('[data-game]').forEach(b => { b.onclick = () => { if (b.classList.contains('off')) return; G.sfx('click'); G.open(b.dataset.game, deck, { onExit: () => G.hub(deck, opts) }); }; });
    const c = r.querySelector('[data-close]'); if (c) c.onclick = () => { G.close(); if (opts.onClose) opts.onClose(); };
    return true;
  };

  /* ---- Minest Live: learning games are levels ------------------------------------------------------------------------ */
  const key = g => 'g20-' + g.id;
  function registerLive() {
    const live = window.MinestLive; if (!live || !Array.isArray(live.levels)) return;
    G.games.filter(g => g.kind === 'learn').forEach(g => {
      if (!live.levels.some(l => l.k === key(g))) live.levels.push({ k: key(g), name: g.nameEn + ' · ' + g.name, icon: g.icon, tag: '学习游戏 · ' + g.tag, teach: key(g), group: 'g20' });
    });
  }
  const old = window.MinestLiveTeach;
  let liveOn = false;
  function liveStart(board, mode, levelKey) {
    const g = G.games.filter(x => x.kind === 'learn' && key(x) === mode)[0];
    if (!g) return old && old.start ? old.start(board, mode, levelKey) : false;
    const deck = G.deck(board);
    liveOn = G.open(g.id, deck, { live: true, key: levelKey || mode });
    return liveOn;
  }
  function liveStop() { if (liveOn && run && run.opts.live) { clearRun(); const r = root(); if (r) r.remove(); } liveOn = false; }
  window.MinestLiveTeach = { start: liveStart, stop() { liveStop(); if (old && old.stop) old.stop(); }, active: () => !!(run && run.opts.live) || !!(old && old.active && old.active()) };
  document.addEventListener('DOMContentLoaded', registerLive, { once: true });
  G.registerLive = registerLive;

  window.MinestGames20 = G;
})();
