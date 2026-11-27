# B05 M5 方案 · 一审增量 r7

审对象：`artifacts/B05/m5-plan.md`（一审 r6 PASS 后经二审增量 r6 FAIL/2、整改 r7）。实测整文件 **87883 B／610 行／SHA-256 `c164adb415643a8a2354410ddc29414c250b5f4bfdb1e3352487f64d8addd7e0`**，与派单及整改说明末行一致；末行前正文（含前导换行）按同口径独立重算 **87769 B／609 行／SHA-256 `3de1eee765d7c03859195f34d02fdcb3dc9a519953a55a1d071825fed16775cc`**，与 `:610` 自报逐字节吻合。判法＝`m5-plan-second-review-r6.md` §F2／§F3 及观察 O1—O3；整改说明＝`m5-plan-remediation-r7.md`；义务原文＝`D:/tmp/b05-m5-obligations.md`（本轮复读机检头：EXPECTED=30／EXTRACTED=30／MISSING=0／SEGMENTS_TOTAL=62）。本轮只判 F2/F3 闭合、O1—O3 随改、结构项全量、增量四项与新增五项违反；未动节不重审，只审方案、不跑构建/测试/提交、不改方案。

## §总判

**PASS/2**。二审 r6 两项阻断按核法闭合：F2——轮身份源从「最新未 settle 轮」可变查询改为**该画师已发布页事实的所属轮**（`latestPublishedRoundForArtist`，身份随 `crawl_work.round_id` 持久、轮关闭不消失、不回退残留轮），在二审原事件顺序下从真实 GET 得到 C2、S1 仍 running、S2 在自身身份完成、重启同态，且 C2 未 settle 负向／C1/C2 均结束／交错恢复三覆盖齐备，明写不用恒定身份替身；F3——轮身份、settled 消费、扩员供给三者**同以 `(round_id, artist_id)` 既有事实为界**（画师维度只读导出 M5 追加、全轮计数只归 `closeIfIdle` 生命周期职责），真实同轮双画师断言三面（成员/计数/比较器）＋四变体齐备、明写不用预筛替身。O1—O3 全部落实。结构项按最高要求原文全量核通过。两条观察均不阻断：「最新登记行」排序键未点名（O1）、687/688 行未点名画师维度口径（O2）。

## §F2 四条逐条复核

| 核法 | 判定 | 闭合核据（候选行号＋现行代码事实） |
|---|---|---|
| ① 所属轮身份显式传到建轮与完成读方 | 通过 | 身份定义：`relatedRoundOf(artistId) -> crawlRoundId | null`＝该画师已发布页事实（`crawl_work` 既有 `artist_id`＋`release_state='released'/'partial_released'`＋`round_id`）**最新登记行所属抓取轮**；「身份随页事实持久——所属轮 settle/关闭后仍可取得，不回退其它残留轮；该画师无任何已发布页 → null」（`:148-152`）。建轮读方：`startForSelection` 每画师先取 `relatedRoundOf` 当前身份，按「同一画师＋同一相关轮身份」判幂等，冻结进 `relatedRoundId`（`:164-167`）；完成读方：`roundSettledOf({ artistId, 建轮冻结的相关轮身份 })`（`:180-181`）；恢复读方：冻结成员/全序/相关轮身份取 017 快照（`:170-172`）。三面同一协议，身份不再由轮状态反推 |
| ② 原事件顺序下从真实 GET 得到 C2 | 通过 | 逐事件走查（`:551` ③ 与 §2.1 协议）：GET 建 S1——A 的页 a 登记 `crawl_work(artist_id=A, round_id=C1, release_state=released)` → `latestPublishedRoundForArtist(A)`＝C1 → 建 S1 冻结 C1；C1 留 failed_retryable／待发布残留；合法新轮 C2 依 638 分派独立检索、发布 b（登记行 `round_id=C2`）、settle/关闭；**之后再 GET**：`latestPublishedRoundForArtist(A)` 只读 `crawl_work` 事实返回 **C2**（b 是 A 最新登记行；「不回退 C1、不因 C2 已关闭而消失」，`:551`）→ 现有 running 中 S1 绑 C1≠C2 → 幂等键不命中 → **新建 S2 冻结 C2**。S1 仍 running、不被迁移、不被误称完成；S2 在自身身份上等待/完成（C2 已 settle → 扩员 `releasedPagesOfRound({crawlRoundId:C2, artistId:A})` → 完成）。真实代码支撑：`crawl_work` 画师/轮/状态维度为 010 既有事实（二审 r6 已核 `crawl/startup.js:11—17` 单轮多画师、画师维度在 `crawl_task`/`crawl_work`；`crawl/gates.js:58—68` 允许旧轮仅余残留时新作品独立分派；`crawl/rounds.js:42—50` 关轮只写轮状态、不删 `crawl_work` 事实行）——查询契约在该输入下可得 C2，非替身凑绿 |
| ③ 负向／双轮结束／交错恢复覆盖 | 通过 | 全部落 `:551` ③：「C2 尚未 settle 的变体：提前 GET 仍得 S2→C2 并等待 C2（不发 complete，负向）」；「C1/C2 均结束变体：S1、S2 各自在自身身份完成，再 GET 建新轮绑 C2（页对全复用、无第二条重排链）」；「重启后交错恢复同态（S1 绑 C1、S2 绑 C2 各按 017 冻结身份恢复与完成，§6 687 恢复链）」。明写「`roundSettledOf` 用真实供货链，不恒 true、不手动重建成员夹具，**不用恒定返回 C2 的身份替身**」 |
| ④ 无第二份轮权威／兼容映射 | 通过 | 身份＝`crawl_work.round_id` 既有事实本身，017 只存冻结引用（§3 `:422` 已登记持有者）；rg 全文无「映射缓存／兼容映射」安排；`latestPublishedRoundForArtist` 落在 `crawl/repository.js` 既有职责文件、M5 只追加只读导出（`:89-90`、`:460`、`:501`、`:585` 供货行），不改既有写路径与状态机；§8 自检「相关轮身份＝建轮冻结的 crawl 轮 id（B04 既有事实，无第二份轮权威）」（`:604`） |

