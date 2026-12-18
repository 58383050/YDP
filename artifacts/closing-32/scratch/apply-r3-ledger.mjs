// CLOSING-32 整改 r3：把本轮六项整改的 loc/plan/ev 写回 fill.json 与验收矩阵（同一更新源）。
// 只改本轮实质改动/线号移动的行；矩阵按 seq→G-CAND 对应行写入，两载体逐字一致。
import fs from 'node:fs';

const FILL = 'artifacts/B03/fill.json';
const MATRIX = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv';

const updates = {
  1006: {
    loc: 'src/web/artist-panel/RowStatus.vue:7-20（主行状态按钮）；:29-38（状态文案与 ERROR_STATES 唯一出处）；:54-71（错误文字经 notification-targets 的 crawl-failure 入口）；src/web/shell/notification-targets.js:9-10（同报错入口）；src/server/crawl/artist-panel-read.js:1-10,46-53（真实失败 failed_retryable 与终态失败都投影成行内错误态）；src/server/notifications/cards.js:18-30（合并目标跟随最近失败）、36-45（B04 卡带任务目标）；src/server/wiring/notification-domain.js:30-43（终态失败任务进入提供方；已移除画师的历史失败不出卡）',
    plan: 'F13 的 B04「抓取失败」卡带所属任务的 target（{kind:crawl-failure, taskId}），行内错误文字经同一入口打开同一 S04 任务详情（同一 taskId、同一路由）；同画师同类型多任务合并时目标跟随最近一次失败；终态失败（failed_terminal）任务同样由通知提供方采集，左右两处对同一条 crawl_task。真实重扫失败（failed_retryable）同样投影为行内错误态，与 B04 卡指向同一任务；移除画师后其历史失败不再出可点击卡。任务标识缺失/目标不可达时如实提示「该报错已更新或暂不可处理」，不跳泛化错误页、不新增第二处理中心；非错误进度仍进 S04 同一任务详情；状态按钮颜色全部取主题变量，深色可读。',
    ev: 'tests/unit/b03/1006-error-button-f13.test.mjs（6 例，含 F-01：合并目标指向最近失败任务）；tests/integration/b03/1006-error-entry-real-chain.test.mjs（3 例：真实同一失败任务；终态失败任务经真实通知提供方出 B04 卡；真实重扫持续失败左右同一任务且移除画师后不再出卡）',
  },
  196: {
    loc: 'src/web/artist-panel/exception-feed.js:12-25（state 映射）、:29-39（createPanelFeed 组件接线）、:52-74（读取：请求序号＋实例销毁位；失败/迟到不进入退出分支）、:76-79（observe：进入筛选时记录基线）、:81-110（成功读取后的替换/新增/批次/清零判定）、:113-115（dispose）；src/web/artist-panel/open-items-api.js:1-11（开放待办唯一读面）；src/web/artist-panel/ArtistPanel.vue:248-250（panel 重取＝后台观测路径）、:378-384（进入筛选记录基线）、:316-327（销毁即停止观测）、:306-307（review-changed 按生产来源分人工/后台）、:390-395（一次性 3 秒说明）',
    plan: '复核义务（G-CAND-204）：后台自动解决最后异常画师待办，自动退出筛选并一次性简短提示。前后集合的前值取「上一次观测到的真实异常集合」（进入筛选时记录、每次成功读取后更新），不从已被后台替换的画师行反推；读取失败与迟到响应不进入退出分支；左侧销毁后旧实例的迟到响应不再参与判定。以 tests/ 内 seq 命名用例与真实运行输出为准；实现位置见 loc。',
    ev: 'tests/unit/b03/196-background-clear-exit-notice.test.mjs（6 例：后台清零说明、读失败不退出、迟到不误触、面板先替换行后重取仍识别旧集合、人工清零静默、生产 review 事件来源决定出口）',
  },
  191: {
    loc: 'src/web/artist-panel/panel-model.js:77-106（batchResolved 唯一判定＋orderExceptionArtists 按 L02）；src/web/artist-panel/exception-feed.js:67-96（建立基线后只报真正新进入）；src/web/shell/exception-notice.js:10-27（G199 卡）；src/web/shell/NotificationSidebar.vue:248-257（批次解决→已解决）、:274-286（左侧关闭时同一判定收口批次）、:166-170（review-changed 触发复核）',
    ev: 'tests/unit/b03/191-new-artist-count.test.mjs（含 L02 名单顺序）；tests/unit/b03/195-click-locate-new.test.mjs（F-05：批次跨左侧挂载保留、旧实例迟到响应不清新批次）；tests/unit/b03/191-sidebar-batch-resolve.test.mjs（6 例：未解决不清／全部解决置空／读失败不清／换批次不误清／无批次不读／review-changed 走同一判定）',
  },
  188: {
    loc: 'src/web/artist-panel/panel-model.js:111-168（异常模式 L02=B 排序＋orderExceptionArtists 名单同源）；src/web/artist-panel/exception-feed.js:67-96（成功读取后实时替换、按 L02 上报新进入、批次解决回调）；src/web/shell/NotificationSidebar.vue:248-257（同键卡）、:260-270（解决标记）',
  },
  192: {
    loc: 'src/web/artist-panel/exception-feed.js:38-60（读取与失败保持）、:67-96（仅成功读取且真实归零才退出）；src/web/artist-panel/ArtistPanel.vue:397-402（leaveException 回普通列表并恢复草稿）',
  },
  193: {
    loc: 'src/web/artist-panel/panel-model.js:90-122（orderExceptionArtists/openTodoSeq 同一排序事实）；src/web/artist-panel/exception-feed.js:67-96（集合差上报：既有画师新增待办不计新增）',
  },
  194: {
    loc: 'src/web/artist-panel/ArtistPanel.vue:271-278（exceptionOrder watcher：当前画师退出集合时定位相邻）；src/web/artist-panel/panel-model.js:202-220（nextExceptionTarget/anchorIndex 唯一相邻算法）',
  },
  190: {
    loc: 'src/web/artist-panel/ArtistPanel.vue:271-278（exceptionOrder watcher：只在当前画师退出真实集合时定位相邻）；src/web/artist-panel/panel-model.js:202-220（nextExceptionTarget/anchorIndex 唯一相邻算法）',
  },
  186: {
    loc: 'src/web/artist-panel/ArtistPanel.vue:271-278（exceptionOrder watcher 定位相邻下一位）；src/web/artist-panel/panel-model.js:202-220（nextExceptionTarget/anchorIndex 唯一相邻算法）',
  },
  492: {
    loc: 'src/server/attribution/repository.js:180-223（setItemNote 自增 note_version；setItemNoteAudited 前值＋新值＋版本；undoNoteEdit 只撤销当前版本写入）；src/server/db/migrations/038_review_note_version.sql；src/server/db/migrations/039_review_decision_note_meta.sql（升级前在册结论补齐 taskText/noteVersion）；src/server/attribution/review.js:246-265（409 note_changed/not_undoable）；src/server/attribution/undo.js:25-33（other_note 结论撤销的版本保护）',
    ev: 'tests/integration/b03/492-note-edit-undo.test.mjs（6 例，含 F-06：审核备注结论覆盖后不可撤销、重复 PATCH 不产生可撤销写入、旧结论撤销不覆盖更新的 PATCH）；tests/integration/b03/492-legacy-note-undo.test.mjs（2 例：升级前在册结论补齐后撤销不再误报已变更；升级后真实后续写入仍 409）',
  },
  491: {
    loc: 'src/server/attribution/review.js:118-147（同一 decision 审计链：T 入 decision、AI 建议、证据引用、result、noteVersion）；src/server/attribution/ai-proposals.js:22-42（建议按 taskId 写回任务行，不另建）、:43-66（闸门：withdrawn 如实拒绝；approve 经同一 applyDecision）；src/server/attribution/repository.js:27-36（withdrawn 投影）、:327-330（setProposalWithdrawn）；src/server/attribution/undo.js:67-75（撤销保留任务行与证据，只取消当前资格）；src/server/db/migrations/040_ai_proposal_withdrawn.sql；src/web/review/EvidencePanel.vue:73（withdrawn 不出批准动作）、:105-114（状态文案）',
    ev: 'tests/integration/b03/491-ai-note-proposal-gate.test.mjs（3 例，含 F-13：备注后续编辑不改写建议所针对的任务原文；撤销结论保留任务与证据但取消批准资格——approve 409 task_withdrawn 且不写归属）',
  },
  148: {
    loc: 'src/server/platform/profile.js:10-31（P→`/users/<uid>`；真实域下 Y/D 无模板返回 null）、`:33-41`（`probeTarget`：已核实主页优先）、`src/server/account-health/probe-runner.js:78-139`（探活按该目标发请求）、`src/server/account-health/probe-verdict.js:94-99`（保存主页命中后仍须正常主页结构）、`src/server/wiring/startup-jobs.js:41`',
    ev: 'tests/integration/b03/148-same-saved-homepage.test.mjs:20；tests/unit/b03/158-platform-homepage-url.test.mjs（P 规范形态／Y 已保存主页／Y 无主页＝不确定）；tests/unit/account-health/probe-verdict.test.js（F-12：保存主页 200 错误页/空 HTML 不判恢复）',
  },
  152: {
    loc: '`src/server/account-health/probe-verdict.js:58-64`（404/410：请求目标即该账号主页＋非挑战＋最终身份可确认才可信）、`:40-46`（身份唯一入口：平台形态或已保存主页）、`src/server/account-health/probe-runner.js:78-91`（可信 404 才 recordTrusted404）',
  },
  156: {
    loc: '`probe-verdict.js:19-38`（最终 URL 账号标识）；`probe-verdict.js:94-99`（保存主页命中后仍须正常主页结构）；`page-identity.js:185-199`（isNormalHomepage：完整文档＋非空 title＋账号标识＋非登录表单）',
  },
  158: {
    loc: '`src/server/platform/profile.js:10-41`（P→`/users/<uid>`；真实域下 Y/D 无模板、`probeTarget` 只认已核实主页）、`src/server/account-health/probe-verdict.js:19-38`（保存主页同源同路径＋查询串身份）、`:94-99`（保存主页排除登录/错误页：正常主页结构）、`src/server/account-health/page-identity.js:185-199`（结构证据）、`src/server/main.js:103-109`（装配账号健康）＋`src/server/wiring/account-health.js:17-18`（homepageOf 注入已核实主页）',
    ev: 'tests/unit/b03/158-platform-homepage-url.test.mjs（3 账号：P 规范形态、Y 已保存主页、Y 无主页→不确定不发请求）；tests/unit/account-health/probe-verdict.test.js（F-12：查询串账号不同/登录表单/200 错误页不判恢复）',
  },
  168: {
    loc: '`src/server/account-health/probe-runner.js:156-238`（归档批量复查：在途人工处置/版本变化一律作废）、`:24-75`（唯一作废路径：appendVoidedAudit 带请求身份与返回类别）、`src/server/account-health/human-actions.js:54-80`',
  },
};

