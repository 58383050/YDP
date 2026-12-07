# CLOSING-28 一审 r1 — Y/D artist.json + Wiki 外链跨站自动建联 / 批量改回 Y 名

- 批次：`B02`；seq：`1098`
- 审核对象：`artifacts/closing-28/exec-report.md`、`artifacts/closing-28/dispatch-exec.md`、工作树未提交代码
- 基线：`git HEAD = 92214ece13802eb25fad7ebfe6f5383300ab1670`；代码改动 6 个既有文件 + 2 个新文件（`git diff` 核对，无提交）
- 结论：**FAIL**（F-01、F-02 均可复现，属 REVIEW.md §1.1/§1.4）

---

## 1. 门禁独立复跑（本人实跑，非引用执行席日志）

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1`（全仓） | `tests 2775 / pass 2774 / fail 0 / cancelled 0 / skipped 1`，`EXIT=0`，`duration_ms 690873.55` |
| `node --test tests/integration/identity/1098-artist-links.test.mjs tests/integration/identity/1098-batch-rename-y-name.test.mjs` | `tests 10 / pass 10 / fail 0` |
| `node --test "tests/integration/identity/1098-*.test.mjs"` | `tests 59 / pass 59 / fail 0` |
| `node --test "tests/integration/platform/1098-*.test.mjs"` | `tests 29 / pass 29 / fail 0` |
| `Get-ChildItem src,tests -Recurse -File` 过滤 >20000 B（8 类代码后缀） | `CODE_COUNT=0` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1974` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`（G 536，`functional_tests_executed: false`） |
| `node tools/export-contract.mjs --seqs 1098 --out <tmp>` | `SNAPSHOT modules=486 seq=274/1 missing=0 state=28` |

门禁数字与执行报告一致；红态日志 `artifacts/closing-28/red-test.log` 为 `9 tests / 0 pass / 9 fail`，失败点在 fixture 取 `fetchArtistLinks` 为 `undefined`（新增 API 不存在），可视为该新能力的红态。

---

## 2. 需求一：Y/D `artist.json`（`urls`）与 Wiki 外链跨站自动建联

### 2.1 已核实的落地

- 外链事实提取：`src/server/platform/artist-record-links.js:12`（只收绝对 http(s)、拒绝带凭据/畸形 href）、`:30`（Moebooru 对象数组 / Danbooru `url_string`）。
- Pixiv 线索解释：`src/server/identity/artist-links.js:9`（主页 → 账号线索，作品 → 作品线索），复用 `parseHomepageUrl`、`workLinkOf`，未另写一套 URL 规则。
- Y 端点：`src/server/platform/adapters/yandere.js:139`（`/artist.json?name=` + `/artist/show/:id`）；D 端点：`src/server/platform/adapters/danbooru.js:116`（`/artists.json?search[name]=` + `/wiki_pages/:name`，缺页回退 `/artists/:id`）。
- 组合根注入：`src/server/wiring/startup-identity.js:106`（`readArtistLinks`）、`:121`（`verifyPixivAccount`），复用既有 `shouldRetry`/端口池；`fetchUser` 的 UID 精确匹配在 `src/server/platform/adapters/pixiv.js:114` 经 `pixivUserVerdict` 完成。
- 仲裁：`src/server/identity/startup-discovery.js:165`，条件为「唯一候选 + 无 pending 冲突 + 无人工解绑 + 账号未被占用 + 本画师无 P 绑定」。
- 9 条用例逐条实跑通过（`1098-artist-links.test.mjs:65/82/97/115/132/147/164/178/189`），覆盖 Y/D 记录、记录与 Wiki 冲突、回链冲突/一致、人工解绑、已绑定不替换、Wiki 404、Wiki 作品链接。

### 2.2 F-01（FAIL，§1.1 / §1.5）：作品 `source` 回链读取处于 retry 时仍自动绑定 P

**证据点**

- 链接阶段只被 `linkRetry` 门控，不看本轮 `result.retry`：`src/server/identity/startup-discovery.js:301`（`if (!hasPixiv)`）→ `:304`（收集链接）→ `:309`（`if (!linkRetry)` 即仲裁）→ `:318`（`result.retry || linkRetry` 只决定延迟，不阻止仲裁）。
- 既有不变量恰好相反：`src/server/identity/startup-discovery.js:249-250`「A pending Y/D read can still hide a conflicting Pixiv owner: P must not confirm this round.」；既有用例 `tests/integration/identity/1098-startup-source-discovery.test.mjs:231`（F-06）也要求 retry 轮只留 pending、下一轮才确认。
- 一旦本轮误绑，下一轮 `collectBatches` 因 `bound.has('P')` 直接跳过 P，回链即使恢复也不会再比对：`startup-discovery.js:218`（`if (bound.has(source) && !readsLinks) continue`）。

**复现（本人在 `%TEMP%` 建临时 probe，复用仓内 fixture/生产 `discoverPendingArtists`，未写入仓库）**

场景：Y 作品 71 的 `source` 指向 Pixiv 作品 61；`/ajax/illust/61` 首次返回 500（retry），恢复后返回 userId 611；Y 记录 `urls` 指向 users/610（`/ajax/user/610` 正常）。

```
ACCOUNTS=[["Y","710","auto"],["P","610","auto"]]
CANDIDATES=[]
ILLUST_CALLS=1
```

即：回链只读了一次（500），冲突账号 611 从未被读取/比对，610 已被自动绑定；下一轮因 P 已绑定不再回读。这与需求「与作品 source 回链协同，无冲突且唯一指向同一账号时自动绑定」及执行报告 §2.1(7)/§2.3 的声明不符。

**问题类别**：跨来源证据协同（同类：所有「链接阶段在证据未决时提前确认」的路径）。
**整改方向（供分诊）**：链接阶段在 `result.retry` 为真时只收集/落候选、不自动绑定（与 `direct.sufficient = false` 同一条不变量），下一轮再仲裁；补一条「回链 retry + 记录链接唯一」用例，断言本轮不绑定、候选保留。

### 2.3 F-02（FAIL，§1.1 / §1.4）：冲突候选丢失外链证据，核实路径无依据

**证据点**

- `reconcileLinkCandidates` 的兜底分支调用 `autoAssociate(..., evidence: [])`：`src/server/identity/startup-discovery.js:187`。空证据被 `classifyEvidence` 判为 weak（`src/server/identity/binding.js:16-20`），从而只落候选；但已提取的 `homepage_link` / `cross_link` 事实被丢弃。
- 候选核实 UI 对空证据直接显示「未获得可核实的匹配依据」：`src/web/artist-panel/SearchCandidates.vue:39`；既有作品回链候选则保留证据（`reconcileSource` 的 `autoAssociate(repo, candidate)`，`startup-discovery.js:70`），两条路径对同一事实的表示不一致。

**复现（同一 fixture，记录 users/610 与 Wiki 作品 61→611 冲突）**

```
CANDIDATES=[{"platform":"P","account_uid":"610","display_name":"pixiv_a","evidence":[],"status":"pending"},
            {"platform":"P","account_uid":"611","display_name":"pixiv_b","evidence":[],"status":"pending"}]
