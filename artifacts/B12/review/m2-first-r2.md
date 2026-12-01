B12_M2_FIRST_R2: FAIL

## 0. 范围与取证

- 审对象：`artifacts/B12/m2-build-fix-r1.md`（自报 `FAIL行=1/2 gate=FAIL`）、`artifacts/B12/m2-build-fix-r2.md`（自报 `FAIL行=0/1 gate=PASS`），以及 `artifacts/B12/review/m2-first.md` 的 833／907 两条 FAIL。
- 本轮实跑：833 两份、907 一份、588 一份、884 一份、1074 一份、783 一份单跑；另写 `D:/tmp/b12-m2/833-r2-probe.mjs`、`833-label-probe.mjs` 复核 833 的四条路径与 `artist_label` 残余路径。
- 按派单 §5 未跑全量、未跑 build、未跑四校验器。

## 1. 四件表

| 项 | 判定 | 依据（文件:行 + 实测末行） |
|---|---|---|
| 833 | FAIL | 三条 `account_ownership` 负例 + 一条正例已闭合；但 `artist_label` 的 `confirm_artist` 闸门依赖调用方 `dLabelCorrection`，生产 UI 从不发送，探针仍可无证据写绑定 |
| 907 | PASS | 生产适配器 `redownload.js:5,8` 已透传 `force`；907 用例 `:41-44` 走生产 `createRedownload`；`FORCE_ENDPOINT created:true taskId:1` |
| 884 | PASS | 两处 `decodeProbe` 未合并，但 783 的同步 `busyCount` 契约成立，合并会破坏该契约；884 与 783 均 `fail 0` |
| 1074 | PASS | `:22` 已收窄为 `/requestCard\(\{/`，文件/目录未变；行为义务由 738 `:44-65` 真实库/盘/下载链承担 |

### 833 · PF-005（FAIL）

已闭合部分（真 HTTP + 真 SQLite，`tests/integration/attribution/_fixture.js`）：

```
DIRECT  http=400 err=correction_evidence_required status=open appliedConfirm=0 accounts=[]
FIRST   http=400 err=correction_evidence_required status=open appliedConfirm=0 accounts=[]
AGAIN   http1=400 http2=400 err2=correction_evidence_required status=open appliedConfirm=0 accounts=[]
POSITIVE http=200 status=resolved appliedConfirm=1 accounts=["u-probe-evidence"]
```

- 三条负例分别对应 `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:71-96`，正例 `:98-105`；`assertNoBinding`（`:50-56`）同时断言 `open`、无绑定、无 applied confirm。与报告一致。
- 根因已从「最近一条 applied 决策」改为事项自有 `evidence`：`src/server/attribution/confirm.js:28-37` 的 `hasExplicitCorrectionEvidence` 只读 `item.evidence`；`src/server/attribution/review.js:152-153` 在 `confirmByKind` 前直接抛 `badRequest('correction_evidence_required')`，被拦的 confirm 不落决策。符合本轮要求。

残余 FAIL：

- `src/server/attribution/confirm.js:104-105` 的 `confirmArtistLabel` 闸门是
  `action === 'confirm_artist' && payload.dLabelCorrection === true && !hasExplicitCorrectionEvidence(item)`。
  即：只有调用方显式传 `dLabelCorrection: true` 才检查证据；不传就按普通标签确认放行。
- `src/server/attribution/confirm.js:41` 的 `isCorrectionItem` 对 `artist_label` 直接返回 `false`，因此 `src/server/attribution/review.js:152-153` 的顶层闸门也不覆盖该 kind。
- 生产调用方从不发送该字段：`src/web/review/item-model.js:76` 的 label payload 是
  `{ action: params.labelAction, correctArtistId, wrongArtistId }`，没有 `dLabelCorrection`；`rg dLabelCorrection src` 仅命中 `confirm.js:104`。
- 实测（`node D:/tmp/b12-m2/833-label-probe.mjs`）：

