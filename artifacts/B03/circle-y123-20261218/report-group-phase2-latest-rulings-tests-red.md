# R275 第二阶段最新名称/账号裁决：测试、红态与矩阵同步

> 执行席：Group（节省额度链）
> 日期：2026-12-19
> 基线：HEAD `88c5702`；工作树含并行任务改动，本席未触碰其产品文件
> 范围：仅批准测试、验收矩阵、第四阶段仅测试补丁与证据；不改产品、不启动生产、不全量、不提交、不推送

## 1. 结论

本轮已按用户最新裁决完成第二阶段测试编写/纠偏、真实红态取证、有效验收矩阵同步，以及第四阶段账号菜单测试的独立副本红态与补丁归档。**不是产品通过报告**：新增账号重算、各站点用户名展示、写后回执权威名、500/批量确认失败中文、第四阶段菜单关闭仍为真实产品缺口，等待已获授权的 Astra 整改。

- Node 定向：24 项，15 绿 / 9 红。
- 第二阶段 E2E 定向：12 项，7 绿 / 5 红。
- 1098 端口/登录夹具 E2E：4 项全绿（仅验证测试桩与现有真实端点对齐）。
- 第四阶段菜单 E2E（隔离副本）：3 项全红；仅测试补丁 `git apply --check` 通过，共享测试未改、未启用。
- 有效矩阵：2308 → **2313** 条；来源覆盖：1182 → **1187** 行；最新裁决来源：43 → **48** 行。
- E0–E8 结构校验与 schedule 均 PASS；L0 因五个 CRLF 文件的默认 `git diff --check` 中止，详见 §8，交主控裁决行尾门禁。

## 2. 测试与裁决映射

| 裁决 | 新增/更新测试 | 当前实际状态 |
|---|---|---|
| LAT-ACCT-01 新增/更新账号按现行名称序重算 | `tests/integration/identity/562-account-standard-name.test.mjs`；`tests/unit/identity/names.test.js` | 新增 P、人工旧名后新增 D、P→D→Y、X 插位、候选确认/人工共用入口 5 红；动态序下更新与无名称/证伪负例 2 绿 |
| LAT-ACCT-02 各站点用户名按名称平台优先级展示，历史独立 | 562/564 两条 564 用例；`names.test.js` 两处旧顺序断言；`row-state.spec.js` 26 两条 | platformNames 排序 2 红；旧顺序断言 2 红；真实悬停面仍为“其他名称”且无“各站点用户名”分组 2 红 |
| LAT-ACCT-03 写后回执使用实际更新主名 | `source-manager.spec.js` 513 写后重取失败；既有 126(5)/513 正常回执保留 | 正常回执绿；重取失败仍显示写前旧名“已添加 丙 回执失败”红 |
| LAT-ACCT-04 确认失败中文、部分失败不吞成功项 | `source-manager.spec.js` 505 404/409/500/网络四路 + 批量部分失败 | 404/409/网络绿；500 显示 `database_locked` 红；批量显示 `candidate_not_found` 红 |
| LAT-ACCT-05 菜单外点/悬停另一账号关闭 | `phase4-account-menu-latest-rulings-tests.patch`（临时副本） | 外点不关、悬停不关、菜单遮挡下一账号 3 红；待第四阶段启用 |

未新增“新增账号后禁止启动合法抓取任务”之类与既有裁决冲突的断言。562 新用例的负例保留“无名称不编造、已证伪来源不参与重算、旧名仍可检索”；26 用例保留历史名/旧名检索与 aria-label 不被改写。

## 3. Node 定向红态

命令（仓库根）：

```powershell
node --test --test-concurrency=1 tests/integration/identity/562-account-standard-name.test.mjs tests/integration/identity/names.test.js tests/unit/identity/names.test.js
```

实际：`tests 24 / pass 15 / fail 9 / skipped 0`，退出码 1。证据：
`artifacts/B03/circle-y123-20261218/phase2-latest-rulings-tests-red-node-final.log`

9 红：

