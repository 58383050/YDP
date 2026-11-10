# B03 / M4 施工方案（候选 r5，卷 2/3：§6—§8）

> 承卷 1（`m04-plan.<sha8>.1.md` §0—§5）；卷 3 `m04-plan.<sha8>.3.md` §9—§11；sha8＝三卷按 1→2→3 顺序字节拼接的 SHA256 前 8 位。判据＝五项原文（见卷 1 头）。**本候选未宣布 PASS。**

## §6 逐条落点表（28 行；用例名均含 seq 数字）

层：SRV=node:test；DB=迁移/repository；UI=Playwright；负向=只验不存在。

| seq | 规则ID | 实现位置 | 层 | 验收（用例名 / 命令） |
|---:|---|---|---|---|
| 63 | G-CAND-69 | 负向核验：`attribution/review.js` KINDS 八类清单（卷 2 §8 S1）中不存在「跨来源已关联同作品但内容疑似不同」提醒类——即无 `cross_source_suspect` 类；相似簇/源记录承载归 B05/B06（不代验） | 负向 | unit `63 提醒类型枚举 0 命中`（对 KINDS 该子集双 0 命中：KINDS 不含 `cross_source_suspect`，且全仓无创建该类事项的代码路径） |
| 472 | G-CAND-493 | `identity/societies.js` 建档 + `007` society/society_account | SRV/DB | unit `472 社团独立建档`、`472 五类单项线索反例`；integration `472 证据门与未确认保留` |
| 473 | G-CAND-494 | `attribution/ownership.js#applyOwnerDecision`（confirm 主作者） | SRV | unit `473 主作者归入与参与关联`、`473 四类反例不指定主作者`；integration `473 待核确认后归入` |
| 474 | G-CAND-495 | `identity/societies.js#listForPanel` + `artist-panel/query.js`（混排读面）；行内标识渲染留 M5（§9.1） | SRV | integration `474 混排与类型标识读面`、`474 不合并成员账号` |
| 475 | G-CAND-496 | `review.js` 受理 kind='work_owner_pending' + 端点 #1 查询 | SRV | integration `475 待核入口与主作者待核实呈现`、`475 反例不猜测归属` |
| 476 | G-CAND-497 | `societies.js` 关系生命周期 + `007` society_relation（status 生命周期位） | SRV/DB | unit `476 多对多与历史留存`、`476 无可信时间不补造`；integration `476 退出重加入历史`、`476 退出日期未知仍为历史成员`（退出事实可信、ended_at 保持 NULL，重启后复断言不变） |
| 477 | G-CAND-498 | `007` kind CHECK 两类 + status 生命周期位（不构成第三类） + `societies.js` | DB/SRV | unit `477 两类枚举与历史状态`（含 status='ended' 不判在任）、`477 无第三四类反例`、`477 单作品不扩正式成员` |
| 478 | G-CAND-499 | `review.js` 受理集合边界；右侧重要区挂载点归 B08（登记） | SRV | integration `478 可信社团作品不入待核集合`、`478 不虚构确认状态` |
| 479 | G-CAND-500 | `ownership.js#resolveArchiveTarget`（归档目标）＋ `ownership.js#societyWorksForArtist`（参与画师视图包含判定＝查询面，唯一落点，§3.2/§6.2） | SRV | unit `479 社团唯一归档目标`、`479 反例不猜测归档`、`479 参与画师视图包含`（§6.2 四条断言）；integration `479 视图引用同一身份落盘一次`（执行归 B06，目标值消费 §9.1） |
| 481 | G-CAND-502 | `review.js` work_coop 结论应用（同 PID 与已核实身份；按页留痕） | SRV | integration `481 整 PID 范围与一页依据留痕` |
| 482 | G-CAND-503 | `review.js` 纠错分支 + `ownership.js` 链路生效 | SRV | integration `482 纠错建新链解除旧链`、`482 原 Y 审计保留`、`482 缺证不猜 PID` |
| 483 | G-CAND-504 | `review.js`（artist_label）+ `ownership.js` | SRV | integration `483 正确关联取消错属`、`483 证据不足仅屏蔽待核` |
| 484 | G-CAND-505 | `review.js`（account_ownership）→ `binding.js#writeBinding` | SRV | integration `484 确认即绑定与账号级继承`、`484 单件证据不升级反例` |
| 485 | G-CAND-506 | `review.js`（other_note 非空校验、不隐式转动作、不标完成） | SRV | integration `485 空白备注 400`、`485 备注不转屏蔽批准` |
| 486 | G-CAND-507 | `ownership.js` p_link_state 生效值+查询（展示随 B05） | SRV | integration `486 争议关联不作可信来源判定面`、`486 原作品与证据保留` |
| 487 | G-CAND-508 | `review.js`（单页确认扩展同 PID 全页，覆盖旧门槛） | SRV | integration `487 单页确认扩展全 PID`、`487 范围反例不涉他 PID` |
| 488 | G-CAND-509 | `review.js`（解除与替换分离） | SRV | integration `488 无正确 PID 仅解除`、`488 不自动推断新 PID` |
| 489 | G-CAND-510 | `review.js` → `binding.js#writeBinding`（确认即绑定，同一路径） | SRV | integration `489 确认即账号级绑定`、`489 对象反例不误绑` |
| 490 | G-CAND-511 | `review.js` other_note→`ai-proposals.js` 任务 | SRV | integration `490 备注转 AI 待处理任务`、`490 AI 不虚构反例` |
| 491 | G-CAND-512 | `ai-proposals.js` 闸门 | SRV | integration `491 建议不自动写入（写入路径 0 命中）`、`491 批准后才执行`、`491 任务建议证据结果审计链` |
| 492 | G-CAND-513 | `review.js` 结论/撤销/审计 + 端点 #3—#5/#9 | SRV | integration `492 选择即存`、`492 撤销真实恢复`、`492 不可撤销真实反馈`、`492 审计字段与只追加`、`492 重复提交刷新导入不无声重复` |
| 493 | G-CAND-514 | `web/review/` 三文件（复用 theme/tokens/通用交互） | UI | e2e `493 复用主题与功能清单`、`493 反例不复用局部规则` |
| 494 | G-CAND-515 | `review.js` verdict='pause' | SRV | integration `494 暂不处理留待办并计数`、`494 无授权副作用反例` |
| 495 | G-CAND-516 | `ownership.js` 冲突闸门（open source_conflict 派生） | SRV | integration `495 冲突暂停新归属`（前提：经 #2 受理建 open source_conflict 事项→同 pid 结论应用 #4 得 409 conflict_paused）、`495 原始证据可回查`（该事项 evidence 含原始 Y/候选链接/历史结论出处）、`495 无冲突不受累`（无 open source_conflict 时 #4 正常） |
| 496 | G-CAND-517 | `review.js`（受理 kind='society_tag_conflict'，KINDS 八类之一）+ `ownership.js`（人工指定唯一归档社团） | SRV | integration `496 指定唯一社团并解除争议`、`496 证据不足阻止归档`、`496 指定记录可审计` |
| 497 | G-CAND-518 | `review.js` file_repair 清单/批准（快照+digest 封印入 decision.payload，§9.2-5）+ 注入 `library/routes.js` 按批准执行 + 既有执行器（含预期大小；仅临时图库） | SRV | integration `497 清单字段（含预期大小）`、`497 批准前操作计数 0`、`497 批准后执行校验与回滚`、`497 执行闭合（按批准清单/撤销拒绝/重复拒绝/回执含 decisionId）`、`497 批准后源内容变化返回 409 且不执行原批准`（同字节数改 SHA256→HTTP 409、文件/登记不变、无成功回执、回执含 decisionId）、`497 不真实文件操作` |
| 498 | G-CAND-519 | `review.js` 受理 kind='source_link'（新来源记录独立核实，KINDS 八类之一）+ 端点 #9 导入语义 | SRV | integration `498 新记录重新核实`、`498 导入刷新不无声覆盖`、`498 旧作用域决定不反向撤销` |
| 499 | G-CAND-520 | `shell/routes.js` + `ReviewWorkbench.vue` 定位器 | UI/SRV | e2e `499 深链定位`、`499 未找到退路`；unit `499 定位器不猜测匹配` |
自检：28 行/28 个 seq，与 §1.1 点名对齐，无缺号重复；行序同 fill.json rows。

