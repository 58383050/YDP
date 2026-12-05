# CLOSING-20 独立审核 r3 · B04 / seq 239

基线为 `artifacts/closing-20/review-r2.md`，核对整改 `artifacts/closing-20/rem-r2.md`、三条未闭合指纹、本轮差异及直接消费方。候选为 HEAD `e84470a7a728949754cddcb21720818f3e3348ec` 上的工作树。r2 报告的批次表校验为 B02，本轮按派单核 B04 / seq 239。有效义务见 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:1529–1532`（G-CAND-251）。约束覆盖实际使用的 7911—7918，节点和公网出口分别互异。证据不足时，相关口须待确认或不可用并暂停请求。

## 上轮三条指纹

| 指纹 | 本轮实测 |
| --- | --- |
| F-01.a | 原两层选择器样本通过。`src/server/platform/clash-node.js:43–77` 沿 `now` 找到末端。`tests/integration/crawl/port-observer.test.js:117,161,173` 覆盖控制器鉴权、同末端别名、特殊字符、循环、超深和节点缺失。另以两个不同末端跑真实启动，库内别名为 `node-a89e0a050982e08c` 和 `node-09cfbef225003cbd`，查新 `completed=1 pending=0`，目录请求 2 次。查询订阅集末端时仍有本轮回归 F-01.a.1。 |
| F-01.b | 原双条件样本通过。`tests/integration/crawl/1098-catalog-start.test.mjs:204–218` 启动真实 `main.js`。7912 无凭据且出口探测失败，同节点证据仍可展示，7911 查新 `completed=1 pending=0`，目录请求 2 次，S04 为 `running/pending` 且 7912 `nodeStale=false`。同一比较范围对探测成功的无凭据口仍有 F-01.b.1。 |
| F-03.a | 原联动样本闭合。`tests/integration/crawl/1098-catalog-start.test.mjs:191–201` 的两个账号端口写入不同已核验公网出口和同一末端别名。查新 `completed=0 pending=1`，目录请求 0 次，真实 `GET /api/dashboard/ports` 返回 `pending/pending`。调用链为 `port-observer.js:281–311` → `port-observer-query.js:197–209` → `crawl/routes.js:15–16` → `PortMonitorPage.vue:89–91`。直接消费者 `PortCard.vue:22,166–168` 由 `labels.js:16–18` 将 `pending` 显示为「待确认」。 |

## 本轮阻断

### F-01.a.1 · 订阅集末端节点在全局代理表中查询失败

类别为节点身份取证回归，符合 `REVIEW.md` §1.1、§1.5。`src/server/platform/clash-node.js:16–28,43–56` 每跳都读取全局 `/proxies/{name}`，子节点请求返回 404 时即丢弃节点证据。本轮从单跳读取组的 `now` 改为逐节点取证后，引入了「末端必须出现在全局代理表」这个条件。Mihomo 的 `use` 允许策略组选中订阅集成员。该成员由订阅集接口提供，常规代理查询只查全局表，配置解析维护两个表。[策略组 `use`](https://wiki.metacubex.one/en/config/proxy-groups/#use)、[全局代理查询实现](https://github.com/MetaCubeX/mihomo/blob/Meta/hub/route/proxies.go#L42-L66)、[订阅集节点查询实现](https://github.com/MetaCubeX/mihomo/blob/Meta/hub/route/provider.go#L85-L102)、[配置解析实现](https://github.com/MetaCubeX/mihomo/blob/Meta/config/config.go#L834-L905)

按该接口形态用回环夹具重跑 `tests/integration/crawl/1098-catalog-start.test.mjs:97–188` 的真实启动入口。仅给 7911 绑定凭据，公网出口回显 `8.8.8.8`。`/proxies/PX-7911` 返回 `now=provider-leaf, all=[provider-leaf]`，`/proxies/provider-leaf` 返回 404，`/providers/proxies/fixture/provider-leaf` 实测 200 并返回具体 Shadowsocks 节点。应用只请求全局组与全局末端 URL。7911 实得 `exit_ip=8.8.8.8, verified=1, node_ref=null`，`completed=0 pending=1 catalogRequests=0`，S04 7911 为 `pending`。`src/server/crawl/port-observer.js:232–241` 落空证据，`src/server/platform/port-qualification.js:34–36,99–115` 继而拒绝唯一端口。同一启动入口使用全局表中的两个真实形态末端时，正对照成功查新。根因是读取器未从订阅集取得控制器已选中的末端记录。

### F-01.b.1 · 无凭据的端口只要探测成功，就仍计入节点互异比较

类别为参与口集合失真，符合 `REVIEW.md` §1.1、§1.2。`src/server/crawl/port-observer.js:257–265` 只凭出口隔离接口返回非 `null` 纳入比较。`src/server/platform/port-pool.js:115–122` 在出口已登记时即使传入账号 UID 为 `null` 仍可返回 `false`。`src/server/platform/authorization.js:27–32,56` 对未绑定 7912 传入空账号和空凭据，`src/server/platform/port-pool.js:86–99,131–139` 因缺凭据无法给它抓取授权。当前比较把「探测到可验证出口」等同于「正在参与 Pixiv 抓取」。

沿用 `tests/integration/crawl/1098-catalog-start.test.mjs:204–208` 的输入，仅给 7912 增加公网出口回显 `1.1.1.1`，依旧只绑定 7911。应用落库 `[[7911,8.8.8.8,1],[7912,1.1.1.1,1]]`，两口别名都为 `node-a89e0a050982e08c`。实得 `completed=0 pending=1 catalogRequests=0 S04=pending/pending`，预期 7911 完成查新。去掉 7912 出口回显即回到原验收样本，真实查新完成 1 项。`src/server/crawl/port-observer.js:243–245,309` 和 `src/server/platform/port-qualification.js:102–114` 共用这个过宽集合，因此拒绝唯一可用口并传给 S04。全量用例覆盖的失败出口分支已经排除未登记口，仍需核清哪一口实际参与节点互异比较。

## 最高要求复核

| 项目 | 结论与依据 |
| --- | --- |
| 1 · 功能完整 | 未通过。r2 点名的具体样本均重跑通过。订阅集节点及实际参与口边界仍会拒绝唯一可用端口，分别见 F-01.a.1 与 F-01.b.1。用例回放覆盖启动查新、出口与节点落库、目录请求和 S04 投影。 |
| 2 · 模块化 | 本轮差异结构通过。读取器的公开面 `createClashNodeReader` 只交付节点身份读函数，选中链解析及别名随该职责一同失效。观察器的节点集合读面和视图均出自端口观测事实。查消费方 `main.js:158–162,284–293`、`platform/port-qualification.js:102` 和 `crawl/routes.js:15–16`，真实边通过注入和公开函数连接。资格器和端口池各保有登记的实例状态，读取器的访问集合及时限属于单次调用。归属快照核对 `port-observer.js:70`、`port-qualification.js:42`、`port-pool.js:56`，本轮未新增 `extends` 或模块级可变状态。`src`、`tests` 代码文件超限均为 0。 |
| 3 · 禁止补丁套补丁 | 本轮差异结构通过。观察、资格核验与 S04 沿用 `nodeIsolationOf`，公网出口仍只经 `setExitMapping` 登记。节点取证缺口位于现有读取器，比较范围缺口位于现有观察读面。 |
| 4 · 禁止给不存在的东西加判定、校验 | 本轮新增公开面为 0。环路、深度耗尽和缺失响应由回环用例触发。已有公开接口有组合根和生产请求链读者。 |
| 5 · 必须留下良好的修改空间 | 本轮差异结构通过。节点读取、资格与观测投影通过单一节点别名传递，比较范围仅在 `comparableNodeRefs` 定义。两个阻断分别定位到现有职责，S04 直接消费同一结论。 |

归属索引观察。以内存截获输出的方式运行 `tools/export-contract.mjs --seqs 239`，实得 `modules=477 state=28 seqMissing=[239]`。本轮断言的用例名有 `239`，所在文件仍为 `port-observer.test.js` 和 `1098-catalog-start.test.mjs`，生成器按文件名前缀建索引，未登记到 seq 239。运行证据见上述用例。

## 门禁

| 命令 | 独立实测 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/crawl/1098-catalog-start.test.mjs tests/integration/crawl/port-observer.test.js tests/integration/crawl/dashboard-routes.test.js tests/integration/platform/1098-port-credentials.test.mjs tests/unit/crawl/port-observer.test.js tests/unit/crawl/port-observer-query.test.js tests/unit/platform/port-qualification.test.js` | 56 tests / 55 pass / 0 fail / 1 skipped，退出 0。跳过的是旧监听失败用例，无法从当前环境构造空闲候选口。Danbooru 正常回归用例两次翻到 `b122`，最旧 PID 121，补捞及重扫各 21 件。 |
| `node --test --test-concurrency=1` | 2690 tests / 2689 pass / 0 fail / 1 skipped，`duration_ms=535190.1284`，`NODE_EXIT=0`。跳过项与定向串测相同。 |
| `Get-ChildItem src,tests -Recurse -File`，取提交钩子代码后缀并比较 `Length -gt 20000` | `src` 481 个代码文件，`CODE_COUNT=0`，最大 19,957 B。`tests` 938 个代码文件，`CODE_COUNT=0`，最大 19,926 B。裸文件扫描额外计到 2 个源码数据文件和 101 个测试非代码文件超过 20 KB。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1974` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`，`zip_compared=true`。 |

