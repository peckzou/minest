import { currentLang } from '../../i18n/index.js';
import { tr } from '../../school/i18n-en.js';
import { centerOf, slotOf } from '../../school/school-town.js';
import { SCHOOLS } from '../../school/schools.js';
import { el } from '../dom.js';
import { getKind } from './activities/index.js';
import { RARITY_INFO, SLOT_INFO, STAT_NAMES } from '../../school/gear.js';
import { learned, learnOutcome, markDone, gearForSkill, readProgress, recordMiss, schoolMastery, schoolProgress, totalProgress, writeProgress } from './progress.js';
import { say, word } from './hero/labels.js';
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
        for (const m of active)m.destroy();
        active.clear();
    };
    const body = el('div', {
        class: 'lc-school-body',
        attrs: {
            'data-ui': 'school-body'
        }
    });
    const heading = el('h2');
    const sub = el('small');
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
        body.replaceChildren(...whereRow(s), el('p', {
            class: 'lc-school-build',
            text: panelLang() === 'zh' ? `${label('build')}：${s.build}` : `${label('build')}: ${tr(s.build, 'en')}`
        }), ...s.skills.length ? s.skills.map((k)=>skillCard(s, k)) : [
            el('p', {
                class: 'lc-school-say',
                text: label('none')
            })
        ]);
        body.scrollTop = 0;
    }
    function whereRow(s) {
        const slot = slotOf(s);
        if (!slot) return [];
        const c = centerOf(slot);
        const row = el('p', {
            class: 'lc-school-where',
            attrs: {
                'data-school-where': s.id
            },
            text: `${label('where')} (${slot.x}, ${slot.z})`
        });
        if (locateOn) {
            row.append(' ', el('button', {
                class: 'lc-btn lc-school-locate',
                text: label('locate'),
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
            row.append(' ', el('button', {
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
    function playUnlock(outcome, card) {
        const r = card.getBoundingClientRect();
        const from = {
            x: r.left + Math.min(r.width / 2, 160),
            y: r.top + 24
        };
        const end = ()=>{
            if (!peeking) return;
            peeking = false;
            back.classList.remove('lc-school-peek');
        };
        peeking = true;
        back.classList.add('lc-school-peek');
        const guard = setTimeout(end, 12000);
        hooks?.learned(outcome, from, ()=>{
            clearTimeout(guard);
            end();
        });
    }
    function skillCard(s, k) {
        const title = ()=>`${k.icon} ${tr(k.name, panelLang())}${learned(answers, k) ? '  ✓ ' + label('learned') : ''}`;
        const heading3 = el('h3', {
            text: title()
        });
        const host = el('div', {
            class: 'lc-act-host',
            attrs: {
                'data-act-host': k.id
            }
        });
        const said = el('div', {
            class: 'lc-school-say',
            attrs: {
                'aria-live': 'polite'
            }
        });
        let current = null;
        const gear = gearForSkill(k);
        const chip = el('div', {
            class: 'lc-school-gear',
            attrs: {
                'data-gear': k.id,
                'data-got': learned(answers, k) ? '1' : '0',
                style: `--rarity:${RARITY_INFO[gear.rarity].color}`
            }
        }, [
            el('span', {
                text: gear.icon
            }),
            el('span', {
                text: `${learned(answers, k) ? word('gearOf') : word('unlocks')}: ${say(gear.name)}`
            }),
            el('span', {
                class: 'lc-school-gear-stat',
                text: `${say(RARITY_INFO[gear.rarity])} · ${say(SLOT_INFO[gear.slot])} · +${gear.power} ${say(STAT_NAMES[gear.stat])}`
            })
        ]);
        const card = el('section', {
            class: 'lc-school-skill',
            attrs: {
                'data-skill': k.id,
                'data-learned': learned(answers, k) ? '1' : '0',
                style: `--school-color:${s.color}`
            }
        }, [
            heading3,
            chip,
            el('p', {
                class: 'lc-school-lesson',
                text: tr(k.lesson, panelLang())
            }),
            host
        ]);
        const go = el('button', {
            class: 'lc-btn lc-act-go',
            text: label(learned(answers, k) ? 'replay' : 'start'),
            attrs: {
                type: 'button',
                'data-act': 'go'
            },
            on: {
                click: ()=>play()
            }
        });
        card.append(el('div', {
            class: 'lc-act-bar'
        }, [
            go,
            said
        ]));
        function play() {
            if (current) {
                current.destroy();
                active.delete(current);
                current = null;
            }
            host.replaceChildren();
            said.textContent = '';
            const kind = getKind(k.activity.kind);
            if (!kind) {
                said.textContent = label('unknown') + k.activity.kind;
                return;
            }
            try {
                current = kind.mount(host, k.activity, {
                    lang: panelLang(),
                    reduceMotion: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
                    onMiss: ()=>{
                        recordMiss(answers, k);
                        save();
                    },
                    onDone: ()=>{
                        const outcome = learnOutcome(answers, k, hooks?.bonusXp?.() ?? 0);
                        markDone(answers, k);
                        save();
                        card.setAttribute('data-learned', '1');
                        heading3.textContent = title();
                        said.textContent = label('right');
                        go.textContent = label('replay');
                        chip.setAttribute('data-got', '1');
                        chip.children[1].textContent = `${word('gearOf')}: ${say(gear.name)}`;
                        if (outcome.fresh) {
                            chip.setAttribute('data-new', '1');
                            if (hooks) playUnlock(outcome, card);
                        }
                    }
                });
                active.add(current);
                go.textContent = label('replay');
            } catch (e) {
                host.replaceChildren();
                said.textContent = label('unknown') + (e instanceof Error ? e.message : k.activity.kind);
            }
        }
        return card;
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
    const pill = el('div', {
        class: 'lc-card lc-school-pill',
        attrs: {
            'data-ui': 'school-card'
        }
    }, [
        button,
        langBtn
    ]);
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
        },
        close () {
            stopAll();
            peeking = false;
            back.classList.remove('lc-school-peek');
            back.setAttribute('hidden', '');
        }
    };
    parent.append(pill, back);
    return api;
}
