# B04 · M1 一审 r3：整改 r2 复核（r2 三条阻断是否关闭）

- 上一轮：`artifacts/B04/m1-first-review-r2.md`（`FINAL: FAIL/3`，`456EBF1F…`）。
- 本轮对象：`artifacts/B04/m1-remediation-r2.md`（12400 B / `C16B6623…6869`，末行 `FINAL: 3/3 已改`）及其四处改动。
- 执行方式：`--mode exec` 只读审核。未读 `HANDOFF.md`／`PLAYBOOK.md` 内容（仅取 `Get-Item` 元数据），未进 plan mode，未用 `AskUserQuestion`，未以提问收尾，除本报告外未写任何文件、未 `git add/commit`。本轮无被拒命令，无「未执行」项。
- 范围：只核 r2 三条阻断是否关闭 ＋ gate ＋ 越界；**不重开 r1/r2 已接受的「机制／判定半区已实现」基线**（派单收窄口径，已遵守）。
- 判据 = 项目最高要求五项原文：①功能完整；②模块化（单文件 ≤20000 B）；③禁止补丁套补丁；④禁止给不存在的东西加判定、校验；⑤必须留下良好的修改空间。

## 结论

**FAIL/1。阻断 1 关闭、阻断 2 关闭、阻断 3 关闭；但本轮整改引入 1 项新缺陷 N1，按判定项 6「只判本轮整改是否引入新违反」判 FAIL。**

- **阻断 1 关闭**。§2 五行（618/622/629/630/635）判值均由「待依赖」改为「**未实现（欠账）**」，`loc`／判定列写明已交付半区与所缺半区；625 仍为「**待依赖 @M4**」；§4-1 计数 **已实现 21 / 未实现 8 / 待依赖 1**（21+8+1=30），机械脚本复算 `ROWS=30 / IMPL=21 / UNIMPL=8 / DEP=1`，与 §2 逐行一致；§5-2/§5-3/§5-4 去向叙述与 §2 逐行一致。判定口径 `:45` 已补入 L218「只有规格函数 + 单测而无生产调用方，不算 (乙) 成立」与 L219/L247 的整行判未实现条件。
- **阻断 2 关闭**。1033 行（`:76`）已无「待依赖」字样，只剩「**未实现（欠账）**」一种状态，`loc` 写 (a) 已交付 `engine.js:34—70`、(b) 缺 B05/B06 本体＋组合根注入 `pairs`。`m1-remediation-r1.md` 遵守「只增不改」：原文 L1—85 逐字未动（**前缀哈希实测** = 原 10367 B 全文 SHA256 `416bae176b1ff24f…60b2a`，与派单声明的 `416BAE17…0B2A` 首 8 位／末 4 位完全一致），勘误段 `## r2 勘误` 在末尾 L86—94，明确写「原文不改——证据只增不改」并逐条声明旧「待依赖 7」／1033 矛盾已作废。
- **阻断 3 关闭**。`m1-report.md:93`（§4-4）已删去「engine/repository/gates 全部被测试与互相调用」作为「各有调用方」的依据（现仅以「删去原…依据」的被删文本形式出现），明写「`createEngine`／`createGates` 的生产接线缺位是 §5-1 登记的功能欠账，**不以第 4 项自证覆盖**」；`main.js:199—200` 注释改为「本 M 未构造 engine（功能欠账，见 `artifacts/B04/m1-report.md` §5-1；接线随 B05/B06 组合根落地）」，全仓 grep `最高要求 4` 在 `main.js` **0 命中**；`git diff -- src/server/main.js` 的非注释行全部为 M1 施工期装配（r1/r2 已审的 22 产物内），`node --check` PASS，**仅注释改动、逻辑零改**。
- **N1（新增，本轮唯一 FAIL 来源）**：本轮把 `main.js` 的 2 行注释换成 3 行（净 +1 行），使报告全部 `MJ:` 裸行号锚点漂移 +1——625 生产链首跳引用的 `main.js:239` 现在是**注释行**（`// B04 §5.1 POST /api/crawl/rescan（625/624）…`），实际装配 `createCrawlRoutes({...})` 在 **`main.js:240`**。其余三跳 `routes.js:23`／`queue.js:13`／`repository.js:172` 实测仍精确命中。判定项 1 要求「逐跳核 `文件:行`」，首跳不成立；且 `ledger/BATCH_PLAN.md:223—225` 明文规定共享文件不得以裸行号作唯一锚点（「行号随他批施工漂移…使后续审核无法复现」）。三条阻断的**实质改法**均已到位，FAIL 仅为这一处本轮引入的锚点漂移，主控可据此裁定严重度。

