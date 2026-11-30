# 哲学岛 · 思想之旅（Quest）

岛的一个附加层：把可逛的哲学场景变成能亲手解决问题、并留下完整学习记录的探索游戏。不改岛原有的任何东西。

- **打开**：岛上按 `Q`，或点左侧的圆键「思」。第一关在南岸栈桥，走近桨旁的问号按 `E`。
- **要从 Minest 仓库根目录起服务**（例如 `python3 -m http.server`，然后打开 `/philosophers-island/philosophers.html`），五张卡片才打得开；单独打开岛时第一关用替代步骤。
- **测试**：`node philosophers-island/quest/tests/quest.test.cjs`
- **去掉它**：删掉 `philosophers.html` 末尾引用 `quest/` 的 5 行。

| 文件 | 内容 |
|---|---|
| `quest-core.js` | 学习事件日志、知识背包、六项能力、里程碑、回放帧（不依赖页面） |
| `quest-data.js` | 十个思想工具、七关目录、第一关、迁移题、挑战、探索点 |
| `quest-ui.js` | 面板：四种模式、背包、工具箱、五张卡片的桥、回放、能力 |
| `quest-level1.js` | 第一关「水中的桨」和栈桥边的那支桨 |
| `quest.css` | 样式，沿用岛上按键与面板的观感 |
| `docs/01`–`08` | 审计、总体设计、模式、关卡目录、集成方案、记录与回放、第一关、计划与验收 |

数据：`localStorage` 的 `minest.pi.quest.v1`；所学内容同时写进五张卡片的知识库（`MinestKS`，provenance: user）。
