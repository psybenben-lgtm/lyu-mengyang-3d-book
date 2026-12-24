# 中国足球小将 · 十周年 3D 探索乐园 — 总包改版交接文档

> **给接手本项目的总包负责人（平面设计 / 空间布局 / 交互与架构总控）**：
> 本目录是从上一阶段稳定基线完整拷贝出来的**独立改版工作区**。你拥有本目录内的**最高设计与代码重构权限**，目标是把整体视觉、布局、UI、交互与流畅度提升到「大地图一眼清晰高级、近景交互好玩可爱精致、运行丝滑不卡顿」的交付水准。

---

## 一、你的权限边界与核心底线

### 1. 你可以自由大改的一切（全权放开）
- **整体布局与空间规划**：大地图形状、7 大分区位置/大小/朝向、道路动线、水域与植被疏密、比例尺，均可推倒重排。
- **UI 与平面视觉**：HUD、手绘小地图、底部导览栏、展区卡片、事件气泡、抽卡/背包界面、字体与配色体系，均可整体重做升级。
- **相机、跳转与交互逻辑**：鸟瞰/中景/近景切换节奏、聚焦隔离逻辑、点击/漫游/切站交互体验，均可重新设计。
- **3D 资产与底层代码架构**：可重构 `lr-world/src/` 任意模块、优化渲染管线与 LOD、调整材质/光照/后处理，或对现有 `.glb` 模型进行二次适配、缩放、裁剪与压缩。

### 2. 必须守住的 4 条底线
1. **横屏主体验**：以桌面端 / 平板横屏（16:9）为核心构图比例。
2. **画风延续**：保持温暖明亮的「绘本黏土 / 手账微缩沙盘」美术气质（柔和哑光黏土质感、清爽草地与暖砂路，拒绝灰暗脏乱或硬科幻风）。
3. **复用核心 3D 资产**：沿用并盘活 `lr-world/public/models/` 中已有的小将角色、抽卡、2034杯、04远征6站模型、05荣耀广场等 3D 模型（可自由改比例、朝向、材质表现与场景组合）。
4. **流畅性能 + 安全边界**：
   - 保证浏览器打开与漫游丝滑不卡顿（注意控制 Draw Calls、阴影范围、大贴图与大 GLB 体积）。
   - **只在本副本目录内修改**，严禁触碰上级或其他兄弟存档目录；未收到用户明确指令前**不要执行 `git commit` / `git push`**。

---

## 二、当前基线现状（已完成内容速览）

- **主工程路径**：`lr-world/`（Vite + Three.js）
- **本地启动**：双击根目录 `启动_中国足球小将3D探索乐园_v13全景沙盘.bat`；开发/构建命令位于 `lr-world/` 下（`npm.cmd run dev` / `npm.cmd run build`）。
- **现有 7 大分区与双体系结构**：
  1. **01 入园欢迎站 (`entrance`)**：南门蓝金拱门、签到亭、全息 5 角色切换圆台（`src/scenes/entranceScene.js`）。
  2. **02 星光抽卡台 (`gacha`)**：中央广场扭蛋塔、射门靶心踏板、票亭、5 位小将立卡 + 完整抽卡拆包/卡册系统（`src/gachaScene.js`、`src/ui/gachaOverlay.js`）。
  3. **03 2034杯·成长看台 (`stadium_2034` / `cup2034`)**：
     - 远景大地图显示精简体育馆壳体（`stadium2034Scene.js`）；
     - 近景进入切换为新版「六届立体赛历」交互场（`cup2034Scene.js`），并自动隐藏邻近更衣室防穿帮。
  4. **04 远征列车北弧（6 大实机事件）**：
     - 从西到东：`star_cup`（2018 星空杯）、`italy_flip`（2026 意大利空翻）、`lamasia_2026`（2026 拉玛西亚）、`pitch`（2026 Brava 点球）、`espanyol_2026`（2026 西班牙人）、`surf_cup`（2026 冲浪杯）。
     - **双体系设计**：大鸟瞰与中景探索只渲染 6 个轻量缩略 GLB 底座（`zone04ThumbProxy.js`）；点击/到达事件点后开启**聚焦隔离模式**（隐藏邻站、中央抽卡台与周围干扰树），切换为完整交互场景并弹出左右切站按钮（`exhibitNav.js`）。
  5. **05 同行者荣誉 (`brand_reserved`)**：使用新版 `honor_plaza_v2.glb`（`brandPlazaScene.js`），大鸟瞰仅露醒狮雕塑+荣誉拱墙+绿树，拉近展开奖杯陈列台与品牌展台；铺地已调为与园区道路一致的暖砂色。
  6. **06 军工造梦营 (`dream_space`)**：西南角露营共创基地（`dreamSpaceScene.js`）。
  7. **07 出海码头 (`sea_bay`)**：东侧海湾、栈桥与第一视角开船出海（`seaBayScene.js`）。
