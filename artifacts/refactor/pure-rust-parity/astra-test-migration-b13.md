# B13 · 原生行为契约迁移与 DPY 通知整改

2026-12-27。基线 52d9bb5，用户确认 Group 已通过 B11–B12 的 Rust 760/760、parity 605/605。B13 新增 48 项，编译与 L0 通过，行为结果待 Group。未运行 cargo test、原版测试、性能压测或生产服务，未接触生产库。未暂存、未提交、未发布。

## 迁移范围

| 模块 | 数量 | 公开输入输出及限制 |
| --- | ---: | --- |
| inflight | 8 | 两名画师共用 Y 回环端口。扣留首个响应，等 crawl monitor 读到第二条持久结果后再放行。覆盖迟到成功、429、503、无效目录、截断、响应头和正文超时、重试仅请求失败画师。后两类超时各等待客户端约 25 秒，不访问公网。 |
| marker_events | 11 | 从 review feed 检查同序重试、新旧决定交错、原批次迟到、画师和平台隔离及画师移除。对翻页、滚动和阅读详情前后的导出包执行公开 inspect，检查四张 DPY 表无变化。 |
| panel_reset | 11 | 别名、UID、真实文件夹时间及同日自然序、隐藏勾选、异常和新站标志、两类重置。搜索发起首帧立即重置或切换已选，检查结果不会污染之后的筛选，不假定线程完成时刻。 |
| shell_state | 10 | 主题与布局持久化、全屏退出层次、编辑焦点、面板快捷键和刷新保页。仅断言应用帧，未验证操作系统窗口切换失败。 |
| transfer | 8 | 真实编辑控件接收 Paste，观察 CopyText、重启名单和作品可见性。覆盖多次替换、追加、取消、空事件、Unicode 和 Windows 换行。未操作宿主剪贴板。 |

[逐项映射](astra-b13/contracts.csv) 记录原版测试、用例名和 Rust 行号。[EA 索引](astra-b13/ea-index.csv) 延续 B12 的 2313 条记录，B13 部分关联 16 条，首次关联 EA-615、EA-753、EA-759，累计 300 条，2013 条尚未映射。原版来源用于追溯，关联只代表所列行为，不能据此认定整条义务通过。

## 产品改动与缺口

原版 src/server/dpy/repository.js 以决定序号优先，同序再比较计算批次。原生 native/src/review/feed.rs 的 A15 查询此前只比较决定序号，同序重试成功仍可能保留旧失败。现按两列依次比较，并排除已移除画师。依据 tests/integration/notifications/1053-dpy-and-candidate-providers.test.js。只调整通知读取，未改写历史标记。待 Group 复验同序成功清除、旧决定晚到和已移除画师三种情形。

- DPY 计算记录作为输入。原生端尚缺可直接驱动的右键确认、拒绝零写、确认提交和主动重试执行链。EA-754 未新增映射，EA-753/759 仅覆盖通知侧。当前画师名展示仍待核对。
- 系统剪贴板读写、权限失败及真实全屏切换需隔离桌面验证。回环测试只覆盖抓取目录，封面、高清和正式下载的乱序及超时仍需独立验证。
- WARNING 沿用前批相似成员按钮偶发缺失与 Node 并发记录。无新增待裁决。

## 验证与交接

1. cargo check --manifest-path native/Cargo.toml --tests --offline --locked [首次](astra-b13/check.log) 和 [最终](astra-b13/check-final.log) 均退出 0，最终无警告。复用 tmp/step22-astra 工具链及 Zig CC/AR，构建和临时文件隔离在 D:/tmp/r275-parity-astra-b13-20261227。
2. Group 既有 release/native-l0.exe 按 [scope-b13.txt](scope-b13.txt) 检查 [177/177](astra-b13/native-l0.log)，退出 0。除 Cargo.lock 外最大 19,635 B，本批新增模块最大 6,707 B。
3. node tools/validate.mjs l0 --path 清单内路径逗号连接 --evidence artifacts/refactor/pure-rust-parity/astra-b13/l0 [报告](astra-b13/l0/report.md) · [日志](astra-b13/validate.log)。退出 0，通用尺寸 checked=0，Rust 尺寸由 native-l0 检查。

Group 按清单同步 177 项，新增上述五个测试模块，更新 native/tests/contracts/ 下的 mod、artists、clipboard 和 native/src/review/feed.rs。测试运行时沿用每例独立 TempDir、sample.db 与高位回环端口。预计 Rust 808 项、parity 653 项，请分列既有 760 和新增 48，单列两项客户端超时及 A15 回归。当前未验收。
