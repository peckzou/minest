import { currentLang } from '../../i18n/index.js';
import { tr } from '../../school/i18n-en.js';
import { centerOf, slotOf } from '../../school/school-town.js';
import { SCHOOLS } from '../../school/schools.js';
import { el } from '../dom.js';
import { getKind } from './activities/index.js';
import { RARITY_INFO, SLOT_INFO, STAT_NAMES } from '../../school/gear.js';
import { learned, learnOutcome, markDone, gearForSkill, readProgress, recordMiss, schoolMastery, schoolProgress, totalProgress, writeProgress } from './progress.js';
import { say, word } from './hero/labels.js';
import { readJourney, writeJourney, record, conceptLevels } from '../../school/journey.js';
import { openSkillScreen, pips } from './journey/skill-screen.js';
import { growthView } from './journey/growth.js';
import { compassView } from './journey/skill-compass.js';
import { starsAll, starsOf } from '../../school/skill-system.js';
import { frameworkOf } from '../../school/framework.js';
import { artElement, play as playArt, stillAt } from './cards/art.js';
import { colorOf } from './cards/skill-card.js';
if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL("./school-panel.css", import.meta.url).href }));
const LABELS = {
    open: {
        zh: '学校',
        en: 'Schools'
    },
    title: {
        zh: '学校之城',
        en: 'School City'
    },
    hint: {
        zh: '点一所学校，学它的技能，完成小互动就学会了。',
        en: 'Pick a school, learn its skills, finish the little activity to learn one.'
    },
    close: {
        zh: '关闭',
        en: 'Close'
    },
    back: {
        zh: '返回学校',
        en: 'All schools'
    },
    build: {
        zh: '怎么搭',
        en: 'How to build it'
    },
    where: {
        zh: '小城里的位置',
        en: 'In the town at'
    },
    locate: {
        zh: '定位',
        en: 'Show on map'
    },
    right: {
        zh: '做到了！',
        en: 'Done!'
    },
    start: {
        zh: '开始',
        en: 'Start'
    },
    replay: {
        zh: '再玩一次',
        en: 'Replay'
    },
    unknown: {
        zh: '这个互动暂时打不开：',
        en: 'This activity cannot open: '
    },
    none: {
        zh: '这所学校的技能还在准备中。',
        en: 'The skills of this school are on their way.'
    },
    learned: {
        zh: '已学会',
        en: 'Learned'
    },
    skills: {
        zh: '个技能',
        en: 'skills'
    },
    gUni: {
        zh: '大学',
        en: 'Universities'
    },
    gHigh: {
        zh: '中学',
        en: 'High schools'
    },
    gPrimary: {
        zh: '小学',
        en: 'Primary schools'
    },
    gOther: {
        zh: '其他',
        en: 'Others'
    },
    basedOn: {
        zh: '改编自 Little City（Derek Yao 与贡献者），非官方版',
        en: 'Adapted from Little City by Derek Yao and contributors; not an official version'
    },
    licence: {
        zh: 'MIT 许可声明',
        en: 'MIT licence'
    },
    growth: {
        zh: '成长',
        en: 'Growth'
    },
    compass: {
        zh: '罗盘',
        en: 'Compass'
    },
    enter: {
        zh: '走进学校',
        en: 'Go inside'
    }
};
const panelLang = ()=>currentLang() === 'zh' ? 'zh' : 'en';
const schoolName = (s)=>panelLang() === 'zh' ? s.name : s.en;
const label = (k)=>LABELS[k][panelLang()];
const GROUPS = [
    {
        label: 'gUni',
        has: (s)=>s.kind === 'university'
    },
    {
        label: 'gHigh',
        has: (s)=>s.kind === 'high-school'
    },
    {
        label: 'gPrimary',
        has: (s)=>s.kind === 'primary-school'
    },
    {
        label: 'gOther',
        has: (s)=>s.kind !== 'university' && s.kind !== 'high-school' && s.kind !== 'primary-school'
    }
];
function storage() {
    try {
        return window.localStorage;
    } catch  {
        return null;
    }
}
export function mountSchoolPanel(parent, store = storage(), locateOn, hooks, chooseLanguage) {
    const answers = readProgress(store);
    const active = new Set();
    const stopAll = ()=>{
        showEnter(null);
        for (const m of active)m.destroy();
        active.clear();
        closeScreen();
        stopGrowth?.();
        stopGrowth = null;
    };
    const journeyStore = storage();
    const journey = readJourney(journeyStore);
    const saveJourney = ()=>writeJourney(journeyStore, journey);
    let screen = null;
    let stopGrowth = null;
    const body = el('div', {
        class: 'lc-school-body',
        attrs: {
            'data-ui': 'school-body'
        }
    });
    const heading = el('h2');
    const sub = el('small');
    const enterBtn = el('button', {
        class: 'lc-btn lc-school-up lc-school-enter',
        attrs: {
            type: 'button',
            'data-school': 'enter',
            hidden: ''
        },
        on: {
            click: ()=>{
                const s = enterBtn.dataset.for ? SCHOOLS.find((x)=>x.id === enterBtn.dataset.for) : undefined;
                if (!s || !hooks?.enterInterior) return;
                api.close();
                hooks.enterInterior(s);
            }
        }
    });
    const showEnter = (s)=>{
        if (s && hooks?.enterInterior && hooks.canEnter?.(s)) {
            enterBtn.dataset.for = s.id;
            enterBtn.textContent = `🚪 ${label('enter')}`;
            enterBtn.title = `${label('enter')} · ${schoolName(s)}`;
            enterBtn.removeAttribute('hidden');
        } else {
            delete enterBtn.dataset.for;
            enterBtn.setAttribute('hidden', '');
        }
    };
    const upBtn = el('button', {
        class: 'lc-btn lc-school-up',
        attrs: {
            type: 'button',
            'data-school': 'up',
            hidden: ''
        },
        on: {
            click: ()=>showList()
        }
    });
    const closeBtn = el('button', {
        class: 'lc-btn lc-school-x',
        attrs: {
            type: 'button',
            'data-school': 'close'
        },
        on: {
            click: ()=>api.close()
        }
    });
    const panel = el('div', {
        class: 'lc-pop lc-school',
        attrs: {
            role: 'dialog',
            'aria-modal': 'true'
        }
    }, [
        el('div', {
            class: 'lc-school-head'
        }, [
            el('div', {
                attrs: {
                    style: 'flex:1'
                }
            }, [
                heading,
                sub
            ]),
            enterBtn,
            upBtn,
            closeBtn
        ]),
        body
    ]);
    const back = el('div', {
        class: 'lc-school-back',
        attrs: {
            hidden: '',
            'data-ui': 'school'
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
    const save = ()=>writeProgress(store, answers);
    const bar = (done, total)=>el('div', {
            class: 'lc-school-bar'
        }, [
            el('i', {
                attrs: {
                    style: `width:${total ? done / total * 100 : 0}%`
                }
            })
        ]);
    function showList() {
        stopAll();
        const all = totalProgress(answers);
        heading.textContent = `${label('title')}  ${all.done}/${all.total}`;
        sub.textContent = label('hint');
        upBtn.setAttribute('hidden', '');
        body.scrollTop = 0;
        body.replaceChildren(...GROUPS.flatMap((g)=>{
            const list = SCHOOLS.filter(g.has);
            if (!list.length) return [];
            const done = list.reduce((n, s)=>n + schoolProgress(answers, s).done, 0);
            const total = list.reduce((n, s)=>n + schoolProgress(answers, s).total, 0);
            return [
                el('h3', {
                    class: 'lc-school-group',
                    attrs: {
                        'data-group': g.label
                    },
                    text: `${label(g.label)} · ${list.length}  ${done}/${total}`
                }),
                el('div', {
                    class: 'lc-school-grid'
                }, list.map(schoolCard))
            ];
        }), el('p', {
            class: 'lc-school-licence'
        }, [
            el('a', {
                text: label('basedOn'),
                attrs: {
                    href: 'https://littlecity.io',
                    target: '_blank',
                    rel: 'noopener'
                }
            }),
            ' · ',
            el('a', {
                text: label('licence'),
                attrs: {
                    href: './LICENSE.txt',
                    target: '_blank',
                    rel: 'license noopener'
                }
            })
        ]));
    }
    function schoolCard(s) {
        const p = schoolProgress(answers, s);
        return el('button', {
            class: 'lc-school-card',
            attrs: {
                type: 'button',
                'data-school': s.id,
                style: `--school-color:${s.color}`
            },
            on: {
                click: ()=>showSchool(s)
            }
        }, [
            el('span', {
                class: 'lc-school-icon',
                text: s.icon
            }),
            el('span', {
                class: 'lc-school-name',
                text: schoolName(s)
            }),
            ...panelLang() === 'zh' ? [
                el('span', {
                    class: 'lc-school-sub',
                    text: s.en
                })
            ] : [],
            el('span', {
                class: 'lc-school-sub',
                text: `${p.done}/${p.total} ${label('skills')}`
            }),
            bar(p.done, p.total),
            el('div', {
                class: 'lc-school-mastery',
                attrs: {
                    'data-mastery': String(schoolMastery(answers, s)),
                    title: `${word('total')} ${schoolMastery(answers, s)}`
                }
            }, [
                el('i', {
                    attrs: {
                        style: `width:${schoolMastery(answers, s)}%`
                    }
                })
            ])
        ]);
    }
    function showSchool(s) {
        stopAll();
        heading.textContent = `${s.icon} ${schoolName(s)}`;
        sub.textContent = panelLang() === 'zh' ? `${s.en} · ${s.motto}` : tr(s.motto, 'en');
        upBtn.removeAttribute('hidden');
        showEnter(s);
        const concepts = conceptLevels(journey);
        const starMap = starsAll(journey);
        const nextUp = s.skills.find((k)=>!learned(answers, k));
        const path = el('ol', {
            class: 'lc-sk-path',
            attrs: {
                'data-school-path': s.id,
                style: `--school-color:${s.color}`
            }
        }, s.skills.map((k, i)=>{
            const got = learned(answers, k);
            const gear = gearForSkill(k);
            const lv = concepts.get(k.id) ?? 0;
            return el('li', {
                class: 'lc-sk-stop',
                attrs: {
                    style: `--i:${i}`
                }
            }, [
                el('button', {
                    class: 'lc-sk-node',
                    attrs: {
                        type: 'button',
                        'data-skill': k.id,
                        'data-learned': got ? '1' : '0',
                        'data-next': k === nextUp ? '1' : '0',
                        'aria-label': `${i + 1}. ${tr(k.name, panelLang())}${got ? ' ✓' : ''}`,
                        title: tr(k.name, panelLang())
                    },
                    on: {
                        click: ()=>openSkill(s, k),
                        pointerenter: (e)=>playArt(e.currentTarget.querySelector('.lc-sk-node-art')),
                        pointerleave: (e)=>stillAt(e.currentTarget.querySelector('.lc-sk-node-art'))
                    }
                }, [
                    el('span', {
                        class: 'lc-sk-node-num',
                        text: String(i + 1)
                    }),
                    artElement(k, colorOf(frameworkOf(k.id)), panelLang(), 'lc-sk-node-art'),
                    el('span', {
                        class: 'lc-sk-node-gear',
                        attrs: {
                            'data-got': got ? '1' : '0',
                            style: `--rarity:${RARITY_INFO[gear.rarity].color}`,
                            title: `${say(gear.name)} · ${say(RARITY_INFO[gear.rarity])} · +${gear.power} ${say(STAT_NAMES[gear.stat])}`
                        },
                        text: gear.icon
                    }),
                    ...got ? [
                        el('span', {
                            class: 'lc-sk-node-check',
                            text: '✓',
                            attrs: {
                                'aria-hidden': 'true'
                            }
                        })
                    ] : []
                ]),
                el('span', {
                    class: 'lc-sk-node-name',
                    text: tr(k.name, panelLang())
                }),
                el('span', {
                    class: 'lc-sk-node-stars',
                    attrs: {
                        'data-stars': String(starsOf(starMap, k.id, got)),
                        'aria-label': `${starsOf(starMap, k.id, got)}/3 ★`
                    },
                    text: '★'.repeat(starsOf(starMap, k.id, got)) + '☆'.repeat(3 - starsOf(starMap, k.id, got))
                }),
                pips(lv)
            ]);
        }));
        body.replaceChildren(...whereRow(s), ...s.skills.length ? [
            path
        ] : [
            el('p', {
                class: 'lc-school-say',
                text: label('none')
            })
        ], el('details', {
            class: 'lc-school-build'
        }, [
            el('summary', {
                text: `🏗 ${label('build')}`
            }),
            el('p', {
                text: panelLang() === 'zh' ? s.build : tr(s.build, 'en')
            })
        ]));
        body.scrollTop = 0;
    }
    function whereRow(s) {
        const slot = slotOf(s);
        if (!slot) return [];
        const c = centerOf(slot);
        const row = el('div', {
            class: 'lc-school-where',
            attrs: {
                'data-school-where': s.id
            }
        }, [
            el('span', {
                class: 'lc-school-coords',
                text: `📍 (${slot.x}, ${slot.z})`,
                attrs: {
                    title: label('where')
                }
            })
        ]);
        if (locateOn) {
            row.append(el('button', {
                class: 'lc-btn lc-school-locate',
                text: `🗺 ${label('locate')}`,
                attrs: {
                    type: 'button',
                    'data-school': 'locate'
                },
                on: {
                    click: ()=>(api.close(), locateOn(c.x, c.y, c.z))
                }
            }));
        }
        if (hooks) {
            row.append(el('button', {
                class: 'lc-btn lc-school-locate lc-school-go',
                text: `🧒 ${word('goSchool')}`,
                attrs: {
                    type: 'button',
                    'data-school': 'go'
                },
                on: {
                    click: ()=>(api.close(), hooks.goToSchool(s))
                }
            }));
        }
        return [
            row
        ];
    }
    let peeking = false;
    function playUnlock(outcome, from, onEnd) {
        const r = from.getBoundingClientRect();
        const at = {
            x: r.left + r.width / 2,
            y: r.top + Math.min(r.height / 2, 120)
        };
        let ended = false;
        const end = ()=>{
            if (ended) return;
            ended = true;
            peeking = false;
            back.classList.remove('lc-school-peek');
            syncOpen();
            onEnd();
        };
        peeking = true;
        back.classList.add('lc-school-peek');
        syncOpen();
        const guard = setTimeout(end, 12000);
        hooks?.learned(outcome, at, ()=>{
            clearTimeout(guard);
            end();
        });
    }
    function openSkill(s, k) {
        closeScreen();
        screen = openSkillScreen(back, s, k, {
            lang: panelLang,
            journey,
            save: saveJourney,
            isLearned: (x)=>learned(answers, x),
            onMiss: (x)=>{
                recordMiss(answers, x);
                save();
            },
            onWin: (x, from, ready)=>{
                const outcome = learnOutcome(answers, x, hooks?.bonusXp?.() ?? 0);
                markDone(answers, x);
                save();
                api.story.changed?.();
                if (outcome.fresh && hooks) playUnlock(outcome, from, ready);
                else ready();
            },
            open: (x)=>openSkill(s, x),
            extra: (x)=>api.story.extra?.(x) ?? null,
            openAny: (school, skill)=>openSkill(school, skill),
            compass: (x)=>{
                closeScreen();
                showCompass(x.id);
            },
            seeCard: (x)=>api.story.card?.(x),
            exit: ()=>{
                closeScreen();
                showSchool(s);
                body.querySelector(`[data-skill="${k.id}"]`)?.focus({
                    preventScroll: false
                });
            }
        });
        back.setAttribute('data-screen', 'skill');
    }
    function closeScreen() {
        screen?.destroy();
        screen = null;
        back.removeAttribute('data-screen');
    }
    function showCompass(focus) {
        stopAll();
        const c = compassView({
            lang: panelLang(),
            journey,
            learned: (id)=>answers[id]?.done === true,
            play: (school, skill)=>openSkill(school, skill),
            navigate: (school, skill)=>{
                api.close();
                api.story.navigate?.(school, skill);
            },
            focus
        });
        heading.textContent = c.title;
        sub.textContent = c.sub;
        upBtn.removeAttribute('hidden');
        body.replaceChildren(...c.nodes);
        body.scrollTop = 0;
    }
    function showGrowth() {
        stopAll();
        const g = growthView(journey, panelLang());
        stopGrowth = g.stop;
        heading.textContent = g.title;
        sub.textContent = g.sub;
        upBtn.removeAttribute('hidden');
        body.replaceChildren(...g.nodes);
        body.scrollTop = 0;
    }
    const button = el('button', {
        class: 'lc-btn lc-school-btn',
        title: label('title'),
        attrs: {
            type: 'button',
            'aria-label': label('title'),
            'data-ui': 'school-open'
        },
        on: {
            click: ()=>api.open()
        }
    }, [
        el('span', {
            text: '🏫'
        }),
        el('span', {
            class: 'lc-school-btn-label',
            text: label('open')
        })
    ]);
    const zh = panelLang() === 'zh';
    const langBtn = chooseLanguage ? el('button', {
        class: 'lc-btn lc-school-btn lc-school-lang',
        title: zh ? 'Switch to English' : '切换到中文',
        text: zh ? 'EN' : '中文',
        attrs: {
            type: 'button',
            'aria-label': zh ? 'Switch to English' : '切换到中文',
            lang: zh ? 'en' : 'zh-Hans',
            'data-ui': 'school-lang'
        },
        on: {
            click: ()=>chooseLanguage(zh ? 'en' : 'zh')
        }
    }) : null;
    const growthBtn = el('button', {
        class: 'lc-btn lc-school-btn lc-school-growth',
        title: label('growth'),
        attrs: {
            type: 'button',
            'aria-label': label('growth'),
            'data-ui': 'school-growth'
        },
        on: {
            click: ()=>(showGrowth(), back.removeAttribute('hidden'), syncOpen())
        }
    }, [
        el('span', {
            text: '🌱'
        }),
        el('span', {
            class: 'lc-school-btn-label',
            text: label('growth')
        })
    ]);
    const compassBtn = el('button', {
        class: 'lc-btn lc-school-btn lc-school-compass',
        title: label('compass'),
        attrs: {
            type: 'button',
            'aria-label': label('compass'),
            'data-ui': 'school-compass'
        },
        on: {
            click: ()=>(showCompass(), back.removeAttribute('hidden'), syncOpen())
        }
    }, [
        el('span', {
            text: '🧭'
        }),
        el('span', {
            class: 'lc-school-btn-label',
            text: label('compass')
        })
    ]);
    const pill = el('div', {
        class: 'lc-card lc-school-pill',
        attrs: {
            'data-ui': 'school-card'
        }
    }, [
        button,
        compassBtn,
        growthBtn,
        langBtn
    ]);
    const syncOpen = ()=>{
        parent.classList.toggle('lc-school-open', !back.hasAttribute('hidden') && !peeking);
    };
    closeBtn.textContent = label('close');
    upBtn.textContent = label('back');
    const api = {
        el: pill,
        progress: ()=>answers,
        button,
        get isOpen () {
            return !back.hasAttribute('hidden');
        },
        open (schoolId) {
            const s = schoolId ? SCHOOLS.find((x)=>x.id === schoolId) : undefined;
            if (s) showSchool(s);
            else showList();
            back.removeAttribute('hidden');
            syncOpen();
        },
        play (s, k) {
            stopAll();
            showSchool(s);
            back.removeAttribute('hidden');
            syncOpen();
            openSkill(s, k);
        },
        showGrowth () {
            showGrowth();
            back.removeAttribute('hidden');
            syncOpen();
        },
        showCompass (focus) {
            showCompass(focus);
            back.removeAttribute('hidden');
            syncOpen();
        },
        journey: ()=>journey,
        saveJourney: ()=>saveJourney(),
        story: {},
        found (places) {
            for (const p of places)record(journey, 'place.find', {
                data: {
                    place: p
                }
            });
            if (places.length) saveJourney();
        },
        close () {
            stopAll();
            api.story.changed?.();
            peeking = false;
            back.classList.remove('lc-school-peek');
            back.setAttribute('hidden', '');
            syncOpen();
        }
    };
    parent.append(pill, back);
    return api;
}
