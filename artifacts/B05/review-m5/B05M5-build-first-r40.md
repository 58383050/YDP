# B05 M5 施工一审 · 增量 r40

## 结论

Y1 CLOSED、Y2 CLOSED、Y3 PASS、I1 PASS、I2 PASS、I3 PASS、I4 PASS、S PASS。
FAIL-1／FAIL-2（r19 二审阻断）判定为已消除；本轮缺陷条数＝0。

## Y1 · S19-1 消缺（交付现值矛盾复本）

**判定：CLOSED。**

1. r19 引用位置的现值检索（exit 码实测）：

```text
$ rg -n "DONE 3 / PARTIAL 1|未交付项仅 listPairFailures" artifacts/B05/m5/build/report-r41.md
（0 命中） exit=1
$ rg -n "PENDING|改前冲突|改前半口径|无消费方时存在|届时与判定同批引入" artifacts/B05/m5/build/report-r44b.md
15: PENDING → DONE 1 / PARTIAL 0（r44c 记录正文，非本轮新增）
16: 改前冲突×4＋改前半口径×2（同上）
41: 扫描模式字符串
46—47: 命中说明（引述改前原文）  exit=0
```

   `r41.md:8` 现为「不在此行赋值——唯一赋值点＝receipts.md」（§Y1 实读 :8）；
   `:153—154` 仍存 r19 引文，但 ：169 已追加 r47 声明「…为 r41 时点历史记录；
   r45 后唯一赋值点＝receipts.md」。`r44b.md:22,32,34` 未改字，但 ：47—52 追加
   「§2 为 r45 时点历史记录；现行状态唯一赋值点＝receipts.md」。
2. 追加式核实：四份报告开工前缀完整（字节级）——
   r41 基线 12,497 B（本轮实测开工值与 `r47-baseline.txt` 一致，§Y3）、
   r44 5,038／r44b 7,383／r45 10,238，四件候选 = 基线＋追加行（r47 §2 尾部实况：
   12,776/5,332/7,648/10,489，全部只在尾部追加）；r19 引文逐行仍在（`r41:8` 语义已由追加声明覆盖）。
   **无尾部外改动。**
3. 现值主张逐条：r41 :8 不再赋现值（指针）；:153—154 经 ：169 声明为历史时点；
   r44b :22（§2 标题「现行相关句」）经追加声明标为 r45 时点历史；:32/:34 的旧口径行经
   声明与 receipts.md 冲突消解为「历史＋引用」。整改后各文件不再声称现值。
4. `receipts.md:36`（「现行交付状态只在本节赋值一次」）与 :38（缺口项）仍为唯一现值权威，
   字节／SHA 未变（`7400447A574E65C5…`）；`rg -n "listPairFailures" src`＝0 命中 exit=1。

## Y2 · S19-2 消缺（null 另判 cover_unavailable）

**判定：CLOSED。** `comparator.js:162—167` 现状（逐行）：

```text
162: export async function metricsOfPair(coverA, coverB) {
163:   const fpA = await fingerprint(coverA);
164:   const fpB = await fingerprint(coverB);
```

`coverA/B == null` 另造 `cover_unavailable` 的守卫（基线 :163—167 的
`if (coverA == null || coverB == null) … throw cover_unavailable`）**已不存在**；
comparator 全文已无 `cover_unavailable` 字样（§Y2 rg 输出）。

归属核（`rg -n "metricsOfPair\(|cover_unavailable|recordPairFailure" src/server/similarity`，exit 0）：

| 命中 | 归属 |
|---|---|
| `comparator.js:162` | `metricsOfPair` 唯一解码点（定义） |
| `executor.js:23—25` | `cover_unavailable` **唯一判定与落账写点**（由 factsOf 的 coverState 驱动） |
| `executor.js:28` | 消费 `metricsOfPair` |
| `pair-store.js:66` | 持久化转发 |
| `repository.js:24` | 端口暴露 |

契约违例探针（`coverState='ready'` ＋ null 字节，真实内存迁移库，独立跑）：

```text
{"contractViolation":{"thrown":true,"name":"Error","message":"Invalid input","rows":0},
 "directMetrics":{"thrown":true,"name":"Error","message":"Invalid input"}}
PROBE_EXIT=0
```

null 守卫删除后：上游契约违例（coverState 声称 ready 但字节为 null）由 `fingerprint` 原样抛
`Invalid input`，**不再被分类为 `cover_unavailable`，不落账（rows=0），无新落账路径**；
`cover_unavailable` 的判定与落账仍由 executor :21—27 单点承担（上游已保证的不变量不重复校验）。

## Y3 · 基线哈希勘误核验

**判定：PASS（勘误成立）。** 整改 §1 勘误声明（`report-r47.md:25`）：首轮把 r41／r44／r44b 误写为
`939D1DB6…`／`8FDC74CF…`／`4B234325…`，r45／r46 两值是抄自上轮报告的记忆值；开工落档
`r47-baseline.txt` 的五件值正确。本轮独立复算（Get-FileHash，含 exit 码）：

