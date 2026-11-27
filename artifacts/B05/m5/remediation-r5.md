# B05 M5 方案整改 r5

依据：`artifacts/B05/review-m5/B05M5-part01-first-r6.md`（`FAIL/2`，review 时点 PLAN_SHA=`a720c3abf0647a061b9169e847d3fde3857e7a4813710f8fe800d663834b13c8`）。
只改 `artifacts/B05/m5-plan.md`、新增 `artifacts/B05/m5/comparator-vectors.json`；未改 `legacy-similarity-spec.md`／`legacy-similarity-constants.json`。

## 1 阻断与改动落点

| 阻断 | r6 原文位置（旧行号） | 改后位置（现行号） | 依据 |
|---|---|---|---|
| F-01① 681 算法本体仍列为未交付、去向非 `@Bxx`、接入条件自指 | `§5.1:797`：「算法本体落码 / §7（已有规格）/ §2.1 comparePair 规格落码后注入」 | `§5.1:802`：681 行改为「**本批落码**：comparator.js＋CONSTANTS＋注入缝无缺省＋六项判据」；未交付缺口＝「无（本批落码）；真实封面字节整链执行归 685/686 的 @B06 段」；去向＝「本批 M5 施工」；接入条件＝「组合根注入 metricsOfPair／comparePair（显式、无缺省）」 | 算法本体（`metricsOfPair`／`decideDirect`／`decideAligned`／`comparePair`＋`CONSTANTS`）在本批施工落码；`§1:19` 同步改为「本批算法落码＋六项等价判据」，与 §5.1 同一交付事实 |
| F-01② 两套权威链（`:772`/`:892` 称权威＝§2.1，`:821` 称权威＝spec＋constants） | `:772`、`:892`、`:821` | `:777`、`:897`、`:826`（另 `§5.1:798`）统一为同一句：「规范／常量／判定顺序唯一权威＝`legacy-similarity-spec.md`＋`legacy-similarity-constants.json`；实现形态唯一落点＝§2.1 `comparePair` 段（`comparator.js`）；§7 只登记选择理由、不持规范」 | 规范与实现分开：spec／constants 只持规则，`comparator.js` 只持实现形态；§7 的选择理由不再是第二规范 |
| F-01③ §6:839 五条判据无 comparator 可跑、无改造前后输出对比 | `§6:839` 的「上述五条」 | 新增 `artifacts/B05/m5/comparator-vectors.json`（18 条）；`§6:844` 增 `::'681 旧实现输出对比'`；`§4:736` 增 JSON 职责行；`§2.1:139-145` 定 `metrics` 契约 | 向量覆盖 direct 五门成对、aligned 三门成对、串接与双未命中；期望值由 spec §3.1／§3.2＋constants 逐门推导，非新实现回填；测试逐条跑 `decideDirect`／`decideAligned`／`comparePair` 并与 `expected*` 比较 |
| S-01 `:258` 与 `:598`／`§6:841` 相反 | `:258`：「提供方未就位时 warmAdmitted 不装配、runPending 接缝随执行段 [待依赖 @B06]，建轮本身仍落 017」 | `:262` 整句改为：「提供方（coverProvider／comparePair）任一未就位时组合根不构造相似域（§2.4），故**不建轮、不写 017 相似轮行**、不存在 warmAdmitted／runPending 半装配态；就位后才建轮即预热（①warmAdmitted ②runPending）」 | 与 `§2.4:602`（未就位不构造 `SIM/EXEC→SIM/RUN`）及 `§6:846`（不构造 SIM/RUN、017 无相似轮行）同一构造条件；另删 `§6:846` 的「或 comparePair 未落码」死分支 |

## 2 F-01 三小项的具体改法

### 2.1 权威链单一化

同一句在四处逐字出现（§5.1 引入段也统一，避免第四种转述）：

> 规范／常量／判定顺序唯一权威＝`artifacts/B05/m5/legacy-similarity-spec.md`＋`artifacts/B05/m5/legacy-similarity-constants.json`；实现形态唯一落点＝§2.1 `comparePair` 段（`comparator.js`）；§7 只登记选择理由、不持规范

`rg -n "唯一权威＝§2\.1 \`comparePair\`"` 已 0 命中；`completeRound` 的「语义唯一权威＝§2.1」是另一对象，未改。

### 2.2 681 交付归位（partial→in 的依据）

- `§1:19`：681 归属列＝「交付（负向段＋注入缝＋规格复用契约＋本批算法落码：comparator.js＋CONSTANTS＋判定纯函数＋六项等价判据）；真实封面字节整链执行归 685/686 的 §B06 段」。
- `§5.1:802`：681 行「本批落码」，缺口＝「无（本批落码）」，去向＝「本批 M5 施工」，不再有自指接入条件。
- `§5.2:826`：`comparePair` 行改为「已闭合」，去向＝「本批 M5 施工（无缺口）」；保留「解码/重采样不承诺逐位相同、规则层等价仍承诺」边界，未扩成「不承诺规则等价」。
- **681-01 由 `partial` 变 `in` 的依据**：算法本体与 `CONSTANTS` 在本批 M5 交付，`§6:844` 有六项可运行判据（含 18 条向量对比）；真实封面字节的整链执行不属于 681 的规则层等价，归 685/686 的 `@B06` 段，故 683—686 仍为 `partial`，681 不再 partial。清单 §2 的判词由审核席按此事实更新。

