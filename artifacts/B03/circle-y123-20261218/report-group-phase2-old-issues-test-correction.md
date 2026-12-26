# B03 · 第二阶段旧问题测试纠偏、补写与独立复验报告（2026-12-19）

- **角色**：`group/group`（Magpie high，第二阶段旧问题测试纠偏、补写与独立复验，重派）。
- **仓库基线**：`main...origin/main`，HEAD `7562eb7`。工作树存在大量并行未提交改动；本报告只核查本轮获准的测试路径，不清理、不暂存、不覆盖其他任务改动。
- **允许写入**：`artifacts/B03/circle-y123-20261218/report-group-phase2-old-issues-test-correction.md` 与 `tests/integration/identity/**`、`tests/integration/platform/**`、`tests/unit/b12/**`、`tests/e2e/artist-panel/**`、`tests/e2e/settings/**`。
- **边界**：未改产品代码、未改运行库/配置/原件、未构建 `dist`、未启动生产服务、未操作生产库、未提交推送、未派发其他席位、未轮询；未扩展链接导入或杂图反查。所有运行使用独立 `R275_DATA_DIR` 并清空代理环境变量。
- **依据**：`pending-user-requirements-20261219.md` 第二阶段用户裁定、`report-group-phase2-targeted-green.md` §2/3/6/7/11、`report-group-phase2-tests-red.md`、`report-astra-phase2-product-remediation.md`。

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

- **范围**：只核第二阶段原交付旧问题。修正错误测试与过时预期（`549-general:96`、`1098-startup-source-discovery:58/150/314`、`25-local-work-name-consensus:60`、`1098-cross-source-discovery:73`、`25-startup-jobs-pending:59`），补写 §7 缺失边界（manual_split 双按钮、过期候选、专用迁图回滚、重复扫描无重复通知/候选、Y 首位不同继续查、3A 两候选 UI 选择、deny 后勾选保持、前端精确中文错误），并复跑 11 文件 91 项、29 相邻文件及新增/变更用例。
- **隔离**：每次运行新建独立 `R275_DATA_DIR`（`$env:TEMP` 下 GUID 目录），清空 `HTTP_PROXY/HTTPS_PROXY/ALL_PROXY/http_proxy/https_proxy/all_proxy`；Node v24.21.0；`node --test --test-concurrency=1`。未使用共享 dist、未启动生产、未改运行库。
- **方法**：逐文件串行执行，保存退出码与 `ℹ tests/pass/fail` 实际输出；失败时打印末段 TAP。不人为制造失败；旧失效断言保留原测试目的，仅按用户裁定纠偏取值/预期或调整 fixture 使首位作者真正不同。

---

## 2. 红态 11 文件 91 项复跑（全绿）

**总计：91 项，91 pass / 0 fail。** 原 4 项失败（`549-general:96`、`1098-startup-source-discovery` 3 项）已按裁定纠偏并转绿。

| 测试文件 | 实际结果 | 退出码 |
|---|---|---:|
| `tests/integration/identity/472-site-circle.test.mjs` | 7/7 pass | 0 |
| `tests/integration/identity/549-general-circle-identity.test.mjs` | 16/16 pass | 0 |
| `tests/integration/identity/25-startup-throughput.test.mjs` | 6/6 pass | 0 |
| `tests/integration/identity/25-coop-first-author.test.mjs` | 7/7 pass | 0 |
| `tests/integration/identity/551-multi-account.test.mjs` | 7/7 pass | 0 |
| `tests/integration/identity/1098-startup-source-discovery.test.mjs` | 17/17 pass | 0 |
| `tests/integration/identity/539-startup-unbound.test.mjs` | 6/6 pass | 0 |
| `tests/integration/identity/539-external-profiles.test.mjs` | 3/3 pass | 0 |
| `tests/integration/platform/212-shared-image-routing.test.mjs` | 12/12 pass | 0 |
| `tests/integration/platform/594-gallery-native.test.mjs` | 6/6 pass | 0 |
| `tests/unit/b12/835-compact-prefix-inputs.test.mjs` | 6/6 pass | 0 |