// seq → 矩阵行（规则ID）；只写本轮改动的行。
const MATRIX_RULE = {
  1006: 'G-CAND-128',
  196: 'G-CAND-204',
  191: 'G-CAND-199',
  188: 'G-CAND-196',
  192: 'G-CAND-200',
  193: 'G-CAND-201',
  194: 'G-CAND-202',
  190: 'G-CAND-198',
  186: 'G-CAND-194',
  492: 'G-CAND-513',
  491: 'G-CAND-512',
  148: 'G-CAND-155',
  152: 'G-CAND-159',
  156: 'G-CAND-163',
  158: 'G-CAND-165',
  168: 'G-CAND-176',
};

const fill = JSON.parse(fs.readFileSync(FILL, 'utf8'));
for (const [seq, patch] of Object.entries(updates)) {
  const row = fill.rows[seq];
  if (!row) throw new Error(`missing fill row ${seq}`);
  Object.assign(row, patch);
}
fs.writeFileSync(FILL, `${JSON.stringify(fill, null, 2)}\n`);

// 矩阵：CSV 按引号解析，只改对应行的第 7—10 列（实现位置/验收计划/实际证据/状态）。
function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}
// 最小引号：只在值含逗号/引号/换行时加引号（保持既有行风格，且 verify-schedule 的
// 首列朴素解析（row.split(',')[0]）不受影响）。
const quote = (v) => (/[",\r\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

const raw = fs.readFileSync(MATRIX, 'utf8').replace(/^\uFEFF/, '');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
const lines = raw.split(/\r?\n/);
const byRule = new Map();
for (const [seq, rule] of Object.entries(MATRIX_RULE)) byRule.set(rule, fill.rows[seq]);
let changed = 0;
for (let i = 0; i < lines.length; i += 1) {
  const cells = parseCsvLine(lines[i]);
  const target = byRule.get(cells[0]);
  if (!target) continue;
  cells[6] = target.loc;
  cells[7] = target.plan;
  cells[8] = target.ev;
  cells[9] = target.status;
  lines[i] = cells.map(quote).join(',');
  changed += 1;
}
if (changed !== byRule.size) throw new Error(`matrix rows changed ${changed} != ${byRule.size}`);
fs.writeFileSync(MATRIX, `\uFEFF${lines.join(eol)}`);
console.log(`fill rows=${Object.keys(updates).length} matrix rows=${changed}`);
