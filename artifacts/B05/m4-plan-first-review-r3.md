M4_PLAN_FIRST_REVIEW_INC: PASS/5

# B05 M4 方案一审增量 r3（整改 v3 复核，只读）

审核对象：`artifacts/B05/m4-plan.md`（v3）。指纹实算如下（含派单口径差异）：

| 项 | 实测 | 说明 |
|---|---|---|
| 全文 | **62848 B／440 行／SHA-256 `b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea`** | 与派单字节数／指纹一致 |
| 正文（删 §11 v3 条目） | **59101 B／432 行／`89bba6f264236943c28c9c8c875981994f91e320bfaacebacfdafc1aaad9f4b0`** | 与整改说明 §1／§7 一致 |
| 派单声明行数 | 740 行 | **与实测 440 行不符**（字节与 SHA 一致；整改说明亦记 440）。以实测与整改说明为准，不影响审核结论，不另计缺陷 |

前序：一审增量 r2 `PASS/6`（`m4-plan-first-review-r2.md`，v2 `65b4cc3f…`）；二审全量 r1 `FAIL/4`（`m4-plan-second-review-r1.md`，S-01—S-04）；整改说明 `m4-plan-remediation-r2.md`。
判据＝项目最高要求五项（AGENTS.md 顶部原文）。本审只判增量（I1 完备性／I2 红→绿复现／I3 消费端反证／I4 增量资格），不重判 19 seq 全表；gate 不涉代码，免跑。
证据边界：v2 被就地改写、字节不可得；差异核对＝「r2 报告所引行号与原文」＋「v3 全文结构扫描」＋「仓库源码／冻结原件实读」，不是字节级 diff（沿用二审 O-S3 的证据范围限制）。
结论：**PASS／0 阻断，5 项新观察**。四个阻断各有可执行契约、真实读面与仓库既有实现作证；未发现新增的同一事实两处持有；差异面限于 S-01—S-04 与整改说明所列段。

---

## 1. I1 改动完备性（四项逐条）

| 项 | I1 要求 | v3 落点（实测） | 判定 |
|---|---|---|---|
| **S-01** | 平台 origin 唯一来源＝`source_adapter.target_domain`；三个构造点各一处；`origin_url` 不再冒充平台 origin | 唯一来源：§3 行 3a（`:66`）＋§5.5（`:255`—`:265`）→ `createAdapterRegistry(db).getState(source)?.target_domain`；仓库实读 `009_platform.sql:60—70`（**存完整 origin 含 scheme**，种子 P=`https://www.pixiv.net`／Y=`https://yande.re`／D=`https://danbooru.donmai.us`）、`registry.js:31—34`（`getState` 为既有导出，返回整行）。三个构造点：§5.5 `:270`—`:278`（`tagHref`／`postPageHref`／`sourceWorkHref`）＋§4.2 `:108`；动作面 `openTagPage`／`openPostPage`／`openSourceWork` 同处。`origin_url` 只作内容回链：§5.4 `:252`、§5.5 `:277`、§7.2 第 12 条 `:371` | **闭合**（可执行：导出名、签名、消费方、站点值形态均已实读对得上） |
| **S-02** | 设置变更 → 存活 `WaterfallPage.columns` 的通知与读取路径；不得读私有字段 | §5.6（`:283`—`:296`）：`saveColumns` → 既有 `PUT /api/ui-prefs/waterfall_columns {value}`（`task-routes.js:52—63`，path 在 `:54`；body 为 `{value}`）→ 成功 `bumpColumnsRevision()` → `WaterfallPage` 订阅 `onColumnsChanged(() => this.fetchColumns())`；§2 `:50` 登记无值信号；§4.2 `:109`／`:113`／`:114` 登记订阅端与信号两端；§6 `:312` 给同一实例序列。仓库实读：`WaterfallPage.vue:159—167` `fetchColumns` 已是唯一读取＋映射点（`Number.isInteger(n)&&n>=1?n:null`，0／缺失→断点表）；`WaterfallMasonry.vue:41`/`:51` `columns` prop → `layout-model.js:13—20 columnCount`，prop 变化即重排；`store.js:200—210` 已有 `bumpCrawlRevision`／`onCrawlChanged`（**返回退订函数**）同型可复用 | **闭合** |
| **S-03** | 放大态守卫的实际读面（`PreviewDialog.scaleMode` 唯一持有者）＋两通道各 500 ms 前导门 | §2 `:45` 缩放态改为 `PreviewDialog` 单点、`PreviewImage` 只读；§5.3 `:209` `canNavigate({zoomed,mode})`；§5.4 `:227`—`:231` `dispatch`、`:235`—`:236` `PreviewImage` props、`:247` 不变量；§6 `:313` 正反例。仓库／原件实读：原件 `isTriggerEvent`（`:9524`—`:9533`，守卫在 `:9529`）的 `scaleOn && imgScaleState!=='FitToPage'` 分支与方案判据同义；`onWheel`／`onKeyup` 各自 `debounce(...,500,true)`（`:9535`／`:9540`），`debounce` 实现（`:5326`—`:5337`）是**前导独发**（`!immediate && func` 抑制尾发），与「首次立即生效、窗口内不连跳」一致 | **闭合**（位置表述见 O-r3-1） |
| **S-04** | `resetAngle(card)` 导出、唯一调用方、「关闭预览不归零」口径 | §5.3 `:211`—`:212`（整体替换 `state.angles`，返回 0）、§4.2 `:110`、§2 `:46`（唯一写入口＋调用方）、§5.4 `:231`／`:248`（`'zoom-out'` 置 `scaleOn=false` 并 `resetAngle(cards[index])`；关闭不归零）、§6 `:316`（旋转→退出放大→封面/预览 0 且下载 `angle=0`）。仓库实读：`preview-model.js:14` `state` 未导出、`:16` `rotationOf` 只读、`:21` `rotate90` 只累加——原缺口属实，新导出正好补在既有持有者内；原件 `zoomOutImg`（`:9493`—`:9496`）确为 `scaleOn=false; imgRotateDeg=0; clearDragEv()` | **闭合**（依据表述见 O-r3-4） |

