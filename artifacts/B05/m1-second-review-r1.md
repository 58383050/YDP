# B05 施工 M1 · 二审 r1（首次、全量）

本席结论：FAIL/4。R01、R02 是独立运行复现的功能缺漏；R03 是本轮 C6 固定方案文件边界不符；R04 违反最高要求第 4 项。相同根因影响多个 seq 不重复计数。一审结论未用作证据。

## 1. 候选指纹复算（开工／收工）

自行按全文件升序生成 manifest；每行 sha256[:16]＋空格＋宽度 8 的字节数＋两个空格＋相对路径，LF 连接且末尾 LF。BYTES 是 manifest 文本字节数。

```text
OPEN  FILE=377 BYTES=24982 SHA256=32203ae53482e5313715deaeb4cf62c94bca7005d6e89cfbc8ddc699e960fa7f
CLOSE FILE=377 BYTES=24982 SHA256=32203ae53482e5313715deaeb4cf62c94bca7005d6e89cfbc8ddc699e960fa7f
MANIFEST_OPEN_EQUALS_CLOSE=True
PROTECTED_FILES=17 CHANGED=0
GIT_STATUS_NORMALIZED_LINES_EQUAL=True
```

开工、收工两次方案均为 143224 B／484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606；rule-table 均为 102100 B／b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195。

证据：本目录 manifest-open.txt、manifest-close.txt、protected-open.json、protected-close.json、git-status-open.txt、git-status-close.txt。git status 两个原始文件的换行格式不同，按行比较一致，未把原始字节误报为相等。

## 2. C1 · 39 条逐条判定

判法：重新读取 ledger/rules.jsonl 的本 39 条原文，与固定方案 §7、§9、现代码及用例逐项核对。机械解析输出：

```text
M1 EXPECTED=39 PLAN_MATCHED=39 OBLIGATIONS=39 DUPLICATES=0
PLAN_MINUS_OBL=[] OBL_MINUS_PLAN=[]
39_ROWS_COMPLETE=true
```

范围按 construction-plan.md:523 的“服务端 M1”判；其余里程碑的主落点不冒充本 M 已实现。方案 :528 明确次落点随所属里程碑一并交付验证。下表 W＝src/server/waterfall，U＝tests/unit/waterfall，I＝tests/integration/waterfall。表内“通过”仅指 M1 已交付义务段；“后续”不代表相应整行已实现。

