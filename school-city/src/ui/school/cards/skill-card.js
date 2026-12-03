import { domainInfo, frameworkOf, p21Info, strandInfo } from '../../../school/framework.js';
import { tr } from '../../../school/i18n-en.js';
import { MAX_STARS, neighbours } from '../../../school/skill-system.js';
import { el } from '../../dom.js';
import { DOMAIN_COLOR } from '../journey/skill-compass.js';
import { artElement, lighten, play, stillAt } from './art.js';
if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL("./cards.css", import.meta.url).href }));
const W = {
    band: {
        zh: '学段',
        en: 'Band'
    },
    college: {
        zh: '大学',
        en: 'College'
    },
    play: {
        zh: '▶ 去玩这一关',
        en: '▶ Play it'
    },
    replay: {
        zh: '↻ 再玩一次，争取 ★★★',
        en: '↻ Play again for ★★★'
    },
    take: {
        zh: '🧭 带我去',
        en: '🧭 Take me there'
    },
    system: {
        zh: '🪜 在体系里看',
        en: '🪜 See it in the system'
    },
    close: {
        zh: '合上',
        en: 'Close'
    },
    stars: {
        zh: '★ 做完 · ★★ 不看提示 · ★★★ 不看提示一次做对',
        en: '★ done · ★★ no hint · ★★★ no hint, first try'
    },
    notYet: {
        zh: '还没收集：玩一次就能收进背包',
        en: 'Not collected yet: play it once to keep it'
    },
    rung: {
        zh: '在体系里',
        en: 'In the system'
    },
    exact: {
        zh: '对应标准',
        en: 'Standard'
    },
    approx: {
        zh: '相近标准',
        en: 'Nearby standard'
    },
    byTopic: {
        zh: '按主题归类',
        en: 'Placed by topic'
    },
    prev: {
        zh: '上一张',
        en: 'Previous'
    },
    next: {
        zh: '下一张',
        en: 'Next'
    }
};
export const bandName = (b, L)=>b === 'college' ? W.college[L] : b ?? '';
export const colorOf = (e)=>e ? DOMAIN_COLOR[e.domain] : '#c9c0b3';
const starText = (n)=>'★'.repeat(n) + '☆'.repeat(Math.max(0, MAX_STARS - n));
export function cardData(skill, school, stars) {
    return {
        skill,
        school,
        entry: frameworkOf(skill.id),
        stars
    };
}
export function miniCard(d, L, onOpen) {
    const c = colorOf(d.entry);
    const art = artElement(d.skill, c, L, 'lc-cd-art');
    const won = d.stars > 0;
    const card = el('button', {
        class: 'lc-cd',
        attrs: {
            type: 'button',
            'data-skill': d.skill.id,
            'data-won': won ? '1' : '0',
            'data-stars': String(d.stars),
            'data-domain': d.entry?.domain ?? '',
            style: `--c:${c};--tint:${lighten(c, 0.75)}`,
            'aria-label': `${tr(d.skill.name, L)} · ${starText(d.stars)}`
        },
        on: {
            click: ()=>onOpen(card)
        }
    }, [
        el('span', {
            class: 'lc-cd-top'
        }, [
            el('span', {
                class: 'lc-cd-band',
                text: bandName(d.entry?.gradeBand, L)
            }),
            el('span', {
                class: 'lc-cd-stars',
                text: starText(d.stars)
            })
        ]),
        art,
        el('span', {
            class: 'lc-cd-name'
        }, [
            el('i', {
                text: d.skill.icon
            }),
            el('b', {
                text: tr(d.skill.name, L)
            })
        ]),
        el('span', {
            class: 'lc-cd-foot',
            text: `${d.school.icon} ${L === 'zh' ? d.school.short : d.school.en}`
        })
    ]);
    const hoverable = typeof matchMedia === 'function' && matchMedia('(hover: hover)').matches;
    if (hoverable) {
        card.addEventListener('pointerenter', ()=>play(art));
        card.addEventListener('pointerleave', ()=>stillAt(art));
    }
    card.addEventListener('focus', ()=>hoverable && play(art));
    card.addEventListener('blur', ()=>stillAt(art));
    return card;
}
export function openBigCard(host, list, at, L, act, from, onClose) {
    const w = (k)=>W[k][L];
    let i = at;
    const stage = el('div', {
        class: 'lc-bc-stage'
    });
    const info = el('div', {
        class: 'lc-bc-info'
    });
    const prev = el('button', {
        class: 'lc-bc-step',
        text: '‹',
        attrs: {
            type: 'button',
            'aria-label': w('prev'),
            'data-bc': 'prev'
        },
        on: {
            click: ()=>go(-1)
        }
    });
    const next = el('button', {
        class: 'lc-bc-step',
        text: '›',
        attrs: {
            type: 'button',
            'aria-label': w('next'),
            'data-bc': 'next'
        },
        on: {
            click: ()=>go(1)
        }
    });
    const x = el('button', {
        class: 'lc-bc-x',
        text: '×',
        attrs: {
            type: 'button',
            'aria-label': w('close'),
            'data-bc': 'close'
        },
        on: {
            click: ()=>close()
        }
    });
    const panel = el('div', {
        class: 'lc-bc',
        attrs: {
            role: 'dialog',
            'aria-modal': 'true',
            'data-ui': 'big-card'
        }
    }, [
        x,
        prev,
        stage,
        info,
        next
    ]);
    const back = el('div', {
        class: 'lc-bc-back'
    }, [
        el('i', {
            class: 'lc-bc-rays'
        }),
        panel
    ]);
    back.addEventListener('pointerdown', (e)=>e.target === back && close());
    const onKey = (e)=>{
        const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        if (e.key !== 'Escape' && !step) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (step) go(step);
        else close();
    };
    window.addEventListener('keydown', onKey, true);
    host.append(back);
    function render(fly) {
        const d = list[i];
        const c = colorOf(d.entry);
        const e = d.entry;
        panel.style.setProperty('--c', c);
        panel.style.setProperty('--tint', lighten(c, 0.75));
        panel.toggleAttribute('data-won', d.stars > 0);
        panel.setAttribute('data-stars', String(d.stars));
        const art = artElement(d.skill, c, L, 'lc-bc-art');
        const card = el('div', {
            class: 'lc-bc-card'
        }, [
            el('div', {
                class: 'lc-bc-top'
            }, [
                el('span', {
                    class: 'lc-cd-band',
                    text: bandName(e?.gradeBand, L)
                }),
                el('span', {
                    class: 'lc-bc-stars'
                }, [
                    ...Array(MAX_STARS).keys()
                ].map((k)=>el('i', {
                        text: '★',
                        attrs: {
                            'data-on': k < d.stars ? '1' : '0',
                            style: `animation-delay:${0.35 + k * 0.14}s`
                        }
                    })))
            ]),
            art,
            el('div', {
                class: 'lc-bc-name'
            }, [
                el('i', {
                    text: d.skill.icon
                }),
                el('b', {
                    text: tr(d.skill.name, L)
                })
            ]),
            el('div', {
                class: 'lc-bc-school',
                text: `${d.school.icon} ${L === 'zh' ? d.school.name : d.school.en}`
            })
        ]);
        stage.replaceChildren(card);
        const nb = neighbours(d.skill.id);
        const std = e?.standard ? `${e.approx ? '≈ ' : ''}${e.standard}` : w('byTopic');
        const chips = e ? [
            el('span', {
                class: 'lc-bc-chip',
                attrs: {
                    'data-k': 'domain'
                },
                text: `${domainInfo(e.domain).icon} ${domainInfo(e.domain)[L]} › ${strandInfo(e.strand)[L]}`
            }),
            el('span', {
                class: 'lc-bc-chip',
                attrs: {
                    'data-k': 'band'
                },
                text: `${w('band')} ${bandName(e.gradeBand, L)}`
            }),
            el('span', {
                class: 'lc-bc-chip',
                attrs: {
                    'data-k': 'std',
                    title: e.standard ? e.approx ? w('approx') : w('exact') : w('byTopic')
                },
                text: `${domainInfo(e.domain).framework} · ${std}`
            }),
            el('span', {
                class: 'lc-bc-chip',
                attrs: {
                    'data-k': 'p21'
                },
                text: `P21 · ${p21Info(e.p21)[L]}`
            }),
            ...nb.of > 0 ? [
                el('span', {
                    class: 'lc-bc-chip',
                    attrs: {
                        'data-k': 'rung'
                    },
                    text: `🪜 ${w('rung')} ${nb.at + 1}/${nb.of}`
                })
            ] : []
        ] : [];
        info.replaceChildren(el('p', {
            class: 'lc-bc-lesson',
            text: tr(d.skill.lesson, L)
        }), el('div', {
            class: 'lc-bc-chips'
        }, chips), el('p', {
            class: 'lc-bc-hint',
            text: d.stars > 0 ? w('stars') : w('notYet')
        }), el('div', {
            class: 'lc-bc-acts'
        }, [
            el('button', {
                class: 'lc-bc-btn lc-bc-main',
                attrs: {
                    type: 'button',
                    'data-bc': 'play'
                },
                text: d.stars > 0 && d.stars < MAX_STARS ? w('replay') : w('play'),
                on: {
                    click: ()=>act.play(d)
                }
            }),
            el('button', {
                class: 'lc-bc-btn',
                attrs: {
                    type: 'button',
                    'data-bc': 'take'
                },
                text: w('take'),
                on: {
                    click: ()=>act.take(d)
                }
            }),
            el('button', {
                class: 'lc-bc-btn',
                attrs: {
                    type: 'button',
                    'data-bc': 'system'
                },
                text: w('system'),
                on: {
                    click: ()=>act.system(d)
                }
            })
        ]));
        prev.toggleAttribute('disabled', i <= 0);
        next.toggleAttribute('disabled', i >= list.length - 1);
        const target = card.getBoundingClientRect();
        if (fly && target.width && card.animate) {
            const dx = fly.left + fly.width / 2 - (target.left + target.width / 2);
            const dy = fly.top + fly.height / 2 - (target.top + target.height / 2);
            const s = fly.width / target.width;
            card.animate([
                {
                    transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(-4deg)`
                },
                {
                    transform: 'translate(0,0) scale(1.06) rotate(1.5deg)',
                    offset: 0.7
                },
                {
                    transform: 'none'
                }
            ], {
                duration: 520,
                easing: 'cubic-bezier(.2,.9,.25,1)'
            });
        } else card.classList.add('lc-bc-in');
        requestAnimationFrame(()=>play(art));
    }
    function go(step) {
        const n = i + step;
        if (n < 0 || n >= list.length) return;
        i = n;
        render(undefined);
    }
    let closed = false;
    function close() {
        if (closed) return;
        closed = true;
        window.removeEventListener('keydown', onKey, true);
        back.classList.add('lc-bc-out');
        setTimeout(()=>back.remove(), 180);
        onClose?.();
    }
    render(from);
    x.focus({
        preventScroll: true
    });
    return {
        el: back,
        close
    };
}
