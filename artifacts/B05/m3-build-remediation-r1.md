# B05 M3 · 施工整改 r1（只闭合施工一审 r1 的 B-01）

- 对象：`artifacts/B05/m3-build-first-review-r1.md`（`M3_BUILD_FIRST_REVIEW: FAIL/1`，唯一阻断 B-01）
- 范围：B-01 一项。观察项 O-01—O-14 本轮**零改动**（见 §7）。
- 判据：`AGENTS.md` 顶部五项最高要求（原文照抄见派单开头，本报告 §6 逐条自证）
- 纪律执行：未 `git commit`／`checkout`／`stash`；未改方案 `m3-plan.md`、未改任何审核报告、未改 `m3-build-report.md` §1—§8；未改 `ledger/`、`fill.json`、`rule-table.md`、`playwright.config.js`、20 KB 阈值；未碰 B-01 之外的观察项。
- 改动文件（仅 2 个，均本批新建文件，工作区未提交）：

```
0a2c65238a7b0df8c21fdbc8bcf9b151ce4b314106c1b43dcce3a3bf20933b09  src/web/shell/PageInput.vue            5557 B
0070b845ddf3c84b84203a5c6a6ee8d8a4a5fd972b106cf3b514d46c9183c122  tests/e2e/shell/page-input.spec.js    11787 B
```

## §1 B-01 成因（已按审核 §2 复核）

义务句（seq 114）：输入页码大于「当前视图实际已确认的最终页数」时自动解析为最后一页、最后一页就绪后自动跳转、**页码框同步显示真实最后页页码**、不弹要求重输的错误。

原文实现把「草稿回写」挂在 `wf.page` 变化上（原 `PageInput.vue:43-49`）：

```js
'wf.page'(next) {            // 只此一处回写草稿
  if (!this.mine) return;
  this.mine = false;
  this.draft = String(next);
}
```

服务端夹取不换代（`src/server/waterfall/snapshot.js:65-76` 的 `seek()` 原样回 `snapshot.version`，`src/server/waterfall/paging.js` 的 `resolveTargetPage` 只改页码）。因此「已在真末页再提交超大页码」时，`commit → applyView → setWaterfallView`（`src/web/shell/store.js:267-273`）写入的 `viewId/version/page/pageCount` 与该文档当前值**全部同值**，Vue 2.7 的同值赋值不通知依赖，`wf.page` watcher 不回调；随后 `clearIntent → clearSeekRequest`（`store.js:276-278`）只把 `mine` 置 false，`draft` 仍是用户提交的大数。等待提示已随槽清空消失（无「正在准备」标记），输入框却显示一个并不存在的页。

即：**回写判据选错了事件**——「页码变了」不是「本次提交成功」的等价物，同值提交成功时前者恒假。这是本条的根因，不是显示层的小数点问题。

## §2 修法（一审给的修法①，按字面实现）

改判据为「本次意图收口」——`seekRequest` 由非空转 null 且 `mine === true` 即本次提交结束，把 `draft` 回写为真实已提交页：

```js
// src/web/shell/PageInput.vue:43-53（修后）
watch: {
  // 本次意图收口＝一次提交结束（seq 114）：清槽后把草稿回写为真实已提交页，含超界夹取后的
  // 真末页。判定不收在 `wf.page` 变化上——夹取结果与当前页同值时 setWaterfallView 写入同值，
  // Vue 不回调，输入框会残留用户提交的大数。等待期槽非空、不做改写（草稿仍是唯一草稿来源）；
  // 失败/取消同样清槽，画面与页未变，故回写值即原已提交页。
  'wf.seekRequest'(req) {
    if (req !== null || !this.mine) return;
    this.mine = false;
    this.draft = String(this.wf.page);
  },
}
```

要点：

