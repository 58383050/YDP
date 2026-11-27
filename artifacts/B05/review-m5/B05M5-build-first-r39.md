# B05 M5 施工一审 · 增量 r39

## 结论

X1 CLOSED、X2 PASS、I1 PASS、I2 PASS、I3 PASS、I4 PASS、S PASS。
FAIL-1（r38）判定为已消除；本轮缺陷条数＝0。

## X1 · FAIL-1 是否消除

**判定：CLOSED。** r38 的 `undecodable` 落账分支（comparator :173—177、executor :31—36）已不存在。

检索（exit 1＝零命中）：

```text
$ rg -n "undecodable" src
（无输出） exit=1
$ rg -n "undecodable" tests
（无输出） exit=1
```

逐行核 `src/server/similarity/executor.js`（全文 40 行），现有落账路径仅两条：

1. `executor.js:15—20`：`coverState === 'pending'` → 构造 `cover_pending` 错误**抛出，不落账**。
   原件依据＝G-CAND-98（取封面阶段多次失败前属在途，先放过去）。
2. `executor.js:21—27`：`coverState === 'unavailable'` →
   `recordPairFailure({ …, reason: 'cover_unavailable' })` 落账后抛 `cover_unavailable`。
   原件依据＝GM-315（封面失败阻断链路）、G-CAND-98（多端口耗尽后的确定性终点）。
3. `executor.js:28—33`：比对成功 → `savePairFact(pairState:'completed')`，无其他落账分支。

逐行核 `src/server/similarity/comparator.js:162—181`：`metricsOfPair` 对 `coverA/B == null`
抛 `cover_unavailable`（:163—167）；`fingerprint` 解码失败不再被包装为任何错误码，原错误直接
上抛（:168—169）。**结论：src/tests 已无该错误码；现存两条落账路径均对应 G-CAND-98／GM-315
的封面供货事态，无「原件无对应事态」的落账路径。**

## X2 · 在途错误是否被吞掉或改写

**判定：PASS（不被吞、不被改写）。**

真实解码失败路径探针（`executor.js:28` → `comparator.js:168 fingerprint(coverA)`，
cover 为非法 8 字节 Buffer，走生产 `metricsOfPair`）：

```text
{
  "name": "Error",
  "code": undefined,
  "message": "Input buffer contains unsupported image format",
  "rows": 0
}
{
  "name": "Error",
  "code": "cover_unavailable",
  "message": "cover_unavailable",
  "rows": 1,
  "reason": "cover_unavailable"
}
```

1. 解码失败：错误对象原样上抛（executor :28—29 无 catch，不落账），`listPairFacts`
   行数 0，错误 `code` 已不再被改写为 `undecodable`。与 GM-315 二分一致：
   「封面失败／相似度失败」之外**不存在第三类已落账事态**；该抛错属比对在途错误，
   不构成本批事实，也不与 gates 侧发布分类冲突（gates 不消费 executor 错误码）。
2. `cover_unavailable` 终点：`rows=1`，行 `pairState='failed'`、`reason='cover_unavailable'`，
   由 executor :21—27 单点落账。对应 G-CAND-98（多次失败后的确定性终点）＋GM-315
   （封面失败阻断链路）。

（探针脚本：`D:\tmp\r39\x2-probe.mjs`，真实 `node:sqlite` 内存迁移库，已自清理。）

## I1 · 差异完备性

659 文件面全量指纹复跑（主控同命令）：

```text
FILE=659 BYTES=44632
SHA=19296cb9e913fca972e1d3e2b5ac2bd1b5f6ba3ef4eece01c7ec132e0fe1adbe  EXIT=0
```

与派单候选值逐字符一致 → 仅四件文件相对 r38 基线（`SHA=1ce77b0a…`）变化：

| 文件 | 基线→候选 | 派单候选 SHA | 实测 |
|---|---|---|---|
| comparator.js | 7268→7140 | `3C758E7E…` | 一致 |
| executor.js | 2033→1881 | `4257E9F1…` | 一致 |
| 683-pair-failure.test.js | 4929→4711 | `32F66E8A…` | 一致 |
| 683-list-pair-failures.test.js | 3187→3205 | `28A69C69…` | 一致 |

`r46` §4 声称四件、其余 16 件不变：指纹总数与文件数均与 r38 冻结表持平
（659/659），四件之外字节与短指纹未变。**无漏报、无夹带、无未申报改动。**

