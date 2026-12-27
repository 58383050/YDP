# 纯 Rust 契约迁移 B6

2026-12-27 · Astra High · `ee9a834` 加未提交的 B5 工作树

**排序回归已完成代码修复，原失败断言保持不变。新增 72 个 Rust 契约，编译检查与两项 L0 通过。行为结果待 Group。**

## 排序回归

[Group B5](group-rust-b5-report.md) 全量 386/387，唯一失败为 [sources 原例](../../../native/tests/contracts/sources.rs#L185)。样本中作品 1 和 2 同簇，1 是锚点。高度下限 900 排除 1 的 899，保留 2 的未知尺寸和 3 的 900。B5 仍将 1 加入排序键集合，按尺寸选择来源时却找不到 1 的达标版本。于是 2 继承空日期，排在有日期的 3 后面。原例还要求 2 补录为 899 后只剩 3。

[瀑布流快照](../../../native/src/sample.rs) 现在只为展示页选取来源。上传日期、站点优先级和数值 PID 取自同一行。它与[相似轮完成时的顺序比较](../../../native/src/matrix/clusters.rs)共用 [matrix 导出](../../../native/src/matrix.rs)的 `visit_blocks`。先按可见页建立时间序列，再以完整簇为单位分页。仅剩一页时使用该页自己的位置。多页簇按最新合格新图时间定位，同刻按可见顺位稳定排列。无合格时间时保留可见锚点，锚点被滤除则使用首个可见成员。保留 B5 可见锚点本身缺日期时整簇排尾的契约，seq 644 仍为撤题。

原例预期仍为 `count=2 first=2`，打开后依次看到 Y 2、400x900 和 `detail=3`。新增反例让 2 的实际达标来源为 P 且晚于 3，期望依次看到 3、2、4，防止强行按作品编号排。影响范围包括筛选、相似簇、预览顺序、40 张分页边界和相似轮重排判断。两入口的候选集生成仍由各自的展示和轮次范围决定。

## 本批迁移

[逐例清单](astra-b6/contracts.csv)记录套件、完整测试名、Rust 行号、原版参考、EA 和断言边界。共引用 39 个原版测试文件，原版 `tests/` 未改。夹具只在隔离目录输入合成数据，断言使用桌面回放、CLI 回执、回环 HTTP 和文件字节。

| 套件与模块 | 新增 | 主要断言 |
| --- | ---: | --- |
| parity · [placement](../../../native/tests/contracts/placement.rs) | 15 | 黑名单、下载、尺寸、门禁隐藏锚点，来源变更，合格新图、同刻多簇、全簇视图、分页与新完成轮 |
| parity · [dimensions](../../../native/tests/contracts/dimensions.rs) | 12 | 长短边 1700/770，等号、嵌套、禁用、取反、逐来源选择、补录重判及设置重启 |
| parity · [arrivals](../../../native/tests/contracts/arrivals.rs) | 12 | 新站首页静默、未读时间边界、重复收录、部分发布、跨页返回、画师筛选与徽标 |
| parity · [progress](../../../native/tests/contracts/progress.rs) | 11 | 历史折叠、跨次隔离、失败原因、单图停止、待源进度、重复意图与排队顺序 |
| parity · [viewer](../../../native/tests/contracts/viewer.rs) | 10 | 占位可点击和元数据、图片切换、外链、旋转与缩放、快捷键重映射及损坏偏好 |
| download · [receipts](../../../native/tests/receipts/mod.rs) | 12 | 本次及持久回执、外删和还原、同内容共享、相似图独立、截断流、在途进度与并行完成 |

## 下载面板整改

按 seq 718、733、739 和[原版面板契约](../../../tests/unit/download/718-733-739-panel-history-ui.test.js)，[桌面抽屉](../../../native/src/gallery/manage.rs)展开“本次完成记录”时继续显示运行和失败项。原先切换到持久历史会隐藏在办任务，并展示上次已完成项。现在抽屉只消费本次面板，管理端仍可通过 `download history` 查询持久记录。[下载队列](../../../native/src/download/queue.rs)通过已有本地登记返回本次成功项的存在状态，外部删除经同步确认后，[卡片](../../../native/src/gallery/card.rs)和完成项可显示“图片已删除”。不在界面每次轮询时扫描磁盘。单图停止按 seq 714、737 后发裁决，保留其他任务。

## 追溯与验证

[六批索引](astra-b6/ea-index.csv)沿用 [B5](astra-b5/ea-index.csv) 全部 2313 行和历史列，追加 B6、B6TestIds。部分关联 51 条 EA，其中 20 条首次关联，累计 270/2313，余 2043 条未映射。7 个新站专项用例只列原版来源，未硬配 EA。关联不计为通过。

| 本轮执行 | 结果 | 证据 |
| --- | --- | --- |
| `cargo check --manifest-path native/Cargo.toml --tests --offline --locked` | 两次退出 0，最终 1.75 秒 | [首次](astra-b6/cargo-check.log) · [最终](astra-b6/cargo-check-final.log) · [退出码](astra-b6/cargo-check-final.exit.txt) |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b6.txt` | 148/148 OK，退出 0。Cargo.lock 按既有规则豁免，最大非豁免文件 native/tests/download.rs 为 19,635 B | [日志](astra-b6/native-l0.log) · [退出码](astra-b6/native-l0.exit.txt) |
| `node tools/validate.mjs l0 --path <清单相对路径逗号连接> --evidence artifacts/refactor/pure-rust-parity/astra-b6/l0` | PASS，退出 0。工作树、暂存差异检查通过，通用尺寸 checked=0，Rust 尺寸由 native-l0 覆盖 | [报告](astra-b6/l0/report.md) · [日志](astra-b6/l0.log) · [退出码](astra-b6/l0.exit.txt) |

隔离数据和临时目录在 `D:/tmp/r275-parity-b6-20261227/`。复用 Astra 编译缓存 `D:/tmp/r275-parity-astra-check-20261227/target` 和 Group 隔离目录内现有 native-l0。未运行任何行为测试、全量测试、发布构建或压测，未启停生产服务或操作生产库。

## Group 交接

按 [scope-b6.txt](scope-b6.txt) 同步全部 148 项到固定隔离 runner。相对 B5，变更 6 个产品文件、2 个测试入口，新增 6 个模块。按 B5 基线推算 Rust 459 项，其中 parity 304 项，另有 12 个新增用例在 download 套件。以 Group 实际发现和运行结果为准。请单列原失败用例、B6 新增项和其余基线结果，尤其检查 B5 缺日期锚点、同 PID 页序、相似轮重排通知和下载历史隔离。

**待验证**　原失败项和 72 项新契约均未运行。**进行中**　新站完整相似簇穿透与并发已读、缺封面无刷新自动补齐、下载断网长期重试、实机视觉及其余迁移仍需覆盖。重开补齐仅证明预期位置，不能证明实时替换。**WARNING**　保留历史相似成员按钮偶发缺失及 Node 并发记录。无新增待裁决。未验收、未暂存、未提交、未发布。
