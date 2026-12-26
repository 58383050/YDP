# B04 · 221 · Pixiv 多账号抓取排查

**本轮已落码，见文末「正式修复」**。前一轮的生产采样、内存候选和当时的结论原样保留，仅作历史证据。

2026-12-14，HEAD `19a3596`。`MUTATE` 仅列本报告。候选在内存验证，未落入生产源码。

## 生产证据（北京时间）

对 `http://127.0.0.1:3001` 只发 GET。`/api/dashboard/ports` 初查 7911 的 `run.ok` 已从派单的 1745 增至 1921，`inflight=1`、`requestKind=ajax`。18:53:47 为 1982，18:57:34 为 2152，其余七口这几次都是 0。`node:sqlite` 用 `new DatabaseSync('.data/r275.db',{readOnly:true})` 打开，查询保存关系及观测，不读取凭据值。`SELECT port,kind,outcome,count(*) FROM (SELECT port,kind,outcome FROM port_observation ORDER BY id DESC LIMIT 500) GROUP BY 1,2,3` 的 Pixiv 口只有 7911，270 次 ok、2 次 network_error。其余记录来自 7907 和 8377。任务表当时第 1 轮 tier 1、2 分别有 3、6 条 running，任务状态不能当作 P 请求并发数。

`port_account.saved_account_id` 关联 `platform_account.id`，五行都是 P、active。以 UID 在内存比对 `/api/platform/accounts`、`/api/platform/ports` 和 `/api/platform/ports/{port}/account`，五个绑定均一致。只列本地编号。

|端口|账号行|登录态|18:53:47 业务态|
|---|---|---|---|
|7911|2|valid|running|
|7912|6|valid|idle|
|7913|8|valid|idle|
|7914|9|unknown|idle|
|7915|3|valid|idle|
|7916–7918|无|无|pending|

八口均显示 `isolation=unique`、`nodeStale=false`。`src/server/platform/routes.js:28` 的 valid 来自账号验证记录。`src/server/platform/port-qualification.js:57` 逐口探测，`src/server/platform/port-pool.js:72` 还要求监听、凭据、资源可达、出口健康、出口隔离、冷却和节点隔离。观测接口 `states.pixivState` 曾全部为 unknown。现有 GET 与数据库未暴露进程内逐口 `qualified/failedItems`，不能认定四口同时合格，也不能据此判 7914 登录失效。未触发重验、重启或生产写入。

## 调用链与结论

`src/server/platform/authorization.js:9` 按账号行号升序，`:22` 遇首个有合格端口的身份立即返回。#2 对应 7911。`src/server/main.js:364`、`src/server/wiring/crawl-engine.js:30` 接入 `src/server/crawl/engine.js:50`，只传一个授权 UID。`src/server/platform/works/record-fetcher.js:121` 目录和整批详情共用该 UID，`:65` 逐件等待页列表和详情。`src/server/platform/port-pool.js:146` 排除其他身份，`:241` 才在剩余候选中仲裁。即使其他三口合格也接不到该批任务。实机分布与这条路径一致，未采集逐请求调用栈。启动查新 `src/server/platform/refresh.js:79`、绑定补捞 `src/server/platform/authorization.js:49` 也有单身份调用，候选只调整后台抓取，未改变这些调用与预览的授权范围。

`ledger/BATCH_PLAN.csv:222` 将 seq 221 对应到 G-CAND-229，原文 `G_CURRENT_EFFECTIVE_CLEAN.json:1421` 管事件展示和筛选。并发目标来自本次明确指令，未回写该行终态。派单若要落码需扩展到下列三个源码路径和一个用例路径。尚未部署或证明生产多口恢复。

## 回归用例 `tests/integration/platform/221-pixiv-multi-account.test.mjs`

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { FULL } from '../../unit/platform/port-pool-helpers.js';

