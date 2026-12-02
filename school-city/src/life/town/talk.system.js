import { defineSystem } from '../api.js';
import { restingMesh } from '../../parts/people/loads.js';
import { DESIGN_HEIGHT, lookOf } from '../../parts/people/person.js';
import { coinMesh, talkBubbleMesh } from '../../parts/people/talk-art.js';
import { PEOPLE } from '../../style/people.js';
import { LOADS, TALK } from '../../style/town-life.js';
import { cameraAngles, facing } from '../people/people.system.js';
import { place } from '../motion/pose.js';
import { beatNow, talksOnStage } from './talk.js';
export function chooseBubbles(all, cap, gap) {
    const out = [];
    for (const b of [
        ...all
    ].sort((p, q)=>p.start - q.start || p.talk - q.talk)){
        if (out.length >= cap) break;
        if (out.some((o)=>o.talk !== b.talk && Math.hypot(o.x - b.x, o.z - b.z) < gap)) continue;
        out.push(b);
    }
    return out;
}
const viewOf = ()=>globalThis.__lc?.view;
export function bubbleCap(quality, phone) {
    if (quality && quality.levels.length > 1 && quality.level >= quality.levels.length - 1) return 0;
    return Math.max(0, Math.round(phone ? TALK.capPhone : TALK.cap));
}
function isPhone() {
    const w = globalThis.innerWidth, h = globalThis.innerHeight;
    return typeof w === 'number' && typeof h === 'number' && Math.min(w, h) < PEOPLE.phoneSide;
}
function farness(view) {
    if (!view?.getCamera || view.getEyeCamera?.()) return 0;
    return Math.max(0, Math.min(1, (6 - view.getCamera().zoom) / (6 - 1.6)));
}
const heights = new WeakMap();
function headOf(p) {
    let h = heights.get(p);
    if (h === undefined) heights.set(p, h = DESIGN_HEIGHT * lookOf(p.look, p.child).scale);
    return p.y + h + 0.06;
}
function draw(state, stage, key, mesh, m) {
    let list = state.pool.get(key);
    if (!list) state.pool.set(key, list = []);
    const i = state.used.get(key) ?? 0;
    state.used.set(key, i + 1);
    let h = list[i];
    if (!h) {
        h = stage.spawnMesh(mesh(), m);
        list.push(h);
    } else h.setVisible(true);
    h.setMatrix(m);
}
const arcM = new Array(16).fill(0);
export default defineSystem({
    id: 'talk',
    order: 21,
    create () {
        return {
            pool: new Map(),
            used: new Map()
        };
    },
    update (state, _dt, _signals, ctx) {
        const was = new Map(state.used);
        state.used.clear();
        const talks = talksOnStage(ctx.stage);
        const view = viewOf();
        const cap = talks && talks.list.length > 0 ? bubbleCap(view?.quality?.() ?? null, isPhone()) : 0;
        if (cap > 0 && talks) {
            const cam = cameraAngles();
            const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
            const W = view?.canvas?.clientWidth ?? 0, H = view?.canvas?.clientHeight ?? 0;
            const fly = Boolean(view?.getEyeCamera?.());
            const seen = (x, y, z)=>{
                if (fly || !view?.worldToScreen || W === 0) return true;
                const [sx, sy] = view.worldToScreen([
                    x,
                    y,
                    z
                ]);
                return sx > -60 && sx < W + 60 && sy > -60 && sy < H + 60;
            };
            const all = [];
            const flying = [];
            for (const t of talks.list){
                if (t.state === 'off' || !t.buyer.visible) continue;
                const s = talks.now - t.start;
                const b = t.buyer;
                const seller = t.seller && t.seller.visible ? t.seller : null;
                const by = headOf(b);
                const sx = seller ? seller.x : t.counter.x, sz = seller ? seller.z : t.counter.z;
                const sy = seller ? headOf(seller) : t.counter.y + 0.2;
                if (!seen(b.x, by, b.z)) continue;
                const buyerLeft = b.x * rx + b.z * rz <= sx * rx + sz * rz;
                const mine = beatNow(t, t.start + s, 'buyer');
                const theirs = beatNow(t, t.start + s, 'seller');
                if (mine) all.push({
                    talk: t.id,
                    start: t.start,
                    pic: mine.pic,
                    side: buyerLeft ? 'L' : 'R',
                    x: b.x,
                    y: by,
                    z: b.z,
                    age: s - mine.at
                });
                if (theirs) all.push({
                    talk: t.id,
                    start: t.start,
                    pic: theirs.pic,
                    side: buyerLeft ? 'R' : 'L',
                    x: sx,
                    y: sy,
                    z: sz,
                    age: s - theirs.at
                });
                flying.push({
                    talk: t,
                    s
                });
            }
            const far = farness(view);
            const sc = TALK.near + (TALK.far - TALK.near) * far;
            const shown = chooseBubbles(all, cap, TALK.gap);
            for (const b of shown){
                const u = Math.min(1, b.age / 0.12);
                const k = u < 1 ? 0.3 + 0.85 * u : 1;
                draw(state, ctx.stage, `${b.pic}:${b.side}`, ()=>talkBubbleMesh(b.pic, b.side), facing(b.x, b.y, b.z, cam, sc * k));
            }
            const grow = 1 + (LOADS.far - 1) * far;
            for (const { talk: t, s } of flying){
                if (!shown.some((b)=>b.talk === t.id)) continue;
                const b = t.buyer;
                const hand = {
                    x: b.x + Math.sin(b.heading) * 0.12,
                    y: b.y + 0.24,
                    z: b.z + Math.cos(b.heading) * 0.12
                };
                const seller = t.seller && t.seller.visible ? t.seller : null;
                const there = seller ? {
                    x: seller.x + Math.sin(seller.heading) * 0.12,
                    y: seller.y + 0.26,
                    z: seller.z + Math.cos(seller.heading) * 0.12
                } : t.counter;
                const cu = (s - t.coinAt) / TALK.coinFlight;
                if (cu >= 0 && cu < 1) draw(state, ctx.stage, 'coin', coinMesh, arc(hand, there, cu, 0.28, cu * 14, grow));
                const hu = (s - t.handAt) / TALK.handFlight;
                if (hu >= 0 && hu < 1 && t.item) {
                    const item = t.item;
                    draw(state, ctx.stage, `item:${item}`, ()=>restingMesh(item), arc(t.counter, hand, hu, 0.22, b.heading, 0.8 * grow));
                }
            }
        }
        for (const [key, n] of was){
            const list = state.pool.get(key);
            for(let i = state.used.get(key) ?? 0; i < n; i++)list[i]?.setVisible(false);
        }
    },
    dispose (state) {
        for (const list of state.pool.values())for (const h of list)h.release();
        state.pool.clear();
        state.used.clear();
    }
});
function arc(a, b, u, lift, yaw, k) {
    const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u;
    const y = a.y + (b.y - a.y) * u + 4 * u * (1 - u) * lift;
    return place(x, y, z, yaw, k, k, k, arcM);
}
