# CLOSING-28 整改 r7（R5-01）

BATCH=B02；SEQ=1098；依据 `artifacts/closing-28/review-r5.md` 的 R5-01。
候选为当前工作树；本轮只改一个产品文件、在既有 1098 用例文件内新增一个用例，未提交 git。

## 一、R5-01 根因与改法

**根因**：`src/server/identity/startup-discovery.js:91–95`（r6 版本）先把本轮
`only.evidence` 的 `local_work_candidate` 转成 `local_work_author`，再经
`mergeEvidence` 合入旧 `pending` 证据。`binding.js:179–187` 的去重键是
`kind + url`，因此同一作品回链在本轮（`local_work_author`）与旧候选
（`local_work_candidate`）两个等级下都保留，`binding.js:162` 把两条一起写入
`account.binding_evidence`。实测同一 `source/workId/url` 出现两次，除 `kind`
外字段完全相同——同一事实重复表示，违反最高要求第 5 项。

**改法**（`src/server/identity/startup-discovery.js:24–34`，调用点 `:103`）：
新增模块内私有函数 `promoteEvidence(current, historical)`：

1. 只把本轮 `current` 中的 `local_work_candidate` 转成 `local_work_author`；
2. 以 `source + workId + url` 标识“同一作品回链”，收集本轮已提升的集合；
3. 合并旧证据时，跳过与已提升作品同一标识的旧 `local_work_candidate`，
   其余旧证据（含本轮未再核实的候选、`catalog_tag` 等）仍原样合入。

行为结果：

- 本轮重新核实并自动绑定 P/610 时，同一作品只保留提升后的
  `local_work_author` 一条；
- 本轮未再核实的旧 `local_work_candidate` 保持原等级（C28-10 仍成立）；
- 同一本地作品若本轮回链到另一个 Pixiv 作品 URL，属不同事实，旧证据不被误删。

**同类排查**：`rg -n "LOCAL_WORK_EVIDENCE|local_work_" src` 显示
`local_work_candidate → local_work_author` 的转换点只有上述一处；
`binding.js:12–15` 只定义常量，`:105–108` 只读取 `kind` 决定确认/入队，
不产生转换。`mergeEvidence` 的其它调用点（`startup-discovery.js:62` 链接合并、
`binding.js:196` 候选合并）均不涉及“候选与已核实同作品并存”，无需改动。

## 二、红 → 绿回归用例

在既有 `tests/integration/identity/1098-c28-local-work-promotion.test.mjs`
（3,190 B → 5,620 B）内新增：

| 用例 | 覆盖 | 断言要点 |
| --- | --- | --- |
| `1098 R5-01 a rechecked local work keeps one verified backlink instead of a duplicate candidate`（`:74–137`） | R5-01 | 第一轮仅 Y/71→P/61，P/610 为 `pending` 且证据只有 `local_work_candidate`（`:95–105`）；第二轮 Y/71→P/61、Y/72→P/62 均核实为 P/610（`:74–93`）；绑定证据中 `local_work_author` 为 Y/71、Y/72 各一条（`:112–120`），Y/71 的全部证据只允许一条 `local_work_author`（`:121–126`）；画师 `confirmed`、入抓取集合、登记一条 `full_history` 任务（`:127–135`） |

### 红态（先跑，未落实现）

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  "tests/integration/identity/1098-c28-local-work-promotion.test.mjs"
```

实际输出（退出 1）：

```text
not ok 2 - 1098 R5-01 a rechecked local work keeps one verified backlink instead of a duplicate candidate
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
      [
        [ 'local_work_author', '/artworks/61' ],
    +   [ 'local_work_candidate', '/artworks/61' ]
      ]
