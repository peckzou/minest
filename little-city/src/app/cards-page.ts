// The skill cards on a page of their own (minest; not upstream): school-city/?cards=1 is what My World's 🎒 backpack
// shows in its 技能卡 tab (spatial-home/js/backpack.js). No town is built: only the learner (merged with the one kept
// with the Minest account, ./learner-link.ts) and the card shelf. A card's buttons ask the page around this one to
// open the School City at that skill: { type: 'minest-school', op: 'open', skill }.

import { readJourney } from '@/school/journey';
import { cardShelf } from '@/ui/school/cards/card-shelf';
import { readProgress } from '@/ui/school/progress';
import { linkLearner } from './learner-link';
import { dismissLoader } from './loader';

const CSS = `
.lc-cards-page { position: fixed; inset: 0; z-index: 5; overflow: auto; padding: 12px 12px calc(16px + env(safe-area-inset-bottom));
  box-sizing: border-box; background: linear-gradient(180deg, #5b3a20, #3e2714); -webkit-user-select: none; user-select: none; }
.lc-cards-page > .lc-shelf { max-width: 960px; margin: 0 auto; }
.lc-cards-alone { margin: 0 0 10px; color: #f0d9b0; font: 600 12px/1.4 ui-rounded, "PingFang SC", system-ui, sans-serif; opacity: 0.8; text-align: center; }
`;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export async function cardsPage(asked: Promise<string | null>, lang: 'zh' | 'en'): Promise<void> {
  const store = storage();
  const linked = await linkLearner(asked, store);
  const journey = readJourney(store);
  const progress = readProgress(store);
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  const host = document.createElement('div');
  host.className = 'lc-cards-page';
  host.dataset.ui = 'cards-page';
  document.body.append(host);
  const framed = window.parent !== window;
  const open = (skill: string): void => {
    if (framed) window.parent.postMessage({ type: 'minest-school', op: 'open', skill }, '*');
    else location.href = `${location.pathname}?skill=${encodeURIComponent(skill)}&lang=${lang}`;
  };
  if (!linked) {
    // honest about where the cards come from: without Minest around it, only what this device has played
    const note = document.createElement('p');
    note.className = 'lc-cards-alone';
    note.textContent = lang === 'zh' ? '这里显示的是这台设备上的学习记录' : 'These are the cards collected on this device';
    host.append(note);
  }
  const shelf = cardShelf({
    lang,
    host: document.body,
    journey: () => journey,
    learned: (id) => progress[id]?.done === true,
    play: (_s, k) => open(k.id),
    take: (_s, k) => open(k.id),
    system: (id) => open(id),
  });
  host.append(shelf.el);
  dismissLoader();
}
