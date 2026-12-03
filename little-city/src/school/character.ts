// The learner's character (minest; not upstream): a name and how the figure in the town looks. Chosen once on a
// setup card (src/ui/school/journey/character-sheet.ts), changeable any time. Kept in localStorage under
// 'lc:school:character:v1'; every value is checked against the lists here, so a stored value can never draw
// something the card cannot. Pure: no DOM.

import type { Label } from './framework';

export const CHARACTER_KEY = 'lc:school:character:v1';
export const NAME_MAX = 12;

export type HairStyle = 'short' | 'bob' | 'bun' | 'long' | 'bald';
export type HatStyle = 'none' | 'straw' | 'cap' | 'bobble' | 'helmet';

export interface Character {
  name: string;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  top: string;
  bottom: string;
  dress: boolean;
  hat: HatStyle;
  hatColor: string;
}

export const SKINS = ['#f6d2b4', '#efc29a', '#d9a47a', '#b97f55', '#8d5a3b', '#5f3b27'] as const;
export const HAIRS = ['#2b2320', '#4a3a34', '#7a4b2a', '#c98a3d', '#e8cf8a', '#9a9a9a', '#c0503c', '#5b6bbf'] as const;
export const TOPS = ['#fdfaf3', '#e56b58', '#f2b134', '#7cbf9b', '#6d8ccf', '#9a72c4', '#f4a3bf', '#3a2f2a'] as const;
export const BOTTOMS = ['#5d6f96', '#3a2f2a', '#7a5a3a', '#6f8f5a', '#b04a4a', '#c8b89a'] as const;
export const HAT_COLORS = ['#ffd96e', '#e56b58', '#6d8ccf', '#7cbf9b', '#fdfaf3'] as const;

export const HAIR_STYLES: readonly (Label & { id: HairStyle })[] = [
  { id: 'short', zh: '短发', en: 'Short' },
  { id: 'bob', zh: '齐耳', en: 'Bob' },
  { id: 'bun', zh: '丸子头', en: 'Bun' },
  { id: 'long', zh: '长发', en: 'Long' },
  { id: 'bald', zh: '光头', en: 'Shaved' },
];
export const HATS: readonly (Label & { id: HatStyle; icon: string })[] = [
  { id: 'none', zh: '不戴', en: 'None', icon: '∅' },
  { id: 'cap', zh: '棒球帽', en: 'Cap', icon: '🧢' },
  { id: 'straw', zh: '草帽', en: 'Straw hat', icon: '👒' },
  { id: 'bobble', zh: '毛线帽', en: 'Bobble hat', icon: '🎿' },
  { id: 'helmet', zh: '安全帽', en: 'Helmet', icon: '⛑' },
];

/** The figure as it was before there was a setup card. */
export const DEFAULT_CHARACTER: Character = {
  name: '',
  skin: '#f6d2b4',
  hair: '#4a3a34',
  hairStyle: 'short',
  top: '#fdfaf3',
  bottom: '#5d6f96',
  dress: false,
  hat: 'none',
  hatColor: '#ffd96e',
};

type Store = Pick<Storage, 'getItem' | 'setItem'> | null;

const pick = <T extends string>(v: unknown, list: readonly T[], fallback: T): T => (typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback);

/** A name as it is kept: trimmed, no control characters, at most NAME_MAX characters. */
export function cleanName(v: unknown): string {
  if (typeof v !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return [...v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim()].slice(0, NAME_MAX).join('');
}

/** Any value made into a character that the card can show (unknown fields fall back to the default). */
export function cleanCharacter(v: unknown): Character {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const d = DEFAULT_CHARACTER;
  return {
    name: cleanName(o.name),
    skin: pick(o.skin, SKINS, d.skin),
    hair: pick(o.hair, HAIRS, d.hair),
    hairStyle: pick(o.hairStyle, HAIR_STYLES.map((h) => h.id), d.hairStyle),
    top: pick(o.top, TOPS, d.top),
    bottom: pick(o.bottom, BOTTOMS, d.bottom),
    dress: o.dress === true,
    hat: pick(o.hat, HATS.map((h) => h.id), d.hat),
    hatColor: pick(o.hatColor, HAT_COLORS, d.hatColor),
  };
}

/** The saved character, or null if the player has not made one yet. */
export function readCharacter(store: Store): Character | null {
  try {
    const raw = store?.getItem(CHARACTER_KEY);
    if (!raw) return null;
    return cleanCharacter(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeCharacter(store: Store, c: Character): void {
  try {
    store?.setItem(CHARACTER_KEY, JSON.stringify(cleanCharacter(c)));
  } catch {
    // A full or blocked store: the look lasts for this visit only.
  }
}
