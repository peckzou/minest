const queues = new WeakMap();
export function celebrate(stage, c) {
    let q = queues.get(stage);
    if (!q) queues.set(stage, q = []);
    if (q.length < 4) q.push(c);
}
export function takeCelebrations(stage) {
    const q = queues.get(stage);
    if (!q || q.length === 0) return [];
    queues.delete(stage);
    return q;
}
