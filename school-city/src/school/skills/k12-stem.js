export const K12_STEM_SKILLS = {
    rdfz: [
        {
            id: 'rdfz-balance',
            name: '等式：天平配重',
            icon: '⚖️',
            lesson: '等式的两边同时加上同一个数，仍然相等。左盘 10 千克，右盘 3 千克，放砝码让它们一样重。',
            activity: {
                kind: 'balance-scale',
                left: [
                    5,
                    5
                ],
                right: [
                    3
                ],
                weights: [
                    2,
                    4,
                    6,
                    1
                ],
                caption: '让两边一样重'
            }
        },
        {
            id: 'rdfz-circuit',
            name: '电路：串联',
            icon: '🔌',
            lesson: '电路里电阻越大电流越小。1.5 伏的电池接上电阻 2 欧的灯泡和 3 欧的电阻，电流是 1.5 ÷ 5 = 0.3 安。搭出 0.3 安。',
            activity: {
                kind: 'circuit',
                slots: 3,
                goal: 0.3,
                caption: '搭一个 0.3 安的电路',
                parts: [
                    {
                        t: 'battery',
                        v: 1.5
                    },
                    {
                        t: 'battery',
                        v: 3
                    },
                    {
                        t: 'bulb',
                        r: 2
                    },
                    {
                        t: 'resistor',
                        r: 3
                    },
                    {
                        t: 'resistor',
                        r: 5
                    },
                    {
                        t: 'switch'
                    }
                ]
            }
        }
    ],
    bj4: [
        {
            id: 'bj4-bar',
            name: '分数：一块巧克力的五分之二',
            icon: '🍫',
            lesson: '把一块巧克力平均切成 5 份，每份是 1/5，涂出 2 份就是 2/5。',
            activity: {
                kind: 'fraction-cut',
                shape: 'bar',
                parts: 5,
                grid: 20,
                shade: 2,
                caption: '平均切 5 块，涂 2 块'
            }
        },
        {
            id: 'bj4-robot',
            name: '编程：走出迷宫',
            icon: '🤖',
            lesson: '先想好每一步朝哪里走，再摆积木。机器人要走过 3 格，向下，再走回来。',
            activity: {
                kind: 'block-code',
                dir: 1,
                blocks: [
                    'F',
                    'L',
                    'R'
                ],
                loopN: 3,
                max: 8,
                caption: '走到旗子',
                grid: [
                    'S..#',
                    '##.#',
                    'G..#'
                ]
            }
        }
    ],
    stuy: [
        {
            id: 'stuy-bubble',
            name: '排序：冒泡',
            icon: '🫧',
            lesson: '每次只能交换相邻的两根柱子，把它们从高到矮排好，要的次数就是逆序对的个数，共 5 对。',
            activity: {
                kind: 'sort-algo',
                values: [
                    2,
                    6,
                    3,
                    8,
                    1
                ],
                rule: 'adjacent',
                order: 'desc',
                limit: 5,
                caption: '从高到矮，最多换 5 次'
            }
        },
        {
            id: 'stuy-pulley',
            name: '滑轮组：90 千克',
            icon: '🏗',
            lesson: '每多一个动滑轮，承重绳子多两股。拉力 20 千克抬 90 千克，至少要 5 股绳，但绳子最多拉 14 米，不能太多。',
            activity: {
                kind: 'lever-pulley',
                mode: 'pulley',
                load: 90,
                effort: 20,
                wheels: 4,
                reach: 14,
                rise: 2,
                start: 1,
                caption: '挂几个滑轮才合适'
            }
        },
        {
            id: 'stuy-line',
            name: '斜率是二分之一',
            icon: '📈',
            lesson: '斜率 1/2 表示向右 2 格，向上 1 格。拖动两个点，画出 y = x/2 - 1。',
            activity: {
                kind: 'graph-plot',
                mode: 'line',
                range: 4,
                target: {
                    m: 0.5,
                    b: -1
                },
                start: [
                    [
                        -3,
                        3
                    ],
                    [
                        -1,
                        3
                    ]
                ],
                caption: '把直线拖成 y = 0.5x - 1'
            }
        }
    ],
    raffles: [
        {
            id: 'raf-galton',
            name: '概率：七排钉子',
            icon: '🎲',
            lesson: '7 排钉子的板，要让小球最爱落进左数第 3 格（编号 2），倾斜 30% 向右最合适。让它至少有 31% 的机会。',
            activity: {
                kind: 'probability',
                rows: 7,
                target: 2,
                min: 0.31,
                start: 7,
                balls: 35,
                seed: 21,
                caption: '让小球多落进第 3 格'
            }
        },
        {
            id: 'raf-clock',
            name: '读钟：一刻钟',
            icon: '🕘',
            lesson: '一刻钟是 15 分钟，半小时是 30 分钟。差一刻 1 点，就是 1 点前的一刻钟。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'clock-set',
                        start: [
                            9,
                            0
                        ],
                        target: [
                            0,
                            45
                        ],
                        step: 15,
                        prompt: '拨到差一刻 1 点'
                    },
                    {
                        kind: 'clock-set',
                        start: [
                            0,
                            45
                        ],
                        target: [
                            1,
                            15
                        ],
                        step: 15,
                        prompt: '再过半小时，是几点几分？'
                    }
                ]
            }
        }
    ],
    llg: [
        {
            id: 'llg-wave',
            name: '波的叠加：音高变化',
            icon: '🎵',
            lesson: '频率越高，波越密，音调越高。调黄色的波，让合成波对准目标。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'wave-tune',
                        a: {
                            amp: 2,
                            freq: 2
                        },
                        target: {
                            amp: 2,
                            freq: 4
                        },
                        start: {
                            amp: 1,
                            freq: 1
                        },
                        ampMax: 3,
                        freqMax: 5,
                        caption: '调波 B 对准目标'
                    },
                    {
                        kind: 'wave-tune',
                        a: {
                            amp: 3,
                            freq: 1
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
                        caption: '波 A 换了，再调波 B 对准目标'
                    }
                ]
            }
        }
    ],
    exeter: [
        {
            id: 'exe-pulley',
            name: '滑轮：只有一个动滑轮',
            icon: '⛓',
            lesson: '一个动滑轮让承重的绳子变成 2 股，拉力减半，但要拉的绳子是升高距离的 2 倍。拉力 30 千克提 50 千克，需要多少个滑轮？',
            activity: {
                kind: 'lever-pulley',
                mode: 'pulley',
                load: 50,
                effort: 30,
                wheels: 2,
                reach: 7,
                rise: 3,
                start: 0,
                caption: '挂几个滑轮才合适'
            }
        },
        {
            id: 'exe-bits',
            name: '二进制：数到 13',
            icon: '💡',
            lesson: '二进制 1101 是 8 + 4 + 1 = 13。点亮对应的灯。',
            activity: {
                kind: 'bits',
                bits: 4,
                target: 13,
                rule: 'value',
                caption: '用 4 盏灯拼出 13'
            }
        }
    ],
    eton: [
        {
            id: 'eton-ascii',
            name: '密码：字母的编码',
            icon: '🔠',
            lesson: '字母 a 的编码是 97 = 64 + 32 + 1。拼出小写字母 a。',
            activity: {
                kind: 'bits',
                bits: 7,
                target: 97,
                rule: 'ascii',
                caption: '拼出字母 a'
            }
        }
    ],
    thufx: [
        {
            id: 'thufx-fraction',
            name: '分数：八分之三',
            icon: '🍕',
            lesson: '把披萨平均切成 8 块，每块是 1/8，涂 3 块就是 3/8。',
            activity: {
                kind: 'fraction-cut',
                shape: 'pizza',
                parts: 8,
                grid: 24,
                shade: 3,
                caption: '平均切 8 块，涂 3 块'
            }
        },
        {
            id: 'thufx-clock',
            name: '读钟：7 点 25 分',
            icon: '⏰',
            lesson: '分针指着 5，是 25 分钟。时针在 7 和 8 之间，是 7 点多。转动分针，拨到 7 点 25 分。',
            activity: {
                kind: 'clock-set',
                start: [
                    3,
                    0
                ],
                target: [
                    7,
                    25
                ],
                step: 5,
                prompt: '拨到 7 点 25 分'
            }
        }
    ],
    dalton: [
        {
            id: 'dalton-fraction',
            name: '分数：三分之二',
            icon: '🍕',
            lesson: '分成 3 份一样大，取 2 份是 2/3。',
            activity: {
                kind: 'fraction-cut',
                shape: 'pizza',
                parts: 3,
                grid: 24,
                shade: 2,
                caption: '平均切 3 块，涂 2 块'
            }
        },
        {
            id: 'dalton-balance',
            name: '天平：谁更重',
            icon: '⚖️',
            lesson: '用砝码把天平配平。右盘 7 千克，左盘 4 千克，放上砝码，让两边一样重。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'balance-scale',
                        left: [
                            4
                        ],
                        right: [
                            7
                        ],
                        weights: [
                            1,
                            2,
                            3,
                            5
                        ],
                        caption: '让天平平衡'
                    },
                    {
                        kind: 'balance-scale',
                        left: [
                            3
                        ],
                        right: [
                            10
                        ],
                        weights: [
                            2,
                            4,
                            5,
                            6
                        ],
                        caption: '再换一组：用两个砝码让天平平衡'
                    }
                ]
            }
        }
    ],
    tomoe: [
        {
            id: 'tomoe-bits',
            name: '灯泡：数到 10',
            icon: '🔟',
            lesson: '二进制里 8 + 2 = 10。点亮 8 和 2 的灯。',
            activity: {
                kind: 'bits',
                bits: 4,
                target: 10,
                rule: 'value',
                caption: '用 4 盏灯拼出 10'
            }
        }
    ]
};
