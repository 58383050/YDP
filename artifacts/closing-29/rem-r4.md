# CLOSING-29 整改 r4（B02 / seq 1098）

范围：`artifacts/closing-29/review-r3.md` 的 F-01、F-02、F-03、F-04、F-06、F-07。
交付方式：先落 6 组反例（红），再改数据流（绿）；未提交 git。

## 0. 结论与红绿

- 六项阻断均已在生产路径闭合，不再用独立暂存、第二份冷却期限或出网边界二次会话采样补洞。
- 红态：`artifacts/closing-29/rem-r4-red.log`，14 tests / 2 pass / 12 fail。
- 绿态：`artifacts/closing-29/rem-r4-targeted-green.log`，14 tests / 14 pass / 0 fail。
- 定向回归：预览 114/114；平台＋下载＋封面 529 tests / 528 pass / 0 fail / 1 skipped；图片 13/13。
- 全量：`artifacts/closing-29/rem-r4-full.log`，2897 tests / 2896 pass / **0 fail** / 1 skipped（867833.84 ms）。

## 1. F-01 实例验收贯穿正式下载准入

**根因**：验收原图阶段用硬编码 `relPath:'original'` 走传输，只证明“能取到字节”，没有经过正式卡片链的站点识别、扩展名、文件名与目标路径准入；自定义实例可在验收通过后被正式链以 `card_source_unknown` 拒绝。

**改法（单一准入）**：

- `src/server/download/service.js:18-41` 新增并导出 `downloadPlanOf`：站点、扩展名、文件名、目标路径的唯一准入；`resolveCardUnit` 在 `service.js:148-158` 复用它。
- `src/server/platform/adapters/registry.js:167-190` 验收原图阶段改调 `downloadPlanOf`，再用正式传输/落盘/尺寸准入链 `createHttpTransfer`＋`createOriginalSink`＋`assertOriginalFileAdmission`，`staged.commit()` 后 `statSync` 验证非空（`registry.js:191-193`）；正式链不接受的 URL 在验收阶段即失败。
- 自定义实例命名：`src/server/download/naming.js:17-26` 对非 P/Y/D 来源按“来源主机＋编号＋画师”命名，`downloadHostOf`（`naming.js:29-35`）取 URL 主机（含端口）；卡片解析把来源行原样交给下载域（`src/server/download/card-resolver.js:79,150,170`）。
- 协议阶段拒绝无作品身份的响应：`src/server/platform/adapters/yandere.js:117` 记录 `invalidPost`（含 null 条目、缺 id），`registry.js:131-135` 归为 `protocol_compat`。

**证据**：

- `tests/integration/closing29/1098-f01-instance-download-chain.test.mjs:72` 正式卡片链接受验收通过的同一来源；`:115` 正式链无法命名的 URL 验收失败且不落 active；`:125` null id / null 条目不通过协议阶段。
- 命令 `node --test tests/integration/closing29/1098-f01-instance-download-chain.test.mjs` → 3 pass 0 fail。

## 2. F-02 本进程重新获准后的恢复入口

**根因**：启动核验失败写入的 `refresh_check_pending` 只在下一轮 `startRound()` 被消费；重登成功回调只更新登录事实与端口资格，没有调用恢复链，故必须重启才能恢复。

**改法（恢复链只消费待办）**：

- `src/server/platform/refresh.js:264-282` 新增 `resumePending()`：无授权返回 0；只取待办 uid 对应的管理账号；轮次在途时置 `resumeRequested`，否则直接 `startRound({accounts: uids})`。
- `src/server/platform/refresh.js:203` 在 `drain` 收口后消费一次恢复标记，失败再挂账不循环。
- `src/server/main.js:148-161` 重登成功回调先等 `qualifyPixivPorts()` 完成端口资格登记，再调 `resumePending()`；避免恢复轮在无合格口时把同一待办再次挂账。

**证据**：

- `tests/integration/closing29/1098-f02-reauth-resume.test.mjs:16` 首轮无凭据落 1 条待办 → 同进程重登 → 恢复链实际消费并完成第二轮（`completed=1,pending=0`）。
- 既有 `tests/integration/platform/refresh.test.js:239` 的调度面枚举同步加入 `resumePending`：它是重新获准后的恢复入口，不是手动/定时查新触发面。
- 命令 `node --test tests/integration/closing29/1098-f02-reauth-resume.test.mjs` → 1 pass 0 fail。

## 3. F-03 仲裁与消费者投影同一队列顺序

**根因**：`port-pool` 读面把 `waiters.indexOf(waiter)`（插入索引）当排位，仲裁却按 `rankOf`（下载饥饿 > 高清预览 > 正式下载 > 后台）选口；详情读面还把等待 Ajax 准入的任务计为 `running`，`waiting` 为 0。

