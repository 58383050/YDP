# CLOSING-22 独立二审 r4

B02 · seq 1098。基线为 `artifacts/closing-22/review-r3.md`。核查 F-08、F-07、`rem-r3.md`、候选差异及直接消费方。

## 候选与差异

Git HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`。对 r3 报告所载隔离副本与当前候选的 `src/`、`tests/` 逐路径比对 SHA-256。r3 的 1,577 件全部匹配其 `manifest.json`，`R3_BASELINE_DIFF_COUNT=0`。r4 有 1,579 件。改动三件为 `src/server/identity/repository.js`、`src/server/identity/startup-discovery.js` 和 `tests/integration/identity/1098-startup-source-discovery.test.mjs`。新增两件为 `src/server/identity/identity-events.js` 和 `tests/integration/identity/_startup-source-discovery-fixture.mjs`。全量串测副本与当前工作区在启动前逐文件一致，`SNAPSHOT_DIFF_COUNT=0`。按路径字典序连接 `相对路径 SHA-256` 行所得候选指纹为 `05e4503d5a4316963507c7e2ba8eed99ed8fc2858623f33def50f34918d6533a`。

按 `dispatch-exec.md:22–25` 的方案 A 核对启动发现，以需求包 `02_现行规则原件_已修正/GM_F01.json` 的 GM-003、GM-065、GM-073、GM-074、GM-168 和 `GM_F02.json` 的 GM-061 对照证据门、移除和抓取入围。seq 1098 原有 `S08-3/Pixiv` 登录及凭据行为纳入联动运行。

## F-08 · 冲突待确认候选

**闭合。** `src/server/identity/startup-discovery.js:44–55` 在同一事务中要求所有已有候选均为 `pending`，且平台与账号键均匹配本轮唯一强证据。存在冲突时，`:58–65` 走候选路径，保留原候选并按账号键去重。`tests/integration/identity/1098-startup-source-discovery.test.mjs:272–301` 覆盖同平台及跨平台候选冲突。

- 用 r3 同一启动复现重新运行 `node --test --test-concurrency=1 D:/tmp/r275-closing22-r4-2nvlo6m6/startup-only-r4.test.mjs`，退出 0，1 通过。两轮扫描实际请求作品 `61 → 62 → 62 → 63`。终态 `pending_identity`、候选 `777/888`、账号 `[]`、`fetchScope=false`。
- 用 r3 同一组跨平台复现经 `/api/identify` 受理 D/101、D/102，再让 Pixiv 503 恢复。r3 自动绑定 P/777 并入抓取。r4 保留 P/777、D/101、D/102 三条候选，画师 `pending_identity`、账号 `[]`、`fetchScope=false`。匹配的单一待确认候选在 F-06 用例中仍能于重试完成后自动确认。

## F-07 · 存量库画师 ID 重用

**原复现闭合。** `src/server/identity/identity-events.js:28–39` 根据最近的 `artist_removed` 事件序号和解绑记录格式判定归属。r3 报告的存量库由同仓前一候选的实际扫描、绑定和解绑链建立。旧目录清除后新目录复用 ID 1，留下 `binding_removed=["account:1","artist:1"]` 及零条 `artist_removed`。r3 得到 `pending_identity`、账号 `[]`、`fetchScope=false`。r4 请求新作品 `/ajax/illust/62` 后得到 `confirmed`、`[["P","888","auto"]]`、`fetchScope=true`。`1098-startup-source-discovery.test.mjs:231–269` 覆盖有及无移除事件的两种 ID 重用，并验证 r4 写入的新解绑记录能再次把当前画师撤出抓取。

在有明确移除边界的库中，用 r3 实码先清理旧目录并复用 ID，再绑定且解绑新画师。`node --test --test-concurrency=1 --test-name-pattern 'after recorded removal' D:/tmp/r275-closing22-r4-2nvlo6m6/recorded-boundary-r4.test.mjs` 退出 0，1 通过。实际移除事件 ID 为 1，当前解绑事件 ID 为 3、`detail="artist:1"`。r4 仍保持 `pending_identity`、账号 `[]`、`fetchScope=false`。

### F-09 · 当前画师的旧式人工解绑被忽略 · FAIL

问题类别为**存量解绑事件归属回归**，触及 `REVIEW.md` §1.1、§1.5。`artifacts/closing-22/dispatch-rem-r1.md:25` 的 F-03 要求后台发现尊重画师已有的人工解绑。`rem-r3.md:18` 记载旧式事件缺少存续期归属证据的取舍。实测该取舍同时丢弃了仍在库、且从未移除的画师在前一版本完成的人工解绑。

在临时 SQLite 库由早期候选的实际扫描建立 `artist/61 p0 artist.jpg`。通过真实 HTTP `POST /api/accounts` 绑定 P/777，再通过 `DELETE /api/accounts/:id` 解绑，均返回 200，后者 `removed=true`。画师 ID 1、目录和文件始终保留，画师退回 `pending_identity`，账号和抓取范围清空。事件仍为 `binding_removed=["account:1","artist:1"]`，`artist_removed` 为 0。随后分别由 r3、r4 启动发现读取同一形态的隔离库，回环站点对原作品 61 返回原账号 777。夹具由路由写事件，数据库未做手工改写。

```powershell
node --test --test-concurrency=1 --test-name-pattern 'same live artist' D:/tmp/r275-closing22-r4-2nvlo6m6/boundary-r3.test.mjs
node --test --test-concurrency=1 --test-name-pattern 'same live artist' D:/tmp/r275-closing22-r4-2nvlo6m6/boundary-r4.test.mjs
```

| 候选 | 实际终态 | 退出码 |
| --- | --- | --- |
| r3 | `pending_identity`，候选 `[["P","777","pending"]]`，账号 `[]`，`fetchScope=false` | `0` |
| r4 | `confirmed`，候选 `[]`，账号 `[["P","777","auto"]]`，`fetchScope=true` | `1` |

直接调用路径为 `src/server/identity/routes.js:69–75` → `binding.js:247–258` 写入解绑，再由启动发现的 `startup-discovery.js:44–52` 消费 `hasBindingRemoval`。`identity-events.js:32–39` 中，缺少 `artist_removed` 时 `b.id` 为 `NULL`，旧式事件的 `e.id > b.id` 无法命中，于是确认门放行。`binding.js:169–174` 随即自动恢复用户已解除的 P/777 并重新加入抓取范围。r3 同一生产路径仍尊重该解绑，本轮 F-07 查询直接引入此回归。

## 最高要求五项

| 判据 | 本轮核对 |
| --- | --- |
| 1. 功能完整 | F-08、F-07 原复现通过。F-09 违反 F-03 的人工解绑优先，且重新进入抓取范围。四支校验器通过。 |
| 2. 模块化 | `identity-events.js` 的输出共同服务身份事件的追加、读取和解绑归属。直接调用方为仓储装配、图库的画师清理、绑定事务和启动发现。事件列表继续供画师面板及主进程读取归档确认事件。`startup-discovery.js` 的唯一导出经 `wiring/startup-identity.js:77` 消费，候选、账号和抓取集合均经公开接口访问。改动无新增 `extends`、私有字段访问或模块级可变状态。体积机检通过。 |
| 3. 禁止补丁套补丁 | 启动确认只经现有 `autoAssociate → writeBinding`，候选结清只经仓储。解绑事务追加单条审计事件，启动发现使用一个归属查询。本轮无新增迁移或并行写入。 |
| 4. 禁止给不存在的东西加判定、校验 | `recordArtistRemoval` 供真实图库清理使用，`recordBindingRemoval` 供人工解绑使用，`hasBindingRemoval` 供自动确认门使用。候选状态及账号键来自已有候选行，直接决定确认分流。 |
| 5. 必须留下良好的修改空间 | 候选匹配、去重和结清共享账号键函数。解绑事件判定和写入共用事件种类与存续期编码。F-09 的缺口集中于旧式事件归属的判断。 |

## 独立门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1`，在隔离副本中使用默认测试发现 | 退出 0，2,708 项，2,707 通过，0 失败，1 跳过，`duration_ms=577761.2043`。跳过的是 r5 B1 监听失败夹具，全部候选端口被外部占用。 |
| `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs` | 退出 0，14 通过，0 失败。覆盖现行格式的人工解绑、F-06 重试升级、F-07 两种 ID 重用和 F-08 两类冲突。 |
| `node --test --test-concurrency=1 --test-name-pattern 'pre-remediation store\|another unresolved account' D:/tmp/r275-closing22-r4-2nvlo6m6/boundary-r4.test.mjs` | 退出 0，2 通过，0 失败。F-09 单独复现见上。 |
| `node --test --test-concurrency=1` 加 `tests/integration/identity`、`tests/integration/library` 中全部测试文件，以及通知 1046/1053、抓取 `1098-catalog-start`/`task-routes`、平台 `1098-account-port-binding`/`1098-port-credentials`/`1098-pixiv-port-browser-session`、导入 `779-r2-roundtrip` | 31 个文件，退出 0，199 通过，0 失败，0 跳过。验证事务回滚、图库移除、A04 候选确认、S04 更新、Pixiv 生产接线及账号端口隔离。 |
| `Get-ChildItem src,tests -Recurse -File`，按项目代码后缀筛选 `Length -gt 20000` | `SRC_CODE_COUNT=0`，`TESTS_CODE_COUNT=0`，`CODE_COUNT=0`。两目录最大代码文件分别为 `src/server/main.js` 19,924 B、`tests/integration/waterfall/view.test.js` 19,926 B。 |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B02` | 退出 0，`PASS BATCH-TABLE B02`。 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1987`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`。102 文件、536 G、572 非 G、38 项逐字节核查，`zip_compared=true`。 |
| `node tools/export-contract.mjs --seqs 1098 --out <隔离目录>/contract.json` | 退出 0，`SNAPSHOT modules=481 seq=274/1 missing=0 state=28`。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests` | 退出 0。 |

全量日志位于 `D:/tmp/r275-closing22-r4-2nvlo6m6/full.out`，标准错误为空。串测结束后逐文件复核 `WORKTREE_FILES=1579 WORKTREE_DIFF_COUNT=0`、`SNAPSHOT_FILES=1579 SNAPSHOT_DIFF_COUNT=0`。

## 结论

F-08、F-07 的原问题独立复现均通过，定向、全量、文件体积、四支校验器和需求包门禁通过。F-09 复现了本轮查询改动造成的 F-03 回归。没有移除事件的存量库中，仍在库画师此前人工解绑的同一账号被自动恢复，并重新加入抓取范围。功能完整判据未通过。

CLOSING22_AUDIT_R4: FAIL
