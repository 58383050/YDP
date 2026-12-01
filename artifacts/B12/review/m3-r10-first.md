# 一审（增量）：B12 M3 r10

**结论：FAIL。F-03 失败路径未闭合（1 条阻断）；F-01、F-02、F-04、F-05、F-06、F-07 关闭。WARNING 2 条。**

## 候选与范围

HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04` ＋ 工作区未提交改动。本轮新增的 B12 M3 文件均未跟踪：`src/server/identity/{artist-existence,artist-rename-service,work-artist}.js`、`src/server/platform/pixiv-user-verdict.js`、`src/server/wiring/{artist-existence-control,artist-rename-startup,artist-rename,startup-artist-rename}.js`、`tests/unit/b12/`。

取证指纹（`git ls-files -z --cached --others --exclude-standard -- src tests`，去重、按路径字节排序，逐文件 `<内容 SHA-256><两空格><路径><LF>` 拼接后取 SHA-256）：

```
FILE=1317 BYTES=6442925 SHA=b765d41c27ab3b9453803d101a622fba921234c2306ce5f49121f7850005056a
```

只核 `artifacts/B12/review/m3-second-r2.md` 的 F-01…F-07 与本轮 Diff 的直接消费方（端口池、站点适配器、组合根、事务与事件链）。已 PASS 项不重开。

## 一、逐条复核

### F-01 · 关闭

- **判定单一权威**：`src/server/platform/pixiv-user-verdict.js:18-28` 是唯一 P 判定；消费面只有 `src/server/platform/adapters/pixiv.js:104` 与 `src/server/identity/artist-existence.js:29`。`rg -n "userId" src` 余下命中均为协议字段读取，无第二份「什么算存在」的比较。
- **fetchUser 自身核对 UID**：`pixiv.js:104-123`，`present` 只在 `pixivUserVerdict` 返回 `present` 时成立，UID 由判定函数比对；`user_missing`／`challenge`／其它分别映射。
- **四例保留原名**（自跑，`node D:/tmp/b12-m3-second-r2/probe.mjs composition`；该探针 SHA-256 `33e82e65…1fdb97e`，与二审所用一致，仅回放传输层，适配器/端口池/组合根/仓储均取当前候选）：

```
wrongUid     "result":{"renamed":0,"skipped":[{"artistId":1,"from":"Old","reason":"artist_uncertain"}]} "name":"Old","folder":"Old"
topError     "result":{"renamed":0,"skipped":[{"artistId":1,"from":"Old","reason":"artist_uncertain"}]} "folder":"Old"
challenge200 "result":{"renamed":0,"skipped":[{"artistId":1,"from":"Old","reason":"artist_uncertain"}]} "folder":"Old"
mixedUid     trace=[["P","/ajax/illust/101",7911],["P","/ajax/user/88?full=1",7911],["P","/ajax/illust/301",7911],["P","/ajax/user/89?full=1",7911]]
             "result":{"renamed":0,..."artist_uncertain"} "folder":"Old"
```

- **不同 UID 不互相背书**：`src/server/wiring/artist-rename.js:69-71`，`pObservations.size > 1` 直接 `artist_uncertain`；`mixedUid` 中 UID 88 的 `present` 未给 UID 89 的名字背书。
- 用例 `tests/unit/b12/946-r7-regressions.test.mjs:326` 存在，但断言偏弱，见 W-02。

### F-02 · 关闭

```
happyP   trace=[["P","/ajax/illust/101",7911],["P","/ajax/user/88?full=1",7911],["P","/ajax/illust/102",7911]]
         "result":{"renamed":1,"skipped":[]}
missingP trace=[["P","/ajax/illust/101",7911],["P","/ajax/user/88?full=1",7911],["P","/ajax/user/88?full=1",7912],["P","/ajax/user/99?full=1",7911]]
         "result":{"renamed":0,"skipped":[{"reason":"artist_absent"}]}
