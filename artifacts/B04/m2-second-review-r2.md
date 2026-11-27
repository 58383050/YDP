FINAL: FAIL/3

# B04 · M2 二审 r2

对象为当前未提交工作树，范围为全量复审。已核对原件、17 行判定、整改 r2→r3→r4、生产装配、代码及测试证据。全程只读，未写文件。

判据＝项目最高要求：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**。超限只能按功能边界拆分；禁止压缩、生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 结论

**FAIL，3 项阻断：脱敏仍有实际泄漏、有效详情仍以新增版本事实替代联网事实、现行方案存在失真的源码证据和未同步事实。**

E2、E3、E6 的原问题已关闭；E4 的编号分配行为已正确。环境造成的测试限制单列，不计入阻断数。

## 阻断明细

### R2-B1：脱敏仍遗漏结构化 API 凭据及带空格密码

**事实位置**：[journal.js:15](<D:/program files/tools/codeg-YDP/src/server/logs/journal.js:15>)、`:29`、`:50`、`:68—69`。

指定的 13 类样本全部通过，但同一现有输入面仍有两个反例：

- 敏感键正则不包含 `api_key`／`apiKey`，结构化凭据原样落库。
- 普通键值模式在空白处结束，`password="第一段 第二段"` 的后半段残留。

本轮经过实际 `append` 和 `exportPackage` 两条路径，输出为：

```json
{"case":"structured-api-key","direct":{"api_key":"M2R2_STRUCT_APIKEY"},"appendLeaks":["M2R2_STRUCT_APIKEY"],"exportLeaks":["M2R2_STRUCT_APIKEY"]}
{"case":"quoted-password","direct":"task=42 password: [redacted] M2R2_PASS_B\"","appendLeaks":["M2R2_PASS_B"],"exportLeaks":["M2R2_PASS_B"]}
```

**违反**：第 1 项；GM-165 禁止日志包含敏感凭据。影响 826、828、1078。

**整改要求**：回到现有唯一脱敏实现修正这两种表示，并验证实际落库、导出均无残留。不能用已列举样本通过替代整条义务成立。

### R2-B2：E5 仍把“新增版本”当作“本轮联网取得”

**事实位置**：[counters.js:30](<D:/program files/tools/codeg-YDP/src/server/crawl/counters.js:30>)、`:41`；`settlement.js:45`；[admission.js:137](<D:/program files/tools/codeg-YDP/src/server/platform/works/admission.js:137>)—`:142`。

PID 计数单位已修正，但 `isRoundNew` 的实际依据是版本行创建时间，并非本轮联网成功事实。

正常路径如下：

1. 旧轮已保存完整详情。
2. 本轮重新联网取得完整详情，内容未变。
3. `admitSourceRecord` 返回 `revisited`，不创建新版本。
4. 页态仍为 `previous`，`validDetailCount` 返回 0。

本轮用**本地假平台真 HTTP＋内存 SQLite＋实际准入／版本／结算／计数模块**复现：

