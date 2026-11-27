M4_BUILD_FIRST_REVIEW_INC: PASS/8

# B05 M4 施工一审 r3（增量：二审全量 r1 的 S-01—S-04）

日期：2026-11-17　审核对象（三件）：① 代码整改 r2（`PreviewImage.vue`／`hd.js`／`PreviewDialog.passGate`）；② 方案变更单 `artifacts/B05/m4-plan-change-2.md`（6 788 B）＋方案现值 v3.2；③ 新增用例 5 条 ＋ `artifacts/B05/m4-build-remediation-r2.md`（15 351 B）、`m4-build-report.md` 同步。
前序：`artifacts/B05/m4-build-second-review-r1.md` 首行 `M4_BUILD_SECOND_REVIEW_FULL: FAIL/4`（S-01—S-04）。
**本轮为增量审核：PASS 不构成 M4 收口、不构成功能已实现、也不构成方案 PASS。终局仍须二审增量＋二审全量。**

判据 = 项目最高要求（五项原文）：

1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**结论摘要**：S-01—S-04 四条阻断均按二审 r1 §1.2 的整改边界闭合。四条修法都是**删除**与原件／义务相反的判定（元数据覆盖内容、跨页替身、固定节流、无身份提交），不是叠兼容层；我用自己的同输入探针实跑，输出与二审 r1 §1.3 的旧输出逐点相反（旧红→新绿）。方案 v3.2 经反向还原逐字节命中 v3.1 正文指纹，4 处条款＋2 处元数据之外零改动。改动集严格限于 3 个产品文件＋3 个测试文件，无第五个产品文件。余 8 条观察均为文档层或边界近似，不占阻断位。

---

## §1 S-01—S-04 逐条（判据 → 实读 → 结论）

### 1.1 S-01 · 691 请求生命周期

**二审判据**：成功与失败两条路径都只允许当前有效请求提交；关闭后不创建遗留 URL；保留 706（服务端继续获取），不用 abort、不在渲染后清洗来掩盖。

| 判据点 | 实读 | 判 |
|---|---|---|
| 成功路径有资格判定 | `src/web/waterfall/PreviewImage.vue:92`（`await fetch` 后、`:93` 的 `!res.ok` 之前）、`:98`（`await res.blob()` 后、`:99` `createObjectURL` 之前） | 通过 |
| 失败路径有同一资格判定 | `:101`（`catch` 首行）；`:94`（415／其它非 2xx 的 `$emit('error')`）位于 `:92` 判定之后，不可绕过 | 通过 |
| 销毁使在途提交失效 | `:62-66` `beforeDestroy`：`this.dead = true`（`:63`）→ `release()` → `endDrag()`；`:70-72` `isCurrent(card)` ＝ `!this.dead && this.card === card` | 通过 |
| 单一资格判定、无第二处 | 全仓 `this.dead` 仅 `:63` 一处写、`:71` 一处读；`isCurrent` 调用点恰 3 个（`:92`／`:98`／`:101`） | 通过 |
| 未上移到父组件 | `PreviewDialog.vue:157-160 onImageError` 仍只把 reason 映射为文案；`:8-17` 的 props／事件契约未增（仍 `card/angle/mode/zoomed` ＋ `error/toggle-toolbar/backdrop`） | 通过 |
| 706 未被 abort 掩盖 | `grep -n "AbortController\|abort" PreviewImage.vue`＝0 命中；`src/server/preview/cache.js` 不在本轮改动集，服务端照旧完成上游并入缓存 | 通过 |
| 我的实跑（§3.1） | `STALE_REJECT {"current":2,"image":"blob:audit-1","events":[]}`／`DESTROY_LATE {"objectUrl":null,"generated":1,"revoked":0}`／`DESTROY_LATE_REJECT {"events":[]}` | 通过 |

**结论：S-01 解除。** 与二审 r1 §1.3 的旧输出（`events:[["error","preview_fetch_failed"]]`、`objectUrl:"blob:audit-2", generated:2`）逐点相反。本轮探针比二审更严：销毁分支调用的是**真实 `beforeDestroy` 钩子**（`options.beforeDestroy.call(x)`），不是手工置 `_isDestroyed`。

