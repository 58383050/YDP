# CLOSING-32 独立审核 r20

## 候选与裁决

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r19.md`，候选为 `rem-r19.md` 对应工作树。按本轮派单复核用户 2026-12-09 裁决，账号 404/停用后的定期探活中，页面出现维护或不可用提示时判不确定、保持停用。G-CAND-155、163、165 的权威原件为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1031–1034,1043–1046`。

Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，整改报告 SHA-256 `d580f2442ee489fad928b1db34875f92ccfa475d3cf0fdcafdc814d7f137bc67`。`src/`、`tests/` 和三份账目共 1797 个文件，以路径排序，每行记录文件 SHA-256、两个空格、路径和 LF。清单 SHA-256 `8872bfe5f6be65e1b41d6b03da3265c93a6970200af3dc84e5a5058e68049e5c`。

## F-12 仍阻断

**类型为需求义务失真（`REVIEW.md` §1.1）。** r19 的三个原样本已修复。独立执行 `review-r19.md` 的 PowerShell，7/7 通过、退出 0。`pixivVisibleMaintenance`、`savedUnavailable`、`saved404WithMaintenance` 都是 `uncertain / disabled / 1703196800000`，P 站有告示时画师接口调用 0 次。隐藏告示、正常 Pixiv 主页、无告示可信 404 都保留原结果。`node artifacts/closing-32/_repro-r19-matrix.mjs` 实测 `CASES=26 BAD=0`。

### 共享告示入口遗漏隐式正文，并将账号名前缀误当告示

逐例走真实停用路由、独立临时库与 `runDueProbes()`，推进 30 天并断言访问保存目标。D 站使用回环 HTTP，P 站仅在请求边界注入主页及画师 API 响应，实际调度与状态落库保持真实。

| 独立样本 | 期望 verdict | 实测 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `saved404ImplicitBody`，可信 404，显式标题 `Maintenance`，可见正文 `Maintenance in progress`，省略 `<body>` | `uncertain` | **`still_not_recovered / disabled / 1707776000000`** |
| `saved404ExplicitBodyControl`，同一内容仅加 `<body>` | `uncertain` | `uncertain / disabled / 1703196800000` |
| `saved404NoNoticeControl`，可信 404，仅显示 `Not Found` | `still_not_recovered` | `still_not_recovered / disabled / 1707776000000` |
| `pixivImplicitBody`，同 UID 的 `preload-data` 与同一可见维护告示，省略 `<body>` | `uncertain` | **`success / active / 0`**，画师接口 1 次 |
| `pixivExplicitBodyControl`，同一内容仅加 `<body>` | `uncertain` | `uncertain / disabled / 1703196800000`，画师接口 0 次 |
| `savedUsernameStartsWithUnavailable`，正常主页，标题及一级标题自报 `unavailablealice` | `success` | **`uncertain / disabled / 1703196800000`** |
| `savedNormalUsernameControl`，同样的正常结构，自报 `availablealice` | `success` | `success / active / 0` |

- **正文遗漏。** `page-notice.js:70–82` 仅取显式 `body` 记录或空串，`html-document.js:275–285,297–300` 只向已建立的元素记录累积文本。用 Playwright 启动系统 Edge，离线加载可信 404 样本，显式及隐式 `<body>` 的 `innerText` 均为 `Maintenance in progress\n\nPlease try again later.`。省略标签时项目模型返回 `MODEL_BODY_COUNT=0 HAS_NOTICE=false`，加标签后为 `MODEL_BODY_COUNT=1 HAS_NOTICE=true`。因此新增的两条告示消费路径 `probe-verdict.js:61–66,87–100` 均绕过维护裁决，分别推进可信 404 档位和误恢复。两条路径共用同一个解析缺口。
- **账号前缀误判。** `page-notice.js:59–62` 将时间副词改为可选，同时 `unavailable` 末尾无词边界，导致行首账号名 `unavailablealice` 命中。`page-identity.js:61–69` 在核验标题和一级标题前返回失败。对照账号使用同一布局，正文没有告示，能正常恢复。此回归直接来自本轮放宽前缀条件。

