# CLOSING-29 整改 r5（B02 / seq 1098）

范围：`artifacts/closing-29/review-r4.md` 的 F-01、F-02、F-03、F-04、F-06 及结构项；F-05、F-07、F-08 已闭合，本轮不动。
交付方式：先红后绿；未提交 git。

## 0. 结论与红绿

- 五项阻断均在候选内闭合，修复落在既有生产职责，不新增验收专属旁路或第二份事实。
- 候选起点已含 r5 的部分改动（`registry.js` 原值 URL、`refresh.js` 在途恢复、`port-pool.js` 竞争口投影与单一限流解析、`cache-store.js` 摘要配对，mtime 晚于 review-r4）。本轮逐项复验，并补上：`registry.js` 后置重复身份校验移除、F-01「验收与正式链同一 URL 事实」回归、F-06 进程退出 79 回归、F-02 真实端口池回归。
- 红态：`artifacts/closing-29/rem-r5-red.log`，21 tests / 10 pass / 11 fail。红态由临时回退五项修复得到（scratch 副本，事后按 SHA-256 复原；最终树不含回退）。
- 绿态：`artifacts/closing-29/rem-r5-targeted-green.log`，23 tests / 23 pass / 0 fail（`tests/integration/closing29/*.test.mjs`）。
- 定向回归：`artifacts/closing-29/rem-r5-scope.log`，459 tests / 458 pass / 0 fail / 1 skipped。
- 全量：`artifacts/closing-29/rem-r5-full.log`，2906 tests / 2905 pass / **0 fail** / 1 skipped（924922.14 ms）。

### 红态逐项

| 项 | 回退后的失败用例 |
| --- | --- |
| F-01 | 「适配器交付的相对原图地址与正式链同一事实，不得由验收补全」「验收与正式卡片链消费适配器交付的同一 URL 事实」 |
| F-02 | 「真实端口池：新凭据先完成资格登记，旧凭据在途失败后仍由恢复链消费」「核验在途时重新获准，待办落盘后仍由本进程恢复链消费」 |
| F-03 | 「排队位置按仲裁优先级投影，不按插入索引」「等待准入的详情不计为 running」「排位只计能竞争同一准入槽的等待者」 |
| F-04 | 「HTTP 日期 Retry-After 与秒数走同一冷却截止值」「端口池不暴露仅测试调用的 markRateLimited」 |
| F-06 | 「同键替换在元数据提交前中断，读回仍配旧提交的字节」「同键替换在 .bin 改名后、.json 改名前退出 79，新进程读回旧提交」 |

## 1. F-01 验收与正式链消费同一 URL 事实

**根因**：验收阶段曾把适配器交付的相对 `file_url` 用实例 origin 补成绝对地址，正式链却原样消费相对地址；同一份作品源数据因此出现两个地址事实，验收可通过而正式下载以 `card_source_unknown` 拒绝。

**改法（单一 URL 事实＋单一准入）**：

- `src/server/platform/adapters/registry.js:163,182` 直接把适配器交付的 `work.fileUrl` 交给 `downloadPlanOf` 与真实传输链，不再出现 `new URL(work.fileUrl, origin)`（`rg` 实测仅两处原值使用）。
- 准入唯一实现仍是 `src/server/download/service.js:18-42` 的 `downloadPlanOf`；验收原图阶段走同一传输→落盘→解码/尺寸准入链（`registry.js:146-164`）。
- 删除 `invalidPost` 拒绝后的后置身份复检：条目身份由 `src/server/platform/adapters/yandere.js:117` 的 `invalidPost`（空 `sourcePid`／未映射条目）一次判定，`registry.js:106` 一次消费；原图阶段不再二次检查条目存在性或 `sourcePid`，不可达的 `if (!work)` 分支一并移除。

**证据**：

- `tests/integration/closing29/1098-f01-instance-download-chain.test.mjs:131`：适配器只给 `/data/1.jpg` 时验收失败且不落 active。
- 同文件 `:166`：同一份作品 JSON 同时喂给验收与正式卡片链；卡片链 `resolved.url` 保持原值，`requestCard` 以 400 `card_source_unknown` 拒绝，不建任务——两侧结论一致。
- 同文件 `:78`（绝对地址两侧接受）、`:121`（正式链无法命名的 URL 验收拒绝）。
- 命令 `node --test tests/integration/closing29/1098-f01-instance-download-chain.test.mjs` → 5 pass 0 fail。

## 2. F-02 待核验事实在本进程重新获准后的恢复入口

**根因**：恢复入口先判待办是否为空、后判是否有在途轮。核验在途时重登与端口资格登记可以先完成，此时待办尚未写入；恢复事件被丢弃，随后旧请求返回 `requires_login` 写入待办，本进程再无恢复标记可消费。

**改法（先记恢复请求，收口后消费）**：

