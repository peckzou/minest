// The learner, across devices (minest; not upstream Little City). Inside Minest the School City runs in a frame and
// keeps its learner in that frame's own localStorage, which no other device sees. Minest (tools/city-mode/city-mode.js)
// keeps one copy of the learner with the signed-in account (MinestKnowledge 'uv:school:learner', synced with the rest
// of My World); this module is what goes back and forth: a bundle of the four things that make the learner —
//
//   j  the journey (src/school/journey.ts), compacted: events that are evidence or that the views need
//   p  what is learned (src/ui/school/progress.ts): { id: { done, tries } }
//   f  the Places found (src/school/places.ts)
//   c  the character (src/school/character.ts), with ct: when it was last changed here
//
// Two copies are merged, never one put over the other: journey events by when and what they were, learned by "done on
// either", Places by union, the character by the newer change. So a device that was offline adds what it did and loses
// nothing. Pure: no DOM, only the Storage it is given, so it runs in Node tests.

import { JOURNEY_KEY, MAX_EVENTS, readJourney, writeJourney, type EventType, type JEvent, type Journey } from './journey';
import { CHARACTER_KEY, cleanCharacter, type Character } from './character';
import { PLACES_KEY } from './places';

type Store = Pick<Storage, 'getItem' | 'setItem'> | null;

export const SCHOOL_PROGRESS_KEY = 'lc:school:v2';
/** When the character was last changed on this device, and what it was then (to see a change made since). */
export const SYNC_META_KEY = 'lc:school:sync:v1';
/** The bundle stays under this many characters (the size a town may be in My World's store). */
export const BUNDLE_LIMIT = 60000;

const TYPES: readonly EventType[] = ['skill.open', 'hint.open', 'activity.miss', 'activity.win', 'reflect', 'transfer.attempt', 'place.find', 'school.visit'];

export interface Rec {
  done: boolean;
  tries: number;
}
export interface Bundle {
  v: 1;
  /** the events, as [t, type, skill, school, data?] */
  j: [number, number, string, string, Record<string, unknown>?][];
  p: Record<string, Rec>;
  f: string[];
  c: Character | null;
  /** when c was changed (0: never here) */
  ct: number;
}

export const emptyBundle = (): Bundle => ({ v: 1, j: [], p: {}, f: [], c: null, ct: 0 });

const keyOf = (e: Bundle['j'][number]): string => `${e[0]}|${e[1]}|${e[2]}|${e[3]}`;

function eventsOf(j: Journey): Bundle['j'] {
  const opened = new Set<string>();
  const out: Bundle['j'] = [];
  for (const e of j.events) {
    const ti = TYPES.indexOf(e.type);
    if (ti < 0) continue;
    // a lesson read is already in its win (data.hinted); a skill opened again adds nothing the views read
    if (e.type === 'hint.open') continue;
    if (e.type === 'skill.open') {
      if (!e.skill || opened.has(e.skill)) continue;
      opened.add(e.skill);
    }
    out.push(e.data && Object.keys(e.data).length ? [e.t, ti, e.skill ?? '', e.school ?? '', e.data] : [e.t, ti, e.skill ?? '', e.school ?? '']);
  }
  return out;
}

/** An event's data from elsewhere: plain values only, short text (a reflection is a few lines). */
function cleanData(v: unknown): Record<string, unknown> | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v).slice(0, 12)) {
    if (typeof x === 'string') out[k.slice(0, 24)] = x.slice(0, 600);
    else if (typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x))) out[k.slice(0, 24)] = x;
  }
  return Object.keys(out).length ? out : undefined;
}

function cleanEvents(v: unknown): Bundle['j'] {
  if (!Array.isArray(v)) return [];
  const out: Bundle['j'] = [];
  for (const e of v) {
    if (!Array.isArray(e) || typeof e[0] !== 'number' || !Number.isFinite(e[0]) || typeof e[1] !== 'number' || !TYPES[e[1]]) continue;
    const skill = typeof e[2] === 'string' ? e[2].slice(0, 80) : '';
    const school = typeof e[3] === 'string' ? e[3].slice(0, 80) : '';
    const data = cleanData(e[4]);
    out.push(data ? [e[0], e[1], skill, school, data] : [e[0], e[1], skill, school]);
  }
  return out;
}

/** Reads a bundle that came from elsewhere; anything malformed counts as absent. */
export function readBundle(v: unknown): Bundle {
  try {
    const o = (typeof v === 'string' ? JSON.parse(v) : v) as Partial<Bundle> | null;
    if (!o || typeof o !== 'object' || o.v !== 1) return emptyBundle();
    const p: Record<string, Rec> = {};
    for (const [id, r] of Object.entries(o.p && typeof o.p === 'object' ? o.p : {}).slice(0, 2000)) {
      if (!r || typeof r !== 'object' || id.length > 80) continue;
      const tries = typeof r.tries === 'number' && Number.isInteger(r.tries) && r.tries >= 0 ? r.tries : 0;
      p[id] = { done: r.done === true, tries };
    }
    return {
      v: 1,
      j: cleanEvents(o.j),
      p,
      f: Array.isArray(o.f) ? o.f.filter((x): x is string => typeof x === 'string').slice(0, 500) : [],
      c: o.c ? cleanCharacter(o.c) : null,
      ct: typeof o.ct === 'number' && Number.isFinite(o.ct) ? o.ct : 0,
    };
  } catch {
    return emptyBundle();
  }
}

