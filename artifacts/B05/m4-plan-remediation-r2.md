# B05 M4 方案整改 r2 说明（v2 → v3）

对象：二审全量 r1 `M4_PLAN_SECOND_REVIEW: FAIL/4`（`m4-plan-second-review-r1.md`）列出的 S-01／S-02／S-03／S-04。
产物：`artifacts/B05/m4-plan.md` 就地升为 v3；本文件只写整改说明。**未改代码、未改测试、未改账目与勾选表。**

本说明只证明「改了哪几段、每段怎么解除阻断、四项自证」，不构成方案 PASS，也不构成 M4 收口或功能已实现。

## 1. 指纹、写入范围与重审归属

| 项 | 值 | 实测方式 |
|---|---|---|
| v2（送审候选） | 46208 B／373 行／SHA-256 `65b4cc3fcc26…1ffb73` | 二审 r1 §5 在案值，本席复核一致 |
| v3 全文（含 §11 的 v3 条目） | **62848 B／440 行／SHA-256 `b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea`** | `wc -c`／`wc -l`／`sha256sum artifacts/B05/m4-plan.md` |
| v3 正文（删去 §11 的 v3 条目后；即 §11 那句「正文…指纹」所指对象） | **59101 B／432 行／SHA-256 `89bba6f264236943c28c9c8c875981994f91e320bfaacebacfdafc1aaad9f4b0`** | `awk '/^- \*\*v3（2026-11-16/{exit} {print}' artifacts/B05/m4-plan.md \| sha256sum` |

为什么有两个指纹：§11 的 v3 条目按要求记录「字节数/行数/SHA 前缀」，而该条目一旦写入就会改变全文指纹（自指）。故条目内记录的是**条目追加前的正文**（可复算、可验证），**含条目的全文**以本表为准。两值均由命令实算，不是估算。

写入范围：只改 `artifacts/B05/m4-plan.md`，新增本说明。`src/`、`tests/`、`ledger/`、`_intake/`、`sources/` 零改动（`git status --porcelain artifacts/B05` 只有该目录整体未跟踪项，与本次无关的历史产物不在本席写入面）。

重审归属：本轮改动全部是**内容层**（接口契约、验收断言、状态持有者登记表、`[选择]`），按 AGENTS §5 应回**一审增量**，PASS 后进**二审增量**；不沿用旧 PASS。

## 2. 差异集清单（v2 → v3，逐段）

