// 生成 CLOSING-32 整改 r2 的账目更新（fill.json + 矩阵第 7—10 列）。
// 只更新本轮实际改动/新增证据的行；其余行保持原状。
import fs from 'node:fs';

const OUT = 'artifacts/closing-32/rows-update-r2.json';

const updates = {
  145: {
    id: 'G-CAND-152',
    loc: '`src/server/account-health/scheduler.js:6-56`（到点只探一次＋在途账号约束＋已确认归档排除）、`:62-71`（真实定时入口）、`src/server/wiring/startup-jobs.js:41`（生产启动）、`src/server/account-health/probe-plan.js:36-47`（1/2/4 月节点）；按钮隐藏数据面 `routes.js:118`（record.state）＋`src/web/artist-panel/SourceButtons.vue:152-154`',
    ev: 'tests/integration/b03/145-disable-hide-and-restore.test.mjs:24；tests/integration/b03/146-probe-cadence.test.mjs（含 F-07：请求在途确认归档→结果作废）',
  },
  146: {
    id: 'G-CAND-153',
    loc: '`src/server/account-health/scheduler.js:16-56`（到点判定＋在途约束＋结算作废复核）、`src/server/account-health/probe-plan.js:74-91`（档位推进）、`src/server/account-health/routes.js:22-32`（调度装配：已确认归档排除＋探活目标解析）',
    ev: 'tests/integration/b03/146-probe-cadence.test.mjs（6 例：1→2→4→4、启动补检、生产启动入口、在途不重发、归档范围、F-07 在途确认归档作废）',
  },
  152: {
    id: 'G-CAND-159',
    loc: '`src/server/account-health/probe-verdict.js:58-63`（404/410：请求目标即该账号主页＋非挑战＋最终身份可确认才可信）、`:40-45`（身份唯一入口：平台形态或已保存主页）、`src/server/account-health/probe-runner.js:78-89`（可信 404 才 recordTrusted404）',
    ev: 'tests/integration/b03/152-trusted-homepage-404.test.mjs（2 例：可信 404/410；非主页目标的 404 不冒充）；tests/unit/account-health/probe-verdict.test.js（同域他人页/挑战 404 判不确定；F-12：保存主页查询串账号不同不判仍未恢复）',
  },
  158: {
    id: 'G-CAND-165',
    loc: '`src/server/platform/profile.js:10-41`（P→`/users/<uid>`；真实域下 Y/D 无模板、`probeTarget` 只认已核实主页）、`src/server/account-health/probe-verdict.js:19-36`（保存主页同源同路径＋查询串身份）、`:97`（保存主页排除登录表单）、`src/server/main.js:103-109`（装配账号健康）＋`src/server/wiring/account-health.js:17-18`（homepageOf 注入已核实主页）',
    ev: 'tests/unit/b03/158-platform-homepage-url.test.mjs（3 账号：P 规范形态、Y 已保存主页、Y 无主页→不确定不发请求）；tests/unit/account-health/probe-verdict.test.js（F-12：查询串账号不同/登录表单不判恢复）',
  },
  168: {
    id: 'G-CAND-176',
    loc: '`src/server/account-health/probe-runner.js:154-231`（归档批量复查：在途人工处置/版本变化一律作废）、`:24-89`（唯一作废路径：appendVoidedAudit 带请求身份与返回类别）、`src/server/account-health/human-actions.js:54-80`',
    ev: 'tests/integration/b03/168-late-result-voided.test.mjs（2 例：停用探活迟到 404；归档复查迟到 404 同落作废审计）',
  },
  188: {
    id: 'G-CAND-196',
    loc: 'src/web/artist-panel/panel-model.js:105-164（异常模式 L02=B 排序＋orderExceptionArtists 名单同源）；src/web/artist-panel/exception-feed.js:65-96（成功读取后实时替换、按 L02 上报新进入、批次解决回调）；src/web/shell/NotificationSidebar.vue:240-266（同键卡、解决标记）',
    ev: 'tests/unit/b03/188-exception-insert-notice.test.mjs；tests/unit/b03/191-new-artist-count.test.mjs（含 L02 名单顺序）',
  },
  191: {
    id: 'G-CAND-199',
    loc: 'src/web/artist-panel/panel-model.js:77-101（newlyEnteredArtists 集合差＋orderExceptionArtists 按 L02）；src/web/artist-panel/exception-feed.js:77-85（建立基线后只报真正新进入）；src/web/shell/exception-notice.js:10-27（G199 卡）；src/web/shell/NotificationSidebar.vue:256-266（批次解决→已解决）',
    ev: 'tests/unit/b03/191-new-artist-count.test.mjs；tests/unit/b03/195-click-locate-new.test.mjs（F-05：批次跨左侧挂载保留）',
  },
  196: {
    id: 'G-CAND-204',
    loc: '`src/web/artist-panel/exception-feed.js:42-96`（读取前快照＋source=manual 静默退出／background 一次性说明；失败与迟到不进入退出分支）＋`src/web/artist-panel/ArtistPanel.vue:245-250`（panel 重取＝后台观测路径）、`:310-313`（review-changed 按生产来源分人工/后台）、`:392-395`（一次性 3 秒说明复用既有 showExceptionNotice）',
    ev: 'tests/unit/b03/196-background-clear-exit-notice.test.mjs（5 例：后台清零说明、读失败不退出、迟到不误触、人工清零静默、生产 review 事件来源决定出口）',
  },
  465: {
    id: 'G-CAND-486',
    loc: 'src/server/artist-panel/query.js:50,85-92（otherSources 只取真实 active 非主来源，一源一组；无可用账号的组不产生入口）；src/web/artist-panel/ArtistRow.vue:70-78（紧凑入口）；src/web/artist-panel/OtherSourcesPopover.vue:18-30（每源一个共享账号按钮组件）',
    ev: 'tests/unit/b03/465-other-sources-entry.test.mjs:23；tests/integration/b03/466-other-sources-read.test.mjs（含 F-11：全部账号停用的来源组不出现）',
  },
  466: {
    id: 'G-CAND-487',
    loc: 'src/web/artist-panel/OtherSourcesPopover.vue:18-30（一源一条；账号按钮交 SourceButtons 同一实现）；src/web/artist-panel/SourceButtons.vue:152-154（停用隐藏）、:210-213（右键人工处理）；src/server/artist-panel/query.js:85-92（无可用账号的组不产生入口）',
    ev: 'tests/unit/b03/465-other-sources-entry.test.mjs（F-11：停用隐藏、故障账号保留真实主页与右键）；tests/integration/b03/466-other-sources-read.test.mjs（F-11：停用后分组消失/仍有可用账号时保留）',
  },
  479: {
    id: 'G-CAND-500',
    loc: 'src/server/attribution/ownership.js:105-138（trustedSocietyAttribution/resolveArchiveTarget/societyWorksForArtist 同一谓词）、:166-209（createAttributionFacts：多 P 行取权威行、Y 行按 yid 定位、归档目标按作品身份）、:204-208（社团视图 pid）；src/server/waterfall/domain.js:29-34（画师/社团两套 ID 空间分派）；src/server/waterfall/repository.js:206-223（cardsOf：画师范围与社团范围同一选档出口）；src/server/waterfall/routes.js:31-45（societyId 视图）；src/web/artist-panel/ArtistRow.vue:47-52（社团行入口）',
    ev: 'tests/integration/b03/479-society-archive.test.mjs（8 例，含 F-04：无 P 行的可信 Y 社团作品归档/参与画师视图/社团视图同引一件；社团 ID 与画师 ID 错开仍出同一作品；真实端点 GET /api/waterfall?societyId）',
  },
  491: {
    id: 'G-CAND-512',
    loc: '`src/server/attribution/review.js:119-147`（同一 decision 审计链：T 入 decision、AI 建议、证据引用、result、noteVersion）；`src/server/attribution/ai-proposals.js:22-39`（建议按 taskId 写回任务行，不另建）；`src/server/attribution/repository.js:323-332`（attachProposal）',
    ev: 'tests/integration/b03/491-ai-note-proposal-gate.test.mjs（3 例，含 F-13：备注后续编辑不改写建议所针对的任务原文；撤销结论不物理删除任务与建议证据）',
  },
  492: {
    id: 'G-CAND-513',
    loc: '`src/server/attribution/repository.js:174-217`（`setItemNote` 自增 note_version；`setItemNoteAudited` 前值＋新值＋版本；`undoNoteEdit` 只撤销当前版本写入）；`src/server/db/migrations/038_review_note_version.sql`；`src/server/attribution/review.js:246-264`（409 note_changed/not_undoable）；`src/server/attribution/undo.js:24-33`（other_note 结论撤销的版本保护）',
    ev: 'tests/integration/b03/492-note-edit-undo.test.mjs（6 例，含 F-06：审核备注结论覆盖后不可撤销、重复 PATCH 不产生可撤销写入、旧结论撤销不覆盖更新的 PATCH）',
  },
  1006: {
    id: 'G-CAND-128',
    loc: 'src/web/artist-panel/RowStatus.vue:7-20（主行状态按钮）；:36-39（ERROR_STATES 唯一出处）；:54-70（错误文字经 notification-targets 的 crawl-failure 入口）；src/web/shell/notification-targets.js:9-10（同报错入口）；src/server/notifications/cards.js:18-30（合并目标跟随最近失败）、36-45（B04 卡带任务目标）；src/server/wiring/notification-domain.js:32-39（终态失败任务进入提供方）',
    plan: 'F13 的 B04「抓取失败」卡带所属任务的 target（{kind:crawl-failure, taskId}），行内错误文字经同一入口打开同一 S04 任务详情（同一 taskId、同一路由）；同画师同类型多任务合并时目标跟随最近一次失败；终态失败（failed_terminal）任务同样由通知提供方采集，左右两处对同一条 crawl_task。任务标识缺失/目标不可达时如实提示「该报错已更新或暂不可处理」，不跳泛化错误页、不新增第二处理中心；非错误进度仍进 S04 同一任务详情；状态按钮颜色全部取主题变量，深色可读。',
    ev: 'tests/unit/b03/1006-error-button-f13.test.mjs（6 例，含 F-01：合并目标指向最近失败任务）；tests/integration/b03/1006-error-entry-real-chain.test.mjs（2 例：真实同一失败任务；终态失败任务经真实通知提供方出 B04 卡）',
    status: '已实现',
  },
};

fs.writeFileSync(OUT, `${JSON.stringify(updates, null, 2)}\n`, 'utf8');
console.log(`rows=${Object.keys(updates).length} -> ${OUT}`);
