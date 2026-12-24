# 展馆架构与兼容性索引

新版入口为 `index.html` 和 `src/park/main.js`。布局与地标见 `src/park/world.js`。不读取旧编辑器坐标和玩家存档。

以下路径相对 `lr-world/`。前半部分描述旧版如何运行，末节记录改版方向。仅在涉及相应功能时查阅。

## 修改导览或场景

`index.html` 和 `src/main.js` 负责启动、相机、输入和转场。`src/scenes/stageRegistry.js` 装配旧场景。`src/config/bookManifest.js` 提供默认参数，`src/scenes/districtGrounds.js` 和 `src/scenes/parkScenery.js` 另有路网和装饰位置。检查同一地标的画面、点击区、文字和落点是否一致。

`src/ui/worldLabels.js`、`src/ui/miniMap.js`、`src/ui/bagAndShowcase.js` 和 `src/main.js` 目前分别维护部分区名与导航。变更时检查入口、导览、任务与返回路径。旧场景的构建方法按具体调用方适配。

## 修改布局或外部模型

旧版普通入口可读取浏览器布局。`src/studio/studioInspector.js` 还会按环境和签名应用 `public/studio-layout.json`。`?qa=` 在未启用 Studio 时跳过这些覆盖。`vite.config.js` 中的编辑器保存可能写入 public 和 dist。保留旧快照、外部模型文件、IndexedDB 和 F2 导入导出能力。

涉及外部 GLB 时查 `src/studio/externalModelLoader.js` 和 `src/studio/externalModelProtocol.js`。保持节点命名、动画、交互锚点及本地解码依赖，验证首次导入与刷新恢复行为一致。编辑拖拽和访客点击互斥。

## 修改内容、奖励或人物

队史可从 `src/scenes/expeditionRailway.js` 查找，赛历在 `src/scenes/cup2034Program.js`。关键年月、比分、人名或合作方露出有冲突时，核对已确认文案。展示名称与存档 ID 分开管理。

`src/services/playerStore.js` 管理编号、收藏、抽卡券和参观记录。保留 `lyu_player_profile_v1`、已有展项与卡片 ID、奖励去重键和 `src/home/homeCatalog.js` 的解锁关系。`src/config/cardPacks.js` 定义卡包与资源。改入口不应额外发奖或扣券。

`src/services/presenceService.js` 的展示模式默认为关闭。当前本地编号不承诺全局唯一。新增联网发号、轨迹上传或多人功能时，再评估授权、数据最小化与容量。

## 选择验证范围

普通入口核对首次访问和回访。视觉变化检查桌面与手机实机，展示清楚区名、动作、结果与返回。结构变化运行相应构建和交互回归。带球改动可用 `node --test tests/dribble.test.js`。`npm.cmd run validate` 和 `npm.cmd run smoke` 含旧园区假设，后者读取 dist 并写入 qa。迁移时保留旧测试，补充新入口断言。

## 改版方向

访客总览、区域近景和事件详情共用展区与事件标识。布局只决定呈现，不决定内容是否可用。选择新布局时只接受相应版本的草稿。旧数据可迁移、可回退。原有上云设想和旧坐标留在历史版本中备查。
