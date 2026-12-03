import { tr } from '../../../school/i18n-en.js';
import { ABILITIES, ABILITY_INFO, LEVELS, MILESTONE_INFO, abilities, milestones, replay } from '../../../school/journey.js';
import { SCHOOL_BY_ID, SCHOOLS } from '../../../school/schools.js';
import { el } from '../../dom.js';
const W = {
    title: {
        zh: '成长',
        en: 'Growth'
    },
    sub: {
        zh: '能力只看证据：做到、改正、反思、用到新地方。点一个能力看它的证据。',
        en: 'Abilities come from evidence only: doing, fixing, reflecting, using it somewhere new. Tap one to see its evidence.'
    },
    empty: {
        zh: '还没有证据。去一所学校做第一关吧。',
        en: 'No evidence yet. Play a first level at a school.'
    },
    pieces: {
        zh: '条证据',
        en: 'evidence'
    },
    schools: {
        zh: '所学校',
        en: 'schools'
    },
    miles: {
        zh: '里程碑',
        en: 'Milestones'
    },
    noMiles: {
        zh: '第一次做到、第一次做错、第一次反思……都会记在这里。',
        en: 'The first win, the first wrong try, the first reflection… all show here.'
    },
    play: {
        zh: '回放成长',
        en: 'Replay growth'
    },
    step: {
        zh: '步',
        en: 'step'
    },
    learned: {
        zh: '学会',
        en: 'learned'
    },
    stop: {
        zh: '停止',
        en: 'Stop'
    },
    why: {
        noHint: {
            zh: '没看提示做到',
            en: 'Done without the hint'
        },
        firstTry: {
            zh: '没看提示，一次做对',
            en: 'Right first time, without the hint'
        },
        revised: {
            zh: '做错后改变做法，做到了',
            en: 'Changed the approach after a wrong try, and did it'
        },
        ownConcept: {
            zh: '自己弄懂了这个概念',
            en: 'Understood the concept alone'
        },
        wrote: {
            zh: '用自己的话写下反思',
            en: 'Wrote a reflection in own words'
        },
        sameKindNew: {
            zh: '把同类方法用到了新学校',
            en: 'Used the same method at a new school'
        },
        transfer: {
            zh: '在新情境里答对',
            en: 'Right in a new situation'
        }
    }
};
const SKILL_BY_ID = new Map(SCHOOLS.flatMap((s)=>s.skills.map((k)=>[
            k.id,
            k
        ])));
