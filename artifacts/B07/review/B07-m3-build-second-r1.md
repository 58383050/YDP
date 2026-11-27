SECOND_REVIEW_FULL: FAIL/8

# B07 M3 施工全量审核 r1

## 派单越界检查

派单越界检查：无

派单列的是审核取证动作和验收断言。独立运行结果、方案申报、引用路径均保留为待核证据。批次 B07 和 8 个 seq 与登记一致，`MUTATE` 的仓库归属为 B07 审核目录，本轮写入授权以 §0 的唯一报告路径为准。对随单文件实跑 `node tools/check-dispatch.mjs --strict D:/tmp/b07-m3/dispatch-codex-r1.md`，退出 0，输出 `five-lines=11`、`scope BATCH=B07 SEQ=37,55,59,503,517,518,519,520 MUTATE=1 条`、`method-words=0`。按本轮用户裁定直接审核。

## M3-1 功能完整

实跑 `node --test 'tests/unit/migration/*.test.js' 'tests/integration/migration/*.test.js'`，Node v24.21.0，退出 0，40 pass / 0 fail / 0 skip。原始输出在 `D:/tmp/b07-m3/review-migration-tap.txt`。以 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 的 ID 条目为准，逐条回读 §1 索引。CSV 第 2–9 行与 `fill.json` 对照 `id/loc/plan/ev/status/depends`，与 `rule-table.md:15,19,20,25–29` 对照 `id/loc/plan/ev/status`，差异均为 0。25 个行锚点均按当前候选回读，指向入口、组件或实现签名。八行均填「已实现」且 `depends` 为空，功能判定见下。

| seq / 原件行 | 独立判定与证据 |
|---|---|
| 37 / G-CAND-42:267 | 通过。`migration/routes.js:2` 仅有 check/start/status 迁移入口，`MigrationPanel.vue:4` 嵌入常规部署界面。`37-no-portable-autostart.test.js` 两项通过，服务器与设置入口无便携/自启，G-CAND-42 保留普通迁移与 F11；既有备份/恢复页面仍由 `DataManagementPage.vue:10` 起装配。 |
| 55 / G-CAND-60:375 | 通过。`library/presence.js:18` 统一检查文件存在性与回写 present，保留记录；`55-no-single-image-integrity-check.test.js` 两项通过，单图手动内容检查未引入，缺失只标状态；原有下载异常路径仍走 `restore/pending`。 |
| 59 / G-CAND-64:399 | 通过。`migration/preflight.js:11,68` 只允两个整根与两种模式，`migration/switch.js:11` 更新根指针；`59-no-single-image-relink.test.js` 两项通过，单图改径/重链入口与根外图片吸收均未引入。 |
| 503 / G-CAND-524:4577 | 网格与投影路径已核。`RestoreMissingList.vue:14,17–24,75–96` 继续调用既有选择模型并直提累计勾选；`RestoreGrid.vue:3–11` 与 `RestoreCard.vue:4–27` 出真实身份、画师、作品、缺失状态、勾选和占位。`restore/missing.js:6–18` 先按下载事实选项，`restore/routes.js:24–33` 才附画师名及缓存可用字段。`cover/routes.js:33–36` localOnly 命中读缓存、未命中 404，`503-missing-card-grid.test.js` 4 项和 `503-cached-thumbnail-only.test.js` 2 项通过。缓存身份复核见 M3-3。 |
| 517 / G-CAND-538:4745 | 设置入口及分区通过。`DataManagementPage.vue:10–14` 与备份并列于同一数据管理弹层，`MigrationPanel.vue:7–17,138–143` 消费 `/api/library/status` 给出的实值。`517-data-management-section.test.js` 3 项通过，顶栏与设置首页无第八入口。切根安全及备份联动见 519。 |
| 518 / G-CAND-539:4757 | **FAIL R07**。单页模板 `MigrationPanel.vue:4–75` 覆盖当前/目标、核查/风险、两模式、操作与终态，`518-single-page-no-wizard.test.js` 三项通过。实际编辑目标后核查结果仍沿用旧目标，界面没有对应关系提醒。两根命名联动缺段见 R05。 |
| 519 / G-CAND-540:4769 | **FAIL R01、R02、R05、R06**。现有定向用例证实正常手动和受控路径、不同内容冲突拒绝、逐件比对和源保留、常规两根独立、闸门/排空/恢复。真实路径别名可写入另一根，手动索引核验可为空目录放行，两根改名联动未全，离线启动误改原图状态。 |
| 520 / G-CAND-541:4781 | **FAIL R03、R04、R05、R06**。通过的夹具覆盖续传、半行回退、改行/删日志、目标或源离线、目录重定向、容量不足、仅续原授权根、图库改名链。独立探针证实完整记录丢失仍续传、已跳过根失配仍续传另一根、离线检查写入缺失态。包根改名在通过用例里未实际执行。 |

