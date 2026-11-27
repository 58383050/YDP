# B04 · M2 整改 r5（关闭二审 r2 的 R2-B1／R2-B2）

判据＝项目最高要求五项原文（照抄自派单）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定**：不放无调用方的公开面，不重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不牵涉太多更改；同一事实不得在多处重复表示。

> **范围声明（2026-11-11）**：对象＝二审 `artifacts/B04/m2-second-review-r2.md` **FINAL: FAIL/3**。R2-B3（方案源码证据失真）由主控关闭，**本轮不改方案**（`artifacts/B04/construction-plan.md` 不动）。本轮只改两处代码：R2-B1（脱敏唯一实现内修净两处泄漏）、R2-B2（走路径 B：删除冒充产出并登记缺口）。**不改** `fill.json`／`rule-table.md`／`ledger/`／`construction-plan.md`。R2-B1 两条真路径证据成立 → 826/828/1078 按「判定由证据决定」保留「已实现」并换新证据；R2-B2 路径 B → 199 保持「未实现（欠账）」并改理由。判定计数仍为 **已实现 5 ／ 未实现（欠账）12 ／ 待依赖 0 ／ 不涉及 0**。

---

## R2-B1：脱敏器两处列举集外泄漏修净（影响 826/828/1078）

### 事实

二审 r2 `R2-B1` 节（`m2-second-review-r2.md:23—41`）在 13 类列举样本全通过之外，于**同一现有输入面**复现两处真实泄漏，经真实 `append` 与真实 `exportPackage` 两条路径：

```json
{"case":"structured-api-key","direct":{"api_key":"M2R2_STRUCT_APIKEY"},"appendLeaks":["M2R2_STRUCT_APIKEY"],"exportLeaks":["M2R2_STRUCT_APIKEY"]}
{"case":"quoted-password","direct":"task=42 password: [redacted] M2R2_PASS_B\"","appendLeaks":["M2R2_PASS_B"],"exportLeaks":["M2R2_PASS_B"]}
```

根因两处，均在 `src/server/logs/journal.js` 这**唯一**脱敏实现内：

- `SENSITIVE_KEY`（原 `:15`）枚举缺 `api_key`／`apiKey` → `redact()` 的对象键替换（`:51`）对结构化 `detail: { api_key: ... }` 不命中，值原样经 `append`（`:70` `JSON.stringify(redact(detail))`）落库。
- 键值模式的值 token 原为 `[^\s;,]+`（原 `:29`）→ 遇 `password="第一段 第二段"` 在空白处截断，只遮 `password="第一段`，带引号后半段残留。

### 改法落点（`文件:行`）

| 文件:行 | 改法 | 不变量 |
|---|---|---|
| `src/server/logs/journal.js:15` | `SENSITIVE_KEY` 正则内补 `api[-_]?key`（覆盖 `api_key`／`apiKey`／`APIKEY`／`api-key`） | **不新增模式条数**；仅在同一条正则内补全枚举 |
| `src/server/logs/journal.js:28—30` | 键值值 token `[^\s;,]+` → `(?:"[^"]*"|[^\s;,]+)`；引号串在前（先长后短），与同文件 `:27` Cookie 规则同款写法 | `SENSITIVE_PATTERNS` 仍 **5 条**（`:20/:24/:27/:30/:32`），无新增模式；`:28—29` 注释写明「826/R2-B1；不新增模式条数」 |
| `src/server/logs/journal.js:43`/`:51`/`:62—70` | **未改**：`redact()`、对象键替换、`append` 脱敏入口保持原样 | 修法落回既有唯一职责，无第二套脱敏、无旁路 |
| `tests/unit/logs/journal.test.js:151—183` | 新增单测，用例名含 `826 R2-B1`（`:151`）：经 `append` 落库后 4 种 api-key 变体＋`P1`/`P2` 0 残留（`:167—169`），`task=42` 与 `detail` 非敏感部分保留（`:170—171`），`redact()` 纯函数 deepEqual 复核（`:173—177`），既有 `password=hunter2 token=eyJhbGci` 短式仍遮蔽（`:181—182`） | 既有 826 / E1 / O1 断言**未删未放宽** |
| `tests/integration/logs/logs-domain.test.js:147—179` | 826 反例用例改名 `826 反例（E1/R2-B1）`（`:147`）；message 加 `\ntask=42 password="P1 P2"`（`:159`）、detail 加 `api_key: 'M2R2_STRUCT_APIKEY'`（`:160`）；`secrets` 单一数组（`:162—166`）覆盖原 11 个 E1 标记＋`M2R2_STRUCT_APIKEY`/`P1`/`P2`；**真路径 1**（`:167—172`）`rows(db)` 查库、**真路径 2**（`:173—178`）`POST /api/logs/export` 导出 JSON，两处逐标记断言 0 命中 | 同一用例、同一断言集，不新增测试旁路 |

