// The card shelf of the learner's backpack (minest): all the skill cards, by domain (the gems on top), then strand,
// with a filter for collected or not. A card collected (won once) is in colour with its stars; one not yet is drawn
// in pencil. Tapping a card opens the big card (./skill-card.ts).

import { DOMAINS, GRADE_BANDS, STRANDS, frameworkOf, type Domain, type Strand } from '@/school/framework';
import { type Journey } from '@/school/journey';
import { ALL_SKILLS, MAX_STARS, ladder, starsAll, starsOf, strandsOf } from '@/school/skill-system';
import type { School, Skill } from '@/school/schools';
import { el } from '../../dom';
import { DOMAIN_COLOR } from '../journey/skill-compass';
import { lighten } from './art';
import { bandName, cardData, miniCard, openBigCard, type BigCard, type CardData } from './skill-card';

export interface ShelfDeps {
  lang: 'zh' | 'en';
  /** Where the big card opens (over the whole page). */
  host: HTMLElement;
  journey(): Journey;
  learned(skillId: string): boolean;
  play(s: School, k: Skill): void;
  take(s: School, k: Skill): void;
  system(skillId: string): void;
}

export interface Shelf {
  readonly el: HTMLElement;
  refresh(): void;
  /** Opens one skill's card (from outside: a result screen's "see the card"). */
  open(skillId: string): void;
  close(): void;
}

const W = {
  all: { zh: '全部', en: 'All' },
  got: { zh: '已收集', en: 'Collected' },
  notYet: { zh: '未收集', en: 'Not yet' },
  cards: { zh: '张卡', en: 'cards' },
  three: { zh: '张 ★★★', en: '×★★★' },
  none: { zh: '这里还没有卡', en: 'No cards here yet' },
  allStrands: { zh: '全部分支', en: 'All strands' },
} as const;

type Filter = 'all' | 'got' | 'not';

