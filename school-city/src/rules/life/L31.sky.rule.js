import { key } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
export const CLOUDS = 3;
export default defineRule({
    id: 'L31.sky',
    part: 'life',
    tier: 3,
    priority: 690,
    townWide: true,
    about: 'Reads: nothing. Emits: three clouds and one far balloon, free-roaming.',
    find () {
        const out = Array.from({
            length: CLOUDS
        }, (_, index)=>({
                anchor: key(0, 0, 0),
                key: `c${index}`,
                data: {
                    kind: 'cloud',
                    index
                }
            }));
        out.push({
            anchor: key(0, 0, 0),
            key: 'balloon',
            data: {
                kind: 'balloon',
                index: 0
            }
        });
        return out;
    },
    apply (c, out, ctx) {
        const look = hash(ctx.seed, 'L31', c.data.kind, c.data.index) % 8;
        if (c.data.kind === 'cloud') out.actor({
            type: 'cloud',
            at: null,
            params: {
                index: c.data.index,
                look
            }
        });
        else out.actor({
            type: 'balloon',
            at: null,
            params: {
                look
            }
        });
    }
});
