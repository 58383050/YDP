# 第二阶段候选测试合入及待确认机制补证

> 执行范围：B02、B03、B05、B12；seq 66、505、461、835、1098。  
> 本单只合入授权列明的测试文件并执行 L0、定向 Node/E2E 红绿与 S4 补证；未改产品、配置、运行库、共享 `dist` 或生产服务，未跑全量门禁、未重启、未提交/推送。  
> 结论：**部分合入，且不是阶段 PASS。** `835/66/1098` 定向绿；`source-manager` 保持 3 绿 2 红；`654/1046` 原红态可复现；S4 的 74 个 pending 只能确认“没有通用定时自动消减入口”，但聚合快照不足以区分“本应人工确认”与“有新可靠证据未自动推进”。

## 0. 结论先行

- 全量候选补丁不能覆盖当前共享树：`git apply --check artifacts/B03/circle-y123-20261218/phase2-final-gate-failure-triage-tests.patch` 退出 1，至少 10 个文件 hunk 冲突；未应用补丁、未覆盖并行改动。
- 实际只合入本单授权的 7 个测试文件，`git diff --stat` 为 7 files changed, 88 insertions(+), 53 deletions(-)。
- `461` Node 定向：7/7 绿；`835 + panel-shell`：16/16 绿（含 seq 66）；`1098`：4/4 绿。
- `source-manager`：3/5 绿、2 红；没有改 24 名称/回执语义，也没有改 25 的中文失败断言。
- `654/1046`：原用例保留，2/2 当前红态复现；未改产品。
- S4：T0/T5/T10/T15 的 `binding_candidate.pending` 均为 74（D 30、P 21、TWITTER 4、Y 19）；代码没有通用定时过期/自动删除入口，pending 只在实际证据确认、人工确认/否认或实际导入同账号时变化。74 是否全部合理，现有逐候选证据不足，不能为了降数强绑或让待办自动消失。

## 1. 合入边界与实际差异

### 1.1 共享树冲突

全量候选补丁的 `git apply --check` 失败，冲突报告覆盖：

`tests/e2e/account-buttons-visual.spec.js`、`tests/e2e/artist-panel/835-identify-search.spec.js`、`tests/e2e/artist-panel/panel-shell.spec.js`、`tests/e2e/artist-panel/row-state.spec.js`、`tests/e2e/artist-panel/source-manager.spec.js`、三个 `tests/e2e/dashboard/1098-*.spec.js`、`tests/e2e/waterfall/622-cover-failure-placeholder.spec.js`、`tests/e2e/waterfall/rotate-download.spec.js`、`tests/integration/artist-panel/461-verified-home-link.test.mjs`。

因此没有把候选补丁整包覆盖共享树；其他阶段补丁保持归档，不启动整改。

### 1.2 实际合入文件

| seq/文件 | 实际变化 | 结果 |
|---|---|---|
| `461` `tests/integration/artist-panel/461-verified-home-link.test.mjs` | 可信 Pixiv 最终主机 `www.pixiv.net/users/...` + 同 UID + 无 base origin，期望产出主页；非 Pixiv 主机仍为 `null`。修改点在 `:148-158`。 | Node 7/7 绿 |
| `835` `tests/e2e/artist-panel/835-identify-search.spec.js` | `pid555` 明确用户选择后 `binding_origin: 'manual'`；`yid777` 改为合作作品候选的 `candidate-checkbox`、`candidate-select-all`、`candidate-batch-import`；保留多候选人工选择、选择前不写账号、同站冲突提示、唯一候选等断言。修改集中在 `:35-185`。 | 6 例 E2E 绿 |
| `66` `tests/e2e/artist-panel/panel-shell.spec.js` | 种子平台统一为实际大写 `P/Y/D`，修正 66 精确检索夹具；不改产品。修改点在 `:15-29`。 | 2 例 E2E 绿（含 66） |
| `505` `tests/e2e/artist-panel/source-manager.spec.js` | 只合入两处已证实修正：候选证据文本做空白归一化；多候选场景断言真实 `candidate-checkbox` 入口。没有改 24 回执语义、25 `candidate_not_found` 中文断言。修改点在 `:177-196`。 | 3 绿 2 红，见 §3 |
| `1098` `tests/e2e/dashboard/1098-danbooru-cookie-import.spec.js` | 代理路由改为 pathname predicate，覆盖 `/port-accounts`、`/ports`、`/login`、`/login/:id`、`/login/:id/reopen`、`/ports/:id/account`，并保留 query string。`:26-28` | 1 例 E2E 绿 |
| `1098` `tests/e2e/dashboard/1098-pixiv-port-login-forbidden.spec.js` | 同上，补齐 `port-accounts`、Pixiv 登录和重开路径。`:30-32` | 1 例 E2E 绿 |
| `1098` `tests/e2e/dashboard/1098-port-account-note.spec.js` | 两个场景均保留 query string，并覆盖账号备注、更新和设置页解绑路径。`:27-29`、`:75-77` | 2 例 E2E 绿 |