核验范围覆盖 8 个 seq。上述 FAIL 段在三份账中均随各行标成「已实现」，账目三份内容自洽，实际义务未齐。交付申报 §0 记红态未复现。503、517、518 的既有用例是源码结构及纯函数断言，本轮增加页面方法探针，浏览器渲染未验。

## M3-2 改动完备性与门禁

按 `D:/tmp/b07-m3/baseline.json` 的键空间重算 `src/**`、`tests/**` 与 `artifacts/B07/fill.json` 的全字节 SHA-256。基线 1,034，候选 1,059，未变 1,017，新增 25，修改 17，删除 0。与 `m3/baseline-delta.json` 的路径集合、每项前后 SHA 和各计数逐项一致。另跑 `node D:/tmp/b05-fp.cjs`，输出 `FILE=1058 BYTES=74422 SHA=7ce8ca14622657cecb56afef464c26f902bd1ade369c74cda9bfaf94cebfed8e`，与送审指纹一致。其他送审产物逐件审查，基线键空间不含它们。

按钩子后缀扫描 `src,tests`，`CODE_COUNT=0`，`src/server/main.js=19450 B`。四条校验器各退出 0，末行如下。

| 命令 | 末行与关键结果 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B07` | `PASS BATCH-TABLE B07`，52/52 满齐，统计已实现 51 / 不涉及 1。该统计来自账目字段。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1662`，ZERO_READER 0，TEST_ONLY 102（全仓属性名启发式） |

`node tools/export-contract.mjs --seqs 37,55,59,503,517,518,519,520 --out D:/tmp/b07-m3/review-contract-snapshot.json` 退出 0，`modules=392 seq=166/8 missing=0 state=15`。逐字段比对，模块、导出、边、用例映射、状态登记一致。唯一差异为 `contract-snapshot.json` 中 `preflight.js` 的 `bytes` 写 6252，独立生成与实际文件均为 6253。送审快照 SHA-256 为 `37401d8c36b37173c76576a903aefd16d60d12f3207ae6e70a96f1eb72e5c786`，重生成 SHA-256 为 `8df4045814750a405d25b38939f3e98813d6e17bde39d1a5d95ddf6010e310fc`。记录层 WARNING，按当前候选做体积与归属判定。

## M3-3 跨层消费端联动反证

对 `tests/unit/restore/*.test.js`、`tests/integration/restore/*.test.js`、`tests/unit/cover/*.test.js`、`tests/integration/cover/*.test.js`、`tests/integration/library/routes.test.js`、`tests/unit/platform/m7-negatives.test.js` 按同一组入口独立复跑。

| 运行 | 实际结果 | 日志 |
|---|---|---|
| `node --test <上述六组>` 首跑 | 77 pass / 2 fail，799 在 `799-pending-nonblocking.test.js:126` 读到 `[]`（预期 `[9701]`），809 断言通过后夹具关闭 SQLite，异步收尾报 `database is not open` | `review-regression-tap.txt` |
| 相同并发命令复跑 | 78 pass / 1 fail，只有 809 相同的夹具收尾失败 | `review-regression-repeat-tap.txt` |
| `node --test --test-concurrency=1 <上述六组>` | 退出 0，78 pass / 0 fail / 0 skip | `review-regression-serial-tap.txt` |
| `node --test tests/integration/library/path-config.test.js` | 退出 0，4 pass / 0 fail，覆盖 578、579、580 | 工具实跑 |

并发失败记 WARNING，证据对应旧夹具及其既有作用链。799 用的是 `/api/restore/pending`，`restore/routes.js:35` 直接读 `pending.list()`，不会执行新的清单投影或确认闸门。`tests/integration/restore/_fixture.js:24–26,103–106` 的等待只循环 800 次，超出后直接继续关闭数据库，下载 runner `src/server/download/runner.js:83–122` 仍有异步收尾。809 用的是 `restore/routes.js:34` 的既有 `service.download`，该路由不消费新字段。并发两轮未绿，具名用例在串行全通过，未把并发时序归为本轮产品回归。

