SECOND_REVIEW_FULL: FAIL/1

# CLOSING-28 独立二审 r6

B02 · seq 1098。基线为 `artifacts/closing-28/review-r5.md`。复核 R5-01、`rem-r7.md`、与 r5 的候选差异及其直接消费方。

## 候选与差异

`HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670`。相对 HEAD 的 `src/`、`tests/` 改动与新增文件共 19 件。按 r5 同一口径对路径做字典序排序，计算「文件 SHA-256 空格 路径」逐行拼接后的 SHA-256，得 `9d926215a1b2bf16a806221bf4e58633183d36ae139d4932707d7fa9e6f442ce`。仅替换下列两件的哈希即可复原 r5 清单哈希 `8d48b4369ce5ad84d5b853eabefd5b5099b8d60e32b72b83812fa80b56f6a4f1`。

| 文件 | r5 SHA-256 前缀 | r6 SHA-256 前缀 | 候选差异 |
| --- | --- | --- | --- |
| `src/server/identity/startup-discovery.js` | `902637a0b7e4` | `2668632a1c90` | `:24–34` 新增私有证据提升与历史合并。 `:100–103` 改用该函数。 |
| `tests/integration/identity/1098-c28-local-work-promotion.test.mjs` | `2ef725564c26` | `546eec2877a4` | `:3` 新增夹具 B 的导入。 `:74–136` 追加 R5-01 用例。 |

将上述两件的局部差异在内存中还原，两者分别命中 r5 文件的完整 SHA-256。

## R5-01 与直接消费方

使用 Node `v24.21.0`、临时 SQLite 图库及环回 HTTP 取证。

- `node --test --test-concurrency=1 --test-reporter=tap tests/integration/identity/1098-c28-local-work-promotion.test.mjs` 通过 2 项，失败 0，退出 0。原场景中 Y/71→P/61 从旧候选提升为一条 `local_work_author`，Y/72→P/62 也有一条已核实证据。画师确认，进入抓取集合并登记一个 `full_history` 任务。
- 在进程内还原并校验 r5 产品模块 SHA-256 为 `902637a0b7e4cc39e58a7358bd3975d759619d3e6303d2f15fb7cb732ec1fb5f`。同一用例文件通过 1 项，失败 1 项，退出 1。新增 R5-01 用例在 `:121` 捕获 r5 对 Y/71→P/61 同时写入 `local_work_author` 、`local_work_candidate`。
- C28-10 通过。主页证据仍可创建绑定，未在本轮重新核实的 Y/71 保留 `local_work_candidate` 等级，画师维持 `pending_identity`，抓取范围及任务均为空（测试文件 `:53–71`）。

### R6-01 · 不同本地作品回链共用目标 URL 时，重新核实的证据丢失

**阻断。** 类别为本轮差异引入的绑定证据丢失，属于 `REVIEW.md` §1.1、§1.5，R5-01 的唯一已核实证据义务仍有缺口。

第一轮 Y/72→P/61 是 P/610 的唯一候选证据。第二轮 Y/71、Y/72 都回链 P/61，Y/73 回链 P/62。两个不同 Pixiv 作品均由环回站返回作者 610，触发真实的自动绑定与全量历史任务。两个本地作品共享 Pixiv URL 是现有用例覆盖的输入形态，见 `1098-cross-source-discovery.test.mjs:78–95`。第二个独立目标 P/62 使本场景达到现有仲裁门槛（`cross-source-evidence.js:97–119`）。

`startup-discovery.js:26–33` 按 `source/workId/url` 判定 Y/72 已提升，删除其历史候选。紧接着 `binding.js:179–187` 按 `kind/url` 合并，本轮提升的 Y/72 与先出现的 Y/71 撞键。最终 `:103–105` 经 `binding.js:204–212,162` 与 `repository.js:173–183` 写入的数组里，Y/72→P/61 是零条。绑定证据的仓储读路径 `repository.js:23–24,196–197` 实测读出相同数组。冲突证据投影 `conflicts.js:13–19` 直接消费该数组。

| 候选 | 绑定证据中 Y/72→P/61 的实际表示 | 探针结果 |
| --- | --- | --- |
| 经 SHA-256 核验的 r5 模块 | 一条 `local_work_candidate` | 基线断言通过，退出 0 |
| r6 当前模块 | `[]`。账户只保留 Y/71→P/61、Y/73→P/62 各一条 `local_work_author` | 唯一已核实证据断言失败，退出 1 |

