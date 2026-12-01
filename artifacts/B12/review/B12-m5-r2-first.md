# 一审（增量复审）：B12 M5 r2

**结论：通过（PASS）**

BATCH=B12　SEQ=946,960,857　模式=REVIEW.md §4.2 锁定问题池增量复审
判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：功能完整／模块化（四子条＋单文件 ≤20000 B）／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间，五项同时成立。

## 0. 候选与基线核对

- 候选指纹独立复跑 `node D:/tmp/b05-fp.cjs`：`FILE=1349 BYTES=96970 SHA=947530094c3d50ec8f3b512c8b3f951854a49129518b23bd0653af9ace067ff3`，与派单逐字一致。
- 相对 r1 仅 3 个文件变更，无越界改动：`src/server/platform/works/work-status.js`（10551 B）、`tests/unit/b12/946-work-status.test.mjs`（9206 B）、`tests/integration/b12/946-work-status-download.test.mjs`（9506 B）。
- 整改报告 `artifacts/B12/m5-r2.md` 末行 `seq=3/3 gate=PASS`，红态可复现（临时回退两处实现 → 6 fail，绿态恢复）。
- 本轮只核 F-01、F-02 根因闭合、本轮 3 文件 Diff 与直接消费方联动、结构／门禁；r1 已成立的其余 7 项未重开。

## 1. F-01 闭合（P 存活 envelope）—— 已闭合

修法（`src/server/platform/works/work-status.js:74-80`）先取响应自身 body 层，再按 id／illustId 判 present：

```js
74  // P 的真实响应是 envelope：{error, message, body:{illustId, id, userId, …}}（R-06 实测样本）。
76  const payload = observation.body?.body ?? observation.body;
77  if (observation.status === 200
78      && (sameId(payload?.id, observation.sourcePid) || payload?.illustId != null)) {
79    return present('illust_id');
```

独立复跑 `node D:/tmp/b12-m5-r2-verify.mjs`（真实 `createWorkExistenceProbe`＋`createWorkStatus`＋`createCardResolver`＋真实 sqlite `work_source.id`）：

- P 存活 envelope `{"error":false,"message":"","body":{"illustId":"1107960","id":"1107960"}}` → `{"deferred":true}`，P 行保持 `available`（r1 时误写 `failed_temporary`）；探测 URL 实为 `https://www.pixiv.net/ajax/illust/1107960`。
- P 缺失 envelope（404＋`{"error":true,"message":"","body":[]}`）→ P 行 `unavailable_confirmed` 并换站成功。
- 反例全部 `inconclusive`：裸 404、错路由、半读、challenge 403、429、401。

可运行证据（用例名）：

- `946 作品级 P：真实 envelope 经探测面（httpGet→解析→分类）判 present，不是 read_failed`（unit:90）
- `946 作品级 P：真实 404 envelope 经探测面判 not_found；403/429 challenge 不判缺失`（unit:105）
- `946 下载面：P 存活作品按真实 envelope 判 present，保持 available（不写 failed_temporary）`（integration:146）

## 2. F-02 闭合（D 永久缺失臂）—— 已闭合

修法（`src/server/platform/works/work-status.js:110-117`）将 Y／D 的 `200+[]` 一并纳入缺失复核（P 仍不接受）：

```js
113 export function needsAbsenceProbe({ source, outcome, works } = {}) {
114   if (outcome === 'http_404') return true;
115   if (outcome !== 'ok' || !Array.isArray(works) || works.length !== 0) return false;
116   return source === 'Y' || source === 'D';
117 }
```

独立复跑：

- D 取件 `200+[]` → 探测打 `https://danbooru.donmai.us/posts/121706011.json`（2 口各一次）→ 回 404＋`RecordNotFound` → D 行 `unavailable_confirmed`，`resolveCard` 返回 `null`。
- D 确认途中 403 challenge → `{"deferred":true}`、D 行 `failed_temporary`，不置失效。
- Y `200+[]` 回归 → 探测打 `https://yande.re/post.json?tags=id%3A…&limit=1` → Y 行 `unavailable_confirmed`。

可运行证据（用例名）：

- `946 作品级：Y 与 D 的 200+[] 都进缺失探测；P 的 200+[] 不是缺失信号`（unit:192）
- `946 下载面：D 的 200+[] 经 /posts/<id>.json 多口确认后置 unavailable_confirmed`（integration:172）
- `946 下载面：D 确认途中遇 403 challenge 中止，记 failed_temporary、不置失效`（integration:197）
- `946 下载面：Y 的 200+[] 经 /post.json 多口确认后置 unavailable_confirmed`（integration:219，兼闭合 r1 W-03）

