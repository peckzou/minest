import { INPUT } from '../style/input.js';
import { createGestures } from './gestures.js';
export function attachPointer(canvas, sink) {
    const gestures = createGestures(sink);
    const off = [];
    const on = (target, type, fn, opts)=>{
        target.addEventListener(type, fn, opts);
        off.push(()=>target.removeEventListener(type, fn, opts));
    };
    const sample = (e)=>{
        const r = canvas.getBoundingClientRect();
        return {
            id: e.pointerId,
            type: e.pointerType === 'mouse' ? 'mouse' : 'touch',
            x: e.clientX - r.left,
            y: e.clientY - r.top,
            button: e.button === 0 && e.ctrlKey && e.pointerType === 'mouse' ? 2 : e.button,
            shift: e.shiftKey,
            t: e.timeStamp
        };
    };
    on(canvas, 'pointerdown', (e)=>{
        if (e.pointerType === 'mouse') e.preventDefault();
        try {
            canvas.setPointerCapture(e.pointerId);
        } catch  {}
        gestures.down(sample(e));
    });
    on(canvas, 'pointermove', (e)=>gestures.move(sample(e)));
    on(canvas, 'pointerup', (e)=>gestures.up(sample(e)));
    on(canvas, 'pointercancel', (e)=>gestures.cancel(sample(e)));
    on(canvas, 'pointerleave', (e)=>{
        if (e.pointerType === 'mouse') gestures.leave();
    });
    on(canvas, 'contextmenu', (e)=>e.preventDefault());
    on(window, 'blur', ()=>gestures.reset());
    on(canvas, 'wheel', (e)=>{
        e.preventDefault();
        const r = canvas.getBoundingClientRect();
        const pixels = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * r.height : e.deltaY;
        const x = e.clientX - r.left, y = e.clientY - r.top;
        if (!e.ctrlKey && !e.metaKey && sink.scroll?.(pixels, e.deltaMode !== 0, x, y)) return;
        const rate = e.ctrlKey ? INPUT.pinchZoom : INPUT.wheelZoom;
        sink.zoom(Math.exp(-pixels * rate), x, y);
    }, {
        passive: false
    });
    let lastScale = 1;
    on(canvas, 'gesturestart', (e)=>{
        e.preventDefault();
        lastScale = e.scale;
    });
    on(canvas, 'gesturechange', (e)=>{
        e.preventDefault();
        if (!(e.scale > 0) || !(lastScale > 0)) return;
        const r = canvas.getBoundingClientRect();
        if (!('ontouchstart' in window)) sink.zoom(e.scale / lastScale, e.clientX - r.left, e.clientY - r.top);
        lastScale = e.scale;
    });
    on(canvas, 'gestureend', (e)=>e.preventDefault());
    return ()=>{
        gestures.reset();
        for (const fn of off)fn();
    };
}
