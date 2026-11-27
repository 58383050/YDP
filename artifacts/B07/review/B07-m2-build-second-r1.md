SECOND_REVIEW_FULL: FAIL/9

# B07 M2 施工全量审核 r1

## 0 派单越界检查与判据

派单越界检查：无

逐查四项。派单要求核原文、回读账目、限定测试与复算候选，未指定施工步骤，亦未预下合规结论。施工报告和快照作为比较证据，规则取自现行原件和用户裁定。范围块为 B07 的 24 条，795 和 820 按联动消费端核验，报告写入面以 §0 唯一文件为准。独跑 `node tools/check-dispatch.mjs --strict D:/tmp/b07-m2/dispatch-codex-r1.md`，五项原文、范围、措辞均 PASS。按 REVIEW.md §1—§3 的证据规则归并根因。

## 1 功能完整与逐行验收

GM_F11.json、GM_F12.json、DOMAIN_LOCKED.json 与义务摘录逐字比对，24 条及 795 共 25 条正文无差异。三个账件的 id、loc、plan、ev、status 对齐，依赖按 fill/CSV 核对，24/24 字段相符，所有 loc 在实存行内，证据路径全部存在。账面 23 已实现、1 不涉及。B07 M1 收口第 6 行的 766/771 已按计划清空依赖，766 的行为缺口仍见 R4。

独立实跑 `node --test --test-reporter=spec "tests/unit/import/*.test.js" "tests/integration/import/*.test.js" "tests/unit/backup/*.test.js" "tests/integration/backup/*.test.js"` → **72 pass、0 fail、0 skip**（Node v24.21.0）。独立业务反证走真实备份生成、导入装配和迁移后 SQLite，见 §6。

| seq | 义务与源码、实跑核验 |
|---:|---|
| 763 | `763-conservative-identity.test.js` 守住同账号旧名、旧状态与旧 DPY。distinct UID 同名错误并入已确认画师，见 R1。 |
| 764 | `764-safety-snapshot.test.js` 读回导入前快照，`wiring/import-domain.js:21–27` 先生成与检查快照再写入。 |
| 765 | `765-transaction.test.js` 在先写画师后制造无效名称，全部回滚。`merge.js:73–75` 只开一笔业务事务。 |
| 766 | `766-retention.test.js` 及 `766-import-snapshot-retention.test.js` 成功导入保五份且与 daily 分组。失败批次快速累积可恢复快照，见 R4。 |
| 770 | `770-confirm-view.test.js` 与 `ImportPanel.vue:33–37,94–103` 验证一次确认。确认直接排队，写失败整体回滚见 765/792。 |
| 771 | `771-daily-failure-silent-log.test.js` 日备失败只记日志，`771-write-protection.test.js` 真文件系统失败阻止写入，`771-snapshot-failure.test.js` 查失败投影。 |
| 775 | `775-write-retry.test.js` 验证 SQLite BUSY 有限退避、不可重试 I/O 停止，`queue.js:45–58` 真实投影未完成及失败。 |
| 776 | `776-real-restart-state.test.js` 写失败可见，进程不重放导入。合法持久任务恢复另见 §3。 |
| 777 | `777-no-unsaved-coordination.test.js` 与 `queue.js:11–28` 核单请求，地面运行路径无待保存编辑同步。 |
| 778 | `778-cross-machine.test.js` 目标路径保留。源 `library_config` 只入跳过计数，`tables.js:18–88` 无该写入。 |
| 779 | `779-reference-remap.test.js` 实测基础作品、元数据、审核、相似对和文件映射，`781-daily-manual-same-coverage.test.js` 验证生成面同覆盖。版本和相似轮反例见 R2/R3。 |
| 783 | `783-background-drain.test.js` 等四源归零，`783-cover-drain.test.js` 旧封面完成、新封面等待。生产登记见 §3。 |
| 784 | `784-pending-admission.test.js` 核确认后门控、crawl/rescan 认领前让位、相似进页补驱动。生产门控见 §3。 |
| 785 | `785-download-retry-yield.test.js` 到期重试仍保留失败态、恢复后接续，封面、相似走各域 resume。 |
| 786 | `786-cancel.test.js` 排队撤销无写且恢复后台，running 拒撤销。 |
| 787 | `787-stop-before-start.test.js` prepared 退出撤销，`queue.js:70–75` 同样处理 queued。 |
| 788 | GM-258 原文不下达独立施工义务，账面不涉及成立。`788-no-extra-restart-behavior.test.js` 保留负证据。 |
| 789 | `789-readonly-prepare.test.js` 当前库无写、原备份字节不变、旧版升级在副本。界面切换输入后仍可确认旧文件，见 R7。 |
| 790 | `790-replace-preview.test.js` 成功替换旧请求，失败保留；界面无法识别保留请求属于哪份文件，见 R7。 |
| 791 | `791-stale-preview.test.js` 确认前变更 409、旧请求随后 404。确认排队后的在途写绕过校验，见 R5。 |
| 792 | `792-bad-record.test.js` 悬挂引用全回滚并给表名/键；合法备份被误判坏记录见 R3。 |
| 793 | `793-exit.test.js` queued 退出撤销、重启 idle。既有合法恢复链见 §3。 |
| 794 | `794-reselect-after-restart.test.js` 旧请求不可确认，新请求重选并预览。 |
| 1071 | `1071-running-exit.test.js` 等已开始的写入完成，未开始请求沿 787/793 同一队列撤销。 |
| B06 795 | `795-presence-refresh.test.js` 真实存在性复核保留 owned 并改 present=0，`795-missing-list.test.js` 保留编号/链接。全量恢复仍受 R2/R3 阻断。B06 fill 第 396–404 行保留原跨批归属。 |

