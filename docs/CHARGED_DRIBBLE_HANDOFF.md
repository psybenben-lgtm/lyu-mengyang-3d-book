# 漫游带球与蓄力踢球交接

此功能基于 `999406d` 的草坪版本，开发分支为 `feature/charged-dribble`。

## 操作与验收

- 进馆后默认带球。用方向键、WASD 或单指点地移动，测试直行、突然变向和停止。直跑时球趟得更远，变向和停下时收近。切换主控后球跟随新角色。
- 手机单指或桌面鼠标左键按住空地不动，约 0.2 秒显示脚边蓄力环，约 1.1 秒蓄满。松开后朝角色面向踢球。踢出的球继续飞行并淡出，下一颗从主控脚边弹出。
- 短点地面走过去。移动超过 12 个 CSS 像素即进入持续转向，同一次按压里停住也不会重新蓄力。蓄力后开始拖动会取消出脚并切回转向。失焦、系统中断触摸或额外手指触地会取消这次按压。
- 展项特写、点球演出、背包和俯瞰期间暂停漫游球，退出后恢复。空格、B 和右下角足球保持原有的带球开关用途。
- 启动预览后从 [常规入口](http://127.0.0.1:5173/) 进入，或用 [带球画面](http://127.0.0.1:5173/?qa=dribble) 检查足球和脚步姿态。带球画面是固定的验收视角。

## 合入和调参

- 在集成分支应用 `0003-feat-add-default-dribbling-and-charged-kicks.patch`。命令为 `git am -3 <补丁绝对路径>`，基线是草坪版本 `999406d`。
- [dribbleSystem.js](../lr-world/src/dribbleSystem.js) 维护趟球距离、脚步、蓄力阈值、飞行和新球弹出。`MIN_CHARGE`、`FULL_CHARGE` 和 `RESPAWN_DELAY` 以秒计，`launch()` 中的水平速度和抬球速度决定弧线。
- [groundPressInput.js](../lr-world/src/groundPressInput.js) 根据按住时间和拖动距离区分三种操作。[main.js](../lr-world/src/main.js) 把输入接到现有漫游、角色切换和展项状态。点球舞台的射门演出有自己的球，由原有逻辑驱动。
- 在 `lr-world` 运行 `node --test tests/dribble.test.js` 和 `npm.cmd run build`。桌面浏览器已核验拖拽、长按起脚和新旧球同时可见，另核验了手机尺寸下的长按画面。触屏真机需在合入验收时复核长按和拖拽手感。

带球节奏参考了用轻触保持控球、加速时增加趟球距离、转向时缩短触球距离的训练思路。[FIFA Training Centre 控球训练](https://www.fifatrainingcentre.com/en/practice/elite-sessions/in-possession/mastering-ball-control.php) · [英足总带球跑训练](https://www.thefa.com/bootroom/resources/coaching/how-to-encourage-running-with-the-ball)
