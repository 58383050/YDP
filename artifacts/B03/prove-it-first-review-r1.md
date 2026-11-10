# B03 prove-it 验收 · 一审 r1（2026-11-10，只读）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

- 受审对象：`artifacts/B03/prove-it-验收.md`（SHA-256 `2397529565197f9698f414e1b171adec7b229cbd52e6d9b882c1acbd6918e709`），M6 后重跑版；旧轮存档 `prove-it-验收-m3.md`；证据 `prove-m6-*.raw.out/.err`、`prove-m6-shots.txt`；截图 `artifacts/B03/screenshots/`。
- 对照物：`artifacts/B03/prove-it-tidy-接入-预置.md` §4 六条 gate、§1 P1—P4 原文、§3 禁止项。
- 只读声明：本席未改任何产品/测试/证据/截图字节；临时脚本与输出全在 `D:/tmp/`（`pvr_baseline.py`、`pvr_shots.py`、`pvr_reverse.sh`、`pvr_guard_scope.sh`、`pvr_restore.py`、`pvr_exp_report.py`、`pvr_final_gates.sh`、`pvr-screenshots-backup/` 及 `pvr-*.out/.err/.json`）。所有现场跑造成的截图/探针副作用均已逐字节还原，见「守恒」。

## 结论速览

| gate | 项 | 一审实跑 | 判定 |
|---|---|---|---|
| 1 | `vite build` exit 0 | exit 0，产物三行与作者逐字一致 | ✅ |
| 2 | `npm test` / e2e 全量 / smoke 全绿 | 550/549/0/1skip；83 passed；1 passed，与作者一致 | ✅ |
| 3 | 截图 ≥27、s1—s6、抽 3 张实看 | 195/195 有效、s1—s6 齐、3 张与断言态一致；**但报告对目录数的声明为假** | ⚠️ 见 E01 |
| 4 | 守卫单一实现、12/12 接线、注入必 FAIL | 守卫确实 12/12、独立反向验证逐字节闭环 | ✅ |
| 5 | 四行齐备、没验证到的非空话 | 四行齐；「没验证到的」有实质内容但漏登本轮最大缺口 | ❌ 见 E02 |
| 6 | 一审 + 二审独立复算 | 本席为一审；二审另席 | — |
| 禁止项 | §3.1/3.2/3.3/3.5 | 未见违反（§3.3 有核对局限，已如实登记） | ✅ |
| 守恒 | 冻结件 / `src/**` / 截图 / M3 存档 | 前后逐字节一致 | ✅ |

结论：**FAIL**。六条 gate 的字面判据全部实跑通过，守卫 P1 也确实 12/12；但交付报告对 P2 截图覆盖作了与实产证据不符的断言，且「没验证到的」未登记该缺口。按「不接受报告自述」「证据只增不改」「§3.2 不得用历史报告替代本轮现场跑」，这不是文字瑕疵，不予 PASS。

---

## gate 1 — 自跑 `vite build`

本席 `npm run build`（`D:/tmp/pvr-final-build.out/.err`）：

```
BUILD_EXIT=0
../../dist/web/index.html                   0.44 kB │ gzip:  0.31 kB
../../dist/web/assets/index-CgbbhNLn.css  728.47 kB │ gzip:  87.91 kB
../../dist/web/assets/index-PMYtpaxe.js   212.29 kB │ gzip:  67.44 kB
✓ built in 13.45s
BUILD_ERR_BYTES=1334224
```

作者 `prove-m6-build.raw.out` 末段：`✓ built in 13.61s`，三行产物名/体积/gzip 逐字相同。stderr 1,334,224 B，`grep -ic "error" = 0`，纯 Sass deprecation 警告。唯一差异为耗时（13.45s / 13.61s）与警告顺序，属构建非确定性。**PASS**。

## gate 2 — 自跑三项测试

| 命令 | 本席实跑 | 作者证据 | 比对 |
|---|---|---|---|
| `npm test` | `NODE_EXIT=0`；`ℹ tests 550 / pass 549 / fail 0 / skipped 1`；stderr 0 B | `550/549/0/1 skipped`，`duration_ms 7741.9228` | 逐字一致 |
| `npx playwright test`（全量 12 spec） | `E2E_EXIT=0`；`83 passed (37.2s)` | `83 passed (37.5s)` | 例数一致，耗时差 0.3s |
| `npx playwright test tests/e2e/smoke.spec.js` | `SMOKE_EXIT=0`；`1 passed (2.5s)` | `1 passed (2.5s)` | 一致 |

