# B04 · M1 一审 r4 — 整改 r3 复核（N1 是否关闭）

一审报告：`artifacts/B04/m1-first-review-r3.md`（15234 B / `6173C497…07E6`，FINAL: FAIL/1，阻断 1/2/3 已关闭，唯一 FAIL＝N1）。
整改对象：`artifacts/B04/m1-remediation-r3.md`（8227 B / `AABD79BA…AA95`，FINAL: 1/1 已改，零代码改动）；`artifacts/B04/m1-report.md` 20913 B / `B97652A2…40F3` → 21760 B / `96BBC102…1071`。
判据：`AGENTS.md` 顶部五项最高要求（2026-11-04）＋ `ledger/BATCH_PLAN.md` §6.1 L223—225（跨批可变共享文件锚点口径）／L218—219、L247（判定分支 D）。
本轮范围：只核 N1 是否关闭，外加「本轮是否引入新违反」与 gate／越界；r1／r2／r3 已接受口径与已关闭的阻断 1/2/3 不重开。
执行：`--mode exec` 只读。除本报告外未改任何文件，未 `git add/commit`；未读 `HANDOFF.md`／`PLAYBOOK.md`（仅取 `HANDOFF.md` 时戳）；未进 plan mode、未用 AskUserQuestion、不以提问收尾。所有数字均来自本轮自己跑的命令输出，未抄派单「主控实测」。

## 结论

**PASS ／ 阻断 0 —— N1 关闭。**

`m1-report.md` 内 `MJ:[0-9]` 与 `main\.js:[0-9]` 实测均 **0 命中**；`L[0-9]+—` 全表精确扫描，唯一命中 `:43` 的 `L223—225` 指 `ledger/BATCH_PLAN.md §6.1`，非 main.js；§1 表 `L34—39` 一类裸行号已全部换成唯一可 grep 的符号字面。r3 的 N1（注释 2→3 行致 625 首跳 `main.js:239` 漂移为注释行）已由符号锚点根除：625 首跳字面实测在 `main.js:240`。`crawlStartup.register()` 在 `main.js` 的 2 命中经实读判定为「同一三元两分支、同一注册调用位确定性可达」，不构成「唯一锚点」缺陷（判定与理由见 `### 判定项 2 附`）。30 行判定、三个独占文件行号、gate、越界六项全部 PASS；本轮未引入新违反。

## 逐项判定

