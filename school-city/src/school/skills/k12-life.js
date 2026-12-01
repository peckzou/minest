export const K12_LIFE_SKILLS = {
    yali: [
        {
            id: 'yali-magnesium',
            name: '配平：镁条燃烧',
            icon: '✨',
            lesson: '镁条在空气里燃烧，发出耀眼的白光，生成白色的氧化镁。氧气分子有两个氧原子，所以要两份镁。',
            activity: {
                kind: 'atom-balance',
                max: 4,
                caption: '配平：Mg + O₂ → MgO',
                answer: [
                    2,
                    1,
                    2
                ],
                reactants: [
                    {
                        f: 'Mg',
                        atoms: {
                            Mg: 1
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
                        f: 'MgO',
                        atoms: {
                            Mg: 1,
                            O: 1
                        }
                    }
                ]
            }
        }
    ],
    cd7: [
        {
            id: 'cd7-neutral',
            name: '酸碱指示剂',
            icon: '🧪',
            lesson: '通用指示剂遇酸变红，遇碱变蓝紫，中性时是绿色。往酸里滴碱，刚好中和时才会变绿。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'mixer',
                        mode: 'titrate',
                        acid: 3,
                        caption: '滴碱，直到颜色变绿'
                    },
                    {
                        kind: 'mixer',
                        mode: 'titrate',
                        acid: 5,
                        caption: '换一杯酸，再滴碱，直到变绿'
                    }
                ]
            }
        }
    ],
    szms: [
        {
            id: 'szms-cactus',
            name: '仙人掌的喜好',
            icon: '🌵',
            lesson: '仙人掌长在沙漠里，叶子变成了刺，茎里存着水。它喜欢强光，很少浇水，浇多了会烂根。',
            activity: {
                kind: 'grow-sim',
                thing: 'plant',
                caption: '让仙人掌长得最好',
                start: [
                    0,
                    2
                ],
                knobs: [
                    {
                        name: '光照',
                        levels: [
                            '弱',
                            '中',
                            '强'
                        ],
                        ideal: 2
                    },
                    {
                        name: '浇水',
                        levels: [
                            '很少',
                            '适中',
                            '很多'
                        ],
                        ideal: 0
                    }
                ]
            }
        },
        {
            id: 'szms-mix',
            name: '颜料：蓝紫色',
            icon: '🎨',
            lesson: '颜料混合是把光吸收掉。青色加品红，得到蓝紫色。每种颜色滴一滴试试。',
            activity: {
                kind: 'mixer',
                mode: 'color',
                max: 2,
                target: [
                    1,
                    1,
                    0
                ],
                caption: '调出和右边一样的颜色'
            }
        }
    ],
    kaisei: [
        {
            id: 'kaisei-winter',
            name: '四季：北半球的冬天',
            icon: '❄',
            lesson: '地球绕太阳转，地轴总是歪向同一个方向。北极偏离太阳时，北半球白天短。想一想，一年里地球会怎样改变它的位置。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'orbit-sim',
                        mode: 'season',
                        target: 2,
                        start: 0,
                        caption: '先把地球拖到北半球的冬天'
                    },
                    {
                        kind: 'orbit-sim',
                        mode: 'season',
                        target: 3,
                        start: 2,
                        caption: '冬天过去，把地球拖到北半球的春天'
                    }
                ]
            }
        }
    ],
    alsacienne: [
        {
            id: 'alsacienne-summer',
            name: '四季：北半球的夏天',
            icon: '🌞',
            lesson: '地轴的北端歪向太阳时，北半球太阳高、白天长。地轴的方向一年里不变，歪的方向由地球在轨道上的位置决定。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'orbit-sim',
                        mode: 'season',
                        target: 0,
                        start: 1,
                        caption: '先把地球拖到北半球的夏天'
                    },
                    {
                        kind: 'orbit-sim',
                        mode: 'season',
                        target: 1,
                        start: 0,
                        caption: '夏天过去，把地球拖到北半球的秋天'
                    }
                ]
            }
        }
    ],
    harrow: [
        {
            id: 'harrow-lastquarter',
            name: '下弦月',
            icon: '🌗',
            lesson: '太阳总是照亮月亮朝向它的一半。我们看到多少亮面，取决于月亮在地球的哪一侧。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'orbit-sim',
                        mode: 'moon',
                        target: 270,
                        start: 90,
                        caption: '先把月亮拖到下弦月的位置'
                    },
                    {
                        kind: 'orbit-sim',
                        mode: 'moon',
                        target: 0,
                        start: 270,
                        caption: '再把月亮拖到新月的位置（亮面背对我们）'
                    }
                ]
            }
        }
    ],
    rdfx: [
        {
            id: 'rdfx-flower',
            name: '花的各部分',
            icon: '🌸',
            lesson: '花有花瓣、雌蕊，茎托着花，叶子做养料，根从土里吸水。',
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
                        name: '雌蕊',
                        x: 0.5,
                        y: 0.32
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
        },
        {
            id: 'rdfx-fullmoon',
            name: '满月',
            icon: '🌕',
            lesson: '月亮朝向太阳的一半总是亮的。想一想，月亮在哪里时，我们能看到它整个圆面。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'orbit-sim',
                        mode: 'moon',
                        target: 180,
                        start: 0,
                        caption: '先把月亮拖到满月的位置'
                    },
                    {
                        kind: 'orbit-sim',
                        mode: 'moon',
                        target: 90,
                        start: 180,
                        caption: '再把月亮拖到上弦月的位置'
                    }
                ]
            }
        }
    ],
    bsdsx: [
        {
            id: 'bsdsx-sun',
            name: '晴天',
            icon: '☀',
            lesson: '高压里的空气往下沉，天空没有云，是晴天；低压里的空气往上升，水汽变成云，会下雨。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'weather-draw',
                        goal: 'clear',
                        start: {
                            H: [
                                0,
                                0
                            ],
                            L: [
                                4,
                                2
                            ]
                        },
                        caption: '让小城出太阳'
                    },
                    {
                        kind: 'weather-draw',
                        goal: 'rain',
                        start: {
                            H: [
                                0,
                                1
                            ],
                            L: [
                                4,
                                0
                            ]
                        },
                        caption: '再让小城下雨'
                    }
                ]
            }
        },
        {
            id: 'bsdsx-plant',
            name: '植物的一生',
            icon: '🌱',
            lesson: '种子发芽，长出叶子，开花，结出果实，里面又有种子。',
            activity: {
                kind: 'cycle-order',
                stages: [
                    '种子',
                    '发芽',
                    '长叶',
                    '开花',
                    '结果'
                ],
                icons: [
                    '🌰',
                    '🌱',
                    '🌿',
                    '🌸',
                    '🍎'
                ],
                caption: '点一点：下一步是什么？'
            }
        }
    ],
    shijia: [
        {
            id: 'shijia-water',
            name: '水的旅行',
            icon: '☁',
            lesson: '太阳晒热了海水，水变成水汽升到天上，冷了变成云，再变成雨落下来，流回大海。',
            activity: {
                kind: 'label-drag',
                diagram: 'water-cycle',
                caption: '给水的旅行贴名字',
                spots: [
                    {
                        name: '蒸发',
                        x: 0.2,
                        y: 0.5
                    },
                    {
                        name: '凝结成云',
                        x: 0.5,
                        y: 0.2
                    },
                    {
                        name: '降水',
                        x: 0.52,
                        y: 0.5
                    },
                    {
                        name: '地表径流',
                        x: 0.72,
                        y: 0.75
                    }
                ]
            }
        },
        {
            id: 'shijia-rain',
            name: '下雨天',
            icon: '🌧',
            lesson: '低压里的空气往上升，水汽变成云，就会下雨；高压里的空气往下沉，天空没有云，是晴天。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'weather-draw',
                        goal: 'rain',
                        start: {
                            H: [
                                0,
                                1
                            ],
                            L: [
                                4,
                                0
                            ]
                        },
                        caption: '让小城下雨'
                    },
                    {
                        kind: 'weather-draw',
                        goal: 'clear',
                        start: {
                            H: [
                                0,
                                0
                            ],
                            L: [
                                4,
                                2
                            ]
                        },
                        caption: '再让小城出太阳'
                    }
                ]
            }
        },
        {
            id: 'shijia-brain',
            name: '大脑',
            icon: '🧠',
            lesson: '头里有一个器官，指挥我们想、看、听和动。胸口里有一个器官，一直在跳，把血送到全身。',
            activity: {
                kind: 'anatomy-tap',
                ask: '先点指挥我们想和动的器官，再点胸口里一直在跳的器官',
                path: [
                    'brain',
                    'heart'
                ]
            }
        }
    ],
    dragon: [
        {
            id: 'dragon-butterfly',
            name: '蝴蝶长大',
            icon: '🦋',
            lesson: '蝴蝶先是卵，孵出毛毛虫，毛毛虫变成蛹，最后变成蝴蝶。',
            activity: {
                kind: 'cycle-order',
                stages: [
                    '卵',
                    '幼虫',
                    '蛹',
                    '蝴蝶'
                ],
                icons: [
                    '🥚',
                    '🐛',
                    '💤',
                    '🦋'
                ],
                caption: '点一点：下一步是什么？'
            }
        }
    ],
    waldorf: [
        {
            id: 'waldorf-dough',
            name: '面团发起来',
            icon: '🍞',
            lesson: '酵母喜欢温暖。温水和暖和的地方，面团发得最好；开水会把酵母烫死，冰箱里它几乎不动。',
            activity: {
                kind: 'grow-sim',
                thing: 'dough',
                caption: '让面团发得最大',
                start: [
                    3,
                    0
                ],
                knobs: [
                    {
                        name: '水温',
                        levels: [
                            '冷水',
                            '温水',
                            '热水',
                            '开水'
                        ],
                        ideal: 1
                    },
                    {
                        name: '放在',
                        levels: [
                            '冰箱里',
                            '桌上',
                            '暖和处'
                        ],
                        ideal: 2
                    }
                ]
            }
        }
    ],
    dewey: [
        {
            id: 'dewey-pond',
            name: '池塘的食物链',
            icon: '🦆',
            lesson: '水藻被小虾吃，小虾被小鱼吃，小鱼被鹭鸟吃。箭头从被吃的指向吃它的。',
            activity: {
                kind: 'food-web',
                caption: '画出池塘里的箭头',
                nodes: [
                    {
                        name: '水藻',
                        icon: '🌿',
                        x: 0.05,
                        y: 0.8
                    },
                    {
                        name: '小虾',
                        icon: '🦐',
                        x: 0.38,
                        y: 0.2
                    },
                    {
                        name: '小鱼',
                        icon: '🐟',
                        x: 0.62,
                        y: 0.8
                    },
                    {
                        name: '鹭',
                        icon: '🦢',
                        x: 0.95,
                        y: 0.2
                    }
                ],
                edges: [
                    [
                        0,
                        1
                    ],
                    [
                        1,
                        2
                    ],
                    [
                        2,
                        3
                    ]
                ]
            }
        },
        {
            id: 'dewey-sunwind',
            name: '干净的电',
            icon: '💡',
            lesson: '太阳和风发电，不会冒黑烟。小城要 5 个单位的电，不用煤。',
            activity: {
                kind: 'energy-flow',
                demand: 5,
                maxCo2: 0,
                caption: '发 5 个单位的电，不冒烟',
                sources: [
                    {
                        type: 'sun',
                        out: 2
                    },
                    {
                        type: 'wind',
                        out: 3
                    },
                    {
                        type: 'coal',
                        out: 4
                    }
                ]
            }
        }
    ],
    gakushuin: [
        {
            id: 'gakushuin-bean',
            name: '豆子发芽',
            icon: '🫘',
            lesson: '种子发芽要有合适的水和温暖的天气。太干、太湿、太冷、太热，都长不好。',
            activity: {
                kind: 'grow-sim',
                thing: 'plant',
                caption: '让豆芽长得最好',
                start: [
                    0,
                    0
                ],
                knobs: [
                    {
                        name: '水',
                        levels: [
                            '很少',
                            '一点',
                            '适中',
                            '很多'
                        ],
                        ideal: 2
                    },
                    {
                        name: '温度',
                        levels: [
                            '冷',
                            '凉',
                            '温暖',
                            '很热'
                        ],
                        ideal: 2
                    }
                ]
            }
        }
    ],
    summerhill: [
        {
            id: 'summerhill-green',
            name: '调出绿色',
            icon: '🖌',
            lesson: '青色和黄色混在一起，变成绿色。',
            activity: {
                kind: 'mixer',
                mode: 'color',
                max: 2,
                target: [
                    1,
                    0,
                    1
                ],
                caption: '调出和右边一样的颜色'
            }
        }
    ],
    kinder: [
        {
            id: 'kinder-seed',
            name: '种子变花',
            icon: '🌼',
            lesson: '种子喝水发芽，小芽晒太阳开花。石头不会变。',
            activity: {
                kind: 'element-merge',
                items: [
                    '种子',
                    '水',
                    '阳光',
                    '石头'
                ],
                goal: '花',
                caption: '把东西拖到一起，变出花',
                recipes: [
                    [
                        '种子',
                        '水',
                        '小芽'
                    ],
                    [
                        '小芽',
                        '阳光',
                        '花'
                    ]
                ]
            }
        },
        {
            id: 'kinder-seasons',
            name: '春夏秋冬',
            icon: '🍂',
            lesson: '一年有四个季节：春天、夏天、秋天、冬天，然后又是春天。',
            activity: {
                kind: 'cycle-order',
                stages: [
                    '春',
                    '夏',
                    '秋',
                    '冬'
                ],
                icons: [
                    '🌸',
                    '☀',
                    '🍂',
                    '❄'
                ],
                caption: '点一点：下一个季节'
            }
        }
    ]
};
