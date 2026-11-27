# B05 M5 方案 · 一审增量 r6

审对象：`artifacts/B05/m5-plan.md`（一审 r5 PASS 后经二审增量 r5 FAIL/1、整改 r6）。实测整文件 **83299 B／594 行／SHA-256 `93682820ad0bdae11907ef9e1a18f8f7f54dd28d8350488781d965fd18ce087c`**，与派单及整改说明末行一致；末行前正文（含前导换行）按同口径独立重算 **83185 B／593 行／SHA-256 `417200af9da9411384206aa4c34c5b87293830272c1f8ae2aef40145b082c695`**，与 `:594` 自报逐字节吻合。判法＝`m5-plan-second-review-r5.md` §F2 及观察段；整改说明＝`m5-plan-remediation-r6.md`；义务原文＝`D:/tmp/b05-m5-obligations.md`（30 seq／62 段，本轮回核 GM-015/300/301/302/319/320/G14/RUN-02 原文与 `crawl/rounds.js:42-44`、`crawl/repository.js` 既有事实）。本轮只判 F2 四条、影响行覆盖、二审 O1—O5 随改、结构项全量与增量四项；未动节不重审，只审方案、不跑构建/测试/提交、不改方案。

## §总判

**PASS/2**。二审 r5 的 F2（等待条件未贯通独立新轮与最终成员范围）按四条核法全部闭合：轮身份改「同一画师＋同一相关轮身份」幂等键、不再靠每画师最新 running 轮推；`roundSettledOf` 与候选集合同源（既有 `roundHasUnsettledTasks`＋`countPendingWorks`，与 `closeIfIdle` 同口径、不代读）；两条指定反例（S1→C1 残留＋独立 C2；等待期发布页入最终成员）均有从真实 GET＋runner＋B04 域事实进入的五段具名断言；未新增第二套状态机或第二份轮权威（完成输入全部落在既有职责文件的只读导出与组合根组装）。影响行 676／678／679／684／687／688／689／1041／1068 全覆盖。二审 O1—O5 全部落实。结构项按 `AGENTS.md` 最高要求原文全量核通过。两条观察均不阻断：§1 指针列三处滞后（O1）、§3 簇落账时点描述未与扩员完成时序显式对齐（O2）。

## §F2 四条逐条复核

