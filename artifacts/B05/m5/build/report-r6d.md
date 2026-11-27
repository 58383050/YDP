# B05 M5 整改 r6d（恢复保位 e2e 并跑绿；修失效注释）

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

## 一、spec 关键步骤（`tests/e2e/waterfall/1068-keep-position.spec.js`）

装配链一次走完，四段都在真实 `dist/web` + 真实服务上：

| 步骤 | 位置 | 钉住的事实 |
|---|---|---|
| 固定视口 `1280×800` | `:35` | 列数与内容高度可复现（r6b 失败成因①） |
| 轮询 `scrollHeight ≥ 1500` 后再滚 | `:50—:54` | `scrollTo(0,600)` 不落 0（r6b 失败成因②）；滚动后立即断言 `scrollY === 600` |
| 触发非重排完成 `reordered:false` | `:73` | 位置仍 `600`（GM-051/GM-250、RUN-02 保位） |
| 触发重排完成 `reordered:true` | `:82` | `scrollY === 0`（GM-319 不保位） |
| 每次触发后断言 `POST /api/waterfall/refresh` 恰增 1 | `:68` | 页面订阅真的成立、回调返回 `true`——位置断言不是「没人接也通过」 |

事件注入沿用该 spec 既有做法：向 `#app.__vue__.$similarity` 派发 `waterfall-changed` 事实，产品代码未加任何测试专用钩子。完成事实的 `reordered` 取值按 runner 写同一列的方式在临时真库摆好（`completeRound()`，`:26—:30`），读面仍是 `GET /api/waterfall/similarity/round`。

## 二、e2e 绿输出

```
=== vite exit: 0 ===
=== playwright: tests/e2e/waterfall/1068-keep-position.spec.js ===

Running 1 test using 1 worker

  ok 1 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:34:1 › 1068 非重排完成保位、整轮重排完成回顶（真实装配链，删掉接线即红） (645ms)
=== summary: ok=1 not ok=0 ===
SCRIPT_EXIT=0
```

## 三、变异反证（仓外副本，产品仓不动）

变异点＝`WaterfallPage.vue:288` 的 `if (applied && …)` 改成 `if (false && applied && …)`；副本内 `vite build` 后跑同一 spec：

```
  x  1 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:34:1 › 1068 非重排完成保位、整轮重排完成回顶（真实装配链，删掉接线即红） (692ms)

    Error: 整轮重排完成必须回顶（GM-319）
    expect(received).toBe(expected) // Object.is equality
    Expected: 0
    Received: 600

    > 84 |   expect(await page.evaluate(() => window.scrollY), '整轮重排完成必须回顶（GM-319）').toBe(0);
  1 failed
```

反证成立：装配断线（页面不再执行回顶动作）时该 spec 变红，且红在回顶断言而非保位断言——两段语义各自独立可证。副本目录在系统临时目录（`$env:TEMP\r275-mut-1068`），产品仓 `WaterfallPage.vue:288` 复查仍为原样 `if (applied && refreshPositionOf(detail) === 'top') window.scrollTo(0, 0);`。

## 四、`node --test` 末四行

```
ℹ pass 1081
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
```

（`tests 1082`、`duration_ms 22090.7438`、`exit=0`）

## 五、脚本用法（一行）

`powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1` → 清 15199 → `vite build` → 跑该 spec → 打印 `ok=/not ok=` → 杀端口；退出码 0＝`ok 1 / not ok 0`，已连跑三次（含一次日志改道后）均为 0。

## 六、N-01b

`tests/unit/web/1068-selection-wiring.test.js:2—:4` 已改为分工说明：本文件钉会话函数语义，`tests/unit/web/1068-keep-position.test.js` 钉纯函数 `refreshPositionOf` 各态，`tests/e2e/waterfall/1068-keep-position.spec.js` 钉页面调用点与「事件→会话→页面」装配。失效的 e2e 路径引用已清除。

## 七、五项自证

1. **功能完整**：一审 N-01a/N-01b 两条各有一份可运行证据——e2e `ok 1`（§二）＋变异红（§三）＋`node --test` fail 0（§四）；N-01b 落在 `1068-selection-wiring.test.js:2—:4`。
2. **模块化**：新增文件只有一个 spec（4984 B）与一个脚本；产品代码零改动，依赖方向、状态持有者均未变化，领域断言仍可脱离 UI 跑（`node --test` 不含本 spec）。
3. **禁止补丁套补丁**：恢复的是 r6 已有、被删的同一 spec，未新增第二套保位实现；位置语义仍只有 `refreshPositionOf` 一个权威点，spec 只消费不重写。
4. **禁止给不存在的东西加判定**：spec 未加产品测试钩子；两次触发之间无冗余断言（删掉了一行重复的 `scrollY === 600`）；脚本无未走分支。
5. **必须留下良好的修改空间**：位置语义、会话语义、装配三段各有唯一承载文件，改任一段只动一处；`completeRound()` 单一处摆放完成事实。

## 八、挂账（非阻断，供出口复跑）

- **本机 Playwright 收尾挂住**：runner 输出结果行后停在「Terminating the WebServer」不退出，与 spec 无关（未改动的 `admission.spec.js`、`similarity-subscription.spec.js` 同样挂住）。根因是 `node src/server/main.js` 在本机不响应终止信号。§五脚本按日志轮询结果行后主动收尾，因此可重复执行；这是运行形态，不改产品与断言。
- **日志改道**：脚本日志落 `$env:TEMP\r275-e2e-1068`，本目录只留脚本，避免运行产物堆进交付目录。
