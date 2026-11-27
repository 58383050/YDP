# B05 M5 整改报告 r12：B04 时序（先刷新、后取事实）＋ e2e 门禁给出确定性判定

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：功能完整／模块化（四子条＋20 KB）／
禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间。来源：一审 r12
`artifacts/B05/review-m5/B05M5-build-first-r12.md` §阻断 1、§阻断 2、§7 O-03。

只写本单允许的 5 个文件；服务端零改动；未提交。

## ① 改法（文件:行）

### 1.1 B04 时序：`detail` 移到 `applyToViewers()` 之后

`src/web/waterfall/similarity-session.js`：

- `:138` 现在只有 `const applied = await applyToViewers();`（原 `:138` 的 `detail` 已删除）。
- `:154` 才构造本次快照的事实，`:155` 提交：

```js
    consumed.add(roundId);
    // 本文档顺序事实由「本次刷新」写入 store（WaterfallPage 刷新成功后才写），
    // 所以必须在 applyToViewers() 之后取，否则拿到的是上一次重建的结果（一审 r12 阻断 1）。
    const detail = { artistId, roundId, reordered: reorderedOf?.() === true, completedSeq: fact.completedSeq };
    commitConsumption({ artistId, detail });
```

同步点依据（只读核对）：`applyToViewers()` 调用订阅者 →
`WaterfallPage.vue:290-293 applySimilarityCompletion()` → `refreshView()` →
`:324 setWaterfallOrderChanged(payload.reordered === true)`；订阅回调返回后 store 才是本次结果。
`applyToViewers()`、重试槽、`consumed` 判定、`commitConsumption` 的写入内容均未改。

`rg -n "reorderedOf" src/web/waterfall/similarity-session.js`：

```text
19:  reorderedOf,
154:    const detail = { artistId, roundId, reordered: reorderedOf?.() === true, completedSeq: fact.completedSeq };
```

`detail` 全文件只出现一次，且在 `:138 await applyToViewers()` 之后。

### 1.2 用例抓得住时序（`tests/unit/web/689-document-reorder.test.js`）

- `:11` helper 增 `onApply`；`:25` 订阅者在返回 `true` 前调用它（模拟 `WaterfallPage` 刷新成功写 store）。
- `:59` 「本次刷新写 true → 通知 reordered=true」：初值 `false`，订阅者置 `true`。
- `:71` 「上次残留 true、本次刷新写 false → 通知 reordered=false」：初值 `true`，订阅者置 `false`。
- 原两条用例保留，断言未动。

O-03 死夹具清理（`tests/unit/waterfall/similarity-session.test.js`）：删除轮级假事实/事件中
已无读者的 `reordered` 字段，共 10 处（含 O-03 指出的 `:14`、`:34`，以及同文件其余同类字段）。
`reorderedOf` 注入（`:21`）与 `notified[0].reordered` 断言（`:36`、`:59`）原样保留；
`rg -n "reordered"` 现在只剩这两类活引用。

### 1.3 e2e 脚本 `artifacts/B05/m5/build/run-e2e-1068.ps1`

1. **残留清理不再中断**：`:62-70` `Stop-StaleServers` 整段 `try/catch`，失败打印
   `=== stale cleanup: skipped (<原因>) ===` 后继续；`Clear-Port15199`（netstat）保持为可用清理口。
2. **判定改看 list 汇总块**：`:102` 改 `--reporter=list --workers=1`；`:107-134` `Read-RunnerSummary`
   从 stdout 提取 `passed/failed/skipped/flaky/did not run`；`:190` 打印 `=== settled by: ... ===`，
   `:219` 打印 `=== summary: passed=… failed=… skipped=… flaky=… (spec tests=…) ===`。
   JSON 分支整体删除（reporter 不再产 JSON，留着即不可达代码）。
3. **收尾按 Id 杀 + 端口清理**：定论后 `Stop-Process -Id $runner.Id -Force`，再 `Clear-Port15199`、
   `Stop-StaleServers`。
4. **收尾死锁的处理（本机实测，见 ③）**：list reporter 的汇总块在 runner 收尾（onEnd）才写，
   而收尾要等 webServer 子进程退出；该子进程不响应终止信号。脚本在
   `reported >= expected`（每个期望用例都已出结果行，`:162`）时释放 15199 一次，让汇总落盘。
   **判定仍只认汇总块**——失败运行会写出 `failed>0`，照样 `exit 1`。

`vite build` 段与「从 spec 数 `test(` 得期望数」段逐字未改（`:76-96`）。

## ② 时序用例红 / 绿（实际输出）

### 红：先加用例、未改实现

```text
✔ 689 同一轮级事实、两个文档两个答案：通知只取本文档顺序事实 (2.3978ms)
✔ 689 未注入本文档顺序事实 → 通知 reordered=false（不猜、不回落到轮级事实） (0.2295ms)
✖ 689 本次刷新写 true → 通知 reordered=true（事实在刷新提交后读取） (0.8538ms)
✖ 689 上次残留 true、本次刷新写 false → 通知 reordered=false（不复用上次结果） (0.4255ms)
ℹ tests 4
ℹ pass 2
ℹ fail 2

AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  false !== true        # 本次写 true，通知仍是上一拍的 false
  actual: false, expected: true

  true !== false        # 上次残留 true，通知报 true
  actual: true, expected: false
```

### 绿：`detail` 后移后

