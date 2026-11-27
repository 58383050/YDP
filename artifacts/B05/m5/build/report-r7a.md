# B05 M5 整改 r7a 报告（GM-319 语义纠正：整轮完成一律回顶）

派单依据：一审 r7 §3 N-02。判据回原件，不回方案。

## 0. 白名单外改动（请审核裁定，非隐瞒）

派单「只允许写」清单外，本单另改了一个文件的一行注释：
`tests/unit/waterfall/689-page-navigation.test.js:1-3`。

原因：判据 4 要求 `rg -n "refreshPositionOf" src/ tests/` 0 命中，而该文件原第 2 行写着
「重排位置语义不在此处（另有 refreshPositionOf）」。删除该函数后这句指向已不存在的东西，
正是第 4 项「不给不存在的东西留判定」的同类残留，且会让判据 4 无法成立。

改法＝只换这句括号注释，指向两个 e2e（`688 e2e` 回顶、`1068 e2e` 保位）；该文件的断言与
被测对象一字未动。若审核认为越界，回滚这一行即可，判据 4 将恢复为 1 命中（该命中是注释）。

## 1. 原件原文（本单的唯一判据）

`DOMAIN_LOCKED.json` **RUN-02**：

> 仅相关整轮相似度**真正结束后**，统一全流重排且**不保护观看/滚动位置**；若确实重排与检索完成合并为一条通知，否则仅完成通知；普通非该事件后台更新仍保位。

`GM_F06.json` **GM-319**：

> 同一画师整轮相似度检索期间持续计算保存结果，但不因每组新相似关系即时移动已显示卡片；**整轮真正完成时**按相似簇和既定排序对整个画师瀑布流统一重排，**明确不保持当前滚动/观看锚点**；确实重排才提示已重排……

结论：回顶条件是「整轮完成」，`reordered` 只决定通知文案（GM-320）。原实现 `reordered === true ? 'top' : 'keep'` 把「完成但未重排」错判成保位，与 RUN-02／GM-319 相反。

## 2. 改前／改后

### 2.1 `src/web/waterfall/WaterfallPage.vue`（改前 `:286-290`，改后 `:284-291`）

改前：

```js
    async applySimilarityCompletion(detail) {
      const applied = await this.refreshView();
      if (applied && refreshPositionOf(detail) === 'top') window.scrollTo(0, 0);
      return applied;
    },
```

改后（`:284-291`）：

```js
    // 相似整轮完成的应用入口：刷新一次，整轮完成一律回顶、明确不保位（GM-319、RUN-02）。
    // reordered 只决定完成通知文案（GM-320），不参与滚动判定——完成即回顶，与是否重排无关。
    // 返回刷新真实结果（Promise<boolean>）：会话只认 true 才算已应用。
    async applySimilarityCompletion() {
      const applied = await this.refreshView();
      if (applied) window.scrollTo(0, 0);
      return applied;
    },
```

调用方同步（`:169-171`，形参已无用途故一并去掉，不留未用形参）：

```js
    // R2-B06：完成事实的应用走同一条刷新链；整轮完成一律不保位（GM-319、RUN-02）。
    // 回调返回真实 Promise 结果：会话按它决定是否写游标／发完成通知（失败会在正常入口重试）。
    this.offApplied = this.$similarity?.subscribeApplied(() => this.applySimilarityCompletion());
```

同文件 `:83` 的 import 去掉 `refreshPositionOf`：`import { anchorWorkOf, viewQuery } from './waterfall-model.js';`

### 2.2 `src/web/waterfall/waterfall-model.js`

改前 `:30-35`（整段删除，含那段与原件相反的注释）：

```js
// 刷新后的位置语义（唯一判定处）：完成事实里确实发生整轮重排 → 不保位（回顶，GM-319：
// 「明确不保持当前滚动/观看锚点」）；完成但未重排、以及普通后台更新（无完成事实）→ 保位
// （GM-051/GM-250、RUN-02）。调用方只执行返回的动作名，不各自再判 reordered。
export function refreshPositionOf(detail) {
  return detail?.reordered === true ? 'top' : 'keep';
}
```

改后：该段不存在（文件 5126 B → 4665 B）。删除理由＝已无消费者且语义错误：位置判定不再是「纯函数出动作名」，而是「整轮完成这一事实」本身，留在模型层只会再造一个与原件相反的权威。

### 2.3 删除两个测被删函数的单测

- `tests/unit/web/1068-keep-position.test.js`（4 例，全测 `refreshPositionOf`）已删。
- `tests/unit/waterfall/688-refresh-position.test.js`（3 例，同上）已删。

### 2.3b `tests/unit/waterfall/689-page-navigation.test.js:1-3`（见 §0）

改前：

