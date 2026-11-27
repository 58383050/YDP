# B05 M5 方案 · 一审增量 r2

审对象：`artifacts/B05/m5-plan.md`（整改后）。实测整文件 26003 B、SHA-256 `a94f0a7d1f54f104b88cc78e4bc8a49f8c8edddbab64bbf89eea384af6a815b0`，与派单候选一致；整改说明末行自报 `58a46124…`（末行前正文口径）与本审整文件口径不同，不判矛盾。整改说明＝`m5-plan-remediation-r1.md`；义务表仍 `D:\tmp\b05-m5-obligations.md`（30 行／62 段）。本轮只核 r1 FAIL 三条整改、改动节增量与 r1 观察 O1—O3 处置，未动节不重审。

## §总判

PASS/4。R1—R3 全部落实：簇数据链补上 `listClusters` 双消费方（视图排序前置＋GET `clusters` 供货）闭环；755/756 恢复旧方案已 PASS 的正向落点（边界供货＋跨批三列登记＋`WF/FLT:boundaryBreak`），触碰清单补入 filter.js；681 改为「负向段＋注入缝交付、算法段缺口登记」，不再虚构 @B06 承接。r1 观察 O1（拆分触发线）、O2（缩写还原）、O3（`previousFacts` 范围）整改均声称已消——O1/O3 核实已消；O2 四个点名符号已改全路径，但漏网一个 `WW/DCD`（r1 观察清单未点名，本轮记 O2）。新增字节另见 O1/O3/O4 三条观察，均不阻断：`DPY/MK:boundary` 符号未入 §2 契约、§6 新引用的 `view.test.js`（19732 B、余 268 B）未入触碰清单、缺口登记去向 `evidence/open-deferred.md` 现不存在（施工期登记载体，旧方案同口径，但整改说明「两目录均已存在」表述不准）。

## §复核表（R1—R3）

| 项 | 判定 | 一句依据 |
|---|---|---|
| R1 簇数据链断裂 | 落实 | §2 `SIM/REPO` 增 `listClusters(roundId)` 并注明双消费方；`WF/VIEW 增量` 块写明 `clusterOf` 由组合根注入的 repository 读 latest completed round 构建、无轮次时空映射退回 `compareWorks`；HTTP 表注明 GET `clusters` 由同一读面供货；§1 行 676/677 与 §4 `view.js` 职责行同步——持久簇从无读者死数据变为两处声明读方，依赖经注入接口单向（runner→view、view→REPO、REPO 不反向，无环），第 4 项恢复成立 |
| R2 755/756 正向段丢失 | 落实 | §1 行 751/755/756 恢复正向落点：751 `seenStateOf` 生产消费方＝`WF/FLT` DPY 边界筛选段；755 `DPY/REPO:getMarker` 供货边界值＋跨批三列登记 B04 补扫入流（断言「755 边界可读」）＋保留「不改 B04 判定」负向；756 `WF/FLT:boundaryBreak` 突破已下载/历史边界筛选＋尺寸硬准入 `B02/admission` 只读复用（断言「756 边界突破不破尺寸」）；§2 `getMarker` 声明唯一消费方与 `dpy_marker` 唯一写方（`DPY/COMP:mark`）；§4 增 `filter.js` 职责行且 gates 不触——与旧方案 `construction-plan.md:444-445` 已 PASS 落点一致 |
| R3 681 错挂 @B06 | 落实 | §1 行 681 归属改「交付（负向段＋注入缝；算法段缺口登记）」；§5 拆为「可比较封面/原图事实（B06 seq 740—750，只服务 683）」与「比较算法允许来源＝缺口登记」两行＋门控约束段改口径；§2 `comparePair` 注释改「无缺省实现、当前无具名生产来源不自造」；§6 行 681 与 §8 行 1/4、自检 #2 同步——`BATCH_PLAN.md` §6.1(c) 不再被虚构，算法段按旧方案 §8.6 已 PASS 裁定登记缺口及去向 |

## §义务表复核（改动涉及 seq，对义务表逐段）

