# CLOSING-31 整改 r3（F-01 / F-03 / F-07 / F-08）

- 批次：B05（关联 B06 / B07 / B10 / B11 账目）
- 审核输入：`artifacts/closing-31/review-r3.md`（`CLOSING31_AUDIT_R3: FAIL`）
- 整改范围：F-01、F-03、F-07、F-08（F-02、F-05、F-06 已关闭，未改动）
- 交付顺序：先补/更新红态用例 → 再改实现转绿 → 同类排查 → 账目与快照同步
- 结论：四项逐条闭合；定向用例、体积机检、四校验器全部通过；全仓串行 `3016 tests / 3012 pass / 3 fail / 1 skipped`，3 个失败均为负载/端口敏感用例（各自单独复跑 2/2 通过，见 §三、§五），与四项整改无调用关系
- 未执行 `git commit` / `git push`（按派单要求）

## 一、逐项整改

### F-01｜cross_link 主页判定跳过可信主机与同源约束

**根因**：`isAccountHomepage` 自写一套路径比对（`pixivUidOf` + `/profile/<平台>/<uid>` 段），没有复用同文件 `parseHomepageUrl` 已实行的可信主机限制与测试路径同源约束。`cross_link` 因此可把 `https://not-pixiv.example/users/12345`、`https://not-pixiv.example/profile/P/12345` 直接投影成面板链接。

**红态用例**：`tests/integration/artist-panel/461-verified-home-link.test.mjs` 新增「461/F-01 cross_link 主页证据只认可信主机与同一 UID」「461/F-01 面板对错误主机的 cross_link 不产出链接」。整改前实测：

```
AssertionError [ERR_ASSERTION]: 非 Pixiv 主机的 /users/<uid> 不是主页
actual: 'https://not-pixiv.example/users/12345' / expected: null

AssertionError [ERR_ASSERTION]: 错误主机的 cross_link 不得经面板变成链接
actual: 'https://not-pixiv.example/users/12345' / expected: null
```

**实现**：

- `src/server/platform/profile.js:88-94`：`isAccountHomepage(platform, accountUid, url, baseUrl)` 改为 `sameAccount(parseHomepageUrl(url, baseUrl), { platform, accountUid: String(accountUid) })`——与最终 URL 反解共用同一主页核对规则，不再另写路径分支。
- `src/server/identity/account-homepage.js:8-17`：`verifiedHomepageUrl(account, platformBaseUrl)` 把平台 origin 传给同一核对；`homepage_link` 语义不变，`cross_link` 只在核过主机与 UID 时承认。
- 读取面只透传 origin、不拼装地址：`src/server/artist-panel/query.js:26-27,59`、`src/server/artist-panel/routes.js:10-11,26`、`src/server/http/routes.js:182-189`（`platformBaseUrl: services.identifyBaseUrl`，与 `/api/identify` 同一 `config.platformBaseUrl`）。
- e2e 两个组合根同型装配同步传同一 origin：`tests/e2e/fixtures/m3-env.js:66-68`、`tests/e2e/fixtures/waterfall-env.js:117-122`。

**绿态证据**：`node --test --test-concurrency=1 tests/integration/artist-panel/461-verified-home-link.test.mjs` → `tests 7 / pass 7 / fail 0`。现行 R275 的合法 `cross_link` 主页仍还原为 `https://www.pixiv.net/users/12345`；错误主机、作品回链、其他 UID、无平台 origin 四种负例均为 `null`。

**同类排查**：`parseHomepageUrl` 仍是「主页形态 + 可信主机」的唯一权威，`artist-links.js`、`account-health/probe-verdict.js`、`identity/input-resolve.js` 都经它解析；全仓只有 `account-homepage.js` 一处把 `cross_link` 解释为主页，没有第二套主机/路径判定。

### F-03｜npm 恢复入口被预检截断，探针面过宽

**根因**：`package.json:12` 先执行 `tools/check-jxl-decoder.mjs` 再运行 `main.js`，解码器缺失时命令在 `db-bootstrap.js` 区分正常态与恢复态之前就退出，截断 seq 773 的用户恢复路径；解码器可用时同一真实探测在 `check-jxl-decoder.mjs` 与 `main.js` 各跑一次。另：`jxl-decoder.js` 把探针 `Buffer` 作为公开常量导出（可写共享值、未登记 `@state-holder`），`probeJxlDecoder` 生产只供模块内部却公开。

