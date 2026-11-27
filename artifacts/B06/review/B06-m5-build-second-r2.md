SECOND_REVIEW_FULL: FAIL/1

# B06 M5 施工终审 r2

## 派单越界检查

派单越界检查：无

逐项回读 §1–§3。`probeSharpImage` 和导出数量用于核查当前候选，核验结论由实跑与源码证据决定。章内引用用于定位基线、规则和证据；实际写入范围由 §0 的唯一报告路径和临时探针路径限定。`node tools/check-dispatch.mjs --strict D:/tmp/b06-m5/dispatch-codex-r2.md` 返回 `five-lines=11`、`scope BATCH=B06 SEQ=77,80 MUTATE=1 条`、`method-words=0`，三项 `PASS`。

## 1. F1、F2、F3 闭环复核

**FAIL/1。** 原探针中的大双帧 GIF、APNG 和动画 JXL 已按预期排除。补充实图复测发现，正式下载仍以 64 KiB 前缀代替完整文件作动画判定。复审将两个文件形态的失败归回 F1 一项。

### 原探针复跑

`node D:/tmp/b06-m5/review-r1-formats.mjs` 退出 0，原探针未改动。记录如下。

| 实图 | 内存准入 | 文件准入／正式取件 | 高清 HTTP 和像素消费 |
|---|---|---|---|
| 双帧 GIF，531,949 B | `animatable_excluded` | `animatable_excluded`，无暂存提交 | 415。`sharp` 报 2 页，64 KiB 前缀只识出首帧。 |
| APNG，293,477 B | `animatable_excluded` | `animatable_excluded` | 415，封面 `reason=animatable_excluded retryable=false`，相似度同码拒绝。 |
| 动画 JXL 裸码流，6,895 B | `animatable_excluded` | `animatable_excluded` | 415，封面和相似度同码拒绝。 |
| 静态 AVIF，1700×770 | 接受 | `.avif` 原字节存盘 | 200，WebP 封面 800×362，相似度成功。 |
| 单帧 GIF，1700×770 | 接受 | 文件准入接受 | 200，原字节。 |
| 静态 JXL，1700×770 | `decoder_unavailable` | `decoder_unavailable` | 200 `image/jxl` 原字节，待确认读面同 MIME 及原字节。相似度返回现有解码能力错误。 |

F1 中的 GIF 反例已闭合，`format.js:295–312` 确实共用一次元数据、页数和完整性判定，`:319` 与 `:338` 分别进入。F2 的 PNG `acTL` 和 JXL 动画位已接入 `isAnimatable`（`:145–158,178–250,254–263`），有完整字节的预览、封面和相似度均使用该判定。静态 PNG 的现有高清端点用例通过，补充实图经两个正式下载形态均通过。

### F1 残留 · 文件流的分类输入仍截为 64 KiB

`src/server/image/format.js:303–304,325–338` 对流式暂存文件只保留 65,536 B。共用函数虽然拿到完整解码元数据，分类器仍只拿到前缀。PNG 分支在 `:146–157` 需要走到 `acTL`，本机 `sharp` 对这个实际双帧 APNG 的 `meta.pages` 为空。JXL 容器解析在 `:183–198` 因声明的 `jxlc` box 超出前缀而停止，未读取前缀内已有的码流动画位。

独立复跑 `node D:/tmp/b06-m5/review-r2-animation-stream.mjs`。探针把一个 CRC 正确的 `tEXt Description` 块插到 r1 真实 APNG 的 IHDR 后，保留原两帧；另将实产两帧 `1700×770` JPEG XL 码流放到 `jxlc` box 中。两份素材都经真实回环 HTTP 提供给正式选版、取件和暂存写入。

