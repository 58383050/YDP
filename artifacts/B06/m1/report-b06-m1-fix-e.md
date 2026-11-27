# B06 M1 整改 r1-E（一审 r3）：1066 P／未知尺寸分支

- 判据口径：`artifacts/B06/review/B06-m1-build-first-r3.md` §1.3（唯一阻断 B-01：1066-0106 P／未知尺寸未交付）。
- 本单五项终态（派单 §1）逐项落到代码与用例；未改账目、未改归属快照。
- 结论：五项终态全部成立，B-01 闭合。

## §尺寸未知分支

- 判定只看尺寸是否**已知**：`src/server/download/source-selection.js:42-46` 把 `null`／缺失／空串归为 `null`，`null` 或非有限值直接返回 `stream: true`；不再经 `Number(null)=0` 折算。阈值内仍走非流式（`:47-49`），大于阈值且无合格同尺寸小版仍走流式（`:54`）。
- 选择器红态可复现：把 `:42-46` 临时退回 `Number(original.size ?? 0)` 后，
  `node --test "tests/unit/download/1066-static-version-selection.test.js" "tests/integration/download/1066-pixiv-unknown-size.test.js"`
  → `1066 未知尺寸不得按小文件走 30s 全缓冲` 失败（`false !== true`，`1066-pixiv-unknown-size.test.js:20`），
  `1066 P 生产链…` 失败（`0 !== 1`，同文件 `:112`）；证据 `artifacts/B06/m1/fix-e-red-size.txt`。
- 还原后同组 11/11 绿（含选择器 4 条、取件头 2 条、P 生产链 2 条、卡片入口 3 条）：`artifacts/B06/m1/fix-e-green-1066.txt`。

## §P 生产链

- 适配器如实返回「无尺寸」：`src/server/platform/adapters/pixiv.js:69-71` 的 pages 映射只有 `originUrl/width/height`，不伪造文件大小；`src/server/download/card-resolver.js:21` 对 P 仍返回 `{url, originalSize: null, candidates: []}`。
- 真实链路探针（仓外副本，无差异）：`node D:/tmp/b06r3-1066-chain.mjs` →
  `work=9301 … lossy=0 stream=1`；`P choice: url=https://i.pximg.net/img-original/img/2024/01/01/00/00/00/9301_p0.png originalSize=null candidates=0`；
  `HTTP_HITS` 含 `/ajax/illust/9301/pages`，证明请求经真实 Pixiv 适配器、非测试桩。输出 `artifacts/B06/m1/fix-e-probe-chain.txt`。
- 用例「生产适配器返回值 → 选择器」：`tests/integration/download/1066-pixiv-unknown-size.test.js:23` 用真实 `createPixivClient`＋真实 `createDownloadWiring`，`:112` 断言 `task.stream === 1`，`:114` 断言 `pageCalls === 1`；`:126` 断言原图请求确实携带 `referer`。选择器证明仍保留在 `tests/unit/download/1066-static-version-selection.test.js`（人为大尺寸仅作选择器单测，不冒充生产尺寸）。

## §取件头

- 取件头由组合根注入、传输层不写死：`src/server/download/headers.js:7` 只对 Pixiv 原图返回 `{referer: `${pixivOrigin}/`}`，站点识别复用既有的 `src/server/download/naming.js:12`（`downloadSourceOf`）；`src/server/wiring/download-domain.js:23` 以 `clients('P').origin` 作为唯一取值来源，与 `src/server/preview/hd.js:174` 同源；`src/server/main.js:194-201` 真实调用该接线模块。
- 传输层既有接缝现已有真实生产者与消费者：`src/server/download/transfer.js:20` 读取 `headersOf(task)`，`:27`（流式）与 `:41`（缓冲）均随请求发出。
- 用例：`tests/unit/download/1066-headers.test.js:11`（P 附加值、Y/D 不附加）、`:20`（注入头进入流式请求）；`1066-pixiv-unknown-size.test.js:126`（生产接线端到端）。
- 红态可复现：把 `headers.js:7` 临时改为恒 `undefined` 后，上述两条单测分别失败于 `:14`／`:38`，P 生产链在 `:126` 失败；证据 `artifacts/B06/m1/fix-e-red-headers.txt`。还原后 11/11 绿。

## §组合根拆分

