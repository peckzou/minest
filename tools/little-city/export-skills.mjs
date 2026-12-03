// school-city/skills.json (minest): every School City skill by name, domain and strand, for pages that do not run the
// School City itself — My World's Holo Lab 知识星图 (spatial-home/js/holo-lab.js) draws the cards a learner collected.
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

const strand = new Map(F.STRANDS.map((s) => [s.id, s]));
const out = {
  v: 1,
  domains: F.DOMAINS.map((d) => ({ id: d.id, zh: d.zh, en: d.en, icon: d.icon })),
  skills: S.ALL_SKILLS.map(({ skill, school }) => {
    const e = F.frameworkOf(skill.id);
    const st = e ? strand.get(e.strand) : null;
    return { id: skill.id, zh: skill.name, en: I.tr(skill.name, 'en'), icon: skill.icon, school: school.name, d: e?.domain ?? '', s: st ? st.zh : '', se: st ? st.en : '' };
  }),
};
fs.writeFileSync(path.join(OUT, 'skills.json'), JSON.stringify(out) + '\n');
console.log(`export-skills: ${out.skills.length} skills -> ${path.relative(process.cwd(), path.join(OUT, 'skills.json'))}`);
