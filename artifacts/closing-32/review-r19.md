# CLOSING-32 独立审核 r19

## 候选与裁决

`BATCH=B03`，`SEQ=25`。以 `artifacts/closing-32/review-r18.md` 为基线，审核 `rem-r18.md`、本轮源码和直接调用方、测试与 B03 账目。按本轮派单中的 2026-12-09 熔断裁决，账号 404/停用后的定期探活中，页面出现维护或不可用提示即判不确定并保持停用，接稿补语不豁免。G-CAND-155、163、165 要求验证真实正常主页，证据不足时保持不确定，见 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1031–1034,1043–1046`。

Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。整改报告 SHA-256 `e124e5718104737b780b391e76293694f6d737e1ed7c9a326b91118a1ba9d966`。`src/`、`tests/` 和三份账目共 1792 个文件，以路径排序，每行记录文件 SHA-256、两个空格、路径和 LF，清单 SHA-256 `2ffeae802248c701881d09749387e2d1306639979c82b2eb1290e66ba52da334`。

## F-12 仍阻断

**类型为需求义务失真（`REVIEW.md` §1.1）。** r18 点名的 `siteMaintenanceQueuedRequests` 与 `siteCoordinatedApiMobileBrowser` 已修复，独立复测均为 `uncertain / disabled / 1703196800000`。原脚本 4/5 通过，唯一旧断言要求无主语的 Discord 接稿不可用提示恢复。只按新裁决调整该项期望后，原夹具 5/5 通过，所有样本均保持停用与复检。`node artifacts/closing-32/_repro-r18-matrix.mjs` 实测 `CASES=57 BAD=0`。

### 新裁决在定期探活中的三个缺口

逐例启动真实停用路由和独立临时数据库，停用后推进 30 天，调用 `runDueProbes()`，断言实际请求目标、分类、入库状态和计划。D 站返回值来自回环 HTTP。P 站通过已有 `fetchGet` 注入模拟真实 `/users/18026` 的观测及同 UID 的画师接口，真实调度与入库逻辑照常执行，全部数据在本地测试进程内。

| 复验样本 | 期望 verdict | 实测 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `pixivVisibleMaintenance`，同 UID 的 `preload-data` 和可见 `Temporarily unavailable for maintenance` | `uncertain` | **`success / active / 0`**，画师接口调用 1 次 |
| `pixivHiddenMaintenance`，维护提示放到隐藏元素里 | `success` | `success / active / 0`，画师接口调用 1 次 |
| `pixivCleanHomepage`，无维护提示 | `success` | `success / active / 0`，画师接口调用 1 次 |
| `savedUnavailable`，保存页 HTTP 200，正文 `Unavailable. Please try again later.` | `uncertain` | **`success / active / 0`** |
| `savedTemporarilyUnavailable`，同一保存页告示加 `Temporarily` | `uncertain` | `uncertain / disabled / 1703196800000` |
| `saved404WithMaintenance`，可信保存页返回 HTTP 404 及明确维护告示 | `uncertain` | **`still_not_recovered / disabled / 1707776000000`** |
| `saved404WithoutNotice`，相同可信 404 无维护告示 | `still_not_recovered` | `still_not_recovered / disabled / 1707776000000` |

- **告示判断只覆盖保存 URL 分支。** `probe-verdict.js:40–44,83–98` 先将可反解 UID 的 Pixiv URL 走 `identity.parsed`，再在 `identity.saved` 分支调用 `isNormalHomepage()`。`page-identity.js:21–36,136–162` 的 P 站核验只用 `preload-data` 和画师接口，未读可见告示。测试中的告示与 D 站已能拦住的维护文案同形，Pixiv 样本仍落入恢复。
- **独立不可用提示漏判。** `page-identity.js:89–107,121–132` 只有「当前文档作主语」与「子句起点带 `temporarily` 或 `currently`」两条不可用提示匹配路径。独立告示 `Unavailable. Please try again later.` 既无显式主语也无时间副词，绕过检查。加一个时间副词的对照在相同身份、相同状态下正确阻止恢复。
- **带维护提示的可信 404 提前结算。** `probe-verdict.js:55–62,94–98` 在读取告示前直接输出 `still_not_recovered`，`probe-runner.js:45–65,101–145` 因此采用可信 404 档位及故障记账。带维护告示的样本实测排到 `1707776000000`，而当前裁决要求 `uncertain`，同轮不确定控制组排到 `1703196800000`。无维护提示的可信 404 对照仍应沿原规则结算。

三处均在 F-12 的定期探活和裁决范围内。前两处由 `probe-runner.js:57–71` 恢复账号并清空复检，后一处保持停用但产生不同的分类和复检档位。这里要求把同一告示裁决用于实际探活入口，未对画师正文提出新的语法解析要求。

### 可运行复现

在仓库根目录运行。实测 `tests 7 / pass 4 / fail 3`，退出 1。显示的时间戳由夹具时钟固定。

```powershell
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
@'
import test from 'node:test';
import assert from 'node:assert/strict';
import { m3Fixture, seedAccount, call } from './tests/integration/account-health/_fixture.js';
import { createAccountHealthServices } from './src/server/account-health/routes.js';
import { DAY_MS } from './src/server/account-health/probe-plan.js';

