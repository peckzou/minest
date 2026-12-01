import { below, columnIndex, inColumnBounds, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { DRESSING } from '../../style/dressing.js';
import { landUse } from '../urban/land-use.fact.js';
import { lucky } from './lib.js';
const RULE = 'D11.doorstep';
function matGround(plan, courts, cell, dir, drop) {
    let out = neighbor(cell, dir);
    for(let i = 0; i < drop && out !== NO_CELL; i++)out = below(out);
    if (out === NO_CELL) return null;
    if (plan.kinds.get(out) !== undefined) return null;
    if (plan.features.some((f)=>f.type === 'ramp' && f.cell !== undefined && f.dir !== undefined && [
            out,
            below(out)
        ].includes(neighbor(f.cell, f.dir)))) return null;
    const floor = plan.world.floors.get(out);
    if (floor === 'path') return {
        ground: 1,
        cell: out
    };
    if (floor === 'plaza') return {
        ground: 2,
        cell: out
    };
    if (floor !== undefined) return null;
    const x = keyX(out), z = keyZ(out);
    if (!inColumnBounds(x, z)) return null;
    if (plan.terrain.height[columnIndex(x, z)] === keyY(out)) return {
        ground: courts.has(out) ? 5 : 0,
        cell: out
    };
    const under = below(out);
    const u = under === NO_CELL ? undefined : plan.kinds.get(under);
    if (u === 'dock' && plan.features.some((f)=>f.cell === under)) return null;
    if (u === 'dock' || u === 'arch' || u === 'house') return {
        ground: 3,
        cell: out
    };
    if (u === 'marble') return {
        ground: 4,
        cell: out
    };
    return null;
}
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 890,
    about: 'Reads: door features and sockets on houses, facades (street or plaza in front, edge pieces), kinds, floors, terrain and courtyards (landUse) outside the door. Claims: the door socket.',
    find ({ facts, plan, dressing }) {
        const all = facades(facts);
        const out = [];
        const courts = new Set(landUse(facts).courtyards.flatMap((c)=>c.cells));
        const matted = new Set();
        const role = new Map();
        for (const p of dressing?.props ?? []){
            if (p.type !== 'role-prop') continue;
            const cell = Number(/@(\d+):/.exec(p.id)?.[1] ?? -1);
            role.set(cell, [
                ...role.get(cell) ?? [],
                p.variant ?? ''
            ]);
        }
        for (const f of plan.features){
            if (f.type !== 'door' || f.cell === undefined || f.dir === undefined) continue;
            if (f.variant === 'hatch' || f.variant === 'deck' || facts.kinds.get(f.cell) !== 'house') continue;
            const fc = all.at(f.cell, f.dir);
            const steps = f.params?.steps ?? 0;
            if (!fc || fc.drop > 1 || fc.drop === 1 && steps === 0) continue;
            const socket = (plan.socketsByOwner.get(f.id) ?? []).find((s)=>s.type === 'door');
            if (!socket) continue;
            const street = fc.street === 1 || fc.street === 2;
            const there = role.get(f.cell) ?? [];
            const busy = there.some((v)=>v !== 'lantern' && v !== 'net');
            let g = fc.edge === undefined ? matGround(plan, courts, f.cell, f.dir, fc.drop) : null;
            if (g && matted.has(g.cell)) g = null;
            if (g) matted.add(g.cell);
            const door = f.variant === 'shop' ? 1 : f.variant === 'double' ? 2 : 0;
            out.push({
                anchor: f.cell,
                structure: f.structure,
                key: f.id,
                data: {
                    socket: socket.id,
                    steps,
                    street,
                    lit: (street || fc.plaza === 1) && !there.includes('lantern'),
                    busy,
                    ground: g?.ground ?? null,
                    door
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.socket(c.data.socket)
        ],
    apply (c, out, ctx) {
        const d = c.data;
        const k = c.key ?? 0;
        const roll = (name, p)=>lucky(ctx.seed, RULE, c.anchor, `${k}:${name}`, p) ? 1 : 0;
        const house = c.structure === undefined ? undefined : ctx.plan.structures.get(c.structure);
        const { busy, lit } = d;
        const bicycle = d.street && !busy ? roll('bicycle', DRESSING.doorBicycle) : 0;
        const step = out.prop({
            type: 'doorstep',
            at: {
                socket: d.socket
            },
            params: {
                steps: d.steps,
                mat: d.ground === null ? 0 : 1,
                ground: d.ground ?? 0,
                door: d.door,
                pots: busy ? 0 : roll('pots', DRESSING.doorPots),
                barrel: busy ? 0 : roll('barrel', DRESSING.doorBarrel),
                bicycle,
                lantern: lit ? 1 : 0,
                flowers: hash(house?.seed ?? 1, 'flowers') % 5,
                look: hash(ctx.seed, RULE, c.anchor, k) % 1000
            }
        });
        if (lit) out.socket({
            type: 'lamp-head',
            owner: step,
            cell: c.anchor,
            structure: c.structure
        });
        if (bicycle) out.prop({
            type: 'door-bike',
            at: {
                socket: d.socket
            },
            params: {
                steps: d.steps,
                paint: hash(ctx.seed, RULE, 'paint', c.anchor, k) % 2
            }
        });
    }
});