| 段（v3 行） | 改动 | 所属 |
|---|---|---|
| §0 `:20` | 外链落点补 `postPageHref`（原只写 `tagHref`） | S-01 |
| §2 `:45` | 缩放态改为 `PreviewDialog` 单点（`scaleOn`＋`scaleMode`），`PreviewImage` 只读 prop | S-03 |
| §2 `:46` | 角度行补「归零唯一写入口 `resetAngle(card)`＋调用方＝退出放大」 | S-04 |
| §2 `:50`（新增行） | 新增「列数变更信号（无值）」持有者＝`store.js` 的 `waterfallUi.columnsRevision` | S-02 |
| §2 表下注 `:53` | 说明列数信号不携带值、不是第二个列数仓库；外链两事实是只读出料（§5.5） | S-01／S-02 |
| §3 `:66`（新增 3a 行） | 平台站点 origin 依赖项（`source_adapter.target_domain`／`adapterRegistry.getState`）与消费方 | S-01 |
| §3 `:71` | `SettingsDialog` 行备注补「保存成功经既有会话态发无值信号」 | S-02 |
| §4.1 `:85` | `domain.js` 职责补注入 `siteOriginOf` | S-01 |
| §4.1 `:89`／`:90`／`:91` | `PreviewDialog`（缩放态唯一持有者、守卫与前导门、退出放大归零）／`PreviewImage`（不持缩放态、不写角度）／`PreviewToolbar`（三类外链取三个构造点、不读 `origin_url`） | S-01／S-03／S-04 |
| §4.2 标题 `:94` | 增量计数 16 → 18 | S-01／S-02 |
| §4.2 `:101`（新增行） | `view.js` 为每条 `sources` 行补 `siteOrigin` | S-01 |
| §4.2 `:104` | `http/routes.js` 构一次 `createAdapterRegistry(db)` 交域内取站点事实 | S-01 |
| §4.2 `:108` | `external-links.js` 整行重写：`tagHref` 改用 `siteOrigin`；新增 `postPageHref`；`sourceWorkHref` 语义不变；动作面按三构造点配套（新增 `openPostPage`）；明写「不再从 `origin_url` 取 origin」 | S-01 |
| §4.2 `:109` | `WaterfallPage` 订阅 `onColumnsChanged` → `fetchColumns()` | S-02 |
| §4.2 `:110` | `preview-model.js` 增量清单补 `canNavigate`、`resetAngle` | S-03／S-04 |
| §4.2 `:113`／`:114`（后者新增行） | `SettingsDialog` 列数档的保存与信号；`store.js` 计数与订阅函数 | S-02 |
| §4.2 表下注 `:117` | 列数控件形态与「保存后如何更新当前布局→§5.6」 | S-02 |
| §4.3 `:124` | `external-links` 复用行改为三构造点／三动作面；补 `adapter registry` 复用 | S-01 |
| §5.3 标题 `:199` | 「前端纯函数」→「前端模型（纯函数＋角度唯一写接口）」 | S-04 |
| §5.3 `:209`—`:212` | 新增 `canNavigate({zoomed,mode})` 与 `resetAngle(card)` | S-03／S-04 |
| §5.4 `:227`—`:231` | `PreviewDialog` data 增 `scaleMode`；`dispatch` 的守卫、两通道前导门、`zoom`/`zoom-out` 写点 | S-03／S-04 |
| §5.4 `:235`—`:236` | `PreviewImage` props 改为 `url/angle/mode/zoomed`，明写不持缩放态、不写角度 | S-03 |
| §5.4 `:237`—`:240` | `PreviewToolbar` emits 增 `zoomOut`；三个外链动作与 null 不渲染 | S-01／S-04 |
| §5.4 `:247`（新增不变量） | 「导航守卫与防抖」：`canNavigate`＋键/轮各 500 ms 前导＋工具条按钮不套门＋不恢复未实现功能守卫 | S-03 |
| §5.4 `:248` | 「缩放」：档位单点、退出放大＝`scaleOn=false`＋`resetAngle`、关闭不归零 | S-04 |
| §5.4 `:250`／`:251`／`:252` | 标签（站点取 `siteOrigin`、P 不渲染）／作品 ID（平台作品页）／原站链接（内容回链） | S-01 |
| §5.5（新增，`:255`—`:282`） | 外链两事实、三个构造点、路径表与原件行号、null 规则、反例、验收须走真实字段形状 | S-01 |
| §5.6（新增，`:283`—`:296`） | 列数「保存成功→无值信号→重读同一偏好」唯一契约与唯一性声明 | S-02 |
| §6 `:312` | 697 断言补「同一实例不重载：固定 N 立即变列／自动立即恢复断点／刷新保持」＋证据锚 | S-02 |
| §6 `:313` | 698 断言补放大态不导航、键/轮前导、正反例＋证据锚 | S-03 |
| §6 `:316` | 701 断言补「旋转→退出放大→封面与预览变换归 0＋下载 `angle=0`」＋证据锚 | S-04 |
| §6 `:332`／`:333` | B05-R3 与 seq 2／5／6 行改为站点事实口径（Y/D 的 `p.source`＝Pixiv／为空的四类输入、P 不渲染、实参站点核对）＋集成锚 | S-01 |
| §7.2 `:367`／`:371` | 负向第 8 条补站点事实；新增第 12 条（不新增第二套列数值／角度值／站点事实） | S-01／S-02／S-04 |
| §9 `:395` | P1 理由措辞：「库内只有作品页 `origin_url`」→「库内只有 `origin_url`（内容回链；P 行即作品页）」 | S-01（措辞纠偏） |
| §9 `:400` | P6 改为「退出放大经 `resetAngle` 归零」＋自证 | S-04 |
| §9 `:402` | P8 补无值信号路径与四点自证 | S-02 |
| §9 `:407` | P13 重写：站点取 `target_domain`、路径单点、`origin_url` 只作回链、原件行号精确到 `:9284`／`:9287`／`:9290`—`:9293` | S-01 |
| §10 `:415`—`:419` | 五项表态按新契约补齐依据（功能完整补四个闭环；模块化补三点登记；禁止补丁补 `canNavigate`／`resetAngle`／三构造点；第 4 项补守卫可达性与 null 规则；第 5 项把「store 零改动」改为「store 一个计数器」） | 四项（表态） |
| §11 `:433`—`:440` | 追加 v3 条目（四项改法、差异集纪律、五项复表态、正文指纹） | 四项（记录） |

