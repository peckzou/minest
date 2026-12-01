import { CardLayer, placeInOrder, placeSession, shuffled } from '../cards.js';
import { drawCaption, fitText } from '../controls.js';
import { inkLine, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
function validate(p) {
    if (!Array.isArray(p.words) || p.words.length < 3 || p.words.length > 6) return 'words: 3 to 6';
    if (!p.words.every((x)=>typeof x === 'string' && x.length > 0 && x.length <= 8)) return 'each word is 1 to 8 characters';
    return null;
}
const create = (p)=>placeSession(p.words.length, (card, slot)=>p.words[card] === p.words[slot]);
const solve = (p)=>placeInOrder(p.words.length);
const H = 250;
function mount(host, p, ctx) {
    const n = p.words.length;
    const cap = p.caption ?? '把词语拖进句子里';
    return mountScene(host, H, cap, ctx, (api)=>{
        const session = create(p);
        const order = shuffled(n, p.words.join('').length + n);
        const slotW = (w)=>Math.min(72, Math.floor((w - 16) / n));
        const slotAt = (j, w)=>({
                x: w / 2 + (j - (n - 1) / 2) * slotW(w),
                y: 108
            });
        const homeAt = (i, w)=>{
            const k = order.indexOf(i);
            const per = Math.min(n, 3);
            const row = Math.floor(k / per);
            const inRow = Math.min(per, n - row * per);
            return {
                x: w / 2 + (k % per - (inRow - 1) / 2) * (slotW(w) + 8),
                y: 178 + row * 38
            };
        };
        const layer = new CardLayer({
            count: n,
            label: (i)=>p.words[i],
            cardW: slotW(api.stage.w) - 6,
            cardH: 30,
            home: homeAt,
            slot: slotAt,
            slotCount: n,
            slotHit: 30,
            placedAt: (i)=>session.state.slotOf[i],
            drop: (card, slot)=>session.act({
                    type: 'place',
                    card,
                    slot
                })
        }, api.stage.w);
        return {
            draw (c, w, _h, dt, t) {
                const y = drawCaption(c, cap, w, INK);
                if (p.hint) fitText(c, p.hint, w / 2, y + 8, w - 16, {
                    size: 12,
                    color: 'rgba(58,47,42,0.7)'
                });
                layer.update(dt, w);
                const s0 = slotAt(0, w);
                const s1 = slotAt(n - 1, w);
                inkLine(c, s0.x - slotW(w) / 2, s0.y + 22, s1.x + slotW(w) / 2, s1.y + 22, {
                    width: 2.4,
                    seed: 6
                });
                for(let j = 0; j < n; j++){
                    const s = slotAt(j, w);
                    if (session.state.cardIn[j] < 0) {
                        c.save();
                        c.setLineDash([
                            4,
                            4
                        ]);
                        c.lineDashOffset = -t * 10;
                        c.strokeStyle = 'rgba(58,47,42,0.5)';
                        c.lineWidth = 1.4;
                        c.strokeRect(s.x - slotW(w) / 2 + 3, s.y - 15, slotW(w) - 6, 30);
                        c.restore();
                    }
                }
                if (session.done) {
                    c.save();
                    c.translate(0, Math.sin(t * 5) * 3);
                    layer.draw(c, ()=>({
                            good: true,
                            fill: PALETTE.yellow
                        }));
                    c.restore();
                } else layer.draw(c, (i)=>({
                        good: session.state.slotOf[i] >= 0,
                        fill: session.state.slotOf[i] >= 0 ? '#eaf6dc' : undefined
                    }));
            },
            pointer: {
                down: (x, y)=>layer.down(x, y),
                move: (x, y)=>layer.move(x, y),
                up: ()=>{
                    const r = layer.up(api.stage.w);
                    if (!r) return;
                    if (r.result === 'miss') api.miss();
                    else if (r.result === 'ok' && session.done) api.win(api.stage.w / 2, 108);
                }
            }
        };
    });
}
export const sentenceBuild = {
    id: 'sentence-build',
    validate,
    create,
    solve,
    mount
};
