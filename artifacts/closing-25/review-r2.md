# CLOSING-25 独立二审 r2

B02，seq 1098。基线为 `artifacts/closing-25/review.md`，对照整改记录 `artifacts/closing-25/rem-r1.md`、本轮改动及直接消费方。

当前 HEAD 为 `8747cd0988f2f21da26a1eb73dd2c36ff7c968d5`。取证覆盖工作树中的 19 个变更或未跟踪的 `src/`、`tests/` 文件。按相对路径排序，以 `SHA-256␠␠路径` 行的 UTF-8 文本计算候选指纹 `9fca55e477a52bc9199c521f7b79003f6070e4e48d57e57eb2b7a6091b46c0a7`。`node tools/check-dispatch.mjs artifacts/closing-25/dispatch-review-r2.md` 退出 0，11 行匹配。

`ledger/BATCH_PLAN.csv:1099` 将 seq 1098 归为 `S08-3/Pixiv`。本轮跨站义务来自 `artifacts/closing-25/dispatch-exec.md:21` 的用户裁定。原账的 Pixiv 登录与端口凭据证据按回归范围核验。

## F-01 至 F-04

| 编号 | 判定 | 独立运行证据与落点 |
| --- | --- | --- |
| F-01 | 闭合 | D 和 Y 分别首轮返回 503。两个站点均各跑同 UID 与冲突 UID 两种情形。在 `wait` 回调实测 P 绑定为空，候选只有 610。恢复后均实际读取 PID 62。同 UID 时绑定 `610/auto`，冲突时绑定为空且保留 610、611。`startup-discovery.js:110–130` 将未完成回链传入仲裁，`:177–182` 安排重试。对应定向用例见 `1098-cross-source-discovery.test.mjs:120`。 |
| F-02 | 闭合 | Y 71 和 D 81 使用同一图片并回链 61，D 82 使用另一图片。D 82 回链 62 时仅请求 PID 61、62，自动绑定 610。D 82 仍回链 61 时仅请求 PID 61，610 保持待确认。`cross-source-evidence.js:97–118` 按本地内容指纹和目标 PID 归并，两方向共用同一计数。对应定向用例见 `1098-cross-source-discovery.test.mjs:137`。 |
| F-03 | 闭合 | 另用 PNG 本地图及无损 WebP 候选。两对文件 MD5 均不同，独立解码并补齐 Alpha 后的像素比较为 `[true,true]`，候选图均经 HTTP 读取，Y 710 自动绑定。将第二张替换为异图，像素比较为 `[true,false]`，仅保留 Y 710 待确认。`cross-source-evidence.js:37–54` 比较解码后的宽、高与像素。对应定向用例见 `1098-cross-source-discovery.test.mjs:151`。 |
| F-04 | 原短链入口已接通，终点验证仍阻断 | `/i/<PID>` 实际经回环 HTTP 302 到 200 作品页，同 PID 时再查两件 Pixiv 作品并自动绑定，跳到异 PID 时作品读取为 0。终点 404 且 PID 匹配时仍自动绑定，见下节。对应定向用例见 `1098-cross-source-discovery.test.mjs:182`。 |

以 Node `registerHooks` 仅在内存逐项撤除整改，运行匹配 `F-01`、`F-02`、`F-03`、`F-04` 的相应用例。四次退出码均为 1。F-01 再现 P 610 提前自动绑定，F-02 再现独立作品充足却无绑定，F-03 再现无损同图未绑定且候选图读取数为 0，F-04 再现匹配短链无绑定及跳转读取数为 0。实际工作树定向绿态见门禁表。

## 阻断项 · F-04 短链终点返回 404 仍计入自动绑定证据

**类别** `REVIEW.md §1.1`，链接核实义务失真，直接关联本轮新增的短链读取接线。R-10 补充（`artifacts/B12/rulings.md:238–278`）要求按可信跳转目标提取数字身份，跳转失败保留未知。`src/server/wiring/startup-identity.js:100–106` 已分类 HTTP 结果，但对外只返回 `finalUrl` 和 `retry`。404 产生 `retry=false`，`src/server/identity/cross-source-evidence.js:10–13` 仍按匹配的终点 PID 产出已核回链。随后 `:24–34` 查询 Pixiv Ajax 并记入两个证据组，`src/server/identity/startup-discovery.js:23–53` 即可确认 P 账号。P→Y 补源也直接消费同一结果，见 `cross-source-evidence.js:69–71`、`:81–88`。既有手动输入链 `src/server/identity/input-resolve.js:77–90` 对同一 404 终点返回 `uncertain`，在查询作品作者前结束。

