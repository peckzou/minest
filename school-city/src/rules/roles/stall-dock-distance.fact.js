import { key } from '../../core/grid.js';
import { defineFact } from '../../resolve/facts/api.js';
import { columnDistance } from '../../resolve/facts/lib.js';
export const stallDistToDock = defineFact('stallDistToDock', (f)=>columnDistance((x, z)=>f.kinds.get(key(x, 0, z)) === 'dock'));
