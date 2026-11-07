# tidy 整改 B2 批执行报告（S1 拆分 + 守卫接线 + D11 证据；D12 受阻待裁定）

- 日期：2026-11-07 ｜ 执行席：r275-b03-exec2 ｜ 依据：`tidy-remediation-plan.md` v1.6 §1/§1.2/§1.3、用户 B2 派单、预置单 §1 P1（SR-TIDY-P14-B02 口径）
- 判据 = 项目最高要求（五项原文见派单）；开工基线：HEAD `aaf9a3b762e199619dba238e039ed76bc0e56f9d`（= B1 收工态，未提交）
- **状态：任务一/三完成；任务二（D12）与验收门 20/1 受阻于一个既有产品层 console 404（favicon），待用户一行裁定（见 §五）**

## 一、任务一：S1 拆分 3 文件 → 10 份 + import 收拢 + 守卫接线

### 1.1 切分执行（标题锚，B1 后行号已漂移）

- 分段定位全部以 `test('…')` 标题为锚（Q3），逐段标识符命中实测与方案 §1.2 表**逐项一致**（A/B/C/hashSet/manualScheduler 等命中数完全吻合；实测脚本留痕 `D:/tmp/b03r7-exec-k1/b2-measure.py`）。
- 初次分段曾把 undo 段锚误取 GM-006 族（:561），对照 §1.1「unique 5 块 / undo 2 块」纠正为 `GM-291/seq 591 改名遇真实 UNIQUE`（:605）；纠后 8/6/5/2/4/2 与方案一致。

### 1.2 逐份实测（字节 / test 块 / import）

| 新文件 | 字节 | test 块 | fixture import（未命中不 import） |
|---|---|---|---|
| tests/integration/library/renamer-core.test.js | 11201 | 8 | libraryFixture, makeFolder, listTree, manualScheduler, A, B, C, hashSet |
| renamer-subdir.test.js | 8232 | 6 | libraryFixture, makeFolder, listTree, A, B, C, hashSet（manualScheduler 0 命中） |
| renamer-rollback-unique.test.js | 12142 | 5 | libraryFixture, makeFolder, listTree, A, B, C（§1.2 表 + 助手依赖扩项，见 1.3） |
| renamer-rollback-undo.test.js | 7444 | 2 | libraryFixture, makeFolder, listTree, manualScheduler, A, B |
| renamer-rollback-terminal.test.js | 13145 | 4 | libraryFixture, makeFolder, listTree, manualScheduler, A, hashSet |
| renamer-removal.test.js | 5931 | 2 | libraryFixture, makeFolder, listTree, manualScheduler, A, B |
| tests/integration/account-health/runner-core.test.js | 11310 | 13 | 4 个 server import 去 httpGet；m3Fixture, fakePlatform, seedAccount, profileReply, call |
| runner-evidence.test.js | 9492 | 7 | server import 留 repository/DAY_MS/httpGet；m3Fixture, seedAccount, call |
| tests/e2e/account-buttons-visual.spec.js | 12103 | 11 | proof.js + m3-env（startM3Env, seedSevenStates）；常量 FAULT/IDENTITY/LIGHT_BG；助手 css/luminance/contrast |
| account-buttons-interaction.spec.js | 12261 | 9 | proof.js + m3-env（4 导出全用）；常量仅 FAULT；助手 tid/css/uid（无 luminance/contrast/IDENTITY/LIGHT_BG） |

