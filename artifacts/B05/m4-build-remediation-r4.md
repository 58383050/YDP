M4_BUILD_REMEDIATION_R4: S-05 CLOSED / S-06 CLOSED

# B05 M4 施工整改 r4（S-05 列数档 ＋ S-06 译表到达时序）

日期：2026-11-17。依据＝`artifacts/B05/m4-build-second-review-r4.md` §1.3（S-05）与 §1.4（S-06），
该轮全量二审 `FAIL/2`。本轮只改派单授权面：`SettingsDialog.vue`、`main.js`、两个指定 e2e spec、
本报告与 `m4-build-report.md` 相关行。S-01—S-04、F-1／F-2 未触碰。

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承；状态纪律；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## §0 结论与改动清单

两条阻断均按根因修正，未改契约、未新建产品文件、未新增依赖、未新增 `extends`、未新增模块级可变状态。
方案 v3.2 的「0＝自动、1..N＝固定」与原件 `allColList` 不冲突（未登记删档选择），故不新建
`m4-plan-change-3.md`。

| 文件 | 字节 | SHA-256 | 性质 |
|---|---:|---|---|
| `src/web/shell/SettingsDialog.vue` | 9438 | `6dce6faaaf5c448c6846b926790998ad6cdbb613a0c94c6105fa8307e65ec20d` | S-05 唯一列数控件选项表 |
| `src/web/main.js` | 4717 | `528d79b685f870a2eed3321862a1190fefc06c6507fecddce029fb768b26e116` | S-06 启动装配 await |
| `tests/e2e/waterfall/waterfall.spec.js` | 19939 | `94ec932f0a34978268c1b36204157c4f4503797aa67d61c95dc8323cc0c7586a` | S-05 用例修正＋>8 链路 |
| `tests/e2e/waterfall/tag-display.spec.js` | 9667 | `798772db5d9ed2fef1773e31c139f9068d68bd9d738f71555697e406ccf78a9c` | S-06 时序用例＋失败分支 |
| `artifacts/B05/m4-build-report.md` | 27555 | `1012c6989ce2880cd801fd817a48b570458b13325c70c1e3c15f2dd98f330d50` | 697／B05-R3 承接段同步 |
| `artifacts/B05/m4-build-remediation-r4.md` | 本文件 | — | 整改记录 |
| `dist/web/*`（生成物，`.gitignore:15` 已忽略） | — | — | e2e 静态根重建（`index-CMp_GXkN.js` 406061 B） |

`waterfall.spec.js` 修正后 19939 B ≤ 20000 B（新增断言同时删掉了与值集断言重复的 `count` 断言，
未删任何业务覆盖）；全仓代码扩展名 `>20000` count=0。

## §1 S-05：697 原有合法列数档被收窄

### 1.1 原件核对

冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`：

- `:8751` `const allColList = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20];`
- `:8752` 只有 `settings.masonryLayout == "virtual"` 分支按窗口宽过滤，其余布局原样使用全表；
- `:8833`—`:8835` 把 `col[0]` 直接写入 `settings.selectedColumn`（真实选择动作）。

本工程已选单一 Grid 布局（`construction-plan.md:480`／`:599`），`virtual` 的窗口过滤不适用，
因此**全部固定档保留**＝逐字采用 `allColList`；不存在「>8 不适用」的原件依据。

### 1.2 缺陷与修法

修前 `SettingsDialog.vue:75-78` 只列 0—8，`:74` 的「超过 8 不可用」无规则依据；`:15` 的
`v-for="opt in columnOptions"` 只渲染这份表。消费端并不受限：`prefs.js:43` 接受所有非负整数，
`layout-model.js:13-15` 接受正整数，`SettingsDialog.loadColumns:134` 能读回 9／20——但界面没有
对应单选项。

修法（`SettingsDialog.vue:73-80`）：选项值集改为原件全表，选项对象由同一份值集派生
（值集是该事实的唯一表示）：

```js
const COLUMN_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20];
const COLUMN_OPTIONS = COLUMN_VALUES.map((n) => ({
  value: n,
  label: n === 0 ? '自动（随窗口宽度）' : `${n} 列`,
}));
```

未动：服务端 `prefs.js:41-44`（仍接受全部非负整数，未改上限）、`layout-model.js`（固定值原样）、
`loadColumns`（0／缺失＝自动，其余整数原样回填）、`saveColumns`（成功才 `bumpColumnsRevision`，
信号不带值）、`WaterfallPage.vue:132/:179`（订阅后重读同一偏好）。没有第二个设置控件。

### 1.3 修前／修后同输入输出（原始 stdout）

输入形状照二审 `COLUMNS_RANGE`／`COLUMNS_CONSUMER`。探针在仓库根以 Node 标准输入执行：读冻结
`allColList`、读 `SettingsDialog.vue` 的真实选项声明、调用真实 `validatePrefValue`
（`src/server/waterfall/prefs.js`）与真实 `columnCount`（`src/web/waterfall/layout-model.js`），
按 `loadColumns` 同一映射求 draft 并统计匹配单选项。

**修前**（`COLUMN_OPTIONS` 尚为字面数组，直接取该声明求值）：

```text
COLUMNS_RANGE {"frozen":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"ui":[0,1,2,3,4,5,6,7,8],"missing":[9,10,12,14,16,18,20]}
COLUMNS_CONSUMER {"value":9,"persisted":"9","rendered":9,"draft":9,"matchingRadioOptions":0}
COLUMNS_CONSUMER {"value":20,"persisted":"20","rendered":20,"draft":20,"matchingRadioOptions":0}
```

（与二审 r4 §1.3 三行逐字一致。）

**修后**（同一探针改取 `<script>` 块中真实声明；修后声明已由映射派生，故求值真实 `COLUMN_OPTIONS`）：

```text
COLUMNS_RANGE {"frozen":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"ui":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"missing":[]}
COLUMNS_CONSUMER {"value":9,"persisted":"9","rendered":9,"draft":9,"matchingRadioOptions":1}
COLUMNS_CONSUMER {"value":20,"persisted":"20","rendered":20,"draft":20,"matchingRadioOptions":1}
```

### 1.4 测试

`tests/e2e/waterfall/waterfall.spec.js:336-367`：把错误的「选项数=9」替换为**逐档值集等于原件
`allColList`**（`evaluateAll` 取 DOM 顺序，`toEqual` 同时覆盖个数与值、无重复），并把选中链路换成
**>8 档 12**：选择 → 保存 → 即时 `repeat(12, 1fr)` → reload 后仍 `repeat(12, 1fr)` → 重开设置
`columns-12` 已选中 → 回「自动」→ `repeat(3, 1fr)`。12 列是真实渲染列数（`WaterfallMasonry.vue:57`
`repeat(${cols}, 1fr)`，`cols` 来自同一 `columnCount`）。

## §2 S-06：异步译文到达改变正在选中的文本

### 2.1 契约核对

G-CAND-46（seq 41）要求「选择文本时不跳变」；方案 v3.2 `:253`／`:335` 要求预热完成后再渲染、
选文不跳变。修前可达路径：`main.js:44` 调 `ensureTags()` 不 await，`:45` 立即创建可交互根实例；
`tag-cn.js:20` 成功后整体换表；`PreviewToolbar.vue:94-95`／`:58` 在译文到达后插入 `[ 译名 ]`。
即「启动期一次换表」会落在用户已选中原文之后。

### 2.2 修法（现有启动装配职责内，不新增参数／导出）

`src/web/main.js:42-45`：把预热并入既有的「先 await 完成、再创建可交互根实例」装配链——主题、
键位之后加 `await ensureTags();`，`:46` 才 `new Vue(...)`。译表唯一的写点（`tag-cn.js:20`）因此
必然早于任何一次标签渲染；挂载后不再有第二次换表，迟到译表在结构上不存在。

失败即放行沿用既有判据，不新增超时／回退：`tag-cn.js:18` 非 2xx 直接 `return`，`:21-23` 异常
吞掉保持空表。`ensureTags()` 在成功与失败（含非 2xx）上都 resolve，`await` 不会把页面钉在
等待态；失败后照常交互、只显原文。未引入第二词典、未做后置选区修补、未加并行覆盖层。

### 2.3 修前／修后同输入输出（原始 stdout）

输入形状照二审 `LATE_TAG_SELECTION`：挂起 `GET /api/waterfall/tag-cn` → 让页面进入可交互 →
选中 `touhou` 全部内容 → 释放成功响应 → 读文本与 `window.getSelection()`。探针用真实 `dist`
（修前为 r3 构建 `index-Comp0iPB.js`）＋真实进程内服务（`tests/e2e/fixtures/waterfall-env.js`）
＋系统 Chrome，不落仓内文件。

**修前**：

```text
LATE_TAG_SELECTION {"before":{"text":"touhou","selected":"touhou"},"after":{"text":"touhou [ 东方 ]","selected":"touhou [ 东方 ]"}}
```

（与二审 r4 §1.4 逐字一致：用户已选文本被追加译文。）

**修后**（同一输入；因交互边界现在只会在取表完成后出现，先记录边界状态再释放）：

```text
LATE_TAG_BOUNDARY {"whileHeld":{"cards":0,"preview":0}}
LATE_TAG_SELECTION {"before":{"text":"touhou [ 东方 ]","selected":"touhou [ 东方 ]"},"after":{"text":"touhou [ 东方 ]","selected":"touhou [ 东方 ]"}}
```

挂起期间不存在可选的标签文本（卡片 0、预览 0），释放后首帧即含译名，选中后文本与 `Selection`
均不变。

### 2.4 失败分支与「不永久等待」证明

`tag-display.spec.js` 新增失败用例：把取表拦成 `500` 后，页面仍渲染卡片、可打开预览、标签为
`touhou`（不伪造译名、无空方括号），点击标签仍打开平台标签页（入口可用）。「不永久等待」的
依据是 `ensureTags` 的既有失败判据（非 2xx／异常即返回，`tag-cn.js:18/:21-23`），本轮未改动它；
等待上界由此判据保证，不是新造的超时回退。

## §3 新增／修正用例（实跑行）

| 用例 | 落点 | 实跑行 |
|---|---|---|
| `697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表`（修正） | `waterfall.spec.js:339` | `[22/22] … › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表` |
| `41/B05-R3 迟到译表不改写已选文本：挂起取表→交互边界→释放响应`（新增） | `tag-display.spec.js:70` | `[4/11] … › 41/B05-R3 迟到译表不改写已选文本：挂起取表→交互边界→释放响应` |
| `41/B05-R3 取表失败不永久等待：可交互、原文如实显示、标签入口可用`（新增） | `tag-display.spec.js:110` | `[5/11] … › 41/B05-R3 取表失败不永久等待：可交互、原文如实显示、标签入口可用` |

既有 `41/B05-R3 选文不跳变`（`:52`）保留未改；其余用例断言未动。

## §4 未夹带证明

本席接手后（2026-11-17 04:30 起）`src`／`tests`／`artifacts/B05`／`dist` 下被写的文件只有：

```text
artifacts\B05\m4-build-report.md         27555 2026/11/17 4:57:19
dist\web\assets\index-CMp_GXkN.js       406061 2026/11/17 4:36:29
dist\web\assets\index-ZfnJ-PkN.css      770748 2026/11/17 4:36:29
dist\web\index.html                        445 2026/11/17 4:36:29
src\web\main.js                           4717 2026/11/17 4:35:35
src\web\shell\SettingsDialog.vue          9438 2026/11/17 4:35:34
tests\e2e\waterfall\tag-display.spec.js   9667 2026/11/17 4:35:45
tests\e2e\waterfall\waterfall.spec.js    19939 2026/11/17 4:37:03
```

`dist/` 是 e2e 静态根（`waterfall-env.js:40-47`）且被 `.gitignore:15` 忽略，重建只为让 e2e 消费
本轮代码（旧包 `index-Comp0iPB.js` 已不在，`dist/web/index.html` 指向新包）。仓库当前整体处于
大量未跟踪状态（B05 全目录未提交），故「改动面」以 mtime 为准，不以 `git status` 的 `??` 计数：

```text
 M src/web/main.js
