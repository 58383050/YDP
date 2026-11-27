SECOND_REVIEW_FULL: FAIL/5

# B08 M1 施工全量审核 r1

## 0 派单越界检查

派单越界检查：无

六项均要求审核取证，列出的零失败、字节上限和分区结果作为验收断言核验。业务索引回原件复核。范围块对应 B08 M1 的 11 条 seq，写入以 §0 唯一报告和探针目录授权为限。

## 1 功能完整与逐 seq 核验

定向实跑 `node --test --test-concurrency=1 'tests/unit/notifications/*.test.js' 'tests/integration/notifications/*.test.js' tests/integration/logs/31-diagnostic-package.test.js tests/integration/logs/logs-domain.test.js`，`tests 46 / pass 46 / fail 0`。施工申报第 13 行记录 53 项通过。本轮按独立实跑结果记录 46 项。

| seq | 原件义务与独立核验 |
|---|---|
| 31 | G-CAND-36。`diagnostics.js:22–37` 执行 30 天清理、读取及两层脱敏，并写导出审计。`wiring/log-domain.js:9–29` 注入抓取任务读面。`31-diagnostic-package.test.js` 三例通过，`LogsModal.vue` 由导出按钮发起请求。 |
| 34 | G-CAND-39。`34-no-audio-prompt.test.js` 通过，源树未见新增声音入口。新增通知路由未发布弹窗，下载执行／重试模块字节与 B07 相同。|
| 39 | G-CAND-44。`39-no-decision-list-export.test.js` 两例通过，既有 `/api/review/records/export` 仍是唯一命中的审核记录导出，新增路由只返回通知和待归档清单，并独立保留手动技术诊断包。|
| 1047 | G22。真实 `restore_pending` 提供方经 `wiring/notification-domain.js:21` 到 `notifications/cards.js:52–55`，普通区 A06 单卡按行计数。重连同库后仍有卡，GET 只投影。前端集中审核跳转登记 M2。 |
| 1048 | G24。`zone-registry.js:9` 明定 B01/B02/B03/B05/B06 不入栏及 B04 普通区。真实抓取仓储测试确认 B04 取实际次数和失败时间，源测试覆盖不入栏码。B04 对不同错误类型的合并见 §6。 |
| 1049 | G25。`zone-registry.js:10` 将 B07 设为 `none`，B08—B12 设为 `normal`。`1049-b07-b12-partition` 通过。候选对比中 `src/web` 无差异，未增加 B07 专用本地缺失界面。 |
| 1050 | G26。`zone-registry.js:9–12`、`cards.js:42–67` 与 `1050-no-extra-sidebar-entries` 佐证 12 个不入栏码零产出。S10-2 的人工待办另有 `S_CURRENT.json` 的 S10-2 原件及 `1103-review-open-provider` 证据，与 34 码登记分别核对。 |
| 1051 | G27。C01–03、D01–03 不入栏，C04 登记普通区，真实下载面板接入，等待任务恢复为在传后卡片消失。C04 将非网络失败也投影为网络等待，见 §6。侧栏渲染留 M2。 |
| 1052 | G28。回读 `zone-registry.js:5–13` 与精确码表用例，34 码不重不漏。重要 A01/A02/A09/A15。普通 A03–A08、A10–A14、B04、B08–B12、C04。不入 B01/B02/B03/B05/B06/B07、C01–C03、D01–D03。 |
| 1053 | G29。`zone-registry.js:16` 固定顺序正确，无事实时返回空。`1053-important-order` 以手填 A15 事实验证双分区相对顺序，实际出卡能力与生产不可达条件见 §6。 |
| 1054 | G30。实际仓储重连同库后可重建 A03、B04、S10-2，待办与业务行未删改。A03 跨账号统一单卡。不同错误类型合并失真，P/D 失效无法重建，见 §6。N02/N03 会话标记按 M2 归属核对。 |

