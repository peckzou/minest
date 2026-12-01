import { key } from '../../../src/core/grid.js';
export function quarters(target, zoom = 1.7) {
    return [
        {
            name: 'q-se',
            yaw: 45,
            pitch: 35,
            zoom,
            target
        },
        {
            name: 'q-ne',
            yaw: 135,
            pitch: 35,
            zoom,
            target
        },
        {
            name: 'q-nw',
            yaw: 225,
            pitch: 35,
            zoom,
            target
        },
        {
            name: 'q-sw',
            yaw: 315,
            pitch: 35,
            zoom,
            target
        },
        {
            name: 'dusk-se',
            yaw: 45,
            pitch: 35,
            zoom,
            target,
            time: 'dusk'
        },
        {
            name: 'dusk-nw',
            yaw: 225,
            pitch: 35,
            zoom,
            target,
            time: 'dusk'
        }
    ];
}
export function close(name, x, y, z, yaw = 45, zoom = 4.5, pitch = 30) {
    return {
        name,
        yaw,
        pitch,
        zoom,
        target: [
            x + 0.5,
            y,
            z + 0.5
        ]
    };
}
export function road(b, ...points) {
    let [x, z] = points[0];
    const lay = ()=>{
        if (!b.world.floors.has(key(x, b.floorLevel(x, z), z))) b.path(x, z);
    };
    lay();
    for (const [tx, tz] of points.slice(1)){
        while(x !== tx){
            x += Math.sign(tx - x);
            lay();
        }
        while(z !== tz){
            z += Math.sign(tz - z);
            lay();
        }
    }
}
export function lcg(seed) {
    let s = seed >>> 0;
    return ()=>{
        s = Math.imul(s, 1664525) + 1013904223 >>> 0;
        return s / 0x100000000;
    };
}