### 验证（命令＋实际输出）

**① 正则隔离探针（写入前先证规则成立）** — `node --input-type=module -e` 直接调 `redact()`：

```
$ node --input-type=module -e 'import {redact} from "./src/server/logs/journal.js"; console.log(JSON.stringify({struct:redact({api_key:"S",apiKey:"S",APIKEY:"S","api-key":"S"}),quoted:redact(`task=42 password="P1 P2"`),plain:redact("password=hunter2 token=eyJhbGci api_key=SECRET")}))'
{"struct":{"api_key":"[redacted]","apiKey":"[redacted]","APIKEY":"[redacted]","api-key":"[redacted]"},"quoted":"task=42 password: [redacted]","plain":"password: [redacted] token: [redacted] api_key: [redacted]"}
```

（4 种变体全 `[redacted]`；带空格引号密码整段遮蔽、无 `P2` 残留；普通短式仍遮蔽。）

**② 两条真路径端到端探针（真库 + 真 HTTP）** — 复现二审同一输入面，走真实 `append` 落库与真实 `POST /api/logs/export`：

```
$ node --input-type=module -e '<建真库/装配 journal+query+diagnostics+routes+http，append 两样本后分别查库与 POST /api/logs/export>'
{"probe":"R2-B1-two-real-paths","appendLeaks":[],"exportLeaks":[]}
```

（`appendLeaks`/`exportLeaks` 均为 `[]` ＝ 二审复现的两处泄漏在落库、导出两条真路径同时归零。）

**③ 定向两文件跑（用例级证据）**：

```
$ node --test tests/unit/logs/journal.test.js tests/integration/logs/logs-domain.test.js
✔ 826 反例（E1/R2-B1）：多 Cookie 项+Basic+Proxy-Authorization 经 append 落库与 exportPackage 导出两处 0 命中原始凭据 (77.1393ms)
✔ 826 反例（E1）：多 Cookie 项、Basic、Proxy-Authorization 凭据全部遮蔽（不只第一项/不只 scheme） (0.2834ms)
✔ 826 R2-B1：结构化 api_key 键与带空格引号密码 0 残留（append 落库 + redact 纯函数两条路径） (15.3048ms)
ℹ tests 20
ℹ pass 20
ℹ fail 0
```

**④ 全量 gate**（原文见 `artifacts/B04/evidence/m2-node.txt`：`✔ 826 R2-B1…` 在 `:632`；计数 `:763—770`）：

```
ℹ tests 741
ℹ pass 740
ℹ fail 0
ℹ skipped 1
```

### 五项自证（第 2—5 项）

- **第 2 项**：`journal.js` 4803 B ≤ 20000 B；脱敏仍可脱离 UI 单测（`:151` 单测直接调 `redact()`）。未新增文件、未新增层。
- **第 3 项**：两处修法都落在 `journal.js` 既有唯一实现内（一条正则补枚举、一条模式改值 token），`diagnostics.js` 导出仍经 `journal.redact(row)` 复核；无第二套脱敏、无覆写、无旁路、无兼容层。
- **第 4 项**：未放无调用方公开面、未加不可达分支、未为「以后可能」写回退；`SENSITIVE_PATTERNS` 条数不变（5），只收紧值边界。
- **第 5 项**：改动集中 1 个产品文件 2 行＋2 个测试文件；`secrets` 单一数组承载全部标记，不在多处重复列举； Cookie 与键值共用同一「引号串在前」写法，不新造第二套语法。