Y/72 的旧观察仍在已确认的候选行中。此回归发生在 `account.binding_evidence` 的实际落库与读取路径上。

同一机制也在跨站样本中复现。第一轮仅 Y/71→P/61 留候选。第二轮为 D/81→P/61、Y/71→P/61、Y/72→P/62。r5 保留一条 Y/71→P/61 候选，r6 的绑定记录仅有 D/81→P/61、Y/72→P/62 两条已核实回链。两组均登记一个 `full_history` 任务。

#### 复现命令

在仓库根目录执行。当前候选运行后，用 `$env:C28_BASELINE = 'r5'` 重跑可核验基线输出。对照只在 Node 进程内加载源码。

```powershell
@'
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
const target = new URL('./src/server/identity/startup-discovery.js', import.meta.url);
if (process.env.C28_BASELINE === 'r5') {
  const current = readFileSync(target, 'utf8');
  const eol = '\n';
  const oldBlock = [
    '      // Only this round\'s candidate marker becomes verified: the arbitration resolved the',
    '      // owner from this round\'s samples. Historical pending evidence is merged afterwards',
    '      // unchanged, so a local work no longer verified this round stays a candidate.',
    '      const evidence = mergeEvidence(',
    '        only.evidence.map((item) => item.kind === LOCAL_WORK_EVIDENCE.candidate',
    '          ? { ...item, kind: LOCAL_WORK_EVIDENCE.verified } : item),',
    '        pending?.evidence ?? [],',
    '      );',
  ].join(eol);
  const r5 = current
    .replace(/\/\/ [^\r\n]* local_work_author [^\r\n]*\r?\n\/\/ local_work_candidate[^\r\n]*\r?\nfunction promoteEvidence[\s\S]+?\r?\n}\r?\n\r?\n/, '')
    .replace(/      \/\/ Only this round's candidate marker[\s\S]+?const evidence = promoteEvidence\(only\.evidence, pending\?\.evidence \?\? \[\]\);/, oldBlock);
  const hash = createHash('sha256').update(r5).digest('hex');
  assert.equal(hash, '902637a0b7e4cc39e58a7358bd3975d759619d3e6303d2f15fb7cb732ec1fb5f');
  console.log('R5_SOURCE_SHA=' + hash);
  registerHooks({ load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    return url === target.href ? { ...result, source: r5 } : result;
  } });
}
import test from 'node:test';
const { A, B, C } = await import('./tests/integration/library/_fixture.js');
const { fixture } = await import('./tests/integration/identity/_startup-source-discovery-fixture.mjs');
test('R6 distinct local backlinks sharing a Pixiv URL keep their evidence', async (t) => {
  let round = 1;
  const f = await fixture(t, (raw) => {
    const { pathname, searchParams } = new URL(raw, 'http://localhost');
    if (pathname === '/post.json') {
      const id = Number(searchParams.get('tags').slice(3));
      const pid = ({ 71: round === 2 && 61, 72: 61, 73: round === 2 && 62 })[id];
      const tags = { y_artist: 'artist', y_alias: 'artist' };
      return [200, { posts: [{ id, tags, ...(pid ? { source: 'https://www.pixiv.net/artworks/' + pid } : {}) }], tags }];
    }
    if (pathname === '/artist.json') return [200, [{ id: 710, name: searchParams.get('name'), urls: [] }]];
    if (pathname.startsWith('/ajax/illust/')) {
      return [200, { error: false, body: { id: Number(pathname.split('/').at(-1)), userId: 610, userName: 'p_artist' } }];
    }
    throw new Error(raw);
  });
  const { artist } = await f.seed({ artist: {
    'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B, 'yande.re 73 artist.jpg': C,
  } });
  await f.run();
  const prior = f.repo.listArtistCandidates(artist).find(({ platform }) => platform === 'P');
  const summarize = (items) => items.map(({ kind, source, workId, url }) => [kind, source, workId, url.replace(f.origin, '')]);
  assert.equal(prior.status, 'pending');
  assert.deepEqual(summarize(prior.evidence), [['local_work_candidate', 'Y', '72', '/artworks/61']]);
  const start = f.requests.length;
  round = 2;
  f.startup.register();
  await f.run();
  await Promise.all(f.wakeups);
  const bound = f.repo.listAccounts(artist).find(({ platform }) => platform === 'P');
  const row = f.db.prepare('SELECT binding_evidence FROM account WHERE id = ?').get(bound.id);
  const after = summarize(JSON.parse(row.binding_evidence));
  assert.deepEqual(after, summarize(bound.bindingEvidence));
  assert.equal(bound.account_uid, '610');
  const confirmedCandidate = f.repo.getCandidate(prior.id);
  assert.equal(confirmedCandidate.status, 'confirmed');
  assert.deepEqual(summarize(confirmedCandidate.evidence), summarize(prior.evidence));
  const requests = f.requests.slice(start).filter((path) => path.startsWith('/ajax/illust/'));
  assert.deepEqual([...new Set(requests)].sort(), ['/ajax/illust/61', '/ajax/illust/62']);
  assert.equal(f.repo.getArtist(artist).status, 'confirmed');
  const local = after.filter(([, source, workId, url]) => source === 'Y' && workId === '72' && url === '/artworks/61');
  const tasks = f.crawl.listAllTasks().map(({ scope }) => scope);
  assert.deepEqual(tasks, ['full_history']);
  console.log(JSON.stringify({ prior: summarize(prior.evidence), after, requests, tasks }));
  const kind = process.env.C28_BASELINE === 'r5' ? 'local_work_candidate' : 'local_work_author';
  assert.deepEqual(local, [[kind, 'Y', '72', '/artworks/61']]);
});
'@ | node --input-type=module --test-reporter=tap
```

