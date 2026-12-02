export const STRANDS_B_SKILLS = {
    upenn: [
        {
            id: 'upenn-founding',
            name: '美国建国的文件',
            icon: '📜',
            lesson: '美国建国的几份重要文件，按时间排列是：1776 年《独立宣言》；1787 年制宪会议起草并签署宪法；1791 年《权利法案》，也就是宪法前十条修正案，开始生效；1865 年第十三修正案废除奴隶制；1920 年第十九修正案赋予妇女选举权。',
            activity: {
                kind: 'timeline',
                caption: '把五份文件按时间顺序拖到轴上',
                events: [
                    {
                        name: '《独立宣言》',
                        year: '1776年'
                    },
                    {
                        name: '宪法起草并签署',
                        year: '1787年'
                    },
                    {
                        name: '《权利法案》生效',
                        year: '1791年'
                    },
                    {
                        name: '第十三修正案：废除奴隶制',
                        year: '1865年'
                    },
                    {
                        name: '第十九修正案：妇女选举权',
                        year: '1920年'
                    }
                ]
            }
        }
    ],
    chicago: [
        {
            id: 'chicago-branches',
            name: '三权分立',
            icon: '⚖',
            lesson: '美国宪法把政府的权力分给三个部门，让它们互相制衡：国会制定法律，总统和政府执行法律，法院解释法律、判断法律是否合乎宪法。把部门和它的权力连起来。',
            activity: {
                kind: 'pair-connect',
                left: [
                    '国会',
                    '总统',
                    '法院'
                ],
                right: [
                    '制定法律',
                    '执行法律',
                    '解释法律'
                ],
                caption: '每个部门掌管哪一种权力'
            }
        }
    ],
    cornell: [
        {
            id: 'cornell-powers',
            name: '联邦与州的权力',
            icon: '🏛',
            lesson: '美国是联邦制国家，权力由联邦政府和各州分享。联邦政府管宣战、造币、缔结条约、规范州际贸易这类全国性的事务；各州管发驾照、办公立学校、举行本州选举、规定结婚登记这类地方事务。把八张卡片放进对应的区域。',
            activity: {
                kind: 'drag-sort',
                mode: 'zones',
                zones: [
                    '联邦政府',
                    '州政府'
                ],
                caption: '判断每项权力属于联邦还是各州',
                cards: [
                    {
                        label: 'Declare war',
                        zone: 0
                    },
                    {
                        label: 'Coin money',
                        zone: 0
                    },
                    {
                        label: 'Make treaties',
                        zone: 0
                    },
                    {
                        label: 'Regulate trade between states',
                        zone: 0
                    },
                    {
                        label: 'Issue driver licenses',
                        zone: 1
                    },
                    {
                        label: 'Run public schools',
                        zone: 1
                    },
                    {
                        label: 'Hold state elections',
                        zone: 1
                    },
                    {
                        label: 'Set marriage license rules',
                        zone: 1
                    }
                ]
            }
        }
    ],
    columbia: [
        {
            id: 'columbia-amend',
            name: '修正案保护什么',
            icon: '🗽',
            lesson: '美国宪法的修正案保护公民的权利：第一修正案保护言论、宗教、新闻和集会自由；第四修正案禁止无理搜查和扣押；第十三修正案废除奴隶制；第十九修正案规定公民不得因性别被剥夺选举权。把修正案和内容连起来。',
            activity: {
                kind: 'pair-connect',
                caption: '每条修正案保护什么',
                left: [
                    'First Amendment',
                    'Fourth Amendment',
                    'Thirteenth Amendment',
                    'Nineteenth Amendment'
                ],
                right: [
                    '言论与宗教自由',
                    '禁止无理搜查',
                    '废除奴隶制',
                    '妇女的选举权'
                ]
            }
        }
    ],
    dartmouth: [
        {
            id: 'dart-rights-duties',
            name: '公民的权利与义务',
            icon: '🧑‍⚖️',
            lesson: '公民既享有权利，也要承担义务。权利是法律保护你可以做的事，比如言论自由、信仰自由、获得公正审判；义务是法律要求你必须做的事，比如纳税、守法、受召时担任陪审员。把七张卡片放进对应的区域。',
            activity: {
                kind: 'drag-sort',
                mode: 'zones',
                zones: [
                    '权利',
                    '义务'
                ],
                caption: '判断每一项是权利还是义务',
                cards: [
                    {
                        label: 'Speak freely',
                        zone: 0
                    },
                    {
                        label: 'Practice a religion',
                        zone: 0
                    },
                    {
                        label: 'Get a fair trial',
                        zone: 0
                    },
                    {
                        label: 'Pay taxes',
                        zone: 1
                    },
                    {
                        label: 'Obey the law',
                        zone: 1
                    },
                    {
                        label: 'Serve on a jury when called',
                        zone: 1
                    },
                    {
                        label: 'Respect the rights of others',
                        zone: 1
                    }
                ]
            }
        }
    ],
    toronto: [
        {
            id: 'toronto-orgs',
            name: '国际组织在哪里',
            icon: '🌍',
            lesson: '联合国总部设在美国纽约；非洲联盟的总部在埃塞俄比亚的亚的斯亚贝巴；东南亚国家联盟的秘书处在印度尼西亚的雅加达。在世界地图上依次点出这三座城市。',
            activity: {
                kind: 'map-pin',
                map: 'world',
                caption: '依次点出联合国、非盟、东盟总部所在的城市',
                targets: [
                    {
                        name: '联合国总部所在地',
                        lon: -74,
                        lat: 40.7,
                        tol: 6
                    },
                    {
                        name: '非洲联盟总部所在地',
                        lon: 38.7,
                        lat: 9,
                        tol: 6
                    },
                    {
                        name: '东盟秘书处所在地',
                        lon: 106.8,
                        lat: -6.2,
                        tol: 6
                    }
                ]
            }
        }
    ],
    cmu: [
        {
            id: 'cmu-password',
            name: '强密码和弱密码',
            icon: '🔑',
            lesson: '强密码又长又没有规律：几个不相关的词连在一起，或者一长串随机的字母、数字和符号。弱密码很短，或者是常见的数字、键盘上的相邻字母，别人很容易猜到。把六个密码放进对应的区域。',
            activity: {
                kind: 'drag-sort',
                mode: 'zones',
                zones: [
                    '弱密码',
                    '强密码'
                ],
                caption: '判断每个密码是强还是弱',
                cards: [
                    {
                        label: '123456',
                        zone: 0
                    },
                    {
                        label: 'qwerty',
                        zone: 0
                    },
                    {
                        label: 'password1',
                        zone: 0
                    },
                    {
                        label: 'purple-tiger-lamp-84',
                        zone: 1
                    },
                    {
                        label: 'k9#Lm2$vQx7!',
                        zone: 1
                    },
                    {
                        label: 'maple-orbit-quilt-seven',
                        zone: 1
                    }
                ]
            }
        }
    ],
    brown: [
        {
            id: 'brown-phishing',
            name: '识别钓鱼信息',
            icon: '🎣',
            lesson: '钓鱼信息假装成银行、商店或朋友，催你马上点链接、交出密码或银行卡信息，常带着恐吓或大奖。遇到这类信息先停下来，不点链接，用官方渠道核实。来自熟悉的人、内容合理又不要求你交出密码的信息通常是安全的。把六条信息放进对应的区域。',
            activity: {
                kind: 'drag-sort',
                mode: 'zones',
                zones: [
                    '钓鱼',
                    '安全'
                ],
                caption: '判断每条信息是钓鱼还是安全',
                cards: [
                    {
                        label: 'Your account is locked! Click within 1 hour',
                        zone: 0
                    },
                    {
                        label: 'You won a prize! Send your bank PIN',
                        zone: 0
                    },
                    {
                        label: 'Urgent: confirm your password at bit.ly/x1',
                        zone: 0
                    },
                    {
                        label: 'Your class meets at 9 on Monday (from your teacher)',
                        zone: 1
                    },
                    {
                        label: 'The book you borrowed is due on Friday (from the school library)',
                        zone: 1
                    },
                    {
                        label: 'Dinner is at 6, can you set the table? (from your mom)',
                        zone: 1
                    }
                ]
            }
        }
    ],
    eth: [
        {
            id: 'eth-protocol',
            name: '上网的名词',
            icon: '🌐',
            lesson: 'DNS 把人能记住的网址翻译成 IP 地址；IP 地址是设备在网络上的编号，就像门牌号；HTTPS 在浏览器和网站之间加密传输网页，窃听的人看不懂内容；Wi-Fi 是一种无线局域网。把名词和意思连起来。',
            activity: {
                kind: 'pair-connect',
                caption: '每个名词是什么意思',
                left: [
                    'DNS',
                    'IP address',
                    'HTTPS',
                    'Wi-Fi'
                ],
                right: [
                    '把网址翻译成 IP 地址',
                    '设备在网络上的编号',
                    '加密传输网页',
                    '无线局域网'
                ]
            }
        }
    ],
    tum: [
        {
            id: 'tum-swaps',
            name: '排序要交换几次',
            icon: '🔀',
            lesson: '选择排序每一轮把一根柱子换到它最后的位置，所以 n 根柱子最多只需要 n − 1 次交换。这里有 6 根柱子，最多 5 次就能排好：每次把某一根换到它该去的位置，不要来回换。',
            activity: {
                kind: 'sort-algo',
                values: [
                    25,
                    40,
                    55,
                    70,
                    85,
                    10
                ],
                rule: 'any',
                order: 'asc',
                limit: 5,
                caption: '从矮到高，只能换 5 次'
            }
        }
    ],
    ntu: [
        {
            id: 'ntu-ascii-nine',
            name: 'ASCII：数字字符 9',
            icon: '9️⃣',
            lesson: '字符 0 到 9 的 ASCII 码是 48 到 57，所以字符 9 的编码是 57 = 32 + 16 + 8 + 1。注意这是字符 9，不是数值 9。用 7 盏灯拼出 57。',
            activity: {
                kind: 'bits',
                bits: 7,
                target: 57,
                rule: 'ascii',
                caption: '用 7 位拼出字符 9'
            }
        }
    ],
    nus: [
        {
            id: 'nus-suspicious-mail',
            name: '收到可疑邮件怎么办',
            icon: '📧',
            lesson: '收到可疑邮件，正确的步骤是：先停下来，不点链接也不下载附件；再检查发件人的地址和邮件里的小错误；然后向学校或服务商举报；最后删除，先举报再删除，才不会丢掉证据。不回复、不输入密码是全程都要守的规矩。把四个步骤按顺序排好。',
            activity: {
                kind: 'drag-sort',
                mode: 'order',
                caption: '把四个步骤拖成正确的顺序',
                cards: [
                    'Stop, do not click or download',
                    'Check the sender address and typos',
                    'Report it to your school or provider',
                    'Delete it after reporting'
                ],
                start: [
                    3,
                    1,
                    0,
                    2
                ]
            }
        }
    ],
    stanford: [
        {
            id: 'stanford-team-roles',
            name: '小组里的角色',
            icon: '👥',
            lesson: '小组合作时，给每个人一个清楚的角色，大家才不会都做同一件事，也不会谁都不做。组织者让小组专心、守时；记录员写下决定和下一步；汇报员把成果讲给全班；物资员收集和保管材料。把八项工作放进对应的角色。',
            activity: {
                kind: 'drag-sort',
                mode: 'zones',
                zones: [
                    '组织者',
                    '记录员',
                    '汇报员',
                    '物资员'
                ],
                caption: '每项工作该由哪个角色来做',
                cards: [
                    {
                        label: 'Keeps the group on task',
                        zone: 0
                    },
                    {
                        label: 'Watches the clock',
                        zone: 0
                    },
                    {
                        label: 'Writes down the decisions',
                        zone: 1
                    },
                    {
                        label: 'Lists the next steps',
                        zone: 1
                    },
                    {
                        label: 'Shares the results with the class',
                        zone: 2
                    },
                    {
                        label: 'Answers questions from the audience',
                        zone: 2
                    },
                    {
                        label: 'Collects the materials',
                        zone: 3
                    },
                    {
                        label: 'Puts the supplies away',
                        zone: 3
                    }
                ]
            }
        }
    ],
    northwestern: [
        {
            id: 'nw-project-steps',
            name: '团队项目的步骤',
            icon: '🧩',
            lesson: '一个团队项目通常这样推进：先一起商定目标，让每个人都清楚要做什么；再分工，每人认领任务；然后开始做，并定期碰头检查进度；之后把各人的部分合在一起；最后展示成果，并回头总结哪里可以做得更好。',
            activity: {
                kind: 'drag-sort',
                mode: 'order',
                caption: '把五个步骤拖成项目推进的顺序',
                cards: [
                    'Agree on the goal',
                    'Divide the tasks',
                    'Work and check in',
                    'Combine the parts',
                    'Present and reflect'
                ],
                start: [
                    3,
                    0,
                    4,
                    2,
                    1
                ]
            }
        }
    ],
    yale: [
        {
            id: 'yale-peer-feedback',
            name: '给同伴有用的反馈',
            icon: '💬',
            lesson: '有用的反馈具体、友善，指出哪里好，也说清楚怎么改，对事不对人。没用的反馈只说好坏，没有理由，或者攻击人。把六句话放进对应的区域。',
            activity: {
                kind: 'drag-sort',
                mode: 'zones',
                zones: [
                    '有用的反馈',
                    '没用的反馈'
                ],
                caption: '判断每句话对同伴有没有用',
                cards: [
                    {
                        label: 'The intro is clear. Add one example in the middle',
                        zone: 0
                    },
                    {
                        label: 'Your chart is great. Make the labels bigger',
                        zone: 0
                    },
                    {
                        label: 'I got lost at step 3. Can you say why it follows step 2?',
                        zone: 0
                    },
                    {
                        label: 'This is bad',
                        zone: 1
                    },
                    {
                        label: 'You always get it wrong',
                        zone: 1
                    },
                    {
                        label: 'Whatever, it is fine',
                        zone: 1
                    }
                ]
            }
        }
    ],
    duke: [
        {
            id: 'duke-priority',
            name: '重要和紧急',
            icon: '🗂',
            lesson: '安排时间可以按两个问题来分：重要吗，紧急吗？重要又紧急的先做；重要但不紧急的要提前计划，比如长期的项目和锻炼；紧急但不重要的，比如一条聊天提醒，尽量快速处理或请别人帮忙；不重要也不紧急的，比如刷短视频，可以少做甚至不做。把八件事放进对应的区域。',
            activity: {
                kind: 'drag-sort',
                mode: 'zones',
                zones: [
                    '重要且紧急',
                    '重要不紧急',
                    '紧急不重要',
                    '不重要不紧急'
                ],
                caption: '把每件事放进它的象限',
                cards: [
                    {
                        label: 'Study for tomorrow\'s exam',
                        zone: 0
                    },
                    {
                        label: 'Hand in the report due tonight',
                        zone: 0
                    },
                    {
                        label: 'Exercise every week',
                        zone: 1
                    },
                    {
                        label: 'Plan next month\'s project',
                        zone: 1
                    },
                    {
                        label: 'Reply to a group chat ping',
                        zone: 2
                    },
                    {
                        label: 'Sign for a package at the door',
                        zone: 2
                    },
                    {
                        label: 'Scroll short videos',
                        zone: 3
                    },
                    {
                        label: 'Rearrange your desktop icons',
                        zone: 3
                    }
                ]
            }
        }
    ],
    rice: [
        {
            id: 'rice-milestones',
            name: '研究项目的里程碑',
            icon: '🚩',
            lesson: '做一个研究项目，要把大任务拆成一个个里程碑：先确定题目，再查资料，然后写提纲，接着写初稿，最后修改定稿。每个里程碑定下完成的周数，就不会到最后一周才手忙脚乱。',
            activity: {
                kind: 'timeline',
                caption: '把五个里程碑拖到时间轴上',
                events: [
                    {
                        name: '确定研究题目',
                        year: '第 1 周'
                    },
                    {
                        name: '查找资料',
                        year: '第 2 周'
                    },
                    {
                        name: '写出提纲',
                        year: '第 3 周'
                    },
                    {
                        name: '写出初稿',
                        year: '第 5 周'
                    },
                    {
                        name: '修改并定稿',
                        year: '第 7 周'
                    }
                ]
            }
        }
    ],
    vanderbilt: [
        {
            id: 'vandy-pdca',
            name: '计划、执行、检查、改进',
            icon: '🔄',
            lesson: '做事可以像转圈一样不断变好：先计划，写下目标和办法；再执行，照计划去做；然后检查，看结果和目标差多少；最后改进，把学到的用到下一圈的计划里。点一点：下一步做什么？',
            activity: {
                kind: 'cycle-order',
                stages: [
                    '计划',
                    '执行',
                    '检查',
                    '改进'
                ],
                icons: [
                    '📝',
                    '🏃',
                    '🔍',
                    '🔧'
                ],
                caption: '点一点：下一步做什么？'
            }
        }
    ],
    cambridge: [
        {
            id: 'cam-music-terms',
            name: '音乐的速度和力度',
            icon: '🎼',
            lesson: '乐谱上的意大利语术语告诉演奏者怎么演奏：Allegro 是快板，速度很快；Adagio 是柔板，速度很慢；Forte 的意思是强，要弹得响；Piano 的意思是弱，要弹得轻。把术语和意思连起来。',
            activity: {
                kind: 'pair-connect',
                caption: '每个术语是什么意思',
                left: [
                    'Allegro',
                    'Adagio',
                    'Forte',
                    'Piano'
                ],
                right: [
                    '快板',
                    '柔板',
                    '强',
                    '弱'
                ]
            }
        }
    ],
    psl: [
        {
            id: 'psl-tertiary',
            name: '三次色：相邻色相混',
            icon: '🎨',
            lesson: '色轮上，原色和旁边的二次色相混，得到三次色。黄橙是黄色加橙色，橙色由红和黄混成，所以黄橙里黄多红少，比例是 1 份红 3 份黄；黄绿是黄色加绿色，比例是 3 份黄 1 份蓝；蓝紫是蓝色加紫色，比例是 1 份红 3 份蓝。',
            activity: {
                kind: 'color-paint',
                caption: '按比例调出三种三次色',
                regions: [
                    {
                        name: '黄橙',
                        shape: 'circle',
                        mix: [
                            1,
                            3,
                            0,
                            0
                        ]
                    },
                    {
                        name: '黄绿',
                        shape: 'leaf',
                        mix: [
                            0,
                            3,
                            1,
                            0
                        ]
                    },
                    {
                        name: '蓝紫',
                        shape: 'drop',
                        mix: [
                            1,
                            0,
                            3,
                            0
                        ]
                    }
                ]
            }
        }
    ],
    kyoto: [
        {
            id: 'kyoto-alumina',
            name: '配平：铝在氧气中燃烧',
            icon: '✨',
            lesson: '铝在氧气里燃烧，生成氧化铝，发出耀眼的白光。氧化铝 Al₂O₃ 里有 2 个铝、3 个氧：4 个铝和 3 个氧气，刚好生成 2 个氧化铝，两边各有 4 个铝原子和 6 个氧原子。',
            activity: {
                kind: 'atom-balance',
                max: 4,
                caption: '配平：Al + O₂ → Al₂O₃',
                answer: [
                    4,
                    3,
                    2
                ],
                reactants: [
                    {
                        f: 'Al',
                        atoms: {
                            Al: 1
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
                        f: 'Al2O3',
                        atoms: {
                            Al: 2,
                            O: 3
                        }
                    }
                ]
            }
        }
    ],
    edinburgh: [
        {
            id: 'edi-magnesium',
            name: '配平：镁条燃烧',
            icon: '🔥',
            lesson: '镁条在空气中燃烧，发出耀眼的白光，生成白色的氧化镁。氧化镁 MgO 里镁和氧各 1 个，而氧气分子有 2 个氧原子：2 个镁和 1 个氧气，刚好生成 2 个氧化镁。',
            activity: {
                kind: 'atom-balance',
                max: 2,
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
    summerhill: [
        {
            id: 'sum-ladybugs',
            name: '数瓢虫',
            icon: '🐞',
            lesson: '数一数，一共有几只瓢虫？瓢虫、蜜蜂和蝴蝶都在飞，只点瓢虫。',
            activity: {
                kind: 'count-tap',
                items: [
                    '🐞',
                    '🐝',
                    '🐞',
                    '🦋',
                    '🐞',
                    '🐝',
                    '🦋',
                    '🐞',
                    '🐞'
                ],
                good: [
                    0,
                    2,
                    4,
                    7,
                    8
                ],
                ask: '点一点所有的瓢虫'
            }
        }
    ],
    hunter: [
        {
            id: 'hunter-times',
            name: '乘法算一算',
            icon: '✖',
            lesson: '乘法是几个相同的数相加：3 × 4 就是 4 + 4 + 4，等于 12；5 × 2 是 2 + 2 + 2 + 2 + 2，等于 10；6 × 3 等于 18。把算式和得数连起来。',
            activity: {
                kind: 'pair-connect',
                left: [
                    '3 × 4',
                    '5 × 2',
                    '6 × 3'
                ],
                right: [
                    '12',
                    '10',
                    '18'
                ],
                caption: '把算式和得数连起来'
            }
        }
    ],
    ethical: [
        {
            id: 'ethical-equal-ratio',
            name: '相等的比',
            icon: '⚖',
            lesson: '比的前项和后项同时乘或除以同一个不为零的数，比值不变，得到相等的比：1 : 2 = 4 : 8，2 : 3 = 6 : 9，3 : 4 = 9 : 12。把相等的比连起来。',
            activity: {
                kind: 'pair-connect',
                left: [
                    '1 : 2',
                    '2 : 3',
                    '3 : 4'
                ],
                right: [
                    '4 : 8',
                    '6 : 9',
                    '9 : 12'
                ],
                caption: '连出相等的比'
            }
        }
    ],
    bxsci: [
        {
            id: 'bxsci-ratio-half',
            name: '哪些比等于 1 : 2',
            icon: '🧮',
            lesson: '1 : 2 的后项是前项的 2 倍。2 : 4、3 : 6、5 : 10 的后项都是前项的 2 倍，所以和 1 : 2 相等；3 : 5、4 : 6、6 : 9 不是，因为后项不是前项的 2 倍。把六个比放进对应的区域。',
            activity: {
                kind: 'drag-sort',
                mode: 'zones',
                zones: [
                    '等于 1 : 2',
                    '不等于 1 : 2'
                ],
                caption: '判断每个比是否等于 1 : 2',
                cards: [
                    {
                        label: '2 : 4',
                        zone: 0
                    },
                    {
                        label: '3 : 6',
                        zone: 0
                    },
                    {
                        label: '5 : 10',
                        zone: 0
                    },
                    {
                        label: '3 : 5',
                        zone: 1
                    },
                    {
                        label: '4 : 6',
                        zone: 1
                    },
                    {
                        label: '6 : 9',
                        zone: 1
                    }
                ]
            }
        }
    ],
    lowell: [
        {
            id: 'lowell-figures',
            name: '比喻、拟人',
            icon: '🌙',
            lesson: '写作里常用修辞：Simile 是明喻，用 like 或 as 把两样东西作比；Metaphor 是暗喻，直接说甲是乙；Personification 是拟人，把事物写得像人一样。把名称和意思连起来。',
            activity: {
                kind: 'pair-connect',
                caption: '每种修辞是什么意思',
                left: [
                    'Simile',
                    'Metaphor',
                    'Personification'
                ],
                right: [
                    '用 like 或 as 作比较',
                    '直接说甲就是乙',
                    '把事物写得像人'
                ]
            }
        }
    ],
    parker: [
        {
            id: 'parker-opposites',
            name: '反义词配对',
            icon: '↔',
            lesson: '意思相反的词叫反义词：hot（热）和 cold（冷），big（大）和 small（小），happy（高兴）和 sad（难过）。把每个词和它的反义词连起来。',
            activity: {
                kind: 'pair-connect',
                left: [
                    'hot',
                    'big',
                    'happy'
                ],
                right: [
                    'cold',
                    'small',
                    'sad'
                ],
                caption: '连出反义词'
            }
        }
    ]
};
