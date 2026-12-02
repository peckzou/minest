import { decorRefuses, occupied } from '../minest/decor.js';
import { phrase } from '../core/phrase.js';
import { createStagedResolver } from '../resolve/staged.js';
import { canRedo, canUndo, createHistory, pushHistory, redo, replacePresent, undo } from '../world/history.js';
import { islandOf } from '../terrain/land.js';
import { applyEdit, applyEdits, canApply } from '../world/world.js';
export function createGame(start, events) {
    let terrain = start.terrain;
    let resolver = createStagedResolver(terrain, start.resolve ?? {});
    let history = createHistory(start.world);
    let world = start.world;
    let shape;
    let batch = null;
    const show = (next, landed, more)=>{
        world = next;
        shape = resolver.update(world);
        if (more) events.show(shape, landed, more);
        else events.show(shape, landed);
        events.changed?.();
    };
    const may = (e)=>{
        const verdict = canApply(world, terrain, e);
        return verdict.ok && decorRefuses(e) ? {
            ok: false,
            reason: phrase('something from the backpack stands there', {})
        } : verdict;
    };
    const occupiedHere = ()=>occupied.size > 0;
    const closeBatch = ()=>{
        if (batch === null) return;
        batch = null;
        if (world !== history.present) {
            history = pushHistory(history, world);
            events.changed?.();
        }
    };
    const step = (next)=>{
        if (next === history) return false;
        history = next;
        show(history.present, null);
        return true;
    };
    shape = resolver.update(world);
    events.show(shape, null);
    events.changed?.();
    return {
        get world () {
            return world;
        },
        get terrain () {
            return islandOf(world, terrain);
        },
        get shape () {
            return shape;
        },
        can: (e)=>may(e),
        edit (e) {
            const verdict = may(e);
            if (!verdict.ok) return verdict;
            const next = applyEdit(world, terrain, e);
            if (batch === null) history = pushHistory(history, next);
            show(next, e);
            return verdict;
        },
        editAll (edits) {
            const { world: next, applied: n } = applyEdits(world, terrain, occupiedHere() ? edits.filter((e)=>!decorRefuses(e)) : edits);
            if (n === 0) return 0;
            if (batch === null) history = pushHistory(history, next);
            show(next, null);
            return n;
        },
        editRun (edits) {
            let next = world;
            const done = [];
            for (const e of edits){
                if (!canApply(next, terrain, e).ok || decorRefuses(e)) continue;
                next = applyEdit(next, terrain, e);
                done.push(e);
            }
            if (done.length === 0) return 0;
            if (batch === null) history = pushHistory(history, next);
            show(next, done[0], done.slice(1));
            return done.length;
        },
        begin () {
            closeBatch();
            batch = world;
        },
        end: closeBatch,
        get batching () {
            return batch !== null;
        },
        abort () {
            if (batch === null) return false;
            const before = batch;
            batch = null;
            if (world !== before) show(before, null);
            else events.changed?.();
            return true;
        },
        amend (edits) {
            const { world: next, applied: n } = applyEdits(world, terrain, edits);
            if (n === 0) return 0;
            if (batch === null) history = replacePresent(history, next);
            show(next, null);
            return n;
        },
        get canUndo () {
            return batch === null && canUndo(history);
        },
        get canRedo () {
            return batch === null && canRedo(history);
        },
        undo: ()=>batch === null && canUndo(history) && step(undo(history)),
        redo: ()=>batch === null && canRedo(history) && step(redo(history)),
        preview: (w)=>resolver.preview(w),
        poll: ()=>resolver.poll(),
        restart (next) {
            batch = null;
            terrain = next.terrain;
            resolver = createStagedResolver(terrain, next.resolve ?? {});
            history = createHistory(next.world);
            show(next.world, null);
        },
        refresh () {
            show(world, null);
        }
    };
}
