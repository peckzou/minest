import { T } from '../../../school/i18n-en.js';
import { PALETTE } from '../../../style/palette.js';
export { PALETTE };
export const INK = PALETTE.ink;
export const PAPER = PALETTE.paper;
export const WHITE = PALETTE.white;
export const GOOD = PALETTE.leafDark;
export const BAD = PALETTE.red;
export const HILITE = PALETTE.yellow;
export const FONT = 'ui-rounded, "Hiragino Maru Gothic ProN", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
export const clamp = (v, lo, hi)=>Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t)=>a + (b - a) * t;
export const easeOutCubic = (t)=>1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeOutBack = (t)=>{
    const x = clamp(t, 0, 1) - 1;
    return 1 + 2.70158 * x * x * x + 1.70158 * x * x;
};
export const easeInOut = (t)=>{
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};
export function rng(seed) {
    let a = seed >>> 0;
    return ()=>{
        a = a + 0x6d2b79f5 >>> 0;
        let t = a;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
export function createStage(host, height, label) {
    const canvas = document.createElement('canvas');
    canvas.className = 'lc-act-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', T(label));
    canvas.style.height = `${height}px`;
    host.append(canvas);
    const c = canvas.getContext('2d');
    let w = 0;
    const size = ()=>{
        w = Math.max(240, Math.round(host.clientWidth || canvas.clientWidth || 480));
        const dpr = Math.min(3, window.devicePixelRatio || 1);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(height * dpr);
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(()=>{
        if (host.clientWidth && Math.abs(host.clientWidth - w) > 1) size();
    }) : null;
    ro?.observe(host);
    return {
        canvas,
        c,
        get w () {
            return w;
        },
        h: height,
        destroy () {
            ro?.disconnect();
            canvas.remove();
        }
    };
}
export function startLoop(guard, draw) {
    let id = 0;
    let stopped = false;
    let last = 0;
    let t = 0;
    const step = (now)=>{
        if (stopped) return;
        if (!guard.isConnected) {
            stopped = true;
            return;
        }
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
        last = now;
        t += dt;
        draw(dt, t);
        id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return ()=>{
        stopped = true;
        cancelAnimationFrame(id);
    };
}
export function onPointer(canvas, h) {
    let active = null;
    const at = (e)=>{
        const r = canvas.getBoundingClientRect();
        const sx = r.width ? canvas.clientWidth / r.width : 1;
        return [
            (e.clientX - r.left) * sx,
            (e.clientY - r.top) * sx
        ];
    };
    const down = (e)=>{
        if (active !== null || e.pointerType === 'mouse' && e.button !== 0) return;
        const [x, y] = at(e);
        if (!h.down(x, y)) return;
        active = e.pointerId;
        try {
            canvas.setPointerCapture(e.pointerId);
        } catch  {}
        e.preventDefault();
    };
    const move = (e)=>{
        const [x, y] = at(e);
        if (active === null) h.move(x, y, false);
        else if (e.pointerId === active) h.move(x, y, true);
    };
    const end = (e)=>{
        if (e.pointerId !== active) return;
        active = null;
        const [x, y] = at(e);
        h.up(x, y);
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    return ()=>{
        canvas.removeEventListener('pointerdown', down);
        canvas.removeEventListener('pointermove', move);
        canvas.removeEventListener('pointerup', end);
        canvas.removeEventListener('pointercancel', end);
    };
}
export function inkLine(c, x1, y1, x2, y2, s = {}) {
    const r = rng(s.seed ?? Math.round(x1 * 7 + y1 * 13 + x2 * 3 + y2 * 5));
    const wob = s.wobble ?? 1.6;
    const mx = (x1 + x2) / 2 + (r() - 0.5) * 2 * wob;
    const my = (y1 + y2) / 2 + (r() - 0.5) * 2 * wob;
    c.beginPath();
    c.moveTo(x1 + (r() - 0.5) * wob, y1 + (r() - 0.5) * wob);
    c.quadraticCurveTo(mx, my, x2 + (r() - 0.5) * wob, y2 + (r() - 0.5) * wob);
    c.strokeStyle = s.color ?? INK;
    c.lineWidth = s.width ?? 2;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke();
}
export function inkRect(c, x, y, w, h, s = {}) {
    const seed = s.seed ?? Math.round(x * 3 + y * 7 + w + h);
    if (s.fill) {
        c.fillStyle = s.fill;
        c.beginPath();
        c.roundRect(x, y, w, h, 6);
        c.fill();
    }
    inkLine(c, x, y, x + w, y, {
        ...s,
        fill: undefined,
        seed
    });
    inkLine(c, x + w, y, x + w, y + h, {
        ...s,
        fill: undefined,
        seed: seed + 1
    });
    inkLine(c, x + w, y + h, x, y + h, {
        ...s,
        fill: undefined,
        seed: seed + 2
    });
    inkLine(c, x, y + h, x, y, {
        ...s,
        fill: undefined,
        seed: seed + 3
    });
}
export function inkCircle(c, cx, cy, radius, s = {}) {
    const r = rng(s.seed ?? Math.round(cx * 5 + cy * 11 + radius));
    const wob = s.wobble ?? 1.2;
    const n = 28;
    const phase = r() * Math.PI * 2;
    c.beginPath();
    for(let i = 0; i <= n; i++){
        const a = phase + i / n * Math.PI * 2;
        const rad = radius + (i === n ? 0 : (r() - 0.5) * 2 * wob);
        const x = cx + Math.cos(a) * (i === n ? radius : rad);
        const y = cy + Math.sin(a) * (i === n ? radius : rad);
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
    }
    c.closePath();
    if (s.fill) {
        c.fillStyle = s.fill;
        c.fill();
    }
    c.strokeStyle = s.color ?? INK;
    c.lineWidth = s.width ?? 2;
    c.lineJoin = 'round';
    c.stroke();
}
export function inkText(c, text, x, y, o = {}) {
    c.font = `${o.weight ?? 700} ${o.size ?? 14}px ${FONT}`;
    c.textAlign = o.align ?? 'center';
    c.textBaseline = 'middle';
    c.fillStyle = o.color ?? INK;
    c.fillText(o.raw ? text : T(text), x, y);
}
export function paintPaper(c, w, h) {
    c.fillStyle = PAPER;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(58,47,42,0.07)';
    c.lineWidth = 1;
    for(let y = 24; y < h; y += 24){
        c.beginPath();
        c.moveTo(0, y + 0.5);
        c.lineTo(w, y + 0.5);
        c.stroke();
    }
}
const SPARK_COLORS = [
    PALETTE.yellow,
    PALETTE.pink,
    PALETTE.leaf,
    PALETTE.glass,
    PALETTE.magic,
    PALETTE.red
];
export class Celebration {
    sparks = [];
    age = -1;
    fired = false;
    seed = rng(7);
    onDone;
    reduceMotion;
    constructor(onDone, reduceMotion){
        this.onDone = onDone;
        this.reduceMotion = reduceMotion;
    }
    get active() {
        return this.age >= 0;
    }
    start(x, y) {
        if (this.active) return;
        this.age = 0;
        if (this.reduceMotion) return;
        for(let i = 0; i < 46; i++){
            const a = this.seed() * Math.PI * 2;
            const v = 60 + this.seed() * 220;
            this.sparks.push({
                x,
                y,
                vx: Math.cos(a) * v,
                vy: Math.sin(a) * v - 60,
                life: 0,
                max: 0.6 + this.seed() * 0.7,
                hue: Math.floor(this.seed() * SPARK_COLORS.length)
            });
        }
    }
    update(dt) {
        if (!this.active) return;
        this.age += dt;
        for (const s of this.sparks){
            s.life += dt;
            s.vy += 380 * dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
        }
        this.sparks = this.sparks.filter((s)=>s.life < s.max);
        if (!this.fired && this.age >= (this.reduceMotion ? 0.35 : 1.0)) {
            this.fired = true;
            this.onDone();
        }
    }
    draw(c) {
        for (const s of this.sparks){
            const k = 1 - s.life / s.max;
            c.globalAlpha = clamp(k * 1.4, 0, 1);
            c.fillStyle = SPARK_COLORS[s.hue];
            const r = 2 + 3 * k;
            c.beginPath();
            c.moveTo(s.x, s.y - r * 1.6);
            c.lineTo(s.x + r * 0.5, s.y - r * 0.5);
            c.lineTo(s.x + r * 1.6, s.y);
            c.lineTo(s.x + r * 0.5, s.y + r * 0.5);
            c.lineTo(s.x, s.y + r * 1.6);
            c.lineTo(s.x - r * 0.5, s.y + r * 0.5);
            c.lineTo(s.x - r * 1.6, s.y);
            c.lineTo(s.x - r * 0.5, s.y - r * 0.5);
            c.closePath();
            c.fill();
        }
        c.globalAlpha = 1;
    }
}
