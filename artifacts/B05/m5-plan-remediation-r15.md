# B05 M5 方案整改 r15（二审全量 r4 FAIL/2 → F01／F02 闭合，O1—O2 随改）

- 对象：`artifacts/B05/m5-plan.md`。基线＝二审全量 r4 候选 **115442 B／652 行／SHA-256 `6b229aff6e7e144d5a54d49608011d68adadcc2ff60fd8db5f0e4f7c3f6d070c`**。
- 按 F01 → F02 → O1 → O2 顺序逐条落盘（O2 清理先于指纹重算执行，因指纹口径须在无控制字符的文本上取值）；终态 `m5-plan.md` 整文件实测 **121418 B／667 行／SHA-256 `59e8fab34898ad88ff692aa0a94a43bd4962cebde14b5fd363b06ff9cc1c90eb`**（与本报告末行一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=121302 lines=666 sha256=57ee1cfc…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。

## F01（阻断闭合）：reordered 只判「同一最终成员下完成前后的实际顺序」

- **改了什么**：①`completeRound` 的 `reordered` 语义钉定＝orderChanged(完成前实际全序, 完成后实际全序)——两份序列都由 `orderOf({artistId, 最终簇})` 对**同一最终成员**求值（完成物化前/后各一次），只反映簇排序造成的实际顺序变化；**成员新增（扩员）不构成 reordered=true 的事实**；②`orderOf` 的 clusters 改**必传无缺省**（不允许静默回退别的轮次簇——重排判定只能比较同一最终成员下完成前后的实际全序）；③`orderChanged` 注释钉定输入契约：beforeKeys＝完成物化前对同一最终成员求值的实际全序、afterKeys＝完成物化后同一成员实际全序，成员集不同的两个序列不构成重排证据（普通入流保位归 G14/RUN-02）；④组合根装配注释同步（完成前后两份实际全序、成员增长不算重排）；⑤`orderKeys` 消费方注释同步；⑥runPending 调用契约重写：完成物化前先对同一最终成员求 beforeKeys（新增成员按既有排序事实入位）、完成物化后求 afterKeys，普通入流新增成员（扩员页按既有排序事实入位、无簇置换）→ 同序 → reordered=false 只完成/不刷新/不回顶/仅通知；真正簇置换才 true；建轮冻结的 base_order_keys 仅作轮次审计事实、不再作为重排比较输入。
- **落在哪**：`m5-plan.md:88-89`（completeRound reordered 语义）、`:157-159`（orderOf clusters 必传）、`:130-134`（orderChanged 输入契约）、`:102-103`（组合根装配）、`:245-246`（orderKeys 消费方）、`:224-230`（runPending 判定契约）。
- **验收**：§6 688 重写（`:612`）：`::'688 普通新增完成不误报重排'`——真实 GET→admission→engine 回执→gates→普通 refresh→runner 完成→SSE 消费进入（比较器替身可控延迟与 no_match，不预填 released/completed 轮）：O@10、N@20 最终 no_match；N 发布沿普通 refresh 保位取得 [O,N]；T_old 真实重试结束后 C settle → 完成前实际全序 [O,N]、完成后同序 → **reordered=false** → 只通知完成、不刷新、不回顶（SSE 载荷 reordered=false）；`::'688 真正簇置换仍重排'`——N 与 O 最终 match 成簇且簇块落点使实际顺序变化 → true → refresh＋不保锚点＋回顶各 1 次；失败／未提交不登记分支保留。§6 689（`:613`）补「通知准确，非仅唯一」——普通新增同序完成 reordered=false、真置换 true。

### F01 改后 reordered 的比较输入（完成前后各自取哪份事实）

**完成前**：`orderOf({artistId, 最终簇})` 在最终物化**前**求值——最终成员＝冻结∪扩员（同一批已确定），新增成员按既有排序事实（displaySource、compareWorks、无簇时原位）入位，得实际全序 beforeKeys；**完成后**：`buildClusters` 最终物化写入 017 后，`orderOf({artistId, 最终簇})` 对**同一成员集**再求值得 afterKeys（簇块放置按定位时间变化才会移位）。两份序列成员集相同——`orderChanged` 全等比较只对「簇排序造成的顺序变化」敏感：普通新增（no_match、无簇）两序相同 → false；真簇置换（match 成簇、定位时间改变块位置）→ true。建轮冻结 base_order_keys（成员可能只有 [O]）不再进入比较。

## F02（阻断闭合）：重扫前提按「本轮真实历史范围」（批次交集）求值

