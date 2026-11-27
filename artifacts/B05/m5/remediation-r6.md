# B05 M5 方案 · 整改 r6（二审增量 r7 的 R7-01…R7-13）

判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」段，派单头已由 `tools/check-dispatch.mjs` 机检）。

- 被审对象（整改前）：`artifacts/B05/m5-plan.md`，方案 SHA `fc888957cc32fb1a9c1c5209e8678bf65eae173884fa3fd6f2ae45b079e69139`（二审 r7 记录值）。
- 整改后：正文 `bytes=303025 / lines=945 / sha256=47db5ec0ab6c8c0a0fa8506d43681c33be841aaeb02633f8c4de521aab46a84e`；整文件 SHA-256 `4800bcb47701de53d4393ed85d8ac703f926efa0ce5eca84d04a0f166407faac`；文件末行自报 `M5_PLAN: PASS-READY bytes=303025 lines=945 sha256=47db5ec0…`（独立复算一致，见 §2）。
- 处理原则：每条只用一种方式。R7-01／R7-07 取**反证**（义务段归属 @B06／@B08，按 AGENTS 收口判据第一段 ③「未交付项有具名 @Bxx 归属即不阻断本批收口」）；其余 11 条取**改法**（改方案正文，使反例在方案层不成立）。

## §1 逐条处理表