## 逐项判定

| 判定项 | 判定 | 依据（`文件:行`） |
|---|---|---|
| 1. 阻断 1 关闭？ | **关闭**（锚点漂移转 N1） | 五行 `m1-report.md:53/57/64/65/70` 均为「未实现（欠账）」且写明已交付/所缺半区；625 `:60` 仍「待依赖 @M4」；§4-1 `:90` 21/8/1 与机械统计一致；§5 `:99—101` 一致；判定口径 `:45` 补 L218/L219/L247。**四跳代码链仍成立**，但首跳引用行号失准 → N1。 |
| 2. 阻断 2 关闭？ | **关闭** | `:76` 1033 行无「待依赖」；`m1-remediation-r1.md` L1—85 前缀 SHA256 = 原全文哈希，L86—94 为末尾勘误，明文「原文不改」。 |
| 3. 阻断 3 关闭？ | **关闭** | `:93` 明写「不以第 4 项自证覆盖」、删去「全部被测试与互相调用」作依据；`main.js:199—200` 改「功能欠账」、`最高要求 4` 0 命中；`git diff`/`node --check` 证实仅注释改动。 |
| 4. gate 复跑 | **PASS** | 实际输出见 `### 判定项 4 附`。 |
| 5. 越界 | **PASS** | 实际输出见 `### 判定项 5 附`；保护面 0 改动、哈希全符、断言零删弱、`HANDOFF.md` 变动属会话外 主控交接写入。 |
| 6. 五项逐条 | **FAIL（引入 N1）** | 第 1 项：N1 使 `文件:行` 证据锚点不可复现。第 2/3/4 项：未见新违（体积、依赖、单一实现、无新增无调用方公开面自证）。第 5 项：21/8/1 在 §2／§4-1／§5／两份整改报告口径一致（见 `### 判定项 6 附`），但 N1 的「一个 3 行注释改动牵动 6+ 处 `MJ:xxx` 同时失准」本身正是第 5 项「一个小改动不能牵涉太多更改／同一事实不得在多处重复表示」的实例。 |

### 判定项 1 附 — 625 生产链四跳逐跳核（本轮实读源码）

| 跳 | 报告引用 | 实测 `文件:行` | 该行原文 | 结论 |
|---|---|---|---|---|
| 1 | `main.js:239` | **`main.js:240`** | `  ...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => repo.getFetchScope(artistId) != null }),` | **引用失准**：`:239` 现为注释 `// B04 §5.1 POST /api/crawl/rescan（625/624）：经 rescan_queue 提交，无取消排队入口（627）。`；装配在 `:240`。代码链本身成立，锚点漂移 +1 → N1 |
| 2 | `routes.js:23` | `routes.js:23` | `        const { entry, merged } = queue.submit(artistId);` | 精确命中 |
| 3 | `queue.js:13` | `queue.js:13` | `      return repository.enqueueRescan({ artistId, now: clock() });` | 精确命中（`queue.js` 哈希 `13ED035C…` 未变） |
| 4 | `repository.js:172` | `repository.js:172` | `    enqueueRescan({ artistId, now }) {` | 精确命中 |

端点 `CR:10` 亦精确命中（`routes.js:10` `path: '/api/crawl/rescan'`）。漂移根因：`git diff --numstat -- src/server/main.js` = `41  2`，hunk `@@ -187,6 +193,36 @@` 内的注释块由 4 行（L196—199）变 5 行（L196—200），净 +1 行；r2 时 `createCrawlRoutes` 实测在 `main.js:239`（r2 一审 grep 记录），现 `:240`；`crawlStartup.register()` 由 `:268—269` 变 `:269—270`，`ensureStartupRound()` 由 `:212` 变 `:213`。

§2 机械统计（PowerShell 解析 `^\|\s*\d+\s*\|` 行）：`ROWS=30 / IMPL=21 / UNIMPL=8 / DEP=1`；未实现 8 行 = 618、622、626、629、630、632、635、1033，与 §4-1 `:90`、主控实测、整改 r2 `:49—55` 完全同集。

### 判定项 4 附 — gate 复跑实际输出

