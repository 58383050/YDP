# 第二阶段社团链接 L1 唯一红项分诊与 835 首作者测试纠偏

节省额度链｜Group 实际执行席｜BATCH=B03,B12｜SEQ=472,539,835

状态：测试纠偏完成；目标文件隔离实跑 3/3 绿、L0 PASS；产品只读；未构建、未跑全量、未提交；待主控 L1 复验。

## 结论

1. 主控 L1 `phase2-live-coverage-red/controller-l1-after-astra/validation.json` 的唯一失败 `tests/integration/identity/835-link-first-author.test.mjs:52` 是旧断言过时，不是产品回归。旧断言要求包括社团在内的每个候选都 `queued=true`，等于要求把社团写入个人 `binding_candidate` 队列。
2. 现行产品行为与裁决一致：社团候选独立展示、排第二、只作为勾选导入项；两个真实个人候选 501/502 才进入个人待确认队列；社团不创建个人 candidate/account，也不触发个人首次发现。
3. 本轮仅改 `tests/integration/identity/835-link-first-author.test.mjs`，产品、其他测试、构建物和运行库均未改。单文件 3 例全绿，L0 退出 0。

## 1. 红态与失败定位

隔离环境：`R275_DATA_DIR=artifacts/B03/circle-y123-20261218/phase2-circle-link-test-correction/data`，`R275_PORT=15390`。

```powershell
node --test --test-concurrency=1 tests/integration/identity/835-link-first-author.test.mjs
```

实际结果（`phase2-circle-link-test-correction/red-before.log`）：

- `tests 2`、`pass 1`、`fail 1`、`duration_ms 937.9984`、退出码 1。
- 失败：`835 coop work link never auto-binds a non-first personal author as owner`。
- 断言：`assert.ok(result.candidates.every((c) => c.queued === true))`，位置原文件 `:52`。

同一 COOP 输入的实际候选结构（`candidate-shape.json`）：

| 候选 | rank | evidence | 无目标画师时 | 传个人 artistId 时 |
|---|---:|---|---|---|
| `501 first` | 0 | `catalog_tag` + `work_credit` | 只返回候选 | `queued=true`、`candidateId=1` |
| `circle` | 1 | `catalog_tag` + `circle_tag` | 只返回候选 | 无 `queued`、无 `candidateId` |
| `502 second` | 2 | `catalog_tag` + `work_credit` | 只返回候选 | `queued=true`、`candidateId=2` |

数据库侧：个人待确认仅 `Y:501`、`Y:502` 两条 pending；`account` 为空；`society` 为空。也就是说，旧断言失败的唯一原因就是社团候选没有 `queued`，而这正是 Astra 社团独立修复的目的。

## 2. 规则依据

### 2.1 原始规则

- **seq 472 / G-CAND-493（源 `G_CURRENT_EFFECTIVE_CLEAN.json#index=472`）**：社团／创作团体是独立身份对象；成员画师保持各自独立身份；同名、同别名、相似头像、同标签、作品社团署名、同账号出现等单项线索，不能自动把社团与画师视为同一身份，也不能自动认定成员资格、作品作者或社团账号；证据不足保留未确认，不能编造社团、关系、账号或作品；社团独立建档不授予自动批量合并/拆分个人画师权限。
- **seq 539 / GM-003（源 `GM_F01.json#index=3`）**：对尚未绑定的同一画师跨平台账号，有强证据时可自动关联。
- **seq 540 / GM-004（源 `GM_F01.json#index=4`）**：强证据自动关联，证据薄弱则留待人工核对。
- **seq 835 / PF-007（源 `PF_CURRENT.json#index=7`）**：P 来源作者主页必须输入 UID/主页而非作品 PID；输入合法性和避免错误身份绑定的正确性要求。

539/540 的对象是“同一画师的个人跨平台账号”，不是社团。社团标签是社团身份证据，不是某个个人画师的待确认账号；把 circle 塞进个人队列会直接违反 472。

### 2.2 最新用户裁决

