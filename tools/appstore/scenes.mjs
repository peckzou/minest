// The App Store scenes: what each screenshot shows and how the page is brought there. capture.mjs runs them.
// Each go(page, lang) leaves the page on its scene and may return a note for the log.
const BID = 'board-demo-finals';
export async function prepare(pg, lang) {
  // a clean screen: no toasts or save notes over the picture. The light-effects layer is hidden: with no effect on
  // it is empty, but WebKit on the Linux test machine paints it as static (on a phone it is clear).
  await pg.addStyleTag({ content: '.mn-toast,.glass-toast,#mn-save-warn,.fbfx-layer{display:none!important}' }).catch(() => {});
  return pg.evaluate(([b, lang]) => {
    const out = [];
    try { window.MinestAI.selectBoard(b); out.push('board'); } catch (e) { out.push('board ' + e.message); }
    try { window.MinestKnowledge.set('uv:profile', { name: lang === 'zh' ? '小满' : 'Mia' }); out.push('name'); } catch (e) { out.push('name ' + e.message); }
    return out.join(' ');
  }, [BID, lang]).then(async r => { await pg.waitForTimeout(1200); return r; });
}

// a Dock app by its label (the first press may only select it, as a person's would)
export async function dockApp(pg, src) {
  const tap = () => pg.evaluate(s => {
    const rx = new RegExp(s, 'i');
    const b = [].find.call(document.querySelectorAll('.mn-bdock .mn-bapp'), x => rx.test(x.getAttribute('aria-label') || x.title || ''));
    if (!b) return false; b.click(); return true;
  }, src);
  if (!(await tap())) return 'no dock app ' + src;
  await pg.waitForTimeout(1500);
  if (await pg.evaluate(() => !!document.querySelector('.mn-bdock .mn-bapp.mn-pill-active'))) await tap();
  await pg.waitForTimeout(5000);
  return '';
}
const call = (pg, js, a) => pg.evaluate(js, a).then(r => (r == null ? '' : String(r)), e => 'ERR ' + e.message);
// press the element whose own text is exactly this (an island's sign, a button)
const tapText = (pg, text) => pg.evaluate(t => {
  const el = [].filter.call(document.querySelectorAll('body *'), e => e.offsetWidth && (e.textContent || '').trim() === t).pop();
  if (!el) return 'no ' + t; const r = el.getBoundingClientRect(); el.click(); return 'tapped ' + el.tagName + '.' + el.className + ' @' + Math.round(r.x) + ',' + Math.round(r.y);
}, text);

export const SCENES = [
  { id: 'board', go: async () => '' },
  { id: 'u-home', settle: 9000, go: pg => call(pg, () => { MinestUniverse.open({ path: [{ t: 'home' }] }); }) },
  { id: 'u-island', settle: 9000, go: async pg => { await call(pg, () => { MinestUniverse.open({ path: [{ t: 'home' }] }); }); await pg.waitForTimeout(7000); const a = await tapText(pg, 'School City'); await pg.waitForTimeout(1500); const b = await tapText(pg, 'School City'); return a + ' / ' + b + ' / ' + (await call(pg, () => document.querySelector('[data-world]') ? [].map.call(document.querySelectorAll('[data-world]'), e => e.getAttribute('data-world')).join(',') : 'no data-world')); } },
  { id: 'u-world', settle: 9000, go: pg => call(pg, b => { MinestUniverse.go([{ t: 'home' }, { t: 'world', bid: b }]); return MinestUniverse.path && JSON.stringify(MinestUniverse.path()); }, BID) },
  { id: 'kanban', settle: 4000, go: pg => dockApp(pg, 'iPhone and the desktop') },
  { id: 'arcade', go: pg => dockApp(pg, '^Study Arcade') },
  { id: 'rings', go: pg => dockApp(pg, '^Activity Rings') },
  { id: 'pet', go: pg => dockApp(pg, '^Pet Raising') },
  { id: 'ai', go: pg => dockApp(pg, 'AI board builder') },
  { id: 'cards', go: pg => dockApp(pg, '^Dynamic cards') }
];
