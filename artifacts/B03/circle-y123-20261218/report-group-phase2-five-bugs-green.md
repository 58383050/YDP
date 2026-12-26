# 第二阶段五项 Bug 独立绿态报告

## 结论

**结果：FAIL，不能收口为独立绿态。**

在全新隔离副本中核实当前共享 `src` 并应用 `phase2-fast-unified-tests.patch` 后，5 个直接 Node 文件与 4 个直接 E2E 文件共 20 例，实际为 **13 通过、7 失败、0 跳过**。7 个失败均稳定复现，全部归为**产品失败**，无测试或环境误报：

1. B 站数字 UID 仍被写成显示名、标准名和平台名。
2. 用户确认自动写入账号后仍保留 `auto`，未转人工保护；`first_full_done=1` 保留这一半通过。
3. 已确认 Y 社团经 D 标签、D URL 两条入口仍建出 D 个人账号。
4. A04 确认 500 仍显示内部码 `database_locked`；中文提示、保持 `pending` 和可重试部分通过。
5. 候选列表 `Ctrl+A` 仍冒泡写画师 `selection`；候选自身全选部分通过。

因此功能完整不成立，五项最高要求不能整体 PASS。本轮仅写报告与证据，未改产品、测试、矩阵，未提交、未推送。

## 版本与隔离

