# CLOSING-20 独立审核 r4 · B04 / seq 239

基线为 `artifacts/closing-20/review-r3.md`，候选为 `e84470a7a728949754cddcb21720818f3e3348ec` 上的工作树。审核范围为 F-01.a.1、F-01.b.1、`artifacts/closing-20/rem-r3.md` 对应差异及直接消费方。

有效原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:1529–1532`（G-CAND-251）要求 7911—7918 实际使用口的上游节点和真实公网出口分别互异。证据不足时，相关端口须待确认或不可用，并暂停请求。

## 阻断复核与联动回归

### F-01.a.1 · 订阅集末端取证闭合

`src/server/platform/clash-node.js:44–68` 在已选中成员的全局查询返回 404 后读取 `/providers/proxies`，从 `providers[*].proxies` 确认唯一同名末端。全局记录与订阅集记录复用同一末端判定，并在 `:88–91` 生成同一格式的别名。已核对 Mihomo 的策略组 `use` 与订阅集响应结构。[策略组 `use`](https://wiki.metacubex.one/en/config/proxy-groups/#use) · [订阅集 API](https://wiki.metacubex.one/en/api/#providersproxies) · [控制器路由](https://github.com/MetaCubeX/mihomo/blob/Meta/hub/route/provider.go#L15-L41)

`tests/integration/crawl/1098-catalog-start.test.mjs:207` 通过。独立回放另记录到应用访问 `/proxies/provider-leaf` 后调用订阅集接口 2 次，7911 落库 `node-808356b1b96d9e1e / 8.8.8.8 / verified=1`，查新 `completed=1 pending=0`，目录请求 2 次，S04 为 `running/pending`。两口都有凭据时，订阅集同节点、不同公网出口的对照实得 `completed=0 pending=1`、目录请求 0 次、S04 `pending/pending`。两口选中不同订阅集节点时，落库别名各异，查新完成 1 项。订阅集同名记录有两条时，7911 的别名为 `null`，如实待确认并暂停目录请求。以上使用回环控制器和实际启动入口。

读取器单独运行六个回环样本，退出 0。全局末端与订阅集末端同名时均得 `node-d3cc40c27e6997ba`。订阅集重名或仅返回同名策略组时均返回 `null`。成员 401、根组 404 的两个样本均返回 `null`，订阅集请求为 0。所有控制器请求均携带夹具鉴权头。

### F-01.b.1 · 保留绑定但无可读凭据的候选口仍阻断 7911

类别为实际参与口集合失真，适用 `REVIEW.md` §1.1、§1.2。`tests/integration/crawl/1098-catalog-start.test.mjs:222–245` 的两个未绑定对照均已通过。7912 的出口无论有无验证，7911 均完成查新 1 项且发出 2 次目录请求。7912 仍显示观测到的节点别名并处于待确认。

本轮 `src/server/crawl/port-observer.js:257–261` 新增的筛选依赖账号 UID。`src/server/platform/authorization.js:56` 从 `portCredentials` 取 UID。`src/server/platform/accounts/login.js:219–226,241–244,257–262` 在解密失败时仍返回绑定 UID，Cookie 值为 `null`。`src/server/platform/port-qualification.js:63–71` 因无 Cookie 无法验证该口，`src/server/platform/port-pool.js:86–100` 也不会授予资格。观察器却凭 UID 和出口登记把 7912 纳入 `nodeRefs`，使 7911 在 `src/server/platform/port-qualification.js:99–115` 得到节点冲突。S04 经 `port-observer.js:283,309–312`、`port-observer-query.js:197–198` 和 `crawl/routes.js:15–16` 投影同一误判。

独立复现使用真实 `main.js`、回环站点和临时 SQLite。7911 用当前密钥保存有效凭据，7912 通过 `accounts.savePortAccount` 保留以另一密钥写入的合法绑定记录。应用按 `src/server/config.js:39`、`src/server/main.js:133–136` 使用配置密钥。本回放直接构造启动时的持久化状态。两口实得 `verified=1`，公网出口分别为 `8.8.8.8` 与 `1.1.1.1`，节点均为 `node-a89e0a050982e08c`。

| 7912 样本 | 7912 `accountUid` / 可读 Cookie | 查新完成 / 待处理 | 目录请求 | S04 7911 / 7912 |
| --- | --- | --- | --- | --- |
| 未绑定 | `null` / 否 | `1 / 0` | 2 | `running / pending` |
| 绑定，当前密钥无法解密 | `777` / 否 | `0 / 1`，预期 `1 / 0` | 0 | `pending / pending` |
| 绑定，当前密钥可解密 | `777` / 是 | `0 / 1` | 0 | `pending / pending` |

复跑实得 `3 tests / 2 pass / 1 fail`，退出 1。唯一失败为 `7912 encrypted with previous key`，断言实得 `[0,1]`，期望 `[1,0]`。根因是节点集合用绑定身份代替凭据可读性，导致资格器拒绝唯一可用口，S04 随即将该口投影为待确认。候选口参与判定已连续三轮漏掉无凭据状态（r2 F-01.b、r3 F-01.b.1、r4 本项），触及 `REVIEW.md` §4.1 同根因熔断线。

## 最高要求复核

| 项目 | 裁决与证据 |
| --- | --- |
| 1 · 功能完整 | **未通过**。订阅集末端取证和未绑定口对照已通过。绑定仍在、凭据不可读时，7911 无法查新，详见 F-01.b.1。 |
| 2 · 模块化 | 本轮结构通过。节点读取器只输出 `createClashNodeReader`，去掉当前节点身份取证，选择链查找与别名读函数共同失效。观察器的记录、资格用证据及 S04 视图均服务于端口观测，由组合根注入 `readNode`、授权读函数和池接口。消费方使用公开读写契约。新逻辑无 `extends` 或模块级可变状态。观察器、资格器和池的实例状态分别登记在 `port-observer.js:70`、`port-qualification.js:42`、`port-pool.js:56`。代码体积超限两目录均为 0。 |
| 3 · 禁止补丁套补丁 | 本轮结构通过。两个数据来源复用 `getControllerJson`、`isUpstreamLeaf` 和别名生成点。资格、撤销与 S04 沿用 `nodeIsolationOf`，节点比较成员集合由 `comparableNodeRefs` 提供。 |
| 4 · 禁止给不存在的东西加判定、校验 | 本轮结构通过。订阅集查询由实际可达的已选成员 404 触发，歧义分支有回放证据。本轮保留原有公开面，生产调用位于 `main.js:158–162,285–293` 和 `crawl/routes.js:15–16`。 |
| 5 · 必须留下良好的修改空间 | 本轮结构通过。控制器寻址与别名留在读取器，节点比较成员边界集中在观察器。落库、资格与状态投影直接消费同一节点观测事实。 |

归属快照通过 `tools/export-contract.mjs --seqs 239` 在内存采集，实得 `modules=477 state=28 seqMissing=[239]`。现有用例文件沿用整改单指定路径，生成器按文件名前缀建索引。seq 239 的可运行证据定位到上述用例名、行号及复跑命令，文件名索引缺项为观察。

## 门禁

| 命令 | 独立实测 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap tests/integration/crawl/1098-catalog-start.test.mjs tests/integration/crawl/port-observer.test.js tests/integration/crawl/dashboard-routes.test.js tests/integration/platform/1098-port-credentials.test.mjs tests/unit/crawl/port-observer.test.js tests/unit/crawl/port-observer-query.test.js tests/unit/platform/port-qualification.test.js` | 58 项，57 通过、0 失败、1 跳过，退出 0。跳过项为环境无法构造监听失败的既有用例。 |
| `node --test --test-concurrency=1` | `NODE_EXIT=0`，0 失败。输出中有与定向串测相同的既有监听失败用例跳过提示。 |
| `Get-ChildItem -LiteralPath src,tests -Recurse -File`，取代码后缀并检查 `Length -gt 20000` | `src` 481 个代码文件，最大 19,957 B，`CODE_COUNT=0`。`tests` 938 个代码文件，最大 19,926 B，`CODE_COUNT=0`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1974`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`、`zip_compared=true`，退出 0。 |

