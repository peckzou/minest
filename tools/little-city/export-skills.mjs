// school-city/skills.json (minest): every School City skill card as knowledge, for pages that do not run the School City
// itself — the Cognitive Toolkit's five cards and My World's Holo Lab 知识星图 (both read it through
// tools/knowledge/skill-knowledge.js; spatial-home/js/holo-lab.js reads the v1 fields too). Per skill: its domain, strand,
// grade band and lesson (zh + en), its place in the Compass taxonomy (tools/knowledge/skill-places.json, by strand), the
// rungs before and after it on its strand's ladder, the three thinking models (tools/toolkit/data/models.json) whose
// fits.places come nearest to that place, and a poster thumbnail: the card art frozen at its poster frame, one static SVG
// a skill in school-city/skill-thumbs/<id>.svg (kept out of the JSON: together they are about 1.4 MB).
// Reads the built modules, so build-static.mjs runs it last:  node tools/little-city/export-skills.mjs [<out dir>]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const OUT = path.resolve(process.argv[2] ?? path.join(repo, 'school-city'));
const mod = (p) => import(pathToFileURL(path.join(OUT, p)).href);
const S = await mod('src/school/skill-system.js');
const F = await mod('src/school/framework.js');
const I = await mod('src/school/i18n-en.js');
const A = await mod('src/ui/school/cards/art.js');
const { DOMAIN_COLOR } = await mod('src/ui/school/journey/skill-compass.js');
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(repo, p), 'utf8'));
const TAX = readJson('tools/compass/taxonomy.json').nodes;
const PLACES = readJson('tools/knowledge/skill-places.json').strands;
const MODELS = readJson('tools/toolkit/data/models.json').models;
const ZH = readJson('tools/toolkit/i18n/zh.json').strings;
const fail = (m) => { console.error('export-skills: ' + m); process.exit(1); };

// ---- the strand -> place table, checked against the taxonomy ----
const node = new Map(TAX.map((n) => [n.id, n]));
for (const s of F.STRANDS) {
  const p = PLACES[s.id];
  if (!p || !node.has(p.place)) fail(`strand ${s.id}: no place, or a place not in tools/compass/taxonomy.json`);
  for (const r of p.related ?? []) if (!node.has(r)) fail(`strand ${s.id}: related place ${r} is not in the taxonomy`);
}
for (const id of Object.keys(PLACES)) if (!F.STRANDS.some((s) => s.id === id)) fail(`skill-places.json: ${id} is not a strand`);

// ---- thinking models by data: how near a model's fits.places come to the skill's place ----
const top = (id) => id.split('.')[0];
const isUnder = (a, b) => b.startsWith(a + '.');               // b is below a
function nearness(p, q) {                                        // model place p, skill place q
  if (p === q) return 3;
  if (isUnder(p, q) || isUnder(q, p)) return 2;
  if (p !== '*' && top(p) === top(q)) return 1;
  return 0;
}
// a fits.word is found in the skill's text: Chinese as it is, Latin words only whole ('then' is not in 'there')
const wordRe = (w) => new RegExp('(^|[^a-z])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])');
const wordHits = (m, text) => (m.fits?.words ?? []).filter((w) => {
  w = String(w || '').toLowerCase();
  return w && (/[a-z]/.test(w) ? wordRe(w).test(text) : text.includes(w));
}).length;
// Ranked by, in this order (each only breaks ties of the one before):
//   1. nearness of the model's best fits.place: 3 the skill's place itself, 2 a place above or below it, 1 the same
//      top-level; the strand's k-th related place counts 0.5 + 0.1·k less (first related 2.5 / 1.5 / 0.5);
//   2. fits.words found in the skill's own name and strand (zh + en; the lesson is left out: its story words, 'then',
//      'next', 'like', matched argument models to fraction cards);
//   3. the model's angle is one the strand's activities ask for (skill-places.json 'angles');
//   4. how early the matching place stands in the model's own list, then models.json order.
// Only models with nearness >= 1 are kept; the best three. So an exact model always beats an ancestor/descendant one.
function modelsFor(place, related, angles, text) {
  const ranked = MODELS.map((m, i) => {
    let near = 0, k0 = 99;
    (m.fits?.places ?? []).forEach((p, k) => {
      const x = Math.max(nearness(p, place), ...related.map((r, j) => nearness(p, r) - 0.5 - 0.1 * j));
      if (x > near) { near = x; k0 = k; }
    });
    return { id: m.id, near, hits: wordHits(m, text), angle: angles.includes(m.angle) ? 1 : 0, k: k0, i };
  }).filter((x) => x.near >= 1);
  ranked.sort((a, b) => b.near - a.near || b.hits - a.hits || b.angle - a.angle || a.k - b.k || a.i - b.i);
  return ranked.slice(0, 3);
}

