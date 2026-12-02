import { CELL_H, keyX, keyY, keyZ } from '../core/grid.js';
import { INPUT } from '../style/input.js';
import { el } from './dom.js';
import { icon } from './icons.js';
import { pickCell } from './pick.js';
export function createMarkers(view) {
    const layer = el('div', {
        class: 'lc-markers',
        attrs: {
            'aria-hidden': 'true'
        }
    });
    const pool = [];
    let shown = [];
    let signature = '';
    let lastWorld = null;
    const place = (world, terrain)=>{
        const w = view.canvas.clientWidth, h = view.canvas.clientHeight;
        const found = [];
        for (const [cell, block] of world.blocks){
            if (block.kind !== 'auto') continue;
            const [x, y] = view.worldToScreen([
                keyX(cell) + 0.5,
                (keyY(cell) + 0.5) * CELL_H,
                keyZ(cell) + 0.5
            ]);
            if (x < -10 || y < -10 || x > w + 10 || y > h + 10) continue;
            found.push({
                cell,
                x,
                y,
                d: Math.hypot(x - w / 2, y - h / 2)
            });
        }
        if (found.length > INPUT.maxMarkers) found.sort((a, b)=>a.d - b.d);
        const visible = found.slice(0, INPUT.maxMarkers).filter((m)=>pickCell(view.screenToRay(m.x, m.y), world, terrain)?.cell === m.cell);
        while(pool.length < visible.length){
            const node = el('div', {
                class: 'lc-marker',
                html: icon('sparkle')
            });
            node.style.setProperty('--d', `${-(pool.length * 0.37 % 1.7).toFixed(2)}s`);
            pool.push(node);
            layer.append(node);
        }
        pool.forEach((node, i)=>{
            const m = visible[i];
            node.hidden = !m;
            if (m) node.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px)`;
        });
        shown = visible.map((m)=>m.cell);
    };
    return {
        el: layer,
        update (on, world, terrain) {
            if (!on) {
                if (signature !== '') {
                    signature = '';
                    shown = [];
                    for (const node of pool)node.hidden = true;
                }
                return;
            }
            const c = view.getCamera();
            const next = `${world.nextSeq}:${world.blocks.size}:${c.yaw}:${c.pitch}:${c.zoom}:${c.target.join(',')}:${view.canvas.clientWidth}x${view.canvas.clientHeight}`;
            if (next === signature && lastWorld === world) return;
            signature = next;
            lastWorld = world;
            place(world, terrain);
        },
        cells: ()=>[
                ...shown
            ]
    };
}
