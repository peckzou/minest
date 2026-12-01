import { packRuin } from '../../src/world/damage.js';
export const STATES = [
    {
        name: 'sound',
        ruin: 0
    },
    {
        name: 'scorched',
        ruin: packRuin({
            stage: 1,
            cause: 'fire'
        })
    },
    {
        name: 'half-burnt',
        ruin: packRuin({
            stage: 2,
            cause: 'fire'
        })
    },
    {
        name: 'burnt out',
        ruin: packRuin({
            stage: 3,
            cause: 'fire'
        })
    },
    {
        name: 'cracked',
        ruin: packRuin({
            stage: 1,
            cause: 'blast'
        })
    },
    {
        name: 'half-wrecked',
        ruin: packRuin({
            stage: 2,
            cause: 'blast'
        })
    },
    {
        name: 'rubble',
        ruin: packRuin({
            stage: 3,
            cause: 'blast'
        })
    },
    {
        name: 'clearing rubble',
        ruin: packRuin({
            stage: 3,
            cause: 'blast',
            mending: true,
            progress: 2
        })
    },
    {
        name: 'walls going up',
        ruin: packRuin({
            stage: 3,
            cause: 'fire',
            mending: true,
            progress: 10
        })
    },
    {
        name: 'rafters',
        ruin: packRuin({
            stage: 3,
            cause: 'fire',
            mending: true,
            progress: 18
        })
    },
    {
        name: 'tiles',
        ruin: packRuin({
            stage: 3,
            cause: 'fire',
            mending: true,
            progress: 22
        })
    },
    {
        name: 'painting',
        ruin: packRuin({
            stage: 3,
            cause: 'fire',
            mending: true,
            progress: 29
        })
    }
];
export function ruinBox(b, x, y, z, w, d, floors, value) {
    if (!value) return;
    for(let dx = 0; dx < w; dx++){
        for(let dz = 0; dz < d; dz++){
            for(let f = 0; f < floors; f++)b.edit({
                type: 'setRuin',
                cell: b.cell(x + dx, y + f, z + dz),
                ruin: value
            });
        }
    }
}
