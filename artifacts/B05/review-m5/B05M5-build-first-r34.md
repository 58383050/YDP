# B05 M5 施工 · 一审增量 r34（r43 整改后）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）；审核对象＝工作树当前状态。
判据锚点＝一审 r33 §3.2／§3.3／§5（三条 FAIL）；`report-r43.md` 只作定位线索，不作证据。

## §1 结论

B05M5_BUILD_REVIEW: PASS 4 / FAIL 1

计数口径＝派单六问：①FAIL-1 闭合＝**PASS**；②FAIL-2 闭合＝**PASS**；③FAIL-3 闭合＝**FAIL**；
④新缺陷＝PASS；⑤结构四条＝PASS；⑥gate＝PASS。

- **FAIL-1 闭合**：`pair-store.js` 已无 `pairKeyOf`、已无 `clusterKey` import（`rg` 0 命中），
  改用 `pairing.js:22` 的 `canonicalPairKey`（`:71` `necessaryPairs.map(canonicalPairKey)`）。
  页对键组合只剩 `pairing.js:16—18` 一处（§3）。
- **FAIL-2 闭合**：`normalize()` 与 `??` 兜底**一起消失**——`savePairFact`（`:19`）与 `getCompletedPairFact`（`:56`）
  直接 `normalizePair(pair)`；`listPairFailures` 的 `.filter(Boolean)`（`:71`）现在过滤的正是 `canonicalPairKey`
  对自配对返回的真 `null`，是有意义的分支（§4 探针）。
- **FAIL-3 未闭合**：`report-r41.md` 三处主口径已改对（`:8`／`:144`／`:111` 一致），`receipts.md:32` 的
  「M5 缺口」节也**已建立**且写实 `depends=@B04`＋去向；但同文件仍留两处**与工作树直接冲突**的旧文：
  `:11`「按『不该在无消费方时存在』处置」、`:121—122`「`listPairFailures` 特有的…只在 gates 资格判定时才有意义，
  **届时与判定同批引入**」——后者明说该函数尚未引入，而它已在 `pair-store.js:70` 落地（§5）。
- 结构四条全量重判 PASS（§7）；五项逐条表态见 §8（第 5 项不成立）；gate 全绿（§9）。

## §2 候选冻结复核（I4）

| 文件 | 字节（实测） | SHA-256（实测） | 与冻结 |
|---|---:|---|---|
| `similarity/pair-store.js` | 4375 | `9257F579A78F2344FFBFC516E928E78E43B6CF971D3DDE6735C268CC05075844` | 一致 |
| `similarity/pairing.js` | 3898 | `9C3602FE12C858A265D8934C76BF8362A15846F8FD8D183045B54920B300F3FD` | 一致 |
| `tests/unit/similarity/683-pair-key-single-source.test.js` | 3384 | `5A6FA318072FB784796C89D3FFF74EDD40F77424EB3C7712E41CCABCE4C127C0` | 一致 |
| `tests/unit/similarity/683-list-pair-failures.test.js` | 4183 | `42B0A80909961A5A529DC2DB25EB7AE92E5992CC1D07DF246FBC8E0EA87AF4C5` | 一致 |
| `artifacts/B05/evidence/receipts.md` | 3355 | `C62364132D07DA278625F19D8A6DDEEB523C84171DCB2D751A5FBAEC626564CC` | 内容实读，见 §5 |

五件全部与冻结表逐字符相等，审核期间无漂移。**I4 通过**。

## §3 FAIL-1 闭合（页对键唯一权威）

### 3.1 两份实现只剩一份

```text
$ rg -n "pairKeyOf|clusterKey" src/server/similarity/pair-store.js
(0 命中，exit=1)

$ rg -n "function pairKeyOf" src/server/similarity
src/server/similarity/pairing.js:16:function pairKeyOf(left, right) {
```

`pair-store.js` 的 `pairKeyOf`（r33 的 `:13—15`）与 `clusterKey` import（r33 的 `:6`）都已删除；
现在唯一的页对键组合实现是 `pairing.js:16—18`，由 `canonicalPairKey`（`:22—25`）包装后导出。

`pair-store.js:3` 新增注释明写「定序与页对键不在这里实现：唯一权威是 `pairing.js` 的
`normalizePair`／`canonicalPairKey`」，`:8` 的 import 正是这两个函数——**声明与代码一致**。

### 3.2 `canonicalPairKey` 导出后没有新增零读者

