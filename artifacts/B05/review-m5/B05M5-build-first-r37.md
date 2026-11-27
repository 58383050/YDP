# B05 M5 施工 · 一审增量 r37（r44c 整改后）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）；审核对象＝工作树当前状态。
判据锚点＝一审 r36 §1（FAIL-1：`report-r44b.md:3`／`:84` 两个互斥结论行；
FAIL-2：`report-r44.md:14` 的「原句」列被改写成不含 `无消费方时存在` 的转述）。
整改自述＝`artifacts/B05/m5/build/report-r44c.md`（`DONE 1 / PARTIAL 0`）；自述只作定位线索。
本轮判据＝「同一事实是否只剩一处表示」，**不以「四模式 0 命中」为闭合判据**（派单 §1 已撤回该条件）。

## §1 结论

B05M5_BUILD_REVIEW: PASS 4 / FAIL 0

计数口径＝派单四问：①FAIL-1 闭合＝**PASS**；②FAIL-2 闭合＝**PASS**；③计数与归因＝**PASS**；
④未溢出／新缺陷／gate＝**PASS**。

- **FAIL-1 已闭合**：`report-r44b.md` 的结论值只剩 `:99` 一处；`:3` 改为「（本文件结论行见文末
  `## 结论` 节，只此一处。）」，不含结论值。`Select-String "B05_M5_FIX_J2"` 原样输出只 1 行（§3）。
- **FAIL-2 已闭合**：`report-r44.md:15` 已恢复 r41 改前逐字原文，与本席留存的 r41 原样输出（r34 `:171`）
  逐字符全等（80 字符，`-ceq` = True）；逐字副本已在施工链内，不再依赖审核报告（§4）。
  §1 表格 16 行覆盖扫描命中的全部 21 行（含范围行展开），无遗漏（§4.3）。
- **计数与归因**：`report-r44.md:7`／`report-r44b.md:16` 的「6 处」与表内 `改前冲突`×4＋`改前半口径`×2
  相符；「四处」已从两文件消失（仅存于 r44c 对旧值的引用）；`report-r44b.md` 的 `COUNT_CI` 归因已改为
  逐文件实测表，与我的独立复跑逐行一致（§5）。
- **未溢出／gate**：`src/` 五项与 `report-r41.md` 与冻结表逐字符相同；本轮只改 `report-r44.md`／
  `report-r44b.md` 并新增 `report-r44c.md`；`HOOK_COUNT=0`（§6）。
- **新缺陷**：未发现。新增文本中「改前原文」与「现状」已由表格「判定」列与 §2 分开表示，不构成同一事实
  两处互斥（§6.3）。

## §2 候选冻结复核（I4）

| 文件 | 字节（实测） | SHA-256（实测） | 与冻结 |
|---|---:|---|---|
| `src/server/similarity/pair-store.js` | 4375 | `9257F579A78F2344FFBFC516E928E78E43B6CF971D3DDE6735C268CC05075844` | 一致 |
| `src/server/similarity/pairing.js` | 3898 | `9C3602FE12C858A265D8934C76BF8362A15846F8FD8D183045B54920B300F3FD` | 一致 |
| `src/server/similarity/executor.js` | 2033 | `0B93CE509DE25CF0F0EF8EE99C5B356E44E951B6AAB18F9829F2223356F47591` | 一致 |
| `src/server/similarity/repository.js` | 2110 | `361EEC6122474CBA89BA30CB3CA5C9D82147A78D70BF4DB47851CED796BE36DF` | 一致 |
| `src/web/waterfall/similarity-session.js` | 19297 | `E9D72EA126826A3467D735EE822C6C9BAD9B5F9A16CB6639035271440DA47F0F` | 一致 |
| `artifacts/B05/m5/build/report-r41.md` | 13005 | `939D1DB6DA13D4DF98FE7D7337955FA311BDEA65E5EE933ED6375EAEEB484901` | 一致 |
| `artifacts/B05/m5/build/report-r44.md` | 4903 | `7BCDF6BE24CAC8674F989DFD3D0FB1D561E153895810C259B8085E661A2C213B` | 一致 |
| `artifacts/B05/m5/build/report-r44b.md` | 7383 | `DBA71B8AD56A0B5CD2495BFDF17AF1576462D943B9AE705C280F5B8AD5C116E0` | 一致 |
| `artifacts/B05/m5/build/report-r44c.md` | 8620 | `88443FAF2D5D5C18B2D2BE03C237F27DC48B786F257FE583169878CB6B330524` | 一致 |

