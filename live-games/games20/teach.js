/* Minest Games 20 · the ten teaching games (the teacher runs them on the classroom screen)
   🏆 知识擂台 Quiz Board      a board of questions by kind and by points; teams pick, the teacher awards
   🪢 知识拔河 Tug of War      two teams; a right answer pulls the rope
   ⛵ 河流竞速 River Race      a right answer rolls the dice and sails the boat towards the sea
   🕵️ 线索猜词 Clue by Clue    clues open one at a time; the earlier the guess, the more points
   🪑 你说我猜 Hot Seat        one student faces away; the team explains the word without saying it
   🎨 你画我猜 Draw It         one student draws the word on the screen; the team guesses
   🧭 四角站队 Four Corners    every corner of the room is an answer; walk to yours before the count ends
   💣 传炸弹   Pass the Bomb   answer and pass it on before it goes off
   🎰 词语老虎机 Story Slots   three words drop; tell one story that uses all three
   🧐 找不同   Odd One Out     which of the four does not belong, and why?
   Keys: Space does the main thing (reveal, next); 1–4 give the point to a team; Esc leaves. */
(function () {
  'use strict';
  const G = window.MinestGames20; if (!G) return;
  const { ui, mix, pick, esc } = G;

  /* ---- open questions: the class answers aloud, the teacher judges -------------------------------------------------- */
  const word = c => '<b>' + esc(c.term) + '</b>' + (c.py ? '<small>' + esc(c.py) + '</small>' : '');
  const Q = {
    term: (T, c) => ({ card: c, kicker: T('哪个词是这个意思？', 'Which word means this?'), html: esc(c.def), answer: word(c) }),
    def: (T, c) => ({ card: c, kicker: T('它是什么意思？', 'What does it mean?'), html: word(c), answer: '<b>' + esc(c.def) + '</b>' }),
    pic: (T, c) => ({ card: c, kicker: T('图上画的是什么？', 'What does the picture show?'), img: c.img, html: '', answer: word(c) }),
    cloze: (T, c) => { const z = G.cloze(c); return { card: c, kicker: T('哪个词填进去才对？', 'Which word fits the gap?'), html: esc(z.before) + '<span class="g20-gap"></span>' + esc(z.after), answer: word(c) }; },
    cause: (T, d, r) => ({ card: d.byId[r.to], kicker: T('想一想因果', 'Think: cause and effect'), html: esc(T('「' + d.byId[r.from].term + '」会带来什么？为什么？', 'What does “' + d.byId[r.from].term + '” lead to, and why?')), answer: word(d.byId[r.to]) + '<span>' + esc(r.why) + '</span>' })
  };
  function kinds(d, T) {   // the columns a deck can fill, each with its questions
    const out = [];
    const col = (k, name, qs) => { if (qs.length >= 3) out.push({ k, name, qs: mix(qs) }); };
    col('term', T('认词', 'Name it'), d.askable.map(c => Q.term(T, c)));
    col('pic', T('看图', 'Pictures'), d.cards.filter(c => c.img).map(c => Q.pic(T, c)));
    col('cloze', T('填空', 'Fill the gap'), d.askable.filter(c => G.cloze(c)).map(c => Q.cloze(T, c)));
    col('cause', T('因果', 'Why?'), d.relations.map(r => Q.cause(T, d, r)));
    col('def', T('释义', 'Meanings'), d.askable.map(c => Q.def(T, c)));
    return out;
  }
  G.teachKinds = kinds;
  function openMix(d, T, n) { const all = kinds(d, T), out = []; for (let i = 0; out.length < n && i < 40; i++) { const k = all[i % all.length]; out.push(k.qs[Math.floor(i / all.length) % k.qs.length]); } return out; }
  const big = q => '<div class="g20-board">' + (q.kicker ? '<p class="g20-kicker">' + esc(q.kicker) + '</p>' : '') + (q.img ? '<img class="g20-pic big" alt="" src="' + esc(q.img) + '">' : '') + (q.html ? '<p class="g20-bigask">' + q.html + '</p>' : '') + '<div class="g20-answer" data-answer hidden>' + q.answer + '</div></div>';
  const awardRow = (teams, T, label, none) => '<div class="g20-award"><span>' + esc(label) + '</span>' + teams.map((t, i) => '<button type="button" class="g20-btn team" style="--team:' + t.color + '" data-award="' + i + '"><kbd>' + (i + 1) + '</kbd>' + t.icon + ' ' + esc(t.name) + '</button>').join('') + (none ? '<button type="button" class="g20-btn quiet" data-award="-1"><kbd>0</kbd>' + esc(none) + '</button>' : '') + '</div>';
  function wireAward(ctx, box, teams, give) {
    box.querySelectorAll('[data-award]').forEach(b => { b.onclick = () => give(+b.dataset.award); });
    return e => { const i = '01234'.indexOf(e.key) - 1; if (i >= -1 && i < teams.length && '01234'.indexOf(e.key) >= 0 && box.querySelector('[data-award="' + i + '"]')) { give(i); return true; } };
  }
  const how = (T, zh, en) => T(zh, en);

  /* ---- 1 · 🏆 Quiz Board ---------------------------------------------------------------------------------------------- */
  G.add({
    id: 'quizboard', kind: 'teach', icon: '🏆', color: '#7a52e0', name: '知识擂台', nameEn: 'Quiz Board', tag: '选题、抢答，分数越高题越难', tagEn: 'Pick a square, answer, score its points', who: '2–4 队', whoEn: '2–4 teams',
    start(ctx) {
      const T = ctx.T, cols = kinds(ctx.deck, T).slice(0, 4), rows = [100, 200, 300];
      ui.teams(ctx, { title: T('知识擂台', 'Quiz Board'), how: T('各队轮流选一格。全班都可以抢答，老师把分数给答对的队。', 'Teams take turns to pick a square. Anyone may answer; the teacher gives the points to the team that got it.') }, teams => {
        const cells = {}; let turn = 0, left = cols.length * rows.length;
        function boardView() {
          ctx.progress(cols.length * rows.length - left, cols.length * rows.length);
          if (!left) return ui.podium(ctx, teams);
          ctx.stage.innerHTML = ui.scoreboard(teams, turn) + '<p class="g20-kicker">' + esc(teams[turn].icon + ' ' + teams[turn].name) + T(' 选题', ' pick a square') + '</p><div class="g20-jboard" style="--cols:' + cols.length + '">' +
            cols.map(c => '<div class="g20-jhead">' + esc(c.name) + '</div>').join('') + rows.map((p, r) => cols.map((c, k) => '<button type="button" class="g20-jcell" data-c="' + k + '" data-r="' + r + '"' + (cells[k + '-' + r] ? ' disabled' : '') + '>' + (cells[k + '-' + r] ? '' : p) + '</button>').join('')).join('') + '</div>';
          ctx.stage.querySelectorAll('.g20-jcell').forEach(b => { b.onclick = () => question(+b.dataset.c, +b.dataset.r); });
          ctx.keys(() => {});
          const f = ctx.stage.querySelector('.g20-jcell:not([disabled])'); if (f) f.focus();
        }
        function question(k, r) {
          const q = cols[k].qs[r % cols[k].qs.length], pts = rows[r]; ctx.sfx('click');
          ctx.stage.innerHTML = ui.scoreboard(teams, turn) + '<p class="g20-kicker">' + esc(cols[k].name) + ' · ' + pts + '</p>' + big(q) + '<div class="g20-row" data-bar><button type="button" class="g20-btn big" data-show>' + T('揭晓答案', 'Show the answer') + '<kbd>Space</kbd></button></div>';
          const bar = ctx.stage.querySelector('[data-bar]');
          function show() {
            ctx.stage.querySelector('[data-answer]').hidden = false; ctx.sfx('pop');
            bar.outerHTML = awardRow(teams, T, T('谁答对了？', 'Who got it?'), T('没人答对', 'Nobody'));
            ctx.keys(wireAward(ctx, ctx.stage, teams, i => { if (i >= 0) { teams[i].score += pts; ctx.sfx('good'); } cells[k + '-' + r] = 1; left--; turn = (turn + 1) % teams.length; boardView(); }));
          }
          bar.querySelector('[data-show]').onclick = show; bar.querySelector('[data-show]').focus();
          ctx.keys(e => { if (e.key === ' ' || e.key === 'Enter') { show(); return true; } });
        }
        boardView();
      });
    }
  });

  /* a multiple-choice question on the big screen; pick(ok) once the class's answer is tapped */
  function classMcq(ctx, box, c, picked) {
    const T = ctx.T, m = G.mcq(ctx.deck, c, Math.random() < .5 || !c.def ? 'term' : 'def');
    box.innerHTML = '<div class="g20-board"><p class="g20-kicker">' + (m.dir === 'term' ? T('哪个词是这个意思？', 'Which word means this?') : T('它是什么意思？', 'What does it mean?')) + '</p><p class="g20-bigask">' + esc(m.prompt) + (m.sub ? '<small>' + esc(m.sub) + '</small>' : '') + '</p></div><div data-o></div>';
    const o = ui.options(ctx, box.querySelector('[data-o]'), m.options, opt => { o.lock(); o.reveal(); ctx.sfx(opt.ok ? 'good' : 'bad'); ctx.after(1300, () => picked(!!opt.ok)); return !!opt.ok; }, 'bigopts');
  }

  /* ---- 2 · 🪢 Tug of War ---------------------------------------------------------------------------------------------- */
  G.add({
    id: 'tug', kind: 'teach', icon: '🪢', color: '#e0623a', name: '知识拔河', nameEn: 'Tug of War', tag: '答对把绳子拉向自己，答错送给对手', tagEn: 'A right answer pulls the rope; a wrong one gives it away', who: '2 队', whoEn: '2 teams',
    start(ctx) {
      const T = ctx.T, d = ctx.deck, cards = G.rounds(d.askable, 14);
      ui.teams(ctx, { min: 2, max: 2 }, teams => {
        let pos = 0, turn = 0, i = 0;
        function round() {
          ctx.progress(i, cards.length);
          if (Math.abs(pos) >= 3 || i >= cards.length) { teams[0].score = 3 - pos; teams[1].score = 3 + pos; return ui.podium(ctx, teams, Math.abs(pos) >= 3 ? T('绳子被拉过线了！', 'The rope is over the line!') : T('题目用完了，看谁拉得更多。', 'Out of questions: whoever pulled further wins.')); }
          ctx.stage.innerHTML = '<div class="g20-tug"><div class="g20-rope" style="--pos:' + pos + '"><span class="end" style="--team:' + teams[0].color + '">' + teams[0].icon + '</span><span class="line"><i></i><b aria-hidden="true">🚩</b></span><span class="end" style="--team:' + teams[1].color + '">' + teams[1].icon + '</span></div>' +
            '<p class="g20-turn" style="--team:' + teams[turn].color + '">' + esc(teams[turn].icon + ' ' + teams[turn].name) + T(' 回答', ' to answer') + '</p><div data-q></div></div>';
          classMcq(ctx, ctx.stage.querySelector('[data-q]'), cards[i], ok => { const dir = turn === 0 ? -1 : 1; pos = G.clamp(pos + (ok ? dir : -dir), -3, 3); ctx.sfx('move'); turn = 1 - turn; i++; round(); });
        }
        round();
      });
    }
  });

  /* ---- 3 · ⛵ River Race ----------------------------------------------------------------------------------------------- */
  G.add({
    id: 'race', kind: 'teach', icon: '⛵', color: '#1f8fe0', name: '河流竞速', nameEn: 'River Race', tag: '答对掷骰子，小船顺流驶向大海', tagEn: 'Answer, roll the dice, sail to the sea', who: '2–4 队', whoEn: '2–4 teams',
    start(ctx) {
      const T = ctx.T, d = ctx.deck, goal = 10, cards = G.rounds(d.askable, 60);
      ui.teams(ctx, { title: T('河流竞速', 'River Race'), how: T('轮到的队回答。答对就掷骰子，小船前进 1–3 格，先到大海的队获胜。', 'The team whose turn it is answers. A right answer rolls the dice and the boat sails 1–3 squares. First to the sea wins.') }, teams => {
        let turn = 0, i = 0;
        const river = () => '<div class="g20-river">' + teams.map((t, k) => '<div class="g20-rlane' + (k === turn ? ' turn' : '') + '" style="--team:' + t.color + ';--at:' + Math.min(t.score, goal) / goal + '"><span class="who">' + t.icon + '</span><span class="water"><b class="boat" aria-label="' + esc(t.name) + ' ' + t.score + ' / ' + goal + '">⛵</b></span><span class="sea" aria-hidden="true">🌊</span></div>').join('') + '</div>';
        function round() {
          const win = teams.filter(t => t.score >= goal)[0];
          if (win || i >= cards.length) return ui.podium(ctx, teams, win ? T('驶进大海了！', 'Into the sea!') : '');
          ctx.progress(Math.max.apply(null, teams.map(t => t.score)), goal);
          ctx.stage.innerHTML = river() + '<p class="g20-turn" style="--team:' + teams[turn].color + '">' + esc(teams[turn].icon + ' ' + teams[turn].name) + T(' 回答', ' to answer') + '</p><div data-q></div>';
          classMcq(ctx, ctx.stage.querySelector('[data-q]'), cards[i], ok => {
            i++;
            if (!ok) { turn = (turn + 1) % teams.length; return round(); }
            const n = 1 + Math.floor(Math.random() * 3), box = ctx.stage.querySelector('[data-q]');
            box.innerHTML = '<div class="g20-dice" aria-live="polite"><span data-die>🎲</span><p>' + T('前进…', 'Sailing…') + '</p></div>';
            const die = box.querySelector('[data-die]'); let k = 0;
            const stop = ctx.every(90, () => { die.textContent = ['⚀', '⚁', '⚂'][k++ % 3]; ctx.sfx('tick'); });
            ctx.after(900, () => { stop(); die.textContent = ['⚀', '⚁', '⚂'][n - 1]; box.querySelector('p').textContent = T('前进 ' + n + ' 格！', 'Sail ' + n + '!'); teams[turn].score = Math.min(goal, teams[turn].score + n); ctx.stage.querySelector('.g20-river').outerHTML = river(); ctx.sfx('move'); ctx.after(1200, () => { turn = (turn + 1) % teams.length; round(); }); });
          });
        }
        round();
      });
    }
  });

  /* ---- 4 · 🕵️ Clue by Clue --------------------------------------------------------------------------------------------- */
  function clues(d, T, c) {
    const out = [], n = Array.from(c.term.replace(/\s/g, '')).length;
    if (c.cat) out.push(T('它属于「' + c.cat + '」这一类。', 'It belongs to the group “' + c.cat + '”.'));
    out.push(c.zh ? T('这个词有 ' + n + ' 个字。', 'The word has ' + n + ' characters.') : T('这个词有 ' + n + ' 个字母。', 'The word has ' + n + ' letters.'));
    if (c.hint) out.push(c.hint);
    if (c.related.length) out.push(T('和它有关的词：', 'Words that go with it: ') + c.related.slice(0, 3).join(T('、', ', ')));
    const z = G.cloze(c); if (z) out.push(z.before + '＿＿' + z.after);
    if (c.def && c.def !== c.hint) out.push(T('意思是：', 'It means: ') + c.def);
    out.push(c.zh && c.py ? T('拼音：', 'Pinyin: ') + c.py : T('第一个字母是 ', 'It starts with ') + c.term.slice(0, 1).toUpperCase());
    return out.slice(0, 5);
  }
  G.clues = clues;
  G.add({
    id: 'clue', kind: 'teach', icon: '🕵️', color: '#0f8a6c', name: '线索猜词', nameEn: 'Clue by Clue', tag: '线索一条条揭开，越早猜中分越高', tagEn: 'Clues open one by one: guess early, score more', who: '2–4 队', whoEn: '2–4 teams',
    start(ctx) {
      const T = ctx.T, d = ctx.deck, cards = G.rounds(d.askable, Math.min(6, d.askable.length));
      ui.teams(ctx, { title: T('线索猜词', 'Clue by Clue'), how: T('屏幕上藏着一个词。线索一条条揭开：第一条就猜中得 5 分，之后每多看一条少 1 分。', 'A word is hidden. Clues open one at a time: guess on the first for 5 points, one point less for each further clue.') }, teams => {
        let i = 0;
        function round() {
          ctx.progress(i, cards.length);
          if (i >= cards.length) return ui.podium(ctx, teams);
          const c = cards[i], list = clues(d, T, c); let shown = 1;
          function paint(open) {
            const pts = Math.max(1, 6 - shown);
            ctx.stage.innerHTML = ui.scoreboard(teams, -1) + '<div class="g20-board"><p class="g20-kicker">' + T('神秘词 ' + (i + 1) + ' · 现在猜中得 ' + pts + ' 分', 'Mystery word ' + (i + 1) + ' · worth ' + pts + ' now') + '</p><ol class="g20-clues">' + list.map((t, k) => '<li class="' + (k < shown ? 'on' : '') + '">' + (k < shown ? esc(t) : '？') + '</li>').join('') + '</ol>' +
              '<div class="g20-answer"' + (open ? '' : ' hidden') + '>' + (c.img ? '<img class="g20-pic" alt="" src="' + esc(c.img) + '">' : '') + word(c) + '</div></div>' +
              (open ? '<div class="g20-row"><button type="button" class="g20-btn big" data-next>' + T('下一个词', 'Next word') + '<kbd>Space</kbd></button></div>'
                : '<div class="g20-row">' + (shown < list.length ? '<button type="button" class="g20-btn big" data-more>' + T('再给一条线索', 'One more clue') + '<kbd>Space</kbd></button>' : '') + '</div>' + awardRow(teams, T, T('谁猜中了？', 'Who guessed it?'), T('揭晓答案', 'Show the word')));
            const more = ctx.stage.querySelector('[data-more]'), nx = ctx.stage.querySelector('[data-next]');
            const moreFn = () => { if (shown < list.length) { shown++; ctx.sfx('pop'); paint(false); } };
            if (more) more.onclick = moreFn;
            if (nx) { nx.onclick = () => { i++; round(); }; nx.focus(); ctx.keys(e => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { i++; round(); return true; } }); return; }
            const k = wireAward(ctx, ctx.stage, teams, t => { if (t >= 0) { teams[t].score += pts; ctx.sfx('good'); } else ctx.sfx('pop'); ctx.say(c.term); paint(true); });
            ctx.keys(e => { if (e.key === ' ') { moreFn(); return true; } return k(e); });
          }
          paint(false);
        }
        round();
      });
    }
  });

  /* a turn that belongs to one team: "get ready" first, then go() */
  function ready(ctx, team, title, line, go) {
    const T = ctx.T;
    ctx.stage.innerHTML = '<section class="g20-setup"><p class="g20-turn" style="--team:' + team.color + '">' + esc(team.icon + ' ' + team.name) + '</p><h2>' + esc(title) + '</h2><p>' + esc(line) + '</p><div class="g20-row"><button type="button" class="g20-btn big" data-go>' + T('开始计时', 'Start the clock') + '<kbd>Space</kbd></button></div></section>';
    const b = ctx.stage.querySelector('[data-go]'); b.onclick = go; b.focus();
    ctx.keys(e => { if (e.key === ' ' || e.key === 'Enter') { go(); return true; } });
  }

  /* ---- 5 · 🪑 Hot Seat ------------------------------------------------------------------------------------------------- */
  G.add({
    id: 'hotseat', kind: 'teach', icon: '🪑', color: '#d6456b', name: '你说我猜', nameEn: 'Hot Seat', tag: '背对屏幕的同学猜，队友解释但不能说出这个词', tagEn: 'One student faces away; the team explains without saying the word', who: '2–4 队', whoEn: '2–4 teams',
    need(d, T) { return d.cards.length >= 4 ? '' : T('至少需要 4 张词卡', 'Needs at least 4 cards'); },
    start(ctx) {
      const T = ctx.T, d = ctx.deck;
      ui.teams(ctx, { title: T('你说我猜', 'Hot Seat'), how: T('每队派一位同学背对屏幕坐好。队友用自己的话解释屏幕上的词，60 秒内猜得越多越好。', 'Each team sends one student to sit facing away from the screen. The team explains the word in their own words: as many as they can in 60 seconds.') }, teams => {
        let turn = 0, queue = mix(d.cards);
        function play() {
          if (turn >= teams.length) return ui.podium(ctx, teams);
          const team = teams[turn];
          ctx.progress(turn, teams.length);
          ready(ctx, team, T('猜词的同学，请背对屏幕', 'Guesser, face away from the screen'), T('队友不能说出这个词，也不能说下面划掉的词。', 'The team may not say the word, or any word that is crossed out.'), () => {
            ctx.stage.innerHTML = ui.scoreboard(teams, turn) + '<div class="g20-board"><span data-clock></span><div data-card></div></div><div class="g20-row"><button type="button" class="g20-btn big ok" data-yes>✓ ' + T('猜对了', 'Got it') + '<kbd>Space</kbd></button><button type="button" class="g20-btn quiet" data-skip>' + T('跳过', 'Skip') + '<kbd>S</kbd></button></div>';
            const slot = ctx.stage.querySelector('[data-card]');
            function card() {
              if (!queue.length) queue = mix(d.cards);
              const c = queue.shift(), taboo = c.related.slice(0, 3);
              slot.innerHTML = '<p class="g20-bigask">' + word(c) + '</p>' + (taboo.length ? '<p class="g20-taboo">' + T('不能说：', 'Do not say: ') + taboo.map(t => '<s>' + esc(t) + '</s>').join(' ') + '</p>' : '') + (c.def ? '<p class="g20-sub">' + esc(c.def) + '</p>' : '');
            }
            const yes = () => { team.score++; ctx.sfx('good'); ctx.stage.querySelector('.g20-teams').outerHTML = ui.scoreboard(teams, turn); card(); }, skip = () => { ctx.sfx('click'); card(); };
            ctx.stage.querySelector('[data-yes]').onclick = yes; ctx.stage.querySelector('[data-skip]').onclick = skip;
            ctx.keys(e => { if (e.key === ' ' || e.key === 'Enter') { yes(); return true; } if (e.key === 's' || e.key === 'S' || e.key === 'ArrowRight') { skip(); return true; } });
            ui.timer(ctx, ctx.stage.querySelector('[data-clock]'), 60, () => { ctx.sfx('lose'); turn++; play(); });
            card();
          });
        }
        play();
      });
    }
  });

  /* ---- 6 · 🎨 Draw It --------------------------------------------------------------------------------------------------- */
  G.add({
    id: 'draw', kind: 'teach', icon: '🎨', color: '#e58a1f', name: '你画我猜', nameEn: 'Draw It', tag: '一位同学在屏幕上画，队友猜是哪个词', tagEn: 'One student draws on the screen; the team guesses the word', who: '2–4 队', whoEn: '2–4 teams',
    need(d, T) { return d.cards.length >= 4 ? '' : T('至少需要 4 张词卡', 'Needs at least 4 cards'); },
    start(ctx) {
      const T = ctx.T, d = ctx.deck;
      ui.teams(ctx, { title: T('你画我猜', 'Draw It'), how: T('每队轮流派一位小画家。只有画家能看词（按住"看词"），不能写字、不能说话。30 秒内猜中得 2 分，之后 1 分。', 'Teams take turns to send an artist. Only the artist sees the word (hold "Peek"); no writing, no talking. 2 points inside 30 seconds, 1 after.') }, teams => {
        const turns = teams.length * 2, queue = G.rounds(d.cards, turns); let n = 0;
        function play() {
          if (n >= turns) return ui.podium(ctx, teams);
          const turn = n % teams.length, team = teams[turn], c = queue[n];
          ctx.progress(n, turns);
          ready(ctx, team, T('小画家，请上台', 'Artist, come up'), T('其他同学先闭上眼睛。画家按住"看词"看清楚，再开始画。', 'Everyone else closes their eyes. The artist holds "Peek" to see the word, then draws.'), () => {
            ctx.stage.innerHTML = ui.scoreboard(teams, turn) + '<div class="g20-draw"><div class="g20-drawbar"><button type="button" class="g20-btn quiet" data-peek>👁 ' + T('按住看词', 'Hold to peek') + '</button><span class="g20-secret" data-secret aria-live="off"></span><span data-clock></span>' +
              ['#10243e', '#1f6feb', '#e0443a', '#22a559'].map((k, j) => '<button type="button" class="g20-ink' + (j ? '' : ' on') + '" data-ink="' + k + '" style="--ink:' + k + '" aria-label="' + T('颜色', 'Colour') + ' ' + (j + 1) + '"></button>').join('') + '<button type="button" class="g20-btn quiet" data-clear>' + T('擦掉重画', 'Wipe') + '</button></div>' +
              '<canvas class="g20-canvas" data-cv aria-label="' + T('画板', 'Drawing board') + '"></canvas></div><div class="g20-row"><button type="button" class="g20-btn big ok" data-yes>✓ ' + T('猜对了', 'They got it') + '<kbd>Space</kbd></button><button type="button" class="g20-btn quiet" data-skip>' + T('没猜出来', 'No one got it') + '<kbd>S</kbd></button></div>';
            const cv = ctx.stage.querySelector('[data-cv]'), g = cv.getContext('2d'), secret = ctx.stage.querySelector('[data-secret]'), peek = ctx.stage.querySelector('[data-peek]');
            let ink = '#10243e', pen = null;
            function size() { const b = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, b.width * dpr); cv.height = Math.max(1, b.height * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 6; }
            size();
            const at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
            ctx.on(cv, 'pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} pen = at(e); g.strokeStyle = ink; g.beginPath(); g.moveTo(pen[0], pen[1]); g.lineTo(pen[0] + .1, pen[1]); g.stroke(); });
            ctx.on(cv, 'pointermove', e => { if (!pen) return; const p = at(e); g.strokeStyle = ink; g.beginPath(); g.moveTo(pen[0], pen[1]); g.lineTo(p[0], p[1]); g.stroke(); pen = p; });
            const lift = () => { pen = null; }; ctx.on(cv, 'pointerup', lift); ctx.on(cv, 'pointercancel', lift);
            const showW = on => { secret.innerHTML = on ? word(c) : ''; };
            ctx.on(peek, 'pointerdown', e => { e.preventDefault(); showW(true); }); ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(ev => ctx.on(peek, ev, () => showW(false)));
            ctx.on(peek, 'keydown', e => { if (e.key === 'Enter') showW(true); }); ctx.on(peek, 'keyup', () => showW(false));
            ctx.stage.querySelectorAll('[data-ink]').forEach(b => { b.onclick = () => { ink = b.dataset.ink; ctx.stage.querySelectorAll('[data-ink]').forEach(x => x.classList.toggle('on', x === b)); }; });
            ctx.stage.querySelector('[data-clear]').onclick = () => { g.clearRect(0, 0, cv.width, cv.height); };
            const clock = ui.timer(ctx, ctx.stage.querySelector('[data-clock]'), 60, () => end(false));
            let over = false;
            function end(ok) {
              if (over) return; over = true; clock.stop();
              if (ok) { team.score += clock.left() >= 30 ? 2 : 1; ctx.sfx('good'); } else ctx.sfx('lose');
              showW(true); peek.disabled = true; ctx.say(c.term);
              ctx.stage.querySelector('.g20-teams').outerHTML = ui.scoreboard(teams, turn);
              ctx.after(1800, () => { n++; play(); });
            }
            ctx.stage.querySelector('[data-yes]').onclick = () => end(true); ctx.stage.querySelector('[data-skip]').onclick = () => end(false);
            ctx.keys(e => { if (e.target === peek) return; if (e.key === ' ') { end(true); return true; } if (e.key === 's' || e.key === 'S') { end(false); return true; } });
          });
        }
        play();
      });
    }
  });

  /* ---- 7 · 🧭 Four Corners ---------------------------------------------------------------------------------------------- */
  G.add({
    id: 'corners', kind: 'teach', icon: '🧭', color: '#2b9a4b', name: '四角站队', nameEn: 'Four Corners', tag: '教室四个角就是四个答案，倒数结束前站过去', tagEn: 'Each corner of the room is an answer: walk to yours before the count ends', who: '全班', whoEn: 'Whole class',
    need(d, T) { return d.askable.length >= 4 ? '' : T('至少 4 张词卡的背面要有释义', 'At least 4 cards need a meaning on the back'); },
    start(ctx) {
      const T = ctx.T, d = ctx.deck, cards = G.rounds(d.askable, Math.min(8, Math.max(6, d.askable.length))), tag = ['A', 'B', 'C', 'D'];
      let i = 0;
      function round() {
        ctx.progress(i, cards.length);
        if (i >= cards.length) return ui.done(ctx, T('全班走完了 ' + cards.length + ' 题！', 'The whole class finished ' + cards.length + ' questions!'), T('回座位之前，请同桌互相说一说今天最难的那个词。', 'Before sitting down, tell a partner which word was hardest today.'));
        const c = cards[i], m = G.mcq(d, c, i % 2 ? 'def' : 'term'); let open = false;
        ctx.stage.innerHTML = '<div class="g20-board"><span data-clock></span><p class="g20-kicker">' + (m.dir === 'term' ? T('哪个词是这个意思？走到那个角落', 'Which word means this? Walk to that corner') : T('它是什么意思？走到那个角落', 'What does it mean? Walk to that corner')) + '</p><p class="g20-bigask">' + esc(m.prompt) + (m.sub ? '<small>' + esc(m.sub) + '</small>' : '') + '</p></div>' +
          '<div class="g20-corners">' + m.options.map((o, k) => '<div class="g20-corner c' + k + '" data-k="' + k + '"><b>' + tag[k] + '</b><span>' + esc(o.text) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span></div>').join('') + '</div>' +
          '<div class="g20-row"><button type="button" class="g20-btn big" data-go>' + T('揭晓', 'Reveal') + '<kbd>Space</kbd></button></div>';
        const btn = ctx.stage.querySelector('[data-go]'), clock = ui.timer(ctx, ctx.stage.querySelector('[data-clock]'), 12, reveal);
        function reveal() {
          if (open) return; open = true; clock.stop(); ctx.sfx('good');
          ctx.stage.querySelectorAll('.g20-corner').forEach(el => el.classList.add(m.options[+el.dataset.k].ok ? 'ok' : 'fade'));
          ctx.say(c.term); btn.firstChild.textContent = T('下一题', 'Next question');
        }
        const go = () => { if (!open) reveal(); else { i++; round(); } };
        btn.onclick = go; btn.focus();
        ctx.keys(e => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { go(); return true; } });
      }
      round();
    }
  });

  /* ---- 8 · 💣 Pass the Bomb ---------------------------------------------------------------------------------------------- */
  G.add({
    id: 'bomb', kind: 'teach', icon: '💣', color: '#3b3f57', name: '传炸弹', nameEn: 'Pass the Bomb', tag: '答完就传给下一位，别让它在你手里响', tagEn: 'Answer, then pass it on: do not be holding it when it goes off', who: '全班围圈', whoEn: 'Class in a circle',
    need(d, T) { return d.cards.length >= 4 ? '' : T('至少需要 4 张词卡', 'Needs at least 4 cards'); },
    start(ctx) {
      const T = ctx.T, d = ctx.deck, total = 5;
      const tasks = c => [c.def ? T('说出它的意思', 'Say what it means') : null, T('用它说一句话', 'Use it in a sentence'), c.related.length || d.cards.length > 4 ? T('说出一个和它有关的词', 'Name a word that goes with it') : null, c.cat ? T('它属于哪一类？', 'Which group is it in?') : null].filter(Boolean);
      let n = 0, queue = [];
      function start() {
        ctx.progress(n, total);
        if (n >= total) return ui.done(ctx, T('五颗炸弹都传完了！', 'All five bombs are done!'), T('被炸到的同学，请挑今天的一个词讲给大家听。', 'Anyone who was caught: explain one of today\'s words to the class.'));
        ctx.stage.innerHTML = '<section class="g20-setup"><h2>' + T('第 ' + (n + 1) + ' 颗炸弹', 'Bomb ' + (n + 1)) + '</h2><p>' + T('拿一个球当炸弹。拿到的同学完成屏幕上的任务，再传给下一位。没人知道它什么时候响。', 'Use a ball as the bomb. Whoever holds it does the task on the screen, then passes it on. Nobody knows when it goes off.') + '</p><div class="g20-row"><button type="button" class="g20-btn big" data-go>' + T('点燃引线', 'Light the fuse') + '<kbd>Space</kbd></button></div></section>';
        const b = ctx.stage.querySelector('[data-go]'); b.onclick = burn; b.focus();
        ctx.keys(e => { if (e.key === ' ' || e.key === 'Enter') { burn(); return true; } });
      }
      function burn() {
        const fuse = 22 + Math.random() * 20; let t = 0, over = false, passes = 0;
        ctx.stage.innerHTML = '<div class="g20-board bomb"><div class="g20-bomb" data-bomb aria-hidden="true">💣</div><div data-card></div></div><div class="g20-row"><button type="button" class="g20-btn big ok" data-pass>✓ ' + T('答对了，传！', 'Right — pass it!') + '<kbd>Space</kbd></button></div>';
        const slot = ctx.stage.querySelector('[data-card]'), bomb = ctx.stage.querySelector('[data-bomb]');
        function card() { if (!queue.length) queue = mix(d.cards); const c = queue.shift(); slot.innerHTML = '<p class="g20-kicker">' + esc(pick(tasks(c))) + '</p><p class="g20-bigask">' + word(c) + '</p>'; }
        const pass = () => { if (over) return; passes++; ctx.sfx('move'); card(); };
        ctx.stage.querySelector('[data-pass]').onclick = pass;
        ctx.keys(e => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { pass(); return true; } });
        const stopTick = ctx.every(1000, () => { if (!over) ctx.sfx('tick'); });
        ctx.frame(dt => {
          if (over) return; t += dt; bomb.style.setProperty('--heat', Math.min(1, t / fuse));
          if (t >= fuse) {
            over = true; stopTick(); ctx.sfx('lose'); bomb.textContent = '💥'; bomb.classList.add('boom');
            slot.innerHTML = '<p class="g20-bigask">' + T('嘭！', 'Boom!') + '</p><p class="g20-sub">' + T('这一轮传了 ' + passes + ' 次。拿着炸弹的同学，请再回答一题。', passes + ' passes this round. Whoever is holding it answers one more.') + '</p>';
            ctx.stage.querySelector('.g20-row').innerHTML = '<button type="button" class="g20-btn big" data-next>' + T('下一颗', 'Next bomb') + '<kbd>Space</kbd></button>';
            const nx = ctx.stage.querySelector('[data-next]'), go = () => { n++; start(); }; nx.onclick = go; nx.focus();
            ctx.keys(e => { if (e.key === ' ' || e.key === 'Enter') { go(); return true; } });
          }
        });
        card();
      }
      start();
    }
  });

  /* ---- 9 · 🎰 Story Slots ------------------------------------------------------------------------------------------------- */
  G.add({
    id: 'slots', kind: 'teach', icon: '🎰', color: '#c0409a', name: '词语老虎机', nameEn: 'Story Slots', tag: '摇出三个词，用它们讲一段话', tagEn: 'Three words drop: tell one story that uses them all', who: '2–4 队', whoEn: '2–4 teams',
    need(d, T) { return d.cards.length >= 4 ? '' : T('至少需要 4 张词卡', 'Needs at least 4 cards'); },
    start(ctx) {
      const T = ctx.T, d = ctx.deck;
      const jobs = [T('用这三个词讲一段连贯的话', 'Tell one short story that uses all three words'), T('说一说这三个词之间有什么联系', 'Explain how these three words are connected'), T('不说话，把这三个词按顺序演出来', 'Without talking, act the three words out in order')];
      ui.teams(ctx, { title: T('词语老虎机', 'Story Slots'), how: T('各队轮流拉杆，摇出三个词，完成屏幕上的任务。老师按表现给 1–3 颗星。', 'Teams take turns to pull the lever, get three words and do the task. The teacher gives 1–3 stars.') }, teams => {
        const turns = teams.length * 2; let n = 0;
        function play() {
          if (n >= turns) return ui.podium(ctx, teams);
          const turn = n % teams.length, team = teams[turn], got = mix(d.cards).slice(0, 3);
          ctx.progress(n, turns);
          const face = c => (c.img ? '<img alt="" src="' + esc(c.img) + '">' : '') + word(c);
          ctx.stage.innerHTML = ui.scoreboard(teams, turn) + '<p class="g20-turn" style="--team:' + team.color + '">' + esc(team.icon + ' ' + team.name) + '</p><div class="g20-reels">' + [0, 1, 2].map(k => '<div class="g20-reel spin" data-reel="' + k + '">？</div>').join('') + '</div><p class="g20-bigask job" data-job></p><div class="g20-row" data-bar><button type="button" class="g20-btn big" data-pull>' + T('拉杆', 'Pull the lever') + '<kbd>Space</kbd></button></div>';
          const bar = ctx.stage.querySelector('[data-bar]'), reels = Array.from(ctx.stage.querySelectorAll('[data-reel]'));
          function pull() {
            ctx.keys(() => {}); bar.innerHTML = '';
            const stop = ctx.every(80, () => { reels.forEach(r => { if (r.classList.contains('spin')) r.innerHTML = '<b>' + esc(pick(d.cards).term) + '</b>'; }); ctx.sfx('tick'); });
            reels.forEach((r, k) => ctx.after(700 + k * 550, () => { r.classList.remove('spin'); r.innerHTML = face(got[k]); ctx.sfx('pop'); }));
            ctx.after(700 + 3 * 550, () => {
              stop(); ctx.stage.querySelector('[data-job]').textContent = jobs[n % jobs.length];
              bar.innerHTML = '<span>' + T('给几颗星？', 'How many stars?') + '</span>' + [1, 2, 3].map(s => '<button type="button" class="g20-btn" data-star="' + s + '"><kbd>' + s + '</kbd>' + '⭐'.repeat(s) + '</button>').join('');
              const give = s => { team.score += s; ctx.sfx('good'); n++; play(); };
              bar.querySelectorAll('[data-star]').forEach(b => { b.onclick = () => give(+b.dataset.star); });
              ctx.keys(e => { const s = '123'.indexOf(e.key) + 1; if (s) { give(s); return true; } });
            });
          }
          const b = ctx.stage.querySelector('[data-pull]'); b.onclick = pull; b.focus();
          ctx.keys(e => { if (e.key === ' ' || e.key === 'Enter') { pull(); return true; } });
        }
        play();
      });
    }
  });

  /* ---- 10 · 🧐 Odd One Out ------------------------------------------------------------------------------------------------- */
  function oddRounds(d, T, n) {
    const out = [], big = Object.keys(d.cats).filter(k => d.cats[k].length >= 3);
    for (let i = 0; i < n; i++) {
      const k = big.length ? big[i % big.length] : null, outside = k ? d.cards.filter(c => c.cat !== k) : [];
      if (k && outside.length && i % 3 !== 2) {
        const odd = pick(outside), three = mix(d.cats[k]).slice(0, 3);
        out.push({ items: mix(three.concat(odd)).map(c => ({ c, text: c.term, sub: c.py, img: c.img, odd: c.id === odd.id })), why: T('其他三个都属于「' + k + '」' + (odd.cat ? '，它属于「' + odd.cat + '」' : '') + '。', 'The other three belong to “' + k + '”' + (odd.cat ? '; this one belongs to “' + odd.cat + '”' : '') + '.') });
      } else if (d.askable.length >= 4) {
        const four = mix(d.askable).slice(0, 4), swap = G.lures(d, four[0], 3).filter(x => four.indexOf(x) < 0)[0] || four[1];
        out.push({ items: mix(four.map((c, j) => ({ c, text: c.term, sub: j ? c.def : swap.def, odd: !j }))), why: four[0].term + ' = ' + four[0].def, pairs: true });
      }
    }
    return out;
  }
  G.oddRounds = oddRounds;
  G.add({
    id: 'oddone', kind: 'teach', icon: '🧐', color: '#5a6b86', name: '找不同', nameEn: 'Odd One Out', tag: '四个里面哪个不一样？说出理由', tagEn: 'Which of the four does not belong? Say why', who: '2–4 队', whoEn: '2–4 teams',
    need(d, T) { return oddRounds(d, T, 1).length ? '' : T('需要分类，或至少 4 张有释义的词卡', 'Needs categories, or 4 cards with a meaning'); },
    start(ctx) {
      const T = ctx.T, d = ctx.deck, rounds = oddRounds(d, T, 6);
      ui.teams(ctx, { title: T('找不同', 'Odd One Out'), how: T('四张卡片里有一张和其他的不一样。各队商量，说出是哪一张、为什么。说对理由的队得 1 分。', 'One of the four cards does not belong. Teams talk it over and say which one, and why. A good reason earns the point.') }, teams => {
        let i = 0;
        function round() {
          ctx.progress(i, rounds.length);
          if (i >= rounds.length) return ui.podium(ctx, teams);
          const r = rounds[i];
          ctx.stage.innerHTML = ui.scoreboard(teams, -1) + '<p class="g20-kicker">' + (r.pairs ? T('哪一对配错了？', 'Which pair is wrong?') : T('哪一个和其他三个不一样？', 'Which one is not like the other three?')) + '</p><div class="g20-odd">' + r.items.map((it, k) => '<div class="g20-card' + (r.pairs ? ' pairs' : '') + '" data-k="' + k + '"><em>' + 'ABCD'[k] + '</em>' + (it.img ? '<img alt="" src="' + esc(it.img) + '">' : '') + '<b>' + esc(it.text) + '</b>' + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</div>').join('') + '</div><p class="g20-explain ok" data-why hidden>' + esc(r.why) + '</p>' +
            '<div class="g20-row" data-bar><button type="button" class="g20-btn big" data-show>' + T('揭晓', 'Reveal') + '<kbd>Space</kbd></button></div>';
          const bar = ctx.stage.querySelector('[data-bar]');
          function show() {
            ctx.stage.querySelectorAll('.g20-odd .g20-card').forEach(el => el.classList.add(r.items[+el.dataset.k].odd ? 'ok' : 'fade')); ctx.stage.querySelector('[data-why]').hidden = false; ctx.sfx('pop');
            bar.outerHTML = awardRow(teams, T, T('谁说对了理由？', 'Whose reason was right?'), T('没人说对', 'Nobody'));
            ctx.keys(wireAward(ctx, ctx.stage, teams, t => { if (t >= 0) { teams[t].score++; ctx.sfx('good'); } i++; round(); }));
          }
          bar.querySelector('[data-show]').onclick = show; bar.querySelector('[data-show]').focus();
          ctx.keys(e => { if (e.key === ' ' || e.key === 'Enter') { show(); return true; } });
        }
        round();
      });
    }
  });
})();
