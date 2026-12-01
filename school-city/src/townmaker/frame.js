import { SIZE_X, SIZE_Z } from '../core/grid.js';
export class Frame {
    ox;
    oz;
    r;
    constructor(ox, oz, r){
        this.ox = ox;
        this.oz = oz;
        this.r = r;
    }
    x(u, v) {
        switch(this.r){
            case 0:
                return this.ox + u;
            case 1:
                return this.ox - v;
            case 2:
                return this.ox - u;
            default:
                return this.ox + v;
        }
    }
    z(u, v) {
        switch(this.r){
            case 0:
                return this.oz + v;
            case 1:
                return this.oz + u;
            case 2:
                return this.oz - v;
            default:
                return this.oz - u;
        }
    }
    at(u, v) {
        return [
            this.x(u, v),
            this.z(u, v)
        ];
    }
    dir(d) {
        return d + this.r & 3;
    }
}
export function search(g, name, fit, opts = {}) {
    let best = null;
    const turns = opts.turns ?? [
        0,
        1,
        2,
        3
    ];
    const step = opts.step ?? 1;
    for(let oz = 0; oz < SIZE_Z; oz += step){
        for(let ox = 0; ox < SIZE_X; ox += step){
            for (const r of turns){
                const f = new Frame(ox, oz, r);
                const got = fit(f);
                if (!got) continue;
                const score = got.score + g.rand(name, ox, oz, r) * 0.5;
                if (!best || score < best.score) best = {
                    frame: f,
                    score,
                    data: got.data
                };
            }
        }
    }
    return best;
}
