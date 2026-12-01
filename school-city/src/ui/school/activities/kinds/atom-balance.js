import { isNum } from '../../../../school/activity.js';
import { clamp, inkCircle, inkLine, inkText, INK, PALETTE, GOOD, BAD } from '../ink.js';
import { drawCaption, fitText, subscript } from '../controls.js';
import { mountScene } from '../scene.js';
import { inBox, inkButton } from '../widgets.js';
const gcd = (a, b)=>b === 0 ? a : gcd(b, a % b);
function tally(list, coef, offset) {
    const out = {};
    list.forEach((s, i)=>{
        for (const [el, n] of Object.entries(s.atoms))out[el] = (out[el] ?? 0) + n * (coef[offset + i] ?? 0);
    });
    return out;
}
export function balanceTallies(p, coef) {
    const l = tally(p.reactants, coef, 0);
    const r = tally(p.products, coef, p.reactants.length);
    return [
        ...new Set([
            ...Object.keys(l),
            ...Object.keys(r)
        ])
    ].map((el)=>({
            el,
            left: l[el] ?? 0,
            right: r[el] ?? 0
        }));
}
const isBalanced = (p, coef)=>balanceTallies(p, coef).every((t)=>t.left === t.right);
const speciesOk = (s)=>!!s && typeof s.f === 'string' && !!s.f && !!s.atoms && Object.keys(s.atoms).length > 0 && Object.values(s.atoms).every((n)=>isNum(n, 1, 6) && Number.isInteger(n));
function validate(p) {
    if (!Array.isArray(p.reactants) || !Array.isArray(p.products) || p.reactants.length < 1 || p.products.length < 1 || p.reactants.length + p.products.length > 4) return 'two to four substances in all';
    if (![
        ...p.reactants,
        ...p.products
    ].every(speciesOk)) return 'each substance needs a formula and atoms';
    const n = p.reactants.length + p.products.length;
    if (!isNum(p.max, 2, 6) || !Number.isInteger(p.max)) return 'max is 2 to 6';
    if (!Array.isArray(p.answer) || p.answer.length !== n || !p.answer.every((v)=>isNum(v, 1, p.max) && Number.isInteger(v))) return 'answer needs a whole number 1..max for each substance';
    if (!isBalanced(p, p.answer)) return 'the answer does not balance';
    if (p.answer.reduce(gcd, 0) !== 1) return 'the answer is not in lowest terms';
    if (isBalanced(p, p.answer.map(()=>1))) return 'it is balanced from the start';
    return null;
}
function create(p) {
    const state = {
        coef: p.answer.map(()=>1)
    };
    return {
        state,
        get done () {
            return isBalanced(p, state.coef) && state.coef.reduce(gcd, 0) === 1;
        },
        act (a) {
            if (a.type !== 'set' || !Number.isInteger(a.i) || !Number.isInteger(a.n) || a.i < 0 || a.i >= state.coef.length || a.n < 1 || a.n > p.max) return 'ignored';
            if (state.coef[a.i] === a.n) return 'ignored';
            state.coef[a.i] = a.n;
            return 'ok';
        }
    };
}
function solve(p) {
    return p.answer.map((n, i)=>({
            type: 'set',
            i,
            n
        }));
}
const H = 300;
const COLORS = {
    H: PALETTE.white,
    C: '#7d7168',
    O: PALETTE.red,
    N: PALETTE.glass,
    Mg: PALETTE.leaf,
    Na: PALETTE.pink,
    Cl: PALETTE.leafDark,
    Fe: PALETTE.dirtDark,
    S: PALETTE.yellow,
    Ca: PALETTE.stone
};
function molecule(c, cx, cy, s, wob, seed) {
    const els = [];
    for (const [el, n] of Object.entries(s.atoms))for(let i = 0; i < n; i++)els.push(el);
    const pos = [];
    if (els.length === 1) pos.push([
        0,
        0
    ]);
    else if (els.length === 2) pos.push([
        -6,
        0
    ], [
        6,
        0
    ]);
    else {
        pos.push([
            0,
            0
        ]);
        const k = els.length - 1;
        for(let i = 0; i < k; i++){
            const a = k === 2 ? i === 0 ? Math.PI : 0 : i / k * Math.PI * 2 - Math.PI / 2;
            pos.push([
                Math.cos(a) * 11,
                Math.sin(a) * 11
            ]);
        }
    }
    const dx = Math.sin(wob) * 1.2;
    const dy = Math.cos(wob * 1.3) * 1.2;
    for(let i = 1; i < pos.length; i++){
        const a = pos[0];
        const b = pos[i];
        inkLine(c, cx + a[0] + dx, cy + a[1] + dy, cx + b[0] + dx, cy + b[1] + dy, {
            width: 2,
            seed: seed + i,
            wobble: 0.3
        });
    }
    els.forEach((el, i)=>{
        const q = pos[i];
        inkCircle(c, cx + q[0] + dx, cy + q[1] + dy, el === 'H' ? 5.2 : 7, {
            fill: COLORS[el] ?? PALETTE.yellow,
            width: 1.6,
            seed: seed + i * 3,
            wobble: 0.4
        });
    });
}
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '配平：让两边的原子一样多', ctx, (api)=>{
        const session = create(p);
        const all = [
            ...p.reactants,
            ...p.products
        ];
        const nr = p.reactants.length;
        let doneAt = -1;
        const cols = (w)=>{
            const arrowW = 34;
            const cw = (w - 16 - arrowW) / all.length;
            return all.map((_, i)=>({
                    x: 8 + cw * i + (i >= nr ? arrowW : 0),
                    w: cw
                }));
        };
        let top = 46;
        const btn = (w, i, which)=>{
            const c0 = cols(w)[i];
            const bw = Math.min(30, c0.w * 0.34);
            return {
                x: which === 'minus' ? c0.x + c0.w / 2 - bw - 14 : c0.x + c0.w / 2 + 14,
                y: top + 24,
                w: bw,
                h: 30
            };
        };
        let hot = '';
        return {
            draw (c, w, _h, _dt, t) {
                top = drawCaption(c, p.caption ?? '配平：让两边的原子一样多', w);
                const cs = cols(w);
                const done = session.done;
                if (done && doneAt < 0) doneAt = t;
                const st = session.state;
                all.forEach((s, i)=>{
                    const q = cs[i];
                    const cx = q.x + q.w / 2;
                    fitText(c, subscript(s.f), cx, top + 8, q.w - 4, {
                        size: 16
                    });
                    const m = btn(w, i, 'minus');
                    const pl = btn(w, i, 'plus');
                    inkButton(c, m, '−', {
                        hot: hot === `m${i}`,
                        off: st.coef[i] <= 1,
                        fill: PALETTE.pink
                    });
                    inkButton(c, pl, '+', {
                        hot: hot === `p${i}`,
                        off: st.coef[i] >= p.max,
                        fill: PALETTE.leaf
                    });
                    inkText(c, String(st.coef[i]), cx, top + 40, {
                        size: 20,
                        color: done ? GOOD : INK
                    });
                    const n = st.coef[i];
                    const perRow = q.w >= 62 ? 2 : 1;
                    for(let k = 0; k < n; k++){
                        const row = Math.floor(k / perRow);
                        const col = k % perRow;
                        const rowN = Math.min(perRow, n - row * perRow);
                        const mx = cx + (col - (rowN - 1) / 2) * 38;
                        const my = top + 84 + row * 38;
                        const kick = done ? Math.sin((t - doneAt) * 14 + k) * 2 : 0;
                        molecule(c, mx + kick, my, s, t * 1.6 + k + i, i * 17 + k);
                    }
                });
                const ax = cs[nr - 1].x + cs[nr - 1].w + 17;
                inkLine(c, ax - 12, top + 100, ax + 12, top + 100, {
                    width: 3,
                    seed: 3
                });
                inkLine(c, ax + 12, top + 100, ax + 5, top + 94, {
                    width: 3,
                    seed: 4
                });
                inkLine(c, ax + 12, top + 100, ax + 5, top + 106, {
                    width: 3,
                    seed: 5
                });
                if (done && !api.ctx.reduceMotion) {
                    for(let k = 0; k < 4; k++){
                        const f = (t * 1.5 + k / 4) % 1;
                        inkCircle(c, ax - 12 + f * 24, top + 100 + Math.sin((f + k) * 9) * 4, 3, {
                            fill: PALETTE.yellow,
                            width: 1,
                            seed: k
                        });
                    }
                }
                const tl = balanceTallies(p, st.coef);
                const slot = (w - 16) / tl.length;
                tl.forEach((e, i)=>{
                    const ok = e.left === e.right;
                    const x = 8 + slot * (i + 0.5);
                    inkText(c, `${e.el}: ${e.left} ${ok ? '=' : '≠'} ${e.right}`, x, H - 24, {
                        size: 15,
                        color: ok ? GOOD : BAD
                    });
                });
                fitText(c, '数一数：每种原子，左边要和右边一样多', w / 2, H - 8, w - 16, {
                    size: 11,
                    color: 'rgba(58,47,42,0.6)'
                });
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    for(let i = 0; i < all.length; i++){
                        const cur = session.state.coef[i];
                        const hit = inBox(btn(w, i, 'minus'), x, y) ? cur - 1 : inBox(btn(w, i, 'plus'), x, y) ? cur + 1 : 0;
                        if (hit) {
                            session.act({
                                type: 'set',
                                i,
                                n: clamp(hit, 1, p.max)
                            });
                            if (session.done) api.win(x, y);
                            return false;
                        }
                    }
                    return false;
                },
                move (x, y) {
                    const w = api.stage.w;
                    hot = '';
                    for(let i = 0; i < all.length; i++){
                        if (inBox(btn(w, i, 'minus'), x, y)) hot = `m${i}`;
                        else if (inBox(btn(w, i, 'plus'), x, y)) hot = `p${i}`;
                    }
                },
                up () {}
            }
        };
    });
}
export const atomBalance = {
    id: 'atom-balance',
    validate,
    create,
    solve,
    mount
};