---

## 2. I2 红→绿复现（按二审 r1 缺口逐项找反证）

| 项 | 二审 r1 所述缺口 | v3 全文反证搜索 | 判定 |
|---|---|---|---|
| S-01 | `origin_url`（适配器 `p.source`）被当平台 origin 拼标签页；`p.source` 为空时真实站点反被判无 href | `grep origin_url` 命中 14 处，逐处读：`:66`／`:108`／`:239`／`:252`／`:263`／`:275`／`:281`／`:332`／`:333`／`:371`／`:395`／`:407` 均为「内容回链」或「不得当站点」的禁止句（另 `:91` 为工具条禁令、`:434` 为修订史）；`new URL(origin_url).origin` 只出现在 `:281` 的**反例句**（原文「**不得**再把 … 当站点」）。标签/作品页构造改由 `siteOrigin`；`TAG_PATH`／`POST_PATH` 只在 `external-links.js`；四类输入（Y/D × p.source=Pixiv/空）写入 §6 `:333` 断言。原件站点语义实读：`toTagsPage`（`:9282`—`:9289`）用页面自身站点＋相对路径，`toPidPage`（`:9290`—`:9293`）同；`toDetailPage`（`:9295`）开 `postView`（site api 表 `:5744`／`:5789` 构造于 `:6480`） | **反证未找到 → 闭合** |
| S-02 | PUT 只保存，无通知；`WaterfallPage.columns` 仍是旧值到重载 | `grep "store 零改动"` = 0 命中（v2 的 §10 表述已改）；§5.6 明写「不需要重新初始化页面」；`grep columnsRevision` 命中 §2 `:50`＋§4.2 `:114`（信号无值、不落表）；§6 `:312` 断言是「同一实例、不重载」。实现前置实读：`prefs.js:41—44` 当前**拒绝 0**（`:43` 判 `value<1` → 400），v3 §4.2 `:103` 已登记「接受 0＝自动」——缺口已被方案覆盖而非遗漏 | **反证未找到 → 闭合** |
| S-03 | 键盘无守卫、无 500 ms 前导；`scaleMode` 由 `PreviewImage` 持有导致 Dialog 无法读 | `grep "仅滚轮"` = 0；`grep "500 ms"` 命中 `:229`／`:247`／`:313`／`:415`，均为「键/轮各一」；§2 `:45` 与 §5.4 `:227`／`:235` 把档位收进 `PreviewDialog`，`PreviewImage` 只读；`canNavigate` 在 §5.3 `:209` 给出完整判据。原件反例（放大非 FitToPage 仍翻页）在 §6 `:313` 有正向反例断言 | **反证未找到 → 闭合**（表述冲突 O-r3-1） |
| S-04 | 只有 `rotationOf`／`rotate90`，无归零；组件自改 transform 会分叉 | `grep resetAngle` 命中 §2 `:46`、§4.2 `:110`、§5.3 `:211`、§5.4 `:231`／`:248`、§6 `:316`、§7.2 `:371`、§9 P6、§11；`grep "第二套角度"` 仅命中禁止句。文字上不存在「补转到 360」或组件写私有 state 的替代路径 | **反证未找到 → 闭合**（依据补全 O-r3-4） |

