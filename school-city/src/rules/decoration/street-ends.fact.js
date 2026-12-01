import { DIR4, keyX, keyY, keyZ, opposite } from '../../core/grid.js';
import { defineFact } from '../../resolve/facts/api.js';
import { edgeBetween } from '../../resolve/facts/lib.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { DRESSING } from '../../style/dressing.js';
import { fords } from '../urban/fords.fact.js';
import { heightAt, lucky, onGround } from './lib.js';
export const streetEnds = defineFact('streetEnds', (f)=>{
    const views = new Map();
    const fordEnds = fords(f).ends;
    for (const street of streets(f).list){
        if (street.length < 2) continue;
        for (const end of street.deadEnds){
            const links = street.links.get(end) ?? [];
            if (links.length !== 1 || !onGround(f, end) || fordEnds.has(end)) continue;
            const dir = opposite(links[0].dir);
            const x = keyX(end) + DIR4[dir][0], z = keyZ(end) + DIR4[dir][1];
            const ahead = heightAt(f, x, z);
            if (ahead >= keyY(end) || edgeBetween(f, end, dir)) continue;
            let built = false;
            for(let y = ahead; y <= keyY(end); y++)if (f.kinds.has(x | z << 6 | y << 12)) built = true;
            if (built || !lucky(f.seed, 'D03.benches', end, 'view', DRESSING.benchView)) continue;
            views.set(end, dir);
        }
    }
    return {
        views
    };
});
