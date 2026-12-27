# B03 · 第二阶段 group 独立定向验证报告（2026-12-19）

- **角色**：`group/group`（Magpie high，第二阶段独立定向验证）。
- **仓库基线**：`main...origin/main`，HEAD `7562eb7`。工作树存在大量并行未提交改动；本报告只核查本轮 astra 交付的 14 个产品文件及指定测试，不清理、不暂存、不覆盖其他任务改动。
- **允许写入**：仅 `artifacts/B03/circle-y123-20261218/report-group-phase2-targeted-green.md` 与 `artifacts/B03/circle-y123-20261218/phase2-targeted-green-contract.json`。
- **边界**：未改产品代码、未改测试、未构建 `dist`、未启动生产服务、未操作生产库、未提交推送、未派发其他席位、未轮询；未扩展链接导入或杂图反查。测试只读，所有运行使用独立 `R275_DATA_DIR` 并清空代理环境变量。
- **依据**：`pending-user-requirements-20261219.md` 第二阶段用户裁定 1B/2/3A、`report-group-phase2-tests-red.md`、`report-astra-phase2-product-remediation.md`、`report-group-phase2-test-inventory.md`。

---

## 0. 判据（最高要求五项原文照抄，源 `AGENTS.md`「最高要求」）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

---

## 1. 本轮范围、隔离方式与执行方法

### 1.1 本轮 astra 产品改动范围（14 文件，均 < 20 KB）

| 文件 | 字节 | 主要职责 |
|---|---:|---|
| `src/web/artist-panel/SearchCandidates.vue` | 6931 | 显示后端候选确认错误 |
| `src/web/shell/BindingCandidateDialog.vue` | 5997 | `manual_split` 提示及保留/拆分双按钮 |
| `src/server/platform/adapters/gallery-booru.js` | 2249 | 区分作品署名查证与 profile 名字索引 |
| `src/server/identity/input-resolve.js` | 17252 | 验证模式保留逐标签对应关系 |
| `src/server/wiring/startup-identity.js` | 11491 | profileRequester 传 `profile: true` |
| `src/server/identity/discovery-requests.js` | 3647 | 只保留首位个人作者候选，其余入 `participants` |
| `src/server/identity/account-guard.js` | 911 | 排除仅参与候选的人工确认 |
| `src/server/identity/artist-links.js` | 8522 | 主页反查跳过仅参与候选 |
| `src/server/identity/startup-discovery.js` | 19797 | 完整轮读取与目录证据汇合 |
| `src/server/identity/credit-import.js` | 9551 | 手动账号保护、拆分候选与事务提交 |
| `src/server/identity/candidate-reads.js` | 2098 | `PARTICIPANT` 与 `onlyParticipation` |
| `src/server/identity/startup-arbitration.js` | 9274 | 首位署名仲裁与独立作品计数 |
| `src/server/identity/binding.js` | 19792 | 唯一绑定写入、同站中文 409、候选确认 |
| `src/server/identity/split-candidate.js` | 10093 | 明确拆分、过期复核、迁图事务 |

### 1.2 隔离与命令模板

每次测试均在仓库根执行，使用全新临时数据目录并清空代理环境变量；未复制生产数据：

```powershell
'HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy' |
  ForEach-Object { Remove-Item -Path "Env:$_" -ErrorAction SilentlyContinue }
$env:R275_DATA_DIR = Join-Path $env:TEMP ('r275-phase2-targeted-' + [guid]::NewGuid().ToString('N'))
node --test <测试文件>
```

Node 版本 `v24.21.0`。逐文件运行并分别记录退出码；以下计数均为实际 `node --test` 输出，不以最后一条命令覆盖前一条。

---

## 2. 红态 11 文件 91 项复跑

**总计：91 项，87 pass / 4 fail。** 失败只在 2 个文件：`549-general-circle-identity.test.mjs` 1 项、`1098-startup-source-discovery.test.mjs` 3 项。

