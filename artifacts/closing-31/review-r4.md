# CLOSING-31 独立审核 r4

基线为同席 `artifacts/closing-31/review-r3.md`。审核对象为 `rem-r3.md` 所列候选、F-01、F-03、F-07、F-08 及本轮改动的直接消费方。

## 一、复核结果

### F-01 · 关闭

`src/server/platform/profile.js:90–94` 直接组合既有 `parseHomepageUrl` 与 `sameAccount`，原来的第二套路径判定已移除。`src/server/main.js:399`、`src/server/http/routes.js:177–184`、`src/server/artist-panel/routes.js:26` 和 `query.js:59` 把同一平台基址传给识别和面板。没有新增 URL 拼装或域名判定。

使用当前 HEAD 的识别写入端和候选写入端分别在内存 SQLite 建档，候选面板读回 `12345 → https://www.pixiv.net/users/12345`（原 `cross_link`）和 `12346 → https://www.pixiv.net/users/12346`（新 `homepage_link`）。此前误判的两个非 Pixiv 域名路径均返回 `null`，其他 UID 及作品路径也返回 `null`。`461-verified-home-link.test.mjs` 独立 7/7 通过，含错误主机在真实面板投影无链接。F-01 所涉 seq 5、8、461、463、464 的这一保留段已闭合。

### F-03 · 产品问题关闭

`package.json:12` 的 `npm start` 只启动 `main.js`，该文件 `:57–73` 先由数据库引导区分模式，再在正常分支做一次 JXL 准入。显式 `preflight:jxl` 的 `tools/check-jxl-decoder.mjs:5–14` 经相同 `admitJxlDecoder`。`jxl-decoder.js:9–13,24–35` 的探针字节和能力枚举均为模块私有。公开能力只剩准入与转换，两项均有生产调用方。

真实测试 `80-desktop-entry-jxl.test.mjs` 三例的断言通过：正常库缺解码器，直接桌面子进程拒绝启动且无就绪地址；有解码器时服务可访问；损坏库且没有解码器时，`npm start` 启动恢复服务，`GET /api/health` 得 `200` 和 `status=db_corrupt`。本环境拒绝 `taskkill /T /F`，测试线程在 `:115–119` 的清理钩子等待。确认进程命令、父子关系及归属后，仅回收该用例自建的临时恢复服务子进程，测试正常退出。定向合计见门禁节。生产启动判定与测试夹具收尾是两个执行路径。

### F-07 · 未关闭，缓存内容恢复后同一卡片仍可能锁在占位

**REVIEW §1.1、§1.5，最高要求 1。** `src/server/restore/routes.js:19–21,34–39` 现在从实际 `cache.read` 投影候选。Chrome 挂载候选 `RestoreCard.vue`，连接实际 `createRestoreRoutes`、`createCoverRoutes` 与 `createCoverCache`，验证四项。首档元数据不可读时清单直接给 `['sample']`；首档返回 200 但像素不可解码时，卡片先请求 `thumb`，随后请求 `sample` 并显示 2 像素宽有效图；两档皆坏和无档均显示占位。补回请求未调用生成器。上述反例已关闭。

仍可复现同一已挂载卡拿到新清单却不恢复图像。`RestoreCard.vue:49–51,58–66` 只以候选档**名称**串重置 `attempt`。两个已有文件都能读出但不可解码时，耗尽 `['thumb','sample']` 进入占位。随后普通瀑布流使用的 `GET /api/cover/2?variant=thumb&pageKey=p0` 经 `src/server/cover/generator.js:62–71,103–134` 识别缓存解码失败并生成同档新图。重新读取 `/api/restore/missing` 仍得到 `['thumb','sample']`。`RestoreGrid.vue:6` 以作品/页面身份保持实例，`RestorePanel.vue:57–80` 的下载状态或提交后更新只换清单对象。卡片不重置，保留 `placeholder=true, images=0`，未重新请求任一档。独立 Chrome 与 HTTP 探针实际得到 `repairedStatus=200, repairedWidth=2, cacheStatus=200`，随后同一卡片仍占位。生成器的唯一一次调用来自普通封面请求，补回链仍为零生成。

新增 `src/web/restore/restore-model.js:15–18` 的档位选择与该模块的勾选、筛选和提交有独立消费方。移除补回卡片封面重试时，`RestoreMissingList.vue` 的这些选择能力及 `RestorePanel.vue` 的跨筛选勾选清理都仍有效。该方法只有 `RestoreCard.vue:47` 一个生产调用方。其 `Array.isArray` 分支与 `RestoreCard.vue:50` 也重复了 `restore/routes.js:38` 在清单边界保证的数组契约。属于最高要求 2、4 的本轮结构问题。

### F-08 · 未关闭，JXL 的能力分类仍重复查询

**REVIEW §1.4，最高要求 3–5。** 原生 PNG 通过 `decodeFileProbe` 实测 1 次同步打开、1 次 `[0,12]` 头读取。JXL 也已改为一次文件嗅探，随后整读仅供转换，`src/server/image/format.js:436–443` 不再调用缓冲 `decodeProbe`。上轮重复文件头嗅探已消除，普通格式、JXL 及缺失或坏字节的出口契约见定向证据。

