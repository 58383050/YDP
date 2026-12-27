# B14 · 原生契约迁移与产品整改

2026-12-27，基线 3724197。用户确认 B13 已推送，Group 门禁 Rust 808/808、parity 653/653 通过。B14 新增 **60 项 parity 契约**，编译和两项 L0 通过。**尚未执行行为测试，待 Group 验证。**

## 迁移与整改

| 模块 | 新增 | 主要原版依据与本轮断言 |
| --- | ---: | --- |
| marker_actions | 23 | seq 751–754、757、759–761。真实右键、确认、取消、Esc、翻页键、抽屉快捷键和右侧通知区。检查拒绝前后四张 DPY 表的导出差异、确认后当前页与重开后的严格过滤、跨画师及跨平台部分成功、无边界、账号全集变化和陈旧重试。 |
| route_limits | 13 | seq 93、212、239、819、821。通过 crawl timeline 输入请求和响应事件，检查 18 站起始间隔、P 图片与 API、独立端口、迟到响应、代理故障、直连、Retry-After 秒数、UTC 闰日及非法日期。 |
| recovery | 10 | seq 46、773。缺库、缺表、外键孤儿、CHECK 损坏、转换进度越界或重复、截断页、目标旁文件冲突、失败后重选、损坏主库旁显式恢复指定快照。 |
| grant_scope | 10 | seq 839、1097、1098。公开授权接口与桌面命令，合成凭据跨站、端口、目录和 UID 隔离，重复申请、到期边界、撤销后回调、拒绝权限、重开和刷新。 |
| revoke | 4 | seq 1097。账号管理二次确认、取消、重开、写失败回滚。读取公开备份中的账号、凭据及端口关系，确认同 UID 异站、同站异 UID 和独立 Y 端口留存。 |

[逐项对应原版测试、Rust 用例和行号](astra-b14/contracts.csv) · [2313 条 EA 增量索引](astra-b14/ea-index.csv)。保留 B1–B13 的列，新增 B14 和 B14TestIds。60 个测试 ID 唯一，本批部分关联 18 条，其中 12 条首次关联，累计 312/2313，还有 2001 条未映射。关联表示行为交集，不代表该条全部义务通过。

### DPY 写入和重试

- 瀑布流卡片右键选择“设置历史标记点”，确认后进入通知抽屉。A15 的“重试该批失败项”再次要求确认。弹窗期间阻止快捷键、翻页和边缘悬停抢占。无自动刷新、无撤销入口。回放新增 right-click=x,y，发送 egui 真实次键事件。
- 桌面与 CLI 共用 review mark WORK SITE PID confirm 和 review retry-marker BATCH confirm。首次按当前勾选画师及非归档平台展开，使用所点展示来源的作品、站点、PID 读取发布时间。每个目标按不晚于锚点的已发布作品取边界。没有可用边界时不落标记。账号不足时保留旧标记并返回失败 UID。重试复用原日期、决定序，重新读取账号全集，与 A15 共用最新有效失败项查询。
- **实现假设**　原版 fast-shell 的 accountBoundaryOf 为空。原生端采用本地账号 first_full_done 作为首次全量抓取完成依据，不请求外站。无可展开账号时返回 dpy_account_provider_unavailable 且不写计算记录。该场景与原版“有账号但未装配提供方”的 503 仅部分对应。尚未证明本地完成标记等价于按锚点逐账号远端核验。既有缺锚点记录只显示提醒，历史 running 恢复和大选集写事务耗时待验证。

### 调度、凭据与恢复

- 原版 tests/unit/platform/821-start-rate.test.mjs 和 docs/work-dedup-strategy.md 要求 R34 每端口独立 1000 ms。移除 Rust 跨端口共用时钟。已有 native/tests/crawl.rs 同一项改为同端口 999 ms 拒绝、1000 ms 放行，新增独立端口同时起步与单口 429。时序回放不证明实网吞吐或多进程调度。
- 普通 P、D 已保存账号可确认移除本机授权，单事务停用账号、解绑关联端口、移除对应凭据。图库账号保留可逆停用语义，Bilibili 继续走本机凭据库。未接入远端失效自动探测、跨进程会话撤销或真实登录。未实际操作用户账号。
- 数据库测试使用显式选择快照恢复到新路径，保留损坏库。启动恢复界面、下次启动替换和 Windows 文件占用未覆盖。

## 验证证据和交接

| 入口 | 结果 |
| --- | --- |
| cargo check --manifest-path native/Cargo.toml --tests --offline --locked | [首次](astra-b14/check.txt) SQLite 无法直接读取 usize，改为读取失败 UID 并计算成功数。[第二次](astra-b14/check-2.txt) 抽屉借用冲突，合并确认状态并缩短借用。[第三次](astra-b14/check-3.txt) 与 [最终](astra-b14/check-4.txt) 退出 0，无警告。 |
| native-l0.exe [scope-b14.txt](scope-b14.txt) | [184/184 通过](astra-b14/native-l0.txt)。除 Cargo.lock 外最大 19,635 B，新增模块最大 10,240 B。 |
| node tools/validate.mjs l0 --path 清单内逗号分隔路径 --evidence artifacts/refactor/pure-rust-parity/astra-b14/l0 | [PASS](astra-b14/l0/report.md) · [日志](astra-b14/validate.txt)。通用尺寸检查 checked=0，Rust 尺寸由 native-l0 检查。 |

复用 tmp/step22-astra 离线工具链及 Zig，构建和临时目录隔离在 D:/tmp/r275-parity-astra-b14-20261227。未运行 cargo test、原版测试、性能压测或生产服务，未接触生产库。未暂存、未提交、未发布。

**Group 下一步**　按清单同步 184 项，含新增 5 个测试模块及 review/marker.rs、gallery/manage/marker.rs。每例使用独立 TempDir。预计 Rust 868 项，其中 parity 713 项。请分列原 808 项和新增 60 项，单列 R34 旧用例修订、右键确认及 A15 重试、凭据回滚、损坏库恢复结果。保留相似成员按钮偶发缺失和 Node 并发 WARNING。实机全屏、系统剪贴板、图片链路乱序及超时仍待核验。无新增待裁决，B14 未验收。
