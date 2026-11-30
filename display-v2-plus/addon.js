/* display-v2-plus — what is added to the 3D studio (display-v2/) when it is opened through display-v2-plus/.
   This file is put into the studio's page by display-v2-plus/index.html; display-v2/ itself is not changed.
   It uses only what the studio already offers to the outside: window.MinestDisplayStudioV2 (its lists, its state,
   mutateState, openNativeHostPod — the pod it opens ec6-board-2 and holo-lab-2 in) and core/schema.js's importV2Config.
     · two keys in the top-right island open the flat views on the studio's own list: 平面展陈 (visual-engine-2/)
       and 卡片列表 (visual-engine/)
     · the flat page gets the list and the scene, and gets them again when either changes while it is open
     · what is selected there is selected here; "用到 3D 工作台" there comes back as one undoable step here */
import { importV2Config } from '../display-v2/core/schema.js';

const PAGES = {
  ve2: { url: new URL('../visual-engine-2/index.html', import.meta.url).href, label: '平面展陈', title: '在平面展厅里看这份内容：展架、全息屏、旋转轨道（Visual Engine V2）' },
  ve1: { url: new URL('../visual-engine/index.html', import.meta.url).href, label: '卡片列表', title: '用 Minest 卡片风格把这份内容看成列表或网格（Visual Engine 0.1）' }
};

function whenStudio(fn, tries = 0) {
  const s = window.MinestDisplayStudioV2;
  if (s && s.activeList && typeof s.openNativeHostPod === 'function') fn(s);
  else if (tries < 400) setTimeout(() => whenStudio(fn, tries + 1), 50);
  else console.warn('[display-v2-plus] the studio did not start; the flat views are not added');
}