| 核法 | 判定 | 闭合核据（候选行号＋义务原文＋现行代码） |
|---|---|---|
| ① 轮身份不靠「每画师最新 running 轮」推 | 通过 | `startForSelection` 幂等键改「同一画师＋同一相关轮身份」：先取 `relatedRoundOf` 当前相关轮身份，冻结身份相同才复用，否则新建；旧相似轮保持 running、不迁移、不并入、不谎报完成；同画师可并存多个 running 轮、各自按自身冻结身份判完成（`:156-162`）；`getLatestRound` 补多轮并存语义（roundId 最大＝最近建轮，`:61-63`）；§3 登记「同画师可并存多轮 running（各绑不同相关轮，互不迁移）」（`:407`）。旧口径「每画师已有 running 则不新建」仅作 §7 被否决备选出现（`:567` 备选列明写反例 A），正文契约无残留。二审反例 A 的「C2 挂到 S1→C1 身份」路径被消除：S2 取得自己的轮身份（`:535` ③） |
| ② settled 输入与候选集合同源 | 通过 | `roundSettledOf` 权威定义＝该轮无未定任务（既有 `crawl/repository:roundHasUnsettledTasks`——queued/running/yielding/failed_retryable 皆无）且无 candidate/gate_pending 待发布残留（既有 `countPendingWorks=0`），与 `closeIfIdle` 关轮同一口径的只读求值、不调用 closeIfIdle 代读（`:150-155`、`:90-91`、`:469`；实读 `crawl/rounds.js:42-44` 关轮判定正是这两项事实）；`crawlRoundId=null → true` 且明写 null＝确实不存在未 settle 抓取轮、不是忽略 failed_retryable 或残留（`:150-152`）。「已发布快照内没有 pending 对」只保留为必要条件、不得提升为整轮结束（`:171-173`）。扩员读面 `releasedPagesOfRound(crawlRoundId)`＝该轮已发布（released/partial_released）作品页身份全集，装配＝gates.releaseSet＋与 `admittedPagesOf` 同源的 work_version 页枚举、不复制发布判定（`:219-222`）——完成输入与候选页集合同源，无间接迹象替代 |
| ③ 可运行反例路径 | 通过 | §6 684 重写为五段具名断言、全部从真实 GET＋runner＋B04 域事实进入、`roundSettledOf` 用真实供货链、不恒 true、不手动重建成员夹具（`:535`）：①`'684 相关轮未定不完成'`——S 已发布、同一相关轮 N 比较失败（未定任务或 candidate/gate_pending 残留，绑 `roundHasUnsettledTasks`/`countPendingWorks` 口径）时页对全终态也不发 complete、GET 仍 running、前端不回顶不报完成；N 重试成功且相关轮真正 settle 才发唯一 complete（派单反例后半句逐字覆盖）；首轮空 `releaseSet` 同链。③`'684 旧相似轮不吞并独立新轮'`——S1（绑 C1）留 N1 失败残留→依 638 分派开独立 C2→C2 检索/发布/settle→再 GET 取得 S2（冻结 C2）而非复用 S1，S1 仍 running 不被误称完成、C1 残留不阻断 S2；重启后同态（派单反例前半句逐字覆盖）。④`'684 等待期发布页入最终成员'`——N 重试成功→admission 落 N×O=match→gates 发布 N→相关轮 settle→同一 runner 入口扩员→最终 `listClusters` 与真实 view `sortedCards` 含 O/N 连续簇、N 的 `qualifiedNew=true` 与 clusterTime 定位时间，其后才发唯一 complete；含 `partial_released`、首轮空 `releaseSet`、等待期间重启三变体（恢复后扩员幂等）。⑤`'684 无相关轮按页对终态完成'`——null 语义正向。②`'684 独立新轮不被旧轮阻断'`（GM-326）。687 补恢复扩员同口径（`:538`）；688 补 reordered 按最终成员计算（`:539`）；既有「相关轮未 settle 不回顶、不通知」负向断言保留 |
| ④ 不新增第二套状态机／第二份轮权威 | 通过 | `relatedRoundOf`＝M5 在 `crawl/repository.js` **既有职责文件**追加的只读查询导出 `latestUnsettledRoundForArtist`（不改既有写路径与状态机，`:89-90`、`:430`、`:469`、`:481`）；`roundSettledOf`＝组合根按既有 `roundHasUnsettledTasks`/`countPendingWorks` 组装的只读判定（`:90-91`、`:154-155`），不新建判定层；`releasedPagesOfRound`＝WF/REPO 读面（`:219-222`）；扩员只读 `crawl_work.round_id`＋`release_state` 既有事实、只写 017 页行，页行写入单一实现 `ensureRoundPages`（`:55-58`、`:176-177`）；`completeRound` 仍只有 runPending 一处调用（`:182`）；重新求值入口＝既有链（发布后/任务完成后调用点＋resume），无定时器、不建第二触发器、不为扩员新增第二份发布/抓取终态（`:183-184`）；§8 自检明写「相关轮身份＝建轮冻结的 crawl 轮 id（B04 既有事实，无第二份轮权威）」（`:588`）。整改如实改口「B04 事实已交付；只读导出为 M5 追加（非 B04 既有）」（`:469`），不再冒称已交付 |

## §影响行覆盖（676/678/679/684/687/688/689/1041/1068）

| seq | 覆盖判定 | 核据 |
|---|---|---|
| 676 | 不受损、断言仍成立 | `:527` 四断言不变；多轮并存下 view 仍读 `getLatestCompletedRound→listClusters`（`:190`、`:64`），「运行中新轮仍用上一完成轮簇」与并存 running 语义一致；完成轮身份唯一权威不变 |
| 678 | 不受损 | `:529` 链断言经 `startRound→planPairs→executor 落账→completeRound→listClusters→真实 view`；夹具轮绑 null 或已 settle 轮身份即可按 §2.1 协议走完，无契约冲突 |
| 679 | 不受损 | `:530` 纯函数＋真实 view 断言不变；扩员只增成员不改 `clusterTime` 口径（`:113-116` 唯一日期口径仍 `postedAtOfSource` 现读） |
| 684 | 主修复行 | `:535` 五段断言覆盖全部指定反例与变体；§1 落点同步「settle 闸＋最终成员扩展（§2.1）→唯一 completeRound」（`:22`）；§5.1 交付列同步（`:500`） |
| 687 | 同步 | `:538` 恢复后残留不 complete、settle 且页对终态才完成、settle 后恢复同走扩员（最终成员/资格/页对事实与不重启同一口径） |
| 688 | 同步 | `:539` reordered 按最终成员（含等待期扩展页）簇结果计算；未 settle 不发 complete 不重排 |
| 689 | 不受损 | `:540` 完成载荷与去重契约不变；「部分入流不发 complete」由 settle 闸供给可兑现 |
| 1041 | 不受损 | `:552` 随 688/689 同一信号链；roundId 唯一、合并一次通知不变 |
| 1068 | 不受损 | `:553` 普通更新保位、`similarity-group` 不重排不变；与多轮并存不冲突（group 只属单轮） |

## §二审 O1—O5 随改核验

