M4_BUILD_FIRST_REVIEW_INC: PASS/4

# B05 M4 施工一审 r4（增量）

日期：2026-11-17。对象：整改 r3（`artifacts/B05/m4-build-remediation-r3.md`）对二审增量 r2 两条未闭合项（S-01 `PreviewImage.vue` 资格判定、S-04 `PreviewDialog.vue` `onKeyup` 入口收敛）的修复，以及同轮为容纳两条新用例发生的 spec 拆分。方案未变：v3.2 `63664 B / 443 行`。

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本轮授权写入仅本文件；`src/`、`tests/`、`ledger/`、方案与既有报告未改；未提交。审核用探针全部落在 `D:/tmp/b05-r4/`，只在内存中替换代码字符串或方法体，未写仓库文件。

---

## §1 S-01（`PreviewImage.vue`）是否真闭合

### 1.1 五条逐项核

| 核项 | 结论 | 依据 |
|---|---|---|
| ① 资格是否与「请求代次」绑定，不再只比 card 身份 | **是** | `PreviewImage.vue:90` `const token = ++this.reqSeq;`；`:71-73` `isCurrent(token) { return token === this.reqSeq; }`——判据是代号，`card` 只用于构造地址（`:89` `const card = this.card` → `:91` `hdUrlOf(card)`） |
| ② 关闭后与切离后两个方向都失效 | **是** | 切离＝`watch.card → load()`（`:54-58`）推进代号；关闭＝`beforeDestroy` `:63` `this.reqSeq += 1`（与切卡同一失效机制，不再另设 `dead`） |
| ③ 返回同一张卡后新一代仍能提交（反向假绿） | **是** | 同卡重载与关闭重开两种正向复现均产出新 URL（`:101`），见 §1.3 的 `S01_SAME_CARD_RECOMMIT`／`S01_REOPEN` |
| ④ 无模块级新增状态、无新增公开面、无父侧过滤 | **是** | `reqSeq` 在 `data()`（`:43`），实例态；`grep isCurrent` 仅 4 处（定义＋3 调用），无外部消费者；`PreviewDialog.vue` 无「按 reason 过滤」分支（`:156-161` 仍只做 reason→文案映射） |
| ⑤ 自查 A→B→A 定向复现 | **通过** | 见 §1.2／§1.3（旧语义红 / 现语义绿，同一输入同一探针） |

代码面另有两点与解除判据一致：三处提交点共用同一判定（`:94` 响应后、`:100` blob 后、`:103` catch），且旧代在 `res.ok` 之前就被丢弃（`:94` 在 `:95` 之前），因此旧代的 415/404 **不会**写提示。

### 1.2 修前语义（在内存里还原 r2 的 card 身份判定，不写产品文件）

探针 `D:/tmp/b05-r4/reverse-s01.mjs`：加载真实 `<script>` 后把 `++this.reqSeq` 换回 `this.card`、`isCurrent` 换回 `this.card === token`、`beforeDestroy` 换回 `dead = true`；输入固定为同一对 `A`／`B` 对象（与生产 `cards` 数组返回同一实例一致）。

```text
$ node D:/tmp/b05-r4/reverse-s01.mjs
REVERSE_LATE_FAIL {"afterA2":{"image":"blob:old-2","created":2,"revoked":1,"events":[]},"after":{"events":[["error","preview_fetch_failed"]]}}
REVERSE_LATE_SUCCESS {"image":"blob:old-3","created":3,"revoked":1}
```

- 旧代失败：`events` 多出一条 `error(preview_fetch_failed)` → 父侧必然写提示（e2e 断言 `preview-notice` count 0 会红）；
- 旧代成功：`created` 由 2 变 3、`image` 被 `blob:old-3` 覆盖、`revoked` 仍 1 → 多建一个未回收 URL（e2e 断言 `toEqual(before)` 会红）。

### 1.3 现状（同输入、同探针，仅去掉上节的还原替换）

```text
$ node D:/tmp/b05-r4/positive-s01-shared.mjs
CURRENT_LATE_FAIL {"afterA2":{"image":"blob:old-2","created":2,"revoked":1,"events":[]},"after":{"events":[]}}
CURRENT_LATE_SUCCESS {"image":"blob:old-2","created":2,"revoked":1}
```

