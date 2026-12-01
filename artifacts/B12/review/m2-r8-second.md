M2_R8_SECOND: FAIL

## 四条判定表

| seq | 规则 | 判定 | 独立证据 |
|---:|---|---|---|
| 832 | PF-004 | 未闭合 | ①目标占用、②有文件的旧目录缺失、③默认调度无回滚后重试，仓内三条反例逐条通过。④独立探针在原路径读回原始二进制 `ffd800a5ddffd9`，旧版及二次 `doRename` 回退均丢失该路径。⑤独立探针读回原名的 `.mpkg` 和 `.bin` 及全部字节，包根仍有空的 `After/`。第一位画师仅有空图库目录时也未恢复。见 F-01、F-02。 |
| 884 | PF-056 | 已闭合 | `tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs:121` 的坏 IDAT 可读元数据、全像素解码失败，GET 单次重建。旧生成器同用例 `# fail 1`。导入等待期用例 `884-import-hit.test.mjs:110` 由旧版 `http=404 sourceFetches=1` 转为 `http=200 fullyDecodes=true sourceFetches=1`。缓存判定由 `src/server/cover/generator.js:60` 提供，正常生成和等待期共同调用。 |
| 907 | PF-079 | 已闭合 | 历史人工重下入口返回 `file_not_missing`，旧仓储复跑得到 `tasks=1`，期望 2。当前两个独立 Node 进程经真实人工重下入口和同一 SQLite 文件，进程 36384 得 `http=200 deferred=true force=1 active=1`，进程 44808 得 `force=1 tasks=2 originalIntact=true`，新文件 `画师甲/910 p0 画师甲-1.jpg` 写完后原字节仍一致。1–33 迁移创建的库实升 34，旧行 `force=0 active=1`。`rg -n -w onStop src tests` 零命中，exit 1。 |
| 945 | PF-117 | 已闭合 | `tests/integration/b12/945-real-panel.test.mjs:108` 用真实账号操作、HTTP 面板和实际组件渲染验证人工停用 `disabled review=1`、永久注销 `archived review=0`，后端返回 `checked=0 restored=0` 且保持归档。旧组件给人工停用 `review=0`、永久注销 `review=1`。历史待确认用例 `restore=1 review=0`，当前 `restore=1 review=1`，复查返回 `checked=1 restored=1`，身份仍为 `pending_archive`（`945-review-pending-disabled.test.mjs:98`）。 |

候选固定于 `D:/tmp/b12-m2-r8-independent/candidate`。Node `v24.21.0`，HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`。候选清单含 6,315 个文件，SHA-256 为 `a42901153ca50d050c66d920f4d8732777cfb09207371d83a0856531897415d9`。按 Git 跟踪和未忽略文件固定候选，包含当前未提交的源码、用例、工具、账目与需求包。依赖单独复制，构建和用例副作用留在临时副本。探针、回退脚本、原始 TAP 和退出码均在 `D:/tmp/b12-m2-r8-independent`。当前仓内四个 seq 定向合跑 `# tests 22 / # pass 22 / # fail 0`（`focused-current.tap`）。

**F-01 · 832 ⑤，真实运行缺陷。包文件恢复，包根的新名目录残留。** `src/server/http/routes.js:88` 的设置保存回调触发第一位画师实搬、第二位旧目录缺失。`src/server/library/renamer.js:225–230` 将目录列表作为 `removeEmptyTargets` 的第一个参数传入，而签名在 `:26` 将第一个参数定义为 `fsOps`。目录列表参数因此取默认空数组，清理循环零次执行，后续只清理图库根。独立探针实测包目录 `["After/","Before/","Before/90123450 p0 Before.bin","Before/90123450 p0 Before.mpkg"]`，两份原路径的字节仍分别为 `00ff080061`、`4d504b4700ff01`。只修正实参的临时诊断副本跑同一平层目录探针转绿，`832-diagnosis-cleanup-arg.tap` 为 `# fail 0`。该诊断未进入候选。

仓内 `tests/unit/b12/832-package-root-rollback.test.mjs:54–55` 只给第一位画师设置 K 来源名及 D 当前显示名，缺少 D 来源名事实。按 `src/server/identity/names.js:25–33`，前后 K 都胜出，首项没有进入改名清单。回退 `allMoves` 后原用例仍 `# fail 0`。给该用例的临时副本只补 D 来源名，当前候选即复现 `packageEntries=["新标准名/","旧名/","旧名\\旧名.mpkg"]`，`# fail 1`（`832-repo-fixture-countercheck.tap`）。

**F-02 · 832 ②，真实运行缺陷。成功改名的空图库目录未回滚。** `src/server/library/renamer.js:95–125` 会新建目标并移除旧空目录。批回滚在 `:225` 对空移动集直接跳过，连目录复原也跳过。用同一设置入口、真实库和磁盘，第一位画师只有登记的空目录，第二位旧目录缺失。实际 `folders=["Before","MissingSource"] gallery=["After/"] trace=[]`，期望 `gallery=["Before/"]`，`# fail 1`。这条失败与 F-01 的清理实参无关。

