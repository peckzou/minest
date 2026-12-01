const registry = new WeakMap();
export function crittersOf(stage) {
    let m = registry.get(stage);
    if (!m) registry.set(stage, m = new Map());
    return m;
}
export function critterPose(stage, id, kind, x, y, z, heading, height, scale = 1) {
    const all = crittersOf(stage);
    let c = all.get(id);
    if (!c) all.set(id, c = {
        id,
        kind,
        x,
        y,
        z,
        heading,
        height,
        scale,
        quiet: 0,
        body: null,
        home: null,
        m: new Array(16).fill(0)
    });
    c.quiet = 0;
    c.x = x;
    c.y = y;
    c.z = z;
    c.heading = heading;
    c.height = height;
    c.scale = scale;
    return c.body ? c.m : null;
}
export function critterPoseOf(stage, id, kind, m, height) {
    const scale = Math.hypot(m[0], m[1], m[2]) || 1;
    return critterPose(stage, id, kind, m[12], m[13], m[14], Math.atan2(m[8], m[10]), height, scale);
}
