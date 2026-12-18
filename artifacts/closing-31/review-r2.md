# CLOSING-31 独立审核 r2

审核范围为 r1 的 F-01 至 F-06、`rem-r1.md` 所述整改差异及直接消费方。依据为现行规则原件、`AGENTS.md` 项目最高要求和 `REVIEW.md`。

## 候选与门禁

- 候选基座 `52c76def03e804217575200a8f53b1025c9f8023`。收录相对 HEAD 改动的 B05/B06/B10/B11 代码和账目、矩阵、相关未跟踪源码与测试、JXL 依赖材料、r1 审核和整改报告及快照。排除截图与运行日志。按排序后的路径和单文件 SHA-256 生成 59 文件清单，清单 SHA-256 为 `b2f2f0c967d8ff96e674421e8904751c56e454adf096163f9f63ebf3e393e07b`。
- 独立运行 `node --test --test-concurrency=1` 至结束，实际输出 `FULL_EXIT=0`。本次终端筛选只匹配 TAP 摘要，默认报告器的总数和跳过数未保留。以下定向测试均另取实际计数。
- 代码后缀体积检查 `CODE_COUNT=0`，最大文件 `tests/integration/waterfall/view.test.js` 为 19,926 B。`verify-batch-plan.mjs` 输出 `PASS V1–V7`，`verify-schedule.mjs` 输出 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`verify-batch-table.mjs` 对 B05、B06、B10、B11 分别输出 `PASS BATCH-TABLE <批次>`，`verify-readers.mjs` 输出 `PASS ZERO-READER keys=2088`。上述七次校验退出码均为 0。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 输出 `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G 行，ZIP 比对完成。
- 对 F-01 至 F-06 涉及的主页、来源按钮、主题、样本图和静态图片用例，独立串行运行 8 个测试文件，`26 tests / 26 pass / 0 fail / 0 skipped`。
- 对 seq 5/8 的守卫、762 管理导出、503 缓存只读及 750 画师重开恢复，独立串行运行 5 个测试文件，`10 tests / 10 pass / 0 fail / 0 skipped`。补回清单的新反例见 F-07。
- 对 P 站原比例封面、Y 站原图超时、适配器、画师链接发现和绑定，独立串行运行 5 个测试文件，`46 tests / 46 pass / 0 fail / 0 skipped`。

## F-01 至 F-06 复核

### F-01｜新建 UID 绑定已恢复主页，现行 R275 已存绑定仍缺链

**FAIL，已核实主页语义在持久化与面板之间丢失（seq 5、8、461、463、464，REVIEW §1.1、§1.2）。** 新写入链路已修。`src/server/identity/input-resolve.js:185–202` 在 `confirmPixivUser` 核对同一 UID 后写入 `homepage_link`，`src/server/artist-panel/query.js:58` 给面板返回真实 `homepageUrl`。当候选读取当前分支已有的绑定证据时，`src/server/identity/account-homepage.js:5–14` 仍只读取新 kind，`src/web/artist-panel/SourceButtons.vue:22–24` 因此移除原站链接。

用同一 `createIdentifyRoutes` 及同一来源响应在两份内存 SQLite 各创建一个账号，分别加载 `git show HEAD:src/server/identity/input-resolve.js` 和候选的该模块作为写入端，两组均由候选的 `listArtistPanel` 读取。已提交 R275 写入端输出 `uid=12345, kind=cross_link, url=https://www.pixiv.net/users/12345, homepageUrl=null`，候选写入端输出 `uid=12345, kind=homepage_link, url=https://www.pixiv.net/users/12345, homepageUrl=https://www.pixiv.net/users/12345`。两条都是实际核对同一 Pixiv UID 后由项目写入，候选测试只覆盖新写入。整改须保留这类已核实的现行 R275 证据语义，同时区分真实作品回链与没有主页证据的账号。

新建绑定经真实面板接口、同一 `SourceButtons` 组件到浏览器点击也通过。点击松手后的新标签 URL 为 `https://www.pixiv.net/users/12345`，该导航由本地夹具拦截供验证。

### F-02｜真实显示资源已拆开，补回清单回归（F-07）