### 1.2 S-02 · 695 内容字节是最终权威

**二审判据**：在既有 sniff／isAnimatable 单点按实际内容选格式，再按该格式块结构判动画；移除元数据覆盖已取得内容的分支；不建第二判定器；错配双向都要有反例。

| 判据点 | 实读 | 判 |
|---|---|---|
| 格式只由字节定 | `src/server/preview/hd.js:92 const sniffed = sniffContentType(bytes)`；`:93-96` 按 sniffed 分派 zip／gif／webp／其余 | 通过 |
| 动画只按该格式块结构 | `:94 gifFrameCount(bytes) > 1`（`:38-64` 按 0x2C 描述符计数）、`:95 webpIsAnimated(bytes)`（`:77-86` 走 RIFF 块找 ANIM/ANMF） | 通过 |
| 元数据分支删净 | `grep -n "\.zip\|endsWith\|contentType ===" src/server/preview/`＝0 命中；`isAnimatable` 形参只解构 `{ bytes }`（`:91`） | 通过 |
| 调用点不再传元数据 | `:144 isAnimatable({ bytes })`（本地）、`:185 isAnimatable({ bytes: fetched.body })`（远端）；产品代码 `isAnimatable(` 全仓仅 3 处（含定义） | 通过 |
| 未建第二判定器 | `gifFrameCount`／`webpIsAnimated` 为模块私有（未导出），唯一调用方是 `isAnimatable`；`sniffContentType`（`:16-24`）仍是唯一格式单点，`routes.js` 不重判 | 通过 |
| 我的实跑（§3.2） | `animWebpAsGif:true`（旧 false）、`pngAsZipUrl:false`（旧 true）、`staticWebpAsGif:false`、`staticGifAsWebp:false`、`animGifAsWebp:true`、`zipAsPng:true`、`sniffAnimWebp:"image/webp"` | 通过 |

**结论：S-02 解除。** 两个方向的错配都实测按字节判定；`normal／declaredGif` 的分裂态不再存在（声明值不进函数）。

### 1.3 S-03 · 691 目标页缺失不偷换 p0

**二审判据**：删除既有 URL 解析中的跨页替身；缺省单页仍可取索引 0；明确缺页复用现成「解析为空／候选不可用」；不得新增猜页校验或回退；验收要求请求 p1 不请求也不返回 p0。

| 判据点 | 实读 | 判 |
|---|---|---|
| 跨页替身已删 | `hd.js:124 const page = res.pages[pageIndexOf(pageKey)];`（无 `?? res.pages[0]`）；`:125 url: page?.originUrl ?? null` | 通过 |
| 缺省单页仍取索引 0 | `:108-111 pageIndexOf(pageKey)`：`/^p(\d+)$/` 不匹配 `null`／空串 → 返回 0；未为此另写分支 | 通过 |
| 缺页走既有不可用路径 | `:167-170` `resolved.url == null` → 无 outcome 则 `continue`（不记失败）；全部不可用且无失败 → `:191 no_source` | 通过 |
| 无猜页／无新回退 | 全函数无「页数不足则取首个」类分支；`:124-125` 两行即全部页取值逻辑 | 通过 |
| 我的实跑（§3.3） | `MISSING_P1 {"requested":"p1","result":{"ok":false,"reason":"no_source"},"hits":[]}`；`DEFAULT_P0 {"ok":true,"origin":"remote","source":"P","hits":["/p0.png"]}` | 通过 |

**结论：S-03 解除。** 旧输出 `{"ok":true,"hits":["/p0.png"]}` 不再可复现；同一次探针同时证明「缺省单页取 p0」未被误伤。

### 1.4 S-04 · 698 恢复原件前导防抖

**二审判据**：保留原件「最后一次事件后静默 500 ms 才重新武装」；两通道独立；补持续输入反例与静默后恢复断言；不得新增按键、改变导航守卫或另造旁路。