| 项 | PASS/FAIL | 依据 `文件:行`／命令输出 |
|---|---|---|
| 1. N1 是否关闭（裸行号 0 命中＋`L[0-9]+—` 自扫） | **PASS** | `Grep "MJ:[0-9]" artifacts/B04/m1-report.md` → **0 命中**；PowerShell `Select-String` → `MJ_BARE_COUNT=0`<br>`Grep "main\.js:[0-9]"` → **0 命中**；`MAINJS_BARE_COUNT=0`<br>`MJ_LNUM=0`／`MAINJS_LNUM=0`<br>`L[0-9]+—` 精确扫描 → 唯一命中 `m1-report.md:43` 的 `L223—225`，指 `ledger/BATCH_PLAN.md §6.1`，**非 main.js**；其余 `L[0-9]+` 命中 `:45/:53/:57/:65/:70/:76/:99` 全为 BATCH_PLAN.md／construction-plan.md 条款号（L218/L219/L247/L707）<br>`m1-report.md:35`（§1 main.js 行）现为「import 六行 `./crawl/{…}.js`／构造 `const crawlRepo = createCrawlRepository(db)`…／routes 行 `...createCrawlRoutes({ queue: crawlQueue, … })`／启动链 `.then(() => crawlStartup.register())`」，无 `L[0-9]+—` 指 main.js<br>七处 A—F 逐处落地：`:43` 口径声明、`:35`、`:49`(614)、`:51`(616)、`:60`(625)、`:90`(§4-1)、`:101`(§5-4)<br>`main.js:239` 现为注释 `// B04 §5.1 POST /api/crawl/rescan（625/624）…`；装配在 `main.js:240` → **N1 关闭** |
| 2. 新锚点是否满足「唯一可 grep」（L223—225） | **PASS**（不默认接受，见附） | `BATCH_PLAN.md:223` 禁裸行号作唯一锚点（漂移＝同一事实再表示一次、后续审核无法复现）；`:224` 写法＝`文件`＋唯一可 grep 符号字面、不写行号、判据＝该文件内唯一命中；`:225` 本批自有文件仍按 `文件:行`；`:226` 不得 loc 写符号而 ev 留旧行号<br>本轮在 `src/server/main.js` 实测：`createCrawlRoutes({ queue: crawlQueue` → **1 命中** `main.js:240`；`crawlStartup.register()` → **2 命中** `main.js:269`／`:270`；`register() {` → **1 命中** `main.js:212`；`crawlScheduler.recover()` → 1 命中 `:220`；`crawlQueue.recover()` → 1 命中 `:221`<br>判定：2 命中**不构成「唯一锚点」缺陷**，属同一调用位确定性可达；详见 `### 判定项 2 附` |
| 3. 锚点是否真正抗漂移 | **PASS** | 整改 r3 §3「若 main.js 再增删行，符号 grep 命中数不变」在当前形态成立：锚点随符号走不随行号走；r3 的 N1 成因正是注释 2→3 行把 `main.js:239` 变成注释行，现字面实测 `:240`，增删注释不改变其命中数与所指代码<br>「若把 `createCrawlRoutes({ queue: crawlQueue` 折行」属「以后可能」过度防御：最高要求 4／`BATCH_PLAN.md:228` 禁为假设情形预置判定或回退；派单明令「只判当前形态是否足以支撑 625 生产链可复现、不要求新增机制」，不据此提阻断<br>625 四跳全部实读复现，见 `### 判定项 3 附` |
| 4. 是否只改锚点、未改判定 | **PASS** | `Select-String '^\| [0-9]+ \|'` → `ROWS=30`；`grep -c` 三计数 `**已实现**`＝**21**／`**未实现（欠账）**`＝**8**／`**待依赖`＝**1**，与上轮一致<br>8 条逐行核：618(`:53`)、622(`:57`)、626(`:61`)、629(`:64`)、630(`:65`)、632(`:67`)、635(`:70`)、1033(`:76`)；待依赖 1 条 625(`:60`) — 与上轮完全相同<br>判定列文本未动：`:49`「**已实现**：生产已接线（main.js 启动链调用）」、`:51`「**已实现**：recover 经 crawlStartup.register 生产接线」、`:60`「**待依赖 @M4**…」；改的只是「实现位置」列与 §1／§4-1／§5-4 的锚点写法<br>`routes.js:23`／`queue.js:13`／`repository.js:172` 三个单批独占文件行号**原样保留**：`ROUTES23=2`／`QUEUE13=2`／`REPO172=2`（均在 `:90`／`:101`），链尾 `→routes.js:23→queue.js:13→repository.js:172` 未变（按 `BATCH_PLAN.md:225`，改它们才是越界）<br>30 行 seq、用例名、证据、§5 条目无删除／削弱；20913→21760 B（+847 B）全部来自七处锚点替换 |
| 5. gate 复跑（自己跑，不抄派单） | **PASS** | `>20000 B` count＝**0**；`node --test` → `tests 693 / pass 692 / fail 0 / cancelled 0 / skipped 1 / duration_ms 9963.634`；四校验器末行 `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B04`／`PASS ZERO-READER keys=634`；`git status --porcelain -uall -- src/ tests/` → **22 行**；`node --check src/server/main.js` → `NODE_CHECK=PASS`。原文见 `### 判定项 5 附` |
| 6. 越界与五项（本轮是否引入新违反） | **PASS** | 本轮只动两份报告：`m1-report.md` 21760 B／`96BBC102…1071`（mtime 04:42:13）＋新建 `m1-remediation-r3.md` 8227 B／`AABD79BA…AA95`（mtime 04:43:17），与派单声明的字节／哈希一致<br>`src/`、`tests/` **零改动**：status 中 src/tests 相关 22 行与上轮同值；`git diff --stat -- src/server/main.js`＝`1 file changed, 41 insertions(+), 2 deletions(-)`（`--numstat`＝`41  2`）；`main.js` 15497 B／`C21C6CC1…C8B`（mtime 04:26:25，早于本轮）<br>`construction-plan.md` 91527 B／`D336F6AE…`（11-10 10:00）、`ledger/BATCH_PLAN.md` 41188 B／`CC64CC1C…`（11-10 22:44）、`git status --porcelain -uall -- ledger/ artifacts/acceptance/ artifacts/B04/construction-plan.md` → **空**；migrations 仅 `?? 010_crawl.sql`，001—009 无改动；`git log -1`＝`3d4b107 …`（无新提交）<br>五项逐条：① 30 行判定与证据未动、625 链可复现、gate 全绿、勾选表终态未在本 M 收口；② 未增删文件、未改依赖方向、count=0、无 `--no-verify`／阈值改动；③ 改法落回锚点口径本身（符号字面）而非「改数字」后置修缮，七处就地替换；④ 未新增判定／校验／导出／回退，三个锚点字面在 `main.js` 实测 1/2/1 命中均对应真实代码；⑤ **重点 625 同一事实**：`:60`(§2 实现位置列)／`:90`(§4-1)／`:101`(§5-4) 三处同一字面 `...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => repo.getFetchScope(artistId) != null })`，`:90`／`:101` 更带同一链尾，**无第二表示、无残留旧行号**；`:35`(§1) 亦同一字面（`createCrawlRoutes\(\{ queue: crawlQueue` 报告内实测 4 行命中）。该多点同形表示在 r3 之前即已存在（旧版 §4-1／§5-4 同句两次），本轮未新增表示位，按「不重开已接受口径」不判新违反 |