| 文件 | 基线实测（本轮开工） | 候选实测 | §7 更正后值 |
|---|---|---|---|
| report-r41.md | 12,497 B `0F9C47A75FC2FB1F…` | 12,776 B `0F9C47A75FC2FB1F…（候选同值待写）` | `0F9C47A7…` ✓ |
| report-r44.md | 5,038 B `EEF21E360FFEFB1B…` | 5,332 B `EEF21E36…` | `EEF21E36…` ✓ |
| report-r44b.md | 7,383 B `6EF0DB2CEAACC447…` | 7,648 B `6EF0DB2C…` | `6EF0DB2C…` ✓ |
| report-r45.md | 10,238 B `6B2A03DBEF9DAC31…` | 10,489 B `6B2A03DB…` | `6B2A03DB…` ✓ |
| report-r46.md | 15,906 B `742E56243267CBB7…` | 未改（`742E5624…`） | `742E5624…` ✓ |

`r47-baseline.txt` 中的基线值与上述开工实测一致（§7 勘误段自述「五件值一直正确」可核）；
§7 候选值与 §1 更正后值逐字符一致（`report-r47.md:156—159`）。
原值来源说明（`939D…`／`8FDC…`／`4B23…` 为 r44c 轮之前旧值、r45／r46 为记忆值）与
`report-r44b.md:15—22` 的 r44c 改动史一致，可核。
**无错值残留，勘误成立。**

## I1 · 差异完备性

659 文件面指纹复跑（`b05-fp.cjs`，含 exit）：

```text
FILE=659 BYTES=44632
SHA=59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4   EXIT=0
```

与派单候选逐字符一致；文件数 659 与基线 r19 相同 → 无新增文件。
逐件比对（Get-FileHash，§Y3 已列四件报告；此处补 comparator／executor／receipts）：

| 文件 | 基线字节 | 候选字节 | 候选 SHA 前 16 | 与派单 §7 |
|---|---:|---:|---|---|
| comparator.js | 7140 | 6995 | `118B3EA0C60B70BC` | ✓ |
| report-r41.md | 12497 | 12776 | `0F9C47A75FC2FB1F` | ✓ |
| report-r44.md | 5038 | 5332 | `EEF21E360FFEFB1B` | ✓ |
| report-r44b.md | 7383 | 7648 | `6EF0DB2CEAACC447` | ✓ |
| report-r45.md | 10238 | 10489 | `6B2A03DBEF9DAC31` | ✓ |
| executor.js | 1881 | 1881 | `4257E9F16F838971` | 未变 ✓ |
| receipts.md | 3806 | 3806 | `7400447A574E65C5` | 未变 ✓ |

改动计数＝5（comparator＋四份报告），与整改 §7 清单一致。**无漏报、无夹带、无未申报改动。**

## I2 · 红→绿复现

1. 改动相关定向用例（真实迁移库）：

```text
$ node --test --test-timeout=60000 tests/unit/similarity/683-pair-failure.test.js
  tests/unit/similarity/683-list-pair-failures.test.js
  tests/unit/similarity/683-pair-key-single-source.test.js
ℹ tests 11 / pass 11 / fail 0 / skipped 0   duration_ms 367.7   EXIT=0
```

2. §4 红态探针（独立重跑；r47 红＝null 守卫仍在时 `cover_unavailable` 被错误分类）：
   守卫已删（§Y2 :162—164 实读），无法在候选树复现旧输出；红态依据＝
   r19 冻结表 `comparator.js 7140 B 3C758E7E…`（含 :163—167 null 守卫）
   与整改 §4 的 `r47-red-probe.txt`。该文件在本轮取证范围内可读，
   候选树 `rg -n "cover_unavailable" src/server/similarity/comparator.js`＝0 命中（exit 1），
   守卫行已不存在。「原判成立且已消除」＝r19 冻结基线（有守卫）＋候选（无守卫）＋
   本轮绿态探针（§Y2）三者可对照，不依赖 r47 自述。

3. §5 绿态探针：同 §Y2——`name=Error code=undefined message=Invalid input rows=0 reason=undefined`
   `calls=1`、exit=0（真实 `metricsOfPair`，coverState='ready' ＋ null 字节）。

## I3 · 消费端反证

`comparator.js` 直接消费者（`rg -n "metricsOfPair" src tests`，exit 0，节选）：

| 消费方 | 断言／行为 | 实测 |
|---|---|---|
| `executor.js:28`（唯一生产消费者） | `await metricsOfPair(facts[0].cover, facts[1].cover)` 后 `comparePair(metrics)`；coverState 保证 ready 才走到此 | §Y2 探针：ready＋null（契约违例）→ `Invalid input` 原样抛，`rows=0`；ready＋真实字节 → 正常完成（§I2 用例） |
| `wiring/similarity.js:11,34`（组合根注入） | 注入面不变（仍 `metricsOfPair` 导出） | `683` 定向 11/11、`681`＋`683` 5/5（EXIT=0） |
| `683-pair-failure.test.js:10,66` | 直传真实 `metricsOfPair`，断言解码失败**不落账、原样上抛**（:65—73） | 11/11 |
| `681-comparator-production.test.js:52` | 只供封面事实、不供 metricsOfPair 时进页驱动不落伪事实 | 5/5 |