**红态用例**：`tests/integration/image/80-desktop-entry-jxl.test.mjs` 新增「80 npm start 在解码器缺失时仍能进入数据库恢复模式」。整改前用临时损坏库 + 受限 PATH 实测：

```
AssertionError [ERR_ASSERTION]: npm start 必须进入数据库恢复模式：stdout= stderr=JXL_DECODER_UNAVAILABLE command=ffmpeg reason=ENOENT
```

**实现**：

- `package.json:12`：`"start": "node src/server/main.js"`。正常态准入仍由 `src/server/main.js:57-66` 在监听与发就绪地址之前完成；恢复模式只做备份恢复，先于准入。`preflight:jxl` 保留为显式预检命令。
- `src/server/image/jxl-decoder.js:9-13,23-32,34-46`：探针字节与 `probeJxlDecoder` 收为模块私有；只导出 `admitJxlDecoder`（启动装配与预检共用）与 `decodeJxlToPng`（唯一转换）。准入结果不再携带无读者的字节数字段。
- `tools/check-jxl-decoder.mjs:5-14`：直接调用 `admitJxlDecoder()`，末行 `JXL_DECODER_READY command=…`。
- `docs/jxl-runtime.md:18-21`：说明 `npm start` 不预跑预检、正常态由 `main.js` 做同一准入、恢复模式在准入之前。
- 测试夹具去重：新增 `tests/integration/image/_jxl-fixture.js`，`80-static-formats-chain.test.js`、`80-static-jxl-chain.test.js` 共用同一 `makeNoise/makeRealJxl/makeGradientJxl`，不再读生产探针常量。

**绿态证据**：

- `node --test --test-concurrency=1 tests/integration/image/80-desktop-entry-jxl.test.mjs` → `tests 3 / pass 3 / fail 0`：缺失=非 0 退出且无就绪地址；可用=就绪地址 + HTTP 200；**`npm start` 在解码器缺失时进入恢复模式**，`GET /api/health` → `200`、`status=db_corrupt`，进程保持运行。
- 用例收尾按进程树回收（`taskkill /pid <npm> /T /F` 后销毁 stdio）：`npm` 经 shell 派生的 `main.js` 会继承管道，只杀 shell 会让测试文件进程退不出；收尾后该文件 8 s 内正常结束。
- `node tools/check-jxl-decoder.mjs` → `JXL_DECODER_READY command=ffmpeg`，exit 0。
- `node --test tests/integration/image/80-static-jxl-chain.test.js` → `tests 3 / pass 3 / fail 0`（含 System32 PATH 下显式解码器正例与缺失负例）。

**同类排查**：`启动R275.bat`、`npm run dev` 都只启动 `src/server/main.js`，不再有第二个预检入口；全仓只剩 `jxl-decoder.js` 解析 ffmpeg 输出与持有探针字节，无第二份夹具。

### F-07｜损坏的优先档仍会掩盖可读的样本档

**根因**：清单用 `cache.has`（只查索引与二进制文件存在）判定可用，而实际读出走 `cover/routes.js` 的 `cache.read`；卡片一旦 `@error` 就把 `broken` 锁死为占位，清单之后改报另一档也不会再请求。

**红态证据**：

- 旧谓词重放（`artifacts/closing-31/red-f07.mjs`，同一缓存、清空 thumb 元数据）：`{"oldPick":"thumb","newPick":["sample"],"thumbRead":null}`——旧实现报 `thumb`，该档实际读出为 `null`。
- 新用例在整改前红：`503-cached-thumbnail-only.test.js` 因 `coverThumbnailVariantsOf` 不存在而模块加载失败；`795-missing-list.test.js` 键集为 `thumbnailVariant` 而非 `thumbnailVariants`。

**实现**：

- `src/server/restore/routes.js:15-38`：`coverThumbnailVariantsOf(cache)` 按 `thumb → sample` 顺序返回 `cache.read` 真正读得出的档（可用性＝实际读出，与 `/api/cover?localOnly=1` 同一实现）；清单字段改为 `thumbnailVariants`。
- `src/server/http/routes.js:267`：注入同一解析器，仍只读缓存、不触发生成。
- `src/web/restore/restore-model.js:13-18`：`thumbnailVariantAt(item, attempt)` 是卡片逐档尝试的唯一纯函数，顺序只由服务端维护。
- `src/web/restore/RestoreCard.vue:4-15,33-70`：按清单顺序请求候选档，`@error` 前进一档；候选集合变化时从新的优先档重试；全部不可用才占位，不再有锁死字段。

