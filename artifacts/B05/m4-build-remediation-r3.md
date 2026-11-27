# B05 M4 施工整改 r3

日期：2026-11-17。对象：二审增量 r2（`artifacts/B05/m4-build-second-review-r2.md`，首行 `M4_BUILD_SECOND_REVIEW_INC: FAIL/2`）的 §1.1（S-01 未闭合）与 §1.4（S-04 未闭合）。S-02／S-03 与 F-1／F-2 已解除，本轮不触碰。

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## §0 结论与改动清单

**两条阻断均按解除判据闭合：S-01 的资格改为「请求代号」——切离即永久失效，返回同一张卡不复活；S-04 的每个 keyup（含无动作键）都先重设导航门静默窗口，再判具体键。修前实输出→修后同输入实输出见 §1／§2，反向构造两条用例均红→恢复即绿。**

| 文件 | 字节 | 改动 |
|---|---:|---|
| `src/web/waterfall/PreviewImage.vue` | 6487 | S-01：`dead` 布尔量换成请求代号 `reqSeq`（自增），`isCurrent(token)` 单点判定，`load()` 三处提交点比对同一代号 |
| `src/web/waterfall/PreviewDialog.vue` | 10322 | S-04：`onKeyup` 先过 `passGate` 再判具体键（关闭路径保持原位） |
| `tests/e2e/waterfall/preview.spec.js` | 13201 | 新增 691 A→B→A 反例；**按 20 KB 上限拆分**（见 §4.2） |
| `tests/e2e/waterfall/preview-keys.spec.js` | 11969 | 同一次拆分的新文件：接收原有 692／698／701 系用例（断言逐字未改）＋新增 698 混合键反例 |

方案 **未改**（仍为 v3.2 `63664 B / 443 行 / ccc746ce…104d29`），因此不出 `m4-plan-change-3.md`：§5.4 `:250` 原文已写「两通道各持一个 500 ms 前导门：首次事件立即生效，**其后每个事件重设静默窗口**且不放行，静默满 500 ms 才重新武装」——即事件级而非「导航键级」，S-04 修法正是落回该句；§2／§5.3／§5.4 均未规定在途请求的资格判据，S-01 属实现内部表示，无语义冲突。

## §1 S-01 · 资格判定：请求代号取代 card 身份

### 1.1 修前（同输入，原始 stdout）

探针 `D:/tmp/b05-r3-s01-aba.mjs`：取 `PreviewImage.vue` 真实 `data`／`load`／`isCurrent`／`beforeDestroy`（`<script>` 提取后只替换 import 行），替身仅在 `fetch`／`URL`／`window` 边界；输入与二审 §2.2 同形（A1 在途→B→回 A 的 A2 成功→A1 迟到）。

```text
$ node D:/tmp/b05-r3-s01-aba.mjs
ABA_REJECT {"current":1,"image":"blob:audit-1","events":[["error","preview_fetch_failed"]],"generated":1,"revoked":0}
ABA_SUCCESS {"current":1,"image":"blob:audit-2","generated":2,"revoked":0}
ABA_AFTER_CLOSE {"generated":2,"revoked":1}
```

与二审给出的三行逐字相同：A2 已显示后 A1 的拒绝仍发 `error`（父侧写提示）；A1 的成功新建第二个 URL 且直接覆盖、不 revoke 前一个；关闭只回收当前那个，遗留一个。

### 1.2 修法

「同一张卡」不等于「同一次仍有效的请求」。改为**每代请求领一个自增代号**，切离即让旧代号永久作废：

- `data.reqSeq`（组件实例内，非模块级）从 0 起；
- `load()` 每次 `const token = ++this.reqSeq;`——切卡、返回同一张卡、关闭，都因序号推进而让上一代失效；
- 提交资格唯一判定 `isCurrent(token) { return token === this.reqSeq; }`，成功前、blob 后、catch 三处共用；
- `beforeDestroy` 只做 `this.reqSeq += 1`（原 `dead=true` 的同一职责，换成与切卡同一条失效机制——一个事实只留一种表示），再释放 URL、卸拖动监听。

