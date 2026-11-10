# B03 / M4「归属与审核」施工方案（候选 r5，卷 1/3；r5 只整改二审 r3 SR3-B01（seq 479 参与画师视图包含）及直接连带；r4 已闭合 SR-B02/SR-B03，零回退零重写）

> 判据＝项目最高要求（AGENTS.md 顶部五项原文，见派单；PASS 需五项同时成立）。本方案只回答「放在哪个文件、怎么算、怎么验」；规则原文以 `artifacts/B03/rule-table.md` 各行「原文」列为准（回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`，不重述）。
> 范围：seq 63、472—479、481—499 共 28 条（§8 M4 行）。本轮只出方案，不写 `src/`、`tests/`、`package.json`。
> 只读边界：`construction-plan.md`、`fill.json`、`rule-table.md`、全部审核报告、`ledger/`、现有 `src/`、`tests/`、既有证据一律不改。
> 分卷：本卷 §0—§5；卷 2 `m04-plan.<sha8>.2.md` §6—§8；卷 3 `m04-plan.<sha8>.3.md` §9—§11。sha8＝三卷按 1→2→3 拼接的 SHA256 前 8 位。候选层恒一份逻辑候选。**本候选未宣布 PASS**（见卷 3 §11）。

## §0 一页结论

| 项 | 值 |
|---|---|
| 28 条 → | 新增产品文件 10、修改既有产品文件 11、新迁移 2 份（007/008）、新测试文件 16、修改既有测试 1 |
| 端点 | M4 实现 11 个（§4：已列 5＋新增 6，§9.2-3）；**不建** `POST /attribution/:pid/owner`（差异登记卷 3 §9.2） |
| `[选择]` | 7 项（卷 2 §8）；既有 12+8 项取舍零改选 |
| 出口三件事 | ①归属判定与落库＝§3.2+§7.1（含 552 两判定，§6.1）；②SUP-06＝§7.2（出口执行，证 `evidence/m4-sup06.txt`）；③撤销与审计＝只追加链+undo（§3.3/§7.1 用例 492） |
| 接收 | 552（M1 移交，`evidence/m1-deferred.md` §1）、542 归属面（同文件 §7）、184 宿主与入口路由（fill notes[18]） |
| 不代验 | 展示/执行面归 M5/B05/B06/B08（卷 3 §9.1）；全部 PENDING 不写已决 |

## §1 范围与出口

### 1.1 本里程碑 28 条逐条点名

seq 63、472—479、481—499 共 28 条；逐条落点与验收用例见卷 2 §6（28 行）。

### 1.2 接收面（只做登记指向本里程碑的部分）

| 源 | 接收内容 | 依据 |
|---|---|---|
| seq 552（M1 移交） | GM-131 两项独立判定：①同平台重复相同原图→主记录取上传较早来源、其余关联保留；②跨平台展示优先级 P>Y>D（判定面 `ownership.js`，展示归 B05/M5）；夹具与验收见卷 2 §6.1 | `evidence/m1-deferred.md` §1 |
| seq 542 归属面（M1 移交） | 解除绑定后作品归属恢复正确的端到端证据（`evidence/m4-*.txt`）；identity 侧 M1 已落，不重做 | 同上 §7 |
| seq 184 入口部分（M3 移交） | 审核工作台宿主 `ReviewWorkbench`＋入口路由 `#/review/:itemId?`；SourceButtons「详细记录」改真实进入宿主；F13 卡片与深链注册仍归 B08 | fill notes[18]、`candidates/m03-plan.8419ba14.md` §6.4-2 |
| query.js 内登记（M3） | open 故障携带 issue（sharedIssueId 同一处理对象）；本里程碑接宿主 | `src/server/artist-panel/query.js:25-27` |

M1/M3 自验部分不代验不重写；接收部分不写「已实现」外口径（回填归 M6）。

### 1.3 出口三件事落点

1. **归属判定与落库**：归属事实只存 002/008 的 attribution 表；判定唯一点 `attribution/ownership.js`；写入唯一路径＝受理→结论应用（§3.2）。
2. **SUP-06 待核唯一性**：`tests/integration/attribution/sup-06-coop-review-unique.test.js`（用例名含 `SUP-06`）→ `evidence/m4-sup06.txt`，出口执行；反向注入见 §7.2。
3. **撤销与审计全绿**：`review_decision` 只追加不更新；undo＝新行恢复 before；审计链（原/新结论、目标、时间、证据、处理结果、不可撤销反馈）用例 492 全套（§7.1）。

