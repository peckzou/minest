import { isStrings } from '../../../../school/activity.js';
import { BAD, GOOD, inkLine, inkRect, inkText, INK, lerp, PALETTE, clamp } from '../ink.js';
import { mountScene } from '../scene.js';
export function rightOrder(n) {
    const table = {
        3: [
            1,
            2,
            0
        ],
        4: [
            1,
            3,
            0,
            2
        ],
        5: [
            2,
            4,
            1,
            0,
            3
        ],
        6: [
            3,
            5,
            1,
            0,
            2,
            4
        ]
    };
    return table[n] ?? Array.from({
        length: n
    }, (_, row)=>(row + 1) % n);
}
function validate(p) {
    if (!isStrings(p.left, 2) || !isStrings(p.right, 2)) return 'needs 2 or more items on each side';
    if (p.left.length !== p.right.length || p.left.length > 6) return 'both sides need the same count, 6 at most';
    if (new Set(p.left).size !== p.left.length || new Set(p.right).size !== p.right.length) return 'items must differ';
    return null;
}
function create(p) {
    const n = p.left.length;
    const state = {
        matched: p.left.map(()=>false),
        misses: 0
    };
    return {
        state,
        get done () {
            return state.matched.every(Boolean);
        },
        act (a) {
            if (a.type !== 'link' || !Number.isInteger(a.l) || !Number.isInteger(a.r) || a.l < 0 || a.l >= n || a.r < 0 || a.r >= n) return 'ignored';
            if (state.matched[a.l]) return 'ignored';
            if (a.l !== a.r) {
                state.misses++;
                return 'miss';
            }
            state.matched[a.l] = true;
            return 'ok';
        }
    };
}
function solve(p) {
    return p.left.map((_, i)=>({
            type: 'link',
            l: i,
            r: i
        }));
}
const ROW_H = 46;
const TOP = 16;
function mount(host, p, ctx) {
    const n = p.left.length;
    const order = rightOrder(n);
    const height = TOP * 2 + n * ROW_H;
    return mountScene(host, height, p.caption ?? p.left.join(', '), ctx, (api)=>{
        const session = create(p);
        const box = (w, side, row)=>{
            const bw = Math.min(190, w * 0.36);
            return [
                side === 'l' ? 12 : w - 12 - bw,
                TOP + row * ROW_H + 3,
                bw,
                ROW_H - 10
            ];
        };
        const edge = (w, side, row)=>{
            const [x, y, bw, bh] = box(w, side, row);
            return [
                side === 'l' ? x + bw : x,
                y + bh / 2
            ];
        };
        let from = null;
        let px = 0;
        let py = 0;
        let shake = -1;
        let shakeT = 0;
        const grow = p.left.map(()=>0);
        let back = 0;
        let ghost = null;
        const rowAt = (w, side, x, y)=>{
            for(let row = 0; row < n; row++){
                const [bx, by, bw, bh] = box(w, side, row);
                if (x >= bx - 6 && x <= bx + bw + 6 && y >= by - 4 && y <= by + bh + 4) return row;
            }
            return -1;
        };
        const leftOfRow = (row)=>row;
        const rightOfRow = (row)=>order[row];
        return {
            draw (c, w, _h, dt) {
                shakeT = Math.max(0, shakeT - dt);
                back = Math.max(0, back - dt * 4);
                for(let l = 0; l < n; l++){
                    if (!session.state.matched[l]) continue;
                    grow[l] = Math.min(1, grow[l] + dt * 4);
                    const [x1, y1] = edge(w, 'l', leftOfRow(l));
                    const [x2, y2] = edge(w, 'r', order.indexOf(l));
                    inkLine(c, x1, y1, lerp(x1, x2, grow[l]), lerp(y1, y2, grow[l]), {
                        seed: 300 + l,
                        width: 3.4,
                        color: GOOD,
                        wobble: 2.4
                    });
                }
                if (from && ghost) {
                    inkLine(c, ghost.x1, ghost.y1, px, py, {
                        seed: 777,
                        width: 3,
                        color: PALETTE.glass,
                        wobble: 1.5
                    });
                } else if (ghost && back > 0) {
                    inkLine(c, ghost.x1, ghost.y1, lerp(ghost.x1, px, back), lerp(ghost.y1, py, back), {
                        seed: 778,
                        width: 3,
                        color: BAD,
                        wobble: 1.5
                    });
                }
                for(let row = 0; row < n; row++){
                    for (const side of [
                        'l',
                        'r'
                    ]){
                        const idx = side === 'l' ? leftOfRow(row) : rightOfRow(row);
                        const done = session.state.matched[idx];
                        const sel = from?.side === side && from.index === idx;
                        const [bx, by, bw, bh] = box(w, side, row);
                        const sh = shake === idx * 2 + (side === 'l' ? 0 : 1) && shakeT > 0 ? Math.sin(shakeT * 60) * 4 : 0;
                        inkRect(c, bx + sh, by, bw, bh, {
                            seed: 10 + row * 2 + (side === 'l' ? 0 : 1),
                            width: 2,
                            fill: sh ? PALETTE.red : done ? '#bfe6bf' : sel ? PALETTE.yellow : PALETTE.white,
                            color: done ? GOOD : INK
                        });
                        inkText(c, side === 'l' ? p.left[idx] : p.right[idx], bx + bw / 2 + sh, by + bh / 2 + 1, {
                            size: 13.5
                        });
                        c.fillStyle = done ? GOOD : INK;
                        c.beginPath();
                        c.arc(side === 'l' ? bx + bw : bx, by + bh / 2, 4, 0, Math.PI * 2);
                        c.fill();
                    }
                }
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    for (const side of [
                        'l',
                        'r'
                    ]){
                        const row = rowAt(w, side, x, y);
                        if (row < 0) continue;
                        const idx = side === 'l' ? leftOfRow(row) : rightOfRow(row);
                        if (session.state.matched[idx]) return false;
                        from = {
                            side,
                            index: idx
                        };
                        const [x1, y1] = edge(w, side, row);
                        ghost = {
                            x1,
                            y1
                        };
                        px = x;
                        py = y;
                        return true;
                    }
                    return false;
                },
                move (x, y, dragging) {
                    if (!dragging) return;
                    px = clamp(x, 0, api.stage.w);
                    py = clamp(y, 0, height);
                },
                up (x, y) {
                    if (!from) return;
                    const w = api.stage.w;
                    const start = from;
                    from = null;
                    const other = start.side === 'l' ? 'r' : 'l';
                    const row = rowAt(w, other, x, y);
                    if (row < 0) {
                        back = 1;
                        return;
                    }
                    const target = other === 'l' ? leftOfRow(row) : rightOfRow(row);
                    const l = start.side === 'l' ? start.index : target;
                    const r = start.side === 'l' ? target : start.index;
                    const result = session.act({
                        type: 'link',
                        l,
                        r
                    });
                    if (result === 'miss') {
                        back = 1;
                        px = x;
                        py = y;
                        shake = target * 2 + (other === 'l' ? 0 : 1);
                        shakeT = 0.45;
                        api.miss();
                    } else if (session.done) {
                        api.win(w / 2, height / 2);
                    }
                }
            }
        };
    });
}
export const pairConnect = {
    id: 'pair-connect',
    validate,
    create,
    solve,
    mount
};
