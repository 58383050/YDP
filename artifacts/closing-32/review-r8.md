# CLOSING-32 独立审核 r8

## 候选与范围

`BATCH=B03`，`SEQ=25`。同席位增量基线为 `artifacts/closing-32/review-r7.md`，候选为 `rem-r7.md` 对应工作树。Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。候选报告 SHA-256 为 `1c4906efaaa96ebff06720db924a1bbd1c9127e360b6ad5d761ddc88228a2b96`。对 `src/`、`tests/` 及三份账目共 1787 个路径按路径排序后，以「文件 SHA-256、两个空格、路径、LF」逐行计算清单的 SHA-256，得 `ef5e3b8112e3ffaec7574b4178b93c9644ea24e1eb4d3cdf55d8868f290c8e6a`。

## F-12 仍阻断

**问题类别**为保存主页的身份与页面正常性证据失真（`REVIEW.md` §1.1）。G-CAND-155、162–165 要求可信核实为同一账号的正常主页，明确排除错误页，证据不足须保持不确定。依据为需求包 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983,1025–1043`。已保存 URL 与 HTTP 200 是本轮所有 D 站用例的共同条件。

对每种页面独立起回环 HTTP 夹具和临时库。D 站账号 `db-3` 保存并绑定到 `/users/123`，真实 HTTP 停用接口返回 200。推进时钟 30 天并调用 `runDueProbes()`，实际请求命中该保存主页。页面的 `<title>` 均为 `db-3 - Danbooru`。

| 探活响应正文 | 真实状态转移 |
| --- | --- |
| r7 隐藏账号标题在可见维护标题之前 | `uncertain`，`disabled`，`nextDueAt=1703196800000` |
| r7 嵌套模板内账号标题在可见维护标题之前 | `uncertain`，`disabled`，`nextDueAt=1703196800000` |
| r7 旧隐藏标题之后是正常可见账号标题 | `success`，`active`，`nextDueAt=0` |
| r7 保留可见账号名的页眉，主体明确报告资料加载失败及服务暂不可用 | **`success`，`active`，`nextDueAt=0`**，应保持停用与复检 |
| r8 同源反例，维护页可见一级标题的子元素 `<span hidden>` 残留账号名，用户所见标题为 `Scheduled maintenance` | **`success`，`active`，`nextDueAt=0`**，应保持停用与复检 |
| 正常可见标题对照 | `success`，`active`，`nextDueAt=0` |

`rem-r7.md:51,86` 将 r7 的实际错误页反例归为账号标题位于 `template` 内。r7 已给出账号标题确实可见、主体报加载失败的独立用例。本轮复跑保留了这两个条件。`src/server/account-health/page-identity.js:319–326` 在正文有 `body`、无密码输入框时，只以两个标题的账号名前缀放行。共同布局可以同时提供两个标题，无法证明资料页面本身正常。候选中新增可见性栈还在 `:195–199,221,267–268` 把隐藏子元素内的文本附加给可见祖先记录。`:325–326` 只检查一级标题元素本身的可见性，因而把隐藏后代的账号名当作可见身份证据。

两例都沿 `src/server/account-health/probe-verdict.js:94–105` 返回 `same_account_homepage`，由 `src/server/account-health/probe-runner.js:57–71,204–209` 应用成功决策并停止停用复检。规则已给出证据不足时保持不确定的状态。平台细则仍待裁定、禁止额外平台访问，都不改变这两个已观察错误页的预期结果。F-12 延续 `REVIEW.md` §4.1 熔断。

### 阻断复跑

从仓库根目录运行下列 PowerShell 命令。两个断言分别验证 r7 的可见页眉错误页和 r8 可见性栈的同源反例，均使用现有测试夹具。

```powershell
@'
import test from 'node:test';
import assert from 'node:assert/strict';
import { m3Fixture, seedAccount, call } from './tests/integration/account-health/_fixture.js';
import { createAccountHealthServices } from './src/server/account-health/routes.js';
import { verifiedHomepageUrl } from './src/server/identity/account-homepage.js';
import { DAY_MS } from './src/server/account-health/probe-plan.js';

