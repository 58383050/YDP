# CLOSING-5 · D 站标签分类透传独立审核

## 候选与范围

基线 `41e4b4e`，审核工作树中 seq 41（G-CAND-46）、668（GM-217）的候选差异及直接消费方。施工说明为 `artifacts/closing-5/danbooru-tags-report.md`。

| 候选文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `src/server/platform/adapters/danbooru.js` | 3714 | `7ff7aea46165d840c5e01b46aea82ed636b6d3ef21a8d88fdfd8616a63d5fc15` |
| `tests/integration/platform/41-danbooru-tag-types.test.mjs` | 1611 | `867feb79684f8f0cc91ade0e17fdd026f8e6d6b05925a7d41173200b04e19823` |
| `tests/e2e/waterfall/r13-visual-alignment.spec.js` | 12359 | `f9cdd49901a3ee23a28c8b6cbf4a69ec380a4853e819bcfcb8eed5ca8e70fdf4` |

## 规则与运行路径

归属见 `ledger/BATCH_PLAN.csv:42,669`。原文见需求包 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:291` 和 `GM_F05.json:1`，分别按 G-CAND-46、GM-217 定位。

| seq | 审核项 | 证据 |
| --- | --- | --- |
| 41 | G-CAND-46 要求作品标签中文辅助翻译、保留原文，并验证成功、失败与选文稳定。R-13 详情布局及既有 Y 站配色按 `artifacts/B12/rulings.md:308–309` 核查。 | 新用例 `41-danbooru-tag-types.test.mjs:6` 验证原标签顺序、四类映射、缺分类与缺标签。`r13-visual-alignment.spec.js:150` 经本地 `/posts.json`、真实记录转换与 SQLite 准入验证详情原文、分类类名和计算背景色。独立截图同时可见 `touhou [ 东方 ]`、`hakurei_reimu [ 博丽灵梦 ]`、`scenery [ 风景 ]` 和 `highres [ 高分辨率 ]`。`tag-display.spec.js:34,45,52,70,110` 五例通过，覆盖译文并列、无映射及取表失败、选文和迟到响应。 |
| 668 | GM-217 要求沿用卡片来源与作品 ID 展示方式。 | `src/server/waterfall/order.js:25–27` 随卡片给出权威展示行，`src/web/waterfall/source-display.js:10–19` 取该行拼标签，`WaterfallCard.vue:31` 渲染现有来源位。D 站 Chrome 用例验证 `D 501` 与卡片内零个详情标签容器。`668-display-source-authority.test.js:39` 验证 view 沿用 order 的选择。候选差异没有额外卡片展示字段或角标。 |

生产接线从 `src/server/wiring/platform-clients.js:19` 装配 D 站客户端，经 `src/server/main.js:149,339` 接入抓取。`src/server/crawl/engine.js:49` 使用 `src/server/wiring/crawl-engine.js:27` 注入的准入函数。适配器 `danbooru.js:15–29,58` 以 `tag_string` 为原文名单，按分组字段构造类型表。`record-fetcher.js:84–91` 透传，`metadata.js:19–28,64–78,92–105` 将获准来源的标签和类型同列落库，`src/server/waterfall/repository.js:88,108` 投影，`PreviewToolbar.vue:62–71,132–139` 输出原文、译文与分类。上游分组由作品标签按类别派生，每个组用空格拼接。 [Danbooru Post 模型](https://github.com/danbooru/danbooru/blob/master/app/models/post.rb#L639-L655)

施工说明已登记 `tag_string_meta` 映射为 `general` 的选择。冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:66` 给出亮色 `#ffdcb0`、`#f9d5ff`、`#c4ffc7`、`#c2e7ff`，与本轮 Chrome 四类计算值一致。`highres` 沿用普通标签色。既有缺分类的存量标签按默认色显示，分类随正常抓取更新。

## 独立验证

