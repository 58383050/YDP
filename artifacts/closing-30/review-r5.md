# CLOSING-30 · B04 独立审核 r5

## 候选与范围

`BATCH=B04 / SEQ=239`。增量基线为 `artifacts/closing-30/review-r4.md`。复核 F-01、`rem-r4` 的改动及直接消费方，重跑 seq 239 登记链和指定门禁。

候选 HEAD `b3664b9be705d242d4ed39a5c3ca877b5ed3c05e`。`src/`、`tests/`、B04 两份账目及 `artifacts/acceptance/` 共 1694 个文件，汇总 SHA-256 `cf11cfda0597371326705e1b55244ae00ffad1b5d6096f366734bb43228f474c`。沿用 r4 算法，按相对路径排序后依次汇入 UTF-8 路径、NUL 和文件内容的 SHA-256 二进制摘要。

## F-01 已闭合

seq 135 的 G-CAND-142（`G_CURRENT_EFFECTIVE_CLEAN.json:900–903`）要求任务视图显示真实的来源完成状态、保存的 Y 游标和本轮冻结边界。`booru-work-id.js:4–5` 只接受 JSON 正安全整数并生成十进制身份键。Y 在 `yandere.js:107–120` 校验身份后才用页长判断遍历是否结束，映射与单条核实分别在 `:132`、`:168` 消费校验结果。D 在 `danbooru.js:66–87` 用同一函数校验目录条目，分页游标和结果映射使用同一个已解析身份。

独立回环复跑 `review-r4.md` 中的反例。将 `probe-rem-r3.mjs:28` 的第二页分别设为 `id: true` 与 `id: [9021]`，经原适配器、记录获取器、引擎、SQLite 和任务视图，直接查询 `work_source` 总行数。`record-fetcher.js:107–109` 将目录失败交给 `engine.js:197–200`，在 `:202` 的成功事实和 `:223–234` 的写入、游标及完成路径之前返回失败。

| 第二页样本 | 适配器 | 真任务视图与数据库 |
| --- | --- | --- |
| `id: true` | `ok=false / works=0` | `failed_retryable / unfinished / checked=null / cursor=null / boundary=null / work_source=0` |
| `id: [9021]` | `ok=false / works=0` | `failed_retryable / unfinished / checked=null / cursor=null / boundary=null / work_source=0` |
| 正常短页 `id: 9021` | 目录取全 | `done / finished / checked=21 / cursor="9021" / boundary="9001" / work_source=21` |
| 合法空末页 | 目录取全 | `done / finished / checked=20 / cursor="9020" / boundary="9001" / work_source=20` |

- `tests/integration/crawl/135-y-resume-boundary.test.mjs:39,79,117,168,238` 覆盖同轮续跑、正常两页、无目录外壳、空值条目和五种损坏 ID。续跑后冻结边界维持 9003，游标按真实处理位置走到 9001。
- `tests/integration/crawl/135-d-catalog-damaged.test.mjs:34` 经 D 适配器和真库核查同类坏页拒绝。`135-y-post-identity.test.mjs:9` 验证 Y 单条核实拒绝布尔与数组并接受合法整数。`tests/integration/identity/1098-startup-source-discovery.test.mjs:104` 将 Y 夹具恢复为数字 ID，保留实际的身份匹配和拒绝断言。
- F-11 的直接回归由 `tests/integration/crawl/609-page-tag-types.test.mjs:74,94` 覆盖。两个分页回环保留首项 `first_character=character`，正向用例同时验证末页的标签归属。Y/K 共用 `createMoebooruClient`，K 和 D 正向协议用例通过。
- 红态取证仅在子进程加载 `rem-r4-red.mjs`，关闭目录守卫并恢复 Y 单条强制转字符串。3 个文件共 `7 tests / 3 pass / 4 fail`，退出 1。4 个红例分别命中 D 损坏目录、Y 单条核实、Y 后续页无效条目及损坏 ID。同一候选的绿态定向测试见下。

## seq 239 与账目

- G-CAND-251（`G_CURRENT_EFFECTIVE_CLEAN.json:1529–1532`）约束 Pixiv 图像口与元数据口共用同一套上游节点和真实出口 IP 排他规则。`tests/integration/crawl/port-observer.test.js:117,162,174,204,234,269,300` 和 `tests/unit/crawl/port-observer.test.js:139` 覆盖节点证据、叶节点归并、唯一登记、同出口冲突、失败时保留待确认及证据读面。`tests/unit/platform/port-qualification.test.js:221,238` 证明即使出口不同，共享节点也不合格，缺节点证据时暂停；定向测试另包含统一候选口和资格链。
- 在内存运行原导出器，B04 规则表与盘上逐字节相等，SHA-256 `db6a78ecde821f8e491c0cde2e8c726f991943138c202430a9226b0d9efb84b4`，与 r4 同值。验收矩阵为 555 行 × 10 列，前六列较 HEAD 差异为 0。24 条改动记录的 `loc/plan/ev/status` 与 B04 填充账逐条相等，包含第 136 行 seq 135。

