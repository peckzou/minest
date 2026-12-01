import { createCrowd } from '../people/crowd.js';
import { SCUFFLE } from '../../style/town-life.js';
import { createBoard } from './board.js';
import { breadChain } from './chains/bread.js';
import { buildChain } from './chains/build.js';
import { fishChain } from './chains/fish.js';
import { applesChain } from './chains/apples.js';
import { cargoChain } from './chains/cargo.js';
import { watchChain } from './chains/watch.js';
import { marketChain } from './chains/market-day.js';
import { weddingChain } from './chains/wedding.js';
import { tradeChain } from './chains/trade.js';
import { harvestChain } from './chains/harvest.js';
import { laundryChain } from './chains/laundry.js';
import { dogsChain } from './chains/dogs.js';
import { danceChain, pickChain, schoolChain, showChain, smithChain, vendChain } from './chains/places.js';
import { waterChain } from './chains/water.js';
import { mischiefChains } from '../mischief/response.js';
import { raidChain } from '../raid/chain.js';
import { fieldChain } from './chains/field.js';
import { beachChain } from './chains/beach.js';
import { snowDayChain } from './chains/snow-day.js';
import { supperChain } from './chains/supper.js';
import { picnicChain } from './chains/picnic.js';
import { carolChain } from './chains/carols.js';
import { iceCreamChain } from './chains/icecream.js';
import { welcomeChain } from './chains/welcome.js';
import { shipyardChain } from './chains/shipyard.js';
export function allChains() {
    return [
        raidChain(),
        ...mischiefChains(),
        weddingChain(),
        beachChain(),
        iceCreamChain(),
        snowDayChain(),
        supperChain(),
        picnicChain(),
        carolChain(),
        welcomeChain(),
        shipyardChain(),
        buildChain(),
        watchChain(),
        breadChain(),
        fishChain(),
        applesChain(),
        tradeChain(),
        cargoChain(),
        harvestChain(),
        laundryChain(),
        schoolChain(),
        smithChain(),
        showChain(),
        vendChain(),
        pickChain(),
        danceChain(),
        fieldChain(),
        marketChain(),
        waterChain(),
        dogsChain()
    ];
}
function respondTo(board, s) {
    const near = (p)=>p.visible && (p.mode === 'walk' || p.mode === 'linger') && Math.hypot(p.x - s.x, p.z - s.z) < SCUFFLE.responderReach && Math.abs(p.y - s.y) < 2;
    const watch = board.chains.find((c)=>c.id === 'watch');
    const who = board.crowd.people.find((p)=>watch && board.claimedBy(p) === watch && p.load === 'lantern' && near(p)) ?? board.crowd.people.find((p)=>p.work?.job === 'guard' && near(p) && !p.scuffle);
    if (!who || who === s.a || who === s.b) return null;
    if (who.scuffle === s) {
        who.scuffle = null;
        who.startled = 0;
    }
    const c = board.centre(s.cell);
    const dx = who.x - s.x, dz = who.z - s.z, d = Math.hypot(dx, dz) || 1;
    const step = board.stepAt(s.cell, {
        spot: {
            x: Math.max(c.x - 0.45, Math.min(c.x + 0.45, s.x + dx / d * 0.42)),
            z: Math.max(c.z - 0.45, Math.min(c.z + 0.45, s.z + dz / d * 0.42))
        },
        face: Math.atan2(-dx, -dz),
        pose: 'wave',
        linger: 2.5,
        load: who.load,
        brisk: true,
        tag: 'scuffle:break-up',
        done: ()=>board.crowd.scuffles.breakUp()
    });
    board.assign(who, {
        chain: board.claimedBy(who) ?? board.chains[0],
        at: 0,
        steps: [
            step
        ]
    });
    return who;
}
export function createLivingTown(opts = {}) {
    let board = null;
    const crowd = createCrowd({
        ...opts,
        respond: (s)=>board ? respondTo(board, s) : null,
        errands: {
            next: (p, t)=>board?.host.next(p, t) ?? null,
            arrived: (p, s)=>board?.host.arrived(p, s),
            failed: (p, s)=>board?.host.failed(p, s)
        }
    });
    const b = createBoard({
        crowd,
        seed: opts.seed ?? 0,
        chains: opts.chains ?? allChains(),
        stage: opts.stage ?? null,
        ...opts.restingMesh ? {
            restingMesh: opts.restingMesh
        } : {}
    });
    board = b;
    return {
        crowd,
        board: b,
        sync (shape, dressing, time) {
            crowd.sync(shape, dressing, time);
            b.sync(shape, dressing);
        },
        step (dt, time) {
            crowd.step(dt, time);
            b.step(dt, time);
        },
        landed (cell) {
            for (const c of b.chains)if (c.id === 'build') c.landed(cell, b);
        },
        dispose () {
            b.dispose();
        }
    };
}
