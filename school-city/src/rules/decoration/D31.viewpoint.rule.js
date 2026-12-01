import { DIR4, keyX, keyY, keyZ, neighbor, NO_CELL, turn } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS, standable } from '../../resolve/facts/lib.js';
import { clearways, edgePos } from './clearways.fact.js';
import { heightAt } from './lib.js';
const RULE = 'D31.viewpoint';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 3,
    priority: 690,
    townWide: true,
    about: 'Town-wide. Reads: floors and the ground beside them, terrain heights, clearways. Claims: the slots of a coin telescope and a bench at the highest walkable point.',
    find ({ facts }) {
        const clear = clearways(facts);
        let best = null;
        const consider = (c)=>{
            if (c === NO_CELL || !standable(facts, c) || facts.kinds.has(c)) return;
            const y = keyY(c);
            if (best && y < best.y) return;
            let dir = null, drop = 0;
            for (const d of DIRS){
                const h = heightAt(facts, keyX(c) + DIR4[d][0], keyZ(c) + DIR4[d][1]);
                const fall = y - h;
                if (fall > drop && clear.free(c, edgePos(d)) && clear.headroom(c, edgePos(d))) {
                    drop = fall;
                    dir = d;
                }
            }
            if (dir === null) return;
            if (best && y === best.y && (drop < best.drop || drop === best.drop && c > best.view.cell)) return;
            let bench = null;
            for (const side of [
                turn(dir, 1),
                turn(dir, -1)
            ]){
                const n = neighbor(c, side);
                if (n !== NO_CELL && standable(facts, n) && !facts.kinds.has(n) && clear.free(n, edgePos(dir)) && heightAt(facts, keyX(n) + DIR4[dir][0], keyZ(n) + DIR4[dir][1]) < y) {
                    bench = n;
                    break;
                }
            }
            best = {
                view: {
                    cell: c,
                    dir,
                    bench
                },
                y,
                drop
            };
        };
        const byLevel = new Map();
        for (const c of facts.world.floors.keys()){
            const list = byLevel.get(keyY(c));
            if (list) list.push(c);
            else byLevel.set(keyY(c), [
                c
            ]);
        }
        const seen = new Set();
        for (const y of [
            ...byLevel.keys()
        ].sort((a, b)=>b - a)){
            for (const c of byLevel.get(y)){
                for (const n of [
                    c,
                    ...DIRS.map((d)=>neighbor(c, d))
                ]){
                    if (n === NO_CELL || seen.has(n)) continue;
                    seen.add(n);
                    consider(n);
                }
            }
            if (best) break;
        }
        const found = best;
        return found ? [
            {
                anchor: found.view.cell,
                key: 'view',
                data: found.view
            }
        ] : [];
    },
    claims: (c)=>c.data.bench === null ? [
            slot.floor(c.data.cell, edgePos(c.data.dir))
        ] : [
            slot.floor(c.data.cell, edgePos(c.data.dir)),
            slot.floor(c.data.bench, edgePos(c.data.dir))
        ],
    apply (c, out, ctx) {
        const { cell, dir, bench } = c.data;
        out.prop({
            type: 'coin-telescope',
            at: {
                cell,
                pos: edgePos(dir),
                face: dir
            }
        });
        if (bench !== null) {
            const id = out.prop({
                type: 'bench',
                variant: 'wood',
                at: {
                    cell: bench,
                    pos: edgePos(dir),
                    face: dir
                },
                params: {
                    look: Math.floor(ctx.rand('look') * 1000)
                }
            });
            for (const n of [
                0,
                1
            ])out.socket({
                type: 'seat',
                owner: id,
                name: `seat-${n}`,
                cell: bench,
                dir
            });
        }
    }
});