### 1.3 保留的有效负例

- `461`：非 Pixiv 主机、错误 UID、作品回链仍不得变成已核实主页；没有把“无 base origin”本身扩大成“任意主机可识别”。
- `835`：多候选不得自动绑定或提前写账号；同站每类只能绑定一个账号；批量导入成功项保留、账号 UID 和目标画师关系均核对；唯一候选仍有单条确认路径。
- `1098`：端口账号、登录、重开、备注和 query string 均走真实同源端点；不把端口号或 URL 形态当业务结论。
- `source-manager`：24 的名称/回执语义和 25 的中文失败文案仍保留原断言；本单没有用改断言制造绿态。
- `654/1046`：原用例保留在 `tests/e2e/artist-panel/selection.spec.js:137-164`，本单只复现红态，不修产品也不改测试。

## 2. 实际验证

### 2.1 L0 与 CRLF 口径

默认 `git diff --check` 退出 1，命中 `source-manager` 和三个 `1098` 文件的 CRLF 行尾（不是内容空白）。仓库 `.gitattributes` 为 `* -text`，这些文件原本就是 CRLF；没有为通过检查把整文件转成 LF，以免制造大 diff。

使用临时 Git 环境变量 `core.whitespace=cr-at-eol` 后，L0 实际输出：

```text
PASS git-diff-check (294 ms)
PASS git-diff-cached-check (105 ms)
PASS code-size — checked=7 limit=20000
PASS L0
```

证据：`artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/l0/validation.json`。  
七个测试文件均通过 `node --check`，实际输出 `NODE_CHECK_PASS=7`。

运行入口：

```powershell
$env:GIT_CONFIG_COUNT='1'
$env:GIT_CONFIG_KEY_0='core.whitespace'
$env:GIT_CONFIG_VALUE_0='cr-at-eol'
node tools/validate.mjs l0 `
  --path tests/integration/artist-panel/461-verified-home-link.test.mjs `
  --path tests/e2e/artist-panel/835-identify-search.spec.js `
  --path tests/e2e/artist-panel/panel-shell.spec.js `
  --path tests/e2e/artist-panel/source-manager.spec.js `
  --path tests/e2e/dashboard/1098-danbooru-cookie-import.spec.js `
  --path tests/e2e/dashboard/1098-pixiv-port-login-forbidden.spec.js `
  --path tests/e2e/dashboard/1098-port-account-note.spec.js `
  --evidence artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/l0
```

### 2.2 Node 定向

`461`：

```powershell
node --test --test-concurrency=1 tests/integration/artist-panel/461-verified-home-link.test.mjs
```

实际：`tests 7`、`pass 7`、`fail 0`、`duration_ms 1029.8362`，退出码 0。  
日志：`artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/node/461-verified-home-link.log`。

S4 既有生命周期测试：

```powershell
node --test --test-concurrency=1 `
  tests/integration/identity/25-local-work-name-consensus.test.mjs `
  tests/integration/identity/25-pending-restart.test.mjs `
  tests/integration/identity/549-expired-candidate.test.mjs `
  tests/integration/identity/25-independent-pending.test.mjs `
  tests/integration/notifications/25-candidate-preview.test.mjs
```

实际：`tests 31`、`pass 31`、`fail 0`、`duration_ms 27895.6744`，退出码 0。  
日志：`artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/node/s4-candidate-lifecycle.log`。

其中 `549-expired-candidate` 证明的是“异步核实期间候选已变化，拒绝本次操作”，不是定时过期自动消减；`25-local-work-name-consensus` 和 `25-pending-restart` 证明强证据/重启机会可推进确认，但单作、重复内容、冲突和不同首位作者仍保持 pending。

### 2.3 E2E 绿组

`835 + panel-shell`：

```powershell
node tools/validate.mjs e2e `
  tests/e2e/artist-panel/835-identify-search.spec.js `
  tests/e2e/artist-panel/panel-shell.spec.js `
  --evidence artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/e2e-835-panel
```