没有 abort，`src/server/preview/cache.js` 的在途获取照旧独立完成（706 不变）；没有父侧过滤提示、没有显示后清洗、没有新增 prop／emit／导出。

### 1.3 落点

| 位置 | 内容 |
|---|---|
| `PreviewImage.vue:43` | `data` 增 `reqSeq: 0`（移除 `dead`） |
| `PreviewImage.vue:62-66` | `beforeDestroy`：`reqSeq += 1` → 释放 URL → 卸拖动 |
| `PreviewImage.vue:69-73` | `isCurrent(token)`：唯一提交资格判定（注释说明「代号而非 card 身份」） |
| `PreviewImage.vue:86-106` | `load()`：`const token = ++this.reqSeq`（:90）；`:94` 响应后、`:100` blob 后、`:103` catch 内三处同判 |

### 1.4 修后（同命令同输入，原始 stdout）

```text
$ node D:/tmp/b05-r3-s01-aba.mjs
ABA_REJECT {"current":1,"image":"blob:audit-1","events":[],"generated":1,"revoked":0}
ABA_SUCCESS {"current":1,"image":"blob:audit-1","generated":1,"revoked":0}
ABA_AFTER_CLOSE {"generated":1,"revoked":1}
```

- 第一行：`events:[]`，当前 A2 的图未被污染；
- 第二行：`generated` 仍为 1——A1 的迟到成功没有新建 URL，也没有替换当前图；
- 第三行：1 建 1 收，关闭后无遗留。

## §2 S-04 · 无动作 keyup 也重设静默窗口

### 2.1 修前（同输入，原始 stdout）

探针 `D:/tmp/b05-r3-s04-keyup.mjs`：调用 `PreviewDialog` 的**真实** `onKeyup` + `passGate`（`dispatch` 只收集意图），虚拟时钟；冻结参考用原件真实 `debounce`（`:5326-5336`，按行区间提取原文）包住同型 keyup 回调。

```text
$ node D:/tmp/b05-r3-s04-keyup.mjs
KEYUP_TRACE {"time":1000,"key":"ArrowRight","current":["next"],"frozen":["next"]}
KEYUP_TRACE {"time":1400,"key":"q","current":["next"],"frozen":["next"]}
KEYUP_TRACE {"time":1600,"key":"ArrowRight","current":["next","next"],"frozen":["next"]}
KEYUP_TRACE {"time":2100,"key":"ArrowRight","current":["next","next","next"],"frozen":["next","next"]}
WHEEL_FIRST true
```

第 3／4 行即二审 §1.4 的差异：q 在 `onKeyup` 里先 return，没重设窗口 → 1600 ms 的 ArrowRight 被放行（原件此时距上次 keyup 仅 200 ms，不放行），偏差点持续到后续事件。

原件实读依据：`debounce`（`:5326-5336`）对每一次调用都 `clearTimeout` 并重设 `delay`，仅 `immediate && !timer` 时立即执行；`onKeyup = debounce((ev) => { if (!isTriggerEvent.value) return; ...按键判定... }, 500, true)`（`:9540-9555`）——防抖包住**整个** keyup 回调，故无动作键同样延长窗口。

### 2.2 修法

把门的更新提到意图过滤之前，仍在既有 `onKeyup` 入口内（不叠第二层门、不复制 `passGate`）：

```js
const armed = this.passGate('keyGateTimer');   // 每个 keyup 都重设静默窗口
if (intent !== 'prev' && intent !== 'next') return;  // q/f/F 等：只延窗，不导航
if (!armed) return;                                  // 窗口内：不导航
if (!canNavigate(...)) return;                       // 放大非 FitToPage：不换图
```

关闭（Esc）仍是 `onKeyup` 的第一分支，before-gate 直接 dispatch——键集、关闭路径、放大守卫、`GATE_MS` 单常量、两通道独立门值均未变（`onWheel` 未动）。

### 2.3 落点