```

需求要求「提取明确的 Pixiv 账号/作品线索并进入跨站自动建联/**核实路径**」；冲突时线索正是用户核实的唯一依据，现在被清空。且用「传空 evidence 强制走 weak」是在绕过 `autoAssociate` 的强度契约（§1.4 旁路信号）。

**问题类别**：证据在候选落库时丢失（同类：所有以空证据调用 `autoAssociate` 的兜底）。
**整改方向（供分诊）**：冲突/被抑制时按 `repo.addCandidate` 落候选并携带真实证据（或给 `autoAssociate` 增加明确的「只入候选」入口），补断言候选 `evidence` 含 `homepage_link`/`cross_link`。

### 2.4 WARNING

- **W-01**：`externalLinksOfHtml` 只靠整页 `href` 扫描（`artist-record-links.js:12-27`），执行报告「相对、mailto、带凭据与畸形 href 一律不算证据」只有代码、无用例；9 条用例仅覆盖「Twitter 链接不误绑」一处。建议补 4 条纯函数用例（相对、mailto、`user:pass@`、畸形百分号），否则该过滤行为无运行证据。
- **W-02**：`reconcileLinkCandidates` 未像 `reconcile`（`startup-discovery.js:195`）那样包 `repo.transaction`；`autoAssociate` 与 `repo.setCandidateStatus`（`:173-176`）是两次提交，中途失败会留下「已绑定 + 仍 pending」的候选。未构造真实故障复现，故按 WARNING 记。

---

## 3. 需求二：批量改回 Y 名验收

### 3.1 已核实

- 用例 `tests/integration/identity/1098-batch-rename-y-name.test.mjs:37` 实跑通过：真实临时图库（`fs.mkdtempSync` + 真实文件）、真实启动发现（`discoverPendingArtists`）、生产改名作业（`src/server/wiring/artist-rename.js:117/180`）、真实重命名器（`renameArtistFolderWithIdentity`）。
- 本人实跑断言成立：`before = ['Pixiv A','Pixiv B','Pixiv C']` → `after = ['y_artist_a','y_artist_b','y_artist_c']`，`renamed=3`、`skipped=[]`，目录内文件名不变，三个画师 `currentName` 均以 `y_artist_` 开头。
- 选名走唯一权威 `resolveStandardName(snapshot, identityRepo.nameSourceOrder())`（`artist-rename.js:103-114`），默认序 `NAME_ORDER = ['Y','D','P']`（`src/server/platform/source-priority-defaults.js`）。

### 3.2 WARNING / 观察

- **O-01**：该用例只提供 Y 名，未构造 D 名与 Y 名并存，因此没有直接证明 `Y > D > P` 的选择序；优先级本身由既有实现与既有用例覆盖，本批只证明「有 Y 名时取 Y 名」。建议补一条 Y+D 同时过闸的断言（Y 胜出）。
- **O-02**：生产触发只在启动：`src/server/main.js:427` 启动发现，`:434` 启动改名；两者都挂在 `libraryReady` 后但**未串行**（发现 promise 未 await）。同一次启动内新绑定的 Y 账号，改名作业可能已先跑完，要到下次启动才改回；会话中人工绑定 Y 也不会即时触发改名。执行报告 §3.3 已声明「不是整机 UI 启动点击」，但未写明「下次启动才生效」。按 R-08 的「启动后台自动改名」口径可接受，故记观察，不阻断；建议主控确认用户是否要求绑定后即时改名。

---

## 4. 最高要求第 2—5 项核对（审核席实读）

- **第 2 项（模块化）**：
  - 依赖单向：`identity/artist-links.js` → `platform/profile.js`、`platform/source-url.js`；`rg "identity/" src/server/platform` 仅命中注释，无反向 import。
  - 组合优先：改动/新增文件 `rg extends` 0 命中；`readArtistLinks`/`verifyPixivAccount` 由 `startup-identity.js` 组合根注入。
  - 状态纪律：`export-contract` 快照 `state=28`，与既有清单一致；新增两文件无 `@state-holder`、无模块级可变业务状态（`HREF` 为只读正则常量，仅经 `matchAll` 使用）。
  - 单一职责：外链事实 / Pixiv 线索解释 / 仲裁 / 端点读取四分，未发现「还…还…」共灭。
  - 20 KB：最大改动文件 `startup-discovery.js = 13,943 B`；`CODE_COUNT=0`。
- **第 3 项（禁止补丁套补丁）**：外链提取、线索解释、绑定仲裁各一处权威；未发现覆写/兼容层。但 F-02 的「空 evidence 强制 weak」属绕过写入契约的旁路信号，须随 F-02 一并整改。
- **第 4 项（禁止给不存在的东西加判定）**：`externalLinksOfHtml`、`recordUrlsOf`、`pixivClues`、`fetchArtistLinks` 均有生产调用方与用例；未发现不可达分支。执行报告所称「删除两处多余判定」在 diff 中不可见（从未提交），不影响本轮判定。
- **第 5 项（修改空间）**：新增模块 980 B / 1,357 B，站点差异留在各自 adapter；Pixiv UID 精确匹配复用 `pixivUserVerdict`，重试分类复用 `shouldRetry`，未出现第二套表示。F-02 使同一「冲突事实」在候选表与链接收集之间出现两种表示（有证据 vs 空证据），违反本项，须修。

---

## 5. FAIL 汇总

| 编号 | 类别 | 位置 | 复现 | 判定 |
|---|---|---|---|---|
| F-01 | 回链未决时自动绑定 P（§1.1/§1.5） | `src/server/identity/startup-discovery.js:301-318`；反例不变量 `:249-250`；既有用例 `tests/integration/identity/1098-startup-source-discovery.test.mjs:231` | 临时 probe：`/ajax/illust/61` 首次 500 → 输出 `ACCOUNTS=[["Y","710","auto"],["P","610","auto"]] CANDIDATES=[] ILLUST_CALLS=1` | 成立 |
| F-02 | 冲突候选丢失外链证据（§1.1/§1.4） | `src/server/identity/startup-discovery.js:187`；UI `src/web/artist-panel/SearchCandidates.vue:39` | 临时 probe：冲突 610/611 → 两个候选 `evidence: []` | 成立 |

**WARNING（不阻断）**：W-01（外链过滤无用例）、W-02（链接仲裁非事务）、O-01（未证明 Y>D>P 选择序）、O-02（改名只在启动触发且与发现未串行）。

---

## 6. 结论

门禁本身全绿（2775/2774/0 fail、`CODE_COUNT=0`、四校验器 PASS、需求包 PASS、快照 `seq=274/1 missing=0 state=28`），需求二的核心改名能力也已用真实临时图库 + 生产作业证明。但需求一的两条核心义务存在可复现缺陷：F-01 在作品回链读取 retry 时仍自动绑定 P，违反「无冲突才自动绑定」及仓内既有不变量；F-02 在冲突路径丢弃已提取的外链证据，使「核实路径」失去依据并在 UI 上显示为「未获得可核实的匹配依据」。按最高要求第 1 项（功能完整）与第 5 项（同一事实不得多处/两种表示），本轮不予通过。

CLOSING28_FIRST_R1: FAIL
