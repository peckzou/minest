import { currentLang } from '../i18n/index.js';
import { onConsoleAct, rest, sendConsole } from '../app/console.js';
import { keyX, keyY, keyZ, NO_CELL } from '../core/grid.js';
import { compose, scaling, translation } from '../core/mat4.js';
import { blueprints, layBlueprint } from '../minest/blueprint.js';
import { BUILDING, NATIVE } from '../minest/buildings.js';
import { t } from '../i18n/index.js';
import { original } from '../minest/original.js';
import { createDecor, ROOM_BASE, SCALES } from '../minest/decor.js';
import { doubleTheLand, ringOfLand, smartTerrain } from '../minest/landscape.js';
import { PLACES } from '../school/places.js';
const TERRAIN_BRUSH = {
    raise: {
        item: 'raise',
        to: null,
        width: 2
    },
    lower: {
        item: 'dig',
        to: null,
        width: 2
    },
    river: {
        item: 'level',
        to: 0,
        width: 1
    },
    lake: {
        item: 'level',
        to: 0,
        width: 3
    },
    erase: {
        item: 'level',
        to: null,
        width: 3
    }
};
import { modelOf } from '../minest/models.js';
import { motionOf } from '../minest/motions.js';
import { celebrate } from '../life/feedback/celebrate.js';
import { coat, COATS, setCoat } from '../style/coats.js';
import { icon } from './icons.js';
import { DRAWER_IDS, drawerItems, drawerLabels } from './pieces.js';
import { swatchColors } from './tray.js';
export const SKY = {
    time: [
        'run',
        'dawn',
        'day',
        'dusk',
        'night'
    ],
    season: [
        'run',
        'spring',
        'summer',
        'autumn',
        'winter',
        'festival'
    ],
    weather: [
        'auto',
        'clear',
        'cloudy',
        'wind',
        'fog',
        'rain',
        'storm',
        'snow'
    ]
};
const TURN = 30;
const ZOOM = 1.25;
const picture = (id)=>icon(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' filter="url(#lc-wobble)"', '');
export const consoleDrawers = ()=>{
    const labels = drawerLabels();
    return DRAWER_IDS.map((id)=>({
            id,
            label: labels[id],
            items: drawerItems(id).map((i)=>({
                    id: i.id,
                    label: i.label,
                    hint: i.hint,
                    icon: picture(i.id)
                }))
        }));
};
export const consoleBuildings = ()=>blueprints().map((e)=>({
            id: e.id,
            name: t(e.name),
            how: t(e.how),
            own: e.group === 'my-world' || e.group === 'schools',
            mw: [
                ...BUILDING.get(e.id)?.mw ?? [],
                ...Object.entries(NATIVE).filter(([, id])=>id === e.id).map(([k])=>k)
            ]
        }));
