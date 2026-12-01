import { keyX, keyZ } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { streets } from '../../resolve/facts/streets.fact.js';
const TILE = 6;
export default defineRule({
    id: 'L14.sparrows',
    part: 'life',
    tier: 2,
    priority: 860,
    about: 'Reads: streets. Emits: a sparrow per 6 cells of every street of 6+ cells, spread along it (one to a 6 × 6 tile, each on its own drawn cell).',
    find ({ facts }) {
        const out = [];
        for (const st of streets(facts).list){
            if (st.length < 6) continue;
            const n = Math.floor(st.length / 6);
            const draw = (c)=>hash(0x5aa7, c) >>> 0;
            const best = new Map();
            for (const c of st.cells){
                const t = Math.floor(keyX(c) / TILE) * 64 + Math.floor(keyZ(c) / TILE);
                const had = best.get(t);
                if (had === undefined || draw(c) < draw(had)) best.set(t, c);
            }
            const picks = [
                ...best.values()
            ].sort((a, b)=>draw(a) - draw(b) || a - b).slice(0, n);
            if (picks.length < n) {
                const taken = new Set(picks);
                for (const c of [
                    ...st.cells
                ].sort((a, b)=>draw(a) - draw(b) || a - b)){
                    if (picks.length >= n) break;
                    if (!taken.has(c)) picks.push(c);
                }
            }
            for (const c of picks)out.push({
                anchor: c,
                key: 's',
                data: undefined
            });
        }
        return out;
    },
    apply (c, out) {
        out.actor({
            type: 'small-bird',
            variant: 'sparrow',
            at: {
                cell: c.anchor,
                pos: 'c'
            }
        });
    }
});
