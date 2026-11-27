# B06 M5 整改 T2 交付报告

## 1. 本轮闭环根因（Codex r2 终审唯一 FAIL：F1 文件流 64 KiB 前缀截断）

1. **统一 `ByteSource` 结构读取抽象（`src/server/image/format.js`）**：
   - 新增统一内部字节源 `bufferSource(bytes)`（`format.js:47`）与 `withFileSource(filePath, fn)`（`format.js:58`）：磁盘文件仅以 `fs.openSync` + 4 KiB 滑动读取窗按实际 chunk/box 偏移直读（`finally { fs.closeSync(fd) }` 即时释放句柄），零大内存分配、彻底消除 64 KiB 前缀截断；
   - `sniffSource`、`gifFrameCount`、`pngIsAnimated`、`webpIsAnimated`、`avifIsAnimated`（`isoBmffFtypBrands`/`isoBmffHasBox`）、`jxlCodestreamHeader`、`isAnimatableSource` 与 `classifySource` 全部统一运行于同一 `ByteSource` 抽象，内存缓冲（`decodeProbe`）与磁盘文件流（`decodeFileProbe`）执行 100% 等价的完整结构分类。
2. **大元数据 APNG 与大体积 JXL 容器闭环**：
   - **大元数据 APNG**：`pngIsAnimated(src)`（`format.js:186`）从偏移 8 起按 `[len:4][type:4]` 跳过大 `tEXt`/`iTXt`/`iCCP` 载荷，准确捕获位于 64 KiB 之后（如偏移 73,882）的 `acTL`；
   - **大体积 JXL 容器**：`jxlCodestreamHeader(src)`（`format.js:222`）借助 `isoBmffBoxHeader` 在 `jxlc`/`jxlp` box 定位后仅按 `Math.min(66, boxEnd - dataStart)` 读取码流头字节并跳读前置大 box，不再因 box 总长（如 747,710 B）超出前缀而中断解析，准确识别动画 JXL 容器的 `have_animation=1`；
   - `tests/integration/image/80-static-formats-chain.test.js:143` 新增 `acTL` 位于 64 KiB 之后的大元数据 APNG 与 `>64 KiB`（含前置大 box 与 750 KB `jxlc`）动画 JXL 容器的缓冲及流式准入拒绝回归用例。

## 2. 探针复跑实测（原件未改）

- `node D:/tmp/b06-m5/review-r2-animation-stream.mjs`：
  - `static.png`（5,982 B）：`fullAnimation=false`、`buffered=accepted`、`streamed=accepted(original=true)`
  - `animated.png`（293,477 B，`acTLOffset=58`）：`fullAnimation=true`、`buffered=rejected(animatable_excluded)`、`streamed=rejected(animatable_excluded)`
  - `large-metadata-animated.png`（367,301 B，`acTLOffset=73882`）：`fullAnimation=true`、`prefixAnimation=false`、`buffered=rejected(animatable_excluded)`、`streamed=rejected(animatable_excluded)`
  - `container-static.jxl`（74,946 B）：`fullAnimation=false`、`buffered=rejected(decoder_unavailable)`、`streamed=rejected(decoder_unavailable)`
  - `container-animated-small.jxl`（6,935 B）：`fullAnimation=true`、`buffered=rejected(animatable_excluded)`、`streamed=rejected(animatable_excluded)`
  - `container-animated-large.jxl`（747,710 B）：`fullAnimation=true`、`buffered=rejected(animatable_excluded)`、`streamed=rejected(animatable_excluded)`
  - `raw-animated-large.jxl`（747,670 B）：`fullAnimation=true`、`buffered=rejected(animatable_excluded)`、`streamed=rejected(animatable_excluded)`
- `node D:/tmp/b06-m5/review-r1-formats.mjs`：全部既有样本保持通过（`two-frame-large.gif`/`animated.webp`/`animated.avif`/`animated.png`/`animated.jxl` 缓冲与流式均 `animatable_excluded` 且 HD 415；`static.avif`/`static.gif` 均通过）。

## 3. 相对 `D:/tmp/b06-m5/baseline.json`（929 项）与两账对齐

- 基线比对：`BASE=929 CUR=932 added=3 modified=8 removed=0`
  - 新增（3）：`src/server/image/format.js`（13,265 B）、`tests/integration/image/77-static-avif-chain.test.js`（14,353 B）、`tests/integration/image/80-static-formats-chain.test.js`（17,469 B）
  - 修改（8）：`artifacts/B06/fill.json`、`src/server/cover/fetcher.js`、`src/server/download/size-admission.js`（1,247 B）、`src/server/library/naming.js`、`src/server/preview/hd.js`、`src/server/restore/pending.js`、`src/server/similarity/comparator.js`、`tests/unit/preview/preview-format.test.js`
  - 删除（0）：无
- 两账一致：`artifacts/B06/fill.json`（76/76 键满齐：已实现 74 / 未实现 1 / 待依赖 1）与 `artifacts/B06/m5/rows-b06-m5.csv` 校准 `format.js:155, :316, :368, :375` 行锚，`TOTAL_FILL_KEYS=76 M5_ROWS=2 FIELD_DIFF=0 LOC_BAD=0`。

## 4. 全量门禁实跑结果（全部在最终落盘后执行）

- **全量单测与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `TEST_EXIT=0`（dot 计数 `1708 passed, 0 failed`）。
- **前端构建**：`npm.cmd run build` → `BUILD_EXIT=0`（`dist/web/index.html 0.44 kB`、`assets/index-D20zpm0g.css 781.41 kB`、`assets/index-CczXg2R_.js 458.36 kB`）。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`（`统计：已实现 74 / 未实现 1 / 待依赖 1`）
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1456`
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m5/contract-snapshot.json --seqs 77,80` → `SNAPSHOT modules=336 seq=114/2 missing=0 state=6`。
- **单文件体积检查**：`CODE_COUNT=0`（全部 `src/`、`tests/` 代码文件 ≤20,000 B；`format.js` = 13,265 B）。
- **最新指纹**：`node D:/tmp/b05-fp.cjs` → `FILE=931 BYTES=65553 SHA=4aacd8c0315eb299570465057189bf60caf6cb62689909d9d5ead0beb83bbb21`。

## 5. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：全部消费方只经 `src/server/image/format.js` 7 个生产消费导出接口交互；`format.js` 职责单一、无新增 `extends`、无模块级可变状态（`state=6` 不变）；`CODE_COUNT=0`。
- **第 3 项（禁止补丁套补丁）**：通过 `ByteSource`（`bufferSource`/`withFileSource`）让内存缓冲与磁盘文件流共用唯一一套块/箱分类实现，再经唯一 `probeSharpImage` 探测完整性，彻底消除双轨分叉。
- **第 4 项（禁止给不存在的东西加判定）**：保持 7 个生产导出，`decodeFileProbe` 无死选项，`PASS ZERO-READER keys=1456`。
- **第 5 项（留下良好修改空间）**：新增任何图像容器/块结构动图判据只需在 `src/server/image/format.js` 单点增补，内存与磁盘文件流路径自动同步生效。

B06_M5_FIX_T2: DONE 1 / PARTIAL 0
