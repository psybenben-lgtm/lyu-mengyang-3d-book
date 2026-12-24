# 星匣 GameSDK v2 接入简明开发手册（AI Agent 专用）

> 本文档已剥离无关能力（联机、排行榜、内购广告、OSS 细节），仅保留**阶段收获海报扫码分享**与**中国足球小将分区域集体建议信箱**两大需求所需的技术栈、API 契约与硬性红线。

## 1. 核心业务诉求

1. **阶段收获纪念海报 + 扫码即玩分享**
   - 将玩家在展馆中的阶段收获与“扫码即玩”二维码通过前端 Canvas 合成为一张集成海报图。
   - 星匣与微信均不提供“一键直发朋友圈/小红书”的 JS 接口；统一走**生成海报 `<img>` → 引导玩家长按保存/下载/截屏 → 自行发布到朋友圈、小红书等平台**，同时兼容微信小程序原生转发引导。
2. **分区域集体建议信箱（可互看 + 可选 AI 审核 + 传回作者端）**
   - 玩家按不同展区区块提交对中国足球小将及相关展区的建议，所有登录玩家可按区查看集体建议。
   - 零自建后端：使用平台全服共享存储 `sdk.storage`（`scope: 'game'`）按展区分桶存储。
   - 作者端回收：在游戏内提供作者账号专属导出入口，一键拉取全部展区建议并导出为 JSON/CSV。

---

## 2. 技术栈与平台运行边界（必读）

| 项目 | 规范与约束 |
| :--- | :--- |
| **运行形态** | 游戏运行在星匣宿主（Web / LOFTER / 微信小程序 `<web-view>`）的沙盒 iframe 内 |
| **SDK 引入** | **唯一方式**：HTML `<script src="https://game.virtualoverapp.com/api/developer/game-sdk/v2/sdk.iife.js"></script>`（无 npm 包、禁止 `import`） |
| **长按保存开关** | SDK 默认注入 `-webkit-touch-callout: none !important` 会拦截手机长按存图；**必须在 SDK `<script>` 加载前**写入 `<script>window.__SL_ALLOW_TEXT_SELECT__ = true</script>`，再由游戏 CSS 自行控制非海报区域不可选 |
| **初始化** | `const sdk = await window.GameSDK.init()`；禁止写死 `gameId`，运行期从 `sdk.context.gameId` 读取 |
| **常用上下文** | `sdk.context.user`（登录态，`null` 表示未登录）、`sdk.context.platform`（`'web' \| 'lofter' \| 'wx_mini'`）、`sdk.context.inWeixin`、`sdk.context.shareEntry` |
| **错误判断** | 所有异步调用须 `try/catch`，必须用 `window.GameSDK.isPlatformSDKError(err)` 判别错误码 |
| **能力声明** | `sdk.share` 为内置免声明免授权；`storage`（及可选 `ai`）在新作品 `star-letter.json` 中默认开启；首次发布前须在 `star-letter.json` 配置 `screen`（`1=横屏`，`2=竖屏`） |

### 严禁踩踏红线（Blacklist）
- **禁止**把正式存档、建议数据或权限状态写入 `localStorage` / `IndexedDB`（同域多游戏共享 5MB 易爆），**绝对禁止**调用 `localStorage.clear()`。
- **禁止**调用 `requestFullscreen()` 或 `screen.orientation.lock()`（全屏与横竖屏由宿主托管）。
- **禁止**手写 `window.parent.postMessage` 或脱离星匣直接双击 HTML 调试 SDK（本地调试必须走 `star-letter dev` 预览页）。
- **禁止**把玩家输入的建议原文打进 `sdk.log`（违反日志 L3 隐私与 512KB 预算红线）。
- **禁止**直接把 Vue/React 响应式对象传给 SDK（传参前先转纯对象，如 `JSON.parse(JSON.stringify(obj))`）。

---

## 3. 功能一技术规格：阶段收获海报 & 扫码分享（`sdk.share`）

