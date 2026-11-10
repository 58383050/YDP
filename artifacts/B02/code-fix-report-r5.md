# B02 整改 r5 — 处置二审 r2 的 5 项阻断（B1—B5）

结论：**B1—B5 全部处置**；全量 **536 测试 / 535 pass / 0 fail / 1 skipped**（skip＝环境自适应分支，见 §5）；四支机检全 PASS；冻结件三卷拼接哈希 `b5069e95` 不变。

---

## §0 改动前后文件清单与哈希（限改动文件）

改动前值＝`code-fix-report-r4.md` §0 所列（二审 r2 §0 已逐文件复算一致），本轮未改动者不重复列出。`tests/integration/platform/_fixture.js` r4 报告未留痕，其改动前哈希按本轮新增块剥离后复算（新增内容仅为下文 §1 所列 6 行 429 注入分支，可逐字回放）。

| 文件 | r5 改动性质 | 改动前 SHA-256（前 12 位） | 改动后 SHA-256（前 12 位） |
|---|---|---|---|
| `src/server/main.js` | B1 接线：qualifier 改注入 `login.verifySession`，移除 http-get 注入 | `f24d68de1156` | `8f7fbaff3f6d` |
| `src/server/platform/port-qualification.js` | B1 判读语义重写（探测＝既有权威会话校验；isolation=null） | `10a4cc86e2d8` | `414556bf3dec` |
| `src/server/platform/fact-journal.js` | B2 移除无生产读者的 `read` 面（append 唯一职责） | `e3cc6f00de90` | `1b3bbf071ec6` |
| `src/server/platform/works/admission.js` | B5 对应页版本事实比较＋按页插行 | `4dc8767f9bf3` | `a455b940ec56` |
| `src/server/platform/accounts/login.js` | B1 `PROTOCOLS.P.verify` 支持 egress＋导出 `verifySession` | `643bbea15087` | `dc8012b95d5c` |
| `src/server/platform/refresh.js` | 注释同步（B2 消费口径；无逻辑变更） | `ea091787bc45` | `7a03100fa52f` |
| `tests/unit/platform/port-qualification.test.js` | B1 单测重写（9 用例） | `95af6567c229` | `a971e04f32a8` |
| `tests/unit/platform/works-admission.test.js` | B5 回归两用例 | `fd15041af6bc` | `89a2c7e67565` |
| `tests/unit/platform/egress-whitelist.test.js` | `main.js` 移出白名单（不再 import http-get） | `4f55c139314e` | `6a1c45153b20` |
| `tests/integration/platform/port-qualification.test.js` | B1 集成重写（真实 login.verifySession 全链） | `ded1042ea7e6` | `71c94c6f83d1` |
| `tests/integration/platform/refresh.test.js` | D5 用例改直读 JSONL 文件（journal.read 已移除） | `ac73cb2ea08e` | `7842374f465b` |
| `tests/integration/platform/_fixture.js` | fakePixiv 增 `state.profile429` 注入（资格冷却项真实通道用） | `19e307d3482e`（剥离复算） | `474f2336a9c6` |
| `artifacts/B02/fill.json` | B1/B2 证据补登记（6 行追加，只增不改；状态不变） | `6841a4bb5a5f` | `a0efc6800573` |
| `artifacts/B02/rule-table.md` | 派生表重生成（`node tools/export-batch-table.mjs B02`） | `15fe035230a4` | `ee078515d537` |
| `artifacts/B02/code-fix-report-r5.md` | **新建**（本报告） | — | 见报告落盘后复算 |

冻结方案三卷拼接（`artifacts/B02/candidates/b02-plan.r6.1/2/3.md`）：

```text
b5069e95
```

未动：勾选表（`artifacts/acceptance/*.csv`）、`ledger/`、冻结件、他批文件、`src/web/App.vue`、`src/web/shell/*`、`src/web/artist-panel/*`、`src/server/identity/identify.js`。

---

## §1 B1 — 六项资格真实核验（seq 92／1083）

### 现状（二审 r2 §2.2 实证的 4 处冒充）

- `status = r?.status ?? null`：连接失败返回 `{status:0}` → `0 < 400` → resourceAccess/exitHealth/cooldownClear 全 true，**整口错误合格**；
- `pool.setExitMapping(port, 'exit:' + port)`：端口号冒充实际出口，且覆盖既有共享出口登记；
- `hasCredential` 只证凭据存在，不证有效；
- `/robots.txt` 200 只证能连，不证目标资源授权。

### 改法（落回资格核验既有职责，不建旁路）

