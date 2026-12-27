# CLOSING-32 整改 r4：把 5 项阻断的落点/证据同步到 fill.json 与验收矩阵（同一更新源）。
import csv
import json

FILL = 'artifacts/B03/fill.json'
MATRIX = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'

UPDATES = {
    '1006': {
        'plan': 'F13 的 B04「抓取失败」卡带该报错的目标（{kind:crawl-failure, taskId}）；目标由 crawl/failure-target.js 统一解析——同画师同类型仍开放失败链里最近一次失败的任务。行内错误文字只在「该行任务仍是当前目标」（errorEntry=true）时经同一入口打开同一 S04 任务详情；已不是当前目标时走既有失效提示「该报错已更新或暂不可处理」，不凭旧任务 id 打开与右侧不同的处理区。终态失败（failed_terminal）任务同样由通知提供方采集；移除画师后其历史失败不再出可点击卡；非错误进度仍进 S04 同一任务详情；状态按钮颜色全部取主题变量，深色可读。',
        'loc': 'src/web/artist-panel/RowStatus.vue:7-20（主行状态按钮）；:29-38（状态文案与 ERROR_STATES 唯一出处）；:55-74（错误文字经 notification-targets 的 crawl-failure 入口；F-01：该行是否仍是当前报错目标由 errorEntry 给出）；src/web/shell/notification-targets.js:9-10（同报错入口）；src/server/crawl/failure-target.js:1-32（报错目标唯一解析：同画师同类型仍开放失败链里最近失败的任务）；src/server/crawl/artist-panel-read.js:18-87（真实失败 failed_retryable 与终态失败都投影成行内错误态；errorEntry 与右侧卡同一解析）；src/server/notifications/cards.js:20-46（同 key 合并；target 取统一解析结果）、:87-90（B04 卡按统一目标出料）；src/server/wiring/notification-domain.js:30-43（终态失败任务进入提供方；已移除画师的历史失败不出卡）',
        'ev': 'tests/unit/b03/1006-error-button-f13.test.mjs（6 例，含 F-01：合并后旧任务行 errorEntry=false → 失效提示，不跳与右侧不同的任务）；tests/integration/b03/1006-error-entry-real-chain.test.mjs（4 例：真实同一失败任务；终态失败任务经真实通知提供方出 B04 卡；真实重扫持续失败左右同一任务且移除画师后不再出卡；F-01 同画师同类型更新的失败任务——真实 engine.enqueueRescan + scheduler.ensureTask + engine.executeTask，左右目标同一 taskId，旧行 errorEntry=false）',
    },
    '191': {
        'loc': 'src/web/artist-panel/panel-model.js:77-106（batchResolved 唯一判定＋orderExceptionArtists 按 L02）；src/web/artist-panel/exception-feed.js:52-83（建立基线后只报真正新进入）；src/web/artist-panel/panel-feed.js:6-24（组件接线唯一构造点：只做字段映射）；src/web/shell/exception-notice.js:10-27（G199 卡）；src/web/shell/NotificationSidebar.vue:253-275（同键卡与解决标记）、:279-291（左侧关闭时同一判定收口批次）、:166-178（review-changed 与画师面板更新触发复核）',
        'ev': 'tests/unit/b03/191-new-artist-count.test.mjs（含 L02 名单顺序）；tests/unit/b03/195-click-locate-new.test.mjs（F-05：批次跨左侧挂载保留、旧实例迟到响应不清新批次）；tests/unit/b03/191-sidebar-batch-resolve.test.mjs（7 例：未解决不清／全部解决置空／读失败不清／换批次不误清／无批次不读／review-changed 走同一判定／待办先返回、画师面板后刷新时面板更新触发复核并收口）',
    },
    '188': {
        'loc': 'src/web/artist-panel/panel-model.js:111-168（异常模式 L02=B 排序＋orderExceptionArtists 名单同源）；src/web/artist-panel/exception-feed.js:52-83（成功读取后实时替换、按 L02 上报新进入、批次解决回调）；src/web/shell/NotificationSidebar.vue:253-275（同键卡与解决标记）',
    },
    '192': {
        'loc': 'src/web/artist-panel/exception-feed.js:23-45（读取与失败保持）、:52-83（仅成功读取且真实归零才退出）；src/web/artist-panel/ArtistPanel.vue:390-395（leaveException 回普通列表并恢复草稿）',
    },
    '193': {
        'loc': 'src/web/artist-panel/panel-model.js:90-122（orderExceptionArtists/openTodoSeq 同一排序事实）；src/web/artist-panel/exception-feed.js:52-83（集合差上报：既有画师新增待办不计新增）',
    },
    '195': {
        'loc': 'src/web/shell/NotificationSidebar.vue:53-67,139-145,253-275,350-352（提示卡→名单→选定定位→解决标记）；src/web/shell/notification-targets.js:13（exception-new 入口）；src/web/shell/store.js:228-241（批次与清空）',
        'plan': '提示出现不自动跳转；点击后列出本批真实新进入的各画师供选择，选定才定位；不自动首位、不轮换；名单与该次新增事件绑定；已离开筛选或侧栏已收起时如实提示不可定位；取消只关闭选择过程，不改勾选/当前画师、不打开 F13。',
        'ev': 'tests/unit/b03/195-click-locate-new.test.mjs（11 例：普通区、只展开不定位、选定才定位、不可定位提示、侧栏收起、取消、渲染、左侧只消费请求、批次解决→已解决可清理、批次跨左侧挂载保留、旧实例迟到响应不清新批次）',
    },
    '196': {
        'loc': 'src/web/artist-panel/exception-feed.js:12-21（状态接口）、:23-45（读取：请求序号＋实例销毁位；失败/迟到不进入退出分支）、:47-50（observe：进入筛选时记录基线）、:52-83（成功读取后的替换/新增/批次/清零判定）、:84-86（dispose）；src/web/artist-panel/panel-feed.js:6-24（组件接线：只做字段映射，业务模块不认组件字段）；src/web/artist-panel/open-items-api.js:1-11（开放待办唯一读面）；src/web/artist-panel/ArtistPanel.vue:248-250（panel 重取＝后台观测路径）、:378-384（进入筛选记录基线）、:316-327（销毁即停止观测）、:306-307（review-changed 按生产来源分人工/后台）、:390-395（一次性 3 秒说明）',
    },
    '491': {
        'loc': 'src/server/attribution/review.js:118-147（同一 decision 审计链：T 入 decision、AI 建议、证据引用、result、noteVersion）；src/server/attribution/ai-proposals.js:22-42（建议按 taskId 写回任务行，不另建）、:43-66（闸门：withdrawn 如实拒绝；approve 经同一 applyDecision）；src/server/attribution/repository.js:26-45（withdrawn 由 review_decision.status 派生，任务表不另存状态位）、:310-317（任务读面取派生值）；src/server/attribution/undo.js:71-76（撤销保留任务行与证据；撤销事实只落 review_decision.status）；src/web/review/EvidencePanel.vue:73（withdrawn 不出批准动作）、:105-114（状态文案）',
        'ev': 'tests/integration/b03/491-ai-note-proposal-gate.test.mjs（3 例，含 F-13：备注后续编辑不改写建议所针对的任务原文；撤销结论保留任务与证据但取消批准资格——approve 409 task_withdrawn 且不写归属；ai_proposal 无 withdrawn 列，资格由 decision.status 派生）',
    },
    '492': {
        'loc': 'src/server/attribution/repository.js:189-233（setItemNote 自增 note_version；setItemNoteAudited 前值＋新值＋版本；undoNoteEdit 只撤销当前版本写入）；src/server/db/migrations/038_review_note_version.sql；src/server/attribution/review.js:246-265（409 note_changed/not_undoable）；src/server/attribution/undo.js:25-35（other_note 结论撤销：写入时版本可核实才判定，旧库无版本事实如实 409 note_unverifiable）；src/web/review/ReviewItem.vue:207-222（撤销失败如实反馈与安全纠错路径）',
        'ev': 'tests/integration/b03/492-note-edit-undo.test.mjs（6 例，含 F-06：审核备注结论覆盖后不可撤销、重复 PATCH 不产生可撤销写入）；tests/integration/b03/492-legacy-note-undo.test.mjs（3 例：旧库结论无版本事实如实 409 note_unverifiable；旧库 A→B→A 观测相同仍拒绝、不覆盖后次保存；新格式结论按写入版本精确判定可撤销）',
    },
    '148': {
        'loc': 'src/server/platform/profile.js:10-31（P→`/users/<uid>`；真实域下 Y/D 无模板返回 null）、`:33-41`（`probeTarget`：已核实主页优先）、`src/server/account-health/probe-runner.js:78-139`（探活按该目标发请求）、`src/server/account-health/probe-verdict.js:94-99`（保存主页命中后仍须正常主页结构）、`src/server/account-health/page-identity.js:233-239`（结构证据唯一判定）、`src/server/wiring/startup-jobs.js:41`',
        'ev': 'tests/integration/b03/148-same-saved-homepage.test.mjs:20；tests/unit/b03/158-platform-homepage-url.test.mjs（P 规范形态／Y 已保存主页／Y 无主页＝不确定）；tests/unit/account-health/probe-verdict.test.js（F-12：保存主页 200 错误页/空 HTML 不判恢复；错误页回显原 URL 不提供身份证据；其他账号 UID 子串不判同一账号）',
    },
    '155': {
        'loc': '`probe-verdict.js:52-53`（跨域→uncertain）、`platform/profile.js:70-103`（同源解析/同账号判定）',
        'plan': '复核义务（G-CAND-162）：停用账号主页探活：允许同一官方域名内确认原账号的合法跳转。以 tests/ 内 seq 命名用例与真实运行输出为准；实现位置见 loc。',
        'ev': 'tests/integration/b03/155-same-domain-redirect.test.mjs:23；tests/unit/account-health/probe-verdict.test.js（跨域/同域身份核验）',
    },
    '156': {
        'loc': '`probe-verdict.js:19-38`（最终 URL 账号标识）；`probe-verdict.js:94-99`（保存主页命中后仍须正常主页结构）；`page-identity.js:190-239`（isNormalHomepage：完整文档＋非空 title＋标题完整标识或链接目标标识＋非登录表单）',
        'ev': 'tests/integration/b03/156-final-url-identity.test.mjs:20；tests/unit/account-health/probe-verdict.test.js（F-12：错误页回显 URL、其他账号 UID 子串均不判同一账号）',
    },
    '157': {
        'loc': '`probe-verdict.js:102-104`（`usableSession`）',
    },
    '158': {
        'loc': '`src/server/platform/profile.js:10-41`（P→`/users/<uid>`；真实域下 Y/D 无模板、`probeTarget` 只认已核实主页）、`src/server/account-health/probe-verdict.js:19-38`（保存主页同源同路径＋查询串身份）、`:94-99`（保存主页排除登录/错误页：正常主页结构）、`src/server/account-health/page-identity.js:190-239`（结构证据）、`src/server/main.js:103-109`（装配账号健康）＋`src/server/wiring/account-health.js:17-18`（homepageOf 注入已核实主页）',
        'ev': 'tests/unit/b03/158-platform-homepage-url.test.mjs（3 账号：P 规范形态、Y 已保存主页、Y 无主页→不确定不发请求）；tests/unit/account-health/probe-verdict.test.js（F-12：查询串账号不同/登录表单/200 错误页/UID 子串均不判恢复）',
    },
}


def main():
    with open(FILL, encoding='utf-8') as fh:
        fill = json.load(fh)
    for seq, patch in UPDATES.items():
        row = fill['rows'][seq]
        row.update(patch)
    with open(FILL, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(fill, fh, ensure_ascii=False, indent=2)
        fh.write('\n')

    with open(MATRIX, encoding='utf-8-sig', newline='') as fh:
        rows = list(csv.reader(fh))
    header, body = rows[0], rows[1:]
    by_rule = {row[0]: row for row in body}
    touched = 0
    for seq, patch in UPDATES.items():
        rule_id = fill['rows'][seq]['id']
        row = by_rule.get(rule_id)
        if row is None:
            raise SystemExit(f'matrix missing {rule_id} (seq {seq})')
        row[6] = patch.get('loc', row[6])
        row[7] = patch.get('plan', row[7])
        row[8] = patch.get('ev', row[8])
        touched += 1
    with open(MATRIX, 'w', encoding='utf-8-sig', newline='') as fh:
        writer = csv.writer(fh)
        writer.writerow(header)
        writer.writerows(body)
    print(f'updated fill rows={len(UPDATES)} matrix rows={touched}')


if __name__ == '__main__':
    main()