| 判据点 | 实读 | 判 |
|---|---|---|
| 每事件重设静默窗口且不放行 | `src/web/waterfall/PreviewDialog.vue:164-171`：`armed = this[field] === null` → `clearTimeout(this[field])` → 重设 `setTimeout(..., GATE_MS)` → 返回 `armed` | 通过 |
| 与原件同构（非只采信报告） | 冻结 `:5326-5336 debounce`：`const callNow = immediate && !timer; clearTimeout(timer); timer = setTimeout(() => { timer = void 0; ... }, delay); callNow && func.apply(...)`——每事件重置、仅无待决计时器时放行 | 通过（逐句同义） |
| 两通道各持一门 | `:69 keyGateTimer`、`:70 wheelGateTimer`；`:180` 键调 `passGate('keyGateTimer')`、`:186` 轮调 `passGate('wheelGateTimer')` | 通过 |
| 窗口常量唯一 | `:53 const GATE_MS = 500`，全文件仅 `:169` 使用；无第二处字面 500 参与判定 | 通过 |
| 守卫与按键未改 | `preview-model.js:72-74 canNavigate` 未在改动集；`src/web/shell/hotkeys.js` 未在改动集；`:181`／`:187` 仍各判一次 `canNavigate` | 通过 |
| 原件守卫位置核 | 冻结 `:9535-9539 onWheel = debounce((ev)=>{ if (!isTriggerEvent.value) return; ... },500,true)`、`:9540-9555 onKeyup` 同型——守卫在 debounce **内部**，被守卫拦下的事件同样重设窗口；实现「先过门、再过守卫」与之等价 | 通过 |
| 我的实跑（§3.4） | `KEY_TRACE 1000 true / 1400 false / 1600 false / 2100 true / 2300 false`；`INDEPENDENT_WHEEL true`；`BURST_400_200 [true,false,false]` | 通过 |

**结论：S-04 解除。** 旧输出在 1600 ms 为 `true`（固定节流），现为 `false`；2100 ms 静默到期重新武装为 `true`，与原件 trace 一致。

---

## §2 变更单 2 与方案 v3.2

### 2.1 现值自算

| 项 | 实算 | 与变更单 §1 |
|---|---|---|
| 全文 | **63 664 B / 443 行 / `ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29`** | 一致（且与派单给定值一致） |
| 正文（删以 `方案指纹：` 开头那一行） | 63 385 B / 442 行 / `e34f57d3710abb3d9739a7a8f8d94315930414a9049e01ad8919e7af9f09ae44` | 一致 |

四处条款实读落点：`:172`（`isAnimatable({bytes})`）、`:183`（`pages[pageKey 的序号]` ＋ 缺页不可用）、`:187-190`（四行动画口径，首行括注「已取得的字节是唯一权威，HTTP 声明与 URL 后缀不覆盖内容」）、`:250`（「首次事件立即生效，其后每个事件重设静默窗口且不放行，静默满 500 ms 才重新武装」）。逐句与变更单 §2 新句、与 §1 实读的实现行同义。

### 2.2 未夹带：反向还原（本方独立执行，不转抄变更单 §3）

做法：读 v3.2 → 删指纹行 → 标题 `v3.2`→`v3.1` → 把 4 处（第 3 处跨 4 行）新句各反向替换 1 次（替换串取自变更单 §2「原句」列，逐字）。

```
PAIR_COUNT 1 （7 次替换，每次恰 1 处命中）
rev 63097 442 8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd
MATCH_V31_BODY True
```

得 **63 097 B / 442 行 / `8f963f3f…`**，与 v3.1 正文在案值逐字节相同 ⇒ 除 4 处条款＋2 处元数据外零改动。行数 442 不变（整行替换，无增删行）。

**过程留痕（供复核，不构成疑点）**：首次按变更单字面把 §5.2 首行还原成「（isAnimatable，纯函数）：」得 63 070 B（差 27 B）；经本项目 v3 只读快照（`r275-b05-m4-plan-review2/tool-results/…:185`）确认该行原文为「// 动画类判定（isAnimatable，纯函数，按内容而非扩展名）：」后逐字节命中。即：变更单未逐字列出该行的**旧括注**（只写「首行括注改为……」），差异集完备性可用上述口径复算，但复算者需自备 v3.1 真值。

### 2.3 变更单完整性与影响面

