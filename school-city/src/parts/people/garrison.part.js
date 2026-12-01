import { definePart } from '../../gen/api.js';
export const garrison = definePart({
    actor: 'garrison',
    build (_item, ctx) {
        return {
            mesh: ctx.mesh().build(),
            animated: true
        };
    }
});
export const rider = definePart({
    actor: 'rider',
    build (_item, ctx) {
        return {
            mesh: ctx.mesh().build(),
            animated: true
        };
    }
});
