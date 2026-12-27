# B03 seq 25 与退出 seq 109 实机修复

2026-12-13，基线 5b6121e，Node v24.21.0，工作目录 D:\program files\tools\codeg-YDP。未提交。核对了启动R275.bat 的构建、子进程和 IPC 链路。实测直接使用 node src/server/main.js 及带 IPC 的 fork('src/server/main.js')，Chrome 访问子进程返回的 http://127.0.0.1:3001/，沿用现有 dist/web，未双击批处理或重建前端。未覆盖数据目录、图库、站点或端口。真实库 .data/r275.db，图库 D:\1an。未手工更新任何候选或绑定。

## 真实库与启动证据

查询 SELECT status,platform,count(*),count(distinct artist_id) FROM binding_candidate GROUP BY status,platform。修前 pending Y 159 条、158 人，confirmed Y 253、D 19。artist.status=pending_identity 共 445 人，和候选数口径不同。以 parseFileWork 和 localWorks 读取 158 人，156 人仅有 P 作品，其中 153 人至少三件，3 人两件。另 2 人有 P 和 Y。修前日志如下。

    library startup scan checking presence 24351
    library startup scan verifying pending samples 158
    startup identity discovery started pending=158
    library startup scan remaining originals 24347

启动触发正常。原 directArtists 按候选目标 Y 过滤本地来源，优先阶段只核了 4 件。156 人要等全库核实才可能查回链，且重启仍取同一对样本。#7 同时有两条 pending。对真实 Y 客户端调用 resolveIdentifyInput，经现有辅助出口查询，1136180 返回 ok [2sham, haori_io]，1073414、1078988 均为 ok [2sham]。原取样只到第二件，候选集合有两个 UID，旧的 active.every 也拦住共同署名。

- src/server/identity/startup-samples.js:18–66 先分辨实际来源。本站待办优先，P-only 的 Y 回链在同一优先阶段随后核实。跨站待办或同站多候选补取一件，P 本站样本另保留原范围。src/server/identity/startup-discovery.js:282、327、364–366 共用现有回链读取和完整仲裁。首次实跑剩余原件 23881，即优先核了 470 件。
- [选择] 多取一件以容纳一次缺回链或一次共同署名，避免启动时逐人穷举全部原图。src/server/identity/startup-discovery.js:28–53 仅当两件不同内容的独署强证据指向同一 UID、所有本轮作品均包含它、其余待办证据逐件匹配共同署名时才排除该歧义。替代方案是全部交人工，无法处理本次 #7。保留所有权、已解绑、否认和重试保护，未代用户否认共同作者。
- 首次 Chrome 会话内 159 → 157 → 156，confirmed 272 → 275。真实 account 查询 #4 Y 48129、#6 Y 51844、#7 Y 37633 均为 auto。#7 的候选 3 confirmed，候选 4 haori_io pending，artist_fetch_scope 1 行。再次启动日志 pending=156、remaining originals 23888。最终 156 条待确认，未跑完整个外站队列，不能断言它们全部可自动绑定。

## 退出阻塞和实测

空载 curl.exe -X POST http://127.0.0.1:3001/api/exit 返回 200 {"ok":true}，0.006176 秒，进程码 0。Chrome 加载真实主页，点击 topbar-exit 和 exit-confirm 后等待 10 秒仍未退出，同时 GET / 超时 3.007008 秒。延长观察后退出可完成。Node CPU Profiler 的 listByWork → sourcesOf → viewCards → cardsOf 在排序和相似计算入口分别采到 14782、7409 个命中。真实 work_source 当时 49912 行，EXPLAIN QUERY PLAN SELECT * FROM work_source WHERE work_id=7 ORDER BY id 输出 SCAN work_source。同步逐卡扫描阻塞 HTTP 事件循环。

src/server/db/migrations/039_work_source_lookup.sql:2 为 work_id 增加索引，沿用行号顺序。无数据回写、无强杀、未放宽排空条件。原配置 D:\1an_backup 写快照报 EPERM，启动在迁移前停止。[选择] 调用项目 snapshotBeforeMigration 保存到已有 .data/library_backup/20261213-050917-893-migration.sqlite，57655296 B，版本 38，quick_check ok，随后调用项目 migrate(db) 至 39。没有修改配置或跳过快照。原外部备份目录的写权限在本会话仍受限。主库 quick_check ok。新计划为 SEARCH work_source USING INDEX idx_work_source_work (work_id=?)。

Chrome 从第一下点击至确认响应，按启动后等待时长列出。每次只有 SSE 仍在途，均收到 HTTP 200 {"ok":true}，子进程 exit [0, null]。

