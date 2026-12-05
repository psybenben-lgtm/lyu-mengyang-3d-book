# 版本存档台账（CHANGELOG & ARCHIVE）

每次里程碑存档与上传 Git 时在此记录快照，确保版本演进清晰可回溯。

---

## `v0.5.6` — 2026-12-05（2034 主题区、杭州试训/星动等新展区与抽卡卡池扩展）

- **新增展区与互动演出**：
  - 新增 `cup2034*`、`hangzhou*`、`portaFesta*`、`recruitScene.js`、`starMovementScene.js`、`tsinghuaSignScene.js`、`outfitShow.js`、`outfits.js` 与 `exhibitRegistry.js` 等新展区模块，以及 `portalBootIntro.js` 传送门引导；
  - 扩展 `gacha` 卡池与卡背/卡面资源（`card_*_v2.png`、`card_*_back.png`、`pack_front.webp`、`pack_back.webp`）。
- **移动端适配与构建校验**：
  - `index.html` 已配置 `viewport-fit=cover` 与移动端禁缩放视口，`npm run build`（2.72s）与 `tests/dribble.test.js`（8/8）全部通过。

---

## `v0.5.5` — 2026-12-04（新园区场景群、抽卡系统重构与导览升级）

- **全新园区 3D 场景群接入**：
  - 新增 `brandPlazaScene.js`（品牌广场）、`dreamSpaceScene.js`（梦想空间）、`entranceScene.js`（入口迎宾）、`expeditionRailway.js`（远征铁路）、`parkScenery.js`（公园景观）、`romanRestaurantScene.js`（罗马餐厅）、`stadium2034Scene.js`（2034 球场）、`tsinghuaScene.js`（清华园）、`districtGrounds.js` 与 `clayHelpers.js`，以及 `lr-world/public/assets/` 配套资源；
  - 新增 `lr-world/src/ui/worldLabels.js` 世界地标浮标系统，同步更新 `bookManifest.js`、`main.js`、`miniMap.js` 与 `studioInspector.js`。
- **抽卡与音频/存档系统升级**：
  - 重构 `gachaScene.js` 与 `ui/gachaOverlay.js`，并更新 `audio.js`、`playerStore.js`、`bagAndShowcase.js` 与 `world.js`。

---

## `v0.5.4` — 2026-12-04（真实带球转向控球区、5 位可操控角色与新 UI 实装）

- **3D 足球与真实带球转向控球空间优化**：
  - `lr-world/src/textures.js` 新增标准 32 面体圆润软胶 3D 足球几何体（`createSoccerBallGeometry`），彻底消除经纬球极点贴图畸变；
  - `lr-world/src/dribbleSystem.js` 重构草地双段摩擦滚动与身前控球空间约束（`CONTROL_MIN_FWD` / `CONTROL_MAX_FWD` / `CONTROL_MAX_LAT` / `BODY_CLEARANCE`），在直跑自然趟球基础上修复 90°/180° 急转及弧线变向时的扣球绕脚与身体前侧控球，防止球滞留身后或穿体；
  - `lr-world/tests/dribble.test.js` 补全 90° 转向、180° 折返与连续弧线控球自动化单测（8/8 通过）。
- **5 位可操控足球小将全部搭载 & 去个人化文案**：
  - `lr-world/src/character.js` 与 `lr-world/src/main.js` 接入 5 位统一 11 骨骼角色：`lyu.glb`（雪豹小将，贴图压缩至 1024px 体积 -91%）、`brava-lion.glb`（狮子小将）、`brava-rabbit.glb`（兔子小将）、`miaomiao-mouse.glb`（苗苗鼠，含动态马尾）、`player-v2.glb`（由 `通用小将v1.glb` 减面绑定导出）；
  - `lr-world/src/cover.js` 与 `lr-world/src/ui/bagAndShowcase.js` 更新开屏唤醒与手账标题为「足球小将」九周年展馆主题。
- **舞台增量整合与包体精简（静态体积削减超 13 MB）**：
  - 合入绿茵点球 Brava 杯舞台与 2026 意大利夺冠空翻主秀场，将 Brava 相册三张大图转存为 JPG（`bravaAlbum.js`），并清理废弃的 `red_player.glb` 与 `patch_field.png`。
- **全新去底透明 UI 实装**：
  - `lr-world/public/ui/` 新增 `gacha_cards.png`、`gacha_pocket.png`、`gacha_btn_full.png`、`collect_bag_pill.png`、`bag_book_cover.png`、`bag_book_open.png`，在 `bagAndShowcase.js` 中实装抽卡卡袋微光动效、橄榄绿收包胶囊与 3D 翻页皮面手账弹窗。

---

## `v0.5.3` — 2026-12-03（手绘足球门通用对话框 UI 升级）

- **全新手绘足球门对话框组件**：
  - 新增透明手绘球门底图 `lr-world/public/ui/dialogue_goal_frame.png` 与免费可商用粗圆体依赖 `cn-fontsource-975-maru-sc-bold`（`DIALOGUE_FONT`）；
  - 重构 `lr-world/src/ui/dialogueBox.js`，支持斜橄榄绿笔刷说话人名牌自适应、关键词橄榄草绿高亮、桌面/移动端防遮挡净空与 `onHide` 回调；
  - 统一 `italyFlipScene.js` 对话框调用并新增 `italy_replay_dialogue` 验收态，消除旧版重复弹窗样式代码。

---

## `v0.5.2` — 2026-11-30（主源码仓库全面公开化 & 双端 Pages 同步）