| seq | 自核文件:行 | 用例名／实证 | 本席结论 |
|---:|---|---|---|
| 4 | W/filter.js:12；W/prefs.js:76、81；src/server/crawl/task-routes.js:64 | U/filter.test.js:14 `4 黑名单只隐藏不删数据`；I/view.test.js:181 `4 黑名单经 ui_pref 生效（不删数据）`；I/prefs-restart.test.js:46 含导入导出断言 | M1 黑名单过滤、名单纯函数通过；配置 UI／剪贴板操作后续 M2 |
| 640 | src/server/identity/repository.js:228、241、245；src/server/identity/binding.js:188、206 | I/view.test.js:12 `640 首次收录默认勾选`；I/binding.test.js:12 `640 否认后独立建档默认勾选` | 通过。入口① library/routes.js:49→scanner.js:86→ensureArtistFromFolder；入口② identity/routes.js:37→denyCandidate，均用既有 setSelection |
| 641 | W/filter.js:29、35；W/view.js:5 | U/filter.test.js:30 `641 两谓词互不等价` | 两独立纯谓词通过；实际模式枚举／映射未交付，按方案 :598、761 保留缺口，未称生产模式筛选已通 |
| 642 | src/server/platform/adapters/yandere.js:51、danbooru.js:43；works/backfill.js:125；works/admission.js:46、109、134；W/sort-key.js:17 | U/sort-key.test.js:22；I/view.test.js:26 `642 posted_at 写入链` 绿；本席 probes.test.mjs:56 再访问探针红 | **不通过 R01、R02**。新建 Y/D 写入用例绿不覆盖既有记录；P 侧如实待依赖 @B02 604/609，不计整行已实现 |
| 643 | W/sort-key.js:9、17、25；W/view.js:20 | I/sort-key.test.js:6 `643 展示来源PYD（含 B05-R6）` 绿；本席 source-row.test.mjs:36 红 | **不通过 R02**。平台选对，但日期／ID 能取自已失效的另一行；名称／标签展示后续 M2 |
| 644 | artifacts/B05/evidence/receipts.md:5；W/sort-key.js:48 | U/sort-key.test.js:22 缺日期不冒充断言；登记原文 | 取消项登记／不伪造日期通过；登记的 P 侧归属旧措辞见 O1 |
| 645 | W/filter.js:8、19、23；W/repository.js:81 | I/view.test.js:198 `645 已删除态`；U/filter.test.js:48 `645 已删除态可辨识标签` | M1 保留历史及状态事实通过；角标渲染后续 M2 |
| 646 | W/repository.js:67、68、73 | I/view.test.js:69 `646 同PID各页独立卡片` | M1 页卡／下载状态逐页装配通过；未代验 B06 正式下载 |
| 647 | W/sort-key.js:38、64 | U/sort-key.test.js:42 `647 p0p1连续与簇优先`，实际仅断言页序 | 页序段通过；相似簇优先后续 M5，未把用例标题当簇实现证据 |
| 648 | W/prefs.js:8、34；src/server/crawl/task-routes.js:56、64 | I/prefs-restart.test.js:13 `648 重启恢复筛选模式与白名单按键值校验` | 值持久化／关库重开通过；模式实际映射后续，另见 R04 的冗余校验 |
| 649 | W/repository.js:88、89、93；src/server/identity/repository.js:235 | I/view.test.js:85 `649 勾选名单持久`；tests/integration/artist-panel/sup-13-restart-snapshot.test.js:45、98 重启快照断言 | M1 读取既有勾选事实通过；无第二份选择集 |
| 650 | W/view.js:44、46、47；W/snapshot.js:30、46、67 | I/view.test.js:211 `650 后台更新保位`；本席 83 张／锚点第 2 页探针 | M1 锚点页码／items 同源通过；真实滚动位置由后续 UI 消费 |
| 651 | W/prefs.js:11、51；W/view.js:44 | I/prefs-restart.test.js:46 `651 位置锚点`；本席 F1 探针 | M1 锚点存储及请求锚点分页通过；浏览器重启附近恢复后续 M2 |
| 652 | W/repository.js:81、82；W/snapshot.js:13 | I/view.test.js:69 仅验证状态数据前提；对应角标 e2e 不存在 | 即时角标未实现，去向 M2 WaterfallCard；未计整行交付 |
| 653 | W/prefs.js:8；src/server/crawl/task-routes.js:64 | I/prefs-restart.test.js:13 仅验证偏好前提 | 切换回顶未实现，去向 M2 ViewFilterControl／WaterfallPage（顶栏相关随 M3） |
| 654 | W/repository.js:89、93 | I/view.test.js:85 仅验证勾选范围读取 | 改勾选回顶未实现，去向 M2 WaterfallPage |
| 655 | W/repository.js:70、77 | I/view.test.js:69 仅验证卡片事实；WEB_DELTA=[] | 封面无模糊样式未交付，去向 M2 WaterfallCard，不把未建 UI 的零命中当最终验收 |
| 656 | W/repository.js:70、77 | I/view.test.js:69 仅验证 resolution 前提 | 固有比例布局未实现，去向 M2 layout-model／WaterfallMasonry |
| 657 | W/repository.js:73；src/web/ 无本 M 变化 | WEB_DELTA=[]；对应新增瀑布流 e2e 不存在 | M1 未新增版本标志；完整 UI 负向验收去向 M2 |
| 658 | src/web/ 无本 M 变化；W/routes.js:15 | WEB_DELTA=[]；M1 四路由未新增 ID 检索 | M1 无新增 ID 检索；最终导航负向验收去向 M2 |
| 659 | W/view.js:33；W/sort-key.js:48 | U/sort-key.test.js:57 `659 补扫不置顶` | 无置顶段通过；全局时间事实正确性受 R01、R02 影响 |
| 660 | src/web/artist-panel/panel-model.js:74 | WEB_DELTA=[]；:76 默认排序保留既有顺序 | M1 未更改画师列表排序；既定专门 e2e 后续 M2 |
| 661 | W/routes.js:19；W/view.js:44 | I/routes.test.js:60 `M1 端点：GET /api/waterfall、GET /page、POST /refresh` | 本 M 读取已有数据未等待抓取；UI 启动／预填充后续 M2，未代验整体启动体验 |
| 662 | src/web/artist-panel/PanelList.vue；src/web/ 无本 M 变化 | WEB_DELTA=[] | M1 未新增全选控制；最终多选 UI 负向验收去向 M2 |
| 663 | src/web/ 无本 M 变化 | WEB_DELTA=[]；专门 F5 e2e 不存在 | F5 恢复未验／未交付，去向 M2 WaterfallPage |
| 664 | W/paging.js:13、18；W/snapshot.js:13 | I/view.test.js:114、134；U/paging.test.js 分页用例 | 服务端分页前提通过；可见 DOM 窗口及网络持续性去向 M2，不称已虚拟化 |
| 665 | src/web/ 无本 M 变化 | WEB_DELTA=[]；topbar 对应 e2e 不存在 | M1 未新增年月控件；最终负向验收去向 M3 TopBar |
| 666 | W/sort-key.js:48、61；W/view.js:28 | U/sort-key.test.js:65；I/view.test.js:251；本席反向入库绿、source-row 探针红 | 一般平台 ID 并列已修；**多来源完整性不通过 R02** |
| 667 | W/repository.js:14；W/view.js:17、33；W/sort-key.js:48 | U/sort-key.test.js:76；I/view.test.js:99；本席两个新增红探针 | 比较器唯一，但全局时间／ID 事实 **不通过 R01、R02** |
| 668 | W/repository.js:78；src/web/ 无本 M 变化 | I/sort-key.test.js:6 仅来源数据前提；WEB_DELTA=[] | 卡片展示位／无额外角标后续 M2，未计已实现 |
| 669 | src/web/artist-panel/panel-model.js:64、69；ArtistPanel.vue:139、146 | WEB_DELTA=[]；读取既有搜索筛列表代码 | M1 未更改搜索与勾选边界；专门面向瀑布流的 e2e 后续 M2 |
| 670 | W/filter.js:12；W/view.js:18 | U/filter.test.js:14；I/view.test.js:181；WEB_DELTA=[] | 后端只黑名单隐藏，未加正向标签筛选；最终 UI 负向验收 M2 |
| 671 | W/view.js:17、33 | I/view.test.js:99 混合三来源；无平台筛选分支 | 本 M 混合展示通过；优先来源事实受 R02 影响，UI 负向验收 M2 |
| 672 | W/view.js:46、47；W/snapshot.js:67 | I/view.test.js:236 `672 普通批次更新保位（整轮重排例外随 688/M5）`；本席 F1 | 普通更新服务端保位通过；688 真重排例外后续 M5 |
| 673 | W/repository.js:67；W/sort-key.js:64 | I/view.test.js:69；U/sort-key.test.js:42 | 跟随 646／647 的 M1 页卡／页序段通过；下载执行不代验 B06，簇段后续 M5 |
| 674 | W/sort-key.js:48；W/view.js:33 | U/sort-key.test.js:105 `674 不置顶` | 无置顶及 DPY 不控置顶通过；时间事实正确性受 R01、R02 影响，簇／DPY 后续 M5 |
| 1034 | W/repository.js:14、67；artifacts/B05/evidence/receipts.md:14 | 646／647 同一证据；源码无保存动作→work 写入 | M1 跟随及保存≠新增登记通过；后续段不重复计实现 |
| 1069 | W/sort-key.js:48 | 659／674 同一证据 | 无置顶汇总通过；完整排序承接 R01、R02，DPY 职责后续 M5 |
| 1073 | W/prefs.js:8、11；W/view.js:46；W/snapshot.js:67 | 648／651／650／672 同一证据；664 后续 | M1 偏好／锚点部分通过；UI 恢复、DOM 分层 M2，真重排 M5，封面存储 @B06；未判整行实现 |