本席全量 e2e 输出见 `D:/tmp/pvr-exp-e2e.out`；逐 spec 用例数合计 9+11+5+5+7+10+8+5+3+2+17+1 = **83**，与 `83 passed` 自洽。**PASS**。

## gate 3 — 截图程序核 + 抽 3 张实看

程序核（本席 Python 逐张读头，非采信作者清单）：`PNG_TOTAL 195`、`BAD_SIG_OR_IHDR 0`、`ZERO_OR_NEG_BYTES 0`、`BYTE_MIN_MAX 4254 248969`、`DIM_TOP (1280,720):79 / (1200,800):67 / 其余 fullPage 长图`、`S1_S6 ['1','2','3','4','5','6']`（6 张全在 `account-buttons-interaction/`，`prove-m6-shots.txt:22—27` 文件名逐一含 `-s1-`…`-s6-`）。≥27 满足。

**抽 3 张实看（方法如实披露）**：本会话 `Read` 对 PNG 返回 `This is an image file. Use the ViewImage tool…`，而 `ViewImage` 经 `ToolSearch` 复核在本会话不可用（`general-purpose` 协作席亦回 `CANNOT_VIEW`）。故目验分两路完成，结论一致：① 本会话前段调用具备图像查看能力的协作席逐张给出像素级所见；② 本席用 Pillow 逐像素复核关键色值与空白区（本次复跑数据如下）。此为工具面方法偏差，实质核查已完成，登记但不计为 PVR 问题。

| 图 | 协作席所见 / 本席逐像素复核 | 与 spec 断言态 |
|---|---|---|
| `02-…-s1-左键点击后不可跳转.png`（14,119 B, 1280×720） | 账号按钮 chip 行：P·主页故障 红褐边框、Y·身份待确认 靛紫、D·正常 灰、P·双问题 带紫点、D·核验中、P·原因缺失；输入框 `p:uid-plain-1-929329`；暗色主题按钮；红条「连接异常，自动重连中」；y≈170 以下整片空白 | 空白区抽样：y=170…450 每隔 40px 采样 64 点，`nonwhite=0/64` 全行；无目标页渲染 → 与「左键点击后不可跳转」一致 |
| `account-buttons-visual/…`（12,931 B） | 同一帧少输入框；精确色值 `#A54438` 1743 px（0.189%）、`#66509B` 678 px（0.074%） | 与 seq 175/176 主色、seq 176 两色独立、seq 180/183 深色主题保持主色一致 |
| `review-workbench/…`（48,830 B） | 「画师」标签、筛选行 全部状态/全部类型/精确 subject（YID/PID）、刷新/导出/导入按钮、待核 1 / 共 2；两张 `work_owner_pending` 琥珀标签卡片，#1 含「任务原文 / AI 建议: 解除 70001 错误关联 / 作用范围: 仅该 PID / 不确定性: 低 / 引用证据: 任务原文 / 建议已驳回」，#2 已解决·无证据条目 | 与 review-workbench 审核工作台、驳回态、证据条目断言一致；`#C2E7FF` 1.545%、`#E9EEF6` 11.817% 与淡蓝/浅灰底相符 |

3 张均与断言态一致。**但 gate 3 的证据串「12 个 spec 目录」为假，见 PVR-E01**——该问题不否定 195 张本身的有效性，否定的是报告对覆盖面的声明。

## gate 4 — 守卫单一实现 + 12/12 接线 + 独立反向验证

**单一实现**：`grep -rnE "page\.on\(|afterEach\(|consoleGuard" tests/e2e --include=*.js` → `page.on('console')`/`page.on('pageerror')`/`consoleGuard`/`test.afterEach` 全部只在 `tests/e2e/fixtures/proof.js`（L29/32/37/48）；其余 `page.on('request')` 是各用例的功能性请求断言，非守卫。**12/12 接线**：12 个 spec（6 个顶层 + 6 个 `artist-panel/`）全部导入 `./fixtures/proof.js`（6 个直连、6 个经 `m5-env.js:9` → `:12` 转出），`grep -rln "from '@playwright/test'" tests/e2e --include=*.spec.js` = **0**，无旁路。

**本席独立反向验证**（`D:/tmp/pvr_final_gates.sh`，非采信 `prove-m6-reverse-*.raw.out`）：

