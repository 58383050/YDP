SECOND_REVIEW_FULL: FAIL/3

# B06 M5 施工全量审核 r1

## 派单越界检查

派单越界检查：无

`node tools/check-dispatch.mjs --strict D:/tmp/b06-m5/dispatch-codex-r1.md` 实跑三项 PASS（`five-lines=11`、`BATCH=B06 SEQ=77,80 MUTATE=1 条`、`method-words=0`）。逐项人工回读，§2 要求核验的结果由证据判定，§1 的义务表、计划和施工申报是取证索引。范围块通过批次归属校验，实际写入按 §0 收窄到唯一报告与授权探针路径。

## M5-1 功能完整与逐行记账

**FAIL，涉及 F1、F2。** 回读原件 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:507–510,525–528` 及 `GM_F07.json:1`、`GM_F08.json:1` 的 GM-067、GM-066、GM-089。逐字比对得到 `G-CAND-83 EXACT=true`、`G-CAND-86 EXACT=true`。`ledger/BATCH_PLAN.csv:78,81` 均归 B06。逐字段比对 `fill.json:53–72` 与 `rows-b06-m5.csv:2–3` 的 `id`、`loc`、`test/ev`、`status`、`depends`，结果 `FILL_KEYS=76 CSV_ROWS=2 FIELD_DIFF=0 LOC_BAD=0`。18 个所列锚点逐个回读均落到对应函数、常量或入口。两账字段一致，运行义务判定见下表。

| seq | 正向义务实证 | 保留、排除义务与状态 |
|---|---|---|
| 77 · G-CAND-83 | 新用例 6/6。实产 AVIF 过缓冲和流式 `1700×770` 准入，`1699×770` 被拒；正式下载路由/任务夹具保存 `.avif` 与原字节。独立使用实产 `1700×770` AVIF，经 `selectDownloadVersion` → `createHttpTransfer` → `createOriginalSink` 落盘，字节恒等。高清端点 `200 image/avif` 原字节，封面生成 `800×362` WebP，`metricsOfPair` 成功，`77-static-avif-chain.test.js:277` 验证同画师入簇。 | 原图写入无转码，实际尺寸门槛、P＞Y＞D 正式选源及身份相关实现保持原调用路径。实产动画 AVIF、动态 WebP、双帧 GIF 均在高清端点返回 415，单帧 GIF 返回 200，ugoira ZIP 的原仓排除断言通过。流式正式下载可落盘真实双帧 GIF（F1），现账 `已实现` 缺少该排除义务的成立条件。 |
| 80 · G-CAND-86 | 新用例 6/6。JPEG、PNG、静态 WebP、静态 AVIF 有真实编码样本、尺寸探测、原字节写入、高清端点、封面及比较证据。有效静态 JXL 独立复测，`ffprobe` 确认 `jpegxl`、`1700×770`、1 帧。`writeOriginal` 直调保留 `.jxl` 与字节，高清端点 `200 image/jxl` 返回原字节，待确认内容读面亦返回原字节。 | JXL 正式准入、像素级封面和比较仍缺运行期解码。`未实现` 符合 `ledger/BATCH_PLAN.md:204–219` 整行判定与第一段登记口径，未声称等另一批次交付。正式下载的 GIF 流式排除断裂（F1），APNG 和动画 JXL 漏判（F2）。 |

账目 `ev` 去重后实际执行 `node --test tests/integration/image/77-static-avif-chain.test.js tests/integration/image/80-static-formats-chain.test.js tests/unit/preview/preview-format.test.js`，`tests 17 / pass 17 / fail 0 / skipped 0`，退出 0。

当前运行期为 Node `v24.21.0`、`sharp 0.34.0`、libvips `8.16.1`。直接读取 `sharp.format.jxl.input` 得 `{"file":false,"buffer":false,"stream":false}`。对同一有效静态 JXL，`assertOriginalAdmission` 与 `assertOriginalFileAdmission` 均拒绝 `code=decoder_unavailable`、`message=decoder_unavailable_image/jxl`。`metricsOfPair` 同样拒绝。仅有本地 JXL 原图且远端候选为空时，`createCoverFetcher.fetchCover` 返回 `ok=false reason=no_source`。`writeOriginal` 是校验后的写入原语，直调成功仅覆盖写入原语；`src/web/waterfall/PreviewImage.vue:94–99,118–123` 还要通过浏览器解码才发布图片，本轮独立验证至真实 HTTP 端点。

施工申报的 JXL 用例在 `80-static-formats-chain.test.js:35–42` 用六字节码流头或无图像载荷的容器，`:83–90` 在支持解码的分支并未跑 JXL 成功断言。可采为嗅探、字节传递及运行期缺口的证据。独立探针补上真实静态样本和实际拒绝结果。JXL 运行期欠账按 `未实现` 单列，批次第一段口径允许该欠账登记，五格式功能验收仍欠 JXL 实产成功证据。`artifacts/B06/plan.md:328` 的单依赖五格式目标仍待完成。

## M5-2 候选差异、归属快照与门禁

**PASS。** 独立递归读取 `src/`、`tests/` 及 `artifacts/B06/fill.json`，按文件实际字节计算 SHA-256，与 `D:/tmp/b06-m5/baseline.json` 对比。`BASE=929 CUR=932 added=3 modified=8 removed=0`，与申报一致。

| 变化 | 路径 | 字节 |
|---|---|---:|
| 新增 | `src/server/image/format.js` | 8,469 |
| 新增 | `tests/integration/image/77-static-avif-chain.test.js` | 13,245 |
| 新增 | `tests/integration/image/80-static-formats-chain.test.js` | 11,053 |
| 修改 | `src/server/cover/fetcher.js` | 6,647 |
| 修改 | `src/server/download/size-admission.js` | 1,263 |
| 修改 | `src/server/library/naming.js` | 8,566 |
| 修改 | `src/server/preview/hd.js` | 5,737 |
| 修改 | `src/server/restore/pending.js` | 10,110 |
| 修改 | `src/server/similarity/comparator.js` | 7,073 |
| 修改 | `tests/unit/preview/preview-format.test.js` | 4,782 |
| 修改 | `artifacts/B06/fill.json` | 46,752 |

- `node D:/tmp/b05-fp.cjs` 和独立清单计算一致，`FILE=931 BYTES=65553 SHA=77c500c9dbd12bef70af06f68ffa80d8fb6956630b41a0f93011437662a12326`（`BYTES` 为清单文本字节数）。同算法加入 `fill.json` 后为 `FILE=932 BYTES=65604 SHA=bb91e820e2212fcfa4ccd9796ed7b66d36764919c644a3c486355b9074e49490`。
- 两份 M5 附件独立取指纹。`rows-b06-m5.csv` 为 `0a8e05e4711a8a82caa74acb03c23c7a0806a5a56861d446b245c5b3f9ce54f1`。`node tools/export-contract.mjs --out D:/tmp/b06-m5/review-r1-snapshot.json --seqs 77,80` 返回 `modules=336 seq=114/2 missing=0 state=6`，生成件与待审 `contract-snapshot.json` 的 SHA-256 均为 `7319e834cdb427861d2ace135252e6662e2e9f4bee1c367142404f7d115c8924`。
- 按钩子所列代码扩展名查 `src/`、`tests/`，`CODE_COUNT=0`，最大 `tests/e2e/waterfall/waterfall.spec.js` 19,992 B。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。`node tools/verify-batch-table.mjs B06` → `PASS T6 fill 键集合 — 76 键全部命中`、`已实现 74 / 未实现 1 / 待依赖 1`、`PASS BATCH-TABLE B06`。`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1460`。四命令均退出 0。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`（102 文件，536 G，`zip_compared=true`）。独立运行范围为派单允许的定向用例、探针及校验器。全量产品测试和构建的数值属于施工申报。

