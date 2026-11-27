# report-r26a-o1（O-1 · 删掉 `src/web/main.js:68` 首项）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：见派单正文，本报告逐条表态于 §7。
方向判定：`PLAYBOOK.md` §3.9 → A · 删（既有权威＝最高要求第 4 条原文；删除自检见 §8）。

## 1 改动前原文

`src/web/main.js`（改前 sha256 `e67a133e0ab56051e7fb74516b977ab632f14553a79ab72fab2c93889d4a6ff0`，6673 B，
与二审 r11 候选同字节；改后 6336 B）。改前备份＝`artifacts/B05/m5/build/main.js.before-r26a`（字节级副本）。

```js
 52:  let selection = [];
 53:  let selectionKnown = false;
 54:  let selectionSubscribers = null;
 ...
 61:  function syncSelection(panel) {
 62:    const next = selectedArtistIdsOf(panel);
 63:    // 选择「首次变为已知」与「真的变了」是同一件事：范围从此可判定。挂载 flush 与首连 open
 64:    // 都在选择未知时跑过（空范围＝零补取，一审 r18 §D），首个面板基线才第一次给出非空范围。
 65:    // 通知仍只走既有订阅口（会话的 handleSelectionChanged）：无游标按 §684 ① 只写基线游标、
 66:    // 有游标按 ② 升序补取，都不发起检索（seq 683/GM-300）。
 67:    const changed =
 68:      !selectionKnown || next.length !== selection.length || next.some((id, index) => id !== selection[index]);
 69:    selection = next;
 70:    selectionKnown = true;
 71:    if (changed) selectionSubscribers?.();
 72:  }
```

## 2 调用路径（删前／删后）

`syncSelection` 的唯一调用方是 `refresh()` 的成功分支（现 `main.js:115`）；`refresh()` 由三处触发，
都走同一个 `GET /api/artist-panel`：① `created()` 首取；② SSE `panel-changed` → 重取；③ 勾选写成功后重取。

| 输入 | 删前 | 删后 | 是否变 |
|---|---|---|---|
| 首个基线派生集合非空（空→非空） | 首项为真 + 长度不等为真 ⇒ 通知 1 次 | 长度不等为真 ⇒ 通知 1 次 | 不变 |
| 首个基线派生集合为空（空→空） | 首项为真 ⇒ 通知 1 次（空集合） | 两项皆假 ⇒ 不通知 | **变**（仅此一条） |
| 后续基线集合真的变了 | 长度/逐项为真 ⇒ 通知 | 同 | 不变 |
| 后续基线集合未变 | 三项皆假 ⇒ 不通知 | 两项皆假 ⇒ 不通知 | 不变 |

「变」的这条，通知进 `similarity-session.js:221 handleSelectionChanged`：对空集合的 `for` 零循环（零游标写），
末尾 `flush()` 的 `ids` 为空（`similarity-session.js:213`）⇒ 零 `fetchSince`、零交付、`flushChain` 不推进。
即该次调用外部可观测输出为零——与二审 §O-1 的 `externalEqual:true`、`signals:[2,1]`／`emptySignals:[1,0]` 一致。

## 3 `selectionKnown` 删后读写方

- `src/`：唯一读者是被删的首项；写方＝`main.js:53`（声明）、`main.js:70`（置真）。删首项后无读者 ⇒ 死状态，连同声明与置真一并清除。
  值恒为 `true` 且再无分支依赖，不属于「有读者所以要留」的情形。
- `tests/`：`tests/integration/waterfall/684-cold-start-baseline.test.js` 的 bench 镜像（`new Function` 形参、`let selectionKnown`、传参、置真）。
  该镜像自称「装配顺序同 `src/web/main.js`」；生产侧删除后它就是已不存在状态的第二份表示，同步清除（护栏实质＝抽生产表达式求值，未削弱）。
- 落盘后 `rg -n "selectionKnown" src tests` 0 命中（`RG_EXIT=1`）。

## 4 编辑落盘

### 4.1 `src/web/main.js`（增量：改前备份 → 现文件）

