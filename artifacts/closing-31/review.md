# CLOSING-31 独立审核 r1

审核对象为当前工作树相对 `HEAD` 的 CLOSING-31 候选，覆盖 B05 9 条、B06 1 条、B10 3 条、B11 1 条。审核依据为 `AGENTS.md` 最高要求五项、`REVIEW.md` 和现行规则原件。

## 一、独立门禁

- `node --test --test-concurrency=1` 独立串行跑完，退出码 `0`。终端筛选使用 TAP 格式，未保留本次 spec reporter 的计数摘要。执行席的 `full-test-2.log` 记录 2995 项、2994 通过、0 失败、1 跳过。独立定向用例数见第三节。
- 单文件体积 `CODE_COUNT=0`，最大代码文件 `tests/integration/waterfall/view.test.js` 为 19,926 B。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。
- `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B05/B06/B10/B11` 分别运行，四次末行均为对应的 `PASS BATCH-TABLE`。
- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=2082`。

- 离线原件校验 `PASS_PACKAGE_CHECKS_ONLY`，包内 102 文件，G 行 536，ZIP 字节比对通过。

## 二、逐项核对与问题池

### 主页链接与保留义务（seq 5、8、461、463、464）

**F-01｜有效主页证据在识别与面板之间丢失（REVIEW §1.1、§1.2，最高要求 1、5）。** `src/server/identity/input-resolve.js:186` 的 UID 识别先核实 Pixiv 返回同一账号，再于 `:195` 将 `https://www.pixiv.net/users/12345` 记为 `cross_link`。`src/server/identity/account-homepage.js:8` 只接收 `homepage_link`，故 `src/server/artist-panel/query.js:58` 返回 `null`，`src/web/artist-panel/SourceButtons.vue:22` 移除 `href`。独立用内存 SQLite 经 `createIdentifyRoutes()[0].handler({body:{uid:'12345',createArtist:true}})`，以 `fetchUser` 返回同一 UID 模拟源站边界，再经 `listArtistPanel` 实测。结果为 `strength=strong, queued=false, storedEvidence=[{kind:'cross_link',url:'https://www.pixiv.net/users/12345'}]`、`PANEL [{accountUid:'12345',homepageUrl:null}]`。`tests/integration/artist-panel/461-verified-home-link.test.mjs:15` 直接播种 `homepage_link`，漏过实际的识别写入段。应在已有身份核对路径保留主页证据语义，并从正常识别贯通面板及用户点击。按同类排查产生证据的 UID、主页输入、反链发现和候选确认路径，无可靠证据的 Y/D 地址仍按已裁定边界处理。

- **5 / G-CAND-05**：单图下载和作品/标签外链保留模块，真实备份用例另验独立的备份义务。多图 URL 用例 `tests/unit/waterfall/5-no-multi-url-export.test.mjs:11` 仅扫描四个文件的预选词，无法证明真实 UI 或路由没有该能力。正向主页义务存在 F-01，整行不能判已实现。
- **8 / G-CAND-08**：`tests/unit/b11/8-no-popular-pool.test.mjs:9` 扫查热门/池路由与适配器，并维持 S04 既有页签。`:35` 的新增守卫读取文件和 `href` 表达式。面板正向链接仍受 F-01 阻断。
- **461 / G-CAND-482**：`SourceButtons.vue` 中普通态的 `:hover` 只改背景，异常态由类别与 `buttonStyle` 优先，主页保留段受 F-01 阻断。
- **463 / G-CAND-484**：普通态 `:active` 只改背景，无新业务动作，主页保留段受 F-01 阻断。见本节后续色值核验。
- **464 / G-CAND-485**：按钮无持续选择字段，故障或身份待确认继续由实际健康数据驱动，主页保留段受 F-01 阻断。

### 通用显示偏好（seq 532 / G-CAND-553）

