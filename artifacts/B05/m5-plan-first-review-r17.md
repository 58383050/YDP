# B05 M5 方案 · 一审增量 r17

审对象：`artifacts/B05/m5-plan.md`（一审 r16 PASS/2 后经终局闸二审全量 r5 FAIL/3、整改 r17）。实测整文件 **128537 B／SHA-256 `882739c79fdc48e397943dbd425af0c86824585e2c55a71268677b2e48ce7313`**，与派单及整改说明末行一致；末行前正文按同口径独立重算 **128421 B／679 行／SHA-256 `3b7cb38fae5ef08a61685b4f9df62aff87efb7b765919b3ff8e01e61c7336f29`**，与末行 `M5_PLAN: PASS-READY` 自报逐字节吻合。换行形态核证：CRLF=680、孤立 LF=0、**BEL 控制字符 0**（字节级全扫）。判法＝`m5-plan-second-review-full-r5.md` §F01／§F02／§F03 及观察 O1；整改说明＝`m5-plan-remediation-r17.md`；义务原文＝`D:/tmp/b05-m5-obligations.md`（30 seq／62 段）。本轮只判 F01/F02/F03 闭合、新增持久列登记、结构项全量、增量四项与新增五项违反；未动节不重审，只审方案、不跑构建/测试/提交、不改方案。

## §总判

**PASS/2**。终局闸二审全量 r5 三项阻断按核法闭合：F01——重排判定改「两投影比较」，beforeKeys＝orderOf(artistId, **完成前当前已生效簇投影**)（供货＝既有 `getLatestCompletedRound→listClusters` 只读读面、与 view 同源同值；无完成轮＝[]；明写不取 running 轮已物化尚未生效的簇）、afterKeys＝orderOf(artistId, **本轮最终簇投影**)（＝本轮完成物化后的 listClusters），两次调用同一 orderOf、同一最终成员，实际参数与供货函数写全，旧「两侧都传最终簇」表述全文替换（rg 0 命中），§6 688 三页反例 [O,X,N]→[X,O,N]→true→刷新/不保锚点/回顶各 1 次＋no_match 同序 false 保留（`:157-164`/`:226-238`/`:132-137`/`:623`）。F02——重扫范围改**单一权威关联事实** `rescan_queue.origin_round_id`（迁移 019；唯一写方 `enqueueRescan` 提交时写该画师最新登记任务所属轮、NULL＝无登记活动；认领/执行/失败重试/done/重启只翻状态不改 origin；读写矩阵齐；消费导出 `hasUnsettledRescanForArtistRound(artistId, roundId)`），四场景断言齐备（`:420`/`:618`/`:489`/`:509`/`:513`/`:553`/`:565`/`:652`）。F03——完成序改持久 `completedSeq`（唯一写点 `completeRound` 一次写入 MAX+1；§3 登记；§7 [选择] 含理由与替代；completedAt 降为展示事实；同刻 completedAt 分支断言＋重启同态齐备）（`:67`/`:88-89`/`:485`/`:507`/`:653`/`:611`/`:622`）。O1 指针已对齐 r17（`:676`）。**写入层缺陷一处**：`:87-88` `completeRound` 签名行重复（字节位 8065/8104 实证）——语义无歧义，判观察 O1、终局闸前必须修复。两条观察均不阻断。

## §判定要求逐条复核

