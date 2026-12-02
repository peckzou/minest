const grove = (b, x, z)=>{
    for (const [dx, dz] of [
        [
            -1,
            -1
        ],
        [
            1,
            -1
        ],
        [
            -1,
            1
        ],
        [
            1,
            1
        ],
        [
            -2,
            0
        ],
        [
            2,
            0
        ]
    ])b.put('tree', x + dx, z + dz);
};
export const BUILDINGS = [
    {
        id: 'museum',
        kind: 'house',
        name: 'Museum',
        zh: '博物馆',
        mw: [
            'museum',
            'mhall',
            'gallery',
            'domehall',
            'wgallery',
            'lm_louvre',
            'lm_lincoln',
            'lm_capitol'
        ],
        how: 'Put three or more pillars against a house covering four or more squares.',
        howZh: '在占四格以上的房子墙边放三根以上的柱子。',
        needs: {
            columns: [
                4,
                99
            ],
            beside: {
                pillar: [
                    3,
                    99
                ]
            }
        },
        front: true,
        roof: 'dome',
        build (b) {
            b.house(18, 18, {
                w: 4,
                d: 2,
                floors: 2,
                color: 5
            });
            for (const x of [
                18,
                19,
                21
            ])b.put('pillar', x, 20);
            b.path(20, 20, 20, 22);
        }
    },
    {
        id: 'bank',
        kind: 'house',
        name: 'Bank',
        zh: '银行',
        mw: [
            'k_bank'
        ],
        how: 'Put two pillars against a house of one to eight squares that touches a plaza.',
        howZh: '一到八格的房子挨着广场，墙边放两根柱子。',
        needs: {
            columns: [
                1,
                8
            ],
            beside: {
                pillar: [
                    2,
                    2
                ]
            },
            floor: {
                plaza: 1
            }
        },
        front: true,
        build (b) {
            b.house(18, 19, {
                w: 3,
                d: 1,
                floors: 2,
                color: 5
            });
            b.plaza(19, 20, 19, 20).plaza(18, 21, 20, 21);
            b.put('pillar', 18, 20).put('pillar', 20, 20);
        }
    },
    {
        id: 'library',
        kind: 'house',
        name: 'Library',
        zh: '图书馆',
        mw: [
            'library',
            'adm_library',
            'books',
            'wlib',
            'shelf',
            'xbooks',
            'tr_campus'
        ],
        how: 'Put two single marble blocks, like bookends, against a house of two or more storeys covering four or more squares.',
        howZh: '在两层以上、占四格以上的房子墙边放两块单独的大理石，像书挡。',
        needs: {
            storeys: [
                2,
                99
            ],
            columns: [
                4,
                99
            ],
            beside: {
                marble: [
                    2,
                    99
                ]
            },
            singles: true
        },
        front: true,
        roof: 'lantern',
        build (b) {
            b.house(18, 18, {
                w: 3,
                d: 2,
                floors: 2,
                color: 1
            });
            b.put('marble', 17, 19).put('marble', 21, 19);
            b.path(19, 20, 19, 22);
        }
    },
    {
        id: 'cafe',
        kind: 'house',
        name: 'Café',
        zh: '咖啡馆',
        mw: [
            'c_cafe',
            'f_coffee',
            'kitchen'
        ],
        how: 'Put a market stall against a one-storey house of one to four squares that touches a plaza.',
        howZh: '一层、一到四格的房子挨着广场，墙边放一个摊位。',
        needs: {
            storeys: [
                1,
                1
            ],
            columns: [
                1,
                4
            ],
            beside: {
                stall: [
                    1,
                    1
                ]
            },
            floor: {
                plaza: 1
            }
        },
        front: true,
        build (b) {
            b.house(18, 19, {
                w: 2,
                color: 3
            });
            b.plaza(18, 20, 20, 21);
            b.put('stall', 20, 19);
        }
    },
    {
        id: 'cinema',
        kind: 'house',
        name: 'Cinema',
        zh: '电影院',
        mw: [
            'cinema',
            'arcade'
        ],
        how: 'Put two market stalls against a house of two or more storeys covering three or more squares.',
        howZh: '在两层以上、占三格以上的房子墙边放两个摊位。',
        needs: {
            storeys: [
                2,
                99
            ],
            columns: [
                3,
                99
            ],
            beside: {
                stall: [
                    2,
                    99
                ]
            }
        },
        front: true,
        roof: 'star',
        build (b) {
            b.house(18, 18, {
                w: 3,
                d: 2,
                floors: 2,
                color: 2
            });
            b.path(17, 20, 21, 20);
            b.put('stall', 17, 19).put('stall', 21, 19);
        }
    },
    {
        id: 'fire-station',
        kind: 'house',
        name: 'Fire station',
        zh: '消防站',
        mw: [
            'c_fire'
        ],
        how: 'Put a house of two storeys covering four or more squares, on a path, against one tower one or two blocks tall: its hose tower.',
        howZh: '两层、占四格以上、挨着路的房子，旁边靠一座一到两块高的塔（水带塔）。',
        needs: {
            storeys: [
                2,
                2
            ],
            columns: [
                4,
                99
            ],
            floor: {
                path: 1
            },
            towers: {
                count: [
                    1,
                    1
                ],
                height: [
                    1,
                    2
                ]
            }
        },
        front: true,
        build (b) {
            b.house(18, 18, {
                w: 3,
                d: 2,
                floors: 2,
                color: 2
            });
            b.tower(21, 19, {
                floors: 2
            });
            b.path(17, 20, 22, 20);
        }
    },
    {
        id: 'factory',
        kind: 'house',
        name: 'Factory',
        zh: '工厂',
        mw: [
            'c_factory',
            'lab',
            'labbench'
        ],
        how: 'Put two or more short towers, one or two blocks tall, against a house covering six or more squares.',
        howZh: '在占六格以上的房子墙边放两座以上一到两块高的矮塔。',
        needs: {
            columns: [
                6,
                99
            ],
            towers: {
                count: [
                    2,
                    9
                ],
                height: [
                    1,
                    2
                ]
            }
        },
        front: true,
        chimneys: true,
        build (b) {
            b.house(18, 18, {
                w: 4,
                d: 2,
                color: 7
            });
            b.tower(22, 18, {
                floors: 2
            }).tower(22, 19, {
                floors: 2
            }).tower(17, 18, {
                floors: 2
            });
        }
    },
    {
        id: 'hospital',
        kind: 'house',
        name: 'Hospital',
        zh: '医院',
        mw: [
            'c_hospital'
        ],
        how: 'Put a fountain against a house of three or more storeys covering four or more squares that touches a garden.',
        howZh: '三层以上、占四格以上的房子挨着花园，墙边放一座喷泉。',
        needs: {
            storeys: [
                3,
                4
            ],
            columns: [
                4,
                99
            ],
            beside: {
                fountain: [
                    1,
                    1
                ]
            },
            floor: {
                garden: 1
            }
        },
        front: true,
        roof: 'cross',
        white: true,
        build (b) {
            b.house(18, 18, {
                w: 3,
                d: 2,
                floors: 3,
                color: 6
            });
            b.put('fountain', 18, 20);
            b.garden(19, 20, 20, 20).garden(19, 21, 20, 21);
        }
    },
    {
        id: 'hotel',
        kind: 'house',
        name: 'Hotel',
        zh: '酒店',
        mw: [
            'c_hotel',
            'alp_inn',
            'c_apartment',
            'lm_frontenac',
            'lm_marinabay'
        ],
        how: 'Put a fountain against a house of five to seven storeys covering four or more squares.',
        howZh: '在五到七层、占四格以上的房子墙边放一座喷泉。',
        needs: {
            storeys: [
                5,
                7
            ],
            columns: [
                4,
                99
            ],
            beside: {
                fountain: [
                    1,
                    1
                ]
            }
        },
        front: true,
        roof: 'star',
        build (b) {
            b.house(18, 18, {
                w: 3,
                d: 2,
                floors: 5,
                color: 0
            });
            b.path(17, 20, 21, 20);
            b.put('fountain', 18, 20);
        }
    },
    {
        id: 'skyscraper',
        kind: 'house',
        name: 'Skyscraper',
        zh: '摩天楼',
        mw: [
            'c_office',
            'c_glass',
            'lm_empire',
            'lm_chrysler',
            'lm_taipei101',
            'lm_petronas',
            'lm_shanghai',
            'lm_burjkhalifa',
            'lm_flatiron'
        ],
        how: 'Build a house of ten or more storeys covering four or more squares.',
        howZh: '搭一栋十层以上、占四格以上的房子。',
        needs: {
            storeys: [
                10,
                99
            ],
            columns: [
                4,
                99
            ]
        },
        roof: 'antenna',
        glass: true,
        build (b) {
            b.house(19, 18, {
                w: 2,
                d: 2,
                floors: 10,
                color: 4
            });
            b.path(18, 20, 21, 20);
        },
        view: {
            yaw: 40,
            pitch: 20
        }
    },
    {
        id: 'tea-house',
        kind: 'house',
        name: 'Tea house',
        zh: '茶室',
        mw: [
            'h_japan',
            'torii',
            'bamboo',
            'lm_kinkakuji',
            'lm_fushimi',
            'y_koi'
        ],
        how: 'Put a fountain against a one-storey house of one to six squares with garden touching it.',
        howZh: '一层、一到六格的房子挨着花园，墙边放一座喷泉。',
        needs: {
            storeys: [
                1,
                1
            ],
            columns: [
                1,
                6
            ],
            beside: {
                fountain: [
                    1,
                    1
                ]
            },
            floor: {
                garden: 1
            }
        },
        front: true,
        build (b) {
            b.house(18, 18, {
                w: 3,
                d: 2,
                color: 1
            });
            b.garden(18, 20, 20, 21);
            b.garden(21, 18, 21, 19);
            b.put('fountain', 18, 20);
            b.put('tree', 22, 17);
        }
    },
    {
        id: 'aquarium',
        kind: 'house',
        name: 'Aquarium',
        zh: '水族馆',
        mw: [
            'aquarium'
        ],
        how: 'Put two fountains against a house covering four or more squares.',
        howZh: '在占四格以上的房子墙边放两座喷泉。',
        needs: {
            columns: [
                4,
                99
            ],
            beside: {
                fountain: [
                    2,
                    99
                ]
            }
        },
        front: true,
        roof: 'fish',
        build (b) {
            b.house(18, 18, {
                w: 4,
                d: 2,
                color: 4
            });
            b.put('fountain', 18, 20).put('fountain', 21, 20);
            b.path(19, 20, 20, 21);
        }
    },
    {
        id: 'station',
        kind: 'house',
        name: 'Railway station',
        zh: '火车站',
        mw: [
            't_station',
            't_rail',
            't_steam',
            't_bullet',
            't_tram',
            'lm_flinders'
        ],
        how: 'Put stairs against both ends of a house covering four or more squares, on a path: two flights or more on the ground.',
        howZh: '占四格以上的房子挨着路，两头各放一段楼梯，地面上两段以上。',
        needs: {
            columns: [
                4,
                99
            ],
            beside: {
                stairs: [
                    2,
                    99
                ]
            },
            floor: {
                path: 1
            }
        },
        front: true,
        roof: 'clock',
        build (b) {
            b.house(18, 18, {
                w: 4,
                d: 2,
                floors: 2,
                color: 3
            });
            b.path(17, 20, 22, 20);
            b.put('stairs', 17, 19, {
                rot: 1
            }).put('stairs', 22, 19, {
                rot: 3
            });
        }
    },
    {
        id: 'blue-dome',
        kind: 'house',
        name: 'Blue-domed house',
        zh: '蓝顶白屋',
        mw: [
            'gr_house',
            'gr_ochre',
            'gr_cave',
            'gr_church',
            'gr_bells',
            'h_med',
            'lm_stbasil'
        ],
        how: 'Build a one-storey house of one to four squares on top of marble, in white (the sixth colour).',
        howZh: '在大理石上面搭一栋一层、一到四格的白色房子（第六个颜色）。',
        needs: {
            storeys: [
                1,
                1
            ],
            columns: [
                1,
                4
            ],
            onMarble: 1,
            color: 5
        },
        roof: 'blue-dome',
        white: true,
        build (b) {
            b.fill('marble', 18, 18, 20, 19);
            b.house(18, 18, {
                w: 2,
                d: 1,
                color: 5
            });
        }
    },
    {
        id: 'pagoda',
        kind: 'tower',
        name: 'Pagoda',
        zh: '宝塔',
        mw: [
            'pagoda',
            'lm_heaven',
            'lm_yellowcrane',
            'lm_himeji',
            'lm_watarun',
            'lm_gyeongbok'
        ],
        how: 'Build a tower four or more blocks tall with nothing against it and six or more trees within two squares.',
        howZh: '搭一座四块以上高、四面不挨别的东西的塔，两格以内种六棵以上的树。',
        build (b) {
            b.tower(20, 19, {
                floors: 5
            });
            grove(b, 20, 19);
        }
    },
    {
        id: 'pyramid',
        kind: 'marble',
        name: 'Pyramid',
        zh: '金字塔',
        mw: [
            'pyramid',
            'lm_giza',
            'lm_chichenitza',
            'lm_teotihuacan'
        ],
        how: 'Pile marble in squares, each one square smaller all round than the one below: five by five, three by three, and one on top.',
        howZh: '用大理石一层层往里收：五乘五、三乘三，顶上再放一块。',
        build (b) {
            b.fill('marble', 17, 17, 21, 21);
            b.fill('marble', 18, 18, 20, 20);
            b.put('marble', 19, 19);
        }
    }
];
export const BUILDING = new Map(BUILDINGS.map((x)=>[
        x.id,
        x
    ]));