### 判定项 2 附：`crawlStartup.register()` 2 命中是否构成「唯一锚点」缺陷（判定与理由，不默认接受）

**先照字面口径质疑，再给结论。** `BATCH_PLAN.md:224` 的「可回查判据＝全仓 grep 该字面在该文件内唯一命中」是一条机械判据；`crawlStartup.register()` 在 `main.js` 实测 **2 命中**（`:269`／`:270`），不等于 1。且本轮新增的 `m1-report.md:43` 口径声明写「凡引 main.js 一律给唯一可 grep 的符号字面，`grep -c` 期望 1 命中」，与 `:49`／`:51` 两处锚点的实测 2 命中并不完全自洽；整改 r3 §5 第 2 条亦自认「如需字面唯一，可由后续里程碑在分支外收敛为单次调用」。若只按字面机械判定，应记缺陷。**我不默认接受「整改说是同址就同址」，而是实读源码后给出如下判定：不构成「唯一锚点」缺陷**，理由五条：

1. **是同一个三元表达式的两分支，不是两处注册点。** `main.js:268—270` 原文：
   `268  const roundJob = auth`
   `269    ? qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound()).then(() => crawlStartup.register())`
   `270    : Promise.resolve(startupRefresh.startRound()).then(() => crawlStartup.register());`
   两行相邻、同属一条语句，每次启动只走其中一支。`main.js:266` 注释明写「B04：crawl 轮次登记挂同一启动链（seq 614/1100——**唯一开轮位**，仅启动触发）」。即：语义上**一个注册调用位**，与 614 的「唯一开轮位」表述一致。
2. **grep 确定性可达，L223 的「后续审核无法复现」风险不成立。** 该字面在 `main.js` 全文件仅落在 `:269`／`:270` 两个相邻行，无第三处、无歧义落点；审核者 grep 后必然到达同一启动链，不需要解释「到底指哪一处」。符号锚点同样不随行号漂移。
3. **616／614 另有 1 命中的唯一锚点兜底。** `m1-report.md:51` 的 MJ 锚点括注内含 `crawlScheduler.recover()`（1 命中 `main.js:220`）／`crawlQueue.recover()`（1 命中 `main.js:221`），二者都落在方法体 `register() {`（1 命中 `main.js:212`）到 `:223` 之间；`m1-report.md:49` 的 `.then(() => crawlStartup.register())` 亦确定性可达。616 的「方法体」所指确有唯一可 grep 入口。
4. **625 的生产链首跳本身完全合规。** r3 的 N1 所指位置用的是 **1 命中**的 `createCrawlRoutes({ queue: crawlQueue`（`main.js:240`）；2 命中只出现在 614／616 的旁注锚点，不在 625 的四跳链上。派单第 3 项只要求判「当前形态是否足以支撑 625 生产链可复现」，这一点成立。
5. **把它上升为阻断会越出本轮边界。** 若要让字面唯一，唯一修法是改 `main.js` 把三元收敛为单次调用（属代码改动，本轮为零代码整改且派单明令不要求新增机制），或把 614／616 锚点换成 1 命中字面（属文档精度，不改变任何判定）；按最高要求 4 与「不重开已接受口径」，把同一调用位的两分支判成阻断属过度防御。

