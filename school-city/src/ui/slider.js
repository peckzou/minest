import { t } from '../i18n/index.js';
import { el } from './dom.js';
import { icon } from './icons.js';
if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL("./slider.css", import.meta.url).href }));
function trackSvg(n) {
    let d = 'M2 10 Q25 8.6 50 10.2 T98 9.6';
    for(let i = 0; i < n; i++){
        const x = 2 + 96 * i / Math.max(1, n - 1);
        d += ` M${x.toFixed(1)} 5.6 L${(x + 0.2).toFixed(1)} 14.2`;
    }
    return `<svg class="lc-slider-line" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}
export function createSlider(o) {
    const n = o.stops.length;
    const thumb = el('div', {
        class: 'lc-slider-thumb',
        attrs: {
            'aria-hidden': 'true'
        }
    });
    const rail = el('div', {
        class: 'lc-slider-rail',
        html: trackSvg(n)
    }, [
        thumb
    ]);
    const stops = o.stops.map((s, i)=>el('button', {
            class: 'lc-slider-stop',
            attrs: {
                type: 'button',
                tabindex: '-1',
                'data-stop': s.id,
                'aria-label': s.label,
                style: `left: ${i / Math.max(1, n - 1) * 100}%`
            },
            on: {
                click: ()=>pick(i)
            }
        }, [
            el('span', {
                class: 'lc-slider-tick',
                html: icon(s.icon)
            }),
            el('span', {
                class: 'lc-slider-label',
                text: s.label
            })
        ]));
    const track = el('div', {
        class: 'lc-slider-track',
        attrs: {
            role: 'slider',
            tabindex: '0',
            'aria-label': o.label,
            'aria-valuemin': '0',
            'aria-valuemax': String(n - 1),
            style: `--lc-stops: ${n}`
        }
    }, [
        rail,
        el('div', {
            class: 'lc-slider-stops'
        }, stops)
    ]);
    const now = el('span', {
        class: 'lc-slider-now'
    });
    const card = el('div', {
        class: 'lc-card lc-slider',
        attrs: {
            'data-ui': `slider-${o.name}`,
            hidden: ''
        }
    }, [
        el('div', {
            class: 'lc-slider-title',
            text: `${t('{label}:', {
                label: o.label
            })} `
        }, [
            now
        ]),
        track
    ]);
    let anchor = null;
    let dragging = false;
    let shown = -1;
    let chosen = null;
    const setThumb = (pos)=>{
        const p = Math.min(n - 1, Math.max(0, pos));
        if (Math.abs(p - shown) < 1e-3) return;
        shown = p;
        thumb.style.left = `${p / Math.max(1, n - 1) * 100}%`;
        const near = Math.round(p);
        track.setAttribute('aria-valuenow', String(near));
        track.setAttribute('aria-valuetext', o.stops[near].label);
        now.textContent = o.stops[near].label;
        stops.forEach((s, i)=>s.classList.toggle('lc-on', i === near));
    };
    const posAt = (clientX)=>{
        const r = rail.getBoundingClientRect();
        return Math.min(n - 1, Math.max(0, (clientX - r.left) / Math.max(1, r.width) * (n - 1)));
    };
    const pick = (i)=>{
        const k = Math.min(n - 1, Math.max(0, i));
        chosen = k;
        card.classList.add('lc-settling');
        setThumb(k);
        o.choose(k);
    };
    rail.addEventListener('pointerdown', (e)=>{
        dragging = true;
        card.classList.remove('lc-settling');
        rail.setPointerCapture(e.pointerId);
        const p = posAt(e.clientX);
        setThumb(p);
        o.scrub(p);
        e.preventDefault();
    });
    rail.addEventListener('pointermove', (e)=>{
        if (!dragging) return;
        const p = posAt(e.clientX);
        setThumb(p);
        o.scrub(p);
    });
    const release = (e)=>{
        if (!dragging) return;
        dragging = false;
        pick(Math.round(posAt(e.clientX)));
    };
    rail.addEventListener('pointerup', release);
    rail.addEventListener('pointercancel', release);
    track.addEventListener('keydown', (e)=>{
        const at = chosen ?? Math.round(o.position());
        const step = {
            ArrowRight: 1,
            ArrowUp: 1,
            ArrowLeft: -1,
            ArrowDown: -1
        };
        if (e.key in step) pick(at + step[e.key]);
        else if (e.key === 'Home') pick(0);
        else if (e.key === 'End') pick(n - 1);
        else if (e.key === 'Escape' || e.key === 'Enter') {
            api.close();
            anchor?.focus();
        } else return;
        e.preventDefault();
        e.stopPropagation();
    });
    const away = (e)=>{
        const t = e.target;
        if (t && (card.contains(t) || anchor?.contains(t))) return;
        api.close();
    };
    const escape = (e)=>{
        if (e.key === 'Escape') api.close();
    };
    const api = {
        el: card,
        get isOpen () {
            return !card.hidden;
        },
        open (at) {
            anchor = at;
            card.hidden = false;
            at.setAttribute('aria-expanded', 'true');
            const r = at.getBoundingClientRect();
            card.style.top = `${Math.round(r.bottom + 8)}px`;
            card.style.right = `${Math.max(8, Math.round(window.innerWidth - r.right - 40))}px`;
            shown = -1;
            chosen = null;
            card.classList.remove('lc-settling');
            api.refresh();
            document.addEventListener('pointerdown', away, true);
            document.addEventListener('keydown', escape);
            track.focus({
                preventScroll: true
            });
        },
        close () {
            if (card.hidden) return;
            card.hidden = true;
            dragging = false;
            anchor?.setAttribute('aria-expanded', 'false');
            document.removeEventListener('pointerdown', away, true);
            document.removeEventListener('keydown', escape);
        },
        toggle (at) {
            if (api.isOpen) api.close();
            else api.open(at);
        },
        refresh () {
            if (card.hidden || dragging) return;
            setThumb(chosen ?? o.position());
        }
    };
    return api;
}
