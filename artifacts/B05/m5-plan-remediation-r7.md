# B05 M5 方案整改 r7（二审增量 r6 FAIL/2 → F2／F3 闭合，O1—O3 随改）

- 对象：`artifacts/B05/m5-plan.md`。基线＝二审 r6 候选 **83299 B／594 行／SHA-256 `93682820ad0bdae11907ef9e1a18f8f7f54dd28d8350488781d965fd18ce087c`**。
- 本轮无中断续做，按 F2 → F3 → O1 → O2 → O3 顺序逐条落盘；终态 `m5-plan.md` 整文件实测 **87883 B／610 行／SHA-256 `c164adb415643a8a2354410ddc29414c250b5f4bfdb1e3352487f64d8addd7e0`**（与本报告末行一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=87769 lines=609 sha256=3de1eee7…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。

## F2（阻断闭合）：选择项所属轮的显式身份

- **改了什么**：轮身份源从「最新未 settle 轮」可变查询改为**该画师已发布页事实的所属轮**——`relatedRoundOf(artistId)`＝`crawl/repository.latestPublishedRoundForArtist`（M5 追加的画师维度只读查询）：取该画师 `crawl_work.artist_id`＋`release_state='released'/'partial_released'` 最新登记行的 `round_id`。身份随页事实持久——所属轮 settle/关闭后仍可取得、不回退其它残留轮；该画师无任何已发布页 → null（null 语义同步改写）。GET 幂等键、完成、恢复仍同一「画师＋冻结轮身份」协议，无第二轮权威、无映射缓存、无恒定替身。§6 684 断言链同步：③ 身份来源改为页事实并补「C2 未 settle 提前 GET（负向等待）／C1、C2 均结束／重启后交错恢复」三覆盖，⑤ null 语义对齐；§7 选择行改法与备选列补 r6 反例。
- **落在哪**：`m5-plan.md:89-92`（组合根装配 `latestPublishedRoundForArtist`）、`:147-152`（relatedRoundOf 定义）、`:153-155`（roundSettledOf null 语义）、`:551`（§6 684 行：③ 身份源＋三覆盖＋⑤ null）、`:583`（§7「相关整轮身份取法」）。

### F2 反例在改后如何走通（输入 → 查询 → 得到的轮身份）

1. **GET 建 S1**：画师 A 的已发布页 a 登记 `crawl_work(artist_id=A, round_id=C1, release_state=released)` → `latestPublishedRoundForArtist(A)`＝**C1**（查询只读 crawl_work，不看轮状态）→ 无 running 相似轮绑 C1 → 建 S1，冻结 `relatedRoundId=C1`。
2. **C1 留 failed_retryable／待发布残留**；合法新轮 C2 依 638 分派独立检索、发布 b（`crawl_work` 属 C2）、settle／关闭。
3. **之后再次 GET**：`latestPublishedRoundForArtist(A)`＝**C2**——b 是 A 最新已发布登记行，`round_id=C2` 是持久事实：C2 已关闭不使身份消失，C1 残留不参与查询；现有 running 中 S1 绑 C1≠C2 → 幂等键不命中 → **新建 S2，冻结 `relatedRoundId=C2`**（非复用 S1）。S1 仍 running、不被迁移；S2 在自身身份上等待/完成（C2 已 settle → 扩员 `releasedPagesOfRound({crawlRoundId:C2, artistId:A})` → 完成）；C2 未 settle 的提前 GET 变体得 S2→C2 且等待；重启后 S1 绑 C1、S2 绑 C2 各按 017 冻结身份恢复（断言 `m5-plan.md:551`）。

## F3（阻断闭合）：所属轮事实的画师维度

- **改了什么**：显式定义「轮身份、settled 消费的未定/发布残留、`releasedPagesOfRound` 供给的最终成员」三者**同以 `(round_id, artist_id)` 既有事实为界**：①轮身份＝`latestPublishedRoundForArtist`（按 artist_id 查，F2 已落）；②`roundSettledOf` 改为消费 M5 追加的 `roundHasUnsettledTasksForArtist(roundId, artistId)`／`countPendingWorksForArtist(roundId, artistId)`（按 `crawl_task.artist_id`／`crawl_work.artist_id` 过滤），并明确抓取轮整体计数只属 B04 `closeIfIdle` 轮次生命周期职责（全部画师终态才关轮）、不得作为该画师完成输入；③`releasedPagesOfRound` 签名增 `artistId`、行级按 `crawl_work.artist_id` 过滤；同一协议写明适用于 `admittedPagesOf`（admission 的 peer 集合不含其它画师页）。§6 684 新增真实同轮双画师断言（一个画师失败／两者全部成功／`partial_released`／重启扩员四变体）；§1 675 落点贯通「扩员供给隔离」；§4/§5 供货落点同步。
- **落在哪**：`m5-plan.md:156-162`（roundSettledOf 画师维度＋共享门槛职责区分）、`:184-185`（扩员调用带 artistId）、`:229-231`（admittedPagesOf 过滤）、`:232-236`（releasedPagesOfRound 签名与过滤）、`:551`（§6 684「共享轮按画师隔离」断言）、`:485`（§5 供货行三面同界）、`:445`（§4 crawl/repository 职责行）、`:13`（§1 675 落点）。

