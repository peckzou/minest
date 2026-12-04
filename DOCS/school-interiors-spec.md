# School City interiors — spec

> Restored after a machine restart wiped the worktree: the original ~80 KB spec was lost. This file holds the summary
> the workflow carried, verbatim. Where it is silent, the engine's own data contract (`school-interiors/plan.js`, top
> comment, and the "Engine API" section at the end of this file) is authoritative.

**Work packages (4 agents, no shared files)**
- **A – engine.** Owns `school-interiors/index.html`, `engine.js` and `kit.js`.
- **B – plan, words, tests, sources, Mather.** Owns `school-interiors/plan.js`, `words.js` and `scenes/mather.js`, plus `tests/school-city/school-interiors.test.cjs` and `DOCS/school-interiors-sources.md`.
- **C – the other two scenes.** Owns `school-interiors/scenes/lrchs.js` and `scenes/harvard.js`.
- **D – School City side.** Owns everything under `little-city/src/**`, the count updates in the existing tests, the rebuilt `school-city/` and the offline manifest. D runs the build and manifest last.

**Page and files**
- The page is the standalone `school-interiors/index.html?school=mather|lrchs|harvard&lang=zh|en`.
- three.js comes through an importmap pointing to `../school-city/vendor/three/three.module.js` (r187, the copy that goes into the offline core).
- Script order: `plan.js` and `words.js`, then the three scene files, then the `engine.js` module.
- The pure files are UMD (as `city-room/plan.js` is), with globals `SchoolInteriorPlan`, `SchoolInteriorWords` and `SchoolInteriorScenes[id]`.
- The page does not load `minest-lang.js`.

**Scene data (§3)**
- Units are metres. In each space's own frame, x points east, z south and y up. Walls are named N, E, S and W.
- A scene has `{id, name, kind, spawn, spaces[4–7], links[['space:door','space:door']], pois[], skillNames}`.
- A space has `{id, name, outdoor, representative, w, d, height, floor, ceiling, theme, levels, doors, items}`.
- Doors sit on a wall at a given position, or are outdoor portals. Flags: `exit` leaves the school, `blocked` is decoration only.
- Items come from a fixed kit of about 60 names, each with its footprint. Wall items have no footprint. Repeats use `grid`.
- A POI is `{id, space, x, z, y, stand?, title{zh,en}, text{zh,en}, src[], skills[]}`.
- `building` has 7 styles (§3.2).

**Controls**
- Desktop: WASD or arrows (Shift to run), click to A* walk, drag to orbit, wheel to zoom, E or Enter to look or use a door, H to re-centre, Esc to close the card and then leave.
- Phone: a bottom-left virtual joystick on its own pointer id (full tilt runs), tap to walk, drag to look, pinch to zoom, plus the `#prompt` button.

**Camera, collisions, figure**
- The camera follows behind the hero at pitch 12–70° and 1.8–12 m. Walls facing the camera are cut away; outdoors, buildings between the hero and the camera fade. It eases in close on a POI.
- Collisions use a 0.25 m grid with a hero radius of 0.22. Steps between heights are allowed up to 0.45 m. A* uses a binary heap, then paths are straightened with `clear`. When blocked, the hero slides along one axis.
- The figure is a 1.15 m child built from the `lc:school:character:v1` record in localStorage, read through a copy of `cleanCharacter` kept in step with `character.ts` by a test. All hair and hat styles are drawn, plus a name tag. It redraws on the `storage` event.

**Performance budget**
- Static parts are merged into vertex-coloured meshes: one opaque, one ink `LineSegments`, one transparent, one mesh and one ink set per wall, one per building, and one canvas atlas for all text and glass.
- POI markers are instanced. There is one shadow light.
- Limits: at most 120 draw calls (target 60) and 250k triangles on phones. Pixel ratio is capped at 2 on desktop and 1.5 on coarse pointers.
- The page renders only when something changed. Reduced motion turns off easing, bob, swing and fades.