```text
$ rg -n "canonicalPairKey" src tests
pairing.js:22         （定义，新增 export）
pairing.js:85, :90    （planPairs 既有两处消费）
pair-store.js:8, :71  （本批新消费）
683-pair-key-single-source.test.js:10, :30, :33, :37, :38, :41（用例）
```

`verify-readers` 末行 `PASS ZERO-READER keys=1214`（§9），未出现 `canonicalPairKey` 的 TEST_ONLY 或零读者条目。
即：导出后有**生产读者**（`pair-store.js:71`），不是为导出而导出。

### 3.3 第二份「定序＋拼键」也消失了

r33 §3.2 指出的第三处重复是 `pair-store.js:84—87` 的
`necessaryPairs.map(normalize).filter(Boolean).map(pairKeyOf)`（等价于 `canonicalPairKey`）。
现为 `:71` 一行 `necessaryPairs.map(canonicalPairKey).filter(Boolean)`——**三行变一行，且直调唯一权威**。

FAIL-1 **闭合**。
## §4 FAIL-2 闭合（自配对与死分支）

### 4.1 改前行为（r33 实测原文，作对照基线）

```text
{"normalizePairReturnsNullForSelfPair":null,
 "selfPairInNecessary":[{"workId":9,"pageKey":null,"peerWorkId":9,"peerPageKey":null,"reason":"undecodable"}]}
```

即：`normalizePair` 判自配对为 `null`，但 `normalize()` 的 `?? {...}` 兜底把它救回来，读面返回了自配对行。

### 4.2 改后行为（本席探针 `D:\tmp\b05m5-r34\p1.mjs`，真实迁移库）

```text
{"selfKey":null,
 "fwd":"1|p0|2|","bwd":"1|p0|2|",
 "selfOnly":[],
 "mixed":[{"workId":1,"pageKey":null,"peerWorkId":2,"peerPageKey":null,"reason":"undecodable"}],
 "writeSelf":"TypeError: Cannot read properties of null (reading 'leftPage')",
 "rowsAfterWriteSelf":0}
EXIT=0
```

逐条对上派单要求：

| 要求 | 实测 | 结论 |
|---|---|---|
| 自配对不再被兜底成合法键 | `selfKey: null`（`canonicalPairKey` 直调）；`selfOnly: []`（读面零行） | 达成 |
| 自配对不挤掉合法对 | `mixed` 只回 `1-2` 一行，自配对行未出现 | 达成 |
| 无序键仍成立 | `fwd === bwd === "1|p0|2|"` | 未回归 |
| 写路径不会静默落自配对 | `savePairFact` 收到自配对 → `TypeError: Cannot read properties of null`，库内 0 行 | 显式失败，不静默 |

### 4.3 `filter(Boolean)` 现在是活分支

`pair-store.js:71` 的 `.filter(Boolean)` 作用对象已从「`normalize()` 的结果（永不 falsy）」换成
`canonicalPairKey` 的返回值——后者对自配对**真的**返回 `null`（`pairing.js:24`，探针 `selfKey:null` 佐证）。
所以该行现在过滤的是真实存在的 `null`，不再是对不可达情况的防御。用例
`683-pair-key-single-source.test.js:44—66` 正是用一条直落库的自配对行 + 一条合法行，断言
「自配对行不命中、合法行照常命中」，把这条分支钉成了可复现行为。

### 4.4 写路径的 null 处理是否是新缺陷（不阻断）

`savePairFact`（`:19`）与 `getCompletedPairFact`（`:56`）现在直接 `normalizePair(pair)`，自配对会抛
`TypeError`。派单问「写路径是否可能收到 null」。实测三条上游：

- `executor.js:38` `savePairFact(fact)`：`fact` 来自 `pair` 参数，由 `runner.ensurePairs`（`runner.js:69—73`）
  传 `pendingOf(...)` 的行，而 `pendingOf` 出自 `planPairs(...).pending` → `necessaryPairs` → `dedupePairs`，
  后者在 `pairing.js:40` 已 `if (!normalized) continue` 丢弃同页对；
- `executor.js:22`／`:33` `recordPairFailure`：同一 `pair` 来源；
- `admission.js:32`：`necessaryPairs(...)` 同上。

即上游三处都由 `pairing.js` 的 `samePage` 排除保证了非自配对。所以 TypeError 是**不可达路径上的显式失败**，
不是新增缺陷——按要求 4「不为『以后可能』写回退」，不加 `??` 兜底是对的（r33 的 FAIL-2 根因正是那个兜底）。
`683-pair-key-single-source.test.js:51—52` 也把这条前提写进了用例注释。

FAIL-2 **闭合**。

## §5 FAIL-3 闭合（口径一致与登记载体）