```

`happyP` 序列恰为 `illust/101 → user/88 → illust/102`；同一 `(P,88)` 在 7911 只发一次。`missingP` 的 7912 是同 UID 的多口复核（每口一次），不构成同口重复。缓存落点 `src/server/identity/artist-rename-service.js:12-16`、`src/server/identity/work-artist.js:46-56,72-73`；用例 `946-r7-regressions.test.mjs:378`。

### F-03 · 未闭合（失败路径阻断）

主体已落地：存在性与对照每次请求都经 `acquireExistencePort` 取槽、`finally` 释放（`src/server/wiring/artist-existence-control.js:7-25`）；候选口来自 `pool.existencePorts()`（`src/server/platform/port-pool.js:213-224`），上限唯一出处 `port-pool.js:39`。`busyAlternates` 下存在性与对照零请求落在被占满的 7911：

```
busyAlternates {"pool":[7911,7912,7913,7914,7915],"saturation":[7911],
 "trace":[["Y","/post.json?tags=id%3A201&limit=20",7912],["Y","/post.json?api_version=2&...",7912],
          ["Y","/artist.json?name=Y_new",7912],["Y","/artist.json?name=Y_new",7913],["Y","/artist.json?name=Y_new",7914],
          ["Y","/artist.json?name=Y_new",7915],["Y","/artist.json?name=Y_new",7916],["Y","/artist.json?name=ControlY",7912]],
 "result":{"renamed":0,"skipped":[{"reason":"artist_absent"}]}}
```

但取槽的**失败分支**把进程打挂：

- `src/server/wiring/artist-existence-control.js:9-12` 在挂 `.catch` 之前调用 `handle?.cancel?.()`；`:13` 的 `handle.wait.catch(() => {})` 位于 `return` 之后，永不执行。
- `src/server/platform/port-pool.js:249-256` 的 `cancel()` 同步 `waiter.reject(err)`（`err.code='cancelled'`）；无 handler 即 unhandled rejection。Node v24 默认按异常退出；`rg -n "unhandledRejection|uncaughtException" src` 无全局兜底。
- 复现（内联脚本，仅用当前候选；池在反查后失去资格，模拟 429 冷却或资格撤销）：

```js
const pool = createPortPool();
pool.setQualification(7911, evidence);
const clientFor = () => ({
  fetchIllust: async () => { pool.setQualification(7911, { ...evidence, listener: false });
    return { ok: true, illust: { sourceWorkId: '88' } }; },
  fetchUser: async () => ({ ok: false, outcome: 'user_missing', user: null }),
});
const job = createStartupArtistRenameWiring({ db, identityRepo, library, clientFor, pool,
  publishPanel: () => {}, httpGet /* 404 + 专属正文 */ });
console.log(await job.run());
```

```
    at Object.cancel (src/server/platform/port-pool.js:253:21)
    at probeWithPort (src/server/wiring/artist-existence-control.js:10:23)
    at confirmArtistAbsence (src/server/identity/artist-existence.js:113:31)
    at existenceCheck (src/server/wiring/artist-rename-startup.js:31:24)
    at renameOne (src/server/wiring/artist-rename.js:78:25)
    at async Object.run (src/server/wiring/artist-rename.js:125:25) { code: 'cancelled' }
Node.js v24.21.0
exit=1
```

- 可达性：反查成功后，存在性复核窗口内该口被 `markRateLimited`（`port-pool.js:307`，429+Retry-After，refresh/crawl 并发触发）或 `setQualification`（`port-qualification.js:105`）改为不合格，`hasEligible` 即为 false。`no_port` 分支本应返回 `uncertain`，实际让服务进程退出；`degraded`／`noQualifiedPort` 两例都没覆盖这条路径（前者反查已失败）。
- 同模式对照：`src/server/wiring/artist-rename-startup.js:46-49` 是先 `handle.wait.catch(() => {})` 再 `cancel`，正确。修法应与此一致（或先挂 catch 再 cancel），不是新增分支。
- 用例缺口：`tests/unit/b12/946-r8-first-port.test.mjs:227` 只注入 `hasEligible: true` 的假句柄；B12 用例内无 `hasEligible: false` 的存在性取槽路径（`rg -n "hasEligible" tests/unit/b12 tests/integration/b12` 仅此一处）。

### F-04 · 关闭

`src/server/identity/work-artist.js:87-93`：Y 的 `fetchPosts` 或 `fetchPostTags` 任一 `!ok` 即 `failed(...)`（`reason:'temporary'`），不再置空名字返回 `ok:true`；`src/server/wiring/artist-rename.js:125` 的 `resolved.ok` 判定使整画师跳过。

```
yTagTimeout {"trace":[["D","/posts/401.json",7911],["Y","/post.json?tags=id%3A201&limit=20",7911],
              ["Y","/post.json?api_version=2&tags=id%3A201&include_tags=1&limit=20",7911]],
             "result":{"renamed":0,"skipped":[{"reason":"temporary"}]},
             "gallery":["Old/D_401 Old.jpg","Old/yande.re 201 Old.jpg"]}
