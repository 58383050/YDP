B11_M1_RED: PASS

# B11 M1 红单取证（10 seq）

- 义务来源：`ledger/BATCH_PLAN.csv` B11 前十行；`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 十条 `rule` 全文（含 `choice=B`／`topic` 空段）。
- 绿态分诊（派单 §2）：仓库原有 `tests/` 无对应 seq 前缀／B11 文件，零散邻近断言不构成这 10 条的完整义务覆盖；本轮新建 11 条具名用例后逐条实测为绿。绿因是「新增用例已覆盖现有缺席实现」，不是「用例没写对」——初稿两处测试自身解析/词族误报已修正并复跑稳定，最终用例均按原件断言、未迁就现状。
- 结论：十条义务均已有可运行用例形成权威缺席证据面，状态按派单写 `已覆盖`；本单不伪造功能缺失红态，也不把零散邻近断言冒充原有覆盖。绿单可直接以本组用例回填实现位置，不新增重复用例。
- 开工指纹：`FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`。

## 逐 seq 对照表

| seq | id | 义务段要点（原文摘录） | 用例文件 | 断言点 | 实测末行 | 状态（红／已覆盖／未覆盖） |
|---:|---|---|---|---|---|---|
| 7 | G-CAND-07 | 「新版不提供主动将图片作品加入来源网站（Yande.re、Danbooru 等）登录账户收藏夹的功能，也不自动向原站发送收藏/点赞/投票写入操作。」；「只撤销…不改变本地单张图片下载、画师与作品管理、原图路径保护或已锁定的外部原站直达链接。」 | `tests/unit/b11/7-exclusion-surfaces.test.mjs` | `B11-seq7 无源站收藏写入且保留本地下载与外链`：写语义路由 0；三适配器只读 `fetch*`；`httpGet` 无 `method`；六外链导出与重下端点仍在 | `# tests 8 / # pass 8 / # fail 0` | 已覆盖 |
| 8 | G-CAND-08 | 「新版不提供作为独立用户浏览功能的来源网站全站热门作品入口…」；「新版不提供…作品池（Pool）列表/作品池详情与池内图片浏览入口。」；「不把来源站热门/作品池另作后台自动抓取来源。」 | `tests/unit/b11/7-exclusion-surfaces.test.mjs` | `B11-seq8 无热门榜/作品池浏览入口且保留瀑布流外链`：路由族 0；`MAIN_SOURCE_KEYS=['Y','P','D']`；五适配器族 0；顶栏七项/四页签/卡片/外链保留 | `# tests 8 / # pass 8 / # fail 0` | 已覆盖 |
| 16 | G-CAND-21 | 「不新增专门的图库数量/规模统计功能，不新增统计已入库作品总数、按图源作品数量、按画师作品数量的独立汇总入口；保留旧版原有抓取任务进度、状态、必要运行计数及错误诊断…」 | `tests/unit/b11/7-exclusion-surfaces.test.mjs`、`tests/integration/b11/16-schema-and-upgrade.test.mjs` | `B11-seq16 无图库规模统计入口且保留抓取计数`；`B11-seq16 真库 schema 无规模统计列，S04 只承载本轮口径`：禁路由族 0；KPI 三项；库列无规模统计；任务/成果端点与 `counters.js` 保留 | 两文件分别 `# pass 8 / # fail 0`、`# pass 3 / # fail 0` | 已覆盖 |
| 28 | G-CAND-33 | 「不新增所有任务完成后自动让 Windows 休眠；S12 安全退出与Q316-A失败持续重试不变。」 | `tests/unit/b11/7-exclusion-surfaces.test.mjs` | `B11-seq28 无任务完成自动休眠且保留安全退出`：源码与 scripts 电源符号 0；`LIMITS` 无电源键；`/api/exit` 保留 | `# tests 8 / # pass 8 / # fail 0` | 已覆盖 |
| 33 | G-CAND-38 | 「不新增正式版本主动检查/提醒；维持手动查看发布记录、现有应用启动和运行健康管理。」 | `tests/unit/b11/7-exclusion-surfaces.test.mjs` | `B11-seq33 无正式版检查/提醒且保留健康面`：更新族路由 0；检查符号 0；无升级器依赖；`/api/health` 与运行状态面保留 | `# tests 8 / # pass 8 / # fail 0` | 已覆盖 |
| 40 | G-CAND-45 | 「不新增下载期间主动请求Windows阻止自动闲置睡眠；系统电源策略由用户配置，已有Q280意外中断任务恢复与Q316下载自动重试继续有效…」 | `tests/unit/b11/7-exclusion-surfaces.test.mjs` | `B11-seq40 下载期间不阻止闲置睡眠且保留恢复链`：下载域电源符号 0；启动恢复三符号在；显式退出端点在 | `# tests 8 / # pass 8 / # fail 0` | 已覆盖 |
| 44 | G-CAND-49 | 「不增加手机在局域网通过浏览器只读查看电脑图库的功能；不影响本机管理及已Locked备份/迁移。」 | `tests/unit/b11/7-exclusion-surfaces.test.mjs` | `B11-seq44 仅回环监听且无手机只读入口`：`host=127.0.0.1`、无 `R275_HOST`、单监听；移动/分享路由族 0；`0.0.0.0` 字面 0；`root/backupDir` 保留 | `# tests 8 / # pass 8 / # fail 0` | 已覆盖 |
| 78 | G-CAND-84 | 「不增加 Windows 系统托盘驻留、托盘恢复窗口入口；继续使用既有浏览器/窗口及软件自有后端的运行与安全退出机制。」；「S12安全退出必须停止本应用自身前后端并安全保存任务状态…」 | `tests/unit/b11/7-exclusion-surfaces.test.mjs` | `B11-seq78 无托盘/自启且退出不绑标签关闭`：托盘/自启符号 0；无 electron；显式 `POST /api/exit`；退出流程无 `beforeunload/unload`；后台恢复保留 | `# tests 8 / # pass 8 / # fail 0` | 已覆盖 |
| 81 | G-CAND-87 | 「不新增为每张作品另设Creative Commons/版权许可类型、再分发/商用条件、署名要求及来源证明等独立权利管理字段、视图或索引；保留来源平台、画师归属、作品身份等既有已Locked资料…」 | `tests/integration/b11/16-schema-and-upgrade.test.mjs` | `B11-seq81 作品面无权利管理列/路由/卡片键，保留来源与归属`：真库五表列族 0；权利路由 0；瀑布流 testid 族 0；`origin_url/tags_json/main_artist_id` 与三类外链保留 | `# tests 3 / # pass 3 / # fail 0` | 已覆盖 |
| 82 | G-CAND-88 | 「不新增Grill-me程序新版本检查、自动检测、官方发布提醒或自动升级；用户自行查看正式项目发布渠道，GM-176数据升级/旧管理数据迁移前强制安全快照与整体回滚仍保持…」 | `tests/integration/b11/16-schema-and-upgrade.test.mjs` | `B11-seq82 无版本检查/自动升级，保留迁移前快照与回滚`：路由/依赖检查 0；`db-bootstrap.js` 保留 `snapshotBeforeMigration` 与 `rollbackDbFileFromSnapshot`；@B07 774 证据在库 | `# tests 3 / # pass 3 / # fail 0` | 已覆盖 |