### 6.1 移交接收验收（M1 移交，落 `ownership.js`）

- **552（GM-131）**两项判定分别验收（单测 `attribution/ownership.test.js`；集成落既有 `attribution/source-preference.test.js`）：
  - `552 同平台重复相同原图较早来源胜出`：同画师同平台同一已证实原图两条来源，**先插较晚上传者、再插较早者**→主来源＝uploadedAt 较早者，不按写入顺序/本地创建时间；较晚来源仍按 sourceWorkId 查回、关联保留；
  - `552 跨平台 P 优先于更早的 Y`：P 优先，Y 关联与原始时间证据保留，不因 Y 更早改优先级；其余关联保留；
  - **持久读回协议**（两夹具各自执行）：经既有 #2（必要时 #4）写入 §2.1 结构化事实→**关闭库、销毁服务、重装 repository/ownership**→只从原库与现行绑定读回投影再判定——不重放夹具、不再传 uploadedAt/platform、不借原进程内对象；重启后判定结果、全部关联标识与时间/平台证据可追溯且一致。展示归 B05/M5；证据 `evidence/m4-integration.txt`。
- **542（GM-009）**口径见卷 1 §1.2（归属重算在本批 `ownership.js`，证据 `evidence/m4-*.txt`）。

### 6.2 seq 479 参与画师视图包含（SR3-B01 闭合：落点、四条断言、分界与勾选表口径）

