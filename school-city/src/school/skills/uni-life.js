export const UNI_LIFE_SKILLS = {
    kyoto: [
        {
            id: 'kyoto-cell',
            name: '植物细胞：四个部分',
            icon: '🔬',
            lesson: '植物细胞外面有细胞壁，里面有控制生命活动的细胞核、储存水分的大液泡，还有进行光合作用的叶绿体。把名字贴到对的地方。',
            activity: {
                kind: 'label-drag',
                diagram: 'plant-cell',
                caption: '给植物细胞贴上名字',
                spots: [
                    {
                        name: '细胞壁',
                        x: 0.07,
                        y: 0.5
                    },
                    {
                        name: '细胞核',
                        x: 0.33,
                        y: 0.4
                    },
                    {
                        name: '液泡',
                        x: 0.68,
                        y: 0.55
                    },
                    {
                        name: '叶绿体',
                        x: 0.5,
                        y: 0.8
                    }
                ]
            }
        }
    ],
    jhu: [
        {
            id: 'jhu-heart',
            name: '心脏：四个腔',
            icon: '❤',
            lesson: '心脏有四个腔：上面两个心房接收血液，下面两个心室把血泵出去。图是面对面画的，所以人体的右侧在画面左边。左心室的壁最厚，把血送到全身。',
            activity: {
                kind: 'label-drag',
                diagram: 'heart',
                caption: '给心脏的四个腔贴名字',
                spots: [
                    {
                        name: '右心房',
                        x: 0.3,
                        y: 0.36
                    },
                    {
                        name: '右心室',
                        x: 0.34,
                        y: 0.66
                    },
                    {
                        name: '左心房',
                        x: 0.7,
                        y: 0.36
                    },
                    {
                        name: '左心室',
                        x: 0.66,
                        y: 0.66
                    }
                ]
            }
        }
    ],
    edinburgh: [
        {
            id: 'edinburgh-earth',
            name: '地球的四层',
            icon: '🌍',
            lesson: '地球由外向内是地壳、地幔、外核和内核。外核是液态的；内核虽然最热，但压力极大，是固态的。',
            activity: {
                kind: 'label-drag',
                diagram: 'earth-layers',
                caption: '给地球的四层贴名字',
                spots: [
                    {
                        name: '地壳',
                        x: 0.8,
                        y: 0.2
                    },
                    {
                        name: '地幔',
                        x: 0.27,
                        y: 0.73
                    },
                    {
                        name: '外核',
                        x: 0.63,
                        y: 0.63
                    },
                    {
                        name: '内核',
                        x: 0.5,
                        y: 0.5
                    }
                ]
            }
        }
    ],
    yale: [
        {
            id: 'yale-water',
            name: '合成水',
            icon: '💧',
            lesson: '两个氢原子结合成氢分子 H₂，氢分子再和氧原子结合，就生成了水 H₂O。氦是稳定的气体，几乎不和别的原子结合。',
            activity: {
                kind: 'element-merge',
                items: [
                    'H',
                    'H',
                    'O',
                    'He'
                ],
                goal: 'H2O',
                caption: '把原子拖到一起，做出水',
                recipes: [
                    [
                        'H',
                        'H',
                        'H2'
                    ],
                    [
                        'H2',
                        'O',
                        'H2O'
                    ]
                ]
            }
        }
    ],
    umich: [
        {
            id: 'umich-carbonic',
            name: '碳酸：汽水里的酸',
            icon: '🥤',
            lesson: '碳和氧结合成一氧化碳，再加一个氧是二氧化碳。二氧化碳溶在水里，一小部分变成碳酸 H₂CO₃，汽水的酸味和它有关。',
            activity: {
                kind: 'element-merge',
                items: [
                    'C',
                    'O',
                    'O',
                    'O',
                    'H',
                    'H'
                ],
                goal: 'H2CO3',
                caption: '一步一步做出碳酸',
                recipes: [
                    [
                        'H',
                        'H',
                        'H2'
                    ],
                    [
                        'C',
                        'O',
                        'CO'
                    ],
                    [
                        'CO',
                        'O',
                        'CO2'
                    ],
                    [
                        'H2',
                        'O',
                        'H2O'
                    ],
                    [
                        'CO2',
                        'H2O',
                        'H2CO3'
                    ]
                ]
            }
        }
    ],
    chicago: [
        {
            id: 'chicago-ecoli',
            name: '细菌：最爱的温度',
            icon: '🧫',
            lesson: '大肠杆菌在人体的温度（约 37 摄氏度）繁殖最快，太冷长得慢，太热会停止生长。把温度和养分调到它最喜欢的样子。',
            activity: {
                kind: 'grow-sim',
                thing: 'bacteria',
                caption: '让培养皿里的细菌长得最快',
                start: [
                    0,
                    0
                ],
                knobs: [
                    {
                        name: '温度',
                        levels: [
                            '4℃',
                            '20℃',
                            '37℃',
                            '50℃'
                        ],
                        ideal: 2
                    },
                    {
                        name: '养分',
                        levels: [
                            '没有',
                            '一点',
                            '充足'
                        ],
                        ideal: 2
                    }
                ]
            }
        }
    ],
    columbia: [
        {
            id: 'columbia-methane',
            name: '配平：甲烷燃烧',
            icon: '🔥',
            lesson: '甲烷 CH₄ 在氧气里燃烧生成二氧化碳和水。化学反应前后原子的种类和个数不变，所以要在前面加数字配平。',
            activity: {
                kind: 'atom-balance',
                max: 4,
                caption: '配平：CH₄ + O₂ → CO₂ + H₂O',
                answer: [
                    1,
                    2,
                    1,
                    2
                ],
                reactants: [
                    {
                        f: 'CH4',
                        atoms: {
                            C: 1,
                            H: 4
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
                        f: 'CO2',
                        atoms: {
                            C: 1,
                            O: 2
                        }
                    },
                    {
                        f: 'H2O',
                        atoms: {
                            H: 2,
                            O: 1
                        }
                    }
                ]
            }
        }
    ],
    epfl: [
        {
            id: 'epfl-haber',
            name: '配平：合成氨',
            icon: '🧪',
            lesson: '氮气和氢气在高温高压下合成氨，这是哈伯发明的方法，今天的化肥就靠它。一个氮分子要 3 个氢分子。',
            activity: {
                kind: 'atom-balance',
                max: 4,
                caption: '配平：N₂ + H₂ → NH₃',
                answer: [
                    1,
                    3,
                    2
                ],
                reactants: [
                    {
                        f: 'N2',
                        atoms: {
                            N: 2
                        }
                    },
                    {
                        f: 'H2',
                        atoms: {
                            H: 2
                        }
                    }
                ],
                products: [
                    {
                        f: 'NH3',
                        atoms: {
                            N: 1,
                            H: 3
                        }
                    }
                ]
            }
        },
        {
            id: 'epfl-peroxide',
            name: '配平：双氧水分解',
            icon: '🫧',
            lesson: '双氧水 H₂O₂ 分解成水和氧气，伤口上的双氧水冒出的泡泡就是氧气。',
            activity: {
                kind: 'atom-balance',
                max: 4,
                caption: '配平：H₂O₂ → H₂O + O₂',
                answer: [
                    2,
                    2,
                    1
                ],
                reactants: [
                    {
                        f: 'H2O2',
                        atoms: {
                            H: 2,
                            O: 2
                        }
                    }
                ],
                products: [
                    {
                        f: 'H2O',
                        atoms: {
                            H: 2,
                            O: 1
                        }
                    },
                    {
                        f: 'O2',
                        atoms: {
                            O: 2
                        }
                    }
                ]
            }
        }
    ],
    stanford: [
        {
            id: 'stanford-sodium',
            name: '配平：钠遇水',
            icon: '💥',
            lesson: '钠放进水里会剧烈反应，生成氢氧化钠和氢气。两个钠原子换出两个氢原子，凑成一个氢分子。',
            activity: {
                kind: 'atom-balance',
                max: 4,
                caption: '配平：Na + H₂O → NaOH + H₂',
                answer: [
                    2,
                    2,
                    2,
                    1
                ],
                reactants: [
                    {
                        f: 'Na',
                        atoms: {
                            Na: 1
                        }
                    },
                    {
                        f: 'H2O',
                        atoms: {
                            H: 2,
                            O: 1
                        }
                    }
                ],
                products: [
                    {
                        f: 'NaOH',
                        atoms: {
                            Na: 1,
                            O: 1,
                            H: 1
                        }
                    },
                    {
                        f: 'H2',
                        atoms: {
                            H: 2
                        }
                    }
                ]
            }
        }
    ],
    hku: [
        {
            id: 'hku-lung',
            name: '呼吸：气体交换',
            icon: '🫁',
            lesson: '我们吸进空气，像两只海绵的器官里有很多小气囊，把氧气送进血液，再把二氧化碳带出来。带着氧气的血，由一个会跳动的器官泵往全身。',
            activity: {
                kind: 'anatomy-tap',
                ask: '先点氧气进入血液的地方，再点把血液泵向全身的器官',
                path: [
                    'lungs',
                    'heart'
                ]
            }
        },
        {
            id: 'hku-titrate',
            name: '酸碱中和',
            icon: '⚗',
            lesson: '酸和碱会互相中和，生成盐和水。碱加得太少，溶液还是酸性；加得太多，就变成碱性。通用指示剂在中性时是绿色。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'mixer',
                        mode: 'titrate',
                        acid: 4,
                        caption: '滴入碱，让颜色变成绿色（中性）'
                    },
                    {
                        kind: 'mixer',
                        mode: 'titrate',
                        acid: 7,
                        caption: '换一杯更浓的酸，再让颜色变成绿色'
                    }
                ]
            }
        }
    ],
    mcgill: [
        {
            id: 'mcgill-neutral',
            name: '中和滴定',
            icon: '🧫',
            lesson: '滴定时一滴一滴地加，过了头溶液就变成碱性。指示剂变绿的那一滴，是酸刚好被中和的时候。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'mixer',
                        mode: 'titrate',
                        acid: 6,
                        caption: '一滴一滴地加，不多不少'
                    },
                    {
                        kind: 'mixer',
                        mode: 'titrate',
                        acid: 3,
                        caption: '换一杯酸，再一滴一滴地加'
                    }
                ]
            }
        },
        {
            id: 'mcgill-moon',
            name: '上弦月在哪里',
            icon: '🌓',
            lesson: '月亮绕着地球转，太阳照亮它朝向太阳的一半。我们看到的亮面多少，取决于太阳、地球、月亮三者的夹角。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'orbit-sim',
                        mode: 'moon',
                        target: 90,
                        start: 0,
                        caption: '先把月亮拖到上弦月的位置（恰好看到亮的一半，傍晚在南方）'
                    },
                    {
                        kind: 'orbit-sim',
                        mode: 'moon',
                        target: 180,
                        start: 90,
                        caption: '约一周后，月亮拖到满月的位置'
                    }
                ]
            }
        }
    ],
    fudan: [
        {
            id: 'fudan-gut',
            name: '消化：吸收营养',
            icon: '🥗',
            lesson: '食物先在一个口袋状的器官里被磨碎，接着进入一段又细又长的肠管，被分解成很小的分子，通过管壁上的绒毛进入血液。',
            activity: {
                kind: 'anatomy-tap',
                ask: '先点把食物磨碎的口袋状器官，再点吸收营养的主要地方',
                path: [
                    'stomach',
                    'small-intestine'
                ]
            }
        }
    ],
    sjtu: [
        {
            id: 'sjtu-digest',
            name: '食物的旅行',
            icon: '🍎',
            lesson: '食物从口进入，经过食管到胃，再到小肠，最后没被吸收的残渣进入大肠。',
            activity: {
                kind: 'anatomy-tap',
                ask: '从胃开始，依次点出食物走过的器官',
                path: [
                    'stomach',
                    'small-intestine',
                    'large-intestine'
                ]
            }
        }
    ],
    toronto: [
        {
            id: 'toronto-liver',
            name: '肝脏在哪里',
            icon: '🩺',
            lesson: '人体最大的消化腺会产生胆汁帮助消化脂肪，也能把血液里的有害物质变成无害的。它在身体的右上腹，旁边是磨碎食物的口袋状器官。',
            activity: {
                kind: 'anatomy-tap',
                ask: '先点最大的消化腺，再点它旁边把食物磨碎的口袋状器官',
                path: [
                    'liver',
                    'stomach'
                ]
            }
        }
    ],
    cuhk: [
        {
            id: 'cuhk-circulation',
            name: '血液的两个圈',
            icon: '🩸',
            lesson: '血液走两个圈：从右心室出发经过肺，回到左心房（肺循环）；再从左心室出发走遍全身，回到右心房（体循环）。按顺序点出来。',
            activity: {
                kind: 'cycle-order',
                stages: [
                    '右心室',
                    '肺',
                    '左心房',
                    '左心室',
                    '全身',
                    '右心房'
                ],
                caption: '点一点：血液下一站去哪里？'
            }
        }
    ],
    cornell: [
        {
            id: 'cornell-meadow',
            name: '草地的食物网',
            icon: '🦅',
            lesson: '能量从被吃的生物流向吃它的生物，所以箭头从被吃的指向吃它的。草是生产者，其他都是消费者。',
            activity: {
                kind: 'food-web',
                caption: '画出草地上能量的方向',
                nodes: [
                    {
                        name: '草',
                        icon: '🌿',
                        x: 0.5,
                        y: 1
                    },
                    {
                        name: '兔',
                        icon: '🐇',
                        x: 0.05,
                        y: 0.6
                    },
                    {
                        name: '蝗虫',
                        icon: '🦗',
                        x: 0.95,
                        y: 0.7
                    },
                    {
                        name: '青蛙',
                        icon: '🐸',
                        x: 0.95,
                        y: 0.2
                    },
                    {
                        name: '蛇',
                        icon: '🐍',
                        x: 0.62,
                        y: 0.15
                    },
                    {
                        name: '鹰',
                        icon: '🦅',
                        x: 0.3,
                        y: 0
                    }
                ],
                edges: [
                    [
                        0,
                        1
                    ],
                    [
                        0,
                        2
                    ],
                    [
                        2,
                        3
                    ],
                    [
                        3,
                        4
                    ],
                    [
                        4,
                        5
                    ],
                    [
                        1,
                        5
                    ]
                ]
            }
        }
    ],
    sydney: [
        {
            id: 'sydney-krill',
            name: '南极的食物网',
            icon: '🐧',
            lesson: '南极海里的浮游植物被磷虾吃掉，磷虾又是企鹅、海豹和须鲸的食物。豹形海豹也吃企鹅。',
            activity: {
                kind: 'food-web',
                caption: '画出南极海里能量的方向',
                nodes: [
                    {
                        name: '浮游植物',
                        icon: '🌱',
                        x: 0.5,
                        y: 1
                    },
                    {
                        name: '磷虾',
                        icon: '🦐',
                        x: 0.5,
                        y: 0.55
                    },
                    {
                        name: '企鹅',
                        icon: '🐧',
                        x: 0.05,
                        y: 0.25
                    },
                    {
                        name: '须鲸',
                        icon: '🐋',
                        x: 0.95,
                        y: 0.25
                    },
                    {
                        name: '海豹',
                        icon: '🦭',
                        x: 0.5,
                        y: 0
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
                        1,
                        3
                    ],
                    [
                        1,
                        4
                    ],
                    [
                        2,
                        4
                    ]
                ]
            }
        }
    ],
    tokyo: [
        {
            id: 'tokyo-grid',
            name: '清洁电网',
            icon: '⚡',
            lesson: '太阳能、风能和水电发电时不排放二氧化碳；煤和天然气燃烧会排放。选出发电站，让发的电刚好等于小城要用的，并且一点二氧化碳也不排。',
            activity: {
                kind: 'energy-flow',
                demand: 9,
                maxCo2: 0,
                caption: '发 9 个单位的电，不排二氧化碳',
                sources: [
                    {
                        type: 'sun',
                        out: 3
                    },
                    {
                        type: 'wind',
                        out: 2
                    },
                    {
                        type: 'hydro',
                        out: 4
                    },
                    {
                        type: 'coal',
                        out: 5
                    },
                    {
                        type: 'gas',
                        out: 3
                    }
                ]
            }
        }
    ],
    melbourne: [
        {
            id: 'melbourne-dna',
            name: '补全 DNA 链',
            icon: '🧬',
            lesson: 'DNA 是两条互相配对的链。A 只和 T 配对，G 只和 C 配对，所以知道一条链就能写出另一条。',
            activity: {
                kind: 'dna-pair',
                strand: 'GATTACA',
                hidden: [
                    1,
                    3,
                    4
                ],
                caption: '把缺的碱基配上'
            }
        },
        {
            id: 'melbourne-grid',
            name: '限排的电网',
            icon: '🔌',
            lesson: '天然气发电排的二氧化碳比煤少，风能和太阳能不排。小城要 7 个单位电，最多允许一座排放的电站。',
            activity: {
                kind: 'energy-flow',
                demand: 7,
                maxCo2: 1,
                caption: '发 7 个单位的电，最多排 1',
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
                        type: 'gas',
                        out: 4
                    },
                    {
                        type: 'coal',
                        out: 5
                    }
                ]
            }
        }
    ],
    cambridge: [
        {
            id: 'cambridge-dna',
            name: '双螺旋：碱基配对',
            icon: '🧬',
            lesson: '1953 年，沃森和克里克在剑桥发现了 DNA 的双螺旋结构。两条链靠碱基配对连在一起：A 配 T，G 配 C。',
            activity: {
                kind: 'dna-pair',
                strand: 'ATGCCA',
                hidden: [
                    0,
                    2,
                    3,
                    5
                ],
                caption: '补全另一条链'
            }
        }
    ],
    upenn: [
        {
            id: 'upenn-mrna',
            name: 'mRNA：抄写基因',
            icon: '💉',
            lesson: '细胞把 DNA 的一段抄成 mRNA。RNA 里没有 T，用 U 代替：模板链上的 A 配 U，T 配 A，G 配 C。',
            activity: {
                kind: 'dna-pair',
                strand: 'TACGGA',
                rna: true,
                hidden: [
                    1,
                    2,
                    3,
                    5
                ],
                caption: '写出新的 mRNA 链'
            }
        }
    ],
    snu: [
        {
            id: 'snu-kepler',
            name: '开普勒：远方的行星',
            icon: '🪐',
            lesson: '行星离太阳越远，绕一圈越久。公转周期的平方，正比于它到太阳距离的立方。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'orbit-sim',
                        mode: 'kepler',
                        target: 9,
                        start: 2,
                        caption: '让行星 27 年绕太阳一圈'
                    },
                    {
                        kind: 'orbit-sim',
                        mode: 'kepler',
                        target: 4,
                        start: 9,
                        caption: '再让行星 8 年绕太阳一圈'
                    }
                ]
            }
        }
    ],
    psl: [
        {
            id: 'psl-kepler',
            name: '开普勒第三定律',
            icon: '🔭',
            lesson: '周期（年）等于距离（地球的几倍）的 1.5 次方。把行星滑到合适的距离，数一数它绕了几圈。',
            activity: {
                kind: 'seq',
                stages: [
                    {
                        kind: 'orbit-sim',
                        mode: 'kepler',
                        target: 4,
                        start: 1,
                        caption: '让行星 8 年绕太阳一圈'
                    },
                    {
                        kind: 'orbit-sim',
                        mode: 'kepler',
                        target: 9,
                        start: 4,
                        caption: '再让行星 27 年绕太阳一圈'
                    }
                ]
            }
        }
    ],
    hkust: [
        {
            id: 'hkust-westerly',
            name: '风从哪里来',
            icon: '🌬',
            lesson: '风从高压吹向低压。小城西边是高压，东边是低压时，吹的是西风（从西边来的风）。',
            activity: {
                kind: 'weather-draw',
                goal: 'westerly',
                start: {
                    H: [
                        4,
                        0
                    ],
                    L: [
                        0,
                        2
                    ]
                },
                caption: '让小城吹西风'
            }
        }
    ]
};