三项结果均通过 `probe-runner.js:45–67,101–145` 真实落库。两项省略正文标签的样本违反页面出现维护告示即判不确定的裁决，账号名前缀样本阻断了没有告示的正常主页恢复。缺口在告示输入与词边界，和接稿补语的归属无关。

### 可运行复现

从仓库根目录运行以下 PowerShell，实测 `tests 7 / pass 4 / fail 3`，退出 1。P 站 URL 只作为公开探活接口的本地模拟输入。

```powershell
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
@'
import test from 'node:test';
import assert from 'node:assert/strict';
import { m3Fixture, seedAccount, call } from './tests/integration/account-health/_fixture.js';
import { createAccountHealthServices } from './src/server/account-health/routes.js';
import { DAY_MS, RECHECK_MS } from './src/server/account-health/probe-plan.js';

const notice = '<h1>Maintenance in progress</h1><p>Please try again later.</p>';
const pixivHead = '<title>18026 - pixiv</title>'
  + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>';
const cases = [
  { name: 'saved404ImplicitBody', status: 404, body: '<!doctype html><title>Maintenance</title>' + notice, expected: 'uncertain' },
  { name: 'saved404ExplicitBodyControl', status: 404, body: '<!doctype html><title>Maintenance</title><body>' + notice + '</body>', expected: 'uncertain' },
  { name: 'saved404NoNoticeControl', status: 404, body: '<!doctype html><title>Not Found</title><h1>Not Found</h1>', expected: 'still_not_recovered' },
  { name: 'pixivImplicitBody', pixiv: true, body: '<!doctype html>' + pixivHead + notice, expected: 'uncertain' },
  { name: 'pixivExplicitBodyControl', pixiv: true, body: '<!doctype html>' + pixivHead + '<body>' + notice + '</body>', expected: 'uncertain' },
  { name: 'savedUsernameStartsWithUnavailable', uid: 'unavailablealice', body: '<html><title>unavailablealice - Danbooru</title><body><h1>unavailablealice</h1><p>Gallery and profile.</p></body></html>', expected: 'success' },
  { name: 'savedNormalUsernameControl', uid: 'availablealice', body: '<html><title>availablealice - Danbooru</title><body><h1>availablealice</h1><p>Gallery and profile.</p></body></html>', expected: 'success' },
];

for (const {name,status=200,pixiv=false,uid=pixiv?'18026':'db-3',body,expected} of cases) test(name, async (t) => {
  const fx = await m3Fixture(t);
  const site = pixiv ? 'P' : 'D';
  const acc = await seedAccount(fx, {platform: site, accountUid: uid});
  const baseUrl = pixiv ? 'https://www.pixiv.net' : fx.platform.baseUrl;
  const homepage = baseUrl + (pixiv ? '/users/18026' : '/users/123');
  const artistApi = baseUrl + '/ajax/user/18026?full=1';
  let now = fx.START_MS;
  const requests = [];
  const fetchGet = async (url) => {
    requests.push(url);
    assert.ok(url === homepage || url === artistApi, url);
    return {ok: true, status: 200, finalUrl: url, redirectedOffDomain: false,
      errorKind: null, headers: {contentType: url === homepage ? 'text/html' : 'application/json',
        requiresLogin: false, retryAfter: ''},
      body: url === homepage ? body : {error: false, body: {userId: 18026}}};
  };
  const health = createAccountHealthServices({
    db: fx.db, baseUrl, clock: () => now, publish() {},
    accountOf: (id) => fx.identityRepo.getAccount(id),
    identityAccounts: () => fx.identityRepo.listAllAccounts(),
    homepageOf: () => homepage, fetchGet: pixiv ? fetchGet : undefined,
  });
  const disabled = await call(fx.api, '/api/accounts/' + acc.accountId + '/action', {
    method: 'POST', body: {action: 'disable'},
  });
  assert.equal(disabled.status, 200);
  if (!pixiv) fx.platform.set('/users/123', {status,body});
  now += 30 * DAY_MS;
  const [trace] = await health.runDueProbes();
  assert.equal(pixiv ? requests[0] : fx.platform.requests.at(-1)?.path, pixiv ? homepage : '/users/123');
  const record = health.repo.getRecord(acc.accountId);
  console.log(name, trace.verdict, record.state, record.plan.nextDueAt, 'P-api-calls='+requests.filter((url)=>url===artistApi).length);
  assert.equal(trace.verdict, expected);
  assert.equal(record.state, expected === 'success' ? 'active' : 'disabled');
  if (expected === 'uncertain') {
    assert.equal(record.plan.nextDueAt, now + RECHECK_MS);
    assert.equal(requests.includes(artistApi), false);
  }
  if (expected === 'success') assert.equal(record.plan.nextDueAt, 0);
});
'@ | node --input-type=module -
exit $LASTEXITCODE
```

