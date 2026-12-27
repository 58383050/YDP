# 第二阶段最新名称裁决与真实账号验证前置调研

> 任务：只读核对第二阶段最新“当前画师名、各站点用户名、确认失败中文、账号右键菜单”裁决，以及 seq 504 真实 X 账号验证的现有受控入口和隔离兼容方式。
>
> 范围与隔离：本单与 `phase2-final-triage-test-integration` 并行；未修改产品、测试、夹具、矩阵、配置或 `dist`，未发 Astra，未跑全量，未提交或推送。除一次经现有产品受控端点发起的真实 X 校验外，只读取文件、Git 状态、有效矩阵、生产健康读面和账号列表读面。未复制生产库、密钥或 Cookie，未输出 Cookie、密钥或账号 UID，未新建或修改账号，未停止或启动生产服务。
>
> 批次/seq：`B03,B10`；`26,126,162,184,505,513,562,504`。证据截至 `2026-12-19`。

## 0. 结论

- **用户最新裁决已足够明确，不需要重复询问。** 可以直接进入测试编写和红绿验证。需要工程上区分两组事实：当前实际绑定账号的用户名，是“各站点用户名”；手工改名/接口改名留下的旧名称，是历史名称，仍须保留审计和旧名检索，不能把它们伪装成当前站点用户名。
- **现有实现只部分满足，不能判 PASS。**
  - `YWiki > Y > D > P` 的解析和“更新账号显示名后重算”已有权威入口及测试。
  - 但**新增 P 账号不会调用标准名重算**；新增 D 账号只在“无 Y，且当前名等于空、旧 P 名或旧 D 名”时重算；新增已登记名称优先级的其他来源账号也只做“当前名为空才初始化”。因此“新增账号后严格按既有名称优先级更新”存在确定的代码级缺口。
  - `platformNames` 当前按账号表 `id` 顺序，不是按可配置的名称平台优先级。
  - 回执在写成功后面板重取；但重取函数 `.catch()` 后仍 resolve，失败时组件会继续用旧 `panel` 发回执，不能证明一定使用实际更新后的主名。
  - 候选确认失败直接展示后端 `error`，已有真实失败证据显示用户看到 `candidate_not_found`。
  - 账号菜单只实现打开，没有外点关闭或悬停其他账号关闭；而且打开菜单会覆盖后一个账号按钮，不能只给账号按钮补一个永远收不到事件的 `mouseenter`。
- **504 真实 X 校验仍未通过。** 生产受控端点的一次真实 POST 在客户端 45 秒超时，没有取得平台结论；随后唯一一次只读账号列表仍显示旧 `loginState=valid`，但接口不返回校验时间，不能把旧状态冒充实测。隔离真实用例仍因缺少专用 `R275_X_COOKIE_FILE` 而 skip。

## 1. 最新裁决的理解边界

台账原文位于 `artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md:336-338`：

1. 添加或更新站点账号后，画师当前名称严格按既有名称优先级更新。
2. 原“曾用名”展示体系更名为“各站点用户名”，按平台名称优先级展示。
3. 旧回执应使用实际更新后的主名。
4. 确认账号失败使用易懂中文。
5. 账号右键菜单外点关闭、悬停其他账号关闭，归第四阶段。
6. X 真实账号验证有测试需要时可调用现有登录账号；凭据受控，不复制生产库，不输出 Cookie/API key，不绕过限流。

对本单可执行的明确解释：

- “当前画师名”是持久标准名，不能用 `artistDisplayName()` 的临时显示回退冒充已经重算成功。现有 `artistDisplayName()` 在 `currentName` 为空时会按来源名/账号名临时展示，但明确“不重算或写回 current”（`src/server/identity/names.js:26-35`）。
- 优先级必须读取现行 `repo.nameSourceOrder()`，不能另写一套 `Y>D>P`。默认值是名称 `Y>D>P`（`src/server/platform/source-priority-defaults.js:3-9`），且 `nameKeys()` 始终把 `ywiki`、`y` 置于配置序之前（`src/server/identity/source-names.js:4-6`）。
- “各站点用户名”只指当前真实绑定账号的 `display_name`；历史改名记录、旧名检索、别名、证伪状态均不能删除或退出检索。面向用户时，历史记录应明确是历史，不能与当前站点用户名混成一个没有来源和时间边界的字符串。

## 2. 现行实现与全部直接消费方