- `src/server/platform/refresh.js:264-279` `resumePending()`：`if (round)` 在待办判空之前，在途轮置 `round.resumeRequested = true` 并返回 `{ resumed: 0, deferred: true }`；只有无在途轮时才读待办并另起恢复轮。
- `src/server/platform/refresh.js:203` 本轮 `drain` 收口、待办已落盘后消费一次恢复标记（`queueMicrotask(resumePending)`）；失败再挂账，不循环。
- 生产调用方不变：`src/server/main.js:161` 重登成功回调在端口资格登记后调用。

**证据**：

- `tests/integration/closing29/1098-f02-reauth-resume.test.mjs:53`：真实端口池 7911 先以旧凭据合格；旧凭据核验在途时，新凭据先完成资格登记并调用 `resumePending()`（返回 `deferred:true`，待办仍为 0）；释放旧请求的 `requires_login` 后，同进程恢复轮以新凭据完成（两轮汇总，第二轮 `completed=1,pending=0`）。
- 同文件 `:124`：同型事件次序（在途时重登，待办落盘后恢复）。
- 同文件 `:25`：首轮结束且待办已写入后重登，恢复轮完成。
- 命令 `node --test tests/integration/closing29/1098-f02-reauth-resume.test.mjs` → 3 pass 0 fail。

## 3. F-03 公开排位与实际授予资格同一候选关系

**根因**：公开排位只对全局等待者按插入索引排序，未区分槽类（图片/Ajax）与可竞争端口；详情读面还把等待 Ajax 准入的任务计为 `running`。于是不能竞争同一准入槽的请求仍占排位，读面与仲裁结论不一致。

**改法（排位与仲裁共用同一关系）**：

- `src/server/platform/port-pool.js:274-282` `competingPorts()`：按指定口、资格、冷却、账号过滤可竞争端口；`:286-301` `queuePosition()` 只计同 `task.kind`、同排序权威 `rankOf`、且候选口有交集的等待者。
- `src/server/preview/detail-queue.js:135-147` `projections()`：`phase === 'admission'` 计 `waiting`，不计 `running`；`:150-175` `status()` 统一使用该投影，`admissionPosition` 在读取时求值。
- grant 不暴露 `position`，verdict 不暴露无读点的 `action`。

**证据**：

- `tests/integration/closing29/1098-f03-queue-projection.test.mjs:70`：只可用 7912 的同级等待者不占 7911 详情的位置；图片下载等待者不计入 Ajax 详情排位；释放一个 Ajax 槽后详情立即开始，图片槽未被释放。
- 同文件 `:20`（位置按 `rankOf` 投影）、`:43`（准入等待不计 `running`，`waiting=1`）。
- 命令 `node --test tests/integration/closing29/1098-f03-queue-projection.test.mjs` → 3 pass 0 fail。

## 4. F-04 限流头解析单一权威与移除 test-only 导出

**根因**：端口池曾用 `Number` 自行解释 `Retry-After`，HTTP 日期无法进入唯一冷却截止值；同时对外暴露仅测试调用的 `markRateLimited`。

**改法（一个解析器、一个写入点、一个生产入口）**：

- `src/server/platform/port-pool.js:198` 直接复用 `src/server/platform/failure.js:66-72` 的 `parseRetryAfterMs`（秒数与 HTTP 日期同一权威）；`:192-207` `settleGrant` 先登记冷却再释放槽。
- `markRateLimited` 仍是 `port-pool.js:111-120` 的闭包内唯一冷却写入点；导出面 `:457-460` 不再包含它，生产唯一入口是 `settleGrant`。
- `src/server/preview/detail-channel.js` 不再解析或收窄限流头（`rg -n 'Number\(|retryAfter|markRateLimited'` 0 命中），只消费授予结算结果。

**证据**：

- `tests/integration/closing29/1098-f04-cooldown-authority.test.mjs:31`：HTTP 日期 → `retryAfterMs=30000`，冷却期内不放行，到期由权威定时器唤醒授予。
- 同文件 `:65`：真实池导出面无 `markRateLimited`。
- 同文件 `:16`（较短值不缩短）、`:70`（到期唤醒已排队者）。
- 命令 `node --test tests/integration/closing29/1098-f04-cooldown-authority.test.mjs` → 4 pass 0 fail。

## 5. F-06 持久缓存配对区分本次提交与旧提交

**根因**：持久层字节文件名只含键摘要，同键替换会先覆盖旧字节再提交元数据；在两次改名之间退出时，旧元数据指向已被覆盖的新字节，跨进程把未提交内容当成已提交缓存。

**改法（字节名带内容摘要，元数据改名即提交点）**：

- `src/server/preview/cache-store.js:15-19` 字节文件名＝键摘要＋内容摘要，本次提交与旧提交的字节各有独立文件名。
- `src/server/preview/cache-store.js:65-87` 写序：写临时字节→写临时元数据→改名字节→改名元数据→删除旧字节。提交点＝元数据改名；提交前中断时旧元数据仍只指向旧字节，新字节是无人引用的孤儿。
- `src/server/preview/cache-store.js:98-141` 启动盘点删除全部 `.part` 与无元数据引用的 `.bin`，再按同一 `overflowKeys` 做过期/容量逐出；元数据损坏或字节缺失时成对清理。