const ROOMS = new Set([
    'house',
    'tower',
    'lighthouse',
    'windmill',
    'marble'
]);
export function buildingAt(shape, cell) {
    const id = shape.structureAt.get(cell);
    const s = id === undefined ? undefined : shape.structures.get(id);
    if (!s || !ROOMS.has(s.kind)) return null;
    const cells = [
        ...s.cells
    ];
    const cell0 = cells.reduce((a, c)=>keyY(c) < keyY(a) || keyY(c) === keyY(a) && c < a ? c : a, cells[0]);
    const ys = cells.map(keyY);
    return {
        cells: cells.slice(0, 600),
        cell: cell0,
        columns: new Set(cells.map((c)=>`${keyX(c)},${keyZ(c)}`)).size,
        floors: Math.max(...ys) - Math.min(...ys) + 1,
        kind: s.kind,
        role: shape.roles.get(s.id)?.role ?? ''
    };
}
export function connectConsole({ ui, game, view, schools, flush, chooseLanguage, sky, look, decor: kept, air, hero, places }) {
    ui.el.classList.add(original ? 'lc-console-original' : 'lc-console');
    const items = new Set(DRAWER_IDS.flatMap((d)=>drawerItems(d).map((i)=>i.id)));
    const catalogue = consoleBuildings();
    let sent = '';
    const base = new URL('models/', document.baseURI).href;
    let index = null;
    const meshes = new Map();
    const mesh = (id)=>{
        let m = meshes.get(id);
        if (!m) {
            m = fetch(`${base}${id}.bin`).then(async (r)=>{
                if (!r.ok) throw new Error(String(r.status));
                const info = index.get(id), move = motionOf(info).move;
                return modelOf(await r.arrayBuffer(), info, move === 'fly');
            });
            m.catch(()=>meshes.delete(id));
            meshes.set(id, m);
        }
        return m;
    };
    const order = [], undone = [];
    let stepping = false, world0 = game.world;
    const decor = createDecor({
        world: ()=>game.world,
        terrain: ()=>game.terrain,
        spawn: (m, at)=>view.stage.spawnMesh(m, at),
        piece (fx, i) {
            const at = translation(0, -60, 0);
            if (fx === 'smoke' || fx === 'steam') return view.stage.spawn({
                actor: 'puff',
                variant: 'mist',
                params: {
                    look: i % 4
                }
            }, at);
            if (fx === 'water') return view.stage.spawn({
                actor: 'water-jet',
                variant: 'bead'
            }, at);
            if (fx === 'beacon') return view.stage.spawn({
                actor: 'mw-mover',
                params: {
                    piece: 'light'
                }
            }, at);
            return view.stage.spawn({
                actor: 'sparkle',
                params: {
                    look: fx === 'spark' ? 0 : i
                }
            }, at);
        },
        landed (at, size, first) {
            if (first) celebrate(view.stage, {
                at,
                size
            });
            const ring = view.stage.spawn({
                actor: 'dust-ring',
                params: {
                    size: Math.max(0.6, size)
                }
            }, translation(at[0], at[1] - 0.001, at[2]));
            const t0 = performance.now(), foot = at[1];
            const go = ()=>{
                const t = (performance.now() - t0) / 520;
                if (t >= 1) return ring.release();
                ring.setMatrix(compose(translation(at[0], foot, at[2]), scaling(0.6 + t * 0.9, 1, 0.6 + t * 0.9)));
                ring.setParams(1 - t);
                requestAnimationFrame(go);
            };
            go();
        },
        wind: (x, z)=>air.wind(x, z),
        night: ()=>air.night(),
        mesh,
        info: (id)=>index?.get(id),
        moved: ()=>game.refresh(),
        changed () {
            if (!stepping) {
                order.push('decor');
                undone.length = 0;
            }
            sendConsole('decor', {
                rows: decor.rows()
            });
        }
    });
    if (original) decor.hide(true);
    let waiting = kept;
    const models = fetch(`${base}index.json`).then((r)=>r.json()).then((j)=>{
        index = new Map(j.list.map((m)=>[
                m.id,
                m
            ]));
        if (Array.isArray(waiting) && waiting.length) decor.load(waiting);
        waiting = null;
        sendConsole('models', {
            list: j.list.map(({ id, k, n, s, c })=>({
                    id,
                    k,
                    n,
                    s,
                    c
                }))
        });
        tell();
    });
    models.catch(()=>undefined);
    let setting = null, choosing = false;
    const step = (back)=>{
        stepping = true;
        const from = back ? order : undone, to = back ? undone : order, kind = from.pop();
        const ok = kind === 'decor' ? back ? decor.undo() : decor.redo() : back ? (ui.keys.undo(), true) : (ui.keys.redo(), true);
        if (kind && ok) to.push(kind);
        stepping = false;
        world0 = game.world;
    };
    const setDecor = (id, choose)=>{
        entering = false;
        stamping = null;
        setting = id;
        choosing = choose;
        if (!choose && id === null) decor.select(null);
        ui.keys.onUse(id === null && !choose ? null : (pick, ray)=>{
            const hit = decor.at(ray);
            if (setting === null || hit !== null) {
                decor.select(hit);
                tell();
                return;
            }
            const cell = pick && (pick.hit === 'water' ? pick.cell : pick.target !== NO_CELL ? pick.target : null);
            if (cell === null || cell === undefined) return sendConsole('nodecor', {
                why: 'outside'
            });
            void decor.add(setting, keyX(cell), pick.hit === 'water' ? 0 : keyY(cell), keyZ(cell)).then((why)=>{
                if (why !== 'ok') sendConsole('nodecor', {
                    why
                });
                tell();
            });
        });
    };
    let walking = false;
    let walkInto = null;
    const tell = ()=>{
        const s = ui.tray.state;
        if (walking && !s.idle) setWalking(false);
        if (terrainTool && (s.idle || s.item !== TERRAIN_BRUSH[terrainTool]?.item)) {
            terrainTool = null;
            ui.keys.levelTo(null);
        }
        const state = {
            terrain: terrainTool,
            walking: hero ? walking : null,
            follow: hero ? hero.follow : false,
            places: places ? [
                places.size,
                PLACES.length
            ] : null,
            lang: currentLang(),
            drawer: s.drawer,
            item: s.item,
            idle: s.idle,
            entering,
            stamping,
            swatch: s.swatch,
            colors: swatchColors(s.item),
            length: ui.keys.length(),
            maxLength: ui.keys.maxLength(),
            canUndo: ui.keys.canUndo() || decor.canUndo,
            canRedo: ui.keys.canRedo() || decor.canRedo,
            setting,
            decor: decor.list.length,
            chosen: decor.selected === null ? null : (({ id, r, s })=>({
                    id,
                    r,
                    s
                }))(decor.list.find((p)=>p.n === decor.selected)),
            original,
            coat: coat().id,
            sky: sky.state()
        };
        const now = JSON.stringify(state);
        if (now === sent) return;
        sent = now;
        sendConsole('state', state);
    };
    let entering = false;
    let stamping = null;
    const setWalking = (on)=>{
        if (!hero) return;
        walking = on;
        walkInto = null;
        if (on) {
            entering = false;
            stamping = setting = null;
            hero.walkMode = true;
            hero.follow = true;
            ui.keys.onUse((pick)=>{
                const b = pick?.hit === 'block' ? buildingAt(game.shape, pick.cell) : null;
                walkInto = null;
                if (!b) {
                    if (pick && hero.state.mode !== 'walk') hero.goTo(pick.point[0], pick.point[2]);
                    return;
                }
                if (hero.goTo(keyX(b.cell) + 0.5, keyZ(b.cell) + 0.5)) walkInto = {
                    b,
                    since: performance.now()
                };
            });
        } else {
            ui.keys.onUse(null);
            hero.walkMode = false;
        }
    };
    setInterval(()=>{
        if (!hero || !walkInto || performance.now() - walkInto.since < 400) return;
        if (hero.state.mode === 'walk') return;
        const { b } = walkInto;
        walkInto = null;
        if (Math.hypot(hero.state.x - keyX(b.cell) - 0.5, hero.state.z - keyZ(b.cell) - 0.5) > Math.max(4, Math.sqrt(b.columns) + 3)) return;
        sendConsole('building', b);
    }, 250);
    const setEntering = (on)=>{
        if (on && walking) setWalking(false);
        entering = on;
        stamping = setting = null;
        ui.keys.onUse(on ? (pick, ray)=>{
            const set = decor.at(ray), p = set === null ? undefined : decor.list.find((q)=>q.n === set), info = p && index?.get(p.id);
            if (p && info && p.u > 0 && (info.k === 'building' || info.k === 'diorama' || info.k === 'world' || info.k === 'subisland' || info.k === 'center')) {
                ui.glideTo([
                    p.x + 1,
                    p.y + 1,
                    p.z + 1
                ], 4);
                sendConsole('building', {
                    cell: ROOM_BASE + p.u,
                    cells: [],
                    columns: info.k === 'building' ? 9 : 4,
                    floors: 1,
                    kind: 'model',
                    role: '',
                    name: info.n,
                    zh: info.s
                });
                return;
            }
            const b = pick?.hit === 'block' ? buildingAt(game.shape, pick.cell) : null;
            if (!b) {
                sendConsole('nobuilding');
                return;
            }
            ui.glideTo([
                keyX(b.cell) + 0.5,
                keyY(b.cell) + 0.5,
                keyZ(b.cell) + 0.5
            ], 5);
            sendConsole('building', b);
        } : null);
    };
    const setStamping = (id)=>{
        if (id !== null && walking) setWalking(false);
        entering = false;
        setting = null;
        stamping = id;
        ui.keys.onUse(id === null ? null : (pick)=>{
            const cell = pick && pick.hit !== 'water' ? pick.target !== NO_CELL ? pick.target : pick.cell : null;
            const laid = cell === null ? {
                ok: false,
                why: 'level'
            } : layBlueprint(id, game.world, game.terrain, keyX(cell), keyZ(cell));
            if (!laid.ok) sendConsole('nostamp', {
                why: laid.why
            });
            else if (ui.keys.stamp(laid.edits)) sendConsole('stamped', {
                id
            });
        });
    };
    const lookNow = ()=>sendConsole('look', {
            coat: coat().id,
            ...sky.state()
        });
    const paint = (what, value)=>{
        if (what === 'coat') setCoat(value);
        else if (what in SKY && SKY[what].includes(value)) sky.hold(what, value);
    };
    if (!original) for (const [what, value] of Object.entries(look))paint(what, value);
    let terrainTool = null, landSeed = 1, smartWorld = null;
    const acts = {
        select: (a)=>{
            if (typeof a.item === 'string' && items.has(a.item)) ui.tray.select(a.item);
        },
        drawer: (a)=>{
            if (DRAWER_IDS.includes(a.drawer)) ui.tray.openDrawer(a.drawer);
        },
        idle: (a)=>ui.tray.setIdle(a.on !== false),
        swatch: (a)=>{
            const n = a.swatch;
            if (n === 'auto' || typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < swatchColors(ui.tray.state.item).length) ui.tray.setSwatch(n);
        },
        rest: (a)=>void (rest.on = a.on === true),
        stamp: (a)=>setStamping(typeof a.id === 'string' && catalogue.some((c)=>c.id === a.id) ? a.id : null),
        look: (a)=>{
            paint(String(a.what), a.value);
            lookNow();
        },
        almanac: ()=>ui.guide.toggle(),
        enter: (a)=>setEntering(a.on !== false),
        length: (a)=>ui.keys.changeLength(a.by === -1 ? -1 : 1),
        undo: ()=>order.length ? step(true) : ui.keys.undo(),
        redo: ()=>undone.length ? step(false) : ui.keys.redo(),
        decor: (a)=>setDecor(typeof a.id === 'string' && index?.has(a.id) ? a.id : null, a.on === true),
        chosen: (a)=>{
            const p = decor.list.find((q)=>q.n === decor.selected);
            if (!p) return;
            let why = 'ok';
            if (a.what === 'remove') decor.remove(p.n);
            else if (a.what === 'turn') why = decor.change(p.n, {
                r: p.r + (a.by === -1 ? -1 : 1)
            });
            else if (a.what === 'size') {
                const i = SCALES.indexOf(p.s) + (a.by === -1 ? -1 : 1);
                if (SCALES[i] !== undefined) why = decor.change(p.n, {
                    s: SCALES[i]
                });
            } else if (a.what === 'move') why = decor.change(p.n, {
                x: p.x + (Number(a.dx) | 0),
                z: p.z + (Number(a.dz) | 0)
            });
            if (why !== 'ok') sendConsole('nodecor', {
                why
            });
        },
        home: ()=>ui.keys.home(),
        turn: (a)=>view.orbit(a.by === -1 ? -TURN : TURN, 0),
        tilt: (a)=>view.orbit(0, a.by === -1 ? -10 : 10),
        zoom: (a)=>view.zoomBy(a.by === -1 ? 1 / ZOOM : ZOOM),
        schools: ()=>schools.isOpen ? schools.close() : schools.open(),
        lang: (a)=>chooseLanguage(a.lang === 'zh' ? 'zh' : 'en'),
        flush: ()=>flush(),
        hero: (a)=>{
            if (!hero) return;
            if (a.what === 'walk') setWalking(a.on !== false);
            else if (a.what === 'follow') hero.follow = !hero.follow;
            else if (a.what === 'here') {
                const c = view.getCamera();
                if (!hero.placeAt(c.target[0], c.target[2])) sendConsole('nowalk');
            } else if (a.what === 'find') {
                const s = hero.state;
                ui.glideTo([
                    s.x,
                    s.y + 0.5,
                    s.z
                ], 5);
                hero.follow = true;
            }
        },
        terrain: (a)=>{
            const brush = TERRAIN_BRUSH[String(a.tool)];
            if (brush) {
                ui.tray.select(brush.item);
                ui.keys.levelTo(brush.to);
                terrainTool = String(a.tool);
                for(let i = 0, n = ui.keys.length(); n !== null && n !== brush.width && i < 12; i++, n = ui.keys.length())ui.keys.changeLength(n < brush.width ? 1 : -1);
                return;
            }
            const op = String(a.what);
            if (op === 'off') {
                terrainTool = null;
                ui.keys.levelTo(null);
                ui.tray.setIdle(true);
                return;
            }
            if (op === 'again' && smartWorld === game.world) ui.keys.undo();
            if (op === 'smart' || op === 'again') landSeed = op === 'again' ? landSeed + 1 : Date.now() % 100000 | 0;
            const plan = op === 'ring' ? ringOfLand(game.world, game.terrain) : op === 'double' ? doubleTheLand(game.world, game.terrain) : op === 'smart' || op === 'again' ? smartTerrain(game.world, game.terrain, landSeed) : null;
            if (!plan) return;
            if (plan.edits.length === 0 || !ui.keys.stamp(plan.edits)) return sendConsole('noland', {
                why: op === 'ring' || op === 'double' ? 'edge' : 'free'
            });
            smartWorld = op === 'smart' || op === 'again' ? game.world : null;
            sendConsole('landed', {
                op
            });
        }
    };
    if (hero) {
        const was = hero.onState;
        hero.onState = ()=>{
            was?.();
            tell();
        };
        const found = hero.onDiscover;
        hero.onDiscover = (f)=>{
            found?.(f);
            tell();
        };
    }
    onConsoleAct((a)=>{
        if (walking && (a.act === 'decor' || a.act === 'stamp' || a.act === 'terrain' && a.tool !== undefined)) setWalking(false);
        if (Object.prototype.hasOwnProperty.call(acts, a.act)) acts[a.act](a);
        tell();
    });
    ui.tray.onChange(tell);
    ui.keys.onSync(()=>{
        if (!stepping && game.world !== world0) {
            order.push('town');
            undone.length = 0;
        }
        world0 = game.world;
        tell();
    });
    sendConsole('ready', {
        v: 2,
        drawers: consoleDrawers(),
        buildings: catalogue,
        coats: COATS.map((c)=>({
                id: c.id,
                name: c.name,
                zh: c.zh,
                css: c.css
            })),
        sky: SKY
    });
    tell();
    return {
        decor
    };
}
