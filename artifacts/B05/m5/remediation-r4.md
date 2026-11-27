# B05 M5 施工方案 整改 r4

**范围**：`artifacts/B05/m5-plan.md`（原地改，不新增章节）＋本报告。
**依据**：`artifacts/B05/m5/legacy-similarity-spec.md`、`artifacts/B05/m5/legacy-similarity-constants.json`（主控依用户 2026-11-19 授权从旧工程只读提取；只含定义/常量/判定顺序）；`artifacts/B05/review-m5/B05M5-part01-first-r5.md`（FAIL/3）；`artifacts/B05/review-m5/B05M5-part01-second-r4.md`（本轮只承接与 r5 重合的 3 条阻断）。
**结论**：F-01 / S-01 / S-02 三条阻断全部闭合。改后自报指纹：`M5_PLAN: PASS-READY bytes=292827 lines=915 sha256=74105739d8314be09a72b545ef170e5b23cce0b56fd70dc5b2abf9d725aea398`；整文件 292945 B / `a720c3ab…4b13c8`。相对改前 288760 B 增长 1.45%（<10%）。

## 1. 阻断 1 · F-01：GM-085「沿用现有算法」落到规格

**改法**：删除加权评分体系，整段改写为规格文件的 direct／aligned 级联 AND 门。删除项：`WEIGHTS`、`MATCH_SCORE`、`1−Σ(W_i×d_i)`、四类差异 `phashDistance`／`coverageDelta`／`qualityDelta`／`aspectDelta`、`0.35`、`composeScore`、`64 位`、`imghash`、「不承诺与任何旧工程算法等价」整体否定句——全文 0 残留（§4）。

### 1.1 落点对照（改前 → 改后）

| # | 改前位置 | 改后位置 | 改法 | 依据 |
|---|---|---|---|---|
| 1 | `m5-plan.md:137—147`（等价边界整段、`partial` 判据） | `:126—147`（22 行整段重写，行数不变） | 删除加权评分与「不承诺等价」；写入指纹五事实、direct 五门、aligned 十步、`'match'`／`'no_match'` 语义、解码失败类型化错误、规格 §5 五条等价判据、边界说明（只对解码/重采样不承诺逐位相同，规则层等价即满足 GM-085） | spec §1—§3、§5 末注 |
| 2 | `:19`（§1 681 行） | `:19` | 「算法组成＝四差异…权重/匹配分固定常量」→「规格复用：direct／aligned 级联 AND 门与固定阈值常量；pHash 是四道门之一、非唯一判据」 | spec §1、§3 |
| 3 | `:598`（§2.4 未就位条件） | `:598` | 「四差异组合／权重、匹配分」→「规格复用／级联阈值常量」 | spec §3 |
| 4 | `:686`（§4 comparator 一句职责） | `:686` | 改为「按规格复用 direct／aligned 级联 AND 门（导出 `CONSTANTS`／`decideDirect`／`decideAligned`／`comparePair`）」 | spec §5.1 |
| 5 | `:731`（§4 comparator.test.js） | `:731` | 改为「`decideDirect`／`decideAligned` 逐门阈值内/外、指纹确定性摘要、无用户阈值入口」 | spec §5.2／§5.3 |
| 6 | `:732`（§4 fixtures.json） | `:732` | 降为「可选补充回归」；规则层判据＝§6 681 五条 | spec §5 |
| 7 | —（spec §5.1 命名） | `:733`（新增行） | 新增 `tests/unit/similarity/comparator.constants.test.js` 的一句职责：`CONSTANTS` 与常量 JSON 逐键严格相等 | spec §5.1 |
| 8 | `:771`（§5 依赖表） | `:772` | 改为「`SIM/CMP` 规格复用；已有规格（用户 2026-11-19 授权旧工程只读）」 | spec provenance |
| 9 | `:792`（§5.1 引言） | `:793` | 「四差异组合、pHash 只是其中一项、权重/匹配分」→「规格复用（direct／aligned 级联 AND 门与固定阈值常量；pHash 只是四道门之一）」 | spec §1 |
| 10 | `:796`（§5.1 681 行） | `:797` | 本批交付改「规格复用契约＋注入缝无缺省＋五条等价判据」；去向改「§7（已有规格）」 | spec §5 |
| 11 | `:820`（§5.2 缺口表） | `:821` | 「已闭合：四差异组合；不承诺与旧算法等价」→「已有规格：权威＝spec＋constants；判据＝§6 681 五条；数值层不承诺逐位相同」 | spec §5 |
| 12 | `:838`（§6 681 断言） | `:839` | 断言改为五条：常量逐键、逐门阈值内/外（`ph=10/11`、`dh=0.20/0.201`、`corr=0.94/0.9399`、`color=0.12/0.1201`、`corr=0.965/0.9649`、`edge=0.18/0.1801`、`color=0.08/0.0801`）、固定 PNG 指纹冻结摘要、`rg "threshold|阈值"` 0 命中、跨画师负向；fixtures 只作补充 | spec §5.1—§5.5 |
| 13 | `:891`（§7 [选择] 比较算法实现） | `:892` | 行首改为「＝规格复用」；写明 provenance（用户 2026-11-19 授权读取旧工程，只取定义与常量，不复制代码、不迁入文件）；阈值全部为模块内固定字面常量 | spec provenance、§1 |
| 14 | `:900`（§8 第 4 项） | `:901` | 「比较权重/匹配分」→「级联阈值常量…`CONSTANTS` 与常量 JSON 逐键相等」 | spec §5.1 |
| 15 | `:906`（自检第 2 问） | `:907` | 「四差异组合…权重与匹配分为固定常量」→「规格复用（级联 AND 门与固定阈值常量）」 | spec §1 |