**改法（同一排序权威）**：

- `src/server/platform/port-pool.js:285-291` `queuePosition` 与 `arbitrate` 共用 `rankOf`，位置＝优先级稳定排序后的下标；`acquire` 的 `handle.position()`（`port-pool.js:349-351`）只调它。
- `src/server/preview/detail-queue.js:135-148` 新增读面投影：`running` 只计已开始上游取图的任务，`admission` 相位计入 `waiting`；`status`（`detail-queue.js:150-175`）统一使用该投影。
- `src/server/preview/detail-channel.js:38` 上报 `position: () => handle.position()`，队列在读取时求值；删除 `task.port` 与 `fetching` 报告里的无读点端口字段（`detail-channel.js:45`）。

**证据**：

- `tests/integration/closing29/1098-f03-queue-projection.test.mjs:18` 先入队后台、后入队详情，`detail.position()=0`、`background.position()=1`；verdict 无 `action`、grant 无 `position`。
- 同文件 `:40` 三个 Ajax 槽占满时，详情读面 `phase=admission`、`running=0`、`waiting=1`，释放一槽后完成。
- 命令 `node --test tests/integration/closing29/1098-f03-queue-projection.test.mjs` → 2 pass 0 fail。

## 4. F-04 429 冷却单一权威与到期唤醒

**根因**：冷却截止值曾被多个结算点写；后到的较短 Retry-After 会覆盖已生效的更长期限；冷却到期后没有仲裁唤醒，旧等待者要等新请求才被放行；verdict 的 `action` 无读者。

**改法（一个写入点＋一个唤醒）**：

- `src/server/platform/port-pool.js:125-134` `markRateLimited` 是冷却截止值唯一写入点，只允许延长（`until > cooldownUntil` 才写）。
- `src/server/platform/port-pool.js:138-153` 一次性、`unref` 的到期唤醒定时器只推动既有 `arbitrate()`，不是守护进程；`acquire` 入队时补挂（`port-pool.js:371`）。
- `src/server/platform/port-pool.js:206-219` `settleGrant` 先登记 429 冷却再释放槽位，返回的 `retryAfterMs` 是本池冷却事实的剩余量；`release` 不再返回 `action`（`port-pool.js:226-232`）。
- `src/server/preview/detail-channel.js` 不再写冷却；`src/server/platform/refresh.js:124-130` 只消费池返回的 `retryAfterMs`，不自行解释 Retry-After。

**证据**：

- `tests/integration/closing29/1098-f04-cooldown-authority.test.mjs:14` 先 30s、后 1s，推进 2s 仍无合格口（短值不缩短）。
- 同文件 `:24` 占满 3 槽并排队，429 冷却期内不放行；时钟到期由权威定时器唤醒并授予 7911，无需新请求。
- 命令 `node --test tests/integration/closing29/1098-f04-cooldown-authority.test.mjs` → 2 pass 0 fail。

## 5. F-06 单一完整性策略与临时字节清理

**根因**：本地与远端各自实现动画排除/解码器不可用/禁止缓存三分支；缓存启动盘点只枚举已提交 `.json`，中断留下的 `.part` 与孤立 `.bin` 跨启动留盘并绕过容量；`cache.js` 另维护一份只服务自身的 `totalBytes`。

**改法（单一策略＋单盘点）**：

- `src/server/preview/hd.js:57-74` 新增 `integrityOf(bytes,{origin,source})`：三类结果只在这里判定；远端调用 `hd.js:138`，本地调用 `hd.js:201`。
- `src/server/preview/cache.js` 删除 `totalBytes`，容量只由 `overflowKeys` 对条目集合计算（`cache.js:35-44`）。
- `src/server/preview/cache-store.js:80-110` 启动盘点先删除全部 `.part` 与无对应 `.json` 的孤立 `.bin`，再按同一 `overflowKeys` 做过期与容量逐出；元数据损坏/字节缺失时元数据与字节一起清。

**证据**：

- `tests/integration/closing29/1098-f06-integrity-and-temp-bytes.test.mjs:13` 本地动画按同一策略返回 `animatable_excluded` 且不换源；`:40` `hd.js` 只有 1 处 `decodeProbe(`；`:48` 32 B 上限下 `.part`、孤立 `.bin` 全清；`:61` `cache.js` 无 `totalBytes`。
- 既有 `tests/integration/preview/hd-fetch.test.js:137` 的本地动画期望同步为 `{ok:false,reason:'animatable_excluded',retryable:false}`，与远端同一策略结果一致。
- 命令 `node --test tests/integration/closing29/1098-f06-integrity-and-temp-bytes.test.mjs` → 4 pass 0 fail。