const pixiv = 'https://www.pixiv.net/users/18026';
const artistApi = 'https://www.pixiv.net/ajax/user/18026?full=1';
const cases = [
  { name: 'pixivVisibleMaintenance', site: 'P', notice: '<p>Temporarily unavailable for maintenance. Please try again later.</p>', expected: 'uncertain' },
  { name: 'pixivHiddenMaintenance', site: 'P', notice: '<p hidden>Temporarily unavailable for maintenance.</p>', expected: 'success' },
  { name: 'pixivCleanHomepage', site: 'P', notice: '', expected: 'success' },
  { name: 'savedUnavailable', site: 'D', notice: '<p>Unavailable. Please try again later.</p>', expected: 'uncertain' },
  { name: 'savedTemporarilyUnavailable', site: 'D', notice: '<p>Temporarily unavailable. Please try again later.</p>', expected: 'uncertain' },
  { name: 'saved404WithMaintenance', site: 'D', status: 404, notice: '<p>Temporarily unavailable for maintenance. Please try again later.</p>', expected: 'uncertain' },
  { name: 'saved404WithoutNotice', site: 'D', status: 404, notice: '', expected: 'still_not_recovered' },
];

for (const { name, site, notice, expected, status = 200 } of cases) test(name, async (t) => {
  const fx = await m3Fixture(t);
  const uid = site === 'P' ? '18026' : 'db-3';
  const acc = await seedAccount(fx, { platform: site, accountUid: uid });
  const homepage = site === 'P' ? pixiv : fx.platform.baseUrl + '/users/123';
  const baseUrl = site === 'P' ? 'https://www.pixiv.net' : fx.platform.baseUrl;
  const requests = [];
  const response = { ok: true, status: 200, redirectedOffDomain: false, errorKind: null };
  const headers = { contentType: 'text/html', requiresLogin: false, retryAfter: '' };
  const injectedFetch = async (url) => {
    requests.push(url);
    if (url === pixiv) return {
      ...response, finalUrl: url, headers,
      body: '<html><head><title>18026 - pixiv</title>'
        + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>'
        + '</head><body><h1>18026</h1>' + notice + '</body></html>',
    };
    assert.equal(url, artistApi);
    return { ...response, finalUrl: url, headers: { contentType: 'application/json' },
      body: { error: false, body: { userId: 18026 } } };
  };
  let now = fx.START_MS;
  const health = createAccountHealthServices({
    db: fx.db,
    baseUrl,
    clock: () => now,
    publish() {},
    fetchGet: site === 'P' ? injectedFetch : undefined,
    accountOf: (id) => fx.identityRepo.getAccount(id),
    identityAccounts: () => fx.identityRepo.listAllAccounts(),
    homepageOf: () => homepage,
  });
  const disabled = await call(fx.api, '/api/accounts/' + acc.accountId + '/action', {
    method: 'POST', body: { action: 'disable' },
  });
  assert.equal(disabled.status, 200);
  if (site === 'D') fx.platform.set('/users/123', {
    status,
    body: '<html><head><title>db-3 - Danbooru</title></head><body><main><h1>db-3</h1>'
      + notice + '</main></body></html>',
  });
  now += 30 * DAY_MS;
  const traces = await health.runDueProbes();
  assert.equal(traces.length, 1, JSON.stringify(traces));
  assert.equal(site === 'D' ? fx.platform.requests.at(-1)?.path : requests[0],
    site === 'D' ? '/users/123' : pixiv);
  const record = health.repo.getRecord(acc.accountId);
  console.log(name, traces[0].verdict, record.state, record.plan.nextDueAt,
    'reason=' + (record.plan.lastObservation?.reason ?? '-'), 'P-api-calls=' + requests.filter((u) => u === artistApi).length);
  assert.equal(traces[0].verdict, expected);
  assert.equal(record.state, expected === 'success' ? 'active' : 'disabled');
  assert.equal(record.plan.nextDueAt === 0, expected === 'success');
});
'@ | node --input-type=module -
exit $LASTEXITCODE
```

## 五项判据与账目

1. 功能完整未满足，运行证据见上。seq 148、156、158 对应 G-CAND-155、163、165。`fill.json`、`rule-table.md:38,46,48` 与验收矩阵的 `loc`、`plan`、`ev`、`status` 对 `rows-update-r18.json` 逐字段一致，`page-identity.js:121–132` 和本轮证据用例存在。矩阵 555 个数据行，原件 536 行前六列逐行一致。B03 为 151 已实现、30 未实现、15 待依赖。三个 `ev` 仍在现行用例名后混写历史「接稿说明恢复」描述，例如 seq 148 r14 的新客户接稿样本，当前 `155-notice-fail-safe.test.mjs:77–89` 的实际断言为 `uncertain`。历史记录应保留其历史属性，现行证据应与本轮断言一致。G 行终态仍随全批次收口第二段执行。
2. 模块化。`page-identity.js:5–6` 通过导出函数消费 HTML 文档模型与 Pixiv 用户判定。`probe-verdict.js:8,87,98` 生产消费两个导出，测试经分类或 P 站公开核验入口取证。去掉账号主页身份核验时，两个输出一起失去用途。`html-document.js` 的解码与元素读取均服务文档证据。范围内无新增继承或模块级可变状态，告示正则没有 `g` 或 `y`，与 r17 快照的 521 个模块、31 个状态持有者与 seq 覆盖集合对齐。代码超限数为 0。
3. 接稿归属链已删除。可见告示的检测仍集中在 `page-identity.js:60–108,129`，观察到的是入口漏用该规则。未发现新增覆写链或迁移。
4. 未新增公开面。清理后的接稿补语解析与旧用例名在 `src/`、`tests/`、`tools/`、`ledger/` 无残留调用。检查平台、UID、URL 的既有契约仍由上层提供。
5. 补语规则删除使现有告示实现集中。三处缺口可定位到告示匹配范围与分类器调用时序，状态写回仍统一经 `deliverResult()`。

## 独立门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3285 / pass 3284 / fail 0 / cancelled 0 / skipped 1`，`805850.7069 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`，实现 8463 B，四份测试 5802 / 15508 / 9935 / 18722 B |
| 定向串行复验 | 85 个文件，退出 0，`tests 434 / pass 434 / fail 0 / skipped 0` |

体积依派单检查代码后缀。未筛后缀时共 103 个超限文件（101 PNG、2 JSON）。Node v24.21.0、ripgrep 15.2.0。仅测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。共享 HTML 解码器的 17 个命名空白引用与 Python 标准库逐项相符。

唯一跳过项为 `r5 B1 监听不过`，候选端口 7911–7918 被本机现有代理占用。Windows 对本轮自建短命子进程执行 `taskkill /T /F` 实测退出 1、拒绝访问，JXL 恢复用例停在清理阶段。核实本轮测试进程链、监听端口和临时库的回环健康响应 `HTTP 200 / db_corrupt` 后，仅结束该用例启动的临时服务。原全仓命令继续执行，JXL 用例通过（36770.7534 ms）。

收尾复核 1792 个候选文件、整改报告和 Git HEAD 与起始记录相符。仅写本审核报告，未提交。

CLOSING32_AUDIT_R19: FAIL