**F-02｜样本图开关只切换同一封面缓存的像素尺寸（REVIEW §1.1，最高要求 1）。** 冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:9739` 起显式选择 `previewUrl` 或 `sampleUrl`，本批设置文案也承诺使用 `sample_url`。真实应用从 `WaterfallCard.vue:151` 经 `cover-api.js:4–10` 发请求。`cover/generator.js:228–249` 先以同一作品/页键读或生成同一封面，再于 `:17–24` 选择派生 320px WebP 或返回原缓存。`cover/fetcher.js:143–150,152–170` 的样本 URL 选择与偏好无关。`532-thumb-sample.test.mjs` 分别用替身生成器观察参数、直接调用 `resizeCover` 观察两个尺寸、扫描前端模板，三段均不会测到样本资源选择。现候选实现了缩放变体，原件所定义的资源切换义务未闭合。

独立取证使用真实 `createCoverRoutes → createCoverGenerator → createCoverFetcher`，回环源分别提供 `/preview` 红图、`/sample` 蓝图和 `/original` 绿图，两个独立作品使用空缓存。实际输出为 `thumb 200 320 160 [0,0,255] ["/sample","/original"]` 和 `sample 200 800 400 [0,0,255] ["/sample","/original"]`。两个档位均未读取 `/preview`。需在合法的来源选择与缓存契约中区分这两种显示资源，并用不同内容的夹具覆盖同一列表的混合来源及前端实际切换。

### 静态格式（seq 80 / G-CAND-86）

**F-03｜必需的 JXL 解码能力未随项目运行环境交付（REVIEW §1.1，最高要求 1）。** `src/server/image/jxl-decoder.js:6,24–26` 默认从 `PATH` 启动 `ffmpeg`，现有 `package.json:15–24` 和启动装配没有声明、供应或验证该可执行程序及其 JXL 能力。`src/server/image/format.js:394–398` 遇到 stock sharp 未提供 JXL 的情况完全依赖它。独立以同一个静态 1700×770 JXL 样本验证：本机 `sharp.format.jxl?.input?.buffer` 为 `false`，现有 FFmpeg 可令 `decodeProbe` 返回 `image/jxl, 1700×770`，Chrome 158 也能解码高清 Blob。把独立 Node 子进程 `Path` 限为 Windows `System32`，同样输入返回 `decoder_unavailable image/jxl`，退出 1。`tests/integration/image/80-static-jxl-chain.test.js:81–85` 在缺少 FFmpeg/libjxl 时跳过整条全链。JXL 在本机已配置环境有正向证据，项目交付仍缺一条可复现的运行依赖链。

`tests/integration/image/80-static-formats-chain.test.js` 和 `80-static-jxl-chain.test.js` 本机共 8/8 通过，覆盖静态多格式原字节、扩展名、预览、封面、相似度及动图排除。`cover/fetcher.js:113,132,246–247` 的同一 JXL 封面先经 `decodeProbe`、再经 `decodableBytes`，在没有原生解码器时重复执行转换。`format.js:360–366,388–398` 也分别编排了格式分类及解码能力判定。修正运行依赖时应核对统一入口如何在本次取图中复用解码结果。

### 页码与逻辑分页（seq 111、112）

- **111 / G-CAND-118**：`PageInput.vue:4–31,105–118` 保留真正的可编辑输入，`page-navigation.js` 消费当前视图跳页意图。独立 Chrome 使用当前源码的内存构建和真实临时库，键入 `2` 后 Enter，页面从第一段跳至第二段，现有筛选保持。`111-page-input.test.mjs` 4/4 覆盖非法值、超界、迟到响应和空视图。
- **112 / G-CAND-119**：`paging.js:6–20` 对已过滤序列连续切段，`snapshot.js:24–95` 按当前视图版本返回页码和作品。`112-logical-paging.test.mjs` 4/4，`tests/integration/waterfall/view.test.js:121` 有筛后全链断言。上述 Chrome 测得第一页 40、第二页 40、交集 0，筛选相同。冻结视图与服务器逻辑分页可取证。

### 主题恢复与顶栏（seq 128、521、456）

- **128 / G-CAND-135**：`theme-state.js:17–45` 回读同一偏好键，`main.js:62` 在装配前取得模式。独立 Chrome 从 `theme--light` 手动切换，等待真实 `/api/ui-prefs/waterfall_theme` 存成 `dark`，重载恢复 `theme--dark`。重载后的 F13 提醒面 `rgb(18,18,18)`，补上原有 F13 依赖证据。亮色保存、无效/缺失记录以 `tests/unit/b05/128-theme-restart.test.mjs` 与 `tests/unit/web/theme-state.test.js` 复核。可确认现行主题恢复路径。
- **521 / G-CAND-542**：同一 Chrome 执行初次亮色与保留暗色恢复，顶栏选择器命中 1 项。暗色恢复后下载弹层 `rgb(33,33,33)`，扩展数据管理位于 `.theme--dark` 下且背景 `rgb(18,18,18)`。已有浏览器测试报错的选择器和单测本身都无法证明这些后续界面。独立运行补了证据，候选账目仍有 F-06 的归属和锚点问题。
- **456 / G-CAND-477**：`topbar-model.js:8–9` 中下载与 S04 相邻。独立 Chrome 实测两按钮分别打开下载弹层并保持当前页面、进入 `#/dashboard`，中间没有第三个按钮。当前右侧六项、左侧 `≡` 独立承载画师入口与 R-13 后的现役界面一致。G477 的相邻义务通过。右侧计数与 G479 既有文字之间的效力解释不由本行新增测试裁定，六项计数无需充当相邻义务的通过条件。

