export function identity() {
    return [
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
    ];
}
export function translation(x, y, z) {
    return [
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
        x,
        y,
        z,
        1
    ];
}
export function scaling(x, y = x, z = x) {
    return [
        x,
        0,
        0,
        0,
        0,
        y,
        0,
        0,
        0,
        0,
        z,
        0,
        0,
        0,
        0,
        1
    ];
}
export function rotationX(rad) {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [
        1,
        0,
        0,
        0,
        0,
        c,
        s,
        0,
        0,
        -s,
        c,
        0,
        0,
        0,
        0,
        1
    ];
}
export function rotationY(rad) {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [
        c,
        0,
        -s,
        0,
        0,
        1,
        0,
        0,
        s,
        0,
        c,
        0,
        0,
        0,
        0,
        1
    ];
}
export function rotationZ(rad) {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [
        c,
        s,
        0,
        0,
        -s,
        c,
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
    ];
}
export function multiply(a, b) {
    const out = new Array(16);
    for(let c = 0; c < 4; c++){
        for(let r = 0; r < 4; r++){
            out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
        }
    }
    return out;
}
export function compose(...ms) {
    let out = identity();
    for (const m of ms)out = multiply(out, m);
    return out;
}
export function frame(origin, xAxis, yAxis, zAxis) {
    return [
        xAxis[0],
        xAxis[1],
        xAxis[2],
        0,
        yAxis[0],
        yAxis[1],
        yAxis[2],
        0,
        zAxis[0],
        zAxis[1],
        zAxis[2],
        0,
        origin[0],
        origin[1],
        origin[2],
        1
    ];
}
export function transformPoint(m, p) {
    return [
        m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
        m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
        m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]
    ];
}
export function transformDir(m, d) {
    return [
        m[0] * d[0] + m[4] * d[1] + m[8] * d[2],
        m[1] * d[0] + m[5] * d[1] + m[9] * d[2],
        m[2] * d[0] + m[6] * d[1] + m[10] * d[2]
    ];
}
export function positionOf(m) {
    return [
        m[12],
        m[13],
        m[14]
    ];
}
export function det3(m) {
    return m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]);
}
export function invertAffine(m) {
    const a = m[0], b = m[1], c = m[2];
    const d = m[4], e = m[5], f = m[6];
    const g = m[8], h = m[9], i = m[10];
    const det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e);
    if (det === 0) throw new Error('invertAffine: singular matrix');
    const s = 1 / det;
    const r0 = (e * i - f * h) * s, r1 = (c * h - b * i) * s, r2 = (b * f - c * e) * s;
    const r4 = (f * g - d * i) * s, r5 = (a * i - c * g) * s, r6 = (c * d - a * f) * s;
    const r8 = (d * h - e * g) * s, r9 = (b * g - a * h) * s, r10 = (a * e - b * d) * s;
    const tx = m[12], ty = m[13], tz = m[14];
    return [
        r0,
        r1,
        r2,
        0,
        r4,
        r5,
        r6,
        0,
        r8,
        r9,
        r10,
        0,
        -(r0 * tx + r4 * ty + r8 * tz),
        -(r1 * tx + r5 * ty + r9 * tz),
        -(r2 * tx + r6 * ty + r10 * tz),
        1
    ];
}