```

用例 `946-r7-regressions.test.mjs:398`（`works`／`tags` 两种失败，`publish` 被调用即抛错）。

### F-05 · 关闭

`src/server/library/renamer.js:161-190`：身份事务是唯一原子边界，`doRename({replayLog:false})` 在事务内执行，失败只在 `catch` 里 `undoOperations` 一次，真实错误原样上抛；逆序执行器唯一（`rename-undo.js:77-90`）。

```
moveFailure {"result":{"renamed":0,"skipped":[{"artistId":1,"from":"Old","reason":"occupied_subdir_file"}]},
             "gallery":["Old/101 p0 Old.jpg","Old/sub/102 p0 Old.jpg"],
             "packages":["Old/101 p0 Old.mpkg","Old/102 p0 Old.bin"]}
moveFailureForwardedBeforeFailure true
```

无 `undo_failed`，真实占用原因保留。用例 `tests/unit/b12/946-r10-transaction-boundary.test.mjs:58`；`identityFailure` 仍报 `identity_write_failed` 且三处文件与身份全回 `Old`（probe 同轮输出）。

### F-06 · 关闭

`renamer.js:51-101`：`planSource` 只规划一层图片，`collectResidual` 递归收集范围外内容，深层目录在新根按原相对路径建、文件原名搬入，旧根与包根由深到浅 `mustEmpty:true` 移除；`rename-undo.js:53-65` 对改名路径的非空目录抛错整次回滚。

```
deepDirectory {"rescan":[],"folders":["P_new"],"result":{"renamed":1,"skipped":[]},
 "gallery":["P_new/101 p0 P_new.jpg","P_new/sub/103 p0 P_new.jpg","P_new/sub/deep/104 p0 Old.jpg"]}
