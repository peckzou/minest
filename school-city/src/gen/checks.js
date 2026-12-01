import { triangleCount } from './mesh.js';
export function validateMesh(mesh) {
    const problems = [];
    const n = mesh.position.length / 3;
    if (!Number.isInteger(n / 3)) problems.push(`position holds ${mesh.position.length} numbers, not whole triangles`);
    const want = [
        [
            'normal',
            mesh.normal.length,
            n * 3
        ],
        [
            'color',
            mesh.color.length,
            n * 3
        ],
        [
            'pattern',
            mesh.pattern.length,
            n
        ],
        [
            'inkId',
            mesh.inkId.length,
            n
        ],
        [
            'edge',
            mesh.edge.length,
            n
        ],
        [
            'sway',
            mesh.sway.length,
            n
        ]
    ];
    for (const [name, got, expected] of want)if (got !== expected) problems.push(`${name} has ${got} entries, expected ${expected}`);
    let badPos = 0, badNormal = 0, zeroInk = 0;
    for(let i = 0; i < mesh.position.length; i++)if (!Number.isFinite(mesh.position[i])) badPos++;
    for(let v = 0; v < mesh.normal.length / 3; v++){
        const len = Math.hypot(mesh.normal[v * 3], mesh.normal[v * 3 + 1], mesh.normal[v * 3 + 2]);
        if (!(Math.abs(len - 1) < 1e-3)) badNormal++;
    }
    for(let v = 0; v < mesh.inkId.length; v++)if (mesh.inkId[v] === 0) zeroInk++;
    if (badPos) problems.push(`${badPos} position values are not finite`);
    if (badNormal) problems.push(`${badNormal} normals are not unit length`);
    if (zeroInk) problems.push(`${zeroInk} vertices have ink id 0`);
    return problems;
}
export function findDuplicateFaces(mesh, precision = 1e-4) {
    const p = mesh.position;
    const q = (v)=>Math.round(v / precision);
    const corner = (v)=>`${q(p[v * 3])},${q(p[v * 3 + 1])},${q(p[v * 3 + 2])}`;
    const tris = p.length / 9;
    const triSeen = new Map();
    const quadSeen = new Map();
    let pairs = 0;
    const note = (seen, k)=>{
        const n = seen.get(k) ?? 0;
        seen.set(k, n + 1);
        return n > 0;
    };
    for(let t = 0; t < tris; t++){
        const a = [
            corner(t * 3),
            corner(t * 3 + 1),
            corner(t * 3 + 2)
        ];
        const triDup = note(triSeen, [
            ...a
        ].sort().join('|'));
        let quadDup = false;
        if (t % 2 === 0 && t + 1 < tris) {
            const all = new Set([
                ...a,
                corner(t * 3 + 3),
                corner(t * 3 + 4),
                corner(t * 3 + 5)
            ]);
            const n = mesh.normal;
            const dot = n[t * 9] * n[t * 9 + 9] + n[t * 9 + 1] * n[t * 9 + 10] + n[t * 9 + 2] * n[t * 9 + 11];
            if (all.size === 4 && Math.abs(dot) > 0.999) quadDup = note(quadSeen, [
                ...all
            ].sort().join('|'));
        }
        if (triDup) pairs++;
        else if (quadDup) pairs += 2;
    }
    return pairs;
}
export function inkGroups(mesh) {
    const groups = new Map();
    for(let v = 0; v < mesh.inkId.length; v += 3)groups.set(mesh.inkId[v], (groups.get(mesh.inkId[v]) ?? 0) + 1);
    return groups;
}
export { triangleCount };