/** Both copies together: nothing either one has is lost. */
export function mergeBundles(a: Bundle, b: Bundle): Bundle {
  const seen = new Map<string, Bundle['j'][number]>();
  for (const e of [...a.j, ...b.j]) if (!seen.has(keyOf(e))) seen.set(keyOf(e), e);
  const j = [...seen.values()].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const p: Record<string, Rec> = {};
  for (const src of [a.p, b.p]) {
    for (const [id, r] of Object.entries(src)) {
      const was = p[id];
      p[id] = was ? { done: was.done || r.done, tries: Math.max(was.tries, r.tries) } : { ...r };
    }
  }
  const newer = b.ct > a.ct ? b : a;
  return { v: 1, j, p, f: [...new Set([...a.f, ...b.f])].sort(), c: newer.c ?? a.c ?? b.c, ct: Math.max(a.ct, b.ct) };
}

/** The bundle as text, under `limit`: misses, then visits, then the oldest of anything, give way first. */
export function encodeBundle(b: Bundle, limit = BUNDLE_LIMIT): string {
  let j = b.j.slice(-MAX_EVENTS);
  let s = JSON.stringify({ ...b, j });
  const drop = (type: number): boolean => {
    const i = j.findIndex((e) => e[1] === type);
    if (i < 0) return false;
    j = [...j.slice(0, i), ...j.slice(i + 1)];
    return true;
  };
  const MISS = TYPES.indexOf('activity.miss'), VISIT = TYPES.indexOf('school.visit');
  while (s.length > limit && j.length) {
    // remove roughly the overflow's worth at a time, never one by one through thousands
    const n = Math.max(1, Math.ceil(((s.length - limit) / s.length) * j.length));
    for (let k = 0; k < n && j.length; k++) if (!drop(MISS) && !drop(VISIT)) j = j.slice(1);
    s = JSON.stringify({ ...b, j });
  }
  return s;
}

// ---- this device's copy ----

interface Meta {
  ct: number;
  /** the character as it was when last seen here */
  cs: string;
}
function readMeta(store: Store): Meta {
  try {
    const m = JSON.parse(store?.getItem(SYNC_META_KEY) ?? 'null') as Partial<Meta> | null;
    return { ct: typeof m?.ct === 'number' ? m.ct : 0, cs: typeof m?.cs === 'string' ? m.cs : '' };
  } catch {
    return { ct: 0, cs: '' };
  }
}
function writeMeta(store: Store, m: Meta): void {
  try {
    store?.setItem(SYNC_META_KEY, JSON.stringify(m));
  } catch {
    // the next look at the character counts it as changed: at worst it travels again
  }
}

function readJson<T>(store: Store, key: string, fallback: T): T {
  try {
    const v = JSON.parse(store?.getItem(key) ?? 'null') as T | null;
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

/**
 * What this device has now. `answers` is where the learned skills are kept when that is not `store` (in My World's
 * console the answers are Minest's). A character changed since the last look gets now as its time.
 */
export function snapshot(store: Store, answers: Store = store, now: number = Date.now()): Bundle {
  const meta = readMeta(store);
  const raw = store?.getItem(CHARACTER_KEY) ?? '';
  let ct = meta.ct;
  if (raw && raw !== meta.cs) {
    ct = now;
    writeMeta(store, { ct, cs: raw });
  }
  const c = raw ? cleanCharacter(readJson(store, CHARACTER_KEY, null)) : null;
  const p = readBundle({ v: 1, p: readJson(answers, SCHOOL_PROGRESS_KEY, {}) }).p;
  const f = readJson<unknown[]>(store, PLACES_KEY, []).filter((x): x is string => typeof x === 'string');
  return { v: 1, j: eventsOf(readJourney(store)), p, f, c, ct };
}

/**
 * Puts a merged bundle into this device's store: events this device does not have yet are added to its journey (its
 * own events stay as they are, with their ids), and the rest is written as it is.
 */
export function applyBundle(store: Store, b: Bundle, answers: Store = store): void {
  const j = readJourney(store);
  const have = new Set(eventsOf({ v: 1, next: 0, events: j.events }).map(keyOf));
  // every event here, also those eventsOf leaves out (a lesson read, a skill opened again)
  for (const e of j.events) have.add(keyOf([e.t, TYPES.indexOf(e.type), e.skill ?? '', e.school ?? '']));
  const add: JEvent[] = [];
  for (const e of b.j) {
    if (have.has(keyOf(e))) continue;
    const ev: JEvent = { id: 0, t: e[0], type: TYPES[e[1]]!, ...(e[2] ? { skill: e[2] } : {}), ...(e[3] ? { school: e[3] } : {}), ...(e[4] ? { data: e[4] } : {}) };
    add.push(ev);
  }
  if (add.length) {
    const events = [...j.events, ...add].sort((x, y) => x.t - y.t);
    let id = 1;
    for (const e of events) e.id = id++;
    writeJourney(store, { v: 1, next: id, events: events.slice(-MAX_EVENTS) });
  }
  try {
    const p = JSON.stringify(b.p);
    if (answers?.getItem(SCHOOL_PROGRESS_KEY) !== p) answers?.setItem(SCHOOL_PROGRESS_KEY, p);
    store?.setItem(PLACES_KEY, JSON.stringify(b.f));
    if (b.c) {
      const raw = JSON.stringify(b.c);
      if (store?.getItem(CHARACTER_KEY) !== raw) store?.setItem(CHARACTER_KEY, raw);
      writeMeta(store, { ct: b.ct, cs: raw });
    }
  } catch {
    // a full or blocked store: the merged learner lasts for this visit, and goes back to Minest all the same
  }
}

export { JOURNEY_KEY };
