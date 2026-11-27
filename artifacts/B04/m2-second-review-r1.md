**FAIL／6 项阻断。** 当前沙箱只读，未写入 `artifacts/B04/m2-second-review-r1.md`。以下为报告正文。

# B04 · M2 二审 r1

## 首部

**对象**：M2 统计口径与日志，17 条 seq；施工报告、整改记录、一审 r1—r4、修订后的施工方案、当前 27 件源码与测试改动及现存证据。

**输入**：上述材料、`02_现行规则原件_已修正/`、`ledger/BATCH_PLAN.md` §6.1、当前源码与独立实跑。未修改源码、账目或证据文件。

**判据＝项目最高要求，五项同时成立才可 PASS：**

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是原始 grill 勾选表（536 行 G-CAND ＋ 19 行后发裁决）；勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`）。超限只能按功能边界拆分；禁止压缩、生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 结论

**FAIL／阻断数 6。**

11 行「未实现（欠账）」的生产调用链理由成立，且已登记去向。但报告的 **6 已实现／11 未实现** 不成立：825、826、828、1078、1104 均有实际反例；统计半区另有两处计算错误。

四支校验器及体积检查通过。全量测试因沙箱禁止创建临时目录而失败；Playwright、临时目录落库迁移未执行。环境限制不计入下面六项产品／方案阻断。

## 逐项判定

### 1. 17 行判定

17 行原文均已逐段回查，和规则表逐字一致。259、320、435 的多段义务亦已核对。

下表中：

- C＝`src/server/crawl/counters.js`
- ST＝`src/server/crawl/settlement.js`
- U＝`tests/unit/crawl/counters.test.js`
- I＝`tests/integration/crawl/counters-settlement.test.js`
- J＝`tests/unit/logs/journal.test.js`
- L＝`tests/integration/logs/logs-domain.test.js`

测试位置是实读锚点；未把现存证据中的通过数字冒充本轮复跑结果。

| seq | 独立复核结果 | 实现／证据抽核 |
|---|---|---|
| 197 | 未实现理由成立 | C:14、55；U:19、28、37 |
| 198 | 未实现理由成立 | C:22；U:50、66 |
| 199 | 未实现理由成立；半区算法另有错误 | C:31、93；U:76；阻断 E5 |
| 200 | 未实现理由成立 | C:22；U:101 |
| 205 | 未实现理由成立 | ST:24；U:114、132、153；UI 归 M4 |
| 207 | 未实现理由成立 | `rounds.js:47`；I:142；UI 归 M4 |
| 210 | 未实现理由成立 | C:107；I:82 |
| 248 | 未实现理由成立 | C:154；I:172、204 |
| 259 | 未实现理由成立 | ST:85；I:100、116 |
| 320 | 未实现理由成立 | C:132；I:240；UI 归 M5 |
| 435 | 未实现理由成立；半区算法另有错误 | C:154、170；I:282、299；阻断 E6 |
| 825 | 「已实现」不成立 | `journal.js:60`、`query.js:22`；J:20；阻断 E3 |
| 826 | 「已实现」不成立 | `journal.js:17—18`；J:51；阻断 E1 |
| 827 | 源码生产链及现存测试支持该项 | `query.js:9`、`routes.js:11`；L:117；e2e 本轮未执行 |
| 828 | 「已实现」不成立 | `diagnostics.js:10`；L:103；受 E1、E3 影响 |
| 1078 | 随 828；「已实现」不成立 | 同一导出实现，受 E1 影响 |
| 1104 | 「已实现」不成立 | `error-report.js:14`、`routes.js:38`；L:64；阻断 E2 |

11 行欠账的共同事实已核实：

- `createEngine` 无生产构造调用。
- `closeIfIdle` 唯一源码调用点在未装配的 `engine.js:114`。
- `roundMetrics`、`batchMetrics` 无生产读者。
- 报告逐行登记 B05/B06；205/207 的 UI 指向 M4，320/435 指向 M5。

因此应保留「未实现」；不能改为「待依赖」。同时，这一判定不能豁免已交付统计半区中的错误计算。

### 2. `loc`／`ev` 可复现

已核查全部 17 行，超过要求的 10 行。

共享文件中的下列字面均唯一命中，可供后续回填：

```text
src/server/main.js
...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics })

