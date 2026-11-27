# B06 M5 施工交付报告

## 1. 交付范围与实现摘要

本批（B06 M5）交付「格式能力链」最后 2 条 seq（`77, 80`），共 **1 条 `已实现`、1 条 `未实现`（JXL 运行期 `libjxl` 解码器缺失缺口如实登记）**：

1. **统一图像格式能力唯一权威（`src/server/image/format.js`，8,469 B）**：
   - 魔数与 ISO-BMFF 嗅探（`sniffContentType`，`format.js:89`）：按真实字节嗅探 **JPEG、PNG、WebP、GIF、AVIF**（ISO-BMFF `ftyp` `avif`/`avis`）、**JXL**（裸码流 `FF 0A`、ISO-BMFF `JXL ` 容器与 `ftyp` `jxl `）及 **ZIP**（Pixiv ugoira），未知归 `application/octet-stream`。
   - 动画排除唯一权威（`isAnimatable`，`format.js:171`）：ugoira（ZIP）、多帧 GIF（`0x2C` 描述符 `> 1`）、动态 WebP（`ANIM`/`ANMF` 块）、动态 AVIF（`ftyp` 含 `avis` 或存在 `moov` 轨道箱）一律判为动图；静态 GIF（单帧）、静态 WebP、静态 AVIF、静态 JXL、JPEG、PNG 放行。
   - 运行期解码能力探测与统一解码探测（`isDecoderSupported` `format.js:181`、`decodeProbe` `format.js:227`、`decodeFileProbe` `format.js:235`）：统一走 `sharp` 探测可读性与尺寸，并支持流式读盘（`fs.createReadStream` 避免 Windows 文件句柄锁）；遇到运行期 `sharp.format.<fmt>.input.buffer === false`（本机 `sharp@0.34.0` / `sharp-win32-x64` / `libvips 8.16.1` 下 `jxl.input.buffer === false`）时，明确抛出 `DECODER_UNAVAILABLE`（`decoder_unavailable_image/jxl`），绝不误判为 `NOT_IMAGE`。
2. **全仓消费面收口（严禁双套嗅探或双套动图判定）**：
   - `src/server/preview/hd.js`（5,737 B）：移除原私有嗅探与动图判定实现，改消费 `image/format.js` 的 `sniffContentType` 与 `isAnimatable`；`/api/preview/hd` 静态 AVIF/JXL 返回 200 原字节及真实 `Content-Type`，动态 AVIF/GIF/WebP/ugoira 返回 415 `animatable_excluded`。
   - `src/server/restore/pending.js`（10,110 B）：`sniffContentType` 改从 `../image/format.js` 导入，待确认内容预览覆盖 AVIF/JXL。
   - `src/server/download/size-admission.js`（1,263 B）：移除直接 `sharp` 调用，改消费 `image/format.js` 的 `decodeProbe` / `decodeFileProbe`。
   - `src/server/cover/fetcher.js`（6,647 B）：移除私有 `formatMap` 与直接 `sharp().metadata()`，改消费 `image/format.js` 的 `isAnimatable` 与 `decodeProbe`；本地或远端动图立即以 `animatable_excluded`（`retryable: false`）排除；本地 JXL 因无 `libjxl` 解码器时安全回退远端封面源。
   - `src/server/similarity/comparator.js`（7,073 B）：`fingerprint`（`comparator.js:97`）入口接入 `decodeProbe(bytes)`，确保相似度计算对 JPEG/PNG/静态 WebP/静态 AVIF 正常出图入簇，同时通过唯一权威拒绝动态格式（`ANIMATABLE_EXCLUDED`）及无解码器格式（`DECODER_UNAVAILABLE`）。
   - `src/server/library/naming.js`（8,566 B）：`IMAGE_EXT`（`naming.js:24`）补全 `avif|jxl`，扫描与文件名识别覆盖 `.avif`/`.jxl`。
   - 下载原字节保存核验：`src/server/download/writer.js:93`（`writeOriginal`）与 `createOriginalSink` 无任何格式转码路径，保持来源原始字节与真实扩展名。
