import { keyY } from '../core/grid.js';
import { initialWorld, terrainGenOf } from '../terrain/terrain.js';
export const SLOW = 12;
export const REST = 3;
export const PAUSE = 450;
const HITCH = 25;
export const RUN = 24;
const HURRY = 100;
export function onlyStartingTrees(world, terrain) {
    if (world.floors.size > 0 || world.edges.size > 0) return false;
    const start = initialWorld(world.seed, terrain, terrainGenOf(world));
    for (const [cell, b] of world.blocks)if (b.kind !== 'tree' || start.blocks.get(cell)?.kind !== 'tree') return false;
    return true;
}
export function clearingEdits(world) {
    const out = [];
    for (const edge of world.edges.keys())out.push({
        type: 'eraseEdge',
        edge
    });
    for (const cell of world.floors.keys())out.push({
        type: 'eraseFloor',
        cell
    });
    const blocks = [
        ...world.blocks.keys()
    ].sort((a, b)=>keyY(b) - keyY(a) || b - a);
    for (const cell of blocks)out.push({
        type: 'eraseBlock',
        cell
    });
    return out;
}
export const DRESS_WHILE_GROWING_MS = 300;
export function dressDue(now, lastDressed, growing) {
    return !growing || now - lastDressed >= DRESS_WHILE_GROWING_MS;
}
export function createGrowth(game, opts = {}) {
    const rate = opts.rate ?? 25;
    const perFrame = opts.perFrame ?? 3;
    const budgetMs = opts.budgetMs ?? 8;
    const clock = opts.clock ?? (()=>performance.now());
    let queue = [];
    let next = 0;
    let active = false;
    let last = null;
    let due = 0;
    let cost = 0;
    let rested = -Infinity;
    let hurry = 0;
    const finish = ()=>{
        if (!active) return;
        active = false;
        hurry = 0;
        queue = [];
        next = 0;
        game.end();
        opts.onDone?.();
    };
    const run = (n)=>{
        const t = clock();
        game.editRun(queue.slice(next, next + n));
        next += n;
        const took = clock() - t;
        cost = took > cost ? took : cost + (took - cost) * 0.3;
        return took;
    };
    return {
        get active () {
            return active;
        },
        get left () {
            return active ? queue.length - next : 0;
        },
        start (edits) {
            finish();
            game.begin();
            const clear = clearingEdits(game.world);
            if (clear.length > 0) game.editAll(clear);
            queue = [
                ...edits
            ];
            next = 0;
            last = null;
            due = 0;
            hurry = 0;
            active = true;
            if (queue.length === 0) finish();
        },
        tick (now) {
            if (!active) return;
            if (last === null) last = now;
            due += Math.max(0, now - last) / 1000 * rate;
            last = now;
            if (hurry > 0) {
                const took = run(hurry);
                if (took > HURRY * 1.4) hurry = Math.max(4, hurry >> 1);
                else if (took < HURRY * 0.6) hurry *= 2;
            } else if (cost > SLOW) {
                due = Math.min(due, RUN);
                if (due < 1 || now - rested < Math.max(cost * REST, cost > HITCH ? PAUSE : 0)) return;
                const n = Math.floor(due);
                due -= n;
                rested = now + run(n);
            } else {
                let n = Math.min(Math.floor(due), perFrame);
                due -= Math.floor(due);
                const began = clock();
                let at = began;
                while(n-- > 0 && next < queue.length){
                    game.edit(queue[next++]);
                    const t = clock();
                    const took = t - at;
                    at = t;
                    cost = took > cost ? took : cost + (took - cost) * 0.3;
                    if (t - began >= budgetMs) break;
                }
            }
            if (next >= queue.length) finish();
        },
        skip (now = false) {
            if (!active || hurry > 0 && !now) return;
            if (cost > SLOW && !now) {
                hurry = RUN;
                opts.onHurry?.();
                return;
            }
            game.editAll(queue.slice(next));
            next = queue.length;
            finish();
        },
        stop: finish
    };
}