## 最高要求五项

1. **功能完整 · 失败。** R5-01 常规路径和 C28-10 通过。R6-01 已核实回链在绑定数组缺失，违反 R5-01 的唯一已核实记录要求。核对规则原件 `GM_F01.json:1` 的 GM-003、GM-073，以及 `S_CURRENT.json:1` 的 S08-3/Pixiv。seq 1098 原登录义务由定向平台回归覆盖。
2. **模块化 · 通过。** `startup-discovery.js:314` 的导出由 `wiring/startup-identity.js:4,179` 消费。移除启动身份发现，同一仲裁的证据整理随之失去用途。新增函数是私有纯函数，沿用现有绑定函数签名与仓储契约。实际差异无新 import 边、导出、`extends` 或模块级可变状态。两件差异文件为 16,954 B、5,620 B。身份用例可独立于 UI 运行。
3. **禁止补丁套补丁 · 通过。** 自动绑定仍统一通过 `autoAssociate → writeBinding → addAccount`，提升逻辑位于既有身份仲裁。证据在同一次绑定事务写入。
4. **禁止给不存在的东西加判定、校验 · 通过。** 候选种类与回链标识过滤均作用于真实待审数据。无新增公开面或备用写入路径。
5. **修改空间 · 失败。** 同一回链的身份在相邻处理步骤用 `source/workId/url` 与 `kind/url` 两套口径表示。R6-01 实证删除历史条目时匹配到的是 Y/72，合并保留的已核实条目却属于 Y/71。

## 独立门禁

| 门禁 | 独立输出 |
| --- | --- |
| r5 同口径定向 `node --test --test-concurrency=1 --test-reporter=tap` | `tests=339 pass=339 fail=0 cancelled=0 skipped=0 duration_ms=131478.6844`，退出 0。包含 C28-07 至 C28-10、R5-01 常规回归及 seq 1098 平台测试。 |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2808 pass=2807 fail=0 cancelled=0 skipped=1 duration_ms=780153.8658`，退出 0。跳过 `tests/unit/platform/port-qualification.test.js:204–208` 的 B1 监听失败用例，候选端口被占用。 |
| `src/`、`tests/` 按 pre-commit 的代码后缀检查 `Length -gt 20000` | `CODE_TOTAL=1441 CODE_COUNT=0`。最大 `tests/integration/waterfall/view.test.js`，19,926 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，75 行，退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true`，退出 0 |
| `git diff --check -- src tests` | 退出 0 |
| `node tools/check-dispatch.mjs artifacts/closing-28/dispatch-review-r6.md` | `OK`，11 行，退出 0 |
| `node tools/export-contract.mjs --seqs 1098`，进程内截获输出 | `modules=486 seq=274/1 missing=0 state=28`，seq 1098 有 29 件测试文件。对比 r5 快照只有 `startup-discovery.js` 的字节数变化，导出、import 和状态登记相同。 |

定向复跑命令与 r5 一致。

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

## 结论

R5-01 的原复现场景通过。R6-01 在同一绑定写入路径实测丢失重新核实的作品回链，违反最高要求第 1、5 项，阻断通过。定向和全量门禁、体积检查、四支校验器、需求包核查均通过。复测结束后，19 件源码和测试候选的 SHA-256 清单指纹与审核开始时一致。

CLOSING28_AUDIT_R6: FAIL
