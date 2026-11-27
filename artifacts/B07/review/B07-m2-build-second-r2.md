SECOND_REVIEW_FULL: 审核中

# B07 M2 施工全量复审 r2

## 0 派单越界检查

派单越界检查：无

逐查了施工步骤、预下结论、引用的效力和范围块。第 2 节为复验条件，原始证据与施工申报各有用途。24 条 B07 seq 为审核范围，795 与 820 为联动。本轮以 r1 的 R1—R9 和整改直接消费端为问题池，按 REVIEW.md §1—§4 取证。

## 1 九项根因复验

业务探针 `node D:/tmp/b07-m2/audit-domain-r1.mjs` 复跑原始样本。补充探针 `node D:/tmp/b07-m2/audit-domain-r2.mjs` 走生产备份/导入装配、SQLite 真库和组件脚本。九项均独立取证，原样本修复与扩展反证分别记录。

| r1 根因 | 复验结果与锚点 |
|---|---|
| R1 同名身份 | **闭环**。 `src/server/import/identities.js:3–13` 以平台账号键关联。原探针 `DISTINCT_ACCOUNTS_SAME_NAME` 成功，P 101/202 的 artist_id 为 1/2，预览新增 1、合并 0。 `tests/integration/import/779-r1-roundtrip.test.js:21–34` 通过。 |
| R2 版本归属 | **原样本通过，整改引入同类回归，仍阻断**。 `src/server/import/tables.js:34–38` 和 `merge.js:43–50` 让两条无键/无尺寸源版本各有 ID。原探针 `VERSION_ROUNDTRIP` 保留 10/20 两版，旧/新文件各指向 1/2。正式用例 `779-r1-roundtrip.test.js:36–58` 亦通过。同一有效备份再次导入时，已有文件被误报冲突，见 §5。 |
| R3 抓取轮引用 | **已结原样本通过，同一引用缺失仍可达，仍阻断**。 `src/server/backup/format.js:54–58,92–107` 让已结但无新增作品的关联轮进入归档。原探针 `NO_NEW_WORKS_ROUND` 显示 check OK、无冲突、done。 `779-r1-roundtrip.test.js:60–73` 真库回读相似轮连到对应抓取轮。正常在途手动备份仍可形成同类悬挂引用，见 §5。 |
| R4 失败快照保留 | **闭环**。 `src/server/wiring/import-domain.js:21–31` 在快照校验后且合并前调用 retention。独立样本七次均为 `failed/import_conflict`，最终 5 个文件且 5 个可校验，daily 保留。 `tests/integration/import/766-retention.test.js:11–46` 的成功/失败两路均通过。 |
| R5 排队预览校验 | **闭环**。 `src/server/import/queue.js:10,20–28,42–53,64–73` 在确认和归零执行前共用比较。原 SQLite 探针 `STALE_AFTER_QUEUE` 从 queued 转 failed/preview_stale。 `tests/unit/import/791-stale-preview.test.js:5–29` 同时验证确认前 409、归零变化零快照零合并、门控释放且恢复后台。 |
| R6 seq 820 | **闭环**。 `tests/unit/platform/m7-negatives.test.js:105–164` 纳入实际 `/api/import/`。独立串跑 820 通过，`ImportPanel.vue:76–78,88–91` 挂载只读 status，写动作从用户操作进入。 |
| R7 预览来源可见 | **闭环**。 `queue.js:12–17,84–87` 状态提供实际预览文件，`ImportPanel.vue:15–17,35–39,85–86` 展示并防误确认。独立组件/真实路由夹具输出 `R7_COMPONENT_ROUTE` 的 initiallyNamed、blocked、failedHeld、canConfirm 均为 true，最终 done 且只导入 Backup B artist。`770-confirm-view.test.js`、`790-replace-preview.test.js` 通过。 |
| R8 目标定位共灭 | **闭环**。 `src/server/backup/target.js:5–17` 独立供备份 HTTP 与导入组合根。 `tests/unit/import/789-preview-contract.test.js:8–10` 通过，调用图见 §4。 |
| R9 不可达固定表检查 | **闭环**。 `src/server/import/plan.js:56–68` 校验备份后直接加载固定集合与试算，运行分支中无 `import_table_unhandled`。 `789-preview-contract.test.js:12–15` 校验固定表集的对应关系（唯一排除本机 library_config）。 |