3. **seq 77 与 seq 80 逐字义务核对结论**：
   - **seq 77（`G-CAND-83`，静态 AVIF）→ `已实现`**：实产静态 AVIF 字节在嗅探、动图 AVIF 排除、`1700x770` 尺寸准入、原字节/`.avif` 保存、`/api/preview/hd`、`/api/cover` 保比例缩放、相似度 `metricsOfPair` 与入簇全链均已跑通并通过测试。
   - **seq 80（`G-CAND-86`，常见静态格式链）→ `未实现`**：JPEG、PNG、静态 WebP、静态 AVIF 全链已实测闭环；静态 JXL 已交付字节嗅探、`isAnimatable=false`、原字节/`.jxl` 保存、`/api/preview/hd` 原字节直出及运行期能力如实探测。**缺口**：当前运行期 `sharp@0.34.0`（`sharp-win32-x64` / `libvips 8.16.1`）预编译二进制未编入 `libjxl`（`sharp.format.jxl.input.buffer === false`），`plan.md` §7-1 禁止自写第二套解码实现，故 JXL 像素级解码准入、本地 JXL 封面缩放、JXL 相似度指纹计算三段尚缺运行期 `libjxl` 支撑；按 `BATCH_PLAN.md` §6.1（部分段未交付整行判 `未实现`）如实标为 `未实现`，待更换含 `libjxl` 的 `sharp`/`libvips` 构建后无需改业务代码即可闭环。

## 2. 2 seq 逐条对照表（与 `artifacts/B06/fill.json`、`artifacts/B06/m5/rows-b06-m5.csv` 同源，`FIELD_DIFF=0 / LOC_BAD=0`）

| seq | id | 实现位置 (`loc`) | 可运行证据 (`ev`) | 状态 | 依赖 |
|---:|---|---|---|---|---|
| 77 | G-CAND-83 | `src/server/image/format.js:89; src/server/image/format.js:171; src/server/image/format.js:227; src/server/download/size-admission.js:24; src/server/download/writer.js:93; src/server/preview/hd.js:45; src/server/cover/fetcher.js:148; src/server/similarity/comparator.js:97; src/server/library/naming.js:24` | `tests/integration/image/77-static-avif-chain.test.js; tests/unit/preview/preview-format.test.js` | 已实现 | |
| 80 | G-CAND-86 | `src/server/image/format.js:89; src/server/image/format.js:181; src/server/image/format.js:227; src/server/download/size-admission.js:24; src/server/download/writer.js:93; src/server/preview/hd.js:45; src/server/cover/fetcher.js:148; src/server/similarity/comparator.js:97; src/server/library/naming.js:24` | `tests/integration/image/80-static-formats-chain.test.js; tests/integration/image/77-static-avif-chain.test.js` | 未实现 | |

## 3. 相对 `D:/tmp/b06-m5/baseline.json`（929 项）的精确变化清单

比对结果：`BASE=929 CUR=932 added=3 modified=8 removed=0`。

### 新增（3）
- `src/server/image/format.js`（8,469 B）
- `tests/integration/image/77-static-avif-chain.test.js`（13,245 B）
- `tests/integration/image/80-static-formats-chain.test.js`（11,053 B）

### 修改（8）
- `artifacts/B06/fill.json`（76/76 键满齐：已实现 74 / 未实现 1 / 待依赖 1）
- `src/server/cover/fetcher.js`（6,647 B）
- `src/server/download/size-admission.js`（1,263 B）
- `src/server/library/naming.js`（8,566 B）
- `src/server/preview/hd.js`（5,737 B）
- `src/server/restore/pending.js`（10,110 B）
- `src/server/similarity/comparator.js`（7,073 B）
- `tests/unit/preview/preview-format.test.js`

