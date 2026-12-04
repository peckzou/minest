// minest: the School City's school interiors (school-interiors/, a page of its own beside school-city/): which schools
// can be walked into, where the page is and how its messages are checked. Pure: no DOM (the overlay that opens the
// page over the town is src/ui/school/interior.ts).
//
// To open another school later (e.g. 'lrchs', 'harvard'): write its scene in school-interiors/scenes/<id>.js, list it in
// school-interiors/plan.js (SCENE_FILES and INTERIORS), then add the id here. Nothing else on this side changes.

import type { Slot } from './school-town';

/** The schools whose inside the School City offers (only Mather's primary-school prototype for now). */
export const INTERIORS: readonly string[] = ['mather'];

export const hasInterior = (id: string): boolean => INTERIORS.includes(id);

/** The page's message type (school-interiors/engine.js). */
export const INTERIOR_TYPE = 'minest-interior';

/** The interior page of a school, beside this page: school-city/index.html → school-interiors/index.html.
 * `base` is this page's address (location.href); null when the page is not served over http(s): a file:// page has an
 * opaque origin, so the frame could not talk back and the way out would be lost. */
export function interiorUrl(id: string, lang: 'zh' | 'en', base: string): string | null {
  if (!hasInterior(id)) return null;
  let u: URL;
  try {
    u = new URL('../school-interiors/index.html', base);
  } catch {
    return null;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  u.searchParams.set('school', id);
  u.searchParams.set('lang', lang);
  return u.href;
}

export type InteriorOp = 'hello' | 'ready' | 'poi' | 'skill' | 'leave';
export interface InteriorMessage {
  op: InteriorOp;
  school: string;
  skill?: string;
  space?: string;
  error?: string;
  poi?: string;
}
const OPS: readonly string[] = ['hello', 'ready', 'poi', 'skill', 'leave'];

/** A message is the open frame's only if it comes from that frame's window, at this page's own origin, is of the
 * interiors' type and names the school that is open. Anything else is null (ignored). */
export function interiorMessage(
  e: { origin: string; source: unknown; data: unknown },
  frame: unknown,
  origin: string,
  school: string,
): InteriorMessage | null {
  if (!frame || e.source !== frame || e.origin !== origin || origin === 'null') return null;
  const d = e.data as Record<string, unknown> | null;
  if (!d || typeof d !== 'object' || d.type !== INTERIOR_TYPE) return null;
  if (typeof d.op !== 'string' || !OPS.includes(d.op) || d.school !== school) return null;
  const m: InteriorMessage = { op: d.op as InteriorOp, school };
  for (const k of ['skill', 'space', 'error', 'poi'] as const) if (typeof d[k] === 'string') m[k] = d[k] as string;
  return m;
}

/** Where one stands in front of a school (map columns): on the side of its walk or its door. */
export function frontOf(slot: Slot): { x: number; z: number } {
  const x = slot.x + slot.w / 2;
  if (slot.yard === 'S' || slot.door === 'N') return { x, z: slot.z - 1 };
  return { x, z: slot.z + slot.d + (slot.yard === 'N' || slot.door === 'S' ? 0 : 1) };
}

export const INTERIOR_WORDS = {
  enter: { zh: '走进学校', en: 'Go inside' },
  close: { zh: '回到学校之城', en: 'Back to School City' },
  frame: { zh: '学校里面', en: 'Inside the school' },
} as const;
