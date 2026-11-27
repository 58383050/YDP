SECOND_REVIEW_FULL: PASS/0

# B06 M5 施工终审 r3

## 派单越界检查

派单越界检查：无

逐项核对正文，§2 指定的是复审命令、核验范围与产物。各项核验由实际输出判定。施工申报和旧报告是取证指针，§0 限定本轮写入。`node tools/check-dispatch.mjs --strict D:/tmp/b06-m5/dispatch-codex-r3.md` 三项通过，`five-lines=11`、`BATCH=B06 SEQ=77,80 MUTATE=1 条`、`method-words=0`。

## 1. F1 闭环与文件句柄

**PASS，F1 闭环。** 原样复跑 `node D:/tmp/b06-m5/review-r2-animation-stream.mjs`，退出 0。两条上轮阻断样本经正式选版、回环 HTTP 取件和文件准入复验如下。

| 实图 | 缓冲准入 | 正式流式取件 |
|---|---|---|
| `large-metadata-animated.png`，367,301 B，`acTL` 位于 73,882 B | `animatable_excluded` | `animatable_excluded`。前 64 KiB 动画探测仍为 `false`，文件判定走到后部。 |
| `container-animated-large.jxl`，747,710 B | `animatable_excluded` | `animatable_excluded`。此前返回的 `decoder_unavailable` 已由正确的动画判定替代。 |
| 同一码流裸 JXL，747,670 B | `animatable_excluded` | `animatable_excluded`。 |
| 静态 PNG，5,982 B，1700×770 | 接受 | 接受并按原字节提交。 |
| 静态 JXL 容器，74,946 B，1700×770 | `decoder_unavailable` | `decoder_unavailable`，两条路径的动画判定同为 `false`。 |

另跑 `ffprobe.exe -v error -f apng -count_frames -select_streams v:0 -show_entries stream=codec_name,width,height,nb_read_frames -of compact=p=0:nk=0 D:/tmp/b06-m5/review-r2-large-metadata-animated.png`，结果 `codec_name=apng|width=1700|height=770|nb_read_frames=2`。大 JXL 容器的实际帧计数为 `codec_name=jpegxl_anim|width=1700|height=770|nb_read_frames=2`。静态对照保持原有准入口径。

`node D:/tmp/b06-m5/review-r1-formats.mjs` 退出 0。大双帧 GIF、动态 WebP、动态 AVIF、APNG、动态 JXL 的两条准入均为 `animatable_excluded`，高清端点均为 415。静态 GIF 和 AVIF 准入正常，静态 AVIF 保留 `.avif` 及原字节，封面为 `800×362`，相似度可算。静态 JXL 的高清和待确认读面仍返回 `image/jxl` 原字节，实际像素解码依赖仍缺。

回读 `src/server/image/format.js:48–89,199–213,235–261,340–389`。同一 `classifySource` 从 `bufferSource` 或 `withFileSource` 得到相同的长度与偏移读接口；PNG 按实际 chunk 长度跳到动画标记，JXL 按实际 box 偏移读码流头。静态允许后，两个入口共用 `probeSharpImage`。文件分类描述符在同步 `finally`（`:86–88`）关闭；文件解码及错误回收在 `decodeFileProbe` 的 `finally`（`:386–389`）处理。正式文件生产路径为 `download/domain.js:89–90` → `download/transfer.js:42–54` → `download/size-admission.js:29–31` → `format.js:375–389`，并仅在取得暂存结果后由 `download/runner.js:80–87` 提交。

补跑 `node D:/tmp/b06-m5/review-r3-file-handles.mjs`，9 个情形均通过。探针在独立进程记录实际分类描述符 `openSync/closeSync` 与实际读流 `open/close`，并在退出前重命名、删除临时测试文件。

- 大 APNG 的随机读取偏移达到 `73878`，单次最大读取 12 B。大 JXL 容器仅需 66 B 码流头。大 GIF 的滑动读取最大 4,096 B，读到偏移 `450611`。三者识别为动画，只打开并关闭分类描述符。
- 静态 PNG 与 AVIF 的事件顺序均为 `class-open → class-close → stream-created → stream-open → stream-close`，`closedOnReturn=true`。
- 截断 PNG 实测 `download_undecodable`。受控同步分类读取异常和受控异步读流异常分别保留原错误码。所有已打开句柄均关闭，相关临时文件均可重命名并删除。

## 2. T2 与直接消费方联动

**PASS。** 独立运行下列 29 个用例文件，`tests=108 pass=108 fail=0 skipped=0`，退出 0。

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

- `80-static-formats-chain.test.js:143–168` 的断言实际走内存及文件准入，覆盖大 APNG 元数据、大 JXL `jxlc` 和前置大 box 后的 JXL 码流头。仓内这些夹具验证结构定位，§1 的两轮独立实图则验证真实可解码双帧文件。
- `download/size-admission.js:24–31` 两条路径继续消费宽高及原有错误语义，截断、读盘失败和重试用例均通过。`preview/hd.js:58–59,96–103`、`cover/fetcher.js:65–73,157–162` 及 `similarity/comparator.js:97–107` 继续消费同一公开分类与探测接口。`restore/pending.js:169–184` 的 MIME 和字节读面经真实样本复验，已有待确认状态回归用例通过。
- 动态导入 `format.js` 仍为 7 个导出 `ANIMATABLE_EXCLUDED,NOT_IMAGE,UNDECODABLE,decodeFileProbe,decodeProbe,isAnimatable,sniffContentType`。高清、封面和待确认读面消费 MIME 或动画结论，下载和相似度消费解码探测，`download/unreadable.js:7–11` 经尺寸准入契约消费不可读错误码。移走图像格式判定，上述格式、动画、探测结果及错误同时失去用途。调用域单向依赖格式接口，读取源、缓存窗与描述符均为模块私有或单次调用内的状态。T2 代码无新增 `extends`，快照中 6 个现有状态持有者一致。