### 扩展设置（seq 515、533）

- **515 / G-CAND-536**：`SourcePrioritySection.vue:63–80,168–201` 管理三组草稿、取消及保存状态，`ExtensionOverlay.vue:61–90` 消费真实离开判定，`tests/integration/settings/515-save-takes-effect.test.mjs:13` 在真实应用验证保存事务与失败不生效。新增单测 `tests/unit/b10/515-leave-guard.test.mjs:76–87` 手动赋 `vm.pending = null`，不能单独证明生产父子联动。独立 Chrome 用当前源码和真实优先级服务依次按 `ArrowUp` 调整，点另一标签产生提醒，再分别点击「取消更改」「保存更改」，两次均得到 `pending 0, prioritySelected true`，后续点击能真正切到平台账号标签。这条浏览器证据补足上一轮超时路径。
- **533 / G-CAND-554**：`ExtensionOverlay.vue:11–33,82–94` 只切换顶部一级可见分区，真实草稿保护由同一请求离开函数承担。独立 Chrome 得到三个标签 `平台账号管理 → 来源优先级 → 数据管理`。草稿分支先见提示，取消或保存后仍在原分区，再点击才切换。`tests/unit/b10/533-extension-tabs.test.mjs` 的三个单测另覆盖分发和键盘焦点。可确认此项现行行为。

### 其余可复现阻断

**F-04｜JXL 已有解码器但坏字节被包装成高清成功（seq 80，REVIEW §1.1、§1.2，最高要求 1、3）。** `src/server/image/jxl-decoder.js:48–52` 对子进程非零退出返回解码器不可用。`format.js:341–346,394–398` 丢掉错误细类。`preview/hd.js:57–71` 将 `DECODER_UNAVAILABLE` 解释成可返回未缓存原字节，实际 `preview/routes.js:51` 发 HTTP 200。以 FFmpeg 产出的同一个 1700×770 静态 JXL 为正例，完整图 `decodeProbe` 成功。仅保留其前 32 字节，经本地原图 `createHdFetcher(...).fetchPreview({workId:1})` 实测 `TRUNCATED 32 decoder_unavailable` 和 `HD true image/jxl 32 false undefined`，随后把同样两个输入接到真实本地 HTTP 路由，`GET /api/preview/hd/1` 得 `COMPLETE 200 image/jxl 477`，`GET /api/preview/hd/2` 得 `TRUNCATED 200 image/jxl 32`。有解码器时截断图也走了成功路径。能力缺失和无效图像需要可区分的契约，并覆盖已有 FFmpeg、实际坏字节的场景。

**F-05｜深色普通按钮的按下背景比悬停更亮（seq 463，REVIEW §1.1，最高要求 1）。** G-CAND-484 要求按住期间在悬停背景上再加深一档。`tokens.json:93–100` 的深色 hover `#303030` 和 active `#3C3C3C` 经 `SourceButtons.vue:140–141,293–298` 生效。在深色重启后打开真实画师侧栏，用已核实 Pixiv 主页按钮先 hover 再按住，Chrome `getComputedStyle` 得 `rgb(48,48,48)` → `rgb(60,60,60)`。`tests/unit/b05/461-source-button-states.test.mjs` 对深色分支用 `luminance(pressed.dark) > luminance(hover.dark)`，将变亮当成变深。需用明暗两态各自运行的实际状态证据固定此规则。