```text
✔ 689 同一轮级事实、两个文档两个答案：通知只取本文档顺序事实 (2.6093ms)
✔ 689 未注入本文档顺序事实 → 通知 reordered=false（不猜、不回落到轮级事实） (0.2604ms)
✔ 689 本次刷新写 true → 通知 reordered=true（事实在刷新提交后读取） (0.2369ms)
✔ 689 上次残留 true、本次刷新写 false → 通知 reordered=false（不复用上次结果） (0.2095ms)
ℹ tests 4  pass 4  fail 0

✔ 688 同一轮只消费一次（SSE 与补取两路同过一登记）
✔ 689/1041 reordered 只影响通知文本语义（payload 载荷一致）
✔ 1068 无关画师完成不消费（范围判据）
✔ 688 零订阅者不推进游标：完成事实留在待重放队列，不写游标、不发通知（R2-B06/N-04）
ℹ tests 4  pass 4  fail 0
```

## ③ e2e 脚本改前 / 改后（实际输出）

### 改前（原字节，先实跑留证）

```text
powershell -NoProfile -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1
Get-CimInstance : 拒绝访问
At ...run-e2e-1068.ps1:49 char:3
+   Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
    + CategoryInfo : PermissionDenied: (:) [Get-CimInstance], CimException
    + FullyQualifiedErrorId : HRESULT 0x80041003,...
EXIT=1
```

### 改后（脚本自跑，无人工介入）

```text
=== stale cleanup: skipped (拒绝访问 ) ===
=== vite build ===
../../dist/web/assets/index-B6sGW_RM.css  770.74 kB │ gzip:  94.41 kB
../../dist/web/assets/index-D6aBYVfu.js   410.46 kB │ gzip: 121.99 kB
✓ built in 17.28s
=== vite exit: 0 ===
=== expected tests: 3 ===
=== playwright: 688-completion-rescroll + 1068-keep-position ===
=== teardown: released port 15199 after all expected results reported ===
=== stale cleanup: skipped (拒绝访问 ) ===
=== settled by: summary-complete ===
=== summary: passed=3 failed=0 skipped=0 flaky=0 (spec tests=3) ===
EXIT=0
```

runner stdout（`%TEMP%\r275-e2e-1068\e2e.out.log`，628 B）：

```text
Running 3 tests using 1 worker

  ok 1 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:27:1 › 1068 普通后台刷新保位：内容变化跨页后仍回到当前作品（删掉锚点即红） (1.6s)
  ok 2 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:34:1 › 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (708ms)
  ok 3 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:92:1 › 688 完成刷新不带视口锚：第 2 页触发完成 → 请求无 anchorWorkId、响应第 1 页无锚、回顶 (841ms)

  3 passed (8.6s)
```

### 为什么「先放端口」不是改判据

- 实测：不释放 15199 时，日志在 `ok 3` 后停住（609 B，无汇总）；释放后 runner 立刻写出
  `3 passed (1.7m)`（诊断跑，手动释放）与 `3 passed (8.6s)`（改后脚本自跑）。
- 判定仍是 `$settledBy='summary-complete'` ＋ `passed=$expected` ＋ `failed/skipped/flaky/did-not-run=0`
  ＋ 两个 spec 文件名都出现在输出里（`:221`）。
- 放端口只在「每个期望用例都已出结果行」时做一次；它不产生 passed，失败运行会写出 `failed>0`，
  照样 `exit 1`。不存在「用例没跑也算绿」的路径。

## ④ 全量 `node --test`

```text
ℹ tests 1199
ℹ suites 0
ℹ pass 1198
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 36033.8031
EXIT=0
```

## ⑤ 体积

```text
Get-ChildItem src,tests -Recurse -File | ? { $_.Length -gt 20000 且扩展名在钩子清单内 }
COUNT=0
```

本单改动文件：`similarity-session.js` 11952 B、`689-document-reorder.test.js` 3530 B、
`similarity-session.test.js` 4631 B、`run-e2e-1068.ps1` 11465 B。

## ⑥ 逐条自证（最高要求 1—5）

1. **功能完整**：阻断 1 有红→绿两条用例与 `:154/:155` 实现位置；阻断 2 有 `settled by:
   summary-complete` ＋ `passed=3 failed=0 skipped=0 flaky=0` ＋ `EXIT=0` 的实跑输出。
   seq 689 的 GM-320 义务段由这两条新用例直接覆盖；未丢 seq。
2. **模块化**：只在 `consumeCompletion` 内移动一行求值位置；无新 import、无 `extends`、
   无模块级可变状态；`similarity-session.js` 11952 B ＜ 20000 B。会话仍只依赖
   `similarity-model.js` / `similarity-api.js` 的导出面，未新增深引用。
3. **禁止补丁套补丁**：`reordered` 的来源仍只有 `reorderedOf`，`detail` 只有一个构造点；
   没有覆写、旁路或第二套判定。e2e 判定只有汇总块一条权威路径（JSON 分支已删除）。
4. **禁止给不存在的东西加判定**：删掉轮级假事实里无读者的 `reordered`（10 处）；
   `Read-RunnerSummary` 的 `reported` 只服务于收尾时机，不参与通过/否决；
   无新增公开面，无不可达分支。
5. **必须留下良好的修改空间**：同一事实（本文档顺序）只有一个读取点，且在写入点之后；
   注释写明同步点与理由，后续换实现时不必再猜时序。
