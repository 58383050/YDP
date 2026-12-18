# 1345 并发抓取、端口分配与卡片设置交付记录

2026-12-16，Windows，Node v24.21.0，基于 `eb367cf` 工作区。Node 全仓 3763 条，3761 通过、0 失败、0 取消、2 环境跳过。Chrome 专项 8/8。代码体积、四条校验器与 Vite 构建通过。本文记录执行席自测，尚未独立审核、提交、推送或重启生产。未改动 grill 终态。

## 现场与性能证据

运行中的旧进程 PID 70004，端口 3001。并行 GET `/api/health` 与 `/api/dashboard/ports` 均为 200，分别耗时 2591、2958 ms。当时 `crawl_task` 有 14 running、1962 queued。用户报告的 task-11164 单核 99% 与 5–35 秒超时是排查起点，本轮未重现该任务的全部负载。

只读现场 `admittedPagesOf(293, 1)` 查得 451 页，耗时 20615.1 ms。逐作品查版本会重复扫描 152060 条 `work_version`。端口历史的最近观测、节点、已验出口、冲突读取分别约 13、78、83、79 ms。`src/server/db/migrations/045_crawl_read_indexes.sql:1` 增加七个读取索引，`src/server/crawl/port-observation-repository.js` 解除强制全扫。按画师缩小待准入与已发布集合，按作品复用预编译语句。迁移只建索引，不修改业务记录。

[选择] 参考 Node.js Learn《Don't Block the Event Loop (or the Worker Pool)》的分段执行与卸载方案，以及 SQLite《Query Planning》§1.6、§3.1 的多列检索与排序。先消除重复扫描，再复用 `createSiteQueue` 将准入快照分隔到不同事件循环轮次。配对按需生成，每 32 对让行，执行器仍可并发。另一方案是独立 Worker 读连接，需处理事务可见性、消息复制和取消。本轮回放中已有明显收益，未引入新线程或第三方队列。同步快照仍占用事件循环，超大画师与真实解码负载还需线上验证。

运行 `node artifacts/closing-final/astra-1345-replay.mjs`。脚本以只读方式连接 `.data/r275.db`，把六表复制到已迁移的内存库并断开源库。该次样本含 152060 版本、158403 来源、38048 抓取作品、2183 任务和 100578 观测，另注入 600 条观测。17 路各做 4 次准入，统计 30600 次配对。实际使用 HTTP handler 和抓取面板路由，health 为同形简化路由，配对执行器只计数。没有外站请求、实际解码或生产写入。数据随现场变化，内存库与现场磁盘耗时不能直接换算为生产加速比。

首轮加索引后 451 页约 37.7 ms，17 路集中读取仍出现 687/672 ms 尖峰。分隔读取并复用语句后，同一画师 451 页耗时 9.4996 ms。以下各 12 次均验证响应内容，单位 ms。

| 路径 | 全部样本 | 最大值 |
| --- | --- | ---: |
| `/api/health` | 66,39,36,33,33,40,33,34,32,40,38,41 | 66 |
| `/api/dashboard/ports` | 46,44,35,35,31,40,34,36,31,35,40,41 | 46 |

## 端口现场与调度

只读核对 `port_observation` 中 `kind=request` 的历史计数、`port_account` 绑定和 `.data/platform-facts.jsonl`。历史计数不代表当前窗口成功请求数，出口探活也不计作业务请求。

| 端口 | 历史 request | 现场资格 |
| --- | ---: | --- |
| 7911 / 7912 / 7913 | 15262 / 2794 / 4354 | 均有 active 绑定 |
| 7914 / 7915 / 7916 | 4592 / 4631 / 588 | 均有 active 绑定，近期出现 probe timeout |
| 7917 | 0 | 仅见 exit-check，未绑定、缺 Cookie |
| 7918 | 0 | 仅见 exit-check，未绑定、缺 Cookie，另有监听失败 |

