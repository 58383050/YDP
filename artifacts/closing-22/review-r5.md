# CLOSING-22 独立二审 r5

B02 · seq 1098。以 `artifacts/closing-22/review-r4.md` 为基线，复核 F-09、F-07、本轮差异及直接消费方。

## 候选与差异

Git HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`。逐文件重算 r4 基线副本 `src/`、`tests/` 的 SHA-256，与 r4 所留 `manifest.json` 完全相符。按路径排序并以 LF 拼接 `相对路径 SHA-256`，末行无 LF，复算 r4 指纹 `05e4503d5a4316963507c7e2ba8eed99ed8fc2858623f33def50f34918d6533a`、r5 指纹 `1ee95e4d32cfab9422dbc4bac35ca5024de3ec451cf614357762c10584edf575`。末行加 LF 的 r5 指纹为 `1da5ad97cffc2096aefffe0ba3a5572f475c0a6a0d1f9d6a03f083dbd0442395`，与 `rem-r4.md` 一致。

r4、r5 各 1,579 件，改动两件，增删 0。`src/server/identity/identity-events.js:28–36` 改解绑查询，`tests/integration/identity/1098-startup-source-discovery.test.mjs:177–198` 新增 F-09，`:254–289` 把原 F-07 无边界分支改成有边界的旧式解绑。全量测试使用 `D:/tmp/r275-closing22-r5-d1pnbb6n/candidate`，启动前与工作区逐文件比对，`SNAPSHOT_DIFF_COUNT=0`。隔离运行使测试写入的截图留在临时副本内。

## F-09 与 F-07 独立复现

以 r4 的同一组测试夹具分别运行 r4 基线和 r5 候选。夹具用本仓先前候选的实际图库扫描与绑定、解绑路由建立临时 SQLite 库，启动发现请求回环站点。两个旧库场景均保留 `binding_removed=["account:1","artist:1"]`，`artist_removed` 均为 0。测试无需手工改写解绑或移除记录。

```powershell
node --test --test-concurrency=1 --test-name-pattern 'pre-remediation store|same live artist' D:/tmp/r275-closing22-r5-d1pnbb6n/boundary-baseline-r4.test.mjs
node --test --test-concurrency=1 --test-name-pattern 'pre-remediation store|same live artist' D:/tmp/r275-closing22-r4-2nvlo6m6/boundary-r4.test.mjs
```

两条命令各 1 通过、1 失败，退出码均为 1。通过与失败互换。第二条夹具的当前实现导入指向本轮工作区。

| 场景 | r4 基线 | r5 候选 |
| --- | --- | --- |
| **F-09**。目录始终在库，手动解绑 P/777，随后发现再次请求作品 61。 | `confirmed`，账号 `[["P","777","auto"]]`，候选 `[]`，`fetchScope=true`。断言失败。 | `pending_identity`，账号 `[]`，候选 `[["P","777","pending"]]`，`fetchScope=false`。**通过**。 |
| **F-07 原复现**。先解绑旧画师 P/777，移除目录并扫描，再录入新目录复用 ID 1。发现请求新作品 62，回环站点返回 P/888。 | `confirmed`，账号 `[["P","888","auto"]]`，候选 `[]`，`fetchScope=true`。通过。 | `pending_identity`，账号 `[]`，候选 `[["P","888"]]`，`fetchScope=false`。断言 `expected confirmed` **失败**。 |

**阻断 · F-07 回归 · 存量解绑事件归属（`REVIEW.md` §1.1、§1.2）。** `dispatch-rem-r3.md:25–28` 和 `review-r4.md` 的 F-07 明确包含未记录移除的存量库。`GM_F01.json` 的 GM-065 要求重新收录时重建相关历史与状态，GM-003 和 GM-010 分别规定强证据关联和可靠绑定后的抓取。r5 在 `src/server/identity/identity-events.js:31–36` 把缺少移除事件的序号下界取为 `0`，并将旧式 `artist:<id>` 明细纳入同一查询。于是前一画师的事件命中，新画师在 `src/server/identity/startup-discovery.js:44–52` 失去绑定资格，转到 `:58–65` 只写候选。`rem-r4.md` 确实记录了这项行为取舍，r5 派单同时要求保住 F-07 已通过的行为。

`tests/integration/identity/1098-startup-source-discovery.test.mjs:254–289` 的两条 F-07 现行用例都在 `:273–274` 要求实际存在移除事件，覆盖边界前两种解绑格式。边界之后的旧式解绑也独立通过。运行 `node --test --test-concurrency=1 --test-name-pattern 'after recorded removal' D:/tmp/r275-closing22-r4-2nvlo6m6/recorded-boundary-r4.test.mjs`，退出 0，1 通过。实测 `removalId=1`、`unlinkId=3`、`detail="artist:1"`，终态 `pending_identity`、账号 `[]`、`fetchScope=false`。

## 最高要求五项

| 判据 | 独立核对 |
| --- | --- |
| 1. 功能完整 | **FAIL**。F-09 修复且有移除边界的 F-07 通过。F-07 无移除记录的原复现再次拦下新画师，丢失自动绑定与抓取入围。 |
| 2. 模块化 | 本轮仍由 `createIdentityEvents(db)` 管理身份事件。移除事件日志的职责时，事件追加、列表、两类事件写入及解绑归属查询均失去用途。`repository.js:33,283` 装配、写入移除事件，`binding.js:253` 写入解绑事件，`startup-discovery.js:46` 读解绑归属。`binding.js`、`names.js` 和仓储使用追加接口，`artist-panel/query.js:30` 与 `main.js:99` 经列表接口读取归档确认。依赖方向与接口保持一致，本轮新增 `extends`、模块级可变状态、私有字段访问均为 0。归属快照的 28 个状态持有者与 r4 逐项一致，体积门禁通过。 |
| 3. 禁止补丁套补丁 | 解绑归属使用一处 SQL，继续由启动发现的现有事务消费。绑定与待确认候选继续经过 `autoAssociate`，本轮无新增迁移、旁路或重复写入。 |
| 4. 禁止给不存在的东西加判定、校验 | 旧、新明细和空移除边界均由实测触达。`hasBindingRemoval` 有实际生产调用，本轮新增公开接口为 0。|
| 5. 必须留下良好的修改空间 | 事件种类、既有明细编码和读写集中在事件模块，两种格式共享序号过滤。本轮未新增第二份解绑事实。错判落在同一查询对空边界的处理。 |

## 门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1`，在隔离副本中使用默认测试发现 | 退出 0，2,709 项，2,708 通过，0 失败，1 跳过，`duration_ms=594347.5053`。跳过的是 r5 B1 监听失败夹具，全部候选端口被外部占用，夹具无法构造。 |
| `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs` | 退出 0，15 通过，0 失败，0 跳过。含 F-03、F-09、F-07 的两个有边界用例及 F-08 两类冲突。 |
| `node --test --test-concurrency=1` 加 `tests/integration/identity`、`tests/integration/library` 全部测试，通知 1046/1053、抓取 `1098-catalog-start`/`task-routes`、平台 `1098-account-port-binding`/`1098-port-credentials`/`1098-pixiv-port-browser-session`、导入 `779-r2-roundtrip` | 33 文件，退出 0，202 通过，0 失败，0 跳过。覆盖图库扫描与清理、身份事务、候选通知与 S04、Pixiv 认证接线及端口账号隔离。 |
| `Get-ChildItem src,tests -Recurse -File`，按项目代码后缀筛选 `Length -gt 20000` | `SRC_CODE_COUNT=0`，`TESTS_CODE_COUNT=0`，`CODE_COUNT=0`。各目录最大代码文件分别为 `src/server/main.js` 19,924 B 和 `tests/integration/waterfall/view.test.js` 19,926 B。本轮两处改动分别为 1,594 B 和 16,769 B。 |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B02` | 退出 0，`PASS BATCH-TABLE B02`。 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1987`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`。102 文件，536 G，572 非 G，38 项逐字节核查，`zip_compared=true`。 |
| `node tools/export-contract.mjs --seqs 1098 --out D:/tmp/r275-closing22-r5-d1pnbb6n/contract.json` | 退出 0，`SNAPSHOT modules=481 seq=274/1 missing=0 state=28`。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests`，另用 `diff --no-index --check` 逐件比较 r4、r5 改动 | 工作区检查退出 0。逐件比较检测到两处文件差异，空白诊断 0 条。 |

全量日志为 `D:/tmp/r275-closing22-r5-d1pnbb6n/full.out`，标准错误 0 字节。串测结束后，工作区和隔离副本的 `src/`、`tests/` 各 1,579 件，均与开跑时逐文件一致。`WORKTREE_DIFF_COUNT=0`，`SNAPSHOT_DIFF_COUNT=0`。

## 结论

F-09 已闭合。F-07 在没有 `artist_removed` 的存量库中回归，复用 ID 的新画师受旧解绑记录影响，无法凭新作品的强证据自动绑定并进入抓取。独立复现覆盖了本轮测试移除的场景，功能完整判据未通过。

CLOSING22_AUDIT_R5: FAIL
