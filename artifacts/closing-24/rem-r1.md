# CLOSING-24 整改 r1

B02 · seq 1098 · F-01，关联 GM-067（seq 695）。本轮取证使用本地 HTTP 回环、真实 Moebooru 适配器和真实图像解码。

## 整改与证据

| 义务 | 实现 | 可运行证据 |
| --- | --- | --- |
| 动态原件遇到静态样图仍排除 | `src/server/cover/fetcher.js:66` 通过图像域 `decodeProbe` 识别原件，动画返回 `animatable_excluded` 且 `retryable: false`。`:100` 保留两个 URL，`:138` 用原图完成准入。 | `tests/integration/platform/adapters.test.js:76` 用真实两帧 WebP 和静态 JPEG 断言排除结果及原图请求。 |
| 样图 404 回退原图 | `src/server/cover/fetcher.js:128–138` 同一次作品取图使用同一出口，样图失败后由原图生成封面。 | `tests/integration/platform/adapters.test.js:87` 断言请求顺序、成功状态、MIME 与原图字节。 |
| 常规静态样图供货 | `src/server/cover/fetcher.js:72–77` 在原件通过图像探测后采用已成功处理的样图。 | `tests/integration/platform/adapters.test.js:96` 断言交付的字节来自样图。 |

`node --test --test-name-pattern='1098 F-01' tests/integration/platform/adapters.test.js` 两次执行了同一组测试。红态退出 1，1 通过、2 失败，动画结果的 `reason` 实际为 `undefined`，样图 404 场景的 `ok` 实际为 `false`。绿态退出 0，3 通过、0 失败。见 [红态输出](./evidence/CLOSING-24-F-01-before.txt) 和 [绿态输出](./evidence/CLOSING-24-F-01-after.txt)。

同类路径检索覆盖了 `src/server` 的 `coverUrl` 产出与消费。当前非 Pixiv 的样图产出在 Moebooru 适配器，使用该适配器的来源共享这次修复。D 取原图，Pixiv 走独立的页级封面 URL 契约。对 `adapters.test.js`、`engine-egress.test.js` 和 `1098-catalog-start.test.mjs` 串行定向复跑，20 通过、0 失败，其中 D/Y 目录出口和生产 D 多页抓取用例通过。封面详情、样图及原图共用 `fetcher.js:123–142` 的 `egress`。

[选择] 有独立样图时仍完整读取原响应并做既有图像探测。这样可以按内容确认不同格式的动画特征，样图继续供封面像素，原件也可直接用于样图失败时的回退。仅用扩展名、响应类型或固定长度的文件前缀无法覆盖既有内容判定。该选择会增加原图网络流量，原图超时也会延迟或阻止样图供货。本轮验证为回环取证，线上大图性能未复测。

## 门禁

| 命令 | 实际结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1989` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G |
| 递归检查 `src/`、`tests/` 指定代码后缀文件体积 | `CODE_COUNT=0`，`fetcher.js` 7132 B，`adapters.test.js` 11925 B |
| `node tools/export-contract.mjs --out D:/tmp/r275-closing24-rem-r1-contract.json --seqs 1098` | `modules=481 seq=274/1 missing=0 state=28` |
| `node --test --test-concurrency=1` | 退出码 0，2714 项，2713 通过、0 失败、1 跳过，耗时 546670.5369 ms。 |

首轮全量 2714 项，2710 通过、3 失败、1 跳过。3 条失败均来自 `tests/integration/crawl/1033-connected-pairs.test.mjs:70`。夹具此前把唯一的回环原图地址填在 `coverUrl`，导致生产封面器缺少原图地址。夹具改用真实适配器契约的 `fileUrl`，既有断言保留，继续验证两件作品取图、封面缓存、相似度结果、延迟恢复与原轮次发布。`node --test --test-concurrency=1 tests/integration/crawl/1033-connected-pairs.test.mjs tests/integration/platform/adapters.test.js` 实测 12 通过、0 失败。

## 最高要求第 2—5 项自证

| 判据 | 动态原件排除 | 样图 404 回退原图 |
| --- | --- | --- |
| 2 模块化 | 封面取图按既有 `decodeProbe` 导出接口判定原件准入，图像格式识别归图像域。 | 样图与原图均由现有封面取图职责处理，复用 HTTP 结果分类与请求选项。两项均沿用 `fetchCover` 导出面，无新增继承或模块级可变状态。 |
| 3 禁止补丁套补丁 | 动态规则继续由 `image/format.js` 定义，封面器传递其排除结果。 | 原图回退在现有取图尝试内完成，失败映射与缩放使用同一函数。 |
| 4 禁止给不存在的东西加判定、校验 | 原件探测约束真实的双 URL 输入，直接由两帧 WebP 回归用例覆盖。 | HTTP 404 是实测分支，原图来自适配器已有字段。联动夹具按该字段提供已有原图，生产取图入口无新增公开方法。 |
| 5 必须留下良好的修改空间 | 动态格式变化集中在图像域，取图调用消费同一个错误常量。 | 封面请求选项和取图函数同时供两种 URL 使用。改图片请求选项只需改一处。 |