test('221 qualified accounts share a catalog concurrently in PID order', async () => {
  const pool = createPortPool();
  const ports = [7911, 7915, 7912, 7913, 7914];
  const rows = ports.map(port => ({ account_uid: String(port) }));
  for (const port of ports) {
    pool.setQualification(port, { ...FULL, cookieAccountUid: String(port), cookies: `fixture-${port}`, isolation: port !== 7914 });
  }
  const auth = createAuthorization({
    db: { prepare: () => ({ all: () => rows }) },
    login: { cookiesFor: (_, uid) => `fixture-${uid}` }, ports: pool,
  });
  const active = new Set();
  const seen = [];
  let peak = 0;
  const client = {
    origin: 'https://example.invalid',
    fetchProfileAll: async target => ({ ok: target === 'artist', illustIds: [8, 3, '8', 2, 5, 7] }),
    async fetchIllustPages(id, { egress, cookies }) {
      seen.push([id, egress.port, cookies]);
      active.add(egress.port);
      peak = Math.max(peak, active.size);
      await turn();
      if (id === 8) await turn();
      active.delete(egress.port);
      return { ok: true, pages: [] };
    },
    async fetchIllust(id, { egress, cookies }) {
      const [, port, token] = seen.find(([pid]) => pid === id);
      return { ok: port === egress.port && cookies === token, illust: {} };
    },
  };
  const fetcher = createRecordFetcher({ clients: site => site === 'P' ? client : null, pool });
  const result = await auth.readyPixivAuthorization();
  const records = await fetcher.fetchAccountRecords('P', 'artist', result.accountUid, {
    detailAccountUids: result.detailAccountUids,
  });
  assert.equal(peak, 4);
  assert.deepEqual(new Set(seen.map(([, port]) => port)), new Set([7911, 7912, 7913, 7915]));
  assert.equal(seen.length, 5);
  assert.ok(seen.every(([, port, cookies]) => cookies === `fixture-${port}`));
  assert.deepEqual(records.map(record => record.sourcePid), ['8', '3', '2', '5', '7']);
  assert.ok(records.every(record => record.basicDetail));
  seen.length = 0;
  await fetcher.fetchIllustRecords('P', 'artist', [1, 2], '7912');
  assert.deepEqual(seen.map(([, port]) => port), [7912, 7912]);
});