**探测＝既有权威会话校验经口发起。** `login.js` 的 `PROTOCOLS.P.verify`（requires-login 头＋身份头核对，与登录/`verifyStored` 同一实现）增加 `egress` 参数，新增导出面 `login.verifySession({ accountUid, cookies, egress })`（login.js:344—351，仅 P——端口池只服务 P）；`port-qualification.js` 不再持有 httpGet，由组合根注入 `verifySession`（main.js:136—138）。一次探测同时取证四项：

| 资格项 | 判定（port-qualification.js:57—95） |
|---|---|
| 实际监听 | TCP 探测（不变） |
| 有效 Cookie | `verifySession` 返回 `ok:true`（既有权威校验：200＋身份头一致）→ `cookieAccountUid=uid`；`requires_login`／`identity_mismatch`／`status_401/403` → `cookieAccountUid=null`。**不以「存在」冒充「有效」** |
| 目标资源访问授权 | 探测目标＝`PROTOCOLS.P` 既有验证路径 `/ajax/user/:uid/profile`（真实目标资源，**robots.txt 不再作证据**）；`ok` 或 429 → true；requires_login/身份不符/其余 ≥400 → false；未取得响应 → false；未探测 → false |
| 出口健康 | 收到整数状态响应（`status_NNN`、`ok`、`requires_login`、`identity_mismatch`）→ true；**status 0／负数／非整数／errorKind／异常＝未取得响应 → false**（`status > 0` 防护，port-qualification.js:80—86） |
| 独立 IP/账号隔离 | **真实出口事实本批不可得**（本地转发口的实际出口 IP 无权威观测来源；端口号不是出口事实）→ 不登记出口映射、`isolation=null`（未核验）。真实出口映射可登记后复用池内 `setExitMapping`＋`exitSharedWithOtherAccount`（出口比较的既有职责，D2 换口排除已消费同一事实） |
| 当前冷却 | 429 → false；其余已响应 → true；未取得响应/未探测 → null。冷却期强制排除仍由池内 `cooldownUntil` 单点执行 |

**生产后果（如实降级）**：隔离项不可核验 → 生产整口 `qualified=false` → 不参与分配；seq 92/1083 已按三条件补登记（fill.json，隔离观测能力承接 @B04），**未为了能跑留 true**。池的换口/槽位/冷却机制不受影响（D2 已闭合；单测以池级登记 API 构造合格口验证池行为）。

### 验收断言与实跑

防护 grep（`status:0` 的唯一出现是 http-get 连接失败返回形状本身；防护在判读侧）：

```text
$ grep -rn "status: 0\|status === 0" src/server/platform
src/server/platform/http-get.js:47:        status: 0,        ← 真实通道失败返回形状（r2 §2.2 同款）
$ grep -n "status > 0" src/server/platform/port-qualification.js
80:          if (status > 0) {   ← 0/负数不转为健康/合格（regex \d+ 排除非整数）
```

单测（`tests/unit/platform/port-qualification.test.js`，注入替身返回形状＝PROTOCOLS.P.verify 真实返回）：

```text
$ node --test tests/unit/platform/port-qualification.test.js
ℹ tests 9  ℹ pass 8  ℹ fail 0  ℹ skipped 1
✔ {status:0}（status_0）→ failedItems=['cookie','resource_access','exit_health','isolation']
✔ 真实通道连接失败形状（errorKind=connection）→ 同上
✔ {status:403} → failedItems=['cookie','resource_access','isolation']（exit_health 不在失败项）
✔ 无响应（抛异常）→ 同 {status:0}
✔ 校验通过正例 → failedItems=['isolation']（唯隔离不可核验，如实不合格）
✔ requires_login → Cookie 判无效；✔ 429 → cooldown=false；✔ 无凭据不出网； skip=监听不过（候选口全被外部占用，环境不可构造）
```

集成（真实池＋真实 `login.verifySession`＋真实 http-get＋真实 socket，不 mock）：

```text
$ node --test tests/integration/platform/port-qualification.test.js
ℹ tests 3  ℹ pass 3  ℹ fail 0
✔ 无凭据：8 口全部不合格、无出网、池 no_eligible_port
✔ 正链：探测经自持转发口抵达 /ajax/user/777/profile（假源站实收带 Cookie 请求），
  probe=ok、failedItems=['isolation']、qualified=false；池拒绝授予
✔ 真实通道 requires_login（Cookie 判无效）与 429（cooldown=false）两态
```

---

## §2 B2 — 事实日志读侧（二选一：降级登记）

**选择：如实降级登记承接批**（B06 恢复消费与 B08 提示面均未建成，本批无既有责任方可真实消费；不新增无业务作用的读取）。

