# B04 · M2 整改 r2（关闭二审 r1 的 E1—E6）

派单判据＝项目最高要求五项原文（`AGENTS.md` 顶部照抄，PASS 须五项同时成立）。
阻断来源：`artifacts/B04/m2-second-review-r1.md` **FINAL: FAIL/6**，六条全部成立（主控已核）。

## FINAL: 6/6 已改

- E1（journal.js 唯一脱敏实现补全）✅
- E2（ERP 生命周期＋两端字段契约统一＋五类 writer 逐段登记欠账）✅
- E3（查询/导出共用保留窗口径；导出先清后读）✅
- E4（迁移号显式分配表落到方案，013/014/015 三号互不抢占）✅（内容层，须回一审）
- E5（validDetailCount 只认本轮联网取得事实）✅
- E6（存在未知作品 → 三 KPI 一并置 null）✅

---

## 1. 逐阻断：事实｜改法落点｜验证

### E1 · 脱敏器漏网（826／828／1078）

**事实**：原 `journal.js` 正则只替换第一个 Cookie 值；`Basic` 的凭据值未被替换（scheme 段被当值替换）。写入与导出复用同一实现，导出再调一次救不回来。

**改法落点**（唯一脱敏实现内，`src/server/logs/journal.js:17—27`，未新建第二套脱敏器）：
- `:19` Bearer（scheme＋令牌两段一并遮蔽）；
- `:21` Basic/Digest/NTLM 两段式（scheme＋凭据一并遮蔽，凭据不再残留）；
- `:23` 认证头任意残余单值形态（含 Proxy-Auth）；
- `:26` Cookie/Set-Cookie 整个值段（逐 token＝非空白非分号，含全部分号分隔项；边界在空格后的非分号 token 处，不吞同行后续头）；
- `:28` password=/token=/api_key= 等键值形态；
- `:30` URL 内嵌凭据（保留）。
顺序敏感：先长形态后短形态，避免只遮 scheme 残留凭据。

**验证**：
- unit：`tests/unit/logs/journal.test.js:76`「826 反例（E1）：多 Cookie 项、Basic、Proxy-Authorization 凭据全部遮蔽」——5 个合成凭据逐一断言 0 残留＋幂等；
- integration：`tests/integration/logs/logs-domain.test.js:147`「826 反例（E1）：多 Cookie 项+Basic+Proxy-Authorization 经 append 落库与 exportPackage 导出两处 0 命中原始凭据」——同一样本（3 Cookie 项＋Basic＋Proxy-Auth）落库查库、导出 JSON 两处逐一断言 0 命中；
- 实跑：`redact(sample)` → `"Cookie: [redacted] Authorization: [redacted] Proxy-Authorization: [redacted]"`，二次调用不变（幂等）。

### E2 · 前端异常采集跑不通（1104）

**事实**：`error-report.js:14` 默认 5 条才发，生产只调 `install`、无剩余批次发送路径；`routes.js` 接收端丢掉 `kind/location/at`（只读未发送的 `entry.detail`），发送端不写 `detail`。

**改法落点**（既有职责内，未新建模块）：
1. `src/web/shell/error-report.js:26—33`：`install` 注册 `pagehide` 强制 flush——缓冲未满也有发出路径；不新增定时器。
2. 字段契约统一为同一组四字段：发送方载荷 `kind/message/location/at`（不变）；接收端 `src/server/logs/routes.js:44` 改为 `detail: { kind, location, at }` 按同一组落库（`message` 直入 message 列）——不再一端发 A 端读 B。
3. 五类业务源：`ui` 类生产写者已真通（ERP→routes→journal）；`crawl/task/port/platform` 四类无生产写者——**逐段登记欠账**：`m2-report.md` §2 表 1104 行判「未实现（欠账）」、归属列「四类写者 @B05/B06」、§5-5 同步；未以测试直调 `journal.append` 冒充（该用例已改名为「逐类持久化**载体**」并注明生产写者随各域批次）。