实际：Playwright `expected=16`、`unexpected=0`、`flaky=0`；构建 21,782 ms，Playwright 21,223 ms，总 46,965 ms；退出码 0。  
其中包含 66 的“平台+稳定账号 UID 精确检索并定位”和 835 的 6 个识别/绑定场景。

`1098`：

```powershell
node tools/validate.mjs e2e `
  tests/e2e/dashboard/1098-danbooru-cookie-import.spec.js `
  tests/e2e/dashboard/1098-pixiv-port-login-forbidden.spec.js `
  tests/e2e/dashboard/1098-port-account-note.spec.js `
  --evidence artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/e2e-1098
```

实际：Playwright `expected=4`、`unexpected=0`、`flaky=0`；构建 19,205 ms，Playwright 14,286 ms，总 38,104 ms；退出码 0。

### 2.4 `source-manager` 红态

```powershell
node tools/validate.mjs e2e `
  tests/e2e/artist-panel/source-manager.spec.js `
  --evidence artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/e2e-source-manager
```

实际：Playwright `expected=3`、`unexpected=2`、`flaky=0`；退出码 1。两条红态仍为：

1. 回执语义（对应 24 的名称/回执要求）：期望包含 `已添加 甲 来源管理`，实际为 `已添加 新增来源查看画师`；位置 `source-manager.spec.js:92`。
2. 失败文案（对应 25 的中文失败断言）：期望 `/确认(未生效|失败)/`，实际 `candidate_not_found`；位置 `source-manager.spec.js:203`。

本单只合入 505 已证实的空白归一化和真实复选框入口，未强改上述两条业务断言。证据：`phase2-final-triage-test-integration/e2e-source-manager/logs/playwright.log` 与 `validation.json`。

### 2.5 `654/1046` 原红态复现

```powershell
node tools/validate.mjs e2e `
  tests/e2e/artist-panel/selection.spec.js `
  --evidence artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/e2e-selection-red `
  -- --grep "654 solo|1046 target"