| 测试文件 | 实际结果 | 退出码 |
|---|---|---:|
| `tests/integration/identity/472-site-circle.test.mjs` | 7/7 pass | 0 |
| `tests/integration/identity/549-general-circle-identity.test.mjs` | 15 pass / 1 fail | 1 |
| `tests/integration/identity/25-startup-throughput.test.mjs` | 6/6 pass | 0 |
| `tests/integration/identity/25-coop-first-author.test.mjs` | 5/5 pass | 0 |
| `tests/integration/identity/551-multi-account.test.mjs` | 7/7 pass（约 27.6s） | 0 |
| `tests/integration/identity/1098-startup-source-discovery.test.mjs` | 14 pass / 3 fail | 1 |
| `tests/integration/identity/539-startup-unbound.test.mjs` | 6/6 pass | 0 |
| `tests/integration/identity/539-external-profiles.test.mjs` | 3/3 pass | 0 |
| `tests/integration/platform/212-shared-image-routing.test.mjs` | 12/12 pass | 0 |
| `tests/integration/platform/594-gallery-native.test.mjs` | 6/6 pass | 0 |
| `tests/unit/b12/835-compact-prefix-inputs.test.mjs` | 6/6 pass | 0 |

### 2.1 失败详情与精确位置

#### F-1 `549-general-circle-identity.test.mjs:96`

- 用例：`538 548 497 manual binding is preserved and is not auto-split`（第 70 行）。
- 第 90 行行为断言已通过，诊断实际输出：

```json
{"changed":false,"assigned":[],"discovered":[]}
```

- 第 96 行失败：

```text
TypeError: Provided value cannot be bound to SQLite parameter 1.
    at Object.getAccount (src/server/identity/repository.js:182)
    at TestContext.<anonymous> (tests/integration/identity/549-general-circle-identity.test.mjs:96)
```

- 实际/期望差别：测试第 78 行把 `repo.addAccount(...)` 的数字返回值存入 `manualAccount`，第 96–97 行再使用 `manualAccount.id`，实际参数为 `undefined`。`src/server/identity/repository.js:179` 返回数字 ID。
- 判断：**测试取值问题，不是手动绑定保护失败**。建议保存数字 ID 后直接 `getAccount(manualAccount)`，或从 `repo.listAccounts(owner)` 取回该账号；不要改仓储接口。业务行为证据：第 90–92 行已证明手动账号未自动迁出。

#### F-2 `1098-startup-source-discovery.test.mjs:58`

- 用例：`1098 disputed authors stay candidates; manual confirmation enrolls once and existing manual ownership survives`。
- 实际候选：`[[2,'101'],[2,'102'],[1,'101']]`。
- 期望候选：`[[1,'101'],[1,'102'],[2,'101'],[2,'102']]`。
- 差别：旧预期要求多作者作品中的非首位个人作者 `102` 也进入候选；当前只保留首位个人作者 `101`。第 62 行仍按 `artist_id === ambiguous && account_uid === '102'` 选取人工确认对象。
- 判断：与裁定 2「非第一顺位个人画师的参与署名不能作为两份独立自动绑定证据」方向一致，属于**旧测试预期待更新**。若保留“人工确认 `102`”的测试目的，应调整 fixture，使 `102` 在某作品中成为首位个人作者，而不是放宽候选集合。

#### F-3 `1098-startup-source-discovery.test.mjs:150`

- 用例：`1098 F-02 D candidates are visible while the P failure awaits retry`。
- 实际候选：`['101']`；期望：`['101','102']`（第 150、159 行同类断言）。
- 差别：`D_51` 的标签为 `'one two'`，当前只保留首位个人作者 `101`，旧断言仍期待第二作者 `102` 也作为候选。
- 判断：与裁定 2 一致，属于**旧测试预期待更新**；应同步调整两处断言。

#### F-4 `1098-startup-source-discovery.test.mjs:314`

- 用例：`1098 F-08 ambiguity on D leaves P independent`。
- 实际：`[['D','101']]`；期望：`[['D','101'],['D','102']]`。
- 差别：同为 `D_51` 多作者作品只保留首位个人作者。
- 判断：与裁定 2 一致，属于**旧测试预期待更新**。

### 2.2 红态转绿核对

- 原红态报告 12 项失败所对应的行为断言均已转绿：`549-general` 的手动保护行为及 3 条中文 409 断言、`25-coop-first-author` 4 项、`1098-startup-source-discovery:362` 的 D 多标签首位作者绑定、`594-gallery-native:128` 的 G/R34 名字桥、`835-compact-prefix-inputs` 2 条中文 409/选择保持断言。
- `549-general` 手动保护用例仍在第 96 行失败，但失败原因已定位为测试把数字 ID 当对象；第 90 行行为断言实际通过。
- `25-startup-throughput` 两条冲突诊断实际输出：

