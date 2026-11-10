# B04 M1 整改 r6 — 关闭二审 r3 BSR3-E01（全轮收敛缺完成前置）＋精度更正

FINAL: 1/1 已改（＋精度节）

判据 = 项目最高要求（五项原文见派单，`AGENTS.md` 顶部，2026-11-04 定）。本轮全程未读 `HANDOFF.md`／`PLAYBOOK.md`／`artifacts/B03/`；未轮询；未 `git add/commit/tag`；未新建装修文件（仅按派单指定新建本报告与既有证据文件重跑覆盖）。

## 1. 阻断改法（事实｜落点｜用例名｜实测输出）

### BSR3-E01｜全轮发布循环没有保留各轮的「无未定任务」前置

- **事实**：`rounds.closeIfIdle` 旧实现用 `repository.countActiveTasks`（只含 queued/running/yielding），不含 `failed_retryable`——R1 的重试任务 `failed_retryable` 时，跨轮成功回执清空 R1 pending 后 `closeIfIdle` 会把 R1 关闭，违反 GM-144／GM-325/326「不得谎报整轮完成」与 638「失败残留不关闭」。
- **落点（一处权威，engine 不加重复判定）**：
  1. `src/server/crawl/rounds.js:30—31`：`closeIfIdle` 前置改为 `repository.roundHasUnsettledTasks(roundId)`（该判定含 queued/running/yielding/failed_retryable，repository.js:50——注释同步标注「638 轮次关闭前置复用同一判定，只有一个口径」）。engine.afterTask 全轮循环（engine.js:112—115）未动，不加第二遍前置；发布仍只经 `gates.applySimilarity`，无新增关闭旁路或状态列表。
  2. `src/server/crawl/repository.js`：`countActiveTasks` 删除——改后全仓 src/ 无调用方（`grep -rn "countActiveTasks" src/` 0 命中，见证据 §4），按第 4 项回收；其原测试无直接引用（`grep countActiveTasks tests/` 0 命中），无测试需删。
- **用例名**：`GM-325/638 三阶段反例：全轮关闭前置唯一（roundHasUnsettledTasks）——含 failed_retryable 任务的轮不得被跨轮成功回执关闭`（`tests/integration/crawl/gates-flow.test.js:171`，公开 API 驱动：`ensureTask` 建任务＋`executeTask` 执行＋注入取数失败实现失败＋`runTasks` 合法重试，无手工 `updateTask` 造状态）。
- **实测输出**（证据文件 §3）：
  ```
  ✔ GM-325/638 三阶段反例：全轮关闭前置唯一（roundHasUnsettledTasks）——含 failed_retryable 任务的轮不得被跨轮成功回执关闭 (18.7766ms)
  ```
- **回归验证（旧实现确实被本用例拦下）**：临时把 `closeIfIdle` 前置换回 `countActiveTasks` 口径实跑该文件 → 该用例 FAIL（旧口径引用已删导出同样暴露）→ 还原修复。命令与还原后锚点：`rounds.js:31 if (repository.roundHasUnsettledTasks(roundId)) return false;`

### 精度（二审观察项 3）

- `m1-report.md` §4-2「53 例」「repository.js 10260 B」→ 按本轮实测更正为 **57 例**（unit 35＋integration 22；计数命令 `grep -c "^test(" tests/unit/crawl/*.test.js tests/integration/crawl/*.test.js`，比整改 r5 的 56 多 1＝GM-325/638 三阶段反例）、**repository.js 10483 B**（`wc -c`）。
- §3/§4 全部数字以本轮实测重出：子集 tests 608 / pass 607 / skipped 1；裸 `node --test` tests 699 / pass 698 / skipped 1；e2e 83 passed (37.2s)；evidence 文件 166982 B；verify-readers keys=634（见 §3）。§1/§2/§4-1 的 repository 锚点按删行后行号统一更正（enqueueRescan 190→185、claimNextRescan 205→200、promoteFailedRescan 214→209、634 行区间 190—204→185—199、638 R:28→R:30）。

## 2. 三阶段反例逐阶段断言与实测

全部经公开 API（建轮 `ensureStartupRound`/`createRound`、建任务 `ensureTask`、执行 `executeTask`、失败由取数注入 `fetchRecords` 抛错、合法重试 `runTasks`），无手工 `updateTask` 造状态：

