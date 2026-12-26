# CLOSING-31 整改 r2（F-01 / F-03 / F-07 / F-08）

- 批次：B05（关联 B06 / B07 / B10 / B11 账目）
- 审核输入：`artifacts/closing-31/review-r2.md`（`CLOSING31_AUDIT_R2: FAIL`）
- 整改范围：F-01、F-03、F-07、F-08（F-02、F-05、F-06 已关闭，未改动）
- 交付顺序：先补/更新红态用例 → 再改实现转绿 → 同类排查 → 账目与快照同步
- 结论：四项逐条闭合；定向用例、全仓串行、体积机检、四校验器全部通过
- 未执行 `git commit` / `git push`（按派单要求）

## 一、逐项整改

### F-01｜现行 R275 已存绑定仍缺主页链

**根因**：新写入端已改为 `homepage_link`，但 `verifiedHomepageUrl` 只认这一种 kind；现行 R275 写入端（`git show HEAD:src/server/identity/input-resolve.js` 的 `resolvePixivUser`）把「UID 核对后取得的主页」保存为 `cross_link`，面板因此得到 `homepageUrl=null`。

**红态用例**：`tests/integration/artist-panel/461-verified-home-link.test.mjs` 新增「461/5/8 现行 R275 的 cross_link 主页证据仍还原为直达链接，作品回链仍排除」。用例经真实 `addAccount` 写入两条现行语义证据（`/users/12345` 与 `/artworks/1`），再经 `listArtistPanel` 读取。整改前实测：

```
AssertionError: 现行 R275 已核实的 cross_link 主页证据必须继续成为面板直达链接
actual: null / expected: 'https://www.pixiv.net/users/12345'
```

**实现**：

- `src/server/platform/profile.js:88-106` 新增 `isAccountHomepage(platform, accountUid, url)`：复用既有主页形态解析（`pixivUidOf` 与通用 `/profile/<platform>/<uid>`），只比对不新造地址。
- `src/server/identity/account-homepage.js:7-17` 的 `verifiedHomepageUrl` 仍为唯一读取点：`homepage_link` 直接承认；`cross_link` 仅在 `isAccountHomepage` 确认属于本账号主页时承认，作品回链（`/artworks/<id>`）仍返回 `null`。
- `src/server/artist-panel/query.js:58` 与 `src/web/artist-panel/SourceButtons.vue:15-25` 未改，继续消费同一字段，链接因此恢复。

**绿态证据**：`node --test --test-concurrency=1 tests/integration/artist-panel/461-verified-home-link.test.mjs` → `tests 5 / pass 5 / fail 0`；面板对现行 `cross_link` 主页证据返回 `https://www.pixiv.net/users/12345`，对作品回链返回 `null`。

**同类排查**：`rg "cross_link" src` 只有 `account-homepage.js` 一处把它解释为主页；`startup-discovery.js`、`input-resolve.js`、`binding.js` 只做写入/强度分类，不产出面板链接。Y/D 无已核实证据仍为 `null`（同文件既有用例）。

### F-03｜JXL 运行依赖未贯穿桌面启动入口

**根因**：`npm start` 有真实解码预检，但桌面入口 `启动R275.bat` 直接启动 `node src/server/main.js`，`main.js` 只打印 `JXL_DECODER_UNAVAILABLE` 后照常监听并发送就绪地址；两个入口没有共用同一准入结果。另：`docs/jxl-runtime.md` 支持的 `R275_JXL_DECODER` 配置在 System32 PATH 下无法通过 `80-static-jxl-chain`（正例固定 `PATH` 找编码器，缺失用例继承显式解码器地址）。

**红态用例**：新增 `tests/integration/image/80-desktop-entry-jxl.test.mjs`，用与桌面启动器同参数（临时库、回环基址、独立端口）的真实 `node src/server/main.js` 子进程验证缺失/可用两种环境。整改前实测：

```
AssertionError: 缺失时不得向桌面启动器发送就绪地址
actual: 'R275 访问地址: http://127.0.0.1:2426/\n'
```

