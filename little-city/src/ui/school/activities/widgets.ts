// Small shared pieces for activity kinds (minest): hit boxes, an ink button and a spring. No DOM at import.

import { clamp, inkRect, inkText, INK, PALETTE } from './ink';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const inBox = (b: Box, x: number, y: number): boolean => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

/** A hand-drawn button. `hot` raises it (hover or press), `off` greys it out. */
export function inkButton(c: CanvasRenderingContext2D, b: Box, label: string, o: { hot?: boolean; off?: boolean; fill?: string } = {}): void {
  const lift = o.hot && !o.off ? 2 : 0;
  c.save();
  c.globalAlpha = o.off ? 0.45 : 1;
  c.fillStyle = 'rgba(58,47,42,0.18)';
  c.beginPath();
  c.roundRect(b.x + 1, b.y + 3, b.w, b.h, 8);
  c.fill();
  inkRect(c, b.x, b.y - lift, b.w, b.h, { fill: o.fill ?? PALETTE.yellow, width: 2.2, seed: Math.round(b.x + b.y) });
  inkText(c, label, b.x + b.w / 2, b.y - lift + b.h / 2 + 1, { size: 14 });
  c.restore();
}

/** A critically damped spring toward a target: call step() every frame, read `v`. */
export class Spring {
  v: number;
  private vel = 0;
  constructor(start: number) {
    this.v = start;
  }
  /** `k` is the stiffness, `d` the damping (lower d wobbles more). */
  step(target: number, dt: number, k = 120, d = 12): number {
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vel += ((target - this.v) * k - this.vel * d) * h;
      this.v += this.vel * h;
    }
    return this.v;
  }
  kick(v: number): void {
    this.vel += v;
  }
}

/** A thin dashed ring, used to show where a drag can land. */
export function dashedRing(c: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, color = INK): void {
  c.save();
  c.setLineDash([5, 5]);
  c.lineDashOffset = -t * 12;
  c.strokeStyle = color;
  c.globalAlpha = 0.55;
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

export const pulse = (t: number, speed = 3): number => 0.5 + 0.5 * Math.sin(t * speed);

export { clamp };
