M3_BUILD_FIRST_REVIEW_INC: PASS/3

# B05 M3 施工一审增量 r2（同一会话续跑）

- 基线：本会话 r1 `artifacts/B05/m3-build-first-review-r1.md`（`FAIL/1`，阻断 B-01；观察 O-01—O-14）
- 本轮对象：`artifacts/B05/m3-build-remediation-r1.md`（14349 B）＋其声明的 2 个改动文件
- 范围：只判 B-01 是否闭合、差异集是否完备（有无夹带）、增量是否破坏既有契约与五项、gate 是否红；不重判 41 行全量表、不重判 O-01—O-14 是否该整改
- 纪律：未改产品代码（§3 的红证临时回滚已复原，哈希与整改报告一致）；未改方案、未改任何审核报告；唯一产出为本文件

## §1 差异集完备性（I-完备）

作者声明的 2 个文件哈希/尺寸与实测逐字节一致：

```
0a2c65238a7b0df8c21fdbc8bcf9b151ce4b314106c1b43dcce3a3bf20933b09  src/web/shell/PageInput.vue            5557 B（152 行）
0070b845ddf3c84b84203a5c6a6ee8d8a4a5fd972b106cf3b514d46c9183c122  tests/e2e/shell/page-input.spec.js    11787 B
```

以 r1 审核报告落盘时间（`2026-11-16 21:15:59`）为基线，`src`／`tests`／`tools`／`ledger` 下**只有这两个文件**更新：

```
$ find src tests tools ledger -type f -newer artifacts/B05/m3-build-first-review-r1.md
src/web/shell/PageInput.vue
tests/e2e/shell/page-input.spec.js
```

旁证：
- `m3-plan.md`（18:57:30）、`m3-build-report.md`（20:59:11）mtime 均早于基线，未被改写；
- `artifacts/` 下基线之后仅新增 `m3-build-remediation-r1.md` 与 24 张 e2e 自动落图（`proof.js` auto fixture，整改报告 §5 已声明），无其它报告被改；
- `dist/web` 最终于 21:30:45 用整改版源码重建（`index.html` 与 `assets/index-NF5CEHYl.js` 同刻；21:26 那次是红证用的旧版重建，已作废），晚于源码复原时刻 21:30:29，故本轮 e2e 跑的是改后代码。

**结论：差异集完备，无夹带。**

## §2 B-01 闭合判定（4 项，逐项对代码）

| # | 判据 | 结论 | 证据 |
|---|---|---|---|
| 1 | 回写判据换成「意图收口」（`seekRequest` 清槽 ＋ `mine`） | 成立 | `src/web/shell/PageInput.vue:48-52`：`'wf.seekRequest'(req)` → `if (req !== null \|\| !this.mine) return;` → `mine=false` → `draft = String(this.wf.page)`。回写值取 `wf.page`（真实已提交页），不再取 watcher 入参 |
| 2 | 旧 `'wf.page'` watcher 确已删除（不是并存第二套） | 成立 | `grep -n "'wf.page" src/web/shell/PageInput.vue` 无命中；`watch:` 块（`:43-53`）只含 1 个 watcher。原「只清 `mine`」的 `seekRequest` 分支也被同一 watcher 吸收，回写点仍**唯一一处** |
| 3 | 「等待期草稿不改写」未破坏 | 成立 | `req !== null` 直接 return，等待期不触碰 `draft`；用例 `114/999`（`tests/e2e/shell/page-input.spec.js:107`）`:118` 仍断言等待期 `toHaveValue('99999999')`，本轮实跑通过 |
| 4 | 「失焦丢草稿」「Esc 只丢草稿」未破坏 | 成立 | `onBlur`（`:74-78`）、`onKeydown` Esc 分支（`:84-89`）与 r1 审核时逐字节一致（本文件 diff 仅 `watch` 块）；用例 `118/1003`（`:210`）`toHaveValue(committed)`／`exit-confirm-dialog` 计数 0／`requests` 为空，本轮实跑通过 |

