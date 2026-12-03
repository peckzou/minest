// The town compass (minest; not upstream): a round compass in the corner that turns with the view (the builder's
// camera, or the eye while flying), with a needle to the target school (the story's chapter, or a rung picked on the
// skill compass) and how far it is. Tap the face to be taken there; the wings key takes off (fly mode, F).

import { el } from '../../dom';

const W = {
  take: { zh: '带我去', en: 'Take me there' },
  fly: { zh: '飞行（F）', en: 'Fly (F)' },
  flying: { zh: '飞行中：靠近学校按 E 降落', en: 'Flying: near a school, press E to land' },
  cells: { zh: '格', en: 'cells' },
  none: { zh: '没有目标：在技能罗盘里选一个', en: 'No target: pick one on the skill compass' },
  here: { zh: '到了', en: 'Here' },
  compass: { zh: '罗盘', en: 'Compass' },
} as const;

export interface NavTarget {
  x: number;
  z: number;
  icon: string;
  name: string;
}

export interface NavCompass {
  readonly el: HTMLElement;
  /** Once a frame: the view's yaw (degrees, 0 looks north, 90 looks west), where the player is, the target. */
  update(yaw: number, from: { x: number; z: number } | null, target: NavTarget | null, flying: boolean): void;
}

/** Bearing (degrees clockwise from north, which is −z) from one map point to another. */
export function bearing(from: { x: number; z: number }, to: { x: number; z: number }): number {
  const b = (Math.atan2(to.x - from.x, -(to.z - from.z)) * 180) / Math.PI;
  return (b + 360) % 360;
}

export function createNavCompass(host: HTMLElement, lang: 'zh' | 'en', on: { take(): void; fly(): void }): NavCompass {
  const w = (k: keyof typeof W): string => W[k][lang];
  const SVG = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML =
    '<circle cx="50" cy="50" r="47" class="lc-nc-face"/>' +
    '<g class="lc-nc-rose">' +
    [...Array(24).keys()].map((i) => `<line x1="50" y1="5" x2="50" y2="${i % 6 === 0 ? 13 : 9}" transform="rotate(${i * 15} 50 50)" class="lc-nc-tick"/>`).join('') +
    '<text x="50" y="24" class="lc-nc-n">N</text><text x="79" y="54" class="lc-nc-l">E</text><text x="50" y="84" class="lc-nc-l">S</text><text x="21" y="54" class="lc-nc-l">W</text>' +
    '</g>' +
    '<g class="lc-nc-needle"><path d="M50 14 L57 50 L50 46 L43 50 Z" class="lc-nc-tip"/><path d="M50 86 L57 50 L50 54 L43 50 Z" class="lc-nc-tail"/></g>' +
    '<circle cx="50" cy="50" r="4" class="lc-nc-pin"/>';
  const rose = svg.querySelector('.lc-nc-rose') as SVGGElement;
  const needle = svg.querySelector('.lc-nc-needle') as SVGGElement;
  const face = el('button', { class: 'lc-nc-face-btn', attrs: { type: 'button', 'data-ui': 'nav-compass', 'aria-label': w('compass') }, on: { click: () => on.take() } }, [svg as unknown as HTMLElement]);
  const label = el('div', { class: 'lc-nc-label', attrs: { 'aria-live': 'polite' } });
  const flyBtn = el('button', { class: 'lc-btn lc-nc-fly', text: '🕊', attrs: { type: 'button', 'data-ui': 'nav-fly', title: w('fly'), 'aria-label': w('fly') }, on: { click: () => on.fly() } });
  const root = el('div', { class: 'lc-nc', attrs: { 'data-ui': 'nav' } }, [face, label, flyBtn]);
  host.append(root);

  let lastText = '';
  let lastRose = NaN, lastNeedle = NaN;
  return {
    el: root,
    update(yaw, from, target, flying) {
      root.toggleAttribute('data-flying', flying);
      const r = Math.round(yaw * 2) / 2;
      if (r !== lastRose) {
        lastRose = r;
        rose.setAttribute('transform', `rotate(${r} 50 50)`);
      }
      let text: string;
      if (target && from) {
        const dist = Math.hypot(target.x - from.x, target.z - from.z);
        const b = Math.round((bearing(from, target) + yaw) * 2) / 2;
        if (b !== lastNeedle) {
          lastNeedle = b;
          needle.setAttribute('transform', `rotate(${b} 50 50)`);
        }
        needle.removeAttribute('display');
        text = `${target.icon} ${target.name} · ${dist < 4 ? w('here') : `${Math.round(dist)} ${w('cells')}`}`;
        face.title = `${w('take')}: ${target.name}`;
      } else {
        needle.setAttribute('display', 'none');
        text = w('none');
        face.title = w('none');
      }
      if (flying) text = `${text}\n${w('flying')}`;
      if (text !== lastText) {
        lastText = text;
        label.textContent = text;
      }
    },
  };
}
