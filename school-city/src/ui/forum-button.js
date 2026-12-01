import { t } from '../i18n/index.js';
import { el } from './dom.js';
import { icon } from './icons.js';
if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL("./forum-button.css", import.meta.url).href }));
function devForum() {
    if (!false) return '';
    try {
        return new URLSearchParams(location.search).get('forum') ?? '';
    } catch  {
        return '';
    }
}
export const FORUM_URL = (("" ?? '').trim() || devForum()).trim().replace(/\/+$/, '');
export const FORUM_KEY = 'lc:forum';
export const FORUM_TIMEOUT_MS = 10_000;
export function readIdentity(storage) {
    try {
        const v = JSON.parse(storage?.getItem(FORUM_KEY) ?? 'null');
        if (!v || typeof v.id !== 'string' || typeof v.secret !== 'string' || !v.id || !v.secret) return null;
        return {
            id: v.id,
            secret: v.secret,
            ...typeof v.name === 'string' && v.name ? {
                name: v.name
            } : {},
            ...v.posted === true ? {
                posted: true
            } : {}
        };
    } catch  {
        return null;
    }
}
export function badgeText(n) {
    return n >= 100 ? '99+' : String(Math.max(0, Math.floor(n)));
}
function loading() {
    return typeof document !== 'undefined' && document.querySelector('.lc-loading:not([data-state="done"])') !== null;
}
export function createForumButton(opts) {
    const label = t('Global Village');
    const badgeCount = el('span', {
        class: 'lc-forum-badge-n'
    });
    const badge = el('span', {
        class: 'lc-forum-badge',
        attrs: {
            hidden: '',
            'data-ui': 'forum-badge'
        }
    }, [
        el('span', {
            class: 'lc-forum-badge-heart',
            html: icon('heart')
        }),
        badgeCount
    ]);
    const button = el('button', {
        class: 'lc-btn lc-forum-btn',
        title: label,
        attrs: {
            type: 'button',
            'aria-label': label,
            'data-ui': 'forum'
        }
    }, [
        el('span', {
            class: 'lc-btn-icon',
            html: icon('village')
        }),
        el('span', {
            class: 'lc-forum-btn-label',
            text: label
        }),
        badge
    ]);
    const card = el('div', {
        class: 'lc-card lc-forum-pill',
        attrs: {
            hidden: '',
            'data-ui': 'forum-card'
        }
    }, [
        button
    ]);
    let controller = null;
    let loadingModule = null;
    const load = ()=>loadingModule ??= import('../forum/sheet.js').then((m)=>{
            controller = m.createForum({
                base: opts.base,
                app: opts.app,
                storage: opts.storage,
                say: opts.say,
                ...opts.linkBox ? {
                    linkBox: opts.linkBox
                } : {},
                setBadge: (n)=>api.setBadge(n),
                ...opts.changed ? {
                    changed: opts.changed
                } : {}
            });
            opts.parent.append(controller.el);
            return controller;
        }).catch(()=>{
            loadingModule = null;
            opts.say(t("Global Village can't be reached right now."));
            return null;
        });
    const withForum = (run)=>{
        if (controller) run(controller);
        else void load().then((c)=>c && run(c));
    };
    button.addEventListener('click', ()=>withForum((c)=>c.open()));
    let shownOnce = false;
    let newsAsked = false;
    const askNews = ()=>{
        newsAsked = true;
        const me = readIdentity(opts.storage);
        if (!me?.posted) return;
        const f = opts.fetch ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
        if (!f) return;
        const stop = new AbortController();
        const timer = setTimeout(()=>stop.abort(), FORUM_TIMEOUT_MS);
        void f(`${opts.base}/v1/me/news`, {
            headers: {
                Authorization: `Bearer ${me.secret}`
            },
            signal: stop.signal
        }).then((r)=>r.ok ? r.json() : null).then((news)=>{
            if (!news || controller?.isOpen) return;
            const n = (Number(news.likes) || 0) + (Number(news.comments) || 0);
            api.setBadge(n);
        }).catch(()=>undefined).finally(()=>clearTimeout(timer));
    };
    const api = {
        el: card,
        button,
        get isOpen () {
            return controller?.isOpen ?? false;
        },
        open: (tab)=>withForum((c)=>c.open(tab)),
        openPost: (id)=>withForum((c)=>c.openPost(id)),
        visitLink: (id)=>withForum((c)=>c.visitLink(id)),
        publish: ()=>withForum((c)=>c.publish()),
        back: ()=>controller?.back() ?? false,
        setBadge (n) {
            const on = n > 0;
            badge.toggleAttribute('hidden', !on);
            badgeCount.textContent = on ? badgeText(n) : '';
            button.setAttribute('aria-label', on ? t('Global Village: {n} new', {
                n: badgeText(n)
            }) : label);
        },
        frame () {
            if (!shownOnce && !loading()) shownOnce = true;
            const show = shownOnce;
            if (card.hasAttribute('hidden') === show) card.toggleAttribute('hidden', !show);
            if (shownOnce && !newsAsked) askNews();
        }
    };
    return api;
}
export function forumGuideSection() {
    return el('section', {
        class: 'lc-guide-group lc-guide-forum',
        attrs: {
            'data-group': 'forum'
        }
    }, [
        el('h3', {}, [
            el('span', {
                text: t('Global Village')
            })
        ]),
        el('ul', {
            class: 'lc-guide-list'
        }, [
            el('li', {
                class: 'lc-guide-entry',
                attrs: {
                    'data-entry': 'global-village'
                }
            }, [
                el('div', {
                    class: 'lc-guide-picture lc-guide-forum-icon',
                    html: icon('village')
                }),
                el('div', {
                    class: 'lc-guide-words'
                }, [
                    el('h4', {}, [
                        el('span', {
                            text: t('Everyone’s towns')
                        })
                    ]),
                    el('p', {
                        text: t('Press Global Village at the top to see towns other players have posted. Like them, say something, visit them, or make a copy to build on.')
                    }),
                    el('p', {
                        text: t('Post my town shares the town on screen with everyone. Nobody can change your own town.')
                    })
                ])
            ])
        ])
    ]);
}