九件与冻结表逐字符相等，开工前与收尾后各测一次，审核期间无漂移。**I4 通过**。

## §3 FAIL-1 闭合：`report-r44b.md` 结论行唯一性

派单指定命令原样输出：

```text
$ Select-String -LiteralPath artifacts/B05/m5/build/report-r44b.md -Encoding utf8 -Pattern "B05_M5_FIX_J2"

  99: 结论：**B05_M5_FIX_J2: DONE 1 / PARTIAL 0**
```

**只有一行**，且位于文末 `## 结论` 节（`:97—99`）。

### 3.1 骨架残留行是否构成第二处结论

r36 判 FAIL-1 的那一行（旧 `:3` `结论：B05_M5_FIX_J2: PENDING`）现为：

```text
$ Get-Content artifacts/B05/m5/build/report-r44b.md -Encoding UTF8 | Select-Object -First 3
 1: # B05 M5 施工整改 r44b · 收口 report-r44.md 交付状态口径
 2:
 3: （本文件结论行见文末 `## 结论` 节，只此一处。）
```

该行**不含任何结论值**（无 `PENDING`、无 `DONE`），只说明结论位置。判定：不构成第二处结论。

### 3.2 全文 `PENDING`／`DONE` 扫描

```text
$ rg -n "PENDING|DONE 1 / PARTIAL 0|结论" artifacts/B05/m5/build/report-r44b.md
  3:（本文件结论行见文末 `## 结论` 节，只此一处。）
  7:采用 r35 §6.1 的**选项①**（在 `report-r44.md` 末尾追加「改后实况＋结论改 `DONE 1`」，不选②删除/改名。
 15:1. `report-r44.md:3` 结论行 `PENDING` → `B05_M5_FIX_J: DONE 1 / PARTIAL 0`。
 41:$pat = "PENDING|四项冲突仍在|无消费方时存在|届时与判定同批引入"
 70:结论行 `:3` 现为 `结论：B05_M5_FIX_J: DONE 1 / PARTIAL 0`（本文件不再有第二处结论）。
 95:5. **必须留下良好的修改空间**：整改记录与产物现在同一结论，改前快照显式标注「已消除」，…
 97:## 结论
 99:结论：**B05_M5_FIX_J2: DONE 1 / PARTIAL 0**
