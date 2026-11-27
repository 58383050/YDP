M4_PLAN_FIRST_REVIEW_INC: PASS/6

# B05 M4 方案一审增量 r2（只读）

审核对象：`artifacts/B05/m4-plan.md`（v2，46208 B，373 行，SHA-256 `65b4cc3fcc26187864bf56e17a282f501c3fccfaf40f38bf9ae64c66841ffb73`）
前序：`artifacts/B05/m4-plan-first-review-r1.md`（v1 37866 B / SHA-256 `8688af3a…c11ac`，`FAIL/3`＋O-1—O-21）
换席说明：r1 由 intl3 席出具，会话点数耗尽不可续；v1 字节未提交、仓内与 `/d/tmp` 均无副本，故差异核对以 r1 报告所引行号与原文为唯一 v1 侧状态源。
判据＝项目最高要求五项（AGENTS.md 顶部原文）。审核方式：逐条回义务原文（`D:/tmp/b05-m4-obligations.md`）、既有导出面源码、`artifacts/B05/m2-seq-table.md`、冻结原件实读，不以方案自洽为判据。
范围：只判增量（F-1／F-2／F-3 闭合、O-1 消除、增量是否破坏 2—5、有无范围外夹带）。gate 不涉代码，未跑；四校验器与本审无关。

结论：**PASS／0 阻断，6 项新观察（均不阻断）**。F-1 三处契约逐条回指既有唯一实现；F-2 承接段在 §0／§4.1／§4.2／§5.4／§6 五处成链，与 `m2-seq-table.md` 行 2/5/6 及冻结原件一致；F-3 取 B 案后提示状态只有一个持有者、写点可执行；O-1 的矛盾句已删且与既有 651 路径实读一致。

---

## 1. 差异面核对（v1 → v2，按 r1 引用锚反查）

| r1 引用（v1） | v2 现文 | 变更 | 归属 |
|---|---|---|---|
| §5.2 L155／L160／L165—L167 | §5.2 L152—L184（整段重写） | 展示来源谓词、`versions` 键名、未知 outcome 语义 | F-1 |
| §4.1 L89（`PreviewToolbar` 职责） | §4.1 L89（标签区＋作品 ID＋原站链接＋「本文件不拼 URL」） | 职责扩写 | F-2 |
| §4.2 无 `external-links.js` 行 | §4.2 L105 新增 `external-links.js` 增量行；标题 14→16；删 `domain.js` 重复行改表下注记（L113） | 新增外链构造行＋计数修正 | F-2＋O-4 |
| §5.4 L224「标签只读渲染」 | §5.4 L236「文本只读＋点击外链」、L237 新增「作品 ID」不变量 | 语义拆分 | F-2 |
| §6 L260 B05-R3 断言 | §6 L274 增两条点击断言；L275 新增 seq 2／5／6 行 | 断言补齐 | F-2 |
| §2 L50（`WaterfallPage.previewNotice`） | §2 L50 改 `PreviewDialog.notice`；§4.2 L106 `WaterfallPage`「不持提示文案」 | 持有者更换 | F-3 |
| §5.4 L212—L215（无写点） | §5.4 L217「无 notice prop」、L219 `data … notice`、L221—L223 唯一写点与销毁语义 | 事件契约重写 | F-3 |
| §6 L234／L238（691／695） | §6 L248／L252「dialog 内出现…关闭即清空」 | 断言改写 | F-3 |
| §5.4 L220（滚动不变量自相矛盾） | §5.4 L232（关闭不新增滚动／F5 沿用 651 `scrollIntoView`／仅禁新增 `scrollRestoration`、`beforeunload`） | 矛盾句删除 | O-1 |
| §5.4 `linkHref` 单值 prop | L225 props 删 `linkHref`；L226「外链不占 prop」 | 删除 | O-16（F-2 推论） |
| §9 P1—P12 | L348 新增 P13（标签外链绝对化＋`encodeURIComponent`） | 新增 `[选择]` | F-2 推论 |
| §10／§11 | L356—L360 表态、L367—L373 修订史＋五项复表态 | 随增量改写 | F-1/2/3 |