- **O1（null 语义）→已落实**：`crawlRoundId=null → true` 且 null≠忽略 failed_retryable 或残留（`:150-152`）；正向断言 `'684 无相关轮按页对终态完成'`（`:535` ⑤）；扩员 `relatedRoundId=null → 扩展集为空`（`:180`）。
- **O2（供货落点与「B04 已交付」标签）→已落实**：§5 供货行改实——既有两事实＋M5 追加 `latestUnsettledRoundForArtist` 只读导出、组合根组装、不调用 closeIfIdle 代读（`:469`）；§4 补 `crawl/repository.js` 职责行（`:430`）；§5 内部顺序补前置（`:481`）；不再称新包装函数已交付。
- **O3（reused 范围漏旧旧事实）→已落实**：`planPairs` 注释明写 reused＝构簇所需轮成员页对全部 completed 命中（含旧旧历史事实，不只 necessaryPairs 输出内的命中）；buildClusters pairFacts＝当轮新完成∪reused；零合格新页仍成连续簇（`:134-140`）。
- **O4（索引/计数滞后）→已落实**：`:21` 改「`admittedPagesOf` 跨平台全集＝已准入未发布＋既有已发布」；`:92-93` 改「cardsOf/orderOf 是 runner 的瀑布流数据入参；相关轮完成输入＝三只读注入」；`:587` 计数改 14 项，实测 §7 `:558-:571` 恰 14 行 `[选择]`，吻合。
- **O5（partial_released 不等于仍有未完成工作）→已落实**：`:535` ①「历史成功行的 `partial_released` 标志不作为独立阻断——残留清空后即使该行仍带 `partial_released` 也允许正确完成（不为清标志新增迁移）」；正式判据 `:150-155` 只绑未定任务＋待发布残留两事实；`releasedPagesOfRound` 含 partial_released 页（`:220`）与扩员语义一致。

## §结构项全量核（按最高要求原文，非查有无章节）

- **依赖接口不依赖实现**：runner 消费面全部经具名注入（`:143-146`），「runner 不 import WF/REPO、WF/VIEW，不读 waterfall/work 内部表」（`:93`）；view 只读 similarity/markers 接口、不读 dpy 表、不反向调用 runner（`:190-191`）；crawl 事实只经导出函数（`latestUnsettledRoundForArtist`/`roundHasUnsettledTasks`/`countPendingWorks`）与组合根组装进入 runner，消费方无内部路径深引用、无内部字段读写；扩员只读 `crawl_work` 既有事实、只写 017（`:567-568` [选择]）。
- **单一职责**：§4 每文件一句职责（`:416-458`）；全文无「还…还…顺手…」式描述（rg 0 命中）。`crawl/repository.js` 行（`:430`）是对既有文件既有双面职责（唯一写者兼只读查询面）的事实陈述＋M5 仅追加一个只读查询——符合「整改落回既有职责、不新建装修补文件」的修法方向，不构成 M5 新代码的职责漂移。
- **组合优先于继承**：新增面全部为函数注入＋组合根装配（runner 九参注入、admission/executor 组合根构造、crawl 只读导出组装）；rg 全文无 `extends` 代码安排（仅 §8「无 extends」声明）。
- **状态纪律**：§3 持有者登记表更新到位——`similarity_round` 增冻结相关轮身份＋多轮并存语义（`:407`）、`similarity_round_page` 增「建轮冻结＋settle 后扩展增量，页行写入单一实现」（`:408`）；除登记在案者外无新模块级可变状态，`:413` 的「除上表外不新增」声明与扩员实现一致（扩展页行属已登记 017 表、由 SIM/REPO 独写）。
- **单文件 20 KB**：`:460-462` 保留预拆线——近上限既有测试文件不触碰、新用例按功能另文件、WaterfallPage 拆分边界随新增同批完成、禁压缩/生成绕过/事后拆；本候选为 Markdown 方案，不适用代码文件阈值；扩展名清单与 `.git/hooks/pre-commit` 口径未削弱。

## §增量判定四项