§1 仍 30 行／62 段全覆盖（自检 #1 与实数一致）。改动行逐段：676 两段＝聚合优先＋同 PID 连续，落点＋断言均在；677 两段＝默认展开＋无额外点击，落点改 `WaterfallPage.vue` 渲染＋e2e；681 两段＝「沿用综合质量/覆盖算法」按缺口登记、「不额外加入用户阈值」负向交付，段段有去向；685 两段＝复用已完成旧旧配对＋新图全配对，当轮 `listPairFacts(roundId)`＋跨轮 `listCompletedPairFacts(artistId)` 双查询面覆盖跨会话复用；751 两段＝按持久标记＋不自动写已看，`seenStateOf`＋消费方声明；755/756 四段＝正向（进候选／突破边界筛选）＋负向（不代改 B04 判定／不破硬准入）齐备。无漏段、无抽样。

## §r1 观察处置核验

- **O1 已消**：§4 末段预写 `WaterfallPage.vue`（19452 B、余 548 B）拆分触发线——实测超限时确认框装配拆 `dpy-confirm.js`、相似订阅与重排接线拆 `similarity-subscribe.js`，随新增同批完成。
- **O2 已消（有漏网）**：§1 表前补缩写对照行；`WW/WM`（行 677）、`WW/WP`（行 688）、`AP/CM`（行 752）、`DPY/RT`（行 757）已改全路径并声明停用；行 754 的 `WW/DCD` 未在 r1 观察点名清单内、本轮残留，记 O2。
- **O3 已消**：§2 `planPairs` 注明 `previousFacts`＝该画师全部 completed 逐对事实（含历史轮）；`SIM/REPO` 增 `listCompletedPairFacts(artistId)` 只读查询并注明消费方（复用 017 既有逐对事实存储，未增第二套存储）；§1 行 685 与 §6 行 685 同步跨轮复用断言。

## §增量新字节观察

### O1（观察）`DPY/MK:boundary` 符号在 §1 有、§2 无契约

§1 行 755 落点写 `DPY/MK:boundary`＋`DPY/REPO:getMarker` 供货边界值，但 §2 `DPY/MK` 契约只有 `targetKey`/`seenStateOf`/`shouldApplyComputation`/`allAccountsSucceeded` 四个签名。核法：二选一——若保留符号则 §2 补签名与消费方；若边界值供货已由 `getMarker`＋POST body `boundaryWorkId` 覆盖则从 §1 删符号（避免给已覆盖职责再留一个无契约面）。

### O2（观察）§1 行 754 仍用未还原缩写 `WW/DCD`

缩写对照行未收录该符号；从 §2 组件表可辨＝`DpyConfirmDialog.vue`，语义不歧义故不阻断。核法：行 754 改写全路径，与整改 O2 声明的「停用 WW 缩写」口径一致。

### O3（观察）§6 行 756 新引用 `tests/integration/waterfall/view.test.js`（19732 B、余 268 B）未入 §4 触碰清单、无拆分触发线

新增 756 用例（夹具＋边界 marker＋筛选与尺寸双断言）几乎必然超 268 B 余量；该文件既不在 §4 每文件职责表，也无 `waterfall.spec.js`／`WaterfallPage.vue` 式的预写拆分线，属 r1 O1 同类（20 KB 纪律）。核法：§4 增 `view.test.js` 行＋预写按用例族拆分触发线，避免施工实测超限后事后拆。

### O4（观察）缺口登记去向 `evidence/open-deferred.md` 现不存在；整改说明「两目录均已存在」表述不准

实测根目录 `evidence/` 不存在、`artifacts/B05/evidence/` 下也无 `open-deferred.md`；`artifacts/B05/evidence/receipts.md` 实存。去向路径按旧方案口径属施工期登记载体、可施工期新建，不构成方案缺陷；但 §2/§5/§6 三处引用路径应统一为实际将落的载体（如并入 `artifacts/B05/evidence/receipts.md` 的缺口节），且整改说明「两目录均已存在」与实测不符，后续整改说明的事实性自报应予更正。

M5_PLAN_FIRST_REVIEW_R2_INCREMENTAL: PASS/4