```diff
@@ -50,7 +50,6 @@ async function bootstrap() {
   let selection = [];
-  let selectionKnown = false;
   let selectionSubscribers = null;
@@   function syncSelection(panel) {
     const next = selectedArtistIdsOf(panel);
-    // 选择「首次变为已知」与「真的变了」是同一件事：范围从此可判定。挂载 flush 与首连 open
-    // 都在选择未知时跑过（空范围＝零补取，一审 r18 §D），首个面板基线才第一次给出非空范围。
     // 通知仍只走既有订阅口（会话的 handleSelectionChanged）：无游标按 §684 ① 只写基线游标、
     // 有游标按 ② 升序补取，都不发起检索（seq 683/GM-300）。
     const changed =
-      !selectionKnown || next.length !== selection.length || next.some((id, index) => id !== selection[index]);
+      next.length !== selection.length || next.some((id, index) => id !== selection[index]);
     selection = next;
-    selectionKnown = true;
     if (changed) selectionSubscribers?.();
   }
```

改动后原文（`main.js` 52—68 行）：

```js
  let selection = [];
  let selectionSubscribers = null;
  const similaritySession = createSimilaritySession({
    selectedArtists: () => selection,
    subscribeSelectionChanged: (cb) => {
      selectionSubscribers = cb;
    },
  });
  function syncSelection(panel) {
    const next = selectedArtistIdsOf(panel);
    // 通知仍只走既有订阅口（会话的 handleSelectionChanged）：无游标按 §684 ① 只写基线游标、
    // 有游标按 ② 升序补取，都不发起检索（seq 683/GM-300）。
    const changed =
      next.length !== selection.length || next.some((id, index) => id !== selection[index]);
    selection = next;
    if (changed) selectionSubscribers?.();
  }
```

### 4.2 `tests/integration/waterfall/684-cold-start-baseline.test.js`（镜像同步）

```diff
-const productionChanged = new Function('selectionKnown', 'next', 'selection', `return (${expression});`);
+const productionChanged = new Function('next', 'selection', `return (${expression});`);
@@
   let selection = [];
-  let selectionKnown = false;
   let subscriber = null;
@@
-    const changed = productionChanged(selectionKnown, next, selection);
+    const changed = productionChanged(next, selection);
     selection = next;
-    selectionKnown = true;
     return changed ? subscriber?.() : undefined;
```

四条用例的断言一条未改：冷启动交付、无游标基线、挂载前已就绪对照、同份勾选重复到达。

## 5 判据命令原始输出（改后，仓根）

环境：PowerShell，`$OutputEncoding=[Text.UTF8Encoding]::new($false)`。三条命令的末段原样贴下。

### 5.1 判据 1 · `git diff -- src/web/main.js`

说明：该文件相对 HEAD（`ef53221`）本就带着 B05 M5 的未提交施工（r11 候选，6673 B，二审 r11 已审）；
`git diff --stat -- src/web/main.js` 输出 `1 file changed, 121 insertions(+), 46 deletions(-)`（含既有施工）。
逐字对应「r11 候选 → 本单」的增量 diff（改前快照与 r11 候选字节相同）：