### 2.1 标准名解析、重算和写入

| 位置 | 现行事实 | 影响 |
|---|---|---|
| `src/server/identity/names.js:11-16` | `resolveStandardName()` 是纯解析；按 `nameKeys(order)` 取第一个非空名称。 | 解析规则本身正确。 |
| `src/server/identity/names.js:38-42` | `recomputeStandardName()` 读取唯一来源名快照，并只在有结果时 `setCurrentName()`。 | 应作为“新增/更新账号后重算”的唯一权威入口。 |
| `src/server/identity/names.js:44-57` | `syncBoundName()`：Y 账号总重算；D 账号仅在无 Y 且当前名属于空/旧 P/旧 D 时重算；P 新增无重算分支；其他已登记来源仅在当前名为空时初始化。 | **与最新裁决不完整相符**。特别是空画师新增 P、当前名为人工旧名后新增 D、配置新增来源插位这三种场景会漏重算。 |
| `src/server/identity/names.js:119-131` | `renamePlatformAccount()` 更新账号显示名、写本平台来源名、旧显示名转 `former`，然后始终调用重算。 | PATCH 修改显示名路径已有正确主链，已有 `556` 测试。 |
| `src/server/identity/binding.js:179-183` | 新账号经 `repo.addAccount()` 后调用 `syncBoundName()`。 | 新账号所有人工/自动绑定共用这条唯一写路径，因此当前缺口同时影响 `POST /api/accounts` 和候选确认。 |
| `src/server/identity/repository.js:138-144` | `setCurrentName()` 将旧 `current` 改为 `former`，新名称置为 `current`。 | 当前名到历史名的转换是单一写入点。 |
| `src/server/identity/repository.js:149-160` | 搜索只查 `artist_name` 全 kind、排除已证伪，不查账号字段。 | 旧名检索边界正确；不能为了“各站点用户名”擅自扩大为 UID 搜索。 |

当前直接调用方：

- 新增/候选/自动绑定：`src/server/identity/binding.js:179-183`。
- 账号 PATCH：`src/server/http/routes.js:64-71` → `src/server/identity/binding.js:355-360` → `src/server/identity/names.js:119-131`。
- 归档、恢复、解绑：`src/server/identity/binding.js:287-343` 均调用同一个 `syncBoundName()`。
- 来源优先级变更后的批量改名：`src/server/identity/names.js:63-90`，属于“调序”而不是“新增账号”，不得被本单项替代。

### 2.2 名称存储、展示和搜索

- `artist_name` 保存 `current/former/alias` 和证伪位；`artist.source_names` 保存各平台当前来源名映射（`src/server/identity/source-names.js:50-68`）。
- 账号自身用户名保存在 `account.display_name`；画师侧栏账号按钮也直接读它（`src/server/artist-panel/query.js:90-95`）。
- `hoverNames()` 返回 `formerNames`、`aliases`、`platformNames`（`src/server/identity/names.js:164-175`）。
  - `formerNames` 按名称行顺序返回历史标准名。
  - `platformNames` 从传入账号列表顺序去重，当前账号列表 SQL 为 `ORDER BY id`（`src/server/identity/repository.js:185-186`），**不是名称平台优先级**。
  - 因此新裁决下现有顺序测试需要调整，但名字集合和去重负例仍保留。
- 侧栏输出链：`src/server/artist-panel/query.js:85-120` → `src/web/artist-panel/ArtistRow.vue:128-132`。当前悬停文字统一是“其他名称”，没有来源、没有“各站点用户名”分组。
- 名称历史读面：`src/server/identity/names.js:184-200` 返回 `id/name/kind/at/isFalsified`，**不返回 source/platform**；`src/web/artist-panel/NameHistory.vue:31` 仍把 `former` 标为“曾用名”，`:44-76` 读取并操作历史。该面不应被当成当前站点用户名列表。
- 搜索链：`src/server/identity/names.js:134-142` → `src/server/artist-panel/query.js:134-150`，只消费唯一 SQL 命中集合并补中文拼音派生；已有负例明确侧栏不按账号 UID 命中（`tests/integration/identity/names.test.js:116-123`）。
- 成果页另有账号 UID/displayName 搜索（`src/server/crawl/results.js:18-24`），与画师侧栏名称检索不是同一业务面，不能合并规则。

### 2.3 写后回执

当前链：