- 维护台账 `pending-user-requirements-20261219.md:147`：合作作品链接展示第一作者、第二作者、第三作者及其余作者、社团各自建表结果；排序第一作者最高、社团第二、其余个人作者按署名顺序；每项有勾选框，支持单选、多选、Ctrl+A；点击导入后一次性将选中的画师/社团分别按现有完整导入流程处理；待确认界面展示真实查证证据。
- 维护台账 `:148`：已确认社团跨站保留社团语义；实际作品归属按第一位个人画师，跳过社团。
- 维护台账 `:143`：其他类 Yande 站的社团标签即使列为 artist 仍跨站视为社团；禁止社团同时被错误登记为个人作者。

因此：

- 合作链接前端的“勾选/批量导入”契约依赖 `rank` 与 `evidence`，不依赖所有候选 `queued=true`。
- `queued/candidateId` 是“针对某个个人画师的 binding_candidate 待确认”语义；社团不是个人账号，不应有这两个字段。
- 若保留旧断言，实际会要求产品为社团生成个人候选，给后续“确认绑定”留下把社团登记成个人作者的错误路径。

## 3. 显示、选择、导入、既有目标与通知的实际核对

### 3.1 显示与选择

- `src/server/identity/link-credits.js:25-26`：排序固定为 `[...people.slice(0,1), ...groups, ...people.slice(1)]`，即首位个人 → 社团 → 其余个人，并写 `rank`。
- `src/server/identity/link-credits.js:20`：社团候选 evidence 带 `circle_tag`。
- `src/web/artist-panel/SearchCandidates.vue:92`：候选数大于 1 或存在 `rank` 即进入合作勾选模式；`:101` 按 `rank` 排序；`:32` 每项复选框；`:34` 显示“社团”；`:135-142` 逐项走 `importCandidate`。
- `src/web/misc-search/artist-search.js:204-207`：选择项只发送 `platform/accountUid/displayName`，不把社团伪装成个人账号 ID；`:209` 只读回执 `account`。

### 3.2 个人队列与社团独立

- `src/server/identity/identify.js:33`：无目标画师时只返回候选，不建队列。
- `src/server/identity/identify.js:36-37`：仅 `accountUid && !isCircleCredit(candidate)` 的个人候选走 `autoAssociate`；circle 原样返回。
- `src/server/identity/link-import.js:10-11`：`isCircleCredit` 只认 `circle_tag` evidence。
- `src/server/identity/link-import.js:18-34`：circle 走独立 `importSociety`，回执只有 `{artist_id, societyId}`，不虚构个人来源账号。
- `src/server/identity/link-import.js:23`：社团导入到个人 `artistId` 目标时抛出“社团与个人须分别建档，请为社团单独导入”。

实际探针（`candidate-shape.json`、`independence-probe.json`）：

| 场景 | 实际结果 |
|---|---|
| COOP + 个人目标 | 501/502 各 pending、`queued=true`、有 `candidateId`；circle 无 `queued/candidateId`；`account=[]`、`society=[]`、`artists=1` |
| circle 以 `createArtist:true` 单独导入 | 返回 `account.artist_id=2`、`account.societyId=1`；无个人 Y:circle account |
| 同一 circle 再导入 | `skipped=true`、同一 societyId；society 仍 1 条、个人 account 仍 0 条 |
| circle 以个人 artistId 导入 | HTTP 409，中文“社团与个人须分别建档，请为社团单独导入”；无 account/candidate/society/额外 artist |

### 3.3 已有个人关联目标

`independence-probe.json` 先预置目标画师的手工 `Y:501`，再提交 COOP + `artistId`：

- 原手工绑定仍只有 `Y:501` 一条，artist 1、`binding_origin=manual`；没有被社团覆盖。
- circle 仍为 `rank=1`、无 `queued/candidateId`。
- 个人候选 501/502 仍进入 pending。
- 观察：已经绑定到目标的 `Y:501` 仍会作为 pending 个人候选出现。这是既有 `autoAssociate` 弱证据路径的行为，不是本轮 circle 修复引入，也不影响社团独立性；本单未扩大范围修改个人队列规则，交主控按个人候选语义分诊。

### 3.4 通知影响

