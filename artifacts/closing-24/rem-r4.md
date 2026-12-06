# CLOSING-24 整改 r4

B02 · seq 1098 · GM-067 · 静态图正向准入及两阶段隔离验收。

## 候选基线与前置门禁

按 r3 路径字典序与 LF 清单算法复算，1427 个代码文件，SHA-256 `5c16537799906ad6e5ea0c6c7b733708e8132ff38f89c1a49028052bf6c9bb63`，`CODE_COUNT=0`。HEAD `4967394509cd78ddbaed279062ec895e0530ac03`。读取该候选 r3 全仓原始 TAP，2722 项，2721 通过、0 失败、1 跳过，退出 0。重跑 §6 五项，结果为 `PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1989`，均退出 0。派单机检 `OK … (11 lines)`。

运行日志根目录 `D:/tmp/closing24-r4-20261205-162417`。清单结构实读为 916 个匿名画师、24351 条作品输入，其中 P 17186、D 105、Y 7060，35 位无可解析作品。

## 红态回环

`node --test --test-concurrency=1 --test-reporter=tap tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs`，产品仍为 r3。新对照使用同一动态 WebP 的前 12 字节，已收 HTTP 200，正文超时，传输失败正文字节数为 0。实测误供货 `HTTP=200 cached=true ready=1 similarity=available`，期望 404。退出 1，9 项中 7 通过，新增子用例和父用例共 2 失败。F-01/F-02、已读到动画证据的 F-03 及静态 WebP 保持项通过。日志 `red.tap`。

首个完整隔离验收另外发现 8 个真正动态的 Y WebP 虽无缓存和就绪事件，仍有 `released` 行。按同一动态内容建立单作品真实抓取回归，`node --test --test-name-pattern='1098 connected' --test-reporter=tap tests/integration/crawl/1033-connected-pairs.test.mjs` 实测 `previewFacts` 得到版本事实，期望 `null`，退出 1，0 通过、1 失败（`release-red.tap`）。

## 实现与取舍

`image/format.js` 的 `classifyPartialImage` 调用既有动画识别器，并对 JPEG 使用既有解码探测取得有效帧头证据，给出 `animated`、`static`、`unknown` 三种分类。封面域只在正确请求端点 HTTP 200 后正文超时且收过字节时使用该分类。已知动画继续以不可重试结果排除，证据不足沿用传输失败与可重试结果，已知静态允许交付之前完整解码的样图。完整原件继续走原解码准入。

