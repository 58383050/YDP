import fs from 'node:fs';
const p = 'artifacts/B03/fill.json';
const fill = JSON.parse(fs.readFileSync(p, 'utf8'));

const UPD = {
  '187': {
    status: '未实现',
    loc: '已交付：①入口不常显数字＝PanelHeader.vue:16-23（恒文案「异常筛选」）；②启动筛选后显示符合 G150 条件的实际画师数、同画师多待办只计一次＝ExceptionFilterBar.vue:7（`待人工确认 {{ count }} 位画师`，count 由父层真实交集集合给出、取去重集合长度，本组件不重算）+ ArtistPanel.vue:30-34 宿主（仅异常模式渲染）。未实现：②的「显示当前符合G150条件的实际画师数量……无符合画师时如实表示空结果，不虚构待办」（原件 :1220 尾段）在读取失败分支不成立——ArtistPanel.vue:470-471 `fetch(\'/api/review/items?status=open\')` 对非 ok 响应返回 `{ items: [] }`，:473 `this.openSubjects = data.items.map(...)` 用空集覆盖真实集合 → 计数显示「待人工确认 0 位画师」，把「读取失败」伪装成「无符合画师」；:475-477 catch 只覆盖网络异常、不覆盖非 ok 响应。与 seq 192/193/196 为同一读取失败缺段，单处细节表示见 seq 192，本行引用。本批内部缺段（§6.1(c) 不成立）→ 未实现；①与去重计数口径如实保留。',
    ev: 'G_CURRENT_EFFECTIVE_CLEAN.json:1217-1220（index=187）choice=E03=C，rule 3 段；整改 r9（E03 同型传导）撤销整行已实现：读取失败被当空集（二审 r5 §3 B2 同点：用例不证明失败响应仍保持真实集合），同型细节单处表示见 seq 192。用例 exception-filter 143/187 只覆盖成功响应路径。',
  },
  '188': {
    status: '未实现',
    depends: [],
    loc: '已交付：review-changed 实时重取链＝src/web/main.js 的 `addEventListener(\'review-changed\'` 监听行 → shell/store.js:91-94 → ArtistPanel.vue:323-326 `onReviewChanged(() => this.fetchOpenItems())` → :469-478 fetchOpenItems → :189-203 exceptionIds 集合重算（新待办画师实时加入筛选结果）；左侧 0 新增提醒控件（缺席证明保留）。未实现：「并按已定L02=B『最近新建人工待办优先』顺序调整」（原件 :1226）＝ArtistPanel.vue:216-220 sortedArtists 只有 default（原始序）与 name-desc/name-asc（名称比较器）两支，无待办优先分支；:473 重取后只更新 subjectKey，不使既有画师按新待办顺序重排。缺段属本批内部（排序义务由左侧列表承担，B08 通知区交付不改变名称比较器，§6.1(b)(c) 均不成立）→ 未实现，删 @B08（右半通知提醒段仍由 B08 承载、跨批登记保留，但整行义务含排序段，不能整行记待依赖）。',
    ev: 'G_CURRENT_EFFECTIVE_CLEAN.json:1223-1228（index=188）choice=E04=C；D017 见 09_需求补全与用户裁决/R275-GRILL-D017_用户澄清.json；跨批引用登记：源 seq 188｜目标 seq 1052—1059（G28、G30、N01—N19）｜B08；源 seq 188｜目标 seq 1092（S04）｜B04。整改 r9（E04）撤销待依赖改判未实现：L02=B 最近新建待办优先排序为原件明写义务（:1226），左侧列表无该分支。用例 exception-filter 143/187 只覆盖重取路径，不覆盖排序。',
  },
  '190': {
    status: '未实现',
    depends: [],
    loc: '已交付（左侧）：ArtistPanel.vue:612-621 `focusNextException` 只改左侧 scrollTop、不改右侧对象、不 focus（0 写请求）；:305-313 观察集合变化。未实现：「左侧依G194 E02=B在真实异常筛选排序集合中定位下一个待处理画师」（原件 :1238 首段）——定位缺陷：anchor 取 `before.includes(viewingArtistId) ? viewingArtistId : before.find(id => !after.includes(id))`（:613-615），before=[1,2,3]、after=[1,3]、viewing=1 时 anchor=1，`[...forward,...backward].find(id => after.includes(id))`（:619）首个命中仍是 1，停在已处理者、不前进到 3；且 :307 `next.length === before.length` 等长成员替换直接早退、不触发定位。与 seq 186（G194）／194（G202）为同一函数同一缺段，单处细节表示见 186，本行引用。右侧 F13 切下一条仍归 B08（跨批登记保留）；整行因左侧缺段改判未实现，删 @B08（B08 只承载右半，不能替左侧定位义务）。',
    ev: 'G_CURRENT_EFFECTIVE_CLEAN.json:1235-1240（index=190）choice=E06=A。整改 r9（E06）撤销待依赖改判未实现：原件首段左侧定位是本批义务，不能记「等 B08」。用例 exception-filter 186/194 未覆盖等长成员替换与 viewing=首位场景。',
  },
  '192': {
    status: '未实现',
    loc: '已交付：归零退出路径＝ArtistPanel.vue:305-313 `watch exceptionOrder`（:309-310 `next.length === 0` → `leaveException(true)`）+ :491-496 `leaveException`（切 search、按 D002 恢复并应用草稿、measure）+ :204-210 集合来自真实 open 待办重算。未实现：「最后一位确有人工待办的画师所有有效待办均成功处理并持久保存，实时筛选集合变为0」（原件 :1250）——读取失败分支构成虚假清零：ArtistPanel.vue:470-471 对非 ok 响应返回 `{ items: [] }`，:473 空集覆盖 openSubjects → exceptionIds 清空 → exceptionOrder 变 0 → :309-310 `leaveException(true)` 自动退出；:475-477 catch 只覆盖网络异常。失败响应触发的退出不是「成功处理并持久保存」后的真实归零。与 seq 187/193/196 同一读取失败缺段，单处细节表示见本行。本批内部缺段（§6.1(c) 不成立）→ 未实现；归零退出路径与 D002 草稿恢复如实保留。',
    ev: 'G_CURRENT_EFFECTIVE_CLEAN.json:1247-1252（index=192）choice=E08=C；D002=A、D003=A 见 09_需求补全与用户裁决 同编号裁决文件。整改 r9（E03）撤销整行已实现：「成功处理并持久保存」前置在读取失败分支不成立（虚假清零）。用例 exception-filter 192/196 只覆盖成功路径。',
  },
  '193': {
    status: '未实现',
    loc: '已交付：左侧 0 新增人数提示（缺席证明保留：`grep -E "新增[^"]{0,4}位" src/web/artist-panel/*.vue src/web/shell/*.js` → 0 命中 + e2e 反例 `/新增\\s*\\d+\\s*位画师/` 与 `新增0位` 各 0 命中）；已有画师新增待办实时重取链（src/web/main.js review-changed 监听 → store.js:91-94 → ArtistPanel.vue:325 → :469-478 触发状态与集合重算）。未实现（两段）：①「只实时更新该画师的问题状态、行内提醒及L02=B的最近新建待办排序」（原件 :1256）——L02=B 排序分支不存在（ArtistPanel.vue:216-220 只有 default/name 两支，:473 重取不重排），与 seq 188 同一排序缺段（细节单处表示见 188，本行引用）；②同一读取失败缺陷（非 ok → 空集覆盖，细节单处表示见 seq 192）使「实时更新」在失败场景下变成虚假清空。本批内部缺段 → 未实现；缺席证明与重取链如实保留。',
    ev: 'G_CURRENT_EFFECTIVE_CLEAN.json:1253-1258（index=193）choice=E09=B。整改 r9（E03+E04）撤销整行已实现：排序段引用 188、读取失败段引用 192，本行不重复展开。用例 exception-filter 193 只覆盖成功路径与缺席断言。',
  },
  '196': {
    status: '未实现',
    loc: '已交付：提示落点与 3 秒清除＝ArtistPanel.vue:305-313 归零 → :491-496 `leaveException(true)` → :493 `showExceptionNotice(\'待确认事项已全部解决\')`；渲染 :43-44（sticky top，`data-testid="exception-notice"`）；3 秒清除 :284-289 `watch noticeText` + shell/store.js:77-87（seq 号防旧定时器）+ shell/tokens.json:53-55 durationMs:3000；不入右侧通知栏。未实现：「最后一名筛选画师的最后有效人工待办真实解决、筛选集合归零」（原件 :1274）——触发前提被读取失败缺陷污染：非 ok 响应 → 空集覆盖（:470-471/:473，细节单处表示见 seq 192）→ 虚假归零 → :493 显示「待确认事项已全部解决」，实为读取失败而非真实解决。本批内部缺段 → 未实现；提示落点、3 秒清除、不入通知栏如实保留。',
    ev: 'G_CURRENT_EFFECTIVE_CLEAN.json:1271-1276（index=196）choice=E12=C；D018 见 09_需求补全与用户裁决/R275-GRILL-D018_用户裁决及位置时限澄清.json；D002=A、D003=A 同目录。整改 r9（E03）撤销整行已实现：虚假清零触发「已全部解决」提示违反「真实解决」前提。用例 exception-filter 192/196 只覆盖成功路径。',
  },
  '481': {
    evOnly: true,
    ev: 'G_CURRENT_EFFECTIVE_CLEAN.json:4346（index=481）choice=A，rule 3 段；G-CAND-508（seq 487，同批）正文明确「不保留 G502 必须全页证据覆盖才能批整 PID 的门槛」，属同批后发覆盖；按 G557 第 1 条只执行剩余有效内容，故不判不涉及（保留整 PID 审核能力仍为可施工要求）；M4 回填（2026-11-09）判已实现：乙——整 PID 审核能力保留（attribution 行按 pid 存取，范围限于同一 PID 与已核实身份），一页依据随 decision.payload 保存（review.js:330-335 payload 并入 addDecision；tests/integration/attribution/decisions.test.js:44-45 断言 decision.payload.page）；整改 r9（E02）更正：review.js:176 是画师 ID 校验循环（unknown_artist），不承载 page。测试：tests/integration/attribution/decisions.test.js:35（481 整 PID 范围与一页依据留痕）',
  },
  '485': {
    status: '未实现',
    loc: '已交付：端点 #4（src/server/attribution/routes.js:43）→ review.js:137-149 other_note 分支（:140 备注非空校验 invalid_note、:142 setItemNote 即存；不转屏蔽/批准、status 保持 open 计入待核队列）；选 other_note 即提交无需先点保存（ReviewItem.vue:243-246）。未实现：可审计链对 other_note 分支不成立——原件 :4453 第四段「应保留任务原文、AI建议、引用证据、人工确认者和实际处理结果/失败反馈的可审计链」：review.js:141-146 的 decision payload 只有 taskId/operator、before 只有旧 note/taskId，新备注原文 T 不在 decision 任何字段；T 唯一载体 ai_proposal.task_text（ai-proposals.js:8-11 addProposal）；撤销 review.js:383-385 恢复旧 note 后 deleteProposal(taskId) → repository.js:268-269 `DELETE FROM ai_proposal WHERE id = ?` 物理删除；撤销日志 review.js:393-399 只有 undoOf/operator 不含 T。撤销后 exportRecords（items/decisions/proposals）无法恢复该次新任务原文。seq 491/492/493 引用本行，本行为 other_note 审计缺段的单处表示。本批内部缺段（§6.1(c) 不成立）→ 未实现；已交付局部如实保留。',
    ev: 'G_CURRENT_EFFECTIVE_CLEAN.json:4386+（index=485）choice=A，rule 3 段；原件 :4453 第四段可审计链要求。整改 r9（E01）撤销整行已实现：T 撤销后不可恢复（物理删除、无审计留存）。已交付局部保留（非空校验 :140、即存 :142、status 保持 open 计入待核）。旧证据保留＝append-only 不变。测试：tests/unit/attribution/review.test.js:56（485 其他备注：空白 400；有意义文本保存且不转屏蔽/批准、不标完成、计入待核）、tests/integration/attribution/decisions.test.js:120（485 空白备注 400）——只覆盖成功保存路径，不覆盖撤销后 T 可恢复。',
  },
  '491': {
    status: '未实现',
    loc: '已交付：端点 #6（routes.js:59）→ ai-proposals.js:20 submit（建议持久化、归属/绑定零写入）；端点 #7（routes.js:65）→ :43 decide（approve 经 :54 applyDecision 同一路径执行、reject 回待核、已决 409 already_decided）；ai_proposal 行＋decision 行＋ai_gate evidence 三元链；UI＝EvidencePanel.vue。未实现（两段）：①「应保留任务原文……可审计链」（原件 :4453 第四段）对 other_note 分支不成立——T 只存 ai_proposal.task_text、decision 无 T、撤销物理删除后不可恢复（同一缺段，细节单处表示见 seq 485，本行引用）；②失败反馈无持久留存——ai-proposals.js:54 applyDecision 抛错时 :58 `setProposalStatus(\'approved\')` 与 :61-63 appendEvidence(ai_gate) 都不执行，HTTP 只回失败提示（EvidencePanel.vue:128），该次失败反馈不入任何表。本批内部缺段 → 未实现；端点与三元链交付如实保留。',
    ev: 'G_CURRENT_EFFECTIVE_CLEAN.json:4446+（index=491）choice=B / AI_ONLY_ANALYSIS_PROPOSAL__HUMAN_CONFIRM_BEFORE_WRITE，rule 4 段；原件 :4453 第四段（任务原文与失败反馈可审计链）。整改 r9（E01）撤销整行已实现：T 丢失引用 seq 485；失败反馈无持久留存为本行登记。测试：tests/integration/attribution/ai-gate.test.js:31（491 批准后才执行；拒绝回待核）——只覆盖成功/拒绝路径，不覆盖 applyDecision 抛错后失败反馈的留存；tests/unit/attribution/ai-proposals.test.js:43（491 闸门）、:78（491 输入校验）；e2e tests/e2e/review-workbench.spec.js:151（491 AI 闸门 UI）。',
  },
  '492': {
    evOnly: true,
    ev: 'G_CURRENT_EFFECTIVE_CLEAN.json:4460-4464（index=492）choice=B / SELECT_IMMEDIATELY_SAVES__RELIABLE_UNDO_AND_AUDIT，rule 4 段；整改 r7（M7S4-E03）撤销整行已实现；整改 r9（E01 附带）收窄口径：结论（confirm/block/pause 等）路径的 decision＋undo 审计已交付；other_note 分支的审计链不成立，缺段单处表示在 seq 485（T 丢失）/ seq 491（失败反馈），本行引用。tests/integration/attribution/routes.test.js:49-57 只验证备注存入读回，结论撤销测试（decisions.test.js:209/:243）不证明备注可撤销；连续备注编辑旧值不留存。缺段单处表示＝本行（备注 PATCH 无撤销/审计），seq 493 引用。正文所引 web/source-review.js 旧路径按后发工程决定 §4 只作来源记录。',
  },
  '493': {
    evOnly: true,
    ev: 'G_CURRENT_EFFECTIVE_CLEAN.json:4472-4475（index=493）choice=USER_LATER_DIRECT / REVIEW_UI_LOW_FREQUENCY_REUSE_COMPATIBLE_EXISTING_LOCKED，rule 4 段；整改 r7（M7S4-E03 传导）：原件 :4474 第三段显式结合 G513 可靠撤销；整改 r9（E01 附带）收窄口径：结论（confirm/block/pause 等）路径的 decision＋undo 审计已交付；other_note 分支审计链不成立（单处表示 seq 485/491）＋备注 PATCH 无撤销/审计（单处表示 seq 492），本行引用；暗色消费与功能清单（e2e :47/:87/:320/:174）只覆盖①②，不代验③。跨批引用登记：源 seq 493｜目标 seq 1092（S04）｜B04。',
  },
};

for (const [seq, u] of Object.entries(UPD)) {
  const r = fill.rows[seq];
  if (!r) throw new Error('missing seq ' + seq);
  if (u.depends !== undefined) r.depends = u.depends.length ? u.depends : undefined;
  if (u.loc !== undefined) r.loc = u.loc;
  if (u.ev !== undefined) r.ev = u.ev;
  if (u.status !== undefined) {
    if (r.status !== '已实现' && r.status !== '待依赖') throw new Error('seq ' + seq + ' unexpected status ' + r.status);
    r.status = u.status;
  }
}
// depends undefined 清理：JSON.stringify 会自动丢 undefined 键
const out = JSON.stringify(fill, null, 2) + '\n';
const rt = JSON.parse(out);
for (const s of ['188', '190']) if (rt.rows[s].depends !== undefined) throw new Error('depends 未删净 seq ' + s);
console.log('round-trip OK；fill.json 写入', Buffer.byteLength(out), 'B');
fs.writeFileSync(p, out);
