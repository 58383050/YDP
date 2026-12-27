# B21 纯 Rust 契约测试迁移 · 2026-12-27

基线为 main 的 8a9840f。B20 的 1126/1126 是 Group 历史结果。本轮新增 21 个 parity 用例，编译与 L0 通过，行为待 Group 验证。未改产品或 Node、Playwright 源件。

## 迁移范围

| dimensions 子模块 | 新增 | 补充的观测点 |
| --- | ---: | --- |
| measurements | 9 | 单边缺失时暂放、逐张补测与纠正、同帖版本接替、Y/P/D 代表切换和最后一个达标来源消失 |
| combined | 8 | 从设置同时修改隐藏名单和尺寸规则，核对取消、清空、反选、总开关、单条件开关、空结果恢复和重开后的明细顺序 |
| reflow | 4 | 页首、页尾按不同次序补测，核对完整页卡片 ID、尾页消失、同帖去重、替代来源按自身时间跨页移动 |

[逐例来源和行号](astra-b21/contracts.csv) 对照第四阶段模型、视图集成、设置面板、黑名单和分页测试。复用临时样本及 headless CLI，单边未知用 769x 或 x769 等不完整尺寸表示。补测通过改变隔离样本输入后重新打开视图模拟，未验证在线抓取回调。只断言页面、详情、剪贴板与设置操作结果。除三个新增文件外，仅在 dimensions.rs 注册模块并将 editor.rs 的既有编辑辅助函数开放给同级用例。

[EA 索引](astra-b21/ea-index.csv) 保留 B20 历史列，与有效矩阵 2313 个唯一 ID 差集为空。部分补充 LAT-M04-01、G-CAND-04（seq 4 的 EA-4-01/02）、G-CAND-119/120（seq 112/113）。首次映射 0，累计映射 326，未映射 1987。映射不代表验收。

## 检查和交接

- [最终编译](astra-b21/check-final.txt) 使用 cargo check --tests --manifest-path native/Cargo.toml --locked --offline -j 4，退出 0，无警告。独立构建目录 D:/tmp/r275-astra-b21-20261227/target。[准备阶段](astra-b21/prepare.txt) 在 combined 文件写完前报 E0583，补齐后[检查通过](astra-b21/check-b21.txt)，随后错开分页样本的发布时间并重新检查。
- [同步清单](scope-b21.txt) 共 212 项，较 B20 新增 3 项、修改 2 项。[native-l0](astra-b21/native-l0.txt) 212/212，通过。复用 Group 同源门禁程序，源码哈希一致。新增最大 3934 B，全包代码最大 19652 B，Cargo.lock 沿用豁免。
- [仓库 L0](astra-b21/l0/report.md) 传入清单全部 212 个路径，node tools/validate.mjs l0 --path 通过。[输入记录](astra-b21/l0/validation.json) 中通用尺寸扫描 checked=0，Rust 尺寸由 native-l0 核实。
- 未运行行为测试、全量或 release 测试。Group 按清单隔离同步，预计 Rust 1147，parity 952，分别核对既有 1126 和新增 21。
- 仍缺非法条件树写入拒绝、非法像素、读写失败、在途回执与偏好导入竞态。预置异常数据再读取无法证明写入被拒绝。B20 组合键、Tab、Ctrl+点击和首次加载竞态继续保留。沿用相似成员按钮偶发缺失及 Node 并发 WARNING。无新增阻塞或待裁决。未验收、未暂存、未提交、未发布。
