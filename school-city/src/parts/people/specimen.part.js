import { compose, rotationX, rotationY, scaling, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import cat from '../actors/small/cat.part.js';
import chicken, { sheep } from '../actors/small/animals.part.js';
import pigeon from '../actors/birds/pigeon.part.js';
import gull from '../actors/birds/gull.part.js';
import { DOG_POSES, dogMesh } from './dog.js';
import { bubbleMesh } from './extras.js';
import { restingMesh } from './loads.js';
import { cloudMesh, dazeStarMesh, popMesh, swearMesh } from './scuffle-art.js';
import { SCUFFLE } from '../../style/town-life.js';
const ANIMALS = [
    [
        cat,
        0
    ],
    [
        cat,
        1
    ],
    [
        cat,
        2
    ],
    [
        chicken,
        0
    ],
    [
        chicken,
        1
    ],
    [
        sheep,
        0
    ],
    [
        pigeon,
        0
    ],
    [
        gull,
        0
    ]
];
const POPS = [
    'fist',
    'shoe',
    'hat',
    'star'
];
const LOADS = [
    'basket',
    'bouquet',
    'lantern',
    'loaf',
    'fishes',
    'sack',
    'barrel',
    'petals',
    'bucket',
    'crate'
];
export default definePart({
    actor: 'specimen',
    build (item, ctx) {
        const n = Math.max(0, Math.round(item.params?.n ?? 0));
        const deg = Math.PI / 180;
        const face = compose(rotationY((item.params?.yaw ?? 45) * deg), rotationX(-(item.params?.pitch ?? 35) * deg));
        let mesh;
        let m = compose();
        switch(item.variant){
            case 'cloud':
                mesh = cloudMesh(n % 3, SCUFFLE.cloudR, SCUFFLE.cloudH);
                break;
            case 'swear':
                mesh = swearMesh(n % 4);
                m = compose(face, scaling(1.35));
                break;
            case 'chat':
                mesh = bubbleMesh();
                m = face;
                break;
            case 'pop':
                mesh = popMesh(POPS[n % POPS.length]);
                m = compose(translation(0, 0.15, 0), rotationY((item.params?.yaw ?? 45) * deg), scaling(1.7));
                break;
            case 'daze':
                mesh = dazeStarMesh();
                m = scaling(1.5);
                break;
            case 'dog':
                mesh = dogMesh(DOG_POSES[n % DOG_POSES.length], Math.floor(n / DOG_POSES.length));
                m = scaling(1.35);
                break;
            case 'animal':
                {
                    const [part, look] = ANIMALS[n % ANIMALS.length];
                    mesh = part.build({
                        ...item,
                        type: 'x',
                        variant: undefined,
                        params: {
                            look,
                            hold: 0
                        }
                    }, ctx).mesh;
                    m = scaling(1);
                    break;
                }
            default:
                mesh = restingMesh(LOADS[n % LOADS.length]);
                break;
        }
        const b = ctx.mesh();
        b.add(mesh, m);
        return {
            mesh: b.build()
        };
    }
});
