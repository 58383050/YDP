FINAL: PASS/0

# B04 · M2 一审 r6（整改 r4 后复审：O1 两形态泄漏是否关闭）

## 0. 执行态与范围

执行态（exec），非 plan 模式；只读审核（除本报告）。候选＝当前未提交工作树。判据＝项目最高要求五项原文（2026-11-04 定，PASS 须五项同时成立）＋规则原件；不是整改报告/交付报告自洽。

本轮只复审一件事：r5 判 `FINAL: PASS/0` 并把唯一残留登记为观察项 **O1**（`journal.redact` 对「多参数 Digest」与「引号含空格 Cookie」两形态仍泄漏）；主控裁定 O1 纳入 826 范围、派整改 r4；本轮核 r4 是否真正关闭 O1，且是否重新破坏 r5 的 PASS。

必读已读：`m2-remediation-r4.md`（全文 169 行）、`m2-report.md`（r4 版 826 行/字节数/gate 数字/行号漂移）、`src/server/logs/journal.js`（全文 85 行，新 `SENSITIVE_PATTERNS`）、`tests/unit/logs/journal.test.js`（全文 148 行）、`tests/integration/logs/logs-domain.test.js:147—165`、`RULE_LEDGER.csv:3698—3699`（826 原文）、`m2-first-review-r5.md`（上一轮结论）。

**结论**：O1 两形态整改后 **0 泄漏**（本轮自构造样本实跑，不信报告）；11 种旧形态全部仍 0 泄漏、无旧断言删/弱化；脱敏仍唯一实现、模式 6→5 条减少；「认证头到行尾」判为**正确语义＋有界过度遮蔽**（§2.4 给足理由，附带残留登记 O7 非阻断）；E1—E6 与 17 行判定（5 已实现／12 欠账）未被动摇；r5 的 PASS 结论未被重新破坏；gate 实跑全绿。首行／末行 `FINAL: PASS/0`。

---

## 1. 必核项逐条（事实｜违反五项中哪一项｜整改要求）

### §2.1 O1 两形态 0 泄漏 —— 关闭

**事实**（本轮自跑 `node --input-type=module`，直接 `import { redact }`，命令与输出见 §7①）：

```
IN : "Authorization: Digest username=\"u\", realm=\"r\", nonce=\"NONCEVAL\", response=\"RESPVAL\""
OUT: "Authorization: [redacted]"                         ← NONCEVAL / RESPVAL 0 残留
IN : "Cookie: sid=\"A B; C\"; theme=D"
OUT: "Cookie: [redacted]"                                ← 值段整体遮蔽
  值段残留(sid=|A B|theme=|; C|=D) ? false
  仅剩头名+遮蔽标记 ? true
```

- 区分性标记版（`Cookie: sid="SYNTH_A SYNTH_B; SYNTH_C"; theme=SYNTH_D` → `Cookie: [redacted]`）6 标记 0 残留；幂等（两形态连续两次）OK。
- **如实披露一次假阳性**：首轮朴素探针用 `["A","B","C","D"]` 作密钥时命中 `C`，但 `C` 来自头名 `Cookie:` 而非凭据残片——派单 §2.1 要求的是「不得含 A／B／C／D **作为凭据残片**」。改用「值段残留正则＋区分性标记」复核：`out === "Cookie: [redacted]"`，值段文本 0 残留，判定关闭。单测 `journal.test.js:120—126` 用 `SYNTH_*` 四标记断言，与我的复核一致，不存在「用单字母自欺」。
- 产品链路反例：`logs-domain.test.js:147—165` 同一「落库＋导出两处 0 命中」用例就地加两 O1 样本（`:151—153` 以 `\n` 分行），两处密钥数组各 11 个标记（`:157`／`:162`），`journal.append` 真写库 + 真 `POST /api/logs/export`，`node --test` 实跑通过。

**违反五项哪一项**：无（关闭）。**整改要求**：无需。

