import { CELL_H, keyX, keyY, keyZ } from '../../core/grid.js';
import { createSignals } from '../signals.js';
import { resolveTown } from '../../resolve/index.js';
import { flatTerrain, resolveScenario, TownBuilder } from '../../scenario/index.js';
import { emptyWorld } from '../../world/world.js';
import { createCrowd } from './crowd.js';
export function resolved(world, terrain) {
    const { shape, dressing } = resolveTown(world, terrain);
    return {
        world,
        terrain,
        shape,
        dressing,
        nav: dressing.nav
    };
}
export function townOf(build, terrain = flatTerrain(7), seed = 7) {
    const b = new TownBuilder(emptyWorld(seed), terrain);
    build(b);
    return resolved(b.world, terrain);
}
export function scenarioTown(s) {
    const r = resolveScenario(s);
    return {
        world: r.world,
        terrain: r.terrain,
        shape: r.shape,
        dressing: r.dressing,
        nav: r.dressing.nav
    };
}
export function clock(seed = 7, part = 'day') {
    const s = createSignals(seed);
    s.hold(part);
    return {
        get time () {
            return s.time;
        },
        hold: (p)=>s.hold(p),
        tick: (dt)=>s.advance(dt)
    };
}
export function watch(crowd, opts = {}) {
    const last = new Map();
    const w = {
        problems: [],
        arrivals: 0,
        byHaunt: new Map(),
        longestStuck: 0,
        mostOut: 0,
        moving: 0,
        facing: 0,
        check () {
            const nav = crowd.nav;
            if (!nav) return;
            let out = 0;
            const say = (p, what)=>{
                if (w.problems.length < 20) w.problems.push(`${p.id} (${p.mode}, ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}): ${what}`);
            };
            for (const p of crowd.people){
                const before = last.get(p);
                if (p.visible) out++;
                if (p.stuck > w.longestStuck) w.longestStuck = p.stuck;
                if (p.stuck > (opts.maxStuck ?? 6)) say(p, `held up for ${p.stuck.toFixed(1)} s`);
                if (before && before.mode === 'walk' && p.mode !== 'walk' && p.mode !== 'wait' && p.mode !== 'hop' && p.mode !== 'thrown') {
                    w.arrivals++;
                    const type = p.goal?.kind === 'home' ? 'home' : p.goal?.haunt?.type ?? p.goal?.kind ?? '?';
                    w.byHaunt.set(type, (w.byHaunt.get(type) ?? 0) + 1);
                }
                if (p.visible && p.mode !== 'hop' && p.mode !== 'thrown' && p.node >= 0) {
                    const node = nav.nodes[p.node];
                    const cx = keyX(node.cell), cz = keyZ(node.cell), cy = keyY(node.cell);
                    const piece = p.mode === 'walk' && p.walk ? p.walk[p.at] : null;
                    const slack = piece?.kind === 'door' ? 0.3 : 1e-6;
                    if (p.x < cx - slack || p.x > cx + 1 + slack || p.z < cz - slack || p.z > cz + 1 + slack) say(p, `outside the cell of its node (${cx}, ${cy}, ${cz})`);
                    const lo = cy * CELL_H - 0.52, hi = (cy + 1) * CELL_H + 0.05;
                    if (p.y < lo || p.y > hi) say(p, `at height ${p.y.toFixed(2)}, not on the floor of level ${cy}`);
                    if (before && before.nav === nav && before.node !== p.node && before.node >= 0 && before.mode !== 'hop' && before.mode !== 'thrown' && before.mode !== 'home' && before.mode !== 'visit') {
                        let linked = false;
                        for(let k = nav.linkStart[p.node]; k < nav.linkStart[p.node + 1]; k++){
                            const l = nav.links[nav.linkOf[k]];
                            if (l.a === before.node || l.b === before.node) linked = true;
                        }
                        if (!linked) say(p, `went from node ${before.node} to node ${p.node}, which no link joins`);
                    }
                    if (before && before.visible && before.nav === nav && p.mode === 'walk' && before.mode === 'walk' && piece?.kind === 'move') {
                        const dx = p.x - before.x, dz = p.z - before.z;
                        const d = Math.hypot(dx, dz);
                        if (d > 1e-4) {
                            if (d > 0.2) say(p, `jumped ${d.toFixed(2)} in one step`);
                            const dot = (Math.sin(p.heading) * dx + Math.cos(p.heading) * dz) / d;
                            if (d > 0.004) w.moving++;
                            if (d > 0.004 && dot > 0.5) w.facing++;
                            if (dot < -0.35 && d > 0.004) say(p, `is walking backwards (${dot.toFixed(2)})`);
                        }
                    }
                }
                last.set(p, {
                    x: p.x,
                    z: p.z,
                    node: p.node,
                    mode: p.mode,
                    visible: p.visible,
                    nav,
                    goal: p.goal
                });
            }
            if (out > w.mostOut) w.mostOut = out;
        }
    };
    return w;
}
export function run(town, seconds, opts = {}) {
    const c = clock(town.world.seed, opts.part ?? 'day');
    const crowd = createCrowd(opts);
    crowd.sync(town.shape, town.dressing, c.time);
    const w = watch(crowd, opts);
    w.check();
    const steps = Math.round(seconds * 30);
    for(let i = 0; i < steps; i++){
        crowd.step(c.tick(1 / 30), c.time);
        w.check();
    }
    return {
        crowd,
        watch: w,
        clock: c
    };
}
