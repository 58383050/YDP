# 一审（增量）：B12 M3 r5

范围：只判 F-02 第 4 轮（触发点重设计）是否闭合，兼核 W-01／W-02／W-03 与 item 8 联动；已通项不重开。候选 `artifacts/B12/m3-r5.md`，代码为当前工作区未提交状态。

**结论：F-02 闭合（closed=1/1，fail=0）。** 装配链已无自调度，组合根在两分支各触发一次且都在资格登记之后；我用真实 `createPortPool()`＋真实 `createPortQualifier()`（真实 TCP 监听 7911—7918）独立复刻生产序，得到 4 次存在性请求、1 次对照请求、`artist_absent`、0 次状态写入。**W-01 仍开放**：交付的“红态”是测试自身调了不存在的 `job.observeExits`，不是缺陷红；且我把 r4 形态重建后跑同一份用例 4/4 全绿，证明该用例无法区分“实现缺失”与“测试写错”。W-02、W-03 已闭合。

## 阻断

无。

## 必核逐项

### 1. 装配不自调度 —— PASS

- 装配链 `src/server/wiring/startup-artist-rename.js:23-38` 只建依赖并返回 `startArtistRenameAtStartup(...)`；签名无 `schedule`。
- `src/server/wiring/artist-rename-startup.js:7-18` 无调度参数，`:19-49` 只创建 `lookup`／`existenceCheck`／`job`，`:49` 直接 `return job`，没有起跑调用。
- 调度原语检索：

```text
$ rg -n "setTimeout|queueMicrotask|setInterval" src/server/wiring/startup-artist-rename.js src/server/wiring/artist-rename-startup.js src/server/wiring/artist-rename.js src/server/wiring/artist-existence-control.js src/server/identity/artist-existence.js src/server/identity/artist-rename-service.js src/server/identity/work-artist.js
exit=1（零命中）
```

- 返回面与“装配后不自动跑”用同一探针分别跑当前实现与旧实现重建（未调用 `run()`，等 80 ms；`run` 入口观测＝`library.repo.listFolders`）：

```text
$ node <临时探针> '<当前工作区>'
… afterWiring 80ms: listFolders= 0 listArtists= 0 surface= ["run"]
$ node <临时探针> '<旧实现重建副本>'
… afterWiring 80ms: listFolders= 1 listArtists= 0 surface= ["run"]
```

  当前实现装配后 80 ms 内 `run` 入口零进入；旧实现同一探针进入 1 次。这是“不自调度”的判别性证据（注意：不能用“存在性请求数”判，旧实现自调度发生在资格前、无端口时同样 0 请求）。

### 2. 组合根唯一触发 —— PASS

- 装配一次：`src/server/main.js:392-399`。
- 有登录态分支：`:402-405` 在 `observeExits()` → `qualifyPixivPorts(auth.accountUid)` 之后 `.then(() => artistRenameJob.run())`。
- 无登录态分支：`:411-412` 在刷新链首步 `.then(() => artistRenameJob.run())`。
- `run()` 全仓只此两处，且分属同一三元表达式的互斥分支：

```text
$ rg -n "\.run\(\)" src/server/wiring src/server/main.js
src/server/main.js:405:        .then(() => artistRenameJob.run())
src/server/main.js:412:        .then(() => artistRenameJob.run())
```

### 3. 生产序真的会发请求 —— PASS（交付用例的判别力另见 W-01）

不复用手工 `run()`，用真实池＋真实核验器复刻 `observeExits → qualifyPixivPorts → run`：

```text
$ node <临时探针>   # 真实 createPortPool() + createPortQualifier()，真实 TCP 监听 7911—7918
preQualify existence= 0 surface= ["run"]
qualifiedPorts= [7911,7912,7913,7914]
postRun existence= 4 control= 1 states= 0
result= {"renamed":0,"skipped":[{"artistId":1,"from":"旧名","reason":"artist_absent"}]}
```

- 资格登记前 0 请求；登记后 `pool.existencePorts()` 取到 4 口，存在性请求 4 次（每口一次）、对照 1 次，判 `absent`、未改名、未写状态。
- 资格步骤与生产同落点：`src/server/platform/port-qualification.js:110-112` 的 `qualifyPort` 最终就是 `pool.setQualification(port, evidence)`，与用例 `tests/unit/b12/946-composition-ports.test.mjs:91-93` 的替身等价。
- 交付用例本身（`tests/unit/b12/946-composition-ports.test.mjs:95-112`）确实用真实池、真实装配、生产导出的 `run()`，断言存在性请求＝PORTS、对照 1 次、`artist_absent`、`states=[]`；但它没有观测“装配后 `run` 入口是否被自调度进入”，故不能单独证明触发点（见 W-01）。

