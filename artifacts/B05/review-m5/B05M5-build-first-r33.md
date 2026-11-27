# B05 M5 施工 · 一审增量 r33（r42 整改后）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）；审核对象＝工作树当前状态。
判据锚点＝一审 r32 §4.5（主控裁定走「本批落地」路径）；`report-r42.md` 只作定位线索，不作证据。

## §1 结论

B05M5_BUILD_REVIEW: PASS 3 / FAIL 3

计数口径＝派单六问：①实现正确性＝**FAIL**（页对键组合第二份实现＋不可达分支）；②ports 反驳＝PASS；
③`PARTIAL 1` 记账＝**FAIL**（`:144`／`:151` 仍写相反事实，指定载体仍不存在）；④新缺陷＝**FAIL**
（`pairKeyOf` 是本轮新增的第二份页对键组合）；⑤结构四条＝PASS；⑥gate＝PASS。

- **`listPairFailures` 的函数面本身是对的**：签名与返回列逐字合 `m5-plan.md:95`，两个过滤条件在**一条** SQL
  内完成，无序页对经 `normalizePair` 定序后命中（§3.1，探针 + 4 例全绿）。
- **FAIL-1（要求 5／3）**：`pair-store.js:13—15` 的 `pairKeyOf` 与 `pairing.js:16—18` 的 `pairKeyOf`
  **同名同体**、都是私有函数，各自实现「页对键＝clusterKey(left)|clusterKey(right)」。
  `pairing.js:20` 原文自称这是「页对的**唯一**键表示」，现在有两份（§3.2）。
- **FAIL-2（要求 4）**：`pair-store.js:86` 的 `.filter(Boolean)` 是不可达分支——`normalize()`
  （`:17—24`）用 `?? {...}` 兜底，永不返回 falsy，`normalizePair` 的 `null`（自配对）被兜底吃掉（§3.3）。
- **FAIL-3（要求 5）**：`report-r41.md:8` 已改成 `PARTIAL 1`，但同文件 `:144` 仍写「未交付项仅
  `listPairFailures`」、`:151` 仍写「`listPairFailures` **不落地**正是为不放无调用方公开面」——
  后者与工作树直接冲突；`m5-plan.md:857` 指定的唯一载体 `receipts.md`「M5 缺口」节仍不存在（§5）。
- **ports 反驳成立**（§4）：四条依据三条逐字对得上，一条行号错（引的是 `:573` 不是 `:566`）；
  结论「无消费方不加键」符合 `repository.js:3—4` 与 `676-repository-surface.test.js:3`。
  但「不加键」只解决**公开面**问题，不替代**登记**义务，二者不是同一件事。
- 结构四条全量重判 PASS（§7）；五项逐条表态见 §8（1、5 不成立）；gate 全绿（§9）。

## §2 候选冻结复核（I4）

| 文件 | 字节（实测） | SHA-256（实测） | 与冻结 |
|---|---:|---|---|
| `similarity/pair-store.js` | 4744 | `29C09EE2CC72839502DA810EDF704F27FC87FE0F03197D6330B05D2446CF0E04` | 一致 |
| `similarity/repository.js` | 2110 | `361EEC6122474CBA89BA30CB3CA5C9D82147A78D70BF4DB47851CED796BE36DF` | 一致 |
| `wiring/similarity.js` | 3579 | `3244B25261B7F2F712D058FC67E96242F6BB4AEB6F248B05386AFB9142B23040` | 一致 |
| `tests/unit/similarity/683-list-pair-failures.test.js` | 4183 | `42B0A80909961A5A529DC2DB25EB7AE92E5992CC1D07DF246FBC8E0EA87AF4C5` | 一致 |
| `tests/unit/similarity/683-pair-failure.test.js` | 4738 | `A689AABBF9A4733F0A3CEF418CD226D212E910ABA94445FB474645108A0A03F9` | 一致 |

五件全部与冻结表逐字符相等，**无 I4 漂移**。