## §F3 逐条复核

| 核法 | 判定 | 闭合核据 |
|---|---|---|
| ① 画师维度显式定义、三面同范围 | 通过 | §5 供货行明写「轮身份、settled 消费、扩员供给三者同以（round_id, artist_id）既有事实为界」（`:485`）：①轮身份＝`latestPublishedRoundForArtist`（按 artist_id 查，`:148-152`）；②`roundSettledOf`＝「该画师」未定任务为零（M5 追加 `roundHasUnsettledTasksForArtist(roundId, artistId)`，按 `crawl_task.artist_id` 过滤）且「该画师」candidate/gate_pending 残留为零（M5 追加 `countPendingWorksForArtist(roundId, artistId)`，按 `crawl_work.artist_id` 过滤），并明写「抓取轮整体计数（全轮）只属 B04 closeIfIdle 轮次生命周期职责（全部画师终态才关轮），不得作为该画师的完成输入」（`:153-162`）；③`releasedPagesOfRound({ crawlRoundId, artistId })` 签名增 artistId、行级按 `crawl_work.artist_id` 过滤——「共享扫描轮中其它画师的页不进入供给（GM-015 同画师隔离，与 roundSettledOf 的画师维度计数同以 (round_id, artist_id) 既有事实为界）」（`:232-236`）；扩员调用带 artistId（`:184-185`）。同一协议贯通 `admittedPagesOf`——「行级按 crawl_work.artist_id 过滤……admission 的必要页对不含跨画师页对」（`:229-231`） |
| ② 同轮双画师断言真实、不用预筛替身 | 通过 | §6 684 ⑥ `'684 共享轮按画师隔离'`（`:551`）：「真实同轮双画师，供货链与过滤用真实域事实 `crawl_work.artist_id`／`crawl_task.artist_id`，**不以预先按 A 筛好的供给替身回避**」——抓取轮 R 同含 A 的 a 与 B 的 b：计数面「B 仍有 failed_retryable／candidate 残留时不阻断 A 的完成判据（只计 A 在 R 的自身范围，不把全轮计数当 A 的完成）」；成员面「A 的 `listRoundPages`／planPairs 页对键／`listClusters` 绝不含 b」；比较器面「比较器从未收到 a×b，B 对称（b 的相似轮不含 a）」；admission peer 集合同过滤；四变体「一个画师失败、两者全部成功、`partial_released`、重启扩员」齐备。派单指定的全部断言点逐字覆盖 |
| ③ 无第二状态机／补丁簇层 | 通过 | 过滤＝既有 `artist_id` 事实的行级条件，M5 只追加画师维度只读导出（`:460`、`:501`、`:585`——「B04 事实已交付；画师维度只读导出为 M5 追加（非 B04 既有）」如实标注）；扩员仍只写 017 页行、`ensureRoundPages` 单一实现（`:55-58`）；`completeRound` 单点（`:193`）；无补丁簇层、无第二份发布/抓取终态（`:194-195`） |

## §二审 O1—O3 随改核验

