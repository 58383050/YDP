// CLOSING-32 整改 r1：把本轮修复的实现位置与可运行证据回填到 B03 账目（fill.json）。
// 只改受影响 seq 的 loc/ev（必要时 plan），状态仍由真实可运行证据支撑。
import fs from 'node:fs';

const path = 'artifacts/B03/fill.json';
const fill = JSON.parse(fs.readFileSync(path, 'utf8'));

const UPDATES = {
  72: {
    loc: '`src/server/identity/routes.js:85-89`（GET /api/artists/:id/names 只读历史）、`:93`（falsify）、`:98`（restore）、`:109`（`aliasDecision`：同画师守卫）；`src/server/identity/names.js:152-169`（`nameHistory`：稳定别名 ID＋改名时间＋证伪状态）；人工入口 `src/web/artist-panel/ArtistRow.vue:52-62`（「别名」按钮）、`src/web/artist-panel/NameHistory.vue:1-95`（历史列表、证伪/撤销，只调既有端点）',
    ev: 'tests/unit/b03/72-alias-entry.test.mjs（5 例：证伪/撤销/跨画师隔离、历史读面带 ID 与证伪状态、行内入口只调该行端点）',
  },
  145: {
    loc: '`src/server/account-health/scheduler.js:6-56`（到点只探一次＋在途账号约束＋已确认归档排除）、`:58-67`（真实定时入口）、`src/server/wiring/startup-jobs.js:41`（生产启动）、`src/server/account-health/probe-plan.js:36-47`（1/2/4 月节点）；按钮隐藏数据面 `routes.js:116`（record.state）＋`src/web/artist-panel/SourceButtons.vue:152-154`',
    ev: 'tests/integration/b03/145-disable-hide-and-restore.test.mjs:24；tests/integration/b03/146-probe-cadence.test.mjs:141（已确认归档账号不进入例行探活）',
  },
  146: {
    loc: '`src/server/account-health/scheduler.js:16-56`（到点判定＋在途约束）、`src/server/account-health/probe-plan.js:74-91`（档位推进）、`src/server/account-health/routes.js:22-30`（调度装配：已确认归档排除＋探活目标解析）',
    ev: 'tests/integration/b03/146-probe-cadence.test.mjs（5 例：1→2→4→4、启动补检、生产启动入口 startProbeScheduler、在途不重发、归档范围）',
  },
  148: {
    loc: '`src/server/platform/profile.js:10-31`（P→`/users/<uid>`；真实域下 Y/D 无模板返回 null）、`:33-41`（`probeTarget`：已核实主页优先）、`src/server/account-health/probe-runner.js:78-137`（探活按该目标发请求）、`src/server/wiring/startup-jobs.js:41`',
    ev: 'tests/integration/b03/148-same-saved-homepage.test.mjs:20；tests/unit/b03/158-platform-homepage-url.test.mjs（P 规范形态／Y 已保存主页／Y 无主页＝不确定）',
  },
  150: {
    ev: 'tests/integration/b03/150-offline-single-catchup.test.mjs:20；tests/integration/b03/146-probe-cadence.test.mjs（在途约束：首个响应前同一账号只记一次请求）',
  },
  151: {
    ev: 'tests/integration/b03/151-retry-after-weekly.test.mjs:23；tests/integration/b03/146-probe-cadence.test.mjs（在途约束）',
  },
  152: {
    loc: '`src/server/account-health/probe-verdict.js:37-55`（404/410：请求目标即该账号主页＋非挑战＋最终身份可确认才可信）、`:30-35`（身份唯一入口）、`src/server/account-health/probe-runner.js:63-73`（可信 404 才 recordTrusted404）',
    ev: 'tests/integration/b03/152-trusted-homepage-404.test.mjs（2 例：可信 404/410；非主页目标的 404 不冒充）；tests/unit/account-health/probe-verdict.test.js（同域他人页/挑战 404 判不确定）',
  },
  153: {
    ev: 'tests/integration/b03/153-catchup-stage-by-total.test.mjs:20；tests/integration/b03/146-probe-cadence.test.mjs（在途约束）',
  },
  155: {
    ev: 'tests/integration/b03/155-same-domain-redirect.test.mjs:23；tests/unit/account-health/probe-verdict.test.js（跨域/同域身份核验）',
  },
  158: {
    loc: '`src/server/platform/profile.js:10-41`（P→`/users/<uid>`；真实域下 Y/D 无模板、`probeTarget` 只认已核实主页）、`src/server/account-health/probe-verdict.js:17-35`（保存主页同源同路径＝身份锚点）、`src/server/main.js:111-113`（组合根注入 homepageOf）',
    ev: 'tests/unit/b03/158-platform-homepage-url.test.mjs（3 账号：P 规范形态、Y 已保存主页、Y 无主页→不确定不发请求）',
  },
  168: {
    loc: '`src/server/account-health/probe-runner.js:138-215`（归档批量复查：在途人工处置/版本变化一律作废）、`:24-73`（唯一作废路径：appendVoidedAudit 带请求身份与返回类别）、`src/server/account-health/human-actions.js:54-80`',
    ev: 'tests/integration/b03/168-late-result-voided.test.mjs（2 例：停用探活迟到 404；归档复查迟到 404 同落作废审计）',
  },
  188: {
    loc: 'src/web/artist-panel/panel-model.js:105-164（异常模式 L02=B 排序＋orderExceptionArtists 名单同源）；src/web/artist-panel/exception-feed.js:64-99（成功读取后实时替换、按 L02 上报新进入、批次解决回调）；src/web/shell/NotificationSidebar.vue:240-266（同键卡、解决标记）',
    ev: 'tests/unit/b03/188-exception-insert-notice.test.mjs；tests/unit/b03/191-new-artist-count.test.mjs（含 L02 名单顺序）',
  },
  191: {
    loc: 'src/web/artist-panel/panel-model.js:77-101（newlyEnteredArtists 集合差＋orderExceptionArtists 按 L02）；src/web/artist-panel/exception-feed.js:76-83（建立基线后只报真正新进入）；src/web/shell/exception-notice.js:10-27（G199 卡）；src/web/shell/NotificationSidebar.vue:256-266（批次解决→已解决）',
    ev: 'tests/unit/b03/191-new-artist-count.test.mjs（7 例：差集去重、404 历史不计、L02 名单顺序、卡在普通区、新批次替换、重启不伪造、清理只清已解决）',
  },
  195: {
    loc: 'src/web/shell/NotificationSidebar.vue:53-67,137-145,240-266,343-347（提示卡→名单→选定定位→解决标记）；src/web/shell/notification-targets.js:13（exception-new 入口）；src/web/shell/store.js:228-241（批次与清空）',
    ev: 'tests/unit/b03/195-click-locate-new.test.mjs（9 例：普通区、只展开不定位、选定才定位、不可定位提示、侧栏收起、取消、渲染、左侧只消费请求、批次解决→已解决可清理）',
  },
  196: {
    loc: '`src/web/artist-panel/exception-feed.js:44-99`（source=manual 静默退出／background 一次性说明；失败与迟到不进入退出分支）＋`src/web/artist-panel/ArtistPanel.vue:243-248`（panel 重取＝后台观测路径）、`:303-305`（review-changed＝人工路径）、`:380-386`（一次性 3 秒说明复用既有 showExceptionNotice）',
    ev: 'tests/unit/b03/196-background-clear-exit-notice.test.mjs（4 例：后台清零说明、读失败不退出、迟到不误触、人工清零静默退出）',
  },
  465: {
    loc: 'src/server/artist-panel/query.js:50,85-89（otherSources 只取真实 active 非主来源，一源一组）；src/web/artist-panel/ArtistRow.vue:70-78（紧凑入口）；src/web/artist-panel/OtherSourcesPopover.vue:18-30（每源一个共享账号按钮组件）',
    ev: 'tests/unit/b03/465-other-sources-entry.test.mjs:23；tests/integration/b03/466-other-sources-read.test.mjs:10',
  },
  466: {
    loc: 'src/web/artist-panel/OtherSourcesPopover.vue:18-30（一源一条；账号按钮交 SourceButtons 同一实现）；src/web/artist-panel/SourceButtons.vue:152-154（停用隐藏）、:210-213（右键人工处理）',
    ev: 'tests/unit/b03/465-other-sources-entry.test.mjs:51（组内换行与共享组件）；同文件 F-11 例（停用隐藏、故障账号保留右键与真实主页）',
  },
  473: {
    loc: 'src/server/waterfall/repository.js:174-201（viewCards：按作品身份取权威归属行；主作者个人视图 vs 参与关联 association）；src/server/attribution/ownership.js:166-209（authoritativeRowOf/factsOfCard）；src/server/waterfall/order.js:17-45（同一作品只出一次）',
    ev: 'tests/integration/b03/473-main-author-view.test.mjs（4 例）；tests/integration/b03/486-disputed-p-source.test.mjs（多 P 行争议不连带）',
  },
  479: {
    loc: 'src/server/attribution/ownership.js:105-138（trustedSocietyAttribution/resolveArchiveTarget/societyWorksForArtist 同一谓词）、:166-209（createAttributionFacts：多 P 行取权威行、Y 行按 yid 定位、归档目标按作品身份）、:204-208（社团视图 pid）；src/server/waterfall/repository.js:209-219（cardsOfSociety）；src/server/waterfall/routes.js:31-45（societyId 视图）；src/web/artist-panel/ArtistRow.vue:47-52（社团行入口）',
    ev: 'tests/integration/b03/479-society-archive.test.mjs（5 例，含 F-04：无 P 行的可信 Y 社团作品归档/参与画师视图/社团视图同引一件）',
  },
  486: {
    loc: 'src/server/waterfall/released-facts.js:36-52（争议位逐 P 行按该行 pid 判定）；src/server/waterfall/display-source.js:8-21（isUsableSource 排除 disputed，展示/取件/预览同一谓词）；src/server/attribution/ownership.js:189-191（pLinkStateOf）',
    ev: 'tests/integration/b03/486-disputed-p-source.test.mjs（4 例，含 F-03：多 P 行争议位逐行、不连带、不改画师归属）',
  },
  491: {
    loc: '`src/server/attribution/review.js:118-145`（同一 decision 审计链：T 入 decision、AI 建议、证据引用、result）；`src/server/attribution/ai-proposals.js:22-39`（建议按 taskId 写回任务行，不另建）；`src/server/attribution/repository.js:323-334`（attachProposal）',
    ev: 'tests/integration/b03/491-ai-note-proposal-gate.test.mjs（2 例，含 F-13：备注后续编辑不改写建议所针对的任务原文）',
  },
  492: {
    loc: '`src/server/attribution/repository.js:174-215`（`setItemNote` 自增 note_version；`setItemNoteAudited` 前值＋新值＋版本；`undoNoteEdit` 只撤销当前版本写入）；`src/server/db/migrations/038_review_note_version.sql`；`src/server/attribution/review.js:245-263`（409 note_changed/not_undoable）',
    ev: 'tests/integration/b03/492-note-edit-undo.test.mjs（5 例，含 F-06：审核备注结论覆盖后不可撤销、重复 PATCH 不产生可撤销写入）',
  },
  493: {
    loc: '`src/web/review/NoteEditor.vue:41-95`（撤销入口按 noteVersion 显隐；重复提交反馈「备注未变更」；note_changed 如实提示）；`src/web/review/ReviewItem.vue:17-18`（复用现行卡片）',
    ev: 'tests/integration/b03/493-review-ui-reuse.test.mjs；tests/integration/b03/492-note-edit-undo.test.mjs（服务端真实状态）',
  },
  500: {
    loc: '`src/web/artist-panel/panel-model.js:187-189`；`src/web/artist-panel/ArtistPanel.vue:247-256`（`popoverRow` watcher：来源为空即关闭）；`src/web/artist-panel/OtherSourcesPopover.vue:18-30`（账号按钮与主行同一组件）',
    ev: 'tests/unit/b03/500-popover-live-refresh.test.mjs；tests/unit/b03/465-other-sources-entry.test.mjs（F-11 停用/故障语义）',
  },
  1006: {
    loc: 'src/web/artist-panel/RowStatus.vue:7-20（主行状态按钮）；:36-39（ERROR_STATES 唯一出处）；:54-70（错误文字经 notification-targets 的 crawl-failure 入口）；src/web/shell/notification-targets.js:9-10（同报错入口）；src/server/notifications/cards.js:29-45（B04 卡带任务目标）',
    ev: 'tests/unit/b03/1006-error-button-f13.test.mjs（5 例：卡片目标、左右同目标、失效分支、进度深链、深色可读）',
  },
  1008: {
    loc: 'RowStatus.vue:61（非错误：openTarget(task, task.id)）、:66（null id 专属提示「任务尚未建立，暂不可进入详情」）、:54-70（错误态走 F13 同入口）',
    ev: 'tests/unit/b03/1008-task-target.test.mjs（4 例：未建任务、精确深链、多候选逐条、错误态同 F13 入口）',
  },
};

for (const [seq, patch] of Object.entries(UPDATES)) {
  const row = fill.rows[seq];
  if (!row) throw new Error(`fill.json 缺 seq ${seq}`);
  fill.rows[seq] = { ...row, ...patch };
}
fs.writeFileSync(path, `${JSON.stringify(fill, null, 1)}\n`);
console.log(`patched ${Object.keys(UPDATES).length} rows`);
