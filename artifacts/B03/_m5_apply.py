# -*- coding: utf-8 -*-
"""B03 M5 账目回填（fill.json + 验收矩阵 CSV），可重放：先从 snapshots/ 复原两文件再跑本脚本。"""
import csv
import io
import json
import os

FILL = 'artifacts/B03/fill.json'
CSV = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'

# seq -> (status, depends, loc, ev_append, csv_ev)
# csv_impl 默认取 loc 全文；csv_status 由 status 映射。
ROWS = {}

# 继承文本勘误（r8 行号写错）：该注释行在 SourceButtons.vue 第 10 行，不是第 4 行。
BASE_FIX = {
    '3': [('SourceButtons.vue:4「左键（B12 已登记移交）」', 'SourceButtons.vue:10「左键（B12 已登记移交）」')],
}


def row(seq, status, depends, loc, ev, csv_ev):
    ROWS[seq] = {
        'status': status,
        'depends': depends,
        'loc': loc,
        'ev': ev,
        'csv_ev': csv_ev,
    }


# ---------------- 前置已判三行（M5 补证据，判定维持） ----------------
row(
    3,
    '待依赖',
    ['B02', 'B12'],
    '已交付：画师行内 P/Y/D 来源按钮渲染（src/web/artist-panel/ArtistRow.vue:47-48 `'
    '<SourceButtons mode="row" :accounts="entry.accounts" />` ← artist-panel/SourceButtons.vue:14-35，'
    '元素是 `<a>` 且全组件无 `href` 绑定、不自造 URL）；同平台多账号编号唯一实现 '
    'SourceButtons.vue:95-115 `sourceLabels`；挂载链 src/web/App.vue 的 `<ArtistPanel` 宿主 → '
    'ArtistPanel.vue:58-69 → ArtistRow.vue:48。待依赖 @B02：账号记录无权威主页字段（artist-panel/query.js:6-7'
    '「账号记录无权威主页字段，本读取面不再以探活模板拼装 homepage」），左键不渲染为链接（SourceButtons.vue:9-11、'
    'HOME_TITLE :90）；@B12：清单回扫。',
    '\nM5 回填(2026-11-09)：义务分段——①保留型「对已核实来源账号允许直接打开其来源主页」（乙，需账号主页权威字段）：'
    '本批交付行内按钮渲染与稳定编号，`href` 侧无字段可用（SourceButtons.vue:15-26 未绑 href；grep href '
    'SourceButtons.vue → 0 命中），故待依赖 @B02；②否定型三段（不臆造/不跳他画师、不新增自动识别绑定合并拆分与跨站改权限、'
    '不借机开 F17 UI 改版或加抓取）（甲）：缺席可证（src/ 内无批量识别、无自动绑定写入口）。三条件：(a) 按钮渲染已交付；'
    '(b) 生产链 ArtistPanel.vue:58-69 → ArtistRow.vue:48 → SourceButtons.vue:14-35；(c) B02 承接主页 URL 权威字段、'
    'B12 回扫。用例 panel-shell 119/1004、row-state 120。',
    'M5 回填(2026-11-09)：①跳转（乙）缺权威主页字段→B02；②不臆造/不跳他画师/不新增绑定权限（甲）缺席可证。'
    '已交付：ArtistRow.vue:47-48 → SourceButtons.vue:14-35 行内按钮与 sourceLabels 编号；用例 panel-shell 119/1004。',
)
row(
    10,
    '待依赖',
    ['B02'],
    '已交付：单次输入 → 核验 → 候选 → 人工确认入库。入口 artist-panel/ArtistPanel.vue:352-365 `onSubmit`'
    '（首行 :353 退出异常筛选）→ :367-389 `identifyByUrl`（`POST /api/identify` 单次、失败如实报错不重试）→ '
    'SearchCandidates.vue:82-100 `confirm`（固定 `POST /api/binding-candidates/:id/confirm`）；服务端 '
    'identity/identify.js:47-74 `identify` 与 routes.js:30 确认端点、:43 `POST /api/accounts`（人工绑定仅两条入口）；'
    '批量入口缺席：grep -rniE "批量(粘贴|识别|入库)|pasteMany|batch.?paste|bulk.?add" src/ → 0 命中。'
    '待依赖 @B02：主页/作品 URL 的权威平台结构（platform/profile.js 目前为规格，真实 URL 结构未证）。',
    '\nM5 回填(2026-11-09)：义务①「不新增一次粘贴多个画师链接并批量识别/预览/入库的专门功能」（甲）＝扫描 0 命中 + '
    '人工入口仅 routes.js:30/:43 两条；②「维持单次输入一位画师的主页/作品URL或编号，经核验识别、人工处理歧义并入库」'
    '（乙）：编号/UID 半边已生产运行（PanelHeader⟶onSubmit⟶identify⟶SearchCandidates，`POST /api/identify` 单次）；'
    'URL 半边依赖平台 URL 权威结构 @B02（identify.js:45-46 注释「只有平台+UID 时没有可核实的 URL 结构」）。三条件：'
    '(a) 单次输入链已交付；(b) 生产链 ArtistPanel.vue:352-389 → artist-panel/../identity/identify.js:47；'
    '(c) B02 承接 URL 结构。用例 source-manager 505、panel-shell 66。',
    'M5 回填(2026-11-09)：单次输入→识别→候选→人工确认链已生产运行（ArtistPanel.vue:352-389 → '
    'identity/identify.js:47 → SearchCandidates.vue:82-100）；URL 半边待 @B02；批量入口（甲）0 命中。',
)
row(
    45,
    '已实现',
    None,
    '缺席证明：无画师列表直接打开 1an 画师根目录的独立入口——grep -rniE "画师根目录|openRoot|资源管理器|shell.open|'
    'explorer" src/ → 0 命中；M5 新增面复核：ArtistRow.vue:15-65 行内控件仅勾选/名称/日期/状态/来源/其他来源/＋，'
    'SourceButtons.vue:52-68 右键三项「正常/停用/详细记录」（详细记录 = 审核待办，非根目录入口），'
    'identity/routes.js 七端点无根目录端点，library/routes.js 的 `/root` 为路径切换（stageRoot/commitRoot）。'
    '保留载体：GM-114=A 单张已下载原图资源管理器定位，归属批 B05。',
    '\nM5 回填(2026-11-09)：甲段「不增加在画师列表直接打开 1an 画师根目录的独立功能」＝M5 新增 11 组件后复扫仍 0 命中'
    '（扫描式见 loc）；保留段「GM-114 单图定位继续有效」载体 B05（三列登记不变：源 seq 45｜目标 seq 696｜B05）。',
    'M5 回填(2026-11-09)：甲类缺席可证——M5 组件内无根目录入口（三串 grep 0 命中）；保留段由 B05 承载（seq 696）。',
)

# ---------------- 26 悬停别名 ----------------
row(
    26,
    '已实现',
    None,
    '已交付：名称/别名存储 src/server/db/migrations/001_identity.sql:8-19（artist_name 表 kind ∈ current/former/alias、'
    '唯一 current 索引）；改名留痕 src/server/identity/repository.js:111-118（旧 current 降为 former）；'
    '读面 src/server/identity/names.js:88-99 `hoverNames`（formerNames＝former 且未证伪、platformNames＝账号显示名）← '
    'artist-panel/query.js:32；行内悬停 artist-panel/ArtistRow.vue:111-115 `nameTitle`（「其他名称：…」）← 模板 '
    ':title/:aria-label（:32-33）。',
    '\nM5 回填(2026-11-09)：义务①「多平台名称/别名累积保存、改名产生可追溯记录」（乙）＝artist_name 多行 + '
    'setCurrentName 把旧 current 降为 former（repository.js:111-118）；②「画师行名称悬停显示已知其他名称」（乙）＝'
    'nameTitle 合成，生产链 ArtistPanel.vue:58-69 → ArtistRow.vue:32-33 → nameTitle:111-115；③「悬停不显示改名时间/证据、'
    '不新建前端专页」（甲）＝grep -rniE "改名时间|renamedAt|nameChangedAt" src/ 仅 1 命中且为「不带改名时间」的注释'
    '（ArtistRow.vue:110）。用例 row-state 26。',
    'M5 回填(2026-11-09)：别名累积与改名留痕（001_identity.sql:8-19、repository.js:111-118）＋悬停显示其他名称'
    '（ArtistRow.vue:111-115）；不显示改名时间（甲，仅注释声明）。用例 row-state 26。',
)

# ---------------- 66 UID 精确检索 ----------------
row(
    66,
    '已实现',
    None,
    '已交付：artist-panel/ArtistPanel.vue:421-434 `uidMatchIds`（`UID_QUERY` :142 平台前缀或纯 UID；只与 '
    'account.accountUid 等值比较，不模糊、不推断平台）← :399（applySearch）；命中集合进 searchIds :180-186 → '
    'filteredArtists :204-210 → entries :223-235；单条命中的定位 :435-439 `focusSingleHit` → :587-593 `scrollToArtist`。'
    '只读：检索面仅 `GET /api/artist-panel`（:404），该段 0 写请求。',
    '\nM5 回填(2026-11-09)：义务①「按平台+稳定账号 UID 精确、只读定位已入库画师」（乙）＝等值比较 + 命中定位，'
    '生产链 onSubmit:352-365 → applySearch:390-420 → uidMatchIds:421-434 → focusSingleHit:435-439；②「无副作用：不写绑定/'
    '不建画师/不发补充任务」（甲）＝该段仅 1 个 GET、无 POST；③「UID 重复跨画师按 G63 只读冲突、不择一写入」＝重复 UID '
    '只并列命中共几行、无合并/写入口（与 seq 63/G-CAND-69=B「不新增独立风险提醒」同向）。用例 panel-shell 66。',
    'M5 回填(2026-11-09)：平台+UID 等值检索与定位（ArtistPanel.vue:421-434/435-439）；只读（甲，仅 GET）；'
    '重复 UID 只并列、不择一写入。用例 panel-shell 66。',
)

