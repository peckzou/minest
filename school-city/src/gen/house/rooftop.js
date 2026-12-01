import { CELL_H, DIR4, key, keyX, keyY, keyZ } from '../../core/grid.js';
import { compose, frame, translation } from '../../core/mat4.js';
import { HOUSE, mixColor } from '../../style/houses.js';
import { PALETTE } from '../../style/palette.js';
import { faceFrame } from '../frames.js';
import { PATTERN } from '../mesh.js';
export function gableMaterial(h, cell) {
    const plain = h.material(cell);
    if (h.persona.timberGable && plain.pattern === PATTERN.plaster) return {
        color: mixColor(h.wall, PALETTE.white, 0.45),
        pattern: PATTERN.timber
    };
    return plain;
}
function runBack(h, field, cell, dir, height) {
    const [dx, dz] = DIR4[dir];
    const top = (keyY(cell) + 1) * CELL_H;
    let last = 0.2;
    for(let d = 0.2; d <= 2.4; d += 0.05){
        const x = keyX(cell) + 0.5 + dx * (0.5 - d), z = keyZ(cell) + 0.5 + dz * (0.5 - d);
        const at = key(Math.floor(x), keyY(cell), Math.floor(z));
        if (h.fields.get(at) !== field) break;
        last = d;
        if (field.heightAt(at, x, z) - top >= height) break;
    }
    return last + 0.06;
}
function gabledHood(h, name, half, eaveY, peakY, back) {
    const { b, persona } = h;
    const inset = HOUSE.inset, over = 0.045, front = -inset + 0.06;
    const e = half + over, drop = over * (peakY - eaveY) / half, y0 = eaveY - drop;
    b.with({
        color: persona.roofColor,
        pattern: persona.cover === 'thatch' ? PATTERN.thatch : persona.cover === 'glass' ? PATTERN.glass : PATTERN.shingles,
        ink: `${name}-roof`
    }, ()=>{
        b.quad([
            e,
            y0,
            front
        ], [
            e,
            y0,
            -back
        ], [
            0,
            peakY,
            -back
        ], [
            0,
            peakY,
            front
        ]);
        b.quad([
            -e,
            y0,
            -back
        ], [
            -e,
            y0,
            front
        ], [
            0,
            peakY,
            front
        ], [
            0,
            peakY,
            -back
        ]);
    });
    b.with({
        color: persona.trim,
        ink: `${name}-trim`
    }, ()=>{
        const t = 0.045;
        b.quad([
            0,
            peakY - t,
            front
        ], [
            e,
            y0 - t,
            front
        ], [
            e,
            y0,
            front
        ], [
            0,
            peakY,
            front
        ]);
        b.quad([
            -e,
            y0 - t,
            front
        ], [
            0,
            peakY - t,
            front
        ], [
            0,
            peakY,
            front
        ], [
            -e,
            y0,
            front
        ]);
        b.quad([
            e,
            y0 - t,
            front
        ], [
            0,
            peakY - t,
            front
        ], [
            0,
            peakY - t,
            -inset
        ], [
            e,
            y0 - t,
            -inset
        ]);
        b.quad([
            0,
            peakY - t,
            front
        ], [
            -e,
            y0 - t,
            front
        ], [
            -e,
            y0 - t,
            -inset
        ], [
            0,
            peakY - t,
            -inset
        ]);
    });
    const cap = persona.cover === 'glass' ? persona.trim : mixColor(persona.roofColor, persona.cover === 'thatch' ? PALETTE.trunk : PALETTE.ink, persona.cover === 'thatch' ? 0.3 : 0.2);
    b.with({
        color: cap,
        ink: `${name}-ridge`
    }, ()=>b.box([
            -HOUSE.capWidth / 2,
            peakY - 0.004,
            -back
        ], [
            HOUSE.capWidth / 2,
            peakY + HOUSE.capProud,
            front + 0.004
        ], {
            skip: [
                'bottom',
                'n'
            ]
        }));
}
export function crossGable(h, f, parts) {
    if (f.cell === undefined || f.dir === undefined) return;
    const field = h.fields.get(f.cell);
    if (!field) return;
    const { b } = h;
    const dir = f.dir;
    const inset = HOUSE.inset, half = 0.39;
    const peak = Math.max(0.36, Math.min(0.56, field.rise - 0.06)), knee = Math.max(0, Math.min(0.14, peak - 0.4));
    const at = compose(faceFrame(f.cell, dir), translation(0, CELL_H, 0));
    const back = runBack(h, field, f.cell, dir, peak + HOUSE.capProud);
    const mat = gableMaterial(h, f.cell);
    b.at(at, ()=>{
        b.with({
            color: mat.color,
            pattern: mat.pattern,
            ink: 'walls'
        }, ()=>b.polygon([
                [
                    -half,
                    0,
                    -inset
                ],
                [
                    half,
                    0,
                    -inset
                ],
                [
                    half,
                    knee,
                    -inset
                ],
                [
                    0,
                    peak,
                    -inset
                ],
                [
                    -half,
                    knee,
                    -inset
                ]
            ]));
        gabledHood(h, `cross${f.cell}`, half, knee, peak, back);
    });
    const light = {
        id: `${f.id}/light`,
        type: 'window',
        structure: h.s.id,
        cell: f.cell,
        dir,
        variant: 'round',
        rule: f.rule
    };
    b.add(parts.feature(light, {
        plan: h.plan,
        structure: h.s
    }).mesh, compose(at, translation(0, knee + (peak - knee) * 0.34 - CELL_H / 2, -inset)));
}
export function roofDoor(h, f) {
    if (f.cell === undefined || f.dir === undefined) return undefined;
    const under = f.cell - (1 << 12);
    const dir = f.dir;
    const inset = HOUSE.inset;
    const at = compose(faceFrame(f.cell, dir), translation(0, 0, 0));
    const field = h.fields.get(under);
    const half = 0.25, eave = 0.6, peak = 0.78;
    const back = field ? runBack(h, field, under, dir, peak + HOUSE.capProud) : 0.9;
    const mat = h.material(under);
    const { b } = h;
    b.at(at, ()=>{
        b.with({
            color: mat.color,
            pattern: mat.pattern,
            ink: 'walls'
        }, ()=>{
            b.polygon([
                [
                    -half,
                    -0.02,
                    -inset
                ],
                [
                    half,
                    -0.02,
                    -inset
                ],
                [
                    half,
                    eave,
                    -inset
                ],
                [
                    0,
                    peak,
                    -inset
                ],
                [
                    -half,
                    eave,
                    -inset
                ]
            ]);
            b.quad([
                half,
                -0.02,
                -inset
            ], [
                half,
                -0.02,
                -back
            ], [
                half,
                eave,
                -back
            ], [
                half,
                eave,
                -inset
            ]);
            b.quad([
                -half,
                -0.02,
                -back
            ], [
                -half,
                -0.02,
                -inset
            ], [
                -half,
                eave,
                -inset
            ], [
                -half,
                eave,
                -back
            ]);
        });
        gabledHood(h, `roofdoor${f.cell}`, half, eave, peak, back);
    });
    return compose(at, translation(0, 0, -inset));
}
export function skylightFrame(h, f) {
    if (f.cell === undefined || f.dir === undefined) return null;
    const field = h.fields.get(f.cell);
    if (!field) return null;
    const [dx, dz] = DIR4[f.dir];
    const x = keyX(f.cell) + 0.5 + dx * 0.12, z = keyZ(f.cell) + 0.5 + dz * 0.12;
    const y = field.heightAt(f.cell, x, z);
    const fall = field.heightAt(f.cell, x + dx * 0.1, z + dz * 0.1) - y;
    const len = Math.hypot(0.1, fall);
    const down = [
        dx * 0.1 / len,
        fall / len,
        dz * 0.1 / len
    ];
    const right = [
        dz,
        0,
        -dx
    ];
    const normal = [
        down[1] * right[2] - down[2] * right[1],
        down[2] * right[0] - down[0] * right[2],
        down[0] * right[1] - down[1] * right[0]
    ];
    return frame([
        x,
        y,
        z
    ], right, normal, down);
}
