import { parseColor } from '../gen/mesh.js';
import { partPhases } from '../life/signals.js';
import { GRADE } from '../style/look.js';
const rgb = (hex)=>{
    const [r, g, b] = parseColor(hex);
    return [
        r / 255,
        g / 255,
        b / 255
    ];
};
const mix = (a, b, t)=>[
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t
    ];
const smooth = (t)=>{
    const x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
};
function keys() {
    return {
        day: {
            tint: rgb(GRADE.dayTint),
            shade: rgb(GRADE.dayShade),
            chroma: GRADE.dayChroma,
            contrast: GRADE.dayContrast,
            sea: GRADE.daySea,
            lift: rgb(GRADE.dayLift),
            ink: rgb(GRADE.dayInk),
            sat: GRADE.daySat,
            slope: GRADE.daySlope,
            cast: GRADE.dayCast
        },
        dusk: {
            tint: rgb(GRADE.duskTint),
            shade: rgb(GRADE.duskShade),
            chroma: GRADE.duskChroma,
            contrast: GRADE.duskContrast,
            sea: GRADE.duskSea,
            lift: rgb(GRADE.duskLift),
            ink: rgb(GRADE.duskInk),
            sat: GRADE.duskSat,
            slope: GRADE.duskSlope,
            cast: GRADE.duskCast
        },
        night: {
            tint: rgb(GRADE.nightTint),
            shade: rgb(GRADE.nightShade),
            chroma: GRADE.nightChroma,
            contrast: GRADE.nightContrast,
            sea: GRADE.nightSea,
            lift: rgb(GRADE.nightLift),
            ink: rgb(GRADE.nightInk),
            sat: GRADE.nightSat,
            slope: GRADE.nightSlope,
            cast: GRADE.nightCast
        },
        dawn: {
            tint: rgb(GRADE.dawnTint),
            shade: rgb(GRADE.dawnShade),
            chroma: GRADE.dawnChroma,
            contrast: GRADE.dawnContrast,
            sea: GRADE.dawnSea,
            lift: rgb(GRADE.dawnLift),
            ink: rgb(GRADE.dawnInk),
            sat: GRADE.dawnSat,
            slope: GRADE.dawnSlope,
            cast: GRADE.dawnCast
        }
    };
}
const blend = (a, b, t)=>({
        tint: mix(a.tint, b.tint, t),
        shade: mix(a.shade, b.shade, t),
        chroma: a.chroma + (b.chroma - a.chroma) * t,
        contrast: a.contrast + (b.contrast - a.contrast) * t,
        sea: a.sea + (b.sea - a.sea) * t,
        lift: mix(a.lift, b.lift, t),
        ink: mix(a.ink, b.ink, t),
        sat: a.sat + (b.sat - a.sat) * t,
        slope: a.slope + (b.slope - a.slope) * t,
        cast: a.cast + (b.cast - a.cast) * t
    });
const DUSK_PEAK = 0.42;
const DAWN_PEAK = 0.6;
export function gradeAt(time) {
    const k = keys();
    const span = partPhases()[time.part];
    const within = Math.min(1, Math.max(0, (time.phase - span.start) / (span.end - span.start)));
    let key;
    if (time.part === 'day') {
        key = blend(k.day, k.dusk, 0.25 * smooth((within - 0.9) / 0.1));
    } else if (time.part === 'dusk') {
        key = within < DUSK_PEAK ? blend(k.day, k.dusk, 0.25 + 0.75 * smooth(within / DUSK_PEAK)) : blend(k.dusk, k.night, smooth((within - DUSK_PEAK) / (1 - DUSK_PEAK)));
    } else if (time.part === 'night') {
        key = k.night;
    } else {
        key = within < DAWN_PEAK ? blend(k.night, k.dawn, smooth(within / DAWN_PEAK)) : blend(k.dawn, k.day, smooth((within - DAWN_PEAK) / (1 - DAWN_PEAK)));
    }
    const dark = 1 - time.light;
    return {
        ...key,
        glow: smooth((dark - 0.3) / 0.45),
        stars: smooth((dark - 0.62) / 0.33)
    };
}
const lum = (c)=>0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
export function gradeColor(c, g, facing = 1) {
    let l = lum(c);
    let out = [
        l + (c[0] - l) * g.chroma,
        l + (c[1] - l) * g.chroma,
        l + (c[2] - l) * g.chroma
    ];
    const k = Math.max(lum(out), 1e-3) ** (g.contrast - 1);
    const lit = smooth((facing + 0.15) / 0.5);
    const tint = mix(g.shade, g.tint, lit);
    out = [
        out[0] * k * tint[0],
        out[1] * k * tint[1],
        out[2] * k * tint[2]
    ];
    l = lum(out);
    return [
        l + (out[0] - l) * g.sat + g.lift[0],
        l + (out[1] - l) * g.sat + g.lift[1],
        l + (out[2] - l) * g.sat + g.lift[2]
    ];
}