| 项 | 判 | 依据 |
|---|---|---|
| 差异集只含必要句 | 是 | 4 处均为实现口径回正（入参收窄、页取值、动画口径括注、门语义）；无新条款、无新导出、无新文件 |
| 未改动证明可核 | 是（口径可复算） | 反向还原到 v3.1 正文指纹；唯 §5.2 首行旧括注未逐字列出（见上） |
| 影响面如实 | 是 | §4 声明 691／695／698 三条口径回正、其余 16 条不受影响——与本轮实读一致（`canNavigate`／`stepOf`／`indexOfCard`／`resetAngle` 签名与实现均未动，非这三条的用例全绿） |
| 是否构成方案 PASS | 否 | 自述「不构成方案 PASS」，与流程一致 |

---

## §3 I2 红→绿复现（独立实跑）

### 3.1 S-01 生命周期（同输入：旧请求迟到拒绝／销毁后迟到成功＋迟到失败）

我的实输出（当前码，真实 `beforeDestroy` 钩子，替身只在 `fetch`／`URL` 边界）：

```text
STALE_REJECT {"current":2,"image":"blob:audit-1","events":[]}
DESTROY_LATE {"objectUrl":null,"generated":1,"revoked":0}
DESTROY_LATE_REJECT {"events":[]}
```

对照二审 r1 §1.3 旧输出：

```text
STALE_REJECT {"current":2,"image":"blob:audit-1","events":[["error","preview_fetch_failed"]]}
DESTROY_LATE {"objectUrl":"blob:audit-2","generated":2,"revoked":0}
```

→ 旧红（多发 error、多建一个不 revoke 的 blob）／新绿（零事件、`generated` 仅 B 那一个）。

### 3.2 S-02 内容权威（同输入：ANIM WebP 声明 gif／PNG 配 .zip URL／双向错配）

```text
CONTENT {"sniffAnimWebp":"image/webp","animWebpBare":true,"animWebpAsGif":true,
 "animWebpAsJpegUrlJpg":true,"staticWebp":false,"staticWebpAsGif":false,
 "staticGif":false,"staticGifAsWebp":false,"animGif":true,"animGifAsWebp":true,
 "pngBare":false,"pngAsZipUrl":false,"zipBytes":true,"zipAsPng":true}
```

对照旧输出 `CONTENT_WEBP {…,"declaredGif":false}` 与 `CONTENT_PNG_ZIP_URL true`：旧红（该排除的放行、该放行的排除）／新绿。

### 3.3 S-03 缺页（同输入：本机 loopback，`pages` 只含 p0，请求 p1）

```text
MISSING_P1 {"requested":"p1","result":{"ok":false,"reason":"no_source"},"hits":[]}
DEFAULT_P0 {"ok":true,"origin":"remote","source":"P","hits":["/p0.png"]}
```

对照旧输出 `{"requested":"p1","ok":true,"hits":["/p0.png"]}`：旧红（请求并返回 p0）／新绿（零请求、零字节）。同探针后段证明「缺省单页取 p0」未被误伤。

### 3.4 S-04 门（同输入时间线 1000／1400／1600／2100／2300，取文件内**真实** `passGate` 方法体）

```text
KEY_TRACE [{"t":1000,"pass":true},{"t":1400,"pass":false},{"t":1600,"pass":false},
           {"t":2100,"pass":true},{"t":2300,"pass":false}]
INDEPENDENT_WHEEL true
BURST_400_200 [{"t":5000,"gap":0,"pass":true},{"t":5400,"gap":400,"pass":false},{"t":5600,"gap":200,"pass":false}]
```

对照旧输出 `1000 true / 1400 false / 1600 true`：旧红（固定节流在 1600 放行）／新绿（与冻结原件 debounce trace 一致）。

### 3.5 新用例能否挡住旧实现（指到断言依赖行）