```

逐行归类：`:3` 位置说明（无值）；`:7` 描述动作；`:15` 记录旧值→新值的替换（指 r44 的行）；
`:41` 扫描模式串；`:70` 描述 r44 的结论行（指另一个文件）；`:95` 泛指「同一结论」；
`:97` 节标题；`:99` **本文件唯一结论值**。无第二处本文件结论。

**FAIL-1 闭合。**

## §4 FAIL-2 闭合：`report-r44.md` §1 逐字原文

### 4.1 逐字原文已恢复（逐字符比对）

```text
$ (Get-Content artifacts/B05/m5/build/report-r44.md -Encoding UTF8)[14]
| 11 | `- R41-02 `listPairFailures`：按「不该在无消费方时存在」处置，原文与反证见 §3；`verify-readers.mjs` PASS。` | 改前冲突①（已消除） |
```

并排引文（左边＝r44 现行；右边＝r41 改前的原样输出，取自 r34 `:171` 的 `rg -n` 结果）：

```text
$ rg -n "不该在无消费方时存在" artifacts/B05/review-m5/B05M5-build-first-r34.md
171:11:- R41-02 `listPairFailures`：按「不该在无消费方时存在」处置，原文与反证见 §3；`verify-readers.mjs` PASS。
```

逐字符比对（提取两处反引号之间的引文，`-ceq` 大小写敏感全等）：

```text
LEN_A=80  LEN_B=80  CHAR_EQUAL=True
```

即 `report-r44.md:15` 的引文与 r41 改前原文**完全一致**，r36 判 FAIL-2 的改写
（「以『无消费方即不该存在』为由整体不新增」）已不存在：

```text
$ rg -n "无消费方即不该存在" artifacts/B05/m5/build/report-r44.md
（0 命中，exit=1）
```

`:24` 的第六条同段续行也已恢复逐字原文（含「届时与判定同批引入」）：

```text
$ rg -n "届时与判定同批引入" artifacts/B05/m5/build/report-r44.md
24:| 121—122 | `listPairFailures` 特有的「`necessaryPairs` 同查询内联过滤」只在 gates 资格判定时才有意义，届时与判定同批引入才不会形成第二套失败事实源。 | 改前冲突⑥（已消除：补店侧已落地＋`@B04`） |
```

### 4.2 施工链内自带逐字副本

r36 判 FAIL-2 的第二半是「逐字原文只存于审核报告 `r35:146`」。现在：

| 位置 | 性质 |
|---|---|
| `report-r44.md:15`／`:24` | **施工链**内的逐字副本（本轮恢复） |
| `report-r35.md:146`／`report-r36.md:180` | 审核链内的引用 |

施工链已自带，不再依赖审核报告承载唯一副本。**这一半也闭合。**

### 4.3 §1「全量」是否名副其实

```text
$ $pat="listPairFailures|消费路径|消费方|待接入|同批接入|缺口|未交付|@B04|ports"
$ Select-String -LiteralPath artifacts/B05/m5/build/report-r41.md -Encoding utf8 -Pattern $pat
SCAN_HITS=21
HIT_LINES=8,11,87,93,98,101,111,113,114,115,116,119,120,121,122,123,145,146,148,155,156
```

`report-r44.md` §1 表格实测 16 行：

```text
$ ((Get-Content artifacts/B05/m5/build/report-r44.md -Encoding UTF8) | ? { $_ -match '^\| [0-9]' }).Count
ROWS=16
```

覆盖核对（脚本比对，不靠眼看）：表内行号 `8`／`11`／`87`／`93`／`98`／`101`／`111`／`113`／`114—116`／
`119—120`／`121—122`／`123`／`144—147`／`148`／`154—155`／`156` 展开为 24 行：
`8,11,87,93,98,101,111,113,114,115,116,119,120,121,122,123,144,145,146,147,148,154,155,156`。

```text
$ 以 HIT_LINES(21 行) 为基准求差
MISSING=             MISSING_COUNT=0
EXTRA_ROWS=144,147,154
```

即：**21 个命中行全部被覆盖，零遗漏**。表内多出的 `144`／`147`／`154` 是范围行 `144—147`／`154—155`
展开后本身不含模式串、只承载上下文的行，不构成「多计本事实」。`101` 的 `exports` 含模式 `ports`
属子串误命中，表内已如实标注为「非本事实句」。

**FAIL-2 闭合。**

## §5 计数与归因

### 5.1 冲突条数＝6，与表内实际相符

```text
$ $rows = (Get-Content artifacts/B05/m5/build/report-r44.md -Encoding UTF8) | ? { $_ -match '^\| [0-9]' }
$ ($rows | Select-String -Pattern '改前冲突').Count    -> 4
$ ($rows | Select-String -Pattern '改前半口径').Count  -> 2
ROWS=16
```

合计 6，与 `report-r44.md:7` 的「6 处（`改前冲突`①／②／③／⑥ ＋ `改前半口径`④／⑤）」逐字相符，
也与 `report-r44b.md:16` 的同句相符。

```text
$ rg -n "四处" artifacts/B05/m5/build/report-r44.md artifacts/B05/m5/build/report-r44b.md
（0 命中，exit=1）
```

r36 判的「四处」已从两份施工文件消失。`report-r44c.md:24`／`:107` 仍出现「四处」二字，但都是
「把『四处』改为 6 处」的动作描述，不是现状断言——不构成第二处表示。

### 5.2 `COUNT_CI` 归因已按实测更正

`report-r44b.md:50—59` 现给逐文件实测表。本席独立复跑（三文件、同一模式串）：

```text
$ $pat="PENDING|四项冲突仍在|无消费方时存在|届时与判定同批引入"
$ Select-String -LiteralPath r41.md,r44.md,r44b.md -Encoding utf8 -Pattern $pat -CaseSensitive
COUNT_CS=6
  report-r44.md:15
  report-r44.md:24
  report-r44b.md:15
  report-r44b.md:41
  report-r44b.md:46
  report-r44b.md:47

