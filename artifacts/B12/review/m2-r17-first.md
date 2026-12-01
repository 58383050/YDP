M2_R17_FIRST: PASS

# B12 M2 r17 一审增量（r16 六条收尾 + 死分支）

## 0. 范围与取证口径

- 判据：派单开头「项目最高要求（五项原文照抄）」；按 `REVIEW.md` 只对 r15 二审 F-01～F-06、死分支与联动回归出结论。
- 上轮基线：`artifacts/B12/review/m2-r15-second.md` 末行 `M2_R15_SECOND_END: closed=2/4 fail=6 warn=4`。
- 本轮候选：`artifacts/B12/m2-832-matrix-r17.md` 末行 `seq=2/2 gate=PASS`；工作区含 r16 半改收尾，按当前实际代码与用例审核。
- 独立日志目录：`D:/tmp/b12-m2-r17-first-f863c7ced3764171854e7c492a74e52a/`，含 `focused.tap`、`b12-all.tap`、`node-full.tap`、`gates.tap`、`unit-b12.tap`、`integration-b12.tap`、`contract.json` 与三个独立探针。
- 派单机检：`node tools/check-dispatch.mjs artifacts/review-dispatch/B12-m2-r17-first.md` → `OK ... (11 lines)`。
- 只写本报告；未改源码、用例、账目或其他 artifacts；未提交。

## 1. 六条与死分支判定

| 项 | 判定 | 独立证据 |
|---|---|---|
| F-01 mkdir 原始错误 | 闭合 | 代码 `src/server/library/rename-undo.js:28-48` 在 try 前计算 `existedAsDirectory`，catch 只有该前提且 `EEXIST` 才折叠；独立探针 `EPERM/ENOTEMPTY/ENOTDIR` 均 `sameError=true`、操作日志为空；另有独立探针在操作前已存在目录且 `EEXIST` 时得到 `[{"from":"","to":"/existing","kind":"noop"}]`。 |
| F-03 未登记源目录内容 | 闭合 | `rename-undo.js:49-80` 将 `rmdir-target` 与 `rmdir-source` 分流，后者对 `ENOTEMPTY/EEXIST` 用 `readdirSync` 复核，非空保留且不记日志；`tests/unit/b12/832-rmdir-source-target.test.mjs:12,36` 两条真实 fs 用例覆盖多层未登记目录与孤立 `.rot`，均确认改名成功、库 `rel_path=After`、残留内容仍在；`832-rmdir-outcome.test.mjs:83` 确认自建目标侧仍抛。 |
| F-02 UndoFailure 边界 | 闭合（带观察） | `src/server/library/renamer.js:305-306` 先 `if (err instanceof UndoFailure) throw err;`，双故障用例 `tests/integration/library/renamer-rollback-unique.test.js:123-180` 断言 `r===undefined`、`thrown.name==='UndoFailure'`、原始 cleanup 原因保留及目标残留目录。另有第 115 行普通失败断言仍写旧措辞「与 UndoFailure 可区分」，未写「上抛」，但断言对象仍是普通返回 `ok:false`，语义未错，记为 W-01。 |
| F-04 在途归档确认 | 闭合 | `src/server/account-health/routes.js:26-33,41-63,65-100` 用 `startedEventId` + `archiveConfirmedSince` 双重判定；写回前清空或过滤 decisions，二次确认期间账号健康状态强制回 `disabled`。`tests/integration/b12/945-inflight-archive-confirm.test.mjs:25-107` 的 single/bulk 在平台请求在途时确认归档，实测均为 `{checked:1,restored:0}`、身份 `archived`、健康 `disabled`、`archive_restored=0`。 |
| F-05 无读取方 | 闭合 | 精确扫描 `rg -n -w 'isTargetSource' src tests`、`rg -n -w 'reviewPublish' src tests`、`rg -n -w 'conflicts' src/server/library tests/integration/library tests/unit/b12` 均零命中；`groupsToCreate` 只在 `src/server/library/renamer.js:245,256,275,276` 保留单次 `''` 加入。`verify-readers.mjs` → `PASS ZERO-READER keys=1761`。 |
| F-06 批内重名用例 | 闭合（带观察） | 归属快照将 `tests/unit/b12/832-name-order-duplicate-target.test.mjs` 列入 seq 832；该文件 `:18-93` 与 `:95-164` 两条用例均断言目标操作前不存在、第二项被拒后目录/库/身份/文件字节完整复原且不留 `After/`。`832-name-order-atomic.test.mjs:95-164` 有同夹具同断言的第二份覆盖，记为 W-02，不影响可复跑性。 |
| 死分支与 kind 映射 | 闭合 | `rename-undo.js:86-104` 已无 `inverseOf`/`undoKindOf` 和 `kind === 'rmdir'` 分支；独立探针记录正向 kind 为 `mkdir, rmdir-target, rmdir-source, move, barrier, noop`，日志中没有 `rmdir`； undo 直接按 `mkdir→rmdir`、`rmdir-*→mkdir`、`move→move`、`barrier/noop→continue` 执行，与 kind 集合一致。 |

