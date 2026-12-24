# 中国足球小将十周年探索乐园

这是一个可以在浏览器里逛的 3D 足球展馆。新版本以能看懂分区、点进场馆、读到真实故事为验收目标。旧版的环线、开场和场景坐标可供对照。

## 在本地查看

双击副本根目录的 `小将乐园.html` 离线看新版。修改 `lr-world/src/park/` 后在 `lr-world` 运行 `node pack-park.mjs` 重新打包。

在已安装依赖的副本中双击 `启动吕孟洋手账世界.bat`，或在 `lr-world` 中运行 `npm.cmd run dev -- --host 127.0.0.1`。浏览器使用启动时输出的地址。比较两版时使用不同端口，避免共享旧版浏览器数据。

开发服务器首页是新版。`/classic.html` 保留旧版。以下工具仅用于旧版。`F2` 或 `?studio=1` 用于调整布局。旧版编辑器的保存、删除与重置可能同时影响浏览器和磁盘文件。检查画面时不要重置。`?qa=` 用于指定场景复现，不能代替普通入口验收。

## 资料与版本

- [展馆目标和工作边界](./AGENTS.md)
- [按任务查找入口与数据约定](./docs/ARCHITECTURE_AND_ROADMAP.md)
- [过往版本记录](./docs/CHANGELOG_ARCHIVE.md)

原项目的[源码](https://github.com/psybenben-lgtm/lyu-mengyang-3d-book)、[展示页](https://psybenben-lgtm.github.io/football-boys-9th-expo/)和[备用展示页](https://psybenben-lgtm.github.io/lyu-mengyang-3d-book/)用于历史对照，线上版本可能不同。

本地存档与对外发布分开处理。`Git一键存档上传.bat` 涉及远端推送，`scripts/deploy_public_pages.ps1` 涉及两个公开目标和强制覆盖。副本预览与普通存档不调用这两个脚本。