串测使用 Node `v24.21.0`，设置 `R275_CLASH_RUNTIME_FILE=NUL`。实际启动回放的子进程单独注入回环控制器配置。全量结束后复测两个代码目录的 `CODE_COUNT` 均为 0，17 个审核输入、改动文件及直接消费者的 SHA-256 与审核期间采样一致，HEAD 一致。

## F-01.b.1 复跑命令

从仓库根目录运行。脚本只在内存扩展真实启动夹具，两个密钥及账户值均为夹具数据。预期本候选退出 1。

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
const source = "import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';\n"
  + fixture.replace('boundPorts, providerProxies = []', 'boundPorts, providerProxies = [], priorKey')
    .replace('      const identity = createIdentityRepository(seed);', [
      '      if (priorKey != null) {',
      "        const plaintext = JSON.stringify({ cookies: 'PHPSESSID=777_sid-ok-1', email: null });",
      "        accounts.savePortAccount({ port: 7912, accountUid: '777', username: 'fixture',",
      '          ...encryptCredential(priorKey, plaintext) });',
      '      }',
      '      const identity = createIdentityRepository(seed);',
    ].join('\n'))
    .replace('  return { round, first, second, observations, catalogRequests };', [
      '  const login = createAccountLogin({ db, repo: createAccountRepository(db),',
      "    credentialKey: 'fixture-key', publish() {} });",
      '  return { round, first, second, observations, catalogRequests,',
      '    credentials: [7911, 7912].map((port) => login.portCredentials(port)) };',
    ].join('\n'));