普通测试进程使用 `R275_CLASH_RUNTIME_FILE=NUL`。回环夹具覆盖真实 `main.js`、临时 SQLite、抓取服务与 S04 GET。独立扩展回放由 `node --input-type=module` 经内存测试夹具运行，实得 3 tests / 1 pass / 2 fail，退出 1。下节的两条阻断命令已原样复跑，`tests=2 pass=0 fail=2`，均实得 `[completed,pending]=[0,1]`，断言期望为 `[1,0]`。

另以现有前端构建和系统 Chrome 回放 F-03.a。真实启动的两个嵌套组共用叶节点，页面打开 `/#/dashboard` 后取得真实端口 API。实得 `api=["pending","pending"] browser=["待确认","待确认"] errors=[]`，1 test / 1 pass / 0 fail。订阅集取证使用公开契约与回环响应，实机订阅配置未接入。

全量串测前后，12 个审核输入、改动文件与直接消费者的逐文件 SHA-256 一致。范围为 r2 审核及整改报告、`clash-node.js`、`port-observer.js`、两份改动用例、资格器、观察查询与仓储、端口池、`main.js`、`PortCard.vue`。全量结束后复跑代码限额，两个目录的 `CODE_COUNT` 仍为 0。

## 两条阻断的复跑命令

从仓库根目录运行。复用现有真实启动夹具，仅在内存改变控制器响应和出口样本。两条断言均要求唯一绑定的 7911 完成查新。

