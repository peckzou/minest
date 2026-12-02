import { isNum } from '../../../../school/activity.js';
import { clamp, inkCircle, inkLine, inkRect, inkText, INK, PALETTE } from '../ink.js';
import { drawCaption } from '../controls.js';
import { mountScene } from '../scene.js';
import { dashedRing } from '../widgets.js';
export function complement(base, rna) {
    switch(base){
        case 'A':
            return rna ? 'U' : 'T';
        case 'T':
            return 'A';
        case 'G':
            return 'C';
        default:
            return 'G';
    }
}
function validate(p) {
    if (typeof p.strand !== 'string' || !/^[ATGC]{4,8}$/.test(p.strand)) return 'strand is 4 to 8 of A, T, G, C';
    if (!Array.isArray(p.hidden) || p.hidden.length < 2 || p.hidden.some((i)=>!isNum(i, 0, p.strand.length - 1) || !Number.isInteger(i)) || new Set(p.hidden).size !== p.hidden.length) return 'hidden: 2 or more distinct places on the strand';
    return null;
}
function create(p) {
    const state = {
        filled: p.hidden.map(()=>'')
    };
    return {
        state,
        get done () {
            return state.filled.every(Boolean);
        },
        act (a) {
            const h = p.hidden.indexOf(a.slot);
            if (a.type !== 'place' || h < 0 || ![
                'A',
                'T',
                'U',
                'G',
                'C'
            ].includes(a.base)) return 'ignored';
            if (state.filled[h]) return 'ignored';
            if (a.base !== complement(p.strand.charAt(a.slot), !!p.rna)) return 'miss';
            state.filled[h] = a.base;
            return 'ok';
        }
    };
}
function solve(p) {
    return p.hidden.map((slot)=>({
            type: 'place',
            slot,
            base: complement(p.strand.charAt(slot), !!p.rna)
        }));
}
const H = 290;
const COLOR = {
    A: PALETTE.red,
    T: PALETTE.yellow,
    U: PALETTE.yellow,
    G: PALETTE.leaf,
    C: PALETTE.glass
};
function tile(c, x, y, base, o = {}) {
    const s = o.size ?? 28;
    if (o.lift) {
        c.fillStyle = 'rgba(58,47,42,0.2)';
        c.beginPath();
        c.roundRect(x - s / 2 + 2, y - s / 2 + 6, s, s, 7);
        c.fill();
    }
    inkRect(c, x - s / 2, y - s / 2 - (o.lift ? 4 : 0), s, s, {
        fill: COLOR[base],
        width: 2,
        seed: base.charCodeAt(0)
    });
    inkText(c, base, x, y + 1 - (o.lift ? 4 : 0), {
        size: s * 0.6
    });
}
function mount(host, p, ctx) {
    const bases = p.rna ? [
        'A',
        'U',
        'G',
        'C'
    ] : [
        'A',
        'T',
        'G',
        'C'
    ];
    return mountScene(host, H, p.caption ?? '把碱基配成对', ctx, (api)=>{
        const session = create(p);
        const n = p.strand.length;
        let top = 46;
        let held = '';
        let ptr = {
            x: 0,
            y: 0
        };
        let bad = -1;
        let badT = 0;
        const cx = (w, i)=>24 + (w - 48) * (i + 0.5) / n;
        const half = (i, t)=>31 + 5 * Math.sin(t * 1.6 + i * 0.8);
        const midY = ()=>top + 66;
        const trayX = (w, k)=>w * (k + 0.5) / bases.length;
        const trayY = H - 40;
        return {
            draw (c, w, _h, dt, t) {
                top = drawCaption(c, p.caption ?? '把碱基配成对', w);
                const my = midY();
                badT = Math.max(0, badT - dt * 3);
                for (const sgn of [
                    -1,
                    1
                ]){
                    c.beginPath();
                    for(let i = 0; i <= n * 6; i++){
                        const u = i / 6 - 0.5;
                        const x = 24 + (w - 48) * (u + 0.5) / n;
                        const y = my + sgn * (31 + 5 * Math.sin(t * 1.6 + u * 0.8));
                        if (i === 0) c.moveTo(x, y);
                        else c.lineTo(x, y);
                    }
                    c.strokeStyle = sgn < 0 ? PALETTE.pink : PALETTE.glass;
                    c.lineWidth = 5;
                    c.lineCap = 'round';
                    c.stroke();
                }
                for(let i = 0; i < n; i++){
                    const x = cx(w, i);
                    const hh = half(i, t);
                    const h = p.hidden.indexOf(i);
                    const ok = h < 0 || !!session.state.filled[h];
                    const want = complement(p.strand.charAt(i), !!p.rna);
                    inkLine(c, x, my - hh + 14, x, my + hh - 14, {
                        width: ok ? 3 : 1.5,
                        color: ok ? INK : 'rgba(58,47,42,0.3)',
                        seed: i,
                        wobble: 0.5
                    });
                    tile(c, x, my - hh, p.strand.charAt(i));
                    if (h < 0) tile(c, x, my + hh, want);
                    else if (session.state.filled[h]) tile(c, x, my + hh, session.state.filled[h]);
                    else {
                        const shake = bad === i ? Math.sin(badT * 30) * badT * 6 : 0;
                        dashedRing(c, x + shake, my + hh, 17 + Math.sin(t * 4 + i), t, held ? PALETTE.red : INK);
                    }
                }
                inkText(c, "3'", 10, my - 31, {
                    size: 10,
                    color: 'rgba(58,47,42,0.6)'
                });
                inkText(c, "5'", 10, my + 31, {
                    size: 10,
                    color: 'rgba(58,47,42,0.6)'
                });
                c.fillStyle = 'rgba(255,255,255,0.6)';
                c.beginPath();
                c.roundRect(8, H - 78, w - 16, 70, 10);
                c.fill();
                c.strokeStyle = 'rgba(58,47,42,0.35)';
                c.lineWidth = 1.4;
                c.stroke();
                bases.forEach((b, k)=>{
                    tile(c, trayX(w, k), trayY, b, {
                        size: 38
                    });
                });
                if (held) tile(c, ptr.x, ptr.y - 16, held, {
                    size: 38,
                    lift: true
                });
                inkText(c, p.rna ? '新链是 RNA：A 配 U，G 配 C' : 'A 配 T，G 配 C', w / 2, H - 92 + 4, {
                    size: 12,
                    color: 'rgba(58,47,42,0.7)'
                });
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    bases.forEach((b, k)=>{
                        if (Math.abs(x - trayX(w, k)) <= 24 && Math.abs(y - trayY) <= 26) held = b;
                    });
                    if (!held) return false;
                    ptr = {
                        x,
                        y
                    };
                    return true;
                },
                move (x, y, dragging) {
                    if (dragging && held) ptr = {
                        x,
                        y
                    };
                },
                up (x, y) {
                    if (!held) return;
                    const w = api.stage.w;
                    const b = held;
                    held = '';
                    let best = -1;
                    let bd = 38;
                    p.hidden.forEach((slot, h)=>{
                        if (session.state.filled[h]) return;
                        const d = Math.hypot(cx(w, slot) - x, midY() + half(slot, 0) - (y - 16));
                        if (d < bd) {
                            bd = d;
                            best = slot;
                        }
                    });
                    if (best < 0) return;
                    const r = session.act({
                        type: 'place',
                        slot: best,
                        base: b
                    });
                    if (r === 'miss') {
                        bad = best;
                        badT = 1;
                        api.miss();
                    } else if (r === 'ok' && session.done) api.win(clamp(cx(w, best), 0, w), midY());
                }
            }
        };
    });
}
export const dnaPair = {
    id: 'dna-pair',
    validate,
    create,
    solve,
    mount
};
