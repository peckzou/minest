export const HISTORY_LIMIT = 200;
export function createHistory(w) {
    return {
        past: [],
        present: w,
        future: []
    };
}
export function pushHistory(h, w) {
    if (w === h.present) return h;
    const past = [
        ...h.past,
        h.present
    ];
    if (past.length > HISTORY_LIMIT) past.shift();
    return {
        past,
        present: w,
        future: []
    };
}
export function canUndo(h) {
    return h.past.length > 0;
}
export function canRedo(h) {
    return h.future.length > 0;
}
export function undo(h) {
    if (!canUndo(h)) return h;
    return {
        past: h.past.slice(0, -1),
        present: h.past[h.past.length - 1],
        future: [
            h.present,
            ...h.future
        ]
    };
}
export function redo(h) {
    if (!canRedo(h)) return h;
    return {
        past: [
            ...h.past,
            h.present
        ],
        present: h.future[0],
        future: h.future.slice(1)
    };
}
export function replacePresent(h, w) {
    if (w === h.present) return h;
    return {
        past: h.past,
        present: w,
        future: []
    };
}