| R7 | 方式 | 反例（二审原文） | 挡住它的具名行（整改后） | 断言／依据 |
|---|---|---|---|---|
| R7-01（683/685/686/687/755/1041-07） | 反证 | 「M5 首次 GET 无生产 `warmAdmitted`／`runPending`」「逐对真实比值缺生产供给」「无用户动作时 pending→ready 无消费者」——三者均以「能取到封面字节」为前提，而取封面是 @B06 交付物 | `m5-plan.md:29`（§1 683 行归属＝`partial`，依赖点＝`factsOf`／`coverStatesOf`／`coverStatesOfPair`）；`m5-plan.md:557`（§2.4 组合根归属：`coverProvider` = **@B06**，未就位不构造 `SIM/EXEC→SIM/RUN` 与 `pairs`）；§5.1 683 行（去向后补「按 AGENTS 收口判据第一段 ③，未交付项有具名 @Bxx 归属即不阻断本批收口」） | 本批**不虚构封面获取**：无 @B06 提供方时不存在任何可取字节，`warmAdmitted`／`runPending` 无输入可消费——这是义务段的提供方缺席，不是实现被绕过。可运行证据＝§6 683 分段① `'683 未就位不构造相似域'`（组合根以 `coverProvider=null` 启动：不构造 `SIM/EXEC`／`SIM/RUN`／`pairs`，GET 正常、017 无相似轮行）。依赖批次在 `ledger/SCHEDULE.md` 登记为 @B06 |
| R7-02（681） | 改法 | 18 条向量只喂现成 `metrics`，测不出 `metricsOfPair` 没真读图 | `m5-plan.md:870`（§6 681 新增 `::'681 真实读图差异'`）；`m5-plan.md:852`（§5.2 判据改「＋真实读图差异（七项）」）；`m5-plan.md:828`（§5.1 同改七项） | 两张 32×32 PNG（A＝左半黑/右半白，B＝上半黑/下半白，方差均 ≥100），字节 base64 内嵌：断言 `metricsOfPair(A,A)` 与 `metricsOfPair(A,B)` 至少一项度量不同、`comparePair(metricsOfPair(A,B))`＝no_match、`comparePair(metricsOfPair(A,A))`＝match。自比必 hit 成立（两图均有结构、方差过首门）；**不选全白样本**：方差 0 会因规格首门 `varianceMin<100` 判 no_match，那是规格行为而非缺陷（原派单建议的全白/竖条组合正是此坑，已在行内写明）。行内并列两条判据：「向量期望由规格推导」只证判定层，「度量必须来自解码」由本条证 |
| R7-03（752/753/754/758/759/761） | 改法 | DPY 无 `accountBoundaryOf` 时路由不挂载 ⇒ 真实 POST 不可达、确认与守卫无法生产验证 | `m5-plan.md:515`（§2.3 POST 行改「**接口在任何装配态都挂载**；`accountBoundaryOf` 未注入时返回 503 `dpy_account_provider_unavailable`，类型化、无副作用」）；`m5-plan.md:29`（§1 752 行同改「缺席时路由仍挂载并返回类型化 503」）；§6 752／761 行（`'752 提供方缺席时路由仍挂载并返回类型化 503'`） | 没有提供方时**也存在的可运行段**＝右键→确认框→`confirmed!==true` 400→`anchorWorkId`／`retryOf` 校验→503 类型化；753／758／759／761 的逐账号事实段仍标「本批不交付」（§5.2 唯一载体，去向＝用户裁决/新来源），不判已交付 |
| R7-04／R7-13（688/689/1041/1068/S-01） | 改法 | `orderKeys({artistId,clusters})` 只读已发布全集，隐藏 B 后视觉同序仍报「已重排」 | `m5-plan.md:332`（§2.1 WF/ORDER 重定义：`orderKeys` ＝**瀑布流可见全序唯一实现**，内部依次 `displaySourceOf→applyBlacklist→applyDownloadFilter→applyBoundary→compareWorks→orderWithClusters`，隐藏页不在序列中）；`m5-plan.md:187`（`orderChanged` 两份入参同域、同一最终成员、同一次读数窗口）；`m5-plan.md:339`（§2.1 WF/VIEW：`sortedCards` 直接取 `orderKeys`，view 不再自行筛选/排序）；`m5-plan.md:375`（WF/REPO：已发布/待发布读面归 `crawl/repository`） | 删除第二比较域：渲染顺序与重排比较顺序同出一函数。A,X,B 且 B 被既有筛选隐藏 ⇒ 完成前后可见序均 `[A,X]` ⇒ `reordered=false`；断言落 §6 688／实际路径 |
| R7-05（688-02/689-01/1041-01/1068-01/S-02） | 改法 | 游标取 `max`，seq6 先成功把游标推过未处理的 seq5 | `m5-plan.md:684`（§2.6 补取段重写为唯一 `flushCompletedRounds(artistId)`：升序批次逐轮「范围判据→GET 核对→完成动作」，**每轮成功后才推进到该轮 `completedSeq`**，任一轮失败即停、游标不动；明确 `completedSeq` 是全表 MAX+1、逐画师不连续，故「连续」按升序列表位置判定；**绝不按 max(旧,新) 越过更小 seq**） | 游标 4、seq5 拉取失败、seq6 成功 ⇒ 游标仍 <5；重连补 5 成功后游标推进，6 已判已处理 ⇒ 完成动作只执行一次。旧路径（SSE 失败后仍推进）整句删除 |
| R7-06（684-01/X-684-01） | 改法 | 已发布 O 与未发布 N 命中且未 settle 时冻结成员不含 N，展示看不到新组 | `m5-plan.md:83`（§2.1 新增只读读面 `listLiveClusters({roundId})`：成员＝本轮成员∪已完成页对两端**已发布**页，经同一 `buildClusters` 求值；不写 017、不改成员、不参与完成与顺序判定；唯一消费方＝running 态 GET 的 `clusters`→A01）；`m5-plan.md:872`（§6 `::'684 运行时簇投影'`） | 未 settle 时 GET(running).clusters 已含 O/N 同簇（A01 可读）；真实 view 卡片顺序与锚点不变（GM-319 rule/1：逐组信号不移动卡片）；`reordered` 仍只由完成前后可见全序决定；settle 后沿既有扩员路径（原 `:287` 语义）写成员，路径不变 |
| R7-07（684-02/689-03/1041-02/1041-05） | 反证 | 右栏渲染归 @B08、离页不通知导致可见结果缺 | §1 684／689／1041／1068 行（`待依赖 @B08`）＋§5 表「右侧固定通知栏渲染 \| B08」行；§2.6「一次性消费的唯一身份＝持久游标」句（`m5-plan.md:680`） | 本批义务段收窄为：**事实**（`kind`／`roundId`／`reordered` 唯一载荷）＋**文案二选一**＋**一次性消费**（持久游标），全部可运行；可见渲染是 @B08 交付物。离页再回页不重复：游标已 ≥ 该轮 `completedSeq`，`flushCompletedRounds` 不再返回它——不依赖组件内去重表（该表已从 §3／§6 删除） |
| R7-08（683-02/688-04/X-688-04） | 改法 | (d) 例外过宽：末条一次可重试失败即放行 | `m5-plan.md:566`（§2.4 ①(d) 收紧：扫描取尽＋有成功回执之外，**还要求该组未完成集合逐件的必要页对均有终态，且至少一对 failed 且在判定时点现态仍为确定性终点**；一次可重试失败不得触发；次数与时间不作判据）；§6 688-04 行（`undecodable` 变体满足 (d)、可重试异常变体断言零发布） | 与 `:419` 同一函数同一输入：`partialReleaseEligible({roundId,artistId})` 一次求值，(d) 与 (c)② 共用「时点现态＋当前必要集合」读面 |
| R7-09（753-01/753-02/759-01） | 改法 | `:428` 把账号失败 target 标 `superseded`，与 `:471`「否则 partial/failed」冲突，失败目标丢失重试语义 | `m5-plan.md:453`（`settleTarget` 改为固定两步：①取代仲裁——仅当同键存在**更新决定**才 `superseded` 并返回；无更新决定 ⇒ `apply` 进第②步；②账号结果落 `completed` 或 `partial/failed`（可重试）；**`superseded` 只属第①步、只写仍未终态 target，账号成败一律不得判 superseded，已落 partial/failed 的行不被改写**） | A/P 账号失败、B/P 成功 ⇒ A/P 保留 `partial`（可重试）、B/P `completed`；A/P 同 seq 重试可 `apply`；判定顺序写死「先 seq 仲裁、再账号结果」 |
| R7-10（756-01/S-03） | 改法 | 补回用「作品发布时间 < 上轮开始」判定，`110<100` 落空，真实「上轮失败后才发布」被漏 | `m5-plan.md:393`（`recoveryOf` 重定义：①E 内该作品**确有被尝试过的事实**（E 轮下存在 crawl_work 行）且**无成功回执**；②E 及更早无 released；③本轮过硬准入——**发布时间不参与判定**，`posted_at` 只作展示/排序）；`m5-plan.md:893`（§6 756 行：`'756 补回按上轮失败事实判定'`） | 上轮开始 100、作品 110 发布且上轮真实取到并失败、本轮补回 ⇒ `recoveryOf=true`、可见；上轮无该作品行 ⇒ false；原 `work_source.posted_at < E.started_at` 判据在方案内已无残留 |
| R7-11（686-01/687-01/S-04） | 改法 | 任务回 `queued` 后无自主再入；`§6` 断言「D2 后无任何自主再入」与「退避再入」互斥 | §6 683 行 F13-01 段（`m5-plan.md:872` 所在行簇）改「`D2` 返回后由 `§2.4 ③` 登记的**同一**失败退避定时器续跑（5s×2ⁿ、60s 封顶，直到重扫项与普通任务都无 `failed_retryable` 才取消并停止；无第二条唤醒源、无轮询、无第二个定时器）」；§2.4 ③ 的触发条件本就含「仍有 failed_retryable **任务**」 | 无前台动作、必要对 `pending→ready` 后由唯一订阅→`warmAdmitted`＋`runPending` 继续，至少完成一次；终止边界＝无任何 failed_retryable 即取消定时器、进程退出清理——**不引入轮询** |
| R7-12（S-05） | 改法 | 冷启动阶段 `WF/REPO` 读 `gates.releaseSet` 时 gates 尚未装配 | `m5-plan.md:557`（§2.4 组合根归属新增「已发布集合读面归属（R7-12）」句：读面＝`crawl/repository.listPublishedPages(roundId)`（gates 判定所用同一查询），由 `createCrawlFoundation` 在瀑布流基础之前提供；`createWaterfallRepository` 只接收该函数、不接收 gates 实例 ⇒ 冷启动无「未装配读面」窗口，且不靠延迟绑定）；`m5-plan.md:375`（`admittedPagesOf` 同改「只经 crawl/repository 的 `listPublishedPages`／`listPendingWorks`」） | 按 §2.4 顺序构造（crawl foundation→瀑布流基础→相似域→view→crawl 引擎）无未装配读面异常；gates 的判定职责不变，查询实现只有一份 |
| R7-13（S-01/§5.2:826/判定边界） | 改法 | `§5.2` 称 `comparePair` 行「已闭合」与 681 未闭合项并存；排序存在第二比较域 | `m5-plan.md:852`（§5.2 行标题改「方案层已闭合；落码在 M5 施工，无设计缺口」，判据改「＋真实读图差异（七项）」）；排序单域见 R7-04 行（`:332`／`:187`／`:339`） | 「已闭合」只指**方案层判据齐备**，与「`comparator.js` 尚未落码」不矛盾；排序比较域只剩 `orderKeys` 一处 |