依据的规格行号索引（表中 `spec §x` 即指下列行段）：`spec:1—9`＝授权与 provenance；`spec:16—29`＝§2 指纹五事实；`spec:30—58`＝§3 判定顺序与阈值（§3.1 direct、§3.2 aligned）；`spec:64—70`＝§5 五条机器可核等价判据。

### 1.2 规格复用的规则层摘要（与 §2.1 一致）

- 指纹（32×32 归一化域）：`pixels`＝灰度 32×32（LANCZOS）1024 值；`variance`＝总体方差；`phash`＝8×8 DCT 去直流后 63 个系数、按 `sorted(coeff[1:])[31]` 二值化的 **63 位**；`dhash`＝灰度 17×16（LANCZOS）逐行 `left>right` 的 256 位；`colors`＝RGB 16×16 的 768 字节。
- `direct`：任一侧 `variance<100` → `ph≤10` → `dh=bits/256≤0.20` → `corr≥0.94` → `color≤0.12`。
- `aligned`（direct 未命中才走、双向）：19 窗口（28/30/32 × 偏移笛卡尔积）、每向取前 2、描述子距离 `≤62`、初值 `corr≥0.75`、细化 `(1,2)→(0.5,1)→(0.25,1)`、`corr≥0.965`、`edge≤0.18`、`color≤0.08`，命中产出 `coverage=(s/32)^2`。
- `comparePair`：direct 或 aligned 任一命中＝`'match'`，否则 `'no_match'`；解码失败仍抛类型化确定性错误。
- 边界：解码/重采样（sharp vs 旧 PIL LANCZOS）不承诺逐位相同；规则层（阶段/常量/比较方向/判定顺序/作用域）等价即满足 GM-085。

## 2. 阻断 2 · S-01：683「进入即启动」在 M5 状态的生产路径

取派单推荐 **a**：683 状态 `partial`，①装配契约可运行，②生产建轮 `[待依赖 @B06]`。

| 位置（改后） | 改法 | 依据 |
|---|---|---|
| `:21`（§1 683 行） | 归属改 `partial`：本批＝接口签名＋装配契约＋测试替身证据（未就位时组合根不构造相似域，可运行）；生产路径（coverProvider 就位后首次 GET 建轮与逐对检索）`[待依赖 @B06]` | 派单 §阻断 2-a |
| `:677`（§3 表后收束句） | 并入「seq 交付状态唯一载体＝§1 归属表（683=`partial`…两段验收见 §6 第 683 行），本表不另持 seq 交付状态」。说明：现文 §3 是状态持有者登记表，无 seq 行；683 的 seq 状态唯一载体是 §1，故未另造第二行，只加交叉指向 | 派单「§3 683 行」意图（避免两处表示，最高要求 5） |
| `:598`（§2.4） | 补「runner 的 `executor` 必传契约不变——未就位时组合根不构造 `SIM/EXEC→SIM/RUN`，因而不存在必传 executor 却构造不出来的半装配 runner；683 因此为 `partial`」 | 派单 §阻断 2 |
| `:203`／`:210`（§2.1） | `warmAdmitted` 可缺省但「runner 仍须在 `SIM/EXEC` 就位后由组合根构造（`executor` 必传、无缺省）；未就位时根本不构造本 runner」；`executor` 行同步标注必传、无缺省 | 派单 §阻断 2 |
| `:798`（§5.1 683 行） | 本批交付改「装配契约＋未就位不构造相似域（§6 683①）；首次 GET 建轮路径 `[待依赖 @B06]`（§6 683②）」 | 派单 §阻断 2-a |
| `:841`（§6 683 行） | 拆两段：①`'683 未就位不构造相似域'`（`coverProvider=null`／`comparePair` 未落码 → 不构造 `SIM/EXEC`／`SIM/RUN`／`pairs`／`createCrawlEngine`，GET 正常、017 无相似轮行、不抛半装配错误；可运行、本批）；②`[待依赖 @B06]`（coverProvider 就位后首次 GET 建 running 轮，余下子例同属此段） | 派单 §阻断 2-a |