**关于派单提到的 4858 B 差异**：`report-r42.md:88`／`:99` 记 4858 B，实测 4744 B（差 114 B）。
判定为**报告数字滞后**、不是未申报改动，依据三条：
① 工作树哈希＝冻结表哈希，候选即被审对象；② `report-r42.md:73` 自述「首版多选了 `COLUMNS`＋reason
（多余三列），按 :95 收窄」——收窄删掉的正是列名文本，方向与 114 B 相符；
③ 报告内的行号也是旧版（`:20` 记 `pairKeyOf` 在 `:10—:16`、`listPairFailures` 在 `:73—:92`，
实测为 `:13—:15`／`:83—`:100`），说明报告写于最后一次收窄之前。
按派单要求如实登记，但**不判 FAIL**（记录层滞后，不是内容层漂移）。

## §3 `listPairFailures` 实现正确性

### 3.1 对得上的部分（实跑）

```text
$ node --test tests/unit/similarity/683-list-pair-failures.test.js tests/unit/similarity/683-pair-failure.test.js
✔ 683 listPairFailures：只返回 workIds 内且页对键 ∈ necessaryPairs 的 failed 行
✔ 683 listPairFailures：无序页对按规范化键命中，completed 行永不返回
✔ 683 listPairFailures：cover_unavailable 行不冒充解码确定性，空入参恒空
✔ 683 listPairFailures：多页作品按 pageKey 区分，不把同 workId 另一页并入
ℹ tests 8  ℹ pass 8  ℹ fail 0
EXIT=0
```

| 派单要求 | 实测 | 结论 |
|---|---|---|
| 签名逐字合 `:95` | `listPairFailures({ workIds, necessaryPairs })`（`pair-store.js:83`） | 合 |
| 返回列逐字合 `:95` | `workId, pageKey, peerWorkId, peerPageKey, reason`（`:89—90`），不夹带 result/state/origin | 合 |
| 仅 `state='failed'` | `WHERE pair_state = 'failed'`（`:92`） | 合 |
| `workIds` 过滤 | 两端各一条 `IN (SELECT value FROM json_each(?))`（`:93—94`） | 合 |
| 页对键 ∈ `necessaryPairs` | `IN (SELECT value FROM json_each(?))`（`:95—97`），键由调用方集合现算 | 合 |
| 同一次查询、无二次查询 | 单条 `all(...)`（`:88`），无循环查询、无缓存表 | 合 |
| 页身份编码唯一权威 | 复用 `clusterKey`（`:14`，来自 `cluster.js:7`） | 合（但见 3.2） |

自建探针（`D:\tmp\b05m5-r33\p1.mjs`，真实迁移库）另验了边界：

```text
{"clusterKeyForm":"1||2|",
 "rows":[{"workId":1,"pageKey":null,"peerWorkId":2,"peerPageKey":null,"reason":"undecodable"}],
 "emptyWorkIds":[],"emptyNecessary":[],"pipeKey":"1|a|b|2|","sqlKeyForPipe":"1|a|b|2|"}
