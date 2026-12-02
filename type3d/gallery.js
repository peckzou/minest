/* Magic Type Workshop — the gallery line: no DOM, no three.js (unit-tested in node: tests/type-workshop/).
   The workshop already makes a List (the typewriter) and each Item (the station: the craft is its carrier and
   material). This adds the rest of the Visual Studio's pipeline as things that happen in the room:
     a Display Structure   holo wall · modular shelf · orbit — rolled in through the gallery door, and the boxed
                           words mounted on it, each in its slot
     the Exhibition Space  the gallery behind the door: a loaded display is rolled out to it. The gallery is the
                           Visual Studio (display-v2): studioScenes() is what it is given.
   Nothing new is stored: a mounted item says where it is in its own record —
     item.loc = { kind: 'gallery', display: <id>, type: 'holo' | 'shelf' | 'orbit', slot: n, shipped: bool }
   with use 'displayed' and pack 'open' — so the displays are read back from the items, on this device and (inside
   Minest) on the others the items are synced to. A workshop without this file leaves such items alone. */

import { cardStudioLook, normalizeCardSpec } from './card-workshop.js';

export const DISPLAY_KINDS = [
  { id: 'holo', label: 'Holo wall', cap: 12, cols: 4, rows: 3, slotW: 0.25, studio: 'holo-wall' },
  { id: 'shelf', label: 'Modular shelf', cap: 10, cols: 5, rows: 2, slotW: 0.2, studio: 'modular-shelf' },
  { id: 'orbit', label: 'Orbit', cap: 10, rings: 2, perRing: 5, slotW: 0.24, studio: 'orbital-carousel' },
];
export const kindOf = type => DISPLAY_KINDS.find(k => k.id === type) || DISPLAY_KINDS[0];

/* ---- where a slot is on its display: metres from the display's foot (x right, y up, z towards the room).
   For the orbit `turn` is how far its rings have turned; the upper ring goes the other way. ---- */
const HOLO_Y = [1.16, 0.8, 0.44], SHELF_Y = [0.94, 0.5], ORBIT_Y = [0.58, 1.06], ORBIT_R = 0.43;
export function slotPose(type, slot, turn = 0) {
  const k = kindOf(type);
  if (k.id === 'holo') { const c = slot % k.cols, r = Math.floor(slot / k.cols); return { x: (c - (k.cols - 1) / 2) * 0.285, y: HOLO_Y[r], z: 0.07, w: k.slotW }; }
  if (k.id === 'shelf') { const c = slot % k.cols, r = Math.floor(slot / k.cols); return { x: (c - (k.cols - 1) / 2) * 0.236, y: SHELF_Y[r], z: 0.02, w: k.slotW }; }
  const ring = Math.floor(slot / k.perRing), a = (slot % k.perRing) / k.perRing * Math.PI * 2 + ring * Math.PI / k.perRing + (ring ? -turn : turn);
  return { x: Math.sin(a) * ORBIT_R, y: ORBIT_Y[ring], z: Math.cos(a) * ORBIT_R, w: k.slotW, ring, angle: a };
}
export const ORBIT = { r: ORBIT_R, y: ORBIT_Y };

const isGal = it => !!(it && it.loc && it.loc.kind === 'gallery' && typeof it.loc.display === 'string');
/** the displays, read from the items: [{ id, type, listId, shipped, items: [item… by slot], updated }] — newest first */
export function galleryDisplays(items) {
  const by = new Map();
  for (const it of items) {
    if (!isGal(it)) continue;
    let d = by.get(it.loc.display);
    if (!d) by.set(it.loc.display, d = { id: it.loc.display, type: kindOf(it.loc.type).id, listId: it.listId || null, shipped: true, items: [], updated: 0 });
    d.items.push(it); if (!it.loc.shipped) d.shipped = false; d.updated = Math.max(d.updated, it.updated || 0);
  }
  const out = [...by.values()];
  for (const d of out) d.items.sort((a, b) => (a.loc.slot - b.loc.slot) || ((a.made || 0) - (b.made || 0)));
  return out.sort((a, b) => b.updated - a.updated);
}
/** the one display standing in the bay: the newest that has not been rolled out */
export const bayDisplay = items => galleryDisplays(items).find(d => !d.shipped) || null;