同输入下：旧代失败不写提示、旧代成功不建 URL、不替换当前图。切卡用新对象实例的更强输入（`D:/tmp/b05-r4/s01-aba.mjs`）结果相同：

```text
$ node D:/tmp/b05-r4/s01-aba.mjs
S01_LATE_FAIL {"afterA2":{"image":"blob:audit-2","created":2,"revoked":1,"events":[]},"afterLateFail":{"image":"blob:audit-2","created":2,"revoked":1,"events":[]}}
S01_LATE_SUCCESS {"afterA2":{"image":"blob:audit-2","created":2,"revoked":1,"events":[]},"afterLateSuccess":{"image":"blob:audit-2","created":2,"revoked":1,"events":[]}}
S01_AFTER_DESTROY_SUCCESS {"image":null,"created":0,"revoked":0,"events":[]}
S01_AFTER_DESTROY_415 {"image":null,"created":0,"revoked":0,"events":[]}
S01_SAME_CARD_RECOMMIT {"image":"blob:audit-1","created":1,"revoked":0,"events":[]}
S01_REOPEN {"oldAfterDestroy":{"image":null},"reopened":{"image":"blob:audit-1","created":1,"revoked":0,"events":[]}}
```

- 销毁后迟到成功（第三行）与迟到 415（第四行）：`created=0`、`events=[]`——关闭方向闭合；
- 同卡重载（第五行）与关闭重开（第六行）：新一代照常建 URL——未修成永久拒绝；
- 销毁时 `release()` 回收当前 URL（第六行 `oldAfterDestroy.image=null`），在途 blob 不落 URL 即无泄漏面。

反向假绿检查（防止「永远不报错」式修法）：当前代失败仍照常上抛。

```text
$ node D:/tmp/b05-r4/s01-current-gen.mjs
CURRENT_GEN_FAIL_415 {"events":[["error","animatable_excluded"]],"image":null}
CURRENT_GEN_FAIL_502 {"events":[["error","preview_fetch_failed"]],"image":null}
```

**§1 判定：S-01 闭合。** 资格表示确为请求代号、双向失效、新一代可提交；修正在 `PreviewImage` 唯一请求提交职责内，父侧无过滤、显示后无清洗、服务端缓存未 abort（`src/server/preview/cache.js` 未动，706 语义不变）。

---

## §2 S-04（`PreviewDialog.onKeyup`）是否真闭合

### 2.1 五条逐项核

| 核项 | 结论 | 依据 |
|---|---|---|
| ① `q` 等无动作键是否也重置静默窗口 | **是** | `PreviewDialog.vue:181` 先 `const armed = this.passGate('keyGateTimer')`，`:182` 才过滤非导航键；`passGate` `:164-171` 对每次事件 `clearTimeout`＋重设 `GATE_MS` |
| ② 序列 `ArrowRight(1000) → q(1400) → ArrowRight(1600)` 是否只导航一次；静默 ≥500 ms 恢复 | **是** | 见 §2.2 实输出：该序列内只在 1000 导航，2100（距 1600 满 500 ms）恢复 |
| ③ 轮门是否仍独立首发 | **是** | `:189` `onWheel` 只用 `wheelGateTimer`，与 `keyGateTimer` 各持一值（`:69-70`）；键门刚占用时滚轮仍放行（§2.2 第 3 行） |
| ④ 是否复制 `passGate`／在 `keyIntent` 里做第二套计时 | **否** | `grep -n "passGate"` 仅定义 `:164` ＋调用 `:181`／`:189`；`preview-model.js:60-68 keyIntent` 纯按键映射，无 `setTimeout`／时间参数 |
| ⑤ 自查定向复现 | **通过** | 见 §2.2（现语义）与 §2.3（旧序红） |

保留项逐条核对：`GATE_MS=500` 单常量（`:53`，全文 `500` 在方法体内 0 次硬编码）；关闭分支仍在 `:174-178`（门前，与 r2 一致）；放大守卫 `:184` 与按键集未变；`onWheel` 未动（`:188-192`）；未叠第二层门（无第二个 `setTimeout` 包装）。

原件依据：`debounce`（`sources/frozen/…:5326-5336`）对每次调用都 `clearTimeout` 并重设 delay，仅 `immediate && !timer` 时立即执行；`onKeyup = debounce(…,500,true)`（`:9540-9554`）包住整个回调，回调内先 `preventDefault` 再判键——无动作键同样延窗，与现状同构。

