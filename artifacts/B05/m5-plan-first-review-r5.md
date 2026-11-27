# B05 M5 方案 · 一审增量 r5

审对象：`artifacts/B05/m5-plan.md`（一审 r4 PASS 后的整改 r5）。实测整文件 **74944 B／557 行／SHA-256 `663d832310c9af47eed19b715d6fa9e1b26ce3e9b211f0429543e8661ea40adc`**，与派单一致；末行前正文（含前导换行）按同口径独立重算 **74829 B／556 行／SHA-256 `4d52af43c263b4f4dee03faff7741ddeea2fb810b0136e8018ec0c9ae8c68745`**，与 `:557` 自报逐字节吻合。判法＝`m5-plan-second-review-full-r2.md` §F1／§F2／§O1—§O5；整改说明＝`m5-plan-remediation-r5.md`；义务原文＝`D:/tmp/b05-m5-obligations.md`（机检 30 seq／62 段，本轮已回读 GM-015/300/301/302/319/320/G14/RUN-02 原文核对，不以方案自述为据）。本轮只判 F1/F2 闭合、O1—O5 随改、增量四项与新增五项违反；未动节不重审，只审方案、不跑构建/测试/提交、不改方案。

## §总判

**PASS/3**。F1/F2 均按二审核法闭合：F1 删除「同平台」收窄，`admittedPagesOf(artistId)` 改供同画师跨平台全集、`source` 仅解析来源事实，发布前必要配对经 `SIM/PAIR:necessaryPairs`（唯一实现）覆盖 P 旧页×Y 新页，配套跨平台先于发布的真实链反例；F2 注入「相关整轮身份＋权威完成输入」（`relatedRoundOf`/`roundSettledOf`，B04 既有事实只读导出），完成判据＝页对终态 ∧ 相关轮 settle，完成信号/全流重排/恢复统一消费，明写「已发布快照内没有 pending 对」只是必要条件，并按建轮冻结轮身份隔离满足 GM-326。O1—O5 全部落实且未引入新的五项违反。三条观察均不阻断：`relatedRoundId=null` 边缘语义未明写（O1）、§7 自检计数滞后（O2）、§1 指针短语未同步全集口径（O3）。

## §F1—F2 逐条复核

| 项 | 判定 | 闭合核据（候选行号＋义务原文＋现行代码实测） |
|---|---|---|
| F1 跨平台必要配对按原义落实 | 闭合 | ①`source` 只解析来源事实：`admittedPagesOf(artistId) -> [{ workId, pageKey, postedAt, source }]`，跨平台全集，`source` 逐页附带「仅用于解析该页身份/日期等来源事实，不作为排除其它平台图片的业务条件」（`:183-187`）；§2.4 同步「`ref.source` 只用于解析 ref 自身来源事实」（`:289-292`）。②P 旧页 O＋Y 新页 N 必先调用 N×O：发布前集合＝`necessaryPairs({ requiredPages: ref 各页, peerPages: admittedPagesOf(artistId) 跨平台全量 })`，「同画师其它平台的已发布旧页同样必配」（`:294-299`）；`necessaryPairs` 是页级必要配对唯一实现（必配侧×（必配侧∪对侧）、只排同一页身份对自身，`:121-125`）。义务回核：GM-015「仅在同一画师的图片集合内比较」、GM-302「新图须与每张旧图逐一配对」原文均无同平台限制，GM-300 明写不跳过 GM-324 发布门槛。③该对延迟／首抛时新页不发布：现行链 `engine.js:93—108` 抛错即短路不落回执→gates 无 `similarityOk` 回执不发布（`:300-306` 重抛契约；r4 已实证）；`:498` 断言「该对延迟或比较器首抛时 N 不得发布（不得越过 gates 门槛）」。④完成并取得成功回执后才发布：`:498`「该对完成且 engine 落 `similarityOk` 回执后 `applySimilarity` 才 released，发布后 `runPending` 建轮复用 N×O completed 事实、不重算」。同断言再核 P/Y 两件新单页 `N_P×N_Y` 必配、异画师页不进入必要集合（GM-015 画师边界保留）；仅比较器/封面可用具名替身，不预置 released 新页、不替换整段 `pairs.similarity`。残留扫描：相似域已无「同画师同平台」收窄表述（余留命中均为 DPY 域 GM-184/751/760 正确语义） |
| F2 整轮完成判据统一、不得以发布子集冒充 | 闭合 | ①相关整轮身份＝建轮时刻该画师活动抓取轮（`relatedRoundOf`），权威完成输入＝该轮无未定任务且无 candidate/gate_pending 发布残留（`roundSettledOf`），均经 crawl 域导出只读接口由组合根注入、不复制 B04 状态机（`:131-138`、`:84`、`:433`）；`startRound` 增 `relatedRoundId` 持久冻结供完成判定与重启恢复（`:49-54`、`:144`），§3 登记 017 持有（`:372`）。②完成判据＝本轮全部页对终态 **且** `roundSettledOf({ artistId, 建轮冻结的相关轮身份 })`，完成信号、全流重排与重启恢复统一消费；明写「已发布快照内没有 pending 对」只是必要条件、不得直接提升为整轮结束（`:148-153`）；§5 依赖表声明三处统一消费（`:433`）；前端只消费 complete 信号产物、以 017 `roundId+status` 为唯一权威（`:354-355`）。③指定反例全覆盖：`'684 相关轮未定不完成'`——S 已发布、同一相关轮 N 的必要对失败（`failed_retryable`／candidate/gate_pending 残留／`partial_released` 任一存在）时即使页对全终态也不发 complete、GET 仍 running、前端不回顶不报完成；N 重试成功且相关范围真正结束才发唯一 complete；首轮从空 `releaseSet` 起建轮同链判定（`:499`）；687 重启后相关轮仍有残留不 complete、settle 且页对终态才完成、不另建第二份完成输入（`:502`）；688 相关轮未 settle 不发 complete 不重排（`:503`）；689 部分入流不发 complete 现有供给可兑现（`:504`）。④GM-326：`roundSettledOf` 按建轮冻结轮身份求值，同画师无关旧轮残留不进入判定输入、不得阻断确实独立的新轮（`:152-153`）；`'684 独立新轮不被旧轮阻断'` 断言（`:499`）；§7 新增 `[选择] 相关整轮身份取法` 含理由与两个否决备选（`:531`）。⑤可落性实测：B04 既有事实支撑两接口——`crawl/rounds.js:42-44` 关轮判定＝`roundHasUnsettledTasks`＋`countPendingWorks`、`crawl/repository.js:11/77` 的 candidate/gate_pending 残留计数，均为导出只读面可直接复用的既有权威 |