- **改了什么**：①前提重写——「该轮无**属于本轮的历史重扫**进行中」：判定＝本轮候选作品 (source, workId) 与某重扫轮 H 的 crawl_work 登记行求**批次交集**；交集非空且 H 的重扫队列仍有 queued/running → 前提 false（GM-325「本轮历史重扫（如有）已完成」）；**仅存在于更早轮次、与当前轮候选无登记交集的旧重扫队列项（如重启后 queue.recover 回 queued 的 E_H）不属于本轮历史范围，不阻塞当前轮**（GM-326 独立新轮不等无关旧轮恢复）。实现用既有 repository 读面（候选行与 H 登记行求交集），不建轮映射缓存。②GM-326 语义落实句补「重扫阻塞只按本轮批次交集生效，无关旧队列不进判定输入」。③§6 683 补具名断言 `无关旧轮重扫不阻塞变体`：H/E_H 均 failed_retryable → startup.register 建独立增量轮 C（scheduler 不复用 failed_retryable 的 H）→ 同一次 register 的 queue.recover 把旧 E_H 回 queued → C 处理 F 失败、自动重试取得 S（全部必要 peer 成功）→ C 任务失败走入口 1：C/S 成功回执为真且 C 候选与 H 登记行**无批次交集** → 前提 true（旧 E_H queued 不阻塞）→ S 合法发布（因 F 残留如实 partial_released）、F 不发布、H 仍 failed_retryable 且未关闭、不发 C 整轮 complete；反向保留「C 自身所含历史重扫未完成（批次交集非空）仍阻塞」；任务阶段退出/startup 恢复变体：入口 4 按同一批次交集前提重判。
- **落在哪**：`m5-plan.md:410-411`（前提批次交集定义＋GM-326 落实）、`:607`（§6 683 无关旧轮变体断言）、`:649`（§8 功能完整行同步）。

### F02 改后如何区分「本轮历史重扫」与「无关旧队列」（读哪个字段）

读 **crawl_work 登记行的轮归属事实**：本轮（C）的候选作品行 `(source, workId)` 是否同时出现在重扫轮 H 的 `crawl_work` 登记行集合（即 H 当年登记过同一作品）——交集非空＝该重扫覆盖本轮候选所属作品＝「本轮历史重扫」，H 的队列 queued/running 时阻塞；交集为空＝旧重扫只覆盖更早轮次作品、与本轮候选无关＝「无关旧队列」，一律不进 C 的前提判定。不读画师全域队列状态、不按队列项创建时间猜、不建轮映射缓存——分组与交集都以既有 crawl_work.round_id/artist_id/source/work_id 列求值。

## O1（随改）：getLatestCompletedRound 确定性排序键

- **改了什么**：`:66-67` 注释补「按 completedAt 最大取最新完成轮；同刻并列按 roundId 最大，可重复得到同一结果」——消费约束与 §6 676 交错例（先建后完成的 S1 被选中）一致，不引入新时间戳/缓存。
- **落在哪**：`m5-plan.md:66-67`。

## O2（随改）：§6 控制字符及断行清理

- **改了什么**：清除了 r13 写入过程中产生的 2 个 BEL（0x07）与同批损坏的 `\advance(B)`／`\gates.recoverPartialRelease()`／`\roundSettledOf(R,A)`／`\scheduler.complete` 等转义名（全部恢复为反引号包裹的合法行内代码）；§6 683 行在多次字节级修复中被拆断且夹带空行与重复片段——已整行重建为单行表格行，恢复全部具名变体（进入即启动／准入后发布前接缝／单作品页内新新对／逐对失败重试／跨平台必要对／少数持续失败部分先行发布／无关旧轮重扫不阻塞／共享轮变体含入口 1-4／重启断言四条／完成闸总断言），断言内容与 §2.4 四入口契约一致；清理后实测 BEL=0。
- **落在哪**：`m5-plan.md:607`（§6 683 整行）；全文件 BEL 计数=0（本报告实测）。

## 五项要求逐条表态（每项改法逐条一句，不总括）

- **F01 重排判定口径**：②③两份比较序列都由唯一权威排序函数 orderOf 对同一最终成员求值，判定单点在 orderChanged，前端/B08 不再造判定；④before/after 求值时点写实（完成物化前/后），无第二份排序权威；⑤base_order_keys 降级为审计事实一处声明，判定契约单点。
- **F02 批次交集前提**：②③前提读既有 crawl_work 登记行求交集，复用同一画师域推进内核与唯一 applySimilarity，无第二发布器/映射缓存/定时补洞；④交集判定有具名消费方（入口 1-4 同一前提）与 §6 683 双向断言（阻塞与不阻塞两态）；⑤前提定义一处、四入口共用，不新增并行表示。
- **O1 排序键**：②③④仅签名说明精度（completedAt 最大＋roundId 并列），无新载体；⑤与既有 getLatestRound 建轮序口径并列一处注释。
- **O2 清理**：②③④只清损坏字节与断行、恢复既有断言文本，不改语义不删合法内容；⑤683 行单行重建，断言与 §2.4 同源。

REMEDIATION_R15: DONE bytes=121418 lines=667 sha256=59e8fab34898ad88ff692aa0a94a43bd4962cebde14b5fd363b06ff9cc1c90eb
