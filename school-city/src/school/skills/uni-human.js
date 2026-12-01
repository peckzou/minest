export const UNI_HUMAN_SKILLS = {
    ucl: [
        {
            id: 'ucl-science-line',
            name: '科学史的转折',
            icon: '🔭',
            lesson: '1543 年哥白尼发表《天体运行论》，1687 年牛顿发表《自然哲学的数学原理》，1859 年达尔文发表《物种起源》，1905 年爱因斯坦提出狭义相对论，1953 年沃森和克里克提出 DNA 双螺旋结构。',
            activity: {
                kind: 'timeline',
                caption: '给五个科学事件排顺序',
                events: [
                    {
                        name: '《天体运行论》',
                        year: '1543年'
                    },
                    {
                        name: '牛顿《原理》',
                        year: '1687年'
                    },
                    {
                        name: '《物种起源》',
                        year: '1859年'
                    },
                    {
                        name: '狭义相对论',
                        year: '1905年'
                    },
                    {
                        name: 'DNA 双螺旋',
                        year: '1953年'
                    }
                ]
            }
        }
    ],
    yale: [
        {
            id: 'yale-world-line',
            name: '世界史的五个节点',
            icon: '🌐',
            lesson: '476 年西罗马帝国灭亡，1492 年哥伦布抵达美洲，1789 年法国大革命爆发，1914 年第一次世界大战开始，1945 年第二次世界大战结束。',
            activity: {
                kind: 'timeline',
                caption: '把世界史上的大事拖到时间轴上',
                events: [
                    {
                        name: '西罗马帝国灭亡',
                        year: '476年'
                    },
                    {
                        name: '哥伦布到美洲',
                        year: '1492年'
                    },
                    {
                        name: '法国大革命',
                        year: '1789年'
                    },
                    {
                        name: '一战开始',
                        year: '1914年'
                    },
                    {
                        name: '二战结束',
                        year: '1945年'
                    }
                ]
            }
        }
    ],
    tokyo: [
        {
            id: 'tokyo-world-cities',
            name: '世界地图上的城市',
            icon: '🗺',
            lesson: '伦敦在大西洋东北岸的英国，开罗在非洲东北部的尼罗河畔，悉尼在澳大利亚东南海岸，纽约在北美洲东海岸。依次在地图上点出它们。',
            activity: {
                kind: 'map-pin',
                map: 'world',
                caption: '依次点出四座城市',
                targets: [
                    {
                        name: '伦敦',
                        lon: -0.1,
                        lat: 51.5,
                        tol: 11
                    },
                    {
                        name: '开罗',
                        lon: 31.2,
                        lat: 30,
                        tol: 11
                    },
                    {
                        name: '悉尼',
                        lon: 151.2,
                        lat: -33.9,
                        tol: 11
                    },
                    {
                        name: '纽约',
                        lon: -74,
                        lat: 40.7,
                        tol: 11
                    }
                ]
            }
        }
    ],
    toronto: [
        {
            id: 'toronto-continents',
            name: '认一认大洲',
            icon: '🌎',
            lesson: '非洲在赤道两侧，南美洲在大西洋以西、赤道以南，澳大利亚在南半球东部，亚洲是面积最大的洲。依次点出它们。',
            activity: {
                kind: 'map-pin',
                map: 'world',
                caption: '依次点出四个大洲',
                targets: [
                    {
                        name: '非洲',
                        lon: 20,
                        lat: 5,
                        tol: 16
                    },
                    {
                        name: '南美洲',
                        lon: -60,
                        lat: -12,
                        tol: 15
                    },
                    {
                        name: '澳大利亚',
                        lon: 134,
                        lat: -25,
                        tol: 12
                    },
                    {
                        name: '亚洲',
                        lon: 90,
                        lat: 45,
                        tol: 16
                    }
                ]
            }
        }
    ],
    chicago: [
        {
            id: 'chicago-demand-up',
            name: '需求增加会怎样',
            icon: '🍦',
            lesson: '其他条件不变，需求增加，需求曲线向右移动，市场价格上升，成交数量也增加；需求减少则相反。看故事里是谁变了，就移动对应的曲线。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'supply-demand',
                        goal: [
                            1,
                            0
                        ],
                        story: '夏天来了，人们更想吃冰淇淋，需求增加'
                    },
                    {
                        kind: 'supply-demand',
                        goal: [
                            -1,
                            0
                        ],
                        story: '冬天来了，没什么人想吃冰淇淋了，需求减少'
                    }
                ]
            }
        }
    ],
    columbia: [
        {
            id: 'columbia-supply-down',
            name: '供给减少会怎样',
            icon: '☕',
            lesson: '其他条件不变，供给减少，供给曲线向左移动，价格上升，成交数量下降；供给增加则相反。看故事里是谁变了，就移动对应的曲线。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'supply-demand',
                        goal: [
                            0,
                            -1
                        ],
                        story: '霜冻让咖啡豆减产，供给减少'
                    },
                    {
                        kind: 'supply-demand',
                        goal: [
                            0,
                            1
                        ],
                        story: '第二年风调雨顺，咖啡豆大丰收，供给增加'
                    }
                ]
            }
        }
    ],
    upenn: [
        {
            id: 'upenn-both-up',
            name: '需求和供给一起增加',
            icon: '📱',
            lesson: '需求和供给同时增加时，成交数量一定增加；价格怎样变要看哪边增加得更多，增加得一样多时价格不变。把两条曲线都推到 +1。',
            activity: {
                kind: 'supply-demand',
                goal: [
                    1,
                    1
                ],
                story: '工厂更高效（供给增加），买的人也更多（需求增加）'
            }
        }
    ],
    sydney: [
        {
            id: 'sydney-capitals',
            name: '国家和首都',
            icon: '🏛',
            lesson: '中国的首都是北京，日本是东京，法国是巴黎，埃及是开罗，巴西是巴西利亚，澳大利亚是堪培拉（不是悉尼）。翻牌，找出一对对。',
            activity: {
                kind: 'memory-flip',
                caption: '翻牌配对：国家和首都',
                pairs: [
                    [
                        '中国',
                        '北京'
                    ],
                    [
                        '日本',
                        '东京'
                    ],
                    [
                        '法国',
                        '巴黎'
                    ],
                    [
                        '埃及',
                        '开罗'
                    ],
                    [
                        '巴西',
                        '巴西利亚'
                    ],
                    [
                        '澳大利亚',
                        '堪培拉'
                    ]
                ]
            }
        }
    ],
    melbourne: [
        {
            id: 'melbourne-symbols',
            name: '元素符号配对',
            icon: '⚗',
            lesson: '许多元素符号来自拉丁名：钠 Na、铁 Fe、金 Au、银 Ag、铜 Cu、钾 K。翻牌，把符号和名字配成一对。',
            activity: {
                kind: 'memory-flip',
                caption: '翻牌配对：符号和元素',
                pairs: [
                    [
                        'Na',
                        '钠'
                    ],
                    [
                        'Fe',
                        '铁'
                    ],
                    [
                        'Au',
                        '金'
                    ],
                    [
                        'Ag',
                        '银'
                    ],
                    [
                        'Cu',
                        '铜'
                    ],
                    [
                        'K',
                        '钾'
                    ]
                ]
            }
        }
    ],
    umich: [
        {
            id: 'umich-mars-shot',
            name: '火星上的抛射',
            icon: '🔴',
            lesson: '火星表面的重力加速度约 3.7 m/s²，比地球的 9.8 小，所以同样的力气能把东西抛得更远。调好角度和力度，把炮弹射进 40 米外的靶区。',
            activity: {
                kind: 'launch',
                g: 3.7,
                distance: 40,
                width: 6,
                maxPower: 30,
                place: '火星',
                caption: '在火星上把炮弹射进 40 米外的靶区'
            }
        }
    ]
};
