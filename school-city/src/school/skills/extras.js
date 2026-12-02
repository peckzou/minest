export const EXTRAS_SKILLS = {
    kinder: [
        {
            id: 'kin-color',
            name: '颜色：混一混',
            icon: '🎨',
            lesson: '红、黄、蓝是颜料的三原色。红 + 黄 = 橙，黄 + 蓝 = 绿，红 + 蓝 = 紫。用手指拉线，把两种颜色连到它们混出来的颜色。',
            activity: {
                kind: 'pair-connect',
                left: [
                    '红 + 黄',
                    '黄 + 蓝',
                    '红 + 蓝'
                ],
                right: [
                    '橙色',
                    '绿色',
                    '紫色'
                ],
                caption: '谁和谁混成了谁'
            }
        }
    ],
    music: [
        {
            id: 'mus-beat',
            name: '节拍与音符',
            icon: '🥁',
            lesson: '4/4 拍里以四分音符为一拍：八分音符半拍，四分音符 1 拍，二分音符 2 拍，全音符 4 拍。把每个音符拖进它的拍数里。',
            activity: {
                kind: 'drag-sort',
                mode: 'zones',
                zones: [
                    '半拍',
                    '1 拍',
                    '2 拍',
                    '4 拍'
                ],
                cards: [
                    {
                        label: '全音符',
                        zone: 3
                    },
                    {
                        label: '八分音符',
                        zone: 0
                    },
                    {
                        label: '二分音符',
                        zone: 2
                    },
                    {
                        label: '四分音符',
                        zone: 1
                    }
                ]
            }
        },
        {
            id: 'mus-pitch',
            name: '声音：响度与音高',
            icon: '🎼',
            lesson: '声波振幅越大，声音越响；每秒振动的次数（频率）越高，音调越高。调两个滑块，让声波和红色虚线重合。',
            activity: {
                kind: 'slider-match',
                shape: 'wave',
                caption: '一段声波',
                sliders: [
                    {
                        label: '响度（振幅）',
                        min: 1,
                        max: 4,
                        step: 1,
                        start: 1
                    },
                    {
                        label: '音高（频率）',
                        min: 1,
                        max: 5,
                        step: 1,
                        start: 1
                    }
                ],
                target: [
                    3,
                    3
                ]
            }
        }
    ],
    sea: [
        {
            id: 'sea-compass',
            name: '罗盘与方位',
            icon: '🧭',
            lesson: '航向用角度表示：北 0°，东 90°，南 180°，西 270°。把每个角度连到它的方向。',
            activity: {
                kind: 'pair-connect',
                left: [
                    '0°',
                    '90°',
                    '180°',
                    '270°'
                ],
                right: [
                    '北',
                    '东',
                    '南',
                    '西'
                ],
                caption: '角度与方向'
            }
        }
    ]
};