原件定位为 `G_CURRENT_EFFECTIVE_CLEAN.json:231/249/279` 与 `GENERAL_LOCKED.json:75/79/83/87/91/95/99/103`，按 seq 顺序逐字与义务摘录及对照表核对。三账 `id/loc/plan/ev/status` 一致，四条待依赖的 `depends` 在 JSON 与 CSV 一致。实测 `FIELD_DIFF=0 NUMERIC_LOC_MISSING=0`。逐一打印锚点源码并核验所列证据文件存在。34/39 的路由工厂锚点较宽，负向完整证据取全树扫描用例。1053/1054 的依赖文字只声明 M2 前端段，服务端当前事实缺段见 §6，按现有账不能视为已交付。

## 2 候选差异、归属快照与门禁

独立遍历 `src`、`tests`，按规范化路径排序，重新计算文件 SHA-256 与指纹清单。结果 `FILE=1096 BYTES=77523 SHA=6ef8fce5a95e19a02dcc0a3ed95481cb113a3077026b9fe7e8cc4d8218c5aa64`，与施工申报一致。路径统一为 `/` 后另纳入 `artifacts/B08/fill.json` 对 B07 基线比较，得到基线 1069、当前 1097、相同 1061、新增 28、修改 8、删除 0。修改为 `fill.json`、`artist-panel/stream.js`、`backup/format.js`、`http/routes.js`、`identity/routes.js`、`logs/diagnostics.js`、`main.js`、`tests/integration/logs/logs-domain.test.js`。新增为服务端 8 件与测试树 20 件（19 件用例及 1 件夹具）。基线差异文件在审核期间更新，首次读取计数为新增 1096、修改 1、删除 1068。对后续版本独立逐文件复验，`DELTA_ENTRY_HASH_DIFF=0`。