**F-06｜三个 seq 缺少机读用例归属，521 的账目入口偏移（REVIEW §1.1，最高要求 1）。** 按 14 个本批 seq 重跑归属生成器，结果 `missing seq: 463,464,521`。463、464 的项目证据集中在 `tests/unit/b05/461-source-button-states.test.mjs`，521 在 `tests/unit/web/theme-state.test.js` 和 `tests/e2e/shell/theme.spec.js`，均无各自的 seq 文件名前缀。矩阵第 522 行仍指 `src/web/main.js:43`，启动回读实际在 `:62`。项目以用例文件名机读 seq 归属，应补齐独立索引并更正已实现证据锚点。

## 三、红绿、归属与账目核对

- 候选 `HEAD=52c76def03e804217575200a8f53b1025c9f8023`。审核指纹取变更的 `src/`、`tests/`、指定批次账目、矩阵及快照，排除既有截图，含未跟踪的产品与测试。按排序后的 41 个「相对路径＋逐文件 SHA-256」计算得 `a3119d2f9203530a7b2a6a0ed5f7373f91aa2c94acbf5f7151efed7ae759770a`。
- 独立红队列使用 Node 同步 ESM 加载钩子从 `git show HEAD:<路径>` 读取被改动的生产模块，并使 HEAD 中不存在的模块按缺失处理，保留候选用例。`461-verified-home-link` 因缺少 `identity/account-homepage.js` 红，`80-static-jxl-chain` 因 `decoder_unavailable_image/jxl` 红，`532-thumb-sample` 因缺少 `resizeCover` 红。对照队列共 9 条，6 通过、3 失败，其中 456 的两条、515 离开保护的四条在同一 HEAD 即通过。执行报告提到的矩阵 `未实现` 是记账状态，不能作为功能失败证据。
- 独立定向串行 53 条通过、0 失败，包含上述新用例、既有静态格式、事务、管理备份和偏好回归。另在 Chrome 158 用当前源码的 Vite 内存构建、回环服务和临时库运行实际用户操作，结果已列在各条证据下。
- 使用现有 `tools/export-contract.mjs` 的 `--seqs 5,8,80,111,112,128,456,461,463,464,515,521,532,533` 独立生成 `SNAPSHOT modules=509 seq=308/14 missing=3 state=29`。按只允许写本报告的授权，在内存截取生成器的快照输出。施工快照的 `124,125` 来自工具默认核对集，不是本轮 14 条的结果。
- 对照原件 `G_CURRENT_EFFECTIVE_CLEAN.json` 的 14 个 G-CAND 条目与工作副本。CSV 555 条，UTF-8 BOM、CRLF 和其余 541 条保持。四批 `fill.json` 与再生表只修改本批对应的 9/1/3/1 条，清掉对应 `depends`，均填写 `已实现`。四批账面分布分别为 B05 118/2/25/8（已实现、不涉及、待依赖、未实现）、B06 75/0/1/0、B10 19/0/0/0、B11 15/0/1/0。结构同步成立，F-01 至 F-06 所涉义务的全体已实现结论缺少依据。

## 四、最高要求判定

1. **功能完整**。未通过。F-01 至 F-06 覆盖真实链接、样本图来源、JXL 可运行链与失败语义、暗色按下、证据归属。项目账目的这几行不能依据现候选确认终态。
2. **模块化**。新增的主页证据读取和 JXL 字节转换各只有对应的生产公开调用方，覆盖主调用边，无新增 `extends` 或模块级可变持有者，单文件体积通过。既有 `theme-state.js:9–10` 的 `mode/target` 不在 `@state-holder` 快照中，应由存量状态账核对。JXL 入口职责重叠见下项。
3. **禁止补丁套补丁**。未通过。JXL 新增分支在 `decodeProbe`、`decodeFileProbe` 与 `decodableBytes` 各编排一遍格式和能力判断，封面路径对同一输入重复转换。F-04 的失败语义已在真实消费端复现。
4. **禁止无调用方与重复判定**。新增导出均有生产消费方。`verifiedHomepageUrl` 由 `query.js` 调用，`decodeJxlToPng` 由 `format.js` 调用，`decodableBytes` 由封面和相似度调用，`resizeCover` 由封面定型和生成器调用。格式事实在消费路径上被重复判断，涉及同一输入的两次解码，见 seq 80。
5. **修改空间**。未通过。确证过的主页 URL 仍按不止一种证据表示，面板契约因此漏掉 UID 的正常链路。JXL 转换与分类的编排同时散在缓冲、文件、封面消费路径，改变能力或错误分类会牵动多处。

CLOSING31_AUDIT_R1: FAIL