$ 同命令去掉 -CaseSensitive
COUNT_CI=12
  report-r41.md:72 / 84 / 106 / 144 / 166
  report-r44.md:15 / 24
  report-r44b.md:15 / 41 / 46 / 47 / 54
```

与 `report-r44b.md` 的表逐行一致：`r41` 5 条／`r44` 2 条／`r44b` 5 条＝12。

```text
$ rg -n "本报告 §1 对旧结论行的引用" artifacts/B05/m5/build/report-r44b.md
（0 命中，exit=1）
```

r36 §5.4 判的「归因错 1 条」所指的那句已不存在，替换为逐文件行号表。**计数与归因均闭合。**

## §6 未溢出／新缺陷／gate

### 6.1 改动面与授权范围

| 文件 | 冻结 | 实测 | 结论 |
|---|---|---|---|
| `report-r41.md` | 13005 / `939D1DB6…901` | 13005 / `939D1DB6…901` / mtime 20:18:20 | 未动 |
| `src/` 五项 | 见 §2 | 逐字符相同 | 未动 |
| `report-r44.md` | — | 3819 → 4903 B | 就地改（授权） |
| `report-r44b.md` | — | 6418 → 7383 B | 就地改（授权） |
| `report-r44c.md` | — | 新增 8620 B | 新增（授权） |

派单 §2 第 4 问只允许改 `report-r44.md`／`report-r44b.md` 并新增 `report-r44c.md`——实测与之一致。
r35 §6.3 列的 `report-r41.md` 观察项（`279`／`1393`／`keys=1210`／`:62` 行号）本轮未授权，
实测也未被顺手改动。**未溢出。**

### 6.2 与 `receipts.md` 是否冲突

```text
$ rg -n "^## |depends=@B04|缺口项|记账" artifacts/B05/evidence/receipts.md
32:## M5 缺口
34:`depends=@B04`；去向＝gates 例外资格 `(c)②` 条件③（`m5-plan.md:95`／`:566`）。
36:- **缺口项**：`listPairFailures({ workIds, necessaryPairs })` 的生产消费路径。店侧函数
43:- **记账**：本行不判 `已实现`，按 `待依赖 @B04` 登记；生产消费路径补齐后由主控回填。
```

`receipts.md` 未变（3355 B / `C6236413…64CC` / mtime 20:04:31），与本轮三份报告的统一口径
（店侧已落地／未交付＝生产消费路径＋`ports` 键／`@B04`／去向「M5 缺口」节）逐项相符。**无冲突。**

### 6.3 是否又制造同一事实多处表示

本轮新增文本的两类内容都带显式区分：

- 「改前原文」（`r44:15`／`:24`）与「改后现状」（`r44` §2 九行表）由不同小节承载，且 §1 的「判定」列
  逐条标「已消除」——读者不会把改前引文当现状；
- 三份报告的结论值各只一处（`r41:8`／`r44:3`／`r44b:99`／`r44c:155`），互不矛盾且各指不同单据。

唯一可议之处是 `report-r44b.md:15` 仍含 `PENDING` 字样，但该行是「`report-r44.md:3` 结论行 `PENDING` →
`DONE 1`」的替换记录，主语是另一个文件的历史值，不是本文件结论——已在 §3.2 逐行归类。
**未制造新的互斥表示。**

### 6.4 体积

```text
$ Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000   （按钩子 11 后缀过滤）
HOOK_COUNT=0
ALL_COUNT=2   ->  pinyin-table.json 266981 / tag-cn.json 388749   （数据件，不在 pre-commit 后缀内）
```

**count=0。**

### 6.5 未跑项

零代码改动，按派单 §5 未跑 e2e／`npm test`／`npm run build`／`node --test`；未跑 `git status/diff/log` 全树；
未新建探针脚本（仅读文本与算哈希）。

## §7 观察项（不阻断）

1. **`report-r44.md:19` 的 `101` 行**：`-> gates exports: createGates` 因 `exports` 含 `ports` 被扫入，
   表内已标「子串误命中」。这是扫描模式的假阳性，不是登记错误；若后续要减少噪声可换词边界，但
   改了会掩盖「该行确实讨论 gates 导出面」这一有用信息，故不建议改。
2. **`report-r44b.md:15` 保留 `PENDING` 字样**（§6.3）：作为替换记录的主语是另一文件，判为正当；
   但若下轮有审阅者按字符串搜 `PENDING` 会命中它，建议后续在该行加一句「（指 r44 旧值）」以免误读。
   不阻断。
3. **`receipts.md:34` 仍引 `m5-plan.md:566`**（实为「完成回执」段，判据单点是 `:573`）。
   r33 §4、r34 §10.3、r35 §9.3、r36 §8.4 已四次登记，本轮未授权订正，继续挂账。
4. **`report-r41.md` 的自指数字滞后**（`:12` 的 `279`／`1393`、`:125`／`:137` 的 `keys=1210`、
   `:62` 的 `pair-store.js:73—75`）：本轮确认未被动过，仍在 r35 §6.3 的挂账范围内。
5. **`report-r44c.md:117—119` 称「表中每条『原句』列对涉及本事实的 6 行均为 r41 改前逐字原文」**——
   本席六条全验，均与审核链留存的 r41 改前文本相符：

| r44 行 | 表内引文 | 对照留存 | 结论 |
|---|---|---|---|
| `:15` | `- R41-02 `listPairFailures`：按「不该在无消费方时存在」处置…` | r34 `:171` 的 `rg` 原样输出 | 逐字符全等（80 字符） |
| `:16` | `## §3 R41-02 listPairFailures 零读者处置` | r35 `:201` 的 r44 §1 表格引用 | 相符 |
| `:18` | `rg -c "listPairFailures" src tests -> 0 命中` | r35 `:202` 的引用 | 相符 |
| `:20` | `处置：店侧函数与真库用例已落地（r42-2），生产消费路径待 gates 同批接入` | r34 `:141`／r35 `:203` 的引用 | 相符 |
| `:21` | `m5-plan.md:95` 指定的唯一消费方……当前不存在。r41 时点因此判「不新增」 | `report-r41.md:113` 现行文本（该段未被 r44 改动，可直比） | 相符 |
| `:24` | `…届时与判定同批引入才不会形成第二套失败事实源。` | r34 `:172` 的 `rg` 原样输出 | 相符 |

即 `report-r44c.md:117—119` 的这句自述属实，不再列为待核项。

---

**审核范围声明**：本单只判 r44c 增量是否闭合 r36 的 FAIL-1／FAIL-2，以及新文本是否引入互斥表示。
r36 已判 PASS 的「未溢出」「与工作树相符」等项本轮复核后仍成立（§6.1／§6.2）。
零代码改动，未跑 e2e／build／`npm test`／`node --test`；`src/` 哈希与体积按派单 §4 实测复述。
**本轮判据是「同一事实是否只剩一处表示」，未把「四模式 0 命中」当作闭合条件**——实际扫描
`COUNT_CS=6`／`COUNT_CI=12`，命中已逐条说明（§5.2），不构成阻断。