## 五项判据与账目

1. 功能完整未满足，独立复现证据如上。B03 的 seq 148、156、158 对应 G-CAND-155、163、165，`fill.json`、`rule-table.md:38,46,48`、工作验收矩阵的 `loc`、`plan`、`ev`、`status` 与 `rows-update-r19.json` 逐字段一致。现行证据路径均存在，已删除用例名没有残留。矩阵 555 个数据行，原件 536 行前六列逐行一致。B03 为 151 已实现、30 未实现、15 待依赖。G 行终态随全批次收口第二段执行。
2. 模块化。`page-notice.js:5,79–82` 的唯一输出为页面告示判定，生产调用见 `probe-verdict.js:65,93`、`page-identity.js:65`，移除页面告示问题后三条调用同时失效。`page-identity.js:61,74` 的两个输出由 `probe-verdict.js:94,105` 消费，P 站身份单测也经公开核验函数调用。移除账号主页核验时二者同时失去用途。告示和身份读取均通过 `html-document.js` 的公开解码与元素函数，路由和调度经分类出口继续消费，依赖单向。无新增继承。告示正则无 `g`、`y`，无模块级可变状态写方。对照归属快照，522 个模块、31 个状态持有者，覆盖与状态集合保持一致。代码文件超限数为 0。
3. 可见告示判断仅在 `page-notice.js` 实现。404/410、P 站和保存页各消费同一入口。未发现覆写、兼容层或后置迁移。
4. 新增公开面 `hasPageNotice` 的三个生产调用路径均已执行。P 站画师 API 调用在可见告示用例为 0，正常对照为 1，调用职责可区分。
5. 告示文本规则集中于同一模块，结构和身份语义仍各自封装。保存页检查先取标题、正文和元素，继而经 `hasPageNotice` 重新扫描 HTML，当前是同一词法实现的两次调用。独立证据指向正文收集契约和告示词边界，状态写回仍由原探活入口集中处理。

## 独立门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 首轮 退出 1，`tests 3292 / pass 3290 / fail 1 / cancelled 0 / skipped 1`，`810749.1637 ms`。原命令重跑 退出 0，`tests 3292 / pass 3291 / fail 0 / cancelled 0 / skipped 1`，`837421.1256 ms`。 |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`，`page-notice.js` 5031 B，`page-identity.js` 5125 B，`probe-verdict.js` 7445 B |
| 定向串行复验 | 89 个文件，退出 0，`tests 441 / pass 441 / fail 0 / skipped 0` |

体积依派单检查代码后缀。未筛后缀时共 103 个超限文件（101 PNG、2 JSON）。Node v24.21.0、ripgrep 15.2.0，仅测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

首轮在 `tests/integration/account-health/sse.test.js:12` 失败，堆栈指向 `:20` 的 `fetch`，实际原因为 `bad port`。该用例在 `:16` 使用 `listen(0)`，单文件按原命令复跑 3/3、退出 0。两轮的跳过项为 `r5 B1 监听不过`，候选端口 7911–7918 被本机代理占用。

Windows 对本轮自建短命子进程执行 `taskkill /T /F` 返回拒绝访问。两轮 JXL 恢复用例卡在清理阶段，均在核实本轮测试进程链、回环监听和临时库响应 `HTTP 200 / db_corrupt` 后，仅结束该用例启动的临时服务。原测试继续并报告通过，分别耗时 37043.1902 ms 和 36870.0303 ms。

收尾复核 1797 个候选文件、整改报告和 Git HEAD 与起始记录一致。仅写本审核报告，未提交。

CLOSING32_AUDIT_R20: FAIL
