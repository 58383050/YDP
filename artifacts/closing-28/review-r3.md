# CLOSING-28 独立二审 r3

B02 · seq 1098。基线为 `artifacts/closing-28/review-r2.md`，整改依据为 `artifacts/closing-28/rem-r4.md`。本轮复核三项既有阻断、整改差异及直接消费方。

候选 `HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670` 加当前工作树。`src/`、`tests/` 共 18 个相对 HEAD 的改动和新增文件。按路径排序，以 LF 拼接「文件 SHA-256 空格 路径」所得 SHA-256 为 `a109f519fb5c06d386cfca040a53f7843711e6983724bf9db20ff9eb640734ea`。独立验证使用 Node `v24.21.0`。

## 上轮三项阻断

本轮 red 复现按 `artifacts/closing-28/rem-r4.err.log:16078–16252` 的前镜像校验 Git blob，再用 Node `registerHooks({ load })` 在进程内替换被测模块。其余模块和用例来自当前候选。测试使用临时 SQLite、临时图库和环回 HTTP。

| 阻断 | 独立复现与本轮结果 |
| --- | --- |
| R2-01 · 改名串 UID | 旧 `artist-rename.js`（日志 `:549–761`，blob `13cb507c79c58737ebcca6e0e080a89c7657e069`）实得 `renamed=1`，预期 `0`，退出 1。当前 `artist-existence.js:55–58` 返回记录 ID，`artist-rename.js:68–88,128–133` 对照本画师绑定 UID，Y/799 的现名被拒。`1098-batch-rename-y-name.test.mjs:185–227` 验 `renamed=0`、磁盘与数据库当前名均为 `Pixiv_1`，且库存 Y 名未改写。相邻 `:140–181` 的正例验证已绑定 Y 的 30 个 P 名目录全部改回 Y 名。原阻断关闭。 |
| R2-02 · 未结束标签触发绑定 | 旧 `artist-record-links.js`（日志 `:416–546`，blob `d7e67bb26f99f8e9f0dec318a986678d4e8f8bbf`）让纯函数返回 P/610 URL，并使集成测试实得额外 P/610 绑定，2 条失败，退出 1。当前 `artist-record-links.js:38–65,109–111` 拒绝 EOF 内的未完成开始标签。`1098-artist-record-links.test.mjs:52–56` 与 `1098-c28-link-arbitration.test.mjs:150–189` 已通过，集成断言只有 Y/710，候选为空，且无 `/ajax/user/610?full=1`。原阻断关闭。 |
| R2-03 · 无样本入口自动绑定已否认账号 | 旧 `startup-discovery.js`（日志 `:1647–2035`，blob `79c7142c82f22e060c47f0a3a821694bb4afddad`）在 P/610 为 `denied` 时仍自动写入 P/610。当前 `startup-discovery.js:65–91,205–223` 共用一条仲裁路径，同 UID 的 `denied` 保留且无 P 绑定。定向 `1098-c28-link-arbitration.test.mjs:223–303` 同时覆盖无本地样本时人工解绑、有本地样本时的否认。原反例关闭。统一路径引入两处联动回归，见下一节。 |

## 本轮联动回归

两项均来自整改 r4 把无 P 批次的链接发现改接 `reconcileSource`。独立对照复用 `_startup-source-discovery-fixture.mjs` 的生产 `discoverPendingArtists`，用 `writeBinding`、`queueCandidate`、`denyCandidate` 建证据和状态。画师只有 Y/710 绑定和零个本地作品，站点记录只给 `https://www.pixiv.net/users/610`，Pixiv 严格核验返回 610。环回请求为 `/artist.json?name=y_artist`、`/artist/show/710`、`/ajax/user/610?full=1`。两次用同一输入，r2 对照只在进程内替换上述已验 blob。

### R3-01 · 同账号候选转绑定时漏写已有证据

