import { saveTown } from '../world/save.js';
export const AUTOSAVE_MS = 500;
export function createAutosave(opts) {
    const setTimer = opts.setTimer ?? ((fn, ms)=>setTimeout(fn, ms));
    const clearTimer = opts.clearTimer ?? ((h)=>clearTimeout(h));
    let timer = null;
    let failed = false;
    const save = ()=>{
        timer = null;
        if (!api.enabled) return;
        if ((opts.write ? opts.write(opts.world()) : saveTown(opts.storage, opts.world())) || failed) return;
        failed = true;
        opts.onFail();
    };
    const api = {
        enabled: true,
        get failed () {
            return failed;
        },
        schedule () {
            if (!api.enabled) return;
            if (timer !== null) clearTimer(timer);
            timer = setTimer(save, opts.delay ?? AUTOSAVE_MS);
        },
        flush () {
            if (timer === null) return;
            clearTimer(timer);
            save();
        }
    };
    return api;
}