## §二审观察随改核验

- **O1（接口/引用残留）→已落实**：§1:19 改 `SIM/RUN:runPending()`、比较器经 `SIM/EXEC` 构造注入（无第二注入面），§6:496 断言同步「`runPending()` 不接收比较器入参」；`:302` 改 `engine.js:188—191`（实读 `engine.js:189` `.listTasksByStatus(['failed_retryable'])` 正确）；`:305` 改「executor.ensure 内部经 repository.getCompletedPairFact 命中」。残留扫描 `runPending({`／`scheduler.js:188`／`executor.getCompletedPairFact` 均 0 命中。
- **O2（首抛状态字面）→已落实**：`:498` 分阶段核「首抛后 `failed_retryable`、作品当轮停留 `candidate`、未发布；断言链 `candidate` → 既有链推进经 `markScanComplete` 后 `gate_pending` → `applySimilarity` 后 `released`，不为迎合断言提前 `markScanComplete`」——与现行 gates 实际阶段一致（candidate 先行、markScanComplete 才转 gate_pending）。
- **O3（配对规则单点）→已落实**：§2.1 SIM/PAIR 明示「页级必要配对规则的唯一实现边界」，新增 `normalizePair`（无序规范化唯一实现）与 `necessaryPairs`（必要集合唯一实现）导出，消费方覆盖 plan/executor.ensure/repository 键规范与 admission（`:116-128`）；§2.4 删除自述循环、直接消费同一实现（`:294-299`）；§6:500 断言「两侧必要集合一致，无第二份循环/排除判定」。r4 O2 的两处成文风险收敛为单点。
- **O4（domain.js 归属）→已落实**：§4 补 `src/server/waterfall/domain.js` 一句职责「沿既有 `createRoutes→createWaterfallDomain` 工厂装配相似只读面与 marker 依赖，不另建第二个 WF 域」（`:397`），仅索引补列、无新装配权威。
- **O5（日期快照取舍）→已落实（取删除向）**：`listRoundPages` 返回值删 `postedAt`，明写无历史/恢复日期消费者、`clusterTime` 唯一日期口径＝`WF/VIEW:postedAtOfSource` 展示来源日期现读、不读 017 快照、不落库第二套排序时间（`:60-63`、`:105-108`）；§8:544 同步。选择「删除」避免同一排序事实两份表示，符合第 5 项；残留扫描旧快照口径 0 命中。

## §增量判定四项