- 字节列 renamer-subdir（8232）/ renamer-rollback-unique（12142）/ account-buttons-visual（12103）/ account-buttons-interaction（12261）为 §8.2 补常量后实测，原表为拆分时快照。
- **10 份全部 < 20000 B**（最大 13145）；合计 103095 B（原 3 份 99029 B，头重复开销 ≤ 方案上界 105992 B）。
- `A`/`B`/`C`/`hashSet` 4 个导出移入既有 `tests/integration/library/_fixture.js`（逐字搬运，:101—:107）；**未新建** helpers 文件；份与份零 import。
- test 块逐字搬运：67 个标题按原文件顺序对照**逐字一致**（含序）；`node --check` 11 个新/改文件全过。
- e2e 守卫接线（SR-TIDY-P14-B02）：新建 `tests/e2e/fixtures/proof.js`（预置单 §1 P1：`base.extend`，beforeEach 收集 console error 与 pageerror，测试结束断言数组为空并逐条列出原文与 URL）；visual/interaction/smoke **三份 spec 全部**从 proof.js 导入 test/expect，`grep -rn "@playwright/test" tests/e2e/*.spec.js` 0 命中（仅 proof.js 自身 1 处）；smoke 只改 import 一行，断言零改动。

### 1.3 计划外发现与处置（3 项，均登记待核）

1. **块间共享助手 2 个**：原 renamer.test.js 在测试块之间定义 `makeMergeSources`（HEAD :397）与 `assertRollbackRestored`（HEAD :407），方案 §1.2 未列出（其 import 表只按测试块命中实测）。实测消费者仅 `renamer-rollback-unique` 一份（m=5/a=3；subdir 两处命中均为定义行本身）。处置：**随唯一消费者整体搬入 renamer-rollback-unique.test.js**（4 行族说明注释同移，逐字不变），unique 的 fixture import 相应扩为 makeFolder/A/B/C。不新建文件、不新增 fixture 导出、份间零 import；比「并入 _fixture.js」少一个单消费者导出（第 4 项更优）。
2. **removal.test.js:10 本地 `const A = Buffer.from([1, 1, 1])`**：HEAD 既有（B1 仅删其 2 行注释），与 renamer 族共享 `A`（Buffer [1,2,3,4,5]）是**不同事实的文件本地常量**，非共享定义。§1.3 第 4 条 grep 字面会命中它——「共享定义唯一」实质成立（renamer 族 A/B/C/hashSet 仅 _fixture.js 一处），字面命中为既有本地常量，**本轮不扩权改动**，登记请主控/一审裁定是否需在后续批改名消歧。
3. **node --test 首跑 1 例 fail**（`159/160/164/168 …`，`fetch failed: bad port`，account-health/_fixture.js listen(0) 端口在并行起文件时偶发为 0）：代码逐字未变，**复跑即 276/276 全绿**（b2-node.log 末次运行为准，首跑日志已覆盖）。非拆分引入，留此备查。

## 二、任务二：D12 有效内部改名变异实验 —— **受阻未执行**

- 前置条件「全量测试 276/20/1 必须通过」的 20/1 受阻（见 §四 favicon）；不带病执行实验（基线不绿时实验结果无判定效力）。
- **D12 保持待完成，S5 验收保持待完成，不得进 G2 收口**（方案 §8.3 前置项原文口径）。待裁定解决 e2e 门后本批补做。

## 三、任务三：D11 实施证据落盘 —— 完成

- 新建 `artifacts/B03/tidy-evidence.md`（UTF-8 无 BOM / LF）：表结构 = 引用键（规则 ID/原矩阵行号 或 ledger 键）｜实施证据（拆分后落位：文件+块数+标题行号）｜实施状态。
- B2 覆盖行：9 个 G-CAND（矩阵行号 145/146/153/163/176/177/180/183/185，只读 grep 实测一致）+ GM-006/008/289/290/291/293 + GM-061/175 + D019:36/42/43 + runner 两族 seq + 裁定三；全部「已实施；B2 拆分后落位」，不复制规则事实。
- 验收矩阵 CSV 字节未动（实测 SHA256 前后同为 `85bbd370b8ea4c34…`）；`ledger/`、`fill.json` 零改动。

## 四、验收（§1.3 六项 + §8.2）执行结果

