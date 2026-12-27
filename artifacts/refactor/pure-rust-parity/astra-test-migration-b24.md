# B24 纯 Rust 契约测试迁移

2026-12-27 · main f67a951 · 编译及两项 L0 通过。行为待 Group，未验收、未发布。

## 迁移范围

新增 110 个测试，其中 92 个表驱动用例、18 个独立函数。共 144 条测试与 EA 的唯一关联，涉及 136 条 EA。首次部分映射 135 条，补充 EA-1099。累计 670/2313 条至少有一项映射，1643 条未映射。以上数字按独立 EA 去重，不代表完整履约。

| 测试模块 | 新增 | 主要观测 |
| --- | ---: | --- |
| parity / toolbar | 18 | 桌面坐标命中、页码、全屏、退出取消、仅导航不启动抓取 |
| parity / preferences | 30 | 原设置、账号覆盖与返回、数据管理、移除的选项、失败不报完成 |
| parity / artist_scope | 12 | 搜索、勾选、待办与账号身份、冲突回执和导出差异 |
| parity / adjudication | 9 | 作者证据、来源争议、暂缓与新记录隔离 |
| parity / task_history | 15 | 排队、目标定位、429 延期、错误合并与恢复后原记录 |
| parity / login_switch | 8 | 七站切换账号、拒绝串号与旧票据、禁用站点拒绝 |
| review_misc / reverse_search / handoff | 18 | 三站查询顺序、原作核验、绑定交接、未决留存与内容替换 |

仅修改 native/tests 下两个模块入口，新增七个测试文件。沿用临时实例、合成数据、回环 HTTP 录制、公开 CLI 和桌面回放接口。SQL 仅准备输入。未修改产品、生产数据或既有 JS 测试，未启动生产服务。

## 逐条追溯

- [累计索引](astra-b24/ea-index.csv) 保留 B23 所有列值，追加 B24 和 B24TestIds。逐行比对有效矩阵的 EA、seq、规则与模块。按模块计 B03 43 条、B10 30 条、B04 21 条、B09 19 条、B05 16 条、B02 和 B07 各 3 条、B12 1 条。
- [原文和裁决](astra-b24/obligations.csv) 逐行保留[有效矩阵](../../acceptance/effective-acceptance.csv)全部字段，追加测试 ID、断言行及剩余条件。历史状态仅作溯源。[关联表](astra-b24/contracts.csv)按套件与测试名定位首处断言或表行，[覆盖边界](astra-b24/coverage.csv)逐条说明局限。已核对索引和断言关联双向一致，表驱动行把 EA 传入断言。
- 后发来源包括 tests/unit/phase4/phase4-misc-search-entry-and-original.test.mjs 的最左反查入口与主页交接，tests/unit/phase4/phase4-misc-search-failure-card.test.mjs 的来源失败通知，tests/e2e/artist-panel/phase5-error-history.spec.js 的错误归并和操作目标，以及 docs/isolated-oauth-account-login-requirement-20261225.md 第 3 节的连续换号。只迁移本批可观测部分。

## 验证与交接

- [cargo check --tests](astra-b24/check-final.txt) 最终无警告。使用 native/Cargo.toml、offline、locked、4 个作业，独立目录 D:/tmp/r275-astra-b24-20261227/target。初次 Zig 链接未找到 GNU 库，改用 B23 缓存指纹记录的 rust-lld 与 llvm-dlltool 后通过。
- [同步清单](scope-b24.txt) 228 项。已核对 Group 同源 native-l0 源码及 [B22 报告](group-rust-b22-report.md)的二进制 SHA-256。[native-l0](astra-b24/native-l0.txt) 228/228，新增源码最大 6339 B，全部代码最大 19652 B。沿用 Cargo.lock 豁免。累计索引、原文及关联 CSV 是证据数据，超过 20000 B。
- [仓库 L0](astra-b24/l0/validation.json) 通过。按清单对全部 228 路径逐一传入 node tools/validate.mjs l0 --path。通用尺寸检查 checked=0，Rust 尺寸由 native-l0 检查。
- Astra 未运行行为测试、全量测试或 release 测试。基于 [B23 Group 记录](group-rust-b23-report.md)的 1358 项，预计 Group 隔离复跑共 1468 项，其中 parity 1255 项、review_misc 29 项。请分别核对新增 92 和 18 个测试，以及 125 和 19 条关联。

## WARNING 与剩余工作

全部 136 条均按部分映射登记。桌面坐标只覆盖指定视窗，标签缺席只证明当前可见区域。原七入口前增加后发杂图入口，未覆盖极窄屏、完整主题动效和无障碍。待办重开观察不能证明同屏实时同步。任务诊断保留记录不能证明 S04 完整时间线、分组展开或全部端口监控。审核仍缺可靠撤销和完整归属视图。反查使用合成回环响应，未验线上服务和全部多作者情形。登录未验证真实浏览器隔离和在线授权。余下条件按覆盖表和原文继续迁移，tests/、docs/ 后发义务仍需核查。

沿用既有并发恢复、相似成员按钮、限流口径及 Node 并发 WARNING。无新增阻塞或待裁决。未暂存、未提交、未发布。
