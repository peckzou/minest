import { LANG_NAMES, LANGS, t } from '../i18n/index.js';
import { ISLAND_KIND_NAMES, ISLAND_KINDS } from '../terrain/kinds.js';
import { CHARACTER_NAMES, CHARACTERS } from '../townmaker/character.js';
import { el, iconButton, isPhone, setIcon } from './dom.js';
import { setDot } from './dots.js';
import { icon } from './icons.js';
import { track } from '../app/analytics.js';
export const COFFEE_URL = 'https://ko-fi.com/yaoderek';
const capital = (s)=>s[0].toUpperCase() + s.slice(1);
export const whyNotHere = ()=>({
        harbour: t('This island has no coast for a harbour.'),
        marble: t('This island has no room for a forum.'),
        castle: t('This island has no room for a castle.'),
        market: t('This island has no room for a market.'),
        river: t('This island has no river long enough.'),
        farming: t('This island has no room for farms.'),
        hill: t('This island has no high ground.'),
        gardens: t('This island has no room for gardens.')
    });
export function createMenu(actions) {
    const panel = el('div', {
        class: 'lc-pop lc-menu',
        attrs: {
            role: 'menu',
            hidden: '',
            'data-ui': 'menu'
        }
    });
    const button = iconButton('menu', t('Menu'), {
        class: 'lc-round',
        attrs: {
            'aria-haspopup': 'menu',
            'aria-expanded': 'false',
            'data-ui': 'menu-button'
        }
    });
    const file = el('input', {
        attrs: {
            type: 'file',
            accept: '.littlecity,.txt,text/plain',
            hidden: '',
            'data-ui': 'town-file'
        }
    });
    file.addEventListener('change', ()=>{
        const chosen = file.files?.[0];
        file.value = '';
        if (chosen) actions.openTownFile(chosen);
    });
    let pending = null;
    const callOff = ()=>{
        pending?.abort();
        pending = null;
        panel.classList.remove('lc-working');
    };
    const choose = (row, run)=>{
        callOff();
        const ctl = new AbortController();
        const work = run(ctl.signal);
        if (!(work instanceof Promise)) return api.close();
        pending = ctl;
        row.classList.add('lc-busy');
        row.setAttribute('aria-busy', 'true');
        panel.classList.add('lc-working');
        const done = ()=>{
            if (pending !== ctl) return;
            pending = null;
            api.close();
        };
        work.then(done, done);
    };
    const item = (id, iconId, label, run, keepOpen = false)=>{
        const row = iconButton(iconId, label, {
            class: 'lc-menu-item',
            showLabel: true,
            attrs: {
                role: 'menuitem',
                'data-menu': id
            },
            on: {
                click: ()=>{
                    actions.tried?.(id);
                    if (!keepOpen) api.close();
                    run();
                }
            }
        });
        if (actions.dot?.(id)) setDot(row, true);
        return row;
    };
    const kindItem = (id, iconId, label, run)=>{
        const row = iconButton(iconId, label, {
            class: 'lc-menu-item',
            showLabel: true,
            attrs: {
                role: 'menuitem',
                'data-menu': id
            },
            on: {
                click: ()=>choose(row, run)
            }
        });
        return row;
    };
    const back = (id, to)=>el('div', {
            class: 'lc-confirm-buttons'
        }, [
            el('button', {
                class: 'lc-text-btn',
                text: t('Back'),
                attrs: {
                    type: 'button',
                    'data-menu': id
                },
                on: {
                    click: ()=>{
                        callOff();
                        to();
                    }
                }
            })
        ]);
    const leaving = ()=>actions.hasTown() ? el('small', {
            text: actions.myTowns ? t('The town you have now stays in My towns.') : t('The town you have now will be gone.')
        }) : null;
    const volume = (id, iconId, label, value, set)=>{
        const range = el('input', {
            attrs: {
                type: 'range',
                min: '0',
                max: '100',
                step: '5',
                value: String(Math.round(value * 100)),
                'aria-label': id === 'music' ? t('Music volume') : t('Sounds volume'),
                'data-ui': `volume-${id}`
            }
        });
        range.addEventListener('input', ()=>set(Number(range.value) / 100));
        return el('label', {
            class: 'lc-menu-volume'
        }, [
            el('span', {
                class: 'lc-btn-icon',
                html: icon(iconId)
            }),
            el('span', {
                class: 'lc-menu-volume-label',
                text: label
            }),
            range
        ]);
    };
    const showItems = ()=>{
        const showSound = (on)=>{
            setIcon(sound, on ? 'sound-on' : 'sound-off');
            sound.querySelector('.lc-btn-label').textContent = on ? t('Sound: on') : t('Sound: off');
            sound.setAttribute('aria-label', on ? t('Sound: on') : t('Sound: off'));
            sounds?.classList.toggle('lc-menu-volume-off', !on);
            music?.classList.toggle('lc-menu-volume-off', !on);
        };
        const soundOn = actions.sound();
        const sound = item('sound', soundOn ? 'sound-on' : 'sound-off', soundOn ? t('Sound: on') : t('Sound: off'), ()=>{
            const next = !actions.sound();
            actions.setSound(next);
            showSound(next);
        }, true);
        const music = actions.musicVolume && actions.setMusicVolume ? volume('music', 'music', t('Music'), actions.musicVolume(), (v)=>{
            actions.setMusicVolume(v);
            if (v > 0 && !actions.sound()) {
                actions.setSound(true);
                showSound(true);
            }
        }) : null;
        const sounds = actions.soundVolume && actions.setSoundVolume ? volume('sound', 'volume', t('Sounds'), actions.soundVolume(), (v)=>{
            actions.setSoundVolume(v);
            if (v > 0 && !actions.sound()) {
                actions.setSound(true);
                showSound(true);
            }
        }) : null;
        sounds?.classList.toggle('lc-menu-volume-off', !soundOn);
        music?.classList.toggle('lc-menu-volume-off', !soundOn);
        const label = (on)=>on ? t('Rebuild: on') : t('Rebuild: off');
        const rebuild = actions.rebuild && actions.setRebuild ? item('rebuild', 'mend', label(actions.rebuild()), ()=>{
            const next = !actions.rebuild();
            actions.setRebuild(next);
            rebuild.querySelector('.lc-btn-label').textContent = label(next);
            rebuild.setAttribute('aria-label', label(next));
        }, true) : null;
        const raidLabel = (on)=>on ? t('Raiders: on') : t('Raiders: off');
        const raiders = actions.raiders && actions.setRaiders ? item('raiders', 'raid', raidLabel(actions.raiders()), ()=>{
            const next = !actions.raiders();
            actions.setRaiders(next);
            raiders.querySelector('.lc-btn-label').textContent = raidLabel(next);
            raiders.setAttribute('aria-label', raidLabel(next));
        }, true) : null;
        const statsLabel = (on)=>on ? t('Town stats: on') : t('Town stats: off');
        const stats = actions.stats && actions.setStats ? item('stats', 'people', statsLabel(actions.stats()), ()=>{
            const next = !actions.stats();
            actions.setStats(next);
            stats.querySelector('.lc-btn-label').textContent = statsLabel(next);
            stats.setAttribute('aria-label', statsLabel(next));
        }, true) : null;
        panel.replaceChildren(...actions.guide && actions.showGuide?.() ? [
            item('guide', 'guide', t('Almanac'), actions.guide)
        ] : [], item('grow', 'grow', t('Grow a town'), showGrow, true), el('div', {
            class: 'lc-menu-rule'
        }), ...actions.myTowns ? [
            item('towns', 'towns', t('My towns'), actions.myTowns)
        ] : [], item('new', 'island', t('New island'), showIslandKinds, true), item('share', 'share', t('Share link'), actions.shareLink), item('postcard', 'postcard', t('Postcard'), actions.postcard), el('div', {
            class: 'lc-menu-rule'
        }), item('download', 'download', t('Save town to a file'), actions.downloadTown), item('open', 'open', t('Open a town file'), ()=>file.click()), el('div', {
            class: 'lc-menu-rule'
        }), ...music ? [
            music
        ] : [], sound, ...sounds ? [
            sounds
        ] : [], ...rebuild ? [
            rebuild
        ] : [], ...raiders ? [
            raiders
        ] : [], ...stats ? [
            stats
        ] : [], ...actions.language ? [
            el('div', {
                class: 'lc-menu-rule'
            }),
            item('language', 'language', t('Language'), showLanguages, true)
        ] : [], ...isPhone() ? [
            el('div', {
                class: 'lc-menu-rule'
            }),
            item('coffee', 'coffee', t('Buy me a coffee'), ()=>{
                track('coffee_clicked', {
                    from: 'menu'
                });
                window.open(COFFEE_URL, '_blank', 'noopener');
            })
        ] : []);
    };
    const showGrow = ()=>{
        actions.townKindsHere(()=>{});
        panel.replaceChildren(el('div', {
            class: 'lc-confirm lc-choice',
            attrs: {
                'data-ui': 'grow-choice'
            }
        }, [
            el('p', {
                text: t('Grow a town')
            }),
            item('grow-here', 'grow', t('On this island'), ()=>showTownKinds('here'), true),
            item('grow-new', 'island', t('On a new island'), ()=>showTownKinds('new'), true),
            back('grow-back', showItems)
        ]));
    };
    const showTownKinds = (where)=>{
        const rows = new Map();
        const why = el('small', {
            class: 'lc-kind-why',
            attrs: {
                'data-ui': 'kind-why',
                role: 'status',
                hidden: ''
            }
        });
        const mark = (kind, ok)=>{
            const row = rows.get(kind);
            row.disabled = ok === null;
            row.setAttribute('aria-disabled', String(ok !== true));
            if (ok === null) row.setAttribute('aria-busy', 'true');
            else row.removeAttribute('aria-busy');
            row.dataset.can = ok === null ? 'checking' : String(ok);
            row.title = ok === false ? whyNotHere()[kind] : '';
        };
        const grow = (kind)=>(signal)=>where === 'here' ? actions.growTown(kind, signal) : actions.growNewIsland(kind, signal);
        for (const kind of CHARACTERS){
            const row = kindItem(`town-${kind}`, `town-${kind}`, t(capital(CHARACTER_NAMES[kind])), grow(kind));
            row.addEventListener('click', (e)=>{
                if (row.dataset.can !== 'false') return;
                e.stopImmediatePropagation();
                e.preventDefault();
                why.textContent = whyNotHere()[kind];
                why.removeAttribute('hidden');
            }, true);
            rows.set(kind, row);
        }
        const any = kindItem('town-any', 'dice', t('Surprise me'), grow(null));
        any.classList.add('lc-kind-any');
        const screen = el('div', {
            class: 'lc-confirm lc-choice lc-kinds lc-kinds-wide',
            attrs: {
                'data-ui': 'town-kinds',
                'data-where': where
            }
        }, [
            el('p', {
                text: t('What kind of town?')
            }),
            where === 'new' ? leaving() : null,
            el('div', {
                class: 'lc-kind-grid'
            }, [
                any,
                ...rows.values()
            ]),
            why,
            back('town-back', showGrow)
        ]);
        panel.replaceChildren(screen);
        if (where === 'here') {
            const can = actions.townKindsHere((kind, ok)=>{
                if (panel.contains(screen)) mark(kind, ok);
            });
            for (const kind of CHARACTERS)mark(kind, can[kind]);
        }
    };
    const showIslandKinds = ()=>{
        panel.replaceChildren(el('div', {
            class: 'lc-confirm lc-choice lc-kinds',
            attrs: {
                'data-ui': 'confirm'
            }
        }, [
            el('p', {
                text: t('What kind of island?')
            }),
            leaving(),
            kindItem('new-yes', 'dice', t('Surprise me'), (signal)=>actions.newIsland(null, signal)),
            ...ISLAND_KINDS.map((kind)=>kindItem(`island-${kind}`, `isle-${kind}`, t(ISLAND_KIND_NAMES[kind]), (signal)=>actions.newIsland(kind, signal))),
            back('new-back', showItems)
        ]));
    };
    const showLanguages = ()=>{
        const language = actions.language;
        const now = language.current();
        panel.replaceChildren(el('div', {
            class: 'lc-confirm lc-choice',
            attrs: {
                'data-ui': 'languages'
            }
        }, [
            el('p', {
                text: t('Language')
            }),
            ...LANGS.map((lang)=>{
                const row = item(`lang-${lang}`, lang === now ? 'tick' : 'language', LANG_NAMES[lang], ()=>{
                    if (lang !== now) language.choose(lang);
                });
                row.setAttribute('lang', lang === 'zh' ? 'zh-Hans' : lang);
                if (lang === now) row.setAttribute('aria-current', 'true');
                return row;
            }),
            back('language-back', showItems)
        ]));
    };
    const api = {
        button,
        el: panel,
        file,
        get isOpen () {
            return !panel.hasAttribute('hidden');
        },
        open () {
            showItems();
            panel.removeAttribute('hidden');
            button.setAttribute('aria-expanded', 'true');
        },
        close () {
            callOff();
            panel.setAttribute('hidden', '');
            button.setAttribute('aria-expanded', 'false');
        }
    };
    button.addEventListener('click', ()=>api.isOpen ? api.close() : api.open());
    return api;
}
