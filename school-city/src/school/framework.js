export const GRADE_BANDS = [
    'K-2',
    '3-5',
    '6-8',
    '9-12',
    'college'
];
export const P21_IDS = [
    'critical',
    'communication',
    'collaboration',
    'creativity',
    'information',
    'media',
    'technology',
    'life'
];
export const DOMAINS = [
    {
        id: 'math',
        zh: '数学',
        en: 'Mathematics',
        icon: '➗',
        framework: 'Common Core Math'
    },
    {
        id: 'ela',
        zh: '语言与文学',
        en: 'Language arts',
        icon: '📖',
        framework: 'Common Core ELA'
    },
    {
        id: 'science',
        zh: '科学',
        en: 'Science',
        icon: '🔬',
        framework: 'NGSS'
    },
    {
        id: 'social',
        zh: '社会研究',
        en: 'Social studies',
        icon: '🗺',
        framework: 'C3 Framework'
    },
    {
        id: 'tech',
        zh: '技术与计算',
        en: 'Technology',
        icon: '💻',
        framework: 'ISTE / CS'
    },
    {
        id: 'arts',
        zh: '艺术与音乐',
        en: 'Arts and music',
        icon: '🎨',
        framework: 'National Core Arts'
    },
    {
        id: 'life',
        zh: '生活与职业',
        en: 'Life and career',
        icon: '🧭',
        framework: 'P21 Life and Career'
    }
];
export const STRANDS = [
    {
        id: 'counting',
        domain: 'math',
        zh: '数数与基数',
        en: 'Counting'
    },
    {
        id: 'operations',
        domain: 'math',
        zh: '运算与数的性质',
        en: 'Operations'
    },
    {
        id: 'fractions',
        domain: 'math',
        zh: '分数',
        en: 'Fractions'
    },
    {
        id: 'geometry',
        domain: 'math',
        zh: '几何',
        en: 'Geometry'
    },
    {
        id: 'measurement',
        domain: 'math',
        zh: '测量与时间',
        en: 'Measurement'
    },
    {
        id: 'ratios',
        domain: 'math',
        zh: '比与比例',
        en: 'Ratios'
    },
    {
        id: 'algebra',
        domain: 'math',
        zh: '代数与函数',
        en: 'Algebra'
    },
    {
        id: 'statistics',
        domain: 'math',
        zh: '统计与概率',
        en: 'Statistics'
    },
    {
        id: 'calculus',
        domain: 'math',
        zh: '微积分',
        en: 'Calculus'
    },
    {
        id: 'foundations',
        domain: 'ela',
        zh: '识字与书写',
        en: 'Foundations'
    },
    {
        id: 'reading',
        domain: 'ela',
        zh: '阅读与诗歌',
        en: 'Reading'
    },
    {
        id: 'writing',
        domain: 'ela',
        zh: '写作',
        en: 'Writing'
    },
    {
        id: 'language',
        domain: 'ela',
        zh: '语言与词汇',
        en: 'Language'
    },
    {
        id: 'physical',
        domain: 'science',
        zh: '物质与能量',
        en: 'Physical science'
    },
    {
        id: 'life-science',
        domain: 'science',
        zh: '生命科学',
        en: 'Life science'
    },
    {
        id: 'earth-space',
        domain: 'science',
        zh: '地球与宇宙',
        en: 'Earth and space'
    },
    {
        id: 'engineering',
        domain: 'science',
        zh: '工程设计',
        en: 'Engineering'
    },
    {
        id: 'history',
        domain: 'social',
        zh: '历史',
        en: 'History'
    },
    {
        id: 'geography',
        domain: 'social',
        zh: '地理',
        en: 'Geography'
    },
    {
        id: 'economics',
        domain: 'social',
        zh: '经济',
        en: 'Economics'
    },
    {
        id: 'civics',
        domain: 'social',
        zh: '公民',
        en: 'Civics'
    },
    {
        id: 'computing',
        domain: 'tech',
        zh: '计算思维与编程',
        en: 'Computing'
    },
    {
        id: 'digital',
        domain: 'tech',
        zh: '数字素养',
        en: 'Digital literacy'
    },
    {
        id: 'music',
        domain: 'arts',
        zh: '音乐',
        en: 'Music'
    },
    {
        id: 'visual',
        domain: 'arts',
        zh: '视觉艺术',
        en: 'Visual arts'
    },
    {
        id: 'habits',
        domain: 'life',
        zh: '学习习惯与职业',
        en: 'Habits and careers'
    }
];
const LEARNING = {
    zh: '学习与创新',
    en: 'Learning and innovation'
};
const LITERACY = {
    zh: '信息、媒体与技术',
    en: 'Information, media and technology'
};
const LIFEWORK = {
    zh: '生活与职业',
    en: 'Life and career'
};
export const P21_INFO = [
    {
        id: 'critical',
        zh: '批判思维',
        en: 'Critical thinking',
        group: LEARNING
    },
    {
        id: 'communication',
        zh: '沟通表达',
        en: 'Communication',
        group: LEARNING
    },
    {
        id: 'collaboration',
        zh: '协作',
        en: 'Collaboration',
        group: LEARNING
    },
    {
        id: 'creativity',
        zh: '创造力',
        en: 'Creativity',
        group: LEARNING
    },
    {
        id: 'information',
        zh: '信息素养',
        en: 'Information literacy',
        group: LITERACY
    },
    {
        id: 'media',
        zh: '媒体素养',
        en: 'Media literacy',
        group: LITERACY
    },
    {
        id: 'technology',
        zh: '技术素养',
        en: 'Technology literacy',
        group: LITERACY
    },
    {
        id: 'life',
        zh: '生活与职业技能',
        en: 'Life and career skills',
        group: LIFEWORK
    }
];
const STRAND_P21 = {
    counting: 'critical',
    operations: 'critical',
    fractions: 'critical',
    geometry: 'critical',
    measurement: 'information',
    ratios: 'critical',
    algebra: 'critical',
    statistics: 'information',
    calculus: 'critical',
    foundations: 'communication',
    reading: 'communication',
    writing: 'communication',
    language: 'communication',
    physical: 'critical',
    'life-science': 'information',
    'earth-space': 'information',
    engineering: 'creativity',
    history: 'media',
    geography: 'information',
    economics: 'critical',
    civics: 'collaboration',
    computing: 'technology',
    digital: 'technology',
    music: 'creativity',
    visual: 'creativity',
    habits: 'life'
};
const E = '';
const ROWS = [
    [
        'kin-color',
        'visual',
        'K-2',
        E,
        1,
        E
    ],
    [
        'kinder-seed',
        'life-science',
        'K-2',
        E,
        1,
        E
    ],
    [
        'kinder-seasons',
        'earth-space',
        'K-2',
        '1-ESS1-2',
        1,
        E
    ],
    [
        'kin-triangle',
        'geometry',
        'K-2',
        'K.G.A.2',
        0,
        E
    ],
    [
        'kin-paint',
        'visual',
        'K-2',
        E,
        1,
        E
    ],
    [
        'kin-chicks',
        'counting',
        'K-2',
        'K.CC.B.5',
        0,
        E
    ],
    [
        'kin-mary',
        'music',
        'K-2',
        E,
        1,
        E
    ],
    [
        'mus-beat',
        'music',
        '3-5',
        E,
        1,
        'critical'
    ],
    [
        'mus-pitch',
        'physical',
        '6-8',
        'MS-PS4-1',
        0,
        E
    ],
    [
        'mus-ode',
        'music',
        '3-5',
        E,
        1,
        E
    ],
    [
        'mus-twinkle',
        'music',
        'K-2',
        E,
        1,
        E
    ],
    [
        'sea-compass',
        'habits',
        '3-5',
        E,
        1,
        E
    ],
    [
        'sea-square',
        'habits',
        '3-5',
        E,
        1,
        E
    ],
    [
        'sea-back',
        'habits',
        '3-5',
        E,
        1,
        E
    ],
    [
        'sea-corners',
        'habits',
        '3-5',
        E,
        1,
        E
    ],
    [
        'mit-ohm',
        'physical',
        '9-12',
        E,
        1,
        E
    ],
    [
        'mit-series',
        'physical',
        '3-5',
        '4-PS3-2',
        0,
        E
    ],
    [
        'mit-binary',
        'computing',
        '6-8',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'mit-line',
        'algebra',
        '6-8',
        '8.F.B.4',
        0,
        E
    ],
    [
        'mit-robot',
        'computing',
        '3-5',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'cam-newton',
        'physical',
        '9-12',
        'HS-PS2-1',
        0,
        E
    ],
    [
        'cam-parabola',
        'algebra',
        '9-12',
        'HSF-IF.C.7a',
        0,
        E
    ],
    [
        'cam-bubble',
        'computing',
        '6-8',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'cambridge-dna',
        'life-science',
        '9-12',
        'HS-LS1-1',
        0,
        E
    ],
    [
        'pku-history',
        'history',
        '6-8',
        'D2.His',
        1,
        E
    ],
    [
        'pku-sort',
        'computing',
        '6-8',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'pku-wave',
        'physical',
        '6-8',
        'MS-PS4-1',
        0,
        E
    ],
    [
        'har-unknown',
        'algebra',
        '6-8',
        '6.EE.B.7',
        0,
        E
    ],
    [
        'har-points',
        'algebra',
        '6-8',
        '8.EE.B.5',
        1,
        E
    ],
    [
        'har-fraction',
        'fractions',
        '3-5',
        '3.NF.A.1',
        0,
        E
    ],
    [
        'oxf-balance',
        'algebra',
        '6-8',
        '6.EE.B.7',
        0,
        E
    ],
    [
        'oxf-lever',
        'engineering',
        '6-8',
        E,
        1,
        E
    ],
    [
        'oxf-triangle',
        'geometry',
        '6-8',
        '8.G.B.6',
        0,
        E
    ],
    [
        'sta-loop',
        'computing',
        '3-5',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'sta-line',
        'algebra',
        '6-8',
        '8.F.B.4',
        0,
        E
    ],
    [
        'sta-clock',
        'measurement',
        'K-2',
        '2.MD.C.7',
        0,
        E
    ],
    [
        'stanford-sodium',
        'physical',
        '9-12',
        'HS-PS1-7',
        1,
        E
    ],
    [
        'thu-points',
        'algebra',
        '6-8',
        '8.F.B.4',
        0,
        E
    ],
    [
        'thu-robot',
        'computing',
        '3-5',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'imp-bulb',
        'physical',
        '3-5',
        '4-PS3-2',
        0,
        E
    ],
    [
        'imp-geo',
        'geometry',
        '6-8',
        '6.G.A.1',
        0,
        E
    ],
    [
        'eth-bits',
        'computing',
        '6-8',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'eth-parabola',
        'algebra',
        '9-12',
        'HSF-IF.C.7a',
        0,
        E
    ],
    [
        'eth-wave',
        'physical',
        '6-8',
        'MS-PS4-1',
        0,
        E
    ],
    [
        'cal-circuit',
        'physical',
        '6-8',
        E,
        1,
        E
    ],
    [
        'cal-galton',
        'statistics',
        '6-8',
        '7.SP.C.7',
        0,
        E
    ],
    [
        'pri-balance',
        'algebra',
        '6-8',
        '6.EE.B.7',
        0,
        E
    ],
    [
        'pri-geo',
        'geometry',
        '6-8',
        E,
        1,
        E
    ],
    [
        'ber-ascii',
        'computing',
        '9-12',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'ber-pulley',
        'engineering',
        '6-8',
        E,
        1,
        E
    ],
    [
        'ber-isosceles',
        'geometry',
        '6-8',
        '6.G.A.1',
        0,
        E
    ],
    [
        'nus-sort',
        'computing',
        '6-8',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'nus-clock',
        'measurement',
        'K-2',
        '2.MD.C.7',
        0,
        E
    ],
    [
        'ntu-bits',
        'computing',
        '6-8',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'ntu-galton',
        'statistics',
        '6-8',
        '7.SP.C.7',
        0,
        E
    ],
    [
        'tum-ascii',
        'computing',
        '9-12',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'tum-sort',
        'computing',
        '6-8',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'ucl-galton',
        'statistics',
        'college',
        E,
        1,
        E
    ],
    [
        'ucl-science-line',
        'history',
        '6-8',
        'D2.His',
        1,
        'information'
    ],
    [
        'rdfz-balance',
        'algebra',
        '6-8',
        '6.EE.B.7',
        0,
        E
    ],
    [
        'rdfz-circuit',
        'physical',
        '3-5',
        '4-PS3-2',
        0,
        E
    ],
    [
        'bj4-bar',
        'fractions',
        '3-5',
        '3.NF.A.1',
        0,
        E
    ],
    [
        'bj4-robot',
        'computing',
        '3-5',
        'ISTE 1.5',
        0,
        'critical'
    ],
    [
        'stuy-bubble',
        'computing',
        '6-8',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'stuy-pulley',
        'engineering',
        '6-8',
        E,
        1,
        E
    ],
    [
        'stuy-line',
        'algebra',
        '6-8',
        '8.F.B.4',
        0,
        E
    ],
    [
        'raf-galton',
        'statistics',
        '6-8',
        '7.SP.C.7',
        0,
        E
    ],
    [
        'raf-clock',
        'measurement',
        'K-2',
        '2.MD.C.7',
        0,
        E
    ],
    [
        'raf-chunxiao',
        'reading',
        '3-5',
        E,
        1,
        E
    ],
    [
        'llg-wave',
        'physical',
        '6-8',
        'MS-PS4-1',
        0,
        E
    ],
    [
        'llg-jingyesi',
        'reading',
        '3-5',
        E,
        1,
        E
    ],
    [
        'exe-pulley',
        'engineering',
        '6-8',
        E,
        1,
        E
    ],
    [
        'exe-bits',
        'computing',
        '6-8',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'exe-tints',
        'visual',
        '3-5',
        E,
        1,
        E
    ],
    [
        'eton-ascii',
        'computing',
        '9-12',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'eton-sentence',
        'language',
        'K-2',
        'L.1.1',
        0,
        E
    ],
    [
        'thufx-fraction',
        'fractions',
        '3-5',
        '3.NF.A.1',
        0,
        E
    ],
    [
        'thufx-clock',
        'measurement',
        '3-5',
        '3.MD.A.1',
        0,
        E
    ],
    [
        'thufx-write-shi',
        'foundations',
        'K-2',
        E,
        1,
        E
    ],
    [
        'dalton-fraction',
        'fractions',
        '3-5',
        '3.NF.A.1',
        0,
        E
    ],
    [
        'dalton-balance',
        'measurement',
        'K-2',
        'K.MD.A.2',
        0,
        E
    ],
    [
        'tomoe-bits',
        'computing',
        '3-5',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'tomoe-write-yama',
        'foundations',
        'K-2',
        E,
        1,
        E
    ],
    [
        'kyoto-cell',
        'life-science',
        '6-8',
        'MS-LS1-2',
        0,
        E
    ],
    [
        'jhu-heart',
        'life-science',
        '6-8',
        E,
        1,
        E
    ],
    [
        'edinburgh-earth',
        'earth-space',
        '6-8',
        E,
        1,
        E
    ],
    [
        'yale-water',
        'physical',
        '6-8',
        E,
        1,
        E
    ],
    [
        'yale-world-line',
        'history',
        '6-8',
        'D2.His',
        1,
        E
    ],
    [
        'umich-carbonic',
        'physical',
        '9-12',
        E,
        1,
        E
    ],
    [
        'umich-mars-shot',
        'physical',
        '9-12',
        'HS-PS2-1',
        0,
        E
    ],
    [
        'chicago-ecoli',
        'life-science',
        '9-12',
        E,
        1,
        E
    ],
    [
        'chicago-demand-up',
        'economics',
        '9-12',
        'D2.Eco',
        1,
        E
    ],
    [
        'columbia-methane',
        'physical',
        '9-12',
        'HS-PS1-7',
        1,
        E
    ],
    [
        'columbia-supply-down',
        'economics',
        '9-12',
        'D2.Eco',
        1,
        E
    ],
    [
        'epfl-haber',
        'physical',
        '9-12',
        'HS-PS1-7',
        1,
        E
    ],
    [
        'epfl-peroxide',
        'physical',
        '9-12',
        'HS-PS1-7',
        1,
        E
    ],
    [
        'mcgill-neutral',
        'physical',
        '9-12',
        E,
        1,
        E
    ],
    [
        'mcgill-moon',
        'earth-space',
        '6-8',
        'MS-ESS1-1',
        0,
        E
    ],
    [
        'toronto-liver',
        'life-science',
        '6-8',
        E,
        1,
        E
    ],
    [
        'toronto-continents',
        'geography',
        '3-5',
        'D2.Geo',
        1,
        E
    ],
    [
        'cornell-meadow',
        'life-science',
        '3-5',
        '5-LS2-1',
        0,
        E
    ],
    [
        'sydney-krill',
        'life-science',
        '6-8',
        E,
        1,
        E
    ],
    [
        'sydney-capitals',
        'geography',
        '3-5',
        'D2.Geo',
        1,
        E
    ],
    [
        'tokyo-grid',
        'engineering',
        '9-12',
        E,
        1,
        E
    ],
    [
        'tokyo-world-cities',
        'geography',
        '3-5',
        'D2.Geo',
        1,
        E
    ],
    [
        'melbourne-dna',
        'life-science',
        '9-12',
        'HS-LS1-1',
        0,
        E
    ],
    [
        'melbourne-grid',
        'engineering',
        '9-12',
        E,
        1,
        E
    ],
    [
        'melbourne-symbols',
        'physical',
        '6-8',
        E,
        1,
        E
    ],
    [
        'upenn-mrna',
        'life-science',
        'college',
        'HS-LS1-1',
        1,
        E
    ],
    [
        'upenn-both-up',
        'economics',
        '9-12',
        'D2.Eco',
        1,
        E
    ],
    [
        'snu-kepler',
        'earth-space',
        '9-12',
        'HS-ESS1-4',
        0,
        E
    ],
    [
        'psl-kepler',
        'earth-space',
        '9-12',
        'HS-ESS1-4',
        0,
        E
    ],
    [
        'kaisei-winter',
        'earth-space',
        '6-8',
        'MS-ESS1-1',
        0,
        E
    ],
    [
        'alsacienne-summer',
        'earth-space',
        '6-8',
        'MS-ESS1-1',
        0,
        E
    ],
    [
        'als-pinyin',
        'foundations',
        'K-2',
        E,
        1,
        E
    ],
    [
        'harrow-lastquarter',
        'earth-space',
        '6-8',
        'MS-ESS1-1',
        0,
        E
    ],
    [
        'dragon-butterfly',
        'life-science',
        '3-5',
        '3-LS1-1',
        0,
        E
    ],
    [
        'dragon-ratio',
        'ratios',
        '6-8',
        '6.RP.A.1',
        0,
        E
    ],
    [
        'waldorf-dough',
        'life-science',
        '3-5',
        E,
        1,
        E
    ],
    [
        'wal-even',
        'operations',
        'K-2',
        '2.OA.C.3',
        0,
        E
    ],
    [
        'dewey-pond',
        'life-science',
        '3-5',
        '5-LS2-1',
        0,
        E
    ],
    [
        'dewey-sunwind',
        'engineering',
        '6-8',
        E,
        1,
        E
    ],
    [
        'dewey-animals',
        'language',
        'K-2',
        'L.K.4',
        0,
        E
    ],
    [
        'gakushuin-bean',
        'life-science',
        'K-2',
        E,
        1,
        E
    ],
    [
        'gak-prime',
        'operations',
        '3-5',
        '4.OA.B.4',
        0,
        E
    ],
    [
        'summerhill-green',
        'visual',
        'K-2',
        E,
        1,
        E
    ],
    [
        'duke-oxygen',
        'life-science',
        '6-8',
        E,
        1,
        E
    ],
    [
        'nw-us-timeline',
        'history',
        '6-8',
        'D2.His',
        1,
        E
    ],
    [
        'cmu-binary',
        'computing',
        '6-8',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'cmu-sort',
        'computing',
        '6-8',
        'ISTE 1.5',
        0,
        E
    ],
    [
        'brown-line',
        'algebra',
        '6-8',
        '8.F.B.4',
        0,
        E
    ],
    [
        'dart-computing',
        'history',
        '9-12',
        'D2.His',
        1,
        'technology'
    ],
    [
        'rice-moon-shot',
        'physical',
        '9-12',
        'HS-PS2-1',
        0,
        E
    ],
    [
        'vandy-buns',
        'music',
        'K-2',
        E,
        1,
        E
    ],
    [
        'andover-rust',
        'physical',
        '9-12',
        'HS-PS1-7',
        1,
        E
    ],
    [
        'blatin-revolution',
        'history',
        '6-8',
        'D2.His',
        1,
        E
    ],
    [
        'tj-circuit',
        'physical',
        '3-5',
        '4-PS3-2',
        0,
        E
    ],
    [
        'bxsci-triangle',
        'geometry',
        '6-8',
        '6.G.A.1',
        0,
        E
    ],
    [
        'lowell-sea-breeze',
        'earth-space',
        '3-5',
        E,
        1,
        E
    ],
    [
        'lakeside-seattle',
        'earth-space',
        '3-5',
        E,
        1,
        E
    ],
    [
        'mather-apples',
        'counting',
        'K-2',
        'K.CC.B.5',
        0,
        E
    ],
    [
        'parker-seasons',
        'earth-space',
        'K-2',
        '1-ESS1-2',
        1,
        E
    ],
    [
        'lrsh-paint',
        'visual',
        'K-2',
        E,
        1,
        E
    ],
    [
        'ethical-bar',
        'fractions',
        '3-5',
        '3.NF.A.1',
        0,
        E
    ],
    [
        'hunter-clock',
        'measurement',
        '3-5',
        '3.MD.A.1',
        0,
        E
    ],
    [
        'gfs-flower',
        'life-science',
        'K-2',
        E,
        1,
        E
    ],
    [
        'mit-tangent',
        'calculus',
        'college',
        E,
        1,
        E
    ],
    [
        'stanford-vertex',
        'calculus',
        'college',
        E,
        1,
        E
    ],
    [
        'caltech-derivative',
        'calculus',
        'college',
        E,
        1,
        E
    ],
    [
        'princeton-integral',
        'calculus',
        'college',
        E,
        1,
        E
    ],
    [
        'tsinghua-rate',
        'calculus',
        '6-8',
        '8.F.B.4',
        0,
        E
    ],
    [
        'imp-best-angle',
        'calculus',
        '9-12',
        E,
        1,
        E
    ],
    [
        'oxf-thesis',
        'writing',
        '9-12',
        'W.9-10.1',
        1,
        E
    ],
    [
        'har-topic',
        'writing',
        '6-8',
        E,
        1,
        E
    ],
    [
        'yale-transition',
        'writing',
        'college',
        E,
        1,
        E
    ],
    [
        'col-claim-evidence',
        'writing',
        'college',
        E,
        1,
        'critical'
    ],
    [
        'chi-essay-order',
        'writing',
        'college',
        E,
        1,
        E
    ],
    [
        'exe-fact-opinion',
        'writing',
        '6-8',
        E,
        1,
        'critical'
    ],
    [
        'upenn-founding',
        'civics',
        '9-12',
        'D2.Civ',
        1,
        E
    ],
    [
        'chicago-branches',
        'civics',
        'college',
        'D2.Civ',
        1,
        E
    ],
    [
        'cornell-powers',
        'civics',
        'college',
        'D2.Civ',
        1,
        E
    ],
    [
        'columbia-amend',
        'civics',
        'college',
        'D2.Civ',
        1,
        E
    ],
    [
        'dart-rights-duties',
        'civics',
        '6-8',
        'D2.Civ',
        1,
        E
    ],
    [
        'toronto-orgs',
        'civics',
        'college',
        'D2.Civ',
        1,
        E
    ],
    [
        'cmu-password',
        'digital',
        '6-8',
        E,
        1,
        E
    ],
    [
        'brown-phishing',
        'digital',
        '9-12',
        E,
        1,
        'media'
    ],
    [
        'eth-protocol',
        'digital',
        'college',
        E,
        1,
        E
    ],
    [
        'tum-swaps',
        'digital',
        'college',
        E,
        1,
        E
    ],
    [
        'ntu-ascii-nine',
        'digital',
        'college',
        E,
        1,
        E
    ],
    [
        'nus-suspicious-mail',
        'digital',
        'college',
        E,
        1,
        'information'
    ],
    [
        'stanford-team-roles',
        'habits',
        'college',
        E,
        1,
        'collaboration'
    ],
    [
        'nw-project-steps',
        'habits',
        'college',
        E,
        1,
        'collaboration'
    ],
    [
        'yale-peer-feedback',
        'habits',
        '9-12',
        E,
        1,
        'collaboration'
    ],
    [
        'duke-priority',
        'habits',
        'college',
        E,
        1,
        E
    ],
    [
        'rice-milestones',
        'habits',
        'college',
        E,
        1,
        E
    ],
    [
        'vandy-pdca',
        'habits',
        '9-12',
        E,
        1,
        E
    ],
    [
        'cam-music-terms',
        'music',
        'college',
        E,
        1,
        E
    ],
    [
        'psl-tertiary',
        'visual',
        'college',
        E,
        1,
        E
    ],
    [
        'kyoto-alumina',
        'physical',
        'college',
        E,
        1,
        E
    ],
    [
        'edi-magnesium',
        'physical',
        'college',
        E,
        1,
        E
    ],
    [
        'sum-ladybugs',
        'counting',
        'K-2',
        'K.CC.B.5',
        1,
        E
    ],
    [
        'hunter-times',
        'operations',
        '3-5',
        E,
        1,
        E
    ],
    [
        'ethical-equal-ratio',
        'ratios',
        '6-8',
        '6.RP.A.3',
        1,
        E
    ],
    [
        'bxsci-ratio-half',
        'ratios',
        '6-8',
        '6.RP.A.3',
        1,
        E
    ],
    [
        'lowell-figures',
        'reading',
        '6-8',
        E,
        1,
        E
    ],
    [
        'parker-opposites',
        'language',
        '3-5',
        E,
        1,
        E
    ]
];
const DOMAIN_OF = Object.fromEntries(STRANDS.map((s)=>[
        s.id,
        s.domain
    ]));
export const FRAMEWORK = ROWS.map(([skillId, strand, gradeBand, standard, approx, p21])=>({
        skillId,
        domain: DOMAIN_OF[strand],
        strand,
        gradeBand,
        p21: p21 || STRAND_P21[strand],
        ...standard ? {
            standard
        } : {},
        approx: approx === 1
    }));
const BY_SKILL = new Map(FRAMEWORK.map((e)=>[
        e.skillId,
        e
    ]));
export const frameworkOf = (skillId)=>BY_SKILL.get(skillId);
export const strandEntries = (strand)=>FRAMEWORK.filter((e)=>e.strand === strand);
export const shelf = (gradeBand, strand)=>FRAMEWORK.filter((e)=>e.gradeBand === gradeBand && e.strand === strand);
export const strandInfo = (strand)=>STRANDS.find((s)=>s.id === strand);
export const domainInfo = (domain)=>DOMAINS.find((d)=>d.id === domain);
export const p21Info = (p21)=>P21_INFO.find((p)=>p.id === p21);
