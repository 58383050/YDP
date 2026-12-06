# B02 · seq 1098 · 整改 r1

## F-01 范围与同类检索

基线为 source-independent-review.md。修改前工作树指纹 dc9dc815e5be3debd678b63ec973f1452ee554cc32cc060194db3d9a5df0ceea，与派单一致。

同类检索覆盖启动采样、退避队列、P 授权与端口排队、Y/D 作品到作者的连续请求、同步仲裁、图库清理事件与通知消费。画师清理由 `library/removal.js` 经仓储在原事务内写 `artist_removed`，通知只消费真实候选。修正落在证据提交前的上游生命周期，人工待办继续展示仓储事实。范围为 F-01 及上述直接消费方。

## 真实扫描红态

新增 `tests/integration/identity/1098-startup-artist-lifetime.test.mjs`，用真实临时图库、`POST /api/library/rescan`、SQLite 主键复用、回环上游及通知聚合与详情 HTTP 证明三个时间窗口。修改产品前运行该文件，0 通过、3 失败，退出 1。第一格的通知详情实际返回新画师 fresh 与旧 P61 的 UID 610。第二格同 PID 复用且旧查询继续发了 P62。第三格旧 Y 作品响应继续请求作者并产生 `binding_auto`。见 [红态 TAP](evidence/source-independent-rem-r1/red.tap)。

## 生命周期修正与绿态

- `src/server/identity/identity-events.js:24` 集中读取该数字 ID 最近的 `artist_removed` 边界，历史与平台解绑沿用同一查询。`src/server/identity/repository.js:66` 通过导出函数报告当前边界，已删除画师返回 null。
- `src/server/identity/startup-discovery.js:80` 在同步采样阶段捕获边界，退避时携带原值。回队入口和每次作品查询返回点比较同一边界。发现已替换立即丢弃本次采样、待重试和未提交结果。最后一个异步检查至同步仲裁事务之间没有等待点，因此候选、绑定与身份事件均限于拥有采样的生命周期。
- `src/server/wiring/startup-identity.js:23` 将同一检查用于等待授权后的查询、端口获授后实际请求、Y/D 后续查询和网络结果的退避判定。已发出的请求按正常渠道返回，旧响应不得触发作者查询、第二作品请求或其他后续处理。该检查比较删除事件，确认状态转正不会改变生命周期。

最终定向命令 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/identity/1098-startup-*.test.mjs tests/integration/identity/binding.test.js tests/integration/crawl/1098-catalog-start.test.mjs`，47 通过、0 失败、退出 0。三条 F-01 用例观察到真实删除边界，数字 ID 复用后，旧证据在人工待办、绑定或变更事件中均无落点。第一格另发起新发现，实际以新画师 P62 独立建立 P620。#715 用例继续验证同一生命周期 Y 先绑定、P 稍后成功。[定向 TAP](evidence/source-independent-rem-r1/targeted.tap)

## 正常入口及 916 位隔离验证

以新候选指纹在临时副本运行既有 `prove-cohort.mjs single`，得到 `COHORT_SINGLE: PASS` 后才开始 `full`。两阶段使用授权清单 `D:/tmp/r275-closing24-cohort-916.json`，SHA-256 为 `fefdd5f6b566783a943a5bc5b458eed94f06952c66e64b2fac9bb1fca45c61ad`。应用从 `src/server/main.js` 正常启动，扫描合成图库并使用临时 SQLite、回环上游和模拟授权。

调用入口为 `node artifacts/closing-24/evidence/source-independent-harness/prove-cohort.mjs single D:/tmp/r275-closing24-cohort-916.json D:/tmp/r275-source-independent-rem-r1`，环境变量 `CLOSING24_CANDIDATE` 取下节指纹。第二次运行将阶段参数替换为 `full`。

两阶段实际启动目录分别与隔离候选的 525 个源文件逐路径比对完整 SHA-256，两份差异均为 0。[源文件比对](evidence/source-independent-rem-r1/phase-source-match.log)

单画师 Y 在 P 的两条 503 恢复前已进入账号、抓取范围与启动任务。P 恢复后两个平台都自动绑定，同一画师共 1 条任务完成。隔离日志记录 Y 补捞 6 条、P 补捞 1 条。Chrome 实测侧栏、封面及预览，3 张截图，控制台与页面异常合计 0。3 个静态封面就绪，2 个已发布，动态或证据不足误收 0，回环越界 0。[单画师日志](evidence/source-independent-rem-r1/single.log) · [同候选标记](evidence/source-independent-rem-r1/single-pass.json) · [画师](evidence/source-independent-rem-r1/prove-it-screenshots/single-01-artist.png) · [封面](evidence/source-independent-rem-r1/prove-it-screenshots/single-02-cover.png) · [预览](evidence/source-independent-rem-r1/prove-it-screenshots/single-03-preview.png)

同候选 `COHORT_FULL: PASS`。916 位、24351 条解析记录。881 位自动建立 1166 个账号绑定（P 815、Y 331、D 20），277 位关联多个平台。真实 SQLite 核得 881 位进抓取范围及 881 条 `full_history/done` 任务。35 位无可解析作品的画师保持待识别。P 同平台歧义样本留下 2 条 P 待审候选，Y 自动绑定。1200 个合成作品中 795 个静态封面就绪，405 个动态或证据不足的作品排除，回环越界和未定义路径均为 0。任务完成时取样发布数为 0，进程退出后只读复核为 96 个已发布的静态作品，动态误发布 0。可见链路截图来自单画师测试，外部站点身份与线上性能未纳入回环证据。[清单日志](evidence/source-independent-rem-r1/cohort-full.log) · [逐作品结果](evidence/source-independent-rem-r1/cohort-results.json) · [SQLite 复核](evidence/source-independent-rem-r1/cohort-post-publication.log)

## 全仓和门禁

工作树和隔离源码/测试副本的候选指纹均为 `a61b80bde1e9d342fbc8130ec32d22601f04c9697f2e3aa2117bf57998310765`，`FILE=1583 BYTES=122784`。需求包 `PASS_PACKAGE_CHECKS_ONLY`。四校验器依次为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1992`。`CODE_COUNT=0`。归属快照 `modules=481 seq=274/1 missing=0 state=28`。隔离 Vite 构建完成，既有 Sass 弃用和分包大小提示仍出现在日志中。[归属快照](evidence/source-independent-rem-r1/contract.json)