实际命令与末段输出（逐文件 `node --test --test-concurrency=1 <file>`，退出码均 0）：

```text
tests/integration/identity/472-site-circle.test.mjs | exit=0 tests=7 pass=7 fail=0
tests/integration/identity/549-general-circle-identity.test.mjs | exit=0 tests=16 pass=16 fail=0
tests/integration/identity/25-startup-throughput.test.mjs | exit=0 tests=6 pass=6 fail=0
tests/integration/identity/25-coop-first-author.test.mjs | exit=0 tests=7 pass=7 fail=0
tests/integration/identity/551-multi-account.test.mjs | exit=0 tests=7 pass=7 fail=0
tests/integration/identity/1098-startup-source-discovery.test.mjs | exit=0 tests=17 pass=17 fail=0
tests/integration/identity/539-startup-unbound.test.mjs | exit=0 tests=6 pass=6 fail=0
tests/integration/identity/539-external-profiles.test.mjs | exit=0 tests=3 pass=3 fail=0
tests/integration/platform/212-shared-image-routing.test.mjs | exit=0 tests=12 pass=12 fail=0
tests/integration/platform/594-gallery-native.test.mjs | exit=0 tests=6 pass=6 fail=0
tests/unit/b12/835-compact-prefix-inputs.test.mjs | exit=0 tests=6 pass=6 fail=0
```

### 2.1 旧失败纠偏落点

- **F-1 `549-general-circle-identity.test.mjs:96-97`**：`repo.addAccount()` 返回数字 ID，原测试误取 `.id` 导致 SQLite 绑定 `undefined`。改为 `repo.getAccount(manualAccount)`（`tests/integration/identity/549-general-circle-identity.test.mjs:96-97`）。手动绑定保护行为断言（第 90 行 `{"changed":false,"assigned":[],"discovered":[]}`）保留并通过。16/16 pass。
- **F-2/F-3/F-4 `1098-startup-source-discovery.test.mjs`**：按裁定 2（非第一顺位个人作者不能作为自动绑定证据）修正 3 处旧预期——F-02 两候选 `['101']`（`:152`、`:161`）、F-08 `[['D','101']]`（`:314`）；"disputed authors" 用例加 `D_44`（`:48`）使 `102` 在两件作品中均为非首位参与作者，保留 `102` 人工确认负例（`:59-70`），人工确认后只建一次抓取任务。17/17 pass。

---

## 3. 相邻 29 文件复跑（全绿）

**总计：219 项，219 pass / 0 fail。** 原 3 项失败（`25-startup-jobs-pending:59`、`25-local-work-name-consensus:60`、`1098-cross-source-discovery:73`）已按裁定纠偏并转绿。

