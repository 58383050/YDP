# B30 纯 Rust 契约迁移

基线 main `7f8d084`。[B29 复跑](group-rust-b29-report.md)为 1,935/1,935，通过数仅属 B29。B30 新增 118 个 parity 测试入口，121 条 EA 首次部分关联，另补 EA-514-03、EA-SUP-11 和 EA-SUP-13。**静态通过，行为未运行，尚未验收。**

## 测试范围

|模块|新增入口|本轮断言|
|---|---:|---|
|[issue_boundaries](../../../native/tests/contracts/issue_boundaries.rs)|38|三条待归档账号归属两位画师，第三位仅有新站图。逐行操作筛选、勾选、切页、模拟时间、键盘焦点和滚轮，比较通知记录与保存的勾选集。仅关联 S04 明确规定的 F17 隔离侧。|
|[artist_boundaries](../../../native/tests/contracts/artist_boundaries.rs)|23|同号跨站、同站多号、归档账号、共享别名、伪造主机、社团 UID 冲突、连续同名建档与重复提交。按建档返回 ID 检查两种偏好下的勾选和归属。|
|[surface_boundaries](../../../native/tests/contracts/inventory/surface_boundaries.rs)|47|400、560、1200 逻辑像素下的快捷操作、阅读位置、目录任务、账号和数据管理、审核入口、取消的收藏写入和作品池入口。使用既有 screens 表驱动断言。|
|[priority_boundaries](../../../native/tests/contracts/priority_boundaries.rs)|10|八组来源可用性、失效和名称证伪组合，检查图片、名称、标签、封面字节和下载历史。另核对横幅确认与归档结项后的跨进程读取。|

仅使用独立 TempDir 下的合成数据、无头桌面、公开 CLI、SQLite 持久结果和文件字节。未改产品、JS 测试、冻结件、生产库或并行截图。新增 4 个 Rust 文件，原有 2 个文件只登记模块。

## 映射与依据

[累计索引](astra-b30/ea-index.csv)逐单元格保留 B1–B29，2,313 条中 1,315 条已有测试关联，998 条未映射。首次关联按模块分为 B04 50、B03 31、B10 16、B05 11、B07 6、B11 5、B00 2。[断言表](astra-b30/contracts.csv)回读 136 个位置，涵盖 118 个唯一入口和 124 个 EA。表驱动行把 ID 传给断言，行号定位输入和预期。多处断言、重复场景和同一条款不重复计为新增义务。

[矩阵原行](astra-b30/obligations.csv)保留所涉 124 条的全部 13 列，包括原始序号、条件、例外、禁止项、负例、历史证据和后发裁决。历史状态仅供追溯。[观察点与缺口](astra-b30/coverage.csv)列出各行实际断言及未测边界。原文中未被断言直接检验的内容继续待补。

[原件对照](astra-b30/sources.csv)有 116 条逐字一致。4 条差异按有效矩阵处理，465-01 移除抓取日期，465-02 与 500-02 排除 K，513-01 按 LAT-ACCT-03 要求使用写后主名，回执仍待验。另 4 条定位至维护台账第 111、338 行和决策台账第 30、32 行。图片沿用 Y>P>D，名称沿用 Y>D>P，标签分类站优先并沿用图片顺序。

## 后续新增要求及缺口

- [新站与勾选裁决 §1.3、§2.3](../../../docs/new-site-banner-selection-and-split-diagnostics-20261225.md)及[横幅集成契约](../../../tests/integration/waterfall/new-site-banner-contract.test.mjs)对应 `new_site_acknowledgement_is_not_a_sort_or_selection_change`。检查首屏静默、重复作品排除、后台画师隔离、补看中断不确认、两种退出恢复原页、只推进当前画师水位。未测实时推送和 HTTP 非法页码。
- [导入偏好契约](../../../tests/integration/settings/import-select-only-new-artist.test.mjs)对应 `consecutive_same_name_additions_follow_the_saved_import_preference` 和 `reserved_society_uid_rejects_creation_before_exclusive_selection`。覆盖独立建档时开关双态、失败和重试。旧默认勾选规则受后发偏好限制。未覆盖全部建档入口及偏好包往返。
- [SUP-11](../../../tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js)与[SUP-13](../../../tests/integration/artist-panel/sup-13-restart-snapshot.test.js)对应 `reviewed_archive_exit_does_not_rewrite_other_persistent_records`。比较真实结项后 11 张表、偏好键、文件字节和重开搜索状态。未测在线归零自动退出及全部历史字段。
- [来源事务契约](../../../tests/integration/settings/515-priority-transaction.test.mjs)仅覆盖已落库顺序的消费结果。未测三套草稿、拖放、写失败回滚与主名持久重算。[短链契约](../../../tests/integration/b12/831-short-link-endpoint-trust.test.mjs)仅测仿冒主机负例，未测可信跳转和最终 UID。

**WARNING** 当前 Rust 抓取面板缺少独立四页的交互入口。本批未验证 S04 新增画师提示生成、真实倒计时、定位、动画和滚动条。F17 既有待办保持不能证明新增提示可用。窄屏命中不能证明渐隐、拖动吸附或触控。实例复制入口不能证明完整图库迁移。其余后发条件和 B29 未结项继续保留，未认定全量履约。

## 静态验证与交接

- [cargo check --tests](astra-b30/check.txt) 使用离线锁定依赖和 4 作业，构建目录 D:/tmp/r275-astra-b30/target，最终退出 0，无警告。
- [同步清单](scope-b30.txt)含 253 个路径和当前字节数。[native-l0](astra-b30/native-l0.txt)使用 B29 可执行文件副本，253/253 通过。新增文件最大 9,182 字节，全部 Rust 文件最大 19,804 字节。Cargo.lock、累计索引、原文证据 CSV 与既有台账为非代码文件，部分超过 20,000 字节。
- [仓库 L0](astra-b30/l0/validation.json)以清单全部路径逐个传入 --path，结果 PASS，通用尺寸 checked=0。Rust 尺寸由 native-l0 核查。
- Astra 未运行单项行为、全量或 release 测试。待 Group 按清单隔离同步并执行全量，预计 2,053 项，其中 parity 1,819 项。无新增环境阻塞或待用户裁决项。未暂存、未提交、未发布。