- **写入侧＝真实生产交付**（保留）：`fact-journal.js` 唯一职责 append（JSONL 逐行落盘）；生产写入方：`main.js:43`（唯一实例）、`main.js:127—129`（资格失败）、`main.js:161—164`（补捞完成/失败）、`main.js:214`（813 恢复事件经 `setRecoveryConsumer` 唯一落盘）、`main.js:218—220`（812 失效事实）、`refresh.js:115—122`（90 未完成核验 pending 逐条）。文件即可读载体，消费方按行读。
- **读侧公开面已删除**：`fact-journal.read` 无生产读者（二审 §2.1 实证），按第 4 项最高要求移除（fact-journal.js 现仅导出 `append`）；测试改为直读 JSONL 文件断言留存（refresh.test.js:384—391），**不把测试读取当生产交付**。
- **登记**（fill.json 只增追加，状态维持未实现）：seq 90/1081 → 三列「源 seq 90｜目标 seq 1070（RUN-04，DOMAIN_LOCKED.json index=4）｜B06」；seq 812 → 提示面 @B08（seq 1053 既有登记）；seq 813 → 恢复续跑 @B06＋提示随 812 @B08。

---

## §3 B3 义务段重判 ＋ B4 留待回填说明

### B3：seq 90／92／1081／1083 按义务段拆列（整行取最严；不改 r4 报告，本节为重述）

**seq 90／1081（R09-FRESH-01 启动查新；1081 与 90 同一规则，实现同归 90 行）——整行：未实现**

| # | 义务段 | 判定 | 证据／缺口＋承接 |
|---|---|---|---|
| 1 | 每启动一轮；F5 不触发新轮；轮内去重 | 已交付 | refresh.js `startRound`＋组合根启动钩子；refresh.test.js 断言重复 startRound 同轮 |
| 2 | 缓存先行（展示就绪事实先于在线核验） | 已交付（展示读取面属 B05） | governor 缓存时序事实；测试断言 |
| 3 | 逐管理画师账号一次核验（account 表枚举、授权身份仅供凭据） | 已交付 | 二审 r2 §2.3 实证闭合（target-a/target-b 各一次、解绑不发起） |
| 4 | 6 小时 TTL 不构成跳过 | 已交付 | 测试断言 |
| 5 | 请求链经端口池（换口/冷却/账号隔离） | **未交付（生产）** | 池机制已交付，但 r5 B1 隔离不可核验 → 生产整口不合格 → 生产流量走 no_eligible_port；承接 @B04（真实出口观测） |
| 6 | 失败处置：pending 交退避＋事实可读留存 | **部分未交付** | 写入侧已交付（§2）；读取消费 @B06（RUN-04）／@B08 未交付 |
| 7 | 新发现作品经 admission 唯一准入 | 已交付 | row13-cross-source.test.js |

**seq 92／1083（R09-PORT-01 统一 8 口六项资格；1083 与 92 同一规则）——整行：未实现**

| # | 义务段 | 判定 | 证据／缺口＋承接 |
|---|---|---|---|
| 1 | 唯一分配器（8 候选口、池化、图片 3 槽/Ajax 并发、公平仲裁） | 已交付 | port-pool.js 两审＋D2 实证（seen 5 互不相同口） |
| 2 | 换口纪律（最多 4 备用、互不相同、不重复） | 已交付 | 二审 r2 §1 判 D2 闭合 |
| 3 | 六项资格真实核验 | **未完整交付** | 判读语义与探测链已交付（§1）；隔离项真实出口事实不可得 → 生产整口不合格；承接 @B04 |
| 4 | 429 冷却不换口；401/403/404/登录态不伪装 | 已交付 | 池语义＋port-pool.test.js 92(5) 用例 |

### B4：原始 grill 工作副本 22 行未勾——留待回填轮

B02 涉及的 22 行 G-CAND（`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，按 G ID 精确匹配）当前全部为「未执行／未设计未实现未验收」：

```text
CSV 行 10  G-CAND-09   CSV 行 61  G-CAND-65   CSV 行 96  G-CAND-101
CSV 行 14  G-CAND-17   CSV 行 66  G-CAND-71   CSV 行 97  G-CAND-102
CSV 行 50  G-CAND-54   CSV 行 77  G-CAND-82   CSV 行 98  G-CAND-103
CSV 行 89  G-CAND-94   CSV 行 91  G-CAND-96   CSV 行 99  G-CAND-104
                                   CSV 行 92  G-CAND-97   CSV 行 100 G-CAND-105
                                   CSV 行 93  G-CAND-98   CSV 行 101 G-CAND-106
                                   CSV 行 94  G-CAND-99   CSV 行 102 G-CAND-107
                                   CSV 行 95  G-CAND-100  CSV 行 103 G-CAND-108
                                                        CSV 行 104 G-CAND-109
                                                        CSV 行 105 G-CAND-110
