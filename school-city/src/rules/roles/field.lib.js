import { key, keyX, keyY, keyZ } from '../../core/grid.js';
export const FIELD_ROLES = [
    'basketball-court',
    'tennis-court',
    'football-pitch',
    'bowling-green',
    'croquet-lawn',
    'boules-court',
    'running-track',
    'kickabout-green'
];
export const COURT_MIN_CELLS = 3;
export const COURT_MIN_SHARE = 0.75;
export function courtFor(a, b) {
    if (a > b) [a, b] = [
        b,
        a
    ];
    if (a <= 0) return 'kickabout-green';
    if (a === 1) return b <= 2 ? 'kickabout-green' : b <= 4 ? 'boules-court' : 'running-track';
    if (a === 2) return b === 2 ? 'kickabout-green' : b === 3 ? 'basketball-court' : b <= 6 ? 'tennis-court' : 'running-track';
    if (a === 3) return b <= 4 ? 'basketball-court' : b <= 6 ? 'tennis-court' : 'football-pitch';
    if (a === 4) return b === 4 ? 'bowling-green' : b === 5 ? 'croquet-lawn' : 'football-pitch';
    return 'football-pitch';
}
export function largestRect(cells, usable = ()=>true) {
    if (cells.length === 0) return null;
    const y = keyY(cells[0]);
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const c of cells){
        minX = Math.min(minX, keyX(c));
        maxX = Math.max(maxX, keyX(c));
        minZ = Math.min(minZ, keyZ(c));
        maxZ = Math.max(maxZ, keyZ(c));
    }
    const W = maxX - minX + 1, D = maxZ - minZ + 1;
    const ok = new Uint8Array(W * D);
    const set = new Set(cells);
    for(let z = 0; z < D; z++){
        for(let x = 0; x < W; x++){
            const c = key(minX + x, y, minZ + z);
            ok[z * W + x] = set.has(c) && usable(c) ? 1 : 0;
        }
    }
    const h = new Int32Array(W);
    let best = null;
    let bestArea = 0, bestShort = 0;
    for(let z = 0; z < D; z++){
        for(let x = 0; x < W; x++)h[x] = ok[z * W + x] ? h[x] + 1 : 0;
        for(let x0 = 0; x0 < W; x0++){
            let height = Infinity;
            for(let x1 = x0; x1 < W; x1++){
                height = Math.min(height, h[x1]);
                if (height === 0) break;
                for(let hh = height; hh >= 1; hh--){
                    const w = x1 - x0 + 1, area = w * hh, short = Math.min(w, hh);
                    const z0 = minZ + z - hh + 1, X0 = minX + x0;
                    const better = area > bestArea || area === bestArea && (short > bestShort || short === bestShort && best !== null && (z0 < best.z0 || z0 === best.z0 && X0 < best.x0));
                    if (better) {
                        best = {
                            x0: X0,
                            z0,
                            w,
                            d: hh
                        };
                        bestArea = area;
                        bestShort = short;
                    }
                    if (area < bestArea && w * height < bestArea) break;
                }
            }
        }
    }
    return best;
}
export function readField(cells, usable = ()=>true) {
    const rect = largestRect(cells, usable);
    if (!rect) return {
        role: 'kickabout-green',
        rect: null,
        along: 0
    };
    const along = rect.w >= rect.d ? 0 : 1;
    const area = rect.w * rect.d;
    if (area < COURT_MIN_CELLS || area < cells.length * COURT_MIN_SHARE) return {
        role: 'kickabout-green',
        rect,
        along
    };
    return {
        role: courtFor(rect.w, rect.d),
        rect,
        along
    };
}
export function fieldCourtOf(plan, s, cellH) {
    const role = plan.roles.get(s.id)?.role;
    const f = (plan.featuresByStructure.get(s.id) ?? []).find((x)=>x.type === 'field-court');
    if (!role || !f || f.cell === undefined) return null;
    const p = f.params;
    return courtOf(role, {
        x0: p.x0,
        z0: p.z0,
        w: p.w,
        d: p.d
    }, p.along === 1 ? 1 : 0, keyY(f.cell), cellH, f.variant);
}
export const COURT_INSET = 0.13;
export const FIELD_LIFT = 0.015;
export function courtOf(role, rect, along, level, cellH, surface) {
    const L = along === 0 ? rect.w : rect.d, W = along === 0 ? rect.d : rect.w;
    return {
        role,
        cx: rect.x0 + rect.w / 2,
        cz: rect.z0 + rect.d / 2,
        y: level * cellH + FIELD_LIFT,
        ux: along === 0 ? 1 : 0,
        uz: along === 0 ? 0 : 1,
        hl: L / 2 - COURT_INSET,
        hw: W / 2 - COURT_INSET,
        rl: L / 2,
        rw: W / 2,
        rect,
        along,
        surface: surface ?? 'grass'
    };
}
export function courtPoint(c, u, v) {
    return [
        c.cx + c.ux * u + c.uz * v,
        c.cz + c.uz * u - c.ux * v
    ];
}
export function courtLocal(c, x, z) {
    const dx = x - c.cx, dz = z - c.cz;
    return [
        dx * c.ux + dz * c.uz,
        dx * c.uz - dz * c.ux
    ];
}
export function courtHeading(c, du, dv) {
    const dx = c.ux * du + c.uz * dv, dz = c.uz * du - c.ux * dv;
    return Math.atan2(dx, dz);
}
export function cellUnder(c, level, x, z) {
    return key(Math.floor(x), level, Math.floor(z));
}
export function hoopOf(c) {
    return {
        u: c.hl - 0.22,
        height: 0.74,
        post: c.hl + 0.05
    };
}
export function goalOf(c) {
    const small = c.hw < 1.4;
    return {
        u: c.hl,
        half: small ? 0.32 : 0.48,
        height: small ? 0.26 : 0.32
    };
}
export function tennisOf(c) {
    const doubles = c.hw > 1.1;
    return {
        singles: doubles ? c.hw * 0.78 : c.hw,
        net: 0.15,
        service: c.hl * 0.54
    };
}
