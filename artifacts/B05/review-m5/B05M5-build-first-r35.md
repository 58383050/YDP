# B05 M5 施工 · 一审增量 r35（r44 整改后）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）；审核对象＝工作树当前状态。
判据锚点＝一审 r34 §5.3（FAIL-3：`report-r41.md` 内同一事实多处冲突）。
整改自述＝`artifacts/B05/m5/build/report-r44.md`（存在，但停在改前快照、结论行 `PENDING`，未收口；见 §6.1）。
派单称「r44 未产出报告」与实测不符，本席按派单末句「以文件内容为准」执行，自述不作证据。

## §1 结论

B05M5_BUILD_REVIEW: PASS 4 / FAIL 1

计数口径＝派单五问：①FAIL-3 闭合＝**PASS**；②与工作树／登记账相符＝**PASS**；③改动未溢出＝**PASS**；
④新缺陷＝**FAIL**（FAIL-4，报告链两处互斥，§6）；⑤gate＝**PASS**（B09 两例按派单归属登记，§7）。

- **FAIL-3 闭合**：`report-r41.md` 涉及 `listPairFailures` 交付状态的 13 处句子现在只剩一种口径
  「店侧已落地（r42-2）／未交付＝生产消费路径＋`ports` 键／归属 `@B04`／去向 `receipts.md`『M5 缺口』节」；
  r34 判 FAIL 的两处原句（`:11`「不该在无消费方时存在」、`:122`「届时与判定同批引入」）`rg` 已 0 命中（§3）。
- **与工作树相符**：`pair-store.js:70—84` 确有 `listPairFailures({ workIds, necessaryPairs })`；`receipts.md:32`
  「M5 缺口」节存在，`:34` `depends=@B04` 是实值、去向指 gates `(c)②` 条件③，`:43` 记 `待依赖`（§4）。
- **改动未溢出**：r44 只改 `report-r41.md`，且改动点全部落在 `listPairFailures` 交付状态相关句子
  （`:11`／`:87`／`:98`／`:111`／`:121—123`）＋`§3.3` 标题；r34 记录过的其它段落文本未变（§5）。
- **FAIL-4（新缺陷，要求 5）**：`report-r44.md`（2022 B，mtime 20:18:10）存在且结论行为
  `B05_M5_FIX_J: PENDING`，其 §1 表格把四处冲突登记为**仍未消除**；但 `report-r41.md`（20:18:20，晚 10 s）
  四处已全部改写完成。同一事实（本批交付状态／该表四项）在报告链上仍有两处互斥表示（§6）。
  派单称「r44 未产出报告」与实测不符——文件在盘上，只是停在改前快照＋`PENDING`。
- 代码层本轮**零改动**（`pair-store.js` 4375 B / `9257F579…844`，与 r34 冻结同值），故 I1／I3 无新面可核，
  只需核报告与代码一致（§4／§5）。结构四条全量重判 PASS，五项逐条表态见 §8.1。

## §2 候选冻结复核（I4）

| 文件 | 字节（实测） | SHA-256（实测） | 与冻结 |
|---|---:|---|---|
| `artifacts/B05/m5/build/report-r41.md` | 13005 | `939D1DB6DA13D4DF98FE7D7337955FA311BDEA65E5EE933ED6375EAEEB484901` | 一致 |
| `artifacts/B05/evidence/receipts.md` | 3355 | `C62364132D07DA278625F19D8A6DDEEB523C84171DCB2D751A5FBAEC626564CC` | 一致（文本层已实读，§4） |
| `src/server/similarity/pair-store.js` | 4375 | `9257F579A78F2344FFBFC516E928E78E43B6CF971D3DDE6735C268CC05075844` | 一致 |

三件与冻结表逐字符相等，审核期间（含 gate 复跑）无漂移。**I4 通过**。
另记：`report-r44.md` 实测 2022 B / `77109624AC4E2FDD104C0ADE20A73CFCB87E4836175EFFA0B4ECE776B528C427` /
mtime `2026-11-22 20:18:10`，`report-r41.md` mtime `20:18:20.145`——两者相差 10.1 s，是 §6 判定的时序依据。

