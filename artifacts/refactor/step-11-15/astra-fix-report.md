# Step 11–15 独立 L2 四项失败整改

2026-12-26 · Astra · 基线 13ce379 加 Step 11–15 工作树 · seq 594、821

**相关测试 42/42，L0 PASS。原 [Group L2](group-l2-report.md) 仍为 FAIL，待新副本复跑。未验收、未发布。**

## 归因和改动

- **R34 中断发送**。重构后有结构化错误帧时能传递 outcome，但未收到结束帧就关闭时，除启动失败外一律返回 read_failed。在 gallery-process.js 的 EOF 分支恢复退出码 27、28、29、30 对应 connection、timeout、http_429、auth_invalid。保留 -1 和 26 的 gallery_unavailable，以及未知退出和缺帧退出 0 的 read_failed。原 R34 测试未改，首次 200 和第二次发送中断各结算一次。补测其他退出码。对照 [Step 原始指纹](scope.json)，原 12 路径中只有该产品文件变化。
- **提取器时序**。旧 594-gallery-native 直接调用六个提取器的私有退避函数，sleep-429 为 0 时函数为空。保留 Python 禁止内部重试和 Node 统一冷却。改用回环 HTTP 与真实提取器，验证 Y 首次返回 http_429 和 92 秒，冷却期再次提取未发请求，P 认证请求只发送一次且保留 Cookie、429、Retry-After。该测试不再检查六站私有间隔表。
- **池容量**。旧 594-worker-idle 等待 25 个迭代器全部产出首行才归还，前 6 个占满后台名额，余下 19 个无法开始。改为保持 6 个后台租约，另排 19 个请求，确认详情两次复用同一进程，期间共启动 7 个进程，归还后队列排空。总量 8、后台 6、空闲 4、等待 64 均未改。
- **凭据复用**。旧测试同时更换凭据和来源仍要求一个进程，违反隔离要求。改为固定账号更换 API key，验证两个进程分离、切回各自复用、同凭据跨来源复用。池测试通过公开提取接口和模拟子进程协议观察结果，原 Step 饱和测试使用真实 Python。

## 实测与证据

[限时复现](astra-fix-1226/red.log) 用 6 秒测试时限提前暴露等待，首项未释放的租约影响后两项。另行[独立复现](astra-fix-1226/red-independent.log)确认 3 对 1 及 read_failed 对 connection。完整 180 秒复现见 Group 报告。

Node 24.21.0，R275_PORT=16852，R275_DATA_DIR 为本报告目录下 astra-fix-1226/data，SQLite 内存库、回环动态端口和临时夹具。执行 node --test --test-concurrency=1，文件均在 tests/integration/platform 下，后缀为 .test.mjs。

| [串行结果](astra-fix-1226/related.log) | 通过 |
| --- | ---: |
| 594-gallery-native、594-worker-idle | 10/10 |
| 594-gallery-process、594-persistent-transport | 8/8 |
| 821-worker-deadline、821-worker-rate | 5/5 |
| step11-15（未修改） | 19/19 |

退出 0，48604 ms，无跳过或取消。[L0](astra-fix-1226/l0/validation.json) 使用 node tools/validate.mjs l0 --path 指定原 12 路径及两份 594 测试，--evidence 指向 astra-fix-1226/l0。[检查日志](astra-fix-1226/l0.log) 含工作树及暂存区、大小、verify-readers 和禁壳检查。工具计入 12 文件，[另核全部 14 文件](astra-fix-1226/sizes.txt)最大 19316 字节。

L1 暂停。本轮未跑全量 L2、L3、构建或公网验证，未操作生产服务和生产库，未暂存或提交。Group 下一步复跑完整 L2，含上轮仅全核失败的其他用例。冷启动 WARNING 未复测。
