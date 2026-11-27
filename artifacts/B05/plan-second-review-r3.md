本轮全量二审结论：**PASS/0，仅针对 B05 施工方案。** 已重新读取方案全文、逐条审查 153 条规则并重跑证据；未修改仓库文件。

下文 `P:行号` 指 [construction-plan.md](<D:/program files/tools/codeg-YDP/artifacts/B05/construction-plan.md>)。独立检查脚本及逐条记录位于 [D:/tmp/b05_full_r3](D:/tmp/b05_full_r3/check.py)。

**1. 候选指纹：开工／收工复算**

开工使用 Python 逐字节计算；收工重新计算 manifest，并用 `Get-FileHash -Algorithm SHA256` 复核两个受审文件。两次结果一致：

| 对象 | 开工字节数 | 收工字节数 | 两次 SHA-256 |
|---|---:|---:|---|
| construction-plan.md | 143224 | 143224 | `484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606` |
| rule-table.md | 102100 | 102100 | `b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195` |
| src＋tests manifest | 23570 | 23570 | `de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe` |

manifest 按全文件路径升序、规定的哈希截位及宽度生成，开工和收工实产均为：

```text
MANIFEST FILE=355 BYTES=23570 SHA256=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
OPEN_CLOSE_MANIFEST_EQUAL=True
```

候选符合指定指纹，零代码条件成立。

**2. C1—C10 全量判定**

**C1 义务覆盖：PASS**

判法：自行解析 §7、规则表、八子项范围及六里程碑；核行数、去重、列数、集合差及两两交集。命令：

```text
python -B D:/tmp/b05_full_r3/check.py
```

实产：

```text
S7 ROWS=153 UNIQUE=153 DUPLICATES=0 SHORT=0
S7_MINUS_TABLE=[] TABLE_MINUS_S7=[]
B05-01 DECLARED=53 ACTUAL=53
B05-02 DECLARED=35 ACTUAL=35
B05-03 DECLARED=18 ACTUAL=18
B05-04 DECLARED=15 ACTUAL=15
B05-05 DECLARED=15 ACTUAL=15
B05-06 DECLARED=11 ACTUAL=11
B05-07 DECLARED=3 ACTUAL=3
B05-08 DECLARED=3 ACTUAL=3
SUBITEM_UNION=153 OVERLAP=0 S7_DIFF=[]
M1 DECLARED=39 ACTUAL=39
M2 DECLARED=25 ACTUAL=25
M3 DECLARED=41 ACTUAL=41
M4 DECLARED=18 ACTUAL=18
M5 DECLARED=28 ACTUAL=28
M6 DECLARED=2 ACTUAL=2
MILESTONE_UNION=153 OVERLAP=0 S7_MINUS_M=[] M_MINUS_S7=[]
```

153 个 seq 完整覆盖，无重复、短行或里程碑漏项。23 条正式跟随行的被引目标均存在：

```text
FOLLOW_ONLY_ROWS=23 MISSING_TARGETS=[]
```

**C2 规则原文一致：PASS**

判法分两层：

- 脚本将规则表原文逐条还原换行，与 `ledger/rules.jsonl` 比较；再将账内记录与允许读取的 `02_现行规则原件_已修正` 对应记录比较。
- 人工逐条比较全部 153 条原文与方案义务切分、落点和验法。脚本的字节比较不代替语义判定。

实产：

```text
TABLE_VS_LEDGER EXACT=153/153 MISMATCH=[]
LEDGER_VS_02_RECORD EXACT=153/153 MISMATCH=[]
MANUAL_SEMANTIC_ROWS=153 MISSING=[] EXTRA=[]
```

完整原文与方案并列记录见 [153 条对照](D:/tmp/b05_full_r3/all-153-source-plan.txt)，逐条人工认定见 [153 条语义记录](D:/tmp/b05_full_r3/semantic-153.md)。

指定的 12 条全部审查：

