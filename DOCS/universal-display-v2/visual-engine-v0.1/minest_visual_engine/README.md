# Minest Visual Engine — 开发蓝图 v0.1

> 头脑风暴阶段的候选架构，不是已确认的实现规格。2026-11-29

![六层架构](assets/architecture.svg)

## 01 产品定位

Minest 是以 Keyword / Item / List 为核心的本地优先内容呈现平台。内容与表现分离：用户或 Agent 提供结构化内容，视觉引擎负责将内容映射到载体、材质、布局、动画与交互。不是新字体工具，也不是强制进入 3D 世界。

## 02 六层架构

1 Content：关键词、Item、List、关系、状态、资源引用。

2 Carrier：文字承载物的几何与表面，例如胶囊、卡片、木牌、球体、丝带、石碑。

3 Material：表面视觉和文字附着方式，例如木纹、金属、玻璃、蚀刻、印刷、投影。

4 Layout：多个 Item 的空间安排，例如 Board、Gallery、Cover Flow、旋转墙。

5 Motion：入场、离场、翻转、惯性、物理、粒子；必须可降级。

6 Experience：点击、拖拽、选择、聚焦、展开、键盘与触控操作。

## 03 关键设计原则

内容单一事实源：切换壳不复制 Item。

关键词优先：标题默认最高视觉权重，附加媒体是可选项。

Carrier 与 Material 解耦：同一球体可以用木、金属、玻璃材质。

Layout 与 Motion 解耦：静态模式也必须可用。

离线优先：资源包、已生成视图、基础交互在断网时正常工作。

渐进增强：不支持 WebGL、低端设备或减少动态效果时退化为可读列表。

## 04 数据模型与接口

采用版本化 JSON Schema；Item 拥有稳定 ID、title、subtitle、tags、groupId、status、relations、assets。ViewPreset 独立保存 carrier、material、layout、motion、interaction、accessibility。渲染流程：Validate → Normalize → Resolve assets → Layout → Render → Bind interactions。

不要把颜色、模型路径或动画直接写入内容本体。

## 05 资源与离线策略

本地资源目录：carriers/、materials/、motions/、thumbnails/、fonts/。每个资源包提供 manifest（版本、许可、哈希、体积、兼容性）。

基础包随 App 安装；高级包按需下载后离线缓存。资源包大小、纹理分辨率和内存预算需真机测量，不预设无限离线资源。

用户内容使用本地数据库；云同步可选，不能阻塞本地编辑。

## 06 现有资产映射

Board / 带 Cover 看板 / 图片看板 → Layout。

Pinterest / Apple Photos 风格浏览 → Gallery Layout。

iTunes Cover Flow / 动态墙 / 球面滚动 → Layout + Motion。

胶囊、小卡、大封面、木牌、球体 → Carrier。

金属、Pokemon 风格装饰、玻璃、木纹 → Material 或 Carrier+Material 预设。

My World 陈列装置 → 可选展示宿主，不作为第一阶段依赖。

以上基于用户描述，实际复用能力须代码审计后确认。

## 07 自动化工作流

输入：用户清单或 Agent 整理的结构化数据。

1 校验标题、ID、层级与素材许可。

2 分析数据特征（数量、图片、层级、长度、设备）。

3 从经过验证的 Preset 中推荐 2–4 种壳。

4 在本地渲染预览，记录性能和可读性。

5 用户选择、微调、保存 ViewPreset。

6 导出可离线使用的内容包。

AI 只负责建议/结构化；基础展示不依赖实时 AI。

## 08 MVP 与验收

MVP 仅使用 100 个英语单词作为同一份测试数据。

先做 3 种 Carrier（无边框文本、卡片、木牌），3 种 Material（纸、木、金属），2 种 Layout（List、Grid），2 种 Motion（None、Flip/Fade）。

验收：切换 Preset 不丢内容；断网可打开；100 Item 滚动流畅；文字长短自适应；VoiceOver/键盘可访问；减少动态效果时仍可操作；数据导出/导入一致。

以上是建议验证范围，不代表现有代码已实现。

## 09 风险与边界

组合爆炸：并非所有 Carrier×Material×Layout×Motion 组合都兼容，建立兼容矩阵和白名单。

可读性：3D/粒子特效不可牺牲关键词可读性。

性能：列表采用虚拟化/实例复用，重型 3D Viewer 按需实例化。

版权：外部图片、Pokemon 风格资源与字体需要许可审查，不能直接复用受保护素材。

安全：第三方工具/插件未来必须沙盒化和权限隔离。

## 10 开发阶段

Phase 0：只读审计现有 Minest 组件与数据格式，输出复用清单。

Phase 1：定义 Item 与 ViewPreset Schema，做最小渲染适配器。

Phase 2：完成三种载体、三种材质、两种布局及离线预览。

Phase 3：接入现有 Board、Gallery、Cover Flow，逐个做回归测试。

Phase 4：加入 Agent 推荐与资源包系统。

Phase 5：探索第三方扩展接口。

任何对原仓库的修改、部署或发布都需单独授权。

![数据流](assets/pipeline.svg)

![组合模型](assets/composition.svg)
