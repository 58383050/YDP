# 一审：B12 M5

BATCH=B12　SEQ=946,960,857　候选＝工作区未提交状态　报告＝`artifacts/B12/review/B12-m5-first.md`
判据＝项目最高要求五项（功能完整／模块化＋20 KB／禁补丁套补丁／禁无主判定／留修改空间），逐项核于下文。

## 结论

**不通过（FAIL/2）。**

- **F-01（§1.1 义务失真，兼 §1.4 不可达分支）**：P 站的「存在」信号在真实响应形态下识别不出来。实测 P 存活样本正文是 `{"error":false,"message":"","body":{"illustId":"1107960",...}}`（`artifacts/B12/seq-946-user-pairs-2026-11-30/output.jsonl` 的 P live api 行），而探测把整层 envelope 当 `body`（`work-status.js:158`），`classifyWorkSignal` 只在顶层找 `id`／`illustId`（`work-status.js:75`），故真实存活样本判 `inconclusive`，必核 3 的「任一口 present 即存在」对 P 不成立，且会把存活作品的 `work_source.status` 写成 `failed_temporary`。单测用的是手工扁平体 `{id:'101'}`（`tests/unit/b12/946-work-status.test.mjs:78`），未覆盖生产形态，才使绿态通过。
- **F-02（§1.1 义务未落地）**：D 站「永久缺失」臂在真实下载面没有入口。`needsAbsenceProbe` 只认 Y 的空数组（`work-status.js:109-112`），而 D 的取件面走 `/posts.json?tags=id:<id>`，删除作品实测回 `200 + []`（`artifacts/B12/seq-946-user-pairs-2026-11-30/output.jsonl` 的 D-list 样本；同仓 `danbooru.js:25-48`），于是 D 的删除只会走 `failed_temporary`，永远到不了 `unavailable_confirmed`；`classifyWorkSignal` 的 D 404+`RecordNotFound` 分支（`work-status.js:90-95`）在生产上无触发者。
- 其余 7 项必核成立；3 条 WARNING 见下（均不阻断）。

## 复核范围与基线

- 施工报告 `artifacts/B12/m5-r1.md`（末行 `seq=3/3 gate=PASS`）；派单 `artifacts/dispatch/B12-m5-state-machine.md`。
- 验收口径：`artifacts/B12/debt.md` B12-DEBT-10（946）／B12-DEBT-06（960）／B12-DEBT-09（857）；`artifacts/B12/rulings.md` R-05、R-06。
- 候选范围核实：M5 触碰的文件 mtime 均为 2026-12-01 07:34—07:44（`work-status.js`、`failure.js`、`card-resolver.js`、`download/domain.js`、`wiring/download-domain.js`、`wiring/platform-clients.js`、`released-facts.js`、`main.js`、4 个新用例、`egress-whitelist.test.js`）；`src`／`tests` 无 07:34 之后的其他改动，未见越界改无关模块。
- 本单为首轮施工复核，无上轮 FAIL；分诊表不适用。

## 必核逐项

| # | 必核项 | 判定 | 依据 |
|---|---|---|---|
| 1 | 946 三类站点信号与反例 | **成立** | 三类缺失信号各判 `source_not_found`：P 404+`error:true`、Y `200+[]`、D 404+`RecordNotFound`（`work-status.js:70-103`；`tests/unit/b12/946-work-status.test.mjs:56-121`）。反例不判缺失：错路由 404（`endpointCorrect=false`）、半读（`readComplete=false`）、`errorKind` 先行、裸 404（P `error:false`／D 无 `RecordNotFound`）、403／`cf-mitigated:challenge`、401（实测 `inconclusive http_401`）。401 无套件证据，记 W-02。 |
| 2 | 946 判定顺序 | **成立** | `errorKind`→`status=0`→`readComplete`→`requiresLogin`→`isChallenge`→站点信号（`work-status.js:58-103`）；`httpGet` 正文半读落 `errorKind=timeout`（`http-get.js:92-104`），故「正文必须读完」成立。`classifyOutcome('http_404')='temporary'`、`'source_not_found'='temporary'`（`failure.js:32-35`），不再抛 `unknown_outcome`（用例 `946 作品级：http_404 与 source_not_found 都是临时故障…`）。 |
| 3 | 946 多口一致（含 present） | **不成立（F-01）** | 全口 `not_found` 才 `absent`、任一口不可判即中止（`work-status.js:117-132`）成立；但「任一口 present 即存在」对 P 不成立，见 F-01。Y／D 的 present 用真实形态实测成立。 |
| 4 | 946 三态接线 | **不成立（F-02）** | `failed_temporary` 有真实写入点（`card-resolver.js:54,81,87`→`work-status.js:214,230`→`availability.markTemporaryFailure`）；恢复回 `available`（`card-resolver.js:62,93`）；写点确在真实下载解析面。但 D 的 `unavailable_confirmed` 无生产入口，见 F-02。 |
| 5 | 946 共用性 | **成立** | 同一 `classifyOutcome`（`failure.js`）、同一 `isChallenge`（`pixiv-user-verdict.js:9`，`artist-existence.js:3` 亦用）、同一 `availability.confirmSourceDeletion`（`artist-unavailable.js:56` 亦走）、同一端口事实 `pool.existencePorts()`（`wiring/download-domain.js:43` 与 `artist-rename-startup.js:28` 同源）；未见第二套故障表。 |
| 6 | 960 G 无实现体 | **成立** | 用例观测真实出面而非文件存在：`priority.orderFor`／`availableSources`、`registry.listStates`、`GET /api/settings/source-priorities` 的真实出料、`createPlatformClientFactory('G')===null`（`tests/unit/b12/960-g-source-absent.test.mjs:26-56`）。工厂改为显式白名单（`platform-clients.js:14-24`），`clientFor('G')` 实测 `null`，P/Y/D 仍有实现体。 |
| 7 | 857 暂缓不影响抓取 | **成立** | 真实写 `source_reminder_snooze` 后经 `createCrawlStartup.register()` 在 `crawl_task` 建该画师任务；反向控制移出 `artist_fetch_scope` 后不再建任务（`tests/integration/b12/857-snooze-keeps-fetch-scope.test.mjs:45-63`）。非「只断言表／函数存在」。 |
| 8 | 结构（单一职责／extends／状态／体积） | **成立** | 见「结构核对」。 |
| 9 | 回归与 gate | **成立** | 见「回归与 gate（实际输出）」。 |