| seq | 当前方案证据 | 本轮认定 |
|---:|---|---|
| 41 | P:333、524 | 包含旧翻译运行复现前置义务、真实输入及翻译四态；未以静态映射代替运行证据。 |
| 85 | P:121、341 | 明确补齐侧栏三种选择操作及真实 UI 断言；瀑布流保持单选。 |
| 108 | P:344、598、761 | 七入口和单一筛选控件保留；未猜定状态枚举，未落实部分登记缺口。 |
| 109 | P:345、587 | 确认、取消、Esc、防重入属于本批；安全退出执行本体指向 B10／1105。 |
| 642 | P:119、371 | 实际上传日期经过适配器、取数、记录重构、准入及唯一 INSERT；未拿入库时间替代。 |
| 681 | P:410、501 | 算法须有允许来源及输入输出证据；取不到时登记缺口，不能凭符号或负向测试认交付。 |
| 685 | P:154、178、191、414 | 两端身份、结果、完成状态及恢复读面齐全，保留旧旧复用、新旧及新新全配对。 |
| 704 | P:433、584 | 本批缓存与正式下载消费者分开；未接线 B06 不被预认成交付。 |
| 705 | P:434、584 | 同一在途请求共享；正式下载消费仍明确登记 B06。 |
| 706 | P:435、584 | 关闭预览不终止获取属于本批；保存到 1an 属 B06。 |
| 662 | P:341、391 | 未增加复杂选择控件；具体侧栏操作由 85 承担。概述措辞列 N2。 |
| 653 | P:382 | 模式切换回顶部及对应真实 UI 用例明确存在。 |

另自行选取以下 20 条作展开复核，覆盖链接、否定义务、分页、主题、排序、相似检索、预览及 DPY：

| seq | P 行 | 本轮核对结果 |
|---:|---:|---|
| 2 | 316 | 外链直达保留，未扩成内部检索或身份推断。 |
| 4 | 317 | 黑名单只隐藏，导入导出保留，不删数据或停止抓取。 |
| 14 | 320 | 收藏、星标及集中入口均排除。 |
| 106 | 342 | 滚动显隐与聚焦保护保留，参考阈值未被重新锁定。 |
| 113 | 349 | 固定 40 张，前端消费服务端单一常量。 |
| 114 | 350 | 真正末页、按需读取、草稿隔离及原子提交均保留。 |
| 115 | 351 | 浏览冻结与主动刷新分开，失败保留旧快照。 |
| 117 | 353 | 临时空白、非法输入及长数处理没有被简化掉。 |
| 118 | 354 | Esc／失焦仅丢弃未提交草稿。 |
| 128 | 357 | 恢复明确生效主题，首次默认交给 521。 |
| 458 | 361 | 七入口完整全序由一个常量承担。 |
| 521 | 368 | 无有效偏好默认亮色，已有深色选择不被覆盖。 |
| 640 | 369 | 两条真实建档入口调用既有写者，夹具入口被排除。 |
| 647 | 376 | 同 PID 连续排列服从相似簇优先规则。 |
| 674 | 403 | 补录不置顶，DPY 更新与排序职责分开。 |
| 687 | 416 | 不重开画师也后台续跑，并复用已完成配对。 |
| 695 | 424 | 动态格式排除，静态 WebP 正常处理。 |
| 707 | 436 | 当次预览导航冻结，下次打开使用最新序列。 |
| 756 | 442 | 可突破历史边界，不能突破硬性尺寸准入。 |
| 761 | 447 | 全部绑定账号成功后才算该平台完成。 |

未发现以推断新增规则，或把尚待取得的枚举、算法来源写成已完成事实。

**C3 落点可运行性：PASS，按方案期口径**

判法：检查全部落点别名、文件索引、跟随目标、测试文件声明；对现有接线位置做实际存在性与字面锚检查。新建文件按职责边界审查，不要求方案期已有实现。

实产：

```text
NEW_SERVER_CODE=20 NEW_MIGRATIONS=3 NEW_JSON=1 NEW_FRONT=22
NEW_DECLARED=46 CURRENTLY_EXISTS=0 (future plan declarations)
S7_TEST_FILES=32 UNDECLARED_TEST_FILES=[]
EXISTING_REFERENCES=28 MISSING=[]
LANDING_ROWS=153 DISTINCT_ALIASES=49 UNKNOWN_ALIASES=[]
UNDECLARED_MISSING_EXISTING_ALIAS_PATHS=[]
ANCHOR_LITERALS=16 MISSING=0
```

