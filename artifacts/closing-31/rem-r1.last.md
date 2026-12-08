**整改完成**
F-01 至 F-06 已全部闭合，报告写入 `artifacts/closing-31/rem-r1.md`，未执行 git 提交。

**关键修复**
- F-01：`src/server/identity/input-resolve.js:184` 的 UID 识别改写入 `homepage_link` 主页证据，面板 `query.js:58` 与按钮 `SourceButtons.vue:22` 贯通；用例 `tests/integration/artist-panel/461-verified-home-link.test.mjs` 经真实识别路由验证。
- F-02：适配器输出 `previewUrl`/`sampleUrl`，`cover/fetcher.js:144` 按 `variant` 只取所需资源，缓存键 `cover/cache.js:15` 与调度键 `cover/generator.js:7` 区分变体；新增真实回环用例证明 thumb 取 preview、sample 取 sample，且保留 695/1098 动态原图排除门。
- F-03：新增 `probeJxlDecoder`、`tools/check-jxl-decoder.mjs`、`npm start` 预检、JXL 夹具与 `docs/jxl-runtime.md`；缺解码器不再跳过测试。
- F-04：JXL 子进程非零退出/截断/空输出/超时归 `download_undecodable`，仅启动失败归 `decoder_unavailable`；`decodeImage` 统一一次解码，截断图 HTTP 502。
- F-05：`tokens.json` 深色 active 改为 `#262626`（深于 hover `#303030`），明暗两态用例断言 active 更深。
- F-06：新增 `463-source-button-active`、`464-source-button-no-persistent`、`521-theme-first-light` 独立 seq 用例；`fill.json` 与矩阵的 521 锚点改为 `src/web/main.js:62`，归属快照 `missing=0`。

**账目与快照**
- 已更新 B05/B06/B10/B11 的 `fill.json`，并用 `export-batch-table.mjs` 再生四份 `rule-table.md`。
- 已同步矩阵 8 行（G-CAND-05/08/86/482/484/485/542/553），保留 BOM/CRLF。
- 已再生 `artifacts/closing-31/rem-r1-contract-snapshot.json` 与默认 `artifacts/B05/m5/build/contract-snapshot.json`。

**验证**
- 全仓 `node --test --test-concurrency=1`：`3003 tests / 3002 pass / 0 fail / 1 skipped`，exit 0。
- 定向用例：532/适配器/封面回归 26/26；F-01/F-05/F-06 12/12；JXL 全链 10/10。
- 单文件代码体积：`CODE_COUNT=0`。
- 四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05/B06/B10/B11`、`PASS ZERO-READER keys=2088`。
- JXL 预检：`JXL_DECODER_READY command=ffmpeg bytes=67`。
- 需求包校验：`PASS_PACKAGE_CHECKS_ONLY`（102 文件 / G 536）。

报告末尾已按第 2—5 项逐条表态，并记录删除无生产调用方的 `decodableBytes` 导出、将 `resizeCover` 收为模块私有等同类整改。