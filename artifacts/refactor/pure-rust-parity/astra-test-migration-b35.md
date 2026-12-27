# B35 纯 Rust 契约迁移 · 成果页新增画师提示

基线为 main cc0d7cec。[Group B34](group-rust-b34-report.md) 已通过 2,718/2,718，补记关闭台账中 history_identity 的待复跑状态。B35 只完成静态检查，行为未运行、未验收、未发布。

## 逐项追溯

B04 seq 385–419（G402–436）共 205 条，保留此前 52 条映射，本批新增 153 条。累计关联 2,053/2,313，仍有 [260 条未关联](astra-b35/unmapped.csv)。关联数包括仅核对规则的用例，不能作为产品通过数。

为保持新增文件不超过 20,000 字节，[ea-index.csv](astra-b35/ea-index.csv) 是以 [B34 累计表](astra-b34/ea-index.csv) 为基准的增量。后续按 EA 左连接 B35、B35TestIds 两列，空值表示本批未映射。两批已映射集合无交集。[核对记录](astra-b35/reconciliation.txt)列出计数。MatrixEndLine 指向[有效矩阵](../../acceptance/effective-acceptance.csv)对应 CSV 记录末行，按 EA 读取完整有效要求、后发依据和验收计划。[来源摘要](astra-b35/sources.csv) 固定基准版本。未复制历史验收状态。

[契约入口](astra-b35/contracts.csv) 每个 Rust 用例一行。153 个独立[表驱动用例](../../../native/tests/notice_rules/mod.rs)逐条绑定 EA、G 编号、分句序号与原文锚点。沿用 ledger 的公开交付检查，比较整条记录、全部分句顺序、M05 双索引、前序规则、撤销与禁止重问。静态回读确认 153 条有效正文与对应原件一致。另有两个跨条款检查，将 G415 原文与 G426 局部覆盖、G427 恢复条件对照，并核对 G557 对 G428 的 R182 修正与 G429 离页新增事件。历史原文保留，旧触发范围不再生效。

| seq | 规则范围及尚待实测的行为 |
| --- | --- |
| 385–395 | 真实新增、逐人去重、定位与失败、筛选交集、首次显示起算 5 秒、单条悬停续时、取消匹配后删除和禁止补发 |
| 396–406 | 列表内位置、旧上新下、最多三条、追加不跳、减容与归零、150 ms Ease-out、溢出显隐 |
| 407–412 | 阅读锚点和接替、实际滚动全区暂停、300 ms 安静期与拖拽释放、重叠暂停、切应用或最小化清除、离页不补发 |
| 413–419 | 长名省略及悬停、控件显隐、上下边界传递、常态 5 px 和悬停 8 px、14 px 命中区、32 px 最短长度与短轨例外、禁止空轨跳转 |

## 行为缺口

- **WARNING** 原生界面缺独立成果页。145 条 rules 仅有规则交付检查。8 条 partial 另有[公开命令与回环场景](../../../native/tests/contracts/catalog/participants.rs)，核对不同画师、同人多来源、仅 P 参与、零新增和未请求、重复扫描及监控、排除未管理画师。未验证提示生成或去重的实际界面效果。未达到 100 条产品行为覆盖。
- [tests 与 docs 后续对照](astra-b35/supplemental.csv) 新增[双来源重扫中六次交替退出](../../../native/tests/contracts/inventory/dashboard.rs)，复用原两次退出的断言，逐次核对页码、绘制、偏移和纹理上传，统计 Y/D 回环请求。原生 back 不证明浏览器 Esc。未核浏览器 blob、真实封面 HTTP、长时 WAL 和延迟。未穷尽 tests/、docs/ 全库。
- 保留 B34 未关闭项。下一批继续 seq 420–430，尤其定位失败、重试、禁止手动关闭、单条过渡和轨道占位。无新增待裁决项。未改产品、生产服务或数据库，未暂存、提交、发布。

## 验证与 Group 交接

- 隔离构建目录 D:/tmp/r275-astra-b35/target。冷缓存[初检](astra-b35/check-initial.txt)后，[中间检查](astra-b35/check-module-error.txt)发现 Rust 将顶层测试模块同时识别为独立 crate，已移至 notice_rules/mod.rs。[最终 cargo check --tests](astra-b35/check.txt) 使用 --locked --offline -j 4，退出 0 无警告。
- [同步清单](scope-b35.txt) 266 项，新增 1 项改动 3 项。[native-l0](astra-b35/native-l0.txt) 复用 B31 工具，266/266 OK。[仓库 L0](astra-b35/l0/validation.json) 对同一清单逐路径传参，PASS，通用尺寸 checked=0。最大 Rust 文件 19,804 字节，本批改动最大 16,594 字节。既有 Cargo.lock 与指定追加的台账超过 20,000 字节。
- [36 项只读输入](astra-b35/readonly-inputs.txt) 与固定 runner 摘要一致。Group 按清单隔离同步后请核对原 2,718 项、155 个 ledger、8 个参与者及 1 个补充行为用例。预计 2,882 项，含 ledger 595、parity 2,053、其他 234。Astra 未运行任何行为、全量或 release 测试。