`notification-probe.json` 对 `createIdentifyRoutes` 注入 `publish`/`discoverArtist` 探针：

| 场景 | `publish` | `discoverArtist` |
|---|---|---|
| COOP + 个人目标（个人候选 queued） | `identity` 一次 | 无（没有 account） |
| circle 首次导入 | `identity` 一次 | 无（`account.societyId` 存在，`identify.js:63-64` 跳过个人发现） |
| circle 重复导入 | 无（`skipped=true`） | 无 |
| circle 以个人目标导入 409 | 无 | 无 |

结论：社团导入不会触发个人首次全量发现；个人 queued 候选仍正常触发身份面刷新。未发现通知侧回归。

## 4. 测试纠正内容

仅改 `tests/integration/identity/835-link-first-author.test.mjs`，6045 字节，未新增产品代码：

1. 头注释去掉“当前实现丢弃 circle 标签”的过期现状描述，改为锁定 835/539/540/472 的“首位个人 → 社团 → 其余署名”与社团独立队列契约。
2. 新增 `postRaw`，保留原 `post` 的 body 返回，供 409 负例读取 HTTP 状态。
3. 第一例：
   - 精确断言顺序 `['501', 'circle', '502']`；
   - 社团在第二顺位并带 `circle_tag`；
   - `rank` 严格递增（不锁具体 0/1/2 数值，保留实现调整空间）；
   - 未选择目标前所有候选无 `queued/candidateId`，不以搜索动作建个人队列。
4. 第二例：
   - 首位个人仍是 501；
   - 两个真实个人候选 501/502 各自 `queued=true` 且有正整数 `candidateId`；
   - 社团无 `queued/candidateId`，不生成个人 candidate；
   - 数据库仅 501/502 两条个人 pending；
   - `account=[]`、`society=[]`、`artists=1`，识别本身无副作用；
   - 重复识别后 personal candidateId 稳定、社团仍无个人 candidate。
5. 新增第三例：circle 以个人 artistId 导入返回 409 中文“社团与个人须分别建档，请为社团单独导入”，且 account/candidate/society/artist 均无新增。

保留的既有覆盖：

- `tests/integration/identity/835-circle-link-import.test.mjs:8-56` 已覆盖 circle-only 导入、独立社团/目录、重复导入幂等、不得伪装个人账号；本单未重复搬入。
- `tests/unit/b12/835-multi-candidate.test.mjs:63` 已覆盖“无目标画师时只返回候选、不建队列”；本单在 COOP/circle 组合上补强。
- `tests/unit/b12/1046-search-candidates-selection.test.mjs` 与 `SearchCandidates.vue` 已覆盖合作候选勾选/确认消费面。

## 5. 实际执行与结果

### 5.1 红态

```text
node --test --test-concurrency=1 tests/integration/identity/835-link-first-author.test.mjs
tests 2 pass 1 fail 1 duration_ms 937.9984
fail: 835 coop work link never auto-binds a non-first personal author as owner
assert.ok(result.candidates.every((c) => c.queued === true))
at tests/integration/identity/835-link-first-author.test.mjs:52
exit=1
```

证据：`red-before.log`、`red-before.exit.txt`。

### 5.2 绿态

同一隔离数据目录/端口复跑：

```text
node --test --test-concurrency=1 tests/integration/identity/835-link-first-author.test.mjs
✔ 835 coop work link ranks first personal author above circle and later signers
✔ 835 coop work link queues real personal authors, never auto-binds, circle stays independent
✔ 835 circle credit cannot be imported as a personal account of the coop target
tests 3 pass 3 fail 0 skipped 0 duration_ms 1546.783
exit=0
```

证据：`green-after.log`、`green-after.exit.txt`。

### 5.3 L0

```text
node tools/validate.mjs l0 --path tests/integration/identity/835-link-first-author.test.mjs --evidence artifacts/B03/circle-y123-20261218/phase2-circle-link-test-correction/l0
PASS git-diff-check (527 ms)
PASS git-diff-cached-check (156 ms)
PASS code-size — checked=1 limit=20000
PASS L0
durationMs=689, exit=0
```

