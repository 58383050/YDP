# 一审（增量复审）：B12 M5 r3

**结论：通过（PASS）**

BATCH=B12　SEQ=946,960,857　模式=REVIEW.md §4.2 锁定问题池增量复审
判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：功能完整／模块化（四子条＋单文件 ≤20000 B）／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间，五项同时成立。

## 0. 候选与基线核对

- 候选指纹独立复跑 `node D:/tmp/b05-fp.cjs`：`FILE=1349 BYTES=96970 SHA=173f9ab927154ecac5490cfa5b26bd7838927be65526942595a7369381d176df`，与派单逐字一致。
- 本轮 Diff 实测仅 11 个文件（`src/tests` 中 17:22—17:40 修改）：`work-status.js`、`failure.js`、`port-pool.js`、`card-resolver.js`、`download/domain.js`、`wiring/download-domain.js`、`admission.js` 与 4 个测试文件；无越界改动。
- 整改报告 `artifacts/B12/m5-r3.md` 末行 `seq=3/3 gate=PASS`；红态取自二审 `B12-m5-second.md`（`closed=4/9 fail=5`）。
- 本轮只核 F-01—F-05 根因、Diff 与直接消费方联动、结构／门禁；960／857 二审已闭合，未重开。

## 1. F-01 同批成功证据 —— 已闭合

修法（三处单一职责分工）：

- `src/server/platform/port-pool.js:48-51,273-284,327`：`createPortPool` 闭包内有界 `successLog`（上限 64）；唯一写点是 `run()` 在 `outcome === 'ok'` 时 `recordSuccess(port, task.accountUid)`；读面 `hasSuccessSince(since, { accountUid })`。
- `src/server/wiring/download-domain.js:34,87`：组合根 `startedAt = clock()`，注入 `successEvidence: (accountUid) => pool.hasSuccessSince(startedAt, { accountUid })`；`main.js:202-214` 确以 `clock` 与共享 `platformPool` 装配。
- `src/server/platform/works/work-status.js:232-236`：`settle` 在进多口确认前消费 `successEvidence(accountUid)`；为 false 时 `markTemporaryFailure(..., { outcome: 'no_batch_success' })` 并返回 `temporary`，不发探测。`failure.js:37` 将该观测归入 `TEMPORARY`。

独立复跑（我自建 harness，真实 `createDownloadWiring`＋`createPortPool`＋真实 sqlite `work_source`，`D:/tmp/b12-m5-r3-verify.mjs`）：

```text
ONE result={"accepted":true,"created":false,"reason":"source_deferred","taskId":null} ... status=failed_temporary
PRE_SUCCESS evidence=false
BATCH_SUCCESS outcome=ok evidence=true ports=[7911]
TWO ... wire=[{"path":"/ajax/illust/9402/pages","cookie":true},{"path":"/ajax/illust/9402","cookie":true}] status=unavailable_confirmed
```

无任何成功时 `ONE` 保持 `failed_temporary`；`pool.run` 记一次同账号成功后才允许 `TWO` 置 `unavailable_confirmed`。

可运行证据（用例名）：

- `946 作品级：无同批成功证据不置失效；有同批成功才确认`（unit:332，断言无证据时 `acquire.calls=[]`、有证据才 `absent`）
- `946 下载面：无同批成功证据不确认删除，保持 failed_temporary`（integration:256，断言 `probeCalls=0`）
- `946 同批成功事实只由 run 记录，并按账号过滤`（unit port-pool-query:30）

## 2. F-02 初查／复核身份一致 —— 已闭合

修法：

