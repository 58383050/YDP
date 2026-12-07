SECOND_REVIEW_FULL: FAIL/1

# CLOSING-28 独立二审 r5

B02 · seq 1098。以 `artifacts/closing-28/review-r4.md` 为基线，复核 R4-01、`rem-r6.md` 的整改差异及直接消费方。

## 候选与差异

`HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670`。按 r4 的口径，取 `src/`、`tests/` 相对 HEAD 的改动和新增文件，按路径排序，将「文件 SHA-256 空格 路径」以 LF 连接后计算 SHA-256。r4 清单为 18 件、`de834c37d290712cee58f2a6e1311e0b71023128e6c27984f134298ac25b76a8`，本轮为 19 件、`8d48b4369ce5ad84d5b853eabefd5b5099b8d60e32b72b83812fa80b56f6a4f1`。

对照 `review-r4.err.log:2072–2090` 逐文件核对，只有 `src/server/identity/startup-discovery.js` 变更（`0fcdd8a0…` → `902637a0…`），新增 `tests/integration/identity/1098-c28-local-work-promotion.test.mjs`（`2ef72556…`）。产品差异集中在 `startup-discovery.js:88–95`。在进程内把该块还原为 r4 内容后，整个模块的 SHA-256 与 r4 逐文件清单一致。

## R4-01 与直接消费方

`startup-discovery.js:31–42` 为本轮样本产生证据，`:68–75` 核验样本与目标归属，`:91–95` 先转换本轮仲裁结果，再经 `mergeEvidence` 合入同账号旧 `pending` 证据。`binding.js:204–212` 仍以已核实的主页证据创建绑定。`binding.js:105,162–171,41–46` 用 `local_work_author` 决定自动绑定能否确认待识别画师并登记启动抓取，后续由 `fetch-scope.js:4–6` 和 `crawl/startup.js:10–16,30–33` 消费。本轮改动满足 GM-003 的强证据关联条件，保留 GM-073 的待识别与启动抓取边界。

以临时图库、SQLite 和环回 HTTP 独立复测，Node `v24.21.0`。

| 验证 | 实际结果 |
| --- | --- |
| C28-10（`1098-c28-local-work-promotion.test.mjs:9–72`）加载经哈希核验的 r4 模块 | 1 fail，退出 1。`:56` 期望 `homepage_link, local_work_candidate`，实际为 `homepage_link, local_work_author`。用 `node:module` 的 `registerHooks` 只在该进程替换模块源码。 |
| 将 `review-r4.md`「复现命令」的原探针经标准输入运行在当前候选 | 1 pass，退出 0。P/610 建立绑定，旧 `Y/71` 证据仍为 `local_work_candidate`，候选行转 `confirmed`，画师仍为 `pending_identity`，`inFetchScope=false`、`fetched=[]`、`tasks=[]`。第二轮核验 `/ajax/user/610?full=1`，无 `/ajax/illust/` 请求。 |

## R5-01 · 同一条已重新核实的作品回链以两个等级写入绑定

**阻断。** 类别为本轮差异导致的同一事实重复表示，违反最高要求第 5 项，属 `REVIEW.md` §1.3 的结构违规。`startup-discovery.js:91–95` 先将本轮 `local_work_candidate` 转为 `local_work_author`，再把旧候选合入。`binding.js:179–187` 以 `kind + url` 去重，所以同一账号、同一 `source/workId/url` 在两个等级下都会保留。`binding.js:162` 将该数组传给 `repository.js:173–183`，两条实际写入同一条 `account.binding_evidence`。`repository.js:23–24,196–197` 读出完整数组，`conflicts.js:13–19` 也直接使用该数组作为归属证据。

用两个本地 Y 作品复测。第一轮只有 Y/71 回链到 P/61，P/610 留待审。第二轮两条作品回链都经 Pixiv 核实，均指向 P/610。两组均确认画师并登记一个 `full_history` 任务。下面输出中的 URL 省略同一环回源站。