**范围判定**：以上变更全部落在 F-1/F-2/F-3/O-1 及其直接推论（O-4、O-16 是 r1「建议 r2 一并处理」的观察；P13 是 `tagHref` 新增后必填的 `[选择]` 记录）。全文无新增章节、无新增端点、无新增文件、无 `extends`、无对 19 seq 范围或依赖顺序的改写，**未见范围外重构**。交接文字「只修 F-1/F-2/F-3＋O-1」与 §11 实际清单不完全一致（见 O-r2-6），但差集不构成夹带。

**核对限制（据实声明）**：v1 字节不可得，本节的「无其他改动」是「r1 全部引用锚逐一反查＋全文结构扫描」的结论，不是字节级 diff。若作者另有未在 §11 登记的改动且 r1 未引用，本审无法发现；此项随二审全量兜底。

---

## 2. F-1 闭合（§5.2 现行文 vs 既有实现）

| # | v2 现文 | 既有实现（实读） | 判定 |
|---:|---|---|---|
| 1 | L168—L169：② 的唯一取值面＝`waterfall/sort-key.js:9 displaySourceOf(facts.versions, priority.pick)`；「谓词只在该处一份；`hd.js` 不自写 `isValid`、不复制 P>Y>D」 | `sort-key.js:9—13`：`pick('image', (source) => sources.some((row) => row.source === source && row.status !== 'unavailable_confirmed'))`；`priority.js:85—90` 签名 `pick(dimension, isValid)`，`isValid` 由调用方提供 | **闭合**。`priority.pick` 的 `isValid` 实参由 `displaySourceOf` 单点给出，`hd.js` 零谓词；`versions` 行自带 `source`＋`status`，`some` 谓词可直接消费 |
| 2 | L155—L157：`versions: [{ source, sourcePid, page_key, content_key, status }]`，「行键名即 `failure.js#samePage` 的入参契约：直取，`hd.js` 不做二次映射」 | `failure.js:12—16` 读 `a.page_key`／`a.content_key`；`failure.js:58—61 previewFallbackPermitted` 直接调 `samePage`；`work_version`（`versions.js:31`）持有 `source/source_pid/content_key/page_key`，`work_source` 持有 `status`（`availability.js:5`）——两表按 `(source, source_pid)` 可并成该行形状 | **闭合**。`samePage` 成立；`tests/integration/platform/row13-cross-source.test.js:285` 的既有用法（同页 p1 跨源→许可）与本形状一致。B05-R2 正向断言可运行 |
| 3 | L172—L174：`isTemporaryOutcome(o) = try { classifyOutcome(o) === 'temporary' } catch { false }`；未知/非白名单语义固定为「非临时、不回退、不 500」；不复制 `TEMPORARY`、不改 `failure.js` | `failure.js:19—33`：白名单＋`/^http_5\d\d$/`→`temporary`，`source_confirmed_deleted`→`permanent`，其余 `throw`；`failure.js:45` `outcomeFromResponse` 对非 2xx 产出 `http_<status>` | **闭合**。`http_404` 等值真实可达（`outcomeFromResponse` 明写），catch 不是死分支；`failure.js` 零改动，B02 语义未被动 |

F-1 附带核对：`createHdFetcher` 的注入面 `{ factsOf, priority, clients, session, readBytes, now }` 与 `pixiv.js:35 origin`／`:61 fetchIllustPages`、`yandere.js:50 fetchPosts`（`{ok,outcome,works[]}`，元素含 `fileUrl`）、`sessions.js:12 usableSession`（返回含 `cookies`）逐项对得上；`clients('P').origin` 实值 `https://www.pixiv.net`（无尾斜杠，`${origin}/` 拼接无重复符）。无新增导出面调用错误。接入方式的措辞问题见 O-r2-2，outcome 生产点见 O-r2-1。

---

## 3. F-2 闭合（M2 移交的详情外链段）

