# Golden Framework Library — architecture (V1.0, first deliverable)

My Lists — What I Have · My Frameworks — How I Understand · My World — How Everything Connects.

## Audit: what is reused (nothing rebuilt)

| Need | Reused from |
|---|---|
| World templates (Simple / Standard / Complete) | `world.js` — `plan` / `generate` / `ghosts` / `grow`, format `minest.world/1` |
| Template preview → create | `myworld.js` preview (now `MinestMyWorld.template(id)`) |
| Philosophy | the 5 `philosophy-*` templates and their 5 Discover tools (`philo.js`), linked by `relatedTemplates` / `discoveryTool` |
| Knowledge templates | `britannica`, `encyclopedie`, `dewey`, `bacon` |
| Cards / items | the boards — frameworks only **link** (`fx:link:`), never copy |
| "Add to My Knowledge" | the My World Inbox (`MinestCapture.organize`, `to: []`) |
| Synced user data | `MinestKnowledge` side tables (cloud-merged like every other `x` key) |
| Navigation | edge swipe-back (`edgeback.js` layer `.fw`) |

## Three layers

1. **Original Framework** — `frameworks/<collection>.json` (`minest.framework-collection/1`, each item `minest.framework/1`,
   schema in `schema/minest.framework.schema.json`). Bundled read-only as `window.__MINEST_FRAMEWORKS`. Stable ids, version, source.
2. **My Interpretation** — `MinestKnowledge` keys:
   - `fx:saved:<fw>` `{at}` — My Saved Frameworks (saving never creates a world)
   - `fx:my:<fw>` `{notes, examples, questions, adaptations, at}`
   - `fx:recent` `[fw…]`
   - `fx:link:<fw>:<concept>` `[{bid, id, title, list, at}]` — links to existing cards / stacked cards
   - `fx:ses:<id>` `{id, fw, title, steps | ratings, notes, history, at, updatedAt}` — OODA / Design Thinking / GTD sessions, well-being check-ins
3. **Apply to My World** — linking from any concept (picker + "Maybe from your lists" suggestions); the Apply tab lists every link.
   Bulk suggested mapping with preview / undo is Phase 8.

## Structure engine (eight types, `frameworks.js`)

hierarchy (fold, search, link) · network (focus + neighbours, index) · matrix (grid; periodic table layout) · nested (rings) ·
cycle (wheel + sessions) · timeline · levels (bottom-up) · dimensions (tiles + optional private check-ins with comparison).

## Live stage (`fxstage.js`, `window.MinestFxStage`)

Each structure type is also drawn as a moving picture that is worked by hand, above the lists and panels described above
(Overview and Structure tabs). One canvas, one scene per type:

| Type | Scene | By hand |
|---|---|---|
| hierarchy | a tree that grows out from its root | tap a branch to open or close it |
| network | ideas held apart by springs | drag an idea; tap it to light what it touches |
| matrix | the periodic table, tiles falling into place | tap an element: its atom is drawn (shells = period; outer electrons only for the s and p blocks) |
| nested | shells round a centre, each with moons | tap a shell |
| cycle | a wheel | turn it; the step that comes to the top is in play |
| timeline | a track | slide along it, tap a stage |
| levels | slabs stacked from the base up | tap a level; a marker climbs to it |
| dimensions | facets round a core | tap a facet; after a check-in each facet is as long as its rating |

- **A picture of its own for each framework (`fxmodels.js`, `window.MinestFxModels`).** The table above is what the stage
  draws for a structure type when a framework has nothing of its own. All 37 frameworks now have: 36 in `fxmodels.js`
  (Aristotle's four causes are one jar on a potter's wheel; Plato's line is the climb out of the cave; leverage points
  are a lever; the wheel of life is a wheel that has to roll…) and the periodic table's own scene in `fxstage.js`.
  A model is registered by framework id (`MinestFxStage.model(id, make)`), `frameworks.js` mounts with `model: f.id`.
  Most are a `figure`: an illustration with a beacon on each concept. A new framework without a model still gets the
  scene of its structure type. Three (UNESCO, NAICS, ICF) use emoji as the signs on their stations.
- The same stage draws a world template in My World's preview (`type: 'world'`): a sun with its areas as planets; what is
  switched off in the preview is drawn as a ghost.
- Every stage has a Tour (plays through the concepts), a count of what has been seen, pinch / ctrl-wheel zoom, and the
  arrow keys. With `prefers-reduced-motion` it is drawn in place and only changes when touched.
- The stage stores nothing. `frameworks.js` keeps one stage per framework while the pane under it is drawn again.
- Pages: `python3 tools/knowledge/apply_fx.py` (`--check`). It replaces `fxstage.js`, `fxmodels.js` and `frameworks.js` whole, and puts
  only the stage's own lines into the pages' My World — the pages carry a later My World than `myworld.js` here.
- Look at it alone: `/tools/knowledge/fxstage-lab.html` from a server at the repo root. Tests: `node --test tests/knowledge-fxstage/*.cjs`.

## Library (37)

- Philosophy 13 · Knowledge 4 · Nature 4 · Psychology 4 · Society 4 · Systems 4 · Life 4.
- Reference (interactive): Britannica Propædia, Syntopicon, Periodic Table, Bronfenbrenner, OODA Loop, OECD Well-being.

New world templates (`templates/society-*.json`, family `society`, gallery group “Life & Society”):

- `society-culture-leisure` (UNESCO FCS)
- `society-industries` (NAICS)
- `society-activities` (WHO ICF A&P)
- `society-wellbeing` (OECD)

## Content rules

- Summaries are Minest's own.
- Only standard names and structures are used. No Syntopicon essays or index, no Propædia section text, and only the Dewey main classes.
- Psychology and well-being models carry their limits. Ratings are optional and private, and nothing is scored or diagnosed.
