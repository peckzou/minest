import { BOTTOMS, HAIRS, HAIR_STYLES, HATS, HAT_COLORS, NAME_MAX, SKINS, TOPS, cleanCharacter, cleanName } from '../../../school/character.js';
import { el } from '../../dom.js';
const W = {
    title: {
        zh: '我的角色',
        en: 'My character'
    },
    sub: {
        zh: '给你的小人起个名字，选好样子。以后随时可以改。',
        en: 'Name your figure and choose how it looks. You can change it any time.'
    },
    name: {
        zh: '名字',
        en: 'Name'
    },
    namePh: {
        zh: '例如：小明',
        en: 'e.g. Sam'
    },
    skin: {
        zh: '肤色',
        en: 'Skin'
    },
    hairStyle: {
        zh: '发型',
        en: 'Hair'
    },
    hair: {
        zh: '发色',
        en: 'Hair colour'
    },
    top: {
        zh: '上衣',
        en: 'Top'
    },
    bottom: {
        zh: '下装',
        en: 'Bottom'
    },
    pants: {
        zh: '裤子',
        en: 'Trousers'
    },
    dress: {
        zh: '裙子',
        en: 'Skirt'
    },
    hat: {
        zh: '帽子',
        en: 'Hat'
    },
    random: {
        zh: '随机',
        en: 'Random'
    },
    done: {
        zh: '就是它了',
        en: 'Done'
    },
    cancel: {
        zh: '取消',
        en: 'Cancel'
    }
};
const SVG = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs) {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs))n.setAttribute(k, String(v));
    return n;
}
export function portrait(c, size = 140) {
    const s = document.createElementNS(SVG, 'svg');
    s.setAttribute('viewBox', '0 0 100 120');
    s.setAttribute('width', String(size));
    s.setAttribute('height', String(Math.round(size * 1.2)));
    s.setAttribute('aria-hidden', 'true');
    s.classList.add('lc-ch-portrait');
    const ink = '#3a2f2a';
    const line = {
        stroke: ink,
        'stroke-width': 2,
        'stroke-linejoin': 'round'
    };
    if (c.hairStyle === 'long') s.append(svgEl('path', {
        d: 'M30 38 Q28 66 34 78 L66 78 Q72 66 70 38 Z',
        fill: c.hair,
        ...line
    }));
    if (c.dress) {
        s.append(svgEl('path', {
            d: 'M36 78 L30 100 L70 100 L64 78 Z',
            fill: c.bottom,
            ...line
        }));
        s.append(svgEl('rect', {
            x: 39,
            y: 100,
            width: 7,
            height: 12,
            rx: 3,
            fill: c.skin,
            ...line
        }));
        s.append(svgEl('rect', {
            x: 54,
            y: 100,
            width: 7,
            height: 12,
            rx: 3,
            fill: c.skin,
            ...line
        }));
    } else {
        s.append(svgEl('path', {
            d: 'M36 78 L37 112 L48 112 L50 90 L52 112 L63 112 L64 78 Z',
            fill: c.bottom,
            ...line
        }));
    }
    s.append(svgEl('rect', {
        x: 24,
        y: 58,
        width: 9,
        height: 28,
        rx: 4.5,
        fill: c.skin,
        ...line
    }));
    s.append(svgEl('rect', {
        x: 67,
        y: 58,
        width: 9,
        height: 28,
        rx: 4.5,
        fill: c.skin,
        ...line
    }));
    s.append(svgEl('path', {
        d: 'M32 56 Q50 50 68 56 L66 82 L34 82 Z',
        fill: c.top,
        ...line
    }));
    s.append(svgEl('circle', {
        cx: 50,
        cy: 36,
        r: 18,
        fill: c.skin,
        ...line
    }));
    s.append(svgEl('circle', {
        cx: 43.5,
        cy: 37,
        r: 2,
        fill: ink
    }));
    s.append(svgEl('circle', {
        cx: 56.5,
        cy: 37,
        r: 2,
        fill: ink
    }));
    s.append(svgEl('path', {
        d: 'M44 44 Q50 49 56 44',
        fill: 'none',
        stroke: ink,
        'stroke-width': 2,
        'stroke-linecap': 'round'
    }));
    s.append(svgEl('circle', {
        cx: 39.5,
        cy: 42,
        r: 2.6,
        fill: '#f29c8f',
        opacity: 0.55
    }));
    s.append(svgEl('circle', {
        cx: 60.5,
        cy: 42,
        r: 2.6,
        fill: '#f29c8f',
        opacity: 0.55
    }));
    const cap = 'M32 34 Q32 17 50 17 Q68 17 68 34 Q60 26 50 27 Q40 26 32 34 Z';
    if (c.hairStyle !== 'bald') s.append(svgEl('path', {
        d: cap,
        fill: c.hair,
        ...line
    }));
    if (c.hairStyle === 'bob') {
        s.append(svgEl('path', {
            d: 'M32 33 Q30 44 34 50 L37 48 Q35 40 36 32 Z',
            fill: c.hair,
            ...line
        }));
        s.append(svgEl('path', {
            d: 'M68 33 Q70 44 66 50 L63 48 Q65 40 64 32 Z',
            fill: c.hair,
            ...line
        }));
    }
    if (c.hairStyle === 'bun') s.append(svgEl('circle', {
        cx: 50,
        cy: 14,
        r: 6.5,
        fill: c.hair,
        ...line
    }));
    if (c.hat === 'cap') {
        s.append(svgEl('path', {
            d: 'M32 30 Q32 15 50 15 Q68 15 68 30 Z',
            fill: c.hatColor,
            ...line
        }));
        s.append(svgEl('path', {
            d: 'M50 30 L78 30 Q78 34 72 34 L50 33 Z',
            fill: c.hatColor,
            ...line
        }));
    } else if (c.hat === 'straw') {
        s.append(svgEl('ellipse', {
            cx: 50,
            cy: 27,
            rx: 30,
            ry: 6,
            fill: '#e9c977',
            ...line
        }));
        s.append(svgEl('path', {
            d: 'M36 27 Q36 12 50 12 Q64 12 64 27 Z',
            fill: '#e9c977',
            ...line
        }));
        s.append(svgEl('rect', {
            x: 36,
            y: 22,
            width: 28,
            height: 4,
            fill: c.hatColor
        }));
    } else if (c.hat === 'bobble') {
        s.append(svgEl('path', {
            d: 'M32 31 Q32 13 50 13 Q68 13 68 31 Z',
            fill: c.hatColor,
            ...line
        }));
        s.append(svgEl('rect', {
            x: 31,
            y: 27,
            width: 38,
            height: 6,
            rx: 3,
            fill: '#fdfaf3',
            ...line
        }));
        s.append(svgEl('circle', {
            cx: 50,
            cy: 10,
            r: 5,
            fill: '#fdfaf3',
            ...line
        }));
    } else if (c.hat === 'helmet') {
        s.append(svgEl('path', {
            d: 'M30 30 Q30 12 50 12 Q70 12 70 30 Z',
            fill: c.hatColor,
            ...line
        }));
        s.append(svgEl('rect', {
            x: 27,
            y: 28,
            width: 46,
            height: 5,
            rx: 2.5,
            fill: c.hatColor,
            ...line
        }));
        s.append(svgEl('path', {
            d: 'M50 13 L50 28',
            stroke: ink,
            'stroke-width': 2
        }));
    }
    return s;
}
export function openCharacterSheet(parent, start, lang, onSave, onClose, firstTime = false) {
    const w = (k)=>W[k][lang];
    const c = {
        ...cleanCharacter(start)
    };
    const shot = el('div', {
        class: 'lc-ch-shot'
    });
    const nameTag = el('div', {
        class: 'lc-ch-nametag'
    });
    const draw = ()=>{
        shot.replaceChildren(portrait(c, 132));
        nameTag.textContent = c.name || '🧒';
    };
    const input = el('input', {
        class: 'lc-ch-name',
        attrs: {
            type: 'text',
            maxlength: String(NAME_MAX),
            placeholder: w('namePh'),
            'aria-label': w('name'),
            value: c.name,
            'data-ch': 'name'
        }
    });
    input.addEventListener('input', ()=>{
        c.name = cleanName(input.value);
        draw();
    });
    input.addEventListener('keydown', (e)=>{
        e.stopPropagation();
        if (e.key === 'Enter') save();
    });
    const rows = [];
    const swatches = (label, field, list, shown = true)=>{
        const btns = list.map((col)=>el('button', {
                class: 'lc-ch-dot',
                attrs: {
                    type: 'button',
                    style: `--dot:${col}`,
                    'aria-label': `${label} ${col}`,
                    'data-ch': field,
                    'data-value': col
                },
                on: {
                    click: ()=>(c[field] = col, sync())
                }
            }));
        rows.push(()=>btns.forEach((b)=>b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === c[field]))));
        return el('div', {
            class: 'lc-ch-row'
        }, [
            el('span', {
                class: 'lc-ch-label',
                text: shown ? label : ''
            }),
            el('div', {
                class: 'lc-ch-opts'
            }, btns)
        ]);
    };
    const choices = (label, get, set, list, field)=>{
        const btns = list.map((o)=>el('button', {
                class: 'lc-ch-pill',
                text: o.text,
                attrs: {
                    type: 'button',
                    'data-ch': field,
                    'data-value': String(o.v)
                },
                on: {
                    click: ()=>(set(o.v), sync())
                }
            }));
        rows.push(()=>btns.forEach((b)=>b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === String(get())))));
        return el('div', {
            class: 'lc-ch-row'
        }, [
            el('span', {
                class: 'lc-ch-label',
                text: label
            }),
            el('div', {
                class: 'lc-ch-opts'
            }, btns)
        ]);
    };
    const sync = ()=>{
        rows.forEach((r)=>r());
        draw();
    };
    const randomize = ()=>{
        const any = (l)=>l[Math.floor(Math.random() * l.length)];
        Object.assign(c, {
            skin: any(SKINS),
            hair: any(HAIRS),
            hairStyle: any(HAIR_STYLES).id,
            top: any(TOPS),
            bottom: any(BOTTOMS),
            dress: Math.random() < 0.4,
            hat: Math.random() < 0.5 ? 'none' : any(HATS).id,
            hatColor: any(HAT_COLORS)
        });
        sync();
    };
    const card = el('div', {
        class: 'lc-pop lc-ch',
        attrs: {
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': w('title'),
            'data-ui': 'character'
        }
    }, [
        el('div', {
            class: 'lc-ch-head'
        }, [
            el('h2', {
                text: `👤 ${w('title')}`
            }),
            el('small', {
                text: w('sub')
            })
        ]),
        el('div', {
            class: 'lc-ch-main'
        }, [
            el('div', {
                class: 'lc-ch-left'
            }, [
                shot,
                nameTag,
                input,
                el('button', {
                    class: 'lc-btn lc-ch-rand',
                    text: `🎲 ${w('random')}`,
                    attrs: {
                        type: 'button',
                        'data-ch': 'random'
                    },
                    on: {
                        click: randomize
                    }
                })
            ]),
            el('div', {
                class: 'lc-ch-right'
            }, [
                swatches(w('skin'), 'skin', SKINS),
                choices(w('hairStyle'), ()=>c.hairStyle, (v)=>c.hairStyle = v, HAIR_STYLES.map((h)=>({
                        v: h.id,
                        text: h[lang]
                    })), 'hairStyle'),
                swatches(w('hair'), 'hair', HAIRS),
                swatches(w('top'), 'top', TOPS),
                choices(w('bottom'), ()=>c.dress, (v)=>c.dress = v, [
                    {
                        v: false,
                        text: `👖 ${w('pants')}`
                    },
                    {
                        v: true,
                        text: `👗 ${w('dress')}`
                    }
                ], 'dress'),
                swatches(w('bottom'), 'bottom', BOTTOMS, false),
                choices(w('hat'), ()=>c.hat, (v)=>c.hat = v, HATS.map((h)=>({
                        v: h.id,
                        text: `${h.icon} ${h[lang]}`
                    })), 'hat'),
                swatches(w('hat'), 'hatColor', HAT_COLORS, false)
            ])
        ]),
        el('div', {
            class: 'lc-ch-go'
        }, [
            ...firstTime ? [] : [
                el('button', {
                    class: 'lc-btn',
                    text: w('cancel'),
                    attrs: {
                        type: 'button',
                        'data-ch': 'cancel'
                    },
                    on: {
                        click: ()=>close()
                    }
                })
            ],
            el('button', {
                class: 'lc-btn lc-ch-done',
                text: `✓ ${w('done')}`,
                attrs: {
                    type: 'button',
                    'data-ch': 'done'
                },
                on: {
                    click: ()=>save()
                }
            })
        ])
    ]);
    const back = el('div', {
        class: 'lc-ch-back',
        attrs: {
            'data-ui': 'character-back'
        }
    }, [
        card
    ]);
    back.addEventListener('keydown', (e)=>{
        e.stopPropagation();
        if (e.key === 'Escape' && !firstTime) close();
    });
    back.addEventListener('pointerdown', (e)=>{
        if (e.target === back && !firstTime) close();
    });
    let closed = false;
    function close() {
        if (closed) return;
        closed = true;
        back.remove();
        onClose?.();
    }
    function save() {
        onSave(cleanCharacter(c));
        close();
    }
    parent.append(back);
    sync();
    input.focus({
        preventScroll: true
    });
    return {
        el: back,
        close
    };
}
