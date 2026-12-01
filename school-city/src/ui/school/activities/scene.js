import { setActLang } from '../../../school/i18n-en.js';
import { Celebration, createStage, onPointer, paintPaper, startLoop } from './ink.js';
let live = 0;
export function mountScene(host, height, label, ctx, make) {
    live++;
    setActLang(ctx.lang);
    let stage;
    try {
        stage = createStage(host, height, label);
    } catch (e) {
        if (--live === 0) setActLang('zh');
        throw e;
    }
    let dead = false;
    const party = new Celebration(()=>{
        if (!dead) ctx.onDone();
    }, ctx.reduceMotion);
    const api = {
        stage,
        ctx,
        win: (x, y)=>party.start(x, y),
        miss: ()=>ctx.onMiss(),
        get won () {
            return party.active;
        }
    };
    const scene = make(api);
    const stopLoop = startLoop(host, (dt, t)=>{
        const { c, w, h } = stage;
        paintPaper(c, w, h);
        scene.draw(c, w, h, dt, t);
        party.update(dt);
        party.draw(c);
    });
    const stopPointer = onPointer(stage.canvas, {
        down: (x, y)=>!party.active && scene.pointer.down(x, y),
        move: (x, y, d)=>{
            if (!party.active) scene.pointer.move(x, y, d);
        },
        up: (x, y)=>scene.pointer.up(x, y)
    });
    return {
        destroy () {
            if (dead) return;
            dead = true;
            if (--live === 0) setActLang('zh');
            stopLoop();
            stopPointer();
            stage.destroy();
        }
    };
}
