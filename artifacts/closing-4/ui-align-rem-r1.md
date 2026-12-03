# CLOSING-4 · UI 原版视觉对齐整改 r1

## 候选与范围

- 基线 HEAD `9f79dd0`；本单只处理 `ui-align-review.md` 的 F-01～F-04 与 R-16，未提交 git。
- 允许写目录：`artifacts/closing-4/ui-align-rem-r1.md`、`src/server/platform/`、`src/server/waterfall/`、`src/web/waterfall/`、`tests/`。`src/web/shell/tokens.json` 的 `waterfall.*` 是 R-16 角标与标签类型配色的唯一视觉常量源，本单在该既有块内补 `statusText`、`tagTypeCopyright*`、`tagTypeCharacter*`；不新增第二份色值表。
- 冻结原件视觉基线：`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` 第 66 行 `customStyle`、第 7351–7385 行 `tagInfoMap`。

## 阻断与 R-16

### F-01 · Y 站标签类型配色

- 生产链：`src/server/platform/adapters/yandere.js:23` `tagFactsOf` 统一解析字符串/名字数组/名字→类型对象；`:69-70` 请求固定带 `api_version=2&include_tags=1`；`:76-95` 兼容 `{posts,tags}` 与旧数组，并把 `tags` 与 `tagTypes` 同时出料。
- 落库：`src/server/platform/works/metadata.js:41` `parseTags` 兼容存量字符串数组，`:55` `tagFactsOf` 一次读取同列，`:73` `applyVisit` 与 `:101` `applyTagsFromVisit` 写入 `{tags,types}`；`src/server/platform/works/record-fetcher.js:91` 透传 `tagTypes`。
- 出料：`src/server/waterfall/repository.js:88` 经 `metadataRepo.tagFactsOf(workId)` 同时取标签与类型；`src/web/waterfall/PreviewToolbar.vue:68` 渲染 `tag_type_*`，`:89` 按原件 `circle→artist→copyright→character→general` 排序，`:139` 缺类型按 `general`，`:251-261` 三类颜色取 `tokens.waterfall.*`。
- 可运行证据：`tests/e2e/waterfall/r13-visual-alignment.spec.js:80`「24 R-13 detail shows source, time, artist and vertical tags around the image」经真实适配器→`fetchAccountRecords`→`admitSourceRecord`→库→repository→详情，断言四类标签颜色不同：`touhou` copyright `rgb(249,213,255)`、`hakurei_reimu` character `rgb(196,255,199)`、`artist_a` artist `rgb(255,220,176)`、`scenery` general `rgb(194,231,255)`；系统 Chrome 实跑 PASS。
- 单元/集成：`tests/integration/platform/adapters.test.js`「R-13 Y include_tags：{posts,tags} 正文给出真实标签分类，名字数组与类型表同时出料」；`tests/unit/platform/works-metadata.test.js`「R-13 标签分类：同列存取名字与类型，无分类事实返回空对象」。

### F-02 · 存在作品页的 Y 卡片悬停打开入口

- `src/web/waterfall/CardActions.vue:3,43-44` 的 `hasSource` 改判 `postPageHref(card)`（平台作品页），不再依赖 `sourceWorkHref`（`origin_url` 内容回链）；`src/web/waterfall/WaterfallCard.vue:112-114` `openExternal` 调 `openPostPage`；`src/web/waterfall/external-links.js:30` `postPageHref`、`:51` `openPostPage` 仍是外链唯一实现。右键「打开原站页面」仍走 `openSourceWork`，两类事实分离。
- 可运行证据：`tests/e2e/waterfall/r13-visual-alignment.spec.js:142`「24 R-13 opens Y 4100 in a new tab without a content backlink」：`origin_url=NULL` 的 Y 4100 卡片悬停出现「新建标签打开」，点击打开 `https://yande.re/post/show/4100`，`window.opener === null`；系统 Chrome PASS。

### F-03 · 封面旋转图标前景适应（D019-1）

- `src/web/waterfall/foreground-color.js:19` 恢复 `adaptiveForeground`（相对亮度阈值 0.5，支持 hex 与 `{r,g,b}`）；`src/web/waterfall/WaterfallCard.vue:21,116-133` 封面 `@load` 后用 1×1 canvas 取平均色，亮底取 `tokens.waterfall.actionButtonText`（`#001d35`）、暗底取 `tokens.waterfall.maskTextColor`（`#fff`），经 `:foreground` 传给 `src/web/waterfall/CardActions.vue:13,37` 的旋转按钮。
- 遮罩对齐原件 `:66`：`src/web/waterfall/CardActions.vue:64-65` `background: var(--wf-mask)`（`rgba(0,0,0,.4)`）＋`backdrop-filter: blur(10px)`，去掉原线性渐变。
- 可运行证据：`tests/e2e/waterfall/rotate-download.spec.js:47`「REQ-D019-1 断言7：全白与全黑封面使用不同旋转图标前景及原件遮罩」注入 80×60 全白/全黑 PNG，断言白底 `rgb(0,29,53)`、黑底 `rgb(255,255,255)`，动作条 `background-color: rgba(0,0,0,0.4)`、`backdrop-filter: blur(10px)`；系统 Chrome PASS。单元：`tests/unit/waterfall/req-d019-1-foreground.test.js` 两条（hex 与像素平均色）。

### F-04 · 报告 seq 证据修正