### 2.3 旧实现输出对比

向量文件 `artifacts/B05/m5/comparator-vectors.json`：

- 18 条：direct 五门各 2 条（10）、aligned 三门各 2 条（6）、串接 1 条、双未命中 1 条。
- 每条字段：`id`、`metricsA`、`metricsB`、`expectedDirect`、`expectedAligned`、`expectedVerdict`、`gate`、`legacyRef`；`metricsA` 含 `varianceMin/phashDistance/dhashRate/correlation/colorDifference`，`metricsB` 含 `eligible/correlation/edgeDifference/colorDifference/coverage`。
- 期望推导（逐门）：
  - direct：`varianceMin>=100 && phashDistance<=10 && dhashRate<=0.20 && correlation>=0.94 && colorDifference<=0.12`
  - aligned：`varianceMin>=100 && eligible && correlation>=0.965 && edgeDifference<=0.18 && colorDifference<=0.08`
  - verdict：`direct OR aligned ? 'match' : 'no_match'`
- `legacyRef` 单行锚点取派单给定样例：direct `app/visual_matches.py:88`、aligned `app/aligned_similarity.py:62`；完整判定行段见 spec §provenance（`visual_matches.py:76-99`、`aligned_similarity.py:11-75`）。未在授权范围读取旧工程，故不把逐门结果细分到未登记行号。
- 文件头 `derivation` 明写「期望值由规格表逐门推导，非新实现输出回填」。

`§6:844` 的用例名与断言：`tests/unit/similarity/comparator.test.js::'681 旧实现输出对比'`——逐条读 JSON，组装 §2.1 `metrics`，跑 `decideDirect`／`decideAligned`／`comparePair`，三列判定逐条等于 `expected*`；不相等即 fail 并打印 `id`＋`legacyRef`。原五条判据保留，本条为第六项、不替代前五条。

## 3 S-01 的构造条件统一

- `:262`（原 `:258`）：未就位 → 不构造相似域 → 不建轮／不写 017／无半装配态；就位 → 建轮即预热（warmAdmitted＋runPending）。
- `:602`（原 `:598`）：comparePair 本批落码；与 coverProvider 任一缺失 → 不构造 `SIM/EXEC`、`pairs`、`warmAdmitted`、`createCrawlEngine`，不存在半装配 runner。
- `:846`（原 `§6:841`）：`coverProvider=null` 启动 → 不构造 `SIM/EXEC`／`SIM/RUN`／`pairs`／`createCrawlEngine`，GET 正常返回、017 无相似轮行。
- 另修 `:207`：删除「B06 未供货时 warmAdmitted 可缺省、startForSelection 跳过预热」的旧口径，改为「未供货时组合根不构造 runner；构造即要求 executor 与 warmAdmitted 均就位」。

## 4 自查命令与实际输出

### 4.1 权威链

```powershell
rg -n -o '规范／常量／判定顺序唯一权威＝[^；]+；实现形态唯一落点＝[^；]+；§7 只登记选择理由、不持规范' artifacts/B05/m5-plan.md
(Select-String -Path 'artifacts\B05\m5-plan.md' -Pattern '唯一权威＝§2\.1 `comparePair`' -AllMatches).Count
```

实际输出：

```text
777:规范／常量／判定顺序唯一权威＝`artifacts/B05/m5/legacy-similarity-spec.md`＋`artifacts/B05/m5/legacy-similarity-constants.json`；实现形态唯一落点＝§2.1 `comparePair` 段（`comparator.js`）；§7 只登记选择理由、不持规范
798:规范／常量／判定顺序唯一权威＝`artifacts/B05/m5/legacy-similarity-spec.md`＋`artifacts/B05/m5/legacy-similarity-constants.json`；实现形态唯一落点＝§2.1 `comparePair` 段（`comparator.js`）；§7 只登记选择理由、不持规范
826:规范／常量／判定顺序唯一权威＝`artifacts/B05/m5/legacy-similarity-spec.md`＋`artifacts/B05/m5/legacy-similarity-constants.json`；实现形态唯一落点＝§2.1 `comparePair` 段（`comparator.js`）；§7 只登记选择理由、不持规范
897:规范／常量／判定顺序唯一权威＝`artifacts/B05/m5/legacy-similarity-spec.md`＋`artifacts/B05/m5/legacy-similarity-constants.json`；实现形态唯一落点＝§2.1 `comparePair` 段（`comparator.js`）；§7 只登记选择理由、不持规范
0
```

### 4.2 258 口径