- 共享仓库 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`，分支 `main`。
- 隔离副本：`D:\tmp\r275-phase2-five-bugs-green-20261220-012740`。
- 测试补丁：`artifacts/B03/circle-y123-20261218/phase2-fast-unified-tests.patch`。
- 补丁 SHA256：`BC91863907D4E8CA2F19CDCC7B198DD6FDEB503F56071D6E76C2B46C4452107F`。
- `git apply --check`：exit 0；`git apply`：exit 0。补丁只在隔离副本应用，10 个测试/夹具文件，+370/-4。
- 隔离前排除 `.git`、`.data`、`dist`、`artifacts`、运行结果；`node_modules` 以目录联接复用，不复制、不主动写依赖目录。构建与运行数据只写隔离目录。
- 当前共享 9 个产品文件的 SHA256 与隔离副本逐一相同，见 `phase2-five-bugs-green/independent-20261220-012740/snapshot-hashes.json`。
- 隔离构建 `npm run build`：exit 0，21861 ms，日志 `build.log`，结果 `build.json`。

证据根目录：`artifacts/B03/circle-y123-20261218/phase2-five-bugs-green/independent-20261220-012740/`。

## 直接 Node 验证

命令均在隔离副本执行：`node --test --test-reporter=spec <file>`。

| 文件 | exit | tests | pass | fail | skipped | 失败位置与结论 |
|---|---:|---:|---:|---:|---:|---|
| `tests/integration/identity/25-mixed-folder-two-first-authors.test.mjs` | 0 | 1 | 1 | 0 | 0 | 通过 |
| `tests/integration/identity/544-first-full-ownership.test.mjs` | 0 | 1 | 1 | 0 | 0 | 通过；旧归属/归档期间迟到完成位不污染新归属，恢复后可置 1 |
| `tests/integration/identity/562-account-name-evidence.test.mjs` | 1 | 2 | 0 | 2 | 0 | 第 14、31 行：数字 UID `90123` 成为 display/standard/platform 名 |
| `tests/integration/identity/835-import-identity-boundaries.test.mjs` | 1 | 5 | 2 | 3 | 0 | 第 30 行：人工确认后仍为 `auto`；第 90 行两次：D 标签、D URL 各建出 D 个人账号 |
| `tests/unit/b03/1046-artist-hash.test.mjs` | 0 | 1 | 1 | 0 | 0 | 通过 |

直接 Node 合计：**5 文件，10 例，5 通过、5 失败、0 跳过**。

相邻名称回归另跑两个现有文件：

| 文件 | exit | tests | pass | fail | skipped | 结论 |
|---|---:|---:|---:|---:|---:|---|
| `tests/integration/identity/562-account-standard-name.test.mjs` | 1 | 9 | 2 | 7 | 0 | 产品失败；标准名与平台名顺序仍未符合现行规则 |
| `tests/integration/identity/names.test.js` | 1 | 12 | 10 | 2 | 0 | 产品失败；平台名排序与曾用标准名顺序不符 |

相邻 Node 合计：21 例，12 通过、9 失败、0 跳过。相邻结果不计入五项直接通过数，但说明名称缺陷并非单一断言误报。

## 直接 E2E 验证

命令均在隔离副本执行：`node_modules\.bin\playwright.cmd test <spec> --workers=1 --reporter=line,json`。使用系统 Chrome、端口 `15199`、不复用服务；每个 spec 使用独立 `R275_E2E_RUN_ROOT`/`R275_DATA_DIR`。

| spec | exit | tests | pass | fail | skipped | 失败位置与结论 |
|---|---:|---:|---:|---:|---:|---|
| `tests/e2e/artist-panel/1046-live-identity.spec.js` | 1 | 2 | 1 | 1 | 0 | SSE/单次加载通过；A04 第 78 行失败，显示 `未生效：database_locked` |
| `tests/e2e/artist-panel/3-verified-home-readonly.spec.js` | 0 | 1 | 1 | 0 | 0 | 通过 |
| `tests/e2e/artist-panel/510-filtered-selection.spec.js` | 0 | 1 | 1 | 0 | 0 | 通过；筛选后的画师列表 Ctrl+A 不写隐藏项 |
| `tests/e2e/artist-panel/835-identify-search.spec.js` | 1 | 6 | 5 | 1 | 0 | 第 64 行失败；候选已勾选，但额外发出 `/api/artists/1/selection` |

直接 E2E 合计：**4 spec，10 例，8 通过、2 失败、0 跳过**。

失败复跑使用新的独立数据目录，结果不变：

- Node `562-account-name-evidence`：2 例，0 通过、2 失败。
- Node `835-import-identity-boundaries`：5 例，2 通过、3 失败。
- E2E `1046 --grep A04`：1 例，0 通过、1 失败。
- E2E `835 --grep "选择新建画师.*yid777"`：1 例，0 通过、1 失败。

复跑记录见 `node-reruns.json`、`e2e-reruns.json`；因此不是并发、残留数据或偶发环境问题。

## 五项逐项判定

### 1. B 站数字 UID 不造名：FAIL

- `562-account-name-evidence.test.mjs:14` 实际为 `{display:'90123', standard:'90123', platforms:['90123']}`，期望 `{display:'', standard:null, platforms:[]}`。
- `562-account-name-evidence.test.mjs:31` 实际 `display_name='90123'`，期望空串。
- 产品位置：`src/server/identity/binding.js:94` 在无 `displayName` 时仍以 `accountUid` 回填一手站显示名；随后 `src/server/identity/names.js:171` 将其收入 `platformNames`，标准名链继续传播。
- 分类：**产品失败**。不是测试缺陷，也不是环境失败。

### 2. 自动写入后人工保护及 `first_full_done`：FAIL（部分通过）

- `835-import-identity-boundaries.test.mjs:30` 实际 `[id,'auto',1]`，期望 `[id,'manual',1]`。
- `first_full_done=1` 未被重置这一断言已通过；但人工保护未成立，第 34 行后续 `manual_binding_exists` 行为断言因此未到达。
- 产品位置：`src/server/identity/identify.js:36-37` 对带 `artistId` 的用户确认仍调用 `autoAssociate`，未进入人工确认语义；所以同账号自动行保持 `auto`。
- 独立边界证据：`544-first-full-ownership.test.mjs` 通过，证明“旧归属/归档迟到的完成位不得写回新归属、恢复后当前账号可完成”本身已绿。
- 分类：**产品失败**；完成位保留部分通过，人工保护部分失败。

### 3. Y 社团经 D 标签/D URL 不建个人账号：FAIL

- `835-import-identity-boundaries.test.mjs:79-93` 的 `dTag`、`url` 两例均在第 90 行失败：`repo.listAllAccounts()` 实际含 D 平台 `account_uid='82'` 个人账号，期望 `[]`。
- 产品位置：`src/server/identity/identify.js:30` 的 `createArtist:true` 分支调用 `createArtistFromIdentification`；`src/server/identity/binding.js:227-239` 直接对候选调用 `autoAssociate`，绕过 `src/server/identity/link-import.js:42-45` 已有的 `isCircleCredit -> importSociety` 分支。
- 分类：**产品失败**。两条入口同根因，不是两个环境问题。

### 4. A04 500 中文错误、pending、可重试：FAIL（仅内部码泄漏失败）

- `1046-live-identity.spec.js:78` 实际错误文本为 `未生效：database_locked`，违反“不泄漏内部码”。
- 该用例使用 `expect.soft` 后继续执行；没有其他失败项，说明中文可读、按钮重新可用、候选仍为 `pending`、第二次点击成功并转 `confirmed` 等后续断言均通过。
- 产品位置：`src/web/shell/notification-api.js:11` 将响应 `error` 原样抛为 `Error`；`src/web/shell/BindingCandidateDialog.vue:125` 直接拼入 `err.message`。错误展示与 `src/web/artist-panel/SearchCandidates.vue:168-173` 的映射口径不一致，属于同一错误语义的重复表示。
- 分类：**产品失败**。pending/重试不是失败点。

### 5. 候选 `Ctrl+A` 不写画师 `selection`：FAIL（候选全选本身通过）

- `835-identify-search.spec.js:62-64` 两个候选复选框均已勾选，但请求记录含 `http://127.0.0.1:<port>/api/artists/1/selection`，期望空数组。
- 产品位置：`src/web/artist-panel/SearchCandidates.vue:3` 的 `@keydown.ctrl.a` 只调用 `selectAll`，该方法只 `preventDefault()`，未阻止冒泡；父级 `src/web/artist-panel/PanelList.vue:130-136` 仍收到同一事件并发出 `select-batch`。
- 相邻反例：`510-filtered-selection.spec.js` 通过，证明筛选后的画师列表全选本身正常；失败只发生在候选区事件冒泡。
- 分类：**产品失败**。