# ---------------- 74 抓取日期（B04 接缝） ----------------
row(
    74,
    '待依赖',
    ['B04'],
    '已交付：artist-panel/ArtistRow.vue:75-81 `formatFetchDate`（YY.MM.DD、两位年、月日补零、不附时分；空/非法→`--`）← '
    ':116-121 fetchDate/dateTitle ← 模板 :39（title「无可靠成功记录」）。待依赖 @B04：`entry.lastSuccessAt` 由抓取轮次'
    '成功终态产出，本批读取面不产出（ArtistRow.vue:87 接缝注释；artist-panel/query.js 无该字段）。',
    '\nM5 回填(2026-11-09)：义务①「固定 YY.MM.DD、月日补零、无时分」（乙）＝formatFetchDate；②「只取已确认正常来源'
    '成功完成的可验证结果，排队/运行/下载/文件夹时间/失败重试不得代替」（乙）＝只读单一字段、无推断；③「多个来源不等于'
    '全源覆盖、无可靠记录显示 --」（乙）＝空/非法→`--`；④「不额外抓取、不建统计页、不改调度与排序」（甲）＝0 抓取调用。'
    '三条件：(a) 渲染已交付；(b) 生产链 ArtistRow.vue:39 → :117 → :75-81；(c) 字段产出归 B04（m05-build-report §7.2；'
    'BATCH_PLAN B04＝抓取轮次与 S04）。用例 row-state 74。',
    'M5 回填(2026-11-09)：格式与「--」回退已交付（ArtistRow.vue:75-81），字段产出归 B04→待依赖。用例 row-state 74。',
)

# ---------------- 119/1004 500px 侧栏 ----------------
row(
    119,
    '已实现',
    None,
    '已交付：artist-panel/ArtistPanel.vue:6-12 `<aside class="artist-panel">`（`position:fixed`／`left:0`／'
    '`top:var(--ap-top)`／`width:var(--ap-width)`，CSS :647-661）+ cssVars :264-281（`--ap-width` 取 '
    'shell/tokens.json:23 `panelWidthPx: 500`）；关闭只置开合位（src/web/App.vue closePanel:88-90），筛选/排序/滚动/'
    '勾选留 shell/store.js:9-21；P/Y/D 与同平台编号唯一实现 SourceButtons.vue:95-115；来源管理改为居中模态'
    '（SourceManagerModal.vue:224-231），不再在 500px 内替换列表。',
    '\nM5 回填(2026-11-09)：义务①「500px 左侧覆盖式侧栏，展开叠在画布上、不改 #app/顶栏宽度、不重算列数/列宽/视图锚点」'
    '（乙+甲）：位置由 fixed + 宽度变量决定，`grep -rnE "offsetWidth|clientWidth|columnCount|grid-template|columns" src/web` '
    '→ 0 命中（甲段缺席可证；瀑布流容器本身在 B05 建，本批不触碰）；②「关闭不跳页、不重置筛选与已勾选」（乙）＝close 只置 '
    'panelOpen=false，勾选在库、其余留 store；③「P/Y/D 字母、同平台 P1/P2、单账号不加 1、各自独立身份、不凭相似合并/不改 '
    'P>Y>D/不凭空生成」（乙+甲）＝sourceLabels 唯一实现，无 homepageUrl 时纯文本不造链接。用例 panel-shell 119/1004。',
    'M5 回填(2026-11-09)：500px fixed 覆盖（ArtistPanel.vue:6-12/264-281，tokens.json:23）；关闭不重置（甲）；'
    'P/Y/D 与 P1/P2 编号单源（SourceButtons.vue:95-115）。用例 panel-shell 119/1004。',
)
row(
    1004,
    '已实现',
    None,
    '引用记录，落点跟随 seq 119：同一 artist-panel/ArtistPanel.vue:6-12、:264-281 与 SourceButtons.vue:95-115，'
    '不另立第二套实现。',
    '\nM5 回填(2026-11-09)：判据与验收同 seq 119（已实现）；本行只作 UI_CHOICES 侧同一决策登记，不另立断言'
    '（用例 panel-shell 119/1004）。',
    'M5 回填(2026-11-09)：跟随 seq 119（已实现），不另立第二套断言；用例 panel-shell 119/1004。',
)

# ---------------- 120/1005 行级状态 ----------------
row(
    120,
    '待依赖',
    ['B04'],
    '已交付：artist-panel/ArtistRow.vue:104-109 `exception`/`scanning`（pendingArchive===true 或 tasks 含 ERROR_STATES；'
    '异常优先、扫描中排除异常；排队中不计扫描）＋模板 :7-11 类名绑定＋CSS :144-149（`--ap-exception-bg`／'
    '`--ap-scanning-bg`）＋shell/tokens.json:34-39 `rowState`；RowStatus.vue:7-20 在名称主行渲染、:40-44 接 props。'
    '待依赖 @B04：`entry.tasks` 为行级任务状态，本批读取面不产出（ArtistRow.vue:87 接缝）。',
    '\nM5 回填(2026-11-09)：义务①「全量重扫状态与账号待确认在名称所在主行紧凑展示、不增第二行」（乙，一半真数据）：'
    'pendingArchive 由 artist-panel/query.js:61 真实产出；②「状态值只取既有可信数据、不从前端颜色猜、不新增审核按钮/'
    '抓取任务」（甲）＝RowStatus 只读 props、0 写请求；③「异常淡红/扫描中柔蓝/普通透明、异常优先且不隐藏状态文本」（乙）'
    '＝两色 token + 优先级；④「排队中不染成扫描中」（乙）＝scanning 只认 state===\'scanning\'。三条件：(a) 渲染已交付；'
    '(b) 生产链 ArtistPanel.vue:58-69 → ArtistRow.vue:40-44 → RowStatus.vue:7-20；(c) tasks 归 B04（GM-223＝seq 629/'
    'B04）。用例 row-state 120/1005。',
    'M5 回填(2026-11-09)：状态主行直显与三态底色已交付（ArtistRow.vue:104-109/144-149，tokens.json:34-39）；'
    '任务状态字段归 B04→待依赖。用例 row-state 120/1005。',
)
row(
    1005,
    '待依赖',
    ['B04'],
    '引用记录，落点跟随 seq 120：同一 artist-panel/ArtistRow.vue:104-109、:144-149 与 tokens.json:34-39，'
    '不另立第二套实现。',
    '\nM5 回填(2026-11-09)：状态与 seq 120 同步（待依赖 @B04）；本行固定「状态与名称同行」「异常淡红/扫描中柔蓝/'
    '普通沿原背景」三点（用例 row-state 120/1005）。',
    'M5 回填(2026-11-09)：跟随 seq 120（待依赖 @B04）；用例 row-state 120/1005。',
)

# ---------------- 121/1006 多状态与错误入口 ----------------
row(
    121,
    '待依赖',
    ['B04', 'B08'],
    '已交付：artist-panel/RowStatus.vue:7-20（v-for 全部状态直显，无「+N」/hover/第二行）+ :54-64 `open`（错误→'
    '`openTarget(\'notification\', task.id)`、非错误→`\'task\'`；未注册返回 null 并提示「该报错暂不可处理」/'
    '「任务详情暂不可用」）+ shell/routes.js:25-32 `TARGETS` 当前只注册 `review`；`@click.stop`（:15）与名称点击/'
    '勾选隔离。待依赖 @B04：tasks 字段；@B08：F13 报错目标（notification）注册与同一处理区。',
    '\nM5 回填(2026-11-09)：①「同一画师多条真实状态全部主行直显、不折叠/+N/加第二行」（乙）＝v-for 无截断；'
    '②「错误文字可聚焦可点、复用 F13 同一报错处理入口与标识」（乙，目标面缺）＝以 task.id 作标识、目标表 0 命中 '
    'notification 时如实提示不假跳转；③「不新增第二处理中心/不重复生成通知/不擅自重试裁决」（甲）＝0 写请求；'
    '④「点击与名称点击/勾选隔离」（乙）＝@click.stop。三条件：(a) 渲染与点击已交付；(b) 生产链 ArtistPanel.vue:58-69 → '
    'ArtistRow.vue:40-44 → RowStatus.vue:54-64 → routes.js:29-32；(c) B04 产任务状态、B08 注册 F13 目标。'
    '用例 row-state 121/1006。',
    'M5 回填(2026-11-09)：多状态直显与错误文字按钮已交付并隔离（RowStatus.vue:7-20/54-64）；目标注册待 B08、'
    '任务状态待 B04。用例 row-state 121/1006。',
)
row(
    1006,
    '待依赖',
    ['B04', 'B08'],
    '引用记录，落点跟随 seq 121：同一 artist-panel/RowStatus.vue:7-20、:54-64 与 shell/routes.js:25-32，'
    '不另立第二套实现。',
    '\nM5 回填(2026-11-09)：状态与 seq 121 同步（待依赖 @B04、@B08）；本行固定「所有真实状态主行直显」与'
    '「错误文字点击进入 F13 同一处理区」两点（用例 row-state 121/1006）。',
    'M5 回填(2026-11-09)：跟随 seq 121（待依赖 @B04、@B08）；用例 row-state 121/1006。',
)

