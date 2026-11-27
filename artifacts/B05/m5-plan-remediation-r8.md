# B05 M5 方案整改 r8（二审增量 r7 FAIL/2 → F2／F4 闭合，O1—O2 随改）

- 对象：`artifacts/B05/m5-plan.md`。基线＝二审 r7 候选 **87883 B／610 行／SHA-256 `c164adb415643a8a2354410ddc29414c250b5f4bfdb1e3352487f64d8addd7e0`**。
- 按 F2 → F4 → O1 → O2 顺序逐条落盘；终态 `m5-plan.md` 整文件实测 **91752 B／619 行／SHA-256 `184dced84f135333260b7bc8d7abd9624f36a280ef65b83d12c5b2c8259378f6`**（与本报告末行一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=91638 lines=618 sha256=8863488c…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。
- 派单所列「O3／O4 按报告原文逐条落实」：二审 r7 报告「阻断与观察」段仅含 **O1、O2** 两条观察，无 O3／O4 条目；r6-O3（crawl/repository.js 20 KB 施工前预拆）已经 r7 报告核证「已落实」（方案 `:449-450`／`:480`／`:501` 保持不变），本轮无需改动。

## F2（阻断闭合）：所属轮身份同时覆盖「已开始未发布」与「已完成可消费」

- **改了什么**：`relatedRoundOf(artistId)`＝该画师在 `crawl_work` 的**最新登记行**（任意 `release_state`——candidate/gate_pending 表达「已开始、尚未发布、仍待做」，released/partial_released 表达「已完成仍可按身份消费」）所属抓取轮；查询改名 `latestCrawlRoundForArtist`（M5 追加的画师维度只读导出，读 B04 既有登记行事实，不复制状态机、不增映射缓存）。排序键钉定＝登记行主键 `crawl_work.id`（登记序单调，010 既有事实，无新时间戳）。null 语义＝该画师在 crawl_work **无任何登记行**（从未被任何抓取轮登记）→ 无所属范围 → `roundSettledOf(null)=true`；有登记行的所属轮内自身残留仍按画师维度口径阻断。runPending 的 null 扩展说明同步修正（原「建轮时不存在未 settle 抓取轮」表述作废）。§6 684 断言链整体重写：原「C2 已发布且结束后 GET 得 S2」保留，新增 ②C2 尚未发布变体（b 仍 candidate/gate_pending、旧 C1 有残留或已 settle 均不回退、不为旧范围新建完成轮）与「零发布首轮等待」全链（输入→查询→身份→等待→完成后唯一完成）；排序键断言覆盖同作品跨轮重登记与关闭轮。§7 选择行改法与备选列补 r6/r7 反例；§4／§5 供货行与内部顺序同步改名。
- **落在哪**：`m5-plan.md:148-156`（relatedRoundOf 定义＋排序键＋null）、`:153-162`（roundSettledOf null 语义）、`:89-92`（组合根装配）、`:199-201`（runPending null 扩展说明）、`:560`（§6 684 行：零发布首轮等待＋未发布变体＋排序键断言）、`:592`（§7「相关整轮身份取法」）、`:449`（§4）、`:489`（§5 供货行）、`:501`（§5 内部顺序）。

### F2 零发布首轮反例改后如何走（输入 → 查询 → 身份 → 不完成／完成后唯一完成）

1. **输入**：画师 A 的 C2 已有合法 candidate 页 N（任务 running／failed_retryable、必要相似未完成、C2 无任何已发布行）；C1（若有）保留已发布 a 与 N1 失败残留。
2. **查询**：GET → `latestCrawlRoundForArtist(A)` 按 `crawl_work.artist_id` 过滤、按行主键 id 取最新登记行——N 的 candidate 登记行属 C2 → **身份＝C2**（不再因零发布得 null，也不回退 C1）。
3. **身份**：无 running 相似轮绑 C2 → 新建 S，冻结 `relatedRoundId=C2`；`cardsOf(A)=[]` → 冻结成员空、planPairs 空。
4. **不完成**：`roundSettledOf(C2, A)`＝false（A 在 C2 有未定任务／candidate 残留，画师维度口径）→ 页对空集与 settle 未满不同时成立 → 不发 complete、不回顶、不报完成（断言 `m5-plan.md:560`「684 零发布首轮等待」）。
5. **完成后唯一完成**：N 重试成功 → admission 落账 → gates 发布 → C2 settle → 同一 runner 入口扩员（N 经 `releasedPagesOfRound({crawlRoundId:C2, artistId:A})` 入最终成员）→ 按簇物化协议构簇 → 唯一 complete。

## F4（阻断闭合）：簇物化／演进协议——同一权威处理新事实与复用事实

