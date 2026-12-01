import { locale, t } from '../i18n/index.js';
import { el, iconButton } from './dom.js';
import { icon } from './icons.js';
export function whenText(then, now = Date.now()) {
    const s = Math.max(0, (now - then) / 1000);
    if (s < 60) return t('just now');
    const m = Math.floor(s / 60);
    if (m < 60) return t({
        one: 'a minute ago',
        other: '{n} minutes ago'
    }, {
        n: m
    });
    const h = Math.floor(m / 60);
    if (h < 24) return t({
        one: 'an hour ago',
        other: '{n} hours ago'
    }, {
        n: h
    });
    const d = Math.floor(h / 24);
    if (d === 1) return t('yesterday');
    if (d < 14) return t({
        one: 'a day ago',
        other: '{n} days ago'
    }, {
        n: d
    });
    return new Date(then).toLocaleDateString(locale(), {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}
export function createTownsSheet(host, say) {
    const grid = el('div', {
        class: 'lc-towns-grid',
        attrs: {
            'data-ui': 'towns-grid'
        }
    });
    const close = iconButton('close', t('Close'), {
        class: 'lc-round lc-towns-close',
        attrs: {
            'data-towns': 'close'
        },
        on: {
            click: ()=>api.close()
        }
    });
    const panel = el('div', {
        class: 'lc-pop lc-towns',
        attrs: {
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': t('My towns')
        }
    }, [
        el('div', {
            class: 'lc-towns-head'
        }, [
            el('div', {}, [
                el('h2', {
                    text: t('My towns')
                }),
                el('small', {
                    text: t('Every town you make is kept here, in this browser.')
                })
            ]),
            close
        ]),
        grid
    ]);
    const back = el('div', {
        class: 'lc-towns-back',
        attrs: {
            hidden: '',
            'data-ui': 'towns'
        }
    }, [
        panel
    ]);
    back.addEventListener('pointerdown', (e)=>{
        if (e.target === back) api.close();
    });
    back.addEventListener('keydown', (e)=>{
        e.stopPropagation();
        if (e.key === 'Escape') api.close();
    });
    const newCard = ()=>el('button', {
            class: 'lc-town-card lc-town-new',
            attrs: {
                type: 'button',
                'data-towns': 'new'
            },
            on: {
                click: ()=>(api.close(), host.newIsland())
            }
        }, [
            el('span', {
                class: 'lc-town-pic',
                html: icon('island')
            }),
            el('span', {
                class: 'lc-town-new-label',
                text: t('New island')
            })
        ]);
    const card = (town, here)=>{
        const pic = el('button', {
            class: 'lc-town-pic',
            attrs: {
                type: 'button',
                'data-towns': 'open',
                'aria-label': t('Open {name}', {
                    name: town.name
                })
            }
        });
        if (town.thumb) pic.append(el('img', {
            attrs: {
                src: town.thumb,
                alt: '',
                draggable: 'false'
            }
        }));
        else pic.innerHTML = icon('island');
        pic.addEventListener('click', ()=>{
            if (here) return api.close();
            const reason = host.open(town.id);
            if (reason) say(reason);
            else api.close();
        });
        const name = el('input', {
            class: 'lc-town-name',
            attrs: {
                type: 'text',
                value: town.name,
                maxlength: '60',
                'aria-label': t('Town name'),
                'data-towns': 'name',
                spellcheck: 'false'
            }
        });
        const commit = ()=>{
            const v = name.value.trim();
            if (!v) name.value = town.name;
            else if (v !== town.name) {
                town.name = v;
                host.rename(town.id, v);
            }
        };
        name.addEventListener('change', commit);
        name.addEventListener('keydown', (e)=>{
            if (e.key === 'Enter') name.blur();
            if (e.key === 'Escape') {
                name.value = town.name;
                name.blur();
                e.stopPropagation();
            }
        });
        const tools = el('div', {
            class: 'lc-town-tools'
        }, [
            host.post ? iconButton('village', t('Post to Global Village'), {
                class: 'lc-town-tool',
                attrs: {
                    'data-towns': 'post'
                },
                on: {
                    click: ()=>host.post?.(town.id, here)
                }
            }) : null,
            iconButton('download', t('Save to a file'), {
                class: 'lc-town-tool',
                attrs: {
                    'data-towns': 'download'
                },
                on: {
                    click: ()=>host.download(town.id)
                }
            }),
            here ? null : iconButton('trash', t('Delete'), {
                class: 'lc-town-tool',
                attrs: {
                    'data-towns': 'delete'
                },
                on: {
                    click: ()=>askDelete()
                }
            })
        ]);
        const node = el('div', {
            class: `lc-town-card${here ? ' lc-town-here' : ''}`,
            attrs: {
                'data-town': town.id
            }
        }, [
            pic,
            name,
            el('div', {
                class: 'lc-town-meta'
            }, [
                el('span', {
                    class: here ? 'lc-town-tag' : '',
                    text: here ? t('Here now') : whenText(town.updated)
                }),
                tools
            ])
        ]);
        const askDelete = ()=>{
            const ask = el('div', {
                class: 'lc-town-ask',
                attrs: {
                    'data-ui': 'town-delete'
                }
            }, [
                el('p', {
                    text: t('Delete {name}?', {
                        name: town.name
                    })
                }),
                el('small', {
                    text: t('It will be gone for good.')
                }),
                el('div', {
                    class: 'lc-confirm-buttons'
                }, [
                    el('button', {
                        class: 'lc-text-btn lc-primary',
                        text: t('Delete'),
                        attrs: {
                            type: 'button',
                            'data-towns': 'delete-yes'
                        },
                        on: {
                            click: async ()=>{
                                if (await host.remove(town.id)) node.remove();
                                else {
                                    ask.remove();
                                    say(t('That town could not be deleted.'));
                                }
                            }
                        }
                    }),
                    el('button', {
                        class: 'lc-text-btn',
                        text: t('Keep it'),
                        attrs: {
                            type: 'button',
                            'data-towns': 'delete-no'
                        },
                        on: {
                            click: ()=>ask.remove()
                        }
                    })
                ])
            ]);
            node.append(ask);
        };
        return node;
    };
    let opening = 0;
    const api = {
        el: back,
        get isOpen () {
            return !back.hasAttribute('hidden');
        },
        async open () {
            const ticket = ++opening;
            grid.replaceChildren(el('p', {
                class: 'lc-towns-wait',
                text: t('Fetching your towns…')
            }));
            back.removeAttribute('hidden');
            const { towns, current } = await host.list();
            if (ticket !== opening || !api.isOpen) return;
            const here = towns.filter((t)=>t.id === current);
            const rest = towns.filter((t)=>t.id !== current);
            grid.replaceChildren(newCard(), ...here.map((t)=>card(t, true)), ...rest.map((t)=>card(t, false)));
            close.focus();
        },
        close () {
            opening++;
            back.setAttribute('hidden', '');
        }
    };
    return api;
}