1. 空画师新增首个 P 账号后持久主名为 `null`，未按名称序写回。
2. 人工旧主名下新增 D 账号后仍为“人工旧主名”，未重算到 D。
3. 空画师依次新增 P/D/Y 时首个 P 未写回，后续链路未推进。
4. 已登记插位来源 X 新增账号后仍保留人工旧主名。
5. 候选确认与人工新增共用 `writeBinding()`，但候选确认后仍未写回主名。
6. 564 各站点用户名来自真实绑定：`platformNames` 仍为账号 id 顺序，未按名称平台优先级。
7. 564 名称序插位后仍为 P/D/X 账号顺序，未按动态 X/D/P 输出。
8. 既有 564 悬停顺序断言收到 `P_NEW, Y_NEW`，新裁决期望 `Y_NEW, P_NEW`。
9. 既有 R2C-02 三次改名后 `platformNames` 仍为 P 在前，新裁决期望 Y 在前。

保留绿态：562 动态名称序下账号显示名更新仍由唯一重算入口生效；无有效来源名不编造、已证伪来源不参与重算；541/550/563 等既有用例。

## 4. 第二阶段浏览器定向红态

命令（隔离副本自动构建、临时数据/端口）：

```powershell
node tools/validate.mjs e2e tests/e2e/artist-panel/source-manager.spec.js tests/e2e/artist-panel/row-state.spec.js --evidence artifacts/B03/circle-y123-20261218/phase2-latest-rulings-final-e2e-2 -- --grep "26 |513|505" --workers=1
```

实际：`expected 7 / unexpected 5 / skipped 0`，退出码 1。证据：
`artifacts/B03/circle-y123-20261218/phase2-latest-rulings-final-e2e-2/validation.json`
`artifacts/B03/circle-y123-20261218/phase2-latest-rulings-final-e2e-2/logs/playwright.log`

5 红：

1. **26 悬停完整名浮层**：真实收到 `当前 名\n其他名称：旧 名`，仍无“各站点用户名”分组。
2. **26 平台顺序**：浮层无“各站点用户名”行，无法按 Y/D/P 名称序输出。
3. **513 写后重取失败**：回执仍为 `已添加 丙 回执失败`，使用写前面板旧名冒充新主名。
4. **505 500**：显示 `确认未生效，请核对候选状态。（database_locked）`，含内部码。
5. **505 批量部分失败**：失败项显示 `candidate_not_found`，未转中文；成功项“已导入画师 #777”保留断言已通过，失败项中文与单项重试尚未通过。

7 绿：

- 126 居中模态、侧栏保持、Esc 只关模态、焦点圈定、背景点击不生效。
- 126(5)/513 正常添加：真实写端点入库，回执“已添加 新增来源”，不滚动、不遮挡、仅点“查看画师”定位、不可见如实提示。
- 505 候选摘要/依据展开、未知/不可达；404、409、网络中断三路中文确认失败。

说明：26 原断言绑定 HTML `title` 属性，但当前真实用户面是 `artist-name-full` 悬停浮层；已改为核真实可见文本，保留 aria-label、历史名与“无改名时间”负例，不把不存在的属性当成通过条件。

## 5. 1098 测试桩对齐

命令（隔离构建）：

```powershell
node tools/validate.mjs e2e tests/e2e/dashboard/1098-danbooru-cookie-import.spec.js tests/e2e/dashboard/1098-pixiv-port-login-forbidden.spec.js tests/e2e/dashboard/1098-port-account-note.spec.js --evidence artifacts/B03/circle-y123-20261218/phase2-latest-rulings-1098-e2e -- --workers=1
```

实际：`expected 4 / unexpected 0 / skipped 0`，退出码 0。证据：
`artifacts/B03/circle-y123-20261218/phase2-latest-rulings-1098-e2e/validation.json`

三份改动仅把 Playwright 路由桩对齐到现有 `port-accounts`、`login`、`ports/:id/account` 等真实端点，并保留查询串；未改产品、未改 504 真实 X 网络验证。504 的 45 秒超时真实证据继续保留为缺测，本轮未重复调用该账号。

## 6. 第四阶段菜单基准（仅测试补丁）

隔离副本：`D:\tmp\r275-phase4-run-20261219`（独立数据/端口/构建；`npm run build` 成功）。

最终红态命令：

```powershell
npx playwright test tests/e2e/account-buttons-interaction.spec.js tests/e2e/account-buttons-visual.spec.js --grep "菜单点击外部关闭|真实鼠标悬停另一账号|菜单打开后不遮挡" --workers=1
```

实际：3 failed。证据：
`artifacts/B03/circle-y123-20261218/phase4-account-menu-latest-rulings-red.log`

