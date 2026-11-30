# Minest Universal Display System V2 — 只读仓库审计与差距分析报告

**审计日期**：2026-11-29  
**审计范围**：`/Users/cece/Documents/minest`（工作树 `HEAD: trinity/student-life @ 83d9a37b` 及远端主干 `origin/main @ be5a9834`，全程只读，零文件改动）  
**对照基线**：`Minest_Universal_Display_System_V2.zip`（概念开发蓝图 v2.0）

---

## 1. 核心发现与工程基线预警

> [!WARNING]
> **分支偏离预警（首要工程风险）**：当前工作目录检出在 `trinity/student-life` 分支（基于 11 月 10 日的 `f7def256` 分叉，存在 16 个未提交修改文件及多处未跟踪目录），而 `origin/main`（`be5a9834`，11 月 29 日）在此期间已合入 **3,002 个文件变更**，包含大量 V1/2.0 视觉与陈列核心模块（`v2-bridge/`、`ui/world-displays.js`、`ui/world-machines.js`、`ui/world-textcraft.js`、`card-styles-3/`、`cards-2/`、`dynamic-2/`、`holo-lab-2/`、`hologram-2/`、`type3d-2/`、`spatial-home/`、`dream-workshop/`）。**V2 开发绝不能直接从当前未同步的 `trinity/student-life` 工作树起步，必须基于 `origin/main` 建立独立分支或独立子目录。**

从整体架构来看，Minest 仓库**并非从零开始**：仓库内已经积累了极其丰富的卡片材质、3D 文字工坊、动态卡片序列、机械陈列装置与三维空间房间，但它们目前呈**“多套独立垂直孤岛（Vertical Silos）”**分布——每一套引擎各自硬编码了载体外观、槽位尺寸与运动逻辑，彼此之间无法跨渲染器自由拼装。

```mermaid
flowchart TB
    subgraph Current["现状：多套垂直孤岛（origin/main）"]
        direction LR
        B["Board / Column / Card\n(MinestAI + Cloud Merge)"]
        S1["My World 2.5D/SVG\nworld_items.js\n14 载体 × 16 展具"]
        S2["体素 3D 陈列引擎\nworld-displays + machines + textcraft\n11 静态展具 + 11 机械装置 + 8 文字工艺"]
        S3["动态卡片套件\ncards-2 + tools/helix-cards\nCoverFlow / Helix / Globes 等"]
        S4["卡片风格工坊\ncard-styles-3\nCSS 3D 材质与调校"]
        S5["空间房间与展馆\nspatial-home / trinity / study / dream-workshop"]
        B --> S1
        B --> S2
        B --> S3
        B --> S4
        B --> S5
    end

    subgraph Target["V2 目标：横向六层能力 × 纵向三级解耦体系"]
        direction LR
        CM["Content Model\n稳定 Item ID / 引用不复制"]
        L1["Level 1: Item Carrier\n木牌 / 水晶球 / 卡片\n(Item Renderer + Adapter 声明)"]
        L2["Level 2: Display Structure\n全息屏 / 模块化展架 / 旋转轨道\n(Composition + Unified Motion)"]
        L3["Level 3: Exhibition Space\nGallery / Museum / My World\n(Space Manager + 灯光/相机/LOD)"]
        VS["Visual Studio\n三栏实时装配 + Undo/Redo + 三级独立模板"]
        CM --> L1 --> L2 --> L3
        VS -.-> L1
        VS -.-> L2
        VS -.-> L3
    end
```

---

## 2. 现有相关资产全景盘点

下表汇总了当前仓库（工作树磁盘文件与 `origin/main` 分支）可直接复用或参考的核心资产：

