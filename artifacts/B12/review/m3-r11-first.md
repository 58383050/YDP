# 一审（增量）：B12 M3 r11

**结论：PASS。F-03 关闭（1/1）；W-01／W-02 关闭。新增 4 条 WARNING，均属报告数字与用例强度，不属 REVIEW.md §1 五类红线。**

## 候选与范围

HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04` ＋ 工作区未提交改动。本轮实际改动只有 4 个文件（全仓 `src`/`tests` 内 2026-12-01 02:55 之后被写的文件即这 4 个）：

| 文件 | 字节 | mtime |
|---|---|---|
| `src/server/wiring/artist-existence-control.js` | 1435 | 03:05:31 |
| `tests/unit/b12/946-r7-regressions.test.mjs` | 19177 | 03:05:48 |
| `src/server/wiring/artist-rename-startup.js` | 2813 | 03:06:30 |
| `tests/unit/b12/946-r11-port-unavailable.test.mjs` | 8920 | 03:15:29 |

我按交付报告的同一算法自算指纹（`git ls-files -z --cached --others --exclude-standard -- src tests`，去重、按路径字节排序，逐文件 `<内容 SHA-256><两空格><路径><LF>` 拼接后取 SHA-256）：

```
FILE=1318 BYTES=6453043 SHA=18c10f921a61b3f65a3c1dffdadeaf6fc0e0f40e1c9bac2e95122e1ecdfacb92
```

与报告 §「候选与范围」的 `BYTES=6451235 SHA=45e25b11…` 不同（差 1808 B，即第五条用例），见 W-01。

只核 `artifacts/B12/review/m3-r10-first.md` 的 F-03 与 W-01／W-02，以及本轮 Diff 的直接消费方（端口池 `cancel()` 语义、存在性/反查两条取槽点、组合根）。已关闭项不重开。

## 一、必核八项

### 1. 取槽失败不逃逸 · 通过

`src/server/wiring/artist-existence-control.js:9-28`：

```
 9  const probeWithPort = async (artist) => {
10    const handle = ... acquireExistencePort(artist.onlyPort) ...;
11    if (!handle) return { verdict: 'uncertain', reason: 'no_port' };
12    handle.wait.catch(() => {});
13    if (handle.hasEligible === false) {
14      handle.cancel?.();
15      return { verdict: 'uncertain', reason: 'no_port' };
16    }
17    let slot;
18    try { slot = await handle.wait; } catch { return { verdict: 'uncertain', reason: 'no_port' }; }
```

两种时序都在返回前有 rejection 消费者：`hasEligible === false` 由 `:12` 的 `catch` 消费后再 `:14` `cancel()`；`wait` 已拒绝由 `:18-22` 的 `await` 所在 `try/catch` 消费。`port-pool.js:249-256` 的 `cancel()` 仍是同步 `waiter.reject(err)`（`code='cancelled'`），未改语义。

我以 `--unhandled-rejections=strict` 自跑交付的 `D:/tmp/b12-m3-r11/repro.mjs`（真实 `createPortPool()`，反查后 7911 被降级为不合格，走 `hasEligible === false` → `cancel()`）：

```
$ node --unhandled-rejections=strict D:/tmp/b12-m3-r11/repro.mjs
artist rename skipped: 1 artist_uncertain
{"renamed":0,"skipped":[{"artistId":1,"from":"Old","reason":"artist_uncertain"}]}
exit=0
```

定向用例 5/5 绿（见 §三）。`hasEligible === false` 分支与「wait 已拒绝」分支分别由 `946-r11-port-unavailable.test.mjs:49`、`:67`、`:208`、`:163` 覆盖。

### 2. 顺序正确 · 通过

- `artist-existence-control.js:12` 先挂 `catch`，`:13-16` 才 `cancel()`；`:13-16` 内 `return` 之前无其它语句，文件内不存在 `return` 之后的 catch（我通读全文件 29 行）。
- `artist-rename-startup.js:45` 先挂 `catch`，`:46-49` 才 `cancel()`。
- 对照 `src/server/cover/fetcher.js:42-45`（报告 §1.5 的同模式排查）：`cancel()` 后同一同步块紧接 `Promise.resolve(handle.wait).catch(() => {})`，rejection 在微任务检查点前被消费，确不构成缺陷；该处无需改动。
- `rg -n "\.cancel\?\.\(\)|\.cancel\(\)" src` 余下命中为 `http-get.js:186`（reader）、前端 SSE/搜索与端口池自身，均不涉及端口池句柄 rejection 逃逸。

### 3. 反查取槽同类缺口 · 通过

`src/server/wiring/artist-rename-startup.js:43-65` 已把「等槽」与「反查」拆成两段：

```
45  handle.wait.catch(() => {});
46  if (handle.hasEligible === false) { handle.cancel?.(); return { ok:false, reason:'no_port' }; }
50  let slot;
51  try { slot = await handle.wait; } catch { return { ok:false, reason:'no_port' }; }
56  try { ... lookup.resolveNames(...) ... } catch { return { ok:false, reason:'temporary' }; }
62  finally { slot.release(); }
```

取消与 `hasEligible === false` 同落 `no_port`；反查自身抛错落 `temporary`，两支不混。`no_port` 不是新枚举——`src/server/identity/artist-existence.js:102` 早已返回该 reason，`tests/unit/b12/946-composition-ports.test.mjs:149,177` 已在断言 `skipped.reason='no_port'`。

我另用真实装配跑了一条网络类失败（`fetchIllust` 直接抛 `socket hang up`）：

```
$ node --unhandled-rejections=strict D:/tmp/b12-m3-r11-review/probe-temporary.mjs
{"renamed":0,"skipped":[{"artistId":1,"from":"Old","reason":"temporary"}]} releases=1
exit=0
```

即 `temporary` 分支可达、槽恰好释放一次、不广播。

### 4. 后续画师继续 · 通过

`946-r11-port-unavailable.test.mjs:82-161`：画师 1（P，`user_missing` → `absent` → 存在性复核取槽失败）被跳过，画师 2（Y）正常改名。断言：

```
result.renamed === 1
result.skipped === [{ artistId: 1, from: 'Old', reason: 'artist_uncertain' }]
names[1] === 'Old'；sourceNames[1].p === 'Old'
names[2] === 'SecondNew'
renames.map(artistId) === [2]；publishes.map(artistId) === [2]
```

取槽失败的画师保留原名、不广播；下一个画师照常改名。

### 5. 新增用例判别力 · 通过（红/绿实测）

我在 `D:/tmp/b12-m3-r11-review/mut1`（`src`/`tests` 全量副本＋`node_modules` 联接）复刻修前形态，逐条验证：

**a) 还原 r10 的 `hasEligible === false` 先 `cancel()` 再（不可达）`catch`：**

```
not ok 1 - tests\unit\b12\946-r11-port-unavailable.test.mjs
# Error: Test "…:49:1" generated asynchronous activity … triggered an unhandledRejection event.
# Error: Test "…:82:1" …
# Error: Test "…:208:1" …
# tests 6 / # pass 5 / # fail 1   exit=1
```

`:49`、`:82`、`:208` 三条（含后补的第五条）修前均红。

**b) 还原 `resolveNamesForJob` 的单一 `try`（取消被归到 `temporary`）：**

```
not ok 4 - 946 r11 F-03 名字反查取槽被取消同样落 no_port，保留原名且不广播
# tests 5 / # pass 4 / # fail 1   exit=1
```

**c) 当前候选：** 5/5 绿，exit 0。断言是行为断言（`skipped.reason`、`renamed`、`publishes`），没有「捕获异常后压绿」的写法。

### 6. W-02 · 通过（变异实测）

`946-r7-regressions.test.mjs:357-398` 已改为有状态夹具（`state.name` / `state.folder` / `publishes`），四例逐条断言 `result.renamed===0`、`state.name==='旧名'`、`state.folder==='旧名'`、`publishes===[]`、`skipped[0].reason==='artist_uncertain'`。

我在副本里把 `resolveNames` 改成强制 `present`＋`NewName`（改名必成功）：

```
保留 renamed===0 时：expected: 0 / actual: 1（先在该行红）
删掉 renamed===0 后：expected: '旧名' / actual: 'NewName'（state.name 独立抓红）
```

即新断言不依赖 `renamed` 那一行也有判别力，覆盖了 r10 W-02 指出的「改名成功但 publish 抛错仍 `renamed=0`」盲区（`artist-rename.js:116` 抛错会进 `run()` 的 `catch`，`skipped[0].reason` 变成错误文本，同时 `state.name` 已是新名）。

### 7. W-01 · 通过

两份 r10 全量串行日志均存在且末 8 行为实际数字：

| 日志 | tests | pass | fail | skipped | duration_ms |
|---|---|---|---|---|---|
| `D:/tmp/r10-final-serial-1.log` | 2385 | 2384 | 0 | 1 | 378212.4703 |
| `D:/tmp/r10-final-serial-2.log` | 2385 | 2384 | 0 | 1 | 364574.0325 |

与 `m3-r11.md` §2 表格一致；r10 报告里的 `PENDING` 已由本节补齐，报告瑕疵关闭。

### 8. 全量 · 通过（我复跑一次）

```
$ node --test --test-concurrency=1
ℹ tests 2390 / ℹ pass 2389 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1 / ℹ duration_ms 394657.8056   exit=0
```

2385＋本轮 5 条＝2390，与交付文件一致（报告写的 2389 是 4 条时的数字，见 W-01）。交付方 03:22 的 `serial-2.log` 有一次 1 fail，见 W-02。

## 二、WARNING

**W-01 · 报告数字与指纹不识别交付态。** `m3-r11.md` 写「本轮改动 4 个文件…`946-r11-port-unavailable.test.mjs`（7112 B）」「`# tests 4`」「定向 gate 153」「全量 2389」「`FILE=1318 BYTES=6451235 SHA=45e25b11…`」；交付文件实为 8920 B／5 条用例／gate 154／全量 2390／`BYTES=6453043 SHA=18c10f92…`。原因可定位：测试文件 mtime `03:15:29` 晚于报告 `03:15:16`，第五条用例 `:208` 在报告之后补入且未回写报告。代码本身无缺陷（我按交付态复跑全绿），但报告证据不识别候选，二审按同一指纹核对会对不上，**须按交付态重出报告数字，不改代码**。

**W-02 · 交付方在交付态上的一次全量串行为红。** `D:/tmp/b12-m3-r11/serial-2.log`（03:22，2390 用例）末段 `tests 2390 / pass 2388 / fail 1`，失败为 `tests/unit/b12/946-r7-regressions.test.mjs:265` 的 `assert.equal(calls.length, 2)`（实际 0），用例 `946 r7 F-09 P 同一 UID 双请求合并且 fetchUser 正确解包`，耗时 10.7 ms。0 次请求＋10.7 ms 说明连接未到达本机回环服务端（`httpGet` 以 `status:0/connection` 快速失败），不是断言或业务逻辑错。该用例与本轮改动无调用面交集（r11 测试全部用假句柄、假池，不触 `http-get` 全局代理表），且我同一命令复跑为绿，判为 r7 环回 HTTP 用例的偶发。**不判 FAIL，挂账观察**：若再复现，按 r7 用例自身的端口复用/keep-alive 方向另案修，不并入 r11。

**W-03 · `:67` 这条用例对 cancel 顺序无判别力。** 修前（还原 `cancel` 在 `catch` 之前）我实测 `:67` 仍为 `ok`——因为 `hasEligible===true` 时 rejection 由 `await` 所在 `try/catch` 消费，与 `:12` 的 `catch` 无关。它只对「删掉 `await` 的 try/catch」有判别力。建议报告如实标注其覆盖面（第二种时序的返回契约），避免被当作顺序修复的见证。

**W-04 · 缺一条「反查抛错 → `temporary`」的直接用例。** 该分支已由 `artist-rename-startup.js:56-61` 实现，我用真实装配探针验证可达（§1.3）；但 B12 用例里没有一条经 `startArtistRenameAtStartup` 让 `lookup.resolveNames` 抛错并断言 `skipped.reason==='temporary'` 的用例。若后续有人把两支合并，现有用例抓不住。建议补一条 seq 前缀用例（不阻断本轮）。

## 三、运行记录

| 命令 | 实际输出 |
|---|---|
| `node --test --test-reporter=tap tests/unit/b12/946-r11-port-unavailable.test.mjs` | exit 0，`# tests 5 / # pass 5 / # fail 0`，`duration_ms 348.7612` |
| `node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，`# tests 154 / # pass 154 / # fail 0`，`duration_ms 10858.7306` |
| `node --test --test-concurrency=1` | exit 0，`tests 2390 / pass 2389 / fail 0 / cancelled 0 / skipped 1 / duration_ms 394657.8056` |
| `node --unhandled-rejections=strict D:/tmp/b12-m3-r11/repro.mjs` | exit 0，`{"renamed":0,…,"artist_uncertain"}` |
| `node --unhandled-rejections=strict D:/tmp/b12-m3-r11-review/probe-temporary.mjs` | exit 0，`reason":"temporary"`，`releases=1` |
| 副本复刻修前 `cancel` 顺序（mut1） | exit 1，`:49/:82/:208` 三条 unhandledRejection，`# tests 6 / # pass 5 / # fail 1` |
| 副本复刻修前 `resolveNamesForJob` 单 try（mut1） | exit 1，`not ok 4`，`# tests 5 / # pass 4 / # fail 1` |
| 副本变异 F-01 强制改名（mut1） | exit 1，去掉 `renamed` 行后 `expected: '旧名' / actual: 'NewName'` |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS S6 后发需求对应 — 19 条`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`统计：已实现 153 / 待依赖 3 / 未实现 6`；`PASS BATCH-TABLE B12` |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1816` |
| `node tools/export-contract.mjs --seqs 946,832 --out …` | `SNAPSHOT modules=443 seq=252/2 missing=0 state=20` |
| 12 后缀单文件 >20000 B | `0` |
| 候选指纹（本报告自算） | `FILE=1318 BYTES=6453043 SHA=18c10f92…` |

## 四、结论

| seq | 本轮义务 | 判定 |
|---|---|---|
| 946 | R-07 画师存在性、R-08 作品号反查 | F-03 关闭：两条取槽失败时序均落 `uncertain`/`no_port`，进程 exit 0，无 unhandled rejection；反查取消落 `no_port`、网络类仍 `temporary`；后续画师正常继续 |
| 832 | R-08 启动改名、事务失败边界与播报 | 本轮无新改动；W-02 断言的变异判别力已实测成立，不回归 |

F-03 的代码修法与 `artist-rename-startup.js:45-49` 既有正确顺序一致，不是新增分支；未新增公开面、未新增模块级状态（快照 `state=20`）、未改 `port-pool.cancel()` 语义。W-01／W-02 关闭；新增 4 条 WARNING，其中 W-01 需按交付态重出报告数字。本次审核只写本报告，未改代码、账目（`fill.json`/`rule-table.md`/`debt.md`/`rulings.md`）与交付物。

M3_R11_FIRST_END: closed=1/1 fail=0 warn=4