```js
// B05 M5 整改 r4c（R2-B06）：跳页意图与加载更多共用一条执行链——在途槽、版本归属与
// 「仍是当前意图才提交」只判一处；重排位置语义不在此处（另有 refreshPositionOf）。
```

改后：

```js
// B05 M5 整改 r4c（R2-B06）：跳页意图与加载更多共用一条执行链——在途槽、版本归属与
// 「仍是当前意图才提交」只判一处；位置语义不在此处（整轮完成回顶见 688 e2e，
// 普通刷新保位见 1068 e2e）。
```

### 2.4 `tests/unit/web/1068-selection-wiring.test.js:2-5`

文件头指向已删文件的那行改成指向两个 e2e：

```js
// 分工：本文件钉会话函数语义（范围取自活勾选、零订阅不提交、补取每轮恰一次）；
// 页面调用点与「事件→会话→页面」装配见 tests/e2e/waterfall/688-completion-rescroll.spec.js
// （整轮完成一律回顶，reordered 两态）与 tests/e2e/waterfall/1068-keep-position.spec.js
// （普通后台刷新保位）。
```

## 3. e2e（本单核心证据）

### 3.1 新建 `tests/e2e/waterfall/688-completion-rescroll.spec.js`

1280×800；等 `document.documentElement.scrollHeight >= 1500`；滚到 600 并先断言 `scrollY === 600`（否则回顶断言是空转）；再推完成事实，断言 `scrollY === 0`。两段都做：

```js
  // ① 完成但未重排：旧实现按 reordered 判位置会保位，此段就是那条错的语义反证。
  await scrollTo600();
  await fireCompletion(completeRound({ reordered: false }));
  expect(..., '刷新后画面高度不变（回顶不是被夹到 0 的假象）').toBeGreaterThanOrEqual(1500);
  expect(await page.evaluate(() => window.scrollY), '完成但未重排同样不保位：整轮完成即回顶（GM-319）').toBe(0);

  // ② 完成且重排：同上，reordered 只影响通知文案（GM-320）。
  await scrollTo600();
  await fireCompletion(completeRound({ reordered: true }));
  expect(await page.evaluate(() => window.scrollY), '整轮重排完成必须回顶（GM-319）').toBe(0);
```

每段 `fireCompletion` 内先断言 `POST /api/waterfall/refresh` 增量恰 1（证明应用真的发生），再等两次 rAF 后读位置。

### 3.2 改 `tests/e2e/waterfall/1068-keep-position.spec.js`

删掉「非重排完成保位 600」那段错误语义；保留并落到真实非完成类入口——名单保存成功 → `onBlacklistChanged` → `refreshView`，全程不推 `similarity-complete`：

```js
  const before = refreshPosts.length;
  await page.getByTestId('filter-blacklist').click();
  await expect(page.getByTestId('blacklist-modal')).toBeVisible();
  await page.getByTestId('blacklist-input').fill('r7a_normal_refresh');
  await page.getByTestId('blacklist-add').click();
  await expect(page.getByTestId('blacklist-chip')).toHaveCount(1);
  await expect.poll(() => refreshPosts.length, { message: '名单保存成功必须驱动一次页面真实刷新' }).toBe(before + 1);
  ...
  expect(await page.evaluate(() => window.scrollY), '普通后台刷新必须保位（RUN-02）').toBe(600);
```

黑名单词取种子数据中不存在的值（`r7a_normal_refresh`），故重建后 18 张原样、高度不变，位置断言不是被内容变化挤走。

### 3.3 `artifacts/B05/m5/build/run-e2e-1068.ps1`

跑两个 spec；计数门槛由 `ok >= 1` 收紧为 `ok == 2`（两 spec 各 1 例，少一例＝有用例没跑，不算绿）。

## 4. 绿态输出（命令 + 实际输出）

```
PS> powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1
=== vite build ===
../../dist/web/index.html                   0.44 kB │ gzip:   0.32 kB
../../dist/web/assets/index-145R8WdG.css  770.74 kB │ gzip:  94.41 kB
../../dist/web/assets/index-BnQcFc53.js   409.88 kB │ gzip: 121.83 kB
✓ built in 26.54s
=== vite exit: 0 ===
=== playwright: 688-completion-rescroll + 1068-keep-position ===

Running 2 tests using 2 workers

  ok 2 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:33:1 › 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (971ms)
  ok 1 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:24:1 › 1068 普通后台刷新保位：非完成类刷新不滚动（真实装配链，删掉保位即红） (1.1s)
=== summary: ok=2 not ok=0 ===
```

退出码 0。（`ok N` 的序号随两个 worker 完成先后变化，与本单无关；两例都出 `ok`。）

## 5. 变异反证（仓外副本 `D:\tmp\r275-mut-r7a`，各变异独立重建 dist/web 后跑）

### 5.1 变异 A：删掉 `if (applied) window.scrollTo(0, 0);`

两 spec 同跑（`mut.log`）：

