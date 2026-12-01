import { above, below, columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { defineFact } from '../../resolve/facts/api.js';
import { columnDistance, inTerrain, solid } from '../../resolve/facts/lib.js';
export const distToDock = defineFact('distToDock', (f)=>{
    const has = new Uint8Array(SIZE_X * SIZE_Z);
    for (const [c, k] of f.kinds)if (k === 'dock') has[columnIndex(keyX(c), keyZ(c))] = 1;
    return columnDistance((x, z)=>has[columnIndex(x, z)] === 1);
});
export const houseFacts = defineFact('houseFacts', (f)=>{
    const outside = (cell, dir)=>{
        const out = neighbor(cell, dir);
        if (out === NO_CELL || solid(f, out)) return 'blocked';
        const under = below(out);
        if (under === NO_CELL) return 'drop';
        if (inTerrain(f, under)) return 'ground';
        const k = f.kinds.get(under);
        if (k === 'arch') return 'bridge';
        if (k === 'marble' || k === 'dock') return 'deck';
        if (k === 'house') return 'roof';
        if (k === 'stairs' && f.world.blocks.get(under)?.rot === (dir + 2 & 3)) return 'stairs';
        return 'drop';
    };
    const dropOutside = (cell, dir)=>{
        let c = neighbor(cell, dir);
        if (c === NO_CELL) return 0;
        let n = 0;
        for(c = below(c); c !== NO_CELL && !solid(f, c) && keyY(c) >= 0; c = below(c))n++;
        return n;
    };
    const wallBeside = (cell, dir)=>{
        let n = 0;
        let c = neighbor(cell, dir);
        if (c === NO_CELL) return 0;
        for(c = above(c); c !== NO_CELL && solid(f, c); c = above(c))n++;
        return n;
    };
    const roofDoorAt = (cell)=>{
        if (f.kinds.get(cell) !== 'house') return undefined;
        const up = above(cell);
        if (up === NO_CELL || f.kinds.has(up)) return undefined;
        for(let d = 0; d < 4; d = d + 1){
            const n = neighbor(cell, d);
            if (n === NO_CELL || f.kinds.get(n) !== 'arch') continue;
            const deck = above(n);
            if (deck !== NO_CELL && !f.kinds.has(deck)) return d;
        }
        return undefined;
    };
    return {
        outside,
        dropOutside,
        wallBeside,
        roofDoorAt
    };
});
