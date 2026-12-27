# Step 22 · 689 本地簇跨轮标识整改

2026-12-26 · Astra High · 基线 `2deda98` 加当前 Step 22 工作树 · Node 24.21.0

**定向验证和 L0 通过。** [Group 原 L2](group-l2-report.md) 仍记为 FAIL，待 Group 用[更新后的 24 路径清单](astra-fix-20261226/scope.txt)独立复跑。未验收、未发布、未提交。

## 复现与归因

使用 Group 构建物的独立副本，原文件[复现 2/3](astra-fix-20261226/red.tap)。strict 读到 `c1`，lenient 读到 `c2`。两张簇内卡片都出现这一差异。其余字段和顺序一致。

1. 夹具写入了已完成轮、簇、成员和 match，未写该轮的 `similarity_round_page`。完整路由 GET 通过 `drive.onEntry()` 触发推进。当前已准入 4 页，旧轮登记 0 页，`round-store.startRound` 正确地开新轮。旧配对复用后仍得到相同的两页。
2. `backend/src/bridge.rs` 转发请求，`reader.rs` 在视图 worker 的独立只读连接上执行查询。每个 GET 各建一次快照，`waterfall/view.js` 读取该快照中最新的已完成轮。推进和前台读可并行，两个快照可以跨过完成提交。没有证据表明 Rust 更改了 strict 参数或读错了整数。
3. `cluster-store.listClusters` 原本将 `similarity_cluster.id` 拼成公开标识。物化时保留行号仅限同一轮。两轮各自持有历史行，即使成员完全一致，行号仍会不同。`waterfall/publications.js` 把这个标识传给卡片，导致相同簇跨轮变号。

[修复前](astra-fix-20261226/trace-red.tap)与[修复后](astra-fix-20261226/trace-green.tap)均在测试客户端收到响应头时只读采样隔离库。前两次响应时都已存在下面两行。采样是响应时的库状态，快照读到哪一行由修复前返回的 ID 与表行对应确认。

| 完成序 | 轮页数 | 簇行号 | 锚点作品 | 成员作品（均为单页） | reordered |
| --- | ---: | ---: | ---: | --- | ---: |
| 1 | 0 | 1 | 1 | 1、3 | 0 |
| 2 | 4 | 2 | 1 | 1、3 | 0 |

## 改动与影响

- `src/server/similarity/cluster.js` 统一按画师 ID 和排序后的成员页键生成签名。复用 `clusterKey`，保留作品和页的区分。逐组变化判断和公开标识共用该签名。锚点、成员输入顺序、逐轮新旧资格均不决定身份。
- `src/server/similarity/cluster-store.js` 在读回成员后生成定长字符串，格式为 `c` 加签名的 SHA-256 Base64URL 摘要。持久化簇的卡片、轮次 HTTP 读面和逐组 SSE 使用同一来源。未增 SQL、缓存、等待、迁移或第二套投影。保留原行号、外键、轮内保号及读回顺序。未改 Rust、筛选、分页、前台调度及完成通知判定。
- `tests/integration/waterfall/689-local-cluster.test.mjs` 保留原 3 项及完整卡片比较。新增 1 项通过 HTTP 读取三轮历史，调换锚点和资格后同组同号，相同锚点换成员后必须异号。该用例不依赖两个 GET 恰好跨轮，[修复前同样失败](astra-fix-20261226/red-contract.tap)。

影响闭包涉及 seq 676、683–689，关联 112、646、649。对照 `ledger/rules.jsonl`、当前台账及有效矩阵，保留已完成轮投影、旧配对复用、页级身份与真实重排语义。未做全矩阵审计。

**兼容性与剩余风险**　持久化簇的 ID 仍为不透明字符串，值从 `c+行号` 改为内容标识。成员扩容或并簇会产生新值。仓内消费方无需解析数字后缀。大簇读回增加签名排序与摘要成本，本轮未做性能测试。原 Step 22 性能 WARNING 保留。相似轮 SSE、重入、跨页及其余全量回归待 Group 复核。

## 验证与交接

测试用 `tmp/step22-astra-fix-20261226/` 下独立临时目录、动态回环端口及 `R275_BACKEND_MODULE` 指向的隔离副本。二进制 SHA-256 为 `78C7F842BC5C4F257ACD01ABE3AD2B17971071B2EE3CFFBC4DC6E7AC1AE64FBF`，与 Group 报告相同。未重新构建，未触碰生产服务和生产库。

| 验证入口 | 实测结果 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap tests/integration/waterfall/689-local-cluster.test.mjs` | [第一次 4/4](astra-fix-20261226/green-1.tap)，[第二次 4/4](astra-fix-20261226/green-2.tap)，无跳过或取消 |
| `node --test --test-concurrency=1 --test-reporter=tap tests/integration/server/step22-rust-backend.test.mjs` | [5/5](astra-fix-20261226/green-rust.tap)，无跳过或取消 |
| `node tools/validate.mjs l0`，按新清单首列逐项传入 `--path`，指定新证据目录 | [PASS](astra-fix-20261226/l0/validation.json)，工作树与暂存区 diff 检查通过，20 KB 自动检查 17 文件、0 违规，verify-readers 2672 键。24 路径最大 17226 B |

Group 同步时在原 21 路径上补入上述 3 个改动文件。L1 继续暂停，Astra 未运行其他测试、全量 L2 或 L3。
