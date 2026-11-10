# B03 M5 账目回填报告（51 行 fill.json + 勾选表 + 派生表）

- 执行席：本会话（账目回填执行 Agent，中文）；日期：2026-11-09。
- 依据：本派单五项最高要求（`AGENTS.md` 顶部）＋ `ledger/BATCH_PLAN.md` §6.1 ＋ `artifacts/B03/m04-fillback-report.md`（口径先例）＋ `artifacts/B03/construction-plan.md`:583（M5 = 51 条）＋ `artifacts/B03/m05-build-report.md`（§0 MANIFEST `c0974bf4…`、§2 落点表）。
- 产物：`artifacts/B03/fill.json`（51 行改判）、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（46 行三列回填）、`artifacts/B03/rule-table.md`（派生，重导出）、本报告。
- 未触碰：`src/**`、`tests/**`、`ledger/**`、`sources/**`、`tools/**`、一审/二审报告（`git status` 实测：`src/` 最新 mtime 18:44、`ledger/` 11-08，本轮写盘均在 21:5x）。

## §0 开工核验（快照与哈希链）

| 项 | 路径 | SHA-256 | 字节 |
|---|---|---|---:|
| 改前 fill 快照 | `artifacts/B03/snapshots/fill-pre-m5-fillback.json` | `b6755c494a9fffaa242ff8f6e8b9d46f0f5781521b5787f884c4b0a8ee4bb429` | 290070 |
| 改前 CSV 快照 | `artifacts/B03/snapshots/csv-pre-m5-fillback.csv` | `516c0e89d6ebb319e7d6033ef9ce6e0d0a463a32f1ca99cd4da67e9759523b24` | 250703 |
| 改后 fill | `artifacts/B03/fill.json` | `e71b05a10c279c5878675157d63216b11e2b86bee74051ccb129590358ee80fd` | 330327 |
| 改后 CSV | `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `4d77deac4e61646a848cd8e0d367905c6d0fc9d765d0c133991347dc1eb14cab` | 277108 |
| 派生表 | `artifacts/B03/rule-table.md` | `ef58dddc484932ec5b8f3768127866e7e281613cc1ba4a4b1dda3683ef09ec35` | 498967 |

开工条件核对：

1. 快照 `fill-pre-m5-fillback.json` 哈希 = 改前 `fill.json` 现值（`b6755c49…429`，290070 B）——照实快照工作区既有未提交改动，未还原、未比 git。
2. 勾选表现件哈希 = 派单给定 `516c0e89d6ebb319e7d6033ef9ce6e0d0a463a32f1ca99cd4da67e9759523b24`（250703 B）——**相符，允许开写**。
3. M5 候选链复算：25 文件逐个 SHA-256 与 `m05-build-report.md` §0 全表一致，`MANIFEST c0974bf4eaf2224530b44d0b479e202c795c6e45bc43fc52616b621f484a737a` 复现成功。

回填可重放方式（本轮实际执行顺序）：从 `snapshots/` 复原两文件 → `python -B artifacts/B03/_m5_apply.py`。脚本声明表中的 51 行即唯一事实源；`fill.json` 的 `ev` 为「继承 r8 文本 + 本轮 M5 追加段」，追加段以 `M5 回填(2026-11-09)：` 开头，逐行可辨归属。

## §1 覆盖清单（51 条，三处来源一致）

`construction-plan.md`:583 的 M5 行与 `m05-build-report.md`:5 的账目行完全一致，`fill.json` 中 loc 归 M5 的行与之一一对应（无多、无缺）：

```
3、10、26、45、66、74、119—123、126、127、129、143、185—196、465—471、
480、500—501、505—513、1004—1008   （51 条）
```

计数核对：1+1+1+1+1+1+5+2+1+1+12+7+1+2+9+5 = 51。M6 的行（`construction-plan.md` M6 行）零触碰：本轮 `fill.json` 改动集合与上表逐条相等（`changed=51`，脚本实测）。

## §2 两次机械扫描（回填前执行，写入本报告）

### 2.1 扫描①：末跳符号的生产读点（非定义行）

统计口径：`src/**` 内出现该符号的行数减去 1 行定义（`export function`/`const` 定义行）。全部 > 0，即「已实现」行都存在本批生产消费方，不是只有规格函数＋单测。

| 末跳符号 | src 命中 | tests 命中 | 非定义生产读点 |
|---|---:|---:|---:|
| `hoverNames` | 3 | 6 | 2 |
| `sourceLabels` | 4 | 0 | 3 |
| `uidMatchIds` | 2 | 0 | 1 |
| `formatFetchDate` | 2 | 0 | 1 |
| `exceptionIds` | 2 | 0 | 1 |
| `focusNextException` | 2 | 0 | 1 |
| `scheduleLeave` | 2 | 0 | 1（模板绑定） |
| `leaveException` | 3 | 0 | 2 |
| `showExceptionNotice` | 3 | 0 | 2 |
| `toggleOther` | 2 | 0 | 1 |
| `parseHash` | 7 | 5 | 6 |
| `openTarget` | 4 | 0 | 3 |
| `ERROR_STATES` | 4 | 0 | 3 |
| `listArtistPanel` | 3 | 25 | 2 |
| `createPanelRoutes` | 3 | 6 | 2 |

### 2.2 扫描②：M5 导出符号的读者档位（ZERO_READER / TEST_ONLY / PROD）

20 个导出符号，**全部 PROD**（`src` 非定义读点 ≥ 2），**0 个 ZERO_READER、0 个 TEST_ONLY**：

| 导出符号 | 定义 | src 非定义读点 | tests 读点 | 判定 |
|---|---|---:|---:|---|
| `ERROR_STATES` | `src/web/artist-panel/RowStatus.vue:38` | 3 | 0 | PROD |
| `sourceLabels` | `src/web/artist-panel/SourceButtons.vue:95` | 3 | 0 | PROD |
| `togglePanel` | `src/web/shell/store.js:26` | 3 | 1 | PROD |
| `setPanelOpen` | `src/web/shell/store.js:30` | 2 | 0 | PROD |
| `getPanelUi` | `src/web/shell/store.js:35` | 4 | 0 | PROD |
| `setPanelMode` | `src/web/shell/store.js:40` | 4 | 0 | PROD |
| `setPanelSearch` | `src/web/shell/store.js:51` | 3 | 0 | PROD |
| `setPanelSort` | `src/web/shell/store.js:57` | 2 | 0 | PROD |
| `setPanelScroll` | `src/web/shell/store.js:61` | 2 | 0 | PROD |
| `setPanelPopover` | `src/web/shell/store.js:67` | 5 | 0 | PROD |
| `setViewingArtist` | `src/web/shell/store.js:71` | 2 | 0 | PROD |
| `showExceptionNotice` | `src/web/shell/store.js:77` | 2 | 0 | PROD |
| `clearExceptionNotice` | `src/web/shell/store.js:83` | 2 | 0 | PROD |
| `bumpReviewRevision` | `src/web/shell/store.js:91` | 2 | 0 | PROD |
| `onReviewChanged` | `src/web/shell/store.js:97` | 4 | 0 | PROD |
| `getReviewFilter` | `src/web/shell/store.js:103` | 2 | 0 | PROD |
| `parseHash` | `src/web/shell/routes.js:5` | 6 | 5 | PROD |
| `openTarget` | `src/web/shell/routes.js:29` | 3 | 0 | PROD |
| `listArtistPanel` | `src/server/artist-panel/query.js:10` | 2 | 25 | PROD |
| `createPanelRoutes` | `src/server/artist-panel/routes.js:9` | 2 | 6 | PROD |

`togglePanel` 的 1 处 `tests` 命中是夹具注释引用，不影响 PROD 判定（src 读点 3）。

### 2.3 甲类（否定型/保留型义务）缺席扫描（本轮实跑，均 0 命中）

| 扫描 | 命令 | 结果 |
|---|---|---:|
| 无独立左主导航容器 | `grep -rnE "v-navigation-drawer\|nav_drawer\|navigation-drawer" src/` | 0 |
| 不重算列数/列宽 | `grep -rnE "offsetWidth\|clientWidth\|columnCount\|grid-template\|columns" src/web` | 0 |
| 草稿不持久化（D003） | `grep -rnE "localStorage\|sessionStorage" src/` | 0 |
| 左侧无「新增 N 位」计数 | `grep -rnE "新增[^\"]{0,4}位" src/web/artist-panel/ src/web/shell/` | 0 |
| 账号按钮不出网 | `grep -c "href" src/web/artist-panel/SourceButtons.vue` | 0 |
| 无 252px 展开层 | `grep -rnE "252px" src/` | 0 |

「252」的唯一命中是深色 token：`src/web/shell/tokens.json:16-17` 的 `"surface": "#252525"`／`"appBar": "#252525"`，是**十六进制色值、不是像素宽度**；报告据此判「无 252px 左侧展开层」，与 seq 129 判定一致。

## §3 逐行判定（51 行）

判定口径：**按义务段判、不按整条判（段级最严）**；分支 D——甲＝否定型/保留型义务，缺席可证即满足，不要求生产调用链；乙＝正向行为义务，须本批存在 `入口 → … → 承载符号` 生产链，规格函数＋单测不算。待依赖须 (a)(b)(c) 三条齐（(a) 本批该做的已交付、(b) 本批已有可运行交付且生产链在、(c) 他批明确承接运行期），缺 (b) 只能判未实现并做三列跨批登记。

每行的完整 `loc`／`ev` 原文在 `fill.json` 同 seq 行（本轮实读源码后写入，未引用施工报告的完成声明）；下表给义务段、承载符号、状态与依据。ev 中出现的 `文件:行` 全部在 §3.2 列出原文，可逐条回查。

| seq | G | 义务段（甲/乙） | 交付事实（承载符号） | 状态 | 依据 |
|---|---|---|---|---|---|
| 3 | G-CAND-03 | ①「对已核实来源账号允许直接打开其来源主页」保留跳转（乙）②不臆造/不跳他画师、不新增自动识别绑定合并、不借机开 F17（甲） | 行内 P/Y/D：`ArtistRow.vue:47-48` → `SourceButtons.vue:14-35`（`<a>` 无 `href`）；编号 `SourceButtons.vue:95-115` | 待依赖 B02、B12 | (a) 渲染已交付；(b) `ArtistPanel.vue:58-69`→`ArtistRow:48`→`SourceButtons:14-35`；(c) B02 主页 URL 权威字段、B12 回扫。甲段：`href` 0 命中 |
| 10 | G-CAND-14 | ①不新增批量识别/预览/入库（甲）②维持单次输入→核验→人工确认入库（乙，URL 半边缺） | `onSubmit:352-365` → `identifyByUrl:367-389` → `SearchCandidates.vue:82-100`（`POST /api/identify` 单次） | 待依赖 B02 | (a) 单次链已交付；(b) `PanelHeader`→`onSubmit`→`identify`；(c) URL 权威结构归 B02（`identify.js:45-46` 注释「只有平台+UID 时没有可核实的 URL 结构」）。甲段：批量入口 0 命中 |
| 26 | G-CAND-31 | ①名称/别名累积、改名留痕（乙）②行内悬停显示其他名称（乙）③不显示改名时间/证据、不建前端专页（甲） | `001_identity.sql:8-19`（kind 三值＋唯一 current）；`repository.js:111-118`（旧 current 降 former）；`names.js:88` `hoverNames`；`ArtistRow.vue:110-115` `nameTitle` | 已实现 | 末跳 `hoverNames` src 读点 2；悬停只读 `formerNames/platformNames`，无时间字段 |
| 45 | G-CAND-50 | 甲「不增加在画师列表直接打开 1an 画师根目录的独立功能」＋保留「GM-114 单图定位继续有效」 | 无承载（刻意缺席）；M5 新增 11 组件后复扫 | 已实现 | 甲段：`画师根目录\|openRoot\|资源管理器\|shell.open\|explorer` 0 命中；保留段载体在 B05（三列：源 45｜目标 696｜B05） |
| 66 | G-CAND-72 | ①按平台＋稳定 UID 精确只读定位（乙）②无副作用（甲）③重复 UID 只读并列、不择一写入 | `UID_QUERY:142`；`uidMatchIds:421-434`；`applySearch:390-420`；`focusSingleHit:435-439` | 已实现 | 只做等值比较＋命中定位；该段只 1 个 GET、无 POST |
| 74 | G-CAND-80 | ①固定 YY.MM.DD（乙）②只取已确认正常来源成功结果（乙）③无可靠记录显示 `--`（乙）④不额外抓取/不建统计页（甲） | `formatFetchDate:75-81` ← `fetchDate:116-121` ← 模板 `:39` | 待依赖 B04 | (a) 渲染已交付；(b) `ArtistRow.vue:39`→`:117`→`:75-81`；(c) `lastSuccessAt` 由抓取轮次产出归 B04（`ArtistRow.vue:87` 接缝注释） |
| 119 | G-CAND-126 | ①500px 左侧覆盖式、不改 #app/顶栏宽度、不重算列数列宽（乙＋甲）②关闭不跳页、不重置筛选与勾选（乙）③P/Y/D、P1/P2、单账号不加 1、不凭相似合并（乙＋甲） | `<aside class="artist-panel">`:6-12；CSS `:647-661`；`cssVars:264-281`；`tokens.json:23` `panelWidthPx: 500`；`closePanel`（`App.vue`） | 已实现 | 位置＝fixed＋宽度变量；乙段生产链在；甲段 `offsetWidth\|clientWidth\|columnCount\|grid-template\|columns` 0 命中 |
| 120 | G-CAND-127 | ①状态在名称主行、不增第二行（乙）②只取既有可信数据、不新增审核按钮/抓取（甲）③三态底色＋异常优先＋不隐藏文本（乙）④排队中不染成扫描中（乙） | `ArtistRow.vue:104-109` `exception`/`scanning`；模板 `:7-11`；CSS `:144-149`；`tokens.json:34-39`；`RowStatus.vue:7-20` | 待依赖 B04 | (a)(b) 齐（`ArtistPanel:58-69`→`ArtistRow:40-44`→`RowStatus:7-20`）；(c) `entry.tasks` 归 B04（GM-223＝seq 629）；`pendingArchive` 由 `query.js:61` 真实产出 |
| 121 | G-CAND-128 | ①多条状态主行直显、不折叠/+N（乙）②错误文字可聚焦可点、复用 F13 同一入口（乙，目标面缺）③不新增第二处理中心/不重复通知（甲）④点击与名称/勾选隔离（乙） | `RowStatus.vue:7-20`（v-for 无截断）；`:54-64` `open`；`shell/routes.js:25-32` `TARGETS`；`@click.stop`（:15） | 待依赖 B04、B08 | (a) 渲染与点击已交付；(b) `ArtistRow:40-44`→`RowStatus:54-64`→`routes.js:29-32`；(c) B04 产任务状态、B08 注册 F13 notification 目标 |
| 122 | G-CAND-129 | ①右缘轨道+滑块、拖动连续、点轨按比例、双向同步（乙）②长度按比例、下限 40px、不溢出（乙）③命中 14/可视 8/悬停 12、取 token（乙）④仅名称排序显示首字符（乙）⑤文案统一「全量重扫…」（乙，数据归 B04） | `FastScroll.vue:60-65`、`:71-84`、`:88-91`、`:104-138`、`:140-142`；`RowStatus.vue:28-34` `LABELS` | 待依赖 B04 | (a) 滑块与文案映射已交付；(b) `ArtistPanel:83-91`→`FastScroll:104-138`；(c) 状态值归 B04 |
| 123 | G-CAND-130 | ①非错误进度文字可聚焦可点、进 S04 同一任务（乙，目标面缺）②不跳同名/旧轮次/下载队列（甲）③只导航不改任务/勾选（甲） | `RowStatus.vue:54-64` `open`（非错误→`openTarget('task', task.id)`）；`routes.js:25-27` 只注册 `review` | 待依赖 B04 | (a) 入口已交付；(b) `ArtistRow:40-44`→`RowStatus:54-64`→`routes.js:29-32`；(c) B04 注册 task 目标 |
| 126 | G-CAND-133 | ①屏幕居中独立模态、不在侧栏内替换列表（乙）②侧栏保持展开与勾选、Esc 只关模态（乙）③拦焦点与背景危险点击（乙）④打开/编辑不触发筛选跳转查新（甲）⑤保留增改删与既有门槛（乙） | `SourceManagerModal.vue:1-65`、`:109-142`（Esc/Tab 圈定）、`:170-218`（rename/changeStatus/remove/add）、`:224-231`（fixed inset 居中） | 已实现 | 宿主在侧栏外（`App.vue:31-38`）；`modalOpen` 期 `scheduleLeave` 直接 return（`:633`）；写请求只走同源 `/api` |
| 127 | G-CAND-134 | ①指针真离开且无聚焦/模态时短延迟收起、延迟内回入取消（乙）②跨 P/Y/D、滑块、状态、浮层、表单不误收（乙）③有焦点/组合输入不关（乙）④关闭按钮/Esc 明确关闭（乙）⑤收起不改勾选/筛选/锚点（甲） | `scheduleLeave:632-641`（modalOpen/popover/activeElement 三重 return，400ms 后二次判定）；`cancelLeave:629-631` | 已实现 | `mouseleave` 只绑 aside 根（`:11`）；关闭只置 `panelOpen=false` |
| 129 | G-CAND-136 | ①独立左主导航/3px 热区/252px 展开层/菜单分组（甲）②左侧唯一侧栏为 500px 覆盖式（乙） | 无主导航（刻意缺席）；唯一侧栏 `ArtistPanel.vue:6-12`；宿主 `App.vue:17-28` | 已实现 | 三串 grep 0 命中；`252` 唯一命中为 `#252525` 色值（`tokens.json:16-17`）；保留面按 B04/B08/B10/B07/B02 各自批验收，本行不重复计判 |
| 143 | G-CAND-150 | ①列出当前有待人工确认事项的画师、同画师只一次（乙）②只取真实人工待办/审核状态（乙）③筛选不触发裁决/请求/删除/抓取（甲）④作品级归属待核实不拉入参与画师（甲＋乙） | `exceptionIds:189-203`（Set 去重＋`openSubjects` 等值）；`fetchOpenItems:469-478` | 已实现 | 只读 `/api/review/items?status=open`；作品级 item 的 subjectKey 不含 `acct:` 前缀，与账号 issue 必不相等 |
| 185 | G-CAND-193 | ①开启异常筛选退出名称搜索、开始新搜索自动退出（乙）②不得叠加或显示交集（乙）③不改范围/勾选/滑块语义（甲） | `store.js:40-49` `setPanelMode`（草稿换位）；`onSubmit:352-353`；`enterException:479-485` | 已实现 | 单一模式位；exception 分支不读 `searchIds` |
| 186 | G-CAND-194 | ①最后待办解决后该画师立即退出结果（乙）②自动定位下一位并使可见（乙）③不执行处理/审核/账号操作（甲）④定位基准＝G150 真实集合（L02=B 悬空未自拟）⑤不抢右侧焦点 | `watch exceptionOrder:305-313`；`focusNextException:612-621` | 已实现 | 只写 `scrollTop`、0 写请求；未调用 `focus()`；L02 在包内无同编号记录（`ledger/rules.jsonl` 0 命中），按当前真实显示序相邻，不自拟排序 |
| 187 | G-CAND-195 | ①入口默认仅文字标识、不常驻计数（乙）②启动筛选后显示真实画师数、同画师多待办计一次（乙）③该数≠账号数/事件数/未读数（乙）④无符合画师如实空结果（乙） | `ExceptionFilterBar.vue:7`（`待人工确认 {{ count }} 位画师`，count 由父层交集集合给出）；宿主 `ArtistPanel.vue:30-34`；`EmptyState` `exception-empty` | 已实现 | count 源为去重画师集合，本组件不重算 |
| 188 | G-CAND-196 | ①新待办使画师实时加入或更新筛选结果（乙）②左侧只更新真实列表/筛选/行内状态，不另弹新增提醒（甲）③④右侧通知与人数归 B08 | `main.js:27-29`（SSE `review-changed`）→ `store.js:91-94` → `ArtistPanel:323-326` → `fetchOpenItems:469-478` | 待依赖 B08 | (a) 左侧已交付；(b) 生产链在；(c) 右侧普通通知区归 B08。甲段：`新增…位` 0 命中 |
| 189 | G-CAND-197 | ①转入异常筛选时原词作非生效草稿、不与筛选叠加（乙）②返回搜索恢复并应用；清零自动退出按 D002（乙）③草稿仅同次运行、重启清空（乙，D003） | `setPanelMode:40-49`（`panelDraft` 内存态）；`leaveException:491-496`（`applySearch` 恢复） | 已实现 | 无持久化：`localStorage\|sessionStorage` 0 命中 |
| 190 | G-CAND-198 | ①左侧定位下一位、右侧切下一条、不强行同步（乙，右半缺）②共享主待办状态即时同步（乙，缺→B08）③单独定位不执行审核/停用/重抓、不抢焦点（甲） | `focusNextException:612-621`；`watch exceptionOrder:305-313` | 待依赖 B08 | (a)(b) 齐（`ArtistPanel:305-313`→`:612-621`）；(c) 右侧 F13 依 F04=B 在通知分组内切下一条归 B08 |
| 191 | G-CAND-199 | ①新增数字＝本次真正新进入集合的不同画师数 ②已在集合内新增 2 待办不计 ③附加 404 历史不算 ④该数≠总人数/未读数（全乙） | 无承载（`新增…位` 0 命中、无计数消费面） | 未实现 | 按 §6.1 (b) 不成立判未实现（不写待依赖）；局部证据：左侧 0 人数渲染、既有画师状态刷新链在（`main.js:29`→`ArtistPanel:325`→`:469-478`）；三列登记 源 191｜目标 1052—1059｜B08 |
| 192 | G-CAND-200 | ①集合归零自动结束筛选回普通列表（乙）②不残留已解决画师或虚假数量（乙）③不触发额外处置/抓取/扫描/改勾选（甲）④按 D002 恢复原搜索（乙） | `watch exceptionOrder:305-313`（`next.length===0`→`leaveException(true)`）；`leaveException:491-496` | 已实现 | 集合由真实 open 待办重算；0 写请求 |
| 193 | G-CAND-201 | 甲「不出现新增人数短提示/『新增0位』/替代弹窗」＋乙「已有画师新增待办只更新状态、行内提醒」 | 无提示控件（刻意缺席）；重取链 `main.js:29`→`ArtistPanel:325`→`:469-478` | 已实现 | 左侧 0 命中＋e2e 反例（`/新增\s*\d+\s*位画师/` 与 `新增0位` 各 0）；F13 通知面保留归 B08 |
| 194 | G-CAND-202 | ①优先相邻下一位、末尾退前一位、不循环回顶（乙）②遵守真实集合滚动与左右各自定位、不抢焦点（乙）③无剩余按 G200 自动退出④重排锚点算法原件未定、本批不自拟 | `focusNextException:612-621`（forward/backward 取首个命中）；`scrollToArtist:587-593` | 已实现 | 以变化前显示序为基准；原件未定处未自拟 |
| 195 | G-CAND-203 | ①仅点击提示才定位、出现不自动跳转 ②多位新增先列名单供选择、选定才定位 ③名单与该次新增事件关联、不混入既有异常 ④点击不改勾选/不开 F13/不启动处置（全乙） | 无承载（左侧 0 提示控件、无对应 handler） | 未实现 | 按 §6.1 (b) 不成立；局部证据：`scrollToArtist:587-593` 定位器可复用；三列登记 源 195｜目标 1052—1059｜B08（S04 成果提示 G402—G441 另归 B04） |
| 196 | G-CAND-204 | ①后台清零自动退出并在可见结果区最上端显示一次说明、3 秒消失（乙）②不滚动首行/不抢焦点/不改勾选、到期不改真实待办（甲）③不得放进右侧通知栏、不写成 F13 持久通知（甲）④按 D002 恢复并应用草稿（乙） | `:493` `showExceptionNotice('待确认事项已全部解决')`；渲染 `:43-44`（sticky top）；`watch noticeText:284-289`；`store.js:77-87`（序号防旧定时器）；`tokens.json:53-55` `durationMs: 3000` | 已实现 | 左侧局部元素，不经右侧通知区；到期只清本地提示 |
| 465 | G-CAND-486 | ①主行旁单一紧凑入口、点击就近开浮层、不用长期占位折叠区（乙，数据缺）②仅显示已接入验收的低频来源与独立账号、无记录隐藏入口（乙）③不造假账号/数量/href/占位 K、不跨平台盲合并（甲）④只由明确点击打开（甲） | `ArtistRow.vue:47-65`（`v-if="hasOtherSources"`，`:50-57`）；`hasOtherSources:122-124`；`toggleOther:518-526`；宿主 `:94-99` | 待依赖 B02、B04 | (a)(b) 齐（`ArtistPanel:58-69`→`ArtistRow:47-57`→`:518-526`）；(c) `otherSources` 字段归 B04、K/Q 新源接入验收归 B02 |
| 466 | G-CAND-487 | ①一源一条独立纵列（乙）②同源多账号条目内自然换行、无水平滚动（乙）③账号各自真实 href/ID、稳定编号、不按同名合并（乙＋甲）④主行 P/Y/D 不因此换行、不位移滑块（甲） | `OtherSourcesPopover.vue:19-40`（外层 v-for）；`:149-153` `flex-wrap`；`:97-99` `labelOf` 复用 `sourceLabels` | 待依赖 B02、B04 | 无 `homepageUrl` 时渲染 `span`，不造链接 |
| 467 | G-CAND-488 | ①超高限可见高度＋内容区内部滚动、不为每源加折叠（乙）②上限受视口与安全边距约束、不凭空固定 px（乙）③滚到底可达末条（乙）④滚动只作用浮层（甲） | `:68-72` `available`；`:82-94` `boxStyle`；`:134-140` `.other-sources__body{overflow-y:auto}`；`tokens.json:56-58` `maxHeightMarginPx: 16`（[选择]） | 待依赖 B02、B04 | 限高现算；`fixed` 独立层 |
| 468 | G-CAND-489 | ①依入口位置与视口空间选位、不足可向上浮出、不脱屏（乙）②视觉覆盖不拓宽侧栏、不挤压画布（甲）③不遮挡触发行勾选/名称/状态/滑块/＋（乙）④关闭后画布锚点/列数/页码/筛选不变（甲） | `:73-81` `spaceBelow/spaceAbove/flipUp`；`:82-94` `top/bottom` 二选、`right` 对齐、`maxWidth` 夹紧 | 待依赖 B02、B04 | 0 写入，关闭只清一格 |
| 469 | G-CAND-490 | ①同入口再点关闭；浮层与入口之外合法空白关闭（乙）②外点关闭不得借机执行后方控件副作用（乙）③指针移入浮层为合法子区域、浮层内滚动不误关（乙）④关闭只改可见性（甲） | `toggleOther:518-526`；`onDocumentDown:531-537`；`closePopover:527-530`（唯一关闭路径） | 待依赖 B02、B04 | 三处关闭同源；mousedown 只关浮层 |
| 470 | G-CAND-491 | ①甲浮层开时点乙入口：先关甲再在乙附近显示乙的来源（乙）②数据/账号/href/故障状态与所点画师真实身份对应、不复用旧数据（乙）③无已验收来源的新画师不显示入口、不建空浮层（甲）④旧浮层关闭不改勾选/任务/筛选/锚点（甲） | `store.js:67-69` `setPanelPopover`（单格＝结构互斥）；`popoverSources:261-263` | 待依赖 B02、B04 | 单格替换天然互斥；空来源不渲染 |
| 471 | G-CAND-492 | ①列表真实滚动且原行仍可见→按最新 DOM 位置重定位、保持打开与身份（乙）②原行完全离开可视范围→关闭、不留悬空（乙）③可见性以真实视口与行位置为准、不用缓存下标/固定行高（乙）④浮层内滚动不当作列表滚动（甲） | `onScroll:566-580`；`reanchor:538-552`（`rect` 对列表视口，上下界判定关闭） | 待依赖 B02、B04 | `getBoundingClientRect` 实时取值；两处滚动容器分离 |
| 480 | G-CAND-501 | 甲「社团条目不列成员/名单/双向跳转；画师条目不显示所属社团；无成员角标」＋乙「社团与画师同列混排、类型明确」 | `ArtistRow.vue:27`（社团标签在名称前）、`:13` `:data-kind`、`:15`/`:47` 分区；`entries:223-235` 混排 | 已实现 | 甲段 `成员\|所属社团\|归属社团\|旗下画师` 0 命中；社团条目不列成员 |
| 500 | G-CAND-521 | ①集合增删/停用/纠错/归属变更→按稳定画师身份重读并原位刷新；仍有效保持打开、最后一个消失即关闭并撤入口（乙）②已删/改归属账号同步消失、不留失效 href/旧缓存（乙）③新账号仅接入验收且身份链接核实后显示（甲＋保留）④排列/状态/交互保持（乙） | `watch popoverRow:292-299`（row 为 null 或 `popoverSources.length===0`→close）；`popoverRow:257-260`；`popoverSources:261-263` | 待依赖 B02、B04 | (a)(b) 齐（`ArtistPanel:292-299`→`:257-263`→`OtherSourcesPopover:19-40`）；(c) B04 字段、B02 接入验收 |
| 501 | G-CAND-522 | ①搜索/排序/筛选变化本身不强制关闭；仍在合法结果且入口可见则保留并重定位（乙）②被排除/移出可视区/删除/入口不存在→关闭，不转指相邻行/同名/旧 DOM（乙）③重新出现不自动重开（乙）④与滚动规则区分（甲） | `popoverRow:257-260`（只从 `entries` 查）→ `:292-299` 关闭或 `reanchor` | 待依赖 B02、B04 | 按 `artistId` 精确查，不按下标 |
| 505 | G-CAND-526 | ①默认只显示基础核对信息、按需展开依据、收起不影响选择（乙）②只展示本地记录与已核实信息、不存在标未知、不伪造结论（甲）③继承既有查找/人工确认/入库反馈（乙）④500px 侧栏内结果区、不恢复主导航/顶栏入口（甲） | `SearchCandidates.vue:6-47`（`:18` 主页未核实、`:19-32` 查看依据、`:42` 无候选）；`:82-100` `confirm` | 已实现 | 字段直显、无推断分支；候选区在侧栏内 |
| 506 | G-CAND-527 | ①下滑收起、上滑显露、无需回顶（乙）②聚焦/组合输入/控件操作中不收起、不吞字符（乙）③只处理本列表滚动（甲）④显隐不重置搜索/排序/勾选/滑块、不滚顶（甲）⑤150ms Ease-out（乙） | `PanelHeader.vue:6-12`（过渡 `:114-130`）；`:94-96` `protectedFocus`；`:100-103` `submit`（`if (this.composing) return`）；`tokens.json:29` `motionMs: 150` | 已实现 | 事件源仅本列表 scroller；显隐只改 `headerHidden` |
| 507 | G-CAND-528 | ①名称最多一行、超宽尾部省略、不改写缩写/别名、不扩侧栏、不压勾选框与状态（乙）②悬停/键盘/辅助技术可读完整真名（乙）③原始姓名/稳定 ID/搜索排序依据保持真实（甲） | `ArtistRow.vue:28-37`（`:title="nameTitle"`、`:aria-label="entry.name"`）；`:171-185`（ellipsis/nowrap/max-width） | 已实现 | 只用 `entry.name` 展示，无改写 |
| 508 | G-CAND-529 | ①宽度足够时按钮与＋紧邻主行；真实溢出时整组到下一行自然换行（乙）②不只迁走个别按钮、不以省略换单行（乙）③姓名与全部真实状态仍在主行（乙）④换行后滑块/行定位/浮层锚点按真实几何重算（乙） | `ArtistRow.vue:5-14`＋`:135-143`（flex-wrap）；`:162-170` `.artist-row__main`；`:201-207` `.artist-row__sources` | 已实现 | 两组 flex 规则；`measure/reanchor` 取真实几何 |
| 509 | G-CAND-530 | ①已加载且搜索无命中→可视内容区中央提示＋清空搜索（乙）②清空只清文本搜索、不清勾选、不改筛选与浏览位置（甲）③零数据/加载中/读取失败/筛选无匹配严格区分（乙）④不挡工具区/滑块/弹窗/焦点（甲） | `EmptyState.vue:46-52` `kind`（五态）；`:53-66` `text`；`:6-26` 三类操作 | 已实现 | 层内 `pointer-events:none`、按钮 auto |
| 510 | G-CAND-531 | ①筛选生效显示两数、无筛选只显示总数（乙）②N 取完整勾选集合、M 取交集、不写死、不混账号/任务数（乙）③计数变化不增删勾选、不启动抓取（甲）④窄窗不遮挡（甲） | `PanelHeader.vue:88-92` `countsText`；`ArtistPanel.vue:236-241` `selectedTotal`/`selectedInFilter` | 已实现 | 两处 `filter(selected===true)`；只读计算 |
| 511 | G-CAND-532 | ①独立作品视图下该真实身份行轻薄轮廓、随对象转移、不多行同时标记（乙，视图切换缺）②勾选与单独查看严格分离（乙）③中性色不用红/蓝、不遮错误、不抢事件（乙）④条件取消时移除、重现时再显示、不转移邻居（乙，取消路径缺） | `store.js:71-73` `setViewingArtist`；`ArtistPanel.vue:63` `:solo=`；`:514-516` `onSolo`；`ArtistRow.vue:36` `@click` → `:151-154` `.artist-row--solo`（1px currentColor） | 待依赖 B05 | (a) 轮廓与状态位已交付；(b) `ArtistRow:36`→`ArtistPanel:514-516`→`:63`；(c) 瀑布流「只看该画师作品」视图与结束路径归 B05 |
| 512 | G-CAND-533 | ①社团标签在真实名称左侧、先标签后名称；个人画师不加标签（乙）②标签不被单行省略裁切、与名称/状态同主行（乙）③只标注确定社团类型、不增成员/归属/合作/分组/备注（甲）④未可靠确认不按名字强加标签（乙） | `ArtistRow.vue:27`（`v-if="isSociety"`，在名称 `:38` 之前）；`:189-195` `.artist-row__society`；`query.js:77` `societies` | 已实现 | 甲段 grep 0 命中；`type` 由读面给出，不按名字推断 |
| 513 | G-CAND-534 | ①入库后保持当前浏览位置、不自动滚动/不置顶/不改排序（乙）②低干扰入口告知成功、非强制弹窗/非二次确认（乙）③仅点击查看才按稳定画师 ID 定位；不可见不假称、不自动清筛选（乙）④不改全局瀑布流范围/页码/勾选（甲） | `ArtistPanel.vue:45-50` 回执（`data-testid="added-receipt"`，in-flow）；`:606-609` `viewAdded`（`scrollToArtist`，失败置 `addedMiss`） | 已实现 | `added` 变化不触碰 `scrollTop`/排序；0 写入 |
| 1004 | G-CAND-126 | 与 seq 119 同一决策（UI_CHOICES 侧登记），不另立义务段 | 引用：`ArtistPanel.vue:6-12`、`:264-281`、`SourceButtons:95-115` | 已实现 | 同一事实单一实现；本行只作登记，不另立第二套断言 |
| 1005 | G-CAND-127 | 与 seq 120 同一决策，固定「状态与名称同行」「异常淡红/扫描中柔蓝/普通沿原背景」 | 引用：`ArtistRow:104-109`、`:144-149`、`tokens.json:34-39` | 待依赖 B04 | 判据与验收同 seq 120 |
| 1006 | G-CAND-128 | 与 seq 121 同一决策，固定「所有真实状态主行直显」「错误文字点击进入 F13 同一处理区」 | 引用：`RowStatus:7-20`、`:54-64`、`shell/routes.js:25-32` | 待依赖 B04、B08 | 判据与验收同 seq 121 |
| 1007 | G-CAND-129 | 与 seq 122 同一决策，固定滑块几何（40px 最小、8/12px 可视、14px 命中）、拖动浮窗、全量重扫文案 | 引用：`FastScroll:60-138`、`RowStatus:28-34` | 待依赖 B04 | 判据与验收同 seq 122 |
| 1008 | G-CAND-130 | 与 seq 123 同一决策，固定「非错误状态点击进入 S04 对应任务详情」「不提供任务操作」 | 引用：`RowStatus:54-64`、`shell/routes.js:25-32` | 待依赖 B04 | 判据与验收同 seq 123 |

### 3.1 状态迁移统计（fill.json 196 行）

| 项 | 改前 | 改后 |
|---|---:|---:|
| 已实现 | 61 | 86 |
| 待依赖 | 23 | 44 |
| 未实现 | 112 | 66 |
| 合计 | 196 | 196 |

51 行改判里：未实现→已实现 25、未实现→待依赖 21、未实现→未实现 2（seq 191、195）、待依赖→待依赖 2（seq 3、10）、已实现→已实现 1（seq 45，补 M5 复核证据）。改判后 51 行分布：已实现 26 / 待依赖 23 / 未实现 2。

`depends` 与待依赖行一一对应（44＝44，无多无缺）；取值仅 `B02/B04/B05/B06/B07/B08/B12`，**无 B03 自依赖**。`depends` 为 JSON 数组（与 M4 先例同构），三条件 (a)(b)(c) 的展开文字在同 seq 的 `ev` 里。

### 3.2 ev 中 `文件:行` 锚点回查（59 个唯一锚点，逐条取原文）

本轮 `_m5_anchor_check.py` 实测：引用 139 处、唯一锚点 59 个、越界/文件缺失 **0**。下列为 59 个锚点的源码原文（`文件:行 | 该行内容`）：

```
src/server/db/migrations/001_identity.sql:8 | CREATE TABLE artist_name (
src/server/identity/identify.js:45 | // 一次提交一个目标：有 url 走「取一次页面 + 反解稳定标识」，只有平台+UID 时没有可核实的
src/server/identity/names.js:88 | export function hoverNames(repo, artistId) {
src/server/identity/repository.js:111 | setCurrentName(artistId, name, source) {
src/server/library/routes.js:38 | path: '/api/library/root',
src/web/App.vue:17 | <div data-testid="panel-host">
src/web/App.vue:31 | <SourceManagerModal
src/web/App.vue:94 | onAdded(payload) {
src/web/artist-panel/ArtistPanel.vue:51 | <SearchCandidates
src/web/artist-panel/ArtistPanel.vue:58 | <ArtistRow
src/web/artist-panel/ArtistPanel.vue:72 | <EmptyState
src/web/artist-panel/ArtistPanel.vue:83 | <FastScroll
src/web/artist-panel/ArtistPanel.vue:223 | entries() {
src/web/artist-panel/ArtistPanel.vue:236 | selectedTotal() {
src/web/artist-panel/ArtistPanel.vue:292 | popoverRow(row) {
src/web/artist-panel/ArtistPanel.vue:305 | exceptionOrder(next, before) {
src/web/artist-panel/ArtistPanel.vue:325 | this.unwatchReview = onReviewChanged(() => this.fetchOpenItems());
src/web/artist-panel/ArtistPanel.vue:352 | onSubmit(text) {
src/web/artist-panel/ArtistPanel.vue:469 | fetchOpenItems() {
src/web/artist-panel/ArtistPanel.vue:514 | onSolo(artistId) {
src/web/artist-panel/ArtistPanel.vue:518 | toggleOther({ entry, el }) {
src/web/artist-panel/ArtistPanel.vue:587 | scrollToArtist(artistId) {
src/web/artist-panel/ArtistPanel.vue:632 | scheduleLeave() {
src/web/artist-panel/ArtistRow.vue:15 | <label v-if="isArtist" class="artist-row__select">
src/web/artist-panel/ArtistRow.vue:32 | :title="nameTitle"
src/web/artist-panel/ArtistRow.vue:36 | @click="$emit('solo', entry.artistId)"
src/web/artist-panel/ArtistRow.vue:39 | <span v-if="isArtist" class="artist-row__date" :data-testid="'fetch-date-' + entry.rowKey" :title="dateTitle">{{ fetchDate }}</span>
src/web/artist-panel/ArtistRow.vue:40 | <RowStatus
src/web/artist-panel/ArtistRow.vue:47 | <div v-if="isArtist" class="artist-row__sources">
src/web/artist-panel/ArtistRow.vue:48 | <SourceButtons mode="row" :accounts="entry.accounts" />
src/web/artist-panel/ArtistRow.vue:58 | <button
src/web/artist-panel/ArtistRow.vue:87 | // 读取面行记录（query.js）＋ B04 接缝字段（tasks / lastSuccessAt / otherSources 本批不产出）。
src/web/artist-panel/ArtistRow.vue:110 | // seq 26：悬停显示已知其他名称（曾用名＋其他平台名），不带改名时间/证据；完整名始终可读。
src/web/artist-panel/ArtistRow.vue:151 | .artist-row--solo {
src/web/artist-panel/ExceptionFilterBar.vue:1 | <template>
src/web/artist-panel/FastScroll.vue:104 | onThumbDown(event) {
src/web/artist-panel/OtherSourcesPopover.vue:19 | <div v-for="source in sources" :key="source.platform" class="other-sources__source" data-testid="other-source">
src/web/artist-panel/OtherSourcesPopover.vue:134 | .other-sources__body {
src/web/artist-panel/PanelHeader.vue:16 | <button
src/web/artist-panel/PanelHeader.vue:24 | <button
src/web/artist-panel/RowStatus.vue:7 | <span class="row-status" data-testid="row-status">
src/web/artist-panel/RowStatus.vue:28 | const LABELS = Object.freeze({
src/web/artist-panel/RowStatus.vue:51 | label(task) {
src/web/artist-panel/RowStatus.vue:54 | open(task) {
src/web/artist-panel/SearchCandidates.vue:82 | confirm(candidateId) {
src/web/artist-panel/SourceButtons.vue:9 | <!-- 账号记录经 props 从既有本地读取面取得；界面只读这份本地数据，不抓取（裁定三）。
src/web/artist-panel/SourceButtons.vue:10 | 左键（B12 已登记移交）：账号记录无权威主页字段，不渲染为链接、不发明 URL，
src/web/artist-panel/SourceButtons.vue:14 | <div class="source-buttons__row" :data-testid="mode === 'list' ? 'artist-row' : 'artist-row-sources'">
src/web/artist-panel/SourceButtons.vue:15 | <a
src/web/artist-panel/SourceButtons.vue:52 | <div v-if="menu" class="account-menu" data-testid="account-menu">
src/web/artist-panel/SourceButtons.vue:95 | export function sourceLabels(accounts) {
src/web/artist-panel/SourceManagerModal.vue:212 | (body) => {
src/web/artist-panel/SourceManagerModal.vue:224 | .source-modal {
src/web/main.js:27 | this.es = new EventSource('/api/artist-panel/stream');
src/web/main.js:29 | this.es.addEventListener('review-changed', () => bumpReviewRevision());
src/web/shell/store.js:46 | uiState.panelSearch = uiState.panelDraft;
src/web/shell/store.js:91 | export function bumpReviewRevision() {
src/web/shell/tokens.json:34 | "rowState": {
src/web/shell/tokens.json:40 | "fastScroll": {
```

### 3.3 锚点校验的两类伪报（说明，不改判）

1. **58 条「BAD」全部为伪报**，实为两类：
   - 53 条指向需求包内证据文件（`G_CURRENT_EFFECTIVE_CLEAN.json` 46、`UI_CHOICES_EFFECTIVE.json` 5、`DOMAIN_LOCKED.json` 1、及 seq 26 ev 明示的旧源码路径 `web/artist-list.js`——该处原文已写明「按 R275_后发工程决定 §4 只作来源记录、不作施工指令」），不在本仓 `src/` 内，无从按行回查；
   - 5 条为 basename 不唯一的短写（`routes.js` 4、`repository.js` 1）。其完整路径与目标行已在 §3 表中写全：seq 10 → `src/server/identity/routes.js:30`（`path: '/api/binding-candidates/:id/confirm',`）、seq 121/123 → `src/web/shell/routes.js:29`（`export function openTarget(kind, id) {`）、seq 26 → `src/server/identity/repository.js:111`。
2. **本轮勘误一处**：seq 3 的继承文本（r8 写入）把注释行锚成 `SourceButtons.vue:4`，实测第 4 行是 `:class="{ 'source-buttons--dark': dark }"`，该注释在**第 10 行**。本轮改为 `SourceButtons.vue:10`，并在 `_m5_apply.py` 的 `BASE_FIX` 中留痕（脚本对「勘误目标缺失」直接 `SystemExit`，防止静默失效）。除该一处外，51 行的 `「」` 引文与反引号代码片段均逐字存在于所引文件。

## §4 勾选表 CSV 行对照（46 行，三列）

写入范围：第 7 列「新工程实现位置」（0 基 6）、第 9 列「实际证据」（0 基 8）、第 10 列「状态」（0 基 9）。第 8 列「验收计划」**零触碰**（派单只授权 7/9/10）。

写前逐行断言：脚本按 `fill.json` 的 `id` 反查 CSV 行号（`by_id`），并断言同 G 行两处状态一致，不一致即 `SystemExit`——本轮未触发，说明 1004—1008 与 119—123 的判定自洽。

| seq | G ID | CSV 行号（1 基，含表头） | 第 10 列写入值 | 同 G 行全部 seq |
|---|---|---:|---|---|
| 3 | G-CAND-03 | 4 | 待依赖 @B02、@B12（已交付渲染/交互，完整功能待该批落地） | 3 |
| 10 | G-CAND-14 | 11 | 待依赖 @B02（同上） | 10 |
| 26 | G-CAND-31 | 27 | 已实现/已验收 | 26 |
| 45 | G-CAND-50 | 46 | 已实现/已验收（改前已勾，本次仅更新 7/9 两列） | 45 |
| 66 | G-CAND-72 | 67 | 已实现/已验收 | 66 |
| 74 | G-CAND-80 | 75 | 待依赖 @B04（同上） | 74 |
| 119 | G-CAND-126 | 120 | 已实现/已验收 | 119、1004 |
| 120 | G-CAND-127 | 121 | 待依赖 @B04（同上） | 120、1005 |
| 121 | G-CAND-128 | 122 | 待依赖 @B04、@B08（同上） | 121、1006 |
| 122 | G-CAND-129 | 123 | 待依赖 @B04（同上） | 122、1007 |
| 123 | G-CAND-130 | 124 | 待依赖 @B04（同上） | 123、1008 |
| 126 | G-CAND-133 | 127 | 已实现/已验收 | 126 |
| 127 | G-CAND-134 | 128 | 已实现/已验收 | 127 |
| 129 | G-CAND-136 | 130 | 已实现/已验收 | 129 |
| 143 | G-CAND-150 | 144 | 已实现/已验收 | 143 |
| 185 | G-CAND-193 | 186 | 已实现/已验收 | 185 |
| 186 | G-CAND-194 | 187 | 已实现/已验收 | 186 |
| 187 | G-CAND-195 | 188 | 已实现/已验收 | 187 |
| 188 | G-CAND-196 | 189 | 待依赖 @B08（同上） | 188 |
| 189 | G-CAND-197 | 190 | 已实现/已验收 | 189 |
| 190 | G-CAND-198 | 191 | 待依赖 @B08（同上） | 190 |
| 191 | G-CAND-199 | 192 | 未实现（提示卡归 @B08，本批无生产调用链；已按三列登记跨批引用） | 191 |
| 192 | G-CAND-200 | 193 | 已实现/已验收 | 192 |
| 193 | G-CAND-201 | 194 | 已实现/已验收 | 193 |
| 194 | G-CAND-202 | 195 | 已实现/已验收 | 194 |
| 195 | G-CAND-203 | 196 | 未实现（同 191 口径） | 195 |
| 196 | G-CAND-204 | 197 | 已实现/已验收 | 196 |
| 465 | G-CAND-486 | 466 | 待依赖 @B02、@B04（同上） | 465 |
| 466 | G-CAND-487 | 467 | 待依赖 @B02、@B04（同上） | 466 |
| 467 | G-CAND-488 | 468 | 待依赖 @B02、@B04（同上） | 467 |
| 468 | G-CAND-489 | 469 | 待依赖 @B02、@B04（同上） | 468 |
| 469 | G-CAND-490 | 470 | 待依赖 @B02、@B04（同上） | 469 |
| 470 | G-CAND-491 | 471 | 待依赖 @B02、@B04（同上） | 470 |
| 471 | G-CAND-492 | 472 | 待依赖 @B02、@B04（同上） | 471 |
| 480 | G-CAND-501 | 481 | 已实现/已验收 | 480 |
| 500 | G-CAND-521 | 501 | 待依赖 @B02、@B04（同上） | 500 |
| 501 | G-CAND-522 | 502 | 待依赖 @B02、@B04（同上） | 501 |
| 505 | G-CAND-526 | 506 | 已实现/已验收 | 505 |
| 506 | G-CAND-527 | 507 | 已实现/已验收 | 506 |
| 507 | G-CAND-528 | 508 | 已实现/已验收 | 507 |
| 508 | G-CAND-529 | 509 | 已实现/已验收 | 508 |
| 509 | G-CAND-530 | 510 | 已实现/已验收 | 509 |
| 510 | G-CAND-531 | 511 | 已实现/已验收 | 510 |
| 511 | G-CAND-532 | 512 | 待依赖 @B05（同上） | 511 |
| 512 | G-CAND-533 | 513 | 已实现/已验收 | 512 |
| 513 | G-CAND-534 | 514 | 已实现/已验收 | 513 |
| 1004 | G-CAND-126 | 120 | （同 119 行，不重复写） | 119、1004 |
| 1005 | G-CAND-127 | 121 | （同 120 行） | 120、1005 |
| 1006 | G-CAND-128 | 122 | （同 121 行） | 121、1006 |
| 1007 | G-CAND-129 | 123 | （同 122 行） | 122、1007 |
| 1008 | G-CAND-130 | 124 | （同 123 行） | 123、1008 |

**共用 G 行的处理**：`1004—1008` 与 `119—123` 是同一 G 行的两条账（一条 G-CAND、一条 UI_CHOICES 登记），CSV 一行只能写一组值。脚本先写主行（119—123）全文，再遇同 G 行时**追加一行说明**而不覆盖：第 7 列尾部加「（同 G 行另见 seq 1004 引用登记：同一事实，不另立实现）」，第 9 列尾部加「（seq 1004 为同一 G 行的引用登记，判定与 seq 119 同步，不另立断言）」。因此主行落点不丢，引用关系可查。

**零触碰断言（与 `csv-pre-m5-fillback.csv` 逐行比对实测）**：

| 项 | 结果 |
|---|---|
| 行数 | 556 → 556（表头 1 + 数据 555） |
| 列数 | 全部 10 |
| 编码 | UTF-8 BOM 保留（`EF BB BF`） |
| 换行 | CRLF 556 处、裸 LF **0**（单元格内不写换行，`verify-schedule.mjs` S6 按行切分才不误判） |
| 内容变更行 | **46** 行（第 7 列 46、第 9 列 46、第 10 列 45） |
| 其余行 | 与快照**逐字节相同**（509 行零触碰） |
| 往返幂等 | `csv.reader` → `csv.writer(lineterminator='\r\n')` + BOM，重生成字节 == 现文件（277108 B） |

「同源」口径（与 M4 先例一致）：CSV 第 7 列 = fill `loc` 全文；第 9 列 = fill `ev` 的 M5 段压缩摘要（同一判定、同一用例名、同一依赖批）；第 10 列 = fill `status` + `depends` 的固定映射。46 行逐行可对照，不出现「CSV 说已实现、fill 说未实现」。

## §5 收尾命令原始末行与结束哈希

```
$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B03
PASS BATCH-TABLE B03
   （末 3 行：PASS T6 fill 键集合 — 196 键全部命中 / PASS T7 fill 行对齐 — 已填行 id 全部对齐 /
     统计：待依赖 44 / 已实现 86 / 未实现 66）

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=542

$ node tools/export-batch-table.mjs B03
B03：196 条，已判定 196，未判定 0 → artifacts/B03/rule-table.md
```

结束哈希：

| 文件 | SHA-256 | 字节 |
|---|---|---:|
| `artifacts/B03/fill.json` | `e71b05a10c279c5878675157d63216b11e2b86bee74051ccb129590358ee80fd` | 330327 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `4d77deac4e61646a848cd8e0d367905c6d0fc9d765d0c133991347dc1eb14cab` | 277108 |
| `artifacts/B03/rule-table.md`（派生） | `ef58dddc484932ec5b8f3768127866e7e281613cc1ba4a4b1dda3683ef09ec35` | 498967 |

`fill.json` 往返幂等：`json.dumps(ensure_ascii=False, indent=2) + '\n'` 重生成字节 == 现文件。

## §6 五项表态

1. **功能完整**：本批 M5 的 51 条 seq 全部落账，无遗漏（§1 与 `construction-plan.md`:583 逐条相等）；每条按义务段判、给执行位置与可回查证据；勾选表 46 个 G 行的第 7/9/10 列与 fill 同源回填，其余 509 行零触碰；对应 G 行状态列不再留「未设计/未实现/未验收」。B03 整批收口仍需 M6 及其余批次行勾满，本报告只对 M5 这一段负责。
2. **模块化**：改判的全部证据沿 `src/web/shell`（状态与路由）→ `src/web/artist-panel`（组件）→ `src/server/artist-panel|identity`（读面）单向依赖取证；「已实现」行的末跳消费方（§2.1）全为生产读点，未拿测试替生产。
3. **禁止补丁套补丁**：账目层零覆写——51 行改判是对既有 loc/ev/status 字段的**就地重写**（不是新增影子字段、不是旁路表）；同一事实只在一处表示（`depends` 只在结构化字段、跨批三列只在 `loc`、CSV 只是同源的派生展示）。同一 G 行两条账（1004—1008）明确写「不另立第二套实现/断言」，指向主行。
4. **禁止给不存在的东西加判定**：seq 191、195 明确判**未实现**而非用待依赖糊过去（本批 0 代码、0 生产调用链，(b) 不成立）；seq 45、129、193 等甲类行只报缺席证据，不为「以后可能」写回退；`_m5_apply.py` 删除了无调用分支（死函数、空 `with`），`BASE_FIX` 只对确实存在的勘误目标生效，缺失即失败。
5. **必须留下良好的修改空间**：一个小改动只牵动一处——`depends` 改批次只改 `fill.json` 一行；状态改动经 `export-batch-table.mjs` 一处派生到 `rule-table.md`，无需手改两份；§3 逐行把「义务段 → 承载符号」绑定，后续任一规则变动能定位到唯一落点。同一事实（M5 覆盖 51 条）只在 `construction-plan.md`:583 与 `fill.json` 各表示一次，未在报告里另立第三份清单作为判据。

## §7 未决与移交（如实登记）

1. **seq 191、195 判未实现**：三条以上乙类义务、本批无生产调用链，按 §6.1 不得写待依赖。跨批三列已写入 `loc`：源 191｜目标 1052—1059（G28、G30、N01—N19）｜B08；源 195｜目标 1052—1059｜B08（S04 成果提示 G402—G441 另归 B04）。B08 收口时须回填这两行的最终验收证据。
2. **seq 511 待依赖 @B05**：`BATCH_PLAN` 中 B05 承接「只看该画师作品」视图，但目标 seq 在包内尚无对应登记行（`ledger/` 检索未命中），故本行 `depends` 只写批次 `B05`、未写 seq 号；B05 建账时需补登目标 seq 并回填。
3. **L02=B 悬空引用**：seq 186/193 的「排序 L02=B」在 `ledger/rules.jsonl` 无同编号记录，本批未自拟排序，按当前真实显示序相邻处理；该引用是否为包内编号口径问题，需主控在 grill 层确认，不在本批自行认定。
4. **临时文件**：序列化幂等测试残留 `artifacts/B03/_rt.json`（fill.json 副本）已删除，不留第二份账目副本。`_m5_scan.py`、`_m5_exports.py`、`_m5_anchor_check.py`、`_m5_apply.py`、`_m5_rules_dump.txt` 为本次取证工具/中间物，保留以便复算，未进 `tools/`、未改工程门禁。