```
LABEL_NOFLAG http=200 err= itemStatus=resolved mainArtistId=1 appliedConfirm=1
```

  即：`artist_label` 事项无任何证据、且不传 `dLabelCorrection`，`confirm_artist` 仍写入归属并 resolved。
- 关联：这既违反施工单 §833「证据判定不得依赖调用方自报字段」；该分支在生产调用面不可达，也违反最高要求 4「不写不可达分支/不放无调用方判定」。本轮只把 `account_ownership` 的闸门修实，`artist_label` 的 D 标签路径仍是死闸。

附带 WARNING：

- `tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:10` 用 `subjectKey: 'acct-833'`，不匹配 `isCorrectionItem` 的 `^p:\d+$`／`^u-(p|d)-`，其 `:25-31` 的「负例」只验 `other_note` 后 `open`，不验闸门；该文件不能作为 833 闸门的证据。
- `src/server/attribution/confirm.js:188-189` 与 `src/server/attribution/review.js:152-153` 对 `account_ownership` 重复校验同一不变量；`isCorrectionItem(item, payload)` 的 `payload` 参数未使用。

### 907 · PF-079（PASS）

- 生产适配器：`src/server/download/redownload.js:5` 接收 `force = false`，`:8` 传给
  `requestCard({ workId, pageKey, force })`；生产装配 `src/server/download/domain.js:134-137` 不变，`src/server/library/routes.js:96-100` 仍把人工 `force` 传入。
- 用例：`tests/integration/b12/907-manual-redownload-existing.test.mjs:41-44` 用生产
  `createRedownload({ cardsOf, requestCard: f.service.requestCard })`，已无自造转发 lambda；`:34` 的 `present: 1` 是真正的「文件存在」前提；`:49` `created=true`、`:53`/`:64` 替代名、`:65` 原图字节不变三条断言仍在。
- 实测（`node D:/tmp/b12-m2/907-probe.mjs`）：

```
AUTO created=false reason=local_complete
FORCE_ENDPOINT {"triggered":true,...,"taskId":1,"created":true}
TASKS=1
```

- 单跑末行：907 `# tests 1 / # pass 1 / # fail 0`；588 `# tests 4 / # pass 4 / # fail 0`。
- WARNING：`tests/integration/download/588-redownload-triggers.test.js:139-159` 的「已存在文件 + force」档实际是 `present: 0`——fixture `:68` 种下 `present: 0`，该档只把文件写到磁盘、未把 DB 的 `present` 改成 1；路由 `target.present !== 0 && !force` 因此本来就不会拦，`force` 在该档不承担作用。真正的「present=1 + force」覆盖在 907 `:34`，建议把 588 该档改名为「磁盘有文件但库记缺失」或补 `present: 1`。

### 884 · PF-056（PASS）

- `src/server/cover/generator.js:82-89`（`generateAndCache`）与 `:191-198`（`getCover`）仍是两处 `decodeProbe`，未收拢成一处。
- r1 报告的理由可验证：`tests/integration/import/783-cover-drain.test.js:25-26` 在 `generator.getCover({ workId: 1 })` 返回后立即断言 `generator.busyCount() === 1`；若抽公共 async 函数，`runSingle` 会被推迟一个微任务，`busyCount` 立刻为 0，783 变红。两处虽共用同一解码判定，但分别处在「生成前等待」与「入口同步入队」两个时序契约，不能视为同义可合并。
- 单跑末行：884 `# tests 1 / # pass 1 / # fail 0`；783 `# tests 1 / # pass 1 / # fail 0`。`busyCount` 契约未被破坏。
- 结论：不合并有真实契约依据；保留现状可接受。若未来去掉 783 的同步契约，再考虑收拢。

### 1074 · B11 旧前提守卫（PASS）

- `tests/unit/b11/1074-no-legacy-premises.test.mjs:22` 已从
  `/requestCard\(\{ workId: card\.workId, pageKey: card\.pageKey \}\)/`
  收窄为 `/requestCard\(\{/`，不再钉参数清单；文件仍在 `tests/unit/b11/`，文件名前缀 `1074-` 未变，seq 归属未变。
