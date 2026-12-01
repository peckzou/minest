import { CELL_H } from '../../core/grid.js';
export function rakeAt(g, len) {
    const t = Math.min(Math.max(g / len, 0), 1);
    const fall = len >= 2 ? 0.95 : 0.5;
    const deep = len >= 2 ? 0.95 : 0.6;
    const top = CELL_H - fall * t;
    return {
        top,
        bottom: top - (0.14 + deep * Math.pow(1 - t, 1.6))
    };
}
