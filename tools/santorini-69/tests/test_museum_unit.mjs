// node tools/santorini-69/tests/test_museum_unit.mjs — the pure part of ui/world-museum.js, and the click counter of the machines
import { createRequire } from 'module';
import assert from 'assert';
const req = createRequire(import.meta.url), M = req('../../../ui/world-museum.js'), D = req('../../../ui/world-displays.js'), MC = req('../../../ui/world-machines.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const cards = (k, f) => Array.from({ length: k }, (_, i) => Object.assign({ title: 'card ' + i, ref: 'L/' + i }, f ? f(i) : {}));
const list = (id, k, f) => ({ id, title: id, cards: cards(k, f) });
const ALL = MC.CATALOG.map((m) => m.id), kinds = D.KINDS;

t('what a list is like: pictures, dates, steps, short titles', () => {
  const f = M.facts({ cards: [{ title: '1. 蒸发', pic: 'a.png' }, { title: '第2步 凝结' }, { title: 'The treaty of 1848 and what came after it in Europe' }, { title: '降水', date: '2024-03-01' }] });
  assert.deepEqual(f, { n: 4, pics: 1, dated: 2, steps: 2, short: 3 });
});
t('each machine suggested is one this page has, with a reason; best first', () => {
  for (const L of [list('pics', 12, () => ({ pic: 'p.png' })), list('many', 60), list('steps', 6, (i) => ({ title: (i + 1) + '. step' })), list('few', 3)]) {
    const r = M.pickMachine(L, ALL);
    assert.ok(r.length); assert.ok(r.every((x) => ALL.includes(x.type) && x.why && x.score > 0));
    assert.deepEqual(r.map((x) => x.score), r.map((x) => x.score).sort((a, b) => b - a));
  }
  assert.equal(M.pickMachine(list('pics', 12, () => ({ pic: 'p.png' })), ALL)[0].type, 'carousel');
  assert.equal(M.pickMachine(list('steps', 6, (i) => ({ title: (i + 1) + '. step' })), ALL)[0].type, 'comic');
  assert.equal(M.pickMachine(list('many', 60, (i) => ({ title: 'a long title that is not short at all ' + i })), ALL)[0].type, 'paternoster');
  assert.deepEqual(M.pickMachine(list('one', 1), ALL), []);
  assert.ok(M.pickMachine(list('many', 60), ['carousel', 'rolodex']).every((x) => ['carousel', 'rolodex'].includes(x.type)), 'only what the page has');
  assert.ok(Object.keys(M.MACHINE).sort().join() === ALL.slice().sort().join(), 'a name and an icon for each of the eleven');
});
t('the plan: one station per list with cards, numbered in order, no machine twice, machines and fixtures both used', () => {
  const lists = [list('a', 86), list('b', 103), list('c', 88), list('empty', 0), list('d', 56), list('e', 22), list('f', 8, () => ({ pic: 'x.png' })), list('g', 5)];
  const P = M.planMuseum(lists, { avail: ALL, curate: D.curate, kinds });
  assert.equal(P.length, 7); assert.deepEqual(P.map((s) => s.no), [1, 2, 3, 4, 5, 6, 7]); assert.ok(!P.some((s) => s.list === 'empty'));
  const ms = P.filter((s) => s.show === 'machine').map((s) => s.type); assert.equal(new Set(ms).size, ms.length);
  assert.ok(ms.length >= 3 && P.some((s) => s.show === 'fixture'));
  assert.ok(P.every((s) => s.icon && s.name && s.why && s.n > 0));
  for (let i = 1; i < P.length; i++) if (P[i].show === 'fixture') assert.ok(kinds[P[i].kind], 'a real fixture');
});
t('without machines on the page the museum is all fixtures; another seed gives another mix; ten stations at most', () => {
  const lists = Array.from({ length: 14 }, (_, i) => list('L' + i, 6 + i * 3));
  const none = M.planMuseum(lists, { avail: [], curate: D.curate, kinds });
  assert.equal(none.length, 10); assert.ok(none.every((s) => s.show === 'fixture'));
  const a = M.planMuseum(lists, { avail: ALL, curate: D.curate, kinds }), b = M.planMuseum(lists, { avail: ALL, curate: D.curate, kinds, seed: 1 });
  assert.notEqual(JSON.stringify(a.map((s) => s.type || s.kind)), JSON.stringify(b.map((s) => s.type || s.kind)));
  assert.equal(JSON.stringify(a), JSON.stringify(M.planMuseum(lists, { avail: ALL, curate: D.curate, kinds })), 'the same plan every time for the same seed');
});
t('a station survives saving: the museum id, its number and the guide post come back from normalize', () => {
  const g = D.normalize({ id: 'g1', kind: 'guide', x: 10.5, y: 44, z: 20.5, rot: 0, w: 1, d: 1, h: 2, label: 'Life Science', list: 'L1', mu: 'mu-1', ms: 3, gx: { no: 3, n: 12, how: '🎡 文字摩天轮' } });
  assert.equal(g.kind, 'guide'); assert.equal(g.mu, 'mu-1'); assert.equal(g.ms, 3); assert.deepEqual(g.gx, { no: 3, n: 12, how: '🎡 文字摩天轮' });
  const s = D.normalize({ id: 's1', kind: 'bookshelf', x: 5, y: 1, z: 5, rot: 1, it: ['L1/a'], mu: 'mu-1', ms: 2 });
  assert.equal(s.mu, 'mu-1'); assert.equal(s.ms, 2); assert.equal(D.normalize({ id: 'p', kind: 'easel', x: 1, y: 1, z: 1 }).mu, undefined);
});
t('machines 4.1: every stop passed is one click', () => {
  const Q = Math.PI / 2;
  assert.equal(MC.stopsCrossed(0, 0.2 * Q, Q), 0); assert.equal(MC.stopsCrossed(0.4 * Q, 0.6 * Q, Q), 1); assert.equal(MC.stopsCrossed(0, 3.2 * Q, Q), 3); assert.equal(MC.stopsCrossed(2, -1, 1), 3);
  assert.equal(MC.VERSION, '4.1');
});
console.log(n + ' passed');