## §3 FAIL-3 闭合：全文口径清点

命令：`rg -n "listPairFailures" artifacts/B05/m5/build/report-r41.md`（7 命中），再对 §3／§5 的相邻句
用 `rg -n "未交付|缺口|待依赖|不落地|零读者|不存在|未实现|待接入|同批接入"` 补扫（15 命中）。
逐句归类如下（同一口径＝「店侧已落地 r42-2／未交付＝生产消费路径＋`ports` 键／`@B04`」）。

| 行 | 现文（节选） | 口径 | 判定 |
|---|---|---|---|
| `:8` | `DONE 3 / PARTIAL 1（未交付项＝listPairFailures 的生产消费路径／ports 键，归属 @B04；店侧函数与真库用例已由 r42-2 落地）` | 基准 | 一致 |
| `:11` | `listPairFailures：店侧函数与真库用例已落地（r42-2）；未交付的是生产消费路径／ports 键，归属 @B04` | 基准 | 一致（r34 判 FAIL 的原句已改写） |
| `:87` | `## §3 R41-02 listPairFailures 交付状态（店侧已落地，生产消费路径挂 @B04）` | 基准 | 一致（标题不再称「零读者处置」） |
| `:93` | 引用 `m5-plan.md:95` 的签名原文（含「唯一消费方＝gates (c)② 形态 2」） | 原文引用 | 一致（非本文件表态） |
| `:98` | `rg -c "listPairFailures" src tests -> 0 命中（exit=1，r41 时点；r42-2 落地后见 §3.3）` | 历史快照＋时点标注 | 一致（已标注为 r41 时点，不冒充现态） |
| `:111` | `### 3.3 处置：店侧函数与真库用例已落地（r42-2），生产消费路径／ports 键挂 @B04` | 基准 | 一致（补上了 `@B04`，r34 判的「半口径」已消除） |
| `:113` | `唯一消费方……当前仍不存在（归属 @B04）。r41 时点因此判「不新增」；` | 历史归因 | 一致（「r41 时点」限定，与 `:114` 衔接） |
| `:114—117` | `r42-2 已按 :95 交付店侧函数（pair-store.js:70）与真库用例，但生产消费方仍未落地……归属 @B04（去向 receipts.md「M5 缺口」节）` | 基准 | 一致 |
| `:119—120` | `本批失败落账没有读能力缺口：现有生产读面 listPairFacts(roundId)……已能读回 pair_state='failed' 行与 pairOrigin` | 补充事实（失败行可读） | 一致（不与「生产消费路径未交付」互斥——前者是既有读面，后者是 gates 资格读面） |
| `:121—123` | `listPairFailures 店侧函数与真库用例已落地（r42-2），未交付的是生产消费路径／ports 键（@B04）；其特有的「necessaryPairs 同查询内联过滤」只在 gates 资格判定时才有意义，随消费方同批接入才不会形成第二套失败事实源` | 基准 | 一致（r34 判 FAIL 的「届时与判定同批引入」已改写为「随消费方同批接入」，且主语明确为**消费方**） |
| `:125` | `verify-readers → PASS ZERO-READER keys=1210`（末行原文） | 工具输出快照 | 见 §6.3（数字滞后，非口径冲突） |
| `:145—148` | `未交付项仅 listPairFailures 的生产消费路径（消费方 gates 未实现，@B04 归属，去向见 receipts.md「M5 缺口」节）；店侧函数与真库用例已由 r42-2 落地` | 基准 | 一致 |
| `:154—156` | `listPairFailures 店侧函数（r42-2）已落地，但其唯一生产消费方（gates 例外资格 (c)② 条件③）随 @B04 接入` | 基准 | 一致 |

### 3.1 r34 判 FAIL 的两处原句已消失