语义复核（为什么删旧 watcher 不丢覆盖）：成功跳转必经 `commit → applyView → setWaterfallView → clearIntent → clearSeekRequest`（`src/web/waterfall/WaterfallPage.vue:260-265`、`src/web/shell/store.js:267-278`），清槽必然发生，故旧路径覆盖的场景被新 watcher 全覆盖；新 watcher 额外覆盖「夹取结果＝当前页」的同值提交一格，正是 B-01 触发条件。失败/取消同样清槽，`wf.page` 未变，回写值即原已提交页，无假跳转。

逐字节旁证：以旧 `watch` 块（`D:/tmp/oldblock.txt`，红证用的同一份）重建旧版 `PageInput.vue`（153 行），与整改版 `diff -u` 只有 1 个 hunk（`@@ -41,15 +41,14 @@`），全部差异落在 `watch` 块内，`onBlur`／`onKeydown`／`request`／`submit`／`step`／`computed`／模板／样式零差异。

**B-01 闭合。**

## §3 红→绿复现（实跑，非引用作者输出）

绿证（整改后源码，`dist` 已重建）：

```
$ npx playwright test tests/e2e/shell/page-input.spec.js --output=D:/tmp/pw-green-r2 --reporter=list
  8 passed (12.9s)
```

红证（临时把 `:43-53` 换回旧 `'wf.page'` watcher ＋ 只清 `mine` 的 `seekRequest` 分支，重打 `dist` 后实跑同文件单例）：

```
$ npx playwright test tests/e2e/shell/page-input.spec.js --output=D:/tmp/pw-red-r2 -g "114/999"
  Error: expect(locator).toHaveValue(expected)
  Expected: "3"
  Received: "9007199254740991"
  > 129 |   await expect(inputOf(page)).toHaveValue('3');
  1 failed
```

红证复现了 r1 描述的同一现象（夹取到同页时输入框残留提交的大数），说明新断言确实钉在 B-01 上，不是恒真断言。

复原：`cp D:/tmp/PageInput.keep.vue src/web/shell/PageInput.vue` → `sha256sum` 回到 `0a2c65238a7b0df8c21fdbc8bcf9b151ce4b314106c1b43dcce3a3bf20933b09`（5557 B／152 行），再用整改版源码 `npm run build` 重建 `dist/web`；复原后单例实跑 `1 passed (7.1s)`。当前工作区 `PageInput.vue` 哈希与上表一致，无红证残留。

## §4 夹带检查（O-01—O-14 抽查 ≥3 条，实际 5 条）

| 观察项 | 敏感点 | 本轮状态 | 证据 |
|---|---|---|---|
| O-03 | `getShell()` 与方案 §2「不设 getShell」相反 | 未动 | `src/web/shell/store.js:285-287` 仍导出 `getShell` |
| O-04 | `topbar-model.js` `enter`/`render` 分支无产品调用方 | 未动 | `src/web/shell/topbar-model.js:51-55` 仍在；产品侧唯一调用 `src/web/shell/TopBarActions.vue:58` 仍只传 `kind: 'reveal'`，`enter`/`render` 仍无调用方 |
| O-11 | 测试夹具 `extends` | 未动 | `tests/unit/web/exit-flow.test.js:51` `class CountingSource extends FakeEventSource` 仍在 |
| O-12 | `selection.spec.js` PROBE 日志 | 未动 | `tests/e2e/artist-panel/selection.spec.js:147`／`:150` 两处 `console.log('PROBE-…')` 仍在 |
| O-13 | `logs-modal` 用例名与义务句不符 | 未动 | `tests/e2e/shell/theme.spec.js:38` 标题仍为 `128/1012 首次亮色 → 切换暗色后顶栏/侧栏/来源管理/日志同色 → 重启仍暗色`，`:62` 的 `.logs-modal__dialog` 断言未变 |

