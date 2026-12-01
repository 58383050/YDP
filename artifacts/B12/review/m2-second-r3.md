B12_M2_SECOND_R3_R5_ALIGN: PASS

B12_M2_SECOND_R3_R5: FAIL

B12_M2_SECOND_R3_R4: FAIL

B12_M2_SECOND_R3: FAIL

候选五份 SHA256 与派单逐项一致。复核范围为 seq 833、r3 改动及其直接消费方。

## F-01　PASS

`src/server/attribution/review.js:131-138,151-154` 在结论事务内从事项本身识别修正并核查证据。`artist_label` + `u-d-*` 无证据时报 `400 correction_evidence_required`，事项保留 `open`，原 D 标签绑定保留，无已应用确认和作品归属写入。下方真实 `main.js` 探针复现。`rg -n 'dLabelCorrection' src tests` 退出 1，零命中。

## W-01　WARNING

`tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:10,22-54` 的 `u-p-833` 命中修正识别，证明追加证据后的放行与绑定。证据追加前只执行 `other_note`，该用例仅作放行证据。该文件第 57–75 行的 D 名称用例复用 `account_ownership` + `u-p-833`，两次动作均为 `other_note`，只证明保持待核。独立拦截证据见 `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:71-96,138-153` 及下方探针。

## W-02　PASS

`src/server/attribution/confirm.js:28-45` 给出一处证据谓词与一处修正识别。`isCorrectionItem(item)` 已删除 `payload` 参数。其生产调用方是 `review.js:152` 的证据闸和 `confirm.js:101` 的标签写入分派，实际证据闸只在 `review.js:151-154`。`confirmAccountBinding` 直接使用身份域导出的 `writeBinding`，未新增继承、反向依赖或模块级可变状态。

## 普通关联　FAIL F-03

**跨层契约断裂（直接消费方回归，REVIEW.md §1.2）**。作品 PID `artist_label` 与普通 `account_ownership` 的首次确认均成功。r3 在 `src/server/attribution/confirm.js:105-118` 将 `before = { ownership: taken(), ... }` 提前到 `snap(pid)` 前，落库的撤销快照为 `[]`。`src/server/attribution/undo.js:24-28,58-70` 仍按快照恢复，返回 `restored=true` 时作品主画师继续指向新关联，只有事项状态回到 `open`。该结果违反原件 `G_CURRENT_EFFECTIVE_CLEAN.json:4460-4464`（seq 492）的可靠撤销义务。真实 HTTP + 同库输出如下。

```text
PLAIN_CONFIRM http=200 before=[] main=1
PLAIN_UNDO http=200 restored=true item=open main=1
```

## 生产可达性　FAIL F-02

**PF-005 需求义务缺失（REVIEW.md §1.1）**。权威原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/PF_CURRENT.json:1` 的 PF-005 将「人工修正来源账号P UID与D标签」锁定，并要求有效关联经人工批准与明确证据。

- 三种词形都有真实生产执行面。`src/server/main.js:85-93,366` → `src/server/http/routes.js:213` → `src/server/attribution/routes.js:26-47` → `review.js:52-92,151-154` → `confirm.js:42-45`。真实应用进程接受 `u-d-*`、`u-p-*`、`p:<数字>`，随后对无证据确认返回 400。`requireStringSubject` 接受一般字符串，标识由受理请求提供。
- 生产内置发起方未接入这些形态。`rg -n 'receiveItem|createItem|/api/review/items' src` 的写入生产面只有受理 API 和记录导入，`src/server/attribution/transfer.js:45` 沿用输入的 `subjectKey`。`src/web/review/ReviewWorkbench.vue:150,250` 读取事项，`src/web/review/ReviewItem.vue:196,216` 提交已存在事项的结论或备注。`rg -n 'artist_label|account_ownership' src` 未找到系统构造两类事项的调用。正则运行可达，因此无需按死分支再单列 FAIL。仓内首方发起缺口归在 PF-005 交付证据内。
- r3 新增的 `src/server/attribution/confirm.js:105-120` 中，D 标签批准分支的唯一业务写入是将事项置 `resolved`，`effect={}`。`review.js:135-138` 同时记录一个 `applied` confirm。真实 D 标签在身份库的有效绑定仍归旧画师，批准响应 `ownership=null`。`src/server/crawl/engine.js:39` 继续以身份账号的 `accountUid` 采集。`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:155-166` 的正例只验证结项和无作品归属，未观测 D 标签关联。这个缺口直接来自本轮新增的成功分支，构成阻断。

```text
LABEL_DENIED http=400 error=correction_evidence_required item=open applied=0 artist=2 ownership=null
LABEL_APPROVED http=200 error=- item=resolved applied=1 artist=2 ownership=null correctArtist=1
ACCOUNT subject=u-p-833321 http=400 error=correction_evidence_required item=open applied=0 artist=2 ownership=null bound=0
ACCOUNT subject=p:833321 http=400 error=correction_evidence_required item=open applied=0 artist=2 ownership=null bound=0
ACCOUNT subject=ordinary-833321 http=200 error=- item=resolved applied=1 artist=2 ownership=null bound=1
```

### 两条 FAIL 的复现

在工程根将以下 JavaScript 经 stdin 交给 `node --input-type=module -`。`startApp` 启动实际 `main.js`、使用临时 SQLite，库状态通过同库第二连接读取。HTTP 请求只走本地临时端口。

```js
import test from 'node:test';
import { startApp } from './tests/integration/settings/_app-process.mjs';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createAttributionRepository } from './src/server/attribution/repository.js';
import { registerArtist, writeBinding } from './src/server/identity/binding.js';

