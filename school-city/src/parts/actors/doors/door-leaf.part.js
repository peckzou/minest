import { definePart } from '../../../gen/api.js';
import { towerLeaf, towerLeafColor } from '../../monuments/openings.js';
import { PALETTE } from '../../../style/palette.js';
import { doubleLeaf, doubleLeafOutline, hatchFrame, hatchLid, houseLeaf, houseLeafOutline, leafBody, shopLeaf, shopLeafOutline, towerLeafOutline, wallInSocket } from '../../openings/door-leaf.js';
import { personaOf } from '../../openings/lib.js';
export default definePart({
    actor: 'door-leaf',
    build (item, ctx) {
        const b = ctx.mesh();
        const variant = item.variant ?? 'plain';
        const kind = variant === 'double-right' ? 'double' : variant;
        const steps = Math.max(0, Math.round(item.params?.steps ?? 0));
        const structure = item.home === undefined ? undefined : ctx.plan.structures.get(item.home);
        const persona = ()=>personaOf({
                ...ctx,
                structure
            });
        if (kind === 'hatch') {
            if (item.params?.frame === 1) hatchFrame(b, PALETTE.trunk, true);
            else b.at(item.params?.derived === 1 ? [
                1,
                0,
                0,
                0,
                0,
                1,
                0,
                0,
                0,
                0,
                1,
                0,
                0,
                0,
                0,
                1
            ] : wallInSocket('hatch', 0), ()=>hatchLid(b));
            return {
                mesh: b.build(),
                animated: true
            };
        }
        b.at(wallInSocket(kind, steps), ()=>{
            switch(variant){
                case 'shop':
                    {
                        const accent = persona().accent;
                        shopLeaf(b, accent);
                        leafBody(b, shopLeafOutline(), accent);
                        break;
                    }
                case 'double':
                case 'double-right':
                    {
                        const side = variant === 'double' ? -1 : 1;
                        doubleLeaf(b, side === -1 ? 'left' : 'right');
                        leafBody(b, doubleLeafOutline(side), PALETTE.wood, 0.054);
                        break;
                    }
                case 'tower':
                    {
                        const color = towerLeafColor(structure?.kind ?? 'tower', structure?.seed ?? 0);
                        towerLeaf(b, color);
                        leafBody(b, towerLeafOutline(), color, 0.05);
                        break;
                    }
                default:
                    {
                        const p = persona();
                        const look = variant === 'deck' ? 'glazed' : p.door;
                        houseLeaf(b, look, p.accent);
                        leafBody(b, houseLeafOutline(look), p.accent);
                    }
            }
        });
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