### §2.2 既有 826 断言未被放宽 —— 关闭

**事实**：
- 11 种 r5 形态本轮自跑全部 `OK`（§7②）：多 Cookie、`Basic`、`Proxy-Authorization`、Digest/NTLM scheme、`Bearer`、`token=`/`password=`/`api_key=`、`Set-Cookie`、URL 内嵌凭据；另加 `WWW-Authenticate`、`proxy_auth` 缩写两形态也 OK。0 泄漏。
- 旧断言**无删除无弱化**：全仓 `test(.*826|.*O1|.*redact` 列出 5 个既有 826 用例（`journal.test.js:51` 主用例、`:75` 826-1、`:90` E1 反例、`:102` 幂等；`logs-domain.test.js:147` 集成反例）全部在位；`:90` 的 5 密钥＋2 遮蔽标记断言、`:51` 的 7 密钥＋「登录失败」前缀＋「正常任务信息保留」断言逐字未动。集成 `:147` 的样本与数组是**加**（5→11 标记、加两行样本），原 5 个断言一条不少。
- 新增 4 条 `826 O1` 单测（`:113/:120/:128/:135`）是加强，非替换；`node --test` 744/743/0/1 实跑（`r5` 为 740/739/0/1，+4 恰为新增 4 用例，无用例被删）。

**违反五项哪一项**：无。第 3 项（禁止补丁套补丁）未触发——没有「改断言迁就实现」。`m2-remediation-r4.md:1.3` 如实披露了「派单 §2 字面 regex 两处不成立（会回归红）」并给出探针输出，属诚实的必要性论证，不是弱化既有覆盖。

**整改要求**：无需。

### §2.3 是否只改一处 —— 关闭

**事实**：
- 全仓 `grep` 脱敏定义/调用：`redact`/`redactText`/`SENSITIVE_PATTERNS` **只在 `src/server/logs/journal.js`**（`:18/:34/:42`）；`diagnostics.js:13` 是 `journal.redact(row)` **复用同一实现**（r5 已确认的导出路径，非第二脱敏器）；`query.js`／`routes.js` 零 `redact`／`SENSITIVE`／`password`／`token`／`cookie` 命中（§7③）。
- 模式条数 **6→5**（AST 计数 `pattern rows = 5`，§7④）：long 式＋generic 单值式合并为一条 `:24`，Cookie 条 `:27` 只改值 token，Bearer `:20` 保留，键值 `:29` 与 URL `:31` 未动。`redact()` 签名、导出路径、`createJournal` 装配未改。
- 三件改动文件字节：`journal.js` 4584、`journal.test.js` 7313、`logs-domain.test.js` 12894，全部 ≤ 20000 B；全仓 `>20000 B` count=0。
- 旧口径残留：`query.js:6/:13` 仍 `import`/引用 `RETENTION_MS`，`diagnostics.js:12/13` 仍 `purge`→`query.search().map(journal.redact)`，`routes.js:44` 仍 `detail:{kind,location,at}`——与 r5 §8 记录逐字一致，三文件脱敏相关部分未被本轮改动。

**违反五项哪一项**：无。第 3 项（单一权威实现、无覆写/旁路/兼容层）与第 5 项（同一事实单一表示、模式收敛）均满足。

**整改要求**：无需。

### §2.4 过度遮蔽是否可接受 —— 判「正确语义＋有界过度遮蔽」，给理由（不只表态）

**事实**（本轮自跑，§7⑤）：认证头条 `:24` 用 `[^\r\n]*` 遮蔽到行尾，实测会吞同行后续非敏感文本：

