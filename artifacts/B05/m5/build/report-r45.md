# B05 M5 施工整改 r45 · 收口二审增量 r18 三条阻断

## §1 三条阻断的处置（先说结论，证据在后）

| 阻断 | 处置 | 落点 |
|---|---|---|
| R18-01 页对键两处格式 | 删掉 SQL 里的 `ifnull(..)‖'|'‖..` 拼接，改为「取行后经 `normalizePair` 定序再比对」——读写两侧共用 `pairing.normalizePair` 一个定序实现，分隔符字面量只剩 `clusterKey` 一处 | `src/server/similarity/pair-store.js` |
| R18-02 无读者的公开面 | 撤除店侧 `listPairFailures` 公开键（`src` 内 `rg` 已 0 命中）；「失败可查回」改由唯一生产读面 `listPairFacts` 承担，`COLUMNS` 补 `reason` | `pair-store.js`（`COLUMNS`）、`683-pair-failure.test.js` |
| R18-03 交付状态多处赋值 | 唯一赋值点收敛到 `receipts.md`「M5 缺口」节；`report-r41.md`（`:8`／`:11`／`:87`／`:111`／`:145`）与 `report-r44.md`（`:31`）改为引用 | 三份记录件 |

R18-02 的取舍理由：最高要求 1 与 4 在此冲突——「M5 已交付失败可查回」要保留，但「无调用方的公开面不得存在」禁止留 `listPairFailures`。
解法是**不留第二套查询**：`listPairFacts(roundId)` 本来就是生产读面（`repository.js:35` 端口 `runner.listPairFacts`，消费方 `runner.js`），
它此前漏了 `reason` 列，补上即满足「失败可查回」；`listPairFailures` 特有的 `necessaryPairs` 内联过滤只服务 gates 的
`(c)②` 判定，随消费方 `@B04` 接入时才需要，届时由 gates 侧按既有读面组合，不预先在店侧留无人读的键。
账目 `@B04` 归属未变（`receipts.md` 节内仍写 `depends=@B04`，未交付段写明为 gates 消费路径＋内联过滤）。

## §2 红态①（用例先行，改实现之前）

`tests/unit/similarity/683-pair-key-single-source.test.js` 重写为三条，先跑：

```text
$ node --test --test-timeout=60000 "tests/unit/similarity/683-pair-key-single-source.test.js"
✖ 683 页对键单一实现：pair-store 不另拼一份键，读写都经 normalizePair
  AssertionError: pair-store 不得在 SQL 里自拼页对键（出现分隔符字面量即第二份格式）
✖ 683 店侧不公开无生产读者的失败读面；失败行经 listPairFacts 读回 reason
  AssertionError: 无生产调用方的读面不得作为店侧公开键对外提供
ℹ tests 3 / pass 1 / fail 2
```

原始输出留档：`artifacts/B05/m5/build/r45-red-key.txt`。

## §3 红态①之二（只改一处的变异体必须变红）

把 `pairing.js:17` 的分隔符从 `|` 改成 `~`（**只改 JS 侧一处**，SQL 未动），跑键相关两条用例：

```text
$ node --test ... 683-pair-key-single-source.test.js 683-list-pair-failures.test.js
✖ 683 listPairFailures：只返回 workIds 内且页对键 ∈ necessaryPairs 的 failed 行
✖ 683 listPairFailures：无序页对按规范化键命中，completed 行永不返回
✖ 683 listPairFailures：cover_unavailable 行不冒充解码确定性，空入参恒空
✖ 683 listPairFailures：多页作品按 pageKey 区分，不把同 workId 另一页并入
ℹ tests 7 / pass 3 / fail 4
```

这正是 r18 描述的失效：改 JS 一处后库里的失败行读不回来。变异体已恢复（`pairing.js` SHA-256 回到
`9C3602FE…B300F3FD`），原始输出 `artifacts/B05/m5/build/r45-mutant-key.txt`。
改后同一变异不再成立：读面不再拼键，只经 `normalizePair` 定序后比对端点，分隔符改动同时影响写与读。
## §4 绿态①（键单点权威落点）