C1 结论：39 行无漏项；已交付的排序链存在 R01、R02，故功能覆盖不通过。未施工 UI 按固定方案后续里程碑登记，不另计缺陷。

## 3. C2 · 命名用例复跑与独立探针

实际命令：

```powershell
$env:TEMP='D:\tmp'
$env:TMP='D:\tmp'
node --test --test-reporter=spec --test-name-pattern="^(4 |640 |641 |642 |643 |645 |646 |647 |648 |649 |650 |651 |659 |666 |667 |672 |674 |112 |114 |115 )" "tests/unit/waterfall/*.test.js" "tests/integration/waterfall/*.test.js"
```

原文输出（29 pass 中 1 条是 routes.test.js 无匹配测试时的文件通过项，实际命名用例 28 条，超过要求的 12 条）：

```text
✔ 640 否认后独立建档默认勾选 (142.4629ms)
✔ 648 重启恢复筛选模式与白名单按键值校验 (131.3822ms)
✔ 651 位置锚点 (96.8426ms)
✔ tests\integration\waterfall\routes.test.js (269.3703ms)
✔ 643 展示来源PYD（含 B05-R6） (169.1413ms)
✔ 640 首次收录默认勾选 (105.8444ms)
✔ 642 posted_at 写入链 (175.8522ms)
✔ 646 同PID各页独立卡片 (105.5261ms)
✔ 649 勾选名单持久 (117.9653ms)
✔ 667 生产调用链 (139.6108ms)
✔ 112 筛后逻辑分页边界 (871.8758ms)
✔ 114 超大页归末页原子提交 (1012.7223ms)
✔ 115 冻结与刷新替换 (123.666ms)
✔ 4 黑名单经 ui_pref 生效（不删数据） (132.9743ms)
✔ 645 已删除态 (107.2569ms)
✔ 650 后台更新保位 (1026.4737ms)
✔ 672 普通批次更新保位（整轮重排例外随 688/M5） (122.5291ms)
✔ 666 平台内ID序（入库顺序与平台ID序相反） (116.9619ms)
✔ 4 黑名单只隐藏不删数据 (4.4122ms)
✔ 641 两谓词互不等价 (0.4002ms)
✔ 645 已删除态可辨识标签 (0.4076ms)
✔ 112 筛后分页边界（纯函数面） (1.571ms)
✔ 114 超大页归末页（确证后）与未确证如实报 (0.2826ms)
✔ 642 上传日期非created_at (1.3135ms)
✔ 647 p0p1连续与簇优先 (0.257ms)
✔ 659 补扫不置顶 (0.4773ms)
✔ 666 平台内ID序与PYD并列 (0.3358ms)
✔ 667 全局旧到新PYD稳定ID (1.3973ms)
✔ 674 不置顶 (0.3339ms)
ℹ tests 29
ℹ suites 0
ℹ pass 29
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4749.2744
```

