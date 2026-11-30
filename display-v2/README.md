# Minest Universal Display System — V2 (`display-v2/`)

三级解耦视觉呈现体系与实时装配工作台（MVP A–D 完整实现）：
1. **Item Carrier（单体载体）**：`wood-plaque`（雕花木牌）、`crystal-sphere`（内雕水晶球）、`material-card`（立体材质卡）
2. **Display Structure（陈列装置）**：`holo-wall`（弧形全息屏幕墙）、`modular-shelf`（模块化多层展架）、`orbital-carousel`（同心行星旋转轨道）
3. **Exhibition Space（展览空间）**：中央 Gallery 展厅（4 套灯光预设、3 种地面材质、Orbit 环绕 + Walk 第一人称漫步、跨装置防碰撞移动、距离分级 LOD）

## 目录结构
- `core/schema.js`：内容只读投影（`Board → Column → Card`）、30 项混合验收样本、V2 配置导入/导出、跨 List 模板套用
- `core/adapters.js`：`Display Adapter` 能力声明与约束求解、自动转换底座补全（全息托环/黄铜防滚圈/微倾支架/磁浮托盘）、无碰撞 `Composition Engine`
- `core/motion.js`：`Unified Motion` 父子独立运动叠加、面向相机的可读朝向实时补偿、悬停减速/点击暂停聚焦/平滑恢复、`reducedMotion`
- `core/history.js`：连续滑杆合并式 Undo/Redo 命令栈、`localStorage` + `MinestV2Bridge` 双通道持久化、三级独立模板库
- `render/textures.js`：基于内容哈希缓存的高清 CJK/Latin 排版与凹凸/内雕/霓虹贴图烘焙器（零每帧 Canvas 重绘）
- `render/carriers.js`：共享几何体池的 3D 单体载体与底座渲染器
- `render/displays.js`：3D 动静态陈列装置渲染器
- `render/exhibition.js`：3D Gallery 展览空间、射线拾取、插槽拖拽换位与性能遥测
- `studio/app.js` / `studio.css` / `index.html`：Visual Studio 三栏实时工作台

## 本地运行与测试
```bash
# 运行核心协议与 30 项混合样本验收单元测试
node --test tests/display-v2/v2.test.mjs

# 启动静态预览服务（零构建）
python3 -m http.server 8192
# 浏览器打开 http://127.0.0.1:8192/display-v2/
```