| 项 | 表态 | 依据 |
|---|---|---|
| I1 改动完备性 | 成立 | F1 的集合定义（读面＋admission＋必要规则）与跨平台反例、F2 的身份冻结/输入注入/判据统一/三处消费与全部指定反例（含 partial_released、空 releaseSet、重启残留、GM-326）均已在候选落位；O1—O5 逐条实测存在；义务表 30 seq／62 段无缺行（§1:11-40 与机检 30/30/0 一致）；无只改说明不改候选的项 |
| I2 红→绿复现 | 成立（契约层） | F1 红＝同平台收窄→N×O 被排除→N 提前取得发布回执；绿＝`:498` 跨平台必要对先于发布（延迟/首抛不发布→回执后 released→复用不重算）。F2 红＝子集终止→S 轮假完成；绿＝`:499/:502/:503` 未 settle 不发 complete/不重排→settle 且页对终态才唯一完成。两条绿断言均从真实 admission/runner＋engine/gates/rounds 链出发，仅底层比较器/封面替身；本轮禁跑测试，计划断言不作已运行证据 |
| I3 消费端反证 | 成立 | `roundSettledOf` 消费 B04 既有事实（`rounds.js:42-44`、`repository.js:11/77` 实存可导出）；`admittedPagesOf` 跨平台全集唯一消费方＝SIM/ADMIT（`:187`、`:296`）；`necessaryPairs/normalizePair` 消费方＝admission/planPairs/executor/repository（`:118-125`）；完成判据消费方＝runPending/resume/completeRound/前端核对（`:148-153`、`:144`、`:354-355`）；无无调用方公开面 |
| I4 增量资格 | 成立 | 候选整文件与正文双口径指纹均与派单/自报一致；改动链仅终局闸 r2→整改 r5 一轮，范围＝F1/F2＋O1—O5；未把已关闭且未改动的 N1—N6/F01/F02 重新全量判决；判据回义务原文与现行代码，不以方案自述为据；未越权改产品/账目/旧报告/方案 |

## §新增五项违反检查

- **第 1 项**：F1/F2 修复均补运行路径而非收缩义务；`partial_released`／空 releaseSet／重启残留等原不可判输入全部进入可消费契约；执行段缺口（比较器/封面/账号事实）仍按 §5.1/§5.2 登记不预支交付。
- **第 2 项**：runner 只经 `relatedRoundOf/roundSettledOf` 导出只读接口读 B04 事实，不复制状态机、不反向依赖（`:131-138`、`:433`、`:541`）；017 只增冻结身份字段、仍由 `SIM/REPO` 独写（`:372`）；无新增 `extends`、无未登记模块级状态；20 KB 预拆线未动（`:424-426`）。
- **第 3 项**：发布判定仍只归 gates；页对规则单点 `SIM/PAIR`；完成判据单点（页对终态 ∧ roundSettledOf）且三处消费同源；不建第二份抓取终态或发布后补检索；无覆写/旁路/兼容层。
- **第 4 项**：跨平台必要对与相关轮 settle 是义务原文与二审反例推出的真实输入，非臆造防御；`necessaryPairs/normalizePair/relatedRoundOf/roundSettledOf` 均有具名消费方；未新增无调用方公开面或不可达分支。
- **第 5 项**：配对规则、完成判据、页级身份、最新决定各只一处定义；O5 删除冗余 `postedAt` 快照字段属净减重复表示；`[选择] 相关整轮身份取法` 有理由与备选，不把按轮隔离与「历史残留清零」「子集终止」两个坏备选混同。

## §观察项（不阻断）

### O1（观察）`relatedRoundId=null`（建轮时无活动抓取轮）的完成判定语义未明写

`:135-136` 允许 `relatedRoundOf` 返回 `null`（建轮时刻无活动抓取轮），`:136-138` 只定义了有轮时的 settle 输入；null 时 `roundSettledOf` 应如何取值未写。该输入可达（画师入流早已全部 settle、用户首次进入瀑布流建首轮）；若施工把 null 当「未 settle」会造成相似轮永不完成（死轮），若按「无相关轮＝无发布残留输入」实现则页对终态即整轮结束。义务原文不钉死该边缘、且两种读法都不会重现 F2 的假完成方向，故降观察。核法：明写 null 语义（推荐：无相关轮＝无发布残留输入，页对终态即整轮结束）并给一条对应断言，避免施工时凭空猜测。

### O2（观察）§7 自检计数滞后

`:550` 自检 #3 写「12 项均标 `[选择]`」；实数 13 行——本轮新增「相关整轮身份取法」后计数未同步。13 行本身均正确标注，属记录性滞后；下次触碰 §7 时顺手更正即可。

### O3（观察）§1:21 指针短语「读已准入未发布页」未同步全集口径

§1:21 的 683 落点简述写「`SIM/ADMIT`（§2.4，读已准入未发布页）」，而权威契约 `:183-187`／`:290` 已明确全集＝已准入未发布＋既有已发布（跨平台）——跨平台反例正是以旧发布页 O 在集合内为前提。§1 为指针列、权威在 §2.4，施工照 §2.4 实现即正确；仅指针短语偏窄，建议下次同步为「读已准入未发布＋既有已发布全集」或直接指向 §2.4。

## §结论

F1/F2 按二审核法闭合（判据回义务原文 GM-015/300/301/302/319/320/G14/RUN-02 与现行 engine/gates/rounds/repository 代码独立证实），二审 O1—O5 全部落实且未引入新的五项违反。三条观察均为边缘语义/记录/措辞层，不占 FAIL。候选指纹：整文件 74944 B／557 行／SHA-256 `663d832310c9af47eed19b715d6fa9e1b26ce3e9b211f0429543e8661ea40adc`；正文口径 74829 B／556 行／`4d52af43…` 双双吻合。仅写入本报告，未运行构建/测试/校验 gate，未修改产品、账目、方案及旧报告。

M5_PLAN_FIRST_REVIEW_R5_INCREMENTAL: PASS/3