### 3.1 核心 API
- **签发分享短码**（须 `sdk.context.user !== null`，未登录抛 `SHARE_REQUIRE_LOGIN`）：
  ```ts
  const { shareCode, shareUrl, expireTime } = await sdk.share.create({
    payload: { scene: 'stage_poster', stage: 'zone_camp' } // JSON，UTF-8 ≤ 4096B
  })
  // shareUrl 形如 https://game.virtualoverapp.com/game/<id>?shareCode=xxxx（默认 30 天有效）
  ```
- **读取入站分享参数**（监听 `sdk.on('context.update', ...)` 在登录态变化后重读）：
  ```ts
  const entry = sdk.context.shareEntry ?? await sdk.share.getEntry()
  ```
  - 必须兼容 `entry === null`、`status === 'expired' | 'invalid'`（此时 `sharer` 与 `payload` 均为 `null`）以及 `sharer === null`（分享者已注销）。
  - 涉及拉新统计或奖励时，必须校验 `entry.status === 'valid' && !entry.isSelf`，用 `entry.sharer?.openUserId` 去重；严禁直接信任 `entry.payload` 中的数值发奖。

### 3.2 合成与跨端分流策略
1. **二维码内容**：已登录玩家用 `shareUrl` 生成二维码；未登录游客降级使用通用无参游戏入口链接（不阻断生成海报）。
2. **Canvas 合成**：将阶段收获视觉图 + 二维码绘制到 Canvas，导出 DataURL 并渲染为可见 `<img>`。
3. **三端引导差异**：
   - **朋友圈 / 小红书（全端通用）**：引导玩家**长按 `<img>` 保存到相册**（或直接截屏）后手动发布。
   - **微信小程序（`sdk.context.platform === 'wx_mini'`）**：调用 `sdk.share.create()` 后宿主会自动同步右上角转发卡片；界面额外提示“点击右上角 `···` → 发送给朋友”（微信禁止代码拉起转发菜单）。
   - **PC 浏览器**：额外提供「下载 PNG 海报」与「复制链接（`shareUrl`）」按钮。

---

## 4. 功能二技术规格：分区域集体建议信箱（`sdk.storage` `scope: 'game'`）

### 4.1 为什么用 `scope: 'game'` + 分桶架构
- `scope: 'game'` 是全游戏所有登录玩家共享读写的 KV 存储，官方明确推荐用于**留言板 / 许愿墙 / 访客簿**。
- **配额限制**：全游戏 `game` scope 总 key 数 **≤ 200 个**（不是 200 条），单 key 体积上限 **16MB**。
- **实战控量原则**：每次读写都会全量传输该 key 的 JSON，大 JSON 会拖慢速度并放大并发冲突。因此按展区分桶并控制单桶体积：
  - Key 命名：`mailbox:<zoneKey>:0`（例如 `mailbox:welcome:0`、`mailbox:journey:0`、`mailbox:cup2034:0`、`mailbox:camp:0`、`mailbox:honor:0`、`mailbox:port:0`，实际展区列表按工程配置）。
  - **单条精简**：限制建议 ≤ 150 字，只存 `{ id, uid, name, text, ts }`；界面明示“公开建议墙，请勿留手机号等个人隐私”。
  - **自动翻桶**：单桶达 **200~500 条**（约几十到 200KB）后，新建议写入下一编号桶（`:1`、`:2`），旧桶只读，且确保全游戏 `game` key 总数严格 ≤ 200 并预留余量。

### 4.2 并发写入护栏（MUST：乐观锁 CAS + 有界退避）
`scope: 'game'` 写入必须传 `ifVersion` 防止多人同时提交互相覆盖，严禁 `while(true)` 无限重试：

