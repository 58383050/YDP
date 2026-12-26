# 通知栏画师名称排查与修复

2026-12-13 22:00（北京时间），工作树基线 e1d8c63。范围为通知读面和显示，未部署、未重启进程、未修改生产库。未改动已有账目和其他工作树变更。

## 实机取证

- netstat -ano -p tcp 显示 127.0.0.1:3001 LISTENING 34280，Get-Process 确认 node，启动时间 21:50:43。CIM 查询命令行被拒，未推定运行中代码版本。
- 首次 GET /api/notifications 返回 16 张 B04 和 7 张 A04。B04:32:crawl 的 target 是 crawl-failure，taskId 71，卡内没有名称。A04:296 的 preview 已有 artistId 178、artistName educk，GET /api/notifications/binding-candidates/296 也返回 178、educk。
- 第二次 GET 时任务仍在变化。以卡片键中的 B04 画师 ID 和 A04 预览的 artistId 关联 .data/r275.db。Node DatabaseSync 使用 readOnly:true。逐人查询 artist_name(kind='current')、artist_folder.rel_path 和 local_file(present=1) 的样本。18 张 B04 中 16 位有同名目录及在库文件，例 #608 oyuwari、#600 oni-noboru。#918、#919 无 current、目录或在库文件，artist.source_names 有 Y 记录，账号名分别为 haori_io、sarena。7 张 A04 对应 4 位画师，7 条均有现名、同名目录及文件样本，含 #178 educk、#415 kurochomo。新解析函数只读回放这 22 位均有名。
- 22:00 再用新代码直接装配 createNotificationWiring，在同库只读连接加 PRAGMA query_only=ON 和读事务，结束 ROLLBACK。使用真实身份、抓取、候选仓储，排除无关审核与账号故障输入，调用 feed、候选详情 handler 和 subjectOf。B04 24/24 有名，示例 sage_joh · crawl、ruzhai · crawl。A04 7/7 有名，预览与详情相符 7/7，示例 educk · 候选 #296。此为新代码读库验证，线上 HTTP 仍是原进程。本次未执行浏览器端部署或全仓测试。

## 根因与处理

B04 和 A15 原来只从键拆出编号，A04 文案只读候选编号，A01 也固定拼编号。A04 预览原来在 candidate-reads.js 单独连接 current，详情与待归档清单由 notifications/routes.js:44、80 调用注入的 currentName，两处均缺来源名与目录回退。BindingCandidateDialog.vue:6、54 先用预览再用详情，任一缺名都会影响展示。

- 1043、1045、1046、1048、1053 共用 identity/names.js:20 的展示取名。优先 current，再以已有来源记录和历史绑定的非空显示名按 resolveStandardName 取 YWiki、配置中的名称序（默认 Y>D>P）。未确认的候选账号不参与目标取名。
- [选择] 身份来源无结果时取图库仓储 getFolder 的当前映射，未选从任意 local_file 路径推断，避免旧子目录、缺文件或目录更名导致误判。完整画师面板取已有目录路径的末级名称，名称筛选不新增目录查询。无可用名称时保留真实编号。
- src/server/wiring/notification-domain.js:25、52–76 统一预览、详情、归档清单与失败卡读值，仅本次聚合内按画师去重。notifications/cards.js 只在 B04/A15 传递所属画师 ID，不改变键、分组、计数或任务目标。src/web/shell/notification-text.js:9–22 让 A01 取面板名，B04/A15 保留错误类型或平台，A04 保留候选编号以区分同一人的多条关联。NotificationUnit.vue 的单卡和展开行使用同一文案函数。

## 可复跑证据

先补测试，原实现 4 fail，实得 null、画师 #9 · fetch、画师 #1 · P、画师 #1。修复后同一命令 12 tests / 12 pass / 0 fail。

~~~powershell
node --test tests/integration/notifications/1046-artist-display.test.mjs tests/integration/notifications/1048-crawl-failure-provider.test.js tests/integration/notifications/1053-dpy-and-candidate-providers.test.js tests/unit/web/1043-similarity-entry.test.js
~~~

1046-artist-display 覆盖无名、仅目录、目录改名、预览与详情的 Vue 渲染、分组行、绑定显示名、P/Y/YWiki 及现用名优先级，并断言未写回 current。1048 验证任务目标不变，1053 验证平台保留，1043 验证相似度卡。1045 沿用 1045-pending-archive-entry 与 1046-binding-candidate-view 验证归档清单。

扩大回归 645 tests / 645 pass / 0 fail / 0 skipped。

~~~powershell
$files=Get-ChildItem tests/unit/notifications,tests/integration/notifications,tests/unit/web,tests/unit/identity,tests/integration/identity -File -Filter '*.test.*' | ForEach-Object FullName; $files+=Get-ChildItem tests -Recurse -File -Filter '*panel*.test.*' | ForEach-Object FullName; node --test --test-concurrency=4 @files
~~~

改动前后需求包均 PASS_PACKAGE_CHECKS_ONLY。四校验器末行依次为 PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B08、PASS ZERO-READER keys=2180。git diff --check -- src tests 无输出。按钩子扩展名 CODE_COUNT=0，未筛选扩展名时另有既存 PNG 101 件、JSON 2 件超过 20000 B。

~~~powershell
python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip | Select-Object -Last 2
node tools/verify-batch-plan.mjs | Select-Object -Last 1
node tools/verify-schedule.mjs | Select-Object -Last 1
node tools/verify-batch-table.mjs B08 | Select-Object -Last 1
node tools/verify-readers.mjs | Select-Object -Last 1
"CODE_COUNT="+@(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }).Count
~~~

node tools/export-contract.mjs --seqs 1043,1045,1046,1048,1053 --out <临时文件> 生成归属快照，modules=533 seq=384/5 missing=0 state=33，SHA256 865EDE3A350B0879700D642AA5EEC79D5765B1FD507BFE6BF03B75F9DCA70116。

## 第 2—5 项自证

2. 模块化。身份域决定展示名，图库仓储提供目录，组合根装配，卡片聚合保持纯函数，Vue 只呈现。无新增继承、跨模块内部字段访问或模块级可变状态，代码文件均未超限。
3. 禁止补丁套补丁。移除面板私有取名逻辑和候选预览独立的 current 联表，复用既有名称序与目录读面，无迁移、覆写或回填。
4. 不给不存在的事物加判定。新增展示函数由面板和通知实际调用。实机已有缺 current 和目录的对象，临时库验证全缺情况。没有为未确认账号虚构绑定。
5. 修改空间。名称优先级由 resolveStandardName 和名称配置维护，预览、详情共用同一注入函数。显示名变化不改通知标识、处理目标与决策接口。