src/server/main.js
const crawlRounds = createRounds({ repository: crawlRepo, clock, listVersions: crawlVersions.listByWork });

src/web/App.vue
<LogsModal v-if="logsOpen" @close="closeLogs" />

src/web/main.js
errorReport.install(window, Vue);
```

报告仍混写共享文件行号，见观察项；本轮未改账。

### 3. E3／E4 根因修法

这一部分成立：

- `main.js` 已把 `createVersions(db).listByWork` 注入 `createRounds`。
- `settlement.js:65` 直接调用注入函数，未保留未接线回退。
- `010_crawl.sql` 与 HEAD 逐字节一致。
- `012_crawl_settlement.sql` 承担 settlement 列及统计快照表增量。
- 内存真 SQLite 的 v11→12、v0→12 均通过，列与表清单正确。

**临时目录新库版本未执行**，原因是只读沙箱禁止落盘；不把内存探针写成磁盘迁移已验证。

### 4. 方案编号修订

**不成立，见 E4。**

“013 属 M4”“M3 先施工”“新增迁移取当前最大号＋1”仍不能同时满足。若 M3 先应用 014，随后补入的 M4 013 会被跳过，fail-fast 不会发现。

### 5. 改动面

实测恰 **27 件＝12 修改＋15 新增**，最大改动文件 18518 B。

未见以下范围相对 HEAD 改动：

- `ledger/`
- 001—009、010
- `port-pool.js`
- M1 的 engine、gates、scheduler、queue、crawl routes、scope

`fill.json`、`rule-table.md` 相对 HEAD 已有改动，实读对应 M1 回填；不能仅凭 dirty 状态归罪于 M2。本轮未发现 M2 回填越界。

### 6. 五项判定与 gate

| 最高要求 | 判定 |
|---|---|
| ① 功能完整 | **FAIL**：存在可运行反例，六行完成声明不成立 |
| ② 模块化 | **PASS**：职责分层、领域可脱离 UI；体积 count=0 |
| ③ 禁止补丁套补丁 | **PASS**：E3/E4 已回既有职责修正，010 未回改 |
| ④ 禁止给不存在的东西加判定 | **PASS**：未发现本轮新增的虚构回退；TEST_ONLY 面不算功能完成证据 |
| ⑤ 修改空间／单一表示 | **FAIL**：异常发送／接收契约不一致；迁移编号约束存在冲突 |

## 阻断明细

### E1：脱敏器保留 Cookie 后续值及 Basic 凭据

**位置**：[journal.js:17](<D:/program files/tools/codeg-YDP/src/server/logs/journal.js:17>)、`:18`。

正则仅替换第一个 Cookie 值，或把 `Basic` 当作认证值替换，真正凭据仍在日志中。写入和导出复用该实现，导出再次调用不能补救。

违反第 1 项及 GM-165，影响 826、828、1078。

**改法方向**：在唯一脱敏实现中完整处理这些认证文本，并以多 Cookie、Basic、Proxy-Authorization 的实际写入和导出反例验收。

### E2：前端异常不能完整持久化，1104 被误判完成

**位置**：[error-report.js:14](<D:/program files/tools/codeg-YDP/src/web/shell/error-report.js:14>)、`:19—22`；[routes.js:38](<D:/program files/tools/codeg-YDP/src/server/logs/routes.js:38>)。

默认只有满 5 条才发送，生产装配仅调用 `install`，没有剩余批次发送路径。触发一条真实安装回调后，异常只留内存。

即使凑满 5 条，发送方的 `kind/location/at` 也被接收端丢弃；接收端仅读取并未发送的 `entry.detail`。现有测试只核消息，未核持久化后的上下文。

此外，测试直接调用 `journal.append` 写五类样本，不能证明五类真实业务源均已接线。

违反第 1、5 项及 S11；1104 不得判整行已实现。

**改法方向**：在现有采集职责内补齐少量异常的发送生命周期，统一发送／接收字段契约；未接线义务按段登记欠账。

### E3：查看／首次导出可以读出超过 30 天的日志

**位置**：[query.js:22](<D:/program files/tools/codeg-YDP/src/server/logs/query.js:22>)、[diagnostics.js:10](<D:/program files/tools/codeg-YDP/src/server/logs/diagnostics.js:10>)。

查询没有时间窗。导出先读取日志，再写审计；写审计触发的清理发生在读取之后。

内存真库写入日志、时钟推进 31 天后，首次导出仍包含旧行；导出完成后库内才删除该行。

违反第 1 项及 GM-164，影响 825、828。

**改法方向**：在既有读取／导出生命周期落实保留窗口，使查询和导出遵守同一口径；无需据此新增定时器。

### E4：迁移编号仍与施工顺序冲突

**位置**：[construction-plan.md:138](<D:/program files/tools/codeg-YDP/artifacts/B04/construction-plan.md:138>)、`:140`、`:152`、`:155`、`:655—656`；`db.js:44、51、56`。

当前最大号为 012：

- M3 按“当前最大号＋1”取号，会占用预留给 M4 的 013。
- 若 M3 改取 014并先应用，库版本升至 14；M4 后补 013 时，`version <= current` 成立，`ui_pref` 被静默跳过。
- 此时 `current > maxVersion` 不成立，fail-fast 无法发现。

违反第 1、5 项。

**改法方向**：统一迁移编号与实际应用顺序，明确 M3/M4/M5 的落地安排，消除后加低号路径。

### E5：旧详情复用被计为本轮联网成功

**位置**：[counters.js:35](<D:/program files/tools/codeg-YDP/src/server/crawl/counters.js:35>)、`:93`；`settlement.js:81`。

`validDetailCount` 仅判断页全集已知且非空，不检查本轮联网取得事实。旧版本页经过真实 `workFacts` 返回 `previous`，仍被计入有效详情数。

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1292` 明确排除本轮未重新联网取得的可靠缓存。现有 U:76 用“空页＋未知”模拟缓存，未覆盖实际旧页形态。

