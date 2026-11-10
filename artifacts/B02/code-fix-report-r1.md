# B02 一审整改报告 r1

回应 `artifacts/B02/code-first-review.md` FAIL / 2 阻断（整改派单 r1）。判据＝项目最高要求五项原文（见整改单 §判据，此处不重抄）。

## §0 开工核验

| 项 | 结果 |
|---|---|
| 整改基线 | r0 交付态：`npm test` 515/515/0（自报）；一审实测存在 1 fail 抖动（refresh.test.js 594 用例） |
| 方案冻结件 | `construction-plan.md`＋三卷候选未编辑（本轮 `git status` 复核无改动；勘误走 `plan-errata-r1.md`） |
| 改动范围 | 仅整改单 §3 列的 6 个文件（见 §3 未改动声明）；产品代码语义零改动 |
| seq 70 归属复核 | `ledger/BATCH_PLAN.csv:71`＝`70,G-CAND-76,…,B07,matrix:M07`——确认 seq 70 不属 B02，未在 B02 账目新建该行；B02 fill.json 仍恰 75 行 |

## §1 阻断 1 逐条闭合（乙义务缺生产调用链＋报告/方案声明不实）

### 1.1 fill.json 9 行重判（判定分支 D（乙），status 均「未实现」不变）

每行：`loc` 改载实测代码落点（本轮逐一实测）；`ev` 追加跨批引用三列登记（源 seq｜目标 seq｜最终验收证据所在批）＋依赖点原文条款；**未现接任何生产调用链**。承接批依据＝消费规则原文条款在 `03_按模块检索当前规则` 与 `ledger/BATCH_PLAN.csv` 的归属（实测 seq 号）：

| seq | loc 代码落点（实测 `文件:行`） | 目标 seq（消费行） | 承接批 | 依赖点原文条款（摘） |
|---|---|---|---|---|
| 76 | `src/server/platform/priority.js:31` registerNewSource；`priority.js:49` assertPreservesBaseSubsequence；`priority.js:63` reorder | 514/515/516（G-CAND-535/536/537）、84（G-CAND-90） | B10 | 「设置→来源优先级…三个相互独立的排序区域」；「未来正式新增图源的启用开关与可配置来源优先级」 |
| 88 | `src/server/platform/adapters/registry.js:31` createAdapterRegistry；`registry.js:61` validateInstanceInput | 84、534（G-CAND-555） | B10 | 「未来正式新增图源的启用开关」 |
| 595 | `src/server/platform/priority.js:85` pick；`failure.js:50` isConfirmedDeletion；`works/availability.js:41` confirmSourceDeletion | 71（G-CAND-77） | B06 | 「正式原图下载必须按图片来源优先级P>Y>D及其可用性/永久失效判定执行……只有P经可靠确认永久下架/删除，才可按现行较低有效来源继续」 |
| 598 | `src/server/platform/failure.js:58` previewFallbackPermitted；`failure.js:38` outcomeFromResponse | 71（G-CAND-77） | B06 | 「GM76=C允许封面/高清预览临时回退……若P仅暂时不可访问，正式下载等待P恢复与合法重试」 |
| 604 | `src/server/platform/works/metadata.js:20` applyVisit | 6（G-CAND-06）、4（G-CAND-04 款6） | B05（触发面 B04 抓取再访问） | 「不取消作品既有标签展示、标签抓取与更新」；触发＝seq 604 plan (5)「更新只发生于正常抓取再次访问的时机」 |
| 609 | `src/server/platform/works/metadata.js:40` applyTagsFromVisit | 6 | B05 | 「不取消作品既有标签展示、标签抓取与更新，也不改变最高优先级来源Y＞D＞P只保留该来源有效标签的Locked规则」 |
| 610 | `src/server/platform/priority.js:15` orderFor；`priority.js:85` pick | 4（款6）、6 | B05 | 「仍遵守GM-310/311：对同一作品有效标签来源选择Y>D>P中最高优先级可用来源，不合并其他来源标签」 |
| 611 | `src/server/platform/works/metadata.js:11` createMetadata({priority}) | 4、6 | B05 | 同上（「…不合并其他来源标签」） |
| 613 | `src/server/platform/failure.js:50` isConfirmedDeletion；`works/metadata.js:20` applyVisit | 6 | B05（触发面 B04） | 「不改变最高优先级来源Y＞D＞P只保留该来源有效标签的Locked规则」；触发＝seq 613 plan (3)「只有该作品被后续正常抓取确实访问时」 |