```text
$ rg -n "不该在无消费方时存在|届时与判定同批引入" artifacts/B05/m5/build/report-r41.md
（0 命中，exit=1）
```

### 3.2 残留的唯一「同批接入」不是互斥表述

```text
$ rg -n "待接入|同批接入|零读者" artifacts/B05/m5/build/report-r41.md
123:随消费方同批接入才不会形成第二套失败事实源。
```

该句主语是**消费方**（gates）接入，与 `:8`／`:145` 的「生产消费路径未交付」是同一件事的两种说法，
不是「函数尚未落地」的旧口径；r34 判 FAIL 的原文是「`listPairFailures` 特有的……**届时与判定同批引入**」，
主语是函数本身。两版差别正是本次整改的目标。

FAIL-3 **闭合**。

## §4 与工作树／登记账的一致性

### 4.1 `pair-store.js` 确有该实现

```text
$ rg -n "listPairFailures" src/server/similarity/pair-store.js
65:    // 给定作品集合内的终态失败行（m5-plan.md:95／:566 条件③的唯一读面）。
70:    listPairFailures({ workIds, necessaryPairs }) {
```

实读 `pair-store.js:70—84`：`necessaryPairs.map(canonicalPairKey).filter(Boolean)`（`:71`）得到规范化键，
`all(...)` 单条 SQL（`:72—83`）内 `pair_state = 'failed'` ＋ 两端 `work_id IN json_each(?)` ＋
拼键 `IN json_each(?)` 三个条件同查询内联过滤；返回列 `workId/pageKey/peerWorkId/peerPageKey/reason`，
与 `m5-plan.md:95` 签名逐字一致。无临时映射、无二次查询。

定向用例实跑：

```text
$ node --test tests/unit/similarity/683-list-pair-failures.test.js
EXIT=0
✔ 683 listPairFailures：只返回 workIds 内且页对键 ∈ necessaryPairs 的 failed 行
✔ 683 listPairFailures：无序页对按规范化键命中，completed 行永不返回
✔ 683 listPairFailures：cover_unavailable 行不冒充解码确定性，空入参恒空
✔ 683 listPairFailures：多页作品按 pageKey 区分，不把同 workId 另一页并入
ℹ tests 4 / pass 4 / fail 0 / skipped 0
```

### 4.2 `receipts.md` 的「M5 缺口」节存在且写实

```text
$ rg -n "^## |depends=@B04|缺口项|记账" artifacts/B05/evidence/receipts.md
32:## M5 缺口
34:`depends=@B04`；去向＝gates 例外资格 `(c)②` 条件③（`m5-plan.md:95`／`:566`）。
36:- **缺口项**：`listPairFailures({ workIds, necessaryPairs })` 的生产消费路径。店侧函数
43:- **记账**：本行不判 `已实现`，按 `待依赖 @B04` 登记；生产消费路径补齐后由主控回填。
```

四项要素齐：缺口项具名（`:36—40`）、`depends=@B04` 是实值而非 `@Bxx` 占位（`:34`）、去向指到 gates `(c)②`
条件③（`:34`／`:41`）、记账写 `待依赖`（`:43`）。`:37` 引用的 `pair-store.js:70` 与 §4.1 实测行号一致；
`:38` 引用的 `683-list-pair-failures.test.js` 存在且 4/4 通过。

M1 段（`:1—23`）内容与 r34 实读结果逐句相同，未被本轮改动。

### 4.3 报告与工作树的唯一差异是「报告内自指的时点数字」，不是口径

报告 `:8`／`:111`／`:145` 说「未交付＝生产消费路径」，工作树确实没有 `ports.listPairFailures` 键
（`repository.js` 未变，`361EEC61…6DF`），两者相符。见 §6.3 的数字滞后清单。

**工作树与登记账一致，问题 ② 通过。**

## §5 改动是否溢出

### 5.1 判定方法与限制（先说清能证到什么）

