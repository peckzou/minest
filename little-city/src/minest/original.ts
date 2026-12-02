// Little City as it is upstream (minest): `?original=1`. One press in Minest's console, and one press back. What
// minest added is put aside, not removed: its rules (so every building reads as it does upstream), its Almanac pages,
// its coat and its console's keys (the game's own tray is back). The town's pieces are the same either way.

const query = typeof location === 'undefined' ? '' : location.search;

export const original: boolean = new URLSearchParams(query).get('original') === '1';

/** The rules minest added, by id. */
export const isMinestRule = (id: string): boolean => /^(N0\d\.|R-S01\.university|R-S02\.|R-S03\.|R-S04\.|S10\.)/.test(id);
