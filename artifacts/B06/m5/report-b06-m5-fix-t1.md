# B06 M5 整改 T1 交付报告

## 1. 本轮闭环根因（Codex r1 全量审核 F1–F3）

1. **F1（流式文件动图排除与内存/文件探测统一，`src/server/image/format.js`）**：
   - 将 `decodeProbe`（内存）与 `decodeFileProbe`（文件流）共享的元数据可读性、头部分类、`pages > 1` 动图判定与 `stats()` 完整性探测抽成单一内部辅助函数 `probeSharpImage(image, getBytesForClassify, full)`（`src/server/image/format.js:295`），消除两处重复判断与行为分叉；
   - 两路径均构造 `sharp({ sequentialRead: true, animated: true })`（`:318, :324`），当 `meta.pages != null && meta.pages > 1` 时统一抛出 `animatableError()`（`code: 'animatable_excluded'`），彻底阻断第 2 帧在 64 KiB 之后的大双帧 GIF 经流式下载路径落盘；
   - `tests/integration/image/77-static-avif-chain.test.js:134` 新增实产大双帧 GIF（228,285 B，64 KiB 前缀 `isAnimatable === false`、全文件 `pages === 2`）流式准入拒绝用例。
2. **F2（补齐 APNG 与动画 JXL 动图判定，`src/server/image/format.js`）**：
   - **APNG**（`pngIsAnimated`，`src/server/image/format.js:139`）：在 8 字节 PNG 魔数后顺序遍历 `[len][type]` chunk 直到 `IDAT`/`IEND`，出现 `acTL` 即判 `isAnimatable = true`；
   - **动画 JXL**（`jxlCodestreamPayload` + `jxlIsAnimated`，`src/server/image/format.js:169, :207`）：支持裸码流（`FF 0A`）与 ISO-BMFF 容器（`jxlc` / `jxlp`），按 ISO/IEC 18181-1 LSB-first 解析 `SizeHeader` 与 `ImageMetadata`（含 `all_default`、`extra_fields`、`orientation`、`have_intrinsics`、`have_preview`）读取 `have_animation` 位，为 `1` 即判 `isAnimatable = true`；
   - 复跑 `node D:/tmp/b06-m5/review-r1-formats.mjs` 实测确认：`review-r1-two-frame-large.gif`、`review-r1-animated.png`（APNG）、`review-r1-animated.jxl`（动画 JXL）全部 `fullAnimation=true`、内存与流式准入均为 `rejected/animatable_excluded`、`/api/preview/hd` 均返回 `415`、`cover/fetcher` 与 `similarity/comparator` 均被 `animatable_excluded` 排除；同时 `review-r1-static.gif`、`review-r1-static.avif`、`review-r1-static.jxl` 与静态 PNG 均保持 `fullAnimation=false`；
   - `tests/integration/image/80-static-formats-chain.test.js:121` 新增 APNG 与动画 JXL（码流 + 容器）全链排除及静态 PNG/JXL 放行正式用例。
3. **F3（清理无生产消费导出与不可达分支，`src/server/image/format.js` & `src/server/download/size-admission.js`）**：
   - 移除 `isDecoderSupported` 与 `DECODER_UNAVAILABLE` 的 `export`（保留为模块内部实现，`src/server/image/format.js:11, :264`）；`format.js` 对外导出精简为 7 个全有生产调用的符号：`sniffContentType`、`isAnimatable`、`decodeProbe`、`decodeFileProbe`、`UNDECODABLE`、`NOT_IMAGE`、`ANIMATABLE_EXCLUDED`；
   - 移除 `decodeFileProbe(filePath)` 无生产调用的 `{ full = true }` 可选参数（`src/server/image/format.js:323`、`src/server/download/size-admission.js:30`），恒执行完整探测。

## 2. 探针复跑输出（`node D:/tmp/b06-m5/review-r1-formats.mjs`，原件未修改）