# ---------------- 122/1007 快速定位 ----------------
row(
    122,
    '待依赖',
    ['B04'],
    '已交付：artist-panel/FastScroll.vue:60-65 `thumbHeight`（`min(trackHeight, max(thumbMinPx, trackHeight*clientHeight/'
    'scrollHeight))`）、:88-91 `tooltip`（仅 name 排序 + 拖动 + ASCII 首字符）、:104-114 `onThumbDown`（pointermove/up/'
    'cancel/blur 同归 `onDragEnd` :124-130）、:132-138 `onTrackDown`（按点击比例定位）、:71-84 `trackStyle`'
    '（hit 14／可视 8／悬停 12、色值取 tokens.json:40-52）、:140-142 销毁注销；无溢出隐藏由 ArtistPanel.vue:83-91 '
    '`canScroll` 控制；状态文案唯一映射 RowStatus.vue:28-34 `LABELS`（全量重扫排队中/中/重试中/失败/重试失败）。'
    '待依赖 @B04：LABELS 的状态值由行级任务字段下发。',
    '\nM5 回填(2026-11-09)：①「右缘轨道+滑块、拖动连续移动、点轨按比例定位、与 scrollTop 双向同步、不改勾选/不重排/'
    '不切瀑布流/不发任务」（乙）＝两条 pointer 路径只 emit scroll，父层只写 scrollTop；②「长度按比例、下限 40px、'
    '上限为轨道、无溢出隐藏」（乙）＝thumbHeight + canScroll；③「命中 14px/可视 8px/悬停 12px、色值取 token」'
    '（乙）＝trackStyle 与 CSS 变量；④「仅名称排序拖动显示首位字符、非字母不显示、释放/失焦/销毁消失、不越屏」'
    '（乙）＝tooltip/tooltipStyle/onDragEnd；⑤「状态文案统一『全量重扫…』、不改 ID/路由/权限」（乙，数据归 B04）'
    '＝LABELS 单处映射，RowStatus:51-53 取用。三条件：(a) 滑块与文案映射已交付；(b) 生产链 ArtistPanel.vue:83-91 → '
    'FastScroll.vue:104-138、ArtistRow→RowStatus.vue:51-53；(c) tasks 数据归 B04（GM-223）。用例 fast-scroll 122/1007 ×5。',
    'M5 回填(2026-11-09)：滑块几何/拖动/点轨/浮窗/无溢出隐藏已交付（FastScroll.vue:60-138）；状态文案映射单源'
    '（RowStatus.vue:28-34），数据待 B04。用例 fast-scroll 122/1007 ×5。',
)
row(
    1007,
    '待依赖',
    ['B04'],
    '引用记录，落点跟随 seq 122：同一 artist-panel/FastScroll.vue:60-138 与 RowStatus.vue:28-34，不另立第二套实现。',
    '\nM5 回填(2026-11-09)：状态与 seq 122 同步（待依赖 @B04）；本行固定滑块几何（40px 最小、8/12px 可视、14px 命中）'
    '、拖动浮窗与全量重扫文案三点（用例 fast-scroll 122/1007）。',
    'M5 回填(2026-11-09)：跟随 seq 122（待依赖 @B04）；用例 fast-scroll 122/1007。',
)

# ---------------- 123/1008 非错误状态入口 ----------------
row(
    123,
    '待依赖',
    ['B04'],
    '已交付：artist-panel/RowStatus.vue:54-64 `open`（非错误 state → `openTarget(\'task\', task.id)`；未注册返回 null '
    '→「任务详情暂不可用」，不跳转、不发请求）；shell/routes.js:25-27 `TARGETS` 当前只注册 `review`。'
    '待依赖 @B04：S04 任务详情目标（task）与任务标识字段。',
    '\nM5 回填(2026-11-09)：①「非错误进度文字可聚焦可点、进入 S04 定位同一画师同一任务」（乙，目标面缺）＝点击只取 '
    'task.id 交 openTarget，目标未注册时如实提示、不拼猜路由；②「不跳同名画师/旧轮次/下载队列/错误处理中心」'
    '（甲）＝无字符串拼路由；③「只导航不改任务/勾选、不启动重扫补抓重试」（甲）＝0 写请求。三条件：(a) 入口已交付；'
    '(b) 生产链 ArtistRow.vue:40-44 → RowStatus.vue:54-64 → routes.js:29-32；(c) B04 注册 task 目标并下发任务标识。'
    '用例 row-state 123/1008。',
    'M5 回填(2026-11-09)：非错误状态入口已交付、目标未注册时如实提示（RowStatus.vue:54-64）；S04 目标与任务标识待 B04。'
    '用例 row-state 123/1008。',
)
row(
    1008,
    '待依赖',
    ['B04'],
    '引用记录，落点跟随 seq 123：同一 artist-panel/RowStatus.vue:54-64 与 shell/routes.js:25-32，不另立第二套实现。',
    '\nM5 回填(2026-11-09)：状态与 seq 123 同步（待依赖 @B04）；本行固定「非错误状态点击进入 S04 对应任务详情」与'
    '「不提供任务操作」两点（用例 row-state 123/1008）。',
    'M5 回填(2026-11-09)：跟随 seq 123（待依赖 @B04）；用例 row-state 123/1008。',
)

# ---------------- 126 居中来源管理模态 ----------------
row(
    126,
    '已实现',
    None,
    '已交付：artist-panel/SourceManagerModal.vue:1-65 模板（标题/列表/新增表单/关闭）+ :224-231 `.source-modal`'
    '（`position:fixed; inset:0; display:flex; align-items:center; justify-content:center` 屏幕居中）+ :232-237 遮罩 + '
    ':109-116 挂载即聚焦首控件 + :122-142 Esc 只关模态（preventDefault+stopPropagation）与 Tab 焦点圈定 + :195-218 '
    '`add`（`POST /api/accounts`）+ :170-193 改名/标无效/恢复/删除（PATCH/DELETE）；宿主 src/web/App.vue:31-38'
    '（`v-if="managerArtist"`，侧栏不卸载）← :91-93 `openManager` ← ArtistRow.vue:58-64「＋」；模态期侧栏不收 '
    'ArtistPanel.vue:632-641（`if (this.modalOpen) return`）。',
    '\nM5 回填(2026-11-09)：①「屏幕居中独立模态、不悬挂第二浮层、不在侧栏内替换列表」（乙）＝flex 居中 + fixed inset + '
    '宿主在侧栏外；②「侧栏保持展开与勾选/滚动；Esc 只关模态」（乙）＝侧栏不卸载 + modalOpen 期暂停离栏收起（:633）+ '
    'Esc 阻断冒泡；③「拦截焦点与背景危险点击」（乙）＝遮罩覆盖 + Tab 圈定；④「打开/编辑不触发筛选、跳转、自动查新」'
    '（甲）＝0 出网、只同源 /api；⑤「保留添加/修改/标无效/删除与既有门槛」（乙）＝真实端点。用例 source-manager 126、'
    '126(5)/513、126(5)。',
    'M5 回填(2026-11-09)：居中模态/Esc 只关模态/焦点圈定/侧栏保留已交付（SourceManagerModal.vue:1-65/122-142，'
    'App.vue:31-38）；增改标无效删除走真实端点。用例 source-manager 126 三例。',
)

# ---------------- 127 离栏延迟收起 ----------------
row(
    127,
    '已实现',
    None,
    '已交付：artist-panel/ArtistPanel.vue:632-641 `scheduleLeave`（modalOpen／panelPopover／`$el.contains('
    'document.activeElement)` 三重不收起；400ms 后二次判焦点再 emit close）、:629-631 `cancelLeave`（`@mouseenter` '
    ':10）、:624-628 `onKeydown`（Esc→close，模态优先）；关闭按钮 PanelHeader.vue:24-31；延迟取 shell/tokens.json:28 '
    '`autoCloseDelayMs: 400`（[选择]，原件未锁定毫秒值）。',
    '\nM5 回填(2026-11-09)：①「指针真正离开且无聚焦编辑/模态时短延迟收起、延迟内回入取消」（乙）＝scheduleLeave/'
    'cancelLeave；②「跨 P/Y/D、滑块、状态文字、浮层、表单不误收」＝mouseleave 只绑 aside 根（:11），浮层打开直接 '
    'return（:634）；③「有焦点/组合输入不关」（乙）＝activeElement 判定 + 定时器内二次判定；④「关闭按钮/Esc 明确关闭；'
    '点行/勾选/拖滚动条不误关」（乙）＝行与滚动控件均在 aside 内；⑤「收起不改勾选/筛选/滚动锚点」（甲）＝close 只置 '
    'panelOpen=false。用例 panel-shell 127。',
    'M5 回填(2026-11-09)：离栏延迟收起/取消/焦点与模态保护（ArtistPanel.vue:629-641）；收起不改会话态（甲）。'
    '用例 panel-shell 127。',
)