另外运行当前 tests/unit、tests/integration 全量：

```powershell
node --import file:///D:/tmp/b05_m1_second_r1/readonly-temp.mjs --test --test-reporter=spec "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
```

```text
ℹ tests 834
ℹ suites 0
ℹ pass 833
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 14968.7765
NODE_FULL_EXIT=0
```

只读限制处理：既有 tests/unit/platform/config-boundary.test.js:50 会在仓库根创建临时目录；readonly-temp.mjs 仅把 fs.mkdtempSync 的该一个前缀重定向至 D:/tmp，所有测试断言及受审代码保持原字节。其他临时目录通过 TEMP／TMP 指向 D:/tmp。首次启动时把 Windows 路径误作为 ESM URL，加载器报错，未形成有效测试结果；改用 file:/// URL 后得到上面的有效结果。没有将该启动错误记为产品缺陷。

C2 结论：既有命名用例可复现；不以绿测代替功能判断。独立新夹具输出如下：

```text
F1 CARDS=83 PAGE=2 ITEMS=40 ANCHOR_IN_ITEMS=true
F2 LOCAL_IDS=1,2 EXPECTED_PLATFORM_IDS=100,900 ACTUAL_WORK_IDS=2,1 P_SELECTED_DATE=50
MIGRATE_RUN1=16 MIGRATE_RUN2=16 SCHEMA_UNCHANGED=true
COLS=id,work_id,source,source_pid,status,origin_url,posted_at
INDEX=idx_work_source_posted_at(posted_at)
✔ SR1 F1 independent 83 cards anchor on second page (45.9876ms)
✔ SR1 F2 reverse insertion and multiple source identity (20.0217ms)
✔ SR1 C5 migrate twice exact columns and index (18.6099ms)
REVISIT RESULT={"platform":"Y","total":1,"revisited":1,"versioned":0,"independent":0,"mergedPage":0,"pagePending":0,"results":[{"result":"revisited","workId":1,"workSourceId":1}]} RETURNED_DATE_MS=1700000100000 STORED_POSTED_AT=null
F3 PAGE_CALLS=1 DETAIL_CALLS=0 P_POSTED_AT=null
✖ SR1 new probe Y revisit must persist actual returned upload date (55.7633ms)
✔ SR1 F3 P pages fetch has no upload date (18.373ms)
ℹ tests 5
ℹ suites 0
ℹ pass 4
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 480.8842

✖ failing tests:

test at ..\..\..\tmp\b05_m1_second_r1\probes.test.mjs:56:1
✖ SR1 new probe Y revisit must persist actual returned upload date (55.7633ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + actual - expected
  
  + null
  - 1700000100000
  
      at TestContext.<anonymous> (file:///D:/tmp/b05_m1_second_r1/probes.test.mjs:66:9)
      at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
      at async Test.run (node:internal/test_runner/test:1409:7)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: null,
    expected: 1700000100000,
    operator: 'strictEqual',
    diff: 'simple'
  }
```

多来源独立探针：

```text
AVAILABLE_ROWS=[{"source":"Y","sourcePid":"22","status":"available","originUrl":"https://i.pximg.net/img-original/img/2026/01/01/00/00/00/500_p0.jpg","postedAt":100}]
SELECTED_PLATFORM=Y ACTUAL_DATE=1 ACTUAL_PLATFORM_PID=11
EXPECTED_WORK_ORDER=2,1 ACTUAL_WORK_ORDER=1,2
✖ SR1 selected source date and platform ID must belong to an available row (24.818ms)
ℹ tests 1
ℹ suites 0
ℹ pass 0
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 355.395

✖ failing tests:

test at ..\..\..\tmp\b05_m1_second_r1\source-row.test.mjs:36:1
✖ SR1 selected source date and platform ID must belong to an available row (24.818ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  
  1 !== 100
  
      at TestContext.<anonymous> (file:///D:/tmp/b05_m1_second_r1/source-row.test.mjs:49:9)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1402:25)
      at Test.start (node:internal/test_runner/test:1262:17)
      at startSubtestAfterBootstrap (node:internal/test_runner/harness:387:17) {
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: 1,
    expected: 100,
    operator: 'strictEqual',
    diff: 'simple'
  }
```

## 4. C3—C9 分组判定

### C3 单一实现：权威位置通过，功能正确性不通过 R01／R02

实际扫描：`rg -n 'posted_at|toPostedAtMs|compareWorks|PAGE_SIZE|createSnapshotStore|excludeDownloaded|onlyUndownloaded' src/server -g '*.js' -g '*.sql'`。

