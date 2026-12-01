import { describe, expect, test } from 'vitest';
import { SCHOOL_BY_ID, SCHOOLS } from './schools';

describe('the School City data', () => {
  test('12 schools and 36 skills', () => {
    expect(SCHOOLS).toHaveLength(12);
    expect(SCHOOLS.flatMap((s) => s.skills)).toHaveLength(36);
    expect(SCHOOL_BY_ID.size).toBe(12);
  });
  test('ids are unique, every school has 3 skills', () => {
    const ids = SCHOOLS.flatMap((s) => [s.id, ...s.skills.map((k) => k.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SCHOOLS) expect(s.skills).toHaveLength(3);
  });
  test('each skill has 2 questions with 4 different options and a valid answer', () => {
    for (const k of SCHOOLS.flatMap((s) => s.skills)) {
      expect(k.quiz).toHaveLength(2);
      for (const q of k.quiz) {
        expect(new Set(q.options).size).toBe(4);
        expect(Number.isInteger(q.a) && q.a >= 0 && q.a < 4).toBe(true);
      }
    }
  });
  test('the famous universities are there', () => {
    for (const id of ['mit', 'harvard', 'oxford', 'cambridge', 'stanford', 'tsinghua', 'pku']) expect(SCHOOL_BY_ID.get(id)?.kind).toBe('university');
  });
});
