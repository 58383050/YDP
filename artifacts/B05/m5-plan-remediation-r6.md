# B05 M5 方案整改 r6（二审增量 r5 FAIL/1 → F2 闭合）

- 对象：`artifacts/B05/m5-plan.md`。基线＝二审 r5 候选 **74944 B／557 行／SHA-256 `663d832310c9af47eed19b715d6fa9e1b26ce3e9b211f0429543e8661ea40adc`**。
- 本轮起点：上一进程因 429 中断，中断态 75516 B（§2.1 三处已落：relatedRoundOf 语义、startForSelection 幂等键、getLatestRound 并存语义）；按续做指令通读现状后只补未完成部分，已满足段落未重写。
- 终态：`m5-plan.md` 整文件实测 **83299 B／594 行／SHA-256 `93682820ad0bdae11907ef9e1a18f8f7f54dd28d8350488781d965fd18ce087c`**（与本报告末行自报一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=83185 lines=593 sha256=417200af…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。

## F2 四条核法（1→2→3→4 顺序落盘）

### 核法 1：轮身份不再靠「每画师最新 running 轮」推

- 改了什么：`relatedRoundOf` 语义改为「该画师当前相关抓取轮身份＝最新一个未 settle 抓取轮（未关闭轮，含仍有活动任务的轮与仅余失败残留/待发布残留的轮；全部已关闭 → null）」；`startForSelection` 幂等键改为「同一画师＋同一相关轮身份」——旧相似轮（绑更早相关轮）保持 running、不迁移、不并入、不谎报完成，同画师可并存多个 running 轮，各自只按自身冻结轮身份判定完成（GM-326：独立新轮获得自己的轮身份）；`getLatestRound` 补多轮并存语义（按 roundId 最大＝最近建轮）。
- 落在哪：`m5-plan.md:147-149`（relatedRoundOf 语义）、`:156-162`（startForSelection 幂等键）、`:62-63`（getLatestRound）、`:567`（§7「相关整轮身份取法」更新，备选列新增反例 A）、`:407`（§3 similarity_round 多轮并存）。

### 核法 2：settled 输入与候选集合同源

- 改了什么：`roundSettledOf` 权威定义＝该轮无未定任务（既有 `crawl/repository:roundHasUnsettledTasks`——queued/running/yielding/failed_retryable 皆无）且无 candidate/gate_pending 待发布残留（既有 `countPendingWorks=0`），与 `closeIfIdle` 关轮同一口径的只读求值、不调用 closeIfIdle 代读；`crawlRoundId=null → true`，且 null 语义＝relatedRoundOf 供 null 即确实不存在未 settle 抓取轮，不是忽略 failed_retryable 或残留。「已发布快照内没有 pending 对」仅保留为必要条件表述，不再是完成依据。完成协议重写：settle 前等待（不发 complete、不重排、不报完成、不迁移轮身份）；settle 后先扩员再完成——`releasedPagesOfRound(冻结相关轮身份)` 中不在当前成员的页经 `ensureRoundPages` 增量入成员（qualified_new 按 startRound 同一规则求值，已入页跳过、幂等、可恢复），重算 planPairs（admission 已落 completed 的命中复用、缺失现算），全部终态且 settle 仍 true 才 buildClusters（最终成员）→ orderChanged → completeRound＋唯一完成事件；`relatedRoundId=null → 扩展集为空`；重新求值入口＝既有链（§2.4 执行顺序末段 runner 调用点＋resume），无定时器、无第二触发器。
- 落在哪：`m5-plan.md:150-155`（roundSettledOf 定义）、`:166-184`（runPending 完成协议）、`:143`（runner 签名增 `releasedPagesOfRound`）、`:92`（数据入参／相关轮完成输入措辞）、`:55-58`（SIM/REPO `ensureRoundPages` 页行单一写入）、`:219-222`（WF/REPO `releasedPagesOfRound`）、`:66`（listRoundPages 成员范围含扩展增量）、`:112`（buildClusters 最终成员）、`:163-165`（resume 扩展协议）、`:347`（§2.4 重新判完成＝既有合法入口）、`:408`（§3 页行扩展增量）、`:568`（§7「最终成员范围协议」[选择] 新增）。

### 核法 3：可运行反例路径