- `two-frame-large.gif`：`fullAnimation=true`、`decodedPages=2`、`memory=rejected(animatable_excluded)`、`stream=rejected(animatable_excluded)`、`HD=415`、`DOWNLOAD_GIF streamed=rejected(animatable_excluded) buffered=rejected(animatable_excluded)`
- `animated.png`（APNG）：`fullAnimation=true`、`memory=rejected(animatable_excluded)`、`stream=rejected(animatable_excluded)`、`HD=415`、`DOWNLOAD_STREAM=rejected(animatable_excluded)`、`PIXELS cover={ok:false,reason:'animatable_excluded',retryable:false} similarity=rejected(animatable_excluded)`
- `animated.jxl`：`fullAnimation=true`、`memory=rejected(animatable_excluded)`、`stream=rejected(animatable_excluded)`、`HD=415`、`DOWNLOAD_STREAM=rejected(animatable_excluded)`、`PIXELS cover={ok:false,reason:'animatable_excluded',retryable:false} similarity=rejected(animatable_excluded)`
- `static.jxl`：`fullAnimation=false`、`HD=200(image/jxl,original=true)`、`RESTORE_CONTENT=image/jxl(original=true)`、`memory/stream/similarity=rejected(decoder_unavailable)`
- `static.avif`：`fullAnimation=false`、`memory/stream=accepted(1700x770)`、`HD=200(image/avif)`、`DOWNLOAD_STREAM=accepted`、`PIXELS cover=WebP[800,362] similarity=accepted`
- `static.gif`：`fullAnimation=false`、`memory/stream=accepted(1700x770)`、`HD=200(image/gif)`

## 3. 相对 `D:/tmp/b06-m5/baseline.json`（929 项）的精确变化与两账对齐

- 基线比对：`BASE=929 CUR=932 added=3 modified=8 removed=0`
  - 新增（3）：`src/server/image/format.js`（11,360 B）、`tests/integration/image/77-static-avif-chain.test.js`（14,353 B）、`tests/integration/image/80-static-formats-chain.test.js`（15,256 B）
  - 修改（8）：`artifacts/B06/fill.json`、`src/server/cover/fetcher.js`、`src/server/download/size-admission.js`（1,247 B）、`src/server/library/naming.js`、`src/server/preview/hd.js`、`src/server/restore/pending.js`、`src/server/similarity/comparator.js`、`tests/unit/preview/preview-format.test.js`
  - 删除（0）：无
- 两账一致：`artifacts/B06/fill.json`（76/76 键满齐：已实现 74 / 未实现 1 / 待依赖 1）与 `artifacts/B06/m5/rows-b06-m5.csv`（2 行：`seq 77 已实现`、`seq 80 未实现`）同步更新 `format.js:91, :254, :316, :323` 行锚，`TOTAL_FILL_KEYS=76 M5_ROWS=2 FIELD_DIFF=0 LOC_BAD=0`。

## 4. 全量门禁实跑结果（全部在最终落盘后执行）

- **全量单测与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `TEST_EXIT=0`（dot 计数 `1708 passed, 0 failed`）。
- **前端构建**：`npm.cmd run build` → `BUILD_EXIT=0`（`dist/web/index.html 0.44 kB`、`assets/index-D20zpm0g.css 781.41 kB`、`assets/index-CczXg2R_.js 458.36 kB`）。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`（`统计：已实现 74 / 未实现 1 / 待依赖 1`）
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1456`
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m5/contract-snapshot.json --seqs 77,80` → `SNAPSHOT modules=336 seq=114/2 missing=0 state=6`。
- **单文件体积检查**：`CODE_COUNT=0`（全部 `src/`、`tests/` 代码文件 ≤20,000 B）。
- **最新指纹**：`node D:/tmp/b05-fp.cjs` → `FILE=931 BYTES=65553 SHA=1c4180aa849009911910efed10b05e63650533337c94858084b3e438fc7583f2`。

## 5. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：全部消费方（`hd.js`、`pending.js`、`size-admission.js`、`fetcher.js`、`comparator.js`）仅通过 `image/format.js` 公开接口交互；`image/format.js` 单一职责、无新增 `extends`、无模块级可变状态（`state=6` 不变）；`CODE_COUNT=0`（`format.js` = 11,360 B）。
- **第 3 项（禁止补丁套补丁）**：内存与流式解码探测收口至单一内部函数 `probeSharpImage`，不再重复完整性校验与错误映射；动图判定统一走 `isAnimatable` 与 `sharp({ animated: true })` `pages > 1`。
- **第 4 项（禁止给不存在的东西加判定）**：已移除仅测试读取的 `isDecoderSupported` / `DECODER_UNAVAILABLE` 导出与 `decodeFileProbe` 死选项；`format.js` 7 个导出均有生产消费，`PASS ZERO-READER keys=1456`。
- **第 5 项（留下良好修改空间）**：所有图像格式魔数、容器解析、动图分类与运行期解码能力探针集中在 `src/server/image/format.js`，未来新增格式或接入 `libjxl` 构建只需改该单文件即可全仓生效。

B06_M5_FIX_T1: DONE 3 / PARTIAL 0
