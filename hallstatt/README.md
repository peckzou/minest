# 哈尔施塔特 · Hallstatt 体素世界

Minest "My World" 的一键世界之一，打开 `hallstatt.html`，或在 My World 里从「一键世界」进入。引擎在 `hallstatt-world/`，只用本地 `vendor/three.min.js`。

## 内容
- 湖畔木屋、教堂、码头和山坡，昼夜循环。
- 每栋可进入的建筑有门，走到门前点「开门互动」进入室内。

## My World 控制台（与圣托里尼同一标准）
- Walk in / 视角 / 地点：步行、飞行、全局视角。
- 建筑：选中、移动、旋转、删除、还原、撤销 / 重做、重置场景 / 恢复修改，自动保存（`minest.world.hallstatt.bld.v1`）。
- 陈列：每栋可进入的建筑门边有一个展位，把 My World 看板里的卡片挂上去（`minest.world.hallstatt.disp.v1`）。
- 导览：镜头依次飞到每栋建筑门前，可暂停、上一站、下一站、结束。
- 移动端：像素比上限 1.5，不开抗锯齿，页面隐藏或关闭后不再渲染。

## 构建与测试
- 源码在 `tools/myworld/voxel-shell/`；`python3 tools/myworld/build_world_shells.py`，再 `python3 tools/voxel-hallstatt/patch_hallstatt.py`（可重复运行）。
- `node --test tests/world-standard/hallstatt.test.cjs tests/world-standard/buildings.test.cjs`
- 说明：`DOCS/one-tap-worlds-exhibit-tour-20261202.txt`