- **改了什么**：runPending 簇物化协议重写为「逐组演进＋完成物化」双时点、**同一纯函数**：①逐组——每对经 executor.ensure 落账后，对当前轮次成员＋已知全部页对事实（当轮 `listPairFacts` ∪ `planPairs.reused` 的 completed 命中）重跑 `SIM/CLUS:buildClusters`，结果**整体替换**本轮 similarity_cluster 行（saveCluster 系列唯一写点；并簇随演进收敛——A×B 后再 B×C 收敛为 A/B/C，不停留首版），簇集合变化才发一次 similarity-group（GM-301 按真实簇事件）；②完成——settle＋扩员＋页对全终态后，对最终成员＋全部事实再跑一次同一纯函数并整体替换，随后 listClusters → orderKeys → orderChanged → completeRound。原「只在逐对路径写新簇、完成只读不重写」作废——全复用零 pending 轮（无逐对触发）、admission 已完成 O×N（runner 不调比较器）、恢复轮无 pending 均由**完成物化**形成完整本轮簇；「轮内不动旧页」保留（running 期 view 仍读上一完成轮簇）；不复制旧簇、无第二份权威（017 簇行唯一持久权威，两时点同一纯函数、结果确定性）。§3 簇生命周期格、§6 断言（676 全复用经真实 runner 得 A/B＋并簇演进、678 admission 已完成事实仍构本轮簇、688 扩员/重启一致＋group 真实事件＋终态后唯一 complete、687 无 pending 恢复轮仍成簇）同步；§1 684 落点补簇物化协议。
- **落在哪**：`m5-plan.md:180-184`（逐组物化＋真实簇事件）、`:195-198`（完成物化）、`:432`（§3 簇生命周期格）、`:552`（§6 676：全复用经真实 runner＋并簇演进）、`:554`（§6 678：admission 已完成事实仍构本轮簇）、`:573`（§6 688：扩员/重启一致＋group 真实事件）、`:575`（§6 687：无 pending 恢复轮仍成簇）、`:22`（§1 684 落点）、`:24-25`（§1 685/687 落点措辞）。

### F4 全复用零 pending 的簇从哪来（谁在哪个步骤写本 roundId 的簇）

**完成物化步骤**：runner 在「页对全终态＋该画师该所属轮 settle＋扩员完成」之后、`completeRound` 之前，对**最终成员**（冻结＋扩员增量）与**已知全部页对事实**（当轮 `listPairFacts` ∪ `planPairs.reused` 命中的历史 completed——R2 的 A×B 即在此）重跑一次 `SIM/CLUS:buildClusters`，结果整体替换**本 roundId** 的 similarity_cluster 行（saveCluster 系列是簇行唯一写点）→ `listClusters(R2)` 非空含 A/B 连续簇 → view 取 R2 得 A/B。逐组路径（每次页对落账后同一纯函数重算＋整体替换）覆盖有待执行配对的轮；两时点共用同一权威，复用事实与新事实都进入同一物化输入，不复制旧簇、无第二权威（`m5-plan.md:195-198` 协议、`:552` 断言）。

## O1（随改）：排序键钉定

- **改了什么**：身份解析排序键明写＝`crawl_work` 登记行主键 `id`（登记序单调，010 既有事实），不新增时间戳/映射缓存；§6 684 身份排序键断言覆盖同作品跨轮重登记（新轮新行 id 更大）与所属轮已关闭（登记行仍在、身份不消失）。
- **落在哪**：`m5-plan.md:148-156`（定义）、`:560`（断言）、`:592`（§7 取法）。

## O2（随改）：下游引用与画师范围短语同步

- **改了什么**：`listPairFacts` 注释「消费方＝SIM/RUN 完成时 buildClusters/orderChanged」随 F4 恢复成立（完成物化重新消费该函数与 reused）；§6 687/688 断言的「相关轮」简述改为「该画师该所属轮」；§1 687 落点同步。无第二查询、第二簇或完成链。
- **落在哪**：`m5-plan.md:69-70`（消费方注释，随 F4 一致）、`:573`（688）、`:575`（687）、`:24-25`（§1 落点）。

## 五项要求逐条表态（每项改法逐条一句，不总括）

- **F2 身份源改最新登记行**：②身份只经 `crawl/repository` 画师维度只读查询注入，runner 不触 crawl 内部表；③身份即既有 `crawl_work.round_id`＋主键 id 排序事实，无第二权威、无映射缓存、无兼容映射；④`latestCrawlRoundForArtist` 有具名消费方（建轮幂等键＋完成/恢复同一协议），null 分支对应真实「从未登记」输入；⑤身份定义一处、发布前/后同一规则覆盖，不牵动簇与配对契约。
- **F4 簇物化协议**：②物化输入全部来自显式注入/派生只读面（listPairFacts∪reused＋成员），runner 不暗查别域表；③同一 buildClusters 纯函数两时点共用、017 簇行唯一持久权威，无复制旧簇、无补丁簇层；④逐组与完成两个时点均有具名读写方与 §6 断言（全复用/admission 复用/并簇演进/重启一致），无不可达分支；⑤簇演进规则单点在 buildClusters，逐组与完成只是同一函数的两个调用时点，成员/资格/页对事实表示不变。
- **O1 排序键**：②③④用既有主键 id 事实、无新载体与新判定面；⑤排序键一处定义，断言与定义同源。
- **O2 下游同步**：②③④仅措辞与断言范围对齐现契约，不新增接口；⑤恢复/重排断言与 §1 落点指向同一画师维度协议，无第二份表示。

REMEDIATION_R8: DONE bytes=91752 lines=619 sha256=184dced84f135333260b7bc8d7abd9624f36a280ef65b83d12c5b2c8259378f6
