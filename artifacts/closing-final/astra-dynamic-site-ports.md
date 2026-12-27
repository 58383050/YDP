# 全站点动态端口交付记录

2026-12-16，执行席自测完成，待独立审核。未提交、推送或重启生产，未改冻结原件、需求包或终局勾选表。K 按项目裁定保持下线。

## 交付与证据

| 关联 seq | 实现与可观察结果 | 运行证据 |
|---|---|---|
| 212、262 | `src/web/dashboard/SitePortGrid.vue:2` 在每组末尾显示同列宽的矮按钮。点加号后用 `src/web/dashboard/PortCard.vue:11` 的编辑槽输入端口，回车或保存生效，右键删除。`src/server/crawl/port-observer.js:330` 按当前配置显示卡片，删空后仍可添加。 | `tests/e2e/dashboard/212-dynamic-site-ports.spec.js:4` 验宽高、刷新、删除末卡、共享入口独立展开和删除。`tests/e2e/dashboard/port-monitor.spec.js:194` 验 D、Y、G、R34。 |
| 212、1098 | `src/server/platform/routes.js:49` 的 `POST /api/platform/site-ports`、`DELETE /api/platform/site-ports` 接收 `{source, port}`。`src/server/platform/site-ports.js:72` 持久化端口变动，拒绝越界和重复端口，删除同时解除绑定。`src/server/db/migrations/041_site_port.sql:1` 保存默认口停用和新增记录。 | `tests/unit/platform/212-dynamic-site-ports.test.mjs:26`，`tests/integration/platform/1083-dynamic-port-binding.test.mjs:14`，另有 773 恢复、789 导入预览和表清单回归。 |
| 239 | `src/server/platform/site-node.js:8` 按目标站点 favicon 测速。`src/server/platform/pixiv-node-probe.js:56` 共享最近扫描，`src/server/platform/pixiv-node-ranking.js:12` 按既有费用层级、延迟优选并排除已占用 IP。正式口重新测站点与回显，未通过不放量。`src/server/platform/clash-probe-kernel.js:75` 复用本地 provider 缓存，监听回环地址。 | `tests/unit/platform/239-site-node.test.mjs:6`、`:35` 验同站缓存、排重和 P 全池复用。`tests/unit/platform/212-dynamic-site-ports.test.mjs:90` 验删口后迟到回调无效。 |
| 1083、1098 | `src/server/wiring/site-network.js:9` 接入现有绑定、登录和退出通知。P 使用动态候选和既有六项资格，D 需要本口有效存储凭据，Y 保留可选登录。账号删除仅解除端口关系，保存的平台账号仍可再绑定。 | `tests/integration/platform/1083-dynamic-port-binding.test.mjs:14` 用真实回环监听和加密账号，控制会话验证返回。`tests/unit/platform/212-dynamic-site-ports.test.mjs:43` 验 D 绑定前后及删除。 |
| 135、615 | `src/server/platform/works/record-fetcher.js:116` 取可用口中负载最低的一路。`src/server/crawl/task-drain.js:49` 按各站可用口数分配任务，缺口站点延后，其他站点继续。`src/server/main.js:123` 唤醒现有队列，`:415` 在启动时恢复配置。 | `tests/unit/platform/212-dynamic-site-ports.test.mjs:43` 两个目录请求同时保持在不同口，`:69` 验已有三项占满时第四项无需等待旧任务结束。`tests/integration/crawl/1098-catalog-start.test.mjs:39` 验 D 真实服务重扫写入 21 件作品。 |

## 验证记录

- 红态先出现 `ERR_MODULE_NOT_FOUND`，分别缺 `site-ports.js` 和 `site-node.js`。补配置后 D 抓取仍因未收到 `egress.port` 失败。浏览器 `ports-ui-red` 找不到 TWITTER 的 7897 卡。补测复用 P 最近结果时捕获 `unexpected second full scan`，统一测速缓存后通过。
- `node --test --test-concurrency=5 --test-reporter=spec` 共 3737 项，3735 通过，0 失败，0 取消，2 跳过。见 `astra-dynamic-candidate.log`。跳过项为未提供真实 X Cookie 和系统已占用全部固定候选口而不能模拟监听缺失。Windows 上 npm 恢复测试退出清理挂起，核对临时目录、启动时间、监听 PID 和 `db_corrupt` 后仅停止该测试派生的恢复服务，原断言通过，见日志第 2218 行。
- 专项 `astra-dynamic-focused.log` 18/18。1083 独立集成文件在全仓发现测试文件后增加，计入专项，未计入上述全仓总数。`ports-ui-candidate.log` 32/32，使用 `tests/closing-10.playwright.config.mjs` 和隔离数据库，覆盖增删、账号、卡片、被动刷新、端口监控及来源导入。
- `npm.cmd run build` 通过，`astra-dynamic-build-final.log` 末行 `built in 22.13s`。保留现有 Sass 弃用和包体积警告。
- `astra-dynamic-gates-final.log` 记录 `PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B03`、`PASS ZERO-READER keys=2345`、`CODE_COUNT=0`。按钩子代码扩展名统计。未过滤扩展名时另有 2 个 JSON、101 张 PNG 大于 20000 字节。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 退出 0。
- `node tools/export-contract.mjs --out artifacts/closing-final/astra-dynamic-contract-final.json --seqs 135,212,239,262,615,1083,1098` 产出 562 模块，`missing=0`，作为归属索引。
- `astra-dynamic-kernel.log` 实测本机隔离 Mihomo 读取 109 个候选，监听 11791、连接并释放后该口可重绑。此轮延迟和回显用受控样本，未验证公网真实速度、生产账号或线上吞吐。没有改动运行中的 Clash 配置。
- 测试生成的 `ports-e2e-*` 和 `ports-ui-*` 目录含临时数据库、测试密钥和目录联接。自动审批拒绝递归清理命令，仅返回 `blocked by policy`。这些运行目录不得随代码提交。

## 选择与第 2—5 项自证

- [选择] 默认 `7897` 按站点独立管理，新增专属口全局唯一。共享主入口沿用物理端口观测口径。新增口复用本地缓存启动隔离内核，避免改写主代理配置，代价是每个新增口多一个内核进程。测速复用窗口取现有出口缓存的 30 分钟，替代方案为每加一口重扫。无可用出口显示失败，可删除后重设。新增一路沿用每口原有在途上限，已有待抓任务才会开工。
- **2 模块化**。站点端口实例管理配置与准入，节点启动器管理选路与监听生命周期，调度器只消费容量函数，Vue 只消费视图和同源接口。依赖由组合根注入，未新增继承或模块级可变状态。最大改动代码文件 `port-pool.js` 为 19869 B。
- **3 单一实现**。排名、测速、回显解析、账号存储、P 资格与抓取排程均调用原有实现。只新增端口配置表，未覆写历史迁移或改造旧产物。
- **4 有效调用**。按钮调用增删接口，恢复、绑定、选路和删除通知进入运行链。无独立出口或缺凭据不增加容量，失效异步结果不得重新启用已删口。
- **5 修改空间**。默认值引用既有专属端口表，动态记录只保存变化。站点地址由平台客户端提供，缓存以测速目标区分。新增站点不需要再复制卡片、排序或队列实现。