```

深层文件名未变、旧根消失、`scanner.scan()` 不再收录 `Old`。用例 `946-r10-transaction-boundary.test.mjs:102`（扫描）与 `:132`（旧根 `rmdir` 失败 → `renamed 0`、`old_root_busy`、全回滚、无 `P_new`）。我另以真实仓储复核：深层图片本就不入库（扫描只登记一层），改名后 `repo.listFiles` 无陈旧路径，扫描后一致。

### F-07 · 关闭

```
$ rg -n "\bapiVersion\b|\bincludeTags\b" src tests   → exit 1（0 命中）
$ rg -n "res\.egress|\.egress\s*=" src              → exit 1（0 命中）
$ rg -n "\bapplyIdentity\b" src tests
src/server/wiring/artist-rename.js:104   const applyIdentity = () => {
src/server/wiring/artist-rename.js:112     applyIdentity,
src/server/library/renamer.js:161        function renameArtistFolderWithIdentity({ ..., applyIdentity })
src/server/library/renamer.js:185          if (result.renamed) applyIdentity();
tests/unit/b12/946-r7-regressions.test.mjs:54  request.applyIdentity?.();
```

启动工厂 `createStartupArtistRename` 的入参已无 `applyIdentity`（`artist-rename.js:34-44`）；Y 的 `fetchPosts({ tags, pid, limit, egress })` 与独立 `fetchPostTags` 见 `src/server/platform/adapters/yandere.js:37,68-77`。`applyIdentity` 余下命中均为 `renamer.js` 事务的真实消费面，不是死参数。

## 二、报告瑕疵（WARNING）

**W-01 · `m3-r10.md` §8「全量串行 #2」仍标 `PENDING`，日志已完成。** `D:/tmp/r10-final-serial-2.log`（2026-12-01 02:39）末 8 行：`tests 2385 / suites 0 / pass 2384 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 364574.0325`。按派单口径以日志为准，记 WARNING，不据此判 FAIL；报告未更新。

## 三、其他 WARNING

**W-02 · F-01 用例是弱见证。** `tests/unit/b12/946-r7-regressions.test.mjs:373-374` 连续两行同一断言 `assert.equal(result.renamed, 0, item.name)`，且全程未断言 `name`／`folder` 仍为 `Old`。若回归成「改名成功但 `publish` 抛错」，`run()` 的 `catch` 仍使 `renamed=0`，用例不会红。行为本身已由 probe 四例实测覆盖，但用例不足以单独证明「保留原名」。

## 四、附加项

- **`pixiv-user-verdict.js` 是否真实单一权威**：是。两处消费（适配器反查、存在性探测）只做响应映射，无第二份 P 判定；`isChallenge` 也被 Y/D 复用，风控口径同样单点。
- **槽位获取/释放在失败路径**：成功与探测异常路径由 `finally` 释放（`artist-existence-control.js:21-25`）；反查路径 `artist-rename-startup.js:51-57` 同样 `finally`。实测一次 `run()`（含多口复核）后同口可再取满 `AJAX_CONCURRENCY_PER_PORT=3` 个槽：`reacquire3 true`。**未发现泄漏**；但 `no_port` 分支见 F-03 阻断。
- **定向 50/50**：复现，`# tests 50 / # pass 50 / # fail 0`。
- **库回归 149/149**：复现，`tests/integration/library/*.test.js tests/unit/b12/*.test.mjs` → `# tests 149 / # pass 149 / # fail 0`。
- **B12＋平台回归 149/149**：复现，`"tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` → `# tests 149 / # pass 149 / # fail 0`。
- **全量串行 0 fail**：自跑一次复现，`node --test --test-concurrency=1` → `tests 2385 / pass 2384 / fail 0 / skipped 1 / duration_ms 372395.2306`。
- **体积与校验器**：12 后缀 `CODE_COUNT=0`，`src/server/main.js=19553 B`；四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B12`（153/3/6）、`PASS ZERO-READER keys=1816`。
- **组合根直接消费方回归**：`occupiedTarget`（`target_folder_exists`，下一画师 `Second → Y_new`）、`identityFailure`（`identity_write_failed`，全回滚）、`happyY`／`happyD`／`wiki`／`firstPresent`／`nearY`／`degraded`／`multiplePorts`／`noControl`／`noQualifiedPort` 均与二审记录一致，未因本轮改动回退。

## 五、运行记录

| 命令 | 实际输出 |
|---|---|
| `node --test --test-reporter=tap`（定向 8 文件） | exit 0，`# tests 50 / # pass 50 / # fail 0 / # skipped 0` |
| `node --test --test-reporter=tap tests/integration/library/*.test.js tests/unit/b12/*.test.mjs` | exit 0，`# tests 149 / # pass 149 / # fail 0 / # skipped 0` |
| `node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，`# tests 149 / # pass 149 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1` | exit 0，`tests 2385 / pass 2384 / fail 0 / cancelled 0 / skipped 1 / duration_ms 372395.2306` |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，153 已实现 / 3 待依赖 / 6 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1816` |
| `Get-ChildItem src,tests -Recurse -File`（12 后缀 >20000） | `CODE_COUNT=0`，`src/server/main.js=19553 B` |
| `node D:/tmp/b12-m3-second-r2/probe.mjs composition` | exit 0，F-01…F-06 各例输出见上文；探针 SHA-256 `33e82e65c2ad7a3536a2284b090518f0279f4599cb64eed3b302a911d1fdb97e` |
| 内联复现（F-03 失败路径，见上文脚本） | exit 1，`code: 'cancelled'`，栈顶 `port-pool.js:253 ← artist-existence-control.js:10` |

## 六、结论

| seq | 本轮 M3 义务 | 判定 |
|---|---|---|
| 946 | R-07 画师存在性、R-08 作品号反查 | F-01、F-02 关闭；F-03 失败路径阻断 |
| 832 | R-08 启动改名、事务失败边界与播报 | F-04、F-05、F-06 关闭 |

F-07 关闭。七条中六条闭合；F-03 的取槽主体已落地，但 `hasEligible === false` 分支在挂 catch 前 `cancel()`，反查成功后的存在性复核一旦遇到口冷却/资格撤销即 unhandled rejection 退出进程。修法只需按 `artist-rename-startup.js:46-49` 的顺序先挂 catch 再 cancel，并补一条 `hasEligible: false` 的取槽用例。此次审核仅登记本报告，未改代码与账目。

M3_R10_FIRST_END: closed=6/7 fail=1 warn=2