16 个现有字面锚均实查命中一次，部分原始输出如下；完整记录见 [anchors.txt](D:/tmp/b05_full_r3/anchors.txt)：

```text
src/server/main.js HITS=1 284: const routes = [
src/server/main.js HITS=1 314: ...createPlatformRoutes(...)
src/web/App.vue HITS=1 14: <SourceButtons v-else :accounts="accounts" :refresh="refresh" />
src/web/shell/AppBar.vue HITS=1 2: <v-app-bar app flat dense color="appBar">
src/web/shell/store.js HITS=1 9: const uiState = Vue.observable({
src/web/shell/theme.js HITS=1 22: export function createVuetify() {
src/web/main.js HITS=1 34: vuetify: createVuetify(),
src/web/shell/tokens.json HITS=1 22: "layout": {
src/server/identity/binding.js HITS=1 188: export function denyCandidate(...)
src/server/crawl/task-routes.js HITS=1 10: const TASK_SPLIT_RATIO = 'task_split_ratio';
src/server/crawl/task-routes.js HITS=1 55: const value = Number(body?.value);
src/server/artist-panel/stream.js HITS=1 17: export const CRAWL_CHANGED = 'crawl-changed';
src/server/platform/works/admission.js HITS=1 49: 'INSERT INTO work_source (...) VALUES (...)',
src/web/artist-panel/SourceButtons.vue HITS=1 25: @contextmenu.prevent="openMenu(item)"
src/web/artist-panel/PanelList.vue HITS=1 9: data-testid="panel-list"
```

两条 640 入口实际成立：

```text
library/routes.js:21 → scanner.scan
library/routes.js:49 → scanner.scan()
library/scanner.js:86 → identityRepo.ensureArtistFromFolder(name)
identity/repository.js:245 → repository.setSelection(artistId, true)

identity/routes.js:34-39 → denyCandidate(...)
identity/binding.js:195 → repo.createArtist(...)
```

第二条链目前没有默认勾选调用；P:116、369 明确分配了补调用责任及独立用例，未把计划当成现有实现。

日期链也重新读到当前适配器和 `backfill.js` 尚不携带日期；P:119 已覆盖这些实际丢字段的位置，验法要求从来源响应进入生产构造链。

**C4 待依赖与未实现：PASS**

判法：逐条核对 §7 及 §10.4、§18，区分本批交付、未来依赖和未形成契约；回查批次归属。

实产：

```text
S7_WAIT_WORD_SEQ=[689, 704, 705, 706]
```

P:582 原文规定：

> 尚未形成契约者不预列待依赖，登记「未实现」及去向。

逐项判断如下：

| 条目 | 本批责任／证据安排 | 去向及状态判断 |
|---|---|---|
| 689／1041／1068 | `SIM/RUN:singleSignal`；`689 单一合并信号` | 通知渲染 B08／810、1045—1059；未形成契约前不预判待依赖。 |
| 704／705 | 唯一缓存、完整内容与在途请求共享；两个具名用例 | 下载执行 B06／708—739；明确当前未接线。 |
| 706 | `detachOnClose`；关闭不终止用例 | 本批关闭行为可独立验；保存到 1an 交 B06。 |
| D019-1／4 | 两处按钮、单一实时角度、下载时角度附着 | 自动选档、落盘及 `.rot` 写入 B06／89，按三列登记。 |
| 683 | 进入即启动检索编排及用例 | 封面存储 B06／740—750，不整行预支。 |
| 109／994 | 入口、确认、取消、Esc、防重入 | 安全退出本体 B10／1105。 |
| 755／756 | DPY 边界产出、尺寸准入只消费 | B04 补扫消费按跨批引用登记，不重做判定。 |
| 108／648 等 | 两独立谓词、单一控件 | 枚举未落实部分登记缺口，未猜映射。 |
| 681 | 算法来源、函数及输入输出必须取证 | 无允许来源则登记缺口及去向，不凭测试名认交付。 |

归属实查输出包括：

