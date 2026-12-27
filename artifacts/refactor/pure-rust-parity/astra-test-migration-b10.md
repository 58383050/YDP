# 纯 Rust 测试迁移 B10 · Astra Medium

2026-12-27，基线 849396d 加 B9 工作区。修正 6 项失败契约，新增 40 项。编译检查及 L0 通过。行为待 Group 复验，未验收、未发布。

## B9 失败归因与修正

[Group B9](group-rust-b9-report.md) 实测 609/615，watermark 9/9。按[原始日志](group-rust-b9-20261227/logs/rust-test.stderr.log)、[样本数据](../../../native/src/sample.rs)、[封面绘制](../../../native/src/gallery/card.rs)及原版布局用例核对，六项均涉及测试前提或参照值。本批未修改产品代码、公共种子或纹理门禁。

| 复验项 | B9 观测 | B10 处理 |
| --- | --- | --- |
| automatic_tracks | 6 对 1 | 样本显式保存六列。移除本例的列数偏好后再跨断点 |
| resizing_back | 6 对 2 | 设置原版自动值 0，再在第二页先放宽后缩窄 |
| shortest_column | 596 对 198.66667 | 固定三列，检查第四、第五张分配到同高的两个短列及左侧优先 |
| missing_dimensions | 0 对 248 | 固定三列，让第四张确实进入第二行 |
| completed_row | 694 对 226 | 原先误把六列中第二列右沿当整行右沿。改以 710 减左右各 8 的实际内容宽为基准，仍检查比例、间距及末行尺寸 |
| tall_cover | missing textured mesh | 原图为 192×176，元数据为 100×2000。按比例居中后首屏与滚动位置均可能只有底色。在隔离库写入匹配比例的 WebP，保留滚动 2500、仅一张可见及实际纹理断言 |

## 迁移范围

| 模块 | 新增 | 契约与原版依据 |
| --- | ---: | --- |
| [paging](../../../native/tests/contracts/paging.rs) | 15 | [固定容量与筛选](../../../tests/unit/b05/112-logical-paging.test.mjs)、[末页](../../../tests/unit/waterfall/paging.test.js)、[加载更多](../../../tests/e2e/waterfall/24-paging.spec.js)。覆盖空集、40/41/81、候选及黑名单空洞、时间排序、追加后跳页。按同一回放的最终帧和几何序列核对页号与成员 |
| [page_input](../../../native/tests/contracts/page_input.rs) | 15 | [整串合法性](../../../tests/unit/web/page-input-model.test.js)、[页码编辑](../../../tests/e2e/shell/38-page-input.spec.js)。覆盖前导零、超界、非法粘贴、零值纠错、草稿方向键、失焦及取消 |
| [columns](../../../native/tests/contracts/columns.rs) | 3 | [断点与覆盖](../../../tests/unit/waterfall/layout-model.test.js)。检查三处断点两侧、手动列数与第二页成员 |
| [layout](../../../native/tests/contracts/layout.rs) | 7 | [比例及缺省尺寸](../../../tests/unit/waterfall/layout-model.test.js)、[横排](../../../tests/unit/web/532-justified-layout.test.mjs)。检查内宽与取整、异常尺寸、双向间距、恰好填满、末行缩放及切回后的矩形 |

[逐项对应](astra-b10/contracts.csv) 含 6 项修正和 40 项新增。沿用 [B9 索引](astra-b9/ea-index.csv)，按[有效矩阵](../../acceptance/effective-acceptance.csv)更新[十批索引](astra-b10/ea-index.csv)。本批部分关联 21 条，首次关联 EA-114、EA-999、EA-1065，累计 290/2313，余 2023 条未映射。未明确对应独立 EA 的布局细节保留原版用例来源。仅验证本地已知结果集的契约设计，未知末页异步等待、迟到回调、IME、实机视觉及滚动锚点仍待覆盖。映射不计通过。

## 门禁与交接

| 入口 | 实测 |
| --- | --- |
| cargo check --manifest-path native/Cargo.toml --tests --offline --locked | [退出 0，1 分 58 秒](astra-b10/cargo-check.log) |
| native-l0.exe artifacts/refactor/pure-rust-parity/scope-b10.txt | [退出 0，164/164](astra-b10/native-l0.log)，除 Cargo.lock 外最大 19,635 B |
| node tools/validate.mjs l0 --path 清单路径逗号连接 --evidence artifacts/refactor/pure-rust-parity/astra-b10/l0 | [PASS](astra-b10/l0/report.md)，[日志](astra-b10/validate.log)。通用尺寸 checked=0，Rust 由 native-l0 检查 |

临时目录 D:/tmp/r275-parity-astra-b10-20261227，复用隔离编译目录 D:/tmp/r275-parity-astra-check-20261227/target 和 Group 既有 native-l0。未执行行为测试、全量测试或压测，未操作生产服务和数据库。未暂存、未提交。

Group 按 [scope-b10.txt](scope-b10.txt) 增量同步 164 项。较 B9 修改 contracts 下 columns.rs、layout.rs、mod.rs，新增 paging.rs、page_input.rs。预计 Rust 655 项，其中 parity 500 项，以 Group 发现为准。请单列六项复验、40 项新增和既有回归结果。六项在复验前仍标记阻塞，保留既有相似成员按钮偶发缺失及 Node 并发 WARNING。无新增待裁决。