1. **替换而非新增**：原 `wf.page` watcher 删除，回写点仍是**唯一一处**（不是两套回写机制）。之所以能删：页跳转成功必经 `commit → applyView(page 写入) → clearIntent(清槽)`（`src/web/waterfall/WaterfallPage.vue:260-265`），清槽必然发生，故旧 watcher 覆盖的场景被新 watcher 全覆盖；反之新 watcher 多覆盖「同值提交成功」一格。两者取一是同一事实的单一表示（要求 5）。
2. **等待期不改写**：`req !== null` 直接返回，`pending` 文案期间草稿恒为 `draft`（seq 114「等待期草稿不被改写」用例 `:118` 原样通过）。
3. **`mine` 仍是必要守卫**：`seekRequest` 的其它清点（`init()` 首屏残留清除、与本组件无关的清槽）不得改写用户正在编辑的草稿；`mine` 只由本组件的 `request()` 置 true（`:106`），语义即「本次草稿是本次提交的目标」。
4. **Esc/失焦契约不变**：`onKeydown` 的 Esc（`:83-89`）与 `onBlur`（`:73-78`）未改一行；两处都不写 `seekRequest`，「已提交跳转不受 Esc/失焦影响」结构性保持。
5. **失败/取消路径的行为**：失败（空视图、版本不符、请求失败）同样清槽，届时 `wf.page` 未变，回写值即**原已提交页**——输入框显示的是真值。义务层面：seq 114 要求失败时「清除进行中标记、保留**原已提交页与原可用画面**、给出原因且允许重新尝试」，保留面是页与画面而非输入框草稿；seq 117（G-CAND-124）禁止的是反向（「不得擅自将正在展示的视图和真实页号改成草稿」），本条不涉。故不违义务，也不存在「静默假跳转」——画面与页码本就未动。
6. **未动 `WaterfallPage.vue`**：修法完全落在 `PageInput.vue` 的既有回写职责内，不需要消费方配合改动。

## §3 改动清单

| # | 文件:行 | 改动 | 行数 |
|---|---|---|---|
| 1 | `src/web/shell/PageInput.vue:43-53` | 删除 `'wf.page'` watcher；`'wf.seekRequest'` watcher 由「只清 `mine`」改为「清槽且 `mine` → 回写 `draft = String(wf.page)`」＋注释说明为何不挂页码变化 | 删 1 个 watcher、改 1 个 watcher（净 −1 行，文件 153→152 行） |
| 2 | `tests/e2e/shell/page-input.spec.js:127-129` | seq 114 用例（`114/999`）在 16 位提交段补一条断言：清槽后输入框取值 `'3'`（含两行理由注释） | +3 行 |

改动后：`PageInput.vue` 5557 B、`page-input.spec.js` 11787 B，均 ≪ 20000 B。

## §4 新断言与红→绿

- 用例名：`114/999 8 位与 16 位大页码走同一夹取；等待期草稿不改写且显示准备提示`（`tests/e2e/shell/page-input.spec.js:107`）
- 断言（`:123-129`）：

```js
await inputOf(page).fill('9007199254740991'); // 16 位安全整数上限：同一条夹取，不判非法
await inputOf(page).press('Enter');
await expect(page.getByTestId('page-input-error')).toHaveCount(0);
await expect(pageState(page)).toHaveText('第 3 页');
// B-01：夹取结果与当前页同值（已在真末页，第 3 页）时，页码框同样回写为真实末页——
// 不失焦、也不依赖「页码变化」触发（等待期仍显示提交值，故此断言只在清槽后成立）。
await expect(inputOf(page)).toHaveValue('3');
```

该段的前置状态：本用例先提交 8 位大页码把画面从第 1 页夹到第 3 页（`:114-121`，含「等待期草稿不被改写」`:118` 与「成功回写 `3`」`:121`），随后**在第 3 页（真末页）**再提交 16 位大页码——正是 B-01 的触发条件；`inputOf` 提交后保持焦点（未失焦、未点击别处），故断言排除「失焦恢复」路径。等待期输入框仍显示 `9007199254740991`（与 `:118` 同一契约），故 `toHaveValue('3')` 只在清槽之后成立，无需再加一次 pending 断言。

