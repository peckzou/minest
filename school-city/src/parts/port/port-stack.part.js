import { definePart } from '../../gen/api.js';
export default definePart({
    prop: 'port-stack',
    build (_item, ctx) {
        return {
            mesh: ctx.mesh().build()
        };
    }
});
