import { BUILDING_GROUPS, collectable, progress } from '../guide/collection.js';
import { ENTRIES, GROUPS } from '../guide/entries.js';
import { mischiefGuideSection } from './mischief.js';
import { contentsOf, holds, propsOf } from '../guide/proof.js';
import { track } from '../app/analytics.js';
import { t } from '../i18n/index.js';
import { el, iconButton } from './dom.js';
import { createClipPlayer } from './guide-clips.js';
import { icon } from './icons.js';
if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL("./guide.css", import.meta.url).href }));
import { festivalStyle } from '../style/festival-style.js';
const SWIPE_CLOSE_PX = 90;
const FLICK_PX_PER_MS = 0.6;
export function pictureUrl(id) {
    if (id === 'festival' && festivalStyle() === 'spring') return `${"./"}guide/spring/festival.webp`;
    return `${"./"}guide/${id}.webp`;
}
export function createGuide(host) {
    const button = iconButton('guide', t('Almanac'), {
        class: 'lc-round',
        title: t('Almanac: special buildings and how to get them'),
        attrs: {
            'aria-expanded': 'false',
            'aria-controls': 'lc-guide',
            'data-ui': 'guide-button'
        }
    });
    const close = iconButton('close', t('Close the almanac'), {
        class: 'lc-guide-close',
        attrs: {
            'data-ui': 'guide-close'
        }
    });
    const built = el('span', {
        class: 'lc-guide-built-n'
    });
    const bar = el('span', {
        class: 'lc-guide-bar-fill'
    });
    const tally = el('div', {
        class: 'lc-guide-progress',
        attrs: {
            'data-ui': 'almanac-progress'
        }
    }, [
        built,
        el('span', {
            class: 'lc-guide-bar',
            attrs: {
                'aria-hidden': 'true'
            }
        }, [
            bar
        ])
    ]);
    const scroller = el('div', {
        class: 'lc-guide-pages',
        attrs: {
            tabindex: '0',
            'aria-label': t('Special buildings')
        }
    });
    const panel = el('aside', {
        class: 'lc-guide',
        attrs: {
            id: 'lc-guide',
            role: 'dialog',
            'aria-modal': 'false',
            'aria-labelledby': 'lc-guide-title',
            hidden: '',
            'data-ui': 'guide'
        }
    }, [
        el('div', {
            class: 'lc-guide-grip',
            attrs: {
                'aria-hidden': 'true'
            }
        }),
        el('header', {
            class: 'lc-guide-head'
        }, [
            el('div', {
                class: 'lc-guide-titles'
            }, [
                el('h2', {
                    text: t('Almanac'),
                    attrs: {
                        id: 'lc-guide-title'
                    }
                }),
                el('p', {
                    text: t('Special buildings and the things your town does, and how to get them')
                }),
                tally
            ]),
            close
        ]),
        scroller
    ]);
    const sheet = ()=>getComputedStyle(panel).getPropertyValue('--lc-guide-sheet').trim() === '1';
    const coarse = typeof matchMedia === 'function' ? matchMedia('(pointer: coarse)') : null;
    const clips = createClipPlayer(scroller, {
        phone: ()=>sheet() || coarse?.matches === true
    });
    const cards = new Map();
    const counts = new Map();
    const tick = icon('tick');
    const stamp = icon('stamp');
    for (const group of GROUPS){
        const entries = ENTRIES.filter((e)=>e.group === group.id);
        if (entries.length === 0) continue;
        const list = el('ul', {
            class: 'lc-guide-list'
        });
        for (const entry of entries){
            const collect = collectable(entry.id);
            const still = el('img', {
                class: 'lc-guide-picture',
                attrs: {
                    src: pictureUrl(entry.id),
                    alt: '',
                    loading: 'lazy',
                    decoding: 'async',
                    width: '180',
                    height: '135',
                    draggable: 'false'
                }
            });
            const shot = collect ? el('span', {
                class: 'lc-guide-shot'
            }, [
                still
            ]) : null;
            if (shot) clips.add(entry.id, shot, still);
            const card = el('li', {
                class: 'lc-guide-entry',
                attrs: {
                    'data-entry': entry.id,
                    ...collect ? {
                        'data-collect': ''
                    } : {}
                }
            }, [
                shot ?? still,
                el('div', {
                    class: 'lc-guide-words'
                }, [
                    el('h4', {}, [
                        el('span', {
                            text: t(entry.name)
                        }),
                        collect ? el('span', {
                            class: 'lc-guide-stamp',
                            html: stamp,
                            title: t('You have built this'),
                            attrs: {
                                'aria-label': t('you have built this')
                            }
                        }) : entry.group === 'auto' ? null : el('span', {
                            class: 'lc-guide-tick',
                            html: tick,
                            title: t('In your town'),
                            attrs: {
                                'aria-label': t('in your town')
                            }
                        })
                    ]),
                    entry.when ? el('p', {
                        class: 'lc-guide-when',
                        text: t(entry.when)
                    }) : null,
                    el('p', {
                        text: t(entry.how)
                    })
                ])
            ]);
            cards.set(entry.id, {
                entry,
                card
            });
            list.append(card);
        }
        const count = el('span', {
            class: 'lc-guide-count'
        });
        if (group.id !== 'auto') counts.set(group.id, count);
        scroller.append(el('section', {
            class: `lc-guide-group lc-guide-${group.id}`,
            attrs: {
                'data-group': group.id
            }
        }, [
            group.id === 'auto' ? null : el('h3', {}, [
                el('span', {
                    text: t(group.title)
                }),
                count
            ]),
            list
        ]));
    }
    scroller.append(mischiefGuideSection());
    let town = null;
    let props = null;
    let shownShape = null;
    const found = new Set();
    const refresh = ()=>{
        const shape = host.shape();
        if (shape !== shownShape || !town) {
            shownShape = shape;
            town = {
                ...contentsOf(shape, null),
                props
            };
        } else town = {
            ...town,
            props
        };
        found.clear();
        for (const { entry, card } of cards.values()){
            if (entry.group === 'auto') continue;
            const has = holds(entry.proof, town);
            const on = has ?? card.hasAttribute('data-found');
            card.toggleAttribute('data-found', on);
            if (on) found.add(entry.id);
        }
        stamps();
    };
    const stamps = ()=>{
        const mine = host.built?.() ?? new Set();
        for (const { entry, card } of cards.values())if (collectable(entry.id)) card.toggleAttribute('data-built', mine.has(entry.id));
        for (const [group, count] of counts){
            const all = ENTRIES.filter((e)=>e.group === group);
            const has = BUILDING_GROUPS.has(group) ? mine : found;
            const got = all.filter((e)=>has.has(e.id)).length;
            count.textContent = got ? t('{got} of {all}', {
                got,
                all: all.length
            }) : '';
        }
        const { got, all } = progress(mine);
        built.textContent = t('Built {got} / {all}', {
            got,
            all
        });
        bar.style.width = got === 0 ? '0' : `${Math.max(4, got / Math.max(1, all) * 100).toFixed(1)}%`;
    };
    let stale = true;
    let scrollTop = 0;
    const api = {
        button,
        el: panel,
        get isOpen () {
            return !panel.hasAttribute('hidden');
        },
        open () {
            if (api.isOpen) return;
            track('guide_opened');
            panel.removeAttribute('hidden');
            panel.parentElement?.classList.add('lc-guide-open');
            panel.style.translate = '';
            button.setAttribute('aria-expanded', 'true');
            scroller.scrollTop = scrollTop;
            if (stale) {
                stale = false;
                refresh();
            }
            scroller.focus({
                preventScroll: true
            });
            clips.setOpen(true);
        },
        openAt (id) {
            api.open();
            const card = cards.get(id)?.card;
            if (!card) return;
            scroller.scrollTop = Math.max(0, card.offsetTop - scroller.offsetTop - 12);
            card.classList.remove('lc-guide-flash');
            void card.offsetWidth;
            card.classList.add('lc-guide-flash');
        },
        close () {
            if (!api.isOpen) return false;
            clips.setOpen(false);
            scrollTop = scroller.scrollTop;
            const hadFocus = panel.contains(document.activeElement);
            panel.setAttribute('hidden', '');
            panel.parentElement?.classList.remove('lc-guide-open');
            button.setAttribute('aria-expanded', 'false');
            if (hadFocus) button.focus({
                preventScroll: true
            });
            return true;
        },
        toggle () {
            if (!api.close()) api.open();
        },
        townChanged () {
            stale = true;
            if (api.isOpen) {
                stale = false;
                refresh();
            }
        },
        dressed (dressing) {
            props = propsOf(dressing);
            api.townChanged();
        },
        collectionChanged () {
            if (api.isOpen) stamps();
            else stale = true;
        },
        found: ()=>{
            if (stale) {
                stale = false;
                refresh();
            }
            return [
                ...found
            ];
        },
        clips: ()=>clips.playing(),
        dispose () {
            clips.dispose();
            panel.remove();
            button.remove();
        }
    };
    button.addEventListener('click', ()=>api.toggle());
    close.addEventListener('click', ()=>api.close());
    panel.addEventListener('keydown', (e)=>{
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        api.close();
    });
    let swipe = null;
    panel.addEventListener('touchstart', (e)=>{
        if (e.touches.length !== 1 || !sheet()) return;
        const head = !scroller.contains(e.target);
        swipe = {
            y: e.touches[0].clientY,
            t: e.timeStamp,
            dy: 0,
            fromTop: head || scroller.scrollTop <= 0
        };
    }, {
        passive: true
    });
    panel.addEventListener('touchmove', (e)=>{
        if (!swipe || !swipe.fromTop) return;
        const dy = e.touches[0].clientY - swipe.y;
        if (dy <= 0 && swipe.dy === 0) {
            swipe = null;
            return;
        }
        swipe.dy = Math.max(0, dy);
        panel.style.translate = `0 ${swipe.dy}px`;
        panel.classList.add('lc-guide-dragging');
        if (e.cancelable) e.preventDefault();
    }, {
        passive: false
    });
    const endSwipe = (e)=>{
        if (!swipe) return;
        const { dy, t } = swipe;
        swipe = null;
        panel.classList.remove('lc-guide-dragging');
        if (dy > SWIPE_CLOSE_PX || dy > 24 && dy / Math.max(1, e.timeStamp - t) > FLICK_PX_PER_MS) api.close();
        panel.style.translate = '';
    };
    panel.addEventListener('touchend', endSwipe);
    panel.addEventListener('touchcancel', endSwipe);
    return api;
}
