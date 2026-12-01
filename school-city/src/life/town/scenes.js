import { SCENES } from '../../style/scenes.js';
const byBoard = new WeakMap();
const byStage = new WeakMap();
export function scenesOf(board) {
    let s = byBoard.get(board);
    if (!s) {
        s = createScenes(()=>board.now);
        byBoard.set(board, s);
    }
    if (board.stage) byStage.set(board.stage, s);
    return s;
}
export function scenesOnStage(stage) {
    return byStage.get(stage) ?? null;
}
export function createScenes(now) {
    const on = [];
    let lastBig = -Infinity;
    let n = 0;
    const counts = new Map();
    return {
        on,
        may (kind) {
            const big = on.filter((s)=>s.big);
            if (big.length >= SCENES.most) return false;
            if (on.some((s)=>s.kind !== kind && s.gathering())) return false;
            return now() - lastBig >= SCENES.gap;
        },
        begin (scene) {
            const s = {
                ...scene,
                n: ++n,
                began: now()
            };
            on.push(s);
            if (s.big) lastBig = now();
            counts.set(s.kind, (counts.get(s.kind) ?? 0) + 1);
            return s;
        },
        end (scene) {
            const i = on.indexOf(scene);
            if (i >= 0) on.splice(i, 1);
        },
        count: (kind)=>counts.get(kind) ?? 0
    };
}
