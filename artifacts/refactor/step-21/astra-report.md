# Step 21 · Rust 图像处理与 SIMD 指纹

2026-12-26，Astra Medium。基线 552557f，Step 18–20 的 Group L2 通过以用户交接和提交为据。

**代码、定向红绿测试、L0 完成。L1 暂停，待 Group 全量 L2。未执行 L3，未整体验收、未发布、未提交。** 指纹微测有改善，封面生成墙钟时间基本持平，详情首图响应没有端到端实测。

## 适用范围

核对 ledger/RULE_LEDGER.csv、artifacts/acceptance/effective-acceptance.csv 和当前台账。EA-77/80（G-CAND-83/86）覆盖静态格式链，EA-681（GM-085）保持同画师算法，EA-695（GM-067）排除动画，EA-742（GM-147）优先本地原图。LAT-PRIORITY 来源顺序未变。保留远端小图直返、JXL 转换、读取失败处理、无原图全量补取的限制和既有缓存。未改下载准入、备份、强重复独立比较器、预览原件字节、数据库或调度规则。本轮只验证影响范围，不据此宣称全部 2313 项通过。

## 实现与边界

- [11 路径清单及字节数](scope.txt)。图像分类仍由 image/format.js 负责。仅栅格任务请求解码能力信息。cover/fetcher.js 和 similarity/comparator.js 通过 image/raster.js 调用同一套桥接。未改变默认 decodeImage 和 decodeProbe 的返回结构。
- Windows x64 Rust N-API 异步任务直接调 sharp 已装载的 libvips 8.16.1 C ABI。普通无 ICC、无旋转、三通道 8 位 sRGB JPEG、PNG、WebP 走此路径。JPEG 解码缩小、WebP 预缩放、Lanczos3、灰度转换先后和奇数居中裁切沿用基线。封面 inside、不放大，默认 800，缩略图 320，WebP Q82。保留 sharp 处理方向、色彩管理、透明度、其他位深和 AVIF 等输入。JXL 经现有运行期解码器转 PNG 后按实际像素类型处理。原生失败直接报错，不重跑另一套缩放。
- 指纹所需预缩放比例相同时，最多共享 262144 像素的解码图，较大数据顺序读取。跨线程持有编码字节副本，结果复制到 Node Buffer，仍有复制成本。按任务释放图像、内存与工作句柄。没有新增长期可变缓存或线程池。原生任务与 sharp 共用 libuv，尚不能据此推断后台饱和时的前台延迟。
- 所有格式的 pHash、均值、方差进入 Rust。SSE2 双精度通道按频率并行，保留单通道累加顺序。V8 Math.cos 表每个 isolate 计算一次。基线常量记为 63 位，实际循环排除整个 u=0 行，只有 56 个系数，排序下标 31，严格大于才置位。沿用实际行为。dHash 17×16 采样进入新管线，256 个梯度比较及距离沿用原有 Rust pair 内核，未新增第二份规则。按同参数重编源码的汇编出现 pminub、pcmpeqb、pmovmskb 和 DCT 的 mulpd、addpd，见[构建证据](native.txt)。未覆盖或重启正在使用的 pair.node。
- 依赖现有 Windows x64、Node 24、sharp 随附 libvips-42.dll 及其符号。构建时设置 R275_RUSTC 为隔离 rustc 1.100.1 可执行文件，运行 `node tools/build-similarity-native.mjs raster`。临时目录编译并烟测通过才复制 raster.node，10240 B，SHA-256 为 1D83A96B794F8413569B63C5E1BDDFBA2F629CFD7BF237331FD53C1D23880595。切换 sharp 版本需重验 ABI 和像素输出。

## 实测

1. [旧版向量](baseline.txt)来自 552557f 的单图计算。初版[红测](red.txt)两项原契约通过，一项因单图公开接口尚未提供而失败，没有发现旧版哈希错误。扩测时[首轮](green-r1.txt)错误地把单帧 GIF 当作动画，改用经确认的双帧输入，同时保留静态 GIF 正例。[第二轮](green-r2.txt)通过。
2. `node --test tests/integration/image/step21.test.mjs tests/unit/similarity/681-fingerprint-reuse.test.mjs` [最终 7/7](green.txt)，无跳过。覆盖指纹摘要和统计、直接与批量距离、真实 JXL、静态 AVIF、透明 PNG、EXIF、两档 WebP 字节、动图排除、截断、并发偏移视图、缓存复用和内容变化。旧测试改用公开缓存接口与实际指标，去掉 sharp.prototype 调用次数断言。
3. [差分](differential-final.txt) 45 组零差异。JPEG、PNG、WebP 各取 1×1、1×89、321×1、2×5、37×52、32×32、16×17、33×31、64×128、159×124、257×512、511×513、901×721、1201×234、1303×901。输入像素公式同新测试 fixture。逐组比较 2072 字节、均值和方差，以及 320/800 两档 WebP 编码结果。对照取基线指纹函数和原 sharp 封面链。
4. [L0](l0/validation.json) 4453 ms 通过。按 scope.txt 各行首列传入 `node tools/validate.mjs l0 --path <路径> ... --evidence <新目录>`。工作树及暂存 diff、verify-readers、preflight-jxl、大小检查均通过。工具检查 7 项，另对全部 11 路径核对大小，最大 19439 B。所有变更 JS/MJS 通过 node --check。测试使用 tmp/step21-astra 和独立临时构建目录，无服务端口、无生产库访问。

## 资源微测与 WARNING

[初测](benchmark.txt)和[最终数据](benchmark-final.txt)。每个模式独立 Node 进程，按旧、新、新、旧运行。384×311 同一合成 RGB 图编码 JPEG、PNG、WebP，三种各预热一次后轮转。指纹跳过业务缓存，封面包含元数据探测和 320 转码。每个模式两次取算术均值。CPU 为进程 user+system，峰值 RSS 为整个进程高水位，包含运行时和输入准备。

| 最终样本 | 墙钟 ms 旧 → 新 | CPU ms 旧 → 新 | 峰值 RSS KiB 旧 → 新 |
| --- | ---: | ---: | ---: |
| 90 次指纹 | 1869.5 → 1249.5 | 1976.5 → 1390.5 | 85248 → 78928 |
| 30 次缩略图 | 613 → 613.5 | 726.5 → 679.5 | 86094 → 83956 |

指纹耗时下降 33.2%，CPU 下降 29.6%，峰值 RSS 下降 7.4%。缩略图 CPU 下降约 6.5%，峰值 RSS 下降约 2.5%，耗时基本持平，初测也有波动。样本小，不推断真实图库或详情页提速。大编码文件快照、不同预缩放倍率下的重复解码仍有成本。

**交接 Group**。同步清单全部源文件和二进制，独立环境执行全量 L2，保留前轮全核并发计时 WARNING。重点核查大图、ICC/透明和旋转、各格式远端直返与失败回退、历史同画师结果、冷启动重扫中切换有缓存画师的封面首图、详情原图与翻页延迟。没有修改既有 B10 截图及其他并行工作。