### 4. 回退要求 —— PASS

- 有登录态：`src/server/main.js:405-407` `.then(run)` → `.catch(console.error('artist rename startup failed'))` → `.then(startRound)`；无登录态同型 `:412-414`。
- `run` 是 `async function`（`src/server/wiring/artist-rename.js:86`），抛错走 rejection，被 `:406`／`:413` 捕获后返回 `undefined`，链继续 `startRound → crawlStartup.register → runTasks → pump`；`dpy`／`similarity` 在 `:420-424` 的 `roundJob.then(...)` 之后，仍会执行。

### 5. W-01 —— 仍开放（红态无效，用例不具判别力）

- 交付红态是 `TypeError: job.observeExits is not a function` / `job.refreshRound is not a function`（`artifacts/B12/m3-r5.md` §2）。这是测试调用了装配从未导出过的内部方法，属**测试写错**，不是“实现缺触发点”的红。它不能区分「实现缺失」与「测试写错」——恰恰是后者。
- 更强证据：按 r4 报告三处落点重建旧实现（装配函数加 `schedule: (fn) => setTimeout(fn, 0)`；启动装配末尾 `schedule(() => job.run())`；其余为当前工作区副本），跑**本轮交付的同一份用例**：

```text
$ node --test --test-reporter=spec --test-timeout=6000 tests/unit/b12/946-composition-ports.test.mjs   # 旧实现副本
✔ 946 生产触发序：资格登记后由组合根触发一次，真实请求判 absent 不改名 (4.0791ms)
✔ 946 资格未登记：组合根链触发后落 uncertain no_port，链后续步骤仍执行 (0.3345ms)
✔ 946 无登录态：刷新链后组合根触发一次，不抛错且不改名 (0.2978ms)
✔ 946 对照缺失：不发对照请求，组合根触发后作业落 uncertain (1.3107ms)
ℹ tests 4 / pass 4 / fail 0
```

  原因：用例在 `:86` 自己 `await job.run()`，旧实现的自调度 `setTimeout` 落在断言之后；`steps`（`:83-87`）是测试自己 push 的，等于自证顺序。故“绿”不能证明触发点已修。
- 补一条即可判别（建议并入 `:100` 之后、`qualify()` 之前）：装配后等一个宏任务，断言 `library.repo.listFolders` 未被调用（`run` 入口零进入）；实测该断言在当前实现为 0、旧实现为 1，能区分。**不要**用“存在性请求数＝0”代替——旧实现自调度发生在资格前，无端口时同样是 0 请求，不具判别力。
- 按 REVIEW.md §1，F-02 的义务已落地且有独立可运行证据，故本项记 WARNING 不记 FAIL；但测试先行要求的“红态可复现”在本轮未成立。

### 6. W-02 —— 已闭合

- `src/server/identity/work-artist.js:5-14` 的 `failed(source, workId)` 只返回 `{ok:false, reason:'temporary', source, workId, name:'', accountUid:''}`，不再接收适配器结果、不再透传 `outcome`。
- 无消费方读它：`rg -n "resolveWorkArtist" src tests` 仅 `src/server/identity/artist-rename-service.js:12`，该处只读 `resolved.ok`／`resolved.reason`／`resolved.accountUid`／`resolved.name`。
- 用例 `tests/unit/b12/946-work-artist-reverse.test.mjs:88-110` 对缺失客户端、`http_404` 失败、空作品三种结果都断言 `'outcome' in ... === false`；实测 7/7 绿。

### 7. W-03 —— 已闭合

- 两个 946 单测已无 `schedule` 参数：

```text
$ rg -n "schedule" tests/unit/b12/946-composition-ports.test.mjs tests/unit/b12/946-production-injection.test.mjs src/server/wiring/startup-artist-rename.js src/server/wiring/artist-rename-startup.js
exit=1（零命中）
```

- 其余 `schedule:` 命中均在 832 的 `createLibraryServices` 夹具（库域自己的调度接缝），与本链无关。

### 8. 联动 —— PASS（附 W-04）