# tests 2
# pass 1
# fail 1
```

### 绿态（落实现后）

同一命令实际输出（退出 0）：

```text
ok 1 - 1098 C28-10 a historical local-work candidate is not promoted by a homepage-link binding
ok 2 - 1098 R5-01 a rechecked local work keeps one verified backlink instead of a duplicate candidate
# tests 2
# pass 2
# fail 0
# skipped 0
```

### 定向回归（与 review-r5 同口径）

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

实际输出（退出 0；较 r5 的 338 条多出本轮新增 1 条）：

```text
# tests 339
# pass 339
# fail 0
# skipped 0
# duration_ms 154973.6023
```

## 三、门禁

| 门禁 | 实际输出 | 退出 |
| --- | --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2808 pass=2807 fail=0 cancelled=0 skipped=1 duration_ms=827638.599`（跳过项仍为监控不可用的 B1 环境用例；较 r5 的 2807/2806 多出本轮新增 1 条） | 0 |
| `src/`、`tests/` 代码后缀 `Length -gt 20000` | `CODE_TOTAL=1441`，`CODE_COUNT=0` | — |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） | 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980` | 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true` | 0 |
| `git diff --check -- src tests` | 无输出 | 0 |
| `node tools/export-contract.mjs --seqs 1098 --out <tmp>` | `modules=486 seq=274/1 missing=0 state=28` | 0 |

快照事实与 r5 一致（`modules=486`、`seq=274/1`、`missing=0`、`state=28`）；
本轮新增函数为模块私有，`startup-discovery.js` 的导出面、import 边与状态持有者均未变化。
`startup-discovery.js` 16,954 B < 20,000 B；用例文件 5,620 B < 20,000 B。

## 四、最高要求第 2—5 项自证

### 产品改动（`startup-discovery.js:24–34`、`:103`）

- **第 2 项（模块化）**：改动落在 `src/server/identity` 领域层既有的仲裁函数内；
  无新导出、无新 import 边、无 `extends`、无模块级可变状态；`promoteEvidence` 为
  模块私有纯函数（输入证据数组→输出合并数组，不读写外部）；去重继续复用
  `binding.js` 导出的 `mergeEvidence`，未复制第二套合并实现；领域用例不触 UI；
  文件 16,954 B < 20,000 B。单一职责：该函数只回答“候选证据提升后如何与旧证据合并”。
- **第 3 项（禁止补丁套补丁）**：没有新增旁路、覆写或兼容层；“候选何时算已核实”
  仍只有 `startup-discovery.js` 这一处权威实现，绑定写入仍只经
  `autoAssociate → writeBinding` 唯一路径；改的是既有合并表达式本身。
- **第 4 项（禁止给不存在的东西加判定）**：过滤只作用于旧 `pending` 证据中的
  `local_work_candidate`，且只在“本轮已提升同作品回链”时生效；无新公开面、
  无不可达分支、无“以后可能”回退。C28-10（本轮未再核实的候选）仍原样保留，
  证明该分支是真实可区分的，不是空判定。
- **第 5 项（修改空间）**：作品回链标识 `source + workId + url` 只在该函数内定义
  一次；不引入新字段、新标志位或第二处事实表示；后续证据语义调整只需改这一处，
  调用点只有一行。

### 回归用例（`1098-c28-local-work-promotion.test.mjs:74–137`）

- **第 2 项**：复用既有 `_startup-source-discovery-fixture.mjs`（临时 SQLite＋
  进程内环回 HTTP），不触 UI、不新增测试基础设施、不新增产品导出。
- **第 3 项**：直接断言仓储结果（`listAccounts().bindingEvidence`、
  `listArtistCandidates()`、`getCandidate()`、`getFetchScope()`、`listAllTasks()`），
  不旁路断言实现内部结构。
- **第 4 项**：只断言 R5-01 的行为（同一作品唯一等级、其余作品各一条、
  画师状态、抓取范围、任务），未附加与需求无关的校验。
- **第 5 项**：用例名以 seq 前缀 `1098` 开头并落在既有 1098 文件内；新增用例独立
  承载该回归，不改动既有 C28-10 断言，后续修改面局限在单文件。

## 五、结论

R5-01 已按 `review-r5.md` 整改：重新核实并自动绑定时，同一已核实作品回链在
`binding_evidence` 中只保留提升后的 `local_work_author` 一条，旧
`local_work_candidate` 不再重复写入；未再核实的旧候选等级不变。红→绿用例锁定，
定向 339/339、全量 2808 测试 0 fail、体积 `CODE_COUNT=0`、四支校验器与需求包
核查均 PASS。未提交 git。

CLOSING28_REMEDIATION_R7: READY_FOR_REVIEW