**实现**：

- `src/server/image/jxl-decoder.js:8-47` 新增 `JXL_PROBE_BYTES`（67 B 静态 JXL，唯一副本）与 `admitJxlDecoder(command)`：能力核验 + 一次真实转换，返回同一 `{ available, command, reason }`；`decodeJxlToPng(bytes, command)` 接受同一可执行程序，避免「探测一个、解码另一个」。
- `src/server/main.js:57-66` 在非恢复模式下先做该准入，缺失即打印 `JXL_DECODER_UNAVAILABLE command=… reason=…` 并以非 0 退出，不监听、不发就绪地址。`启动R275.bat`、`npm start`、`npm run dev` 三条入口最终都经 `main.js`，共用同一结果；恢复模式只做备份恢复，不受此限。
- `tools/check-jxl-decoder.mjs` 改为直接调用 `admitJxlDecoder()`，不再自读夹具、自解析一遍 ffmpeg；`tests/fixtures/jxl/tiny.jxl` 删除，测试改用 `JXL_PROBE_BYTES`。
- `tests/integration/image/80-static-jxl-chain.test.js` 的编码/解码统一使用 `probeJxlDecoder().command`；缺失用例同时移除 `PATH` 与 `R275_JXL_DECODER`。
- `docs/jxl-runtime.md` 同步说明：缺失时拒绝进入正常运行态。

**绿态证据**：

- `node --test tests/integration/image/80-desktop-entry-jxl.test.mjs` → `tests 2 / pass 2 / fail 0`（缺失=非 0 退出、stderr 含 `JXL_DECODER_UNAVAILABLE`、无就绪地址；可用=就绪地址 + HTTP 200）。
- `node tools/check-jxl-decoder.mjs` → `JXL_DECODER_READY command=ffmpeg bytes=67`，exit 0。
- 文档配置实测（`PATH=C:\Windows\System32`、`R275_JXL_DECODER=D:\Program Files (x86)\ffmpeg-master-latest-win64-gpl-shared\bin\ffmpeg.exe`）：预检 `JXL_DECODER_READY … bytes=67` exit 0；`node --test tests/integration/image/80-static-jxl-chain.test.js` → `tests 3 / pass 3 / fail 0`。
- `node --test tests/integration/image/80-static-formats-chain.test.js tests/integration/image/80-static-jxl-chain.test.js` → `tests 11 / pass 11 / fail 0`。

**同类排查**：`rg "probeJxlDecoder|decodeJxlToPng|check-jxl" src tools` 只剩 `jxl-decoder.js`（能力与转换）、`main.js`/`check-jxl-decoder.mjs`（同一准入调用点）、`format.js`（字节转换调用）；没有第二处解析 ffmpeg 输出或第二份夹具。

### F-07｜封面变体拆分使现有缓存消费者漏读

**根因**：瀑布流默认写入 `thumb` 变体（`WaterfallCard.vue:151` → `cover-api.js:4-10`），补回清单仍以原参数 `cache.has(workId, pageKey)`（默认 `sample`）判定，`RestoreCard.vue` 也只请求无 variant 的 `localOnly=1`，两边参数不同。

**红态用例**：`tests/integration/migration/503-cached-thumbnail-only.test.js` 新增「503 补回清单报告瀑布流默认 thumb 变体，卡片同一参数只读命中」。整改前 `src/server/restore/routes.js` 没有可读变体导出，该文件在模块加载即红（`does not provide an export named 'coverThumbnailVariantOf'`）；同一缺口已由 review-r2 F-07 用真实链路实测（thumb 写入 → `cache.has` 得 `thumb=true sample=false` → 清单判无图 → 卡片 URL 404）。

**实现**：

