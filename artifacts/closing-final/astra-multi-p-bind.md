# 同平台多账号自动绑定与侧栏编号

基线 d06a707，2026-12-13。修复按 UID 独立裁决，保留单一候选原有强证据路径、人工否认、解绑、跨画师归属和重试保护。未部署，未回填生产数据。

## 原件与现场

- 02/GM_F01.json 的 GM-130（seq 551）允许同一画师绑定同平台多个真实账号并统一管理抓取。GM-003、004、074（seq 539、540、548）规定强证据自动关联、弱证据人工确认。G_CURRENT_EFFECTIVE_CLEAN.json:770 起 G-CAND-126（119、1004）规定同平台多个已确认独立账号用稳定编号、各有真实链接，单账号保留原字母。
- 检索 09 下 D001—D018，未找到将“同平台多账号每 UID ≥2”写作独立数字门槛的条款。D001 的 Pixiv 作品数针对本轮详情统计。本次直接采用用户当前裁定，每个候选至少两件独立作品即可自动关联，其他账号单独待确认。
- 当前 .data/r275.db 只以 DatabaseSync(readOnly:true) 和 PRAGMA query_only=ON 查询。919 仅 Y/41950/manual，present 本地文件 0，crawl_work 0，binding_candidate 0。P 9368614、75736365 在 account 和 binding_candidate 均无记录。既有 astra-sarena-check.md:16–17 记录了两个主页和一条作品回链，无法证明现场两个账号各有两件独立作品，亦未复现这两条生产待办。下列复现使用临时库和本地模拟站点，未启动或重启生产实例。
- 基线 startup-discovery.js:86、92 要求整个平台只有一个候选，:111 要求所有活跃待办指向它，:226 跳过已有任一绑定的平台。于是两组各两件也会全部入队，先绑定一个后又会跳过另一个。侧栏只读取绑定表，待办不会生成按钮。

## 实现与可运行证据

| seq | 实现与验证 |
|---|---|
| 551、539、540、548 | src/server/identity/startup-arbitration.js:45–132 逐 UID 汇集当轮独立证据，沿 binding.js 的 autoAssociate / queueCandidate 写入。tests/integration/identity/551-multi-account.test.mjs:24、46 验证两个真实形状的 UID 各自从 pending 转 confirmed、重复内容不足两件留待确认、另一账号补足后能继续绑定。binding.test.js:65、94、159 覆盖原强弱分流。 |
| 1098 | startup-discovery.js:69、95、106–126、255–280 整合画师页与作品回链并补取样本。cross-source-evidence.js:59、74、110 按内容键和目标 PID 去重，主页不计件。1098-artist-links.test.mjs:254、270 验证 Wiki 作品链接与本地回链同 PID 不重复计数、两个主页与四件本地作品首次发现即绑定。1098-c28-link-arbitration.test.mjs:68、1098-cross-source-discovery.test.mjs:79 改按达标账号自动绑定、弱账号独立待确认断言。 |
| 25、551 | 25-startup-throughput.test.mjs:33 保留请求数与排队次序断言，第三件属于另一 UID 不阻塞前两件。551-multi-account.test.mjs:59、80 验证反查及已读取的 Y 作品不会在平台累计两件时漏掉第二账号。 |
| 119、1004 | identity/repository.js:200–201 按账号记录 ID 排序，artist-panel/query.js:16、69 优先使用核实的主页，自动绑定的数字 P UID 通过已有平台函数生成导航地址。src/web/artist-panel/SourceButtons.vue:89、147 继续使用 sourceLabels。551 用例断言两条独立 /users/ 地址，tests/e2e/artist-panel/panel-shell.spec.js:36、61 验证 P1、P2、Y 顺序。 |

[选择] 仅在发现多个 UID 或有待办需要复核时扩展本地初样，保留普通单账号取样和反查图片上传范围，避免所有画师无条件全库出网。编号沿用账号入库顺序，不按 UID 大小重排。没有多账号线索、初样恰好只有一个作者时，未抽到的作品不会主动触发扩样。

