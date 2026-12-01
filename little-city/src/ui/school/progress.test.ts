import { expect, test } from 'vitest';
import { SCHOOLS } from '@/school/schools';
import { answer, isRight, learned, readAnswers, schoolProgress, SCHOOL_KEY, totalProgress, writeAnswers } from './progress';

const memory = (): Storage & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) } as unknown as Storage & { data: Map<string, string> };
};

test('a right and a wrong answer', () => {
  const k = SCHOOLS[0]!.skills[0]!;
  const a = readAnswers(null);
  expect(answer(a, k, 0, (k.quiz[0]!.a + 1) % 4)).toBe(false);
  expect(isRight(a, k, 0)).toBe(false);
  expect(answer(a, k, 0, k.quiz[0]!.a)).toBe(true);
  expect(learned(a, k)).toBe(false);
  expect(answer(a, k, 1, k.quiz[1]!.a)).toBe(true);
  expect(learned(a, k)).toBe(true);
  expect(schoolProgress(a, SCHOOLS[0]!)).toEqual({ done: 1, total: 3 });
  expect(totalProgress(a)).toEqual({ done: 1, total: 156 });
});

test('answers survive a reload, and a damaged store reads as empty', () => {
  const s = memory();
  const k = SCHOOLS[1]!.skills[0]!;
  const a = readAnswers(s);
  answer(a, k, 0, 2);
  writeAnswers(s, a);
  expect(readAnswers(s)[k.id]).toEqual([2, null]);
  s.data.set(SCHOOL_KEY, '{not json');
  expect(readAnswers(s)).toEqual({});
  expect(answer({}, k, 5, 0)).toBe(false);
});