const regression = `
  for (const [name, priorKey, expected, hasCookies] of [
    ['7912 unbound', null, [1, 0], [true, false]],
    ['7912 encrypted with previous key', 'previous-fixture-key', [1, 0], [true, false]],
    ['7912 encrypted with current key', 'fixture-key', [0, 1], [true, true]],
  ]) {
    test(name, async (t) => {
      const out = await startPixiv(t, {
        exits: { 7911: '8.8.8.8', 7912: '1.1.1.1' },
        choices: { 'PX-7911': 'same-leaf', 'PX-7912': 'same-leaf' },
        boundPorts: [7911], priorKey,
      });
      const credentials = out.credentials.map((v) => [v?.accountUid ?? null, Boolean(v?.cookies)]);
      const round = [out.round.completed, out.round.pending];
      t.diagnostic(JSON.stringify({ credentials, round, observations: out.observations,
        statuses: [out.first.status, out.second.status], catalogRequests: out.catalogRequests.length }));
      assert.deepEqual(credentials, [['777', hasCookies[0]], [priorKey ? '777' : null, hasCookies[1]]]);
      assert.deepEqual(out.observations.map(({ exit_ip, verified }) => [exit_ip, verified]),
        [['8.8.8.8', 1], ['1.1.1.1', 1]]);
      assert.match(out.observations[0].node_ref, /^node-[0-9a-f]{16}$/);
      assert.equal(out.observations[0].node_ref, out.observations[1].node_ref);
      assert.deepEqual(round, expected);
      assert.equal(out.catalogRequests.length, expected[0] === 1 ? 2 : 0);
      assert.deepEqual([out.first.status, out.second.status],
        expected[0] === 1 ? ['running', 'pending'] : ['pending', 'pending']);
    });
  }
`;
registerHooks({ load(file, context, next) {
  return file === url ? { format: 'module', shortCircuit: true, source: source + regression }
    : next(file, context);
} });
await import(url);
'@ | node --input-type=module --test-reporter=tap
~~~

## 裁决

F-01.a.1 已闭合。F-01.b.1 的未绑定样本已通过，保留绑定但无可读凭据的 7912 仍错误阻断 7911。规定门禁通过，seq 239 在本轮范围内仍有 1 条功能阻断。

CLOSING20_AUDIT_R4: FAIL
