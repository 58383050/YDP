# B05 M5 施工整改 r44c · 收口 r36 判的两条要求 5 缺陷

（本文件结论见文末 `## 结论` 节，只此一处。）

## §1 开工前哈希（与派单 §5 逐字符一致）

```text
src/server/similarity/pair-store.js           4375 B  9257F579A78F2344FFBFC516E928E78E43B6CF971D3DDE6735C268CC05075844
src/server/similarity/pairing.js              3898 B  9C3602FE12C858A265D8934C76BF8362A15846F8FD8D183045B54920B300F3FD
src/server/similarity/executor.js             2033 B  0B93CE509DE25CF0F0EF8EE99C5B356E44E951B6AAB18F9829F2223356F47591
src/server/similarity/repository.js           2110 B  361EEC6122474CBA89BA30CB3CA5C9D82147A78D70BF4DB47851CED796BE36DF
src/web/waterfall/similarity-session.js      19297 B  E9D72EA126826A3467D735EE822C6C9BAD9B5F9A16CB6639035271440DA47F0F
artifacts/B05/m5/build/report-r41.md         13005 B  939D1DB6DA13D4DF98FE7D7337955FA311BDEA65E5EE933ED6375EAEEB484901
artifacts/B05/m5/build/report-r44.md          3819 B  8FDC74CFF5C149ABD89C6DDC7CBAF7FF769148326086375B48D12C5A403A3AD8
artifacts/B05/m5/build/report-r44b.md         6418 B  4B2343257151CA77D8624AC48AF02354E9EC655645CD9F73292C075A6CB0F70F
```

## §2 缺陷修法与依据（r36 FAIL-1／FAIL-2）

| 缺陷 | 修法 | 落点 |
|---|---|---|
| FAIL-1 双结论行 | 删除 `report-r44b.md:3` 的 `PENDING` 结论行，改为指向文末的说明句；结论只在文末 `## 结论` 出现一次 | `report-r44b.md:3`、`:97—99` |
| FAIL-2 改前原文被改写 | `report-r44.md:15` 恢复 r41 改前逐字原文（含「不该在无消费方时存在」「原文与反证见 §3；`verify-readers.mjs` PASS」）；`:24` 同样恢复逐字原文 | `report-r44.md:15`、`:24` |
| FAIL-2 旁证：计数「四处」 | `report-r44.md:7` 与 `report-r44b.md:16` 的「四处」改为 6 处并列出构成 | 两文件同处 |
| 归因错 1 条 | `report-r44b.md` §3 的 `COUNT_CI` 归因改为逐文件实测表（`r41` 5／`r44` 2／`r44b` 5） | `report-r44b.md` §3 |
| 「0 命中」靠改字获得 | 撤回该宣称，改为如实指向扫描原样输出并逐条解释命中 | `report-r44.md` 末段、`report-r44b.md` §3 |

**逐字副本留在施工链内**：`report-r44.md:15`／`:24` 现在自带改前原文，不再以「见 r35」代替。
## §3 证据一 · 改前原文复原（逐字符比对）

`report-r44.md` §1 表格实测行（`Get-Content -Encoding utf8`）：

```text
:15: | 11 | `- R41-02 `listPairFailures`：按「不该在无消费方时存在」处置，原文与反证见 §3；`verify-readers.mjs` PASS。` | 改前冲突①（已消除） |
:24: | 121—122 | `listPairFailures` 特有的「`necessaryPairs` 同查询内联过滤」只在 gates 资格判定时才有意义，届时与判定同批引入才不会形成第二套失败事实源。 | 改前冲突⑥（已消除：补店侧已落地＋`@B04`） |
```

与 r36 `:180` 留存的逐字原文比对（提取两个反引号之间的引文，`-ceq` 大小写敏感全等）：

```text
$q36 = r36:180 中 `(- R41-02 … PASS。)` 捕获组
$q44 = r44:15  中 `(- R41-02 … PASS。)` 捕获组
QUOTE_EQUAL=True
Q36_LEN=80  Q44_LEN=80
Compare-Object -CaseSensitive → 无差异行（两串完全相同）
```

改前原文现同时存在于：施工链 `report-r44.md:15`（本轮恢复）、审核链 r36 `:180`。
不再是「唯一副本只在审核报告」。

## §4 证据二 · 四模式扫描原样输出（命中照实登记）

命令（三文件，大小写敏感）：

```powershell
Select-String -LiteralPath "artifacts/B05/m5/build/report-r41.md","artifacts/B05/m5/build/report-r44.md","artifacts/B05/m5/build/report-r44b.md" `
  -Encoding utf8 -Pattern "PENDING|四项冲突仍在|无消费方时存在|届时与判定同批引入" -CaseSensitive