```text
=== 1b) 增量 diff：改前快照 ↔ 现文件（r11 候选 → 本单） ===
diff --git a/artifacts/B05/m5/build/main.js.before-r26a b/src/web/main.js
index 3445f77..bab66aa 100644
--- a/artifacts/B05/m5/build/main.js.before-r26a
+++ b/src/web/main.js
@@ -50,7 +50,6 @@ async function bootstrap() {
   // 勾选变化的唯一信号＝面板重取完成（勾选写成功 → refresh；panel-changed → refresh），
   // 两次派生的集合同即不重复推进。通知出口（R2-B11）归 @B08，无消费者即不注入。
   let selection = [];
-  let selectionKnown = false;
   let selectionSubscribers = null;
   const similaritySession = createSimilaritySession({
     selectedArtists: () => selection,
@@ -60,14 +59,11 @@ async function bootstrap() {
   });
   function syncSelection(panel) {
     const next = selectedArtistIdsOf(panel);
-    // 选择「首次变为已知」与「真的变了」是同一件事：范围从此可判定。挂载 flush 与首连 open
-    // 都在选择未知时跑过（空范围＝零补取，一审 r18 §D），首个面板基线才第一次给出非空范围。
     // 通知仍只走既有订阅口（会话的 handleSelectionChanged）：无游标按 §684 ① 只写基线游标、
     // 有游标按 ② 升序补取，都不发起检索（seq 683/GM-300）。
     const changed =
-      !selectionKnown || next.length !== selection.length || next.some((id, index) => id !== selection[index]);
+      next.length !== selection.length || next.some((id, index) => id !== selection[index]);
     selection = next;
-    selectionKnown = true;
     if (changed) selectionSubscribers?.();
   }
   // R2-B06/N-04：会话必须先于 $mount 挂上原型。Vue 2 的 mounted() 在 $mount 内同步触发，
EXIT=1
```

diff 内容仅含：被删首项（1 行替换）、`selectionKnown` 声明与置真、只为首项存在的那两行注释。
无新增判定、比较、缓存、槽。除这 5 处删除／1 处替换外，本单未再触碰该文件任何字节。

### 5.2 判据 2 · `node --test tests/integration/waterfall/684-cold-start-baseline.test.js`

```text
✔ 684 冷启动：挂载与首连都在选择为空时执行，首个面板基线到达即交付该轮 (3.9253ms)
✔ 684 冷启动：无游标时首个基线只写基线游标、不回放历史（原文 ① 不被本改法绕过） (0.5023ms)
✔ 684 对照：选择在挂载前已就绪时行为不变（挂载入口交付一次、不重复交付） (0.5985ms)
✔ 684 对照：同一份勾选重复到达不新增补取（只有真的变化才通知） (0.4753ms)
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 174.0882

EXIT=0
```

### 5.3 判据 3 · `node --test tests/unit/waterfall/1041-cursor-prefix.test.js`

```text
✔ 1041 跨画师交替完成：游标追到本画师最新水位，重载补取为空 (3.2005ms)
✔ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次 (1.1848ms)
✔ 1041 新完成只应用一次：游标已到 3，来 seq4 不得重放旧轮 (0.4331ms)
✔ 1041 真实补取路径：全局序跨画师跳号时游标仍到末轮，新会话补取为空 (244.9502ms)
✔ 1041 场景 X：早轮事件丢失时由补取批次按序交付，游标不越过早轮 (1.0279ms)
✔ 1041 场景 ①：补取批次早轮失败即停，后轮不交付、重载不重复 (2.18ms)
✔ 1041 跨画师交替且事件缺失：批次只含本画师，游标仍到末轮 (0.6147ms)
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 731.5764

EXIT=0
```

两文件合并再跑一次：`tests 11 / pass 11 / fail 0`，EXIT=0。

### 5.4 删除自检探针（`artifacts/B05/m5/build/probe-r26a-o1.mjs`）

逐版从文件抽取 `const changed = ...` 原文求值（不手抄表达式），驱动同一套生产装配
（`createSimilaritySession` ＋ `createStreamHandlers`）；比较 `fetchSince` 读取、按轮核证、通知轮、
持久游标与订阅调用次数。