在临时 `variant` 的候选干净版本复现两条阻断：

```powershell
Set-Location D:/tmp/b12-m2-r8-independent/variant
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent package tree' 832-audit.test.mjs
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent empty first directory' 832-audit.test.mjs
```

两条均实跑得到 exit 1 和 `# tests 1 / # pass 0 / # fail 1`。合跑完整独立探针的日志 `832-independent-current.tap` 为 `# tests 4 / # pass 2 / # fail 2`，包含逐笔真实磁盘 rename 记录和文件字节。

## 门禁表（报告值与实测值）

| 门禁 | 整改报告值 | 独立实测 |
|---|---|---|
| `node --test --test-concurrency=1 --test-reporter=tap` | r8 2,300 项，2,299 pass / 0 fail / 1 skip | 构建后串行复跑 exit 0，`# tests 2300 / # pass 2299 / # fail 0 / # skipped 1`，末行 `# duration_ms 353516.3224`（`full-retry.log`）。 |
| `npm.cmd run build` | r8 exit 0，`built in 19.76s` | exit 0，`✓ built in 16.22s`（`build.log`）。 |
| `Get-ChildItem src,tests -Recurse -File` 按 12 后缀过滤 | r8 `SCANNED=1241 CODE_COUNT=0 MAX=19912` | `SCANNED=1241 CODE_COUNT=0 MAX=19912`，最大为 `tests/integration/misc-search/526-batch-persist.test.js`。 |
| `node tools/verify-batch-plan.mjs` | r8 `PASS V1–V7` | exit 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | r8 55 项 / 1120 条 / 后发 19 | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B12` | r8 `PASS BATCH-TABLE B12` | exit 0，`PASS BATCH-TABLE B12`，148 已实现 / 3 待依赖 / 11 未实现。 |
| `node tools/verify-readers.mjs` | r8 `keys=1758` | exit 0，`PASS ZERO-READER keys=1758`。 |
| `node tools/export-contract.mjs --seqs 832,884,907,945 --out D:/tmp/b12-m2-r8-second-contract.json` | r8 仅 832，`missing=0`，r5c 四条 `missing=0` | exit 0，`SNAPSHOT modules=434 seq=251/4 missing=0 state=20`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | r8 未列 | exit 0，`status=PASS_PACKAGE_CHECKS_ONLY files=102 G=536 nonG=572 zip_compared=true`。 |

初跑在隔离副本尚无 `dist/web` 时启动，888、913 的真实浏览器等待可见界面超时（`full.log`，2 fail）。先完成同一候选的构建后，再串行执行完整命令，888、913 和其余用例均通过，另有 1 条环境跳过。门禁采用这次完整复跑。

## 重犯注入证据

在 `variant` 独立副本用 `python -B D:/tmp/b12-m2-r8-independent/probes.py` 执行。每次只换列明的实现或回退点，保留同一反例和其余候选字节，随后恢复原字节。日志名均相对于临时目录。两条新断言的独立运行日志为 `832-final-package-tree.tap`、`832-final-empty-gallery.tap`。

| 义务 | 历史红态和当前绿态 | 单点回退与重犯 |
|---|---|---|
| 832 ①②③ | `832-historical-occupied.tap`、`832-historical-missing.tap`、`832-historical-retry.tap` 各 `# fail 1`，当前同三用例 `# fail 0`。缺失旧目录的旧版 `oldPathExists=false`，当前 `true`。 | 在 `http/routes.js:103` 把无后台队列的单次执行改回会登记重试的 `renameArtistFolder`，真实默认调度反例 `# fail 1`。这条回退也在 r6 的 `mut-832-production-retry.tap` 确认，当前入口仍用 Once。 |
| 832 ④ | 独立 `832 independent gallery bytes`，r6 版 `# fail 1`，磁盘变为 `Before/90123450 p0 Before.jpg`，登记路径上没有文件；当前 `# fail 0`，原登记路径读回 `ffd800a5ddffd9`。 | 仅在 `renamer.js:224` 的已完成项恢复循环换回二次 `doRename`。独立探针与仓内 `832-review-file-path.test.mjs` 均 `# fail 1`，见 `832-mut-doRename.tap`、`832-mut-doRename-repo-test.tap`。 |
| 832 ⑤ | r7 版实际留下 `After/90123450 p0 After.bin` 和 `After/90123450 p0 After.mpkg`，独立文件和目录用例均红。当前文件恢复用例绿，包含无残留断言的目录用例仍红。 | 只将 `renamer.js:217` 从 `result.allMoves` 改为 `result.moves`。独立文件用例 `# fail 1`，`packageBytes` 两项皆为 `null`，两份文件仍在 `After/`。仓内包根用例在同一回退下 `# fail 0`，漏检原因见 F-01。 |
| 884 | `884-historical-idat.tap` 全像素验证红；`884-historical-import.tap` 健康缓存等待期 404 红。当前三条断言所在用例通过。 | 复核 r6 `mut-884-pixels.tap`，取消全像素解码后一条红，exit 1。当前 `cover/generator.js:64` 仍传 `{ full: true }`，当前坏 IDAT 反例实际通过。 |
| 907 | `907-historical-manual-entry.tap` 旧入口报 `file_not_missing`，`907-historical-force.tap` 旧仓储得到 `tasks=1`，两者各 `# fail 1`；两进程当前得到 `tasks=2`、写后原图仍一致。 | 复核 r6 `mut-907-force.tap` 与 `restart-mutant-after.tap`，将 SQLite 写入值固定为 0 后 `force=0 tasks=1`，exit 1。当前同一写点仍按 `force ? 1 : 0` 持久化（`download/repository.js:265`），两进程日志均 exit 0。 |
| 945 | `945-historical-review.tap` 人工停用按钮漏出面，`945-historical-pending.tap` 恢复按钮分支遮住复查按钮，均 `# fail 1`。当前同用例通过。 | 复核 r6 `mut-945-undefined-probe.tap`，补回缺字段也允许复查的条件后 `health=absent reviewButtons=1`、`# fail 1`。当前 `SourceManagerModal.vue:138` 仍只有健康状态等于 `disabled` 才符合。 |