另：`find src tests tools ledger -type f -newer artifacts/B05/m3-build-first-review-r1.md` 仅返回声明内 2 文件（§1），mtime 亦证明上述敏感点无改动。O-01（报告计数）、O-02（行号越界）等属报告/文档层，整改报告声明未改 `m3-build-report.md`，mtime `20:59:11` 早于基线，成立。

## §5 gate 抽核（本轮实跑）

```
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 877
ℹ pass 876
ℹ fail 0
ℹ skipped 1

$ npx playwright test tests/e2e/shell/page-input.spec.js --output=D:/tmp/pw-green-r2
  8 passed (12.9s)

$ find src tests -type f \( -name "*.js" -o -name "*.mjs" -o -name "*.vue" -o -name "*.css" -o -name "*.html" \) -size +20000c | wc -l
0
```

`PageInput.vue` 5557 B、`page-input.spec.js` 11787 B，均在 20 KB 内。四支校验器未因本增量改动（`tools/` 无变更），沿用 r1 PASS 结论，本轮不重跑。

## §6 增量五项表态（只判增量是否破坏第 2—5 项）

1. **功能完整**：B-01 已闭合（§2 四项 ＋ §3 红绿双证）。增量范围内无新缺漏；seq 114 的「等待期不改写／超界夹取／同值回写」三格均有可运行断言。本表态只覆盖本轮增量，**不构成整批收口**，41 条 seq 的终态仍按第一段在 M3 收口时判。
2. **模块化**：未新增文件、未新增 import、未新增 `extends`；回写职责仍只在本组件 `watch` 内，消费方零改动（`WaterfallPage.vue`、`store.js` 未动）。`mine` 是组件内 `data`（`:41`），非模块级可变状态，不触状态纪律。
3. **禁止补丁套补丁**：旧 `'wf.page'` watcher **删除**而非保留并存，回写点从两处收敛为一处，属同一事实的单一表示；未加兼容分支。
4. **禁止给不存在的东西加判定**：`req !== null || !this.mine` 两个条件各有真实路径（等待期清槽前的非空值、与本组件无关的清槽），无不可达分支；未新增公开面。
5. **必须留下良好的修改空间**：净 −1 行（153→152），改动限于 11 行 `watch` 块 ＋ 3 行断言，无调用方配合，后续改页码回写只需动这一处。

## §7 观察项（3 条，均不阻断）

- **O-I1（复现前置未声明）**：e2e 服务静态托管 `dist/web`，红证必须先 `npm run build` 重打旧版、复原后再重打新版，否则跑的是旧 bundle，红绿均不可信。整改报告 §4 未写这一前置；本审核已按此流程执行并在 §3 留痕。建议后续 e2e 报告统一注明「先 build」。
- **O-I2（构建产物非源码）**：`dist/web` 为未跟踪产物，每次 build 刷新 mtime 与 bundle 哈希，不入差异集判定；后续审核一律以 `src`／`tests` 为准。
- **O-I3（等待期键入的边界）**：若在「正在准备」期间重新键入草稿，清槽回写会覆盖该草稿。旧 `'wf.page'` 路径在页码变化时同样覆盖，非本次新增；seq 114 本身要求「页码框同步显示真实最后页页码」，属义务取舍，不阻断。

## §8 结论

- 差异集完备（2 文件，逐字节与声明一致，无夹带）。
- B-01 闭合（判据换成意图收口、旧 watcher 删除、三条既有契约未破）。
- 红→绿双证成立，工作区已复原，`PageInput.vue` SHA `0a2c6523…`。
- gate：`node --test` 877/876/**0 fail**/1 skip，`COUNT=0`，page-input e2e 8 passed。
- 增量五项表态：第 2—5 项未被破坏，第 1 项在增量范围内成立。

**判定：`M3_BUILD_FIRST_REVIEW_INC: PASS/3`。**

下一步按 §5 链：一审增量 PASS → **二审第一轮全量**（r1 为一审全量 FAIL，故二审首轮仍须全量，不可只审增量）。r1 的 O-01—O-14 仍挂账，不因本轮 PASS 关闭；O-I1—O-I3 为本轮新增观察。
