import { currentLang } from '../../i18n/index.js';
import { tr } from '../../school/i18n-en.js';
import { centerOf, slotOf } from '../../school/school-town.js';
import { SCHOOLS } from '../../school/schools.js';
import { el } from '../dom.js';
import { getKind } from './activities/index.js';
import { learned, markDone, readProgress, recordMiss, schoolProgress, totalProgress, writeProgress } from './progress.js';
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
export function mountSchoolPanel(parent, store = storage(), locateOn) {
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
        }));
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
            bar(p.done, p.total)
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
        return [
            row
        ];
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
        const say = el('div', {
            class: 'lc-school-say',
            attrs: {
                'aria-live': 'polite'
            }
        });
        let current = null;
        const card = el('section', {
            class: 'lc-school-skill',
            attrs: {
                'data-skill': k.id,
                'data-learned': learned(answers, k) ? '1' : '0',
                style: `--school-color:${s.color}`
            }
        }, [
            heading3,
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
            say
        ]));
        function play() {
            if (current) {
                current.destroy();
                active.delete(current);
                current = null;
            }
            host.replaceChildren();
            say.textContent = '';
            const kind = getKind(k.activity.kind);
            if (!kind) {
                say.textContent = label('unknown') + k.activity.kind;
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
                        markDone(answers, k);
                        save();
                        card.setAttribute('data-learned', '1');
                        heading3.textContent = title();
                        say.textContent = label('right');
                        go.textContent = label('replay');
                    }
                });
                active.add(current);
                go.textContent = label('replay');
            } catch (e) {
                host.replaceChildren();
                say.textContent = label('unknown') + (e instanceof Error ? e.message : k.activity.kind);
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
    const pill = el('div', {
        class: 'lc-card lc-school-pill',
        attrs: {
            'data-ui': 'school-card'
        }
    }, [
        button
    ]);
    closeBtn.textContent = label('close');
    upBtn.textContent = label('back');
    const api = {
        el: pill,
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
            back.setAttribute('hidden', '');
        }
    };
    parent.append(pill, back);
    return api;
}