whenStudio((studio) => {
  const iframe = document.getElementById('native-host-iframe');
  const island = document.querySelector('.v2-island-tr');
  if (!iframe || !island || document.getElementById('ve-plus-keys')) return;
  let open = null, sent = null;

  /* the keys: the studio's own pill, so they take its look. On a narrow screen the studio's two islands already
     meet, so there the two keys fold into one (▦) that opens them as a small menu under the island. */
  const style = document.createElement('style');
  style.id = 've-plus-style';
  style.textContent = `
    #ve-plus { position: relative; display: inline-flex; align-items: center; }
    #ve-plus-keys { display: inline-flex; gap: 6px; align-items: center; }
    #ve-plus-keys b { font-weight: 700; font-size: 12px; white-space: nowrap; }
    #ve-plus-more { display: none; }
    @media (max-width: 760px) {
      #ve-plus-more { display: inline-flex; }
      #ve-plus-keys { display: none; position: absolute; top: calc(100% + 12px); left: 0; flex-direction: column; align-items: stretch; padding: 8px; border-radius: 16px;
        background: rgba(10, 16, 30, 0.94); border: 1px solid rgba(148, 163, 184, 0.3); box-shadow: 0 14px 34px rgba(0, 0, 0, 0.5); z-index: 40; }
      #ve-plus.is-open #ve-plus-keys { display: flex; }
      #ve-plus-keys .v2-glass-pill { min-height: 44px; justify-content: center; padding: 0 16px; }
      #ve-plus-keys b { font-size: 14px; }
    }`;
  document.head.appendChild(style);
  const wrap = document.createElement('span'); wrap.id = 've-plus';
  const more = document.createElement('button');
  more.type = 'button'; more.id = 've-plus-more'; more.className = 'v2-glass-icon'; more.textContent = '▦'; more.title = '平面视图'; more.setAttribute('aria-label', '平面视图'); more.setAttribute('aria-expanded', 'false');
  const keys = document.createElement('span'); keys.id = 've-plus-keys';
  const fold = (on) => { wrap.classList.toggle('is-open', on); more.setAttribute('aria-expanded', String(on)); };
  more.addEventListener('click', (e) => { e.stopPropagation(); fold(!wrap.classList.contains('is-open')); });
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) fold(false); });
  for (const [id, page] of Object.entries(PAGES)) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'v2-glass-pill'; b.dataset.vePage = id; b.title = page.title; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<b>${page.label}</b>`;
    b.addEventListener('click', () => { fold(false); if (open === id) close(); else show(id); });
    keys.appendChild(b);
  }
  wrap.append(more, keys);
  island.insertBefore(wrap, island.firstChild);

  function paint() { for (const b of keys.children) { const on = b.dataset.vePage === open; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-accent', on); } more.classList.toggle('is-hi', !!open); }
  function show(id) { open = id; sent = null; studio.openNativeHostPod(PAGES[id].url + '?host=display-v2'); paint(); }
  function close() { studio.closeNativeHostPod(); open = null; paint(); }

  function scene() {
    /* plain data only: the studio's list items are frozen objects, its state is its own */
    return JSON.parse(JSON.stringify({ list: { id: studio.activeList.id, title: studio.activeList.title, shortTitle: studio.activeList.shortTitle, items: studio.activeList.items },
      state: studio.getState(), selectedItemId: studio.selectedItemId || null }));
  }
  function send() {
    if (!open || !iframe.contentWindow) return;
    sent = { list: studio.activeList, state: studio.getState() };
    iframe.contentWindow.postMessage({ type: 'minest-ve', op: 'scene', data: scene() }, '*');
  }

  window.addEventListener('message', (e) => {
    const m = e.data;
    if (!open || e.source !== iframe.contentWindow || !m || m.type !== 'minest-ve') return;
    if (m.op === 'ready') send();
    else if (m.op === 'select') { if (studio.activeList.items.some((it) => it.id === m.id)) studio.selectedItemId = m.id; }
    else if (m.op === 'close') close();
    else if (m.op === 'apply' && m.data) {
      try {
        const got = importV2Config({ ...m.data, listId: studio.activeList.id }, studio.availableLists);
        if (got.list.id !== studio.activeList.id) return;
        const paradigm = studio.getState().exhibition?.paradigm, host = studio.getState().exhibition?.hostSystem;
        studio.mutateState('平面视图里的改动', (draft) => {
          draft.appearances = got.state.appearances; draft.displays = got.state.displays;
          draft.exhibition = { ...got.state.exhibition, paradigm: paradigm ?? got.state.exhibition.paradigm, hostSystem: host ?? got.state.exhibition.hostSystem };
        });
        close();
      } catch (err) { console.warn('[display-v2-plus] the look was not applied:', err); }
    }
  });

  /* while a flat view is open: a change of list or scene in the studio goes to it; the studio closing the pod is noticed */
  setInterval(() => {
    if (!open) return;
    if (!studio.nativePodOpen) { open = null; paint(); return; }
    if (sent && (sent.list !== studio.activeList || sent.state !== studio.getState())) send();
  }, 400);

  /* held by another page (the Type Workshop's gallery door): it is asked for the scenes to open — each a V2 JSON, its
     items with it. Each becomes a list of the studio; the last is the one shown. The ✕ key goes back to that page. */
  function openScenes(scenes, from) {
    let last = null;
    for (const raw of scenes) {
      try {
        const stale = studio.availableLists.findIndex((l) => l.id === raw.listId);
        if (stale >= 0) studio.availableLists.splice(stale, 1);              // the same list from an earlier visit: its items may have changed
        const got = importV2Config(raw, studio.availableLists);
        got.list.title = raw.listId; got.list.source = from || 'host';
        studio.availableLists.push(got.list); last = got;
      } catch (err) { console.warn('[display-v2-plus] a scene was not opened:', err); }
    }
    if (last) studio.switchList(last.list.id, last.state);
    const x = document.getElementById('btn-close-host'); if (x) { x.hidden = false; x.title = from ? '返回 ' + from : '返回'; }
    return !!last;
  }
  if (window.parent !== window) {
    window.addEventListener('message', (e) => {
      const m = e.data;
      if (e.source === window.parent && m && m.type === 'minest-ve' && m.op === 'open-scenes' && m.data && Array.isArray(m.data.scenes)) openScenes(m.data.scenes, m.data.from);
    });
    window.parent.postMessage({ type: 'minest-ve', op: 'studio-ready' }, '*');
  }

  window.MinestDisplayV2Plus = { pages: PAGES, show, close, current: () => open, openScenes };
});
