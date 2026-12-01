import { compose, rotationY, translation } from '../../core/mat4.js';
import { fxOf } from '../fx/fx.js';
import { flameMesh } from '../mischief/meshes.js';
import { place } from '../motion/pose.js';
import { lifeLow, phoneSized } from '../quality.js';
const HIDDEN = [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1
];
const SMOKE = {
    actor: 'puff',
    variant: 'mist'
};
export class Fires {
    stage;
    fires = [];
    time = 0;
    constructor(stage){
        this.stage = stage;
    }
    get count() {
        return this.fires.length;
    }
    get cap() {
        return phoneSized() || lifeLow() ? 5 : 14;
    }
    light(at, size, life, look) {
        if (this.fires.length >= this.cap) return;
        this.fires.push({
            at,
            size,
            age: 0,
            life,
            flame: this.stage.spawnMesh(flameMesh(look % 3), HIDDEN),
            puff: look * 0.37
        });
    }
    update(dt, cameraYaw) {
        this.time += dt;
        const turn = rotationY(cameraYaw * Math.PI / 180);
        this.fires = this.fires.filter((f)=>{
            f.age += dt;
            const at = f.at();
            if (!at || f.age > f.life) {
                f.flame.release();
                return false;
            }
            const k = Math.min(1, (f.life - f.age) / 4) * Math.min(1, f.age * 2.5);
            const s = f.size * (0.35 + 0.65 * k);
            f.flame.setMatrix(compose(translation(at[0], at[1], at[2]), turn, [
                s,
                0,
                0,
                0,
                0,
                s * (1.35 + 0.15 * Math.sin(this.time * 9 + f.puff * 5)),
                0,
                0,
                0,
                0,
                s,
                0,
                0,
                0,
                0,
                1
            ]));
            f.flame.setParams(1);
            f.flame.setVisible(k > 0.05);
            f.puff += dt * (0.8 + k);
            if (f.puff >= 1.4) {
                f.puff = 0;
                const [x, y, z] = at;
                fxOf(this.stage).play(SMOKE, 2.6, (t, m)=>{
                    const r = f.size * (0.6 + 1.6 * t);
                    place(x + t * 0.5, y + f.size + t * 1.4, z + t * 0.2, t, r, r, r, m);
                });
            }
            return true;
        });
    }
    release() {
        for (const f of this.fires)f.flame.release();
        this.fires = [];
    }
}