**Protocol (`type 'minest-interior'`)**
- Frame to host: `hello`, `ready`, `poi`, `skill {school, skill}`, `leave`. Host to frame: `close`.
- Both sides check origin and source and post with `location.origin`.
- Opened standalone, ✕ goes to `../school-city/`.

**School City side**
- New `school/interiors.ts` holds `INTERIOR_SCHOOLS`, `hasInterior`, the literal `'../school-interiors/index.html'` and `interiorUrl`.
- New `ui/school/interior/interior-host.ts` creates a fixed iframe overlay at z-index 60, pauses the town with `rest.on`, joins quest-ui's `covered` check and the hero-tag CSS selector, and works in console mode too.
- Two entry points:
  - an arrival pill "🚪 走进学校 · E" when the hero is within 3.5 of an interior school's slot;
  - a "🚪 走进学校 / Go inside" button in the school panel header, through a new `SchoolHooks.enterInterior` hook.

**Little Rock Central High (`lrchs`)**
- It is appended last to `HIGH_SCHOOLS`. Its motto gets an English entry.
- It gets its own `LRCHS_SHAPE` (4×2, taller centre) and a special `'L'` letter in mall 0, bay 8 (`'Lp'`), pushed to a separate list so no other school's shape, colour or position changes. Bay 9 (`'Lh'`) is the fallback.
- Three skills:
  - `lrchs-1957` (timeline)
  - `lrchs-state-federal` (drag-sort zones)
  - `lrchs-stage-lights` (circuit, 12 V / 4 Ω = 3 A)
- Each skill gets a framework row and English text in a new `skills-lrchs.ts` added to `DICT`.
- `rules.test.cjs` counts change from 73 to 74 schools and from 15 to 16 high schools.

**Scene plans (§6)**
- **Mather:** as built (2026-12-04), 6 spaces in a loop (front yard, entrance hall, hallway, classroom, library, auditorium) and 9 POIs; the final plan is `DOCS/school-interiors-mather.md`. All spaces are generic kinds of rooms, marked representative ("a common kind of room, not the real floor plan"). The kit gained one piece for it, `bee` (the Mather Bee mascot, procedural).
- **Only Mather is built and enabled.** LRCHS and Harvard below are the later plan: no scene files, no school ids, not listed in `INTERIORS`.
- **LRCHS:** 6 spaces and 12 POIs. The façade, statues, double stair, pool, Visitor Center and gas station follow NPS material. The entrance hall, hallway, classroom and auditorium are a generic 1920s school; the upstairs stair is drawn but blocked.
- **Harvard:** 6 spaces and 11 POIs: Harvard Yard (Johnston Gate, John Harvard statue, Massachusetts Hall, University Hall), Widener stair hall with the Sargent murals, Loker Reading Room, Memorial Transept with 28 tablets, Annenberg Hall with 18 lancet windows and a hammerbeam roof, and Sanders Theatre with semicircular tiers.
- Every POI caption is final in both languages and carries source ids.

