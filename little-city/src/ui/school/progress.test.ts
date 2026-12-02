import { expect, test } from 'vitest';
import { SCHOOLS } from '@/school/schools';
import { learned, markDone, readProgress, recordMiss, schoolProgress, SCHOOL_KEY, totalProgress, writeProgress } from './progress';

const memory = (): Storage & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) } as unknown as Storage & { data: Map<string, string> };
};

const withSkills = SCHOOLS.filter((s) => s.skills.length > 0);

test('a miss counts a try, solving learns the skill', () => {
  const school = withSkills[0]!;
  const k = school.skills[0]!;
  const p = readProgress(null);
  expect(learned(p, k)).toBe(false);
  recordMiss(p, k);
  recordMiss(p, k);
  expect(p[k.id]).toEqual({ done: false, tries: 2 });
  expect(learned(p, k)).toBe(false);
  markDone(p, k);
  expect(learned(p, k)).toBe(true);
  expect(p[k.id]).toEqual({ done: true, tries: 2 });
  expect(schoolProgress(p, school).done).toBe(1);
  const total = SCHOOLS.reduce((n, s) => n + s.skills.length, 0);
  expect(totalProgress(p)).toEqual({ done: 1, total });
});

test('progress survives a reload, and a damaged store or the old key reads as empty', () => {
  const s = memory();
  const k = withSkills[0]!.skills[0]!;
  const p = readProgress(s);
  markDone(p, k);
  writeProgress(s, p);
  expect(readProgress(s)[k.id]).toEqual({ done: true, tries: 0 });
  s.data.set(SCHOOL_KEY, '{not json');
  expect(readProgress(s)).toEqual({});
  s.data.set(SCHOOL_KEY, JSON.stringify({ a: { done: 'yes', tries: -3 }, b: 5, c: { done: true, tries: 2 } }));
  expect(readProgress(s)).toEqual({ a: { done: false, tries: 0 }, c: { done: true, tries: 2 } });
  const old = memory();
  old.data.set('lc:school', JSON.stringify({ [k.id]: [1, 2] }));
  expect(readProgress(old)).toEqual({});
});
