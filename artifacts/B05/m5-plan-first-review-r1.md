# B05 M5 方案 · 一审全量 r1

审对象：`artifacts/B05/m5-plan.md`。实测整文件 21536 B、SHA-256 `04cd0cf0b037781c538208ef83bb4cd6043264fb9269be042a40e9e38e4f07da`，与派单候选表一致；实测总行数 260（派单写 261 属行数口径差，字节与指纹均符，不判矛盾）。判据＝项目最高要求五项（派单 §0 原文照抄）；义务判据只认 `D:\tmp\b05-m5-obligations.md`（EXPECTED=30 EXTRACTED=30 MISSING=0，62 段）。

## §总判

FAIL/3。先说核对通过的部分：§1 三十行、62 段无缺行，每行有归属；落点多数还原到现状——`src/server/waterfall/view.js:21` 已有 `sortedCards`、`src/web/waterfall/WaterfallPage.vue:317` 已有 `refreshView`、`src/web/shell/store.js:65` 已有 `waterfallUi`（新增 `waterfallRevision` 沿既有 `columnsRevision` 监听模式）、`src/web/waterfall/CardContextMenu.vue:3` 注释明确「DPY 项随 M5」预留、迁移目录现有 001—016（017/018 为下一空闲号）、`src/server/artist-panel/stream.js:34` 泛化 `event:` 帧支持单条流新增事件类、`src/server/waterfall/routes.js` 头注明确 similarity/round 随 M5 预留不预置。三处不成立：

1. **R1 簇数据链断裂**：§3 声明簇分组持久化且「不因视图刷新重建」，但 §2 `SIM/REPO` 无任何簇读面（仅 `listPairFacts`）；`GET /api/waterfall/similarity/round` 承诺返回 `clusters` 却无供货函数；`clusterPriority(aKey,bKey,clusterOf)` 的 `clusterOf` 在视图侧同样无供货链。照此方案持久簇行将成为无读者死数据（违反第 4 项）。
2. **R2 755/756 正向义务段丢失**：义务「此前抓取失败而后又抓到的作品可进候选」「合格补回可突破已下载/历史边界特定筛选限制」在薄方案中只剩纯负向断言（「不改 B04 判定」「不破硬准入」）；旧方案（已两审 PASS）的落点 `DPY/MK:boundary`（跨批登记 B04 补扫入流，断言「755 边界可读」）与 `WF/FLT:boundaryBreak` 整体消失，§4 触碰清单无 filter/gates；同时 `seenStateOf`、`dpy_marker` 全方案无声明读方。
3. **R3 681 依赖错挂 @B06**：`ledger/SCHEDULE.md` B06 六组 seq（708—739／795—809／740—750／1030·1031·1035／1066·1070）全是下载/补回/封面缓存/下载侧登记，无相似度比较算法 seq；旧方案 §8.6 已查明「综合质量/覆盖算法」在规则原件与冻结原件中均无具名实现（冻结原件仅命中 `order:quality` 查询选项），裁定「登记为缺口及去向，不自行创造算法后称沿用」。薄方案写「比较器不落本仓：由组合根注入，B06 后才具备生产输入」并归属「待依赖 @B06」——无来源可注入（与自述矛盾），B06 亦未承接（违反 `ledger/BATCH_PLAN.md` §6.1 待依赖三条件之 (c)）。

观察 3 条：O1（`WaterfallPage.vue` 现 19452 B、余量 548 B，方案只拆网络层未预写拆分触发线）、O2（`WW/WM`/`WW/WP`/`AP/CM`/`DPY/RT` 缩写未还原且 `AP/CM` 与目录不符）、O3（`planPairs` 的 `previousFacts` 范围未定义，跨会话配对复用无查询面）。五项对照：第 1 项因 R2/R3 不成立（正向义务段无可运行证据路径）；第 4 项因 R1（无读者持久化）不成立；第 2/3/5 项方案层面未见违反（无 `extends` 声明、§3 状态全登记、未发现未标 `[选择]` 的越权取舍、`compareWorks` 单一实现保留）。

## §逐 seq 表（30 行，对义务表逐行）

