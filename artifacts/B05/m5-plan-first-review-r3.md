# B05 M5 方案 · 一审增量 r3

审对象：`artifacts/B05/m5-plan.md`（整改 r2＋r3 叠加后）。实测整文件 **65668 B／515 行／SHA-256 `02b6483564a285f8eb3a3957203389f26e702dde0323fc7b45d2f0f95a177442`**，与派单候选一致；候选末行自报 `ed1be080…`（65037 B／513 行）滞后实测 631 B，整改 r3 已注明写入漂移并以实测为准，判记录性偏差（O2）、不判矛盾。整改说明＝`m5-plan-remediation-r2.md`、`m5-plan-remediation-r3.md`；二审判法＝`m5-plan-second-review-full-r1.md`（R1—R8）、`m5-plan-second-review-r2.md`（N1—N6）。本轮只判 r3 增量：N1—N6 逐条闭合、与 r3 改动相交的 R 项抽核、增量四项（I1—I4）与新增五项违反；未改动节不重审，只审方案、不跑构建/测试/提交。

## §总判

**PASS/3**。N1—N6 全部按二审核法闭合：`qualified_new` 改由 `startRound` 冻结写入 017、`pairOrigin` 退役新旧身份并补齐「整轮复用不拆簇／旧端点不计入合格集」双反例（N1）；`SIM/ADMIT` 改注入同一 `SIM/EXEC` 执行器与 `admittedPagesOf`、B04 链序对齐现行 engine 次序、683 断言改为真实接缝（N2）；runner 建轮/全序改由具名 `cardsOf/orderOf` 注入并冻结快照（N3）；完成核对改 `roundId` 定轮查询＋「动作成功才登记」消费语义（N4）；两下载谓词各自经 `applyDownloadFilter` 接 `boundaryBreak` 突破（N5）；`settleTarget` 单事务绑定最新判定/终态/marker 生效（N6）。三条观察均不阻断：§2.6 两个前端辅助函数签名未带 `roundId` 参数（O1）、候选自报指纹漂移（O2）、`listPairFacts` 谓词范围表述（O3）。

## §N1—N6 逐条复核

