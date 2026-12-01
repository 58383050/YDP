M2_R12_SECOND: FAIL

## 四条判定表

| seq | 原件 | 判定 | 独立证据 |
|---:|---|---|---|
| 832 | PF-004 | 未闭合 | ① 目标占用时设置、标准名、登记路径、图库及包根最终状态保持原样。② 缺源时整批回滚。③ 使用生产默认定时器，回滚后补回缺失目录并等待 120 ms，磁盘无再次改名。④ 图库原登记路径及字节复原。⑤ .mpkg/.bin 按原文件名逐字节复原。⑥ 自建平层空包目录被清理，⑦ 预存空目录保留，⑧ 空包根时 cwd 哨兵与目录均保留，⑨ 空图库目录和空子目录复原。①—⑨ 本轮重跑仓内用例及上一轮独立探针，日志 focused.tap、832-prior-independent-green.tap。⑩⑪ 自建探针 2/2 绿，单点回退分别变红。⑫ 完成清单跳过同本地名的 renamed:false，也记录目录改名成功但移动文件数为零的项，见 renamer.js:69,134–143,203–215。批回滚还有已不可达的兜底，见 F-01。 |
| 884 | PF-056 | 已闭合 | 884-corrupt-cover-rebuilds.test.mjs:121 造出元数据可读、像素解码失败的坏 IDAT，真实 GET 重建一次，后续继续命中。导入等待期间，884-import-hit.test.mjs 实测 importPending=true http=200 fullyDecodes=true sourceFetches=1。cover/generator.js:60–69,94,205 的两条读取路径共用完整解码判定。 |
| 907 | PF-079 | 已闭合 | 真 SQLite 文件由两个 Node 进程依次打开。PID 33520 经显式人工重下收到 http=200 deferred=true，库行 force=1 active=1。PID 45256 恢复后 tasks=2 originalIntact=true completed=true，第二张原图另存为 画师甲/910 p0 画师甲-1.jpg。v33→v34 实测既有等待行仍 active=1 force=0。rg -n -w onStop src tests exit 1，零命中。 |
| 945 | PF-117 | 未闭合 | 现行用例通过的分支有人工停用可复查、pending_archive + disabled 同时显示恢复和复查、archived + active 的永久归档对照不复查。前后端读取同一健康记录。实际先人工停用，再通过归档确认接口确认的账号被两个复查入口写回 active，来源管理也显示复查，见 F-02。复查的服务对象写入边界见 F-03。 |

以当前工作区字节创建隔离候选。HEAD 797ed3bc5ea5181bf97aa646772b1262f803bd04，Node v24.21.0，清单 6,340 项，SHA-256 e8aacd56cc75941f6ac2a84495e24ef92cb6e0191e41bea13628c643fd82b217。原件来自 02_现行规则原件_已修正/PF_CURRENT.json 四条 LOCKED 记录，seq 对照来自 ledger/BATCH_PLAN.csv:833,885,908,946。运行日志与自建探针在 D:/tmp/b12-m2-r12-second-audit/。本轮结论独立于一审。

### 阻断

**F-01 · 832 · 上层已保证的不变量仍被重复兜底（最高要求第 4 项）。** 唯一生产调用 src/server/http/routes.js:102–106 将 renameArtistFolderOnce 结果交给批次。其失败在 renamer.js:205 抛出，无实际改名在 :206 跳过。剩余成功返回只出自 :134–143，其中 allMoves、sourceDirs、targetDirs 都是数组。完成清单在 :208–215 按原值保存，回滚在 :219 仍有 prior.moves ?? [] 与 prior.moves?.length ?? 0，:26 的 targetDirs = [] 也已失去其唯一调用方 :220 的触发路径。空目录改名的真实空数组同样有 .length === 0。r10 时无搬移返回能够进入完成清单，r11 新守卫封住该入口后，上述回退便不可达。命令 rg -n 'applyNameOrderRenames|prior\.moves|removeEmptyTargets' src tests 可核对唯一调用边。

**F-02 · 945 · 已确认归档的账号仍可从两个入口写回 active（需求义务失真）。** 真 HTTP 对同一 UID 依次执行 POST /api/accounts/:id/action（disable）、PATCH /api/accounts/:id（pending_archive）、GET /api/notifications/pending-archives（实测出现在待确认列表）、PATCH /api/accounts/:id（archived + confirmArchive）。确认走 src/web/shell/notification-api.js:24–25 使用的接口，在 src/server/identity/binding.js:240–245 持久化 archived 与 archive_confirmed，健康记录仍为 disabled。随后真实面板数据经生产 SFC 渲染有 1 个复查按钮。单账号 POST /api/accounts/:id/archived-review 与批次 POST /api/account-health/archived-review 分别在独立临时库复现同一结果，HTTP 200、checked=1 restored=1、对本地平台发出一次主页探查、SQLite 身份和健康状态均写为 active。本单要求永久注销归档不被此复查写回。当前前端 SourceManagerModal.vue:138 与后端 http/routes.js:125–127,194–206 共享的 disabled 无法表达确认归档的区别，http/routes.js:139–142 将复查结果写回身份。probe-runner.js:95–98 明示由调用方把永久注销归档排除在这类复查之外。