EXIT=0
```

JS 侧 `clusterKey(a)|clusterKey(b)` 与 SQL 侧 `ifnull(work_id,'')||'|'||…` **逐字同形**（含 `pageKey` 自带
`|` 的情形，`p4.mjs` 亦实测命中），故两侧不会因格式差异静默漏行。
### 3.2 FAIL-1：页对键组合出现第二份实现（要求 5／3）

`pairing.js:16—18`（既有，r33 之前就在）：

```js
function pairKeyOf(left, right) {
  return `${clusterKey(left)}|${clusterKey(right)}`;
}
```

`pair-store.js:11—15`（**本轮新增**）：

```js
// 页对的唯一键表示（pairing.js:20 同式）：两端先经 normalizePair 定序，再取 clusterKey 拼接。
// 键不落库、不缓存，只在本文件与入参比较时现算。
function pairKeyOf(page, peer) {
  return `${clusterKey(page)}|${clusterKey(peer)}`;
}
```

三个事实：

1. **同名同体**：两处函数名都是 `pairKeyOf`，函数体逐字符等价（模板串 ＋ `clusterKey` ×2 ＋ `|`）。
   注释自己写着「pairing.js:20 同式」——即承认这是**同一事实的第二份表示**。
2. **都是私有**：`pairing.js:16` 与 `pair-store.js:13` 都没有 `export`；`pairing.js` 只导出
   `normalizePair`／`necessaryPairs`／`planPairs`（`rg "^export"` 实测三行）。所以不是「复用同一个导出」，
   而是**各写一份**。
3. **原注释明说是唯一**：`pairing.js:20` 原文「页对的**唯一**键表示：两端先经 `normalizePair` 定序，
   再取 `pairKeyOf`（已完成事实与待办对共用）」——「已完成事实与待办对共用」正是要覆盖 `similarity_pair`
   这一侧，而 `pair-store` 又自建了一份，与该句直接冲突。

这是最高要求 5「同一事实不得在多处重复表示」的字面违反，也是要求 3「同一业务规则只有一个权威实现」的问题：
将来页对键若要改格式（例如换成 `\u0001` 分隔或加长度前缀），必须同时改两处，漏一处就静默漏行。

**判据边界（我不越权）**：`clusterKey` 本身只有一份（`cluster.js:7`），页身份编码**没有**第二套——
这一点符合要求。出问题的是**组合层**：`clusterKey(a)|clusterKey(b)` 这个「页对键」的拼法出现两次。

**修法（二选一，均为一处承载）**：

1. `pairing.js` 导出 `pairKeyOf`（或在 `canonicalPairKey` 之上导出 `pairKeyOf({…四元组})`），
   `pair-store.js` import 后使用；或
2. `pair-store.js` 直接 import 现成的 `normalizePair` 结果并用一个**已导出**的键函数，
   删除本文件内的 `pairKeyOf`。

注意 `canonicalPairKey`（`pairing.js:21`）已经做了「定序＋拼键」这件事，只是没导出——
`pair-store.js:84—87` 的 `necessaryPairs.map(normalize).filter(Boolean).map(pairKeyOf)` 与该函数**逻辑等价**，
说明这份逻辑已被实现两次（一次在 `pairing.js:21—24`，一次在 `pair-store.js:84—87`）。

### 3.3 FAIL-2：`.filter(Boolean)` 是不可达分支（要求 4）

`pair-store.js:17—24`：

```js
function normalize(pair) {
  return normalizePair({ ... }) ?? { leftPage: {...}, rightPage: {...} };
}
```

`normalizePair`（`pairing.js:26—32`）在两端同一页身份时 `return null`（`:29`）。`normalize()` 用 `??` 兜底成
一个**非 null** 的对象，因此：

- `pair-store.js:86` 的 `.filter(Boolean)` 永远过滤不掉任何元素 —— 死分支；
- 更实质的是：**自配对（workId 与 peerWorkId 相同且 pageKey 相同）被兜底成了合法键**，
  而 `normalizePair` 的设计意图是「这种对不存在」。探针实测（`p5.mjs`）：

```text
{"normalizePairReturnsNullForSelfPair":null,
 "selfPairInNecessary":[{"workId":9,"pageKey":null,"peerWorkId":9,"peerPageKey":null,"reason":"undecodable"}]}