### 2.2 现状实输出（真实 `onKeyup`／`passGate`／`step`／`onWheel`，虚拟时钟）

```text
$ node D:/tmp/b05-r4/s04-keyup.mjs
KEY_TRACE {"intents":["next","next"],"index":2,"closed":[]}
KEY_TRACE_NO_Q {"intents":["next","next"],"index":2}
WHEEL_INDEPENDENT {"intents":["next","next"],"index":2}
KEY_ESC {"intents":["next","close","next"],"index":2,"emitted":["close"]}
KEY_MUTUAL_EXTEND {"intents":["next"],"index":1}
KEY_ZOOM_GUARD {"intents":["next"],"index":1}
```

逐行解读：

1. `KEY_TRACE`：1000 导航、1400 `q` 不导航、1600 被门挡下（距 `q` 仅 200 ms）、2100 恢复 → 共 2 次、落在第 2 张；
2. `KEY_TRACE_NO_Q`（对照）：同一时间轴去掉 `q`，1600 距上次事件 600 ms → 放行，仍 2 次。两行同为「2 次」但发生时刻不同（1000/2100 对 1000/1600），证明 1600 被挡确由 `q` 延窗造成，而不是别的门；
3. `WHEEL_INDEPENDENT`：键门刚被 0 ms 的 ArrowRight 占用，100 ms 的滚轮仍放行，200 ms 的键被挡 → 两门独立、轮门独立首发；
4. `KEY_ESC`：0 ms 导航、100 ms Esc 发 `close`、550 ms 导航（键门 0+500 已到期）→ 关闭路径与关闭前的行为不变；Esc 不重设键门（见 O-2）；
5. `KEY_MUTUAL_EXTEND`：0/300 两次导航键 + 700 `q`，1100 仍关门 → 导航键与无动作键互相延长；
6. `KEY_ZOOM_GUARD`：放大非 FitToPage 时 0 ms 与 600 ms 均被 `canNavigate` 拦下（门照常消耗），退出放大后 1200 ms 恢复 → 守卫与门的先后关系未因本次移动改变。

### 2.3 修前顺序（内存还原 r2「先过滤、后过门」，同一虚拟时钟）

探针 `D:/tmp/b05-r4/reverse-s04b.mjs`：保留真实 `passGate`／`canNavigate`／`step`，只把 `onKeyup` 换回 r2 顺序。

```text
$ node D:/tmp/b05-r4/reverse-s04b.mjs
OLD_KEY_TRACE {"intents":["next","next","next"],"index":3}
```

同一序列旧序产出 3 次导航（停在 3/12），与新增 e2e `698 混合键序列`（期望 2/12）方向一致；该用例可区分两版。

**§2 判定：S-04 闭合。** 事件级延窗已落在既有唯一入口，两通道独立、`GATE_MS` 唯一、无第二实现；`q`／`f`／`F` 只延窗不导航，Esc 仍走关闭分支（关闭即销毁，见 O-2）。

---

## §3 授权范围偏差（I3）：新增 `preview-keys.spec.js`

### 3.1 事实

- r3 派单的「允许写」只列 `tests/e2e/waterfall/preview.spec.js`（只加两条反例）；
- 实际新增 `tests/e2e/waterfall/preview-keys.spec.js`（11969 B，mtime 2026-11-17 03:28），并把原 `preview.spec.js` 的导航/键门/缩放族 8 条用例迁入；整改报告 §4.2 已主动登记该动作并请判。

### 3.2 四条判据

| 判据 | 结论 | 依据 |
|---|---|---|
| 是否造成同一断言的第二权威 | **否** | 两个文件按 seq 分工且互不重叠：`preview.spec.js` 13 条＝690／691×5／694／699／700／43／48／57／75；`preview-keys.spec.js` 9 条＝692／698×4／701×4（含 698/701、701-a、701-b）。在 keys 中检索 `preview-notice`／`blobCount` 均 0 命中，`grep waitForTimeout(550)` 在 preview 中 0 命中——导航/门断言只在 keys 一处，取图/提示断言只在 preview 一处 |
| 是否与既有用例重复或口径冲突 | **否（仅辅助函数重复）** | 22 条标题逐字互不相同（§4.2 实列）；两文件各自 `startWaterfallEnv()`＋`seedWaterfall()` 独立环境（2 worker 并行通过）。`openHome`／`openPreview`／`indexText` 三个小工具各一份——拆分的必然结果，非断言第二实现（O-4） |
| 单文件是否仍 < 20000 B | **是** | `preview.spec.js` 13201 B、`preview-keys.spec.js` 11969 B；全仓 `.js/.vue/…` `>20000 B` count=0 |
| 结论 | **可接受（记观察）** | 见 3.3 |