```

本轮**未动**该 CSV；回填将在 D1—D8/B1—B5 修完、一审二审通过后由主控另派回填轮逐行登记实现位置／实际证据／状态（不照抄施工报告完成声明）。本轮不伪造勾选。

---

## §4 B5 — 分辨率变更后同版本重复入库（seq 601／602）

**改前**（admission.js 旧 111—115）：多页记录把**所有历史版本总行数**（`prior.length`）与本次页数比较——已有两个历史版本后一页记录永不满足等长 → 恒 versioned → 每次重复插入版本行。

**改后**（admission.js，同一判定职责内）：

1. **比较**：对应页＝同 `page_key`（p0…pN-1）的**最新一行**（`latestPageRow`）；页集合规模一致且每页都被其对应行的实际事实证明未变 → `revisited`（admission.js:130—135）。
2. **插行**：`versioned` 只对「有新版本事实的页」插行——对应页最新行与本次事实一致（`provenByFacts` 成立）的页不重现（GM-028 seq 711 每页独立单位；admission.js:194—216）。同一修复职责内消除「整组重现把未变页也插成同分辨率重复行」的同类缺陷。历史版本行全部保留，未建去重旁路。

**回归实跑**（二审 §3 B5 原复跑脚本，内存库）：

```text
输入分辨率：100x100 → 200x200 → 200x200
results: independent -> versioned -> revisited     ← 第三次不再 versioned
work_version: [{"resolution":"100x100"},{"resolution":"200x200"}]   ← 恰两行
```

新增回归用例（works-admission.test.js）：

```text
✔ B5 三连同输入：100x100→200x200→200x200 → 第三次 revisited，work_version 恰两行
✔ B5 多页源对应页比较：两页源第二次同事实 revisited、单页变版 versioned 后不再重复；
  versioned 只落有新版本事实的页（p0 未变不重现）
```

---

## §5 全量测试输出

```text
$ npm test
ℹ tests 536
ℹ suites 0
ℹ pass 535
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
```

536＝基线 527＋本轮净增 9（B1 单测重写 9、B5 回归 2、集成重写 3，并计移除的 r4 旧用例）。**skipped 1**＝B1 单测「监听不过」分支：本机 8 个候选口全部被外部进程（verge-mihomo）占用，无法构造「无监听」候选口；该分支属环境自适应（行 10 降级先例同口径），用例内声明跳过并输出诊断行，退化断言由集成「无凭据」分支恒执行覆盖。非 Windows 环境该用例正常执行。

---

## §6 四支机检末行（原样）

```text
$ node tools/verify-batch-table.mjs B02
统计：未实现 71 / 不涉及 4
PASS BATCH-TABLE B02

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=542
```

冻结件：`construction-plan.md` 三卷拼接 SHA-256 前 8 位＝`b5069e95`（复算见 §0）。

---

## §7 五项自证（逐条表态）

| 最高要求 | 表态 |
|---|---|
| 1 功能完整 | 本轮不对勾选表收口负责（B4 留待回填轮，报告如实列 22 行）；B1—B5 五项阻断全部处置且带实跑证据；不能核验的资格项如实降级并登记承接（@B04/@B06/@B08），未虚报、未用「环境不允许」代替运行证据 |
| 2 模块化 | 探测经注入的 `login.verifySession`（依赖单向：port-qualification 不 import login/http-get）；出网白名单随 `main.js` 移除收紧；admission 比较/插行仍在同一域文件 |
| 3 禁止补丁套补丁 | B1 落回 `setQualification` 既有职责（Cookie 有效性＝既有权威校验同一实现，无第二套会话判定）；B5 落回 admission 版本比较职责（对应页事实），未建去重旁路 |
| 4 禁止给不存在的东西加判定校验 | 删除无生产读者的 `fact-journal.read`（而非补伪读者）；`isolation` 不以端口号/默认值伪装成已核验；无凭据不出网；skip 用例是环境不可构造分支的如实声明 |
| 5 必须留下良好的修改空间 | 出口事实登记点唯一（pool.setExitMapping），隔离判定读池内单一登记；版本行对应页事实单点（latestPageRow）供比较与插行共用；同一事实（Cookie 有效性）只在 login 域判定 |

## §8 未决

1. **B4 回填轮**：22 行 G-CAND 待主控另派（§3）。
2. **生产资格链待 B04**：真实出口观测能力落地前，生产端口整口不合格（如实降级），池流量走 no_eligible_port、pending 落 fact-journal——承接登记已入 fill.json（seq 92/1083 @B04；seq 90/1081/812/813 读侧 @B06/@B08）。
3. **D3 UI 运行证据**（二审 r2 §4.1 非阻断观察）：`dist/web` 重建受 B03 M5 在建工作区阻断，待 B03 M5 构建恢复后回补；服务端停用链已全验（r2 §1 判服务端闭合）。
4. **e2e**：本轮未跑（`dist/web` 为旧构建，跑之无意义）；待 B03 M5 构建恢复后随回填轮一并执行。
