# B03 M7 记账收尾 · 整改 r7（回应二审 r4 `FINAL: FAIL/3` + 61 行「已实现」逐段重推）

判据＝项目最高要求五项（派单原文照抄，报告 §六 逐条表态）。本轮零代码改动，只做记账与报告文字修正；`src/`、`tests/`、`.git/hooks/`、`tools/`、`ledger/`、`package.json` 零触碰。

## 一、三条点名问题处置（改前状态 → 改后）

### A1. M7S4-E01：G-CAND-31（seq 26）——已实现 → **未实现**

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:204` 四分句逐段核：

| 分句 | 判定 | 依据 |
|---|---|---|
| ①已知名/历史别名收集 | 覆盖 | artist_name 多行存储（`001_identity.sql:8-19`，kind ∈ current/former/alias）+ 改名留痕 `repository.js:111-118`（旧 current 降 former） |
| ②前端悬停展示已知其他名称 | 覆盖 | `names.js:88-99` hoverNames ← `artist-panel/query.js:32` → `ArtistRow.vue:111-115` nameTitle（「其他名称：…」）；原文「不断言悬停展示每次改名的时间/证据」只豁免②的时间面，不豁免③④ |
| ③改名记录及名称历史状态 | **未覆盖** | `names.js:34-39` renameArtist 只调 `repo.setCurrentName`，改名路径不写 identity_event——全 src `repo.addEvent` 调用点枚举：binding.js 14 处（绑定生命周期）+ names.js:72/:82（别名证伪/恢复），无任何 rename/name_changed 事件；A→B 与 A→B→A→B 落库后同名同来源同账号，改名过程不可追溯 |
| ④确认的改名时间线（_name_history.md） | **未覆盖** | `_name_history` 语义在 src/ 无等价载体（grep 0 实现命中） |

另一条真实写入链核查（派单要求先证）：不存在——addEvent 全部调用点已枚举如上，无改名路径调用。`001_identity.sql` 无名称历史表。③④属本批内部缺段（BATCH_PLAN §6.1(c) 不成立：无他批登记承载）→ 按 §6.1 整行改判未实现。r6 台账该行「已核覆盖」结论撤销。

### A2. M7S4-E02：G-CAND-153（seq 146）、G-CAND-170（seq 163）——已实现 → **未实现**（同一断点合并计一条）

- **seq 146 已交付局部如实保留**：①1→2→4→4…间隔序列（`stageIntervalMs` probe-plan.js:18 ← initialPlan:40 ← decideAction human-actions.js:16 ← commitAction:39 ← `account-health/routes.js:39` 人工停用动作真实生产链）。
- **seq 146 缺段**：②「探活仅检查同一已保存身份的账号真实主页……核实恢复成功后按G152同账号按钮自动重新显示、无额外提示」＝探活运行段无生产入口。
- **seq 163 已交付局部如实保留**：①人工清理链（decideAction normal 分支 `human-actions.js:25-34`：:30 plan 重置 pending 清零、resolveIssue 只关当次共享待办 ← routes.js:39 真实 POST 端点）。
- **seq 163 缺段**：②「此账号以后再次出现新的、与其身份可靠绑定并符合现行规则的404故障时，仍须通过原F13/已Locked账号故障处理路径重新进入处理区」＝新可信 404 的生产写入入口缺段。
- **共同断点（逐段举证）**：`createProbeRunner` 仅 `account-health/routes.js:12` 构造（:13 进 services 返回，全 src 无 `runProbe`/`deliverResult` 生产调用；路由 handler 只走 commitAction 人工链）；`recordTrusted404` 唯一生产调用在 `probe-runner.js:51`。`tools/verify-readers.mjs` 实跑输出独立佐证：`createProbeRunner.runProbe src=0 tests=27`、`createProbeRunner.deliverResult src=0 tests=18`、`createAccountHealthServices.runner src=0 tests=46`——生产 src 0 调用。`actions.test.js:137/:147`、`account-buttons-interaction.spec.js:149/:161` 为测试直接驱动 runner，不构成生产上游。与 seq 166（G174 已判未实现）同一断点；缺段细节单处表示见 166/146，163 不重复展开。两行 `depends` 本为空，无删除动作。

### A3. M7S4-E03：G-CAND-513（seq 492）、G-CAND-514（seq 493）——已实现 → **未实现**（同一备注保存缺段合并计一条）

- **seq 492 已交付局部如实保留**：①选择即存（`ReviewItem.vue:246` verdict 变更即 POST ← 端点 #4 `routes.js:43` applyDecision）＋备注编辑与「保存」按钮可用（端点 #3 `routes.js:36` PATCH 即存）；②③结论侧＝可靠撤销 `undoDecision`（`review.js:341` before 快照真实恢复、:345-347 not_undoable 真实反馈、:395 undo 审计行）＋审计（review_decision 表 before/supersedes/status）。
- **seq 492 缺段（②③的备注写入半边）**：备注保存链 `routes.js:36 → review.js:459-465 editNote → repository.js:162-164 setItemNote` 直接 `UPDATE review_item SET note`：无保存前值留存、无审计记录、无对应撤销入口——`ReviewItem.vue:178` canUndo 依赖 latestDecision，备注保存不产生 decision。原件 `:4462`「每次实际写入都需提供明确可发现的撤销路径」「撤销操作同样纳入审核日志」对备注写入不成立。`routes.test.js:49-57` 只验证存入读回；结论撤销测试（decisions.test.js:209/:243）不证明备注可撤销。
- **seq 493 缺段（传导）**：原件 `:4474` 第三段显式「结合G512的AI建议人工确认、G513的选择即存及可靠撤销」——G513 备注缺段即本条第三段缺段；暗色消费（.theme--dark 成对样式）与功能清单（e2e :47/:87/:320/:174）只覆盖①②，不代验③。
- 两行 `depends` 本为空；缺段细节单处表示＝seq 492，493 引用。

## 二、逐段重推台账（61 行全覆盖，无模板句）

改前 61 行「已实现」全部逐行从原件取 rule 全文切义务段编号，每段给满足点（生产调用链；测试直接调用域函数、fixture 注入、page.route 打桩不计）与判定。**5 行改判未实现（26/146/163/492/493，见 §一），56 行逐段核后维持**。台账 61 行如下（义务段格式：①摘要→满足点/判定；判定 C=覆盖、P=部分、N=未覆盖）：

| seq | ID | 状态 | ①义务摘要→满足点/判定 | ②… | ③… | 一句结论 |
|---:|---|---|---|---|---|---|
| 11 | G-CAND-15 | 已实现 | ①不新增画师/作品私人备注业务能力→`001_identity.sql:2` artist 字段清单无备注列；schema-negative.test.js:43 断言无字段+无旁路写入入口／C | — | — | 否定型义务缺席可证，已实现 |
| 12 | G-CAND-16 | 已实现 | ①不新增分组/重点关注标记→`001_identity.sql:48` 无分组表与标记列／C | ②维持已有列表、选择、多选、筛选→schema-negative.test.js:56 断言四能力存在／C | — | 否定+保留两段均有着落，已实现 |
| 26 | G-CAND-31 | 未实现（改判） | ①别名收集→artist_name 表+repository.js:111-118／C | ②悬停展示其他名称→ArtistRow.vue:111-115 nameTitle／C | ③改名记录及名称历史→names.js:34-39 只 setCurrentName、identity_event 无 rename 写入／N；④改名时间线→无载体／N | ③④本批内部缺段（§6.1(c) 不成立），改判未实现，见 §一 A1 |
| 45 | G-CAND-50 | 已实现 | ①不增加画师列表直接打开 1an 根目录独立入口→行内控件/右键菜单/路由表三层入口枚举+grep 0 命中／C | ②GM-114=A 单图定位继续有效→保留型条款，跨批登记 seq 696→B05（原文「继续有效」非要求本批新建，不构成 §6.1(c) 缺段）／C | — | 否定+保留两段均成立，已实现 |
| 56 | G-CAND-61 | 已实现 | ①不新增代表作品/封面→artist 字段清单核验无该字段／C | ②保留旧列表与身份管理→routes.test.js:179 listArtistPanel+PATCH/GET 能力存在／C | — | 已实现 |
| 58 | G-CAND-63 | 已实现 | ①同平台同 UID 挂多画师只读冲突提醒→conflicts.js:5 detectConflicts ← writeBinding 调用点 :114/:136/:143 + GET /api/conflicts（identity/routes.js:66）生产链；conflicts.test.js:15／C | ②不自动合并/拆分/改身份→detectConflicts 纯读无写路径／C | ③已撤销关联不得复活→冲突由绑定状态实时推导，解除后不再产出／C | 已实现 |
| 63 | G-CAND-69 | 已实现 | ①不新增跨来源风险提醒→identity 七端点+KINDS 八类枚举 0 命中（reminder-type-negative.test.js:13/:20）／C | ②保留现有相似簇/源记录/多版本规则→保留型不改动（removal.js 未动）／C | — | 已实现 |
| 66 | G-CAND-72 | 已实现 | ①平台+UID 精确只读定位→uidMatchIds:421-434 等值比较 ← applySearch:399 ← onSubmit:352-365 生产链／C | ②无副作用→该段仅 GET /api/artist-panel，0 写请求／C | ③重复跨画师按 G63 只读→并列命中不择一／C | 已实现 |
| 67 | G-CAND-73 | 已实现 | ①不增加人工纯文本备注字段→schema-negative.test.js:106／C | — | — | 已实现 |
| 119 | G-CAND-126 | 已实现 | ①500px 覆盖式侧栏、不改 #app/顶栏、不重算列数→ArtistPanel.vue:6-12 fixed+width 变量，重算类关键字 grep 0 命中（瀑布流容器归 B05）／C | ②关闭不跳页/不重置→App.vue closePanel:88-90 只置开合位／C | ③PYD 字母+编号、单账号不加 1、不凭相似合并→SourceButtons.vue:95-115 sourceLabels 唯一实现／C | 已实现 |
| 126 | G-CAND-133 | 已实现 | ①屏幕居中独立模态→.source-modal fixed inset 居中 :224-231／C | ②Esc 只关模态、侧栏保持→:122-142 阻断冒泡+ArtistPanel.vue:632-641 modalOpen 暂停收起／C | ③拦截焦点→:109-116 聚焦+Tab 圈定；④打开/编辑不触发筛选/跳转/自动查新→0 出网只同源 /api；⑤保留增删改+门槛→POST/PATCH/DELETE 真实端点／C | 五段均有着落，已实现 |
| 127 | G-CAND-134 | 已实现 | ①真正离开+无聚焦编辑时延迟收起、回入取消→scheduleLeave:632-641+cancelLeave:629-631／C | ②跨链接/滑块/表单不误收→mouseleave 只绑 aside 根：11／C | ③焦点/组合输入不关→activeElement 判定+定时器内二次判定；④收起不改勾选/筛选/锚点→close 只置开合位／C | 已实现 |
| 129 | G-CAND-136 | 已实现 | ①取消独立左主导航→grep v-navigation-drawer/nav_drawer 0 命中、252 仅深色 token／C | ②左侧唯一侧栏为 500px 画师列表→aside 唯一／C | ③保留面各按归属批可达→保留型跨批登记（B04/B08/B10）／C | 已实现 |
| 143 | G-CAND-150 | 已实现 | ①筛出有待人工确认事项画师、同画师只一次→exceptionIds:189-203 Set 去重／C | ②只用真实待办→必须 open review item 且 issue 等值、pendingArchive 取真实状态／C | ③筛选不触发裁决/抓取→只读 GET 0 写；④作品级归属待核不拉入参与画师→subjectKey 无 acct: 前缀不相等／C | 已实现 |
| 146 | G-CAND-153 | 未实现（改判） | ①1→2→4→4 间隔序列→stageIntervalMs:18 ← initialPlan ← decideAction ← routes.js:39 生产链／C | ②探活运行/恢复自动显现→createProbeRunner 无生产调用方（verify-readers src=0）、recordTrusted404 唯一生产调用 probe-runner.js:51，与 166 同一断点／N | — | ②本批内部缺段，改判未实现，见 §一 A2 |
| 147 | G-CAND-154 | 已实现 | ①1→2→4→4 间隔一律按月 30 天换算（30/60/120 天）→stageIntervalMs probe-plan.js:18 DAY_MS 换算，同一人工停用生产链／C | — | — | 单段义务已交付，已实现 |
| 154 | G-CAND-161 | 已实现 | ①首次 30 天从右键确认停用瞬间起算→initialPlan(nowMs)＝decideAction 动作时刻（human-actions.js:16）← routes.js:39／C | — | — | 已实现（持久一致性边界为原件自述待 Grill 项，非本批缺段） |
| 161 | G-CAND-168 | 已实现 | ①已停用不得重复提交、不重置停用时刻与计划→already_disabled noop（human-actions.js:10）← routes.js:39 真实端点／C | — | — | 已实现 |
| 162 | G-CAND-169 | 已实现 | ①保存成功后才改呈现、失败如实反馈不谎称→commitAction :43 save 成功后 applied、:45 失败保持原状（human-actions.js:39）／C | — | — | 已实现 |
| 163 | G-CAND-170 | 未实现（改判） | ①人工清理仅关当次故障、不写永久白名单→decideAction normal :25-34 ← routes.js:39／C | ②新可信 404 重新进入处理区→新故障生产写入入口缺段（与 146/166 同一断点）／N | — | ②本批内部缺段，改判未实现，见 §一 A2 |
| 170 | G-CAND-178 | 已实现 | ①已正常且无新待办不得重复提交正常、不刷新 24h 冷却→already_normal noop（:25）冷却字段不更新／C | ②日后新故障待办仍可重新裁决→处理区侧语义（人工路径存在时成立）；新故障产生入口缺段已按互斥口径归 146/163/166 单处表示，本行不重复／C | — | 已实现 |
| 174 | G-CAND-182 | 已实现 | ①故障/待确认两色与淡红整行可辨、文字不只靠颜色→SourceButtons.vue:64-65 常量+tokens:24/:27+visual.spec:59／C | ②停用仍按 G152 隐藏→SourceButtons 隐藏分支／C | — | 已实现 |
| 175 | G-CAND-183 | 已实现 | ①故障按钮 #A54438→tokens:24+SourceButtons.vue:64 消费；visual.spec:86／C | — | — | 已实现 |
| 176 | G-CAND-184 | 已实现 | ①待确认 #66509B 与故障色独立→tokens:27+:65；visual.spec:97／C | — | — | 已实现 |
| 177 | G-CAND-185 | 已实现 | ①浅底+彩色边框+同色文字、禁回退灰边框/实心→buttonStyle:146；visual.spec:106／C | — | — | 已实现 |
| 178 | G-CAND-186 | 已实现 | ①并存时故障为主体边框+紫次标记→:146 主体+:22-26 dot 模板；visual.spec:118／C | — | — | 已实现 |
| 179 | G-CAND-187 | 已实现 | ①边框 2px、故障红/待确认紫轮廓→:66 BORDER=2px+:146；visual.spec:132／C | — | — | 已实现 |
| 180 | G-CAND-188 | 已实现 | ①深色主题保持两主色不提亮→tokens:32+SourceButtons.vue:191-193 暗色消费（二审 r4 B2 独立证实）；visual.spec:144／C | — | — | 已实现 |
| 181 | G-CAND-189 | 已实现 | ①右上角 6px 紫点+右键两项真实待办→:22-26 dotStyle；visual.spec:158／C | — | — | 已实现 |
| 182 | G-CAND-190 | 已实现 | ①圆点 6px 边框内侧不外溢→tokens:22；visual.spec:179／C | — | — | 已实现 |
| 183 | G-CAND-191 | 已实现 | ①深色低饱和底+保留主色/2px/文字色→tokens:33+:246-248/:281-283（二审 r4 独立证实）；visual.spec:199／C | — | — | 已实现 |
| 185 | G-CAND-193 | 已实现 | ①异常筛选与名称搜索互斥→setPanelMode store.js:40-49 单一模式位+ArtistPanel.vue:352-353 onSubmit 首行切换／C ②不叠加交集→:204-210 exception 分支直接返回异常集合、不读 searchIds／C ③不改变 G150 真实筛选范围/画师勾选集/G129 滚动语义→勾选集合 selectedTotal/selectedInFilter 取自 artists 真实 selected、与模式位无关；G129 引用 seq 120/122 登记行／C | ④退出异常筛选后原名称搜索草稿保留和恢复→D002（G197 承载）：leaveException:491-496 applySearch／C ⑤重启清空→D003：无持久化、panelDraft 仅内存态／C | — | 已实现（r9 修订：原件 :1208 全文五段补全，每段补锚；原行只列①②属漏段） |
| 187 | G-CAND-195 | 已实现 | ①入口默认文字不常驻计数→PanelHeader.vue:16-23 恒文案／C | ②启动后显示真实画师数、同画师只计一次→ExceptionFilterBar count=去重集合长度／C | ③不混账号/事件/未读数→源为画师集合；④空结果如实→EmptyState／C | 已实现 |
| 189 | G-CAND-197 | 已实现 | ①原词非生效草稿保留、不叠加→panelDraft store.js／C | ②返回/清零恢复并应用（D002）→leaveException:491-496 applySearch／C | ③重启清空（D003）→无持久化 grep 0 命中／C | 已实现 |
| 192 | G-CAND-200 | 已实现 | ①归零自动退出回普通列表→watch exceptionOrder:305-313 next.length===0／C | ②不残留虚假数量→集合真实重算；③不触发额外处置→0 写请求；④D002 恢复草稿→leaveException／C | — | 已实现 |
| 193 | G-CAND-201 | 已实现 | ①不出现新增人数提示/「新增0位」替代弹窗→grep 0 命中+e2e 反例正则 0 命中／C | ②已有画师新增待办只更新状态/行内提醒→review-changed 事件→fetchOpenItems:469-478 重取链真实／C | — | 已实现 |
| 196 | G-CAND-204 | 已实现 | ①清零自动退出+可见区顶部一次性提示 3 秒消失→leaveException(true)→showExceptionNotice:493+tokens durationMs:3000+store.js:77-87 seq 防旧定时器／C | ②不滚动/不抢焦点/不改勾选→0 scroll/focus/写请求／C | ③不进右侧通知栏→左侧局部元素；④D002 恢复草稿→leaveException／C | 已实现 |
| 472 | G-CAND-493 | 已实现 | ①社团独立身份建档、有证据才建→createSociety societies.js:27（:10 requireEvidence、:37 pending_evidence）← attribution/routes.js:84 ← main.js 装配生产链+007 迁移／C | ②单项线索不自动认定→societies.test.js:38 五类反例／C | ③不扩大已定功能/抓取统计→负向无该分支；历史展示原文明确不预先决定／C | 已实现 |
| 475 | G-CAND-496 | 已实现 | ①独立归属待核实查看入口→work_owner_pending 受理（receiveItem review.js:73）← 端点 #1/#2 ← main.js 装配+工作台列表消费／C | ②确认前不归入个人画师列表、不猜测主作者→reception.test.js:25 反例／C | ③入口位置按 G499→同批登记 478/479／C | 已实现 |
| 480 | G-CAND-501 | 已实现 | ①社团条目不列成员、画师条目不显示所属社团→grep 成员/所属社团/旗下画师 0 命中／C | ②同列表混排类型明确→entries 合并+data-kind+标签／C | ③作品显示只依作品级证据→无成员关系分支；④不删历史资料/署名→0 删除路径／C | 已实现 |
| 481 | G-CAND-502 | 已实现 | ①整 PID 审核能力保留→work_coop 分支 review.js:170-191（范围=同一 PID attribution 行）／C | ②全页证据门槛已被 487 后发反转→按 G557 只执行剩余有效内容／C | ③一页依据随 decision.payload 保存→review.js:330-335 payload 并入 addDecision；decisions.test.js:44-45 断言 decision.payload.page（r9 修订：原「:176 page 入 evidence」有误——review.js:176 是画师 ID 校验循环 unknown_artist，不承载 page）／C | 已实现 |
| 482 | G-CAND-503 | 已实现 | ①人工纠错建新链+解除旧链、原 Y 与审计保留→relink :232-242（:240 解除、:241 建新链）+yid 列 before 快照可撤销+evidence append-only／C | ②缺证不猜 PID→:235 correctPid 必填 400／C | — | 已实现（结论侧撤销=undoDecision 交付，decisions.test.js:268） |
| 483 | G-CAND-504 | 已实现 | ①有证据纠正画师归属、取消错属→confirm_artist :198-209／C | ②证据不足只屏蔽保留待核→block :210-221 status 保持 open／C | ③不自动认定→无自动路径+受 495 闸门 :200／C | 已实现 |
| 485 | G-CAND-506 | 已实现 | ①其他见备注必须非空、归待核队列不结案→other_note :140 invalid_note 400、:142 即存 status 保持 open／C | ②不隐式转屏蔽/批准→分支无该转换／C | ③选项变化依 G513 即存可撤销→结论选择经端点 #4 即存+undoDecision 撤销（结论侧交付，decisions.test.js:209）；备注文本撤销缺段归 seq 492 单处表示／C | 已实现 |
| 487 | G-CAND-508 | 已实现 | ①单页确认扩展同 PID 全页、废除全页证据门槛→:181 范围=numericSubjectPid、:174 page 留痕／C | ②范围仅该 PID 与已核实身份→decisions.test.js:153 反例不涉他 PID／C | — | 已实现 |
| 488 | G-CAND-509 | 已实现 | ①确认错链即可解除、不以找到正确 PID 为前提→unlink-only :243-248／C | ②有正确 PID 才修正→relink :235 必填；③原 Y 与证据保留→yid 列快照+append-only／C | — | 已实现 |
| 489 | G-CAND-510 | 已实现 | ①人工确认即建立画师级账号绑定、不强制二次核验→account_ownership confirm :279 writeBinding（binding.js 唯一写路径、origin=manual）／C | ②只绑定所核对 UID、不误绑→:275 unknown_artist 反例／C | ③写入审计与撤销→binding.js:146 addEvent('binding_confirmed') 真实写 identity_event+撤销 decisions.test.js:243 真实解绑恢复／C | 已实现 |
| 490 | G-CAND-511 | 已实现 | ①其他见备注转 AI 任务入口→other_note → ai-proposals.js:8 createTask（:11 pending_ai 行任务原文即备注）／C | ②AI 不虚构不越权→ai-gate.test.js:7 反例／C | ③实现差距为来源记录→旧源码路径按 §4 只作来源记录／C | 已实现 |
| 491 | G-CAND-512 | 已实现 | ①AI 分析输出建议不自动写入→submit ai-proposals.js:20 归属/绑定零写入（dependency-direction.test.js:65 静态断言写入路径 0 命中）／C | ②人工批准后才执行→decide 端点 #7（routes.js:65）approve 经 :54 applyDecision 同一路径／C | ③不覆盖手动结论→端点分立；④任务原文/建议/证据/确认者/结果可审计链→ai_proposal 表+decision 行+ai_gate evidence 条目／C | 已实现 |
| 492 | G-CAND-513 | 未实现（改判） | ①选择即存+备注编辑保存可用→ReviewItem.vue:246+routes.js:36／C | ②可靠撤销→结论侧 undoDecision 交付；备注写入半边 routes.js:36→review.js:459-465→repository.js:162-164 直接覆写、无撤销入口（canUndo 依赖 latestDecision）／N | ③保存/撤销审计→结论侧 review_decision 交付；备注写入无前值/审计／N | 备注半边本批内部缺段，改判未实现，见 §一 A3 |
| 493 | G-CAND-514 | 未实现（改判） | ①②复用全局规范与功能清单→ReviewWorkbench/ReviewItem/EvidencePanel+tokens/theme 只读复用+.theme--dark 成对／C | ③结合 G513 选择即存及可靠撤销→G513 备注缺段传导／N | ④不强制新外观专案→界限段无实现义务／C | ③同一缺段传导，改判未实现，见 §一 A3 |
| 494 | G-CAND-515 | 已实现 | ①暂不处理留待办计入未处理数→pause 分支 review.js:125-131 status 保持 open+countItems :455／C | ②不授权任何归属确认→分支 0 写路径；③记录链接/疑点/状态可重看→evidence append-only+列表读回／C | — | 已实现 |
| 495 | G-CAND-516 | 已实现 | ①冲突暂停新可信归属、不静默覆盖→assertNotConflictPaused ownership.js:65 覆盖归属类路径（relink 新旧 pid）／C | ②原始证据可回查→evidence append-only／C | ③人工裁决唯一关闭路径→source_conflict confirm review.js:306-313；④无冲突不受累→闸门仅对 open conflict／C | 已实现 |
| 496 | G-CAND-517 | 已实现 | ①冲突社团标签不自动任选→societyId 必填 400 missing_society（结构证明无默认第一标签/最高匹配）／C | ②人工凭证据指定唯一社团→:301 setArchiveSociety ← archiveSocietyId ownership.js:17 唯一写入／C | ③裁决同时解除冲突→:303；④记录作品/候选/依据/目标/操作者+G513 撤销→decision 行+evidence+结论侧 undoDecision／C | 已实现 |
| 497 | G-CAND-518 | 已实现 | ①批准前生成可核实清单、不实施任何文件操作→buildRepairPlan repair.js:24+批准动作 0 文件操作／C | ②批准绑定用户所见摘要→planDigest 不符 409 plan_mismatch（review.js:320）／C | ③执行只信批准记录+目标保护+SHA256+回滚→applyRepairPlan :55（:66/:68/:91）← library/routes.js:76 只读 repairApproval.read；④回执登记→recordExecution 关联 decisionId／C | 已实现（repair-flow.test.js 真 API 集成实跑） |
| 498 | G-CAND-519 | 已实现 | ①新记录一律独立重新核实→importRecords :506 新记录 createItem 一律 open／C | ②导入历史只作参考不无声覆盖→:511 import_reference 不进当前结论+已存在 subject 保留／C | ③旧作用域决定不反向撤销→KINDS/subject 隔离；④G513 审计撤销约束→结论侧审计链+已撤销不复活／C | 已实现 |
| 506 | G-CAND-527 | 已实现 | ①下滑收起/上滑显露→onScroll:566-580 方向判定+max-height 过渡 :114-130／C | ②输入中不收起不吞字符→protectedFocus:94-96+composing 守卫 :100-103／C | ③只处理本列表滚动→事件源仅 $refs.scroller；④不重置搜索/排序/勾选/滑块→只改 headerHidden；⑤150ms Ease-out→tokens motionMs:150／C | 已实现 |
| 508 | G-CAND-529 | 已实现 | ①宽度足够紧邻主行、真实溢出整组次行换行→行根 flex-wrap+main min-width:8em+sources flex:0 0 auto／C | ②不只迁个别按钮/不省略编号→整组同容器 sourceLabels 不变／C | ③姓名与全部状态留主行→main 内 name/date/status；④换行后滑块/锚点重算→measure/reanchor／C | 已实现 |
| 509 | G-CAND-530 | 已实现 | ①无命中列表中央提示+清空搜索→EmptyState no-match absolute 居中／C | ②清空只清文本检索→clearSearch:440-447／C | ③零数据/加载/失败/筛选区分→kind 五类+errorText 真实原因；④不挡工具区/滑块/焦点→pointer-events 分层／C | 已实现 |
| 510 | G-CAND-531 | 已实现 | ①筛选生效显示两数、无筛选只显总数→countsText:88-92 两分支／C | ②N=全部勾选、M=交集、不写死→selectedTotal/selectedInFilter :236-241 两处 filter／C | ③计数只读不改勾选/筛选→纯计算；④窄窗不遮挡→flex 布局／C | 已实现 |
| 512 | G-CAND-533 | 已实现 | ①社团标签在名称左侧、个人不加标签→ArtistRow.vue:27 v-if=isSociety 位于 :38 前+isArtist 无标签／C | ②标签不被省略裁切、同主行→:189-195 独立 span nowrap／C | ③不增成员/归属/第二身份→grep 0 命中；④未确认不按名字强加→type 来自读面 societies／C | 已实现 |

## 三、三类专项复查清单（r4 抓出的三个方向，逐行留痕）

**1. 历史/时间线留存类**（原文含「历史/时间线/记录/审计/可追溯」的已实现行，核真实写入载体=表+列+写路径）：
- 命中改判：**seq 26**（G31 改名记录与时间线无写入载体，见 §一 A1）。
- 核后无偏差：seq 58（冲突由绑定状态实时推导，无需独立载体）；seq 119/175—183（显示值类义务，非历史写入义务）；seq 154（「保留账号UID、历史记录」＝探活不改账号状态，无新增写入义务）；seq 481/482/483/487/488（原始证据保留＝review_item.evidence append-only + yid 列 before 快照，真实载体已核）；seq 489（binding.js:146 identity_event 写入）；seq 490/491（ai_proposal 表 + ai_gate evidence 条目）；seq 494/495/496/497/498（decision 行 + evidence append-only + repairApproval/回执记录）；seq 472（③段原文明确「不预先决定……历史展示」，无本行写入义务）。

**2. 生产入口可达类**（结论依赖 runner/后台任务/自动显现的行）：
- 命中改判：**seq 146、163**（createProbeRunner 无生产调用方，与 166 同一断点，见 §一 A2；verify-readers 实跑 `runProbe src=0 tests=27` 独立佐证）。
- 核后无偏差：seq 147/154/161/162/170（走 POST /api/accounts/:id/action 人工端点真实 handler，routes.js:31-69）；seq 193/196（重取链＝SSE review-changed → fetchOpenItems 真实只读 GET）；seq 472/475/481—498（attribution 端点 #1—#10 真实 handler ← main.js 装配）；seq 11—196 其余 UI 行无上游运行依赖（组件自身即交付面）。

**3. 写入审计与撤销类**（有写端点的行核原文撤销/审计段）：
- 命中改判：**seq 492、493**（备注保存链无前值/审计/撤销，见 §一 A3）。
- 核后无偏差：seq 482/483/485/487/488（结论写入＝decision 行 before/supersedes + undoDecision 可撤销，decisions.test.js:209/:243/:268）；seq 489（绑定写入 identity_event 审计+解绑撤销）；seq 490/491（ai_proposal+decision+evidence 审计链、写入路径 0 自动命中静态断言）；seq 494/495/496/497/498（pause/闸门/裁决/批准/导入各写入均有 decision+evidence 或批准记录承载）；seq 472（createSociety 写入原文无撤销/审计义务段，不虚构判定）。

## 四、自核输出块（实际命令与原始输出）

```
$ node artifacts/B03/_tmp-r7-assert.mjs            # 三账一致（fill↔rule-table↔CSV）
RULE_FILL_196: rows=196 LOC_MISMATCH=0 EV_MISMATCH=0 STATUS_MISMATCH=0
B03_G: {"待依赖":21,"未实现":44,"已实现":56} 总121 DEPENDENT_ROWS=21 待依赖无depends=0
FILL_196: {"待依赖":36,"未实现":74,"已实现":86}
CSV_FILL: 主行比对=121 状态 MISMATCH=0；r7 命中五行 loc/ev 拍平相等=0

