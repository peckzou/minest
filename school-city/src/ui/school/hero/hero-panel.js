import { STRANDS, domainInfo, strandInfo } from '../../../school/framework.js';
import { RARITY_INFO, SLOTS, SLOT_INFO, STAT_NAMES, earnableStats } from '../../../school/gear.js';
import { radarAxis, radarPoints } from '../../../school/hero-logic.js';
import { PLACES } from '../../../school/places.js';
import { el } from '../../dom.js';
import { cardShelf } from '../cards/card-shelf.js';
import { accentOf, tierOf } from './gear-art.js';
import { heroLang, say, word } from './labels.js';
if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL("./hero.css", import.meta.url).href }));
const DOMAIN_COLOR = {
    math: '#6d8ccf',
    ela: '#e56b58',
    science: '#7cbf9b',
    social: '#eaa65c',
    tech: '#9a92b8',
    arts: '#f4a3bf',
    life: '#88c26b'
};
const SVG = 'http://www.w3.org/2000/svg';
export function mountHeroPanel(pill, host, hero, learner, found = new Set(), locateOn, cards) {
    const lvBadge = el('span', {
        class: 'lc-hero-lv',
        text: '1'
    });
    const button = el('button', {
        class: 'lc-btn lc-hero-btn',
        attrs: {
            type: 'button',
            'data-ui': 'hero-open'
        },
        on: {
            click: ()=>api.open()
        }
    }, [
        el('span', {
            text: '🧒'
        }),
        el('span', {
            class: 'lc-hero-btn-label',
            text: word('hero')
        }),
        lvBadge
    ]);
    const followBtn = el('button', {
        class: 'lc-btn lc-hero-toggle',
        text: '🎥',
        attrs: {
            type: 'button',
            'data-ui': 'hero-follow',
            'aria-pressed': 'false'
        },
        on: {
            click: ()=>{
                hero.follow = !hero.follow;
                sync();
            }
        }
    });
    const walkBtn = el('button', {
        class: 'lc-btn lc-hero-toggle',
        text: '👣',
        attrs: {
            type: 'button',
            'data-ui': 'hero-walk',
            'aria-pressed': 'false'
        },
        on: {
            click: ()=>{
                hero.walkMode = !hero.walkMode;
                sync();
            }
        }
    });
    const titleOf = ()=>{
        button.title = word('heroTitle');
        button.setAttribute('aria-label', word('heroTitle'));
        followBtn.title = word('follow');
        followBtn.setAttribute('aria-label', word('follow'));
        walkBtn.title = word('walkOn');
        walkBtn.setAttribute('aria-label', word('walk'));
    };
    titleOf();
    pill.append(button, followBtn, walkBtn);
    function sync() {
        followBtn.setAttribute('aria-pressed', String(hero.follow));
        walkBtn.setAttribute('aria-pressed', String(hero.walkMode));
    }
    hero.onState = sync;
    const poll = setInterval(sync, 400);
    let pocket = cards ? 'cards' : 'gear';
    const side = el('div', {
        class: 'lc-bag-side',
        attrs: {
            'data-ui': 'hero-side'
        }
    });
    const body = el('div', {
        class: 'lc-hero-scroll lc-bag-pocket',
        attrs: {
            'data-ui': 'hero-body'
        }
    });
    const tabs = el('div', {
        class: 'lc-bag-tabs',
        attrs: {
            role: 'tablist'
        }
    });
    const closeBtn = el('button', {
        class: 'lc-bag-x',
        text: '×',
        attrs: {
            type: 'button',
            'data-hero': 'close',
            'aria-label': word('close'),
            title: word('close')
        },
        on: {
            click: ()=>api.close()
        }
    });
    const sheet = el('div', {
        class: 'lc-hero-sheet lc-bag',
        attrs: {
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': word('bag')
        }
    }, [
        el('div', {
            class: 'lc-bag-flap'
        }, [
            el('span', {
                class: 'lc-bag-buckle',
                attrs: {
                    'aria-hidden': 'true'
                }
            }),
            el('h2', {
                class: 'lc-bag-title',
                text: `🎒 ${word('bag')}`
            }),
            closeBtn
        ]),
        el('div', {
            class: 'lc-bag-inside'
        }, [
            side,
            el('div', {
                class: 'lc-bag-main'
            }, [
                tabs,
                body
            ])
        ])
    ]);
    let shelf = null;
    const shelfOf = ()=>shelf ??= cardShelf({
            ...cards,
            lang: heroLang(),
            host
        });
    const back = el('div', {
        class: 'lc-hero-back',
        attrs: {
            hidden: '',
            'data-ui': 'hero'
        }
    }, [
        sheet
    ]);
    back.addEventListener('pointerdown', (e)=>{
        if (e.target === back) api.close();
    });
    back.addEventListener('keydown', (e)=>{
        e.stopPropagation();
        if (e.key === 'Escape') api.close();
    });
    host.append(back);
    let portrait = null;
    let stopLoop = null;
    const bar = (value, color)=>el('div', {
            class: 'lc-hero-bar'
        }, [
            el('i', {
                attrs: {
                    style: `width:${Math.max(0, Math.min(100, value))}%;--bar:${color}`
                }
            })
        ]);
    function radar(l) {
        const stats = earnableStats();
        const values = stats.map((s)=>l.stats[s]);
        const max = Math.max(8, ...values);
        const W = 250, H = 190, cx = W / 2, cy = H / 2 + 4, r = 62;
        const svg = document.createElementNS(SVG, 'svg');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('class', 'lc-hero-radar');
        svg.setAttribute('data-ui', 'hero-radar');
        const add = (tag, attrs, text)=>{
            const n = document.createElementNS(SVG, tag);
            for (const [k, v] of Object.entries(attrs))n.setAttribute(k, v);
            if (text !== undefined) n.textContent = text;
            svg.append(n);
            return n;
        };
        for (const k of [
            0.33,
            0.66,
            1
        ])add('polygon', {
            points: radarPoints(stats.map(()=>max * k), max, cx, cy, r),
            fill: 'none',
            stroke: 'rgba(58,47,42,.25)',
            'stroke-width': '1'
        });
        stats.forEach((s, i)=>{
            const [ex, ey] = radarAxis(i, stats.length, cx, cy, r);
            add('line', {
                x1: String(cx),
                y1: String(cy),
                x2: ex.toFixed(1),
                y2: ey.toFixed(1),
                stroke: 'rgba(58,47,42,.25)',
                'stroke-width': '1'
            });
            const [lx, ly] = radarAxis(i, stats.length, cx, cy, r + 15);
            add('text', {
                x: lx.toFixed(1),
                y: (ly + 3).toFixed(1),
                'text-anchor': 'middle',
                'font-size': '10',
                'font-weight': '700',
                fill: '#3a2f2a'
            }, `${say(STAT_NAMES[s])} ${l.stats[s]}`);
        });
        add('polygon', {
            points: radarPoints(values, max, cx, cy, r),
            fill: 'rgba(255,217,110,.55)',
            stroke: '#3a2f2a',
            'stroke-width': '1.8',
            'stroke-linejoin': 'round'
        });
        return svg;
    }
    function discoveries() {
        const items = PLACES.map((p)=>{
            const has = found.has(p.id);
            const hint = has ? say({
                zh: p.zhNote,
                en: p.enNote
            }) : p.hidden ? word('hiddenNook') : say({
                zh: p.zhHint,
                en: p.enHint
            });
            const row = [
                el('span', {
                    class: 'lc-hero-place-name',
                    text: has ? say({
                        zh: p.zh,
                        en: p.en
                    }) : '???'
                }),
                el('span', {
                    class: 'lc-hero-sub',
                    text: hint
                })
            ];
            if (has && locateOn) {
                row.push(el('button', {
                    class: 'lc-btn lc-school-locate',
                    text: word('locate'),
                    attrs: {
                        type: 'button',
                        'data-hero': 'place-locate'
                    },
                    on: {
                        click: ()=>(api.close(), locateOn(p.x + 0.5, hero.groundAt(p.x, p.z), p.z + 0.5))
                    }
                }));
            }
            return el('div', {
                class: 'lc-hero-place',
                attrs: {
                    'data-place': p.id,
                    'data-found': has ? '1' : '0'
                }
            }, row);
        });
        return el('div', {
            attrs: {
                'data-ui': 'hero-places'
            }
        }, [
            el('h3', {
                class: 'lc-hero-h',
                text: `${word('places')} ${found.size} / ${PLACES.length}`
            }),
            el('p', {
                class: 'lc-hero-sub',
                text: word('placesHint')
            }),
            el('div', {
                class: 'lc-hero-places'
            }, items)
        ]);
    }
    function render() {
        const l = learner();
        const lv = l.level;
        portrait = el('canvas', {
            class: 'lc-hero-portrait',
            attrs: {
                width: '336',
                height: '392',
                'data-ui': 'hero-portrait'
            }
        });
        const slots = SLOTS.map((slot)=>{
            const g = l.equipped[slot];
            const info = g ? RARITY_INFO[g.rarity] : null;
            return el('div', {
                class: 'lc-hero-slot',
                attrs: {
                    'data-slot': slot,
                    'data-empty': g ? '0' : '1',
                    style: info ? `--rarity:${info.color}` : ''
                }
            }, [
                el('span', {
                    class: 'lc-hero-slot-kind',
                    text: say(SLOT_INFO[slot])
                }),
                el('span', {
                    class: 'lc-hero-slot-name',
                    text: g ? `${g.icon} ${say(g.name)}` : word('empty')
                }),
                el('span', {
                    class: 'lc-hero-slot-rarity',
                    text: g && info ? `${say(info)} · +${g.power} ${say(STAT_NAMES[g.stat])}` : word('emptyHint')
                })
            ]);
        });
        const withSkills = l.mastery.filter((m)=>m.total > 0);
        const overall = withSkills.length ? Math.round(withSkills.reduce((n, m)=>n + m.score, 0) / withSkills.length) : 0;
        const bare = STRANDS.filter((s)=>!withSkills.some((m)=>m.strand === s.id));
        side.replaceChildren(el('div', {
            class: 'lc-bag-name',
            text: `🧒 ${word('heroTitle')}`
        }), portrait, el('div', {
            class: 'lc-hero-info'
        }, [
            el('div', {
                class: 'lc-hero-level',
                attrs: {
                    'data-ui': 'hero-level'
                }
            }, [
                el('span', {
                    text: word('level')
                }),
                el('b', {
                    text: String(lv.level)
                })
            ]),
            el('div', {
                class: 'lc-hero-xp'
            }, [
                el('i', {
                    attrs: {
                        style: `width:${lv.into / lv.need * 100}%`
                    }
                })
            ]),
            el('div', {
                class: 'lc-hero-sub',
                text: `${lv.into} / ${lv.need} ${word('xp')} · ${lv.xp} ${word('xp')}`
            }),
            el('div', {
                class: 'lc-hero-sub',
                text: `${l.owned.length} ${word('owned')} · ${word('total')} ${overall}`
            })
        ]), el('div', {
            class: 'lc-bag-radar'
        }, [
            el('h3', {
                class: 'lc-hero-h',
                text: word('stats')
            }),
            radar(l)
        ]));
        const tab = (id, icon, name)=>el('button', {
                class: 'lc-bag-tab',
                attrs: {
                    type: 'button',
                    role: 'tab',
                    'aria-selected': String(pocket === id),
                    'data-pocket': id
                },
                on: {
                    click: ()=>{
                        pocket = id;
                        render();
                        body.scrollTop = 0;
                    }
                }
            }, [
                el('i', {
                    text: icon
                }),
                el('span', {
                    text: name
                })
            ]);
        tabs.replaceChildren(...cards ? [
            tab('cards', '🃏', word('tabCards'))
        ] : [], tab('gear', '🛡️', word('tabGear')), tab('places', '🗺️', word('tabPlaces')));
        body.setAttribute('data-pocket', pocket);
        if (pocket === 'cards' && cards) {
            const sh = shelfOf();
            sh.refresh();
            body.replaceChildren(sh.el);
        } else if (pocket === 'places') body.replaceChildren(discoveries());
        else body.replaceChildren(el('h3', {
            class: 'lc-hero-h',
            text: word('slots')
        }), el('div', {
            class: 'lc-hero-slots'
        }, slots), el('h3', {
            class: 'lc-hero-h',
            text: word('sets')
        }), ...l.bonuses.length ? l.bonuses.map((b)=>el('p', {
                class: 'lc-hero-set',
                text: `★ ${say(b.name)}  +${b.amount} ${say(STAT_NAMES[b.stat])}`
            })) : [
            el('p', {
                class: 'lc-hero-set',
                text: word('noSets')
            })
        ], el('div', {}, [
            el('h3', {
                class: 'lc-hero-h',
                text: word('mastery')
            }),
            el('div', {
                class: 'lc-hero-bars',
                attrs: {
                    'data-ui': 'hero-mastery'
                }
            }, withSkills.flatMap((m)=>{
                const info = strandInfo(m.strand);
                const color = DOMAIN_COLOR[info.domain];
                return [
                    el('span', {
                        text: `${domainInfo(info.domain).icon} ${say(info)}`,
                        title: `${say(domainInfo(info.domain))} · ${m.learned}/${m.total}`
                    }),
                    bar(m.score, color),
                    el('span', {
                        class: 'lc-hero-num',
                        text: String(m.score)
                    })
                ];
            })),
            ...bare.length ? [
                el('p', {
                    class: 'lc-hero-sub',
                    text: bare.map((s)=>say(s)).join(' · ') + ' - ' + word('noSkills')
                })
            ] : []
        ]));
        startPortrait(l);
    }
    function startPortrait(l) {
        stopLoop?.();
        const cv = portrait;
        const ctx = cv?.getContext('2d');
        if (!cv || !ctx) return;
        const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        let raf = 0;
        let alive = true;
        const t0 = performance.now();
        const draw = (now)=>{
            if (!alive) return;
            drawPortrait(ctx, l, reduce ? 0 : (now - t0) / 1000);
            if (!reduce) raf = requestAnimationFrame(draw);
        };
        draw(t0);
        stopLoop = ()=>{
            alive = false;
            cancelAnimationFrame(raf);
        };
    }
    const api = {
        open () {
            render();
            back.removeAttribute('hidden');
            sync();
        },
        openCard (skillId) {
            if (!cards) return api.open();
            pocket = 'cards';
            api.open();
            shelfOf().open(skillId);
        },
        close () {
            shelf?.close();
            stopLoop?.();
            stopLoop = null;
            back.setAttribute('hidden', '');
        },
        get isOpen () {
            return !back.hasAttribute('hidden');
        },
        refresh (bump = false) {
            lvBadge.textContent = String(learner().level.level);
            if (bump) {
                button.classList.remove('lc-hero-btn-bump');
                void button.offsetWidth;
                button.classList.add('lc-hero-btn-bump');
            }
            if (api.isOpen) render();
        },
        dispose () {
            clearInterval(poll);
            stopLoop?.();
            button.remove();
            followBtn.remove();
            walkBtn.remove();
            back.remove();
        }
    };
    api.refresh();
    return api;
}
const INK = '#3a2f2a';
function drawPortrait(c, l, t) {
    const W = 336, H = 392;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#f2ede3';
    c.fillRect(0, 0, W, H);
    c.scale(2, 2);
    c.lineWidth = 2.2;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = INK;
    const breathe = Math.sin(t * 2.3) * 1.2;
    const cxm = 84, ground = 172;
    const shape = (fill, draw)=>{
        c.beginPath();
        draw();
        c.fillStyle = fill;
        c.fill();
        c.stroke();
    };
    const rrect = (x, y, w, h, r)=>{
        c.moveTo(x + r, y);
        c.arcTo(x + w, y, x + w, y + h, r);
        c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r);
        c.arcTo(x, y, x + w, y, r);
        c.closePath();
    };
    const eq = l.equipped;
    c.beginPath();
    c.ellipse(cxm, ground + 2, 44, 9, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(58,47,42,.14)';
    c.fill();
    if (eq.aura) {
        const col = accentOf(eq.aura);
        c.save();
        c.strokeStyle = col;
        c.lineWidth = 3;
        c.setLineDash([
            9,
            7
        ]);
        for(let i = 0; i < 1 + Math.min(2, Math.floor(tierOf(eq.aura) / 2)); i++){
            c.lineDashOffset = -t * 18 * (i % 2 ? -1 : 1);
            c.beginPath();
            c.ellipse(cxm, ground + 1, 48 + i * 12, 11 + i * 3, 0, 0, Math.PI * 2);
            c.stroke();
        }
        c.restore();
    }
    if (eq.back) {
        const tier = tierOf(eq.back);
        shape(accentOf(eq.back), ()=>rrect(cxm + 14, 92 + breathe, 30, 40, 7));
        shape('#c99764', ()=>rrect(cxm + 14, 92 + breathe, 30, 12, 5));
        if (tier >= 3) {
            c.beginPath();
            c.moveTo(cxm + 38, 92 + breathe);
            c.lineTo(cxm + 44, 74 + breathe);
            c.stroke();
        }
    }
    if (eq.body) {
        const tier = tierOf(eq.body);
        shape(accentOf(eq.body), ()=>{
            c.moveTo(cxm - 26, 92 + breathe);
            c.lineTo(cxm + 26, 92 + breathe);
            c.lineTo(cxm + 38 + tier * 2, 152);
            c.lineTo(cxm - 38 - tier * 2, 152);
            c.closePath();
        });
    }
    for (const s of [
        -1,
        1
    ]){
        shape('#5d6f96', ()=>rrect(cxm + s * 11 - 7, 130, 14, 36, 4));
        shape(eq.feet ? accentOf(eq.feet) : '#4b4a55', ()=>rrect(cxm + s * 11 - 9, 156, 19, 14, 4));
        if (eq.feet && tierOf(eq.feet) >= 3) {
            c.beginPath();
            c.moveTo(cxm + s * 20, 156);
            c.lineTo(cxm + s * 32, 146);
            c.lineTo(cxm + s * 22, 160);
            c.stroke();
        }
    }
    shape('#fdfaf3', ()=>rrect(cxm - 24, 88 + breathe, 48, 50, 14));
    for (const s of [
        -1,
        1
    ])shape('#fdfaf3', ()=>rrect(cxm + s * 31 - 6, 94 + breathe, 12, 36, 6));
    for (const s of [
        -1,
        1
    ])shape('#f6d2b4', ()=>c.arc(cxm + s * 31, 133 + breathe, 6.5, 0, Math.PI * 2));
    if (eq.hands) {
        const tier = tierOf(eq.hands);
        const hx = cxm + 31, hy = 133 + breathe;
        if (tier === 0) {
            shape('#ffd96e', ()=>rrect(hx + 2, hy - 36, 6, 40, 2));
        } else if (tier === 1) {
            shape(accentOf(eq.hands), ()=>rrect(hx - 4, hy - 26, 26, 22, 3));
        } else {
            shape('#c99764', ()=>rrect(hx + 3, hy - 70, 5, 76, 2));
            shape(tier === 4 ? '#fff3b0' : accentOf(eq.hands), ()=>{
                c.moveTo(hx + 5.5, hy - 88);
                c.lineTo(hx + 14, hy - 76);
                c.lineTo(hx + 5.5, hy - 64);
                c.lineTo(hx - 3, hy - 76);
                c.closePath();
            });
        }
    }
    const hy = 64 + breathe * 0.6;
    shape('#f6d2b4', ()=>c.arc(cxm, hy, 27, 0, Math.PI * 2));
    shape('#4a3a34', ()=>{
        c.arc(cxm, hy, 28, Math.PI * 1.02, Math.PI * 1.98);
        c.quadraticCurveTo(cxm + 6, hy - 14, cxm - 28, hy - 2);
        c.closePath();
    });
    c.fillStyle = INK;
    for (const s of [
        -1,
        1
    ]){
        c.beginPath();
        c.arc(cxm + s * 9, hy + 3, 2.6, 0, Math.PI * 2);
        c.fill();
    }
    c.beginPath();
    c.arc(cxm, hy + 9, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    if (eq.head) {
        const tier = tierOf(eq.head);
        const col = accentOf(eq.head);
        if (tier === 0) {
            shape(col, ()=>{
                c.moveTo(cxm - 26, hy - 14);
                c.lineTo(cxm + 26, hy - 14);
                c.lineTo(cxm, hy - 52);
                c.closePath();
            });
        } else if (tier === 1) {
            shape(col, ()=>rrect(cxm - 28, hy - 24, 56, 9, 4));
            shape('#fdfaf3', ()=>c.ellipse(cxm + 26, hy - 36, 5, 16, 0.5, 0, Math.PI * 2));
        } else if (tier === 2) {
            shape(INK, ()=>rrect(cxm - 20, hy - 26, 40, 14, 3));
            shape(col, ()=>{
                c.moveTo(cxm - 38, hy - 28);
                c.lineTo(cxm, hy - 40);
                c.lineTo(cxm + 38, hy - 28);
                c.lineTo(cxm, hy - 18);
                c.closePath();
            });
        } else {
            shape(tier === 3 ? col : '#ffd96e', ()=>{
                c.moveTo(cxm - 26, hy - 16);
                for(let i = 0; i <= 5; i++){
                    c.lineTo(cxm - 26 + i * 10.4, hy - 16 - (i % 2 === 0 ? 20 : 8));
                    c.lineTo(cxm - 26 + i * 10.4 + 5.2, hy - 16 - (i % 2 === 0 ? 8 : 20));
                }
                c.lineTo(cxm + 26, hy - 16);
                c.closePath();
            });
            if (tier === 4) {
                c.beginPath();
                c.ellipse(cxm, hy - 54 + Math.sin(t * 2) * 2, 30, 7, 0, 0, Math.PI * 2);
                c.strokeStyle = '#f2c24d';
                c.stroke();
                c.strokeStyle = INK;
            }
        }
    }
    if (eq.companion) {
        const tier = tierOf(eq.companion);
        const hop = Math.abs(Math.sin(t * 3.1)) * 7;
        const bx = 22, by = ground - 14 - hop;
        const r = 13 + tier;
        shape(accentOf(eq.companion), ()=>c.ellipse(bx, by, r, r * 0.92, 0, 0, Math.PI * 2));
        for (const s of [
            -1,
            1
        ])shape(accentOf(eq.companion), ()=>{
            c.moveTo(bx + s * 4, by - r * 0.8);
            c.lineTo(bx + s * 11, by - r * 1.7);
            c.lineTo(bx + s * 12, by - r * 0.5);
            c.closePath();
        });
        c.fillStyle = INK;
        for (const s of [
            -1,
            1
        ]){
            c.beginPath();
            c.arc(bx + s * 5, by - 2, 1.8, 0, Math.PI * 2);
            c.fill();
        }
    }
}
