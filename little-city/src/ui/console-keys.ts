// The console's keys (minest, not upstream): what Minest's console (src/app/console.ts) shows and does.

import { currentLang, type Lang } from '@/i18n';
import { onConsoleAct, rest, sendConsole, type ConsoleAct } from '@/app/console';
import type { Game } from '@/app/game';
import { keyX, keyY, keyZ, NO_CELL, type CellKey } from '@/core/grid';
import { compose, scaling, translation } from '@/core/mat4';
import type { TownView } from '@/render/api';
import type { ShapePlan } from '@/resolve/plan';
import { blueprints, layBlueprint } from '@/minest/blueprint';
import { BUILDING, NATIVE } from '@/minest/buildings';
import { t } from '@/i18n';
import { original } from '@/minest/original';
import { createDecor, ROOM_BASE, SCALES, type Decor } from '@/minest/decor';
import { doubleTheLand, ringOfLand, smartTerrain } from '@/minest/landscape';
import type { Hero } from '@/ui/school/hero/hero';
import { PLACES } from '@/school/places';

/** My World's terrain brushes as the town's land tools: which tool, the height a stroke goes to (null: where it begins), how wide. */
const TERRAIN_BRUSH: Record<string, { item: 'raise' | 'dig' | 'level'; to: number | null; width: number }> = {
  raise: { item: 'raise', to: null, width: 2 },
  lower: { item: 'dig', to: null, width: 2 },
  river: { item: 'level', to: 0, width: 1 },
  lake: { item: 'level', to: 0, width: 3 },
  erase: { item: 'level', to: null, width: 3 },
};
import { modelOf, type Model, type ModelInfo } from '@/minest/models';
import { motionOf } from '@/minest/motions';
import { celebrate } from '@/life/feedback/celebrate';
import { coat, COATS, setCoat } from '@/style/coats';
import type { Interface } from './interface';
import { icon } from './icons';
import { DRAWER_IDS, drawerItems, drawerLabels, type DrawerId, type ItemId } from './pieces';
import type { SchoolPanel } from './school/school-panel';
import { swatchColors } from './tray';

export interface ConsoleHost {
  ui: Interface;
  game: Game;
  view: TownView;
  schools: SchoolPanel;
  flush(): void;
  chooseLanguage(lang: Lang): void;
  /** The hour, the season and the weather held (main.ts's signals). */
  sky: { state(): Record<'time' | 'season' | 'weather', string>; hold(what: 'time' | 'season' | 'weather', value: string): void };
  look: Readonly<Record<string, string>>;
  decor: unknown;
  air: { wind(x: number, z: number): { dirX: number; dirZ: number; strength: number }; night(): boolean };
  /** The School City's learner, the little person who walks the town (src/ui/school/hero), and the Places found so far. */
  hero?: Hero;
  places?: ReadonlySet<string>;
}

export const SKY = {
  time: ['run', 'dawn', 'day', 'dusk', 'night'],
  season: ['run', 'spring', 'summer', 'autumn', 'winter', 'festival'],
  weather: ['auto', 'clear', 'cloudy', 'wind', 'fog', 'rain', 'storm', 'snow'],
} as const;

/** One press of the console's turn keys, degrees, and of its zoom keys. */
const TURN = 30;
const ZOOM = 1.25;

/** An icon that stands on its own: the page's wobble filter is not there, and an <img> needs the namespace. */
const picture = (id: string): string => icon(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' filter="url(#lc-wobble)"', '');

export const consoleDrawers = (): { id: DrawerId; label: string; items: { id: ItemId; label: string; hint: string; icon: string }[] }[] => {
  const labels = drawerLabels();
  return DRAWER_IDS.map((id) => ({ id, label: labels[id], items: drawerItems(id).map((i) => ({ id: i.id, label: i.label, hint: i.hint, icon: picture(i.id) })) }));
};

/** The buildings that can be set down: My World's first, then the Almanac's own; with My World's kinds each stands for. */
export const consoleBuildings = (): { id: string; name: string; how: string; own: boolean; mw: string[] }[] =>
  blueprints().map((e) => ({
    id: e.id,
    name: t(e.name),
    how: t(e.how),
    own: e.group === 'my-world' || e.group === 'schools',
    mw: [...(BUILDING.get(e.id)?.mw ?? []), ...Object.entries(NATIVE).filter(([, id]) => id === e.id).map(([k]) => k)],
  }));