## 红态实测命令与输出

```text
$ node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/7-exclusion-surfaces.test.mjs
# tests 8
# suites 0
# pass 8
# fail 0
# cancelled 0
# skipped 0
# todo 0

$ node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-schema-and-upgrade.test.mjs
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

两文件共 11 条具名用例覆盖 10 个 seq（seq 16 单元＋集成双重覆盖）。逐文件无语法错、无夹具错；初稿中两处测试自身解析/词族误报已修正并复跑稳定通过，最终红/绿归类不是「用例没写对」。

全量回归（新增用例未影响既有面）：

```text
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 2017
ℹ pass 2016
ℹ fail 0
ℹ skipped 1
```

## 最高要求 2—5 表态（测试面）

- 2 模块化：两文件按「服务端/宿主缺席面」与「数据 schema/升级保留面」拆分，各只负责一个问题；测试只读生产导出与源码结构，不新增生产依赖、不新增 `extends`、不新增模块级可变状态。
- 3 禁止补丁套补丁：不复写、不旁路、不兼容；只建立一份权威缺席证据面，绿单可直接在同一文件上补实现定位。
- 4 禁止给不存在的东西加判定：断言只针对原件明确的取消面与保留面，未为未来可能能力留分支；无仅供测试的公开生产面。
- 5 修改空间：禁族与保留符号集中在两个测试文件，新增同类排除项只在对应 seq 用例内加一条断言；未复制生产逻辑进夹具。

B11_M1_RED_REPORT: seqs=10 red=0 covered=10
