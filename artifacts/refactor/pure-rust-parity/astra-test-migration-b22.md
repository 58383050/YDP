# B22 纯 Rust 契约迁移

2026-12-27 · 基线 main 7bb46f2 · 编译与 L0 通过，行为待 Group，未验收、未发布。

## 范围与计数

按 B12 旧功能保留与撤销清单组织。使用临时样本库、桌面 headless 可见控件、公开 CLI、授权接口、导出文件与回环 HTTP。SQL 仅设置输入和故障。未改产品、生产数据、服务或 JS 测试。

| parity 模块 | 新增测试 | 观察对象 |
| --- | ---: | --- |
| contracts::inventory | 36 | 账号、待办、仪表盘、设置、阅读入口及被撤销的控件 |
| inventory::ownership | 22 | 登录隔离、绑定、审核、暂缓、抓取范围、筛选 |
| inventory::operations | 16 | 失败分组、诊断、历史、重试与站口计时 |
| inventory::reading | 16 | 页面、图源、尺寸、相似关系、标记、布局及预览 |
| 合计 | 90 | 43 个独立表格行和 47 个函数测试 |

[EA 索引](astra-b22/ea-index.csv) 在 B21 全部历史列后追加 B22、B22TestIds。有效矩阵 2313 个唯一 ID，差集为空。B12 共 166 条，本批涉及 97 条，另 69 条本批未触及。首次映射 96 条，补充 EA-LAT-M06-02 一条。累计至少部分映射 422，仍未映射 1891。所有本批关联按部分映射登记，不以编译或历史 PASS 推定业务通过。

[逐断言定位](astra-b22/contracts.csv) 共 100 组 EA 与测试关联，按 TestId 去重为 90。Path 为表格行或该测试首次带 EA 的断言行。已回读核对 100 行均含对应 EA，测试名均在索引中。[逐条边界](astra-b22/coverage.csv) 列出 97 条实测设计及未证明项。[B12 原文与裁决](astra-b22/b12-obligations.csv) 按验收条款 ID 关联原始出处、条件、例外、计划、历史证据和本轮补充来源。历史证据只用于追溯。CSV 数据台账沿用完整格式，20,000 B 门禁覆盖代码。

## 后续用例与差距

- tests/integration/b12/833-confirm-requires-item-evidence.test.mjs 的空证据、无关审计类型与空白身份字段在归属接口有负例。完整 P UID、D 标签纠正、撤销和记录还原待补。
- tests/integration/b12/857-snooze-keeps-fetch-scope.test.mjs 的正反例检查快照变化及真实本地重扫请求。移出范围须拒绝且无任务、无请求。开机自动建任务路径仍待验证。
- tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs 覆盖跨图返回同页。高清 403 额外要求保留详情且无下载。未穷举像素滚动偏移和并发刷新。
- tests/integration/platform/1097-gallery-account-isolation.test.mjs 与 docs/isolated-oauth-account-login-requirement-20261225.md 补充跨站同 UID 删除隔离、并行 P 登录格式拒收与正确入库。使用合成凭据及模拟身份确认，未验证真实浏览器窗口、全站授权和停用跨重启。
- docs/site-rate-limits.md 的站口边界、短冷却不得覆盖长冷却及图片与 API 独立计时已有部分断言。WARNING 现有 Rust route_limits 用例允许 R34 两口同时启动，文档要求全站合计。G 文档 400 ms 与 EA-LAT-M06-02 的 300 ms 有差异。未将这些差异计入本批通过，需独立核对现行裁决与发送层。
- 缺席断言仅限已打开界面的精确标签，不能证明所有入口、后台调度或进程均不存在。tests/、docs/ 后续义务尚未全量迁完。B20 快捷键、B21 非法输入和竞态、相似成员按钮偶发缺失及 Node 并发 WARNING 沿用。

## 检查及交接

- [最终编译](astra-b22/check-handoff.txt) cargo check --tests --manifest-path native/Cargo.toml --locked --offline -j 4，退出 0，无警告。独立构建目录 D:/tmp/r275-astra-b22-20261227/target。首轮模块未全注册时有未使用导入警告，完整注册后消失。
- [同步清单](scope-b22.txt) 216 项，新增 4 个文件，仅修改 contracts/mod.rs 注册。新增最大 14647 B，全包代码最大 19652 B，Cargo.lock 沿用豁免。[native-l0](astra-b22/native-l0-handoff.txt) 216/216，退出 0，复用 Group 同源程序，已核对门禁源码哈希。
- [仓库 L0](astra-b22/l0-handoff/report.md) node tools/validate.mjs l0 按清单逐项传入 --path，[验证记录](astra-b22/l0-handoff/validation.json) 216 项，PASS。通用 code-size checked=0，Rust 尺寸由 native-l0 检查。
- Astra 未运行行为、全量或 release 测试。Group 以最终清单隔离同步，预计 Rust 1237、parity 1042。分开核对 B21 已通过的 1147 和本批 90 个唯一测试。若失败按 TestId 回查每条 EA。未暂存、未提交、未发布。