四处措辞统一指向同一构造条件：**`SIM/EXEC` 就位才构造 `SIM/RUN`；`coverProvider`/`comparePair` 任一缺席则组合根不构造相似域与 engine**。

## 3. 阻断 3 · S-02：`view.js` 不再向 runner 供序

| 位置 | 改法 | 依据 |
|---|---|---|
| `:713`（§4 view 行） | 删除「并为 runner 供权威全序」；改为「权威全序只由 `WF/ORDER:orderKeys` 提供（§2.1／§2.5），view 不向 runner 提供排序键、runner 不 import view」 | 派单 §阻断 3；`§2.1:112/:120`、`§2.4:527` 既有单向契约 |

残留扫描：`供序|供权威全序|view→runner` 全文 0 命中（§4）。

## 4. 自查命令与实际输出（原样）

```text
PS> rg -n "WEIGHTS|MATCH_SCORE|四差异|qualityDelta|aspectDelta|coverageDelta|64 位|权重" artifacts/B05/m5-plan.md
（无输出）
PS> echo $LASTEXITCODE
1

PS> rg -n "供序|供权威全序|view→runner|composeScore|0\.35|1−Σ|imghash|不承诺与任何旧工程" artifacts/B05/m5-plan.md
（无输出）
PS> echo $LASTEXITCODE
1

PS> node -e "... 按指纹口径重算 ..."
FILE bytes=292945 sha=a720c3abf0647a061b9169e847d3fde3857e7a4813710f8fe800d663834b13c8
BODY bytes=292827 lines=915 sha=74105739d8314be09a72b545ef170e5b23cce0b56fd70dc5b2abf9d725aea398
REC M5_PLAN: PASS-READY bytes=292827 lines=915 sha256=74105739d8314be09a72b545ef170e5b23cce0b56fd70dc5b2abf9d725aea398
```

`rg` 的退出码 1＝无匹配，即 0 命中。指纹口径沿用文件末段定义：正文＝到末行前导 `CRLF` 之前，末行自报正文的 bytes／lines／sha256，两者逐字一致。

## 5. 行号与体量

- §2.1 改写段保持原 22 行（`:126—147`），故 `:126—147` 之后、§4 之前的行号与整改前一致（`:598`、`:677` 等仍原位）。
- §4 新增 `:733` 一行（常量单测文件），导致 §4 之后整体 +1（原 `:771`→`:772`、`:838`→`:839`、`:891`→`:892`、`:900`→`:901`、`:906`→`:907`）。本报告同时给改前/改后行号，便于逐行核对。
- 体量：整文件 288760 B → 292945 B（+1.45%）；正文 292827 B / 915 行。

## 6. 未改动与未执行

- 未改动 `artifacts/B05/m5/legacy-similarity-spec.md` 与 `legacy-similarity-constants.json`（只读依据，无异议）。
- 除 `artifacts/B05/m5-plan.md` 与本文件外，未写其它路径；未跑构建、测试、提交。

## 7. 五项自证

1. 功能完整：F-01／S-01／S-02 三条阻断逐条落到 §2.1、§2.4、§3、§4、§5.1、§6、§7、§8 的具名位置，验收断言给出用例名与命令；683 的未交付生产路径明确标 `[待依赖 @B06]`，不预支交付；30 个 seq 的归属表未删行、未改义务指针。
2. 模块化：排序事实单点＝`WF/ORDER:orderKeys`，view 不再向 runner 供排序键、runner 不 import view；比较器规则单点＝规格文件＋§2.1 一段；未新增 `extends`、未新增未登记的可变状态持有者（§3 仍只登记原持有者），新增测试文件在 §4 各有一句职责。
3. 禁止补丁套补丁：旧加权评分体系整段删除，不是旁路保留或兼容层；同一业务规则（相似判定）只保留一份权威实现（规格复用），§2.1 是唯一落点，其余为指针。
4. 禁止给不存在的东西加判定：删除无授权的权重/匹配分与 `64 位` 表述；`CONSTANTS`／`decideDirect`／`decideAligned` 均有具名消费方（`comparePair` 与 §6 单测）；未新增无调用方的公开面或不可达分支。
5. 必须留下良好的修改空间：规则与常量集中在 `legacy-similarity-spec.md`／`.json` 与 §2.1 一段；§6 判据只在一处展开，其余章节引用同一指针；本次改动不改动 §2.1 以外的契约语义，单项修改不牵动多域。