| 位置 | 内容 |
|---|---|
| `PreviewDialog.vue:172-187` | `onKeyup`：close 分支之后、按键过滤之前调 `passGate('keyGateTimer')`；`:181` 取 `armed`、`:182` 过滤非导航键、`:183` 用 `armed` |
| `PreviewDialog.vue:164-171` | `passGate` 方法体未改（r2 已正确） |
| `PreviewDialog.vue:188-192` | `onWheel` 未改（轮通道独立门值） |

### 2.4 修后（同命令同输入，原始 stdout）

```text
$ node D:/tmp/b05-r3-s04-keyup.mjs
KEYUP_TRACE {"time":1000,"key":"ArrowRight","current":["next"],"frozen":["next"]}
KEYUP_TRACE {"time":1400,"key":"q","current":["next"],"frozen":["next"]}
KEYUP_TRACE {"time":1600,"key":"ArrowRight","current":["next"],"frozen":["next"]}
KEYUP_TRACE {"time":2100,"key":"ArrowRight","current":["next","next"],"frozen":["next","next"]}
WHEEL_FIRST true
```

四个时间点与冻结原件逐点一致；轮门仍可独立首发。

## §3 新增用例（只新增，未改既有断言）

| 用例 | 位置 | 覆盖 | 实跑 |
|---|---|---|---|
| `691 A→B→A 往返：旧代请求的迟到结果被丢弃（不改提示、不替换图、不多建 URL）` | `tests/e2e/waterfall/preview.spec.js:219` | ① A1 在途→B→回 A（A2 成功）→A1 迟到拒绝：`preview-notice` 计数仍为 0、`src` 仍是 A2 的 blob；② 关闭重开后同型往返→A3 迟到成功：`URL.createObjectURL/revokeObjectURL` 计数与 `src` 均不变（旧实现会 +1 且不 revoke） | `22 passed (20.8s)`（最终 gate 两文件合计）；用例行 `[19/22] … preview.spec.js:219:1 › 691 A→B→A 往返…` |
| `698 混合键序列：无动作键同样重设静默窗口，静默 500 ms 后恢复导航` | `tests/e2e/waterfall/preview-keys.spec.js:223` | ArrowRight（导航 2/12）→400 ms 后 `q`（不导航）→200 ms 后 ArrowRight（不得导航，仍 2/12）→静默 700 ms 后 ArrowRight（恢复，3/12） | 用例行 `[22/22] … preview-keys.spec.js:223:1 › 698 混合键序列…`，同一 `22 passed` |

### 3.1 反向构造（临时还原旧行为 → 红；恢复 → 绿）

| 探针 | 临时改动 | 结果 |
|---|---|---|
| 691 A→B→A | `const token = this.card` + `isCurrent` 改回 `!dead && this.card === card`（即 r2 语义） | `1 failed`：`expect(received).toBe(expected)` `Expected: 0` / `Received: 1`（旧代失败写了提示） |
| 698 混合键序列 | `onKeyup` 改回「先过滤非导航键、再 `passGate`」 | `1 failed`：`toHaveText` `Expected: "2 / 12"` / `Received: "3 / 12"`（q 未延窗，导航被放行） |

两处临时改动均已还原：还原后重建产物回到 `dist/web/assets/index-CvuR41dN.js`（与还原前一次干净构建同名），`grep -n "NEGATIVE" src/web/waterfall/*.vue` 无命中。

## §4 未夹带证明

### 4.1 改动文件全集

```text
$ find src tests -type f -newer artifacts/B05/m4-build-remediation-r2.md
src/web/waterfall/PreviewDialog.vue
src/web/waterfall/PreviewImage.vue
tests/e2e/waterfall/preview-keys.spec.js
tests/e2e/waterfall/preview.spec.js
```

两产品文件＋两测试文件；`hd.js`（S-02／S-03 已解除）、`preview-model.js`、`preview/routes.js`、`preview/cache.js`、`hotkeys.js`、`PreviewToolbar.vue`、`fill.json`、`rule-table.md`、`m4-plan.md`、既有审核报告与 `m4-plan-change-1/2.md` 均未动（mtime 早于 r2 报告）。未新增导出、未改 `canNavigate` 签名、未新建产品文件、未加依赖、`grep -n "\bextends\b" src tests` 无新增。

