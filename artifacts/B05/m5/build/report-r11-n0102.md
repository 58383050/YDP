# B05 M5 整改报告 r11-n0102：N-01 删除无人传入的注入 ＋ N-02 标签解析收回元数据域

改动文件（共 3 个，均为允许写路径）：

- `src/server/waterfall/repository.js`（13658 B）
- `src/server/platform/works/metadata.js`（3504 B）
- `tests/unit/platform/works-metadata.test.js`（6621 B）

未跑构建、未提交。其余目录未写。

## ① 改动 diff

### 1.1 `repository.js`（N-01 形参 ＋ N-02 读法）

```
--- a/src/server/waterfall/repository.js
+++ b/src/server/waterfall/repository.js
@@ -10,10 +10,10 @@ import { createMetadata } from '../platform/works/metadata.js';
-export function createWaterfallRepository({ db, gates, roundIds, libraryRepo, priority, crawlRepo, versions, availability, metadata }) {
-  const versionsRepo = versions ?? createVersions(db);
-  const availabilityRepo = availability ?? createAvailability(db);
-  const metadataRepo = metadata ?? createMetadata(db, { priority });
+export function createWaterfallRepository({ db, gates, roundIds, libraryRepo, priority, crawlRepo }) {
+  const versionsRepo = createVersions(db);
+  const availabilityRepo = createAvailability(db);
+  const metadataRepo = createMetadata(db, { priority });
@@ -84,11 +84,8 @@ export function createWaterfallRepository({ db, gates, roundIds, libraryRepo, pr
     const sources = sourcesOf(workId);
     const versionRows = versionRowsOf(workId);
-    const meta = metadataRepo.getMeta(workId);
-    // 缺失（该作品无标签记录）＝空集；已有值必为 JSON.stringify 产物（work_meta 唯一写者
-    // = platform/works/metadata.js），读面不解析失败回空（第 4 项：不重复校验上游不变量）。
-    // getMeta 出料＝work_meta 存储行（下划线列），键名不得按驼峰读。
-    const tags = meta?.tags_json ? JSON.parse(meta.tags_json) : [];
+    // 标签取元数据域导出面 tagsOf（缺失＝空集），本文件不读 work_meta 列、不自行解析存储格式。
+    const tags = metadataRepo.tagsOf(workId);
```

### 1.2 `metadata.js`（对外投影 `tagsOf`，`getMeta` 退出导出面）

```
--- a/src/server/platform/works/metadata.js
+++ b/src/server/platform/works/metadata.js
@@ -13,6 +13,12 @@ export function createMetadata(db, { priority, now = Date.now } = {}) {
     return db.prepare('SELECT * FROM work_meta WHERE work_id = ?').get(workId);
   }
 
+  // 对外投影：标签只以数组出料，存储列名与序列化方式留在本域内。
+  function tagsOf(workId) {
+    const row = getMeta(workId);
+    return row?.tags_json ? JSON.parse(row.tags_json) : [];
+  }
+
@@ -54,5 +60,5 @@
-  return { getMeta, applyVisit, applyTagsFromVisit };
+  return { tagsOf, applyVisit, applyTagsFromVisit };
```

### 1.3 `works-metadata.test.js`（导出面断言 ＋ `tagsOf` 行为）

```
--- a/tests/unit/platform/works-metadata.test.js
+++ b/tests/unit/platform/works-metadata.test.js
@@ -104,5 +104,15 @@
-  assert.deepEqual(Object.keys(meta).sort(), ['applyTagsFromVisit', 'applyVisit', 'getMeta']);
+  assert.deepEqual(Object.keys(meta).sort(), ['applyTagsFromVisit', 'applyVisit', 'tagsOf']);
+});
+
+test('tagsOf 对外投影：有标签返回数组、无记录返回 []', (t) => {
+  const db = freshDb(t);
+  const workId = seedWorkWithSources(db, [{ source: 'Y', sourcePid: '1', contentKey: 'a' }]);
+  const metadata = createMetadata(db, { priority: createPriorityResolver(db) });
+  assert.deepEqual(metadata.tagsOf(workId), [], '无记录＝空集');
+  metadata.applyVisit({ workId, source: 'Y', tags: ['风景', '天空'], now: 2 });
+  assert.deepEqual(metadata.tagsOf(workId), ['风景', '天空'], '有标签＝数组');
+  assert.deepEqual(metadata.tagsOf('no-such-work'), [], '未知作品＝空集');
 });
```

## ② 三条 `rg` 实际输出