判定依据（每行同款）：本条义务为乙支（正向行为），代码已交付但对应函数在 `src/server` 内 0 生产 import（一审点名、主控复跑成立），待依赖三条件 (b) 不成立 → 维持「未实现」。

### 1.2 fill.json 计数闭合（可复算）

- 仍 75 行；状态分布 70「未实现」＋5「不涉及」（9 行 status 原本就是「未实现」，未改状态）。
- 实数：**N=9（三列登记）＋M=47（已实现，含 7 条部分缺链：65/603/608/1036/1090/1091/1094——按整改单口径只重判 9 条，7 条不改）＋14（移交 B05-03）＋5（不涉及）＝75**。
- 复算命令与输出：

```
$ node -e "const f=require('./artifacts/B02/fill.json');const k=Object.keys(f.rows);
> const N=k.filter(x=>(f.rows[x].ev||'').includes('r1 一审整改（2026-11-09）判定分支 D（乙）')).length;
> const MV=k.filter(x=>((f.rows[x].loc||'')+(f.rows[x].ev||'')).includes('B05-03')).length;
> const NI=k.filter(x=>f.rows[x].status==='不涉及').length;
> console.log('N=',N,'移交=',MV,'不涉及=',NI,'M=',75-N-MV-NI);"
N= 9 移交= 14 不涉及= 5 M= 47
```

### 1.3 报告更正

`construction-report.md` §10 第 1 项改按实数（N=9/M=47/移交14/不涉及5＋复算命令），并显式声明初版「56 实现逐条落地」表述不实；§12 新增 r1 整改补记。

### 1.4 方案勘误（不改冻结件）

新建 `artifacts/B02/plan-errata-r1.md`，10 项登记（方案位置｜原表述｜实际｜证据）：
- 卷一 §1.1「调用方」列：priority / registry / availability / metadata 4 行整体不实（生产 import 均 0，r2 复测口径 `grep -rn "import … from '<路径><模块>.js'"`）；failure / network-health 2 行经 r2 符号级复测为**部分不实**——failure.js 有 6 个生产 import 方（outcomeFromResponse 有消费；isConfirmedDeletion/classifyOutcome/previewFallbackPermitted 无全链消费方）、network-health.js 有 1 个（isLineFault→port-pool.js:30），触发面缺口结论不变（详见 `plan-errata-r1.md` #2/#6 与 `code-fix-report-r2.md` §1）；adapters 行路径不实（生产链经 `main.js` platformClient 直连，不经 registry；konachan 无生产调用方与 K 未验收语义一致）。
- 卷三 §9.3「56 已实现」计数不实（r1 实数见 §1.2；「595/598/610/611/613 P 侧证据」句的证据形态成立但只证事实层，不构成生产链）。
- 卷三 §7 接缝表补两处三列登记：metadata 写路径（604/609/613：触发面 B04 正常抓取再访问＋取用面 B05 seq 6/4）、availability 消费面（595/598/608：触发与选源 B06 seq 71）。

### 1.5 rule-table.md 重生成

`node tools/export-batch-table.mjs B02` → 「B02：75 条，已判定 75，未判定 0」；`grep -c "r1 一审整改" artifacts/B02/rule-table.md` → 9；`node tools/verify-batch-table.mjs B02` → PASS BATCH-TABLE B02。

## §2 阻断 2 闭合（gate 不可稳定复现）

### 2.1 修复

`tests/integration/platform/refresh.test.js:148` 固定 `await new Promise((r) => setTimeout(r, 30))` 替换为条件等待（refresh.test.js:148—157，本轮实测行号）：轮询 `backfillSummary !== null`，上限 2s，超时 `assert.fail('onBound 异步链 2s 内未收口：backfillSummary 未落定（boundDetail=…）')`——明确报错、无静默兜底、未加大 sleep、未用重试掩盖。单文件复跑 8/8 pass。

### 2.2 同域 sleep 扫描（全部 `setTimeout(` 实测语境）

| 位置 | 语境 | 处置 |
|---|---|---|
| refresh.test.js:53、row13-cross-source.test.js:158—163、accounts.test.js:8—16、sessions.test.js:10—16 | 均在条件轮询辅助函数内（loginAndWait 200 次上限、waitFor(cond)）——已是条件等待 | 不改 |
| sessions.test.js:50、:56 | 否定断言观察窗：mismatch/nologin 模式流程**永不 settle**（留在 awaiting），无可轮询的完成标志；断言「不激活」由语义保证 | 非同型，不改 |
| port-pool.test.js（unit 10 处、integration :114/:209） | 「未发生」否定断言（等待一小段证 resolved=false） | 非同型，不改 |
| refresh.test.js:148（原） | 等 onBound 异步链收口——**唯一同型** | 已修（§2.1） |

