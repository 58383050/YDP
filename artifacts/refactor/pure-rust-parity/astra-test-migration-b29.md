# B29 纯 Rust 契约迁移

基线为 main 的 07a4982，B28 已提交 1,891/1,891。B29 新增 44 个测试入口，扩展 2 个已有入口。首次部分映射 100 条 EA，另补 EA-80。行为未运行，完整履约数待验。未暂存、未提交、未发布。

## 范围和可观察结果

| 入口 | 新增 | 检查对象 |
| --- | ---: | --- |
| download 的 reconciliation | 17 | 12 行归档表覆盖数字档、设备名、非法字符、旋转和双配套文件。另测配套冲突回滚、移动后重扫、错误内容与成功项隔离、同名目录、主动重下收到错版 |
| storage_package 的 portability | 4 | 日备失败后再试、摘要跳过、轮转边界、异机路径、导入前快照和过期预览 |
| parity 的 library_copy | 7 | 两根离线、显式迁移入口、恢复重定位。对原图、旋转、mpkg 和 bin 分别等长篡改，要求拒绝发布，修复后再试 |
| parity 的 preview_lifetime | 5 | 多页反向浏览、坏响应跨会话重取、低预算、来源失效、纯社团数字档 |
| parity 的 source_integrity | 6 | 缺图占位与独立审核、分维度换源、可选站点、尺寸补齐、延迟收录、离线原件 |
| parity 的 task_history | 5 | 失败归并和恢复、任务跳转、保存错误脱敏、A01 状态与簇顺序、页对反向复用 |

另扩展 download 在途取消和 static_formats 的 AVIF、JXL 历史回执。测试使用临时目录下的合成输入、回环 HTTP、CLI、无头桌面、公开接口、SQLite 记录和文件字节。未修改产品、冻结件、生产数据及并行截图。

## 追溯

- [累计索引](astra-b29/ea-index.csv)保留 B1–B28 原单元格。2,313 条中 1,194 条已有测试关联，1,119 条仍未映射。首次关联分布为 B07 27、B03 19、B06 14、B02 14、B04 9、B12 8、B05 5、B10 3、B08 1。
- [矩阵原行](astra-b29/obligations.csv)保留 13 列，包括条件、例外、禁止项、负例和后发依据。[逐项范围](astra-b29/coverage.csv)记录观察点和剩余条件。[断言清单](astra-b29/contracts.csv)回读 244 个测试与源码位置关联，涵盖 46 个入口。表格行传入 EA 标识，部分断言为共享夹具检查。一个入口可验证多条规则，关联数不能作为独立通过数。
- [原件对照](astra-b29/sources.csv)含 102 个来源，EA-91 核对两份。91 处一致，11 处有差异。77、80、516-05、595、1072 采用现行图片 Y>P>D，名称 Y>D>P，标签分类站优先。60 排除 K。566、593 采用后发类 Yande 命名与配套规则。LAT-ADJ-06、LAT-M03-04、LAT-M03-05 对照台账第 35、69、70 行，保留手动重下与版本保护，不引入旧作主动追踪。未取真实私人文件样本。

## tests 与 docs 后发约束

| 依据 | 本批覆盖与限制 |
| --- | --- |
| tests/integration/download/738-redownload-tier-angle-rot.test.js | 旋转及档位联动，校验原字节、配套和冲突回滚。未穷尽旧目录 |
| tests/integration/backup/772-daily-failure-retry.test.js | 两次失败、修复后调用及当日唯一成功。未验证后台调度 |
| tests/integration/image/77-static-avif-chain.test.js、80-static-jxl-chain.test.js 和 docs/jxl-runtime.md | 在既有原字节、解码、指纹、详情链上核对扩展名和历史文件大小。未验证外部解码器部署 |
| docs/work-dedup-strategy.md | 多页对应、反向复用与跨画师隔离。未验证全量存量回补和跨站差分图判定 |

**WARNING** 未覆盖全部后发要求。显式同步不证明自动扫描，整实例还原不证明双库独立迁移和中断续传。未验证完整补回网格和人工错图审核、24 小时缓存及保护、跨日稳定性、S04 页签滚动和动画、真实网络与前台优先级。其余条件见逐项范围，B28 既有缺口仍保留。

## 静态门禁与交接

[cargo check --tests](astra-b29/check-verified.txt) 离线锁定依赖，4 作业，独立目录 D:/tmp/r275-astra-b29/target，无警告。[同步清单](scope-b29.txt)共 249 个路径，较 B28 新增 6 个文件，修改 4 个已有文件。[native-l0](astra-b29/native-l0-final.txt) 使用 B28 可执行文件副本，249/249 通过。[仓库 L0](astra-b29/l0-final/validation.json)通过，通用尺寸 checked=0。Rust 文件由 native-l0 核查，最大 19,804 字节。既有 Cargo.lock、累计 CSV、证据原文和台账属于非代码文件，部分超过 20,000 字节。

未运行单项行为、全量或 release 测试。待 Group 按清单隔离全量复跑，预计 1,935 项，其中 parity 1,701 项。无新增环境阻塞或待裁决项。尚未验收。