| 测试文件 | 实际结果 | 退出码 |
|---|---|---:|
| `tests/integration/identity/1098-firstparty-multiple.test.mjs` | 2/2 pass | 0 |
| `tests/integration/identity/1098-startup-independent-platforms.test.mjs` | 9/9 pass | 0 |
| `tests/integration/identity/1098-again-backlinks.test.mjs` | 8/8 pass | 0 |
| `tests/integration/identity/1098-c28-shared-target-backlinks.test.mjs` | 1/1 pass | 0 |
| `tests/integration/identity/1098-c28-local-work-promotion.test.mjs` | 2/2 pass | 0 |
| `tests/integration/identity/1098-c28-link-arbitration.test.mjs` | 15/15 pass | 0 |
| `tests/integration/identity/1098-artist-links.test.mjs` | 13/13 pass | 0 |
| `tests/integration/identity/1098-batch-rename-y-name.test.mjs` | 3/3 pass | 0 |
| `tests/integration/identity/binding.test.js` | 13/13 pass | 0 |
| `tests/integration/identity/routes.test.js` | 9/9 pass | 0 |
| `tests/integration/identity/conflicts.test.js` | 12/12 pass | 0 |
| `tests/integration/identity/25-folder-discovery.test.mjs` | 22/22 pass | 0 |
| `tests/integration/identity/25-empty-folder.test.mjs` | 4/4 pass | 0 |
| `tests/integration/identity/25-pending-restart.test.mjs` | 3/3 pass | 0 |
| `tests/integration/identity/25-real-pending-shapes.test.mjs` | 3/3 pass | 0 |
| `tests/integration/identity/25-partial-profiles.test.mjs` | 2/2 pass | 0 |
| `tests/integration/identity/25-selected-profiles.test.mjs` | 4/4 pass | 0 |
| `tests/integration/identity/25-profile-retry.test.mjs` | 3/3 pass | 0 |
| `tests/integration/identity/25-independent-pending.test.mjs` | 8/8 pass | 0 |
| `tests/integration/identity/25-independent-backlinks.test.mjs` | 3/3 pass | 0 |
| `tests/integration/identity/1098-yande-corroboration.test.mjs` | 10/10 pass | 0 |
| `tests/integration/identity/549-split-discovery.test.mjs` | 3/3 pass | 0 |
| `tests/integration/identity/549-auto-credits.test.mjs` | 1/1 pass | 0 |
| `tests/integration/identity/549-independent-files.test.mjs` | 16/16 pass | 0 |
| `tests/integration/identity/472-coop-waterfall.test.mjs` | 14/14 pass | 0 |
| `tests/unit/b12/835-multi-candidate.test.mjs` | 2/2 pass | 0 |
| `tests/integration/identity/25-startup-jobs-pending.test.mjs` | 3/3 pass | 0 |
| `tests/integration/identity/25-local-work-name-consensus.test.mjs` | 10/10 pass | 0 |
| `tests/integration/identity/1098-cross-source-discovery.test.mjs` | 21/21 pass | 0 |

### 3.1 旧失败纠偏落点

- **`25-startup-jobs-pending.test.mjs:59`**：用户 2026-12-19 裁定允许待确认任务未全部结束前提前开始其他任务，不再要求尾部请求前 pending 必须清零。将 `assert.equal(atTail, 0)` 改为 `assert.ok(atTail <= 1)`（`:61`），并新增显式 `assert.equal(f.repo.pendingArtistIds().size, 0)`（`:64`）保留最终清零断言。基线实测 `{"atTail":1,"published":159,"links":159,"pending":0}`，159 个最终完成、链接、通知等有效断言全部保留。3/3 pass。
- **`25-local-work-name-consensus.test.mjs:60`**：`conflict` fixture 改为真正首位不同——`1080184` 首署 `other beanowl`、`1080187` 首署 `beanowl other`（`:61-62`），两条作品各只有一件首署，不能合并成同一账号的两件独立证据，必须保留人工确认。原断言 `listAccounts(id) === []` 与候选保留目的不变。10/10 pass。
- **`1098-cross-source-discovery.test.mjs:73`**：`reverseSearchCases` 四分支——verified 绑定 / different-image 不绑 / coauthor-second 绑定 / first-author-different 留 `710`、`711` 待确认（`:55-61`）；新增"单条已核实 Y 命中不能自动绑定"负例。两份实际独立首位归属证据不自动绑定，证据不足时保留有效负例，未靠改期望判绿。21/21 pass。

---

## 4. 本轮新增/变更用例复跑（全绿）

**总计：11 项，11 pass / 0 fail。** 覆盖 §7 全部缺失边界。

| 测试文件 | 覆盖边界 | 实际结果 | 退出码 |
|---|---|---|---:|
| `tests/unit/b12/549-manual-split-dialog.test.mjs` | manual_split 双按钮（保留手动绑定走 confirm、确认拆分走 deny 强制独立、无独立复选框）与普通候选复选框状态 | 2/2 pass | 0 |
| `tests/unit/b12/1046-search-candidates-selection.test.mjs` | 3A 两候选各带确认按钮绑定自身 candidateId + 前端精确中文 409 逐字显示 | 2/2 pass | 0 |
| `tests/integration/identity/549-expired-candidate.test.mjs` | 过期候选 `source_changed`（manual_split 候选已 denied）与 `candidate_changed`（异步核实期间篡改候选） | 2/2 pass | 0 |
| `tests/integration/identity/549-manual-split-rollback.test.mjs` | manual_split 迁图成功与失败整体回滚（触发器注入 `RAISE(ABORT)`，文件/候选/画师/账号全还原） | 2/2 pass | 0 |
| `tests/integration/identity/549-repeat-scan-idempotent.test.mjs` | 重复扫描复用同一 pending 候选、不重复通知、不重复堆积 | 1/1 pass | 0 |
| `tests/integration/identity/549-deny-selection-preserved.test.mjs` | deny 后勾选保持（普通 deny 不清勾选；拆分 deny 新增画师且保留既有勾选） | 2/2 pass | 0 |

