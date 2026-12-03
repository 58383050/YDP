# CLOSING-6 · R-21 执行报告

| seq / 裁决 | 交付 | 实现位置 | 可运行证据 |
| --- | --- | --- | --- |
| 653 / R-21 | 瀑布流右下角只有一个胶囊，在「仅看未下载」和「仅排除已下载」间双向切换。每次主动切换各发一次无锚重建请求并回顶。 | `src/web/waterfall/ViewFilterControl.vue:3`、`src/web/waterfall/WaterfallPage.vue:328` | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:49`，653 / R-21 |
| 653 / R-21 | 从顶栏「设置」进入抽屉，点击「黑名单」打开现有编辑器。保存后刷新当前瀑布流。 | `src/web/shell/SettingsDrawer.vue:23`、`src/web/shell/SettingsDrawer.vue:302`、`src/web/waterfall/WaterfallPage.vue:212` | `tests/e2e/waterfall/blacklist.spec.js:20`，另有 `1068-keep-position.spec.js` 验证跨页刷新保位 |

## 红态与浏览器复验

- 改实现前运行 653 / R-21 Chrome 用例，实际输出 `Expected: 1`、`Received: 2`、`1 failed`。日志 `D:/tmp/r275-closing-6-r21/chrome-red.log`。
- 最终 Vite 构建成功。系统 Chrome 串行运行 `blacklist.spec.js`、`654-selection-rebuild-top.spec.js`、`1068-keep-position.spec.js`、`waterfall.spec.js`、`restart-strict.spec.js`，输出 `42 passed (1.1m)`，退出码 0。包含黑名单读写、增删、剪贴板导入与复制、在途保存和视图重建，以及筛选切换与重启恢复。日志 `D:/tmp/r275-closing-6-r21/chrome-green.log`。
- [仅看未下载](../../tests/e2e/evidence/r21/strict.png) · [仅排除已下载](../../tests/e2e/evidence/r21/lenient.png) · [从设置抽屉打开的黑名单编辑器](../../tests/e2e/evidence/r21/blacklist-from-settings.png)。截图使用临时测试库与占位封面。

## 门禁

- `node --test --test-concurrency=1` → `tests 2647`、`pass 2646`、`fail 0`、`skipped 1`，退出码 0。日志 `D:/tmp/r275-closing-6-r21/node-after.log`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
- `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
- `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`
- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1871`
- `src/`、`tests/` 的受限代码后缀体积扫描 → `CODE_COUNT=0`。
- 需求包离线校验 → `PASS_PACKAGE_CHECKS_ONLY`。
- `node tools/export-contract.mjs --seqs 653 --out D:/tmp/r275-closing-6-r21/contract.json` → `SNAPSHOT modules=458 seq=271/1 missing=0 state=21`。

## 项目最高要求自证

1. 功能完整。两段义务及其可运行证据见表。两个模式各验证一次真实刷新和回顶，设置入口用例验证实际名单增删及保存联动。
2. 模块化。筛选组件只向页面发出模式变更事件。设置抽屉负责打开黑名单，瀑布流通过现有修订位订阅刷新。未引入继承和模块级可变状态，代码文件体积检查通过。
3. 禁止补丁套补丁。删除瀑布流按钮、事件监听和开窗方法，复用设置抽屉现有入口。
4. 禁止给不存在的东西加判定、校验。删除随旧入口失去用途的样式变量和导入，产品路径未增加校验或回退。
5. 必须留下良好的修改空间。由现有筛选组件表达胶囊标签和样式，黑名单入口只有设置抽屉一处。四份 E2E 共用同一个设置抽屉点击流程。

## 工作区记录

调用归属导出器的 `--help` 触发了默认路径写入。已使用同轮两份 SHA-256 一致的审核副本恢复原有工作树快照，恢复后的 diff 统计与该轮记录一致。R-21 归属快照写在临时目录。