| 项 | 判定 | 闭合核据（候选行号） |
|---|---|---|
| N1 qualifiedNew 事实来源与整轮复用 | 闭合 | 权威源改 `startRound` 逐页写 `similarity_round_page.qualified_new`（`:48-51`：不存在上一 completed 轮、或不在其冻结页集合内）；`pairOrigin` 只表配对来源、不参与新旧判定（`:16`、`:65`、`:113-114`）；`clusterTime` 仅取 `qualifiedNew=true` 页最大 `postedAt`、无则 null（`:100-102`）。两个反例均有生产链断言：678「O 旧端点 200 不参与、定位取新合格页 N 的 100，经 startRound→…→真实 view」（`:452`）；676「A/B 已成簇＋基准 A/X/B、本轮全复用且无合格新图，真实 view 仍输出连续块」（`:450`）；679「配对端点为旧图不得计入合格新图集合」（`:453`）。整轮复用时成员全 `qualified_new=0`→簇无定位时间→按锚点整体放回（`:106`），不拆原簇 |
| N2 发布前相似接缝与单一执行权威 | 闭合 | `WF/REPO:admittedPagesOf` 供「candidate＋gate_pending＋既有 released/partial_released」只读页集合、仅 SIM/ADMIT 消费（`:159-162`）；`SIM/ADMIT` 只注入同一 `SIM/EXEC` 执行器＋`admittedPagesOf/artistOf`，不再直接拿 `comparePair/factsOf/pagesOf`（`:262-270`）；B04 链序改对齐现行 engine：每记录 similarity→落 pair 回执→任务完成 `afterTask`→`markScanComplete`→`applySimilarity`，并明写「首次调用时 releaseSet 为空、必须读 admittedPagesOf」（`:258`、`:275`）；发布判定仍只归 gates（`:258`、`:398`）。683 断言改真实 SIM/ADMIT＋engine＋gates、仅比较器/封面用具名替身注入 SIM/EXEC，断言回执在前、发布在后、发布后 runPending 复用同页对 completed 事实（`:457`）；admission 事实 roundId=null 并入 `listCompletedPairFacts`（`:67-68`、`:72-73`） |
| N3 runner 数据供货与全序接口 | 闭合 | `createSimilarityRunner({…, cardsOf, orderOf })` 具名入参（`:117-119`）；组合根方向写明 `cardsOf: waterfallRepository.cardsOf`、`orderOf: waterfallView.orderKeys`，runner 不 import WF/REPO/VIEW、不读内部表（`:76-80`）；`startRound` 冻结 cards＋`base_order_keys_json`（`:48-52`）；`runPending` 的 pending 由 `listRoundPages` 冻结快照现算、不另存表（`:125-127`）；完成前 `orderOf({artistId, clusters})` 生成候选全序与冻结基准比较（`:82`、`:129`）。`WF/VIEW:orderKeys` 声明消费方＝SIM/RUN 且不读 runner/017（`:145-147`）；运行中读上一 completed 轮簇、不提前发布在算簇（`:138`、`:146`） |
| N4 完成身份消费与普通新作保位 | 闭合 | 新增 `getRoundById` 不可变完成事实、不以当前最新轮为核对前提（`:53-54`）；HTTP 带 `roundId` 定轮查询、不带才 latest（`:252`）；前端「R1 complete 后已建 R2 running 仍能消费 R1」（`:317`）；去重「完成动作成功执行后才登记」，GET/动作失败不永久消费、沿既有错误链反馈（`:318`）。689 断言追加相邻轮反例与 GET 失败重试（`:463`）；1068 恢复「普通新作沿既有刷新链可见＋锚点保留，仅整轮 complete 且 reordered 才不保位」（`:320`、`:476`） |
| N5 下载状态筛选突破 | 闭合 | 生产编排明确 `displaySourceOf → applyDownloadFilter → applyBoundary`，`boundaryBreak` 经 `applyDownloadFilter` 挂到两下载谓词入口（`:185`）；`downloadFilterOf` 保留 `excludeDownloaded/onlyUndownloaded` 两既有谓词不合并（`:169-172`）；`applyDownloadFilter` 语义＝谓词 false 但 `boundaryBreak(recoveryOf)` true 保留（`:173-175`）；`recoveryOf` 由 WF/REPO 注入（`:163-165`、`:177`）。756 断言分别给「突破排除已下载」「突破只看未下载」两条合格补回突破断言＋同日期未补回仍隐藏＋尺寸未过根本不在已发布集合（`:469`） |
| N6 target 终态与 marker 生效原子提交 | 闭合 | `settleTarget` 单事务内 `latestRequestOf→shouldApplyComputation→读账号结果→allAccountsSucceeded`，通过才同事务 upsert marker＋置 completed、不通过置 superseded、partial/failed 只落终态不写 marker，「不存在 completed 但无 marker 或反向窗口」（`:203-208`）；`mark` 只调一次 `settleTarget`（`:238`）；「判最新、终态、生效三者一次提交」（`:245`）；§3 登记同事务绑定（`:335-336`）。758 新增完成收尾中断断言（`:471`）；759 补「C2 未完成时 C1 的 A/P 不得先落 completed 再等拒绝」（`:472`）；`dpy_marker` 唯一写方＝settleTarget（`:212`） |

## §与 r3 改动相交的 R1—R8 抽核

按二审 r2 映射：R1→N1、R3→N2、R5→N4、R7→N5、R8→N6，均已随上表重判闭合。另抽核 r3 触及但二审 r2 判「契约/登记层闭合」的三项：

- **R2（缺口传播）**：§5.1 传播表与 §5.2 唯一载体未被 r3 破坏（`:415-440` 完整），683/684/685/686/687/688/689/752/761 执行段仍逐行标缺口与接入条件，未预支交付。
- **R4（前台优先）**：§2.5 保留真实池语义（含下载等待阈值升至 rank 0 的既有公平分支，`:282`），让位改 `setImmediate` 真实交还事件循环（`:288`），686 双断言在竞争场景核先后（`:460`）。
- **R6（DPY 展开与账号路径）**：N6 的 `settleTarget` 原子化与 R6 断言兼容——753「失败 target 不写 marker、重试新 computation 补算」（`:466`）、761「只对该 target 绑定账号集合求值、一账号失败 target≠completed 且 marker 不落库」（`:474`），`accountBoundaryOf` 仍必注入无缺省、缺口登记 §5.2（`:237`、`:439`）。

## §增量判定四项

