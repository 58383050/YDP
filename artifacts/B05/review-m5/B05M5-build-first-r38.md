# B05 M5 施工一审 · 增量 r38

## 结论

B05M5_FIRST_R38: PASS 5 / FAIL 1

| 项 | 判定 | 依据 |
|---|---|---|
| A · R18-01 页对键两处格式 | CLOSED | `pair-store` 已无键拼接；读写走列比较；变异只影响 `planPairs` 复用（A.1） |
| A · R18-02 无读者公开面 | CLOSED | `rg listPairFailures src` 0 命中；`verify-readers` 明细无该键（A.2） |
| A · R18-03 交付状态多处赋值 | CLOSED | 三文件只剩 `receipts.md:34—49` 一处赋值（A.3） |
| B · 「失败可查回」 | PASS | `COLUMNS` 含 `reason`；4/4 真库用例（B.1） |
| B · `undecodable` 落账分支 | **FAIL** | 原件无依据，属给不存在的事态加判定（最高要求 4，B.2） |
| B · `cover_unavailable` 归 @B06 `coverState` | PASS（方向成立） | `coverState` 唯一生产者＝`coverProvider.factsOf`（B.3） |
| C · crawl 侧归属 | PASS（事实已明） | 620／635／636／637 账上属 B04，不属 M5 30 seq（C.4） |

**FAIL-1 · `undecodable` 落账分支缺原件依据。**

- 文件:行＝`src/server/similarity/executor.js:31—36`（`if (err?.code === 'undecodable') repository.recordPairFailure({… reason: 'undecodable' })`），
  定义处 `src/server/similarity/comparator.js:173—177`。
- 复现命令与原始输出：

```text
$ rg -n "undecodable" src
comparator.js:174:    const failure = new Error('undecodable');
comparator.js:175:    failure.code = 'undecodable';
executor.js:32:        if (err?.code === 'undecodable') {
executor.js:33:          repository.recordPairFailure({ artistId, roundId, ...pair, pairOrigin: origin, reason: 'undecodable' });
```

```text
$ rg -n "undecodable|解码" "_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F04.json"
（0 命中，exit=1）
```

- 冲突对象：`GM_F04.json` 的 GM-315（「封面失败」与「相似度失败」二分，无第三种事态）、GM-324／GM-325
  （「相似度失败」＝发布侧分类，由 gates 承担）、`G_CURRENT_EFFECTIVE_CLEAN.json` G-CAND-98
  （「多次失败」＝P 站源多端口尝试失败，属取封面阶段）。三处均不产生「解码失败」这一页对事实。
- 违反：**最高要求 4**「禁止给不存在的东西加判定、校验」——为一个原件中不存在的事态建立了类型化错误码、
  落账分支与持久化 reason。

## 冻结复核

15 件开工前实测，逐件与派单 §2 表比对：

| 文件 | 字节 | SHA-256 前 16 | 与冻结 |
|---|---:|---|---|
| `src/server/similarity/pair-store.js` | 3048 | `CBFBBF7037BE1D60` | 一致 |
| `src/server/similarity/pairing.js` | 3898 | `9C3602FE12C858A2` | 一致 |
| `src/server/similarity/cluster.js` | 6501 | `807C48F187414DB3` | 一致 |
| `src/server/similarity/executor.js` | 2033 | `0B93CE509DE25CF0` | 一致 |
| `src/server/similarity/comparator.js` | 7268 | `FB152E6C6078E47E` | 一致 |
| `src/server/similarity/repository.js` | 2110 | `361EEC6122474CBA` | 一致 |
| `src/server/similarity/runner.js` | 7657 | `5F6A1A88BF725D98` | 一致 |
| `src/server/similarity/admission.js` | 1616 | `84E130A146E0C29E` | 一致 |
| `src/server/similarity/drive.js` | 1142 | `6F63ED2DA9B56692` | 一致 |
| `src/server/wiring/similarity.js` | 3579 | `3244B25261B7F2F7` | 一致 |
| `src/server/crawl/gates.js` | 4678 | `6695A20E49204363` | 一致 |
| `src/server/crawl/engine.js` | 14757 | `FA0F0BE39B2E22AD` | 一致 |
| `artifacts/B05/m5/build/report-r45.md` | 10238 | `FCD3A8797D32D25F` | 一致 |
| `artifacts/B05/evidence/receipts.md` | 3806 | `7400447A574E65C5` | 一致 |
| `artifacts/B05/review-m5/B05M5-build-second-r18.md` | 14489 | `539C48D467B0D026` | 一致 |