- 封面调用链从 `http/routes.js:90–105,170–185` 经 `wiring/cover-domain.js:18–31` 生成一个 cache 对象，原生成器、补回清单 `has` 与 `localOnly` 的 `read` 共用。既有 740–750 回归和 503 缓存命中/未命中实跑结果一致。清单只有展示字段变化，`restore/missing.js:6–18` 的原图状态筛选仍由正式下载态承担，795 实际投影与 804–808 选择模型通过。
- 迁移 → 切根 → 消费端核查覆盖 `main.js:199–210,254` 的导入调度/下载注册/动态取旋转角，`switch.js:8–18` 复用 path-config，`http/routes.js:175` 和 `library/routes.js:115` 拦两个正式写盘入口。默认目录及历史指针通过 path-config 回归。独立探针 `CUSTOM_BACKUP` 从生产迁移作业提交图库新根，输出 `terminal=done, pathRetained=true, source=custom, historyRetained=true, originalBytesRetained=true`。
- 未改路径对新迁移有实际反例。旧切根 HTTP 路由与新续传的「当前根等于目标」捷径发生冲突，详见 R04。启动存在性核查与离线状态投影的联动见 R06。
- 补充 WARNING。模拟真实改名失败后挂起的重试，等迁移复制打开，再排空重试队列，输出 `RENAME_DURING_COPY {"pending":true,"gate":true,"renamedWhilePaused":true,"terminal":"blocked","code":"migration_path_unavailable"}`。调用路径为 `library/renamer.js:186–187 → 87–89 → 195–211`，后台入口没有前台入口同款守卫。当前生产装配向外提供 rename 服务，仓库中只找到测试触发该独立 rename 入口，缺少从现行 UI/HTTP 到此失败重试的运行路径，故该分支单独记观察。

## M3-4 模块化与单一权威

**FAIL R06（启动核查的职责归属），其余见下。** 以归属快照的 25 个改动源文件条目定位，回读导出与实际调用；共灭结果如下。改动模块经文本检索与源码回读未新增 `extends` 或未登记的模块级可变状态。

| 模块 | 消费方与共灭判断 |
|---|---|
| `migration/preflight.js` | `job.js:9,107,123–124`、`resume.js:9,14,25`、`switch.js:4,12`、迁移 wiring 构造。目录身份、可迁性与根选择都随迁移安全核验消失。 |
| `migration/tree.js` / `copy.js` | `preflight.js:9,102`、`copy.js:6,11,19–26`、`resume.js:10,19` 消费只读树事实与字节比对，copy 的唯一工厂由 wiring/作业执行消费。移除目录比对或复制，各自输出随对应职责消失。 |
| `migration/checkpoint.js` / `job.js` | checkpoint 的 snapshot/entries/begin/update/updateRoot/record 由作业和启动复核读写，闭合任务持久层。job 的 start/run/status/busyCount 分别绑定 HTTP、启动复核、HTTP、导入占用，随迁移执行消失。`assertChecked` 由 job 与 resume 共用。 |
| `migration/switch.js` / `resume.js` / `routes.js` | wiring 是三者装配方。switch 供作业控制保存闸门与切根，resume 只在正常启动入口触发，routes 供 HTTP 路由表。三者分别随迁移切换、恢复、HTTP 边界消失。 |
| `wiring/migration-domain.js` | `main.js:207–210` 消费 save-held 和 registerSaver，HTTP 消费 routes，导入消费 busyCount。编排迁移与受影响写者有共同职责。`:30` 的无条件启动存在性核查在无迁移时仍是必需功能，移除此工厂会一并删除该入口，见 R06。切换后的 `:26` 回调属于迁移。 |
| `library/path-config.js` / `repository.js` | path-config 封装库根事实、切换、备份目录和正式保存闸门，生产迁移/库路由/下载/改名/备份消费公开方法。repository 的包根 SQL 字段与其他配置字段同属库持久接口，调用方经 path-config 编排。 |
| `library/renamer.js` / `routes.js` | renamer 的改名/合并/重试/清理状态同属图库目录改名，库装配和旧域用例读其公开面。routes 的库工厂及 HTTP 边界是既有布局，新增旋转角闭包读取动态库根，供 `main.js:254` 传入相似域；新增包根路由由迁移页消费。 |
| `cover/routes.js` / `wiring/cover-domain.js` / `http/routes.js` / `main.js` | cover 的路由与缓存拼装随封面域消失，HTTP 和 main 分别拼装暴露的路由与应用生命周期。Cache 构造点唯一，跨域调用的是返回的 `cache.read/has` 接口。 |
| `restore/missing.js` / `restore/routes.js` | missing 的 cards/items 分别给请求身份与清单投影，移除无原图补回两输出共同消失；恢复路由统一服务原图补回边界，生产 HTTP 组装消费。 |
| `RestoreMissingList.vue` / `RestoreGrid.vue` / `RestoreCard.vue` | 父补回面板 → 清单 → 网格 → 卡片，选择与提交、网格布局、卡片展示分别自洽；键取既有 restore-model。 |
| `DataManagementPage.vue` / `MigrationPanel.vue` / `migration-model.js` | 设置管理入口 → 数据管理页装配子区 → 迁移面板 → 展示及请求纯函数。迁移区移除后模型输出一并无用，子区事件的接收和刷新仍在数据管理页责任。 |