## §2 数据模型

迁移只追加编号文件（construction-plan §4 D2），接在既有 `006_account_health_columns.sql` 之后；不建并行表、不改旧迁移。

### 2.1 复用表（002_attribution.sql 已建骨架，本批加列）

| 表 | 新增列（008_attribution_columns.sql） | 支撑 seq |
|---|---|---|
| `work_attribution`（PK pid） | `yid TEXT`、`main_artist_id INTEGER`、`archive_society_id INTEGER`、`p_link_state TEXT CHECK('none','linked','disputed') DEFAULT 'none'` | 482/486；473/475；479/496；486/488/495 |
| `work_participant`（PK (pid,artist_id)） | 不加列（参与事实即行存在；证据存 review 侧） | 473/475 |
| `review_item`（UNIQUE(kind,subject_key)） | `status TEXT CHECK('open','resolved') DEFAULT 'open'`、`evidence TEXT NOT NULL DEFAULT '[]'`、`note TEXT NOT NULL DEFAULT ''` | 494/475；495/498/499；492/485 |
| `review_decision` | `item_id INTEGER NOT NULL`、`verdict TEXT NOT NULL`、`payload TEXT NOT NULL DEFAULT '{}'`、`before TEXT NOT NULL DEFAULT '{}'`、`supersedes INTEGER`、`status TEXT CHECK('applied','undone') DEFAULT 'applied'`、`at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))` | 492（撤销链与审计） |
| `ai_proposal` | `item_id INTEGER NOT NULL`、`task_text TEXT NOT NULL`、`proposal TEXT`、`evidence TEXT NOT NULL DEFAULT '[]'`、`status TEXT CHECK('pending_ai','proposed','approved','rejected') DEFAULT 'pending_ai'`、`at TEXT（同上默认）` | 490；491；491 |

不设 `operator` 列：本工程无多用户/鉴权（construction-plan §12），操作者以常量 `'local'` 记入 decision payload；不为常量设列（五项之 4）。

552 来源事实（GM-131 判定输入）由 attribution 存储层持久化：经既有端点 #2（必要时 #4）受理/结论路径、repository 唯一写口写入 `review_item.evidence` 结构化条目，每条至少含 `sourceWorkId`（真实来源作品标识）、`platform`（来源作品发布平台，权威＝该条目；与 `account.platform` 分层不同、不互为副本）、`uploadedAt`（**来源侧原始上传时间，来自来源证据，不以本地入库时间代替**）、上传者账号/画师引用键、「重复相同原图」可信依据。不新增跨来源匹配算法；008 不加列、不建第二事实表；取舍见卷 2 §8 S7。

### 2.2 identity 域加列与加表（007_society_columns.sql）

| 表 | 变更 | 支撑 seq |
|---|---|---|
| `society`（PK id，001 已建） | 加 `name TEXT`、`source_url TEXT`、`status TEXT CHECK('pending_evidence','confirmed') DEFAULT 'pending_evidence'` | 472（独立身份、证据不足保留未确认） |
| `society_relation`（001 已建） | 加 `society_id INTEGER NOT NULL`、`artist_id INTEGER NOT NULL`、`kind TEXT CHECK('verified_member','collaboration') NOT NULL`、`status TEXT CHECK('active','ended') NOT NULL DEFAULT 'active'`（生命周期位：在任/已退出；不构成第三类关系，477 无第三类断言不变）、`started_at TEXT`（NULL=时间未知，不补造）、`ended_at TEXT`（NULL=退出时间未知或在任，不补造，**不再承担有效状态语义**）、`evidence TEXT NOT NULL DEFAULT '[]'` | 476/477（多对多、历史、两类顶层、退出事实与时间未知独立表达） |
| `society_account`（新表） | `id INTEGER PRIMARY KEY`、`society_id INTEGER NOT NULL`、`platform TEXT NOT NULL`、`account_uid TEXT NOT NULL`、`UNIQUE(society_id,platform,account_uid)` | 472 plan(1)（社团合法账号） |

冲突状态（495）不设列：由「存在 open 的 `kind='source_conflict'` 事项」（KINDS 八类之一，清单见卷 2 §8 S1）这一事实派生，单一表示（§3.2）。