---

## R2-B2：删除冒充 `validDetailCount` 产出（路径 B，seq 199 登记欠账）

### 事实

二审 r2 `R2-B2` 节（`m2-second-review-r2.md:43—66`）指出：`validDetailCount` 的 `isRoundNew` 实际依据是**版本行创建时间**，并非「本轮联网成功取得并验证有效」；正常路径「本轮重新联网取得完整详情、内容未变」下 `admitSourceRecord` 返回 `revisited`、不创建版本行、页态仍 `previous`，`validDetailCount` 返回 0，复现输出：

```json
{"probe":"E5-local-platform-real-HTTP","httpStatus":200,"platformResponses":1,"currentResult":"revisited","versionCreatedAt":[100,100],"validDetails":0}
```

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1292` 要求计入「本轮联网取得并验证有效」的 PID 详情，未要求内容变化或新增版本。派单：**先查证、留命令输出**，再选 (A) 按真实事实实现，或 (B) 删除伪造产出并登记缺口。

### 为何没有可用事实（查证输出）

**`[1]` 迁移层：无任何「本轮联网取得详情」事实列**

```
$ grep -rniE "fetched_at|last_fetch|fetch_ts|visit_at|visited|network_ok|round_fetch|detail_fetch|本轮取得|联网取得|抓取时间戳|访问事实" src/server/db/migrations/
exit=1
```

（0 命中。`work_version` 唯一时间列是 `created_at`（`009_platform.sql:36`），`work_meta` 是 `updated_at`（`:44`），`crawl_round_stat` 只有 `taken_at` + `snapshot_json`（`012_crawl_settlement.sql`）；没有记录「本轮是否联网、何时取得」的列。）

**`[2]` 准入层：`revisited` 两个返回点都不落任何行**

```
$ grep -nE "revisited|insertVersionRows" src/server/platform/works/admission.js
5://   (0) 同 (source, source_pid) 再发现 → 内容不变 'revisited'／变则新版本行 'versioned'，不进跨源步。
142:          return { result: 'revisited', workId: existing.work_id, workSourceId: existing.id };
147:        const versionIds = insertVersionRows(existing.work_id, existing.id, record, now, prior);
149:          return { result: 'revisited', workId: existing.work_id, workSourceId: existing.id };
170:        const versionIds = insertVersionRows(workId, workSourceId, record, now, []);
220:  function insertVersionRows(workId, workSourceId, record, now, prior = []) {
```

（`:142`「内容未变」与 `:149`「`insertVersionRows` 零插行」两处 `revisited` 都是纯 `return`，无 INSERT、无版本行、无访问行；`insertVersionRows`（`:220`）只在 `versioned`／`independent` 内容变化路径调用。）

**`[3]` 元信息层：`work_meta.updated_at` 只由标签写入触发**

```
$ grep -nE "updated_at|applyVisit|applyTagsFromVisit" src/server/platform/works/metadata.js
20:  function applyVisit({ workId, source, tags, now: at }) {
26:        updated_at: at ?? now(),
29:        `INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, ?, ?)
31:           tags_json = excluded.tags_json, meta_source = excluded.meta_source, updated_at = excluded.updated_at`,
32:      ).run(workId, next.tags_json, next.meta_source, next.updated_at);
40:  function applyTagsFromVisit({ workId, source, tags }) {
53:    applyVisit({ workId, source, tags });
57:  return { applyVisit, applyTagsFromVisit };
```

（`updated_at` 唯一写者是 `applyVisit`（`:20/:26/:29—32`），唯一调用方是 `applyTagsFromVisit`（`:53`，标签写入触发），不是「联网取得详情」触发。）

**`[4]` `src/` 调用方：元信息模块无生产读者**

```
$ grep -rnE "applyVisit|applyTagsFromVisit|createMetadata" src/server --include="*.js"
src/server/platform/works/metadata.js:11:export function createMetadata(db, { priority, now = Date.now } = {}) {
src/server/platform/works/metadata.js:20:  function applyVisit({ workId, source, tags, now: at }) {
src/server/platform/works/metadata.js:40:  function applyTagsFromVisit({ workId, source, tags }) {
src/server/platform/works/metadata.js:53:    applyVisit({ workId, source, tags });
src/server/platform/works/metadata.js:57:  return { applyVisit, applyTagsFromVisit };
```

（`src/` 内只有定义与自调用，无外部生产读者；仅测试引用。）

**结论**：现行工程没有一处记录「本轮联网成功取得并验证有效」的事实载体；`work_version.created_at` 只在内容变化时出新行、`revisited` 不落行、`work_meta.updated_at` 只由标签写入触发，三者都**不等价**于「本轮联网取得」。按第 4 项（不得为不存在的事实加判定）与派单「不得伪造新版本行／改写旧行时间戳补数」，**不存在可按 (A) 实现的真实事实**，故走 **路径 (B)**：删除冒充产出、登记缺口、去向 `@B05/B06` 抓取侧写入本轮取得事实。

### 改法落点（`文件:行`）

| 文件:行 | 删除内容 |
|---|---|
| `src/server/crawl/counters.js:1` | 文件头与 `metricsFor` 产出注释中把「有效详情」列为产出的措辞 → 改为「per-source 检查/保留/新增页、work 级完整/部分收录作品数」；`classifyPidPages` import（`:7`）、`checkedStat`（`:14`）、`retainedCount`（`:22`）、`createCounters`（`:28`）、`metricsFor`（`:33`）、`roundMetrics`（`:92`）、`roundSnapshot`（`:117`）、`batchMetrics`（`:141`）全部保留且行为不变 |
| `src/server/crawl/counters.js`（原 `:35` 区） | 整段删除 `export function validDetailCount({ pids, pageFactsByPid })` 及其 8 行 199 文档注释 |
| `src/server/crawl/counters.js`（原 `:71` 区） | 删除 `const pFacts = new Map();`、`for (const r of rows) { if (r.source === 'P') pFacts.set(...) }` 收集、`if (pFacts.size > 0) { sources.P.validDetails = … }` 赋值 |
| `tests/unit/crawl/counters.test.js:1—5` | 头注释改「seq 197/198/200/205」并加 199 欠账说明（`:4—5`）；import 收窄为 `{ checkedStat, retainedCount }`（`:11`）；删除 4 个 199 用例（「199 P 有效详情仅计本轮联网取得…」「199 同 PID 重试成功计 1…」「199（E5·r3）PID 作品详情口径…」「199（E5·r3）D001…」） |
| `tests/integration/crawl/counters-settlement.test.js:116—131` | 259 用例内删除 `assert.equal(stat.snapshot.sources.P.validDetails, 1, 'E5·r3 PID 作品详情口径…')`；其余断言（unknown 清单、workCounts null、per-source newPages 5、`sources.P.checked === 2`、`newPages === null`）全部保留 |

未留空壳函数、未留注释掉的代码、未新建迁移文件、未改 schema、未在 `query.js`／`diagnostics.js`／`routes.js` 加二次脱敏。

### 验证（命令＋实际输出）

**① 删除干净度硬门（派单要求 0 命中）**：

```
$ grep -rn "validDetails\|validDetailCount" src tests ; echo grep-exit=$?
grep-exit=1
```

（无输出且 `grep-exit=1` ＝ 0 命中；原文 `artifacts/B04/evidence/m2-node.txt:974—977`。）

**② 残留扫描（确认无「把新版本行／版本页存在当联网取得」的措辞）**：

```
$ grep -rnE "pFacts|本轮实际联网取得|新版本行" src/server/crawl/
（0 命中；仅剩 `settlement.js:22` 的 `isRoundNew` 页分类注释，属 205 页级判定，非 199 联网取得声明）
```

**③ 定向统计/结算测试**：

```
$ node --test tests/unit/crawl/counters.test.js tests/integration/crawl/counters-settlement.test.js
ℹ tests 22
ℹ pass 22
ℹ fail 0
```

**④ 全量 gate**（`artifacts/B04/evidence/m2-node.txt`）：`node --test` **741 / 740 / 0 fail**（744→741 ＝ 删 4 个 199 用例 ＋ 加 1 个 `826 R2-B1` 用例，净 −3）；`(Get-ChildItem … Length -gt 20000).Count` = `0`；四支校验器 `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B04`／`PASS ZERO-READER keys=674`；Playwright `3 passed (3.7s)`（`m2-e2e.txt`）。

### 五项自证（第 2—5 项）

- **第 2 项**：`counters.js` 10331 → **8700 B**、`counters.test.js` 9893 → **7345 B**、`counters-settlement.test.js` 19105 → **18893 B**，全部 ≤ 20000 B；统计纯函数仍可脱离 UI 单测。
- **第 3 项**：删除的是**冒充产出**而非根因修的补丁——把不存在的「联网取得」事实从统计口径中移除，不留旁路、不留兼容层、不以后置迁移修缮基线；197/198/200/205/207/210/248/259/320/435 的既有一套口径完全不动。
- **第 4 项**：正是对「不存在的东西加判定」的清理——删掉以「新版本行／版本页存在」冒充「本轮联网取得」的判定；未留任何空的「以后再说」函数或注释代码，未给不存在的抓取事实编造载体。
- **第 5 项**：删除集中在 1 个产品文件＋2 个测试文件；199 的欠账理由与去向在 `m2-report.md` §2 行与本报告**各一处**登记，不在多处重复表示；`grep` 0 命中证明同一事实未留第二份残留。

---

## 报告末尾：五项逐条表态

| 项 | 判定 | 依据 |
|---|---|---|
| 1 功能完整 | **PASS** | R2-B1 两处泄漏在落库＋导出两条真路径 0 命中（`R2-B1-two-real-paths` 探针、`826 反例（E1/R2-B1）` 用例、定向 20/20、全量 741/740/0）；R2-B2 删除冒充产出后 199 如实登记欠账并有归属 `@B05/B06`，未丢 seq 覆盖；826/828/1078 换新证据、199 换新理由，判定由证据决定（不放宽凑数、不收紧避责） |
| 2 模块化 | **PASS** | 所有改动文件 ≤ 20000 B（最大 18893 B），全仓 `>20000 B` count=0；`pre-commit` 钩子无例外、未用 `--no-verify`、未上调阈值；领域仍可脱离 UI 测试 |
| 3 禁止补丁套补丁 | **PASS** | 两处修法都落回 `journal.js` 唯一脱敏实现与 `counters.js` 唯一统计口径；无第二套脱敏、无覆写／旁路／兼容层、无新增迁移文件、无后置修缮基线 |
| 4 禁止给不存在的东西加判定 | **PASS** | R2-B2 即此项清理：删除以「新版本行」冒充「本轮联网取得」的判定，`grep -rn "validDetails\|validDetailCount" src tests` 0 命中，未留空函数／注释代码／「以后可能」回退；未给不存在的抓取事实编造载体 |
| 5 必须留下良好的修改空间 | **PASS** | 改动面仍 27 件（12 改＋15 新增），本轮未新增文件；`secrets` 单一数组、Cookie 与键值共用同一引号串写法、199 欠账单一登记；字节数变化均为净删除，一个小改动不牵涉多处 |

**未改清单（逐项确认）**：`artifacts/B04/construction-plan.md`、`ledger/*`、`fill.json`、`rule-table.md` 均未触碰；`src/server/db/migrations/*` 无新增或改动；`src/server/logs/query.js`／`diagnostics.js`／`routes.js` 未加二次脱敏；未伪造新版本行、未改写旧行时间戳；M2 以外领域未改。