## §2 自查命令与实际输出

> 本机无 `rg`（`where rg` 无结果），下列判定一律用等价只读检索 `Select-String -SimpleMatch` 执行，命令与实际输出如实照录。

1. 旧游标路径清零（`取 max` 不得出现在补取段）：

```
Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '取 max' -SimpleMatch
→ 唯一命中 :914「两表登记行取 MAX(round_id)——…（[选择] 的备选否决说明）」
```
（`:914` 是 §7 中「不用轮创建序」的**反例说明**，不是补取实现；补取段 `:684` 已无该措辞。）

2. 旧补回判据清零：

```
Select-String -Pattern 'posted_at < E.started_at' -SimpleMatch
→ 0 命中（§6 756 行已改为「按上轮失败事实判定」）
```

3. 路由「不挂载」清零：

```
Select-String -Pattern '不挂载' -SimpleMatch
→ 0 命中
```

4. 矛盾断言清零：

```
Select-String -Pattern '无任何自主再入' -SimpleMatch
→ 0 命中（已改为「由 §2.4 ③ 同一失败退避定时器续跑」）
```

5. 判据计数一致（七项）：

```
Select-String -Pattern '七项' -SimpleMatch → 5 行：:19、:803、:828、:852、:870（均为 681 判据）
Select-String -Pattern '六项' -SimpleMatch → 0 命中
```