```

原样输出：

```text
report-r44.md:15
report-r44.md:24
report-r44b.md:15
report-r44b.md:41
report-r44b.md:46
report-r44b.md:47
```

逐条判定（6 条，全部正当）：

| # | 命中 | 性质 | 是否互斥表示 |
|---|---|---|---|
| 1 | `r44:15` 含 `无消费方时存在` | 改前逐字原文（本单要求恢复的那一行） | 否——历史引文，同表「判定」列标「已消除」 |
| 2 | `r44:24` 含 `届时与判定同批引入` | 同上，改前逐字原文 | 否——同上 |
| 3 | `r44b:15` 含 `PENDING` | 描述「旧结论行被改掉」的动作记录 | 否——指旧值，不是本单结论 |
| 4 | `r44b:41` 含四模式 | 扫描命令本身 | 否——工具调用文本 |
| 5 | `r44b:46` 含 `无消费方时存在` | 对第 1 条的引用说明 | 否——指向 `r44:15` |
| 6 | `r44b:47` 含 `届时与判定同批引入` | 对第 2 条的引用说明 | 否——指向 `r44:24` |

`report-r41.md` 0 命中：其现行文本已是统一口径，无改前原文残留。
## §5 证据三 · 结论行唯一（`report-r44b.md`）

```powershell
Select-String -LiteralPath "artifacts/B05/m5/build/report-r44b.md" -Encoding utf8 -Pattern "B05_M5_FIX_J2"
```

原样输出（只一行）：

```text
report-r44b.md:99: 结论：**B05_M5_FIX_J2: DONE 1 / PARTIAL 0**
```

`:3` 原 `结论：B05_M5_FIX_J2: PENDING` 已删除，替换为「（本文件结论行见文末 `## 结论` 节，只此一处。）」，
该句不含结论值，不构成第二处结论。骨架阶段的 `PENDING` 未残留。

## §6 证据四 · 冲突计数与表内实际条数一致

```powershell
$rows = (Get-Content artifacts/B05/m5/build/report-r44.md -Encoding utf8) | Where-Object { $_ -match '^\| [0-9]' }
($rows | Select-String -Pattern '改前冲突').Count   -> 4
($rows | Select-String -Pattern '改前半口径').Count -> 2
```

合计 6，与 `report-r44.md:7` 写的「6 处（`改前冲突`①／②／③／⑥ ＋ `改前半口径`④／⑤）」、
`report-r44b.md:16` 的同句一致。「四处」已不存在于两文件。

## §7 §1「全量」名副其实

r41 用 §1 的扫描模式实测命中 21 行：

```text
HIT_LINES=8,11,87,93,98,101,111,113,114,115,116,119,120,121,122,123,145,146,148,155,156
```

`report-r44.md` §1 表格 16 行覆盖全部 21 行（范围行 `114—116`／`119—120`／`121—122`／`144—147`／`154—155`
各覆盖 2—3 行），无遗漏。`101` 为 `exports` 含模式 `ports` 的子串误命中，已在表内如实标注，
不属于该事实句。表中每条「原句」列对涉及本事实的 6 行均为 r41 改前逐字原文。
## §8 证据五 · 零代码改动与 r41 未动（收尾后实测）

```text
src/server/similarity/pair-store.js           4375 B  9257F579A78F2344FFBFC516E928E78E43B6CF971D3DDE6735C268CC05075844
src/server/similarity/pairing.js              3898 B  9C3602FE12C858A265D8934C76BF8362A15846F8FD8D183045B54920B300F3FD
src/server/similarity/executor.js             2033 B  0B93CE509DE25CF0F0EF8EE99C5B356E44E951B6AAB18F9829F2223356F47591
src/server/similarity/repository.js           2110 B  361EEC6122474CBA89BA30CB3CA5C9D82147A78D70BF4DB47851CED796BE36DF
src/web/waterfall/similarity-session.js      19297 B  E9D72EA126826A3467D735EE822C6C9BAD9B5F9A16CB6639035271440DA47F0F
artifacts/B05/m5/build/report-r41.md         13005 B  939D1DB6DA13D4DF98FE7D7337955FA311BDEA65E5EE933ED6375EAEEB484901
```

六项与 §1 开工前逐字符相同：`src/` 零漂移，`report-r41.md` 未动（13005 B ＋ `939D1DB6…B484901`）。

改动面（仅两份报告）：

```text
artifacts/B05/m5/build/report-r44.md    3819 B → 4903 B  7BCDF6BE…A2C213B
artifacts/B05/m5/build/report-r44b.md   6418 B → 7383 B  DBA71B8A…D5C116E0
```

未跑 e2e／`npm run build`／`npm test`／`node --test`（本轮零代码改动，派单 §0.5 禁止）。

## §9 五项自证

1. **功能完整**：本单义务是证据链口径，不改 seq、不改代码；`report-r44.md` §1 现为名副其实的全量登记
   （21 行命中全覆盖，6 行逐字原文），§2 的 r41 现行原文九处同口径，与 `receipts.md`「M5 缺口」一致。
2. **模块化**：零代码改动，五项哈希逐字符未变。
3. **禁止补丁套补丁**：未新建第三份「修正报告」承载结论；修法落回 r44／r44b 原文件，结论各只有一处。
4. **禁止给不存在的东西加判定**：撤回「0 命中」这一靠改字得到的伪证据，改为如实登记 6 条命中及性质；
   未新增校验、工具或分支。
5. **必须留下良好的修改空间**：改前逐字原文回到施工链（`r44:15`／`r44:24`），后续核账不必再回审核报告取证；
   结论行、计数、扫描归因三处各只有一个数字来源。

## 结论

结论：**B05_M5_FIX_J3: DONE 1 / PARTIAL 0**