扫描及逐文件核读的关键原文：

```text
platform/adapters/posted-at.js:9: export function toPostedAtMs(raw, unit) {
platform/adapters/yandere.js:51: postedAt: toPostedAtMs(p.created_at, 'seconds'),
platform/adapters/danbooru.js:43: postedAt: toPostedAtMs(p.created_at, 'iso'),
platform/works/backfill.js:125: postedAt: w.postedAt ?? null,
platform/works/admission.js:49: 'INSERT INTO work_source (..., posted_at) VALUES (?, ?, ?, ?, ?, ?)',
waterfall/view.js:33: .sort((x, y) => compareWorks(x.key, y.key))
waterfall/sort-key.js:48: export function compareWorks(a, b) {
waterfall/filter.js:12: export function applyBlacklist(cards, blacklist) {
waterfall/filter.js:29: export function excludeDownloaded(card) {
waterfall/filter.js:35: export function onlyUndownloaded(card) {
waterfall/paging.js:6: export const PAGE_SIZE = 40;
waterfall/snapshot.js:9: export function createSnapshotStore({ clock = Date.now } = {}) {
```

posted_at 只有 INSERT 写点，没有再访问更新；这是 R01 的缺漏，不是第二实现。crawl/results.js 的 PAGE_SIZE=20 属 S04 独立分页规则，不是 waterfall 的第二份常量。P 的 pRecord 无 postedAt，见 backfill.js:53—65；运行证实 P 为 null，报告 :163—181 已明确 @B02／604、609 依赖，rule-table 未记整行已实现。

### C4 分层与方向：通过

逐文件解析静态 import／动态 import 相对路径并归一化，补充 rg 扫描，实际输出：

```text
IMPORT_SCAN src/server/waterfall IMPORTS=14 FORBIDDEN=[]
IMPORT_SCAN src/web IMPORTS=137 FORBIDDEN=[]
WEB_DELTA=[]
```

W/view.js:7—10 只依赖排序、过滤、快照、偏好；W/repository.js:7 只引 library/naming；W/services.js 组装领域对象；路由调用 view。未发现 waterfall→web 或 UI→server 源文件导入。主流程接线 main.js:250、318，非仅有测试夹具调用。

### C5 迁移：通过

独立内存 SQLite 真库，连续两次调用现行 db.js#migrate，逐项比较 sqlite_master 完整 schema，并核 PRAGMA table_info／index_info：

```text
MIGRATE_RUN1=16 MIGRATE_RUN2=16 SCHEMA_UNCHANGED=true
COLS=id,work_id,source,source_pid,status,origin_url,posted_at
INDEX=idx_work_source_posted_at(posted_at)
```

016_waterfall_meta.sql:7—8 恰加 nullable INTEGER 列和该单列索引，与方案 :190 一致。幂等由 db.js:54—61 的版本门成立，不声称原始 ALTER SQL 可直接重复执行。

### C6 体积与文件边界：体积通过，固定方案清单不通过 R03

全 src／tests 遍历十二种扩展名，实际输出：

```text
CODE_FILES=359 COUNT_GT20K=0
LARGEST=(19819, 'src/server/crawl/repository.js')
DELTA ADDED=22 CHANGED=9 DELETED=0
UNLISTED src/server/crawl/startup.js BYTES=1317 PLAN_LITERAL_HITS=0
UNLISTED src/server/platform/adapters/posted-at.js BYTES=1109 PLAN_LITERAL_HITS=0
UNLISTED src/server/waterfall/services.js BYTES=1292 PLAN_LITERAL_HITS=0
UNLISTED tests/integration/waterfall/_waterfall-fixture.js BYTES=4631 PLAN_LITERAL_HITS=0
```

基线 manifest 独立散列为 de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe，先核它再作路径差集，未把其他批次未提交文件算作本 M 新增。

四件确有调用方和职责，不能因此说它们是无用代码；问题是本轮明定“无方案外新增文件”、方案固定不可改。作者在 m1-report.md:187—195 披露了施工期 main.js 达 21364 B 后拆分及新增 fixture，不是隐瞒，但披露不能替代固定方案中的文件登记／预拆。N7 的单位转换定名也不等于文件清单已包含 posted-at.js。此项按 C6 整体计一个阻断，不按四个路径计四个。

### C7 四校验器：通过

本席分别执行四条命令，退出码均 0：

```text
node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B05
PASS T1 行数 — 表 153 / 计划 153
PASS T2 seq 序列 — 153 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
SKIP T6 无 fill.json
统计：（待填） 153
PASS BATCH-TABLE B05

node tools/verify-readers.mjs
判定：ZERO_READER 0 / TEST_ONLY 89 / 通过 769
PASS ZERO-READER keys=858
```

reader 守卫按属性名计读点，不证明每个分支可达，也不证明时间／ID 事实取对；不能用其 PASS 否定 R02／R04。