| seq | 判定 | 一句依据 |
|---|---|---|
| 124 | 过 | `git grep V5 -- src tests` 0 命中、`sources/` 仅登记原件属实（主控已核），义务段是交接范围约束、本仓结构性满足；§6 给机检证据，「不涉及」成立 |
| 125 | 过 | 同上；冻结原件非 V5 专属实现，交接面无 V5 专属件可剔除，「不涉及」成立 |
| 675 | 过 | `buildClusters` 输入按 `artistId` 隔离＝仅同画师比较；单测断言跨 artistId 不合并簇，义务段覆盖 |
| 676 | 观察 | 落点真实（`view.js:21 sortedCards`），但 `clusterPriority` 所需 `clusterOf` 映射在视图侧无供货链（R1） |
| 677 | 观察 | 「展开态无开关」成立，但落点缩写 `WW/WM` 未定义、簇数据进视图的读方未声明（R1/O2） |
| 678 | 过 | `clusterTime` 纯函数＋单测「旧图时间不把簇拖到旧位」，GM-033 覆盖 |
| 679 | 过 | 同函数「多新图取最新合格」＋单测，GM-034 覆盖 |
| 680 | 过 | 负向缺席＋`rg "拆簇|合簇|merge-cluster|split-cluster"` 0 命中证据，GM-070 成立 |
| 681 | FAIL | R3：@B06 无算法 seq、允许来源已查明不存在（旧方案 §8.6）、待依赖三条件不满足（`BATCH_PLAN.md` §6.1(c)），归属错误 |
| 682 | 过 | 负向缺席＋e2e「无组别标记」断言，GM-136 成立 |
| 683 | 过 | 编排段本批交付＋封面存储段 @B06，与旧方案「封面缓存存储本体归 @B06（seq 740—750）」一致 |
| 684 | 过 | group 信号实时更新＋全部配对终态才 complete；提示渲染 @B08 与旧方案「(c)＝B08 通知栏渲染本体」一致 |
| 685 | 观察 | 当轮内复用/全配对有落点，但 `previousFacts` 范围未定义，轮次终止后重进的跨会话复用无供货（O3） |
| 686 | 过 | 「不阻塞 HTTP/前台请求」＋集成断言，GM-303 后台持续段覆盖 |
| 687 | 过 | `resume`＋MIG017（迁移号属实：现目录 001—016），「未重开也自动后台继续」有重启续跑断言 |
| 688 | 过 | `orderChanged`＋`completeRound`→`refreshView({preserveAnchor:false})`（`WaterfallPage.vue:317` 现无参，加参属合理新增）；不保锚点＋`orderChanged=false` 不误报有断言 |
| 689 | 过 | 单一合并信号＋`reordered` 与实际全序一致断言；渲染 @B08 与旧方案一致 |
| 751 | 观察 | `seenStateOf` 只按持久标记、不自动写已看成立，但全方案无声明生产调用方（R2 消费链缺口） |
| 752 | 过 | `CardContextMenu.vue:3` 预留 DPY 项、右键→确认→POST 链完整；缩写 `AP/CM` 与目录不符记 O2，不影响落点成立 |
| 753 | 过 | `mark(targets)` 逐 target 独立＋集成断言「一失败不影响其余、失败可重提」，GM-045 覆盖 |
| 754 | 过 | `confirmed!==true` 400＋无撤销端点/凭据，GM-046 两段覆盖 |
| 755 | FAIL | R2：正向段「漏抓作品可进候选」无落点，只剩「不改 B04 判定」负向断言；旧方案「755 边界可读＋跨批登记」丢失 |
| 756 | FAIL | R2：正向段「补回可突破边界筛选」无落点（§4 无 filter.js），旧方案 `WF/FLT:boundaryBreak` 丢失；只剩「不破硬准入」 |
| 757 | 过 | 「成功后不发瀑布流重建请求」＋e2e items/页码不变，GM-121 覆盖 |
| 758 | 过 | `resume`＋MIG018（号属实），重启恢复未完成计算有断言 |
| 759 | 过 | `shouldApplyComputation`＋协调防旧覆盖新，断言「旧完成不得覆盖更高 id 新决定」可运行 |
| 760 | 过 | `dpy_marker UNIQUE(artist_id, platform)`＋同键覆盖断言，GM-184 覆盖 |
| 761 | 过 | `allAccountsSucceeded`＋「任一失败 status≠completed」断言，GM-185 覆盖 |
| 1041 | 过 | 随 688/689＋只发一次合并信号断言；右侧栏渲染 @B08 与旧方案（目标 seq 810/1045—1059）一致 |
| 1068 | 过 | 随 688/689 同链不建第二套；@B08 仅指通知渲染段，重排段本批已落 |

## §FAIL／观察逐条（含核法）

### R1（FAIL）簇数据链断裂：持久簇无读面，GET `clusters` 无供货函数

位置：方案 §2（`SIM/REPO` 契约只有 `listPairFacts`，无簇读面；HTTP 表承诺 `GET /api/waterfall/similarity/round` 返回 `{…, clusters}`）、§3（`similarity_cluster`/`_member` 登记为持久事实且「不因视图刷新重建」）、§1 行 676（`clusterPriority` ← `WF/VIEW:sortedCards`，其 `clusterOf` 参数无供货方）。三者合起来：要么视图/GET 读持久簇（无读面可读），要么由 `listPairFacts`＋`buildClusters` 现算（则 `saveCluster` 落账的分组决定永无读者，违反第 4 项）。