907 的独立进程和迁移可在临时 `variant` 复现。两次重启命令应共用一个全新的数据目录，迁移命令使用新数据库路径。

```powershell
Set-Location D:/tmp/b12-m2-r8-independent/variant
node restart-907.mjs before D:/tmp/b12-m2-r8-independent/restart-verify
node restart-907.mjs after D:/tmp/b12-m2-r8-independent/restart-verify
node migration-907.mjs D:/tmp/b12-m2-r8-independent/migration-verify.db
```


## 结构与越界

- **依赖与状态。** 对比 r7 固定副本，r8 源码和用例仅变化 `src/server/http/routes.js`、`src/server/library/renamer.js`、`tests/unit/b12/832-package-root-rollback.test.mjs`。四条涉及的新增源代码零新增 `extends)，`UndoFailure` 的继承来自既有 `rename-undo.js:6`。新增可变值位于工厂或调用闭包。归属快照中的 `archived-review` 对应 `http/routes.js:123–124,148–151` 的实例节流时间戳。
- **832 搬回与清理。** 当前批回滚 `renamer.js:226`、单次失败 `:151`、搬移中断 `rename-undo.js:42` 均收敛至 `undoMoves`，未发现二次 `doRename` 搬回。目录清理有 `:26–37` 的扫描清理与 `:228–230` 的图库补清，后者根据路由层传入标准名拼路径。应由图库域以本次实际移动和建目录事实恢复原样，包根实际目录集合来自 `package-link.js:40–42,62–70`。现有目录恢复与清理缺陷见 F-01、F-02。
- **884 与 907。** 封面生成和导入等待共用一份缓存像素判定。人工重下经 `library/routes.js:90–101` → `download/redownload.js:5–8` → 现有卡片准入，准入使用 `download/service.js:185` 的空闲目标名保护原图。034 是本义务持久列的首次增量 schema，`db.js:83` 的现有入口执行，未见覆盖写入、双事实或后置补数据。生产下载组合根 `src/server/wiring/download-domain.js` 与 HEAD 无 diff，与 r6 副本同 SHA-256 `3ae1b34df9a1c1f417facb493f316d7148c179f02ea63ed38548ece762362124`。实例停止仍由实例拥有，组合根公开面未变。
- **945 资格反证。** 执行 `rg -n 'getRecord|rec.state|isReviewable|disabled' src/server/artist-panel/query.js src/server/http/routes.js src/web/artist-panel/SourceManagerModal.vue`。面板 `query.js:43–47` 将后端健康记录的 `rec.state` 直接投影；`http/routes.js:127,200` 的复查资格来自同一健康仓储的 `disabled`；前端 `SourceManagerModal.vue:138` 消费投影。`:38,45` 在两个独立条件下渲染身份恢复和健康复查。永久注销实测维持 `archived`。
- **2026-11-28 存量与写入边界。** r4 固定副本中的 11 个设置、来源优先级、偏好文件与当前逐字节 11/11 一致，已随全量门禁执行。候选 diff 未混入该组文件。临时 `provenance.log` 记录逐项哈希；审查的 1,330 个源码、用例、工具、账目文件现场新增 0、字节变化 0，候选对应文件变化 0。四份点名账目逐一对 SHA-256 一致。


## WARNING

- W-01 · 全量 1 条环境跳过。`full-retry.log:10456` 显示本机候选端口均已被占用，无法构造监听失败场景。
- W-02 · 构建产生 Sass 弃用及 Vite 压缩产物大于 500 kB 的提示。构建 exit 0，源码体积 `CODE_COUNT=0`。
- W-03 · 整改说明中的部分行号与体积已偏移。当前 `renamer.js` 为 19,659 B、`http/routes.js` 为 15,003 B。`http/routes.js:90` 注释仍写整批预检，实际执行是每项在 `renamer.js:70` 检查目标占用，再由批路径回滚。

M2_R8_SECOND_END: closed=3/4 fail=2 warn=3
