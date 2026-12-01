export function fill(line, vars, num = String) {
    if (!vars) return line;
    return line.replace(/\{(\w+)\}/g, (whole, name)=>{
        const v = vars[name];
        return v === undefined ? whole : typeof v === 'number' ? num(v) : v;
    });
}
const made = new Set();
export function phrase(line, vars) {
    made.add(line);
    return fill(line, vars);
}
export function phrased() {
    return made;
}