**落点（唯一）**：`attribution/ownership.js#societyWorksForArtist(artistId)`，与 `resolveArchiveTarget` 同文件。为何放 ownership.js 而非 `artist-panel/query.js`：①判定输入全是 attribution 持久事实（`work_attribution.archive_society_id`、`work_participant`、open `source_conflict` 派生），只有 attribution/repository 持有，放 query.js 须跨域 import 或复制投影，破坏依赖单向；②479 三段（归档目标/视图包含/证据≠成员身份）是同一规则文本，判定唯一点已在 ownership.js，另设即第二套可见性判定（最高要求 3/5）；③query.js 是侧栏跨域只读组装（画师/账号/健康），不是作品视图判定层。不新建第二个可见性模块、不建第二张关系表：参与事实即 work_participant 行，归属事实即 work_attribution 列，证据回查走 review_item.evidence。夹具：unit 落 `attribution/ownership.test.js`（repository 夹具）；integration 与 `479 视图引用同一身份落盘一次` 同文件，经真实 API（#2/#4/#10/#11）建立持久事实，查询期零推断、零联网、不再抓网络。

**四条断言**（每条：输入→期望→可检出的错实现）：

| # | 断言 | 输入 | 期望 | 抓住的错实现 |
|---|---|---|---|---|
| 1 | 包含 | 画师 A、B 各有可信参与行（work_participant，经结论应用写入）；作品 W 有可信社团归属（archive_society_id 经结论应用写入，无 open source_conflict），主作者未知 | `societyWorksForArtist(A)` 与 `(B)` 均包含 W（同一 pid）；主作者未知不排除 | 只按 main_artist_id 过滤→两集合缺 W，FAIL |
| 2 | 同一身份 | 同断言 1 夹具 | 两视图与社团视图引用同一作品身份（同一 pid）；每视图该条目恰 1 份；不产生第二条作品记录 | 为包含而复制一条 work 记录→pid 重复/条目数>1，FAIL |
| 3 | 不重复落盘 | 同断言 1 夹具 | `resolveArchiveTarget(W)` 唯一＝社团文件夹（naming.js 派生）；目标集合不含画师 A/B 文件夹；视图条目只携带身份引用（pid＋societyId），不携带第二落盘目标（判定与落盘解耦，B06 消费该目标值，§9.1） | 包含时顺手把落盘目标改成画师目录→目标集合多画师目录/条目带第二目标，FAIL |
| 4 | 反例 | 普通多人合作作品 V：无可信社团归属，主作者可信或待核；参与/归属证据不足的任意作品 | V 不因本规则进入参与画师视图，仍按 473（主作者视图归入＋其他参与者关联入口）；证据不足不猜、不纳入 | 覆盖过宽把 V 纳入，或证据不足凭猜测纳入→FAIL |

**分界与勾选表口径**：M4 交出＝可脱离 UI 单测/集成的查询结果（`societyWorksForArtist` 返回集合）＋归档目标值；M5 接＝画师作品视图渲染与「视图仍显示」断言，接缝＝上表条目结构（pid＋societyId）与 §9.1 登记行。**G-CAND-500 在 M4 收口不勾满**：fill 状态保持「未实现」，实现位置可填两落点、实际证据＝M4 unit/integration 运行记录；渲染验收随 M5 完成后该行才勾满（B03 批内）。读面测试通过不得写为「视图已验收」。

## §7 验收与证据

### 7.1 命令与证据文件

| 命令 | 覆盖 | 证据 |
|---|---|---|
| `npm test`（node --test） | §6 与 §6.1 全部行 | `evidence/m4-unit.txt`、`m4-integration.txt`（含用例名） |
| `npm run test:e2e`（Playwright） | 493、499、184 接收行 | `evidence/m4-e2e.txt` |
| `node tools/verify-readers.mjs`（批次 gate） | 新列/新键零读者阻断 | `evidence/m4-verify-readers.txt` |
| `node tools/verify-batch-table.mjs B03` 等三支 | 判定层未动 | `evidence/m4-verify.txt` |

夹具一律经真实 API（#2/#10/#11）建立，不直接写库；497 只在自建临时图库目录验（plan(5) 同向）。497 执行期内容变化验收在既有 `repair-flow.test.js`：批准取得 decisionId→**同字节数改写源文件（SHA256 变）**→真实 apply 请求→断言 **HTTP 409 `plan_changed`**（原因＝`source_digest_mismatch`）、文件与登记不变、无成功回执、回执含 decisionId、快照未被替换；既有回滚断言保留不被吞。552 读回协议见 §6.1。新测试文件 16：unit `identity/societies`＋`attribution/{ownership,review,ai-proposals,reminder-type-negative,dependency-direction}`；integration `identity/societies`＋`attribution/{routes,reception,decisions,ai-gate,records-io,sup-06-coop-review-unique,repair-flow,source-preference}`＋`_fixture.js`；e2e `review-workbench.spec.js`。修改既有测试 1：`tests/e2e/account-buttons-interaction.spec.js`（184 随接收改造）。