| 用例 | 若回退，哪一行先红 | 论证 |
|---|---|---|
| `preview.spec.js:345` | `:363 expect(preview-notice count).toBe(0)` | 旧 catch 无身份判定 → `$emit('error')` → `PreviewDialog.vue:157-160` 写 `notice` → `:18` 的 `v-if="notice !== ''"` 渲染出 `preview-notice`，count=1 |
| `preview.spec.js:368` | `:391 expect(blobCount).toBe(before)` | 旧 `load()` 成功后无条件 `createObjectURL`（现 `:98` 判定之前的缺口），关闭后迟到响应使计数 +1 |
| `preview.spec.js:397` | `:410 expect(index).toHaveText('2 / N')` | 旧固定节流：末次放行在 5000，第三次按键在 5600（间隔 600 > 500）→ 放行 → 3 |
| `hd-fetch.test.js:310` | `:325-326`（`{ok:false,reason:'no_source'}` ＋ `hits` 为空） | 旧 `?? res.pages[0]` → ok:true 且 hits `['/p0.png']` |
| `preview-format.test.js:67` | `:69`（ANIM WebP 声明 gif → true）与 `:76`（PNG 配 .zip → false） | 旧实现先吃 MIME 分支得 false、按 URL 后缀判 zip 得 true，两条断言各红一次 |

### 3.6 gate 复跑

```text
$ node --test
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ duration_ms 17591.2216

$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js --output=D:/tmp/m4fix-review3-e2e --reporter=line
[20/20] … › 698 持续输入只放行首发，静默 500 ms 后恢复放行
  20 passed (28.2s)
```

文件内 `^test(` 计数 20，与 `20 passed` 相符；基线 1022／1021／1 skip → 现 1024／1023／0 fail／1 skip（＋2 条 node 用例，与 remediation r2 §7 一致）。

---

## §4 I3 消费端反证

| 项 | 实读 | 判 |
|---|---|---|
| S-01 只在 `PreviewImage` 内完成 | 父组件 `PreviewDialog.vue` 全文无 `dead`／`isCurrent`／请求身份字样；`$refs.image` 唯一用法是 `:132 resetOffset()`（与 S-01 无关）；子组件未新增 emit | 通过 |
| 706 语义保持 | 无 `abort`；`cache.js` 不在改动集；关闭只让**提交**失效，上游取图照旧完成并入缓存 | 通过 |
| S-03 后候选链仍覆盖 Y/D/P | `hd-fetch.test.js` 15/15 全绿（在 1024 pass 内）；覆盖点：`:87` 远端成功、`:225` P 无会话不可用、`:310` P 页解析、`:242` 适配器解析为空、`:134`／`:158` 跨源许可、`:262` 展示来源优先、`:290` 同源去重 | 通过 |
| S-02 后 415 仍由同一结论驱动 | `src/server/preview/routes.js:35 if (result.reason === 'animatable_excluded') fail(415, …)`；该 reason 的唯一产地是 `hd.js:186`（远端）与 `:144`（本地），二者都取自 `isAnimatable` 的返回值，无第二处判 415 | 通过 |
| S-04 后 698 既有断言未被放宽 | `preview.spec.js:114`（固定别名，每次按键前 550 ms）、`:138`（窗口内连按只走一步）、`:146`（放大非 FitToPage 键＋轮各拦一次）、`:282`（701-a：键后紧接滚轮各进一步，反证两门独立）全部原样且绿；本轮 20 条用例中前 17 条的起始行号未变（`:196`／`:210` 等），属追加而非改写 | 通过 |
| 701／707／692 未被牵连 | `step()` 仍走 `stepOf`＋早退（`PreviewDialog.vue:142-150`）；`preview-model.js` 不在改动集；707 单测全绿 | 通过 |

---

## §5 I4 增量资格与未夹带

### 5.1 改动文件全集（独立测量）

```text
$ find src tests -type f -newer artifacts/B05/m4-build-remediation-r1.md
src/server/preview/hd.js
src/web/waterfall/PreviewDialog.vue
src/web/waterfall/PreviewImage.vue
tests/e2e/waterfall/preview.spec.js
tests/integration/preview/hd-fetch.test.js
tests/unit/preview/preview-format.test.js
```

以 `-newermt "2026-11-17 02:30"` 复核，结果集相同；`git status --porcelain` 对这六个路径均为 `??`（M4 整批未提交），无第七项。

- 第五个产品文件：**无**。
- 其它 seq 证据被改：**无**（`preview-model.js`、`preview-cache.test.js`、`waterfall.spec.js`、`tag-display.spec.js`、`rotate-download.spec.js`、`preview-model.test.js` 均不在改动集）。
- `ledger/`、`sources/`、`_intake/`、`artifacts/B05/fill.json`、`rule-table.md`、`m4-plan-change-1.md`、既有审核报告：未改。