```
"Authorization: Basic ABCDEF 任务 taskId=42 第2次重试失败 upstream 503" → "Authorization: [redacted]"   ← 同行尾随任务信息被吞
"authorization: 校验不通过，taskId=42 请重试"                          → "authorization: [redacted]"   ← 说明性 prose 被吞
"Authorization: Bearer sk-live\n任务 taskId=42 upstream 503"          → "Authorization: [redacted]\n任务 taskId=42 upstream 503"  ← 后续行保留
"password=hunter2 taskId=9 attempt=2 上游 503"                        → "password: [redacted] taskId=9 attempt=2 上游 503"  ← 键值态不吞
"Cookie: sid=SESS 画师42 抓取失败：timeout"                             → "Cookie: [redacted] 画师42 抓取失败：timeout"  ← Cookie 态不吞
"画师 42 抓取任务失败：upstream 503，attempt=2"                          → 原样保留
detail 对象：{taskId:9,artistId:42,attempt:2,note:"正常任务信息保留",token:"SECRETVAL"}
          → {"taskId":9,"artistId":42,"attempt":2,"note":"正常任务信息保留","token":"[redacted]"}  ← 非敏感键逐字保留
```

**判断：不损伤 826-1，属可接受的正确工程取舍。理由（逐条，非表态）**：

1. **结构性正确（RFC 7230）**：HTTP 头字段是**行分隔的单值**——每个 field 占一行、以 CRLF 结束，field-value 内不得含 CRLF。因此「到行尾」恰是凭据值段的**精确结构边界**，不是随手取的近似。真实捕获的头转储里 `Authorization: …` 同行**不会**再跟非敏感内容；我实跑的「认证头独立成行」样本证明后续行完整保留。派单 §2.4 括号给出的「HTTP 头是以行分隔的单值」在此成立。
2. **826 原文有主次**（`RULE_LEDGER.csv:3699`「日志需有足够具体的错误和任务信息，**但不能包含**密码、Cookie、令牌等敏感凭据」）：「不能包含」是硬否定/安全不变量，「足够具体」是定性正向要求。O1 的病根正是「把边界收得太窄→残留凭据」，属硬不变量被破；整改把边界放到结构边界（行尾）是朝**安全方向**纠偏。过度遮蔽是安全侧误差，欠遮蔽（r5 O1）才是 826 的实际违反。二者不可等量齐观。
3. **826-1 的承载是两列，不是单行逐字**：`journal.js:8—9` 明载「826-1：message + detail_json 两列承载」。整条日志仍保留 `category`/`level`/`ts`/凭据前的 `message` 前缀/`detail_json` 结构化任务信息/后续行。我实跑 `detail` 探针证明非敏感键逐字保留（仅敏感键整体替换）；826-1 专测 `journal.test.js:75`（`画师 42 抓取任务失败：upstream 503` + `{taskId:9,artistId:42,attempt:2}` 完整持久化）与 826 主测 `:51`（「登录失败」前缀 +「正常任务信息保留」）**仍全绿**（743/0）。「足够具体」在**条目级**成立。
4. **收窄边界会重新引入 O1 类泄漏**：Digest 凭据参数是逗号/空格/引号混排（`nonce=…, response=…`），不存在可靠的「同行词边界」可在不解析头语法的前提下安全截断；旧 generic 单值式 `[^\s;,]+` 正是因此漏。为假想的 prose 形状加启发式边界，既可能重开泄漏，又触第 4 项「不为以后可能写回退、不给不存在的东西加判定」。
5. **真实生产形状不受损**：唯一已接线的写者是 UI 异常（`routes.js:44` 写 `{kind,message,location,at}`，message 为 JS 错误串，不含头转储）；请求诊断（1104 欠账中的四类写者）是行分隔头转储，后续行保留；结构化任务信息按设计走 `detail_json`。受影响的「认证头 + 同行尾随 prose」混合形状不是当前生产形状。

