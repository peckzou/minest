import { keyY } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DRESSING } from '../../style/dressing.js';
import { clearways } from './clearways.fact.js';
import { lucky } from './lib.js';
const RULE = 'D15.dock-goods';
const CORNERS = [
    'ne',
    'se',
    'sw',
    'nw'
];
const EDGES = [
    'n',
    'e',
    's',
    'w'
];
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 850,
    about: 'Reads: dock structures and roles, pier-head, ramp and dock-goods features, clearways. Claims: the floor slot of each thing, one thing per deck cell.',
    find ({ facts, plan, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'dock') continue;
            const role = plan.roles.get(s.id)?.role;
            if (role === 'port') continue;
            const skip = new Set();
            for (const f of plan.featuresByStructure.get(s.id) ?? []){
                if ((f.type === 'pier-head' || f.type === 'ramp' || f.type === 'dock-goods' || f.type === 'dock-crane') && f.cell !== undefined) skip.add(f.cell);
            }
            const deck = s.cells.filter((c)=>!skip.has(c) && !facts.kinds.has(c + (1 << 12)) && keyY(c) < 30).map((c)=>c + (1 << 12));
            const pick = (cell, from, salt)=>{
                const start = hash(seed, RULE, salt, cell) % from.length;
                for(let i = 0; i < from.length; i++){
                    const pos = from[(start + i) % from.length];
                    if (clear.free(cell, pos)) return pos;
                }
                return undefined;
            };
            const rack = s.cells.length >= 4 && deck.length ? deck[hash(s.seed, RULE, 'rack') % deck.length] : -1;
            for (const cell of deck){
                let thing;
                if (cell === rack) thing = 'nets';
                else if (lucky(seed, RULE, cell, 'rope', DRESSING.dockRope)) thing = 'rope';
                else if (lucky(seed, RULE, cell, 'pots', DRESSING.dockPots)) thing = 'pots';
                else if (role === 'quay' && lucky(seed, RULE, cell, 'crates', DRESSING.dockCrates)) thing = hash(seed, RULE, 'kind', cell) % 2 ? 'crates' : 'barrels';
                if (!thing) continue;
                const pos = thing === 'crates' || thing === 'barrels' ? clear.free(cell, 'c') ? 'c' : undefined : pick(cell, thing === 'nets' ? EDGES : CORNERS, thing);
                if (pos) out.push({
                    anchor: cell,
                    structure: s.id,
                    data: {
                        thing,
                        pos
                    }
                });
            }
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.anchor, c.data.pos),
            slot.custom(RULE, c.anchor)
        ],
    apply (c, out, ctx) {
        const at = {
            cell: c.anchor,
            pos: c.data.pos
        };
        const look = hash(ctx.seed, RULE, 'look', c.anchor) % 1000;
        const thing = c.data.thing;
        if (thing === 'rope') out.prop({
            type: 'rope-coil',
            at
        });
        else if (thing === 'pots') out.prop({
            type: 'lobster-pot',
            at,
            params: {
                look
            }
        });
        else if (thing === 'nets') out.prop({
            type: 'net-rack',
            at,
            params: {
                look
            }
        });
        else out.prop({
            type: 'goods-stack',
            variant: thing,
            at,
            params: {
                look
            }
        });
    }
});