## 3. 判定顺序与共用性（无回归）

- `classifyWorkSignal` 判定顺序未变，且「正文必须读完」前置：错路由（`:58`）→ `errorKind` 先行（`:62`）→ `status=0`（`:63`）→ 半读 `readComplete===false`（`:64`）→ 登录（`:65`）→ challenge（`:66-68`）→ 站点信号（`:70-107`）。
- `classifyOutcome('http_404')` 不再抛 `unknown_outcome`：unit:51-55 断言 `classifyOutcome('http_404') === 'temporary'`、`isConfirmedDeletion('http_404') === false`。
- 故障分类仍唯一入口 `platform/failure.js#classifyOutcome`；风控仍 `pixiv-user-verdict.js#isChallenge`；状态写入仍只经 `platform/works/availability.js`。作品级与画师级共用同一 `classifyOutcome`／`isChallenge`／写入口／端口事实，无第二套故障分类。

## 4. 结构（最高要求 2—5）

- **单一职责**：`work-status.js` 导出 6 个（`classifyWorkSignal`／`needsAbsenceProbe`／`confirmWorkAbsence`／`createWorkExistenceProbe`／`createWorkProbeWithPort`／`createWorkStatus`），移走「作品级来源行存在性判定与状态联动」→ 六个全部失效；不写库、不做路由、不碰 UI。成立。
- **组合优先**：3 个变更文件 `extends` 命中 0。
- **状态纪律**：3 个变更文件 `@state-holder` 命中 0；归属快照 `state=20`（与 M3／M4 一致，未新增）。
- **体积**：`work-status.js` 10551 B、unit 9206 B、integration 9506 B，均 ≤20000 B；全仓 `CODE_COUNT=0`（最大代码文件 19912 B）。

## 5. 门禁（独立复跑）

- 定向 946＋960＋857：`# tests 137 / # pass 137 / # fail 0`。
- B12 套件：`tests 275 / pass 275 / fail 0`。
- 全量串行 `node --test --test-concurrency=1`：`tests 2520 / pass 2519 / fail 0 / skipped 1`（386 s）。
- 四校验器：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12（已实现 153 / 待依赖 3 / 未实现 6）`；`PASS ZERO-READER keys=1832`。
- 归属快照 `node tools/export-contract.mjs --seqs 946,960,857`：`SNAPSHOT modules=447 seq=256/3 missing=0 state=20`。

## 6. WARNING（不阻断）

- **W-01　「池健康」口径仍偏弱**（r1 W-01 延续）：R-05 第 1 条要求「同一批次内存在成功请求」且「所用口 Cookie 与账号一致」；实现仍以 `pool.existencePorts()` 代替（`createWorkStatus` 内取口），且 `acquire` 的 task 不带 `accountUid`（`port-pool.js:109`），账号一致匹配不生效。多口站点专属信号与资格核验已提供等价证据，属未证实风险。
- **W-02　401 反例仍无套件证据**（r1 W-02 延续）：派单必核 1 列「401／403／challenge」；本轮套件覆盖 403／challenge，`401` 在 `946-work-status.test.mjs`／`946-work-status-download.test.mjs` 命中 0，仅由复跑脚本核实 `P 401 => inconclusive http_401`。行为正确但缺可运行证据，属未证实风险。
- **W-03　P `present` 的 `illustId != null` 分支未校验与请求 id 相等**（本轮新识）：`work-status.js:78` 条件为 `sameId(payload?.id, observation.sourcePid) || payload?.illustId != null`，后者只判存在、不比对 id；若 200 envelope 带任意 `illustId` 会被判 present。真实样本 id 一致，属未证实风险，建议后续与 `sameId` 统一。

## 7. 结论

- F-01、F-02 两条 r1 FAIL 根因均闭合，均有真实探测面／真实下载解析面的可运行证据与红→绿复现。
- r1 已成立的 7 项未回归；结构、体积、状态、门禁全绿。
- r1 W-03（Y 端到端）已由 integration:219 闭合；W-01／W-02 延续为观察，新增 W-03 观察，均不阻断。

B12_M5_R2_FIRST_END: closed=2/2 fail=0 warn=3
