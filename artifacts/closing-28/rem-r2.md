# CLOSING-28 整改 r2 — C28-01…C28-07 闭环

- 批次：`B02`；seq：`1098`
- 依据：`artifacts/closing-28/review.md`（`CLOSING28_AUDIT_R1: FAIL`，C28-01…C28-07）
- 基线：`git HEAD = 92214ece13802eb25fad7ebfe6f5383300ab1670`（工作树改动未提交）
- 交付：`src/` 10 文件（8 改 / 2 新增）、`tests/` 4 文件（3 新增 / 1 改）、本报告
- 顺序：用例（红）→ 实现（绿）→ 邻域与全量门禁

---

## 1. C28-01 · 回链共识与记录外链进入同一仲裁

### 1.1 根因

r1 把非 P 批次与 P 批次拆成两次 `reconcile`：P 回链共识先落库，随后 `hasPixiv` 为真，
本轮的 Y/D 记录外链不再读取（review C28-01）。

### 1.2 改法

- `src/server/identity/startup-discovery.js:359`：本轮待读记录 = 已绑定/待审记录
  （`artistRecords:105`）＋本轮 Y/D 批次识别出的记录（`batchRecords:135`），在绑定前读取。
- `startup-discovery.js:371-373`：Y/D 与 P 的全部批次进入同一次 `reconcile`，`link` 只并入
  P 批次（`:47-58`）；自动绑定条件为候选唯一、无阻塞 retry 且 `!link.retry`（`:63-65`）。
- `startup-discovery.js:264,277,290,372`：`blockingRetry` 只收「仍可能隐藏冲突 P 所有者」的
  Y/D 批次与回链读取；P-only 画师的 Y 补充检索失败只延后本轮，不阻止本地 P 证据
  （`tests/integration/crawl/1098-catalog-start.test.mjs:217` 的既有义务）。

### 1.3 回归证据

`tests/integration/identity/1098-c28-link-arbitration.test.mjs:67`

- 红：`accounts=[["P","611","auto"],["Y","710","auto"]]`（回链共识提前提交 P 绑定）。
- 绿：只绑 `Y/710`，候选 `610/611`；`/artist/show/710` 与 `/ajax/user/610?full=1` 均发生。

---

## 2. C28-02 · 已有冲突候选保留本轮外链证据

### 2.1 根因

r1 对已存在的候选 UID 直接跳过，本轮核实成功的主页/跨链证据被丢弃（review C28-02）。

### 2.2 改法

- `src/server/identity/binding.js:179`：`mergeEvidence` 唯一实现，按 `kind+url` 去重。
- `binding.js:189-201`：`queueCandidate` 对同键待审候选合并证据并经 `repo.updateCandidate`
  落库，返回 `changed`；`autoAssociate` 的 weak 分支复用同一入口（`:206-207`）。
- `src/server/identity/repository.js:338`：`updateCandidate` 唯一写点。
- `startup-discovery.js:47-58`：记录外链与作品回链先合并证据，再进入同一仲裁。

### 2.3 回归证据

`1098-c28-link-arbitration.test.mjs:86`

- 红：P/610 候选只有 `local_work_candidate`，缺 `homepage_link`。
- 绿：610 = `homepage_link users/610` + `local_work_candidate /artworks/61`；
  611 = `homepage_link users/611`；两者仍为 pending。

---

## 3. C28-03 · 已绑定 Y 的混合图库全部改回 Y 名

### 3.1 根因

`collectSamples` 只用本地作品生成样本；任一当前样本名等于目录名即 `return null`，
后续来源与已绑定 Y/D 名都没有机会参与选名（review C28-03）。

### 3.2 改法

- `src/server/wiring/artist-rename.js:64-74`：该来源无本地样本时，已绑定 Y/D 账号的
  `display_name` 作为样本进入同一存在性闸与同一选名。
- `artist-rename.js:40-47`：目录名命中仍停止继续解析作品（保留 640「首个核实命中即停」），
  但不再中止整个改名作业；绑定名继续参与 `standardName`（`:119-131`）。
- `artist-rename.js:145-146`：绑定账号传入样本收集。

### 3.3 回归证据

`tests/integration/identity/1098-batch-rename-y-name.test.mjs:139`

- 红（HEAD 版 `artist-rename.js`，即 r1 基线）：`10 !== 30`（`rem-r2-red-c28-03.log`）。
- 绿：`renamed=30`，目录 `y_artist_1…30`；混合目录的 P/Y/D 文件均保留。