### F3 双画师反例在改后如何被挡（三面各一句）

- **成员面**：`releasedPagesOfRound({crawlRoundId, artistId})` 行级按 `crawl_work.artist_id` 过滤（`:232-236`），B 的页 b 不进入 A 的扩员供给 → `ensureRoundPages` 不把 b 写入 A 的 `round_page` → A 的 `listRoundPages`／`listClusters` 不含 b。
- **计数面**：A 的完成只消费 `roundHasUnsettledTasksForArtist(R,A)`／`countPendingWorksForArtist(R,A)`（`:156-162`），B 在 R 的 failed_retryable／candidate 残留不计入 A 的完成输入，全轮计数只归 `closeIfIdle` 轮次生命周期职责。
- **比较器面**：planPairs 输入页全部来自 A 自身成员（冻结＋扩员均画师过滤），且 `admittedPagesOf` 的 peer 集合同一过滤（`:229-231`）——executor 从未收到 a×b，断言在 `:551` 以真实域事实供货核验（不用预筛替身）。

## O1（随改）：§1 三处指针简述同步

- **改了什么**：685 行 cards 源改 `listRoundPages`（含扩员增量）；687 行补「settle 后沿同一扩展协议补齐最终成员」；688 行补「reordered 按最终成员已落账簇计算」。
- **落在哪**：`m5-plan.md:23`／`:25`／`:26`。

## O2（随改）：逐组落账与完成构簇时点统一

- **改了什么**：统一为一处表述——逐组：runPending 每对落账后按 `SIM/CLUS:buildClusters` 同一规则检查端点所属簇，**新成形簇经 saveCluster 落账（既有簇不重写）并即发一次 similarity-group（clusterId）**（GM-301 逐组实时更新的唯一实现）；完成：settle＋扩员＋页对全终态后**以已落账簇为最终簇权威（listClusters）**，不重跑 buildClusters、不重写簇行，直接 orderKeys→orderChanged→completeRound；§3 生命周期格同步「逐组路径唯一写点，完成时只读已落账簇」。同一构簇规则、同一持久权威，view 在 running 期仍读上一完成轮簇；无第二簇层、不删逐组更新。
- **落在哪**：`m5-plan.md:177-179`（逐组时点）、`:189-191`（完成时点）、`:423`（§3 簇生命周期格）。

## O3（随改）：crawl/repository.js 20 KB 施工前预拆

- **改了什么**：§4 给出拆分归属——实测 19819 B、余 181 B，施工前按功能边界把 port_observation 段（:263—345，约 6 KB）同批拆至 `src/server/crawl/port-observation-repository.js`（同 `task-event-repository` 组合模式，原导出面不变），拆分与画师维度只读查询追加同批完成、各文件 ≤20000 B、不事后拆；新增拆出文件职责行；近限文件段与 §5 内部顺序同步（并修正 :497 残留旧名 `latestUnsettledRoundForArtist`）。
- **落在哪**：`m5-plan.md:445-446`（§4 两行）、`:476`（近限文件段）、`:497`（§5 内部顺序）。

## 随改备注

- 指纹口径说明中的整改报告指针 r6→r7（`m5-plan.md` 尾段），同 O1 指针口径，一行改动。

## 五项要求逐条表态（每项改法逐条一句，不总括）

- **F2 轮身份源改页事实**：②身份只经 `crawl/repository` 只读查询注入，runner 不触 crawl 内部表；③身份即既有 `crawl_work.round_id` 事实本身，无第二轮权威、无映射缓存、无兼容层；④`latestPublishedRoundForArtist` 有具名消费方（建轮幂等键＋完成/恢复同一协议），非无调用方公开面；⑤身份定义一处、幂等/完成/恢复共用，不牵动簇与配对契约。
- **F3 画师维度协议**：②三面读面均为显式签名参数（artistId 入参、行级过滤），runner 不暗查别域表；③复用既有 `artist_id` 事实过滤，不复制第二状态机、不建补丁簇层；④三个画师维度查询与 `admittedPagesOf` 过滤均有具名消费方（组合根/扩员/admission），双画师断言为真实边界非虚构校验；⑤轮身份/settle/供给三面同以 `(round_id, artist_id)` 一处定义，纯函数与 017 写入不变。
- **O1 索引同步**：②③④不新增接口与判定面；⑤三处指针措辞与现契约一致，无第二份成员/重排来源表示。
- **O2 簇时点统一**：②③④同一 buildClusters 规则＋同一 saveCluster 写点，不新建第二簇层、不删 GM-301 逐组更新；⑤簇持久权威单点（similarity_cluster），完成只读已落账簇，无双写。
- **O3 施工前预拆**：②③拆分沿既有 `task-event-repository` 组合模式落回 crawl 既有职责、原导出面不变、非装修补文件；④拆出文件职责一句话、无新增判定面；⑤拆分与追加同批按功能边界完成，不压缩、不生成规避、不调阈值、不后置拆。

REMEDIATION_R7: DONE bytes=87883 lines=610 sha256=c164adb415643a8a2354410ddc29414c250b5f4bfdb1e3352487f64d8addd7e0
