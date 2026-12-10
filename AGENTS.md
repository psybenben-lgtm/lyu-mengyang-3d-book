# AGENTS.md · 项目持久记忆锚点与工程铁律（防上下文稀释必读！）

> **最高指令**：任何 AI 代理在修改或新增本项目代码前，**必须先完整阅读本文件与 `docs/ARCHITECTURE_AND_ROADMAP.md`**。绝不允许因对话轮次变长或切换窗口而遗忘以下红线与架构契约！

---

## 一、视觉与交互 5 条绝对红线（严禁退化！）

1. **2.5D 方格手账立体书基因（复刻 `lr.doesbook.kr`）**：
   - 背景永远是铺满 100% 视口的浅暖白细方格手账纸（`#FBFBF9` 纸底 + 微抖动彩铅细线 + 纸纹颗粒），软边界限制确保任何角落、任何屏幕比例**绝不露出画布外黑边**。
   - 开场正俯视（`Pitch 90°`）封面元素全部直接绘制在三维纸面上，点击勾选 `☑` 后 `1.2s` 平滑切入正交 `Pitch 52° / Yaw -32°` 侧向鸟瞰视角，正常探索时相机观察中心死锁主角坐标。
2. **极简清屏，严禁 UI 污染**：
   - 默认玩家态下，全屏常驻 HTML UI **仅允许保留右上角 1 个极简手绘小喇叭**（后续若开启“背包/纪念编号卡”入口，也必须是手绘贴纸风极简小图标，严禁堆放传统后台顶栏、底栏、统计框或调试面板）。
   - 主角头顶**仅悬浮 1 枚红色小倒三角 `▼`**，严禁在角色或 NPC 头顶挂长串文字气泡，地面严禁画死板矩形展位框或虚线导览框。
3. **主角与 3D 场景材质红线**：
   - 主角吕孟洋使用真实 3D 模型（`lr-world/public/models/lyu.glb` + `character.js` 顶点着色器程序化动作），走过地面留下约 `2.5s` 柔和渐隐的左右交替猫爪印。
   - 所有 3D 互动道具表面均为**温暖柔和的哑光黏土/软胶质感**（无粗黑描边壳、无刺眼塑料高光）；平面元素为粗糙水彩铅笔/蜡笔涂抹质感，微立面小纸牌需带地面柔和倒影与底部接触影。
4. **严禁预先死板摆放 3D 大模型，必须有节奏 `0→1` 生长**：
   - 玩家未踩入触发区域前，场景在纸面上只能是**粗糙蜡笔色块底垫 + 轻轻浮动的极简手绘向下箭头 `⇩`**；
   - 踩入触发后，3D 部件必须按从容有呼吸感的节拍（`rise / pop / clatter / spin / slide`）依次生长展开，同时触发该场景的**专属视角微调**；玩家走出区域后，视角平滑调回默认 `52° / -32°`。
5. **实机视觉自查铁律**：
   - 每次完成新场景或交互改动，必须运行 `visual_qa.py` 截取桌面与手机实机图并亲眼核验通过后方可交付。

---

## 二、架构解耦与模块化契约（严禁写死硬编码！）

为了支持项目主理人**无需每次与 AI 对话即可自行微调布局参数**，以及支持**外部独立开发的 3D 场景板块热插拔接入**与未来的**服务器上线能力**，所有后续功能开发必须遵守以下 4 条代码规范：

1. **坐标与节奏配置必须进 `bookManifest.js`**：
   - 位置：`lr-world/src/config/bookManifest.js`
   - 新增任何地面贴纸（`decals`）、微立面纸牌（`standees`）或 3D 互动场景（`stages`），必须将其 `id, title, x, z, scale, rotDeg, triggerRadius, focusRadius, buildSpeed, cam` 注册到 `DEFAULT_MANIFEST` 并注册进 `main.js` 的 `registry`，使其天然支持 **`F2`（或 `?studio=1`）伴随式调参台**实时拖动与导出 JSON！
2. **外部 3D 场景板块（Scene Cartridge）标准接口**：
   - 每个独立探索场景封装为独立类文件（如 `pitchScene.js`、`lockerScene.js` 及后续 B/C/D 新场景），必须实现统一契约：
     - 属性：`cx, cz, rotY, scale, buildSpeed, state ('dormant' | 'building' | 'ready'), standSpot, focusTarget`
     - 方法：`async init()`, `triggerBuild()`, `replayBuild(speed)`, `forceBuilt()`, `update(dt, lyu)`（若需要接管电影追拍运镜则返回 `{ target, pitchDeg, yawDeg, zoom, damp }`，否则返回 `null`）。
