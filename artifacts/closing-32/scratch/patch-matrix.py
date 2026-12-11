# CLOSING-32 整改 r1：同步工作副本验收矩阵（实现位置/验收计划/实际证据/状态）。
# 只改受影响规则行；前六列（规则来源与主题）保持原样。
import csv
import io
import json

MATRIX = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'

PLAN = {
    'G-CAND-78': '人工入口先读真实名称历史（稳定别名 ID＋改名时间＋证伪状态），再对准确那一条证伪/撤销；原始来源、别名记录与操作留痕保留，不合并/拆分画师。',
    'G-CAND-152': '停用后按 1/2/4 月节点到点探活；隐藏与恢复只作用于相应历史；已确认归档账号永久退出自动检查。',
    'G-CAND-153': '到点只探一次并按 1→2→4→4 推进；同一账号在首个响应前不重复发请求；生产启动入口与 startup-jobs 同一装配。',
    'G-CAND-155': '已保存主页为唯一探活目标：P 用规范 /users/<uid>，Y/D 只请求绑定证据里已核实的主页；无目标保持不确定、不发请求。',
    'G-CAND-157': '停用 100 天的串行多节点只补检一次并按停用以来总时长重排档位。',
    'G-CAND-158': '有明确 Retry-After 时按其排期且不缩短 7 天复检节奏；在途约束下同一账号不重发。',
    'G-CAND-159': '请求目标即该账号主页＋非挑战页＋最终身份可确认时，404/410 才判仍未恢复；作品/他人页 404 不冒充。',
    'G-CAND-160': '停用 240 天后补检一次改为下一次 120 天，按停用以来总时长选档。',
    'G-CAND-162': '同域合法跳转经最终身份核验判成功；跨域迁移保持不确定、不建故障。',
    'G-CAND-165': 'P 用官方 /users/<uid>；真实域下 Y/D 不臆造模板，只请求已核实主页；无已核实主页的 Y 账号不发请求并保持不确定。',
    'G-CAND-176': '停用探活与其它自动可用性检查（归档批量复查）的迟到结果都只落作废审计：旧请求身份＋返回类别，不改状态、不建故障。',
    'G-CAND-196': '新增画师提示在右侧普通区；人工审核清零静默退出，后台真实清零给一次 3 秒说明。',
    'G-CAND-199': '新增人数＝本次真正新进入集合的不同画师数；提示名单按当前 L02 顺序呈现（最近新建待办优先）。',
    'G-CAND-203': '提示卡点击才展开本批名单，选定才定位；本批对象全部解决后提示卡进入已解决，可按普通区规则清理。',
    'G-CAND-204': '后台真实清零：自动退出并给一次 3 秒说明；人工处理清零按 G200 静默退出，两种出口都恢复名称草稿。',
    'G-CAND-486': '其他来源入口只在真实已验收非主来源存在时出现；浮层账号与主行共用同一按钮组件（停用隐藏、故障标记、右键人工处理、真实主页）。',
    'G-CAND-487': '浮层一源一条，同源多账号在条目内换行；账号行为与主行同源，不另写显示规则。',
    'G-CAND-494': '有可信主作者时作品只归主作者视图，其他参与者只给关联卡；多条 P 行时按未被判争议/未失效的权威归属行判定，争议行不改画师归属。',
    'G-CAND-500': '可信社团作品（含无 P 行的 Y 作品）归档目标只有社团文件夹；参与画师视图与独立社团视图引用同一作品身份，只落盘一次。',
    'G-CAND-506': '备注非空才受理、不自动结案；任务原文与证据引用进同一审计链。',
    'G-CAND-507': '争议位逐 P 行按该行 pid 判定，一条争议不连带另一条；争议行保留但不可作为展示/取件来源。',
    'G-CAND-512': 'AI 建议按具体任务标识写回该任务行，任务原文保持建立时的事实；人工批准后才经同一结论应用路径执行。',
    'G-CAND-513': '备注写入以权威版本号界定可撤销边界：被审核结论或后续编辑覆盖后 409 note_changed；重复相同提交不产生可撤销写入。',
    'G-CAND-514': '复用现行审核卡与反馈组件；撤销入口只在当前版本可撤销时出现，过期状态如实提示。',
    'G-CAND-521': '浮层原位刷新；账号集合变化时停用/故障语义仍服从 G151/G152 与既有右键处理。',
    'G-CAND-128': '错误文字复用 F13 同一报错卡片的 target 与打开动作（同一 taskId、同一路由）；任务标识缺失/目标不可达时如实提示，不跳泛化错误页。',
    'G-CAND-130': '非错误进度文字进入 S04 同一任务详情，只按被点击任务的真实 id 定位。',
}

