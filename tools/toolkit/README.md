# Cognitive Toolkit: five-card lab (Stage 1)

Open `/tools/toolkit/index.html` from a static server at the repo root. The preview config for this is `knowledge-world-lab` on port 4371. The page lives on branch `lab/knowledge-world`. It is not linked from the app, it is not deployed, and it changes no API.

Tests: `node tests/toolkit/toolkit.test.cjs` and `node tests/compass/compass.test.cjs`.

One input becomes one KnowledgeObject. All five cards read and write that object through `store.js` (`MinestKS`):

| Card | File | What it does |
|---|---|---|
| 01 Thought Compass 思想罗盘 | `cards/compass.js` | Three draggable rings with inertia and snapping:<ul><li>outer: domains</li><li>middle: thinking angles</li><li>inner: the object's concepts</li></ul>It shows the suggested placement and why. You confirm or change it, and can add several places. A correction feeds back into the local engine as `cn:fix`. |
| 02 Framework Card 知识框架卡 | `cards/framework.js` | An outline editor:<ul><li>Enter / Tab / Backspace, drag to move, ↑↓→←, cross-references</li><li>four views: Outline, Tree, Levels, Cards</li><li>7 templates (`data/templates.json`), plus starter content (`data/seeds.json`, review pending)</li></ul>Items are shared concepts. Their position in the outline sets a typed relation. |
| 03 Thinking Models 思维模型卡 | `cards/models.js` | 6 step-by-step models (`data/models.json`). Inputs can be text, list, multi-select, choice, signed links (with loop detection), a matrix, or test cases. The result is built only from what you enter, plus rules. Runs can be saved and compared. |
| 04 Thinking Lab 思维实验室 | `cards/lab.js` | Runs five micro-interactions:<ul><li>Before ≠ Because (Kant)</li><li>The Locked Room (Locke / Berlin)</li><li>Plato’s Cave</li><li>Aristotle’s Four Causes</li><li>Hegel: Being, Nothing, Becoming</li></ul>Each has `content_review_status`, which the reviewer can switch. Notes, questions and cases from a run go back into the object. |
| 05 Knowledge Graph 知识图谱卡 | `cards/graph.js` | A canvas you can pan, zoom (including pinch) and drag nodes on. Each link shows its source and provenance. You can connect, retype, reverse, annotate or delete links, add concepts, filter by type or by who made a link, pull in links from your other objects, and export. |

## The data

| Record | Holds |
|---|---|
| `ko:` | knowledge object |
| `cc:` | concept, one per name; Chinese and English labels and aliases merge |
| `kr:` | typed relation, with `provenance` and `source_ref` |
| `fwi:` | framework instance |
| `mr:` | model run |
| `mi:run:` | lab run |

- **Relation types:** belongs-to (shown the other way as contains), related, supports, refutes, influences, applies-to, illustrates, and leads-to, which is used only for the user's own judgment.
- **Who made it:** "by the user" is a provenance value, not a relation type. The values are user, rule, ai-suggested, ai-accepted and library.
- **Storage:** records are saved in this browser (localStorage `minest.lab.kw.*`, with a per-record write time in `minest.toolkit.meta`). Export and import use `minest.knowledge-object/1`.
- **Cloud sync (`cloud.js`):** this is opt-in through the cloud pill in the header.
  - It uses Minest's existing Firebase project and Google sign-in. No config, rules or API were changed.
  - Records go to their own document, `users/{uid}/focusboard/toolkit`, and never into the boards document, so they don't count toward the boards' 1 MB limit.
  - Merging is per record, and the newest write wins. Deletions are kept as tombstones. Pushing stops with a message above 900 KB.
  - The pill always shows the real state: off, sign in, syncing, synced, or the error, including "permission denied".

## Hooks for later hosts

A host such as a Philosophers' Island scene can open the toolkit in two ways:

- by calling `MinestToolkit.open(card, { objectId | input | conceptId, model, lab })`;
- by linking to `index.html#ko=<id>&card=lab&lab=locke-room`.

Everything works in Level 1 (manual mode). The local engine only adds suggestions.

## School City skill cards

`skills.js` shows School City's skill cards in the five cards. The card table is `school-city/skills.json`, read by
`tools/knowledge/skill-knowledge.js`. `build.py` copies the table into `toolkit.html`. The standalone page fetches it.

- A skill card opens as a **read-only reference** through `MinestToolkit.openSkill(id, card)`, `#skill=<id>&card=<card>`, `MinestToolkitHost.openSkill(id, card)` or `MinestOmni.openSkill(id, card)`. The view shows the card's art, name, school, grade band, lesson and stars, and each card shows one part:
  - Compass: the card's place on the rings.
  - Framework: the strand ladder from K-2 to college.
  - Thinking Models: the models matched to the card's place, with the reason for each.
  - Thinking Lab: "亲手试一试", which plays the School City activity.
  - Knowledge Graph: the card's rungs, other cards at the same place, and its models.
- Nothing is stored automatically. Only **Add to my knowledge** creates a knowledge object, with `sources: [{kind:'school-skill', id}]`, and only once. That object then shows the same parts inside the cards. In the Graph they are dashed nodes held in memory, never `kr:` records. The object also shows the learner's evidence: stars, first try and reflections.
- Evidence is calculated each time it is shown. In Minest it comes from `uv:school:learner` / `uv:city:skills` through the host's read-only `school-learner` action. The standalone page says it has no record.
- In Minest, **Play** asks the host (`school`) to run `MinestSchoolCity.open(id)` in the page, so progress is saved to the account. Without the host, the activity opens in a frame inside the Lab card, and a note says progress may not reach the account.
- Reverse direction: when the Compass places a thought, its side panel lists "去学校之城练一练" skill cards that fit. `MinestToolkit.preview(text).skills` gives the same list to My World's input.

## Chinese

The 中 button (`i18n.js`) switches the whole page to Chinese:

- UI strings and patterns are in `i18n.js`.
- Content strings are in `i18n/zh.json` (505, and a test checks that every data string has a translation).
- Chinese names already in the data (places, frameworks, concepts) are used as they are.
- Text the user wrote is never translated.

## Content kinds

| What it is | Kind |
|---|---|
| Notes | my view · evidence · quotation (the source is required) · my question |
| Generated records | Minest summary · scholarly interpretation · AI / engine suggestion |
| Experiment layers | `kind`: summary, interpretation or open-question |
