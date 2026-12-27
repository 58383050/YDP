# 纯 Rust 契约迁移 B3

2026-12-27 · Astra High · 基线 `ece8050` 与 parity、B1、B2 未提交工作树

**两条审核失败的共同显示问题已修正，新增 50 条契约。编译检查和两项 L0 通过，运行结果待 Group 复验。** [完整同步清单](scope-b3.txt)列出 native 全部 129 个文件的相对路径和实际字节数。

## B2 的两条稳定失败

[Group B2 记录](group-rust-b2-report.md)为 193/195，以下两例在全量、串行和单例中均报 `没有可见控件 source_conflict · 22`。

- [opening_evidence_and_deferring_preserves_the_exact_issue_until_confirmation](../../../native/tests/contracts/reviews.rs#L14) 要求打开依据、暂缓后保留原证据、确认后移出待办并拒绝再次裁决。
- [rejecting_one_conflict_does_not_decide_a_different_record](../../../native/tests/contracts/reviews.rs#L56) 要求拒绝 222 后仍精确显示 22，且被拒绝的 222 不再显示。

[审核表](../../../src/server/db/migrations/002_attribution.sql#L13)将 subject_key 定义为非空文本。[待办查询](../../../native/src/review/moderation.rs#L7)把它作为 JSON 字符串返回。旧标题直接格式化整个 JSON 值，显示成 `source_conflict · "22"`。[回放](../../../native/src/gallery/replay.rs#L43)对实际绘制的文字做全等匹配，因此两例都在标题处停止。

[审核界面](../../../native/src/gallery/notices.rs#L243)现在直接显示字符串内容，保留前导零。展开“查看依据”的控件也按审核记录 ID 区分，避免同一列表的同名控件共用展开状态。新增 [22 与 0022 同屏回归](../../../native/tests/contracts/decisions.rs#L16)，核对两条标题、单条证据和收起后待办不变。保留原两个用例、回放匹配规则、审核裁决逻辑和存储结构。涉及 EA-1103、EA-495-02、EA-499-02、EA-494-01/02。

## 新增范围

| 套件与模块 | 新增 | 重点断言 |
| --- | ---: | --- |
| parity · [decisions](../../../native/tests/contracts/decisions.rs) | 9 | 相近编号的依据隔离、专项审核与空证据拒绝、候选确认和拒绝、归档逐项递减、写审计失败回滚 |
| parity · [reminders](../../../native/tests/contracts/reminders.rs) | 7 | 缺源暂缓的画师和站点隔离、到期及已处理例外、非法请求、备份恢复、导入旧记录不能缩短当前期限 |
| parity · [feed](../../../native/tests/contracts/feed.rs) | 9 | 按画师与原因归并失败、恢复和完成、C04 网络边界、DPY 决定取代、有效 404、分组未读与复发顺序 |
| parity · [reader](../../../native/tests/contracts/reader.rs) | 14 | 末页与输入焦点、超长页码和非法粘贴、勾选重置、封面缺失、来源日期、跨页簇、黑名单、分辨率、预览快捷键及旋转 |
| download · [archive](../../../native/tests/archive/mod.rs) | 11 | 五站文件名、UTF-8 240 字节边界、图源与画师名优先级、同名文件保护、等待去重、重启后恢复、同尺寸静态版本选择 |

[逐例表](astra-b3/contracts.csv)列出 50 个测试 ID、行号、原版参考路径、判定范围和 EA。参考路径去重后为 54 个文件。用例通过可见文字、真实指针与按键回放、CLI、公开会话接口、导出结果和文件字节断言。SQL 用于构造输入、模拟外部状态变化及注入写入失败。下载夹具仅用动态回环端口和合成图片。原版 tests/ 未改动。C04 用例验证已知任务事实如何生成通知，未模拟真实断网。

[累计索引](astra-b3/ea-index.csv)保留 B1、B2 各列，按有效验收矩阵的 2313 个 ID 追加 B3 列。本批部分关联 62 条，其中 40 条此前未映射。三批累计部分关联 150 条，剩余 2163 条未映射。索引记录测试关联，不计作验收通过，历史列保留各批编写时的状态。

## 限定检查

| 命令 | 本批结果 | 证据 |
| --- | --- | --- |
| `cargo check --manifest-path native/Cargo.toml --tests --offline --locked` | 两次均退出 0，最终 1.44 秒 | [首轮](astra-b3/cargo-check.log) · [最终](astra-b3/cargo-check-final.log) · [退出码](astra-b3/cargo-check-final.exit.txt) |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b3.txt` | 退出 0，129/129 OK。按既有规则 Cargo.lock 豁免，最大非豁免文件 native/tests/download.rs 为 19,621 B | [逐文件日志](astra-b3/native-l0.log) · [退出码](astra-b3/native-l0.exit.txt) |
| `node tools/validate.mjs l0 --path <清单中全部路径逗号连接> --evidence artifacts/refactor/pure-rust-parity/astra-b3/l0` | 退出 0，PASS。通用尺寸检查 checked=0，Rust 尺寸由 native-l0 检查 | [报告](astra-b3/l0/report.md) · [日志](astra-b3/l0.log) · [退出码](astra-b3/l0.exit.txt) |

复用 Astra 离线 GNU 工具链、隔离缓存 `D:/tmp/r275-parity-astra-check-20261227/target` 和 Group 既有 native-l0 可执行文件。临时和数据目录位于 `D:/tmp/r275-parity-b3-20261227/`。未运行任何行为测试、业务 EXE、release 构建、全量测试或性能压测。未触及生产服务、生产数据库或快捷方式，未暂存、未提交、未验收、未发布。

## 交接与剩余事项

Group 按 [scope-b3.txt](scope-b3.txt) 同步固定隔离 runner。相对 B2 新增上表 5 个模块，另更新 `native/src/gallery/notices.rs`、`native/tests/contracts/mod.rs`、`native/tests/download.rs`。预计 Rust 全量 245 项，其中 parity 102 项，以 Group 实际发现为准。请单列两条原失败和新增相近编号用例的结果，保留 B2 失败证据。

**阻塞**　B2 两例尚无修复后的运行结果。**WARNING**　历史相似成员按钮偶发缺失与 Node 并发记录保留。**剩余**　多页独立卡片、全站高清与实站授权、跨轮续扫、导入期间停发及端到端视觉仍需后续批次核对。本批无新增待裁决项。
