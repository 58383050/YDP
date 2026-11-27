SECOND_REVIEW_FULL: FAIL/3

# B07 M3 施工全量复审 r2

## 派单越界检查

派单越界检查：无

正文给出锁定根因、回归边界与验证断言。方案证据及前轮结论仍由独立复验确认。B07、8 个 seq 和审核目录归属相符，写入范围以 §0 为准。`node tools/check-dispatch.mjs --strict D:/tmp/b07-m3/dispatch-codex-r2.md` 三项 PASS，`five-lines=11`、`scope BATCH=B07 SEQ=37,55,59,503,517,518,519,520 MUTATE=1 条`、`method-words=0`。

## R2-1 锁定根因复验

已按 r1 同一问题池回读对应实现，并核对正式用例。独立运行两个 r1 探针，输出存 `D:/tmp/b07-m3/r2-r1-probes.log` 和 `r2-r1-ui-probe.log`。旧文件探针将 R01 的新 409 当作异常，脚本 8 pass / 1 fail。旧界面探针仍读已移除的 `vm.reports[0]`，因此用当前组件的 `check`、`validChecks` 和 `savePackageRoot` 重取证。正式定向用例整体实跑见 R2-2。

| r1 根因 | 复验结果 | 独立证据 |
|---|---|---|
| R01 物理根重叠 | 原例关闭，内部联接在无源手动分支仍可绕过，R01/R02 合并 1 个根因 | `library/path-config.js:12–35` 解析实体位置；旧探针走 `migration/job.js:111` 拒绝复制，409 `migration_target_inside_source`。`519-root-alias-and-index-type` 覆盖目标及其缺失子路径、双目标、配置联接和有源目标内联接。源已搬走的内部联接见 F01。 |
| R02 手动核验文件与索引 | 目录占文件位的原例关闭，内部联接命中库外目录仍放行，见 F01 | `migration/preflight.js:35–59` 两种索引都用 `isFile`。原探针 `INDEX_FOLDER` 输出 `preflight=false, error=migration_index_mismatch, switched=false`，空目录未切根。 |
| R03 完整检查点尾部丢失 | 关闭 | `migration/checkpoint.js:22–42,82–88` 作业记录带已提交行数及链尾；`JOURNAL_LOST_RECORDED_TAIL` 输出 `terminal=blocked, copiedAfterRestart=false, switched=false`。`520-restart-auto-resume` 半行仍续传，完整记录尾部截断和已提交记录缺换行均 blocked。 |
| R04 续传跳过根复核 | 未关闭，见 F02 | r1 的两个路径已闭合。旧切根路由产生目标同名路径时 `terminal=blocked, otherRootCopied=false`；已切换图库离线时 `terminal=blocked, secondRootCopied=false`。`520-switch-state-resume` 中真正提交后未记账的路径通过。已确认切换根的字节校验和待手动核验根的执行顺序仍有缺口。 |
| R05 包根改名、合并和回退 | 关闭 | r1 探针输出 `renameOk=true, galleryRename=true, packageOldNameStill=false, packageNewNameExists=true`。七个 `519-package-rename-link` 用例通过，覆盖保字节、冲突/离线、合并和闸门。独立 rename 与 merge 探针在两根文件实际移动后注入 DB 提交失败，两次均 `ok=false, galleryRestored=true, packageRestored=true, rowsRestored=true`。分别走 `renamer.js:81–110,249–284` 共用回退。 |
| R06 启动存在性核查 | 关闭 | 普通启动从 `main.js:391` 经 `library/routes.js:37–38` 调度。迁移 wiring 仅留切换后核查（`:25`）。旧探针确认迁移在图库盘离线时转 blocked。正式 `517-offline-startup-presence` 另显式运行启动核查，确认投影保持 downloaded，原盘恢复后真实丢失的文件仍标 deleted。 |
| R07 前端核验结果是否对应当前路径 | 目标/模式原例关闭，当前源重新配置时仍显示旧结果，见 F03 | 新组件探针和 `518-stale-check-result` 确认改目标、改模式、请求在途改目标后三者均 0 条有效结果，模板明示 `report.target` 及方式。保存新源仍显示旧源的证据见 F03。 |
| R08 无读者与重复字段 | 关闭 | `migration/job.js:34–35,116–128` 与 `wiring/migration-domain.js:13–25` 无 createdAt/clock；`copy.js:15,33` 日志只传 rel/hash；`520-switch-state-resume` 实读持久 JSON 及 JSONL，根完成只由 phase 表示。journal.count/tail 均由载入验证消费。 |

两根实际改名和失败回退、源目录离线、跨层路径配置的反证以当前代码运行。真实拔盘、断电和浏览器渲染未实测。

## R2-2 定向测试与跨层回归

本席使用 Node v24.21.0，临时文件位于 `D:/tmp/b07-m3`。下列命令退出 0，实际 **186 pass / 0 fail / 0 skip**，原始输出 `D:/tmp/b07-m3/r2-targeted-tap.txt`。