### 5.1 已改对的部分

`report-r41.md` 三处主口径现已一致：

| 位置 | 现文 | 与工作树 |
|---|---|---|
| `:8` | `DONE 3 / PARTIAL 1（未交付项＝listPairFailures 的生产消费路径／ports 键，归属 @B04；店侧函数与真库用例已由 r42-2 落地）` | 相符 |
| `:111` | 标题「处置：店侧函数与真库用例已落地（r42-2），生产消费路径待 gates 同批接入」 | 相符 |
| `:144` | 「未交付项仅 `listPairFailures` 的**生产消费路径**（…`@B04` 归属，去向见 receipts.md「M5 缺口」节）」 | 相符 |

r33 判的「`:151` 写 `listPairFailures` 不落地」也已消除——`:151` 现在是「禁止补丁套补丁」段的
`pairOrigin` 来源唯一，与 `listPairFailures` 无关。

### 5.2 登记载体已建立且写实

```text
$ rg -n "^#" artifacts/B05/evidence/receipts.md
1:# …（M1 段）
5:## seq 644
14:## seq 1034
23:## 跨批登记（M1 段无新增三列项）
32:## M5 缺口          ← r33 时不存在，现已建立

$ rg -n "M5 缺口|@B04|listPairFailures" artifacts/B05/evidence/receipts.md
32:## M5 缺口
34:`depends=@B04`；去向＝gates 例外资格 `(c)②` 条件③（`m5-plan.md:95`／`:566`）。
36:- **缺口项**：`listPairFailures({ workIds, necessaryPairs })` 的生产消费路径。店侧函数
43:- **记账**：本行不判 `已实现`，按 `待依赖 @B04` 登记；生产消费路径补齐后由主控回填。
```

四项要素齐：缺口项具名、`depends=@B04` 是实值（不是 `@Bxx` 占位）、去向指到 gates `(c)②` 条件③、
记账状态写 `待依赖`。M1 段未被改写（`:1—23` 保持原样）。**这一半达成**。

### 5.3 但同一文件仍有两处与工作树冲突的旧文（FAIL-3 不闭合）

```text
$ rg -n "不该在无消费方时存在|届时与判定同批引入" artifacts/B05/m5/build/report-r41.md
11:- R41-02 `listPairFailures`：按「不该在无消费方时存在」处置，原文与反证见 §3；`verify-readers.mjs` PASS。
122:资格判定时才有意义，届时与判定同批引入才不会形成第二套失败事实源。
```

两处都是 r41 时点（函数尚未落地）的陈述，未被 r43 的改写覆盖：

- `:11` 位于 §1 结论的要点列表——同一节里 `:8` 说「店侧函数已落地」，`:11` 说「按不该存在处置」，**互斥**；
- `:121—122` 明说「`listPairFailures` 特有的『`necessaryPairs` 同查询内联过滤』…**届时与判定同批引入**」，
  而该过滤已在 `pair-store.js:70—83` 实现并有用例；`:119` 的前提句「本批失败落账没有读能力缺口」也建立在
  「该读面未引入」之上。

这正是 r33 FAIL-3 的原症状（同一事实两种互斥表示）在**同一文件**内的残留，只是从 `:144`／`:151`
搬到了 `:11`／`:121—122`。按最高要求 5「同一事实不得在多处重复表示」，判定**未闭合**。

### 5.4 闭合所需

把 `:11` 改为「店侧函数已落地（r42-2），生产消费路径待 `@B04`」，把 `:119—122` 整段改为
「本批已具备失败行读面（`listPairFailures`），缺的是 gates 侧资格判定消费方」。
两处都是纯文本订正，不涉代码。

FAIL-3 **未闭合**。
## §6 新缺陷（I1／I3）

### 6.1 I1 改动完备性

本轮改动面：`pair-store.js`（4744→4375）、`pairing.js`（3771→3898，新增 `export canonicalPairKey`）、
新增 `683-pair-key-single-source.test.js`、`report-r41.md` 文本、`receipts.md` 新增 M5 缺口节。
逐项核消费方：

| 变更 | 消费方是否跟上 | 实测 |
|---|---|---|
| `pair-store.js` 删 `clusterKey` import | 本文件不再用 `clusterKey` | `rg "clusterKey" pair-store.js` 0 命中 |
| `pair-store.js` 改用 `canonicalPairKey` | 只在 `:71` 一处使用 | 该行即全部使用点 |
| `pairing.js` 新增 `export canonicalPairKey` | 两个生产读者（`pairing.js:85`／`:90` 既有、`pair-store.js:71` 新增）＋用例 | 无零读者 |
| `pair-store.js` 删 `normalize()` 辅助函数 | 两个调用点改为直调 `normalizePair` | `:19`／`:56` |
| 新增用例文件 | 文件名 seq 前缀 `683-` 合规范 | 11 例全绿（§9） |