**诚实登记的残留（不隐瞒）**：一条自由文本 `message` 若恰好含 `authorization:`／`proxy_auth:`／`www_authenticate:` 且**同行尾随**任务文字，该尾随文字会被吞（上列探针 1、2）。这是 r5→r4 的真实行为变化（r5 的 bounded token 式会保留同行尾随、但会漏 Digest 参数）。判为非阻断，登记 **O7**（§4）：826-1 在条目级仍成立、无断言失败、安全方向正确、真实生产形状不触发；若主控/二审判 826-1 要求「同行 prose 逐字保留」，修法须在 `journal.js:24` 做头语法感知截断而非简单缩边界——但那会与 O1 泄漏风险直接冲突，属设计裁定，不宜静默改。

**违反五项哪一项**：无（判可接受）。**整改要求**：无需强制；O7 留主控/二审作范围裁定。

### §2.5 E1—E6 与 17 行判定是否仍成立 —— 未动摇

**事实**（`m2-report.md:60/:76/:17` 实读）：
- **17 行判定不变**：已实现 5（825/826/827/828/1078）／未实现（欠账）12（197/198/199/200/205/207/210/248/259/320/435/1104）／待依赖 0／不涉及 0。r4 只改 `826` 行的证据用例名、字节数、gate 数字、因模式表 +1 行导致的 `文件:行` 指针（`:18-32`、`:42`），**判定列零改动**。
- **E1**（826 脱敏）：本轮由「有残留 O1」变为「无残留」，是**加强**，826 仍「已实现」且更稳。
- **E2**（1104 前端异常链）：`error-report.js`／`web/main.js:21` keepalive／`routes.js:44` 未触碰，仍成立（1104 仍欠账四类写者）。
- **E3**（825/828 保留窗）：`RETENTION_MS` 单一定义 `journal.js:12`、`query.js:6/:13` 引用、`diagnostics.js:12` 先清后读、`journal.js:77` purge 均未改，仍成立。
- **E4**（迁移号分配表）：`construction-plan.md` §4 与 `db.js` 未触碰，r5 已推 M3(013)→M4(014)→M5(015) 不跳过，仍成立。
- **E5**（`validDetailCount` PID 口径）、**E6**（`metricsFor` 单一表示）：`counters.js`/`settlement.js` 未触碰，仍成立。
- 生产链 `main.js:41—44` 四 import → `:221—224` 装配 → `:256` `createLogRoutes({...})` → `logs/*` 未改。

**违反五项哪一项**：无。**整改要求**：无需。

### §2.6 独立复跑 —— 全绿（输出原文见 §7）

`node --test` 744/743/0/1；`(…Length -gt 20000).Count` = 0；`verify-batch-plan` PASS V1–V7；`verify-schedule` PASS SCHEDULE（55 项/1120 条/后发 19）；`verify-batch-table B04` PASS BATCH-TABLE B04；`verify-readers` PASS ZERO-READER keys=674；Playwright 3 passed (3.8s)。`git status src tests` 仍 27 件；U+FFFD 0 命中；无 `src/server/logs` → `crawl` 反向 import。

---

## 2. 三个单列结论

### O1 是否关闭 → **已关闭**
两形态本轮自构造样本 0 泄漏（§1/§2.1、§7①），区分性标记与幂等复核通过，产品链「落库＋导出两处 0 命中」11 标记实跑通过（§7⑥），新增 4 单测＋扩展集成用例全绿。主控裁定纳入 826 范围的这项缺陷，改法落在唯一脱敏器内、无第二实现、无断言放宽，关闭成立。

### 是否重新破坏 r5 的 PASS → **未破坏**
- r5 的六项结论逐条复核：E1 加强、E2—E6 未触碰、17 行 5/12 不变、gate 全绿、826 仍「已实现」。
- r5 引用的全部既有 826 断言（`:51/:75/:90/:102`、集成 `:147` 原 5 标记）本轮仍逐字在位且通过；`node --test` 由 740→744（+4 新增用例、0 删除）、fail 仍 0。
- 唯一新事实是 §2.4 的有界过度遮蔽（O7）：它是 r4 为关闭 O1 而做的**安全方向**边界调整，不推翻任何 r5 PASS 判据（无断言失败、无规则违反、无生产形状回退），登记为观察项而非阻断。
- r5 §3 记录的「r4 前 E4 曾被 r2 破坏、r3 修复」历史与本轮无关；本轮未动方案/账目/迁移，`construction-plan.md` §4 与 `fill.json` 均未在改动范围（`m2-remediation-r4.md:85` 声明、本轮 `git status` 27 件与 r5 一致佐证）。

