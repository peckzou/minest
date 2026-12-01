import { CELL_H, key } from '../../../core/grid.js';
import { rand } from '../../../core/rand.js';
import { airborne } from '../../../gen/airborne.js';
import { MeshBuilder, PATTERN } from '../../../gen/mesh.js';
import { FINERY } from '../../../style/town-life.js';
import { fxOf } from '../../fx/fx.js';
import { place } from '../../motion/pose.js';
const MAX_FLYING = 320;
const MAX_CELL = 46;
const MAX_LYING = 1400;
const SIZE = 0.062;
const FALL = 0.42;
const GRAVITY = 3.2;
const DRAG = 1.6;
const flyMeshes = [];
function flyMesh(colour) {
    let m = flyMeshes[colour];
    if (!m) {
        const b = new MeshBuilder({
            ink: `petal:${colour}`
        }).setPattern(airborne(PATTERN.none)).setInk('petal');
        b.setColor(FINERY.petalsAir[colour % FINERY.petalsAir.length]);
        blade(b, 0, 0, 0, 0, SIZE);
        flyMeshes[colour] = m = b.build();
    }
    return m;
}
function blade(b, x, y, z, yaw, size) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const w = size * 0.42, l = size * 0.5;
    const pts = [
        [
            0,
            0.002,
            -l
        ],
        [
            w,
            0,
            -l * 0.25
        ],
        [
            w * 0.7,
            0.003,
            l * 0.55
        ],
        [
            0,
            0.006,
            l
        ],
        [
            -w * 0.7,
            0.003,
            l * 0.55
        ],
        [
            -w,
            0,
            -l * 0.25
        ]
    ].map(([px, py, pz])=>[
            x + c * px + s * pz,
            y + py,
            z - s * px + c * pz
        ]);
    b.polygon(pts);
    b.polygon([
        ...pts
    ].reverse());
}
function patchMesh(p, k, ink) {
    const b = new MeshBuilder({
        ink: `petals:${p.cell}`
    }).setPattern(PATTERN.none).setInk('petals');
    if (ink !== null) b.setInkId(ink);
    for (const q of p.petals){
        b.setColor(FINERY.petals[q.colour % FINERY.petals.length]);
        blade(b, q.x, q.y, q.z, q.yaw, SIZE * k);
    }
    return b.build();
}
export function farScale(most) {
    const z = globalThis.__lc?.view?.getCamera?.().zoom;
    if (z === undefined) return 1;
    return 1 + (most - 1) * Math.max(0, Math.min(1, (6 - z) / (6 - 1.6)));
}
const HIDE = [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    -50,
    0,
    1
];
const m4 = new Array(16).fill(0);
function tumble(x, y, z, yaw, tilt, out, k = 1) {
    const c = Math.cos(yaw), sn = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    out[0] = c * k;
    out[1] = 0;
    out[2] = -sn * k;
    out[3] = 0;
    out[4] = sn * st * k;
    out[5] = ct * k;
    out[6] = c * st * k;
    out[7] = 0;
    out[8] = sn * ct * k;
    out[9] = -st * k;
    out[10] = c * ct * k;
    out[11] = 0;
    out[12] = x;
    out[13] = y;
    out[14] = z;
    out[15] = 1;
    return out;
}
export function createPetals(stage, inkOf) {
    const flying = [];
    const idle = [];
    const patches = new Map();
    let lying = 0;
    let clock = 0;
    let tick = -1;
    let ground = 1;
    const handleFor = (colour, x, y, z)=>{
        if (!stage) return null;
        const h = idle[colour]?.pop() ?? stage.spawnMesh(flyMesh(colour), HIDE);
        h.setMatrix(place(x, y, z, 0, 1, 1, 1, m4));
        h.setVisible(true);
        return h;
    };
    const retire = (f)=>{
        if (!f.h) return;
        f.h.setVisible(false);
        (idle[f.colour] ??= []).push(f.h);
        f.h = null;
    };
    const lay = (f, now)=>{
        const cell = key(Math.floor(f.x), Math.max(0, Math.round(f.floor / CELL_H)), Math.floor(f.z));
        let p = patches.get(cell);
        if (!p) patches.set(cell, p = {
            cell,
            petals: [],
            h: null,
            dirty: true
        });
        if (p.petals.length >= MAX_CELL || lying >= MAX_LYING) {
            return;
        }
        p.petals.push({
            x: f.x,
            y: f.floor + 0.012 + p.petals.length % 3 * 0.002,
            z: f.z,
            yaw: f.yaw,
            colour: f.colour,
            at: now
        });
        p.dirty = true;
        lying++;
    };
    const redraw = (p)=>{
        p.dirty = false;
        p.h?.release();
        p.h = null;
        if (!stage || p.petals.length === 0) return;
        p.h = stage.spawnMesh(patchMesh(p, ground, inkOf?.(p.cell) ?? null), place(0, 0, 0));
    };
    const take = (p)=>{
        const out = p.petals;
        lying -= out.length;
        p.petals = [];
        p.h?.release();
        p.h = null;
        patches.delete(p.cell);
        return out;
    };
    const petals = {
        toss (x, y, z, n, o) {
            const k = Math.min(n, MAX_FLYING - flying.length);
            for(let i = 0; i < k; i++){
                const r = (w)=>rand(o.seed, 'petal', w, i);
                const a = r('a') * Math.PI * 2;
                const out = o.spread * Math.sqrt(r('r'));
                const reach = o.reach ?? 0;
                const up = o.up * (0.6 + r('up') * 0.5);
                const vy = Math.sqrt(2 * GRAVITY * up);
                const t = vy / GRAVITY + 0.8;
                const tx = (o.dirX ?? 0) * reach + Math.cos(a) * out, tz = (o.dirZ ?? 0) * reach + Math.sin(a) * out;
                const colour = Math.floor(r('c') * FINERY.petals.length);
                const px = x + (r('jx') - 0.5) * 0.06, pz = z + (r('jz') - 0.5) * 0.06;
                flying.push({
                    x: px,
                    y,
                    z: pz,
                    vx: tx / t,
                    vy,
                    vz: tz / t,
                    floor: o.floor,
                    away: false,
                    age: -r('delay') * 0.25,
                    spin: 4 + r('spin') * 6,
                    yaw: r('yaw') * Math.PI * 2,
                    colour,
                    seed: o.seed * 31 + i,
                    h: handleFor(colour, px, y, pz)
                });
            }
        },
        step (dt, now, wind) {
            clock = now;
            for(let i = flying.length - 1; i >= 0; i--){
                const f = flying[i];
                f.age += dt;
                if (f.age < 0) continue;
                if (f.away) {
                    f.vx += (wind.dirX * (1.2 + wind.strength) - f.vx) * dt * 0.8;
                    f.vz += (wind.dirZ * (1.2 + wind.strength) - f.vz) * dt * 0.8;
                    f.vy += (0.7 - f.vy) * dt;
                } else {
                    f.vy = Math.max(-FALL, f.vy - GRAVITY * dt);
                    if (f.vy < 0) {
                        const k = Math.exp(-DRAG * dt);
                        f.vx = f.vx * k + wind.dirX * wind.strength * 0.25 * dt + Math.sin(f.age * 3 + f.seed) * 0.35 * dt;
                        f.vz = f.vz * k + wind.dirZ * wind.strength * 0.25 * dt + Math.cos(f.age * 2.6 + f.seed) * 0.35 * dt;
                    }
                }
                f.x += f.vx * dt;
                f.y += f.vy * dt;
                f.z += f.vz * dt;
                if (!f.away && f.y <= f.floor + 0.01 && f.vy < 0) {
                    lay(f, now);
                    retire(f);
                    flying.splice(i, 1);
                    continue;
                }
                if (f.away && (f.y > f.floor + 7 || f.age > 14)) {
                    retire(f);
                    flying.splice(i, 1);
                }
            }
            const t = Math.floor(now * 15);
            if (t !== tick) {
                tick = t;
                const k = farScale(3);
                for (const f of flying){
                    if (!f.h) continue;
                    const a = Math.max(0, f.age);
                    f.h.setMatrix(tumble(f.x, f.y, f.z, f.yaw + a * f.spin * 0.3, Math.sin(a * f.spin) * 1.1, m4, k));
                }
                const size = k < 1.4 ? 1 : k < 2 ? 1.45 : 1.9;
                if (size !== ground) {
                    ground = size;
                    for (const p of patches.values())p.dirty = true;
                }
                for (const p of patches.values())if (p.dirty) redraw(p);
            }
        },
        cells: ()=>[
                ...patches.keys()
            ],
        sweep (cell) {
            const p = patches.get(cell);
            if (!p) return 0;
            const gone = take(p);
            if (stage) {
                for(let i = 0; i < gone.length; i += 6){
                    const q = gone[i];
                    fxOf(stage).play({
                        actor: 'puff',
                        variant: 'dust'
                    }, 0.45, (t, m)=>place(q.x, q.y + 0.03 + t * 0.1, q.z, 0, 0.25 + t * 0.4, 0.25 + t * 0.4, 0.25 + t * 0.4, m), {
                        delay: i / 6 * 0.05
                    });
                }
            }
            return gone.length;
        },
        blow (cells) {
            const list = cells ?? [
                ...patches.keys()
            ];
            for (const cell of list){
                const p = patches.get(cell);
                if (!p) continue;
                for (const q of take(p)){
                    if (flying.length >= MAX_FLYING) break;
                    const r = rand(q.at * 1000, q.x, q.z);
                    flying.push({
                        x: q.x,
                        y: q.y + 0.02,
                        z: q.z,
                        vx: 0,
                        vy: 0.4 + r * 0.6,
                        vz: 0,
                        floor: q.y,
                        away: true,
                        age: -r * 2.5,
                        spin: 5 + r * 5,
                        yaw: q.yaw,
                        colour: q.colour,
                        seed: Math.floor(r * 1000),
                        h: handleFor(q.colour, q.x, q.y + 0.02, q.z)
                    });
                }
            }
        },
        get flying () {
            return flying.length;
        },
        get lying () {
            return lying;
        },
        oldest (now) {
            let first = Infinity;
            for (const p of patches.values())for (const q of p.petals)first = Math.min(first, q.at);
            return first === Infinity ? 0 : now - first;
        },
        dispose () {
            for (const f of flying)f.h?.release();
            flying.length = 0;
            for (const hs of idle)for (const h of hs ?? [])h.release();
            idle.length = 0;
            for (const p of patches.values())p.h?.release();
            patches.clear();
            lying = 0;
            void clock;
        }
    };
    return petals;
}
