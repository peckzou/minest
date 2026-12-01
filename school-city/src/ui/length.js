import { DIR4, E, edgeOf, inBounds, inColumnBounds, key, keyX, keyY, keyZ, N, NO_CELL, S, W, above, below } from '../core/grid.js';
import { placedInfo } from '../core/kinds.js';
import { applyEdit, canApply, isSolid } from '../world/world.js';
import { INPUT } from '../style/input.js';
import { BRUSH_MAX, planUse } from './actions.js';
import { faceZone } from './pick.js';
import { isFloorPiece, isLandTool } from './pieces.js';
export const MAX_LENGTH = 12;
export { BRUSH_MAX };
const UPWARD = new Set([
    'pillar',
    'tower',
    'lighthouse'
]);
const ALONG = new Set([
    'fence',
    'wall',
    'dock',
    'arch',
    'marble'
]);
export function growthOf(item) {
    if (isLandTool(item)) return 'brush';
    if (UPWARD.has(item)) return 'up';
    if (ALONG.has(item) || isFloorPiece(item)) return 'ground';
    return null;
}
export const clampLength = (n, max = MAX_LENGTH)=>Math.max(1, Math.min(max, Math.round(n)));
export const maxLengthOf = (item)=>isLandTool(item) ? BRUSH_MAX : MAX_LENGTH;
export function groundDirection(pick) {
    const fx = pick.point[0] - keyX(pick.cell);
    const fz = pick.point[2] - keyZ(pick.cell);
    if (pick.normal[0] !== 0) return fz < 0.5 ? N : S;
    if (pick.normal[2] !== 0) return fx < 0.5 ? W : E;
    const sides = [
        [
            N,
            fz
        ],
        [
            E,
            1 - fx
        ],
        [
            S,
            1 - fz
        ],
        [
            W,
            fx
        ]
    ];
    let best = N;
    let bestDist = Infinity;
    for (const [d, dist] of sides){
        if (dist < bestDist) {
            best = d;
            bestDist = dist;
        }
    }
    return best;
}
export function edgeDirection(pick, side) {
    const fx = pick.point[0] - keyX(pick.cell);
    const fz = pick.point[2] - keyZ(pick.cell);
    return side === N || side === S ? fx < 0.5 ? W : E : fz < 0.5 ? N : S;
}
export function nextGroundCell(w, ctx, cell, d, waterOnly) {
    const [dx, dz] = DIR4[d];
    const x = keyX(cell) + dx, z = keyZ(cell) + dz, y = keyY(cell);
    if (!inColumnBounds(x, z)) return NO_CELL;
    if (waterOnly) return key(x, 0, z);
    const solid = (l)=>inBounds(x, l, z) && isSolid(w, ctx.terrain, key(x, l, z));
    if (!isSolid(w, ctx.terrain, below(cell))) return inBounds(x, y, z) ? key(x, y, z) : NO_CELL;
    if (solid(y)) return !inBounds(x, y + 1, z) || solid(y + 1) ? NO_CELL : key(x, y + 1, z);
    if (solid(y - 1)) return key(x, y, z);
    if (solid(y - 2)) return key(x, y - 1, z);
    return NO_CELL;
}
export function planRun(tool, pick, ctx, length) {
    const plan = planUse(tool, pick, ctx);
    const nothing = (refusal)=>({
            edits: [],
            world: ctx.world,
            dir: null,
            at: plan.at,
            refusal
        });
    if (plan.tries.length === 0) return nothing(plan.refusal ?? null);
    let w = ctx.world;
    let first = null;
    let reason = '';
    for (const e of plan.tries){
        const verdict = canApply(w, ctx.terrain, e);
        if (verdict.ok) {
            first = e;
            break;
        }
        reason ||= verdict.reason;
    }
    if (!first) return nothing(reason);
    w = applyEdit(w, ctx.terrain, first);
    const edits = [
        first
    ];
    const growth = growthOf(tool.item);
    const n = clampLength(length);
    if (growth === null || growth === 'brush' || n === 1) return {
        edits,
        world: w,
        dir: null,
        at: plan.at,
        refusal: null
    };
    let cell;
    let dir;
    let make;
    if (first.type === 'placeEdge') {
        const side = faceZone(pick);
        const kind = first.kind;
        cell = pick.target;
        dir = edgeDirection(pick, side);
        make = (c)=>{
            const edge = edgeOf(c, side);
            return edge === NO_CELL ? null : {
                type: 'placeEdge',
                edge,
                kind
            };
        };
    } else if (first.type === 'placeFloor') {
        const floor = first.floor;
        cell = first.cell;
        dir = groundDirection(pick);
        make = (c)=>({
                type: 'placeFloor',
                cell: c,
                floor
            });
    } else if (first.type === 'placeBlock') {
        const kind = first.kind;
        const color = w.blocks.get(first.cell).color;
        cell = first.cell;
        dir = growth === 'up' ? 'up' : groundDirection(pick);
        make = (c)=>({
                type: 'placeBlock',
                cell: c,
                kind,
                color,
                from: null
            });
    } else {
        return {
            edits,
            world: w,
            dir: null,
            at: plan.at,
            refusal: null
        };
    }
    const waterOnly = first.type === 'placeBlock' && placedInfo(first.kind).waterOnly;
    while(edits.length < n){
        const next = dir === 'up' ? above(cell) : nextGroundCell(w, ctx, cell, dir, waterOnly);
        if (next === NO_CELL) break;
        const edit = make(next);
        if (!edit || !canApply(w, ctx.terrain, edit).ok) break;
        w = applyEdit(w, ctx.terrain, edit);
        edits.push(edit);
        cell = next;
    }
    return {
        edits,
        world: w,
        dir,
        at: plan.at,
        refusal: null
    };
}
export function createScrollSteps() {
    let acc = 0;
    return {
        feed (pixels, notch) {
            if (pixels === 0) return 0;
            if (notch || Math.abs(pixels) >= INPUT.wheelNotch) {
                acc = 0;
                return pixels < 0 ? 1 : -1;
            }
            if (Math.sign(acc) !== Math.sign(pixels)) acc = 0;
            acc += pixels;
            const steps = Math.trunc(acc / INPUT.lengthScroll);
            acc -= steps * INPUT.lengthScroll;
            return steps === 0 ? 0 : -steps;
        },
        reset () {
            acc = 0;
        }
    };
}
