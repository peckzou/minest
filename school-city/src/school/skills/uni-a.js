export const UNI_A_SKILLS = {
    mit: [
        {
            id: 'mit-ohm',
            name: '电路：欧姆定律',
            icon: '🔌',
            lesson: '欧姆定律：I = U ÷ R。电阻 R 是 2 欧时，电压每升 1 伏，电流增加 0.5 安，电流对电压的图线是一条斜线。拖动滑块，让蓝色实线盖住红色虚线。',
            activity: {
                kind: 'slider-match',
                shape: 'line',
                caption: '电流 I 与电压 U 的关系（R = 2 欧）',
                sliders: [
                    {
                        label: '斜率 I÷U',
                        min: 0,
                        max: 2,
                        step: 0.1,
                        start: 1.2
                    }
                ],
                target: [
                    0.5
                ]
            }
        }
    ],
    cambridge: [
        {
            id: 'cam-newton',
            name: '抛体与牛顿定律',
            icon: '🍎',
            lesson: '炮弹出膛后只受重力，水平方向匀速、竖直方向匀减速再下落。射程 = v² × sin(2θ) ÷ g，45° 时射得最远。拉动炮尾设好角度和速度，让炮弹落进靶区。',
            activity: {
                kind: 'launch',
                g: 9.8,
                distance: 40,
                width: 6,
                maxPower: 30,
                place: '地球',
                caption: '把炮弹射进 40 米外的靶区'
            }
        }
    ],
    pku: [
        {
            id: 'pku-history',
            name: '中国历史：朝代顺序',
            icon: '📜',
            lesson: '口诀“秦汉唐宋元”：秦统一六国，之后是汉，再到唐、宋、元。把卡片拖到正确的先后位置。',
            activity: {
                kind: 'drag-sort',
                mode: 'order',
                cards: [
                    '秦',
                    '汉',
                    '唐',
                    '宋',
                    '元'
                ],
                start: [
                    3,
                    0,
                    4,
                    1,
                    2
                ],
                caption: '从早到晚'
            }
        }
    ]
};