**红证（反向构造，临时回滚产品代码后实跑，随后已复原）**：

```
$ npx playwright test tests/e2e/shell/page-input.spec.js --output=D:/tmp/r275-pw-red2 -g "114/999"
  1) [chromium] › page-input.spec.js:107 › 114/999 8 位与 16 位大页码走同一夹取；…
    Call log:
      - Expect "toHaveValue" getByTestId('page-input') with timeout 5000ms
        14 × locator resolved to <input type="text" aria-label="页码" data-testid="page-input" …>
           - unexpected value "9007199254740991"
      127 |   // B-01：夹取结果与当前页同值（已在真末页，第 3 页）时，页码框同样回写为真实末页——
      128 |   // 不失焦、也不依赖「页码变化」触发（等待期仍显示提交值，故此断言只在清槽后成立）。
    > 129 |   await expect(inputOf(page)).toHaveValue('3');
  1 failed
```

**绿证（复原后同命令）**：见 §5 的 16 passed（含该例 2.2s 通过）。

## §5 gate 自跑输出

修复版（`dist` 由 `npx vite build` 重建后）逐条实跑：

```
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 877
ℹ pass 876
ℹ fail 0
ℹ skipped 1
ℹ duration_ms 15298.37

$ npx playwright test tests/e2e/shell/page-input.spec.js tests/e2e/shell/topbar.spec.js
  16 passed (12.5s)

$ npx playwright test tests/e2e/shell/page-input.spec.js --reporter=list
  ok 1  :48   112/113/997/998 每页固定 40、末页不足照常显示、页数恒已知且末页无「加载更多」 (700ms)
  ok 2  :67   111/996 输入页码提交跳转；不改筛选模式、不跨页串项 (674ms)
  ok 3  :86   111/114 加载更多在途时提交跳页不被丢弃；连发 2→3 只落最新意图 (1.4s)
  ok 4  :107  114/999 8 位与 16 位大页码走同一夹取；等待期草稿不改写且显示准备提示 (2.2s)
  ok 5  :132  114 空结果视图提交：不发请求、不清已提交页、如实提示无可跳转页 (476ms)
  ok 6  :154  116/1001 方向键翻页、光标键只移光标、首页不造第 0 页、IME/按住不重复发请求 (872ms)
  ok 7  :183  117/1002 非法文本整段拒绝有提示；长前导零有效；overflow 不报格式非法 (610ms)
  ok 8  :210  118/1003 Esc 只丢草稿不冒泡、不触发退出确认；失焦丢草稿；编辑期滚动不失焦 (695ms)
  8 passed (12.0s)

$ npx playwright test tests/e2e/artist-panel/selection.spec.js      # 页码框另一消费方，回归
  7 passed (11.7s)

$ node tools/verify-batch-plan.mjs
PASS V1–V7
$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05
统计：（待填） 114 / 未实现 30 / 已实现 8 / 待依赖 1
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=929        （ZERO_READER 0 / TEST_ONLY 88）

> Get-ChildItem src,tests -Recurse -File 按 §6 代码后缀（.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）筛 >20000 B
CODE_COUNT=0
```

补充说明（不改 gate 口径，只如实登记）：`src` 下另有 2 个 >20000 B 的**数据字典**（`src/server/pinyin-table.json` 266981 B、`src/server/tag-cn.json` 388749 B），后缀 `.json`、不在 `pre-commit` 的受检后缀集内，且 LastWriteTime 分别为 2026-11-13／2026-11-15（早于 M3 施工），本次整改未触碰。审核 r1 §1 的 `COUNT=0` 同为「代码后缀」口径，与此一致。

