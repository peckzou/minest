import { cellFloorCenter, CELL_H } from '../core/grid.js';
import { compose, rotationZ, translation } from '../core/mat4.js';
import { locale, say, t } from '../i18n/index.js';
import { el } from './dom.js';
const sentence = (s)=>s ? s.charAt(0).toLocaleUpperCase(locale()) + s.slice(1) : s;
export function createFeedback(layer) {
    const toasts = el('div', {
        class: 'lc-toasts',
        attrs: {
            'aria-live': 'polite'
        }
    });
    let lastToast = null;
    return {
        el: toasts,
        toast (line) {
            const text = say(line);
            if (lastToast?.isConnected && lastToast.textContent === text) lastToast.remove();
            const node = el('div', {
                class: 'lc-card lc-toast',
                text,
                attrs: {
                    'data-ui': 'toast'
                }
            });
            node.addEventListener('animationend', ()=>node.remove());
            lastToast = node;
            toasts.append(node);
        },
        banner (text, buttons) {
            const node = el('div', {
                class: 'lc-card lc-banner',
                attrs: {
                    'data-ui': 'banner'
                }
            }, [
                el('span', {
                    text: say(text)
                })
            ]);
            const close = ()=>node.remove();
            for (const b of buttons){
                node.append(el('button', {
                    class: `lc-text-btn${b.primary ? ' lc-primary' : ''}`,
                    text: b.label,
                    attrs: {
                        type: 'button'
                    },
                    on: {
                        click: ()=>{
                            close();
                            b.run();
                        }
                    }
                }));
            }
            toasts.append(node);
            return close;
        },
        linkBox (text, link) {
            const input = el('input', {
                attrs: {
                    type: 'text',
                    readonly: '',
                    value: link,
                    'aria-label': t('Link')
                }
            });
            const node = el('div', {
                class: 'lc-card lc-link-box',
                attrs: {
                    'data-ui': 'link-box'
                }
            }, [
                el('span', {
                    text
                }),
                input,
                el('button', {
                    class: 'lc-text-btn',
                    text: t('Done'),
                    attrs: {
                        type: 'button'
                    },
                    on: {
                        click: ()=>node.remove()
                    }
                })
            ]);
            toasts.append(node);
            input.focus();
            input.select();
        },
        refuse (reason, x, y) {
            const node = el('div', {
                class: 'lc-puff',
                text: sentence(say(reason)),
                attrs: {
                    'data-ui': 'refusal'
                }
            });
            layer.append(node);
            const w = node.offsetWidth, h = node.offsetHeight;
            const left = Math.min(Math.max(6, x - w / 2), Math.max(6, layer.clientWidth - w - 6));
            const top = Math.max(6, y - h - 18);
            node.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
            node.addEventListener('animationend', ()=>node.remove());
        }
    };
}
export function wiggle(stage, structure, cell, ms = 320) {
    const handle = stage.liftStructure(structure);
    if (!handle) return;
    const [cx, cy, cz] = cellFloorCenter(cell);
    const pivot = translation(cx, cy, cz);
    const back = translation(-cx, -cy, -cz);
    const lift = translation(0, CELL_H * 0.04, 0);
    const start = performance.now();
    const step = (now)=>{
        const t = Math.min(1, (now - start) / ms);
        if (t >= 1) {
            handle.release();
            return;
        }
        const angle = Math.sin(t * Math.PI * 4) * (1 - t) * 0.09;
        handle.setMatrix(compose(handle.base, pivot, lift, rotationZ(angle), back));
        requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}
