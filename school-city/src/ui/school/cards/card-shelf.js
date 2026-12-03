import { DOMAINS, GRADE_BANDS, STRANDS, frameworkOf } from '../../../school/framework.js';
import '../../../school/journey.js';
import { ALL_SKILLS, MAX_STARS, ladder, starsAll, starsOf, strandsOf } from '../../../school/skill-system.js';
import { el } from '../../dom.js';
import { DOMAIN_COLOR } from '../journey/skill-compass.js';
import { lighten } from './art.js';
import { bandName, cardData, miniCard, openBigCard } from './skill-card.js';
const W = {
    all: {
        zh: '全部',
        en: 'All'
    },
    got: {
        zh: '已收集',
        en: 'Collected'
    },
    notYet: {
        zh: '未收集',
        en: 'Not yet'
    },
    cards: {
        zh: '张卡',
        en: 'cards'
    },
    three: {
        zh: '张 ★★★',
        en: '×★★★'
    },
    none: {
        zh: '这里还没有卡',
        en: 'No cards here yet'
    },
    allStrands: {
        zh: '全部分支',
        en: 'All strands'
    }
};
export function cardShelf(d) {
    const L = d.lang;
    const w = (k)=>W[k][L];
    let domain = 'all';
    let strand = 'all';
    let filter = 'all';
    let big = null;
    const root = el('div', {
        class: 'lc-shelf',
        attrs: {
            'data-ui': 'card-shelf'
        }
    });
    const summary = el('div', {
        class: 'lc-shelf-sum'
    });
    const gems = el('div', {
        class: 'lc-shelf-gems',
        attrs: {
            role: 'tablist'
        }
    });
    const strands = el('div', {
        class: 'lc-shelf-strands'
    });
    const filters = el('div', {
        class: 'lc-shelf-filter',
        attrs: {
            role: 'radiogroup'
        }
    });
    const grid = el('div', {
        class: 'lc-shelf-grid'
    });
    root.append(summary, gems, strands, filters, grid);
    let stars = new Map();
    const starOf = (id)=>starsOf(stars, id, d.learned(id));
    const all = ()=>ALL_SKILLS.map(({ skill, school })=>cardData(skill, school, starOf(skill.id)));
    const ordered = (list)=>{
        const rank = new Map();
        let n = 0;
        for (const dm of DOMAINS)for (const st of strandsOf(dm.id))for (const r of ladder(st))rank.set(r.skill.id, n++);
        return [
            ...list
        ].sort((a, b)=>(rank.get(a.skill.id) ?? 9999) - (rank.get(b.skill.id) ?? 9999));
    };
    function shown() {
        return ordered(all()).filter((c)=>{
            const e = c.entry;
            if (domain !== 'all' && e?.domain !== domain) return false;
            if (strand !== 'all' && e?.strand !== strand) return false;
            if (filter === 'got' && c.stars === 0) return false;
            if (filter === 'not' && c.stars > 0) return false;
            return true;
        });
    }
    function render() {
        stars = starsAll(d.journey());
        const every = all();
        const got = every.filter((c)=>c.stars > 0).length;
        const st = every.reduce((s, c)=>s + c.stars, 0);
        const three = every.filter((c)=>c.stars === MAX_STARS).length;
        summary.replaceChildren(el('span', {
            class: 'lc-shelf-big',
            text: `🃏 ${got}`
        }), el('span', {
            text: `/ ${every.length} ${w('cards')}`
        }), el('span', {
            class: 'lc-shelf-dot'
        }), el('span', {
            class: 'lc-shelf-big',
            text: `★ ${st}`
        }), el('span', {
            text: `/ ${every.length * MAX_STARS}`
        }), el('span', {
            class: 'lc-shelf-dot'
        }), el('span', {
            text: `${three} ${w('three')}`
        }));
        const gem = (id, icon, name, color, n, of)=>el('button', {
                class: 'lc-shelf-gem',
                attrs: {
                    type: 'button',
                    role: 'tab',
                    'aria-selected': String(domain === id),
                    'data-domain-gem': id,
                    style: `--c:${color};--tint:${lighten(color, 0.7)};--p:${of ? n / of * 100 : 0}%`
                },
                on: {
                    click: ()=>(domain = id, strand = 'all', render())
                }
            }, [
                el('i', {
                    text: icon
                }),
                el('b', {
                    text: name
                }),
                el('small', {
                    text: `${n}/${of}`
                })
            ]);
        gems.replaceChildren(gem('all', '🃏', w('all'), '#c99764', got, every.length), ...DOMAINS.map((dm)=>{
            const mine = every.filter((c)=>c.entry?.domain === dm.id);
            return gem(dm.id, dm.icon, dm[L], DOMAIN_COLOR[dm.id], mine.filter((c)=>c.stars > 0).length, mine.length);
        }));
        if (domain === 'all') strands.replaceChildren();
        else {
            const chipOf = (id, name)=>el('button', {
                    class: 'lc-shelf-chip',
                    attrs: {
                        type: 'button',
                        'aria-pressed': String(strand === id),
                        'data-strand-chip': id
                    },
                    text: name,
                    on: {
                        click: ()=>(strand = id, render())
                    }
                });
            strands.replaceChildren(chipOf('all', w('allStrands')), ...STRANDS.filter((s)=>s.domain === domain && strandsOf(domain).includes(s.id)).map((s)=>chipOf(s.id, s[L])));
        }
        strands.style.setProperty('--c', domain === 'all' ? '#c99764' : DOMAIN_COLOR[domain]);
        const fb = (id, name)=>el('button', {
                class: 'lc-shelf-f',
                attrs: {
                    type: 'button',
                    role: 'radio',
                    'aria-checked': String(filter === id),
                    'data-filter': id
                },
                text: name,
                on: {
                    click: ()=>(filter = id, render())
                }
            });
        filters.replaceChildren(fb('all', w('all')), fb('got', w('got')), fb('not', w('notYet')));
        const list = shown();
        const open = (card, c)=>{
            big?.close();
            big = openBigCard(d.host, list, list.indexOf(c), L, {
                play: (x)=>(big?.close(), d.play(x.school, x.skill)),
                take: (x)=>(big?.close(), d.take(x.school, x.skill)),
                system: (x)=>(big?.close(), d.system(x.skill.id))
            }, card.getBoundingClientRect(), ()=>big = null);
        };
        const section = (title, color, cards)=>el('section', {
                class: 'lc-shelf-sec',
                attrs: {
                    style: `--c:${color}`
                }
            }, [
                el('h4', {
                    class: 'lc-shelf-h'
                }, [
                    el('span', {
                        text: title
                    }),
                    el('small', {
                        text: `${cards.filter((c)=>c.stars > 0).length}/${cards.length}`
                    })
                ]),
                el('div', {
                    class: 'lc-shelf-cards'
                }, cards.map((c)=>miniCard(c, L, (card)=>open(card, c))))
            ]);
        const secs = [];
        if (domain === 'all') {
            for (const dm of DOMAINS){
                const cs = list.filter((c)=>c.entry?.domain === dm.id);
                if (cs.length) secs.push(section(`${dm.icon} ${dm[L]}`, DOMAIN_COLOR[dm.id], cs));
            }
        } else {
            for (const b of GRADE_BANDS){
                const cs = list.filter((c)=>c.entry?.gradeBand === b);
                if (cs.length) secs.push(section(bandName(b, L), DOMAIN_COLOR[domain], cs));
            }
        }
        grid.replaceChildren(...secs.length ? secs : [
            el('p', {
                class: 'lc-shelf-none',
                text: w('none')
            })
        ]);
    }
    render();
    return {
        el: root,
        refresh: render,
        open (skillId) {
            const e = frameworkOf(skillId);
            if (e) domain = e.domain, strand = 'all', filter = 'all';
            render();
            const list = shown();
            const at = list.findIndex((c)=>c.skill.id === skillId);
            if (at < 0) return;
            const card = grid.querySelector(`[data-skill="${skillId}"]`);
            card?.scrollIntoView({
                block: 'center'
            });
            big?.close();
            big = openBigCard(d.host, list, at, L, {
                play: (x)=>(big?.close(), d.play(x.school, x.skill)),
                take: (x)=>(big?.close(), d.take(x.school, x.skill)),
                system: (x)=>(big?.close(), d.system(x.skill.id))
            }, card?.getBoundingClientRect(), ()=>big = null);
        },
        close () {
            big?.close();
        }
    };
}