`DRIFT_COUNT=0`，无冻结失效。以下判定均针对上表版本。

## A. r45 三条

### A.1 R18-01 页对键两处格式 — **CLOSED**

判据①：`pair-store.js` 内已无第二份页对键拼接。

```text
$ rg -n "\|\||ifnull|json_each|canonicalPairKey|pairKeyOf" src/server/similarity/pair-store.js
3:// 定序与页对键不在这里实现：唯一权威是 pairing.js 的 normalizePair／canonicalPairKey。
30:         ON CONFLICT(work_id, ifnull(page_key, ''), peer_work_id, ifnull(peer_page_key, '')) DO UPDATE SET
```

仅剩的两处都不是页对键：`:3` 是注释；`:30` 的 `ifnull(page_key, '')` 是 `ON CONFLICT` 目标列的
NULL 归一（SQLite 唯一索引对 NULL 不判重），不生成 `workId|pageKey|...` 文本键。r18 `:113` 指出的
`pair-store.js:79—80` 的 `ifnull(work_id,'')||'|'||…` 已整段消失（该函数已撤，见 A.2）。

判据②：读写两侧共用 `pairing.js` 唯一入口。

```text
$ rg -n "canonicalPairKey" src
pair-store.js:3   （注释）
pairing.js:22     （定义，export）
pairing.js:85, :90（planPairs 两处复用判定）
```

写侧 `pair-store.js:18`／`:55` 均 `normalizePair(pair)` 定序后按四列写/查，SQL 只做列比较（`:22`／`:58`），
不再拼键。读侧命中完全走列值相等，因此键格式只影响 `planPairs` 的复用判定（`pairing.js:85/90`）。

判据③：变异体是否变红 —— **采用静态反证**（派单 §1 允许；本单工作树只读，未构造变异体）。

若把 `pairing.js:17` 的分隔符由 `|` 改为 `~`：

| 用例 | 是否变红 | 依据 |
|---|---|---|
| `683 页对键单一实现…`（`:17`） | **不红** | 该用例断言 `pair-store` 源码不含 `'|'` 字面量（`:22`），改的是 `pairing.js`，不受影响 |
| `683 无序页对同键…`（`:39`） | **不红** | 该用例只用 `canonicalPairKey` 自身比较正/反向（`:54`），两侧同源，改分隔符两边一起变 |
| `683 listPairFacts` 三条（真库） | **不红** | 读写走列比较，不经过键字符串 |

即：在当前实现下，改键分隔符**不会让任何用例变红**，因为它已不参与读写命中——这正是「只有一处格式」的表现，
而非漏测。r18 `:113` 判 FAIL 的机理（JS 与 SQL 各拼一份、必须同步）已随 `listPairFailures` 撤除而消失。
反向验证：`node -e` 直调 `pairing.canonicalPairKey`，正/反向同为 `1|p0|2|`、自配对为 `null`：

```text
fwd= 1|p0|2|   bwd= 1|p0|2|   equal= true   self= null
```

### A.2 R18-02 无读者公开面 — **CLOSED**

```text
$ rg -n "listPairFailures" src
（0 命中，exit=1）

$ node tools/verify-readers.mjs
…（明细 5 条 TEST_ONLY，均为 web/shell 面）
PASS ZERO-READER keys=1214        EXIT=0
```