隔离库工作 657 的既有回执为 `coverOk=false, similarityOk=true, pendingWorks=[]`。必要相似对为空时，比较阶段正常返回成功，由于下游只读相似度回执而出现错误发布。抓取执行器现在用已有的自身封面结果决定能否继续相似度阶段，暂不可用封面仍通过现有 `pendingWorks` 等待恢复。发布、重访判据和补回共用原有回执，未增加平行门槛。[抓取落点](../../src/server/crawl/engine.js#L101) · [单作品回归](../../tests/integration/crawl/1033-connected-pairs.test.mjs#L82)

[选择] 已拒绝或尚未供货的封面停止当前作品的相似阶段，保留失败回执和现有恢复出口。备选是在瀑布流端过滤，或只在发布门补查。两者都保留错误的相似度成功回执，重访仍可能跳过。

[选择] 对截断图像只启用现阶段有正向判据的 JPEG 静态分支，其余仅凭截断头仍按未知。备选是每种格式逐一建立静态前缀判据，或把动图特征暂未出现当作静态。前者需要额外格式结构证据，后者与裁定冲突。完整静态 WebP 继续正常处理。JPEG 回环停在距末尾 2 字节处，真实解码器能读取帧头，同时传输仍确认为失败。

[选择] 隔离运行使用真实 `main.js`、独立数据库、实际浏览器和真实回环协议夹具。以启动预加载隔离所有平台 HTTP 目的地、合成授权与号池资格，缩短模拟超时和对回环的 Pixiv 节流。备选是访问真实上游账号和代理，或使用仅在内存模拟业务结果的测试。前者超出数据边界，后者无法验证真实响应到缓存和 UI 的因果链。隔离钩子使用生产入口及既有下游实现。

## 定向绿态与直接消费方

`node --test --test-concurrency=1 --test-reporter=tap` 定向运行 1098 封面回环、平台适配器、高清预览、静态 AVIF 链、1033 连接相似度回执、抓取发布门及引擎单测，61 通过、0 失败、退出 0（`final-targeted.tap`）。F-01 动态完整排除与 404 回退、F-02 JPEG 静态已证供货、F-03 已证动态排除、未知超时不得供货、双静态优先样图和静态 WebP 均按 1098 的回环子用例证实。证据不足格为 404、无缓存、无就绪发送、相似度 `pending`。下载联动收到实际逐块进度后仍以原契约报失败。新增单作品回归核实无瀑布流事实且 `coverOk=false, similarityOk=false`。生产传输模块无改动。

## 单一画师隔离验收

`node artifacts/closing-24/prove-cohort.mjs single D:/tmp/r275-closing24-cohort-916.json D:/tmp/closing24-r4-20261205-162417/acceptance-final`，环境变量 `CLOSING24_CANDIDATE=c1e5b852661196e5d5adee2ed08ed9083c952a35620ee544004a24b335829f6c`。真实清单中匿名 Y 单源画师 1 位、55 条作品输入，实测 1 位启动发现并自动绑定、1 个抓取任务完成。6 条合成上游作品实际经封面链处理，3 条静态成功缓存并发送就绪，3 条动态或证据不足均拒绝，误收 0。2 条已发布为瀑布流卡片，另 1 条已供货的静态超时样图仍在相似度发布门等待。公开 HTTP 读面按发布门状态响应，封面缓存和事件独立核验。

Chrome 经画师侧栏、瀑布流、打开预览三步通过，控制台错误 0。截图 [画师选择](prove-it-screenshots/single-01-artist.png)、[瀑布流封面](prove-it-screenshots/single-02-cover.png)、[预览](prove-it-screenshots/single-03-preview.png)。`COHORT_SINGLE: PASS`，退出 0，日志 `acceptance-final/single.log`，独立数据目录 `acceptance-final/single-c3oJRl`。该次成功生成与最终候选及输入清单哈希绑定的 `single-pass.json`。

## 916 位隔离验收

`node artifacts/closing-24/prove-cohort.mjs full D:/tmp/r275-closing24-cohort-916.json D:/tmp/closing24-r4-20261205-162417/acceptance-final`。完整清单逐行输入。画师及来源作品号来自授权匿名清单。本地文件内容、远端目录与图片、Pixiv 授权和端口资格均为隔离夹具。程序自身按既有抽样规则作启动发现。

首次隔离运行 `full-XiBF4r` 已由真实应用登记 916 位画师、24351 条作品，模拟 Pixiv 单口在发现和自动回捞并发时进入容量退避，夹具拦停 30 秒重试。该进程经自身 `/api/exit` 正常关闭。对模拟号池瞬时空槽竞争增加有限等待后，第二次运行完成 881 位的身份发现，其中自动绑定 604、待确认 277。验收读回按临时目录名映射，遇到后台正式重命名后失败。隔离库核实 916 个稳定原始别名全部保留，修正验收工具沿用原始别名，按正常侧栏单画师入口验证浏览器，再跑单样本 `acceptance-r3/single-ApNTdQ`，六格、三张截图与零控制台错误再次通过后，从新空状态目录执行全量。生产候选全程未改。整体结果待运行收尾。

首个实际跑完抓取的目录 `acceptance-r3/full-WjqtU2`，881/916 位完成抓取，35 位保持待识别且无候选、绑定或抓取任务。915 个回环作品中 597 个静态供货成功，8 个动态误进入公开瀑布流，整阶段失败并留下具体回执。在连通回归转绿后，以最终候选重新进行单样本并取得 PASS，再启动独立空状态的 `acceptance-final` 全量验收。

最终隔离库 `acceptance-final/full-zhN1kI` 实测 916 位和 24351 条作品输入。881 位有效处理并完成 881 个目录任务，其中 604 位自动绑定，277 位经应用正规候选确认入口模拟确认。35 位无可解析作品号均保持待识别，无候选、绑定或抓取任务。实际触及 881 个目录、915 个合成作品，597 个静态图缓存并发出就绪回执，318 个拒绝，动态或未知误缓存、误发就绪、误发布合计 0。8 个静态作品通过相似度门成为可浏览卡片，另 589 个已供货静态作品仍为 `gate_pending`。上游夹具未收到未定义路径，跨出回环请求为 0。统计与逐作品记录见该目录的 `results.json`。

| 合成上游图像 | 通过供货 | 拒绝供货 |
| --- | ---: | ---: |
| 完整 JPEG | 292 | 0 |
| 完整静态 WebP | 288 | 0 |
| 已证静态 JPEG 正文超时 | 17 | 0 |
| 完整动态 WebP | 0 | 284 |
| 已证动态 WebP 正文超时 | 0 | 17 |
| 动静证据不足 WebP 正文超时 | 0 | 17 |

全量抓取完成后的首次浏览器定位超时，保留整批结果。浏览器证据重试复制该完成状态，固定验收副本的启动后台流程，通过既有选择用例设定初始单画师勾选，走实际页面的侧栏检索、单画师瀑布流与预览，保持同一候选和同一批结果。该 UI 取证设置只用于完成态副本。

`node artifacts/closing-24/prove-cohort.mjs browser D:/tmp/r275-closing24-cohort-916.json D:/tmp/closing24-r4-20261205-162417/acceptance-final full-zhN1kI` 退出 0，`COHORT_BROWSER: PASS`。实测 Chrome 控制台与页面错误 0，封面和高清预览均确认实际图片已加载。截图 [侧栏检索](prove-it-screenshots/full-01-artist.png)、[瀑布流封面](prove-it-screenshots/full-02-cover.png)、[高清预览](prove-it-screenshots/full-03-preview.png)。日志 `acceptance-final/browser-final.log`。原全量命令的浏览器超时及退出 1 保留在 `acceptance-final/full.err` 和 `full.log`。结合该次抓取的逐作品结果与完成态副本的浏览器结果，合并核对输出 `COHORT_EVIDENCE: PASS input=916 processed=881 skipped=35 fixtures=915 static=597 rejected=318 admittedDynamicOrUnknown=0 screenshots=6`。

## 后置门禁、指纹与未验范围

需求包与四项校验器对最终候选复跑均退出 0，末行同前置。归属快照 `node tools/export-contract.mjs --seqs 1098 --out D:/tmp/closing24-r4-20261205-162417/final-contract-snapshot.json`，`modules=481 seq=274/1 missing=0 state=28`，退出 0。钩子后缀体积检查 `CODE_COUNT=0`，本轮触及文件的 `git diff --check` 通过。隔离前端构建 `node node_modules/vite/bin/vite.js build --outDir D:/tmp/closing24-r4-20261205-162417/web` 通过，有既有体积提示。

前一个候选 `6dad178b52a64a7616ef38f747b2d18e98f607a3fd316eb66ebb7df4fa695a56` 的串行全仓通过 2722 项、0 失败、1 既有跳过。最终候选 `c1e5b852661196e5d5adee2ed08ed9083c952a35620ee544004a24b335829f6c` 的串行全仓 `node --test --test-concurrency=1 --test-reporter=tap` 共 2724 项，2723 通过、0 失败、1 既有端口环境跳过，`duration_ms 591891.8412`，`NODE_TEST_EXIT=0`，日志 `final-full.tap`。两阶段及串行全仓结束后按 r3 算法复算 1427 个代码文件，指纹一致。HEAD 仍为 `4967394509cd78ddbaed279062ec895e0530ac03`，未提交、未推送。

未验证项包括真实平台出网、真实账号授权和真实远端作品的完整图库抓取。验收使用真实匿名输入队列与已知标签的编码图像夹具，两类事实分别计数。未读取原库，也无正式图片下载任务介入此验收。

## 最高要求第 2—5 项自证

2. **模块化**。动静分类只由图像域给出，移除图像格式识别职责时完整和截断分类一起失效。封面域消费导出的分类函数并完成样图决策，移除封面供货职责时这些输出一起失效。生产无新增继承或模块级可变状态。工具处于验收目录，通过隔离启动边界接入。
3. **禁止补丁套补丁**。替换了 r3 的超时许可条件，复用动画识别和 JPEG 解码入口。完整与截断判定共用既有动画权威，样图回退仍只有一个选择点。
4. **禁止给不存在的东西加判定、校验**。新增分类公开面有封面域生产消费者。调用前已有真实响应状态与逐块证据，未知与动态都有真实回环。失败正文仍维持传输契约。
5. **必须留下良好的修改空间**。支持更多截断格式的正向证据时只需改图像域分类，封面域只消费分类结论。缓存、发布和相似度继续走同一供货结果。

三项改法的机检和可运行反例见上文。抓取阶段直接消费已取得的封面结果，零新增导出、存储字段或模块状态。单作品动画、空比较集和临时故障恢复均有联动用例。

CLOSING24_REM_R4: PASS