```powershell
(Select-String -Path 'artifacts\B05\m5-plan.md' -Pattern '仍落 017' -AllMatches).Count
rg -n -o '不建轮、不写 017 相似轮行[^。]*。' artifacts/B05/m5-plan.md
rg -n -o '[^。；]{0,24}半装配[^。；]{0,30}' artifacts/B05/m5-plan.md
```

实际输出：

```text
0
262:不建轮、不写 017 相似轮行**、不存在 `warmAdmitted`/`runPending` 半装配态；就位后才建轮即预热（①`warmAdmitted` ②`runPending`）。
207:4），不存在「runner 已建而预热可缺省」的半装配态
262:mAdmitted`/`runPending` 半装配态
602:不存在「必传 executor 却构造不出来」的半装配 runner
846:无相似轮行），进程不抛「必传 executor」半装配错误
```

四处「半装配」均为否定句；`:506`（admission 未供货不装配）、`:714`（foundation 不装配相似域）与本构造条件同向，不是相反表述。

### 4.3 向量条数与字段/期望完整性

```powershell
$j=Get-Content 'artifacts/B05/m5/comparator-vectors.json' -Raw -Encoding UTF8 | ConvertFrom-Json
$bad=@()
foreach($v in $j.vectors){
  foreach($k in 'id','metricsA','metricsB','expectedDirect','expectedAligned','expectedVerdict','gate','legacyRef'){ if(-not ($v.PSObject.Properties.Name -contains $k)){$bad+="$($v.id):$k"} }
  foreach($k in 'varianceMin','phashDistance','dhashRate','correlation','colorDifference'){ if(-not ($v.metricsA.PSObject.Properties.Name -contains $k)){$bad+="$($v.id):A:$k"} }
  foreach($k in 'eligible','correlation','edgeDifference','colorDifference','coverage'){ if(-not ($v.metricsB.PSObject.Properties.Name -contains $k)){$bad+="$($v.id):B:$k"} }
  $A=$v.metricsA; $B=$v.metricsB
  $d=($A.varianceMin -ge 100) -and ($A.phashDistance -le 10) -and ($A.dhashRate -le 0.2) -and ($A.correlation -ge 0.94) -and ($A.colorDifference -le 0.12)
  $a=($A.varianceMin -ge 100) -and $B.eligible -and ($B.correlation -ge 0.965) -and ($B.edgeDifference -le 0.18) -and ($B.colorDifference -le 0.08)
  $r=if($d -or $a){'match'}else{'no_match'}
  if($d -ne $v.expectedDirect -or $a -ne $v.expectedAligned -or $r -ne $v.expectedVerdict){$bad+=$v.id}
}
"COUNT=$($j.vectors.Count)"; "FIELD=$(if($bad.Count){'FAIL'}else{'PASS'})"; "EXPECTED=$(if($bad.Count){'FAIL'}else{'PASS'})"
```

实际输出：

```text
COUNT=18
FIELD=PASS
EXPECTED=PASS
```

## 5 五项判据逐条自证

1. **功能完整**：681 的算法本体本批落码（`§1:19`、`§5.1:802`、`§5.2:826`、`§6:844`）；18 条度量层向量覆盖 direct 五门成对、aligned 三门成对、串接与双未命中，期望值由 spec＋constants 推导；`§6:844` 给出可运行用例名。683—686 的真实封面字节执行段仍明确归 `@B06`，未预支。
2. **模块化**：`comparator.js` 一句职责＝「`metricsOfPair` 唯一解码/重采样，`decideDirect`／`decideAligned`／`comparePair` 纯度量层判定」；`metricsOfPair` 由 executor 显式注入、无缺省；无 `extends`、无新增全局状态、领域可脱离 UI 单测；预估 ≤8,000 B < 20 KB。
3. **禁止补丁套补丁**：规范/常量/判定顺序只由 spec＋constants 承载，实现只在 `comparator.js` 一处；向量 JSON 是测试数据，不是第二实现或兼容层；原五条判据保留，向量对比是第六项，不覆写前五条。
4. **禁止给不存在的东西加判定**：删除 `§6:846` 的「comparePair 未落码」不可达分支；`metricsOfPair`／`comparePair` 均有实际消费方（executor、comparePair 组合、单测）；未加零读者公开面、未加用户阈值入口或回退分支。
5. **修改空间**：度量形状只在 `§2.1:144-145` 定义一次，向量文件与 `§6:844` 均引用同一契约；权威句只有一处措辞、四处逐字复用；改动集中在 §1／§2.1／§4／§5.1／§5.2／§6 的相关行，未触碰规格与常量。

## 6 指纹

改后 `artifacts/B05/m5-plan.md` 正文（去末行及其前导 CRLF）实测：

```text
BODY_BYTES=296786
BODY_LINES=920
SHA256=9f306db0f9fdca86597a435ed8be07c6dbb0056ff91b782e7a90fc58cda80626
FILE_BYTES=296904（含末行与尾 CRLF）
```

末行自报与上列一致（见文件末行）；整文件字节与正文并列记录于本节，避免自指漂移。