export const NATIVE = {
    lighthouse: 'lighthouse',
    windmill: 'mill-house',
    gr_mill: 'mill-house',
    lm_windmill: 'mill-house',
    barn: 'barn',
    alp_barn: 'barn',
    farm: 'barn',
    h_farm: 'barn',
    temple: 'temple',
    lm_parthenon: 'temple',
    lm_pantheon: 'temple',
    ruins: 'temple',
    observatory: 'observatory',
    fcastle: 'keep',
    lm_edinburgh: 'keep',
    lm_neuschwanstein: 'keep',
    stage: 'theatre',
    lm_colosseum: 'theatre',
    market: 'shop',
    c_market: 'shop',
    c_shops: 'shop',
    k_store: 'shop',
    c_town: 'row-house',
    house: 'townhouse',
    h_family: 'townhouse',
    h_victorian: 'manor',
    h_villa: 'manor',
    cottage: 'lookout-cottage',
    cabin: 'lookout-cottage',
    alp_chalet: 'cliff-house',
    alp_hut: 'cliff-house',
    h_chalet: 'cliff-house',
    h_beach: 'stilt-house',
    c_church: 'chapel',
    alp_chapel: 'chapel',
    lm_notredame: 'chapel',
    k_townhall: 'town-hall',
    lm_bigben: 'clock-tower',
    lm_pisa: 'campanile',
    lm_washington: 'obelisk',
    lm_arc: 'gateway',
    lm_indiagate: 'gateway',
    lm_gatewayarch: 'gateway',
    school: 'schoolhouse',
    c_school: 'schoolhouse',
    lm_rialto: 'stone-bridge',
    lm_charles: 'stone-bridge',
    lm_towerbridge: 'sky-bridge',
    greenhouse: 'greenhouse',
    y_gazebo: 'bandstand',
    b_ferry: 'ships',
    s_play: 'basketball-court',
    y_dock: 'pier'
};
export const MINEST_ENTRIES = BUILDINGS.map((x, i)=>({
        id: x.id,
        group: 'my-world',
        name: x.name,
        how: x.how,
        proof: {
            role: x.id
        },
        seed: 9101 + i,
        build: x.build,
        view: x.view ?? {
            yaw: 40,
            pitch: 30
        }
    }));
