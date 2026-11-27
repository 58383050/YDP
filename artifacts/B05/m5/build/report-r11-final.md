# B05 M5 收尾（r11-final）

日期：2026-11-21
范围：生产接线补 `view`；撤销分页载荷多余字段 `strict`；同步两条断言。
结论：三个目标文件全绿；全量 `node --test` 1193 / pass 1192 / **fail 0** / skip 1；单文件 >20000 B 的代码文件 count=0。

## ① 改动

本单共 4 个 hunk（任务口径「三件」，第 3 件的两条断言分别为 1 个 hunk）。
说明：`src/server/waterfall/snapshot.js` 与 `tests/unit/similarity/689-reordered-strict.test.js` 在 git 中为 untracked，`src/server/main.js` 本身含 B05 M4/M5 既有未提交改动，因此 `git diff` 不能隔离本单改动；以下按本单 before/after 呈现。

### 1. `src/server/main.js:227-232`：生产接线补 `view`

before：
```js
const similarityDomain = createSimilarityDomain({
  db,
  crawlRepo,
  waterfallFoundation: { repository: waterfallDomain.repository, orderProjection: waterfallDomain.orderProjection },
  identityRepo: repo,
  coverProvider: null,
  publish: publishWaterfall,
  clock,
});
```

after：
```js
const similarityDomain = createSimilarityDomain({
  db,
  crawlRepo,
  waterfallFoundation: {
    repository: waterfallDomain.repository,
    orderProjection: waterfallDomain.orderProjection,
    // 相似域 orderOf 经 waterfallFoundation.view 读视图当前模式；漏传即回退持久偏好。
    view: waterfallDomain.view,
  },
  identityRepo: repo,
  coverProvider: null,
  publish: publishWaterfall,
  clock,
});
```

`waterfallDomain.view` 由 `domain.js` 既有返回面提供（`return { repository, orderProjection, view, ... }`），无新增构造。

### 2. `src/server/waterfall/snapshot.js:30`：删除分页载荷字段

before：
```js
      pageCountConfirmed: snapshot.pageCountConfirmed,
      strict: snapshot.filter?.strict ?? null,
      items: slicePage(snapshot.items, page),
```

after：
```js
      pageCountConfirmed: snapshot.pageCountConfirmed,
      items: slicePage(snapshot.items, page),
```

### 3. `tests/unit/similarity/689-reordered-strict.test.js:128-129`

before：
```js
  const actualMode = view.buildView({ strict: 'lenient' }).strict;
  assert.equal(actualMode, 'lenient');
```

after：
```js
  view.buildView({ strict: 'lenient' });
  const actualMode = view.currentStrictOf();
  assert.equal(actualMode, 'lenient');
```

判据不变（视图当前模式可读），读法与生产消费方（`wiring/similarity.js:55`）一致。

### 4. `tests/unit/platform/works-metadata.test.js:107`

before：
```js
  assert.deepEqual(Object.keys(meta).sort(), ['applyTagsFromVisit', 'applyVisit']);
```

after：
```js
  assert.deepEqual(Object.keys(meta).sort(), ['applyTagsFromVisit', 'applyVisit', 'getMeta']);
```

`getMeta` 有唯一真实调用方：`src/server/waterfall/repository.js:87`（`cardOf` 读标签），不是无调用方公开面。

## ② 三个文件跑测

### `node --test tests/unit/similarity/689-reordered-strict.test.js`
```text
✔ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false (28.5366ms)
✔ 689 严格模式：可见序真变化 → reordered=true (21.952ms)
✔ 689 B04 remediation: persistent strict but actual lenient, visible [2,3,4] twice -> reordered=false (46.4097ms)
✔ 689 orderKeys 缺省按浏览模式取数：严格模式排除已下载 (0.2471ms)
✔ 689 视图显式 strict 与 runner 缺省取数得到同一可见序 (0.3636ms)
✔ 689 wiring: view lenient overrides persisted strict for both orderOf calls -> reordered=false (196.4314ms)
ℹ tests 6
ℹ suites 0
ℹ pass 6
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 727.184
```

### `node --test tests/unit/platform/works-metadata.test.js`
```text
✔ 604 (1) 变则更新：再次访问标签不同 → 库内值更新；65 无历史表（单行覆盖） (100.8825ms)
✔ 604 (3) 平台未提供的字段不清空：缺 tags 的访问保留原值 (95.7911ms)
✔ 611 (1)(2)/610 标签只落最高优先源：Y>D>P；非最高源写入不生效、无跨源合并、无辅助表 (107.6323ms)
✔ 610 P 为有效最高源时依序取用（Y/D 均永久失效 → P） (102.7634ms)
✔ 613 (1)(2)(4) 标签侧永久失效：既有标签保留、不补抓；暂时故障不进入本场景 (100.4931ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 651.5544
```

### `node --test tests/integration/waterfall/routes.test.js`
```text
✔ 696 资源管理器定位 (188.5729ms)
✔ M1 端点：GET /api/waterfall、GET /page、POST /refresh (1215.0607ms)
ℹ tests 2
ℹ suites 0
ℹ pass 2
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1745.9748
```

## ③ 全量

`node --test`（在全部改动落盘后重跑）末段：
```text
ℹ tests 1193
ℹ suites 0
ℹ pass 1192
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 34683.1261
```

## ④ 生产接线两段对照（有 view / 无 view）