```text
O1 {"mode":"cold","externalEqual":true,"signals":[1,1],"before":{"since":[[1,0]],"roundReads":[[1,11]],"notified":[11],"cursor":"1","signals":1},"after":{"since":[[1,0]],"roundReads":[[1,11]],"notified":[11],"cursor":"1","signals":1}}
O1 {"mode":"no-cursor","externalEqual":true,"signals":[1,1],"before":{"since":[[1,null],[1,1]],"roundReads":[],"notified":[],"cursor":"1","signals":1},"after":{"since":[[1,null],[1,1]],"roundReads":[],"notified":[],"cursor":"1","signals":1}}
O1 {"mode":"known-real","externalEqual":true,"signals":[0,0],"before":{"since":[[1,0],[1,1]],"roundReads":[[1,11]],"notified":[11],"cursor":"1","signals":0},"after":{"since":[[1,0],[1,1]],"roundReads":[[1,11]],"notified":[11],"cursor":"1","signals":0}}
O1 {"mode":"empty","externalEqual":true,"signals":[2,1],"before":{"since":[[1,0]],"roundReads":[[1,11]],"notified":[11],"cursor":"1","signals":2},"after":{"since":[[1,0]],"roundReads":[[1,11]],"notified":[11],"cursor":"1","signals":1}}
SUMMARY {"externalEqualAll":true,"signals":{"cold":[1,1],"no-cursor":[1,1],"known-real":[0,0],"empty":[2,1]}}
EXIT=0
```

与二审 §O-1 的实跑值一致：外部输出四模式全部相同，唯一差别是首个空基线少一次空集合订阅。

## 6 派单三问自答

**Q1 删前／删后各有哪些调用路径经过这一项？**

唯一经过点：`refresh()` 成功分支 → `syncSelection(panel)` → `changed` 求值（`main.js:115`）。
进入 `refresh()` 的三条路径共用同一求值（首取／`panel-changed` 重取／勾选写成功后重取）。

- 变了的：页面首个成功面板读取、且派生选中集合为空——删前首项恒真 ⇒ 通知订阅口一次（空集合）；删后两项皆假 ⇒ 不通知。
- 没变的：首个读取且集合非空（空→非空，长度不等已为真）；此后任何一次读取（集合变则长度/逐项为真，不变则两项皆假）。
  与 §5.4 四模式实测一致。

**Q2 `selectionKnown` 删后还有读写方吗？**

无（`src/`、`tests/` 均 0 命中）。它值恒为 `true`、再无分支依赖，属死状态，随本单连同测试镜像一起清除；
不是「有读者所以保留」的情形。

**Q3 本单是否新增了与既有权威并存的第二套事实？**

没有。本单只删不增：选中集合仍由 `selectedArtistIdsOf` 单一投影产出；「是否变化」仍只在
`main.js syncSelection` 一处判定；订阅口仍唯一（`similarity-session.js:239`）。探针与报告在
`artifacts/B05/m5/build/`，属证据，不进产品代码。

## 7 五项表态（判据＝最高要求五项原文）

1. **功能完整**：本单义务＝删 `main.js:68` 首项并清死状态；证据＝§5.1 增量 diff、§5.2/§5.3 两条 `node --test` 0 fail、§5.4 四模式实跑。✔
2. **模块化**：无新增 import/调用边；`syncSelection` 仍是函数内闭包，无新增模块级可变状态（不触 `@state-holder`）；
   无 `extends`；领域用例（684/1041）不依赖 UI。✔
3. **禁止补丁套补丁**：删除唯一权威判定的一项，未加覆写、旁路、兼容层；不留后置修补。✔
4. **禁止给不存在的东西加判定**：本单正是消掉一处无业务作用的判定；测试侧镜像同步清掉，不留已不存在状态的校验。✔
5. **必须留下良好的修改空间**：净 −6 行（`src/web/main.js` −4：2 行注释、1 项所在行、1 声明、1 置真；测试镜像 −2）；
   「是否变化」仍只有一处表示；无新增缓存/槽。✔

## 8 删除自检（一句话）与状态

`main.js:68` 首项删掉后，二审四种输入实测外部输出相同（`externalEqual:true`），唯一差异是首个空基线多一次
空集合订阅调用（零读取、零写入、零交付），故删。

- 代码：`src/web/main.js`（6336 B，sha256 以 §5.1 diff 的 `bab66aa` 索引为准）。
- 护栏：`tests/integration/waterfall/684-cold-start-baseline.test.js`（4 条原样通过，6839 B）。
- 单文件体积：两文件均 < 20000 B。
- 未做：D-01、C、O-5（派单排除）；未跑构建、未提交、未打 tag、未动 `dist/`。
- 结论：判据 1／2／3 全部成立，本单完成。
