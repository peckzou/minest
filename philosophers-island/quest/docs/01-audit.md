# 01 · 现状审计：已有功能与可复用资产

审计对象：`peckzou/minest` 的 `main`（a75e70b，2026-11-29）。审计只读，没有改动任何已有文件。

## 审计中发现的三件需要先说清的事

1. **岛上没有"背包"。** Minest 里叫背包的是主应用的 Magical Backpack V1.0（`iphone.html` 里的 `MinestBackpack`）。它是 3D 物件的库存：作品、陈列家具、功能物件，放进某个世界或收回来。它不保存知识。岛上与"我学到了什么"最接近的是笔记本（`N`）。所以本方案的知识背包是岛侧新增的，数据形状对齐五张卡片的知识库；与 Magical Backpack 的对接要改主应用，只写进方案（见 05）。
2. **"个人知识库 5.0"在仓库里找不到这个名字。** 最接近的两样是：五张卡片共用的知识库 `MinestKS`（`tools/toolkit/store.js`），以及 `philosophers-island/living-knowledge/` 的「活知识 Living Knowledge」（页面自述"从一份资料长成你自己的知识库"）。本方案按这两样来接。如果 5.0 指的是别的东西，请指给我。
3. **五张卡片在主仓库的 `tools/toolkit/`，不在岛的目录里。** 岛单独打开（只服务 `philosophers-island/`）时够不着它们；从 Minest 仓库根打开时可以。原型两种情况都处理了。

## 五张卡片（Cognitive Toolkit，`tools/toolkit/`）——按现状，不重新定义

一句输入变成一个知识对象（KnowledgeObject），五张卡片读写同一个对象。

| 卡片 | 文件 | 现有功能 |
|---|---|---|
| 01 思想罗盘 Thought Compass（方向） | `cards/compass.js` | 三个可拖动的环：外环知识领域，中环思考角度，内环这个对象的概念。给出定位建议，由用户确认或修改 |
| 02 知识框架 Framework（结构） | `cards/framework.js` | 可编辑的大纲，7 个模板：概念分析、问题分析、亚里士多德四因、苏格拉底式定义、康德认识论、黑格尔发展、系统。四种视图 |
| 03 思维模型 Thinking Models（方法） | `cards/models.js` | 6 个分步模型：因果分析、系统思考、激励分析、多视角、苏格拉底式定义、必要与充分条件。结果由用户的输入组装，不生成 AI 文本 |
| 04 思维实验室 Thinking Lab（体验） | `cards/lab.js` | 微交互实验：柏拉图洞穴、洛克的上锁房间、亚里士多德四因、黑格尔概念等；另列出 `philosophy/models/` 的 140 余个交互模型 |
| 05 知识图谱 Knowledge Graph（连接） | `cards/graph.js` | 概念、笔记、分析、实验及其带类型的关系；可连线、改类型、加注、筛选 |

- **存储**：`MinestKS`，记录 `ko:` 对象、`cc:` 概念、`kr:` 关系、`fwi:` 框架、`mr:` 模型运行；本机 localStorage（前缀 `minest.lab.kw.`），可选云同步。
- **来源标记**：每条记录有 provenance（user / rule / library / ai-*），笔记有 content_kind（我的观点 / 证据 / 我的问题 / 引文…）。
- **给宿主的入口**：`MinestToolkit.open(card, { objectId | input | conceptId, model, lab })`，或 `index.html#ko=<id>&card=<card>`。README 里已经写明"Philosophers' Island 这样的场景可以这样打开它"。

## 岛上已有、可以直接复用的东西

| 类别 | 已有 | 在升级里的角色 |
|---|---|---|
| 场景 | 主岛 20 座馆、现代街区 10 座、社会科学岛 13 座、时光岛（图书馆、光锥、Sphere、词根馆、EC-6 学习馆）；柏拉图洞穴、康德阁楼与散步小径、综合之桥、中央广场、南岸栈桥 | 哲学事件的发生地（见 04 的地点对应） |
| 角色 | 43 位思想者 NPC：对谈（节拍、思想星图、反驳、关系状态）、圆桌对谈、边走边谈、多人圆桌会议 | 任务里的提问者与对手 |
| 引导 | 登岛过场、旅程面板（6 步）、任务板（`B`，按问题推荐思想者）、门口的呼吸光环、罗盘 | 故事模式的入口与导航 |
| 记录 | 笔记本（`N`）：对谈、阅读、模型、课程记录 | 保留不动；知识背包是另一层（理解程度，而不是活动流水） |
| 内容 | 思维手册 100 条（含详解与配图）、馆内书架与时光图书馆、十种读法、互动课程 | 概念的延伸阅读 |
| 视觉 | 全息操作台 7 种模式、火柴人小剧场 43 个、光锥、折叠书、Sphere | 概念动画与回放的素材 |
| 扩展方式 | `zelda-skin.js`、`entry-rings.js`：在 `app.js` 之后加载的独立脚本，通过 `window.__philosophersIsland` 接入 | 本方案照此办理，不改 `app.js` / `portals.js` |

`window.__philosophersIsland` 暴露：`world, player, scene, camera, S, props, portals, teleport, setTime, setMode, interact, journey…`；`portals` 暴露 `openDialogue, openHolo, openHandbook, openNotebook, openTaskBoard, getNotebook…`。空闲按键：`Q`、`Z`。

## 现状与目标之间缺的

- 没有任何"学习事件"的记录：做过什么、错在哪里、什么时候改的，都没有留下。
- 概念只有"看过 / 没看过"，没有理解程度。
- 思想者会讲，但探索者没有需要自己动手解决的问题。
- 五张卡片和岛之间没有连接。
