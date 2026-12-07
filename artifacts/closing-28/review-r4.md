SECOND_REVIEW_FULL: FAIL/1

# CLOSING-28 独立二审 r4

B02 · seq 1098。基线为 `artifacts/closing-28/review-r3.md`。复核 `rem-r5.md` 所列整改、本轮差异与直接消费方。判据包括 `dispatch-exec.md:22–25`、`GENERAL_LOCKED.json` G09、`S_CURRENT.json` S03-2 与 S08-3/Pixiv、`GM_F01.json` GM-003/GM-073/GM-074，以及项目最高要求五项。

## 候选与差异

`HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670`。`src/`、`tests/` 相对 HEAD 的 18 个改动或新增文件，按路径排序后以 LF 连接「文件 SHA-256 空格 路径」。r3 指纹为 `a109f519fb5c06d386cfca040a53f7843711e6983724bf9db20ff9eb640734ea`，本轮指纹为 `de834c37d290712cee58f2a6e1311e0b71023128e6c27984f134298ac25b76a8`。

对照 `review-r3.err.log:3108–3126` 的 18 件逐文件清单，只有 `src/server/identity/startup-discovery.js` 和 `tests/integration/identity/1098-c28-link-arbitration.test.mjs` 的哈希变化。前者的整改差异来自 `rem-r5.err.log:2891–2923`，逆向应用到内存后 SHA-256 为 `13a04fa00fbff5d16715849e3ecfa647e5a7feffc81a2ba9bc8bb878ff5cd515`，与 r3 清单一致。后者从 C28-08 起新增两个用例，去掉新增段后 SHA-256 为 `e328ad7188bc0d6205f9f7be6175d80b676538e02e24b047d405385d710d9da5`，与 r3 一致。

## 上轮阻断

| 条目 | 本轮独立证据 |
| --- | --- |
| R3-01 · 旧候选外链合入绑定 | `startup-discovery.js:87–94` 经 `mergeEvidence` 写入同账号旧证据。C28-08（`1098-c28-link-arbitration.test.mjs:306–335`）实测 P/610 自动绑定，绑定证据含 `cross_link` 与 `homepage_link`，候选转 `confirmed`。r3 对照仅写入 `homepage_link`。原外链丢失反例关闭。旧本地作品证据另有等级回归，见 R4-01。 |
| R3-02 · 否认其他 UID 的作用域 | `startup-discovery.js:79–86` 只让 `pending` 异 UID 阻挡自动绑定，且以本轮 UID 查 `denied`。C28-09（`:337–363`）实测 P/611 保持 `denied`，P/610 自动绑定。r3 对照没有 P 绑定。C28-07（`:223–249,275–304`）在主页外链与作品回链两条入口均保留 P/610 的 `denied`，无 P 绑定。`:251–272` 的人工解绑回归也通过。原阻断关闭。 |

红态用 Node `registerHooks({ load })` 在独立进程装入上述哈希校验过的 r3 模块，再导入当前 C28 测试文件，筛 `C28-07|C28-08|C28-09`。实际 6 项，4 通过，2 失败（C28-08、C28-09），退出 1。当前候选上述 6 项均通过。另跑 3 组状态组合，退出 0：同 UID 待审与异 UID 已否认并存时，P/610 绑定并保留旧证据；另一个 UID 仍待审时保持候选；同 UID 已否认时继续阻挡。

## R4-01 · 旧本地作品候选被提升为已核实，待识别画师启动抓取

**阻断，`REVIEW.md` §1.1、§1.2。** 本轮 `startup-discovery.js:90–92` 先合并旧候选，再对合并后的全部 `local_work_candidate` 提级。`samples` 和 `targets` 的本轮归属检查位于 `:68–75`，旧候选条目从 `:87–90` 才进入证据流。本轮只有主页账号核验成功时，旧作品条目也被写成 `local_work_author`。

独立复现走临时 SQLite、临时图库和环回 HTTP。第一次启动，Y/71 同一记录有两个标签，均指向 Y/710，且只有一条 Y→P/61 作品回链。P/610 留下一条 `local_work_candidate`，画师仍为 `pending_identity`。第二次启动，Y/71 已指向 Y/799，作品回链消失。旧待审 Y/710 的画师记录给出 P/610 主页，Pixiv 确认 UID 610 存在，本轮无 `/ajax/illust/` 请求。各组均建立 P/610 绑定。观察绑定证据等级、画师状态和抓取任务。

