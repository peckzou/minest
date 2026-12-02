import { columnIndex, key, KEY_LEVEL, keyX, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { translation } from '../../core/mat4.js';
import { resetStyles, setStyle } from '../../core/style.js';
import { MeshBuilder } from '../../gen/mesh.js';
import { createSignals } from '../../life/signals.js';
import { applyCalendar } from '../../life/season.js';
import { resolveDressing, resolveShape } from '../../resolve/index.js';
import { buildScenario, scenarioResolveOptions } from '../../scenario/index.js';
import { findScenario } from '../../scenario/discover.js';
import { applyEdit, canApply } from '../../world/world.js';
import { createTownView } from '../index.js';
import { sameKeys } from '../rebuild-budget.js';
const COLS = 32, ROWS = 20;
let view = null;
let signals = null;
let canvas = null;
let shape = null;
let options = null;
let dressing = null;
let lifted = null;
let spawned = [];
const kept = new Map();
function summary() {
    const gl = canvas.getContext('webgl2');
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let r = 0, g = 0, b = 0, dark = 0, warm = 0, border = 0, borderDark = 0;
    const thumb = new Float64Array(COLS * ROWS * 3);
    const counts = new Float64Array(COLS * ROWS);
    for(let y = 0; y < h; y++){
        const row = Math.min(ROWS - 1, Math.floor((h - 1 - y) / h * ROWS));
        for(let x = 0; x < w; x++){
            const i = (y * w + x) * 4;
            const pr = px[i], pg = px[i + 1], pb = px[i + 2];
            r += pr;
            g += pg;
            b += pb;
            const isDark = 0.299 * pr + 0.587 * pg + 0.114 * pb < 95;
            if (isDark) dark++;
            if (x < 3 || y < 3 || x >= w - 3 || y >= h - 3) {
                border++;
                if (isDark) borderDark++;
            }
            if (pr > 225 && pg > 185 && pb < 170 && pr - pb > 70) warm++;
            const cell = row * COLS + Math.min(COLS - 1, Math.floor(x / w * COLS));
            thumb[cell * 3] += pr;
            thumb[cell * 3 + 1] += pg;
            thumb[cell * 3 + 2] += pb;
            counts[cell]++;
        }
    }
    const n = w * h;
    const at = (x, y)=>{
        const i = (y * w + x) * 4;
        return [
            px[i],
            px[i + 1],
            px[i + 2]
        ];
    };
    const stats = view.stats();
    return {
        drawCalls: stats.drawCalls,
        triangles: stats.triangles,
        width: w,
        height: h,
        mean: [
            r / n,
            g / n,
            b / n
        ],
        dark: dark / n,
        warm,
        border: borderDark / Math.max(1, border),
        corners: [
            at(2, 2),
            at(w - 3, 2),
            at(2, h - 3),
            at(w - 3, h - 3)
        ],
        thumb: [
            ...thumb
        ].map((v, i)=>Math.round(v / counts[Math.floor(i / 3)]))
    };
}
function damaged(n, ruin, sunk) {
    const houses = [
        ...shape.structures.values()
    ].filter((s)=>s.kind === 'house');
    const t = shape.terrain;
    let world = shape.world;
    for (const s of houses.slice(0, n))for (const cell of s.cells)world = applyEdit(world, t, {
        type: 'setRuin',
        cell,
        ruin
    });
    if (sunk === 0) return world;
    const under = (ss)=>({
            type: 'land',
            up: [],
            down: [
                ...new Set(ss.flatMap((s)=>s.cells.map((c)=>columnIndex(keyX(c), keyZ(c)))))
            ]
        });
    return applyEdit(world, t, under(houses.slice(n).filter((s)=>canApply(world, t, under([
            s
        ])).ok).slice(0, sunk)));
}
const api = {
    open (name, opts = {}) {
        const scn = findScenario(name);
        if (!scn) throw new Error(`no scenario named '${name}'`);
        view?.dispose();
        canvas?.remove();
        lifted = null;
        spawned = [];
        const width = opts.width ?? 640, height = opts.height ?? 400;
        canvas = document.createElement('canvas');
        canvas.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px`;
        document.body.appendChild(canvas);
        view = createTownView(canvas, {
            pixelRatio: 1,
            ...opts,
            preserveDrawingBuffer: true
        });
        view.resize(width, height);
        signals = createSignals(scn.seed);
        applyCalendar(signals, 'summer', 'clear', true);
        const built = buildScenario(scn);
        options = scenarioResolveOptions(scn);
        shape = resolveShape(built.world, built.terrain, options);
        dressing = resolveDressing(shape, options);
        view.setTown(shape, dressing);
        view.setCamera(built.cameras[opts.camera ?? 0]);
        return shape.structures.size;
    },
    frame (seconds = 0) {
        for(let t = 0; t < seconds; t += 1 / 30)signals.advance(1 / 30);
        view.render(signals);
        return summary();
    },
    frameOnly (seconds = 0) {
        for(let t = 0; t < seconds; t += 1 / 30)signals.advance(Math.min(1 / 30, seconds));
        view.render(signals);
    },
    editBench (edits = 30, kind = 'house') {
        const out = [];
        let world = shape.world;
        const terrain = shape.terrain;
        const gl = canvas.getContext('webgl2');
        const px = new Uint8Array(4);
        for(let i = 0, tries = 0; out.length < edits && tries < edits * 40; tries++, i++){
            const x = 5 + i * 7 % 38, z = 5 + i * 11 % 38;
            let y = terrain.height[x + z * SIZE_X];
            while(world.blocks.has(x | z << 8 | y << 16))y++;
            const edit = {
                type: 'placeBlock',
                cell: x | z << 8 | y << 16,
                kind,
                color: 'auto',
                from: world.blocks.has(x | z << 8 | y - 1 << 16) ? x | z << 8 | y - 1 << 16 : null
            };
            if (y < 1 || !canApply(world, terrain, edit).ok) continue;
            world = applyEdit(world, terrain, edit);
            const a = performance.now();
            const next = resolveShape(world, terrain, options ?? {});
            const b = performance.now();
            view.setTown(next, null);
            const stats = view.stats();
            const c = performance.now();
            signals.advance(1 / 60);
            view.render(signals);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            const frameMs = performance.now() - c;
            const d0 = performance.now();
            dressing = resolveDressing(next, options ?? {});
            const d1 = performance.now();
            view.setDressing(dressing);
            const dress = view.stats();
            out.push({
                shapeMs: b - a,
                rebuildMs: stats.rebuildMs,
                frameMs,
                ...stats.rebuild,
                dressingMs: d1 - d0,
                dressMs: dress.rebuildMs,
                dressParts: dress.rebuild.parts,
                dressView: dress.rebuild.view,
                items: dressing.props.length + dressing.actors.length
            });
            shape = next;
        }
        return out;
    },
    ruinHouses (n, ruin, spread) {
        view.setTown(resolveShape(damaged(n, ruin, 0), shape.terrain, options ?? {}), null, {
            spread
        });
        return view.stats().pending;
    },
    crater (n, ruin, sunk, spread) {
        const next = resolveShape(damaged(n, ruin, sunk), shape.terrain, options ?? {});
        view.setTown(next, null, {
            spread
        });
        const pending = view.stats().pending;
        dressing = resolveDressing(next, options ?? {});
        view.setDressing(dressing);
        let moved = 0, stayed = 0;
        for (const s of next.structures.values()){
            const was = shape.structures.get(s.id);
            if (!was || was.hash === s.hash) continue;
            if (sameKeys(was.cells, s.cells) && sameKeys(was.edges, s.edges)) stayed++;
            else moved++;
        }
        return {
            pending,
            moved,
            stayed
        };
    },
    place (n, ruin, spread) {
        const t = shape.terrain;
        const ruined = damaged(n, ruin, 0);
        const near = [
            ...shape.structures.values()
        ].filter((s)=>s.kind === 'house').slice(0, n).flatMap((s)=>s.cells);
        let world = null;
        for(let i = 0; !world && i < 400; i++){
            const x = 5 + i * 7 % 38, z = 5 + i * 11 % 38;
            if (near.some((c)=>Math.abs(keyX(c) - x) < 3 && Math.abs(keyZ(c) - z) < 3)) continue;
            let y = t.height[columnIndex(x, z)];
            while(ruined.blocks.has(key(x, y, z)))y++;
            const edit = {
                type: 'placeBlock',
                cell: key(x, y, z),
                kind: 'house',
                color: 'auto',
                from: ruined.blocks.has(key(x, y - 1, z)) ? key(x, y - 1, z) : null
            };
            if (y >= 1 && canApply(ruined, t, edit).ok) world = applyEdit(ruined, t, edit);
        }
        const before = resolveShape(ruined, t, options ?? {});
        const next = resolveShape(world, t, options ?? {});
        view.setTown(next, null, {
            spread
        });
        const stats = view.stats();
        let changed = 0, touched = 0;
        for (const s of next.structures.values())if (before.structures.get(s.id)?.hash !== s.hash) changed++;
        for (const s of before.structures.values()){
            const now = next.structures.get(s.id);
            if (!now || !sameKeys(now.cells, s.cells) || !sameKeys(now.edges, s.edges)) touched++;
        }
        return {
            pending: stats.pending,
            built: stats.rebuild.structures,
            changed,
            touched
        };
    },
    holdItems () {
        kept.clear();
        for (const item of [
            ...dressing.props,
            ...dressing.actors
        ]){
            const h = view.stage.instance(item.id);
            if (!h) continue;
            kept.set(item.id, Array.from(h.base));
            h.setVisible(false);
        }
        return kept.size;
    },
    movedItems () {
        let n = 0;
        for (const [id, base] of kept){
            const h = view.stage.instance(id);
            if (!h || sameKeys(Array.from(h.base), base)) continue;
            h.setVisible(false);
            n++;
        }
        return n;
    },
    pending: ()=>view.pending(),
    spawn (n) {
        const b = new MeshBuilder({
            ink: 'probe'
        }).setColor('#e56b58');
        b.boxAt([
            0,
            0,
            0
        ], [
            0.16,
            0.42,
            0.16
        ]);
        const mesh = b.build();
        for(let i = 0; i < n; i++)spawned.push(view.stage.spawnMesh(mesh, translation(8 + i * 7 % 32, 0.8, 8 + i * 13 % 32)));
        return spawned.length;
    },
    luminance (x, y, w, h) {
        const gl = canvas.getContext('webgl2');
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(x, gl.drawingBufferHeight - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const out = [];
        for(let row = h - 1; row >= 0; row--)for(let col = 0; col < w; col++){
            const i = (row * w + col) * 4;
            out.push(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
        }
        return out;
    },
    moveSpawned (t) {
        spawned.forEach((h, i)=>h.setMatrix(translation(8 + i * 7 % 32 + Math.cos(t + i) * 0.5, 0.8, 8 + i * 13 % 32 + Math.sin(t + i) * 0.5)));
    },
    moveProp (dx) {
        const h = dressing.props.length > 0 ? view.stage.instance(dressing.props[0].id) : null;
        if (!h) return false;
        const m = Array.from(h.base);
        m[12] = m[12] + dx;
        h.setMatrix(m);
        return true;
    },
    moving (mode, frames = 120) {
        const gl = canvas.getContext('webgl2');
        const px = new Uint8Array(4);
        const times = [];
        let calls = 0;
        for(let i = 0; i < frames + 10; i++){
            const t0 = performance.now();
            signals.advance(1 / 60);
            if (mode === 'spawned') api.moveSpawned(i / 20);
            if (mode === 'prop') api.moveProp(Math.sin(i / 20) * 0.3);
            view.render(signals);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            if (i >= 10) {
                times.push(performance.now() - t0);
                calls += view.stats().drawCalls;
            }
        }
        times.sort((a, b)=>a - b);
        return {
            ms: times[Math.floor(times.length / 2)],
            drawCalls: calls / frames
        };
    },
    style (name, key, value) {
        if (name === undefined || key === undefined || value === undefined) resetStyles();
        else setStyle(name, key, value);
    },
    time (part) {
        signals.hold(part);
    },
    season (season, weather = 'clear') {
        applyCalendar(signals, season, weather, true);
    },
    camera (pose) {
        view.setCamera(pose);
    },
    eye (pose) {
        view.setEyeCamera(pose);
    },
    street () {
        const kinds = shape.kinds;
        const floors = shape.world.floors;
        const open = (k)=>floors.has(k) && !kinds.has(k) && !kinds.has(k + KEY_LEVEL);
        const dirs = [
            [
                0,
                -1,
                0
            ],
            [
                1,
                0,
                -90
            ],
            [
                0,
                1,
                180
            ],
            [
                -1,
                0,
                90
            ]
        ];
        let best = null;
        for (const k of floors.keys()){
            if (!open(k)) continue;
            for (const [dx, dz, yaw] of dirs){
                let n = 0, c = k;
                for(;;){
                    const x = (c & 255) + dx, z = (c >> 8 & 255) + dz;
                    if (x < 0 || z < 0 || x >= SIZE_X || z >= SIZE_Z) break;
                    c = c & ~65535 | x | z << 8;
                    if (!open(c)) break;
                    n++;
                }
                if (!best || n > best.n) best = {
                    k,
                    n,
                    yaw
                };
            }
        }
        if (!best) return null;
        return {
            eye: [
                (best.k & 255) + 0.5,
                (best.k >> 16) * 0.8 + 0.45,
                (best.k >> 8 & 255) + 0.5
            ],
            yaw: best.yaw,
            run: best.n
        };
    },
    orbit (dYaw, dPitch) {
        view.orbit(dYaw, dPitch);
        return view.getCamera();
    },
    lift (dy) {
        const s = [
            ...shape.structures.values()
        ].find((x)=>x.kind === 'house');
        if (!s) return false;
        lifted = view.stage.liftStructure(s.id);
        lifted?.setMatrix([
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            dy,
            0,
            1
        ]);
        return lifted !== null;
    },
    release () {
        lifted?.release();
        lifted = null;
    },
    ghost (on) {
        if (!on) return view.setGhost(null);
        const s = [
            ...shape.structures.values()
        ].find((x)=>x.kind === 'house');
        const base = Math.min(...s.cells);
        const at = base + 2;
        let world = shape.world;
        for (const cell of [
            at,
            at + (1 << 16)
        ]){
            const edit = {
                type: 'placeBlock',
                cell,
                kind: 'house',
                color: 2,
                from: null
            };
            if (canApply(world, shape.terrain, edit).ok) world = applyEdit(world, shape.terrain, edit);
        }
        const plan = resolveShape(world, shape.terrain, options ?? {});
        const id = plan.structureAt.get(at);
        view.setGhost({
            plan,
            show: id === undefined ? [
                s.id
            ] : [
                id
            ],
            shimmer: [
                base + 4
            ],
            refuse: base + 5
        });
    },
    props (visible) {
        let n = 0;
        for (const p of dressing.props){
            const h = view.stage.instance(p.id);
            if (!h) continue;
            h.setVisible(visible);
            n++;
        }
        return n;
    },
    actors (visible) {
        let n = 0;
        for (const a of dressing.actors){
            const h = view.stage.instance(a.id);
            if (!h) continue;
            h.setVisible(visible);
            n++;
        }
        return n;
    },
    rebuildMs () {
        view.setTown(shape, dressing);
        return view.stats().rebuildMs;
    },
    rebuildWork () {
        view.setTown(shape, dressing);
        const r = view.stats().rebuild;
        return {
            structures: r?.structures ?? -1,
            vertices: r?.vertices ?? -1
        };
    },
    close () {
        view?.dispose();
        canvas?.remove();
        view = null;
        canvas = null;
    }
};
window.__look = api;
