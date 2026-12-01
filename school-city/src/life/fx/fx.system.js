import { defineSystem } from '../api.js';
import { fxOf } from './fx.js';
export default defineSystem({
    id: 'fx',
    order: -100,
    create: (ctx)=>fxOf(ctx.stage),
    update (fx, dt) {
        fx.update(dt);
    },
    dispose (fx) {
        fx.dispose();
    }
});