| 候选 | P/610 落库的本地作品证据 | 独立断言 |
| --- | --- | --- |
| r4 模块，SHA-256 已核对 | Y/71→P/61 与 Y/72→P/62 各一条 `local_work_author` | 1 pass，退出 0 |
| r5 当前候选 | 两条 `local_work_author`，Y/71→P/61 另有一条 `local_work_candidate` | 1 fail，退出 1 |

本轮重新核实的 Y/71 在同一绑定的证据数组出现两次，除 `kind` 外字段完全相同。该数组两个条目均作为绑定证据读出。旧待审行已经持久化了原观察。本轮未再核实的旧样本仍应保留原等级，见 R4-01 的独立复测。

进程内单点对照仅从待合入的旧证据中略过本轮已核实且 `source/workId/url` 全同的候选项。原 C28 仲裁用例、C28-10 与本节复现共 17 pass、0 fail，退出 0。Y/71 绑定证据只存一条 `local_work_author`，C28-10 仍保留本轮未复核的候选证据。对照在 Node 模块加载时作用于内存。

### 复现命令

在仓库根目录运行。失败断言读取 SQLite 绑定证据，预期 Y/71 只有一条 `local_work_author`，实得两条。

```powershell
@'
import assert from 'node:assert/strict';
import test from 'node:test';
const { A, B } = await import('./tests/integration/library/_fixture.js');
const { fixture } = await import('./tests/integration/identity/_startup-source-discovery-fixture.mjs');
test('a historical sample freshly rechecked alongside a second Pixiv backlink can confirm', async (t) => {
  let round = 1;
  const f = await fixture(t, (raw) => {
    const { pathname, searchParams } = new URL(raw, 'http://localhost');
    if (pathname === '/post.json') {
      const id = Number(searchParams.get('tags').slice(3));
      const tags = { y_artist: 'artist', y_alias: 'artist' };
      const pid = id === 71 ? 61 : round === 2 ? 62 : null;
      return [200, { posts: [{ id, tags, ...(pid ? { source: 'https://www.pixiv.net/artworks/' + pid } : {}) }], tags }];
    }
    if (pathname === '/artist.json') {
      return [200, [{ id: 710, name: searchParams.get('name'), urls: [] }]];
    }
    if (pathname === '/artist/show/710') return [200, '', { 'content-type': 'text/html' }];
    if (pathname.startsWith('/ajax/illust/')) {
      return [200, { error: false, body: { id: Number(pathname.split('/').at(-1)), userId: 610, userName: 'p_artist' } }];
    }
    throw new Error(raw);
  }, { artistLinks: true });
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  const prior = f.repo.listArtistCandidates(artist).find((row) => row.platform === 'P');
  assert.equal(prior.status, 'pending');
  assert.deepEqual(prior.evidence.map(({kind, source, workId}) => [kind, source, workId]), [['local_work_candidate', 'Y', '71']]);
  const startIndex = f.requests.length;
  round = 2;
  f.startup.register();
  await f.run();
  await Promise.all(f.wakeups);
  const p = f.repo.listAccounts(artist).find((row) => row.platform === 'P');
  const result = {
    prior: prior.evidence.map(({kind, source, workId}) => [kind, source, workId]),
    after: p.bindingEvidence.map(({kind, source, workId, url}) => [kind, source, workId, url.replace(f.origin, '')]),
    state: f.repo.getArtist(artist).status,
    inFetchScope: Boolean(f.repo.getFetchScope(artist)),
    fetched: f.fetched,
    tasks: f.crawl.listAllTasks().map(({scope, status}) => [scope, status]),
    pixivWorkReads: f.requests.slice(startIndex).filter(request => request.startsWith('/ajax/illust/')).sort(),
  };
  console.log(JSON.stringify(result));
  assert.deepEqual(result.after.filter(([kind]) => kind === 'local_work_author').map(([,source,id]) => [source,id]), [['Y','71'],['Y','72']]);
  assert.equal(result.state, 'confirmed');
  assert.equal(result.inFetchScope, true);
  assert.equal(f.repo.getCandidate(prior.id).status, 'confirmed');
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0][0], 'full_history');
  assert.deepEqual(result.pixivWorkReads, ['/ajax/illust/61','/ajax/illust/62']);
  assert.deepEqual(
    result.after.filter(([, source, id, url]) => source === 'Y' && id === '71' && url === '/artworks/61'),
    [['local_work_author', 'Y', '71', '/artworks/61']],
  );
});
'@ | node --input-type=module --test-reporter=tap
```