实际命令与末段输出（逐文件 `node --test --test-concurrency=1 <file>`，退出码均 0）：

```text
tests/unit/b12/549-manual-split-dialog.test.mjs | exit=0 tests=2 pass=2 fail=0
tests/unit/b12/1046-search-candidates-selection.test.mjs | exit=0 tests=2 pass=2 fail=0
tests/integration/identity/549-expired-candidate.test.mjs | exit=0 tests=2 pass=2 fail=0
tests/integration/identity/549-manual-split-rollback.test.mjs | exit=0 tests=2 pass=2 fail=0
tests/integration/identity/549-repeat-scan-idempotent.test.mjs | exit=0 tests=1 pass=1 fail=0
tests/integration/identity/549-deny-selection-preserved.test.mjs | exit=0 tests=2 pass=2 fail=0
```

### 4.1 deny 后勾选保持专项说明

`549-deny-selection-preserved.test.mjs` 两个用例：

- `549 plain deny clears only the candidate and keeps every selection`：普通 deny（`createIndependentArtist` 非真）只清候选，`repo.listSelection()` 保持 `[owner, other]` 不变，`result.body.artistId === null`。
- `549 split deny adds the new artist without dropping prior selections`：拆分 deny（`createIndependentArtist: true`）新建画师并加入勾选，既有 `owner`、`other` 勾选全部保留。注入 `platformClient` 桩返回不匹配首位作者，使拆分匹配为空、不迁图，聚焦勾选保持本身。

---

## 5. split-candidate 通用冲突分支核查（待裁决，未改产品）

**结论：`src/server/identity/split-candidate.js:130` 的 queued 分支抛原始码 `artist_folder_conflict`，不是 `binding.js:104` 的中文 `CATALOG_LIMIT`，前端会原样显示该英文码，绕过指定中文提示。这是产品行为，本轮产品只读，未改，报待裁决。**

- 代码位置：`src/server/identity/split-candidate.js:130` `if (result.queued) throw conflict('artist_folder_conflict');`，位于 `importCredit` 内。对照 `src/server/identity/binding.js:104` `const CATALOG_LIMIT = '一个画师文件夹仅支持绑定一条类danbooru建表结果';`（`catalogConflict` 在 manual/splitFrom 路径抛中文）。
- 可达路径：`importCredit` 在批量路径（`identifyWithFiles` / `credit-import.commit`，无 `splitFrom`）被调用；当候选证据为弱证据（如仅 `catalog_tag`）、无同名账号、存在同名文件夹时，`autoAssociate` → `queueCandidate` 返回 `queued:true`，触发 `:130` 抛英文码。
- 探针实测（独立数据目录，清空代理）：

```text
THROW status=409 message=artist_folder_conflict
```

- 前端显示：`src/web/artist-panel/SearchCandidates.vue:113` `this.error = payload?.error || '确认未生效，请核对候选状态。';`，后端返回 `{"error":"artist_folder_conflict"}` 时原样显示英文码，不显示中文 `CATALOG_LIMIT`。
- **待裁决**：是否要求该自动拆分冲突分支统一返回中文 `CATALOG_LIMIT`（与 manual 确认路径一致）。若裁决要求整改，须由用户明确批准后再派 astra；本轮未改产品代码。

---

## 6. 最高五项、直接调用方与结构核查

### 6.1 最高五项逐项结论