## 6. F-07 空作用域不在出网边界重读会话

**根因**：路由用空串表示当时无 P 登录；取图边界把空串等同“缺作用域”，重读会话仍为空时以 `accountUid:null` 进池，池对 null 不约束账号，实际授予了端口凭据，造成同一请求出现“空授权键＋真实账号凭据”两份事实。

**改法（授权一次成形）**：

- `src/server/preview/hd.js:37-55` `authorizationAtBoundary`：显式作用域（含空串）只按作用域解析；空串直接 `authorized:false`，不读会话；非空 `P:uid` 在有端口池时只给账号键，凭据由授予口提供；无池装配才在入口采样一次同账号会话。
- `src/server/preview/hd.js:96-111` `resolveUrl` 删除会话兜底与 `scopeUid` 二次比较，P 必须有授权且凭据来自授予口/入口采样。
- `src/server/preview/hd.js:146,163` 无授权 P 候选在入池前以 `no_authorization` 跳过，不占用端口、不使用端口 Cookie。

**证据**：

- `tests/integration/closing29/1098-f07-empty-scope-single-fact.test.mjs:37` 空 scope：`sessionReads=0`、无出网调用；`:47` 非空 `P:u1`：`sessionReads=0`，只用 7911 的端口 Cookie。
- 命令 `node --test tests/integration/closing29/1098-f07-empty-scope-single-fact.test.mjs` → 2 pass 0 fail。

## 7. 门禁

| 检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 2897 tests / 2896 pass / **0 fail** / 1 skipped，867833.84 ms |
| 单文件体积（12 种代码后缀） | `SCANNED=1496 CODE_COUNT=0 MAX=19977 src/server/platform/port-pool.js` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（46 已实现 / 18 未实现 / 4 不涉及 / 7 待依赖） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2026` |
| `python -B …/核查R275.py --zip …` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0 |
| `git diff --check -- src tests artifacts/B02 artifacts/acceptance` | exit 0 |

## 8. 账目同步

- `artifacts/B02/fill.json` 的 seq 88/90/92/94/95/99/100/101/1086/1087/1088 已改为当前实现锚点；88/90/92/94/95/99/1087/1088 的 `ev` 追加本轮回归用例。
- `artifacts/B02/rule-table.md` 由 `node tools/export-batch-table.mjs B02` 再生（75 条，已判定 75，未判定 0）。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 的 G-CAND-94/96/98/100/101/105/106/107/108/109/110 十一行同步同一锚点与证据；行数仍为表头＋555 行。

## 9. 对最高要求第 2—5 项的自证

- **第 2 项 模块化**：新增能力都落在既有职责内——下载准入在 `download/service.js`，冷却/仲裁在 `port-pool.js`，完整性策略在 `hd.js`，容量盘点在 `cache-store.js`，恢复入口在 `refresh.js`；没有新增 `extends`，没有新建补丁文件。`port-pool` 的 `cooldownTimer` 属既有 `@state-holder pixiv-port-pool`；`detail-queue`/`cache` 的可变状态仍由各自工厂闭包持有。单文件 19977 B，`CODE_COUNT=0`。
- **第 3 项 禁止补丁套补丁**：F-01 删掉验收专用硬编码命名，改由 `downloadPlanOf` 单一准入；F-04 删掉多处冷却写入，只保留 `markRateLimited`；F-06 删掉本地/远端两套完整性分支，只保留 `integrityOf`；F-07 删掉出网边界的会话兜底，授权只在入口成形一次。没有覆写、旁路或兼容层。
- **第 4 项 禁止给不存在的东西加判定**：删除了无读点的 verdict `action`、grant `position`、`task.port`、`cache.totalBytes`；`resumePending` 有生产调用方（`main.js` 重登回调）与回归用例；`no_authorization` 只在 P 候选无授权时产生并被 `fetchThrough` 消费。
- **第 5 项 留下修改空间**：冷却事实只剩 `port-pool.cooldownUntil` 一处，消费者只读 `retryAfterMs`；下载命名只剩 `downloadPlanOf` 一处；完整性判定只剩 `integrityOf` 一处；授权键/凭据只剩 `authorizationAtBoundary` 一处。后续改动不需要同步第二份事实。

## 10. 未做与风险

- 未提交 git（按派单）。
- `port-pool.js` 当前 19977 B，距 20000 B 仅 23 B；本轮未再压缩代码，后续新增逻辑应先按功能边界拆分。
- 全量唯一跳过项为既有 r5 B1 监听故障夹具（环境无法构造），与本轮改动无关。