```text
89,G-CAND-95,G_CURRENT_EFFECTIVE_CLEAN.json,B06,matrix:M04
708,GM-022,GM_F08.json,B06,file:GM_F08.json
740,GM-120,GM_F09.json,B06,file:GM_F09.json
810,GM-321,GM_F13.json,B08,file:GM_F13.json
1105,S12,S_CURRENT.json,B10,record:S_CURRENT.json
```

B06／B08／B10 的“执行本体”尚不是已形成的具体函数契约；方案对这种情况采用未实现及去向登记，没有冒充三条件已经成立。

**C5 单一实现：PASS**

判法：全文核对权威表、跨批接口和 schema，并扫描实际源码中的写者、工厂及相关事实表示。

实查源码输出：

```text
src/server/identity/repository.js:228: setSelection(artistId, selected) {
src/server/identity/repository.js:229: INSERT OR IGNORE INTO artist_selection ...
src/server/identity/repository.js:245: repository.setSelection(artistId, true);
src/server/identity/binding.js:45: export function registerArtist(repo) {
src/server/crawl/ui-prefs.js:12: INSERT INTO ui_pref ...
src/server/crawl/engine.js:9: export function createEngine({
src/server/crawl/gates.js:9: export function createGates({ repository, clock }) {
```

`registerArtist` 在 `src` 扫描中仅有定义；方案明确不把它作为 640 落点。

关键判断：

- **640**：只复用 `identity/repository.js#setSelection`，不增加默认勾选写者。
- **521**：P:112—113 将现有 `theme.js` 改为接收布尔；默认解析只在 `theme-state.js#initialDark`，bootstrap 不再判默认色。
- **685**：现有 `engine.js:103—107` 仅写 `workId/source/sourcePid/coverOk/similarityOk`，`task-event-repository.js:51—60` 按单作品保留最新。方案没有把它冒充逐对事实。
- **693／704—706**：高清预览缓存只在 `PV/CACHE`；既有 `cache-governor.js` 管理 JSON 网络响应缓存，职责不同。

017 实物文字为：

```text
similarity_cluster_member(cluster_id, work_id, peer_work_id, pair_result, pair_state)
恢复查询唯一读面 SIM/REPO#listPairFacts(roundId)
不另建 similarity_pair
```

P:178 → P:191 → P:414 指向实际字段和两条用例。原规则重新读取为：

```text
choice: A
rule: 复用已完成旧旧配对；新图须与每张旧图逐一配对，新图之间也要互相配对
```

方案的两端身份、结果、状态、复用与恢复安排能承载该义务，未设第二套逐对事实。

**C6 无多余公开面：PASS**

判法：枚举全部端点行，逐项反查本批消费者，并审查开关、字段及回退用途。

实产：

```text
PUBLIC_ENDPOINT_ROWS=11 EXISTING_PREF_ROW=1 REGISTER_ONLY_ROW=1
```

九条新建路由项分别服务于视图加载、跳页、刷新、定位、DPY、高清预览、预取、翻译映射和整轮状态重取；偏好端点复用既有实现。

P:223 的原文是：

```text
登记（本批不建） /api/waterfall/hd-cache/:workId
```

因此该路径没有被安排为本批预置公开面。P:227、635 同时排除无消费者端点、占位字段及“以后可能”的兼容回退。输入草稿、用户键位和偏好值校验各有实际输入方；未发现要求重复校验上层已保证不变量的施工安排。

**C7 修改空间：PASS**

判法：全读常量归属、调用方向和影响面；核对重复出现的描述是否指向同一实现。

本轮读取到的明确约束：

```text
P:271 TopBarActions.vue：消费 topbar-model.js 的七入口全序常量（不定义）
P:278 topbar-model.js：七入口全序常量唯一定义
P:279 preview-model.js：rotationState（单一事实）；HD 容量/淘汰只在 PV/CACHE
P:164 预览取图 routes → cache → hd
P:164 DPY 协调 routes → computation → 纯 marker
```

排序、40 张页尺寸、快照、筛选、配对、DPY、缓存、旋转和视觉令牌均有单一权威位置。§12 的改动影响面与这些位置一致。重复计数经 C1 复算一致；P:148 的调用列表残留列 N3，没有形成第二条明确施工链。

**C8 20 KB：PASS**