### 4.2 一处必须登记的范围外动作：`preview.spec.js` 按 20 KB 上限拆分

派单允许「`tests/e2e/waterfall/preview.spec.js` 只加两条反例」。追加后该文件实为 **23944 B**，超过最高要求 2 的机检上限（`>20000 B` ⇒ count≠0，`pre-commit` 直接拒提交）。钩子原话禁止压缩、代码生成绕过、`--no-verify`、上调阈值，唯一合法解法是按功能边界拆分：

- `preview.spec.js`（13201 B）：打开／取图／关闭／缺席族（690、691×5、694、699、700、43、48、57、75）；
- `preview-keys.spec.js`（11969 B，新文件）：导航与键/轮前导门、四档缩放与旋转（692、698×4、701、701-a、701-b）。

拆分是**逐字搬运**：每条用例的函数体、断言、注释原样移动，仅两个文件各补一行交叉引用注释；未删改任何断言（`22 passed` 与拆分前 `22 passed` 为同一组用例）。这是本单唯一超出「允许写」清单的动作（新增一个测试文件，非产品文件），特此登记，如判定不可接受请回退该文件并由派单方另定拆分范围。

## §5 gate 实跑输出（原样，末行）

```text
$ node --test
ℹ tests 1024
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

```text
$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js tests/e2e/waterfall/preview-keys.spec.js --output=D:/tmp/m4fix-r3-split --reporter=line
  22 passed (20.8s)
```

```text
$ Get-ChildItem src,tests -Recurse -File（扩展名 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）
CODE_FILES=423
CODE_COUNT=0
```

```text
$ node tools/verify-batch-plan.mjs        → PASS V1–V7
$ node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05   → PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs           → PASS ZERO-READER keys=951
```

补充：`node --test` 首轮曾因 `PreviewImage.vue` 的 `hdUrlOf(this.card)` 触发 `tests/unit/platform/egress-whitelist.test.js` 的「唯一 fetch 地址必须由 `hdUrlOf(card)` 构造」静态扫描而 1 fail；改回 `const card = this.card; … hdUrlOf(card)`（语义不变，:89-91）后该文件 3/3 通过，全量回到 0 fail。未修改该守卫的断言或白名单。

## §6 五项逐条表态

1. **功能完整**：两条阻断各有修前／修后同输入 stdout（§1.1／§1.4、§2.1／§2.4）与可运行用例（§3），并各有反向构造证明断言有效（§3.1）。691／698 的既有覆盖未减少（`preview.spec.js:52/61/157/190`、`preview-keys.spec.js` 的 698 四例）。
2. **模块化**：资格判定留在 `PreviewImage` 的唯一请求提交职责内（`isCurrent` 一个方法、三处调用），父组件不读子字段、不二次过滤；`reqSeq` 是组件实例 data，不入模块级状态登记表；两个组件均未新增 `extends`、未加依赖；四个文件 6487／10322／13201／11969 B，均 < 20 KB，`CODE_COUNT=0`。
3. **禁止补丁套补丁**：S-01 是把 r2 的 `dead` 布尔量**换成**同一职责的代号机制（不是叠加第二道判定），失效只剩一条路径；S-04 是把门的位置移到既有入口的正确位置，没有新增门、没有复制 `passGate`、没有在父侧或渲染侧补偿。
4. **禁止给不存在的东西加判定**：`isCurrent` 有三个真实调用点（`:94`／`:100`／`:103`），无第四条分支；`onKeyup` 未为「未来键」预留分支，Esc／q／f／F 行为与 r2 一致；未加回退、未加不可达分支。
5. **必须留下良好的修改空间**：S-01 净减一个字段（`dead`→`reqSeq`，语义更窄），S-04 只移动一行调用位置；两处均未牵连其它模块；同一事实单点表示——「一代请求是否仍有效」只在 `isCurrent` 判、「门是否武装」只在 `passGate` 判、「每个 keyup 是否延窗」只在 `onKeyup` 一处表达。
