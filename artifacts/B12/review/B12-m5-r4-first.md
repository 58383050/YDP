# 一审（增量复审）：B12 M5 r4

**结论：通过（PASS）**

BATCH=B12　SEQ=946,960,857　模式=REVIEW.md §4.2 锁定问题池增量复审
判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：功能完整／模块化（四子条＋单文件 ≤20000 B）／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间，五项同时成立。

## 0. 候选与基线核对

- 候选指纹独立复跑 `node D:/tmp/b05-fp.cjs`：`FILE=1350 BYTES=97061 SHA=915a0627d157cd13f57fd618e462daced3e7331abb499354858a9bb941c9d12c`，与派单逐字一致。
- 本轮 Diff 实测仅 5 个文件（18:29—18:43 修改）：`src/server/platform/port-pool.js`、`src/server/wiring/download-domain.js`、`src/server/wiring/artist-rename-startup.js`、`tests/unit/b12/946-port-pool-query.test.mjs`、`tests/integration/b12/946-success-window-original-port.test.mjs`；无越界改动。
- 整改报告 `artifacts/B12/m5-r4.md` 末行 `seq=3/3 gate=PASS`；红态取自二审 `B12-m5-r3-second.md`（`closed=3/5 fail=2`）。
- 本轮只核 F-01、F-02 根因与 Diff／消费方联动；F-03／F-04／F-05 与 960／857 仅纳入回归。

## 1. F-01 同时段成功证据窗口 —— 已闭合

修法：

- `src/server/wiring/download-domain.js:38`：组合根内常量 `SUCCESS_WINDOW_MS = 15 * 60 * 1000`（显式 `[选择]`，原件未给秒数；不进 `limits`、不设配置项）。
- `src/server/wiring/download-domain.js:89-92`：`successEvidence(accountUid) => pool.hasSuccessSince(Math.max(startedAt, clock() - SUCCESS_WINDOW_MS), { accountUid })`，下界随当前时钟推进，隔日旧成功自然落到窗口外。
- 读面仍是既有 `pool.hasSuccessSince(since, { accountUid })`（`port-pool.js:290`），唯一写点仍是 `run()` 的 `outcome === 'ok'`（`port-pool.js:337`）；无第二套成功记录或窗口。
- 生产时钟一致：`main.js:78` `clock = () => Date.now()`，`main.js:105` `createPortPool()` 默认 `now = () => Date.now()`，二者同为墙钟毫秒，窗口比较有效。

独立复跑（我自建 harness，真实 `createDownloadWiring`＋真实 `createPortPool`＋真实 `createRecordFetcher`＋`MockAgent`＋受控时钟，`D:/tmp/b12-m5-r4-verify.mjs`）：

```text
NO_SUCCESS status=failed_temporary result="source_deferred" wire=[{"path":"/ajax/illust/9402/pages","port":7911,"sameCookie":true}]
STALE sameAccount=true currentBatch=false
STALE_SUCCESS status=failed_temporary result="source_deferred" wire=[{"path":"/ajax/illust/9403/pages","port":7911,"sameCookie":true}]
CURRENT sameAccount=true candidates=7911,7912
CURRENT_SUCCESS status=unavailable_confirmed result="card_source_unavailable" wire=[{"path":"/ajax/illust/9407/pages",...},{"path":"/ajax/illust/9407","port":7911,...},{"path":"/ajax/illust/9407","port":7912,...}]
```

前一天的成功（`currentBatch=false`）不再放行：`STALE_SUCCESS` 只发初查、保持 `failed_temporary`、不发确认探测；同时段真实成功（`CURRENT_SUCCESS`）仍走两口确认并置 `unavailable_confirmed`。

可运行证据（用例名）：

- `946 陈旧成功不构成同批证据：隔日成功仍保持 failed_temporary，不发确认探测`（integration:159，断言 `reason==='source_deferred'`、`status==='failed_temporary'`、`probes=[]`、`wire=[]`）
- `946 同时段成功允许确认：窗口内真实成功 → 多口一致后置 unavailable_confirmed`（integration:172，防「窗口过紧」回归）

## 2. F-02 原口始终置首 —— 已闭合

修法：

- `src/server/platform/port-pool.js:41-49`：新增唯一排序实现 `orderExistencePorts(originalPort, ports, maxPorts = EXISTENCE_PORT_COUNT)`——原口**始终**置首（即使已在池列表内），其余按池序去重，截断到上限；`originalPort == null` 保持池序。
- `src/server/wiring/download-domain.js:40-42`：作品级确认口改走该函数，不再自行成形候选列表。
- `src/server/wiring/artist-rename-startup.js:27-29`：画师侧原手写「原口在列表外才置首」同步改为同一函数，删除本地成形，单一实现两处消费。

独立复跑（同上 harness，先占满 7911 的并发槽使初查获授 7912，复核仅 7912 回 present）：