**证据**：

- `tests/integration/closing29/1098-f06-integrity-and-temp-bytes.test.mjs:117`：独立子进程走真实 `prefetch → get → store.write`，在蓝图 `.bin` 改名后、`.json` 改名前退出 79；新进程读回旧提交的红图与旧期限，启动盘点清除孤儿字节。
- 同文件 `:70`：注入改名失败，旧元数据只确认旧字节。
- 同文件 `:49`（临时/孤立字节跨启动清理）、`:62`（无自指 `totalBytes`）。
- 命令 `node --test tests/integration/closing29/1098-f06-integrity-and-temp-bytes.test.mjs` → 6 pass 0 fail。

## 6. 结构项

- 删除 `registry.js` 原图阶段不可达的 `if (!work)` 分支（前一步已拒绝空列表），不再对 `invalidPost` 已保证的条目身份做二次校验；`sourcePid` 在验收内只作为 `downloadPlanOf` 的输入使用一次。
- 删除端口池仅测试调用的公开 `markRateLimited`，生产结算唯一入口为 `settleGrant`。
- 未新增 `extends`；未新增全局/模块级可变状态持有者。`port-pool` 的冷却定时器仍属既有 `@state-holder pixiv-port-pool`；详情队列、预览缓存与持久缓存的可变状态仍由各自工厂闭包持有。

## 7. 门禁

| 检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 2906 tests / 2905 pass / **0 fail** / 1 skipped（924922.14 ms） |
| `tests/integration/closing29/*.test.mjs` | 23 tests / 23 pass / 0 fail |
| 定向平台/预览/下载/图片域（137 文件） | 459 tests / 458 pass / 0 fail / 1 skipped |
| 单文件体积（12 种代码后缀） | `SCANNED=1499 CODE_COUNT=0 MAX=19942 src/server/platform/port-pool.js` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（46 已实现 / 18 未实现 / 4 不涉及 / 7 待依赖） |
| `node tools/verify-batch-table.mjs B01` | `PASS BATCH-TABLE B01` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2027` |
| `python -B …/核查R275.py --zip …` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B02 artifacts/acceptance` | exit 0 |

全量唯一跳过项为既有 r5 B1 监听故障夹具（环境无法构造），与本轮改动无关。

## 8. 账目同步

- `artifacts/B02/fill.json`：seq 88/90/92/93/94/1087/1088 的实现位置改为当前锚点（`registry.js:107-227`、`refresh.js:207-282`、`port-pool.js:152-158/231-237/274-301/333-343/345`、`cache-store.js:98-141` 等），证据补入本轮用例（F-01 `:131/:166`、F-02 `:25/:53/:124`、F-03 `:20/:43/:70`、F-04 `:16/:31/:65/:70`、F-06 `:49/:70/:117`）。
- `artifacts/B02/rule-table.md` 由 `node tools/export-batch-table.mjs B02` 再生：75 条，已判定 75，未判定 0。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 的 L89/L91/L93/L94/L95/L104/L105 同步同一 loc/ev；脚本逐列比对 fill.json 与矩阵（11 个相关 seq）`MISMATCH=0`，矩阵仍为表头＋555 数据行。

## 9. 对最高要求第 2—5 项的自证

- **第 2 项 模块化**：修复均落回既有职责——URL 准入在 `download/service.js`，恢复入口在 `refresh.js`，排位/冷却在 `port-pool.js`，详情读面投影在 `detail-queue.js`，持久配对在 `cache-store.js`。无新增 `extends`；无新增未登记全局可变状态；跨模块只经既有导出面调用。单文件最大 19942 B，`CODE_COUNT=0`。
- **第 3 项 禁止补丁套补丁**：同一事实只保留一个权威——作品 URL 由适配器交付、经 `downloadPlanOf` 一次解释；限流头只由 `failure.parseRetryAfterMs` 解析、由 `settleGrant` 一次写入冷却；队列顺序只由 `rankOf`＋`competingPorts` 决定；持久配对只由元数据改名提交。没有覆写、旁路或兼容层。
- **第 4 项 禁止给不存在的东西加判定**：删除不可达的 `if (!work)` 与 `invalidPost` 后的重复身份复检；删除仅测试调用的 `markRateLimited` 公开面；`resumePending` 有生产调用方（`main.js:161`）与回归用例；新增测试夹具只在 `tests/` 下。
- **第 5 项 留下修改空间**：地址事实、冷却截止值、排位关系、持久配对各自单点表示；账目锚点随代码同步，未在文档另抄一份实现事实。后续改动只需改对应单点。

## 10. 未做与风险

- 未提交 git（按派单）。
- `port-pool.js` 当前 19942 B，距 20000 B 仅 58 B；后续新增逻辑应先按功能边界拆分。
- 红态证据由临时回退五项修复产生，回退只存在于 scratch 副本，最终树已按 SHA-256 复原并与红态前的哈希一致。