## M5-3 跨层消费端联动

**FAIL，涉及 F1、F2。** 两组定向回归实跑 `81 pass / 0 fail` 和 `9 pass / 0 fail`，退出均为 0。命令在仓库根目录执行，参数限定如下。

```powershell
$env:TMP='D:/tmp/b06-m5'
$env:TEMP=$env:TMP
node --test `
  tests/integration/preview/hd-fetch.test.js tests/integration/preview/preview-cache.test.js `
  tests/integration/restore/798-pending-confirm.test.js tests/integration/restore/800-pending-persist-restart.test.js tests/integration/restore/801-pending-terminal-no-retry.test.js `
  tests/unit/download/716-original-format.test.js tests/unit/download/720-obtained-size-admission.test.js tests/unit/download/720-file-read-error-retry.test.js tests/unit/download/720-reject-release-retry.test.js `
  tests/unit/download/1066-stream-truncated-admission.test.js tests/unit/download/1066-streaming-transfer.test.js `
  tests/integration/cover/741-cover-long-term-cache.test.js tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js `
  tests/unit/similarity/comparator.test.js tests/unit/similarity/683-pair-failure.test.js tests/unit/similarity/681-comparator-production.test.js `
  tests/unit/library/naming.test.js tests/integration/library/scanner.test.js tests/unit/download/1030-site-naming.test.js `
  tests/integration/download/736-current-version-preview-only.test.js tests/integration/download/736-deleted-preview-premise.test.js
node --test --test-reporter=spec `
  tests/unit/download/71-source-priority-no-preview-fallback-state.test.js tests/unit/download/1066-static-version-selection.test.js `
  tests/integration/download/1030-selected-y-tags-chain.test.js `
  tests/unit/similarity/681-comparator-surface.test.js tests/unit/similarity/681-comparator-immutable.test.js