1. `SourceManagerModal.send()` 写成功后先 `refresh()`（`src/web/artist-panel/SourceManagerModal.vue:166-176`）。
2. 新增完成回调随后发出 `{ artistId, name: this.artistName }`（`:239-243`）。
3. `App.onAdded()` 保存回执并再次 `refresh()`（`src/web/App.vue:211-213`）。
4. `PanelList.vue:16-19` 显示“已添加 {{ added.name }}”。

风险事实：

- `src/web/main.js:133-148` 的 `refresh()` 在读取失败时 catch 后正常 resolve，并保留旧 `panel`。因此第 1 步的 `refresh()` 即使失败，`done` 仍会执行，`this.artistName` 可能仍是写前旧名。用户最新裁决要求回执使用**实际更新后的主名**，此路径不能给出保证。
- 现有失败分诊已实测出写后主名变成新增 D 的“新增来源”，旧测试仍期待“甲 来源管理”；该文件同时记录“回执必须使用写操作完成后的真实主名，不能使用写前缓存名”（`artifacts/B03/circle-y123-20261218/report-group-phase2-final-gate-failure-triage.md:365-376`）。
- 现有 `tests/e2e/artist-panel/source-manager.spec.js:69-105` 仍把旧名写死为期望值，属于必须按新裁决调整的旧断言；不滚动、不遮挡、仅点击“查看画师”定位、不可见如实提示等断言必须保留。

### 2.4 账号确认失败文案

- 候选确认：`src/web/artist-panel/SearchCandidates.vue:157-175` 在非成功响应时执行 `this.error = payload?.error || '确认未生效，请核对候选状态。'`。真实 `candidate_not_found` 会原样显示。
- 批量候选导入：`SearchCandidates.vue:135-152` 把 `error.message` 放到对应候选行；`src/web/misc-search/artist-search.js:204-211` 同样直接把 `body.error` 放入异常消息。
- 现有失败证据：`report-group-phase2-final-gate-failure-triage.md:378-390` 记录 UI 实际显示 `candidate_not_found`，测试期待 `/确认(未生效|失败)/`。
- `SourceManagerModal.vue:172-180` 和 `SourceButtons.vue:240-245` 也展示内部原因，但 seq 162 明确要求保存失败反馈真实原因，现有 E2E 还断言 `review_disk_failure`（`tests/e2e/account-buttons-interaction.spec.js:135-150`）。因此本轮“账号确认失败中文”应至少修候选确认；不能顺手删除 seq 162 的真实失败原因。

### 2.5 账号右键菜单

- 打开：账号按钮 `contextmenu` → `openMenu(item)`（`src/web/artist-panel/SourceButtons.vue:26-28,216-219`）。
- 菜单模板及动作：`:46-62`。
- 定位：`:325-335`，绝对定位在来源组件下方。
- 当前无 document click、无 mouseleave/其他账号 hover 关闭，也无 `beforeDestroy` 解绑。
- 已有失败证据：菜单覆盖后一个账号，导致 `account-button-2` 悬停超时（`report-group-phase2-final-gate-failure-triage.md:70-80`）。
- **测试设计警告**：菜单若仍覆盖目标账号按钮，目标按钮收不到真实 `mouseenter`。不能只加按钮 `mouseenter="menu=null"` 后直接派发合成事件冒充通过；必须在真实 Playwright 坐标悬停下关闭。合理实现需同时保证菜单不遮住用户要切换的下一个账号，或通过真实指针路径识别“已悬停其他账号”。

## 3. 有效矩阵处置建议

总体建议：**不删除 seq 26/126/162/184/504/505/513/562 的旧有效义务，也不把五项新裁决做成现有条目的模糊追加文本。** 新裁决与其他旧条件正交，应新增独立条款；只有“面向用户把当前平台用户名继续称为曾用名”这一冲突表述由新条款细化，数据留存、旧名检索、证据链均继续有效。

