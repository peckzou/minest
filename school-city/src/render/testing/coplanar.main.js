import { MeshBuilder } from '../../gen/mesh.js';
import { resolveDressing, resolveShape } from '../../resolve/index.js';
import { buildScenario, scenarioResolveOptions } from '../../scenario/index.js';
import { findScenario } from '../../scenario/discover.js';
import { coplanarPairs, summarise } from './coplanar-scan.js';
function nameInks() {
    const names = new Map();
    const proto = MeshBuilder.prototype;
    const inkOf = proto.inkOf;
    proto.inkOf = function(g) {
        const id = inkOf.call(this, g);
        if (!names.has(id)) names.set(id, String(g));
        return id;
    };
    return names;
}
const f = (v)=>v.map((x)=>x.toFixed(3)).join(', ');
export function main(name, log, opts = {}) {
    const scn = findScenario(name);
    if (!scn) {
        log(`no scenario named '${name}'`);
        return 1;
    }
    const inks = opts.pairs ? nameInks() : new Map();
    const built = buildScenario(scn);
    const shape = resolveShape(built.world, built.terrain, scenarioResolveOptions(scn));
    const pairs = coplanarPairs(shape, opts.props || opts.actors ? resolveDressing(shape, scenarioResolveOptions(scn)) : null, {
        actors: opts.actors
    });
    const min = opts.min ?? 0;
    log(`${name}: faces in one plane, facing one way, overlapping, with different ink ids (structures and layers)`);
    log(`  ${'who / who'.padEnd(46)} ${'pairs'.padStart(6)} ${'area'.padStart(8)}   e.g. at`);
    for (const [label, s] of summarise(pairs.filter((q)=>q.shared >= min)))log(`  ${label.padEnd(46)} ${String(s.pairs).padStart(6)} ${s.area.toFixed(3).padStart(8)}   ${s.at.map((x)=>x.toFixed(2)).join(', ')}`);
    if (opts.pairs) {
        const shown = pairs.filter((q)=>q.shared >= min).sort((x, y)=>(x.a + x.b).localeCompare(y.a + y.b) || y.area - x.area);
        for (const p of shown){
            log(`  ${p.a} [${inks.get(p.inkA) ?? p.inkA}] / ${p.b} [${inks.get(p.inkB) ?? p.inkB}]  area ${p.area.toFixed(4)} shared ${p.shared.toFixed(5)}  n ${f(p.normal)}`);
            log(`      A ${p.triA.map((v)=>`(${f(v)})`).join(' ')}`);
            log(`      B ${p.triB.map((v)=>`(${f(v)})`).join(' ')}`);
        }
    }
    return 0;
}
