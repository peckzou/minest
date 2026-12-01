import { MOTION } from '../../style/animation.js';
export function onTwos(seconds, phase = 0) {
    const fps = MOTION.poseFps;
    return (Math.floor(seconds * fps + phase) - phase) / fps;
}
export class Twos {
    acc;
    constructor(phase = 0){
        this.acc = phase % 1 / MOTION.poseFps;
    }
    tick(dt) {
        this.acc += dt;
        if (this.acc < 1 / MOTION.poseFps - 1e-4) return 0;
        const step = this.acc;
        this.acc = 0;
        return step;
    }
}