?? src/web/shell/SettingsDialog.vue
?? tests/e2e/waterfall/tag-display.spec.js
?? tests/e2e/waterfall/waterfall.spec.js
?? artifacts/B05/m4-build-report.md
?? artifacts/B05/m4-build-remediation-r4.md
```

未改：`prefs.js`、`layout-model.js`、`tag-cn.js`、`PreviewToolbar.vue`、`WaterfallPage.vue`、
`fill.json`／`rule-table.md`、既有审核报告、`m4-plan-change-1/2.md`、方案 v3.2（无冲突，无需变更单）。

## §5 gate（原样输出）

### 5.1 `node --test`

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 21081.2603
```

（EXIT=0）

### 5.2 指定两个 e2e

```text
tests/e2e/waterfall/waterfall.spec.js => EXIT=0 | 22 passed (13.5s)
tests/e2e/waterfall/tag-display.spec.js => EXIT=0 | 11 passed (10.1s)
```

**运行形态说明（如实登记）**：本席 shell 无 `taskkill` 权限（`taskkill /PID … /F` ⇒ `ERROR:
Access denied`），Playwright 的 `webServer` 插件拆除因此必然 60 s 超时并把整轮 exit 置 1——这是
**未改动的 `preview.spec.js` 单例也复现**的环境现象（该次复跑：用例 `1 passed`，随后
`Timed out waiting 90s for the teardown for plugin setup to run`）。这两个 spec 各自经
`waterfall-env.js` 起进程内服务、只用 `env.baseUrl`（`waterfall.spec.js:39`、
`tag-display.spec.js:28/79/121`），不使用 config 的 `baseURL`／`webServer`；故用临时配置
（`%TEMP%/b05-m4-r4-pw.config.mjs`：同 `testDir`／同 chromium＋chrome 项目，仅去掉无人消费的
`webServer`）复跑取得上面的 exit 0。用例覆盖与断言未因该配置改变。

