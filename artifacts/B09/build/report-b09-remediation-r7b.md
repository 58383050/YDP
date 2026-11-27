# B09 整改 r7b：再查判定单一权威

## 结论

B09_REMEDIATION_R7B: DONE 1 / PARTIAL 0

## 一、两处判定各回答什么问题（逐个回答「移走它，哪些输出一起失效」）

改前「要不要再查这张图」有两份实现：

| 判定 | 位置 | 它回答的问题 | 直接产出 |
|---|---|---|---|
| `planQuery({image,currentSha256})` | `src/server/misc-search/advance-plan.js:26-31` | 「这张图此刻要不要发一次查询；发之前是否先作废旧结论」 | `advance` 的 `skip`／`missing`／`query(reset)` 分流（`advance.js:33-51`） |
| `needsQuery(image)` | `src/server/misc-search/advance-plan.js:14-17` | 名义上回答「这张图还有没有查询活」，实际只投影 `status`／`failureReason` | `progressOf.canContinue`（`repository.js:111`）、`hasAwaitingWork`（`repository.js:124-126`，被同根复用 `repository.js:49` 消费） |

逐个回答「移走它，哪些输出一起失效」：

- 移走 `planQuery`：`advance` 的四路分流全部失效（`advance.js:33-51`），「内容漂移重判」（`advance.js:49` 的 reset 分支）与「`failed(file_missing)` 文件回来后补问」（`advance.js:52` 起的查询/写回）两条能力一起消失。它回答的是一个不可归并的问题——「此刻要不要再问」，所以它是本问题的权威。
- 移走 `needsQuery`：`canContinue` 与 `hasAwaitingWork` 失效；但两者的答案都能由 `planQuery` ＋ 当前内容指纹派生（`advance` 本来就是这么作答的），没有第三个消费者需要「不看指纹的旧答案」。它不是独立问题，是同一问题的第二份投影。

不一致的可达场景（r7a 探针实测）：`needsQuery` 不读内容指纹，`planQuery:28` 读；「图内容已换」时前者 `false`、后者 `query(reset:true)`。`failed(file_missing)` 时前者按 `failureReason` 判 `false`，后者只看 `status==='failed'` 与文件是否可读，文件回来即 `query`。两处分别喂给读面（`canContinue`）与推进面（`advance`），于是读面说没活、推进面照做。

改后归属（本单落码）：

- **权威**：`planQuery`（`advance-plan.js`），唯一入口；`needsQuery` 删除，不留别名、不转发。
- `canContinue` 与同根复用＝`planQuery` 在「当前内容指纹」上的投影（`repository.js`），不再有第二份状态判定。
- `canRestore`＝`restore-plan.js` 的独立问题（G547 第 1、3 段），不由 `planQuery` 派生，也不反向冒充它。

权威落点与全部调用方（实测）：`planQuery` 定义在 `advance-plan.js:18-23`；调用方只有两处——
`advance.js:33`（推进分流）与 `repository.js:112`（`canContinue`，并由此喂 `listBatches` 与同根复用
`repository.js:49`）。旧判定 `needsQuery` 已删除，不是保留后收敛：`src` 全树检索只剩 `planQuery`。

## 二、场景① 红 → 绿

用例：`tests/integration/misc-search/526-query-authority.test.js` 第 1 条
「526 再查单一权威：内容漂移后读面与推进面同结论，重判后旧结论被替换」。
流程＝建批次并推进成 `no_match` → 关闭批次 → 覆写 `a.png` 为 `v2` → 关库、换新 `DatabaseSync`
与新的域对象重开 → 先 `read()` 再 `advance()`，断言 `read.canContinue === (processed > 0)`。

改前（红态，`node --test ... 526-query-authority.test.js`）：

```text
✖ 526 再查单一权威：内容漂移后读面与推进面同结论，重判后旧结论被替换
  AssertionError [ERR_ASSERTION]: 读面说没活、推进却处理了图（红态）
  false !== true
ℹ pass 1 / fail 3
```

改前探针同屏矛盾（`D:/tmp/b09fix7b/probe.mjs`）：

```text
drift.list {"batchId":1,"status":"closed","canContinue":false,"canRestore":true}
drift.advance {"processed":1,"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0}}
drift.after {"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0},"canContinue":false,"canRestore":false}
```

改后（绿态）：

```text
drift.list {"batchId":1,"status":"closed","canContinue":true,"canRestore":true}
drift.advance {"processed":1,"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0}}
drift.after {"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0},"canContinue":false,"canRestore":false}
```

