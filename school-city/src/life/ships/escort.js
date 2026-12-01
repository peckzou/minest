import { rand } from '../../core/rand.js';
import { attitude, steer, Wings } from '../birds/flight.js';
import { fly } from '../motion/pose.js';
import { onTwos } from '../motion/twos.js';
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
const GULLS = 3;
export class Escort {
    stage;
    gulls = [];
    x = 0;
    y = 0;
    z = 0;
    constructor(stage, seed, id){
        this.stage = stage;
        for(let i = 0; i < GULLS; i++){
            const r = (k)=>rand(seed, 'escort', id, i, k);
            const body = stage.spawn({
                actor: 'gull'
            }, HIDDEN);
            body.setParams(1, 0, 0, -1);
            body.setVisible(false);
            const wings = new Wings(stage, 'gull');
            wings.cutAtEdge();
            this.gulls.push({
                body,
                wings,
                at: attitude(),
                angle: r('a') * Math.PI * 2,
                rate: (0.45 + r('r') * 0.35) * (r('d') < 0.3 ? -1 : 1),
                lift: -0.2 + r('h') * 1.2,
                reach: 0.8 + r('o') * 1.6,
                near: 0,
                shown: false,
                phase: r('p'),
                m: new Array(16).fill(0)
            });
        }
    }
    update(dt, signals, wanted, at, radius) {
        this.x = at[0];
        this.y = at[1];
        this.z = at[2];
        for (const g of this.gulls){
            void wanted;
            g.near = 1;
            if (!g.shown) {
                g.shown = true;
                g.body.setVisible(true);
                g.wings.show(true);
            }
            g.angle += g.rate * dt;
            const far = (1 - g.near) * 18;
            const r = radius * g.reach * 0.6 + far;
            const x = this.x + Math.cos(g.angle) * r, z = this.z + Math.sin(g.angle) * r;
            const y = this.y + g.lift + (1 - g.near) * 6 + 0.25 * Math.sin(signals.time.seconds * 0.7 + g.phase * 6);
            steer(g.at, x, y, z, dt);
            fly(g.at.x, g.at.y, g.at.z, g.at.yaw, g.at.pitch, g.at.roll, 1, g.m);
            g.body.setMatrix(g.m);
            const t = onTwos(signals.time.seconds, g.phase);
            const k = Math.floor(t * 12) % 24;
            const flap = k < 6 ? [
                0.6,
                0.1,
                -0.4,
                0.1,
                0.6,
                0.1
            ][k] : 0.16;
            g.wings.pose(g.m, flap);
        }
    }
    release() {
        for (const g of this.gulls){
            g.body.release();
            g.wings.release();
        }
        this.gulls = [];
    }
}
