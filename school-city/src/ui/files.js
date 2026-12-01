import { currentLang, langPath, t } from '../i18n/index.js';
import { PALETTE } from '../style/palette.js';
import { decodeTown, encodeTown } from '../world/save.js';
export const LINK_LIMIT = 6000;
export const LINK_PREFIX = '#t=';
export const TOWN_FILE_NAME = 'my-town.littlecity';
export function shareLink(world, base = location.origin + langPath(currentLang())) {
    const code = encodeTown(world);
    return code.length > LINK_LIMIT ? null : `${base}${LINK_PREFIX}${code}`;
}
export function townFromHash(hash) {
    if (!hash.startsWith(LINK_PREFIX)) return null;
    return decodeTown(hash.slice(LINK_PREFIX.length));
}
export function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 2000);
}
export function downloadTown(world) {
    download(new Blob([
        encodeTown(world)
    ], {
        type: 'text/plain'
    }), TOWN_FILE_NAME);
}
export async function readTownFile(file) {
    try {
        return decodeTown((await file.text()).trim());
    } catch  {
        return {
            ok: false,
            reason: t('That file could not be read.')
        };
    }
}
export async function copyText(text) {
    try {
        if (!navigator.clipboard) return false;
        await navigator.clipboard.writeText(text);
        return true;
    } catch  {
        return false;
    }
}
export function makePostcard(canvas, renderNow) {
    renderNow();
    const w = canvas.width, h = canvas.height;
    const border = Math.round(Math.min(w, h) * 0.045);
    const card = document.createElement('canvas');
    card.width = w + border * 2;
    card.height = h + border * 2;
    const g = card.getContext('2d');
    if (!g) return Promise.resolve(null);
    g.fillStyle = PALETTE.paper;
    g.fillRect(0, 0, card.width, card.height);
    g.drawImage(canvas, border, border);
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = Math.max(2, border * 0.07);
    g.lineJoin = 'round';
    g.strokeRect(border, border, w, h);
    return new Promise((resolve)=>card.toBlob(resolve, 'image/png'));
}
export function townPicture(canvas, renderNow, width = 320) {
    return townPictures(canvas, renderNow, [
        {
            width,
            quality: 0.78
        }
    ])?.[0] ?? null;
}
export function townPictures(canvas, renderNow, sizes) {
    try {
        renderNow();
        const w = canvas.width, h = canvas.height;
        if (!w || !h) return null;
        const aspect = 8 / 5;
        const sw = Math.min(w, h * aspect), sh = sw / aspect;
        const out = [];
        for (const { width, quality } of sizes){
            const pic = document.createElement('canvas');
            pic.width = width;
            pic.height = Math.round(width / aspect);
            const g = pic.getContext('2d');
            if (!g) return null;
            g.fillStyle = PALETTE.paper;
            g.fillRect(0, 0, pic.width, pic.height);
            g.imageSmoothingQuality = 'high';
            g.drawImage(canvas, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, pic.width, pic.height);
            const url = pic.toDataURL('image/jpeg', quality);
            if (!url.startsWith('data:image/')) return null;
            out.push(url);
        }
        return out;
    } catch  {
        return null;
    }
}
