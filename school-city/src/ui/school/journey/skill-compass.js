import { DOMAINS, GRADE_BANDS, domainInfo, p21Info, strandInfo } from '../../../school/framework.js';
import { tr } from '../../../school/i18n-en.js';
import '../../../school/journey.js';
import { DOMAIN_IDS, MAX_STARS, allTally, domainTally, ladder, nextRung, starsAll, starsOf, strandTally, strandsOf, visited } from '../../../school/skill-system.js';
import { SCHOOLS } from '../../../school/schools.js';
import { el } from '../../dom.js';
export const DOMAIN_COLOR = {
    math: '#6d8ccf',
    ela: '#e56b58',
    science: '#4fae84',
    social: '#e39a45',
    tech: '#8a7fc0',
    arts: '#e87fa8',
    life: '#7fb35a'
};
const W = {
    title: {
        zh: '技能罗盘',
        en: 'Skill compass'
    },
    sub: {
        zh: '转动外环选领域，转动中环选分支；右边是这一支从 K-2 到大学的技能阶梯。',
        en: 'Turn the outer ring for a domain, the middle ring for a strand; the ladder shows that strand from K-2 to college.'
    },
    stars: {
        zh: '星',
        en: 'stars'
    },
    skills: {
        zh: '技能',
        en: 'skills'
    },
    explored: {
        zh: '到访学校',
        en: 'Schools visited'
    },
    next: {
        zh: '推荐下一步',
        en: 'Play next'
    },
    play: {
        zh: '现在玩',
        en: 'Play now'
    },
    goThere: {
        zh: '设为罗盘目标并带我去',
        en: 'Set as the compass target and take me there'
    },
    exact: {
        zh: '对应标准',
        en: 'Standard'
    },
    approx: {
        zh: '相近标准（按主题归类）',
        en: 'Nearby standard (placed by topic)'
    },
    byTopic: {
        zh: '按主题归类',
        en: 'Placed by topic'
    },
    allStars: {
        zh: '这一支全部三星！',
        en: 'Three stars on every rung!'
    },
    starsHow: {
        zh: '★ 做到 · ★★ 不看提示做到 · ★★★ 不看提示一次做对',
        en: '★ done · ★★ without the hint · ★★★ right first time without the hint'
    },
    college: {
        zh: '大学',
        en: 'College'
    },
    framework: {
        zh: '依据',
        en: 'Framework'
    }
};
const SVG = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs)=>{
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs))n.setAttribute(k, String(v));
    return n;
};
const rad = (deg)=>(deg - 90) * Math.PI / 180;
const pt = (r, deg)=>`${(150 + r * Math.cos(rad(deg))).toFixed(2)} ${(150 + r * Math.sin(rad(deg))).toFixed(2)}`;
function arc(r0, r1, a0, a1) {
    const large = a1 - a0 > 180 ? 1 : 0;
    return `M ${pt(r1, a0)} A ${r1} ${r1} 0 ${large} 1 ${pt(r1, a1)} L ${pt(r0, a1)} A ${r0} ${r0} 0 ${large} 0 ${pt(r0, a0)} Z`;
}
export function compassView(deps) {
    const L = deps.lang;
    const w = (k)=>W[k][L];
    const starMap = starsAll(deps.journey);
    const star = (id)=>starsOf(starMap, id, deps.learned(id));
    const seen = visited(deps.journey);
    let domain = 'math';
    let strand = strandsOf('math')[0];
    if (deps.focus) {
        for (const d of DOMAIN_IDS)for (const s of strandsOf(d))if (ladder(s).some((r)=>r.skill.id === deps.focus)) domain = d, strand = s;
    }
    const all = allTally(star);
    const head = el('div', {
        class: 'lc-cp-tally'
    }, [
        el('span', {
            class: 'lc-cp-chip',
            attrs: {
                'data-cp': 'stars'
            }
        }, [
            el('b', {
                text: `★ ${all.stars}`
            }),
            el('small', {
                text: `/ ${all.max} ${w('stars')}`
            })
        ]),
        el('span', {
            class: 'lc-cp-chip'
        }, [
            el('b', {
                text: `${all.done}`
            }),
            el('small', {
                text: `/ ${all.total} ${w('skills')}`
            })
        ]),
        el('span', {
            class: 'lc-cp-chip'
        }, [
            el('b', {
                text: `🏫 ${seen.size}`
            }),
            el('small', {
                text: `/ ${SCHOOLS.length} ${w('explored')}`
            })
        ])
    ]);
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 300 300');
    svg.classList.add('lc-cp-svg');
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', w('title'));
    const outer = svgEl('g', {
        class: 'lc-cp-ring',
        'data-ring': 'domain'
    });
    const middle = svgEl('g', {
        class: 'lc-cp-ring',
        'data-ring': 'strand'
    });
    const hub = svgEl('g', {
        class: 'lc-cp-hub'
    });
    svg.append(svgEl('circle', {
        cx: 150,
        cy: 150,
        r: 146,
        class: 'lc-cp-rim'
    }), ...[
        ...Array(36).keys()
    ].map((i)=>svgEl('line', {
            x1: 150,
            y1: 6,
            x2: 150,
            y2: i % 9 === 0 ? 16 : 11,
            class: 'lc-cp-tick',
            transform: `rotate(${i * 10} 150 150)`
        })), outer, middle, hub, svgEl('path', {
        d: 'M150 2 L141 -12 L159 -12 Z',
        class: 'lc-cp-needle',
        transform: 'translate(0 16)'
    }));
    let outerRot = 0, middleRot = 0;
    const setRot = (g, deg, animate)=>{
        g.style.transition = animate ? 'transform 0.45s cubic-bezier(.2,1.3,.4,1)' : 'none';
        g.style.transform = `rotate(${deg}deg)`;
    };
    function drawOuter() {
        outer.replaceChildren();
        const n = DOMAIN_IDS.length, step = 360 / n;
        DOMAIN_IDS.forEach((d, i)=>{
            const t = domainTally(d, star);
            const a0 = i * step - step / 2 + 1, a1 = (i + 1) * step - step / 2 - 1;
            const g = svgEl('g', {
                class: 'lc-cp-seg',
                'data-domain': d,
                'data-on': d === domain ? '1' : '0',
                tabindex: 0,
                role: 'button',
                'aria-label': `${domainInfo(d)[L]} ★${t.stars}/${t.max}`
            });
            g.append(svgEl('path', {
                d: arc(104, 140, a0, a1),
                fill: DOMAIN_COLOR[d],
                class: 'lc-cp-fill'
            }), svgEl('path', {
                d: arc(136, 140, a0, a0 + (a1 - a0) * (t.stars / Math.max(1, t.max))),
                class: 'lc-cp-prog'
            }));
            const icon = svgEl('text', {
                x: pt(122, i * step).split(' ')[0],
                y: Number(pt(122, i * step).split(' ')[1]) + 7,
                'text-anchor': 'middle',
                'font-size': 20,
                class: 'lc-cp-icon'
            });
            icon.textContent = domainInfo(d).icon;
            icon.setAttribute('data-at', String(i * step));
            g.append(icon);
            g.addEventListener('click', ()=>pickDomain(d, true));
            g.addEventListener('keydown', (e)=>{
                if (e.key === 'Enter' || e.key === ' ') e.preventDefault(), pickDomain(d, true);
            });
            outer.append(g);
        });
        uprightIcons(outer, outerRot);
    }
    function drawMiddle() {
        middle.replaceChildren();
        const list = strandsOf(domain), n = list.length, step = 360 / n;
        list.forEach((s, i)=>{
            const t = strandTally(s, star);
            const a0 = i * step - step / 2 + 1.5, a1 = (i + 1) * step - step / 2 - 1.5;
            const g = svgEl('g', {
                class: 'lc-cp-seg',
                'data-strand': s,
                'data-on': s === strand ? '1' : '0',
                tabindex: 0,
                role: 'button',
                'aria-label': `${strandInfo(s)[L]} ★${t.stars}/${t.max}`
            });
            g.append(svgEl('path', {
                d: arc(62, 100, a0, a1),
                fill: DOMAIN_COLOR[domain],
                class: 'lc-cp-fill lc-cp-fill-soft'
            }), svgEl('path', {
                d: arc(62, 66, a0, a0 + (a1 - a0) * (t.stars / Math.max(1, t.max))),
                class: 'lc-cp-prog'
            }));
            const [x, y] = pt(82, i * step).split(' ').map(Number);
            const label = svgEl('text', {
                x,
                y: y + 4,
                'text-anchor': 'middle',
                'font-size': n > 4 ? 10 : 11.5,
                class: 'lc-cp-label',
                'data-at': i * step
            });
            label.textContent = strandInfo(s)[L].replace(/与.*$/, '').slice(0, L === 'zh' ? 4 : 11);
            g.append(label);
            g.addEventListener('click', ()=>pickStrand(s, true));
            g.addEventListener('keydown', (e)=>{
                if (e.key === 'Enter' || e.key === ' ') e.preventDefault(), pickStrand(s, true);
            });
            middle.append(g);
        });
        uprightIcons(middle, middleRot);
    }
    function uprightIcons(g, rot) {
        for (const t of g.querySelectorAll('text')){
            const x = t.getAttribute('x'), y = Number(t.getAttribute('y')) - 5;
            t.setAttribute('transform', `rotate(${-rot} ${x} ${y})`);
        }
    }
    function drawHub() {
        hub.replaceChildren();
        const t = strandTally(strand, star);
        GRADE_BANDS.forEach((b, i)=>{
            const rungs = ladder(strand).filter((r)=>r.entry.gradeBand === b);
            const on = rungs.length ? rungs.reduce((n, r)=>n + star(r.skill.id), 0) / (rungs.length * MAX_STARS) : 0;
            const a0 = i * 72 + 4, a1 = (i + 1) * 72 - 4;
            hub.append(svgEl('path', {
                d: arc(48, 56, a0, a1),
                class: rungs.length ? 'lc-cp-band' : 'lc-cp-band lc-cp-band-none'
            }));
            if (on > 0) hub.append(svgEl('path', {
                d: arc(48, 56, a0, a0 + (a1 - a0) * on),
                fill: DOMAIN_COLOR[domain],
                class: 'lc-cp-bandfill'
            }));
        });
        hub.append(svgEl('circle', {
            cx: 150,
            cy: 150,
            r: 44,
            class: 'lc-cp-core'
        }));
        const big = svgEl('text', {
            x: 150,
            y: 146,
            'text-anchor': 'middle',
            'font-size': 24
        });
        big.textContent = domainInfo(domain).icon;
        const small = svgEl('text', {
            x: 150,
            y: 168,
            'text-anchor': 'middle',
            'font-size': 11,
            class: 'lc-cp-label'
        });
        small.textContent = `★ ${t.stars}/${t.max}`;
        hub.append(big, small);
    }
    const ladderEl = el('div', {
        class: 'lc-cp-ladder',
        attrs: {
            'aria-live': 'polite',
            'data-cp': 'ladder'
        }
    });
    const starsText = (n)=>'★'.repeat(n) + '☆'.repeat(MAX_STARS - n);
    function rungRow(r, next) {
        const s = star(r.skill.id);
        const code = r.entry.standard;
        const std = code ? el('span', {
            class: 'lc-cp-std',
            attrs: {
                'data-approx': r.entry.approx ? '1' : '0',
                title: r.entry.approx ? w('approx') : w('exact')
            },
            text: `${r.entry.approx ? '≈ ' : ''}${code}`
        }) : el('span', {
            class: 'lc-cp-std',
            attrs: {
                'data-approx': '1',
                title: w('byTopic')
            },
            text: w('byTopic')
        });
        return el('li', {
            class: 'lc-cp-rung',
            attrs: {
                'data-skill': r.skill.id,
                'data-next': next ? '1' : '0',
                'data-stars': String(s),
                style: `--dc:${DOMAIN_COLOR[r.entry.domain]}`
            }
        }, [
            el('button', {
                class: 'lc-cp-play',
                attrs: {
                    type: 'button',
                    'data-cp': 'play',
                    title: w('play'),
                    'aria-label': `${w('play')}: ${tr(r.skill.name, L)}`
                },
                on: {
                    click: ()=>deps.play(r.school, r.skill)
                }
            }, [
                el('span', {
                    class: 'lc-cp-ricon',
                    text: r.skill.icon
                })
            ]),
            el('div', {
                class: 'lc-cp-rtext'
            }, [
                el('b', {
                    text: tr(r.skill.name, L)
                }),
                el('small', {}, [
                    `${r.school.icon} ${L === 'zh' ? r.school.name : r.school.en} · `,
                    std,
                    ` · ${p21Info(r.entry.p21)[L]}`
                ])
            ]),
            el('span', {
                class: 'lc-cp-stars',
                attrs: {
                    'aria-label': `${s}/${MAX_STARS} ★`
                },
                text: starsText(s)
            }),
            el('button', {
                class: 'lc-btn lc-cp-go',
                text: '🧭',
                attrs: {
                    type: 'button',
                    'data-cp': 'navigate',
                    title: w('goThere'),
                    'aria-label': w('goThere')
                },
                on: {
                    click: ()=>deps.navigate(r.school, r.skill)
                }
            }),
            ...next ? [
                el('span', {
                    class: 'lc-cp-nexttag',
                    text: w('next')
                })
            ] : []
        ]);
    }
    function drawLadder() {
        const l = ladder(strand);
        const nx = nextRung(l, star);
        const info = domainInfo(domain);
        const groups = [
            ...GRADE_BANDS
        ].map((b)=>({
                b,
                rungs: l.filter((r)=>r.entry.gradeBand === b)
            })).filter((g)=>g.rungs.length);
        ladderEl.replaceChildren(el('div', {
            class: 'lc-cp-lhead',
            attrs: {
                style: `--dc:${DOMAIN_COLOR[domain]}`
            }
        }, [
            el('b', {
                text: `${info.icon} ${info[L]} › ${strandInfo(strand)[L]}`
            }),
            el('small', {
                text: `${w('framework')}: ${info.framework} · ${w('starsHow')}`
            })
        ]), ...nx ? [] : [
            el('p', {
                class: 'lc-cp-all',
                text: `🏆 ${w('allStars')}`
            })
        ], ...groups.flatMap((g)=>[
                el('div', {
                    class: 'lc-cp-band-h',
                    text: g.b === 'college' ? w('college') : g.b
                }),
                el('ol', {
                    class: 'lc-cp-rungs'
                }, g.rungs.map((r)=>rungRow(r, r === nx)))
            ]));
    }
    function pickDomain(d, animate) {
        domain = d;
        const i = DOMAIN_IDS.indexOf(d);
        outerRot = -i * (360 / DOMAIN_IDS.length);
        setRot(outer, outerRot, animate);
        strand = strandsOf(d).includes(strand) ? strand : strandsOf(d)[0];
        middleRot = -strandsOf(d).indexOf(strand) * (360 / strandsOf(d).length);
        drawOuter();
        drawMiddle();
        setRot(middle, middleRot, false);
        drawHub();
        drawLadder();
    }
    function pickStrand(s, animate) {
        strand = s;
        middleRot = -strandsOf(domain).indexOf(s) * (360 / strandsOf(domain).length);
        setRot(middle, middleRot, animate);
        for (const g of middle.querySelectorAll('[data-strand]'))g.setAttribute('data-on', g.getAttribute('data-strand') === s ? '1' : '0');
        uprightIcons(middle, middleRot);
        drawHub();
        drawLadder();
    }
    function dragRing(g, which) {
        let start = null;
        let moved = false;
        const angleAt = (e)=>{
            const r = svg.getBoundingClientRect();
            return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
        };
        g.addEventListener('pointerdown', (e)=>{
            start = {
                a: angleAt(e),
                rot: which === 'domain' ? outerRot : middleRot,
                id: e.pointerId
            };
            moved = false;
        });
        svg.addEventListener('pointermove', (e)=>{
            if (!start || e.pointerId !== start.id) return;
            let d = angleAt(e) - start.a;
            if (d > 180) d -= 360;
            if (d < -180) d += 360;
            if (!moved && Math.abs(d) < 4) return;
            if (!moved) svg.setPointerCapture(e.pointerId);
            moved = true;
            const rot = start.rot + d;
            if (which === 'domain') outerRot = rot, setRot(outer, rot, false), uprightIcons(outer, rot);
            else middleRot = rot, setRot(middle, rot, false), uprightIcons(middle, rot);
        });
        const end = (e)=>{
            if (!start || e.pointerId !== start.id) return;
            start = null;
            if (!moved) return;
            const stop = (ev)=>(ev.stopPropagation(), undefined);
            g.addEventListener('click', stop, {
                capture: true,
                once: true
            });
            setTimeout(()=>g.removeEventListener('click', stop, {
                    capture: true
                }), 50);
            if (which === 'domain') {
                const n = DOMAIN_IDS.length, i = (Math.round(-outerRot / (360 / n)) % n + n) % n;
                pickDomain(DOMAIN_IDS[i], true);
            } else {
                const list = strandsOf(domain), n = list.length, i = (Math.round(-middleRot / (360 / n)) % n + n) % n;
                pickStrand(list[i], true);
            }
        };
        svg.addEventListener('pointerup', end);
        svg.addEventListener('pointercancel', end);
    }
    dragRing(outer, 'domain');
    dragRing(middle, 'strand');
    pickDomain(domain, false);
    pickStrand(strand, false);
    const legend = el('div', {
        class: 'lc-cp-legend'
    }, DOMAINS.map((d)=>el('button', {
            class: 'lc-cp-dbtn',
            attrs: {
                type: 'button',
                style: `--dc:${DOMAIN_COLOR[d.id]}`,
                'data-domain-btn': d.id
            },
            on: {
                click: ()=>pickDomain(d.id, true)
            }
        }, [
            el('span', {
                text: d.icon
            }),
            el('span', {
                text: d[L]
            })
        ])));
    const wrap = el('div', {
        class: 'lc-cp'
    }, [
        el('div', {
            class: 'lc-cp-dial'
        }, [
            svg,
            legend
        ]),
        ladderEl
    ]);
    return {
        nodes: [
            head,
            wrap
        ],
        title: `🧭 ${w('title')}`,
        sub: w('sub'),
        stop: ()=>{}
    };
}
