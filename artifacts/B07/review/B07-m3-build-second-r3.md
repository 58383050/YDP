SECOND_REVIEW_FULL: FAIL/2

# B07 M3 施工全量复审 r3

## 派单越界检查

派单越界检查：无

派单逐项给出复验对象及证据入口，范围与 B07 八个 seq 一致。`node tools/check-dispatch.mjs --strict D:/tmp/b07-m3/dispatch-codex-r3.md` 退出 0，输出 `five-lines=11`、`scope BATCH=B07 SEQ=37,55,59,503,517,518,519,520 MUTATE=1 条`、`method-words=0`。仓库写入范围以 §0 的唯一报告路径为准。

## R3-1 锁定问题池复验

独立运行 `node D:/tmp/b07-m3/r2-additional-probes.mjs` 与 `node D:/tmp/b07-m3/r2-ui-http-probe.mjs`，均退出 0，日志为同目录的 `r3-filesystem-probes.log` 和 `r3-http-probe.log`。对照探针输出的业务状态判定。

| 锁定项 | 前轮反例关闭情况 | 当轮实现及正例 |
|---|---|---|
| F01 无源目标内联接 | `MANUAL_TARGET_JUNCTION` → `preflightOk=false, terminal=migration_index_mismatch, switched=false` | `src/server/migration/tree.js:26–34` 逐级 lstat，`preflight.js:47–61` 对画师目录和文件都采用该结果。目标内联接到未选包根、库外路径的两个新用例通过，已有真实目标正例通过。 |
| F02 启动先复核全部根 | `COMMITTED_BYTES_CHANGED` → `blocked / migration_state_inconsistent, remainingPackageFileCopied=false`。 `PENDING_MANUAL_PRECHECK_ORDER` → `blocked / migration_conflict, galleryCopiedAfterRestart=false, gallerySwitched=false` | `src/server/migration/resume.js:41–53,59–66` 已切换复制根核对日志字节，未切换根执行对应模式预检。真实提交后未记账、复制与待手动根均通过后继续执行的正例通过。 |
| F03 旧源的结果失效 | `SOURCE_CHANGED_REAL_HTTP` → `sourceChangeSucceeded=true, shownOldSource=false, uiShowsPass=false`，新源重查仍正确报告冲突 | `src/web/settings/MigrationPanel.vue:126–127` 把当前源交给 `migration-model.js:64–69`，按该根的报告源判定。新源结果和旧响应迟到的正式用例通过。 |

补充复跑的 package rename/merge 数据库提交失败探针也返回两根文件和记录均已恢复。上表确认四个具名反例的修复效果。同一调用链的补充反例判定见 R3-4。

## R3-2 定向测试与跨层回归

Node v24.21.0 使用 `D:/tmp/b07-m3` 作为临时目录，以下命令退出 0，实际 **192 pass / 0 fail / 0 skip**。完整日志 `D:/tmp/b07-m3/r3-targeted-tap.txt`。

```powershell
node --test --test-concurrency=1 'tests/unit/migration/*.test.js' 'tests/integration/migration/*.test.js' 'tests/unit/restore/*.test.js' 'tests/integration/restore/*.test.js' 'tests/unit/cover/*.test.js' 'tests/integration/cover/*.test.js' 'tests/integration/library/*.test.js' 'tests/unit/platform/m7-negatives.test.js'
```

对照 r2 独立快照，源代码改动为下列五个模块。按实际导出和直接消费方核对共灭与公开面。

| 模块 | 消费方与职责 |
|---|---|
| `migration/tree.js` | walkTree、compareFile、diffTree、sha256File 分别供预检、复制和复核读取盘上事实，新导出的 entryWithin 由 `preflight.js:52,55` 生产调用。移除迁移目录及文件事实读取，五个输出一起失效。 |
| `migration/preflight.js` | createPreflight.check 供路由、作业和启动复核调用。identityOf、rootPathOf 分别支撑作业签发及设备与配置复核，消费方为 job、resume、switch。移除迁移预检和识别输入，两类输出都失效。 |
| `migration/resume.js` | 唯一工厂供 `wiring/migration-domain.js:28` 启动调用，经 checkpoint、path-config 与 preflight 的公开接口核查，返回结果供作业继续。移除启动续传，工厂及其内部结果一起失效。 |
| `MigrationPanel.vue` / `migration-model.js` | 数据管理页挂载面板，组件的计算属性与模板消费现有常量、标签、请求与结果函数。只调整 currentChecks 的输入与调用，模板用计算结果渲染有效报告和失效反馈。移除迁移页，这组展示与请求函数一并失效。 |

迁移依赖方向仍为本域和库域公开方法，库域无回指，服务端无前端依赖。本轮无新增 `extends`、模块级可变状态或仅测试读取的导出。归属快照的 15 条状态登记保持一致，变动里的局部 Set、Map 只在一次复核内读写，Vue 草稿和报告属组件实例状态。

补充探针经过真实预检 HTTP 路由，验证目标画师目录被普通文件占位会返回 `HTTP 200, ok=false, risks=[migration_index_mismatch]`。该反例仍被预检拒绝。新发现的两项业务缺口见 R3-4。