### 删除（0）
- 无。

## 4. 全量门禁实跑结果（全部在最终代码落盘后执行）

- **定向测试（M5 新增 + 受影响域）**：`77`（6/6）+ `80`（6/6）+ `preview-format` + `hd-fetch` + `720-*` + `1066-stream-truncated-admission` + `801-*` + `683-pair-failure` + `comparator` 全绿。
- **全量单测与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `TEST_EXIT=0`（dot 计数 `1707 passed, 0 failed`）。
- **前端构建**：`npm.cmd run build` → `BUILD_EXIT=0`（`dist/web/index.html 0.44 kB`、`assets/index-D20zpm0g.css 781.41 kB`、`assets/index-CczXg2R_.js 458.36 kB`）。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`（`统计：已实现 74 / 未实现 1 / 待依赖 1`）
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1460`
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m5/contract-snapshot.json --seqs 77,80` → `SNAPSHOT modules=336 seq=114/2 missing=0 state=6`。
- **单文件体积检查**：`CODE_COUNT=0`（`src/` 与 `tests/` 下全部代码文件 ≤20,000 B）。
- **两账一致校验**：`TOTAL_FILL_KEYS=76 M5_ROWS=2 FIELD_DIFF=0 LOC_BAD=0`。
- **最新指纹**：`node D:/tmp/b05-fp.cjs` → `FILE=931 BYTES=65553 SHA=77c500c9dbd12bef70af06f68ffa80d8fb6956630b41a0f93011437662a12326`。

## 5. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：
  - **依赖接口不依赖实现**：`preview/hd.js`、`restore/pending.js`、`download/size-admission.js`、`cover/fetcher.js`、`similarity/comparator.js` 均只通过 `src/server/image/format.js` 公开导出函数与错误码常量交互，无跨层内部路径或内部字段引用。
  - **单一职责**：`image/format.js` 只承担图像字节格式嗅探、动画排除、运行期解码能力检测与解码探测；`size-admission.js` 只判 `1700x770` 与目标尺寸准入；`cover/fetcher.js` 只做封面选源与保比例生成；`comparator.js` 只做视觉指纹与相似比较；`hd.js` 只做高清预览取图。
  - **组合优先于继承**：零新增 `extends`。
  - **状态纪律**：`image/format.js` 为纯无状态模块，零新增模块级可变状态（`export-contract.mjs` `state=6` 不变）。
  - **单文件上限 20 KB**：`CODE_COUNT=0`，最大修改/新增文件为 `tests/integration/image/77-static-avif-chain.test.js`（13,245 B），`src/server/image/format.js` 为 8,469 B。
- **第 3 项（禁止补丁套补丁）**：
  - 全仓嗅探与动画判定从 `preview/hd.js` 与 `cover/fetcher.js`（原 `formatMap`）唯一收口至 `src/server/image/format.js`；删除 `hd.js` 本地实现且更新单测直接引用 `image/format.js`，不保留兼容层或双套嗅探；不为运行期缺少 `libjxl` 编写第二套 JXL 解码旁路。
- **第 4 项（禁止给不存在的东西加判定、校验）**：
  - `image/format.js` 全部导出符号（`sniffContentType`、`isAnimatable`、`isDecoderSupported`、`decodeProbe`、`decodeFileProbe` 及 4 个错误码常量）均有明确生产或直接消费调用，无死参数或无主公开面；`verify-readers.mjs` 全仓 `PASS ZERO-READER keys=1460`。
- **第 5 项（必须留下良好的修改空间）**：
  - 后续若接入带 `libjxl` 的 `sharp`/`libvips` 构建，或新增其他静态格式，只需在 `src/server/image/format.js` 一处维护 `SHARP_KEY_BY_MIME` / 嗅探分支，所有下载准入、预览、封面、补回待确认、相似度消费面自动生效，无需逐域散改。

B06_M5_BUILD: DONE 1 / PARTIAL 1