# ---------------- 129 取消主导航 ----------------
row(
    129,
    '已实现',
    None,
    '缺席证明：无独立左主导航——`grep -rnE "v-navigation-drawer|nav_drawer|navigation-drawer" src/` → 0 命中；'
    'src/web 内无 252 数值（唯一 `#252525` 为深色 token，shell/tokens.json:16-17）；左侧唯一侧栏为 '
    'artist-panel/ArtistPanel.vue:6-12 的 500px aside，宿主 src/web/App.vue:17-28（`data-testid="panel-host"`）。',
    '\nM5 回填(2026-11-09)：甲类：①「独立左主导航容器/3px 热区/252px 展开层/菜单分组」＝缺席可证（三串 grep 0 命中；'
    '252 仅深色十六进制）；②「左侧唯一侧栏为 500px 覆盖式画师列表」＝aside 唯一（App.vue:17-28）；保留面'
    '（S04/F13/S12/设置/迁移核对/账号）＝各按其归属批验收（B04/B08/B10/B07/B02），本行不重复计判、不据此判不符。'
    '用例 panel-shell 129。',
    'M5 回填(2026-11-09)：主导航容器/热区/252px 展开层缺席可证（grep 0 命中）；左侧唯一 500px aside'
    '（App.vue:17-28）。用例 panel-shell 129。',
)

# ---------------- 143 异常筛选 ----------------
row(
    143,
    '已实现',
    None,
    '已交付：artist-panel/ArtistPanel.vue:189-203 `exceptionIds`（`pendingArchive===true` 或该行账号 open 故障 issue 命中 '
    '`/api/review/items?status=open` 的 subjectKey 集合；只按共享 issue 等值、不按名称猜）+ :469-478 `fetchOpenItems`'
    '（只读 GET）+ :204-210 `filteredArtists`（Set 去重，同画师多待办只 1 行）+ :30-34 宿主（仅异常模式渲染计数条）。',
    '\nM5 回填(2026-11-09)：①「列出当前存在待人工确认事项的画师、同画师只一次」（乙）＝Set 去重；②「只取真实人工待办/'
    '审核状态，行级异常/任意 404/临时网络故障/仅自动重试不入选」（乙）＝必须存在 open review item 且 issue 等值，'
    'pendingArchive 取账号真实状态；③「筛选不触发裁决/请求/删除/抓取」（甲）＝进入筛选只切模式 + 既有只读 GET，'
    '0 写请求、0 出网；④「作品级归属待核实不把参与画师拉入」（甲+乙）＝作品级 item 的 subjectKey 不含 `acct:` 前缀，'
    '与账号故障 issue 必不相等；右侧作品级入口归 M4/B08 既有面。用例 exception-filter 143/187。',
    'M5 回填(2026-11-09)：异常集合＝pendingArchive ∪ 账号 open 故障（issue 等值），Set 去重（ArtistPanel.vue:189-210）；'
    '筛选 0 写请求。用例 exception-filter 143/187。',
)

