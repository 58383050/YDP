# 25 组混合历史目录逐文件处置报告（Group）

> 状态：已按原 25 组精确范围完成逐文件分类、普通历史源码归档、可再生产物清理和私有数据本地保留；未运行测试、构建或服务，未派子代理，未修改产品/测试/配置/生产库/验收矩阵，未暂存、提交或推送。执行日期：`2026-12-19`（Asia/Shanghai）。
> 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-git-private-mixed-file-disposition.md`（BATCH=B03）。
> 证据目录：`artifacts/B03/circle-y123-20261218/git-private-mixed-file-disposition/`。

## 1. 结论

| 项目 | 实测 |
|---|---:|
| 原 25 组文件 / 字节 | 11,767 / 341,171,035 |
| 已归档普通历史源码及测试摘要 | 7,370 / 39,839,795 |
| 已清理可再生成缓存 | 2,159 / 241,107,048 |
| 本地保留（私有、数据库、截图/日志/页面快照、其他） | 2,238 / 60,224,192 |
| 外部归档根现有文件 / 字节 | 7,404 / 45,586,308 |
| 执行后逐条校验失败 | 0 |

数量恒等式：`11,767 = 7,370 + 2,159 + 2,238`；字节恒等式：`341,171,035 = 39,839,795 + 241,107,048 + 60,224,192`。

所有原 25 组文件均有逐文件记录，见 `file-disposition.csv`。记录包含绝对源路径、原相对路径、字节、UTC 时间、类别、动作、归档路径、SHA-256（仅归档文件）、校验状态、源移除状态和错误字段；没有用整目录标签代替逐文件判断。

## 2. 范围与安全前提

- 范围严格来自 `git-history-archive-execution/sensitive-groups-metadata.csv` 的 25 个 `InventoryId`，未扩展到其它目录。
- 25 组逐组存在且文件数、字节数与上单元数据完全一致；25 个组根均不是重解析点。
- 组内共有 24 个重解析点，全部指向仓库 `node_modules` 或 `dist/web`/空构建壳；已记录于 `reparse-points.csv`，从未跟随、复制或删除，执行后 24/24 仍存在。
- 25 组均未被 Git 跟踪、未被忽略、不是 `.gitignore` 覆盖对象。
- 执行前按进程命令行检索，25 组路径命中为 0；执行后复核仍为 0。
- 各组最后写入时间为 `2026-12-16` 至 `2026-12-18`，无本轮运行写入迹象。
- 精确路径引用检索共 548 条，全部位于清账盘点、旧清账执行证据、旧清账报告、历史报告或门禁状态快照；活动任务台账引用 0 条。明细见 `reference-check.csv`。
- 外部归档根 `D:\r275-history-archive-20261219` 不是重解析点；本轮新增内容未覆盖任何旧归档文件。
- 未创建 `.gitignore`、Git 排除规则或新的私有数据副本。Cookie、登录态、密钥和测试数据库没有复制到归档根。

## 3. 分类与处置汇总

| 类别 | 文件 | 字节 | 实际处置 |
|---|---:|---:|---|
| 历史产品源码快照 | 7,361 | 39,838,988 | 按原相对路径复制、逐个 SHA-256 校验后移除源 |
| Playwright 运行摘要 `.last-run.json` | 9 | 807 | 同上 |
| Chrome 浏览器缓存/指标/着色器/代码缓存 | 719 | 239,254,776 | 无可保留证据价值，逐文件清理；不复制 |
| 合成运行封面缓存 | 1,440 | 1,852,272 | 由图库内容再生成，逐文件清理；不复制 |
| 私有浏览器/登录/会话/密钥数据 | 1,106 | 45,674,811 | 仅本地保留；未读取内容、未哈希、未复制、禁止 Git |
| 数据库和备份状态 | 65 | 8,675,328 | 仅本地保留；未复制、禁止 Git |
| 截图 | 82 | 5,626,468 | 可能含账号/UI 私有信息，本地保留待人工核查；未复制 |
| 日志 | 70 | 3,526 | 可能含请求/会话上下文，本地保留待人工核查；未复制 |
| 页面/报告/事实快照 | 32 | 202,941 | 可能含私有 UI 事实，本地保留待人工核查；未复制 |
| 其他浏览器配置和运行元数据 | 883 | 41,118 | 仅本地保留；未复制、禁止 Git |
| **合计** | **11,767** | **341,171,035** |  |

处置动作汇总：

| 动作 | 文件 | 字节 |
|---|---:|---:|
| `COPY_HASH_VERIFY_THEN_REMOVE_SOURCE` | 7,370 | 39,839,795 |
| `REMOVE_REPRODUCIBLE_NO_COPY` | 2,159 | 241,107,048 |
| `RETAIN_LOCAL_NO_COPY_NO_GIT` | 2,054 | 54,391,257 |
| `RETAIN_LOCAL_REVIEW_NO_COPY_NO_GIT` | 184 | 5,832,935 |

归档候选只含 `src/` 下的产品源码和根 `.last-run.json`；7,370 个文件均完成高置信密钥模式扫描，未发现 PEM 私钥、AWS/GitHub/Slack/OpenAI/Google API token、JWT 或 Bearer 凭据模式，扫描结论只写类别和数量，不输出文件内容。归档清单中敏感文件名命中为 0，`.db/.sqlite` 命中为 0。

## 4. 普通历史源码归档

- 实际归档 7,370 个文件，39,839,795 字节；迁移前后路径完全一致，外部路径为 `D:\r275-history-archive-20261219\<仓库相对路径>`。
- `archive-copy-results.csv` 记录 7,370/7,370 均为 `COPIED_HASH_MATCH`，没有覆盖、缺失或哈希不一致。
- 归档来源为 9 个 Playwright 历史运行副本：

| InventoryId | 源码快照 | 摘要 | 小结字节 |
|---|---:|---:|---:|
| INV-0344 | 1,224 | 1 | 6,634,189 |
| INV-0346 | 1,224 | 1 | 6,632,844 |
| INV-0348 | 1,224 | 1 | 6,633,780 |
| INV-0350 | 612 | 1 | 3,315,802 |
| INV-0351 | 611 | 1 | 3,312,821 |
| INV-0368 | 615 | 1 | 3,324,850 |
| INV-0369 | 617 | 1 | 3,328,532 |
| INV-0378 | 617 | 1 | 3,328,496 |
| INV-0379 | 617 | 1 | 3,328,481 |
| **合计** | **7,361** | **9** | **39,839,795** |

- 源删除回执：6,327 个 `SOURCE_REMOVED`，1,043 个 `SOURCE_ALREADY_ABSENT_ARCHIVE_MATCH`，0 个失败、0 个策略拒绝。
- 首次删除进程因脚本重复读取大清单而主动中止；中止前已删除的 1,043 个源均已有归档副本。修正为一次性预载清单后，对这 1,043 个源逐条核对“源已不存在、目标存在且 SHA-256 等于复制回执”，再继续删除其余 6,327 个；不存在未校验删除。
- 归档根从原 34 文件 / 5,746,513 字节增至 7,404 文件 / 45,586,308 字节；原 34 文件按路径、字节和 SHA-256 复核 34/34 未变，见 `archive-root-after-7404-manifest.csv`。

## 5. 可再生产物清理

- Chrome 缓存 719 文件 / 239,254,776 字节，路径仅限 `BrowserMetrics`、`Crashpad`、`component_crx_cache`、`extensions_crx_cache`、`GPUPersistentCache`、`ShaderCache`、`GraphiteDawnCache`、`Default/Cache`、`Default/Code Cache`、`Default/GPUCache`、`Default/DawnGraphiteCache`、`Default/DawnWebGPUCache`、`Service Worker` 缓存和 `Media Cache` 等浏览器再生成目录。
- 合成运行封面缓存 1,440 文件 / 1,852,272 字节，路径仅限 `synth-synth-r1/、synth-synth-r1-fixed/、synth-synth-r2-fixed/` 的 `data/cover/`；内容由图库重新生成。
- 删除前复核源字节和最后写入时间未变；删除后 2,159/2,159 源不存在，0 失败、0 策略拒绝。
- 未删除缓存目录壳、源码目录壳或 24 个重解析点；不做递归目录扫除。

## 6. 私有数据与本地保留

以下文件没有复制、没有做内容哈希、没有输出内容，只登记路径、字节、类别和本地保留结论：

- 1,106 个私有浏览器/登录/会话/密钥文件，包括 `Cookies*`、`Login Data*`、`Local State`、`Web Data*`、`History*`、`Bookmarks*`、`Preferences*`、`Trust Tokens*`、`Device Bound Sessions*`、`Session Storage/`、`Sessions*/`、`Local Storage/`、`shared_proto_db/`、`DIPS*`、`r275.db*`、`credential.key` 等。
- 65 个数据库/备份文件，包括 Chrome 内部数据库、合成运行 `library_backup/*.sqlite` 和 Playwright 历史运行备份数据库。
- 184 个截图、日志和页面/报告快照，因可能含账号、请求或 UI 私有事实，保留本地待人工核查。
- 883 个其他浏览器配置/运行元数据，未发现再次使用价值，但不足以证明可无风险删除，按最小动作保留本地。

这些本地保留项不进入 Git，也不应通过忽略规则隐藏为“已清账”；当前它们仍是工作树中的未跟踪内容，应按本地私有数据处理。

## 7. 剩余 25 个精确目录

以下目录仍存在，均为本地保留文件；括号中为剩余文件数 / 字节。逐文件路径见 `file-disposition.csv`，逐组汇总见 `remaining-groups.csv`。

| InventoryId | 目录 | 剩余 | 保留理由 |
|---|---|---:|---|
| INV-0290 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-2026-12-18T11-31-53.074Z/` | 136 / 1,082,982 | 私有浏览器状态、数据库、日志 |
| INV-0291 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach-2026-12-18T11-46-12-704Z/` | 109 / 945,817 | 同上 |
| INV-0292 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach-2026-12-18T11-46-20-749Z/` | 138 / 1,110,957 | 同上 |
| INV-0293 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach-2026-12-18T11-50-55-942Z/` | 137 / 1,152,130 | 同上 |
| INV-0294 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach-2026-12-18T12-12-59-855Z/` | 139 / 1,110,779 | 同上 |
| INV-0295 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach2-2026-12-18T11-57-09-045Z/` | 113 / 1,101,121 | 同上 |
| INV-0296 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach2-2026-12-18T11-58-46-597Z/` | 113 / 1,101,119 | 同上 |
| INV-0297 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach2-2026-12-18T11-59-13-898Z/` | 113 / 1,090,462 | 同上 |
| INV-0298 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach2-2026-12-18T11-59-50-025Z/` | 113 / 1,098,676 | 同上 |
| INV-0299 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach2-2026-12-18T12-00-30-227Z/` | 113 / 1,101,119 | 同上 |
| INV-0300 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach2-2026-12-18T12-01-21-445Z/` | 138 / 1,111,348 | 同上 |
| INV-0301 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach2-2026-12-18T12-05-02-037Z/` | 138 / 1,111,801 | 同上 |
| INV-0302 | `artifacts/B05/live-7562eb7-20261217-234019/real-db-measure-chrome-profile-attach2-2026-12-18T12-09-22-079Z/` | 138 / 1,108,901 | 同上 |
| INV-0305 | `artifacts/B05/live-7562eb7-20261217-234019/synth-synth-r1/` | 149 / 4,177,810 | 私有状态、测试库、截图/日志/快照 |
| INV-0306 | `artifacts/B05/live-7562eb7-20261217-234019/synth-synth-r1-fixed/` | 149 / 4,001,629 | 同上 |
| INV-0307 | `artifacts/B05/live-7562eb7-20261217-234019/synth-synth-r2-fixed/` | 134 / 3,956,993 | 同上 |
| INV-0344 | `artifacts/closing-final/ports-ui-candidate/` | 31 / 4,735,213 | 测试库、私有状态、截图/页面快照；源码已归档 |
| INV-0346 | `artifacts/closing-final/ports-ui-check/` | 23 / 4,810,284 | 同上 |
| INV-0348 | `artifacts/closing-final/ports-ui-final/` | 32 / 4,765,931 | 同上 |
| INV-0350 | `artifacts/closing-final/ports-ui-green/` | 7 / 2,209,664 | 同上 |
| INV-0351 | `artifacts/closing-final/ports-ui-red/` | 8 / 3,903,248 | 同上 |
| INV-0368 | `artifacts/closing-final/unified-extra-red/` | 9 / 4,017,366 | 同上 |
| INV-0369 | `artifacts/closing-final/unified-ui-final/` | 20 / 4,348,565 | 同上 |
| INV-0378 | `artifacts/closing-final/unified-ui-verified/` | 19 / 2,529,615 | 同上 |
| INV-0379 | `artifacts/closing-final/unified-ui-verify/` | 19 / 2,540,662 | 同上 |

## 8. 引用与保护面

- `reference-check.csv` 的 548 条引用按类别为：清账盘点 146、旧清账报告 131、旧清账执行证据 75、历史报告/证据 187、门禁状态快照 9、活动台账 0。
- 因此没有发现活动指令、在途验收或有效矩阵直接依赖这些目录的具体文件；历史报告即使保留原相对路径引用，也可在外部归档根按相同路径回查。
- 24 个重解析点仍指向原共享 `node_modules`/`dist`，未删除，避免改动共享目录；执行后 24/24 均存在。
- 仓库根 `NUL` 和 `启动瀑布流.lnk` 均保留未动。

## 9. 未处置项与边界

- 184 个截图、日志、页面/报告快照仍需人工判断是否含账号、请求或 UI 私有事实；本单没有复制，也没有将其标记为“可公开归档”。
- 1,106 个私有文件和 65 个数据库/备份仍为本地未跟踪文件，不能提交或复制到归档根。
- 空目录壳、源码目录壳和 24 个重解析点保留；未使用递归删除，未清理共享构建物。
- 工作树中仍有本单范围外的既有/并行改动；本单没有暂存、提交或推送，也没有修改 `src/`、`tests/`、`tools/`、配置、生产库、验收矩阵或活动证据。
- 执行期间 `git status` 出现 `AGENTS.md` 修改及其它既有改动；不属于本单操作，未纳入处置。
- 未运行测试、构建、服务、浏览器或实机验收；本报告只证明文件处置、范围安全和归档一致性。

## 10. 证据索引

目录：`artifacts/B03/circle-y123-20261218/git-private-mixed-file-disposition/`

- `file-disposition.csv`：11,767 行逐文件最终处置及状态。
- `file-disposition-preview.csv`：执行前逐文件分类草案，保留原始路径和动作。
- `summary.json`：按类别、动作、校验状态的汇总。
- `archive-copy-results.csv`：7,370 个归档复制的源/目标 SHA-256 与结果。
- `archive-source-removal.csv`：7,370 个普通源码/摘要的源清理结果。
- `cache-removal.csv`：2,159 个可再生产物的逐文件清理结果。
- `archive-root-after-7404-manifest.csv`：归档根执行后全量路径、字节、SHA-256。
- `group-safety.csv`：25 组文件/字节、跟踪、忽略、重解析、进程命令行引用核查。
- `reparse-points.csv`：24 个重解析点及目标。
- `reference-check.csv`：548 条外部引用及“活动台账/历史证据”分类。
- `secret-scan-summary.csv`：归档候选的高置信密钥模式扫描汇总，不含量。
- `remaining-groups.csv`：执行后 25 组剩余文件/字节。
- `post-action-verification.json`：归档目标、缓存删除、保留源、归档根和重解析点的最终核验。
- `post-action-safety.txt`：执行后范围、跟踪、忽略、重解析和进程引用复核。
- `run-disposition.ps1`：只读分类、复制校验、逐文件清理和最终核验脚本。
- `git-status-after.txt`：执行后完整 Git 状态快照。
- `evidence-manifest.csv`：本报告及上述 16 个证据文件的路径、字节和 SHA-256（清单自身不计入）。

> 本报告与证据只记录本单实际结果，不把普通文件归档冒充产品验收，不把本地保留项冒充已清账，不把未提交工作树冒充 Git 干净。
