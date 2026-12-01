import { describe, expect, test } from 'vitest';
import { getKind } from '@/ui/school/activities';
import { SCHOOL_BY_ID, SCHOOLS } from './schools';
import { SKILLS_BY_SCHOOL } from './skills';

const FIRST = ['mit', 'harvard', 'oxford', 'cambridge', 'stanford', 'tsinghua', 'pku'];
const EXTRAS = ['kinder', 'music', 'sea'];
const ofKind = (kind: string) => SCHOOLS.filter((s) => s.kind === kind);
const skills = SCHOOLS.flatMap((s) => s.skills);

describe('the School City data', () => {
  test('40 universities, 15 high schools, 15 primary schools and 3 extras', () => {
    expect(SCHOOLS).toHaveLength(73);
    expect(ofKind('university')).toHaveLength(40);
    expect(ofKind('high-school')).toHaveLength(15);
    expect(ofKind('primary-school')).toHaveLength(15);
    expect(EXTRAS.map((id) => SCHOOL_BY_ID.get(id)?.kind).sort()).toEqual(['chapel', 'kindergarten', 'lighthouse']);
    expect(SCHOOL_BY_ID.size).toBe(73);
  });
  test('ids are unique and every skill belongs to a school', () => {
    const ids = SCHOOLS.flatMap((s) => [s.id, ...s.skills.map((k) => k.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of Object.keys(SKILLS_BY_SCHOOL)) expect(SCHOOL_BY_ID.has(id)).toBe(true);
  });
  test('every skill has a name, icon, lesson and a registered, valid activity', () => {
    expect(skills.length).toBeGreaterThan(0);
    for (const k of skills) {
      expect([k.id, k.name, k.icon, k.lesson].every((v) => typeof v === 'string' && v.length > 0)).toBe(true);
      const kind = getKind(k.activity.kind);
      expect(kind, k.id).toBeDefined();
      expect(kind!.validate(k.activity), k.id).toBeNull();
    }
  });
  test('every school has a skill, at least 140 in all, more than 30 kinds, each kind used 2 to 12 times', () => {
    expect(SCHOOLS.filter((s) => s.skills.length === 0).map((s) => s.id)).toEqual([]);
    expect(skills.length).toBeGreaterThanOrEqual(140);
    const used = new Map<string, number>();
    for (const k of skills) used.set(k.activity.kind, (used.get(k.activity.kind) ?? 0) + 1);
    expect(used.size).toBeGreaterThanOrEqual(30);
    for (const [kind, n] of used) {
      expect(n, kind).toBeGreaterThanOrEqual(2);
      expect(n, kind).toBeLessThanOrEqual(12);
    }
  });
  test('the famous universities are there, Chinese ones too', () => {
    for (const id of [...FIRST, 'fudan', 'zju', 'sjtu', 'ustc', 'hku', 'cuhk']) expect(SCHOOL_BY_ID.get(id)?.kind).toBe('university');
  });
});