| 对应层级 | 模块 / 路径 | 渲染技术栈 | 已有能力 | 关键局限（对照 V2） |
| :--- | :--- | :--- | :--- | :--- |
| **内容与桥接** | [default_boards_extracted.json](file:///Users/cece/Documents/minest/default_boards_extracted.json)、[reliable-sync-and-flow-428.txt](file:///Users/cece/Documents/minest/DOCS/reliable-sync-and-flow-428.txt) | JSON / IndexedDB / Firestore | `Board → Column(List) → Card → stack / checklistItems` 稳定 ID；具备三路合并（3-way merge）与离线恢复日志 | 学习状态仅散落为 `complete` / `mastery`；无独立的视觉配置 schema 版本校验器 |
| **跨框桥接** | `origin/main:v2-bridge/bridge.js`、`origin/main:tools/v2-routes/v2-routes.js`、[board-bridge.js](file:///Users/cece/Documents/minest/tools/helix-cards/board-bridge.js) | `postMessage` / Live Polling | 解决 Web 与 iOS 原生 `file://` 跨源存储隔离：iframe 子页面通过 `MinestV2Bridge.hello()/send()` 读写宿主看板与 `localStorage`，不复制卡片 | 仅传递原始 `boards` 与键值，尚未标准化 V2 的 `items / displays / exhibition` 协议 |
| **Level 1 单体载体** | `origin/main:tools/live-perf/world_items.js` (`MinestItems`) | CSS 2.5D / SVG 等轴测贴片 | 已定义 9 类通用载体（`orb`、`crystal`、`cube`、`card`、`pin`、`wblock`、`plaque`、`sculpt`、`print`）+ 5 类内容载体，通过 `<listId>/<cardId>` 引用原卡 | 基于 CSS/SVG 2.5D 部件拼装，仅支持 90° 四向旋转贴图，非实时 Three.js 3D 网格载体 |
| **Level 1 立体文字** | `origin/main:ui/world-textcraft.js`、`origin/main:type3d-2/` | Three.js (r128 / 0.187) | `world-textcraft` 支持字素切分、按字数自动分档（1–32 实体字 / 33–120 牌匾 / 长文标题+阅读器）及 8 种工艺网格；`type3d-2` 含 23 种打字视觉世界 | `textcraft` 生成的是独立展品块（`kind: "text"`），不能作为通用子级 `Item Carrier` 插入任意旋转轨道或全息屏插槽 |
| **Level 1 材质卡片** | `origin/main:card-styles-3/studio.js`、[globes-cards.js](file:///Users/cece/Documents/minest/tools/helix-cards/globes-cards.js) | CSS 3D / Three.js | `card-styles-3` 含数十种卡片材质（胡桃木、瓷器、鎏金、彩绘玻璃等）与厚度/调色盘；`globes-cards.js` 实现了高拟真 Three.js 折射水晶球、金属刻字环与木/大理石底座拆装编辑器 | `card-styles-3` 为 DOM/CSS 渲染；`globes-cards` 的水晶球与自身货架强绑定，未拆出独立可复用的 `CrystalSphereCarrier` |
| **Level 2 静态陈列** | `origin/main:ui/world-displays.js` (`MinestVoxelDisplays` v70) | Three.js 体素网格 | 11 种三维静态展具（画架、画廊墙、沙龙墙、书架、玻璃展柜、展台、玻璃展台、领奖台、模型桌、时间线、宝箱），声明式 `slots` + 4 套主题 + 单步撤销 | 插槽模式固定为 `frame` / `book` / `relic` 三种内部绘制方式，不支持挂载外部异构 `Item Carrier`（如水晶球+木牌混排） |
| **Level 2 动态陈列** | `origin/main:ui/world-machines.js` (`MinestMachines` v4)、[helix-cards.js](file:///Users/cece/Documents/minest/tools/helix-cards/helix-cards.js)、`origin/main:holo-lab-2/v2.js` | Three.js / Canvas / WebGL | `world-machines` 含 11 种目录（明信片转架、Rolodex、翻页转轮、循环升降架、摩天轮、文字滚筒等），带惯性阻尼物理（`spin`/`drive`）与抽卡回槽；`helix-cards` 支持螺旋/丝带轨道；`holo-lab-2` 含全息环与星图 | 每个动态装置内部写死卡片尺寸（如 `CAR.cw=0.25, ch=0.36`）；缺乏父子独立运动叠加与面向相机的可读朝向实时补偿 |
| **Level 3 展览空间** | `origin/main:spatial-home/`、[trinity](file:///Users/cece/Documents/minest/trinity)、`origin/main:study/`、[anchor-gallery.html](file:///Users/cece/Documents/minest/anchor-gallery.html) | Three.js (r128) / DOM | `spatial-home` 已实现多环境切换、锚点迁移、表面射线吸附（地面/桌面/墙面）、碰撞检测、昼夜光照与 `MinestBackpack`（`bp:home:<env>` 云同步）；[patch_trinity.py](file:///Users/cece/Documents/minest/trinity/tools/patch_trinity.py) 与 `study` 实现了 3D 展厅与 My World 双向穿梭 | `MinestBackpack` 目前仅挂接了部分静态物与 4 种早期机器；缺少标准化的 Gallery 资源预算器（LOD/视锥裁剪/按需实例化）与多装置统一编排管理 |
| **编辑器 Studio** | `origin/main:dream-workshop/`、`origin/main:tools/voxel/console77.js`、[world-editor-camera.js](file:///Users/cece/Documents/minest/ui/world-editor-camera.js) | Three.js + React / Vanilla UI | `dream-workshop` 具备左工具栏 + 中间实时 3D 沙盒 + 时间轴 + 完整 Undo/Redo；`world-editor-camera.js` 提供平滑 Orbit/Pan/Focus 编辑相机 | 面向剧场叙事或体素建造，尚无面向 **List → Item → Display → Gallery** 流水线的三栏参数化 **Visual Studio** 与三级独立模板系统 |

---

## 3. 对照 V2 七大核心模块的逐项差距矩阵（Gap Matrix）

| V2 核心模块 | 现状成熟度 | 已具备基础 | 核心差距（Gap） | 改造/新建建议 |
| :--- | :---: | :--- | :--- | :--- |
| **1. Content Model** | **75%** | `Board/Column/Card` 稳定 ID；`<listId>/<cardId>` 引用约定已在 `MinestItems`、`world-displays`、`MinestBoardBridge` 验证；具备完善的云端三路合并 | 缺少统一的只读投影层将 `Card`（含 `stack`、`checklistItems`、`cover`、`mastery`）映射为标准 V2 `ContentItem`；视觉模板配置与场景实例状态尚未拆分为独立 schema | **薄封装复用**：不改动宿主 Board 存储，在 `MinestV2Bridge` 之上建立 `ContentProjection` 只读映射层 + V2 JSON Schema 校验器 |
| **2. Item Renderer** | **45%** | `globes-cards.js` 有完整 Three.js 水晶球与刻字材质；`world-textcraft.js` 有 CJK/Latin 字素排版、长度分级（实体/牌匾/摘要）与 Canvas 贴图/凹凸逻辑 | 现有卡片、木牌、水晶球分散在 CSS 与多个不同 Three.js 版本（r128 vs 0.187）中；缺少统一 Three.js 场景图下的参数化 `ItemCarrier` 基类（几何体 + PBR/物理材质 + 文字贴附/内雕 + 局部微动画） | **新建统一核心，抽取现有算法**：统一在同一 Three.js 版本上构建 `PlaqueCarrier`（木牌）、`CrystalSphereCarrier`（复用 `globes-cards` 光学与底座思路）、`CardCarrier`（双面厚度材质卡），复用 `textcraft` 的文本分级与 Canvas SDF/凹凸贴图 |
| **3. Display Adapter** | **15%** | `spatial-home` 有基础放置面类型（`floor/wall/desk`）；`world-displays` 有固定 `slots` 坐标 | **最大架构空白**：目前没有任何模块同时声明 `Item` 侧能力契约（`bounds`、`readableFace`、`anchors`、`supports`、安全边距）与 `Display` 侧插槽约束（容量、支撑方式、尺寸上下限），也没有不兼容组合时的**自动托盘/底座/挂架转换器（Fallback Mount）** | **全新设计核心协议**：优先定义轻量化 TypeScript/JS 纯数据协议 `ItemAdapterSpec` 与 `DisplaySlotConstraint`，编写纯函数兼容性求解器与底座/挂架自动补全器（可在 Node 下单测） |
| **4. Composition Engine** | **35%** | `world-displays` 有行规划与网格排布；`MinestItems` 有基于文本长度/类型的智能推荐；`spatial-home` 有 AABB 碰撞检测 | 现有自动排布假设所有槽位内物体尺寸一致；不支持**混合材质/异构包围盒**（例如同一展架混放扁平卡片、宽木牌与球体）的自适应缩放、最小安全间距（`minGap`）、视线遮挡检查与溢出分页 | **新建纯几何编排层**：基于 `ItemAdapterSpec.bounds` 实现插槽/路径自适应缩放（保持文字最小可读字高）、AABB/球体防碰撞间距计算与可读性告警提示 |
| **5. Unified Motion** | **30%** | `world-machines.js` 已有优秀的阻尼物理（`spin` / `drive` / `shortWay`）；多处支持 `prefers-reduced-motion` | 父级运动与子级卡片完全耦合；旋转时缺少**可读面朝向补偿（Billboard / Horizon-level / Counter-rotation）**；缺少统一的“悬停减速 → 点击暂停并相机/局部聚焦放大 → 退出平滑恢复原轨道相位”状态机 | **新建协调运动图（Motion Graph）**：每帧按 `WorldTransform = SpaceTransform × DisplaySlotTransform(t) × OrientationCompensation × ItemLocalMotion(t) × FocusOverride` 独立求解，内置 `reduced-motion` 降级 |
| **6. Exhibition Space Manager** | **60%** | `spatial-home` 已解决房间切换、锚点持久化、表面拖拽碰撞与灯光预设；`world-editor-camera.js` 已有 Orbit + Walk 双模态切换雏形 | 缺少专门针对多 `Display Structure` 共存的 Gallery 场景管理器（多装置同时运行时的帧预算调度、距离 LOD、远离时冻结子级微动画、离屏 Canvas 贴图回收） | **轻量化新建 Gallery 宿主**：吸收 `spatial-home` 的摆放/锚点/光照经验与 `world-editor-camera` 的 Orbit+Walk 导航，内置 `InstancedMesh` 批处理与按距离分级更新调度 |
| **7. Visual Studio** | **35%** | `card-styles-3` 有材质调校面板；`dream-workshop` 有三栏沙盒与命令栈撤销/重做 | 缺少贯穿三级（Item 模板 / Display 模板 / Exhibition 模板）的统一装配工作台；目前更换装置往往意味着切换页面，无法在同一画布内无损切换装置并把模板一键套用到新 List | **新建三栏实时装配台**：采用命令模式（Command Stack Undo/Redo），左侧资产/预设库、中间实时 WebGL 预览、右侧三级属性层级树，支持随时回退任一层级修改并导出独立模板 |

---

## 4. 关键工程与性能约束（实施必读）

> [!IMPORTANT]
> **宿主单页 22.5 MB 静态预算红线**：审计 `origin/main:tools/perf/budget.json` 发现，主入口文件（[index.html](file:///Users/cece/Documents/minest/index.html)、[iphone.html](file:///Users/cece/Documents/minest/iphone.html)、[ipad.html](file:///Users/cece/Documents/minest/ipad.html)、[iPhoneDuo.html](file:///Users/cece/Documents/minest/iPhoneDuo.html)）单文件体积已达 **21.6 MB – 22.5 MB**，页面内已有 **59–65 个全局 `MutationObserver`** 和 **76–82 个高频定时器**，且受 CI 静态体积增长上限（`bytesGrowth: 0.05`）与首屏 Dock 加载时限（7s–12s）严格门禁保护。

因此在工程落地上必须遵循以下四条准则：

1. **严禁内联注入主 HTML，必须走 `v2-routes` + `v2-bridge` 独立子应用架构**：参照近期 `cards-2/`、`dynamic-2/`、`holo-lab-2/` 的成熟做法，将 V2 构建为独立静态路由目录（如 `display-v2/` 或 `visual-studio-v2/`），通过 `MinestV2Bridge` 与主应用及 iOS `WKWebView`（`file://`）通信，对主包实现 **0 字节体积膨胀**（主应用仅需在路由表增加一个轻量入口）。
2. **统一 Three.js 运行时版本**：仓库内目前并存 `vendor/three.min.js`（r128 全局脚本）与现代 ES Module 版 Three.js（`0.187` / Vite 构建，见 `wed-studio` 与 `type3d-2`）。`spatial-home/README.md` 已明确记录过两份 Three.js 实例混用会导致网格无法共享场景。V2 独立子目录应统一采用单一 ES Module Three.js 实例。
3. **文字贴图图集化（Atlas / 按需重绘）与几何体共享**：验收样本要求 **30 个混合材质 Item 同场切换三个装置并放入同一 Gallery**。若每个 Item 每帧重绘独立高分 Canvas2D 纹理，在移动端 Safari / WKWebView 会迅速触发显存压力。必须只在文本或文字工艺变更时烘焙贴图（含 Mipmap + 各向异性过滤），静态帧零纹理上传；相同载体外壳与底座几何体全局共享材质/BufferGeometry。
4. **原生与多端存储兼容**：模板与展厅存档应写入统一的命名空间键（如 `v2:tpl:item:*`、`v2:tpl:display:*`、`v2:exhibition:<id>`），在嵌入模式下经 `MinestV2Bridge.send('ls', ...)` 或 `MinestKnowledge` 落盘，天然继承主应用已有的云同步与离线保护机制，同时保证脱离宿主单独打开时也能用本地示例/缓存 List 运行。

---

## 5. MVP A–D 分阶段实施建议路线

| 阶段 | 目标交付物 | 复用与新建策略 | 验收关键点 |
| :--- | :--- | :--- | :--- |
| **Phase 0：基线对齐与协议层** | 独立目录脚手架 + `ContentProjection` + `DisplayAdapter` 纯函数库 + 单测 | 基于 `origin/main` 检出新分支；接入 `v2-bridge/bridge.js`；纯逻辑层（Adapter 匹配、包围盒缩放、防碰撞布局、撤销栈）零 DOM 依赖，支持 Node 直接单测 | 输入 [specs/example-config.json](file:///Users/cece/.gemini/antigravity/brain/a0027d88-74c9-43a2-95f8-53d034362ba9/.user_uploaded/media_1796003108934_8f18027e.zip) 结构与真实 Minest 看板 30 张混合卡片，ID 零改变、原看板零污染 |
| **MVP A：三级载体与静态装置闭环** | 3 类 Item Carrier（木牌、水晶球、卡片）× 2 类静态 Display（全息屏墙、模块化陈列架） | 吸收 `globes-cards` 折射球/刻字底座、`card-styles-3` 双面材质卡、`world-textcraft` 字数自适应排版；实现自动编排、槽位拖拽互换与不兼容载体底座自动补全（如水晶球上展架自动生成托圈） | 30 个混合材质 Item 一键装载、无穿模碰撞、文字在各尺寸下清晰可读、支持手动拖拽换位与点击查看原卡 |
| **MVP B：动态旋转轨道与协调运动** | `OrbitalCarouselDisplay`（旋转轨道）+ `UnifiedMotion` 协调器 | 吸收 `world-machines.js` 的惯性/阻尼控制，新增父级公转 + 子级自转/微浮 + 面向相机可读朝向补偿（`camera-facing` / `front` 姿态修正）+ 悬停减速/点击聚焦暂停/恢复状态机 + `prefers-reduced-motion` | 30 个异构 Item 在轨道运动中不互相擦碰、文字始终朝向可读区间、选中聚焦平滑且退出后回到原轨道槽位 |
| **MVP C：Gallery 展览空间整合** | `ExhibitionSpace`（Gallery 展厅）容纳上述 3 个装置同时运行 | 吸收 `spatial-home` 的地面/墙面射线摆放与光照预设，以及 `world-editor-camera` 的 Orbit + Walk 双导航模式；加入按距离冻结远端微动画与序列化保存/重开 | 同一 Gallery 内同时摆放全息屏、模块化展架、旋转轨道并自由移动旋转，切换灯光预设，刷新/重开后完整复原 |
| **MVP D：Visual Studio 实时工作台** | 左素材参数 / 中实时 3D 预览 / 右层级属性面板 + Undo/Redo + 独立模板库 | 命令栈管理所有参数与位置变更；分离保存 `ItemTemplate`、`DisplayTemplate`、`ExhibitionTemplate`，支持将同一套视觉模板一键套用到任意新 List | 任意参数实时生效、多步撤销/重做无状态残留、切换新 List 时内容即时替换且原 List 数据与 Item ID 保持不变 |

---

## 6. 待确认架构决策（进入开发前需你拍板）

1. **分支与代码放置策略**：是否确认基于最新的 `origin/main`（`be5a9834`）新建独立功能分支（例如 `feat/universal-display-v2`），并在独立子目录（如 `display-v2/`）中开发，保持当前 `trinity/student-life` 分支及主应用 `index.html` 原封不动？
2. **构建形态偏好**：倾向于采用**零构建原生 ES Modules + 仓库现有 Three.js**（像 `spatial-home/`、`cards-2/`、`holo-lab-2/` 一样直接静态服务即可运行，调试与集成最轻快），还是采用 **TypeScript + Vite 子工程编译产物提交**（像 `tools/typing-worlds-2-app` → `type3d-2/` 一样，类型约束更强但每次改动需 build）？
3. **归档与下一步动作**：是否先将本次 `Minest_Universal_Display_System_V2.zip` 蓝图与本差距报告归档至新分支文档目录，然后先启动 **MVP A（含 Phase 0 协议层）** 的详细实施方案审批？
