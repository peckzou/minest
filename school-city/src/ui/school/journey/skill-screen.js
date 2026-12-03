import { tr } from '../../../school/i18n-en.js';
import { ABILITY_INFO, CONCEPT_LEVELS, conceptLevels, evidenceOf, record, recordWin } from '../../../school/journey.js';
import { el } from '../../dom.js';
import { getKind } from '../activities/index.js';
import { domainInfo, frameworkOf, p21Info, strandInfo } from '../../../school/framework.js';
import { MAX_STARS, neighbours, starsAll } from '../../../school/skill-system.js';
import { artElement, play as playArt } from '../cards/art.js';
import { colorOf } from '../cards/skill-card.js';
if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL("./journey.css", import.meta.url).href }));
const W = {
    back: {
        zh: '回到路线图',
        en: 'Back to the path'
    },
    hint: {
        zh: '提示',
        en: 'Hint'
    },
    hintNote: {
        zh: '看了提示也没关系，记录里会写“看提示做到”。',
        en: 'Reading the hint is fine; the record says "done with the hint".'
    },
    keep: {
        zh: '再试试',
        en: 'Try again'
    },
    missed: {
        zh: '次尝试',
        en: 'tries'
    },
    cant: {
        zh: '这个互动暂时打不开：',
        en: 'This activity cannot open: '
    },
    concept: {
        zh: '概念',
        en: 'Concept'
    },
    gained: {
        zh: '这次的证据',
        en: 'Evidence this time'
    },
    noNew: {
        zh: '这次没有新的能力证据，换一种做法再来也可以。',
        en: 'No new evidence this time; try it another way.'
    },
    errorsOk: {
        zh: '错过也是里程碑',
        en: 'Wrong tries are milestones'
    },
    hardest: {
        zh: '哪一步最难？',
        en: 'Which step was hardest?'
    },
    say: {
        zh: '一句话：你是怎么做到的？（写了才算反思）',
        en: 'How did you do it? (writing counts as reflection)'
    },
    next: {
        zh: '下一关',
        en: 'Next'
    },
    map: {
        zh: '路线图',
        en: 'Path'
    },
    again: {
        zh: '再玩一次',
        en: 'Play again'
    },
    sysNext: {
        zh: '体系下一步',
        en: 'Next on the ladder'
    },
    record: {
        zh: '新纪录！',
        en: 'New best!'
    },
    where: {
        zh: '在体系里',
        en: 'In the system'
    },
    std: {
        zh: '标准',
        en: 'Standard'
    },
    byTopic: {
        zh: '按主题归类',
        en: 'placed by topic'
    },
    step: {
        zh: '第',
        en: 'rung'
    },
    compass: {
        zh: '罗盘',
        en: 'Compass'
    },
    newCard: {
        zh: '🃏 新技能卡！已收进背包',
        en: '🃏 New skill card! In your backpack'
    },
    seeCard: {
        zh: '看卡牌',
        en: 'See the card'
    }
};
const STEPS = [
    {
        id: 'see',
        icon: '👀',
        zh: '看懂画面',
        en: 'Seeing it'
    },
    {
        id: 'think',
        icon: '🧠',
        zh: '想出办法',
        en: 'Working it out'
    },
    {
        id: 'do',
        icon: '✋',
        zh: '动手去做',
        en: 'Doing it'
    },
    {
        id: 'fix',
        icon: '🔁',
        zh: '改正错误',
        en: 'Fixing a mistake'
    }
];
const reduceMotion = ()=>typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export function pips(level, cls = 'lc-sk-pips') {
    return el('span', {
        class: cls,
        attrs: {
            'data-level': String(level),
            'aria-hidden': 'true'
        }
    }, [
        1,
        2,
        3,
        4
    ].map((i)=>el('i', {
            attrs: {
                'data-on': i <= level ? '1' : '0'
            }
        })));
}
export function openSkillScreen(parent, s, k, deps) {
    const L = deps.lang();
    const w = (key)=>W[key][L];
    const name = tr(k.name, L);
    let current = null;
    let observer = null;
    let misses = 0;
    let hintLogged = false;
    let starsBefore = 0;
    const fw = frameworkOf(k.id);
    const nb = neighbours(k.id);
    const hintBox = el('div', {
        class: 'lc-sk-hint',
        attrs: {
            hidden: '',
            role: 'note'
        }
    }, [
        el('p', {
            text: tr(k.lesson, L)
        }),
        ...fw ? [
            el('div', {
                class: 'lc-sk-pro',
                attrs: {
                    'data-sk': 'pro'
                }
            }, [
                el('span', {
                    text: `${domainInfo(fw.domain).icon} ${domainInfo(fw.domain)[L]} › ${strandInfo(fw.strand)[L]}`
                }),
                el('span', {
                    text: `🎓 ${fw.gradeBand === 'college' ? L === 'zh' ? '大学' : 'College' : fw.gradeBand}`
                }),
                el('span', {
                    text: `📐 ${domainInfo(fw.domain).framework} ${fw.standard ? (fw.approx ? '≈ ' : '') + fw.standard : '· ' + w('byTopic')}`
                }),
                el('span', {
                    text: `🤝 P21 · ${p21Info(fw.p21)[L]}`
                }),
                el('span', {
                    text: `🪜 ${w('where')}: ${nb.at + 1}/${nb.of}`
                })
            ])
        ] : [],
        el('small', {
            text: w('hintNote')
        })
    ]);
    const hintBtn = el('button', {
        class: 'lc-btn lc-sk-hintbtn',
        attrs: {
            type: 'button',
            'aria-label': w('hint'),
            'aria-expanded': 'false',
            'data-sk': 'hint',
            title: w('hint')
        },
        text: '💡',
        on: {
            click: ()=>{
                const show = hintBox.hasAttribute('hidden');
                hintBox.toggleAttribute('hidden', !show);
                hintBtn.setAttribute('aria-expanded', String(show));
                if (show && !hintLogged) {
                    hintLogged = true;
                    record(deps.journey, 'hint.open', {
                        skill: k.id,
                        school: s.id
                    });
                    deps.save();
                }
            }
        }
    });
    const dots = el('div', {
        class: 'lc-sk-dots',
        attrs: {
            'aria-hidden': 'true'
        }
    }, s.skills.map((x)=>el('i', {
            attrs: {
                'data-state': x.id === k.id ? 'now' : deps.isLearned(x) ? 'done' : 'todo'
            }
        })));
    const top = el('div', {
        class: 'lc-sk-top'
    }, [
        el('button', {
            class: 'lc-btn lc-sk-backbtn',
            text: '←',
            attrs: {
                type: 'button',
                'aria-label': w('back'),
                title: w('back'),
                'data-sk': 'back'
            },
            on: {
                click: ()=>deps.exit()
            }
        }),
        el('span', {
            class: 'lc-sk-crest',
            text: s.icon,
            attrs: {
                'aria-hidden': 'true'
            }
        }),
        el('h2', {
            class: 'lc-sk-title'
        }, [
            el('span', {
                class: 'lc-sk-icon',
                text: k.icon
            }),
            el('span', {
                text: name
            })
        ]),
        dots,
        hintBtn
    ]);
    const host = el('div', {
        class: 'lc-act-host',
        attrs: {
            'data-act-host': k.id
        }
    });
    const fit = el('div', {
        class: 'lc-sk-fit'
    }, [
        host
    ]);
    const stage = el('div', {
        class: 'lc-sk-stage'
    }, [
        fit
    ]);
    const tries = el('div', {
        class: 'lc-sk-tries',
        attrs: {
            'aria-live': 'polite',
            'data-sk': 'tries'
        }
    });
    const result = el('div', {
        class: 'lc-sk-result',
        attrs: {
            hidden: '',
            'data-sk': 'result'
        }
    });
    const root = el('div', {
        class: 'lc-sk',
        attrs: {
            role: 'dialog',
            'aria-label': name,
            'data-ui': 'skill-screen',
            'data-skill': k.id,
            style: `--school-color:${s.color}`
        }
    }, [
        top,
        hintBox,
        stage,
        tries,
        result
    ]);
    root.addEventListener('keydown', (e)=>{
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        if (!hintBox.hasAttribute('hidden')) hintBtn.click();
        else deps.exit();
    });
    parent.append(root);
    let baseW = 0;
    const refit = ()=>{
        const sw = stage.clientWidth, sh = stage.clientHeight;
        if (!sw || !sh || !baseW) return;
        const h = host.offsetHeight || 1;
        const k2 = Math.max(0.5, Math.min(sw / baseW, sh / h, 2.2));
        host.style.transform = k2 === 1 ? '' : `scale(${k2})`;
        fit.style.width = `${Math.round(baseW * k2)}px`;
        fit.style.height = `${Math.round(h * k2)}px`;
    };
    function showTries() {
        tries.replaceChildren();
        if (!misses) return;
        tries.append(el('span', {
            class: 'lc-sk-marks'
        }, Array.from({
            length: Math.min(misses, 8)
        }, ()=>el('i', {
                text: '💥'
            }))), el('span', {
            text: `${misses} ${w('missed')} · ${w('keep')}`
        }));
    }
    function start() {
        current?.destroy();
        current = null;
        misses = 0;
        hintLogged = false;
        result.setAttribute('hidden', '');
        stage.removeAttribute('hidden');
        showTries();
        host.replaceChildren();
        host.style.transform = '';
        record(deps.journey, 'skill.open', {
            skill: k.id,
            school: s.id
        });
        deps.save();
        const kind = getKind(k.activity.kind);
        if (!kind) {
            tries.textContent = w('cant') + k.activity.kind;
            return;
        }
        baseW = Math.max(240, Math.min(560, stage.clientWidth || 560));
        host.style.width = `${baseW}px`;
        try {
            current = kind.mount(host, k.activity, {
                lang: L,
                reduceMotion: reduceMotion(),
                onMiss: ()=>{
                    misses++;
                    record(deps.journey, 'activity.miss', {
                        skill: k.id,
                        school: s.id
                    });
                    deps.save();
                    deps.onMiss(k);
                    showTries();
                    root.classList.remove('lc-sk-shake');
                    void root.offsetWidth;
                    root.classList.add('lc-sk-shake');
                },
                onDone: ()=>{
                    const before = new Set(evidenceOf(deps.journey).map((e)=>`${e.ability}:${e.event}`));
                    starsBefore = starsAll(deps.journey).get(k.id) ?? 0;
                    const win = recordWin(deps.journey, k.id, s.id, k.activity.kind);
                    deps.save();
                    const fresh = evidenceOf(deps.journey).filter((e)=>e.event === win.id && !before.has(`${e.ability}:${e.event}`));
                    deps.onWin(k, fit, ()=>showResult(fresh, win.data?.misses));
                }
            });
        } catch (e) {
            host.replaceChildren();
            tries.textContent = w('cant') + (e instanceof Error ? e.message : k.activity.kind);
            return;
        }
        refit();
        requestAnimationFrame(refit);
    }
    function showResult(fresh, missCount) {
        if (!root.isConnected) return;
        current?.destroy();
        current = null;
        stage.setAttribute('hidden', '');
        tries.replaceChildren();
        dots.querySelector('[data-state="now"]')?.setAttribute('data-done', '1');
        const level = conceptLevels(deps.journey).get(k.id) ?? 0;
        const starsNow = starsAll(deps.journey).get(k.id) ?? 0;
        const thisWin = missCount === 0 && !hintLogged ? 3 : !hintLogged ? 2 : 1;
        const sysNext = nb.next;
        const at = s.skills.indexOf(k);
        const nextSkill = s.skills.slice(at + 1).find((x)=>!deps.isLearned(x)) ?? s.skills.find((x)=>x !== k && !deps.isLearned(x)) ?? s.skills[at + 1];
        let step = '';
        const input = el('input', {
            class: 'lc-sk-say',
            attrs: {
                type: 'text',
                maxlength: '120',
                placeholder: w('say'),
                'aria-label': w('say'),
                'data-sk': 'say'
            }
        });
        input.addEventListener('keydown', (e)=>e.stopPropagation());
        const stepBtns = STEPS.map((st)=>el('button', {
                class: 'lc-btn lc-sk-step',
                attrs: {
                    type: 'button',
                    'aria-pressed': 'false',
                    'data-step': st.id,
                    title: st[L]
                },
                on: {
                    click: ()=>{
                        step = step === st.id ? '' : st.id;
                        for (const b of stepBtns)b.setAttribute('aria-pressed', String(b.getAttribute('data-step') === step));
                    }
                }
            }, [
                el('span', {
                    class: 'lc-sk-step-icon',
                    text: st.icon
                }),
                el('span', {
                    text: st[L]
                })
            ]));
        let kept = false;
        const keep = ()=>{
            if (kept) return;
            kept = true;
            const text = input.value.trim();
            if (!step && !text) return;
            record(deps.journey, 'reflect', {
                skill: k.id,
                school: s.id,
                data: {
                    step,
                    text
                }
            });
            deps.save();
        };
        const leave = (then)=>()=>(keep(), then());
        const chips = fresh.length ? fresh.map((e, i)=>{
            const a = ABILITY_INFO[e.ability];
            return el('span', {
                class: 'lc-sk-chip',
                attrs: {
                    style: `--ab:${a.color};animation-delay:${200 + i * 140}ms`,
                    title: a.what[L],
                    'data-ability': e.ability
                }
            }, [
                el('b', {
                    text: a.icon
                }),
                el('span', {
                    text: `${a[L]} +1`
                })
            ]);
        }) : [
            el('span', {
                class: 'lc-sk-none',
                text: w('noNew')
            })
        ];
        if (missCount > 0) chips.push(el('span', {
            class: 'lc-sk-chip lc-sk-chip-soft',
            attrs: {
                style: '--ab:#c24a5b'
            }
        }, [
            el('b', {
                text: '💥'
            }),
            el('span', {
                text: `×${missCount} · ${w('errorsOk')}`
            })
        ]));
        const stampArt = artElement(k, colorOf(frameworkOf(k.id)), L, 'lc-sk-stamp-art');
        result.replaceChildren(el('div', {
            class: 'lc-sk-stamp',
            attrs: {
                'data-sk': 'stamp'
            }
        }, [
            ...starsBefore === 0 ? [
                el('span', {
                    class: 'lc-sk-newcard',
                    attrs: {
                        'data-sk': 'new-card'
                    },
                    text: w('newCard')
                })
            ] : [],
            stampArt,
            el('span', {
                class: 'lc-sk-stamp-name',
                text: name
            }),
            el('span', {
                class: 'lc-sk-stamp-level'
            }, [
                pips(level),
                el('span', {
                    text: `${w('concept')} · ${CONCEPT_LEVELS[level][L]}`
                })
            ])
        ]), el('div', {
            class: 'lc-sk-starrow',
            attrs: {
                'data-sk': 'stars',
                'aria-label': `${thisWin}/${MAX_STARS} ★`
            }
        }, [
            ...[
                1,
                2,
                3
            ].map((i)=>el('span', {
                    class: 'lc-sk-star',
                    attrs: {
                        'data-on': i <= thisWin ? '1' : '0',
                        style: `animation-delay:${250 + i * 180}ms`
                    },
                    text: '★'
                })),
            ...starsNow > starsBefore && starsBefore > 0 ? [
                el('span', {
                    class: 'lc-sk-best',
                    text: w('record')
                })
            ] : []
        ]), el('div', {
            class: 'lc-sk-chips',
            attrs: {
                'aria-label': w('gained')
            }
        }, chips), ...[
            deps.extra?.(k)
        ].filter((x)=>!!x), el('div', {
            class: 'lc-sk-reflect'
        }, [
            el('div', {
                class: 'lc-sk-ask',
                text: `🪞 ${w('hardest')}`
            }),
            el('div', {
                class: 'lc-sk-steps'
            }, stepBtns),
            input
        ]), el('div', {
            class: 'lc-sk-go'
        }, [
            el('button', {
                class: 'lc-btn',
                attrs: {
                    type: 'button',
                    'data-sk': 'again'
                },
                text: `↻ ${w('again')}`,
                on: {
                    click: leave(start)
                }
            }),
            el('button', {
                class: 'lc-btn',
                attrs: {
                    type: 'button',
                    'data-sk': 'map'
                },
                text: `🗺 ${w('map')}`,
                on: {
                    click: leave(()=>deps.exit())
                }
            }),
            ...deps.seeCard ? [
                el('button', {
                    class: 'lc-btn',
                    attrs: {
                        type: 'button',
                        'data-sk': 'card'
                    },
                    text: `🃏 ${w('seeCard')}`,
                    on: {
                        click: leave(()=>deps.seeCard(k))
                    }
                })
            ] : [],
            ...deps.compass ? [
                el('button', {
                    class: 'lc-btn',
                    attrs: {
                        type: 'button',
                        'data-sk': 'compass'
                    },
                    text: `🧭 ${w('compass')}`,
                    on: {
                        click: leave(()=>deps.compass(k))
                    }
                })
            ] : [],
            ...nextSkill && nextSkill !== k ? [
                el('button', {
                    class: 'lc-btn lc-sk-next',
                    attrs: {
                        type: 'button',
                        'data-sk': 'next'
                    },
                    text: `${nextSkill.icon} ${w('next')} ▶`,
                    on: {
                        click: leave(()=>deps.open(nextSkill))
                    }
                })
            ] : [],
            ...sysNext && deps.openAny ? [
                el('button', {
                    class: 'lc-btn lc-sk-next lc-sk-sysnext',
                    attrs: {
                        type: 'button',
                        'data-sk': 'system-next',
                        title: `${sysNext.school.icon} ${L === 'zh' ? sysNext.school.name : sysNext.school.en}`
                    },
                    text: `🪜 ${w('sysNext')}: ${sysNext.skill.icon} ${tr(sysNext.skill.name, L)}`,
                    on: {
                        click: leave(()=>deps.openAny(sysNext.school, sysNext.skill))
                    }
                })
            ] : []
        ]));
        result.removeAttribute('hidden');
        requestAnimationFrame(()=>playArt(stampArt));
        (result.querySelector('[data-sk="next"]') ?? result.querySelector('[data-sk="map"]'))?.focus({
            preventScroll: true
        });
        api.keep = keep;
    }
    if (typeof ResizeObserver === 'function') {
        observer = new ResizeObserver(()=>refit());
        observer.observe(stage);
        observer.observe(host);
    }
    const api = {
        el: root,
        keep: ()=>{},
        destroy () {
            api.keep();
            observer?.disconnect();
            observer = null;
            current?.destroy();
            current = null;
            root.remove();
        }
    };
    start();
    top.querySelector('[data-sk="back"]')?.focus({
        preventScroll: true
    });
    return api;
}
