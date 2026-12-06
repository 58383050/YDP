# CLOSING-24 整改 r2

B02 · seq 1098 · [审核 r2 的 F-02](review-r2.md#f-02--静态样图已取回原图正文超时仍使封面失败)

基线 HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`。整改在已有其他改动的工作树上进行。本轮交付为封面取图改动、seq 1098 回归用例和本报告。

## 实现与覆盖

| 义务 | 实现与运行证据 |
| --- | --- |
| F-02 · 样图 200、原图 200 后正文超时，使用样图完成封面 | [fetcher.js:66–73](../../src/server/cover/fetcher.js#L66) 使用现有传输分类。在原图响应已收到 HTTP 200、读正文超时且已有成功处理的样图时，返回该样图。[1098 回归用例](../../tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs#L10) 经真实回环 HTTP、Y 站适配器、传输和封面生成器，断言实际响应状态、返回字节、写入缓存、一次就绪通知及零重试。 |
| F-01 · 动态原图配静态样图 | [fetcher.js:75–83](../../src/server/cover/fetcher.js#L75) 在原图完整返回时继续沿用图像域准入。[回归用例](../../tests/integration/platform/adapters.test.js#L76) 确认两帧 WebP 原件配静态 JPEG 样图时返回 `animatable_excluded`。 |
| F-01 · 样图 404 或双静态响应 | [fetcher.js:137–141](../../src/server/cover/fetcher.js#L137) 先取样图，再请求原图。[404 用例](../../tests/integration/platform/adapters.test.js#L87) 确认交付原图字节，[双静态用例](../../tests/integration/platform/adapters.test.js#L96) 确认交付样图字节。 |

新用例在回环服务发送原图响应头和前 96 字节后保持连接，通过现有依赖注入把测试中的图像读取时限设为 1 秒。生产仍使用封面请求配置的 20 秒时限。

[选择] 在现有封面取图路径按同作品的样图和原图结果判断。备选是把站点标识带入取图函数并专判 Y。K 站复用 Moebooru 样图契约，按响应判断可避免为同一契约增加站点特判。本轮通过 Y 站回环用例复现和验证。

## 红 → 绿

先新增用例并运行下列命令，此时产品代码尚未改动。

```powershell
node --test --test-reporter=tap tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs
```

红态先通过传输断言，实际读取为 `[['/sample.jpg', 200, null], ['/original.jpg', 200, 'timeout']]`，随后在 [成功结果断言](../../tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs#L63) 得到 `{ ok: false, reason: 'cover_unavailable', retryable: true }`。实际结果 `tests 1 / pass 0 / fail 1`，退出 1。

实现落下后运行同一用例与三条 F-01 用例。

```powershell
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='1098 F-0[12]' tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs tests/integration/platform/adapters.test.js
```

实际结果 `tests 4 / pass 4 / fail 0 / skipped 0`，退出 0。F-02 交付并缓存样图 JPEG，发布一次就绪事件，安排零次重试。

## 门禁

全量测试运行期间及退出后，候选代码指纹均为 `1c7c818ea081202f0469e491b229e5f58417a92297956d6cf3bc9928325fc519`。计算范围为 `src/` 与 `tests/` 的钩子代码后缀，按相对路径排序，汇总 `相对路径|字节数|SHA-256` 后以 LF 连接计算 SHA-256。结束时 HEAD 与基线相同，本轮未提交。

| 命令 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | `tests 2715 / pass 2714 / fail 0 / skipped 1`，`duration_ms 550242.3865`，`NODE_TEST_EXIT=0`。 |
| 递归检查 `src/` 和 `tests/` 中钩子所列代码后缀，筛查 `Length -gt 20000` | `CODE_FILES=1427 CODE_COUNT=0`，最大文件为 `tests/integration/waterfall/view.test.js`，19,926 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1989`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G，退出 0。 |
| `node tools/export-contract.mjs --seqs 1098 --out D:/tmp/closing24-r2-contract-snapshot.json` | `SNAPSHOT modules=481 seq=274/1 missing=0 state=28`，退出 0。 |

## 最高要求第 2—5 项自证

2. **模块化**。样图选择仍由封面取图模块负责，选源、图像准入和缩放均随该职责移除而失效。生成器通过既有 `fetchCover` 接口消费结果并负责缓存和发布。此改动增加零条生产 import 边、零个导出、零处继承和零项模块级状态。
3. **禁止补丁套补丁**。同作品的取图结果在 `fetchRemoteCoverImage` 原有失败出口处处理。传输分类仍由 `outcomeFromResponse` 提供，动态准入仍由图像域的 `decodeProbe` 提供，样图沿用同一条封面缓存与发布路径。
4. **禁止给不存在的东西加判定、校验**。新增条件对应真实回包的 `status=200` 和 `timeout`，以及已生成的有效样图。状态码区分收头后的超时与收头前 `status=0` 的超时，样图成功值决定是否有可交付封面。复用已有入参和返回契约。
5. **必须留下良好的修改空间**。本轮产品行为只改一个取图决策点。超时信息直接消费传输结果，封面字节直接复用样图结果，调用方继续使用同一封面结果结构。