- **seq 38 = G-CAND-43**（保留定位，禁止复制本地路径/来源 URL）：`tests/e2e/waterfall/waterfall.spec.js:169`「32 无来源URL复制」、`:187`「38 无路径复制」、`:202`「24 卡片定位动作直达既有 reveal 端点」；多页定位 `tests/e2e/waterfall/24-paging.spec.js:129`「24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）」。页码输入属 **seq 117**，见 `tests/e2e/shell/38-page-input.spec.js:183` 等，不是 seq 38。
- **seq 672 = GM-250**：`tests/e2e/waterfall/1068-keep-position.spec.js:27`「1068 普通后台刷新保位：内容变化跨页后仍回到当前作品」；`tests/e2e/waterfall/688-completion-rescroll.spec.js:34,86`「整轮完成一律回顶」（GM-319/RUN-02）；`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14,131,136,140`「手动勾选重建瀑布流并回顶」。
- 工作副本 `G_需求到新实现_验收矩阵.csv` 第 25/39 行（G-CAND-29/43）仍指向已移除的封面定位按钮，且状态为「未实现」；按审核意见回填留给获准席位，本单不改矩阵。

### R-16 · 下载状态角标与相似度分组数字

- 任务态读面：`src/server/download/card-states.js:10` `statesOf` 只读 `download_task`/`download_deferred`，按任务 id 递增「后建覆盖先前」，`completed/aborted` 清除旧角标；`src/server/download/read-model.js:21`、`src/server/download/domain.js:158` 导出 `cardStatesOf`；`src/server/http/routes.js:199` 注入 `cardStates`；`src/server/waterfall/routes.js:92,105` 在 `/api/waterfall/download-states` 每条补 `taskState`。
- 颜色：`src/web/shell/tokens.json:109-112` `statusSuccess #4CAF50`、`statusFailure #FF5252`、`statusPending #FB8C00`、`statusText #FFFFFF`；`src/web/waterfall/WaterfallMasonry.vue:83-86` 注入 `--wf-status-*`；`src/web/waterfall/WaterfallCard.vue:284-296` 按 `data-status` 取色；`src/web/waterfall/download-badge.js:9-20` 文案 waiting→入队中、pending→排队中、running→下载中、failed→失败，本地成功仍「已下载」、删除仍「图片已删除」。
- 相似分组：`src/server/waterfall/view.js:29-46` 与 `clusterId` 同源出料 `clusterSize`；`src/web/waterfall/WaterfallCard.vue:30-31` 右上角 `cluster-badge` 只显示数字，来源位在有簇角标时下移到 `top:22px`。
- 可运行证据：`tests/e2e/waterfall/r16-status-colors.spec.js:18` 经真实 SSE 订阅→`download-states`→角标链注入任务态，断言失败红 `rgb(255,82,82)`、下载中/入队中黄 `rgb(251,140,0)`；`tests/e2e/waterfall/waterfall.spec.js:255-256` 断言成功绿 `rgb(76,175,80)` 与「已下载」；`tests/e2e/waterfall/cluster.spec.js:19` 断言簇角标文本 `['3','3','3']`、无「对照·N」、无折叠开关；单元 `tests/unit/download/r16-card-states.test.js` 5 条（后建覆盖、完成后清旧失败、waiting 让位、只读请求卡）与 `tests/unit/waterfall/r16-status-badge.test.js` 2 条。

## 验证

- 构建：`npm.cmd run build` → `BUILD_EXIT=0`，Vite 5.4.x `✓ built`，`dist/web` 更新。
- 系统 Chrome：`node node_modules/@playwright/test/cli.js test --config <no-webServer 等价配置> --project=chromium "tests/e2e/waterfall/" "tests/e2e/shell/" "tests/e2e/settings/" --reporter=line` → `177 passed`，`EXIT=0`。spec 与断言未改；本沙箱内 Playwright 自带 `webServer` 的 teardown 因 `taskkill` 被拒而挂起（非产品问题），故服务端由本地 15200 常驻进程提供，Chrome project 与仓库配置一致。
- 全仓串行：`node --test --test-concurrency=1` → `2642 tests / 2641 pass / 0 fail / 1 skipped`，`EXIT=0`。唯一 skip 为既有环境项 `tests/unit/platform/port-qualification.test.js`「r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过）」。
- 单文件体积：钩子后缀（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）扫描 `src/`、`tests/` → `CODE_COUNT=0`。AGENTS.md §6 的朴素命令会列出 2 个既有 JSON 数据表（`pinyin-table.json`、`tag-cn.json`），二者不属钩子后缀、不受 20 KB 代码上限约束。
- 四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`（104/33/14/2）、`PASS ZERO-READER keys=1872`。
- 需求包：`python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`（102 文件，ZIP 对照开启）。

## 五项自核

1. **功能完整**：F-01～F-04 与 R-16 均有可运行证据（上述用例名＋Chrome/Node 实跑）；本单覆盖 seq 24/38/653/654/669/672 的证据映射，未新增未归属 seq。
2. **模块化**：标签类型沿「适配器→record-fetcher→metadata→repository→view」单向；任务态沿「download repository→read-model→routes→view」单向；外链仍只由 `external-links.js` 构造；无新增 `extends`、无新增未登记模块级可变状态（`card-states.js` 为纯工厂，`isActiveStatus` 复用 `task-status.js` 单一出处）；领域用例可脱离 UI 运行。
3. **唯一实现**：标签与类型同存 `work_meta.tags_json` 单列、单次 `tagFactsOf` 读取；平台作品页只经 `postPageHref`；前景判定只经 `adaptiveForeground`；任务态只经 `cardStatesOf`；视觉色值只经 `tokens.waterfall.*`（`single-representation` 机检绿）。
4. **无空判定**：`cardStates` 为真实可选依赖（测试夹具/无下载域装配时缺省），`?? new Map()` 分支有真实调用方；未新增无调用公开面或不可达分支。
5. **修改空间**：每处只改一个事实来源；标签类型不新建表/列，任务态不复制本地文件判定，簇数量与 `clusterId` 同源出料；新增测试各锁一条义务。

CLOSING4_REMEDIATION_R1: DONE
