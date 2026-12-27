# CLOSING-31 整改 r1（F-01—F-06）

- 批次：B05（关联 B06/B10/B11 账目）
- 审核输入：`artifacts/closing-31/review.md`（`CLOSING31_AUDIT_R1: FAIL`）
- 整改范围：F-01 至 F-06 全部 FAIL；先补/更新红态用例，再改实现转绿
- 结论：F-01—F-06 已逐条闭合；定向用例、全仓串行、体积机检、四校验器全部通过
- 未执行 `git commit` / `git push`（按派单要求）

## 一、逐项整改

### F-01｜有效主页证据在识别与面板之间丢失

**原问题**：UID 识别把同一账号的页面写成 `cross_link`，而面板只读 `homepage_link`，导致 `homepageUrl=null`、按钮丢失 `href`。

**红态用例**：`tests/integration/artist-panel/461-verified-home-link.test.mjs` 新增「461 UID 识别写入已核实主页，面板与绑定证据一致」。用例经真实 `createIdentifyRoutes()[0].handler({ body: { uid: '12345', createArtist: true } })` 写入账号，再经 `listArtistPanel` 读取面板；整改前该用例在 `homepageUrl`/`bindingEvidence` 处红。

**实现**：`src/server/identity/input-resolve.js:184-204` 的 `resolvePixivUser` 改为写入 `homepageUrl: homepageUrl('P', uid, client.origin)` 与 `evidence: [{ kind: 'homepage_link', url: page }]`；`src/server/identity/account-homepage.js:5-15` 仍是唯一读取点，只认 `homepage_link`；`src/server/artist-panel/query.js:58` 与 `src/web/artist-panel/SourceButtons.vue:22` 继续消费同一字段。

**绿态证据**：`node --test tests/integration/artist-panel/461-verified-home-link.test.mjs` → `tests 4 / pass 4 / fail 0`；面板得到 `homepageUrl=https://www.pixiv.net/users/12345`，绑定证据为 `[['homepage_link','https://www.pixiv.net/users/12345']]`。

**同类排查**：主页 URL 输入、作品回链、候选确认路径均复核；`cross_link` 仍不冒充主页，Y/D 无已核实证据时仍为 `null`（同文件第二、三用例）。

### F-02｜样本图开关只切换同一封面缓存的像素尺寸

**原问题**：两个档位都先取同一 `sample` 资源再缩放，`previewUrl` 从未被读取；原件要求的 `previewUrl`/`sampleUrl` 资源切换未落地。

**红态用例**：`tests/integration/settings/532-thumb-sample.test.mjs` 重写为真实链路「532 缩略图取 preview、样本图取 sample，两路资源各来源成立且缓存互不顶替」。用例经 `createCoverRoutes → createCoverGenerator → createCoverCache`，本地回环源为 Y、D 各提供不同颜色的 `/preview`、`/sample`、`/original`，空缓存起步；整改前 `thumb` 与 `sample` 都命中 `/sample`，用例红。

**实现**：

- 适配器输出两路资源：`src/server/platform/adapters/yandere.js:140-141`、`src/server/platform/adapters/danbooru.js:91-92` 分别输出 `previewUrl`/`sampleUrl`。
- `src/server/cover/fetcher.js:144-152` 按 `variant` 只取所需显示资源（`thumb→preview`、`sample→sample`），原图仅作动画门与最终回退；`:166-182` 解析两路 URL；`:126-142` 复用同一次解码结果缩放。
- 缓存身份区分变体：`src/server/cover/cache.js:15-18` 的 `coverId`、`src/server/cover/generator.js:7-9` 的 `keyOf` 均把 `variant` 计入键。
- HTTP 边界：`src/server/cover/routes.js:22-30` 的 `variantValue` 唯一校验，`:44` 读取、`:87` 排程。
- 前端：`src/web/waterfall/cover-api.js:4-9` 请求 `variant=thumb`、`:28-44` 排程透传；`src/web/waterfall/WaterfallPage.vue:382-386` 按同一偏好下发；`src/web/waterfall/WaterfallCard.vue:62,151` 按偏好取图。

**绿态证据**：同文件 4 例全绿；`thumb` 为 320×160 且均值为 preview 色，`sample` 为 800×400 且均值为 sample 色，Y/D 两来源各自成立；`cache.has(1,null,'thumb') && cache.has(1,null,'sample')`，两变体字节不同；`/y/preview`、`/y/sample` 各只读一次，原图每变体只作一次动画门。

