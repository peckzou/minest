# 06 · 学习事件记录与知识成长回放架构

实现：`quest/quest-core.js`（不依赖页面，可在 Node 里测试；测试在 `quest/tests/quest.test.cjs`）。

## 学习事件日志

只追加，不修改。每条事件：

```
{ id, t, type, run, quest, mode, data }
   id     顺序号
   t      时间
   run    属于哪一次任务（一关可以玩很多次，每次一个 run）
   quest  哪一关
   mode   当时的模式：story / challenge / explore / builder
```

| 事件 | 什么时候写 | data 里有什么 |
|---|---|---|
| `quest.start` / `quest.finish` | 一次任务的开始和结束 | 结束时带小结 |
| `anomaly.found` | 遇到异常 | 文本 |
| `observe` | 每做一种新的观察 | 方式、结果、是否与之前不一致、对当前假设是支持还是反驳 |
| `question.ask` | 提出问题 | 文本、是否自己写的、是否在下判断之前 |
| `card.use` / `card.fail` | 用了五张卡片之一 / 没打开 | 哪张、结果、是否替代步骤 |
| `hypothesis.set` | 第一次说出判断 | 判断、把握度 |
| `classify.answer` | 每次分类 | 句子、答案、对错、是不是第一次尝试 |
| `predict` | 做预测 | 是否从说法里正确推出 |
| `tool.use` / `tool.unlock` | 用了工具 / 解锁 | 工具、是否站得住、情境（story / challenge / free / transfer） |
| `reasoning.error` | 任何一步错了 | 错在哪里、哪一步 |
| `judgement.revise` | 看过证据后再判断 | 前后判断、把握度、是否改变、是否朝证据方向、把握度是否合理 |
| `concept.gain` / `concept.level` / `concept.use` / `concept.correct` | 概念的获得、理解加深、应用、误解修正 | 概念、前后等级、原因 |
| `link.make` | 建立概念联系 | 两端、类型、理由 |
| `backpack.add` | 新东西进背包 | 种类 |
| `transfer.attempt` | 迁移题 | 题目、成败、看了几次提示、分对几句 |
| `reflect` | 写反思 | 文本、指出的是哪一步、是否说中 |
| `challenge.pass` | 通过一个挑战 | 挑战 |

界面操作（打开面板、切换页面）不产生有分量的事件。

## 里程碑

日志写入时顺带记下每种"第一次"：

- 初始知识状态（空白）
- 第一次发现概念
- 第一次提出哲学问题
- 第一次使用思想工具（含卡片）
- 第一次推理错误
- 第一次修正观点
- 第一次建立概念联系
- 第一次成功迁移应用

## 从日志派生的三样东西

日志是唯一的事实来源，下面三样都可以从它重算：

1. **知识背包**（当前状态）：概念的等级、应用次数、修正、联系。
2. **六项能力**（`abilities()`）：逐条事件按规则给证据，每条证据带着事件号和一句人话。见 02 的表。
3. **回放帧**（`replay(runId?)`）：见下。

## 知识成长回放

`replay()` 把日志从头走一遍，每条有意义的事件生成一帧。一帧 = 这一步发生了什么 + 此刻的知识网络：

```
frame { i, t, type, title, text, first, nodes[], links[] }
node  { id, kind, label, level, born }     kind: observation / question / reasoning / tool / concept / transfer / reflection
link  { from, to, type, born }             type: about / answers / tests / revises / leads-to / supports / applied …
```

- 第 0 帧永远是"登岛时：一片空白"。
- 节点按出现的顺序加入：异常 → 观察（连到异常）→ 问题 → 卡片 / 工具（连到它检验的假设）→ 假设 → 修正后的判断（连到旧判断）→ 概念 → 概念之间的联系 → 迁移（概念连到新问题）→ 反思。
- 概念节点的大小随理解程度变。
- 每一帧标出它是不是某个里程碑。

**界面**（面板里的"成长回放"）：一块画布画网络，一条滑杆，一个"从头回放"；下面是逐步列表（点一行跳到那一帧）和里程碑清单。可以看全部记录，也可以只看某一次任务。当前帧新出现的节点和连线会高亮。

**它怎样"真实反映思考过程"**：回放里出现的每一样东西都对应玩家真的做过的一步，包括错的。先说"桨是弯的"、分类分错、预测没中、后来改了，这些在回放里都在，而且顺序就是当时的顺序。没有任何一帧是为了好看补出来的。

## 数据去向

- 本机：`localStorage` `minest.pi.quest.v1`。
- 导出：完整记录 JSON；背包 Markdown。
- 同步：本轮没有做云同步。建议照五张卡片的做法，用 Minest 已有的登录，放在 `users/{uid}/focusboard/` 下自己的一个文档里，不进看板文档。