6. 向量计数（未改文件，仅核）：

```
comparator-vectors.json bytes=10399，'"id"' 出现 18 次 → 18 条（direct 五门、aligned 三门、串接、双未命中）
```

7. 真实读图用例名（§6 681 行内，唯一写法）：

```
::'681 真实读图差异'
```

8. 指纹门（独立复算，非读末行）：

```
body bytes=303025 lines=945 sha=47db5ec0ab6c8c0a0fa8506d43681c33be841aaeb02633f8c4de521aab46a84e
file sha=4800bcb47701de53d4393ed85d8ac703f926efa0ce5eca84d04a0f166407faac
末行 M5_PLAN: PASS-READY bytes=303025 lines=945 sha256=47db5ec0…  → 与复算逐字相同
```

## §3 未改与边界（如实登记）

- 未新增第二套阈值表、第二排序域、第二通知器、第二完成判据：`CONSTANTS` 仍唯一；顺序只有 `WF/ORDER:orderKeys` 一处；通知事实仍只有 `similarity-started/group/complete` 三类，文本仍由 `reordered` 二选一；完成仍只由 `SIM/RUN:completeRound` 一处写。
- 未以测试替身充当生产提供方：@B06／@B08 段一律标 `[待依赖]`，§6 用例明写「具名替身只作接口与编排证据，真实比较实现是本批 `comparator.js`」。
- 未虚报已交付：683／684／685／686／687（@B06）与 689／1041／1068（@B08）仍为 `partial`／`待依赖`，R7-01／R7-07 即按此反证。
- 观察项（不阻断）：`§2.1` 中 `//` 注释缩进在本轮新增行统一为单空格（与相邻 3 空格注释轻微不一致，属排版，不影响判据）。

## §4 五项逐条自证

1. **功能完整**：13 条逐条落表，每条给出「挡住它的具名行」；R7-01／R7-07 以 @B06／@B08 具名归属反证（AGENTS 收口判据第一段 ③），其余 11 条改法后反例在方案层不可达。无 seq 从 30 条中移除，§1 归属表未改行数。
2. **模块化**：可见性＋排序单向收进 `WF/ORDER`（`view` 只消费其输出）；`listLiveClusters` 为只读投影、不写 017；DPY 路由改为「恒挂载＋类型化 503」，未新增跨域 import；`superseded` 语义单点（`settleTarget`）；`recoveryOf` 单点。新增状态：无（游标沿用既有持久键，去重表删除）。
3. **禁止补丁套补丁**：删除旧判据而非叠加——游标旧「取 max＋SSE 直推」整句替换、补回旧时间窗整段替换、`orderKeys` 旧「只读已发布全集」定义整体替换、(d) 旧「不要求确定性证据」整句替换。同一规则仍只有一处权威实现。
4. **禁止给不存在的东西加判定**：删掉组件内去重表（第二个判定）；`superseded` 不再对失败终态重复判定；`listLiveClusters` 有唯一具名消费方（running 态 GET→A01）；未就位时不构造 `SIM/RUN`（不写半装配分支）。
5. **必须留下良好的修改空间**：`orderKeys` 一处改动同时服务渲染与重排比较（不再两处同步）；`recoveryOf`／`settleTarget`／(d) 各自单点；`flushCompletedRounds` 成为唯一补取入口（前端不再有「SSE 直推游标」与「分页补取」两条路径）。

M5_PLAN_REMEDIATION_R6: DONE bytes=303025 lines=945 sha256=47db5ec0ab6c8c0a0fa8506d43681c33be841aaeb02633f8c4de521aab46a84e