| r1 要求 | v2 落点 | 判定 |
|---|---|---|
| §4.2 增 `external-links.js` 增量行 | L105：`tagHref(card, tag)`（Y `/post?tags=`、D `/posts?tags=`，原件 `:9283`／`:9287`；P 无分支→`null`）＋`openTagPage(card, tag)`（与 `openSourceWork` 同一动作面）＋作品 ID 复用 `sourceWorkHref`、不拼 `/post/show/<pid>` | **闭合**。既有 `external-links.js:13 sourceWorkHref`／`:19 openSourceWork` 原样复用；`displaySourceRow`（`waterfall-model.js:34—39`）供 `originUrl`／`source`，无第二条 origin 事实 |
| §4.1 `PreviewToolbar` 职责 | L89：「标签区（原文＋译文＋标签外链）、作品 ID 链接、原站链接…；**本文件不拼 URL**（三类外链一律取自 `external-links.js`）」 | **闭合** |
| §5.4 只读限定 | L236：「`原文 [ 译文 ]` 的**文本只读**…点击标签＝新标签打开该标签在对应站的列表页…不改筛选、不新增搜索、不改 `prefs`、不离开软件内瀑布流；无 href 时不渲染可点元素（不猜 URL）」；L237 作品 ID 不变量 | **闭合**，「只读渲染」与「点击外链」的冲突已拆为「文本只读／动作外链」 |
| §6 B05-R3 两条新断言 | L274：「点击标签 → 对应站标签列表」「点击作品 ID → 原作品页」；L275 seq 2／5／6 行：`window.open` 实参＝`<origin>/post?tags=`（Y）或 `<origin>/posts?tags=`（D）、**P 0 命中不渲染**、作品 ID＝该来源行 `origin_url`、当前页 URL/筛选/`items` 不变、不新增搜索模块 | **闭合**（证据锚 `T/E/tag-display.spec.js`、`T/U/external-links.test.js` 均在既有目录 `tests/e2e/waterfall/`、`tests/unit/waterfall/`） |
| 与 `m2-seq-table.md` 行 2/5/6、`fill.json` 一致 | §0 L20 承接行明写「`m2-seq-table.md` 行 2/5/6…`fill.json` seq 2/5/6 `status=未实现`、去向 `@B05/M4`」，落点指向 §4.2 `external-links.js#tagHref`＋§4.1 `PreviewToolbar` | **一致**，无改判、无二次延期 |

冻结原件复核（`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:9282—9290`）：`toTagsPage` 内 `store.isYKSite`→`/post?tags=`、`isDanbooruPage()`→`/posts?tags=`、其余平台无动作；`toPidPage` 仅 Y/K 且固定 `/post/show/<pid>`。方案以「展示来源行 `origin_url`」承接作品 ID（D 也放行），这是 M2 已交付并有两审证据的实现，不是本 M 新造，且避免复制原件 URL 形状；P 不渲染与原件「无分支即无动作」同义。判定不阻断。

---

## 4. F-3 闭合（提示状态的唯一写路径）

- **二选一**：取 **B 案**（dialog 局部态）。§2 L50 持有者＝`PreviewDialog.vue` 的 `notice`；§4.2 L106 `WaterfallPage`「**不持提示文案**」；§5.4 L217 `<PreviewDialog :cards :start @close @download>`「无 notice prop」；L219 `data index/scaleOn/notice`。
- **唯一写点可达**：L221—L223「`PreviewImage` 的 `error(reason)` → `'animatable_excluded'`／`'preview_fetch_failed'`／`'not_ready'` 映射为如实文案；下载回执（@B06）同样本地写；组件销毁即清空，不上抛 page」。子→父 emit 是 Vue 既有通道，写点存在且唯一。
- **无两处持有**：`grep previewNotice` 全文只剩 §11 修订史一行（历史说明），代码面零残留；page 侧无 `notice` prop／无副本。
- **断言对齐**：§6 L248（691）「dialog 内出现如实原因文本；关闭重开后该文本为空」、L252（695）「dialog 内出现『动画类已排除』文案（关闭即清空）」——与持有者一致。

三项均成立，F-3 **闭合**。`error(reason)` 的 reason 产出方式与下载回执的归属措辞见 O-r2-4／O-r2-3，不改变「单一持有者」结论。

---

## 5. O-1（滚动不变量）

