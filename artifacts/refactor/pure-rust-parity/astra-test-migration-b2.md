# 纯 Rust 契约迁移 B2

2026-12-27 · Astra High · 基线 `ece8050` 加 parity / B1 未提交工作树

**代码完成，限定检查通过，行为待 Group 复验。** [同步清单](scope-b2.txt)覆盖完整 native 目录 124 项。[新增契约明细](astra-b2/contracts.csv)逐例列出套件、函数、文件行号、EA、原版测试路径和判定边界。[2313 条索引](astra-b2/ea-index.csv)保留 B1 列，追加 B2 映射。

## B1 失败与改动

[Group B1 报告](group-l3-b1-report.md)记录全量 150/151、parity 28/29。原用例在单线程和单例复跑也失败。[单例帧记录](group-l3-b1-20261227/logs/rust-parity-notices-single.log)中，关闭通知后为 `panel=None`，按 A 后仍为 `panel=None`，因此下一步找不到“重置勾选”。

- [铃铛](../../../native/src/gallery/card.rs)记录打开按钮，[关闭抽屉](../../../native/src/gallery/manage/drawer.rs)将焦点还给该按钮。[画廊键盘分发](../../../native/src/gallery.rs)原先用 `wants_keyboard_input()` 拦截整组快捷键，按钮持有焦点也会命中。现保留焦点恢复，Enter 留给有焦点的控件。普通字母键仍受页码编辑、组合键、录键、详情、浮层与面板约束，分级菜单打开时不触发画廊字母键。
- [原用例](../../../native/tests/contracts/notices.rs)保留通知 → Esc → A → 重置勾选 → 返回的同会话操作及 A01 重要区、清除限制、空页、重启后聚合空和轮次 running 断言。加验已选数从 1 到 0、A01 编号和该画师 selected=0。沿用 B1 的 EA-1043、EA-1052、EA-SUP-01，未重复计入新增。
- **WARNING**　[串行日志](group-l3-b1-20261227/logs/rust-test-serial.stderr.log)另有一次帧描述含 `detail=1 similar=2`，但缺少“相似 #2”，单例复跑通过。详情回执可在绘制后半段到达，帧描述先于可见标签更新。[回放](../../../native/src/gallery/replay.rs)现在只将绘制前后详情 ID 一致的帧计入连续就绪帧。保留真实点击、裁剪、原超时和既有断言。该竞态与历史现象的因果关系仍待复验。
- [主题](../../../native/src/theme.rs)按 [EA-521 首次亮色及明确选择恢复](../../../tests/e2e/shell/theme.spec.js)整改。无有效记录默认亮色，显式 dark 仍恢复为深色。[两项原像素测试](../../../native/tests/gallery.rs)按所需背景调整初始操作，原颜色、布局、页容量断言保留。

## 迁移范围

新增 44 条。43 条关联 60 条有效义务的部分行为，另 1 条为原生设置缩放回归。相对 [B1 索引](astra-b1/ea-index.csv)新增关联 57 条，EA-85、764、765 与 B1 互补。两批去重共关联 110 条，2203 条未在两批映射。以上均为编写和追溯统计，运行通过数和完整等价数均待验。

| 测试入口 | 新增 | 主要可观察结果 |
| --- | ---: | --- |
| download · [originals](../../../native/tests/originals/mod.rs) | 6 | 指定 P 页、原字节和角度、拒绝错误页与地址、在飞去重、取消与相邻页隔离、坏图与成功并存、外删后的独立历史 |
| review_misc · [reverse_search](../../../native/tests/reverse_search/mod.rs) | 4 | 回环请求顺序和内容、首站核实即停、作者不符后继续、不可信链接不跟随、未决状态与指纹更新 |
| parity · [reviews](../../../native/tests/contracts/reviews.rs) | 7 | 通知证据、暂缓与确认、拒绝不串项、归属冲突、无效参与者、杂图批次跳转与处理、文件替换保护 |
| parity · [backup](../../../native/tests/contracts/backup.rs) 和 [packages](../../../native/tests/contracts/packages.rs) | 8 + 2 | 界面只读检查、双向差异、WAL 一致性、损坏与占用拒绝、轮换保护、确认重放拒绝、事务中途失败后复核前后导出并恢复安全副本 |
| parity · [catalog](../../../native/tests/contracts/catalog.rs) | 7 | 仪表盘完整重扫、未管理账号整批拒绝、已选优先、断点与身份、两站同时在飞期间读取监控、429 隔离、P 目录去重和错作者重试 |
| parity · [settings](../../../native/tests/contracts/settings.rs) | 10 | 嵌套宽高筛选保存及放弃、亮暗与布局恢复、全屏退出次序、焦点隔离、快捷键冲突与跨域保存、恢复默认和原生缩放 |

测试复用现有隔离夹具、真实 CLI、可见控件、公开 JSON 回执和文件。SQL 用于合成输入、制造并发写事务与注入写入故障。目录并发用例在两条连接都收到请求、监控读到在飞状态后才释放响应，不以机器吞吐量判定。未修改或删除原版 tests/，未接触实站凭据。

## 本轮检查与交接

| 限定验证 | 结果 | 证据 |
| --- | --- | --- |
| `cargo check --manifest-path native/Cargo.toml --tests --offline --locked` | 首轮与最终均退出 0，最终 1.55 秒 | [首轮](astra-b2/cargo-check.log) · [最终](astra-b2/cargo-check-final.log) · [退出码](astra-b2/cargo-check-final.exit.txt) |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b2.txt` | 退出 0，124/124，最大非锁文件 download.rs 19,608 B | [逐文件结果](astra-b2/native-l0.log) · [退出码](astra-b2/native-l0.exit.txt) |
| `node tools/validate.mjs l0 --path <清单内全部相对路径逗号连接> --evidence artifacts/refactor/pure-rust-parity/astra-b2/l0` | 退出 0，PASS，通用尺寸检查 checked=0，Rust 由 native-l0 覆盖 | [报告](astra-b2/l0/report.md) · [日志](astra-b2/l0.log) · [退出码](astra-b2/l0.exit.txt) |

复用 Astra 隔离编译缓存 `D:/tmp/r275-parity-astra-check-20261227/target` 与离线 GNU 工具链，临时及数据目录在 `D:/tmp/r275-parity-b2-20261227/`。native-l0 使用 Group 已有可执行文件。未执行 cargo test、Node 测试、业务 EXE、L1/L2/L3 或压测。未触生产服务、数据库、快捷方式。未暂存、未提交、未验收、未发布。

**下一步**　Group 按 scope-b2.txt 在固定隔离 runner 同步全部 124 项，含 6 个新模块。执行 Rust 全量并另存证据，本批起不跑 Node 全量。按既有 151 项加 44 项推算共 195 项，其中 parity 63 项，以 Group 实际发现数为准。重点核实 A01、相似成员按钮和原有两项像素测试，保留 B1 失败和 Node 并发 WARNING。

**剩余事项**　P 多页仅覆盖显式页号下载及部分目录行为，EA-646/647 的每页独立卡片、连续排序与全站高清仍未验。跨轮自动续扫、同优先级全 FIFO、导入停发屏障、完整历史快照保留、实站授权与端到端视觉仍缺证据。无新增待裁决。
