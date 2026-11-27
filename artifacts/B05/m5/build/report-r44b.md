# B05 M5 施工整改 r44b · 收口 report-r44.md 交付状态口径

（本文件结论行见文末 `## 结论` 节，只此一处。）

## §1 处置选择与理由

采用 r35 §6.1 的**选项①**（在 `report-r44.md` 末尾追加「改后实况＋结论改 `DONE 1`」），不选②删除/改名。

理由：
- r44 的派单要求交付「改前／改后逐行对照表」；删掉 r44 会把改前登记一并丢失，改前证据只能回 r35 §6.1 转引，链条变长。
- r44 的编辑本身已由 r35 判为正确（§6.1 补充第 1 点），缺的只是收口；追加比删除更小、更可核。
- 选项②需要在 `report-r41.md` §3.3 写「本轮改动由 r44 执行，r44 无独立记录」——这等于在 r41 里再记一次整改来源，反而多一处表示，违反要求 5。

具体动作（仅两文件）：
1. `report-r44.md:3` 结论行 `PENDING` → `B05_M5_FIX_J: DONE 1 / PARTIAL 0`。
2. `report-r44.md` §1 标题下加一句「本节是改前快照，只用于对照」，并把「判定」列的 6 处冲突（`改前冲突`①／②／③／⑥ ＋ `改前半口径`④／⑤）改为「改前…（已消除）」，避免被读成现状。
3. `report-r44.md` 新增 §2「改后实况」：逐行摘录 `report-r41.md` 现行原文并标口径。
4. `report-r44.md` 末尾的扫描说明不再宣称「0 命中」——该说法已由 r36 §6.1 判为「靠改写证据文本获得」，
   本轮改为如实指向扫描原样输出；`report-r44.md` §1 的两条逐字引文按原样保留，命中照实登记。
5. `report-r41.md` 未再改动（其编辑已在 r44 轮完成，内容已是统一口径）。

## §2 `report-r41.md` 现行相关句（≥3 处，标行号）

| 行 | 现行原文 |
|---|---|
| `:8` | `B05_M5_FIX_G: DONE 3 / PARTIAL 1（未交付项＝listPairFailures 的生产消费路径／ports 键，归属 @B04；店侧函数与真库用例已由 r42-2 落地）` |
| `:11` | `R41-02 listPairFailures：店侧函数与真库用例已落地（r42-2）；未交付的是生产消费路径／ports 键，归属 @B04（原文与反证见 §3）；verify-readers.mjs PASS。` |
| `:87` | `## §3 R41-02 listPairFailures 交付状态（店侧已落地，生产消费路径挂 @B04）` |
| `:111` | `### 3.3 处置：店侧函数与真库用例已落地（r42-2），生产消费路径／ports 键挂 @B04` |
| `:121—123` | `listPairFailures 店侧函数与真库用例已落地（r42-2），未交付的是生产消费路径／ports 键（@B04）；其特有的「necessaryPairs 同查询内联过滤」只在 gates 资格判定时才有意义，随消费方同批接入才不会形成第二套失败事实源。` |
| `:145—147` | `未交付项仅 listPairFailures 的生产消费路径（消费方 gates 未实现，@B04 归属，去向见 artifacts/B05/evidence/receipts.md「M5 缺口」节）；店侧函数与真库用例已由 r42-2 落地` |
| `:155—156` | `listPairFailures 店侧函数（r42-2）已落地，但其唯一生产消费方（gates 例外资格 (c)② 条件③）随 @B04 接入；真库用例只把「无人读」装饰成「有人读」，不构成生产消费方，故该读面的生产消费路径仍挂 @B04（见 §1）。` |

与 `receipts.md` §「M5 缺口」（`:32—43`）逐项相符：`depends=@B04`、店侧函数 `pair-store.js:70`＋真库用例已落地、
唯一消费方 gates `(c)②` 不在 M5 范围、记账按 `待依赖 @B04`。
## §3 改后扫描（派单 §3 第 3 条四条证据）

命令（大小写敏感，PowerShell `Select-String` 默认即大小写不敏感，故显式加 `-CaseSensitive`）：

```powershell
$pat = "PENDING|四项冲突仍在|无消费方时存在|届时与判定同批引入"
Select-String -LiteralPath "artifacts/B05/m5/build/report-r41.md","artifacts/B05/m5/build/report-r44.md",`
  "artifacts/B05/m5/build/report-r44b.md" -Encoding utf8 -Pattern $pat -CaseSensitive