**未改（逐项点名，供核）**：§5.1 端点表；§5.2 取图/缓存契约全文（含 F-1 已闭合三处：`sort-key.js:9 displaySourceOf` 取值面、`page_key`／`content_key` 键名、`isTemporaryOutcome` 的 try/catch）；§7.1 `depends` 表；§8 风险表；§9 的 P2／P3／P4／P5／P7／P9／P10／P11／P12；§6 除 697／698／701／B05-R3／seq 2／5／6 外的全部行；§2 除 45／46／50 外的全部行；§11 的 v1／v2 条目。

**无夹带声明**：本轮没有新增预览端点、没有改动下载执行段归属（仍 `@B06`）、没有改动 `@B08` 承接、没有新增视觉构件或新页面、没有为「以后可能」预置公开面。所有改动都能归到 S-01—S-04 之一（上表「所属」列）。

## 3. S-01（标签外链把回链当平台 origin）

**v2 位置**：`:105`（`external-links.js` 增量行：取 `origin_url` 的 origin 拼标签页）、`:348`（P13 同法）、`:236`／`:237`／`:274`／`:275`（标签与作品 ID 不变量、B05-R3、seq 2／5／6 行）。

**改法**

1. 新增 §5.5，把两个事实分开：`siteOrigin`＝`source_adapter.target_domain`（插件登记的平台站点，`getState(source)` 读取；缺失 → `null`），`contentBacklink`＝`work_source.origin_url`（内容回链原样）。
2. 服务端出料：`waterfall/view.js#sortedCards` 给每条 `sources` 行补 `siteOrigin`；`waterfall/domain.js` 以 `siteOriginOf` 注入（`adapterRegistry.getState(source)?.target_domain ?? null`）；`http/routes.js` 构一次 `createAdapterRegistry(db)`。§3 新增依赖行 3a 登记该事实与消费方。
3. `external-links.js` 成为三类外链唯一构造点：`tagHref`＝`siteOrigin`＋`TAG_PATH[source]`（Y `/post?tags=`、D `/posts?tags=`，原件 `:9284`／`:9287`）＋`encodeURIComponent(tag)`；新增 `postPageHref`＝`siteOrigin`＋`POST_PATH[source]`（P `/artworks/`、Y `/post/show/`、D `/posts/`，原件站点表 `:5744`／`:5789`＋构造 `:6480`）＋`sourcePid`；`sourceWorkHref` 保持 M2 语义（`origin_url` 原样）。三者无站点事实／无该站分支 → `null`，调用方不渲染。
4. 组件侧：作品 ID → `openPostPage`（平台作品页），原站链接 → `openSourceWork`（内容回链），标签 → `openTagPage`；`PreviewToolbar` 明写「不拼 URL、不读 `origin_url`」。
5. 验收：§6 seq 2／5／6 行要求 Y 与 D 各覆盖「`p.source` 指向 Pixiv」「为空」四类输入，核对实参站点 origin＝插件登记站点；原站链接实参＝`origin_url` 原样；P 标签 0 命中。证据锚＝`T/I/waterfall/external-links.test.js::'2 站点取插件登记事实'`（适配器→准入→仓库/视图真实字段形状）＋`T/U/waterfall/external-links.test.js::'2 三个构造点'`＋`T/E/tag-display.spec.js::'2 详情外链'`。

**自证（不违反第 2—5 项）**

- ② 模块化：站点事实来自既有插件注册表接口（`getState`），不新建站点表、不读适配器内部；前端只消费卡片导出字段；工具条零 URL 拼接。
- ③ 禁止补丁套补丁：`sourceWorkHref` 不覆写、不改语义；新增 `postPageHref` 是「原站作品页」这一事实的唯一实现，不是给标签链接打补丁；M2 三个消费点（`CardActions`／`CardContextMenu`）不动，不存在两套站点来源。
- ④ 禁止给不存在的东西加判定：无站点事实即 `null`，不猜域名、不退回本地相对路径；不为未实现的站（K）预置分支。
- ⑤ 修改空间：站点/路径/动作各一处；改站点只需改注册表，改路径只动 `external-links.js` 一张表。

**边界**：不追溯撤销 M2 的 PASS；改的是 M4 新增的详情外链契约。

## 4. S-02（697 列数设置缺更新契约）

**v2 位置**：`:100`／`:106`／`:110`／`:254`／`:343`（`SettingsDialog` 只写偏好、`WaterfallPage.columns` 无通知通道、697 断言无生产链、P8 未定更新路径）。

**改法**

