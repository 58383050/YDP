# CLOSING-24 整改 r3

B02 · seq 1098 · 关联 GM-067（seq 695） · F-03、F-01/F-02 与直接消费方。

## 候选基线与前置门禁

基线 `review-r3.md`，HEAD `4967394509cd78ddbaed279062ec895e0530ac03`。按 r3 的钩子后缀、正斜杠路径字典序与 LF 清单重算，代码文件 1427，SHA-256 `1c7c818ea081202f0469e491b229e5f58417a92297956d6cf3bc9928325fc519`，`CODE_COUNT=0`。派单机检 `OK artifacts/closing-24/dispatch-rem-r3.md (11 lines)`。

| 前置命令 | 实际末行，均退出 0 |
| --- | --- |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，536 G，572 非 G |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1989` |

日志目录 `D:/tmp/closing24-r3-20261205-160826`。前置串行全仓结果见独立审核 r3，同指纹候选 2715 项、2714 通过、0 失败、1 跳过。


## 根因与同类检索

按 REVIEW.md §4.1 回读 `platform/http-get.js`、`platform/failure.js`、`image/format.js`、Y 适配器、封面装配、取图、生成器、路由及相似度供图。GM-067 明定排除动态 GIF/WebP，静态 WebP 按普通图片处理。原件完整时由 `decodeProbe` 调用同一动画识别器，正文超时时 `httpGet` 清空失败正文，r2 的取图分支只凭 200/超时交付样图，致已接收的动画证据失去通路。

`rg -n 'isAnimatable|onChunk|errorKind.*timeout|outcome.*timeout' src/server` 扫出封面这一处失败后交付样图的分支。另见 `preview/hd.js`，只在传输成功后读取正文；`download/transfer.js` 复用逐块进度入口并在失败时不提交完整文件；`platform/network-health.js` 与 `platform/port-qualification.js` 将超时用于线路或探活判定。上述消费方没有封面这一类「有效样图＋原件失败」组合。


## 红态回环

只落测试后运行 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs`。退出 1，8 项含父用例，6 通过，2 失败（F-03 子用例及其父用例）。F-03 先确认原图是 HTTP 200、`timeout`、失败正文长度 0，随后实际为 `HTTP=200 cached=true ready=1 similarity=available retries=0`，断言期望 404。同一完整动画原件已拒绝，F-01/F-02 保持项、静态 WebP 和下载消费者均通过。日志 `D:/tmp/closing24-r3-20261205-160826/red.tap`。


## 实现与取舍

只改生产模块 `src/server/cover/fetcher.js`。`probeRemoteImage` 归一化取图与原件准入结果。完整正文走 `decodeProbe`，可供样图搭配的原件走既有 `onChunk` 保留请求内字节引用，仅在正确端点的 HTTP 200 正文超时时用 `isAnimatable` 探测已接收字节。两条路径使用 `image/format.js` 同一动画识别权威，阳性结果归入同一不可重试结果。动画证据没有正文输出。独立的 `supplyRemoteCover` 按准入结果选择样图或原件，`renderCover` 仅转换可用的完整图像。生成器、缓存、路由和相似度消费原有封面结果。

[选择] 沿用传输的 `onChunk` 观察接口，由封面域在有可用独立样图时观察原件。备选是在通用失败对象增加截断正文，或单独向站点做一次 Range 请求。复用观察接口让传输失败正文仍为空，保持预览和下载契约，并把动画证据与同一次原件响应绑定。

[选择] 维持 r2 的 HTTP 200 正文超时供货边界。已识别动画即拒绝，未获得动画阳性证据则可交付已经解码的完整样图。备选是未知动静一律拒绝，或按文件后缀拒绝。前者破坏 F-02，后者误拒静态 WebP。HTTP 状态、失败分类、图像识别均沿用现有权威。

[选择] 回环保留真实 HTTP、路由分派、磁盘缓存和相似度供图。仅通过既有注入将回环图像请求的超时从生产传入的 20 秒缩为 1 秒，生产时限另有断言。备选是每次回环等待 20 秒，或直接注入模拟超时，前者增大测试时长，后者无法验证失败正文与逐块观察是否独立。


## 绿态与逐义务证据

