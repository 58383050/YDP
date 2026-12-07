# CLOSING-28 整改 r5（R3-01 / R3-02）

BATCH=B02；SEQ=1098；依据 `artifacts/closing-28/review-r3.md` 的 R3-01、R3-02。
候选为当前工作树；本轮只改一个产品文件与一个用例文件，未提交 git。

## 一、整改内容

### R3-01 · 同账号候选转绑定时合入已有证据

`src/server/identity/startup-discovery.js:87–94`：自动绑定前取出该 UID 的 `pending` 候选，
把本轮证据与旧候选证据经 `mergeEvidence`（`src/server/identity/binding.js:179–187`，唯一去重实现）
合并，再统一把 `local_work_candidate` 转为 `local_work_author`；写入绑定后把该候选置 `confirmed`。
旧候选的 `cross_link`/`homepage_link` 与旧本地作品证据不再只留在候选行。

### R3-02 · 已否认的另一 UID 不得阻挡唯一已核实账号

`src/server/identity/startup-discovery.js:76–86`：冲突判定只取活跃 `pending` 候选
（`active`），要求它们全部指向本轮账号；`denied` 行只按 UID 收集（`deniedUids`），
仅当被否认的正是本轮账号时阻止绑定。于是：

- `pending` 的异账号 → 仍阻断（未决冲突）；
- `denied` 的异账号 → 不阻断；
- `denied` 的本账号 → 仍阻断（用户否认优先）。

同一 UID 的 `pending` 行由同一 `active` 列表查出（`:87`），不再用 `existing[0]`
（修复后 `existing[0]` 可能正是被忽略的 denied 异账号行）。

## 二、红 → 绿回归用例

`tests/integration/identity/1098-c28-link-arbitration.test.mjs`：

| 用例 | 覆盖 | 断言要点 |
| --- | --- | --- |
| `1098 C28-08 a pending same-account candidate keeps its evidence when auto-bound`（`:306–335`） | R3-01 | 预置 P/610 `pending`＋`cross_link`；自动绑定后 `binding_evidence` 同时含 `cross_link` 与本轮 `homepage_link`，候选转 `confirmed` |
| `1098 C28-09 a denied other account does not block the only verified account`（`:337–363`） | R3-02 | 预置并否认 P/611；本轮唯一核实账号 P/610 自动绑定，P/611 保持 `denied` |

同 UID 否认仍阻断的既有覆盖未改动且本轮通过：
`1098 C28-07 record links do not auto-bind a denied P candidate without local samples`（`:223–249`）、
`1098 C28-07 work backlinks do not auto-bind a denied P candidate with local samples`（`:275–304`）。

### 红态（先跑，未落实现）

命令（先把 `startup-discovery.js` 临时回退到 r4 版本跑红态，跑完恢复；恢复前后文件
SHA-256 均为 `0FCD…68E3`）：

```powershell
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern="C28-08|C28-09" `
  tests/integration/identity/1098-c28-link-arbitration.test.mjs