- `src/server/restore/routes.js:14-21` 新增 `coverThumbnailVariantOf(cache)`：按 `['thumb','sample']` 返回第一个可读变体，无则 `null`；`:26,34` 用 `thumbnailVariantOf` 产出 `thumbnailVariant`，替代布尔 `thumbnailAvailable`。
- `src/server/http/routes.js:259-266` 注入该解析器（`...(cover && { thumbnailVariantOf: coverThumbnailVariantOf(cover.cache) })`），仍是只读缓存、不触发生成。
- `src/web/restore/RestoreCard.vue:4-12,42-45` 用同一字段决定占位与请求参数：`/api/cover/<id>?localOnly=1&variant=<thumbnailVariant>`。清单报告的可读变体＝卡片实际请求的变体。

**绿态证据**：`node --test --test-concurrency=1 tests/integration/migration/503-cached-thumbnail-only.test.js tests/unit/migration/503-missing-card-grid.test.js tests/integration/restore/795-missing-list.test.js` → `tests 9 / pass 9 / fail 0`；其中新用例经真实 `createCoverRoutes`/`createCoverCache` 验证：thumb 写入后清单为 `thumb`、`GET /api/cover/1?localOnly=1&variant=thumb` 返回 200 与该字节、未命中 404、生成器零调用。

**同类排查**：`rg "localOnly" src` 只有 `RestoreCard.vue` 一个只读消费者；`cover/routes.js:44-48` 的 localOnly 分支已按同一 `variant` 读取；`generator.js`/`cache.js` 的缓存身份本就含 variant，无第二套判定。

### F-08｜两套图像分类判定与不可达的重解码分支

**根因**：`prepareInput`（缓冲）与 `classifySource`（文件）各自定义动图排除、非图拒绝与解码器取舍；`cover/fetcher.js` 在「成功必含 `input`」的前提下仍写 `input ?? (await decodeImage(bytes)).input`；`decodeImage` 结果根与 `meta` 重复携带 `contentType`。

**红态用例**：`tests/integration/image/80-static-formats-chain.test.js` 新增「80 图像准入分类与解码结果各只有一处表示」。整改前实测：

```
AssertionError: 准入分类唯一实现
0 !== 1
```

**实现**：

- `src/server/image/format.js:357-374` 合并为唯一分类 `classifyImageSource(src)`（动图 → 非图 → 解码器能力，JXL 允许运行期适配）；`prepareInput` 与 `decodeFileProbe` 分别以缓冲源、文件源消费同一函数，`classifySource` 删除。
- `src/server/image/format.js:397-405` 的 `decodeImage` 只返回 `{ input, meta }`；`contentType` 仅保留在 `meta`（`decodeProbe` 的全部调用方读 `meta`）。
- `src/server/image/format.js:427-447` 的 `decodeFileProbe` 用同一文件源嗅探判断 JXL 适配，不再先读 64 B 头再嗅一遍。
- `src/server/cover/fetcher.js:101-139` 的成功结果只保留 `{ ok, meta, input }`，`renderCover` 直接消费 `input`，二次解码分支删除。

**绿态证据**：`node --test tests/integration/image/80-static-formats-chain.test.js` → `tests 8 / pass 8 / fail 0`；新增用例断言分类函数唯一、缓冲/文件入口同源、封面无二次解码、`decodeImage` 根键仅 `['input','meta']`。图片目录全量 `node --test "tests/integration/image/*.test.js" "tests/unit/image/*.test.js"` → `tests 17 / pass 17 / fail 0`。

**同类排查**：`rg "decodeImage|decodeProbe|decodeFileProbe|classify" src` 显示解码编排只有 `format.js`；封面、相似度、尺寸准入、高清预览均经同一导出面，`preview/hd.js` 的单一 `decodeProbe(` 断言仍成立（closing29 用例）。

## 二、账目与快照同步