`artifacts/` 不在版本控制内（`git ls-files --error-unmatch artifacts/B05/m5/build/report-r41.md` →
`did not match any file(s) known to git`，exit=1；`git check-ignore` 亦 exit=1），且 `D:\tmp` 下无 r41 改前副本
（`Get-ChildItem D:\tmp -Recurse -Filter '*r41*'` 0 命中）。因此**无法做逐字节 diff**。
本席改用两条可证证据：① r34 报告里逐字留存的 r41 原句锚点；② 「未被改动的段落应仍带 r41 时点特征」的反向检验。

### 5.2 改动点全部落在 `listPairFailures` 交付状态句

| 行 | 现文 | 是否本次改动 | 属本事实 |
|---|---|---|---|
| `:11` | `店侧函数与真库用例已落地（r42-2）；未交付的是生产消费路径／ports 键，归属 @B04` | 是（r34 原文为「按『不该在无消费方时存在』处置」） | 是 |
| `:87` | `## §3 R41-02 listPairFailures 交付状态（店侧已落地，生产消费路径挂 @B04）` | 是（r44 §1 表格 `:13` 记录的「冲突②：标题仍称零读者」） | 是 |
| `:98` | `-> 0 命中（exit=1，r41 时点；r42-2 落地后见 §3.3）` | 是（r44 `:14` 记录的「冲突③」） | 是 |
| `:111` | `### 3.3 处置：…生产消费路径／ports 键挂 @B04` | 是（r34 原文为「…生产消费路径待 gates 同批接入」，缺 `@B04`） | 是 |
| `:121—123` | `…随消费方同批接入才不会形成第二套失败事实源` | 是（r34 原文为「届时与判定同批引入」，该段由 2 行变为 3 行） | 是 |

### 5.3 反向检验：未涉及该事实的段落仍保持 r41 原样

| 位置 | r34 记录的原文 | 实测现文 | 结论 |
|---|---|---|---|
| `:8` | `DONE 3 / PARTIAL 1（未交付项＝…` | 逐字相同 | 未动 |
| `:12` | `补 gate：定向 279/279、全量 1393 pass / 0 fail / 1 skip` | 逐字相同（仍是 r41 时点数字） | 未动 |
| `:62` | `recordPairFailure 保持纯转发（pair-store.js:73—75）` | 逐字相同（行号仍失效） | 未动 |
| `:125`／`:131`／`:132`／`:137` | `keys=1210`／`279`／`1394 / 1393`／`keys=1210` | 逐字相同 | 未动 |
| `:145—147` | `未交付项仅 listPairFailures 的生产消费路径（…@B04 归属，去向见…` | 文本相同，行号由 `:144` 变 `:145` | 未动（位移见 5.4） |

`§2`（`:14—85` 红态／根因／改法／绿态，位于改动点之前、行号未移）与 `§6 改动清单`（现 `:161—169`，
随 +1 位移）的文本内容与 r41 交付时一致——
若 r44 溢出改写了别处，`§4 gate` 的数字最可能被顺手刷新，而它们仍是 `279`／`1393`／`1210`。

### 5.4 行号位移可被算术闭合

r34 记录 `:121—122` 为 **2 行**（末行为「届时与判定同批引入」），现为 **3 行**（`:121`／`:122`／`:123`）。
该段之前的内容应保持原行号，之后的内容应整体下移 1 行。实测两端都成立：

| 位置 | r34 记录 | 实测 | 位移 |
|---|---|---|---|
| `:8`（结论行） | `:8` | `:8` | 0 |
| `:62`（`pair-store.js:73—75`） | `:62` | `:62` | 0 |
| `:111`（§3.3 标题） | `:111` | `:111` | 0 |
| `:144`（「未交付项仅…」） | `:144` | `:145` | +1 |

即**行号变化只有这一处 +1**，没有第二处插入或删除。

**改动未溢出（问题 ③ PASS）**；但同一批「未动」也说明 §6.3 的滞后数字仍在（列为观察项，不阻断）。

