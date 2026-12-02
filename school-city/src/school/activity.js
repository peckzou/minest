export function isNum(v, min = -Infinity, max = Infinity) {
    return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
}
export function isStrings(v, min = 1) {
    return Array.isArray(v) && v.length >= min && v.every((x)=>typeof x === 'string' && x.length > 0);
}