- `artifacts/B05/fill.json`：seq 5、461 的 `loc`/`ev` 更新；`artifacts/B05/rule-table.md` 再生。
- `artifacts/B06/fill.json`：seq 80 的 `loc`/`plan`/`ev` 更新；`artifacts/B06/rule-table.md` 再生。
- `artifacts/B07/fill.json`：seq 503 的 `loc`/`plan`/`ev` 更新；`artifacts/B07/rule-table.md` 再生。
- `artifacts/B10/fill.json`：seq 532 的 `loc`/`ev` 更新；`artifacts/B10/rule-table.md` 再生。
- `artifacts/B11/fill.json`：seq 8 的 `loc`/`ev` 更新；`artifacts/B11/rule-table.md` 再生。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`：G-CAND-05/08/86/482/524/553 六行按 `fill.json` 同步；UTF-8 BOM 与 CRLF 保留（`artifacts/closing-31/update-csv-r2.mjs`）。
- `artifacts/closing-31/rem-r2-contract-snapshot.json`：`SNAPSHOT modules=509 seq=311/10 missing=0 state=29`。
- `artifacts/B05/m5/build/contract-snapshot.json`：按当前代码再生（默认核对集 124/125 无对应用例，属工具默认探测集，与本轮 10 seq 无关）。

批次分布（`export-batch-table`）：

- B05：已实现 118 / 不涉及 2 / 待依赖 25 / 未实现 8
- B06：已实现 75 / 待依赖 1
- B07：已实现 51 / 不涉及 1
- B10：已实现 19
- B11：已实现 15 / 待依赖 1

## 三、验证记录

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 定向（F-01/F-07/F-03 入口） | `node --test --test-concurrency=1 tests/integration/artist-panel/461-verified-home-link.test.mjs tests/integration/migration/503-cached-thumbnail-only.test.js tests/unit/migration/503-missing-card-grid.test.js tests/integration/image/80-desktop-entry-jxl.test.mjs` | `tests 14 / pass 14 / fail 0` |
| 定向（F-07 同链） | `node --test --test-concurrency=1 tests/integration/migration/503-cached-thumbnail-only.test.js tests/unit/migration/503-missing-card-grid.test.js tests/integration/restore/795-missing-list.test.js` | `tests 9 / pass 9 / fail 0` |
| JXL 全链（F-03/F-08） | `node --test --test-concurrency=1 tests/integration/image/80-static-formats-chain.test.js tests/integration/image/80-static-jxl-chain.test.js` | `tests 11 / pass 11 / fail 0` |
| 文档配置（System32 PATH + 显式解码器） | `node tools/check-jxl-decoder.mjs`；`node --test tests/integration/image/80-static-jxl-chain.test.js` | `JXL_DECODER_READY … bytes=67` exit 0；`tests 3 / pass 3 / fail 0` |
| 封面/相似度回归 | `node --test --test-concurrency=1 tests/unit/b11/8-no-popular-pool.test.mjs "tests/unit/b05/*.test.mjs" "tests/integration/cover/*.test.js" "tests/unit/cover/*.test.js" "tests/integration/similarity/*.test.js"` | `tests 75 / pass 75 / fail 0` |
| 身份/画师面板回归 | `node --test --test-concurrency=1 "tests/integration/identity/*.test.js" "tests/integration/artist-panel/*.test.mjs" "tests/unit/identity/*.test.js"` | `tests 96 / pass 96 / fail 0` |
| 全仓串行 | `node --test --test-concurrency=1` | `tests 3008 / pass 3007 / fail 0 / skipped 1`，`FULL_EXIT=0`（日志 `artifacts/closing-31/rem-r2-full-test.log`） |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File`（代码后缀，>20000 B） | `CODE_COUNT=0`，最大 `tests/integration/waterfall/view.test.js` 19,926 B |
| 规则账 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次表 | `node tools/verify-batch-table.mjs B05/B06/B07/B10/B11` | 五次末行均 `PASS BATCH-TABLE` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2091` |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件 / G 536 |

## 四、最高要求第 2—5 项逐条表态

**2. 模块化（四子条 + 20 KB）**

- 依赖接口不依赖实现：主页证据只经 `verifiedHomepageUrl`（`query.js` 唯一消费）；补回变体只经 `coverThumbnailVariantOf` 注入，restore 域不 import cover 内部；JXL 准入只经 `admitJxlDecoder` 导出面；`decodeImage` 的消费方只读 `input`/`meta`。无深引用对方内部路径或字段。
- 单一职责：移走「主页证据解释」→ `verifiedHomepageUrl` 与面板链接一起失效；移走「可读变体解析」→ 补回清单 `thumbnailVariant` 与卡片请求参数一起失效；移走「JXL 准入」→ 桌面入口/预检的启动判定一起失效；移走「图像分类」→ 缓冲、文件、封面、相似度、尺寸准入的分类一起失效。无「还…还…顺手…」的混合模块。
- 组合优先于继承：本轮未新增 `extends`；新增能力均为函数注入（`thumbnailVariantOf`、`admitJxlDecoder(command)`）。
- 状态纪律：未新增全局/模块级可变状态；`JXL_PROBE_BYTES` 为冻结字节常量，`classifyImageSource`/`coverThumbnailVariantOf`/`isAccountHomepage` 为纯函数；未新增 `@state-holder`。
- 单文件上限：`CODE_COUNT=0`，`src/server/main.js` 19,879 B。

**3. 禁止补丁套补丁**

- 主页：`homepage_link` + 经同一形态核实的 `cross_link` 是同一读取点的两种现行证据，未新增第二套模板拼装或兼容层。
- 封面：`variant` 仍是唯一资源选择参数；补回清单与卡片共用同一解析结果，未保留「布尔可用性 + 另一套读参数」。
- JXL：`admitJxlDecoder` 是唯一准入（启动、预检共用），`decodeJxlToPng` 是唯一转换；未保留 `main.js` 只打印错误继续运行的旁路。
- 图像：`classifyImageSource` 是唯一分类，`decodeImage` 是唯一解码编排；删除了 `classifySource` 与封面二次解码，未用后置修补叠加。

**4. 禁止给不存在的东西加判定、校验**

- 新增导出均有生产调用方：`isAccountHomepage`（`account-homepage.js`）、`coverThumbnailVariantOf`（`http/routes.js`）、`admitJxlDecoder`（`main.js`、预检工具）、`JXL_PROBE_BYTES`（准入与测试夹具）。
- 删除无消费表示：`decodeImage` 根上的 `contentType`、`probeRemoteImage` 成功结果的 `bytes`、`classifySource`、封面二次解码分支、`thumbnailAvailable` 布尔字段。
- 未对上层已保证的不变量重复校验：`localOnly` 分支只在 HTTP 边界按 variant 读缓存一次；恢复模式不再做 JXL 判定（该模式不提供 JXL 运行态）。

**5. 必须留下良好的修改空间**

- 主页证据的「是否属于本账号」只有 `isAccountHomepage` 一处，后续新增平台主页形态只改 `profile.js`。
- 补回卡与瀑布流共用 variant 契约：新增档位只需扩展 `coverThumbnailVariantOf` 的偏好顺序，不动组件与路由。
- JXL 准入、转换、错误分类集中在 `jxl-decoder.js`；更换解码器或调整准入只动一处，测试与工具自动跟随。
- 图像分类只改 `classifyImageSource`，缓冲与文件入口同步生效；同一事实不再两处表示。

## 五、遗留与说明

- 按派单要求未执行 `git commit` / `git push`。
- 首次全仓串行出现一次 `tests/integration/download/736-conflict-name-rescan.test.js` 超时（`download did not complete`，属下载 worker 在重负载下的 1200 tick 预算）；该文件单独运行 1/1 通过、`tests/integration/download/*.test.js` 89/89 通过、最终全仓串行 0 fail，判为负载抖动，未改该用例。
- 未运行 Playwright e2e（派单要求的门禁为定向单测/集成、全仓 `node --test`、体积与四校验器）；e2e 断言未改动。
- 原始审核报告 `artifacts/closing-31/review-r2.md` 保持原样，未改写审核结论。