function ring(a, level, size = 64) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 64 64');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('lc-gr-ring');
    const r = 27, c = 2 * Math.PI * r;
    const bg = document.createElementNS(NS, 'circle');
    bg.setAttribute('cx', '32');
    bg.setAttribute('cy', '32');
    bg.setAttribute('r', String(r));
    bg.setAttribute('class', 'lc-gr-track');
    const fg = document.createElementNS(NS, 'circle');
    fg.setAttribute('cx', '32');
    fg.setAttribute('cy', '32');
    fg.setAttribute('r', String(r));
    fg.setAttribute('class', 'lc-gr-fill');
    fg.setAttribute('stroke', ABILITY_INFO[a].color);
    fg.setAttribute('stroke-dasharray', `${c}`);
    fg.setAttribute('stroke-dashoffset', `${c * (1 - level / 4)}`);
    fg.setAttribute('transform', 'rotate(-90 32 32)');
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', '32');
    t.setAttribute('y', '39');
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('font-size', '22');
    t.textContent = ABILITY_INFO[a].icon;
    svg.append(bg, fg, t);
    return svg;
}
function setRing(svg, level) {
    const fg = svg.querySelector('.lc-gr-fill');
    const c = 2 * Math.PI * 27;
    fg?.setAttribute('stroke-dashoffset', `${c * (1 - level / 4)}`);
}
export function growthView(j, lang) {
    const w = (key)=>W[key][lang];
    const states = abilities(j);
    const detail = el('div', {
        class: 'lc-gr-detail',
        attrs: {
            'aria-live': 'polite',
            'data-gr': 'detail'
        }
    });
    const rings = new Map();
    const evLine = (e)=>{
        const k = e.skill ? SKILL_BY_ID.get(e.skill) : undefined;
        const s = e.school ? SCHOOL_BY_ID.get(e.school) : undefined;
        const when = new Date(e.t);
        return el('li', {
            attrs: {
                'data-event': String(e.event)
            }
        }, [
            el('span', {
                class: 'lc-gr-ev-icon',
                text: k?.icon ?? '•'
            }),
            el('span', {
                class: 'lc-gr-ev-text'
            }, [
                el('b', {
                    text: k ? tr(k.name, lang) : ''
                }),
                el('span', {
                    text: ` · ${W.why[e.why][lang]}`
                }),
                el('small', {
                    text: `${s ? `${s.icon} ${lang === 'zh' ? s.name : s.en} · ` : ''}${when.getMonth() + 1}/${when.getDate()} · #${e.event}`
                })
            ])
        ]);
    };
    const show = (st)=>{
        const info = ABILITY_INFO[st.ability];
        for (const b of grid.querySelectorAll('[data-ability]'))b.setAttribute('aria-pressed', String(b.getAttribute('data-ability') === st.ability));
        detail.replaceChildren(el('h3', {
            text: `${info.icon} ${info[lang]} · ${LEVELS[st.level][lang]}`
        }), el('p', {
            class: 'lc-gr-what',
            text: `${info.what[lang]} — ${lang === 'zh' ? `${st.evidence.length} ${w('pieces')} · ${st.schools} ${w('schools')}` : `${w('pieces')}: ${st.evidence.length} · ${w('schools')}: ${st.schools}`}`
        }), st.evidence.length ? el('ul', {
            class: 'lc-gr-ev'
        }, st.evidence.slice(-12).reverse().map(evLine)) : el('p', {
            class: 'lc-gr-what',
            text: w('empty')
        }));
    };
    const grid = el('div', {
        class: 'lc-gr-grid'
    }, states.map((st)=>{
        const svg = ring(st.ability, st.level);
        const lv = el('small', {
            text: LEVELS[st.level][lang]
        });
        rings.set(st.ability, {
            svg,
            lv
        });
        return el('button', {
            class: 'lc-gr-ab',
            attrs: {
                type: 'button',
                'data-ability': st.ability,
                'data-level': String(st.level),
                'aria-pressed': 'false',
                style: `--ab:${ABILITY_INFO[st.ability].color}`
            },
            on: {
                click: ()=>show(st)
            }
        }, [
            svg,
            el('b', {
                text: ABILITY_INFO[st.ability][lang]
            }),
            lv
        ]);
    }));
    const ms = milestones(j);
    const miles = el('div', {
        class: 'lc-gr-miles',
        attrs: {
            'data-gr': 'milestones'
        }
    }, ms.length ? ms.map((m, i)=>{
        const info = MILESTONE_INFO[m.key];
        const k = m.skill ? SKILL_BY_ID.get(m.skill) : undefined;
        return el('div', {
            class: 'lc-gr-mile',
            attrs: {
                'data-mile': m.key,
                style: `animation-delay:${i * 60}ms`,
                title: k ? tr(k.name, lang) : ''
            }
        }, [
            el('span', {
                class: 'lc-gr-mile-icon',
                text: info.icon
            }),
            el('span', {
                text: info[lang]
            }),
            el('small', {
                text: k ? `${k.icon} ${tr(k.name, lang)}` : ''
            })
        ]);
    }) : [
        el('p', {
            class: 'lc-gr-what',
            text: w('noMiles')
        })
    ]);
    const frames = replay(j);
    let timer = null;
    const counter = el('span', {
        class: 'lc-gr-count'
    });
    const setLevels = (levels)=>{
        for (const a of ABILITIES){
            const r = rings.get(a);
            setRing(r.svg, levels[a]);
            r.lv.textContent = LEVELS[levels[a]][lang];
        }
    };
    const stop = ()=>{
        if (timer) clearInterval(timer);
        timer = null;
        playBtn.textContent = `▶ ${w('play')}`;
        counter.textContent = '';
        setLevels(Object.fromEntries(states.map((s)=>[
                s.ability,
                s.level
            ])));
    };
    const playBtn = el('button', {
        class: 'lc-btn lc-gr-play',
        attrs: {
            type: 'button',
            'data-gr': 'replay'
        },
        text: `▶ ${w('play')}`,
        on: {
            click: ()=>{
                if (timer) return stop();
                if (!frames.length) return;
                let i = 0;
                setLevels(Object.fromEntries(ABILITIES.map((a)=>[
                        a,
                        0
                    ])));
                playBtn.textContent = `■ ${w('stop')}`;
                const tick = ()=>{
                    const f = frames[i];
                    if (!f) return stop();
                    setLevels(f.levels);
                    const k = f.skill ? SKILL_BY_ID.get(f.skill) : undefined;
                    counter.textContent = `${i + 1}/${frames.length} ${w('step')} · ${w('learned')} ${f.done}${k ? ` · ${k.icon} ${tr(k.name, lang)}` : ''}`;
                    i++;
                };
                tick();
                timer = setInterval(tick, 700);
            }
        }
    });
    if (!frames.length) playBtn.setAttribute('disabled', '');
    const nodes = [
        grid,
        el('div', {
            class: 'lc-gr-bar'
        }, [
            playBtn,
            counter
        ]),
        detail,
        el('h3', {
            class: 'lc-school-group',
            text: `🏅 ${w('miles')} · ${ms.length}/8`
        }),
        miles
    ];
    const strongest = [
        ...states
    ].sort((a, b)=>b.evidence.length - a.evidence.length)[0];
    if (strongest && strongest.evidence.length) show(strongest);
    else detail.append(el('p', {
        class: 'lc-gr-what',
        text: w('empty')
    }));
    return {
        nodes,
        stop,
        title: `🌱 ${w('title')}`,
        sub: w('sub')
    };
}
