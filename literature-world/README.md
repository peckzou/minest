# Minest · 文学世界 Literature World

A voxel island you walk, built the way the Philosophers' Island is: districts, one house per work, a ring over every
door, a compass that lists everything and takes you there. Open `literature-world/index.html` from a local server
(`python3 -m http.server 3977` → `/literature-world/`), or `/literature` once deployed. `?work=hamlet` opens one work.

## What is on it (lit/data.js)

| District | Works |
|---|---|
| 📚 名著山城 Classics Hill (10) | 堂吉诃德 · 战争与和平 · 傲慢与偏见 · 悲惨世界 · 红楼梦 · 百年孤独 · 罪与罚 · 哈姆雷特 · 白鲸 · 老人与海 |
| 🎬 电影大道 Film Avenue (6) | 指环王 · 教父 · 肖申克的救赎 · 绿野仙踪 · 杀死一只知更鸟 · 少年派的奇幻漂流 |
| ✨ 动画森林 Animation Forest (6) | 千与千寻 · 狮子王 · 寻梦环游记 · 哪吒之魔童降世 · 小王子 · 大闹天宫 |
| 🎨 绘本花园 Picture Book Garden (6) | 野兽国 · 好饿的毛毛虫 · 猜猜我有多爱你 · 爱心树 · 彼得兔的故事 · 团圆 |

The ten classics are a starting list, not an agreed ranking; the map says so. To change the list, edit `RAW` in
`lit/data.js` (a district holds as many works as it has sites in `PLAN` of `lit/world.js`: 10 / 6 / 6 / 6).

Each work's card: what it is, who made it and when, one or two sentences on what it is about (written here — nothing
is quoted from works still in copyright, and no cover art or stills are used), three threads, one question to carry
in, and the doors it leads to — at least one into another district (哈姆雷特 → 狮子王, 白鲸 → 少年派, 红楼梦 → 团圆 …).
「我读过了 / 我看过了」 is kept on the device (`minest.literature.seen.v1`) and counted on the map.

## How it is built

- `lit/world.js` — the island: a round island, a square with an open book, four streets, a house per work in its
  district's style (stone book-houses on a hill · brick cinemas with a marquee · cabins under tall roofs in a forest ·
  small bright houses behind hedges). The block and tile tables are the Philosophers' Island's own.
- `../philosophers-island/pi-world/textures.js`, `mesher.js`, `vendor/three.min.js` — used as they are, not copied.
- `lit/app.js` — walking (W A S D / arrows, drag to look, Space to jump, a joystick on touch screens), labels and
  rings, the card, the map (🧭 or M).

## Controls

Walk into a house and press **E** (or tap the yellow bar); tap a ring from afar to go to that door, from near to open
the work; **M** opens the map; **Esc** closes.

Tests: `node --test tests/literature-world/*.cjs`.