```json
{"requests":8,"authors":1,"status":"confirmed","events":1}
{"requests":9,"authors":2,"status":"pending","events":0}
```

- `594-gallery-native` 定向用例 `25 only a single matching artist tag supplies a first-party bridge` 1/1 pass；`byName('other') === []` 已转绿。

---

## 3. 相邻 29 文件复跑

**总计：217 项，214 pass / 3 fail。** 26 个文件全绿；3 个文件各有 1 项失败，分别见下。

### 3.1 全绿文件（26 个）

| 测试文件 | 结果 |
|---|---:|
| `tests/integration/identity/1098-firstparty-multiple.test.mjs` | 2/2 pass |
| `tests/integration/identity/1098-startup-independent-platforms.test.mjs` | 9/9 pass |
| `tests/integration/identity/1098-again-backlinks.test.mjs` | 8/8 pass |
| `tests/integration/identity/1098-c28-shared-target-backlinks.test.mjs` | 1/1 pass |
| `tests/integration/identity/1098-c28-local-work-promotion.test.mjs` | 2/2 pass |
| `tests/integration/identity/1098-c28-link-arbitration.test.mjs` | 15/15 pass |
| `tests/integration/identity/1098-artist-links.test.mjs` | 13/13 pass |
| `tests/integration/identity/1098-batch-rename-y-name.test.mjs` | 3/3 pass |
| `tests/integration/identity/binding.test.js` | 13/13 pass |
| `tests/integration/identity/routes.test.js` | 9/9 pass |
| `tests/integration/identity/conflicts.test.js` | 12/12 pass |
| `tests/integration/identity/25-folder-discovery.test.mjs` | 22/22 pass |
| `tests/integration/identity/25-empty-folder.test.mjs` | 4/4 pass |
| `tests/integration/identity/25-pending-restart.test.mjs` | 3/3 pass |
| `tests/integration/identity/25-real-pending-shapes.test.mjs` | 3/3 pass |
| `tests/integration/identity/25-partial-profiles.test.mjs` | 2/2 pass |
| `tests/integration/identity/25-selected-profiles.test.mjs` | 4/4 pass |
| `tests/integration/identity/25-profile-retry.test.mjs` | 3/3 pass |
| `tests/integration/identity/25-independent-pending.test.mjs` | 8/8 pass |
| `tests/integration/identity/25-independent-backlinks.test.mjs` | 3/3 pass |
| `tests/integration/identity/1098-yande-corroboration.test.mjs` | 10/10 pass |
| `tests/integration/identity/549-split-discovery.test.mjs` | 3/3 pass |
| `tests/integration/identity/549-auto-credits.test.mjs` | 1/1 pass |
| `tests/integration/identity/549-independent-files.test.mjs` | 16/16 pass |
| `tests/integration/identity/472-coop-waterfall.test.mjs` | 14/14 pass |
| `tests/unit/b12/835-multi-candidate.test.mjs` | 2/2 pass |

### 3.2 失败文件（3 个）

#### A. `tests/integration/identity/25-startup-jobs-pending.test.mjs`

- 结果：2 pass / 1 fail，退出码 1。
- 用例：`25 startup jobs recheck 159 pending Y artists before the first unrelated backlink scan`。
- 失败位置：第 59 行，`assert.equal(atTail, 0)`，实际 `1 !== 0`。
- 诊断实际输出：

```json
{"atTail":1,"published":159,"links":159,"pending":0}
```

- 实际/目标差别：请求 tail 工作 `9999999` 时仍有 1 个 pending 画师；最终 pending 为 0，published/links 均为 159。
- 代码线索：`src/server/identity/startup-discovery.js:184-186` 将非 P 的 direct-only 读取从 `local.samples` 改为 `local.all`，可能使当前画师额外 tail 样本在 pending 尚未清空时提前请求；相关文件为 `startup-samples.js`、`startup-arbitration.js`、`startup-jobs.js`。
- 判断：现有证据更支持“测试时序预期 / 新取样行为”差异，**尚不能确认是产品回归**。是否要求 `atTail === 0` 的严格顺序需主控/用户裁决；不得直接判绿或判产品 bug。