- **已有完整业务与工具**：
  - 5 位可操控角色切换 + 带球跑/蓄力射门（`character.js`、`dribbleSystem.js`）。
  - 玩家本地存档、编号、收集进度与手账背包（`services/playerStore.js`、`ui/bagAndShowcase.js`）。
  - `F2` 全粒度造景与相机工作台（`studio/studioToggle.js` + `studio/studioInspector.js`）：支持调大展区、远景缩略、87+ 子造景件的位置/旋转/缩放与相机参数，支持拖入外部 `.glb`；正式发版设置 `VITE_ENABLE_STUDIO=false` 即可整块剥离。

---

## 三、关键目录与 3D 资产清单

| 路径 | 说明 |
| :--- | :--- |
| `lr-world/src/main.js` | 主场景装配、渲染循环、相机状态机、聚焦隔离与事件路由 |
| `lr-world/src/config/bookManifest.js` | 全园 7 大分区 & 6 大远征站的坐标、缩放、触发半径与默认相机参数 |
| `lr-world/src/scenes/stageRegistry.js` | 所有 3D 场景板块工厂、事件奖励挂载与 04 缩略代理绑定 |
| `lr-world/src/scenes/districtGrounds.js` | 园区草地条纹底图、暖砂道路、中央庭院与远山 |
| `lr-world/src/scenes/parkScenery.js` | 园区黏土树团、站间分隔小树、暖光路灯与聚焦隔离隐藏逻辑 |
| `lr-world/src/scenes/zone04ThumbProxy.js` | 04 远征 6 站远/中景独立缩略 GLB 代理 |
| `lr-world/src/ui/` | 全套 UI（`lightingControl.js` 顶栏/底栏、`miniMap.js` 小地图、`worldLabels.js` 分区徽章、`eventLabels.js` 04 事件卡片、`exhibitStory.js` 故事画册、`exhibitNav.js` 左右切站、`zoneInfoCard.js` 展区讲解、`bagAndShowcase.js` 背包、`gachaOverlay.js` 抽卡） |
| `lr-world/public/models/` | 现有全部 GLB 资产：`lyu.glb`、`brava-lion.glb`、`brava-rabbit.glb`、`miaomiao-mouse.glb`、`player-v2.glb`、`kuang-header.glb`、`meng-backflip.glb`、`sigismondi-player-v1/v2.glb`、`honor_plaza_v2.glb`、`thumb_star_cup.glb`、`thumb_italy_flip.glb`、`thumb_lamasia_2026.glb`、`thumb_pitch.glb`、`thumb_espanyol_2026.glb`、`thumb_surf_cup.glb` |
| `2026-12-17场景增量交接包/` | 04 远征 6 站及 2034 杯原始交接素材参考 |

---

## 四、给总包的重点突破建议（供参考，可自由发挥）

1. **大地图视觉层次与平面构图**：把 7 大分区在大鸟瞰下的主次节奏、空间留白、地标辨识度与色彩对比做出「一眼惊艳的绘本乐园沙盘感」。
2. **UI 体系统一精修**：统一左上角小地图、右上角功能按钮、底部导览条、展区浮标与交互弹窗的平面设计语言（间距、层级、克制感、不遮挡主体）。
3. **交互趣味与镜头丝滑度**：优化远景 → 中景 → 近景交互的转场节奏、交互反馈动效与点击引导，让「探索 + 打卡 + 抽卡 + 收集」玩起来顺手、可爱、有惊喜。
4. **性能与包体瘦身**：排查大贴图、冗余几何体或过密实时阴影，确保普通电脑浏览器打开秒进、帧率流畅。
