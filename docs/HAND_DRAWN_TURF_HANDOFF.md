# 手绘绿茵场地交接

本次调整基于源码仓库 `lyu-mengyang-3d-book` 的 `d63bbf9`，工作分支为 `art/hand-drawn-turf`。漫游地面采用两档浅灰绿交替的修剪草坪，中央抽卡台落在蜡笔中圈里，东翼点球舞台沿用同一笔触绘制禁区线。开场从手账纸过渡到草地。

## 如何预览和验收

在源码仓库根目录运行以下命令。

```powershell
Set-Location lr-world
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

- [常规入口](http://127.0.0.1:5173/)用于核对开场、纸面过渡和实际操作。
- [中央抽卡广场](http://127.0.0.1:5173/?qa=hub_plaza)用于比较中圈、中线、抽卡台和标题。
- [点球舞台](http://127.0.0.1:5173/?qa=pitch)用于核对球门、禁区弧和射门入口。
- [全馆俯瞰](http://127.0.0.1:5173/?qa=world_overview)用于核对缩远后的场线和展区分布。

评审时请同时看桌面和手机宽度。确认漫游时能读出宽草带，切到全馆俯瞰时草带对比减弱。中央地面标题和蜡笔标线应清楚，底部按钮有足够留白。构建命令为 `npm.cmd run build`。

本次用浏览器核验了 1280×720 桌面广场、390×844 手机广场、开场过渡、全馆俯瞰和点球入网画面。源码仓库未包含 `visual_qa.py`。构建通过并有 Vite 的包体积提醒。浏览器报告的立牌倒影着色器错误来自基线的 `world.js`。

## 美术参数和接入点

| 位置 | 用途 |
| --- | --- |
| [bookManifest.js](../lr-world/src/config/bookManifest.js) 的 `groundArt` | `turfColor` 和 `turfStripeColor` 分别调亮带和暗带，`turfStripeWidth` 按世界单位调单条草带宽度。`chalkColor` 调粉笔色，`midfieldLineWidth` 和 `penaltyLineWidth` 按生成贴图的像素调线宽。 |
| [bookManifest.js](../lr-world/src/config/bookManifest.js) 的 `dec_hub_ring` | 调中圈贴纸在世界里的 `x`、`z`、`width` 和 `rotDeg`。也可在 F2 的「地面彩铅涂鸦」中试调。正式合入前把确认值写回源码清单。 |
| [paper.js](../lr-world/src/paper.js) | `createPaperGround(size, cell, turfColor, { stripeColor, stripeWidth })` 生成同一张 X/Z 平面，第四个参数可省略。`setGroundTurfBlend(mesh, blend)` 接收 0–1，分别对应手账纸和草地。 |
| [turfArt.js](../lr-world/src/turfArt.js) | `makeMidfieldDecal(groundArt)` 和 `makePenaltyPitchDecal(groundArt)` 均返回 `{ tex, aspect }`。前者可接现有 `World.addDecal`，后者可挂在点球舞台的地面网格上，随舞台变换。 |

场线在浏览器内用 Canvas 生成，草纹在地面着色器中生成。沿用项目已有的 Three.js 和蜡笔绘制工具。中央中圈保留原有的 `dec_hub_ring` 标识及调参入口。若对方已移动过抽卡台，合入时请同时检查中圈中心和抽卡台坐标。

## 合入与后续协作

1. **维护者指定基线。** 每次开始前确认对方当前源码分支和提交。美术需求单记录参考图、范围和预览条件，例如「背景取图 1，场线笔触取图 2」。
2. **每项改动单独开分支。** 能使用 GitHub 时，把个人 fork 上的分支提成上游 PR，由维护者审阅和合并。对方只收文件时，交 Git 补丁和本说明。
3. **按已合入的版本选补丁。** 从 `d63bbf9` 开始时使用 `hand-drawn-turf-v2.patch`，其中包含手绘场地和修剪草带两次提交。已应用 `0509564` 或等价改动的工程使用 `0002-art-lighten-turf-and-add-mowing-stripes.patch`。在目标集成分支执行 `git am -3 <补丁绝对路径>` 后做构建和浏览器验收。
4. **维护者从合入后的源码部署。** 上线后把合入提交和发布版本记回需求单。只回退草带时可撤销第二个提交。回退整套草地时，先撤销第二个提交，再撤销第一个，随后重新构建发布。

评审记录可保留一张手机广场图、一张桌面广场图和一张点球区图。后续美术需求继续从维护者确认的最新提交开新分支。