证据：`l0/validation.json`、`l0/report.md`、`l0/logs/`。

### 5.4 差异

`git diff --no-index --ignore-cr-at-eol` 对比纠正前快照与当前文件：

```text
1 file changed, 67 insertions(+), 14 deletions(-)
```

证据：`before-835-link-first-author.snapshot.mjs.txt`（红态原文快照）、`test-correction.diff.patch`、`test-correction.diff.stat.txt`。

## 6. 五项最高要求独立核查

1. **功能完整**：3 例分别覆盖首位顺序、个人待确认/不自动绑定、社团独立展示与导入隔离、重复识别幂等、circle 以个人目标导入 409；红绿证据均在隔离环境实际运行。未丢 472 的“单项线索不得合并/不得编造账号”与最新裁决的“社团第二、勾选导入”。
2. **模块化**：只改测试；测试经既有 `identifyApp` HTTP 夹具和 `registerArtist` 公共面取值，不深引用产品内部字段；未新增 `extends`、全局/模块级可变状态或生产导出面。6045 字节，低于 20 KB。
3. **禁止补丁套补丁**：未改产品，未增加覆写/兼容层；现有唯一规则仍在 `identify.js:36-37`（circle 不走个人 autoAssociate）与 `link-import.js:18-45`（circle 独立 society 导入）；测试改为断言该单一规则。
4. **禁止给不存在的东西加判定**：未给产品加新校验、回退或不可达分支；第三例断言的是现有 409 保护，不是新造行为。
5. **必须留下良好的修改空间**：单文件、67 增 14 删；不锁 `rank` 具体数值，只锁顺序；circle-only 幂等与多个人候选已有测试不重复搬运；一个事实只在对应测试/报告出现。

## 7. 真实产品回归、观察与去向

- **未发现 Astra 社团修复引入的产品回归**：显示、排序、勾选、circle 导入、个人目标 409、重复导入、通知/个人发现均按现行裁决工作。
- **观察（非本轮 circle 回归）**：预置手工 `Y:501` 后，`identify` 仍会为该已绑定个人账号生成 pending 个人候选。该行为位于既有 `autoAssociate` 弱证据路径（`binding.js:197-225`），与本轮 circle 独立修复无关。若主控认为“已绑定个人账号不应再进入个人 pending”，应另立个人队列分诊/整改；本单未改产品，也未用测试把它固定为期望。
- **无新业务歧义**：旧断言与 472/最新裁决直接冲突，足以判定为测试过时；不需要用户再裁决。

## 8. 未执行与交接

- 未运行主控完整 L1 的 13 文件/59 例，未运行 L2/L3、全量 Node、浏览器 E2E、构建、生产或发布。
- 未修改产品、其他测试、`dist`、运行库或配置；未提交、未推送。
- 待主控 L1 复验原 59 例；若全绿，按授权继续第二阶段门禁。若主控认为上述“已绑定个人账号仍 pending”需要处理，另立个人候选范围分诊，不与本测试纠偏混同。

## 9. 证据清单

目录：`artifacts/B03/circle-y123-20261218/phase2-circle-link-test-correction/`

| 文件 | 内容 |
|---|---|
| `red-before.log` / `red-before.exit.txt` | 纠正前隔离红态与退出码 1 |
| `green-after.log` / `green-after.exit.txt` | 纠正后隔离 3/3 绿与退出码 0 |
| `l0/validation.json`、`l0/report.md`、`l0/logs/` | L0 PASS、diff 检查、20 KB 检查 |
| `candidate-shape.json` | 无目标/个人目标下的真实候选、待确认、account、society |
| `independence-probe.json` | circle 独立导入、重复导入、个人目标 409、既有目标手工绑定 |
| `notification-probe.json` | publish/discoverArtist 通知与个人发现影响 |
| `before-835-link-first-author.snapshot.mjs.txt` | 纠正前原文快照 |
| `test-correction.diff.patch` / `.stat.txt` / `.exit.txt` | 完整差异与统计 |
| `git-status-scope.txt` | 本轮仅测试文件与证据目录为未跟踪范围 |