## 2. 联动回归

```text
$ node --test tests/unit/b12/832-*.test.mjs tests/integration/b12/945-*.test.mjs tests/integration/library/renamer-rollback-unique.test.js tests/integration/library/renamer-subdir.test.js
ℹ tests 47 / pass 47 / fail 0 / skipped 0                      FOCUSED_EXIT=0

$ node --test <tests/unit/b12 与 tests/integration/b12 的 52 个 test 文件>
ℹ tests 83 / pass 83 / fail 0                                  B12_ALL_EXIT=0

$ node --test                                                   # 串行全量，一次完成
ℹ tests 2327 / pass 2326 / fail 0 / skipped 1                  NODE_FULL_EXIT=0

$ node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" run build
✓ built in 17.77s                                              BUILD_EXIT=0
COUNT12=0
PASS V1–V7 / PASS SCHEDULE（55 项 / 1120 条 / 后发 19） / PASS BATCH-TABLE B12
PASS ZERO-READER keys=1761
SNAPSHOT modules=434 seq=251/2 missing=0 state=20
```

全量单次运行、未重复轮询同一命令；输出在独立日志目录，本席只读末 12 行与汇总行。一次以目录为参数的 `node --test` 调用因 Node 不展开目录而报 `MODULE_NOT_FOUND`，随后改为枚举 52 个测试文件重跑并全绿；该次调用错误不是产品用例失败。

## 3. 五项自证

1. **功能完整**：F-01～F-06 各自有代码位置、用例名或独立探针；832/945 seq 均有归属用例，快照 `seq=251/2 missing=0`。
2. **模块化**：`rename-undo.js` 保持纯 `fsOps` 注入、不反向依赖 `renamer.js`；本轮候选无新增 `extends`、无新增模块级可变状态；归档窗口状态仍由既有 `@state-holder archived-review` 持有。
3. **禁止补丁套补丁**：六条修复均落在既有职责文件，未新增兼容层、覆写链或旁路。
4. **禁止给不存在的东西加判定、校验**：删除不可达 `rmdir` 分支及无读者字段；`applyOperation` 只对操作前已存在目录折叠 noop。
5. **必须留下良好的修改空间**：mkdir 与 rmdir 判定集中在 `rename-undo.js`，归档在途判定集中在 `archiveConfirmedSince`；批内重名语义由两个用例目录分担，但夹具重复见 W-02。

## WARNING

- **W-01** `tests/integration/library/renamer-rollback-unique.test.js:115` 的普通失败断言仍保留旧措辞「与 UndoFailure 可区分」，未同步为「上抛」；断言本身仍准确。
- **W-02** `832-name-order-duplicate-target.test.mjs:95-164` 与 `832-name-order-atomic.test.mjs:95-164` 的批内重名场景几乎完全重复。F-06 已有真实用例，重复夹具增加后续修改面，建议后续合并但本轮不阻断。
- **W-03** r17 交付说明 `artifacts/B12/m2-832-matrix-r17.md:8-9,121-136` 仍描述旧的 `inverseOf` 映射与「保留死分支待处置」盘点；当前代码已删除该层，属于交付说明未随最终 Diff 更新，不影响代码结论。

M2_R17_FIRST_END: closed=2/2 fail=0 warn=3