```powershell
node --test --test-concurrency=1 'tests/unit/migration/*.test.js' 'tests/integration/migration/*.test.js' 'tests/unit/restore/*.test.js' 'tests/integration/restore/*.test.js' 'tests/unit/cover/*.test.js' 'tests/integration/cover/*.test.js' 'tests/integration/library/*.test.js' 'tests/unit/platform/m7-negatives.test.js'
```

迁移、补回 795/799/809、封面、库域切换/改名以及平台负向用例均在本次运行内。另沿问题池补测跨根及界面消费路径，新增反例见 R2-5。

## R2-3 候选与门禁

独立枚举 `src/**`、`tests/**` 与 B07 fill，逐个重算 SHA-256，和 `baseline-delta.json` 的路径集合及每项哈希完全一致。基线 1034 → 候选 1066，未变 1016，新增 32，修改 18，删除 0。`node D:/tmp/b05-fp.cjs` → `FILE=1065 BYTES=74983 SHA=a80b9fa93cef831b5b3aed5865411bd32987043cb138d38888b7775c6613d1ca`。按钩子后缀扫描 `CODE_COUNT=0`，`src/server/main.js=19472 B`。

| 命令 | 实际末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B07` | `PASS BATCH-TABLE B07`，52/52，账面 51 已实现 / 1 不涉及 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1669` |

四条校验器均退出 0。重新生成归属快照（`node tools/export-contract.mjs --seqs 37,55,59,503,517,518,519,520 --out D:/tmp/b07-m3/r2-contract-snapshot.json`）与送审件字节一致，`modules=394 seq=166/8 missing=0 state=15`，SHA-256 `9d4031822c70f9630fc7587acb45910eb893dca355eee5196179f2487b866c68`。

逐行核了 8 个 seq 的 fill、rule-table、rows CSV，`id/loc/plan/ev/status` 差异均 0，fill 与 CSV 的 `depends` 也一致。30 个 loc 指针均回读为当前相应入口与实现位置。账面统计与门禁结论以各工具的核对范围为准，未闭义务段见 R2-5。

## R2-4 模块化与公开面

与 r1 独立快照比较，回读 17 个受本轮影响的源模块、公开方法及直接调用方。以下按各自负责的问题核对共灭。

| 改动模块 | 消费与职责核对 |
|---|---|
| `library/rename-plan.js` | `groupsOf/groupDir/filePlan/planSource` 全由 `renamer.js:10,65–79,223–245` 的改名、合并规划消费。移除图库文件名规划，四个输出一起失效。 |
| `library/package-link.js` | 唯一导出 `planPackageLink` 及返回的 moves/sourceDirs/prepare/finish/discard 都由 `renamer.js:81–111,249–292` 消费，用于包目录联动计划及临时目录生命周期。移除包根联动，整面失效。实际文件移动及回退沿用既有 `moveAll/undoMoves`。 |
| `library/renamer.js` | 前台改名、合并、后台有界重试及关联任务清理仍服务改名同一问题。新包根计划在同一动作中消费，库索引仍由原事务更新。 |
| `library/path-config.js` | `existingAncestor/pathsOverlap/isDirectory/isWritableDirectory` 的新增边均是路径核验，供预检与配置；`PACKAGE_HOLD` 被 gate 和 `migration/switch.js:7` 消费，`packageRoot()` 由 preflight、改名与合并消费，`gate.assertRenameAllowed` 由三个改名写入口调用。均以库配置及其保存边界的公开面消费。 |
| `library/presence.js` / `library/routes.js` / `main.js` | `isFile` 用在原图存在性核查和迁移登记文件核验，`createPresence` 为事实核查入口。`verifyAtStartup` 由 main 的启动链消费，新增包装属于库服务装配。普通启动核查现可脱离迁移存在。 |
| `migration/preflight.js` / `tree.js` / `copy.js` | 预检的 check、identityOf、rootPathOf 由作业、续传、切根产生校验依据。tree 的 walkTree/compareFile/diffTree/sha256File 由预检、复制、续传消费。移除目录核验数据或复制，各自对应出口失效。F01 是两种预检分支核验范围不同。 |
| `migration/checkpoint.js` / `job.js` | 持久化方法只由作业与恢复执行消费，新增内层 journal 字段在检查点读写时闭合。job 的 start/status、run、busyCount 分别供 HTTP、启动恢复和导入，`assertChecked` 由 job/resume 共用。 |
| `migration/switch.js` / `resume.js` / `wiring/migration-domain.js` | switch 的 hold/release/apply 只供作业执行；resume 的工厂由启动装配创建；wiring 对接生效路由、受影响的保存者和启动恢复。三处输出各随对应职责消失。 |
| `MigrationPanel.vue` / `migration-model.js` | 面板仍由数据管理页装配。新增 currentChecks/modeLabel 分别在组件计算属性与模板实际消费，其他导出继续服务该面板的数据和展示。面板移除后该模型输出一起失效。F03 属数据有效性。 |