```json
{"probe":"E5-local-platform-real-HTTP","httpStatus":200,"platformResponses":1,"currentResult":"revisited","versionCreatedAt":[100,100],"validDetails":0}
```

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1292` 要求本轮联网取得并验证有效的 PID 详情计入；没有要求其内容变化或新增版本。

**违反**：第 1 项。199 虽已登记欠账，仍不能把错误计算作为合格交付半区。

**整改要求**：依据真实的本轮联网、验证成功事实按 PID 去重。补“重新取得但内容未变＝1”和“仅复用缓存＝0”两个可区分反例；不得通过伪造新版本或改写旧版本时间补数。

### R2-B3：现行方案的源码证据失真，迁移事实未同步

**事实位置**：[construction-plan.md:150](<D:/program files/tools/codeg-YDP/artifacts/B04/construction-plan.md:150>)，另见 `:16`、`:239`。

`:150` 将以下不存在的源码语句标为证据：

```text
db.js:49 current = MAX(version)
```

实际源码是：

```text
db.js:44  const current = getUserVersion(db);
db.js:49  const maxVersion = ...
db.js:60  db.exec(`PRAGMA user_version = ${version}`);
```

不能将 `current`、目录最大版本 `maxVersion` 和逐份写入的版本混为同一源码事实。

另有两处未同步：

- `:16` 仍写“4 份迁移”，`:69` 与当前分配实际为 010—015 六份。
- `:239` 仍把包含参与表、端口观测等数据的存储统一指向 `sqlite 010/011`。

**违反**：第 1 项的证据准确性及第 5 项的事实一致性。这里不否定已经正确的 013／014／015 分配。

**整改要求**：引用实际源码读写链，删除伪造的代码字面；汇总处引用 §4 权威分配，消除错误计数和旧归属。

## E1—E6 关闭情况

| 项 | 结论 | 独立复核 |
|---|---|---|
| E1 | **未完全关闭** | 原 Cookie／认证头问题已修；另有 R2-B1 两个真实泄漏 |
| E2 | **关闭** | `pagehide→flush` 存在；真实发送表达式含 `keepalive:true`；四字段可经真 HTTP 落库读回 |
| E3 | **关闭** | 窗口常量单处定义；查询过滤；导出先清后读；31 天反例已消除 |
| E4 | **分配行为关闭** | M3→M4→M5 对应 013→014→015，无低号后补；文档证据另见 R2-B3 |
| E5 | **未关闭** | 多页计数单位正确，但联网事实与新增版本仍不等价 |
| E6 | **关闭** | 可信性统一在 `metricsFor`；快照、批次及 KPI 直接消费，未知时一致为 null |

### E1 指定样本及遮蔽语义

本轮自构造以下 13 类样本，每类均执行 `redact`、实际落库、实际导出：

```text
multi-cookie、basic、digest、ntlm、bearer、
proxy-header、proxy-auth、token、password、api-key、
url、quoted-cookie、www-digest
```

每类实际结果均为：

```json
{"directLeaks":[],"appendLeaks":[],"exportLeaks":[],"contextKept":true,"idempotent":true}
```

其中 Digest 包含多个参数及独立 `nonce`／`response` 标记。

对按行记录的认证头，遮蔽至行尾符合其值边界；本轮验证了任务前文和后续错误行仍保留，未据此另立“过度遮蔽”阻断。这不能消除 R2-B1 的其他输入反例。

### E2 实际链路

从当前 `web/main.js` 提取真实发送表达式，保留其 fetch 选项，经实际 HTTP 接收器和日志模块运行：

```json
{"probe":"E2-production-send-real-HTTP","httpStatus":200,"keepalive":true,"saved":1,"pending":0,"storedMessage":"SYNTH_HTTP_FRONTEND","detail":{"kind":"error","location":{"source":"app.js","lineno":12,"colno":3},"at":1794376754947}}
```

这是本地真 HTTP 验证；没有冒充浏览器卸载实跑。

`m2-report.md:80、149` 已明确登记 crawl/task/port/platform 四类生产写者缺位及 B05/B06 去向，1104 继续判欠账成立。

### E3、E6 实跑

```json
{"probe":"E3-31-days","queryContainsExpired":false,"exportContainsExpired":false,"storedAfterExport":false,"RETENTION_MS":2592000000}
{"probe":"E6-single-source","snapshotWorks":{"completeWorks":null,"partialWorks":null},"snapshotPages":null,"batchWorks":{"completeWorks":null,"partialWorks":null},"kpis":{"newPages":null,"completeWorks":null,"partialWorks":null}}
```

`RETENTION_MS` 在 `journal.js:12` 唯一定义，query 直接引用，diagnostics 经唯一 `purge` 实现使用；没有新增定时器。

### E4 号序推演

| 阶段 | 进入时版本 | 已落最大号 | 新迁移是否跳过 | fail-fast |
|---|---:|---:|---|---|
| M3 | 12 | 13 | 13＞12，执行 | 12＞13 为假 |
| M4 | 13 | 14 | 14＞13，执行 | 13＞14 为假 |
| M5 | 14 | 15 | 15＞14，执行 | 14＞15 为假 |

因此，**按方案规定的实际落地顺序，版本门控不会跳过新迁移，也不会因版本比较抛错**。未来 SQL 尚未施工，本结论不冒充其执行验证。

实跑：

```text
rg -n -- 'M12|014_crawl_participation|015_ui_pref|取届时最大号' artifacts/B04/construction-plan.md
```

无输出，退出码 1，表示四种旧口径均无命中。不存在要求恢复“预留号与落地序无关”的原文依据。

### E5 指定反例

指定反例本轮实际结果：

```json
{"case":"three-new","count":1}
{"case":"two-new-one-old","count":1}
{"case":"all-previous","count":0}
{"case":"partial","count":0}
```

这些结果证明计数单位已回到 PID，**不能证明全部 `previous` 都属于未重新联网的缓存复用**。R2-B2 正是这一测试假设遗漏的正常路径。

## 整改链是否引入新问题

- r3 已明确取代 r2 的错误号序、页级计数和重复可信性判断；当前源码未回退到这三种旧实现。
- r4 已修复多参数 Digest、带空格 Cookie 的原泄漏；仍维持唯一脱敏器。
- E5 从错误的页级计数修回 PID 后，仍保留“新增版本＝联网成功”的错误替代。
- 方案修订未传播干净，并留下失真的源码引用，见 R2-B3。
- 未发现新增覆写层、第二发送器、第二脱敏器或额外迁移文件。

## 判定表是否被放宽

报告实际为 **5 已实现＋12 未实现**，17 行原文均重新逐段回查，无遗漏。1104 从已实现收紧为欠账正确。

但当前五行完成声明仍不能全部成立：

| seq | 本轮建议判定 | 理由 |
|---|---|---|
| 197、198、199、200、205、207、210、248、259、320、435 | 保持未实现 | 生产 engine／统计消费链仍缺位；199 另有算法错误 |
| 1104 | 保持未实现 | ui 半区成立，其他义务仍登记欠账 |
| 825 | 维持已实现 | 保留窗原反例已消除 |
| 827 | 维持已实现 | 查询、路由、模态装配及现存证据可定位 |
| 826 | **收紧为未实现** | R2-B1 |
| 828、1078 | **收紧为未实现** | 导出仍可包含 R2-B1 的原始凭据 |

因此当前证据支持 **2 已实现／15 未实现／0 待依赖／0 不涉及**。本轮未改账，也未进行 G 行终态勾选。

保留 826／828／1078 为已实现，会把列举样本通过扩大为整条义务通过，构成判定放宽。

## 五项逐条表态

| 项 | 判定 | 依据 |
|---|---|---|
| 1 功能完整 | **FAIL** | 脱敏、联网详情计数存在实跑反例；部分证据失真 |
| 2 模块化 | **PASS** | 职责分层及领域独立测试保持，体积 count=0 |
| 3 禁止补丁套补丁 | **PASS** | 修法仍落既有唯一职责，无覆写或旁路 |
| 4 禁止给不存在的东西加判定 | **PASS** | 未见新增虚构回退；欠账未以测试调用冒充生产链 |
| 5 修改空间／单一表示 | **FAIL** | 方案同一迁移事实仍有冲突表示；E6 本身已满足单一表示 |

## 复跑输出

### 全量测试

```text
node --test
```

实际退出码 1：

```text
ℹ tests 744
ℹ suites 0
ℹ pass 315
ℹ fail 428
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 6005.0849
```

实际错误节选：

```text
Error: EPERM: operation not permitted, mkdtemp 'D:\tmp\r275-m1-db-XXXXXX'
```

本轮全量未绿，不能采用报告的 743 pass 数字替代。沙箱禁止临时目录造成的执行限制不计入产品阻断。

### 体积

```text
(Get-ChildItem src,tests -Recurse -File |
  Where-Object { $_.Length -gt 20000 }).Count
```

实际输出：

```text
0
```

### 四支校验器

以下命令均实际执行，退出码均为 0：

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

**未执行**：入口会启动服务、写本地数据库及截图，当前只读沙箱不允许。未采用现存证据的通过数字代替。

### 改动范围

`git status --porcelain -uall -- src/ tests/` 实测仍为 **27 件＝12 修改＋15 新增**。

010 与 HEAD 仍逐字节一致，3742 B：

```text
b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c
```

M2 的 17 条账目未被本轮回填；禁区代码及 `ledger/` 未见越界改动。

## 观察项（非阻断）

1. `m2-report.md:78` 的导出端点行号由 `routes.js:51` 漂移至 `:53`；具名路径及处理器仍真实存在，不属于虚构用例。
2. 共享文件仍混写行号与唯一字面，回填时应按 §6.1 统一为唯一字面。
3. 历史 r3 的 `grep -n "013|014|015"` 缺少 `-E`；应新增更正说明。本轮已用实际 `rg` 扫描，未沿用该命令作证据。
4. 当前报告所指具名测试均有实际对应；r4 的四个 O1 用例及集成用例位置已核实。