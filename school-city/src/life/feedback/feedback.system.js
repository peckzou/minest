import { cellFloorCenter, CELL_H, SEA_Y, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { identity, positionOf } from '../../core/mat4.js';
import { rand } from '../../core/rand.js';
import { registriesFor } from '../../render/registries.js';
import { EDGE_ID_BASE } from '../../resolve/plan.js';
import { FEEDBACK } from '../../style/animation.js';
import { defineSystem } from '../api.js';
import { fxOf } from '../fx/fx.js';
import { arc, easeIn, easeInOut, easeOut, lerp, pop, settle } from '../motion/ease.js';
import { mulInto, place, squash } from '../motion/pose.js';
import { carryTable } from './carry.js';
import { takeCelebrations } from './celebrate.js';
import { cellCentre, changedStructures, diffTowns, edgeCentre, footOf, isFloorStructure } from './diff.js';
const RING = {
    actor: 'dust-ring'
};
const DUST = [
    0,
    1,
    2,
    3
].map((look)=>({
        actor: 'puff',
        variant: 'dust',
        params: {
            look
        }
    }));
const POPS = [
    0,
    1,
    2,
    3
].map((look)=>({
        actor: 'puff',
        variant: 'pop',
        params: {
            look
        }
    }));
const SPARKLES = [
    0,
    1
].map((look)=>({
        actor: 'sparkle',
        params: {
            look
        }
    }));
const TAU = Math.PI * 2;
const REST = identity();
export function landingAt(t) {
    const impact = FEEDBACK.landImpact;
    if (t < impact) {
        const f = t / impact;
        return {
            drop: FEEDBACK.landDrop * (1 - f * f),
            tall: 1 + 0.05 * f
        };
    }
    const u = (t - impact) / (1 - impact);
    const a = 0.26, b = 0.62;
    let tall;
    if (u < a) tall = lerp(1.05, FEEDBACK.landSquash, easeOut(u / a));
    else if (u < b) tall = lerp(FEEDBACK.landSquash, FEEDBACK.landStretch, easeInOut((u - a) / (b - a)));
    else tall = lerp(FEEDBACK.landStretch, 1, easeInOut((u - b) / (1 - b)));
    return {
        drop: 0,
        tall: t >= 1 ? 1 : tall
    };
}
export function wobbleAt(t) {
    return FEEDBACK.wobbleDegrees * Math.PI / 180 * settle(t, FEEDBACK.wobbleCycles);
}
export function morphAt(t) {
    return t >= 1 ? 1 : lerp(FEEDBACK.morphSquash, 1, pop(t));
}
export function riseAt(t) {
    if (t >= 1) return 0;
    if (t < 0.4) return -1 + 1.16 * easeOut(t / 0.4);
    const u = (t - 0.4) / 0.6;
    return 0.16 * Math.cos(u * Math.PI * 1.5) * (1 - u);
}
export function sinkAt(t) {
    if (t >= 1) return {
        drop: 0,
        tall: 1
    };
    if (t < 0.5) return {
        drop: 1 - easeInOut(t / 0.5),
        tall: 1
    };
    const u = (t - 0.5) / 0.5;
    return {
        drop: 0,
        tall: 1 - 0.06 * Math.sin(u * Math.PI) * (1 - u)
    };
}
const bulge = (tall)=>1 + (1 - tall) * 0.55;
const ampOf = (cells)=>Math.max(FEEDBACK.landMin, 1 / (1 + FEEDBACK.landHeavy * Math.max(0, cells - 1)));
function poseAct(a) {
    const t = Math.min(1, a.age / a.time);
    if (a.kind === 'land') {
        const { drop, tall } = landingAt(t);
        const h = 1 + (tall - 1) * a.amp;
        const w = bulge(h);
        squash(a.px, a.py, a.pz, w, h, w, drop * CELL_H * Math.max(a.amp, 0.22), 0, 0, a.m);
    } else if (a.kind === 'wobble') {
        const lean = wobbleAt(t) * a.amp;
        squash(a.px, a.py, a.pz, 1, 1, 1, 0, lean * a.dz, -lean * a.dx, a.m);
    } else if (a.kind === 'ride') {
        if ((a.dy ?? 1) > 0) squash(a.px, a.py, a.pz, 1, 1, 1, riseAt(t) * CELL_H, 0, 0, a.m);
        else {
            const { drop, tall } = sinkAt(t);
            const w = bulge(tall);
            squash(a.px, a.py, a.pz, w, tall, w, drop * CELL_H, 0, 0, a.m);
        }
    } else if (a.kind === 'unlock') {
        const s = t >= 1 ? 1 : Math.max(0.02, pop(t));
        squash(a.px, a.py, a.pz, s, s, s, 0, 0, 0, a.m);
    } else if (a.kind === 'morph') {
        const h = 1 + (morphAt(t) - 1) * Math.max(a.amp, 0.4);
        const w = bulge(h);
        squash(a.px, a.py, a.pz, w, h, w, 0, 0, 0, a.m);
    } else {
        const s = Math.max(0.001, 1 - easeIn(t));
        squash(a.px, a.py, a.pz, s, s, s, arc(t) * 0.07, 0, 0, a.m);
    }
    a.handle.setMatrix(a.m);
}
function finish(state, stage, a) {
    if (a.kind !== 'vanish') a.handle.setMatrix(REST);
    a.handle.release();
    if (state.byStructure.get(a.structure) === a) {
        state.byStructure.delete(a.structure);
        carryTable(stage).delete(a.structure);
    }
    for (const h of a.carried)h.setMatrix(h.base);
}
function propsOn(state, stage, shape, id) {
    const dressing = state.dressing;
    const features = shape.featuresByStructure.get(id);
    if (!dressing || !features || features.length === 0) return [];
    const owners = new Set();
    for (const f of features)owners.add(f.id);
    const out = [];
    for (const p of dressing.props){
        const at = p.at;
        if (!('socket' in at)) continue;
        const cut = at.socket.lastIndexOf('/');
        if (cut <= 0 || !owners.has(at.socket.slice(0, cut))) continue;
        const h = stage.instance(p.id);
        if (h) out.push(h);
    }
    return out;
}
function start(state, ctx, shape, kind, s, pivot, time, lean) {
    const old = state.byStructure.get(s.id);
    if (old && old.kind === 'land' && kind !== 'vanish' && kind !== 'unlock' && old.age < old.time * 0.7) return old;
    if (old) {
        finish(state, ctx.stage, old);
        state.acts = state.acts.filter((a)=>a !== old);
    }
    const handle = ctx.stage.liftStructure(s.id);
    if (!handle) return null;
    const size = s.cells.length + s.edges.length;
    const act = {
        kind,
        structure: s.id,
        handle,
        age: 0,
        time,
        px: pivot[0],
        py: pivot[1],
        pz: pivot[2],
        amp: kind === 'wobble' ? Math.min(1, Math.max(0.35, 1.3 - 0.05 * size)) : ampOf(size),
        dx: lean?.[0] ?? 0,
        dz: lean?.[1] ?? 0,
        dusted: false,
        m: identity(),
        carried: propsOn(state, ctx.stage, shape, s.id)
    };
    state.acts.push(act);
    state.byStructure.set(s.id, act);
    carryTable(ctx.stage).set(s.id, act.m);
    poseAct(act);
    for (const h of act.carried)h.setMatrix(mulInto(state.scratch, act.m, h.base));
    return act;
}
function dust(state, ctx, x, y, z, size) {
    const fx = fxOf(ctx.stage);
    const k = state.n++;
    const busy = state.clock - state.lastDust < FEEDBACK.dustTime * 0.5;
    state.lastDust = state.clock;
    if (busy) size *= 0.65;
    const turn = rand(ctx.seed, 'dust', k) * TAU;
    const reach = FEEDBACK.dustReach * size;
    if (!busy) {
        fx.play(RING, FEEDBACK.dustTime * 0.62, (t, m)=>{
            const r = lerp(0.5 * size, reach * 1.08, easeOut(t));
            place(x, y, z, turn, r, 1, r, m);
        }, {
            smooth: true
        });
    }
    const count = Math.round(FEEDBACK.dustPuffs * (size < 1 ? 0.6 : 1) * (busy ? 0.5 : 1));
    for(let i = 0; i < count; i++){
        const a = turn + (i + rand(ctx.seed, 'dust', k, i, 'a') * 0.7) / count * TAU;
        const far = reach * (0.8 + 0.4 * rand(ctx.seed, 'dust', k, i, 'r'));
        const big = FEEDBACK.dustSize * size * (0.75 + 0.6 * rand(ctx.seed, 'dust', k, i, 's'));
        const cos = Math.cos(a), sin = Math.sin(a);
        fx.play(DUST[i % DUST.length], FEEDBACK.dustTime * (0.75 + 0.5 * rand(ctx.seed, 'dust', k, i, 't')), (t, m)=>{
            const d = lerp(0.46 * size, far, easeOut(t));
            const s = big * (t < 0.2 ? lerp(0.5, 1, t / 0.2) : 1 - easeIn((t - 0.2) / 0.8));
            place(x + cos * d, y + s * 0.3 + arc(t) * 0.07 * size, z + sin * d, a, s, s, s, m);
        }, {
            smooth: true
        });
    }
}
function burst(state, ctx, x, y, z, count, size) {
    const fx = fxOf(ctx.stage);
    const k = state.n++;
    for(let i = 0; i < count; i++){
        const a = (i + rand(ctx.seed, 'burst', k, i, 'a')) / count * TAU;
        const up = 0.15 + 0.5 * rand(ctx.seed, 'burst', k, i, 'u');
        const far = size * (0.35 + 0.3 * rand(ctx.seed, 'burst', k, i, 'r'));
        const big = size * (0.2 + 0.14 * rand(ctx.seed, 'burst', k, i, 's'));
        const cos = Math.cos(a), sin = Math.sin(a);
        fx.play(POPS[i % POPS.length], FEEDBACK.removeTime * (1.2 + 0.8 * rand(ctx.seed, 'burst', k, i, 't')), (t, m)=>{
            const d = far * easeOut(t);
            const s = big * (t < 0.25 ? lerp(0.4, 1, easeOut(t / 0.25)) : 1 - easeIn((t - 0.25) / 0.75));
            place(x + cos * d, y + up * size * easeOut(t), z + sin * d, a, s, s, s, m);
        }, {
            smooth: true
        });
    }
}
function sparkle(state, ctx, x, y, z) {
    const fx = fxOf(ctx.stage);
    const k = state.n++;
    const count = Math.round(FEEDBACK.sparkles);
    for(let i = 0; i < count; i++){
        const a = (i + 0.5 * rand(ctx.seed, 'spark', k, i, 'a')) / count * TAU;
        const up = 0.25 + 0.6 * rand(ctx.seed, 'spark', k, i, 'u');
        const far = FEEDBACK.sparkleReach * (0.7 + 0.5 * rand(ctx.seed, 'spark', k, i, 'r'));
        const big = 0.2 + 0.12 * rand(ctx.seed, 'spark', k, i, 's');
        const spin = (rand(ctx.seed, 'spark', k, i, 'w') - 0.5) * 9;
        const cos = Math.cos(a), sin = Math.sin(a);
        fx.play(SPARKLES[i % SPARKLES.length], FEEDBACK.sparkleTime * (0.8 + 0.4 * rand(ctx.seed, 'spark', k, i, 't')), (t, m)=>{
            const d = far * easeOut(t);
            const s = big * (t < 0.3 ? pop(t / 0.3) : 1 - easeIn((t - 0.3) / 0.7));
            place(x + cos * d, y + up * easeOut(t), z + sin * d, a + spin * t, s, s, s, m);
        }, {
            smooth: true,
            delay: i * 0.012
        });
    }
}
function stars(state, ctx, x, y, z, size, scale) {
    const fx = fxOf(ctx.stage);
    const k = state.n++;
    const count = Math.round(FEEDBACK.unlockStars);
    const reach = FEEDBACK.unlockReach * Math.min(2, Math.max(1, Math.sqrt(size))) * scale;
    for(let i = 0; i < count; i++){
        const a = (i + 0.6 * rand(ctx.seed, 'unlock', k, i, 'a')) / count * TAU;
        const high = i % 3 === 0;
        const up = ((high ? 1.0 : 0.45) + 0.5 * rand(ctx.seed, 'unlock', k, i, 'u')) * scale;
        const far = reach * (high ? 0.55 : 0.85 + 0.35 * rand(ctx.seed, 'unlock', k, i, 'r'));
        const big = FEEDBACK.unlockStarSize * scale * (high ? 0.7 : 0.85 + 0.35 * rand(ctx.seed, 'unlock', k, i, 's'));
        const spin = (rand(ctx.seed, 'unlock', k, i, 'w') - 0.5) * 7;
        const cos = Math.cos(a), sin = Math.sin(a);
        const life = FEEDBACK.unlockStarTime * (0.8 + 0.35 * rand(ctx.seed, 'unlock', k, i, 't'));
        fx.play(SPARKLES[i % SPARKLES.length], life, (t, m)=>{
            const d = far * easeOut(t);
            const lift = up * (easeOut(Math.min(1, t * 1.6)) - 0.35 * t * t);
            const s = big * (t < 0.18 ? pop(t / 0.18) : t > 0.7 ? 1 - easeIn((t - 0.7) / 0.3) : 1);
            place(x + cos * d, y + 0.15 + lift, z + sin * d, a + spin * t, s, s, s, m);
        }, {
            smooth: true,
            delay: 0.04 + i % 7 * 0.018
        });
    }
}
function unlock(state, ctx, c) {
    const shape = state.shape;
    const s = c.structure === undefined || !shape ? undefined : shape.structures.get(c.structure);
    if (s && shape) {
        const act = start(state, ctx, shape, 'unlock', s, footOf(s), FEEDBACK.unlockTime);
        if (act) act.dusted = true;
    }
    stars(state, ctx, c.at[0], c.at[1], c.at[2], c.size ?? 1, Math.min(4, Math.max(1, c.scale ?? 1)));
}
function shapeChanged(state, ctx, prev, next) {
    const d = diffTowns(prev, next);
    state.editAt = null;
    if (d.count === 0 || !d.centre) return;
    if (d.count > FEEDBACK.quietAbove) return;
    state.editAt = d.centre;
    const busy = new Set();
    if (d.ground.size > 0) groundMoved(state, ctx, prev, next, d, busy);
    const land = (cell, time)=>{
        const id = next.structureAt.get(cell);
        const s = id === undefined ? undefined : next.structures.get(id);
        if (!s || busy.has(s.id)) return;
        busy.add(s.id);
        start(state, ctx, next, 'land', s, cellFloorCenter(cell), time);
    };
    for (const c of d.placed)land(c, FEEDBACK.landTime);
    for (const c of d.morphed){
        const id = next.structureAt.get(c);
        const s = id === undefined ? undefined : next.structures.get(id);
        const p = cellCentre(c);
        sparkle(state, ctx, p[0], p[1], p[2]);
        if (!s || busy.has(s.id)) continue;
        busy.add(s.id);
        start(state, ctx, next, 'morph', s, cellFloorCenter(c), FEEDBACK.morphTime);
    }
    for (const c of d.altered){
        const id = next.structureAt.get(c);
        const s = id === undefined ? undefined : next.structures.get(id);
        if (!s || busy.has(s.id)) continue;
        busy.add(s.id);
        start(state, ctx, next, 'morph', s, cellFloorCenter(c), FEEDBACK.morphTime);
    }
    for (const c of d.floorsLaid){
        const id = next.floorAt.get(c);
        const s = id === undefined ? undefined : next.structures.get(id);
        const p = cellFloorCenter(c);
        if (s && !busy.has(s.id) && s.cells.length <= 2) {
            busy.add(s.id);
            const act = start(state, ctx, next, 'land', s, p, FEEDBACK.landTime);
            if (act) act.dusted = true;
        }
        dust(state, ctx, p[0], p[1], p[2], 0.62);
    }
    for (const e of d.edgesPlaced){
        const id = next.edgeAt.get(e);
        const s = id === undefined ? undefined : next.structures.get(id);
        const p = edgeCentre(e);
        if (s && !busy.has(s.id) && s.cells.length + s.edges.length <= 3) {
            busy.add(s.id);
            const act = start(state, ctx, next, 'land', s, p, FEEDBACK.landTime);
            if (act) act.dusted = true;
        }
        dust(state, ctx, p[0], p[1], p[2], 0.5);
    }
    const ghosts = new Set();
    for (const c of d.erased.slice(0, 6)){
        const p = cellCentre(c);
        burst(state, ctx, p[0], p[1], p[2], Math.round(FEEDBACK.removePuffs), 1);
        const id = prev.structureAt.get(c);
        const s = id === undefined ? undefined : prev.structures.get(id);
        if (!s || ghosts.has(s.id) || next.structures.has(s.id) || s.cells.length + s.edges.length > FEEDBACK.removeCells) continue;
        if (s.cells.some((cell)=>next.world.blocks.has(cell)) || s.edges.some((e)=>next.world.edges.has(e))) continue;
        ghosts.add(s.id);
        vanish(state, ctx, prev, s, cellFloorCenter(c));
    }
    for (const c of d.floorsLifted.slice(0, 6)){
        const p = cellFloorCenter(c);
        burst(state, ctx, p[0], p[1] + 0.05, p[2], 3, 0.55);
    }
    for (const e of d.edgesErased.slice(0, 6)){
        const p = edgeCentre(e);
        burst(state, ctx, p[0], p[1] + 0.2, p[2], 3, 0.55);
    }
    const [ex, , ez] = d.centre;
    const near = [];
    for (const s of changedStructures(prev, next)){
        if (busy.has(s.id) || isFloorStructure(s.id)) continue;
        const size = s.cells.length + s.edges.length;
        if (size > FEEDBACK.wobbleCells || s.id >= EDGE_ID_BASE && size > 6) continue;
        const foot = footOf(s);
        near.push({
            s,
            foot,
            dist: Math.hypot(foot[0] - ex, foot[2] - ez)
        });
    }
    near.sort((a, b)=>a.dist - b.dist || a.s.id - b.s.id);
    for (const { s, foot, dist } of near.slice(0, FEEDBACK.wobbleMax)){
        const away = dist > 1e-3 ? [
            (foot[0] - ex) / dist,
            (foot[2] - ez) / dist
        ] : [
            1,
            0
        ];
        start(state, ctx, next, 'wobble', s, foot, FEEDBACK.wobbleTime, away);
    }
}
function groundMoved(state, ctx, prev, next, d, busy) {
    for (const c of d.carried){
        const id = next.structureAt.get(c);
        const s = id === undefined ? undefined : next.structures.get(id);
        if (!s || busy.has(s.id)) continue;
        busy.add(s.id);
        const act = start(state, ctx, next, 'ride', s, footOf(s), FEEDBACK.landTime * 1.25);
        if (act) {
            act.dy = d.ground.get((c & 255) + (c >> 8 & 255) * SIZE_X) ?? 1;
            act.dusted = true;
            poseAct(act);
        }
    }
    let n = 0;
    const most = d.ground.size > 9 ? 0.45 : 1;
    for (const [i, dy] of d.ground){
        if (n++ > 24) break;
        if (most < 1 && rand(ctx.seed, 'ground', state.n, i) > most) continue;
        const x = i % SIZE_X + 0.5, z = Math.floor(i / SIZE_X) + 0.5;
        const was = prev.terrain.height[i], now = next.terrain.height[i];
        if (now === 0 && was > 0) {
            const from = waterSide(prev, next, i);
            if (from) rush(state, ctx, x, z, from[0], from[1], from[2]);
            else burst(state, ctx, x, SEA_Y + 0.05, z, 4, 0.8);
        } else if (was === 0) burst(state, ctx, x, SEA_Y + 0.05, z, 4, 0.8);
        else dust(state, ctx, x, Math.max(was, now) * CELL_H, z, dy > 0 ? 0.85 : 0.6);
    }
}
function waterSide(prev, next, i) {
    const first = new Map([
        [
            i,
            -1
        ]
    ]);
    const depth = new Map([
        [
            i,
            0
        ]
    ]);
    const queue = [
        i
    ];
    for(let k = 0; k < queue.length && k < 64; k++){
        const c = queue[k];
        const cx = c % SIZE_X, cz = Math.floor(c / SIZE_X);
        for (const [dx, dz] of [
            [
                1,
                0
            ],
            [
                -1,
                0
            ],
            [
                0,
                1
            ],
            [
                0,
                -1
            ]
        ]){
            const nx = cx + dx, nz = cz + dz;
            if (nx < 0 || nz < 0 || nx >= SIZE_X || nz >= SIZE_Z) continue;
            const j = nx + nz * SIZE_X;
            if (first.has(j) || next.terrain.height[j] !== 0) continue;
            const step = c === i ? j : first.get(c);
            if (prev.terrain.height[j] === 0) {
                const sx = step % SIZE_X - i % SIZE_X, sz = Math.floor(step / SIZE_X) - Math.floor(i / SIZE_X);
                return [
                    -sx,
                    -sz,
                    depth.get(c) * 0.045
                ];
            }
            first.set(j, step);
            depth.set(j, depth.get(c) + 1);
            queue.push(j);
        }
    }
    return null;
}
function rush(state, ctx, x, z, dx, dz, delay) {
    const fx = fxOf(ctx.stage);
    const k = state.n++;
    const along = Math.atan2(dz, dx);
    for(let n = 0; n < 4; n++){
        const side = (rand(ctx.seed, 'rush', k, n) - 0.5) * 0.7;
        const big = 0.16 + 0.1 * rand(ctx.seed, 'rush', k, n, 's');
        fx.play(POPS[n % POPS.length], FEEDBACK.dustTime * 1.1, (t, m)=>{
            const d = -0.55 + 1.1 * easeOut(t);
            const s = big * (t < 0.2 ? lerp(0.4, 1, t / 0.2) : 1 - easeIn((t - 0.2) / 0.8));
            place(x + dx * d - dz * side, SEA_Y + 0.04 + arc(t) * 0.05, z + dz * d + dx * side, along, s, s * 0.6, s, m);
        }, {
            smooth: true,
            delay: delay + n * 0.03
        });
    }
}
function vanish(state, ctx, prev, s, pivot) {
    let handle;
    try {
        const reg = registriesFor(prev);
        handle = ctx.stage.spawnMesh(reg.generators.build(s, prev, reg.parts).mesh, identity());
    } catch  {
        return;
    }
    const act = {
        kind: 'vanish',
        structure: -1 - state.n++,
        handle,
        age: 0,
        time: FEEDBACK.removeTime,
        px: pivot[0],
        py: pivot[1],
        pz: pivot[2],
        amp: 1,
        dx: 0,
        dz: 0,
        dusted: true,
        m: identity(),
        carried: []
    };
    state.acts.push(act);
    poseAct(act);
}
function dressingChanged(state, ctx, next) {
    const prev = state.dressing;
    state.dressing = next;
    const stage = ctx.stage;
    const at = state.editAt;
    const fresh = [];
    const seen = new Set();
    for (const p of next.props){
        seen.add(p.id);
        const h = stage.instance(p.id);
        if (!h) continue;
        const pos = positionOf(h.base);
        if (prev && at && !state.where.has(p.id) && !SEASONAL.has(p.type)) fresh.push({
            id: p.id,
            dist: Math.hypot(pos[0] - at[0], pos[2] - at[2])
        });
        state.where.set(p.id, pos);
    }
    if (prev && at) {
        const gone = [];
        for (const [id, pos] of state.where){
            if (!seen.has(id)) gone.push({
                pos,
                dist: Math.hypot(pos[0] - at[0], pos[2] - at[2])
            });
        }
        gone.sort((a, b)=>a.dist - b.dist);
        for (const g of gone.slice(0, FEEDBACK.popOutMax))burst(state, ctx, g.pos[0], g.pos[1] + 0.12, g.pos[2], 3, 0.45);
    }
    for (const id of state.where.keys())if (!seen.has(id)) state.where.delete(id);
    state.pops = state.pops.filter((p)=>seen.has(p.id));
    for (const p of state.pops){
        p.handle = stage.instance(p.id);
        if (p.age < 0) p.handle?.setVisible(false);
    }
    if (fresh.length > 0 && fresh.length <= 80) {
        fresh.sort((a, b)=>a.dist - b.dist || (a.id < b.id ? -1 : 1));
        const gap = FEEDBACK.popGap * Math.min(1, FEEDBACK.popMany / fresh.length);
        const waiting = new Set(state.pops.map((p)=>p.id));
        fresh.forEach((f, i)=>{
            if (waiting.has(f.id)) return;
            const handle = stage.instance(f.id);
            handle?.setVisible(false);
            state.pops.push({
                id: f.id,
                handle,
                age: -(0.06 + i * gap)
            });
        });
    }
    state.editAt = null;
    for (const a of state.acts){
        if (a.kind === 'vanish' || a.structure < 0) continue;
        for (const h of a.carried)h.setMatrix(mulInto(state.scratch, a.m, h.base));
    }
}
const SEASONAL = new Set([
    'festival-lights',
    'wreath',
    'festival-tree',
    'snowman'
]);
export default defineSystem({
    id: 'feedback',
    order: 10,
    create: ()=>({
            acts: [],
            byStructure: new Map(),
            pops: [],
            dressing: null,
            shape: null,
            where: new Map(),
            editAt: null,
            n: 0,
            scratch: identity(),
            clock: 0,
            lastDust: -1
        }),
    sync (state, next, prev, ctx) {
        state.shape = next.shape;
        if (prev && next.shape !== prev.shape) shapeChanged(state, ctx, prev.shape, next.shape);
        if (next.dressing && next.dressing !== state.dressing) dressingChanged(state, ctx, next.dressing);
    },
    update (state, dt, _signals, ctx) {
        state.clock += dt;
        for (const c of takeCelebrations(ctx.stage))unlock(state, ctx, c);
        if (state.acts.length > 0) {
            let kept = 0;
            for (const a of state.acts){
                a.age += dt;
                if (a.age >= a.time) {
                    if (a.kind === 'land' && !a.dusted) dust(state, ctx, a.px, a.py, a.pz, 1);
                    finish(state, ctx.stage, a);
                    continue;
                }
                poseAct(a);
                for (const h of a.carried)h.setMatrix(mulInto(state.scratch, a.m, h.base));
                if (a.kind === 'land' && !a.dusted && a.age >= a.time * FEEDBACK.landImpact) {
                    a.dusted = true;
                    dust(state, ctx, a.px, a.py, a.pz, 1);
                }
                state.acts[kept++] = a;
            }
            state.acts.length = kept;
        }
        if (state.pops.length > 0) {
            let kept = 0;
            for (const p of state.pops){
                const before = p.age;
                p.age += dt;
                if (p.age < 0) {
                    state.pops[kept++] = p;
                    continue;
                }
                const h = p.handle;
                if (!h) continue;
                if (before < 0) h.setVisible(true);
                if (p.age >= FEEDBACK.popTime) {
                    h.setMatrix(h.base);
                    continue;
                }
                const s = Math.max(0.001, pop(p.age / FEEDBACK.popTime));
                const b = h.base;
                const m = state.scratch;
                for(let i = 0; i < 12; i++)m[i] = b[i] * s;
                m[3] = m[7] = m[11] = 0;
                m[12] = b[12];
                m[13] = b[13];
                m[14] = b[14];
                m[15] = 1;
                h.setMatrix(m);
                state.pops[kept++] = p;
            }
            state.pops.length = kept;
        }
    },
    dispose (state, ctx) {
        for (const a of state.acts)finish(state, ctx.stage, a);
        state.acts = [];
        for (const p of state.pops){
            p.handle?.setVisible(true);
            if (p.handle) p.handle.setMatrix(p.handle.base);
        }
        state.pops = [];
    }
});
