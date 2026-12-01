import { DIR4 } from '../../core/grid.js';
import { usableDoors } from '../../resolve/nav.js';
import { DIR_HEADING } from './board.js';
export function canWork(p) {
    return !p.child && !p.shutIn && !p.leaving && p.mode !== 'gone' && !p.raider;
}
export function homeCell(board, p) {
    const nav = board.nav;
    const d = nav ? usableDoors(nav, p.home)[0] : undefined;
    return d && nav ? nav.nodes[d.node].cell : null;
}
export function reaches(board, p, cell) {
    const nav = board.nav;
    if (!nav) return false;
    const to = nav.nodeAt.get(cell);
    if (to === undefined) return false;
    const from = p.node >= 0 ? p.node : -1;
    return from < 0 || nav.part[from] === nav.part[to];
}
export function keepHand(board, chain, had, near, prefer) {
    if (had && canWork(had) && board.claimedBy(had) === chain && reaches(board, had, near)) return had;
    if (had && board.claimedBy(had) === chain) board.unclaim(had);
    let best = null;
    let bestScore = Infinity;
    for (const p of board.crowd.people){
        if (!canWork(p) || board.claimedBy(p) !== null) continue;
        const home = homeCell(board, p);
        if (home === null || !reaches(board, p, near)) continue;
        const score = (prefer(p) ? 0 : 1000) + board.dist(home, near);
        if (score < bestScore || score === bestScore && best !== null && p.id < best.id) {
            bestScore = score;
            best = p;
        }
    }
    if (best) board.claim(best, chain);
    return best;
}
export function standAt(board, post, reach = 0.22, side = 0) {
    const c = board.centre(post.cell);
    if (post.dir === undefined) return {
        spot: {
            x: c.x,
            z: c.z
        },
        face: NaN
    };
    const [dx, dz] = DIR4[post.dir];
    return {
        spot: {
            x: c.x + dx * reach - dz * side,
            z: c.z + dz * reach + dx * side
        },
        face: DIR_HEADING[post.dir]
    };
}
export function postOf(board, chain, role) {
    return board.posts(chain).find((p)=>p.role === role);
}
export function unbusy(board, p) {
    if (board.claimedBy(p) || board.plans.has(p)) return false;
    return !(p.goal?.errand && (p.mode === 'linger' || p.mode === 'walk' || p.mode === 'visit'));
}