3. **玩家专属数字编号与收集品背包必须走 `playerStore.js`**：
   - 位置：`lr-world/src/services/playerStore.js`
   - 任何涉及“领取专属唯一数字编号（如 `NO.008924`）”、“拾取球衣/徽章/纪念物进背包”、“记录探索历史”的逻辑，一律调用 `playerStore.ensureSerialNumber()`、`playerStore.collectItem()`、`playerStore.markStageVisited()`。严禁在业务组件里直接散落读写 `localStorage` 或绑死特定后端接口！
4. **多人氛围（千人进场、周围 4~5 人漫游）必须走 `presenceService.js`**：
   - 位置：`lr-world/src/services/presenceService.js`
   - 严禁做全量实时 $O(N^2)$ 广播！始终维持玩家视野周围最多 `4~5` 个同伴实例池，通过 `PresenceService` 在「纯本地 AI 漫游 (`ai-ambient`)」与「异步真实玩家微轨迹回放 (`async-ghost`)」之间无缝切换。

---

## 三、Git 版本存档 SOP

每当用户发出「存档」「上传 Git」「保存当前版本」指令时：
1. 先确保 `cd lr-world && npm run build` 零报错通过；
2. 在 `docs/CHANGELOG_ARCHIVE.md` 顶部追加本次存档的时间、Git Tag / Commit 摘要与新增改动列表；
3. 在仓库根目录执行 `git add -A && git commit -m "..." && git push` 同步至远端 GitHub 仓库。

---

## 四、分区定位目录与外环 15 站索引（V10.5 缩圈环轨 + 站轨联动拓扑）

后续任何微调，按下列分区代号、站号或 `?studio=1`（`F2` 直拖 + 单行快照 JSON）精准指位即可直达对应代码与锚点：

- **Zone A · 入园欢迎站**（`entrance`，`(-7.2, 21.4)`）：[entranceScene.js](lr-world/src/scenes/entranceScene.js)、[starterPicker.js](lr-world/src/ui/starterPicker.js) — 拱门、票亭、双闸机、羽化小砖地垫、5 选 1 出发广场。
- **Zone B · 中央星光抽卡广场**（`gacha`，`(0, 0)`）：[gachaScene.js](lr-world/src/gachaScene.js)、[plazaPerimeterProps.js](lr-world/src/scenes/plazaPerimeterProps.js) — 柔粉低对比锯齿飞舞卡包舱、4 角长椅躺椅与 10 号路灯、交互售货机/邮筒、10TH 气球 + 4 颗分区高空热气球与慢速飞艇。
- **Zone C · 西翼「2034 成长看台区」**（`stadium_2034 / cup2034`，`(-15.6, 1.4)`，`scale 0.76`）：[stadium2034Scene.js](lr-world/src/scenes/stadium2034Scene.js)、[cup2034Scene.js](lr-world/src/scenes/cup2034Scene.js)。
- **Zone D · 东北「同行者 · 奖杯打卡长廊」**（`brand_reserved`，`(11.8, -8.6)`，`10.4×8.2`）：[brandPlazaScene.js](lr-world/src/scenes/brandPlazaScene.js) — 可步入式奖杯长廊、6 座冠军雕塑奖杯、`🏆 10TH 荣耀打卡廊`拱门、2017–2026 陪伴石音阶、4 座快闪品牌摊位。
- **Zone E · 东南「军工造梦大营地」+ 外海码头探索**（`dream_space`，`(11.6, 10.6)`，`10.8×8.6` + `sea_bay`，海湾中心 `(45.2, 35.8)` / `bayRadius=20.0` / 码头 `(28.4, 34.9)`）：[dreamSpaceScene.js](lr-world/src/scenes/dreamSpaceScene.js)、[seaBayScene.js](lr-world/src/scenes/seaBayScene.js)、[stylizedWaterCore.js](lr-world/src/water/stylizedWaterCore.js)、[paper.js](lr-world/src/paper.js) — 迷彩大帐篷、积木沙盘、军工补给机、发光篝火坐凳、望海单筒望远镜，以及 3 岛灯塔、9 只海鸥与强拍岸外海。
- **Zone F · 贴地缩圈环园铁路 & 15 站顺时针 1 对 1 铁轨平行内圈事件**：[expeditionRailway.js](lr-world/src/scenes/expeditionRailway.js)、[bookManifest.js](lr-world/src/config/bookManifest.js)（轨道半径 `rx=32.8, rz=30.2, wave=0.02`，双平交道口 `108°` 入园口 & `51°` 军工跨轨木栈桥，沿 `#01` 至 `#15` 铺设完整年代环形地面与木板衔接桥；已移除原 2022 留白与旧 `2023·09` 预留位，后续站位均匀前移重排）：
  - `#01` (`133°`) 2017·08 一纸招募（`recruit_origin` `(-18.7, 17.8)`）
  - `#02` (`153°`) 2018·08 德国星空杯（`star_movement` `(-24.3, 11.0)`）
  - `#03` (`173°`) 2018·12 清华附中（`tsinghua` `(-27.0, 2.9)`）
  - `#04` (`-167°`) 2019 奥地利维也纳世冠杯（`vienna_cup` `(-26.5, -5.4)`）：[viennaCupScene.js](lr-world/src/scenes/viennaCupScene.js)
  - `#05` (`-146°`) 2020 科勒全国总决赛（`kohler_cup` `(-22.7, -13.6)`）：[kohlerCupScene.js](lr-world/src/scenes/kohlerCupScene.js)
  - `#06` (`-125°`) 2021 陶都体彩杯点球大战（`taodu_cup` `(-15.8, -20.0)`）：[taoduCupScene.js](lr-world/src/scenes/taoduCupScene.js)
  - `#07` (`-104°`) 2023·09 西班牙达姆青训（`damm` `(-6.7, -23.8)`）
  - `#08` (`-83°`) 2024·04 荷兰风车远征（`holland_2024` `(3.4, -24.4)`）
  - `#09` (`-62°`) 2025·03 比利亚雷亚尔（`villarreal_2025` `(12.9, -21.6)`）
  - `#10` (`-41°`) 2026·04 意大利夺冠空翻（`italy_flip` `(20.7, -16.0)`）
  - `#11` (`-21°`) 2026·05 拉玛西亚交流（`lamasia` `(25.5, -8.7)`）
  - `#12` (`-1°`) 2026·06 杭州女足选拔（`hangzhou_tryout` `(27.2, -0.4)`）
  - `#13` (`19°`) 2026·08 Brava 点球射门（`pitch` `(25.8, 7.9)`）
  - `#14` (`37°`) 2026·09 西班牙人变身（`espanyol` `(21.9, 14.6)`）
  - `#15` (`66°`) 2026·10 日本 PORTA 双冠（`porta_festa` `(11.2, 22.4)`）
