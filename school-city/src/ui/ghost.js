import { columnIndex, keyX, keyZ, NO_CELL } from '../core/grid.js';
import { applyEdit, applyEdits } from '../world/world.js';
const isPlacement = (e)=>e.type === 'placeBlock' || e.type === 'placeFloor' || e.type === 'placeEdge';
export function changedAutos(world, now, next) {
    const out = [];
    for (const [cell, block] of world.blocks){
        if (block.kind !== 'auto') continue;
        const after = next.kinds.get(cell);
        if (after !== undefined && after !== now.kinds.get(cell)) out.push(cell);
    }
    return out;
}
export function joinedCells(world, preview, edits, ids) {
    if (!edits.some((e)=>e.type === 'placeBlock')) return [];
    const out = [];
    for (const id of ids){
        const s = preview.structures.get(id);
        if (!s) continue;
        for (const c of s.cells)if (world.blocks.has(c)) out.push(c);
    }
    return out;
}
const withShimmer = (cells)=>cells.length > 0 ? {
        shimmer: cells
    } : {};
export function ghostFor(plan, host) {
    const steps = plan.steps && plan.steps.length > 1 ? plan.steps : null;
    const placing = (steps ?? plan.tries).some(isPlacement) || plan.refusal !== undefined;
    if (!placing) return null;
    const first = plan.tries.find((e)=>host.can(e).ok);
    if (!first) return plan.at === NO_CELL ? null : {
        plan: host.shape,
        show: [],
        refuse: plan.at
    };
    const edit = steps ? steps.findLast(isPlacement) : first;
    const preview = host.preview(steps ? applyEdits(host.world, host.terrain, steps).world : applyEdit(host.world, host.terrain, edit));
    let id;
    if (edit.type === 'placeBlock') id = preview.structureAt.get(edit.cell);
    else if (edit.type === 'placeFloor') id = preview.floorAt.get(edit.cell);
    else if (edit.type === 'placeEdge') id = preview.edgeAt.get(edit.edge);
    const show = id === undefined ? [] : [
        id
    ];
    const shimmer = [
        ...new Set([
            ...changedAutos(host.world, host.shape, preview),
            ...joinedCells(host.world, preview, [
                edit
            ], show)
        ])
    ];
    return {
        plan: preview,
        show,
        ...withShimmer(shimmer)
    };
}
export function structuresOf(edits, plan) {
    const out = new Set();
    for (const e of edits){
        let id;
        if (e.type === 'placeBlock') id = plan.structureAt.get(e.cell);
        else if (e.type === 'placeFloor') id = plan.floorAt.get(e.cell);
        else if (e.type === 'placeEdge') id = plan.edgeAt.get(e.edge);
        if (id !== undefined) out.add(id);
    }
    return [
        ...out
    ];
}
export function ghostForLand(plan, host) {
    const edit = plan.tries.find((e)=>e.type === 'land');
    if (!edit || edit.type !== 'land') return null;
    if (!host.can(edit).ok) return plan.at === NO_CELL ? null : {
        plan: host.shape,
        show: [],
        refuse: plan.at
    };
    let after = applyEdit(host.world, host.terrain, edit);
    for (const e of plan.steps?.slice(1) ?? [])after = applyEdit(after, host.terrain, e);
    const preview = host.preview(after);
    const moved = new Set([
        ...edit.up,
        ...edit.down
    ]);
    const show = new Set();
    for (const [cell, id] of preview.structureAt)if (moved.has(columnIndex(keyX(cell), keyZ(cell))) && !host.world.blocks.has(cell)) show.add(id);
    return {
        plan: preview,
        show: [
            ...show
        ]
    };
}
export function ghostForRun(run, host) {
    if (run.edits.length === 0) return run.at === NO_CELL ? null : {
        plan: host.shape,
        show: [],
        refuse: run.at
    };
    const preview = host.preview(run.world);
    const show = structuresOf(run.edits, preview);
    const shimmer = [
        ...new Set([
            ...changedAutos(host.world, host.shape, preview),
            ...joinedCells(host.world, preview, run.edits, show)
        ])
    ];
    return {
        plan: preview,
        show,
        ...withShimmer(shimmer)
    };
}
export function createGhostPace() {
    let wanted = false;
    let carriedDressing = false;
    return {
        want: ()=>{
            wanted = true;
        },
        heavy: ()=>{
            carriedDressing = true;
        },
        frame (run) {
            const go = wanted && !carriedDressing;
            carriedDressing = false;
            if (!go) return;
            wanted = false;
            run();
        }
    };
}