### 5.2 授权面核对

| 授权项 | 实况 | 判 |
|---|---|---|
| `PreviewImage.vue`（S-01） | `:43` 增 `dead:false`；`:62-66` 钩子置失效；`:70-72` 资格判定；`:92`／`:98`／`:101` 三提交点 | 限内 |
| `hd.js`（S-02／S-03） | `:91-97` 入参收窄＋按字节分派；`:124` 删替身；`:144`／`:185` 调用同步 | 限内 |
| `PreviewDialog.vue`（S-04） | `:69-70` 两门改计时值；`:108-109` 清计时器；`:164-171` 门体；`:180`／`:186` 字段改名 | 限内 |
| 三个测试文件 | 只追加（`preview.spec.js` 20 条＝原 17＋3；`preview-format` ＋1；`hd-fetch` ＋1） | 限内 |
| 方案 | 4 处条款＋版本／指纹元数据（§2.2 逐字节证） | 限内 |

### 5.3 结构机检（本轮口径）

- `extends`：全仓 2 处均为存量（`src/server/library/renamer.js:37`、`tests/unit/web/exit-flow.test.js:51`），本轮改动集 **0**。
- 未登记模块级可变状态：**0**。新增的 `dead`（`PreviewImage.vue:43`）与 `keyGateTimer`／`wheelGateTimer`（`PreviewDialog.vue:69-70`）都是组件实例 `data`，方案 §2（`m4-plan.md:55`）明示「组件内瞬态不入本表」；无模块级 `let`／单例容器新增。
- 单文件体积：`CODE_FILES=422` / **`CODE_COUNT=0`**；本轮六文件 `hd.js 8860`、`PreviewDialog.vue 10055`、`PreviewImage.vue 6202`、`preview.spec.js 19259`、`hd-fetch.test.js 14042`、`preview-format.test.js 4780`（与 remediation r2 §0 一致）。
- 四校验器：`PASS V1–V7`；`PASS S6 后发需求对应 — 19 条` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`统计：未实现 42 / 已实现 53 / 待依赖 10 / （待填） 48` ＋ `PASS BATCH-TABLE B05`；`TEST_ONLY createErrorReport.flush … src=0 tests=5` ＋ `PASS ZERO-READER keys=951`。全部 PASS。

---

## §6 观察（8 条；不重判旧观察，只标本轮是否被顺手改动）

| 编号 | 内容 | 本轮是否被改 | 判 |
|---|---|---|---|
| **O-1** | A→B→A 快速往返时两代 A 请求可同时在途：`isCurrent` 以 **card 身份**判资格，先发的 A 请求在回到 A 后仍算「当前有效」，晚到者覆盖 `objectUrl` 且不 revoke 前一个（泄漏一个 blob URL）；极端序下还会出现「图已显示但写了失败提示」。与 691 明文「迟到响应按 **card 身份**丢弃」不冲突，故不阻断 | 新增（本修法的边界近似） | 观察。若要收，需请求令牌（新状态），按第 4 项现在不该加 |
| **O-2** | 方案 `:168` 仍写 `createHdFetcher({ …, now })`，实现对 `now` 无消费者（`grep now src/server/preview/hd.js`＝0）——r1 的 O-E，本轮未动 | 未改 | 观察（方案与实现的小口径残留） |
| **O-3** | `m4-build-report.md:3` 施工依据仍写 v3（62848／440／`b916d63c`）；§0 仍写 gate `1022/1021/0/1` 与 `e2e 326 passed`，而 remediation r2 §7 与我实跑为 `1024/1023/0/1`、preview `20 passed`。§0 已指向 change-2 与 §8-8，可追溯但两处数字已过期 | 部分（§0 指到 change-2，数字未更） | 观察（报告表述；不作为证据用） |
| **O-4** | `preview-format.test.js` 原有 4 条（`:37`／`:45`／`:52`／`:59`）仍以 `{ url, contentType, bytes }` 调用，元数据键现被忽略——它们只能证明「字节对时判对」，不能证明「元数据被忽略」；后者由新用例 `:67` 覆盖 | 未改（旧断言按「只增不改」保留） | 观察（可接受；证明责任已转由新用例承担） |
| **O-5** | 方案 `§5.4 :251` 不变量与 `§2 :47` 生命周期列仍写「退出放大＝`scaleOn=false`＋归零角度」，未含「与位移」（r2 的 O-1／O-2，二审 r1 已降观察） | 未改 | 观察（同文件 `:238-239` 已含复位点，不构成另一实现命令） |
| **O-6** | 方案 `§6` 仍列 `T/E/preview.spec.js::'707 导航序列冻结'`，实无该 e2e（707 只单测）——r1 的 O-A／r2 的 O-3 | 未改 | 观察（证据引用落空，判证据看实际 spec） |
| **O-7** | 门只对 `prev/next` 重置静默窗口：`f/F` 与未登记键在 `:179` 早退，不触碰计时器；原件 `onKeyup` 的 debounce 对所有 keyup 重置。因 `f/F` 明文不实现、其余键无动作，**不产生可观察的导航差异** | 新增（既有结构，本轮语义显性化） | 观察（不建议为不存在的功能补重置） |
| **O-8** | `preview.spec.js` 19259 B，距 20 KB 只剩 741 B；下轮再加用例前应按用例族拆文件（测试面，非产品） | 本轮 +3 条后接近上限 | 观察（预拆提示，避免施工时被迫压缩） |

