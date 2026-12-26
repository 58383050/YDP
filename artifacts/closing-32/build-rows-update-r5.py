# CLOSING-32 整改 r5：从现行 fill.json 生成 rows-update-r5.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r5.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r5.json')

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']


def take(seq):
    r = rows[seq]
    return {'id': r['id'], 'loc': r['loc'], 'plan': r['plan'], 'ev': r['ev'], 'status': r['status']}


def replace(row, field, old, new):
    if old not in row[field]:
        raise SystemExit(f'{row["id"]} {field} 未命中: {old[:60]}')
    row[field] = row[field].replace(old, new)


upd = {}

# F-01：报错目标/键单一来源 + 未知类型可定位。
r = take('1006')
r['loc'] = (
    'src/web/artist-panel/RowStatus.vue:7-20（主行状态按钮）；:29-38（状态文案与 ERROR_STATES 唯一出处）；'
    ':55-74（错误文字经 notification-targets 的 crawl-failure 入口；F-01：该行是否仍是当前报错目标由 errorEntry 给出）；'
    'src/web/shell/notification-targets.js:9-10（同报错入口）；'
    'src/server/crawl/failure-target.js:1-46（报错目标唯一解析与 failureKey 唯一键拼装：同画师同类型仍开放失败链里最近失败的任务；未知类型 null 与无报错区分）；'
    'src/server/crawl/artist-panel-read.js:18-93（真实失败 failed_retryable 与终态失败都投影成行内错误态；errorEntry 与右侧卡同一解析、同一键）；'
    'src/server/notifications/cards.js:20-47（同 key 合并；target 取统一解析结果与同一 failureKey）、:88-92（B04 卡按统一目标出料）；'
    'src/server/wiring/notification-domain.js:30-43（终态失败任务进入提供方；已移除画师的历史失败不出卡）'
)
r['plan'] += ' 未知类型（detail.type=null）是合法报错，与「无开放失败」区分：行内入口照常可打开，左右指向同一 taskId。'
r['ev'] = (
    'tests/unit/b03/1006-error-button-f13.test.mjs（6 例，含 F-01：合并后旧任务行 errorEntry=false → 失效提示，不跳与右侧不同的任务）；'
    'tests/integration/b03/1006-error-entry-real-chain.test.mjs（5 例：真实同一失败任务；终态失败任务经真实通知提供方出 B04 卡；'
    '真实重扫持续失败左右同一任务且移除画师后不再出卡；F-01 同画师同类型更新的失败任务——真实 engine.enqueueRescan + scheduler.ensureTask + engine.executeTask，'
    '左右目标同一 taskId，旧行 errorEntry=false；F-01 未知类型 detail.type=null 经唯一失败写点落账，左右同一 taskId，行内入口可打开）'
)
upd['1006'] = r

# F-05：批次收口的请求代次约束。
r = take('191')
r['loc'] = (
    'src/web/artist-panel/panel-model.js:77-106（batchResolved 唯一判定＋orderExceptionArtists 按 L02）；'
    'src/web/artist-panel/exception-feed.js:52-83（建立基线后只报真正新进入）；'
    'src/web/artist-panel/panel-feed.js:6-24（组件接线唯一构造点：只做字段映射）；'
    'src/web/shell/exception-notice.js:10-27（G199 卡）；'
    'src/web/shell/NotificationSidebar.vue:254-275（同键卡与解决标记）、'
    ':280-296（左侧关闭时同一判定收口批次；请求代次约束：只认最新一次读取结果，迟到旧响应不作结论）、'
    ':166-179（review-changed 与画师面板更新触发复核）'
)
r['plan'] += ' 批次收口按请求代次约束：同一批次并发多次读取时只认最新一次请求的结果，先发的旧响应即使更晚到达也不得把仍有开放待办的批次标为已解决。'
r['ev'] = (
    'tests/unit/b03/191-new-artist-count.test.mjs（含 L02 名单顺序）；'
    'tests/unit/b03/195-click-locate-new.test.mjs（F-05：批次跨左侧挂载保留、旧实例迟到响应不清新批次）；'
    'tests/unit/b03/191-sidebar-batch-resolve.test.mjs（9 例：未解决不清／全部解决置空／读失败不清／换批次不误清／无批次不读／'
    'review-changed 走同一判定／待办先返回、画师面板后刷新时面板更新触发复核并收口／'
    '同一批次响应倒序：迟到的旧空结果不清仍有开放待办的批次／旧读先返回：新读在途时不按旧结果清批次）'
)
upd['191'] = r

# F-12：身份证据只认页面自报位置（标题首段/一级标题），链接与句中提及不作证据。
r = take('148')
replace(r, 'loc',
        '`src/server/account-health/page-identity.js:233-239`（结构证据唯一判定）',
        '`src/server/account-health/page-identity.js:183-210`（结构证据唯一判定：标题首段或一级标题起始处的完整标识；链接目标与句中提及不作证据）')
replace(r, 'ev',
        '其他账号 UID 子串不判同一账号）',
        '其他账号 UID 子串不判同一账号；维护页原页重试链接/标题句中 UID 不判恢复）'
        '；tests/integration/b03/155-saved-homepage-maintenance.test.mjs（F-12：维护页含原页重试链接不判恢复、保持停用；同页自报身份的正常页面仍可恢复）')
upd['148'] = r

r = take('156')
replace(r, 'loc',
        '`page-identity.js:190-239`（isNormalHomepage：完整文档＋非空 title＋标题完整标识或链接目标标识＋非登录表单）',
        '`page-identity.js:183-210`（isNormalHomepage：完整文档＋非空 title＋标题首段或一级标题起始处的完整标识＋非登录表单；链接目标与正文提及不作证据）')
replace(r, 'ev',
        '其他账号 UID 子串均不判同一账号）',
        '其他账号 UID 子串均不判同一账号；维护页原页重试链接/标题句中 UID 不判恢复）')
upd['156'] = r

r = take('158')
replace(r, 'loc',
        '`src/server/account-health/page-identity.js:190-239`（结构证据）',
        '`src/server/account-health/page-identity.js:183-210`（结构证据：标题首段或一级标题起始处的完整标识）')
replace(r, 'ev',
        'UID 子串均不判恢复）',
        'UID 子串均不判恢复；维护页原页重试链接/标题句中 UID 不判恢复）')
upd['158'] = r

# 行号随本轮 NotificationSidebar 插入而位移的既有行（内容未变，只校锚点）。
r = take('188')
replace(r, 'loc', ':253-275（同键卡与解决标记）', ':254-275（同键卡与解决标记）')
upd['188'] = r

r = take('195')
replace(r, 'loc', ':53-67,139-145,253-275,350-352', ':53-67,139-145,254-275,355-357')
upd['195'] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
