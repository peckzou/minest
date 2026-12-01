export const CHEAP = 12;
export const REST = 3;
export const APART = 800;
const HITCH = 25;
export const LONGEST = 1600;
export function createPace() {
    let cost = 0;
    let waiting = false;
    let urgent = false;
    let frames = 0;
    let last = -Infinity;
    let since = null;
    return {
        get cost () {
            return cost;
        },
        shown () {
            waiting = true;
            frames = 0;
        },
        reset () {
            urgent = true;
        },
        due (now) {
            if (!waiting || urgent || cost < CHEAP) return true;
            frames++;
            since ??= now;
            if (now - since >= LONGEST) return true;
            return frames > 1 && now - last >= Math.max(cost * REST, cost > HITCH ? APART : 0);
        },
        done (now, took) {
            cost = took > cost ? took : cost + (took - cost) * 0.3;
            waiting = false;
            urgent = false;
            since = null;
            last = now;
        }
    };
}
