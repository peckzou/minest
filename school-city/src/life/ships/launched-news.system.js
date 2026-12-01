import { defineSystem } from '../api.js';
import { launchedOn } from '../town/chains/shipyard.js';
import { newsOf } from './news.js';
export default defineSystem({
    id: 'launched-news',
    order: 41,
    create: (ctx)=>({
            stage: ctx.stage
        }),
    update (st) {
        const fleet = launchedOn(st.stage);
        if (!fleet.length) return;
        const news = newsOf(st.stage);
        for (const l of fleet){
            if (!l.body) continue;
            news.ships.push({
                x: l.pose.x,
                z: l.pose.z,
                yaw: l.pose.yaw,
                stern: l.size.stern,
                bow: l.size.bow,
                halfBeam: l.size.halfBeam,
                speed: l.phase === 'sail' ? l.speed : 0
            });
        }
    }
});