| seq | 义务 | 代码与实测 |
| --- | --- | --- |
| 1098 | F-03 动态原件正文超时拒绝 | [动画证据](../../src/server/cover/fetcher.js#L80)；[F-03 回环](../../tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs#L51) 实测 `HTTP=404 cached=false ready=0 similarity=unavailable retries=0`。 |
| 1098 | F-02 静态原件正文超时供应样图 | [供货决策](../../src/server/cover/fetcher.js#L102)；[F-02 回环](../../tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs#L48) 实测 `HTTP=200 cached=true ready=1 similarity=available retries=0`，路由、缓存、相似度均逐字节等于样图。 |
| 1098 | F-01 完整动态原件排除 | [完整图准入](../../src/server/cover/fetcher.js#L74)；[F-01 动态回环](../../tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs#L49) 对同一两帧 WebP 实测 `HTTP=404 cached=false ready=0 similarity=unavailable retries=0`。 |
| 1098 | F-01 样图 404 回退原件 | [供货决策](../../src/server/cover/fetcher.js#L102)；[F-01 样图 404 回环](../../tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs#L50) 实测 200、原件 JPEG 字节、磁盘已缓存、一次就绪、相似度可用。 |
| 1098 | 双静态优先样图 | [供货决策](../../src/server/cover/fetcher.js#L107)；[双成功回环](../../tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs#L52) 实测 200、样图 JPEG 字节、磁盘已缓存、一次就绪、相似度可用。 |
| 1098 | 静态 WebP 供货 | [原件输出](../../src/server/cover/fetcher.js#L89)；[静态 WebP 回环](../../tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs#L53) 实测 200、`image/webp` 与原件字节、磁盘已缓存、一次就绪、相似度可用。 |
| 1098 | 通用传输消费者 | [下载回环](../../tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs#L140) 收到 96 字节进度，超时以既有 `download_http_200` 拒绝交付。封面测试的两格超时均断言失败正文长度为 0。高清预览用例覆盖正常字节、动图拒绝及临时失败同页回退。 |

定向命令 `node --test --test-concurrency=1 --test-reporter=tap @paths` 实测 73 通过、0 失败、0 跳过，退出 0。文件清单为 1098 封面回环、`platform/adapters.test.js`、`platform/port-pool.test.js`、`crawl/1033-connected-pairs.test.mjs`、`crawl/engine-egress.test.js`、`crawl/1098-catalog-start.test.mjs`、封面 741/742/746/750、`preview/hd-fetch.test.js`、`image/77-static-avif-chain.test.js`，均位于 `tests/integration/`。日志 `D:/tmp/closing24-r3-20261205-160826/targeted.tap`。

原样复跑 [r3 审核回环](review-r3.md#复现命令)，保留生产 20 秒时限，四格 HTTP 依次为 `200 / 404 / 200 / 404`。两格超时的传输正文长度均为 0。F-03 无缓存、无发布，`RETRIES=0`，退出 0。完整动态原件单独调用取图层仍返回 `animatable_excluded`、`retryable:false`。日志 `D:/tmp/closing24-r3-20261205-160826/review-probe.log`。

## 后置门禁与候选指纹

| 后置命令 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` | 2722 项，2721 通过，0 失败，1 跳过，`duration_ms 545675.7864`，`NODE_TEST_EXIT=0`。跳过项为既有端口占用环境构造用例。 |
| 按钩子代码后缀递归核查 `src/`、`tests/` | `CODE_FILES=1427 CODE_COUNT=0`。最大生产文件 `src/server/main.js` 19,921 B，最大测试文件 `tests/integration/waterfall/view.test.js` 19,926 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1989`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G，退出 0。 |
| `node tools/export-contract.mjs --seqs 1098 --out D:/tmp/closing24-r3-20261205-160826/contract-snapshot.json` | `SNAPSHOT modules=481 seq=274/1 missing=0 state=28`，退出 0。 |
| `git diff --check -- src/server/cover/fetcher.js` | 退出 0。 |

全仓测试运行中和结束后重算得到同一 SHA-256 `5c16537799906ad6e5ea0c6c7b733708e8132ff38f89c1a49028052bf6c9bb63`，结束后复算退出 0。按 r3 定义递归采集两个目录的钩子代码后缀，将 `相对路径|字节数|文件 SHA-256` 按正斜杠路径字典序排序，用 LF 串接后再算 SHA-256。HEAD 仍为 `4967394509cd78ddbaed279062ec895e0530ac03`，未提交、未推送。门禁日志均在 `D:/tmp/closing24-r3-20261205-160826/`。


## 最高要求第 2—5 项自证

2. **模块化**。现有封面取图模块内的准入探测、完整图转换和样图选择共同服务于封面供货，移除封面供货后这三项输出一起失效。取图依赖传输和图像域的公开接口，生成器等直接调用方继续消费既有接口。零新增生产 import 边、导出、继承或模块级状态。本轮生产文件 7,804 B，测试文件 7,249 B。
3. **禁止补丁套补丁**。替换原来混合探测与选择的远端取图函数。完整或超时原件的动画证据汇入同一个不可重试结果，唯一样图选择点读取该准入结果。沿用传输分类、图像识别和既有封面缓存路径。
4. **禁止给不存在的东西加判定、校验**。逐块证据只在已有可用样图的原件请求中采集。端点真实性取现有 `outcomeFromResponse` 的判定，正文超时取实际状态码和错误种类，字节存在条件避免在无证据时探测。新增函数均为模块内实际调用面。
5. **必须留下良好的修改空间**。传输仍持有完整正文与故障的事实，图像域继续持有动画算法，样图供货选择集中在本模块一个函数。缓存、就绪事件和相似度状态依赖同一生成结果，改取图策略无需同步三处。

CLOSING24_REM_R3: PASS
