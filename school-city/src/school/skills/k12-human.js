const trace = (glyph, caption)=>({
        kind: 'stroke-trace',
        glyph,
        caption
    });
export const K12_HUMAN_SKILLS = {
    thufx: [
        {
            id: 'thufx-write-shi',
            name: '写“十”',
            icon: '✏',
            lesson: '“十”有两笔：先写横，从左往右；再写竖，从上往下。先横后竖。沿着圆点走的方向描一描。',
            activity: trace('十', '按笔顺描“十”')
        }
    ],
    pkufx: [
        {
            id: 'pkufx-write-da',
            name: '写“大”',
            icon: '✏',
            lesson: '“大”有三笔：横、撇、捺。先写横，再写撇（向左下），最后写捺（向右下）。',
            activity: trace('大', '按笔顺描“大”')
        }
    ],
    rdfx: [
        {
            id: 'rdfx-write-ri',
            name: '写“日”',
            icon: '✏',
            lesson: '“日”有四笔：竖、横折、横、横。先写左边的竖，再写横折，然后写中间的横，最后封口写底下的横。',
            activity: trace('日', '按笔顺描“日”')
        }
    ],
    nsfx: [
        {
            id: 'nsfx-write-mu',
            name: '写“木”',
            icon: '✏',
            lesson: '“木”有四笔：横、竖、撇、捺。先横后竖，再写撇和捺。',
            activity: trace('木', '按笔顺描“木”')
        }
    ],
    tomoe: [
        {
            id: 'tomoe-write-yama',
            name: '写“山”',
            icon: '⛰',
            lesson: '“山”有三笔：先写中间的竖，再写左边的竖折，最后写右边的竖。先中间后两边。',
            activity: trace('山', '按笔顺描“山”')
        }
    ],
    bsdsx: [
        {
            id: 'bsdsx-write-tian',
            name: '写“田”',
            icon: '✏',
            lesson: '“田”有五笔：竖、横折、横、竖、横。先写外框的竖和横折，再写里面的横和竖，最后封底。先外后里，最后封口。',
            activity: trace('田', '按笔顺描“田”')
        }
    ],
    dewey: [
        {
            id: 'dewey-animals',
            name: '动物的英文名',
            icon: '🐾',
            lesson: 'cat 是猫，dog 是狗，bird 是鸟，fish 是鱼，horse 是马，pig 是猪。翻牌，把英文和中文配成一对。',
            activity: {
                kind: 'memory-flip',
                raw: true,
                caption: '翻牌配对：英文和中文',
                pairs: [
                    [
                        'cat',
                        '猫'
                    ],
                    [
                        'dog',
                        '狗'
                    ],
                    [
                        'bird',
                        '鸟'
                    ],
                    [
                        'fish',
                        '鱼'
                    ],
                    [
                        'horse',
                        '马'
                    ],
                    [
                        'pig',
                        '猪'
                    ]
                ]
            }
        }
    ],
    alsacienne: [
        {
            id: 'als-pinyin',
            name: '汉字和拼音',
            icon: '🔤',
            lesson: '山 shān，水 shuǐ，火 huǒ，木 mù，日 rì，月 yuè。拼音要标声调。翻牌，把汉字和拼音配成一对。',
            activity: {
                kind: 'memory-flip',
                raw: true,
                caption: '翻牌配对：汉字和拼音',
                pairs: [
                    [
                        '山',
                        'shān'
                    ],
                    [
                        '水',
                        'shuǐ'
                    ],
                    [
                        '火',
                        'huǒ'
                    ],
                    [
                        '木',
                        'mù'
                    ],
                    [
                        '日',
                        'rì'
                    ],
                    [
                        '月',
                        'yuè'
                    ]
                ]
            }
        }
    ],
    waldorf: [
        {
            id: 'wal-even',
            name: '找出偶数',
            icon: '🔢',
            lesson: '能被 2 整除的整数是偶数，个位是 0、2、4、6、8。数字在漂，只点偶数。',
            activity: {
                kind: 'count-tap',
                items: [
                    '1',
                    '2',
                    '3',
                    '4',
                    '5',
                    '6',
                    '7',
                    '8',
                    '9',
                    '10'
                ],
                good: [
                    1,
                    3,
                    5,
                    7,
                    9
                ],
                ask: '点一点所有的偶数'
            }
        }
    ],
    gakushuin: [
        {
            id: 'gak-prime',
            name: '找出质数',
            icon: '🔢',
            lesson: '质数是大于 1、只能被 1 和它自己整除的数：2、3、5、7、11、13。4、6、8、9、10、12 都不是。',
            activity: {
                kind: 'count-tap',
                items: [
                    '2',
                    '3',
                    '4',
                    '5',
                    '6',
                    '7',
                    '8',
                    '9',
                    '10',
                    '11',
                    '12',
                    '13'
                ],
                good: [
                    0,
                    1,
                    3,
                    5,
                    9,
                    11
                ],
                ask: '点一点所有的质数'
            }
        }
    ],
    llg: [
        {
            id: 'llg-jingyesi',
            name: '《静夜思》第一句',
            icon: '🌙',
            lesson: '唐代诗人李白的《静夜思》第一句是“床前明月光”。把词语拖进横线，拼出这句诗。',
            activity: {
                kind: 'sentence-build',
                words: [
                    '床前',
                    '明月',
                    '光'
                ],
                hint: '李白《静夜思》',
                caption: '拼出第一句'
            }
        }
    ],
    raffles: [
        {
            id: 'raf-chunxiao',
            name: '《春晓》第一句',
            icon: '🌸',
            lesson: '唐代诗人孟浩然的《春晓》第一句是“春眠不觉晓”。把词语拖进横线，拼出这句诗。',
            activity: {
                kind: 'sentence-build',
                words: [
                    '春眠',
                    '不觉',
                    '晓'
                ],
                hint: '孟浩然《春晓》',
                caption: '拼出第一句'
            }
        }
    ],
    yali: [
        {
            id: 'yali-denglou',
            name: '《登鹳雀楼》第一句',
            icon: '🏯',
            lesson: '唐代诗人王之涣的《登鹳雀楼》第一句是“白日依山尽”。把词语拖进横线，拼出这句诗。',
            activity: {
                kind: 'sentence-build',
                words: [
                    '白日',
                    '依山',
                    '尽'
                ],
                hint: '王之涣《登鹳雀楼》',
                caption: '拼出第一句'
            }
        }
    ],
    eton: [
        {
            id: 'eton-sentence',
            name: '搭一个英文句子',
            icon: '🔤',
            lesson: '英文句子的词序是：主语、谓语、其他成分，句首的字母要大写。把词拖进横线，拼出 The cat sat on the mat.',
            activity: {
                kind: 'sentence-build',
                words: [
                    'The',
                    'cat',
                    'sat',
                    'on',
                    'the',
                    'mat'
                ],
                hint: '猫坐在垫子上',
                caption: '拼出英文句子'
            }
        }
    ],
    exeter: [
        {
            id: 'exe-tints',
            name: '加白调浅色',
            icon: '🎨',
            lesson: '颜料里加白色会让颜色变浅：红 + 白 = 粉红，蓝 + 白 = 浅蓝，黄 + 白 = 浅黄。把颜料拖到轮廓上，混出右边的颜色。',
            activity: {
                kind: 'color-paint',
                caption: '加白色，调出浅色',
                regions: [
                    {
                        name: '粉红',
                        shape: 'star',
                        mix: [
                            1,
                            0,
                            0,
                            1
                        ]
                    },
                    {
                        name: '浅蓝',
                        shape: 'circle',
                        mix: [
                            0,
                            0,
                            1,
                            1
                        ]
                    },
                    {
                        name: '浅黄',
                        shape: 'square',
                        mix: [
                            0,
                            1,
                            0,
                            1
                        ]
                    }
                ]
            }
        }
    ],
    dragon: [
        {
            id: 'dragon-ratio',
            name: '比例不同，颜色不同',
            icon: '🎨',
            lesson: '混色的比例会改变颜色：红 2 份黄 1 份偏红的橙色，黄 1 份蓝 2 份偏蓝的绿色，红、黄、蓝各 1 份得到棕色。',
            activity: {
                kind: 'color-paint',
                caption: '按比例调出三种颜色',
                regions: [
                    {
                        name: '红橙',
                        shape: 'drop',
                        mix: [
                            2,
                            1,
                            0,
                            0
                        ]
                    },
                    {
                        name: '蓝绿',
                        shape: 'leaf',
                        mix: [
                            0,
                            1,
                            2,
                            0
                        ]
                    },
                    {
                        name: '棕色',
                        shape: 'square',
                        mix: [
                            1,
                            1,
                            1,
                            0
                        ]
                    }
                ]
            }
        }
    ]
};