- 无重复装配：`createStartupArtistRenameWiring` 一次 import（`src/server/main.js:47`）、一次调用（`:392`）；`artistRenameJob` 只用于 `:405`／`:412`。
- 无死代码：`publishPanel` 有 3 处消费（`src/server/http/routes.js:107`、`src/server/main.js:85`、`:398`）；`identifyBaseUrl`（`:362`）被 `src/server/http/routes.js:148` 消费；`identityAccounts`／`archiveConfirmedOf`（`:87-88`）被 `src/server/account-health/routes.js:14,24-25` 消费。
- `port-pool.js` 只读面未被二次改动：文件 mtime `20:29:33`，早于本轮改动（`20:54:30` 起）；`existencePorts`（`src/server/platform/port-pool.js:246-256`）只 `ports.get`＋`portAvailableForTask`（`:122-128`）纯读，不登记新口、不改资格。
- 用例：946 相关 11/11、定向 gate 121/121、832 全量 27/27，均 0 fail（输出见文末）。

## 警告

### W-01（开放）红态无效且用例不具判别力

证据与修法见上文 §5。要点：红态是测试侧 `TypeError`；同一用例在重建的旧实现上 4/4 全绿；缺“装配后 `run` 入口零进入（`listFolders` 未被调用）”的判别性断言。

### W-04（新，低）`main.js` 为 CRLF＋BOM，占掉 20 KB 余量且 diff 不可逐行审

```text
$ # 字节统计
bytes=19941 crlf=426 bom=True
```

- `git diff --numstat -- src/server/main.js` → `426 416`：整文件重写，`git diff` 默认看不出真实改动；加 `--ignore-cr-at-eol` 后才露出本轮约 20 行真实变更。
- 纯换行/BOM 开销 ≈ 429 B；按 LF 归一后约 `19512 B`。当前 `19941 B` 距 `20000 B` 仅 59 B，任何后续小改都会先撞体积上限（最高要求 2 要求编码前预拆，不做事后拆）。
- 建议提交前把 `main.js` 归一为 LF、去 BOM；这不是功能缺陷，不阻断本轮。

### W-02（已闭合）

见 §6。

### W-03（已闭合）

见 §7。

## 观察项（不阻断，不计数）

- **启动刷新串行等待改名作业**：`src/server/main.js:405` 的 `run()` 完成后才 `:407` `startRound()`。画师多时启动刷新（dpy／similarity 续跑）被改名作业整体推迟；若希望并行，可 `void artistRenameJob.run().catch(...)` 后立即 `startRound`，仍满足“资格后触发一次”。本轮不改，记录备查。
- **启动后才登录的会话**：`src/server/main.js:136` 的 `onBound` 只登记端口资格、不触发改名；该会话内启动改名保持 `no_port` 空转，下次重启生效。与“启动作业”的设计一致，记录备查。
- **用例的资格步骤是等价替身**：用例用 `pool.setQualification`（`tests/unit/b12/946-composition-ports.test.mjs:91-93`）代替 `qualifyPixivPorts`；因真实 `qualifyPort` 的最终落点同为 `setQualification`（`src/server/platform/port-qualification.js:110-112`），接缝等价；我已用真实核验器独立复核（§3）。

## 复跑记录（实际输出）

```text
$ node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js
# tests 121 / # pass 121 / # fail 0 / # cancelled 0 / # skipped 0 / # todo 0

$ node --test --test-reporter=spec tests/unit/b12/946-composition-ports.test.mjs
✔ 946 生产触发序：资格登记后由组合根触发一次，真实请求判 absent 不改名 (4.6042ms)
✔ 946 资格未登记：组合根链触发后落 uncertain no_port，链后续步骤仍执行 (0.3755ms)
✔ 946 无登录态：刷新链后组合根触发一次，不抛错且不改名 (0.345ms)
✔ 946 对照缺失：不发对照请求，组合根触发后作业落 uncertain (1.0916ms)
ℹ tests 4 / pass 4 / fail 0

$ node --test --test-reporter=spec tests/unit/b12/946-production-injection.test.mjs tests/unit/b12/946-work-artist-reverse.test.mjs
ℹ tests 7 / pass 7 / fail 0

$ node --test --test-reporter=tap tests/unit/b12/832-*.test.mjs
# tests 27 / # pass 27 / # fail 0
```

（`D:/tmp/b12-m3r5-red2-*` 为旧实现重建副本，仅用于判别力验证，不改工作区；副本内含 node_modules junction 与 package.json 副本，随临时目录丢弃。）

M3_R5_FIRST_END: closed=1/1 fail=0 warn=2
