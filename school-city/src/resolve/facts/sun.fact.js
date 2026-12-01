import { DIR4 } from '../../core/grid.js';
import { FACTS } from '../../style/facts.js';
import { defineFact } from './api.js';
export const sunnySide = defineFact('sunnySide', ()=>{
    const [lx, lz] = FACTS.sun;
    const dots = DIR4.map(([dx, dz])=>dx * lx + dz * lz);
    const faces = [
        0,
        1,
        2,
        3
    ].filter((d)=>dots[d] > 0);
    let best = 0;
    for (const d of [
        1,
        2,
        3
    ])if (dots[d] > dots[best]) best = d;
    const set = new Set(faces);
    return {
        light: [
            lx,
            lz
        ],
        faces,
        best,
        isSunny: (d)=>set.has(d)
    };
});
