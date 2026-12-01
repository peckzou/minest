import { t } from '../i18n/index.js';
import { el, iconButton } from './dom.js';
const KEY = 'lc:welcomed';
function seen() {
    try {
        return localStorage.getItem(KEY) === '1';
    } catch  {
        return false;
    }
}
function remember() {
    try {
        localStorage.setItem(KEY, '1');
    } catch  {}
}
const NONE = {
    waiting: false,
    townChanged () {},
    grown () {},
    dispose () {}
};
export const WELCOME_DELAY = 900;
export function maybeWelcome(root, host) {
    if (seen() || host.hasTown()) return NONE;
    let card = null;
    const remove = ()=>{
        card?.remove();
        card = null;
        window.removeEventListener('pointerdown', outside, true);
    };
    const outside = (e)=>{
        if (card && !host.growing() && !(e.target instanceof Node && card.contains(e.target))) remove();
    };
    let said = null;
    let skip = null;
    const empty = ()=>el('button', {
            class: 'lc-text-btn',
            text: t('Start empty'),
            attrs: {
                type: 'button',
                'data-ui': 'welcome-empty'
            },
            on: {
                click: ()=>{
                    remove();
                    host.emptyIsland();
                }
            }
        });
    const showCompact = (over)=>{
        said = el('span', {
            class: 'lc-welcome-said',
            text: t('A town to start you off')
        });
        skip = el('button', {
            class: 'lc-text-btn lc-primary',
            text: t('Skip'),
            attrs: {
                type: 'button',
                'data-ui': 'welcome-skip'
            },
            on: {
                click: ()=>{
                    said.textContent = t('Finishing…');
                    skip.remove();
                    host.skip?.();
                }
            }
        });
        card = el('div', {
            class: 'lc-card lc-welcome lc-welcome-mini',
            attrs: {
                'data-ui': 'welcome',
                role: 'status',
                'aria-label': t('Welcome to Little City')
            }
        }, [
            said,
            skip,
            empty()
        ]);
        over.append(card);
        window.addEventListener('pointerdown', outside, true);
    };
    const show = ()=>{
        const over = host.compact?.() ?? null;
        if (over) return showCompact(over);
        card = el('div', {
            class: 'lc-card lc-welcome',
            attrs: {
                'data-ui': 'welcome',
                role: 'status',
                'aria-label': t('Welcome to Little City')
            }
        }, [
            iconButton('close', t('Close'), {
                class: 'lc-welcome-close',
                attrs: {
                    'data-ui': 'welcome-close'
                },
                on: {
                    click: remove
                }
            }),
            el('strong', {
                text: t('Welcome to Little City')
            }),
            el('p', {
                text: t('Here is a town to start you off. Build on it, change it, or begin with an empty island.')
            }),
            el('button', {
                class: 'lc-text-btn',
                text: t('Empty island instead'),
                attrs: {
                    type: 'button',
                    'data-ui': 'welcome-empty'
                },
                on: {
                    click: ()=>{
                        remove();
                        host.emptyIsland();
                    }
                }
            })
        ]);
        root.append(card);
        window.addEventListener('pointerdown', outside, true);
    };
    let timer = setTimeout(()=>{
        timer = null;
        remember();
        if (host.hasTown()) return;
        host.growTown();
        show();
    }, WELCOME_DELAY);
    return {
        get waiting () {
            return timer !== null;
        },
        townChanged () {
            if (timer !== null && host.hasTown()) {
                clearTimeout(timer);
                timer = null;
                remember();
            }
        },
        grown () {
            if (!said || !card) return;
            skip?.remove();
            said.textContent = t('It’s yours. Tap to build!');
        },
        dispose () {
            if (timer !== null) clearTimeout(timer);
            timer = null;
            remove();
        }
    };
}
