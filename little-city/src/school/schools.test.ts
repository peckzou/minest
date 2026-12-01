import { describe, expect, test } from 'vitest';
import { SCHOOL_BY_ID, SCHOOLS } from './schools';

const FIRST = ['mit', 'harvard', 'oxford', 'cambridge', 'stanford', 'tsinghua', 'pku'];
const EXTRAS = ['kinder', 'music', 'sea'];
const ofKind = (kind: string) => SCHOOLS.filter((s) => s.kind === kind);

describe('the School City data', () => {
  test('40 universities, 15 high schools, 15 primary schools and 3 extras, 156 skills', () => {
    expect(SCHOOLS).toHaveLength(73);
    expect(ofKind('university')).toHaveLength(40);
    expect(ofKind('high-school')).toHaveLength(15);
    expect(ofKind('primary-school')).toHaveLength(15);
    expect(EXTRAS.map((id) => SCHOOL_BY_ID.get(id)?.kind).sort()).toEqual(['chapel', 'kindergarten', 'lighthouse']);
    expect(SCHOOLS.flatMap((s) => s.skills)).toHaveLength(156);
    expect(SCHOOL_BY_ID.size).toBe(73);
  });
  test('ids are unique, the first seven universities and the extras have 3 skills, every other school 2', () => {
    const ids = SCHOOLS.flatMap((s) => [s.id, ...s.skills.map((k) => k.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SCHOOLS) expect(s.skills).toHaveLength([...FIRST, ...EXTRAS].includes(s.id) ? 3 : 2);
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
  test('the right answer is not always in the same place', () => {
    const places = new Set(SCHOOLS.flatMap((s) => s.skills.flatMap((k) => k.quiz.map((q) => q.a))));
    expect(places.size).toBe(4);
  });
  test('the famous universities are there, Chinese ones too', () => {
    for (const id of [...FIRST, 'fudan', 'zju', 'sjtu', 'ustc', 'hku', 'cuhk']) expect(SCHOOL_BY_ID.get(id)?.kind).toBe('university');
  });
});
