# CLOSING-28 整改 r6（R4-01）

BATCH=B02；SEQ=1098；依据 `artifacts/closing-28/review-r4.md` 的 R4-01。
候选为当前工作树；本轮只改一个产品文件、新增一个用例文件，未提交 git。

## 一、R4-01 根因与改法

**根因**：`src/server/identity/startup-discovery.js:90–92`（r5 版本）先
`mergeEvidence(only.evidence, pending?.evidence ?? [])` 合并旧 `pending` 候选证据，
再对合并后的整个数组把 `local_work_candidate` 一律转成 `local_work_author`。
旧候选里“历史观察到、本轮未再核实”的本地作品因此被当成“本轮已核实”，
`writeBinding` 的 `verifiedLocalWork` 为真，画师被置 `confirmed` 并登记启动抓取
（违反 GM-073：本地文件归属仍待核对的画师不得提前抓取）。

**改法**（`src/server/identity/startup-discovery.js:87–95`）：只把本轮仲裁输出
`only.evidence` 中的 `local_work_candidate` 转成 `local_work_author`，转换后再用既有
`mergeEvidence` 合入旧候选证据；旧证据保持原 `kind`。即 review-r4 允许的
“先提级本轮证据再合并旧证据”。

行为结果：

- 本轮只有主页外链核验（`homepage_link`）时，绑定仍因强证据成立；
- 旧 `local_work_candidate` 原样保留在 `bindingEvidence`，不升级；
- `writeBinding` 的 `verifiedLocalWork` 为假 → `afterBind` 不确认身份、不入抓取集合；
- 候选行因本轮仲裁已落成绑定而转 `confirmed`（与 C28-08 同一状态语义）。

**同类排查**：`rg -n "LOCAL_WORK_EVIDENCE|local_work_" src tests` 显示
`local_work_candidate → local_work_author` 的转换点只有上述一处；
`binding.js:105–108` 只是读取 `kind` 决定确认/入队，不产生转换。无第二处需改。

## 二、红 → 绿回归用例

新增 `tests/integration/identity/1098-c28-local-work-promotion.test.mjs`（72 行）：

| 用例 | 覆盖 | 断言要点 |
| --- | --- | --- |
| `1098 C28-10 a historical local-work candidate is not promoted by a homepage-link binding`（`:9–72`） | R4-01 | 第一轮产生 P/610 `pending`＋`local_work_candidate`（`:40–45`）；第二轮仅凭旧 Y/710 记录的主页外链核验 P/610（无 `/ajax/illust/` 请求，`:71`），绑定证据必须是 `homepage_link`＋`local_work_candidate`（`:56`），画师保持 `pending_identity`、无抓取集合、无抓取任务（`:57–67`） |

### 红态（先跑，未落实现）

临时把 `startup-discovery.js` 的合并/转换顺序恢复为 r5 版本后运行，跑完恢复；
恢复前后文件 SHA-256 均为 `902637A0B7E4CC39E58A7358BD3975D759619D3E6303D2F15FB7CB732EC1FB5F`。

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  tests/integration/identity/1098-c28-local-work-promotion.test.mjs
```

实际输出（`artifacts/closing-28/rem-r6-red.log`，退出 1）：

```text
expected: [ 'homepage_link', 'local_work_candidate' ]
actual:   [ 'homepage_link', 'local_work_author' ]
# tests 1
# pass 0
# fail 1
```

### 绿态（落实现后）

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  tests/integration/identity/1098-c28-local-work-promotion.test.mjs
```

实际输出（`artifacts/closing-28/rem-r6-green.log`，退出 0）：

```text
# tests 1
# pass 1
# fail 0
```

定向回归（与 review-r4 同口径）实际输出（`artifacts/closing-28/rem-r6-targeted.log`，退出 0）：

```text
# tests 338
# pass 338
# fail 0
# skipped 0
```

## 三、门禁

