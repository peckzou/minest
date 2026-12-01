import { num, t } from '../../i18n/index.js';
import { el } from '../dom.js';
if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL("./stats.css", import.meta.url).href }));
const PEOPLE = `<svg class="lc-stat-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" ` + `stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#lc-wobble)">` + '<circle cx="17" cy="16" r="6"/><path d="M6 40c0-9 5-14 11-14s11 5 11 14"/>' + '<circle cx="34" cy="19" r="5"/><path d="M30 28c6-2 12 2 12 12"/></g></svg>';
const grouped = (n)=>n > -1000 && n < 1000 ? String(n) : num(n);
export function createStatsStrip(root) {
    const people = el('span', {
        class: 'lc-stat-n'
    });
    const strip = el('div', {
        class: 'lc-stats lc-card'
    }, [
        el('span', {
            class: 'lc-stat'
        }, [
            el('span', {
                class: 'lc-stat-glyph',
                html: PEOPLE
            }),
            el('span', {
                class: 'lc-stat-sr',
                text: `${t('Residents')} `
            }),
            people
        ])
    ]);
    root.append(strip);
    return {
        hide (hidden) {
            strip.hidden = hidden;
        },
        show (v) {
            const text = v.population === null ? '—' : grouped(v.population);
            if (people.textContent !== text) people.textContent = text;
        }
    };
}
