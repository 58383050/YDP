# B05 M5 方案 · 整改 r1

对象：`artifacts/B05/m5-plan.md`（整改前 21536 B / SHA-256 `04cd0cf0b037781c538208ef83bb4cd6043264fb9269be042a40e9e38e4f07da`）。判据＝项目最高要求五项（派单 §0 原文照抄）；改法对齐一审报告 `m5-plan-first-review-r1.md` 与旧方案已 PASS 裁定（`artifacts/B05/construction-plan.md` §7 行 751—757 与 §8.6）。

## R1 簇数据链断裂（已修）

**改了哪节**：§2 `SIM/REPO` 契约增 `listClusters(roundId)` 读面并注明消费方；新增 `WF/VIEW 增量` 块声明 `clusterOf` 供货链；HTTP 表 `GET /api/waterfall/similarity/round` 注明 `clusters` 由 `listClusters` 供货；§1 行 676/677 同步；§4 `view.js` 职责行同步。

**改成什么**：持久簇行（017 `similarity_cluster`/`_member`）的读方固定为两处——视图侧 `sortedCards` 排序前置：组合根注入的 repository 读 latest completed round 的 `listClusters`，展开 `workIds -> clusterId` 得 `clusterOf`，传给 `clusterPriority`；无已完成轮次时空映射、退回既有 `compareWorks` 全序。HTTP 侧 `GET /similarity/round` 的 `clusters` 由同一 `listClusters` 供货。不因视图刷新重建、不由 `listPairFacts` 现算覆盖。

**为何不再违反**：§3 登记的持久簇行从无读者死数据变为有声明读方的单一持久表示（第 4 项成立）；簇分组仍是 017 一处权威，GET 与视图只读消费、不复制第二套表示（第 3/5 项成立）；依赖经组合根注入接口、单向（第 2 项成立）。

## R2 755/756 正向义务段丢失（已修）

**改了哪节**：§1 行 751/755/756；§2 `DPY/REPO` 增 `getMarker` 读面并声明 `dpy_marker` 唯一写方；§4 触碰清单增 `src/server/waterfall/filter.js`（`gates` 不触，尺寸准入只读复用）；§6 行 751/755/756 改为正向＋负向断言。

**改成什么**：恢复旧方案已 PASS 落点——755＝`DPY/MK:boundary`＋`DPY/REPO:getMarker` 供货边界值，跨批三列登记 B04 补扫入流消费（登记证据 `artifacts/B05/evidence/receipts.md`），断言 `T/I/dpy-markers.test.js::'755 边界可读'`，负向段保留「不改 B04 candidate/补扫判定」；756＝`WF/FLT:boundaryBreak` 消费该边界突破已下载/历史边界筛选，尺寸等硬准入仍 `B02/admission` 只读复用不复制，断言 `T/I/view.test.js::'756 边界突破不破尺寸'`；`seenStateOf` 生产消费方声明为 `WF/FLT` DPY 边界筛选段；`dpy_marker` 唯一写方＝`DPY/COMP:mark`（POST 确认链既有落点）。

**为何不再违反**：GM-092「此前抓取失败后又抓到的作品可进候选」与 GM-093「合格补回可突破已下载/历史边界特定筛选限制」两条正向段恢复可运行证据路径（第 1 项成立）；`getMarker`/`seenStateOf`/边界突破均为声明消费方的义务面，不再是无调用方公开面（第 4 项成立）；边界筛选落回 `WF/FLT` 既有职责、尺寸判定不复制（第 3/5 项成立）。

## R3 681 依赖错挂 @B06（已修）

**改了哪节**：§1 行 681（落点与归属列）；§2 `comparePair` 注释；§5 第 5 行拆为「可比较封面/原图事实」与「比较算法允许来源」两行＋门控约束段；§6 行 681；§8 行 1/4 与自检 #2。

**改成什么**：681 归属改为**交付（负向段＋注入缝）**——本 M 落「`comparePair` 必须注入、无缺省、不新增阈值」，负向段走 `rg "threshold|阈值"` 0 命中＋注入断言；比较算法本身按旧方案 §8.6 裁定**登记为缺口及去向**：规则原件与冻结原件均无具名实现（冻结原件仅命中 `order:quality` 查询选项），不自造算法后称沿用，登记位置＝`artifacts/B05/evidence/receipts.md`＋`artifacts/B05/evidence/open-deferred.md`（两目录均已存在）。不再挂 @B06 待依赖；`SCHEDULE.md` B06 六组 seq（708—739／795—809／740—750／1030·1031·1035／1066·1070）中仅封面缓存 740—750 与 683 的封面网络获取段相关，该依赖单独保留在 683 行与 §5「可比较封面/原图事实」行。

**为何不再违反**：`ledger/BATCH_PLAN.md` §6.1 待依赖条件 (c)（另一批明确承接运行期）不再被虚构——B06 无算法 seq，错挂消除；算法段按旧方案已 PASS 口径以缺口登记为交付形态，不以符号自测冒充算法交付（第 1/3 项成立）；注入缝无缺省实现，不为「以后可能」预置算法回退（第 4 项成立）。

## 观察处置

- **O1（已消）**：§4 末段预写 `WaterfallPage.vue`（现状 19452 B、余量 548 B）拆分触发线——超限时确认框装配拆 `dpy-confirm.js`、相似订阅与重排接线拆 `similarity-subscribe.js`，拆分随新增同批完成，不压缩、不事后拆。
- **O2（已消）**：§1 表前补缩写对照行（`SIM/*`、`DPY/*`、`WF/*`、`B02/admission`、`MIG017/018`、`T/U/T/I/T/E` 全称）；`WW/WM`（行 677）、`WW/WP`（行 688）、`AP/CM`（行 752）、`DPY/RT`（行 757）四处改写全路径并声明停用。
- **O3（已消）**：§2 `planPairs` 注明 `previousFacts`＝该画师全部 completed 逐对事实（含历史轮，跨轮复用 GM-302）；`SIM/REPO` 增 `listCompletedPairFacts(artistId)` 只读查询（复用 017 既有逐对事实存储，不新增第二套逐对事实存储）；§1 行 685 与 §6 行 685 同步跨轮复用断言。

## 五项自证

1. **功能完整**：R1/R2 恢复义务段可运行证据路径（§6 正向断言＋跨批登记证据），681＝负向段＋注入缝＋缺口登记；§1 仍 30 行全覆盖、归属三态齐全。
2. **模块化**：新增读面均经组合根注入的接口消费（无深引用、无内部字段读写）；无 `extends`；§3 状态持有者表未扩（只增读面、不改写者）；不新增超限文件。
3. **禁止补丁套补丁**：簇分组、DPY 边界、尺寸准入、比较算法各保持单一权威（017 簇表、`dpy_marker`、`B02/admission`、缺口登记），未复制判定、未建旁路。
4. **禁止给不存在的东西加判定**：`listClusters`/`getMarker`/`listCompletedPairFacts`/边界突破均有声明消费方与义务段；`comparePair` 无缺省，无生产来源前不自造算法。
5. **修改空间**：改动集中在既有契约与既有文件职责行；同一事实（簇分组、DPY 边界、逐对事实）各只有一处持久表示；§1—§8 相互引用与指纹已同步。

REMEDIATION_R1: DONE bytes=26003 lines=281 sha256=a94f0a7d1f54f104b88cc78e4bc8a49f8c8edddbab64bbf89eea384af6a815b0