## 红绿验证

- 用例先行。最初 551 的 Y 回链、本地 P、重复内容三例在基线均得到 actual: []。加入侧栏断言后两条主页均为 null。首次发现双主页的用例在补取样本前只绑定 610。各项修复后均复测。
- Chrome 使用独立临时数据、图库、截图和输出目录运行 panel-shell.spec.js -g "119/1004" --workers=1，1 passed，测试本身 1.4 秒。Playwright 回收测试服务卡住，核对测试端口 15199 与进程号后结束该临时服务，生产服务未操作。
- 最终工作树在测试进程内清空 HTTP_PROXY、HTTPS_PROXY，R275_DATA_DIR、R275_LIBRARY_ROOT 指向临时目录。运行 node --test --test-concurrency=3 "tests/integration/identity/*.test.*" "tests/integration/artist-panel/*.test.*" "tests/unit/identity/*.test.*"，245 tests / 245 pass / 0 fail。
- 全仓初跑继承系统代理，831、835 等模拟请求绕过 MockAgent。该次串行初跑在无代理复跑完成后停止，不计为通过。清空两个代理变量后单跑 831-member-php-p-api-verification.test.mjs 为 7/7。施工中全仓复跑 node --test --test-concurrency=4 为 3377 tests / 3375 pass / 1 fail / 1 skipped。两轮的 80-desktop-entry-jxl.test.mjs 在 Windows 子进程回收处等待，按 /api/health 的 db_corrupt 和独立 r275-jxl-npm-* 临时路径核实后，结束对应的临时恢复服务。后续补充用例和取样、侧栏调整以最终 245 条为准。
- **全仓未全绿**。node --test tests/unit/b11/1080-no-title-sync.test.mjs 单独复现 1 fail。第 34 行扫描整个适配器目录的 title 单词。git grep -n -w title HEAD -- src/server/platform/adapters 仅命中 yandere.js:207 的 target.searchParams.get('title') === name，校验画师 Wiki 重定向，不读取作品标题。该目录与 B11 测试相对 HEAD 均无改动，留给 B11 核查测试边界。
- 改前、改后 python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip 均为 PASS_PACKAGE_CHECKS_ONLY。node tools/verify-batch-plan.mjs、verify-schedule.mjs、verify-batch-table.mjs B03、verify-readers.mjs 的末行依次为 PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2165。按钩子代码扩展名扫描 src、tests，CODE_COUNT=0。无扩展名过滤会另计 101 个 PNG、2 个 JSON，改前已存在。git diff --check -- src tests 无输出。
- node tools/export-contract.mjs --seqs 25,551,1098 --out "$env:TEMP/r275-multi-p-$PID.json" 生成临时快照，modules=528、missing=0、state=33。扩展到复用规则时，119、1004 的浏览器文件和 539、548 的 binding.test.js 没有数字文件名前缀，快照会报四处缺失，具体用例见上表。

## 第 2—5 项自证

2. 模块化。发现模块负责读样本和调度，startup-arbitration.js 从原发现模块拆出唯一的来源仲裁，跨站模块提供独立作品计数，绑定域负责写入，面板仅派生导航。新 Map、Set 均为本次调用局部变量，无新增继承或模块级可变状态。两个启动模块分别 13142、7209 字节。
3. 无补丁链。原平台唯一候选拦截已从多账号路径移除，同一事务内逐 UID 调用已有写入口，未加迁移、重绑脚本或 UI 假账号。
4. 无空判定。新增仲裁入口由发现事务调用，独立计数供仲裁和反查取样共用。重复内容、重复目标、仅有主页、达标后重查分别有用例，未按姓名猜测归属。
5. 修改空间。取样与写入分离，证据去重沿用独立作品计数，主页地址由平台函数生成，编号仍只由 sourceLabels 计算。无 P1/P2 持久化字段，无特定画师或 UID 分支。