**验证**：`tests/integration/logs/logs-domain.test.js:110`「1104（E2）装配后真实入口：install→onerror→pagehide 强制 flush→POST /api/logs/ui→log_entry 落库，kind/location/at 均可读回」——假 target 走真实 `install`→真实 `onerror` 回调→真实 `pagehide` 侦听器→真实 HTTP POST→真库，断言 `pending 1→0`、落库行 `JSON.parse(detail_json)` 得 `kind='error'`、`location={source,lineno,colno}`、`at` 为数值、凭据 0 残留。既有 ERP 链用例（`:64`）补同契约读回断言。

### E3 · 30 天窗口在查询/导出上失效（825／828）

**事实**：`query.js` 无时间窗；`diagnostics.js` 先读后写审计，清理发生在读之后，首次导出仍含超 30 天旧行。

**改法落点**：
- 窗口常量只在 `journal.js:12` 定义一次并**导出**（`export const RETENTION_MS`）；
- `src/server/logs/query.js:12`：查询加 `ts >= clock() - RETENTION_MS`（import journal 常量，不复制数值；`createLogQuery({ db, clock })`，组合根 `main.js:223` 注入同一 clock）；
- `src/server/logs/diagnostics.js:12`：`exportPackage` **读之前**先 `journal.purge({ now: clock() })`（复用唯一清理实现，无定时器）。

**验证**：`tests/integration/logs/logs-domain.test.js:165`「825/828（E3）：查询与首次导出遵守同一 30 天窗口」——真库写 1 条、时钟推进 31 天：GET `/api/logs` 不含该行；POST `/api/logs/export` 首次导出不含；导出后库内该行已删。三条断言全绿。

### E4 · 迁移编号与施工顺序冲突（方案，内容层）

**事实**：M3 按「当前最大号＋1」会占 M4 预留的 013；若 M3 取 014 先应用，M4 后补的 013 会被 `version <= current` 静默跳过。

**改法落点**（按主控已定口径落方案；`artifacts/B04/construction-plan.md`）：
- §4「编号硬约束」段新增**迁移号显式分配表**（唯一权威表示）：`013_port_observation.sql`＝M3、`014_crawl_participation.sql`＝M5、`015_ui_pref.sql`＝M4；编号顺序只需唯一、不必与里程碑先后一致；**禁止先落者占用后来者的预留号；新增里程碑须追加新号，不得插号**；原「一律取当前最大号＋1」规则**作废**（注明二审 E4 推翻理由）。
- 同步处：`:69`（技术栈树）、`:117`（015 只由 prefs 读写器写）、`:138`（§4 引言）、`:140`（硬约束段重写）、`:150`（crawl_participation→014）、`:152`（port_observation→013）、`:155`（015_ui_pref.sql）、`:230`（ui_pref（015））、`:241`（缩写表 M10—M15）、`:344`（seq 282 → M15/CR）、`:653`（M3 行→013 预留号）、`:655`（M5 行→M14）。
- `m2-report.md` §4⑤、§5-3 同步引用分配表。

**验证**：`grep -n "取届时最大号|当前最大号 + 1|M12|013_ui_pref|（013）" construction-plan.md` → 仅剩「原规则作废」说明句 1 处（描述已废规则，非权威表示；分配表为唯一权威）。全量测试/校验器不受方案文本影响。

### E5 · 旧详情复用被计为本轮新增（199）

**事实**：`validDetailCount` 只判「页全集已知且非空」，不看本轮是否联网取得；`workFacts` 对旧页返回 `previous` 仍被计入。

**改法落点**：`src/server/crawl/counters.js:32—41`——只改该函数：计数依据改为**本轮真实联网取得事实**（页事实 `state='new'`，即本轮窗口内的版本行取态），历史页（previous）与未取得（pending/全集不可核）一律不计；同 PID 重试经页身份去重（`${pid}:${p.page}`）不放大。聚合点 `:96—98` 同口径（注释更新）。