---

## 4. C28-04 · D Wiki 暂时失败不被画师页成功掩盖

### 4.1 根因

D 适配器把画师页 200 当作整体 `ok`，Wiki 503 的重试信号被替换（review C28-04）。

### 4.2 改法

- `src/server/platform/adapters/danbooru.js:128-156`：分别返回 `wikiOutcome` / `pageOutcome`；
  `outcome` 不再被画师页成功覆盖。
- `src/server/wiring/startup-identity.js:114-119`：`readArtistLinks` 把
  `outcome`、`wikiOutcome`、`pageOutcome` 全部纳入 `shouldRetry`。

### 4.3 回归证据

`1098-c28-link-arbitration.test.mjs:105`

- 红：`wikiCalls=1`，D/810 与 P/610 均已绑定。
- 绿：首轮 `wikiCalls=1` 只绑 D/810、P 不绑；第二轮 `wikiCalls=2`，候选 610/611。

---

## 5. C28-05 · HTML 非链接字段不进入强证据

### 5.1 根因

`HREF` 正则在整段 HTML 上匹配，`data-href` 中的 `href` 子串也满足词边界（review C28-05）。

### 5.2 改法

`src/server/platform/artist-record-links.js:4`：改为 `(?:^|\s)href\s*=`，属性必须独立出现；
`data-href` / `x-href` 不再命中。

### 5.3 回归证据

`1098-c28-link-arbitration.test.mjs:134`

- 红：请求 `/ajax/user/610?full=1` 并绑定 P/610。
- 绿：无候选，且该请求未发生。

---

## 6. C28-06 · 按名补查不得读取另一条记录的外链

### 6.1 根因

按名取 JSON 行、按绑定 ID 读页面；同名不同 ID 的记录外链被混用（review C28-06）。

### 6.2 改法

- `src/server/platform/adapters/yandere.js:147`：`own` 校验；不同 ID 的同名行不提供 `urls`。
- `src/server/platform/adapters/danbooru.js:125,131`：同上；不同 ID 时也不读按名寻址的
  Wiki 页，画师页仍按本记录 ID 读取（`:139-146`）。

### 6.3 回归证据

`1098-c28-link-arbitration.test.mjs:148`

- 红：Y/710 被绑 P/610。
- 绿：只有 `Y/710`（manual），无候选，无 `/ajax/user/610?full=1`。

---

## 7. C28-07 · 无本地样本的已绑定 Y 记录进入外链发现

### 7.1 根因

画师枚举只保留有可解析在盘作品者，0 文件的已绑定 Y 画师不进入发现（review C28-07）。

### 7.2 改法

- `startup-discovery.js:328`：有已绑定/唯一待审 Y/D 记录（`artistRecords:105`）的画师，
  即使本轮 0 本地文件也进入发现。
- `startup-discovery.js:352-366`：无 P 时读取这些记录的链接；无 P 批次时走
  `reconcileLinkCandidates`（`:374-381`）。

### 7.3 回归证据

`1098-c28-link-arbitration.test.mjs:163`

- 红：`/api/identify` 建档后运行发现，`requests=[]`、仍只有 `Y/710`。
- 绿：运行后绑定 `P/610`，候选清空，`/ajax/user/610?full=1` 发生。

---

## 8. 红 → 绿与邻域

| 阶段 | 命令 | 实际输出 | 日志 |
|---|---|---|---|
| 红（6 项） | `node --test tests/integration/identity/1098-c28-link-arbitration.test.mjs` | `tests 6 / pass 0 / fail 6`，全部为业务断言失败 | `artifacts/closing-28/rem-r2-red.log` |
| 红（C28-03） | 同上，`1098-batch-rename-y-name.test.mjs`，源码为 HEAD 版 `artist-rename.js` | `tests 2 / pass 1 / fail 1`，`10 !== 30` | `artifacts/closing-28/rem-r2-red-c28-03.log` |
| 绿 | `node --test tests/integration/identity/1098-c28-link-arbitration.test.mjs tests/integration/identity/1098-batch-rename-y-name.test.mjs` | `tests 8 / pass 8 / fail 0`，退出 0 | `artifacts/closing-28/rem-r2-green.log` |
| 邻域 | identity 全部用例 ＋ `640-startup-library-scan` ＋ `1098-catalog-start` ＋ `832-r18-presence-sample` ＋ `946-startup-autorename` | `tests 92 / pass 92 / fail 0` | 控制台 |