- 该行义务没有只剩弱正则：三项禁令由 `:13-15` 的真实源码扫描与 `:18-19` 的路由表扫描承担；「外部删除后主动重下成功须更新已下载状态」由
  `tests/integration/download/738-deleted-redownload.test.js:44-65` 的真实 SQLite、磁盘与下载链承担（`:47` present=0、`:57` 主动重下 created=true、`:61` present=1、`:64` badge 已下载）。
- 单跑末行：1074 `# tests 1 / # pass 1 / # fail 0`。

## 2. 授权范围核对

r2 报告声明「本轮 src 改动为零，唯一测试改动是 1074 行 22」；与工作树核对：

| 文件 | 本轮（r2）改动 | 归属判断 |
|---|---|---|
| `src/server/attribution/confirm.js` | 无（mtime 21:40，r1 落码） | r1 已申报；在原 M2 允许清单内 |
| `src/server/attribution/review.js` | 无（mtime 21:30，r1 落码） | r1 已申报；但**不在**原 M2 允许清单（清单只有 `confirm.js`），需主控确认 r1 是否另发扩范围 |
| `src/server/download/redownload.js` | 无（mtime 21:14，r1 落码） | r1 已申报；但**不在**原 M2 允许清单，需主控确认 r1 是否另发扩范围 |
| `src/server/cover/generator.js` | 无（mtime 21:48，r1 试改后回退） | 与上一批 B12 M2 已验收的两处判定一致，无本轮净新增行为 |
| 其余 `src` M 文件 | 无 | 11/27—11/28 存量，非本轮 |

结论：r2 本身 src 改动为零，与报告一致；工作树的 src 改动是 r1 已申报的 `confirm.js`／`review.js`／`redownload.js` 与回退后的 `generator.js`。唯一需要主控确认的是 r1 的 `review.js`／`redownload.js` 是否在原 M2 清单外另行获批（r1 报告写「全部落在清单内」，与原清单不符）。

## 3. FAIL 清单

- **F-01（seq 833）**：`src/server/attribution/confirm.js:104-105`（`confirmArtistLabel` 只在 `payload.dLabelCorrection === true` 时查证据）、`:41`（`isCorrectionItem` 对 `artist_label` 返回 false，`review.js:152-153` 顶层闸门不覆盖）、`src/web/review/item-model.js:76`（生产 UI 不发送 `dLabelCorrection`）。
  - 运行路径：`node D:/tmp/b12-m2/833-label-probe.mjs` → `LABEL_NOFLAG http=200 err= itemStatus=resolved mainArtistId=1 appliedConfirm=1`。
  - 关联：三条 `account_ownership` 负例与正例已闭合；残余是 `artist_label` 的 D 标签路径——闸门依赖调用方自报字段且生产不可达，无证据仍写绑定。

## 4. WARNING 清单

- W-01：`tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:10` 的 `acct-833` 不匹配 `isCorrectionItem` 的 subject 规则，该文件不验闸门。
- W-02：`src/server/attribution/confirm.js:188-189` 与 `src/server/attribution/review.js:152-153` 重复校验同一 `account_ownership` 不变量；`isCorrectionItem(item, payload)` 的 `payload` 未使用。
- W-03：`tests/integration/download/588-redownload-triggers.test.js:139-159` 的「已存在文件 + force」档实际 `present: 0`（fixture `:68`），未真正覆盖「present=1 + force」；该覆盖在 907 `:34`。
- W-04：r1 报告称 `review.js`／`redownload.js`「落在清单内」，与原 M2 允许清单不符；需主控确认 r1 扩范围。
- W-05：884 两处 `decodeProbe` 仍重复；本次不合并有 783 时序契约依据，但应把「两处不可合并」写进代码注释或测试名，避免后续误合并。

closed=3/4 FAIL=1