独立探针共 11 项，10 通过、1 失败，退出码 1。失败输入为 Y 71、D 81 分别链接 `/i/61`、`/i/62`，两个短链由回环服务器实际返回 302，终点 `/artworks/61`、`/artworks/62` 均返回 404。Pixiv Ajax 夹具仍返回对应 PID 的 UID 610。期望 P 绑定为空，实际 SQLite 记录为 `[["610","auto"]]`。同一终点交给手动输入路径，结果为 `{"outcome":"uncertain","candidates":[]}`。

```text
status=404 final=/artworks/62, /artworks/61
works=/ajax/illust/62, /ajax/illust/61
startup.bound=[["610","auto"]] startup.pending=[]
manual={"outcome":"uncertain","candidates":[]}
```

该探针将短链与作品 API 转往回环服务，使用真实 HTTP、启动发现、绑定仲裁与临时库。复现命令附后。

## 本轮 Diff、直接消费方与五项判据

1. **功能完整**：F-01 至 F-03 有独立正反例。F-04 仍能将失败的终点当作可用于自动绑定的回链，阻断。
2. **模块化**：当前 `cross-source-evidence.js` 的两个导出只由 `startup-discovery.js:4` 消费，移除跨站取证时两项输出同时失效。启动发现的输出是身份仲裁与更新事件，移除启动发现时两者同时失效。`startup-identity.js` 负责该流程的传输与数据注入，域只调用已导出的接口或注入函数。两方向借助同一来源解析接口，`http-get.js` 的 GET 与表单 POST 仍为通用传输。未见新增 `extends` 或未登记模块级可变状态。`yandeLinks` 是单次发现的局部缓存，共享代理缓存保留 `http-get.js:25` 的 `@state-holder` 登记。尺寸门禁见下。
3. **禁止补丁套补丁**：F-01 至 F-03 分别回到现有仲裁、证据归并与同图核验落点。F-04 新接线绕开既有短链终点成功条件，具体相反行为见阻断项。
4. **禁止给不存在的东西加判定、校验**：`crossSourceBatch` 已收回模块私有。短链解析、图像读取和两方向回链导出都有生产调用方。未发现新增死公开面。零读者校验通过。
5. **修改空间**：PID 路径解析共用 `artworkFromUrl`，转载归并共用 `crossSourceBatch`，两者分别保持单一实现。短链终点可信条件在手动与启动路径中出现实测分歧，对应同一个 F-04 阻断。

生产启动入口 `src/server/main.js:427` 的定向集成用例通过。身份绑定与抓取入队、来源独立性、D 作品端点、杂图来源顺序与传输白名单均有本轮串测。登录账的四组集成用例另跑 17/17，通过凭据隔离、加密复用与启动恢复。

将 `tools/export-contract.mjs` 的输出重定向到内存后独立再生，得到 `modules=483 seq=274/1 missing=0 state=28`。1098 含跨站用例。新快照 SHA-256 为 `f250135285584a143218d6a2d02b888aa2153e0ada946f9f0713f41fac0e06f7`，盘上 `contract-snapshot.json` 仍为 r1 的 `b3e51fd3b0942453d3b8d79a94b4c83eebed33a8cd0a1ebab9dd865229915640`。审核按当前源码和再生快照核实，盘上快照滞后列观察。

`rem-r1.md` §0 的「旧候选不可加载」描述与本轮指定基线 `review.md` 的可运行实测及 r1 快照公开面冲突。当前候选与上述内存红态复跑确定了逐项落点，未将该描述用作基线证据。

## 门禁

