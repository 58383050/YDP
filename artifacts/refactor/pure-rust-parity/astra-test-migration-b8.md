# 纯 Rust 测试迁移 B8 · Astra Medium

2026-12-27 · 基线 `849396d` · [Group B7 记录](group-rust-b7-report.md) 为 509/509。本批新增 62 条 parity 契约。编译与 L0 通过，行为结果待 Group。未验收、未发布。

## 迁移范围

| 模块 | 数量 | 输入与可观察结果 | 原版依据 |
| --- | ---: | --- | --- |
| [closure](../../../native/tests/contracts/closure.rs) | 15 | 从未读页沿运行中成功匹配、准入匹配、已发布簇与自有在盘重复组求闭包。核对循环、多种子、跨组、多页、黑名单断桥、分辨率、失败匹配和未发布页。 | [新站集成](../../../tests/integration/waterfall/new-site-release.test.mjs) · [纯筛选](../../../tests/unit/waterfall/new-site-release.test.mjs) |
| [local_image](../../../native/tests/contracts/local_image.rs) | 13 | 导入文件与已完成下载共用受限路径读取。以解码后的纹理尺寸区分封面和原图，核对替换、截断、越界、缺失、静态 WebP、跨画师与翻页。回环服务记录是否悄悄改用远端。 | [高清读取](../../../tests/integration/preview/hd-fetch.test.js) |
| [watermark](../../../native/tests/contracts/watermark.rs) | 6 | 保持旧窗口快照，在另一连接发布或由第二个进程确认，再恢复旧窗口。核对水位单调、同值幂等、后续批次及返回页。 | [水位竞态](../../../tests/integration/waterfall/new-site-release.test.mjs) |
| [dpy](../../../native/tests/contracts/dpy.rs) | 21 | 严格列表按画师和平台读取边界，保留标记作品、未知日期和标记后首次释放的新站旧图。补扫核对较早尝试、成功回执、在盘及尺寸限制。宽松和新站视图独立，滚动不推进标记。 | [边界](../../../tests/integration/waterfall/dpy-filter.test.js) · [补回](../../../tests/integration/waterfall/756-recovery-filter.test.js) |
| [clipboard](../../../native/tests/contracts/clipboard.rs) | 7 | 设置页全选、粘贴、复制、提交及放弃草稿。核对 CRLF、Unicode 空白、顺序去重、连续替换、重启持久化与视图重建。 | [黑名单交互](../../../tests/e2e/waterfall/blacklist.spec.js) |

[逐项对应表](astra-b8/contracts.csv)含测试名、源码行号、原版入口和部分 EA 关联。[八批索引](astra-b8/ea-index.csv)保留 B1–B7 字段，追加 B8。关联 14 条 EA，首次关联 EA-4-02、751、752、755、756。累计部分关联 281/2313，余 2032 条未映射。并发水位等缺少直接条款的用例留空。映射数量不计作验收通过数。

## 产品与验证边界

- 新站视图按页求可达集合。先剔除未发布、黑名单页，尺寸不合格的远程页可以连接成员但不显示。普通严格视图才应用 DPY。首次入流事实供摘要、未读和 DPY 共用。
- 原图按已完成回执或作品页版本选择。选定本地文件后读盘失败保留占位。黑名单保存和复制共用规范化。回放通过标准输入同步窗口，通过桌面输出命令观察复制，不读取或修改系统剪贴板。
- 测试使用独立临时目录、样本数据库及本机动态端口。检查目录 `D:/tmp/r275-parity-b8-20261227`，复用隔离编译缓存 `D:/tmp/r275-parity-astra-check-20261227/target`。未触生产服务、数据库及只读包。

| 最终入口 | 实测 |
| --- | --- |
| `cargo check --manifest-path native/Cargo.toml --tests --offline --locked` | [退出 0，1.67 秒](astra-b8/cargo-check-b8.log) |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b8.txt` | [158/158，退出 0](astra-b8/native-l0-final.log)，Cargo.lock 沿用豁免。最大非豁免文件为 tests/download.rs，19,635 B。 |
| `node tools/validate.mjs l0 --path <清单路径以逗号连接> --evidence artifacts/refactor/pure-rust-parity/astra-b8/l0-final` | [PASS，退出 0](astra-b8/l0-final/report.md)。通用尺寸 checked=0，Rust 尺寸见 native-l0。 |

前一次 L0 覆盖 60 项版本，最后补入严格模式在盘补回与后页切换两项后重做以上三项。未执行行为测试、全量测试或性能压测。

## Group 交接

按 [scope-b8.txt](scope-b8.txt) 同步 native 全部 158 项，相对 B7 修改 8 项、新增 6 项。预计全量 571 项，其中 parity 416 项，以实际发现为准。请分列新增 62 项和既有 509 项结果，尤其关注运行时 SQLite 查询、窗口确认顺序、剪贴板焦点、普通视图分页和本地原图失败路径。

**进行中**　尚未证明跨平台重复代表页折叠、运行中簇实时重排、DPY 手动确认与重试全流程、系统剪贴板权限及实机视觉。实时补封面、下载长期重试及性能仍待后续验证。**WARNING**　保留历史相似成员按钮偶发缺失和 Node 并发记录。无新增待裁决。未暂存、未提交。
