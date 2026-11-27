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

# B05 M5 整改 r6b（收尾三件事，禁止扩大）

r6 已完成两件并落盘（`tests/unit/waterfall/689-similarity-read-face.test.js` 只剩行为断言；`tests/unit/web/1068-selection-wiring.test.js` 已改为会话层行为断言；新增 `tests/e2e/waterfall/1068-keep-position.spec.js`）。剩三件收尾。

## 硬约束
- 单轮最多读 4 个文件；不列目录、不读 `artifacts/`、不读 `_intake/`。
- 每做完一件立刻把结果写进 `artifacts/B05/m5/build/report-r6.md`（**追加**，不要覆盖已有内容；若文件不存在则新建）。
- 只允许写：`src/server/main.js`、`artifacts/B05/m5/build/report-r6.md`。测试文件若必须微调，允许改 `tests/e2e/waterfall/1068-keep-position.spec.js`。

## 收尾一 · e2e 跑通（上次卡住是因为 15199 端口被占，不是用例错）
`playwright.config.js` 的 `webServer` 用固定端口 15199 起 `node src/server/main.js`，上次直接跑时端口被旧进程占住 → 卡在等待 `/api/health`。按既有跑法先清端口：

```powershell
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$conns = netstat -ano | Select-String ":15199"
$procIds = $conns | ForEach-Object { ($_ -split '\s+')[-1] } | Sort-Object -Unique
foreach ($procId in $procIds) { if ($procId -match '^\d+$') { Stop-Process -Id ([int]$procId) -ErrorAction SilentlyContinue } }
Start-Sleep -Seconds 2
node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/1068-keep-position.spec.js --reporter=line
```

**超时上限 6 分钟**；若仍 TIMEOUT，不要反复重试，改为在报告里如实写「e2e 本机 webServer 起不来（附 netstat 证据）」，并把该 spec 的保位断言下沉为 `tests/unit/web/1068-keep-position.test.js`：对 `src/web/waterfall/waterfall-model.js` 的 `refreshPositionOf` 做纯函数断言（重排且位置 `top` → `'top'`；非重排 → 非 `'top'`；未知 detail → 默认值），文件名带 `1068-` 前缀保证 seq 覆盖。

## 收尾二 · 删 `src/server/main.js:190-196` 的陈旧注释
两处仍写「本 M 未构造 engine」「engine 生产接线仍随 B05/B06 组合根落地」，与 `:290` 已装配 `createCrawlEngineWiring` 相反（一审 r5 N-02）。删这两段，事实只留在 `:288-289` 一处。删完确认 `main.js` 仍 ≤20000 B。

## 收尾三 · 变异反证（必须做，自证新断言有失败可能）
把 `src/web/waterfall/similarity-session.js` 复制到仓外临时目录，只注释掉 `applyToViewers` 开头的零订阅守卫（`if (appliedSubscribers.size === 0) return false;`），用该副本跑 `tests/unit/web/1068-selection-wiring.test.js`，必须**变红**；跑完恢复（原文件不动，只跑副本）。贴两次输出。

## 交付
`artifacts/B05/m5/build/report-r6.md` 追加：e2e 实际输出（或 TIMEOUT 证据 + 下沉方案结果）、`main.js` 删注释前/后字节、变异反证两次输出、`node --test` 末四行、`node tools/export-contract.mjs` 的 `seq=` 一行、五项自证。