| 同一字节分别走缓冲及文件流 | 独立解码验证 | 完整字节／64 KiB 动图判定 | 实际正式下载输出 |
|---|---|---|---|
| `review-r2-large-metadata-animated.png`，367,301 B，`acTL` 在 73,882 | `ffprobe -f apng` 判 2 帧；Pillow 实际读两帧，`is_animated=True n_frames=2 description_bytes=73800` | `true`／`false`，`sharpPages=null` | 缓冲拒绝 `animatable_excluded`；`streamChosen=true`，流式 `outcome=accepted original=true`，原样提交。 |
| `review-r2-container-animated-large.jxl`，747,710 B | `ffprobe` 得 `codec_name=jpegxl_anim`、2 帧 | `true`／`false` | 缓冲拒绝 `animatable_excluded`；文件流拒绝 `decoder_unavailable_image/jxl`，丢失已存在的动图分类。 |
| `review-r2-raw-animated-large.jxl`，747,670 B，和上一行是同一码流 | `ffprobe` 得 `codec_name=jpegxl_anim`、2 帧 | `true`／`true` | 内存和文件流均为 `animatable_excluded`，对照定位到容器分支。 |
| `review-r2-static.png`、`review-r2-container-static.jxl` | 各 1 帧 | 均 `false`／`false` | 静态 PNG 两条准入均接受且文件流保持原字节；静态 JXL 两条均保持 `decoder_unavailable`。 |

正常运行路径为 `src/server/download/service.js:163,184` → `source-selection.js:42–46`（来源体积未知即选文件流）→ `domain.js:89–90` 绑定 `size-admission.js:29–31` → `transfer.js:25–48` 调用准入后返回暂存提交 → `runner.js:80–87` 提交。探针走同一选版、生产 HTTP transfer 与 `createOriginalSink`，随后调用其暂存提交并回读等字节。APNG 落盘直接复现 seq 80 排除义务和正常下载契约的失败（`REVIEW.md` §1.1、§1.2）。动画 JXL 在当前无解码器环境仍被拒，流式报错与其准确判定不一致。F2 的完整字节分类已有实证，未完成的文件流环节归入这一 F1 根因。

### F3 · 公开接口闭环

**PASS。** 动态导入 `image/format.js` 得 `ANIMATABLE_EXCLUDED,NOT_IMAGE,UNDECODABLE,decodeFileProbe,decodeProbe,isAnimatable,sniffContentType`，恰为 7 个。`isDecoderSupported` 与 `DECODER_UNAVAILABLE` 由 `format.js:11,266–269,279–290` 内部持有，生产和测试均通过结果／错误契约观察。`decodeFileProbe(filePath)` 只有 `size-admission.js:30` 一处生产调用，`:323,338` 表明文件调用恒执行完整探测，旧可选参数已移除。真实消费方分别为高清取图、封面、待确认读面、正式下载和相似度。`UNDECODABLE/NOT_IMAGE` 经准入接口供 `download/unreadable.js:7–11` 使用，`ANIMATABLE_EXCLUDED` 供封面统一映射。

## 2. T1 与直接消费方联动

**定向回归 PASS，流式实图反证见 F1。** 下列 29 个文件实跑 `tests=108 pass=108 fail=0 skipped=0`，退出 0。覆盖原字节下载及截断、尺寸准入、读取故障与重试，预览选源和缓存，封面原比例与缓存，补回待确认的读取和状态，命名扫描及相似度生产接线。

```powershell
$env:TMP='D:/tmp/b06-m5'
$env:TEMP=$env:TMP
node --test `
  tests/integration/image/77-static-avif-chain.test.js tests/integration/image/80-static-formats-chain.test.js tests/unit/preview/preview-format.test.js `
  tests/integration/preview/hd-fetch.test.js tests/integration/preview/preview-cache.test.js `
  tests/integration/restore/798-pending-confirm.test.js tests/integration/restore/800-pending-persist-restart.test.js tests/integration/restore/801-pending-terminal-no-retry.test.js `
  tests/unit/download/716-original-format.test.js tests/unit/download/720-obtained-size-admission.test.js tests/unit/download/720-file-read-error-retry.test.js tests/unit/download/720-reject-release-retry.test.js `
  tests/unit/download/1066-stream-truncated-admission.test.js tests/unit/download/1066-streaming-transfer.test.js `
  tests/integration/cover/741-cover-long-term-cache.test.js tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js `
  tests/unit/similarity/comparator.test.js tests/unit/similarity/683-pair-failure.test.js tests/unit/similarity/681-comparator-production.test.js `
  tests/unit/library/naming.test.js tests/integration/library/scanner.test.js tests/unit/download/1030-site-naming.test.js `
  tests/integration/download/736-current-version-preview-only.test.js tests/integration/download/736-deleted-preview-premise.test.js `
  tests/unit/download/71-source-priority-no-preview-fallback-state.test.js tests/unit/download/1066-static-version-selection.test.js `
  tests/integration/download/1030-selected-y-tags-chain.test.js tests/unit/similarity/681-comparator-surface.test.js tests/unit/similarity/681-comparator-immutable.test.js