## R3-3 候选与门禁

按 M2 基线的键空间独立重算 `src/**`、`tests/**` 与 B07 fill 的全字节哈希。基线 1034 → 当前 1069，未变 1016，新增 35，修改 18，删除 0。与 `baseline-delta.json` 的路径及前后 SHA-256 全部相等。`node D:/tmp/b05-fp.cjs` → `FILE=1068 BYTES=75256 SHA=6c3a9476030f54457747544209b8321f64ef0e80c12c40d2282321770c6d1fdb`。按钩子后缀扫描 `CODE_COUNT=0`，`src/server/main.js=19472 B`。

| 命令 | 独立实跑末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B07` | `PASS BATCH-TABLE B07`，52/52，账面 51 已实现 / 1 不涉及 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1669` |

四条均退出 0。重生成 `node tools/export-contract.mjs --seqs 37,55,59,503,517,518,519,520 --out D:/tmp/b07-m3/r3-contract-snapshot.json`，输出 `modules=394 seq=166/8 missing=0 state=15`，与送审快照同字节，SHA-256 `f6a0fa9127ee6d71294a4933ab6f2c25e89099abe3faa3f7c95cf401debe026d`。

8 行 fill、rule-table、rows CSV 的 ID、位置、计划、证据、状态均一致，fill 与 CSV 的依赖字段对齐。30 个 loc 已回读，其中 519 预检入口 `:64`、520 恢复入口 `:23` 均是当轮签名。

## R3-4 根因归并

**2 个阻断根因。** F01 已闭合。F02 和 F03 的具名旧例均通过，同一调用链仍各有一条实锤反例。复现命令为 `node D:/tmp/b07-m3/r3-linked-probes.mjs`，日志为 `D:/tmp/b07-m3/r3-linked-probes.log`。探针通过表示采到输出，各项业务判定以下列结果为准。

### F02 · 已切换手动根的文件变化未参与整次作业复核

**FAIL，REVIEW §1.1，seq 520 / G-CAND-541。** `src/server/migration/job.js:39–64` 允许一次授权两根各用各的模式。手动根通过源/目标文件对照后切换，其检查点为空，符合当前数据结构。重启时 `src/server/migration/resume.js:25–33,41–45` 对已切换根只校验当前根、设备和日志条目。手动根调用同样的字节校验，却没有条目可供比对。随后 `resume.js:59–66 → job.js:77–86` 继续另一根。施工申报亦在 §9 记录了这条分支。

真实临时库中，图库以手动方式切换，包根复制第一项后中断。启动前，图库目标的一件文件内容与仍可访问的原图库不同。实测 `COMMITTED_MANUAL_BYTES_CHANGED {"phase":"switched","manualCheckpoints":0,"packageCheckpoints":1,"oldAgreedWithSource":true,"changedSinceCheck":true,"missingBefore":true,"result":"done","copiedAfterRestart":true,"packageSwitched":true}`（节录）。包根写入第二项并完成切换。G541 要原授权作业先复核已验证文件，确认无不明变化才续传。关闭条件为手动先切换、复制后续传的组合也能发现已验证内容不符，并在复制其余待处理文件前停住。现有纯复制、待手动和真实提交未记账正例须继续成立。

### F03 · 预检结果未绑定另一个参与检查的当前根

**FAIL，REVIEW §1.1/§1.2，seq 518 / G-CAND-539。** `src/server/migration/preflight.js:78–85` 的路径结果取决于图库与包目录两者。保存包目录走 `src/web/settings/MigrationPanel.vue:149–154,171–176` 重新读取现行配置，`migration-model.js:64–69` 只比对当前报告对应的源及目标草稿。另一根变化时，原报告仍通过筛选，由 `MigrationPanel.vue:53–59` 显示通过。

用真实组件方法和生产 HTTP 路由验证，先检查图库目标 A，随后在同一页面把 A 保存为当前包目录。图库源、目标输入和模式保持原值，当前配置已使 A 无法作为迁移目标。实际 `OTHER_ROOT_CHANGED_REAL_HTTP {"packageConfiguredAsTarget":true,"gallerySourceUnchanged":true,"oldPass":true,"uiShowsPass":true,"freshPass":false,"freshRisk":"migration_target_inside_source"}`。开始迁移仍会做新预检，当前页面的旧核验结果已经失真。关闭条件为预检依赖的根配置变化时旧结果失效，迟到响应同样按完整配置判断，重新核验后正确显示冲突。

按 `REVIEW.md §4.1` 的同根归并口径，F02 从 r1 R04 延续、F03 从 r1 R07 延续，本轮仍各有未闭分支。连续三轮的锁定结果适用同根止损条款。处置边界按整次作业的复核数据与报告所依赖的根配置核对。

PASS 计 R3-2 的定向测试与结构核查、R3-3 的候选和门禁核对共 2 项。FAIL 按上述 2 个根因计。界面取证使用真实组件方法与 HTTP 夹具，浏览器渲染、实体拔盘和断电未经验证。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M3_BUILD_REVIEW_SECOND_R3: PASS 2 / FAIL 2
