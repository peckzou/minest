import { keyX, keyZ } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { FOUNTAIN } from '../../style/props.js';
export function fountainSockets(role) {
    const pool = {
        type: 'water-surface',
        name: 'pool'
    };
    switch(role){
        case 'tiered-fountain':
            {
                const out = [
                    pool,
                    {
                        type: 'water-surface',
                        name: 'bowl'
                    },
                    {
                        type: 'water-jet',
                        name: 'top'
                    }
                ];
                for(let k = 0; k < Math.round(FOUNTAIN.falls); k++)out.push({
                    type: 'water-jet',
                    name: `rim${k}`
                });
                return out;
            }
        case 'well':
            return [
                pool
            ];
        case 'birdbath':
            return [
                pool,
                {
                    type: 'perch',
                    name: 'rim'
                }
            ];
        case 'basin':
            return [
                pool,
                {
                    type: 'water-jet',
                    name: 'spout0'
                },
                {
                    type: 'water-jet',
                    name: 'spout1'
                }
            ];
    }
}
export function fountainSocketId(cell, s) {
    return `${s.type}@${cell}/${s.name}`;
}
export const GOODS = [
    'fruit',
    'bread',
    'cheese',
    'pots',
    'cloth'
];
export function goodsAt(worldSeed, cell) {
    const start = Math.floor(rand(worldSeed, 'R-S01', 'goods') * GOODS.length);
    return GOODS[(keyX(cell) + 2 * keyZ(cell) + start) % GOODS.length];
}
export const goodsTag = (g)=>`goods:${g}`;
const SIDES = [
    'n',
    'e',
    's',
    'w'
];
export const frontTag = (d)=>`front:${SIDES[d]}`;
export function readGoods(tags) {
    if (tags) {
        for (const g of GOODS)if (tags.has(goodsTag(g))) return g;
    }
    return undefined;
}
export function readFront(tags) {
    if (tags) {
        for(let d = 0; d < 4; d++)if (tags.has(frontTag(d))) return d;
    }
    return undefined;
}
