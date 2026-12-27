# B20 纯 Rust 契约测试迁移 · 2026-12-27

基线 c6f2074，Group B19 通过 1094/1094，其中 parity 899。B20 新增 32 个 parity 用例，编译检查和 L0 通过。行为待 Group。未修改产品、既有用例或 Node/Playwright 源件。

## 迁移范围

| 模块 | 新增 | 观测结果与负例 |
| --- | ---: | --- |
| contracts::hotkeys | 9 | 页码框改键后从输入草稿翻页、旧键释放、提交与零值纠正、IME、冲突、取消及保存重置、同会话生效 |
| contracts::hotkeys::preview | 10 | 上一张改键、互换键位、Escape 录入、复用已释放按键、跨作用域同键、录入目标切换及多项重置 |
| contracts::hotkeys::persisted | 13 | 列表改键即时生效与重启、编辑焦点、精确 UID 与空筛选、瀑布流禁止多选及批量下载、完整但不合法的键位表整体回退 |

[逐例来源及定位](astra-b20/contracts.csv) 对照 tests/unit/web/hotkeys.test.js、画师面板 selection 与 510、设置 85、偏好 84 和页码框 38。使用现有临时样本和 headless CLI，按 UI 录入、保存、重新打开，核对页码与首图、预览位置、勾选 ID、下载队列及历史。直接写入隔离样本的键位表仅作启动输入。未引用 JS 实现。

[EA 索引](astra-b20/ea-index.csv) 保留 B19 历史列，与 artifacts/acceptance/effective-acceptance.csv 的 2313 个 ID 差集为空。按 G-CAND-91、G-CAND-531 及 F17-UI-02-PAGE-06-KEY-01 核对，部分关联 EA-85、EA-510-01/02、EA-1001。1001 只关联页码框焦点及改键与默认动作的交互。累计 326 条有映射，1987 条未映射。本轮没有首次映射，映射不计验收。

## 验证与交接

- [最终 cargo check](astra-b20/check-b20.txt) 使用 cargo check --tests --manifest-path native/Cargo.toml --locked --offline -j 4，退出 0，无警告。隔离目录 D:/tmp/r275-astra-b20-20261227/target。check.txt 为准备阶段，check-final.txt 为 29 项时的中间检查。
- [同步清单](scope-b20.txt) 共 209 项，相对 B19 新增三个测试文件，只改动 contracts/mod.rs 注册。新增最大 5256 B，按既有 Cargo.lock 豁免，代码最大 19652 B。[native-l0](astra-b20/native-l0.txt) 209/209，复用 Group 同源门禁程序，源码哈希一致，程序 SHA-256 与 B19 一致。
- [仓库 L0](astra-b20/l0/report.md) 通过。node tools/validate.mjs l0 --path 传入清单全部 209 项，[输入记录](astra-b20/l0/validation.json)。通用尺寸扫描 checked=0，Rust 尺寸由 native-l0 核实。
- 未运行行为测试、全量或压测。Group 按清单同步隔离 runner，预计 Rust 1126、parity 931，分别核对既有 1094 和新增 32。未验证原组合键 Ctrl+Shift+A、Tab 离开、Ctrl+点击、首次加载竞态、偏好导入并发及保存失败。B19 分辨率非法输入和保存失败仍待迁移。
- 沿用相似成员按钮偶发缺失与 Node 并发 WARNING。无新增阻塞或待裁决。未验收、未暂存、未提交、未发布。