- `node --test tests/integration/platform/41-danbooru-tag-types.test.mjs tests/integration/platform/adapters.test.js tests/unit/waterfall/668-display-source-authority.test.js` → 8 pass、0 fail，退出 0。
- 隔离红态以 `node --import file:///D:/tmp/r275-closing5-review-41e4b4e/baseline-adapter.mjs --test tests/integration/platform/41-danbooru-tag-types.test.mjs` 载入 `41e4b4e` 的适配器，其余代码取工作树。断言 `:30` 的 `classified.tagTypes` 实际为 `undefined`，1 fail，退出 1。
- 在 `D:/tmp/r275-closing5-review-41e4b4e/red-candidate/` 用 `41e4b4e` 的适配器替换隔离副本的同名文件。`src/`、`tests/` 的 1,405 个文件与候选逐件同 SHA-256，唯一差异文件为该适配器，哈希与 HEAD 原件相同。测试生成截图不计。运行 `node node_modules/@playwright/test/cli.js test --config audit-playwright.mjs tests/e2e/waterfall/r13-visual-alignment.spec.js --grep '41/668' --output ../r13-red-baseline-results` → 1 failed，退出 1。`:203` 实际为 `img_detail_tag tag_type_general`，期望 `tag_type_artist`。
- `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing5-review-41e4b4e/web` → 退出 0，用时 17.93 秒。Chrome 使用本轮构建，临时 Playwright 配置继承仓库 Chrome 项目，由规格夹具启动本地服务。构建、浏览器报告和截图均写入 `D:/tmp/r275-closing5-review-41e4b4e/`。
- `node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing5-review-41e4b4e/playwright.config.mjs tests/e2e/waterfall/r13-visual-alignment.spec.js --output D:/tmp/r275-closing5-review-41e4b4e/r13-results` → 4 passed，退出 0。D 站实测画师、版权、角色、普通四类背景色和 `D 501`。截图 SHA-256 `1cef3240ed03640fdf8c1811bb3f7d963cc3c142b898ae1bb67126e507c56b68`。 [独立 Chrome 截图](<D:/tmp/r275-closing5-review-41e4b4e/shots/r13-visual-alignment/07-41-668-R-13-Danbooru-detail-colors-original-tags-and-keeps-the-existing-source-label-danbooru-tags.png>)
- 同配置运行 `tests/e2e/waterfall/tag-display.spec.js --grep '41(?:/| )' --output D:/tmp/r275-closing5-review-41e4b4e/tag-results` → 5 passed，退出 0。浏览器控制台与页面错误守卫通过。
- 同配置运行 `tests/e2e/waterfall/waterfall.spec.js --grep '2 无新增搜索模块|B05-R5' --output D:/tmp/r275-closing5-review-41e4b4e/gm217-results` → 2 passed，退出 0，复核既有 `Y 100` 展示位和卡片来源徽标的计算样式。
- `node --test --test-concurrency=1` → 2642 tests、2641 pass、0 fail、1 skipped，退出 0，用时 513.9 秒。跳过项为预设的端口占用夹具条件。标准错误为空。 [全仓串行实跑日志](<D:/tmp/r275-closing5-review-41e4b4e/node-full.log>)
- `Get-ChildItem src,tests -Recurse -File` 按提交钩子代码后缀及 `Length -gt 20000` 筛查 → `CODE_COUNT=0`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1871`。四条校验器均退出 0。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件，ZIP 对照通过。`node tools/export-contract.mjs --seqs 41,668 --out D:/tmp/r275-closing5-review-41e4b4e/contract.json` → `modules=458 seq=271/2 missing=0 state=21`。

## 五项判据

1. **功能完整**。seq 41 的原文、分类和译文有独立浏览器证据，取表失败与选文稳定有回归用例。seq 668 的卡片来源位和权威展示行均有可运行证据。两条新证据在基线适配器上因分类缺失失败，在候选上通过。
2. **模块化**。新增 `postTagFacts` 只供 D 站适配器内部列表解析使用，原文、分类与画师名共同服务作品标签解码，移走此职责时一起失效。组合根、记录获取、封面、高分预览及下载继续消费既有客户端契约。新增代码只依赖入参及函数局部值，继承和模块级可变状态增量均为零，文件体积门禁通过。
3. **禁止补丁套补丁**。D 站原生分类只在适配器解码，优先级、写库、视图投影和配色各走原有权威实现。
4. **禁止给不存在的东西加判定、校验**。解析函数均为私有。定向用例覆盖上游缺分类字段及完全缺标签的输入，分别保留原文名单及缺字段语义。
5. **必须留下良好的修改空间**。D 站类别映射集中在 `postTagFacts`；画师分组的单次解析用于列表记录和分类；详情组件统一消费类型。无需在多处同步修改 D 站字段对应关系。

## 结论

seq 41、668 在本轮范围内满足五项判据。D 站协议验证使用本地 HTTP 测试服务，详情验证使用临时 SQLite 和系统 Chrome。

CLOSING5_AUDIT: PASS
