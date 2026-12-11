# CLOSING-32 整改 r19（仅 F-12）

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r19.md`，只处理其 **F-12** 的三个缺口与同类。判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」），本报告末尾逐条表态。未执行 git 提交。

口径来自用户 2026-12-09 熔断裁决：**账号 404/停用后的定期探活中，只要页面出现维护/不可用提示，一律判不确定（不恢复），不再从维护/不可用提示中抠接稿例外。**

本轮写入：

- 实现 3 个文件：新增 `src/server/account-health/page-notice.js`；改 `src/server/account-health/page-identity.js`、`src/server/account-health/probe-verdict.js`。
- 用例 5 个文件：新增 `tests/unit/account-health/155-pixiv-homepage-notice.test.mjs`、`tests/unit/account-health/155-trusted-404-notice.test.mjs`、`tests/integration/b03/155-pixiv-homepage-probe.test.mjs`、`tests/integration/b03/155-trusted-404-notice.test.mjs`；扩 `tests/unit/account-health/155-page-failure-notice.test.mjs`。
- 三份账目：`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B03/rule-table.md`。
- 本报告与 `rows-update-r19.json`、`build-rows-update-r19.py`、`_check-carriers-r19.mjs`、`contract-snapshot-rem-r19.json`、`_repro-r19-review.ps1`（审核原脚本逐字副本）、`_repro-r19-matrix.mjs`、`rem-r19-*.log`。

## 三个缺口、根因与修法

| 缺口 | 整改前实测（审核 r19） | 根因 | 修法 | 落点 |
| --- | --- | --- | --- | --- |
| 1. P 站主页有可见维护告示仍恢复 | `pixivVisibleMaintenance`：`success / active / 0`，画师接口 1 次 | P 站解析分支只经 `confirmHomepageIdentity`（`preload-data`＋画师接口），读不到用户可见正文；告示判定只写在 `isNormalHomepage` 里，而它只被已保存主页分支调用 | 在 P 解析分支、画师接口**之前**调用同一告示判定；有告示即 `uncertain`，不发画师接口 | `probe-verdict.js:87-100`、`page-notice.js:79-82` |
| 2. 保存页只有 `Unavailable. Please try again later.` 仍恢复 | `savedUnavailable`：`success / active / 0` | 无主语告示族要求 `temporarily`/`currently` 前缀；无时间副词的独立告示绕过检查 | 时间副词改为可选：`(?:(?:temporarily|currently)\s+)?unavailable` | `page-notice.js:56-62` |
| 3. 带维护告示的可信 404 被判「仍未恢复」并推进档位 | `saved404WithMaintenance`：`still_not_recovered / disabled / 1707776000000` | 404/410 分支在身份可信后直接返回 `still_not_recovered`，未读告示；`probe-runner` 因此采用可信 404 档位并记可信故障 | 身份可信后先读同一告示，命中即 `uncertain`（保持停用、7 天复检、不记故障）；无告示照旧结算 | `probe-verdict.js:59-67` |

三处同属一条链：`page-notice.js` 告示判定 → `probe-verdict.js` 分类 → `probe-runner.js` 恢复账号或保持停用。

## 红态（先于实现，实际运行输出）

用例先改、实现未动时：

- `node --test --test-concurrency=1 tests/unit/account-health/155-pixiv-homepage-notice.test.mjs tests/unit/account-health/155-trusted-404-notice.test.mjs tests/unit/account-health/155-page-failure-notice.test.mjs` → 退出 1，`tests 17 / pass 14 / fail 3`（`rem-r19-red-unit.log`）：
  - `155/F-12 无时间副词的无主语不可用告示不判恢复`：实测 `success`，期望 `uncertain`（缺口 2）；
  - `155/F-12 P 站主页的可见维护告示不判恢复且不调用画师接口`：实测 `success`，期望 `uncertain`（缺口 1）；
  - `155/F-12 带维护告示的可信 404/410 保持不确定`：实测 `still_not_recovered`，期望 `uncertain`（缺口 3）。
- `node --test --test-concurrency=1 tests/integration/b03/155-pixiv-homepage-probe.test.mjs tests/integration/b03/155-trusted-404-notice.test.mjs` → 退出 1，`tests 2 / pass 0 / fail 2`（`rem-r19-red-integration.log`）：
  - `visibleMaintenance`：实测 `success`，期望 `uncertain`；
  - `maintenance404`：实测 `still_not_recovered`，期望 `uncertain`。

## 修复

### 告示判定独立成模块（单一职责）

- **新增 `src/server/account-health/page-notice.js`**（82 行 / 5031 B）：只回答「用户可见文本是否在报这一页不可用」。错误页文案族、`unavailable` 族（主语为当前文档 / 无主语独立告示）、可见文本取值（标题＋正文，隐藏/脚本/样式/模板由词法排除）只在此定义一次；唯一导出 `hasPageNotice(obs)`。返回 `false` 只表示「没有读到告示」，不表示页面正常。
- **`src/server/account-health/page-identity.js`**（101 行 / 5125 B）：只剩身份结构问题——`hasProfileStructure`（P 站 `preload-data`）、`isNormalHomepage`（真实 body＋非登录表单＋**无页面级告示**＋标题与首个可见非布局一级标题两处自报身份）、`confirmHomepageIdentity`（画师接口）。告示不再在此实现，改为消费 `hasPageNotice`。
- **`src/server/account-health/probe-verdict.js`**（113 行 / 7445 B）：三个判定点共用同一判据，无第二套实现——可信 404/410（`:59-67`）、200 P 解析分支（`:87-100`）、200 已保存主页（`:105` → `isNormalHomepage`）。

### 与裁决的一致性

- 账号本人作主语的句子仍是资料内容：`I am currently unavailable for commissions`、`My commission page is temporarily unavailable`、`The artist is temporarily unavailable`。
- 子句边界不变：`This page shows my work; requests are unavailable` 的 `unavailable` 仍属后一子句，不归给 `This page`。
- 已知取舍（r18 登记、本轮不变）：资料正文若以**无主语**形式写接稿状态（`Temporarily unavailable for commissions.`），探活期间会保持停用并继续复检；只有主语是人的写法仍恢复。这是「不误恢复优先」的代价：`nextDueAt` 非 0，措辞消失后的下一次探活即可恢复。

## 可运行复现

**审核 r19「可运行复现」脚本逐字副本**：`artifacts/closing-32/_repro-r19-review.ps1` 与 `review-r19.md` 代码块逐行相等（脚本核对 `IDENTICAL=true`，76 行）。退出 0，`tests 7 / pass 7 / fail 0`（`rem-r19-repro-review.log`）：

| 样本 | 期望 verdict | 实测 verdict / 状态 / 下次复检 | 画师接口调用 |
| --- | --- | --- | --- |
| `pixivVisibleMaintenance` | `uncertain` | `uncertain / disabled / 1703196800000`，`reason=not_normal_homepage` | 0 |
| `pixivHiddenMaintenance` | `success` | `success / active / 0` | 1 |
| `pixivCleanHomepage` | `success` | `success / active / 0` | 1 |
| `savedUnavailable` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `savedTemporarilyUnavailable` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `saved404WithMaintenance` | `uncertain` | `uncertain / disabled / 1703196800000` | 0 |
| `saved404WithoutNotice` | `still_not_recovered` | `still_not_recovered / disabled / 1707776000000` | 0 |

**自查矩阵** `_repro-r19-matrix.mjs`（只走公开分类入口）：26 例，`BAD=0`（`rem-r19-matrix.log`）。覆盖：无时间副词的告示（4）、r18 两项反例与 200 基线（4）、账号本人状态句与子句边界及隐藏告示（5）、可信 404/410 带/不带告示（6）、P 分支可见/隐藏/正常与画师接口调用次数（6）、访问拒绝页（1）。

**定向串行**：`tests/unit/account-health`＋`tests/integration/b03` 共 47 个文件（`.test.js` 与 `.test.mjs`），退出 0，`tests 224 / pass 224 / fail 0`（`rem-r19-targeted.log`）。

## 账目

- `rows-update-r19.json`（`build-rows-update-r19.py` 生成，判据段、锚点、证据三段整体重写）→ `apply-rows.py rows-update-r19.json` 同步写回 `artifacts/B03/fill.json` 与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（556 行，数据 555 行），再由 `node tools/export-batch-table.mjs B03` 再生 `artifacts/B03/rule-table.md`（196 条）。
- 动到的 seq：148（G-CAND-155）、156（G-CAND-163）、158（G-CAND-165）。
- **ev 重写为现行证据**（审核 r19 判据 1 指出的问题）：三个 seq 的 `ev` 不再在现行用例名后混写历史「接稿说明恢复 / 接稿范围不误停用」等已被裁决推翻的描述，只列现行用例与当前断言（P 站告示、`Unavailable.`、可信 404、账号本人状态句等）；历史轮次以 `artifacts/closing-32/rem-r10.md…rem-r19.md` 指针保留其历史属性。
- 锚点：`page-notice.js:20-82`、`page-identity.js:61-70`、`probe-verdict.js:59-67`、`:87-100`；旧锚点 `page-identity.js:121-132`、`probe-verdict.js:94-99` 已清零（`_check-carriers-r19.mjs` 实跑 `CARRIERS=PASS rows=3 bad=0`）。
- 三载体逐字段核对（脚本实跑）：`fill.json` 与 `rows-update-r19.json` 的 `id`/`loc`/`plan`/`ev`/`status` 全等；CSV 三行含同一文本与锚点；`rule-table.md` 含新锚点与 `155-pixiv-homepage-notice`/`155-trusted-404-notice`，无旧锚点与历史断言。B03 分布不变（151/30/15）。
- 归属快照：`contract-snapshot-rem-r19.json`，522 模块、seq 373/30、31 个状态持有者；与 r18 快照逐模块比对：新增 `page-notice.js`（导出 `hasPageNotice`），`page-identity.js` 与 `probe-verdict.js` 各新增一条指向它的 import 边并伴随 `bytes` 变化；`page-identity.js` 导出面不变（仍为 `isNormalHomepage`/`confirmHomepageIdentity`），状态持有者与 seq 覆盖集合不变。

## 五项逐条表态

1. **功能完整**：三个缺口各有红→绿证据——缺口 1：`tests/unit/account-health/155-pixiv-homepage-notice.test.mjs:52`（可见告示 `uncertain` 且画师接口 0 次）、`tests/integration/b03/155-pixiv-homepage-probe.test.mjs:20`（真实停用链：保持停用、非 0 复检、画师接口 0 次）；缺口 2：`tests/unit/account-health/155-page-failure-notice.test.mjs:251`（`Unavailable.` 等 4 例）；缺口 3：`tests/unit/account-health/155-trusted-404-notice.test.mjs:31`、`tests/integration/b03/155-trusted-404-notice.test.mjs:24`（带告示 `uncertain`＋7 天复检＋不记故障，无告示仍 `still_not_recovered`＋推进档位）。审核原脚本 7/7、自查矩阵 26 例 `BAD=0`、定向 224 例 0 fail。seq 148/156/158 的 `ev` 已登记本轮用例与当前断言；G 行终态仍随全批次收口第二段执行。
2. **模块化**：告示文本判定与身份结构判定拆成两个模块，各自只回答一个问题——移走「页面告示」问题，`page-notice.js` 的 `hasPageNotice` 与 `page-identity.js` 中「无告示」这一条一起失效；移走「身份结构」问题，`isNormalHomepage` 与 `confirmHomepageIdentity` 一起失效。依赖单向：`page-notice` 只消费 `html-document.js`；`page-identity` 消费 `html-document.js` 与 `page-notice.js`；`probe-verdict` 消费两者与 `platform/profile.js`，无环、无深引用（全部经导出函数）。`hasPageNotice` 是纯函数（obs → 布尔），不碰外部状态；无新增 `extends`、无新增状态持有者（快照 31 个不变）。单文件 5031 / 5125 / 7445 B，均 < 20000 B。
3. **禁止补丁套补丁**：不是给三条分支各叠一层例外，而是把「页面是否自报维护/不可用」收成一处判据后，让 P 解析、已保存主页、可信 404/410 三条路径共同消费；缺口 2 是把已有族的必要条件放宽（时间副词可选），不是新增旁路；没有覆写、兼容层或旧分支残留。账目是判据转述与证据重写，不是后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：`hasPageNotice` 有两个生产调用点（P 解析分支、可信 404/410），`page-identity` 内部再消费一次，均有调用方；无新增公开面留给「以后可能」，无不可达分支（可信 404 分支的告示检查只在身份已可信后执行，不重复校验上层已保证的挑战页/非主页判断）；平台与 UID 仍由上层给出，`page-notice` 不解析 URL 或身份。
5. **必须留下良好的修改空间**：同一事实只表示一次——「什么算页面级告示」只在 `page-notice.js` 的 `FAILURE_NOTICE`/`unavailable` 两族定义，「告示出现即不确定」只在三条分类路径各调用一次同一函数；将来某平台需要新的告示写法，只加一条正则分支，不动调用链。判据改动的影响面被限制在 `page-notice.js` 一个文件（本轮三个缺口中的两个只需改此文件的一行正则）。

## 独立门禁（本轮实测）

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3292 / pass 3291 / fail 0 / cancelled 0 / skipped 1`，`777281.1658 ms`（`rem-r19-full-test.log`、`rem-r19-full-test-exit.txt`＝`EXIT=0`） |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行，`已实现 151 / 未实现 30 / 待依赖 15`） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`，实现 5031 / 5125 / 7445 B，用例 3117 / 2360 / 16634 / 3670 / 3289 B |

体积按派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。运行使用 Node v24.21.0，仅在测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`（本机代理，未清除时出网用例会经代理失败）。全仓运行把本机已有的 ripgrep 目录（`C:\Users\24964\.cache\codeartsdoer\bin`，rg 14.1.1）补进 `PATH`，原因同 r18：`artifacts/B06/m1/occupancy-zero-reader.test.mjs:16` 首条语句直接 `execFileSync('rg', …)`，`rg` 不在默认 `PATH` 时会在任何断言前抛 `spawnSync rg ENOENT`（环境事实，与本轮改动无关）。

全仓运行在源码与用例定稿后执行，之后只改了账目锚点（`fill.json`/CSV/`rule-table.md`）并重跑四校验器与三载体核对，`src/`、`tests/` 未再变动；无测试读取这三份账目（已核 `tests/` 内无 `fill.json`/`rule-table.md` 运行时读取）。唯一跳过项为 `r5 B1 监听不过：不发起探测、整口不合格`（候选口 7911—7918 被本机代理内核占用，环境不可构造，日志内含该诊断行），与基线一致。