补充：D 平台的作品页路径 `/posts/<id>` 与标签页 `/posts?tags=` 均与原件 site 表一致；P 的 `/artworks/` 与入库形状一致（`backfill.js:58` 实读 `${origin}/artworks/${illustId}`），但原件依据行号见 O-r3-3。

---

## 3. I3 消费端反证（下游是否被迫私有访问／另造事实）

| 项 | 消费点 | 读面（实读） | 是否引入第二处持有 | 判定 |
|---|---|---|---|---|
| S-01 | `PreviewToolbar` → `external-links.{tagHref,postPageHref,sourceWorkHref}` | 卡片公开载荷 `card.sources[]`（服务端 `view.js` 只读投影）；`waterfall-model.js:34—39 displaySourceRow` 既有唯一取行；工具条「不拼 URL、不读 `origin_url`」（§4.1 `:91`） | 否。`siteOrigin` 是 `target_domain` 的**只读出料投影**，不是第二个权威；`main.js:87—97` 读同一列组装客户端，来源同一 | **通过** |
| S-02 | `SettingsDialog` 保存 → `store.bumpColumnsRevision` → `WaterfallPage` 订阅 → 既有 `fetchColumns` | `store.js:200—210` 同型信号的公开函数；`WaterfallPage.vue:159—167` 既有 GET＋映射；`WaterfallMasonry.vue:41/51` 公开 prop | 否。列数值仍只在 `ui_pref` 与 `WaterfallPage.columns`；信号不带值（§2 `:50`／§5.6 `:296`）；`SettingsDialog` 的草稿是表单瞬态，不是模块级状态 | **通过** |
| S-03 | `PreviewDialog.dispatch` 读自身 `scaleOn`／`scaleMode`；`PreviewImage` 只收 props | 同一组件的 data（无跨组件私有访问）；`canNavigate` 为导出纯函数，可脱离 UI 单测 | 否。档位单点；`PreviewImage` 已不持缩放态（§2 `:45`、§4.1 `:90`、§5.4 `:235`） | **通过**（门的落点见 O-r3-1） |
| S-04 | `PreviewDialog`（`'zoom-out'`）→ `resetAngle(cards[index])`；封面/预览/下载读 `rotationOf` | `preview-model.js` 既有导出＋新导出；`cards` 是 dialog 的公开 prop | 否。`state.angles` 仍唯一（§2 `:46`）；`resetAngle` 与 `rotate90` 写同一对象，无第二份 | **通过** |

**同事实两处持有复核（逐项 grep＋结构读）**：origin→仅 `source_adapter.target_domain`；列数→`ui_pref` ＋ `WaterfallPage.columns`（信号无值）；角度→`preview-model.state.angles`；档位→`PreviewDialog`。未发现新增重复持有。

---

## 4. I4 增量资格（范围与夹带）

**变更面（逐段核对，均可归到整改说明 §2 的差异集）**

| 段 | v3 行 | 归属 | 核 |
|---|---|---|---|
| §0 外链落点句 | `:20` | S-01 | 增 `postPageHref`，无其他改写 |
| §2 缩放行／角度行／新增列数信号行／表下注 | `:45`／`:46`／`:50`／`:53` | S-03／S-04／S-02 | 只改这三行＋注；其余行逐字与 r2 引用一致 |
| §3 新行 3a、行 8 备注 | `:66`／`:71` | S-01／S-02 | 依赖表编号未重排 4—10 |
| §4.1 四行 | `:85`／`:89`／`:90`／`:91` | S-01/03/04 | 其余四行未动 |
| §4.2 标题计数＋七行（新增 view/store） | `:94`—`:115` | 四项 | 实点 18 行＝标题 18；无重复 `domain.js` 行 |
| §4.3 外链复用行＋registry | `:124` | S-01 | — |
| §5.3 标题＋两函数 | `:199`／`:209`—`:212` | S-03／S-04 | 其余函数签名未动 |
| §5.4 组件契约与不变量 | `:227`—`:253` | 四项 | `notice` 段与 F-3 结论未动；`download(req)` 回执行未动（O-r2-3 仍在） |
| §5.5／§5.6（新增） | `:255`—`:296` | S-01／S-02 | 新章，无端点/无新文件 |
| §6 五行 | `:312`／`:313`／`:316`／`:332`／`:333` | 四项 | 其余 14 行逐字未动（含 691/695 的 F-3 断言） |
| §7.2 第 8／12 条 | `:367`／`:371` | 四项 | 负向清单不扩到未要求面 |
| §9 P1／P6／P8／P13 | `:395`／`:400`／`:402`／`:407` | 四项 | P2—P5／P7／P9—P12 未动 |
| §10／§11 | `:415`—`:419`／`:433`—`:440` | 表态与记录 | 只追加 v3 条目 |