原显示资源问题关闭。同一瀑布流偏好已能选择 Y、D 的 `previewUrl` 与 `sampleUrl`，取图及缓存身份分别由 `src/server/cover/fetcher.js:144–152,175–182`、`src/server/cover/cache.js:15–18` 承载。Chrome 以候选源码内存构建、真实偏好和封面服务、混合 Y/D 列表运行。从设置抽屉保存开关，偏好 PUT 返回 200，无需刷新。卡片像素实测 Y 由红转蓝、D 由品红转黄，对应回环源先命中两个 `/preview`、再命中两个 `/sample`，各自原图请求只作验图。

**F-07 FAIL，封面变体拆分使现有缓存消费者漏读（seq 532 的直接回归，影响 seq 503 / G-CAND-524，REVIEW §1.1、§1.2）。** G-CAND-524 要求手动补回卡片显示已有可信缓存。默认瀑布流在 `src/web/waterfall/WaterfallCard.vue:151`、`src/web/waterfall/cover-api.js:4–10` 生成 `thumb`。`src/server/http/routes.js:260–266` 的补回清单投影仍以原参数调用 `cache.has(workId, pageKey)`，`src/web/restore/RestoreCard.vue:7–15` 因此显示「无可用缩略图」。即使请求图片，`RestoreCard.vue:42–45` 的 `/api/cover/1?localOnly=1` 也被 `src/server/cover/routes.js:22–30,44–47` 固定为 `sample`。以空临时缓存、真实 `createCoverRoutes`、`createCoverGenerator`、`createCoverCache` 和真实 PNG 验证：`GET /api/cover/1?variant=thumb` → 200，随即 `cache.has` 得 `thumb=true sample=false`。补回卡原 URL 返回 404，显式带 `localOnly=1&variant=thumb` 返回 200，另生成 `sample` 后补回卡原 URL 才返回 200。既有 `503-cached-thumbnail-only.test.js` 覆盖默认键，未覆盖当前瀑布流默认写入的 `thumb`。应同类核对所有只读缓存的消费者，保留零远程取图约束。

### F-03｜JXL 运行依赖仍未贯穿桌面启动入口

**FAIL，运行依赖契约（seq 80 / G-CAND-86，REVIEW §1.1、§1.2）。** `node tools/check-jxl-decoder.mjs` 在本机以完整夹具解码后输出 `JXL_DECODER_READY command=ffmpeg bytes=67`。将子进程 PATH 限于 Windows System32 并移除 `R275_JXL_DECODER`，同一命令输出 `JXL_DECODER_UNAVAILABLE command=ffmpeg reason=ENOENT`，退出 1。`package.json:12` 已把真实解码预检放到 `npm start` 前。

正常桌面入口 `启动R275.bat:40,60–77` 直接启动 `node src/server/main.js`，收到服务地址、确认首页 HTTP 200 后打开页面。`src/server/main.js:69–73` 只列能力并打印错误，`:58–64` 仍向桌面启动器发送就绪地址。独立用同一 `node src/server/main.js` 子进程参数、Windows System32 PATH、空临时库和回环基址重跑，实际输出 `DESKTOP_ENTRY_DECODER_MISSING ready=true health=200 reported=JXL_DECODER_UNAVAILABLE command=ffmpeg reason=ENOENT`。这条桌面路径仍可在 JXL 不可用时进入正常态。两入口也没有共用真实解码的准入结果。应通过用户实际使用的启动入口验证缺失与可用两种环境，并按同一结果决定是否进入支持 JXL 的正常运行态。

另实测交付说明 `docs/jxl-runtime.md:9–10` 的 `R275_JXL_DECODER` 配置。在 System32 PATH 下把该变量指向本机 FFmpeg 的绝对路径，预检仍 `JXL_DECODER_READY`、退出 0。同一环境运行 `node --test --test-concurrency=1 tests/integration/image/80-static-jxl-chain.test.js`，三例全失败。该文件 `:33–34,54,76` 两条正例固定从 PATH 找编码器，`:206–212` 的缺失用例则继承显式解码器地址，实测 `expected: false / actual: true`。文档支持的有效配置因此无法通过交付用例。

### F-04｜有解码器时坏字节的 HTTP 语义已修，解码契约仍有重复（F-08）

