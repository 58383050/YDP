# CLOSING-29 整改 r2 报告

- 批次：B02；同步范围：B01 seq 536、B02 seq 60/76/88/90/92–101/1086–1088。
- 输入：`artifacts/closing-29/review.md` 的 F-01 至 F-08。
- 交付：红态反例 → 实现 → 绿态回归；本报告落盘，未提交 git。
- 红态证据：`artifacts/closing-29/rem-r2-red.log`（14 tests / 2 pass / 12 fail）。
- 绿态定向证据：`artifacts/closing-29/rem-r2-targeted.log`（45 tests / 45 pass / 0 fail）。
- 全量证据：`artifacts/closing-29/rem-r2-full.log`（2870 tests / 2869 pass / 0 fail / 1 skipped）。

## 1. F-01 · seq 60、76、88 · 实例验收走真实适配器与下载准入

**根因**：旧流水线第 5、6 段只看端点 HTTP 结果，未消费适配器解析出的作品、画师与标签事实，也未把原图字节交给正式下载的尺寸/解码准入。

**改法**

- `src/server/platform/adapters/registry.js:41-49`：新增 `verifyOriginalViaLanding`，字节先落临时文件，再调用正式下载同一准入 `assertOriginalFileAdmission`；验证后删除临时目录。
- `src/server/platform/adapters/registry.js:166-187`：原图阶段改用真实 `createMoebooruClient({ origin }).fetchPosts` 取首个作品，按 `work.fileUrl` 取真实字节；非图像/不可解码统一 `invalid_image_bytes`，不再以端点 200 判通过。
- `src/server/platform/adapters/registry.js:189-200`：全流程阶段改用真实 `fetchArtist`/`fetchTag`；作品带画师标记但解析不到精确画师时返回 `artist_not_found`。
- `src/server/platform/adapters/registry.js:203-209`：只有上述阶段全部通过才在同一事务写 `active` 并登记三序队尾。

**回归用例**（`tests/integration/platform/88-instance-real-verification.test.mjs`）

- `:60` 真实适配器协议与可解码原图都通过后才 active。
- `:69` 原图端点返回 `text/plain` 不得通过原图阶段。
- `:79` 画师端点不可解析正文不得通过全流程阶段。

红态：`:69`/`:79` 均 `true !== false`（旧实现误判通过）；绿态：3/3 pass。

## 2. F-02 · seq 90 · 启动核验 pending 事实接入恢复链

**根因**：`refresh_check_pending` 只有写点，启动轮不读取；上一进程留下的未完成核验无法在下一进程继续。

**改法**

- `src/server/platform/fact-journal.js:16-23`：新增 `read()`，按行解析 JSONL；文件不存在返回空数组。
- `src/server/platform/refresh.js:62-70`：新增 `pendingRecovery()`，折叠 `refresh_check_pending` 与 `refresh_check_recovered`，得到仍需核验的账号。
- `src/server/platform/refresh.js:174-186`：启动轮把恢复账号排到队首，并发布 `refresh_recovery_resumed`。
- `src/server/platform/refresh.js:133-139`：恢复账号核验成功后追加 `refresh_check_recovered`，下一次启动不再重复消费。
- `src/server/platform/refresh.js:145-153`：仍未完成的账号继续写 `refresh_check_pending`，保持既有退避语义。

**回归用例**（`tests/integration/platform/90-startup-refresh-recovery.test.mjs:7`）

- 预置 `refresh_check_pending`，启动轮实际核验该账号，断言 `refresh_recovery_resumed`、完成列表与 `refresh_check_recovered` 三件事同时成立。

红态：用例 fail（恢复账号未进入核验）；绿态：1/1 pass。

## 3. F-03 · seq 94 · 当前高清等待提供可观测状态

**根因**：详情队列只有 `open/leave/clear`，等待与运行状态没有读面。

**改法**

- `src/server/preview/detail-queue.js:126-141`：新增 `status()`，返回 `state`、`position`、`current`、`running`、`waiting`、`queuedForMs`；`enqueuedAt` 与 `current` 由该读面消费，不再是写点。
- `src/server/preview/routes.js:72-80`：新增生产读面 `GET /api/preview/detail/status`，参数与高清请求同一 `argsOf`（含作用域与版本）。

**回归用例**（`tests/integration/preview/94-detail-queue-observable.test.mjs`）

- `:9` 当前等待、运行、离开队列分别可读到状态与位置。
- `:38` 生产 HTTP 读面存在且返回同一状态对象。

红态：两条均 fail（无 `status`、无路由）；绿态：2/2 pass。

## 4. F-04 · seq 92、93、95–99 · 详情请求经同一 Ajax 准入、已验 Cookie、429 冷却

**根因**：`detailPorts` 未消费 Ajax 配额；详情通道直接开传输；已验端口 Cookie 未传入取图层；429 的 `Retry-After` 在 `fetchIllustPages` 与图片响应两处丢失。

