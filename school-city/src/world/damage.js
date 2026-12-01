export const MEND_STEPS = 32;
export const SOUND = Object.freeze({
    stage: 0,
    cause: 'fire',
    mending: false,
    settling: false,
    progress: 0
});
const STAGE = 3;
const BLAST = 4;
const MENDING = 8;
const SETTLING = 16;
const PROGRESS_SHIFT = 5;
const PROGRESS = 31 << PROGRESS_SHIFT;
export const SAVED_RUIN_BITS = STAGE | BLAST | MENDING | PROGRESS;
export function packRuin(d) {
    const progress = d.mending ? Math.max(0, Math.min(MEND_STEPS - 1, Math.floor(d.progress ?? 0))) : Math.max(0, Math.min(4, Math.floor(d.fall ?? 0)));
    const v = d.stage & STAGE | (d.cause === 'blast' ? BLAST : 0) | (d.mending ? MENDING : 0) | (d.settling ? SETTLING : 0) | progress << PROGRESS_SHIFT;
    return isRuin(v) ? v : 0;
}
export function isRuin(v) {
    if (typeof v !== 'number' || !Number.isInteger(v) || v <= 0 || v > 1023) return false;
    if ((v & MENDING) === 0 && (v & PROGRESS) >> PROGRESS_SHIFT > 4) return false;
    return (v & STAGE) !== 0 || (v & MENDING) !== 0;
}
export function unpackRuin(v) {
    if (!v) return SOUND;
    return {
        stage: v & STAGE,
        cause: v & BLAST ? 'blast' : 'fire',
        mending: (v & MENDING) !== 0,
        settling: (v & SETTLING) !== 0,
        progress: v & MENDING ? (v & PROGRESS) >> PROGRESS_SHIFT : 0,
        fall: v & MENDING ? 0 : (v & PROGRESS) >> PROGRESS_SHIFT
    };
}
export const ruinProgress = (v)=>ruinMending(v) ? (((v ?? 0) & PROGRESS) >> PROGRESS_SHIFT) / MEND_STEPS : 0;
export const ruinFall = (v)=>ruinMending(v) ? -1 : (((v ?? 0) & PROGRESS) >> PROGRESS_SHIFT) - 1;
export const ruinStage = (v)=>(v ?? 0) & STAGE;
export const ruinCause = (v)=>(v ?? 0) & BLAST ? 'blast' : 'fire';
export const ruinMending = (v)=>((v ?? 0) & MENDING) !== 0;
export const ruinSettling = (v)=>((v ?? 0) & SETTLING) !== 0;
export const ruinUninhabitable = (v)=>ruinStage(v) >= 2 || ruinMending(v);
export function savedRuin(v) {
    return (v ?? 0) & SAVED_RUIN_BITS;
}
export function ruinName(v) {
    const d = unpackRuin(v);
    if (d.stage === 0) return d.mending ? 'nearly mended' : 'sound';
    const names = d.cause === 'fire' ? [
        '',
        'scorched',
        'half-burnt',
        'burnt out'
    ] : [
        '',
        'cracked',
        'half-wrecked',
        'rubble'
    ];
    return names[d.stage] + (d.mending ? ' (mending)' : '');
}
