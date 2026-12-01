import { SIZE_X, SIZE_Z } from '../core/grid.js';
import { rand } from '../core/rand.js';
import { TIME } from '../style/time.js';
import { WIND } from '../style/wind.js';
import { createCalendar, wrapDelta } from './season.js';
const PARTS = [
    'day',
    'dusk',
    'night',
    'dawn'
];
const REACH = Math.hypot(SIZE_X, SIZE_Z) / 2 + 6;
function loopSeconds() {
    return TIME.day + TIME.dusk + TIME.night + TIME.dawn;
}
export function partPhases() {
    const total = loopSeconds();
    const out = {};
    let t = 0;
    for (const p of PARTS){
        const len = TIME[p];
        out[p] = {
            start: t / total,
            mid: (t + len / 2) / total,
            end: (t + len) / total
        };
        t += len;
    }
    return out;
}
export function timeAt(phase, seconds) {
    const phases = partPhases();
    const part = PARTS.find((p)=>phase < phases[p].end) ?? 'dawn';
    const within = (phase - phases[part].start) / (phases[part].end - phases[part].start);
    const ease = within * within * (3 - 2 * within);
    const light = part === 'day' ? 1 : part === 'night' ? 0 : part === 'dusk' ? 1 - ease : ease;
    return {
        phase,
        part,
        isDay: part === 'day',
        isDusk: part === 'dusk',
        isNight: part === 'night',
        isDawn: part === 'dawn',
        light,
        seconds
    };
}
export function windFieldAt(seed, seconds) {
    const bearing = rand(seed, 'wind', 'bearing') * Math.PI * 2;
    const p1 = rand(seed, 'wind', 'p1') * Math.PI * 2;
    const p2 = rand(seed, 'wind', 'p2') * Math.PI * 2;
    const p3 = rand(seed, 'wind', 'p3') * Math.PI * 2;
    const angle = bearing + WIND.wander * (0.62 * Math.sin(seconds * Math.PI * 2 / 97 + p1) + 0.38 * Math.sin(seconds * Math.PI * 2 / 41 + p2));
    const base = Math.max(0, WIND.base + WIND.breath * (0.65 * Math.sin(seconds * Math.PI * 2 / 23 + p3) + 0.35 * Math.sin(seconds * Math.PI * 2 / 7.3 + p1)));
    const every = Math.max(1, WIND.gustEvery);
    const crossing = (2 * REACH + WIND.gustTail * 2) / Math.max(0.5, WIND.gustSpeed);
    const fronts = [];
    const newest = Math.floor(seconds / every);
    for(let k = newest; k >= 0 && k >= newest - Math.ceil(crossing / every) - 1; k--){
        const start = k * every + (rand(seed, 'gust', k, 't') - 0.5) * every * 0.66;
        const age = seconds - start;
        if (age < 0 || age > crossing) continue;
        fronts.push({
            position: -REACH + age * WIND.gustSpeed,
            peak: WIND.gustPeak * (0.45 + 0.55 * rand(seed, 'gust', k, 'peak'))
        });
    }
    return {
        dirX: Math.cos(angle),
        dirZ: Math.sin(angle),
        base,
        fronts
    };
}
export function sampleWind(field, x, z) {
    const along = (x - SIZE_X / 2) * field.dirX + (z - SIZE_Z / 2) * field.dirZ;
    let strength = field.base;
    for (const f of field.fronts){
        const d = along - f.position;
        const shape = d > 0 ? Math.exp(-((d / WIND.gustLead) ** 2)) : Math.exp(-((d / WIND.gustTail) ** 2));
        strength += f.peak * shape;
    }
    return {
        dirX: field.dirX,
        dirZ: field.dirZ,
        strength: Math.min(1.2, strength)
    };
}
export function createSignals(seed) {
    let phase = 0;
    let seconds = 0;
    let holding = 'run';
    let time = timeAt(phase, seconds);
    let field = null;
    const listeners = new Map();
    const calendar = createCalendar(seed);
    const controls = calendar.controls(()=>seconds, ()=>time);
    let goal = null;
    let ease = 0.45;
    let back = false;
    return {
        get time () {
            return time;
        },
        get season () {
            return calendar.season;
        },
        get weather () {
            return calendar.weather;
        },
        wind (x, z) {
            field ??= windFieldAt(seed, seconds);
            const w = sampleWind(field, x, z);
            const gust = calendar.weather.gust;
            if (gust > 0) w.strength = Math.min(1.2, w.strength * (1 + 1.1 * gust) + 0.12 * gust);
            return w;
        },
        on (event, fn) {
            let set = listeners.get(event);
            if (!set) listeners.set(event, set = new Set());
            set.add(fn);
            return ()=>{
                set.delete(fn);
            };
        },
        advance (dt) {
            const step = Math.min(Math.max(Number.isFinite(dt) ? dt : 0, 0), TIME.maxStep);
            seconds += step;
            if (goal !== null) {
                let d = wrapDelta(phase, goal);
                if (!back && d < -0.04) d += 1;
                const move = d * (1 - Math.exp(-step / ease)) + Math.sign(d) * Math.min(Math.abs(d), step * 0.03);
                phase = ((phase + move) % 1 + 1) % 1;
                if (Math.abs(wrapDelta(phase, goal)) < 1e-4) {
                    phase = goal;
                    goal = null;
                }
            } else if (holding === 'run') phase = (phase + step / loopSeconds()) % 1;
            time = timeAt(phase, seconds);
            field = null;
            calendar.advance(step, seconds, time, holding === 'run');
            return step;
        },
        hold (mode) {
            goal = null;
            holding = mode;
            if (mode !== 'run') phase = partPhases()[mode].mid;
            time = timeAt(phase, seconds);
        },
        get holding () {
            return holding;
        },
        setPhase (p) {
            goal = null;
            phase = (p % 1 + 1) % 1;
            time = timeAt(phase, seconds);
        },
        glideTime (mode) {
            holding = mode;
            goal = mode === 'run' ? null : partPhases()[mode].mid;
            ease = 0.45;
            back = false;
        },
        scrubTime (p) {
            goal = (p % 1 + 1) % 1;
            ease = 0.12;
            back = true;
            holding = timeAt(goal, seconds).part;
        },
        holdSeason: (mode)=>controls.holdSeason(mode),
        glideSeason: (mode)=>controls.glideSeason(mode),
        scrubYear: (y)=>controls.scrubYear(y),
        get seasonHolding () {
            return controls.seasonHolding;
        },
        setYear: (year)=>controls.setYear(year),
        holdWeather: (mode)=>controls.holdWeather(mode),
        get weatherHolding () {
            return controls.weatherHolding;
        },
        settleWeather: ()=>controls.settleWeather(),
        emit (event, payload) {
            for (const fn of [
                ...listeners.get(event) ?? []
            ])fn(payload);
        }
    };
}
