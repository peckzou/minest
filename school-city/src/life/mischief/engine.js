import { CELL_H, columnIndex, DIR4, edgeOf, inColumnBounds, key, KEY_LEVEL, keyX, keyY, keyZ, NO_CELL, SIZE_Y } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { structureStyle } from '../../resolve/structures.js';
import { BLAST, FIRE } from '../../style/damage.js';
import { MEND_STEPS, packRuin, ruinCause, ruinMending, ruinSettling, ruinStage, unpackRuin } from '../../world/damage.js';
export const STEP = 0.1;
const CATCH = {
    house: 0.7,
    windmill: 0.9,
    stall: 1,
    fence: 0.95,
    tree: 0.85,
    dock: 0.55,
    arch: 0.04,
    stairs: 0.05,
    tower: 0.08,
    lighthouse: 0.08,
    marble: 0.02,
    pillar: 0.02,
    wall: 0.02,
    fountain: 0
};
const STONE = new Set([
    'arch',
    'stairs',
    'tower',
    'lighthouse',
    'marble',
    'pillar',
    'wall',
    'fountain'
]);
const STYLE_CATCH = {
    1: 0.65,
    2: 1,
    3: 1,
    4: 0.55,
    5: 0.95,
    6: 0.5
};
export function createMischiefEngine(seed) {
    let shape = null;
    let world = null;
    const fires = new Map();
    const pending = new Map();
    const settling = new Map();
    let tick = 0;
    let acc = 0;
    const ruinOf = (cell)=>pending.get(cell) ?? world?.blocks.get(cell)?.ruin ?? 0;
    const setRuin = (cell, ruin)=>{
        if (!world?.blocks.has(cell)) return;
        if ((world.blocks.get(cell).ruin ?? 0) === ruin) pending.delete(cell);
        else pending.set(cell, ruin);
    };
    const kindOf = (cell)=>shape?.kinds.get(cell);
    const catchOf = (cell)=>{
        const k = kindOf(cell);
        if (!k) return 0;
        if (k === 'house' && shape) {
            const sid = shape.structureAt.get(cell);
            const s = sid === undefined ? undefined : shape.structures.get(sid);
            const style = s ? structureStyle(shape.world, s) : 0;
            return STYLE_CATCH[style] ?? CATCH.house;
        }
        return CATCH[k] ?? 0;
    };
    const afloatAt = (cell)=>kindOf(cell) === 'dock' || keyY(cell) > 0 && kindOf(cell - KEY_LEVEL) === 'dock';
    const fallFrom = (cell, ox, oz)=>kindOf(cell) === 'tree' || afloatAt(cell) ? Math.abs(ox) > Math.abs(oz) ? ox > 0 ? 2 : 4 : oz > 0 ? 3 : 1 : 0;
    const stoneAt = (cell)=>{
        const k = kindOf(cell);
        return k !== undefined && STONE.has(k);
    };
    const hitAt = new Map();
    const worsen = (cell, cause, stage, settle = false, fall = 0)=>{
        hitAt.set(cell, tick);
        const now = ruinOf(cell);
        const cur = ruinStage(now);
        const burnsSite = cause === 'fire' && ruinMending(now);
        if (stage <= cur && !(ruinMending(now) && stage > 0 && !burnsSite)) return false;
        const s = Math.max(stage, cur);
        const keepCause = stage <= cur ? ruinCause(now) : cause;
        const d = unpackRuin(now);
        setRuin(cell, packRuin({
            stage: s,
            cause: keepCause,
            settling: settle || ruinSettling(now),
            fall,
            mending: burnsSite,
            progress: burnsSite ? d.progress : 0
        }));
        if (settle) settling.set(cell, tick + Math.round(BLAST.settle / STEP));
        return true;
    };
    const collapse = (cell, cause, settle)=>{
        if (!shape) return;
        const sid = shape.structureAt.get(cell);
        for(let y = keyY(cell) + 1;; y++){
            const up = key(keyX(cell), y, keyZ(cell));
            if (y >= SIZE_Y || shape.structureAt.get(up) !== sid || sid === undefined) break;
            worsen(up, cause, 3, settle);
        }
    };
    const fireAt = (cell)=>{
        let f = fires.get(cell);
        if (!f) fires.set(cell, f = {
            cell,
            heat: 0,
            burning: false,
            intensity: 0,
            burnt: 0,
            age: 0,
            done: false
        });
        return f;
    };
    const light = (cell)=>{
        if (!world?.blocks.has(cell)) return false;
        const c = catchOf(cell);
        if (c <= 0) return false;
        const f = fireAt(cell);
        if (f.burning || f.done) return false;
        const ruin = ruinOf(cell);
        if (ruinStage(ruin) === 3 && ruinCause(ruin) === 'fire') return false;
        f.burning = true;
        f.heat = 1;
        f.intensity = Math.max(f.intensity, 0.18);
        f.age = 0;
        f.burnt = Math.max(f.burnt, ruinCause(ruin) === 'fire' ? [
            0,
            FIRE.scorchedAt,
            FIRE.halfAt,
            FIRE.outAt
        ][ruinStage(ruin)] : 0);
        if (ruinMending(ruin)) setRuin(cell, packRuin({
            stage: Math.max(1, ruinStage(ruin)),
            cause: 'fire',
            mending: true,
            progress: unpackRuin(ruin).progress
        }));
        return true;
    };
    const blocked = (a, b)=>{
        if (!world) return false;
        const ax = keyX(a), az = keyZ(a), bx = keyX(b), bz = keyZ(b);
        const dx = bx - ax, dz = bz - az;
        if (Math.abs(dx) + Math.abs(dz) === 1) {
            const d = DIR4.findIndex(([x, z])=>x === dx && z === dz);
            for (const y of [
                keyY(a),
                keyY(b)
            ]){
                const e = edgeOf(key(ax, y, az), d);
                if (e !== NO_CELL && world.edges.get(e) === 'wall') return true;
            }
            return false;
        }
        const mx = ax + Math.round(dx / 2), mz = az + Math.round(dz / 2);
        if (mx === ax && mz === az || mx === bx && mz === bz) return false;
        const mid = key(mx, keyY(a), mz);
        return stoneAt(mid) || blocked(a, mid);
    };
    const spread = (f, env, dt)=>{
        if (!shape || !world) return;
        const c = f.cell;
        const x = keyX(c), y = keyY(c), z = keyZ(c);
        const sid = shape.structureAt.get(c);
        const wind = env.wind(x + 0.5, z + 0.5);
        const r = Math.ceil(FIRE.reach + FIRE.windReach * wind.strength);
        for(let dy = -1; dy <= 2; dy++){
            for(let dz = -r; dz <= r; dz++){
                for(let dx = -r; dx <= r; dx++){
                    if (dx === 0 && dz === 0 && dy === 0) continue;
                    const tx = x + dx, ty = y + dy, tz = z + dz;
                    if (!inColumnBounds(tx, tz) || ty < 0 || ty >= SIZE_Y) continue;
                    const t = key(tx, ty, tz);
                    if (!world.blocks.has(t)) continue;
                    const catchT = catchOf(t);
                    if (catchT <= 0) continue;
                    const other = fires.get(t);
                    if (other?.burning || other?.done) continue;
                    let rate;
                    const same = sid !== undefined && shape.structureAt.get(t) === sid;
                    const d = Math.hypot(dx, dz);
                    if (same && dx === 0 && dz === 0) rate = dy > 0 ? dy === 1 ? FIRE.climb : 0 : FIRE.within * 0.3;
                    else if (same && d <= 1 && dy === 0) rate = FIRE.within;
                    else if (same && d <= 1) rate = FIRE.within * 0.4;
                    else {
                        if (dy > 1 || dy < -1) continue;
                        const cos = d > 0 ? (dx * wind.dirX + dz * wind.dirZ) / d : 0;
                        const along = Math.max(0, cos) * wind.strength;
                        const limit = FIRE.reach + FIRE.windReach * along;
                        if (d > limit) continue;
                        const fall = d <= 1 ? 1 : Math.max(0, 1 - (d - 1) / Math.max(0.05, limit - 1 + 0.35));
                        rate = FIRE.across * fall * (1 + 1.6 * along - 0.6 * Math.max(0, -cos) * wind.strength) * (dy === 0 ? 1 : 0.6);
                        if (rate <= 0) continue;
                        if (blocked(c, t)) continue;
                    }
                    const g = other ?? fireAt(t);
                    g.heat += rate * f.intensity * catchT * dt;
                }
            }
        }
    };
    const stageFor = (burnt)=>burnt >= FIRE.outAt ? 3 : burnt >= FIRE.halfAt ? 2 : burnt >= FIRE.scorchedAt ? 1 : 0;
    const fixedStep = (env)=>{
        const dt = STEP;
        tick++;
        for (const [cell, at] of settling){
            if (tick < at) continue;
            settling.delete(cell);
            const r = ruinOf(cell);
            if (ruinSettling(r)) setRuin(cell, r & ~16);
        }
        const list = [
            ...fires.values()
        ];
        for (const f of list)if (f.burning) spread(f, env, dt);
        for (const f of list){
            if (!f.burning) {
                if (f.done) continue;
                if (f.heat >= 1) {
                    light(f.cell);
                    continue;
                }
                f.heat = Math.max(0, f.heat - FIRE.cool * dt);
                if (f.heat === 0) fires.delete(f.cell);
                continue;
            }
            f.age += dt;
            const c = catchOf(f.cell);
            const stone = stoneAt(f.cell);
            const cap = stone ? FIRE.scorchedAt + 0.04 : 1;
            const target = stone ? 0.35 : f.burnt < 0.7 ? 1 : Math.max(0, (1 - f.burnt) / 0.3);
            f.intensity += (target - f.intensity) * Math.min(1, FIRE.growth * (0.4 + c) * dt * (target > f.intensity ? 1 : 2.5));
            f.intensity -= (env.rain ?? 0) * FIRE.rain * dt;
            f.burnt = Math.min(cap, f.burnt + FIRE.burn * Math.max(0, f.intensity) * (0.6 + 0.6 * c) * dt);
            const stage = stageFor(f.burnt);
            if (stage > 0 && worsen(f.cell, 'fire', stage) && stage === 3) collapse(f.cell, 'fire', false);
            if (f.intensity <= 0.02 && f.age > 1) {
                f.burning = false;
                f.intensity = 0;
                f.done = true;
            }
            if (stone && f.burnt >= cap) {
                f.burning = false;
                f.intensity = 0;
                f.done = true;
            }
        }
    };
    const engine = {
        sync (next) {
            shape = next;
            world = next.world;
            for (const [cell, v] of pending)if ((world.blocks.get(cell)?.ruin ?? 0) === v || !world.blocks.has(cell)) pending.delete(cell);
            for (const cell of fires.keys())if (!world.blocks.has(cell)) fires.delete(cell);
        },
        ignite (cell) {
            return light(cell);
        },
        canLight (cell) {
            if (!world?.blocks.has(cell) || catchOf(cell) <= 0) return false;
            const f = fires.get(cell);
            if (f && (f.burning || f.done)) return false;
            const ruin = ruinOf(cell);
            return !(ruinStage(ruin) === 3 && ruinCause(ruin) === 'fire');
        },
        blast (point, power = 1, opts = {}) {
            const ev = {
                point: [
                    point[0],
                    point[1],
                    point[2]
                ],
                power,
                water: false,
                hit: [],
                lit: []
            };
            if (!world || !shape) return ev;
            const px = Math.floor(point[0]), pz = Math.floor(point[2]);
            const groundH = inColumnBounds(px, pz) ? shape.terrain.height[columnIndex(px, pz)] : 0;
            const atCell = key(px, Math.max(0, Math.floor(point[1] / CELL_H)), pz);
            ev.water = groundH === 0 && !world.blocks.has(atCell) && !world.blocks.has(key(px, 0, pz));
            const shake = BLAST.shake * power;
            const r = Math.ceil(shake) + 1;
            const cells = [];
            for(let dz = -r; dz <= r; dz++)for(let dx = -r; dx <= r; dx++){
                const x = px + dx, z = pz + dz;
                if (!inColumnBounds(x, z)) continue;
                for(let y = 0; y < SIZE_Y; y++){
                    const c = key(x, y, z);
                    if (!world.blocks.has(c)) continue;
                    const d = Math.hypot(x + 0.5 - point[0], (y + 0.5) * CELL_H - point[1], z + 0.5 - point[2]);
                    if (d <= shake) cells.push({
                        cell: c,
                        d
                    });
                }
            }
            cells.sort((a, b)=>a.cell - b.cell);
            if (ev.water) {
                for (const { cell } of cells)engine.douse(cell, 1);
            }
            for (const { cell, d } of cells){
                const k = stoneAt(cell) ? BLAST.stone : 1;
                const w = ev.water ? 0.8 : 1;
                if (ev.water && !afloatAt(cell)) continue;
                const stage = d <= BLAST.rubble * power * k * w ? 3 : d <= BLAST.wreck * power * k * w ? 2 : 1;
                const fly = stage >= 2 && (d <= (opts.fly ?? Infinity) || afloatAt(cell));
                const ox = keyX(cell) + 0.5 - point[0], oz = keyZ(cell) + 0.5 - point[2];
                if (worsen(cell, 'blast', stage, fly, fallFrom(cell, ox, oz))) {
                    ev.hit.push({
                        cell,
                        stage
                    });
                    if (stage === 3) collapse(cell, 'blast', fly);
                }
                const f = fires.get(cell);
                if (f && stage === 3) {
                    f.burning = false;
                    f.done = true;
                    f.intensity = 0;
                }
            }
            for (const { cell, d } of cells){
                if (opts.rim && (d < BLAST.rubble * power || d > BLAST.wreck * power * 1.15)) continue;
                if (!opts.rim && d > BLAST.ignite * power) continue;
                if (catchOf(cell) < 0.5 || ruinStage(ruinOf(cell)) >= 3) continue;
                if (rand(seed, 'blast-fire', cell, tick) < BLAST.igniteChance && light(cell)) ev.lit.push(cell);
            }
            return ev;
        },
        blastPlan (point, power = 1, opts = {}) {
            const out = {
                water: false,
                hits: []
            };
            if (!world || !shape) return out;
            const px = Math.floor(point[0]), pz = Math.floor(point[2]);
            const groundH = inColumnBounds(px, pz) ? shape.terrain.height[columnIndex(px, pz)] : 0;
            const atCell = key(px, Math.max(0, Math.floor(point[1] / CELL_H)), pz);
            out.water = groundH === 0 && !world.blocks.has(atCell) && !world.blocks.has(key(px, 0, pz));
            if (out.water && !opts.wet) return out;
            const shake = BLAST.shake * power;
            const r = Math.ceil(shake) + 1;
            for(let dz = -r; dz <= r; dz++)for(let dx = -r; dx <= r; dx++){
                const x = px + dx, z = pz + dz;
                if (!inColumnBounds(x, z)) continue;
                for(let y = 0; y < SIZE_Y; y++){
                    const cell = key(x, y, z);
                    if (!world.blocks.has(cell)) continue;
                    const ox = x + 0.5 - point[0], oz = z + 0.5 - point[2];
                    const d = Math.hypot(ox, (y + 0.5) * CELL_H - point[1], oz);
                    if (d > shake) continue;
                    const k = stoneAt(cell) ? BLAST.stone : 1;
                    const stage = d <= BLAST.rubble * power * k ? 3 : d <= BLAST.wreck * power * k ? 2 : 1;
                    const fall = fallFrom(cell, ox, oz);
                    const inRim = opts.rim ? d >= BLAST.rubble * power && d <= BLAST.wreck * power * 1.15 : d <= BLAST.ignite * power;
                    const light = inRim && catchOf(cell) >= 0.5 && stage < 3 && rand(seed, 'blast-fire', cell, tick) < BLAST.igniteChance;
                    out.hits.push({
                        cell,
                        d,
                        stage,
                        fly: stage >= 2 && (d <= (opts.fly ?? Infinity) || afloatAt(cell)),
                        fall,
                        light
                    });
                }
            }
            out.hits.sort((a, b)=>a.d - b.d || a.cell - b.cell);
            return out;
        },
        hit (h) {
            if (!world?.blocks.has(h.cell)) return false;
            const done = worsen(h.cell, 'blast', h.stage, h.fly, h.fall);
            if (done && h.stage === 3) collapse(h.cell, 'blast', h.fly);
            const f = fires.get(h.cell);
            if (f && h.stage === 3) {
                f.burning = false;
                f.done = true;
                f.intensity = 0;
            }
            if (h.light) light(h.cell);
            return done;
        },
        applyDamage (cell, cause, amount = 1) {
            if (!world?.blocks.has(cell)) return false;
            const now = ruinOf(cell);
            const cur = ruinMending(now) ? 0 : ruinStage(now);
            const cap = cause === 'fire' && stoneAt(cell) ? 1 : 3;
            const stage = Math.min(cap, cur + amount);
            const done = worsen(cell, cause, stage, cause === 'blast' && stage >= 2);
            if (done && stage === 3) collapse(cell, cause, cause === 'blast');
            return done;
        },
        repair (cell, amount = 1) {
            if (!world?.blocks.has(cell)) return false;
            const f = fires.get(cell);
            if (f?.burning) {
                f.burning = false;
                f.done = true;
                f.intensity = 0;
            }
            const now = ruinOf(cell);
            if (!now) return false;
            settling.delete(cell);
            if (amount === 'all') {
                setRuin(cell, 0);
                return true;
            }
            const d = unpackRuin(now);
            const progress = d.mending ? d.progress + amount : amount - 1;
            if (progress >= MEND_STEPS) {
                setRuin(cell, 0);
                return true;
            }
            setRuin(cell, packRuin({
                ...d,
                stage: d.stage,
                mending: true,
                settling: false,
                progress
            }));
            return true;
        },
        douse (cell, amount) {
            const f = fires.get(cell);
            if (!f) return;
            if (f.burning) {
                f.intensity -= amount;
                if (f.intensity <= 0.02) {
                    f.burning = false;
                    f.intensity = 0;
                    f.done = true;
                }
            } else f.heat = Math.max(0, f.heat - amount);
        },
        step (dt, env) {
            acc += dt;
            while(acc >= STEP - 1e-9){
                acc -= STEP;
                fixedStep(env);
            }
        },
        takeEdits () {
            if (!world) return [];
            const out = [];
            for (const cell of [
                ...pending.keys()
            ].sort((a, b)=>a - b)){
                const v = pending.get(cell);
                const b = world.blocks.get(cell);
                if (!b || (b.ruin ?? 0) === v) continue;
                out.push(v === 0 ? {
                    type: 'repair',
                    cell
                } : {
                    type: 'setRuin',
                    cell,
                    ruin: v
                });
            }
            return out;
        },
        get busy () {
            if (settling.size > 0) return true;
            for (const f of fires.values())if (f.burning) return true;
            return false;
        },
        burning () {
            const out = [];
            for (const f of fires.values()){
                if (!f.burning) continue;
                out.push({
                    cell: f.cell,
                    structure: shape?.structureAt.get(f.cell),
                    intensity: f.intensity,
                    burnt: f.burnt
                });
            }
            return out;
        },
        sinceHit (cell) {
            const at = hitAt.get(cell);
            const f = fires.get(cell);
            if (f?.burning) return 0;
            return at === undefined ? Infinity : (tick - at) * STEP;
        },
        cancel () {
            hitAt.clear();
            fires.clear();
            pending.clear();
            settling.clear();
            acc = 0;
        },
        get tick () {
            return tick;
        }
    };
    return engine;
}