- 将源码主仓库 `psybenben-lgtm/lyu-mengyang-3d-book` 由 `PRIVATE` 切换为 **`PUBLIC`（公开仓库）**，补齐仓库在线试玩入口链接与 `README.md` 指引；
- 升级 `scripts/deploy_public_pages.ps1` 部署脚本，移除旧“私有主仓库”字样，支持一键同时更新公开展示库 `football-boys-9th-expo` 与主源码库 `gh-pages` 在线试玩页。

---

## `v0.5.1` — 2026-11-27（中国足球小将九周年线上展馆 · 完整体验版 & 公开试玩部署）

- **全馆九周年主题重塑与开放式探索地图**：
  - 全站标题、封面、皇冠 `9` 字花环涂鸦、抽卡卡背 `9TH GOLD`、燕尾旗与赛事牌全面统一为「中国足球小将九周年线上展馆」；
  - 新增中央 **3D 球星抽卡孵化台广场**（真实金卡池 4 张 + 手绘 Q 版池 4 张，支持 360° 拖拽特写检视、虚线撕包、2D 脱卡射门动画、3D 全息倾角卡面、双池图鉴与卡券联动，并彻底修复隐藏层拦截返回按钮 Bug）；
  - 重构北部 **九周年大事记 · 三幕曲水开放式游园**（2017–2024 八大非均质有机水彩岛 + 起点珊瑚燕尾旗巡礼扫镜 + 暖奶油云朵角色对话 + 星星收集兑抽卡券）；
  - 集成东北巅峰 **2026 意大利夺冠空翻主秀场**（蓝白 CHAMPIONS 充气拱门 + 2014 夺冠合影画架 + 孟新艺红衣 360° 后空翻动画 + 6 号小金子欢呼 + **真实 2014 冠军毛巾贴图**挂架与手捧赠送）；
  - 扩展四大主题微缩探索岛（苏州奥体看台 / 西班牙黄昏席 / 意大利围巾角 / 拉玛西亚拱门），支持靠近展开、远离收起；
  - 新增 **红衣弯眼小将新角色**（`C` 键/贴纸按钮一键切换操控）与 **带球跑追球模式**（`Space`/`B` 键切换真实前趟追球脚感）。
- **视觉质感与交互体验升级**：
  - 更衣室移除遮挡右墙、修复柜门向外打开零穿模，新增停留探索悬浮箭头提示；
  - 统一 **球衣 / 2014 真实冠军毛巾 / 大事记星星 / 球星卡** 全品类手绘中央闪光 → 抛物线飞入右下角手账小背包 + 挤压弹跳 + 蜡笔星花收集动效；
  - 新增 **左上角手绘色块探索小地图**（实时角色朝向 + 淡红呼吸提示 + 点击传送）、**右上角全景大俯瞰切换（`M` 键）** 与 **画面光影实时调节面板（`☀️` 4 套预设 + 4 滑块，默认明朗晨光）**。
- **版本存档与公开部署架构**：
  - 源码仓库 `psybenben-lgtm/lyu-mengyang-3d-book` 保持 **Private 私有存档**；
  - 新建独立公开展示库 `psybenben-lgtm/football-boys-9th-expo`（仅托管 `lr-world/dist` 编译成品 + GitHub Pages），提供公开可玩网址，兼顾源码隐私与零门槛分享体验。

---

## `v0.1.0` — 2026-11-26（V1 基线版 + 模块化绘本架构底座）

- **核心视觉与体验复刻（对齐 `lr.doesbook.kr`）**：
  - 完成全屏正俯视手绘方格手账纸封面（`#FBFBF9` 抗锯齿微抖动纸纹着色器、全量 `ZCOOL KuaiLe` 简体手写字库、熟睡吕孟洋插画、`Click □ 叫醒吕孟洋去球场？` 红勾唤醒）；
  - 完成 `1.2s` 正交相机从 `Pitch 90°` 到 `Pitch 52° / Yaw -32°` 的无奇点丝滑切镜、真 3D `吕孟洋3D模型.glb` 顶点着色器程序化动作（迈步、挥手、歪头、甩尾、抽射）、固定中心跟随与 `2.5s` 渐隐猫爪印；
  - 完成首次进入的蜡笔毛边手绘引导层、随性彩铅故事涂鸦（靠近轻抖）与微仰带地面柔和倒影的手绘小纸牌（靠近Q弹晃动）；
  - 完成两大 `0→1` 动态生长场景：**绿茵点球舞台**（5 拍生长：蜡笔灰影 → 3D 球门与弹性球网 → 双聚光灯亮起体积光束 → 5 只圆润小动物球迷打 Call → 足球滚出 + `20°` 场边低机位摄影机追拍破门与彩纸礼花）与**球队温馨更衣室**（14 组哑光黏土家具依次落位 + 柜门/暖灯点击互动 + 靠近自动微调视角、离开平滑回位）。
- **长期架构底座与创作者工具预埋**：
  - 抽离全绘本声明式配置清单 `lr-world/src/config/bookManifest.js`；
  - 内置 `F2` / `?studio=1` 伴随式创作者调参台 `lr-world/src/studio/studioInspector.js`（实时微调坐标/缩放/旋转/镜头角/生长速率并支持导出 JSON）；
  - 预置 `PlayerStore`（唯一专属数字编号 `NO.00xxxx` + 收集品背包双模适配层）与 `PresenceService`（视野恒定 4~5 人轻社交假在线 / 异步真实轨迹采样骨架）；
  - 建立 `AGENTS.md` 防失忆宪章与 `docs/ARCHITECTURE_AND_ROADMAP.md` 顶层设计文档。
