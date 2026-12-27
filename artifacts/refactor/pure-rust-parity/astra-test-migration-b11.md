# 纯 Rust 测试迁移 B11 · Astra Medium

2026-12-27，基线 982680e。[Group B10](group-rust-b10-report.md) 已通过 655/655，parity 500/500，B9 六项复验解除阻塞。B11 新增 60 条契约，完成编译检查与两项 L0。**本批行为未运行，待 Group，未验收、未发布。**

## 契约与产品修改

| 模块 | 新增 | 输入、可观察结果与原版依据 |
| --- | ---: | --- |
| [seeking](../../../native/tests/contracts/seeking.rs) | 13 | [111](../../../tests/unit/b05/111-page-input.test.mjs)、[112](../../../tests/unit/b05/112-logical-paging.test.mjs)、[38](../../../tests/e2e/shell/38-page-input.spec.js)、[24](../../../tests/e2e/waterfall/24-paging.spec.js)。窗口停在第二页，隔离库改变已发布集合。明确刷新与提交同帧发生时检查原页、草稿、准备提示及确认后的页号、首卡和数量。覆盖扩张、收缩、空集、候选、门控、失败重试、取消及切换画师。普通越界跳页继续使用冻结版本。 |
| [composition](../../../native/tests/contracts/composition.rs) | 13 | [38 页码输入](../../../tests/e2e/shell/38-page-input.spec.js)。向实际文本框发送组合开始、预编辑、提交、结束与键盘事件。检查焦点、数字草稿、非法混输、编辑期滚动、零值方向键及按住不连跳。 |
| [folding](../../../native/tests/contracts/folding.rs) | 18 | [逐页身份](../../../tests/unit/waterfall/646-card-identity.test.js)、[强同图](../../../tests/integration/similarity/work-dedup-strong.test.mjs)、[同图选留](../../../tests/integration/waterfall/689-publication-duplicates.test.mjs)。核对来源切换、过滤、分页边界、相同作品不同页、不同作品的已存判定、同平台负例、分数顺序、人工决定与隐藏成员的簇归属。 |
| [live_view](../../../native/tests/contracts/live_view.rs) | 16 | [1068 保位](../../../tests/e2e/waterfall/1068-keep-position.spec.js)、[688 回顶](../../../tests/e2e/waterfall/688-completion-rescroll.spec.js)、[预览返回](../../../tests/e2e/waterfall/preview.spec.js)。先确认第二页滚动超过 500，再核对同页增删、整页迁移、预览返回、普通发布冻结、部分成功、无关画师和相关整轮完成。分别检查偏移量、页号和成员顺序。 |

[逐项清单](astra-b11/contracts.csv) 记录 60 个测试 ID、行号、原版入口与关联 EA。[十一批索引](astra-b11/ea-index.csv) 保留 [B10](astra-b10/ea-index.csv) 各列，对照[有效矩阵](../../acceptance/effective-acceptance.csv)部分关联 25 条，首次关联 EA-115、620、650、1000、LAT-PRIORITY。累计 295/2313，余 2018 条未映射。没有直接对应的细分判例只记原版来源。关联不计通过。

- [导航](../../../native/src/gallery/navigation.rs)与[窗口](../../../native/src/gallery.rs)区分已确认快照和在途读取。按 EA-114/999 与 EA-115/1000，普通跳页不刷新，不触发抓取。允许页码框有焦点时明确按 F5。读取在途时暂存目标与版本，取消、重编辑、切换范围或失败时丢弃旧目标。[前台队列](../../../native/src/interaction.rs)提供在途状态。
- [回放](../../../native/src/gallery/replay.rs)增加首帧观测、同帧 F5 与 Enter、IME、持续按键、偏移输出与空闲时间推进。复用既有 checkpoint，在样本库变更输入，无固定等待。失败夹具只改变临时库的 schema 版本。
- [投影](../../../native/src/sample.rs)在切页前复用 [matrix](../../../native/src/matrix.rs) 的[代表页选择](../../../native/src/matrix/dedup.rs)与[簇投影](../../../native/src/matrix/clusters.rs)。同一作品显示来源仍按 Y>P>D，跨作品同图代表按已有去重规则独立选择。没有新增写入判定或改动下载层。
- [布局](../../../native/src/waterfall.rs)使用作品与图片页身份找回锚点并补偿相对偏移。[管理面](../../../native/src/gallery/manage.rs)在既有空闲角标轮询中读取已选画师的整轮完成序号，[通知抽屉](../../../native/src/gallery/manage/drawer.rs)共用界面时钟。仅相关完成序号前进时自动请求新视图，完成后无论 reordered 真伪都回到全流顶部。普通更新仍冻结。

## 实测与交接

| 允许入口 | 结果 |
| --- | --- |
| cargo check --manifest-path native/Cargo.toml --tests --offline --locked | [最终退出 0，1.87 秒](astra-b11/cargo-check-b11.log) |
| native-l0.exe artifacts/refactor/pure-rust-parity/scope-b11.txt | [退出 0，168/168](astra-b11/native-l0.log)，除 Cargo.lock 外最大 19,635 B |
| node tools/validate.mjs l0 --path 清单内路径逗号连接 --evidence artifacts/refactor/pure-rust-parity/astra-b11/l0 | [PASS](astra-b11/l0/report.md) · [日志](astra-b11/validate.log)。通用尺寸 checked=0，Rust 尺寸由 native-l0 覆盖。 |

隔离临时目录 D:/tmp/r275-parity-astra-b11-20261227，复用 D:/tmp/r275-parity-astra-check-20261227/target 与 Group 既有 native-l0。未运行行为测试、全量测试或性能压测，未触碰生产服务和数据，未暂存、未提交。

Group 按 [scope-b11.txt](scope-b11.txt) 同步 168 项。相对 B10 新增 4 个测试模块，修改注册文件和 11 个产品文件。预计 Rust 715 项，parity 560 项，以 Group 实际发现为准。请单列新增 60 项、既有 655 项，重点复核首次等待帧、组合输入、跨页保位、重复完成信号、同平台桥接，以及原有矩阵重排、通知与新站子集回归。

**剩余边界**　未知末页覆盖本地明确刷新在途，未模拟网络分页、长期超时或多次迟到响应。IME 使用 egui 事件，实机输入法与视觉仍待验证。跨站用例消费已入库的判定，未覆盖仅凭原始内容键或发布页 URL 识别、全源合并及下载联动。整轮完成使用隔离库已提交事实与空闲轮询，未验证真实长任务端到端通知和性能。保留前批 DPY 人工确认与重试、系统剪贴板等余项，以及相似成员按钮偶发缺失和 Node 并发 WARNING。无新增待裁决。
