export const US_SKILLS = {
    duke: [
        {
            id: 'duke-oxygen',
            name: '氧气的旅行',
            icon: '🩺',
            lesson: '心脏把血泵向肺，血在肺里装上氧气，再回到心脏，由心脏送到全身，包括大脑。按血带着氧气走的顺序点出来。',
            activity: {
                kind: 'anatomy-tap',
                ask: '先点把血泵出去的器官，再点交换气体的器官，最后点指挥身体的器官',
                path: [
                    'heart',
                    'lungs',
                    'brain'
                ]
            }
        }
    ],
    northwestern: [
        {
            id: 'nw-us-timeline',
            name: '美国大事的时间轴',
            icon: '📰',
            lesson: '1776 年发表《独立宣言》，1803 年美国买下路易斯安那，1869 年横贯大陆的铁路接通，1920 年妇女获得全国选举权，1969 年阿波罗 11 号登月。',
            activity: {
                kind: 'timeline',
                caption: '把五件大事按时间顺序拖到轴上',
                events: [
                    {
                        name: '独立宣言',
                        year: '1776年'
                    },
                    {
                        name: '购买路易斯安那',
                        year: '1803年'
                    },
                    {
                        name: '横贯大陆铁路接通',
                        year: '1869年'
                    },
                    {
                        name: '妇女获得选举权',
                        year: '1920年'
                    },
                    {
                        name: '阿波罗 11 号登月',
                        year: '1969年'
                    }
                ]
            }
        }
    ],
    cmu: [
        {
            id: 'cmu-binary',
            name: '二进制：拼出 42',
            icon: '💡',
            lesson: '二进制从右往左，每盏灯代表 1、2、4、8、16、32。42 = 32 + 8 + 2，所以点亮代表 32、8、2 的灯。',
            activity: {
                kind: 'bits',
                bits: 6,
                target: 42,
                rule: 'value',
                caption: '用 6 盏灯拼出 42'
            }
        },
        {
            id: 'cmu-sort',
            name: '算法：排好四根柱子',
            icon: '📊',
            lesson: '每次交换相邻的两根柱子，要换的次数等于逆序对的个数。3、1、4、2 里有 3 对逆序，所以最少换 3 次。',
            activity: {
                kind: 'sort-algo',
                values: [
                    3,
                    1,
                    4,
                    2
                ],
                rule: 'adjacent',
                order: 'asc',
                limit: 3,
                caption: '相邻交换，最多 3 次'
            }
        }
    ],
    brown: [
        {
            id: 'brown-line',
            name: '直线：往下走的线',
            icon: '📈',
            lesson: '直线 y = −x + 3 的斜率是 −1，往右每走 1 格就下降 1 格；它在 y 轴上的截距是 3。拖动两个手柄，摆出这条线。',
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
                        0,
                        0
                    ],
                    [
                        1,
                        0
                    ]
                ],
                caption: '画出 y = −x + 3'
            }
        }
    ],
    dartmouth: [
        {
            id: 'dart-computing',
            name: '计算机大事的时间轴',
            icon: '🖥',
            lesson: '1946 年第一台通用电子计算机 ENIAC 完成，1956 年达特茅斯会议提出“人工智能”一词，1964 年达特茅斯的学者发明了 BASIC 语言，1969 年阿帕网发出第一条信息，1991 年万维网向公众开放。',
            activity: {
                kind: 'timeline',
                caption: '把五件事按时间顺序拖到轴上',
                events: [
                    {
                        name: 'ENIAC 完成',
                        year: '1946年'
                    },
                    {
                        name: '达特茅斯会议',
                        year: '1956年'
                    },
                    {
                        name: 'BASIC 语言诞生',
                        year: '1964年'
                    },
                    {
                        name: '阿帕网首条信息',
                        year: '1969年'
                    },
                    {
                        name: '万维网向公众开放',
                        year: '1991年'
                    }
                ]
            }
        }
    ],
    rice: [
        {
            id: 'rice-moon-shot',
            name: '在月球上发射',
            icon: '🌙',
            lesson: '1962 年肯尼迪在莱斯大学的体育场里宣布要把人送上月球。月球上的重力只有地球的六分之一，炮弹飞得更远，所以要调低力量，才能落进靶区。',
            activity: {
                kind: 'launch',
                g: 1.6,
                distance: 40,
                width: 6,
                maxPower: 30,
                place: '月球',
                caption: '在月球上把炮弹射进 40 米外的靶区'
            }
        }
    ],
    vanderbilt: [
        {
            id: 'vandy-buns',
            name: '弹《热十字面包》',
            icon: '🎹',
            lesson: '这首美国儿歌开头是 mi re do，重复一遍，然后是四个 do 和四个 re，最后 mi re do 收尾。跟着落下来的音符按琴键。',
            activity: {
                kind: 'piano-rhythm',
                melody: [
                    2,
                    1,
                    0,
                    2,
                    1,
                    0,
                    0,
                    0,
                    0,
                    0,
                    1,
                    1,
                    1,
                    1,
                    2,
                    1
                ],
                caption: '弹出《热十字面包》'
            }
        }
    ],
    andover: [
        {
            id: 'andover-rust',
            name: '配平：铁生锈',
            icon: '🔩',
            lesson: '铁和氧气反应生成氧化铁，也就是铁锈。左右两边每种原子的个数要相等：4 个铁和 3 个氧分子，生成 2 个氧化铁。',
            activity: {
                kind: 'atom-balance',
                max: 4,
                caption: '配平：Fe + O₂ → Fe₂O₃',
                answer: [
                    4,
                    3,
                    2
                ],
                reactants: [
                    {
                        f: 'Fe',
                        atoms: {
                            Fe: 1
                        }
                    },
                    {
                        f: 'O2',
                        atoms: {
                            O: 2
                        }
                    }
                ],
                products: [
                    {
                        f: 'Fe2O3',
                        atoms: {
                            Fe: 2,
                            O: 3
                        }
                    }
                ]
            }
        }
    ],
    blatin: [
        {
            id: 'blatin-revolution',
            name: '独立战争前后的大事',
            icon: '⚓',
            lesson: '1773 年波士顿人把茶叶倒进海里，1775 年列克星敦打响第一枪，1776 年发表《独立宣言》，1783 年英国承认美国独立，1789 年华盛顿就任第一任总统。',
            activity: {
                kind: 'timeline',
                caption: '把五件事按时间顺序拖到轴上',
                events: [
                    {
                        name: '波士顿倾茶事件',
                        year: '1773年'
                    },
                    {
                        name: '列克星敦的枪声',
                        year: '1775年'
                    },
                    {
                        name: '发表《独立宣言》',
                        year: '1776年'
                    },
                    {
                        name: '英国承认美国独立',
                        year: '1783年'
                    },
                    {
                        name: '华盛顿就任总统',
                        year: '1789年'
                    }
                ]
            }
        }
    ],
    tjhsst: [
        {
            id: 'tj-circuit',
            name: '电路：电流 2 安',
            icon: '🔌',
            lesson: '6 伏的电池接 3 欧的灯泡，电流是 6 ÷ 3 = 2 安。选对电池和灯泡，再接上开关。',
            activity: {
                kind: 'circuit',
                slots: 3,
                goal: 2,
                caption: '搭一个 2 安的电路',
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
                        r: 1
                    },
                    {
                        t: 'switch'
                    }
                ]
            }
        }
    ],
    bxsci: [
        {
            id: 'bxsci-triangle',
            name: '直角三角形：面积 6',
            icon: '📐',
            lesson: '直角三角形的面积是两条直角边乘积的一半。两条直角边是 3 和 4 时，面积是 3 × 4 ÷ 2 = 6。拖动顶点，做出这样的三角形。',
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
                        3,
                        1
                    ],
                    [
                        2,
                        4
                    ]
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
    lowell: [
        {
            id: 'lowell-sea-breeze',
            name: '旧金山的西风',
            icon: '🌁',
            lesson: '旧金山的风常常从太平洋吹来。风从高压吹向低压：海上（西边）是高压，内陆（东边）是低压，吹的就是西风。',
            activity: {
                kind: 'weather-draw',
                goal: 'westerly',
                start: {
                    H: [
                        4,
                        1
                    ],
                    L: [
                        0,
                        1
                    ]
                },
                caption: '让小城吹西风'
            }
        }
    ],
    lakeside: [
        {
            id: 'lakeside-seattle',
            name: '西雅图的雨天和晴天',
            icon: '☔',
            lesson: '低压里的空气往上升，水汽变成云，就会下雨；高压里的空气往下沉，天空没有云，是晴天。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'weather-draw',
                        goal: 'rain',
                        start: {
                            H: [
                                1,
                                1
                            ],
                            L: [
                                4,
                                2
                            ]
                        },
                        caption: '让小城下雨'
                    },
                    {
                        kind: 'weather-draw',
                        goal: 'clear',
                        start: {
                            H: [
                                4,
                                2
                            ],
                            L: [
                                1,
                                1
                            ]
                        },
                        caption: '再让小城出太阳'
                    }
                ]
            }
        }
    ],
    mather: [
        {
            id: 'mather-apples',
            name: '找苹果',
            icon: '🍎',
            lesson: '数一数，一共有几个苹果？苹果、香蕉和葡萄都在晃动，只点苹果。',
            activity: {
                kind: 'count-tap',
                items: [
                    '🍎',
                    '🍌',
                    '🍎',
                    '🍇',
                    '🍎',
                    '🍌',
                    '🍇',
                    '🍎'
                ],
                good: [
                    0,
                    2,
                    4,
                    7
                ],
                ask: '点一点所有的苹果'
            }
        }
    ],
    parker: [
        {
            id: 'parker-seasons',
            name: '四季轮流',
            icon: '🍂',
            lesson: '一年有四个季节：春天万物发芽，夏天最热，秋天树叶变黄，冬天最冷。一圈走完又回到春天。',
            activity: {
                kind: 'cycle-order',
                stages: [
                    '春',
                    '夏',
                    '秋',
                    '冬'
                ],
                icons: [
                    '🌱',
                    '☀',
                    '🍂',
                    '❄'
                ],
                caption: '点一点：下一个季节是什么？'
            }
        }
    ],
    lrsh: [
        {
            id: 'lrsh-paint',
            name: '调颜色：橙色和紫色',
            icon: '🎨',
            lesson: '红 + 黄 = 橙，红 + 蓝 = 紫。把颜料拖到轮廓上，调出右边的颜色。',
            activity: {
                kind: 'color-paint',
                caption: '调出橙色和紫色',
                regions: [
                    {
                        name: '橙色',
                        shape: 'circle',
                        mix: [
                            1,
                            1,
                            0,
                            0
                        ]
                    },
                    {
                        name: '紫色',
                        shape: 'drop',
                        mix: [
                            1,
                            0,
                            1,
                            0
                        ]
                    }
                ]
            }
        }
    ],
    ethical: [
        {
            id: 'ethical-bar',
            name: '分数：八分之三',
            icon: '🍫',
            lesson: '把一条巧克力平均分成 8 份，取其中的 3 份就是 3/8。先切成相同大小的 8 块，再涂 3 块。',
            activity: {
                kind: 'fraction-cut',
                shape: 'bar',
                parts: 8,
                grid: 24,
                shade: 3,
                caption: '平均切 8 块，涂 3 块'
            }
        }
    ],
    hunter: [
        {
            id: 'hunter-clock',
            name: '读钟：四点三十五',
            icon: '🕓',
            lesson: '分针指着 7，是 35 分。短针在 4 和 5 之间，靠近 4，就是 4 点 35 分。',
            activity: {
                kind: 'clock-set',
                start: [
                    2,
                    0
                ],
                target: [
                    4,
                    35
                ],
                step: 5,
                prompt: '拨到 4 点 35 分'
            }
        }
    ],
    gfs: [
        {
            id: 'gfs-flower',
            name: '认识一朵花',
            icon: '🌼',
            lesson: '花瓣是花最鲜艳的部分，茎托着花，叶子做养料，根从土里吸水。',
            activity: {
                kind: 'label-drag',
                diagram: 'flower',
                caption: '给花贴上名字',
                spots: [
                    {
                        name: '花瓣',
                        x: 0.27,
                        y: 0.3
                    },
                    {
                        name: '茎',
                        x: 0.5,
                        y: 0.65
                    },
                    {
                        name: '叶',
                        x: 0.67,
                        y: 0.68
                    },
                    {
                        name: '根',
                        x: 0.45,
                        y: 0.93
                    }
                ]
            }
        }
    ]
};