原先稀疏多账号请求常选第一个合格口，且整池部分成功时故障口要等下一次整池复核。[选择] 多账号 Ajax 在合格候选中优先取 `nextAjaxStart` 最早者，避免另设轮转计数。保留指定端口、账号匹配、冷却、间隔、优先级和同级 FIFO。启动并行核验，部分成功时 60 秒后额外复核一次仍有凭据的线路故障口，保留 600 秒整池周期。取消时清理计时器。未放宽资格，未复制账号或凭据。7917/7918 需有效独立绑定，7918 还需监听恢复，再观察真实 request 增量。未验证新进程的实际分流。

## 卡片入口

对照授权旧件 `D:/program files/tools/codex-yande-pixiv/data/live/native-base/Yande.re 瀑布流浏览-0.37.5.8377集成版.user.js:8806`、同文件 8876 起与 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:8751`，沿用现有 Vuetify 控件、布局引擎与偏好键。设置抽屉顶部「卡片形式与大小」列出两种名称。「等宽不等高」显示列数，「等高不等宽」显示基准宽度，100–1200 px，步进 1 px。保存后即时重排，刷新保持。初读失败保留入口并可重新读取。截图见 `artifacts/closing-final/astra-1345-ui/` 的 `columns.png`、`size.png`、`justified.png`、`preview.png`、`reloaded.png`。隔离夹具有外站连接异常提示，未将外站连通性计为 UI 断言。

## 规则与可运行证据

| seq | 实现或关联位置 | 测试证据 |
| --- | --- | --- |
| 219 / 235 | `src/server/db/migrations/045_crawl_read_indexes.sql:4` 与端口历史查询 | `tests/unit/crawl/235-port-observation-plan.test.mjs:5` 核查询计划与当轮事实，完整日志 3716 行 |
| 221 | `src/server/platform/port-arbitration.js:11`、`src/server/platform/port-pool.js:248` | `221 sparse multi-account Ajax rotates across qualified ports only`，六个合格口依次获配且账号匹配 |
| 239 | `src/server/platform/authorization.js:50`、同文件 130 起 | `239 a healthy port does not postpone recovery of timed-out bound ports`，只补核 7915，排除未绑定 7917 |
| 683 | `src/server/crawl/gates.js:63`、`src/server/waterfall/admitted-pages.js:15`、`src/server/platform/works/versions.js:60`、`src/server/similarity/pairing.js:36`、`src/server/similarity/admission.js:15` 与 33 | `tests/unit/crawl/683-admission-cost.test.mjs` 三例，完整日志 3737–3739 行。验证快照间让行、画师限定与索引、1499 对完整执行且中途可响应 |
| 532 / 697 | `src/web/shell/SettingsDrawer.vue:25`、同文件 159 起及 `settings-drawer.css` | `tests/e2e/settings/532-display-prefs.spec.js:4`、同文件 32 起，`532-layout-remediation.spec.js` 的 F03/F04，完整日志 2991 行核列数持久化 |
| 773 / 789 / 1098 | `tests/integration/_pre-045.js:1` 仅在构造旧版本库时移除新版索引 | `773-corrupt-recovery-mode.test.js:193`、`789-readonly-prepare.test.js:12`、`1098-unified-ports.test.mjs:55` 分别核升级恢复、只读预览和凭据字节保持 |

## 红绿与门禁

1. 新增成本、端口观测计划与公平性三文件首轮 5 失败，追加并发快照让行用例单独 1 失败。迁移后 3 个模拟旧库用例暴露新版索引残留，修正旧库夹具，未改生产升级分支。上述六文件 `node --test` 专项 17 通过、0 失败。公平性、等待与 Pixiv 刷新三文件另跑 13/13。
2. 旧 UI 缺目标选项的失败上下文在 `artifacts/closing-final/astra-1345-red/`。补充 500 重试用例时，Vuetify 隐藏 input 与零尺寸滑块容器均不适合作可见性目标，最终核可见轨道、键盘操作和 341 px 数值。命令 `node node_modules/@playwright/test/cli.js test tests/e2e/settings/532-display-prefs.spec.js tests/e2e/settings/532-layout-remediation.spec.js tests/e2e/waterfall/r13-visual-alignment.spec.js --workers=1 --output=artifacts/closing-final/astra-1345-ui-track --reporter=list`，`R275_DATA_DIR` 指向临时目录 `r275-1345-ui-track`，结果 `8 passed (43.9s)`。用例完成后仅向 15199 测试服务 POST `/api/exit` 收尾。
3. `node --test --test-concurrency=4 --test-reporter=spec --test-reporter-destination=artifacts/closing-final/astra-1345-all.log` 退出码 0，日志 4913 行起 `tests 3763 / pass 3761 / fail 0 / cancelled 0 / skipped 2 / todo 0 / duration_ms 389836.7788`。跳过项为 504 真实 X Cookie 和 r5 B1 候选口均占用时的监听失败场景。Windows 的 seq 80 npm 恢复模式用例完成断言后清理阻塞，核对 6174 的健康响应指向本轮临时损坏库后，手动结束其子进程 71004，日志 2219 行通过。未改断言、未停生产。早期中断的 `astra-1345-regression.log` 不用于计数。
4. `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 返回 `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G。`node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B03` 及 B04、B05、B10 均 `PASS BATCH-TABLE`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=2352`。
5. `node node_modules/vite/bin/vite.js build` 退出码 0，`785 modules transformed`、`built in 19.80s`。仍有 Sass 弃用和超过 500 kB 的分块警告。`git diff --check -- src tests` 无输出。
6. `node tools/export-contract.mjs --out artifacts/closing-final/astra-1345-scoped-contract.json --seqs 219,221,235,239,532,683,697,773,789,1098` → `SNAPSHOT modules=566 seq=425/10 missing=0 state=36`。仅作检索索引。
7. 按钩子扩展名统计，以下命令返回 `CODE_COUNT=0`。不筛扩展名时另有 2 个 JSON、101 个 PNG 超过 20000 B。

