# CLOSING-27 整改 r3（F-06）

- `BATCH=B02`，`SEQ=1098`；对象 `artifacts/closing-27/review-r4.md` 的 F-06。
- 基线 `7c043645da8d3efe1bbb152410128dbd58d8b27e` ＋ 整改 r1/r2 工作区；本单不提交 git。
- 改动文件：`src/server/crawl/publishing.js`（仅第 9 行签名，删除默认回退）。

## 1. F-06 根因与改法

### 根因

`src/server/crawl/publishing.js:9` 原为
`createPublishing({ repository, gates, rounds, isImportPending = () => false })`。
`rg -n 'createPublishing' src tests` 显示唯一调用方是 `src/server/crawl/engine.js:37`，
该处始终传入 `isImportPending`；而 `engine.js:23` 已在入口处理调用方省略谓词的情形，
`engine.js:233、251` 也直接消费同一个谓词。因此发布模块的第二个默认值在生产装配中
不可达，且同一「导入排队时暂停」事实存在两处表示。

### 改法

- `publishing.js:9` 改为 `createPublishing({ repository, gates, rounds, isImportPending })`：
  发布编排只接收注入值，不再自带默认。
- 默认值唯一保留在 `engine.js:23`；`engine.js:37` 继续把解析后的谓词传给
  `createPublishing`。`publishing.js:10–13` 的 `whenAllowed` 是唯一消费点。
- 未改动其他文件；未新增测试、分支、校验或公开面（删除即整改，红态由直调探针复现）。

## 2. 证据

### 2.1 回退已不存在（直调探针）

```text
node --input-type=module -e "import { createPublishing } from './src/server/crawl/publishing.js'; const p = createPublishing({ repository: {...}, gates: {...}, rounds: {...} }); try { p.afterTask({ round_id: 1, artist_id: 1 }); console.log('UNEXPECTED: fallback still exists'); } catch (e) { console.log('NO_FALLBACK:', e.constructor.name, '-', e.message); }"

NO_FALLBACK: TypeError - isImportPending is not a function
```

### 2.2 引擎的缺省点仍可达（生产之外的真实调用方）

`tests/integration/notifications/1048-crawl-failure-provider.test.js:41` 与
`tests/integration/identity/_startup-source-discovery-fixture.mjs:58` 调用 `createEngine`
时均省略 `isImportPending`，由 `engine.js:23` 的默认值补齐；两者在定向与全量运行中均通过。
即删除发布模块默认值后，唯一缺省点仍被真实用例覆盖，而非换成另一个不可达分支。

### 2.3 行为保持

```text
node --test --test-concurrency=1 tests/integration/crawl/1098-per-artist-publish.test.mjs tests/unit/import/784-pending-admission.test.js tests/integration/notifications/1048-crawl-failure-provider.test.js tests/integration/identity/1098-startup-source-discovery.test.mjs

tests 29 / pass 29 / fail 0
```

其中 `1098 interrupted scan restored to queued keeps its candidates unpublished until the scan completes`、
`1098 completed artist publishes while a sibling task in the same round is still queued`、
`784 import pending pauses publication, settlement and round close writes` 均通过。

## 3. 门禁

| 门禁 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1`（全量） | exit 0，2765 tests / 2764 pass / 0 fail / 1 skipped，745,492 ms |
| 钩子代码扩展名检查 `src/`、`tests/` 内 `Length -gt 20000` | `CODE_COUNT=0`；`engine.js=17,688 B`、`repository.js=18,782 B`、`publishing.js=2,302 B` |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | exit 0，`PASS BATCH-TABLE B02`；未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1972` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，files 102 / G 536 / nonG 572 |

全量日志：`artifacts/closing-27/rem-r3-full-test.log`。

## 4. 候选清单指纹

11 个源码与测试文件，按仓库相对路径排序，每行小写 SHA-256＋空格＋路径，UTF-8/LF、末尾 LF：

```text
d9e794dd4d021acf42d31981e8ecb7d7eb7d360603c5b1827be4cc54f19eafa1 src/server/crawl/engine.js
ef187835a58fbe33ad25867d908ad2d0ae3a94f6716562ddf9fba65cccbb1a94 src/server/crawl/gates.js
52f7851fd0b2401de4a691fc2eee6c8dd8bfa2f8ff5a06520d51abaeed7dc0f9 src/server/crawl/publishing.js
ba1ec1fcd9f667d36f52ed589ce9af9237ad99c4056d6100e7122fd77d0c121c src/server/crawl/repository.js
416ba180a70d6f7e9ed0a6bb5a5791cd51c4a6168eb50b26d747ff7171bf5d47 src/server/identity/startup-discovery.js
d961ace6d056d2a58b833a1ceb6c6c1af385c88089a8d6567affd8f2baaa394b src/web/artist-panel/ArtistRow.vue
045957589520d227808ac771984b8ae1cdca57458bfff8ae46998fafa5bc685a tests/e2e/artist-panel/row-state.spec.js
3f3188f76a0012528ba107512e1a09f3b4529b58a028bc405037515eba3f7f55 tests/integration/crawl/1098-per-artist-publish.test.mjs
03f6e56d5885ae28e709f438df42375c9d1f3cb54dcd75fc3f0b727634bfd624 tests/integration/identity/1098-startup-source-discovery.test.mjs
24467cb3e10b650be73883806e2f475f9c276591cd615bd148419c81aa5736ca tests/unit/crawl/_crawl-fixture.js
5e27191b7490f3acb5e1ed4fa0578e778d4b92482881dccaa2432fc37f0aab7d tests/unit/import/784-pending-admission.test.js
```

清单指纹：`ec6ea81c201eec9253ba01521a4116632fc44e9e9f11559f831b3efa93633070`。
用同一算法把 `publishing.js` 临时还原为 r4 版本计算，得到 r4 的
`6857b71a072aad6ad5dc3d75d255cc2b456790acffd7d0441edd59fd6f1eede7`，证明本单除
`publishing.js` 外其余 10 个文件与 r4 逐字节一致。

## 5. 最高要求第 2—5 项自证

- **第 2 项 模块化**：改动不改变模块边界，`publishing.js` 仍只经注入的
  `repository`/`gates`/`rounds`/`isImportPending` 接口工作，`engine.js` 不深引用其内部；
  无 `extends`、无模块级可变状态，发布编排可脱离 UI 由内存库用例验证（上述定向用例即证）；
  单文件体积 `publishing.js=2,302 B`，全仓 `CODE_COUNT=0`。
- **第 3 项 禁止补丁套补丁**：「导入排队时暂停发布/结算」只有一处权威判定——`engine.js:23`
  解析出唯一谓词，经 `engine.js:37` 注入，`publishing.js:10–13` 单点消费；删除的是重复
  默认值，不是新增覆写、旁路或兼容层。
- **第 4 项 禁止给不存在的东西加判定**：本单只删除不可达默认回退，未新增公开面、校验、
  分支或回退；直调探针确认无回退可走，`rg` 确认 `createPublishing` 仍只有
  `engine.js:37` 一个调用方。
- **第 5 项 修改空间**：缺省导入谓词由两处表示收敛为一处（`engine.js:23`）；后续调整
  「省略谓词时」的行为只改引擎一处，发布编排保持纯注入、不再同步第二份默认。

未提交 git；工作区改动即为本单交付。
