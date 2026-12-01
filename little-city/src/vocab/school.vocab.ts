// Vocabulary added by minest for the School City (docs: little-city/NOTICE.md). Types only.
// The four school roles of src/rules/roles/R-S0*.rule.ts, all kinds of house.

import '@/core/vocab';

declare module '@/core/vocab' {
  interface RoleVocab {
    'university': 'house'; //      R-S01: a big house of 3+ storeys: a campus building with a bell cupola
    'high-school': 'house'; //     R-S02: a house of 2-3 storeys with a fenced yard on a street: a cupola
    'primary-school': 'house'; //  R-S03: a one-storey house of 3-9 cells with a fenced yard: a cupola
    'kindergarten': 'house'; //    R-S04: a small one-storey house with a fenced yard and trees beside it
  }
}