| 判定要求 | 判定 | 闭合核据（候选行号） |
|---|---|---|
| F01 beforeKeys 改「完成前当前已生效簇投影」、供货与 view 同源 | 通过 | `orderOf` 契约改「clusters 必传＝调用方显式给定的簇投影（无缺省）。完成重排判定取两次调用、同一最终成员：完成前＝『当前已生效簇投影』（view 当时实际在用的簇——getLatestCompletedRound→listClusters，无完成轮＝[]）；完成物化后＝『本轮最终簇投影』。不取 running 轮已物化尚未生效的簇充作完成前投影——view 在 running 期只读上一完成轮簇」（`:160-164`）；runPending 契约「beforeKeys＝orderOf(artistId, **完成前当前已生效簇投影**)——当前生效簇＝getLatestCompletedRound(artistId)→listClusters（复用既有只读读面，与 view 同源；无完成轮＝[]）；不取本轮 running 已物化尚未生效的簇…afterKeys＝orderOf(artistId, **本轮最终簇投影**)＝本轮完成物化后的 listClusters」（`:228-233`）——实际参数与供货函数写全 |
| F01 同一 orderOf、同一最终成员；无「两侧都传最终簇」残留 | 通过 | 「两次调用同一 orderOf、同一最终成员（冻结＋扩员）」（`:229`）；旧表述全文替换核证：rg `orderOf\(artistId, 最终簇\)` 0 命中；completeRound 语义同步两投影（`:88-92`）；orderChanged 输入契约同步（before＝当时生效簇、after＝本轮最终簇，`:132-137`） |
| F01 §6 断言三页反例＋no_match 同序 false | 通过 | `:623` '688 普通新增完成不误报重排'（O@10、N@20 no_match、生效簇投影＝[]→完成前后同序 [O,N]→**false**→只通知完成/不刷新/不回顶）；'688 真实簇置换仍重排'（三页反例：O@10、X@20、生效完成轮簇为空；N×O=match、N×X=no_match 部分发布→普通 refresh 输出 **[O,X,N]** 保位；T_old 结束 settle→最终成员 {O,X,N}、最终簇 K={O,N} 定位 30→完成前（生效簇投影＝[]）**[O,X,N]**、完成后（K）**[X,O,N]**→**true**→刷新、不保锚点、回顶各 1 次、唯一通知）——正是二审 F01 反例的输入与期望输出；§6 689 同步「真实簇置换（生效簇投影→最终簇投影）→true（GM-320 通知准确，非仅唯一）」（`:624`）；失败/未提交不登记分支保留 |
| F02 origin 权威关联事实＋读写矩阵＋四场景断言 | 通过 | 「既有事实缺口正面处理（**不得当可用读面**）：rescan_queue 只有 id/artist_id/status/created_at/updated_at，无轮／任务／范围键；queued 项未认领时无 H 轮、无 crawl_work 登记…登记交集不可实现『本轮范围』判定——权威关联事实＝M5 新增迁移 019_rescan_origin.sql：rescan_queue 增列 origin_round_id——唯一写方＝crawl/repository.enqueueRescan（提交时写该画师当时最新登记任务所属轮，复用既有 latestTaskRoundForArtist；无任务行→NULL）；认领/执行/失败重试/done/重启只翻转 entry 状态、不改 origin（queue.js:18—22 恢复回 queued 亦不改）」（`:420`）。前提消费＝`hasUnsettledRescanForArtistRound(artistId, roundId)`：存在 origin=该轮 且 queued/running/failed_retryable 的队列行→前提 false；origin 不同（旧 E_H）不属于本轮范围不阻塞（GM-326）；origin=NULL 不参与任何轮前提（提交时无登记活动、亦无候选可保护）（`:420`）。四场景断言齐（`:618`）：①无关旧 E_H（origin≠C）不挡独立 C/S——S 发布、F 不发布、H 未关、不发 C 整轮 complete；②B 自身 queued 零 H 登记（origin=R）零迁移；③自身 running（origin=R）仍阻塞；④done 解除后入口 2/3/4 兑现原 R/B、A/f 不发布、全轮不关闭、不提前 complete；含重启变体「恢复入口 4 按同一 origin 前提重判」。读写矩阵在整改说明（提交/认领/执行/失败重试/done/重启/求值七个事件的唯一写方与读方），候选 §3/§4/§5 同步登记（`:489`/`:509`/`:513`/`:553`/`:565`） |
| F03 completedSeq 单一持久事实 | 通过 | `completeRound` 写点「同一次写入持久 completed_seq＝当时 similarity_round 全表 MAX(completed_seq)+1（完成序，唯一单调、持久恢复同态）——getLatestCompletedRound 的选轮依据」（`:88-89`）；签名「按 completedSeq 最大（完成序，唯一单调）取最新完成轮——同刻 completedAt 无法区分完成先后，completedAt 仅随行返回供展示」（`:67`）；§3 登记完成序列（`:485`）；§4 017 职责行含 completedSeq（`:507`）；[选择]「完成序取法」含理由（main.js:63 Date.now 无必异值保证）与四个否决备选（completedAt 最大＋roundId 并列——同刻仍歧义；按建轮 id——先建后完成者被遮蔽；sleep——掩盖真实同刻；前端拼簇——第二份簇权威）（`:653`）。§6 676 同刻分支「两次 completeRound 注入同一 clock 值 T→按 completedSeq 最大选中后完成的 S1（完整簇）而非先完成的 S2（roundId 更大但 seq 更小）——真实完成后 GET/view 及重启读取均消费 S1 的完整 O/N1/N2 连续簇，同刻不按建轮 id 回退」（`:611`）；§6 687「completedSeq 持久恢复同态——重启后 getLatestCompletedRound 仍按同一完成序选轮」（`:622`） |
| 结构项：新增列登记／20 KB／extends | 通过 | 新增列与持有者全部登记：§3 `:485`（completedSeq，写者＝SIM/REPO、completeRound 一次写入）、`:489`（origin_round_id，写者＝enqueueRescan、只读＝hasUnsettledRescanForArtistRound）；§4 迁移行 `:507`/`:509`、crawl/repository 职责行同步 origin 写点与查询（`:513`）；[选择] 两条（`:652`/`:653`）含取法/理由/备选——无「未标选择越权」；rg `extends` 0 命中（仅 §8:664 声明）；无新增代码文件（迁移为 .sql，不在 20 KB 扩展名清单）；`crawl/repository.js` 预拆归属保持（`:513`）；本候选为 Markdown 方案，不适用代码阈值 |