**同类排查与回归**：变体切换一度绕过了 695/1098 的「动态原图即使有静态样图也必须排除」；`supplyRemoteCover` 已恢复原图动画门，`tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs` 与 `tests/integration/platform/adapters.test.js` 全绿。`RestoreCard` 仍按 `localOnly` 无 variant 请求 sample，`thumbnailAvailableOf` 保持 sample 判定，未新增第二套判定。

### F-03｜JXL 解码能力未随运行环境交付

**原问题**：项目依赖 PATH 中的 `ffmpeg`，但 `package.json` 与启动装配未声明、供应或验证；缺解码器时测试整条跳过。

**红态用例**：`tests/integration/image/80-static-jxl-chain.test.js` 改为强制要求 `probeJxlDecoder().available === true`（缺编码器直接失败，不再 skip）；新增「80 解码器缺失时明确报 decoder_unavailable（PATH 受限子进程）」。

**实现**：

- `src/server/image/jxl-decoder.js:20-28` 新增 `probeJxlDecoder`，核验可执行程序与 `libjxl` 能力；启动装配 `src/server/main.js:69-73` 在缺失时明确输出 `JXL_DECODER_UNAVAILABLE`。
- `package.json` 的 `start` 先跑 `node tools/check-jxl-decoder.mjs`，新增 `preflight:jxl`。
- 新增 `tools/check-jxl-decoder.mjs`（能力 + 真实解码，末行 `JXL_DECODER_READY`）、`tests/fixtures/jxl/tiny.jxl`（67 B 静态夹具）、`docs/jxl-runtime.md`（依赖说明）。

**绿态证据**：`node tools/check-jxl-decoder.mjs` → `JXL_DECODER_READY command=ffmpeg bytes=67`，exit 0；`80-static-jxl-chain` 3/3 绿。

**同类排查**：能力核验只在 `jxl-decoder.js` 一处，启动、工具、测试共用；未在预览/下载/封面各自再解析 ffmpeg 输出。

### F-04｜坏字节被包装成高清成功

**原问题**：子进程非零退出被归为 `decoder_unavailable`，`preview/hd.js` 将其解释为可返回未缓存原字节，截断 JXL 得到 HTTP 200。

**红态用例**：`tests/integration/image/80-static-jxl-chain.test.js` 新增「80 解码器存在时坏字节归入不可解码：完整图 200，截断图 502」；截断 32 字节的 `decodeProbe` 应拒绝 `download_undecodable`，`GET /api/preview/hd/2` 应 502。

**实现**：

- `src/server/image/jxl-decoder.js:30-86`：子进程非零退出、空输出、超时、输出过大 → `download_undecodable`；只有启动失败（ENOENT 等）→ `decoder_unavailable`。
- `src/server/image/format.js:341-350` 的 `jxlAsPng` 区分两种契约；`:353-365` 的 `runtimeDecodeNeeded`/`prepareInput` 成为嗅探、动图排除、运行期转换的唯一入口；`:396-406` 的 `decodeImage` 一次返回可解码字节与元数据。
- `src/server/cover/fetcher.js:104-151` 与 `src/server/similarity/comparator.js:97-100` 改用 `decodeImage`，同一输入不再先 probe 再转换。

**绿态证据**：同文件「完整图 200，截断图 502」绿；`80-static-formats-chain` 7/7、`80-static-jxl-chain` 3/3，共 10/10。

**同类排查**：删除整改前遗留的 `decodableBytes` 导出（`decodeImage` 统一后已无生产调用方）；`resizeCover` 收为模块内私有（仅本文件使用），避免无调用方公开面。

### F-05｜深色普通按钮按下背景比悬停更亮

**原问题**：`accountButtons.active.dark=#3C3C3C` 比 `hover.dark=#303030` 更亮，与 G-CAND-484「再加深一档」相反。

**红态用例**：新增 `tests/unit/b05/463-source-button-active.test.mjs`，对明暗两态分别断言 `luminance(active) < luminance(hover)`，并断言组件接线 `--sb-active-bg`。

**实现**：`src/web/shell/tokens.json` 的 `accountButtons.active.dark` 改为 `#262626`（hover 保持 `#303030`）；`src/web/artist-panel/SourceButtons.vue:296-298` 继续只改背景。

