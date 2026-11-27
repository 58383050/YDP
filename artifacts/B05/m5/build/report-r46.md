# B05 M5 施工整改 r46 · 一审增量 r38 FAIL-1（`undecodable` 落账分支）

结论：**B05_M5_FIX_R46: DONE 1 / PARTIAL 0**

## §1 判定：走出口 (b)——消除该事态在本域的表示

一审 FAIL-1 指向 `executor.js:31—36` 的 `err.code === 'undecodable'` 落账分支与 `comparator.js:173—177` 的类型化错误定义。按派单 §3.1，先查原件是否要求「比对过程抛错」落成页对事实。

原件检索（只读 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`）：

```text
$ rg -n "undecodable|解码" "_intake/extracted/R275_D018/02_现行规则原件_已修正/"
G_CURRENT_EFFECTIVE_CLEAN.json:528:    "rule": "正式支持的合法图源实际提供的常见静态图像格式（…）应在原字节与原扩展名安全保存、格式解码、高清预览、缩略图/封面、既有同画师相似度处理上形成完整可验收链条。…"
exit=0
```

全目录仅 1 处命中，且是 G-CAND-86 把「格式解码」列为格式能力验收链的一环，不是说解码失败要落成页对事实；`GM_F04.json` 对 `undecodable|解码` 0 命中（一审已给，exit=1）。

- GM-315（`GM_F04.json:1`，单行 JSON）：`不设置为解除批次阻塞而人工排除、跳过相似度失败作品的按钮或流程；封面失败允许合法入流后以可点击占位显示并后台自动重试、成功后原位补齐；实际入流时机必须遵守GM-324/325。` ——「封面失败」与「相似度失败」二分，无第三种事态。
- GM-324（同文件）：`…少数相似度失败的部分成功发布例外见GM-325…`；GM-325：`…同轮少数作品相似度持续失败时…可将已成功完成必要相似度的合格作品作为同一成功部分先行发布；未成功项继续自动重试、成功后入流…` ——「相似度失败」是发布侧分类（由 gates 承担），不是页对事实的 reason。
- G-CAND-98（`G_CURRENT_EFFECTIVE_CLEAN.json:597—600`）：`Pixiv全链路统一采用最多8个候选专用代理端口…一次请求在已选端口遭遇可通过合法切换出口处理的失败时…` ——「多次失败」是取封面阶段的多端口尝试，不是比对阶段。

因此判定：原件没有任何条文把「比对过程抛错／解码失败」要求成页对事实，也没有 `undecodable` 这一 reason 取值。故走出口 (b)：按最高要求 4 消除该事态在本域的表示——删除类型化错误码、落账分支与持久化 reason；`metricsOfPair`／`comparePair` 的异常原样上抛、不落账（即 `executor.js:1—2` 已载的「在途错误不落账、原样重抛」）。

异常语义的唯一权威（要求 5）：终点失败只剩「封面不可得」——由 `factsOf` 的 `coverState='unavailable'` 判定，且是 `executor.js` 内唯一的 `recordPairFailure` 调用点；在途＝`cover_pending` ＋ 比对阶段的任何异常，一律不落账、原样重抛。不再靠任何错误码字符串兜底。

M5 计划／契约中的 `undecodable`（`artifacts/B05/m5/r8-before.md:561/566`、`contract-draft.json:225`、`r13-assertions.mjs:173`）是方案期的实现选择，不是原件；其消费者 `gates.advancePartialRelease` 归 @B04 且未交付（`receipts.md`「M5 缺口」）。本单按原件优先，不改这些方案件（不在 MUTATE 面），故列入 §9「本轮未做」。

## §2 开工基线（§5 冻结表逐件复比）

```text
$ Get-Item / Get-FileHash（§5 全部 19 件）
    1616 84E130A146E0C29EA3720EB99C47ACACE1A641013383D9F6E0D7A97107F2F93D src/server/similarity/admission.js
    3789 D830587DCCA2E0545E4EDDB924A7AAD79DE192FEBA14C894D18DF508872F66A2 src/server/similarity/cluster-store.js
    6501 807C48F187414DB315295F0EB574173CAF702B8B98786EBAD616FA2778349481 src/server/similarity/cluster.js
    1810 A5CA704E0E089EB10F605FECD559749D85CD8CADAEB0A5E32C6956A22449D8D9 src/server/similarity/commit.js
    7268 FB152E6C6078E47E39188CD4CD6425AF8F1744F1FCCC120C4A663DC1F0617164 src/server/similarity/comparator.js
    1142 6F63ED2DA9B56692A95076EE1DB2108FC39497A1C568A364C66FC52E914A4304 src/server/similarity/drive.js
    2033 0B93CE509DE25CF0F0EF8EE99C5B356E44E951B6AAB18F9829F2223356F47591 src/server/similarity/executor.js
    3048 CBFBBF7037BE1D604E269395E7FE48F769B2A825FBCC5FC3E2817A31F2348AFC src/server/similarity/pair-store.js
    3898 9C3602FE12C858A265D8934C76BF8362A15846F8FD8D183045B54920B300F3FD src/server/similarity/pairing.js
     642 AC831A9D797C1BBE343F202364B739D8A3DD162BD73FAE849B196C8A9EB7A495 src/server/similarity/read.js
    2110 361EEC6122474CBA89BA30CB3CA5C9D82147A78D70BF4DB47851CED796BE36DF src/server/similarity/repository.js
    6910 6F322394BF17F5E137730DAA5911F0553377EADE1A5921F8C24FC00DA047CB3F src/server/similarity/round-store.js
     929 25CE4F3E818238E8525873DBCF59CCAAD9C1CE37B1FDD25B628B8A3F12126C22 src/server/similarity/round-view.js
    7657 5F6A1A88BF725D982222FDBE8858D6E025620BFF08EE3851067925CFCE33B01A src/server/similarity/runner.js
    1182 204F339A213E20DE72A5BA0E0F81AFC22811DDA77667EAB8738A479A42D9023C tests/unit/similarity/683-admission-outcome.test.js
    4348 C4E15DC485ABA0798271B1B13AAE3E7B46A292B8638DC1993A99B927976E6100 tests/unit/similarity/683-extension-settle.test.js
    3187 F433DED3E359C9EA28E285FF18521EA7CBAF191A2B73FAD853539490BCE5DBD9 tests/unit/similarity/683-list-pair-failures.test.js
    4929 48D761C0AB8D4469BC25B167651833008622CFB82C1C6DE6B97ACEB9FE535459 tests/unit/similarity/683-pair-failure.test.js
    3023 3A0567DD6AED5B7BAC44DA197C64440AAA3A400BBD8A422FCB402CC80A8996FD tests/unit/similarity/683-pair-key-single-source.test.js
    1762 FF9E18754212ED1DA594A896C34AFB99118A28A9791A85DCBD37E33134453F52 tests/unit/similarity/683-runner-null.test.js
