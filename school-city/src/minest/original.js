const query = typeof location === 'undefined' ? '' : location.search;
export const original = new URLSearchParams(query).get('original') === '1';
export const isMinestRule = (id)=>/^(N0\d\.|R-S01\.university|R-S02\.|R-S03\.|R-S04\.|S10\.)/.test(id);