1. 新增 §5.6：`SettingsDialog#saveColumns(value)` → PUT `/api/ui-prefs/waterfall_columns`（既有端点与 `prefs.js` 校验，`0`＝自动）→ 成功 `bumpColumnsRevision()`；失败只显示如实文案、不发信号。`WaterfallPage` 在 `mounted` 订阅 `onColumnsChanged(() => this.fetchColumns())`、`beforeDestroy` 退订；`fetchColumns()` 保持唯一读取与映射点（0／缺失 → `null` ＝断点表）。
2. `store.js`（既有登记持有者）在 `waterfallUi` 增 `columnsRevision` 计数＋`bumpColumnsRevision()`／`onColumnsChanged(cb)`，与 `crawlRevision` 同法，**不带值**。§2 新增一行登记。
3. §4.2 三行同步（`SettingsDialog` 保存与信号、`WaterfallPage` 订阅、`store.js` 新增行），计数 16→18；§3 行 8 备注补「经既有会话态发无值信号」。
4. §6 697 断言改成可运行序列：同一实例、不重载，选固定 N → 轨道数立即变 N；再选自动 → 立即恢复断点列数；刷新/重启仍按最后保存值；证据锚＝`T/E/waterfall.spec.js::'697 列数即时生效'`＋`'697 单一列数控制'`＋`T/I/prefs-restart.test.js::'697 列数 0 值与固定值'`。
5. §9 P8 补路径与自证。

**自证**

- ② 模块化：信号落在已登记的 `store.js` 持有者，跨组件不靠父子调用、不靠组件私有方法；列数值不在会话态复制。
- ③ 禁止补丁套补丁：不新建第二个列数控件、不新建偏好端点、不新建列数仓库；保存与读取仍是既有 PUT/GET 单一路径。
- ④ 禁止给不存在的东西加判定：失败不发信号（不造成功态）；不给非法值造成功路径（校验仍在 `prefs.js`）。
- ⑤ 修改空间：映射只在 `fetchColumns` 一处；改列数语义只动 `prefs.js` 校验与这一处映射。

## 5. S-03（698 漏放大态导航守卫＋键盘防抖）

**v2 位置**：`:45`（缩放态双持有者）、`:201`（`keyIntent`）、`:219`（`PreviewImage` props）、`:233`（滚轮 500 ms 但无键盘前导）、`:255`（698 断言无守卫/防抖）。

**改法**

1. 缩放态收成单点：`scaleMode` 与 `scaleOn` 同由 `PreviewDialog` 持有，`PreviewImage` 只读 props（`mode`／`zoomed`／`angle`）。守卫因此有生产读取契约，不需要跨组件私有访问。§2 行、§4.1 两个组件职责同步。
2. §5.3 新增纯函数 `canNavigate({zoomed, mode})`（原件 `:9529` 唯一实现：放大且档位≠`FitToPage` → `false`）。
3. §5.4 `dispatch(intent)`：`'prev'|'next'` 先过守卫，再过**本通道**的 500 ms 前导门（键、轮各一个门，对应原件 `onWheel`／`onKeyup` 各自 `debounce(...,500,true)`，`:9535`／`:9540`）；`'zoom'/'zoom-out'` 是状态写点。
4. 不变量新增「导航守卫与防抖」条：正例＝切回 `FitToPage` 或退出放大后恢复导航、首次事件立即生效；反例＝放大非 `FitToPage` 时键与轮均不换图、窗口内重复事件不连跳。工具条上一张/下一张是显式点击（原件放大态工具条无导航按钮），不套门。
5. §6 698 断言补两项并给证据锚（`'698 放大态不导航'`、`'698 键盘前导防抖'`、`T/U/preview-model.test.js::'698 导航守卫'`）；**不新增按键**，不恢复收藏/视频/标签导出守卫。

**自证**

- ② 模块化：守卫是纯函数、可脱离 UI 单测；档位状态单点、单向 prop 下发；不在 `PreviewImage` 与 `PreviewDialog` 各存一份档位。
- ③ 禁止补丁套补丁：守卫只有一个实现、两个通道共用；不写第二套键盘/滚轮监听。
- ④ 禁止给不存在的东西加判定：只挡真实可达的「放大非 FitToPage」；未实现功能（收藏/视频/导出）的守卫一条都不恢复；工具条按钮不加多余判定。
- ⑤ 修改空间：守卫改一处、门参数改一处；新增通道只需复用同一 `dispatch`。

## 6. S-04（701 角度归零无写接口）

**v2 位置**：`:46`（角度只读导出）、`:107`（增量清单七个纯函数）、`:234`／`:258`／`:341`（要求归零但无写入口、P6 只说「状态单点（组件内）」）。

**改法**