`migration/*` 的边为本域模块、Node 内建与公开库域/错误接口，无 `web/**` 反向边。变更的 3 个迁移状态登记与代码一致。checkpoint 封闭 job/entries/chain/trusted，读取方 job/resume 只用方法；job.active 由自身 start/launch 改，经 busyCount 供导入；wiring.savers 只由登记方法加项，由 drain/resume 回调消费。现有 main 组合根槽登记保持。Vue 字段为组件实例状态。切根继续走 `stageRoot/commitRoot`、`setPackageRoot`，无第二套 SQL 写法；续传对实际切换的错误推断见 R04。轮询和持久状态的重复字段见 R08。

## M3-5 导出与可达性

**FAIL R08。** 按本轮新增/变更模块导出面与返回对象逐一追调用，按功能图核对测试夹具与实际生产接线。M3-4 给出工厂、路由及 Vue 默认导出的消费方。补充核对如下。

- `tree.js` 的 `walkTree/compareFile` 由 copy 与 diff 消费，`sha256File` 贯穿比对、落位验证及断点复查，`diffTree` 由 preflight 消费。`MIGRATION_ROOTS`、服务端 `MODES` 保持模块内部。库域新打通的 `pathsOverlap/isWritableDirectory` 由预检和库配置消费。
- `migration-model.js` 的 ROOTS、MODES、isRunning、stateLabel、riskLabel、rootLabel、selectedRoots、checkLines、progressLabel 全由 `MigrationPanel.vue:80–82,102–121,133–137,175–195` 使用。返回的风险/进度来自服务端数据，R07 是结果与输入关联问题。
- `restore/routes.js:19–21` 默认参数在 `tests/integration/restore/_fixture.js:112` 的直连工厂调用可达，生产 `http/routes.js:170–176` 注入三项。copyFile/statfs 故障注入也有实跑调用。既有库 renamer、gate 中可见的测试调用面早于本批，本轮新公开面判定不从全仓 TEST_ONLY 统计反推。
- 新的 `createdAt` 和逐文件 journal `size` 只写入序列化数据，启动和恢复决策不读取。`phase='switched'` 与 `switched=true` 重复维护同一个根切换事实，两个消费点各自读取，见 R08。作业内部 jobId 有实际消费者。

## M3-6 根因归并

**8 个阻断根因。** 下列文件系统探针用本仓集成夹具、当前生产模块和 `D:/tmp/b07-m3` 中的临时库、文件、目录联接。复跑命令为 `$env:TEMP='D:/tmp/b07-m3'; $env:TMP=$env:TEMP; node D:/tmp/b07-m3/review-migration-probes.mjs`。输出前缀对应下列各项，完整日志为 `review-migration-probes.log`。探针的 test runner 成功表示证据采集完成。预期行为与实际业务判定在下文逐项给出。

### R01 · 两根独立性使用路径拼写判定