**验证**（新反例，`tests/unit/crawl/counters.test.js:91`）：
- 「199（E5）反例：同一 work 3 页中 2 页本轮新增、1 页历史页 → validDetailCount=2；全部历史页 → 0」——旧实现会把历史页计入得 3；
- 既有「复用缓存」用例改用**实际旧页形态**（previous 页，`:76`）替代原「空页＋未知」模拟；D001 用例同步为页级口径（`:104`）；
- integration 259 结算用例随 E5/E6 语义更新断言（`counters-settlement.test.js:131` validDetails=5、`:139` workCounts null）。

### E6 · 有未知作品时完整/部分 KPI 仍给确定数（435／320）

**事实**：未知作品只让 `newPages=null`，`completeWorks`/`partialWorks` 仍输出已核实子集整数（含 `partialWorks=0`）。

**改法落点**：`src/server/crawl/counters.js`——
- `:176—182`（batchMetrics kpis）：存在不可核实作品 → 三项 KPI 一并置 `null`，确证为零才给 0；
- `:149`（roundSnapshot workCounts）：同一「完整/部分收录作品数」事实，320 口径同窗——未知时一并置 null（与 435 同一表示，不建第二套可信性口径）。

**验证**（新反例，`tests/integration/crawl/counters-settlement.test.js:282`）：「435（E6）反例：批次含页全集不可核实的 PID 时三指标一并保持未知（null）」——断言 `kpis.completeWorks === null && kpis.partialWorks === null`（原「可核实子集照常直出」断言按二审推翻意见删除）；全可核实样本（`:240`、`:265`、`:227`）仍给确定值。

## 2. 新增/改动反例用例清单

| 用例名（文件） | 断言要点 |
|---|---|
| 826 反例（E1）：多 Cookie 项、Basic、Proxy-Authorization 凭据全部遮蔽（journal.test.js:76） | 5 合成凭据 0 残留；Cookie 值段整体遮蔽；幂等 |
| 826 反例（E1）：…append 落库与 exportPackage 导出两处 0 命中（logs-domain.test.js:147） | 落库查库、导出 JSON 两处逐凭据 0 命中 |
| 1104（E2）装配后真实入口：install→onerror→pagehide→POST→落库（logs-domain.test.js:110） | pending 1→0；kind/location/at 可读回；凭据 0 残留 |
| 825/828（E3）：查询与首次导出遵守同一 30 天窗口（logs-domain.test.js:165） | 31 天前行 GET 不含、首次导出不含、导出后行已删 |
| 199（E5）反例：2 新 1 旧→2；全旧→0（counters.test.js:91） | 页级本轮联网取得口径；旧页不计 |
| 435（E6）反例：含不可核实 PID→三指标全 null（counters-settlement.test.js:282） | completeWorks/partialWorks 一并 null；全可核实样本仍给确定值 |

既有断言无一删除弱化（仅按 E5/E6 新语义把被二审推翻的断言替换为更强断言）。

## 3. `m2-report.md` 更新处逐条

1. 首部：新增 **r2 整改声明**（FAIL/6 → 改后判定重填）。
2. §1：8 件字节数更新（counters 9626／journal 4378／query 1633／diagnostics 1326／routes 2353／error-report 2343／main 16835／counters-settlement 18809）；「最大 18809」。
3. §2 判定计数：**已实现 5**（825/826/827/828/1078）＋**未实现（欠账）12**（原 11 行＋1104）＋0＋0；1104 行改判（半区＝ERP＋ui 写者＋载体；缺口＝四类 writer @B05/B06）；199/320/435/825/826/827/828 行落点/用例名更新；注「11 条」→「12 条」。
4. §3：`node --test` 740/739/0/1；e2e 重跑摘录（3 passed）；gate「r2 整改后重跑」。
5. §4①—⑤：计数、最大字节、E5/E6 补证、编号分配表引用。
6. §5：第 1 项标注 1104 另有独立缺段；第 3 项改显式分配表口径；第 5 项与 1104 欠账并账（四类 writer 去向 @B05/B06）。