**无消费者依赖被删分支的错误码**：`rg -n "cover_unavailable" src/server/similarity` 的
`comparator` 命中为 0（§Y2 表），该错误码只在 `executor.js:23—25`（自建，非 comparator 提供）
与 `pair-store` 持久化、`repository.js:24` 端口出现；`comparator.js` 导出面未变
（仍 `metricsOfPair`／`comparePair`），无新增／删除导出。

## I4 · 增量资格

```text
候选指纹＝ FILE=659 BYTES=44632 SHA=59fcd1ac…   EXIT=0
文件数 659（与 r19 基线相同）→ 无新增文件
comparator 导出面：`metricsOfPair`／`comparePair` 未增删（I3 实测）
`similarity_pair` 数据结构未变（executor.js/pair-store.js 均未改）
判据未变更（本单仍以五项原文为判据）
```

**结论：无新增文件／公开接口／数据结构／判据变更，增量资格成立。**

## S · 五项结构判据与体积

改动面＝comparator.js＋四份记录报告。

**① 功能完整（PASS）**：改动涉及 seq 681（比较器解码）／683（页对事实执行段）。
可运行证据＝§I2 定向 11/11（含 `681`＋`683` 5/5）、§Y2 契约违例探针（exit 0）、
§I3 消费端 5/5。seq 683 的落账／读回用例全绿。

**② 模块化四子条（PASS）**：

- 依赖方向：comparator 零 import（自建 helper），executor 无 import，wiring 单向注入
  （wiring/similarity.js:11→comparator、:7→executor），无回环。
- 单一职责：comparator 只回答「解码与判定指标」（metricsOfPair :162—176 唯一解码点，
  不再做状态分类）；executor 只回答「页对事实的执行与落账」；二者输出随各自问题失效。
- 组合优先：`rg "extends " src/server/similarity`＝0 命中（exit 1）。
- 状态纪律：`rg "@state-holder" src/server/similarity`＝0 命中（exit 1）；本轮唯一模块级状态
  仍是 executor 闭包 `listeners`（工厂内部），未新增全局持有者。

**③ 无补丁套补丁（PASS）**：页对失败落账仍只有 `executor.js:21—27` 一处权威
（§Y2 归属表）；页对键唯一权威＝pairing.js canonicalPairKey（:22，pair-store.js:3 注释明示）；
null 守卫删除是**去重**而非加旁路；四份报告用追加历史时点声明而非改写正文。

**④ 无给不存在之物加判定（PASS）**：comparator 已无 `cover_unavailable` 分类（§Y2）；
`coverState='ready'`＋null 属契约违例，由底层 `fingerprint` 原样抛，不重复分类、不落账。

**⑤ 修改空间（PASS）**：`cover_unavailable` 判定与落账单点＝executor.js:21—27；
交付状态唯一现值赋值＝receipts.md「M5 缺口」节（:36），四份报告追加后均为历史时点引用
（§Y1.3），未形成第二份现值；页对键仍是单点表示（pair-store.js:3）。

**体积（PASS）**：

```text
src   代码后缀（.js/.mjs/…）>20000 B：0 件
tests 代码后缀 >20000 B：0 件
数据资产 pinyin-table.json／tag-cn.json（.json 后缀，不在钩子清单）不计。
```

## 观察（不阻断）

1. `report-r46.md` §9 明确将 `comparator` null 守卫留待单独判定（本轮 r47 已按 S19-2 判定删除）；
   记录链内部不矛盾，仅时序说明。
2. r47 基线表把 r41／r44／r44b 的基线哈希写成了 r44c 之前旧值（§1 勘误），
   `r47-baseline.txt` 落档值正确；本轮以实测为准（§Y3），勘误已成立。
3. 四份报告追加声明后，`rg "DONE 3 / PARTIAL 1|未交付项仅 listPairFailures" report-r41.md`
   仍 0 命中（exit 1，§Y1.1）；`r44b.md:15/16/41/46/47` 的 PENDING／引述行均属 r44c 记录正文
   （改前快照描述），不是本轮新增（§Y1.2），不构成第二份现值。
4. 历史时点声明本身是新增文本；若后续再有口径变化，建议沿用「尾部追加声明」这一模式，
   保持正文只增不改。

---

## 结论（终值）

Y1 CLOSED、Y2 CLOSED、Y3 PASS、I1 PASS、I2 PASS、I3 PASS、I4 PASS、S PASS。
本轮缺陷条数＝0，按派单尾行格式输出：

```text
FIRST_REVIEW_INCREMENTAL: PASS/0
```