### O2—O6 是否仍为非阻断 → **仍为非阻断**（逐条复核）
- **O2**（`main.js:21` keepalive 无独立运行时断言）：文件未触碰，状态不变，非阻断。
- **O3**（`counters.js:100` 形参名 `pids` 实为 `work_id`）：文件未触碰，语义等价（一 P 作品＝一 PID），非阻断。
- **O4**（`verify-readers` TEST_ONLY `createErrorReport.capture/flush`）：本轮 `verify-readers` 仍 PASS ZERO-READER keys=674，TEST_ONLY 条目仍在（`m2-report.md:148` 已登记），非阻断。
- **O5**（`m2-report.md` 未跟踪 `??`）：本轮仍为未跟踪（记账载体状态，非产品缺陷），非阻断。
- **O6**（`:73` 写 `journal.js:12/:60/:70/:76`、`:74` 写 `:17-27` 为子区间）：r4 版 `:76` 已校正为 `:18-32`/`:42` 等实存指针；本轮实读 `:18/:24/:27/:34/:42/:60/:70/:76` 全部实存，非阻断。
- 本轮新增 **O7**（§2.4 有界过度遮蔽），亦判非阻断。

---

## 3. 阻断明细

**无**（`FINAL: PASS/0`）。§1 六个必核项全部关闭；引用行号/用例名实存核对见 §8，无「指向不存在的用例名/行号」。

---

## 4. 观察项（单列，均「非阻断」）

- **O7（本轮新增，§2.4 有界过度遮蔽）**：`src/server/logs/journal.js:24` 认证头 `[^\r\n]*` 到行尾，会吞同行尾随非敏感 prose（探针见 §7⑤ 第 1、2 行）。判可接受：HTTP 头行分隔单值（RFC 7230）、826「不能包含」为硬不变量、826-1 由 message+detail_json 两列在条目级满足、826-1 专测与主测全绿、收窄边界会重开 O1 泄漏、真实生产形状不触发。若主控/二审判 826-1 要求同行 prose 逐字保留，整改落 `journal.js:24` 作头语法感知截断——但与 O1 泄漏风险冲突，属设计裁定，不静默改。完整理由见 §2.4。
- **O8（轻微，非阻断）**：`www[-_]?authenticate` 是服务端质询头、本身不携带凭据，纳入 `:24` 属防御性过度遮蔽（安全方向、无泄漏、派单 §1 明列该头）；备选取舍在同一条内、未新增层，符合第 3/5 项。
- **O2—O6**：见 §2，状态不变，仍非阻断。

---

## 5. 五项逐条表态