**保留（记为观察项 1，不阻断）**：按 L224 字面机械口径，2 命中确实≠1；`m1-report.md:43` 的「`grep -c` 期望 1 命中」措辞比它所约束的 `:49`／`:51` 锚点更强。这是措辞精度问题，不是证据不可复现，也不改变任何判定，故不阻断本轮。

### 判定项 3 附：625 生产链四跳实读（当前形态可复现）

| 跳 | 位置 | 原文（本轮实读） |
|---|---|---|
| 1（装配） | `src/server/main.js:240` | `...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => repo.getFetchScope(artistId) != null }),` |
| 2（路由） | `src/server/crawl/routes.js:23` | `const { entry, merged } = queue.submit(artistId);` |
| 3（队列） | `src/server/crawl/queue.js:13` | `return repository.enqueueRescan({ artistId, now: clock() });` |
| 4（落账） | `src/server/crawl/repository.js:172` | `enqueueRescan({ artistId, now }) {` |

`m1-report.md:90`／`:101` 的链尾 `→routes.js:23→queue.js:13→repository.js:172` 与源码逐跳一致；首跳由 1 命中符号字面给出，后三跳按 `BATCH_PLAN.md:225` 用单批独占文件的 `文件:行`。链可复现，无需新增机制。

### 判定项 4 附：计数与独占行号

```
ROWS=30
MJ_BARE_COUNT=0
MAINJS_BARE_COUNT=0
ROUTES23=2
QUEUE13=2
REPO172=2
MJ_LNUM=0
MAINJS_LNUM=0
已实现=21  未实现（欠账）=8  待依赖=1
createCrawlRoutes\(\{ queue: crawlQueue（报告内）=4
```

### 判定项 5 附：gate 输出原文

```
== SIZE_GT20000_COUNT ==
0
== GIT_STATUS_SRC_TESTS_LINES ==
22
== GIT_DIFF_STAT_MAIN ==
 src/server/main.js | 43 +++++++++++++++++++++++++++++++++++++++++++++++++--
 1 file changed, 41 insertions(+), 2 deletions(-)
== GIT_DIFF_NUMSTAT_MAIN ==
41	2	src/server/main.js
== NODE_CHECK ==
NODE_CHECK=PASS
```

```
ℹ tests 693
ℹ suites 0
ℹ pass 692
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 9963.634
```

```
== verify-batch-plan ==
PASS V1–V7
== verify-schedule ==
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
== verify-batch-table B04 ==
统计：未实现 315
PASS BATCH-TABLE B04
== verify-readers ==
  TEST_ONLY  buildEntries.rowKey  (src/web/artist-panel/panel-model.js:88)  src=0 tests=3
PASS ZERO-READER keys=634
```

透明度说明：`node --test` 与四校验器两条命令首次以 `run_in_background` 提交被 print mode 拒绝（`Background command execution is not supported in print mode (-p)`），随即以前台方式重跑并取到上述完整输出。**本轮无「未执行」项**，无抄用派单数字（派单 `duration_ms 9842`，本轮实测 `9963.634`）。

### 判定项 6 附：越界／哈希／时戳

```
artifacts/B04/m1-report.md | 21760 B | 96BBC102B3092CF6CDAD253442945E7ED0EB2562EE8B87B1065CAB6647201071 | mtime=2026-11-11 04:42:13
artifacts/B04/m1-remediation-r3.md | 8227 B | AABD79BAFFE2A200CB2338943134764ED80E1AC0731042A8BFE63E534F1AAA95 | mtime=2026-11-11 04:43:17
artifacts/B04/m1-first-review-r3.md | 15234 B | 6173C4974F959E0C7432BAE971CE71D09CA6C73FDA7D7134A4C093DD607633E6 | mtime=2026-11-11 04:38:19
src/server/main.js | 15497 B | C21C6CC10863AB1B1755A25A19F6C86A8EFF128E071C463960201CB769CA4C8B | mtime=2026-11-11 04:26:25
src/server/crawl/queue.js | 1537 B | 13ED035CCCCC816C3FDC8F6E6E7B2F927963425106EB06111C0C0A2D8F5051C6 | mtime=2026-11-11 04:03:11
src/server/crawl/routes.js | 1306 B | 96EB20302D4ED6D5E000D8CF4911F6A97169D6317BF349243F362624FEE2AA25 | mtime=2026-11-11 03:09:08
src/server/crawl/repository.js | 9606 B | 664F8CC15404A7C8418616CEC6CF57EB2001F5E6FD1BBF81C2117027CDE7EE4C | mtime=2026-11-11 03:11:15
tests/integration/crawl/rescan-queue.test.js | 9804 B | E7ECCF9635A3993F6B58D6388F73E119A7A36511E4BBA47287718D95BF7CA1B4 | mtime=2026-11-11 04:03:18
ledger/BATCH_PLAN.md | 41188 B | CC64CC1CFD7DBB543235B28721DEDB19EF9625B3B046EDE06398D6462FDBBE6F | mtime=2026-11-10 22:44:21
artifacts/B04/construction-plan.md | 91527 B | D336F6AE36159AB5D0EE14BDB35FE34CCB02F44692706700A4921E3938C4431B | mtime=2026-11-10 10:00:58
```