export function freeSlots(items, displayId, type) {
  const taken = new Set(); for (const it of items) if (isGal(it) && it.loc.display === displayId) taken.add(it.loc.slot);
  const out = []; for (let i = 0; i < kindOf(type).cap; i++) if (!taken.has(i)) out.push(i);
  return out;
}
/** which boxed words go onto a display, in the order of their list: [{ id, slot }] (as many as it has room for) and how many are left over */
export function mountPlan(items, { listId = null, type, displayId, entryOrder = [], busy = new Set() }) {
  const free = freeSlots(items, displayId, type), at = id => { const i = entryOrder.indexOf(id); return i < 0 ? 1e9 : i; };
  const ready = items.filter(it => it && it.use === 'stored' && it.loc && it.loc.kind === 'shelf' && !busy.has(it.id) && (it.listId || null) === listId)
    .sort((a, b) => (at(a.entryId) - at(b.entryId)) || ((a.made || 0) - (b.made || 0)));
  return { mount: ready.slice(0, free.length).map((it, i) => ({ id: it.id, slot: free[i] })), left: Math.max(0, ready.length - free.length) };
}
export function applyMount(it, displayId, type, slot, now = Date.now()) {
  it.use = 'displayed'; it.pack = 'open'; it.loc = { kind: 'gallery', display: displayId, type: kindOf(type).id, slot, shipped: false }; it.updated = now; return it;
}
export function applyShip(it, shipped, now = Date.now()) { if (isGal(it)) { it.loc = { ...it.loc, shipped: !!shipped }; it.updated = now; } return it; }
export const newDisplayId = () => 'gd_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---- what the craft made, in the Visual Studio's words: its carrier, material and how the letters are made there ---- */
export const CRAFT_LOOK = {
  neon:    { type: 'frameless',      material: 'frosted-acrylic', textEffect: 'neon-ink' },       // bent glass tubes, lit
  print:   { type: 'frameless',      material: 'titanium-silver', textEffect: 'embossed' },       // wound and fused filament
  carve:   { type: 'wood-plaque',    material: 'oak',             textEffect: 'engraved' },       // chiselled from a blank
  install: { type: 'wood-plaque',    material: 'ebony',           textEffect: 'neon-ink' },       // a board of bulbs
  jelly:   { type: 'capsule',        material: 'rose-quartz',     textEffect: 'embossed' },
  blocks:  { type: 'material-card',  material: 'paper-kraft',     textEffect: 'embossed' },
  build:   { type: 'stele',          material: 'terracotta-clay', textEffect: 'embossed' },
  ice:     { type: 'material-card',  material: 'emerald-ice',     textEffect: 'internal-etch' },
  stone:   { type: 'stele',          material: 'granite-stele',   textEffect: 'engraved' },
  rune:    { type: 'stele',          material: 'obsidian-foil',   textEffect: 'gold-inlay' },
  grow:    { type: 'ribbon',         material: 'bamboo-slip',     textEffect: 'embossed' },
  card:    { type: 'material-card',  material: 'paper-ivory',     textEffect: 'printed' },        // cardstock
  orb:     { type: 'crystal-sphere', material: 'clear-glass',     textEffect: 'internal-etch' },  // memory orb
  trophy:  { type: 'stele',          material: 'clear-glass',     textEffect: 'internal-etch' },  // glass trophy
};
export const craftLook = mode => ({ ...(CRAFT_LOOK[mode] || CRAFT_LOOK.neon), localMotion: 'none', scale: 1 });

const sceneId = (listId, title) => 'Workshop · ' + String(title || (listId ? 'list' : 'Free typing')).slice(0, 40);
/** the gallery as the Visual Studio reads it: one V2 scene per list that has a display out there, the newest last.
    Only what was rolled out is in it; ids are the items' own. */
export function studioScenes(lists, items) {
  const titles = new Map(lists.map(l => [l.id, l.title])), byList = new Map();
  for (const d of galleryDisplays(items).filter(d => d.shipped).reverse()) {
    const key = d.listId || '';
    let s = byList.get(key);
    if (!s) byList.set(key, s = { version: '2.0', listId: sceneId(d.listId, titles.get(d.listId)), items: [], appearances: {}, displays: [],
      exhibition: { id: 'workshop-gallery', type: 'gallery', paradigm: 'curated-museum', environment: { lighting: 'warm-oak-study', navigation: 'orbit' } }, updated: 0 });
    s.updated = Math.max(s.updated, d.updated);
    s.displays.push({ id: d.id, type: kindOf(d.type).studio, title: kindOf(d.type).label, itemIds: d.items.map(it => it.id) });
    for (const it of d.items) {
      const cSpec = it.cardSpec ? normalizeCardSpec(it.cardSpec) : null;
      const look = cSpec ? cardStudioLook(cSpec) : craftLook(it.mode);
      const itemRec = {
        id: it.id,
        text: it.word,
        subtitle: cSpec && cSpec.subtitle ? cSpec.subtitle : '',
        category: titles.get(it.listId) || 'Free typing',
        complete: true,
        carrier: look
      };
      if (cSpec && cSpec.tag) itemRec.tags = [cSpec.tag];
      s.items.push(itemRec);
      s.appearances[it.id] = look;
    }
  }
  return [...byList.values()].sort((a, b) => a.updated - b.updated).map(({ updated, ...s }) => s);
}