```

实际输出（`artifacts/closing-28/rem-r5-red.log`，退出 1）：

```text
not ok 1 - 1098 C28-08 a pending same-account candidate keeps its evidence when auto-bound
not ok 2 - 1098 C28-09 a denied other account does not block the only verified account
# tests 2
# pass 0
# fail 2
```

C28-08 实际绑定证据只有 `homepage_link`（缺 `cross_link`）；C28-09 实际只有 `Y/710` 绑定，P/610 未绑定。

### 绿态（落实现后）

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

实际输出（`artifacts/closing-28/rem-r5-targeted.log`，退出 0）：

```text
# tests 337
# pass 337
# fail 0
# skipped 0
```

## 三、门禁

| 门禁 | 实际输出 | 日志 |
| --- | --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2806 pass=2805 fail=0 cancelled=0 skipped=1`，`duration_ms=799708.2243`，退出 0 | `rem-r5-full-test.log` |
| `src/`、`tests/` 代码后缀 `Length -gt 20000` | `CODE_COUNT=0`，共 1440 文件，最大 `tests/integration/waterfall/view.test.js` 19,926 B | 本轮实测 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 | `rem-r5-verify-batch-plan.log` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 | `rem-r5-verify-schedule.log` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4），退出 0 | `rem-r5-verify-batch-table.log` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0 | `rem-r5-verify-readers.log` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true`，退出 0 | `rem-r5-package-check.log` |
| `git diff --check -- src tests` | 退出 0 | 本轮实测 |
| `node tools/export-contract.mjs --seqs 1098` | `modules=486 seq=274/1 missing=0 state=28`；与 r4 快照逐模块比对，仅 `startup-discovery.js` 的 `bytes` 变化（15,458→16,227），`exports`/`imports`/`stateHolders` 完全一致 | `rem-r5-contract-snapshot.json` |

## 四、最高要求第 2—5 项自证

### R3-02 冲突判定（`startup-discovery.js:76–86`）

- **第 2 项（模块化）**：改动留在 `src/server/identity` 领域层唯一仲裁函数内；无新导出、
  无新 import 边（快照 `imports` 逐项一致）、无 `extends`、无模块级可变状态（该模块
  `stateHolders=[]` 不变）；领域逻辑由无 UI 的集成用例覆盖；文件 16,227 B < 20,000 B。
- **第 3 项（禁止补丁套补丁）**：直接替换 r4 的单一 `existing.every(...)` 判定，没有旁路、
  没有并行实现，候选状态规则仍只此一处；未新增兼容层。
- **第 4 项（禁止给不存在的东西加判定）**：只处理 `denyCandidate`（`binding.js:251–257`）
  实际产生的 `denied` 行与 `queueCandidate` 产生的 `pending` 行；不新增公开面、不重复校验
  上层已保证的不变量、无不可达分支、无“以后可能”回退。
- **第 5 项（修改空间）**：阻断语义收敛为一个谓词（活跃 `pending` 必须同 UID；`denied`
  仅本 UID 阻断），状态只在 `existing` 一处读取；同 UID 的 `pending` 行从同一 `active`
  列表取得，不再出现第二个扫描口径。

### R3-01 证据合并（`startup-discovery.js:87–94`）

- **第 2 项（模块化）**：复用 `binding.js` 已导出的 `mergeEvidence`，不复制去重逻辑；
  无新增模块、导出或状态；绑定仍只经 `autoAssociate → writeBinding` 唯一写入路径。
- **第 3 项（禁止补丁套补丁）**：证据合并放回既有仲裁点，而不是在写入后补写或另建迁移；
  同一规则（候选转绑定时证据如何合并）只有这一处实现。
- **第 4 项（禁止给不存在的东西加判定）**：`pending` 行由 `active` 列表实测存在才合并
  （`pending?.evidence ?? []`）；不新增校验分支、不写不可达回退。
- **第 5 项（修改空间）**：证据的“待审→已核实”转换仍是一次 `map`，输入来源只多一个
  旧候选数组；合并与转换顺序固定（先去重再转换），同一作品不会以两种 kind 重复出现。

### 回归用例（`1098-c28-link-arbitration.test.mjs:306–363`）

- **第 2 项**：用例走既有 `_startup-source-discovery-fixture.mjs`（临时 SQLite＋进程内
  环回 HTTP），不触 UI、不新增测试基础设施。
- **第 3 项**：用例直接断言仓储结果（`listAccounts().bindingEvidence`、
  `listArtistCandidates()`），未对实现内部结构做旁路断言。
- **第 4 项**：两个用例各自只断言 R3-01/R3-02 的行为，未附加与需求无关的校验。
- **第 5 项**：用例名以 seq 前缀 `1098` 开头，新增断言只落在既有 C28 套件末尾，不改动旧用例。

## 五、结论

R3-01、R3-02 已按 `review-r3.md` 整改并以红→绿用例锁定；定向 337/337、全量
2806 测试 0 fail、体积 `CODE_COUNT=0`、四支校验器与需求包核查均 PASS。未提交 git。

CLOSING28_REMEDIATION_R5: READY_FOR_REVIEW