### 5.3 单文件体积

```text
CODE_FILES=423
OVER_20000_COUNT=0
```

### 5.4 四校验器

```text
node tools/verify-batch-plan.mjs => EXIT=0 | PASS V1–V7
node tools/verify-schedule.mjs => EXIT=0 | PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05 => EXIT=0 | PASS BATCH-TABLE B05
node tools/verify-readers.mjs => EXIT=0 | PASS ZERO-READER keys=951
```

## §6 五项逐条表态

1. **功能完整**：S-05 值集在 `SettingsDialog.vue:76` 与原件 `:8751` 逐字一致，服务端/消费端未收窄；
   S-06 在 `main.js:45` 把唯一换表点排到挂载前。证据：§1.3／§2.3 的修前修后 stdout、§3 三条实跑行、
   §5 全绿。
2. **模块化**：未新建产品模块／文件，未新增 `extends`，未新增模块级可变状态（`COLUMN_VALUES` 是
   与既有 `ROWS` 同型的只读常量表；状态持有者仍是 `store.js`／`panel-stream.js`）。职责未混：
   选项表仍在设置面，换表语义仍在 `tag-cn.js`，`main.js` 只负责启动顺序。全部文件 < 20000 B
   （`waterfall.spec.js` 19939）。
3. **禁止补丁套补丁**：697 只有一处选项值集；译表只有一处写点（`tag-cn.js:20`）且只有一处起点
   （`main.js:45`）。无覆写、无旁路、无兼容层、无后置修缮。
4. **禁止给不存在的东西加判定**：没有新增参数／导出／公开面；没有第二套超时或回退分支；
   失败放行复用 `tag-cn.js:18/:21-23` 既有判据；`loadColumns` 未加重试或修补。
5. **必须留下良好的修改空间**：697 的改动是一个数组；S-06 的改动是一行 `await`；测试只改错误
   预期并新增两条针对性用例，未牵动其它 seq 实现与证据。
