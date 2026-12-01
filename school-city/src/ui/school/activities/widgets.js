import { clamp, inkRect, inkText, INK, PALETTE } from './ink.js';
export const inBox = (b, x, y)=>x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
export function inkButton(c, b, label, o = {}) {
    const lift = o.hot && !o.off ? 2 : 0;
    c.save();
    c.globalAlpha = o.off ? 0.45 : 1;
    c.fillStyle = 'rgba(58,47,42,0.18)';
    c.beginPath();
    c.roundRect(b.x + 1, b.y + 3, b.w, b.h, 8);
    c.fill();
    inkRect(c, b.x, b.y - lift, b.w, b.h, {
        fill: o.fill ?? PALETTE.yellow,
        width: 2.2,
        seed: Math.round(b.x + b.y)
    });
    inkText(c, label, b.x + b.w / 2, b.y - lift + b.h / 2 + 1, {
        size: 14
    });
    c.restore();
}
export class Spring {
    v;
    vel = 0;
    constructor(start){
        this.v = start;
    }
    step(target, dt, k = 120, d = 12) {
        const n = Math.max(1, Math.ceil(dt / 0.008));
        const h = dt / n;
        for(let i = 0; i < n; i++){
            this.vel += ((target - this.v) * k - this.vel * d) * h;
            this.v += this.vel * h;
        }
        return this.v;
    }
    kick(v) {
        this.vel += v;
    }
}
export function dashedRing(c, x, y, r, t, color = INK) {
    c.save();
    c.setLineDash([
        5,
        5
    ]);
    c.lineDashOffset = -t * 12;
    c.strokeStyle = color;
    c.globalAlpha = 0.55;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.stroke();
    c.restore();
}
export const pulse = (t, speed = 3)=>0.5 + 0.5 * Math.sin(t * speed);
export { clamp };