| 项 | 表态 | 依据 |
|---|---|---|
| I1 改动完备性 | 成立 | 二审 F2 四条核法与 O1—O5 的整改点在候选内全部落位；整改 r6 声称的行号逐条实测存在且语义一致；影响行九条全部覆盖（见上表）；义务表 30 seq／62 段无缺行；无只改说明不改候选的项 |
| I2 红→绿复现 | 成立（契约层） | 二审反例 A（C2 挂到 S1→C1）被幂等键改法阻断，绿态＝`:535` ③ S2 取得自身身份、S1 不被误称完成、重启同态；反例 B（等待期发布页缺席最终成员）被扩员协议阻断，绿态＝`:535` ④ O/N 连续簇＋`qualifiedNew=true`＋定位时间＋其后唯一 complete。负向断言（未 settle 不回顶不通知）保留。本轮禁跑测试，计划断言不作已运行证据 |
| I3 消费端反证 | 成立 | 新输入均有真实消费方：`relatedRoundOf`→startForSelection 幂等键（`:158-160`）、`roundSettledOf`→runPending 逐轮判定（`:167-171`）、`releasedPagesOfRound`→settle 后扩员（`:175-177`）、`ensureRoundPages`→startRound 与扩员共用（`:55-58`）、扩员后重算 planPairs→executor→buildClusters→view 同链；B04 既有事实（`rounds.js:42-44`、`repository.js:11/77` 实存）支撑只读求值；恢复与完成同判据同成员口径（`:164-165`、`:538`） |
| I4 增量资格 | 成立 | 候选整文件与正文双口径指纹均与派单/自报一致；改动链＝二审 r5 FAIL/1→整改 r6 一轮，范围＝F2＋O1—O5；未把已闭合的 F1/结构项重新全量判决；判据回义务原文与现行代码，不以方案自述为据；未越权改产品/账目/旧报告/方案 |

## §新增五项违反检查

- **第 1 项**：F2 修复补齐运行路径而非收缩义务——独立新轮身份、等待期最终成员、恢复扩员、null 语义全部进入可判契约；执行段缺口（比较器/封面/账号事实）仍按 §5.1/§5.2 登记不预支交付。
- **第 2 项**：完成输入三面均为显式注入只读函数，runner 不触 crawl/waterfall 内部表；页行写入单点、页对规则单点、完成判据单点；无 `extends`、无未登记状态；20 KB 预拆线未动。
- **第 3 项**：无第二套状态机——settle 判定复用 closeIfIdle 同口径既有事实、不调用其代读；无第二份发布/抓取终态、无补丁簇层；completeRound 单点；轮身份权威仍是建轮冻结的 crawl 轮 id（`:588`）。
- **第 4 项**：未定任务/发布残留是 B04 既有真实输入（二审反例即由其推出），非假想防御；`latestUnsettledRoundForArtist`/`releasedPagesOfRound`/`ensureRoundPages` 均有具名消费方；无无调用方公开面或不可达分支。
- **第 5 项**：轮身份幂等键与最终成员扩展协议单点在 SIM/RUN＋SIM/REPO；成员/资格事实只在 017 一处表示；恢复与完成取得同一口径；一处改动不牵动簇/配对契约（`:581`）。

## §观察项（不阻断）

### O1（观察）§1 指针列三处滞后于 §2.1/§6 权威契约

①`:23`（685）仍写「cards 由 `SIM/RUN:cardsOf` 注入」，而 `:169` 的 runPending 实际以 `listRoundPages`（冻结成员，含扩展增量）为 planPairs 输入、cardsOf 只在建轮冻结时供货；②`:25`（687）只写「成员取 017 冻结页快照」，未提 settle 后恢复同走扩员（权威＝`:538`）；③`:26`（688）未提「reordered 按最终成员计算」（权威＝`:539`）。§1 为指针列、权威在 §2.1/§6，施工照权威实现即正确；建议下次触碰 §1 时三处同步，避免施工读取两套口径。

### O2（观察）§3「簇随每个新簇实时落账」未与扩员完成时序显式对齐

`:408` 保留「簇随每个新簇实时落账」描述，而 §2.1 协议中 buildClusters 在完成判定通过后按最终成员一次执行（`:179`）——扩员页的簇行实际落在该次构建。两种读法（轮内逐簇落账 vs 完成时一次落账）都不违反 GM-319（view 只读 completed 轮簇、轮内不动旧页），但施工若按「轮内逐簇」理解会引入完成前簇写路径。核法：§3 注明簇行落账时点＝完成判定通过后的单次 buildClusters（最终成员），或施工按 runPending 协议落码；不建第二簇权威。

## §结论

二审 r5 的 F2 按四条核法闭合（判据回义务原文 GM-015/300/301/302/319/320/G14/RUN-02 与现行 `crawl/rounds.js`/`crawl/repository.js`/`crawl/gates.js` 代码独立证实），影响行九条全覆盖，二审 O1—O5 落实，结构项按最高要求原文全量核通过，未引入新的五项违反。两条观察均为指针滞后/时序描述层，不占 FAIL。候选指纹：整文件 83299 B／594 行／SHA-256 `93682820ad0bdae11907ef9e1a18f8f7f54dd28d8350488781d965fd18ce087c`；正文口径 83185 B／593 行／`417200af…` 双双吻合。仅写入本报告，未运行构建/测试/校验 gate，未修改产品、账目、方案及旧报告。

M5_PLAN_FIRST_REVIEW_R6_INCREMENTAL: PASS/2