原 HTTP 反例关闭。独立运行 `tests/integration/image/80-static-jxl-chain.test.js` 和 `80-static-formats-chain.test.js`，共 10 例全过。完整 JXL 经本地高清路由返回 200 和原字节，保留头部 32 字节的同图得到 `download_undecodable`，真实 HTTP 返回 `502 preview_fetch_failed`。`src/server/image/jxl-decoder.js:56–77` 区分启动错误和已运行后解码失败，`src/server/image/format.js:341–349` 映射错误，`src/server/preview/hd.js:57–71` 遵守该区分。封面和相似度正常路径已消费一次 `decodeImage` 的输出。

**F-08 FAIL，整改后留有两套图像分类判定和无法到达的重解码分支（seq 80，REVIEW §1.4，最高要求第 3、4、5 项）。** `src/server/image/format.js:358–372` 的 `prepareInput` 和 `classifySource` 各自定义动图、非图的取舍与错误映射，缓冲入口 `decodeImage:396–403` 和文件入口 `decodeFileProbe:428–440` 分别消费。文件流和缓冲可以分别装配，准入规则当前有两处。`src/server/cover/fetcher.js:104–112` 的 `probeRemoteImage` 是传给 `renderCover` 的唯一成功结果来源，成功必含 `decodeImage` 返回的 `input`。该文件 `:126–142` 先排除失败，再设 `input ?? (await decodeImage(bytes)).input`，`:144–152` 的两处直接调用均满足这个前提，进入第二次解码的分支没有可达调用。`format.js:400–403` 还把 `contentType` 同时放到结果根和 `meta`，封面、相似度及 `decodeProbe` 的全部调用方仅读 `input`、`meta`。按真实调用合并分类契约并去掉无消费的结果字段和分支。

### F-05｜普通来源按钮按下背景

**关闭。** `src/web/shell/tokens.json:93–100` 的深色按下值经 `SourceButtons.vue:293–298` 实际生效。Chrome 在真实画师侧栏分别验证明暗主题。亮色悬停 `rgb(241, 244, 248)`、按住 `rgb(228, 233, 241)`，暗色悬停 `rgb(48, 48, 48)`、按住 `rgb(38, 38, 38)`。两次按住时位置、宽高和边框宽度与悬停完全一致，松开后恢复悬停，移开后回到透明。按住期间无新标签，松开才触发真实 `href`。故障/待确认仍由 `461`、`464` 定向用例覆盖。

### F-06｜seq 用例归属和 521 锚点

**关闭。** 在内存中截取 `tools/export-contract.mjs --seqs 5,8,80,111,112,128,456,461,463,464,515,521,532,533` 的 JSON，独立输出 `SNAPSHOT modules=509 seq=311/14 missing=0 state=29`，与整改快照逐字段相同。463、464、521 分别落在 `tests/unit/b05/463-source-button-active.test.mjs`、`464-source-button-no-persistent.test.mjs`、`521-theme-first-light.test.mjs`。B05 `fill.json:370`、`rule-table.md:64` 与矩阵 `:522` 同指 `src/web/main.js:62` 的 `loadTheme()`，先于该文件 `:98` 的 `createVuetify(theme)`。

Chrome 首次访问为 `theme--light`，操作顶栏主题按钮后真实偏好 PUT 返回 200，重载恢复 `theme--dark`。矩阵可读出 555 条，四批 `fill.json` 与 `rule-table.md` 的分布通过对账校验。F-01、F-03、F-07 与 F-08 所涉的完备性仍以本轮复核结论为准。

## 最高要求综合判定

1. 功能完整未通过。F-01 的现行记录主页、F-03 的桌面启动依赖、F-07 的补回清单缓存消费仍有缺口。
2. 模块化在本轮差异中通过。账号证据投影、来源取图、缓存存取、HTTP 路由、解码适配和图像判定分别经现有公开接口接线。浏览器以外可独立验证域逻辑。新增可变队列字段沿用实例内状态，未新增模块级可变持有者或 `extends`，体积通过。
3. 禁止补丁套补丁未通过。F-08 的文件与缓冲入口重复定义图像分类取舍。
4. 禁止无调用方及不可达判断未通过。F-08 的封面重解码分支及解码结果根字段没有可达消费。
5. 修改空间未通过。F-01 的同一主页事实分为两种持久表示，F-08 的图像分类变更需同步两处。F-07 还表明缓存可用性和实际读出必须使用同一契约。

CLOSING31_AUDIT_R2: FAIL
