// The App Store scenes: what each screenshot shows and how the page is brought there. capture.mjs runs them.
// Each go(page, lang) leaves the page on its scene and may return a note for the log.
export async function prepare(pg) {
  // a clean screen: no toasts or save notes over the picture
  await pg.addStyleTag({ content: '.mn-toast,.glass-toast,#mn-save-warn{display:none!important}' }).catch(() => {});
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

const call = (pg, js) => pg.evaluate(js).then(r => (r == null ? '' : String(r)), e => 'ERR ' + e.message);
const BID = 'board-demo-finals';

export const SCENES = [
  { id: 'diag-home', go: async pg => call(pg, () => JSON.stringify({
    boards: (window.MinestAI && MinestAI.boards && MinestAI.boards().map(b => b.title)) || null,
    layers: [].map.call(document.querySelectorAll('canvas,video'), c => { const r = c.getBoundingClientRect(); const s = getComputedStyle(c); return [c.tagName, c.id, String(c.className).slice(0, 40), c.parentElement && (c.parentElement.id || String(c.parentElement.className).slice(0, 40)), Math.round(r.width) + 'x' + Math.round(r.height), s.position, s.zIndex, s.opacity, s.display]; })
  })) },
  { id: 'u-home', settle: 9000, go: pg => call(pg, () => { MinestUniverse.open({ path: [{ t: 'home' }] }); }) },
  { id: 'u-world', settle: 9000, go: pg => call(pg, b => { MinestUniverse.open({ path: [{ t: 'home' }, { t: 'world', bid: b }] }); }, BID) },
  { id: 'display', settle: 9000, go: pg => call(pg, b => { MinestDisplay.open({ bid: b }); }, BID) },
  { id: 'city', settle: 12000, go: pg => call(pg, b => { MinestCityMode.open(b); }, BID) },
  { id: 'arcade', go: pg => dockApp(pg, '^Study Arcade') },
  { id: 'rings', go: pg => dockApp(pg, '^Activity Rings') },
  { id: 'pet', go: pg => dockApp(pg, '^Pet Raising') },
  { id: 'ai', go: pg => dockApp(pg, 'AI board builder') },
  { id: 'dyn', go: pg => dockApp(pg, '^Dynamic cards') },
  { id: 'know', go: pg => dockApp(pg, '^Knowledge') },
  { id: 'routine', go: pg => dockApp(pg, '^Liquid Routine') },
  { id: 'kanban', go: pg => dockApp(pg, 'iPhone and the desktop') }
];
