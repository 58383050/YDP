# CLOSING-6 · R-22 · seq 654

需求依据为 [R-22 用户裁决](../B12/rulings.md#r-22--单点画师名时同步变为勾选状态2026-12-03-用户裁决) 与 seq 654（GM-081）的手动勾选回顶规则。

## 实现与可运行证据

| seq | 义务 | 实现 | Chrome 用例 |
| --- | --- | --- | --- |
| 654 | 单点画师名浏览，同时持久勾选该画师，刷新瀑布流并回顶 | `src/web/artist-panel/ArtistRow.vue:37` 发出行的画师 ID 与勾选状态，`src/web/artist-panel/ArtistPanel.vue:367` 调用同文件 351 行的勾选保存入口 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:15` 检查复选框、SQLite 持久集合、单画师作品、无锚刷新、回顶和追加勾选后的集合 |
| 654 | 名称点击的勾选保存失败时反馈真实结果 | `src/web/artist-panel/ArtistPanel.vue:351` 复用「勾选未保存」反馈 | `tests/e2e/artist-panel/selection.spec.js:133` 模拟写端点返回 HTTP 500，检查提示、画师作品、复选框与持久集合 |
| 654 | 保留查看轮廓和复选框各自的语义 | `src/web/artist-panel/PanelList.vue:34` 继续分别消费持久勾选和当前查看对象 | `tests/e2e/artist-panel/panel-shell.spec.js:249` 检查细轮廓、查看对象切换和手动取消前一位画师的勾选 |

[选择] 名称点击立即发起单独查看，勾选结果由保存响应确认。查看请求与持久化各自有原有的错误反馈。另一种做法是等待勾选写入成功再进入查看，会把浏览入口绑在写请求上。

## 红态与门禁

- 原实现构建上的两项 Chrome R-22 用例均按预期失败，出口 1。成功路径中 `artist-select-a2` 仍为 `unchecked`，在 `toBeChecked()` 失败。失败路径未出现「勾选未保存」。日志 `D:/tmp/r275-r22-c2e98ade/chrome-red.log`。
- `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-r22-c2e98ade/web-green` 构建出口 0。Chrome 使用临时配置继承仓库的系统 Chrome 项目，各用例自起回环服务和临时库。四份 spec 共 34 项通过，0 失败，出口 0。
- Chrome 入口为 `node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-r22-c2e98ade/playwright.config.mjs --output D:/tmp/r275-r22-c2e98ade/pw-final --workers 1 --reporter list`，追加 `tests/e2e/artist-panel/selection.spec.js`、`tests/e2e/artist-panel/panel-shell.spec.js`、`tests/e2e/artist-panel/exception-filter.spec.js`、`tests/e2e/waterfall/654-selection-rebuild-top.spec.js`。运行时 `R275_E2E_WEB_ROOT` 指向上述构建，`R275_E2E_SCREENSHOTS` 指向同一临时目录下的 `final-screenshots`。日志 `D:/tmp/r275-r22-c2e98ade/chrome-final.log`。
- 截图记录复选框与勾选计数。瀑布流的作品范围和刷新由 Chrome 用例断言。[点名前](../../tests/e2e/evidence/r22/before-name-click.png) · [点名后](../../tests/e2e/evidence/r22/after-name-click.png) · [追加勾选](../../tests/e2e/evidence/r22/after-additional-selection.png) · [保存失败](../../tests/e2e/evidence/r22/selection-save-failed.png)。
- `node --test --test-concurrency=1` 施工前与最终运行均为 2646 项、2645 通过、0 失败、1 跳过。跳过项为 r5 B1「监听不过」，用例日志标注环境不可构造。最终日志 `D:/tmp/r275-r22-c2e98ade/serial-final.log`，耗时 663.8 秒。
- 体积门禁 `CODE_COUNT=0`。四校验器末行是 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1871`。需求包核查为 `PASS_PACKAGE_CHECKS_ONLY`。
- `node tools/export-contract.mjs --seqs 654 --out D:/tmp/r275-r22-c2e98ade/contract-snapshot.json` 得到 `SNAPSHOT modules=458 seq=271/1 missing=0 state=21`。

## 项目最高要求自证

1. 功能完整。seq 654 的名称点击、持久勾选和瀑布流回顶由同一个 Chrome 用例实际串联。
2. 模块化。画师行只发出事件，列表转发事件，面板调用既有勾选入口，瀑布流消费现有修订事件。持久化与视图域继续可脱离 UI 运行。新增代码使用现有事件和函数组合，无继承与新增模块级可变状态。
3. 禁止补丁套补丁。名称点击与复选框共用 `saveSelection`，持久化、失败提示、列表重读与瀑布流重建均沿用原调用链。
4. 禁止无对象的校验。仅在行当前未勾选时发起写入。画师行提供现有勾选值，处理函数直接消费该值。
5. 修改空间。勾选事实以服务端行记录为准，查看对象继续由既有会话状态持有。名称点击对两者的协调集中在 `onSolo`。
