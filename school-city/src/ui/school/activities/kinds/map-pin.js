import { isNum } from '../../../../school/activity.js';
import { drawCaption, fitText } from '../controls.js';
import { easeOutBack, inkCircle, inkLine, inkText, rng, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
import { L, T } from '../../../../school/i18n-en.js';
const WORLD = {
    lon0: -170,
    lon1: 180,
    lat0: -60,
    lat1: 80,
    grid: 30,
    land: [
        [
            [
                -168,
                66
            ],
            [
                -140,
                70
            ],
            [
                -120,
                70
            ],
            [
                -95,
                72
            ],
            [
                -80,
                68
            ],
            [
                -62,
                60
            ],
            [
                -56,
                52
            ],
            [
                -66,
                45
            ],
            [
                -70,
                42
            ],
            [
                -76,
                35
            ],
            [
                -81,
                30
            ],
            [
                -80,
                25
            ],
            [
                -84,
                30
            ],
            [
                -90,
                29
            ],
            [
                -97,
                26
            ],
            [
                -97,
                20
            ],
            [
                -90,
                21
            ],
            [
                -87,
                21
            ],
            [
                -88,
                16
            ],
            [
                -83,
                10
            ],
            [
                -79,
                8
            ],
            [
                -86,
                12
            ],
            [
                -92,
                15
            ],
            [
                -105,
                20
            ],
            [
                -110,
                24
            ],
            [
                -113,
                31
            ],
            [
                -117,
                32
            ],
            [
                -123,
                38
            ],
            [
                -124,
                46
            ],
            [
                -130,
                55
            ],
            [
                -140,
                60
            ],
            [
                -152,
                59
            ],
            [
                -165,
                60
            ]
        ],
        [
            [
                -77,
                8
            ],
            [
                -72,
                12
            ],
            [
                -62,
                10
            ],
            [
                -52,
                5
            ],
            [
                -35,
                -6
            ],
            [
                -39,
                -14
            ],
            [
                -48,
                -26
            ],
            [
                -58,
                -38
            ],
            [
                -65,
                -42
            ],
            [
                -68,
                -52
            ],
            [
                -74,
                -50
            ],
            [
                -73,
                -38
            ],
            [
                -71,
                -20
            ],
            [
                -76,
                -14
            ],
            [
                -81,
                -5
            ],
            [
                -80,
                0
            ]
        ],
        [
            [
                -17,
                21
            ],
            [
                -10,
                30
            ],
            [
                -6,
                36
            ],
            [
                10,
                37
            ],
            [
                20,
                32
            ],
            [
                32,
                31
            ],
            [
                34,
                28
            ],
            [
                43,
                12
            ],
            [
                51,
                12
            ],
            [
                40,
                -4
            ],
            [
                40,
                -15
            ],
            [
                35,
                -24
            ],
            [
                32,
                -29
            ],
            [
                20,
                -35
            ],
            [
                17,
                -30
            ],
            [
                12,
                -17
            ],
            [
                9,
                -1
            ],
            [
                9,
                4
            ],
            [
                -8,
                4
            ],
            [
                -17,
                14
            ]
        ],
        [
            [
                -9,
                37
            ],
            [
                -9,
                43
            ],
            [
                -2,
                44
            ],
            [
                -5,
                48
            ],
            [
                2,
                51
            ],
            [
                8,
                54
            ],
            [
                8,
                58
            ],
            [
                5,
                62
            ],
            [
                14,
                68
            ],
            [
                25,
                71
            ],
            [
                40,
                68
            ],
            [
                60,
                70
            ],
            [
                80,
                73
            ],
            [
                105,
                77
            ],
            [
                140,
                72
            ],
            [
                170,
                70
            ],
            [
                180,
                66
            ],
            [
                165,
                60
            ],
            [
                155,
                57
            ],
            [
                140,
                54
            ],
            [
                140,
                47
            ],
            [
                130,
                42
            ],
            [
                127,
                38
            ],
            [
                126,
                35
            ],
            [
                122,
                40
            ],
            [
                122,
                37
            ],
            [
                119,
                35
            ],
            [
                122,
                30
            ],
            [
                120,
                24
            ],
            [
                110,
                21
            ],
            [
                108,
                16
            ],
            [
                106,
                10
            ],
            [
                100,
                13
            ],
            [
                103,
                2
            ],
            [
                98,
                8
            ],
            [
                98,
                16
            ],
            [
                92,
                22
            ],
            [
                87,
                21
            ],
            [
                80,
                15
            ],
            [
                77,
                8
            ],
            [
                73,
                17
            ],
            [
                67,
                25
            ],
            [
                57,
                25
            ],
            [
                56,
                27
            ],
            [
                50,
                30
            ],
            [
                48,
                29
            ],
            [
                52,
                24
            ],
            [
                56,
                24
            ],
            [
                59,
                22
            ],
            [
                52,
                16
            ],
            [
                43,
                13
            ],
            [
                35,
                28
            ],
            [
                35,
                33
            ],
            [
                36,
                36
            ],
            [
                28,
                36
            ],
            [
                26,
                40
            ],
            [
                23,
                37
            ],
            [
                20,
                40
            ],
            [
                19,
                42
            ],
            [
                14,
                45
            ],
            [
                12,
                44
            ],
            [
                16,
                40
            ],
            [
                10,
                44
            ],
            [
                3,
                43
            ],
            [
                -2,
                37
            ]
        ],
        [
            [
                114,
                -22
            ],
            [
                122,
                -18
            ],
            [
                130,
                -12
            ],
            [
                137,
                -12
            ],
            [
                142,
                -11
            ],
            [
                146,
                -19
            ],
            [
                153,
                -26
            ],
            [
                150,
                -37
            ],
            [
                141,
                -38
            ],
            [
                135,
                -35
            ],
            [
                130,
                -32
            ],
            [
                115,
                -34
            ]
        ],
        [
            [
                -55,
                60
            ],
            [
                -45,
                60
            ],
            [
                -20,
                70
            ],
            [
                -20,
                80
            ],
            [
                -60,
                82
            ],
            [
                -72,
                78
            ]
        ],
        [
            [
                130,
                31
            ],
            [
                135,
                34
            ],
            [
                140,
                36
            ],
            [
                142,
                40
            ],
            [
                141,
                45
            ],
            [
                145,
                44
            ],
            [
                141,
                38
            ],
            [
                137,
                34
            ],
            [
                132,
                33
            ]
        ],
        [
            [
                -5,
                50
            ],
            [
                1,
                51
            ],
            [
                0,
                54
            ],
            [
                -2,
                58
            ],
            [
                -6,
                58
            ],
            [
                -3,
                54
            ]
        ]
    ]
};
const CHINA = {
    lon0: 73,
    lon1: 135,
    lat0: 18,
    lat1: 54,
    grid: 10,
    land: [
        [
            [
                73,
                39
            ],
            [
                80,
                42
            ],
            [
                82,
                45
            ],
            [
                87,
                49
            ],
            [
                91,
                46
            ],
            [
                97,
                43
            ],
            [
                105,
                42
            ],
            [
                112,
                45
            ],
            [
                117,
                47
            ],
            [
                120,
                53
            ],
            [
                126,
                53
            ],
            [
                135,
                48
            ],
            [
                131,
                43
            ],
            [
                125,
                40
            ],
            [
                122,
                40
            ],
            [
                121,
                37
            ],
            [
                119,
                35
            ],
            [
                122,
                30
            ],
            [
                120,
                24
            ],
            [
                117,
                23
            ],
            [
                111,
                21
            ],
            [
                108,
                22
            ],
            [
                106,
                22
            ],
            [
                101,
                22
            ],
            [
                98,
                24
            ],
            [
                97,
                28
            ],
            [
                92,
                28
            ],
            [
                88,
                28
            ],
            [
                81,
                30
            ],
            [
                79,
                33
            ],
            [
                75,
                36
            ]
        ],
        [
            [
                108.7,
                19.6
            ],
            [
                110.5,
                20
            ],
            [
                111,
                19
            ],
            [
                109.5,
                18.2
            ]
        ],
        [
            [
                120.2,
                23
            ],
            [
                121.4,
                25.2
            ],
            [
                122,
                24.5
            ],
            [
                120.9,
                22
            ]
        ]
    ]
};
export const MAPS = {
    world: WORLD,
    china: CHINA
};
function validate(p) {
    if (!MAPS[p.map]) return 'map: world or china';
    if (!Array.isArray(p.targets) || p.targets.length < 1 || p.targets.length > 6) return 'targets: 1 to 6';
    const m = MAPS[p.map];
    for (const t of p.targets){
        if (typeof t?.name !== 'string' || t.name.length === 0) return 'each target needs a name';
        if (!isNum(t.lon, m.lon0, m.lon1) || !isNum(t.lat, m.lat0, m.lat1) || !isNum(t.tol, 2, 40)) return `${t.name}: lon, lat on the map and tol of 2 to 40 degrees`;
    }
    return null;
}
function create(p) {
    const state = {
        found: 0,
        misses: 0
    };
    return {
        state,
        get done () {
            return state.found >= p.targets.length;
        },
        act (a) {
            if (a.type !== 'pin' || !isNum(a.lon) || !isNum(a.lat) || state.found >= p.targets.length) return 'ignored';
            const t = p.targets[state.found];
            if (Math.hypot(a.lon - t.lon, a.lat - t.lat) <= t.tol) {
                state.found++;
                return 'ok';
            }
            state.misses++;
            return 'miss';
        }
    };
}
const solve = (p)=>p.targets.map((t)=>({
            type: 'pin',
            lon: t.lon,
            lat: t.lat
        }));
const H = 292;
function mount(host, p, ctx) {
    const m = MAPS[p.map];
    const cap = p.caption ?? '在地图上找到它';
    return mountScene(host, H, cap, ctx, (api)=>{
        const session = create(p);
        const pins = [];
        const geo = (w)=>{
            const s = Math.min((w - 16) / (m.lon1 - m.lon0), (H - 96) / (m.lat1 - m.lat0));
            const mw = (m.lon1 - m.lon0) * s;
            const mh = (m.lat1 - m.lat0) * s;
            const ox = (w - mw) / 2;
            const oy = 66 + (H - 96 - mh) / 2;
            return {
                s,
                ox,
                oy,
                mw,
                mh
            };
        };
        const px = (w, lon, lat)=>{
            const g = geo(w);
            return [
                g.ox + (lon - m.lon0) * g.s,
                g.oy + (m.lat1 - lat) * g.s
            ];
        };
        const jitter = rng(11);
        const jit = m.land.map((poly)=>poly.map(()=>[
                    (jitter() - 0.5) * 1.6,
                    (jitter() - 0.5) * 1.6
                ]));
        const drawPin = (c, x, y, age, good)=>{
            const drop = Math.max(0, 1 - age * 4);
            const yy = y - drop * 40;
            c.fillStyle = 'rgba(58,47,42,0.25)';
            c.beginPath();
            c.ellipse(x, y, 5, 2, 0, 0, Math.PI * 2);
            c.fill();
            inkLine(c, x, yy, x, yy - 14, {
                width: 2,
                seed: 2,
                wobble: 0.2
            });
            inkCircle(c, x, yy - 18, 5.5, {
                fill: good ? PALETTE.leaf : PALETTE.red,
                width: 1.8,
                seed: 3,
                wobble: 0.4
            });
        };
        return {
            draw (c, w, _h, dt, t) {
                drawCaption(c, cap, w, INK);
                const g = geo(w);
                c.fillStyle = PALETTE.shallow;
                c.fillRect(g.ox, g.oy, g.mw, g.mh);
                c.strokeStyle = 'rgba(58,47,42,0.12)';
                c.lineWidth = 1;
                for(let lon = Math.ceil(m.lon0 / m.grid) * m.grid; lon < m.lon1; lon += m.grid){
                    const [x] = px(w, lon, 0);
                    c.beginPath();
                    c.moveTo(x, g.oy);
                    c.lineTo(x, g.oy + g.mh);
                    c.stroke();
                }
                for(let lat = Math.ceil(m.lat0 / m.grid) * m.grid; lat < m.lat1; lat += m.grid){
                    const [, y] = px(w, 0, lat);
                    c.beginPath();
                    c.moveTo(g.ox, y);
                    c.lineTo(g.ox + g.mw, y);
                    c.stroke();
                }
                m.land.forEach((poly, pi)=>{
                    c.beginPath();
                    poly.forEach(([lon, lat], i)=>{
                        const j = jit[pi][i];
                        const [x, y] = px(w, lon, lat);
                        if (i === 0) c.moveTo(x + j[0], y + j[1]);
                        else c.lineTo(x + j[0], y + j[1]);
                    });
                    c.closePath();
                    c.fillStyle = PALETTE.grass;
                    c.fill();
                    c.strokeStyle = INK;
                    c.lineWidth = 1.6;
                    c.lineJoin = 'round';
                    c.stroke();
                });
                c.strokeStyle = INK;
                c.lineWidth = 2;
                c.strokeRect(g.ox, g.oy, g.mw, g.mh);
                const next = p.targets[session.state.found];
                if (next) fitText(c, L(`${session.state.found + 1} / ${p.targets.length}　找到：${next.name}`, `${session.state.found + 1} / ${p.targets.length}  Find: ${T(next.name)}`), w / 2, g.oy + g.mh + 22, w - 16, {
                    size: 16
                });
                for (const pin of pins){
                    pin.age += dt;
                    const [x, y] = px(w, pin.lon, pin.lat);
                    if (pin.good) {
                        const r = 6 + pin.age % 1.4 * 14;
                        c.globalAlpha = Math.max(0, 1 - pin.age % 1.4 / 1.4);
                        inkCircle(c, x, y, r, {
                            width: 1.4,
                            color: PALETTE.leafDark,
                            seed: 4
                        });
                        c.globalAlpha = 1;
                        drawPin(c, x, y, pin.age, true);
                    } else if (pin.age < 1.6 && pin.to) {
                        const [tx, ty] = px(w, pin.to.lon, pin.to.lat);
                        c.globalAlpha = Math.max(0, 1 - pin.age / 1.6);
                        c.save();
                        c.setLineDash([
                            4,
                            4
                        ]);
                        c.strokeStyle = PALETTE.redDark;
                        c.lineWidth = 1.6;
                        c.beginPath();
                        c.moveTo(x, y);
                        c.lineTo(tx, ty);
                        c.stroke();
                        c.restore();
                        const k = easeOutBack(pin.age * 3);
                        c.save();
                        c.translate(x, y);
                        c.scale(k, k);
                        drawPin(c, 0, 0, 1, false);
                        c.restore();
                        inkCircle(c, tx, ty, 6 + Math.sin(t * 8) * 1.5, {
                            width: 1.6,
                            color: PALETTE.redDark,
                            seed: 5
                        });
                        c.globalAlpha = 1;
                    }
                }
                for(let i = pins.length - 1; i >= 0; i--)if (!pins[i].good && pins[i].age > 1.6) pins.splice(i, 1);
                for(let i = 0; i < session.state.found; i++){
                    const tg = p.targets[i];
                    const [x, y] = px(w, tg.lon, tg.lat);
                    inkText(c, tg.name, x, y + 9, {
                        size: 11,
                        color: PALETTE.leafDark
                    });
                }
            },
            pointer: {
                down (x, y) {
                    if (session.done) return false;
                    const w = api.stage.w;
                    const g = geo(w);
                    if (x < g.ox || x > g.ox + g.mw || y < g.oy || y > g.oy + g.mh) return false;
                    const lon = m.lon0 + (x - g.ox) / g.s;
                    const lat = m.lat1 - (y - g.oy) / g.s;
                    const tg = p.targets[session.state.found];
                    const r = session.act({
                        type: 'pin',
                        lon,
                        lat
                    });
                    if (r === 'ok') {
                        pins.push({
                            lon: tg.lon,
                            lat: tg.lat,
                            age: 0,
                            good: true
                        });
                        if (session.done) {
                            const [wx, wy] = px(w, tg.lon, tg.lat);
                            api.win(wx, wy);
                        }
                    } else if (r === 'miss') {
                        pins.push({
                            lon,
                            lat,
                            age: 0,
                            good: false,
                            to: {
                                lon: tg.lon,
                                lat: tg.lat
                            }
                        });
                        api.miss();
                    }
                    return false;
                },
                move () {},
                up () {}
            }
        };
    });
}
export const mapPin = {
    id: 'map-pin',
    validate,
    create,
    solve,
    mount
};