**未改段独立复核**：§5.1（端点表）、§5.2（F-1 已闭合三处：`sort-key.js:9 displaySourceOf`／`page_key`＋`content_key`／`isTemporaryOutcome` try-catch）与 r2 报告引文逐字一致；§7.1 `depends` 表、§8 风险表、§6 其余行、§9 未列项均未见语义漂移。**未发现范围外重构、未新增端点/页面/视觉体系、未改 `@B06`／`@B08` 归属。**

---

## 5. 观察项（5 条新增，均不阻断）

**O-r3-1｜S-03 的守卫落点两处表述不一致，且与原件侧边按钮行为有出入。** §5.4 `:229` 写 `dispatch` 对 `'prev'|'next'` 先过 `canNavigate`，而 `:228` 已声明「键/滚轮/Esc/工具条都汇到 `dispatch(intent)`」——按此读，工具条与侧边按钮也会被守卫挡；同节 `:247` 又写「键与轮两个窗口级通道在**进入意图分派前**过同一守卫……工具条不套该门；**守卫只作用于这两条通道**」。两句只能一真：门/守卫在通道处理器入口（与 `:247` 一致），还是 `dispatch` 内（与 `:229` 一致）。原件侧边 chevron（`:9685`／`:9688`）直接调 `showPrevPost`／`showNextPost`，**不经过** `isTriggerEvent`，放大态仍可翻页；若按 `:229` 实现，会与原件不符。建议把 `dispatch` 签名写死为带通道（如 `dispatch(intent, channel)`）或明确「守卫与门在键/轮监听入口，`dispatch` 只做意图分派」。不影响本项「放大非 FitToPage 时键/轮不换图」的可运行断言，故降观察。

**O-r3-2｜`siteOriginOf` 的注入参数与 2 个构造点未登记。** §4.1 `:85`／§4.2 `:101` 只说「注入 `siteOriginOf`」，未写 `createWaterfallView({ …, siteOriginOf })` 的签名变化；现有构造点 `waterfall/routes.js:31`（将随 `domain.js` 移除）与 `tests/integration/waterfall/_waterfall-fixture.js:40`（直接构造 view，需补注入）未列入 §8 的「调用点机械改造」。施工会先撞到夹具；建议与 §8 已登记的 4 个 `createWaterfallRoutes` 调用点并列。

**O-r3-3｜P 的作品页路径原件依据行号不精确。** §5.5 `:274` 把 `site.api.postView` 表 `:5744`／`:5789` 与 `:6480` 一起作为 P/Y/D 三行依据，但该表只有 Y（`/post/show/`）与 D（`/posts/`）；P 的 `/artworks/` 在原件 `:6370`（`https://pixiv.net/artworks/${pid}`），方案已另有 `backfill.js:58` 作入库形状依据。另 `:9290`—`:9293` 是 `toPidPage`（相对路径、仅 Y/K），而工具条实际开平台页用的是 `toDetailPage`（`:9295`，读 `postView`）。建议补 `:6370` 并把「作品页」引用改为 `:9295`＋`:6480`，避免施工按 `toPidPage` 取错语义。路径取值本身已写死，不影响 S-01 结论。

**O-r3-4｜「关闭预览不归零」的依据只写了 `zoomOutImg`，未写 M2 模型差异。** 原件 `imgRotateDeg` 是预览组件内的 `ref`（`:9474`），组件销毁即归 0；本项目按 M2 已收口的**卡片级角度**（`preview-model.js` 注释「同一张卡的封面与未来详情消费同一条记录」）保留角度，与原件「关闭即析构」不同。方案 `:248` 的「原件只在 `zoomOutImg` 归零」在单次会话内成立，但会被读成与原件完全一致。建议补半句「关闭保留角度系 M2 卡片级角度模型，非原件局部 ref 语义」，使口径可追溯。

**O-r3-5｜`PreviewDialog` 的窗口监听与门计时器销毁未写。** §5.4 只写组件销毁清 `notice`，未写 keydown/wheel 监听与两个防抖门在 `beforeDestroy` 移除/清理。若不写，重复打开会累积监听与门（同一按键触发多次导航）。建议在组件契约补一句「beforeDestroy 移除两通道监听并清各自 timer」。