```
== GIT_DIFF_NAME_ONLY ==
HANDOFF.md
src/server/main.js
tests/integration/server/db.test.js
tests/unit/platform/egress-whitelist.test.js
== MIGRATIONS_STATUS ==
?? src/server/db/migrations/010_crawl.sql
== PROTECTED_STATUS ==
（空）
== LOG1 ==
3d4b107 B03 主干补录：7 个超 20 KB 文件按功能边界拆分，M4/M5/M6 代码与全部证据入库
== HANDOFF_MTIME ==
2026-11-11 04:25:36
```

`M HANDOFF.md`（04:25:36）与未跟踪 `test-results/.last-run.json` 时戳均早于本轮两份报告（04:42／04:43），属 `m1-report.md §5-8` 已登记的前置残留，非本轮引入；按派单禁止读 `HANDOFF.md`，未读其内容。`git diff --name-only` 的 4 个已跟踪改动文件均为 B04 M1 施工期既有改动，本轮未新增。

## 阻断明细

无。

## 观察项

1. **`crawlStartup.register()` 2 命中与 `m1-report.md:43` 措辞张力**（对应判定项 2）。按 `BATCH_PLAN.md:224` 字面「唯一命中」机械口径，2 命中≠1，且本轮新增的 `:43` 声明「`grep -c` 期望 1 命中」比 `:49`／`:51` 锚点更强；整改 r3 §5 第 2 条亦自认留待后续里程碑收敛。**不阻断**：2 命中系同一三元两分支、同一注册调用位，确定性可达，证据可复现，不改变任何判定。建议后续轮次把 616 的 MJ 主锚改用 1 命中的 `register() {`，或在 `:43` 补注「三元两分支同址除外」——属文档精度，不属本轮阻断。
2. **`m1-remediation-r3.md` 内 6 处 `MJ:[0-9]`／`main.js:[0-9]`**（`:15`／`:16`／`:17`／`:18` 的「改前」原文引录、`:51`／`:57` 的历史成因叙述）均为**被引用的旧锚点**，不是本轮账目的锚点；账目本体 `m1-report.md` 实测 0 命中。按 `BATCH_PLAN.md:231`「证据只增不改」，整改报告保留「改前」原文属正常留痕，不判违反。
3. **625 链字面在报告内 4 行命中**（`:35`／`:60`／`:90`／`:101`，实测 `createCrawlRoutes\(\{ queue: crawlQueue`＝4），与整改 r3 §2 第 2 条自报一致；派单/整改中「期望 3」属报告内计数口径差异，与 `main.js` 内锚点唯一性无关。四处**同一字面、无第二表示**，符号锚点不随行号漂移；该多点同形表示在 r3 之前即存在，本轮未新增表示位，按「不重开已接受口径」不判新违反。
4. **§1 文件清单字节数为施工期旧值**（如 `m1-report.md:35` 记 `main.js` 15451 B，实测 15497 B；`:24` `queue.js` 1470 B，实测 1537 B）。此为原 M1 交付报告遗留、r1—r3 已接受，本轮未改该列也未新增偏差；不重开，仅登记。
5. **前置残留**：`M HANDOFF.md`、`test-results/` 未触碰，与 `m1-report.md §5-8` 登记一致。
6. **承前观察（不重开）**：`BATCH_PLAN.md:219` 引用的 (a)(b)(c) 三条件在仓内无定义，仅 (b) 可机检；r2 已记录，本轮维持。

FINAL: PASS/0