唯一权威：`src/server/similarity/cluster.js:8` `clusterKey = workId + '|' + (pageKey ?? '')`（页身份编码）；
`pairing.js:17` 只把它组合成 `left|right`，`pairing.js:22` `canonicalPairKey` 是页对键的对外唯一入口。
`pair-store.js` 现在：写侧 `savePairFact` 用 `normalizePair` 定序后写四列；读侧 `listPairFailures` 已撤，
`listPairFacts`／`listCompletedPairFacts` 只按 `round_id`／`artist_id` 取行；`getCompletedPairFact` 用
`normalizePair` 定序后按四列等值查（`work_id = ? AND page_key IS ? AND ...`），**SQL 内不再出现任何页对键拼接**。

```text
$ node --test --test-timeout=60000 "tests/unit/similarity/683-pair-key-single-source.test.js"
✔ 683 页对键单一实现：pair-store 不另拼一份键，读写都经 normalizePair
✔ 683 无序页对同键：反向写入正向命中，同键只留一份事实
✔ 683 店侧不公开无生产读者的失败读面：listPairFailures 不作为店侧键存在
ℹ tests 3 / pass 3 / fail 0
```

## §5 红态②／绿态②（撤掉公开面后生产不受影响）

撤掉 `listPairFailures` 后跑全量：生产域（组合根端口、失败落账、一轮推进）全部仍绿，只有原先直调店侧的用例需要改写。
改后 `verify-readers` 与 `rg` 实测：

```text
$ node tools/verify-readers.mjs
判定：ZERO_READER 0 / TEST_ONLY 92 / 通过 1122
PASS ZERO-READER keys=1214          # 明细中已无 createPairStore.listPairFailures

$ rg -n "listPairFailures" src
（无输出，exit=1）
```

即：撤掉后**只影响取证入口，不影响生产**——这正是 r18 §5 的反证方向；改后该公开面已不存在，
`TEST_ONLY` 里也不再有它（原为 `TEST_ONLY createPairStore.listPairFailures ... src=0 tests=9`）。

「失败可查回」未丢：`683-pair-failure.test.js` 现断言 `listPairFacts` 带回 `reason`：

```text
✔ 683 cover_unavailable 终点：失败行落库（state failed／origin new／reason）并能读回
✔ 683 undecodable 终点：失败行按调用方 origin 落库，原错误原样重抛
```

## §6 红态③／绿态③（交付状态一处赋值）

r18 给的三行复查命令，改后实测：

