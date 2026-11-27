# B05 M5 整改 r10-b08：gate 脚本计数点前移

## 缺陷复述

`artifacts/B05/m5/build/run-e2e-1068.ps1` 在两条结果行都落到日志之前取计数：

```powershell
if ($okCount + $notOkCount -gt 0) { Start-Sleep -Seconds 3; break }   # 旧版
```

list reporter 逐例输出结果行，两例并行（`2 workers`）。第一条结果行出现即 `break`，此时第二条
尚未写盘，于是 `okCount` 只可能拿到 1；脚本却按「ok 必须恰为 2」判，得
`=== summary: ok=1 not ok=0 ===` 并 `exit 1`。日志里明明有 `ok 1` 与 `ok 2`——计数快照落后于日志。
后果是出场 gate 永远非 0，后续轮次只能用退出码判绿。

## 改法：计数点前移的判据

**判据是「日志里两条结果行齐」，不是固定 sleep，也不是「看见一条就等 3 秒」。**

1. 结果行的两种形态都认：
   - 通过：`ok N …`（list reporter 现状）／`✓ N …`（同族渲染）；
   - 失败：`x N …`（list reporter 现状）／`× N …`、`✘ N …`、`not ok N …`（旧版 TAP 风格）。
   实测依据：删掉 `window.scrollTo(0, 0)` 后 reporter 打的是 `x  2 …`，只匹配 `not ok` 会漏判，
   脚本只能靠 4 分钟超时兜底（见下文红态第 1 次运行的 `settled by: deadline`）。
2. 定论条件只有两个：
   - `ok + not ok ≥ 2`（两个 spec 各 1 例，故 2 条即齐）→ `settled by: both-result-lines`；
   - runner 进程已退出 → `settled by: runner-exited`（此时缺条自然表现为计数不足 2）。
   两者之外一律继续按 1 秒轮询，不提前取数。
3. **定论后重读一次日志**再算 `okCount` / `notOkCount`，退出码只认这份最终快照。轮询过程中的中间
   计数不参与判定，避免「边读边判」把半份日志当结论。
4. 退出码语义收敛为一种：`ok = 2 且 not ok = 0` → `exit 0`；其余（任一失败、缺条、超时）→ `exit 1`。
   无第二套成功路径，也没有「日志好看就给绿」的分支。

保留的原行为：跑前清 15199 端口 → `vite build`（失败即 throw）→ 跑两个 spec → 读日志计数 →
杀 runner 与端口持有者 → 打 summary → 退出码。日志仍落 `%TEMP%\r275-e2e-1068`，本目录只留脚本。

改动位置（`artifacts/B05/m5/build/run-e2e-1068.ps1`）：

- `:11-12` 计数点注释（为何必须等两条齐）；
- `:57-60` 通过行／失败行正则；
- `:62-69` `Get-ResultCounts` 纯读取函数；
- `:71-83` 定论轮询（`both-result-lines` / `runner-exited` / `deadline`）；
- `:85-89` 定论后重读并落最终计数。

## 反证 1：原样连跑两次（绿）

命令（产品仓根目录，脚本未改动产品代码）：

```powershell
powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1
```

第 1 次末行：

```
  ok 2 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:33:1 › 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (1.8s)
  ok 1 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:27:1 › 1068 普通后台刷新保位：内容变化跨页后仍回到当前作品（删掉锚点即红） (4.8s)
=== summary: ok=2 not ok=0 ===
EXITCODE=0
```

第 2 次末行：

```
  ok 1 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:33:1 › 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (2.5s)
  ok 2 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:27:1 › 1068 普通后台刷新保位：内容变化跨页后仍回到当前作品（删掉锚点即红） (9.1s)
=== summary: ok=2 not ok=0 ===
EXITCODE=0
```

两次都是 `settled by: both-result-lines`，`ok=2 not ok=0`，退出 0。两次的结果行顺序相反（`ok 2` 在前
／`ok 1` 在前），说明判定不依赖哪个 spec 先落盘。

## 反证 2：仓外副本删 `scrollTo(0, 0)`（红）