| 独立运行 | P/610 绑定证据 | 画师状态 | 抓取范围 / 抓取账号 / 任务 |
| --- | --- | --- | --- |
| r3 基线（内存载入） | `homepage_link` | `pending_identity` | `false` / `[]` / `[]` |
| 当前候选 | `homepage_link`, `local_work_author` | `confirmed` | `true` / `[["P","610"]]` / `[["full_history","done"]]` |
| r2 链接路径对照（内存载入） | `homepage_link`, `local_work_candidate` | `pending_identity` | `false` / `[]` / `[]` |
| 当前候选，内存对照仅对当轮证据转换后再合并旧证据 | `homepage_link`, `local_work_candidate` | `pending_identity` | `false` / `[]` / `[]` |

上表当前候选实测 1 fail，退出 1。r2 对照实测 1 pass，退出 0，模块取自 `rem-r4.err.log:1647–2035`，Git blob 校验值为 `79c7142c82f22e060c47f0a3a821694bb4afddad`，旧外链路径在 `:1856–1867` 保留原证据等级。当前模块的单改动内存对照实测 1 pass，退出 0，隔离了本轮转换顺序的影响。

直接消费链为 `startup-discovery.js:90–94` → `binding.js:204–212,101–105,162–171`。`afterBind` 在 `binding.js:41–46` 用 `verifiedLocalWork` 确认身份并登记抓取。`fetch-scope.js:4–6` 调用组合根的启动入队回调，`crawl/startup.js:10–16,30–33` 真实建任务并唤醒执行。这使本地文件归属仍待核对的画师提前启动历史抓取，违反 GM-073。验收要求是保留旧证据，只对本轮核实的作品提级，并保持 C28-08、C28-09 的结果。

### 复现命令

在仓库根目录运行。实际退出 1，`after` 含 `local_work_author`，`state=confirmed`，`inFetchScope=true`，`fetched=[["P","610"]]`，`tasks=[["full_history","done"]]`。

```powershell
@'
import assert from 'node:assert/strict';
const { A } = await import('./tests/integration/library/_fixture.js');
const { fixture } = await import('./tests/integration/identity/_startup-source-discovery-fixture.mjs');
import test from 'node:test';

test('historical single backlink is preserved without fresh local-work verification', async (t) => {
  const oldLink = 'https://www.pixiv.net/artworks/61';
  const homepage = 'https://www.pixiv.net/users/610';
  let round = 1;
  const f = await fixture(t, (raw) => {
    const { pathname, searchParams } = new URL(raw, 'http://localhost');
    const tags = round === 1 ? { y_artist: 'artist', y_alias: 'artist' } : { other_artist: 'artist' };
    if (pathname === '/post.json') {
      return [200, { posts: [{ id: 71, tags, ...(round === 1 ? { source: oldLink } : {}) }], tags }];
    }
    if (pathname === '/artist.json') {
      const name = searchParams.get('name');
      if (name === 'other_artist') {
        return [200, [{ id: 799, name: 'other_artist', urls: [] }]];
      }
      return [200, [{ id: 710, name, urls: round === 2 ? [{ url: homepage }] : [] }]];
    }
    if (pathname === '/artist/show/710' || pathname === '/artist/show/799') return [200, '', { 'content-type': 'text/html' }];
    if (pathname === '/ajax/illust/61') {
      return [200, { error: false, body: { id: 61, userId: 610, userName: 'p_artist' } }];
    }
    if (pathname === '/ajax/user/610') {
      return [200, { error: false, body: { userId: 610, name: 'p_artist' } }];
    }
    throw new Error(raw);
  }, { artistLinks: true });

  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A } });
  await f.run();

  assert.deepEqual(f.repo.listAccounts(artist), []);
  assert.equal(f.repo.getArtist(artist).status, 'pending_identity');
  assert.equal(f.repo.getFetchScope(artist), null);
  const prior = f.repo.listArtistCandidates(artist).find((row) => row.platform === 'P');
  assert.equal(prior.account_uid, '610');
  assert.equal(prior.status, 'pending');
  assert.deepEqual(prior.evidence, [{ kind: 'local_work_candidate', source: 'Y', workId: '71', url: f.origin + '/artworks/61' }]);
  assert.equal(f.repo.listAccounts(artist).some((row) => row.platform === 'P'), false);
  const startIndex = f.requests.length;

  round = 2;
  f.startup.register();
  await f.run();
  await Promise.all(f.wakeups);

  const recorded = f.repo.listAccounts(artist).find((row) => row.platform === 'P');
  assert.equal(recorded.account_uid, '610');
  assert.equal(f.repo.getCandidate(prior.id).status, 'confirmed');
  const secondRound = f.requests.slice(startIndex);
  assert.ok(secondRound.includes('/artist.json?name=other_artist'));
  assert.ok(secondRound.includes('/ajax/user/610?full=1'));
  assert.equal(secondRound.some((path) => path.startsWith('/ajax/illust/')), false);
  console.log(JSON.stringify({
    prior: prior.evidence.map(({kind, source, workId}) => [kind, source, workId]),
    after: recorded.bindingEvidence.map(({kind, source, workId}) => [kind, source, workId]),
    state: f.repo.getArtist(artist).status,
    inFetchScope: Boolean(f.repo.getFetchScope(artist)),
    fetched: f.fetched,
    tasks: f.crawl.listAllTasks().map(({scope, status}) => [scope, status]),
    secondRound,
  }));
  assert.deepEqual({
    evidenceKinds: recorded.bindingEvidence.map(({kind}) => kind),
    artistState: f.repo.getArtist(artist).status,
    inFetchScope: Boolean(f.repo.getFetchScope(artist)),
    fetched: f.fetched,
    tasks: f.crawl.listAllTasks().map(({scope, status}) => [scope, status]),
  }, {
    evidenceKinds: ['homepage_link', 'local_work_candidate'],
    artistState: 'pending_identity',
    inFetchScope: false,
    fetched: [],
    tasks: [],
  });
});
'@ | node --input-type=module -
```

