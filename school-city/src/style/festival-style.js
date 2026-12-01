let style = fromAddress() ?? 'midwinter';
function fromAddress() {
    if (typeof location === 'undefined') return null;
    const v = new URLSearchParams(location.search).get('festival');
    return v === 'spring' || v === 'midwinter' ? v : null;
}
export function festivalStyleFor(lang) {
    return lang === 'zh' ? 'spring' : 'midwinter';
}
export function setFestivalStyle(s) {
    style = fromAddress() ?? s;
}
export function festivalStyle() {
    return style;
}
