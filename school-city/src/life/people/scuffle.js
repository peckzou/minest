import { key, keyX, keyY, keyZ } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { SCUFFLE } from '../../style/town-life.js';
const OWN = new Set([
    'loaf',
    'fishes',
    'basket',
    'bucket'
]);
const GROUND = new Set([
    'path',
    'plaza',
    'grass',
    'trail',
    'sand',
    'garden'
]);
export function createScuffles(host) {
    let now = null;
    let rest = 0;
    let count = 0;
    const free = (p)=>!p.child && p.mode === 'walk' && p.visible && p.scuffle === null && p.fade >= 1 && !p.leaving && (!p.carrying || p.load !== null && OWN.has(p.load)) && !p.brisk && !p.party && p.chat <= 0 && p.startled <= 0 && p.held < 0 && !p.queued && p.walk !== null && p.walk[p.at].kind === 'move' && p.goal?.haunt?.type !== 'workplace' && !host.busy(p);
    const groundOk = (node)=>{
        const nav = host.nav(), shape = host.shape();
        if (!nav || !shape || node < 0) return false;
        const n = nav.nodes[node];
        if (!GROUND.has(n.surface) || n.rot !== undefined || n.passage !== undefined || n.clutter) return false;
        const c = n.cell;
        if (keyY(c) > 0 && shape.structureAt.has(key(keyX(c), keyY(c) - 1, keyZ(c)))) return false;
        for(let k = nav.linkStart[node]; k < nav.linkStart[node + 1]; k++){
            const link = nav.linkOf[k];
            if (nav.runOf[link] >= 0) return false;
            const l = nav.links[link];
            if (l.via === 'stairs' || l.via === 'gate') return false;
        }
        return true;
    };
    const start = (p, q, forced = false)=>{
        const r = (what)=>rand(host.seed(), 'scuffle', what, count + 1);
        const x = (p.x + q.x) / 2, z = (p.z + q.z) / 2;
        let ax = q.x - p.x, az = q.z - p.z;
        const len = Math.hypot(ax, az);
        if (len < 1e-3) {
            ax = Math.sin(p.heading);
            az = Math.cos(p.heading);
        } else {
            ax /= len;
            az /= len;
        }
        const s = {
            n: ++count,
            a: p,
            b: q,
            x,
            y: Math.max(p.y, q.y),
            z,
            cell: p.cell,
            ax,
            az,
            phase: 'fight',
            t: 0,
            age: 0,
            fight: SCUFFLE.fightMin + r('fight') * (SCUFFLE.fightMax - SCUFFLE.fightMin),
            setDown: new Map(),
            responder: null,
            makeUp: !forced && r('make-up') < SCUFFLE.makeUp,
            ...forced ? {
                forced: true
            } : {},
            cx: x,
            cz: z,
            watchers: [],
            seed: r('seed') * 1e9 >>> 0
        };
        for (const w of [
            p,
            q
        ]){
            w.scuffle = s;
            w.inCloud = true;
            if (w.load) {
                s.setDown.set(w, w.load);
                w.load = null;
                w.carrying = false;
            }
            w.chat = 0;
            w.chatWith = null;
            w.dodgeTo = 0;
        }
        const near = [];
        for (const o of host.people){
            if (o === p || o === q || !o.visible || o.scuffle || o.leaving || o.fade < 1 || o.inCloud) continue;
            if (o.mode !== 'walk' && o.mode !== 'linger') continue;
            if (o.mode === 'walk' && o.walk[o.at].kind !== 'move') continue;
            if (o.brisk || host.busy(o) || o.party) continue;
            const d = Math.hypot(o.x - x, o.z - z);
            if (d > SCUFFLE.watchReach || Math.abs(o.y - s.y) > 0.6) continue;
            near.push({
                p: o,
                d
            });
        }
        near.sort((a, b)=>a.d - b.d || (a.p.id < b.p.id ? -1 : 1));
        for (const { p: o } of near.slice(0, Math.max(0, Math.round(SCUFFLE.watchers)))){
            const cheer = !o.child && o.seat < 0 && rand(o.seed, 'cheer', s.n) < SCUFFLE.cheer;
            s.watchers.push({
                p: o,
                act: cheer ? 'cheer' : 'watch'
            });
            o.scuffle = s;
        }
        for (const c of s.watchers){
            if (!c.p.child) continue;
            const adult = s.watchers.filter((w)=>!w.p.child && w.act !== 'cover' && w.p.seat < 0).sort((a, b)=>Math.hypot(a.p.x - c.p.x, a.p.z - c.p.z) - Math.hypot(b.p.x - c.p.x, b.p.z - c.p.z))[0];
            if (adult && Math.hypot(adult.p.x - c.p.x, adult.p.z - c.p.z) < 1.2) adult.act = 'cover';
        }
        now = s;
        host.events?.scuffle?.(s, 'start');
        return s;
    };
    const release = (s, done)=>{
        for (const w of [
            s.a,
            s.b
        ]){
            const had = s.setDown.get(w);
            if (had && w.mode !== 'gone') {
                w.load = had;
                w.carrying = true;
            }
            if (w.costume === 'askew') w.costume = null;
            w.scuffle = null;
            w.inCloud = false;
            w.react = null;
            if (w.seat === 0 && w.mode === 'walk') w.seat = -1;
            w.stuck = 0;
        }
        for (const { p } of s.watchers){
            if (p.scuffle === s) p.scuffle = null;
            p.startled = Math.min(p.startled, 0.4 + rand(p.seed, 'after', s.n) * 0.6);
        }
        if (done && s.makeUp && s.a.mode === 'walk' && s.b.mode === 'walk') {
            const ga = host.innGoal(s.a, s.b), gb = host.innGoal(s.b, s.a);
            if (ga && gb) {
                s.a.want = ga;
                s.b.want = gb;
            }
        }
        now = null;
        rest = host.dials?.rest ?? SCUFFLE.restMin + rand(host.seed(), 'scuffle-rest', s.n) * Math.max(0, SCUFFLE.restMax - SCUFFLE.restMin);
        host.events?.scuffle?.(s, 'end');
    };
    const faceTo = (p, x, z)=>{
        if (Math.hypot(x - p.x, z - p.z) > 1e-4) p.heading = Math.atan2(x - p.x, z - p.z);
    };
    return {
        get now () {
            return now;
        },
        get rest () {
            return rest;
        },
        bump (p, q, lat, squeeze) {
            if (now || rest > 0) return false;
            if (!squeeze && lat > SCUFFLE.bumpLat) return false;
            if (!free(p) || !free(q) || !groundOk(p.node) || !groundOk(q.node)) return false;
            const k = rand(p.seed, 'scuffle', q.seed, p.trips, q.trips);
            if (k >= (squeeze ? host.dials?.squeeze ?? SCUFFLE.squeeze : host.dials?.chance ?? SCUFFLE.chance)) return false;
            start(p, q);
            return true;
        },
        between (a, b) {
            if (now || a === b || a.scuffle || b.scuffle) return null;
            rest = 0;
            return start(a, b, true);
        },
        provoke () {
            if (now) return now;
            let best = null;
            let bestD = 1.2;
            const people = host.people;
            for(let i = 0; i < people.length; i++){
                const p = people[i];
                if (!free(p) || !groundOk(p.node)) continue;
                for(let j = i + 1; j < people.length; j++){
                    const q = people[j];
                    const d = Math.hypot(q.x - p.x, q.z - p.z);
                    if (d >= bestD || Math.abs(q.y - p.y) > 0.3 || !free(q) || !groundOk(q.node)) continue;
                    bestD = d;
                    best = [
                        p,
                        q
                    ];
                }
            }
            if (!best) return null;
            rest = 0;
            return start(best[0], best[1]);
        },
        step (dt) {
            if (rest > 0) rest = Math.max(0, rest - dt);
            const s = now;
            if (!s) return;
            for (const w of [
                s.a,
                s.b
            ]){
                if (w.mode !== 'walk' && !(s.forced && w.mode === 'linger') || w.leaving || !w.visible) {
                    release(s, false);
                    return;
                }
            }
            s.t += dt;
            s.age += dt;
            const a = s.a, b = s.b;
            switch(s.phase){
                case 'fight':
                    {
                        const roll = Math.sin(s.age * 1.6 + s.seed % 7) * SCUFFLE.roll;
                        s.cx = s.x + s.ax * roll;
                        s.cz = s.z + s.az * roll;
                        if (s.responder === null && s.age > 0.8 && host.respond) {
                            s.responder = host.respond(s);
                            if (s.responder) s.fight = Math.max(s.fight, SCUFFLE.waitBreak);
                        }
                        if (s.t >= s.fight) {
                            s.phase = 'dazed';
                            s.t = 0;
                            a.inCloud = b.inCloud = false;
                            faceTo(a, b.x, b.z);
                            faceTo(b, a.x, a.z);
                            a.seat = b.seat = 0;
                            for (const w of [
                                a,
                                b
                            ])if (w.costume === null) w.costume = 'askew';
                            a.poseTime = b.poseTime = 0;
                        }
                        break;
                    }
                case 'dazed':
                    if (s.t >= SCUFFLE.dazed) {
                        s.phase = 'up';
                        s.t = 0;
                        a.seat = b.seat = -1;
                    }
                    break;
                case 'up':
                    if (s.t >= SCUFFLE.up) {
                        if (s.makeUp) {
                            s.phase = 'shake';
                            s.t = 0;
                        } else {
                            release(s, true);
                            return;
                        }
                    }
                    break;
                case 'shake':
                    if (s.t >= SCUFFLE.shake) {
                        release(s, true);
                        return;
                    }
                    break;
            }
            for (const w of [
                a,
                b
            ]){
                w.poseTime += dt;
                w.pose = 'stand';
                w.react = s.phase === 'fight' ? 'stand' : s.phase === 'dazed' ? 'sit' : s.phase === 'up' ? 'dust' : 'shake';
            }
            const watching = s.phase === 'fight' || s.phase === 'dazed';
            for (const w of s.watchers){
                const o = w.p;
                if (o.scuffle !== s || o.mode === 'gone' || o.mode === 'home' || o.mode === 'visit' || !o.visible) continue;
                if (!watching) continue;
                o.startled = Math.max(o.startled, 0.3);
                o.startledFace = Math.atan2(s.cx - o.x, s.cz - o.z);
                let off = o.startledFace - o.heading;
                off -= Math.round(off / (Math.PI * 2)) * Math.PI * 2;
                if (Math.abs(off) < 0.3 && o.seat < 0) o.react = s.phase === 'fight' && w.act === 'cheer' ? 'cheer' : w.act === 'cover' ? 'cover' : 'stand';
            }
        },
        sync () {
            const s = now;
            if (!s) return;
            const nav = host.nav();
            const node = nav?.nodeAt.get(s.cell);
            if (node === undefined || !groundOk(node)) release(s, false);
        },
        end () {
            if (now) release(now, false);
        },
        breakUp () {
            if (now && now.phase === 'fight') now.fight = Math.min(now.fight, now.t);
        }
    };
}