```

以下反证走现有函数、真实回环 HTTP、真实文件写入与 SQLite 内存库。复跑命令为 `node D:/tmp/b06-m5/review-r1-formats.mjs`。输入均为 `D:/tmp/b06-m5/review-r1-*` 下编码产物。`ffprobe` 校验了动态 AVIF 的 AV1 动画轨为 2 帧、动态 WebP 2 帧、GIF 单／双帧、APNG 2 帧及 JXL 单／双帧。

**F1 · 正式文件流只用 64 KiB 前缀排除动图。** `src/server/image/format.js:235–260` 最多收集 65,536 B，随后只把此前缀传给 `classifyHeader`。`:126–150,175` 的 GIF 计数需要走到第二个图像描述符。高清预览和缓冲准入会检查同一文件的完整字节。

正式下载从 `download/service.js:163,184` 调用 `download/source-selection.js:42–46`，来源缺体积即选文件流。`download/worker.js:22–24,39–40` 转交取件结果，`download/domain.js:89–90` 将尺寸校验接到 `download/transfer.js:25–48`，经 `download/size-admission.js:29–31` 进入 `image/format.js:235–268`。准入通过后，`download/runner.js:80–87` 提交暂存文件。用 `ffmpeg.exe -f lavfi -i 'testsrc2=size=1700x770:rate=2' -vf 'noise=alls=28:allf=u:all_seed=17' -frames:v 2 D:/tmp/b06-m5/review-r1-two-frame-large.gif` 编码，实产 531,949 B，`ffprobe` 解码 2 帧。探针由正式选版函数选择文件流，再用生产 HTTP 取件、尺寸准入及写入器提交。

```text
FORMAT two-frame-large.gif  fullAnimation=true prefixAnimation=false decodedPages=2
DOWNLOAD_GIF streamed={outcome:accepted,streamChosen:true,original:true,fileRelPath:two-frame-large.gif}
DOWNLOAD_GIF buffered={outcome:rejected,code:animatable_excluded}
HD two-frame-large.gif http=415
```

**F2 · PNG 和 JXL 缺少动画判定。** `src/server/image/format.js:101–107,171–178` 能识别 `image/png` 和 `image/jxl`，动画判定对两者一律返回 `false`。实际交互是 `http/routes.js:70–80,131` → `preview/routes.js:29–42` → `preview/hd.js:96–103`。APNG 还走到 `image/format.js:201–205,227–231,259–268` 的正式准入、`cover/fetcher.js:157–162` 的封面和 `similarity/comparator.js:97–107` 的度量。JXL 在当前运行期正式准入遇到解码器缺失，高清取图在此之前已经放行。两件实产输入的编码命令如下。

```powershell
ffmpeg.exe -f lavfi -i 'testsrc2=size=1700x770:rate=2' -frames:v 2 -c:v apng -threads 1 -f apng D:/tmp/b06-m5/review-r1-animated.png
ffmpeg.exe -f lavfi -i 'testsrc2=size=96x64:rate=2' -frames:v 2 -c:v libjxl_anim -threads 1 -f image2pipe D:/tmp/b06-m5/review-r1-animated.jxl
```

```text
ffprobe animated.png: codec_name=apng|width=1700|height=770|nb_read_frames=2
ffprobe animated.jxl: codec_name=jpegxl_anim|width=96|height=64|nb_read_frames=2
FORMAT animated.png fullAnimation=false memory=accepted stream=accepted
DOWNLOAD_STREAM animated.png stream=true outcome=accepted original=true
PIXELS animated.png cover={ok:true,type:image/webp,dims:[800,362]} similarity={outcome:accepted}
HD animated.png http=200 type=image/png original=true
HD animated.jxl http=200 type=image/jxl original=true
```

消费端交叉核对结果如下。采信回归集运行结果与反例，并区分直接写入、像素解码和 HTTP 原字节出口。

| 消费面 | 独立结果 |
|---|---|
| `preview/hd.js:51–60,96–103` | 本地优先、同页临时故障回退、旧版及已删条件用例绿。实产动态 AVIF、WebP、GIF 返回 415；静态 AVIF、单帧 GIF、静态 JXL 原字节返回 200。APNG、动画 JXL 漏判见 F2。 |
| `restore/pending.js:169–184` | 798/800/801 持久化、人工处置、不可读分流回归绿。实产静态 AVIF/JXL 经 `intake` 和 `content` 原字节读回，分别为 `image/avif`、`image/jxl`。 |
| `download/size-admission.js:13–31` | `1700×770`、截断、读盘错误、重试清理、选源和扩展名用例绿。实产静态 AVIF 正式文件流原字节提交，双帧 GIF 和 APNG 反例分别见 F1、F2。 |
| `cover/fetcher.js:56–74,148–168` | 两个方向保比例、本地优先、Pixiv 原比例远端、缓存回归绿。实产静态 AVIF `1700×770` → WebP `800×362`。APNG 被取第一帧生成封面见 F2。 |
| `similarity/comparator.js:97–112,164–177` | 比较器、生产注入、解码错误不落页对事实回归绿。实产静态 AVIF 可算度量，JXL 报能力缺失。APNG 可算度量见 F2。 |
| `library/naming.js:24,38,93` | 命名及扫描回归绿，`.avif`／`.jxl` 符合图片后缀读面。`download/writer.js:93,105` 字节和内容键沿用既有提交路径。 |

## M5-4 模块化与单一权威

**PASS，四子条与嗅探／动画定义归属成立。** 回读当前候选的源码、导出、调用方和归属快照。

| 改动模块 | 实际输出、消费方与共灭职责 |
|---|---|
| `image/format.js` | 供 `preview/hd.js`、`restore/pending.js`、`download/size-admission.js`、`cover/fetcher.js`、`similarity/comparator.js` 识别字节、排除动画或探测解码。移走图片格式能力，字节识别、动画结论、可读性、尺寸事实及格式错误同失效。模块只依赖 Node 文件流和 `sharp`。 |
| `preview/hd.js` | `http/routes.js:70–80` 组装、预览缓存消费 `fetchPreview`。移走高清取图，本地优先、合法远端解析、同页回退及结果全部失效。 |
| `download/size-admission.js` | `download/domain.js:90,98` 分别绑定文件与缓冲校验。两者共用尺寸阈值与选版承诺检查。移走正式原图准入，两种取件形态的尺寸裁定与向 `download/unreadable.js:7–11` 提供的准入失败码接口均失去用途。错误字面只有 `image/format.js` 持有。 |
| `cover/fetcher.js` | `cover/generator.js:4` 组装 `fetchCover`，同一输出服务于缓存生成。移走封面取得，封面选源、用口等待、内容和原比例缩放同失效。 |
| `restore/pending.js` | `wiring/restore-domain.js` 组装，补回受理及下载执行消费批次成员、暂存与结算，`restore/routes.js` 消费列表、候选内容与人工处置。移走待确认生命周期，上述结果同失效。该模块的暂存批次 `registeringBatches` 由工厂实例持有，`beginBatch/endBatch` 写，`isBatchHeld` 读。 |
| `similarity/comparator.js` | `wiring/similarity.js:11,32–35` 注入 `metricsOfPair` 和 `comparePair`。阈值、直接/对齐分支、指纹与度量随页对比较一并失效；本次改动位于 `fingerprint` 取字节入口。 |
| `library/naming.js` | 归档与正式下载消费路径/文件名构造，`library/scanner.js`、`library/renamer.js`、`library/rotations.js`、`waterfall/repository.js` 消费命名解析、图库识别或旋转边车对应。移走本地图片命名语法，该组生成、识别、改名与边车名称映射同失效；变更点 `IMAGE_EXT` 为模块私有，由扫描端的 `isImageFileName` 到达。 |

- **接口依赖。** 新跨域边均指向 `image/format.js` 的公开函数或错误码，底层模块无回指。`cover/fetcher.js` 的原比例缩放和 `similarity/comparator.js` 的视觉指纹继续各自调用 `sharp` 完成像素处理。各消费方只使用返回值和公开契约。
- **组合与状态。** 3 新增、8 修改列表中的代码文件逐个扫 `class … extends` 和 `@state-holder`，均无命中。新格式映射经 `Object.freeze`，GIF/WebP/AVIF 游标、头部采集和计数只存在于调用期。六个登记仍位于 `main.js`、`artist-focus.js`、`cover-events.js`、`download-events.js`、`rotation-model.js`、`tag-cn.js`，改动模块未新增登记持有或跨边写入。
- **唯一嗅探定义。** `rg` 扫 `src/` 中 GIF 签名、`ftyp`／`avis` 与 WebP 动画块，运行实现仅命中 `image/format.js`。`misc-search/image-bytes.js:6–11,24–37` 根据本地路径扩展名选择该域的 HTTP MIME，从未读取字节签名或判定动画。`library/naming.js:24` 是文件名读面。F1/F2 证明唯一分类函数的覆盖和输入边界有缺口。另核到 `format.js:216–220,261–265` 重复同一原图完整性探测及错误字面，内存和文件流的探测流程已发生行为分叉，归入 F1 的修改空间判定。

## M5-5 公开面与运行路径

**FAIL，F3 · 生产模块公开了只由测试读取的格式能力接口及生产不可达的文件探测分支。** 运行 `node --input-type=module -e "import * as f from './src/server/image/format.js'; console.log(Object.keys(f).sort().join(','));"` 实际得到 9 个导出。逐个核对如下。

| 导出 | 生产消费 |
|---|---|
| `sniffContentType` | 高清取图与待确认内容 MIME，模块内分类亦调用。 |
| `isAnimatable` | 高清取图与封面取图，模块内分类亦调用。 |
| `decodeProbe` | 缓冲正式下载、封面及相似度，`full` 在生产确有两种取值。 |
| `decodeFileProbe` | `download/size-admission.js:30` 是唯一生产调用，恒传 `{ full: true }`。`image/format.js:235,261–267` 的 `full=false` 路径因此无生产入口。 |
| `UNDECODABLE`、`NOT_IMAGE` | `download/size-admission.js:6–10` 转出，`download/unreadable.js:7–11` 根据二者标记待人工判断的取件；相应错误码和错误消息由格式层写入。 |
| `ANIMATABLE_EXCLUDED` | `cover/fetcher.js:3,66–68,157–159` 读取同一常量并作为封面失败原因。 |
| `isDecoderSupported`、`DECODER_UNAVAILABLE` | `image/format.js:181,205` 在模块内调用能力探测，`:10,194–198` 在模块内构造错误。跨模块静态检索只命中 `tests/integration/image/80-static-formats-chain.test.js:12–15,83–90,218–221` 的测试导入和读取。 |

直接取证 `rg -n -l '\b(isDecoderSupported|DECODER_UNAVAILABLE)\b' src tests -g '*.js' -g '*.mjs' -g '*.vue'` 仅返回 `src/server/image/format.js` 和 `tests/integration/image/80-static-formats-chain.test.js`。`rg -n '\bdecodeFileProbe\(' src tests -g '*.js' -g '*.mjs' -g '*.vue'` 仅返回定义及 `size-admission.js:30`。真实 `decoder_unavailable` 错误仍对调用方可观测，F3 针对额外公开的符号和没有实际调用的可选分支。改动面生产代码未发现按测试夹具或测试环境开关的路径。JXL 头部夹具的证据粒度已在 M5-1 单列。

## M5-6 根因归并

| 根因 | 已实证的红线 | 归并范围 |
|---|---|---|
| F1 | `REVIEW.md` §1.1、§1.2。`image/format.js:235–268` 用 64 KiB 前缀代表完整文件的动画结论，导致 `download/transfer.js:44–48` 允许真实双帧 GIF 正式落盘。 | seq 77、80；文件流与缓冲的义务分叉、探测流程重复和 seq 77 状态均随同一根因核对。 |
| F2 | `REVIEW.md` §1.1。`image/format.js:171–178` 将实产 APNG 与动画 JXL 判静态，`preview/hd.js:96–103` 两者均返回 200。APNG 另有正式落盘、封面和相似度消费的实际输出。 | seq 80；所有已复现的 PNG/JXL 动图漏判归为一项，按格式分类共用入口整改。 |
| F3 | `REVIEW.md` §1.4。`image/format.js:10,181,235,261–267` 有仅由测试导入的公开符号和无生产入口的文件探测选项。 | 同一新模块对外契约超出真实调用需求，按一项计。 |

五项分别判定如下。

1. **功能完整 `FAIL`**。F1、F2 已在正常取件、高清出口或正式落盘实证。seq 80 的 JXL 解码能力另按未实现登记。
2. **模块化 `PASS`**。接口方向、共灭、组合、状态和体积均有独立核查；公开面额外符号按第 4 项判。
3. **禁止补丁套补丁 `FAIL`**。同一个原图完整性判定在 `format.js:216–220`、`:261–265` 分别执行并映射同一失败原因，两条探测流程的动画排除已出现可复现分叉，计入 F1。
4. **禁止给不存在的东西加判定、校验 `FAIL`**。F3。
5. **必须留下良好的修改空间 `FAIL`**。同一准入义务分别受内存和文件两个探测流程控制，F1 复现单处字节分类调整无法保证两个输入路径同效。

M5-2、M5-4、M5-6 共 3 项核验通过。其余三个必审项命中 3 个独立阻断根因，重叠引用只计一次。JXL 解码环境缺口按 M5-1 登记，未与 F2 的动画识别缺口合并或重复计数。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M5_BUILD_REVIEW_SECOND_R1: PASS 3 / FAIL 3