# ---------------- 185/186/187/189/192/193/194/196 左侧异常筛选族 ----------------
row(
    185,
    '已实现',
    None,
    '已交付：shell/store.js:40-49 `setPanelMode`（进入 exception：草稿=当前词、清空生效词；返回 search：恢复草稿）+ '
    'artist-panel/ArtistPanel.vue:352-353 `onSubmit` 首行（新搜索自动退出筛选）+ :479-485 `enterException`（清 '
    'hits/uidHits/identify）+ :204-210 `filteredArtists`（exception 模式直接返回异常集合，不与 searchIds 求交）。',
    '\nM5 回填(2026-11-09)：①「开启异常筛选退出名称搜索；开始新搜索自动退出筛选」（乙）＝单一模式位 + 提交首行切换；'
    '②「不得同时叠加两条件或显示交集」（乙）＝exception 分支不读 searchIds；③「不改范围/勾选/滑块语义」（甲）＝只改'
    '模式与草稿。用例 exception-filter 185/189。',
    'M5 回填(2026-11-09)：模式互斥单源（store.js:40-49；ArtistPanel.vue:352-353/479-485）；不叠加不交集。'
    '用例 exception-filter 185/189。',
)
row(
    186,
    '已实现',
    None,
    '已交付：artist-panel/ArtistPanel.vue:305-313 `watch exceptionOrder`（集合变化→归零走 leaveException，否则 '
    'focusNextException）+ :612-621 `focusNextException`（以变化前真实显示序为基准前进、无后继退前一位、不循环、'
    '不缓存下标）+ :587-593 `scrollToArtist`（只改 scrollTop，不 focus）。',
    '\nM5 回填(2026-11-09)：①「最后待办解决后该画师立即退出结果」（乙）＝异常集合重算；②「自动定位下一位并使可见」'
    '（乙）＝focusNextException；③「不执行处理/审核/账号操作」（甲）＝只写 scrollTop、0 写请求；④「定位基准＝G150 '
    '真实集合 + L02=B 排序」：L02 在包内无同编号记录（ledger/rules.jsonl 检索 0 命中，本行 ev 首行已登记悬空引用），'
    '未自拟排序，按当前真实显示序相邻；⑤「不抢右侧焦点」＝不调用 focus。用例 exception-filter 186/194。',
    'M5 回填(2026-11-09)：集合变化即定位下一位/末尾退前一位（ArtistPanel.vue:305-313/612-621）；L02 排序在包内缺件、'
    '未自拟。用例 exception-filter 186/194。',
)
row(
    187,
    '已实现',
    None,
    '已交付：artist-panel/ExceptionFilterBar.vue:7（`待人工确认 {{ count }} 位画师`，count 由父层真实交集集合给出，'
    '本组件不重算）+ artist-panel/ArtistPanel.vue:30-34 宿主（仅异常模式渲染）+ PanelHeader.vue:16-23（入口恒文案'
    '「异常筛选」，无数字计数）。',
    '\nM5 回填(2026-11-09)：①「入口默认仅文字标识、不常驻数字计数」（乙）＝入口文本固定；②「启动筛选后在列表范围内'
    '显示真实画师数、同画师多待办只计一次」（乙）＝count 取去重集合长度；③「该数≠账号数/错误事件数/F13 未读数/通知卡数」'
    '（乙）＝count 源为画师集合；④「无符合画师如实空结果」（乙）＝EmptyState exception-empty。用例 exception-filter '
    '143/187。',
    'M5 回填(2026-11-09)：入口无计数、筛选内给真实去重画师数（ExceptionFilterBar.vue:7；PanelHeader.vue:16-23）。'
    '用例 exception-filter 143/187。',
)
row(
    188,
    '待依赖',
    ['B08'],
    '已交付（左侧）：artist-panel/ArtistPanel.vue:323-326（`onReviewChanged(() => this.fetchOpenItems())`）+ '
    'src/web/main.js:27-29（SSE `review-changed` → `bumpReviewRevision`）+ shell/store.js:91-94 + ArtistPanel.vue:469-478 '
    '`fetchOpenItems` + :189-203 `exceptionIds`（集合随之重算，无滚动/无 focus 调用）。待依赖 @B08：'
    '「新增 N 位待确认画师」提示落右侧通知栏普通区（G28—G30/N01—N19）。',
    '\nM5 回填(2026-11-09)：①「新待办使相关画师实时加入或更新筛选结果」（乙）＝SSE→自增→重取 open 集合→集合重算；'
    '②「左侧只更新真实列表/筛选/行内状态/可定位结果，不另弹新增提醒」（甲）＝左侧 0 提示控件'
    '（`grep -E "新增[^\\"]{0,4}位" src/web/artist-panel/*.vue src/web/shell/*.js` → 0 命中）；③④右侧通知不复制待办、'
    '人数按新入列不同画师计、不强制滚动/不抢焦点：右侧面归 B08。三条件：(a) 左侧实时更新已交付；(b) 生产链 '
    'src/web/main.js:29 → store.js:91-94 → ArtistPanel.vue:325 → :469-478 → :189-203；(c) B08 承接右侧普通通知区。'
    '用例 exception-filter 143/187（重取路径）。',
    'M5 回填(2026-11-09)：左侧实时重取与集合重算已交付（main.js:29→store.js:91-94→ArtistPanel.vue:325/469-478）；'
    '新增提示卡归 B08→待依赖。用例 exception-filter 143/187。',
)
row(
    189,
    '已实现',
    None,
    '已交付：shell/store.js:40-49 `setPanelMode`（`panelDraft` 非生效草稿；仅 Vue observable 内存态）+ '
    'artist-panel/ArtistPanel.vue:491-496 `leaveException`（退出即恢复并 `applySearch`）+ :440-447 `clearSearch`。',
    '\nM5 回填(2026-11-09)：①「转入异常筛选时原词作非生效草稿保留、绝不与筛选叠加」（乙）＝草稿位 + 生效词清空、'
    '异常分支不读草稿；②「主动返回普通搜索时恢复关键词；真实清零自动退出时按 D002 立即恢复并应用」（乙）＝'
    'leaveException 内 applySearch；③「草稿仅同次运行有效、重启清空（D003）」（乙）＝无持久化写入（grep localStorage/'
    'sessionStorage src/web → 0 命中）。用例 exception-filter 185/189。',
    'M5 回填(2026-11-09)：草稿保留/恢复/应用（store.js:40-49；ArtistPanel.vue:491-496）；仅内存态，重启自清。'
    '用例 exception-filter 185/189。',
)
row(
    190,
    '待依赖',
    ['B08'],
    '已交付（左侧）：artist-panel/ArtistPanel.vue:612-621 `focusNextException` 只改左侧 scrollTop、不改右侧对象、'
    '不 focus；:305-313 观察集合变化。待依赖 @B08：右侧 F13 依 F04=B 在通知分组内切下一条未解决待办（G180 联动）。',
    '\nM5 回填(2026-11-09)：①「左侧定位下一位、右侧切下一条，两者可对应不同画师、不强行同步」（乙，右半缺）＝左侧独立'
    '实现；②「共享主待办状态即时同步」（乙，缺）→ B08；③「单独定位不执行审核/停用/取消/重抓、不抢对方焦点」（甲）＝'
    '0 写请求、无 focus。三条件：(a) 左侧已交付；(b) 生产链 ArtistPanel.vue:305-313 → :612-621；(c) B08 承接右侧。'
    '用例 exception-filter 186/194。',
    'M5 回填(2026-11-09)：左侧独立前进已交付（ArtistPanel.vue:612-621）；右侧 F13 独立前进归 B08→待依赖。'
    '用例 exception-filter 186/194。',
)
row(
    191,
    '未实现',
    None,
    '—（本批无对应实现）：左侧异常筛选不显示任何新增人数'
    '（`grep -E "新增[^\\"]{0,4}位" src/web/artist-panel/*.vue src/web/shell/*.js` → 0 命中），「新增 N 位待确认画师」'
    '计数口径无消费面；该提示卡与计数归 @B08 右侧普通通知区。跨批三列登记：源 seq 191｜目标 seq 1052—1059'
    '（G28、G30、N01—N19 通知区）｜B08。',
    '\nM5 回填(2026-11-09)：义务①「新增数字＝本次真正新进入集合的不同画师数」②「已在集合内画师新增 2 待办不计、'
    '同一新画师多项只算 1 人」③「同主待办附加 404 历史不算新增」④「该数≠筛选内总人数/未读数」（乙）：计数只对 B08 '
    '提示卡有意义，本批 0 代码、0 生产调用链 → 按 BATCH_PLAN §6.1 (b) 不成立判未实现（不写待依赖）；局部证据：左侧不渲染'
    '人数（扫描 0 命中）、既有画师新增待办的状态刷新链在（src/web/main.js:29 → ArtistPanel.vue:325 → :469-478）。'
    '三列登记见 loc。',
    'M5 回填(2026-11-09)：提示卡计数归 B08、本批无生产调用链→未实现；局部证据：左侧 0 人数渲染、状态刷新链在。'
    '三列登记 源 seq 191｜目标 seq 1052—1059｜B08。',
)
row(
    192,
    '已实现',
    None,
    '已交付：artist-panel/ArtistPanel.vue:305-313 `watch exceptionOrder`（`next.length === 0` → `leaveException(true)`）'
    '+ :491-496 `leaveException`（切 search、按 D002 恢复并应用草稿、measure）+ :204-210 集合来自真实 open 待办重算。',
    '\nM5 回填(2026-11-09)：①「集合归零自动结束筛选回普通列表」（乙）＝watch 归零分支；②「不残留已解决画师或虚假数量」'
    '（乙）＝集合由真实 open 待办重算；③「不触发额外处置/抓取/扫描/改勾选」（甲）＝0 写请求；④「按 D002 恢复原搜索、'
    '草稿限同次运行」（乙）＝leaveException 内 applySearch（store.js:46）。用例 exception-filter 192/196。',
    'M5 回填(2026-11-09)：归零自动退出并恢复草稿（ArtistPanel.vue:305-313/491-496）；0 写请求。用例 exception-filter '
    '192/196。',
)
row(
    193,
    '已实现',
    None,
    '缺席证明：左侧无任何新增人数提示（`grep -E "新增[^\\"]{0,4}位" src/web/artist-panel/*.vue src/web/shell/*.js` → '
    '0 命中）；ExceptionFilterBar.vue:1-14 只显示真实待办画师数；已有画师新增待办由 src/web/main.js:29 → '
    'ArtistPanel.vue:325 → :469-478 触发状态与集合重算。',
    '\nM5 回填(2026-11-09)：甲类：①「不出现新增画师数短提示、也不出现『新增0位画师』或替代弹窗」＝左侧 0 命中 + '
    'e2e 反例（正则 `/新增\\s*\\d+\\s*位画师/` 与 `新增0位` 各 0 命中）；②「已有画师新增待办只更新状态、行内提醒」'
    '（乙）＝重取链在；排序 L02=B 在包内无记录（悬空引用，未自拟）；③「F13 原有通知各自处理、两侧同步不变」＝保留面 '
    'B08。用例 exception-filter 193。',
    'M5 回填(2026-11-09)：左侧 0 新增人数提示（甲，扫描 0 命中 + e2e 反例）；状态/集合重取链在。用例 exception-filter '
    '193。',
)
row(
    194,
    '已实现',
    None,
    '已交付：artist-panel/ArtistPanel.vue:612-621 `focusNextException`（forward＝当前之后、backward＝之前反序，取首个'
    '仍在集合者；末尾退前一位；不循环）+ :587-593 `scrollToArtist`。',
    '\nM5 回填(2026-11-09)：①「优先相邻下一位、末尾退前一位、不循环回顶」（乙）＝forward+backward 拼接取首个命中；'
    '②「遵守真实集合滚动与左右各自定位、不抢右侧焦点」＝只写 scrollTop；③「无剩余画师按 G200 自动退出」＝watch 归零'
    '分支；④「列表动态重排的相邻锚点算法原件未定，本批不自拟」＝以变化前显示序为基准。用例 exception-filter 186/194。',
    'M5 回填(2026-11-09)：相邻下一位/末尾前一位/不循环（ArtistPanel.vue:612-621）；锚点算法原件未定、未自拟。'
    '用例 exception-filter 186/194。',
)
row(
    195,
    '未实现',
    None,
    '—（本批无对应实现）：左侧无「新增 N 位待确认画师」提示、无点击定位与名单选择代码'
    '（`grep -E "新增[^\\"]{0,4}位" src/web/artist-panel/*.vue src/web/shell/*.js` → 0 命中；ArtistPanel.vue 无对应 '
    'handler）。提示卡与「先列本批新增供选择、再定位」按 D016/D017 归 @B08 右侧普通通知区。跨批三列登记：源 seq 195｜'
    '目标 seq 1052—1059（G28、G30、N01—N19）｜B08（S04 成果提示 G402—G441 另归 B04）。',
    '\nM5 回填(2026-11-09)：义务①「仅点击提示才定位、出现不自动跳转」②「多位新增先列名单供选择、选定才定位、不自动首位/'
    '不轮换」③「名单与该次新增事件关联、不混入既有异常、不重复列」④「点击不改勾选/不打开 F13/不启动处置/不影响右侧焦点」'
    '（乙）＝提示与点击链均不在本批，0 生产调用链 → 按 BATCH_PLAN §6.1 (b) 不成立判未实现；局部证据：左侧 0 提示控件'
    '（扫描 0 命中）、定位器 `scrollToArtist` ArtistPanel.vue:587-593 可复用。三列登记见 loc。',
    'M5 回填(2026-11-09)：提示与点击定位归 B08、本批无生产调用链→未实现；局部证据：左侧 0 提示控件、定位器可复用。'
    '三列登记 源 seq 195｜目标 seq 1052—1059｜B08。',
)
row(
    196,
    '已实现',
    None,
    '已交付：artist-panel/ArtistPanel.vue:305-313 归零 → :491-496 `leaveException(true)` → :493 '
    '`showExceptionNotice(\'待确认事项已全部解决\')`；提示渲染 :43-44（sticky top，`data-testid="exception-notice"`）；'
    '3 秒清除 :284-289 `watch noticeText` + shell/store.js:77-87（seq 号防旧定时器）+ shell/tokens.json:53-55 '
    '`durationMs: 3000`。',
    '\nM5 回填(2026-11-09)：①「后台清零自动退出并在可见结果区最上端显示一次说明、3 秒自动消失」（乙）＝sticky top + '
    'notice.durationMs；②「不滚动首行/不抢焦点/不改勾选、到期不改真实待办或审核历史」（甲）＝0 scroll/focus/写请求；'
    '③「不得放进右侧通知栏、不写成 F13 持久通知」（甲）＝左侧局部元素；④「按 D002 恢复并应用草稿」（乙）＝'
    'leaveException。用例 exception-filter 192/196。',
    'M5 回填(2026-11-09)：结果区顶部一次性 3 秒提示（ArtistPanel.vue:43-44/284-289，tokens.json:53-55）；不滚顶不抢焦点。'
    '用例 exception-filter 192/196。',
)