```powershell
'CODE_COUNT='+@(Get-ChildItem src,tests -Recurse -File | Where-Object {$_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$'}).Count
```

## 最高要求 2–5 自证

- **2 模块化**。准入只经注入的查页、查归属、配对执行接口和现有队列调度。移除配对问题，枚举与数组消费入口一起失效。移除等待者仲裁，`nextGrant` 和队列位置共用的 `rankOf` 一起失效。端口池持有槽位与时间，仲裁函数只读传入的候选，授权实例持有故障集合和计时器。显示草稿属于抽屉实例。无新增模块级可变状态、`extends` 或超限代码文件。领域用例可脱离 UI 运行。以上供独立审核核对。
- **3 单一实现**。页对规范化和去重由同一生成器承载，数组调用方收集其结果。合格性仍由池内原判定提供，仲裁只负责选择。布局沿用原偏好键和渲染器。旧库模拟只发生在测试中。
- **4 真实调用与失败路径**。查询由准入与面板消费，补核由有凭据的线路失败触发，重试按钮由真实 HTTP 500 测试覆盖。没有为未绑定口补造账号、虚构成功或为将来预留接口。
- **5 修改空间**。排序与等待位置共享优先级，快照节奏与配对节奏集中在准入模块。选项与可见说明共用 `layoutOptions`，宽度限制沿用既有范围，三处旧库夹具共用一次索引清理定义。

## 验收边界

仍待独立审核及发布后 T+5、T+10、T+15 实机观察。应同时核接口延时、各口新增业务请求、画师同步与错误、待确认绑定、抓取各状态及 done 增量、下载和封面数。现有证据不承诺线上延时上界，也不将 7917/7918 计为已恢复流量。