## 4. 五项逐条自证（每项改法为何不违第 2—5 项）

1. **功能完整**：六条全部修根因（脱敏补全、异常链真通、保留窗同径、编号分配、计数改真实联网事实、KPI 未知如实），每条有反例用例＋实跑输出；判定按改后事实重填且收紧（1104 降欠账），不为凑数放宽。
2. **模块化**：只在既有职责内修——脱敏仍在 journal 唯一实现、窗口常量单处定义被引用、ERP 生命周期在采集器本职责；无新模块、无新层；依赖单向保持（query 依赖 journal 常量为同域内单源引用）；最大文件 18809 B ≤ 20000。
3. **禁止补丁套补丁**：E5 只改 validDetailCount 本体不设旁路口径；E1 在唯一脱敏实现内补模式；E3 复用唯一 purge；无覆写/旁路/兼容层；E4 消除的是「后加低号被静默跳过」的基线隐患。
4. **禁止给不存在的东西加判定**：E6 删除「子集整数冒充总量」的错误确定值（未知如实 null）；E5 删除「版本页存在≈本轮取得」的错误等价；pagehide flush 是真实浏览器生命周期且被用例实证，非虚构分支。
5. **必须留下良好的修改空间**：保留窗口径单一表示（journal.RETENTION_MS）；迁移编号单一权威（方案分配表，报告只引用）；发送/接收契约单一组字段（同一组四字段两端一致）；改动面仍 27 件（`git status --porcelain -uall -- src/ tests/`＝27，不增减）。

## 5. gate（2026-11-11 实跑，机器原文见证据）

| gate | 结果 |
|---|---|
| `node --test`（全量） | **740 / 739 / 0 / 1**（skipped＝既有 port-pool 环境退化分支）→ `evidence/m2-node.txt` |
| `npx playwright test tests/e2e/dashboard/logs-modal.spec.js`（dist 重建后） | **3 passed** → `evidence/m2-e2e.txt` |
| size > 20000 B | **count = 0**（最大 18809） |
| 四支校验器 | PASS ZERO-READER keys=674 ／ PASS BATCH-TABLE B04 ／ PASS V1–V7 ／ PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| `git status --porcelain -uall -- src/ tests/` | **27 行**（不增不减） |

迁移证据 `evidence/m2-migrate.txt`（r1 既有库 v11→12 ＋ 全新库 v0→12）不受本轮影响，继续有效（012 未动，编号分配表只约束后续 013—015）。

## 6. 未做 / 存疑

1. **E4 属内容层改动**（construction-plan.md）：按项目规则须回一审、一审 PASS 且候选一致才可二审——主控安排（派单已注明「改完须回一审」）。
2. **E5 计数单位**：按派单 E5 验收实现为**页级**口径（2 新页→2、全旧→0）；rule-table seq 199 原文「一次PID请求重试成功只应计为一个不同PID作品详情，不以PID所含图片页数代替」的「不以页数代替」指向「不以页数冒充尝试/下载数」——本实现以页身份去重、同页重试不放大；如二审认为单位应为「PID 作品数」，此为判定口径分歧点，如实报告待裁。
3. **roundSnapshot.workCounts 同步置 null**（`:149`）超出 E6 点名的 batchMetrics 范围：同一「完整/部分作品数」事实在 320 汇总同样不得拿子集整数冒充（320 原文「未知不以 0 代」），按同一表示处理；如二审认为超范围可回退。
4. **浏览器内三源实际触发**（onerror/unhandledrejection/Vue errorHandler 在真实浏览器触发面）仍无 e2e（二审观察项 3 已确认非本轮新增范围）；integration 以真实 install/onerror 回调形态覆盖。
5. `fill.json`／`rule-table.md`／`ledger/` 未动（本轮 PASS 后由主控回填）。
