# CLOSING-32 独立审核 r9

## 候选与范围

`BATCH=B03`，`SEQ=25`。同席位基线为 `artifacts/closing-32/review-r8.md`，本轮候选为 `rem-r8.md` 对应工作树。Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。整改报告 SHA-256 为 `3c449107ee0b0507f37526c5759c2c65e5e7423b2dc4a070d19ad318298a6600`。将 `src/`、`tests/` 和三份账目共 1787 个路径排序，每行记录文件 SHA-256、两个空格、路径与 LF，所得清单 SHA-256 为 `485d18333e79bf7e2272195e13c174b6f0153a347772cd9ea7e737e4634bcd82`。

## F-12 仍阻断

**问题类别**为保存主页探活错误识别与正常恢复回归，属 `REVIEW.md` §1.1。需求包 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983,1025–1043` 的 G-CAND-155、162–165 要求核实同一账号的真实正常主页、排除错误和拦截页，证据不足时保持不确定。

直接运行 `review-r8.md` §阻断复跑的原脚本，退出 0，两例均得到 `uncertain disabled 1703196800000`。页眉回显账号且正文报错，以及可见标题包含隐藏账号名的两个具体现象已修复。

继续用相同真实回环 HTTP 和临时库，给 D 账号 `db-3` 设置已核实主页 `/users/123`，每例均经正常入口请求停用，推进时钟 30 天并运行 `runDueProbes()`。探活实际请求该保存路径，响应均为 HTTP 200。

| 独立样本 | 预期 | 实际 verdict / 账号状态 / 下次复检 |
| --- | --- | --- |
| `compactError`，紧邻的 `<h1>db-3</h1><p>Access denied</p>` | 保持停用、排复检 | **`success / active / 0`** |
| `sameErrorWithNewline`，仅在同一页面的 `</h1>` 与 `<p>` 之间加入源码换行 | 保持停用、排复检 | `uncertain / disabled / 1703196800000` |
| `normalCommissionStatus`，同一账号的资料写明 `I am currently unavailable for commissions.` | 恢复 | **`uncertain / disabled / 1703196800000`** |
| `normalProfileControl`，只把上一例的接稿状态改成 `I am available for commissions.` | 恢复 | `success / active / 0` |
| `normalArticleHeader`，资料与正常对照相同，账号标题放进 `main > article > header` | 恢复 | **`uncertain / disabled / 1703196800000`** |

- `src/server/account-health/page-identity.js:209–211,228–237` 拼接正文时丢失块级边界。紧凑样本的 `body.text` 是 `db-3Access denied`。本轮新增的 `:299,319` 借 `\b` 匹配失败声明，`3` 与 `A` 之间没有词边界，真正的拦截文案被漏掉。仅加换行便改变恢复判定。产品链 `probe-verdict.js:94–105` 将该页判为 `same_account_homepage`，`probe-runner.js:57–71,204–209` 恢复账号并取消复检。
- `:319` 把同一正则应用到整页可见文字，把普通资料里的 `currently unavailable` 当成服务状态。`:193,254–256,320` 将所有 `header` 后代一律视作站点布局，资料区文章自己的一级标题被排除。两项均来自本轮新增的正常性条件，实际导致正常资料页继续停用并进入复检。F-12 延续 `REVIEW.md` §4.1 熔断。

### 独立复跑

在仓库根目录运行。实测退出 1，5 例中 2 个对照通过，3 个用例分别出现 `success` 实际值与 `uncertain` 预期值相反，或 `uncertain` 实际值与 `success` 预期值相反。数据全由回环夹具和临时库提供。

```powershell
@'
import test from 'node:test';
import assert from 'node:assert/strict';
import { m3Fixture, seedAccount, call } from './tests/integration/account-health/_fixture.js';
import { createAccountHealthServices } from './src/server/account-health/routes.js';
import { verifiedHomepageUrl } from './src/server/identity/account-homepage.js';
import { DAY_MS } from './src/server/account-health/probe-plan.js';