即：漂移未处理时读面 `canContinue:true`（按钮可点），点下去 `processed:1` 并重判成功；重判后
读面与推进面同时归零，`no_match` 旧结论被 `verified` 替换（`counts.no_match:0`）。不再出现
「按钮禁用但 advance 能处理」。重判后的批次不再被恢复，是 G547 第 2 段「已核实且完成不保留」
的既定结果，不是矛盾（见 §五）。

## 三、场景② 红 → 绿（含 file_missing 回来的能力保留证据）

用例：同文件第 2 条「526 再查单一权威：failed(file_missing) 文件不在时不发查询，回来后可重判」。
流程＝建批次 → 删除 `a.png` → 推进（落 `failed(file_missing)`）→ 恢复同字节文件 → 关库、新域对象重开。

改前（红态）：

```text
missing.absent {"processed":0,"counts":{"pending":0,"verified":0,"no_match":0,"conflict":0,"failed":1},"canContinue":false,"canRestore":false}
missing.back {"canContinue":false,"canRestore":false}
missing.advance {"processed":1,"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0}}
✖ ... AssertionError: 文件回来后读面与推进面必须同结论（红态） false !== true
```

改后（绿态）：

```text
missing.absent {"processed":0,"counts":{"pending":0,"verified":0,"no_match":0,"conflict":0,"failed":1},"canContinue":false,"canRestore":false}
missing.back {"canContinue":true,"canRestore":false}
missing.advance {"processed":1,"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0}}
missing.after {"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0},"canContinue":false,"canRestore":false}
```

两条能力都在：①文件不在时读面 `canContinue:false` 且 `processed:0`（不假称处理过）；
②文件回来后可重判（`processed:1` → `verified:1`）。`canRestore` 仍按 r6b 口径：
`failed(file_missing)` 原文未覆盖，不纳入恢复；文件回来后它靠 `canContinue` 重判，不靠恢复。

真实 SQLite 跨对象重开：两条用例都在断言前 `session.db.close()`，再用 `new DatabaseSync(dbPath)`
新建库对象与新域对象；漂移行的指纹来自新对象读到的新内容。

## 四、场景③ 同根复用

用例：同文件第 3 条「526 同根复用：内容漂移的 open 批次仍是未完成任务，重新开始沿用同一批次」。

改前（红态）：`reuse.createBatch {"batchId":2,...,"reused":false}`，而旧批次那一行按推进面
仍有活（探针 `reuse.list` 显示旧批次 `canContinue:false`、推进却能处理）。同一根目录被开成
两个批次，一个说没活、一个有活。

改后：`reuse.createBatch {"batchId":1,...,"reused":true}`、`reuse.list` 只剩一个批次且
`canContinue:true`。复用判定改由 `progressOf(...).canContinue` 回答（`repository.js:49`），
与 `advance` 同一权威，不再有 `hasAwaitingWork` 这份第二实现。

```text
改前 reuse.createBatch {"batchId":2,"root":"D:\\tmp\\b09fix7b-eADNTC\\reuse","total":1,"reused":false}
改前 reuse.list [{"batchId":2,"canContinue":true,"canRestore":true},{"batchId":1,"canContinue":false,"canRestore":true}]
改后 reuse.createBatch {"batchId":1,"root":"D:\\tmp\\b09fix7b-O23WpU\\reuse","total":1,"reused":true}
改后 reuse.list [{"batchId":1,"canContinue":true,"canRestore":true}]
```

## 五、视图面是否反映内容已变（刻意 / 缺陷）

刻意，不是缺陷。

- `viewOf`（`view.js:45-63`）只把**已保存的结论**分组：`unknown`／`conflict`／`failed`／`pending`／`groups`。
  它不读盘、不读库、不回答「要不要再查」；`canContinue`／`canRestore` 也不在视图里。
- 漂移事实由单一权威在 `progressOf`（`repository.js:107-118`）暴露成 `canContinue:true`，页面据此
  放开「继续反查」（`MiscSearchPage.vue:21`）。若让视图再逐行判内容变化，就是第二份实现、第二处表示，
  违反最高要求 3／5，正是 N5 的形态。
- 旧结论不会与「新指纹」长期并存：重判时 `resetForNewContent` 与查询/写回在同一次推进内完成
  （`advance.js:49-51`），推进返回后页面刷新即显示新结论（探针 `drift.after` 只剩 `verified:1`）。
