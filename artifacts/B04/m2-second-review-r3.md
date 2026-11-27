FINAL: FAIL/1

# B04 · M2 二审 r3

对象＝当前未提交工作树。范围＝全量只读复审。未修改文件或账目。

判据＝项目最高要求：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**。超限只能按功能边界拆分；禁止压缩、生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 结论

**R2-B1、R2-B2、R2-B3 的整改成立，当前 5 已实现／12 欠账的状态判定成立。**

本轮仍有 **1 项证据阻断**：删除 199 代码后，施工报告未同步统计模块的位置，仍引用不存在的 `counters.js:168`。按本轮纪律计入阻断。

环境造成的测试限制单列，不计入产品阻断。

## 阻断明细

### R3-B1：施工报告仍引用删除代码前的证据位置

**事实位置**：[m2-report.md:73](<D:/program files/tools/codeg-YDP/artifacts/B04/m2-report.md:73>)、`:76`，并涉及 `:66、72、75`。

当前 `counters.js` 只有 **167 个物理行**，报告仍两次以 `:168` 指向 `batchMetrics`，该位置不存在。

其他同源漂移如下：

| 报告位置 | 报告所指 | 当前实际位置 |
|---|---|---|
| `m2-report.md:66` | checked 聚合 `counters.js:59` | `:43`；`:59` 已是 `workFacts` 调用 |
| `:72` | `roundMetrics :119` | `:92` |
| `:73、76` | `batchMetrics :168` | `:141`；文件仅 167 行 |
| `:75` | `roundSnapshot :144` | `:117` |
| `:76` | 可信性判断 `:107` | `:80`；`:107` 已是 status 字段 |

本轮实际读取输出：

```json
{"file":"src\\server\\crawl\\counters.js","physical_lines":167,"matches":{"43":"        checked: checkedStat({ ids: rows.map((r) => r.work_id), batchReliable: true }).count,","80":"    const unverifiable = unknown.length > 0;","92":"    roundMetrics(roundId) {","117":"    roundSnapshot(roundId, { now }) {","141":"    batchMetrics(batchId) {"}}
```

**违反**：第 1 项的可运行证据要求，以及本轮“证据指向不存在的用例名／行号按阻断计”纪律。

**整改要求**：按当前候选同步施工报告中的全部受影响锚点，保留正确的具名用例及欠账归属。无需为维持旧行号改动产品代码。

## 三项整改关闭情况

### R2-B1：关闭

独立构造并执行 **16 例**：

- 既有 13 类：多 Cookie、Basic、多参数 Digest、NTLM、Bearer、Proxy-Authorization、proxy_auth、token、password、api_key、URL 凭据、带空格／分号的引号 Cookie、WWW-Authenticate。
- 新三例：结构化 `api_key`、结构化 `apiKey`、`password="P1 P2"`。

每例均经过：

```text
redact → 实际 journal.append → 内存 SQLite 查库
       → 实际 POST /api/logs/export → 导出包检查
```

新三例实际输出：

```json
{"case":"structured-api_key","directLeaks":[],"appendLeaks":[],"exportLeaks":[],"contextKept":true,"idempotent":true}
{"case":"structured-apiKey","directLeaks":[],"appendLeaks":[],"exportLeaks":[],"contextKept":true,"idempotent":true}
{"case":"quoted-password","directLeaks":[],"appendLeaks":[],"exportLeaks":[],"contextKept":true,"idempotent":true}
{"cases":16,"appendFailures":0,"exportFailures":0,"exportHTTPStatus":200}
```

其余 13 例也逐例断言泄漏数组为空、上下文保留、重复脱敏结果不变。

源码核对结果：

- `journal.js:15` 已补 `api[-_]?key`。
- `:30` 已支持带空格的引号值。
- 仍只有一个脱敏实现、五条模式；导出复用同一实现。
- 原 E1／O1 标记与断言保留，新增覆盖未替换旧断言。

### R2-B2：关闭，删除路线成立

没有找到现成可供 199 稳定使用的、**带轮次归属的逐 PID 联网并验证成功事实载体**。

| 查证项 | 独立结论 |
|---|---|
| 当前迁移与实际表列 | 未记录上述逐 PID、逐轮取得事实 |
| `admission.js:141—143、148—150` | 两处 `revisited` 直接返回，不写访问行 |
| `work_meta.updated_at` | 元数据写入时间，不携逐 PID 网络验证及轮次结果；生产未接线 |
| `crawl_work.created_at` | `repository.js:169—179` 写入候选登记时间，经 `gates.js:13` 传入；不是详情取得时间 |
| engine 装配 | 仍无生产 `createEngine` 构造 |
| 抓取瞬时响应 | backfill 确有成功响应，但现有持久记录不足以支持 199 的轮次统计及恢复 |

本轮内存真库复现：

