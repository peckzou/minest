# School City interiors — Mather School (the primary-school showcase)

Scene: `school-interiors/scenes/mather.js` · page: `school-interiors/index.html?school=mather&lang=zh|en` ·
sources: `DOCS/school-interiors-sources.md` (M1–M4, G) · tests: `tests/school-city/school-interiors-mather.test.cjs`
(plus the engine's own `school-interiors.test.cjs`, which checks every scene in `INTERIORS`).

Status (2026-12-04): built, `validate(scene, {strict:true})` returns `[]`, walked end to end in headless Chrome
(phone 390×844 and desktop 1280×800, zh and en). Only `mather` is enabled. The high school and university interiors,
a gym, new Mather skills (e.g. a timeline or then-and-now) and a bee counter are **future work, not built**.

## 0. Rules that shape everything

- **An operating school.** All six spaces are `representative: true`: generic kinds of rooms common in US elementary
  schools, put together in a simple made-up layout. Not the real floor plan, rooms, entrances or anything else. No room
  numbers; no security, alarm, exit-sign or evacuation words; no office, buzzer or vestibule. One generic front door on a
  generic `georgian` red-brick block (no cupola, no chimneys).
- **Honesty.** Every invented thing says so on its card: the 1639 tablet, the drawn building, the drawn hall. Richard
  Mather appears by name only (no portrait). The classroom and stage flags are never captioned. No grade span, exact
  founding date, 1798 building, enrolment or address. "Oldest" is always "often called / 常被称为". Meetinghouse Hill is
  会堂山.
- **One loop, no dead ends, one way out.** Links:
  `front:in↔entry:front`, `entry:corridor↔corridor:entry`, `corridor:class↔class:corridor`, `corridor:lib↔lib:corridor`,
  `corridor:aud↔aud:corridor`, `class:lib↔lib:class`, `lib:aud↔aud:lib`. The only exit is the yard gate `front:out`.
- **Colour code.** Each room has a colour, shown on its door sign and on a small mat just inside the door that leads to it:
  Classroom lemon `#f3db8e`, Library mint `#b9dcbd`, Auditorium sky `#b7d2ea`, Hallway peach `#f6c48a` (signs only).
  School colours orange `#e08a2e`/`#f0a24a` and blue `#2f5d9a`/`#6f9bc9`.
- **Skill.** Only the real School City skill `mather-apples` (找苹果 / Find the apples; `little-city/src/school/skills/us.ts`),
  linked from the carpet-corner card.

## 1. Kit addition: the Mather Bee

`bee` (plan.js `{ on:'floor', fp:null, h:0.25 }`, kit.js: a yellow `#f2c230` ellipsoid about 0.18 m long, two dark stripes,
a dark head, two pale `#eef6fb` flattened wings; procedural, no assets). It sits on top of things with an explicit `y`.
Five bees, one in each space but the entrance hall, each with `react {kind:'bob', r:1.8, say:{你找到了一只马瑟小蜜蜂！ / You
found a Mather Bee!}}`; the line shows once per bee. There is no bee counter and nothing is stored. The library globe
spins (`{kind:'spin', r:1.8}`). At most two reactive things in any space.

## 2. Header

`id 'mather'`, name 马瑟小学 / Mather School, `kind 'primary'`, spawn `front (0, 5)` facing N. `sourceNames` give each
source a short bilingual name on the cards.

## 3. Spaces (metres; each space's own frame: x east, z south, origin at the floor centre)

| id | name | size w×d×h | floor / ceiling / theme | what is in it |
|---|---|---|---|---|
| front | 学校门前 / In front of the school | 26×20, outdoor | grass / none / outdoor | brick block 18×7×10.5 (front face z −3), 0.3 m porch, brick path, two lawns, hedges, flagpole, "马瑟小学 · 1639 年创办" signboard, bench + bee #1, bike rack, trees, lamp posts, gate and fences |
| entry | 门厅 / Entrance hall | 9×6×4.2 | terrazzo / flat / stone | blue-and-orange mat, the invented 1639 tablet + "1639" sign, "小岛的租金 → 老师的工钱 / Island rent → teacher's pay" sign, Welcome banner, bench, plants, sash windows, radiators, clock, pendant |
| corridor | 走廊 / Hallway | 24×4.4×3.8 | tile / tile / paper | blue runner, heritage case (straight ahead) + bee #2, "理查德·马瑟 / Richard Mather" sign, timeline board "1639 · 1694 · 1784 · 1905 · 2014", kids' art cork strips, coat hooks, drinking fountain, clock, coloured door signs and mats |
| class | 教室 / Classroom | 9.5×8×3.8 | wood / tile / lemon | tall sash windows on N, whiteboard "早上好！/ Good morning!", alphabet strip, flag, carpet corner (rug, "故事时间" easel, story chair), two desk pods of four, teacher desk, cubbies + bee #3, coat hooks, low class library, word wall, calendar |
| lib | 图书馆 / Library | 10×8×3.8 | carpet / flat / mint | low shelves along N under clerestory windows, a tall shelf, picture-book bins, reading rug with three soft chairs, spinning globe, reading table + bee #4, circulation counter, "本月作家 / Author of the month" board (no real name) |
| aud | 礼堂 / Auditorium | 16×14×6 | tile / beams / sky | stage 10×3.2×0.9 with two flights of steps, blue curtain, pilasters, "第一，也最好 / First and Finest" banner, lectern, piano + bee #5, one uncaptioned flag, two rows of seats, three lunch tables, the 1694 schoolhouse drawn on the floor at real size (6.1×5.8 m orange outline) with its sign, "马瑟小蜜蜂 / Mather Bees" banner, tall windows, radiators |

Doors: front `in` portal (z −2.4) and `out` exit (z 9.2); entry S/N double doors; corridor S double (entry), N 1.4 m
(class, at −7.5), N glass 1.8 m (lib, at 4.5), E double (aud); class S (corridor, at 2.5), E (lib, at −1.5); lib S glass
(corridor, at −2.5), W (class, at −1.5), E (aud, at 1.5); aud W double (corridor, at 3.5), W (lib, at −2).

Clearances kept: nothing in the classroom at x > 3.5 near z −1.5 (the E door's approach); in the library the yellow
chair at x ≤ 3.0 and the reading table at x ≥ −3.2; every POI stand within 4 m of its POI.

## 4. Points of interest (array order = walking order)

1. `building-1905` (front) — 1905 年的校舍 / The 1905 building · M1, M2, M4. Real building 1905, on 会堂山 Meetinghouse
   Hill, "just yards from where the school moved in 1694" (M2's wording); the drawn school is a simple brick building,
   not a copy.
2. `founded-1639` (entry) — 1639 年的开端 / Started in 1639 · M1, M2. Island rent (Thompson's Island) paid the
   schoolmaster; "often called" the oldest public elementary school in North America; the tablet was drawn for School
   City, not a real one.
3. `richard-mather` (corridor) — 理查德·马瑟 / Richard Mather · M1. Minister, settled in Dorchester 1635; name only.
4. `one-room-1694` (corridor) — 一间屋的学校 / A one-room school · M1. The 1694 agreement: about 20 × 19 ft with a chimney;
   points to the floor outline in the auditorium.
5. `girls-1784` (class) — 女孩也来上学 / Girls welcome · M2. In 1784 the town voted to let girls attend.
6. `carpet-corner` (class) — 地毯角 / The carpet corner · G · skill `mather-apples`. "Many US elementary classrooms…"
7. `school-library` (lib) — 学校图书馆 / School library · G. Low picture-book bins (describes this drawn room).
8. `auditorium-375` (aud) — 礼堂 / The auditorium · M1, M3. "This drawn hall is a lunchroom too"; 375th birthday marked in
   2014. Never says the celebration happened "here".
9. `motto-bee` (aud) — 校训和吉祥物 / Motto and mascot · M1. "First and Finest", the Mather Bee, orange and blue.

Changes from the judged plan, after re-reading the sources on 2026-12-04: card 1 said "a few yards from the early site";
M2 actually says the 1694 Winter Street site is yards from the present school, so the card now says that. Card 8 says
"marked" (M3 is an article written before the celebration).

## 5. The child's walk (about 3–5 minutes)

Spawn on the brick path → card 1 → bee #1 on the bench → up the porch, "走进学校" → entrance hall: mat, card 2 at the tablet →
hallway: heritage case straight ahead (card 3, bee #2), timeline (card 4) → lemon mat to the Classroom: card 5 at the desk
pods, card 6 on the carpet (找苹果), bee #3 on the cubbies → mint mat to the Library: the globe spins, card 7, bee #4 → sky
mat to the Auditorium: up the steps onto the stage (card 8), bee #5 on the piano, round the 1694 outline, card 9 under the
Mather Bees banner → back to the Hallway by the double door, out through the entrance hall and the yard gate
("回到学校之城").

## 6. Left out on purpose

The 1798 brick school (one source); the grade span (sources conflict); the exact founding date; enrolment; street
address; the real façade, floor plan, room numbers, entrances and security; the Massachusetts flag (the kit cannot draw
it); computers and beanbags (no kit item); a portrait of Richard Mather; a gym.