**阻断，`REVIEW.md` §1.2。** r2 `reconcileLinkCandidates` 在自动确认前把该 UID 的旧候选证据合入绑定（归档源码 `rem-r4.err.log:1864–1869`）。r4 删除这一步，`startup-discovery.js:77–83` 直接从本轮 `only.evidence` 生成绑定证据，再把旧候选标为 `confirmed`。`binding.js:204–212,162` → `repository.js:173–183` 将这份数组写入 `account.binding_evidence`，实际消费面 `conflicts.js:13–19` 读取绑定证据。

复现时预置 P/610 `pending`，已有 `cross_link` 为 `https://www.pixiv.net/artworks/61`。r2 绑定写入 `P/610: [homepage_link, cross_link]`。r3 写入 `P/610: [homepage_link]`，`cross_link` 只留在已确认的候选行。两轮均确认同一个候选，差异发生在绑定持久化。定向 C28-02 覆盖冲突候选继续待审的证据合并，这个复现覆盖同账号从待审转自动绑定。

### R3-02 · 否认另一个 UID 后，唯一已核实账号仍无法自动绑定

**阻断，`REVIEW.md` §1.1、§1.2。** `dispatch-exec.md:22–26` 要求无冲突且唯一指向同一账号时自动绑定。`binding.js:250–257` 的否认写入指定候选。r2 `startup-discovery.js:374–377` 只让活跃的 `pending` 进入冲突判定。r4 把整个来源的候选状态送入 `startup-discovery.js:208,219–221`，`:77` 对所有行要求 `pending` 且同 UID，导致已经否认的另一账号仍阻挡自动绑定。

复现时仅预置 P/611 候选并否认，P/610 是本轮唯一核实账号，且没有人工解绑记录。r2 自动绑定 `P/610`，保留 `P/611=denied`。r3 仍发出并完成同一个核验请求，库内无 P 绑定，`P/611=denied` 且 `P/610=pending`。同 UID 对照改为否认 P/610 后，r3 保留 `P/610=denied` 且无 P 绑定，证实上轮指定反例已修复。

以 `node --input-type=module -` 执行上述三组断言。r2 `2 pass / 1 fail`，仅同 UID 否认用例失败。r3 `1 pass / 2 fail`，同 UID 否认通过，绑定证据合并和不同 UID 否认两条失败。两轮断言均直接读取 `repo.listAccounts` 与 `repo.listArtistCandidates` 的 SQLite 结果。

## 最高要求五项

本轮判据来自 `dispatch-exec.md:22–26`、`GENERAL_LOCKED.json` 的 G09、`S_CURRENT.json` 的 S03-2 与 `AGENTS.md` 最高要求。B02 账第 1098 行对应 S08-3/Pixiv，已有会话核验、复用和端口隔离用例纳入定向回归。

1. **功能完整未通过。** 上轮三条落地有可运行证据。新增 R3-01 丢失绑定证据，R3-02 漏掉唯一强证据的自动绑定。独立补跑 Y/710、D/810 查到外来 UID 999 时均为 `renamed=0`，目录和数据库名均为 `Pixiv_1`。同一 D 样本查到绑定 UID 810 时 `renamed=1`，目录和数据库名均变为 `chosen_artist`。三组退出 0。
2. **模块化通过。** 存在性探测经 `artist-rename-startup.js:21–35,64–69` 注入改名作业，记录 ID 由探测结果返回。存在性模块的导出共同服务存在性判定，改名模块的唯一导出服务启动改名，外链模块的两个导出共同提取画师记录和页面的外链，启动发现模块的唯一导出负责本轮身份发现和仲裁。Y/D 适配器从模块导出读取外链，候选读写走仓储和绑定接口。r4 四个改动产品文件均无新增 `extends`、模块级可变状态或私有深引用，体积过门禁。
3. **禁止补丁套补丁通过。** `reconcileLinkCandidates` 已删除，作品回链和无 P 作品批次的记录外链进入同一个 `reconcileSource`，账户写入仍通过 `autoAssociate` / `writeBinding`。R3-01、R3-02 发生在合并后的路径。
4. **判定与校验。** `exact.id` 有 `artist-rename.js:131` 生产读点。`readStartTag` 在 `artist-record-links.js:65` 已将未闭合标签的 `href` 置为 `null`，`:111` 的 `tag.closed` 对同一完成条件再判一次，列结构观察。上轮虚假外链与错误归属的原反例均通过。
5. **修改空间未通过。** 两条发现入口共享仲裁后，`existing` 中的状态仍同时承担候选是否可写和来源是否存在冲突两层语义，导致另一候选的否认扩大成平台阻挡，见 R3-02。R3-01 证实从待审证据到绑定证据的转换漏接原有输入。

