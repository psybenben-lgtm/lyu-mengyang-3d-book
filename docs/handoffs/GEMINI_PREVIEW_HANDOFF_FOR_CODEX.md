# Gemini 预览层交接说明（给 Codex 续做参考）

- **日期**：2026-12-15
- **工作目录**：仅在副本 `D:\zuqiuxiaojiang\lyu-mengyang-3d-book - 副本` 内新增文件；原项目 `D:\zuqiuxiaojiang\lyu-mengyang-3d-book` **零改动**。
- **零侵入边界**：Codex 先前改写的 6 份文档（`AGENTS.md`、`README.md` 等）与核心 3D 场景模块 `lr-world/src/park/world.js`、旧版入口 `lr-world/index.html` **全部保持原样、未作任何修改**。

---

## 一、Gemini 新增的文件（完全隔离，可随时保留、参考或整体移除）

| 路径 | 职责说明 |
| --- | --- |
| `lr-world/gemini-preview.html` | 独立预览入口，不影响原有 `index.html` 与 Codex 后续规划的首页/离线打包入口 |
| `lr-world/src/gemini-park-preview/app.js` | 只读导入 `../park/world.js` 的 `buildWorld` 与 `sites`，补齐暖阳渐变天空与柔光阴影、双端自适应镜头、3D 中文区名牌、建筑点击拾取与平滑进出、2034 杯 2023 逆转逐球演绎（联动 `setScore` / `football` / `scorer` / `cup`） |
| `lr-world/src/gemini-park-preview/data.js` | 汇总副本内既有真实内容与素材：2034 杯 2023 逆转 4 步（来自 `cup2034Program.js`）、3 大卡组 37 张球星卡（直接复用 `../config/cardPacks.js`）、真实赛场照片与贴纸（`public/photos/`、`public/stickers/`） |
| `lr-world/src/gemini-park-preview/styles.css` | 阳光暖调复古纪念册风格 UI（哑光纸感、正文 15–16px、零暗黑/电竞发光；桌面右侧抽屉、手机底部半屏卡片） |

---

## 二、如何本地查看

在副本的 `lr-world` 目录启动 Vite（建议独立端口避免与旧版 `localStorage` 混用）：

```powershell
npm.cmd run dev -- --host 127.0.0.1 --port 5178 --strictPort
```

浏览器打开：`http://127.0.0.1:5178/gemini-preview.html`

---

## 三、基于 `src/park/world.js` 的实机检查反馈（供 Codex 续做省 Token）

已在真实浏览器验证桌面端（`1280×800`）与手机端（`390×844`），控制台 `0` 报错、所有模块与 `.webp` 卡面图片 `200 OK`：

1. **地标辨识度与美术表现**：
   - `world.js` 搭出的 6 座地标在暖阳斜俯视 + 柔和 PCF 阴影下轮廓非常清晰，球场看台与条纹草坪、故事馆钟楼、奖杯馆中央金杯、抽卡台大球与卡面、军工文创营帐篷与入园拱门一眼可分。
   - `sites` 里预留的 `offset` 高度参数直接拿来做 3D 投影中文区名牌非常合适，桌面与手机总览均无文字互相遮挡。
2. **手机竖屏构图注意点**：
   - 竖屏（`390×844`）下，4 座侧翼建筑的外缘宽度约 `23–24u`，总览相机距离建议按宽高比自适应拉远（本预览层已调至 `baseDist = clamp(34 / aspect, 66, 84)`），避免左右外墙被裁边。
   - 点击进入展区后，建议隐藏全部 3D 浮动区名牌并收起顶部品牌栏，仅保留「← 返回全园 / 重置视角」，防止手机顶部文字与区名牌重叠（本预览层已做此处理）。
3. **2034 杯 `setScore` 细节**：
   - `world.js` 中 `setScore(t)` 通过 `clearRect` + `fillText` 重绘记分牌贴图，实测切换 `0 : 1` → `1 : 1` → `2 : 1` 与 `cup.visible` 升起奖杯运行流畅、清晰可读。

---

## 四、给 Codex 额度重置后的建议衔接点

- 你可以继续按 `README.md` 的规划，在 `lr-world/src/park/` 内编写你自己的正式入口、交互层、`classic.html` 对照页和 `pack-park.mjs` 离线单文件打包脚本，完全不必受 `src/gemini-park-preview/` 约束。
- 等你的 `src/park/` 正式版完成验收后，可直接删除 `lr-world/gemini-preview.html`、`lr-world/src/gemini-park-preview/` 以及本交接文档，不会留下任何残留依赖。
