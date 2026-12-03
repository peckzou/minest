# 威尼斯 · Venice 体素世界

Minest "My World" 的一键世界之一，打开 `venice.html`，或在 My World 里从「一键世界」进入。引擎在 `venice-world/`，只用本地 `vendor/three.min.js`。

## 内容
- 大运河、民居和宫殿式住宅、地标建筑、贡多拉；昼夜循环。
- 民居和宫殿式住宅的门是门洞：一楼是一间房（木地板，高 4 格），从门直接走进去（130 栋可进入，`world.buildings` 的 `enter`）。地标建筑不可进入。

## My World 控制台（与圣托里尼同一标准）
- Walk in / 视角 / 地点：步行、飞行、贡多拉、全局视角。
- 建筑：选中、移动、旋转、删除、还原、撤销 / 重做、重置场景 / 恢复修改，自动保存（`minest.world.venice.bld.v1`）。
- 陈列：每栋可进入的建筑门边有一个展位，把 My World 看板里的卡片挂上去（`minest.world.venice.disp.v1`）。
- 导览：镜头依次飞到每栋建筑门前，可暂停、上一站、下一站、结束。
- Run：沿大运河跑一遍看板上的卡片。
- 移动端：像素比上限 1.5，不开抗锯齿，页面隐藏或关闭后不再渲染。

## 构建与测试
- 源码在 `tools/myworld/voxel-shell/`；`python3 tools/myworld/build_world_shells.py`，再 `python3 tools/voxel-venice/patch_venice.py`（可重复运行）。
- `node --test tests/world-standard/venice.test.cjs tests/world-standard/buildings.test.cjs`
- 说明：`DOCS/one-tap-worlds-exhibit-tour-20261202.txt`