## 独立门禁

| 门禁 | 实际输出 |
| --- | --- |
| 下列定向命令 | `tests=335 pass=335 fail=0 cancelled=0 skipped=0`，退出 0 |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2804 pass=2803 fail=0 cancelled=0 skipped=1`，`duration_ms=785129.5017`，退出 0 |
| `src/`、`tests/` 内按 pre-commit 代码后缀检查 `Length -gt 20000` | `CODE_COUNT=0`，共 1440 个文件，最大为 `tests/integration/waterfall/view.test.js`（19,926 B） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true`，退出 0 |
| `git diff --check -- src tests` | 退出 0 |
| `tools/export-contract.mjs --seqs 1098`，在进程内截获 JSON | `modules=486 seq=274/1 missing=0 state=28`，SHA-256 `b8f8ab6639a1aafde4bf6a5d1497e32f138326a7fddac415693bd883f2033e29`，与 r4 快照逐字节一致 |

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

## 联动回归复现命令

在仓库根目录运行。r3 实测 `pending-same`、`denied-other` 失败，`denied-same` 通过，退出 1。

```powershell
@'
import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './tests/integration/identity/_startup-source-discovery-fixture.mjs';
import { denyCandidate, queueCandidate, writeBinding } from './src/server/identity/binding.js';

const link = 'https://www.pixiv.net/users/610';
const saved = { kind: 'cross_link', url: 'https://www.pixiv.net/artworks/61' };
const cases = [
  { name: 'pending-same', uid: '610', deny: false, kinds: ['cross_link', 'homepage_link'] },
  { name: 'denied-other', uid: '611', deny: true, kinds: ['homepage_link'] },
  { name: 'denied-same', uid: '610', deny: true, kinds: null },
];

for (const { name, uid, deny, kinds } of cases) {
  test(name, async (t) => {
    const f = await fixture(t, (raw) => {
      const { pathname } = new URL(raw, 'http://localhost');
      if (pathname === '/artist.json') {
        return [200, [{ id: 710, name: 'y_artist', urls: [{ url: link }] }]];
      }
      if (pathname === '/artist/show/710') return [200, '', { 'content-type': 'text/html' }];
      if (pathname === '/ajax/user/610') {
        return [200, { error: false, body: { userId: 610, name: 'p_artist' } }];
      }
      throw new Error(raw);
    }, { artistLinks: true });
    const artistId = f.repo.createArtist({ selected: true });
    writeBinding(f.repo, { artistId, platform: 'Y', accountUid: '710', displayName: 'y_artist' });
    const prior = queueCandidate(f.repo, { artistId, platform: 'P', accountUid: uid, evidence: [saved] });
    if (deny) denyCandidate(f.repo, prior.candidateId);

    await f.run();

    const bindings = f.repo.listAccounts(artistId).filter((row) => row.platform === 'P')
      .map((row) => [row.account_uid, row.bindingEvidence.map((item) => item.kind).sort()]);
    const statuses = f.repo.listArtistCandidates(artistId).filter((row) => row.platform === 'P')
      .map((row) => [row.account_uid, row.status]);
    console.log(JSON.stringify({ name, bindings, statuses }));
    assert.deepEqual(bindings, kinds === null ? [] : [['610', kinds]]);
    if (deny) assert.ok(statuses.some(([accountUid, state]) => accountUid === uid && state === 'denied'));
  });
}
'@ | node --input-type=module -
```

## 结论

上轮三条反例均已关闭。定向及全量测试、体积、四支校验器与需求包门禁均通过。R3-01 和 R3-02 已独立复现，阻断本轮通过。候选指纹在验证前后一致。本轮写入本报告。

CLOSING28_AUDIT_R3: FAIL