#### B. `tests/integration/identity/25-local-work-name-consensus.test.mjs`

- 结果：9 pass / 1 fail，退出码 1。
- 用例：`25 / 540 preserve manual confirmation for conflict`。
- 失败位置：第 60 行，期望 `repo.listAccounts(id) === []`，实际已自动绑定：

```js
{
  account_uid: '50519',
  artist_id: 1,
  binding_origin: 'auto',
  catalogTag: 'beanowl',
  displayName: 'beanowl',
  bindingEvidence: [
    { kind: 'catalog_tag', tag: 'beanowl' },
    { kind: 'local_work_author', source: 'Y', workId: '1080184' },
    { kind: 'local_work_author', source: 'Y', workId: '1080187' }
  ]
}
```

- 实际/目标差别：fixture 中两个 Y 作品均为 `tags: 'beanowl other'`；`beanowl` 是首位个人作者，`other` 是第二作者；`extra()` 返回 `other` 的冲突账号 `{id:7,name:'other'}`。按裁定 2，两张作品首位个人作者一致，当前绑定 `beanowl` 可能符合新裁定；旧断言要求人工确认。
- 判断：**业务歧义留主控裁决**。若测试意图是验证“冲突不得自动绑定”，应调整 fixture 使首位作者不一致或加入另一条有效冲突证据；不得为迁就实现随意放宽旧断言。

#### C. `tests/integration/identity/1098-cross-source-discovery.test.mjs`

- 结果：18 pass / 1 fail，退出码 1。
- 用例：`1098 reverse-search hits require image and Y author verification (ambiguous-author)`。
- 失败位置：第 73 行：
  - expected：`[['P','610','auto']]`
  - actual：`[['P','610','auto'],['Y','710','auto']]`
- fixture：Y 作品 72 的 `tags` 为 `'y_artist other'`，首位个人作者为 `y_artist`；旧测试把 `ambiguous-author` 视为不得绑定 Y。
- 判断：按裁定 2，非首位 `other` 不能作为自动证据，但首位 `y_artist` 在两张作品中的证据可能足以绑定；是否仍应因合绘 / `ambiguous-author` 阻断需主控裁决。**不得直接判绿**。

### 3.3 定向确认（属于上述文件的子集，不重复计数）

- `25-startup-throughput.test.mjs` 两条冲突用例 2/2 pass，诊断：

```json
{"requests":8,"authors":1,"status":"confirmed","events":1}
{"requests":9,"authors":2,"status":"pending","events":0}
```

- `594-gallery-native.test.mjs` 的 `25 only a single matching artist tag supplies a first-party bridge` 1/1 pass。

---

## 4. 通知、候选补充测试与组件只读检查

### 4.1 已提交测试复跑（4 文件，14/14 pass）

| 测试文件 | 结果 | 退出码 |
|---|---:|---:|
| `tests/unit/web/1046-binding-candidate-entry.test.js` | 3/3 pass | 0 |
| `tests/integration/notifications/25-candidate-preview.test.mjs` | 8/8 pass | 0 |
| `tests/integration/notifications/1046-artist-display.test.mjs` | 1/1 pass | 0 |
| `tests/integration/notifications/1046-binding-candidate-view.test.js` | 2/2 pass | 0 |

### 4.2 前端组件只读装载核查（非新增测试文件）

使用现有 `tests/unit/web/_notification-sfc.js` 的 `loadSfc` 只读装载组件，验证调用行为：

- `BindingCandidateDialog.vue` 构造 `manual_split` 候选后：`manualSplit === true`；`accept()` 调用 `confirm(9)`；`deny()` 调用 `deny(9, true)`。实际输出：

```json
[["confirm",9],["deny",9,true]]
```

- `SearchCandidates.vue` 的 `confirm()` 错误显示：404 payload `{"error":"candidate_not_found"}` 得到 `error === "candidate_not_found"`；409 payload `{"error":"一个画师文件夹仅支持绑定一条类danbooru建表结果"}` 得到对应中文错误。
- 结论：组件逻辑与调用链已核对，但**没有已提交的 `manual_split` 双按钮专门测试，也没有精确中文 409 前端断言测试**；因此仅作辅助证据，不能将缺失用例判绿。

