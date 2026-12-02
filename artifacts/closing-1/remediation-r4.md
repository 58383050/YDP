# CLOSING-1 r4 整改

## F-01 红态与绿态

| 入口 | 实测 |
| --- | --- |
| 来源管理人工 `POST /api/accounts`，Y 与 D，UID 41，显示名 `artist_b` | 先加入回归再改产品代码。红态 2 通过、1 失败，SQLite 抓取归属实际为 `[[1,"152"],[2,"152"]]`。绿态两次 POST 均为 200，显示名保留，`catalogTag` 为空，绑定补捞和正常抓取均请求 `tags=41`，两次补捞均为 0 条，SQLite 抓取归属为空。回归见 `tests/integration/crawl/611-normal-visit-tags.test.mjs:141`。 |
| 由 Y/D Artist API 识别后绑定，再 PATCH 本地显示名 | 集成用例验证绑定补捞与正常抓取均使用站点标签，并查 SQLite 验证作品归属，见 `tests/integration/crawl/611-normal-visit-tags.test.mjs:106`。独立探针 `Get-Content -Raw -Encoding utf8 D:/tmp/closing1-audit-r3-rename.mjs \| node --input-type=module` 退出 0。Y、D 的 PATCH 均为 200，UID 均为 41，显示名均为 `artist_b`，两站均查询 `tags=artist_a`，各自只给画师 1 写入 PID 141。 |

站点 Artist API 返回的标签由 `src/server/identity/input-resolve.js:200` 作为独立的 `catalog_tag` 证据随候选传入绑定。标签证明站点账号的目录身份，多画师候选的本地关联仍由人工确认。仓储在 `src/server/identity/repository.js:13` 共用证据读取函数，持久账户和绑定事件分别供正常抓取和补捞消费。`POST /api/accounts` 在 `src/server/identity/routes.js:50` 只解包人工绑定字段。无识别标签的绑定在 `src/server/platform/works/record-fetcher.js:83` 使用既有 UID 查询。

按 r4 审核报告重跑人工 POST 探针。Y 和 D 均返回 HTTP 200，`catalogTag:null`，分别请求 `/post.json?tags=41` 与 `/posts.json?tags=41`，两站的 `actual:[]`。835 多画师用例另验证 Y/D 均保留弱关联候选语义，确认后对应绑定仍带站点目录标签。识别接口和通知候选接口共用 `src/server/identity/candidate-reads.js:2` 投影匹配证据，覆盖见 `tests/unit/b12/835-multi-candidate.test.mjs:29` 与 `tests/integration/notifications/1046-binding-candidate-view.test.js:8`。

[选择] 沿用本候选的 `binding_evidence` 作为目录标签的持久化位置，把证据的产生点移到 Artist API 识别处。候选确认可沿用现有证据传递，新增账号列会引入 schema 变更，抓取时重新识别会引入站点请求。

## 技术门禁

- 最终候选执行 `node --test --test-concurrency=1`，日志末尾为 `tests 2620`、`pass 2619`、`fail 0`、`cancelled 0`、`skipped 1`、`duration_ms 475483.731`。跳过项是环境条件未满足的 r5 B1 端口探测用例。日志 `D:/tmp/r275-closing1-rem-r4-full.log`，stderr 为 0 B。
- 定向串行回归 42 通过、0 失败、0 跳过。命令为 `node --test --test-concurrency=1 --test-reporter=spec tests/integration/crawl/611-normal-visit-tags.test.mjs tests/integration/crawl/199-valid-detail.test.mjs tests/integration/crawl/629-panel-crawl-facts.test.mjs tests/integration/crawl/1033-connected-pairs.test.mjs tests/integration/similarity/sup-02-reselection-completed.test.mjs tests/integration/platform/refresh.test.js tests/integration/identity/routes.test.js tests/unit/b12/835-input-kinds.test.mjs tests/unit/b12/835-multi-candidate.test.mjs tests/integration/notifications/1046-binding-candidate-view.test.js tests/integration/notifications/1053-dpy-and-candidate-providers.test.js`。
- 需求包核对 `PASS_PACKAGE_CHECKS_ONLY`。四校验器末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=1857`。
- `node tools/export-contract.mjs --seqs 74,199,611,629,1033,1053-1054 --out D:/tmp/r275-closing1-rem-r4-contract.json` 输出 `modules=454 seq=261/7 missing=0 state=21`。快照 SHA-256 为 `3524f0758436088a0f6c042aadd7729d9414e62e663dab1994cc6deb3f2d1fdc`。
- 按钩子扩展名扫描 `src/`、`tests/`、`tools/`，结果为 `ACTIVE_CODE_FILES=1368 CODE_COUNT=0 MAIN_BYTES=19869`。`git diff --check` 退出 0。
- 按同一扩展名扫描 Git 跟踪和未忽略文件，结果为 `REPO_CODE_COUNT=7`，与 r3 报告一致。包括 `_intake/` 中的授权代码副本和 3 份视觉快照，`sources/frozen/` 中的冻结原件，及 `artifacts/B05/m5/r10-apply.mjs`（32,348 B）和 `artifacts/B05/m5/build/r32-scratch.mjs`（20,531 B）。这 7 个路径均在本轮写入授权外，仓库级零超限门禁未满足。

## 最高要求第 2—5 项自证

- **2 模块化**　输入解析负责提取站点事实，身份仓储负责保存与读取，原有调用链继续把标签交给补捞和正常抓取。识别路由与通知组合装配使用身份域导出的候选读面。回归通过本地 HTTP 与 SQLite 运行。继承、状态持有者和产品文件数量维持原值。体积实测见门禁。
- **3 单一权威**　目录标签的产生点为 Y/D Artist API 识别，标签的持久化来源为绑定证据。两条取数路径共用原记录获取器。
- **4 公开面与判定**　证据读取函数为仓储私有，由账户读取和绑定事件使用。站点证据缺席由实际人工 POST 触发。既有证据强弱判据与事件可选字段形状由 835 与 594 定向用例验证。
- **5 修改空间**　显示名沿既有写入路径供本地展示，目录标签保存在一处绑定证据中。两者可独立修改，抓取调用方共用同一目录选择逻辑。