明细中已无 `createPairStore.listPairFailures`（r18 `:131` 记录原为 `TEST_ONLY … src=0 tests=9`）。
`tests` 内仅剩 2 处引用，均为「该键不得存在」的断言与注释（`683-pair-key-single-source.test.js:57/63`、
`683-list-pair-failures.test.js:1`），不是读者。

### A.3 R18-03 交付状态多处赋值 — **CLOSED**

复跑 r18 `:144` 的命令：

```text
$ rg -n '统一口径（唯一表述）|^B05_M5_FIX_G:|^\x60depends=@B04' report-r44.md report-r41.md receipts.md
receipts.md:34:`depends=@B04`；去向＝gates 例外资格 `(c)②` 条件③（`m5-plan.md:95`／`:566`）。
report-r41.md:8:B05_M5_FIX_G: 本批交付状态不在此行赋值——现行值与归属的唯一赋值点＝`…receipts.md`「M5 缺口」节。
```

`report-r44.md` 已 0 命中（原 `:31` 的「统一口径（唯一表述）」赋值句已删）：

```text
$ rg -n "统一口径" artifacts/B05/m5/build/report-r44.md
（0 命中，exit=1）

$ (Get-Content report-r44.md)[31..32]
本节不另行赋值交付状态：现行值与归属的唯一赋值点在 `artifacts/B05/evidence/receipts.md`「M5 缺口」节，
本节只保存改前／改后对照的历史。
```

`report-r41.md:8` 虽仍以 `B05_M5_FIX_G:` 开头，但值已改为「不在此行赋值」的指针，不是赋值。
`receipts.md:36` 明写「本批 `listPairFailures` 的现行交付状态只在本节赋值一次」。
三文件合起来只有 `receipts.md:34—49` 一处赋值。**CLOSED。**

## B. R18-02 处置方向

### B.1 「失败可查回」是否仍成立 — **成立，有真库用例**

`pair-store.js:9—10` 的 `COLUMNS` 现含 `reason`（r18 `:113` 时不含），三条读面（`listPairFacts`
`:43`／`listCompletedPairFacts` `:47`／`getCompletedPairFact` `:54`）共用该列式，因此失败行经
`listPairFacts(roundId)` 可读回 `pairState`／`pairOrigin`／`reason`。

真库用例 4/4 通过（`node --test tests/unit/similarity/683-pair-failure.test.js`，EXIT=0）：

```text
✔ 683 cover_unavailable 终点：失败行落库（state failed／origin new／reason）并能读回
✔ 683 undecodable 终点：失败行按调用方 origin 落库，原错误原样重抛
✔ 683 cover_pending：在途不落事实、不改写旧行
✔ 683 失败行不阻塞重试：同键成功后退回 completed
ℹ tests 4 / pass 4 / fail 0
```

关键断言在 `683-pair-failure.test.js:56`（`rows[0].reason === 'cover_unavailable'`）与 `:76`
（`=== 'undecodable'`），读面即 `stores.pairs.listPairFacts(roundId)`（`:51`／`:72`）。
生产消费链：`repository.js:35` 端口 → `runner.js:37`。**「失败可查回」未因撤除 `listPairFailures` 而丢失。**

### B.2 `undecodable` 落账分支是否属「给不存在的东西加判定」 — **是，判 FAIL**

原件依据（逐条实读，非转述）：