**Tests (§7)**
- Scene shape, and door placement (no overlaps, nothing blocking a door's 1.2 m approach).
- Every link and exit is valid. Every space is reachable from the spawn, and every door and POI stand point inside a space is reachable, with clean paths.
- Kit names match between `kit.js` and `plan.js`.
- Captions are bilingual with length limits. Every source id is listed in the sources file and every listed source is used.
- Each linked skill id exists, with a matching zh name and English entry.
- A safety regex finds no room numbers or security words in the Mather and LRCHS data.
- The character lists match `character.ts`. `pickLang` and the page checks (importmap, no `minest-lang.js`, no `'*'` in `postMessage`) are tested.

**Sources and uncertain facts (§8)**
- §8 gives the exact content of the sources file: ids G, M1–M4, L1–L8 and H1–H10, plus a "Left out on purpose" list.
- Uncertain facts were left out or softened: the 1798 building, Mather's grade span, when the reflecting pool was restored, the AIA title, the statue materials, Annenberg's size, and the Science Center lecture hall.

The spec is written; nothing else was built, and no other repo files were changed.

## Engine API (authoritative; 2026-12-04)

**Page:** `school-interiors/index.html?school=<id>&lang=zh|en` — checks only: `&space=<id>` start in a space, `&poi=<id>` open
that card, `&debug=1` (draw-call line and `window.__interiorDebug = { walkTo(x,z), act(), enter(id), near(), way() }`).
`window.__interior` always holds `{ school, space, calls, triangles, lang, hero:{x,z}, poi, atlasFull }`.

**Which schools:** `plan.js` `SCENE_FILES = { mather: 'scenes/mather.js', demo: 'scenes/demo.js' }` (the page loads the
one it needs) and `INTERIORS = ['mather']` (what School City may open). To add a school later: write
`scenes/<id>.js`, add it to both lists, and the tests pick it up. `demo` is the engine's own test scene, never a school.

**A scene file** (UMD, like `scenes/demo.js`) sets `SchoolInteriorScenes[id] = scene` (and `module.exports = scene` for Node):
- `{ id, name:{zh,en}, kind:'primary'|'high'|'university', spawn:{space,x,z,face}, spaces:[4–7], links:[['a:door','b:door']],
  pois:[…], skillNames:{ skillId:{zh,en} }, sourceNames?:{ M1:{zh,en} }, reactors?:{ name: fn } }`
- spaces, doors, items and POIs exactly as the top comment of `plan.js` says (metres; x east, z south; walls N/E/S/W;
  items from `P.KIT_NAMES`; `grid:[nx,nz,dx,dz]` repeats; `face` turns).
- **Reactive props:** any item may carry `react: 'bob'|'spin'|'wiggle'|'swing'|'pop'|'glow'` or
  `{ kind, r=2.2, amount=1, speed=1, say?:{zh,en}, fn? }`; it is drawn on its own and moves while the hero is within `r`
  metres (`say` is shown once). `kind:'custom'` calls `scene.reactors[fn](o)` each frame with
  `o = { group, pivot, item, near (0…1), on, t, dt, calm }`; move `o.pivot`, return true while still moving. At most 8 per
  space. Reduced motion: no oscillation (pop and glow still show).
- **Check before shipping:** `node -e "const P=require('./school-interiors/plan.js');console.log(P.validate(require('./school-interiors/scenes/<id>.js'),{strict:true}))"`
  must print `[]`; `node --test tests/school-city/school-interiors.test.cjs` checks reachability from the spawn,
  doors and their approaches, POIs inside their spaces and reachable, bilingual captions within limits, sources written
  in `DOCS/school-interiors-sources.md`, and the safety words for an operating school.

**Controls (engine):** WASD/arrows (Shift runs), click/tap the floor or a door to walk there by A* (a door then takes you
through it), drag to orbit, wheel/pinch to zoom, E/Enter or the yellow prompt to look or use a door, H or ⟲ re-centres,
Esc closes the card then leaves, ✕ leaves. Touch: joystick bottom left on its own pointer (full tilt runs). A POI not seen
yet opens its card when the hero stops beside it; tapping its marker walks there and opens it.

**Camera:** follows behind at pitch 12–70°, 1.8–12 m. Walls between the eye and the hero are cut away (and their doors
cannot be tapped then); outdoors, buildings in the way fade; tall items in the way (`P.occluders`: gates, trees, stacks,
statues, lockers…) pull the eye in front of them (`P.firstHit`).

**Protocol** (`type:'minest-interior'`, posted to `location.origin` only, read only from `window.parent` at that origin):
frame → host `hello`, `ready {space}` or `ready {error:'missing'|'webgl'}`, `poi {poi,title,first}`, `skill {skill}`,
`leave`; host → frame `close`. Every message carries `school`. With no parent, ✕/Esc/the exit go to `../school-city/`.

**Budget measured with the demo scene** (headless Chrome, 2026-12-04): 31–44 draw calls, 6.5k–16k triangles per space at
390×844 and 1280×800; pixel ratio 1.5 on touch, 2 on desktop; renders only when something changed.
