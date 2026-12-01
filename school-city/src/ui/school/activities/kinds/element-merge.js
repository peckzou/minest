import { isStrings } from '../../../../school/activity.js';
import { clamp, inkCircle, rng, PALETTE } from '../ink.js';
import { drawCaption, fitText, subscript } from '../controls.js';
import { mountScene } from '../scene.js';
import { Spring } from '../widgets.js';
import { L, T } from '../../../../school/i18n-en.js';
const recipeFor = (p, x, y)=>p.recipes.findIndex((r)=>r[0] === x && r[1] === y || r[0] === y && r[1] === x);
function search(p, items) {
    if (items.includes(p.goal)) return [];
    for(let i = 0; i < items.length; i++){
        for(let j = i + 1; j < items.length; j++){
            const r = recipeFor(p, items[i], items[j]);
            if (r < 0) continue;
            const rest = items.filter((_, k)=>k !== i && k !== j);
            rest.push(p.recipes[r][2]);
            const tail = search(p, rest);
            if (tail) return [
                [
                    i,
                    j
                ],
                ...tail
            ];
        }
    }
    return null;
}
function validate(p) {
    if (!isStrings(p.items, 2) || p.items.length > 7) return 'items: 2 to 7 names';
    if (!Array.isArray(p.recipes) || p.recipes.length < 1 || p.recipes.some((r)=>!isStrings(r, 3) || r.length !== 3)) return 'recipes are [a, b, product]';
    if (typeof p.goal !== 'string' || !p.goal) return 'goal is empty';
    if (p.items.includes(p.goal)) return 'the goal is on the table already';
    return search(p, p.items) ? null : 'the goal cannot be made';
}
function create(p) {
    const state = {
        items: p.items.slice(),
        found: []
    };
    return {
        state,
        get done () {
            return state.items.includes(p.goal);
        },
        act (a) {
            const n = state.items.length;
            if (a.type !== 'merge' || !Number.isInteger(a.a) || !Number.isInteger(a.b) || a.a === a.b || a.a < 0 || a.b < 0 || a.a >= n || a.b >= n) return 'ignored';
            if (state.items.includes(p.goal)) return 'ignored';
            const r = recipeFor(p, state.items[a.a], state.items[a.b]);
            if (r < 0) return 'miss';
            const next = state.items.filter((_, k)=>k !== a.a && k !== a.b);
            next.push(p.recipes[r][2]);
            state.items = next;
            if (!state.found.includes(r)) state.found.push(r);
            return 'ok';
        }
    };
}
function solve(p) {
    const steps = search(p, p.items) ?? [];
    const items = p.items.slice();
    const out = [];
    for (const [i, j] of steps){
        out.push({
            type: 'merge',
            a: i,
            b: j
        });
        const r = recipeFor(p, items[i], items[j]);
        const next = items.filter((_, k)=>k !== i && k !== j);
        next.push(p.recipes[r][2]);
        items.length = 0;
        items.push(...next);
    }
    return out;
}
const H = 300;
const TINTS = [
    PALETTE.pink,
    PALETTE.leaf,
    PALETTE.glass,
    PALETTE.yellow,
    PALETTE.sand,
    PALETTE.white,
    PALETTE.brick
];
const R = 26;
const show = (s)=>/^[A-Za-z0-9]+$/.test(s) ? subscript(s) : T(s);
const tint = (s)=>{
    let h = 0;
    for (const ch of s)h = h * 31 + (ch.codePointAt(0) ?? 0) >>> 0;
    return TINTS[h % TINTS.length];
};
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? L(`做出：${p.goal}`, `Make: ${T(p.goal)}`), ctx, (api)=>{
        const session = create(p);
        const rnd = rng(p.items.length * 5 + p.goal.length);
        const tokens = [];
        let held = -1;
        let puffs = [];
        let top = 46;
        let placed = false;
        const mk = (name, x, y)=>{
            const pop = new Spring(0.2);
            pop.kick(4);
            return {
                name,
                x,
                y,
                vx: 0,
                vy: 0,
                pop,
                phase: rnd() * 6
            };
        };
        const arena = (w)=>({
                l: R + 6,
                r: w - R - 6,
                t: top + R + 4,
                b: H - 92
            });
        return {
            draw (c, w, _h, dt, t) {
                top = drawCaption(c, p.caption ?? L(`做出：${p.goal}`, `Make: ${T(p.goal)}`), w);
                const ar = arena(w);
                if (!placed) {
                    placed = true;
                    const cols = Math.min(4, session.state.items.length);
                    session.state.items.forEach((name, i)=>{
                        const row = Math.floor(i / cols);
                        const col = i % cols;
                        tokens.push(mk(name, ar.l + (col + 0.5) / cols * (ar.r - ar.l), ar.t + 20 + row * 74));
                    });
                }
                tokens.forEach((a, i)=>{
                    if (i === held) return;
                    a.vx += Math.cos(t * 0.8 + a.phase) * 10 * dt;
                    a.vy += Math.sin(t * 0.7 + a.phase * 1.3) * 10 * dt;
                    for(let j = 0; j < tokens.length; j++){
                        if (j === i) continue;
                        const b = tokens[j];
                        const dx = a.x - b.x;
                        const dy = a.y - b.y;
                        const d = Math.hypot(dx, dy) || 1;
                        if (d < R * 2) {
                            a.vx += dx / d * (R * 2 - d) * 6 * dt;
                            a.vy += dy / d * (R * 2 - d) * 6 * dt;
                        }
                    }
                    a.vx *= Math.pow(0.2, dt);
                    a.vy *= Math.pow(0.2, dt);
                    a.x = clamp(a.x + a.vx * dt, ar.l, ar.r);
                    a.y = clamp(a.y + a.vy * dt, ar.t, ar.b);
                });
                const order = tokens.map((_, i)=>i).sort((x, y)=>x === held ? 1 : y === held ? -1 : 0);
                for (const i of order){
                    const a = tokens[i];
                    const s = a.pop.step(1, dt, 160, 9);
                    const near = held >= 0 && i !== held && Math.hypot(tokens[held].x - a.x, tokens[held].y - a.y) < R * 2.1;
                    c.save();
                    c.translate(a.x, a.y - (i === held ? 6 : 0));
                    c.scale(s * (near ? 1.1 : 1), s * (near ? 1.1 : 1));
                    if (i === held) {
                        c.fillStyle = 'rgba(58,47,42,0.2)';
                        c.beginPath();
                        c.ellipse(3, 12, R, R * 0.9, 0, 0, Math.PI * 2);
                        c.fill();
                    }
                    inkCircle(c, 0, 0, R, {
                        fill: tint(a.name),
                        width: 2.4,
                        seed: i * 3 + a.name.length
                    });
                    fitText(c, show(a.name), 0, 1, R * 1.7, {
                        size: 17
                    });
                    c.restore();
                }
                puffs = puffs.filter((q)=>{
                    q.age += dt;
                    if (q.age > 0.5) return false;
                    const k = q.age / 0.5;
                    c.globalAlpha = 1 - k;
                    for(let i = 0; i < 6; i++){
                        const a = i / 6 * Math.PI * 2;
                        inkCircle(c, q.x + Math.cos(a) * (10 + k * 34), q.y + Math.sin(a) * (10 + k * 34), 5 * (1 - k) + 1, {
                            fill: PALETTE.yellow,
                            width: 1,
                            seed: i
                        });
                    }
                    c.globalAlpha = 1;
                    return true;
                });
                c.fillStyle = 'rgba(255,255,255,0.7)';
                c.beginPath();
                c.roundRect(8, H - 62, w - 16, 54, 8);
                c.fill();
                c.strokeStyle = 'rgba(58,47,42,0.4)';
                c.lineWidth = 1.4;
                c.stroke();
                const found = session.state.found;
                if (!found.length) fitText(c, '把两样东西拖到一起试试看；能反应的会变成新东西', w / 2, H - 35, w - 30, {
                    size: 13,
                    color: 'rgba(58,47,42,0.7)'
                });
                found.slice(-3).forEach((ri, k, arr)=>{
                    const r = p.recipes[ri];
                    fitText(c, `${show(r[0])} + ${show(r[1])} → ${show(r[2])}`, w / 2, H - 52 + (k + (3 - arr.length) / 2) * 16 + 8, w - 30, {
                        size: 14
                    });
                });
            },
            pointer: {
                down (x, y) {
                    for(let i = tokens.length - 1; i >= 0; i--){
                        const a = tokens[i];
                        if (Math.hypot(a.x - x, a.y - y) <= R + 6) {
                            held = i;
                            return true;
                        }
                    }
                    return false;
                },
                move (x, y, dragging) {
                    if (!dragging || held < 0) return;
                    const ar = arena(api.stage.w);
                    const a = tokens[held];
                    a.x = clamp(x, ar.l, ar.r);
                    a.y = clamp(y, ar.t, ar.b);
                    a.vx = 0;
                    a.vy = 0;
                },
                up () {
                    if (held < 0) return;
                    const a = tokens[held];
                    let other = -1;
                    let bd = R * 2.1;
                    tokens.forEach((b, i)=>{
                        const d = Math.hypot(a.x - b.x, a.y - b.y);
                        if (i !== held && d < bd) {
                            bd = d;
                            other = i;
                        }
                    });
                    const mine = held;
                    held = -1;
                    if (other < 0) return;
                    const r = session.act({
                        type: 'merge',
                        a: mine,
                        b: other
                    });
                    if (r === 'ok') {
                        const b = tokens[other];
                        const mx = (a.x + b.x) / 2;
                        const my = (a.y + b.y) / 2;
                        const keep = tokens.filter((_, i)=>i !== mine && i !== other);
                        tokens.length = 0;
                        tokens.push(...keep, mk(session.state.items[session.state.items.length - 1], mx, my));
                        puffs.push({
                            x: mx,
                            y: my,
                            age: 0
                        });
                        if (session.done) api.win(mx, my);
                    } else if (r === 'miss') {
                        const b = tokens[other];
                        const dx = a.x - b.x || 1;
                        const dy = a.y - b.y;
                        const d = Math.hypot(dx, dy) || 1;
                        a.vx = dx / d * 160;
                        a.vy = dy / d * 160;
                        b.vx = -a.vx;
                        b.vy = -a.vy;
                        a.pop.kick(-3);
                        api.miss();
                    }
                }
            }
        };
    });
}
export const elementMerge = {
    id: 'element-merge',
    validate,
    create,
    solve,
    mount
};