e2e 跑测按 `tests/e2e/fixtures/proof.js` 的 auto fixture 自动落图到 `artifacts/B03/screenshots/{page-input,topbar,selection}/`（既有证据设施，非本次编辑）。

## §6 五项逐条表态（对改后实际代码）

1. **功能完整：成立（限本条）**。seq 114 的「页码框同步显示真实最后页页码」在「夹取后仍等于当前页」时已成立，证据＝`tests/e2e/shell/page-input.spec.js:129` 新断言，且该断言在旧代码上必失败（§4 红证原文 `unexpected value "9007199254740991"`）、在新代码上通过（§5）。同用例既有子句（等待期草稿不改写 `:118`、`page-pending` 文案 `:117`、8/16 位不判非法、空视图不发请求 `:132`）全部原样通过；seq 111/116/117/118 的用例全绿（§5 的 16 passed）。未删任何 seq 覆盖。
2. **模块化：成立**。改动只在 `PageInput.vue` 的组件内 watch；未新增 `extends`；未新增模块级可变状态（`draft`/`mine`/`focused` 均为既有组件内 `data`），未新增 store 键、未新增导出面；消费的仍是既有导出 `getWaterfallUi()`（`store.js:261-263`）与既有 `seekRequest` 单槽契约，未深引用 `WaterfallPage` 内部字段（其 `seekNotice`/`refreshError` 一概未读）；文件 5557 B / 11787 B。
3. **禁止补丁套补丁：成立**。同一事实「提交成功后草稿＝已提交页」在改后只有一处实现（`PageInput.vue:48-52`），旧判据被**替换**而非在其后叠加；未加覆写、未加兼容层、未加 `nextTick` 补救或第二次赋值；`WaterfallPage` 的「清槽唯一收口」`clearIntent`（`WaterfallPage.vue:257-259`）未动，仍只有一条收口链。
4. **禁止给不存在的东西加判定：成立**。没有新增公开方法/事件/prop；`mine` 守卫只承接已存在的意图生命周期，不为「以后可能」的失败形态加分支（失败路径与新成功路径共用同一句回写，无 `if 失败…else 成功…` 的额外判定）；未对上游已保证的不变量（`wf.page` 恒为已提交正整数、`seekRequest` 只由两方写/清）重复校验。
5. **留下良好的修改空间：成立**。改动前「草稿何时回到真值」的事实分散在两个 watcher（一个判页码、一个只清标记），改后收在一处、一个条件；「等待期不改写」「失焦丢草稿」「Esc 只丢草稿」三条既有契约各只有一处落点（`:49`、`:73-78`、`:83-89`），互不交叉。后续若要改等待文案或加取消入口，仍只动 `PageInput.vue` 与 `pending`/`cancel` 面，不牵动 `WaterfallPage`。

## §7 未夹带声明

- **O-01—O-14 全部未动**：未改 `m3-build-report.md` 任何计数/行号（O-01/O-02/O-14）、未动 `store.js:285-287` 的 `getShell`（O-03）、未动 `topbar-model.js:51-55` 的 `enter/render`（O-04）、未改 `topbar.spec.js:154` 的重载式「重进入」（O-05）、未补 seq 106 的逐项断言（O-06）、未登记 F13 归属（O-07）、未给 `ExitConfirmDialog` 接 Esc（O-08）、未改 Esc 冒泡（O-09）、未给 ↑/↓ 的空视图加反馈（O-10）、未动 `exit-flow.test.js:51` 的 `CountingSource`（O-11）、未删 `selection.spec.js:147,150` 的 `PROBE-` 日志（O-12）、未改 `logs-modal.spec.js:31` 用例名（O-13）。
- 未新建任何文件（本报告除外，属交付物）；未改 `WaterfallPage.vue`；未改方案、未改审核报告、未改 `fill.json`/`rule-table.md`/`SCHEDULE.md`；未动 `sources/frozen/`、`_intake/`。
- 未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未连生产实例与真实账号数据。