逐路径完整 SHA-256 对比审核基线与隔离候选的 `src/tests`，1583 路径中只有本轮四个生产文件、一个新回归文件及其夹具共六处变化。[候选差异](evidence/source-independent-rem-r1/candidate-diff.log)

全仓首轮 2736 项中 2734 通过、1 失败、1 环境跳过，退出 1。在并行 916 位回环试验期间，`1066-alternate-full-chain.test.js:91` 的完成轮询报 `task did not settle`，退出测试后出现已关闭 SQLite 的后台告警。清单试验结束后单独执行 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/download/1066-alternate-full-chain.test.js`，3 通过、0 失败、退出 0。首轮退出后重新运行完整串行门禁。[首轮全仓 TAP](evidence/source-independent-rem-r1/full-node-first.tap) · [1066 定向复跑](evidence/source-independent-rem-r1/recover-1066.tap)

最终 `node --test --test-concurrency=1 --test-reporter=tap` 共 2736 项，2735 通过、0 失败、1 个候选监听口被占用的环境跳过，耗时 1035704.8814 ms，退出 0。首轮超时的 1066 用例在此次全仓通过。结束后复算指纹一致，`CODE_COUNT=0`，索引 diff 退出 0，HEAD 仍为 `4967394509cd78ddbaed279062ec895e0530ac03`。[最终全仓 TAP](evidence/source-independent-rem-r1/full-node-rerun.tap) · [退出码](evidence/source-independent-rem-r1/full-node-rerun-exit.txt)

## 五项判据

1. **功能完整。** 退避 ID 复用、P 在途作品响应和 Y 在途连续查证三条回归均先红后绿，观察了图库重扫、SQLite、事件仓储和真实通知 API。正常 #715 的跨平台连续处理继续通过。
2. **模块化。** 事件模块负责边界事实的读取，仓储把它与画师存在性组合，启动发现负责采样生命周期，接线模块在网络入口消费同一读取函数。去掉启动发现则采样状态和网络探测回调一并消失，事件边界仍供解绑消费。四个生产文件均低于 20 KB。依赖通过既有函数接口传入，使用函数组合。生命周期令牌与缓存均为单次发现内局部值，模块新增常量为冻结值。
3. **单一权威实现。** 生命周期源是既有 `artist_removed`。解绑与新采样共用一个边界查询，既有身份仲裁、事务、候选和通知流程承接结果。事件格式和 SQLite 表结构沿用现行实现。
4. **实际调用面。** 仓储新增读取由启动发现实际消费，边界辅助函数由解绑查询和仓储读取消费。检查分别覆盖授权、端口排队、连续网络请求和退避等已存在的等待点，正常路径依然使用原有同步事务。
5. **修改空间。** 退避队列保存采样时获取的生命周期值，网络接线与结果提交共同消费同一个判断闭包。边界变更集中于事件查询，平台仲裁及通知投影继续使用各自的既有事实。

SOURCE_INDEPENDENT_REM_R1: PASS