**绿态证据**：`node --test tests/unit/b05/463-source-button-active.test.mjs` 2/2 绿；明暗两态均 `active` 更深，active 规则不含尺寸/位置/边框属性。

**同类排查**：亮色 `#E4E9F1` 对 `#F1F4F8` 同样更深；461 hover 与 464 无持续选中分别留在独立 seq 用例。

### F-06｜三个 seq 缺少机读用例归属，521 账目锚点偏移

**原问题**：463/464/521 无各自 seq 前缀的用例文件；矩阵与 `fill.json` 的 521 锚点仍指 `src/web/main.js:43`。

**红态用例/归属**：

- 新增 `tests/unit/b05/463-source-button-active.test.mjs`（463 按下视觉）。
- 新增 `tests/unit/b05/464-source-button-no-persistent.test.mjs`（464 无持续选中 + 故障色优先）。
- 新增 `tests/unit/b05/521-theme-first-light.test.mjs`（521 首次亮色、启动回读先于 `createVuetify`、单一切换入口）。
- `tests/unit/b05/461-source-button-states.test.mjs` 只保留 461 hover，避免同一事实重复表示。

**实现/账目**：`artifacts/B05/fill.json` 的 521 `loc` 改为 `src/web/main.js:62`；`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 的 G-CAND-542 同步为 `src/web/main.js:62`。

**绿态证据**：`node tools/export-contract.mjs --seqs 5,8,80,111,112,128,456,461,463,464,515,521,532,533` → `SNAPSHOT modules=509 seq=311/14 missing=0 state=29`；`main.js` 实际 `const theme = await loadTheme()` 在 `:62`、`vuetify: createVuetify(theme)` 在 `:98`。

## 二、账目与快照同步

- `artifacts/B05/fill.json`：seq 5、461、463、464、521 的 `loc`/`ev` 更新；`artifacts/B05/rule-table.md` 再生。
- `artifacts/B06/fill.json`：seq 80 的 `loc`/`plan`/`ev` 更新；`artifacts/B06/rule-table.md` 再生。
- `artifacts/B10/fill.json`：seq 532 的 `loc`/`plan`/`ev` 更新；`artifacts/B10/rule-table.md` 再生。
- `artifacts/B11/fill.json`：seq 8 的 `ev` 更新；`artifacts/B11/rule-table.md` 再生。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`：G-CAND-05/08/86/482/484/485/542/553 八行同步；UTF-8 BOM 与 CRLF 保留，仍为 557 行（表头 + 555 数据行 + 末尾空行）。
- `artifacts/closing-31/rem-r1-contract-snapshot.json`：归属快照 `missing=0`。
- `artifacts/B05/m5/build/contract-snapshot.json`：按当前代码再生（不再含 `decodableBytes`/`resizeCover` 导出，新增 `probeJxlDecoder`/`decodeImage`）；其默认核对集 124/125 无对应用例，属工具默认探测集，与本轮 14 seq 无关。

批次分布（`export-batch-table`）：

- B05：已实现 118 / 不涉及 2 / 待依赖 25 / 未实现 8
- B06：已实现 75 / 待依赖 1
- B10：已实现 19
- B11：已实现 15 / 待依赖 1

