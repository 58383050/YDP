# CLOSING-28 整改 r8（R6-01）

BATCH=B02；SEQ=1098；依据 `artifacts/closing-28/review-r6.md` 的 R6-01。
候选为当前工作树（相对 HEAD `92214ec` 的 CLOSING-28 在途候选）；本轮只改两个产品文件、
新增一个 1098 用例文件，未提交 git。

## 一、R6-01 根因与改法

**根因**：相邻两步对“同一条回链”使用了不同身份口径。

- r7 的 `src/server/identity/startup-discovery.js:26–34` 按 `source/workId/url`
  判定 Y/72 本轮已提升，删除其旧 `local_work_candidate`；
- r7 的 `src/server/identity/binding.js:179–187` 中 `mergeEvidence` 却按
  `kind/url` 去重。

当 Y/71 与 Y/72 两个不同本地作品回链同一目标 Pixiv URL P/61 时，Y/72 本轮提升的
`local_work_author` 与先出现的 Y/71 同 `kind` 同 `url`，被 `mergeEvidence` 丢弃；
而它的旧 `local_work_candidate` 已被前一步删除。两步叠加后 Y/72 的证据整体消失，
`binding_evidence` 只剩 Y/71、Y/73 两条。

**改法**（身份口径统一到一处）：

1. `src/server/identity/binding.js:177–195` 新增模块私有纯函数
   `evidenceIdentity(item)`：作品回链（带 `workId`）的身份＝`source + workId + url`；
   其余证据（`homepage_link`、`cross_link`、`catalog_tag`）仍按 `kind + url`。
   `mergeEvidence` 改用该身份去重，同一作品只保留先出现的一条。
2. `src/server/identity/startup-discovery.js:24–33` 的 `promoteEvidence` 简化为
   “本轮候选提升为 `local_work_author` 放前 + `mergeEvidence` 合并旧证据”，
   删除自建的第二套身份键；同作品的旧 `local_work_candidate` 由 `mergeEvidence`
   按同一身份淘汰，不同本地作品（Y/71、Y/72）各自保留。

**行为结果**（R6-01 场景）：

- 第一轮 Y/72→P/61 留待审（`local_work_candidate`）；
- 第二轮 Y/71、Y/72 同指 P/61、Y/73 指 P/62，自动绑定 P/610 后
  `binding_evidence` 中 `local_work_author` 为 Y/71、Y/72、Y/73 三条，
  `local_work_candidate` 为零条；
- R5-01（同一作品重新核实）仍只保留提升后的 `local_work_author` 一条；
- C28-10（本轮未再核实的旧候选）仍原样保留为 `local_work_candidate`。

**同类排查**：`rg -n "mergeEvidence\(" src` 共 4 处调用——
`startup-discovery.js:28`（本轮提升合并）、`:61`（作品回链与画师记录链接合并）、
`binding.js:205`（候选队列合并）。后两处证据不含 `workId`，身份退化为 `kind + url`，
与改动前一致；只有 `:28` 的作品回链受新身份口径影响。identity 域外无其它调用。

## 二、红 → 绿回归用例

新增 `tests/integration/identity/1098-c28-shared-target-backlinks.test.mjs`
（3,189 B），用例名
`1098 R6-01 distinct local backlinks sharing a target Pixiv URL keep both verified works`。

| 断言 | 位置 |
| --- | --- |
| 第一轮仅 Y/72→P/61 留待审，证据只有一条 `local_work_candidate` | `:31–34` |
| 第二轮绑定 P/610，`account.binding_evidence` 与 `bindingEvidence` 读路径一致 | `:42–47` |
| `local_work_author` 恰为 Y/71→/61、Y/72→/61、Y/73→/62 三条 | `:49–56` |
| `local_work_candidate` 为零条（不保留重复旧候选） | `:57` |
| 同一 Pixiv 作品只请求一次（`/ajax/illust/61`、`/ajax/illust/62`） | `:59–60` |
| 画师 `confirmed`、入抓取集合、登记一条 `full_history` 任务 | `:61–69` |

### 红态（进程内还原旧 `mergeEvidence` 后运行，退出 1）

```powershell
@'
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const root = process.cwd();
const target = pathToFileURL(path.join(root, 'src/server/identity/binding.js'));
const current = readFileSync(target, 'utf8');
const old = current.replace(
  /function evidenceIdentity\(item\) \{[\s\S]*?export function mergeEvidence\(\.\.\.lists\) \{[\s\S]*?\n\}\n/,
  'export function mergeEvidence(...lists) {\n  const merged = [];\n  for (const list of lists) {\n    for (const item of list) {\n      if (!merged.some((entry) => entry.kind === item.kind && entry.url === item.url)) merged.push(item);\n    }\n  }\n  return merged;\n}\n',
);
if (old === current) throw new Error('baseline substitution failed');
registerHooks({ load(url, context, nextLoad) {
  const result = nextLoad(url, context);
  return url === target.href ? { ...result, source: old } : result;
} });
await import(pathToFileURL(path.join(root, 'tests/integration/identity/1098-c28-shared-target-backlinks.test.mjs')).href);
'@ | node --input-type=module --test-reporter=tap
```

实际输出（`artifacts/closing-28/rem-r8-red.log`，退出 1）：

```text
not ok 1 - 1098 R6-01 distinct local backlinks sharing a target Pixiv URL keep both verified works
  Expected values to be strictly deep-equal:
  + actual - expected
        'local_work_author',
  -     '72',
  -     'local_work_author',
# tests 1
# pass 0
# fail 1
```