**改法**

- `src/server/platform/port-pool.js:264-274`：`detailPorts` 默认只返回仍有 Ajax 容量的合格口；`capacity:false` 仅用于“是否还有任何合格口”的判定，不用于绕过槽位。
- `src/server/preview/detail-channel.js:13-59`：详情传输前先 `pool.acquire({kind:'ajax',category:'detail',tier:'preview'}, {onlyPort})`；槽满时等待最高优先详情队列，释放后使用 `grant.cookies`；429 调 `markRateLimited` 后停止，非线路故障不换口。
- `src/server/preview/hd.js:33-41`：`resolveUrl` 接收端口 Cookie，优先于全局会话。
- `src/server/preview/hd.js:70-71`：图片响应 429 转发 `retryAfter`。
- `src/server/preview/hd.js:114-121`：详情通道把 `retryAfter` 继续传给缓存/路由边界。

**回归用例**

- `tests/integration/preview/95-detail-admission.test.mjs:18` 槽满时不派发，释放后使用已验端口 Cookie。
- `:40` 429 登记冷却并停止。
- `:50` 真实 `hd` 取图层把端口 Cookie 与 `Retry-After` 传到边界。
- `tests/integration/preview/96-detail-isolation.test.mjs:10` 详情只占 Ajax 准入槽，不占普通图片 3 槽。
- `tests/integration/platform/92-eight-ports-consumers.test.mjs:14` 四类流量同池，详情可用尽 8 个合格口。

红态：`:18` 第四个 Ajax 已派发（`1 !== 0`），`:50` `retryAfter` 为 `undefined`；绿态：上述用例全 pass。

## 5. F-05 · seq 95、96、99 · 点开正在普通预取的当前页立即取图

**根因**：缓存用同一张在途表，详情 `get` 直接复用普通预取的 Promise，导致当前详情等普通队列。

**改法**

- `src/server/preview/cache.js:23`：在途表拆成 `inflight.detail` 与 `inflight.prefetch`。
- `src/server/preview/cache.js:111-113`：详情 `get` 只查详情在途表，始终使用详情取图器。
- `src/server/preview/cache.js:117-126`：普通预取在详情在途时等详情；预取自身结果只在缓存无条目时写入，不能覆盖当前详情结果。

**回归用例**（`tests/integration/preview/95-prefetch-promotion.test.mjs:8`）

- 普通预取挂起时打开当前页，断言详情 loader 立即被调用，并在释放预取前完成；随后详情结果成为可信命中。

红态：调用序列只有 `['ordinary']`，缺 `detail`；绿态：1/1 pass。

## 6. F-06 · seq 100、101、1086–1088 · 完整缓存与未校验字节分账

**根因**：退出 `clear()` 把已完成内存条目一并删除，进程重启后无法复用；取图层把 2xx 但非图像的正文标为 `ok`，缓存随即保存并起算 24 小时。

**改法**

- `src/server/preview/cache-store.js:21-58`：新增文件缓存载体，键经 SHA-256 命名，元数据与字节分文件，临时文件原子 rename；`read/write/remove` 只处理已校验完成条目。
- `src/server/preview/cache.js:56-67`：缓存未命中时读 store；过期或版本不符即删除。
- `src/server/preview/cache.js:89-103`：只有 `result.ok` 且版本未变才写内存与 store。
- `src/server/preview/cache.js:131-134`：`clear()` 只清内存与在途代次，不删 store 中已完成条目。
- `src/server/http/routes.js:147`：生产组合根以 `dataDir/preview-cache` 装配文件缓存。
- `src/server/preview/hd.js:73-82`：先排除动图容器，再拒绝非 `image/*` 嗅探结果为 `invalid_image_bytes`，不再回落响应头 Content-Type。
- `src/server/preview/hd.js:153-157`：本地文件路径同样先排除动图、再拒绝非图像字节。

**回归用例**

- `tests/integration/preview/1087-complete-cache-persist.test.mjs:19` `clear` 后重建缓存实例仍复用已完成校验缓存。
- `:38` `text/plain` 响应不得当作完整缓存复用，下一次重新请求。
- `tests/integration/preview/1088-detail-cache-scope-version.test.mjs:31` 失败结果不入缓存。
- `tests/integration/image/77-static-avif-chain.test.js` 静态 AVIF/GIF 通过，动态 AVIF/GIF/WebP 与 ugoira 返回 415。

红态：1087 两条 fail（`clear` 后重新请求、`text/plain` 被缓存）；绿态：上述用例全 pass。

## 7. F-07 · seq 95、99、1088 · 版本键含内容键，在途旧版本不写新缓存

**根因**：生产版本串漏 `content_key`；详情键无版本；缓存只在网络完成时采样版本，旧在途结果会写成新版本缓存。

