import { isStrings } from '../../../../school/activity.js';
import { drawCaption, fitText } from '../controls.js';
import { clamp, inkCircle, inkRect, inkText, INK, PALETTE } from '../ink.js';
import { shuffled } from '../cards.js';
import { mountScene } from '../scene.js';
function validate(p) {
    if (!Array.isArray(p.pairs) || p.pairs.length < 3 || p.pairs.length > 6) return 'pairs: 3 to 6';
    if (!p.pairs.every((q)=>isStrings(q, 2) && q.length === 2)) return 'each pair is two labels';
    const all = p.pairs.flat();
    if (new Set(all).size !== all.length) return 'labels must all differ';
    return null;
}
function create(p) {
    const n = p.pairs.length * 2;
    const state = {
        up: [],
        matched: new Array(n).fill(false),
        misses: 0
    };
    return {
        state,
        get done () {
            return state.matched.every(Boolean);
        },
        act (a) {
            if (a.type !== 'flip' || !Number.isInteger(a.card) || a.card < 0 || a.card >= n || state.matched[a.card] || state.up.includes(a.card)) return 'ignored';
            if (state.up.length === 2) state.up = [];
            state.up.push(a.card);
            if (state.up.length < 2) return 'ok';
            if (Math.floor(state.up[0] / 2) === Math.floor(state.up[1] / 2)) {
                for (const c of state.up)state.matched[c] = true;
                state.up = [];
                return 'ok';
            }
            state.misses++;
            return 'miss';
        }
    };
}
const solve = (p)=>p.pairs.flatMap((_, i)=>[
            {
                type: 'flip',
                card: 2 * i
            },
            {
                type: 'flip',
                card: 2 * i + 1
            }
        ]);
const SHOW = 0.9;
function mount(host, p, ctx) {
    const n = p.pairs.length * 2;
    const cap = p.caption ?? '翻开两张，找出一对';
    const cols = 4;
    const rows = Math.ceil(n / cols);
    const H = 56 + rows * 78 + 10;
    return mountScene(host, H, cap, ctx, (api)=>{
        const session = create(p);
        const slotOf = shuffled(n, p.pairs[0][0].length + n);
        const label = (card)=>p.pairs[Math.floor(card / 2)][card % 2];
        const face = new Array(n).fill(0);
        const pop = new Array(n).fill(0);
        let hideAt = Infinity;
        let clock = 0;
        const cell = (w, pos)=>{
            const gap = 8;
            const cw = Math.min(110, Math.floor((w - 16 - gap * (cols - 1)) / cols));
            const x0 = (w - (cw * cols + gap * (cols - 1))) / 2;
            return {
                x: x0 + pos % cols * (cw + gap),
                y: 54 + Math.floor(pos / cols) * 78,
                w: cw,
                h: 68
            };
        };
        return {
            draw (c, w, _h, dt, t) {
                clock = t;
                drawCaption(c, cap, w, INK);
                const st = session.state;
                const hidden = t >= hideAt;
                for(let pos = 0; pos < n; pos++){
                    const card = slotOf[pos];
                    const isUp = st.matched[card] || st.up.includes(card) && !(hidden && st.up.length === 2);
                    face[card] = clamp(face[card] + (isUp ? dt * 6 : -dt * 6), 0, 1);
                    if (st.matched[card]) pop[card] = Math.min(1, pop[card] + dt * 3);
                    const b = cell(w, pos);
                    const sx = Math.abs(Math.cos(face[card] * Math.PI));
                    const lift = st.matched[card] ? Math.sin(pop[card] * Math.PI) * 6 : 0;
                    const showFace = face[card] > 0.5;
                    c.save();
                    c.translate(b.x + b.w / 2, b.y + b.h / 2 - lift);
                    c.scale(Math.max(0.03, sx), 1);
                    const hw = b.w / 2;
                    const hh = b.h / 2;
                    c.fillStyle = showFace ? st.matched[card] ? '#dff1cf' : PALETTE.white : PALETTE.magic;
                    c.beginPath();
                    c.roundRect(-hw, -hh, b.w, b.h, 8);
                    c.fill();
                    inkRect(c, -hw, -hh, b.w, b.h, {
                        width: 2.2,
                        seed: pos + 3,
                        wobble: 0.8,
                        color: st.matched[card] ? PALETTE.leafDark : INK
                    });
                    if (showFace) fitText(c, label(card), 0, 1, b.w - 10, {
                        size: 17,
                        raw: p.raw
                    });
                    else {
                        inkCircle(c, 0, 0, 14, {
                            width: 1.6,
                            seed: pos + 9,
                            color: 'rgba(58,47,42,0.5)'
                        });
                        inkText(c, '?', 0, 1, {
                            size: 18,
                            color: 'rgba(58,47,42,0.55)'
                        });
                    }
                    c.restore();
                }
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    for(let pos = 0; pos < n; pos++){
                        const b = cell(w, pos);
                        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
                            const r = session.act({
                                type: 'flip',
                                card: slotOf[pos]
                            });
                            if (r === 'miss') {
                                hideAt = clock + SHOW;
                                api.miss();
                            } else if (r === 'ok') {
                                if (session.done) api.win(b.x + b.w / 2, b.y + b.h / 2);
                            }
                            return false;
                        }
                    }
                    return false;
                },
                move () {},
                up () {}
            }
        };
    });
}
export const memoryFlip = {
    id: 'memory-flip',
    validate,
    create,
    solve,
    mount
};
