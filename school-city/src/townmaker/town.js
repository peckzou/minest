import { CLAIM } from './grower.js';
export function startDistrict(town, name, x, z) {
    const d = {
        id: town.districts.length + 1,
        name,
        x,
        z,
        ways: []
    };
    town.districts.push(d);
    town.g.district = d.id;
    return d;
}
export function fromSquare(town, x, z) {
    const [cx, cz] = town.square ? [
        town.square.x,
        town.square.z
    ] : town.site.centre;
    return Math.abs(x - cx) + Math.abs(z - cz);
}
function worldRect(f, u0, v0, u1, v1) {
    const xa = f.x(u0, v0), xb = f.x(u1, v1), za = f.z(u0, v0), zb = f.z(u1, v1);
    return [
        Math.min(xa, xb),
        Math.min(za, zb),
        Math.max(xa, xb),
        Math.max(za, zb)
    ];
}
export function rectFree(g, f, u0, v0, u1, v1, bits = 0xff) {
    const [x0, z0, x1, z1] = worldRect(f, u0, v0, u1, v1);
    return g.blockedIn(x0, z0, x1, z1, bits) === 0;
}
export function fits(g, f, u0, v0, u1, v1, margin = 1) {
    if (!rectFree(g, f, u0, v0, u1, v1)) return false;
    if (margin === 0) return true;
    const [x0, z0, x1, z1] = worldRect(f, u0 - margin, v0 - margin, u1 + margin, v1 + margin);
    return g.blockedIn(x0, z0, x1, z1, CLAIM.built | CLAIM.keep, false) === 0;
}
export function rectFlat(g, f, u0, v0, u1, v1) {
    const [x0, z0, x1, z1] = worldRect(f, u0, v0, u1, v1);
    return g.flatIn(x0, z0, x1, z1);
}
export function rectRange(g, f, u0, v0, u1, v1) {
    let lo = 99, hi = 0;
    for(let v = v0; v <= v1; v++){
        for(let u = u0; u <= u1; u++){
            const h = g.h(f.x(u, v), f.z(u, v));
            lo = Math.min(lo, h);
            hi = Math.max(hi, h);
        }
    }
    return [
        lo,
        hi
    ];
}
export function claimRect(g, f, u0, v0, u1, v1, bits) {
    for(let v = v0; v <= v1; v++)for(let u = u0; u <= u1; u++)g.mark(f.x(u, v), f.z(u, v), bits);
}
export class Local {
    g;
    f;
    constructor(g, f){
        this.g = g;
        this.f = f;
    }
    x(u, v) {
        return this.f.x(u, v);
    }
    z(u, v) {
        return this.f.z(u, v);
    }
    h(u, v) {
        return this.g.h(this.f.x(u, v), this.f.z(u, v));
    }
    top(u, v) {
        return this.g.top(this.f.x(u, v), this.f.z(u, v));
    }
    put(kind, u, y, v, color = 'auto') {
        return this.g.put(kind, this.f.x(u, v), y, this.f.z(u, v), color);
    }
    stack(kind, u, v, floors, color = 'auto') {
        return this.g.stack(kind, this.f.x(u, v), this.f.z(u, v), floors, color);
    }
    floor(kind, u, v, y) {
        return this.g.floor(kind, this.f.x(u, v), this.f.z(u, v), y);
    }
    edge(u, y, v, d, kind) {
        return this.g.edgePiece(this.f.x(u, v), y, this.f.z(u, v), this.f.dir(d), kind);
    }
    mark(u, v, bits) {
        this.g.mark(this.f.x(u, v), this.f.z(u, v), bits);
    }
    claim(u0, v0, u1, v1, bits) {
        claimRect(this.g, this.f, u0, v0, u1, v1, bits);
    }
    color(kind, cells, salt) {
        return this.g.colorFor(kind, cells.map(([u, y, v])=>[
                this.f.x(u, v),
                y,
                this.f.z(u, v)
            ]), `${salt}@${this.f.ox},${this.f.oz}`);
    }
    house(u0, v0, u1, v1, floors, salt, kind = 'house') {
        const cells = [];
        for(let v = v0; v <= v1; v++)for(let u = u0; u <= u1; u++)for(let f = 0; f < floors; f++)cells.push([
            u,
            this.top(u, v) + f,
            v
        ]);
        const color = this.color(kind, cells, salt);
        for(let f = 0; f < floors; f++){
            for(let v = v0; v <= v1; v++)for(let u = u0; u <= u1; u++)this.put(kind, u, this.h(u, v) + f, v, color);
        }
        return color;
    }
    way(d, u, v) {
        d.ways.push([
            this.f.x(u, v),
            this.f.z(u, v)
        ]);
    }
    free(u, v) {
        return this.g.free(this.f.x(u, v), this.f.z(u, v));
    }
}
export { CLAIM };
export function chebFromSquare(town, f, u0, v0, u1, v1) {
    if (!town.square) return 99;
    let best = 99;
    for (const [u, v] of [
        [
            u0,
            v0
        ],
        [
            u1,
            v0
        ],
        [
            u0,
            v1
        ],
        [
            u1,
            v1
        ]
    ]){
        best = Math.min(best, Math.max(Math.abs(f.x(u, v) - town.square.x), Math.abs(f.z(u, v) - town.square.z)));
    }
    return best;
}