判法：逐件解析前端 22 件、服务端 20 件、新增测试 33 件及夹具 1 件预算，并核对声明集合。完整 76 行预算实产见 [检查输出](D:/tmp/b05_full_r3/check-output.txt)。

```text
BUDGET CODE_FILES=76 MAX=11000 OVER_20000=0
MISSING_BUDGET=[]
```

§14.2 已按页面、顶栏、预览、视图编排、相似检索、DPY 等功能边界预拆；没有把 23—34 KB 原整块留待产出后补拆。SQL 与 JSON 不属于钩子代码后缀，已核实钩子 `LIMIT=20000` 及后缀分支。

当前仓库实扫：

```text
CURRENT_ALL_FILES_OVER_20000=[('src/server/pinyin-table.json', 266981)]
CURRENT_CODE_OVER_20000=[]
```

因此不能声称“全文件超限数为零”；本项结论针对代码后缀及方案预算，不宣告施工 gate 已完成。

**C9 视觉基线：PASS**

判法：直接读取冻结原件 L63／64／66，提取 CSS 声明和精确色值，与方案的有效取值及明确排除项比较。

实产摘录：

```text
L63 #enter-masonry ... border-radius:6px ...
L64 .mm-masonry{--gap: 24;--col-width: 240}
L64 img.preview ... border-radius:5px ...
L66 .posts-image-card{margin-bottom:8px}
L66 .justified-container{display:flex!important;flex-wrap:wrap;gap:8px}
L66 .virtual-waterfall>[data-index] ... border-radius:4px
```

精确色值核对：

```text
TOKEN #f6f8fc EXACT_BASELINE=True
TOKEN #c2e7ff EXACT_BASELINE=True
TOKEN #1a73e8 EXACT_BASELINE=True
TOKEN #121212 EXACT_BASELINE=True
TOKEN #ba68c833 EXACT_BASELINE=True
TOKEN #ba68c8b3 EXACT_BASELINE=True
TOKEN #ba68c8 EXACT_BASELINE=False
TOKEN #ff80ab EXACT_BASELINE=False
```

P:300、303 明确排除不在三块样式中的后两种不透明主题值，透明度不同不视为同值。P:302、606 明确：

- 卡片间距唯一权威为 `cardGapPx=8`。
- L64 的 24 只作原件记录，不进入新增令牌。
- 不采纳理由指向 seq1065 的后发 Locked。

悬停、右键、缩放、导航和下载菜单也重新对照冻结原件；已取消功能受 §13 排除，不能借行为继承恢复。

**C10 负向清单：PASS**

判法：将 §7 否定型义务与端点表、组件职责、§13 逐项交叉检查，并检查方案期账目状态。

实读：

```text
P:266 CardContextMenu.vue：右键菜单（DPY 标记／下载／新标签打开）
P:320 seq14：收藏/星标及集中浏览入口 0 命中
P:631 不新建收藏/星标……
P:632 不建第二套……配对表、旋转角度存储……
```

未发现收藏、星标、额外缓存端点、手动重跑等被组件职责重新引入。

账目实产：

```text
RULE_TABLE DATA_ROWS=153 PENDING_CELLS=612/612 NON_PENDING_SEQ=[]
FILL_EXISTS=False
```

规则表保持方案期空白判定，manifest 与指定候选一致；本席没有写入 CSV、`SCHEDULE.md` 或其他仓库文件。

**3. A 组：S01—S13 逐条重判**

以下状态均由本轮当前文本、原件及代码重新取证：

