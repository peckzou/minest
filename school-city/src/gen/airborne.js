import { PATTERN } from './mesh.js';
export const AIRBORNE = 128;
export const MIST = 28;
export const airborne = (pattern)=>pattern | AIRBORNE;
export const isAirPattern = (pattern)=>pattern >= AIRBORNE || pattern === MIST || pattern === PATTERN.beam;
export function isAirMesh(mesh) {
    const p = mesh.pattern;
    if (p.length === 0) return false;
    for(let i = 0; i < p.length; i++)if (!isAirPattern(p[i])) return false;
    return true;
}