```
SIZE_GT20000_COUNT=0
GIT_STATUS_SRC_TESTS_LINES=22
-- verify-batch-plan --      PASS V1–V7
-- verify-schedule --        PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
-- verify-batch-table B04 -- PASS BATCH-TABLE B04
-- verify-readers --         PASS ZERO-READER keys=634
```
`node --test`（裸，全仓自发现）末行：
```
ℹ tests 693
ℹ suites 0
ℹ pass 692
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 9873.9904
```
`node --check src/server/main.js` → `NODE_CHECK=PASS`。（`duration_ms` 与主控 9612 ms／整改报告 10283 ms 属运行波动；fail 0、tests 693、skipped 1 一致。）

### 判定项 5 附 — 越界与哈希实测

`git status --porcelain --untracked-files=all` → tracked 修改仅 `M HANDOFF.md`、`M src/server/main.js`、`M tests/integration/server/db.test.js`、`M tests/unit/platform/egress-whitelist.test.js`；`git diff --stat` = `4 files changed, 115 insertions(+), 11 deletions(-)`（r2 为 102 insertions，+13 = HANDOFF.md +12、main.js +1，与本轮注释 +1 行一致）。保护面 `artifacts/B04/construction-plan.md`、`fill.json`、`rule-table.md`、`artifacts/acceptance/`、`ledger/`、迁移 001—009：`git status --porcelain -- <各路径>` **输出为空，0 改动**。`010_crawl.sql` 为本批自有新迁移，非 001—009。`HANDOFF.md` mtime 4:25:36 早于本轮 `m1-report.md` 4:26:20／`main.js` 4:26:25／`m1-remediation-r2.md` 4:27:42，属 主控派单前的会话外交接写入，不在整改 r2 的四处改动内，亦不在派单保护清单内。

SHA256 前 16 位与派单声明逐项相符：
```
B97652A25EA9B54E  artifacts/B04/m1-report.md          20913 B
C7BB59E41B0EBE3F  artifacts/B04/m1-remediation-r1.md  11860 B
C16B6623357E899B  artifacts/B04/m1-remediation-r2.md  12400 B
CDC36136692D7852  artifacts/B04/evidence/m1-node.txt  162149 B（未变）
C21C6CC10863AB1B  src/server/main.js                  15497 B
13ED035CCCCC816C  src/server/crawl/queue.js            1537 B（未变）
E7ECCF9635A3993F  tests/integration/crawl/rescan-queue.test.js 9804 B（未变）
```
断言核对：`grep -n "assert\." tests/integration/crawl/rescan-queue.test.js` 行清单 `50, 52, 53, 55, 56, 63, 64, 71, 82, 91, 93, 110, 111, 117, 119, 120, 137, 139, 162, 163, 165, 166, 170, 185, 186, 188, 190, 192, 193`，与 r2 记录逐行同集；626／632 各 5 条断言、体未动 → **断言零删除、零弱化**。

### 判定项 6 附 — 五项逐条（只判本轮是否引入新违反）

- 计数口径一致性：§2 判定列（30 行）、§4-1 `:90`、§5 `:99—101`、`m1-remediation-r2.md:49—55`、`m1-remediation-r1.md` 勘误 L93 均为 **21/8/1** 且未实现集同为 618/622/626/629/630/632/635/1033；`m1-remediation-r1.md` 原文 L8/L52/L58 的「待依赖 7」为**已作废的归档文本**（勘误 L90—93 明示），不是当前口径，不构成互斥表示。→ 第 5 项「口径一致」子项 PASS。
- 第 2 项（模块化）：size count=0、单向依赖未变、四校验器 PASS，无新违。
- 第 3 项（禁止补丁套补丁）：无覆写／旁路／兼容层，无后置迁移；勘误用「末尾追加」而非改写原文，符合 `AGENTS.md` §4.6「证据只增不改」，无新违。
- 第 4 项：§4-4 已停止以第 4 项自证覆盖功能欠账，`main.js` 注释已去「最高要求 4」，无新增无调用方公开面自证，无新违。
- 第 1 项 + 第 5 项：**N1**（下述）为本轮唯一新违反。

## 阻断明细

### N1 — 本轮 `main.js` 注释 +1 行致全部 `MJ:` 裸行号锚点漂移（新缺陷，非三条阻断之一）