~~~powershell
$env:R275_CLASH_RUNTIME_FILE = 'NUL'
@'
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const url = pathToFileURL(resolve('tests/integration/crawl/1098-catalog-start.test.mjs')).href;
const text = readFileSync(new URL(url), 'utf8');
const fixture = text.slice(0, text.indexOf("test('594/617/625"))
  + text.slice(text.indexOf('function fixtureTransport'), text.indexOf("test('239 nested"));
const source = fixture.replace('    const name = decodeURIComponent', `
    if (req.url === '/providers/proxies/fixture/provider-leaf') {
      return res.end(JSON.stringify({ name: 'provider-leaf', type: 'Shadowsocks', 'provider-name': 'fixture' }));
    }
    const name = decodeURIComponent
  `).replace('  t.after(() => controller.close());', `
  t.after(() => controller.close());
  if (Object.values(choices).includes('provider-leaf')) {
    const base = 'http://127.0.0.1:' + controllerPort;
    assert.equal((await fetch(base + '/proxies/provider-leaf')).status, 404);
    const provider = await fetch(base + '/providers/proxies/fixture/provider-leaf');
    assert.equal(provider.status, 200);
    assert.equal((await provider.json()).name, 'provider-leaf');
  }
  `);
registerHooks({ load(file, context, next) {
  if (file !== url) return next(file, context);
  return { format: 'module', shortCircuit: true, source: source + `
    for (const [name, exits, choices] of [
      ['F-01.a.1', { 7911: '8.8.8.8' }, { 'PX-7911': 'provider-leaf' }],
      ['F-01.b.1', { 7911: '8.8.8.8', 7912: '1.1.1.1' },
        { 'PX-7911': 'same-leaf', 'PX-7912': 'same-leaf' }],
    ]) {
      test(name, async (t) => {
        const out = await startPixiv(t, { exits, choices, boundPorts: [7911] });
        t.diagnostic(JSON.stringify(out.observations));
        assert.deepEqual([out.round.completed, out.round.pending], [1, 0]);
      });
    }
  ` };
} });
await import(url);
'@ | node --input-type=module
~~~

## 裁决

r2 原样回归和规定门禁均通过。两条扩展反例分别定位到订阅集末端读取和实际参与口集合，均在真实启动入口复现唯一可用口无法查新，故 seq 239 功能完整性未通过。

CLOSING20_AUDIT_R3: FAIL