```

- `77-static-avif-chain.test.js:134–153` 的新增断言确实调用流式尺寸准入并检查错误码。`80-static-formats-chain.test.js:111–168` 的 APNG 块放在 IHDR 后，JXL 容器只有 12 B 码流头。它验证早段分类、公开接口和真实 HTTP 路由，无法覆盖两个补充实图的文件流行为。独立探针相应补了可解码两帧的素材。
- `preview/hd.js:58–59,96–103`、`cover/fetcher.js:65–73,157–162`、`similarity/comparator.js:97–107` 从完整取件结果调用公开接口，因此 r1 的实际 APNG 和动画 JXL 在这些直接消费方均已被排除。`restore/pending.js:169–184` 消费 MIME 用于人工判断，原探针实测 AVIF 与静态 JXL 内容读面保留字节。
- 两个 T1 产品模块共灭职责仍是图像格式判定与正式下载尺寸准入。移走 `image/format.js` 的格式能力，MIME、动图结论、解码或格式错误输出一并失效。移走 `size-admission.js` 的正式原图准入，两种输入的尺寸裁定及其失败处理接口一并失去用途。依赖方向保持由调用域指向格式模块，无深引用。`rg` 扫 T1 代码无新增 `extends` 或模块状态登记。JXL 读位游标、APNG 容器游标和文件前缀采集都局限在调用内，归属快照的 6 个现有状态持有者一致。

## 3. 两账、候选和门禁

**PASS。** 逐行比对 `artifacts/B06/fill.json` 的 `rows` 与 `artifacts/B06/m5/rows-b06-m5.csv:2–3`。`id`、`loc`、`status`、`depends` 及 `ev` 对 CSV `test` 均一致，`FILL_KEYS=76 CSV_ROWS=2 FIELD_DIFF=0 LOC_BAD=0`。两行各 10 个 `loc` 均回读到实际符号，格式层四锚分别为 `format.js:91,254,316,323`。seq 77 为 `已实现`、seq 80 为 `未实现`。静态 AVIF 与原指向的 GIF 排除已复验；seq 80 仍符合未完整交付口径。实测 Node `v24.21.0`、`sharp 0.34.0`、libvips `8.16.1` 的 `sharp.format.jxl.input` 为 `{"file":false,"buffer":false,"stream":false}`。seq 80 静态 JXL 欠账与 §1 的活动文件流错误分别记录。

相对 `D:/tmp/b06-m5/baseline.json`，逐文件重算 `src/`、`tests/`、`artifacts/B06/fill.json` 的 SHA-256。结果 `BASE=929 CUR=932 added=3 modified=8 removed=0`。

| 集合 | 路径 | 字节 |
|---|---|---:|
| 新增 | `src/server/image/format.js` | 11,360 |
| 新增 | `tests/integration/image/77-static-avif-chain.test.js` | 14,353 |
| 新增 | `tests/integration/image/80-static-formats-chain.test.js` | 15,256 |
| 修改 | `src/server/cover/fetcher.js` | 6,647 |
| 修改 | `src/server/download/size-admission.js` | 1,247 |
| 修改 | `src/server/library/naming.js` | 8,566 |
| 修改 | `src/server/preview/hd.js` | 5,737 |
| 修改 | `src/server/restore/pending.js` | 10,110 |
| 修改 | `src/server/similarity/comparator.js` | 7,073 |
| 修改 | `tests/unit/preview/preview-format.test.js` | 4,782 |
| 修改 | `artifacts/B06/fill.json` | 47,361 |

- `node D:/tmp/b05-fp.cjs` → `FILE=931 BYTES=65553 SHA=1c4180aa849009911910efed10b05e63650533337c94858084b3e438fc7583f2`，与独立清单计算一致。加入 `fill.json` 的清单为 `FILE=932 BYTES=65604 SHA=41f08229865f53f002447b6d82b33fef16fe86728c0a36a8dc1d78db6ddcb510`。`BYTES` 为清单字节数。
- `fill.json` SHA-256 `964850487d71a221be5f263aeda38b1e0cba2a8ac714cdcbbb6e35efa6ddb2f2`，`rows-b06-m5.csv` SHA-256 `6d03e31bd0d724fdde34f0b2885990e34d0235c35c34ea51dba4b5b054333d25`。
- `node tools/export-contract.mjs --out D:/tmp/b06-m5/review-r2-snapshot.json --seqs 77,80` → `modules=336 seq=114/2 missing=0 state=6`。重生成件和申报快照 SHA-256 同为 `65179d497d0e24663216874a31555abb6bc73b4bde0029ccf5f77e72ac20f5fb`。与 r1 独立快照比较，仅 `image/format.js`、`download/size-admission.js` 模块记录改变，状态登记同字节序列。
- 按预提交钩子的代码扩展名独立扫描 `src/`、`tests/`，`CODE_COUNT=0`，最大代码文件 19,992 B。

| 校验器 | 实跑末行，均退出 0 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06`，T6 76 键全部命中，已实现 74／未实现 1／待依赖 1。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1456` |

全量产品测试与前端构建结果取施工申报。本轮独立执行范围为定向用例、实图探针和校验器。

## 4. 结论与根因归并

| 锁定项 | r2 结论 |
|---|---|
| F1 | **仍阻断。** 原双帧 GIF 已闭环，`probeSharpImage` 已共用。`src/server/image/format.js:303–304,325–338` 仍让文件流以 64 KiB 前缀作终判，真实双帧 APNG 经生产取件和暂存提交落盘，标准 JXL 容器中同一双帧码流在流式与缓冲得到不同分类。两项输出都来自 §1 的可复跑探针，计同一根因。 |
| F2 | 完整字节的 APNG 与 JXL 动图识别已通过，原样本在高清、封面、准入和相似度均排除。全链验收仍受同一文件流输入缺口阻断，计入 F1。 |
| F3 | **闭环。** 7 个导出均有生产消费者，`decodeFileProbe` 恒走完整性探测。 |

| 项目最高要求 | 复审判定 |
|---|---|
| 1 功能完整 | **FAIL**。seq 80 动态作品排除义务在正式文件流上仍有实证缺口。已登记的静态 JXL 解码欠账沿用 r1 口径。 |
| 2 模块化 | **PASS**。依赖方向、共灭、组合、状态登记和体积均已核。 |
| 3 禁止补丁套补丁 | **PASS**。内存和文件元数据及完整性探测归 `probeSharpImage`，格式分类逻辑仍集中在 `image/format.js`。 |
| 4 禁止给不存在的东西加判定、校验 | **PASS**。F3 所列多余公共符号及文件探测死选项已收敛。 |
| 5 必须留下良好的修改空间 | **FAIL，归 F1**。新增格式分类时，只更新共同分类器无法保证每个入口执行相同义务。T1 已集中判定函数，两个入口传入的分类证据仍不等价。 |

F3 闭环、独立定向回归集和账目技术门禁共计 `PASS 3`。阻断根因仅 F1，共计 `FAIL 1`。复审范围内未另立新问题。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M5_BUILD_REVIEW_SECOND_R2: PASS 3 / FAIL 1