- **违反**：最高要求 ①功能完整（可运行证据 `文件:行` 不可复现）、⑤必须留下良好的修改空间（一个 3 行注释改动牵动 6+ 处同一事实表示同时失准）；派单判定项 1「逐跳核 `文件:行`」、判定项 6「本轮整改是否引入新违反」。规则依据 `ledger/BATCH_PLAN.md:223—225`：「被他批在建改动的共享文件（当前为 `src/server/main.js`…），账目**不得以裸行号作为唯一锚点**——行号随他批施工漂移，等于把同一事实再表示一次（最高要求第 5 项），且使后续审核无法复现。写法：`文件` ＋ **唯一可 grep 的符号或断言字面**…**不写行号**」。
- **原文摘录**（逐处 `文件:行`）：
  - 实测：`src/server/main.js:239` = `  // B04 §5.1 POST /api/crawl/rescan（625/624）：经 rescan_queue 提交，无取消排队入口（627）。`；`:240` = `  ...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => repo.getFetchScope(artistId) != null }),`
  - `m1-report.md:60`（625 实现位置）「CR:10 `POST /api/crawl/rescan`＋**MJ:239 装配**（右键 UI 半区 M4）」→ 应为 `MJ:240`
  - `m1-report.md:90`（§4-1）「待依赖 1（625 @M4，服务半区生产链 **`main.js:239`→**routes.js:23→queue.js:13→repository.js:172 成立）」→ 应为 `main.js:240`
  - `m1-report.md:101`（§5-4）「服务半区生产链成立（**`main.js:239`→**routes.js:23→queue.js:13→repository.js:172）」→ 应为 `main.js:240`
  - `m1-report.md:49`（614）「**MJ:268—269** 启动链登记」→ 应为 `MJ:269—270`；`:51`（616）「**MJ:211—228** `register`」→ 应为 `MJ:212—224`；`:35`（§1）「**L200—229** 构造…**L239** routes 行…**L268—269** 启动链挂登记」→ 相应 +1（且 `main.js（15451 B）` 应为 15497 B）
  - `m1-remediation-r2.md:8`／`:45`／`:55` 三处 `main.js:239` → 应为 `main.js:240`
  - `m1-remediation-r1.md:93`（r2 勘误）`main.js:239` → 应为 `main.js:240`；该文件受「只增不改」约束，**不得回改**，须在新文档中追加指针或改以符号锚点表述
- **为什么是阻断**：本轮为关闭阻断 3 而改 `main.js` 注释，是允许且必要的（判定项 3 PASS）；但注释由 2 行变 3 行后，报告仍以 `main.js:239` 声称「装配」，该行已是注释而非 `createCrawlRoutes` 调用。判定项 1 明确要求逐跳核 `文件:行`，首跳因此不成立；且这正是 `BATCH_PLAN.md:223—225` 预判的「行号漂移使后续审核无法复现」。三条阻断的判值／计数／口径／注释内容全部正确，FAIL 不来自它们的实质改法，只来自这一处锚点漂移。
- **怎么改**（二选一，首选前者）：
  1. **按 `BATCH_PLAN.md:224` 改符号锚点**：把 `m1-report.md` §2/§4-1/§5 与 `m1-remediation-r2.md` 中所有 `main.js` 行号换成唯一可 grep 字面——625 首跳写 `createCrawlRoutes({ queue: crawlQueue, isManaged: … })`、614 写 `crawlStartup.register()` 的启动链、616 写 `ensureStartupRound()`／`crawlScheduler.recover()`；§1 的行号段同步改符号或删除（字节数本就应随文件变动更新）。`m1-remediation-r1.md` 勘误中的 `main.js:239` 因「只增不改」不回改，在整改 r3 报告中登记「以符号锚点为准」即可。这样一次改动后不再随后续注释/装配增删而漂移，同时消除「同一事实 6+ 处重复表示」。
  2. **最低限度**：把上述 6+ 处 `MJ:xxx` 统一 +1（239→240、268—269→269—270、211—228→212—229、L200—229→L201—224、L239→L240、L268—269→L269—270），并同步 §1 的 `15451 B`→`15497 B`；`m1-remediation-r1.md` 勘误同样只在新文档登记指针。此解仍保留裸行号，后续再改注释会再次漂移，不推荐。
- 此项仅涉及报告文字与注释锚点，属内容层；按 `AGENTS.md` §5 改后须回一审、一审 PASS 且候选一致后才可二审。若主控裁定「锚点 +1 属非阻断观察项、留待终局账目统一处理」，可直接判 PASS 并在批次收口登记该观察项——本报告已把实测行号与全部待改位置列全，供主控裁定，不含未决提问。

---

FINAL: FAIL/1
