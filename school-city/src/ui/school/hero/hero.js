import { CELL_H, keyX, keyY, keyZ } from '../../../core/grid.js';
import { phoneSized, lifeLow } from '../../../life/quality.js';
import { buildPerson, DESIGN_HEIGHT, PIECES, rigOf } from '../../../parts/people/person.js';
import { poseOf, rigMatrices } from '../../../parts/people/pose.js';
import { createRouter } from '../../../life/people/route.js';
import { AVENUE_X, MAIN_STREET_Z, centerOf, slotOf } from '../../../school/school-town.js';
import { PLACE_XP, discover } from '../../../school/places.js';
import { RARITY_INFO, STAT_NAMES, levelOf } from '../../../school/gear.js';
import { JUMP_SECONDS, RUN_FROM, RUN_SPEED, WALK_SPEED, clamp, easeOut, effectBudget, followStep, glideFactor, jumpAt, makePath, nearestNode, pickNode, pop, readHero, sampleAt, settle, timelineOf, turnBetween, walkSpeed, widthFor, writeHero } from '../../../school/hero-logic.js';
import { sharedAudioContext } from '../activities/kinds/piano-rhythm.js';
import { auraMesh, bitMesh, bookMesh, BIT_COLORS, companionMesh, wornArt } from './gear-art.js';
import { createFx } from './hero-fx.js';
import { say, word } from './labels.js';
export const HERO_SCALE = 1.9;
const FIGURE_H = DESIGN_HEIGHT * HERO_SCALE;
const LOOK = {
    skin: '#f6d2b4',
    hair: '#4a3a34',
    top: '#fdfaf3',
    bottom: '#5d6f96',
    hairStyle: 'short',
    hat: 'none',
    hatColor: '#ffd96e',
    dress: false,
    child: true,
    scale: 1,
    girth: 1
};
const RIG = rigOf(LOOK);
function mulInto(o, a, b, bo = 0) {
    for(let c = 0; c < 4; c++){
        const b0 = b[bo + c * 4], b1 = b[bo + c * 4 + 1], b2 = b[bo + c * 4 + 2], b3 = b[bo + c * 4 + 3];
        for(let r = 0; r < 4; r++)o[c * 4 + r] = a[r] * b0 + a[4 + r] * b1 + a[8 + r] * b2 + a[12 + r] * b3;
    }
}
function trs(o, x, y, z, angle, sx, sy, sz) {
    const c = Math.cos(angle), s = Math.sin(angle);
    o[0] = c * sx;
    o[1] = 0;
    o[2] = -s * sx;
    o[3] = 0;
    o[4] = 0;
    o[5] = sy;
    o[6] = 0;
    o[7] = 0;
    o[8] = s * sz;
    o[9] = 0;
    o[10] = c * sz;
    o[11] = 0;
    o[12] = x;
    o[13] = y;
    o[14] = z;
    o[15] = 1;
}
function aboutPoint(o, k, rotX, ax, ay, az) {
    const c = Math.cos(rotX) * k, s = Math.sin(rotX) * k;
    o[0] = k;
    o[1] = 0;
    o[2] = 0;
    o[3] = 0;
    o[4] = 0;
    o[5] = c;
    o[6] = s;
    o[7] = 0;
    o[8] = 0;
    o[9] = -s;
    o[10] = c;
    o[11] = 0;
    o[12] = ax - k * ax;
    o[13] = ay - (c * ay - s * az);
    o[14] = az - (s * ay + c * az);
    o[15] = 1;
}
const P_STAR_GOLD = 0, P_STAR_PINK = 1, P_STAR_BLUE = 2, P_DOT = 3, P_INK = 4, P_RING_GOLD = 5, P_RING_WHITE = 6, P_DISC = 7;
const POOLS = [
    {
        kind: 'star',
        color: 0,
        n: 16
    },
    {
        kind: 'star',
        color: 2,
        n: 8
    },
    {
        kind: 'star',
        color: 3,
        n: 8
    },
    {
        kind: 'dot',
        color: 1,
        n: 16
    },
    {
        kind: 'ink',
        color: 0,
        n: 10
    },
    {
        kind: 'ring',
        color: 0,
        n: 3
    },
    {
        kind: 'ring',
        color: 1,
        n: 2
    },
    {
        kind: 'disc',
        color: 0,
        n: 2
    }
];
const WALKABLE_FLOOR = new Set([
    'path',
    'plaza',
    'garden',
    'trail'
]);
const WALKABLE_OTHER = new Set([
    'grass',
    'sand',
    'deck'
]);
export function createHero(deps) {
    const { view, ui } = deps;
    const stage = view.stage;
    const fx = createFx(ui.el, view);
    let nav = null;
    let router = null;
    let nodes = 0;
    let nx = new Float32Array(0), ny = new Float32Array(0), nz = new Float32Array(0);
    let walk = new Uint8Array(0);
    let interior = new Set();
    let placed = false;
    let checkedNav = null;
    let px = 0, py = 0, pz = 0, heading = 0, speed = 0;
    let path = null;
    let pathS = 0;
    let windup = 0;
    let studyAt = null;
    let studying = 0;
    let mode = 'idle';
    let stopBounce = 0;
    let warp = null;
    let spawnPop = -1;
    let time = 0;
    let stride = 0;
    let saved = false;
    let lastSave = 0;
    const sample = {
        x: 0,
        y: 0,
        z: 0,
        heading: 0
    };
    let handles = null;
    let book = null;
    let bookPop = 0;
    const ROOT = new Float32Array(16), TMP = new Float32Array(16), AN = new Float32Array(16), RIGM = new Float32Array(80);
    const WORLD = [
        0,
        1,
        2,
        3,
        4
    ].map(()=>new Float32Array(16));
    trs(ROOT, 0, -50, 0, 0, 1, 1, 1);
    const cur = {
        legL: 0,
        legR: 0,
        armL: 0,
        armR: 0,
        outL: 0.1,
        outR: 0.1,
        lean: 0,
        lift: 0,
        twist: 0
    };
    let basePose = poseOf('stand', 0);
    let poseKey = -1;
    const jf = {
        lift: 0,
        tall: 1,
        air: 0
    };
    let jumpT = -1;
    let shown = true;
    const worn = new Map();
    let auraH = null;
    let compH = null;
    let cx = 0, cy = 0, cz = 0, cHead = 0, cPop = 1;
    let following = false;
    const camAt = {
        x: 0,
        y: 0,
        z: 0
    };
    let camLast = null;
    let followHold = 0;
    let bitHandles = null;
    const poolStart = new Int32Array(POOLS.length), poolEnd = new Int32Array(POOLS.length);
    let bitN = 0;
    const bx = new Float32Array(128), by = new Float32Array(128), bz = new Float32Array(128);
    const bvx = new Float32Array(128), bvy = new Float32Array(128), bvz = new Float32Array(128);
    const bage = new Float32Array(128), bmax = new Float32Array(128), bsize = new Float32Array(128), bspin = new Float32Array(128), bgrav = new Float32Array(128);
    const balive = new Uint8Array(128);
    const BIT = new Float32Array(16);
    trs(BIT, 0, -50, 0, 0, 1, 1, 1);
    let rng = 0x9e3779b9;
    const rand = ()=>{
        rng ^= rng << 13;
        rng >>>= 0;
        rng ^= rng >>> 17;
        rng ^= rng << 5;
        rng >>>= 0;
        return rng / 4294967296;
    };
    let moteClock = 0;
    let dustClock = 0;
    const queue = [];
    let seq = null;
    let tapHandler = null;
    let onStateCb = null;
    let tagClock = 0;
    let placeClock = 0;
    let onDiscoverCb = null;
    let levelNow = 1;
    let heroName = '';
    const budget = ()=>effectBudget(deps.reducedMotion(), lifeLow(), phoneSized());
    function spawnFigure() {
        const meshes = buildPerson(LOOK, 'school-hero');
        handles = PIECES.map((p)=>stage.spawnMesh(meshes[p], ROOT));
        book = stage.spawnMesh(bookMesh(), ROOT);
        book.setVisible(false);
    }
    function applyGear(learner, popNew) {
        levelNow = learner.level.level;
        for (const slot of [
            'head',
            'body',
            'back',
            'hands',
            'feet'
        ]){
            const g = learner.equipped[slot];
            const have = worn.get(slot);
            if (have && (!g || have.id === g.skillId)) {
                if (!g) {
                    for (const h of have.handles)h.release();
                    worn.delete(slot);
                }
                continue;
            }
            if (!g) continue;
            if (have) for (const h of have.handles)h.release();
            const arts = slot === 'feet' ? [
                wornArt(g, -1),
                wornArt(g, 1)
            ] : [
                wornArt(g)
            ];
            const ok = arts.filter((a)=>a !== null);
            worn.set(slot, {
                id: g.skillId,
                handles: ok.map((a)=>stage.spawnMesh(a.mesh, ROOT)),
                arts: ok,
                pop: popNew ? 0 : 1,
                slot,
                swing: slot === 'body'
            });
        }
        const aura = learner.equipped.aura;
        if (aura?.skillId !== auraH?.id) {
            auraH?.h.release();
            auraH = aura ? {
                id: aura.skillId,
                h: stage.spawnMesh(auraMesh(aura), ROOT),
                tier: BIT_TIER(aura)
            } : null;
        }
        const comp = learner.equipped.companion;
        if (comp?.skillId !== compH?.id) {
            compH?.h.release();
            compH = comp ? {
                id: comp.skillId,
                h: stage.spawnMesh(companionMesh(comp), ROOT),
                tier: BIT_TIER(comp)
            } : null;
            cPop = popNew ? 0 : 1;
            cx = px - 0.5;
            cz = pz - 0.4;
            cy = py;
        }
    }
    const BIT_TIER = (g)=>[
            'common',
            'uncommon',
            'rare',
            'epic',
            'legendary'
        ].indexOf(g.rarity);
    function ensureBits() {
        if (bitHandles) return true;
        const b = budget();
        if (b.particles <= 0) return false;
        const ratio = clamp(b.particles / 64, 0.25, 1);
        bitHandles = [];
        let i = 0;
        POOLS.forEach((p, k)=>{
            const n = p.kind === 'ring' || p.kind === 'disc' ? p.n : Math.max(2, Math.round(p.n * ratio));
            poolStart[k] = i;
            const mesh = bitMesh(p.kind, BIT_COLORS[p.color] ?? '#ffffff');
            for(let j = 0; j < n && i < 128; j++, i++){
                const h = stage.spawnMesh(mesh, BIT);
                h.setVisible(false);
                bitHandles.push(h);
            }
            poolEnd[k] = i;
        });
        bitN = i;
        return true;
    }
    function emit(pool, x, y, z, vx, vy, vz, life, size, spin, grav = 7) {
        if (!bitHandles) return;
        for(let i = poolStart[pool]; i < poolEnd[pool]; i++){
            if (balive[i]) continue;
            balive[i] = 1;
            bx[i] = x;
            by[i] = y;
            bz[i] = z;
            bvx[i] = vx;
            bvy[i] = vy;
            bvz[i] = vz;
            bage[i] = 0;
            bmax[i] = life;
            bsize[i] = size;
            bspin[i] = spin;
            bgrav[i] = grav;
            bitHandles[i].setVisible(true);
            return;
        }
    }
    function updateBits(dt) {
        if (!bitHandles) return;
        for(let i = 0; i < bitN; i++){
            if (!balive[i]) continue;
            const age = bage[i] = bage[i] + dt;
            const max = bmax[i];
            const h = bitHandles[i];
            if (age >= max) {
                balive[i] = 0;
                h.setVisible(false);
                continue;
            }
            const k = age / max;
            let pool = P_STAR_GOLD;
            for(let p = 0; p < POOLS.length; p++)if (i >= poolStart[p] && i < poolEnd[p]) {
                pool = p;
                break;
            }
            let sx, sy;
            if (pool === P_RING_GOLD || pool === P_RING_WHITE) {
                const r = bsize[i] * easeOut(k);
                sx = r;
                sy = 1;
                if (k > 0.78) sx *= 1 - (k - 0.78) / 0.22 * 0.5;
                if (k > 0.9) sy = 0.0001;
            } else if (pool === P_DISC) {
                sx = bsize[i] * (k < 0.15 ? pop(k / 0.15) : 1) * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
                sy = 1;
            } else {
                bvy[i] = bvy[i] - bgrav[i] * dt;
                const drag = Math.exp(-1.6 * dt);
                bvx[i] = bvx[i] * drag;
                bvz[i] = bvz[i] * drag;
                bx[i] = bx[i] + bvx[i] * dt;
                by[i] = by[i] + bvy[i] * dt;
                bz[i] = bz[i] + bvz[i] * dt;
                if (by[i] < py && bgrav[i] > 0) {
                    by[i] = py;
                    bvy[i] = 0;
                }
                sx = bsize[i] * (k < 0.15 ? pop(k / 0.15) : 1 - Math.pow((k - 0.15) / 0.85, 2));
                sy = sx;
            }
            trs(BIT, bx[i], by[i], bz[i], bspin[i] * age, sx, sy, sx);
            h.setMatrix(BIT);
        }
    }
    const burst = (pool, n, x, y, z, speedUp, spread, size, life)=>{
        for(let i = 0; i < n; i++){
            const a = rand() * Math.PI * 2;
            const s = spread * (0.35 + rand() * 0.65);
            emit(pool, x, y, z, Math.cos(a) * s, speedUp * (0.5 + rand() * 0.6), Math.sin(a) * s, life * (0.7 + rand() * 0.5), size * (0.7 + rand() * 0.6), (rand() - 0.5) * 8);
        }
    };
    function setGraph(g) {
        if (g === nav) return;
        nav = g;
        nodes = g.nodes.length;
        router = nodes ? createRouter(g) : null;
        nx = new Float32Array(nodes);
        ny = new Float32Array(nodes);
        nz = new Float32Array(nodes);
        walk = new Uint8Array(nodes);
        for(let i = 0; i < nodes; i++){
            const n = g.nodes[i];
            nx[i] = keyX(n.cell) + 0.5;
            nz[i] = keyZ(n.cell) + 0.5;
            ny[i] = (keyY(n.cell) + (n.surface === 'stairs' ? 0.5 : 0)) * CELL_H + (n.lift ?? 0);
            walk[i] = WALKABLE_FLOOR.has(n.surface) ? 2 : WALKABLE_OTHER.has(n.surface) ? 1 : 0;
        }
        interior = new Set();
        g.links.forEach((l, i)=>{
            if (l.via === 'interior') interior.add(i);
        });
    }
    function place(x, z) {
        const floor = nearestNode(x, z, nx, nz, nodes, (k)=>walk[k] === 2);
        const i = floor >= 0 ? floor : nearestNode(x, z, nx, nz, nodes, (k)=>walk[k] > 0);
        if (i < 0) return;
        px = nx[i];
        py = ny[i];
        pz = nz[i];
        heading = 0;
        cx = px - 0.5;
        cz = pz - 0.4;
        cy = py;
    }
    function stand() {
        path = null;
        speed = 0;
        if (mode === 'walk') mode = 'idle';
    }
    function walkToNode(to, study) {
        if (!router || !nav || to < 0) return false;
        const from = nearestNode(px, pz, nx, nz, nodes, (k)=>Math.abs(ny[k] - py) < 1.3);
        if (from < 0) return false;
        const route = router.find(from, to);
        if (!route) return false;
        let count = route.nodes.length;
        for(let k = 0; k < route.links.length; k++){
            if (interior.has(route.links[k])) {
                count = k + 1;
                break;
            }
        }
        const pts = [
            px,
            py,
            pz
        ];
        for(let k = 0; k < count; k++){
            const n = route.nodes[k];
            if (k === 0 && Math.hypot(nx[n] - px, nz[n] - pz) < 0.35) continue;
            pts.push(nx[n], ny[n], nz[n]);
        }
        if (pts.length < 6) {
            if (study) beginStudy(study);
            return true;
        }
        path = makePath(pts, true);
        pathS = 0;
        studyAt = study;
        studying = 0;
        mode = 'walk';
        windup = budget().motion ? 0.14 : 0;
        speed = 0;
        return true;
    }
    function beginStudy(at) {
        heading = Math.atan2(at.x - px, at.z - pz);
        studying = 0.001;
        mode = 'study';
    }
    function goTo(x, z, study) {
        if (!placed || ui.fly.active) return false;
        const to = nearestNode(x, z, nx, nz, nodes, (k)=>walk[k] > 0 && Math.abs(ny[k] - py) < 8);
        if (to < 0) return false;
        if (warp) return false;
        const ok = walkToNode(to, study ?? null);
        if (!ok && study) {
            warp = {
                t: 0,
                x: nx[to],
                y: ny[to],
                z: nz[to],
                study
            };
            mode = 'warp';
            stand();
            mode = 'warp';
            return true;
        }
        if (!ok) bump();
        return ok;
    }
    function bump() {
        if (jumpT < 0) fx.say(word('cannot'), '#bb5a4d', screenPoint());
    }
    function goToSchool(s) {
        const slot = slotOf(s);
        if (!slot) return false;
        const c = centerOf(slot);
        const nearFloor = nearestNode(c.x, c.z, nx, nz, nodes, (k)=>walk[k] === 2);
        const to = nearFloor >= 0 && Math.hypot(nx[nearFloor] - c.x, nz[nearFloor] - c.z) < 6 ? nearFloor : nearestNode(c.x, c.z, nx, nz, nodes, (k)=>walk[k] > 0);
        if (to < 0 || !placed || ui.fly.active) return false;
        following = true;
        onStateCb?.();
        camLast = null;
        const ok = goTo(nx[to], nz[to], {
            x: c.x,
            z: c.z
        });
        return ok;
    }
    const canvas = view.canvas;
    let down = null;
    const onDown = (e)=>{
        down = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            t: e.timeStamp
        };
    };
    const onUp = (e)=>{
        const d = down;
        down = null;
        if (!d || d.id !== e.pointerId || !placed || ui.fly.active) return;
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7 || e.timeStamp - d.t > 450 || e.button !== 0) return;
        const r = canvas.getBoundingClientRect();
        const sx = e.clientX - r.left, sy = e.clientY - r.top;
        const me = screenPoint();
        if (Math.hypot(sx - me[0], sy - me[1]) < 28) {
            startJump(0.55);
            tapHandler?.();
            return;
        }
        if (!ui.tray.state.idle) return;
        const ray = view.screenToRay(sx, sy);
        const i = pickNode(ray.origin[0], ray.origin[1], ray.origin[2], ray.dir[0], ray.dir[1], ray.dir[2], nx, ny, nz, nodes, 0.8);
        if (i < 0) {
            bump();
            return;
        }
        if (!walkToNode(i, null)) bump();
        else fx.tapRing(sx, sy);
    };
    canvas.addEventListener('pointerdown', onDown, {
        capture: true
    });
    canvas.addEventListener('pointerup', onUp, {
        capture: true
    });
    const headWorld = [
        0,
        0,
        0
    ];
    function screenPoint() {
        headWorld[0] = px;
        headWorld[1] = py + FIGURE_H * 0.55;
        headWorld[2] = pz;
        return view.worldToScreen(headWorld);
    }
    function startJump(height = 0.9) {
        if (jumpT >= 0 || !budget().motion) return;
        jumpT = 0;
        jumpH = height;
    }
    let jumpH = 0.9;
    function poseNow() {
        let key;
        let name = 'stand';
        let phase = time;
        if (mode === 'walk' && speed > 0.15) {
            name = speed > 3 ? 'run' : 'walk';
            phase = stride;
            key = 1000 + Math.floor(phase * 4 + 0.5) + (name === 'run' ? 100000 : 0);
        } else if (mode === 'study') {
            name = 'stand';
            key = 2000 + Math.floor(time * 1.2);
        } else {
            key = 3000 + Math.floor(time * 1.5);
        }
        if (key !== poseKey) {
            poseKey = key;
            basePose = poseOf(name, phase, 0.3);
        }
        cur.legL = basePose.legL;
        cur.legR = basePose.legR;
        cur.armL = basePose.armL;
        cur.armR = basePose.armR;
        cur.outL = basePose.outL;
        cur.outR = basePose.outR;
        cur.lean = basePose.lean;
        cur.lift = basePose.lift;
        cur.twist = basePose.twist;
        if (mode === 'study') {
            const b = easeOut(studying / 0.4);
            cur.armL = 1.25 * b + cur.armL * (1 - b);
            cur.armR = 1.25 * b + cur.armR * (1 - b);
            cur.outL = 0.02;
            cur.outR = 0.02;
            cur.lean = 0.1 * b;
        }
        if (mode === 'walk') cur.lean += speed * 0.018;
        if (jumpT >= 0) {
            const a = jf.air;
            cur.armL = cur.armL * (1 - a) + 2.9 * a;
            cur.armR = cur.armR * (1 - a) + 2.9 * a;
            cur.outL = 0.2 + 0.35 * a;
            cur.outR = 0.2 + 0.35 * a;
            cur.legL = 0.5 * a;
            cur.legR = -0.35 * a;
            cur.lean = -0.1 * a;
            cur.twist = 0;
        }
    }
    let yawCache = 0;
    let yawClock = 0;
    const camYawRad = ()=>yawCache;
    function updateFigure(dt) {
        const b = budget();
        time += dt;
        yawClock -= dt;
        if (yawClock <= 0) {
            yawClock = 0.2;
            yawCache = view.getCamera().yaw * Math.PI / 180;
        }
        const frozen = ui.fly.active;
        if (warp) {
            warp.t += dt;
            if (warp.t > 0.3 && (px !== warp.x || pz !== warp.z)) {
                px = warp.x;
                py = warp.y;
                pz = warp.z;
                burst(P_STAR_GOLD, 8, px, py + 0.2, pz, 1.5, 1.2, 0.12, 0.7);
            }
            if (warp.t > 0.6) {
                const study = warp.study;
                warp = null;
                mode = 'idle';
                if (study) beginStudy(study);
            }
        } else if (mode === 'walk' && path && !frozen) {
            if (windup > 0) windup -= dt;
            else {
                const remaining = path.length - pathS;
                const top = path.length > RUN_FROM ? RUN_SPEED : WALK_SPEED;
                speed = walkSpeed(speed, remaining, top, 5, dt);
                pathS += speed * dt;
                stride += speed * dt * 0.62;
                sampleAt(path, pathS, sample);
                px = sample.x;
                py = sample.y;
                pz = sample.z;
                const turn = turnBetween(heading, sample.heading);
                heading += turn * glideFactor(14, dt);
                if (pathS >= path.length - 0.02) {
                    pathS = path.length;
                    path = null;
                    speed = 0;
                    stopBounce = 0.0001;
                    if (studyAt) beginStudy(studyAt);
                    else mode = 'idle';
                    studyAt = null;
                    lastSave = 0;
                    saved = false;
                } else if (b.trail && speed > 3) {
                    dustClock -= dt;
                    if (dustClock <= 0) {
                        dustClock = 0.11;
                        emit(P_DOT, px - Math.sin(heading) * 0.15, py + 0.03, pz - Math.cos(heading) * 0.15, (rand() - 0.5) * 0.3, 0.35, (rand() - 0.5) * 0.3, 0.45, 0.07, 0, -0.4);
                    }
                }
            }
        } else if (mode === 'study') {
            studying += dt;
            bookPop = Math.min(1, bookPop + dt * 3.2);
        }
        if (mode !== 'study') bookPop = Math.max(0, bookPop - dt * 6);
        if ((jumpT >= 0 || mode === 'idle') && !path) heading += turnBetween(heading, camYawRad()) * glideFactor(jumpT >= 0 ? 6 : 1.4, dt);
        let tall = 1;
        if (b.motion) {
            tall += Math.sin(time * 2.3) * 0.012;
            if (mode === 'walk' && speed > 0.15) tall += Math.sin(stride * Math.PI * 4) * 0.018 * Math.min(1, speed / 2);
            if (windup > 0) tall -= 0.08 * Math.sin((1 - windup / 0.14) * Math.PI * 0.5);
            if (stopBounce > 0) {
                stopBounce += dt;
                tall += settle(stopBounce / 0.45) * -0.07;
                if (stopBounce > 0.45) stopBounce = 0;
            }
            if (spawnPop >= 0) {
                spawnPop += dt;
                tall *= pop(Math.min(1, spawnPop / 0.55));
                if (spawnPop > 0.55) spawnPop = -1;
            }
            if (warp) tall *= warp.t < 0.3 ? 1 - easeOut(warp.t / 0.3) : easeOut((warp.t - 0.3) / 0.3);
        }
        let lift = 0;
        if (jumpT >= 0) {
            jumpT += dt;
            jumpAt(jumpT, jf, jumpH);
            if (jumpT >= JUMP_SECONDS) jumpT = -1;
            else {
                tall *= jf.tall;
                lift = jf.lift * FIGURE_H;
            }
        }
        const wide = widthFor(Math.max(0.05, tall));
        const vis = !(warp && warp.t > 0.27 && warp.t < 0.33) && tall > 0.04;
        setShown(vis);
        poseNow();
        trs(ROOT, px, py + lift, pz, heading, HERO_SCALE * wide, HERO_SCALE * tall, HERO_SCALE * wide);
        rigMatrices(LOOK, cur, RIGM, 0, RIG);
        for(let i = 0; i < 5; i++){
            mulInto(WORLD[i], ROOT, RIGM, i * 16);
            handles[i].setMatrix(WORLD[i]);
        }
        const swing = clamp(speed * 0.09, 0, 0.5) + Math.sin(time * 1.6) * 0.03 + (jumpT >= 0 ? jf.air * 0.35 : 0);
        for (const w of worn.values()){
            if (w.pop < 1) w.pop = Math.min(1, w.pop + dt / 0.6);
            const k = w.pop < 1 ? pop(w.pop) : 1;
            for(let i = 0; i < w.handles.length; i++){
                const art = w.arts[i];
                const m = WORLD[art.wear < 0 ? 0 : art.wear];
                if (k === 1 && !w.swing) w.handles[i].setMatrix(m);
                else {
                    aboutPoint(AN, Math.max(0.001, k), w.swing ? swing : 0, art.anchor[0], art.anchor[1], art.anchor[2]);
                    mulInto(TMP, m, AN);
                    w.handles[i].setMatrix(TMP);
                }
            }
        }
        if (book) {
            if (bookPop > 0.01) {
                book.setVisible(vis);
                aboutPoint(AN, Math.max(0.001, pop(bookPop)), 0, 0, 0.2, 0.09);
                mulInto(TMP, WORLD[0], AN);
                book.setMatrix(TMP);
            } else book.setVisible(false);
        }
        if (auraH) {
            const pulse = 1 + Math.sin(time * 2.4) * 0.05;
            const grow = spawnPop >= 0 ? 0.4 : 1;
            trs(TMP, px, py + 0.012, pz, time * (0.5 + auraH.tier * 0.18), HERO_SCALE * pulse * grow, 1, HERO_SCALE * pulse * grow);
            auraH.h.setMatrix(TMP);
            if (b.aura && auraH.tier >= 2 && vis) {
                moteClock -= dt;
                if (moteClock <= 0) {
                    moteClock = 0.22 - auraH.tier * 0.025;
                    const a = rand() * Math.PI * 2;
                    const r = 0.3 + rand() * 0.25;
                    emit(P_DOT, px + Math.cos(a) * r, py + 0.05, pz + Math.sin(a) * r, 0, 0.5 + rand() * 0.4, 0, 1.1, 0.07, 0, -0.5);
                    if (auraH.tier >= 4 && rand() < 0.5) emit(P_STAR_GOLD, px + Math.cos(a) * r, py + 0.1, pz + Math.sin(a) * r, 0, 0.6, 0, 1.0, 0.11, 2, -0.6);
                }
            }
        }
        if (compH) {
            const bxw = px - Math.sin(heading) * 0.65 - Math.cos(heading) * 0.55;
            const bzw = pz - Math.cos(heading) * 0.65 + Math.sin(heading) * 0.55;
            const k = glideFactor(5.5, dt);
            const ox = cx, oz = cz;
            cx += (bxw - cx) * k;
            cz += (bzw - cz) * k;
            cy += (py - cy) * glideFactor(9, dt);
            const moving = Math.hypot(cx - ox, cz - oz) / Math.max(dt, 1e-3);
            if (moving > 0.15) cHead += turnBetween(cHead, Math.atan2(cx - ox, cz - oz)) * glideFactor(10, dt);
            else cHead += turnBetween(cHead, Math.atan2(px - cx, pz - cz)) * glideFactor(4, dt);
            cPop = Math.min(1, cPop + dt / 0.6);
            const hop = b.motion ? Math.abs(Math.sin(time * (moving > 0.15 ? 9 : 2.6))) * (moving > 0.15 ? 0.14 : 0.03) : 0;
            const sq = 1 + (b.motion ? Math.sin(time * (moving > 0.15 ? 9 : 2.6)) * 0.08 : 0);
            const s = HERO_SCALE * 0.85 * (cPop < 1 ? pop(cPop) : 1);
            trs(TMP, cx, cy + hop + 0.05 + (jumpT >= 0 ? jf.lift * FIGURE_H * 0.6 : 0), cz, cHead, s * widthFor(sq), s * sq, s * widthFor(sq));
            compH.h.setMatrix(TMP);
        }
        void frozen;
    }
    function setShown(on1) {
        if (on1 === shown) return;
        shown = on1;
        for (const h of handles ?? [])h.setVisible(on1);
        for (const w of worn.values())for (const h of w.handles)h.setVisible(on1);
        auraH?.h.setVisible(on1);
        compH?.h.setVisible(on1);
        if (!on1) book?.setVisible(false);
    }
    function updateCamera(dt) {
        if (followHold > 0) followHold -= dt;
        if (!following || ui.fly.active || !placed) return;
        const c = view.getCamera();
        if (camLast && Math.abs(c.target[0] - camLast.x) + Math.abs(c.target[2] - camLast.z) > 0.35) {
            following = false;
            camLast = null;
            onStateCb?.();
            return;
        }
        if (followHold > 0) {
            camLast = null;
            return;
        }
        if (!camLast) {
            camLast = {
                x: c.target[0],
                z: c.target[2]
            };
            camAt.x = c.target[0];
            camAt.y = c.target[1];
            camAt.z = c.target[2];
        }
        const goal = followGoal;
        goal.x = px;
        goal.y = py / CELL_H;
        goal.z = pz;
        if (followStep(camAt, goal, dt, budget().motion ? 3.2 : 40)) {
            view.setCamera({
                target: [
                    camAt.x,
                    camAt.y,
                    camAt.z
                ]
            });
            camLast.x = camAt.x;
            camLast.z = camAt.z;
        }
    }
    const followGoal = {
        x: 0,
        y: 0,
        z: 0
    };
    function nextSequence() {
        const s = queue.shift();
        if (!s) return;
        seq = s;
        stand();
        if (mode === 'study') mode = 'idle';
        s.budget = budget();
        if (s.budget.motion) {
            ui.glideTo([
                px,
                py / CELL_H + 0.3,
                pz
            ], 4.5);
            followHold = 2.5;
        }
        ensureBits();
        if (s.outcome.fresh && s.outcome.gear) fx.flyCard(s.outcome.gear, s.from, screenPoint(), s.tl.fly * 1000, s.budget.motion);
    }
    function runSequence(dt) {
        const s = seq;
        if (!s) return;
        s.t += dt;
        const tl = s.tl;
        const g = s.outcome.gear;
        const rar = g ? RARITY_INFO[g.rarity] : null;
        if (s.outcome.fresh && !(s.fired & 1) && s.t >= tl.jump) {
            s.fired |= 1;
            startJump(0.9);
        }
        if (g && rar && s.outcome.fresh && !(s.fired & 2) && s.t >= tl.flash) {
            s.fired |= 2;
            const learner = deps.learner();
            const equippedNow = learner.equipped[g.slot]?.skillId === g.skillId;
            applyGear(learner, true);
            fx.flash(rar.color, s.budget.motion);
            burst(P_STAR_GOLD, 14, px, py + FIGURE_H * 0.5, pz, 3.2, 2.4, 0.2, 1.1);
            burst(P_STAR_PINK, 6, px, py + FIGURE_H * 0.5, pz, 2.6, 2.0, 0.18, 1.0);
            burst(P_STAR_BLUE, 6, px, py + FIGURE_H * 0.5, pz, 2.6, 2.0, 0.18, 1.0);
            burst(P_INK, 8, px, py + 0.1, pz, 2.4, 1.6, 0.1, 0.8);
            emit(P_DISC, px, py + 0.01, pz, 0, 0, 0, 1.6, 0.9, 0, 0);
            emit(P_RING_GOLD, px, py + 0.02, pz, 0, 0, 0, 1.0, 2.6, 0, 0);
            const delay = s.budget.pace;
            fx.say(`+${rar.xp} ${word('xp')}`, '#d98f1c', screenPoint(), 0, 1);
            fx.say(`+${g.power} ${say(STAT_NAMES[g.stat])}`, rar.color, screenPoint(), 200 * delay, 2);
            fx.say(`${word('newGear')}: ${say(g.name)}${equippedNow ? '' : ' (' + word('stored') + ')'}`, rar.color, screenPoint(), 420 * delay, 0, true);
            chime([
                659,
                880,
                1175
            ]);
        }
        if (s.levelUp && !(s.fired & 4) && s.t >= tl.level) {
            s.fired |= 4;
            const o = s.outcome;
            fx.banner(`${word('levelUp')}`, `${word('level')} ${o.after.level}`, '#d98f1c');
            emit(P_RING_GOLD, px, py + 0.03, pz, 0, 0, 0, 1.3, 3.4, 0, 0);
            emit(P_RING_WHITE, px, py + 0.03, pz, 0, 0, 0, 1.5, 4.8, 0, 0);
            burst(P_STAR_GOLD, 14, px, py + 0.3, pz, 4.5, 3.4, 0.22, 1.3);
            burst(P_DOT, 10, px, py + 0.3, pz, 3.5, 3.0, 0.1, 1.1);
            startJump(0.7);
            chime([
                523,
                659,
                784,
                1047
            ]);
        }
        if (s.setDone && !(s.fired & 8) && s.t >= tl.set) {
            s.fired |= 8;
            const set = s.outcome.newSets[0];
            fx.banner(word('setDone'), `${say(set.name)}  +${set.amount} ${say(STAT_NAMES[set.stat])}`, '#8a4fc4');
            for(let i = 0; i < 26; i++){
                const a = rand() * Math.PI * 2;
                const r = rand() * 1.6;
                emit(i % 3 === 0 ? P_STAR_PINK : i % 3 === 1 ? P_STAR_GOLD : P_STAR_BLUE, px + Math.cos(a) * r, py + 2.2 + rand() * 1.2, pz + Math.sin(a) * r, 0, -0.5, 0, 1.8 + rand() * 0.8, 0.16, (rand() - 0.5) * 6, 1.6);
            }
            emit(P_RING_WHITE, px, py + 0.03, pz, 0, 0, 0, 1.6, 5.5, 0, 0);
            chime([
                523,
                659,
                784,
                1047,
                1319
            ]);
        }
        if (s.t >= tl.end) {
            seq = null;
            s.onEnd();
            if (queue.length) nextSequence();
        }
    }
    function chime(freqs) {
        try {
            const audio = sharedAudioContext();
            if (!audio) return;
            if (audio.state === 'suspended') void audio.resume?.().catch(()=>undefined);
            freqs.forEach((f, i)=>{
                const o = audio.createOscillator();
                const g = audio.createGain();
                const t0 = audio.currentTime + i * 0.09;
                o.type = 'triangle';
                o.frequency.value = f;
                g.gain.setValueAtTime(0.0001, t0);
                g.gain.exponentialRampToValueAtTime(0.1, t0 + 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
                o.connect(g);
                g.connect(audio.destination);
                o.start(t0);
                o.stop(t0 + 0.5);
            });
        } catch  {}
    }
    function findPlaces() {
        if (mode === 'warp') return;
        const fresh = discover(deps.found, deps.storage, px, pz);
        if (!fresh.length) return;
        const b = budget();
        burst(P_STAR_GOLD, 10, px, py + FIGURE_H * 0.5, pz, 2.6, 2, 0.16, 1);
        fresh.forEach((p, i)=>{
            fx.say(`${word('found')}: ${say({
                zh: p.zh,
                en: p.en
            })}`, '#3b78c4', screenPoint(), 300 * i, 0, true);
            fx.say(`+${PLACE_XP} ${word('xp')}`, '#d98f1c', screenPoint(), 300 * i + 150, 1);
        });
        if (b.motion && jumpT < 0) startJump(0.4);
        const now = deps.learner().level;
        levelNow = now.level;
        const was = levelOf(now.xp - fresh.length * PLACE_XP);
        if (placed && now.level > was.level) {
            queue.push({
                outcome: {
                    gear: null,
                    before: was,
                    after: now,
                    newSets: [],
                    fresh: false
                },
                from: null,
                onEnd: ()=>undefined,
                t: 0,
                tl: timelineOf(true, false, b.pace),
                budget: b,
                fired: 0,
                levelUp: true,
                setDone: false
            });
            if (!seq) nextSequence();
        }
        onDiscoverCb?.(fresh);
    }
    function firstPlace() {
        const save = readHero(deps.storage);
        let x = AVENUE_X + 0.5, z = MAIN_STREET_Z + 0.5;
        if (save) {
            x = save.x;
            z = save.z;
            following = save.follow;
        }
        place(x, z);
        const here = nearestNode(px, pz, nx, nz, nodes);
        if (save && here >= 0 && Math.hypot(nx[here] - save.x, nz[here] - save.z) > 2.5) place(AVENUE_X + 0.5, MAIN_STREET_Z + 0.5);
        placed = true;
        spawnPop = 0;
        yawCache = view.getCamera().yaw * Math.PI / 180;
        heading = yawCache;
        if (!handles) spawnFigure();
        applyGear(deps.learner(), false);
        ensureBits();
        emit(P_RING_GOLD, px, py + 0.02, pz, 0, 0, 0, 1.0, 2.2, 0, 0);
        burst(P_STAR_GOLD, 8, px, py + 0.4, pz, 2.4, 1.6, 0.14, 0.9);
    }
    const api = {
        setTown (_shape, dressing) {
            setGraph(dressing.nav);
            if (!nodes) return;
            if (!placed) firstPlace();
            else if (checkedNav !== nav) {
                const here = nearestNode(px, pz, nx, nz, nodes);
                if (here < 0 || Math.hypot(nx[here] - px, nz[here] - pz) > 2.5 || Math.abs(ny[here] - py) > 1.3) {
                    stand();
                    studying = 0;
                    studyAt = null;
                    place(AVENUE_X + 0.5, MAIN_STREET_Z + 0.5);
                    saved = false;
                    lastSave = 0;
                }
            }
            checkedNav = nav;
        },
        frame (dt) {
            if (!placed || !handles) return;
            const d = Math.min(0.1, Math.max(0, dt));
            if (!seq && queue.length) nextSequence();
            updateFigure(d);
            runSequence(d);
            updateBits(d);
            updateCamera(d);
            placeClock -= d;
            if (placeClock <= 0) {
                placeClock = 0.2;
                findPlaces();
            }
            tagClock -= d;
            if (tagClock <= 0) {
                tagClock = 0.05;
                const p = screenPoint();
                const r = canvas.getBoundingClientRect();
                const inside = p[0] > 0 && p[1] > 0 && p[0] < r.width && p[1] < r.height && !ui.fly.active;
                fx.tag(inside ? p : null, `🧒 ${heroName ? heroName + ' · ' : ''}${word('level')} ${levelNow}`);
            }
            if (mode !== 'walk' && !saved) {
                lastSave += d;
                if (lastSave > 0.6) {
                    saved = true;
                    writeHero(deps.storage, {
                        x: px,
                        z: pz,
                        follow: following
                    });
                }
            }
        },
        refresh () {
            if (!placed) return;
            applyGear(deps.learner(), false);
        },
        learned (outcome, from, onEnd) {
            const b = budget();
            const levelUp = outcome.after.level > outcome.before.level;
            const setDone = outcome.newSets.length > 0;
            if (!placed || !outcome.fresh) {
                onEnd();
                return;
            }
            queue.push({
                outcome,
                from,
                onEnd,
                t: 0,
                tl: timelineOf(levelUp, setDone, b.pace),
                budget: b,
                fired: 0,
                levelUp,
                setDone
            });
            if (!seq) nextSequence();
        },
        goTo,
        goToSchool,
        groundAt (x, z) {
            const i = nearestNode(x, z, nx, nz, nodes, (k)=>walk[k] > 0);
            return i < 0 ? 0 : ny[i] / CELL_H;
        },
        get onDiscover () {
            return onDiscoverCb;
        },
        set onDiscover (fn){
            onDiscoverCb = fn;
        },
        get follow () {
            return following;
        },
        set follow (on){
            following = on;
            camLast = null;
            saved = false;
            lastSave = 0;
            if (on && placed) followHold = 0;
        },
        get walkMode () {
            return ui.tray.state.idle;
        },
        set walkMode (on){
            ui.tray.setIdle(on);
        },
        get onTap () {
            return tapHandler;
        },
        set onTap (fn){
            tapHandler = fn;
        },
        get onState () {
            return onStateCb;
        },
        set onState (fn){
            onStateCb = fn;
        },
        get state () {
            return {
                mode,
                x: px,
                y: py,
                z: pz,
                speed,
                sequence: seq !== null
            };
        },
        screenPoint,
        setCharacter (c) {
            heroName = c.name;
            const { name: _name, ...look } = c;
            Object.assign(LOOK, look);
            if (!handles) return;
            for (const h of handles)h.release();
            book?.release();
            spawnFigure();
            if (!shown) for (const h of handles ?? [])h.setVisible(false);
            poseKey = -1;
        },
        placeAt (x, z) {
            if (!placed || ui.fly.active || nodes === 0) return false;
            stand();
            warp = null;
            studyAt = null;
            studying = 0;
            mode = 'idle';
            place(x, z);
            startJump(0.7);
            saved = false;
            lastSave = 0;
            camLast = null;
            return true;
        },
        dispose () {
            canvas.removeEventListener('pointerdown', onDown, {
                capture: true
            });
            canvas.removeEventListener('pointerup', onUp, {
                capture: true
            });
            for (const h of handles ?? [])h.release();
            for (const w of worn.values())for (const h of w.handles)h.release();
            for (const h of bitHandles ?? [])h.release();
            auraH?.h.release();
            compH?.h.release();
            book?.release();
            fx.dispose();
        }
    };
    return api;
}
