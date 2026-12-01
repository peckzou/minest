// R-S01 … R-S04 and S10 on the School City town (scenarios/school-city).

import { expect, test } from 'vitest';
import { allRules } from '@/resolve/engine/discover';
import { findScenario } from '@/scenario/discover';
import { resolveScenario } from '@/scenario';

test('the four school rules are discovered, once each, in the roles part', () => {
  const ids = allRules().map((r) => r.id);
  for (const id of ['R-S01.university', 'R-S02.high-school', 'R-S03.primary-school', 'R-S04.kindergarten', 'S10.school-fronts']) expect(ids.filter((x) => x === id)).toHaveLength(1);
  expect(allRules().find((r) => r.id === 'R-S01.university')?.part).toBe('roles');
});

test('the School City town has each school role and a cupola on three of them', () => {
  const r = resolveScenario(findScenario('school-city')!);
  const count = (role: string): number => [...r.shape.roles.values()].filter((v) => v.role === role).length;
  expect(count('university')).toBe(4);
  expect(count('high-school')).toBe(1);
  expect(count('primary-school')).toBe(1);
  expect(count('kindergarten')).toBe(1);
  let cupolas = 0;
  for (const list of r.shape.featuresByStructure.values()) for (const f of list) if (f.type === 'bell-cupola') cupolas++;
  expect(cupolas).toBe(6);
});