## 3. 两账、候选和门禁

**PASS。** 逐行比对 `artifacts/B06/fill.json` 的 `rows` 与 `artifacts/B06/m5/rows-b06-m5.csv:2–3` 的 `id`、`loc`、`status`、`depends` 及 `ev/test`，得到 `FILL_KEYS=76 CSV_ROWS=2 FIELD_DIFF=0 LOC_BAD=0`。20 个 `loc` 均回读到实际符号，格式层四锚为 `format.js:155,316,368,375`，全部 `ev` 存在且纳入 §2 实测。seq 77 保持 `已实现`。seq 80 保持 `未实现`，Node `v24.21.0`、sharp `0.34.0`、libvips `8.16.1` 上 `sharp.format.jxl.input` 实读为 `{"file":false,"buffer":false,"stream":false}`，静态 JXL 解码欠账沿用已核实口径。

对 `src/`、`tests/` 与 `artifacts/B06/fill.json` 逐文件重算 SHA-256，和 `D:/tmp/b06-m5/baseline.json` 比较，`BASE=929 CUR=932 added=3 modified=8 removed=0`。

| 集合 | 路径 | 字节 |
|---|---|---:|
| 新增 | `src/server/image/format.js` | 13,265 |
| 新增 | `tests/integration/image/77-static-avif-chain.test.js` | 14,353 |
| 新增 | `tests/integration/image/80-static-formats-chain.test.js` | 17,469 |
| 修改 | `src/server/cover/fetcher.js` | 6,647 |
| 修改 | `src/server/download/size-admission.js` | 1,247 |
| 修改 | `src/server/library/naming.js` | 8,566 |
| 修改 | `src/server/preview/hd.js` | 5,737 |
| 修改 | `src/server/restore/pending.js` | 10,110 |
| 修改 | `src/server/similarity/comparator.js` | 7,073 |
| 修改 | `tests/unit/preview/preview-format.test.js` | 4,782 |
| 修改 | `artifacts/B06/fill.json` | 47,751 |

- `node D:/tmp/b05-fp.cjs` → `FILE=931 BYTES=65553 SHA=4aacd8c0315eb299570465057189bf60caf6cb62689909d9d5ead0beb83bbb21`，与独立清单重算一致。加入 `fill.json` 的清单为 `FILE=932 BYTES=65604 SHA=ea7e20f80dec282b7a72b4a4bb405fc909f10768787a298c0272514aff306e48`。`BYTES` 指清单文本字节。
- 两账 SHA-256 分别为 `84044f62172e95dacf13fae01b03f0504bba7ddc9ca97ac8b90af1a1d96c3a24`、`06edf9e3bedf61b36d21fec99dc29f8e4966d597d228191da46cbacf6c871ae5`。
- `node tools/export-contract.mjs --out D:/tmp/b06-m5/review-r3-snapshot.json --seqs 77,80` → `modules=336 seq=114/2 missing=0 state=6`。重生成件和申报件 SHA-256 同为 `8ca14b878d98049ae8369b6b08de4b1a9145033256f636eedbdc9523de3a8ad2`。和 r2 独立快照相比，产品模块记录仅 `image/format.js` 有变化，状态持有者登记内容相同。
- 按钩子所列代码扩展名扫描 `src/`、`tests/`，最大文件 19,992 B，`CODE_COUNT=0`。

| 独立校验命令 | 末行，均退出 0 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06`，T6 76 键全部命中，已实现 74／未实现 1／待依赖 1。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1456` |

本轮实跑覆盖定向回归、实图探针及校验器，候选全量测试与构建数值属于施工申报。

## 4. 结论与根因归并

**阻断根因 0 项。** r2 唯一阻断 F1 已闭环。实际缓冲与流式取件对同一双帧 APNG 和同一动画 JXL 容器均给出 `animatable_excluded`，静态对照行为符合原口径。锁定范围内的五项判定如下。

| 最高要求 | 核验结果 |
|---|---|
| 1 功能完整 | **PASS。** F1 的正式流式动画排除已实证，两条 seq 的证据锚点可运行，seq 80 静态 JXL 解码欠账按已通过的未实现口径保留。 |
| 2 模块化 | **PASS。** 格式判断的输出与直接消费关系已核。方向单向，文件、缓存窗和游标属于同一次调用，组合与状态登记无新增问题，`CODE_COUNT=0`。 |
| 3 禁止补丁套补丁 | **PASS。** 内存和文件入口调用同一个分类器与完整性探测，读取源仅提供长度和偏移读取。 |
| 4 禁止给不存在的东西加判定、校验 | **PASS。** 公开面仍为 7 个生产消费符号，文件探测恒执行完整性检查，内部读取源由实际入口消费。 |
| 5 必须留下良好的修改空间 | **PASS。** APNG 和 JXL 的结构规则由同一处实现，两个输入入口同时获得当前规则。 |

四个必审项均通过，`PASS 4 / FAIL 0`。复审结论绑定 §3 候选指纹。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M5_BUILD_REVIEW_SECOND_R3: PASS 4 / FAIL 0