命令：`rg -n -F 'createWaterfallRepository(' src tests`

```
src\server\waterfall\repository.js:13:export function createWaterfallRepository({ db, gates, roundIds, libraryRepo, priority, crawlRepo }) {
src\server\waterfall\domain.js:22:  const repository = createWaterfallRepository({
```

调用点仍只有 `domain.js:22` 一处，形参里没有 `versions / availability / metadata`（该处只传 `db, gates, roundIds, libraryRepo, priority, crawlRepo`）。

命令：`rg -n "getMeta|tagsOf" src/server tests/`

```
src/server/waterfall/repository.js:87:    // 标签取元数据域导出面 tagsOf（缺失＝空集），本文件不读 work_meta 列、不自行解析存储格式。
src/server/waterfall/repository.js:88:    const tags = metadataRepo.tagsOf(workId);
src/server/platform/works/metadata.js:12:  function getMeta(workId) {
src/server/platform/works/metadata.js:17:  function tagsOf(workId) {
src/server/platform/works/metadata.js:18:    const row = getMeta(workId);
src/server/platform/works/metadata.js:28:      const existing = getMeta(workId);
src/server/platform/works/metadata.js:63:  return { tagsOf, applyVisit, applyTagsFromVisit };
tests/unit/platform/works-metadata.test.js:107:  assert.deepEqual(Object.keys(meta).sort(), ['applyTagsFromVisit', 'applyVisit', 'tagsOf']);
tests/unit/platform/works-metadata.test.js:110:test('tagsOf 对外投影：有标签返回数组、无记录返回 []', (t) => {
tests/unit/platform/works-metadata.test.js:114:  assert.deepEqual(metadata.tagsOf(workId), [], '无记录＝空集');
tests/unit/platform/works-metadata.test.js:116:  assert.deepEqual(metadata.tagsOf(workId), ['风景', '天空'], '有标签＝数组');
tests/unit/platform/works-metadata.test.js:117:  assert.deepEqual(metadata.tagsOf('no-such-work'), [], '未知作品＝空集');
```

`getMeta` 在 `src/server` 只剩 `metadata.js` 自身（定义 `:12`、`tagsOf` 内 `:18`、`applyVisit` 内 `:28`）；`repository.js` 0 命中。

命令：`rg -n "tags_json" src/server/waterfall src/server/platform/works/metadata.js`

`src/server/waterfall` 侧 0 命中；命中全部落在 `metadata.js`（`:19 / :23 / :30 / :35 / :37 / :38`）。跨域不再出现存储字段名。

## ③ 四个跑测输出

命令：`node --test tests/unit/platform/works-metadata.test.js`

```
✔ 604 (1) 变则更新：再次访问标签不同 → 库内值更新；65 无历史表（单行覆盖） (124.8385ms)
✔ 604 (3) 平台未提供的字段不清空：缺 tags 的访问保留原值 (120.857ms)
✔ 611 (1)(2)/610 标签只落最高优先源：Y>D>P；非最高源写入不生效、无跨源合并、无辅助表 (122.0649ms)
✔ 610 P 为有效最高源时依序取用（Y/D 均永久失效 → P） (120.7522ms)
✔ 613 (1)(2)(4) 标签侧永久失效：既有标签保留、不补抓；暂时故障不进入本场景 (113.092ms)
✔ tagsOf 对外投影：有标签返回数组、无记录返回 [] (107.0379ms)
ℹ tests 6
ℹ pass 6
ℹ fail 0
```

命令：`node --test tests/integration/waterfall/683-admitted-pages-identity.test.js`

```
✔ 683 候选 P 源页事实待定：身份不可得 → 准入 ok:false，不回落单页 null 成功 (134.7111ms)
✔ 683 候选 Y 源单图帖：单页身份即 null，不被当成身份缺失 (130.0874ms)
✔ 683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null (161.3618ms)
✔ 683 候选路径消费接口投影：存储行下划线列只在唯一解包点读取 (141.401ms)
ℹ tests 5
ℹ pass 5
ℹ fail 0
```

命令：`node --test tests/integration/waterfall/view.test.js`

```
✔ 4 黑名单经 ui_pref 生效（不删数据） (169.2934ms)
✔ 672 普通批次更新保位（整轮重排例外随 688/M5） (159.8796ms)
✔ 666 平台内ID序（入库顺序与平台ID序相反） (145.8425ms)
ℹ tests 15
ℹ pass 15
ℹ fail 0
```

命令：`node --test`（全量）：`ℹ tests 1194 / ℹ pass 1193 / ℹ fail 0 / ℹ skipped 1`，末四行见 ④。