副本：`D:\tmp\r275-neg-080444`（robocopy 全量复制，排除 `.git`／`node_modules`／`_intake`／`dist`，
`node_modules` 用 junction 指向产品仓；产品仓文件未参与构建）。副本内把
`src/web/waterfall/WaterfallPage.vue:289` 的 `if (applied) window.scrollTo(0, 0);` 改为空语句后，
用同一脚本（副本内路径）运行。

第 1 次（计数正则只认 `not ok` 时）：

```
=== settled by: deadline ===
  x  2 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:33:1 › 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (972ms)
  ok 1 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:27:1 › 1068 普通后台刷新保位：内容变化跨页后仍回到当前作品（删掉锚点即红） (2.1s)
=== summary: ok=1 not ok=0 ===
EXITCODE=1
```

退出码对，但 `not ok=0` 且靠超时收口——失败行是 `x  2`，没被认出来。这正是上面第 1 条改动的由来。

第 2 次（补上 `x`／`×`／`✘` 失败行后，同一副本、同一改动）：

```
=== settled by: both-result-lines ===
  x  2 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:33:1 › 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (985ms)
  ok 1 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:27:1 › 1068 普通后台刷新保位：内容变化跨页后仍回到当前作品（删掉锚点即红） (2.0s)
=== summary: ok=1 not ok=1 ===
EXITCODE=1
```

红态立即收口（`both-result-lines`，非超时），`not ok=1`，退出 1。产品仓未被该实验触及：

```
$ Select-String -LiteralPath src\web\waterfall\WaterfallPage.vue -Pattern 'if \(applied\) window.scrollTo\(0, 0\);'
289: if (applied) window.scrollTo(0, 0);
```

## 判据实测

| 项 | 结果 |
|---|---|
| 反证 1（两次绿） | 两次 `ok=2 not ok=0`，`EXITCODE=0`（见上） |
| 反证 2（一次红） | `not ok=1`，`EXITCODE=1`，`x  2 … 688 整轮完成一律回顶` |
| `node --test` | `ℹ tests 1176` / `ℹ pass 1175` / `ℹ fail 0` / `ℹ skipped 1` |
| 脚本体积 | 5349 B（≤20000 B；不在钩子扩展名清单内，按工程习惯记录） |
| 产品代码／spec | 未改：`git status --porcelain -- src/web/waterfall/WaterfallPage.vue tests/e2e/waterfall/*.spec.js` 无 `M`（四个文件均为未跟踪 `??`，与本轮无关） |

## 五项自证

1. **功能完整**：缺陷的唯一义务是「gate 退出码可信」。证据＝两次绿 `EXITCODE=0` ＋ 一次红
   `EXITCODE=1` ＋ 红态 `x  2` 行，均为实际输出。无 seq 增删（本轮不新增规则，只修 gate 脚本）。
2. **模块化**：未新增模块、未新增 import、未新增跨层调用。脚本仍只做「构建→跑例→计数→收尾」，
   计数被收进一个纯读取函数 `Get-ResultCounts`（输入日志路径，输出两个计数，不碰外部状态）。
   无 `extends`。无新增全局可变状态：`$okCount` / `$notOkCount` 是脚本作用域的最终快照，与改前同类，
   未引入新的模块级持有者。体积 5349 B ≪ 20000 B，未逼近上限。
3. **禁止补丁套补丁**：没有第二套计数实现，旧分支是原地替换（`break` 条件改为「两条齐或 runner 退出」），
   不是在其上叠一层「再等 3 秒」「再读一遍兜底」。退出码只有一个判定式。
4. **禁止给不存在的东西加判定**：未新增命令行开关、未新增未调用函数、未对上层已保证的不变量重复校验
   （`vite build` 退出码仍只判一次）。失败行正则覆盖 `x`／`×`／`✘`／`not ok` 是因为 reporter 实测会打
   `x`，属现有事实而非「以后可能」。未写不可达分支：`deadline` 分支是超时兜底，红态第 1 次运行已实测走到。
5. **必须留下良好的修改空间**：计数逻辑集中在一处（`Get-ResultCounts` ＋ 单层轮询），后续换 reporter
   或增删 spec 只改「两条」这一个常量与两行正则，不牵涉构建、端口、日志路径。同一事实（何为结果行）
   只在 `$passLine` / `$failLine` 两处各表示一次，未在 summary 与判定里重复写正则。