# ---------------- 465—471 其他来源浮层（otherSources 接缝） ----------------
row(
    465,
    '待依赖',
    ['B02', 'B04'],
    '已交付：artist-panel/ArtistRow.vue:47-65 来源区（`v-if="hasOtherSources"` 才有 :50-57「其他来源」按钮；'
    '`hasOtherSources` :122-124 = `(entry.otherSources ?? []).length > 0`，空则不渲染）+ ArtistPanel.vue:518-526 '
    '`toggleOther`（只由按钮 `@click` 触发，`anchor = el.getBoundingClientRect()`）+ :94-99 宿主 OtherSourcesPopover。'
    '待依赖 @B04：`otherSources` 字段产出；@B02：K/Q 等新源正式接入验收（G82/K403）。',
    '\nM5 回填(2026-11-09)：①「主行 P/Y/D 旁单一紧凑入口、点击就近打开浮层、不采用长期占位折叠区」（乙，数据缺）＝'
    '入口与浮层结构在；②「仅显示已接入验收的低频来源与独立账号、无记录隐藏入口」（乙）＝空数组不渲染；③「不生成假账号/'
    '假数量/假 href/占位 K、不跨平台盲合并」（甲）＝只按记录渲染（OtherSourcesPopover.vue:19-40）；④「只由明确点击打开，'
    '悬停/勾选/点主页不开」（甲）＝唯一 @click。三条件：(a)(b) 已交付（链 ArtistPanel.vue:58-69 → ArtistRow.vue:47-57 → '
    ':518-526）；(c) B04 产字段、B02 接入验收。用例 other-sources 465/466/468。',
    'M5 回填(2026-11-09)：入口仅在真实来源时渲染、点击开浮层（ArtistRow.vue:47-57/122-124；ArtistPanel.vue:518-526）；'
    'otherSources 字段待 B04、接入验收待 B02。用例 other-sources 465/466/468。',
)
row(
    466,
    '待依赖',
    ['B02', 'B04'],
    '已交付：artist-panel/OtherSourcesPopover.vue:19-40（外层 `v-for` 一源一条 `.other-sources__source`；同源账号容器 '
    ':149-153 `flex-wrap: wrap` 自然换行；`labelOf` :97-99 复用 `sourceLabels` 编号）。待依赖 @B04：来源数据；'
    '@B02：新源接入验收。',
    '\nM5 回填(2026-11-09)：①「一源一条独立纵列」（乙）＝外层 v-for；②「同源多账号在条目内自然换行、无条目内水平滚动」'
    '（乙）＝flex-wrap、无 overflow-x；③「账号各自真实 href/ID、稳定编号、不按同名合并」（乙+甲）＝`sourceLabels` + '
    '无 homepageUrl 时纯文本 span；④「主行 P/Y/D 不因此换行、不删状态、不位移滑块」（甲）＝浮层独立 fixed 层。'
    '用例 other-sources 465/466/468。',
    'M5 回填(2026-11-09)：一源一条、同源多账号自然换行、编号复用 sourceLabels（OtherSourcesPopover.vue:19-40/149-153）；'
    '数据待 B04、接入待 B02。用例 other-sources 465/466/468。',
)
row(
    467,
    '待依赖',
    ['B02', 'B04'],
    '已交付：artist-panel/OtherSourcesPopover.vue:68-72 `available`（`window.innerHeight - MARGIN*2`）、:82-94 '
    '`boxStyle`（`maxHeight`）、:134-140 `.other-sources__body{overflow-y:auto}`、:49 `MARGIN`='
    'shell/tokens.json:56-58 `maxHeightMarginPx: 16`（[选择]）。待依赖 @B04/@B02。',
    '\nM5 回填(2026-11-09)：①「超高限可见高度 + 内容区内部滚动、不为每个来源加折叠」（乙）＝maxHeight + overflow-y；'
    '②「上限受实际视口与安全边距约束、不凭空固定 px」（乙）＝available 现算；③「滚到底可达末条来源与末个账号、不截断」'
    '（乙）＝body 滚动 + flex-wrap；④「滚动只作用浮层、不牵动侧栏/滑块/画布」（甲）＝fixed 独立层。'
    '用例 other-sources 467。',
    'M5 回填(2026-11-09)：限高取视口可用高度、内容区内部滚动（OtherSourcesPopover.vue:68-94/134-140）；'
    '数据待 B04、接入待 B02。用例 other-sources 467。',
)
row(
    468,
    '待依赖',
    ['B02', 'B04'],
    '已交付：artist-panel/OtherSourcesPopover.vue:73-81 `spaceBelow`/`spaceAbove`/`flipUp`（下方不足且上方更大则上翻）、'
    ':82-94 `boxStyle`（`top`/`bottom` 二选、`right` 对齐入口右缘、`maxWidth` 限视口）。待依赖 @B04/@B02。',
    '\nM5 回填(2026-11-09)：①「依入口位置与视口空间选位、侧栏内不足可向瀑布流上方浮出、不脱屏」（乙）＝flipUp + '
    'right/maxWidth 夹紧；②「视觉覆盖不拓宽侧栏、不挤压重排画布」（甲）＝position:fixed；③「不遮挡触发行勾选/名称/状态/'
    '滑块/＋」（乙）＝右缘对齐 + 限高；④「关闭后画布锚点/列数/页码/筛选不变」（甲）＝0 写入。'
    '用例 other-sources 465/466/468。',
    'M5 回填(2026-11-09)：视口内翻转与右缘锚定（OtherSourcesPopover.vue:73-94）；固定层不挤压画布（甲）。'
    '用例 other-sources 465/466/468。',
)
row(
    469,
    '待依赖',
    ['B02', 'B04'],
    '已交付：artist-panel/ArtistPanel.vue:518-526 `toggleOther`（同入口再点 → `setPanelPopover(null)`）+ :531-537 '
    '`onDocumentDown`（浮层内与触发入口内的点击不关）+ :527-530 `closePopover`（唯一关闭路径）+ :632-641 '
    '`scheduleLeave` 在浮层打开时不收侧栏。待依赖 @B04/@B02。',
    '\nM5 回填(2026-11-09)：①「同入口再点关闭；浮层与入口之外合法空白点击关闭」（乙）＝三处关闭路径同源；'
    '②「外点关闭不得借机执行后方控件副作用」（乙）＝document mousedown 只关浮层、不 preventDefault 不语义改写；'
    '③「指针移入浮层视为合法子区域、浮层内滚动不误关」（乙）＝panelPopover 判定；④「关闭只改可见性」（甲）＝只清 '
    'store 一格。用例 other-sources 469/470。',
    'M5 回填(2026-11-09)：同入口再点/外点关闭与合法子区域保护（ArtistPanel.vue:518-537/632-641）；关闭只改可见性。'
    '用例 other-sources 469/470。',
)
row(
    470,
    '待依赖',
    ['B02', 'B04'],
    '已交付：shell/store.js:67-69 `setPanelPopover`（`uiState.panelPopover` 单格，结构即互斥）+ artist-panel/'
    'ArtistPanel.vue:518-526（切画师时直接改锚定 id）+ :261-263 `popoverSources`（取当前锚定行的 otherSources）。'
    '待依赖 @B04/@B02。',
    '\nM5 回填(2026-11-09)：①「甲浮层开时点乙入口：先关甲再在乙附近显示乙的来源」（乙）＝单格状态替换；②「数据/账号/'
    'href/故障状态与所点画师真实身份对应、不复用旧数据、不混合」（乙）＝popoverSources 随锚定行取；③「无已验收来源的'
    '新画师不显示入口、不建空浮层」（甲）＝hasOtherSources 门；④「旧浮层关闭不改勾选/任务/筛选/锚点」（甲）。'
    '用例 other-sources 469/470。',
    'M5 回填(2026-11-09)：单格状态保证同时最多一个浮层并正确替换（store.js:67-69；ArtistPanel.vue:518-526/261-263）。'
    '用例 other-sources 469/470。',
)
row(
    471,
    '待依赖',
    ['B02', 'B04'],
    '已交付：artist-panel/ArtistPanel.vue:566-580 `onScroll` → :538-552 `reanchor`（以 `rect` 对列表视口；'
    '`rect.bottom < body.top || rect.top > body.bottom` 即关闭）+ :553-556 `onViewportChange`；'
    '浮层内部滚动与列表滚动分离 OtherSourcesPopover.vue:134-140。待依赖 @B04/@B02。',
    '\nM5 回填(2026-11-09)：①「列表真实滚动且原行仍可见→按最新 DOM 位置重定位、保持打开与身份」（乙）＝reanchor；'
    '②「原行完全离开列表可视范围→关闭、不留悬空浮层」（乙）＝上下界判定；③「可见性以真实列表视口与行位置为准、'
    '不用缓存下标/固定行高」（乙）＝getBoundingClientRect；④「浮层内滚动不当作列表滚动」（甲）＝两处滚动容器分离。'
    '用例 other-sources 471。',
    'M5 回填(2026-11-09)：随列表滚动重定位、行离开视口即关闭（ArtistPanel.vue:538-552/566-580）；两层滚动隔离。'
    '用例 other-sources 471。',
)

# ---------------- 480 社团标签 ----------------
row(
    480,
    '已实现',
    None,
    '已交付：artist-panel/ArtistRow.vue:27（`<span v-if="isSociety" class="artist-row__society">社团</span>` 位于名称 '
    ':38 之前）+ :13 `:data-kind="entry.type"` + :15/:47 `v-if="isArtist"`（社团行无勾选/日期/状态/来源/＋）+ '
    'ArtistPanel.vue:223-235 `entries`（artists + societies 混排，exception 模式只列画师）+ artist-panel/query.js:77 '
    '`societies` 读面。',
    '\nM5 回填(2026-11-09)：甲类为主：①「社团条目不列成员/成员名单/双向跳转；画师条目不显示所属社团；无成员角标/提醒」'
    '＝`grep -rniE "成员|所属社团|归属社团|旗下画师" src/web/` → 0 命中；②「社团与画师同列混排、类型明确」（乙）＝'
    'entries 合并 + data-kind + 标签；③「作品是否显示只依作品级证据、与成员关系无关」＝无成员关系分支；④「不删除有证据'
    '的历史资料、不抹除署名」（甲）＝本批 0 删除路径。用例 row-state 480/512。',
    'M5 回填(2026-11-09)：社团行只标类型、无成员/归属展示（ArtistRow.vue:13/27/38；grep 0 命中）；混排由 entries 给出。'
    '用例 row-state 480/512。',
)

