import { compose, translation } from '../../core/mat4.js';
import { defineGenerator, placeFeatures } from '../api.js';
import { MeshBuilder } from '../mesh.js';
import { drawGate, drawPost, drawSpan } from '../../parts/ground/edge-draw.js';
import { along, buildRun, gateAxis, placeRng, runFrame, segmentFrame, trimAt } from '../../parts/ground/runs.js';
import { rampColor } from '../../style/palette.js';
const STYLES = [
    'picket-fence',
    'rope-fence',
    'iron-railing',
    'stone-balustrade'
];
export default defineGenerator({
    kind: 'fence',
    build (s, plan, parts) {
        const anchors = {};
        const b = new MeshBuilder({
            ink: s.id
        });
        b.setInk('fence');
        const role = plan.roles.get(s.id)?.role;
        const style = STYLES.includes(role) ? role : 'picket-fence';
        const stone = rampColor('marble', s.color);
        const bare = new Set();
        for (const f of plan.featuresByStructure.get(s.id) ?? [])if (f.type === 'run-bare' && f.edge !== undefined) bare.add(f.edge);
        const run = buildRun(bare.size ? {
            ...s,
            edges: s.edges.filter((e)=>!bare.has(e))
        } : s, plan);
        for (const seg of run.segments){
            const t0 = trimAt(seg.from), t1 = trimAt(seg.to);
            const length = seg.length - t0 - t1;
            if (length <= 0.01) continue;
            const posts = [];
            if (style !== 'picket-fence') {
                for(let p = 1; p < seg.length - 0.3; p++)if (p - t0 > 0.25 && seg.length - t1 - p > 0.25) posts.push(p - t0);
            }
            const clear = [];
            if (seg.from.kind !== 'butt') clear.push(0);
            if (seg.to.kind !== 'butt') clear.push(length);
            const start = along(seg.from, seg.axis) + t0;
            b.at(compose(segmentFrame(seg, run.y), translation(t0, 0, 0)), ()=>drawSpan(b, style, {
                    length,
                    posts,
                    clear,
                    phase: start,
                    stone,
                    r: placeRng(s, seg.from.x + (seg.axis === 'x' ? t0 : 0), seg.from.z + (seg.axis === 'z' ? t0 : 0))
                }));
        }
        for (const n of run.nodes){
            const r = placeRng(s, n.x, n.z);
            if (n.kind === 'joint' || n.kind === 'post') {
                b.at(translation(n.x, run.y, n.z), ()=>drawPost(b, style, 0, 0, {
                        r,
                        stone
                    }));
            } else if (n.kind === 'gate') {
                b.at(runFrame(gateAxis(n), n.x, run.y, n.z), ()=>drawGate(b, style, {
                        r,
                        stone
                    }));
            }
        }
        placeFeatures(b, anchors, s, plan, parts, (f)=>f.type === 'gate' || f.type === 'run-end' || f.type === 'run-inset' || f.type === 'run-bare' ? null : undefined);
        return {
            mesh: b.build(),
            anchors
        };
    }
});