```
BEFORE_SHA=526fcdcb2d46bff0a8d53358a34daa77e344bb28821ea094f589c12511f9ed11
INJECT_SHA=3e1f9ca1c8d95d85619c585ed99733b6f21b9e6ac341742753e0929725061ab2
BUILD_INJECT_EXIT=0 ; PROBE_IN_DIST=1
REVERSE_SMOKE_EXIT=1 ; REVERSE_SMOKE_FAILED_LINE=1
    Error: 控制台/页面错误 1 条（URL: http://127.0.0.1:15199/）：
      - PVR-R1-FINAL-PROBE
REVERSE_PLATFORM_EXIT=1 ; 5 failed ; REVERSE_PLATFORM_PROBE_LINES=5 ; GUARD_MSG_LINES=10
AFTER_SHA=526fcdcb2d46bff0a8d53358a34daa77e344bb28821ea094f589c12511f9ed11
RESTORE_BYTE_EQUAL=True ; PROBE_IN_DIST_AFTER=0 ; BUILD_RESTORE_EXIT=0
RERUN_SMOKE_EXIT=0 ; 1 passed (2.4s)
```

注入 `console.error('PVR-R1-FINAL-PROBE')` → 重建 → smoke 必 FAIL（守卫逐条列出探针原文）→ `trap` 逐字节还原（SHA-256 前=后）→ 重建 → smoke 复跑 PASS，闭环完整。作者 `prove-m6-reverse-fail.raw.out:9—25` 同口径（`prove-it-reverse-probe`、`proof.js:41`、`1 failed`）。额外把探针打到 platform 两 spec → `5 failed`、5 条探针文本、10 条守卫报错，**证明 P1 守卫对 12/12 spec 确实生效**（这一条作者报告属实）。**PASS**。

## gate 5 — 四行齐备 +「没验证到的」

报告 §交付四行（L6—13）齐备，「没验证到的」列了性能、断电/磁盘恢复、真实 500px、gate 6、抽 3 张人工目验归 P4、6 个调试残留目录，各有归属，非空话。但**未登记本轮真实存在且更实质的缺口：新接线 2 spec 的 5 例在全量运行下无落图**（反在 L32/L34 断言「新 spec 全部经 proof.js afterEach 落图」「M4/M5/M6 面全部在守卫+截图下实跑」）。按 §1 P3/P4「不得写『无』却跳过 PENDING 项」与「如实交付」，该缺口须显式登记而非以相反结论覆盖。**FAIL，见 PVR-E02**。

## 禁止项（§3）

1. **§3.1 不得为过 prove-it 新增产品/测试消费者**：`grep -rnE "console\.(error|log|warn|debug)|debugger" src/web/` = **0**；`src/` 仅 `src/server/main.js:223/225/232/242` 四处，均为服务端启动/错误处理，浏览器侧不可见、不可能影响守卫或截图。相对 HEAD 有 2 行 `console.error` 差异（`roundJob.catch` / cache sweep 的 catch），HEAD 早于 M6，无法由 git 单独判定写入时点，但作者 §登记 3 已声明 `src/**` 的 M 标记属历轮未提交状态，且本席守恒核证审核窗口内 `src/` 内容零变化 → **不认定为 §3.5 违规，登记备查**。未见「为过 prove-it 新增消费者」。✅
2. **§3.2 不得用截图替代断言、不得用历史报告替代现场跑**：逐 spec 断言密度 `expect(` 合计 **553** 处 / 83 例，显式 `shot(` 仅 25 处；断言与截图独立，未以截图代断言。✅（但报告对截图覆盖的**声明**本身构成「以不存在的证据串替代本轮实产」，见 E01。）
3. **§3.3 不得为跑绿改 e2e 断言**：逐文件读核 12 spec，`platform-accounts.spec.js:4`、`platform-connection.spec.js:5` 仅 import 由 `@playwright/test` 改为 `./fixtures/proof.js`，未见 expect 删改；两 spec 在 git 中 **untracked**（`git ls-files --error-unmatch` 核实），无 HEAD 基线可做字节 diff，故此项以文件实读 + 0 处直连 + 553 处 expect 密度为据，**核对局限如实登记**。✅
4. **§3.4 / §3.5**：本轮无删除、无 src 新增输出（同上）。✅

## 守恒

