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