| 旧条款/seq | 建议 | 保留的独立条件与负例 |
|---|---|---|
| `EA-26` / `G-CAND-31` / seq 26 | **保留并细化展示面，不删除整行。** 当前账号名的用户可见区改为“各站点用户名”；历史改名/别名移到独立的历史语义面。 | 历史名/别名收集、改名审计、旧名检索、证伪、空值不占位均保留；不得删除 `former` 数据或 `nameHistory()`。名称悬停仍不展示改名时间/证据。 |
| `EA-126` / seq 126 | **保留。** 新增账号重算不在本项内写第二套规则。 | 居中模态、焦点圈定、Esc 只关模态、侧栏滚动/勾选保持、背景不可危险点击、添加/修改/标无效/恢复/删除的真实写入门槛均保留。 |
| `EA-162` / seq 162 | **保留。** 不把“确认失败中文”扩大成所有账号操作错误码清洗。 | 成功后才改显示、失败保持旧持久态、不假成功、不伪造停用计划；真实 DB 失败原因仍可见。 |
| `EA-184` / seq 184 | **保留；新增菜单生命周期独立条款。** | 故障精简提示、可核实原因、详细记录右键入口、左键主页/右键正常停用语义不变；关闭菜单不得触发动作。 |
| `EA-504-01..05` / seq 504 | **保留。** 可另补“各站点用户名展示”，不改真实账号/登录状态义务。 | 同页按平台分组、真实平台名/UID/当前用户名/登录状态、未知不编造、K 排除、凭据安全全部保留。真实 X 网络项仍需独立证据。 |
| `EA-505-01..05` / seq 505 | **保留；新增确认失败中文条款。** | 候选证据、弱证据、不得假绑定、无候选编号不假确认、人工确认/搜索结果规则、失败重试幂等全部保留。 |
| `EA-513-01..05` / seq 513 | **保留；回执名称内容按新裁决。** | 不自动滚动/不置顶、不遮挡列表、仅点击“查看画师”按稳定 ID 定位、不可见如实提示、连续添加/失败边界全部保留。 |
| `EA-562` / seq 562 | **保留并作为新增重算义务的最高优先级约束。** | YWiki 最新名优先于 Y>D>P；历史别名与旧名检索保留。 |
| `EA-541`、`EA-550`、`EA-563`、`EA-564` | **全部保留；`EA-564` 的“当前平台账号名”展示面按新术语/顺序细化。** | 默认名称序、当前名/曾用名/模糊搜索、旧名命中显示当前名且不重复建档、历史名称可查、空值负例不得丢；不得把历史旧名冒充当前站点用户名。 |
| `EA-72`、`EA-556`、`EA-515-*` | **保留。** | 别名证伪/撤销；账号改名不换绑定且旧名保留；账号名称重算必须消费动态名称序；来源优先级保存生效及失败不改旧配置。 |

本轮 **504 真实调用授权属于验证方法约束，不是新的产品功能义务**，不建议另造业务 EA；在 504 证据栏登记实际命令、结果和环境即可。

## 4. 建议新增的独立有效义务

以下编号是建议供主控落矩阵时采用；主控应以用户原文重新审定，不应把本报告的测试建议当成用户裁决本身。

| 建议来源/条款 | 阶段 | 独立验收义务 | 必须保留的负例 |
|---|---|---|---|
| `LAT-ACCT-01` / `EA-LAT-ACCT-01` | 2 | 新增或更新站点账号后，画师标准名以唯一重算入口严格按现行名称优先级更新；YWiki 仍最高。 | 不凭面板临时回退冒充写回；不新建第二套顺序；无名称不编造；旧名仍可搜索。 |
| `LAT-ACCT-02` / `EA-LAT-ACCT-02` | 2，涉及侧栏/名称历史 UI 的部分依赖第 4 阶段启用 | 面向用户将当前绑定账号的显示名展示为“各站点用户名”，按名称平台优先级排序；历史改名记录、别名与证伪入口继续独立保留。 | 不把当前站点用户名与历史旧名混同；不删历史；已证伪名不展示；空用户名不占位；侧栏不按 UID 命中。 |
| `LAT-ACCT-03` / `EA-LAT-ACCT-03` | 2 | 账号写成功后的回执使用实际更新后的主名；不能使用写前面板缓存名。 | 不滚动、不遮挡、不强制定位；定位不可见如实提示；读取失败不显示旧名假成功。 |
| `LAT-ACCT-04` / `EA-LAT-ACCT-04` | 2 | 候选账号确认失败使用易懂中文并保留重试/核对路径。 | 不显示 `candidate_not_found` 等内部码；不假成功、不重复写、不自动关闭候选、不吞掉已成功的批量项；seq 162 的真实失败原因另保留。 |
| `LAT-ACCT-05` / `EA-LAT-ACCT-05` | 4，归档待启用 | 账号右键菜单在点击外部时关闭，悬停其他账号时关闭。 | 同账号上保持；无写请求、无状态变化、不误触重扫/来源管理；菜单内动作不因外点处理器提前中断。 |