```ts
const MAX_RETRIES = 4
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

async function submitSuggestion(bucketKey: string, item: { id: string; uid: string; name: string; text: string; ts: number }) {
  if (!sdk.context.user) throw new Error('REQUIRE_LOGIN')
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const cur = await sdk.storage.get({ key: bucketKey, scope: 'game' })
    const data = (cur.value as { v: number; items: typeof item[] } | null) ?? { v: 1, items: [] }
    const nextValue = { v: 1, items: [...data.items, item] }
    try {
      await sdk.storage.set({
        key: bucketKey,
        value: nextValue,
        scope: 'game',
        ifVersion: cur.version, // 新建传 0，更新传 cur.version
      })
      return true
    } catch (e) {
      if (
        window.GameSDK.isPlatformSDKError(e) &&
        (e.code === 'STORAGE_CONFLICT' || e.code === 'STORAGE_RATE_LIMITED') &&
        attempt + 1 < MAX_RETRIES
      ) {
        await sleep(150 * Math.pow(2, attempt) + Math.floor(Math.random() * 150))
        continue
      }
      throw e
    }
  }
  return false // 提示玩家「当前投递人数较多，请稍后再试」
}
```
- **错误兜底**：捕获 `STORAGE_REQUIRE_LOGIN` 提示登录；捕获 `STORAGE_READ_UNAVAILABLE` 提示网络异常，**绝不把读失败当空桶覆盖写入**。
- **安全边界**：`game` scope 不防恶意客户端构造请求覆写，不要存私密信息或付费权益。

### 4.3 可选 AI 内容审核（`sdk.ai.chat`）
若需在入库前用 AI 做内容合规审核或自动打标签，须遵循以下约束：
- **场景建议**：在 CLI/工坊配置最小档 `DeepSeek V4 Flash 2K` + `thinkingLevel: 'off'`（响应最快、成本最低）。
- **计费与频次限制**：AI 场景免费体验次数仅 `0~5` 次，用完将**扣除玩家星光币**（1 星光币/次）。建议前置本地敏感词基础过滤，并将 AI 审核限制在免费次数内，避免让玩家花钱提建议。
- **错误与降级**：
  - `AI_INPUT_BLOCKED`：平台自带安审拦截（不扣费），提示玩家修改内容后重发。
  - `PERMISSION_DENIED`：玩家拒绝 AI 授权，禁止自动重试弹窗；平和降级（如改为仅允许勾选预设建议标签，或提示需授权）。
  - `AI_NETWORK_ERROR` / `AI_CALL_TIMEOUT`：先用 `sdk.ai.getResult({ traceId })` 查结果，确认失败前绝不重发。

### 4.4 作者端数据回收与导出方案
`sdk.storage` 无独立后台管理页，利用 `scope: 'game'` 全登录玩家可读的特性在游戏内闭环回收：
1. 在代码中配置作者白名单：`const AUTHOR_IDS = new Set(['[填入作者账号 user.id]'])`。
2. 当 `AUTHOR_IDS.has(String(sdk.context.user?.id))` 时，在信箱角落显示「导出全部建议」按钮。
3. 点击后调用 `sdk.storage.list({ prefix: 'mailbox:', scope: 'game' })` 获取所有展区桶列表，逐个 `get` 汇总，生成 JSON 或 CSV 文件触发浏览器下载（或一键复制到剪贴板），定期归档备份。

---

## 5. 本地联调与上线前验收清单

- **本地预览**：运行 `star-letter dev` 打开平台预览页；未接真实后端时在根目录 `star-letter.mock.mjs` 中为 `storage.get / set / list`（以及用到的 `ai.chat`）打桩。`sdk.share` 无需 mock，选中真实 `gameId` 并登录后直接走真实后端。
- **上线前真实档必测项**：
  1. 手机端（含微信/小程序）长按合成海报 `<img>` 能正常弹出系统「保存图片」菜单。
  2. 游客（未登录）生成海报与访问信箱时有清晰引导，不白屏报错。
  3. 两个账号分别向不同展区和同一展区提交建议，刷新后互可见、无丢条覆盖。
  4. 断网或模拟 `STORAGE_READ_UNAVAILABLE` 时，信箱提示稍后重试且不会清空原数据。
  5. 若启用 AI 审核，验证拒绝授权（`PERMISSION_DENIED`）与内容拦截（`AI_INPUT_BLOCKED`）的提示与降级。
  6. 作者账号登录游戏可一键拉取并导出全部展区建议。
