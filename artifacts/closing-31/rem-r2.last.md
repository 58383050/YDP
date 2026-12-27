整改 r2 已完成，报告写入 `artifacts/closing-31/rem-r2.md`，未执行 git 提交。

**逐项修复**
- **F-01**：`verifiedHomepageUrl` 现在承认现行 R275 写入的 `cross_link` 主页证据，但须经 `profile.js:88-106` 的 `isAccountHomepage` 核对属于本账号；作品回链（`/artworks/<id>`）仍返回 `null`。红态实测 `null ≠ https://www.pixiv.net/users/12345`，绿后 5/5。
- **F-03**：新增 `admitJxlDecoder`（能力 + 真实解码，`jxl-decoder.js:8-47`），`main.js:57-66` 在非恢复模式下准入失败即 `JXL_DECODER_UNAVAILABLE` 并以非 0 退出、不发就绪地址；`启动R275.bat`/`npm start`/`npm run dev` 共用同一结果。`check-jxl-decoder.mjs` 改为同一准入，删除重复夹具；文档配置（System32 PATH + 显式 `R275_JXL_DECODER`）下 JXL 链 3/3 通过。
- **F-07**：补回清单改为报告可读变体 `thumbnailVariant`（优先 `thumb`，其次 `sample`），卡片按同一变体请求 `localOnly=1&variant=…`；thumb 写入→清单 `thumb`→只读 200，生成器零调用。
- **F-08**：`prepareInput`/`classifySource` 合并为唯一 `classifyImageSource`，缓冲与文件入口共用；删除封面二次解码分支与 `decodeImage` 根上重复的 `contentType`、`probeRemoteImage` 无消费的 `bytes`。

**账目与快照**
- `fill.json`：B05#5/461、B06#80、B07#503、B10#532、B11#8 的 `loc`/`plan`/`ev` 已回填，五批 `rule-table.md` 再生，矩阵 G-CAND-05/08/86/482/524/553 同步。
- `rem-r2-contract-snapshot.json`：`modules=509 seq=311/10 missing=0 state=29`。

**验证**
- 定向 14/14；503 同链 9/9；JXL 全链 11/11；封面/相似度 75/75；身份/面板 96/96。
- 全仓串行 `3008 tests / 3007 pass / 0 fail / 1 skipped`，`FULL_EXIT=0`。
- `CODE_COUNT=0`（最大 `view.test.js` 19,926 B，`main.js` 19,879 B）；`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、B05/B06/B07/B10/B11 均 `PASS BATCH-TABLE`、`PASS ZERO-READER keys=2091`。

一处说明：首次全仓串行出现 `736-conflict-name-rescan` 下载 worker 超时抖动，该文件单独 1/1、下载目录 89/89、最终全仓 0 fail，未改用例。