## §反向核与禁止项

- **无第二状态机／映射缓存／定时补洞**：origin 一次写入后只读、分组/交集均以既有列求值（`:420`「不建映射缓存」）；入口 4 仍为每进程启动单次求值；rg「定时/轮询/映射缓存」命中均为否定句。
- **「把缺列说成既有读面」未出现**：`:420` 明写既有表无轮/任务/范围键、登记交集不可实现判定——正面新增迁移与写点，未伪装成既有读面；二审 F02「不能把缺列说成既有读面」的要求被如实执行。
- **发布判定仍唯一归 `applySimilarity`**：advance/recover 只编排既有两步（`:411-412` 区域保留）；无第二发布器。
- **禁令保留**：`:618`「禁手动 mark／直接调 advance(B) 替代生产入口、禁以 A 成功为 B 发布前置；不预置 released 新页、不替换整段 pairs.similarity」；重启断言四条保留（origin 口径下语义不变）。
- **r16 修复保留且被 F03 有据演化**：`:55` 审计口径保留（rg base_order_keys 仅 :55/:228 审计口径）；`:67` 的 r16 completedAt 口径被 F03 的 completedSeq 取代——[选择] `:653` 明列 completedAt 方案为被否决备选（同刻仍歧义），演化有原件反例依据，非无声推翻。

## §结构项全量核（按最高要求原文）

- **依赖接口不依赖实现**：hasUnsettledRescanForArtistRound 为 crawl/repository 追加只读导出（`:513`/`:553`），gates 前提经该导出消费、不深引用 rescan_queue 内部结构；origin 写点在 enqueueRescan 既有职责内；beforeKeys 供货复用既有 getLatestCompletedRound→listClusters 读面（与 view 同源）。
- **单一职责**：019 迁移行一句话（`:509`）；origin 写点归 repository、前提判定归 gates；§4 全表无「还…还…顺手…」式拆分信号（rg 0 命中）；`crawl/repository.js` 预拆归属保持（`:513`，实测 19819 B）。
- **组合优先于继承**：rg 全文无 `extends` 代码安排（仅 §8:664 声明）。
- **状态纪律**：新增列与新状态持有者全部登记（§3 `:485`/`:489`）；写点唯一（completeRound/enqueueRescan）；「除上表外，M5 不新增模块级可变状态」保留；豁免名单未扩大。
- **单文件 20 KB**：无新增代码文件；迁移 .sql 不在受限扩展名；近限文件预拆线保留（`:513`）；无压缩/生成绕过/`--no-verify`/调阈值安排；本候选为 Markdown 方案，不适用代码阈值；[选择] 计数 16（r16 的 14＋本轮新增 2）。

## §增量判定四项

| 项 | 表态 | 依据 |
|---|---|---|
| I1 改动完备性 | 成立（写入层缺陷列观察 O1） | 三项阻断的整改点在候选内语义层全部落位且行号实测一致；旧表述（两侧最终簇、登记交集）全文替换干净；O1 指针对齐 r17；写入层缺陷（`:87-88` 签名行重复）语义无歧义、列观察；义务表 30 seq／62 段无缺行 |
| I2 红→绿复现 | 成立（契约层） | F01 红＝两侧最终簇 [X,O,N]=[X,O,N]→false 漏报真置换；绿＝生效簇投影 []→before [O,X,N]、after [X,O,N]→true→刷新/回顶/通知各 1 次（`:623`）。F02 红＝B 自身 queued 零 H 登记→交集空→前提 true→b 提前发布；绿＝origin=R→hasUnsettled=true→零迁移；无关 E_H origin≠C→S 合法发布。F03 红＝同刻 completedAt 按 roundId 选 S2 漏完整簇；绿＝completedSeq 选 S1、重启同态。均从真实域链进入；本轮禁跑测试，计划断言不作已运行证据 |
| I3 消费端反证 | 成立 | origin 消费方＝gates 前提（入口 1-4）经唯一导出 hasUnsettledRescanForArtistRound；completedSeq 消费方＝getLatestCompletedRound→view 排序前置＋GET clusters；before/after 投影消费方＝runPending 判定与 view（同源读面）；completedAt 降展示事实（随行返回）；断言消费方＝§6 676/683/684/687/688/689 |
| I4 增量资格 | 成立 | 候选整文件与正文双口径指纹均与派单/自报一致；改动链＝终局闸 r5 FAIL/3→整改 r17 一轮，范围＝F01/F02/F03＋O1；未重判 r16 已闭合项；**新增持久结构（019 迁移 origin 列、017 completedSeq 列）属内容层改动——本轮之后即二审全量 r6，全量复核自然覆盖，无需额外升级说明**；判据回现行代码（010_crawl.sql:63—70、engine.js:198-219、main.js:63）与 GM-324/325/326 原件依据；未越权改产品/账目/旧报告/方案 |