## FAIL 详情

### F-01　P 站「存在」信号在真实响应形态下不可识别（必核 3）

**类别**：§1.1（对应 seq 义务失真）＋§1.4（不可达分支／测试夹具复制生产逻辑）。

**事实链**

1. 实测 P 存活样本正文（`artifacts/B12/seq-946-user-pairs-2026-11-30/output.jsonl`，`site=P,sample=live,kind=api`）：
   `{"error":false,"message":"","body":{"illustId":"1107960","illustTitle":…,"id":"1107960",…}}`
2. 探测把整层 envelope 存进 `body`：`src/server/platform/works/work-status.js:158` `body: parsed ?? res.body`。
3. 判定只在顶层找 id：`src/server/platform/works/work-status.js:75`
   `sameId(body?.id, observation.sourcePid) || body?.illustId != null` → 两者都取到 `undefined`。
4. 于是存活作品落到 `work-status.js:79` `inconclusive('http_200')`；`temporaryOutcome('http_200')` 兜成 `read_failed`。
5. `settle` 因此不走 `recover`，而走 `markTemporaryFailure`（`work-status.js:222-231`）：存活作品被写成 `failed_temporary`。

**复现（PowerShell，`D:/tmp/check-shapes.mjs` 与 `D:/tmp/check-settle.mjs` 内容如下；脚本只读仓库模块）**

```js
import { createWorkExistenceProbe, classifyWorkSignal } from "file:///D:/program%20files/tools/codeg-YDP/src/server/platform/works/work-status.js";
const live = { error: false, message: "", body: { illustId: "1107960", id: "1107960", userId: "18026" } };
const httpGet = async () => ({ ok: true, status: 200, finalUrl: "https://www.pixiv.net/ajax/illust/1107960",
  redirectedOffDomain: false, wrongEndpoint: false, errorKind: null,
  headers: { requiresLogin: false, cfMitigated: "" }, body: JSON.stringify(live) });
const obs = await createWorkExistenceProbe({ originOf: () => "https://www.pixiv.net", httpGet }).probe(
  { source: "P", sourcePid: "1107960" });
console.log(Object.keys(obs.body), classifyWorkSignal(obs));
```

实际输出：

```text
[ 'error', 'message', 'body' ] { verdict: 'inconclusive', reason: 'http_200', outcome: 'read_failed' }
```

同一形态进状态机（P 行 `status=available`，`settle(row,{outcome:'http_404'})`，探测每口都返回上表 200 存活体）实际输出：

```text
settle => temporary | work_source.status => failed_temporary
```

期望：`present`／`status` 保持 `available`（必核 3「任一口 present 即存在」；DEBT-10 验收「六对样本全过」中 P 存活对）。

**同类面**：`tests/unit/b12/946-work-status.test.mjs:78` 用扁平 `{id:'101'}` 断言 present，与生产形态不一致；Y／D 的 present 用真实形态已实测成立（Y `[{id:…}]`、D 扁平 `{id:…}`），仅 P 一处。

### F-02　D 站「永久缺失」臂在真实下载面无入口（必核 4）

**类别**：§1.1（DEBT-10 ④「确认缺失即置 unavailable_confirmed」对 D 未落地）。

**事实链**