---

## 5. 逐项功能核验

状态口径：**通过**＝有实际通过的定向测试；**部分/未验证**＝核心实现已核对但缺少指定用例或存在业务歧义；**未验证**＝无实际可运行证据，不判绿。

| 核验项 | 结果 | 实际证据与代码位置 | 未覆盖/待裁决 |
|---|---|---|---|
| 1B 手动绑定遇自动拆分保护 | **通过（行为）** | `credit-import.js:33-48,157-165` 对手动账号只发 `manual_split` 候选；`549-general-circle-identity.test.mjs:90` 诊断 `{"changed":false,"assigned":[],"discovered":[]}` | 同文件第 96 行因测试把数字 ID 当对象失败，属测试取值问题 |
| 1B 通知双按钮 | **部分** | `BindingCandidateDialog.vue:23-32,67-68` 显示“手动绑定账号”“保留手动绑定/确认拆分”；确认走 `/confirm`，拆分走 `/deny` + `createIndependentArtist:true`；只读装载调用输出 `[["confirm",9],["deny",9,true]]` | 无 committed `manual_split` 双按钮专门测试；无完整通知 UI 流程测试 |
| 过期候选拒绝 | **未验证** | `split-candidate.js:89,118,180,184,199` 有 `source_changed` / `candidate_changed` 检查；`binding.js:274-275` 复核 `manual_split` 原账号归属 | 无过期候选专门测试；不能判绿 |
| 重复扫描与迁图回滚 | **部分** | `549-independent-files.test.mjs` 16/16 pass（SQLite trigger 失败注入回滚、占用 `.mpkg` 保留、目录冲突保留）；`549-general-circle-identity.test.mjs:209-210` 重复 `splitLocal` 幂等；`549-independent-files.test.mjs:43-44` 重复 startup split；`split-folder.js:66-70` 逆序回滚 | 无 `manual_split` 专用失败注入/回滚测试；无独立“重复扫描不重复通知/候选”断言 |
| Y 首位作者不同继续查 | **部分** | `25-coop-first-author.test.mjs` 5/5 pass，覆盖 D 不同首位作者继续核查后绑定；`startup-arbitration.js:27-33,103-165` 首位署名与独立作品计数 | 缺 Y 站首位作者不同继续查专门用例 |
| 3A 两候选选择 | **通过（领域）；部分（UI）** | `551-multi-account.test.mjs` 7/7 pass，覆盖两候选 pending、已有第一绑定不被覆盖；`binding.js` / `routes.js` 提供确认路径 | 缺用户从两候选选择确认的 UI 流程测试 |
| 拒绝后选择保持 | **部分** | `835-compact-prefix-inputs.test.mjs` 6/6 pass，覆盖冲突后选择保持、删除后重绑保持未勾选；`835-multi-candidate.test.mjs` 2/2 pass | 缺 deny 候选后勾选保持的专门断言 |
| 跨站冲突 | **通过** | `25-startup-throughput.test.mjs` 6/6 pass，诊断显示单作者 confirmed、双作者 pending 且 events=0；`1098-cross-source-discovery.test.mjs` 18 pass | 同文件 `ambiguous-author` 1 项业务歧义留主控（见 3.2 C） |
| 一手站多账号 | **通过** | `551-multi-account.test.mjs` 7/7、`539-external-profiles.test.mjs` 3/3、`1098-firstparty-multiple.test.mjs` 2/2 pass | 无额外阻塞 |
| G/R34 姓名桥 | **通过** | `gallery-booru.js:30-36` 仅 `profile: true` 时禁止标签名 fallback；`startup-identity.js:38-45` profileRequester 传 `profile:true`；`594-gallery-native.test.mjs` 6/6、`212-shared-image-routing.test.mjs` 12/12 pass | 无额外阻塞 |
| 同站拒绝中文提示 | **部分** | `binding.js:104-125,358-362` 统一 `CATALOG_LIMIT` 中文 409；`549-general`、`835-compact-prefix-inputs` 相关断言均通过；`SearchCandidates.vue:113` 显示后端 `payload.error` | 无 committed 前端精确中文 409 断言；`split-candidate.js:130` 自动拆分路径仍抛通用 `artist_folder_conflict`，需主控决定是否补验 |

---