## 最高要求五项

1. **功能完整。** R4-01 原复现与 C28-10 均通过。C28-07 的同 UID 否认及人工解绑、C28-08 的旧外链合入、C28-09 的异 UID 否认均通过。重新核实两个本地作品时，确认画师和登记抓取仍可运行。seq 1098 定向涵盖启动发现、来源适配、Y 名批量改回及 Pixiv 会话和端口。
2. **模块化。** `startup-discovery.js:306` 的唯一导出由 `wiring/startup-identity.js:4,179–182` 装配。移走启动身份发现，`reconcileSource` 及这处证据整理随之失去用途。仲裁使用 `binding.js` 导出的函数与仓储契约，无新 import 边、导出、`extends` 或模块级可变状态。领域用例无 UI，改动模块 16,323 B。
3. **禁止补丁套补丁。** 作品回链与记录外链仍汇入 `reconcileSource`，同一个 `mergeEvidence` 负责合并，`autoAssociate → writeBinding` 是绑定写入路径。
4. **禁止多余判定与校验。** 本轮转换作用于当前样本产生的证据项，直接复用现有等级判断及同 UID 候选。差异未增加公开面、备用路径或新的判定分支。
5. **修改空间失败。** R5-01 实测同一作品归属事实以两种等级重复进入绑定记录。直接消费者收到两条，问题来自本轮调整后证据等级转换与去重键的组合。

## 独立门禁

| 门禁 | 独立输出 |
| --- | --- |
| r4 同口径定向 `node --test --test-concurrency=1 --test-reporter=tap` | `tests=338 pass=338 fail=0 cancelled=0 skipped=0 duration_ms=154891.5031`，退出 0 |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2807 pass=2806 fail=0 cancelled=0 skipped=1 duration_ms=798797.3473`，退出 0。`tests/unit/platform/port-qualification.test.js:204–208` 的 B1 监听失败用例因候选端口全部被占用而跳过。 |
| `src/`、`tests/` 按 pre-commit 后缀检查 `Length -gt 20000` | `CODE_COUNT=0`，1441 个代码文件，最大 `tests/integration/waterfall/view.test.js`（19,926 B） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，75 行，退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true`，退出 0 |
| `git diff --check -- src tests` | 退出 0 |
| `node tools/check-dispatch.mjs artifacts/closing-28/dispatch-review-r5.md` | `OK`，11 行 |
| `tools/export-contract.mjs --seqs 1098`，进程内截获快照 | `modules=486 seq=274/1 missing=0 state=28`，1098 对应 29 件测试文件。SHA-256 `a0cbd24341def29a882e81ca79467216e75c6f277cb6d73f24f132fc3d5923af`，与 `rem-r6-contract-snapshot.json` 逐字节一致。 |

定向复跑命令与 r4 一致。

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

## 结论

R4-01 已闭合。定向和全量 Node 门禁均为 0 fail，体积、四支校验器和需求包核查均通过。复测后重新计算 19 件候选文件的指纹，与审核开始时一致。R5-01 在本轮差异的实际写入路径复现，违反最高要求第 5 项，阻断通过。

CLOSING28_AUDIT_R5: FAIL