`review_item.kind` 的枚举唯一权威＝`review.js` 的 KINDS 常量（八类清单见卷 2 §8 S1），**不在迁移加 CHECK**：`kind` 列属 002 基线既有列（`TEXT NOT NULL`），SQLite 追加迁移无法给既有列补 CHECK，只能整表重建——构成后置迁移修缮基线（最高要求 3 禁止）；kind 的全部写入口（端点 #2 受理、#9 导入）都经 review.js 同一受理函数按 KINDS 判定，清单外即 400 invalid_kind / invalid_records，单一实现点覆盖全部写入（五项之 3/4）。007/008 的 CHECK 只随各自迁移**新增**的列走（`review_item.status`、`p_link_state`、`society_relation.kind` 等），CHECK 与列同生，不属后置修缮；故 008 对 `kind` 无 CHECK 不是缺落点，而是权威本就在受理层唯一一处。

## §3 领域逻辑

### 3.1 文件职责（一句话一个）

| 文件 | 职责 |
|---|---|
| `src/server/attribution/repository.js`（新） | 002/008 表唯一读写口（预编译语句，不 import 域内其他文件）；552 来源事实唯一写口与读取投影（待判定作品及其关联来源） |
| `src/server/attribution/ownership.js`（新） | 归属判定唯一定义点：生效归属派生（542/484）、552 两判定（输入＝持久投影＋现行绑定，§3.2）、归档目标解析与参与画师视图包含判定（479，§3.2/卷 2 §6.2）、冲突闸门（495）、p_link_state 生效值 |
| `src/server/attribution/review.js`（新） | 结论语义唯一定义点：受理（kind/subject 唯一、SUP-06 去重、498 独立审核）、结论应用（verdict→ownership/binding/repair 公开面）、撤销、审计；552 来源事实随受理/结论持久化 |
| `src/server/attribution/ai-proposals.js`（新） | AI 任务与建议、人工闸门状态机（pending_ai→proposed→approved/rejected）；无外部 AI 时任务持久「待 AI 处理」（C11） |
| `src/server/attribution/routes.js`（新） | 解包/校验/调用，不写判定（同 identity/routes.js 型） |
| `src/server/identity/societies.js`（新） | 社团语义唯一定义点：建档（证据门）、两类关系生命周期、混排读面（474 SRV）；表写经 identity/repository.js |
| `src/server/identity/repository.js`（改） | 增 society 三表读写函数（identity 域表唯一写者纪律不变） |

### 3.2 状态机与判定唯一定义点

| 状态/判定 | 唯一定义点 | 说明 |
|---|---|---|
| 事项 open/resolved | review.js（status 列只由它改） | pause（494）保持 open 并计数；确认类 verdict 置 resolved |
| 生效归属（main_artist_id、参与者、p_link_state、archive_society_id） | ownership.js，且只经 review.js 结论应用写入 | HTTP 层无第二写入口（§9.2 差异登记） |
| 冲突暂停（495） | ownership.js：存在 open 的 source_conflict 事项即拒绝新归属结论（409 conflict_paused）；open 事项经端点 #2 受理建立（kind='source_conflict'、subjectKey=作品 pid、evidence 承载冲突来源 ID/原始标签/作者 UID/历史人工结论及出处） | 无冲突事项不受累；人工裁决后恢复 |
| 待核集合（475/478） | review_item kind='work_owner_pending'（subject_key=pid） | 可信社团归属作品不入此集合（478，受理时判定） |
| 归档目标（479） | ownership.js#resolveArchiveTarget(pid)：有 archive_society_id→唯一社团文件夹名（经 library/naming.js 派生）；否则 undecided，不猜测 | 下载执行归 B06（§9.1） |
| 参与画师视图包含（479 第 2 段） | `ownership.js#societyWorksForArtist(artistId)`：可信社团归属谓词与 resolveArchiveTarget 同一实现；输入＝repository 持久投影（work_attribution＋work_participant，唯一写入＝结论应用，原始证据 review_item.evidence 可回查）；查询期不推断、不联网；输出＝应包含的社团合作作品条目（同一 pid＋societyId，不携带第二落盘目标）；普通合作不纳入，仍按 473；不建第二可见性模块/关系表 | M5 画师作品视图渲染消费（§9.1）；四条断言见卷 2 §6.2 |
| 有效归属派生（542/484/552） | ownership.js 读时按现行 account 绑定计算，解除绑定无需回写即恢复正确 | 绑定事实唯一出处＝identity `account` 表（§8 选择 4） |
| 撤销链（492） | review_decision 只追加；undo=新行+按 before 恢复；已撤销/已被后继覆盖→409 not_undoable 真实反馈 | 无 UPDATE、无前端假恢复 |
| 关系历史（476/477） | society_relation 行不可变（除退出标记）：退出=置 status='ended'（ended_at 已知则同置，未知保持 NULL，不补造）；重新加入=新行；「曾经成员」＝verified_member 且 status='ended'（与退出时间是否已知无关）；「当前成员」＝verified_member 且 status='active'（不得把过去成员当当前成员，477） | 枚举反例用例固定；`476 退出日期未知仍为历史成员`（重启后复断言，§6） |
| 同平台主记录选择／跨平台展示优先级（552） | ownership.js：输入＝repository 读回的持久来源事实投影（§2.1）＋现行 account 绑定；①同平台重复相同原图→主来源＝uploadedAt 较早者；②跨平台 P>Y>D 独立排序；返回＝主来源标识＋保留关联标识集合（其余来源保留，选择非删除） | 只认来源侧 uploadedAt（写入顺序/本地入库时间不作依据）；展示归 B05/M5；持久读回验收见卷 2 §6.1 |
| AI 闸门（490/491） | ai-proposals.js：建议永不自动写入；approve 经 review.js 同一结论应用路径执行 | 写入路径 0 命中反例用例 |