**改法**

- `src/server/preview/version.js:3-8`：`previewVersionOf` 统一生成 `source:sourcePid:content_key:status` 版本串。
- `src/server/http/routes.js:140-141`：生产 `versionOf` 只调该函数，不另拼版本串。
- `src/server/preview/detail-key.js:3-5`：详情键统一为 `scope#work#page#version`。
- `src/server/preview/detail-queue.js:81-107`：`open/leave` 携带版本，任务键含版本。
- `src/server/preview/cache.js:51-54`：缓存键由同一 `detailKeyOf` 生成，版本参与键。
- `src/server/preview/cache.js:86-103`：完成时重新计算当前版本，与发起时不一致则不写缓存。

**回归用例**（`tests/integration/preview/1088-inflight-version-race.test.mjs`）

- `:10` v1 在途期间版本变 v2，旧字节不得写成 v2 缓存，下一次必须重取。
- `:32` 详情队列在途键含版本，新版本不等待旧任务。
- `:43` 生产版本键随 `content_key` 变化。

红态：模块缺失/用例 fail；绿态：3/3 pass。

## 8. F-08 · seq 536、95–98 · 清理无消费者公开面与任务字段

**根因**：`pending-queue` 把内部 `get` 放进公开返回面；详情任务写入 `result` 等无读点字段。

**改法**

- `src/server/arbitration/pending-queue.js:81`：公开面只返回 `{ add, resolve, list }`；`get` 保持内部函数（`:72`）。
- `src/server/preview/detail-queue.js:104`：任务不再写 `result`；`enqueuedAt` 与 `current` 保留，因为 `status()` 已实际读取（`:126-141`）。
- `src/server/preview/detail-queue.js:81-107`：任务结果仍经 Promise 交付，不另存第二份。

**回归用例**

- `tests/unit/arbitration/536-public-surface.test.mjs:9` 公开键严格等于 `['add','list','resolve']`。
- `tests/integration/preview/100-detail-process-only.test.mjs:8` 退出清空等待项，不重建历史页。

红态：公开键多出 `get`；绿态：1/1 pass，既有 536/100 用例保持通过。

## 9. 门禁结果

| 项目 | 实际结果 |
| --- | --- |
| 红态定向 | 14 tests / 2 pass / 12 fail，`rem-r2-red.log` |
| 绿态定向（19 文件） | 45 tests / 45 pass / 0 fail，`rem-r2-targeted.log` |
| 全量串行 `node --test --test-concurrency=1` | 2870 tests / 2869 pass / **0 fail** / 1 skipped，`rem-r2-full.log` |
| 单文件体积（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`） | `SCANNED=1483 CODE_COUNT=0`，最大 19,926 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（已实现 46 / 未实现 18 / 不涉及 4 / 待依赖 7） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2019` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102、G=536、nonG=572、old_implementation_payloads=0 |

过程说明：全量首跑暴露 seq 77 的 ugoira 分支被“非图像字节”检查提前拦截（502 而非 415）。已把动图排除移到非图像拒绝之前（`hd.js:73-82`、`:153-157`），定向 6/6 与全量均转绿。

## 10. 最高要求第 2—5 项逐项自证

| 项 | 自证 |
| --- | --- |
| 2 模块化 | 新增 `version.js`、`cache-store.js` 均为单一职责纯模块；`detail-key.js` 是唯一详情键格式；依赖只经导出函数注入（`createPreviewCache({ store, versionOf })`、`createDetailChannel({ pool })`），无深引用对方内部字段；无新增 `extends`；可变状态全部在工厂实例内，无新增模块级 `@state-holder`；20 KB count=0。 |
| 3 禁止补丁套补丁 | 实例验收只保留一条权威路径（真实适配器 + 正式尺寸准入）；详情请求只经 `detail-channel` 的 Ajax 准入；版本串只在 `previewVersionOf` 生成；缓存键只在 `detailKeyOf` 生成。未新增覆写层、兼容层或第二套实现。 |
| 4 禁止给不存在的东西加判定 | 删除了 `pending-queue.get` 公开面与详情 `task.result`；`status()` 读取的 `enqueuedAt/current` 保留；新增 `GET /api/preview/detail/status` 是 F-03 要求的观测入口，有生产路由与回归消费者；未新增不可达分支或“以后可能”回退。 |
| 5 修改空间 | 版本、键、缓存落盘、准入、状态各自单点；改版本规则只动 `version.js`，改键格式只动 `detail-key.js`，改落盘只动 `cache-store.js`；同一事实不在多处重复表示。 |

## 11. 结论

F-01 至 F-08 均有红态反例、实现落点与绿态回归；全量 0 fail、体积 count=0、四支校验器与需求包核查全 PASS。本报告为整改交付，未执行 git 提交。