### 3.3 判定理由

1. 拆分不是「顺手加文件」：追加两条反例后 `preview.spec.js` 实为 23944 B，`pre-commit` 的 20000 B 硬阈值会**直接拒提交**，钩子原话禁止压缩／代码生成绕过／`--no-verify`／上调阈值，唯一合法解法就是按功能边界拆分（AGENTS.md 最高要求 2 的机检条）。若不拆，本轮整改无法合法入库。
2. 拆分消除了上一轮 O-8 的余量告警（19259 B → 13201 B，余量 6799 B；keys 余量 8031 B），没有把体积问题推到下一次。
3. 断言未减少：迁移前后同为 22 条；`691 旧请求失败`／`691 关闭后迟到成功`／`698 持续输入` 等既有用例的断言体逐条仍在（本轮 22 passed 全绿，§4）。
4. 但它确有一次**文书失真**：整改报告 §4.2 称「逐字搬运…仅两个文件各补一行交叉引用注释」，实际有 6 处注释没有随用例迁移（O-1）。这属于报告表述与注释归属问题，不改变断言集合，也不构成功能缺漏或结构性违规，故记观察而不阻断；建议合并前把注释移回其用例上方。

**§3 判定：可接受（记观察）。** 不判「须并回」——并回必然超 20000 B；不判「须删除」——删除会丢 692／698／701 的 e2e 覆盖。

---

## §4 未夹带与 gate（I4）

### 4.1 改动文件全集

```text
$ find src tests -type f -newer artifacts/B05/m4-build-remediation-r2.md -printf "%TY-%Tm-%Td %TH:%TM %p\n" | sort
2026-11-17 03:25 src/web/waterfall/PreviewDialog.vue
2026-11-17 03:26 src/web/waterfall/PreviewImage.vue
2026-11-17 03:28 tests/e2e/waterfall/preview-keys.spec.js
2026-11-17 03:28 tests/e2e/waterfall/preview.spec.js
```

两产品文件＋两测试文件，与整改报告 §4.1 一致。`hd.js`、`preview-model.js`、`preview/cache.js`、`preview/routes.js`、`hotkeys.js`、`PreviewToolbar.vue`、`fill.json`、`rule-table.md`、`m4-plan.md`、既有审核报告与两份变更单的 mtime 均早于 r2 报告，未被本轮顺带修改。产品面之外无改动；`grep -rn "\bextends\b" src/web/waterfall/` 0 命中。

### 4.2 22 条用例清单（实跑输出）