## I2 · 红→绿复现

1. 改动相关定向用例（真实迁移库）：

```text
$ node --test --test-timeout=60000 tests/unit/similarity/683-pair-failure.test.js
  tests/unit/similarity/683-list-pair-failures.test.js
  tests/unit/similarity/683-pair-key-single-source.test.js
ℹ tests 11 / pass 11 / fail 0 / skipped 0   duration_ms 383.2   EXIT=0
```

绿态探针（§X2）证明：解码失败原样上抛（`name=Error code=undefined`）、页对事实 `rows=0`、
`cover_unavailable` 终点落 `failed/cover_unavailable`。

2. 红态复现方式（整改已落盘，无法重跑旧树）：基线树可由 r38 冻结表逐件复算
（`executor.js 2033 B 0B93CE50…`、`comparator.js 7268 B FB152E6C…`，r38 DRIFT_COUNT=0）。
将候选树恢复成基线文件内容后，`rg -n undecodable src` 会命中 4 行
（comparator :173—177、executor :31—36，r38 §B.2 原始输出），`683-pair-failure.test.js`
基线 4929 B 含 `undecodable` 落库断言（r38 §B.1 引 :56/:76）。
因此红态＝「存在 `undecodable` 错误码与落账分支」这一事实在基线树可直接用 rg 复现，
绿态＝本轮 0 命中＋11/11 用例；「原判成立且已消除」以此对照成立，不依赖 r46 自述。

## I3 · 消费端反证

直接消费者实测（`rg` 取 import／调用）：

```text
$ rg -n "createPairExecutor|recordPairFailure" src
wiring/similarity.js:7  import { createPairExecutor } from '../similarity/executor.js';
wiring/similarity.js:32 const executor = createPairExecutor({ … });
executor.js:23          repository.recordPairFailure({ … reason: 'cover_unavailable' });
pair-store.js:66        recordPairFailure(pair) { … }
repository.js:24        recordPairFailure: pairs.recordPairFailure,
$ rg -n "metricsOfPair|comparePair" src
wiring/similarity.js:11 import { metricsOfPair, comparePair } from '../similarity/comparator.js';
wiring/similarity.js:34—35 注入 executor
executor.js:28—29      await metricsOfPair(…) / comparePair(metrics)
```

1. `wiring/similarity.js:32—37`（executor 唯一生产装配点）：注入面
   `{ repository, metricsOfPair, comparePair, factsOf }` 与 `executor.js:5` 形参一一对应；
   `:63` `subscribePairCompleted` → runner.runPending 仍接通（组合根反证）。
2. `runner.js`（executor 消费方）：`:13` 收 executor、`:67/:73` `ensurePairs` → `executor.ensure
   (pair, { artistId, roundId, origin:'new' })`、`:113/:126` 消费返回；被删 `undecodable` 分支
   在 runner 全文无引用（`rg recordPairFailure runner.js`＝0 命中），其错误码无外部调用方依赖。
3. `repository.js:24`／`pair-store.js:66`（recordPairFailure 供面）：仍只暴露
   `cover_unavailable` 一个 reason 入口（store 侧不做错误码翻译），消费面 `ports.executor`
   经 `wiring/similarity.js:33` 注入，行为与用例 `683-pair-failure` 一致（11/11）。
4. 用例反证：`683-pair-failure.test.js:65—73` 直接断言解码失败**不落账、原样上抛**；
   `:45—63` 断言 `cover_unavailable` 落库可读回。四个直接消费方（wiring／runner／repository
   ／store）各自断言均成立。

## I4 · 增量资格

```text
候选指纹（复跑 b05-fp.cjs）＝ FILE=659 BYTES=44632
SHA=19296cb9e913fca972e1d3e2b5ac2bd1b5f6ba3ef4eece01c7ec132e0fe1adbe  EXIT=0
```

- 文件数 659 与基线 r38 相同 → **无新增文件**。
- 四件候选文件字节／SHA 与派单表逐件一致：
  comparator 7140 `3C758E7E…`、executor 1881 `4257E9F1…`、
  683-pair-failure 4711 `32F66E8A…`、683-list-pair-failures 3205 `28A69C69…`。
