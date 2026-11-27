# B09 施工一审增量 r17

## §0 审核对象与指纹

审核对象＝r16 判出的 N13 整改（`artifacts/B09/build/report-b09-remediation-r15.md`，自述 `DONE 1 / PARTIAL 0`，只作线索）。上一轮一审＝`artifacts/B09/review/B09-build-first-r16.md`（`PASS 6 / FAIL 1`；N13：URL 识别失败后「重试」退化为名称检索）。

实测指纹（SHA-256 前 16 位）：

| 字节 | SHA-256 前 16 | mtime | 文件 |
|---:|---|---|---|
| 19955 | `88075C9FD8C31E2C` | 11-24 04:02:18 | `src/web/artist-panel/ArtistPanel.vue` |
| 5759 | `6690EA1E7C974506` | 11-09 19:49:56 | `src/web/artist-panel/PanelHeader.vue`（未改） |
| 3630 | `F56E79DD43C2C4BF` | 11-24 04:00:00 | `tests/unit/web/525-artist-submit-form.test.js`（新增） |
| 6863 | `262F222C4DA82651` | 11-24 04:01:37 | `tests/unit/web/525-artist-focus.test.js` |
| 4161 | `59DD8C815141BA28` | 11-24 04:01:40 | `tests/unit/web/525-artist-focus-lifecycle.test.js` |
| 5386 | `B2E8BE797EB0F386` | 11-24 04:01:38 | `tests/unit/web/525-artist-search-ownership.test.js` |

改动面：`src/web/artist-panel/` 只有 `ArtistPanel.vue` 有新 mtime；`PanelHeader.vue` 及其余侧栏组件未改。`src/server/misc-search/**`、`src/shared/**`、`src/web/misc-search/**` 本轮无改动。新增用例是 N13 的红→绿载体；三份既有 harness 只补 `submit` 注入，不构成产品旁路。

## §1 逐条实测

### 1.1 N13 原反例（闭合）

提交形态已收敛到一处纯分派：

- `src/web/artist-panel/ArtistPanel.vue:268-275`：`onSubmit` 只处理异常筛选退出，随后调用 `submit(text)`。
- `ArtistPanel.vue:272-275`：`submit` 对 `asHttpUrl(term)` 做**一次**判定；URL 走 `identifyByUrl`，其余走 `applySearch`。
- `ArtistPanel.vue:398`：`retry` 不再直接调用 `applySearch`，改为 `submit(this.appliedTerm, this.focusId)`。
- `ArtistPanel.vue:314,395,441`：点击请求、挂载恢复、退出异常筛选也都走同一 `submit`。

自跑 `node D:/tmp/b09-r17-probe.mjs`（真实 `ArtistPanel.vue` 方法切片、真实 `asHttpUrl`，fetch 时序由探针控制）：

```text
url.retry {"urls":["/api/identify","/api/identify","/api/identify"],"methods":["POST","POST","POST"],"state":{"term":"https://example.com/artworks/1","err":"","busy":true,"seq":3,"hits":null,"focusId":null},"secondRetry":"/api/identify"}
shape.Y:777 {"urls":["/api/artist-panel?q=Y%3A777","/api/artist-panel?q=Y%3A777"],"state":{"term":"Y:777","err":"","busy":true,"seq":2,"hits":[],"focusId":null}}
shape.777 {"urls":["/api/artist-panel?q=777","/api/artist-panel?q=777"],"state":{"term":"777","err":"","busy":true,"seq":2,"hits":[],"focusId":null}}
shape.12345 {"urls":["/api/artist-panel?q=12345","/api/artist-panel?q=12345"],"state":{"term":"12345","err":"","busy":true,"seq":2,"hits":[],"focusId":null}}
shape.YID:99 {"urls":["/api/artist-panel?q=YID%3A99","/api/artist-panel?q=YID%3A99"],"state":{"term":"YID:99","err":"","busy":true,"seq":2,"hits":[],"focusId":null}}
```

URL 失败后连续两次重试仍是 `POST /api/identify`；名称、裸 UID、PID、YID 形态均保持在 `/api/artist-panel?q=...`。**N13 原反例闭合。**

新增用例 `tests/unit/web/525-artist-submit-form.test.js` 的 3 条同名场景实跑 `3/3` 通过（含 URL→名称→URL 交错）。

### 1.2 形态判定单一性

自跑：