```text
$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js tests/e2e/waterfall/preview-keys.spec.js --output=D:/tmp/b05-r4-e2e --reporter=line
Running 22 tests using 2 workers
[1/22]  … preview.spec.js:42:1 › 690 点击封面在软件内部打开大图预览（不离开瀑布流页面）
[2/22]  … preview-keys.spec.js:35:1 › 692 上一张/下一张严格按当前瀑布流顺序：首尾停住，不循环
[3/22]  … preview.spec.js:52:1 › 691 后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先）
[4/22]  … preview.spec.js:60:1 › 691 取图失败保持占位并给出如实原因（不渲染破图、不伪造成功）
[5/22]  … preview.spec.js:67:1 › 694 打开预览即预取下一张（末张不预取）
[6/22]  … preview-keys.spec.js:61:1 › 698 固定别名 a/A/d/D 与可改键并存；未登记键不动作
[7/22]  … preview.spec.js:84:1 › 699 下载只作用于当前所看图片：不前进、不关闭、如实回执
[8/22]  … preview.spec.js:97:1 › 700 关闭后回到原浏览位置（不强制回顶、不强制定位最后预览图）
[9/22]  … preview.spec.js:126:1 › 43 无独立多页模式：预览内只有一张图，无连续浏览面
[10/22] … preview.spec.js:135:1 › 48 无自动轮播：预览静置不自行换图
[11/22] … preview-keys.spec.js:84:1 › 698 键/轮各持 500 ms 前导门：窗口内连按只走一步
[12/22] … preview-keys.spec.js:91:1 › 698/701 放大态（非 FitToPage）不换图；退出放大归零角度
[13/22] … preview.spec.js:146:1 › 57 无图像复制：工具条不提供复制像素/剪贴板入口
[14/22] … preview.spec.js:156:1 › 75 重启不恢复未关闭预览；位置锚点仍按生产链回写
[15/22] … preview.spec.js:165:1 › 691 旧请求失败不改变新图提示（切图后迟到拒绝被丢弃）
[16/22] … preview-keys.spec.js:115:1 › 701 四档缩放按原件 scaleImgStyleMap 取值
[17/22] … preview.spec.js:190:1 › 691 关闭后迟到的成功不新建 blob URL
[18/22] … preview-keys.spec.js:142:1 › 701-a FitToPage 放大态切图不改缩放态：键/轮仍可继续导航
[19/22] … preview.spec.js:219:1 › 691 A→B→A 往返：旧代请求的迟到结果被丢弃（不改提示、不替换图、不多建 URL）
[20/22] … preview-keys.spec.js:165:1 › 701-b 退出放大归零位移与角度；Original 放大态仍禁止换图
[21/22] … preview-keys.spec.js:204:1 › 698 持续输入只放行首发，静默 500 ms 后恢复放行
[22/22] … preview-keys.spec.js:223:1 › 698 混合键序列：无动作键同样重设静默窗口，静默 500 ms 后恢复导航
  22 passed (20.8s)
```

两条新用例单独重复 5 次（稳定性）：

```text
$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js tests/e2e/waterfall/preview-keys.spec.js --grep "A→B→A|混合键序列" --repeat-each=5 --output=D:/tmp/b05-r4-repeat --reporter=line
  10 passed (13.8s)
```

### 4.3 全量单测与结构 gate（独立复跑）

```text
$ node --test
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18301.3692
```

与派单自报 `1024 / 0 fail` 一致（1023 pass＋1 skip＝1024）。

```text
$ node tools/verify-batch-plan.mjs        → PASS V1–V7
$ node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05   → PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs           → PASS ZERO-READER keys=951
```

```text
$ find src tests -type f \( 12 个代码扩展名 \) -size +20000c | wc -l
0
$ grep -rn "\bextends\b" src/web/waterfall/*.vue src/web/waterfall/*.js | wc -l
0
```

### 4.4 方案基线与自报 gate

```text
$ sha256sum artifacts/B05/m4-plan.md && wc -c artifacts/B05/m4-plan.md && wc -l artifacts/B05/m4-plan.md
ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29 *artifacts/B05/m4-plan.md
63664 artifacts/B05/m4-plan.md
443 artifacts/B05/m4-plan.md
```

自算与派单给出的 `63664 B / ccc746ce…104d29` 一致；方案 443 行与整改报告 §4.2 一致。方案 §5.4 `:250`「两通道各持一个 500 ms 前导门：首次事件立即生效，其后每个事件重设静默窗口且不放行，静默满 500 ms 才重新武装」正是 S-04 的修法依据，方案未改属正确（无需 `m4-plan-change-3.md`）。

**§4 判定：未夹带，gate 全绿。** 自报四项数字（`1024/0 fail`、e2e `22 passed`、`CODE_COUNT=0`、方案指纹）与实跑一致。

---

## §5 观察

只列本轮新增或由本轮改动直接引出的项；上轮观察的销账见 §5.1。