在隔离候选目录执行以下两条命令，分别得到 exit 1、# tests 1 / # fail 1。完整 HTTP 响应、库状态及断言差异见同名 TAP。

    node --test --test-concurrency=1 --test-reporter=tap ../945-archive-confirmed.test.mjs
    node --test --test-concurrency=1 --test-reporter=tap ../945-archive-confirmed-bulk.test.mjs

用构建后的实际页面和 Chrome 再验证一次。在来源管理点「复查恢复」，HTTP 返回 200、checked=1 restored=1，身份及健康记录都变为 active，页面异常数为 0。命令如下，exit 1、# fail 1。截图在同一临时目录的 945-chrome-before.png 与 945-chrome-after.png。

    node --test --test-concurrency=1 --test-reporter=tap ../945-archive-confirmed-chrome.test.mjs

**F-03 · 945 · 路由向外来健康服务对象写入自身私有回调（最高要求第 2 项）。** src/server/main.js:83 创建健康域服务，导出对象形状见 src/server/account-health/routes.js:10–15。src/server/http/routes.js:148 直接在注入对象上挂入 health.reviewArchivedAccounts，:188 的本地 handler 是唯一调用方。rg -n -F 'reviewArchivedAccounts' src tests 只命中这两行。运行路径为组合根 → createRoutes 改写健康域对象 → POST /api/account-health/archived-review 从同一对象读回回调。该闭包有真实路由消费，跨域写入的字段没有独立消费者或工厂接口。

## 门禁表

| 命令 | 独立结果 |
|---|---|
| node --test --test-concurrency=1 --test-reporter=tap | 构建后串行全量 exit 0，2,305 项，2,304 pass / 0 fail / 1 skip，duration_ms=353110.6587，见 full-after-build.tap。首跑开始时隔离副本缺静态构建产物，888/913 浏览器用例超时，首跑 2 fail。构建后两条单跑 2/2 通过，见 browser-after-build.tap。 |
| npm.cmd run build | exit 0，743 modules transformed，built in 18.02s。 |
| Get-ChildItem src,tests -Recurse -File，按钩子 12 后缀筛选，计 Length -gt 20000 | SCANNED=1246 CODE_COUNT=0 MAX=19912。 |
| node tools/verify-batch-plan.mjs | exit 0，PASS V1–V7。 |
| node tools/verify-schedule.mjs | exit 0，PASS SCHEDULE（55 项 / 1120 条 / 后发 19）。 |
| node tools/verify-batch-table.mjs B12 | exit 0，PASS BATCH-TABLE B12，已实现 148 / 待依赖 3 / 未实现 11。 |
| node tools/verify-readers.mjs | exit 0，PASS ZERO-READER keys=1759。 |
| node tools/export-contract.mjs --seqs 832,884,907,945 --out ../contract.json | exit 0，SNAPSHOT modules=434 seq=251/4 missing=0 state=20。 |
| python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip | exit 0，PASS_PACKAGE_CHECKS_ONLY，files=102 G=536 nonG=572 zip_compared=true。 |
| 四条定向及 741、743、783 回归 | focused.tap，32 pass / 0 fail。 |

## 重犯注入证据

在 D:/tmp/b12-m2-r12-second-audit/ 运行 mutations.py。变更逐次施加到独立 variant 的一个位置，退出测试后恢复原字节。832 ⑩⑪ 的独立自建探针在 832-audit.test.mjs，通过真实设置 HTTP、临时 SQLite 与磁盘文件检查；仓内用例在同样的变更上复跑。两条独立探针在还原后再次 2/2 通过，见 832-independent-restored.tap。五个注入文件还原后与原候选 SHA-256 相符，5/5。