- 改了什么：§6 684 行重写为五段具名断言，全部从真实 GET＋runner＋B04 域事实进入，不用恒 true 的 `roundSettledOf`、不手动重建成员夹具：①`684 相关轮未定不完成`（settle 闸负向；阻断条件绑 `roundHasUnsettledTasks`/`countPendingWorks` 口径）；②`684 独立新轮不被旧轮阻断`（身份＝当时最新未 settle 轮）；③`684 旧相似轮不吞并独立新轮`（S1→C1 留失败残留 → 依 638 分派开独立 C2 → C2 检索/发布/settle → 再 GET 取得 S2 绑 C2 而非复用 S1，S1 仍 running、不被误称完成，C1 残留不阻断 S2；重启后 S1 仍 running 绑 C1、S2 completed）；④`684 等待期发布页入最终成员`（N 停 candidate/gate_pending → 重试成功发布 → 相关轮 settle → 同一 runner 入口扩员后完成：最终 `listClusters` 与真实 view `sortedCards` 含 O/N 连续簇、N 的 `qualifiedNew=true` 与 clusterTime 定位时间，其后才发唯一 complete；覆盖 `partial_released`、首轮空 `releaseSet`、等待期间重启三变体，恢复后扩员幂等）；⑤`684 无相关轮按页对终态完成`（null 语义；明确不能靠忽略 failed_retryable 或残留得到）。既有「相关轮未 settle 不回顶、不通知」负向断言保留。687 增恢复扩员同口径；688 增 reordered 按最终成员计算；§1 684 落点与 §5.1 684 交付列同步。
- 落在哪：`m5-plan.md:535`（§6 684 五段断言）、`:538`（§6 687）、`:539`（§6 688）、`:22`（§1 684 落点）、`:500`（§5.1 684 交付列）。

### 核法 4：不新增第二套状态机／第二份轮权威

- 改了什么：供货落点写实——`relatedRoundOf`＝M5 在 `crawl/repository.js` 既有职责文件追加的只读查询导出 `latestUnsettledRoundForArtist`；`roundSettledOf`＝组合根按既有 `roundHasUnsettledTasks`/`countPendingWorks` 组装的只读判定（不调用 closeIfIdle）；`releasedPagesOfRound`＝WF/REPO 读面（gates.releaseSet＋work_version 页枚举，与 admittedPagesOf 同源页事实）；§5 供货行改「B04 事实已交付；只读导出为 M5 追加（非 B04 既有）」，不再称新包装函数已交付。扩员只读 B04 既有 `crawl_work.round_id`＋`release_state` 事实、只写 017 页行（`ensureRoundPages` 单一实现），`completeRound` 仍只有 runPending 一处调用。
- 落在哪：`m5-plan.md:89-91`（组合根装配供货）、`:469`（§5 供货行）、`:430`（§4 crawl/repository 职责行）、`:481`（§5 内部顺序前置）、`:182`（completeRound 单点）、`:183-184`（无定时器/无第二触发器/无第二份终态）。

## 观察项 O1—O5（随改落实）

- **O1**：null 语义与「null≠忽略残留」写进 §2.1（`:150-155`）；完成断言 `684 无相关轮按页对终态完成`（`:535`）。
- **O2**：§5 供货行改实（`:469`）、§4 补 crawl/repository 职责行（`:430`）、§5 内部顺序补前置（`:481`）；不再称新接口「B04 已交付」。
- **O3**：planPairs reused 范围写明＝构簇所需轮成员页对全部 completed 命中（含旧旧历史事实），buildClusters pairFacts＝当轮新完成∪reused，零合格新页仍成连续簇（`:134-140`）。
- **O4**：`:21`（683 行 `admittedPagesOf` 跨平台全集措辞）、`:92`（runner 数据入参措辞）、`:587`（§7 [选择] 计数 12→14）。
- **O5**：`:535` 完成阻断绑定未定任务/待发布残留口径；历史成功行 `partial_released` 不作为独立阻断，残留清空后允许正确完成，不为清标志新增迁移。

## 五项要求逐条自证（每项改法逐条表态，不总括）

- **核法 1（轮身份幂等键）**：②幂等判定只消费注入的只读接口与 017 冻结身份，无跨域深引用；③轮身份单一权威仍是建轮冻结的 crawl 轮 id，不建旁路身份；④幂等键有真实调用方（GET 重复进入），无无调用方公开面；⑤身份沿用既有冻结事实，键定义一处改动不牵动簇/配对契约。
- **核法 2（settle 同源＋扩员）**：②settle 输入与扩员读面均为显式注入的只读函数，runner 不触 crawl/waterfall 内部表；③settle 判定复用 closeIfIdle 同口径既有事实，无第二份完成输入；④`releasedPagesOfRound`/`ensureRoundPages`/null 分支均有具名消费方与真实路径，无不可达分支；⑤完成协议单点在 runPending、页行写入单点在 ensureRoundPages，成员/资格事实只在 017 一处表示。
- **核法 3（反例断言）**：②断言从真实 GET＋runner＋B04 域事实进入，不用恒 true 替身；③负向与正向同链判定，无旁路完成路径；④五段具名用例落在既有 §6 结构内，不新增判定面；⑤断言复用 687/688 既有恢复/重排链，不另建夹具层。
- **核法 4（供货落点）**：②新只读导出落在 crawl 既有职责文件、由组合根组装注入，无越层深引用；③无第二套状态机、第二份发布/抓取终态、补丁簇层；④追加导出有具名消费方（组合根注入），§4/§5 同步登记；⑤供货与消费只经函数签名，改法不扩散到无关域。

REMEDIATION_R6: DONE bytes=83299 lines=594 sha256=93682820ad0bdae11907ef9e1a18f8f7f54dd28d8350488781d965fd18ce087c