### 2.3 三连全量原始末行（本轮实跑）

```
run1 exit=0  → tests 515 / pass 515 / fail 0 / cancelled 0 / skipped 0
run2 exit=0  → tests 515 / pass 515 / fail 0 / cancelled 0 / skipped 0
run3 exit=0  → tests 515 / pass 515 / fail 0 / cancelled 0 / skipped 0
```

## §3 未改动声明

- **产品代码零改动**：`src/server/**`、`src/web/**` 本轮未触碰（阻断 1 明令不许补接线，阻断 2 只动测试）。
- **冻结件未编辑**：`artifacts/B02/construction-plan.md`、`artifacts/B02/candidates/*`（哈希仍 `b5069e95` 口径，未重算前不作声明；文件 mtime 未变）。
- **未触碰**：`artifacts/B03/fill.json`、`artifacts/acceptance/`、`ledger/`、`src/server/attribution/review.js`、`src/web/review/*`。
- 本轮实际改动文件（6）：`tests/integration/platform/refresh.test.js`、`artifacts/B02/fill.json`、`artifacts/B02/construction-report.md`、`artifacts/B02/plan-errata-r1.md`（新建）、`artifacts/B02/rule-table.md`（工具重生成）、`artifacts/B02/code-fix-report-r1.md`（新建）。

## §4 五项表态（逐条自证第 2—5 项）

1. **功能完整**：75 条无缺号（fill.json 仍 75 行；seq 70 经 BATCH_PLAN.csv:71 实测确认归 B07，未新建行）；9 条乙支如实降格「未实现」＋三列登记，不以好看状态换判据；报告实数可复算（§1.2）。
2. **模块化**：本轮零产品代码改动，域分层不动；三列登记把消费面指向承接批，依赖方向仍单向。
3. **禁止补丁套补丁**：未新建任何装修补丁文件（勘误件是登记不是代码）；9 行判定落回 fill.json 既有行的既有列（loc/ev），未加旁路列或兼容字段。
4. **禁止给不存在的东西加判定、校验**：未现接生产调用链（消费批未建，接了即假调用）；测试修复是换条件等待而非加超时重试兜底。
5. **必须留下良好的修改空间**：9 行登记格式统一（同款 ev 标记可 grep 计数）；承接批与依赖点原文条款写明，后续批接链时按登记即可定位，无需重查。

## §5 未决

1. 本轮属内容层变更（fill.json 判定字段＋报告），按流程**回一审重审**（同一任务同一一审会话续办）。
2. 7 条部分缺链（65/603/608/1036/1090/1091/1094）按整改单口径未改动；其乙支缺口随承接批（B04/B05/B06/B10）验收，若一审认为也需三列登记，r2 补落。
3. fill.json 全表回填（47 条已实现的 loc/ev/status 回填）按方案 §9.3 流程随收口进行，不在本轮范围。

## §6 r2 整改记录（2026-11-09，`code-first-review-r2.md`）

一审 r2 阻断（文档级）：本报告 §1.4 与 `plan-errata-r1.md` #2/#6 的 import 实测有误——`grep -rln` 口径漏了同级相对路径（`./x`），据此外推出反事实结论。更正如下（完整前后对照与证据命令见 `code-fix-report-r2.md` §1）：

- failure.js：**0 生产 import → 有 6 个生产 import 方**（danbooru.js:6、pixiv.js:12、registry.js:13、yandere.js:9、network-health.js:12、availability.js:8）。符号级：`outcomeFromResponse` 有生产消费方（4 适配器＋network-health）；`isConfirmedDeletion`/`classifyOutcome` 唯一 import 方 availability.js 自身无调用链、`previewFallbackPermitted` 无生产调用方——分类谓词生产触发面仍在承接批，595/598 缺口结论不变。
- network-health.js：**0 生产 import → 有 1 个**（port-pool.js:30 `isLineFault`，消费点 port-pool.js:232/280）——1094 的分类件链成立；「验证切换/安全回退」两件仍无生产调用链，S06 缺口结论收窄但不变。
- 同日复测顺带发现并更正 `plan-errata-r1.md` #1 行内「adapters 与 refresh 均 import priority」句：`grep -rn "import …priority\.js" src/server` → 0 命中，该句与同格「0 生产 import」自相矛盾，已按实测更正（r1 未点名，主动闭合）。
- §5 未决第 2 条已按一审 r2 裁决执行：7 条部分缺链三列登记落 `fill.json`（见 `code-fix-report-r2.md` §2）。
