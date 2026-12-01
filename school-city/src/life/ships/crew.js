import { rand } from '../../core/rand.js';
import { aimArm } from '../../parts/people/hands.js';
import { buildPerson, lookOf, PIECES, rigOf } from '../../parts/people/person.js';
import { poseOf, rigMatrices } from '../../parts/people/pose.js';
import { PERSON } from '../../style/people.js';
import { PALETTE, RAMPS } from '../../style/palette.js';
import { place } from '../motion/pose.js';
const HIDDEN = [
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
    0,
    0,
    1
];
const PACE = 0.72;
const GOODS_KIND = new WeakMap();
export function goodsKindOf(h) {
    return GOODS_KIND.get(h);
}
export function markGoods(h, kind) {
    GOODS_KIND.set(h, kind);
}
const ON_DECK = new Set([
    'idle',
    'to-cargo',
    'cargo',
    'deck',
    'back-deck',
    'stow',
    'home'
]);
export const CARGO_AT = [
    0.13,
    0.16
];
export const CARGO_GRIP = [
    0.1,
    0.24,
    0.1
];
const CARGO = {
    galleon: [
        'crate',
        'barrel',
        'crate'
    ],
    cog: [
        'barrel',
        'sack',
        'barrel'
    ],
    galley: [
        'sack',
        'crate',
        'sack'
    ]
};
export class Crew {
    stage;
    landing;
    sailors = [];
    slots = [];
    deck = [];
    pile = null;
    toLand = 0;
    local = new Float32Array(80);
    world = new Float32Array(16);
    time = 0;
    claimed = new Set();
    claimedSlots = new Set();
    hull = null;
    constructor(stage, seed, kind, places, hatch, cargo, landing){
        this.stage = stage;
        this.landing = landing;
        for (const dz of [
            -0.36,
            -0.08,
            0.2
        ])for (const dx of [
            -0.26,
            0.26
        ])this.slots.push([
            hatch[0] + dx,
            hatch[1],
            hatch[2] + dz
        ]);
        const kinds = CARGO[kind] ?? CARGO.galleon;
        this.deck = this.slots.map((_, i)=>{
            if (i >= cargo) return null;
            const h = stage.spawn({
                actor: 'ship-goods',
                variant: kinds[i % 3],
                params: {
                    look: rand(seed, 'cargo', i) * 1000 | 0
                }
            }, HIDDEN);
            GOODS_KIND.set(h, kinds[i % 3]);
            return h;
        });
        places.forEach((at, i)=>{
            const lookSeed = rand(seed, 'sailor', i) * 1e9 >>> 0;
            const base = lookOf(lookSeed);
            const look = {
                ...base,
                dress: false,
                top: i % 2 === 0 ? PALETTE.white : RAMPS.roof[1],
                bottom: PALETTE.metal,
                hat: i === 0 ? 'cap' : base.hat === 'straw' ? 'none' : base.hat,
                hatColor: PALETTE.redDark,
                child: false
            };
            const meshes = buildPerson(look, `sailor-${seed}-${i}`);
            this.sailors.push({
                look,
                rig: rigOf(look),
                pieces: PIECES.map((p)=>stage.spawnMesh(meshes[p], HIDDEN)),
                place: at,
                leg: 'idle',
                t: 1,
                len: 1,
                stride: rand(seed, 'stride', i),
                wait: 1.5 + i * 2.2,
                loading: false,
                spot: -1,
                slot: -1,
                item: null,
                heading: rand(seed, 'face', i) * Math.PI * 2,
                seed: lookSeed,
                taken: false,
                at: [
                    0,
                    -50,
                    0
                ],
                yaw: 0
            });
        });
    }
    setPile(pile) {
        if (pile && pile !== this.pile) this.toLand = this.landing;
        this.pile = pile;
    }
    get aboard() {
        return this.sailors.every((s)=>s.leg === 'idle' || s.taken);
    }
    get hands() {
        return this.sailors.filter((s)=>!s.taken).length;
    }
    deckHands() {
        const out = [];
        this.sailors.forEach((s, i)=>{
            if (!s.taken && ON_DECK.has(s.leg) && s.at[1] > -10) out.push({
                crew: this,
                i,
                x: s.at[0],
                y: s.at[1],
                z: s.at[2],
                heading: s.yaw,
                look: s.seed
            });
        });
        return out;
    }
    take(i) {
        const s = this.sailors[i];
        if (!s || s.taken || !ON_DECK.has(s.leg)) return false;
        this.recall(s);
        s.taken = true;
        for (const h of s.pieces)h.setMatrix(HIDDEN);
        return true;
    }
    placeOf(i) {
        const s = this.sailors[i], m = this.hull;
        if (!s || !m) return null;
        const p = s.place;
        return [
            m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
            m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
            m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]
        ];
    }
    giveBack(i) {
        const s = this.sailors[i];
        if (!s || !s.taken) return;
        s.taken = false;
        s.leg = 'idle';
        s.t = 1;
        s.wait = 1.5;
    }
    nextJob() {
        const pile = this.pile;
        if (!pile) return null;
        const freeSlot = this.deck.findIndex((d, i)=>!d && !this.claimedSlots.has(i));
        for(let i = pile.items.length - 1; i >= 0; i--)if (pile.items[i] && !this.claimed.has(i) && freeSlot >= 0) return {
            loading: true,
            spot: i,
            slot: freeSlot
        };
        if (this.toLand <= 0) return null;
        const load = this.deck.findIndex((d, i)=>d && !this.claimedSlots.has(i));
        const spot = pile.items.findIndex((it, i)=>!it && !this.claimed.has(i));
        return load >= 0 && spot >= 0 ? {
            loading: false,
            spot,
            slot: load
        } : null;
    }
    update(dt, hull, way, working) {
        this.time += dt;
        const w = (p)=>[
                hull[0] * p[0] + hull[4] * p[1] + hull[8] * p[2] + hull[12],
                hull[1] * p[0] + hull[5] * p[1] + hull[9] * p[2] + hull[13],
                hull[2] * p[0] + hull[6] * p[1] + hull[10] * p[2] + hull[14]
            ];
        const yaw = Math.atan2(hull[8], hull[10]);
        this.hull = hull;
        this.deck.forEach((d, i)=>{
            if (!d) return;
            const p = w(this.slots[i]);
            d.setMatrix(place(p[0], p[1], p[2], yaw + i * 0.4));
        });
        const dist = (a, b)=>Math.hypot(b[0] - a[0], b[2] - a[2]) + Math.abs(b[1] - a[1]) * 0.5;
        this.sailors.forEach((s, i)=>{
            if (s.taken) return;
            const home = w(s.place);
            if (!way) {
                if (s.leg !== 'idle') this.recall(s);
                this.draw(s, home[0], home[1], home[2], yaw + s.heading, 'stand');
                return;
            }
            const pile = this.pile;
            const spot = pile && s.spot >= 0 ? pile.spots[s.spot] : undefined;
            const at = spot ? [
                spot.x - Math.sin(spot.yaw) * 0.22,
                spot.y,
                spot.z - Math.cos(spot.yaw) * 0.22
            ] : way.foot;
            const cargo = s.slot >= 0 ? w(this.slots[s.slot]) : w(way.hatch);
            const rail = w(way.rail), top = w(way.top), foot = way.foot;
            const ends = {
                idle: [
                    home,
                    home
                ],
                'to-cargo': [
                    home,
                    cargo
                ],
                cargo: [
                    cargo,
                    cargo
                ],
                deck: [
                    cargo,
                    rail
                ],
                up: [
                    rail,
                    top
                ],
                plank: [
                    top,
                    foot
                ],
                quay: [
                    foot,
                    at
                ],
                drop: [
                    at,
                    at
                ],
                'back-quay': [
                    at,
                    foot
                ],
                'back-plank': [
                    foot,
                    top
                ],
                down: [
                    top,
                    rail
                ],
                'back-deck': [
                    rail,
                    cargo
                ],
                stow: [
                    cargo,
                    cargo
                ],
                home: [
                    cargo,
                    home
                ]
            };
            if (s.t >= 1) {
                let next;
                switch(s.leg){
                    case 'idle':
                        {
                            const job = working ? this.nextJob() : null;
                            if (!job || (s.wait -= dt) > 0) {
                                this.draw(s, home[0], home[1], home[2], yaw + s.heading, 'stand');
                                return;
                            }
                            s.loading = job.loading;
                            s.spot = job.spot;
                            s.slot = job.slot;
                            this.claimed.add(job.spot);
                            this.claimedSlots.add(job.slot);
                            if (!job.loading) this.toLand--;
                            next = 'to-cargo';
                            break;
                        }
                    case 'to-cargo':
                        next = 'cargo';
                        break;
                    case 'cargo':
                        if (!s.loading) {
                            s.item = this.deck[s.slot] ?? null;
                            this.deck[s.slot] = null;
                        }
                        next = 'deck';
                        break;
                    case 'deck':
                        next = 'up';
                        break;
                    case 'up':
                        next = 'plank';
                        break;
                    case 'plank':
                        next = 'quay';
                        break;
                    case 'quay':
                        next = 'drop';
                        break;
                    case 'drop':
                        {
                            const sp = pile.spots[s.spot];
                            if (s.loading) {
                                s.item = pile.items[s.spot] ?? null;
                                pile.items[s.spot] = null;
                            } else if (s.item) {
                                s.item.setMatrix(place(sp.x, sp.y, sp.z, sp.yaw));
                                pile.items[s.spot] = s.item;
                                s.item = null;
                            }
                            this.claimed.delete(s.spot);
                            next = 'back-quay';
                            break;
                        }
                    case 'back-quay':
                        next = 'back-plank';
                        break;
                    case 'back-plank':
                        next = 'down';
                        break;
                    case 'down':
                        next = 'back-deck';
                        break;
                    case 'back-deck':
                        next = 'stow';
                        break;
                    case 'stow':
                        if (s.item) {
                            this.deck[s.slot] = s.item;
                            s.item = null;
                        }
                        this.claimedSlots.delete(s.slot);
                        next = 'home';
                        break;
                    default:
                        next = 'idle';
                        s.wait = 0.6;
                }
                s.leg = next;
                s.t = 0;
                const [a, b] = ends[next];
                s.len = next === 'cargo' || next === 'stow' ? 0.5 * PACE : next === 'drop' ? 0.5 * PACE : next === 'idle' ? 1 : Math.max(0.05, dist(a, b));
            }
            if (!working && (s.leg === 'quay' || s.leg === 'plank' || s.leg === 'deck' || s.leg === 'up')) {
                if (s.spot >= 0 && !s.loading) this.claimed.delete(s.spot);
                const back = {
                    quay: 'back-quay',
                    plank: 'back-plank',
                    up: 'down',
                    deck: 'back-deck'
                };
                s.leg = back[s.leg];
                s.t = 1 - s.t;
            }
            const [a, b] = ends[s.leg];
            const still = s.leg === 'cargo' || s.leg === 'drop' || s.leg === 'stow' || s.leg === 'idle';
            const step = dt * PACE * (s.item ? 0.85 : 1) / s.len;
            s.t = Math.min(1, s.t + (still ? dt / s.len : step));
            const x = a[0] + (b[0] - a[0]) * s.t, y = a[1] + (b[1] - a[1]) * s.t, z = a[2] + (b[2] - a[2]) * s.t;
            if (!still) s.stride += dt * PACE / (PERSON.height * 2.4);
            const heading = still ? Math.atan2(b[0] - rail[0], b[2] - rail[2]) + Math.PI : Math.atan2(b[0] - a[0], b[2] - a[2]);
            const pose = still ? s.leg === 'idle' ? 'stand' : 'tend' : s.item ? 'carry' : 'walk';
            this.draw(s, x, y, z, heading, pose);
            void i;
        });
    }
    recall(s) {
        if (s.item) {
            const free = this.deck.findIndex((d)=>!d);
            if (free >= 0) this.deck[free] = s.item;
            else this.deck[s.slot >= 0 ? s.slot : 0] = s.item;
            s.item = null;
        }
        if (s.spot >= 0) this.claimed.delete(s.spot);
        if (s.slot >= 0) this.claimedSlots.delete(s.slot);
        s.leg = 'idle';
        s.t = 1;
    }
    draw(s, x, y, z, heading, pose) {
        s.at[0] = x;
        s.at[1] = y;
        s.at[2] = z;
        s.yaw = heading;
        const phase = pose === 'walk' || pose === 'carry' ? s.stride : this.time;
        const p = poseOf(pose === 'carry' ? 'walk' : pose, phase);
        if (pose === 'carry') for (const side of [
            1,
            -1
        ])aimArm(p, s.rig, side, [
            side * CARGO_GRIP[0],
            CARGO_GRIP[1],
            CARGO_GRIP[2]
        ]);
        rigMatrices(s.look, p, this.local, 0, s.rig);
        const c = Math.cos(heading) * s.look.scale, sn = Math.sin(heading) * s.look.scale;
        for(let i = 0; i < 5; i++){
            const k = i * 16, m = this.world;
            for(let col = 0; col < 4; col++){
                const o = k + col * 4;
                const lx = this.local[o], ly = this.local[o + 1], lz = this.local[o + 2];
                m[col * 4] = c * lx + sn * lz + (col === 3 ? x : 0);
                m[col * 4 + 1] = s.look.scale * ly + (col === 3 ? y : 0);
                m[col * 4 + 2] = -sn * lx + c * lz + (col === 3 ? z : 0);
                m[col * 4 + 3] = col === 3 ? 1 : 0;
            }
            s.pieces[i].setMatrix(m);
        }
        if (s.item) s.item.setMatrix(place(x + Math.sin(heading) * CARGO_AT[0], y + CARGO_AT[1], z + Math.cos(heading) * CARGO_AT[0], heading));
    }
    release() {
        for (const s of this.sailors){
            for (const h of s.pieces)h.release();
            s.item?.release();
            s.item = null;
        }
        for (const d of this.deck)d?.release();
        this.deck = [];
        this.sailors = [];
        this.hull = null;
    }
}