## 分类与负例汇总

- 直接失败 7 个：产品 7，测试 0，环境 0。
- 相邻失败 9 个：产品 9，测试 0，环境 0。
- 直接通过 13 个覆盖：混合目录待确认、延迟完成位回写、A04 候选哈希、已核实主页只读、筛选列表 Ctrl+A、SSE 身份同步、候选全选及搜索导入相邻路径等。
- 同一失败在全新隔离副本、独立数据目录复跑后完全一致，无 flake。
- 因产品失败，不能以“测试已运行”“构建成功”替代功能完整；五项最高要求整体不 PASS。

## L0、体积、差异与调用面

- `node tools/validate.mjs l0 --evidence <本轮证据>/l0 --path ...`：exit 0。`git diff --check`、`git diff --cached --check`、`verify-readers`、`scan-no-detail-shell` 均通过；共享树现有 12 个目标代码文件体积检查通过。见 `l0.log`、`l0/validation.json`。
- 隔离副本补核全部 19 个产品/补丁文件（含共享树中尚不存在的新测试）：最大 19783 B（`ArtistPanel.vue`），超过 20000 B 的文件 0 个。见 `code-size.json`、`file-sizes.csv`。
- 共享相关产品 diff 已审阅：`binding.js +42/-46`、`identify.js +30/-25`、`repository.js +18/-10`、`profile.js +11/-10`、`SearchCandidates.vue +88/-30`、`ArtistPanel.vue +7/-2`、`BindingCandidateDialog.vue +13/-5`、`names.js +2/-2`；`link-import.js`、`SourceButtons.vue` 无本轮 diff。`git diff --check` 无空白错误。
- 调用面经源码检索及 `tools/export-contract.mjs` 快照核对：`writeBinding` 仍为绑定唯一写入口，`identify` 由 HTTP 路由装配，`hoverNames` 供画师查询读面，`SearchCandidates`/`BindingCandidateDialog` 由面板/通知壳层装配；无目标文件新增 `extends`、模块级可变状态或 `@state-holder`。见 `contract.json`、`call-surface.txt`。
- 结构不能单独判 PASS：除功能未过外，A04 错误展示存在两套口径；`identify` 的用户确认、社团建表路径分别经 `autoAssociate` 与 `importSelected`，已由失败用例证明产生行为分叉。是否整改由已授权 Astra 处理，本轮不代改。

## 证据索引

- 隔离与哈希：`isolation.json`、`apply-check.log`、`apply.log`、`snapshot-hashes.json`
- 构建：`build.json`、`build.log`
- Node：`node-summary.json`、`node-runs.csv`、`node-*.log`、`node-reruns.json`、`node-rerun-*.log`
- E2E：`e2e-summary.json`、`e2e-runs.csv`、`e2e-*.log`、`playwright-*.json`、`e2e-reruns.json`、`e2e-rerun-*.log`
- 聚合：`summary.json`
- 结构/体积：`l0/validation.json`、`code-size.json`、`file-sizes.csv`、`contract.json`、`call-surface.txt`

主控不应将本轮登记为独立绿态；应按已授权范围继续由 Astra 整改后，再派独立复验。
