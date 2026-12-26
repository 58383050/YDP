# 第二阶段红态补证｜消耗额度链，测试纠偏

仅交付测试，产品尚未修复。本轮未运行测试、构建或门禁，未提交。依据 report-group-phase2-gates-independent-red.md §3、§6、§8 及 phase2-gates-independent-red/logs/recheck{212,640}.stdout.log。

## 实际改动

- tests/integration/platform/212-shared-image-routing.test.mjs:200,204（219）两次查询传入 { limit: null }，按 src/server/crawl/port-observation-repository.js:62–73 取消条数限制，参照 src/server/crawl/port-history.js:8。保留空库、真实池授槽、MockAgent 消费与字节、唯一 [7911, P, image, original, ok]。旧 TypeError 不能判定产品结果。
- tests/integration/b12/831-short-link-endpoint-trust.test.mjs:18–19,32,50,68 返回本次 agent，404、403+challenge、同源非 Pixiv 三例均要求短链及终点拦截器全部被消费，继续要求 uncertain 和空候选。未改 UID、路径、绑定、跳转环及其他文件的未知域和不可达断言。
- tests/integration/library/640-fast-start.test.mjs:133–202 仅增加 context.diagnostic。按最后进入的阶段区分启动、读写、事件、分页封面、下载请求、等待队列、放行与扫描、逐档写盘、末次读取。保留 30000ms、首次 source_deferred、waiting 且无历史、放行后自动写盘、禁止提前落盘及路径和字节断言。
- tests/integration/_pre-045.js、tests/integration/notifications/25-candidate-preview.test.mjs、tests/unit/platform/egress-whitelist.test.js、tests/integration/b12/907-restart-force.test.mjs 分别将 37、11、137、109 处 CRLF 统一为 LF。907 原工作树混用两种换行。逐文件回读与本轮写入前仅转换换行的内容一致。以上七个测试路径 git diff --check 退出 0，640 为未跟踪文件，单独核对换行及尾空白。

## Group 待独立复验

沿用原红态隔离副本要求，更新上述测试，保留隔离数据、端口、构建物及模拟出口环境。在副本根执行以下命令，记录实际输出、失败位置和最后一条 640 阶段诊断。

~~~powershell
node --test --test-concurrency=1 tests/integration/platform/212-shared-image-routing.test.mjs tests/integration/b12/831-short-link-endpoint-trust.test.mjs tests/integration/b12/831-unknown-format-stays-unknown.test.mjs tests/integration/library/640-fast-start.test.mjs
~~~

tests/integration/restore/801-pending-terminal-no-retry.test.js:12,69 完整保留。产品整改后多轮独立复验原任务间歇例及并发截断例，逐轮记结果。既有 25-real-startup 等红态仍待产品整改与验证。
