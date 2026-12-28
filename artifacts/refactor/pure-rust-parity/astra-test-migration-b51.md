# B51 原生停摆诊断同步

2026-12-28 · 基线 56586780 · **部分同步，静态检查通过，未行为验收，未发布**

[范围清单](scope-b51.txt)列出 21 个产品文件、1 个集成测试入口和 7 个诊断模块，共 29 个路径，最大 16,641 字节。清单按仓库相对路径和字节数记录。依据为[停摆复核](../../diagnostics/stall-full-review-20261228/review.md)、当前工作区 Node 差异及台账中的端口隔离、§8.9、738 裁决。未写入并行规则目录或业务台账，未暂存、提交或发布。未启动生产服务，未读取生产数据库或实际凭据。

## 已接入的产品路径

| 范围 | 原生行为 |
| --- | --- |
| 221、239、594、1098 | 目录客户端按站点和端口复用，进程内许可跨批次共享。DA 每口后台 2，微博和 SKEB 各 6，探活独立限 2。回环服务与真实出口分开。限流沿用真实请求时钟。 |
| WEIBO、DEVIANTART、SKEB | 手动复验和目录按绑定出口读取已加密会话。并发校验按库、账号、站点、端口和凭据版本共享结果。无结论不延长旧状态。写回校验版本和启用状态。过期绑定等待本口校验，其他口仍可调度。 |
| Pixiv | 已绑定入口并行探测公网 IPv4 和登录首页本人身份，按端口顺序排除重复出口。后台空闲时复验，线路故障按 15、30、30 秒重试。凭据和代次变化使旧结果失效。下载首次使用补验，再原子选择空闲图片通道。显式匿名目录保留原代理和断点。显式配置 R275_CLASH_RUNTIME_FILE 时，探测前后读取本地控制器并比较节点别名，读取中断重新解析一次配置。 |
| §8.9、615、626、631、637 | 连接内按 1024 条推进事件读取位置，保留各通道最新事件 ID。重扫仍以批次和账号断点为准。中断清理本批临时占用，历史记录保留。矩阵迁移在 128 行上限内按 4 ms 软预算让行，保留未处理行。后台比较、目录调度和目录文件检查分片让行。 |
| 594、626、1098 | 画师目录在 SQL 行集释放后取文件夹时间，输出不含本地路径。面板仍由原生工作线程生成索引。 |
| 数据库 | 桌面先开库再检查 JXL。仅已排空且 TRUNCATE 成功的正常退出写入一次性文件身份、大小和时间指纹。开库前消费，存在日志、非空 WAL、离线修改或恢复时重新检查。独立线程每秒 PASSIVE，超过 64 MiB 且全部帧回写才尝试无等待 TRUNCATE。长读可推迟回收。 |
| 738、88、716、720 | 写入完成并同步后释放句柄，再打开原件校验。解码和摘要工作完成后交接。诊断用例在下载进程存活时以 Windows 独占方式打开成品并核对字节。 |

## 测试迁移明细

工作区实际新增 9 个 Node 集成测试文件。按诊断主题组织为 [7 个模块](../../../native/tests/diagnostics)，共 13 个 Rust 测试函数，由 [diagnostics.rs](../../../native/tests/diagnostics.rs) 注册。使用临时库、回环 HTTP、公开接口和 CLI 输出。下表说明可观察断言范围。

| Node 来源 | Rust 模块 | 断言 |
| --- | --- | --- |
| panel-snapshot-refresh | panel_snapshot_refresh | 同 ID 账号更新、目录出现与消失、路径不外泄 |
| failed-account-progress | failed_account_progress | 旧账号退避期间同站新 UID 前进，保留旧请求记录 |
| rescan-recovery-priority | rescan_recovery_priority | SKEB 已完成任务不重跑，失败任务在原轮恢复并结算 |
| startup-maintenance-fairness | startup_maintenance_fairness | 矩阵迁移分片之间受理前台写入，保留初始上界后的数据 |
| gallery-health-recovery | gallery_health_recovery | 202 不发布，微博独立前进，无绑定不改判定，429 跨 2050 条无关事件恢复且 Pixiv 前进 |
| pixiv-exit-recovery、pixiv-multiport-and-wal-checkpoint | pixiv_exit_recovery | API 与图片、不同端口限流隔离，缺凭据不合格，控制器读取中断只重读一次且不写选择器 |
| database-lifecycle、738 | database_lifecycle | 单次凭据、未排空退出、离线 CHECK 违规、读快照释放后无新写入回收 WAL、分块原图写入和独占打开 |

## 未对齐和待验事项

- 原生侧按实际监听器复验。尚未移植 Clash 候选节点最大匹配、自动选择与回滚、跨节点缓存冲突复测和 Pixiv 浏览器质询复验。没有把匿名目录改为自动分配登录账号的 AJAX 刷新器。真实多账号出口与手动复验竞态待测。
- 现有按批次提交接口继续保留。Node 常驻增量队列的空扫同轮唤醒、恢复中的增量抢占、无账号空分组、封面积压和先到回执、资料请求与持续下载并行扫描，尚未获得等价原生行为覆盖。原生矩阵让行用例只验证相应的写入与游标契约。未把 cover-backlog-progress 或 phase6 的所有场景计为已迁移。
- 未覆盖完整的多观察者探活、抛出式限流、强杀重启和负载延迟。SKEB 登录探活端点和真实站点响应仍待隔离环境确认。未把编译通过计作行为 PASS。

## 静态验证

构建目录为 D:/tmp/r275-astra-b51/target，临时目录为同级 temp，复用离线工具链。只执行以下检查。

| 检查 | 本轮结果与证据 |
| --- | --- |
| cargo check --tests | [通过](astra-b51/check10.txt)。[上一次检查](astra-b51/check9.txt)遇并行 results/behavior/more.rs 尚未落盘，文件到位后重跑成功。 |
| native-l0 | [340/340](astra-b51/native-l05.txt)，使用[当时完整 native 文件清单](astra-b51/all5.txt)，包含并行文件。 |
| node tools/validate.mjs l0 --path | [29 路径通过](astra-b51/l0-5/validation.json)。Node 大小扫描对 Rust 显示 checked=0，Rust 字节上限由 native-l0 核实。 |

后续由隔离验证批次运行行为用例并记录结果。本批未运行 cargo test、release 测试、全量测试或真实网络探测。