## 2 基线差异、候选指纹与门禁

独立逐路径 SHA-256 散列对账，基线 980 项，候选 1026 项。960 同字节、46 新增、20 变更、0 删除；与 `baseline-delta.json` 的路径和各文件哈希一致。计入基线指定的 B06/B07 fill 路径，B06 fill 当前匹配基线，B07 fill 属变更。新增为导入领域/装配、设置组件、封面供方和导入用例。变更为 B07 fill、backup 2、cover 1、crawl 2、download 4、HTTP/生命周期/main 3、similarity 2、wiring 4、DataManagementPage 1。

- `node D:/tmp/b05-fp.cjs` → `FILE=1024 BYTES=72024 SHA=d5b17eb38aabf05340994f24dc0974ecb98965eac47256fadd4ac05b9693bbb3`。BYTES 为清单文本长度。
- 按钩子代码后缀复算 `CODE_COUNT=0 MAIN=19460`，满足所派 19500 B 线；裸计数的两件超限是既有 JSON 数据。
- `node tools/export-contract.mjs --seqs 763,764,765,766,770,771,775,776,777,778,779,783,784,785,786,787,788,789,790,791,792,793,794,1071 --out D:/tmp/b07-m2/audit-contract-r1.json` → `modules=375 seq=158/24 missing=0 state=12`，两份 SHA-256 均为 `6332d43bebf6a1c4a11ccc3115621aac4b3c2c316b3475d7d474a409a0d140d2`。
- 独立运行 `verify-batch-plan`、`verify-schedule`、`verify-batch-table B07`、`verify-readers`，各自 exit=0，末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1614`。
- 施工 `full-gate-final.log` 为 1890 pass／6 fail／1 skip。本席按派单独立跑定向用例和限定探针，结果见 §1、§3、§6。

## 3 跨层消费端联动

定向串跑 `node --test --test-reporter=spec --test-concurrency=1`，下列 15 文件 **56 pass、0 fail**。短名均接 `.test.js`。
- 生命周期 `tests/integration/server/lifecycle.test.js`（3 项），补回 `tests/integration/restore/795-missing-list.test.js`（2 项）。
- `tests/integration/crawl/` 的 `rescan-queue`、`task-routes`、`gates-flow`、`page-facts-recovery`。
- `tests/unit/download/` 的 `715-restart-resume`、`714-continuous-retry`，以及 `tests/integration/download/` 的 `719-crawl-abort-inflight`、`1066-alternate-full-chain`。
- `tests/integration/cover/` 的 `746-visible-priority-and-pool-tier`、`750-reopen-artist-recovery`，以及 `tests/integration/similarity/` 的 `683-entry-drive`、`689-stale-round-snapshot`、`round`。

生产接线回读。抓取由 `main.js:201–204,330–341` 读取 `crawl/repository.js:66–68` 的活动状态并调用原 drain/pump；`crawl/engine.js:201–225` 在常规/重扫认领及重试前让路。正式下载 `download/runner.js:126` 交出活动 getter，`download/domain.js:96–120` 汇总在途与 deferred；`runner.js:26–38,105–122` 和 `deferred-request.js:15–35` 暂停认领与重试，恢复原 wake 和持久 deferred。封面由 `http/routes.js:90–106` 登记，`cover/generator.js:163–194,256` 统计在途、延迟新处理并保留 pump。相似由 `wiring/similarity.js:55–73` 登记活动计数，`similarity/runner.js:107–114,155–174` 及 `drive.js:8–31` 让开新进页、恢复持久轮。`lifecycle/routes.js:50` 经 `http/routes.js:155–160` 等导入 shutdown，队列的 pending、取消、完成与退出均由 `queue.js:27,31–38,58–76` 管理。启动链 `main.js:387–411` 保留存在性、下载、抓取、相似恢复；封面既有重开视图恢复用例通过。

管理页 `DataManagementPage.vue:10–13,57–65` 提供清单与完成刷新，`ImportPanel.vue:33–42,49–57,78–103` 四个 action 与 `import/routes.js:4–22`、`queue.js:78–81` 字段对齐。加载读取状态，确认和撤销由点击发起。seq 820 工程白名单缺 `/api/import/`，独跑 1 fail（R6）。用户所见备份与实际请求分离（R7）。

WARNING。上述 15 文件与 m7-negatives 初次并行合跑实际 62 pass / 2 fail。除 820 外，`1066-alternate-full-chain.test.js:120–132` 显示 `task did not settle`，同文件复跑 3/3、串跑 56/56 通过。`scope-gate.test.mjs:12–15,89–92` 两条红可复现，剔除 M2 seq 后已有 B05/B06 跨批，见 `audit-contract-and-ui-r1.mjs` 的 `SCOPE_WITHOUT_M2_SEQ`。720 两文件串跑 1 pass / 3 fail，超短等待结束仍为 running；施工附 `download-baseline-gate.log:1–22` 显示三处匹配基线模块也有相同失败。本席未重建基线生产树，当前证据不足以计为 M2 新产品根因。

## 4 模块化与单一权威

导入领域用例可脱离 UI。按导出面和调用方核共灭：
- `import/queue.js` 七项操作同属内存请求生命周期，调用方为 routes/wiring；移走该生命周期则七项同失效。routes 负责该领域 HTTP 翻译，wiring 负责活动登记、快照/合并/完成接线及唤醒，消费方为 main 和 HTTP 装配。
- `plan.js` 的只读计划由 wiring 消费，`merge.js` 的事务合并入口由 plan/wiring 共用，插入函数由预览副本与合并内部复用。tables 为 plan/merge 提供关系定义。identities、dpy、works、files、review、crawl、similarity 分别只负责其记录的导入规则，由 tables 消费。retry 只负责暂时写锁重试，由 wiring 消费。
- 预览 `plan.js:42` 与执行 `wiring/import-domain.js:27` 调同一 `mergeImport`。备份复用 create/check/retention，两入口共用 `keepImports`。备份 HTTP 路由与跨域路径解析的输出不共灭，见 R8。
- 新封面供方的 connect、两种事实投影同属相似度封面接口，消费方为 main、HTTP、similarity wiring。cover generator 的获取/排程/清理/忙/恢复同属封面生成。crawl engine 和 repository 分守调度与仓储，download runner/worker/deferred/domain 分守执行循环、作业装配、暂不可达请求、领域装配，similarity runner/drive 分守轮次执行与驱动。相应 wiring、main、HTTP、lifecycle 的消费点见 §3。
- ImportPanel 的表单、预览、确认、状态与动作同属设置页导入，父页只供清单及消费 updated。import-model 两导出投影页面状态，生产调用者为 ImportPanel。DataManagementPage 导出的管理入口经原父组件载入。
- backup 无逆向 import，import 无 migration/web 反向引用。未见跨域访问私有字段，唯一结构阻断见 R8。候选改动无新增 `extends`。核对快照及读写者，queue :4–8 的 request/running/closing 由队列内部控制，wiring :12–15 的 timer 和 workers 由 wake/shutdown、注册/门控/恢复访问，cover provider :1–10 的 generator 由 connect 设置、provider 读取，similarity drive :5–15 的 entryPending 由 onEntry 写、resume 读。下载活动、封面、重试与 Vue 刷新均在实例或组件内，未发现新增未登记模块级可变变量。

## 5 公开面与不可达校验

已核新增模块导出及受改公开接口。 `mapCrawlBatch`、`findArtist/preserveCurrentName`、`findWork/preventHistoricalVersionPromotion`、`mergeLocalFile/normalizeImportedPath`、`remapReviewJson`、`normalizeImportedPair`、`advanceImportedBoundary` 由 `import/tables.js:1–88` 登记并被合并消费。 `insertImportRow` 有预览副本生产调用。计划、队列、路由、合并、重试、装配、封面供方、前端模型的生产调用见 §3–§4。hasRunningWork、busyCount、resume、registerWorker、shutdown、resolveBackupTarget、pruneImportSnapshots 也有生产调用，未发现仅测试读取的新增函数/常量。

不可达分支见 R9。`plan.js:64–67` 只遍历固定受管集合的行，源文件表名不会改变它。独立输出显示受管表 36，已映射 35，唯一余项 library_config 已被条件排除。

## 6 根因归并

共 9 个独立阻断根因。R1–R5 用 `node D:/tmp/b07-m2/audit-domain-r1.mjs`，R7/R9 用 `node D:/tmp/b07-m2/audit-contract-and-ui-r1.mjs`。探针写临时目录里的本地备份，使用内存目标库和生产模块。

| 根因 | REVIEW.md 红线 / 义务 | 定位与反证 |
|---|---|---|
| **R1 同名当成已证实身份** | §1.1、§1.5，763/779 | `src/server/import/identities.js:3–21` 账号键无交集便按 current 名称找唯一画师，`src/server/import/merge.js:44–49` 复用该画师 ID，`src/server/import/tables.js:19–22` 把源绑定写入此 ID。名称唯一约束仅在画师内（`src/server/db/migrations/001_identity.sql:8–19`）。两个正常备份中的已确认画师同名、P 账号分别为 101 和 202。输出 `DISTINCT_ACCOUNTS_SAME_NAME` 为 `backupOk:true, added:0, merged:1, state:done`，目标两条账号的 artist_id 都为 1。已确认身份的所属被改变。 |
| **R2 有效版本的历史身份被合并** | §1.1、§1.5，779/B06 795 | `src/server/platform/works/admission.js:93–103,146–158` 缺内容键与分辨率时不能证明同一版，真实准入会追加。导入 `src/server/import/tables.js:34–37` 的键在两字段同为 NULL 时把两版视为相同，`src/server/import/merge.js:43–50` 又把两个源版本 ID 映射到同一行。两次生产准入取得 created_at 10、20 两版。输出 `VERSION_ROUNDTRIP` 为有效备份、预览 1 新增 1 合并，导入 done 后只剩 created_at 10，两个下载文件记录均指向 version_id 1。新版与旧版归属被改写。 |
| **R3 合法备份缺少导入必需的抓取轮引用** | §1.1、§1.2，779/792/B06 795 | `src/server/backup/format.js:35,54–55,89–92,111–112` 无条件选相似轮，只选有入流作品的 closed 抓取轮。即使常规抓取没有新增作品，`src/server/crawl/rounds.js:42–53` 也允许关轮，`src/server/similarity/runner.js:155–166` 仍用 `src/server/crawl/round-read-repository.js:13–18` 的最新任务轮为关联。`src/server/import/tables.js:56` 将其当作必须存在的映射，`src/server/import/merge.js:17–20,39–40` 抛出异常。探针以生产仓储建无新作品的已结轮、生产相似仓储按此开轮，再正常生成备份。输出 `NO_NEW_WORKS_ROUND` 为 `backupOk:true`、`Missing crawl_round reference 1`、`state:failed,error:import_bad_record,badRecord:{table:similarity_round,key:1}`，目的库 0 画师。没有坏记录的合法备份整体无法恢复。 |
| **R4 安全快照保留取决于合并成功** | §1.1，766 | `src/server/import/queue.js:41–56` 在合并前已发布安全快照，但合并拒绝会跳过 complete。`src/server/wiring/import-domain.js:21–31` 只在 complete 清理，`src/server/backup/retention.js:21–30` 的五份上限从失败路径不可达。七次确认真实冲突，输出 `FAILED_IMPORT_RETENTION` 为七次 failed、`verifiedSnapshots:7`，未到日备间隔就可超限。 |
| **R5 确认后排队窗口穿过预览有效性检查** | §1.1、§1.5，791 与 783 联动 | `src/server/import/queue.js:19–28` 只在确认时校验 hash。`src/server/import/queue.js:63–66,43–48` 等在途任务结束直接开始快照和合并。探针预览作品新增 1、确认 queued，利用真实作品准入在归零前写入同一个编号，再放行。输出 `STALE_AFTER_QUEUE` 为 `previewWorks:{added:1,merged:0}, confirmed:queued, execution:done`。旧影响已失效时直接合并，用户未看到最新影响，也未能重确认。 |
| **R6 820 请求出口登记回归** | §1.2，M2-3 工程门禁 | `src/web/settings/ImportPanel.vue:49–57` 新前端出口使用 `/api/import/`，`tests/unit/platform/m7-negatives.test.js:105–163` 的请求白名单无该前缀。`node --test --test-reporter=spec --test-name-pattern "820" tests/unit/platform/m7-negatives.test.js` → 0 pass / 1 fail，`AssertionError: 未登记的前端请求出口：/api/import/`。GM-192 原件约束为 F5 不触发抓取，源码表明导入状态读取与点击写分开，这里实锤为请求出口门禁回归。 |
| **R7 用户看到的选择与被确认的备份脱节** | §1.2、§1.5，789/790 | `src/web/settings/ImportPanel.vue:5–12,15–35` 输入可在 prepared 时从 A 改成 B，预览不显示关联备份，控件仅按状态在 `src/web/settings/import-model.js:1–6` 保留确认。确认发送旧 requestId，`src/server/import/queue.js:11–28` 保存旧源且响应不含源文件标识。用真实组件脚本和两份真实本地备份复现：预览 A、切输入为 B、点击确认，`PANEL_EDIT_THEN_CONFIRM` 输出 `editedTo:…002-manual.sqlite,canConfirm:true,previewNamesFile:false,state:done,imported:Backup A artist`。 |
| **R8 跨域文件解析依附备份 HTTP 模块** | §1.3，最高要求 2 | `src/server/backup/routes.js:12–25,27–97` 同时导出备份 HTTP 路由和消费方独立使用的文件定位。`src/server/wiring/import-domain.js:5,18` 的 prepare 通过后者，随后才走导入自有 HTTP 路由 `src/server/import/routes.js:1–7`。若撤去备份 HTTP 端点，备份路由注册输出消失，导入的文件解析仍是生产输入。实际消费路径不共灭。 |
| **R9 对固定表域的不可达兜底** | §1.4，最高要求 4/5 | `src/server/import/plan.js:10–19,63–67` 的 rows 从固定 `src/server/backup/format.js:15–52` 生成，查固定 `src/server/import/tables.js:18–88`。输出 `STATIC_MANAGED_REGISTRY {"sourceTables":36,"mapped":35,"onlySkipped":["library_config"]}`，代码已经排除唯一余项。输入备份无法借增加表名进入此分支，唯一效果是为未来的未登记类型保留当前不可达错误。 |

M2-2 候选和结构门禁通过，M2-1、M2-3、M2-4、M2-5 均有上述阻断，M2-6 已完成根因归并。保留 §3 WARNING 原始实跑口径。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M2_BUILD_REVIEW_SECOND_R1: PASS 1 / FAIL 9