EVIDENCE = {
    'G-CAND-78': 'tests/unit/b03/72-alias-entry.test.mjs（5 例）',
    'G-CAND-152': 'tests/integration/b03/145-disable-hide-and-restore.test.mjs:24；tests/integration/b03/146-probe-cadence.test.mjs:141',
    'G-CAND-153': 'tests/integration/b03/146-probe-cadence.test.mjs（5 例）',
    'G-CAND-155': 'tests/integration/b03/148-same-saved-homepage.test.mjs:20；tests/unit/b03/158-platform-homepage-url.test.mjs',
    'G-CAND-157': 'tests/integration/b03/150-offline-single-catchup.test.mjs:20；tests/integration/b03/146-probe-cadence.test.mjs',
    'G-CAND-158': 'tests/integration/b03/151-retry-after-weekly.test.mjs:23；tests/integration/b03/146-probe-cadence.test.mjs',
    'G-CAND-159': 'tests/integration/b03/152-trusted-homepage-404.test.mjs（2 例）；tests/unit/account-health/probe-verdict.test.js',
    'G-CAND-160': 'tests/integration/b03/153-catchup-stage-by-total.test.mjs:20；tests/integration/b03/146-probe-cadence.test.mjs',
    'G-CAND-162': 'tests/integration/b03/155-same-domain-redirect.test.mjs:23；tests/unit/account-health/probe-verdict.test.js',
    'G-CAND-165': 'tests/unit/b03/158-platform-homepage-url.test.mjs',
    'G-CAND-176': 'tests/integration/b03/168-late-result-voided.test.mjs（2 例）',
    'G-CAND-196': 'tests/unit/b03/188-exception-insert-notice.test.mjs；tests/unit/b03/196-background-clear-exit-notice.test.mjs（4 例）',
    'G-CAND-199': 'tests/unit/b03/191-new-artist-count.test.mjs（7 例）',
    'G-CAND-203': 'tests/unit/b03/195-click-locate-new.test.mjs（9 例）',
    'G-CAND-204': 'tests/unit/b03/196-background-clear-exit-notice.test.mjs（4 例）',
    'G-CAND-486': 'tests/unit/b03/465-other-sources-entry.test.mjs（含 F-11）；tests/integration/b03/466-other-sources-read.test.mjs:10',
    'G-CAND-487': 'tests/unit/b03/465-other-sources-entry.test.mjs:51（组内换行＋共享组件）',
    'G-CAND-494': 'tests/integration/b03/473-main-author-view.test.mjs（4 例）；tests/integration/b03/486-disputed-p-source.test.mjs（多 P 行）',
    'G-CAND-500': 'tests/integration/b03/479-society-archive.test.mjs（5 例）',
    'G-CAND-506': 'tests/integration/b03/485-other-note-audit.test.mjs',
    'G-CAND-507': 'tests/integration/b03/486-disputed-p-source.test.mjs（4 例）',
    'G-CAND-512': 'tests/integration/b03/491-ai-note-proposal-gate.test.mjs（2 例）',
    'G-CAND-513': 'tests/integration/b03/492-note-edit-undo.test.mjs（5 例）',
    'G-CAND-514': 'tests/integration/b03/493-review-ui-reuse.test.mjs；tests/integration/b03/492-note-edit-undo.test.mjs',
    'G-CAND-521': 'tests/unit/b03/500-popover-live-refresh.test.mjs；tests/unit/b03/465-other-sources-entry.test.mjs（F-11）',
    'G-CAND-128': 'tests/unit/b03/1006-error-button-f13.test.mjs（5 例）',
    'G-CAND-130': 'tests/unit/b03/1008-task-target.test.mjs（4 例）',
}