**绿态证据**：`node --test --test-concurrency=1 tests/integration/migration/503-cached-thumbnail-only.test.js tests/unit/migration/503-missing-card-grid.test.js tests/integration/restore/795-missing-list.test.js` → 9/9 通过。覆盖：优先档有效（`['thumb']`）、优先档读不出而样本档有效（`['sample']`，thumb 404 / sample 200）、两档都读不出（`[]`，两次 404）、两档都可读（`['thumb','sample']`）；生成器调用 0 次，无新增源站请求。

**同类排查**：`localOnly` 只有 `cover/routes.js` 一个消费者；`cache.has` 仍是封面生成器「是否需要生成」的判据（不同问题），补回链不再用它；`thumbnailVariants` 只由 `RestoreCard` 消费，无第二处顺序表。

### F-08｜文件入口重复嗅探、JXL 适配重走分类

**根因**：`decodeFileProbe` 先 `withFileSource(filePath, sniffSource)` 判断 JXL 适配，再 `withFileSource(filePath, classifyImageSource)` 分类；`classifyImageSource` 内部又经 `isAnimatableSource` 嗅探一次再直接嗅探一次；JXL 分支整读后又调用缓冲 `decodeProbe` 重做同一嗅探与能力判定。

**红态用例**：新增 `tests/integration/image/80-file-entry-single-pass.test.mjs`，用 `fs.openSync/fs.readSync` 记录实际打开与 12 B 头读。整改前实测：

```
AssertionError [ERR_ASSERTION]: 同一文件只打开一次
actual: 2 / expected: 1
```

**实现**：

- `src/server/image/format.js:305-317`：`animatableOf(src, sniffed)` 复用已嗅探出的类型，`isAnimatableSource` 只嗅一次。
- `src/server/image/format.js:363-375`：`classifyImageSource` 先嗅探一次，再交给动图策略、非图拒绝与解码器能力判定。
- `src/server/image/format.js:434-443`：`decodeFileProbe` 只做一次 `withFileSource(filePath, classifyImageSource)`；JXL 适配分支整读后只做转换与元数据探测，不再重走准备路径。
- `src/server/image/format.js:381-384,404-411`：`metaOf` 统一 JXL 对外 `format: 'jxl'` 的表示，`decodeImage` 与文件入口共用。
- `src/server/image/format.js:418-432`：`classifyPartialImage` 同样只嗅探一次。

**绿态证据**：`node --test --test-concurrency=1 tests/integration/image/80-file-entry-single-pass.test.mjs` → `tests 2 / pass 2 / fail 0`：原生格式 1 次打开、1 次 12 B 头读；JXL 1 次分类 + 1 次转换整读，`withFileSource` 仅 1 处、函数体内无 `sniffSource(`/`decodeProbe(`。图片全链 `80-static-formats-chain.test.js` 8/8、`80-static-jxl-chain.test.js` 3/3 仍通过。

**同类排查**：`withFileSource` 全仓只有 `decodeFileProbe` 一处调用；缓冲入口、封面、相似度、尺寸准入都经 `format.js` 同一导出面，无第二套嗅探或动图判定。

## 二、账目与快照同步