- 外点关闭：点侧栏标题后菜单仍存在（`account-menu` 仍为 1），产品无外点关闭监听。
- 悬停另一账号：真实鼠标移到另一账号中心后菜单仍存在，且菜单当前覆盖目标按钮。
- 遮挡基准：`document.elementFromPoint` 命中结果 `null`，未命中 `account-button-2`。

第一次运行时测试自身把“外点”点到 (1100,700)，实际关闭了整个侧栏，导致 `panel-list` 消失；该次不计红态，已在临时副本改为点击侧栏标题（非账号、非菜单），并新增“侧栏仍可见”断言后重跑，得到上述有效红态。

补丁：
`artifacts/B03/circle-y123-20261218/phase4-account-menu-latest-rulings-tests.patch`

内容仅两份测试的新增三条用例；未改共享第四阶段测试。`git apply --check` 退出码 0，证据：
`artifacts/B03/circle-y123-20261218/phase4-account-menu-latest-rulings-tests-apply-check.log`

## 7. 有效矩阵与来源覆盖

新增独立义务：

| 验收条款ID | 来源ID | 状态 |
|---|---|---|
| EA-LAT-ACCT-01 | LAT-ACCT-01 | 待整改·真实红态已记录 |
| EA-LAT-ACCT-02 | LAT-ACCT-02 | 待整改·真实红态已记录 |
| EA-LAT-ACCT-03 | LAT-ACCT-03 | 待整改·真实红态已记录 |
| EA-LAT-ACCT-04 | LAT-ACCT-04 | 待整改·真实红态已记录（404/409/网络已绿，500/批量红） |
| EA-LAT-ACCT-05 | LAT-ACCT-05 | 基准归档·待启用（真实红态3例） |

冲突旧文字按最小范围处置，未删除独立有效义务、未把旧历史绿升级：

- `EA-26`：保留历史名/别名/旧名检索/证伪；把原“title 其他名称”标为历史实现，展示面交由 `EA-LAT-ACCT-02` 定义；当前状态改为待整改。
- `EA-126`：保留居中模态与来源管理义务；只注明新增账号重算由 `EA-LAT-ACCT-01` 统一，不复制第二套名称顺序。
- `EA-162`：保留真实 DB 失败原因与保存语义；确认失败中文独立列 `EA-LAT-ACCT-04`。
- `EA-184`：保留 tooltip、右键详细记录、正常/停用语义；菜单生命周期独立列 `EA-LAT-ACCT-05`。
- `EA-504-02`：保留平台真实用户名/登录状态义务；画师侧栏“各站点用户名”另见 `EA-LAT-ACCT-02`。
- `EA-505-03`：保留候选证据/选择/入库规则；确认失败中文另见 `EA-LAT-ACCT-04`。
- `EA-513-01`：保留不滚动/不遮挡/仅主动查看定位；回执名称改为“写后实际更新主名（EA-LAT-ACCT-03）”。
- `EA-562`：保留 YWiki 第一优先/旧名检索；新增/更新账号重算另见 `EA-LAT-ACCT-01`，未改动 YWiki/Y 既定优先位置。
- `EA-1098`：逐条核对无名称/账号展示义务冲突，正文未改；三份 1098 测试改动仅路由桩对齐。

来源表同时更新 26/126/162/184/504/505/513/562/1098 的说明，明确交叉引用；新增 5 行 `LAT-ACCT-01..05` 映射到对应独立义务。

实际增量与总数：

- 有效条款：2308 → **2313**（+5）。
- 来源覆盖：1182 → **1187**（+5）。
- 最新裁决来源：43 → **48**（+5）。
- 处置计数：映射 1149 → **1154**；全部覆盖 6、重复 15、非验收元数据 12 不变。

证据：
`artifacts/B03/circle-y123-20261218/phase2-latest-rulings-matrix-effective.log`
`artifacts/B03/circle-y123-20261218/phase2-latest-rulings-matrix-schedule.log`

`AGENTS.md` 与 `artifacts/acceptance/README.md` 仍写 2308/1182；按派单由主控核对后更新计数，本席未越权修改。

## 8. 门禁与行尾

已通过：