**无遗漏消费方**。`repository.js`／`wiring/similarity.js` 未被本轮改动（r33 已核冻结一致）。

### 6.2 I3 消费端反证

派单问两点：

**(a) `pairing.js` 新增导出是否改变既有 `normalizePair`／`necessaryPairs` 语义？**

没有。`normalizePair`（`:27—33`）与 `necessaryPairs`（`:54—67`）的函数体在 r33→r34 之间未变
（r33 冻结 `pairing.js` 是 3771 B / `433FDCE…`，本轮 3898 B / `9C3602F…`；差 127 B 全部来自
`canonicalPairKey` 的 `export` 关键字、`:21` 新增的一行注释与 `:20` 注释改写）。
既有三处内部调用（`:23`／`:31` 内、`:85`／`:90`）语义不变。全量 1410 例 0 fail 佐证（§9）。

**(b) `pair-store.js` 入参改用 `normalizePair` 后写路径是否可能收到 null？**

不会（上游保证），且若真收到会显式 TypeError 而非静默落库（§4.4 已列三条上游）。
这是**正确的失败方式**：r33 判 FAIL-2 的根因就是「用 `??` 把 null 静默兜底」，现在改成让 null 自然暴露。

### 6.3 是否引入第三处键实现

```text
$ rg -n "clusterKey\(" src/server/similarity
cluster.js:7, :12            （定义＋自身）
cluster-store.js:21, :30     （页身份）
pairing.js:17, :85, :93      （页对键／成员集合）
runner.js:85                 （页身份）
```

`pair-store.js` 已从该列表消失。页对键组合只剩 `pairing.js:17`（被 `:22`／`:31`／`:41` 使用）。**无第三处**。

本轮**未引入新缺陷**。

## §7 结构四条（全量重判）

### 7.1 依赖接口不依赖实现

| 模块 | import | 判定 |
|---|---|---|
| `pair-store.js` | `../db.js`（`withTransaction`）、`./pairing.js`（`canonicalPairKey`／`normalizePair`） | 两条都是导出签名 |
| `pairing.js` | `./cluster.js`（`clusterKey`） | 单向 |
| `cluster.js` | 无 | 通过 |
| `repository.js` | 六店＋commit＋view | 组合根窄面分发 |
| `wiring/similarity.js` | 六个导出工厂 | 无深引用 |

依赖图 `pair-store → pairing → cluster`，无环，无兄弟店互相 import。**通过**。

### 7.2 单一职责

`pair-store.js` 六个面（`listPairFacts`／`listCompletedPairFacts`／`getCompletedPairFact`／
`listPairFailures`／`savePairFact`／`recordPairFailure`）全部只服务「页对事实」一个问题；
删 `similarity_pair` 则六面同灭（r30 §3.2 D2 反证）。移走键逻辑后本文件不再含第二个问题
（键归属 `pairing.js`），**比 r33 更纯**。**通过**。

### 7.3 组合优先于继承

`rg "extends " src/server/similarity src/server/wiring/similarity.js` → 0 命中。工厂＋对象字面量。**通过**。

### 7.4 状态纪律

- `rg "^(let|var) " src/server/similarity` → 0 命中。
- `pair-store.js` 顶层只有 `COLUMNS` 常量（不可变字符串）与两个 `export function`；
  `canonicalPairKey`／`pairKeyOf` 是纯函数。
- 本域无 `@state-holder` 持有者，登记清单与代码一致。**通过**。

四项全量重判：**接口依赖 PASS／单一职责 PASS／组合优先 PASS／状态纪律 PASS**。

## §8 五条最高要求逐条表态