---

## 9. 门禁（本人实跑）

| 命令 | 实际结果 |
|---|---|
| `node --test --test-concurrency=1` | `tests 2784 / pass 2783 / fail 0 / cancelled 0 / skipped 1`，`FULL_EXIT=0`（`artifacts/closing-28/rem-r2-full-test.log`） |
| `src/`、`tests/` 代码后缀筛选，长度 `-gt 20000` | `CODE_COUNT=0`；最大改动文件 `repository.js = 19,226 B` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，G 536，退出 0 |
| `node tools/export-contract.mjs --seqs 1098 --out artifacts/closing-28/rem-r2-contract-snapshot.json` | `SNAPSHOT modules=486 seq=274/1 missing=0 state=28` |

说明：首轮全量在 `tests/integration/backup/773-corrupt-recovery-mode.test.js:101` 出现一次
`TypeError: fetch failed / bad port`（恢复服务绑定 `port: 0` 的瞬时失败）；该文件单独复跑
10/10 通过，且与本次 identity/rename 改动无 import 或调用关系，按既有偶发处理。随后全量
复跑得到上表 `0 fail`；`rem-r2-full-test.log` 为复跑日志（同一路径覆盖了首轮失败输出）。

---

## 10. 最高要求第 2—5 项逐条表态

### 第 2 项 · 模块化

- **依赖接口不依赖实现**：`startup-discovery` 只调用 `binding` 导出的
  `mergeEvidence` / `queueCandidate` / `autoAssociate` 与 repository 的 `updateCandidate`；
  适配器只经 `platform/artist-record-links.js` 导出函数取外链事实；未深引用对方内部路径或字段。
- **单一职责**：`mergeEvidence` 只做证据合并；`queueCandidate` 只做候选入队/合并；
  `batchRecords` 只从本轮批次识别记录；`artistRecords` 只汇总已取得记录；`blockingRetry`
  只表达「仍可能隐藏冲突 P 所有者」。移走任一问题，其全部输出一起失效。
- **组合优先于继承**：改动文件未新增 `extends`（0 命中）。
- **状态纪律**：未新增模块级可变状态；归属快照 `state=28` 不变。
- **20 KB**：`startup-discovery.js = 17,079 B`、`binding.js = 16,541 B`、
  `repository.js = 19,226 B`、`artist-rename.js = 9,768 B`，其余 < 10 KB；`CODE_COUNT=0`。

### 第 3 项 · 禁止补丁套补丁

- 候选入队唯一实现 `binding.js:189`；证据合并唯一实现 `binding.js:179`；候选更新唯一写点
  `repository.js:338`；外链属性解析唯一实现 `artist-record-links.js`；P 自动绑定唯一决策点
  `startup-discovery.js:64`。
- 未使用覆写、旁路或兼容层；`blockingRetry` 是同一仲裁函数的显式参数，不是旧行为分支。

### 第 4 项 · 禁止给不存在的东西加判定、校验

- 新增导出均有生产调用方：`mergeEvidence`（binding 内部 + startup-discovery）、
  `queueCandidate`（`autoAssociate` weak 分支 + 两处仲裁）、`updateCandidate`（`queueCandidate`）。
- 删除 review 指出的无消费字段：`candidate-reads.js:16` 的 `artist_id` 投影不再返回。
- 无不可达分支：`blockingRetry` 的两个来源（Y/D 批次、`linked`）均有生产路径。

### 第 5 项 · 必须留下良好的修改空间

- 同一事实只有一种表示：候选证据只在候选行；P 是否可自动绑定只由
  `reconcileSource` 的「唯一候选 + 无阻塞 retry」决定；记录识别只在 `batchRecords`。
- 改动收敛在对应职责文件：链接事实在 `platform/`，仲裁在 `identity/`，改名在 `wiring/`；
  单个 finding 的改动不牵涉其它领域文件。

---

## 11. 本轮未纳入

- r1 一审标注的非阻断项保持原判定：`reconcileLinkCandidates` 未单独包事务（W-02）。
- 未改 UI 视觉、未改抓取执行链、未提交 git。

---

REM_R2: C28-01…C28-07 CLOSED / GATE PASS
