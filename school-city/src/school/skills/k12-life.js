export const K12_LIFE_SKILLS = {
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