1. `preview-model.js` 新增导出 `resetAngle(card) -> 0`：把该卡片键置 0（`state.angles` 整体替换以触发 Vue 2 重渲），是角度归零的唯一写接口。§4.2 增量行、§5.3 函数表同步。
2. 调用方唯一：`PreviewDialog` 退出放大（`'zoom-out'`）＝`scaleOn=false` ＋ `resetAngle(cards[index])`（原件 `zoomOutImg` `:9493`—`:9496` 同行为）。§2 角度行、§5.4 组件契约与「缩放」不变量同步。
3. 明写「关闭预览只销毁缩放态、不归零角度」（原件只在 `zoomOutImg` 归零），避免施工误加第三处写点。
4. 断言：§6 701 要求「旋转 → 退出放大 → 封面与预览的旋转变换均回到 0（单位矩阵，同一 `rotationOf`）→ 下载请求 `angle=0`」；证据锚＝`T/E/preview.spec.js::'701 缩放交互'`＋`T/U/preview-model.test.js::'701 退出放大归零'`。
5. §9 P6 改为「退出放大经 `resetAngle` 归零」并给自证。

**自证**

- ② 模块化：写接口落在既有唯一持有者内，组件不碰私有 `state`；封面/预览/下载继续只读 `rotationOf`，同一事实。
- ③ 禁止补丁套补丁：没有第二套组件角度、没有「补转到 360」的旁路；不替换 M2 已收口的角度模型。
- ④ 禁止给不存在的东西加判定：只在真实出口（退出放大）写；不在关闭/切图等无规则要求处归零。
- ⑤ 修改空间：归零只在一个导出、一个调用点；日后若别处需要归零，复用同一接口。

## 7. 复核入口与实测输出

```text
$ wc -c artifacts/B05/m4-plan.md && wc -l artifacts/B05/m4-plan.md && sha256sum artifacts/B05/m4-plan.md
62848 artifacts/B05/m4-plan.md
440 artifacts/B05/m4-plan.md
b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea  artifacts/B05/m4-plan.md
$ awk '/^- \*\*v3（2026-11-16/{exit} {print}' artifacts/B05/m4-plan.md | sha256sum
89bba6f264236943c28c9c8c875981994f91e320bfaacebacfdafc1aaad9f4b0  -
```

结构校验（方案轮，未改代码；仅证明仓内结构未被本席破坏）：

```text
$ node tools/verify-batch-plan.mjs        → PASS V1–V7
$ node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05   → PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs           → PASS ZERO-READER keys=929
$ find src tests … -size +20000c | wc -l  → 0
```

未跑 `node --test`／e2e：本轮是方案文本整改，没有可执行代码变更；不把结构校验结果当功能证据。

## 8. 五项逐条表态（本报告末尾，针对 v3 增量）

| 最高要求 | 表态 | 依据 |
|---|---|---|
| 1. 功能完整 | 满足（方案层） | 四个阻断各有可运行验收锚：S-01 → §6 seq 2／5／6 行四类输入＋站点核对；S-02 → §6 697 行「同一实例即时变列／自动恢复／刷新保持」；S-03 → §6 698 行正反例＋前导门；S-04 → §6 701 行「归零后封面/预览/下载同读 0」。未交付执行段仍逐条有 `@B06`／`@B08` 归属（§7.1 未改）。 |
| 2. 模块化 | 满足 | 站点事实走注册表接口；缩放态单点、角度写接口内聚在既有持有者；列数信号在已登记 `store.js` 且不带值；零新增 `extends`；新增/改动文件均有一句职责（§4.1／§4.2）。 |
| 3. 禁止补丁套补丁 | 满足 | 三条链路都回落到既有唯一实现：站点＝`target_domain`、标签/作品页＝`external-links.js` 一张表、守卫＝`canNavigate`、归零＝`resetAngle`、列数＝`prefs.js`＋`fetchColumns`；`sourceWorkHref` 与 M2 角度模型均未覆写。 |
| 4. 禁止给不存在的东西加判定 | 满足 | 守卫只挡真实可达的放大非 `FitToPage` 两通道；外链无站点事实即 `null`、P 标签不渲染；列数保存失败不发信号；未给 K 站、未实现功能预置分支。 |
| 5. 必须留下良好的修改空间 | 满足 | 站点/路径、列数映射、档位、角度各一处；改动面＝`view` 一个出料字段、`domain` 一个注入、`store` 一个计数器、组件各一处订阅/写点；`origin_url` 与 `p.source` 只有一个语义（内容回链）。 |