```
Running 2 tests using 2 workers

  ok 1 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:24:1 › 1068 普通后台刷新保位：非完成类刷新不滚动（真实装配链，删掉保位即红） (1.8s)
  x  2 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:33:1 › 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (1.7s)
```

688 单跑红行（`error-context.md`）：

```
Error: 完成但未重排同样不保位：整轮完成即回顶（GM-319）
expect(received).toBe(expected) // Object.is equality
Expected: 0
Received: 600
```

### 5.2 变异 B：在 `refreshView` 成功分支加回 `window.scrollTo(0, 0);`（普通刷新也回顶）

保留 `applySimilarityCompletion` 的回顶，只污染普通刷新链，两 spec 同跑（`mutB.log`）：

```
Running 2 tests using 2 workers

  ok 1 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:33:1 › 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (992ms)
  x  2 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:24:1 › 1068 普通后台刷新保位：非完成类刷新不滚动（真实装配链，删掉保位即红） (1.1s)
```

1068 红行（`error-context.md`）：

```
Error: 普通后台刷新必须保位（RUN-02）
expect(received).toBe(expected) // Object.is equality
Expected: 600
Received: 0
```

结论：两个 spec 各自守一条原件义务，互不代替——A 只打 688（回顶缺失），B 只打 1068（保位被破坏）。删除 `window.scrollTo` 时 1068 仍绿是必然：1068 走的普通刷新链本就无滚动调用，这正是它要断言的事实。

## 6. gate

### 6.1 `node --test`（末四行）

```
ℹ pass 1077
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
```

（`tests 1078`；删掉的两个单测合计 7 例已不在集合内，无新增失败。）

### 6.2 `node tools/export-contract.mjs`

```
SNAPSHOT modules=228 seq=28/30 missing=2 state=0 out=artifacts/B05/m5/build/contract-snapshot.json
  missing seq: 124,125
```

`seq=` 仍 `28/30`：688 由 `tests/e2e/waterfall/688-completion-rescroll.spec.js` 承担，1068 由 `1068-keep-position.spec.js`（e2e）＋`1068-selection-wiring.test.js`（单测）承担；缺的 124/125 是派单写明的「不涉及」两行。

### 6.3 `rg -n "refreshPositionOf" src/ tests/`（判据 4）

```
PS> rg -n "refreshPositionOf" src/ tests/
PS> echo $LASTEXITCODE
1
```

0 命中。该结果依赖 §0 那行注释的改动：`689-page-navigation.test.js` 原文提及 `refreshPositionOf`，
不改则此处为 1 命中（命中是注释，不是调用）。

### 6.4 单文件体积（`CODE_COUNT=0`）

```
PS> $ext='.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html'
PS> @(Get-ChildItem src,tests -Recurse -File | Where-Object { $ext -contains $_.Extension -and $_.Length -gt 20000 }).Count
0
```

涉改文件体积：`WaterfallPage.vue` 19070 B、`waterfall-model.js` 4665 B、
`688-completion-rescroll.spec.js` 4719 B、`1068-keep-position.spec.js` 3947 B。

### 6.5 四校验器末行

```
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=1104
```

## 7. 五项自证

1. **功能完整**：RUN-02／GM-319 的义务段（「整轮完成不保位」「普通非该事件后台更新仍保位」）各有一条可运行 e2e：`688-completion-rescroll.spec.js`（`ok 1`，含 reordered 两态）与 `1068-keep-position.spec.js`（`ok 2`）。两份变异反证证明这两条用例真的在守这两条义务（§5）。seq 688／1068 归属见 §6.2，`seq=28/30` 不变。
2. **模块化**：位置判定从「模型层纯函数出动作名」收回「页面在完成事实入口直接回顶」，少一个跨层判定点；`WaterfallPage` 仍只依赖 `waterfall-model.js` 的两个导出（`anchorWorkOf`、`viewQuery`），依赖方向未变、无深引用。单文件 19070 B 与 4665 B 均低于 20 KB。状态纪律：本单未新增任何模块级可变状态，无 `extends`。
3. **禁止补丁套补丁**：不是新增旁路或兼容层，而是删掉错误权威（`refreshPositionOf`）并让唯一入口 `applySimilarityCompletion` 承载原件语义；`refreshView` 仍是唯一刷新链，没有第二套滚动策略。
4. **禁止给不存在的东西加判定**：`refreshPositionOf` 删除后无调用方残留（`rg` 0 命中）；未为「以后可能重排」留回退分支，`reordered` 不再进入滚动判定；`applySimilarityCompletion` 去掉未用形参。
5. **必须留下良好的修改空间**：同一事实（完成即回顶）只在 `applySimilarityCompletion` 一处表示，`refreshView` 不重复；改回顶策略只动一行。测试侧同样一处一义：688 只测完成回顶，1068 只测普通刷新保位。