| # | 要求 | 表态 | 依据 |
|---|---|---|---|
| 1 | 功能完整 | PASS | 页对键单一权威＋自配对无键均有用例（`683-pair-key-single-source.test.js` 3 例）与探针（§3／§4）；`listPairFailures` 4 例在案；未交付项（生产消费路径）已在 `receipts.md:32` 具名登记 `depends=@B04`＋去向，第一段③成立 |
| 2 | 模块化 | PASS | 四子条全量重判通过（§7）；`pair-store` 去键后职责更单一；`cluster.js` 仍零 import；无 `extends`；无模块级可变状态 |
| 3 | 禁止补丁套补丁 | PASS | 页对键只剩 `pairing.js` 一处权威（§3.1）；无覆写／旁路／兼容层；r33 的第二份实现被**删除**而非并存 |
| 4 | 禁止给不存在的东西加判定 | PASS | r33 的死分支已消灭（`filter(Boolean)` 现在过滤真 null，§4.3）；未新增兜底、未新增不可达分支；写路径的 TypeError 落在不可达路径上，未加回退 |
| 5 | 必须留下良好的修改空间 | **FAIL** | `report-r41.md` 内 `:11`／`:121—122` 仍称该读面「不该存在」「届时与判定同批引入」，与 `:8`／`:111`／`:144` 及工作树互斥——同一事实多处冲突（§5.3） |

第 1—4 项通过，第 5 项不成立。**审核结论按「五项同时成立」为 FAIL。**
## §9 gate

| 项 | 命令 | 结果 | 退出码 |
|---|---|---|---|
| 全量 | `node --test --test-timeout=60000` | `tests 1410 / pass 1409 / fail 0 / skipped 1 / duration_ms 35021.6` | `0` |
| 定向 | `node --test --test-timeout=60000` 四 glob（similarity＋waterfall，unit＋integration） | `tests 286 / pass 286 / fail 0 / skipped 0` | `0` |
| 定向（本单三文件） | `node --test 683-pair-key-single-source.test.js 683-list-pair-failures.test.js 683-pair-failure.test.js` | `tests 11 / pass 11 / fail 0` | `0` |
| 体积（钩子 11 后缀） | `Get-ChildItem src,tests -Recurse -File` 过滤 `>20000` | `HOOK_COUNT=0` | — |
| 关键文件体积 | — | `pair-store.js` 4375／`pairing.js` 3898／`683-pair-key-single-source.test.js` 3384 | — |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | `0` |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | `0` |
| 校验器 3 | `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` | `0` |
| 校验器 4 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1214` | `0` |

`verify-readers` 未出现 `canonicalPairKey` 条目——即新增导出有生产读者（`pair-store.js:71`），
不是零读者公开面（§3.2）。

全量中未出现 `misc-search`／`src/web/misc-search` 相关失败（该面属 B09，按派单不计本单阻断）。

## §10 观察项（不阻断）

1. **`report-r41.md:12` 的 gate 数字仍是 r41 时点的**（`定向 279/279`、`全量 1393`），与当前
   286／1410 不符。属历史记录、不影响本轮判定，但同一文件同时存在「r41 时点快照」与「r42-2／r43 追记」，
   建议整改时在 §4 加一句时点标注，避免下轮再被误读为漂移。
2. **`report-r41.md:62` 的 `pair-store.js:73—75` 行号已失效**（`recordPairFailure` 现为 `:88—90`）。
   我另复核了同文件的其它行号引用：`:114` 的 `pair-store.js:70` 正确（`listPairFailures` 定义行）、
   `:119` 的 `repository.js:35` 正确（`listPairFacts: pairs.listPairFacts`）与 `runner.js:37` 正确
   （`...repository.listPairFacts(roundId)`）——只有 `:62` 一处滞后。属记录层问题。
3. **`m5-plan.md:566` 被反复引作「判据单点」**，但该行是「完成回执」段；真正的判据单点是 `:573`。
   `report-r41.md:117`、`receipts.md:34` 均沿用 `:566`。本席按「内容对、行号错」处理（r33 §4 已判过一次），
   不阻断，但建议主控在批次表统一订正。
4. **`savePairFact` 对自配对的 TypeError**（§4.4）：当前不可达，但错误类型是 JS 原生 TypeError 而非领域错误。
   若将来某个新入口误传自配对，报错信息（`Cannot read properties of null`）会很难定位。
   属「不为以后可能写回退」的正当取舍，只登记不改。
5. **`pair-store.js:71` 的 `.filter(Boolean)`** 现在有意义，但若上游 `necessaryPairs` 已保证非自配对，
   这条过滤仍是防御性的。与 #4 同源：它防的是**调用方传入的集合**（`listPairFailures` 的入参来自 gates），
   不是内部不变量，故保留合理。

---

**审核范围声明**：本单只判 r43 增量（`pair-store.js` 去键＋去兜底、`pairing.js` 导出 `canonicalPairKey`、
新增 `683-pair-key-single-source.test.js`、`report-r41.md` 订正、`receipts.md` 新增 M5 缺口节）
及其对既有行为的反向影响；§7 四子条与 §8 五项均为全量重判，不是沿用旧结论。