const cases = [
  ['compactError', '<main><h1>db-3</h1><p>Access denied</p></main>', 'uncertain'],
  ['sameErrorWithNewline', '<main><h1>db-3</h1>\n<p>Access denied</p></main>', 'uncertain'],
  ['normalCommissionStatus', '<main><h1>db-3</h1><p>Artist profile. I am currently unavailable for commissions.</p></main>', 'success'],
  ['normalProfileControl', '<main><h1>db-3</h1><p>Artist profile. I am available for commissions.</p></main>', 'success'],
  ['normalArticleHeader', '<main><article><header><h1>db-3</h1></header><p>Artist profile. I am available for commissions.</p></article></main>', 'success'],
];
for (const [name, markup, expected] of cases) test(name, async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx, { platform: 'd', accountUid: 'db-3' });
  const path = '/users/123';
  fx.db.prepare('UPDATE account SET binding_evidence=? WHERE id=?').run(
    JSON.stringify([{ kind: 'homepage_link', url: fx.platform.baseUrl + path }]), acc.accountId,
  );
  let now = fx.START_MS;
  const service = createAccountHealthServices({
    db: fx.db, baseUrl: fx.platform.baseUrl, clock: () => now, publish() {},
    accountOf: (id) => fx.identityRepo.getAccount(id),
    identityAccounts: () => fx.identityRepo.listAllAccounts(),
    homepageOf: (account) => verifiedHomepageUrl(account, fx.platform.baseUrl),
  });
  const result = await call(fx.api, '/api/accounts/' + acc.accountId + '/action', {
    method: 'POST', body: { action: 'disable' },
  });
  assert.equal(result.status, 200);
  fx.platform.set(path, {
    status: 200,
    body: '<!doctype html><html><head><title>db-3 - Danbooru</title></head><body>'
      + markup + '</body></html>',
  });
  now += 30 * DAY_MS;
  const [trace] = await service.runDueProbes();
  assert.equal(fx.platform.requests.at(-1)?.path, path);
  const current = service.repo.getRecord(acc.accountId);
  console.log(name, trace.verdict, current.state, current.plan.nextDueAt);
  assert.equal(trace.verdict, expected);
  assert.equal(current.state, expected === 'success' ? 'active' : 'disabled');
  assert.equal(current.plan.nextDueAt === 0, expected === 'success');
});
'@ | node --input-type=module -
```

## 结构、直接消费方与账目

- **原重复词法已关闭。** `page-identity.js:109–131` 的 `nextToken` 唯一处理注释、声明和通用标签起点。惰性/外来配平和正常文档扫描分别在 `:153,229` 消费记号，原两套类别决策已归一。
- **原重复校验及不可达分支已关闭。** `contentEnd` 仅由 `:167–168,246–247` 调用，均先筛原始文本和需跳过的元素。`:177–181` 根据原始文本、外来自闭合、其余需配平内容分发，旧的重复 `SKIPPED_ELEMENTS.has` 和兜底已经删除，三种路径均有实际输入。
- **P 站自闭合 SVG 无回归。** 独立调用 `confirmHomepageIdentity` 并注入本地 P 站 UID 18026 回执，无 SVG、显式闭合 SVG、自闭合 SVG 三例均为 `urlConfirmed=true`，各调用一次 `/ajax/user/18026?full=1`。未闭合 SVG 里的证据得到 `urlConfirmed=false`，调用 0 次。独立检查 4/4，仓内 `946⑤ 自闭合 SVG 不得吞掉其后的真实 preload-data` 也通过。
- `contract-snapshot-rem-r8.json` 含 520 个模块和 31 个状态持有者。实际导出仍为 `isNormalHomepage` 与 `confirmHomepageIdentity`，唯一生产调用方为 `probe-verdict.js:8,87,98`。移除主页身份核实这一职责，两条调用都失去页面证据。模块消费公开的 `pixivUserVerdict` 及注入的取证函数。本轮没有新增导出、继承或模块级可变状态。既有 `review-revision` 的登记与状态读写接口相符。
- 核对 `rows-update-r8.json` 的 seq 148、156、158（G-CAND-155、163、165）。`fill.json`、`rule-table.md`、验收矩阵对照实现位置、验收计划、实际证据和状态，三处各 3/3 一致。原件 536 行的前六列逐行一致，工作矩阵共 555 行，B03 表 196 行。本轮更新的 `page-identity.js` 锚点与新增用例可定位。seq 148 沿用 r8 已记录的行号偏移，`probeTarget` 在 `profile.js:27–30`，启动调用在 `startup-jobs.js:42`。F-12 行为缺口仍在。

## 门禁

| 项目 | 独立实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 以 Git 钩子后缀核 `>20000 B` | `CODE_COUNT=0`，最大代码文件 `tests/integration/waterfall/view.test.js` 为 19926 B |
| B03 与账号健康单元、集成及 946⑤、835、831 直接消费方 | 80 个文件，`tests 398 / pass 398 / fail 0 / skipped 0`，退出 0 |

首轮命令在会话切换后无法取得末尾汇总。本节数据来自同一候选的完整复跑，Node v24.21.0、rg 15.2.0，测试进程内移除 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY。原命令 node --test --test-concurrency=1 未传跳过参数。

JXL 恢复模式用例再次停在 tests/integration/image/80-desktop-entry-jxl.test.mjs:114–120 的清理钩子。另起短期子进程验证 taskkill /T /F，实际退出 1 并输出「错误: 拒绝访问」。本轮复跑监测已核实 JXL worker、其 npm 派生的回环测试子服务及 /api/health 返回 db_corrupt，仅结束该临时子服务。测试继续并输出「✔ 80 npm start 在解码器缺失时仍能进入数据库恢复模式 (42564.2951ms)」。

端口池用例报告固定端口 7911–7918 均被占用，自持监听为 0，执行用例内置的退化断言。唯一跳过项为「r5 B1 监听不过」，原因同为候选端口全部被占用。

全仓退出 0，实得 tests 3257 / pass 3256 / fail 0 / cancelled 0 / skipped 1，耗时 804657.7211 ms。复跑结束后重算候选指纹，与开审一致，Git HEAD 未变。

## 判定

r8 的两个具体现象、重复词法处理与不可达分支已关闭，P 站自闭合 SVG 验证通过。F-12 仍阻断。紧凑的拒绝访问页使账号误恢复，两个正常资料页又被判为不确定而继续停用。功能完整未通过，结论为 FAIL。仅写入本报告，未提交。

CLOSING32_AUDIT_R9: FAIL
