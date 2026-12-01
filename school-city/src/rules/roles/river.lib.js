import { columnIndex, inColumnBounds } from '../../core/grid.js';
import { MAT_RIVER } from '../../terrain/terrain2.js';
export const BANK_REACH = 3;
export function riverAt(t, x, z) {
    if (!inColumnBounds(x, z) || t.height[columnIndex(x, z)] > 0) return false;
    if (t.material[columnIndex(x, z)] === MAT_RIVER) return true;
    const land = (dx, dz)=>{
        for(let k = 1; k <= BANK_REACH; k++){
            const nx = x + dx * k, nz = z + dz * k;
            if (inColumnBounds(nx, nz) && t.height[columnIndex(nx, nz)] > 0) return true;
        }
        return false;
    };
    const water = (dx, dz)=>{
        for(let k = 1; k <= 2; k++){
            const nx = x + dx * k, nz = z + dz * k;
            if (!inColumnBounds(nx, nz) || t.height[columnIndex(nx, nz)] > 0) return false;
        }
        return true;
    };
    return land(1, 0) && land(-1, 0) && water(0, 1) && water(0, -1) || land(0, 1) && land(0, -1) && water(1, 0) && water(-1, 0);
}