# ---------------- 500/501 浮层生命周期 ----------------
row(
    500,
    '待依赖',
    ['B02', 'B04'],
    '已交付：artist-panel/ArtistPanel.vue:292-299 `watch popoverRow`（仍可见→`$nextTick(reanchor)`；row 为 null 或 '
    '`popoverSources.length === 0` → closePopover）+ :257-260 `popoverRow` 从当前 `entries` 取锚定行 + :261-263 '
    '`popoverSources` 取该行 otherSources（随 props 响应式刷新）。待依赖 @B04 字段、@B02 接入验收。',
    '\nM5 回填(2026-11-09)：①「集合增删/停用/纠错/归属变更→按稳定画师身份重读并原位刷新；仍有有效账号保持打开、'
    '最后一个消失即关闭并撤入口」（乙）＝锚定行 + 空数组关闭；②「已删/改归属账号同步消失、不留失效 href/旧缓存」'
    '（乙）＝只渲染当前 props；③「新账号仅在接入验收且身份链接核实后显示、停用/故障服从 G151/G152」（甲+保留）＝渲染不越权；'
    '④「排列/状态/交互保持」（乙）＝复用同一浮层。三条件：(a)(b) 已交付（链 ArtistPanel.vue:292-299 → :257-263 → '
    'OtherSourcesPopover.vue:19-40）；(c) B04 字段、B02 接入。用例 other-sources 500/501。',
    'M5 回填(2026-11-09)：原位刷新与「最后一个来源消失即关闭并撤入口」（ArtistPanel.vue:257-263/292-299）；'
    '字段待 B04、接入待 B02。用例 other-sources 500/501。',
)
row(
    501,
    '待依赖',
    ['B02', 'B04'],
    '已交付：artist-panel/ArtistPanel.vue:257-260 `popoverRow` 只从 `entries`（当前合法结果集）查找 → 被筛掉/排走即 '
    'null → :292-299 关闭；仍在结果则 `reanchor`。待依赖 @B04 字段、@B02 接入验收。',
    '\nM5 回填(2026-11-09)：①「搜索/排序/筛选变化本身不强制关闭；原画师仍在合法结果且入口真实可见则保留并按新位置重定位」'
    '（乙）＝entries 查找 + reanchor；②「被排除/移出可视区/被删除/入口不存在→关闭，不转指相邻行/同名/旧 DOM」（乙）＝'
    '按 artistId 精确查；③「重新出现不自动重开」（乙）＝只在点击时 set；④「与滚动规则区分」（甲）＝浮层内部滚动不触发。'
    '三条件：(a)(b) 已交付；(c) B04/B02。用例 other-sources 500/501、501/522 ×2。',
    'M5 回填(2026-11-09)：按真实结果集跟随/关闭、不转指他人（ArtistPanel.vue:257-260/292-299）；字段待 B04、接入待 B02。'
    '用例 other-sources 500/501、501/522 ×2。',
)

# ---------------- 505 候选摘要 ----------------
row(
    505,
    '已实现',
    None,
    '已交付：artist-panel/SearchCandidates.vue:6-47（候选区：名称/平台/UID/主页，缺主页写「主页未核实」:18；「查看依据」'
    '展开 :19-32 含强/弱证据、空依据如实说明、冲突说明；`candidateId` 缺失显示「未产生待确认候选」:42）+ :53-56 '
    '`OUTCOME_TEXT`（uncertain/unreachable 如实）+ :82-100 `confirm`（固定 `POST /api/binding-candidates/:id/confirm`，'
    '失败如实报错）+ ArtistPanel.vue:51-56 宿主 + :367-389 `identifyByUrl`（`POST /api/identify` 单次）；数据由 '
    'identity/identify.js:34-43 `candidateResult` 与 :88-107 `resolve` 真实产出。',
    '\nM5 回填(2026-11-09)：①「默认只显示基础核对信息、按需展开依据、收起不影响选择」（乙）＝summary + expanded；'
    '②「只展示本地记录与已核实信息，不存在的标未知/不核实，不伪造结论、弱证据不自动合并」（甲）＝字段直显、无推断分支；'
    '③「继承既有查找/人工确认/入库反馈」（乙）＝identify/confirm 真实端点；④「500px 侧栏内结果区、通用明暗可读、'
    '不恢复主导航/顶栏入口」（甲）＝候选区在侧栏内。用例 source-manager 505 ×2。',
    'M5 回填(2026-11-09)：候选摘要/依据展开/确认与失败如实报错（SearchCandidates.vue:6-47/82-100）；数据由 '
    'identity/identify.js:34-43 真实产出。用例 source-manager 505 ×2。',
)

# ---------------- 506 顶部操作区显隐 ----------------
row(
    506,
    '已实现',
    None,
    '已交付：artist-panel/PanelHeader.vue:6-12 头根（`overflow:hidden` + `max-height` 过渡 :114-130，`--ap-motion` 取 '
    'shell/tokens.json:29 `motionMs: 150`）+ :94-96 `protectedFocus`（focused||composing）+ :100-103 `submit`'
    '（组合输入守卫）+ :13-64 标题/计数/异常入口/关闭/搜索/排序；artist-panel/ArtistPanel.vue:566-580 `onScroll`'
    '（`delta > L.gapPx && top > 0` 收起，`delta < -L.gapPx || top <= 0` 显露）。',
    '\nM5 回填(2026-11-09)：①「下滑收起、上滑显露、无需回顶」（乙）＝onScroll 方向判定；②「聚焦/组合输入/控件操作中'
    '不收起、不吞字符、不丢焦点」（乙）＝protectedFocus + composing 守卫（submit 首行 `if (this.composing) return`）；'
    '③「只处理本列表滚动，不误判浮层/画布滚动」（甲）＝事件源仅 `$refs.scroller`；④「显隐不重置搜索/排序/勾选/已选/滑块、'
    '不滚顶、不触发抓取」（甲）＝只改 headerHidden；⑤「150ms Ease-out」（乙）＝tokens.layout.motionMs。'
    '用例 panel-shell 506 ×2。',
    'M5 回填(2026-11-09)：下滑收起/上滑显露、聚焦与组合输入保护（PanelHeader.vue:6-12/94-103；ArtistPanel.vue:566-580）；'
    '过渡 150ms 取 token。用例 panel-shell 506 ×2。',
)

