判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（一审全量、二审全量与增量均须判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

# B05 M5 整改 r6d（恢复保位 e2e 并跑绿；修失效注释）

## 一审 r6 判定（`artifacts/B05/review-m5/B05M5-build-first-r6.md` §3）
- **N-01a 阻断**：`1068` 的装配义务落在「事件 → 会话 → 页面」三段，现有单测只钉住中间一段（会话函数）与末端纯函数，删掉 `src/web/main.js:69` 的 `if (changed) selectionSubscribers();`、把 `WaterfallPage.vue:288` 改死分支，全量 1173 条仍 0 fail → 装配断线无人守。
- 一审已自证：把 r6 写过的 `tests/e2e/waterfall/1068-keep-position.spec.js` 放回仓外副本、**先 `vite build`** 再跑，该 spec **通过**；在 `WaterfallPage.vue:288` 改死分支后**变红**（`重排完成应回顶：Expected 0 / Received 600`）。r6b 那次红的成因是 `dist/web` 未重建（旧 bundle）。
- **N-01b 阻断**：`tests/unit/web/1068-selection-wiring.test.js:2` 注释仍指向已删的 e2e 路径。

## 硬约束
- 单轮最多读 5 个文件；不列目录、不读 `artifacts/`、不读 `_intake/`。
- 每做完一件立刻写进 `artifacts/B05/m5/build/report-r6d.md`。
- 只允许写：`tests/e2e/waterfall/1068-keep-position.spec.js`、`tests/unit/web/1068-selection-wiring.test.js`（仅第 2 行注释）、`artifacts/B05/m5/build/run-e2e-1068.ps1`、`artifacts/B05/m5/build/report-r6d.md`。

## 三件事
### 一、恢复并跑绿 `tests/e2e/waterfall/1068-keep-position.spec.js`
按 r6b 那版结构重写（4231 B 那一版的思路），补上一审指出的两个前提：
1. `page.setViewportSize({ width: 1280, height: 800 })`；
2. 进入页面后先轮询 `document.documentElement.scrollHeight >= 1500`（否则 `scrollTo(0,600)` 落 0，这正是 r6b 那次失败的直接原因）；
3. 再 `window.scrollTo(0, 600)`，确认 `scrollY === 600`，然后触发一次**非重排**完成事实（`reordered: false`）→ 断言 `scrollY` 仍 `600`（保位）；
4. 再触发一次 **重排** 完成事实（`reordered: true`）→ 断言 `scrollY === 0`（回顶，GM-319）。
事件注入方式沿用该 spec 已有做法（真实 `dist/web` 页面 + 向 `similaritySession` 派发 `waterfall-changed`，或页面暴露的既有入口），不要在产品代码里开测试专用钩子。

**跑之前必须重建前端**：`npx vite build`（r6b 就是漏了这一步）。跑：
```powershell
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$conns = netstat -ano | Select-String ":15199"
$procIds = $conns | ForEach-Object { ($_ -split '\s+')[-1] } | Sort-Object -Unique
foreach ($procId in $procIds) { if ($procId -match '^\d+$') { Stop-Process -Id ([int]$procId) -ErrorAction SilentlyContinue } }
Start-Sleep -Seconds 2
node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/1068-keep-position.spec.js --reporter=line
```

### 二、写跑法脚本 `artifacts/B05/m5/build/run-e2e-1068.ps1`
内容＝清 15199 端口 → `npx vite build` → 跑该 spec → 打印 `ok/not ok` 计数 → 杀端口。**必须能重复执行**，供 M5 出口复跑。

### 三、修 N-01b
`tests/unit/web/1068-selection-wiring.test.js:2` 注释改为指向 `tests/unit/web/1068-keep-position.test.js`（纯函数单测）与 `tests/e2e/waterfall/1068-keep-position.spec.js`（装配链 e2e），两者分工写清：前者钉函数语义，后者钉页面调用点。

## 判据
1. e2e `1 passed`（贴完整 `ok 1` 行与耗时）。
2. 变异反证（在**仓外副本**做，产品仓不动）：把 `WaterfallPage.vue:288` 改成 `if (false && applied && …)`，重建 dist 后同一 spec 必须**变红**，贴红行（`Expected: 0 / Received: 600`）。
3. `node --test` → fail 0。
4. `Test-Path tests/e2e/waterfall/1068-keep-position.spec.js` → True；脚本存在且可跑。

## 交付
`artifacts/B05/m5/build/report-r6d.md`：spec 关键步骤（viewport／scrollHeight 等待／两次事件）／e2e 绿输出／变异红输出／`node --test` 末四行／脚本用法一行。