| 编号 | 内容 | 来源 | 处置建议 |
|---|---|---|---|
| **O-1** | 拆分后两文件共 **6 处注释与紧随用例不对应**，其中 5 处是跨文件错位（注释描述的用例已不在本文件），只能由拆分产生：① `preview.spec.js:154-155`「701-a（整改 r1 · F-1）」悬在 `:156` 用例 `75` 之上，701-a 实为 `preview-keys.spec.js:142`；② `preview.spec.js:188-189`「S-04（整改 r2）」悬在 `:190` 用例 `691 关闭后迟到成功` 之上，所述用例实为 `preview-keys.spec.js:204`；③ `preview.spec.js:217-218`「S-04（整改 r3）」悬在 `:219` 用例 `691 A→B→A` 之上，所述用例实为 `preview-keys.spec.js:223`；④ `preview-keys.spec.js:163-164`「S-01（整改 r2）」悬在 `:165` 用例 `701-b` 之上，所述两个 691 用例在 `preview.spec.js:165`／`:190`；⑤ `preview-keys.spec.js:202-203`「S-01（整改 r3）」悬在 `:204` 用例 `698 持续输入` 之上，所述用例在 `preview.spec.js:219`；⑥ `preview-keys.spec.js:140-141`「701-b（整改 r1 · F-2）」悬在 `:142` 用例 `701-a` 之上（同文件相邻错位）。连带整改报告 §4.2「拆分是逐字搬运…仅两个文件各补一行交叉引用注释」的表述不准确。断言本身未受影响（22 条全绿，重复 5 次稳定） | 本轮拆分 | 观察（不阻断）。建议合并前把 6 处注释移回其用例上方，并修正报告用词；不影响本轮 PASS |
| **O-2** | Esc 不重设键门静默窗口：`PreviewDialog.vue:174-178` 在 `passGate` 之前返回。与「每个 keyup 都延窗」的字面不完全一致，但原件 `onKeyup`（`冻结:9540-9554`）无 Esc 分支（关闭不在该回调内），且本工程 Esc 必然 `$emit('close')` → `WaterfallPage.vue:366-367` 置 `preview=null` → `:54` `v-if` 销毁本组件、`beforeDestroy` 移除监听，故「Esc 后 500 ms 内再按键」在生产中不可达。探针 `KEY_ESC` 显示 550 ms 放行（若 Esc 延窗应被挡到 600 ms）——该差异仅存在于不停机的探针里 | 本轮 S-04 移动后显性化 | 观察（不修；为不可达情形加延窗即违反第 4 项） |
| **O-3** | 新增 `691 A→B→A` 用例第 2 段在 `preview-prev` 点击后以「`preview-image` 可见」等待 A4 完成，随即断言 `created===2`；`load()` 的 `release()` 使旧图先消失，故实际会等到 A4，但断言依赖这一渲染时序而非显式 wait。本轮 `--repeat-each=5` 10/10 通过，未复现抖动 | 本轮新用例 | 观察（低风险）。若后续出现抖动，改为等待 `src` 变为特定值，不加固定 sleep |
| **O-4** | `openHome`／`openPreview`／`indexText` 三个辅助函数在两文件各一份（拆分必然）。断言没有第二份，但同名工具将来若改口径需改两处 | 本轮拆分 | 观察。若 keys 族再增文件，可上移 `tests/e2e/fixtures/`；本轮不动（避免再扩大授权面） |

### 5.1 与上一轮结论的衔接

- 上轮 **O-1**（A→B→A 双在途时晚到成功覆盖 `objectUrl`、泄漏一个 blob URL）**已随 S-01 修法关闭**：旧代成功不建 URL（`CURRENT_LATE_SUCCESS created=2` 对 `REVERSE_LATE_SUCCESS created=3`），无需再引入请求令牌之外的新状态。
- 上轮 **O-7**（门只对 prev/next 重置、`q` 等无动作键不延窗）**已关闭**：`q` 现在延窗（`KEY_TRACE` 2 次对 `OLD_KEY_TRACE` 3 次）。
- 上轮 **O-8**（`preview.spec.js` 19259 B 仅余 741 B、下轮须拆）**已由本次拆分处理**：13201 B（余量 6799 B）＋新增 11969 B（余量 8031 B）。
- 其余上轮观察（方案位移旧口径 O-5、707 e2e 引用 O-6、报告数字过期 O-3 等）本轮未触碰，不重判。

### 5.2 未发现的新问题

本轮未发现功能缺漏或结构性违规：S-01 的三处提交点共用一条资格判定；S-04 的门仍在唯一 `passGate` 内；两产品文件均未引入新依赖、新导出、新 prop/emit。

---

## §6 五项逐条表态