## §6 新缺陷

### 6.1 FAIL-4 · 本轮整改记录停在改前快照且结论为 `PENDING`（要求 5／收口判据 ①）

派单称「整改单 r44 进程在收尾时卡死，未产出 r44 报告」。实测**该文件存在**：

```text
$ Get-Item artifacts/B05/m5/build/report-r44.md
Length 2022   LastWriteTime 2026-11-22 20:18:10.902
$ Get-Item artifacts/B05/m5/build/report-r41.md
Length 13005  LastWriteTime 2026-11-22 20:18:20.145
```

r44 报告**早于**它所描述的编辑 10.1 s，其内容正是「改前登记」：

| 行 | 原文 | 与现工作树 |
|---|---|---|
| `:3` | `结论：B05_M5_FIX_J: PENDING` | 与事实相反（编辑已落盘，FAIL-3 已闭合） |
| `:12` | `\| 11 \| …按「不该在无消费方时存在」处置 \| 冲突①：暗示整体未交付 \|` | 该句已被改写，冲突①不存在 |
| `:13` | `\| 87 \| ## §3 R41-02 listPairFailures 零读者处置 \| 冲突②：标题仍称「零读者」 \|` | 标题已改为「交付状态…挂 @B04」 |
| `:14` | `\| 98 \| rg -c "listPairFailures" src tests -> 0 命中 \| 冲突③：r41 时点实测，与 r42-2 落地冲突 \|` | `:98` 已加时点标注＋「见 §3.3」 |
| `:15` | `\| 111 \| 处置：…生产消费路径待 gates 同批接入 \| 半口径：缺 @B04 归属 \|` | 已补 `@B04` |
| `:18` | `\| 121—122 \| …届时与判定同批引入 \| 冲突④：未写店侧已落地、未写 @B04 \|` | 已改写 |

即：**同一事实（本批 `listPairFailures` 交付状态）在证据链上有两处互斥表示**——`report-r41.md` 说「已闭合、
仅剩生产消费路径 `@B04`」，`report-r44.md` 说「PENDING、四项冲突仍在」。这正是 r34 判 FAIL-3 的同一条
最高要求 5，只是位置从「同一文件内」搬到「同一轮的整改记录与其产物之间」。

补充两点事实，避免误判性质：

1. r44 的 `:5` 标题为「改前登记（`Select-String` 全量…）」，`:22` 给了「统一口径」——说明它本打算在编辑后
   回填结果，进程在编辑成功后、回填前终止。**编辑本身是对的**（§3／§4 已证），缺的是记录收口。
2. 因此本条**不需要改代码**，只需二选一：① 在 `report-r44.md` 末尾追加「改后实况＋结论改 `DONE 1`」；
   ② 或删除／改名该文件，并在 `report-r41.md` §3.3 注明「本轮改动由 r44 执行，r44 无独立记录」。
   两种都能让证据链只剩一处表示。

### 6.2 派单前提与实测不符（须主控更正，不单独计 FAIL）

「r44 未产出报告」这一前提使派单的判断基础失真；本席按派单末句「请直接以文件内容为准」执行，据实登记。
建议主控下轮派单改述为「r44 报告存在但未收口」，否则下一轮仍会以「无 r44」为前提审同一批文件。

### 6.3 未由本轮引入的滞后项（观察，不阻断）

`report-r41.md` 的自指数字与行号仍是 r41 时点值：`:12`（`279`／`1393`）、`:125`／`:137`（`keys=1210`）、
`:131`／`:132`、`:62`（`pair-store.js:73—75`，现为 `:88—90`）。r34 §10.1／§10.2 已登记为观察项，
本轮 r44 的授权范围不含这些句子，故不计入 FAIL-4。

**结论：新增 FAIL 1 条（FAIL-4）**；`I1`／`I3` 无代码面新缺陷（本轮代码零改动，§7.2 复述）。

## §7 gate

