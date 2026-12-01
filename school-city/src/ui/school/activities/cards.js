import { drawChip } from './controls.js';
import { clamp, rng } from './ink.js';
export function placeSession(n, fits) {
    const state = {
        slotOf: new Array(n).fill(-1),
        cardIn: new Array(n).fill(-1),
        misses: 0
    };
    return {
        state,
        get done () {
            return state.slotOf.every((s)=>s >= 0);
        },
        act (a) {
            if (a.type !== 'place' || !Number.isInteger(a.card) || !Number.isInteger(a.slot)) return 'ignored';
            if (a.card < 0 || a.card >= n || a.slot < 0 || a.slot >= n) return 'ignored';
            if (state.slotOf[a.card] >= 0 || state.cardIn[a.slot] >= 0) return 'ignored';
            if (!fits(a.card, a.slot)) {
                state.misses++;
                return 'miss';
            }
            state.slotOf[a.card] = a.slot;
            state.cardIn[a.slot] = a.card;
            return 'ok';
        }
    };
}
export const placeInOrder = (n)=>Array.from({
        length: n
    }, (_, i)=>({
            type: 'place',
            card: i,
            slot: i
        }));
export function shuffled(n, seed) {
    const r = rng(seed * 31 + n);
    const a = Array.from({
        length: n
    }, (_, i)=>i);
    for(let tries = 0; tries < 20; tries++){
        for(let i = n - 1; i > 0; i--){
            const j = Math.floor(r() * (i + 1));
            [a[i], a[j]] = [
                a[j],
                a[i]
            ];
        }
        if (a.some((v, i)=>v !== i)) break;
    }
    return a;
}
export class CardLayer {
    o;
    p = [];
    held = -1;
    grab = {
        x: 0,
        y: 0
    };
    ptr = {
        x: 0,
        y: 0
    };
    shakeCard = -1;
    shakeT = 0;
    constructor(o, w){
        this.o = o;
        for(let i = 0; i < o.count; i++)this.p.push({
            ...o.home(i, w)
        });
    }
    get holding() {
        return this.held;
    }
    down(x, y) {
        for(let i = this.o.count - 1; i >= 0; i--){
            if (this.o.placedAt(i) >= 0) continue;
            const q = this.p[i];
            if (Math.abs(x - q.x) <= this.o.cardW / 2 + 4 && Math.abs(y - q.y) <= this.o.cardH / 2 + 4) {
                this.held = i;
                this.grab = {
                    x: x - q.x,
                    y: y - q.y
                };
                this.ptr = {
                    x,
                    y
                };
                return true;
            }
        }
        return false;
    }
    move(x, y) {
        this.ptr = {
            x,
            y
        };
    }
    up(w) {
        const card = this.held;
        this.held = -1;
        if (card < 0) return null;
        const q = this.p[card];
        let best = -1;
        let bd = this.o.slotHit;
        for(let j = 0; j < this.o.slotCount; j++){
            const s = this.o.slot(j, w);
            const d = Math.hypot(q.x - s.x, q.y - s.y);
            if (d <= bd) {
                bd = d;
                best = j;
            }
        }
        if (best < 0) return null;
        const result = this.o.drop(card, best);
        if (result === 'miss') {
            this.shakeCard = card;
            this.shakeT = 1;
        }
        return {
            card,
            slot: best,
            result
        };
    }
    update(dt, w) {
        this.shakeT = Math.max(0, this.shakeT - dt * 2.5);
        for(let i = 0; i < this.o.count; i++){
            const q = this.p[i];
            const at = this.o.placedAt(i);
            const t = this.held === i ? {
                x: this.ptr.x - this.grab.x,
                y: this.ptr.y - this.grab.y
            } : at >= 0 ? this.o.slot(at, w) : this.o.home(i, w);
            const k = clamp(dt * (this.held === i ? 30 : 14), 0, 1);
            q.x += (t.x - q.x) * k;
            q.y += (t.y - q.y) * k;
        }
    }
    draw(c, style = ()=>({})) {
        const order = Array.from({
            length: this.o.count
        }, (_, i)=>i).sort((a, b)=>Number(a === this.held) - Number(b === this.held));
        for (const i of order){
            const q = this.p[i];
            const sh = this.shakeCard === i ? Math.sin(this.shakeT * 28) * this.shakeT * 7 : 0;
            drawChip(c, q.x + sh, q.y, this.o.cardW, this.o.label(i), {
                h: this.o.cardH,
                lift: this.held === i,
                ...style(i)
            });
        }
    }
}
