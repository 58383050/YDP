# B09 施工整改 r20（N24 残留：勾选失败提示被检索提示掩盖）

## 结论

B09_REMEDIATION_R20: DONE 1 / PARTIAL 0

## 一、N24 残留 · 红 → 绿

红态（`node --test --test-timeout=60000 tests/unit/web/525-selection-message-visible.test.js`，修复前）：

```text
✖ 525 检索 note 与勾选失败同时出现时，提示位两者都可见
✖ 525 检索失败与勾选失败同时出现时，两类事实都不被吞掉
✖ 525 单个事实出现时提示位保持原文，不产生多余分隔
✔ 525 PanelHeader 模板把提示文本原样渲染为可见状态行
ℹ tests 4 / pass 1 / fail 3
AssertionError [ERR_ASSERTION]: 提示文本必须由唯一的 messageText 组合
```

红态渲染文本（`node D:/tmp/b09-fx20/visible.mjs`，旧绑定 `search.error || search.note || selectionError`）：

```text
旧绑定（优先级）渲染文本: "命中 3 位，无法唯一确定"
旧文本含勾选失败: false
```

绿态（修复后同命令）：

```text
✔ 525 检索 note 与勾选失败同时出现时，提示位两者都可见
✔ 525 检索失败与勾选失败同时出现时，两类事实都不被吞掉
✔ 525 单个事实出现时提示位保持原文，不产生多余分隔
✔ 525 PanelHeader 模板把提示文本原样渲染为可见状态行
ℹ tests 4 / pass 4 / fail 0
```

```text
新绑定（messageText）渲染文本: "命中 3 位，无法唯一确定；勾选未保存"
新文本含检索提示: true
新文本含勾选失败: true
```

修法：模板 `:message="messageText"`（`ArtistPanel.vue:18`）；新增唯一组合点 `messageText()`（`:177-180`），把已有的 `search.error`／`search.note`／`selectionError` 三段非空文本以 `；` 连接。提示位仍是 `PanelHeader` 的单个状态行（`data-testid="panel-search-message"`，模板原样渲染 `message`），一条消息即可同时表达两类事实；不再用「谁优先」压掉另一方。勾选失败仍只由 `selectionFeedback` 在 `failed.length > 0` 时写入（`:337-339`）。

## 二、改动面

| 文件 | 变化 |
|---|---|
| `src/web/artist-panel/ArtistPanel.vue` | 16259 B → 16492 B（+233）：模板绑定改 `messageText`（`:18`）；新增 `messageText` 组合（`:177-180`） |
| `tests/unit/web/525-selection-message-visible.test.js` | 新增 3611 B：note＋勾选失败同见、error＋勾选失败同见、单事实原文、PanelHeader 模板渲染 vnode 断言 |
| `src/web/artist-panel/panel-selection.js` | 1641 B，未改（失败契约仍 `{ok,failed}`） |

## 三、回归 / Gate

| 项 | 命令 | 实际输出 |
|---|---|---|
| 定向新用例 | `node --test --test-timeout=60000 tests/unit/web/525-selection-message-visible.test.js` | `tests 4 / pass 4 / fail 0` |
| 525 单面 | `node --test --test-timeout=60000 <9 个 525-*.test.js>` | `tests 42 / pass 42 / fail 0` |
| B09 定向 | 39 文件（`tests/unit/misc-search`＋`tests/unit/web 52[2-6]-*`＋`tests/integration/misc-search`） | `tests 168 / pass 168 / fail 0` |
| B03 侧栏 | 19 文件（`*artist*`／`*panel*`／`525-*`／`526-*`／`store.test.js`） | `tests 66 / pass 66 / fail 0` |
| 全量 | `node --test --test-timeout=60000` | `tests 1593 / pass 1592 / fail 0 / skipped 1` |
| 体积 | 11 扩展名 `>20000` 计数 | `CODE_COUNT=0`；`ArtistPanel.vue 16492 B`；`panel-selection.js 1641 B` |
| 校验器 | 四命令末行 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B09`；`PASS ZERO-READER keys=1321` |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-fx20/contract.json --seqs 522-526` | `SNAPSHOT modules=286 seq=71/5 missing=0 state=1` |

反向检查：检索 note 单独出现时仍原样显示（新用例第三条断言 `命中 3 位，无法唯一确定`）；检索失败时 `emptyState()` 仍只看 `search.error`（`ArtistPanel.vue:170-173`），重试仍由会话保存的 form 决定（`artist-search.js:196-201`），既有 525 套件 42/42 未退化。

## 四、五项表态

1. **功能完整**：N24 残留的可见性由新用例 4/4 绿态与 `D:/tmp/b09-fx20/visible.mjs` 旧/新渲染文本对照证明（旧 `false`、新 `true`）；note 单独与 error 重试语义由 525 全套 42/42 保持。
2. **模块化**：`messageText` 是既有三段状态的派生视图（`ArtistPanel.vue:177-180`），不新增状态、不新增 import、不新增 `extends`；检索会话仍只由 `artist-search.js` 持有。
3. **禁止补丁套补丁**：提示文本只有一个组合点 `messageText`（`:177-180`），旧优先级表达式已删除（`rg` 中 `:message=` 仅剩一处 `messageText`）；没有第二套显示分派。
4. **禁止给不存在的东西加判定**：组合只对真实存在的三段状态做非空过滤，不写占位文案、不加回退分支；`selectionError` 仍只由真实失败结果写入（`:337-339`）。
5. **良好的修改空间**：要调整提示顺序或分隔符只改 `messageText` 一处；检索状态与勾选反馈各自独立来源，展示组合不反向污染任何状态。