- `artifacts/B05/fill.json`：seq 5、461 的 `loc`/`ev` 更新；`artifacts/B05/rule-table.md` 再生。
- `artifacts/B06/fill.json`：seq 80 的 `loc`/`plan`/`ev` 更新；`artifacts/B06/rule-table.md` 再生。
- `artifacts/B07/fill.json`：seq 503 的 `loc`/`plan`/`ev` 更新；`artifacts/B07/rule-table.md` 再生。
- `artifacts/B10/fill.json`、`artifacts/B11/fill.json`：seq 532、8 同步（B11 更新 loc/ev）；对应 `rule-table.md` 再生。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`：G-CAND-05/08/86/482/524/553 六行按 `fill.json` 同步；UTF-8 BOM 与 CRLF 保留（`artifacts/closing-31/update-csv-r3.mjs`），逐字段核对 0 差异（`artifacts/closing-31/verify-csv-r3.mjs`）。
- `artifacts/closing-31/rem-r3-contract-snapshot.json`：`SNAPSHOT modules=509 seq=311/10 missing=0 state=29`。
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
| 定向（F-01/F-03/F-07/F-08 入口） | `node --test --test-concurrency=1 tests/integration/artist-panel/461-verified-home-link.test.mjs tests/integration/migration/503-cached-thumbnail-only.test.js tests/unit/migration/503-missing-card-grid.test.js tests/integration/restore/795-missing-list.test.js tests/integration/image/80-file-entry-single-pass.test.mjs tests/integration/image/80-desktop-entry-jxl.test.mjs` | `24 tests / 24 pass / 0 fail`（收尾复跑；`rem-r3-targeted.log` 为前 21 例） |
| 图片全链（F-03/F-08） | `node --test --test-concurrency=1 tests/integration/image/80-static-formats-chain.test.js tests/integration/image/80-static-jxl-chain.test.js tests/integration/image/80-desktop-entry-jxl.test.mjs tests/integration/image/80-file-entry-single-pass.test.mjs` | `16 tests / 16 pass / 0 fail`（`rem-r3-image.log`） |
| 身份/画师面板回归 | `node --test --test-concurrency=1 "tests/integration/identity/*.test.js" "tests/integration/artist-panel/*.test.mjs" "tests/unit/identity/*.test.js" "tests/unit/b05/*.test.mjs" "tests/unit/b11/*.test.mjs"` | `133 tests / 133 pass / 0 fail`（`rem-r3-identity.log`） |
| 补回/封面/迁移回归 | `node --test --test-concurrency=1 "tests/integration/restore/*.test.js" "tests/integration/cover/*.test.js" "tests/integration/migration/*.test.js" "tests/unit/migration/*.test.js" tests/integration/settings/532-*.test.mjs` | `134 tests / 134 pass / 0 fail`（`rem-r3-directed.log`） |
| 全仓串行 | `node --test --test-concurrency=1 --test-reporter=spec` | `3016 tests / 3012 pass / 3 fail / 1 skipped`，`FULL_EXIT=1`（`rem-r3-full-test.log`）；3 个失败见 §五 |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File`（代码后缀，>20000 B） | `CODE_COUNT=0`，最大 `tests/integration/waterfall/view.test.js` 19,926 B |
| 规则账 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次表 | `node tools/verify-batch-table.mjs B05/B06/B07/B10/B11` | 五次末行均 `PASS BATCH-TABLE` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2085` |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件 / G 536 |

## 四、最高要求第 2—5 项逐条表态

**2. 模块化（四子条 + 20 KB）**

- 依赖接口不依赖实现：主页证据只经 `verifiedHomepageUrl`（`query.js` 唯一消费）与 `parseHomepageUrl` 的导出面；补回变体只经 `coverThumbnailVariantsOf` 注入，restore 域不 import cover 内部；JXL 准入只经 `admitJxlDecoder`；图像分类只经 `format.js` 导出面。无深引用对方内部路径或字段。
- 单一职责：移走「主页证据核对」→ `isAccountHomepage`/`verifiedHomepageUrl` 与面板链接一起失效；移走「可读变体解析」→ 清单 `thumbnailVariants` 与卡片逐档尝试一起失效；移走「JXL 准入」→ 启动、预检、桌面入口的判定一起失效；移走「图像分类」→ 缓冲、文件、封面、相似度、尺寸准入的分类一起失效。
- 组合优先于继承：本轮未新增 `extends`；新增能力均为函数注入（`platformBaseUrl`、`thumbnailVariantsOf`、`admitJxlDecoder(command)`）。
- 状态纪律：未新增全局/模块级可变状态。`COVER_VARIANTS` 为 `Object.freeze` 常量；探针字节收为模块私有且不再导出；`isAccountHomepage`/`thumbnailVariantAt`/`animatableOf` 为纯函数；未新增 `@state-holder`。
- 单文件上限：`CODE_COUNT=0`，最大 `tests/integration/waterfall/view.test.js` 19,926 B、`src/server/main.js` 19,879 B。

**3. 禁止补丁套补丁**

- 主页：`parseHomepageUrl` + `sameAccount` 是唯一核对实现，`isAccountHomepage` 只是它的组合调用，删掉了自写路径分支；没有第二套模板拼装。
- JXL：`admitJxlDecoder` 是唯一准入（启动与预检共用），`decodeJxlToPng` 是唯一转换；`npm start` 不再预跑预检，没有保留「先截断后恢复」的旁路。
- 封面：`variant` 仍是唯一资源选择参数；清单与卡片共用同一候选顺序，没有「布尔可用性 + 另一套读参数」。
- 图像：`classifyImageSource` 是唯一分类，文件入口只调用一次；删除了整读后的 `decodeProbe` 重分类，没有叠加修补。

**4. 禁止给不存在的东西加判定、校验**

- 新增导出均有生产调用方：`thumbnailVariantAt`（`RestoreCard.vue`）、`coverThumbnailVariantsOf`（`http/routes.js`）、`admitJxlDecoder`（`main.js`、预检工具）、`platformBaseUrl`（`query.js` 经 `routes.js` 由组合根注入）。
- 删除无读者表示：`probeJxlDecoder` 与探针字节的公开面、准入结果里的字节数字段、`thumbnailVariant` 布尔单值、卡片 `broken` 锁死字段。
- 未对上层已保证的不变量重复校验：`localOnly` 只在 HTTP 边界按 variant 读一次；恢复模式不做 JXL 判定；分类结果只产生一次，供动图策略、能力选择、整读与流式装配消费。

**5. 必须留下良好的修改空间**

- 主页证据的「是否属于本账号」只有 `isAccountHomepage` 一处，形态与主机规则只在 `parseHomepageUrl`；新增平台主页形态只改 `profile.js`。
- 补回封面档位的偏好顺序只在 `coverThumbnailVariantsOf` 的 `COVER_VARIANTS` 一处，卡片按清单顺序消费，不动组件与路由。
- JXL 准入、转换、错误分类集中在 `jxl-decoder.js`；更换解码器或调整准入只动一处，启动、预检、测试自动跟随。
- 图像分类只改 `classifyImageSource`/`animatableOf`，缓冲与文件入口同步生效；同一事实不再两处表示。

## 五、遗留与说明

- 按派单要求未执行 `git commit` / `git push`。
- **全仓 3 个失败均为负载/端口敏感用例，与四项整改无调用关系**（`rem-r3-full-test.log` 的 failing 段原样引用）：
  - `tests/integration/account-health/sse.test.js:43` `TypeError: fetch failed / cause: Error: bad port`：用例用 `server.listen(0)` 直接取系统端口，偶尔落到 undici 的 unsafe port 黑名单；同仓 `tests/integration/_listen.js` 的 `listenFree` 已有换口处理，该用例未用。
  - `tests/integration/download/1066-alternate-size-binding.test.js:55` `actual: 'running' / expected: 'completed'`：任务在 1200 tick 预算内未结算（本机同时运行其他代理任务，CPU 长期 ~100%）。
  - `tests/integration/download/736-tagged-y-name-rescan.test.js:67` `Error: Download did not complete`：同类 tick 预算超时。
  - 三个文件单独复跑均通过：`sse.test.js` 2/2（3/3 用例）、`1066-alternate-size-binding.test.js` 2/2、`736-conflict-name-rescan.test.js` 2/2；定向回归 `tests/integration/identity/* + artist-panel/* + unit/identity + unit/b05 + unit/b11` 133/133、`restore/cover/migration/settings` 134/134 也包含对应领域。未改这三个用例。
- 全仓串行前把本机已有的 ripgrep 目录加入 `PATH`：`artifacts/B06/m1/occupancy-zero-reader.test.mjs` 是 B06 M1 遗留的 `artifacts/` 探针，用 `spawnSync('rg', …)` 查重；当前 shell 的 `PATH` 无 `rg`，该文件会以 `spawnSync rg ENOENT` 失败（与产品代码无关，r2 全仓日志中同一用例通过）。加入本机 `rg.exe` 所在目录后该用例恢复通过，未改动其内容。同时按 r2/r3 审核的做法移除会话代理环境变量（`HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`/`NO_PROXY`/`NODE_USE_ENV_PROXY`），避免 `http-get` 的环境代理 dispatcher 绕过夹具。
- 首轮全仓曾因 `80-desktop-entry-jxl.test.mjs` 的 `npm start` 子进程树未收干净而卡住测试文件进程；已在用例收尾改为按进程树回收并销毁 stdio（只改测试收尾，不改产品代码），随后该文件 8 s 正常结束。
- 未运行 Playwright e2e（派单要求的门禁为定向单测/集成、全仓 `node --test`、体积与四校验器）；e2e 断言未改动，仅两个组合根 fixture 同步传入同一平台 origin。
- 原始审核报告 `artifacts/closing-31/review-r3.md` 保持原样，未改写审核结论。