const headings = {
  visibleIdentity: '<header><h1>db-3</h1></header>',
  hiddenDescendant: '<h1><span hidden>db-3 - </span>Scheduled maintenance</h1>',
};
for (const [name, heading] of Object.entries(headings)) test(name, async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx, { platform: 'd', accountUid: 'db-3' });
  const path = '/users/123';
  fx.db.prepare('UPDATE account SET binding_evidence=? WHERE id=?').run(
    JSON.stringify([{ kind: 'homepage_link', url: fx.platform.baseUrl + path }]),
    acc.accountId,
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
      + heading + '<main>The profile could not be loaded. The service is temporarily unavailable.</main>'
      + '</body></html>',
  });
  now += 30 * DAY_MS;
  const [trace] = await service.runDueProbes();
  assert.equal(fx.platform.requests.at(-1)?.path, path);
  const current = service.repo.getRecord(acc.accountId);
  console.log(name, trace.verdict, current.state, current.plan.nextDueAt);
  assert.equal(trace.verdict, 'uncertain');
  assert.equal(current.state, 'disabled');
  assert.notEqual(current.plan.nextDueAt, 0);
});
'@ | node --input-type=module -
```

独立执行以上代码，退出 1。实际输出为 `visibleIdentity success active 0`、`hiddenDescendant success active 0`，两条断言均为 `actual: 'success'`、`expected: 'uncertain'`。

## P 站自闭合 SVG 回归已关闭

`src/server/account-health/page-identity.js:48–50,169–172,259–261` 识别外来元素自闭合并继续扫描其后的真实 HTML 证据。独立从 `confirmHomepageIdentity()` 注入 UID `18026` 的二次查询回执。无 SVG、显式闭合 SVG、自闭合 `<svg viewBox="0 0 1 1"/>` 三个用例均得 `urlConfirmed=true`，各查询一次 `/ajax/user/18026?full=1`。未闭合 `<svg>` 内的伪证据仍为 `urlConfirmed=false`，查询 0 次。仓内 `946⑤ 自闭合 SVG 不得吞掉其后的真实 preload-data` 也通过，覆盖归档复查恢复 `restored=1` 的调用链。

## 账目与结构

- 按 `rows-update-r7.json` 核对 seq 148、156、158（G-CAND-155、163、165）。实现位置、验收计划、证据与状态逐字段对照 `fill.json`、`rule-table.md`、验收矩阵，三处各 3/3 一致。矩阵为 555 行，与原件 536 行的前六列逐行一致。本轮更新的 `page-identity.js` 锚点与新增用例均可定位。seq 148 从 `rows-update-r6.json` 沿用的两个行号有偏移，`probeTarget` 实际在 `profile.js:27–30`，启动调用在 `startup-jobs.js:42`。现有行为反例仍阻断对应义务完整性。
- `contract-snapshot-rem-r7.json` 有 520 个模块和 31 个状态持有者。核对 `page-identity.js` 的两个导出与唯一生产消费方 `probe-verdict.js:8,87,98`，以及导入的 `pixivUserVerdict` 公开函数。模块输出共同服务账号主页身份确证，移除该问题时，两条生产调用都失去正文证据。本轮无新增导出、继承或模块级可变状态。`review-revision` 的既有登记对应同一文件的计数器和订阅集合，经 `store.js:258` 转导两个操作。
- 页面证据的生产入口集中在现有模块，新增内部函数均有实际调用方。同一套 HTML 注释、声明、标签起点处理在 `page-identity.js:127–158` 与 `:222–250` 重复，调整这些词法规则需同时改两处。
- `contentEnd()` 的唯一两个调用点 `page-identity.js:163,259–260` 都以「原始文本元素或应跳过的元素」为调用前置条件。原始文本在 `:170` 已返回，其余调用均符合 `:172` 或此前的外来元素自闭合分支。因此 `:173` 的兜底不可达，`:172` 重复核验调用面已保证的条件。该支路由本轮配平改造引入，属最高要求第 4 项。

## 门禁

| 验证 | 独立实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，196 条，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 以 Git 钩子的代码后缀检查 `>20000 B` | `CODE_COUNT=0`，最大代码文件 `tests/integration/waterfall/view.test.js` 为 19926 B |
| 本轮三个用例文件串行 | `tests 31 / pass 31 / fail 0 / skipped 0`，退出 0 |
| B03 与账号健康单元、集成，及 946⑤ 词法和生产 `baseUrl`、835 主页证据、831 旧式主页校验 | 80 个文件，`tests 390 / pass 390 / fail 0 / skipped 0`，退出 0 |

全仓原命令 `node --test --test-concurrency=1` 使用 Node v24.21.0、`rg` 15.2.0，在测试进程内移除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。JXL 用例停在 `tests/integration/image/80-desktop-entry-jxl.test.mjs:114–120` 的清理钩子。用本轮另起的短期子进程实测 `taskkill /T /F` 退出 1，输出「错误: 拒绝访问」。确认 JXL worker 的 `npm start --silent` 子进程链、回环监听和 `/api/health` 返回 `db_corrupt` 后，仅对该临时测试子服务执行 `Stop-Process`。原命令随后输出 `✔ 80 npm start 在解码器缺失时仍能进入数据库恢复模式 (41324.0525ms)` 并继续。

端口池用例报告本机固定端口 7911–7918 已被占用，自持监听为 0。依用例内置分支执行退化断言，本次全仓运行对这些场景的证据限于退化路径。输出位置为 `tests/integration/platform/port-pool.test.js:109` 与 `tests/integration/platform/port-qualification.test.js:136,170`。唯一跳过项为 `r5 B1 监听不过`，用例报告全部候选端口被占用。

全仓原命令完成并退出 0。实得 `tests 3249 / pass 3248 / fail 0 / cancelled 0 / skipped 1`，耗时 783061.2574 ms。未传入用例跳过参数。运行结束复算候选指纹与开审一致，Git HEAD 仍为开审版本。

## 判定

P 站自闭合 SVG 回归已关闭。F-12 仍阻断。两个实际错误页被判为恢复并清除后续复检，功能完整未通过。本轮改造还引入一条不可达分支及重复的词法处理。五项判据须同时成立，结论为 FAIL。唯一交付写入为本报告。

CLOSING32_AUDIT_R8: FAIL
