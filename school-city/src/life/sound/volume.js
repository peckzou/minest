export const SOUND_KEY = 'little-city.sound';
export const SOUND_EVENT = 'lc:sound';
export function soundOn() {
    try {
        return window.localStorage.getItem(SOUND_KEY) !== 'off';
    } catch  {
        return true;
    }
}
export const SOUND_VOLUME_KEY = 'little-city.sound-volume';
export const MUSIC_VOLUME_KEY = 'little-city.music-volume';
export const SOUND_VOLUME_EVENT = 'lc:sound-volume';
export const MUSIC_VOLUME_EVENT = 'lc:music-volume';
export const SOUND_VOLUME_DEFAULT = 1;
export const MUSIC_VOLUME_DEFAULT = 0.4;
export function parseVolume(raw, fallback) {
    if (raw === null || raw === undefined || raw.trim() === '') return fallback;
    const v = Number(raw);
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
}
export function readVolume(key, fallback) {
    try {
        return parseVolume(window.localStorage.getItem(key), fallback);
    } catch  {
        return fallback;
    }
}
export function writeVolume(key, event, value) {
    const v = Math.min(1, Math.max(0, value));
    try {
        window.localStorage.setItem(key, String(Math.round(v * 100) / 100));
    } catch  {}
    window.dispatchEvent(new CustomEvent(event, {
        detail: v
    }));
    return v;
}