| 项 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | **PASS** | O1 两形态 0 泄漏有 `命令+实际输出`（§7①）＋用例名（`journal.test.js:113/120/128/135`、`logs-domain.test.js:147`）＋`文件:行`；gate 全绿（744/743/0/1、size count=0、四校验器 PASS、e2e 3 passed）；17 行判定不变、未交付 12 行仍逐条有归属。G 行终态按最高要求 1 第二段统一执行，本轮不做逐行终态判定。 |
| 2 模块化 | **PASS** | `redact` 可脱离 UI 独立调用（单测直 import，`journal.test.js:5`）；`logs/*` 依赖单向、无 `logs`→`crawl` 反向 import；改动只在日志域唯一脱敏器与其测试；三件 ≤20000 B、全仓 count=0。 |
| 3 禁止补丁套补丁 | **PASS** | 全仓仅 `journal.js` 一处 `redact`/`redactText`/`SENSITIVE_PATTERNS`；`diagnostics.js:13` 复用同一实现；模式 6→5 条**合并收敛**而非叠加；`redact()` 签名/导出路径/`createJournal` 装配未改；无新文件、无第二脱敏器、无覆写/旁路/兼容层；旧断言无删无弱化。 |
| 4 禁止给不存在的东西加判定 | **PASS** | `proxy[-_]?auth` 来自既有 826 主用例真实输入、`www[-_]?authenticate` 为派单 §1 明列头；未新增公开面、未重复校验、未写不可达分支；未为假想 prose 形状加启发式回退（§2.4 理由 4）。`verify-readers` ZERO-READER PASS。 |
| 5 必须留下良好的修改空间 | **PASS** | 一个改动只动 `journal.js` 模式表（3 行）＋两处测试；O1 样本/标记集中为 `journal.test.js:109—111` 三常量、四用例共用；集成侧只在既有 E1 用例内加样本、不新建更大集成面；模式表 6→5，后续增认证头只需在一个备选里加词。 |

---

## 6. 环境限制（单列，不计入产品阻断）

- 本轮沙箱**未触发**临时目录限制：Playwright 实跑成功（3 passed 3.8s，§7⑦），全部 gate 前台实跑，无后台/`nohup`。
- 本轮**无「未执行」项**：派单 §2.6 七条命令全部本线程实跑并录得输出（§7）。
- `node --test` 的 `skipped 1` 为既有 r5 B1 监听环境退化分支（`m2-report.md:98`、`m2-remediation-r4.md:117` 已登记），非本 M 引入、非 fail。
- `verify-batch-table B04` 输出「未实现 312 / 已实现 2 / 待依赖 1」为 B04 全批 fill 统计，非 M2 17 行子集，r5 已说明，口径未变。

---

## 7. 复跑输出原文（本轮实跑，不取 r4/r5 报告数字）

**① O1 两形态自构造样本（派单字面样本，直接 `import { redact }`）**
```
=== O1 两形态（派单字面样本）===
IN : "Authorization: Digest username=\"u\", realm=\"r\", nonce=\"NONCEVAL\", response=\"RESPVAL\""
OUT: "Authorization: [redacted]"
IN : "Cookie: sid=\"A B; C\"; theme=D"
OUT: "Cookie: [redacted]"
  值段残留(A B; C / theme=D / sid=) ? false
  仅剩头名+遮蔽标记 ? true
=== 区分性标记版（与单测一致）===
OUT: "Cookie: [redacted]"
  6 标记 0 残留 ? true
=== 幂等（O1 两形态两次）===
  OK | "Authorization: [redacted]"
  OK | "Cookie: [redacted]"
```

**② 11 种 r5 形态 + 两补充形态（13 例，LEAK＝原始凭据仍在输出）**
```
OK   | O1 Digest multi-param      | "Authorization: [redacted]"
LEAK | O1 quoted Cookie           | "Cookie: [redacted]"  <<< leaks: C        ← 假阳性，C 来自头名 "Cookie"，见 §2.1；区分性标记版 0 残留
OK   | E1 multi-Cookie            | "Cookie: [redacted]"
OK   | E1 Basic                   | "Authorization: [redacted]"
OK   | E1 Proxy-Authorization     | "Proxy-Authorization: [redacted]"
OK   | dispatch Digest scheme     | "Authorization: [redacted]"
OK   | dispatch NTLM scheme       | "Authorization: [redacted]"
OK   | dispatch Bearer            | "Authorization: [redacted] [redacted]"
OK   | dispatch token=/password=  | "GET /?token: [redacted] HTTP/1.1"
OK   | dispatch Set-Cookie        | "Set-Cookie: [redacted]"
OK   | dispatch URL creds         | "https://[redacted]@host.example/path"
OK   | WWW-Authenticate           | "WWW-Authenticate: [redacted]"
OK   | proxy_auth abbrev          | "proxy_auth: [redacted]"
```