导出与 import 边未发现本轮新增的仅测试调用函数、深引用私有字段或 `extends`。库域不依赖 migration，migration 不依赖 web，装配调用仍经公开服务方法。快照的 `migration-job`（checkpoint 实例封闭 job/entries/chain/trusted）、`migration-running`（作业内 active，外经 busyCount）、`migration-savers`（注册、排空及恢复回调）与读写方相符，未新增全局可变状态。包联动的 created 仅在单次计划闭包内，界面草稿是组件实例状态。

## R2-5 根因归并

**3 个阻断根因。** F01 归并 R01/R02 的两个症状，F02 归并 R04 的两个绕过分支，F03 归入 R07 的结果有效性。均在本轮改动及其直接消费端内。

### F01 · 无源手动核验按链接指向的文件建立图库归属（R01/R02）

**FAIL，REVIEW §1.1，seq 519 / G-CAND-540。** `src/server/migration/preflight.js:47–59,115–124` 在用户已移走源根时走索引核验。画师目录和相对路径文件分别经 `src/server/library/path-config.js:39–46`、`src/server/library/presence.js:11–16` 的 stat 判定，两者会跟随中间目录联接。顶层目录的实体重叠已拦，内部登记路径没有核实仍在所选目标实体内。`preflight.js:97–107` 有源分支经 tree.lstat 拒绝同类联接，无源分支不会执行该检查。

运行 `node D:/tmp/b07-m3/r2-additional-probes.mjs`。原图库目录已经移走，目标根和包根各自独立。目标的画师子目录是指向未选包根内画师目录的 Windows junction，后者有与管理记录字节一致的文件。实际 `MANUAL_TARGET_JUNCTION {"preflightOk":true,"risks":[],"terminal":"done","switched":true,"indexResolvesToPackageRoot":true}`。整库切换指向了借用另一根文件的目录，真实目标路径和两根独立性未成立。关闭证据需覆盖有源与无源的目标索引，真实登记路径落在所选根，库外文件不能为切根提供证据。

### F02 · 启动复核未核完所有相关根就开始续传（R04）

**FAIL，REVIEW §1.1，seq 520 / G-CAND-541。** `src/server/migration/resume.js:40–45` 对持久阶段为 switched 的根在确认当前路径、目录存在和设备身份后直接返回，略过刚验证的文件。`:48–54` 对待处理手动根也在实体身份通过后提前返回，略过预检。随后 `resume.js:57–67 → job.js:77–86` 开始逐根执行。`job.js:56–64` 要到该手动根实际执行时才核验其内容。

同一探针脚本复现两个可达路径。

- `COMMITTED_BYTES_CHANGED`。图库已切换，包目录复制中断且有一条检查点。重启前已验证图库文件变为不同字节，目录及盘符不变。输出 `galleryPhase=switched, changedTargetBytes=true, beforePackageCopied=1, result=done, remainingPackageFileCopied=true`。
- `PENDING_MANUAL_PRECHECK_ORDER`。图库走复制，包目录是同一用户已授权作业中的手动切换，首次预检通过。图库复制中断后，用户准备的包目标出现同名不同内容。重启输出 `packagePhase=pending, galleryCopiedBeforeRestart=false, result=blocked, code=migration_conflict, galleryCopiedAfterRestart=true, gallerySwitched=true`。终态虽阻断，另一根已实写并切换。

G541 要先复核已验证文件和原授权任务各根，确认无冲突或不明变化后才续传。关闭证据为上述两个反例均在任何续传复制前 blocked，保留已验证的文件和现有配置，并继续通过真实切换已提交而状态未落盘的正例。

### F03 · 保存新的包源目录后仍展示旧源核验通过（R07）

**FAIL，REVIEW §1.1/§1.2，seq 518 / G-CAND-539。** `src/web/settings/MigrationPanel.vue:53–59,126–127,149–176,181–189` 显示当前包目录，允许保存另一包源并刷新配置。保存后，`src/web/settings/migration-model.js:63–67` 只按勾选、请求目标与方式筛选报告，忽略其中的 source，旧报告仍显示「核验通过」。这与同屏当前真实路径和核查结果对应的义务冲突。

运行 `node D:/tmp/b07-m3/r2-ui-http-probe.mjs`，用真实组件 methods 和 computed 驱动本地夹具中的生产 HTTP 路由。针对包源 A 预检通过，保存包源 B，目标输入与方式保留。输出 `SOURCE_CHANGED_REAL_HTTP {"sourceChangeSucceeded":true,"shownOldSource":true,"uiShowsPass":true,"freshSourceMatches":true,"freshPreflightPass":false,"currentRisk":"migration_conflict"}`。执行端会重新核验并拒绝冲突。关闭证据为改当前源后旧报告即时失效，旧源请求迟到也无法盖过新的实况，原目标与方式变化保护继续生效。

PASS 计 R2-2 定向测试、R2-3 候选与门禁、R2-4 模块化与公开面三项，FAIL 按三个阻断根因计。R2-5 已完成归并。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M3_BUILD_REVIEW_SECOND_R2: PASS 3 / FAIL 3