**存量观察（不重复计数，本轮未改）**：O-r2-1（outcome 生产点未点名）、O-r2-2（`displaySourceOf` 注入 vs 静态 import 措辞）、O-r2-3（page「回执」与 dialog 本地写措辞，v3 `:226` 未动）、O-r2-4（`error(reason)` 的 HTTP 原因取得方式）、O-r2-6（修改面声明口径）；O-S1（F5 独立比对依据）、O-S4（`indexOfCard` 缺项回退）；O-5／O-6（`readBytes` 与 cache/hd 构造点）、O-7（`WaterfallPage.vue` 17265 B 余量——v3 又加订阅，施工期须按功能预拆）、O-8（导出面使用边界逐项声明）、O-10／O-11／O-12／O-14／O-15／O-17／O-18／O-19／O-20／O-21。另 O-r2-5 的标签行号已修（v3 用 `:9284`／`:9287`），作品页行号另见 O-r3-3。

---

## 6. 五项表态（只判 v3 增量是否破坏第 2—5 项；第 1 项只判新增契约自身可实现）

| 项 | 表态 | 依据 |
|---|---|---|
| 1. 功能完整（仅本轮新增契约） | **可实现** | S-01 站点事实可由生产者保证（`target_domain` 种子＋`getState` 导出）；S-02 通知链两端都是既有函数（PUT／`fetchColumns`／`onCrawlChanged` 同型）；S-03 守卫判据与原件 `:9529` 同义、`scaleMode` 有唯一读面；S-04 归零写接口落在既有持有者、调用点唯一；四项均有 §6 可运行锚 |
| 2. 模块化 | **未破坏** | 站点只走注册表既有导出；缩放态单点；角度写接口内聚；列数信号在已登记 `store.js` 且不带值；零 `extends`；未新增超限隐患文件（`store.js` 13412 B、`view.js` 3872 B、`external-links.js` 1403 B，`WaterfallPage.vue` 余量风险仍归 O-7）。两处措辞待收敛：O-r3-1（守卫落点）、O-r3-2（注入签名） |
| 3. 禁止补丁套补丁 | **未破坏** | `sourceWorkHref` 语义未覆写；标签/作品页/回链三事实各有单点；`canNavigate`／`resetAngle`／`columnsRevision` 各一处；`failure.js`／`priority.js` 仍零改动；未建第二套站点表、列数仓库、组件角度 |
| 4. 禁止给不存在的东西加判定、校验 | **未破坏** | 无 `siteOrigin` 或 P 无标签页 → `null` 不渲染；未给 K 站预置路径（K 无 active 作品）；列数保存失败不发信号；守卫只挡原件真实可达的放大非 FitToPage；未新增端点/字段/兼容层 |
| 5. 必须留下良好的修改空间 | **未破坏（两处需补一句）** | 站点/路径、列数映射、档位、角度各一处；改动面＝`view` 一个出料字段、`domain` 一个注入、`store` 一个计数器、组件各一处订阅/写点。O-r3-2 的夹具构造点与 O-r3-5 的监听清理属施工期必要登记，不构成多处表示 |

---

## 7. 结论与重审范围

**M4_PLAN_FIRST_REVIEW_INC: PASS/5。**

- 阻断：**0**。S-01（站点事实与三构造点）、S-02（保存→无值信号→重读）、S-03（守卫读面＋两通道前导）、S-04（归零写接口＋唯一调用方）四项均闭合；I2 逐项未找到反证；I3 无私有访问、无新增同一事实两处持有；I4 差异限于整改说明所列段与 r1 观察项，未见夹带。
- 观察：5 条新增（O-r3-1—O-r3-5），其中 O-r3-1（守卫落点与侧边按钮）与 O-r3-2（注入签名/夹具）建议在施工前落一句写死；其余为引用精确度、依据补全与销毁语义。存量观察按前序挂账，本审不重复判定。
- 口径：本报告只判方案增量，不构成 M4 收口或功能已实现；未修改 `m4-plan.md`、未改代码/测试/账目。
- 下一步：按 AGENTS §5 链型，一审增量 PASS 后进**二审增量**（二审 r1 已为全量，故本轮不重跑全量；二审全量 FAIL 数＝4≠1，不适用「单条 FAIL 直达全量」例外）。二审前如方案字节再变（当前 `b916d63c…d564ea`），按内容层回本席增量复审，不得带旧 PASS 进二审。