`format.js:357–369` 的分类器对 JXL 先执行 `isDecoderSupported`，在原生解码器不存在时又经 `runtimeDecodeNeeded` 执行同一查询。分类只返回 MIME，调用方 `prepareInput:374–377` 或 `decodeFileProbe:436–443` 再查一次才能决定转换。独立在临时 Node 进程用 getter 记录 `sharp.format.jxl` 读取，使用本机 FFmpeg 产出的真实 32×16 JXL。文件入口 `sharpJxlCapabilityReads=3`，缓冲入口 `sharpJxlCapabilityReads=3`，两路都成功得到 `image/jxl, format=jxl, 32×16`。该探针只记录实际读取次数，值与本机真实能力相同。能力选择仍未作为统一分类结果传给两个消费方，原有 `80-file-entry-single-pass.test.mjs` 只守头部读取与调用形状，未拦住此处重复判定。

## 二、候选、归属和账目

- 基座 `52c76def03e804217575200a8f53b1025c9f8023`。指纹涵盖相关源码、测试、JXL 说明和预检入口、五批账目、矩阵、送审报告和快照。排除截图、运行日志和范围外派单工具。按相对路径排序并取逐文件 SHA-256，73 文件，清单指纹 `2a24728f3ccceea572d23a7b364eb9e1ec2d2c1745ba211a313bfc83382c2726`，开审与收尾一致。
- 用 `tools/export-contract.mjs` 在内存重生同批十个 seq 的快照，`modules=509 seq=311/10 missing=0 state=29`。与执行席快照唯一差异为 `src/server/image/jxl-decoder.js` 字节数 `4253 → 4112`。导出、依赖、seq 与状态登记一致。以独立生成的当前快照作为本轮索引。
- 536 原 G 行与 19 后发行共 555 个不同 ID。G-CAND-05、08、86、482、524、553 六行的实现位置、计划、证据及状态和对应五批 `fill.json` 逐字段一致。五批 `rule-table.md` 均通过同步校验。F-07 与 F-08 的本轮反证仍影响 seq 503 和 80 的验收。

## 三、独立门禁

- `node --test --test-concurrency=1 --test-reporter=spec` 独立全仓结束，`3016 tests / 3015 pass / 0 fail / 1 skipped`，`cancelled 0`，`NODE_TEST_EXIT=0`，耗时 `1145708.1102 ms`。仅在测试进程清除了继承的代理变量。全仓运行中也只回收了经父子关系确认的 npm 恢复用例临时服务子进程，未修改测试。
- 六个定向文件共 `24 tests / 24 pass / 0 fail / 0 skipped`，覆盖主页证据、桌面及 npm 恢复入口、文件探测、补回清单、缓存与卡片。`npm start` 恢复例的临时服务在环境拒绝 `taskkill` 后需要协助结束，详见 F-03。
- `PATH` 限为 System32，显式指定 FFmpeg，`node tools/check-jxl-decoder.mjs` 输出 `JXL_DECODER_READY command=…`、退出 `0`。同一环境 `80-static-jxl-chain.test.js` 为 `3 tests / 3 pass / 0 fail`，覆盖完整静态图、坏字节 HTTP 502 与缺失解码器。
- `CODE_COUNT=0`。最大 `tests/integration/waterfall/view.test.js` 19,926 B，`src/server/main.js` 19,879 B。
- `verify-batch-plan.mjs` → `PASS V1–V7`，`verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。均退出 `0`。
- `verify-batch-table.mjs B05`、`B06`、`B07`、`B10`、`B11` 末行均为对应 `PASS BATCH-TABLE`，均退出 `0`。
- `verify-readers.mjs` → `PASS ZERO-READER keys=2085`，退出 `0`。
- 离线原件核查 `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G 行，ZIP 比对通过。

## 四、最高要求判定

1. 功能完整未通过。F-01、F-03 的生产路径已闭合。F-07 仍有正常取图修复后补回卡片无法刷新显示的反例。
2. 模块化未通过。主页核对经同一领域公开接口，JXL 探针收回模块内，本轮无新增 `extends` 或未登记的可变持有者，体积通过。补回封面重试和勾选逻辑有独立输出与消费方，见 F-07。
3. 禁止补丁套补丁未通过。主页规则、启动准入和文件嗅探已收归单点。F-08 的内容类型与能力选择尚未形成能供两个入口共用的一次分类结果。
4. 禁止无调用方和重复判断未通过。JXL 的能力查询仍在同一调用链重复执行，补回卡片重复校验清单出产的数组形状。
5. 修改空间未通过。当前缓存修复未改变档位名称，卡片却仍把名称串当作失败状态的有效期。JXL 的能力决策由分类和两个调用方重复求值。

F-08 的文件与缓冲统一分类自 r2 至 r4 连续三轮仍有未闭合证据，达到 `REVIEW.md §4.1` 的熔断条件。后续整改应回到分类结果如何承载类型、动图和解码路径的职责分配，再走独立审核。F-07 的剩余根因是缓存有效性更新与卡片失败状态的生命周期不一致，本轮没有把优先档已闭合的反例重复记为失败。

CLOSING31_AUDIT_R4: FAIL