v2 §5.4 L232 现文：「关闭预览**不新增任何滚动调用**（不 `scrollTo`、不 `scrollIntoView`、不写 `scrollTop`）；F5 沿用 651 既有锚点路径（`WaterfallPage.vue:150` 的 `el.scrollIntoView({block:'center'})`＋`payload.anchor`），不另立恢复策略；仅禁止**新增** `history.scrollRestoration`／`beforeunload` 写入（现状 `src/` 两字样为 0，施工后仍须为 0）」。

实读核对：`src/web/waterfall/WaterfallPage.vue:150` 确为 `if (el) el.scrollIntoView({ block: 'center' });`；`grep -rn "scrollRestoration\|beforeunload" src/` 命中 **0**。两句各自限定场景（关闭预览／页面重载），不再互相否定；§6 行 663 的断言（`scrollRestoration==='auto'`＋位置与 651 锚点一致）有了可承接的既有路径。**矛盾消除**。

---

## 6. 观察项（6 条，均不阻断；建议施工前顺手补一句）

**O-r2-1｜`outcome` 的生产点未在契约里点名。** §5.2 只给 `isTemporaryOutcome(outcome)`，`outcome` 从哪来未写（L173 注释举例提到 `outcomeFromResponse`，但不构成契约）。既有唯一映射是 `failure.js:38` `outcomeFromResponse(httpGet 结果)`；若施工自造字符串，就会与 B02 分类器分叉。建议 §5.2 加半句：「`outcome = outcomeFromResponse(httpGet 结果)`（唯一映射，不另拼）」。

**O-r2-2｜`displaySourceOf` 的接入方式与 §10「hd 只依赖注入面」措辞不一致。** §5.2 L168 直调 `waterfall/sort-key.js:9`，意味着 `hd.js` 对 waterfall 域有静态 import；§10 L357 却写「`hd` 只依赖注入面」。导入的是导出纯函数、不深引用内部字段，**不构成第 2 项违规**，但两句需选一写死：静态 import 并删该措辞，或把 `displaySourceOf` 列入 `createHdFetcher({ …, displaySourceOf })` 注入面（与 `priority` 同处）。另：`displaySourceOf` 返回 source 名而非行，取行仍需一次 `versions.find(r => r.source === ds)`——不复制谓词，可接受；若求一处表示，可在 `sort-key.js` 现有私有 `selectedRowOf` 上开一个导出，但属增量面扩张，不作要求。

**O-r2-3｜下载回执的归属措辞冲突。** §5.4 L218 写 page 的 `download(req)`「**唯一执行接缝：当前仅回执**『下载（档位 N）执行未接入（@B06）』」，L222 又写「下载回执（@B06）**同样本地写**」且 L217 明写「无 notice prop」。持有者唯一（dialog），state 无两处，但两句字面对冲：page 产生的回执没有下传通道。建议按 §2 口径统一为「page 只收请求、回执在 dialog 内本地写」，删掉 L218 的「仅回执」。

**O-r2-4｜`error(reason)` 的 reason 产出方式未写，695 的文案有不可达风险。** `PreviewImage` 若用 `<img src=url>`，`onerror` 拿不到 HTTP 状态，无法区分 415（`animatable_excluded`）／502（`preview_fetch_failed`）／未就绪。建议在 §5.4 明写「组件以 `fetch(url)` 取字节＋`URL.createObjectURL`，据 `status` 映射 reason」（顺带满足关闭时 revoke）。契约已把 reason 枚举写死、实现路径唯一，故判观察不判阻断。

**O-r2-5｜原件行号偏移 1 行。** `toTagsPage` 的 Y 分支 `window.open` 实际在 `:9284`（`:9283` 是 `if (store.isYKSite) {`），D 分支 `:9287` 正确；`m2-seq-table.md` 行 2 同样写 `:9283`。建议统一改为区间 `:9282—:9288`，避免施工按单行定位落空。不影响语义（路径取值已由 P13 与 L105 写死）。

**O-r2-6｜交接声明的修改面窄于实际。** 派单文字称「只修 F-1/F-2/F-3＋O-1」，§11 另登记 O-4、O-16、P13。三者分别属 r1「建议 r2 一并处理」的观察、F-2 的直接推论（单值 `linkHref` 无法承载多外链）、`tagHref` 新增后必填的 `[选择]`，均非产品结构改动，**不判夹带**；但后续交接/汇报应以 §11 为准，避免「声明面＝审核面」失真。