### C8 未越界：本席审核窗口通过，施工全窗口历史证明有限

实际 `git status --short -- artifacts/B05/construction-plan.md artifacts/B05/rule-table.md artifacts/B05/fill.json ledger`：

```text
 M ledger/README.md
 M ledger/SCHEDULE.md
?? artifacts/B05/construction-plan.md
?? artifacts/B05/rule-table.md
```

实际逐格解析：

```text
RULE_TABLE_ROWS=153 PENDING_CELLS=612 NON_PENDING=0 FILL_EXISTS=False
PROTECTED_FILES=17 CHANGED=0
GIT_STATUS_NORMALIZED_LINES_EQUAL=True
```

不能把上述脏工作区输出写成 git clean。已直接证明：方案／规则表与给定字节相同；无 B05 fill.json；四列均待填；本席开工至收工 AGENTS、全 ledger 顶层文件、方案、规则表、交活报告、整改报告及工作 CSV 共 17 件哈希不变。没有 M1 开工前全 ledger 字节快照，故仅凭 git status 不能证明整个施工窗口绝无 ledger 改动，本席没有使用一审的“既有改动”判断补齐这一历史证明。

### C9 无补丁套补丁：F1／F2 原修法结构通过，F2 完整行为仍受 R02 阻断

对五件整改文件重建旧字节，逐件匹配旧 manifest 的 sha256[:16]＋长度后，读取真正差异：

```diff
- const result = store.freeze(cards, { strict: strict ?? null });
  const anchor = store.anchorByCurrent(cards, anchorWorkId);
- return { ...result, page: anchor?.page ?? result.page, anchor };
+ const result = store.freeze(cards, { strict: strict ?? null }, anchor?.page ?? 1);
+ return { ...result, anchor };
```

snapshot.freeze:30 收 initialPage，:46 由同一个 head 返回页码与切片，未在返回处覆写 page；view.js 仅一处 compareWorks 排序，F2 直接替换比较键而非末尾二次排序；P 侧无默认上传日期，依赖登记明示 null，不用 created_at 兜底。没有发现为 F1／F2／F3 新建修补层或新迁移。R01 所需修正应回 admission 既有再访问职责，R02 应回现有排序事实选择职责。

## 5. A 组 · 整改申报对照

只把 m1-first-review-r2.md:74—85 的 I1 表作为待核申报清单，不采用其结论。前件 D:/tmp/b05-m1-after.txt 自算 sha256=6f2c93cb60a60fe4481bbc10f9e696e70c0bbbb74b8c775b04a53457c4fd1835。与本轮 manifest 作全文件差集：

```text
ADDED=0 DELETED=0 CHANGED=5
snapshot.js    eb2f154b31a220aa 3612 -> 420ce96f3dcd0b11 3890
sort-key.js    fc22a911e9b7e00e 3018 -> fa02870228c556a9 4040
view.js        6adcba90c35779a4 3337 -> e408e6653d2e31f2 3603
I/view.test.js 74e693dbe9d50b81 14322 -> e18b0c045e6a4d86 15761
U/sort-key.test.js 752fd7ca8791942b 5371 -> 57cd0b1f5e4beb95 5772
```

本席从 D:/tmp/b05m1Fix1.out 的实际 Edit／MultiEdit 参数反向恢复五件源码旧文本，五件都匹配上述前件的长度和散列前缀；未执行日志里的命令，未把作者／一审文字当作代码差异。旧副本和逐件 unified diff 均在本目录 pre-fix/ 与 *_*.diff。

| 申报 | 自核实物 | 结论 |
|---|---|---|
| F1 freeze 初始页＋删除 page 覆写 | snapshot 2 个差异块、view 锚点编排块；83 卡独立探针绿 | 申报成立，F1 闭合 |
| F2 sourcePid 键及数值比较 | sort-key 3 块、view 键对象；反向入库探针绿 | 申报成立，原“本地 ID”根因修复；多来源行为仍有 R02 |
| 两份测试调整 | I/view 增 items 断言及反向入库；U/sort-key 键面改为 sourcePid | 申报成立，无第六件源码变化 |
| 顺修 O2 黑名单键常量 | view import 和 currentBlacklist 改用 WATERFALL_BLACKLIST | 申报成立 |
| F3 只改报告 §5 为 @B02 604/609 | 报告由 19601→20772 B；反向恢复 diff 仅 §5；P 探针确为 null | 申报成立，P 侧已如实登记，不将其当代码已补全 |
| 新证据四件 | red 5775 B；green 1638 B；f3-probe 148 B；full-node 99892 B，均存在 | 实物存在；本席功能结论仍取自行运行证据 |

A 结论：源码申报与实际五件差异一致；这不抵消本次首次全量新发现的 R01—R04，也不把 F2 的一般情形通过扩成全部多来源情形通过。

## 6. 阻断项与最小修改方向

### R01 · 既有来源记录收不到已成功取得的真实上传日期