## 6. 测试取值与旧预期疑点（仅证据与具体修正建议）

1. **`549-general-circle-identity.test.mjs:78,96-97`**：`repo.addAccount()` 在 `src/server/identity/repository.js:179` 返回数字 ID，测试却取 `.id` 导致 SQLite 绑定 `undefined`。建议保存数字 ID 并直接传入 `getAccount()`，或从 `repo.listAccounts(owner)` 重新取得账号行；不改仓储接口。
2. **`1098-startup-source-discovery.test.mjs:58-62,150,159,314`**：旧预期把多作者作品中的非首位作者 `102` 也列为候选；当前实现只保留首位个人作者 `101`。建议按裁定 2 更新候选集合为仅首位作者，并同步第 62 行人工确认对象；若该用例必须测试确认 `102`，应改 fixture 让 `102` 成为某作品的首位个人作者。
3. **`25-local-work-name-consensus.test.mjs:60`**：`conflict` fixture 的两张 Y 作品首位个人作者均为 `beanowl`，当前自动绑定 `beanowl` 与裁定 2 可能一致。建议主控先确认“合绘第二作者是否仍构成冲突”，再决定更新断言或调整 fixture 使首位作者不一致；不得仅改断言迁就实现。
4. **`1098-cross-source-discovery.test.mjs:73`**：`ambiguous-author` fixture 的 Y 标签为 `'y_artist other'`，首位作者 `y_artist` 当前被自动绑定。按裁定 2 非首位 `other` 不应成为证据，但是否仍因合绘/ambiguous-author 阻断需主控裁决；若应阻断，应调整 fixture 或补充证据，若不应阻断则更新 expected 为含 Y 绑定。
5. **`25-startup-jobs-pending.test.mjs:59`**：诊断 `{"atTail":1,"published":159,"links":159,"pending":0}`；`startup-discovery.js:184-186` 对非 P 的 direct-only 读取改用 `local.all`，可能使 tail 样本提前请求。建议主控确认“pending 清空前不得请求 tail”是否为硬要求；若是，需作为产品/调度问题继续定位，若否，更新时序断言并保留最终 `pending=0`、`published=159`、`links=159` 等有效断言。

以上 1–2 项已有充分测试/代码证据支持修正；3–5 项涉及业务时序或合绘语义，留主控裁决，不擅自改测试或判产品失败。

---

## 7. 缺失用例与未验证边界（不得判绿）

1. **1B 双按钮 UI**：只有组件只读装载调用证据，无 committed `manual_split` 双按钮测试，无完整通知 UI 流程测试。
2. **过期候选**：`split-candidate.js` 的 `source_changed` / `candidate_changed` 分支无专门测试。
3. **迁图回滚**：普通拆分/拒绝有失败注入回滚测试；`manual_split` 路径缺专用失败注入回滚测试。
4. **重复扫描**：有幂等/复用部分断言，无独立“重复扫描不重复通知/候选”边界测试。
5. **Y 首位作者不同继续查**：`25-coop-first-author` 覆盖 D 站；缺 Y 站对应用例。
6. **3A 两候选选择 UI**：领域层覆盖两候选 pending 与已有绑定不被覆盖；缺用户从两候选选择确认的 UI 流程测试。
7. **拒绝后选择保持**：`835` 覆盖冲突后选择保持、删除重绑保持未勾选；缺 deny 候选后勾选保持的专门断言。
8. **前端同站中文错误**：`SearchCandidates.vue` 只读检查可显示后端错误；无 committed 精确中文 409 断言。现有 `tests/e2e/artist-panel/source-manager.spec.js:198` 只匹配 `/确认(未生效|失败)/` 且使用 mock 路由。
9. **`split-candidate.js:130` 自动拆分冲突分支**：`if (result.queued) throw conflict('artist_folder_conflict')` 可能绕过中文 `CATALOG_LIMIT`，现有测试未覆盖该特定自动拆分路径；需主控决定补验或整改。
10. **非本阶段范围**：链接导入与杂图反查未扩展、未验证，不得由本报告推导为通过。

---

## 8. 最高五项、直接调用方与结构核查

### 8.1 最高五项逐项结论

