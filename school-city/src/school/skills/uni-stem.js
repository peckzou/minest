export const UNI_STEM_SKILLS = {
    mit: [
        {
            id: 'mit-series',
            name: '电路：串联与电流',
            icon: '🔋',
            lesson: '串联电路里电压相加、电阻也相加，电流 I = U ÷ R。把电池、灯泡和电阻拖进插槽，让电流恰好是 1 安。',
            activity: {
                kind: 'circuit',
                slots: 4,
                goal: 1,
                caption: '搭一个 1 安的串联电路',
                parts: [
                    {
                        t: 'battery',
                        v: 6
                    },
                    {
                        t: 'battery',
                        v: 3
                    },
                    {
                        t: 'bulb',
                        r: 3
                    },
                    {
                        t: 'resistor',
                        r: 3
                    },
                    {
                        t: 'switch'
                    },
                    {
                        t: 'resistor',
                        r: 6
                    }
                ]
            }
        },
        {
            id: 'mit-binary',
            name: '二进制：数到 37',
            icon: '💡',
            lesson: '二进制每一位的权重是 32、16、8、4、2、1，亮着的灯把权重加起来就是十进制数。点开关，拼出 37。',
            activity: {
                kind: 'bits',
                bits: 6,
                target: 37,
                rule: 'value',
                caption: '用 6 盏灯拼出 37'
            }
        },
        {
            id: 'mit-line',
            name: '一次函数：斜率与截距',
            icon: '📈',
            lesson: 'y = mx + b 的图像是直线：m 是斜率（每右移 1 格上升多少），b 是和 y 轴相交的高度。拖动两个点，让直线变成 y = 2x + 1。',
            activity: {
                kind: 'graph-plot',
                mode: 'line',
                range: 5,
                target: {
                    m: 2,
                    b: 1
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
                caption: '把直线拖成 y = 2x + 1'
            }
        },
        {
            id: 'mit-robot',
            name: '编程：循环让路更短',
            icon: '🤖',
            lesson: '重复做同样的事就用循环：“重复 3 次 向前走” 比写三遍更短。积木最多 8 个，拼出程序让机器人一路捡星星走到旗子。',
            activity: {
                kind: 'block-code',
                dir: 1,
                blocks: [
                    'F',
                    'R',
                    'LOOP'
                ],
                loopN: 3,
                max: 8,
                caption: '让机器人收齐星星走到旗子',
                grid: [
                    'S...#',
                    '###.#',
                    'G*..#'
                ]
            }
        }
    ],
    harvard: [
        {
            id: 'har-unknown',
            name: '代数：天平解方程',
            icon: '⚖️',
            lesson: '方程像天平：两边同时加上或拿走同样的重量，天平仍然平衡。左盘有个藏起来的 x，往盘里加砝码，直到天平恰好平衡，就能算出 x。',
            activity: {
                kind: 'balance-scale',
                left: [
                    3
                ],
                right: [],
                hidden: 5,
                weights: [
                    2,
                    3,
                    4,
                    5,
                    6
                ],
                caption: '3 + x = ?，让天平平衡'
            }
        },
        {
            id: 'har-points',
            name: '直线：三点共线',
            icon: '⭐',
            lesson: '共线的点在同一条直线上。移动两个手柄，让直线穿过三颗星星。',
            activity: {
                kind: 'graph-plot',
                mode: 'points',
                range: 5,
                points: [
                    [
                        -2,
                        -3
                    ],
                    [
                        0,
                        -1
                    ],
                    [
                        3,
                        2
                    ]
                ],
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
                caption: '让直线穿过三颗星'
            }
        },
        {
            id: 'har-fraction',
            name: '分数：披萨分八份',
            icon: '🍕',
            lesson: '分数 3/8 表示把整体平均分成 8 份，取其中 3 份。先切成 8 块一样大的披萨，再涂出 3 块。',
            activity: {
                kind: 'fraction-cut',
                shape: 'pizza',
                parts: 8,
                grid: 24,
                shade: 3,
                caption: '平均切 8 块，涂 3 块'
            }
        }
    ],
    oxford: [
        {
            id: 'oxf-balance',
            name: '等式的性质',
            icon: '🏛',
            lesson: '等式两边加减同一个数，仍然相等。左盘 12 千克，右盘 5 千克，用砝码补到一样重。',
            activity: {
                kind: 'balance-scale',
                left: [
                    12
                ],
                right: [
                    5
                ],
                weights: [
                    2,
                    3,
                    4,
                    6
                ],
                caption: '让两边一样重'
            }
        },
        {
            id: 'oxf-lever',
            name: '杠杆：阿基米德的支点',
            icon: '🪨',
            lesson: '杠杆平衡：动力 × 动力臂 = 阻力 × 阻力臂。支点离重物越近越省力，但推的距离越长。移动支点，让 15 千克的力抬起 60 千克的重物。',
            activity: {
                kind: 'lever-pulley',
                mode: 'lever',
                load: 60,
                effort: 15,
                len: 10,
                rise: 6,
                travel: 30,
                start: 6,
                caption: '移动支点，再用力推'
            }
        },
        {
            id: 'oxf-triangle',
            name: '勾股数：3、4、5',
            icon: '📐',
            lesson: '直角三角形的两条直角边的平方和等于斜边的平方：3² + 4² = 5²。拖动顶点，做出边长是 3、4、5 的三角形。',
            activity: {
                kind: 'geometry-drag',
                cols: 10,
                rows: 7,
                start: [
                    [
                        1,
                        1
                    ],
                    [
                        2,
                        5
                    ],
                    [
                        8,
                        3
                    ]
                ],
                goals: [
                    {
                        type: 'sides',
                        sq: [
                            9,
                            16,
                            25
                        ]
                    }
                ],
                caption: '做一个三边为 3、4、5 的三角形'
            }
        }
    ],
    cambridge: [
        {
            id: 'cam-parabola',
            name: '二次函数：顶点与开口',
            icon: '🌙',
            lesson: 'y = a(x - h)² + k 的图像是抛物线，顶点在 (h, k)，a 决定开口大小和方向。先把顶点拖到 (2, -3)，再拖第二个点，让开口 a = 1。',
            activity: {
                kind: 'graph-plot',
                mode: 'parabola',
                range: 6,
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
                        0
                    ]
                ],
                caption: '拖成 y = (x - 2)² - 3'
            }
        },
        {
            id: 'cam-bubble',
            name: '算法：冒泡排序',
            icon: '🫧',
            lesson: '冒泡排序每次只交换相邻的两个数，把大的往后“冒”。总交换次数等于逆序对的个数。用不超过 4 次相邻交换排好。',
            activity: {
                kind: 'sort-algo',
                values: [
                    3,
                    1,
                    4,
                    2,
                    5
                ],
                rule: 'adjacent',
                order: 'asc',
                limit: 4,
                caption: '只能换相邻的两根'
            }
        }
    ],
    stanford: [
        {
            id: 'sta-loop',
            name: '编程：一行循环',
            icon: '🔁',
            lesson: '“重复 4 次 向前走” 只要两个积木。只能用 2 个积木，让机器人走过一排星星到旗子。',
            activity: {
                kind: 'block-code',
                dir: 1,
                blocks: [
                    'F',
                    'L',
                    'R',
                    'LOOP'
                ],
                loopN: 4,
                max: 2,
                caption: '用 2 个积木走到旗子',
                grid: [
                    '#####',
                    'S..*G',
                    '#####'
                ]
            }
        },
        {
            id: 'sta-line',
            name: '函数：负斜率',
            icon: '📉',
            lesson: '斜率是负数时，直线从左到右下降。拖动两点，画出 y = -x + 3。',
            activity: {
                kind: 'graph-plot',
                mode: 'line',
                range: 5,
                target: {
                    m: -1,
                    b: 3
                },
                start: [
                    [
                        -2,
                        -2
                    ],
                    [
                        2,
                        -2
                    ]
                ],
                caption: '把直线拖成 y = -x + 3'
            }
        },
        {
            id: 'sta-clock',
            name: '时间：钟表与分钟',
            icon: '⏰',
            lesson: '分针转一圈是 60 分钟，同时时针走一格。从 2:10 过 2 小时 27 分钟，转动分针到那一刻。',
            activity: {
                kind: 'clock-set',
                start: [
                    2,
                    10
                ],
                target: [
                    4,
                    37
                ],
                step: 1,
                prompt: '从 2:10 起过 2 小时 27 分，是几点几分？'
            }
        }
    ],
    tsinghua: [
        {
            id: 'thu-points',
            name: '一次函数：过三点',
            icon: '✨',
            lesson: '两点确定一条直线，第三点在这条线上才算共线。拖动两个手柄，穿过三颗星星（斜率是 -1.5）。',
            activity: {
                kind: 'graph-plot',
                mode: 'points',
                range: 5,
                points: [
                    [
                        -3,
                        4
                    ],
                    [
                        -1,
                        1
                    ],
                    [
                        1,
                        -2
                    ]
                ],
                start: [
                    [
                        0,
                        0
                    ],
                    [
                        2,
                        2
                    ]
                ],
                caption: '穿过三颗星'
            }
        },
        {
            id: 'thu-robot',
            name: '编程：转弯与星星',
            icon: '🧭',
            lesson: '机器人遇到拐角要左转或右转。重复积木可以少写几步。用不超过 7 个积木收齐星星，到达旗子。',
            activity: {
                kind: 'block-code',
                dir: 1,
                blocks: [
                    'F',
                    'R',
                    'LOOP'
                ],
                loopN: 2,
                max: 7,
                caption: '收集 2 颗星，走到旗子',
                grid: [
                    'S*.#',
                    '##*#',
                    '#G.#'
                ]
            }
        }
    ],
    pku: [
        {
            id: 'pku-sort',
            name: '算法：选择排序',
            icon: '🔢',
            lesson: '选择排序每次把最小的数换到最前面，任意两个数都可以交换，需要的交换比冒泡少。只用 3 次交换排好。',
            activity: {
                kind: 'sort-algo',
                values: [
                    5,
                    2,
                    8,
                    1,
                    9
                ],
                rule: 'any',
                order: 'asc',
                limit: 3,
                caption: '最多换 3 次'
            }
        },
        {
            id: 'pku-wave',
            name: '声波叠加',
            icon: '🌊',
            lesson: '两列波相遇会叠加：同一位置的高度相加。拖动黄色的波 B 的高度和疏密，让合成波贴住红色虚线。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'wave-tune',
                        a: {
                            amp: 1,
                            freq: 2
                        },
                        target: {
                            amp: 2,
                            freq: 3
                        },
                        start: {
                            amp: 1,
                            freq: 1
                        },
                        ampMax: 3,
                        freqMax: 5,
                        caption: '调出波 B，使合成波与目标重合'
                    },
                    {
                        kind: 'wave-tune',
                        a: {
                            amp: 3,
                            freq: 3
                        },
                        target: {
                            amp: 1,
                            freq: 5
                        },
                        start: {
                            amp: 2,
                            freq: 2
                        },
                        ampMax: 3,
                        freqMax: 5,
                        caption: '波 A 换了，再调出波 B'
                    }
                ]
            }
        }
    ],
    imperial: [
        {
            id: 'imp-bulb',
            name: '电路：电流 2 安',
            icon: '💡',
            lesson: '同样的灯泡，电压越高电流越大：I = U ÷ R。电流太大灯泡会烧坏。用 3 个插槽搭出恰好 2 安的电路，注意开关要合上。',
            activity: {
                kind: 'circuit',
                slots: 3,
                goal: 2,
                caption: '搭一个 2 安的电路',
                parts: [
                    {
                        t: 'battery',
                        v: 12
                    },
                    {
                        t: 'battery',
                        v: 6
                    },
                    {
                        t: 'bulb',
                        r: 3
                    },
                    {
                        t: 'bulb',
                        r: 6
                    },
                    {
                        t: 'resistor',
                        r: 3
                    },
                    {
                        t: 'switch'
                    }
                ]
            }
        },
        {
            id: 'imp-geo',
            name: '直角三角形与面积',
            icon: '📏',
            lesson: '三角形面积 = 底 × 高 ÷ 2。A、B 两点固定，把 C 拖到合适的位置，做一个直角，面积是 6。',
            activity: {
                kind: 'geometry-drag',
                cols: 10,
                rows: 7,
                start: [
                    [
                        1,
                        1
                    ],
                    [
                        4,
                        1
                    ],
                    [
                        7,
                        6
                    ]
                ],
                fixed: [
                    0,
                    1
                ],
                goals: [
                    {
                        type: 'right'
                    },
                    {
                        type: 'area',
                        n: 6
                    }
                ],
                caption: '直角三角形，面积 6'
            }
        }
    ],
    eth: [
        {
            id: 'eth-bits',
            name: '字节：一个字节 200',
            icon: '🧮',
            lesson: '一个字节有 8 位，最大 255。128 + 64 + 8 = 200。拼出 200，开头已经亮着右边四盏灯。',
            activity: {
                kind: 'bits',
                bits: 8,
                target: 200,
                start: 15,
                rule: 'value',
                caption: '8 位拼出 200'
            }
        },
        {
            id: 'eth-parabola',
            name: '二次函数：向下开口',
            icon: '🏔',
            lesson: 'a 是负数时抛物线向下开口，顶点是最高点。拖动两个点，画出顶点 (-1, 4)、a = -1 的抛物线。',
            activity: {
                kind: 'graph-plot',
                mode: 'parabola',
                range: 6,
                target: {
                    a: -1,
                    h: -1,
                    k: 4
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
                caption: '拖成 y = -(x + 1)² + 4'
            }
        },
        {
            id: 'eth-wave',
            name: '波：振幅与频率',
            icon: '〰',
            lesson: '振幅是波峰的高度，频率是单位长度里的波数。波 A 已固定，调波 B，让合成波对准目标。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'wave-tune',
                        a: {
                            amp: 2,
                            freq: 1
                        },
                        target: {
                            amp: 1,
                            freq: 4
                        },
                        start: {
                            amp: 3,
                            freq: 2
                        },
                        ampMax: 3,
                        freqMax: 5,
                        caption: '调波 B 对准目标'
                    },
                    {
                        kind: 'wave-tune',
                        a: {
                            amp: 1,
                            freq: 5
                        },
                        target: {
                            amp: 3,
                            freq: 2
                        },
                        start: {
                            amp: 1,
                            freq: 1
                        },
                        ampMax: 3,
                        freqMax: 5,
                        caption: '波 A 换了，再调波 B 对准目标'
                    }
                ]
            }
        }
    ],
    caltech: [
        {
            id: 'cal-circuit',
            name: '电路：电阻限流',
            icon: '🔆',
            lesson: '串上电阻会让电流变小：I = U ÷ (R灯 + R电阻)。3 伏的电池，用灯泡和电阻凑出 0.5 安。',
            activity: {
                kind: 'circuit',
                slots: 4,
                goal: 0.5,
                caption: '搭一个 0.5 安的电路',
                parts: [
                    {
                        t: 'battery',
                        v: 3
                    },
                    {
                        t: 'battery',
                        v: 1.5
                    },
                    {
                        t: 'bulb',
                        r: 3
                    },
                    {
                        t: 'resistor',
                        r: 3
                    },
                    {
                        t: 'resistor',
                        r: 1.5
                    },
                    {
                        t: 'switch'
                    }
                ]
            }
        },
        {
            id: 'cal-galton',
            name: '概率：高尔顿板',
            icon: '🎲',
            lesson: '每颗钉子上小球向左或向右的机会相同时，落在中间的格子最多，分布像一座钟。倾斜后会偏向一侧。把中间的格子调到至少 30% 的机会。',
            activity: {
                kind: 'probability',
                rows: 6,
                target: 3,
                min: 0.3,
                start: 8,
                balls: 30,
                seed: 11,
                caption: '让小球多落进中间格'
            }
        }
    ],
    princeton: [
        {
            id: 'pri-balance',
            name: '方程：找出隐藏的重量',
            icon: '🐅',
            lesson: '隐藏的袋子重 x，右盘有 4 千克。往两边放砝码，找到平衡。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'balance-scale',
                        left: [],
                        right: [
                            4
                        ],
                        hidden: 9,
                        weights: [
                            1,
                            3,
                            5,
                            7
                        ],
                        caption: '9 + ? 和 4 + ? 平衡'
                    },
                    {
                        kind: 'balance-scale',
                        left: [],
                        right: [
                            1
                        ],
                        hidden: 8,
                        weights: [
                            2,
                            3,
                            4,
                            6
                        ],
                        caption: '再换一袋：8 + ? 和 1 + ? 平衡'
                    }
                ]
            }
        },
        {
            id: 'pri-geo',
            name: '等腰三角形与 45°',
            icon: '🔺',
            lesson: '等腰直角三角形的两个锐角都是 45°。A 点固定，把 B、C 拖好，让 A 处是 45°，并且是等腰三角形。',
            activity: {
                kind: 'geometry-drag',
                cols: 10,
                rows: 7,
                start: [
                    [
                        2,
                        2
                    ],
                    [
                        6,
                        2
                    ],
                    [
                        7,
                        5
                    ]
                ],
                fixed: [
                    0
                ],
                goals: [
                    {
                        type: 'angle',
                        vertex: 0,
                        deg: 45
                    },
                    {
                        type: 'isosceles'
                    }
                ],
                caption: 'A 处 45° 的等腰三角形'
            }
        }
    ],
    berkeley: [
        {
            id: 'ber-ascii',
            name: '字符：A 的二进制',
            icon: '🔤',
            lesson: '计算机用数字存字母：A 是 65，B 是 66，a 是 97。拼出字母 A 的编码 65。',
            activity: {
                kind: 'bits',
                bits: 7,
                target: 65,
                rule: 'ascii',
                caption: '用 7 位拼出字母 A'
            }
        },
        {
            id: 'ber-pulley',
            name: '滑轮组：省力',
            icon: '🏗',
            lesson: '动滑轮越多，承重的绳子越多，拉力 = 重物 ÷ 绳子股数，但绳子要拉得更长。把 120 千克的重物拉高 3 米，拉力只有 35 千克，绳子最多拉 14 米。',
            activity: {
                kind: 'lever-pulley',
                mode: 'pulley',
                load: 120,
                effort: 35,
                wheels: 3,
                reach: 14,
                rise: 3,
                start: 0,
                caption: '拖动滑轮挂上重物'
            }
        },
        {
            id: 'ber-isosceles',
            name: '等腰三角形的面积',
            icon: '🔻',
            lesson: '等腰三角形的顶点在底边的垂直平分线上。A、B 固定，把 C 拖到合适的位置，做成等腰三角形，面积是 8。',
            activity: {
                kind: 'geometry-drag',
                cols: 10,
                rows: 7,
                start: [
                    [
                        2,
                        5
                    ],
                    [
                        6,
                        5
                    ],
                    [
                        8,
                        2
                    ]
                ],
                fixed: [
                    0,
                    1
                ],
                goals: [
                    {
                        type: 'isosceles'
                    },
                    {
                        type: 'area',
                        n: 8
                    }
                ],
                caption: '等腰三角形，面积 8'
            }
        }
    ],
    ustc: [
        {
            id: 'ustc-circuit',
            name: '电路：电流 1.5 安',
            icon: '⚡',
            lesson: '9 伏的电池接 6 欧的灯泡，电流是 9 ÷ 6 = 1.5 安。搭出 1.5 安的电路。',
            activity: {
                kind: 'circuit',
                slots: 3,
                goal: 1.5,
                caption: '搭一个 1.5 安的电路',
                parts: [
                    {
                        t: 'battery',
                        v: 9
                    },
                    {
                        t: 'battery',
                        v: 3
                    },
                    {
                        t: 'bulb',
                        r: 6
                    },
                    {
                        t: 'resistor',
                        r: 2
                    },
                    {
                        t: 'switch'
                    }
                ]
            }
        },
        {
            id: 'ustc-wave',
            name: '波：振幅变大',
            icon: '🔊',
            lesson: '声音的振幅越大越响，频率越高音调越高。让合成波对准目标。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'wave-tune',
                        a: {
                            amp: 1,
                            freq: 3
                        },
                        target: {
                            amp: 3,
                            freq: 5
                        },
                        start: {
                            amp: 2,
                            freq: 2
                        },
                        ampMax: 4,
                        freqMax: 6,
                        caption: '调波 B 对准目标'
                    },
                    {
                        kind: 'wave-tune',
                        a: {
                            amp: 4,
                            freq: 2
                        },
                        target: {
                            amp: 2,
                            freq: 6
                        },
                        start: {
                            amp: 1,
                            freq: 1
                        },
                        ampMax: 4,
                        freqMax: 6,
                        caption: '波 A 换了，再调波 B 对准目标'
                    }
                ]
            }
        }
    ],
    zju: [
        {
            id: 'zju-bubble',
            name: '算法：冒泡到底',
            icon: '🫧',
            lesson: '冒泡排序要换的次数等于逆序对的个数。数一数逆序对，用 5 次相邻交换排好。',
            activity: {
                kind: 'sort-algo',
                values: [
                    2,
                    5,
                    1,
                    4,
                    3
                ],
                rule: 'adjacent',
                order: 'asc',
                limit: 5,
                caption: '相邻交换，最多 5 次'
            }
        },
        {
            id: 'zju-lever',
            name: '杠杆：省力与行程',
            icon: '⚖',
            lesson: '省力的杠杆要推更远的距离。支点太靠近重物，推不动；太远，重物升不够高。找到合适的位置，让 20 千克的力抬 40 千克。',
            activity: {
                kind: 'lever-pulley',
                mode: 'lever',
                load: 40,
                effort: 20,
                len: 9,
                rise: 8,
                travel: 24,
                start: 6,
                caption: '调整支点位置，再推'
            }
        }
    ],
    nus: [
        {
            id: 'nus-sort',
            name: '算法：最少交换',
            icon: '🦁',
            lesson: '选择排序最少需要 n 减去环的个数次交换。用 3 次，把柱子从高到矮排好。',
            activity: {
                kind: 'sort-algo',
                values: [
                    9,
                    4,
                    7,
                    2,
                    6,
                    1
                ],
                rule: 'any',
                order: 'desc',
                limit: 3,
                caption: '从高到矮，只能换 3 次'
            }
        },
        {
            id: 'nus-clock',
            name: '读钟：五分钟一格',
            icon: '🕒',
            lesson: '钟面上每个数字之间是 5 分钟。把时间拨到 5 点 50 分，也就是差 10 分 6 点。',
            activity: {
                kind: 'clock-set',
                start: [
                    8,
                    15
                ],
                target: [
                    5,
                    50
                ],
                step: 5,
                prompt: '拨到 5 点 50 分（差 10 分 6 点）'
            }
        }
    ],
    ntu: [
        {
            id: 'ntu-bits',
            name: '二进制：锁住的位',
            icon: '🔒',
            lesson: '有些位被锁住不能动。5 位二进制 10101 是 16 + 4 + 1 = 21，最右边的灯已经锁亮，拼出 21。',
            activity: {
                kind: 'bits',
                bits: 5,
                target: 21,
                start: 1,
                locked: [
                    4
                ],
                rule: 'value',
                caption: '拼出 21'
            }
        },
        {
            id: 'ntu-galton',
            name: '概率：偏向一端',
            icon: '🎯',
            lesson: '板子往左倾斜得越厉害，小球越容易落到最左格。让最左格至少有 50% 的机会。',
            activity: {
                kind: 'probability',
                rows: 5,
                target: 0,
                min: 0.5,
                start: 5,
                balls: 25,
                seed: 5,
                caption: '让小球多落进最左格'
            }
        }
    ],
    tum: [
        {
            id: 'tum-ascii',
            name: '字符：Z 的编码',
            icon: '🔧',
            lesson: 'Z 的编码是 90 = 64 + 16 + 8 + 2。拼出字母 Z。',
            activity: {
                kind: 'bits',
                bits: 7,
                target: 90,
                rule: 'ascii',
                caption: '用 7 位拼出字母 Z'
            }
        },
        {
            id: 'tum-sort',
            name: '算法：循环的交换',
            icon: '🔀',
            lesson: '排序可以看成数的环：一个环有 k 个数，需要 k 减 1 次交换。7 个数分成 3 个环，只需要 3 次，最多给你 4 次。',
            activity: {
                kind: 'sort-algo',
                values: [
                    7,
                    3,
                    9,
                    1,
                    5,
                    8,
                    2
                ],
                rule: 'any',
                order: 'asc',
                limit: 4,
                caption: '最多换 4 次'
            }
        }
    ],
    ucl: [
        {
            id: 'ucl-galton',
            name: '概率：二项分布',
            icon: '📊',
            lesson: '8 排钉子的高尔顿板，板子向右倾斜 70% 左右时，倒数第三格最多。把倒数第三格调到至少 29% 的机会。',
            activity: {
                kind: 'probability',
                rows: 8,
                target: 6,
                min: 0.29,
                start: 5,
                balls: 40,
                seed: 3,
                caption: '让小球多落进第 6 格'
            }
        }
    ]
};
