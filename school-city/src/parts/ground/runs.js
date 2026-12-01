import { CELL_H, DIR4, keyX, keyY, keyZ } from '../../core/grid.js';
import { frame } from '../../core/mat4.js';
import { hash } from '../../core/rand.js';
import { cellArms, edgeLine } from '../../rules/joinery/edges-lib.js';
import { FENCE } from '../../style/edges.js';
import { rngOf } from './kit.js';
const Q = 1000;
const nodeKey = (x, z)=>Math.round(x * Q) * 100000 + Math.round(z * Q);
export function buildRun(s, plan) {
    const kind = s.kind;
    const gateCells = new Map();
    const gateEdges = new Map();
    const butts = new Set();
    const insets = new Map();
    for (const f of plan.featuresByStructure.get(s.id) ?? []){
        if (f.type === 'gate') {
            if (f.cell !== undefined) gateCells.set(f.cell, f);
            else if (f.edge !== undefined) gateEdges.set(f.edge, f);
        } else if (f.type === 'run-end' && f.edge !== undefined) {
            butts.add(`${f.edge}:${f.params?.end ?? 0}`);
        } else if (f.type === 'run-inset' && f.edge !== undefined) {
            const toward = f.params?.side === 1 ? 1 : -1;
            insets.set(f.edge, edgeLine(f.edge).axis === 'z' ? [
                toward * FENCE.roofInset,
                0
            ] : [
                0,
                toward * FENCE.roofInset
            ]);
        }
    }
    const cornerShifts = new Map();
    for (const [e, shift] of insets){
        for (const p of edgeLine(e).ends){
            const k = nodeKey(p[0], p[1]);
            const list = cornerShifts.get(k) ?? [];
            if (!list.some((q)=>q[0] === shift[0] && q[1] === shift[1])) list.push(shift);
            cornerShifts.set(k, list);
        }
    }
    const moved = (e, p)=>{
        if (!insets.has(e)) return [
            p[0],
            p[1]
        ];
        let x = p[0], z = p[1];
        for (const q of cornerShifts.get(nodeKey(p[0], p[1])) ?? []){
            x += q[0];
            z += q[1];
        }
        return [
            x,
            z
        ];
    };
    const drafts = new Map();
    const at = (x, z)=>{
        const k = nodeKey(x, z);
        let d = drafts.get(k);
        if (!d) drafts.set(k, d = {
            x,
            z,
            links: [],
            butt: false
        });
        return d;
    };
    const link = (a, b)=>{
        if (a === b || a.links.includes(b)) return;
        a.links.push(b);
        b.links.push(a);
    };
    let level = 0;
    for (const c of s.cells){
        level = keyY(c);
        const centre = at(keyX(c) + 0.5, keyZ(c) + 0.5);
        const gate = gateCells.get(c);
        if (gate) {
            centre.passage = gate.dir ?? 0;
            centre.feature = gate;
        }
        for (const arm of cellArms(plan, c, kind, centre.passage)){
            const [dx, dz] = DIR4[arm.dir];
            const reach = arm.kind === 'stub' ? 0.5 - FENCE.endInset : arm.kind === 'butt' ? 0.5 + FENCE.butt : 0.5;
            const end = at(centre.x + dx * reach, centre.z + dz * reach);
            if (arm.kind === 'butt') end.butt = true;
            link(centre, end);
        }
    }
    for (const e of s.edges){
        const line = edgeLine(e);
        level = line.y;
        const p0 = moved(e, line.ends[0]), p1 = moved(e, line.ends[1]);
        const a = at(p0[0], p0[1]), b = at(p1[0], p1[1]);
        const mid = at((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
        const gate = gateEdges.get(e);
        if (gate) {
            mid.passage = gate.dir ?? (line.axis === 'z' ? 1 : 2);
            mid.feature = gate;
        }
        link(a, mid);
        link(mid, b);
        const ux = line.axis === 'x' ? 1 : 0, uz = line.axis === 'z' ? 1 : 0;
        if (butts.has(`${e}:0`)) {
            const beyond = at(p0[0] - ux * FENCE.butt, p0[1] - uz * FENCE.butt);
            beyond.butt = true;
            link(beyond, a);
        }
        if (butts.has(`${e}:1`)) {
            const beyond = at(p1[0] + ux * FENCE.butt, p1[1] + uz * FENCE.butt);
            beyond.butt = true;
            link(b, beyond);
        }
    }
    const through = (d)=>{
        if (d.passage !== undefined || d.links.length !== 2) return false;
        const [p, q] = d.links;
        return Math.abs(p.x - d.x) < 1e-6 && Math.abs(q.x - d.x) < 1e-6 || Math.abs(p.z - d.z) < 1e-6 && Math.abs(q.z - d.z) < 1e-6;
    };
    const ordered = [
        ...drafts.values()
    ].sort((p, q)=>p.z - q.z || p.x - q.x);
    const nodes = [];
    for (const d of ordered){
        if (through(d)) continue;
        const k = d.passage !== undefined ? 'gate' : d.links.length <= 1 ? d.butt ? 'butt' : 'post' : 'joint';
        d.node = {
            x: d.x,
            z: d.z,
            kind: k,
            passage: d.passage,
            feature: d.feature
        };
        nodes.push(d.node);
    }
    const segments = [];
    for (const d of ordered){
        if (!d.node) continue;
        for (const first of d.links){
            let prev = d, cur = first;
            while(!cur.node){
                const next = cur.links[0] === prev ? cur.links[1] : cur.links[0];
                prev = cur;
                cur = next;
            }
            if (cur.x - d.x + (cur.z - d.z) <= 1e-6) continue;
            const axis = Math.abs(cur.x - d.x) > 1e-6 ? 'x' : 'z';
            segments.push({
                axis,
                from: d.node,
                to: cur.node,
                length: axis === 'x' ? cur.x - d.x : cur.z - d.z
            });
        }
    }
    return {
        level,
        y: level * CELL_H,
        nodes,
        segments
    };
}
export function segmentFrame(seg, y) {
    return runFrame(seg.axis, seg.from.x, y, seg.from.z);
}
export function runFrame(axis, x, y, z) {
    return axis === 'x' ? frame([
        x,
        y,
        z
    ], [
        1,
        0,
        0
    ], [
        0,
        1,
        0
    ], [
        0,
        0,
        1
    ]) : frame([
        x,
        y,
        z
    ], [
        0,
        0,
        1
    ], [
        0,
        1,
        0
    ], [
        -1,
        0,
        0
    ]);
}
export function gateAxis(node) {
    return node.passage === 1 || node.passage === 3 ? 'z' : 'x';
}
export const along = (n, axis)=>axis === 'x' ? n.x : n.z;
export function placeRng(s, x, z) {
    return rngOf(hash(s.seed, 'at', Math.round(x * 8), Math.round(z * 8)));
}
export function trimAt(n) {
    return n.kind === 'gate' ? FENCE.gateHalf : 0;
}