- 新增接线模块 `src/server/wiring/download-domain.js`（675 B，单一职责＝下载域生产装配＋取件头注入），组合根只保留一行 import（`src/server/main.js:45`）与一处调用（`:194-201`），不再直接 new 下载域。
- `src/server/main.js` 当前 **19988 B**（<20000，余 12 B）；未压缩、未合行、未动钩子。新增模块与测试均 <20000 B。

## §跨批改动

- `src/server/platform/**` 本轮**无改动**（仅读：`adapters/pixiv.js:69-71` 确认无尺寸字段；`preview/hd.js:174` 确认取值同源）。
- 本轮实际改动限于授权面：`src/server/download/{source-selection.js,headers.js}`、`src/server/wiring/download-domain.js`（由 main 拆出的接线模块）、`src/server/main.js`（装配改线）、`tests/unit/download/1066-headers.test.js`、`tests/integration/download/1066-pixiv-unknown-size.test.js`。
- 未改 `artifacts/B06/m1/rows-b06-all.csv`、`seq-obligations.*`；归属快照仅新增本轮追平生成件 `artifacts/B06/m1/contract-fix-e.json`。

## §回归

| 项 | 命令 | 实际输出 / 证据 |
|---|---|---|
| 一审探针 A | `node D:/tmp/b06r3-1066-chain.mjs` | `work=9301 … stream=1`；`P choice: originalSize=null candidates=0`；`HTTP_HITS` 含 `/ajax/illust/9301/pages`（`fix-e-probe-chain.txt`） |
| 一审探针 B | `node D:/tmp/b06r3-stream-length.mjs` | `/no-length: OK bytes=3 contentLength=null`；`/match: OK bytes=3 contentLength=3`；`/mismatch: THROW download_idle_timeout`（`fix-e-probe-stream.txt`） |
| 定向 1066 | `node --test` 四个 1066 用例文件 | `tests 11 / pass 11 / fail 0`（`fix-e-green-1066.txt`） |
| 定向下载域 | `node --test --test-timeout=120000 "tests/unit/download/**/*.test.js" "tests/integration/download/**/*.test.js"` | `tests 84 / pass 84 / fail 0`（`fix-e-targeted.txt`） |
| 全量 | `node --test --test-timeout=120000` | `tests 1589 / pass 1588 / fail 0 / skipped 1`（`fix-e-full-final.txt`） |
| 体积 | 11 代码扩展名递归 `>20000` 计数 | `OVER_COUNT=0`；`main.js=19988 B` |
| 校验器 | 四条 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B06`；`PASS ZERO-READER keys=1321` |
| 归属快照 | `node tools/export-contract.mjs --out artifacts/B06/m1/contract-fix-e.json` | `SNAPSHOT modules=286 seq=71/30 missing=2 state=1`（missing 124,125 为既有） |

## §五项表态

1. **功能完整**：1066-0106 的「无同尺寸小版→安全流式」在 P/未知尺寸上已有可运行证据（探针 `stream=1`＋`HTTP_HITS` 经适配器；集成用例 `:112/:114/:126`）；P 取件头同源注入；Y/D 缺 `file_size` 同落流式分支。既有 35 个 PASS 面未回退。
2. **模块化**：无新增 `extends`；无新增全局/模块级可变状态；新增 `headers.js` 与 `wiring/download-domain.js` 各只承担一个问题（取件头规则／生产装配）；依赖均为导出符号（`downloadSourceOf`、`createDownloadDomain`、`createHttpTransfer`），无深引用内部字段；单文件 20 KB 全部通过。
3. **禁止补丁套补丁**：版本选择唯一权威仍是 `source-selection.js`；流式取件唯一权威仍是 `platform/http-get.js#httpStream`；取件头唯一权威是新增 `headers.js`；无覆写、旁路、兼容层或第二套准入。
4. **禁止给不存在的东西加判定**：删除了「缺尺寸折算 0」的伪不变量；`headersOf` 从无生产者的空接缝变为有真实注入方与两名消费者（不再保留「以后可能」）；未新增不可达分支或无调用公开面。
5. **必须留下良好的修改空间**：站点识别只在 `naming.js` 一处、Pixiv origin 只在 `clients('P').origin` 一处、版本判定只在 `source-selection.js` 一处、取件头组装只在 `headers.js` 一处；后续改站点头或选版规则各只动一处。

B06_M1_FIX_E: DONE 5 / PARTIAL 0