**旧观察本轮是否被顺手改动**：r1 的 O-A（707 缺 e2e）仍未补；O-B（迟到响应）**由 S-01 正式关闭**（属已授权整改，不是顺手改）；O-C（690 未断言 `window.open`）、O-D（695 的 415 边界与文案无用例）、O-E（`now` 无消费者）、O-G（P 站标签按钮）、O-H（0→自动双处映射）、O-I（`WaterfallPage.vue:371 download() {}`）、O-J（体积余量）、O-K（694 只证发出预取）、O-L（方案三档提示 vs 实现两态）均未动；r2 的 O-1／O-2（方案位移旧口径）、O-3（707）、O-4（`PreviewImage props` 文书）、O-5（报告指纹）、O-6（e2e 计数）、O-7（用例名漂移）、O-8（合成 MouseEvent 拖动）均未动。**无「被改且属未授权面」的情形。**

---

## §7 五项逐条表态

**1. 功能完整 — 本轮成立（仅就 S-01—S-04 增量）**　S-01：`PreviewImage.vue:62-66`／`:70-72`／`:92`／`:98`／`:101`，证据 `preview.spec.js:345`（`:363`）、`:368`（`:391`）＋我的 §3.1 实跑；S-02：`hd.js:91-97`，证据 `preview-format.test.js:67`（`:69`／`:76`）＋§3.2；S-03：`hd.js:124-125`，证据 `hd-fetch.test.js:310`（`:325-326`）＋§3.3；S-04：`PreviewDialog.vue:164-171`，证据 `preview.spec.js:397`（`:410`）＋§3.4。691／695／698 三条由二审 r1 的「部分」回到「已实现」（报告 §2 相应行已同步）。未交付子段归属不变（封面本体替换、下载执行、列表侧排除 → `@B06`）。**不代替终局勾选**。

**2. 模块化 — 成立**　依赖接口：`hd.js` 只用 `failure`／`sort-key`／`http-get` 的导出；`PreviewImage` 只用 `preview-model` 的 `hdUrlOf/scaleStyleOf`；父组件只经 `$refs.image.resetOffset()` 方法面、不读写子字段（`grep offsetX|offsetY` 在父组件 0 命中）。单一职责：四个改动文件各仍一句话（取图判定／页解析、字节渲染＋提交资格、门与意图分派）。组合优先：本轮 `extends` 0。状态纪律：未登记模块级状态 0 项（`dead`／两计时值＝实例态，方案 §2 已声明不登记）。单文件：`CODE_COUNT=0`，最大改动文件 `preview.spec.js` 19259 B（观察 O-8）。