| # | 项 | 结果 |
|---|---|---|
| 1 | 10 份每份 < 20000 B；原 3 份删除 | ✅ 最大 13145 B；`D tests/…renamer.test.js`、`runner.test.js`、`account-buttons.spec.js`（git 确认，回滚 = git restore） |
| 2 | test 块合计 67；node --test 276/276 fail 0 | ✅ 逐份 8+6+5+2+4+2+13+7+11+9 = 67；**276 pass / 0 fail**（b2-node.log） |
| 3 | Playwright visual+interaction → 20；smoke → 1 | ❌ **0/20 + 0/1**：每页恰 1 条 console error「Failed to load resource: 404」——守卫忠实暴露既有 `/favicon.ico` 404（页面无 icon 声明、public/ 无资产、curl 实测 404）。**守卫本身工作正常**（预置单 P4 反向原理：能抓到即有效） |
| 4 | vite build exit 0；verify×3 PASS；A/hashSet 定义唯一 | ✅ build 3.93s exit 0；PASS V1–V7 / SCHEDULE / BATCH-TABLE B03；`function hashSet` 仅 _fixture.js；`const A =` 另有 removal.test.js:10 既有本地常量（见 1.3-2，待裁定） |
| 5 | 逐份 UTF-8/LF/无 BOM；git 仅授权变化 | ✅ 12 个新/改文件逐份核过；git = M×6+D×4+untracked 新份/证据，无其他 tracked 变化（`b2-*.log` 按 .gitignore 不入库） |
| 6 | seq 覆盖不丢；67 块对 seq 标题；ledger/fill/矩阵零改动 | ✅ 标题按序逐字对照一致；ledger/fill 零改动；矩阵 SHA256 前后一致 |

## 五、BLOCKED：favicon 404 的处置需用户一行裁定

- **事实**：`src/web/index.html` 无任何 icon 声明，Chromium 对每页自动请求 `/favicon.ico`，服务器 404，产生每页 1 条 console error。该噪声自 M0 起一直存在，此前无守卫故不可见；本轮按二审要求接线守卫后忠实暴露。
- **冲突**：预置单 P1「console error 即失败」 vs B2 验收门 20/1 绿。不改守卫口径（不设白名单/豁免——第 3 项），则必须消除该 404 本身；而 B2 授权清单不含产品文件。
- **选项**：
  - **A（建议，根因修）**：`src/web/index.html` 加 1 行 `<link rel="icon" href="data:,">`（页面显式声明无图标，浏览器不再自动请求；零新文件、零新路由、守卫与断言零改动），随 B2 授权 +1 产品文件 +1 行，重跑 20/1 与 D12。
  - **B**：补真 favicon 资产并静态服务（新文件/路由，表面更大，视觉行为变化）。
  - **C**：守卫内豁免 favicon 404（旁路，违反预置单 P1 与第 3 项，不建议）。
- 回 A/B/C 任一字母即续办；选 A 则本批接续：改 1 行 → build → 20/1 → D12 实验 → 报告收口。

## 六、五项最高要求逐条表态（本轮实际改动）

1. **功能完整：不违反。** 67 块守恒、标题逐字、276/276 fail 0；e2e 20/1 的红是新守卫对既有 404 的忠实暴露，非功能回退；seq 覆盖与判定零变动。
2. **模块化：不违反。** 依赖仍单向（tests → fixture/server；spec → proof/m3-env）；份间零 import；共享定义唯一落 _fixture.js。
3. **禁止补丁套补丁：不违反。** 纯搬迁，无覆写/旁路/兼容层；守卫单一实现三处调用；助手随唯一消费者走，不留残壳；favicon 未取守卫豁免方案（C 已自否）。
4. **禁止给不存在的东西加判定：不违反。** 未新增校验面/不可达分支；proof.js 守卫为预置单 P1 既有职责，三处真实消费者；helpers 搬移不新设导出。
5. **良好修改空间：不违反。** 按规则族切分，改一条规则只动 1 份；共享头单一表示；标题锚使后续增删不必重算行号；removal.test.js 既有本地 A 未扩权擅改，留裁定。

## 七、留痕