## 2 定向测试与消费端回归

独立执行 `node --test --test-concurrency=1 --test-reporter=spec "tests/unit/import/*.test.js" "tests/integration/import/*.test.js" "tests/unit/backup/*.test.js" "tests/integration/backup/*.test.js" tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js tests/integration/restore/795-missing-list.test.js`。结果 93 pass、0 fail、0 skip。导入与备份四组共 80 项，m7/lifecycle/795 分别 8/3/2 项。

变动与未改动消费端联动：版本文件映射通过已新增的两版本往返，也通过既有 795 缺失清单与旧版存在记录。重复导入跨 `merge.js` 与未改动的 `files.js` 抛出真实误冲突。归档关联通过已结样本，但在途备份跨 `format.js`、相似度和导入读端留下悬挂引用。两条反证见 §5。路由目标定位变动经既有备份校验、比较、恢复与预览实跑，退出保护的队列变动经 1071 与既有生命周期覆盖。 

施工 `r1-full.log` 记录 1897 pass / 7 fail / 1 skip，包括 scope-gate、720、721、736。按本次派单只独立实跑上述定向集合与探针，全仓结果只作为施工记录回读，未将其宣布转绿。

## 3 候选与门禁

基线逐路径 SHA-256 实算 `980 → 1029`，同字节 958、新增 49、修改 22、删除 0。路径集合和前后散列与 `artifacts/B07/m2/baseline-delta.json` 完全一致。统计含基线中的两份 fill 路径，B06 fill 当前匹配基线，B07 fill 已变更。与 r1 指纹口径相比，新增三件（目标解析、779 往返和 789 契约用例），基线变更集合新增 backup/format.js 与 820 用例。其余整改触及已处于差异集合的文件，见 §1、§4 的源和用例锚点。