| seq / 场景 | 单点回退 | 本轮实际红态 |
|---|---|---|
| 832 ⑩ 多层包目录 | renamer.js:27 恢复父先子后顺序。 | 独立探针与仓内用例各 1 fail。目录 Updated/、Updated/book/、Updated/book/part/ 残留，原件与空叶仍在原位。日志 832-10-independent-red.tap、832-10-repo-red.tap。 |
| 832 ⑪ 同本地名 | renamer.js:206 移除跳过，令 renamed:false 进入完成清单。 | 两套用例各 1 fail。HTTP 错误变为 prior.moves is not iterable，图仍在 Updated/，原登记路径字节未还原。日志 832-11-independent-red.tap、832-11-repo-red.tap。 |
| 832 ③、⑥—⑨ | 切回可调度重试，略过包根目标清理，把预存包目标或空包根下的相对路径混入清理，略过空移动列表。 | 五次均 exit 1、各 1 fail。日志 832-mut-default-retry.tap、832-6-repo-red.tap 至 832-9-repo-red.tap。 |
| 884 | generator.js:64 只读元数据；另一次禁用导入期读已有封面的命中分支。 | 分别 1 fail；日志 884-mut-pixels.tap、884-mut-import-hit.tap。 |
| 907 | repository.js:265 持久 force 固定成 0。 | 人工入口仍排队，库行 force=0，重启进程仅 1 个任务并 exit 1。日志 907-mut-force-before.tap、907-mut-force-after.tap。 |
| 945 | 允许未知健康状态复查；另一次把复查条件改回 v-else-if。 | 分别 1 fail；日志 945-mut-undefined.tap、945-mut-pending.tap。现行候选仍有 F-02 的归档前序组合缺口。 |

## 结构与越界

- **832。** src/server/library/rename-undo.js:21–25 为唯一搬回路径。moveAll 中断、单画师失败与整批失败均调用它；grep 的另一处 renameSync 是 :38 的正向搬移。包根的实际创建事实仅由 package-link.js:53,62–67 记录，renamer.js:117 消费该接口；单项失败在 :151 由 discard 清理，批回滚在 :220 清理已完成项的目录。此前的重复包根清理和 r11 新加的三处数组归一已消除。完成清单中的登记边界已核实，仍不可达的默认值见 F-01。
- **884。** 普通读缓存与导入等待期命中共用 readUsableCache。GM-139 与 GM-229 明确列出用户按画师清理、按需重建的既有行为，741/743 回归证明现行实现沿用该行为。
- **907。** src/server/library/routes.js:90–102 → download/redownload.js:5–8 → download/service.js:249–276 进入原请求准入。强制意图由迁移 034 与下载仓储一处持久化，自动请求仍返回 local_complete。wiring/download-domain.js:52–60 的组合根返回面与 HEAD 字节一致，SHA-256 3ae1b34df9a1c1f417facb493f316d7148c179f02ea63ed38548ece762362124。未找到新 stop 回调消费者或额外组合根公开字段。
- **945。** src/server/artist-panel/query.js:43–47 从同一健康仓储投影 state；前端条件与两个后端入口读取 disabled。两端同源已经实证，共用的事实缺少已确认归档所需区别，见 F-02。路由向健康域对象挂回调见 F-03。
- **继承、状态与越界。** 对 r10 固定候选，实际差异只有 src/server/library/{package-link,renamer}.js 和两份命名为 832 的新增用例；源码差异零新增 extends、零新增模块级可变状态。现有 UndoFailure extends Error 属存量。包目录 created 为单次计划调用闭包，pendingRename 为改名器实例状态。已有 archived-review 节流状态已于 http/routes.js:123 登记，其读写均在 :124,149–151。归属快照 state=20。
- **2026-11-28 改动与授权边界。** 设置、偏好包、来源优先级相关 11 个文件对 r4、r10 固定副本及本轮现场均逐字节一致。锁定的 1,331 个 src/tests/tools/ledger 审核输入与候选、现场均零漂移。fill.json、rule-table.md、debt.md、rulings.md 四个文件前后 SHA-256 一致。实际清单及差异见 manifest.json、provenance.json。工作区只落本报告，构建、探针和注入均在临时副本完成。

## WARNING

- W-01 · 本单写作 package_archive，实际路由与组件状态名为 pending_archive。以既有状态名验证，两按钮并存通过。rg -n -F package_archive src tests 零命中。
- W-02 · http/routes.js:90 注释称先预检整批目标，当前实际由 renamer.js:70 逐项识别目标占用，然后经 :218–229 回滚已完成项。832-prior-independent-green.tap 的占用探针记录了正向搬移和回滚，设置、库记录与磁盘最终字节均一致。
- W-03 · Vite 有 Sass 弃用告警及打包产物超过 500 kB 提示。构建成功，源文件体积门禁计数为 0。
- W-04 · 当前批次两份账均保留四行原欠账记录。门禁校验通过，报告给出本轮四条独立复核证据。

- W-05 · 串行全量跳过 1 项监听失败夹具。full-after-build.tap:10489 的实际原因为候选端口都被外部占用，测试环境未能构造。

M2_R12_SECOND_END: closed=2/4 fail=3 warn=5