## 观察

- **W-01 既存账目定位漂移。** 矩阵第 240 行的 seq 239 实现位置仍用旧行号，`loc/ev` 与 `artifacts/B04/fill.json` 的符号及用例名有差异，矩阵该行与 HEAD 相等。seq 135 的 `fetchedFact` 和 `projectSourceProgress` 现在位于 `source-progress.js:20,189`，沿用的 `:16,180` 有漂移。上文提供当前可运行证据。
- **W-02 D 单条启动核实的既存行为。** `danbooru.js:99–109` 的 `verifyId` 在当前候选和 HEAD 都经 `String(post.id)` 比较。回环夹具通过 `input-resolve.js:237–263` 分别输入响应 `id: 9021`、`id: [9021]`、`id: "9021"`，三组均返回 `ok` 与 D 画师 `321` 的 `cross_link`，响应 `id: 9022` 为 `identity_mismatch / uncertain / candidates=[]`。该路径归属启动来源核实，独立于本次整改的目录结果、Y 游标及遍历结束链。`rem-r4.md:125` 的共享范围应以实际调用为准。

## 五项判据

| 最高要求 | 本轮复核 |
| --- | --- |
| 功能完整 | F-01 的目录失败路径、正常结束、合法冻结边界和 seq 239 的登记链均由可运行证据覆盖。 |
| 模块化 | 内存归属快照显示 507 模块、29 个已登记状态持有者。`workIdOf` 仅被 Y 和 D 适配器按导出签名使用，唯一输出为作品身份键。Y 导出的客户端与发布时间转换用于来源协议记录，K、适配器登记及客户端装配沿公开工厂消费，D 的时间处理沿公共转换函数。目录的页缓存和去重集合持有于当次调用，整改无继承或新增模块级可变状态，领域可独立验证，受限代码文件最大 19,926 B。 |
| 禁止补丁套补丁 | 本轮目录解析在原适配器入口使用共享身份函数，记录与引擎复用原有失败契约。 |
| 禁止给不存在的东西加判定、校验 | 新判定落在能收到损坏条目的响应边界，导出有生产调用方，游标直接消费已解析身份。 |
| 良好的修改空间 | 已纳入整改的三个调用点共享原始作品 ID 判定，分页与映射在一次解析后沿用身份事实。 |

## 独立门禁

| 命令或范围 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1`（TAP 输出） | `2958 tests / 2957 pass / 0 fail / 0 cancelled / 1 skipped / 0 todo`，退出 0，耗时 `1083601.4519 ms`。跳过项为「r5 B1 监听不过：不发起探测、整口不合格」，运行输出注明全部候选口被外部占用，无法构造该分支。 |
| Y/D 目录、Y 单条核实、标签、平台适配器、启动发现、两份端口观测与端口池，共 9 个文件 | `58 tests / 58 pass / 0 fail / 0 skipped`，退出 0 |
| 八口消费者、端口资格与池、来源进度、复查计数和元数据，共 8 个文件 | `46 tests / 45 pass / 0 fail / 1 skipped`，退出 0。候选口占用导致监听失败分支无法构造。 |
| `Get-ChildItem src,tests -Recurse -File` 按钩子代码后缀筛查 `Length -gt 20000` | `CODE_COUNT=0 / CODE_FILES=1527 / MAX=19926`，最大为 `tests/integration/waterfall/view.test.js` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`，退出 0。290 已实现、24 待依赖、1 未实现。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2079`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，退出 0。102 文件、536 G、572 nonG、`zip_compared=true`。 |
| `node tools/check-dispatch.mjs artifacts/closing-30/dispatch-review-r5.md` | `OK artifacts/closing-30/dispatch-review-r5.md (11 lines)`，退出 0 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B04 artifacts/acceptance` | 退出 0 |

## 结论

全仓结束后复核 HEAD、1694 个候选文件的汇总 SHA-256 和 B04 两份账目摘要，与本轮首次取证一致。体积复核仍为 `CODE_COUNT=0`。

F-01 闭合，正常分页、冻结边界、标签归属和 seq 239 端口登记回归通过。全仓串行、代码体积和四项校验器均达到本轮门禁。

CLOSING30_AUDIT_R5: PASS