## 三、验证记录

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 定向（532/适配器/封面回归） | `node --test --test-concurrency=1 tests/integration/settings/532-thumb-sample.test.mjs tests/integration/platform/adapters.test.js tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs` | `tests 26 / pass 26 / fail 0` |
| 定向（F-01/F-05/F-06） | `node --test --test-concurrency=1 tests/integration/artist-panel/461-verified-home-link.test.mjs tests/unit/b05/461-source-button-states.test.mjs tests/unit/b05/463-source-button-active.test.mjs tests/unit/b05/464-source-button-no-persistent.test.mjs tests/unit/b05/521-theme-first-light.test.mjs` | `tests 12 / pass 12 / fail 0` |
| 封面全回归 | `node --test --test-concurrency=1`（`tests/integration/cover` + `tests/unit/cover` 全部文件 + closing29/b12/import 关联用例） | `tests 43 / pass 43 / fail 0` |
| JXL 全链 | `node --test --test-concurrency=1 tests/integration/image/80-static-jxl-chain.test.js tests/integration/image/80-static-formats-chain.test.js` | `tests 10 / pass 10 / fail 0` |
| JXL 预检 | `node tools/check-jxl-decoder.mjs` | `JXL_DECODER_READY command=ffmpeg bytes=67`，exit 0 |
| 全仓串行 | `node --test --test-concurrency=1` | `tests 3003 / pass 3002 / fail 0 / skipped 1`，exit 0（日志 `artifacts/closing-31/rem-r1-full-test.log`） |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File`（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`） | `CODE_COUNT=0` |
| 规则账 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次表 | `node tools/verify-batch-table.mjs B05/B06/B10/B11` | 四次末行均 `PASS BATCH-TABLE` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2088` |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件 / G 536 |

## 四、最高要求第 2—5 项逐条表态

**2. 模块化（四子条 + 20 KB）**

- 依赖接口不依赖实现：新增/改动只经既有导出面——封面消费 `adapters.fetchPosts` 的 `previewUrl/sampleUrl`、前端消费 `cover-api` 的 `fetchCoverBlob`/`createCoverScheduler`、面板消费 `verifiedHomepageUrl`；未深引用对方内部路径或字段。
- 单一职责：主页证据归 `identity`，封面选源/缩放归 `cover/fetcher`，缓存身份归 `cover/cache`，HTTP 校验归 `cover/routes`，偏好归 `web/waterfall`，JXL 能力与字节转换归 `image/jxl-decoder`，嗅探/解码归 `image/format`。逐项回答「移走该问题，哪些输出一起失效」：移走 variant，thumb/sample 缓存与排程一起失效；移走 homepage_link，面板 href 一起失效；移走 JXL 适配，JXL 封面/相似度/高清一起失效。未出现「还…还…顺手…」的混合职责。
- 组合优先于继承：本批未新增任何 `extends`；新增能力均以函数/参数注入与既有组合根装配。
- 状态纪律：未新增全局/模块级可变状态；`COMMAND` 为启动时只读常量，`coverId`/`keyOf`/`variantValue` 为纯函数；未新增 `@state-holder` 持有者。
- 单文件上限：`CODE_COUNT=0`，`src/server/main.js` 为 19,728 B。

**3. 禁止补丁套补丁**

- 主页：`homepage_link` 是唯一已核实主页表示，`verifiedHomepageUrl` 是唯一读取点；未新增第二套模板拼装或兼容层。
- 封面：`variant` 是唯一资源选择参数，`coverId`/`keyOf` 是唯一缓存身份，`variantValue` 是唯一 HTTP 校验；未保留旧「同一封面缩放派生」旁路。
- JXL：`decodeImage/prepareInput` 是唯一解码编排，`jxlAsPng` 是唯一错误映射；删除了整改前的 `decodableBytes` 双入口，未用后置迁移修补。
- 主题：`tokens.json` 的 `accountButtons.active` 是唯一下发源，组件只接线，未在组件内写死色值。

**4. 禁止给不存在的东西加判定、校验**

- 新增导出均有生产调用方：`probeJxlDecoder`（`main.js`、预检工具）、`decodeImage`（封面、相似度）、`decodeJxlToPng`（`format.js`）、`verifiedHomepageUrl`（`query.js`）。
- 整改中删除无生产调用方的 `decodableBytes` 导出，并把仅本文件使用的 `resizeCover` 收为私有；未保留不可达分支或「以后可能」回退。
- 未对上层已保证的不变量重复校验：`variantValue` 只在 HTTP 边界校验一次，缓存/生成器不再重复判合法值；`RestoreCard` 无 variant 的既有语义保持，未新增第二套可用性判定。

**5. 必须留下良好的修改空间**

- 新增显示资源只增加 `variant` 一个参数，贯穿既有 `routes → generator → cache → fetcher` 边界；后续增加档位不需改 UI 或领域模型。
- 主页证据只有一个字段/一种 kind，面板与按钮不再各自解释 `cross_link`。
- JXL 能力、转换、错误分类集中在 `jxl-decoder.js` + `format.js` 两处单一入口；更换解码器或调整错误语义只动一处。
- 同一事实未多处表示：463/464/521 各自独立用例文件，461 用例只保留 hover；`fill.json`、`rule-table.md`、矩阵、快照由同一来源再生。

## 五、遗留与说明

- 按派单要求未执行 `git commit` / `git push`。
- 未运行 Playwright e2e（派单要求的门禁为定向单测/集成、全仓 `node --test`、体积与四校验器）；e2e 断言未改动。
- 原始审核报告 `artifacts/closing-31/review.md` 保持原样，未改写审核结论。
