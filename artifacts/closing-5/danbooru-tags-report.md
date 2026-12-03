# CLOSING-5 · B05 Danbooru 标签分类透传

## 交付与证据

| seq | 改动或回归范围 | 实现位置与可运行证据 |
| --- | --- | --- |
| 41（G-CAND-46） | D 站详情保留标签原文并显示采集到的分类。既有中文辅助译文通过原详情入口显示。 | `src/server/platform/adapters/danbooru.js:15`、`:58`。新增 `tests/integration/platform/41-danbooru-tag-types.test.mjs:6` 断言原标签列表及类别映射。新增 `tests/e2e/waterfall/r13-visual-alignment.spec.js:150` 从本地 `/posts.json` 经真实取数、SQLite 准入和瀑布流详情验证原文、分类 class 和计算后的背景色。`tests/e2e/waterfall/tag-display.spec.js:34`、`:45`、`:52`、`:70`、`:110` 验证原文与译文并列、无映射或请求失败、选文稳定及迟到译表。 |
| 668（GM-217） | D 站来源与作品 ID 仍通过现有卡片标签显示。 | `src/web/waterfall/WaterfallCard.vue:31`、`src/web/waterfall/source-display.js:16`。新增 Chrome 用例验证卡片现有来源位为 `D 501`、原标签显示在详情。`tests/unit/waterfall/668-display-source-authority.test.js:39` 验证消费权威来源选择。 |

D 站由原生 `tag_string_artist`、`tag_string_copyright`、`tag_string_character` 和 `tag_string_general` 产生四类 `tagTypes`，`tag_string` 继续提供原标签列表。分类沿 `record-fetcher.js:91` → `metadata.js:26` → `waterfall/repository.js:88` → `PreviewToolbar.vue:132` 到达详情。Danbooru 上游按类别从当前作品标签拆分这些字段。[Danbooru Post 模型](https://github.com/danbooru/danbooru/blob/master/app/models/post.rb)

[选择] `tag_string_meta` 映射为 `general`，沿用现有普通标签色。另一种做法是给 meta 保留独立类型并新增样式，这会扩展详情的分类契约。

## 红测与门禁

- 定向红测 `node --test tests/integration/platform/41-danbooru-tag-types.test.mjs` 得到 1 fail，`tagTypes` 实际为 `undefined`。Chrome 新用例单跑得 1 failed，`artist_a` 实际为 `tag_type_general`，期望 `tag_type_artist`。
- 定向绿测 `node --test tests/integration/platform/41-danbooru-tag-types.test.mjs tests/integration/platform/adapters.test.js tests/unit/waterfall/668-display-source-authority.test.js` 得到 8 pass / 0 fail。
- Chrome 命令见下方，R-13 全规格 4 passed，既有 seq 41 译文用例 5 passed。首轮使用仓库旧 `dist/web` 时 Y 站 `circle` 背景色断言失败，改用当前源码临时构建后通过。临时配置继承仓库的 Chrome 项目，去掉占用端口的全局测试服务启动项，由这两个 spec 各自的临时服务和数据库提供页面。
- 全仓串行 `node --test --test-concurrency=1` 退出码 0，实际汇总 `tests 2642 / pass 2641 / fail 0 / skipped 1`，耗时 461.2 秒。完整输出在 `D:/tmp/r275-dtags-node.log`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。
- `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。
- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1871`。
- 按项目代码后缀扫描 `src,tests` 中大于 20,000 B 的文件，得到 `CODE_COUNT=0`。本次改动文件为 3,714 B、1,611 B、12,359 B。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`。
- `node tools/export-contract.mjs --seqs 41,668 --out D:/tmp/r275-dtags-contract.json` → `missing=0`。

```powershell
@'
import project from 'file:///D:/program%20files/tools/codeg-YDP/playwright.config.js';
export default { ...project, testDir: 'D:/program files/tools/codeg-YDP/tests/e2e', webServer: undefined };
'@ | Set-Content -Encoding ascii -LiteralPath D:/tmp/r275-dtags-playwright.mjs
node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-dtags-green/web
$env:R275_E2E_WEB_ROOT = 'D:/tmp/r275-dtags-green/web'
$env:R275_E2E_SCREENSHOTS = 'D:/tmp/r275-dtags-green-final/shots'
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-dtags-playwright.mjs tests/e2e/waterfall/r13-visual-alignment.spec.js --output D:/tmp/r275-dtags-green-final/results
$env:R275_E2E_SCREENSHOTS = 'D:/tmp/r275-dtags-tag-display/shots'
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-dtags-playwright.mjs tests/e2e/waterfall/tag-display.spec.js --grep '41(?:/| )' --output D:/tmp/r275-dtags-tag-display/results
```

[D 站详情 Chrome 截图](D:/tmp/r275-dtags-green-final/shots/r13-visual-alignment/07-41-668-R-13-Danbooru-detail-colors-original-tags-and-keeps-the-existing-source-label-danbooru-tags.png)。SHA-256 为 `1cef3240ed03640fdf8c1811bb3f7d963cc3c142b898ae1bb67126e507c56b68`。

## 五项自核

1. **功能完整**。上表列出 41 的 D 站分类与原文、既有译文场景，以及 668 的卡片来源回归。Chrome 测试使用本地模拟上游。
2. **模块化**。`postTagFacts` 同时产出一条 D 站作品记录的原标签、画师标签和分类。移走 D 站标签解析，这些输出一起失效。适配器依赖面和公开签名沿用现有契约。解析使用函数局部数据，新增继承和模块级可变状态均为零。
3. **禁止补丁套补丁**。D 站原始字段只在 D 站适配器解码，存储、消费及配色继续走现有链路。
4. **禁止给不存在的东西加判定、校验**。新增函数为适配器内部使用。可缺的分类字段按实际响应取值，未分类标签留给现有详情默认样式。
5. **必须留下良好的修改空间**。类别映射在一处定义，画师标签解析结果同时供作品记录和分类使用，配色沿用详情组件。