## 5. 具体测试预期

### 5.1 标准名重算（第 2 阶段）

建议新增按语义命名的集成用例，复用真实身份仓储、真实 `writeBinding`/路由和唯一重算函数，不复制生产库。

1. 空画师通过 `POST /api/accounts` 新增 P 显示名 → 持久 `currentName=P`，侧栏主名 P；不是只有 `artistDisplayName()` 临时显示为 P。
2. 在上述画师新增 D → `currentName=D`；新增 Y → `currentName=Y`；写入 YWiki → `currentName=YWiki`。
3. 画师当前为人工作者名“旧主名”，账号来源仅 P，新增 D 后仍应重算到 D；旧主名转 `former` 且旧词搜索仍命中当前画师。
4. 将名称序保存为 `P>Y>D` 后，分别新增/更新账号，结果必须跟动态 `repo.nameSourceOrder()`，不能固定 Y>D>P。
5. 新来源 X 合法登记并插到名称序首位后，新增 X 账号应重算到 X。
6. `PATCH /api/accounts/:id {displayName}` 在 Y、YWiki、D 等组合下继续由同一入口重算；已有 `tests/integration/identity/repository.test.js:119-135` 保留，扩展组合，不改旧名搜索断言。
7. 候选确认和人工新增都覆盖，因为二者共用 `writeBinding()`；同一账号重复确认保持幂等，不重复建画师/历史行。
8. 负例：无有效显示名/来源名时不编造当前名；已证伪来源名不能成为当前名；添加账号不能改绑定归属、不能触发抓取任务。

保留或调整：

- 保留 `tests/unit/identity/names.test.js:5-19` 的 Y>D>P、YWiki 优先和空值断言。
- 保留 `tests/integration/identity/names.test.js:15-23,49-85,107-135,161-186` 的名称集合、检索、证伪、UID 排除和历史别名断言。
- 保留 `tests/integration/artist-panel/562-historical-name.test.mjs:6-20`：这是历史读取回退，不是账号写入；不得为了让新测试变绿而改它的“原始写入不建 current”边界。
- `tests/integration/settings/515-save-takes-effect.test.mjs:13-63` 保留失败不改配置、成功后名称/图片各自生效、PATCH 改名生效。

### 5.2 “各站点用户名”展示（第 2/4 阶段）

1. 服务端读面：同一画师 P、D、Y 都有不同显示名时，返回集合含全部名称，且按当前名称序 `Y,D,P`；调序后输出随之改变。
2. 同平台多个真实账号均保留；同平台内用稳定账号顺序，不能因名称相同误删不同账号。
3. 空显示名、已证伪或不应展示的名称不占位；当前标准名不重复展示为“其他名称”。
4. 侧栏真实悬停显示“各站点用户名”分组；历史改名仍在“名称历史”中可查并可证伪/撤销，二者不混写。
5. `tests/integration/identity/names.test.js:87-105` 的名称集合断言和 `tests/unit/b03/26-rename-timeline.test.mjs:38-50` 的“无时间/证据字段”负例保留；当前站点用户名改按名称优先级，历史名称留在独立历史面，两者不得混成同一种展示。
6. `tests/integration/identity/names.test.js:162-176` 保留曾用标准名不被平台同名抹掉的负例；期望 `platformNames` 改为名称优先级顺序。
7. `tests/e2e/artist-panel/row-state.spec.js:257-267` 保留完整名、省略、aria 和“不显示改名时间”的断言，补充不同平台名顺序及新标签。
8. `NameHistory.vue` 若继续出现“曾用名”，须只指历史改名而非当前站点用户名；新增 UI 断言防止再次混淆。不得删除 `former` 数据或证伪入口。

### 5.3 写后回执（第 2 阶段）

1. 给画师新增高名称优先级的 D 账号“新D名”后，服务端当前主名、侧栏行名和“已添加 …”回执三者一致为“新D名”。
2. 回执不得用作二次确认或强制弹窗；保持当前滚动位置、不遮挡列表、不自动定位。
3. 只有点击“查看画师”才按稳定 `artistId` 定位；筛选隐藏该画师时显示“该画师不在当前筛选结果中”。
4. 失败负例：写成功但后续面板读取失败时，不得显示写前旧名并宣称新主名已生效；应改为由写响应提供权威主名，或明确提示已保存但读取失败且不允许过期回执冒充成功。
5. `tests/e2e/artist-panel/source-manager.spec.js:69-105` 保留所有滚动/定位/遮挡断言，废弃只适用于旧主名的硬编码期望。