```

即：一条自配对的 failed 行 + 一个自配对的 `necessaryPairs` 项，读面**照样返回了它**。
`p3.mjs` 同样复现。

这不是「多校验一次」（那是要求 4 的另一半），而是**兜底掩盖了上游的 null 语义**：
`normalize()` 的 `??` 让「同一页」这一不变量在 store 内失效，`filter(Boolean)` 则是为这个已失效的不变量
写的防御代码——两处都在给不存在的情况加判定。

按 `:95`「页对键 ∈ necessaryPairs」的字面义务，自配对不应有任何键（`normalizePair` 已判 null），
所以读面返回它是**语义错误**，不只是死代码。修法：`normalize()` 不用 `??` 兜底（直接返回
`normalizePair(...)`），让 `filter(Boolean)` 变成有意义的过滤；或若确定上游永不传自配对，
则删掉 `filter(Boolean)` 并保留兜底——**二者不能同时留**（现在是既兜底又过滤，两边互斥）。

### 3.4 一处需要主控裁定（不阻断本单，登记于 §10）

`workIds` 过滤用的是**两端各自** `IN workIds`（`:93—94`）。若某组的未完成件集合只含一端（例如只把
`workId=1` 传入、对端 `workId=2` 不在集合），该失败行不会返回。`:95` 原文是「给定**作品集合**内的终态失败行」，
两种读法都讲得通（「行两端都在集合内」或「行任一端在集合内」）。施工方选了前者，用例 `:31—34` 也按前者写。
我按「行两端都在集合内」判**合于原文**（更严的一侧，不会放大证据面），只登记不判错。
## §4 「不加 ports 键」的反驳是否成立

施工方四条依据，逐条回原文核（`report-r42.md:76—79`）：

| # | 施工方引文 | 原文实测 | 判定 |
|---|---|---|---|
| ① | `repository.js:3—4`「端口键即消费方调用面，不额外分发无人读的键」 | `repository.js:3—4` 逐字一致 | **成立** |
| ① | `676-repository-surface.test.js:3` 把 `ports.runner` 键集合钉成断言 | `:3` 原文「多一个键即为给不存在的东西加公开面」；`:35—57` 确把 runner 十键与 executor 三键 `deepEqual` | **成立** |
| ② | `m5-plan.md:566` 说该读面「经组合根注入，gates 不 import B06 内部」 | **该句不在 `:566`**：`:566` 是「完成回执」段。含「经组合根注入」的是 `:95`（`listPairFailures` 定义行）与 `:573`（`partialReleaseEligible` 判据）；含「gates 不 import」的是 `:159`／`:570`／`:573`／`:740` | **行号错，内容对** |
| ② | `createGates({ repository, clock })` 拿的是 repository 不是 `stores.ports` | `gates.js:9` 逐字一致 | **成立** |
| ④ | GM-325 尚未存在，`BATCH_PLAN.csv:637` 记 B04 | `rg "advancePartialRelease\|partialReleaseEligible" src tests` → 0 命中；`BATCH_PLAN.csv:637` = `636,GM-324,…,B04`／`:638` = `637,GM-325,…,B04` | **成立**（行号应为 `:638`） |

四条依据中三条逐字对得上、一条仅行号错位（不影响结论）。**反驳成立**。

### 4.1 但「不加键」与「不登记」是两件事

- **不加键**：正确。`ports` 是「消费方真实调用面」的快照，GM-325 未落地时加键就是给不存在的东西加公开面
  （要求 4），且会推翻 `676` 的键集合断言。这一点施工方判对了。
- **登记**：与加不加键无关。AGENTS.md 收口判据第一段③要求「未交付项列入本批欠账清单并写去向」，
  `m5-plan.md:857` 指定唯一载体＝`receipts.md` 的「M5 缺口」节。**该节至今不存在**（§5）。

施工方把「不加键」当成「不必登记」的理由（`report-r42.md:64`「处置：端口键不加…报告如实登记 `depends=@B04`」），
但 `depends=@B04` 只写在自己报告里，`rg "@B0[0-9]"` 在 `report-r41.md` 0 命中、在 `report-r42.md` 仅
`:64` 一处——**指定载体仍是空的**。所以：反驳成立、登记不成立，两件事分开判。

### 4.2 「店侧函数在、消费路径缺失」在 `:95`／`:573` 下是否可接受

**可接受，且这正是主控裁定的路线**。依据：

- `:95` 定义的是 SIM/REPO 的**读面签名**，不是「必须有生产消费者才可存在」；
- `:573` 原文「`SIM/REPO:listPairFailures(...)`（:82——…）**经组合根注入**」——注入点属 gates 的组合根，
  是 GM-325 落地时的接线，不是本批的产出；
- 施工方在 `:95` 的签名下交付了函数＋真库用例，`verify-readers` 记 `TEST_ONLY … src=0 tests=7`
  （§9 实测），即**已知零生产读者**且被工具如实标出，不是偷偷藏起来的空面。

故 4.2 判**可接受**；但见 4.1：可接受的前提是「登记写实」，这一条没做到（FAIL-3，§5）。

## §5 `PARTIAL 1` 记账

### 5.1 已改对的部分

`report-r41.md:8` 现为：

```text
B05_M5_FIX_G: DONE 3 / PARTIAL 1（未交付项＝`listPairFailures` 的生产消费路径／ports 键；店侧函数与真库用例已由 r42-2 落地）
```

与 `report-r42.md:3` 的 `DONE 0 / PARTIAL 1` 口径一致（两份报告各自计自己的范围），`PARTIAL` 数不再自相矛盾。
这一处**改对了**。

### 5.2 但同一文件里仍有两处相反的陈述（FAIL-3）

| 位置 | 原文 | 与工作树／结论行的关系 |
|---|---|---|
| `report-r41.md:144` | 「未交付项仅 `listPairFailures`（§3.3，消费方 gates 未实现，需写 `@Bxx` 归属）」 | 与 `:8`「未交付项＝生产消费路径／ports 键」**范围不同**：`:144` 说函数本身没交付，`:8` 说函数已交付、缺消费路径 |
| `report-r41.md:151` | 「`listPairFailures` **不落地**正是为不放无调用方公开面（§3.3）」 | **与工作树直接冲突**：`pair-store.js:83` 已落地，`rg` 实测命中 |

即：`report-r41.md` 内三处（`:8`／`:144`／`:151`）对「`listPairFailures` 到底交没交」给出**两种互斥答案**。
这正是 r32 FAIL-2 指出的同一问题，只改了一处，另两处未跟上。施工方在 `report-r42.md:82` 自己写道
「该行现已需改为『消费路径』」——**知道要改，但没改**。

### 5.3 指定载体仍不存在

```text
$ rg -n "^#" artifacts/B05/evidence/receipts.md
1:# B05 evidence/receipts.md — 登记与跨批三列（M1 段）
5:## seq 644（登记：来源缺上传日期不建新排序机制）
14:## seq 1034（跟随 646/647/673 ＋「保存图片≠瀑布流新增作品」登记核对）
23:## 跨批登记（M1 段无新增三列项）
$ rg -n "M5 缺口" artifacts/B05/evidence/receipts.md
(0 命中，exit=1)
```

`m5-plan.md:857` 的唯一载体仍是空的，`@B04` 只出现在施工报告正文（`report-r42.md:64`），不在登记账里。
**FAIL-3 成立**：闭合只需两件小事——把 `report-r41.md:144`／`:151` 改成与 `:8` 一致的口径，
并在 `receipts.md` 建「M5 缺口」节写 `depends=@B04`＋去向＝gates `(c)②条件③`。
## §6 新缺陷（I1／I3）

### 6.1 I1 改动完备性

本轮改动只落在 `pair-store.js`（4744 B）＋新增 `683-list-pair-failures.test.js`（4183 B）；
`repository.js`／`wiring/similarity.js` 哈希与 r32 冻结一致（未改）。逐项核：

| 消费方 | 是否需要跟上 | 实测 |
|---|---|---|
| `repository.js:16` `createPairStore(db, { clock })` | 工厂签名未变（仍 `(db, { clock })`） | 无需改 |
| `ports` 三处 | 未新增键，形状未变 | 无需改 |
| `wiring/similarity.js` | 只消费 `stores.ports.*`，不碰 `stores.pairs` | 无需改 |
| `pair-store` 的既有四个读/写面 | 签名未变（`savePairFact`／`listPairFacts`／`listCompletedPairFacts`／`getCompletedPairFact`／`recordPairFailure`） | 未变 |
| `pair-store` 新增 import | `normalizePair`（`pairing.js`）、`clusterKey`（`cluster.js`） | 两者都是已导出的公开签名，不是深引用内部路径 |

**无遗漏消费方**。但见 §6.2：新增的 import 组合出了一份重复实现。

### 6.2 I3 消费端反证：`pairKeyOf` 是第二份表示（FAIL-1 的 I3 面）

派单问「`pairKeyOf` 与 `cluster.js` 的 `clusterKey` 是否仍是同一事实的两处表示」。回答：

- `clusterKey` **只有一份**（`cluster.js:7`，被 `pair-store.js:6` import）——页身份编码没有第二套，这一点合规。
- **但页对键的组合有两份**：`pairing.js:16—18`（既有）与 `pair-store.js:13—15`（本轮新增），
  同名、同体、同为私有（§3.2）。这是 I3 意义上的「消费方拿到既有能力却另写一份」。

依赖方向本身仍是单向：`pair-store → pairing`、`pair-store → cluster`，`pairing → cluster`，无环。
`rg "pair-store" src tests` 只有 `repository.js:8`（组合根）与 `round-store.js:3`（注释）——没有反向依赖。
所以 I3 的问题是**重复实现**，不是**循环依赖**。

### 6.3 是否还有第三处

```text
$ rg -n "clusterKey\(" src/server/similarity
cluster.js:7        （定义）
cluster.js:12       （自身使用）
cluster-store.js:21, :30   （簇成员键——页身份，非页对键）
pairing.js:17, :30, :40    （页对键组合）
pairing.js:85, :92         （成员集合——页身份）
pair-store.js:14           （页对键组合 ← 新增）
runner.js:85               （页身份集合）
```

「页对键组合」只有 `pairing.js:17`／`:30`／`:40` 与 `pair-store.js:14` 两处实现（后者是本轮新增）。
其余都是**页身份**（单页 `clusterKey`），属正确复用。

## §7 结构四条（全量重判）

### 7.1 依赖接口不依赖实现

| 模块 | 依赖 | 判定 |
|---|---|---|
| `pair-store.js` | `../db.js`（`withTransaction`）、`./pairing.js`（`normalizePair`）、`./cluster.js`（`clusterKey`） | 三条都是导出签名，无深引用内部字段 |
| `cluster.js` | 零 import | 通过 |
| `pairing.js` | `./cluster.js`（`clusterKey`） | 单向 |
| `repository.js` | 六个店 + `commit` + `view` | 组合根，按消费方窄面分发 |
| `wiring/similarity.js` | 六个模块的导出工厂 | 无深引用 |

依赖图无环（`pair-store → pairing → cluster`、`pair-store → cluster`；`pair-store` 无被兄弟店 import）。
**通过**。

### 7.2 单一职责

`pair-store.js` 全部输出：`listPairFacts`／`listCompletedPairFacts`／`getCompletedPairFact`／
`listPairFailures`／`savePairFact`／`recordPairFailure` —— 六个面全部只服务「页对事实」这一个问题；
移走该问题则六个一起失效（r30 §3.2 D2 删表反证：删 `similarity_pair` 后簇读面照常、页对侧全灭）。
`listPairFailures` 是「同一份事实的第六种读法」，与 `listPairFacts` 同问题，不构成「还…还…顺手…」。

**但**：`pair-store.js:13—15` 的 `pairKeyOf` 与 `pairing.js:16—18` 重复，属要求 5 的重复表示，
不属单一职责失守（模块归属仍是一个问题）。单一职责**通过**，重复表示另计（§3.2）。

### 7.3 组合优先于继承

`rg "extends " src/server/similarity src/server/wiring/similarity.js` → 0 命中。全部工厂＋对象字面量。**通过**。

### 7.4 状态纪律

- `rg "^(let|var) " src/server/similarity` → 0 命中（无模块级可变状态）。
- `pairKeyOf`／`normalize` 都是模块级**纯函数**（输入→输出，不碰外部）；`COLUMNS` 是模块级常量（不可变）。
- 本域无 `@state-holder` 持有者，登记清单与代码一致。
- `wiring/similarity.js:30` 的 `let runner = null` 是**函数内**局部变量（每 `createSimilarityDomain` 调用一份），
  不是模块级状态；且 `runner` 的唯一写方就是同函数 `:51`，读方 `:65`，无外部泄漏。**通过**。

四项全量重判：**接口依赖 PASS／单一职责 PASS／组合优先 PASS／状态纪律 PASS**。
（要求 5 的重复表示问题不在四子条内，单列于 §3.2。）
## §8 五条最高要求逐条表态（M5 30 seq：124／125 不涉及）

| # | 要求 | 表态 | 依据 |
|---|---|---|---|
| 1 | 功能完整 | **FAIL** | `listPairFailures` 的函数面与两条件内联已落地且有 4 例红→绿（§3.1）；但未交付项（生产消费路径／ports 键）在 `m5-plan.md:857` 的指定载体 `receipts.md` 里**仍无登记**（§5.3），收口判据第一段③不成立 |
| 2 | 模块化 | PASS | 四子条全量重判通过（§7）；`pair-store` 六面同属页对事实一个问题；`cluster.js` 仍零 import；无 `extends`；无模块级可变状态 |
| 3 | 禁止补丁套补丁 | **FAIL** | 页对键组合出现两份实现（`pairing.js:16—18` 与 `pair-store.js:13—15`，同名同体），违反「同一业务规则只有一个权威实现」；不是覆写/旁路，但正是该条要防的「两处各写一份」 |
| 4 | 禁止给不存在的东西加判定 | **FAIL** | `pair-store.js:86` 的 `.filter(Boolean)` 永不可触发（`normalize()` 的 `??` 兜底已吃掉 `normalizePair` 的 `null`），属不可达分支；且该兜底让自配对通过读面（§3.3 探针 `selfPairInNecessary` 返回一行） |
| 5 | 必须留下良好的修改空间 | **FAIL** | ①页对键两处表示（同 #3）；②`report-r41.md` 内 `:8`／`:144`／`:151` 三处对「是否已落地」给出互斥答案（§5.2），同一事实多处冲突 |

第 2 项通过；第 1、3、4、5 项不成立。**审核结论按「五项同时成立」为 FAIL。**

## §9 gate

| 项 | 命令 | 结果 | 退出码 |
|---|---|---|---|
| 全量 | `node --test --test-timeout=60000` | `tests 1407 / pass 1406 / fail 0 / skipped 1 / duration_ms 36703.8` | `0` |
| 定向 | `node --test --test-timeout=60000` 四 glob（similarity＋waterfall，unit＋integration） | `tests 283 / pass 283 / fail 0 / skipped 0` | `0` |
| 定向（本单两文件） | `node --test 683-list-pair-failures.test.js 683-pair-failure.test.js` | `tests 8 / pass 8 / fail 0` | `0` |
| 体积（钩子 11 后缀） | `Get-ChildItem src,tests -Recurse -File` 过滤 `>20000` | `HOOK_COUNT=0` | — |
| 关键文件体积 | — | `pair-store.js` 4744／`683-list-pair-failures.test.js` 4183 | — |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | `0` |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | `0` |
| 校验器 3 | `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` | `0` |
| 校验器 4 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1214` | `0` |