### 3.3 新增跨域调用点登记（construction-plan §3.3 只读，登记于此与报告，M6 回填补行）

| 调用方 | 被调用 | 用途 |
|---|---|---|
| `attribution/review.js` | `identity/binding.js#writeBinding` | 484/489 确认即账号级绑定；绑定唯一写路径不变 |
| `attribution/review.js` | `library/repair.js#buildRepairPlan` | 497 受理时生成标准待纠错清单（字段断言） |
| `attribution/ownership.js` | `library/naming.js`（目录名派生函数） | 479 归档文件夹命名沿用既有约束 |
| `library/routes.js`（apply handler，经组合根注入） | `attribution/review.js#repairApproval`（read / recordExecution） | 497 执行按批准清单读取与执行回执登记；library 不 import attribution，依赖经 main.js 注入，方向不破坏 |

除上表与既有 §3.3 三行外无任何新跨域调用；依赖单向不破坏。552 来源事实读回为 attribution 域内链（repository→ownership，沿既有依赖方向），不新建跨域入口。

## §4 端点（全部 `/api` 前缀、JSON；11 个＝construction-plan §5.1 已列 5 个＋本批新增 6 个（§9.2-3），无重复注册）

| # | 方法 路径 | 入参 | 返回 | 错误码 | 支撑 |
|---|---|---|---|---|---|
| 1 | GET `/review/items` | query：`status`、`kind`、`subject`（499/184 定位） | `{items:[{item,latestDecision,ai}],counts:{open,total}}` | — | 493 列表/计数、475 入口、499/184 定位 |
| 2 | POST `/review/items` | `{kind,subjectKey,evidence?,participants?,payload?}` | `{item,created,merged?}` | 400 invalid_kind/invalid_subject | 498 受理（独立审核）、**495 冲突闸门前提（open source_conflict 事项经真实 API 建立：kind='source_conflict'、subjectKey=pid、evidence 必填）**、SUP-06 去重（同 subject 已 open→并入参与者不建第二条）、475/478 集合边界 |
| 3 | PATCH `/review/items/:id` | `{note}` | `{item}` | 400/404 | 492 plan(1) 备注编辑与保存（与结论分离） |
| 4 | POST `/review/items/:id/decision` | `{verdict:'confirm'\|'pause'\|'other_note',payload?,note?}` | `{decision,item}` | 400 invalid_verdict/invalid_note（485 空白备注）、409 conflict_paused（495） | 481—489、492、494—498 的全部结论动作；确认即存（492） |
| 5 | POST `/review/decisions/:id/undo` | — | `{restored,item}` | 404/409 not_undoable（真实反馈） | 492 撤销（恢复 before、审计入链） |
| 6 | POST `/ai-proposals` | `{itemId,proposal,evidence?}` | `{proposal}` | 400（空建议/事项不存在） | 490/491 外部 AI 唯一写入面（本批不联网，C11） |
| 7 | POST `/ai-proposals/:id/:verdict` | `:verdict ∈ approve\|reject` | `{proposal,item}` | 400 invalid_verdict、409（已决） | 491 人工闸门：approve 经 §3.2 同一路径执行；reject 回 open |
| 8 | GET `/review/records/export` | — | `{items,decisions,proposals}` | — | 493 plan(3) 导出 |
| 9 | POST `/review/records/import` | `{records}` | `{imported,merged}` | 400 invalid_records | 492 plan(5)/498 plan(2)：已存在 subject→保留现况、旧结论仅作证据引用并入，不无声覆盖；新记录一律 open 待核（§8 选择 2） |
| 10 | POST `/societies` | `{name?,sourceUrl?,evidence}` | `{society}` | 400（无证据不编造，472） | 472 建档 |
| 11 | POST `/societies/:id/relations` | `{artistId,kind:'verified_member'\|'collaboration',action:'join'\|'leave'\|'rejoin',evidence,at?}` | `{relation,history}` | 400 invalid_kind（无第三类，477） | 476/477 关系生命周期与历史 |