### 5.4 确认失败中文（第 2 阶段）

1. 候选确认 404：显示“确认失败，请核对候选状态后重试”一类易懂中文，不得出现 `candidate_not_found`。
2. 409 `candidate_not_pending`：显示“该候选已处理，请刷新后核对”一类中文，不覆盖服务端真实状态，不假成功。
3. 500 与网络中断：分别显示可操作中文；按钮恢复可用，候选区保持；只有一次确认请求，不自动重试写。
4. 成功：候选关闭/重取，列表主名按 5.1 的结果刷新；失败后重试成功只产生一次真实状态变化。
5. 批量导入部分失败：已成功项保留，失败项逐项中文提示并可单项重试；不因文案处理回滚已成功账号。
6. `tests/e2e/artist-panel/source-manager.spec.js:197-208` 的“一次请求、失败不假成功、候选区仍在”保留，补充“可见文本不含内部码”和中文 404/409/500/网络四路。
7. 不用为整个后端建立全量错误码字典；只处理真实会展示的候选确认/账号操作边界。seq 162 的真实失败原因测试继续保留。

### 5.5 账号菜单关闭（第 4 阶段归档）

1. 右键账号 A 打开菜单；点击菜单外、非任何账号的空白 → 菜单关闭，URL/账号状态/列表滚动不变。
2. 重新打开 A 菜单；用真实鼠标坐标悬停账号 B → A 菜单关闭，随后 B 可正常悬停/右键。测试不得只用合成 `mouseenter`，必须覆盖现有“菜单遮挡下一账号”的真实布局。
3. 鼠标仍停留在 A 本身时不因“其他账号悬停”规则关闭；菜单内“正常/停用/详细记录”原有行为保留。
4. 外点关闭和悬停关闭均不发 `/api` 写请求，不误触整行重扫、勾选、来源管理或详细记录。
5. 菜单内点击动作不能先被外点关闭监听吞掉；保存失败仍走 seq 162，成功后整页重取。
6. 现有 `tests/e2e/account-buttons-interaction.spec.js:72-99,101-133`、`tests/e2e/account-buttons-visual.spec.js:179-199` 和 `tests/e2e/account-buttons-states.spec.js:93` 保留，新增上述关闭生命周期。

## 6. 504 真实 X 账号验证

### 6.1 现有权威入口

- 隔离真实测试：`tests/integration/platform/504-gallery-verification.test.mjs:7-12`，由 `R275_X_COOKIE_FILE` 门控；未设置时 skip。测试在内存库里保存加密凭据，再走原生 worker 校验并断言 `{ loginState: 'valid' }`。
- 夹具：`tests/integration/platform/_gallery-accounts.mjs:4-9` 使用 `:memory:` 数据库，不依赖生产库。
- 生产受控验证：`POST /api/platform/gallery-accounts/:id/verify`（`src/server/platform/routes.js:224`）。
- 受控验证实现：`src/server/platform/accounts/gallery-accounts.js:88-101` 解密已保存凭据、调用 probe，并只在凭据 IV 未变化时记录结果。
- worker：`src/server/platform/gallery-worker.py:161-208`；X 访问 `/i/bookmarks`，验证模式 15 秒超时、0 重试、限流中止。X 发送间隔为每口 3000 ms（`docs/site-rate-limits.md:12`）。
- 统一隔离入口会在 L2/L3 主动清除 `R275_X_COOKIE_FILE`（`docs/validation.md:48`），所以常规 `tools/validate.mjs l1/l2/l3` 不会执行 504 真实项。

### 6.2 本次真实结果

只通过既有生产受控入口发起一次：

```powershell
Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:3001/api/platform/gallery-accounts/10/verify' -TimeoutSec 45
```

实际输出：

```json
{
  "platform": "TWITTER",
  "accountId": 10,
  "httpResult": "error",
  "status": null,
  "error": "操作超时。",
  "elapsedMs": 45138
}
```

随后只读一次 `GET /api/platform/gallery-accounts`，该账号仍返回 `loginState=valid`；该列表不返回校验时间，且 `lastVerifiedAt` 不是响应字段。因此：