1. **功能完整：部分通过。** 1B 手动保护、通知双按钮调用链、跨站冲突、一手站多账号、G/R34 名字桥、中文 409 后端与选择保持均已有可运行证据；但 4 个红态测试失败中有测试取值/旧预期/业务歧义，另有 §7 多项缺失用例，不能整体判全绿，也不能将未验证项判绿。
2. **模块化：未发现新增违规，保留结构候选信号。**
   - 依赖方向：身份域消费 `candidate-reads.js`、`binding.js`、`startup-arbitration.js` 的导出接口；`gallery-booru.js` 只暴露 `fetchArtist(name, { egress, profile })`；`startup-identity.js` 只经适配器调用，无新增深引用内部字段。
   - 单一职责：本轮按身份归属/绑定/拆分/名字查证拆分职责；`credit-import.js` 负责导入与手动保护，`split-candidate.js` 负责显式拆分，`binding.js` 保持唯一写入点。结构候选信号：`startup-discovery.js`（19797 字节）和 `binding.js`（19792 字节）接近 20 KB；`includeFolderEvidence()` 原地修改 `batches` 数组；`onlyParticipation()` 在 `candidate-reads.js`、`discovery-requests.js`、`startup-arbitration.js`、`account-guard.js`、`artist-links.js`、`binding.js` 间形成协作面。仅报候选信号，不据此直接判违规。
   - 组合优先于继承：14 个改动文件未新增 `extends`。
   - 状态纪律：14 个改动文件未新增 `@state-holder` 登记项；快照中的 42 个状态持有者均属既有文件，未发现本轮未登记全局可变状态。
3. **禁止补丁套补丁：基本通过，留一边界。** `catalogConflict()` / `CATALOG_LIMIT` 统一同站上限与中文 409；`splitCandidate()` 复用 `importCredit()` 事务与 `withSplitFolder()` 回滚，不另建迁移补丁。边界：`split-candidate.js:130` 的 `result.queued` 仍抛通用 `artist_folder_conflict`，需主控确认是否为预期或需补验。
4. **禁止给不存在的东西加判定、校验：通过（已核调用方）。** 新增导出/参数均有真实消费方：`catalogConflict` → `binding.js`、`split-candidate.js`；`PARTICIPANT` / `onlyParticipation` → `candidate-reads.js`、`account-guard.js`、`artist-links.js`、`startup-arbitration.js`、`binding.js`；`resolveDiscoveryWork` → `startup-identity.js`；`includeFolderEvidence` → `startup-discovery.js`；`fetchArtist(..., { profile })` → `startup-identity.js` 与 `input-resolve.js`。未发现无调用方的新公开面或不可达回退。
5. **必须留下良好的修改空间：部分。** 改动集中在身份域 14 文件，职责边界总体清楚；但两个文件接近 20 KB，后续若继续叠加身份仲裁逻辑将压缩修改空间，建议后续按功能边界拆分，不得压缩或绕过钩子。

### 8.2 直接调用方复核

- `reconcileSource`：`profile-discovery.js:3`、`firstparty-discovery.js:2` 导入，`startup-discovery.js:7` 使用；定向相邻测试（`25-folder-discovery` 22/22、`25-partial-profiles` 2/2、`25-selected-profiles` 4/4、`25-profile-retry` 3/3）均通过。
- `fetchArtist`：`startup-identity.js:41`（`profile:true`）、`input-resolve.js:242`（默认 `profile:false`）、`platform/adapters/registry.js:195`（默认）；`594`、`212`、`25-startup-throughput` 通过。
- `includeFolderEvidence`：`startup-discovery.js:378` 调用；`startup-arbitration.js:36` 合并目录证据；相邻目录/回链测试全部通过（除 `25-startup-jobs-pending` 时序项）。
- `catalogConflict`：`binding.js:124`、`split-candidate.js:193` 调用；`549-general`、`835` 中文 409 用例通过。
- `PARTICIPANT` / `onlyParticipation`：`candidate-reads.js` 查询过滤、`account-guard.js:25` 候选确认拒绝、`artist-links.js:162` 反查跳过、`startup-arbitration.js:28-32` 参与署名核实、`binding.js:232` 合并证据；未见身份域外误用。

---

## 9. 20 KB、diff 检查与归属快照

### 9.1 20 KB 扫描

```powershell
Get-ChildItem src,tests -Recurse -File |
  Where-Object { $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' -and $_.Length -gt 20000 }
```