**不建**：`POST /attribution/:pid/owner`（差异登记卷 3 §9.2）。repair 执行沿用既有 `POST /library/repair/:id/apply`（M2 已建，路径与方法零改动）：批准与执行是 497 的两步，非重复入口；闭合契约（批准快照+digest 封印进 `review_decision.payload` → 经注入 `review.js#repairApproval` 按 `:id` 读批准清单、请求体不作依据 → 撤销/重复拒绝 → 执行期内容变化按 reason 映射 409/500 → 成败回执关联 decisionId）全文见卷 3 §9.2-5；调用方＝审核工作台 UI（批准后携 `:id`）。SSE：#2/#4/#5/#6/#7 变更后经既有 §5.2 流发 `review-changed`（stream.js 加常量；首个发布/消费方均在本里程碑：#493 工作台重取）。

## §5 前端三文件（`src/web/review/`）

| 文件 | 职责 | 状态归属 |
|---|---|---|
| `ReviewWorkbench.vue`（新） | 列表与路由定位：拉取 #1、筛选（493）、未处理计数、刷新、JSON 导入/导出（#8/#9）、按路由 locator（itemId/issue）定位滚动选中；未找到→「未找到/不可用」态＋列表退路（499），不默认作结论 | 列表数据＝组件内 fetch（持久态在 sqlite）；筛选态＝`shell/store.js#reviewFilter`（会话内，§6.4） |
| `ReviewItem.vue`（新） | 单事项卡片：Y/P 来源链接、作者 UID、结论下拉**切换即 POST #4**（492 选择即存）、备注+保存（#3）、撤销（#5）、pause/other_note 动作；file_repair 批准后执行按钮（携 `:id`＝批准 decision id）；成功/失败（含 409 `plan_changed`）真实反馈 | 交互临时态组件内；结论/备注持久态经 API 入 sqlite |
| `EvidencePanel.vue`（新） | 证据引用展示：任务原文、AI 建议+范围+证据+不确定性（491）、approve/reject（#7）、处理结果与失败反馈（492/493） | 同上 |

**路由**：新建 `src/web/shell/routes.js`（M4 只注册 `review` 目标）：`parseHash(location.hash) → {page:'review',itemId?,issue?} | {page:'home'}`；`#/review`、`#/review/:itemId`、`#/review/?issue=<sharedIssueId>` 三型。「M5 建面」按 184 接收登记提前至 M4（差异登记卷 3 §9.2）；M5 同文件补 `openTarget(kind,id)`，不建第二套路由。`App.vue` 内容槽按 page 切换组件，布局骨架不动；hashchange 在 `web/main.js`，同时订阅 SSE `review-changed` → `store.js#reviewRevision` 自增 → 工作台重取（单一消费方）。

**184 接线的具体改法**：「详细记录」入口改为 `location.hash = '#/review/?issue=' + encodeURIComponent(menu.faults[0].issue)`；删除占位提示与 detailOpen 块（消费方消失即删）；issue 无对应事项→499 未找到态＋列表退路（F13 注册仍归 B08）。M3 的 184 E2E 用例随接收改造为「右键进入工作台路由并携带同一 issue」（卷 3 §10）。

**主题复用（493）**：三文件只读既有 `theme.js`/`tokens.json` 与全局交互规范（150ms Ease-out、控件态、滚动安全），不新增 token、不引入 S04/F17/G129 局部规则；反例断言见卷 2 §6。