// ---- the poster: the card art held at its poster frame (SMIL values sampled at that time, no animation left) ----
const bez = (x1, y1, x2, y2, x) => {
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 30; i++) { t = (lo + hi) / 2; const bx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t; if (bx < x) lo = t; else hi = t; }
  return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
};
const nums = (s) => s.trim().split(/[\s,]+/).map(Number);
function valueAt(attrs, p) {
  const get = (k) => (new RegExp(` ${k}="([^"]*)"`).exec(attrs) || [])[1];
  const vals = get('values').split(';'), kt = get('keyTimes').split(';').map(Number), mode = get('calcMode') || 'linear';
  if (mode === 'discrete') { let j = 0; for (let k = 0; k < kt.length; k++) if (p >= kt[k]) j = k; return vals[j]; }
  const spl = (get('keySplines') || '').split(';').filter(Boolean).map(nums);
  let i = 0; while (i < kt.length - 2 && p >= kt[i + 1]) i++;
  const span = kt[i + 1] - kt[i]; let u = span > 0 ? Math.min(1, Math.max(0, (p - kt[i]) / span)) : 1;
  if (mode === 'spline' && spl[i]) u = bez(...spl[i], u);
  const a = nums(vals[i]), b = nums(vals[i + 1]);
  if (a.some(Number.isNaN) || b.some(Number.isNaN) || a.length !== b.length) return u < 1 ? vals[i] : vals[i + 1];
  return a.map((x, k) => +(x + (b[k] - x) * u).toFixed(3)).join(' ');
}
// a point a fraction u of the way along a polyline path (M x y L x y … [Z]), paced by length like animateMotion
function pointOn(d, u) {
  const pts = [...d.matchAll(/[ML]\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);
  if (!pts.length || /[^MLZ\d\s.,-]/.test(d)) return null;
  if (/Z\s*$/.test(d)) pts.push(pts[0]);
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let left = (Number.isFinite(u) ? u : 0) * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? Math.min(1, left / seg[i]) : 0;
      return `${+(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k).toFixed(2)},${+(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k).toFixed(2)}`;
    }
    left -= seg[i];
  }
  return `${pts[0][0]},${pts[0][1]}`;
}
function poster(svg, t) {
  // the art's font-family list quotes its names with " inside a "-quoted attribute (ink-art.ts FONT_ART): fix it here so
  // the file is well-formed XML (an <img> refuses it otherwise)
  svg = svg.replace(/font-family="([^>]*?)" stroke-linecap/, (a, f) => 'font-family="' + f.replace(/"/g, "'") + '" stroke-linecap');
  const out = svg.replace(/<(animate|animateTransform)( [^>]*?)\/>/g, (all, tag, attrs) => {
    const T = parseFloat((/ dur="([\d.]+)s"/.exec(attrs) || [])[1]);
    if (!(T > 0) || !/ values="/.test(attrs) || !/ keyTimes="/.test(attrs)) return '';
    const v = valueAt(attrs, (((t % T) + T) % T) / T);
    const keep = (attrs.match(/ (attributeName|type)="[^"]*"/g) || []).join('');
    return `<${tag}${keep} values="${v}" dur="1s" fill="freeze"/>`;
  }).replace(/<animateMotion( [^>]*?)\/>/g, (all, attrs) => {      // the current dots: held where the poster frame has them
    const get = (k) => (new RegExp(` ${k}="([^"]*)"`).exec(attrs) || [])[1];
    const at = pointOn(get('path') || '', (((t - parseFloat(get('begin') || '0')) % parseFloat(get('dur'))) + parseFloat(get('dur'))) % parseFloat(get('dur')) / parseFloat(get('dur')));
    return at ? `<animateMotion values="${at}" dur="1s" fill="freeze"/>` : '';
  }).replace('class="lc-art-svg"', 'class="lc-art-svg lc-art-poster"');
  if (/repeatCount="indefinite"|<set /.test(out)) fail('poster: an animation was left in the thumbnail');
  return out;
}

// ---- the table ----
const strand = new Map(F.STRANDS.map((s) => [s.id, s]));
const ladders = new Map(F.STRANDS.map((s) => [s.id, S.ladder(s.id).map((r) => r.skill.id)]));
const usedModels = new Set(), usedPlaces = new Set();
const THUMBS = path.join(OUT, 'skill-thumbs');
fs.rmSync(THUMBS, { recursive: true, force: true });
fs.mkdirSync(THUMBS, { recursive: true });
let thumbBytes = 0;

const skills = S.ALL_SKILLS.map(({ skill, school }) => {
  const e = F.frameworkOf(skill.id);
  if (!e) fail(`skill ${skill.id} has no framework row`);
  const st = strand.get(e.strand), pl = PLACES[e.strand];
  const l = ladders.get(e.strand), n = l.indexOf(skill.id);
  const en = I.tr(skill.name, 'en'), lessonEn = I.tr(skill.lesson ?? '', 'en');
  const text = [skill.name, en, st.zh, st.en].join(' ').toLowerCase();
  const models = modelsFor(pl.place, pl.related ?? [], pl.angles ?? [], text);
  if (!models.length) fail(`skill ${skill.id}: no thinking model fits its place ${pl.place}`);
  models.forEach((m) => usedModels.add(m.id));
  [pl.place, ...(pl.related ?? [])].forEach((p) => usedPlaces.add(p));
  const art = A.artOf(skill, DOMAIN_COLOR[e.domain] ?? '#c9c0b3', 'zh');
  const svg = poster(art.svg, art.poster);
  fs.writeFileSync(path.join(THUMBS, skill.id + '.svg'), svg + '\n');
  thumbBytes += svg.length + 1;
  return {
    // v1 fields (spatial-home/js/holo-lab.js)
    id: skill.id, zh: skill.name, en, icon: skill.icon, school: school.name, d: e.domain, s: st.zh, se: st.en,
    // v2
    st: e.strand, g: e.gradeBand, n, prev: l[n - 1] ?? null, next: l[n + 1] ?? null,
    sc: school.id, sce: school.en ?? '', lz: skill.lesson ?? '', le: lessonEn, kind: skill.activity?.kind ?? '',
    place: pl.place, models: models.map((m) => m.id), th: 'skill-thumbs/' + skill.id + '.svg',
  };
});

const placeOf = (id) => { const x = node.get(id); return { id, zh: x.name, en: x.en, parent: x.parent ?? null }; };
// every place used, with its ancestors, so a page can show the path without the taxonomy
const places = new Set();
for (const p of usedPlaces) { let x = p; while (x) { places.add(x); x = node.get(x).parent ?? null; } }

const out = {
  v: 2,
  format: 'minest.school-skills/2',
  domains: F.DOMAINS.map((d) => ({ id: d.id, zh: d.zh, en: d.en, icon: d.icon, color: DOMAIN_COLOR[d.id] ?? '#c9c0b3' })),
  bands: [...F.GRADE_BANDS],
  strands: F.STRANDS.map((s) => ({ id: s.id, d: s.domain, zh: s.zh, en: s.en, place: PLACES[s.id].place, related: PLACES[s.id].related ?? [], angles: PLACES[s.id].angles ?? [], ladder: ladders.get(s.id) })),
  places: TAX.filter((x) => places.has(x.id)).map((x) => placeOf(x.id)),
  models: MODELS.filter((m) => usedModels.has(m.id)).map((m) => ({ id: m.id, en: m.title, zh: ZH[m.title] ?? m.title, angle: m.angle, places: m.fits?.places ?? [] })),
  skills,
};
const json = JSON.stringify(out) + '\n';
if (json.length > 400 * 1024) fail(`skills.json is ${json.length} bytes, over the 400 KB budget`);
fs.writeFileSync(path.join(OUT, 'skills.json'), json);
console.log(`export-skills: ${skills.length} skills, ${out.strands.length} strands, ${out.models.length} models, ${out.places.length} places -> ${path.relative(process.cwd(), path.join(OUT, 'skills.json'))} (${json.length} bytes) + ${skills.length} thumbnails (${thumbBytes} bytes)`);