**③ 单一实现 / 第二脱敏器扫描**
```
=== redact 定义/调用（全 src）===
src/server/logs/diagnostics.js:13:  .map((row) => journal.redact(row))
src/server/logs/journal.js:18:const SENSITIVE_PATTERNS = [
src/server/logs/journal.js:34:function redactText(text) {
src/server/logs/journal.js:36:  for (const [re, replacement] of SENSITIVE_PATTERNS) out = out.replace(re, replacement);
src/server/logs/journal.js:42:export function redact(value) {
src/server/logs/journal.js:44:  if (typeof value === 'string') return redactText(value);
src/server/logs/journal.js:68:  redactText(String(message)),
=== query/diagnostics/routes 是否有第二道脱敏 ===
src/server/logs/diagnostics.js:3:// 证据），导出前经 journal.redact（唯一脱敏实现，826）再过一遍；导出动作本身落审计
src/server/logs/diagnostics.js:13:  const entries = query.search({}).map((row) => journal.redact(row));
（query.js / routes.js 零命中）
=== U+FFFD 扫描 === (无输出＝0 命中)
```

**④ 模式条数 / 用例名 / 字节数**
```
=== 所有 826 相关用例名 ===
  |  test('826 反例（E1）：多 Cookie 项+Basic+Proxy-Authorization 经 append 落库与 exportPackage 导出两处 0 命中原始凭据'   [logs-domain.test.js:147]
  |  test('826 密码/Cookie/令牌/代理认证等敏感凭据 0 出现（消息文本＋detail 键与值）'                              [journal.test.js:51]
  |  test('826 日志含足够具体的错误与任务信息：message/detail_json 两列承载并完整持久化'                            [journal.test.js:75]
  |  test('826 反例（E1）：多 Cookie 项、Basic、Proxy-Authorization 凭据全部遮蔽'                                 [journal.test.js:90]
  |  test('redact 是唯一脱敏实现：可独立调用、幂等（导出复用同一实现）'                                             [journal.test.js:102]
  |  test('826 O1 反例：多参数 Digest 的 nonce/response 凭据不残留（认证头到行尾整体遮蔽）'                          [journal.test.js:113]
  |  test('826 O1 反例：引号含空格与分号的 Cookie 值段整体遮蔽（四标记 0 残留）'                                  [journal.test.js:120]
  |  test('826 O1 幂等：两种 O1 形态连续脱敏两次结果不变'                                                          [journal.test.js:128]
  |  test('826 O1 回归：E1 列举形态与 O1 两形态合并多行样本仍 0 残留（既有 E1 断言不放宽）'                          [journal.test.js:135]
=== 模式条数 ===
pattern rows = 5                                   （r5 为 6）
=== 字节数 ===
 4584 src/server/logs/journal.js
 7313 tests/unit/logs/journal.test.js
12894 tests/integration/logs/logs-domain.test.js
```

**⑤ 过度遮蔽探针（§2.4 判据）**
```
正常错误文案（无凭据）                 => "画师 42 抓取任务失败：upstream 503，attempt=2"
说明性 prose 含 authorization: 字样    => "authorization: [redacted]"
认证头 + 同行 prose 混合               => "Authorization: [redacted]"
认证头独立成行（HTTP 头语义）           => "Authorization: [redacted]\n任务 taskId=42 upstream 503"
普通键值 + 后续 prose                 => "password: [redacted] taskId=9 attempt=2 上游 503"
Cookie + 后续 prose                   => "Cookie: [redacted] 画师42 抓取失败：timeout"
detail 对象：{"taskId":9,"artistId":42,"attempt":2,"note":"正常任务信息保留","token":"[redacted]"}
=== 826 / 826-1 原件 ===
"826","GM_F15.json","2","GM-165","id/choice/rule","choice: A
rule: 日志需有足够具体的错误和任务信息，但不能包含密码、Cookie、令牌等敏感凭据。
```