/** The kinds of building one can go into. */
const ROOMS: ReadonlySet<string> = new Set(['house', 'tower', 'lighthouse', 'windmill', 'marble']);

/** The building a cell belongs to, as Minest's console is told of it; null when there is none to go into. */
export function buildingAt(shape: ShapePlan, cell: CellKey): { cells: CellKey[]; cell: CellKey; columns: number; floors: number; kind: string; role: string } | null {
  const id = shape.structureAt.get(cell);
  const s = id === undefined ? undefined : shape.structures.get(id);
  if (!s || !ROOMS.has(s.kind)) return null;
  const cells = [...s.cells];
  // Its first cell stands for it: the lowest, then by key. A room is found again by any cell it was entered from.
  const cell0 = cells.reduce((a, c) => (keyY(c) < keyY(a) || (keyY(c) === keyY(a) && c < a) ? c : a), cells[0]!);
  const ys = cells.map(keyY);
  return {
    cells: cells.slice(0, 600),
    cell: cell0,
    columns: new Set(cells.map((c) => `${keyX(c)},${keyZ(c)}`)).size,
    floors: Math.max(...ys) - Math.min(...ys) + 1,
    kind: s.kind,
    role: shape.roles.get(s.id)?.role ?? '',
  };
}

export function connectConsole({ ui, game, view, schools, flush, chooseLanguage, sky, look, decor: kept, air, hero, places }: ConsoleHost): { decor: Decor } {
  ui.el.classList.add(original ? 'lc-console-original' : 'lc-console');
  const items = new Set<string>(DRAWER_IDS.flatMap((d) => drawerItems(d).map((i) => i.id)));
  const catalogue = consoleBuildings();
  let sent = '';
  // ── the backpack's models (src/minest/decor.ts)
  const base = new URL('models/', document.baseURI).href;
  let index: Map<string, ModelInfo> | null = null;
  const meshes = new Map<string, Promise<Model>>();
  const mesh = (id: string): Promise<Model> => {
    let m = meshes.get(id);
    if (!m) {
      m = fetch(`${base}${id}.bin`).then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const info = index!.get(id)!, move = motionOf(info).move;
        return modelOf(await r.arrayBuffer(), info, move === 'fly');
      });
      m.catch(() => meshes.delete(id));
      meshes.set(id, m);
    }
    return m;
  };
  /** Which history a step was in, newest last: the town's own, or what is set out. */
  const order: ('town' | 'decor')[] = [], undone: ('town' | 'decor')[] = [];
  let stepping = false, world0 = game.world;
  const decor = createDecor({
    world: () => game.world,
    terrain: () => game.terrain,
    spawn: (m, at) => view.stage.spawnMesh(m, at),
    piece(fx, i) {
      const at = translation(0, -60, 0);
      if (fx === 'smoke' || fx === 'steam') return view.stage.spawn({ actor: 'puff', variant: 'mist', params: { look: i % 4 } }, at);
      if (fx === 'water') return view.stage.spawn({ actor: 'water-jet', variant: 'bead' }, at);
      if (fx === 'beacon') return view.stage.spawn({ actor: 'mw-mover', params: { piece: 'light' } }, at);
      return view.stage.spawn({ actor: 'sparkle', params: { look: fx === 'spark' ? 0 : i } }, at);
    },
    landed(at, size, first) {
      if (first) celebrate(view.stage, { at, size });
      // Dust about its foot, as a piece that lands raises.
      const ring = view.stage.spawn({ actor: 'dust-ring', params: { size: Math.max(0.6, size) } }, translation(at[0], at[1] - 0.001, at[2]));
      const t0 = performance.now(), foot = at[1];
      const go = (): void => {
        const t = (performance.now() - t0) / 520;
        if (t >= 1) return ring.release();
        ring.setMatrix(compose(translation(at[0], foot, at[2]), scaling(0.6 + t * 0.9, 1, 0.6 + t * 0.9)));
        ring.setParams(1 - t);
        requestAnimationFrame(go);
      };
      go();
    },
    wind: (x, z) => air.wind(x, z),
    night: () => air.night(),
    mesh,
    info: (id) => index?.get(id),
    moved: () => game.refresh(),
    changed() {
      if (!stepping) {
        order.push('decor');
        undone.length = 0;
      }
      sendConsole('decor', { rows: decor.rows() });
    },
  });
  if (original) decor.hide(true);
  let waiting = kept;
  const models = fetch(`${base}index.json`)
    .then((r) => r.json() as Promise<{ list: ModelInfo[] }>)
    .then((j) => {
      index = new Map(j.list.map((m) => [m.id, m]));
      if (Array.isArray(waiting) && waiting.length) decor.load(waiting);
      waiting = null;
      sendConsole('models', { list: j.list.map(({ id, k, n, s, c }) => ({ id, k, n, s, c })) });
      tell();
    });
  models.catch(() => undefined);
  let setting: string | null = null, choosing = false;
  const step = (back: boolean): void => {
    stepping = true;
    const from = back ? order : undone, to = back ? undone : order, kind = from.pop();
    const ok = kind === 'decor' ? (back ? decor.undo() : decor.redo()) : (back ? (ui.keys.undo(), true) : (ui.keys.redo(), true));
    if (kind && ok) to.push(kind);
    stepping = false;
    world0 = game.world;
  };
  const setDecor = (id: string | null, choose: boolean): void => {
    entering = false;
    stamping = null;
    setting = id;
    choosing = choose;
    if (!choose && id === null) decor.select(null);
    ui.keys.onUse(
      id === null && !choose
        ? null
        : (pick, ray) => {
            const hit = decor.at(ray);
            if (setting === null || hit !== null) {
              decor.select(hit);
              tell();
              return;
            }
            const cell = pick && (pick.hit === 'water' ? pick.cell : pick.target !== NO_CELL ? pick.target : null);
            if (cell === null || cell === undefined) return sendConsole('nodecor', { why: 'outside' });
            void decor.add(setting, keyX(cell), pick!.hit === 'water' ? 0 : keyY(cell), keyZ(cell)).then((why) => {
              if (why !== 'ok') sendConsole('nodecor', { why });
              tell();
            });
          },
    );
  };
  /** 🚶 Walk (below): exploring, and the building it is walking into. */
  let walking = false;
  let walkInto: { b: NonNullable<ReturnType<typeof buildingAt>>; since: number } | null = null;
  const tell = (): void => {
    const s = ui.tray.state;
    // Something was picked up to build with: the little person stops exploring.
    if (walking && !s.idle) setWalking(false);
    if (terrainTool && (s.idle || s.item !== TERRAIN_BRUSH[terrainTool]?.item)) {
      terrainTool = null;
      ui.keys.levelTo(null);
    }
    const state = {
      terrain: terrainTool,
      walking: hero ? walking : null,
      follow: hero ? hero.follow : false,
      places: places ? [places.size, PLACES.length] : null,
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
      chosen: decor.selected === null ? null : (({ id, r, s }) => ({ id, r, s }))(decor.list.find((p) => p.n === decor.selected)!),
      original,
      coat: coat().id,
      sky: sky.state(),
    };
    const now = JSON.stringify(state);
    if (now === sent) return;
    sent = now;
    sendConsole('state', state);
  };
  let entering = false;
  let stamping: string | null = null;
  // ── 🚶 Walk (minest, 2026-12-02): the little person explores the town. A tap on the ground walks it there (its own
  // tap, the tray's hands put down); a tap on a building walks it to the door and, there, in: the room opens (City mode's
  // rooms: what is on display). Places it passes are found (src/school/places.ts). The camera follows it.
  const setWalking = (on: boolean): void => {
    if (!hero) return;
    walking = on;
    walkInto = null;
    if (on) {
      entering = false;
      stamping = setting = null;
      hero.walkMode = true;
      hero.follow = true;
      ui.keys.onUse((pick) => {
        const b = pick?.hit === 'block' ? buildingAt(game.shape, pick.cell) : null;
        walkInto = null;
        if (!b) {
          // The ground: to the walkable spot nearest where it was tapped (the figure's own tap needs to land on a path).
          if (pick && hero.state.mode !== 'walk') hero.goTo(pick.point[0], pick.point[2]);
          return;
        }
        if (hero.goTo(keyX(b.cell) + 0.5, keyZ(b.cell) + 0.5)) walkInto = { b, since: performance.now() };
      });
    } else {
      ui.keys.onUse(null);
      hero.walkMode = false;
    }
  };
  setInterval(() => {
    // At the door (it stopped walking, near the building): in it goes.
    if (!hero || !walkInto || performance.now() - walkInto.since < 400) return;
    if (hero.state.mode === 'walk') return;
    const { b } = walkInto;
    walkInto = null;
    if (Math.hypot(hero.state.x - keyX(b.cell) - 0.5, hero.state.z - keyZ(b.cell) - 0.5) > Math.max(4, Math.sqrt(b.columns) + 3)) return;
    sendConsole('building', b);
  }, 250);
  const setEntering = (on: boolean): void => {
    if (on && walking) setWalking(false);
    entering = on;
    stamping = setting = null;
    ui.keys.onUse(
      on
        ? (pick, ray) => {
            const set = decor.at(ray), p = set === null ? undefined : decor.list.find((q) => q.n === set), info = p && index?.get(p.id);
            if (p && info && p.u > 0 && (info.k === 'building' || info.k === 'diorama' || info.k === 'world' || info.k === 'subisland' || info.k === 'center')) {
              ui.glideTo([p.x + 1, p.y + 1, p.z + 1], 4);
              sendConsole('building', { cell: ROOM_BASE + p.u, cells: [], columns: info.k === 'building' ? 9 : 4, floors: 1, kind: 'model', role: '', name: info.n, zh: info.s });
              return;
            }
            const b = pick?.hit === 'block' ? buildingAt(game.shape, pick.cell) : null;
            if (!b) {
              sendConsole('nobuilding');
              return;
            }
            ui.glideTo([keyX(b.cell) + 0.5, keyY(b.cell) + 0.5, keyZ(b.cell) + 0.5], 5);
            sendConsole('building', b);
          }
        : null,
    );
  };
  const setStamping = (id: string | null): void => {
    if (id !== null && walking) setWalking(false);
    entering = false;
    setting = null;
    stamping = id;
    ui.keys.onUse(
      id === null
        ? null
        : (pick) => {
            const cell = pick && pick.hit !== 'water' ? (pick.target !== NO_CELL ? pick.target : pick.cell) : null;
            const laid = cell === null ? { ok: false as const, why: 'level' as const } : layBlueprint(id, game.world, game.terrain, keyX(cell), keyZ(cell));
            if (!laid.ok) sendConsole('nostamp', { why: laid.why });
            else if (ui.keys.stamp(laid.edits)) sendConsole('stamped', { id });
          },
    );
  };
  const lookNow = (): void => sendConsole('look', { coat: coat().id, ...sky.state() });
  const paint = (what: string, value: unknown): void => {
    if (what === 'coat') setCoat(value);
    else if (what in SKY && (SKY[what as keyof typeof SKY] as readonly unknown[]).includes(value)) sky.hold(what as keyof typeof SKY, value as string);
  };
  if (!original) for (const [what, value] of Object.entries(look)) paint(what, value);
  /** The ⛰ Terrain brush held (My World's names), the seed Smart terrain last used, and the town it made (Another landscape undoes it first). */
  let terrainTool: string | null = null, landSeed = 1, smartWorld: unknown = null;
  const acts: Record<string, (a: ConsoleAct) => void> = {
    select: (a) => {
      if (typeof a.item === 'string' && items.has(a.item)) ui.tray.select(a.item as ItemId);
    },
    drawer: (a) => {
      if ((DRAWER_IDS as readonly unknown[]).includes(a.drawer)) ui.tray.openDrawer(a.drawer as DrawerId);
    },
    idle: (a) => ui.tray.setIdle(a.on !== false),
    swatch: (a) => {
      const n = a.swatch;
      if (n === 'auto' || (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < swatchColors(ui.tray.state.item).length)) ui.tray.setSwatch(n);
    },
    rest: (a) => void (rest.on = a.on === true),
    stamp: (a) => setStamping(typeof a.id === 'string' && catalogue.some((c) => c.id === a.id) ? a.id : null),
    look: (a) => {
      paint(String(a.what), a.value);
      lookNow();
    },
    almanac: () => ui.guide.toggle(),
    enter: (a) => setEntering(a.on !== false),
    length: (a) => ui.keys.changeLength(a.by === -1 ? -1 : 1),
    undo: () => (order.length ? step(true) : ui.keys.undo()),
    redo: () => (undone.length ? step(false) : ui.keys.redo()),
    decor: (a) => setDecor(typeof a.id === 'string' && index?.has(a.id) ? a.id : null, a.on === true),
    chosen: (a) => {
      const p = decor.list.find((q) => q.n === decor.selected);
      if (!p) return;
      let why = 'ok';
      if (a.what === 'remove') decor.remove(p.n);
      else if (a.what === 'turn') why = decor.change(p.n, { r: p.r + (a.by === -1 ? -1 : 1) });
      else if (a.what === 'size') {
        const i = SCALES.indexOf(p.s as (typeof SCALES)[number]) + (a.by === -1 ? -1 : 1);
        if (SCALES[i] !== undefined) why = decor.change(p.n, { s: SCALES[i] });
      } else if (a.what === 'move') why = decor.change(p.n, { x: p.x + (Number(a.dx) | 0), z: p.z + (Number(a.dz) | 0) });
      if (why !== 'ok') sendConsole('nodecor', { why });
    },
    home: () => ui.keys.home(),
    turn: (a) => view.orbit(a.by === -1 ? -TURN : TURN, 0),
    tilt: (a) => view.orbit(0, a.by === -1 ? -10 : 10),
    zoom: (a) => view.zoomBy(a.by === -1 ? 1 / ZOOM : ZOOM),
    schools: () => (schools.isOpen ? schools.close() : schools.open()),
    lang: (a) => chooseLanguage(a.lang === 'zh' ? 'zh' : 'en'),
    flush: () => flush(),
    hero: (a) => {
      if (!hero) return;
      if (a.what === 'walk') setWalking(a.on !== false);
      else if (a.what === 'follow') hero.follow = !hero.follow;
      else if (a.what === 'here') {
        // The little person is put down in the middle of the picture.
        const c = view.getCamera();
        if (!hero.placeAt(c.target[0], c.target[2])) sendConsole('nowalk');
      } else if (a.what === 'find') {
        // Where it is: the camera glides to it.
        const s = hero.state;
        ui.glideTo([s.x, s.y + 0.5, s.z], 5);
        hero.follow = true;
      }
    },
    // My World's ⛰ Terrain keys (src/minest/landscape.ts): a brush, or one press that shapes the land.
    terrain: (a) => {
      const brush = TERRAIN_BRUSH[String(a.tool)];
      if (brush) {
        ui.tray.select(brush.item);
        ui.keys.levelTo(brush.to);
        terrainTool = String(a.tool);
        for (let i = 0, n = ui.keys.length(); n !== null && n !== brush.width && i < 12; i++, n = ui.keys.length()) ui.keys.changeLength(n < brush.width ? 1 : -1);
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
      if (op === 'smart' || op === 'again') landSeed = op === 'again' ? landSeed + 1 : (Date.now() % 100000) | 0;
      const plan = op === 'ring' ? ringOfLand(game.world, game.terrain) : op === 'double' ? doubleTheLand(game.world, game.terrain) : op === 'smart' || op === 'again' ? smartTerrain(game.world, game.terrain, landSeed) : null;
      if (!plan) return;
      if (plan.edits.length === 0 || !ui.keys.stamp(plan.edits)) return sendConsole('noland', { why: op === 'ring' || op === 'double' ? 'edge' : 'free' });
      smartWorld = op === 'smart' || op === 'again' ? game.world : null;
      sendConsole('landed', { op });
    },
  };
  if (hero) {
    const was = hero.onState;
    hero.onState = () => {
      was?.();
      tell();
    };
    const found = hero.onDiscover;
    hero.onDiscover = (f) => {
      found?.(f);
      tell();
    };
  }
  onConsoleAct((a) => {
    if (walking && (a.act === 'decor' || a.act === 'stamp' || (a.act === 'terrain' && a.tool !== undefined))) setWalking(false);
    if (Object.prototype.hasOwnProperty.call(acts, a.act)) acts[a.act]!(a);
    tell();
  });
  ui.tray.onChange(tell);
  ui.keys.onSync(() => {
    // A step of the town's own, not an undo, not what is set out being drawn again.
    if (!stepping && game.world !== world0) {
      order.push('town');
      undone.length = 0;
    }
    world0 = game.world;
    tell();
  });
  sendConsole('ready', { v: 2, drawers: consoleDrawers(), buildings: catalogue, coats: COATS.map((c) => ({ id: c.id, name: c.name, zh: c.zh, css: c.css })), sky: SKY });
  tell();
  return { decor };
}
