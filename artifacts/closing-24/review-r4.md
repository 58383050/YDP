# CLOSING-24 独立增量审核 r4

B02 · seq 1098 · 关联 GM-067（seq 695）。基线 [二审 r3](review-r3.md)。核查 [整改 r3](rem-r3.md)、[整改 r4](rem-r4.md) 后候选及直接消费者，按 [用户裁定](user-decision-2026-12-06.md) 和 [prove-it 验收范围](prove-it-scope.md) 取证。

## 候选与本轮差异

HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`。按 r3 报告算法，从 `src/` 和 `tests/` 选取钩子代码后缀，将正斜杠相对路径按字典序排序，以 LF 串接 `路径|字节数|文件 SHA-256`。1427 个文件的 SHA-256 为 `c1e5b852661196e5d5adee2ed08ed9083c952a35620ee544004a24b335829f6c`。

从整改日志的实际差异块按位置在内存逐块反转。先反转 r4 五个代码文件，重建整改 r3 指纹 `5c16537799906ad6e5ea0c6c7b733708e8132ff38f89c1a49028052bf6c9bb63`。再反转整改 r3 两个文件，重建本席基线指纹 `1c7c818ea081202f0469e491b229e5f58417a92297956d6cf3bc9928325fc519`。两次与报告登记一致。生产差异限于 `cover/fetcher.js`、`image/format.js`、`crawl/engine.js`，用例差异限于 1098 封面回环及 1033 连通回归。三份最终隔离环境的 `src/` 文件逐路径逐 SHA-256 与本次候选一致。

## F-03、静态准入与直接消费方

[1098 回环](../../tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs#L33) 走实际 Y 适配器、HTTP 逐块读取、生成器、封面路由、磁盘封面缓存及相似度供图。用例断言产品传入的 20 秒时限，回环读取缩短为 1 秒。超时仍返回失败且正文为空。JPEG 正向格只少最后两字节，动态 WebP 原件在第 96 字节时已有动画证据，第 12 字节则缺少正向动静证据。独立 TAP 实际结果如下。

| 原件与样图 | 封面 HTTP | 缓存 / 就绪 | 相似度与重试 |
| --- | ---: | --- | --- |
| 已证静态 JPEG，HTTP 200 正文超时，样图 200 | 200，样图字节 | 有 / 1 | `available`，0 重试 |
| 完整动态 WebP，样图 200 | 404 | 无 / 0 | `unavailable`，0 重试 |
| 完整静态 JPEG，样图 404 | 200，原件字节 | 有 / 1 | `available`，0 重试 |
| 已证动画 WebP，HTTP 200 正文超时，样图 200 | 404 | 无 / 0 | `unavailable`，0 重试 |
| 双静态 200 | 200，样图字节 | 有 / 1 | `available`，0 重试 |
| 完整静态 WebP | 200，原件字节 | 有 / 1 | `available`，0 重试 |
| 动静未知 WebP，HTTP 200 正文超时，样图 200 | 404 | 无 / 0 | `pending`，1 次重试 |

`cover/fetcher.js:66–105` 从同一次原件请求获得前缀，经 `image/format.js:304–317,340–386` 分类。完整图复用 `decodeProbe`，超时图只有已证静态才可交付完整样图。已证动画走取图层原有的不可重试 `animatable_excluded`，生成器的既有投影解释了封面 HTTP 404 和相似度不可用。通用下载回环仍收到前 96 字节进度，随后以原契约拒绝交付。高清预览、适配器、静态 AVIF 用例均通过。

[单作品连通回归](../../tests/integration/crawl/1033-connected-pairs.test.mjs#L82) 使用真实启动接线下的封面供图和相似度准入，断言动态单作品既无瀑布流事实，也无缓存，回执为 `coverOk=false, similarityOk=false`。`crawl/engine.js:101–128` 先消费自身封面结果，只有成功才走相似度，空比较集因此无法盖过原件拒绝。临时封面失败仍登记 `pendingWorks`，已有就绪事件重进同一个 `processPair`。三条 1033 连通用例覆盖正常推进、后台封面恢复、重扫时兑现原轮。`task-event-repository.js:72–106` 与 `gates.js:25–47` 仍以同一回执判断重访和入流。

另在独立 Node 进程通过模块加载钩子一次只复原一个生产文件，工作树不动。复原整改 r3 的取图模块时，未知格回到 `HTTP=200 cached=true ready=1 similarity=available`，7 通过、2 失败（子用例和父用例），退出 1。只复原旧抓取编排时，动态单作品的 `previewFacts` 返回非空，3 通过、1 失败，退出 1。当前候选的相应用例全绿。

## prove-it 两阶段验收

执行席证据根为 `D:/tmp/closing24-r4-20261205-162417`，独立复验根为 `D:/tmp/closing24-audit-r4-20261206`。逐项核对 `rem-r4.md` 命令、运行日志、源文件、逐作品结果、隔离 SQLite 和 Chrome 输出。

### 单一画师

执行命令为 `node artifacts/closing-24/prove-cohort.mjs single D:/tmp/r275-closing24-cohort-916.json D:/tmp/closing24-r4-20261205-162417/acceptance-final`，`CLOSING24_CANDIDATE` 为上述最终指纹。`acceptance-final/single.log` 为 `COHORT_SINGLE: PASS`。`single-pass.json` 写于整体启动前，绑定候选指纹和实际输入 SHA-256 `fefdd5f6b566783a943a5bc5b458eed94f06952c66e64b2fac9bb1fca45c61ad`。整体命令有此文件才启动。单样本为匿名清单里的 Y 单源画师，55 条原始作品输入，应用自动绑定 1 位并完成 1 项目录任务。六个编码夹具逐格实际取图，3 个静态供货、3 个拒绝，误缓存、误就绪和误发布均为 0。2 个静态作品在浏览界面可见。

独立复跑先用 Vite 构建到临时目录，再运行字节不变的临时验收脚本。`SINGLE_EXIT=0`，六格同结果。Chrome 走画师侧栏检索、瀑布流、打开预览，每步截图并断言图片已加载，控制台与页面错误 0。[执行席单人三张截图目录](prove-it-screenshots) · [审核席单人预览](<D:/tmp/closing24-audit-r4-20261206/harness/artifacts/closing-24/prove-it-screenshots/single-03-preview.png>)

### 916 位整体

执行命令为 `node artifacts/closing-24/prove-cohort.mjs full D:/tmp/r275-closing24-cohort-916.json D:/tmp/closing24-r4-20261205-162417/acceptance-final`。全量清单为 916 位、24,351 条解析作品输入（P 17,186，Y 7,060，D 105）。逐个核对隔离库别名、账号、候选与任务，881/916 位实际处理并完成目录任务，604 自动绑定、277 经绑定确认入口模拟确认。35/916 位均无可解析作品号，逐个保持待识别，零候选、零绑定、零抓取任务。

| 已实际抓取的 915 个编码夹具 | 缓存并发布就绪 | 拒绝供货 |
| --- | ---: | ---: |
| 完整 JPEG | 292 | 0 |
| 完整静态 WebP | 288 | 0 |
| 已证静态 JPEG 正文超时 | 17 | 0 |
| 完整动态 WebP | 0 | 284 |
| 已证动态 WebP 正文超时 | 0 | 17 |
| 动静未知 WebP 正文超时 | 0 | 17 |
| 合计 | **597** | **318** |

结果 JSON、应用日志和隔离库交叉验证 915 个作品，实际夹具按源为 P 549、Y 365、D 1。318 个动态或未知均无缓存、无就绪且无已发布行，最新回执均为 `coverOk=false, similarityOk=false`。前一候选报告快照中的 8 个误发布均为 Y 完整动态 WebP。逐键对照最终库，这 8 个全已关闭。进一步读前一候选停机库，发现该进程在结果写盘后还发布了作品，最终动态误发布达 34（Y 10、P 24），最新回执均为 `false,true`；最终候选停机库仍为 0。

**整体命令与 Chrome 取证分别判读。** 原整体命令在目录任务与结果写盘后卡于画师侧栏定位，`full.err` 指向 `locator.scrollIntoViewIfNeeded`，`full.log` 记录 `COHORT_FULL_EXIT=1`。结果文件当时记录 8 个静态作品已入流。原隔离应用在等待浏览器期间继续结算，停机库显示 **597 个静态作品均为 `partial_released`**，318 个拒绝项均为 `gate_pending`。整改报告中的「8 已发布、589 待发布」适用于结果 JSON 的采样时点。

随后执行 `node artifacts/closing-24/prove-cohort.mjs browser D:/tmp/r275-closing24-cohort-916.json D:/tmp/closing24-r4-20261205-162417/acceptance-final full-zhN1kI`。脚本复制原整批停机库、库目录和缓存，设定原批已发布样本的初始选中状态并暂停该浏览器副本的后台启动流程。源代码候选一致。独立从两份数据库按顺序读取任务、发布行和相似度回执，JSON 摘要一致，SHA-256 同为 `37fae63a32c0f3c5b4bc4b0df9a0bdf8f9a7e15dd60d1689b706a335912f264e`。执行席 `browser-final.log` 及独立同一停机态重跑均为 `COHORT_BROWSER: PASS`，退出 0，控制台与页面错误 0。独立整体三张 PNG 与执行席三张逐字节一致。通过的是原批抓取与可以追溯到同批状态的独立 UI 证据。原整体命令保留退出 1。[整体侧栏](prove-it-screenshots/full-01-artist.png) · [整体封面](prove-it-screenshots/full-02-cover.png) · [整体预览](prove-it-screenshots/full-03-preview.png)

清单身份和作品号来自授权匿名导出。文件、目录响应、图片字节、授权与端口资格为回环夹具，模拟传输直连与缩短的超时及节流。实际启用了应用发现、确认、目录抓取、取封面、缓存、就绪、相似门与浏览。夹具无未定义路径，应用无被拦截的出网请求。未验证真实平台、真实授权、生产代理容量、真实远程图库抓取与正式下载；D 仅一件夹具，K 不在清单，下载联动仅在独立回环验证。

## 最高要求与独立门禁

| 判据 | 核查 |
| --- | --- |
| 1 功能完整 | F-03、F-01、F-02、未知边界以及 最初记录的 8 个误发布样本均有定向与隔离实际证据。 |
| 2 模块化 | `format.js` 输出图像格式、完整及截断准入，消费者为封面及下载、预览、恢复、相似度。移除格式识别，这些输出一并失效。`fetcher.js` 通过图像域公开函数和传输公开协议取得证据，唯一生产调用方是 `generator.js`。移除封面供货，远端探测、来源选择和保比例输出一并失效。`engine.js` 的唯一工厂由 `wiring/crawl-engine.js` 装配，任务、重扫、恢复和回执输出随抓取执行职责移除而失效。依赖为公开函数和就绪事件，未发现新增深引用或内部字段访问、继承或模块级可变状态。归属索引 `modules=481 seq=274/1 missing=0 state=28`。 |
| 3 禁止补丁套补丁 | 图像内容准入共用 `isAnimatableSource` 和 JPEG 解码接口。样图选择仅在 `supplyRemoteCover`。入流与重访仍共用最新回执，无额外 UI 过滤和发布旁路。 |
| 4 禁止给不存在的东西加判定、校验 | 截断分类导出由封面生产路径消费，HTTP 200、超时与逐块字节均在真实回环出现。自身封面的拒绝和暂不可用都可达，仍使用现有回执与重试。 |
| 5 必须留下良好的修改空间 | 增加新的前缀证据只需调整格式分类。取图消费分类结论，抓取消费封面结果，缓存、事件和视图继续消费既有契约。 |

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` 定向 6 文件 | 53 通过，0 失败，0 跳过，退出 0。 |
| 同一入口运行 `tests/integration/crawl/gates-flow.test.js tests/unit/crawl/gates.test.js` | 17 通过，0 失败，0 跳过，退出 0。 |
| `node --test --test-concurrency=1 --test-reporter=tap` 全仓 | 2724 项，2723 通过，0 失败，1 既有端口占用条件跳过。`duration_ms 648578.8234`，`NODE_TEST_EXIT=0`。 |
| `src/`、`tests/` 钩子后缀文件大于 20,000 B | `CODE_COUNT=0`。生产 485 件，最大 `main.js` 19,921 B。测试 942 件，最大 `view.test.js` 19,926 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1989`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G，退出 0。 |
| `node tools/check-dispatch.mjs artifacts/closing-24/dispatch-review-r4.md` | `OK … (11 lines)`，退出 0。 |


定向命令从仓库根目录运行。

```powershell
$paths = @(
  'tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs',
  'tests/integration/platform/adapters.test.js',
  'tests/integration/preview/hd-fetch.test.js',
  'tests/integration/image/77-static-avif-chain.test.js',
  'tests/integration/crawl/1033-connected-pairs.test.mjs',
  'tests/unit/crawl/engine.test.js'
)
node --test --test-concurrency=1 --test-reporter=tap @paths
node --test --test-concurrency=1 --test-reporter=tap tests/integration/crawl/gates-flow.test.js tests/unit/crawl/gates.test.js
node --disable-warning=ExperimentalWarning D:/tmp/closing24-audit-r4-20261206/cohort-data-audit.mjs
```

逐作品对账末行 `COHORT_ARTIFACTS: PASS`，退出 0。原始 TAP、全量输出、浏览器重跑及快照比对日志均在独立临时目录。生产差异 `git diff --check` 退出 0。

全仓结束后复核 HEAD 和 1427 文件指纹，均与测试前及派单一致。

## 结论

F-03、未知静态边界、F-01 与 F-02 均通过。单作品空比较集误发布已闭合，后台封面恢复和发布回执未见联动回归。prove-it 单画师先通过，原 916 位抓取结果与同一停机状态副本的 Chrome 取证分别通过核验，原整体命令仍记录退出 1。五项判据和全部独立门禁通过，阻断项 0。

CLOSING24_AUDIT_R4: PASS