- `src/server/download/card-resolver.js:43-46,58-66`：P 初查改走 `fetchWithEgress(identity, fn)`，`identity = { accountUid: s.accountUid, cookies: s.cookies }`；失败交 `settleFailure` 时带 `{ outcome, port: fetched.port, identity }`。
- `src/server/wiring/download-domain.js:36-41,43-68,74-84`：`existencePortsFor(accountUid, originalPort)`＝原口优先＋同账号合格备用口（总数 ≤ `EXISTENCE_PORT_COUNT`）；`withEgress` 经 `pool.acquire({..., accountUid})`；`probeFor(identity)` 让 P 探测带同一会话 `cookie`。
- `src/server/platform/works/work-status.js:186-206`：`createWorkProbeWithPort` 用调用方 identity 生成探测，`acquire(onlyPort, identity?.accountUid ?? null)`。
- `src/server/platform/port-pool.js:113,219-225,235`：`existencePorts`／`acquire` 均按 `accountUid` 过滤。

独立复跑（同上 harness）：

```text
ONE ... acquire=[{"onlyPort":null,"port":7911,"accountUid":"download-account"}] wire=[{"path":"/ajax/illust/9402/pages","cookie":true}]
TWO ... acquire=[{"onlyPort":null,"port":7911,"accountUid":"download-account"},{"onlyPort":7911,"port":7911,"accountUid":"download-account"}] wire=[...,{"path":"/ajax/illust/9402","cookie":true}]
otherAccountPorts=[7912]   （different-account 的口不进入 download-account 的确认串）
```

初查与两次探测均经池、带 Cookie、账号一致；`7912` 属 `different-account`，被排除。

可运行证据（用例名）：

- `946 作品级：确认串复用初查身份与原口，备用口按 accountUid 过滤`（unit:348，断言 `acquire.calls` 与 `cookie` 头）
- `946 下载面：初查与确认复用同一会话身份与原口`（integration:278，断言初查 `cookies`／`egress` 与探测 identity）
- `946 存在性口按账号过滤，不同账号不得混入同一次确认`（unit port-pool-query:49）

## 3. F-03 Pixiv 正文 PID 严格匹配 —— 已闭合

修法 `src/server/platform/works/work-status.js:76-80`：

```js
const payload = observation.body?.body ?? observation.body;
if (observation.status === 200
    && (sameId(payload?.id, observation.sourcePid)
      || sameId(payload?.illustId, observation.sourcePid))) {
  return present('illust_id');
```

删除了 `payload?.illustId != null` 宽松分支；不匹配走 `inconclusive('id_mismatch')`，不 `present`、不触发 `recover`。独立复跑：`WRONG_PID requested=9402 returned=9403 settle=temporary status=failed_temporary`。

可运行证据（用例名）：

- `946 作品级 P：正文 PID 不匹配不得判 present、不得提前恢复`（unit:181，含匹配样本 `present`／`available` 对照）
- `946 下载面：P 正文 PID 不匹配不得判 present（保持 failed_temporary）`（integration:313）

同类排查：全仓 `rg "illustId != null"` 无命中，Y／D 均为严格 `sameId`，无第二处宽松 ID 分支。

## 4. F-04 正常抓取重访恢复 —— 已闭合

修法 `src/server/platform/works/admission.js:37,41-43,151,159,162`：`createAdmission` 复用既有 `createAvailability(db)`，新增 `recoverIfNeeded(row)`（`row.status !== 'available'` 时 `availability.markRecovered(row.id)`），在 `revisited`（两处）与 `versioned` 返回前调用；写侧仍只经 availability。

独立复跑（同上 harness）：`REVISIT result=revisited sameRow=true status=available`；`AFTER_REVISIT result={"accepted":true,"created":true,...,"taskId":1} status=available`。

可运行证据（用例名）：`946 正常抓取完整重访把 unavailable_confirmed 恢复为 available，并可下载`（integration:338）。

同类排查：`confirmSourceDeletion` 另一调用方 `artist-unavailable.js:56` 只在 `artist-rename.js:143` 的 `verdict === 'absent'` 分支触发，其证据是 R-07 三条件（多口一致＋对照正常＋专属缺失信号，`failure.js:21`），属画师级既有规则，非工作级 R-05 的旁路。

## 5. F-05 收回测试专用导出 —— 已闭合