- `comparator` 导出面（`metricsOfPair`／`comparePair` 等）与 `executor` 形参面未增删；
  `pair-store` 无新键拼接，`canonicalPairKey` 仍是唯一权威（pairing.js:22，
  pair-store.js:3 注释明示）；`listPairFailures` 保持撤除，无公开接口新增。
- 判据未变更（本单仍以五项原文为判据），无数据结构变化：`similarity_pair` 列集不变。

**结论：无新增文件／公开接口／数据结构／判据变更，增量资格成立。**

## S · 五项结构判据与体积

改动面＝comparator／executor／683-pair-failure／683-list-pair-failures 四件。

**① 功能完整（PASS）**：改动涉及 seq 683（页对事实执行段）。可运行证据＝
`683-pair-failure.test.js`（4 用例，:45 落库读回、:65 在途不落账、:75 pending、:83 重试）与
`683-list-pair-failures.test.js`（4 用例，生产读面读回 failed 行），定向 11/11、EXIT=0（§I2）。

**② 模块化四子条（PASS）**：

- 依赖方向：comparator 零 import（自建 helper），executor 无 import，wiring 单向注入
  （wiring/similarity.js:11→comparator、:7→executor），无回环（`rg "from '../similarity/executor" src/server/similarity`＝0 命中）。
- 单一职责：comparator 只回答「解码与判定指标」（:1—5 注释，:162 metricsOfPair 唯一解码点）；
  executor 只回答「页对事实的执行与落账」（:1—3 注释）；二者输出随各自问题失效，
  无「还…还…顺手…」耦合。
- 组合优先：`rg "extends " src/server/similarity src/server/wiring/similarity.js`＝0 命中（exit 1）。
- 状态纪律：`rg "@state-holder" src/server/similarity src/server/wiring/similarity.js`＝0 命中，
  新改动未引入模块级可变状态（executor 闭包 listeners 为工厂内部状态，未升级为全局持有者，
  与 r38 冻结表一致）。

**③ 无补丁套补丁（PASS）**：页对键唯一权威＝pairing.js canonicalPairKey（:22）；
pair-store.js:3 注释明确「定序与页对键不在这里实现」。`undecodable` 错误码无残留、
无兼容层或旁路分支（X1 0 命中）。

**④ 无给不存在之物加判定（PASS）**：X1 已核——现存两条落账路径
（cover_pending 抛出不落账／cover_unavailable 落账）均对应 G-CAND-98／GM-315 封面供货事态；
`undecodable` 分支删除，无「比对失败」虚构落账。

**⑤ 修改空间（PASS）**：同一事实（封面不可得终点）仍单点表示＝executor.js:21—27 唯一写点；
`reason` 列由 pair-store COLUMNS 单点承载（pair-store.js:9），测试经同一函数读回。

**体积（PASS）**：

```text
src  >20000 B：2 件（pinyin-table.json 266981、tag-cn.json 388749，均为 JSON 数据表，
      不在 20 KB 代码后缀范围内，属既有数据资产）
tests>20000 B：0
src/server/similarity 与 wiring 无 >20000 B 代码文件。
```

## 观察（不阻断）

1. `metricsOfPair` 在 cover 为 null 时抛 `cover_unavailable`（comparator.js:163—167），与
   executor.js:21—27 的 coverState 分支语义一致；若未来 @B06 coverProvider 保证非空，此处
   判定可能属重复校验。当前两处均未被契约消除，不构成第二套事实表示，挂账备查。
2. `683-pair-failure.test.js:65—73` 的「解码失败」用例以 `metricsOfPair` 直传真实解码路径，
   输入是 8 字节 Buffer（非真实图片）。若 sharp 版本变化导致错误路径改变，该用例可能变为
   `name=Error` 以外的错误对象；当前实测 `name=Error code=undefined`，断言仅要求
   `error 非空` 与 `rows=0`，脆弱性低，不阻断。
3. pinyin-table.json／tag-cn.json 两件 >20000 B 属既有数据资产，不在 20 KB 代码后缀清单内，
   与 r38 冻结表一致，非本轮改动。

---

## 结论（终值）

X1 CLOSED、X2 PASS、I1 PASS、I2 PASS、I3 PASS、I4 PASS、S PASS。
本轮缺陷条数＝0，按派单尾行格式输出：

```text
FIRST_REVIEW_INCREMENTAL: PASS/0
```
