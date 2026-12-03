// The App Store scenes: what each screenshot shows and how the page is brought there. capture.mjs runs them.
// Each go(page, lang) leaves the page on its scene and may return a note for the log.
export async function prepare(pg) {
  // a clean screen: no save warnings, toasts or update banners over the picture
  await pg.addStyleTag({ content: '.mn-toast,.toast,#mn-save-warn,.mn-save-indicator,.mn-ugc-banner{display:none!important}' }).catch(() => {});
}

const dockApp = (pg, re) => pg.evaluate(src => {
  const rx = new RegExp(src, 'i');
  const b = [].find.call(document.querySelectorAll('.mn-bdock .mn-bapp'), x => rx.test(x.getAttribute('aria-label') || x.title || ''));
  if (!b) return false; b.click(); return true;
}, re.source);

export const SCENES = [
  { id: '01-myworld', settle: 4000, go: async pg => { await dockApp(pg, /^My World/); await pg.waitForTimeout(1200); await dockApp(pg, /^My World/); await pg.waitForTimeout(5000); } },
];