test('833 production route + SQLite', async (t) => {
  const { db, request } = await startApp(t);
  const identity = createIdentityRepository(db);
  const attribution = createAttributionRepository(db);
  const correctArtistId = registerArtist(identity);
  const wrongArtistId = registerArtist(identity);
  const tag = 'r275_833_artist_tag';
  writeBinding(identity, { artistId: wrongArtistId, platform: 'd', accountUid: tag, origin: 'manual' });
  const receive = (kind, subjectKey, evidence) => request('POST', '/api/review/items', { kind, subjectKey, evidence });
  const confirm = (id, payload) => request('POST', '/api/review/items/' + id + '/decision', { verdict: 'confirm', payload });
  const payload = { action: 'confirm_artist', correctArtistId, wrongArtistId };
  const label = await receive('artist_label', 'u-d-' + tag);
  const id = label.body.item.id;
  const state = (res) => ({ http: res.status, error: res.body.error, item: attribution.getItem(id).status,
    applied: attribution.listDecisions(id).filter((d) => d.verdict === 'confirm' && d.status === 'applied').length,
    artist: identity.listAccountsByPlatformUid('d', tag).map((a) => a.artist_id), ownership: res.body.ownership ?? null });
  console.log('LABEL_DENIED', state(await confirm(id, payload)));
  await receive('artist_label', 'u-d-' + tag, [{ type: 'source', sourceId: 'd:833321', authorUid: tag, tag }]);
  console.log('LABEL_APPROVED', state(await confirm(id, payload)), { correctArtistId });
  for (const subjectKey of ['u-p-833321', 'p:833321', 'ordinary-833321']) {
    const item = await receive('account_ownership', subjectKey);
    const res = await confirm(item.body.item.id, { artistId: correctArtistId, platform: 'p', accountUid: '833321' });
    console.log('ACCOUNT', subjectKey, res.status, res.body.error, identity.listAccountsByPlatformUid('p', '833321').length);
  }
  const pid = 833321;
  const plain = await receive('artist_label', String(pid));
  const approved = await confirm(plain.body.item.id, payload);
  const recorded = attribution.getDecision(approved.body.decision.id);
  console.log('PLAIN_CONFIRM', approved.status, recorded.before.ownership, attribution.getAttribution(pid)?.mainArtistId);
  const undo = await request('POST', '/api/review/decisions/' + recorded.id + '/undo');
  console.log('PLAIN_UNDO', undo.status, undo.body.restored, attribution.getItem(plain.body.item.id).status,
    attribution.getAttribution(pid)?.mainArtistId);
});
```

## 回归与技术验证

| 命令 | 独立实测 |
|---|---|
| `node --test tests/integration/b12/833-confirm-requires-item-evidence.test.mjs tests/unit/b12/833-manual-correction-approval-evidence.test.mjs` | 10 tests / 10 pass / 0 fail |
| `node --test` 加 `tests/integration/attribution/decisions-*.test.js` 展开的 4 个路径 | 21 tests / 21 pass / 0 fail |
| `node --test` 加 `tests/integration/attribution/*.test.js` 展开的路径与以上两份 833 用例 | 61 tests / 61 pass / 0 fail。按派单抽样复核，2279 项全量结果来自执行报告 |
| Vite 项目构建，`node --input-type=module -` 执行 `import { build } from 'vite'; await build({ build: { write: false } })` | 743 modules、`built in 19.87s`、退出 0，Sass 废弃警告。关闭产物写入 |
| `Get-ChildItem src,tests -Recurse -File` 筛 12 个受限后缀且 `Length -gt 20000` | `CODE_COUNT=0` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，退出 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，seq 833 保持待验，当前表为 `未实现` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1746` |
| `tools/export-contract.mjs --seqs 833 --out …`，经 Node stdin 导入脚本并在内存读取快照 | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`，833 映射两份目标用例，未新增归属域状态持有者 |

派单允许的技术抽样通过，报告结论因两条业务阻断判 FAIL。报告中的复现脚本已从报告提取并复跑，结果一致。复跑后五份候选 SHA256 仍逐项一致。

FAIL行=2/3 gate=PASS

## r4 复审

五份候选 SHA256 与续审指纹逐项一致。本节复核两份 833 用例、确认改动及撤销直接消费方，未重跑全量、构建、校验器和归属快照。

### F-03 普通作品标签撤销已闭合

`src/server/attribution/confirm.js:119-128` 在写入前先抓取作品 PID 快照，再构造 `before.ownership`。`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:186-204` 断言快照、确认后的归属和撤销后的真实读回。独立探针读到 `PLAIN_APPROVED 200 before=1 main=1`，随后 `PLAIN_UNDO 200 restored=true item=open stored=null`。

### F-02 D 标签改绑已生效，撤销仍阻断

`src/server/attribution/confirm.js:107-118` 通过现有 `writeBinding` 将有效 D 绑定从旧画师改到正确画师，并把原绑定写进决策 `before.accounts`。原 r3 的「批准后旧关联仍生效」已修复。缺证据时保持旧绑定，带证据时改绑成功。`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:155-171` 验证改绑，`tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:21-114` 补齐两类事项的缺证据确认。

**FAIL（跨层契约断裂，REVIEW.md §1.2）**。r4 新增 D 绑定的实际改写后，直接消费方 `src/server/attribution/undo.js:24-50` 仍只为 `account_ownership` 还原账号。对于 `artist_label` 的这笔绑定，`:58-70` 把事项恢复 `open`、将确认标为 `undone`，并返回 `restored=true`，身份库仍保留新关联。该撤销由 `src/web/review/ReviewItem.vue:96,169-170,236` 的正常按钮可达，违反权威原件 `G_CURRENT_EFFECTIVE_CLEAN.json:4460-4464`（seq 492）关于还原实际关联和提供真实反馈的义务。缺陷由 r4 新增写入与既有撤销契约的组合触发，因此按 F-02 的直接回归计一次阻断。

执行报告把 `undo.js` 写为清单外，本次引用的 `artifacts/dispatch/B12-m2-build-fix-r4.md:18` 列明该文件，且第 37–42 行将 D 撤销回绑列为 833 的明确验收。即使以更窄的候选修改清单为准，已经证实的运行结果仍应阻断。审核席只更新本报告。

```text
D_DENIED 400 correction_evidence_required owners=[2]
D_APPROVED 200 before=[{"id":1,"artistId":2}] owners=[1]
D_UNDO 200 restored=true item=open decision=undone owners=[1] expected=[2]
PLAIN_APPROVED 200 before=1 main=1
PLAIN_UNDO 200 restored=true item=open stored=null
```

在工程根将下列脚本经 stdin 交给 `node --input-type=module -`。探针启动真实 `main.js`，请求走本地临时 HTTP，身份与事项状态通过同库独立连接读回。

```js
import test from 'node:test';
import { startApp } from './tests/integration/settings/_app-process.mjs';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createAttributionRepository } from './src/server/attribution/repository.js';
import { registerArtist, writeBinding } from './src/server/identity/binding.js';

test('r4 existing D binding and ordinary label undo', async (t) => {
  const { db, request } = await startApp(t);
  const identity = createIdentityRepository(db);
  const attribution = createAttributionRepository(db);
  const correctArtistId = registerArtist(identity);
  const wrongArtistId = registerArtist(identity);
  const tag = 'r275_833_r4_tag';
  writeBinding(identity, { artistId: wrongArtistId, platform: 'd', accountUid: tag, origin: 'manual' });
  const owners = () => identity.listAccountsByPlatformUid('d', tag).map((a) => a.artist_id);
  const receive = (subjectKey, evidence) => request('POST', '/api/review/items', { kind: 'artist_label', subjectKey, evidence });
  const confirm = (id) => request('POST', '/api/review/items/' + id + '/decision', {
    verdict: 'confirm', payload: { action: 'confirm_artist', correctArtistId, wrongArtistId },
  });
  const undo = (id) => request('POST', '/api/review/decisions/' + id + '/undo');
  const label = await receive('u-d-' + tag);
  const id = label.body.item.id;
  const denied = await confirm(id);
  console.log('D_DENIED', denied.status, denied.body.error, 'owners=' + JSON.stringify(owners()));
  await receive('u-d-' + tag, [{ type: 'source', sourceId: 'd:833321', authorUid: tag, tag }]);
  const approved = await confirm(id);
  const decision = attribution.getDecision(approved.body.decision.id);
  console.log('D_APPROVED', approved.status, 'before=' + JSON.stringify(decision.before.accounts), 'owners=' + JSON.stringify(owners()));
  const reverted = await undo(decision.id);
  console.log('D_UNDO', reverted.status, 'restored=' + reverted.body.restored,
    'item=' + attribution.getItem(id).status, 'decision=' + attribution.getDecision(decision.id).status,
    'owners=' + JSON.stringify(owners()), 'expected=' + JSON.stringify([wrongArtistId]));
  const pid = 833321;
  const plain = await receive(String(pid));
  const confirmed = await confirm(plain.body.item.id);
  const plainDecision = attribution.getDecision(confirmed.body.decision.id);
  console.log('PLAIN_APPROVED', confirmed.status, 'before=' + plainDecision.before.ownership.length,
    'main=' + attribution.getAttribution(pid)?.mainArtistId);
  const undone = await undo(plainDecision.id);
  console.log('PLAIN_UNDO', undone.status, 'restored=' + undone.body.restored,
    'item=' + attribution.getItem(plain.body.item.id).status, 'stored=' + JSON.stringify(attribution.getAttribution(pid)));
});
```

### 技术出口

- 两份 833 文件单跑 `tests 11 / pass 11 / fail 0`。四份 `decisions-*.test.js` 回归 `tests 21 / pass 21 / fail 0`。
- 对照 `artifacts/B12/m2-build-fix-r3.md:92-100,113` 的 r4 技术出口表及末行，全量 2280 项、2279 pass、0 fail、1 skip，构建 exit 0，体积 `COUNT=0`、四校验 PASS、快照 `missing=0`。技术 gate 采执行报告其余数据，业务结论仍 FAIL。

FAIL行=1/2 gate=PASS

## r5 复审

六份候选 SHA256 与续审指纹逐项一致。范围为 D 标签绑定撤销、直接消费方以及派单明确要求核对的 `confirm.js` 指纹变化。

### D 标签与账号绑定撤销　功能通过

`src/server/attribution/undo.js:8-13,38-58` 让 D 标签修正使用账号绑定已有撤销写入，依 `before.accounts` 恢复原画师或删除新绑定，并在同一事务内更新事项和决策。`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:217-264` 覆盖既有 D 绑定改绑后撤销。

独立探针以 `tests/integration/settings/_app-process.mjs` 的 `startApp` 启动生产 `main.js`，经受理、确认和撤销三条 HTTP 路由操作，随后从共享 SQLite 库的第二连接读回。D 标签 `r275_r5_old` 和 P UID `833621` 先绑定旧画师 2，`r275_r5_new` 和 `833622` 从无绑定开始。四例在确认后均只归画师 1。实际撤销输出如下。

```text
D_REBIND http=200 restored=true owners=[2] newOwnerHasBinding=false item=open decision=undone
D_CREATE http=200 restored=true owners=[] newOwnerHasBinding=false item=open decision=undone
P_REBIND http=200 restored=true owners=[2] newOwnerHasBinding=false item=resolved decision=undone
P_CREATE http=200 restored=true owners=[] newOwnerHasBinding=false item=resolved decision=undone
```

P 两例沿用 `src/server/attribution/confirm.js:200-213` 的原事项状态约定。新 D 撤销的生命周期通过。撤销谓词 `undo.js:12` 另写了 `confirm.js:48` 的 D 标签词形，作为本轮维护性观察，变更词形时两处可能漂移。

### 候选范围　FAIL

`artifacts/dispatch/B12-m2-build-fix-r5.md:17,44` 明确规定本轮保持 `confirm.js` 不动，`artifacts/B12/m2-build-fix-r3.md:65` 也记录未改动。r4 的 `confirm.js` SHA256 为 `F85D2A8AEB0A85265367B4450740E30A7D7F156AC1217CF4859BA15F3EE30907`，r5 候选为 `97123C435260219F50F901546B7A88FF3E311CB6DA5DA357FEE0D93932F53CC8`。`src/server/attribution/confirm.js:27-42` 把 r4 遍历任意非元数据非空字符串字段的逻辑替换成 `correctionSourceFacts`，限定证据类型，并要求 `sourceId` 或 `authorUid`。这是执行行为改变，新增的 HTTP 用例在 `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:79-87` 观测同一输入被拒并无绑定。根据本轮派单的实质变更判据计一条 FAIL。该结论判定当前候选内容和派单范围，对改动来自哪个执行会话不作判断。

在工程根把以下脚本经 stdin 交给 `node --input-type=module -`。该输入满足 r4 谓词的字段分支，当前谓词按证据来源类型拒绝。

```js
import { hasExplicitCorrectionEvidence } from './src/server/attribution/confirm.js';
const sample = { evidence: [{ type: 'participant_update', marker: 'audit metadata only' }] };
const r4 = sample.evidence.some((entry) =>
  Object.entries(entry).some(([key, value]) =>
    !['type', 'at', 'operator', 'taskId', 'detail'].includes(key)
    && typeof value === 'string' && value.trim() !== ''));
console.log('PARTICIPANT_UPDATE r4=' + r4 + ' candidate=' + hasExplicitCorrectionEvidence(sample));
```

实际输出 `PARTICIPANT_UPDATE r4=true candidate=false`。`node --test --test-name-pattern participant_update tests/integration/b12/833-confirm-requires-item-evidence.test.mjs` 实测 1 pass、0 fail，对应候选的生产 HTTP 拒绝行为。

### 技术出口

- 两份 833 文件单跑 `tests 14 / pass 14 / fail 0`。四份 `decisions-*.test.js` 回归 `tests 21 / pass 21 / fail 0`。
- 执行报告 `:109-115,128` 记录 833 局部 12 条与全量 2281 条等出口。候选实测 14 条，说明该表的局部计数来自另一候选。其余全量、构建、体积、校验与快照结果本轮未独立运行，当前指纹的完整技术 gate 未获验证。

FAIL行=1/1 gate=FAIL

## r5 报告对齐复审

上轮唯一 FAIL 已关闭。五份代码和用例的 SHA256 与上轮一致，执行报告 SHA256 为 `003A992AE865A3873183E109E909B9246E5E386022014CA021FC16B2C4C2F040`，六份指纹与本轮派单逐项一致。

- **变更来源**。`artifacts/B12/m2-build-fix-r3.md:3-15` 明确把证据谓词收紧和两条 833 用例归到并行的 5-seq r4。该派单 `artifacts/dispatch/B12-m2-build-fix-r4.md:17-18,37-42` 授权修改 `confirm.js` 及对应反例，施工报告 `artifacts/B12/m2-build-fix-r4.md:49-81` 记录实际谓词与两个用例名称。现行谓词在 `src/server/attribution/confirm.js:27-42`，两个用例在 `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:79,246`，与来源记录一致。
- **门禁证据**。独立复跑 833 两份用例 `14/14`、`decisions-*.test.js` 四份 `21/21`，均 0 fail。代码体积 `CODE_COUNT=0`，四校验器实测 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B12`、`PASS ZERO-READER keys=1755`。内存生成归属快照 `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`，833 对应两份目标用例。均与 `artifacts/B12/m2-build-fix-r3.md:122-128` 一致。全量 `2292 tests / 2291 pass / 0 fail / 1 skipped` 及构建 `built in 17.92s`、`EXIT=0` 采当前指纹的执行报告结果，本轮按派单抽查。
- **撤销回归**。两份 833 用例包括普通作品撤销与 D 标签回绑。另复跑本报告 r4 `main.js` 和同库探针，实测 `D_UNDO 200 restored=true item=open decision=undone owners=[2] expected=[2]`、`PLAIN_UNDO 200 restored=true item=open stored=null`。D 新建账号撤销与 P 账号创建、改绑撤销的证据见上节，相关代码和用例指纹未变。

FAIL行=0/1 gate=PASS