| 等待 | PID | 响应耗时 |
|---|---|---|
| 55 秒 | 10756 | 110 ms |
| 3 秒 | 45292 | 98 ms |
| 65 秒，最终代码 | 46608 | 106 ms |

最后 curl.exe --max-time 3 http://127.0.0.1:3001/ 返回 (7) Could not connect to server，未留后台服务。

## 红绿证据和范围

新增 tests/integration/identity/25-real-pending-shapes.test.mjs 和 tests/integration/server/109-waterfall-exit.test.mjs。修前合计 4 项，3 fail、1 pass。P-only 实际 []、#7 实际 pending、计划 SCAN work_source，独立冲突保护通过。修正夹具文件名与目录名一致后，使用 node:module registerHooks 从当前 HEAD 读取两个未改的启动模块重放最终身份用例，仍为 2 fail、1 pass。查询计划测试由 createAvailability.listByWork 提供实际 SQL。

    node --test --test-concurrency=2 "tests/integration/identity/*.test.mjs" tests/integration/server/109-waterfall-exit.test.mjs tests/integration/server/lifecycle.test.js tests/integration/backup/782-exit-drain.test.js tests/unit/web/exit-flow.test.js tests/unit/web/1105-exit-confirm.test.mjs
    tests 117 / pass 117 / fail 0 / cancelled 0 / skipped 0 / duration_ms 27434.4783

需求包 PASS_PACKAGE_CHECKS_ONLY，verify-batch-plan PASS V1–V7，verify-schedule PASS SCHEDULE（55 项 / 1120 条 / 后发 19），verify-batch-table B03 PASS，verify-readers PASS ZERO-READER keys=2153。git diff --check 无输出。未跑全仓测试。

    $large = Get-ChildItem src,tests -Recurse -File | Where-Object Length -gt 20000
    @($large | Where-Object Extension -Match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$').Count
    CODE_COUNT=0

不筛扩展名共 103 件，101 PNG 和两份既有字典 pinyin-table.json、tag-cn.json。修改后 startup-discovery.js 19655 B、startup-samples.js 2879 B。

## 结构自查与生成快照摘录

2. 样本选择归 startup-samples，署名仲裁归 startup-discovery，索引归数据库。沿用导出接口，无新增继承或模块可变状态。
3. 沿用 yandeBacklinks、reconcileSource、autoAssociate 及原退出路径。索引只改变查询成本，没有新增数据修复分支。
4. 新样本字段由 Y 回链路径读取，独立冲突反例覆盖保留人工判断的路径。
5. 取样数量在样本模块维护，共署解释只在仲裁点执行，查询继续使用原 SQL。

tools/export-contract.mjs --seqs 25,109 生成 modules=524 missing=0 state=33。下列为本轮范围摘录。

~~~json
{
    "seqMissing":  [

                   ],
    "seqTests":  {
                     "25":  [
                                "tests/integration/identity/25-independent-backlinks.test.mjs",
                                "tests/integration/identity/25-local-work-name-consensus.test.mjs",
                                "tests/integration/identity/25-pending-restart.test.mjs",
                                "tests/integration/identity/25-real-pending-shapes.test.mjs",
                                "tests/integration/identity/25-real-startup.test.mjs",
                                "tests/integration/identity/25-startup-jobs-pending.test.mjs",
                                "tests/integration/notifications/25-candidate-preview.test.mjs"
                            ],
                     "109":  [
                                 "tests/integration/server/109-waterfall-exit.test.mjs"
                             ]
                 },
    "modules":  [
                    {
                        "path":  "src/server/identity/startup-discovery.js",
                        "exports":  [
                                        "discoverPendingIdentities"
                                    ],
                        "imports":  [
                                        {
                                            "spec":  "./startup-samples.js",
                                            "to":  "src/server/identity/startup-samples.js",
                                            "line":  1
                                        },
                                        {
                                            "spec":  "./binding.js",
                                            "to":  "src/server/identity/binding.js",
                                            "line":  2
                                        },
                                        {
                                            "spec":  "./cross-source-evidence.js",
                                            "to":  "src/server/identity/cross-source-evidence.js",
                                            "line":  3
                                        },
                                        {
                                            "spec":  "./artist-links.js",
                                            "to":  "src/server/identity/artist-links.js",
                                            "line":  4
                                        }
                                    ],
                        "stateHolders":  [

                                         ],
                        "bytes":  19655
                    },
                    {
                        "path":  "src/server/identity/startup-samples.js",
                        "exports":  [
                                        "localWorks",
                                        "directArtists"
                                    ],
                        "imports":  [
                                        {
                                            "spec":  "../library/naming.js",
                                            "to":  "src/server/library/naming.js",
                                            "line":  2
                                        }
                                    ],
                        "stateHolders":  [

                                         ],
                        "bytes":  2879
                    }
                ]
}
~~~