| 原件 | 原文要点 | 与本分支的关系 |
|---|---|---|
| `GM_F04.json` GM-315 | 「不设置为解除批次阻塞而人工排除、跳过**相似度失败**作品的按钮或流程；**封面失败**允许合法入流后以可点击占位显示并后台自动重试、成功后原位补齐」 | 把「相似度失败」与「封面失败」分开：前者是**作品结果**（可入流占位），后者是**链路阻断**；两者都不产生「比对失败」这一独立事态 |
| `GM_F04.json` GM-324 | 「…**少数相似度失败**的部分成功发布例外见 GM-325」 | 相似度失败＝发布侧的分类，由 gates 承担，不是页对事实 |
| `GM_F04.json` GM-325 | 「同轮少数作品**相似度持续失败**时…未成功项继续自动重试、成功后入流」 | 同上：重试语义在发布链，不在页对表 |
| `G_CURRENT_EFFECTIVE_CLEAN.json` G-CAND-98 | 「一次请求…依次尝试最多 4 个不同备用端口…**4 个备用口耗尽**或者全部处于合规冷却时，保留未完成任务并交由既有可恢复退避/重试机制」 | 「多次失败」＝**P 站源多端口尝试失败**，是取封面阶段的事，不是解码阶段 |

判定要点：

1. 派单 §1 转述的用户事实（「不存在『比对失败』这件事；只有『封面获取不到』会阻断链路」）与上述四条的
   字面一致——GM-315／324／325 都把「相似度失败」写成**发布侧分类**，没有任何一条要求把「比对过程抛错」
   持久化成页对事实。
2. 但 `comparator.js:173—177` 把 `fingerprint()` 的解码异常包装成 `code='undecodable'` 抛出，
   `executor.js:31—36` 据此 `recordPairFailure({reason:'undecodable'})` 落库——这是**为「比对失败」这一
   不存在的事态建立判定与落账分支**。
3. 而 `undecodable` 本身在原件里**没有任何依据**：

```text
$ rg -n "undecodable" src
comparator.js:174, :175    （定义处）
executor.js:32, :33        （消费处）
```

```text
$ rg -n "undecodable|解码" _intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F04.json
（0 命中）
```

即「解码失败」既不是 GM-315 的「封面失败」，也不是 G-CAND-98 的「端口耗尽」，更不是 GM-324/325 的
「相似度失败」——它是实现内部对 `sharp` 抛错的再分类，然后被当成业务事态持久化。按最高要求 4
「不为『以后可能』写回退、不放无调用方的判定」，该分支成立性不足。

**反方意见（如实记录，供二审裁）**：`cover_unavailable` 与 `undecodable` 在 `executor.js` 里是两条不同出口
（`:20—26` 走 `facts.coverState==='unavailable'`，`:31—36` 走异常码）。若 `coverProvider.factsOf` 已把
「字节取不到」归为 `coverState='unavailable'`（`wiring/similarity.js:36` 注入，`admission.js:2` 注明封面
供货归 @B06），则 `undecodable` 只剩「字节拿到了但解不开」——这在原件里同样没有对应条款。
两种读法都指向同一结论：该 reason 缺原件依据。

### B.3 `cover_unavailable` 语义是否应由 @B06 的 `coverState` 承载 — **是**

```text
$ rg -n "coverState" src
executor.js:14   facts.some((fact) => fact.coverState === 'pending')
executor.js:20   facts.find((fact) => fact.coverState === 'unavailable')
```

`coverState` 的**唯一生产者**是 `coverProvider.factsOf`（`wiring/similarity.js:36` 注入，
`admission.js:2` 明写「封面获取（coverOf）与事实读面（factsOf）由 @B06 组合根注入；未就位不构造」）。
即「封面取不到」这一事态的权威判定已在 @B06 的供货面，`executor.js:22` 只是**消费**它并把结果落成页对行。

按最高要求 5（同一事实不得在多处表示）：`cover_unavailable` 作为**判定**只应在 `factsOf` 的 `coverState`；
页对表若也存一份 `reason='cover_unavailable'`，就是同一事实的第二处表示。当前 `pair-store` 的
`reason` 列本身可以保留（它是「这一页对为什么没成」的历史记录，gates 例外资格需要它），但
**判定来源**应唯一归 @B06。这一点与 B.2 合起来指向同一处置方向：`undecodable` 这一 reason 应撤，
`cover_unavailable` 的判定权应显式记在 @B06 的 `coverState` 上。

## C. crawl 侧归属