# ---------------- 507/508/509/510/511/512/513 ----------------
row(
    507,
    '已实现',
    None,
    '已交付：artist-panel/ArtistRow.vue:28-37 名称按钮（`:title="nameTitle"`、`:aria-label="entry.name"`）+ :171-185 '
    '`.artist-row__name`（`overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:100%`）；完整名经 '
    'title 与可访问名提供（:32-33）。',
    '\nM5 回填(2026-11-09)：①「名称最多一行、超宽尾部省略、不改写缩写/别名、不扩展侧栏宽度、不压勾选框与状态/来源」'
    '（乙）＝ellipsis + nowrap + max-width；②「悬停/键盘聚焦/辅助技术可读完整真实名；触摸无悬停走可访问名」（乙）＝'
    'title + aria-label；③「原始姓名/稳定 ID/搜索与排序依据保持真实」（甲）＝只用 entry.name 展示、无数据改写。'
    '用例 row-state 507。',
    'M5 回填(2026-11-09)：单行省略 + title/aria 完整名（ArtistRow.vue:28-37/171-185）；数据不改写。用例 row-state 507。',
)
row(
    508,
    '已实现',
    None,
    '已交付：artist-panel/ArtistRow.vue:5-14 行根（`display:flex; flex-wrap:wrap`，:135-143）+ :162-170 '
    '`.artist-row__main`（`flex:0 1 auto; min-width:8em; overflow:hidden`）+ :201-207 `.artist-row__sources`'
    '（`flex:0 0 auto; flex-wrap:wrap`）+ 模板 :47-65（账号组/其他来源/＋同容器整组换行）。',
    '\nM5 回填(2026-11-09)：①「宽度足够时按钮与＋紧邻主行；真实溢出时整组到姓名与状态下一次行并自然换行」（乙）＝'
    '两组 flex 规则；②「不只迁走个别按钮、不以省略/替换编号或隐藏后部链接换单行」（乙）＝整组同一容器、sourceLabels 不变；'
    '③「姓名与全部真实状态仍在主行」（乙）＝main 内 name/date/status；④「换行后滑块/行定位/浮层锚点按真实几何重算」'
    '（乙）＝measure/reanchor。用例 row-state 508。',
    'M5 回填(2026-11-09)：两档布局＝主行紧邻 / 真实溢出整组换行（ArtistRow.vue:135-143/162-170/201-207）。'
    '用例 row-state 508。',
)
row(
    509,
    '已实现',
    None,
    '已交付：artist-panel/EmptyState.vue:46-52 `kind`（loading/error/empty-library/exception-empty/no-match）+ :53-66 '
    '`text`（各态真实文案）+ :6-26 三类操作（清空搜索/重试/用搜索框添加）+ ArtistPanel.vue:72-82 宿主'
    '（`entries.length === 0`）+ :440-447 `clearSearch`（只清文本检索）+ :248-254 `emptyState`/`emptyErrorText`。',
    '\nM5 回填(2026-11-09)：①「已正常加载且搜索无命中→列表可视内容区中央提示 + 清空搜索」（乙）＝absolute inset 居中 + '
    'no-match 按钮；②「清空只清当前文本搜索、不清勾选、不改筛选与浏览位置、不触发抓取写库」（甲）＝clearSearch 只重置'
    '检索态；③「零数据/加载中/读取失败/筛选无匹配严格区分」（乙）＝五类 kind + errorText 取真实原因；④「不挡工具区/'
    '滑块/弹窗/焦点」（甲）＝层内 pointer-events:none、按钮 auto。用例 panel-shell 509 ×2。',
    'M5 回填(2026-11-09)：五类空态互不冒充、中央空态与清空入口（EmptyState.vue:6-66；ArtistPanel.vue:72-82/440-447）。'
    '用例 panel-shell 509 ×2。',
)
row(
    510,
    '已实现',
    None,
    '已交付：artist-panel/PanelHeader.vue:88-92 `countsText`（filtering → `已选总数 N · 当前筛选内已选 M`，否则 '
    '`已选 N`）+ :14-15 渲染；ArtistPanel.vue:236-241 `selectedTotal`/`selectedInFilter`（N 取全部真实勾选、M 取 '
    'filteredArtists 交集）+ :177-179 `filtering`。',
    '\nM5 回填(2026-11-09)：①「筛选生效显示两数、无筛选只显示总数」（乙）＝countsText 两分支；②「N 取完整真实勾选集合、'
    'M 取交集、不写死、不把命中总数当已选、不混账号/任务/通知数」（乙）＝两处 filter(selected===true)；③「计数变化不增删'
    '勾选、不改筛选/瀑布流、不启动抓取」（甲）＝只读计算；④「窄窗不遮挡」（甲）＝头部 flex 布局。用例 panel-shell 510。',
    'M5 回填(2026-11-09)：双计数由真实勾选集合与其交集得出（PanelHeader.vue:88-92；ArtistPanel.vue:236-241）。'
    '用例 panel-shell 510。',
)
row(
    511,
    '待依赖',
    ['B05'],
    '已交付：shell/store.js:71-73 `setViewingArtist` + artist-panel/ArtistPanel.vue:63 `:solo="entry.type === \'artist\' '
    '&& entry.artistId === ui.viewingArtistId"` + :514-516 `onSolo`（名称点击）+ ArtistRow.vue:151-154 '
    '`.artist-row--solo{outline:1px solid}`（中性 currentColor，与勾选无耦合）。待依赖 @B05：瀑布流「点击画师名称→'
    '只看该画师作品」的视图切换与结束路径（本批未建，轮廓触发目前只到状态位）。',
    '\nM5 回填(2026-11-09)：①「处于独立作品视图时给该真实身份行轻薄轮廓、随对象转移、不出现多行同时标记」（乙，视图切换缺）'
    '＝单值 state + 精确 artistId 比对；②「勾选与单独查看严格分离」（乙）＝outline 与 checkbox 无耦合，勾选/多选不写 '
    'viewingArtist；③「中性色不用红/蓝、不遮错误、不抢事件、不盖勾选框」（乙）＝1px currentColor outline；'
    '④「条件取消时移除、重新合法可见再显示、不转移邻居」（乙，取消路径缺）＝随结果集查找自然消失/重现。三条件：'
    '(a) 轮廓与状态位已交付；(b) 生产链 ArtistRow.vue:36 → ArtistPanel.vue:514-516 → :63；(c) B05 承接视图切换与结束'
    '（目标 seq 待 B05 建账回填）。用例 panel-shell 511。',
    'M5 回填(2026-11-09)：中性细轮廓与状态位已交付（ArtistPanel.vue:63/514-516；ArtistRow.vue:151-154）；'
    '视图切换与结束路径归 B05→待依赖。用例 panel-shell 511。',
)
row(
    512,
    '已实现',
    None,
    '已交付：artist-panel/ArtistRow.vue:27（`v-if="isSociety"` 社团标签，位于名称 :38 之前、同处 `.artist-row__main`）'
    '+ :189-195 `.artist-row__society`（独立 span、`white-space:nowrap`，不参与名称省略）+ :15/:28 `v-if="isArtist"`'
    '（个人画师无「个人」标签）。',
    '\nM5 回填(2026-11-09)：①「社团条目标签在真实名称左侧、先标签后名称；个人画师不加个人标签」（乙）＝模板顺序 + 条件；'
    '②「标签不被单行省略裁切、与名称/状态同主行」（乙）＝独立 span 在 main 内；③「只标注确定社团类型，不增成员/归属/'
    '合作/分组/备注/代表作/第二身份」（甲）＝grep 0 命中；④「未可靠确认不按名字强加标签」（乙）＝type 由读面 societies 给出。'
    '用例 row-state 480/512。',
    'M5 回填(2026-11-09)：社团标签在名前、个人画师不加标签（ArtistRow.vue:27/38/189-195）。用例 row-state 480/512。',
)
row(
    513,
    '已实现',
    None,
    '已交付：artist-panel/ArtistPanel.vue:45-50 回执（`added` 时列表顶部渲染「已添加 名 · 查看画师」，in-flow 非弹窗、'
    '不置顶）+ :606-609 `viewAdded`（`scrollToArtist(added.artistId)`，失败置 addedMiss）+ :587-593 `scrollToArtist`'
    '（按 `data-testid=artist-row-a<id>` 稳定 ID）+ :314-316 `added` 变化只清 addedMiss + src/web/App.vue:94-97 '
    '`onAdded`（写成功回执 + 重取读取面）+ SourceManagerModal.vue:212-216 emit added。',
    '\nM5 回填(2026-11-09)：①「入库后保持当前浏览位置、不自动滚动/不置顶/不改排序」（乙）＝added 变化不触碰 scrollTop 与'
    '排序；②「低干扰入口告知成功、非强制弹窗/非二次确认」（乙）＝in-flow 回执；③「仅点击查看才按稳定画师 ID 定位；'
    '不可见不假称、不自动清筛选」（乙）＝viewAdded + addedMiss；④「不改全局瀑布流范围/页码/勾选」（甲）＝0 写入。'
    '用例 source-manager 126(5)/513。',
    'M5 回填(2026-11-09)：入库后位置保持、回执非弹窗、仅「查看画师」按稳定 ID 定位（ArtistPanel.vue:45-50/587-609；'
    'App.vue:94-97）。用例 source-manager 126(5)/513。',
)


def load_fill():
    with open(FILL, 'rb') as fh:
        return json.loads(fh.read().decode('utf-8'))


def dump_fill(data):
    with open(FILL, 'wb') as fh:
        fh.write((json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))


def apply_fill():
    data = load_fill()
    rows = data['rows']
    changed = []
    for seq, spec in ROWS.items():
        key = str(seq)
        if key not in rows:
            raise SystemExit('缺行 seq ' + key)
        r = rows[key]
        before = (r.get('status'), json.dumps(r.get('depends'), ensure_ascii=False), r.get('loc'), r.get('ev'))
        for old, new in BASE_FIX.get(key, ()):
            if old not in r['ev']:
                raise SystemExit('勘误目标缺失 seq %s: %s' % (key, old))
            r['ev'] = r['ev'].replace(old, new)
        r['loc'] = spec['loc']
        r['ev'] = r['ev'] + spec['ev']
        r['status'] = spec['status']
        if spec['depends'] is None:
            r.pop('depends', None)
        else:
            r['depends'] = spec['depends']
        after = (r.get('status'), json.dumps(r.get('depends'), ensure_ascii=False), r.get('loc'), r.get('ev'))
        if before != after:
            changed.append((seq, before[0], after[0]))
    dump_fill(data)
    return changed


def apply_csv():
    with open(CSV, 'rb') as fh:
        raw = fh.read()
    text = raw.decode('utf-8-sig')
    rows = list(csv.reader(io.StringIO(text)))
    header, data = rows[0], rows[1:]
    by_id = {}
    for i, r in enumerate(data):
        by_id.setdefault(r[0], i)

    touched = set()
    seen = {}
    fill_rows = load_fill()['rows']
    for seq, spec in ROWS.items():
        gid = fill_rows[str(seq)]['id']
        i = by_id[gid]
        r = data[i]
        if spec['status'] == '已实现':
            status_cell = '已实现/已验收'
        elif spec['status'] == '待依赖':
            status_cell = '待依赖 @' + '、@'.join(spec['depends']) + '（已交付渲染/交互，完整功能待该批落地）'
        else:
            status_cell = '未实现（提示卡归 @B08，本批无生产调用链；已按三列登记跨批引用）'
        if gid in seen:
            first_seq, loc, ev, first_cell = seen[gid]
            # 同一 G 行被两个 seq（G-CAND 行与 UI_CHOICES 引用行）登记：留主行全文，追加引用说明，
            # 不因第二次写入丢主行落点。两处状态必须一致，否则说明判定自相矛盾。
            if first_cell != status_cell:
                raise SystemExit('同 G 行状态冲突 %s: %s / %s' % (gid, first_cell, status_cell))
            r[6] = loc + '（同 G 行另见 seq %d 引用登记：同一事实，不另立实现）' % seq
            r[8] = ev + '（seq %d 为同一 G 行的引用登记，判定与 seq %d 同步，不另立断言）' % (seq, first_seq)
            r[9] = first_cell
        else:
            seen[gid] = (seq, spec['loc'], spec['csv_ev'], status_cell)
            r[6] = spec['loc']
            r[8] = spec['csv_ev']
            r[9] = status_cell
        touched.add(i)

    out = io.StringIO()
    w = csv.writer(out, lineterminator='\r\n')
    for r in rows:
        w.writerow(r)
    with open(CSV, 'wb') as fh:
        fh.write(('\ufeff' + out.getvalue()).encode('utf-8'))
    return len(touched)


if __name__ == '__main__':
    changed = apply_fill()
    print('fill 改判 %d 行' % len(changed))
    for c in sorted(changed):
        print('  seq %s: %s -> %s' % c)
    print('CSV 触碰 %d 行' % apply_csv())