- **O1（§1 三处指针滞后）→已落实**：`:23`（685）cards 源改「由 `SIM/RUN:listRoundPages` 注入，含扩员增量」；`:25`（687）补「相关轮 settle 后沿同一扩展协议补齐最终成员」；`:26`（688）补「reordered 按最终成员已落账簇计算」。与权威契约 `:176/:172/:189-191` 一致。
- **O2（逐组落账与完成构簇时点）→已落实（统一为一处协议）**：逐组＝每对落账后按 `SIM/CLUS:buildClusters` 同一规则检查端点所属簇，「新成形簇经 saveCluster 落账（既有簇不重写）并即发一次 similarity-group（载荷 clusterId，GM-301 逐组实时更新）」（`:177-179`）；完成＝「以已落账簇为最终簇权威（listClusters；扩员期新簇已在逐组路径经同一 saveCluster 落账——完成时不重跑 buildClusters、不重写簇行）→ orderChanged → completeRound」（`:189-190`）；§3 生命周期格同步「簇随每个新簇实时落账（逐组路径唯一写点，完成时只读已落账簇、不重写）」（`:423`）。同一构簇规则、同一持久权威（similarity_cluster）、view 在 running 期仍读上一完成轮簇；无第二簇层、不删 GM-301 逐组更新。
- **O3（crawl/repository.js 20 KB 预拆）→已落实（施工前归属明确）**：§4 `crawl/repository.js` 职责行给出拆分归属——实测 19819 B、余 181 B，「施工前按功能边界把 port_observation 段（:263—345，约 6 KB）同批拆至 `port-observation-repository.js`（同 `task-event-repository` 组合模式，原导出面不变），拆分与追加同批完成、各文件 ≤20000 B、不事后拆」（`:460`）；新增拆出文件职责行「215—247 端口观测行……唯一读写面，组合进主仓库读面，不持产品逻辑」（`:461`）；近限文件段同步（`:491`）；§5 内部顺序第 1 步同步拆分＋追加（`:497`，残留旧名 `latestUnsettledRoundForArtist` 已改正——rg 0 命中）。本轮实测 `src/server/crawl/repository.js` 19819 B 与方案记载一致。

## §结构项全量核（按最高要求原文）

- **依赖接口不依赖实现**：runner 消费面全部经具名注入（`:144` 九参），「runner 不 import WF/REPO、WF/VIEW，不读 waterfall/work 内部表」（`:94`）；crawl 事实只经三个 M5 追加只读导出＋组合根组装（`:89-92`、`:585`），无内部路径深引用、无内部字段读写；画师维度以显式签名参数（artistId 入参、行级过滤）表达，不靠消费方暗查别域表；view 只读 similarity/markers 导出面、不读 dpy 表、不反向调用 runner（`:200-202`）。
- **单一职责**：新增 `port-observation-repository.js` 一句职责说得清（`:461`）；`crawl/repository.js` 条目是对既有文件既有职责的事实陈述＋M5 追加与拆分计划，落回既有职责、非新建装修补层；§4 全表无「还…还…顺手…」式拆分信号（rg 0 命中）。
- **组合优先于继承**：新增面全部为函数导出/构造注入/组合根装配；rg 全文无 `extends` 代码安排（仅 §8「无 extends」声明，`:594`）。
- **状态纪律**：§3 更新到位——`similarity_round` 增多轮并存语义（`:422`）、页行「建轮冻结＋settle 后扩展增量，页行写入单一实现」与簇时点统一（`:423`）；「除上表外，M5 不新增模块级可变状态」声明保留（`:428`）；未新增轮映射缓存等未登记状态；豁免名单未扩大。
- **单文件 20 KB**：crawl/repository.js 19819 B 的施工前拆分归属已落 §4/近限段/§5（O3）；WaterfallPage 19452 B 预拆线保留（`:493`）；近限既有测试不触碰、新用例按功能另文件（`:491`）；无压缩/生成绕过/`--no-verify`/调阈值安排；本候选为 Markdown 方案，不适用代码阈值。

## §增量判定四项

