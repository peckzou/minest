import { isNum } from '../../../../school/activity.js';
import { clamp, GOOD, BAD, inkRect, inkText, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
import { Spring } from '../widgets.js';
import { L } from '../../../../school/i18n-en.js';
const sortedOf = (p)=>[
        ...p.values
    ].sort((a, b)=>p.order === 'asc' ? a - b : b - a);
const isSorted = (p, arr)=>{
    const s = sortedOf(p);
    return arr.every((v, i)=>v === s[i]);
};
export function minSwaps(p) {
    const s = sortedOf(p);
    if (p.rule === 'adjacent') {
        let inv = 0;
        for(let i = 0; i < s.length; i++)for(let j = i + 1; j < s.length; j++)if (s.indexOf(p.values[i]) > s.indexOf(p.values[j])) inv++;
        return inv;
    }
    const seen = new Set();
    let cycles = 0;
    for(let i = 0; i < s.length; i++){
        if (seen.has(i)) continue;
        cycles++;
        let j = i;
        while(!seen.has(j)){
            seen.add(j);
            j = s.indexOf(p.values[j]);
        }
    }
    return s.length - cycles;
}
function validate(p) {
    if (!Array.isArray(p.values) || p.values.length < 3 || p.values.length > 9 || !p.values.every((v)=>isNum(v, 1, 99) && Number.isInteger(v))) return 'values must be 3 to 9 whole numbers';
    if (new Set(p.values).size !== p.values.length) return 'values must be distinct';
    if (p.rule !== 'adjacent' && p.rule !== 'any') return 'rule must be adjacent or any';
    if (p.order !== 'asc' && p.order !== 'desc') return 'order must be asc or desc';
    if (isSorted(p, p.values)) return 'the bars start sorted';
    if (!isNum(p.limit, 1, 60) || !Number.isInteger(p.limit)) return 'limit must be a whole number';
    return p.limit >= minSwaps(p) ? null : 'limit is below the fewest swaps';
}
function create(p) {
    const state = {
        arr: [
            ...p.values
        ],
        swaps: 0,
        resets: 0
    };
    return {
        state,
        get done () {
            return isSorted(p, state.arr);
        },
        act (a) {
            const n = state.arr.length;
            if (!Number.isInteger(a.i) || !Number.isInteger(a.j) || a.i === a.j || a.i < 0 || a.j < 0 || a.i >= n || a.j >= n) return 'ignored';
            if (p.rule === 'adjacent' && Math.abs(a.i - a.j) !== 1) return 'ignored';
            if (isSorted(p, state.arr)) return 'ignored';
            [state.arr[a.i], state.arr[a.j]] = [
                state.arr[a.j],
                state.arr[a.i]
            ];
            state.swaps++;
            if (isSorted(p, state.arr)) return 'ok';
            if (state.swaps >= p.limit) {
                state.arr = [
                    ...p.values
                ];
                state.swaps = 0;
                state.resets++;
                return 'miss';
            }
            return 'ok';
        }
    };
}
function solve(p) {
    const arr = [
        ...p.values
    ];
    const s = sortedOf(p);
    const out = [];
    if (p.rule === 'any') {
        for(let i = 0; i < arr.length; i++){
            const j = arr.indexOf(s[i]);
            if (j !== i) {
                [arr[i], arr[j]] = [
                    arr[j],
                    arr[i]
                ];
                out.push({
                    type: 'swap',
                    i,
                    j
                });
            }
        }
    } else {
        for(let pass = 0; pass < arr.length; pass++){
            for(let i = 0; i + 1 < arr.length; i++){
                if (s.indexOf(arr[i]) > s.indexOf(arr[i + 1])) {
                    [arr[i], arr[i + 1]] = [
                        arr[i + 1],
                        arr[i]
                    ];
                    out.push({
                        type: 'swap',
                        i,
                        j: i + 1
                    });
                }
            }
        }
    }
    return out;
}
const H = 262;
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '排序', ctx, (api)=>{
        const session = create(p);
        const n = p.values.length;
        const xs = new Map();
        const lift = new Map();
        const wiggle = new Map();
        for (const v of p.values){
            xs.set(v, new Spring(p.values.indexOf(v)));
            lift.set(v, new Spring(0));
            wiggle.set(v, new Spring(0));
        }
        let sel = -1;
        let drag = null;
        let lastResets = 0;
        let flash = 0;
        const colW = (w)=>Math.min(64, (w - 30) / n);
        const colX = (w, i)=>w / 2 + (i - (n - 1) / 2) * colW(w);
        const slotAt = (w, x)=>clamp(Math.round((x - w / 2) / colW(w) + (n - 1) / 2), 0, n - 1);
        const trySwap = (i, j)=>{
            const before = session.state.arr;
            const vi = before[i];
            const vj = before[j];
            const r = session.act({
                type: 'swap',
                i,
                j
            });
            if (r === 'ignored') {
                wiggle.get(vj)?.kick(300);
                return;
            }
            wiggle.get(vi)?.kick(-200);
            if (r === 'miss') {
                api.miss();
                flash = 1;
            }
            if (session.done) api.win(api.stage.w / 2, 120);
        };
        return {
            draw (c, w, _h, dt, t) {
                const st = session.state;
                const cw = colW(w);
                const bw = cw * 0.72;
                const maxV = Math.max(...p.values);
                const unit = 140 / maxV;
                const base = 188;
                if (st.resets !== lastResets) lastResets = st.resets;
                flash = Math.max(0, flash - dt * 1.5);
                inkText(c, p.order === 'asc' ? '从矮到高' : '从高到矮', w / 2, 16, {
                    size: 14
                });
                c.fillStyle = 'rgba(58,47,42,0.12)';
                c.fillRect(14, base, w - 28, 3);
                for (const v of p.values){
                    const idx = st.arr.indexOf(v);
                    const isDrag = drag?.moved && st.arr[drag.i] === v;
                    const sxv = xs.get(v).step(idx, dt, 180, 16);
                    const ly = lift.get(v).step(st.arr[sel] === v && sel >= 0 ? 1 : 0, dt, 220, 16);
                    const wg = wiggle.get(v).step(0, dt, 200, 9);
                    const x = isDrag ? drag.x : w / 2 + (sxv - (n - 1) / 2) * cw;
                    const h = v * unit + 16;
                    const y = base - h - ly * 12 - (isDrag ? 8 : 0);
                    const hue = [
                        PALETTE.glass,
                        PALETTE.leaf,
                        PALETTE.pink,
                        PALETTE.yellow,
                        PALETTE.magic
                    ][v * 7 % 5];
                    c.save();
                    c.translate(x, y + h);
                    c.rotate(wg * 0.0006 + (isDrag ? 0.05 : 0));
                    const done = session.done;
                    inkRect(c, -bw / 2, -h, bw, h, {
                        fill: done ? PALETTE.leaf : flash > 0.1 ? PALETTE.red : hue,
                        width: 2.2,
                        seed: v
                    });
                    inkText(c, String(v), 0, -h + 14, {
                        size: 14
                    });
                    c.restore();
                }
                const left = p.limit - st.swaps;
                const pipW = Math.min(18, (w - 120) / p.limit);
                const px0 = w / 2 - pipW * p.limit / 2;
                for(let k = 0; k < p.limit; k++){
                    const used = k < st.swaps;
                    c.fillStyle = used ? 'rgba(58,47,42,0.15)' : PALETTE.yellow;
                    c.strokeStyle = INK;
                    c.lineWidth = 1.6;
                    c.beginPath();
                    c.arc(px0 + k * pipW + pipW / 2, 232, Math.max(3, pipW * 0.3) + (!used && k === st.swaps ? Math.sin(t * 6) * 0.7 : 0), 0, Math.PI * 2);
                    c.fill();
                    if (!used) c.stroke();
                }
                inkText(c, session.done ? '排好了' : L(`还能换 ${left} 次`, `${left} ${left === 1 ? 'swap' : 'swaps'} left`), w / 2, 250, {
                    size: 12,
                    color: session.done ? GOOD : left <= 1 ? BAD : INK
                });
                void unit;
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    if (y < 36 || y > 215) return false;
                    const i = slotAt(w, x);
                    drag = {
                        i,
                        x,
                        y,
                        sx: x,
                        moved: false
                    };
                    return true;
                },
                move (x, y, dragging) {
                    if (drag && dragging) {
                        drag.x = x;
                        drag.y = y;
                        if (Math.abs(x - drag.sx) > 10) drag.moved = true;
                    }
                },
                up (x) {
                    const d = drag;
                    drag = null;
                    if (!d) return;
                    const w = api.stage.w;
                    if (d.moved) {
                        const j = slotAt(w, x);
                        sel = -1;
                        if (j !== d.i) trySwap(d.i, j);
                    } else if (sel < 0) sel = d.i;
                    else if (sel === d.i) sel = -1;
                    else {
                        const s = sel;
                        sel = -1;
                        trySwap(s, d.i);
                    }
                }
            }
        };
    });
}
export const sortAlgo = {
    id: 'sort-algo',
    validate,
    create,
    solve,
    mount
};