test('221 a cooled account takes no further PIDs and does not retry the limited PID', async () => {
  const pool = createPortPool();
  for (const port of [7911, 7912]) pool.setQualification(port, { ...FULL, cookieAccountUid: String(port) });
  const calls = [];
  const client = {
    origin: 'https://example.invalid',
    async fetchIllustPages(id, { egress }) {
      calls.push([id, egress.port]);
      if (id === 1) return { ok: false, outcome: 'http_429', retryAfter: '60' };
      await turn();
      return { ok: true, pages: [] };
    },
  };
  const fetcher = createRecordFetcher({ clients: site => site === 'P' ? client : null, pool });
  const rows = await fetcher.fetchIllustRecords('P', 'artist', [1, 2, 3, 4], '7911', ['7911', '7912']);
  assert.deepEqual(calls, [[1, 7911], [2, 7912], [3, 7912], [4, 7912]]);
  assert.equal(rows[0].pagesPending, true);
});
```

## 候选改动与复跑

下列差异按文件列出。`@@` 分隔匹配段，空格是上下文。`[选择]` 抓取目录仍使用既有授权身份，作品按合格账号各开一个消费者，先完成者领取下一件，按原索引归位。这样一个大目录也能并行。仅轮换目录账号无法解决单目录串行。显式单账号调用保持原意。

```diff
*** src/server/platform/authorization.js
@@
-  function pixivAuthorization() {
+  function selectAuthorization(collectDetails) {
+    const detailAccountUids = [];
+    let selected = null;
@@
-      if (ports.hasQualifiedPort(accountUid)) return auth;
+      if (ports.hasQualifiedPort(accountUid)) {
+        if (!collectDetails) return auth;
+        selected ??= auth;
+        detailAccountUids.push(accountUid);
+      }
@@
-    return first;
+    return selected ? { ...selected, detailAccountUids } : first;
+  }
+
+  function pixivAuthorization() {
+    return selectAuthorization(false);
@@
-      const current = pixivAuthorization();
+      const current = selectAuthorization(true);
@@
-    return pixivAuthorization();
+    return selectAuthorization(true);
*** src/server/crawl/engine.js
@@
-      return fetchRecords('P', account.accountUid, auth.accountUid, options);
+      return fetchRecords('P', account.accountUid, auth.accountUid, {
+        ...options, detailAccountUids: auth.detailAccountUids,
+      });
*** src/server/platform/works/record-fetcher.js
@@
-  async function fetchIllustRecords(platform, targetUid, illustIds, authUid) {
+  async function fetchIllustRecords(platform, targetUid, illustIds, authUid, detailAccountUids = [authUid]) {
@@
-    const request = { kind: 'ajax', category: 'detail', tier: 'background', accountUid: authUid, batchCount: unique.size };
-    for (const id of unique.values()) {
+    const pending = Array.from(unique.values()).entries();
+    async function fetchOne(id, request) {
@@
-      records.push(record);
+      return record;
+    }
+    async function consume(accountUid) {
+      const request = { kind: 'ajax', category: 'detail', tier: 'background', accountUid, batchCount: unique.size };
+      for (const [index, id] of pending) {
+        records[index] = await fetchOne(id, request);
+        if (detailAccountUids.length > 1 && !pool.detailPorts({ accountUid, capacity: false }).length) return;
+      }
     }
+    await Promise.all(detailAccountUids.slice(0, unique.size).map(consume));
+    if (records.length < unique.size) {
+      throw Object.assign(new Error('no_eligible_port'), { outcome: 'no_eligible_port', listReached: true });
+    }
     return supplement(records);
@@
-  async function fetchAccountRecords(platform, targetUid, authUid, { catalogTag, onCatalog } = {}) {
+  async function fetchAccountRecords(platform, targetUid, authUid, { catalogTag, onCatalog, detailAccountUids } = {}) {
@@
-      return fetchIllustRecords('P', targetUid, r.result.illustIds, authUid);
+      return fetchIllustRecords('P', targetUid, r.result.illustIds, authUid, detailAccountUids);
```

在项目根目录用 PowerShell 执行。此命令仅在测试进程中编译候选模块。将最后一行的 `green` 改为 `red` 可测基线。

```powershell
@'
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { registerHooks } from 'node:module';
const read = path => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const blocks = read('artifacts/closing-final/astra-4valid-idle.md').split('```');
const files = new Map();
if (process.argv[2] === 'green') {
  for (const part of blocks[3].split(/^\*\*\* /m).slice(1)) {
    const [path, ...pieces] = part.trimEnd().split('\n@@\n');
    let source = read(path);
    for (const piece of pieces) {
      const lines = piece.split('\n');
      const side = omit => lines.filter(line => !line.startsWith(omit)).map(line => line.slice(1)).join('\n');
      const before = side('+');
      if (source.split(before).length !== 2) throw Error(path + ' ambiguous hunk ' + before);
      source = source.replace(before, () => side('-'));
    }
    console.log(path, Buffer.byteLength(source));
    files.set(pathToFileURL(path).href, source);
  }
}
const entry = pathToFileURL('tests/integration/platform/221-pixiv-multi-account.test.mjs').href;
files.set(entry, blocks[1].slice(3));
registerHooks({
  resolve(name, context, next) {
    return name === entry ? { shortCircuit: true, url: entry } : next(name, context);
  },
  load(url, context, next) {
    return files.has(url) ? { shortCircuit: true, format: 'module', source: files.get(url) } : next(url, context);
  },
});
await import(entry);
for (const path of process.argv.slice(3)) await import(pathToFileURL(path));
'@ | node --input-type=module - green
```

## 实测结果

先执行第一条用例，基线 `actual 1, expected 4`。首版候选四口并发通过。新增第二条用例后首版漏取 PID 3、4，`pass 1 fail 1`。改为每件完成后用池的 `detailPorts({ accountUid, capacity: false })` 检查该身份是否仍可调度，退出冷却消费者，已受限 PID 保留待定。两条最终基线 `pass 0 fail 2`，内存候选 `pass 2 fail 0`。测试中 7914 不合格是合成条件。

复跑组合时，先设 `$files=(Get-ChildItem tests/unit/platform/port-pool-*.test.js).FullName`，再将上段命令最后一行的 `green` 后追加 `@files tests/integration/platform/port-pool.test.js tests/integration/platform/239-pixiv-refresh.test.mjs tests/integration/platform/594-pixiv-page-batch.test.mjs tests/integration/crawl/221-port-wait.test.mjs tests/integration/platform/221-pixiv-http-observation.test.mjs tests/integration/crawl/203-page-info-fetcher.test.mjs tests/integration/crawl/199-valid-detail.test.mjs`。实测 `tests 54 pass 54 fail 0 skipped 0`。其中既有端口集成 a–f 因 7911–7918 被占用仅执行降级断言。新用例走真实池和模拟客户端，直接传入授权结果，没有覆盖真实进程的整条接线。未跑全仓测试。

磁盘基线前后均通过下列校验。校验器不加载报告中的候选。

|命令|实际结果|
|---|---|
|`node tools/verify-batch-plan.mjs`|PASS V1–V7|
|`node tools/verify-schedule.mjs`|PASS SCHEDULE（55 项 / 1120 条 / 后发 19）|
|`node tools/verify-batch-table.mjs B04`|PASS BATCH-TABLE B04|
|`node tools/verify-readers.mjs`|PASS ZERO-READER keys=2231|
|`python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip`|PASS_PACKAGE_CHECKS_ONLY，102 文件|

`src,tests` 按钩子扩展名筛 `Length -gt 20000` 得 `CODE_COUNT=0`。不筛扩展名另有 101 PNG、2 JSON。候选按 LF 编译字节分别为 5381、16266、10139。未修改产品文件、生产库或代理配置，未生成落码归属快照，未独立审核，不能判收口。

## 第 2—5 项自证（限本候选）

2. 模块化。授权模块枚举身份，抓取引擎传递选项，记录获取模块按 PID 分工。仅调用池公开方法，不读内部字段。迭代器与数组均为调用局部，无新增全局状态或继承。三个候选文件均在体积线内。
3. 单一实现。保留原池的资格、限流、仲裁和结算，页列表与详情继续共用 `runObserved`。报告中的加载器只用于隔离复测，不进入应用。
4. 有调用方。新增授权列表由抓取引擎传至目录与详情。单身份调用由原查新和补捞路径使用。冷却分支由第二条用例触发。
5. 修改空间。并发宽度来自选出的身份数，不复制端口清单或速度常量。去重、作品构造与补充查询各沿用一处实现，按原序号写回。

## 正式修复 · 2026-12-14 · B04 seq 221

基线 `19a3596`。按本单正文的四个源码文件、新集成测试和「同步更新对应单测」执行。尾部 MUTATE 只列集成测试和报告，未列源码和两个既有单测。未改生产库、未触发重验、未重启或部署。当前进程仍运行旧版，本报告不主张实机已经恢复分流。`ledger/BATCH_PLAN.csv:222` 的 G-CAND-229 仍按原义记账，本次并发和间隔依据用户本单，未改终局矩阵。

### 实例与生产库

`netstat -ano` 查到 `127.0.0.1:3001 LISTENING 31076`。用 Python `sqlite3.connect('file:.data/r275.db?mode=ro', uri=True)` 只读查询 `port_account p JOIN platform_account a ON p.saved_account_id=a.id`。按 UID 在内存交叉核对 GET `/api/platform/accounts` 与 `/api/platform/ports`，19:11:01 五个绑定全部匹配，均为 active。未读取凭据值。

|端口|账号行号|登录态|19:11:01 仪表盘 states.pixivState|run.ok|
|---|---|---|---|---|
|7911|2|valid|ok|2811|
|7912|6|valid|unknown|0|
|7913|8|valid|unknown|0|
|7914|9|unknown|unknown|0|
|7915|3|valid|unknown|0|
|7916–7918|无|无|unknown|均为 0|

GET `/api/dashboard/ports` 的 7911 在 19:07:37 为 2744，19:11:01 为 2811，其余均为 0。19:07:37 复用前文最近 500 条观测查询，7907 有 136 次 ok，7911 有 363 次 ok 和 1 次 pending。19:11:01 八口均为 `isolation=unique` 且 `nodeStale=false`。账号验证、观测状态和池内资格分别见 `routes.js:28`、仪表盘和 `port-qualification.js:57`。生产只读接口没有暴露池内逐口 `qualified/failedItems`，不能断言四口已经同时合格。7914 未确认有效，第四个 valid 在 7915。

### 根因与改动

基线 `authorization.js:16` 按账号行号取首个有合格口的身份，`engine.js:53` 只传该 UID。`record-fetcher.js:65` 在同一目录内逐件等待。`port-pool.js:146` 按 UID 排除其余身份，`:241` 在剩余端口中仲裁。因此即使四口全部合格，首个账号独占整批也能复现。生产采样与此吻合，未采集进程内调用栈。

|义务|落点|证据|
|---|---|---|
|221 传递可用身份，保留画师目标|`src/server/platform/authorization.js:16`、`src/server/crawl/engine.js:54`|`tests/integration/crawl/221-multi-port-concurrency.test.mjs` 经内存库、真实引擎、授权、取数和端口池，1、2、4、5 口分别测得同等峰值，校验凭据、PID 去重与顺序|
|221 动态分工、冷却、失格|`src/server/platform/works/record-fetcher.js:55`、`:87`、`:150`|同文件 `a cooled account`、`newly qualified port`、`catalog skips` 三例，覆盖 429 不转发该 PID、批中增口、全失格待定和全冷却未到达目录|
|慢批起始间隔 1600ms|`src/server/platform/limits.js:28`|`tests/unit/platform/limits.test.js:37`、`:79` 与 `tests/unit/platform/port-pool-slots.test.js:117`，1599ms 不授槽，1600ms 放行|

[选择] 每个目录只发一次列表请求。详情以端口号记录在途作品，每次有作品结束就重查本批候选身份在 `pool.detailPorts({accountUid, capacity:false})` 的可用端口，按剩余作品数分工。只轮换目录身份无法并行处理单个大目录。实际授槽、间隔与冷却仍由池执行。页列表和详情沿用同一账号，按输入顺序归位。显式单身份查新和补捞维持原作用域。此次实机每个账号各绑一口，若同一 UID 绑定多口，池仍按 UID 仲裁，未保证逐请求固定到指定物理口。

### 验证

- 红态先跑新增集成、limits 和 port-pool-slots，16 项 10 过 6 败，输出 `1 !== 2`、`1 !== 4`、`1 !== 5`、`1800 !== 1600`。落码后同组 16/16。扩充测试后用 Node `registerHooks` 仅在测试进程加载 `git show HEAD:<四个源码路径>`，最终 221 与 limits 在基线 12 项 4 过 8 败。
- `node --test --test-concurrency=1 tests/integration/crawl/221-multi-port-concurrency.test.mjs tests/unit/platform/limits.test.js 'tests/unit/platform/port-pool-*.test.js' tests/unit/platform/93-independent-queues.test.mjs tests/integration/platform/239-pixiv-refresh.test.mjs tests/integration/platform/port-pool.test.js` 得 55 tests / 55 pass / 0 fail / 0 skipped。
- 扩大至 `node --test --test-concurrency=1 'tests/integration/crawl/**/*.test.*' 'tests/unit/crawl/**/*.test.*' 'tests/integration/platform/**/*.test.*' 'tests/unit/platform/**/*.test.*'` 得 593 tests / 590 pass / 2 fail / 1 skipped。两条 Y 先 P 后归并断言在 `tests/unit/platform/works-admission.test.js:70`、`tests/integration/platform/row13-cross-source.test.js:329`。用同一 HEAD 加载方式复跑这两个文件仍为 18 项 16 过 2 败，未修改无关归并逻辑。扩大回归后又将 221 的四组宽度测试接入真实引擎，最终 7/7 并纳入上述 55 项。未跑全仓，未作独立审核或批次收口。
- `node tools/export-contract.mjs --seqs 221 --out <临时文件>` 得 `modules=542 seq=408/1 missing=0 state=33`，快照含本次 221 文件，SHA-256 `551DFA208D60C01F90F150EE9550EFE534693A2F81C833D19AC93903677BA85C`。
- 前后需求包检查 `PASS_PACKAGE_CHECKS_ONLY`，102 文件。`node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B04` → `PASS BATCH-TABLE B04`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=2231`。按钩子代码扩展名扫描 `src,tests` 得 `CODE_COUNT=0`，另有 101 PNG、2 JSON 超 20000 B。`git diff --check -- src tests` 无输出。

### 第 2—5 项自证（正式修复）

2. 模块化。授权负责身份，抓取引擎传参，取数模块分配作品，端口池保留资格和授槽权，限速表只负责取值。只用公开接口，无新增继承和模块级可变状态，代码体积检查为零超限。
3. 单一实现。全部 Pixiv 请求继续走 `runObserved` 与真实池，未另设网络通道、重试器或限速器。历史候选未作为运行时补丁引入。
4. 调用可证。`readyPixivAuthorization` 返回的候选 UID 经引擎传到目录和详情，批内失格及冷却路径均由测试触发。原显式单身份入口仍有查新与补捞调用。
5. 修改空间。并发宽度由池的当前端口清单和剩余 PID 决定，无固定账号数。慢批间隔沿用唯一常量，边界单测从该常量减一，取值单测独立核定 1600ms。
