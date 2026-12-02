import { keyY } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { townFacts } from '../../resolve/facts/town.fact.js';
import { BIRDS } from '../../style/birds.js';
const ROOSTS = new Set([
    'house',
    'tower',
    'lighthouse',
    'windmill',
    'marble',
    'arch'
]);
export default defineRule({
    id: 'L13.swifts',
    part: 'life',
    tier: 1,
    priority: 870,
    townWide: true,
    about: 'Town-wide. Reads: structure heights, total street length. Emits: swift actors (free-roaming; params around, home, height, index, count).',
    find ({ facts }) {
        const info = [
            ...structureInfo(facts).values()
        ];
        const length = townFacts(facts).streetLength;
        const tall = info.some((s)=>(s.kind === 'tower' || s.kind === 'lighthouse') && s.storeys >= BIRDS.swiftTower);
        if (!tall && length < BIRDS.swiftStreets) return [];
        const count = Math.min(BIRDS.swiftMax, Math.max(BIRDS.swiftMin, Math.floor(length / BIRDS.swiftPerStreet)));
        const roosts = info.filter((s)=>ROOSTS.has(s.kind)).sort((a, b)=>b.maxY - a.maxY || a.id - b.id).slice(0, Math.max(1, BIRDS.swiftRoosts));
        const out = [];
        if (roosts.length === 0) {
            const longest = [
                ...streets(facts).list
            ].sort((a, b)=>b.length - a.length || a.id - b.id)[0];
            if (!longest) return [];
            const mid = longest.cells[Math.floor(longest.cells.length / 2)];
            for(let i = 0; i < count; i++)out.push({
                anchor: mid,
                key: i,
                data: {
                    index: i,
                    count,
                    around: undefined,
                    height: keyY(mid) + 3
                }
            });
            return out;
        }
        for(let i = 0; i < count; i++){
            const s = roosts[i % roosts.length];
            const foot = s.cells.reduce((best, c)=>c < best ? c : best);
            out.push({
                anchor: foot,
                structure: s.id,
                key: i,
                data: {
                    index: i,
                    count,
                    around: s.id,
                    height: s.maxY + 1
                }
            });
        }
        return out;
    },
    apply (c, out) {
        const d = c.data;
        const params = {
            home: c.anchor,
            height: d.height,
            index: d.index,
            count: d.count
        };
        out.actor({
            type: 'swift',
            at: null,
            params: d.around === undefined ? params : {
                ...params,
                around: d.around
            }
        });
    }
});
