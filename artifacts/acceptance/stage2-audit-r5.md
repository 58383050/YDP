# Stage-2 终局独立审核 r5

## 审核范围

以 `artifacts/acceptance/stage2-audit-r4.md` 为增量基线，复核唯一剩余阻断 F-01（`G-CAND-46`，B05 seq 41）及派单门禁。当前源码候选为 `861b8bbc32a5c2fbe56a6c151c561025bb877389`，与 r4 相同。对 `src`、`tests`、`tools`、`ledger`、`_intake` 和 `sources` 的 Git 差异及未跟踪文件检查均为空。

| 审核输入 | SHA-256 |
| --- | --- |
| `artifacts/acceptance/stage2-audit-r4.md` | `ccca96ffdbf6fbba78b65e55b27b3e67348b0837b5ad41a143acffd250e46c6e` |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `e0a4d7b89955aa523398e544c5945e70050d38ad490e6ba0330c20d84e61f331` |
| `artifacts/B05/fill.json` | `ca25241d46a3f351a3d0c2421b4fd95162298fcddacaa5d98394c52d165baf2d` |
| `artifacts/B05/rule-table.md` | `9262395e92585a49e39b0f830d645a5d038685e22b1144d969a420439bba4b82` |
| `src/web/waterfall/PreviewToolbar.vue` | `6f40ef3e7ae18066b43c97a8b50408ca956ae00b3562f5838c77092116bde0e0` |

## F-01 复核

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:291` 要求中文辅助翻译保留原文，并以翻译成功、翻译失败和选文稳定的用例验收。r4 按 `REVIEW.md` §1.1 阻断，因为三份账引用的 `PreviewToolbar.vue:58` 指向重下操作。

| 载体 | 复核坐标 | 当前实现锚点 |
| --- | --- | --- |
| 终局矩阵 | `artifacts/acceptance/G_需求到新实现_验收矩阵.csv:42` | `src/web/waterfall/PreviewToolbar.vue:62` |
| B05 回填账 | `artifacts/B05/fill.json:130` | `src/web/waterfall/PreviewToolbar.vue:62` |
| B05 规则对照表 | `artifacts/B05/rule-table.md:29` | `src/web/waterfall/PreviewToolbar.vue:62` |

按规则 ID 和 seq 解析 CSV、JSON 与 Markdown 表行，逐字段比较实现位置、验收计划、实际证据与状态，得到 `FIELD_DIFF_COUNT=0`、`OLD_ANCHOR_PRESENT=0`。状态为 `已实现`。已有证据包含 `tests/e2e/waterfall/tag-display.spec.js:34`、`:45`、`:52`、`:70`、`:110`，以及 D 站分类的 `tests/integration/platform/41-danbooru-tag-types.test.mjs:6` 和 `tests/e2e/waterfall/r13-visual-alignment.spec.js:150`。

运行 `rg -n 'redownload|tagRows|row\.cn' src/web/waterfall/PreviewToolbar.vue`，实测第 58 行为重下事件，第 62 行为 `data-testid="preview-tags"` 的标签容器，第 72 行渲染原文与可用译文，第 132 行进入 `tagRows()`。第 65 行用原文作为渲染键，第 68 行按标签类别加样式，第 139 行组装原文、译文和类别。第 62 行是上述标签渲染的实际入口。F-01 已关闭。

## 独立验证

| 命令或检查 | 实测结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，153 行，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1871`，退出 0。 |
| 20 KB 检查，按 `PLAYBOOK.md` §13 及钩子代码后缀递归扫描 `src`、`tests` | `CODE_COUNT=0`，扫描 1,368 个文件，最大为 `src/server/identity/repository.js` 的 19,957 B。将 `tools` 一并计入时扫描 1,391 个文件，`CODE_COUNT=0`。 |
| `node --test --test-concurrency=1 tests/unit/waterfall/tag-cn.test.js` | 4 通过，0 失败，退出 0。 |

体积统计复现命令：

```powershell
Get-ChildItem src,tests -Recurse -File -ErrorAction Stop |
  Where-Object Extension -in '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html' |
  Measure-Object -Property Length -Maximum
'CODE_COUNT=' + (Get-ChildItem src,tests -Recurse -File -ErrorAction Stop |
  Where-Object Extension -in '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html' |
  Where-Object Length -gt 20000 | Measure-Object).Count
```

浏览器及全仓测试证据沿用 r4 对同一源码候选的记录。r5 新增的运行证据为上述独立门禁和翻译单测。

## 结论

r4 剩余阻断已关闭（`closed=1/1 fail=0`），r5 指定门禁全部通过。

STAGE2_AUDIT_R5: PASS
