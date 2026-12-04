// The App Store scenes: what each screenshot shows and how the page is brought there. capture.mjs runs them.
// Each go(page, lang) leaves the page on its scene and may return a note for the log.
import { DEMO_BOARDS } from './demo.mjs';
const BID = 'board-demo-finals';
export async function prepare(pg, lang) {
  // a clean screen: no toasts or save notes over the picture. The light-effects layer is hidden: with no effect on
  // it is empty, but WebKit on the Linux test machine paints it as static (on a phone it is clear).
  await pg.addStyleTag({ content: '.mn-toast,.glass-toast,#mn-save-warn,.fbfx-layer{display:none!important}' }).catch(() => {});
  return pg.evaluate(([b, lang, ids]) => {
    const out = [];
    try { window.MinestAI.selectBoard(b); out.push('board'); } catch (e) { out.push('board ' + e.message); }
    try { window.MinestKnowledge.set('uv:profile', { name: lang === 'zh' ? '小满' : 'Mia' }); out.push('name'); } catch (e) { out.push('name ' + e.message); }
    // each demo board an island on the sky, as "Make it an island" does (its First steps card already put away)
    try { ids.forEach(id => { if (!window.MinestKnowledge.get('lom:world:' + id)) window.MinestKnowledge.set('lom:world:' + id, { created: Date.now(), templates: {}, from: 'board' }, true); localStorage.setItem('uv:firststeps:' + id, '1'); }); out.push('islands ' + window.MinestKnowledge.keys('lom:world:').length); } catch (e) { out.push('islands ' + e.message); }
    return out.join(' ');
  }, [BID, lang, DEMO_BOARDS]).then(async r => { await pg.waitForTimeout(1200); return r; });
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
  const el = [].filter.call(document.querySelectorAll('body *'), e => { if (!e.offsetWidth || (e.textContent || '').trim() !== t) return false; const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; }).pop();
  if (!el) return 'no ' + t; const r = el.getBoundingClientRect(); el.click(); return 'tapped ' + el.tagName + '.' + el.className + ' @' + Math.round(r.x) + ',' + Math.round(r.y);
}, text);

export const SCENES = [
  { id: '1-islands', settle: 9000, go: pg => call(pg, () => { MinestUniverse.open({ path: [{ t: 'home' }] }); }) },
  { id: '2-world', settle: 9000, go: pg => call(pg, b => { MinestUniverse.open({ path: [{ t: 'home' }] }); setTimeout(() => MinestUniverse.go([{ t: 'home' }, { t: 'world', bid: b }]), 1500); }, BID) },
  { id: '3-cards', go: pg => dockApp(pg, '^(Dynamic cards|动态卡片)') },
  { id: '4-board', settle: 3000, go: async (pg, lang) => tapText(pg, lang === 'zh' ? '今天' : 'Today') },
  { id: '5-arcade', go: pg => dockApp(pg, '^Study Arcade') },
  { id: '6-rings', go: pg => dockApp(pg, '^Activity Rings') },
  { id: '7-pet', settle: 12000, go: pg => dockApp(pg, '^(Pet Raising|宠物养成)') }
];