### 绿态（落实现后）

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  "tests/integration/identity/1098-c28-shared-target-backlinks.test.mjs" `
  "tests/integration/identity/1098-c28-local-work-promotion.test.mjs"
```

实际输出（`artifacts/closing-28/rem-r8-green.log`，退出 0）：

```text
ok 1 - 1098 C28-10 a historical local-work candidate is not promoted by a homepage-link binding
ok 2 - 1098 R5-01 a rechecked local work keeps one verified backlink instead of a duplicate candidate
ok 3 - 1098 R6-01 distinct local backlinks sharing a target Pixiv URL keep both verified works
# tests 3
# pass 3
# fail 0
```

### 定向回归（与 review-r6 同口径）

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

实际输出（退出 0；r6 为 339 条，本轮新增 1 条）：

```text
# tests 340
# pass 340
# fail 0
# skipped 0
# duration_ms 151755.7442
```

## 三、门禁

| 门禁 | 实际输出 | 退出 |
| --- | --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2809 pass=2808 fail=0 cancelled=0 skipped=1 duration_ms=793768.4914`（r7 为 2808/2807/0/1，本轮新增 1 条） | 0 |
| 跳过项 | `ok 2207 - r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过） # SKIP`，与 r6 同一环境用例 | — |
| `src/`、`tests/` 代码后缀 `Length -gt 20000` | `CODE_TOTAL=1442`，`CODE_COUNT=0`；最大 `tests/integration/waterfall/view.test.js` 19,926 B | — |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） | 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980` | 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true` | 0 |
| `git diff --check -- src tests` | 无输出 | 0 |
| `node tools/export-contract.mjs --seqs 1098 --out artifacts/closing-28/rem-r8-contract-snapshot.json` | `modules=486 seq=274/1 missing=0 state=28`；seq 1098 测试文件 30 件（r7 为 29，本轮新增 1 件） | 0 |

体积：`src/server/identity/binding.js` 17,071 B、`startup-discovery.js` 16,710 B
（r7 为 16,954 B，删去重复身份键后减小）、新增用例 3,189 B，均 < 20,000 B。

## 四、最高要求第 2—5 项自证

### 产品改动（`binding.js:177–195`、`startup-discovery.js:24–33`）

- **第 2 项（模块化）**：改动落在 `src/server/identity` 领域层既有合并函数内。
  `evidenceIdentity` 为模块私有纯函数（输入证据项→输出字符串键，不读写外部）；
  无新导出、无新 import 边、无 `extends`、无模块级可变状态。`mergeEvidence` 仍是
  证据合并的唯一实现，`promoteEvidence` 改为复用而非复制身份键。单一职责：
  `evidenceIdentity` 只回答“什么算同一条证据”，`mergeEvidence` 只回答“如何按身份
  合并”，`promoteEvidence` 只回答“本轮提升证据与旧证据如何合入”。领域用例不触 UI；
  两文件均 < 20,000 B。
- **第 3 项（禁止补丁套补丁）**：没有新增旁路、覆写或兼容层；“证据同一性”从两处
  （`promoteEvidence` 的过滤键与 `mergeEvidence` 的去重键）收敛为一处权威实现；
  绑定写入仍只经 `autoAssociate → writeBinding` 唯一路径；改的是既有合并表达式本身。
- **第 4 项（禁止给不存在的东西加判定）**：新身份键只作用于真实存在的
  `workId` 证据；非作品证据走原有 `kind + url` 分支，无不可达分支、无“以后可能”
  回退、无新公开面。R5-01 与 C28-10 两条既有用例证明两个分支都真实可区分。
- **第 5 项（修改空间）**：同一事实（作品回链身份）原先在 `startup-discovery.js`
  与 `binding.js` 各表示一次，本轮收敛到 `binding.js` 一处；后续调整证据身份只需改
  这一个函数，调用点无需同步改动。未引入新字段或第二处事实表示。

### 回归用例（`1098-c28-shared-target-backlinks.test.mjs`）

- **第 2 项**：复用既有 `_startup-source-discovery-fixture.mjs`（临时 SQLite ＋
  进程内环回 HTTP），不触 UI、不新增测试基础设施、不新增产品导出。
- **第 3 项**：直接断言仓储结果（`binding_evidence` 列与 `bindingEvidence` 读路径、
  `listArtistCandidates`、`getCandidate`、`getFetchScope`、`listAllTasks`、
  实际请求集合），不旁路断言实现内部结构。
- **第 4 项**：只断言 R6-01 的行为（两条不同作品共用目标 URL 时均保留、无重复旧候选、
  自动绑定与任务登记），未附加与需求无关的校验。
- **第 5 项**：用例名以 seq 前缀 `1098` 开头，独立成文件承载该回归；既有
  C28-10/R5-01 用例未改动，后续修改面局限在单文件。

## 五、结论

R6-01 已按 `review-r6.md` 整改：证据去重身份统一为“作品回链按 `source + workId + url`、
其余按 `kind + url`”，Y/71 与 Y/72 共用目标 P/61 时两条 `local_work_author` 均保留，
同作品旧 `local_work_candidate` 不再重复写入；R5-01 与 C28-10 行为不变。红 → 绿用例锁定，
定向 340/340、全量 2809 测试 0 fail、体积 `CODE_COUNT=0`、四支校验器与需求包核查均 PASS。
未提交 git。

CLOSING28_REMEDIATION_R8: READY_FOR_REVIEW
