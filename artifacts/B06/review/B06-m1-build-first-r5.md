# B06 M1 施工一审增量 r5（只判 F3）

- 对象：二审全量 r1 `B06-m1-build-second-r1.md` §5 F3；整改自述 `report-b06-m1-fix-g.md`（只作线索）。
- 边界：产品代码／用例／账目只读；唯一写入＝本报告与 `D:/tmp/b06-first-r5/**`。
- 判据：`AGENTS.md` 最高要求五项；F3 验收句照二审 r1 §5。

## K1—K10

| 项 | 结论 |
|---|---|
| K1 | **PASS**｜证据＝`src/server/download/size-admission.js:29,39`＋`transfer.js:34`；`1066-stream-truncated-admission.test.js:34-45`；探针 `TRUNC_RUNNER status=failed attempts=1 active=0 final=false leftovers=[]`｜截断即失败，不进完成态 |
| K2 | **PASS**｜证据＝`rg` 扫描 `size_rejected`／`integrity_rejected`／`image.stats(`／`.metadata(` 仅命中 `size-admission.js:14,20,22,28,38`；`verifyStreamed` 调用仅 `transfer.js:34`，装配仅 `domain.js:54`｜完整性/尺寸同处一次判定，无第二校验点 |
| K3 | **PASS**｜证据＝`transfer.js:43-45`→`writer.js:89-97`；`720-reject-release-retry.test.js:83-88`；探针 `TRUNC png_half leftovers=["a"]`（无 `.part-`）｜拒绝即删临时件并清场 |
| K4 | **PASS**｜证据＝`writer.js:91-95`（`stream.closed` 成立即不等 close）；探针 `DISCARD_AFTER_CLOSE settled_ms=1 leftovers=[]`；`720-reject-release-retry.test.js:82`（`activeCount=0`）｜close 已发生即立即落清 |
| K5 | **PASS**｜证据＝`runner.js:39-45`；`720-reject-release-retry.test.js:78-96`（failed→attempts=1→`schedule.size=1`→flush→completed，`fetchCalls=2`）｜按既有失败链重试，不新增策略 |
| K6 | **PASS**｜证据＝`card-resolver.js:16-23,34,40,76`；`1066-temporary-source-wait.test.js:46-70`；探针 429/timeout→`hits=["P"]`、确认失效→`hits=["Y"]`｜临时故障不换站，仅确认失效换源 |
| K7 | **PASS**｜证据＝`source-selection.js:12-16,20,28,44`；`rg "Number\("` 无体积折算（余项为页号/宽高/rowid）；探针 null／`''`／abc／NaN／0／-5 均 `stream=true`｜缺失不折 0，统一安全流式 |
| K8 | **PASS**｜证据＝download 定向 `102/102`；全量复跑 `1610 pass / 0 fail / 1 skip`；受控扩展名 `COUNT=0`；四校验器末行 `PASS V1–V7`／`PASS SCHEDULE`／`PASS BATCH-TABLE B06`／`PASS ZERO-READER keys=1329`｜首跑 1 例无关计时抖动，单跑绿 |
| K9 | **PASS**｜证据＝`rg "^import" src/server/download` 均为公开入口；`rg "extends" src/server/download tests/unit/download tests/integration/download` 零命中；快照 `state=2`（`main.js:52`、`artist-focus.js:4`）｜改面各承一义务，无未登记全局态 |
| K10 | **PASS**｜证据＝I1：四文件名全列（误数见 O-1）；I2：`red.mjs` 输出 `METADATA_ONLY wouldPass=true`／`DECODE_ONLY fail=pngload_buffer: end of stream`／`CLOSE_STATE secondWait=close_never_fired`；I3：download 定向 `102/102`；I4：对 r4 仅 6 既有源码＋1 既有用例改写＋4 新用例（生时晚于 r4），`.abort(` 零命中，快照 `seqMissing=[]` 14/14｜增量资格成立 |

## 观察

- O-1（记录层）：整改自述写「新增 3 个用例文件共 9 条」，实为 4 个（`1066` 三个＋`720` 一个），四文件名均已列全，属计数笔误；建议收口时更正，不改结论。
- O-2（回归）：首轮全量 `node --test` 在 `tests/integration/account-health/runner-evidence.test.js:150` 报 1 例计时抖动（`0 !== 200`），单跑 `7/7` 绿、第二轮全量 `0 fail`；与 F3 无关。
- O-3（范围）：候选含 r1-F 的 F1／F2／F4／F5／F6 字节，本轮按派单只判 F3；其余覆盖面由后续轮次与二审全量承接。

B06_M1_BUILD_REVIEW: PASS 10 / FAIL 0