```

实际输出（本轮 r44c 复跑，含 `report-r44b.md` 后）：命中 `report-r44.md:15`（`无消费方时存在`）与
`report-r44.md:24`（`届时与判定同批引入`），均为**引述 r41 改前逐字原文**的正当用途，逐条说明见
`report-r44c.md` §4。旧版本「`COUNT_CS=0`」是由删改引文获得的，已作废。

同命令去掉 `-CaseSensitive`，逐文件实测：

| 文件 | 命中行 | 内容 |
|---|---|---|
| `report-r41.md` | `72/84/106/144/166`（5 条） | `cover_pending`／`pendingSet` 等标识符 |
| `report-r44.md` | `15/24`（2 条） | 即上表两条正当引文（不新增命中） |
| `report-r44b.md` | `15/41/46/47/54`（5 条） | 本文件对本节扫描自身的命令、说明与本表引用 |

12 条没有一条是「本批交付状态」的第二个表述：`r41` 的 5 条是无关标识符，`r44` 的 2 条是改前原文引述，
`r44b` 的 5 条是对本节扫描的自我描述。r36 §5.4 判的「归因错 1 条」由此按实测更正。

## §4 改后文件实况（`Get-Item` 原样）

```text
report-r41.md  Length 13005  LastWriteTime 2026-11-22 20:18:20.145
report-r44.md  Length 4903   LastWriteTime 2026-11-22 21:03:13.747
```

`report-r41.md` 的 mtime 未变（20:18:20），与 r35 §6.1 记录一致——本轮未再编辑它，其内容已在 r44 轮完成统一。
`report-r44.md` 由 2022 B → 3819 B（r44b 轮）→ 4903 B（r44c 轮，补齐 §1 全量行＋恢复逐字原文），
结论行 `:3` 现为 `结论：B05_M5_FIX_J: DONE 1 / PARTIAL 0`（本文件不再有第二处结论）。

## §5 代码零改动（冻结哈希复核）

开工前实测（与 r35 §7.2 登记值比对后一致）：

```text
src/server/similarity/pair-store.js        9257F579A78F2344FFBFC516E928E78E43B6CF971D3DDE6735C268CC05075844
src/server/similarity/pairing.js           9C3602FE12C858A265D8934C76BF8362A15846F8FD8D183045B54920B300F3FD
src/server/similarity/executor.js          0B93CE509DE25CF0F0EF8EE99C5B356E44E951B6AAB18F9829F2223356F47591
src/server/similarity/repository.js        361EEC6122474CBA89BA30CB3CA5C9D82147A78D70BF4DB47851CED796BE36DF
src/web/waterfall/similarity-session.js    E9D72EA126826A3467D735EE822C6C9BAD9B5F9A16CB6639035271440DA47F0F
```

本轮只写 `artifacts/B05/m5/build/report-r44.md` 与 `report-r44b.md`，`src/`／`tests/` 未打开写句柄。
未跑 e2e／build／`npm test`／全量 `node --test`（本轮零代码改动，派单 §0.5 禁止）。

## §6 五项自证

1. **功能完整**：不改代码、不动 seq；本单义务是让证据链对同一事实只剩一种表述，已由 §2／§3 实测证明
   （扫描命中仅剩两条正当引文＋r41 七处同口径摘录）。代码面证据沿用 r41 §2
   （`683-pair-failure.test.js:41/60/77/85`），本单未削弱。
2. **模块化**：零代码改动，依赖方向、导出面、状态持有者均不变（§5 哈希一致）。
3. **禁止补丁套补丁**：未新增覆写或兼容层；做法是回填既有报告，不新建「r44-修正」第三份文件。
4. **禁止给不存在的东西加判定**：未新增校验、分支或工具；只用既有 `Select-String`／`Get-Item`／`Get-FileHash`。
5. **必须留下良好的修改空间**：整改记录与产物现在同一结论，改前快照显式标注「已消除」，后续接手不必在两份报告间做考古。

## 结论

结论：**B05_M5_FIX_J2: DONE 1 / PARTIAL 0**

> r47 追加（2026-11-23）：本文件 §2 引用的是 r45 **改前**的 `report-r41.md` 文本，整节按历史时点（r44b/r44c 轮）读取，不陈述现行值；现行交付状态唯一赋值点＝`artifacts/B05/evidence/receipts.md`「M5 缺口」节。