- `node tools/verify-effective-acceptance.mjs --effective ... --coverage ...`：E0–E8 全 PASS，退出码 0。
- `node tools/verify-schedule.mjs --effective ... --coverage ...`：S1–S5、E0–E8 全 PASS，退出码 0。
- `node tools/verify-batch-plan.mjs`：V1–V7 PASS，退出码 0。
- `node tools/verify-batch-table.mjs B03`：T1–T7 PASS，退出码 0。
- 代码体积：8 个改动代码文件全部 < 20,000 B，0 超限；最大 `source-manager.spec.js` 19,882 B。
- `git diff --cached --check`：退出码 0（当前无暂存内容）。

未通过：

- 默认 `git diff --check`：退出码 2，共 **205** 行被标为 `trailing whitespace`，全部来自五个 CRLF 文件：
  - `row-state.spec.js` 40 行
  - `source-manager.spec.js` 153 行
  - `1098-danbooru-cookie-import.spec.js` 3 行
  - `1098-pixiv-port-login-forbidden.spec.js` 3 行
  - `1098-port-account-note.spec.js` 6 行
- 逐行核对：五文件 HEAD 版本本身即 CRLF，`.gitattributes` 为 `* -text`，新增行保持 CRLF 后默认 Git 把行尾 CR 当尾随空白；不是新增了空格/Tab。
- 同一工作树以 `git -c core.whitespace=cr-at-eol diff --check` 运行：退出码 0。证据：
  `artifacts/B03/circle-y123-20261218/phase2-latest-rulings-git-diff-check.log`
  `artifacts/B03/circle-y123-20261218/phase2-latest-rulings-git-diff-check-cr-at-eol.log`
- 若把新增行改成 LF 可让默认检查过，但会造成五份文件混合行尾且与“保持一致行尾”冲突；若整文件转 LF 则产生大 diff；改 `.gitattributes`/仓库配置或临时 `core.whitespace` 均超出本席授权且派单明确禁止用临时配置冒充默认门禁。故本轮保留 CRLF、如实上报，请主控裁决默认 `git diff --check` 门禁的合理处置。

因此 `node tools/validate.mjs l0` 在首个 `git-diff-check` 中止（退出码 1）；代码体积检查已单独执行并全通过。

## 9. 仍缺与下一步

- 产品侧：562 新增账号重算、564/26 展示排序与术语、513 写后重取失败回执、505 500/批量中文、第四阶段菜单关闭均仍红；本轮未改产品，交主控按已授权范围派 Astra。
- 第四阶段：补丁未启用，共享 `account-buttons-*` 测试未改；待对应阶段按补丁 `git apply` 后单独红绿复验。
- 504 真实 X 网络项：45 秒超时真实证据保留为缺测，本轮未重复调用该账号；不得把旧 `loginState=valid` 当成本次实测。
- 覆盖边界：未跑全量 Node、未跑完整浏览器、未构建共享 `dist/web`、未启动生产、未做真实桌面实机；1098 与第二阶段 E2E 只在隔离副本构建运行。
- 提交：未暂存、未提交、未推送；工作树中其他并行产品改动未触碰。

## 10. 本轮实际改动

| 路径 | 性质 |
|---|---|
| `tests/integration/identity/562-account-standard-name.test.mjs` | 新增：9 条名称/账号裁决用例（含负例） |
| `tests/integration/identity/names.test.js` | 更新 2 处 platformNames 旧顺序期望 |
| `tests/unit/identity/names.test.js` | 新增 YWiki/Y 固定优先与插位用例 |
| `tests/e2e/artist-panel/row-state.spec.js` | 26 悬停分组/排序用例与真实悬停面纠正 |
| `tests/e2e/artist-panel/source-manager.spec.js` | 513 重取失败、505 四路/批量部分失败、回执旧硬编码纠正 |
| `tests/e2e/dashboard/1098-*.spec.js`（3 份） | 现有端口/登录端点路由桩对齐；不改产品 |
| `artifacts/acceptance/effective-acceptance.csv` | 新增 5 条独立义务；8 条旧文字精确交叉覆盖 |
| `artifacts/acceptance/source-coverage.csv` | 新增 5 个最新裁决来源；9 条说明补交叉引用 |
| `artifacts/B03/circle-y123-20261218/phase4-account-menu-latest-rulings-tests.patch` | 第四阶段仅测试补丁，待启用 |

本报告路径：`artifacts/B03/circle-y123-20261218/report-group-phase2-latest-rulings-tests-red.md`