| 项 | 表态 | 依据 |
|---|---|---|
| I1 改动完备性 | 成立 | 二审 r2 六项 FAIL 的整改点在候选内全部落位，整改 r3 声称的落点行逐条实测存在且语义一致；无只改说明不改候选、或改一半留一半的项 |
| I2 红→绿复现 | 成立 | 二审六个红反例各有对应绿断言/契约：N1 旧端点日期与整轮复用（`:450/:452`）、N2 空 releaseSet 首配对与发布后复用（`:457`）、N3 权威页集合建轮（`:122-127`）、N4 R1→R2 running 消费（`:463`）、N5 两谓词突破（`:469`）、N6 收尾中断无半状态（`:471`） |
| I3 消费端反证 | 成立 | 新增面均有真实消费方：`admittedPagesOf`→SIM/ADMIT（`:162`）、`cardsOf`→SIM/RUN（`:155`）、`orderKeys`→SIM/RUN（`:147`）、`getRoundById`→HTTP 定轮查询（`:252`）、`settleTarget`→DPY/COMP 完成收尾（`:238`）、`applyDownloadFilter/boundaryBreak`→sortedCards 生产调用（`:185`）、`SIM/EXEC`→admission＋runner 共用（`:266-267`） |
| I4 增量资格 | 成立 | 本轮范围＝两轮整改叠加的 N1—N6＋相交 R 项，未动节（124/125、§5.2 主体、§2.5 主体等）不重判；候选指纹与派单一致；改动链仅 r2→r3 两轮，无越权改产品/账目/旧报告 |

## §新增五项违反检查

- **第 1 项**：30 行 seq 归属完整（`:11-40`），N1—N6 修复均落在接口/编排/断言层，未以计划用例冒充运行证据（§6 总注 `:443` 保留替身声明）。
- **第 2 项**：依赖仍单向（runner 经注入读 WF、WF/VIEW 不反向读 runner/017，`:80`、`:147`）；无新增 `extends`；§3 状态登记完整、组件实例态与模块态边界写明（`:330-340`）；20 KB 预拆线保留（`:384-386`）。
- **第 3 项**：逐对执行/落账唯一权威＝`SIM/EXEC:ensure`（`:89-93`），admission 与 runner 共用、无双执行面；发布判定唯一归 gates；DPY marker 唯一写方＋最新判定由 `dpy_target.computation_id` 派生不另存（`:201-202`、`:212`）；无覆写/旁路/兼容层。
- **第 4 项**：新增读面与判定均有真实消费方（见 I3）；未新增无调用方公开面、不可达分支或投机回退。
- **第 5 项**：新旧身份（017 `qualified_new`）、完成身份（`roundId`）、最新决定（`dpy_target` 最大 computation_id）、簇定位/边界时间（sort-key 现读派生）各只一处表示；本轮修复未引入同一事实双写。

## §观察项（不阻断）

### O1（观察）§2.6 前端辅助函数签名未带 `roundId` 参数

`fetchSimilarityRound(artistId)`（`:299`）与 `similarityRoundUrl(artistId)`（`:304`）只收 `artistId`，而 §2.3 HTTP 契约（`:252`）与完成核对流程（`:317`）要求带 `roundId` 定轮查询。规范性消费契约（HTTP＋核对流程＋689 e2e 断言 `:463`）单一且明确，仅两个封装签名滞后一个参数；施工时签名需带 `roundId`（或区分 latest/by-id 两个函数），不改变本方案任何已定事实。

### O2（观察）候选末行自报指纹滞后实测

末行 `M5_PLAN: PASS-READY bytes=65037 lines=513 sha256=ed1be080…`（`:515`）滞后实测 631 B（65668 B／515 行／`02b64835…`）；整改 r3 已如实注明写入漂移并以实测为准。下次候选变更时末行指纹需与实际写入同步，避免后续审核再花成本比对双口径。

### O3（观察）`listPairFacts(roundId)` 的「本轮事实」表述未覆盖复用事实的读链

`:61-62` 称 `listPairFacts` 供「完成时 buildClusters/orderChanged 的本轮事实」，而复用事实保留首次落账轮次（`:72-73`）；整轮复用时 buildClusters 的输入实际经 `planPairs.reused`＋`listCompletedPairFacts` 汇出（`:67`、`:112-113`、`:127-129`）。薄规格语义可从上下文推出、且 676「整轮复用不拆簇」经真实 view 钉死正确行为（`:450`），仅 `:61-62` 一句范围表述偏窄；施工时按「复用事实并入 buildClusters 输入」实现，不另建第二读面。

## §结论

N1—N6 按二审核法全部闭合，r3 未引入新的五项违反；相交 R 项抽核无回退。三条观察均为签名/记录/表述层，不占 FAIL。候选以实测指纹为准：65668 B／515 行／SHA-256 `02b6483564a285f8eb3a3957203389f26e702dde0323fc7b45d2f0f95a177442`。仅写入本报告，未运行构建/测试/校验 gate，未修改产品、账目、候选及旧报告。

M5_PLAN_FIRST_REVIEW_R3_INCREMENTAL: PASS/3
