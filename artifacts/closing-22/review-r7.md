# CLOSING-22 独立二审 r7

B02 · seq 1098。基线为 `artifacts/closing-22/review-r6.md`。

## 候选与本轮差异

Git HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`。按路径排序，以 LF 连接 `相对路径 SHA-256`（末行无 LF），对 r6 隔离副本和本轮候选的 `src/`、`tests/` 分别逐文件重算。两边各 1,579 个文件，新增 0、删除 0、内容变动 1。r6 指纹 `46c07f8203f5ce18352713d11ef498afd9cb2408539f1e1515054e45e6a9c2df` 与基线报告一致，本轮为 `1ee95e4d32cfab9422dbc4bac35ca5024de3ec451cf614357762c10584edf575`。

唯一差异在 `tests/integration/identity/1098-startup-source-discovery.test.mjs`，删除 r6 第 293–324 行，包括一条要求无 `artist_removed` 时复用 ID 仍自动确认的用例及段后空行。F-09、两条有移除边界的 F-07 及其夹具逐字节保留。产品代码差异为 0。独立结果与 `rem-r6.md` 的差异描述一致。

## F-07 与 F-09

本轮按用户裁定验收缺少 `artist_removed` 的存量库。核对需求原件 `S_CURRENT.json` 的 S08-3/Pixiv 归属，以及 `GM_F01.json` 的 GM-003（强证据关联）、GM-010（可靠绑定后进入抓取范围）、GM-065（重新收录后重建历史与状态）。`src/server/identity/identity-events.js:28` 以该画师最近一条 `artist_removed` 的事件序号划界，在同一查询中识别两种解绑明细。缺少该事件时，下界为 0，旧式解绑仍有效。`src/server/identity/startup-discovery.js:44` 消费查询结果，经 `autoAssociate` 写入候选或确认绑定，`src/server/identity/binding.js:41` 负责确认后的抓取范围登记。

| 核查项 | 独立运行结果 |
| --- | --- |
| F-09 · 同一画师仍在库，原有旧式解绑，`tests/integration/identity/1098-startup-source-discovery.test.mjs:177` | 通过。回环响应提供 P/777 后仍为 `pending_identity`，只有待确认候选，绑定账号和抓取范围均为空。 |
| F-07 · 画师 ID 复用，有移除边界，同文件第 256 行 | 两种解绑明细均通过。测试实测旧解绑序号小于移除序号，新画师自动绑定 P/888、确认并进入抓取范围。新画师后续手动解绑，再次发现仍为待确认，绑定账号和抓取范围均为空。 |
| F-07 · 无移除事件且存量事实不可区分 | 独立临时 SQLite 探针通过。分别构造原画师仍在库和移除后复用 ID 两种历史，给两库相同的现存名称和事件时间，比较八张身份表得到 `IDENTITY_DB_EQUAL=8/8`。两库调用发现时均请求 `/ajax/illust/62`，最终为 `pending_identity`，只有 P/888 待确认候选，绑定账号和抓取范围均为空。该行为符合本轮裁定，闭合 r6 的 F-07 阻断。 |

独立探针首跑发现两份夹具的 `artist.source_names` 不一致。通过仓储接口为重新收录的画师补入相同的平台名后重跑，探针通过。复跑命令为 `node --test --test-concurrency=1 --test-reporter=tap D:/tmp/r275-closing22-audit-r7-0ahevxs3/probe.mjs`，从候选根目录执行，退出 0，1 通过、0 失败。夹具使用临时数据库和回环 HTTP。

## 最高要求五项

| 判据 | 本轮核对 |
| --- | --- |
| 功能完整 | seq 1098 启动发现保留 15 项集成测试，F-09 及两条有边界的 F-07 实测通过，无边界行为按上述裁定与独立探针验收。 |
| 模块化 | 领域用例经实际仓储、绑定路由与发现入口运行，无需 UI。身份事件模块的追加、列表、解绑、移除和解绑归属查询共同承载事件记录与查询，去掉该职责，输出均失去用途。仓储经工厂装配并记录画师移除，绑定经仓储接口记录解绑，启动发现经仓储接口读归属，画师面板与组合根经列表接口读归档确认事件。对比 r6 归属快照逐字段相同，新增深引用、内部字段访问、`extends` 和模块级可变状态均为 0。本轮文件 16,769 B，`src/` 和 `tests/` 超限数均为 0。 |
| 禁止补丁套补丁 | `hasBindingRemoval` 统一界定解绑归属，候选和绑定沿用现行 `autoAssociate`。本轮差异只有测试删除，无产品覆写、旁路或迁移。 |
| 禁止给不存在的东西加判定、校验 | 本轮删除了依赖不可区分事实的断言。现有解绑查询由启动发现实际消费，差异未引入公开接口或产品分支。 |
| 必须留下良好的修改空间 | 两种解绑明细以同一查询识别，有移除边界的两种情况共用一个参数化用例。裁定只需删除一处旧断言。 |

## 已完成的门禁

| 命令或检查 | 独立结果 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern 'F-07\|F-09' tests/integration/identity/1098-startup-source-discovery.test.mjs` | 退出 0，3 通过，0 失败，0 跳过。 |
| `node --test --test-concurrency=1 --test-reporter=tap tests/integration/identity/1098-startup-source-discovery.test.mjs tests/integration/crawl/1098-catalog-start.test.mjs` | 退出 0，22 通过，0 失败，0 跳过。其中启动发现 15 项，抓取入口与联动 7 项。 |
| `Get-ChildItem src,tests -Recurse -File`，按项目代码后缀筛选 `Length -gt 20000` | `SRC_CODE_COUNT=0`、`TESTS_CODE_COUNT=0`、`CODE_COUNT=0`。最大代码文件分别为 `src/server/main.js` 19,924 B、`tests/integration/waterfall/view.test.js` 19,926 B。 |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B02` | 退出 0，`PASS BATCH-TABLE B02`。 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1987`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`。核查 102 个文件，536 G、572 非 G，逐字节核查 38 项，`zip_compared=true`，`old_implementation_payloads=0`。 |
| `node tools/export-contract.mjs --seqs 1098 --out <临时目录>/contract.json` | 退出 0，`SNAPSHOT modules=481 seq=274/1 missing=0 state=28`。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests`，及唯一差异文件的 `git diff --no-index --check` | 工作区检查退出 0。文件比较退出 1，检测到差异，空白诊断 0 条。 |