```text
rg -n "asHttpUrl" src/web/artist-panel/ArtistPanel.vue src/web/artist-panel/*.js src/web/artist-panel/*.vue
→ src/web/artist-panel/ArtistPanel.vue:81    import
→ src/web/artist-panel/ArtistPanel.vue:274   asHttpUrl(term) !== null ? identifyByUrl : applySearch
→ src/web/artist-panel/panel-model.js:8      export function asHttpUrl(text)

rg -n "submit\(" src/web/artist-panel/ArtistPanel.vue
→ 270 onSubmit；272 定义；314 onFocusRequest；395 restoreSearch；398 retry；441 leaveException
```

`asHttpUrl` 在组件内只有 `:274` 一次调用；`retry` 不再含 URL 分支，只把 `appliedTerm` 交回同一 `submit`。`appliedTerm` 是该次请求的稳定身份，重试时用同一个纯函数重新投影提交形态，不是第二套判定。**形态判定单一性成立。**

### 1.3 交错与副作用

同一探针的其余输出：

```text
interleave {"urls":["/api/identify","/api/identify","/api/artist-panel?q=Y%3A777","/api/artist-panel?q=Y%3A777","/api/identify","/api/identify"],"retryKinds":["/api/identify","/api/artist-panel?q=Y%3A777","/api/identify"]}
invalid {"asHttpUrl":"null","urls":["/api/artist-panel?q=https%3A%2F%2F","/api/artist-panel?q=https%3A%2F%2F"]}
empty {"calls":0,"before":0,"refreshCount":1,"state":{"term":"","err":"","busy":false,"seq":1,"hits":null,"focusId":null}}
last.https://->Y:777 {"urls":["/api/identify","/api/artist-panel?q=Y%3A777","/api/artist-panel?q=Y%3A777"]}
last.Y:777->https:// {"urls":["/api/artist-panel?q=Y%3A777","/api/identify","/api/identify"]}
retry.race {"urls":["/api/identify","/api/identify","/api/artist-panel?q=Y%3A777"],"state":{"term":"Y:777","err":"","busy":false,"seq":3,"hits":[7],"focusId":null},"focused":[7]}
```

- URL 与名称交错失败时，各自重试保持原形态，互不串。
- `https://` 不能被 `new URL` 解析，按现有唯一分类器归入非 URL 形态；初次提交与重试都走 `/api/artist-panel?q=https%3A%2F%2F`。这是输入分类器的既有边界，不是 N13 的串形回归（见 §3 O2）。
- 空词没有在途请求，`retry` 走 `refresh`（探测 `calls:0, refreshCount:1`），不会发检索。
- 连续两次不同形态提交后，重试只认最后一次 `appliedTerm`。
- 重试期间又提交新词，新提交 `seq=3` 生效；旧重试失败不覆盖 `hits:[7]`、错误或忙态。

另以 `node D:/tmp/b09-r17-unreachable.mjs` 验证「语法合法但站点不可达」的 URL：

```text
{"asHttpUrl":"https://foo/","urls":["/api/identify","/api/identify"],"methods":["POST","POST"],"state":{"term":"https://foo","err":"识别失败，请重试","busy":false,"seq":2,"identify":null}}
```

该 URL 初次提交与重试均为 `POST /api/identify`，没有退化为名称检索。**副作用面通过。**

### 1.4 回归与 gate

| 项 | 命令 | 末行／实数 | exit |
|---|---|---|---|
| B03 侧栏回归（15 文件） | `node --test --test-timeout=60000 @files` | `tests 51 / pass 51 / fail 0 / skipped 0` | 0 |
| B09 定向（36 文件） | `rg --files tests \| rg '52[2-6]'` 后 `node --test` | `tests 154 / pass 154 / fail 0 / skipped 0` | 0 |
| N13 新用例 | `node --test tests/unit/web/525-artist-submit-form.test.js` | `tests 3 / pass 3 / fail 0` | 0 |
| 全量 unit＋integration | `node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 1451 / pass 1450 / fail 0 / skipped 1`（34.18 s） | 0 |
| 单文件体积（11 扩展名，`src`＋`tests`） | node 递归扫描 `>20000` | `SCANNED=723 / COUNT=0`；MAX 19992 `tests/e2e/waterfall/waterfall.spec.js`（非 B09） | — |
| `verify-batch-plan` | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `verify-schedule` | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `verify-batch-table B09` | `node tools/verify-batch-table.mjs B09` | `SKIP T6 无 fill.json`／`统计：（待填） 5`／`PASS BATCH-TABLE B09` | 0 |
| `verify-readers` | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1304` | 0 |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-r17-contract.json --seqs 522-526` | `SNAPSHOT modules=282 seq=70/5 missing=0 state=1` | 0 |

