export const STICK = {
    radius: 52,
    dead: 0.12,
    left: 0.5,
    below: 0.4
};
export function createThumbs() {
    let holds = null;
    let looks = null;
    let base = null;
    let thumb = null;
    let last = {
        x: 0,
        y: 0
    };
    let stick = {
        x: 0,
        y: 0
    };
    const letGo = ()=>{
        holds = null;
        base = thumb = null;
        stick = {
            x: 0,
            y: 0
        };
    };
    const push = (x, y)=>{
        let dx = x - base.x, dy = y - base.y;
        const d = Math.hypot(dx, dy);
        if (d > STICK.radius) {
            const k = STICK.radius / d;
            base = {
                x: x - dx * k,
                y: y - dy * k
            };
            dx *= k;
            dy *= k;
        }
        thumb = {
            x,
            y
        };
        const far = Math.min(1, d / STICK.radius);
        const much = far <= STICK.dead ? 0 : (far - STICK.dead) / (1 - STICK.dead);
        const len = Math.hypot(dx, dy) || 1;
        stick = much === 0 ? {
            x: 0,
            y: 0
        } : {
            x: dx / len * much,
            y: -dy / len * much
        };
    };
    const up = (id)=>{
        if (id === holds) letGo();
        if (id === looks) looks = null;
    };
    return {
        get stick () {
            return stick;
        },
        get base () {
            return base;
        },
        get thumb () {
            return thumb;
        },
        down (id, x, y, w, h) {
            up(id);
            if (holds === null && x < w * STICK.left && y > h * STICK.below) {
                holds = id;
                base = {
                    x,
                    y
                };
                thumb = {
                    x,
                    y
                };
                return 'stick';
            }
            if (looks !== null) return null;
            looks = id;
            last = {
                x,
                y
            };
            return 'look';
        },
        move (id, x, y) {
            if (id === holds) push(x, y);
            if (id !== looks) return null;
            const by = {
                dx: x - last.x,
                dy: y - last.y
            };
            last = {
                x,
                y
            };
            return by;
        },
        up,
        reset () {
            letGo();
            looks = null;
        }
    };
}