- 重判完成后的批次既不显示也不再恢复：`verified` 已属 G547 第 2 段「已核实且完成」的排除范围，
  恢复侧（`restore-plan.js`）不纳入是正确的；此时读面 `canContinue:false` 与推进面一致，
  用户是在页面上点完并看到结果后离开的，不存在「以为没活、其实被偷偷处理」的窗口。

## 六、gate

| 项 | 命令 | 实际末行 / 结果 |
|---|---|---|
| 定向（本单 §4） | `node --test --test-timeout=60000 "tests/unit/misc-search/526-*.test.js"` | `tests 24 / pass 24 / fail 0 / skipped 0` |
| 定向（526 全组） | `node --test --test-timeout=60000 "tests/integration/misc-search/526-*.test.js" "tests/unit/misc-search/526-*.test.js"` | `tests 50 / pass 50 / fail 0` |
| 全量 | `node --test --test-timeout=60000` | `tests 1461 / pass 1460 / fail 0 / cancelled 0 / skipped 1 / todo 0` |
| 体积 | `Get-ChildItem src,tests -Recurse -File`（限 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）过滤 `>20000` | `CODE_COUNT=0`；改动后最大 `repository.js` 10427 B |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 校验器 3 | `node tools/verify-batch-table.mjs B09` | `PASS BATCH-TABLE B09` |
| 校验器 4 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1213` |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09fix7b/contract.json --seqs 522-526` | `SNAPSHOT modules=265 seq=34/5 missing=0 state=0` |

冻结核对（§3 表）：未改的 6 件收尾后仍逐字节相同——`advance.js` 3440／`restore-plan.js` 978／
`view.js` 2687／`routes.js` 1858／`page-restore.js` 528／`MiscSearchPage.vue` 9683，SHA256 与 §3 全匹配。
改动 3 件均在本单授权面内：

```text
src/server/misc-search/advance-plan.js   1899 -> 1554   F260F386D2205ECD4045FE2FFFB1947F8751A8EAC56CE3D8DEDDE7366B6F8600
src/server/misc-search/repository.js     9906 -> 10427  C0070DDE81B9B83D6CC482AC817CD7DC56D8B20BE0CF5B21890078A0E79451EE
src/server/wiring/misc-search.js         4486 -> 4762   09D4D951A5BFE840B72862E72ED53094605AC176C0F26229980917ACBB485A15
tests/integration/misc-search/526-query-authority.test.js  6026  B939FDC63D18C8CB0524E8D7BC4BC9E36274D7295725630A949B18380484F266
```

`wiring/misc-search.js` 是组合根：只把 `currentSha256Of` 接进来（1 行 import ＋ 3 行装配），
它是 r7 §3 明列的可写面、也是本单 §3 冻结表内预期要动的文件；其余业务文件未动。

## 七、五项自证

- **第 2 项 · 模块化**
  - 依赖接口：`repository.js` 只调用 `planQuery`（`repository.js:112`），不 import `fs`；当前指纹由组合根注入（`wiring/misc-search.js:26-29` → `repository.js:33`），仓库不深引用 wiring 内部路径或字段。
  - 单一职责：`planQuery`（`advance-plan.js:18-23`）是「要不要再查」的唯一回答；`progressOf`（`repository.js:107-118`）只做计数装配与该判定的投影。移走 `planQuery`，「推进四路分流」（`advance.js:33-51`）与 `canContinue`／`listBatches`／同根复用（`repository.js:49`）一起失效（共灭）。
  - 组合优先：新增的是函数注入 `currentSha256Of`（`repository.js:33`、`repository.js:114`），未新增 `extends`。
  - 状态纪律：无新增全局/模块级可变状态；`AWAITING_QUERY`（`advance-plan.js:9`）是只读常量集合，不是状态持有者。
  - 20 KB：`CODE_COUNT=0`（见 §六）。
- **第 3 项 · 禁止补丁套补丁**：`planQuery` 只有一份实现（`advance-plan.js:18`），调用方只有 `advance.js:33` 与 `repository.js:112`；`needsQuery` 已删除（`src` 全树检索无此名），没有覆写、旁路或兼容层。
- **第 4 项 · 不加不存在的判定**：没有新增公开面，反而删掉了导出 `needsQuery`；`currentSha256Of` 有唯一消费点（`repository.js:114`），无「漏注入也给默认答案」的回退分支，漏注入即刻 TypeError；未写不可达分支。
- **第 5 项 · 修改空间**：规则改动只需改 `planQuery`（`advance-plan.js:18-23`）；「当前内容」只有一处来源（`wiring/misc-search.js:28`）；读面、推进面、同根复用不再各自表示同一事实。