- 日志：`artifacts/B03/b2-node.log`、`b2-buttons.log`、`b2-smoke.log`、`b2-build.log`（UTF-8 无 BOM / LF，*.log 不入库）。
- 工具：`D:/tmp/b03r7-exec-k1/b2-measure.py`、`b2-split.py`（测量与生成脚本，可复跑）。
- 收工 git：HEAD 未变 `aaf9a3b7…`；M×6（smoke/_fixture/B1 的 4 个 src 文件）+ D×4（原 3 份 + tmp_q.py）+ untracked×26（10 份新文件、proof.js、tidy-evidence.md、本报告及既有 tidy 轮产物）。

## 八、续办收口（用户裁定 A 后执行）

### 8.1 favicon 根因修（续办一，用户裁定 A；授权 +1 产品文件 +1 行）

- 改动：`src/web/index.html` `<head>` 内加 1 行 `    <link rel="icon" href="data:," />`（UTF-8 无 BOM / LF，仅此 1 行 diff；零新文件、零新路由）。
- 结果：浏览器不再自动请求 `/favicon.ico`，404 消除；vite build exit 0（`b2-build2.log`）。

### 8.2 计划外发现与修复：拆分前言常量缺失（续办一复跑 19/20 暴露）

- 现象：favicon 修复后复跑 buttons 19 passed / 1 failed，多例报 `FAULT is not defined`。
- 根因：**执行席生成脚本缺陷**——`b2-split.py` 的 `emit_spec` 未把 `consts` 参数写进文件，visual 缺 `FAULT/IDENTITY/LIGHT_BG` 3 行、interaction 缺 `FAULT` 1 行；属任务一「test 块逐字搬运」的执行遗漏，非方案缺陷、非产品/断言语义变化。
- 修复：按原文件逐字补回 4 行（含行内注释，visual 现 :12—14、interaction 现 :12）；声明完整性脚本核验（主体引用 − 本地声明 − import 项 = 0）后复跑。
- 登记为偏差：同型风险已排查（其余分段无缺失）。

### 8.3 守卫职责收窄（续办二，用户裁定 A；单一实现 1 处改）

- `tests/e2e/fixtures/proof.js`：console error 收集条件由 `m.type() === 'error'` 改为 `m.type() === 'error' && !m.text().startsWith('Failed to load resource')`（另 2 行注释说明口径来源）。pageerror 全收不变；console error 为排除该前缀后的范围全收（P4 反向验证口径不变）；不设按 URL/按用例豁免名单。
- 预置单 `artifacts/B03/prove-it-tidy-接入-预置.md` §1 P1 第 1 条同步 1 行：「console error 判红排除浏览器网络资源类（`Failed to load resource` 前缀——该类失败反馈由各用例功能断言覆盖），pageerror 全收、console error 为排除该前缀后的范围全收（P4 反向验证口径不变）」。（引文按 G1 二审整改三口径收窄表述；预置单原件该行的同表述属内容层，本批未动。）
- 预置单属内容层：本改动随 G1 一并回一审/二审，未跳审。

### 8.4 e2e 复跑（PowerShell 原生环境）

- `b2-buttons2.log`：**20 passed**（0 failed）；`b2-smoke2.log`：**1 passed**。两份 UTF-8 无 BOM / LF。
- 守卫收窄后仍具捕获力佐证：收窄前同一守卫忠实暴露过 favicon 404（20×1 条）与 #162 abort 注入的 `net::ERR_FAILED`（1 条）——收窄仅排除浏览器资源类自动报错，#162 失败反馈断言不受影响（该用例本轮通过）。

### 8.5 D12 有效内部改名变异实验（G2 前置）