| 阶段 | 动作 | 断言 | 实测 |
|---|---|---|---|
| ① | R1 任务执行，作品 10 相似度失败 | R1=`settling`；pendingSet=1 且 `gate_pending` | ✔（`① 相似度失败残留 → R1 不关闭`、`① 失败项 gate_pending`） |
| ② | R1 同画师重试任务取数失败（注入） | 任务=`failed_retryable`；R1 ≠ `closed` | ✔（`② 取数失败置失败可重试（615）`、`② 含 failed_retryable 的轮不得关闭（GM-144）`） |
| ③ | R2 对同一未变作品重试成功（取数恢复＋相似度通过） | R1 releaseSet=1（跨轮兑现）；t2 仍 `failed_retryable`；R1 ≠ `closed`；R2=`closed` | ✔（`③ R2 重试成功兑现 R1 残留入流（GM-325 同口径）`、`③ R1 含 failed_retryable 仍不得关闭（GM-325/638 不谎报整轮完成）`、`③ R2 无未定任务正常关闭`） |
| 收尾 | t2 经 `runTasks` 合法重试完成 | t2=`done`；R1=`closed` | ✔（`重试 pass 合法完成`、`任务合法结束后 R1 才 closed`） |

整文件实跑：tests 8 / pass 8 / fail 0（`node --test tests/integration/crawl/gates-flow.test.js`）。

## 3. gate 原文（整份重跑覆盖 `artifacts/B04/evidence/m1-node.txt`，2026-11-11）

- 裸 `node --test`（全仓）→ **tests 699 / pass 698 / fail 0 / skipped 1**（skipped 为既有用例，非本批文件；证据 §1a）。
- unit+integration 子集 → **tests 608 / pass 607 / fail 0 / skipped 1**（证据 §1b）。
- playwright → **83 passed (37.2s)**（node 编排以 Windows PATH 实跑，证据 §1c）。
- 体积机检 `find src tests -type f -size +20000c` → **count=0**；`Get-ChildItem src,tests -Recurse -File | Where Length -gt 20000` → **gt20000 count=0**（证据 §2）。
- 四条校验器（证据 §5）：`verify-batch-plan` **PASS V1–V7**；`verify-schedule` **PASS SCHEDULE（55 项 / 1120 条 / 后发 19）**；`verify-batch-table B04` **PASS BATCH-TABLE B04**；`verify-readers` **PASS ZERO-READER keys=634**。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → **PASS_PACKAGE_CHECKS_ONLY**（G 536 / 覆盖 536；证据 §6）。
- `git status --porcelain -uall -- src/ tests/` → 与 r5 后状态一致（3 M ＋ 14 ??，均为本任务既有产物，无新增未跟踪文件；证据 §7）。
- `verify-readers` 键数 635→634 的说明：删除的 `countActiveTasks` 是本轮改法唯一删除的导出（`roundHasUnsettledTasks` 保留且调用方＝rounds.closeIfIdle 与 engine.afterTask），非新孤儿。

## 4. 五项逐条表态

1. **功能完整**：BSR3-E01 关闭——关闭前置唯一化有行为用例（三阶段反例 4 组断言实跑通过，`文件:行`＝gates-flow.test.js:171）＋回归验证（旧实现下该用例 FAIL）；30 条 seq 判定与计数不变（本轮未新增/关闭任何 seq 义务段，638 行落点表述与用例名同步）；gate 全绿（698 pass/0 fail＋e2e 83 passed、size count=0、四校验器 PASS）。**成立**。
2. **模块化**：改动 2 个 src 文件＋1 个测试文件，全部 ≤20000 B（rounds 2358 / repository 10483 / gates-flow 14444；size count=0）；依赖方向不变（rounds→repository）。**成立**。
3. **禁止补丁套补丁**：「轮能否关闭」收回单一判定 `roundHasUnsettledTasks`（rounds.closeIfIdle 与 engine.afterTask 的 markScanComplete 前置同源），删掉第二个口径 `countActiveTasks`——不是加旁路/兼容层，是消除双表示。**成立**。
4. **禁止给不存在的东西加判定**：删除无调用方导出 `countActiveTasks`（verify-readers keys=634 佐证）；未新增任何导出、状态列表、关闭旁路；engine 未加与 closeIfIdle 重复的判定。**成立**。
5. **必须留下良好的修改空间**：净行数＝rounds.js +2（注释扩充）/−2，repository.js −5（删导出）＋1（注释），测试 +44；不牵涉其它文件；同一事实（未定任务判定）单处表示。**成立**。

## 5. 未做/存疑

1. 二审 r3 已关闭项（E03 原两条残留、E04、N01）未触碰、未回改。
2. 遗留待裁决两项不变：①`pairs.findRecord` 注入面收敛为 cover/similarity（r5 已声明）；②playwright 需 node 编排以 Windows PATH 实跑（本会话 shell PATH 为 POSIX 形态的环境问题，命令与输出已留证据 §1c）。
3. 报告 §2 共享文件锚点纪律：repository.js/rounds.js 为本批新增非共享文件，裸行号沿用 r5 口径，本轮已按删行后行号全部更正；main.js 锚点未动。