| 门禁 | 实际输出 | 日志 |
| --- | --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2807 pass=2806 fail=0 cancelled=0 skipped=1`，`duration_ms=799252.392`，退出 0（跳过项仍为监控不可用的 B1 环境用例） | `rem-r6-full-test.log` |
| `src/`、`tests/` 代码后缀 `Length -gt 20000` | `CODE_COUNT=0`，共 1441 文件 | `rem-r6-size-check.log` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 | `rem-r6-verify-batch-plan.log` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 | `rem-r6-verify-schedule.log` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4），退出 0 | `rem-r6-verify-batch-table.log` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0 | `rem-r6-verify-readers.log` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true`，退出 0 | `rem-r6-package-check.log` |
| `git diff --check -- src tests` | 退出 0 | 本轮实测 |
| `node tools/export-contract.mjs --out artifacts/closing-28/rem-r6-contract-snapshot.json --seqs 1098` | `modules=486 seq=274/1 missing=0 state=28`，退出 0 | `rem-r6-contract-snapshot.json` |

与 `rem-r5-contract-snapshot.json` 逐项比对：`seqNeed`／`seqHave`／`seqMissing`／
`stateHolders` 一致；`modules` 仅 `src/server/identity/startup-discovery.js` 字节数
16,227 → 16,323，`exports`／`imports`／`stateHolders` 完全一致；`seqTests["1098"]`
仅新增 `tests/integration/identity/1098-c28-local-work-promotion.test.mjs`。

## 四、最高要求第 2—5 项自证

### R4-01 产品改动（`startup-discovery.js:87–95`）

- **第 2 项（模块化）**：改动留在 `src/server/identity` 领域层既有仲裁函数内；
  无新导出、无新 import 边（快照 `exports`／`imports` 与 r5 逐项一致）、无 `extends`、
  无模块级可变状态（`stateHolders=[]` 不变）；领域逻辑由无 UI 的集成用例覆盖；
  文件 16,323 B < 20,000 B。复用 `binding.js` 已导出的 `mergeEvidence`，未复制去重实现。
- **第 3 项（禁止补丁套补丁）**：直接调整既有表达式的执行顺序，没有新增旁路、
  并行实现或兼容层；“候选何时算已核实”仍只有这一处权威实现，绑定仍只经
  `autoAssociate → writeBinding` 唯一写入路径。
- **第 4 项（禁止给不存在的东西加判定）**：转换只作用于 `only.evidence`——
  即 `reconcileSource` 本轮实际产出（`:41`）并经仲裁的数组；旧证据仅经既有
  `mergeEvidence` 合并，不新增公开面、不新增校验分支、无不可达分支、无“以后可能”回退。
- **第 5 项（修改空间）**：“本轮核实”与“历史待审”的区别由两个数组的位置表达
  （只 map 本轮数组），不引入新标志位或新字段；后续若调整证据语义，只需改这一处
  转换；旧证据不再被整体改写，候选与绑定的证据来源保持单一。

### 回归用例（`1098-c28-local-work-promotion.test.mjs`）

- **第 2 项**：复用既有 `_startup-source-discovery-fixture.mjs`（临时 SQLite＋进程内
  环回 HTTP），不触 UI、不新增测试基础设施、不新增产品导出。
- **第 3 项**：用例直接断言仓储结果（`listAccounts().bindingEvidence`、
  `listArtistCandidates()`、`getFetchScope()`、`listAllTasks()`），不对实现内部结构
  做旁路断言。
- **第 4 项**：只断言 R4-01 的行为（证据等级、画师状态、抓取范围、任务、第二轮请求面），
  未附加与需求无关的校验。
- **第 5 项**：用例名以 seq 前缀 `1098` 开头；新增文件独立承载该回归，不改动既有
  C28 用例，后续修改面局限在单文件。

## 五、结论

R4-01 已按 `review-r4.md` 整改：旧 `local_work_candidate` 不再因主页外链核验被提升为
`local_work_author`，红→绿用例锁定；定向 338/338、全量 2807 测试 0 fail、体积
`CODE_COUNT=0`、四支校验器与需求包核查均 PASS。未提交 git。

CLOSING28_REMEDIATION_R6: READY_FOR_REVIEW