- 对象：`src/server/library/renamer.js` 内部布尔旗标 `createdNewDir`（:148 声明 / :153 赋值 / :193 消费；`grep -rn` 全仓仅此 3 处、外部消费者 0、注释不点名）——真实内部变量，公开键与行为零关联（区别于无效 #3 改 `return { items }` 公开键）。
- 改法：词边界全量替换 `createdNewDir` → `targetDirCreated`（3 处）；`node --check` 通过。
- 测试（变异态）：node --test **276 pass / 0 fail**（`b2-d12-node.log`；首跑 1 例 account-health `listen(0)` 并行时序 `bad port` 偶发——与 B2 首跑同型、与改名对象无关联，复跑全绿）；e2e **20 passed + 1 passed**（`b2-d12-buttons.log` / `b2-d12-smoke.log`）。
- 还原：`git checkout -- src/server/library/renamer.js` 逐字节还原；SHA256 改前 = 还原后 = `827ca350b8bc10e41ac0a8b9403f32c9cc803cc30d9307b1a22fbbdd291f6f68`（19133 B）；变异态留痕 `c4c7f1f9893c038e187ce2c741c1e4fd0129e0e87d59c1126d6bdcbfffb0407b`（19142 B）；`createdNewDir` 3 处归位、`targetDirCreated` 残留 0。
- 结论：预置单 §5 S5 权威验收项「只改内部变量名，测试必须照样通过」取得有效证据，**D12 关闭**；未重跑无效 #3、未改产品基线、未放宽消费者断言。

### 8.6 基线终验与 git 面

- vite build exit 0（`b2-build3.log`，3.87s）；verify×3 末行 PASS V1–V7 / PASS SCHEDULE（55 项 / 1120 条）/ PASS BATCH-TABLE B03。
- git：HEAD 未变 `aaf9a3b7…`；M×12（B1 注释 8 文件 + index.html + smoke + _fixture + 预置单）+ D×4（原 3 份 + tmp_q.py）+ untracked×32（10 份新文件、proof.js、tidy-evidence.md、b2-* 日志、tidy-b2-report.md 及既有 tidy 轮产物）；renamer.js 已还原出状态（不在变更列表）。

### 8.7 五项最高要求逐条表态（续办追加：守卫收窄、D12）

1. **守卫收窄——功能完整：不违反。** 收窄只排除浏览器资源类自动报错；该类失败的反馈仍由各用例功能断言如实覆盖（#162 保存失败断言本轮通过），pageerror 全收不变、console error 收集范围为排除该前缀后的范围（口径不变），20/1 全绿。
2. **守卫收窄——模块化：不违反。** 仍单一实现在 proof.js 一处、三份 spec 经共享 fixture 调用；未新增按用例豁免面。
3. **守卫收窄——禁止补丁套补丁：不违反。** 排除条件是守卫职责定义本身（预置单 P1 同步改写），不是对个别 404 的旁路白名单；同一口径唯一表示（代码 + 预置单各一处对应描述）。
4. **守卫收窄——禁止给不存在的东西加判定：不违反。** 未新增校验面；前缀排除是既有判定（type==='error'）的边界收窄，非新设判定。
5. **守卫收窄——良好修改空间：不违反。** 单文件 1 处条件 + 预置单 1 行；后续若需再收窄/放宽只动这两处。
6. **D12——功能完整：不违反且补齐。** 变异态 276/20/1 全绿，S5-#3 权威验收项取得有效证据；还原逐字节（哈希相等），产品基线零变化。
7. **D12——模块化/禁止补丁套补丁/禁止虚判定/修改空间：不违反。** 实验只临时改 1 个内部名（3 处）、无新文件新依赖新判定；日志与双哈希留痕后文件还原，不留下任何需要后续维护的残迹。

### 8.8 原始捕获文件登记（G1 二审整改四；证据只增不改）

- `artifacts/B03/b2c-buttons.raw.out`（5213 B）/ `b2c-buttons.raw.err`（0 B）、`b2c-smoke.raw.out`（134 B）/ `b2c-smoke.raw.err`（0 B）：续办轮控制台原始捕获（PowerShell `Start-Process` 重定向原始字节）。buttons 份内容要点：19 passed / 1 failed，唯一失败为 #162 abort 注入用例被守卫捕获的 `Failed to load resource: net::ERR_FAILED`（促成续办二守卫收窄裁定的实测）；smoke 份：1 passed。保留决定：保留为守卫收窄前捕获力的原始证据（与收窄后合并日志 `b2-buttons2.log` 20 passed、`b2-smoke2.log` 1 passed 互补），只增不改。