## 最高要求五项

1. **功能完整失败。** R3-01 的外链保留、R3-02 的异 UID 否认与同 UID 保护均有红绿证据。R4-01 在绑定证据、画师状态和启动抓取三个实际消费点复现失真。定向集覆盖 Y 名批量改回、Y/D 适配器、启动发现及 Pixiv 会话与端口回归。
2. **模块化通过。** `startup-discovery.js:303` 的唯一导出 `discoverPendingIdentities` 由 `wiring/startup-identity.js:179` 装配。取走启动身份发现，这个导出与两处整改一并失去用途。它经 `binding.js` 的已有导出与仓储接口处理证据和候选，所读字段由 `candidate-reads.js:15–18` 返回。快照比对确认 import 边、导出和状态持有者一致。增量无 `extends`、无新增模块级可变状态，领域可脱离 UI 验证，模块体积 16,227 B。
3. **禁止补丁套补丁通过。** 记录外链与作品回链仍由 `reconcileSource` 仲裁，`autoAssociate` / `writeBinding` 统一落库。R4-01 发生于既有仲裁的证据转换。
4. **禁止多余判定和校验通过。** 本轮判断的 `pending`、`denied` 有候选队列和人工否认写入路径（`binding.js:189–200,250–257`），均有本轮实际用例。无新增公开面。r3 关于 HTML 标签解析的结构观察在本轮差异范围外。
5. **修改空间失败。** 合并后的数组在送绑定层前丢失「本轮核实」与「历史待审」的区别，同一 `kind` 又直接指挥下游身份确认和入队。R4-01 的单改动对照证明，风险来自在合并后统一提级。

## 独立门禁

| 门禁 | 实际输出 |
| --- | --- |
| 下列定向命令 | `tests=337 pass=337 fail=0 cancelled=0 skipped=0 duration_ms=132356.363`，退出 0 |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2806 pass=2805 fail=0 cancelled=0 skipped=1 duration_ms=794726.0482`，退出 0。跳过项为监听不可用的 B1 环境用例（全部候选口被占用） |
| `src/`、`tests/` 按 pre-commit 代码后缀检查 `Length -gt 20000` | `CODE_COUNT=0`，1440 个代码文件，最大 `tests/integration/waterfall/view.test.js`（19,926 B） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，75 行，退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true`，退出 0 |
| `git diff --check -- src tests` | 退出 0 |
| `node tools/check-dispatch.mjs artifacts/closing-28/dispatch-review-r4.md` | `OK`，11 行，退出 0 |
| `tools/export-contract.mjs --seqs 1098`，进程内截获快照 | `modules=486 seq=274/1 missing=0 state=28`，1098 对应 28 个测试文件，SHA-256 `194cd4cbd26058f3cb41fc7e1960135c5cb6938bd4bbdf19165a9a069d880302`，与 r5 快照逐字节相同。相对 r4 快照仅启动发现模块体积变化（15,458 → 16,227 B） |

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

## 结论

R3-02 与 R3-01 的原外链反例已关闭。R4-01 为 R3-01 证据合并改动引入的直接消费方回归，阻断本轮通过。定向、全量、体积、四支校验器及需求包门禁均通过。测试后重新计算 18 件候选文件的指纹，与审核开始时一致。

CLOSING28_AUDIT_R4: FAIL
