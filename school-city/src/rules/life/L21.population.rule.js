import { hash, rand } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { PEOPLE } from '../../style/people.js';
import { frontDoor, homes, navOf } from './people.lib.js';
export default defineRule({
    id: 'L21.population',
    part: 'life',
    tier: 1,
    priority: 790,
    about: 'Reads: house structures in seq order, the walking graph (front doors). Emits: resident actors, ceil(cells ÷ 2) a house, up to the cap; resident/indoors for a house nobody can leave.',
    find (ctx) {
        const nav = navOf(ctx);
        const out = [];
        let walkers = 0, indoors = 0;
        for (const s of homes(ctx)){
            const want = Math.ceil(s.cells.length / Math.max(1, PEOPLE.cellsPerResident));
            const door = frontDoor(nav, s.id);
            const socket = door?.socket ?? null;
            const anchor = s.cells.find((c)=>ctx.facts.world.blocks.get(c)?.seq === s.id) ?? s.cells[0];
            for(let index = 0; index < want; index++){
                if (door ? walkers >= PEOPLE.cap : indoors >= PEOPLE.cap) break;
                if (door) walkers++;
                else indoors++;
                out.push({
                    anchor,
                    structure: s.id,
                    key: `${s.id}.${index}`,
                    data: {
                        index,
                        socket,
                        indoors: !door
                    }
                });
            }
            if (walkers >= PEOPLE.cap) break;
        }
        return out;
    },
    apply (c, out, ctx) {
        const home = c.structure;
        const { index, socket, indoors } = c.data;
        const child = index > 0 && rand(ctx.seed, 'child', home, index) < PEOPLE.children;
        out.actor({
            type: 'resident',
            ...indoors ? {
                variant: 'indoors'
            } : child ? {
                variant: 'child'
            } : {},
            at: socket !== null ? {
                socket
            } : {
                cell: c.anchor,
                pos: 'c'
            },
            home,
            params: {
                index,
                look: hash(ctx.seed, 'resident', home, index)
            }
        });
    }
});