### C.1 四行的 `batch` 列

```text
$ rg -n "^(620|635|636|637)," ledger/BATCH_PLAN.csv
621:620,GM-138,GM_F04.json,B04,file:GM_F04.json
636:635,GM-315,GM_F04.json,B04,file:GM_F04.json
637:636,GM-324,GM_F04.json,B04,file:GM_F04.json
638:637,GM-325,GM_F04.json,B04,file:GM_F04.json
```

**四行全部是 `B04`**（第 4 列），规则分别是 GM-138／GM-315／GM-324／GM-325。

### C.2 M5 的 30 个 seq 及其内容

按 `ledger/BATCH_PLAN.csv` 第 4 列筛 `B05`，落在数值段的是：

```text
675—689   GM-015/031/032/033/034/070/085/136/300/301/302/303/304/319/320   （15 条）
751—761   GM-013/040/045/046/092/093/121/122/123/184/185                  （11 条）
1041      G14（GENERAL_LOCKED.json）
1068      RUN-02（DOMAIN_LOCKED.json）
124／125  G-CAND-131／G-CAND-132（M5 判为不涉及）
```

逐条核验：这 30 个编号在 `BATCH_PLAN.csv` 中全部为 `B05`（`NOT_B05=` 空）。
即 30 seq＝675—689（15）＋751—761（11）＋1041／1068（2）＋124／125（2）。

（注：B05 在 640—673／690—699／750 段另有规则行，但那些属 B05 的 M2／M3／M4 等里程碑，
不在 M5 的 30 seq 内；M5 的编号集合以 `m5-plan.md` 与本表 675—689／751—761／1041／1068 为准。）

其中**不含** `advancePartialRelease`、`partialReleaseEligible`、`task-steps.js`、`drain.js`、
`rescan-execution.js`、`wiring/crawl.js` 所承载的任何规则：这些符号对应的规则是 GM-315／324／325／138，
即 seq 635／636／637／620，属 B04（C.1）。

### C.3 `rule-table.md` 三行（635／636／637）的「缺口」栏

| seq | 规则 | 「缺口」栏原文要点 | 去向 |
|---|---|---|---|
| 635 | GM-315 | 「封面失败可点击占位＋重试成功后原位补齐的执行本体＝**seq 747—749（B06）**未交付＋gates 无生产调用方」 | `@B06`（`artifacts/B04/rule-table.md:304`） |
| 636 | GM-324 | 「统一入流判定在 createGates 内**无生产调用方**（发布触发＝engine afterTask 执行链）」；依赖点写「**@B05 seq 674**（统一入流判定／发布的组合根接线）＋engine.afterTask 发布触发执行链」 | `@B05/B06`（`:305`） |
| 637 | GM-325 | 「发布判定在 createGates 内无生产调用方」；依赖点同上「@B05 seq 674＋engine.afterTask」 | `@B05/B06`（`:306`） |

620（GM-138）在 `:289` 的缺口栏为「createGates 组合根接线（无生产调用方）；去向 `@B05/B06`」。

### C.4 结论：crawl 侧 6 项不属 M5 交付义务

依据三条，只述事实：

1. **规则归属**：GM-315／324／325／138 四行的 `batch` 列是 `B04`（C.1，`BATCH_PLAN.csv:621/636/637/638`）。
   M5 的 30 seq 里没有这四条（C.2）。
2. **缺口去向**：`rule-table.md` 对这四行给出的未交付去向是 `@B06`（635，`seq 747—749`）与
   `@B05/B06`（620／636／637）。636／637 的依赖点写「@B05 **seq 674**（统一入流判定／发布的组合根接线）」，
   但 `rule-table.md:342` 的跨批引用登记把 674 记为「**GM-323 发布排序**」，`BATCH_PLAN.csv:675` 亦为
   `674,GM-323,GM_F05.json,B05`。即：**去向指针指到的 674 是排序规则，不是入流接线**——这两条依赖点的
   文字与 seq 编号对不上，属账目层面的不一致，本席只如实登记（§观察 3），不据此判归属。