- **创作者全粒度建造排布台 (`?studio=1` / `F2`)**：[studioInspector.js](lr-world/src/studio/studioInspector.js)、[propWarehouse.js](lr-world/src/studio/propWarehouse.js)、[externalModelLoader.js](lr-world/src/studio/externalModelLoader.js) — 支持 9 层对象直接点选拖动（大板块 / 外环 15 车站 `station_01..15` / 手绘地标 `title_01..15` / 路灯树花草彩旗气球 / 仓库自建件 `custom_*` / 外部拖入模型 `external_glb` / 站点 / 海湾 / 立牌 / 涂鸦）、当前视角地面中心生成仓库摆件、`● 未保存` 显式待保存状态与绿色保存回执、`Ctrl+S` 快捷保存、拖放 `.glb/.gltf` 文件直导（IndexedDB 本地持久化）与 `window.__LR_STUDIO__.importGLBUrl()` 接口、以及一键复制/导入单行快照 JSON。
- **T1 玩家「我的小将家园」浮空 3D 建造系统**：[homeIslandScene.js](lr-world/src/home/homeIslandScene.js)、[homeCatalog.js](lr-world/src/home/homeCatalog.js)、[curtainTransition.js](lr-world/src/ui/curtainTransition.js)、[playerStore.js](lr-world/src/services/playerStore.js) — 独立浮空 3D 绘本黏土精装小屋小岛与 `9×9` 网格建造；移除底栏直接按钮，改由主园入园东侧「🏠 我的小将家园」实体入口广场（`3.4, 15.8`）与家园南侧「🌳 返回十周年乐园」传送拱门（`0, 6.2`）走近按 `E` 或点击触发快速像素小将从左到右半透明拉幕过场进出。
- **路网与绿化系统**：[districtGrounds.js](lr-world/src/scenes/districtGrounds.js)（全环年代地面 + 7 条连通主支路 + 可控手绘地标）、[parkScenery.js](lr-world/src/scenes/parkScenery.js)（15 站间隙疏林与全粒度唯一 ID 注册）。