| 检查 | 独立实测 |
| --- | --- |
| `node --test --test-concurrency=1` 全量 | 2754 tests / 2753 pass / 0 fail / 1 skipped，退出 0。跳过项为 r5 B1 的端口监听环境守卫（候选口被外部占用，夹具不可构造）。 |
| 六文件定向 `node --test --test-concurrency=1` | 43 tests / 43 pass / 0 fail / 0 skipped，退出 0。含跨站、来源独立、生产启动、D 作品端点、杂图来源顺序和出网白名单。 |
| seq 1098 登录四文件定向 `node --test --test-concurrency=1` | 17 tests / 17 pass / 0 fail / 0 skipped，退出 0。包括端口绑定、端口会话、D Cookie 导入、本地凭据启动恢复。 |
| 短链直接消费方四文件定向 `node --test --test-concurrency=1` | 22 tests / 22 pass / 0 fail / 0 skipped，退出 0。覆盖 seq 831、835、940 的终点可信、作品作者和回链归同。 |
| 单文件体积 | `src/`、`tests/` 按 pre-commit 后缀检查，`CODE_COUNT=0`。最大 `tests/integration/waterfall/view.test.js` 19,926 B，`src/server/main.js` 19,921 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，75 条，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1966`，零读者 0，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G，`zip_compared: true`，退出 0。 |


## 复跑命令

定向回归

```powershell
node --test --test-concurrency=1 tests/integration/identity/1098-cross-source-discovery.test.mjs tests/integration/identity/1098-startup-independent-platforms.test.mjs tests/integration/crawl/1098-catalog-start.test.mjs tests/integration/platform/danbooru-fetch-post.test.mjs tests/unit/misc-search/522-source-order.test.js tests/unit/platform/egress-whitelist.test.js
node --test --test-concurrency=1 tests/integration/platform/1098-account-port-binding.test.mjs tests/integration/platform/262-port-accounts.test.mjs tests/integration/platform/1098-danbooru-cookie-import.test.mjs tests/integration/platform/839-local-credential-key.test.mjs
node --test --test-concurrency=1 tests/integration/b12/835-short-link-work.test.mjs tests/integration/b12/835-homepage-work-endpoint.test.mjs tests/integration/b12/831-short-link-endpoint-trust.test.mjs tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs
```

在仓库根目录运行以下 PowerShell，复现 404 终点。实测 1 项、1 失败，退出码 1。

```powershell
@'
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { resolveIdentifyInput } from './src/server/identity/input-resolve.js';
import { httpGet } from './src/server/platform/http-get.js';
import { fixture } from './tests/integration/identity/_startup-source-discovery-fixture.mjs';
import { A, B } from './tests/integration/library/_fixture.js';
import { listenFree } from './tests/integration/_listen.js';

test('r2 F-04 rejects 404 short-link destinations', async (t) => {
  const pixiv = 'https://www.pixiv.net';
  const redirect = createServer((req, res) => {
    const pid = req.url.split('/').at(-1);
    if (req.url.startsWith('/i/')) res.writeHead(302, { location: '/artworks/' + pid });
    else res.writeHead(404);
    res.end();
  });
  const loopback = 'http://127.0.0.1:' + await listenFree(redirect);
  t.after(() => redirect.close());
  const responses = [];
  const fetchGet = async (url, options) => {
    const res = await httpGet(loopback + new URL(url).pathname, { ...options, egress: { kind: 'direct' } });
    const path = new URL(res.finalUrl).pathname;
    responses.push([res.status, path]);
    return { ...res, finalUrl: pixiv + path };
  };
  const f = await fixture(t, (url) => {
    if (url === '/posts/81.json') return [200, { id: 81, source: pixiv + '/i/62', tag_string_artist: 'd_artist' }];
    if (url.startsWith('/artists.json')) return [200, [{ id: 810, name: 'd_artist' }]];
    if (url.startsWith('/post.json')) {
      return [200, { posts: [{ id: 71, source: pixiv + '/i/61', tags: 'y_artist' }], tags: { y_artist: 'artist' } }];
    }
    if (url.startsWith('/artist.json')) return [200, [{ id: 710, name: 'y_artist' }]];
    if (url.startsWith('/ajax/illust/')) {
      const id = Number(url.split('/').at(-1));
      return [200, { error: false, body: { id, userId: 610, userName: 'fixture artist' } }];
    }
    return [404, {}];
  }, { fetchGet });
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'D_81 artist.jpg': B } });
  await f.run();
  const bound = f.repo.listAccounts(artist)
    .filter((row) => row.platform === 'P').map((row) => [row.accountUid, row.binding_origin]);
  const manual = await resolveIdentifyInput({ url: pixiv + '/i/61' }, {
    fetchGet, clientFor: () => assert.fail('manual path must reject the failed terminal page'),
  });
  const works = f.requests.filter((url) => url.startsWith('/ajax/illust/'));
  t.diagnostic(JSON.stringify({ responses, works, bound, manual }));
  assert.equal(manual.outcome, 'uncertain');
  assert.deepEqual(bound, []);
});
'@ | node --input-type=module
```

全量串测结束后复核 HEAD 与候选指纹，均与审核开始时一致。用例与探针使用回环站点和临时库，真实平台、账号和生产环境均未参与。

F-01、F-02、F-03 闭合。F-04 的正常跳转和异 PID 拒绝已取证，404 终点仍能触发自动绑定，阻断本轮。

CLOSING25_AUDIT_R2: FAIL