实际输出：**无输出**（无超限文件）。14 个改动文件中最大为 `startup-discovery.js` 19797 字节、`binding.js` 19792 字节，均未超过 20000。

### 9.2 diff 检查

- 14 个改动文件逐个执行 `git diff --check -- <file>`：**全部通过**，实际输出 `ALL_14_DIFF_CHECK_OK`，退出码 0。
- 全仓 `git diff --check`：退出码 2，仅报告并行任务文件 `启动R275.bat` 第 14、33–55、62、83 行 trailing whitespace；不属于本轮 14 个 astra 文件，未修改。

### 9.3 归属快照

命令：

```powershell
node tools/export-contract.mjs --out artifacts/B03/circle-y123-20261218/phase2-targeted-green-contract.json
```

实际输出：

```text
SNAPSHOT modules=586 seq=433/30 missing=2 state=42 out=artifacts/B03/circle-y123-20261218/phase2-targeted-green-contract.json
  missing seq: 124,125
EXIT=0
```

- 快照文件已生成，大小 370366 字节；统计：`seqNeed=30`、`seqHave=433`、`seqMissing=124,125`、`seqExtra=405`、`unattributedTests=296`、`modules=586`、`stateHolders=42`。
- `missing seq: 124,125` 是快照全局事实，不能归因于本轮 astra 改动；本轮未新增状态持有者或 `extends`。

---

## 10. 历史问题、其他并行任务与本轮边界

- HEAD 为 `7562eb7`；工作树同时存在大量未提交并行改动（`AGENTS.md`、`src/server` 多模块、测试、`启动R275.bat`、未跟踪 artifacts、`NUL` 等）。本报告只将本轮 astra 交付的 14 个产品文件及指定测试结果作为本轮证据，不将其他改动或历史失败归因于本轮。
- `启动R275.bat` 的 trailing whitespace 属并行任务，不是本轮 astra 文件；全仓 `git diff --check` 的退出码 2 不能覆盖 14 文件各自的通过结果，也不能据此判本轮代码格式失败。
- `seq 124,125` 缺失为归属快照既有全局缺口；`unattributedTests=296` 为快照全局事实，不作为本轮改动失败证据。
- 未运行全仓 Node 回归、未构建 `dist`、未做浏览器/实机验收、未验证链接导入或杂图反查；这些均不在本单授权范围。

---

## 11. 结论与剩余事项

### 结论

**本阶段定向验证不能判全绿 / 不能判整体 PASS。** 已取得以下可运行结果：

- 红态 11 文件 91 项：87 pass / 4 fail；原红态 12 项对应的行为断言已转绿，但 `549-general` 在测试取值处失败，`1098-startup-source-discovery` 3 项为旧候选预期未同步。
- 相邻 29 文件 217 项：214 pass / 3 fail；3 项分别为时序预期/业务歧义（`25-startup-jobs-pending`、`25-local-work-name-consensus`、`1098-cross-source-discovery ambiguous-author`），不能直接判产品失败。
- 通知/候选补充测试 14/14 pass；组件只读装载验证了 `manual_split` 双按钮调用和错误显示，但缺 committed 专项测试。
- 1B 手动保护、跨站冲突、一手站多账号、G/R34 名字桥、中文 409 后端和选择保持核心行为已有通过证据；过期候选、`manual_split` 专用回滚、重复扫描通知、Y 首位作者不同继续查、3A UI 选择、deny 后勾选保持、前端精确中文错误仍未验证。

### 剩余事项（按优先级）

1. 主控裁决 §6 第 3–5 项业务/时序歧义，并确认 `split-candidate.js:130` 通用冲突分支是否需整改。
2. 在获准的测试任务中修正测试取值（`549-general`）与旧候选预期（`1098-startup-source-discovery`）；按主控裁决处理 `25-local-work-name-consensus`、`1098-cross-source-discovery`、`25-startup-jobs-pending`。
3. 补写 §7 缺失用例，至少覆盖 `manual_split` 双按钮、过期候选、`manual_split` 回滚、重复扫描、Y 首位作者不同继续查、两候选 UI 选择、deny 后选择保持、前端精确中文 409。
4. 若裁决要求产品整改，须由用户明确批准后再派 astra；本轮未修改产品代码，也未执行构建、发布或生产验收。