| 编号 | 本轮状态 | 当前证据及判断 |
|---|---|---|
| S01 | 仍闭合 | P:333、524 明确旧翻译运行复现及证据文件，未省掉前置义务。 |
| S02 | 仍闭合 | P:267、598、761 不猜枚举；无法落实部分登记缺口，没有固定三态。 |
| S03 | 仍闭合 | P:119 覆盖实际适配器、`recordFetcher`、记录重构、准入参数和 INSERT 的完整日期链。 |
| S04 | 仍闭合 | P:121、341 分配侧栏三种操作及真实 UI 测试；当前 `PanelList.vue` 只有选择事件转发，方案未据此认定三种操作已存在。 |
| S05 | 仍闭合 | P:107、177、502 分配组合根构造、注入和驱动；`main.js:230—232` 的当前缺链被如实承认。 |
| S06 | 仍闭合 | P:154、178、191、414 明确逐对四字段、唯一读面及两个用例；没有用单作品布尔替代。 |
| S07 | 仍闭合 | P:410、501 要求算法允许来源和计算契约；取得前登记缺口，未冒认算法交付。 |
| S08 | 仍闭合 | P:582—589 区分待依赖与未实现；目标批次、seq 已回查，不预支契约。 |
| S09 | 仍闭合 | P:223、601、647 明确额外共享路由本批不建，随真实消费者出现再接。 |
| S10 | 仍闭合 | P:163—164、271、278 明确唯一常量及两条单向链；P:148 残留列观察项。 |
| S11 | 仍闭合 | 76 件新增代码文件均有预算，最高 11000 B，缺预算集合为空。 |
| S12 | 仍闭合 | P:114、300、303 将新增令牌来源限于 L63／64／66；主题定义仅作记录。 |
| S13 | 仍闭合 | P:266 的菜单职责无收藏；P:320、631 明确取消及负向验法。 |

本轮未发现新的功能阻断项。

**4. 观察项**

| 编号 | 是否恶化 | 本轮现文认定 |
|---|---|---|
| B05-N1 | 否 | P:119 写成 `platform/works/adapters/*`；实际为 `platform/adapters/*`。日期链职责及实际路径已可确定。 |
| B05-N2 | 否 | P:391“无新增全选”措辞与 85 的选择操作安排有张力；P:121、341 已明确具体施工和测试。 |
| B05-N3 | 否 | P:148 仍把纯 `marker` 列为 repository 调用方；P:146—147、164 的明确单向链没有增加反调。 |
| B05-N4 | 否 | P:18 对缓存共享归属概述过宽；P:433—435、584 已分清本批缓存与 B06 正式下载。 |
| B05-N5 | 否 | P:728 概述未列切换筛选回顶；P:382 的完整义务和用例存在。 |
| B05-N6 | 否 | 通用证据目录未单列翻译复现文件；P:333、524 已明确文件及内容。 |
| B05-N7 | 否 | P:119 日期单位转换的具体符号仍待施工定名；转换权威已限定适配器输出侧。 |
| B05-N8 | 否 | P:201“不新增实现”与 P:116、369 补调用有字面张力；具体新增调用责任没有消失。 |
| B05-N9 | 否，当前无悬空 | P:178 已实指 P:191 的四字段及唯一读面，P:414 验法同步。 |

上述均未形成新的功能缺漏，不计阻断。

**5. 五项最高要求逐项认定**

| 最高要求 | 方案期认定 |
|---|---|
| 功能完整 | **满足**：153 条完整覆盖；六接收项及两后发行有安排；每项可追到落点、验法或明确未交付去向。未把计划当运行交付。 |
| 模块化 | **满足**：领域、编排、仓库、UI 分层；关键调用方向明确；76 件新增代码预算均不超限，风险整块已按功能预拆。 |
| 禁止补丁套补丁 | **满足**：选择写者、主题默认、配对事实、偏好、缓存及排序均指向单一权威；未发现第二写路径或兼容旁路。 |
| 禁止给不存在的东西加判定、校验 | **满足**：额外共享端点本批不预置；枚举、算法及未接线消费者均未被伪装为已交付。 |
| 必须留下良好的修改空间 | **满足**：常量与事实所有者明确，组件消费单一状态；影响面表与职责边界一致。 |

五项同时成立，故本轮方案审核通过。

**6. 本席没验证到的**

- 未运行尚不存在的 B05 实现、产品测试、真实站点 UI、旧翻译运行复现或下载落盘；这些属于施工取证。
- 未取得尚缺的严格／宽松枚举允许来源、综合质量／覆盖算法来源，未将其认定为已解决。
- 未验证未来 B06／B08／B10 的具体执行函数及最终契约。
- 没有覆盖整个方案编制历史的独立账目快照，不能证明历史上从未短暂改账；本轮能证明当前指纹、判定列及本席只读操作。
- 本结论是**全量方案二审通过**，不代表 B05 施工收口、功能已实现或终局勾选通过。

SECOND_REVIEW: PASS/0