| 项 | 命令 | 末行／结果 | 退出码 |
|---|---|---|---|
| 定向（similarity＋waterfall，unit＋integration，glob 形态） | `node --test --test-timeout=60000 "tests/unit/similarity/**/*.test.js" "tests/integration/similarity/**/*.test.js" "tests/unit/waterfall/**/*.test.js" "tests/integration/waterfall/**/*.test.js"` | `tests 286 / pass 286 / fail 0 / skipped 0`，`duration_ms 11465.33` | `0` |
| 全量 | `node --test --test-timeout=60000` | `tests 1410 / pass 1407 / fail 2 / skipped 1`，`duration_ms 35382.44` | `1` |
| 体积（钩子 11 后缀） | `Get-ChildItem src,tests -Recurse -File` 过滤 `>20000`＋后缀 | `HOOK_COUNT=0`；`ALL_COUNT=2`＝`pinyin-table.json` 266981／`tag-cn.json` 388749（数据件，不在 pre-commit 后缀内） | — |
| 关键文件体积 | — | `pair-store.js` 4375／`report-r41.md` 13005 | — |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | `0` |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | `0` |
| 校验器 3 | `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` | `0` |
| 校验器 4 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1215` | `0` |

### 7.1 全量两处失败的归属

```text
$ rg -n "^✖ " D:\tmp\b05m5-r35\full.log
1322:✖ 526 恢复目标：只选服务端判定可继续的批次，最近优先，且不按 status 另算一遍
1325:✖ 526 恢复：优先最近 open 且仍有未决项，其次保留待办的 closed 批次
```

两例都在 `tests/unit/web/526-misc-search-continue.test.js` 与 `tests/unit/web/526-misc-search-page-restore.test.js`
（`TypeError: Cannot read properties of null (reading 'batchId')`，`526-misc-search-page-restore.test.js:26`），
属派单 §4「`misc-search` 面失败按 B09 归属登记，不计本单阻断」。除这两例外无其它失败。

### 7.2 与本轮改动的关系（I1／I3）

本轮**代码零改动**：`pair-store.js` 4375 B／`9257F579…844`，与 r34 冻结同值；`repository.js` 2110 B／
`361EEC61…6DF` 未变；`ports` 仍无 `listPairFailures` 键（`rg -n "listPairFailures" repository.js` 0 命中）。
因此：

- **I1（改动完备性）**：无新消费方需要跟上——本轮唯一改动是 `report-r41.md` 文本。
- **I3（消费端反证）**：定向 286/286 与全量除 B09 外全绿，说明「报告改述已落地的店侧函数」没有让任何
  消费方按旧面使用；`683-list-pair-failures.test.js` 4/4 单跑通过（§4.1），生产读者仍是该函数自身＋用例。

## §8 结构四条（全量重判）

本轮虽无代码改动，按派单要求仍逐条重判（不沿用 r34 结论）。

| 子条 | 实测 | 判定 |
|---|---|---|
| 依赖接口不依赖实现 | `cluster.js` 零 import；`executor.js` 零 import（只吃注入的 `repository` 三函数）；`pair-store.js` 仅 `../db.js`＋`./pairing.js`；`pairing.js` → `./cluster.js`；`repository.js` → 六店＋commit＋view（均为导出工厂）；`wiring/similarity.js:6—11` 六个导出工厂。依赖图 `pair-store → pairing → cluster`、`read → view/rounds/clusters`，无环、无兄弟店互引 | 通过 |
| 单一职责 | 五店各服务一个问题：`round-store`（轮状态）／`cluster-store`（簇持久化）／`pair-store`（页对事实）／`commit`（联合提交）／`round-view`（读投影）；移走任一问题则对应店的输出一起失效（r30 §3.2 D2 反证删表实测）。`read.js` 是「对外读面」一层，只转发 5 个既有方法、无自身判定，不与 `round-view` 构成第二份判定 | 通过 |
| 组合优先于继承 | `rg -n "extends " src/server/similarity src/server/wiring/similarity.js` → 0 命中（exit=1）。全部为 `create*` 工厂＋对象字面量注入 | 通过 |
| 状态纪律 | `rg -n "^(let|var) " src/server/similarity` → 0 命中（exit=1）；`node tools/export-contract.mjs` → `SNAPSHOT modules=265 seq=34/30 missing=2 state=0`，全仓 `stateHolders=[]`。`pair-store` 顶层仅 `COLUMNS` 常量；`create*` 的时钟／db 都在闭包内 | 通过 |

单文件体积：`HOOK_COUNT=0`（§7），本域最大文件 `pair-store.js` 4375 B、`runner.js` 7657 B，均 < 20 KB。

**结构四条 PASS。**

### 8.1 五条最高要求逐条表态

| # | 要求 | 表态 | 依据 |
|---|---|---|---|
| 1 | 功能完整 | PASS | `listPairFailures` 店侧实现与 4 条真库用例在案（`pair-store.js:70—84`、`683-list-pair-failures.test.js` 4/4，§4.1）；未交付项（生产消费路径）在 `receipts.md:32—43` 具名登记 `depends=@B04`＋去向，第一段③成立 |
| 2 | 模块化 | PASS | 四子条全量重判通过（§8）；20 KB `HOOK_COUNT=0` |
| 3 | 禁止补丁套补丁 | PASS | 页对键唯一权威仍是 `pairing.js` 的 `canonicalPairKey`（`pair-store.js:71` 直调）；本轮无新增覆写／旁路／兼容层 |
| 4 | 禁止给不存在的东西加判定 | PASS | 本轮无代码改动；未新增校验、不可达分支或回退（`filter(Boolean)` 的正当性见 §9.5） |
| 5 | 必须留下良好的修改空间 | **FAIL** | `report-r41.md` 与 `report-r44.md` 对同一事实（本批交付状态）给出互斥表述：前者「已闭合、仅剩生产消费路径 `@B04`」，后者「`PENDING`、四项冲突仍在」（§6.1） |

第 1—4 项通过，第 5 项不成立。**审核结论按「五项同时成立」为 FAIL。**

## §9 观察项（不阻断）

1. **`report-r44.md` 应收口**（§6.1 的修法二选一）。本席只判它造成 FAIL-4，不改它。
2. **`report-r41.md` 的自指数字滞后**：`:12`（`279`／`1393`）、`:125`／`:137`（`keys=1210`，实测 `1215`）、
   `:131`／`:132`、`:62`（`pair-store.js:73—75` → 现 `:88—90`）。r34 §10.1／§10.2 已登记，本轮授权范围不含
   这些句子，建议主控在批次表统一订正或在 §4 加时点标注。
3. **`m5-plan.md:566` 被反复引作判据单点**，该行实为「完成回执」段；判据单点是 `:573`。`report-r41.md:116—117`／
   `receipts.md:34` 均沿用 `:566`。r33 §4、r34 §10.3 已两次登记，仍未订正——内容对、行号错，不阻断。
4. **`verify-readers` 的 `keys` 计数随窗口漂移**（本轮 1215，r34 时 1214，r41 记 1210），因期间有 B09 面文件
   增删；末行恒 PASS，不作为本单判据。
5. **`listPairFailures` 的 `.filter(Boolean)`**（`pair-store.js:71`）仍是防御性分支：过滤的是调用方传入集合里
   的自配对键（`canonicalPairKey` 返回 `null`），不是内部不变量。r34 §10.5 已判为合理保留。

---

**审核范围声明**：本单只判 r44 增量（`report-r41.md` 文本订正）及其与工作树／登记账的一致性；
§8 结构四条为全量重判。代码层本轮零改动，故未重跑任何探针库——`listPairFailures` 的行为证据取自已交付用例
`683-list-pair-failures.test.js`（4/4，§4.1）与 `pair-store.js:70—84` 实读。
全量两处失败按派单归属 B09（`526-misc-search`），未计入本单 FAIL。