违反第 1 项。199 已登记未实现，不足以将错误算法作为本 M 合格交付半区。

**改法方向**：依据真实的本轮联网成功事实计数，不能以版本页存在替代。

### E6：存在未知作品时，完整／部分作品 KPI 仍输出确定数字

**位置**：[counters.js:172](<D:/program files/tools/codeg-YDP/src/server/crawl/counters.js:172>)、`:174—175`；`counters-settlement.test.js:299`。

未知作品只使 `newPages=null`；完整和部分作品总量仍输出已核实子集的整数，包括 `partialWorks=0`。

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:3883` 要求任何不能可信算出的 KPI 显示未知，确证为零才显示零。现有测试反而认可这一子集结果。

违反第 1 项。

**改法方向**：分别表示三项 KPI 的可信性，不能把未核实作品直接排除后作为完整批次总量。

## 观察项

1. 回填前，将共享文件定位统一为唯一字面，删除同一事实的漂移行号表示，遵守 `BATCH_PLAN.md:223—226`。
2. `db.js` 循环中的 `current` 是进入迁移前读取的固定值。准确表述应是“已达到该版本后补入的同号文件被跳过”；初始版本 11 时同时存在两份 012，并不会自动跳过第二份。
3. 本轮没有执行浏览器内三源异常触发；E2 通过实际安装回调、真实路由处理器及内存 SQLite 复现，不是新增 e2e 范围要求。

## 复跑输出

以下为本轮实际输出原文节选。

### 改动面、体积、010 字节

```text
Get-ChildItem src,tests -Recurse -File |
  Where-Object { $_.Length -gt 20000 }