**FAIL，REVIEW §1.1/§1.5，519、520。** `src/server/library/path-config.js:12–17,120–127` 直接用 path.relative 比字符串。`src/server/migration/preflight.js:71–85` 用它验证独立性，`job.js:109–110` 用它判双目标重叠。`job.js:123–124` 记录目录的真实身份后，首轮复制阶段仍没有使用身份排除重叠。

只选图库，给出指向包目录的 Windows junction 作为目标。实际输出 `ROOT_ALIAS {"preflight":true,"terminal":"done","samePhysicalRoot":true,"otherRootGainedGalleryFile":true}`。图库复制写入了未选包根，最终两个配置指向同一实体路径。关闭条件为真实路径别名及缺失目标的既有父路径参与独立性判断，入口与多根组合都能在任何业务文件复制前挡住重叠。

### R02 · 手动核验没有证明目标是登记的实际文件

**FAIL，REVIEW §1.1，519。** `src/server/migration/preflight.js:50–65,120–124` 原目录不在时检查管理库记录，只用 existsSync 检查无内容键的 owned 条目。无 content key 是受支持的行形态，见 `src/server/library/repository.js:71–83` 和 `src/server/import/files.js:14–19`。复现中原库整体移走，目标对应图片路径放的是目录，其他登记文件正常。实际 `INDEX_FOLDER {"hasContentKey":false,"preflight":true,"terminal":"done","wrongEntryIsDirectory":true,"switched":true,"projectedPresent":0}`。路径切换后，`job.js:62–64` 触发的正式存在性核查又将该行标记缺图。关闭条件为用户准备目标时验证文件类型、可靠关联和已有内容键，任一不符禁止成功切换。

### R03 · 检查点链无法确认最后一条已提交记录仍在

**FAIL，REVIEW §1.1，520。** `src/server/migration/checkpoint.js:21–37,76–81` 对作业文件和日志行各自校验，日志读者只验证当前能读到的行。作业记录中无可核对的已提交日志位置或等价凭据，完整日志尾部丢失时，剩余有效前缀仍被当成可信。复现先完成一项并持有有效完整记录，再中断、截去已提交记录，保留文件和空日志，走真实启动 wiring。`JOURNAL_LOST_RECORDED_TAIL {"interrupted":"failed","originallyRecorded":1,"removedFullEntry":true,"terminal":"done","copiedAfterRestart":true,"switched":true}`。G541 要检查点丢失或不可信就停，现有用例只覆盖整体文件被删、行内容被改及未提交半行。关闭条件为能辨认完整已提交记录丢失，同时继续容纳规则许可的末尾未提交半行。

### R04 · 续传跳过整根验证，以路径或阶段记号推断切换完成

**FAIL，REVIEW §1.1/§1.2，520。** `src/server/migration/resume.js:23–41,49–53` 对 current===target 直接更新 switched，对账面 switched 的根直接略过。这两支都绕过真实设备、文件、检查点和库状态复核。

- 中断时图库目标还缺文件，包根尚没开始。保留的 B03 路由 `src/server/library/routes.js:49–55` 仍可把当前根指到该存在的目录。重启后输出 `SWITCH_STRING_WITHOUT_VERIFIED_COMMIT {"interrupted":"failed","oldRouteHttp":200,"targetHadMissingFile":true,"terminal":"done","galleryPhase":"switched","otherRootCopied":true}`。施工申报已说明旧路由暂留，问题在生产续传把该事实当作本迁移作业完成核验的证明。
- 完全经 M3 受控复制，图库切换后包目录复制中断，接着模拟已提交图库盘暂时离线，走生产启动复核，输出 `SWITCHED_ROOT_SKIP {"interrupted":"failed","galleryBefore":"switched","galleryUnavailable":true,"terminal":"done","secondRootCopied":true}`。

两例均属于当前未完作业原授权的根。关闭条件为区分已实际提交与同名配置，经当前身份、存取和检查点核验后再判剩余复制，两端不一致时按 G541 停住。

### R05 · 包根改名与路径归属的既有联动缺段

**FAIL，REVIEW §1.1，518–520。** `G_CURRENT_EFFECTIVE_CLEAN.json:4757–4788` 中 G539/G540/G541 保留两套根的画师目录、相应包文件名和 ID/索引的原联动。`src/server/migration/switch.js:11–18` 的包分支记录新路径，`src/server/library/renamer.js:79–80,96–98,163–181` 的改名执行只取图库根，生产代码中未找到包根上的改名或相应索引消费者。现有改名服务缺包根消费，包目录迁移只保全了原字节和相对布局。

