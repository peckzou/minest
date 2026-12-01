import { columnIndex, DIR4, edgeOf, inBounds, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, SIZE_Y } from '../core/grid.js';
import { AUTO_KINDS, KINDS, PALETTE_SIZE, placedInfo } from '../core/kinds.js';
import { phrase } from '../core/phrase.js';
import { houseStyle } from '../style/houses.js';
import { islandOf, LAND_MAX } from '../terrain/land.js';
import { applyEdit, canApply } from '../world/world.js';
import { faceZone } from './pick.js';
import { isEdgePiece, isFloorPiece, isLandTool, isToolId } from './pieces.js';
const nothing = (at = NO_CELL)=>({
        tries: [],
        at
    });
export const CHANGE_CYCLE = [
    'auto',
    ...AUTO_KINDS
];
function resolvedKind(ctx, cell) {
    const placed = ctx.world.blocks.get(cell)?.kind;
    if (placed === undefined) return null;
    return ctx.kinds?.get(cell) ?? (placed === 'auto' ? null : placed);
}
function solidAt(ctx, x, y, z) {
    if (!inBounds(x, y, z)) return false;
    if (y < ctx.terrain.height[columnIndex(x, z)]) return true;
    const block = ctx.world.blocks.get(key(x, y, z));
    return block !== undefined && placedInfo(block.kind).solid;
}
export function stairsRot(cell, point, ctx) {
    const x = keyX(cell), y = keyY(cell), z = keyZ(cell);
    let best = null;
    let bestDist = Infinity;
    for(let d = 0; d < 4; d++){
        const [dx, dz] = DIR4[d];
        if (!solidAt(ctx, x + dx, y, z + dz) || solidAt(ctx, x + dx, y + 1, z + dz)) continue;
        const dist = Math.hypot(point[0] - (x + 0.5 + dx * 0.5), point[2] - (z + 0.5 + dz * 0.5));
        if (dist < bestDist) {
            best = d;
            bestDist = dist;
        }
    }
    if (best !== null) return best;
    if (!ctx.rayDir) return 0;
    let away = 0;
    let most = -Infinity;
    for(let d = 0; d < 4; d++){
        const dot = DIR4[d][0] * ctx.rayDir[0] + DIR4[d][1] * ctx.rayDir[2];
        if (dot > most) {
            away = d;
            most = dot;
        }
    }
    return away;
}
function floorCell(pick, ctx) {
    if (pick.hit !== 'block') return pick.target;
    const kind = resolvedKind(ctx, pick.cell);
    if (kind === null) return pick.target;
    if (KINDS[kind].keepsFloor && !KINDS[kind].solid) return pick.cell;
    if (kind === 'arch' && pick.normal[1] === 0) return pick.cell;
    return pick.target;
}
function offGrid(pick) {
    if (pick.hit === 'block' && pick.normal[1] === 1 && keyY(pick.cell) === SIZE_Y - 1) {
        return {
            tries: [],
            at: pick.cell,
            refusal: phrase('the top of the world: nothing goes higher', {})
        };
    }
    return {
        tries: [],
        at: NO_CELL,
        refusal: phrase('outside the map', {})
    };
}
export function planUse(tool, pick, ctx) {
    const item = tool.item;
    if (item === 'erase') return planErase(pick, ctx);
    if (item === 'change' || item === 'paint') {
        if (pick.hit !== 'block') return nothing();
        const block = ctx.world.blocks.get(pick.cell);
        if (!block) return nothing();
        if (item === 'paint') {
            const color = tool.swatch === 'auto' ? (block.color + 1) % PALETTE_SIZE : tool.swatch;
            return color === block.color ? nothing(pick.cell) : {
                tries: [
                    {
                        type: 'paint',
                        cell: pick.cell,
                        color
                    }
                ],
                at: pick.cell
            };
        }
        const index = CHANGE_CYCLE.indexOf(block.kind);
        if (index >= 0) {
            const tries = [];
            for(let n = 1; n < CHANGE_CYCLE.length; n++){
                tries.push({
                    type: 'setKind',
                    cell: pick.cell,
                    kind: CHANGE_CYCLE[(index + n) % CHANGE_CYCLE.length]
                });
            }
            return {
                tries,
                at: pick.cell
            };
        }
        if (block.kind === 'stairs') {
            return {
                tries: [
                    {
                        type: 'setRot',
                        cell: pick.cell,
                        rot: (block.rot + 1) % 4
                    }
                ],
                at: pick.cell
            };
        }
        return {
            tries: [],
            at: pick.cell,
            wiggle: true
        };
    }
    if (isToolId(item)) return nothing();
    if (isLandTool(item)) return planLand(item, tool, pick, ctx);
    if (isFloorPiece(item)) {
        const cell = floorCell(pick, ctx);
        if (cell === NO_CELL) return offGrid(pick);
        return {
            tries: [
                {
                    type: 'placeFloor',
                    cell,
                    floor: item
                }
            ],
            at: cell
        };
    }
    const target = pick.target;
    if (target === NO_CELL) return offGrid(pick);
    if (isEdgePiece(item)) {
        const side = faceZone(pick);
        if (side !== null) {
            const edge = edgeOf(target, side);
            if (edge === NO_CELL) return {
                tries: [],
                at: target,
                refusal: phrase('outside the map', {})
            };
            return {
                tries: [
                    {
                        type: 'placeEdge',
                        edge,
                        kind: item
                    }
                ],
                at: target
            };
        }
    }
    const edit = {
        type: 'placeBlock',
        cell: target,
        kind: item,
        color: tool.swatch,
        from: pick.from
    };
    if (item === 'stairs') edit.rot = stairsRot(target, pick.point, ctx);
    if (item === 'house' && tool.style) {
        edit.style = tool.style;
        const style = houseStyle(tool.style);
        if (style && tool.swatch === 'auto') edit.color = style.wall;
    }
    return clearingTree(edit, pick, ctx) ?? {
        tries: [
            edit
        ],
        at: target
    };
}
function clearingTree(edit, pick, ctx) {
    if (keyY(edit.cell) === 0) return null;
    const tree = below(edit.cell);
    if (ctx.world.blocks.get(tree)?.kind !== 'tree') return null;
    const place = {
        ...edit,
        cell: tree,
        from: ctx.world.blocks.has(below(tree)) ? below(tree) : null
    };
    if (edit.kind === 'stairs') place.rot = stairsRot(tree, pick.point, {
        ...ctx,
        world: applyEdit(ctx.world, ctx.terrain, {
            type: 'eraseBlock',
            cell: tree
        })
    });
    const steps = treeSwap(ctx.world, ctx.terrain, place);
    return steps ? {
        tries: [
            steps[0]
        ],
        at: tree,
        steps
    } : null;
}
export function treeSwap(w, t, place) {
    if (place.kind === 'tree' || w.blocks.get(place.cell)?.kind !== 'tree') return null;
    const erase = {
        type: 'eraseBlock',
        cell: place.cell
    };
    return canApply(applyEdit(w, t, erase), t, place).ok ? [
        erase,
        place
    ] : null;
}
const below = (cell)=>keyY(cell) === 0 ? NO_CELL : key(keyX(cell), keyY(cell) - 1, keyZ(cell));
export function landColumn(pick) {
    return {
        x: keyX(pick.cell),
        z: keyZ(pick.cell)
    };
}
export const BRUSH_MAX = 6;
export function brushAt(pick, size) {
    const { x, z } = landColumn(pick);
    const n = Math.max(1, Math.min(BRUSH_MAX, Math.round(size)));
    const less = Math.floor((n - 1) / 2), more = Math.floor(n / 2);
    const sx = pick.point[0] - x >= 0.5 ? 1 : -1, sz = pick.point[2] - z >= 0.5 ? 1 : -1;
    const out = [];
    for(let dz = -less; dz <= more; dz++){
        for(let dx = -less; dx <= more; dx++){
            const cx = x + dx * sx, cz = z + dz * sz;
            if (inColumnBounds(cx, cz)) out.push(columnIndex(cx, cz));
        }
    }
    return out;
}
function planLand(item, tool, pick, ctx) {
    const { x, z } = landColumn(pick);
    const h = ctx.terrain.height[columnIndex(x, z)];
    const at = key(x, Math.min(SIZE_Y - 1, h), z);
    const cols = brushAt(pick, tool.brush ?? 1);
    if (item === 'raise' || item === 'dig') {
        return {
            tries: [
                item === 'raise' ? {
                    type: 'land',
                    up: cols,
                    down: []
                } : {
                    type: 'land',
                    up: [],
                    down: cols
                }
            ],
            at
        };
    }
    const to = tool.levelTo ?? h;
    const level = levelSteps(ctx.world, ctx.terrain, cols, to);
    if (level.edits.length === 0) {
        const flat = cols.every((c)=>ctx.terrain.height[c] === to);
        return {
            tries: [],
            at,
            refusal: flat ? phrase('Level brings the ground to the height where you press: drag from there across the ground', {}) : level.reason
        };
    }
    return {
        tries: [
            level.edits[0]
        ],
        at,
        steps: level.edits
    };
}
export function levelSteps(world, terrain, cols, to) {
    const edits = [];
    let w = world;
    let reason = '';
    for(let i = 0; i <= LAND_MAX; i++){
        const t = islandOf(w, terrain);
        const up = cols.filter((c)=>t.height[c] < to);
        const down = cols.filter((c)=>t.height[c] > to);
        if (up.length === 0 && down.length === 0) break;
        const e = {
            type: 'land',
            up,
            down
        };
        const v = canApply(w, terrain, e);
        if (!v.ok) {
            reason = v.reason;
            break;
        }
        const next = applyEdit(w, terrain, e);
        const moved = islandOf(next, terrain);
        if (!reason && [
            ...up,
            ...down
        ].some((c)=>moved.height[c] === t.height[c])) reason = phrase('some of the ground cannot move: something on it would be in the way', {});
        edits.push(e);
        w = next;
    }
    return {
        edits,
        world: w,
        reason: reason || phrase('the ground cannot move here', {})
    };
}
export function copyLook(pick, ctx) {
    if (pick.hit !== 'block') return null;
    const block = ctx.world.blocks.get(pick.cell);
    if (!block) return null;
    return {
        item: block.kind,
        swatch: block.color,
        style: block.style ?? 0
    };
}
export function planErase(pick, ctx) {
    const { world } = ctx;
    const onTop = pick.hit !== 'water' && pick.normal[1] === 1 && pick.target !== NO_CELL;
    if (onTop) {
        const side = faceZone(pick);
        if (side !== null) {
            const edge = edgeOf(pick.target, side);
            if (edge !== NO_CELL && world.edges.has(edge)) return {
                tries: [
                    {
                        type: 'eraseEdge',
                        edge
                    }
                ],
                at: pick.target
            };
        }
        if (world.floors.has(pick.target)) return {
            tries: [
                {
                    type: 'eraseFloor',
                    cell: pick.target
                }
            ],
            at: pick.target
        };
    }
    if (pick.hit === 'block') return {
        tries: [
            {
                type: 'eraseBlock',
                cell: pick.cell
            }
        ],
        at: pick.cell
    };
    if (onTop) {
        const nearest = faceZone(pick, 0.51);
        for (const side of nearest === null ? [] : [
            nearest,
            ...[
                0,
                1,
                2,
                3
            ].filter((d)=>d !== nearest)
        ]){
            const edge = edgeOf(pick.target, side);
            if (edge !== NO_CELL && world.edges.has(edge)) return {
                tries: [
                    {
                        type: 'eraseEdge',
                        edge
                    }
                ],
                at: pick.target
            };
        }
    }
    return nothing();
}
export function lineCells(from, to) {
    const y = keyY(from);
    let x = keyX(from), z = keyZ(from);
    const x1 = keyX(to), z1 = keyZ(to);
    const nx = Math.abs(x1 - x), nz = Math.abs(z1 - z);
    const sx = Math.sign(x1 - x), sz = Math.sign(z1 - z);
    const out = [];
    for(let ix = 0, iz = 0; ix < nx || iz < nz;){
        if (iz >= nz || ix < nx && (0.5 + ix) / nx <= (0.5 + iz) / nz) {
            x += sx;
            ix++;
        } else {
            z += sz;
            iz++;
        }
        out.push(key(x, y, z));
    }
    return out;
}