证据：platform/works/admission.js:46—53 只在 INSERT 时写 posted_at；:111 查得 existing 后，:134—152 的 revisited／versioned 分支没有日期写入。独立假 Y 站点→真实 adapter→recordFetcher→backfill→admission 探针返回 revisited=1，来源已返回 1700000100000，库中仍 null。已有库在 016 加列后就会存在这种行；正常再次取数仍不能使它获得日期。这是 Y/D 本批承诺的缺漏，不属于已登记的 P 侧 @B02 缺口。

最小方向：在现有 admission 事务内处理 existing 时，用实际取得且非 null 的 postedAt 更新同一 work_source，覆盖 revisited／versioned／pagesPending 的共同入口；没有日期的响应保留既有值。不要另开写者、默认日期或后置迁移。

```diff
--- a/src/server/platform/works/admission.js
+++ b/src/server/platform/works/admission.js
@@ -109,6 +109,11 @@
   function admitSourceRecord(record, { now } = {}) {
     return withTransaction(db, () => {
       const existing = findWorkSource(record.source, record.sourcePid);
+      if (existing && record.postedAt != null) {
+        db.prepare('UPDATE work_source SET posted_at = ? WHERE id = ?').run(
+          record.postedAt, existing.id,
+        );
+      }
 
       // 页事实待定（r6 R3-B03）：取页失败的记录不参与版本比较、不插版本行、不计 versioned——
       // 「没取到」不是「取到 0 页」，更不是「内容变化」。既有登记事实（work 在册）保留。
```

补有日期再访问、版本变化、无日期不清空三种生产链断言；本报告给的补丁是建议，未修改或声称已验证修后候选。

### R02 · 展示平台与日期／平台 ID 的来源行脱节

sort-key.js:9 的 displaySourceOf 用 `some(status !== 'unavailable_confirmed')` 选平台，:17 和 :25 随后用不带有效性条件的 `find(source === displaySource)` 另取首行。同一作品可经真实 P 回链归同拥有多个 Y 帖；既有 availability.confirmSourceDeletion 使旧 Y 行失效后，后一个 Y 行仍可用。独立夹具不用伪造准入／失效规则：P500、Y11、Y22 通过 admission 建立同一 work，再通过现有确认删除入口置 P500、Y11 失效，另建 Y30 作比较对象。结果日期／ID 仍取 Y11，排序颠倒。

最小方向：同一“已选平台下可用来源行”选择只定义一次，日期和平台 ID 都消费它。无须第二次排序、无须新公开接口。

```diff
--- a/src/server/waterfall/sort-key.js
+++ b/src/server/waterfall/sort-key.js
@@ -12,12 +12,16 @@
   );
 }
 
+function selectedRowOf(sources, displaySource) {
+  return sources.find((row) => row.source === displaySource && row.status !== 'unavailable_confirmed');
+}
+
 // 上传日期（GM-018 seq 642）：只取展示来源那一条 work_source 的 posted_at（原站实际上传日期，
 // 016 新事实，与 created_at 是两个不同事实）；缺失返回 null，绝不回退 created_at／本地时间。
 export function postedAtOf(sources, displaySource) {
   if (displaySource == null) return null;
-  return sources.find((row) => row.source === displaySource)?.postedAt ?? null;
+  return selectedRowOf(sources, displaySource)?.postedAt ?? null;
 }
 
 // 并列打破键（GM-199 seq 666）：展示来源那条 work_source 的平台作品 ID（source_pid）。
@@ -23,8 +27,8 @@
 // 键取展示来源那一条（展示来源唯一，口径唯一）。展示来源缺失返回 null（已由来源秩排尾）。
 export function sourcePidOf(sources, displaySource) {
   if (displaySource == null) return null;
-  return sources.find((row) => row.source === displaySource)?.sourcePid ?? null;
+  return selectedRowOf(sources, displaySource)?.sourcePid ?? null;
 }
 
 // 来源秩消费 priority.orderFor('image')（§4 source_priority 只读；不复制顺序常量）。
```

该最小建议只关闭已复现的失效行取值缺陷；修后须保留跨平台、反向入库及同平台多来源断言。

### R03 · 四个新增路径在固定方案文件清单外

C6 给出的四件路径在方案全文均无命中，实际新增且有职责。作者报告披露了拆分，故本席不称漏报；但本轮明确固定方案“不许改”与“无方案外新增文件”，作者报告不能自行扩充清单。报告 :187—192 还明说 main.js 先达 21364 B 再施工期拆分，不符合 AGENTS.md §6“方案阶段就要按功能预拆”。

最小处理：提交能落在已批准职责边界内且全部 ≤20000 B 的候选；若必须保留这些职责文件，需另经内容层方案范围变更审查，明确四件路径、预算和组合根预拆，不能仅改交活报告声称清单一致。本轮固定方案本席没有改动；不建议为了消除四个文件名而压缩、复制日期转换或把职责塞进不相干文件。此项不是措辞矛盾，也不是四个独立阻断。