复现先受控迁移包根，随后对真实入库画师执行已有合法改名接口。输出 `PACKAGE_RENAME_AFTER_SWITCH {"terminal":"done","renameOk":true,"galleryRename":true,"packageOldNameStill":true,"packageNewNameExists":false}`。当前 `519-package-linkage.test.js:20–51` 覆盖包复制字节与图库管理路径各自保持，`520-restart-auto-resume.test.js:101–116` 只对图库新根调用改名。关闭条件为在包根切换后以合法改名及冲突案例验收，匹配的包路径和画师关联一起更新且二进制原字节保全。

### R06 · 迁移装配中的无条件启动存在性核查

**FAIL，REVIEW §1.1/§1.3，517、519、520 的离线语义，55 的保留义务用于核对启动职责。** `src/server/wiring/migration-domain.js:26,29–30` 同时承担迁移后复查和普通启动核查。`:30` 即使没有迁移作业也会运行，承接 `library/presence.js:35–45` 延后调度的常规义务。移除迁移职责时，常规启动存在性核查仍应存续，故该调用与模块其余输出不能共灭。

迁移因原盘离线正确转 blocked 后，`src/server/library/presence.js:9–15,19–29` 的同轮普通核查继续把所有不可达文件当作不存在。`src/server/library/download-state.js:3–6` 将 present=0 投影为 deleted。复现 `OFFLINE_STARTUP_PROJECTION {"terminal":"blocked","error":"migration_source_unavailable","originalPresent":1,"afterPresent":0,"stillOwned":1}`。数据行仍在，用户会看到暂时离线的原图变成应补回。`restore/missing.js:6–9` 接受该状态。关闭条件为常规核查在对应启动责任面装配，识别图库根暂时不可访问的整体状态，保持单图真实丢失的存在性核查可运行。

### R07 · 目标/模式更改后仍在当前输入下展示旧核查结果

**FAIL，REVIEW §1.1/§1.2，518。** `src/web/settings/MigrationPanel.vue:30–37,52–59,170–179` 的目标/模式直接改 drafts，报告只按根名显示核查通过，既不呈现 report.target，也没有随输入变化失效的逻辑。打开数据管理，预检目标 A，改成目标 B，当前区仍显示针对 A 的「核验通过」。复现运行 `node D:/tmp/b07-m3/review-migration-ui-probe.mjs`，执行同一 Vue 组件 methods 与模板核对，实际输出 `STALE_CHECK_RESULT {"visibleDraft":"D:\\second-target","reportedTarget":"D:\\first-target","checkPass":true,"viewIdentifiesReportTarget":false,"lookupBoundToDraft":false}`。执行端仍会复核，界面义务是可核实地展示当前目标的检查/风险。关闭条件为显示与请求目标/方式严格对应，含请求在途期间修改表单的情况。

### R08 · 迁移状态加入无消费字段并重复保存切根事实

**FAIL，REVIEW §1.3/§1.4，最高要求 4、5。** `src/server/wiring/migration-domain.js:13,23 → src/server/migration/job.js:34–35,114–118` 的新注入 clock 只写 createdAt。重启授权、状态、日志读取路径均未消费该字段。`src/server/migration/copy.js:15,33 → job.js:52–53 → checkpoint.js:76–81` 将 size 也写入日志，唯一读取日志的业务分支 `resume.js:37–40` 核对 rel/sha256，状态只数记录个数。`job.js:63,125` 与 `resume.js:28` 同时保存 `phase='switched'` 和 `switched=true`，运行分支用 switched（`job.js:70,80–81`、`resume.js:51–53`），返回状态和 `migration-model.js:70–73` 用 phase。同一根是否完成切换有两处表示，保存在同一持久记录。关闭条件为迁移存储与接口只保留有当前消费的事实，一个根切换完成只读写一个权威状态。

本轮 PASS 计门禁与基线核对 1 项（含 M3-2 归属快照记录层 WARNING），FAIL 按阻断根因计 8 项。所有 6 项已取证。浏览器渲染、实际跨盘断电/拔盘未在本次审核执行。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M3_BUILD_REVIEW_SECOND_R1: PASS 1 / FAIL 8
