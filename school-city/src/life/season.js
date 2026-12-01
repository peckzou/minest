import { rand } from '../core/rand.js';
import { SEASON, WEATHER } from '../style/season.js';
import { TIME } from '../style/time.js';
export const SEASONS = [
    'spring',
    'summer',
    'autumn',
    'winter'
];
export const WEATHER_KINDS = [
    'clear',
    'cloudy',
    'rain',
    'storm',
    'fog',
    'wind',
    'snow'
];
const smooth = (t)=>{
    const x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
};
const clamp01 = (t)=>Math.min(1, Math.max(0, t));
export function yearSeconds() {
    return (TIME.day + TIME.dusk + TIME.night + TIME.dawn) * Math.max(0.01, SEASON.days) * 4;
}
export function holdYear(season) {
    if (season === 'festival') return (3 + SEASON.holdFestival) / 4;
    const at = {
        spring: SEASON.holdSpring,
        summer: SEASON.holdSummer,
        autumn: SEASON.holdAutumn,
        winter: SEASON.holdWinter
    }[season];
    return (SEASONS.indexOf(season) + at) / 4;
}
export function wrapDelta(a, b) {
    let d = ((b - a) % 1 + 1) % 1;
    if (d > 0.5) d -= 1;
    return d;
}
function festivalAt(x) {
    const up = clamp01((x - SEASON.festivalStart) / Math.max(1e-3, SEASON.festivalUp));
    const down = 1 - clamp01((x - SEASON.festivalEnd) / Math.max(1e-3, SEASON.festivalDown));
    return Math.min(up, down);
}
export function seasonAt(year) {
    const y = (year % 1 + 1) % 1;
    const q = y * 4;
    const i = Math.min(3, Math.floor(q));
    const p = q - i;
    const w = Math.min(0.49, Math.max(1e-3, SEASON.blend / Math.max(0.01, SEASON.days) / 2));
    const weights = {
        spring: 0,
        summer: 0,
        autumn: 0,
        winter: 0
    };
    const cur = SEASONS[i], prev = SEASONS[(i + 3) % 4], next = SEASONS[(i + 1) % 4];
    if (p < w) {
        const u = smooth((p + w) / (2 * w));
        weights[cur] = u;
        weights[prev] = 1 - u;
    } else if (p > 1 - w) {
        const u = smooth((p - (1 - w)) / (2 * w));
        weights[next] = u;
        weights[cur] = 1 - u;
    } else weights[cur] = 1;
    const season = Object.keys(weights).reduce((a, b)=>weights[b] > weights[a] ? b : a, cur);
    const spring = i === 0 ? p : -1;
    const turn = i === 2 ? smooth(p / 0.8) : i === 3 ? 1 : 0;
    const bare = i === 2 ? smooth((p - 0.5) / 0.48) : i === 3 ? 1 : i === 0 ? 1 - smooth(p / 0.38) : 0;
    const blossom = spring >= 0 ? smooth((spring - 0.15) / 0.2) * (1 - smooth((spring - 0.7) / 0.25)) : 0;
    const coldOf = (k, at)=>k === 'winter' ? 1 : k === 'autumn' ? 0.55 * smooth((at - 0.6) / 0.4) : k === 'spring' ? 0.6 * (1 - smooth(at / 0.3)) : 0;
    const cold = weights[cur] * coldOf(cur, p) + weights[prev] * coldOf(prev, 1) + weights[next] * coldOf(next, 0);
    const festival = i === 3 ? festivalAt(p) : i === 0 ? festivalAt(1 + p) : 0;
    return {
        year: y,
        season,
        progress: season === cur ? p : season === next ? 0 : 1,
        weights,
        cold,
        turn,
        bare,
        blossom,
        festival
    };
}
export const SUMMER = Object.freeze(seasonAt(0.375));
export const CLEAR = Object.freeze({
    kind: 'clear',
    rain: 0,
    snow: 0,
    cloud: 0,
    fog: 0,
    gust: 0,
    cover: 0,
    thaw: 0,
    wet: 0,
    flash: 0
});
export function seasonOf(signals) {
    return signals.season ?? SUMMER;
}
export function weatherOf(signals) {
    return signals.weather ?? CLEAR;
}
const ODDS = {
    clear: {
        spring: 0.32,
        summer: 0.5,
        autumn: 0.24,
        winter: 0.2
    },
    cloudy: {
        spring: 0.18,
        summer: 0.18,
        autumn: 0.22,
        winter: 0.22
    },
    rain: {
        spring: 0.3,
        summer: 0.1,
        autumn: 0.26,
        winter: 0.04
    },
    storm: {
        spring: 0.02,
        summer: 0.07,
        autumn: 0.02,
        winter: 0
    },
    fog: {
        spring: 0.1,
        summer: 0.03,
        autumn: 0.14,
        winter: 0.08
    },
    wind: {
        spring: 0.08,
        summer: 0.12,
        autumn: 0.1,
        winter: 0.04
    },
    snow: {
        spring: 0,
        summer: 0,
        autumn: 0.02,
        winter: 0.42
    }
};
export function rollWeather(seed, k, season) {
    let total = 0;
    const odds = WEATHER_KINDS.map((kind)=>{
        let o = 0;
        for (const s of SEASONS)o += ODDS[kind][s] * season.weights[s];
        if (kind === 'snow') o *= season.weights.winter > 0.5 ? 1 : smooth((season.cold - 0.3) / 0.2);
        total += o;
        return o;
    });
    let r = rand(seed, 'weather', k) * total;
    for(let i = 0; i < odds.length; i++){
        r -= odds[i];
        if (r < 0) return WEATHER_KINDS[i];
    }
    return 'clear';
}
function targetOf(kind, r) {
    switch(kind){
        case 'cloudy':
            return {
                precip: 0,
                cloud: 0.62,
                fog: 0,
                gust: 0.1
            };
        case 'rain':
            return {
                precip: 0.45 + 0.4 * r,
                cloud: 0.8,
                fog: 0,
                gust: 0.2
            };
        case 'storm':
            return {
                precip: 1,
                cloud: 1,
                fog: 0,
                gust: 0.85
            };
        case 'fog':
            return {
                precip: 0,
                cloud: 0.3,
                fog: 0.85,
                gust: 0
            };
        case 'wind':
            return {
                precip: 0,
                cloud: 0.25,
                fog: 0,
                gust: 0.9
            };
        case 'snow':
            return {
                precip: 0.55 + 0.4 * r,
                cloud: 0.45,
                fog: 0.1,
                gust: 0.05
            };
        default:
            return {
                precip: 0,
                cloud: 0,
                fog: 0,
                gust: 0
            };
    }
}
function morning(time) {
    if (time.isDawn || time.isNight) return 1;
    if (time.isDusk) return 0.55;
    return 1 - 0.7 * smooth((time.phase - 0.08) / 0.25);
}
export function flashAt(seed, seconds, storm) {
    if (storm <= 0.3) return 0;
    const every = 7;
    const b = Math.floor(seconds / every);
    let f = 0;
    for (const k of [
        b - 1,
        b
    ]){
        if (rand(seed, 'flash', k) > storm * 0.75) continue;
        const t = seconds - (k * every + rand(seed, 'flash', k, 'at') * (every - 1));
        if (t < 0 || t > 0.6) continue;
        f = Math.max(f, t < 0.07 ? 1 : t < 0.14 ? 0.35 : t < 0.22 ? 0.8 : Math.max(0, 1 - (t - 0.22) / 0.38) * 0.5);
    }
    return f;
}
export function createWeather(seed) {
    let holding = 'auto';
    let rush = 0;
    let k = 0;
    let kind = 'clear';
    let end = WEATHER.spell * (1 + WEATHER.jitter * (rand(seed, 'spell', 0) * 2 - 1));
    let wasWinter = false;
    const s = {
        ...CLEAR
    };
    let precip = 0;
    const strength = ()=>holding === 'auto' ? rand(seed, 'weather', k, 'strength') : 0.75;
    const current = ()=>holding === 'auto' ? kind : holding;
    const snowShare = (season)=>{
        const h = holding;
        if (h === 'snow') return 1;
        if (h === 'rain' || h === 'storm') return 0;
        return smooth((season.cold - 0.45) / 0.2);
    };
    const next = (seconds, season, forced)=>{
        k++;
        const winter = season.weights.winter > 0.5;
        kind = forced ?? (winter && !wasWinter ? 'snow' : rollWeather(seed, k, season));
        wasWinter = winter;
        end = seconds + WEATHER.spell * (1 + WEATHER.jitter * (rand(seed, 'spell', k) * 2 - 1));
    };
    const approach = (from, to, rate)=>from < to ? Math.min(to, from + rate) : Math.max(to, from - rate);
    const state = {
        get signal () {
            return s;
        },
        get holding () {
            return holding;
        },
        hurry: 0,
        step (dt, seconds, season, time) {
            if (holding === 'auto') {
                let guard = 0;
                while(seconds >= end && guard++ < 64)next(end, season);
            }
            const t = targetOf(current(), strength());
            const rushing = rush > 0;
            rush = Math.max(0, rush - dt);
            const fast = Math.max(1 + 14 * state.hurry, rushing ? WEATHER.rushGround : 1);
            const rate = rushing ? dt / Math.max(0.05, WEATHER.rushEase) : dt * Math.min(fast, 4) / Math.max(0.1, WEATHER.ease);
            precip = approach(precip, t.precip, rate);
            const share = snowShare(season);
            s.rain = precip * (1 - share);
            s.snow = precip * share;
            s.cloud = approach(s.cloud, t.cloud, rate);
            s.fog = approach(s.fog, t.fog * morning(time), rushing ? rate : rate * 0.5);
            s.gust = approach(s.gust, t.gust, rate);
            s.kind = current();
            const warm = holding === 'snow' ? 0 : 1 - smooth((season.cold - 0.4) / 0.2);
            const before = s.cover;
            if (s.snow > 0.02) s.cover = Math.min(1, s.cover + s.snow * dt * fast / Math.max(1, WEATHER.settle));
            else if (warm > 0) s.cover = Math.max(0, s.cover - (warm + s.rain * 2) * dt * fast / Math.max(1, WEATHER.melt));
            const melting = s.cover < before ? 1 : 0;
            s.thaw = approach(s.thaw, melting, dt / 6);
            const soaking = s.rain + (melting ? 0.3 : 0);
            if (soaking > 0.02) s.wet = Math.min(1, s.wet + soaking * dt * fast / Math.max(1, WEATHER.soak));
            else s.wet = Math.max(0, s.wet - (1 - 0.6 * s.cloud) * dt * fast / Math.max(1, WEATHER.dry));
            s.flash = current() === 'storm' ? flashAt(seed, seconds, precip) : 0;
        },
        hold (mode, seconds, season) {
            if (mode !== holding) rush = WEATHER.rushFor;
            holding = mode;
            if (mode === 'auto') next(seconds, season);
        },
        restart (seconds, season, forced) {
            if (holding === 'auto') next(seconds, season, forced);
        },
        settle (season, time) {
            const t = targetOf(current(), strength());
            precip = t.precip;
            const share = snowShare(season);
            s.rain = precip * (1 - share);
            s.snow = precip * share;
            s.cloud = t.cloud;
            s.fog = t.fog * morning(time);
            s.gust = t.gust;
            s.kind = current();
            s.cover = s.snow > 0.02 || season.cold > 0.6 ? 1 : 0;
            s.thaw = 0;
            s.wet = s.rain > 0.02 ? 1 : 0;
            s.flash = 0;
        }
    };
    return state;
}
export function createCalendar(seed) {
    let year = (SEASON.start % 1 + 1) % 1;
    let holding = 'run';
    let season = seasonAt(year);
    const weather = createWeather(seed);
    let goal = null;
    let ease = 0.9;
    return {
        get season () {
            return season;
        },
        get weather () {
            return weather.signal;
        },
        advance (step, seconds, time, cycling = true) {
            if (goal !== null) {
                const d = wrapDelta(year, goal);
                const move = d * (1 - Math.exp(-step / ease)) + Math.sign(d) * Math.min(Math.abs(d), step * 0.004);
                year = ((year + move) % 1 + 1) % 1;
                if (Math.abs(wrapDelta(year, goal)) < 1e-4) {
                    year = goal;
                    goal = null;
                }
                weather.hurry = 1;
                const now = seasonAt(year).season;
                if (now !== season.season) weather.restart(seconds, seasonAt(year), now === 'winter' ? 'snow' : undefined);
            } else {
                if (holding === 'run' && cycling) year = (year + step / yearSeconds()) % 1;
                weather.hurry = Math.max(0, weather.hurry - step / 4);
            }
            season = seasonAt(year);
            weather.step(step, seconds, season, time);
        },
        controls (seconds, time) {
            return {
                holdSeason (mode) {
                    const was = season.season;
                    holding = mode;
                    goal = null;
                    if (mode !== 'run') year = holdYear(mode);
                    season = seasonAt(year);
                    const now = mode === 'festival' ? 'winter' : mode;
                    if (now !== 'run' && now !== was) weather.restart(seconds(), season, now === 'winter' ? 'snow' : undefined);
                },
                glideSeason (mode) {
                    holding = mode;
                    if (mode === 'run') {
                        goal = null;
                        return;
                    }
                    goal = holdYear(mode);
                    ease = 0.9;
                },
                scrubYear (y) {
                    goal = (y % 1 + 1) % 1;
                    ease = 0.18;
                    const s = seasonAt(goal);
                    holding = s.festival > 0.5 ? 'festival' : s.season;
                },
                get seasonHolding () {
                    return holding;
                },
                setYear (y) {
                    goal = null;
                    year = (y % 1 + 1) % 1;
                    season = seasonAt(year);
                },
                holdWeather (mode) {
                    weather.hold(mode, seconds(), season);
                },
                get weatherHolding () {
                    return weather.holding;
                },
                settleWeather () {
                    weather.settle(season, time());
                }
            };
        }
    };
}
export function parseSeason(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number' || /^[0-9.]+$/.test(v)) {
        const y = Number(v);
        return Number.isFinite(y) ? {
            hold: seasonAt(y).season,
            year: y
        } : null;
    }
    if (v === 'run' || v === 'auto') return {
        hold: 'run'
    };
    if (v === 'festival' || v === 'midwinter') return {
        hold: 'festival'
    };
    return SEASONS.includes(v) ? {
        hold: v
    } : null;
}
export function parseWeather(v) {
    if (!v) return null;
    if (v === 'auto' || v === 'run') return 'auto';
    if (v === 'thunder' || v === 'thunderstorm') return 'storm';
    if (v === 'mist') return 'fog';
    return WEATHER_KINDS.includes(v) ? v : null;
}
export function applyCalendar(signals, season, weather, settle = false) {
    const s = parseSeason(season);
    if (s) {
        signals.holdSeason(s.hold);
        if (s.year !== undefined) signals.setYear(s.year);
    }
    const w = parseWeather(weather);
    if (w) signals.holdWeather(w);
    if (settle) signals.settleWeather();
}