| 项 | 表态 | 依据 |
|---|---|---|
| I1 改动完备性 | 成立 | F2（身份源＋幂等键＋三覆盖＋null 语义＋§7 选择行）、F3（三面画师维度＋admittedPagesOf 贯通＋§1:13 675 落点＋双画师断言）、O1—O3 的整改点在候选内全部落位；整改 r7 声称的行号逐条实测存在且语义一致；残留扫描：`latestUnsettledRoundForArtist` 0 命中、「每画师已有 running 则不新建」仅存于 §7 被否决备选；义务表 30 seq／62 段无缺行 |
| I2 红→绿复现 | 成立（契约层） | F2 红＝r6 反例 A（C2 已 settle 后再 GET，旧查询回退 C1 或 null，C2 身份不可得）；绿＝`:551` ③ 页事实身份返回 C2→S2 绑 C2→S1 不动→重启同态，另含 C2 未 settle 负向与 C1/C2 均结束覆盖。F3 红＝r6 反例（b 串入 A 成员／B 残留卡住 A 完成）；绿＝`:551` ⑥ 三面隔离＋四变体。两条绿断言均从真实 GET＋runner＋B04 域事实进入；本轮禁跑测试，计划断言不作已运行证据 |
| I3 消费端反证 | 成立 | `latestPublishedRoundForArtist`→startForSelection 幂等键（`:164-167`）；`roundHasUnsettledTasksForArtist`/`countPendingWorksForArtist`→roundSettledOf（`:153-159`）；`releasedPagesOfRound({crawlRoundId, artistId})`→settle 后扩员（`:184-185`）；画师过滤贯通 admittedPagesOf→admission peer 集合（`:229-231`）；全部只读导出均有具名消费方与组合根组装落点（`:585`）；恢复与完成同判据同成员口径（`:170-172`、`:568-569`） |
| I4 增量资格 | 成立 | 候选整文件与正文双口径指纹均与派单/自报一致；改动链＝二审 r6 FAIL/2→整改 r7 一轮，范围＝F2/F3＋O1—O3；未把已闭合的 F1/结构项重新全量判决；判据回义务原文与现行代码，不以方案自述为据；未越权改产品/账目/旧报告/方案 |

## §新增五项违反检查

- **第 1 项**：F2/F3 修复补齐运行路径而非收缩义务——已结束轮身份可得、画师隔离贯通三面、共享轮计数职责区分；执行段缺口（比较器/封面/账号事实）仍按 §5.1/§5.2 登记不预支交付。
- **第 2 项**：身份与完成输入全部经显式签名参数与组合根注入，runner 不触 crawl/waterfall 内部表；页行写入单点、页对规则单点、簇写点单点、完成判据单点；无 `extends`、无未登记状态；20 KB 预拆线未动且新增拆分归属落 §4。
- **第 3 项**：身份＝既有 `crawl_work.round_id` 事实，无映射缓存/兼容层；settle 判定复用同口径画师维度事实、全轮计数职责归 closeIfIdle，不建第二状态机；扩员仍只写 017；无覆写/旁路。
- **第 4 项**：画师维度是 GM-015 原文义务与 B04 既有事实，非臆造防御；三个画师维度查询、`releasedPagesOfRound`、拆出文件均有具名消费方；null 分支有真实输入（画师无已发布页）与断言，非不可达分支。
- **第 5 项**：轮身份一处定义（`:148-152`）三面共用；三面同界一处声明（`:485`）；成员/资格事实只在 017 一处表示；簇写点单点（saveCluster 逐组路径）＋完成只读；一处改动不牵动簇/配对契约（`:597`）。

## §观察项（不阻断）

### O1（观察）「最新登记行」的排序键未点名

`:148-150`／`:583` 以「最新登记行」定义身份，但未点名排序键（建议施工按 `crawl_work` 既有登记行主键（自增 id）序取该画师最新行）。语义可从既有表结构唯一实现、不新增时间戳列或第二份排序事实；仅措辞级，施工时按主键序落码并在该查询测试中钉死即可。

### O2（观察）687/688 行未点名画师维度口径

§6 687（`:554`）「恢复后相关轮仍有发布残留时不 complete」与 688（`:555`）「相关轮未 settle 时不发 complete」沿用通用「相关轮」表述，未同步「画师维度」字样；权威契约（§2.1 `:153-162`、§5 `:485`）已完整定义，施工照权威实现即正确，两行与画师维度无矛盾。指针列同步留待下次触碰该两行时一并处理，不占 FAIL。

## §结论

二审 r6 的 F2/F3 按核法闭合（判据回义务原文 GM-015/300/301/319/320/G14/RUN-02 与现行 `crawl/gates.js`/`crawl/rounds.js`/`crawl_work` 事实维度独立证实），O1—O3 落实，结构项按最高要求原文全量核通过，未引入新的五项违反。两条观察均为排序键措辞/指针同步层，不占 FAIL。候选指纹：整文件 87883 B／610 行／SHA-256 `c164adb415643a8a2354410ddc29414c250b5f4bfdb1e3352487f64d8addd7e0`；正文口径 87769 B／609 行／`3de1eee7…` 双双吻合。仅写入本报告，未运行构建/测试/校验 gate，未修改产品、账目、方案及旧报告。

M5_PLAN_FIRST_REVIEW_R7_INCREMENTAL: PASS/2