```text
ORIGINAL_ORDER status=available result="source_deferred" wire=[{"path":"/ajax/illust/9404/pages","port":7912,"sameCookie":true},{"path":"/ajax/illust/9404","port":7912,"sameCookie":true}]
```

复核先回原口 `7912` 命中 present、保持 `available`，未再访问备用口 `7911`（旧逻辑会先打 `7911` 吃 403 提前中止）。

可运行证据（用例名）：

- `946 原口始终置首：初查获授 7912 时先回 7912，命中 present 后不再访问备用口`（integration:187，断言 `pages=[{port:7912}]`、`probes=[7912]`、`wire=[{port:7912,cookie:true}]`、`status==='available'`）
- `946 存在性口排序：原口始终置首，已在列表内也不落到备用口之后`（unit port-pool-query:59，五组断言覆盖列表内／列表外／`null`／去重／六口截断）

## 3. 回归（F-03／F-04／F-05、960、857）

同一 harness 复跑确认既有闭合项未回归：

- `WRONG_PID status=failed_temporary`（P 正文 PID 不匹配不判 present，F-03）。
- `PENDING result=work_linked_page_pending status=unavailable_confirmed`；`REVISIT result=revisited ... status=available`；`VERSIONED result=versioned ... status=available`；`RECOVERED_DOWNLOAD ... created:true`（F-04）。
- `EXPORTS createWorkExistenceProbe,createWorkProbeWithPort,createWorkStatus`（F-05，仍只三个生产导出）。
- B12 套件含 960／857 用例，全部通过（见门禁）。

## 4. 结构（最高要求 2—5）

- **单一职责**：`orderExistencePorts` 是 `port-pool` 的纯函数，只回答「候选口如何排序」，随端口池职责共灭；`SUCCESS_WINDOW_MS` 只在下载组合根内消费，随下载装配共灭。
- **依赖接口**：`orderExistencePorts` 为 `port-pool` 导出函数，`download-domain.js:12,42` 与 `artist-rename-startup.js:6,29` 只经签名消费，未读池内部字段；`hasSuccessSince` 唯一生产读点 `download-domain.js:89`。
- **组合优先**：3 个变更源文件 `extends` 命中 0。
- **状态纪律**：3 个变更源文件 `@state-holder` 命中 0；`SUCCESS_WINDOW_MS` 为工厂内常量，排序函数无状态；归属快照 `state=20` 未变。
- **同一事实单一表示**：口数上限只在 `EXISTENCE_PORT_COUNT`，排序只在 `orderExistencePorts`，成功窗口只在 `download-domain` 一处常量。
- **体积**：`port-pool.js` 15885 B、`download-domain.js` 5187 B、`artist-rename-startup.js` 2613 B、两个测试 3201／7199 B，均 ≤20000 B；全仓 `CODE_COUNT=0`，最大代码文件 19912 B。

## 5. 门禁（独立复跑，Node v24.21.0）

- 新增用例文件：`tests/integration/b12/946-success-window-original-port.test.mjs` → `# tests 3 / # pass 3 / # fail 0`。
- 定向 946＋960＋857（857 实际路径在 `tests/integration/b12`）：`# tests 152 / # pass 152 / # fail 0`。
- B12 套件：`tests 288 / pass 288 / fail 0`。
- 全量串行 `node --test --test-concurrency=1`：`tests 2533 / pass 2532 / fail 0 / skipped 1`（412 s）。
- 四校验器：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12`（153／3／6）；`PASS ZERO-READER keys=1830`。
- 归属快照：`SNAPSHOT modules=447 seq=256/3 missing=0 state=20`。
- 候选复核：取证后复跑指纹仍为 `SHA=915a0627…c9d12c`。

## 6. WARNING（不阻断）

- **W-01　15 分钟窗口是 `[选择]` 策略**：原件未给秒数，15 分钟为保守上界；若一次长抓取的成功落在 15 分钟前，本次删除确认会被推迟为 `failed_temporary`（失败安全，不误删）。窗口长度后续可单点调整（`download-domain.js:38`）。
- **W-02　原口无条件置首的边界**：若原口在初查与复核之间转为不可用（如冷却），`orderExistencePorts` 仍把它排第一，`acquire(onlyPort)` 取不到口即 `inconclusive`，本次确认中止而不改试健康备用口（失败安全，可延后确认）。正常同步流程中原口刚释放、发生概率低，属未证实风险。

## 7. 结论

- F-01、F-02 两项二审阻断根因均闭合，均有真实下载装配／真实端口池的独立复跑与可运行用例证据。
- F-03／F-04／F-05 与 960／857 未回归；结构、体积、状态、门禁全绿。
- 本轮通过；两条 WARNING 均不阻断，建议主控按观察挂账。

B12_M5_R4_FIRST_END: closed=2/2 fail=0 warn=2