### 7.2 SUP-06 唯一性与反向注入

- 正向：同一合作作品（两位可信画师）经 #2 受理两次→仍一条 `work_owner_pending`（UNIQUE＋受理并入分支）；参与者增减→同一事项更新不新增第二条；`GET /artist-panel?mode=exception` 计数不含参与画师、`account_fault` 0 行；唯一性不依赖通知（无通知仍只一条）。
- 反向注入：施工轮临时把受理「同 subject 已 open→并入」改为绕过直接插入第二条→UNIQUE 拒绝、**受理失败**→`sup-06` 的「受理成功且仅一条」断言 FAIL（变异被检出）→还原 PASS。输出落 `evidence/m4-reverse-sup06.txt`。
- E2E 反向：临时改 `routes.js` 定位解析（itemId 错位）→`499 深链定位` 必 FAIL→还原 PASS（`evidence/m4-reverse-e2e.txt`）。

### 7.3 验收观感登记（§13.3 口径）

474 行内标识、486 前台展示、478/499 右侧重要区在 M5/B05/B08 建成前以读面/路由层断言取证，证据注明「夹具驱动＋接缝未实现」；479 视图包含同理（判定/查询面 M4 取证，渲染与视图断言随 M5，§6.2 口径）。

## §8 `[选择]` 清单（7 项；既有取舍零改选）

| # | 事项 | 取舍 | 理由 | 替代方案 |
|---|---|---|---|---|
| S1 | review_item 的 kind 统一枚举 | 八类（逐类标注需要的 seq）：`work_owner_pending`（475/478 待核集合与边界；473/487 结论作用对象，受理同一 kind）、`work_coop`（481 整 PID 确认）、`source_link`（498 新来源记录受理；482/488 Y→P 纠错/解除的结论作用对象）、`artist_label`（483）、`account_ownership`（484/489）、`source_conflict`（495 冲突闸门前提）、`society_tag_conflict`（496 冲突社团指定）、`file_repair`（497 纠错清单）。485/490/492/494 为结论级（other_note/pause/选择即存/撤销），作用于任意已列 kind 事项，不新增 kind | 原件逐场景书写但未给统一清单；kind+subject_key 唯一（§4 已批结构）需要有限枚举才能承载 SUP-06 与 63 的枚举断言。八类＝本批受理面实际需要全集：多一类即给不存在的东西加判定（63 负向断言），少一类则对应 seq 前提不可经真实 API 构造（495） | 每场景独立表（表数量与写入口倍增，违反单一实现） |
| S2 | 导入 JSON 的记录状态语义 | 导入一律 open 待核，旧结论仅作证据引用保存 | 492/498 只给不无声重复/覆盖约束，未给导入后状态；498 明文重新审核 | 导入即恢复旧结论（违反 498） |
| S3 | 新增受理/导入导出/社团公开面（#2/#8/#9/#10/#11） | 建 | 498/492/493/472/476/477 各行 plan 断言无既有可执行入口；夹具纪律要求经真实 API | 复用 ai-proposals 通道（对象与语义均不符） |
| S4 | 542/484 归属有效性读时派生（按现行绑定计算），解除不回写 | 读时派生 | account 表是绑定唯一事实；回写会造成同一事实两处表示 | 解除时批量改写归属行（双写、破坏证据只增） |
| S5 | `POST /ai-proposals/:id/:verdict` 的 `:verdict` 取值 | `approve\|reject` 两值 | 491 plan(2)(3) 只给人工批准/继续待核语义，未写枚举；两值即批准与拒绝（拒绝回 open）的动词映射 | 单一 action 布尔（丢失拒绝语义与拒绝回 open 路径） |
| S6 | 执行期失败与撤销/重复的 HTTP 状态/错误名 | 409 Conflict＋具名错误，映射见 §9.2-5② | G-CAND-518 未规定 HTTP 码/错误名（**非原件逐字要求**），只要求执行期核验、拒绝不符与真实恢复；409 表达批准前提已变化，错误名透传可追溯 | 200 携 reason（无法按状态码区分成败）；一律 500（误报服务端故障） |
| S7 | 552 来源事实存储形式 | 复用 `review_item.evidence` 结构化条目（经 #2/#4 与 repository 唯一写口），不建新表/新列 | 随受理产生、随审计回查；evidence 是 008 在列 append-only JSON 列，单一持久位置支撑重启读回 | 新建来源记录表（写入口倍增）；仅进程内对象（重启即失） |

