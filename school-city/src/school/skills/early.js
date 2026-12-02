export const EARLY_SKILLS = {
    kinder: [
        {
            id: 'kin-triangle',
            name: '画三角形',
            icon: '🔺',
            lesson: '三角形有三条边和三个角。沿着圆点走的方向，一条边一条边地描出来。',
            activity: {
                kind: 'stroke-trace',
                glyph: 'triangle',
                caption: '描一个三角形'
            }
        },
        {
            id: 'kin-paint',
            name: '调颜色：涂一涂',
            icon: '🖌',
            lesson: '红 + 黄 = 橙，黄 + 蓝 = 绿，红 + 蓝 = 紫。把颜料拖到轮廓上，调出右边的颜色。',
            activity: {
                kind: 'color-paint',
                caption: '调出橙、绿、紫',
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
                        name: '绿色',
                        shape: 'leaf',
                        mix: [
                            0,
                            1,
                            1,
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
        },
        {
            id: 'kin-chicks',
            name: '找小鸡',
            icon: '🐥',
            lesson: '数一数，一共有几只小鸡？小鸡、小鱼和小猫都在游动，只点小鸡。',
            activity: {
                kind: 'count-tap',
                items: [
                    '🐥',
                    '🐟',
                    '🐥',
                    '🐱',
                    '🐥',
                    '🐟',
                    '🐱',
                    '🐥'
                ],
                good: [
                    0,
                    2,
                    4,
                    7
                ],
                ask: '点一点所有的小鸡'
            }
        },
        {
            id: 'kin-mary',
            name: '弹《玛丽有只小羊羔》',
            icon: '🐑',
            lesson: '这首歌的前几个音是 mi re do re mi mi mi。跟着落下来的音符按琴键。',
            activity: {
                kind: 'piano-rhythm',
                melody: [
                    2,
                    1,
                    0,
                    1,
                    2,
                    2,
                    2,
                    1,
                    1,
                    1,
                    2,
                    4,
                    4
                ],
                caption: '按下落下来的音符'
            }
        }
    ],
    music: [
        {
            id: 'mus-ode',
            name: '弹《欢乐颂》',
            icon: '🎹',
            lesson: '贝多芬第九交响曲的《欢乐颂》主题，在 C 大调里从 mi mi fa sol 开始。跟着落下来的音符按琴键，键上写着简谱和音名。',
            activity: {
                kind: 'piano-rhythm',
                melody: [
                    2,
                    2,
                    3,
                    4,
                    4,
                    3,
                    2,
                    1,
                    0,
                    0,
                    1,
                    2,
                    2,
                    1,
                    1
                ],
                caption: '弹出《欢乐颂》'
            }
        },
        {
            id: 'mus-twinkle',
            name: '弹《小星星》',
            icon: '⭐',
            lesson: '《小星星》的旋律是 do do sol sol la la sol，fa fa mi mi re re do。前一半往上，后一半往下回到 do。',
            activity: {
                kind: 'piano-rhythm',
                melody: [
                    0,
                    0,
                    4,
                    4,
                    5,
                    5,
                    4,
                    3,
                    3,
                    2,
                    2,
                    1,
                    1,
                    0
                ],
                caption: '弹出《小星星》'
            }
        }
    ],
    sea: [
        {
            id: 'sea-square',
            name: '航向：绕方形一圈',
            icon: '⛵',
            lesson: '航向是从正北顺时针量的角度：东 90°，南 180°，西 270°，北 0°。依次朝东、南、西、北各开一段，就绕了一个方形回到起点。',
            activity: {
                kind: 'lighthouse-sail',
                legs: [
                    90,
                    180,
                    270,
                    0
                ],
                caption: '依次驶向四个浮标'
            }
        },
        {
            id: 'sea-back',
            name: '返航的方向',
            icon: '↩',
            lesson: '去的时候航向是 60°，要原路返回，航向就是 60° + 180° = 240°。反方向的航向总是差 180°。',
            activity: {
                kind: 'lighthouse-sail',
                legs: [
                    60,
                    240
                ],
                caption: '先驶向浮标，再原路返航'
            }
        },
        {
            id: 'sea-corners',
            name: '东北、东南、西南、西北',
            icon: '🧭',
            lesson: '东北是 45°，东南是 135°，西南是 225°，西北是 315°：正好在四个主方向的中间。',
            activity: {
                kind: 'lighthouse-sail',
                legs: [
                    45,
                    135,
                    225,
                    315
                ],
                caption: '依次驶向四个斜向的浮标'
            }
        }
    ]
};