### R04 · 对上层已保证的键继续放不可达校验

实际全 src 调用扫描只有 task-routes.js:64 调 validatePrefValue。它之前 :56 已执行 checkKey，:23 排除所有未知键，:59—62 又先处理 task_split_ratio。因此 prefs.js:68—69 的 default/pref_not_found 在现有生产调用链不可达；另 :60 Object.entries 保证 action 是字符串，:61 的 typeof action 检查恒假。二者同属最高要求第 4 项的冗余／不可达校验，合计一个阻断。

最小修改保留边界 checkKey 和真实值校验，移除重复保证，不为未来新增键预建回退：

```diff
--- a/src/server/waterfall/prefs.js
+++ b/src/server/waterfall/prefs.js
@@ -58,15 +58,13 @@
         throw invalid('invalid_pref_value');
       }
       for (const [action, keyToken] of Object.entries(value)) {
-        if (typeof action !== 'string' || action.trim() === '') throw invalid('invalid_pref_value');
+        if (action.trim() === '') throw invalid('invalid_pref_value');
         if (typeof keyToken !== 'string' || !/^[A-Za-z0-9]+(\+[A-Za-z0-9]+)*$/.test(keyToken)) {
           throw invalid('invalid_pref_value');
         }
       }
       return JSON.stringify(value);
     }
-    default:
-      throw invalid('pref_not_found');
   }
 }
 
```

未知 key 仍由既有路由边界返回 404；应保留原有端点未知 key 测试，不给内部不可达分支补假调用方。

## 7. 观察项（不计入 4）

- O1：m1-report.md:30 仍称 P 缺口“偏差，非待依赖”，evidence/receipts.md:25—27 同样留旧定性；与报告 :163—181 的明确改判矛盾。实际 rule-table 153 行全待填、无 fill.json，故没有据此判“642 已整行入账”。应统一文字及登记指针，不能据旧段撤销已经明确的 @B02 604/609 归属。
- O2：交活／整改报告的 924／925 总数，本席没有当作自行跑出的数字。按当前 package.json:13 所列 tests/unit、tests/integration 两个 glob，本席跑出 834／833／0 fail／1 skipped。命令范围需要随证据注明；未宣称复现 925 的自动发现范围，也不据总数差异单独计产品缺漏。
- O3：`647 p0p1连续与簇优先` 的现有断言仅覆盖页序，测试注释明确簇段 M5；651 存储测试也不能替代浏览器附近恢复。表中已经据实际断言分段认定，后续不得以现有绿测标题代替 UI／相似簇交付证据。

## 8. 五项最高要求逐项认定

| 最高要求 | 本席认定 | 自核根据 |
|---|---|---|
| 1 功能完整 | 不满足 | 39 行逐条核过；R01 真实日期已取得却不落既有记录，R02 失效来源行污染时间／ID，两个独立红探针。其余 UI 义务如实列后续，未要求提前终局勾表 |
| 2 模块化 | 分层与最终体积通过；预拆／固定范围条件未满足 | 无跨 UI 反向 import；359 代码文件无超限；R03 四个清单外路径及报告自述先超后拆，不能写为本轮完整满足 |
| 3 禁止补丁套补丁 | 本轮所见实现方式通过 | 唯一比较器／分页／冻结／admission 写职责；F1 从 head 同源返回，F2 改键而非二次排序，F3 不伪造默认日期；最小整改应落回这些既有职责 |
| 4 禁止给不存在的东西加判定 | 不满足 | R04 checkKey 已保证键域仍放 default；Object.entries 已保证字符串仍重复校验。reader PASS 不证明这些分支可达 |
| 5 修改空间、单一事实 | 不满足 | R02 同一个展示来源事实被拆成平台有效性判定与两次不带有效性条件的行查找，现已产生事实脱节；应由单一来源行选择供日期／ID 消费 |

## 9. 本席没验证到的

1. 没有验收后续 M2/M3 的真实浏览器 UI、F5／滚动位置、角标即时更新、虚拟 DOM、样式基线截图；没有以服务器字段替代这些实现。
2. P 侧真实上传日期仍未取得；本席已验证当前 P pages 链无详情调用且落 null，依赖指向 @B02 604/609，不宣称代码已补齐。
3. 假站点真 HTTP 验证 Y/D 链；未连接生产平台、账号或生产数据库。Windows Explorer 的真实窗口行为未操作，现有路由用例只验证注入 spawn 参数。
4. B06 正式下载与封面存储、M5 簇重排／DPY 均未代验。
5. 没有 M1 施工前全 ledger／CSV 字节快照，不能从当前脏 git status 倒推出整个施工窗口零账目变化；本席审核窗口 17 件受保护文件则已逐哈希证明零变化。
6. 建议 diff 仅用于定位最小改法，未应用到仓库、未声称修后测试通过。仓库在本席开工／收工候选完全一致，临时文件均在 D:/tmp。

SECOND_REVIEW: FAIL/4