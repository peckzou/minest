import { MeshBuilder } from '../../../gen/mesh.js';
import { tube } from '../../ground/kit.js';
import { RAMPS } from '../../../style/palette.js';
import { SHIPYARD } from '../../../style/shipyard.js';
import { drawCog } from './cog.part.js';
import { drawGalleon } from './galleon.part.js';
import { shipPaint } from './paint.js';
import { rigOf } from './rig.js';
const INK = 'shipyard-hull';
const RIBS = {
    cog: 9,
    galleon: 13
};
const STRAKES = 7;
const PAINT = [
    -9,
    0.08,
    0.3,
    0.62,
    9
];
export function buildSteps(kind) {
    const out = [
        {
            name: 'empty',
            k: 0
        },
        {
            name: 'keel',
            k: 0
        }
    ];
    for(let i = 1; i <= RIBS[kind]; i++)out.push({
        name: 'ribs',
        k: i
    });
    for(let i = 1; i <= STRAKES; i++)out.push({
        name: 'planks',
        k: i
    });
    out.push({
        name: 'deck',
        k: 0
    });
    for(let i = 1; i < PAINT.length; i++)out.push({
        name: 'paint',
        k: i
    });
    out.push({
        name: 'masts',
        k: 0
    });
    return out;
}
export function cradleFoot(kind) {
    return -rigOf(kind, 0).spec.draft - SHIPYARD.cradle;
}
const RAW = hexRgb(RAMPS.wood[2]);
const RAW_IN = hexRgb(RAMPS.wood[7]);
const RIB = RAMPS.wood[0];
function hexRgb(c) {
    const n = parseInt(c.slice(1), 16);
    return [
        n >> 16 & 255,
        n >> 8 & 255,
        n & 255
    ];
}
const fulls = new Map();
function full(kind, look) {
    const key = `${kind}:${look}`;
    let f = fulls.get(key);
    if (f) return f;
    const b = new MeshBuilder({
        ink: INK
    });
    const rig = rigOf(kind, look);
    if (kind === 'cog') drawCog(b, rig, shipPaint(look, 'cog'));
    else drawGalleon(b, rig, shipPaint(look, 'galleon'));
    const skin = new Set([
        'hull',
        'wale',
        'wale2'
    ].map((n)=>b.inkOf(n)));
    const rigNames = [
        'mast',
        'mast-top',
        'rigging',
        'bowsprit'
    ];
    for(let i = 0; i < 3; i++)rigNames.push(`mast${i}`, `mast${i}-top`, `lantern${i}-iron`, `lantern${i}-glow`);
    f = {
        mesh: b.build(),
        skin,
        rig: new Set(rigNames.map((n)=>b.inkOf(n)))
    };
    if (fulls.size >= 2) fulls.delete(fulls.keys().next().value);
    fulls.set(key, f);
    return f;
}
function frame(kind, look, ribs, keel) {
    const b = new MeshBuilder({
        ink: INK
    });
    const rig = rigOf(kind, look);
    const h = rig.hull;
    const ts = h.spec.stations;
    const foot = cradleFoot(kind);
    b.with({
        color: RAMPS.wood[7],
        ink: 'cradle'
    }, ()=>{
        for (const t of [
            0.12,
            0.3,
            0.48,
            0.66,
            0.84
        ]){
            const z = h.z(t, 0), top = -h.keel(t) + 0.02;
            b.box([
                -0.2,
                foot + 0.03,
                z - 0.07
            ], [
                0.2,
                top,
                z + 0.07
            ]);
        }
        const z0 = h.z(0.06, 0), z1 = h.z(0.92, 0);
        for (const x of [
            -SHIPYARD.wayApart,
            SHIPYARD.wayApart
        ])b.box([
            x - 0.07,
            foot,
            z0
        ], [
            x + 0.07,
            foot + 0.035,
            z1
        ]);
    });
    if (!keel) return b.build();
    b.with({
        color: RAMPS.wood[3],
        ink: 'keel'
    }, ()=>{
        const along = ts.map((t)=>[
                0,
                -h.keel(t) + 0.03,
                h.z(t, -h.keel(t))
            ]);
        tube(b, along, 0.05, {
            seg: 4
        });
        const post = (t, top)=>[
                0,
                0.25,
                0.5,
                0.75,
                1
            ].map((k)=>{
                const y = -h.keel(t) + (top + h.keel(t)) * k;
                return [
                    0,
                    y,
                    h.z(t, y)
                ];
            });
        tube(b, post(1, h.rail(1) + 0.1), 0.045, {
            seg: 4,
            capEnd: true
        });
        tube(b, post(0, h.rail(0)), 0.045, {
            seg: 4,
            capEnd: true
        });
    });
    const n = RIBS[kind];
    b.with({
        color: RIB,
        ink: 'ribs'
    }, ()=>{
        for(let i = 0; i < Math.min(ribs, n); i++){
            const t = 0.07 + 0.86 * i / (n - 1);
            const top = h.rail(t) + 0.05, bottom = -h.keel(t);
            const side = (s)=>{
                const pts = [];
                for(let j = 0; j <= 6; j++){
                    const y = top + (bottom - top) * (j / 6);
                    pts.push([
                        s * Math.max(0.02, h.outer(t, Math.min(y, h.rail(t))) - 0.03),
                        y,
                        h.z(t, y)
                    ]);
                }
                return pts;
            };
            const right = side(1), left = side(-1).reverse();
            tube(b, [
                ...right,
                [
                    0,
                    bottom + 0.02,
                    h.z(t, bottom)
                ],
                ...left
            ], 0.026, {
                seg: 4,
                capStart: true,
                capEnd: true
            });
        }
    });
    return b.build();
}
function cut(m, keep, color, inside) {
    const tris = m.position.length / 9;
    const picked = [];
    const flipped = [];
    for(let t = 0; t < tris; t++){
        const y0 = m.position[t * 9 + 1], y1 = m.position[t * 9 + 4], y2 = m.position[t * 9 + 7];
        const ink = m.inkId[t * 3];
        if (!keep(t, Math.max(y0, y1, y2), (y0 + y1 + y2) / 3, ink)) continue;
        picked.push(t);
        if (inside?.(ink)) flipped.push(t);
    }
    const n = (picked.length + flipped.length) * 3;
    const out = {
        position: new Float32Array(n * 3),
        normal: new Float32Array(n * 3),
        color: new Uint8Array(n * 3),
        pattern: new Uint8Array(n),
        inkId: new Uint16Array(n),
        edge: new Float32Array(n),
        sway: new Float32Array(n)
    };
    let v = 0;
    const put = (t, flip)=>{
        const midY = (m.position[t * 9 + 1] + m.position[t * 9 + 4] + m.position[t * 9 + 7]) / 3;
        const ink = m.inkId[t * 3];
        const c = flip ? RAW_IN : color?.(t, midY, ink) ?? null;
        for(let k = 0; k < 3; k++){
            const s = t * 3 + (flip ? [
                0,
                2,
                1
            ][k] : k);
            for(let a = 0; a < 3; a++){
                out.position[v * 3 + a] = m.position[s * 3 + a];
                out.normal[v * 3 + a] = flip ? -m.normal[s * 3 + a] : m.normal[s * 3 + a];
                out.color[v * 3 + a] = c ? c[a] : m.color[s * 3 + a];
            }
            out.pattern[v] = m.pattern[s];
            out.inkId[v] = m.inkId[s];
            out.edge[v] = m.edge[s];
            out.sway[v] = m.sway[s];
            v++;
        }
    };
    for (const t of picked)put(t, false);
    for (const t of flipped)put(t, true);
    return out;
}
function join(a, b) {
    const n = a.inkId.length + b.inkId.length;
    const out = {
        position: new Float32Array(n * 3),
        normal: new Float32Array(n * 3),
        color: new Uint8Array(n * 3),
        pattern: new Uint8Array(n),
        inkId: new Uint16Array(n),
        edge: new Float32Array(n),
        sway: new Float32Array(n)
    };
    for (const k of [
        'position',
        'normal',
        'color'
    ]){
        out[k].set(a[k]);
        out[k].set(b[k], a[k].length);
    }
    for (const k of [
        'pattern',
        'inkId',
        'edge',
        'sway'
    ]){
        out[k].set(a[k]);
        out[k].set(b[k], a[k].length);
    }
    return out;
}
const stages = new Map();
const STAGES_KEPT = 4;
export function stageMesh(kind, look, step) {
    const steps = buildSteps(kind);
    const i = Math.max(0, Math.min(steps.length - 1, Math.round(step)));
    const key = `${kind}:${look}:${i}`;
    let m = stages.get(key);
    if (m) {
        stages.delete(key);
        stages.set(key, m);
        return m;
    }
    m = draw(kind, look, steps[i]);
    stages.set(key, m);
    while(stages.size > STAGES_KEPT)stages.delete(stages.keys().next().value);
    return m;
}
function draw(kind, look, s) {
    const ribs = RIBS[kind];
    const cradle = ()=>frame(kind, look, 0, false);
    switch(s.name){
        case 'empty':
            return cradle();
        case 'keel':
            return frame(kind, look, 0, true);
        case 'ribs':
            return frame(kind, look, s.k, true);
        case 'planks':
            {
                const f = full(kind, look);
                const h = rigOf(kind, look).hull;
                const lo = -h.spec.draft, hi = Math.max(h.rail(0), h.rail(1), h.rail(0.5)) + 0.01;
                const top = lo + (hi - lo) * s.k / STRAKES + (s.k === STRAKES ? 1 : 0);
                const skin = cut(f.mesh, (_t, maxY, _m, ink)=>f.skin.has(ink) && maxY <= top + 1e-4, ()=>RAW, (ink)=>f.skin.has(ink));
                return join(frame(kind, look, ribs, true), skin);
            }
        case 'deck':
        case 'paint':
            {
                const f = full(kind, look);
                const upTo = s.name === 'deck' ? PAINT[0] : PAINT[s.k];
                const body = cut(f.mesh, (_t, _y, _m, ink)=>!f.rig.has(ink), (_t, midY)=>midY < upTo ? null : RAW);
                return join(cradle(), body);
            }
        case 'masts':
            return join(cradle(), f2(kind, look));
    }
}
function f2(kind, look) {
    return full(kind, look).mesh;
}