**存量观察（不重复计数，作者已声明本轮不改）**：O-2（预取入口未标 `[选择]`）、O-3（`[选择]` 表无独立「替代方案」列）、O-5（`readBytes` 提供方）、O-6（cache/hd 构造点与单例）、O-7（`WaterfallPage.vue` 17265 B 余量——施工期超限主风险，须按功能预拆）、O-8（`preview-model`/`CardActions`/`panel-stream`/`store.js` 的「只认导出面」逐项声明）、O-9（键盘防抖与 `isTriggerEvent` 守卫）、O-10（697 布局模式范围）、O-11（移动端浮动标签条）、O-12（远端 HD 实测结论）、O-13（列数控件保存路径）、O-14（`raw:true` 声明）、O-15（单页卡 `pageKey` 空串归一）、O-17（本地文件无 `contentType` 的嗅探）、O-18（`VDialog` 滚动锁）、O-19（663 采样点与容差）、O-20（「纯查表」措辞）、O-21（证据锚缩写路径）。按 r1 口径留施工期或后续轮次处理。

---

## 7. 五项表态（只对 v2 增量）

| 项 | 表态 | 依据 |
|---|---|---|
| 1. 功能完整 | **未破坏，且补了两处缺口** | F-2 让 `m2-seq-table` 行 2/5/6 的义务段在本 M 有实体＋可运行断言（§6 L275）；F-3 让 691/695 的提示有唯一写点（§6 L248/L252）；F-1 让 B05-R2 与展示来源按字面可施工（§5.2 L168—L174）。19 seq 落点与 §7.1 归属未变 |
| 2. 模块化 | **未破坏（一处措辞待统一）** | 依赖面全部回指既有导出（`priority.pick`／`sort-key.displaySourceOf`／`failure.samePage`／`failure.classifyOutcome`／`sourceWorkHref`）；提示状态单持有者；新文件零 `extends`；`versions` 直取既有列名，不新增第二套形状。O-r2-2 仅为「注入 vs 静态 import」表述不一致 |
| 3. 禁止补丁套补丁 | **未破坏** | 展示来源谓词、故障分类、URL 构造、标签外链、作品 ID 链接各只有一个实现点；`failure.js`／`priority.js` 零改动只消费；`tagHref` 在既有 `external-links.js` 内落地，不新建并列模块 |
| 4. 禁止给不存在的东西加判定、校验 | **未破坏** | `isTemporaryOutcome` 的 catch 对应 `outcomeFromResponse` 真实可产出值（可达分支）；P 标签 `null` 不渲染而非造 URL；未新增端点/字段/兼容层；`previewNotice` 旧持有者已删净 |
| 5. 必须留下良好的修改空间 | **未破坏（余量风险仍在）** | 标签 URL／提示文案／滚动策略各一处；改动面仍为既有单点文件。O-7 的 `WaterfallPage.vue` 余量与 O-6 的缓存构造点未处理，属施工期风险，不在本轮增量内新增负担 |

---

## 8. 结论与重审范围

**M4_PLAN_FIRST_REVIEW_INC: PASS/6。**

- 阻断：**0**。F-1／F-2／F-3 三项闭合，O-1 矛盾消除，未发现范围外重构。
- 观察：新增 6 条（O-r2-1—O-r2-6），均为「补一句/改一处措辞」级别；其中 O-r2-4（`error(reason)` 产出方式）建议施工前落实，否则 695 的 dialog 文案存在不可达风险——但契约已给死 reason 枚举、实现路径唯一，故不阻断。
- 存量观察 18 条按作者声明留待施工期或后续轮次，本审不重复判定。
- 口径：本报告只判方案增量，不构成 M4 收口、不构成功能已实现；未修改 `m4-plan.md` 与任何代码。
- 下一步：一审 PASS 且候选一致（SHA-256 `65b4cc3f…f41ffb73`）→ 二审**全量第一轮**。若二审前方案字节再变，按内容层回本席增量复审，不得带旧 PASS 进二审。