**3. 禁止补丁套补丁 — 成立**　四条都是**删**不是**叠**：S-02 删「元数据覆盖内容」的分支（现 `isAnimatable` 只读字节）；S-03 删 `?? res.pages[0]`；S-04 用原件同义的 `debounce(...,500,true)` 语义替换固定节流，未加第二层门；S-01 在既有请求提交处补「一个」资格判定（三提交点共用），没有在渲染后清洗、没有 abort 掩盖。单一权威：动画判定＝`isAnimatable`；页取值＝`hd.js:124` 一行；门＝`passGate`；进程资格＝`isCurrent`。

**4. 禁止给不存在的东西加判定、校验 — 成立**　`isCurrent` 三个提交点都有真实调用路径（无公开面无调用方）；`passGate` 的 `armed` 直接由「有无待决计时器」推出，未加 `setTimeout` 返回值判空之类防御；`resolveUrl` 删替身后不新增「页数不足」猜测分支，缺页走既有 `url == null` 路径；`isAnimatable` 去参后没有留下不可达的元数据分支（`grep` 0 命中）。

**5. 必须留下良好的修改空间 — 成立（1 处口径待收敛）**　「什么结果可提交」只在 `PreviewImage.vue:70-72`；「格式→动画」只在 `hd.js:91-97`；「页怎么取」只在 `:124`；「门怎么算」只在 `PreviewDialog.vue:164-171`，`GATE_MS` 单常量。方案侧同一事实各有唯一表述（`:172`↔`:187-190`、`:183`、`:250`）。待收敛：方案 `:251`／`:47` 的位移口径（O-5，观察，非本轮授权面）。

---

## §8 指纹实算与收尾自检

| 项 | 实算 |
|---|---|
| `artifacts/B05/m4-plan.md` 全文 | 63 664 B / 443 行 / `ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29`（与派单一致） |
| 正文（删指纹行） | 63 385 B / 442 行 / `e34f57d3710abb3d9739a7a8f8d94315930414a9049e01ad8919e7af9f09ae44`（与变更单 §1 一致） |
| 反向还原到 v3.1 正文 | 63 097 B / 442 行 / `8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd`（MATCH=True） |
| 方案变更单 2 | 6 788 B（与给值一致） |
| 整改报告 r2 | 15 351 B（与给值一致） |

**本轮执行的命令（全部在授权面内）**：`sha256sum`／`wc`／`python`（反向还原与指纹复算）、`node --test`、`node tools/verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B05`、`verify-readers.mjs`、`node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js`（单文件，授权）、`Get-ChildItem` 体积统计、`git status --porcelain`、`find -newer`／`-newermt`、`grep`／`sed`／`Read` 读源码、测试与冻结原件；4 个定向探针均以管道 `node --input-type=module` 执行，**未落任何脚本文件**。

**自检声明**
- 唯一写入：本文件。**未改** `src/`、`tests/`、`ledger/`、`artifacts/B05/m4-plan.md`、`m4-plan-change-2.md`、`m4-build-report.md`、`m4-build-remediation-r2.md` 及任何其它报告；未提交、未连生产、未使用凭据（探针 Cookie 为本地假值，仅发往 127.0.0.1）。
- **授权单文件 e2e 的固有副作用已如实登记**：`tests/e2e/fixtures/proof.js` 自动落图，本轮跑完 `preview.spec.js` 后 `artifacts/B03/screenshots/preview/` 为 36 项（含新增的 `01-691-旧请求失败不改变新图提示…`／`01-691-关闭后迟到的成功不新建-blob-URL`／`01-698-持续输入…`）；`.data/r275.db`、`.data/platform-facts.jsonl` 因测试服务器读写而变动。均为夹具／运行时产物，非手工编辑，未触碰受审文本。
- 未跑全量 Playwright（授权仅单文件）；未据报告数字推断全量绿。
- 观察 8 条不折算轮次、不占阻断位。

**结论**：`PASS/8`。S-01—S-04 按二审 §1.2 的边界逐条闭合，四条各有「同输入旧红／新绿」实跑与能挡住旧实现的新用例；方案 v3.2 与变更单逐字相符、反向还原证明无夹带；改动集严格限于 6 个授权文件。**本轮为增量，PASS 后仍须二审增量 + 二审全量**，且终局 G 行勾选随最高要求 1 第二段统一执行。

M4_BUILD_FIRST_REVIEW_INC: PASS/8
