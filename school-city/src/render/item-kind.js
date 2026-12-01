import { isAirMesh } from '../gen/airborne.js';
import { SLOT_AIR, SLOT_GROUNDED } from './slots.js';
const SWINGS = new Set([
    'hanging-sign'
]);
const airMeshes = new WeakMap();
export function meshInAir(mesh) {
    let air = airMeshes.get(mesh);
    if (air === undefined) airMeshes.set(mesh, air = isAirMesh(mesh));
    return air;
}
export function itemKind(type, mesh) {
    return SWINGS.has(type) || meshInAir(mesh) ? SLOT_AIR : SLOT_GROUNDED;
}
