export const STRANDS_SKILLS = {
    mit: [
        {
            id: 'mit-tangent',
            name: '切线：抛物线上的一点',
            icon: '📐',
            lesson: '函数在一点的导数，就是这一点切线的斜率。y = x² 的导数是 2x，所以在 x = 1 处斜率是 2，切点是 (1, 1)。切线的方程是 y = 2x − 1：它穿过 (0, −1) 和切点 (1, 1)。',
            activity: {
                kind: 'graph-plot',
                mode: 'line',
                range: 5,
                target: {
                    m: 2,
                    b: -1
                },
                start: [
                    [
                        0,
                        0
                    ],
                    [
                        1,
                        0
                    ]
                ],
                caption: '画出 y = x² 在 x = 1 处的切线'
            }
        }
    ],
    stanford: [
        {
            id: 'stanford-vertex',
            name: '导数为零：最低点',
            icon: '⛰',
            lesson: 'y = x² − 4x + 1 的导数是 2x − 4。导数为零的地方，曲线既不升也不降，这里就是最低点：x = 2，y = 2² − 4·2 + 1 = −3。第一个手柄放在顶点 (2, −3)，第二个手柄让曲线张开得和 y = x² 一样宽。',
            activity: {
                kind: 'graph-plot',
                mode: 'parabola',
                range: 5,
                target: {
                    a: 1,
                    h: 2,
                    k: -3
                },
                start: [
                    [
                        0,
                        0
                    ],
                    [
                        1,
                        1
                    ]
                ],
                caption: '画出 y = x² − 4x + 1'
            }
        }
    ],
    caltech: [
        {
            id: 'caltech-derivative',
            name: '求导：x = 2 处的斜率',
            icon: '📉',
            lesson: '幂函数的求导法则：xⁿ 的导数是 n·xⁿ⁻¹。x² 的导数是 2x，在 x = 2 处等于 4；x³ 的导数是 3x²，在 x = 2 处等于 12；3x + 1 是直线，导数处处是 3。',
            activity: {
                kind: 'slider-match',
                shape: 'bars',
                caption: '在 x = 2 处各函数的导数',
                sliders: [
                    {
                        label: 'x² 的导数',
                        min: 0,
                        max: 12,
                        step: 1,
                        start: 1
                    },
                    {
                        label: 'x³ 的导数',
                        min: 0,
                        max: 12,
                        step: 1,
                        start: 1
                    },
                    {
                        label: '3x + 1 的导数',
                        min: 0,
                        max: 12,
                        step: 1,
                        start: 1
                    }
                ],
                target: [
                    4,
                    12,
                    3
                ]
            }
        }
    ],
    princeton: [
        {
            id: 'princeton-integral',
            name: '积分：曲线下的面积',
            icon: '∫',
            lesson: '定积分是曲线下方的面积。y = 2x 从 0 到 3 围成底 3、高 6 的三角形，面积是 ½ × 3 × 6 = 9；y = x 从 0 到 4 的三角形面积是 ½ × 4 × 4 = 8；常数 y = 3 从 0 到 5 是长方形，面积是 3 × 5 = 15。',
            activity: {
                kind: 'slider-match',
                shape: 'bars',
                caption: '各条线下方的面积',
                sliders: [
                    {
                        label: 'y = 2x，x 从 0 到 3',
                        min: 0,
                        max: 16,
                        step: 1,
                        start: 1
                    },
                    {
                        label: 'y = x，x 从 0 到 4',
                        min: 0,
                        max: 16,
                        step: 1,
                        start: 1
                    },
                    {
                        label: 'y = 3，x 从 0 到 5',
                        min: 0,
                        max: 16,
                        step: 1,
                        start: 1
                    }
                ],
                target: [
                    9,
                    8,
                    15
                ]
            }
        }
    ],
    tsinghua: [
        {
            id: 'tsinghua-rate',
            name: '变化率：水箱注水',
            icon: '🚰',
            lesson: '变化率告诉我们一个量变得有多快。水箱里原有 3 升水，每分钟注入 2 升，t 分钟后水量是 V = 2t + 3：斜率 2 是变化率，截距 3 是起点。把线画出来，横轴是 t，纵轴是 V。',
            activity: {
                kind: 'graph-plot',
                mode: 'line',
                range: 5,
                target: {
                    m: 2,
                    b: 3
                },
                start: [
                    [
                        0,
                        0
                    ],
                    [
                        1,
                        0
                    ]
                ],
                caption: '画出 V = 2t + 3'
            }
        }
    ],
    imperial: [
        {
            id: 'imp-best-angle',
            name: '最远的射程在哪个角度',
            icon: '🎯',
            lesson: '不计空气阻力时，射程 = v² · sin2θ ÷ g。射程随角度先升后降，最高点的斜率为零，也就是 sin2θ = 1，θ = 45°。炮弹最大速度 20 米/秒时最远能飞 400 ÷ 9.8 ≈ 40.8 米，所以 40 米外的靶区只能用接近 45° 的角度、几乎满力才打得到。',
            activity: {
                kind: 'launch',
                g: 9.8,
                distance: 40,
                width: 2,
                maxPower: 20,
                place: '地球',
                caption: '把炮弹射进 40 米外的靶区'
            }
        }
    ],
    oxford: [
        {
            id: 'oxf-thesis',
            name: '论点句：表明立场',
            icon: '✍',
            lesson: '论点句要表明一个别人可以反对的立场，而不是人人都同意的事实，后面的文章才有东西可论证。“Schools should start after nine”（学校应该九点以后上课）就是一个论点句。把词拖进横线，拼出这句话。',
            activity: {
                kind: 'sentence-build',
                words: [
                    'Schools',
                    'should',
                    'start',
                    'after',
                    'nine'
                ],
                hint: '学校应该九点以后上课',
                caption: '拼出论点句'
            }
        }
    ],
    harvard: [
        {
            id: 'har-topic',
            name: '主题句：段落的中心',
            icon: '📝',
            lesson: '主题句通常放在段首，说出这一段的中心意思，后面的句子用细节和例子来支持它。“Sleep helps students learn better”（睡眠帮助学生学得更好）就是一个主题句。把词拖进横线，拼出这句话。',
            activity: {
                kind: 'sentence-build',
                words: [
                    'Sleep',
                    'helps',
                    'students',
                    'learn',
                    'better'
                ],
                hint: '睡眠帮助学生学得更好',
                caption: '拼出主题句'
            }
        }
    ],
    yale: [
        {
            id: 'yale-transition',
            name: '过渡词：转向反方',
            icon: '↪',
            lesson: '过渡词把前后的想法连起来。However（然而）表示转折，常用来引出反方的观点；Therefore（因此）表示结果；For example（例如）引出例子。把词拖进横线，拼出引出反方观点的一句话。',
            activity: {
                kind: 'sentence-build',
                words: [
                    'However,',
                    'critics',
                    'fear',
                    'high',
                    'costs'
                ],
                hint: '然而，批评者担心成本太高',
                caption: '拼出带转折词的句子'
            }
        }
    ],
    columbia: [
        {
            id: 'col-claim-evidence',
            name: '论证的三层',
            icon: '🏛',
            lesson: '有力的论证有三层：观点说明你主张什么；证据是可以查证的事实或数据；推理说明证据为什么支持观点，常用 so、because 把两者连起来。把六张卡片放进对应的区域。',
            activity: {
                kind: 'drag-sort',
                mode: 'zones',
                zones: [
                    '观点',
                    '证据',
                    '推理'
                ],
                caption: '把每句话放进它在论证里的位置',
                cards: [
                    {
                        label: 'Cities should plant more trees',
                        zone: 0
                    },
                    {
                        label: 'Students should read every day',
                        zone: 0
                    },
                    {
                        label: 'Trees shade the street in summer',
                        zone: 1
                    },
                    {
                        label: 'Daily readers score higher on tests',
                        zone: 1
                    },
                    {
                        label: 'So shaded streets need less cooling',
                        zone: 2
                    },
                    {
                        label: 'So practice builds reading skill',
                        zone: 2
                    }
                ]
            }
        }
    ],
    chicago: [
        {
            id: 'chi-essay-order',
            name: '论证文的段落顺序',
            icon: '📑',
            lesson: '论证文通常这样排：开头用一个引子引出论点；主体段用证据支持论点；再回应一个反方的看法；最后在结论里重申论点。按这个顺序排好四个部分。',
            activity: {
                kind: 'drag-sort',
                mode: 'order',
                caption: '把四个部分拖成文章的顺序',
                cards: [
                    'Hook and thesis',
                    'Evidence for the claim',
                    'Answer to critics',
                    'Conclusion'
                ],
                start: [
                    2,
                    0,
                    3,
                    1
                ]
            }
        }
    ],
    exeter: [
        {
            id: 'exe-fact-opinion',
            name: '事实还是看法',
            icon: '🔎',
            lesson: '事实可以被查证，看法表达观点和喜好，不能靠测量来判定对错。句子里有 best、better、boring 这类评价词，多半是看法。把六句话放进对应的区域。',
            activity: {
                kind: 'drag-sort',
                mode: 'zones',
                zones: [
                    '事实',
                    '看法'
                ],
                caption: '判断每句话是事实还是看法',
                cards: [
                    {
                        label: 'The Moon orbits Earth',
                        zone: 0
                    },
                    {
                        label: 'Winter is the best season',
                        zone: 1
                    },
                    {
                        label: 'A week has seven days',
                        zone: 0
                    },
                    {
                        label: 'Math is boring',
                        zone: 1
                    },
                    {
                        label: 'Ice floats on water',
                        zone: 0
                    },
                    {
                        label: 'Cats are better than dogs',
                        zone: 1
                    }
                ]
            }
        }
    ]
};