1. D 取件面用列表端点：`src/server/download/card-resolver.js:79` `client.fetchPosts({tags:'id:'+sourcePid, limit:1})` → `src/server/platform/adapters/danbooru.js:29` `/posts.json?…`。
2. 删除作品在该端点实测回 `200 + []`（`artifacts/B12/seq-946-live-probe-2026-11-30/wire.jsonl` 的 `D-list-missing`：`http=200`、`prefix200="[]"`、`received=2`；`classify.mjs` 的 replay 亦断言同值）。
3. `needsAbsenceProbe` 只把 Y 的空数组当候选：`src/server/platform/works/work-status.js:109-112`。
4. 于是 `card-resolver.js:85-90` 走 `settle`→`markTemporaryFailure`，返回 `'empty'`；`work-status.js:90-95` 的 D 404+`RecordNotFound` 分支没有任何生产触发者（`rg "\.settle\(|workStatus"` 仅 `card-resolver` 一处）。

**复现**（`D:/tmp/check-d.mjs`：真实 `createCardResolver`＋真实 `createAvailability`，D 行 `status=available`；取件返回 `ok:true,works:[]`，探测若被调用会回实测的 D 404+`RecordNotFound`）实际输出：

```text
resolveCard => {"deferred":true} | D row status => failed_temporary
```

期望：经正确端点 `/posts/<id>.json` 的多口一致确认后置 `unavailable_confirmed`（R-06 第 4—5 步、DEBT-10 ④）。R-05 第 5 条只约束「拿到 403 时中止确认」，不排除 404；`user-pairs` 实测匿名 D 缺失即 404，故该臂可判定，只是从未被查询。

## WARNING（不阻断）

- **W-01　「池健康」口径偏弱**：R-05 第 1 条要求「同一批次内存在成功请求」且「所用口…Cookie 与账号一致」；实现以 `pool.existencePorts()`（合格＋未冷却＋可授槽）代替（`work-status.js:219`、`port-pool.js:214-224`），且 `acquire` 的 task 不带 `accountUid`，账号一致匹配不生效（`port-pool.js:109`）。多口站点专属信号与资格核验已提供等价证据，属未证实风险，按 §2 记观察。
- **W-02　401 反例无套件证据**：派单必核 1 列「401／403／challenge」，套件覆盖 403／challenge（`946-work-status.test.mjs:108-112`）与裸 404，未覆盖 401；实现行为已手工核实正确（`P 401 => inconclusive http_401`），但缺可运行证据。
- **W-03　Y 空数组的端到端接线无套件证据**：`needsAbsenceProbe` 的 Y 分支与 `settle→unavailable_confirmed` 无集成用例（集成用例只覆盖 P）。手工核实成立：Y 行 + `200+[]` → `resolveCard => null | Y row status => unavailable_confirmed`。建议随 F-01／F-02 整改一并补测，避免同类遗漏。

## 结构核对（最高要求 2—5）

- **单一职责**：`work-status.js`（10133 B）导出面＝`classifyWorkSignal`／`needsAbsenceProbe`／`confirmWorkAbsence`／`createWorkExistenceProbe`／`createWorkProbeWithPort`／`createWorkStatus`，逐个回答「移走作品级存在性判定，哪些输出一起失效」→ 六个全部失效（探测、分类、多口确认、状态联动同属一个问题；不写库、不做路由、不碰 UI）。成立。观察：画师侧把「判定」与「状态联动」拆成 `identity/artist-existence.js`＋`platform/works/artist-unavailable.js` 两文件，作品侧合为一文件；粒度不同但不构成屎山信号，不阻断。
- **依赖方向**：`work-status.js` 只 import `../failure.js`、`../pixiv-user-verdict.js` 的导出面；`wiring/download-domain.js` 只调 `work-status.js` 的导出；未见深引用内部字段。成立。
- **组合优先**：M5 触碰文件 `rg "extends"` 无命中；复用经 `createWorkStatus({availability,probe,ports})` 注入。成立。
- **状态纪律**：`work-status.js` 无模块级 `let`／可变对象，只有纯函数与闭包；归属快照 `state=20`，与 M3／M4 收口一致（`artifacts/B12/m4-closeout.md:38` 亦为 20），M5 未新增持有者。成立。
- **20 KB**：代码扩展名 `CODE_COUNT=0`，最大代码文件 19912 B（`tests/integration/misc-search/526-batch-persist.test.js`）；`main.js` 19596 B。成立。

## 回归与 gate（实际输出）

```text
定向（dispatch 原命令，946+960+857 四组 glob）：tests 132 / pass 132 / fail 0
B12 套件（tests/unit/b12/*.test.* + tests/integration/b12/*.test.*）：tests 268 / pass 268 / fail 0
全量 node --test --test-concurrency=1：tests 2513 / pass 2512 / fail 0 / skipped 1（duration 379791.97 ms）
node tools/verify-batch-plan.mjs   → PASS V1–V7
node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B12 → PASS BATCH-TABLE B12（已实现 153 / 待依赖 3 / 未实现 6）
node tools/verify-readers.mjs      → PASS ZERO-READER keys=1832
node tools/export-contract.mjs --seqs 946,960,857 → SNAPSHOT modules=447 seq=256/3 missing=0 state=20
代码扩展名 >20000 B 计数：CODE_COUNT=0
```

回归、四校验器、体积与快照均绿；本次不通过仅由 F-01、F-02 两条功能义务成立度决定，与门禁无关。

B12_M5_FIRST_END: closed=7/9 fail=2 warn=3