export function cardShelf(d: ShelfDeps): Shelf {
  const L = d.lang;
  const w = (k: keyof typeof W): string => W[k][L];
  let domain: Domain | 'all' = 'all';
  let strand: Strand | 'all' = 'all';
  let filter: Filter = 'all';
  let big: BigCard | null = null;

  const root = el('div', { class: 'lc-shelf', attrs: { 'data-ui': 'card-shelf' } });
  const summary = el('div', { class: 'lc-shelf-sum' });
  const gems = el('div', { class: 'lc-shelf-gems', attrs: { role: 'tablist' } });
  const strands = el('div', { class: 'lc-shelf-strands' });
  const filters = el('div', { class: 'lc-shelf-filter', attrs: { role: 'radiogroup' } });
  const grid = el('div', { class: 'lc-shelf-grid' });
  root.append(summary, gems, strands, filters, grid);

  let stars = new Map<string, number>();
  const starOf = (id: string): number => starsOf(stars, id, d.learned(id));
  const all = (): CardData[] => ALL_SKILLS.map(({ skill, school }) => cardData(skill, school, starOf(skill.id)));
  const ordered = (list: CardData[]): CardData[] => {
    // the order of the system: domain, strand ladder (grade band, school), then anything unmapped
    const rank = new Map<string, number>();
    let n = 0;
    for (const dm of DOMAINS) for (const st of strandsOf(dm.id)) for (const r of ladder(st)) rank.set(r.skill.id, n++);
    return [...list].sort((a, b) => (rank.get(a.skill.id) ?? 9999) - (rank.get(b.skill.id) ?? 9999));
  };

  function shown(): CardData[] {
    return ordered(all()).filter((c) => {
      const e = c.entry;
      if (domain !== 'all' && e?.domain !== domain) return false;
      if (strand !== 'all' && e?.strand !== strand) return false;
      if (filter === 'got' && c.stars === 0) return false;
      if (filter === 'not' && c.stars > 0) return false;
      return true;
    });
  }

  function render(): void {
    stars = starsAll(d.journey());
    const every = all();
    const got = every.filter((c) => c.stars > 0).length;
    const st = every.reduce((s, c) => s + c.stars, 0);
    const three = every.filter((c) => c.stars === MAX_STARS).length;
    summary.replaceChildren(
      el('span', { class: 'lc-shelf-big', text: `🃏 ${got}` }),
      el('span', { text: `/ ${every.length} ${w('cards')}` }),
      el('span', { class: 'lc-shelf-dot' }),
      el('span', { class: 'lc-shelf-big', text: `★ ${st}` }),
      el('span', { text: `/ ${every.length * MAX_STARS}` }),
      el('span', { class: 'lc-shelf-dot' }),
      el('span', { text: `${three} ${w('three')}` }),
    );
    // the gems: all, then one per domain with how many are collected
    const gem = (id: Domain | 'all', icon: string, name: string, color: string, n: number, of: number): HTMLElement =>
      el('button', {
        class: 'lc-shelf-gem',
        attrs: { type: 'button', role: 'tab', 'aria-selected': String(domain === id), 'data-domain-gem': id, style: `--c:${color};--tint:${lighten(color, 0.7)};--p:${of ? (n / of) * 100 : 0}%` },
        on: { click: () => ((domain = id), (strand = 'all'), render()) },
      }, [el('i', { text: icon }), el('b', { text: name }), el('small', { text: `${n}/${of}` })]);
    gems.replaceChildren(
      gem('all', '🃏', w('all'), '#c99764', got, every.length),
      ...DOMAINS.map((dm) => {
        const mine = every.filter((c) => c.entry?.domain === dm.id);
        return gem(dm.id, dm.icon, dm[L], DOMAIN_COLOR[dm.id], mine.filter((c) => c.stars > 0).length, mine.length);
      }),
    );
    // the strands of the chosen domain
    if (domain === 'all') strands.replaceChildren();
    else {
      const chipOf = (id: Strand | 'all', name: string): HTMLElement =>
        el('button', { class: 'lc-shelf-chip', attrs: { type: 'button', 'aria-pressed': String(strand === id), 'data-strand-chip': id }, text: name, on: { click: () => ((strand = id), render()) } });
      strands.replaceChildren(chipOf('all', w('allStrands')), ...STRANDS.filter((s) => s.domain === domain && strandsOf(domain as Domain).includes(s.id)).map((s) => chipOf(s.id, s[L])));
    }
    strands.style.setProperty('--c', domain === 'all' ? '#c99764' : DOMAIN_COLOR[domain]);
    const fb = (id: Filter, name: string): HTMLElement =>
      el('button', { class: 'lc-shelf-f', attrs: { type: 'button', role: 'radio', 'aria-checked': String(filter === id), 'data-filter': id }, text: name, on: { click: () => ((filter = id), render()) } });
    filters.replaceChildren(fb('all', w('all')), fb('got', w('got')), fb('not', w('notYet')));
    // the cards, in sections: by domain when all are shown, else by grade band
    const list = shown();
    const open = (card: HTMLElement, c: CardData): void => {
      big?.close();
      big = openBigCard(d.host, list, list.indexOf(c), L, {
        play: (x) => (big?.close(), d.play(x.school, x.skill)),
        take: (x) => (big?.close(), d.take(x.school, x.skill)),
        system: (x) => (big?.close(), d.system(x.skill.id)),
      }, card.getBoundingClientRect(), () => (big = null));
    };
    const section = (title: string, color: string, cards: CardData[]): HTMLElement =>
      el('section', { class: 'lc-shelf-sec', attrs: { style: `--c:${color}` } }, [
        el('h4', { class: 'lc-shelf-h' }, [el('span', { text: title }), el('small', { text: `${cards.filter((c) => c.stars > 0).length}/${cards.length}` })]),
        el('div', { class: 'lc-shelf-cards' }, cards.map((c) => miniCard(c, L, (card) => open(card, c)))),
      ]);
    const secs: HTMLElement[] = [];
    if (domain === 'all') {
      for (const dm of DOMAINS) {
        const cs = list.filter((c) => c.entry?.domain === dm.id);
        if (cs.length) secs.push(section(`${dm.icon} ${dm[L]}`, DOMAIN_COLOR[dm.id], cs));
      }
    } else {
      for (const b of GRADE_BANDS) {
        const cs = list.filter((c) => c.entry?.gradeBand === b);
        if (cs.length) secs.push(section(bandName(b, L), DOMAIN_COLOR[domain], cs));
      }
    }
    grid.replaceChildren(...(secs.length ? secs : [el('p', { class: 'lc-shelf-none', text: w('none') })]));
  }

  render();
  return {
    el: root,
    refresh: render,
    open(skillId) {
      const e = frameworkOf(skillId);
      if (e) ((domain = e.domain), (strand = 'all'), (filter = 'all'));
      render();
      const list = shown();
      const at = list.findIndex((c) => c.skill.id === skillId);
      if (at < 0) return;
      const card = grid.querySelector<HTMLElement>(`[data-skill="${skillId}"]`);
      card?.scrollIntoView({ block: 'center' });
      big?.close();
      big = openBigCard(d.host, list, at, L, {
        play: (x) => (big?.close(), d.play(x.school, x.skill)),
        take: (x) => (big?.close(), d.take(x.school, x.skill)),
        system: (x) => (big?.close(), d.system(x.skill.id)),
      }, card?.getBoundingClientRect(), () => (big = null));
    },
    close() {
      big?.close();
    },
  };
}