## §新增五项违反检查与既有断言失效检查

- **第 1 项**：三项修复补齐判定依据与可达路径而非收缩义务——真置换不再漏报、自身重扫不再提前放行、同刻完成序可判；执行段缺口（比较器/封面/账号事实）仍按 §5.1/§5.2 登记不预支交付。
- **第 2 项**：origin/completedSeq 读写各有唯一写点与登记持有者；before 投影供货复用既有读面；无 `extends`、无未登记状态。
- **第 3 项**：发布仍唯一归 `applySimilarity`；完成序/重扫关联各一处持久事实；无映射缓存/第二状态机/定时补洞；`:55` 审计口径单点保留。
- **第 4 项**：origin 列与 completedSeq 列是二审反例推出的真实持久需求（queued 无 H 轮、同刻 completedAt 歧义均有代码实证），非假想防御；NULL 分支有明确边界（无登记活动→无候选可保护）；无无调用方公开面。
- **第 5 项**：origin/completedSeq 各一处持久、一处消费导出；比较输入单点（completeRound 契约）；[选择] 两条含被否决备选；同一事实不在两处表示（`:667`）。
- **既有断言失效检查**：683 全部变体保留（origin 口径下逐条改写且语义等价——无关旧轮变体改 origin≠C、共享轮变体改 origin=R 零迁移）；684 全部断言保留；676 交错断言保留并升级同刻分支；688/689 断言升级为两投影口径；687 补 completedSeq 恢复同态；四入口契约（`:414-418`）与重启断言四条保留。未发现被本轮改动破坏且未修复的既有断言。

## §观察项（不阻断）

### O1（观察，终局闸前必须修复）`:87-88` `completeRound` 签名行重复

`:87` 与 `:88` 为两行逐字相同的 `completeRound({ roundId, reordered })`（原始字节位 8065/8104 实证；系 r17 插入 completedSeq 说明时未删原签名行）。签名行属 §2.1 注释块、非可达分支，两行语义完全一致、不产生契约歧义，判写入层缺陷（同 r14 O2 先例）不占 FAIL；但重复签名会被施工与终局闸指纹基线携带。核法：终局闸前删除 `:87` 或 `:88` 其中一行（保留带 completedSeq 说明的相邻注释结构），复算两口径指纹；不改任何契约语义。

### O2（观察，记录层）[选择] 计数与指纹口径同步

§7 现 16 项 [选择]（r16 的 14 项＋本轮「重扫范围关联取法」「完成序取法」2 项）；§8 自检问 3 的计数是否已同步至 16 未在本轮逐字核（同类计数滞后前例 r6/r15 各出现过一次），终局闸前顺手核对。`:676` 指纹口径指针已对齐 r17——r15/r16 的记录层滞后在本轮已消。

## §结论

终局闸二审全量 r5 的 F01/F02/F03 按核法闭合：重排判定收敛到「生效簇投影 vs 最终簇投影」两份同成员序列（供货与 view 同源、三页反例断言齐备）；重扫范围改 origin_round_id 单一权威关联事实（迁移 019、写点/读写矩阵/四场景断言齐备、缺列如实正面处理）；完成序改 completedSeq 持久单调事实（写点/登记/选择/同刻分支/重启同态齐备）；O1 指针对齐。结构项全量核通过（新增列全部登记），未引入新的五项违反，未发现既有断言失效未修。两条观察：签名行重复（终局闸前必须修复）与记录层计数同步。候选指纹：整文件 128537 B／SHA-256 `882739c79fdc48e397943dbd425af0c86824585e2c55a71268677b2e48ce7313`；正文 128421 B／679 行／`3b7cb38f…` 双双吻合。仅写入本报告，未运行构建/测试/校验 gate，未修改产品、账目、方案及旧报告。

M5_PLAN_FIRST_REVIEW_R17_INCREMENTAL: PASS/2