1. **功能完整：本批范围内成立。** 11 文件 91 项、29 相邻文件 219 项、新增 11 项全部有可运行证据（命令 + 实际输出），旧失效断言保留原测试目的并按裁定纠偏，未丢 seq 覆盖。`split-candidate.js:130` 与 first-author-different 负例如实记录，未靠改期望判绿。
2. **模块化：本轮只改测试，未新增产品模块/状态持有者/`extends`。** 测试经导出接口（`createIdentityRoutes`、`splitCandidate`、`importCredit`、`denyCandidate` 等）调用领域层，无深引用内部字段。归属快照见 §7。
3. **禁止补丁套补丁：未新增旁路/兼容层。** 测试只经现有权威实现（`binding.js`、`split-candidate.js`、`routes.js`）验证行为。
4. **禁止给不存在的东西加判定：新增用例均针对已存在分支**（过期候选、回滚、重复扫描、deny 勾选、双按钮、两候选选择、中文 409），无无调用方公开面、无重复校验上层不变量。
5. **必须留下良好的修改空间：每个缺失边界一个专门用例**，改动局部、不重复表示同一事实。

### 6.2 直接调用方核对（测试侧）

- `splitCandidate` / `importCredit` / `denyCandidate`：被 `routes.js`、`credit-import.js`、`identify.js` 调用；本轮测试经 `createIdentityRoutes` 与直接导入验证。
- `setArtistSelection` / `listSelection` / `setSelection`：`binding.js:26-38`、`repository.js:247-257`；`549-deny-selection-preserved`、`835-compact-prefix-inputs` 覆盖勾选保持。
- `catalogConflict` / `CATALOG_LIMIT`：`binding.js:104-108`；`835`、`1046-search-candidates-selection` 覆盖中文 409。

---

## 7. 20 KB、diff 检查与归属快照

### 7.1 20 KB 扫描

```powershell
Get-ChildItem tests -Recurse -File |
  Where-Object { $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' -and $_.Length -gt 20000 }
```

实际输出：**无输出**（tests 下无超限文件）。

### 7.2 diff 检查

对本轮 12 个改动/新增测试文件逐个 `git diff --check -- <file>`：

```text
ALL_12_DIFF_CHECK_OK
```

退出码 0，无 trailing whitespace。

### 7.3 归属快照

```powershell
node tools/export-contract.mjs --out <临时路径>.json
```

实际输出：

```text
SNAPSHOT modules=586 seq=433/30 missing=2 state=42 out=<临时路径>.json
  missing seq: 124,125
EXIT=0
```

`missing seq: 124,125` 为快照全局既有缺口，不归因于本轮测试改动；本轮未新增状态持有者或 `extends`。快照仅作检索索引，不作判据。

---

## 8. 缺测说明与边界

- **未运行全仓 Node 回归**：本单授权范围为 11 文件 + 29 相邻文件 + 新增/变更用例，未跑 `node --test --test-concurrency=1` 全量。全量门禁由主控另行派发。
- **未构建 `dist`、未浏览器/实机验收**：UI 相关用例（`549-manual-split-dialog`、`1046-search-candidates-selection`）为领域/组件装载级测试，未走真实浏览器；不在本单授权范围。
- **未扩展链接导入或杂图反查**：只核第二阶段原交付旧问题，不改新增链接导入/反查测试。
- **`split-candidate.js:130` 待裁决**：见 §5，产品只读，未改。
- **并行任务**：工作树存在其他并行未提交改动（产品代码、`启动R275.bat`、未跟踪 artifacts 等），本报告不将其归因于本轮，也未清理或暂存。

---

## 9. 结论

- **11 文件 91 项：91 pass / 0 fail。** 原 4 项失败已按裁定纠偏转绿。
- **29 相邻文件 219 项：219 pass / 0 fail。** 原 3 项失败已按裁定纠偏转绿。
- **新增/变更用例 11 项：11 pass / 0 fail。** §7 缺失边界全部补齐。
- **待裁决 1 项**：`split-candidate.js:130` queued 分支返回原始英文码 `artist_folder_conflict`，绕过中文 `CATALOG_LIMIT`，前端原样显示；产品只读，未改，需用户裁决是否统一中文提示。
- **未提交、未发布、未改产品/运行库/配置/原件。** 所有运行使用独立数据目录与端口并清空代理。任务完成即退出，由外层一次性唤醒。