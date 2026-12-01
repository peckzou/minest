import { BIRDS } from '../../style/birds.js';
import { defineSystem } from '../api.js';
import { scaresOf } from './scare.js';
export default defineSystem({
    id: 'birds.scare',
    order: -50,
    create (ctx) {
        const table = scaresOf(ctx.stage);
        const now = ()=>ctx.signals.time.seconds;
        return {
            table,
            off: [
                ctx.signals.on('blockLanded', (cell)=>table.add(cell, BIRDS.scareRadius, false, now())),
                ctx.signals.on('personPassed', (cell)=>table.add(cell, BIRDS.personRadius, true, now()))
            ]
        };
    },
    sync (state, next) {
        if (next.dressing) state.table.towns++;
    },
    update (state, _dt, signals) {
        state.table.expire(signals.time.seconds);
    },
    dispose (state) {
        for (const off of state.off)off();
        state.table.clear();
    }
});