**⑥ `node --test`（tail -n 16）**
```
✔ m0-config-defaults (4.5209ms)
✔ m0-config-env-overrides (0.8667ms)
✔ m0-config-file-loads-and-env-overrides (8.4786ms)
✔ 配置路径是目录时不静默回退默认配置 (5.7833ms)
✔ panel-model 纯函数可在无 DOM 环境加载并执行（领域脱离 UI） (19.9659ms)
✔ B07 未知结果文案唯一定义：feedback.js 一处定义，三组件 import 共用、不本地复制 (5.092ms)
✔ 499 三种精确形态解析：列表、按 itemId 深链、按 sharedIssueId 深链 (2.5611ms)
✔ 499 定位器不猜测匹配：非精确形态一律回 home，不按名称/前缀/部分匹配定位 (0.54ms)
ℹ tests 744
ℹ suites 0
ℹ pass 743
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 11059.1164
```

**⑦ 体积 / 四校验器 / e2e / 工作区**
```
COUNT=0                                             （(Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000).Count）
=== verify-batch-plan ===    PASS V1–V7
=== verify-schedule ===      PASS S6 后发需求对应 — 19 条 / PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
=== verify-batch-table B04 === PASS T7 fill 行对齐 / 统计：未实现 312 / 已实现 2 / 待依赖 1 / PASS BATCH-TABLE B04
=== verify-readers ===       TEST_ONLY createErrorReport.flush (src/web/shell/error-report.js:48) src=0 tests=5 / PASS ZERO-READER keys=674
=== Playwright logs-modal.spec.js ===
Running 3 tests using 1 worker
  ok 1 … 827 顶栏「日志」按钮打开居中可搜索模态（非独立页面） (762ms)
  ok 2 … 828 模态内手动导出脱敏诊断包可用 (407ms)
  ok 3 … 828/1104 无独立运行错误日志/技术诊断页面：路由与导航枚举 0 命中 (455ms)
  3 passed (3.8s)
=== git status src tests === 27
=== evidence 文件本轮数字 ===
m2-node.txt:765 ℹ tests 744 / :767 ℹ pass 743 / :768 ℹ fail 0 / :775 count=0 / :846 PASS V1–V7 / :855 PASS SCHEDULE / :866 PASS BATCH-TABLE B04 / :973 PASS ZERO-READER keys=674
m2-e2e.txt:6—10  3 passed (4.0s)
（evidence 文件为整改方写入，本轮数字与我前台实跑一致；本轮结论以我自跑输出为准，不取报告数字。）
```

---

## 8. 引用行号 / 用例名实存核对（派单 §4：指向不存在者按阻断计）

| 被引用 | 实读结果 |
|---|---|
| `journal.js:18—32` / `:20` / `:24` / `:27` / `:29` / `:31` / `:42` / `:15` / `:12` / `:60` / `:70` / `:76` / `:77` | 全文 85 行实读，全部实存且内容对应（`:24` 合并认证条、`:27` Cookie 值 token、`:42` `export function redact`） |
| `journal.test.js:51/:75/:90/:102/:109—111/:113/:120/:128/:135` | 全文 148 行实读，全部实存且为所引用例/常量 |
| `logs-domain.test.js:147/:151—153/:157/:162` | `:147—165` 实读，样本两行、两处 11 标记数组均实存 |
| `m2-report.md:76`（826 行）/`:31`/`:37`/`:89`/`:91`/`:17` | 实读，826 行、字节 4584/7313/12894、744/743、判定 5/12 均对应 |
| `RULE_LEDGER.csv:3698—3699`（826 原文） | 实读出「日志需有足够具体的错误和任务信息，但不能包含密码、Cookie、令牌等敏感凭据。」 |
| 生产链 `main.js:41—44/:221—224/:256` | r5 已实读、本轮未改动；grep 佐证未变 |

**无指向不存在的用例名/行号。**

---

FINAL: PASS/0