$ node tools/export-batch-table.mjs B03            # rule-table 单一生成路径
B03：196 条，已判定 196，未判定 0 → artifacts/B03/rule-table.md

$ node tools/verify-batch-plan.mjs                 # 末行
PASS V1–V7
$ node tools/verify-schedule.mjs                   # 末行
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B03            # 末行
统计：待依赖 36 / 未实现 74 / 已实现 86
PASS BATCH-TABLE B03
$ node tools/verify-readers.mjs                    # 末行（含 runner 断点独立佐证）
判定：ZERO_READER 0 / TEST_ONLY 87 / 通过 455
  TEST_ONLY  createProbeRunner.runProbe  (…probe-runner.js:125)  src=0 tests=27
  TEST_ONLY  createProbeRunner.deliverResult  (…probe-runner.js:125)  src=0 tests=18
PASS ZERO-READER keys=542

$ node --test                                      # 末四行
ℹ tests 641
ℹ pass 640
ℹ fail 0
ℹ skipped 1

$ git status --short -- src/ tests/ | wc -l        # 守恒
96
$ find src tests -type f -printf "%TY-%Tm-%Td %TH:%TM\n" | sort -r | head -1
2026-11-10 05:59                                   # ≤ 2026-11-10 06:00 ✓
$ find src tests -type f -size +20000c | wc -l     # 超限文件
7                                                  # 与登记名单逐字节一致（review.js 28471 / ArtistPanel.vue 26590 /
                                                   # ReviewItem.vue 21050 / review-workbench.spec.js 24699 /
                                                   # decisions.test.js 28223 / refresh.test.js 20060 / port-pool.test.js 25027）
