import { PEOPLE } from '../../style/people.js';
const EVERY = 250;
export function createStatsWatch(opts = {}) {
    let last = -Infinity;
    let censusOf = null;
    let total = 0;
    function population() {
        const shape = opts.shape?.();
        if (!shape) return null;
        if (shape.structures !== censusOf) {
            censusOf = shape.structures;
            total = 0;
            for (const st of shape.structures.values()){
                if (st.kind !== 'house' || st.cells.length === 0) continue;
                total += Math.ceil(st.cells.length / Math.max(1, PEOPLE.cellsPerResident));
            }
        }
        return total;
    }
    return {
        update (now) {
            if (now - last < EVERY) return null;
            last = now;
            return {
                population: population()
            };
        }
    };
}