`verify-readers` 对本次新增面的登记（工具自报，非我的判据）：

```text
TEST_ONLY  createPairStore.listPairFailures  (src/server/similarity/pair-store.js:83)  src=0 tests=7
```

即工具如实标出「生产零读者、仅测试在读」——与 §4.2 的「可接受」一致，也说明它是**已知并登记在快照里的**
零读者面，不是隐藏的空面。

全量中未出现 `misc-search`／`src/web/misc-search` 相关失败（该面属 B09，按派单不计本单阻断）。

## §10 观察项（不阻断，供主控登记）

1. **`report-r42.md:88`／`:99` 的 4858 B 是旧数**：实测 4744 B（§2）。报告内行号也停留在收窄前版本
   （`:73` 记 `:10—:16`／`:73—:92`，实测 `:13—:15`／`:83—`:100`）。属记录层滞后，建议整改时一并订正，
   否则下轮又会被当成漂移。
2. **`workIds` 过滤的两种读法**（§3.4）：施工方取「行两端都在 `workIds` 内」，我判合于 `:95` 字面。
   若 gates 侧将来按「任一端在集合内」消费，需在 `:95` 明确一句，避免两处各按自己的读法实现。
3. **`canonicalPairKey` 未导出**（`pairing.js:21`）：它已经完成「定序＋拼键」，`pair-store.js:84—87` 又用
   `normalize().map(pairKeyOf)` 重做了一遍等价逻辑。若按 §3.2 修法 1 落地，可顺带把这个函数导出并让两侧共用，
   一次消掉两处重复（键组合 + 定序后拼键）。
4. **`m5-plan.md:566` 的行号引用在施工报告里被普遍写错**（§4 表第 3 行）：`report-r42.md` 三处引 `:566`
   指「经组合根注入」，实际在 `:95`／`:573`。不影响结论，但下轮核对原文时容易踩空。
5. **`report-r41.md` 与 `report-r42.md` 并存且结论相反**（`r42:110` 自述 O-42-3 已声明）。本轮按 r42 判，
   但 r41 未做「已被 r42 取代」的显式标注，建议主控在批次表指向 r42。

---

**审核范围声明**：本单只判 r42 增量（`pair-store.js` 新增 `pairKeyOf`＋`listPairFailures`、新增
`683-list-pair-failures.test.js`、`report-r41.md:8` 结论行）及其对既有行为的反向影响；
§7 四子条为全量重判、§8 五项为逐条重判，不是沿用旧结论。