- `Get-ChildItem src,tests -Recurse -File` 按钩子后缀过滤，`CODE_COUNT=0`，`MAIN_BYTES=19140`。
- `node tools/export-contract.mjs --seqs '31,34,39,1047-1054' --out D:/tmp/b08-m1/review-contract-snapshot.json` 得到 `SNAPSHOT modules=401 seq=180/11 missing=0 state=15`。与候选文件 SHA-256 完全相同 `74ae4440a4390932dd06a1818a1c49f4a2971e3998ae66a1690823320741cd11`。
- 四条校验器独立退出 0，末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1686`。B08 状态统计为 7 已实现、4 待依赖、13 待填。零读者工具输出与本轮逐导出人工核验分开记录。

## 3 跨层消费端联动复核

- 指定回归 `node --test --test-concurrency=1 tests/integration/logs/logs-domain.test.js 'tests/unit/backup/*.test.js' tests/integration/backup/762-manual-export-excludes.test.js tests/integration/backup/767-exclude-temp-tasks.test.js`，`tests 18 / pass 17 / fail 1`。失败为 `29-no-backup-password-encryption.test.js:28`，输出 `true !== false`。B07 文件逐 SHA 对照，既有 `library/repository.js:29` 和 32 件迁移字节一致。基线真实 v32 库实测 `packageRoot:true`，故记基线 WARNING。其余日志、手动导出与排除临时任务用例通过。新增受管表的两条实证回归另见 §6。
- 额外定向复跑 `746-visible-priority-and-pool-tier`、`756-recovery-filter`、`526-create-routes-wiring`、`identity/routes.test.js`、`774-pre-migration-snapshot`、`779-r1-roundtrip`，共 `22 pass / 0 fail`。覆盖既有 `createRoutes` 消费者、身份写入参数、标准迁移安全快照、既有表导入。标准迁移用例未覆盖待恢复请求与 033 同时发生的启动路径。
- `main.js:293–295,349–378` 将日志装配三个既有对象接回 HTTP，`http/routes.js:124` 仍进同一日志路由。实际 `log-domain.js:27` 调 `taskView.listTasks()`，30 天同窗、审计与手动入口复跑通过。
- `identity/routes.js:21–27,34–47,61–76` 成功写入后发布。`http/routes.js:116` 通过既有流发布 `IDENTITY_CHANGED`，`wiring/notification-domain.js:32` 发布 `NOTIFICATIONS_CHANGED`，`artist-panel/stream.js:32–51` 沿原 SSE 订阅器。前端订阅归 M2。实跑验证 A03 清单随正式归档递减，失败决定不发布。
- `033_source_reminder_snooze.sql:3–9` 使用画师外键及画师 × 来源唯一键。`1-snooze-endpoint` 实跑覆盖非法输入、跨重开、暂缓期内幂等、到期下一档、备份包含及画师删除级联。对照 `GET /api/notifications` 与 POST 当前载荷，重启后对接提醒渲染的读面仍待 M2。补回提供方使用 `restore/pending.js:162–165` 的公开 `list`，保留批次未结束时隐藏的既有门控。

## 4 模块化与规则权威

已回读各改动模块的导出、调用及事实读取路径。`notifications/*` 的静态依赖限本域模块与公共 `errors.js`，无其他业务域内部 import。组合根经公开函数取身份账号、审核视图、抓取任务/事件、下载面板及补回列表。`download.restore.pending.list` 是两层 wiring 明示返回的公开读面（`download-domain.js:52–59`、`restore-domain.js:44`）。抓取适配目前透传仓储行，由聚合器直接读 `artist_id`、`fail_count`，且遗漏同一事件的 `detail.type`，结构与功能联动见 §6。

| 模块 | 移走的职责与随之失效的输出及实际调用方 |
|---|---|
| `notifications/zone-registry.js` | 移走通知码元数据，分区查询、标签查询和重要区排序数据一起失效。`cards.js` 读取 `zoneOf`、`labelOf`、`IMPORTANT_ORDER`、`REVIEW_CODE`。`ZONE_OF` 跨文件读者仅测试，另见 §5。 |
| `notifications/cards.js` | 移走活体通知投影，卡的归并、计数、目标及顺序一起消失。生产调用方仅 `wiring/notification-domain.js:18`，无通知历史表或第二个聚合器。当前聚合未正确实现按错误类型分键。 |
| `notifications/repository.js`、`snooze.js` | 仓储模块仅提供 `get/upsert` 暂缓持久化，去掉即同时失去该表的业务读写。日历模块只提供期限及期限判定，无 I/O。`routes.js:6,22–27` 与组合根各从公开函数接线。 |
| `notifications/routes.js`、`wiring/notification-domain.js` | 前者提供通知 HTTP 读取及人工暂缓命令的端点集，后者将这些端点装配给 `http/routes.js:194`。序列算法在 `snooze.js`，持久写在仓储。独立移除补源暂缓后，通知 GET 仍可工作，故未把端点共用的路径前缀作为业务合并依据。现有业务规则未发现第二写者。 |
| `logs/diagnostics.js`、`wiring/log-domain.js` | 前者仅产生脱敏诊断包并记录导出审计，两者随导出动作一起取消。后者为 `main.js` 装配日志的 journal、query、diagnostics，仍复用抓取任务默认视图和 journal 脱敏。日志规则未双写。 |
| `artist-panel/stream.js`、`identity/routes.js` | 分别负责单条 SSE 流和身份命令路由。前者类型常量由 `main.js`、HTTP 和各装配方发布，移除 SSE 流即无这些发布和订阅。后者新发布点随既有身份写命令一起失效。 |
| `backup/format.js`、`http/routes.js`、`main.js` | 分别负责备份格式契约、应用 HTTP 路由聚合、进程组合根。`format.js` 导出由备份 create/check/daily/restore、导入 plan/wiring 和启动等生产入口使用。受管表新增跨层影响见 §6。 |

新增或修改差异无 `extends`。`main.js:62` 既有组合根状态登记未变，新日志装配返回的 `const` 三对象由服务接线消费。SSE 客户集合在 `createEventStream` 实例闭包内，由 `subscribe` 与关闭回调增删，由 `publish` 遍历。聚合卡 Map 为每次请求本地对象。候选新增固定枚举、正则和期限数组未出现应用层写入，全局或模块级业务可变状态无新增，快照登记与本轮调用路径相符。体积见 §2。

## 5 公开面、校验与修改空间

逐一核查新增及改动模块的导出。各新增工厂、`buildCards`、`nextSnooze`、`isSnoozed`、`zoneOf`、`labelOf`、`REVIEW_CODE` 和 `IMPORTANT_ORDER` 有源代码引用。新增 SSE 两常量有生产发布器，浏览器订阅为 M2。既有 `createIdentityRoutes`、`createRoutes`、`createEventStream`、`createDiagnostics` 和所有 `backup/format.js` 导出仍有生产调用，`main.js` 无新增公开 API。`ZONE_OF` 的跨文件导出及聚合输入 A04/A15 只被测试使用，见 §6。`verify-readers` 的 PASS 不能证明这些 ESM 公开面被运行期消费。

HTTP 暂缓校验由真实请求体边界承担，非法画师、非法来源和不存在画师均可达并有 400/404 证据。期内重复分支可达，试验确认保持同一到期时刻。绑定候选 `confirm/deny` 的异常路径在写入前终止，发布成功路径已有实际消费者。`createIdentityRoutes` 默认空发布器由多处既有定向夹具使用，应用接线显式注入发布器。

现有分区标签与通知聚合集中存放。重要区成员既在 `ZONE_OF` 标记又在 `IMPORTANT_ORDER` 列举，`rankOf` 同时依赖二者。新增重要码需要同步改两处，此处登记 WARNING，当前 4 个码的两个集合实测一致。暂缓读面目前仅作用于 POST 命令，M2 渲染衔接仍待其里程碑取证。

## 6 根因归并与结论

### F01　C04 把本地写盘失败当成网络等待（seq 1051，需求失真）

- `src/server/download/runner.js:94–116` 记录写盘或传输失败，`src/server/download/panel.js:6–15` 同时输出状态与实际错误。`src/server/wiring/notification-domain.js:23` 传入面板行，`src/server/notifications/cards.js:7,60–62` 仅按 `waiting/failed` 出 C04。G27 原件 `GENERAL_LOCKED.json:91–92` 将 C04 限于无网络时正式下载等待恢复。
- 在仓库根运行 `Get-Content -Raw D:/tmp/b08-m1/repro-card.mjs | node --input-type=module`。真实运行器的传输阶段成功，本地写入返回 `ENOSPC`。输出 `C04_DISK_ERROR {"panel":[["failed","ENOSPC"]],"cards":[["C04","failed"]]}`。卡片错误发生在 M1 的投影面，原下载重试仍按既有路径走。

### F02　N01 合并键丢失真实错误类型（seq 1048/1054，需求失真及跨层字段）

- `src/server/crawl/scheduler.js:111–125` 将真实错误类型写进 `failure.detail.type`。`src/server/wiring/notification-domain.js:11–15` 只取最近事件的 `ts`，其余透传仓储行。`src/server/notifications/cards.js:15–24,57–58` 以 `B04:artist_id` 作为唯一键，使用任务累计 `fail_count`。该投影无法核对 G30 `GENERAL_LOCKED.json:103–104` 要求的同对象且同类型合并。
- 同一 `repro-card.mjs` 经真实调度器和仓储写入同一任务的两次失败，分别为抓取 `fetch`、写盘 `save`。输出 `N01_DISTINCT_TYPES {"eventTypes":["fetch","save"],"cards":[["B04:1",2,"failed_retryable"]]}`。两个类型均被计入同一计数。既有测试只用同类失败验证次数相加。

### F03　重要卡的服务端事实断链，P/D 登录失效重启无法重建（seq 1053/1054，需求义务缺段）

- `src/server/main.js:130–135,319–323` 将现有 P/D 失效事实写入日志，`src/server/platform/accounts/login.js:250–252,269–271,304–306` 有真实失效发布点，`src/server/platform/fact-journal.js:1–7` 记录了 B08 消费归属。`src/server/http/routes.js:194` 装配时未交入这个读面，`src/server/wiring/notification-domain.js:17–24` 无登录或 DPY 事实。`src/server/notifications/cards.js:42–67` 无 A02，唯一重要区分支 A15 无生产输入。`tests/unit/notifications/1053-important-order.test.js:13–18` 由手填 DPY 数据进入该分支，`tests/integration/notifications/1054-rebuild-after-restart.test.js:10–22` 未引入登录失效事实。
- 在仓库根运行 `Get-Content -Raw D:/tmp/b08-m1/repro-login.mjs | node --input-type=module`。本地夹具先激活 P/D 会话，经生产失效入口清除会话并写事实日志，再重开同库并重装通知路由，输出 `N04_LOGIN_RESTART {"events":[["login_invalidated","P"],["login_invalidated","D"]],"important":[]}`。G30 明列 P/D 登录状态。G29 的常量排序正确，实际重要卡没有调用链。`fill.json` 的 1053/1054 依赖仅写重要区渲染和 N02/N03 会话标记，未登记未交付的服务端事实。A01 的独立业务段沿 M3 归属，A02 上游仍按 G16/seq 1044 归 B02 定位。本阻断针对本轮申报的 N04 与现有可读事实之间的断链。

### F04　暂缓受管表未贯通既有恢复和导入（本批迁移引发的 B07 契约回归）

- `src/server/backup/format.js:52,120–121` 将新表加入固定读取清单。`src/server/db-bootstrap.js:53–56,84–91` 先处理待恢复，再迁移当前数据库。`src/server/backup/restore.js:70–79,124–156` 在替换前用当前生成器读取健康的 v32 主库，`src/server/backup/create.js:91–95` 遂查询不存在的表。探针使用逐 SHA 验过的 B07 v32 真实库和 B07 生成的可用备份，提交恢复后读到 `B07_TO_B08_RESTORE {"oldBackupOk":true,"code":"restore_copy_failed","cause":"backup_write_failed","detail":"no such table: source_reminder_snooze","marker":null,"liveVersion":32,"liveArtists":2}`。恢复目标本应只有 1 个画师。请求被消费，主库未被替换。
- 正常 v33 手动备份的暂缓行进入 `src/server/import/plan.js:10–19,63–66` 的源数据，但 `src/server/import/merge.js:31–39` 只遍历 `src/server/import/tables.js:20` 的归并清单，清单没有新表。输出 `B08_BACKUP_IMPORT {"check":true,"backedUp":1,"sourceRows":1,"preview":{"artist":{"added":1,"merged":0}},"skipped":{"library_config":0},"imported":{"artist":{"added":1,"merged":0}},"destRows":0}`。用户导入成功后目标库丢失暂缓状态，预览也未声明跳过。
- 两个用例均见 `Get-Content -Raw D:/tmp/b08-m1/repro-backup.mjs | node --input-type=module`。共同根因是新受管表仅接到了备份写出侧，既有消费端没有覆盖该表的源版本与合并语义。

### F05　测试专用公开面和无提供方出卡分支（最高要求 4，死公开面）

- `src/server/notifications/zone-registry.js:5,33–35` 的对象通过 `zoneOf` 在模块内部读取。`rg -n '\bZONE_OF\b' src tests` 的跨文件命中只有 `tests/unit/notifications/1052-zone-partition.test.js:4,12`。生产聚合只经 `zoneOf`，原始登记表的 ESM 导出仅服务测试。
- `src/server/notifications/cards.js:34,39,46–48,64–66` 的 A04/A15 两个分支只能由测试传参到达。`rg -n 'buildCards\(|bindingCandidates|dpyFailures' src/server/notifications src/server/wiring/notification-domain.js tests/unit/notifications` 可见唯一生产调用方 `notification-domain.js:18–24` 从未传入二者，调用端还明确声明没有接线。分区保留原件码有实际义务，预设的出卡分支由当前测试替身独占。

本轮共有 5 个阻断根因。末行 PASS 计完整通过的验收项（M1-2），FAIL 计阻断根因。M1-1、M1-3、M1-4、M1-5 见上述阻断，M1-6 为本节归并。独立复跑限定向用例和四条校验器，未启动构建、全量产品测试、E2E 或 Playwright。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B08_M1_BUILD_REVIEW_SECOND_R1: PASS 1 / FAIL 5