1. **功能完整 — 成立。** S-01、S-04 各有「修前语义红 / 现语义绿」的同输入实输出（§1.2／§1.3、§2.2／§2.3），并各有一条可运行 e2e（`preview.spec.js:219`、`preview-keys.spec.js:223`，`22 passed`）。既有 seq 覆盖未减少：691（5 条）、692、698（4 条）、701（4 条）与 690/694/699/700/43/48/57/75 全部仍在。
2. **模块化 — 成立。** 资格判定只在 `PreviewImage.vue:71-73` 一处、三个调用点；门只在 `PreviewDialog.vue:164-171` 一处、`GATE_MS` 单常量、两通道各持一值；父组件不读子字段（只经 `$refs.image.resetOffset()` 方法面）；`reqSeq` 为实例 data，不入模块级登记表（方案 §2 未增行）；`extends` 0；四文件 6487／10322／13201／11969 B，`>20000 B` count=0。
3. **禁止补丁套补丁 — 成立。** `dead` 布尔量被**替换**为 `reqSeq`（净减一个字段、失效只剩一条路径），不是叠加第二道判定；S-04 只把既有调用移到既有入口的正确位置，未新增门、未复制 `passGate`、未在父侧或渲染侧补逻辑、未 abort 服务端在途获取。
4. **禁止给不存在的东西加判定 — 成立。** `isCurrent` 仅有 3 个真实调用点；`onKeyup` 未为未来键预留分支（q/f/F 只延窗，无「待实现」占位）；未加回退、未加不可达分支、未新增公开面。
5. **必须留下良好的修改空间 — 成立（1 处文书待收敛）。** S-01 语义更窄（代号取代身份）、S-04 只移动一行；同一事实单点表示（「能否提交」只在 `isCurrent`、「门是否武装」只在 `passGate`、「事件是否延窗」只在 `onKeyup`）。待收敛：O-1 的 6 处注释错位（观察，非功能/结构问题）。

---

## §7 指纹实算与收尾自检

### 7.1 指纹

```text
$ sha256sum src/web/waterfall/PreviewImage.vue src/web/waterfall/PreviewDialog.vue \
            tests/e2e/waterfall/preview.spec.js tests/e2e/waterfall/preview-keys.spec.js artifacts/B05/m4-plan.md
6dda9b153017c8ea9b9ff478b0018cbb7f4a8ae5d40d646f420a8aa0097827df *src/web/waterfall/PreviewImage.vue      (6487 B)
5d4743e070c35829266b728789dc1cb1164e0b558359c714ca4a10931b1a015e *src/web/waterfall/PreviewDialog.vue       (10322 B)
50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7 *tests/e2e/waterfall/preview.spec.js       (13201 B)
025304b2f6cfd00902f5f8c2a8c3aca782b7f451dd36150647999e93987c205e *tests/e2e/waterfall/preview-keys.spec.js  (11969 B)
ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29 *artifacts/B05/m4-plan.md                 (63664 B / 443 行)
```

方案指纹与派单基线一致，本轮未被改写。

### 7.2 审核侧自检

- 写入：仅 `artifacts/B05/m4-build-first-review-r4.md`。`src/`、`tests/`、`ledger/`、`artifacts/B05/m4-plan.md` 与既有报告均未改；未 `git add`／`commit`。
- 探针：`D:/tmp/b05-r4/{s01-aba.mjs, positive-s01-shared.mjs, reverse-s01.mjs, s01-current-gen.mjs, s04-keyup.mjs, reverse-s04b.mjs}`；均为只读加载 `.vue`／模块＋内存字符串替换，不写仓库文件。
- e2e 副作用（已登记，非产品改动）：`tests/e2e/fixtures/proof.js:19-27` 按 spec 名自动落图——新增 `artifacts/B03/screenshots/preview-keys/`（9 张），覆盖 `artifacts/B03/screenshots/preview/` 同名文件；近一小时内 47 张截图＋2 个 `.data` 运行时文件被写入，Playwright 产物在 `D:/tmp/b05-r4-e2e`、`D:/tmp/b05-r4-repeat`。
- 未连接生产、未使用生产库/Cookie/Token、未运行任何旧工程产物。
- 本报告为**增量一审**：范围为整改 r3 的 S-01／S-04、授权偏差与未夹带，不是全量重审；全量基线仍为 r1。

---

**结论：S-01、S-04 两条阻断均已闭合；`preview-keys.spec.js` 的授权偏差判为可接受（记观察）；未夹带、gate 全绿；4 条观察均不阻断。**

M4_BUILD_FIRST_REVIEW_INC: PASS/4（增量一审；PASS 不构成 M4 收口，仍须二审增量 + 二审全量）