本域 gate 全绿；未出现 similarity／waterfall 归属失败。

## §2 新增缺陷

本轮未见新增阻断。N13 原反例已由独立探针和 3 条新用例闭合；形态分派只有 `ArtistPanel.vue:274` 一处，`retry` 不再自判 URL；交错、空词、不同形态连续提交、重试期间再提交均无串形或旧错误残留。

## §3 结构与五条最高要求

### 3.1 结构四条（全量重判）

1. **依赖接口不依赖实现：PASS。** 本轮未新增 import／导出；`ArtistPanel.vue:96` 仍只消费 `artist-focus.js` 的公开订阅函数，未读其内部 Set。`src/web/artist-panel/` 其余文件零改动。
2. **单一职责（共灭）：PASS。** 移走「提交形态」→ `submit:272-275`、`identifyByUrl`／`applySearch` 的分流、`onSubmit`／`onFocusRequest`／`restoreSearch`／`retry`／`leaveException` 五处调用一起失效；移走「检索归属」→ `beginSearch` 与响应守卫一起失效。两者不牵动列表排序、选择或来源浮层。`submit` 只回答「该次请求是 URL 还是文本」，不是把两个独立问题混在一起。
3. **组合优先于继承：PASS。** `rg -n "\bextends\b" src/web/artist-panel src/web/misc-search src/server/misc-search src/server/wiring/misc-search.js` 零命中（exit 1）。
4. **状态纪律：PASS。** `rg -n "@state-holder"` 唯一命中 `src/web/misc-search/artist-focus.js:4`；快照 `state=1`、`stateHolders=[artist-focus.js:4]`。`searchSeq`、`searchIntentHandled`、`appliedTerm`、`busy` 均为组件实例字段；`submit` 无模块级状态。**20 KB：** `COUNT=0`，`ArtistPanel.vue` 19955 B（余量 45 B）。

### 3.2 五条最高要求逐条表态

1. **功能完整：PASS。** N13 的 URL 失败重试有独立探针与用例证据；名称／UID／PID／YID 形态、交错、不可达 URL 与空词均有实测；B09 定向 154/154，全量 1450 pass／0 fail。
2. **模块化：PASS。** 四子条见 §3.1；`submit` 是组件内纯分派，领域测试仍可脱离 UI 运行。
3. **禁止补丁套补丁：PASS。** `asHttpUrl` 只在 `submit` 一处调用；`retry` 复用同一入口，未新增 URL 特判、覆写或兼容层。
4. **禁止给不存在的东西加判定：PASS。** `submit` 的 URL 分支有真实 `POST /api/identify` 消费者，非 URL 分支有真实检索消费者；无无调用方公开面或不可达回退。
5. **必须留下良好的修改空间：PASS。** 形态事实单一表示；后续修改提交分类只动 `submit` 或 `asHttpUrl`，不需要再同步 `onSubmit`、`retry`、挂载恢复与异常退出四处。

### 3.3 观察（非阻断）

- **O1 体积余量：** `ArtistPanel.vue` 19955 B，距 20000 只剩 45 B；后续任何加行都必须先按功能边界拆分，不得再压缩注释绕线。
- **O2 非法字符串的分类边界：** `https://`、`https:// example.com`、`http://[::1` 均被 `asHttpUrl` 判为非 URL，提交与重试按名称检索处理。该分类器是既有单一入口，本轮未改变；若产品要求「看起来像 URL 但语法非法」时明确报链接错误，应另立需求，不能在本轮用旁路修补。
- **O3 既有搜索错误共用：** `searchError` 仍同时承载检索失败与勾选保存失败；本轮只验证了它的重试形态，不改变其错误分类。若勾选失败时也显示「重试」，该路径仍会重放 `appliedTerm`，属既有行为观察，不在 N13 声明面。
- **O4 批次表：** B09 仍 `SKIP T6 无 fill.json`（`统计：（待填） 5`），按第一段收口判据不阻断。
- **O5 操作披露：** 探针与全量输出只在 `D:/tmp/`；工作树本轮只写本报告。未跑构建、e2e／Playwright、`npm test`、全树 `git status`／`git diff`。

B09_BUILD_REVIEW: PASS 4 / FAIL 0