```

非 B03 行零改动：fill.json 本轮仅改 seq 26/146/163/492/493 五条记录（五条均无 dupOf 引用行，脚本断言 ids 全枚举无其他命中）；CSV 仅 L27/L147/L164/L493/L494 五行三列；rule-table 由导出器全表重生成（与 fill 逐字对齐）。

## 五、四件终态字节与 SHA-256

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 298331 | `c6a211ed0fd8066172a6a35d0054852609c9997bb5fa21b5bd51a7c453a5f347` |
| `artifacts/B03/fill.json` | 345927 | `7bf7b580658845a58566b6ef928936bcb71c03430c57991ba3b9be462da25983` |
| `artifacts/B03/rule-table.md` | 515010 | `bcb69de559358b69c8ab6db19ffc5dc39dffc34e5cc2037daaab6599e6a49319` |
| `artifacts/B03/fillback-m7-remediation-r7.md`（本文件） | 32557 | `426a94ec55da928fd1733cc2a0cdd5a63e431f3fecc95775dc6291386f925834` |

主报告 `fillback-m7-report.md` 已同步（r7 节、§D 表、差异说明、末尾汇总、哈希节四值），其末行自哈希按口径重算为 `82663fbde54759e84bfaddccb106b2406190248cca2989d30eaa97663dac988f` · 53140 B（闭环复算 true）。

## 六、五项自证（逐条表态）

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的原始 grill 勾选表行全部勾满（项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；后发 SUP/REQ 行同为收口判据）。
   表态：本轮 121 行逐段重推全覆盖（61 行台账无一模板句），改判 5 行均有「缺哪一段」的原文分句+源码断点；三账机械一致实跑断言全过；四支校验器 PASS；`node --test` 641/640/0/1 达基线。B03 仍不能收口（G 行 56/21/44），SUP-11/13 未实现如旧，本轮未声称收口。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。单文件上限 20 KB。
   表态：零代码改动；超限 7 文件守恒与登记名单一致，未新增；未触碰钩子与阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
   表态：改判落回既有三账职责；缺段细节按互斥口径单处表示（146/163→166、493→492），未新建旁路文件或兼容层。
4. **禁止给不存在的东西加判定、校验**。
   表态：生产上游判据一律以路由 handler/装配点/verify-readers src 调用计数为准，未把测试驱动 runner、fixture 注入当生产链；未对不可达分支补判定。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
   表态：本轮仅 5 条 fill 记录 + 5 行 CSV 三列 + 导出器重生成 + 两份报告；同一缺段（runner 入口、备注撤销）各只在一处写细节，其余行引用。

## FINAL

FINAL: 3/3 已改，重推 61 行，改判 5 行（G-CAND-31/153/170/513/514），自核全通过
