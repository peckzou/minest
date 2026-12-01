import { definePart } from '../../../gen/api.js';
import { emptyMesh } from '../../../gen/mesh.js';
export default definePart({
    actor: 'window-light',
    build: ()=>({
            mesh: emptyMesh()
        })
});