LOC = {
    'G-CAND-78': 'src/server/identity/routes.js:85-89（GET /api/artists/:id/names）；src/server/identity/names.js:152-169（稳定 ID＋改名时间＋证伪状态）；src/web/artist-panel/ArtistRow.vue:52-62；src/web/artist-panel/NameHistory.vue:1-95',
    'G-CAND-152': 'src/server/account-health/scheduler.js:6-56；src/server/wiring/startup-jobs.js:41；src/server/account-health/routes.js:22-30',
    'G-CAND-153': 'src/server/account-health/scheduler.js:16-56；src/server/account-health/probe-plan.js:74-91；src/server/account-health/routes.js:22-30',
    'G-CAND-155': 'src/server/platform/profile.js:10-41（probeTarget）；src/server/account-health/probe-runner.js:78-137；src/server/main.js:111-113',
    'G-CAND-157': 'src/server/account-health/scheduler.js:16-56；src/server/account-health/probe-plan.js:61-72',
    'G-CAND-158': 'src/server/account-health/probe-plan.js:74-91；src/server/account-health/scheduler.js:24（在途约束）',
    'G-CAND-159': 'src/server/account-health/probe-verdict.js:37-55（404/410 可信条件）；src/server/account-health/probe-runner.js:63-73',
    'G-CAND-160': 'src/server/account-health/probe-plan.js:51-72（按总时长选档）',
    'G-CAND-162': 'src/server/account-health/probe-verdict.js:37-60（同域身份核验/跨域不确定）',
    'G-CAND-165': 'src/server/platform/profile.js:10-41；src/server/account-health/probe-verdict.js:17-35；src/server/main.js:111-113',
    'G-CAND-176': 'src/server/account-health/probe-runner.js:138-215（两类自动检查同一作废路径）；:24-73（appendVoidedAudit）',
    'G-CAND-196': 'src/web/artist-panel/exception-feed.js:44-99；src/web/artist-panel/ArtistPanel.vue:243-248,303-305；src/web/shell/NotificationSidebar.vue:240-266',
    'G-CAND-199': 'src/web/artist-panel/panel-model.js:77-101（集合差＋L02 名单）；src/web/artist-panel/exception-feed.js:76-83；src/web/shell/exception-notice.js:10-27',
    'G-CAND-203': 'src/web/shell/NotificationSidebar.vue:53-67,137-145,240-266,343-347；src/web/shell/store.js:228-241',
    'G-CAND-204': 'src/web/artist-panel/exception-feed.js:44-99（manual 静默/background 说明）；src/web/artist-panel/ArtistPanel.vue:243-248,380-386',
    'G-CAND-486': 'src/web/artist-panel/OtherSourcesPopover.vue:18-30（共享账号按钮组件）；src/web/artist-panel/SourceButtons.vue:152-154,210-213',
    'G-CAND-487': 'src/web/artist-panel/OtherSourcesPopover.vue:18-30；src/web/artist-panel/SourceButtons.vue:256-262（组内换行）',
    'G-CAND-494': 'src/server/waterfall/repository.js:174-201；src/server/attribution/ownership.js:166-209；src/server/waterfall/order.js:17-45',
    'G-CAND-500': 'src/server/attribution/ownership.js:105-138,166-208（权威归属行/归档目标/社团视图 pid）；src/server/waterfall/repository.js:209-219；src/server/waterfall/routes.js:31-45',
    'G-CAND-506': 'src/server/attribution/review.js:118-145',
    'G-CAND-507': 'src/server/waterfall/released-facts.js:36-52（逐行争议位）；src/server/waterfall/display-source.js:8-21',
    'G-CAND-512': 'src/server/attribution/ai-proposals.js:22-39；src/server/attribution/repository.js:323-334；src/server/attribution/review.js:118-145',
    'G-CAND-513': 'src/server/attribution/repository.js:174-215；src/server/db/migrations/038_review_note_version.sql；src/server/attribution/review.js:245-263',
    'G-CAND-514': 'src/web/review/NoteEditor.vue:41-95；src/web/review/ReviewItem.vue:17-18',
    'G-CAND-521': 'src/web/artist-panel/panel-model.js:187-189；src/web/artist-panel/ArtistPanel.vue:247-256；src/web/artist-panel/OtherSourcesPopover.vue:18-30',
    'G-CAND-128': 'src/web/artist-panel/RowStatus.vue:7-20,36-39,54-70；src/web/shell/notification-targets.js:9-10；src/server/notifications/cards.js:29-45',
    'G-CAND-130': 'src/web/artist-panel/RowStatus.vue:61,66；tests/unit/b03/1008-task-target.test.mjs',
}

with open(MATRIX, 'r', encoding='utf-8-sig', newline='') as fh:
    reader = csv.reader(fh)
    rows = list(reader)

header = rows[0]
assert header[0] == '规则ID', header
updated = 0
for row in rows[1:]:
    rule = row[0]
    if rule in PLAN:
        row[6] = LOC[rule]
        row[7] = PLAN[rule]
        row[8] = EVIDENCE[rule]
        row[9] = '已实现'
        updated += 1

with open(MATRIX, 'w', encoding='utf-8-sig', newline='') as fh:
    writer = csv.writer(fh)
    writer.writerows(rows)
print('updated rows:', updated)