## ④ 全量末四行与体积

```
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 36656.2627
```

（完整计数块：`tests 1194 / suites 0 / pass 1193 / fail 0 / cancelled 0 / skipped 1`。）

体积（pre-commit 同扩展面，`src` ＋ `tests`）：`CODE_COUNT=0`。
`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` 只命中 2 个既有 `.json` 数据表（`src/server/pinyin-table.json`、`src/server/tag-cn.json`），不在钩子扩展白名单内，非本次产物。

## ⑤ N-02 反向证明

### 5.1 先更正一个不可用的判别

按派单字面做的「`tagsOf` 换回返回原始行 ＋ `repository.js` 自己解析 `tags_json`」在仓库外副本（`D:\tmp\r275-n02-mut-20261121`）实测为 **15/15 全绿**——原始行仍带同一 `tags_json`，两种写法行为等价。该写法不构成判别器，不能当「变异红」证据，此处如实登记，不作结论依据。

### 5.2 判别变异：元数据域内部的列别名（同值、不改 schema、不改夹具）

变异只落在 `metadata.js` 内部：`getMeta` 的 SQL 改为 `SELECT work_id, tags_json AS tags, ...`，读取方按 `row.tags` 取同一标签值。列名、序列化、库内容、测试夹具均不变，唯一差别是「跨域读的是原始行还是域投影」。

候选（当前代码）＋该变异，命令 `node --test --test-name-pattern="黑名单" tests/integration/waterfall/view.test.js`：

```
✔ 4 黑名单经 ui_pref 生效（不删数据） (171.2476ms)
ℹ tests 1
ℹ pass 1
ℹ fail 0
```

旧耦合（`tagsOf` 返回原始行 ＋ `repository.js` 解析 `tags_json`）＋同一变异：

```
✖ 4 黑名单经 ui_pref 生效（不删数据） (163.7008ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected
    [
  +   1,
      2
    ]
  actual: [ 1, 2 ]
  expected: [ 2 ]
ℹ tests 1
ℹ pass 0
ℹ fail 1
```

即：域内改名/改序列化，旧耦合把标签静默当空列表、黑名单失效（与二审 r5 N-02 同一故障）；候选侧同一变异下 1 pass / 0 fail，瀑布流不再感知存储细节。

### 5.3 为什么用别名而不是改列名

`tests/integration/waterfall/_waterfall-fixture.js:78` 直接向 `work_meta.tags_json` 写入种子，改列名会先在夹具处报 `table work_meta has no column named tags_json`（实测），无法隔离出「仓库耦合」这一变量，故取域内别名作为判别变异。

## ⑥ 逐条自证不违反最高要求 2—5

- **第 2 条·依赖接口不依赖实现**：`repository.js` 只调 `metadataRepo.tagsOf(workId)` 拿数组；`rg -n "tags_json" src/server/waterfall` 为 0；5.2 的域内变异在候选侧不改一行瀑布流仍全绿。签名定义面与 `domain.js:22` 装配面一致（只 6 个键）。
- **第 2 条·单一职责**：`work_meta` 的读、写、序列化只在 `metadata.js`；移走「标签读取」这一问题，`tagsOf` 及其断言一起失效，`repository.js` 其余输出（页身份、来源、本地文件、恢复判定）无一依赖它。
- **第 2 条·组合优先于继承**：未新增 `extends`，仍是 `createWaterfallRepository(...)` / `createMetadata(...)` 组合根装配。
- **第 2 条·状态纪律**：未新增全局/模块级可变状态，也没有新增 `@state-holder`；`db` 仍为注入依赖，函数为闭包纯投影。
- **第 2 条·20 KB**：三文件 13658 / 3504 / 6621 B；`CODE_COUNT=0`。
- **第 3 条·禁止补丁套补丁**：没有旁路、兼容层或双解析；标签解析只剩 `tagsOf` 一处权威实现，`getMeta` 退出导出面即无第二消费路径。
- **第 4 条·禁止给不存在的东西加判定**：N-01 删掉的正是三个无人传入的形参及其 `??` 左支（`rg` 复核调用面后执行）；新导出 `tagsOf` 有真实调用方（`repository.js:88`）与用例（`works-metadata.test.js:110`）；无不可达分支、无「以后可能」回退。
- **第 5 条·留下修改空间**：域内实现变更只动 `metadata.js`（1 个文件），消费方零改动；「标签怎么存、怎么序列化」只在一处表示，跨域只认数组。
