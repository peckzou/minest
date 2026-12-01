import { columnIndex, key, SIZE_Y, SIZE_X } from '../../src/core/grid.js';
import { islandOf } from '../../src/terrain/land.js';
export const SEED = 2;
export const heightOf = (b, x, z)=>islandOf(b.world, b.terrain).height[columnIndex(x, z)];
export function topOf(b, x, z) {
    let y = heightOf(b, x, z);
    while(y < SIZE_Y && b.world.blocks.has(key(x, y, z)))y++;
    return y;
}
export function rect(x0, z0, x1, z1) {
    const out = [];
    for(let z = z0; z <= z1; z++)for(let x = x0; x <= x1; x++)out.push(columnIndex(x, z));
    return out;
}
export function shape(b, cols, dy, times = 1) {
    for(let i = 0; i < times; i++){
        try {
            b.edit({
                type: 'land',
                up: dy > 0 ? cols : [],
                down: dy < 0 ? cols : []
            }, dy > 0 ? 'raise' : 'dig');
        } catch  {
            return;
        }
    }
}
export const digToWater = (b, cols)=>shape(b, cols, -1, 10);
export function stack(b, kind, x, z, floors = 1, color = 0) {
    for(let i = 0; i < floors; i++)b.block(kind, x, topOf(b, x, z), z, {
        color
    });
}
export function lay(b, floor, x0, z0, x1, z1) {
    for (const i of rect(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1))){
        const x = i % SIZE_X, z = Math.floor(i / SIZE_X);
        b.edit({
            type: 'placeFloor',
            cell: key(x, topOf(b, x, z), z),
            floor
        }, `${floor} at (${x}, ${z})`);
    }
}
export function quarters(target, zoom) {
    return [
        45,
        135,
        225,
        315
    ].map((yaw)=>({
            name: `q${yaw}`,
            yaw,
            pitch: 34,
            zoom,
            target
        }));
}