核法：方案 §2/§3 二选一并写明——(a) 增加簇读面（如 `SIM/REPO#listClusters(roundId)`），视图与 GET 消费持久簇，「不因视图刷新重建」即成立；(b) 声明 GET/视图由 `listPairFacts`＋`buildClusters` 现算，并改写 §3 中「簇分组随每个新簇实时落账」的定位（或移除持久簇表），消除无读者死数据。整改后一审增量只核这一条链。

### R2（FAIL）755/756 正向义务段丢失消费链；DPY 边界与已看判定无声明读方

位置：方案 §1 行 755/756 只写「只产出边界；不接管…」、§6 对应断言只有「DPY marker 不改 B04 candidate/补扫判定」「不改尺寸等硬准入结果」两条负向；§4 触碰清单无 `src/server/waterfall/filter.js`、无补扫/候选消费落点；§2 `seenStateOf`、`saveMarker`/`dpy_marker` 无任何声明调用方。义务表 755 正向段＝「此前抓取失败而后又抓到的作品可在重启/手动刷新后按后续补扫规则进入候选」、756 正向段＝「合格的补回/漏抓新图可突破已下载或历史边界的特定筛选限制」——两段照现方案永远产不出可运行证据。旧方案（`artifacts/B05/construction-plan.md:444-445`，已两审 PASS）对应落点＝`DPY/MK:boundary`（跨批登记 B04 补扫入流，断言「755 边界可读」＋receipts 三列登记）与 `WF/FLT:boundaryBreak`＋`B02/admission`（尺寸准入只读复用）。

核法：按旧方案 444/445 行恢复两条正向链的落点与断言——755＝DPY 产出边界值＋跨批登记 B04 补扫入流消费＋「边界可读」断言；756＝filter 的边界突破能力（只破已下载/历史边界筛选，不破尺寸硬准入，尺寸判定复用 B02 不复制）。若判断消费归属他批，则按三列登记跨批引用并相应改归属，不得以纯负向断言判「交付」。同时给 `seenStateOf`/`dpy_marker` 声明生产调用方（补扫/候选链或视图），否则删除该公开面（第 4 项）。

### R3（FAIL）681 依赖错挂 @B06：B06 无算法 seq，允许来源已查明不存在

位置：方案 §1 行 681 归属「待依赖 @B06」；§2 注释「比较器不落本仓：由组合根注入，B06 后才具备生产输入」；§5 行 5 把「比较算法输入」记在 B06 名下；§6 行 681「@B06 补证生产 comparePair 输入后再判整段」。事实：`ledger/SCHEDULE.md` B06 六组 seq（708—739 下载任务／795—809 补回任务／740—750 封面缓存／1030·1031·1035／1066·1070）没有任何相似度比较算法义务；旧方案 §8.6（`artifacts/B05/construction-plan.md:504`）已逐源核查——「综合质量/覆盖算法」在 `02_` 规则原件与授权冻结原件中均无具名实现（冻结原件仅命中 `order:quality` 查询选项，非算法），裁定为「登记缺口及去向（`EV/receipts.md`＋`evidence/open-deferred.md`），不以符号或『无用户阈值』自测证明交付，不自行创造算法后称沿用」。「待依赖」三条件（`ledger/BATCH_PLAN.md` §6.1）要求另一批明确承接运行期，B06 未承接。

核法：681 改按旧方案 §8.6 口径登记——「算法允许来源未取得→缺口及去向」，归属不得写「待依赖 @B06」；注入缝（`comparePair` 必须注入、无缺省）可保留，但须注明当前无生产来源可注、不判整段交付；后续若在允许来源中取得具名算法，再按来源登记改判。

### O1（观察）`WaterfallPage.vue` 余量 548 B，未预写拆分触发线

现状 19452 B；方案仍向其加确认框装配、SSE 订阅与 `refreshView` 接线，§7 只把网络层拆到 `waterfall-api.js`。核法：在 §4 或 §7 预写该文件的按功能拆分触发线（如确认框装配、相似订阅各自拆为独立模块），避免施工实测超限后事后拆（违反「后置修缮基线」禁令）。

### O2（观察）缩写还原不齐，`AP/CM` 与目录不符

`WW/WM`（行 677）、`WW/WP`（行 688）、`AP/CM`（行 752）、`DPY/RT`（行 757）未随薄规格给还原表；其中 `AP/CM` 指向的 `CardContextMenu.vue` 在 `src/web/waterfall/`，与旧方案缩写表把上下文菜单归 `WW/*` 不一致。核法：§1 前补一行缩写对照或直接改写文件路径。

### O3（观察）`planPairs` 的 `previousFacts` 范围未定义

§2 只有按轮的 `listPairFacts(roundId)` 与 `getLatestRound`；轮次终止后画师重进、新图入流时，「复用已完成旧旧配对」（GM-302）需要跨轮读取历史 completed 对，现契约无查询面。核法：写明 `previousFacts` 覆盖范围（当轮 vs 该画师全部 completed 对）；如需跨轮则补只读查询契约（不新增第二套逐对事实存储）。

M5_PLAN_FIRST_REVIEW: FAIL/3