```text
$ Select-String report-r44.md,report-r41.md,receipts.md -Pattern '统一口径（唯一表述）|^B05_M5_FIX_G:|^`depends=@B04'
report-r41.md:8: B05_M5_FIX_G: 本批交付状态不在此行赋值——现行值与归属的唯一赋值点＝`receipts.md`「M5 缺口」节。
receipts.md:34: `depends=@B04`；去向＝gates 例外资格 `(c)②` 条件③（`m5-plan.md:95`／`:566`）。
```

- `report-r44.md` 的「统一口径（唯一表述）」赋值句已删（原 `:31`），改为「本节不另行赋值，唯一赋值点在 receipts」。
- `report-r41.md:8` 的机读结论不再携带状态值，只指向账目；`:11`／`:87`／`:111`／`:145` 同样改为引用。
- 唯一赋值 = `receipts.md`「M5 缺口」节（`depends=@B04` ＋ 缺口项／未交付段／依赖点／记账四行）。
历史对照表（r44 §1）保留，但表头已注明「r45 前的历史快照，不陈述现行值」。
## §7 gate 数据

| 项 | 命令 | 实际输出 |
|---|---|---|
| 定向 | `node --test --test-timeout=60000 "tests/unit/similarity/683-*.test.js" "tests/unit/similarity/676-*.test.js"` | `tests 30 / pass 30 / fail 0 / skipped 0`，exit=0 |
| 全量 | `node --test --test-timeout=60000` | `tests 1417 / pass 1416 / fail 0 / skipped 1`，exit=0 |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| 校验器 2 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 校验器 3 | `node tools/verify-batch-table.mjs B05` | 末行 `PASS BATCH-TABLE B05` |
| 校验器 4 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1214` |
| 体积 | `Get-ChildItem src,tests -Recurse -File` 代码后缀过滤 `>20000 B` | `CODE_COUNT=0` |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b05fix45/contract.json --seqs 675-689` | `SNAPSHOT modules=265 seq=34/15 missing=0 state=0 out=…contract.json`，exit=0 |

未跑 e2e／`npm test`／`npm run build`（派单 §0.4 禁止）。

## §8 冻结表复核（收尾后实测）

```text
pairing.js        3898  9C3602FE12C858A265D8934C76BF8362A15846F8FD8D183045B54920B300F3FD   未变
pair-store.js     3048  CBFBBF7037BE1D604E269395E7FE48F769B2A825FBCC5FC3E2817A31F2348AFC   4375→3048（本单授权）
repository.js     2110  361EEC6122474CBA89BA30CB3CA5C9D82147A78D70BF4DB47851CED796BE36DF   未变
round-store.js    6910  6F322394BF17F5E137730DAA5911F0553377EADE1A5921F8C24FC00DA047CB3F   未变
cluster-store.js  3789  D830587DCCA2E0545E4EDDB924A7AAD79DE192FEBA14C894D18DF508872F66A2   未变
commit.js         1810  A5CA704E0E089EB10F605FECD559749D85CD8CADAEB0A5E32C6956A22449D8D9   未变
round-view.js      929  25CE4F3E818238E8525873DBCF59CCAAD9C1CE37B1FDD25B628B8A3F12126C22   未变
read.js            642  AC831A9D797C1BBE343F202364B739D8A3DD162BD73FAE849B196C8A9EB7A495   未变
executor.js       2033  0B93CE509DE25CF0F0EF8EE99C5B356E44E951B6AAB18F9829F2223356F47591   未变
runner.js         7657  5F6A1A88BF725D982222FDBE8858D6E025620BFF08EE3851067925CFCE33B01A   未变
similarity-session.js 19297 E9D72EA126826A3467D735EE822C6C9BAD9B5F9A16CB6639035271440DA47F0F 未变
```

`src/web/waterfall/**` 未碰（页对键读面不在其中，r18 未指控该面）。三份记录件按 §5 授权改动：
`report-r41.md`、`report-r44.md`、`receipts.md`。

## §9 五项自证

1. **功能完整**：三条阻断各有红→绿证据（§2／§3 红，§4／§5／§6 绿）；「失败可查回」由 `listPairFacts` 带 `reason`
   承担并有真库用例；`@B04` 归属未变。全量 1416 pass／0 fail。
2. **模块化**：键的定序只在 `pairing.normalizePair` 一处，`pair-store` 只消费不另实现（依赖接口）；`pair-store`
   仍只回答「页对事实」一个问题（移走它则写读一起失效）；无 `extends`、无新增模块级可变状态。
3. **禁止补丁套补丁**：没有留兼容层或第二套查询——撤掉的键是真撤（`rg src` 0 命中），不是加旁路；`savePairFact`
   仍是唯一写点。
4. **禁止给不存在的东西加判定**：撤掉的正是「无调用方的公开面」；没有为 `@B04` 预埋分支或回退。
5. **必须留下良好的修改空间**：交付状态只有一个可编辑赋值（`receipts.md`），另两处只引用；页对键改分隔符时
   写读同时受影响，不会出现「改一处、另一处静默失配」。

## 结论

结论：**B05_M5_FIX_R45: DONE 3 / PARTIAL 0**

> r47 追加（2026-11-23）：本文件全部「撤除／唯一读面承担」句按 r45 施工时点读取；r46 后现行交付状态唯一赋值点仍＝`artifacts/B05/evidence/receipts.md`「M5 缺口」节，本文件不再另作现值陈述。