- `node D:/tmp/b05-fp.cjs` → `FILE=1027 BYTES=72230 SHA=6ced1b55225207b4f669f7762aea03028dc5fe89b1377117d3245732c3d1e09a`。BYTES 为指纹清单大小。
- 代码后缀体积重算 `CODE_COUNT=0 MAIN=19460`，主文件在 19500 B 内。
- `node tools/export-contract.mjs --out D:/tmp/b07-m2/audit-contract-r2.json --seqs 763,764,765,766,770,771,775,776,777,778,779,783,784,785,786,787,788,789,790,791,792,793,794,1071` → `modules=376 seq=158/24 missing=0 state=12`。与施工快照 SHA-256 均为 `81bbc3d43f3e4215e5a9a289cc0c89548806cf2baa6f81a04fc5847cf6c6fe99`。
- 四校验器独立实跑均 exit=0。末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1614`。
- 三账的 24 条 id、loc、plan、ev、status 无差异，fill/CSV 依赖一致，loc 所引用行、证据文件均可读。788 保持不涉及，766/771 的转入项和 795 跨批联动归属沿用 r1 范围。

## 4 模块化与公开面

- **单一职责和依赖**。`src/server/backup/target.js:5–17` 的唯一导出给出安全检查后的备份文件路径。移除该职责，`backup/routes.js:60,68–69,79` 与 `wiring/import-domain.js:18` 均失去输入。去掉备份 HTTP 端点时，导入仍能从 target 取路径，R8 的职责已解除耦合。backup 无反向 import import，导入未新增访问跨域私有字段。
- **其余整改面共灭**。 `backup/format.js:84–142` 的改动属于受管备份的内容投影，生成器 `backup/create.js:94–101`、日备 `backup/daily.js:150` 和导入计划/摘要共用。队列的重验和文件状态仍归请求生命周期，由路由、组合根与状态消费者使用。identities 两个出口由 tables 用于保留同一画师的身份；tables 由 plan/merge 联合消费，预览与执行仍调同一 merge，版本匹配只有 tables 的 matchWhen 条件。前端两个模型出口服务 ImportPanel 控件/标签。缺陷是 §5 的业务语义与跨层消费错误。
- **组合、状态与真实消费**。本轮生产改动零新增 `extends`，构造和跨域接线仍采用函数及 DTO。快照中 `queue.js:4` 的 request/running/closing 只由队列读写，`wiring/import-domain.js:12–15` 的 timer/workers 只经 wake/shutdown、registerWorker、活动查询和 resume 使用，`ImportPanel.vue:69–81` 为 Vue 实例状态。无新增未登记模块级可变状态。回读目标解析、备份路由、受管选择/摘要、计划、合并、身份、队列、前端模型及装配导出，均有生产调用。R9 原不可达分支删除。

## 5 根因归并

**2 个阻断，锁定池其余 7 项闭环。** 下列两个反证来自 `node D:/tmp/b07-m2/audit-domain-r2.mjs`，使用隔离 SQLite、正常生成的备份和生产预览/确认路由。

### R2 版本归属仍有回归，重复导入自产备份误报冲突

适用 REVIEW.md §1.1、§1.2，seq 779 / B06 795。 `src/server/import/tables.js:34–38` 在内容键和分辨率均缺失时一律不匹配已存在版本。 `src/server/import/merge.js:43–50` 分配新版本 ID；同一图库文件由 `tables.js:84–87` 命中既有路径后进入 `src/server/import/files.js:13–19`，因为旧版 ID 与本次新配 ID 不同而抛 `import_conflict`。无须两版、改名、路径变动或外部修改。生产 Y 准入一版无键/无尺寸作品，关联一条正式文件记录，使用同一份已校验的逻辑备份连续两次走 prepare → confirm → status。实际输出：

```text
R2_REIMPORT_IDENTICAL_BACKUP {"validBackup":true,"rounds":[{"state":"done","preview":[],"current":1},{"state":"failed","error":"import_conflict","badRecord":{"table":"local_file","key":1},"preview":[{"table":"local_file","key":1,"reason":"import_conflict"}],"current":1}]}
```

这一结果保留了回滚，却给完全相同的记录制造伪冲突。整改必须同时满足已证明为不同的源版本独立，以及已有同一份备份的映射可再次合并。

### R3 引用闭包仍缺失，普通在途备份无法导入

适用 REVIEW.md §1.1、§1.2，seq 779/792 / B06 795。 `src/server/backup/format.js:54–58,92–107,114–115` 的新选择集仅收 closed 抓取轮，仍原样选全部 `similarity_round`。`src/server/backup/routes.js:20–25` 的普通手动入口直接调用生成器，可在后台任务执行中使用。`src/server/wiring/similarity.js:64` 和 `src/server/crawl/round-read-repository.js:13–18` 把最新任务轮传给 `src/server/similarity/runner.js:155–166` 开相似轮，最新任务轮允许 running。当前正常生成的备份保留了相似轮的引用，但未收它的父行。 `src/server/import/tables.js:57` 要求 remap，`src/server/import/merge.js:17–20,39–40` 以缺行拒绝整份备份。实际输出：

```text
R3_ACTIVE_CRAWL_BACKUP {"validBackup":true,"exported":{"crawlRoundCount":0,"similarityRound":{"related_round_id":1},"tasks":0},"conflicts":[{"table":"similarity_round","key":1,"reason":"Missing crawl_round reference 1"}],"state":"failed","error":"import_bad_record","sourceStillRunning":"running"}
```

探针保留正在执行的抓取且备份未复制临时任务，受管数据关联仍须闭合。已结轮样本的通过范围见 §1。

R2-3 与 R2-4 通过。R2-1 和 R2-2 共用以上两条真实阻断。R2-5 已逐项归并。补跑 721/736 定向串行两项均通过，施工全仓门禁红项见 §2。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审