- 不能据此判 504 真实网络 PASS；
- 不能把旧 `valid` 当成这次请求的返回；
- 不能把客户端超时说成账号失效；
- 本项仍为**真实网络缺测/未取得平台结论**，不是模拟失败，也不是产品成功。

### 6.3 可安全复验的方式

1. 使用用户提供的专用有效 X Cookie 文件，放在 Git 外并只在测试进程设置 `R275_X_COOKIE_FILE`；不把内容打印到日志、不写入报告、不复制生产库。
2. 在临时工程副本和独立 `R275_DATA_DIR` 中直接运行：

   ```powershell
   $env:R275_X_COOKIE_FILE = '<Git外专用文件>'
   $env:R275_DATA_DIR = '<临时独立目录>'
   node --test --test-concurrency=1 tests/integration/platform/504-gallery-verification.test.mjs
   ```

   `tests/integration/platform/_gallery-accounts.mjs` 使用内存库，不读取生产库。
3. 统一 `tools/validate.mjs` 会清除该变量；真实项不能靠普通 L1/L2/L3 伪称已覆盖。若未来需要纳入统一入口，只能由获准工具维护另立安全开关，不能在本轮调研单里修改。
4. 生产受控 POST 可作一次性运行事实，但会更新生产账号健康状态，且不是隔离测试的替代品。本次已执行一次并超时，不反复重试。

## 7. 五项最高要求与结构观察

本单只读，不产生产品 PASS：

- **功能完整**：五项义务中，账号更新主链和旧名检索已有可运行证据；新增账号重算、平台用户名排序/术语、回执权威名、确认中文、菜单关闭均有明确缺口或未覆盖路径。
- **依赖接口不依赖实现**：名称解析/重算、绑定写入、账号仓储、侧栏读取面边界清楚；但 `ArtistRow` 直接消费扁平的三组名称数组，无法区分来源和当前/历史语义，是新增“各站点用户名”时必须调整的接口面。
- **单一职责**：`names.js` 同时承担解析、重算、账号同步、审计与读面，现有注释已围绕单一命名领域；整改应让所有写入口消费同一个重算入口，不应在 UI 或路由复制优先级分支。
- **组合优先于继承**：本轮未新增 `extends`。
- **状态纪律**：没有新增 `@state-holder`；菜单状态仍是组件局部状态，但缺少生命周期清理，需在第四阶段实现时补充外点/悬停监听及销毁解绑。
- **20 KB**：本单未改代码；l0 对唯一报告文件执行，结果见下。

## 8. 待主控采纳的结论

1. 把五项新裁决增列为独立有效条款，不删除 seq 26/126/162/184/504/505/513/562 及 `EA-541/550/556/562/563/564/72/515-*` 的有效条件和负例。
2. 第 2 阶段先补“新增/更新账号后标准名重算”和“确认失败中文”测试，再按真实红态交已授权 Astra；名称展示术语/排序与回执在测试中明确区分，避免只改外观掩盖 current 未写回。
3. 第 4 阶段归档账号菜单外点关闭、悬停其他账号关闭；测试必须使用真实坐标，解决菜单遮挡根因。
4. 504 保持缺测，不把生产旧 `loginState=valid` 或一次超时冒充真实验证；待专用测试 Cookie 文件可用后走隔离用例，或在用户授权范围内由既有受控入口取得明确平台结果并单独登记。

## 9. L0 自检

执行：

```powershell
node tools/validate.mjs l0 --path artifacts/B03/circle-y123-20261218/report-group-phase2-latest-name-account-rulings-inventory.md
```

实际退出码：`1`。失败原因是入口执行全局 `git diff --check`，命中并行任务未提交文件中的尾随空白（入口截尾至少列出 `tests/e2e/artist-panel/source-manager.spec.js`、`tests/e2e/dashboard/1098-*.spec.js` 的 19 行）；这些不是本单授权路径，未修改、未暂存、未清理。

对唯一允许文件的限定检查：

- 文件存在且为普通文件；
- UTF-8 文本，无 BOM；
- 无尾随空白（`0` 行）；
- `git status --short -- <报告路径>` 仅显示该报告为未跟踪新文件；
- 报告为 `.md`，不属于 20 KB 代码文件限制；实际大小约 28.4 KiB；
- 未执行产品测试、全量 Node 或 E2E，未发 Astra，未提交或推送。