```

全部与 §5 逐字符相同（开工前基线成立）。

改前全局残留（`src`／`tests`）：

```text
$ rg -n "undecodable" src tests
src\server\similarity\comparator.js:174:    const failure = new Error('undecodable');
src\server\similarity\comparator.js:175:    failure.code = 'undecodable';
src\server\similarity\executor.js:32:        if (err?.code === 'undecodable') {
src\server\similarity\executor.js:33:          repository.recordPairFailure({ artistId, roundId, ...pair, pairOrigin: origin, reason: 'undecodable' });
tests\unit\similarity\683-list-pair-failures.test.js:18:  const fail = (roundId, pair, reason = 'undecodable') =>
tests\unit\similarity\683-list-pair-failures.test.js:30:    pairResult: null, pairState: 'failed', pairOrigin: 'new', reason: 'undecodable',
tests\unit\similarity\683-list-pair-failures.test.js:51:  assert.equal(rows[0].reason, 'undecodable');
tests\unit\similarity\683-pair-failure.test.js:63:test('683 undecodable 终点：失败行按调用方 origin 落库，原错误原样重抛', async () => {
tests\unit\similarity\683-pair-failure.test.js:64:  const boom = Object.assign(new Error('decode failed'), { code: 'undecodable' });
tests\unit\similarity\683-pair-failure.test.js:76:  assert.equal(rows[0].reason, 'undecodable', '生产读面必须带回 reason');
tests\unit\similarity\683-pair-failure.test.js:78:  assert.equal(stored?.reason, 'undecodable');
exit=0
```

## §3 红态（改实现之前，实跑原始输出）

用例先行：`tests/unit/similarity/683-pair-failure.test.js` 的 `undecodable` 用例已换成「真实比较器解码失败 ⇒ 不得落账」，先跑（旧实现）：

```text
$ node --test --test-timeout=60000 "tests/unit/similarity/683-pair-failure.test.js"
✔ 683 cover_unavailable 终点：失败行落库（state failed／origin new／reason）并能读回
✖ 683 解码失败属在途错误：不落页对事实、原错误原样重抛
  AssertionError [ERR_ASSERTION]: 在途错误不落账（executor.js:1—2 语义）
  + [ { pairOrigin: 'admission', pairResult: null, pairState: 'failed', reason: 'undecodable', workId: 1, … } ]
  - []
✔ 683 cover_pending：在途不落事实、不改写旧行
✔ 683 失败行不阻塞重试：同键成功后退回 completed
ℹ tests 4 / pass 3 / fail 1（exit=1）
```

原始输出：`artifacts/B05/m5/build/r46-red-test.txt`。

生产路径探针（真实 `metricsOfPair` + 真实 executor + 真库；不可解码字节）：

```text
$ node --input-type=module -（探针见报告 §3 落档 r46-red-probe.txt）
error.name=Error
error.code=undecodable
error.message=undecodable
rows=1
reason=undecodable
RED
exit=1
```

原始输出：`artifacts/B05/m5/build/r46-red-probe.txt`。红态事实与一审 FAIL-1 一致：`undecodable` 被造出并落成页对失败行。

## §4 改动清单（仅范围块内）

| 文件 | 行 | 改前 → 改后 |
|---|---|---|
| `src/server/similarity/comparator.js` | `:5` | 注释「解码失败抛类型化确定性错误」→「解码失败原样上抛（在途错误，不落账）」 |
| 同上 | `:168—169`（原 `:168—177`） | 删除 `try/catch` 与 `new Error('undecodable')`，改为 `const fpA = await fingerprint(coverA);`／`const fpB = await fingerprint(coverB);` |
| `src/server/similarity/executor.js` | `:1—3` | 注释明确「确定性终点只有封面不可得一种；其余含比对抛错属在途、不落账」 |
| 同上 | `:28—29`（原 `:27—36`） | 删除 `try/catch` 与 `err.code === 'undecodable'` 落账分支，直接 `metricsOfPair` → `comparePair`，异常原样上抛 |
| `tests/unit/similarity/683-pair-failure.test.js` | `:1—3`／`:18`／`:24`／`:65—73` | 头注更新；`setup` 增 `metricsImpl` 注入；`undecodable` 用例换成「真实比较器解码失败 ⇒ 0 行、错误原样上抛」 |
| `tests/unit/similarity/683-list-pair-failures.test.js` | `:18`／`:30`／`:51` | 夹具 reason 由已不存在的 `undecodable` 改为唯一真实值 `cover_unavailable` |

未改：`comparator.js:163—167` 的 null-cover 守卫（`cover_unavailable` 是真实状态，不在 FAIL-1 面）；`pair-store.js`、`repository.js`、`runner.js`、`admission.js`、`wiring/similarity.js` 未动；`src/web/**`、`src/server/crawl/**`、`tools/**`、`ledger/**` 未动。

§3.2 已判 PASS 的能力保持：`cover_unavailable` 落账路径（`executor.js:20—26`）与 `683-pair-failure.test.js:43—63` 断言原样保留；失败可查回仍由唯一生产读面 `pairs.listPairFacts(roundId)`（`repository.js:35` 端口 → `runner.js:37`）承担；`coverState` 判定源仍唯一在 @B06 供货面。

## §5 绿态（改后同命令实跑）

```text
$ node --test --test-timeout=60000 "tests/unit/similarity/683-pair-failure.test.js"
✔ 683 cover_unavailable 终点：失败行落库（state failed／origin new／reason）并能读回 (23.9786ms)
✔ 683 解码失败属在途错误：不落页对事实、原错误原样重抛 (23.7239ms)
✔ 683 cover_pending：在途不落事实、不改写旧行 (18.3968ms)
✔ 683 失败行不阻塞重试：同键成功后退回 completed (19.3056ms)
ℹ tests 4 / pass 4 / fail 0 / skipped 0（exit=0）
```

原始输出：`artifacts/B05/m5/build/r46-green-pair-failure.txt`。

```text
$ node --test --test-timeout=60000 "tests/unit/similarity/683-*.test.js"
ℹ tests 17 / pass 17 / fail 0 / skipped 0（exit=0）
```

原始输出：`artifacts/B05/m5/build/r46-green-683.txt`。

真实路径探针（同 §3 命令）：

```text
error.name=Error
error.code=undefined
error.message=Input buffer contains unsupported image format
rows=0
reason=undefined
GREEN
exit=0
```

原始输出：`artifacts/B05/m5/build/r46-green-probe.txt`。sharp 的原始错误原样上抛，executor 不再落任何页对行。

## §6 全局残留与取值单点

```text
$ rg -n "undecodable" src tests
（无输出）
exit=1
```

改后 `undecodable` 在 `src`／`tests` 0 命中。`artifacts/` 下方案件仍有该词（见 §9），不在本单可写面。

`reason` 写入面全量：

```text
$ rg -n "recordPairFailure|reason:" src/server/similarity
src/server/similarity\pair-store.js:66:    recordPairFailure(pair) {
src/server/similarity\executor.js:23:        repository.recordPairFailure({ artistId, roundId, ...pair, pairOrigin: origin, reason: 'cover_unavailable' });
src/server/similarity\repository.js:24:      recordPairFailure: pairs.recordPairFailure,
exit=0
```

- 唯一权威＝`executor.js:23`（触发条件＝`factsOf` 的 `coverState='unavailable'`，`:20`），也是 `recordPairFailure` 的唯一调用点。
- `pair-store.js:37` 只按 `pair.reason ?? null` 持久化，不定义取值；`repository.js:24` 是端口装配，不产生取值；用例只断言该值，不另列取值表。
- 同串在 `comparator.js:164—165` 与 `executor.js:24—25` 作为错误码出现——它表示真实页级现态（@B06 `coverState='unavailable'`），不是第二处 `reason` 写入；`reason` 的唯一写点仍是 `executor.js:23`。
- 页面事实判定源唯一＝@B06 `factsOf` 的 `coverState`，本轮未改。

## §7 全量与结构 gate

```text
$ node --test --test-timeout=60000
ℹ tests 1440
ℹ pass 1439
ℹ fail 0
ℹ skipped 1
ℹ duration_ms 35412.3487
exit=0
```

原始输出：`artifacts/B05/m5/build/r46-full.txt`。

```text
$ node tools/verify-batch-plan.mjs        → PASS V1–V7（exit=0）
$ node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）（exit=0）
$ node tools/verify-batch-table.mjs B05   → PASS BATCH-TABLE B05（exit=0）
$ node tools/verify-readers.mjs           → PASS ZERO-READER keys=1214（exit=0）
$ node tools/export-contract.mjs --out D:/tmp/b05fix46/contract.json --seqs 675-689
SNAPSHOT modules=265 seq=34/15 missing=0 state=0 out=../../../tmp/b05fix46/contract.json（exit=0）
$ Get-ChildItem src,tests,tools（钩子扩展名，>20000 B）
count=0
```

## §8 收尾复比（§5 冻结表，只允许本单授权改动）

| 文件 | 原字节 | 现字节 | 现 SHA-256 | 结论 |
|---|---:|---:|---|---|
| `src/server/similarity/comparator.js` | 7268 | 7140 | `3C758E7EBE340D7E1EB1A1CCDD386E8841D62605D3495A1F7922EABCD31397AA` | 本单授权改动 |
| `src/server/similarity/executor.js` | 2033 | 1881 | `4257E9F16F8389713EC51A9476712463623285A7FAB1496BC9DB96C51562375E` | 本单授权改动 |
| `tests/unit/similarity/683-pair-failure.test.js` | 4929 | 4711 | `32F66E8AC8D0A11813C9977623E535F76A8EC51EF2F708CE89B71506C250771C` | 本单授权改动 |
| `tests/unit/similarity/683-list-pair-failures.test.js` | 3187 | 3205 | `28A69C691C17F1CDEEAEB8CB30F4E1151B37755CF4A3CF54F368AFFC3528173B` | 本单授权改动（仅 reason 字面量） |

其余 16 件（`admission.js`／`cluster-store.js`／`cluster.js`／`commit.js`／`drive.js`／`pair-store.js`／`pairing.js`／`read.js`／`repository.js`／`round-store.js`／`round-view.js`／`runner.js`／`683-admission-outcome`／`683-extension-settle`／`683-pair-key-single-source`／`683-runner-null`）字节与 SHA-256 与 §5 逐字符相同。

## §9 本轮没有做的事

- 未改 `artifacts/B05/m5/` 下方案件：`r8-before.md:561/566`、`contract-draft.json:225`、`r13-assertions.mjs:173` 仍把 `undecodable` 当 gates 的确定性失败证据。它们不在 MUTATE 面；按原件该事态本身不成立，B04 接入 `advancePartialRelease` 时须按 `receipts.md`「M5 缺口」重新推导，不得直接沿用。
- 未动 `comparator.js:163—167` 的 null-cover 守卫（`cover_unavailable` 是真实状态，不属 FAIL-1；是否为「上层已保证的不变量重复校验」留待单独判定）。
- 未改 `src/web/**`、`src/server/crawl/**`、`src/server/misc-search/**`、`tools/**`、`ledger/**`、`AGENTS.md`、`D:\tmp` 下任何文件。
- 未跑 e2e／`npm test`／`npm run build`（§1.4 禁止）。
- 未回退 r38 已判 CLOSED 的 A.1／A.2／A.3：页对键单点、无读者公开面、交付状态一处赋值对应的用例（`683-pair-key-single-source`、`683-list-pair-failures`、`683-runner-null`）本次全绿。
