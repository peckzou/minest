const doors = new WeakMap();
const crowds = new WeakMap();
const bodies = new WeakMap();
export function doorTableOf(stage) {
    return doors.get(stage) ?? null;
}
export function setDoorTable(stage, table) {
    if (table) doors.set(stage, table);
    else doors.delete(stage);
}
export function crowdOf(stage) {
    return crowds.get(stage) ?? null;
}
export function setCrowd(stage, crowd) {
    if (crowd) crowds.set(stage, crowd);
    else crowds.delete(stage);
}
export function obstaclesOf(stage) {
    return bodies.get(stage)?.() ?? [];
}
export function setObstacles(stage, list) {
    if (list) bodies.set(stage, list);
    else bodies.delete(stage);
}
