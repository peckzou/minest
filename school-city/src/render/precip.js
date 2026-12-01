import * as THREE from 'three';
import { SIZE_X } from '../core/grid.js';
import { WEATHER } from '../style/season.js';
import { PALETTE } from '../style/palette.js';
import { parseColor } from '../gen/mesh.js';
import { precipFragment, precipVertex } from './shaders/weather.js';
const TILE = 3;
const PER = 128;
const MAX_TILES = 18;
const MAX_TILES_PHONE = 12;
const FLOOR = 0.3;
const TOP = 11;
const rgb = (hex)=>{
    const [r, g, b] = parseColor(hex);
    return [
        r / 255,
        g / 255,
        b / 255
    ];
};
export function createPrecip(shared, phone, pixelRatio) {
    const maxTiles = phone ? MAX_TILES_PHONE : MAX_TILES;
    const slots = maxTiles * maxTiles * PER;
    const geometry = new THREE.BufferGeometry();
    const ids = new Float32Array(slots * 6);
    for(let i = 0; i < ids.length; i++)ids[i] = i;
    geometry.setAttribute('position', new THREE.BufferAttribute(ids, 1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
    const scene = new THREE.Scene();
    const make = (snow)=>{
        const u = {
            ...shared,
            uBase: {
                value: new THREE.Vector2()
            },
            uTiles: {
                value: 1
            },
            uPer: {
                value: PER
            },
            uTile: {
                value: TILE
            },
            uKeep: {
                value: 0
            },
            uTime: {
                value: 0
            },
            uTop: {
                value: TOP
            },
            uFloor: {
                value: FLOOR
            },
            uSpeed: {
                value: snow ? 0.85 : 9
            },
            uDrift: {
                value: new THREE.Vector2()
            },
            uSnow: {
                value: snow ? 1 : 0
            },
            uView: {
                value: new THREE.Vector2(1, 1)
            },
            uPR: {
                value: pixelRatio
            },
            uLen: {
                value: 0.85
            },
            uRainCol: {
                value: new THREE.Vector3()
            },
            uFlakeCol: {
                value: new THREE.Vector3()
            },
            uRimCol: {
                value: new THREE.Vector3()
            },
            uRainInk: {
                value: 0.4
            },
            uFlakeInk: {
                value: 0.3
            },
            uAmount: {
                value: 1
            }
        };
        const material = new THREE.RawShaderMaterial({
            glslVersion: THREE.GLSL3,
            vertexShader: precipVertex,
            fragmentShader: precipFragment,
            uniforms: u,
            transparent: true,
            side: THREE.DoubleSide,
            depthTest: false,
            depthWrite: false,
            blending: THREE.CustomBlending,
            blendEquation: THREE.AddEquation,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor,
            blendSrcAlpha: THREE.OneFactor,
            blendDstAlpha: THREE.OneMinusSrcAlphaFactor
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.frustumCulled = false;
        mesh.matrixAutoUpdate = false;
        scene.add(mesh);
        return {
            mesh,
            u,
            material,
            twin: null
        };
    };
    const rain = make(false);
    const snow = make(true);
    const drift = {
        rain: [
            0,
            0
        ],
        snow: [
            0,
            0
        ]
    };
    let shown = 0;
    return {
        scene,
        get shown () {
            return shown;
        },
        perspective (defines) {
            for (const p of [
                rain,
                snow
            ]){
                if (!defines) {
                    p.mesh.material = p.material;
                    continue;
                }
                if (!p.twin) {
                    p.twin = p.material.clone();
                    p.twin.uniforms = p.u;
                    p.twin.defines = {
                        ...defines
                    };
                }
                p.mesh.material = p.twin;
            }
        },
        update (input) {
            shown = 0;
            const { frame } = input;
            let cx, cz, tiles;
            if (input.eye) {
                const { at, forward: f } = input.eye;
                const fl = Math.hypot(f[0], f[2]) || 1;
                const ahead = f[1] < -0.05 ? at[1] / -f[1] * fl : 20;
                tiles = maxTiles;
                const half = tiles * TILE / 2;
                const keep = (v)=>2 * half >= SIZE_X + 2 ? SIZE_X / 2 : Math.min(SIZE_X + 1 - half, Math.max(half - 1, v));
                cx = keep(at[0] + f[0] / fl * ahead);
                cz = keep(at[2] + f[2] / fl * ahead);
            } else {
                const pitch = Math.max(0.17, -frame.forward[1]);
                const lean = (TOP - FLOOR) * Math.sqrt(1 - pitch * pitch) / pitch;
                const fx = frame.forward[0], fz = frame.forward[2];
                const fl = Math.hypot(fx, fz) || 1;
                const reach = Math.max(frame.halfW, frame.halfH / pitch) + lean * 0.5 + TILE;
                cx = frame.target[0] - fx / fl * lean * 0.5;
                cz = frame.target[2] - fz / fl * lean * 0.5;
                tiles = Math.min(maxTiles, Math.ceil(2 * reach / TILE) + 1);
            }
            const bx = Math.floor(cx / TILE - tiles / 2), bz = Math.floor(cz / TILE - tiles / 2);
            const cap = phone ? WEATHER.capPhone : WEATHER.capDesktop;
            const [rw, gw, bw] = input.grade.tint, [lr, lg, lb] = input.grade.lift;
            const graded = (c)=>[
                    c[0] * rw + lr,
                    c[1] * gw + lg,
                    c[2] * bw + lb
                ];
            const ink = rgb(PALETTE.ink), paper = rgb(PALETTE.white);
            let any = false;
            for (const [kind, amount] of [
                [
                    'rain',
                    input.rain
                ],
                [
                    'snow',
                    input.snow
                ]
            ]){
                const p = kind === 'rain' ? rain : snow;
                const on = amount > 0.01;
                p.mesh.visible = on;
                if (!on) continue;
                any = true;
                const n = tiles * tiles * PER;
                const want = Math.min(cap, n) * Math.min(1, amount * 1.25);
                const keep = Math.min(1, want / n);
                shown += Math.round(n * keep);
                const d = drift[kind];
                const k = kind === 'rain' ? 2.6 : 0.8;
                const goal = [
                    input.wind.dirX * input.wind.strength * k,
                    input.wind.dirZ * input.wind.strength * k
                ];
                const follow = 1 - Math.exp(-input.dt / (kind === 'rain' ? 0.6 : 3));
                d[0] += (goal[0] - d[0]) * follow;
                d[1] += (goal[1] - d[1]) * follow;
                const u = p.u;
                u.uBase.value.set(bx, bz);
                u.uTiles.value = tiles;
                u.uKeep.value = keep;
                u.uTime.value = input.seconds;
                u.uDrift.value.set(d[0], d[1]);
                u.uView.value.copy(shared.uCanvas.value);
                if (input.pixelRatio !== undefined) u.uPR.value = input.pixelRatio;
                u.uAmount.value = Math.min(1, 0.6 + amount * 0.5);
                u.uRainInk.value = WEATHER.rainInk * (1 - 0.35 * input.night);
                u.uFlakeInk.value = WEATHER.flakeInk;
                const tint = [
                    rw,
                    gw,
                    bw
                ];
                const streak = ink.map((c, i)=>c * 0.55 + [
                        0.42,
                        0.48,
                        0.62
                    ][i] * 0.45);
                const pale = [
                    0.82,
                    0.86,
                    0.98
                ];
                u.uRainCol.value.set(...graded(streak.map((c, i)=>c + (pale[i] / Math.max(0.2, tint[i]) - c) * input.night)));
                u.uFlakeCol.value.set(...graded(paper.map((c)=>Math.min(1.25, c / Math.max(0.35, 1 - 0.55 * input.night)))));
                u.uRimCol.value.set(...graded(ink.map((c, i)=>c + ([
                        0.5,
                        0.55,
                        0.7
                    ][i] - c) * 0.35)));
                p.mesh.geometry.setDrawRange(0, Math.min(slots, n) * 6);
            }
            return any;
        },
        dispose () {
            geometry.dispose();
            for (const p of [
                rain,
                snow
            ]){
                p.material.dispose();
                p.twin?.dispose();
            }
        }
    };
}