3. **符号实测**：`advancePartialRelease`／`partialReleaseEligible`／`rescan-execution` 在 `src`／`tests`
   全仓 0 命中（`rg` exit=1），相关文件不存在。`createGates` 已有生产调用方
   （`wiring/crawl-engine.js:22`、`waterfall/domain.js:24`），但 gates 内无 `partialReleaseEligible` 方法。

**归属判定**：`advancePartialRelease`／`partialReleaseEligible`／例外资格／`task-steps.js`／`drain.js`／
`rescan-execution.js`／`wiring/crawl.js` 承载的是 seq 620／635／636／637 的规则，**账上属 B04**，
缺口去向为 @B06（635 的 seq 747—749，`BATCH_PLAN.csv:748—750` 记为 B06）与 @B05/B06（620／636／637）。
按 `BATCH_PLAN.csv` 的 `batch` 列，它们**不是 M5 的交付义务**：M5 的 30 seq 是 675—689／751—761／
1041／1068（124／125 不涉及），不含 620／635／636／637，也不含 747—749（B06）。

唯一需要主控裁的，是 636／637 的依赖点写「@B05 seq 674」而 674 实为 GM-323 排序（§观察 3）——
这属账目指针错位，不改变「crawl 侧 6 项不属 M5」这一归属事实。

## 观察（不阻断）

1. **`report-r41.md:8` 仍以 `B05_M5_FIX_G:` 开头**（现值为「不在此行赋值」的指针句）。判 R18-03 CLOSED
   是因为该行不再赋值；但机器若按 `^B05_M5_FIX_G:` 抓结论行仍会命中它，建议后续把前缀也去掉，
   避免与 `receipts.md` 的唯一赋值点混淆。不阻断。
2. **`receipts.md:34` 仍引 `m5-plan.md:566`**（实为「完成回执」段，判据单点是 `:573`）。r33／r34／r35／
   r36 已多次登记，本轮未授权订正，继续挂账。
3. **`rule-table.md:305`／`:306` 的依赖点写「@B05 seq 674（统一入流判定／发布的组合根接线）」，
   但 674 实为 GM-323 发布排序**（`rule-table.md:342` 跨批引用登记、`BATCH_PLAN.csv:675`）。
   同一行内「依赖点＝@B05 seq 674」与「发布排序引用 GM-323（跨批 B05）」两处对 674 的描述不一致。
   属 B04 账目指针错位，不改变 C.4 的归属结论；建议主控核对后订正指针或补登真正的接线 seq。
4. **`report-r45.md` 的自述数字**（`:38—41` 的 4 条红态、`:72` 的 `keys=1214`）与实测一致，
   但该文件不在本单判据范围内，仅记录已核。
5. **`683-pair-failure.test.js:63—79` 的 `undecodable` 用例**在 FAIL-1 成立时会被一并撤除——
   这不是新增缺陷，是本席判 FAIL-1 的直接后果，供整改方评估范围。不单独计 FAIL。
6. **`m5-plan.md` 的实际路径是 `artifacts/B05/m5-plan.md`**（`artifacts/B05/m5/m5-plan.md` 不存在，
   `rg` 报 os error 2）。本单未读该文件，C 节只依据 `BATCH_PLAN.csv` 与 `rule-table.md`。登记备查。

---

**审核范围声明**：本单只判 r45 三条（A）、R18-02 处置方向（B）、crawl 侧归属（C）。
未跑 e2e／`npm test`／`npm run build`／无 `--test-timeout` 的全量 `node --test`；只跑了两条定向用例
（`683-pair-key-single-source`＋`683-list-pair-failures`，7/7；`683-pair-failure`，4/4）与
`node tools/verify-readers.mjs`（PASS keys=1214）。未跑 `git status/diff/log`。
冻结 15 件开工前实测全部一致（见「冻结复核」）。
