import { INPUT } from '../style/input.js';
const realTimers = {
    set: (fn, ms)=>setTimeout(fn, ms),
    clear: (handle)=>clearTimeout(handle)
};
export function createGestures(sink, scheduler = realTimers) {
    let mouse = 'idle';
    let mouseButton = 0;
    let startX = 0, startY = 0, lastX = 0, lastY = 0;
    let touch = 'idle';
    const fingers = new Map();
    let pressT = 0;
    let pressTimer = null;
    let lastCx = 0, lastCy = 0, lastSpread = 0;
    const setDragging = (on)=>sink.dragging?.(on);
    const cancelPress = ()=>{
        if (pressTimer !== null) scheduler.clear(pressTimer);
        pressTimer = null;
    };
    const twoFingers = ()=>{
        const [a, b] = [
            ...fingers.values()
        ];
        return {
            cx: (a.x + b.x) / 2,
            cy: (a.y + b.y) / 2,
            spread: Math.hypot(a.x - b.x, a.y - b.y)
        };
    };
    const touchDown = (p)=>{
        fingers.set(p.id, {
            x: p.x,
            y: p.y
        });
        if (fingers.size === 1 && touch === 'idle' && sink.grab?.(p.x, p.y)) {
            startX = lastX = p.x;
            startY = lastY = p.y;
            touch = 'run';
            return;
        }
        if (fingers.size === 1 && touch === 'idle') {
            touch = 'press';
            startX = lastX = p.x;
            startY = lastY = p.y;
            pressT = p.t;
            cancelPress();
            pressTimer = scheduler.set(()=>{
                pressTimer = null;
                if (touch !== 'press') return;
                touch = 'spent';
                sink.erase(startX, startY);
            }, INPUT.longPressMs);
            return;
        }
        cancelPress();
        if (touch === 'run') sink.runEnd();
        if (fingers.size === 2 && touch !== 'spent') {
            if (touch === 'orbit') setDragging(false);
            touch = 'two';
            const g = twoFingers();
            lastCx = g.cx;
            lastCy = g.cy;
            lastSpread = g.spread;
            setDragging(true);
            return;
        }
        if (touch === 'two' || touch === 'orbit') setDragging(false);
        touch = 'spent';
    };
    const touchMove = (p)=>{
        const finger = fingers.get(p.id);
        if (!finger) return;
        finger.x = p.x;
        finger.y = p.y;
        if (touch === 'run') {
            sink.runMove(p.x, p.y);
            return;
        }
        if (touch === 'press') {
            if (Math.hypot(p.x - startX, p.y - startY) <= INPUT.tapSlop) return;
            cancelPress();
            if (sink.dragPaints?.(startX, startY) && sink.runStart(startX, startY)) {
                touch = 'run';
                sink.runMove(p.x, p.y);
                return;
            }
            touch = 'orbit';
            lastX = p.x;
            lastY = p.y;
            setDragging(true);
            return;
        }
        if (touch === 'orbit') {
            sink.orbit(p.x - lastX, p.y - lastY);
            lastX = p.x;
            lastY = p.y;
            return;
        }
        if (touch === 'two' && fingers.size === 2) {
            const g = twoFingers();
            if (g.cx !== lastCx || g.cy !== lastCy) sink.pan(g.cx - lastCx, g.cy - lastCy);
            if (lastSpread > 0 && g.spread > 0 && g.spread !== lastSpread) sink.zoom(g.spread / lastSpread, g.cx, g.cy);
            lastCx = g.cx;
            lastCy = g.cy;
            lastSpread = g.spread;
        }
    };
    const touchUp = (p, cancelled)=>{
        if (!fingers.delete(p.id)) return;
        cancelPress();
        if (touch === 'press') {
            touch = 'idle';
            const quick = p.t - pressT <= INPUT.tapMs;
            const still = Math.hypot(p.x - startX, p.y - startY) <= INPUT.tapSlop;
            if (!cancelled && quick && still) sink.use(startX, startY);
            return;
        }
        if (touch === 'run') sink.runEnd();
        if (touch === 'orbit' || touch === 'two') setDragging(false);
        touch = fingers.size === 0 ? 'idle' : 'spent';
    };
    const mouseEnd = ()=>{
        if (mouse === 'orbit' || mouse === 'pan') setDragging(false);
        if (mouse === 'run') sink.runEnd();
        mouse = 'idle';
    };
    return {
        down (p) {
            if (p.type === 'touch') return touchDown(p);
            if (mouse !== 'idle') return;
            sink.hoverEnd();
            mouseButton = p.button;
            startX = lastX = p.x;
            startY = lastY = p.y;
            mouse = p.button === 0 && (p.shift && sink.runStart(p.x, p.y) || !p.shift && sink.grab?.(p.x, p.y)) ? 'run' : 'press';
        },
        move (p) {
            if (p.type === 'touch') return touchMove(p);
            if (mouse === 'idle') return sink.hover(p.x, p.y);
            if (mouse === 'run') return sink.runMove(p.x, p.y);
            if (mouse === 'press') {
                if (Math.hypot(p.x - startX, p.y - startY) <= INPUT.clickSlop) return;
                if (mouseButton === 0 && sink.dragPaints?.(startX, startY) && sink.runStart(startX, startY)) {
                    mouse = 'run';
                    sink.runMove(p.x, p.y);
                    return;
                }
                mouse = mouseButton === 0 ? 'orbit' : 'pan';
                setDragging(true);
            }
            const dx = p.x - lastX, dy = p.y - lastY;
            lastX = p.x;
            lastY = p.y;
            if (mouse === 'orbit') sink.orbit(dx, dy);
            else sink.pan(dx, dy);
        },
        up (p) {
            if (p.type === 'touch') return touchUp(p, false);
            if (mouse === 'idle' || p.button !== mouseButton) return;
            const clicked = mouse === 'press';
            mouseEnd();
            if (clicked) {
                if (mouseButton === 0) sink.use(startX, startY);
                else if (mouseButton === 2) sink.erase(startX, startY);
            }
            sink.hover(p.x, p.y);
        },
        cancel (p) {
            if (p.type === 'touch') return touchUp(p, true);
            mouseEnd();
        },
        leave () {
            if (mouse === 'idle') sink.hoverEnd();
        },
        reset () {
            cancelPress();
            if (touch === 'run') sink.runEnd();
            if (touch === 'orbit' || touch === 'two') setDragging(false);
            fingers.clear();
            touch = 'idle';
            mouseEnd();
            sink.hoverEnd();
        }
    };
}