- `src/server/platform/works/work-status.js` 现仅导出三个生产工厂：`createWorkExistenceProbe`（:142）、`createWorkProbeWithPort`（:186）、`createWorkStatus`（:217）；`classifyWorkSignal`／`needsAbsenceProbe`／`confirmWorkAbsence` 均为文件内函数。
- 生产唯一导入方 `src/server/wiring/download-domain.js:13-18` 只消费上述三工厂；`rg` 无外部导入内部函数。
- `tests/unit/b12/946-work-status.test.mjs:12-16` 只导入三个工厂，全部信号经 `createWorkStatus().settle()` 验证。
- 零读者键从 1832 降至 1830（收 3 导出、增 1 `hasSuccessSince`），与收回一致。

## 6. 结构（最高要求 2—5）

- **单一职责**：`work-status.js` 导出面＝探测／端口绑定探测／状态机，移走「作品级来源行存在性判定与状态联动」三者全部失效；`port-pool` 的 `successLog` 是端口调度事实，随池实例移除即失效。成立。
- **依赖接口**：`work-status.js` 只 import `failure.classifyOutcome` 与 `pixiv-user-verdict.isChallenge`；`card-resolver` 只经注入的 `withEgress`／`workStatus`；组合根只经 `pool.acquire`／`existencePorts`／`hasSuccessSince`。
- **组合优先**：7 个变更源文件 `extends` 命中 0。
- **状态纪律**：`successLog` 是 `createPortPool` 闭包实例状态，非模块级；归属快照 `state=20` 未变。
- **体积**：`work-status.js` 11432 B、`port-pool.js` 15339 B、`admission.js` 14502 B；全仓 `CODE_COUNT=0`，最大代码文件 19912 B（`526-batch-persist.test.js`）。

## 7. 门禁（独立复跑，Node v24.21.0）

- 定向 946＋960＋857：`# tests 146 / # pass 146 / # fail 0`。
- B12 套件：`tests 284 / pass 284 / fail 0`。
- 全量串行 `node --test --test-concurrency=1`：`tests 2529 / pass 2528 / fail 0 / skipped 1`（371 s）。
- 四校验器：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12`（153／3／6）；`PASS ZERO-READER keys=1830`。
- 归属快照：`SNAPSHOT modules=447 seq=256/3 missing=0 state=20`。
- 候选复核：取证后复跑指纹仍为 `SHA=173f9ab9…d176df`。

## 8. WARNING（不阻断）

- **W-01　成功证据窗口是「进程启动以来」而非「同一批次」**：`startedAt = clock()` 取组合根创建时刻（`wiring/download-domain.js:34`），比 R-05 的「同时段」宽；理论上数小时前的一次成功也能满足 `hasSuccessSince`。实际仍须全部端口返回站点专属 `not_found` 才置失效，误删风险有限，属未证实风险。
- **W-02　多账号时成功证据可能永不匹配**：crawl 侧 `successLog` 记 `pixivAuthorization()` 的首个活动账号（`authorization.js:9-21`），下载身份取 `usableSession('P').accountUid`；多 P 账号并存时二者可能不同，`hasSuccessSince(..., { accountUid })` 恒 false → 删除永不确认（只会停在 `failed_temporary`，失败安全）。属未证实风险。
- **W-03　报告措辞过度**：`m5-r3.md` §七称「恢复只有一个入口 `recoverIfNeeded`」，实际 `workStatus.recover`（下载解析成功，`card-resolver.js:74,105`）仍是第二个恢复触发点；二者最终都只调 `availability.markRecovered` 单一写入口，不构成重复规则，属报告表述与代码不符的观察项。

## 9. 结论

- F-01—F-05 五项二审阻断根因均闭合，均有生产面独立复跑与可运行用例证据。
- 960／857 未回归；结构、体积、状态、门禁全绿。
- 本轮通过；三条 WARNING 均不阻断，建议主控按观察挂账。

B12_M5_R3_FIRST_END: closed=5/5 fail=0 warn=3