脚本：`%TEMP%\b05m5-wiring-proof.mjs`（仓库外临时脚本）。按 `main.js:224-232` 的原样参数构造
`createSimilarityDomain`，仅切换是否传入 `view: waterfallDomain.view`；`orderProjection` 只包一层记录器（转发同一实现）。
夹具：真实 `createWaterfallEnv`（临时真库 + 真 `createWaterfallDomain`）；场景与 689 wiring 用例同型：
1 个已发布作品、已被下载且原图缺失（lenient 隐藏、strict 保留），持久偏好设为 `strict`，视图显式 `buildView({ strict: 'lenient' })`。

实际输出：
```text
=== CASE A: view included (main.js after fix) ===
view.currentStrictOf() = "lenient"
round.status = completed, reordered = false
orderOf calls = 2
  call#1 hasOwn(strict)=true strict="lenient" visibleWorkIds=[]
  call#2 hasOwn(strict)=true strict="lenient" visibleWorkIds=[]

=== CASE B: view omitted (main.js before fix) ===
view.currentStrictOf() = "lenient"
round.status = completed, reordered = false
orderOf calls = 2
  call#1 hasOwn(strict)=false strict=undefined visibleWorkIds=[1]
  call#2 hasOwn(strict)=false strict=undefined visibleWorkIds=[1]
```

结论：有 `view` 时 runner 两次 `orderOf` 入参都带 `strict="lenient"`（可见序为空，符合 lenient）；
无 `view` 时两次都不带 `strict`（`undefined`），落回持久偏好 `strict`，可见序为 `[1]`——即修复前的缺陷形态。

`view` 传递面的静态证据：
```text
$ rg -n "currentStrictOf|waterfallFoundation.view" src/server/main.js src/server/wiring/similarity.js
src/server/wiring/similarity.js:55:        const strict = waterfallFoundation.view?.currentStrictOf();
src/server/main.js:230:    // 相似域 orderOf 经 waterfallFoundation.view 读视图当前模式；漏传即回退持久偏好。

$ rg -n "waterfallFoundation:|view: waterfallDomain.view" src/server/main.js
227:  waterfallFoundation: {
231:    view: waterfallDomain.view,
```

## ⑤ 撤销 `strict` 载荷前后：`routes.test.js`

before（FAIL，载荷键集多出 `strict`）：
```text
✖ M1 端点：GET /api/waterfall、GET /page、POST /refresh (1153.5027ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected
  ...
  actual: [ 'anchor', 'items', 'page', 'pageCount', 'pageCountConfirmed', 'pageCountKnown', 'pageSize', 'strict', 'totalKnown', 'version', 'viewId' ],
  expected: [ 'anchor', 'items', 'page', 'pageCount', 'pageCountConfirmed', 'pageCountKnown', 'pageSize', 'totalKnown', 'version', 'viewId' ],
```

after（PASS，未改 `routes.test.js`）：
```text
✔ M1 端点：GET /api/waterfall、GET /page、POST /refresh (1215.0607ms)
ℹ tests 2
ℹ pass 2
ℹ fail 0
```

## ⑥ 最高要求 2—5 自证

- **第 2 条（模块化）**：四项子条均未新增负担——① 依赖面：`main.js` 仍是组合根，只把 `createWaterfallDomain` 既有导出实例多传一个字段；`wiring/similarity.js` 未改，仍只经 `waterfallFoundation` 导出面取数，无新的深引用；② 单一职责：四个文件职责不变（装配 / 视图快照 / 用例 / 用例），无「顺手」输出；③ 组合优先：无新增 `extends`，依赖仍经 `createSimilarityDomain(deps)` 参数注入；④ 状态纪律：无新增模块级可变状态，`currentStrict` 仍是 `view.js` 工厂闭包内实例状态。单文件体积：`main.js` 18941 B、`snapshot.js` 5269 B、两个用例 12779 B / 6009 B；代码扩展名 `>20000 B` count=0。
- **第 3 条（禁止补丁套补丁）**：视图当前模式只有一处权威实现——`view.currentStrictOf()`；`wiring/similarity.js` 消费它，用例改读同一方法，分页载荷不再复制该事实。无覆写、无旁路、无兼容层。
- **第 4 条（不给不存在的东西加判定）**：删除的 `strict` 是 HTTP 响应字段但无消费方——前端 `wf.strict` 来自 `src/web/shell/store.js:341` 的本地 UI 状态，`WaterfallPage.vue:316` 只把它作为**请求体**发送，不从响应读回；本单未新增任何公开面、校验或不可达分支。`getMeta` 的保留是恢复既有真实调用方（`repository.js:87`），不是新增无调用方面。
- **第 5 条（良好修改空间）**：模式事实回到单一表示（视图实例状态），生产消费方与用例同读 `currentStrictOf()`；未来改模式读取只动 `view.js` 一处，组合根只在装配处多一行。同一事实不再在「实例状态 + 分页载荷」两处表示。

## ⑦ 门禁数字

```text
node --check src/server/main.js        -> check_exit=0
代码文件 >20000 B（hook 扩展名口径）   -> count=0
src/server/main.js                     -> 18941 B
```

## 观察项（不阻断本单）

- `snapshot.filter` 在删除载荷后已无读取方（`freeze` 仍写入该字段）。彻底移除需改 `view.js` 的 `store.freeze(cards, { strict }, ...)` 调用面，超出本单可写范围；留待下次触碰 `view.js` 时一并收掉。
- 仓库内个别文件行尾混用，PowerShell `Get-Content` 与 `rg -n` 行号可能不一致；本报告行号一律取 `rg -n`。
