# B23 纯 Rust 契约测试迁移

2026-12-27 · main 51451dd · 编译和两项 L0 通过。行为待 Group，未验收、未发布。

## 本批结果

新增 121 个独立 parity 测试，含 106 个表驱动用例、15 个函数测试。涉及 114 条 EA，其中首次部分映射 113 条，补充 EA-LAT-M04-01 一条。测试与 EA 有 135 条唯一关联。多个断言指向同一 EA 时只计一次。

| inventory 子模块 | 测试数 | 可观察行为 |
| --- | ---: | --- |
| browsing | 41 | 浏览、筛选、外链、名单、预览返回和稀疏多页 |
| controls | 46 | 画师、设置、账号、任务、通知与退出确认 |
| original_files | 13 | 已有原图保护、逐页下载、匿名回环请求、待审重开 |
| archives | 4 | 跨目录恢复、只读比较、日常备份和诊断脱敏 |
| authorization | 17 | 16 站凭证交接与隔离、故障线路冷却和恢复 |

只修改 native 测试。inventory.rs 注册五个子模块，operations.rs 和 local_image.rs 复用测试夹具。测试使用临时目录、合成数据、公开 CLI、桌面回放、授权接口和回环 HTTP。SQL 只用于输入准备。没有改动业务代码、生产库、服务或原有 JS 测试。

## 追溯与剩余条件

- [EA 索引](astra-b23/ea-index.csv) 保留 B22 全部列和值，追加 B23、B23TestIds。与[有效矩阵](../../acceptance/effective-acceptance.csv) 的 2313 个唯一 ID、序号、规则和模块一致。累计至少部分映射 535 条，仍未映射 1778 条。
- [本批原文](astra-b23/obligations.csv) 保留各条原始出处、有效要求、后发裁决、原验收计划与历史证据。历史状态只作来源。按 EA 查[断言与行号](astra-b23/contracts.csv)和[逐条验证边界](astra-b23/coverage.csv)。双向核对索引和测试关联，114 条均有边界说明。表格用例以行定义传入 EA，失败信息包含 EA。共享场景按各条断言定位。
- 新增来源包括 tests/integration/phase4/phase4-resolution-filter-view.test.mjs 的未知尺寸重判、tests/unit/backup/35-no-second-original-copy.test.js 和 68-no-diff-file-export.test.js 的文件边界，以及 docs/isolated-oauth-account-login-requirement-20261225.md 与 tests/unit/platform/1098-gallery-credential.test.js 的凭证类型隔离。未将这些文件的其他要求计作已覆盖。
- **WARNING** 界面缺席只证明指定状态下列出的精确标签未显示。条件菜单、后台行为、系统级权限和全部替代入口仍须独立验证。授权使用合成凭证和模拟身份校验，尚未验证真实隔离窗口、内容解析及在线登录。退出用例覆盖确认和取消，未验证实际进程退出。备份恢复尚未核完 DPY 和下载历史。其他缺口逐条见覆盖表。
- 沿用 B22 相似成员按钮偶发缺失、站点限流口径差异和 Node 并发 WARNING。tests/、docs/ 后续义务仍需继续核对。所有本批 EA 按部分映射登记，未宣称完整履约，无新增阻塞或待裁决。

## 验证与交接

- [最终编译](astra-b23/check-final.txt) 通过，无警告。执行 `cargo check --tests --manifest-path native/Cargo.toml --offline --locked -j 4`，独立构建目录 D:/tmp/r275-astra-b23-20261227/target。
- [同步清单](scope-b23.txt) 221 项，新增文件最大 9102 B。复用 Group 同源门禁，已比对源码 SHA-256 与 B22 报告中的程序哈希。[native-l0](astra-b23/native-l0.txt) 221/221 通过，代码最大 19652 B，Cargo.lock 沿用既有豁免。
- [仓库 L0](astra-b23/l0/report.md) 通过。[验证记录](astra-b23/l0/validation.json) 包含清单全部 221 个路径，逐一传给 `node tools/validate.mjs l0 --path`。通用尺寸检查 checked=0，Rust 文件由 native-l0 检查。
- Astra 未运行行为、全量或 release 测试。Group 按清单隔离同步，以 [B22](group-rust-b22-report.md) 的 1237 项、parity 1042 项为基线，预计 B23 共 1358 项、parity 1163 项。核对新增 121 个唯一 TestId 和既有回归，失败按关联表反查。未暂存、未提交、未发布。
