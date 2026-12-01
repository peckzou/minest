import { RARITY_INFO, SLOT_INFO } from '../../../school/gear.js';
import { clamp } from '../../../school/hero-logic.js';
import { el } from '../../dom.js';
import { say as tx } from './labels.js';
if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL("./hero.css", import.meta.url).href }));
const LIMIT = 14;
export function createFx(parent, view) {
    const root = el('div', {
        class: 'lc-hero-fx',
        attrs: {
            'data-ui': 'hero-fx',
            'aria-live': 'polite'
        }
    });
    parent.append(root);
    const offset = ()=>{
        const c = view.canvas.getBoundingClientRect();
        const r = root.getBoundingClientRect();
        return {
            x: c.left - r.left,
            y: c.top - r.top
        };
    };
    const add = (node, lifeMs)=>{
        while(root.childElementCount >= LIMIT)root.firstElementChild?.remove();
        root.append(node);
        const gone = ()=>node.remove();
        node.addEventListener('animationend', (e)=>{
            if (e.target === node) gone();
        });
        setTimeout(gone, lifeMs + 400);
    };
    const tagEl = el('div', {
        class: 'lc-hero-tag',
        attrs: {
            'data-ui': 'hero-tag',
            hidden: ''
        }
    });
    root.append(tagEl);
    let tagText = '';
    let tagX = -1e9, tagY = -1e9;
    return {
        say (text, color, at, delayMs = 0, lane = 0, big = false) {
            const o = offset();
            const n = el('div', {
                class: `lc-hero-float${big ? ' lc-hero-float-big' : ''}`,
                text,
                attrs: {
                    style: `left:${at[0] + o.x + (lane - 1) * 46}px;top:${at[1] + o.y - lane * 12}px;color:${color};animation-delay:${delayMs}ms`
                }
            });
            add(n, 1900 + delayMs);
        },
        flyCard (g, from, to, ms, motion) {
            const info = RARITY_INFO[g.rarity];
            const card = el('div', {
                class: 'lc-hero-card',
                attrs: {
                    'data-ui': 'hero-card',
                    style: `--rarity:${info.color}`
                }
            }, [
                el('span', {
                    class: 'lc-hero-card-icon',
                    text: g.icon
                }),
                el('span', {
                    class: 'lc-hero-card-name',
                    text: tx(g.name)
                }),
                el('span', {
                    class: 'lc-hero-card-slot',
                    text: `${tx(info)} · ${tx(SLOT_INFO[g.slot])}`
                })
            ]);
            const o = offset();
            const tx0 = to[0] + o.x, ty0 = to[1] + o.y;
            add(card, ms + 900);
            const fromX = from ? from.x - root.getBoundingClientRect().left : tx0;
            const fromY = from ? from.y - root.getBoundingClientRect().top : ty0 - 90;
            if (!motion || !card.animate || !from) {
                card.style.left = `${tx0}px`;
                card.style.top = `${ty0 - 40}px`;
                card.animate?.([
                    {
                        opacity: 0,
                        transform: 'translate(-50%, -50%) scale(0.9)'
                    },
                    {
                        opacity: 1,
                        transform: 'translate(-50%, -50%) scale(1)',
                        offset: 0.3
                    },
                    {
                        opacity: 1,
                        offset: 0.7
                    },
                    {
                        opacity: 0
                    }
                ], {
                    duration: ms + 500,
                    fill: 'forwards'
                });
                return;
            }
            const midX = (fromX + tx0) / 2;
            const midY = Math.min(fromY, ty0) - clamp(Math.abs(tx0 - fromX) * 0.25 + 60, 60, 180);
            card.style.left = '0px';
            card.style.top = '0px';
            const at = (x, y, s, rot)=>`translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s}) rotate(${rot}deg)`;
            card.animate([
                {
                    transform: at(fromX, fromY, 0.4, -12),
                    opacity: 0,
                    easing: 'cubic-bezier(.2,.9,.3,1.2)'
                },
                {
                    transform: at(fromX, fromY, 1.15, -6),
                    opacity: 1,
                    offset: 0.16,
                    easing: 'cubic-bezier(.45,0,.6,1)'
                },
                {
                    transform: at(midX, midY, 1.2, 6),
                    opacity: 1,
                    offset: 0.52,
                    easing: 'cubic-bezier(.5,0,.9,.5)'
                },
                {
                    transform: at(tx0, ty0 - 30, 0.28, 0),
                    opacity: 1,
                    offset: 0.98
                },
                {
                    transform: at(tx0, ty0 - 30, 0.05, 0),
                    opacity: 0
                }
            ], {
                duration: ms + 80,
                fill: 'forwards'
            });
        },
        flash (color, motion) {
            const n = el('div', {
                class: `lc-hero-flash${motion ? '' : ' lc-hero-flash-soft'}`,
                attrs: {
                    style: `--flash:${color}`
                }
            });
            add(n, 700);
        },
        banner (title, sub, color) {
            const n = el('div', {
                class: 'lc-hero-banner',
                attrs: {
                    'data-ui': 'hero-banner',
                    style: `--banner:${color}`
                }
            }, [
                el('div', {
                    class: 'lc-hero-banner-title',
                    text: title
                }),
                el('div', {
                    class: 'lc-hero-banner-sub',
                    text: sub
                })
            ]);
            add(n, 2300);
        },
        tapRing (x, y) {
            const o = offset();
            add(el('div', {
                class: 'lc-hero-tap',
                attrs: {
                    style: `left:${x + o.x}px;top:${y + o.y}px`
                }
            }), 600);
        },
        tag (at, text) {
            if (!at) {
                if (!tagEl.hasAttribute('hidden')) tagEl.setAttribute('hidden', '');
                return;
            }
            if (text !== tagText) {
                tagText = text;
                tagEl.textContent = text;
            }
            if (tagEl.hasAttribute('hidden')) tagEl.removeAttribute('hidden');
            if (Math.abs(at[0] - tagX) < 1 && Math.abs(at[1] - tagY) < 1) return;
            tagX = at[0];
            tagY = at[1];
            const o = offset();
            tagEl.style.transform = `translate(${(at[0] + o.x).toFixed(0)}px, ${(at[1] + o.y).toFixed(0)}px) translate(-50%, -100%)`;
        },
        dispose () {
            root.remove();
        }
    };
}