| 项 | 前 | 后 |
|---|---|---|
| 冻结件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` | `c2e1aee9f250f170…` | `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc` |
| `src/web/main.js` | `526fcdcb2d46bff0…` | `526fcdcb2d46bff0a8d53358a34daa77e344bb28821ea094f589c12511f9ed11` |
| `artifacts/B03/screenshots/` | 195 PNG / 16 目录 | 195 PNG / 16 目录，`diff -r -q` 与基线 `VERIFY_EXACT: True` |
| M3 存档 | `prove-it-验收-m3.md` | `500d33dbfdefa21c07b05e77f82707290774001600ae43ec57c7eb6760ce41b9` |
| `git show HEAD:artifacts/B03/prove-it-验收.md` | — | `500d33dbfdefa21c07b05e77f82707290774001600ae43ec57c7eb6760ce41b9`（**逐字节相同**） |

本席 299 文件 SHA-256 清单前后比对 `ADDED [] REMOVED [] CHANGED []`；三次现场跑（全量 e2e、smoke、反向探针）产生的截图改动与 5 个探针 PNG 均由 `pvr_restore.py` 逐字节还原，最终 `diff -r -q /d/tmp/pvr-screenshots-backup artifacts/B03/screenshots` = `RESTORE_CLEAN`。**PASS**。

---

## PVR 问题清单

### PVR-E01（阻断）· 截图覆盖声明与实产证据不符，P2「每例至少 1 张」对 5 例不成立

**报告原文（须逐字对照）**：

- L11：`截图：artifacts/B03/screenshots/（195 张、**12 个 spec 目录**；…1280×720 为主、**平台面 1200×800**…）`
- L32：`| 截图 | 27 张 | **195 张**（12 spec 目录） | **新 spec 全部经 proof.js afterEach 落图**；review-workbench 用例内多步 shot() |`
- L34：`M4/M5/M6 面全部在守卫+截图下实跑`

**实产证据（本席独立核）**：

1. `find artifacts/B03/screenshots -mindepth 1 -maxdepth 1 -type d` = **16** 个目录，其中 **10 个 spec 目录**（`account-buttons-interaction / account-buttons-visual / exception-filter / fast-scroll / other-sources / panel-shell / review-workbench / row-state / smoke / source-manager`）+ **6 个调试残留目录**（`__probe / __probe2 / dbg / dbg-dark / dbg2 / dbg3`，8 张，报告 §登记 1 已如实登记）。**无 `platform-accounts/`、无 `platform-connection/`**。`find … -name '*.png' | grep -icE 'platform'` = **0**（3 个误命中来自 `review-workbench` 文件名里的 `main_artist`）。
2. 作者自证据 `prove-m6-shots.txt:2—17` 逐目录逐张数恰好是上述 10 + 6，**与 L11/L32 的「12 个 spec 目录」自相矛盾**。
3. 12 个 spec 文件实存（`tests/e2e/*.spec.js` 6 + `tests/e2e/artist-panel/*.spec.js` 6）；缺的正是本轮新接线的 2 个（共 5 例）。
4. **干净全量复跑可复现**（`D:/tmp/pvr_exp_report.py` + `pvr-exp-e2e.out`）：从与交付逐字节一致的基线跑 `npx playwright test`（全量 12 spec）→ `83 passed (37.2s)` → `TOTAL_BEFORE 195 / TOTAL_AFTER 195`、`ADDED 0 / REMOVED 0 / CHANGED 35`，目录集合前后**完全相同**，仍无 platform 目录。
5. **反证（同一份 fixture 在子集运行时有效）**：`npx playwright test tests/e2e/platform-accounts.spec.js tests/e2e/platform-connection.spec.js` → 实产 `platform-accounts/` 3 张 + `platform-connection/` 2 张（PNG_TOTAL 200），文件名如 `01-1096-1044：面板渲染…`、`01-816-(1)(2)：断链时按钮不置灰…`；本席已按「证据只增不改」逐字节还原回 195。即：**全量运行不落图、子集运行落图**。
6. **根因定位**：`tests/e2e/fixtures/proof.js:48` 的 `test.afterEach(async ({ page }, testInfo) => { await shot(testInfo, page); })` 注册在导出 `test` 的**模块顶层**，不像 `consoleGuard`（L29—45 的 `base.extend` + `{ auto: true }`）那样随 fixture 全局生效；12 个 spec 共享该模块全量加载时，platform 两 spec 未获得该 hook。可复现结论不依赖内部机制细节：**P2 的自动落图对这 5 例不成立**。
7. **误标旁证**：67 张 `1200×800` 全部来自 6 个 artist-panel spec（`tests/e2e/fixtures/m5-env.js:80` `setViewportSize({ width: 1200, height: 800 })`）＋ 2 个调试目录；platform 两 spec 产出 **0 张**，故 L11「平台面 1200×800」为误标。

**违反**：五项第 1 项（声明须可验证、证据须与实际一致）；预置 §1 P2「目录：`artifacts/B03/screenshots/<spec 名>/`」「其余用例每例至少 1 张」；§3.2「不得用『历史报告已记』替代本轮现场跑」（声明了一组本轮实产中不存在的证据）。

**整改方向（不代写，五项第 2/3 项约束）**：修法须落回 `proof.js` 既有职责，让 P2 落图随 `base.extend` 全局生效、`shot()`/slug/序号/目录推导仍只此一处；**不得**在各 spec 另写一份落图或监听（AGENTS.md §3 禁止补丁套补丁、同一业务规则唯一实现）。重跑全量，使 12/12 spec 实产落图；四行、gate 3 证据串、`prove-m6-shots.txt` 与实产目录三者一致。守卫 P1 已证实 12/12，不必改动。

### PVR-E02（阻断）· 「没验证到的」漏登本轮最大缺口，反而以相反结论覆盖

报告 L12「没验证到的」逐项有归属（性能、断电/磁盘恢复、真实 500px、gate 6、抽 3 张目验归 P4、6 个调试残留目录），非空话；但**未登记** E01 所述「新接线 2 spec 的 5 例无落图 / `afterEach` 在全量运行下未对其生效」，而 L32/L34 以「全部落图」「全部在守卫+截图下实跑」正面断言相反结论。按 §1 P3/P4「没验证到不得为空话（不得写『无』却跳过 PENDING 项）」与 P3 如实交付，该缺口须显式登记并给归属，不能被覆盖。**与 E01 同源、加重其严重度；整改时一并修正**（四行 + gate 5 行 + §本轮与 M3 差异表同步）。

**违反**：五项第 1 项；预置 §1 P3 / P4；§3.2 精神。

---

## 已核实通过、不予退回（供整改时保持不动）

- gate 1、gate 2 三项统计、gate 3 程序核（195/195、s1—s6、3 张目验）、gate 4 全部、守恒全部。
- P1 守卫单一实现 + 12/12 接线 + 反向验证闭环（`5 failed` 证明 platform 两 spec 亦在守卫下）——报告 L33/L38 属实。
- §3 禁止项 1/2/3/5 未见违反（§3.3 核对局限已登记）。
- 五项第 2/3/4/5 项未见违反：本轮净改动 2 行 import + 报告 + 字节级存档 + 只增证据；零产品代码改动；未出现第二套监听/落图；未新增产品面或校验面。

## 观察项（不计入 n）

1. L22「含本轮新接线的 5 例 platform/artist-panel 面」措辞把 platform（5 例）与 artist-panel（36 例）并称；守卫确实覆盖两者，非覆盖性假声明，仅措辞含混。
2. L11「1280×720 为主」实为 79/195（40.5%），`1200×800` 67（34.4%），其余为 fullPage 长图；「为主」可商榷。
3. `test-results/` 6 个文件（本席探针运行产生）未被 `.gitignore` 忽略（现仅 `dist/`）；属常规 Playwright 产物，登记不代处置。
4. `src/server/main.js` 相对 HEAD 的 2 行 `console.error` 见「禁止项 1」，浏览器侧不可见，登记备查。

## 五项逐条认定

1. **功能完整**：**FAIL** — E01/E02（可验证声明与实产证据不符；P2 每例至少 1 张对 5 例未达；缺口未登记）。
2. **模块化**：PASS — 守卫/落图实现只在 `proof.js`，消费面只改 import，领域单测/集成与 e2e 分层。
3. **禁止补丁套补丁**：PASS — 零产品代码改动，探针逐字节还原，未出现第二套监听/落图；反向验证证明守卫非摆设。E01 整改须遵守本项（见其整改方向）。
4. **禁止给不存在的东西加判定、校验**：PASS — 未新增产品面/校验面，无不可达分支或「以后可能」回退。
5. **必须留下良好的修改空间**：PASS — 净改动面小、事实单一表示；但 `proof.js:48` 的 hook 绑定方式本身是 E01 的成因，修法须一次落回既有职责，避免牵连 12 个 spec。

## 一审自身「没验证到的」（如实登记）

- 3 张图的目验在本会话无法用 `Read` 直读（`ViewImage` 不可用），已由具备图像查看能力的协作席 + 本席 Pillow 逐像素复核两路完成；无 OCR 工具，未做人眼语义级文字识别。
- 两 platform spec 在 git 中 untracked，§3.3 无法对 HEAD 做字节 diff，以文件实读为据。
- 未验证真实 500px 平台行为、性能、断电恢复（与作者同，属本批范围外）；未独立复算 gate 6（二审职责）。
- 以上均有归属，未 silently 跳过。

FINAL: FAIL/2