```

实际：Playwright `expected=0`、`unexpected=2`、`flaky=0`；退出码 1。

- `654 solo`：期望 `["/api/waterfall"]`，实际多出 `"/api/artist-panel"`、`"/api/waterfall/refresh"`（`selection.spec.js:152`）。
- `1046 target`：期望请求 `artistId` 为目标 id（`"1"`），实际为 `null`（`selection.spec.js:163`）。

原用例保留，未改产品；这是当前基准事实，不是本单新引入回归。

## 3. S4 待确认 74 机制补证

### 3.1 聚合事实

| 快照 | pending 总数 | 平台分布 |
|---|---:|---|
| T0 | 74 | D=30, P=21, TWITTER=4, Y=19 |
| T5 | 74 | D=30, P=21, TWITTER=4, Y=19 |
| T10 | 74 | D=30, P=21, TWITTER=4, Y=19 |
| T15 | 74 | D=30, P=21, TWITTER=4, Y=19 |

数据源：`artifacts/B03/circle-y123-20261218/phase2-final-live/T0.json`、`T5.json`、`T10.json`、`T15.json`。  
`t10-independent/live-db.json` 的 `live.candidates` 只有 `platform/status/n` 三列，没有每个候选的证据种类、证据年龄、通知就绪状态或人工处理状态。

### 3.2 代码中的实际状态转换

- `src/server/identity/startup-arbitration.js:158-159`：只有 `independent || unanimous` 的强证据分支调用 `autoAssociate`，创建后把旧 pending 行设为 `confirmed`。
- `src/server/identity/binding.js:197-211`：`queueCandidate` 只新增或合并 pending 证据。
- `src/server/identity/binding.js:214-224`：单笔 `autoAssociate` 只在强证据时写绑定；弱证据仍入候选队列。
- `src/server/identity/binding.js:244-260`：人工确认写入绑定并设为 `confirmed`。
- `src/server/identity/binding.js:265-270`：人工否认设为 `denied`，不会为了降数自动建画师。
- `src/server/identity/candidate-review.js:6-17`：只写 `binding_review_ready` 事件供通知面展示，不改候选状态。
- `src/server/identity/candidate-reads.js:32-47`：`listPending` 是只读通知投影，不改数据库。
- `src/server/identity/link-import.js:68-69`：只有实际导入同一平台/UID 时才确认对应 pending 候选。
- `src/server/identity/repository.js:337-338`：`setCandidateStatus` 是通用状态写入；未发现独立的定时过期、超时自动消失或后台批量清理路径。

### 3.3 现有测试的红绿与解释

§2.2 的 31/31 绿说明：

- 强证据、重启后的有效核查可以推进确认；
- 单作、重复内容、不同首位作者、冲突和已否认候选仍保留 pending/denied；
- `549-expired-candidate` 的“过期”语义是异步操作期间候选变化后的拒绝，不是定时过期。

### 3.4 证据缺口与结论

- 没有发现通用的定时自动消减入口，因此“74 不减”本身不等于产品卡死，也不能证明所有 74 个候选都应该继续等待。
- 现有聚合数据无法区分两类项目：**本应人工确认**（证据不足、冲突、不同首位作者）与**已有新可靠证据但未被自动推进**（可能缺少对应来源、重试或证据合并）。
- 本单禁止访问生产库和凭据，未对真实候选逐行取证；这是证据缺口，不是可以强制绑定、批量否认或让用户待办自动消失的理由。
- S4 结论保持观察：`74` 不作为 PASS 结论，也不作为产品缺陷结论；后续需有逐候选的证据/年龄/就绪状态或经批准的生产只读快照才能分流。

## 4. 待裁决与未收口项

1. **24 名称/回执语义**：期望 `已添加 甲 来源管理` 与实际 `已添加 新增来源查看画师` 的差异仍需用户裁决是产品文案修正还是测试预期修正；本单未改。
2. **25 中文失败断言**：`candidate_not_found` 仍是英文码，当前测试期望中文 `/确认(未生效|失败)/`；需裁决产品文案或测试边界；本单未改。
3. **S4 逐候选补证**：需增加逐候选证据、年龄、通知就绪、人工确认/否认状态或批准受控只读取样；当前只有聚合快照，不能判定 74 的最终正确数量。
4. **654/1046**：当前红态已复现，原测试保留；等待明确授权后再决定产品整改或测试纠偏，本单不改。
5. 其他阶段已归档问题不因本单启动整改；没有跑全量门禁、没有重启生产、没有发布。

## 5. 五项最高要求核查（本单范围）

- **功能完整**：授权文件均有实际命令、退出码和证据；`source-manager` 两条红态、S4 证据缺口和 `654/1046` 红态均如实登记，没有用历史 PASS 冒充当前绿态。由于仍有明确的待裁决红态，**不能宣称五项整体 PASS**。
- **模块化**：本单只改测试；未新增 `extends`、`@state-holder` 或产品模块状态。七个测试文件均小于 20 KB，L0 已核查。
- **单一规则**：未在产品中增加覆写、旁路或兼容层；测试按当前真实 UI/端点校正，24/25 未用改断言掩盖差异。
- **禁止给不存在的东西加判定**：仅使用现有 `candidate-checkbox`、`candidate-batch-import`、端口账号和 query string 入口；没有新增无调用方的产品公开面。
- **修改空间**：改动集中在七个授权测试文件，共 88/53 行增删；没有整文件换行转换、没有批量暂存、清理或夹带其他阶段改动。

## 6. 证据与主控入口

- L0：`artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/l0/validation.json`
- Node 461：`artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/node/461-verified-home-link.log`
- S4：`artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/node/s4-candidate-lifecycle.log`
- E2E 835/66：`artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/e2e-835-panel/validation.json`
- E2E 1098：`artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/e2e-1098/validation.json`
- E2E source-manager：`artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/e2e-source-manager/validation.json`
- E2E 654/1046：`artifacts/B03/circle-y123-20261218/phase2-final-triage-test-integration/e2e-selection-red/validation.json`
- 派单 strict 校验：`PASS ... five-lines=11`、`PASS ... scope BATCH=B02,B03,B05,B12 SEQ=66,505,461,835,1098 MUTATE=8 条`、`PASS ... method-words=0`。
- 主控 L1 可从 `tests/integration/artist-panel/461-verified-home-link.test.mjs`、`tests/e2e/artist-panel/835-identify-search.spec.js`、`tests/e2e/artist-panel/panel-shell.spec.js`、三个 `1098` spec 的授权路径进入；E2E 已按独立数据目录、动态端口和隔离构建执行。

共享树当前还有大量并行未提交/未跟踪改动；本单没有批量暂存、清理、提交或覆盖这些内容。报告落盘后由结束事件通知主控。