```json
{"probe":"revisited-persistence","result":"revisited","changedRows":0,"versionCreatedAt":[100,100],"workMetaRows":0}
```

`validDetailCount`、`validDetails`、`pFacts` 在当前 `src/tests` 扫描均零命中。没有保留空函数或以版本时间推算联网成功的产出。

199 在 `m2-report.md:68、84、150` 仍明确：

```text
未实现（欠账）
缺本轮联网取得事实载体
@B05/B06 抓取侧写入本轮取得事实
```

因此本轮删除**不再是冒充产出**，也没有把 199 从覆盖中移除。

### R2-B3：关闭

已逐字核对：

- `construction-plan.md:16` 为六份迁移。
- `:150` 正确区分库版本 `current`、目录最大号 `maxVersion`、跳过条件及逐份 PRAGMA 写入。
- `:239` 已指向 §4 的迁移归属。
- 013＝M3、014＝M4、015＝M5，按施工顺序不会后补低号。

全文扫描：

```text
rg -n -- 'current = MAX\(version\)|4 份迁移|sqlite 010/011' artifacts/B04/construction-plan.md
```

无输出，退出码 1，表示旧三字面均无命中。未发现同类源码证据失真残留。

## 判定表结论

**接受当前 5 已实现／12 未实现（欠账）／0 待依赖／0 不涉及。**

| 判定 | seq |
|---|---|
| 已实现 | 825、826、827、828、1078 |
| 未实现（欠账） | 197、198、199、200、205、207、210、248、259、320、435、1104 |

17 行原文已重新逐段核对，无缺 seq。

对 826／828／1078，当前存在完整的生产装配链：

```text
main.js import
→ journal/query/diagnostics 装配
→ createLogRoutes 注册
→ 唯一脱敏写入／实际导出
```

加上本轮 16 例真实落库、HTTP 导出均零泄漏，**r2 收紧建议所依据的实际反例已经消除，不再坚持收紧**。没有发现仍缺失的具体义务证据；不以未知输入的假想风险否定已实现。

状态列成立，但证据位置列仍须按 R3-B1 修正，两者分别判定。

## 全量复核及五项表态

E2 的 `pagehide→flush`、`keepalive:true`、四字段接收契约保持；E3 仍使用唯一窗口常量，导出先清后读；E6 仍只在 `metricsFor:80` 判断可信性。

本轮剩余统计契约探针：

```json
{"probe":"remaining-counter-contract","roundSources":{"P":{"checked":1,"retained":1}},"snapshotWorks":{"completeWorks":null,"partialWorks":null},"snapshotPages":null,"batchKpis":{"newPages":null,"completeWorks":null,"partialWorks":null}}
```

| 最高要求 | 判定 |
|---|---|
| 1 功能完整与证据 | **FAIL**：存在 R3-B1 失效证据锚；欠账归属和状态计数成立 |
| 2 模块化 | **PASS**：领域可独立运行，体积 count=0 |
| 3 禁止补丁套补丁 | **PASS**：修改落回唯一脱敏器与统计职责，无旁路 |
| 4 禁止虚构判定 | **PASS**：199 错误产出已删除，缺口如实登记 |
| 5 修改空间／单一表示 | **PASS**：可信性与脱敏仍各有唯一权威实现 |

改动面仍为 **27 件＝12 修改＋15 新增**；未发现禁区或 M2 账目越界。010 与 HEAD 逐字节一致：

```json
{"010_same_bytes":true,"010_bytes":3742,"010_sha256":"b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c"}
```

## 复跑输出

### 全量测试

```text
node --test
```

实际退出码 1：

```text
ℹ tests 741
ℹ suites 0
ℹ pass 312
ℹ fail 428
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 6107.12
```

实际错误节选：

```text
Error: EPERM: operation not permitted, mkdtemp 'D:\tmp\r275-m1-db-XXXXXX'
```

已执行命令，但依赖临时目录的用例未执行成功。不能记作本轮全绿；沙箱限制不计产品阻断。

### 体积与四支校验器

```text
(Get-ChildItem src,tests -Recurse -File |
  Where-Object { $_.Length -gt 20000 }).Count
0
```

以下四条命令均实际执行，退出码均为 0：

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

### Playwright

```text
npx playwright test tests/e2e/dashboard/logs-modal.spec.js
```

**未执行**：当前只读沙箱不允许其数据库、截图等写盘动作。未使用一审或施工报告的通过数字冒充本轮复跑。

## 观察项（非阻断）

1. `work_meta.updated_at` 宜表述为“元数据写入时间”。`applyVisit` 即使未传 tags 也能更新时间；这不改变其不能作为 199 联网事实的结论。
2. 日志模块新增注释导致报告中的 append／purge 行号也偏移一行，应随 R3-B1 同步。
3. 当前存活的具名用例均存在；199 已不再引用删除的四个用例。