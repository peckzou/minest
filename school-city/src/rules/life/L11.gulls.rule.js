import { below, keyX, keyY, keyZ } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { distToWater } from '../../resolve/facts/distance.fact.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { waterfront } from '../../resolve/facts/waterfront.fact.js';
import { BIRDS } from '../../style/birds.js';
export default defineRule({
    id: 'L11.gulls',
    part: 'life',
    tier: 1,
    priority: 890,
    about: 'Reads: waterfront (dock cells on open water, else shore cells), perch sockets within 2 steps of water. Emits: gull actors (free-roaming; params home, index, count, perch).',
    find ({ facts }) {
        const front = waterfront(facts);
        const docks = front.cells.filter((c)=>keyY(c) === 1 && facts.kinds.get(below(c)) === 'dock');
        const pool = docks.length > 0 ? docks : front.cells;
        if (pool.length === 0) return [];
        const count = Math.min(BIRDS.gullMax, Math.max(1, 1 + Math.floor(docks.length / BIRDS.gullPerDock)));
        const ordered = [
            ...pool
        ].sort((a, b)=>hash(facts.seed, 'gull-home', a) - hash(facts.seed, 'gull-home', b) || a - b);
        const water = distToWater(facts);
        const perches = socketsOfType(facts, 'perch').filter((s)=>water.at(keyX(s.cell), keyZ(s.cell)) <= 2 && !s.id.startsWith('dove-holes'));
        const taken = new Set();
        const perchFor = (home)=>{
            let best = '';
            let bestDist = BIRDS.gullReach + 0.001;
            for (const s of perches){
                if (taken.has(s.id)) continue;
                const d = Math.hypot(keyX(s.cell) - keyX(home), keyZ(s.cell) - keyZ(home));
                if (d < bestDist) {
                    best = s.id;
                    bestDist = d;
                }
            }
            if (best) taken.add(best);
            return best;
        };
        const out = [];
        for(let i = 0; i < count; i++){
            const home = ordered[i % ordered.length];
            const round = Math.floor(i / ordered.length);
            out.push({
                anchor: home,
                key: round === 0 ? undefined : round,
                data: {
                    index: i,
                    count,
                    perch: perchFor(home)
                }
            });
        }
        return out;
    },
    apply (c, out) {
        out.actor({
            type: 'gull',
            at: null,
            params: {
                home: c.anchor,
                index: c.data.index,
                count: c.data.count,
                perch: c.data.perch
            }
        });
    }
});