```

输出为空；计数：

```text
0
```

字节比较与 status 统计：

```json
{"010_disk_bytes":3742,"010_HEAD_bytes":3742,"010_same_bytes":true,"010_SHA256":"b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c","src_tests_changed":27,"max_changed_bytes":[18518,"tests/integration/crawl/counters-settlement.test.js"]}
```

### 四支校验器

```text
node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B04
PASS BATCH-TABLE B04

node tools/verify-readers.mjs
PASS ZERO-READER keys=674
```

四条命令退出码均为 0。

### 全量测试

```text
node --test
```

退出码 **1**。实际错误节选：

```text
Error: EPERM: operation not permitted, mkdtemp 'D:\tmp\r275-m1-db-XXXXXX'
    at Object.mkdtempSync (node:fs:3134:18)
```

本轮不能记为 0 fail；未引用施工报告的 734 pass 数字。

### 迁移

执行 `node --input-type=module`：使用 `DatabaseSync(':memory:')`；既有库探针先逐份应用当前 001—011，再调用实际 `migrate()`；新库直接调用 `migrate()`。

实际结果：两条路径均返回 12；两者 `crawl_work` 列均为：

```json
["id","round_id","source","work_id","artist_id","release_state","created_at","settlement"]
```

两条路径迁移后表清单均包含：

```text
crawl_round
crawl_round_stat
crawl_task
crawl_task_event
crawl_work
log_entry
rescan_queue
```

完整清单亦已实读核对。**临时目录落库版未执行**。

### 功能反例

命令均为 PowerShell here-string 经 `node --input-type=module` 执行；直接导入当前模块，使用合成凭据及内存数据。

脱敏：

```json
{"probe":"redact","message":"Cookie: sid=SYNTHETIC_ONE; PHPSESSID=SYNTHETIC_TWO","actual":"Cookie: [redacted]; PHPSESSID=SYNTHETIC_TWO"}
{"probe":"redact","message":"Authorization: Basic SYNTHETIC_BASE64","actual":"Authorization: [redacted] SYNTHETIC_BASE64"}
{"probe":"redact","message":"Proxy-Authorization: Basic SYNTHETIC_PROXY","actual":"Proxy-Authorization: [redacted] SYNTHETIC_PROXY"}
```

实际安装异常回调→实际 UI 路由→内存真库：

```json
{"probe":"one-installed-error","pending":1,"sends":0,"stored":0}
{"probe":"five-installed-errors","pending":0,"sends":1,"first":{"id":1,"ts":1700000000000,"category":"ui","level":"error","message":"SYNTHETIC_SINGLE_ERROR","detail_json":null,"detail":null}}
```

日志时钟推进 31 天后导出：

```json
{"probe":"idle-export-retention","exportContainsExpired":true,"afterExportContainsExpired":false}
```

注入既有旧页事实，经实际 settlement 与 counters：

```json
{"probe":"199-reused-old-details","pageFacts":{"pages":[{"page":"p0","source":"P","state":"previous"}],"totalKnown":true},"actual":{"checked":1,"retained":0,"validDetails":1}}
{"probe":"435-unknown-work-kpis","unknown":[{"workId":3,"what":"pages","reason":"pending_or_unverified"}],"kpis":{"newPages":null,"completeWorks":1,"partialWorks":0}}
```

### Playwright

```text
npx playwright test tests/e2e/dashboard/logs-modal.spec.js
```

**未执行**：该入口会启动服务、写入本地数据库并保存截图，当前只读沙箱不允许这些写盘动作。未采用现存 `m2-e2e.txt` 的通过数字代替复跑。

FINAL: FAIL/6