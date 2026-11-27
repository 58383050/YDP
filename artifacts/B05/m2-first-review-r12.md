FIRST_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 一审增量 r12

本轮基线为本会话一审增量 r11（`artifacts/B05/m2-first-review-r11.md`，`FAIL/1`＝M2R11-01 阻断＋M2R11-02…06 观察），对象是整改 r10（`artifacts/B05/m2-fix-r10.md` ＋ `artifacts/B05/evidence/m2-fix-r10-{probes,red,gate,size,fp}.txt`）。只判 M2R11-01／02 是否闭合、红态是否可信、是否新引入、r11 已闭合六项是否被连带破坏；不判方案（`plan-change-r6-review-r1.md` 已 `PASS/0`）、不重判 25 行全量表、不填 G 行终态。

**结论**：两项均**闭合**，阻断 0。M2R11-01 的判据只在协议入口一处（`routes.js:81`），`snapshot.js`／`view.js` 一字未动（`freeze` 的「`viewId == null`＝首次加载」仍是 GET 的唯一语义），判据之后的三元式空分支已删；实测 `{}`／`{strict:null}` 均 `409 stale_view` 且响应体无 `viewId`，被拒请求不消耗文档 id 计数器（下一次 GET 得 `wf-2` 而非 `wf-4`），带正确 `viewId` 仍 `200`／同 id／version +1。M2R11-02 的 `try/catch` 只包 `fetch`，网络失败明示「保存失败（网络异常）」并返回 `false`，HTTP 分支逐字保留，`enqueue` 串行链未改且**没有**再加链尾 `.catch`（全文件仅一个 `catch`，`:102`）；实测网络失败后第二次编辑 `puts` 1→2、持久值与 chip 一致、无 pageerror。红态：01 由本席**自造复现**（`200 !== 409`，`snapshot-scope.test.js:106:12`，还原后 sha256 逐字节一致），02 按整改证据复核＋机理核对（旧包已被本轮构建替换，未再重建旧包）。gate 全绿（`node --test` 938/937/0/1、e2e **43 passed**、四校验器同末行、`CODE_COUNT=0`），指纹开／收均 `4a85a04f…7903`。观察 5 条（§7，含一次 gate 首跑瞬时失败的如实披露）。

## §1 增量资格与指纹

### 1.1 增量资格

- 基线是本会话上一轮 `FAIL/1`（r11），对象是整改 r10；判据范围＝派单 §1 的六点＋I1—I4，不重开 25 行全量表。
- 方案变更 r6 已 `PASS/0`（`artifacts/B05/plan-change-r6-review-r1.md`），本轮不判方案；`construction-plan.md` 未再改（147758 B @07:57，早于本轮）。
- 整改 §2 的两条反证原文（一审 r11 的 `E_REFRESH_*`／`D_AFTER_*`）已取回逐字对照。

### 1.2 指纹（开审／收尾）

```text
$ node D:/tmp/b05-fp.cjs          # 开审 08:15 与收尾 08:26 各一次，输出相同
FILE=400 BYTES=26496
SHA=4a85a04f42a4188c09389ded76f24ed02df1e948a774621ae253e811fe607903
```

与整改 §4、`evidence/m2-fix-r10-fp.txt` 逐字一致；r11 基线为 `842ede6e…b527e`。`FILE=400`／`BYTES=26496` 与 r11 相同是清单口径（两处新用例并入既有文件，未新建；四件改动后的长度仍在同一 4 位区间，清单每行宽度不变），源码实际变化以 §1.3 的逐件字节为准。

### 1.3 改动面（独立核）

```text
$ find src tests -newermt "2026-11-16 08:00" -type f | sort     # 恰 4 件
src/server/waterfall/routes.js                        5376 B（+360）
src/web/waterfall/BlacklistModal.vue                  8144 B（+288）
tests/integration/waterfall/snapshot-scope.test.js    6814 B（+1891）
tests/e2e/waterfall/blacklist.spec.js                 8823 B（+4171）
```

- 与自报 4 件**逐条对上，无多无少**（I1 见 §5）。
- 未被连带改动的关键文件：`snapshot.js`（5440 B @07:43:34）、`view.js`（4231 B @07:43:40）、`WaterfallPage.vue`（13490 B @07:44:11）、`layout-model.js`（4098 B @07:42:50）、`paging.spec.js`／`restart-strict.spec.js`／`layout-model.test.js`（mtime 均早于 08:00）。
- 构建产物 `dist/web/assets/index-PEDNBnhw.js`（359865 B @08:12:41）晚于全部改动源（最晚 `BlacklistModal.vue` @08:12:25），且含新文案 `保存失败（网络异常）`（1 处）⇒ e2e 跑的是修后包。
- **口径披露**：为复核红态，本席曾临时还原 `routes.js` 两处改动并跑红，随后按备份还原——文件 sha256 仍为 `521493cb…2f2b`（与开审逐字节一致），仅 mtime 变为 08:20:29；指纹未受影响（§4 详述）。

## §2 M2R11-01 闭合（`POST /refresh` 缺 `viewId`）

### 2.1 反证原文（r11 §2.5，`D:/tmp/r11-e.mjs`）

```text
E_REFRESH_EMPTY_BODY={"status":200,"viewId":"wf-2-1700000000000","version":1,"items":40,"error":null}
E_REFRESH_NO_VIEWID={"status":200,"viewId":"wf-3-1700000000000","version":1,"items":40,"error":null}
E_REFRESH_TWICE_NO_ID={"a":{"status":200,"viewId":"wf-4-…","version":1},"b":{"status":200,"viewId":"wf-5-…","version":1},"distinct":true}
```

### 2.2 本轮实跑（`D:/tmp/r12-a.mjs`，真实临时服务＋真实 HTTP，45 张）

```text
A_FIRST_GET={"status":200,"viewId":"wf-1-1700000000000","version":1}
A_REFRESH_EMPTY={"status":409,"error":"stale_view"}
A_REFRESH_NULL_STRICT={"status":409,"error":"stale_view"}
A_NEXT_GET={"status":200,"viewId":"wf-2-1700000000000","version":1}
A_REFRESH_OK={"status":200,"viewId":"wf-1-1700000000000","version":2}
A_NON_STRING_VIEWID=[{"status":409,"error":"stale_view"},{"status":409,"error":"stale_view"},{"status":409,"error":"stale_view"}]
A_QUOTA_SEEK={"status":200}
```

- `{}` 与 `{strict:null}` 均 `409`、`error='stale_view'`、响应体无 `viewId`（脚本断言 `e1.viewId === undefined`）。
- **计数器未被占用**：两次被拒之后的下一次 GET 得 `wf-2`（旧行为为 `wf-4`，r11 实测），即被拒请求没有建文档。
- 带正确 `viewId` 的刷新仍 `200`、同 `viewId`、`version` 1→2。
- 配额：两次被拒＋7 次新建后，原文档 `seek` 仍 `200`（若两次被拒各建一份幽灵文档，8 份上限会在第 6 次新建时把原文档挤出）。

### 2.3 代码面

```text
77      handler: ({ body }) => {
78        // 刷新必须指出所属浏览文档（协议入口的唯一判据；缺省＝GET 首次加载的语义，不适用于刷新）。
79        // 缺失与「文档不存在」同一原因码：不静默新建文档——否则调用方被悄悄挪到另一份快照，
80        // 还占掉文档配额。文档真假只由 store 判，本层不重复查。
81        if (body?.viewId == null) fail(409, 'stale_view');
82        const result = view.buildView({
83          strict: body?.strict ?? null,
84          anchorWorkId: body?.anchorWorkId == null ? null : Number(body.anchorWorkId),
85          viewId: String(body.viewId),
86        });
87        if (!result) fail(409, 'stale_view'); // 文档已过期：如实拒绝，客户端保留旧页面并给原因
```

- **判据只有这一处**：`snapshot.js:41`（`existing = viewId == null ? null : documents.get(viewId)`）与 `:42`（`viewId != null && !existing ⇒ null`）一字未动，`freeze` 对 GET 首次加载的缺省语义完整保留；`view.js` 未动。删除的是 `routes.js:85` 原三元式的空分支（`grep -rn "viewId == null ? null : String" src tests` → 无命中，exit 1），留着的空分支才属「给不存在的输入写回退」。
- 三行注释只陈述可成立事实（缺省语义属于 GET、缺失与不存在同一原因码、文档真假由 store 判），无「以后会／可能」类措辞。
- 非字符串真值（`123`／`{}`／`true`）经 `String()` 后与 Map 的字符串键（`wf-<n>-<clock>`）不匹配 → 一律 `409`，不会出现「存进去查不到」的错配，也不会 500（§2.2 第三行）。

### 2.4 判

**闭合。** 判据位置、单一性、空分支删除、GET 语义保留、计数器与配额、非字符串口径六项逐条成立。

## §3 M2R11-02 闭合（黑名单写入链保活）

### 3.1 反证原文（r11 §5，`D:/tmp/r11-d.mjs`）

```text
D_AFTER_FAILED_WRITE={"puts":1,"chips":1,"message":0,"msgText":null}
D_AFTER_SECOND_EDIT={"puts":1,"stored":null,"chips":2}
D_PAGE_ERRORS=[]
```

### 3.2 本轮实跑（`D:/tmp/r12-b.mjs`，真实 Chrome＋真实 PUT；第一次 `route.abort('failed')`，第三次 `fulfill 500`）

```text
B_AFTER_NET_FAIL={"puts":1,"message":"保存失败（网络异常）","chips":1}
B_AFTER_SECOND_EDIT={"puts":2,"stored":"[\"touhou\",\"hakurei\"]","chips":2}
B_HTTP_BRANCH={"puts":4,"httpMsg":"保存失败（HTTP 500）","stored":"[\"touhou\",\"hakurei\",\"marisa\",\"sakuya\"]","chips":4}
B_PAGE_ERRORS=[]
```

- 网络失败：提示位出现「保存失败（网络异常）」，链继续（`puts` 1→2），第二次编辑的持久值与 chip 一致（`["touhou","hakurei"]`／2 个）。
- HTTP 500 分支：提示仍是「保存失败（HTTP 500）」，且链继续（`puts` 3→4）；最终持久值含 4 词，与 UI 4 个 chip 一致。
- 无 pageerror。

### 3.3 代码面

```text
 94    async put(value) {
 95      let res;
 96      try {
 97        res = await fetch('/api/ui-prefs/waterfall_blacklist', { … });
102      } catch {
103        // 网络层失败（服务不可达/重启）：只判这一次编辑，串行链继续——不因一次断网终止本模态的保存能力。
104        this.message = '保存失败（网络异常）';
105        return false;
106      }
107      if (!res.ok) {
108        this.message = `保存失败（HTTP ${res.status}）`; // 失败必须明示（§5 api.js 同口径）
109        return false;
110      }
111      this.message = '';
112      return true;
113    },
```

- `try` 只包 `fetch`（`:97-101`），不含后续 `res.ok` 判断与 `message` 赋值。
- HTTP 分支 `保存失败（HTTP ${res.status}）`＋`return false` 逐字保留（`:107-110`）。
- `enqueue`（`:117-122`）与 `persist`（`:123-125`）未改，仍是 `this.writes = this.writes.then(...)`。
- **没有**链尾 `.catch`：`grep -n "catch" src/web/waterfall/BlacklistModal.vue` 只有 `:102` 一处 ⇒ 不是「两处都加」的双重实现。

### 3.4 判

**闭合。** 失败可见、链保活、HTTP 分支未变、串行链单一实现四项成立。

## §4 红态可信度

### 4.1 M2R11-01：本席自造复现（真红）

做法：备份 `routes.js`（sha256 `521493cb…2f2b`，5376 B）→ 临时删去 `:81` 判据并把 `:85` 还原为 `viewId: body?.viewId == null ? null : String(body.viewId)` → 跑单文件 → 按备份还原 → 复核 sha。

```text
RED_APPLIED 5347
✔ 118/119 两浏览文档各自冻结：后建的文档不撤销前一文档仍合法的分页 (1134.7942ms)
✖ 122 同一文档刷新后旧版本 seek 仍 409；不存在的文档不静默新建 (1129.1745ms)
ℹ tests 2  pass 1  fail 1
  200 !== 409
      at TestContext.<anonymous> (…/tests/integration/waterfall/snapshot-scope.test.js:106:12)
RED_EXIT=1
```

还原后：

```text
RESTORED_SHA 521493cbfe2d13816e54ab53b946943847e5f1cf1fb46885b26917c1e9aa2f2b
MATCH True SIZE 5376
✔ 118/119 两浏览文档各自冻结… (1142.8692ms)
✔ 122 同一文档刷新后旧版本 seek 仍 409；不存在的文档不静默新建 (1282.0038ms)
ℹ tests 2  pass 2  fail 0
GREEN_EXIT=0
FILE=400 BYTES=26496 SHA=4a85a04f…7903
```

- 红点与整改 `evidence/m2-fix-r10-red.txt` 逐字一致（`200 !== 409`、`:106:12`、`pass 1 / fail 1`）⇒ 该断言确实钉在判据上，不是恒真断言。
- 还原后 sha256 与开审逐字节相同，指纹回到 `4a85a04f…7903` ⇒ 未留任何残留改动。

### 4.2 M2R11-02：证据复核＋机理核对（未重建旧包）

- 整改红态原文（`evidence/m2-fix-r10-red.txt`）：`blacklist.spec.js:146:55`，`getByTestId('blacklist-message')` → `Error: element(s) not found`，`1 failed`，并注明 `dist=index-CM6QTi6m.js`（r9 旧包）。
- 行号核对：现文件 `:146` 正是 `await expect(page.getByTestId('blacklist-message')).toContainText('保存失败（网络异常）');`，列 55 落在 `toContainText` 调用处 ⇒ 红态引用的用例文本与现文件同一行同一断言。
- 机理核对：旧 `put` 没有 `catch`，`fetch` 被 `route.abort('failed')` 打断后 Promise 直接 reject，全文件只有两处写 `message`（`!res.ok` 与成功后清空），网络失败路径**没有任何**赋值点 ⇒ 提示元素不可能出现，`toContainText` 必然超时失败。这一事实由 r11 的独立实测反向印证（`D_AFTER_FAILED_WRITE.message:0`、`msgText:null`）。
- 未重建旧包的理由：r9 旧包 `index-CM6QTi6m.js` 已被本轮构建替换（现仅 `index-PEDNBnhw.js`），重建旧包需要临时还原源码并 `npm run build` 两次；本席已用「行号＋机理＋r11 实测」三条互证，按派单 §1.3「允许按整改的红态证据复核」判定红态可信，不再制造第二次构建风险。

### 4.3 判

01 **真红已复现**；02 **红态可信（证据＋机理＋独立实测互证）**。两条都不是「先写断言再改实现」的错位证据。

## §5 I1—I4

| 项 | 结论 | 证据 |
|---|---|---|
| I1 改动完备性 | **成立** | `find src tests -newermt 08:00` 恰 4 件，与自报逐条对应（§1.3）；无「声明了没改」，无「改了没声明」；`snapshot.js`／`view.js`／`WaterfallPage.vue`／`layout-model.js`／`paging.spec.js`／`restart-strict.spec.js`／`layout-model.test.js` 的 mtime 全部早于 08:00。 |
| I2 红→绿复现 | **成立** | 01 自造红（§4.1，`200 !== 409`）→ 还原 → 绿；02 按证据复核（§4.2）＋本轮绿态实测（§3.2：`puts` 1→2、持久值与 chip 一致）。两条反证均以「修复后应有的终态」为断言。 |
| I3 消费端反证 | **成立** | 新增 409 分支的消费者＝协议本身：真实前端刷新路径**总是**带 `viewId`（`WaterfallPage.vue:225`），故该判据对 UI 永不触发，它是给「任何不带文档身份的刷新」（第三方/脚本直调，端点按方案 §5.1 公开）兜底的入口守卫——本轮实测 `{}`／`{strict:null}`／非字符串三种真实可达输入都被它拦住，不是无消费者的公开面。`try/catch` 的消费者＝真实网络失败（`route.abort` 实测）。删除的空三元分支全仓零残留（`grep` exit 1）。 |
| I4 增量资格 | **成立** | 只判 M2R11-01／02＋新引入＋回归；r11 已闭合的 01/02/03/04/06/07 实现链（`layout-model.js`／`WaterfallMasonry.vue`／`WaterfallPage.vue`／`BlacklistModal` 的 `enqueue`／`snapshot.js`／`WaterfallCard.vue`）本轮除 `BlacklistModal.put` 外零改动，`paging.spec.js`（含 `:215`／`:274`／`:332`）、`restart-strict.spec.js`、`layout-model.test.js`、`waterfall.spec.js` 全绿且断言未放宽（e2e 43 passed）。**旧 PASS 项未受影响。** |

## §6 gate 原文

以下均为本轮收尾重跑，命令在仓库根 `D:/program files/tools/codeg-YDP` 执行；报告内只摘判定行，完整输出见 `artifacts/B05/evidence/m2-first-review-r12-{node,e2e,validators,size,fp}.txt`。

### 6.1 `node --test`

```
$ node --test
EXIT=0
ℹ tests 938
ℹ pass 937
ℹ fail 0
ℹ skipped 1
ℹ suites 0
ℹ cancelled 0
ℹ todo 0
ℹ duration_ms 19645.0089
```

与整改 `m2-fix-r10-gate.txt` 的 `938/937/0/1` 一致；无新增用例被跳过（skip 1 为既有基线）。**瞬时失败披露**：本轮首次全量跑（约 08:2x）曾以 exit 1 结束，栈内路径为 `artifacts/B03/snapshots/m01-closed/tests/integration/identity/routes.test.js:240`；该路径不在 `node --test` 的收集范围（当次输出 `grep -c` 该路径 = 0），单文件直跑 3 次均 `9/9/0`，随后两次全量与本次收尾全量均 `938/937/0/1`。按「如实披露不隐藏」记录为观察项 M2R12-01，**不作为 FAIL 依据**（不可复现、不属本轮改动面、且失败对象不在收集集合内）。

### 6.2 waterfall e2e（43 例 / 7 文件）

```
$ npx playwright test tests/e2e/waterfall --reporter=line --output=D:/tmp/b05-r12pw
[41/43] … paging.spec.js:215:1 › 118/119 乱序刷新不得回滚视图，加载更多仍可用
[42/43] … paging.spec.js:274:1 › 118/119 已销毁首屏实例的迟到响应不回写共享视图，加载更多仍可用
[43/43] … paging.spec.js:332:1 › 118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期
  43 passed (26.2s)
```

`--list` 口径：

```
$ npx playwright test tests/e2e/waterfall --list
Total: 43 tests in 7 files
```

本轮新增用例落位（`blacklist.spec.js` 三例，含新增 `:126`）：

```
blacklist.spec.js:19:1  › 4 黑名单UI段：名单读取/添加/删除/复制/剪贴板导入规范化与视图重建联动
blacklist.spec.js:80:1  › 4 黑名单交错编辑终态三者一致（旧保存在途不覆盖后发的删除）
blacklist.spec.js:126:1 › 4 黑名单单次网络失败后仍可继续保存
```

r11 记录的 42 例 ＋ 本轮 1 例 = 43；`paging.spec.js:215/:274/:332`、`restart-strict.spec.js:14` 三处回归面仍在清单内且本次全绿，断言未放宽（见 §5 I4）。

### 6.3 四条校验器

```
$ node tools/verify-batch-plan.mjs      | tail -1
PASS V1–V7
$ node tools/verify-schedule.mjs        | tail -1
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05 | tail -1
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs         | tail -1
PASS ZERO-READER keys=863
```

### 6.4 单文件体积（最高要求 2 的机检）

```
$ node -e "…walk src,tests; 只计 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html…"
ALL_COUNT=400  CODE_COUNT=381  OVER=0
```

`OVER=0` 即代码扩展名文件无一件 >20000 B；`ALL_COUNT=400` 与指纹 `FILE=400` 同源（含 `.json` 数据文件，钩子不计）。

### 6.5 指纹（开轮 / 收尾一致）

```
开轮（§1.2）: FILE=400 BYTES=26496 SHA=4a85a04f42a4188c09389ded76f24ed02df1e948a774621ae253e811fe607903
收尾（本次）: FILE=400 BYTES=26496 SHA=4a85a04f42a4188c09389ded76f24ed02df1e948a774621ae253e811fe607903
```

四次 gate 与指纹在「自造红态 → 还原」之后取得；还原字节一致（§4.1 `RESTORED_SHA 521493cb…2f2b`、`MATCH True SIZE 5376`），故收尾指纹与开轮相同。

## §7 新引入与观察项

### 7.1 新引入面逐项核（对应 §1 判点 4）

**(a) 新注释只陈述既有事实。** `routes.js:78-80` 三行：

```
// 刷新必须指出所属浏览文档（协议入口的唯一判据；缺省＝GET 首次加载的语义，不适用于刷新）。
// 缺失与「文档不存在」同一原因码：不静默新建文档——否则调用方被悄悄挪到另一份快照，
// 还占掉文档配额。文档真假只由 store 判，本层不重复查。
```

- 第 1 行对应文件头 `:2-3` 已登记的端点语义（GET 缺省＝新文档、带 `viewId`＝该文档重建），不是新规则；
- 第 2 行与 `:87` 既有 `stale_view` 同一原因码，可由代码直接读出；
- 第 3 行是「不重复校验」的边界声明，与 `snapshot.js:41-42` 的唯一判据一致（`grep` 该层无第二次 `documents.has/get`）。
`BlacklistModal.vue:102-103` 的 `catch` 注释同理，只描述「只判这一次编辑、链继续」这一由代码结构直接保证的事实。**未出现「以后可能」「兼容旧版」类预留说明。**

**(b) `String(body.viewId)` 收窄与 Map 键口径一致。** `snapshot.js:43` 生成的 `docId` 恒为字符串 `wf-<n>-<clock>`，`:41` 用 `documents.get(viewId)` 查找，键型必须同为字符串；GET 侧 `query.get('viewId')` 天然是字符串，故 `routes.js:85` 的 `String()` 只是把两侧口径对齐，不引入新语义。实测非字符串真值（`123`／`{}`／`true`）一律 409 而非 500，也不误命中任何既有文档（§2.2 `A_NON_STRING_VIEWID` 三项均 `{"status":409,"error":"stale_view"}`）。收窄发生在 `:81` 判据之后，`null`/`undefined` 到不了 `String()`，故不存在 `"null"` 键。

**(c) 「不占配额」只用公开端点取证。** `snapshot-scope.test.js:112-114` 走真实 HTTP：建 7 份新文档后对原文档 `seek` 仍 200，反推被拒的两次 refresh 没有进 `documents`。未读 store 内部字段、未加测试专用导出——符合第 4 项（不为测试造公开面）。

**(d) 新 e2e 只走真实路径。** `blacklist.spec.js:132-143` 在浏览器网络层 `route.abort('failed')` 制造网络失败，第二次编辑 `route.continue()` 放行；判据是真实 `PUT` 计数与真实持久值（`:150-153`），未 stub 组件方法、未替换全局 `fetch`、未断言内部状态。HTTP 分支的「保存失败（HTTP 500）」由整改独立探针覆盖（`m2-fix-r10-probes.txt` `B_HTTP_BRANCH`），与本例互不替代。

**(e) 判据独立性。** `:150` 先轮询持久值再 `:152` 断言 `puts===2`：持久值只可能在第二次 PUT 落库后变成 `["foo","bar"]`，故轮询本身已隐含链保活，两处不构成互相依赖的循环论证。

### 7.2 观察项（均非阻断）

| 编号 | 内容 | 处置建议 |
|---|---|---|
| **M2R12-01** | 本轮首次全量 `node --test` 曾 exit 1，栈指向 `artifacts/B03/snapshots/m01-closed/tests/integration/identity/routes.test.js:240`；该路径不在收集集合（当次输出 `grep -c` = 0），单文件直跑 3 次 `9/9/0`，随后两次全量＋收尾全量均 `938/937/0/1`。不可复现，不属本轮 4 文件改动面。 | 不改本轮；B05 后续 M 的 gate 建议连跑两次取稳定值，若再现则按栈定位端口/时序竞争。 |
| **M2R12-02** | `src/server/waterfall/routes.js` mtime 变为 `08:20:29`（§4.1 自造红态还原所致），sha256 与开轮一致（`521493cb…2f2b`，5376 B），开/收尾指纹相同。 | 提示后续审核：候选漂移判据一律用 sha/指纹，mtime 不作为证据。 |
| **M2R12-03** | r11 四项观察仍挂账、本轮未动：M2R11-03 `GET /api/waterfall?viewId=` 无生产调用方；M2R11-04 `WaterfallCard.vue` 模板缺一个 `</div>`（`source`/`badge`/`CardActions` 被嵌进 `.post-image-v`，原件 L9865 中它们是 `.post-image-card` 的兄弟）；M2R11-05 `currentHead()`/`last` 命名；M2R11-06 02 版「版本回滚」判据被现行 409 语义取代。 | 均在 r12 判据范围外（§1 只判 01／02＋新引入＋回归）。建议 B05 收口前统一裁定；M2R11-04 属结构/视觉层，需回原件 L9865 核对后再改，不宜顺手改。 |
| **M2R12-04** | 配额反证依赖 `MAX_DOCUMENTS=8` 与 FIFO 淘汰顺序（`snapshot.js:14`、`:47`）；若上限调整，`snapshot-scope.test.js:110-114` 的「1＋7 压边界」需同步。 | 保持现状：常量为单一来源，测试通过公开行为反证，不导出常量（避免为测试造公开面）。上限变更时随该改动一并更新断言。 |
| **M2R12-05** | 本轮 4 文件之外零改动已核（`§1.3` 其余 396 文件 mtime 未变）；但 `dist/web/assets/index-PEDNBnhw.js`（359865 B @08:12:41）为整改重建产物，未纳入 20 KB 机检（构建产物不在 `src,tests`）。 | 无需处置；仅提示审核口径以 `src,tests` 为准，构建产物不作为候选。 |

## §8 结论

**判定：`PASS/0`。**

1. **M2R11-01 闭合。** `POST /api/waterfall/refresh` 缺 `viewId`（`{}`／`{strict:null}`）现返回 `409 stale_view` 且响应体无 `viewId`；被拒请求不消耗文档配额（两次拒绝后连续新建 7 份，原文档 `seek` 仍 200）；`viewId` 正确时仍 200、同一文档 id、`version+1`；非字符串真值统一 409。判据只在 `routes.js:81` 一处，`:85` 的 `String()` 与 store 键口径一致，`freeze` 的「缺省＝首建」语义未被污染，三元式空分支已删（`grep "viewId == null ? null : String"` exit 1）。
2. **M2R11-02 闭合。** `BlacklistModal.put` 的 `try/catch` 只包 `fetch`，网络失败给「保存失败（网络异常）」并 `return false`；第二次编辑照常发 `PUT`（`puts` 1→2）、持久值 `["touhou","hakurei"]` 与 2 个 chip 一致、无 pageerror；HTTP 分支文案与行为逐字节保留；`enqueue` 未改，链尾未加 `.catch`（无双实现）。
3. **红态可信。** 01 由我自造（临时还原 → `✖ 122 … 200 !== 409 at snapshot-scope.test.js:106:12`、`RED_EXIT=1` → 按原字节还原，`MATCH True SIZE 5376`，转绿，指纹回到 `4a85a04f…7903`）；02 依证据与机制判定可信（红态失败行 `:146:55` 与现行同一断言；旧 `put` 无 `catch`，网络失败时不存在任何设置 `message` 的代码路径；r11 独立测得 `puts` 停在 1）。
4. **新引入 0 阻断。** §7.1 五项逐条核过：注释只陈述既有事实、`String()` 收窄与 Map 键一致、配额断言只用公开端点、新 e2e 只走真实路径、判据互不循环。
5. **回归面未受影响。** r11 已闭合的六项实现链本轮零改动（`layout-model.js`／`WaterfallMasonry.vue`／`WaterfallPage.vue`／`snapshot.js`／`WaterfallCard.vue`；`BlacklistModal` 仅 `put` 一处）；`paging.spec.js:215/:274/:332`、`restart-strict.spec.js:14`、`layout-model.test.js` 全绿且断言未放宽；e2e 42→43 为纯增量。
6. **gate 全绿。** `node --test` 938/937/0/1（含一次不可复现瞬时失败的披露，M2R12-01）；waterfall e2e 43 passed（7 文件）；四条校验器 `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=863`；`CODE_COUNT=0`；开/收尾指纹同为 `FILE=400 BYTES=26496 SHA=4a85a04f…7903`。

**效力边界。** 本报告是**增量**一审 PASS，按 AGENTS.md §5「增量 PASS 后补一次全量，全量 PASS 才算收口」，**不构成 M2 收口**，也不构成功能已实现；M2 交付项登记与批次收口仍待全量审核。M2R12-01～05 为观察项，不阻断二审入口；若二审认为 M2R12-03 的 M2R11-04（模板缺 `</div>`）属本轮应一并处置的结构缺陷，请明确指示，我按新派单处理，不在本轮自行扩大范围。

**本轮证据。** `artifacts/B05/evidence/m2-first-review-r12-probes.txt`（两探针原始输出）、`probes/r12-a.mjs`、`probes/r12-b.mjs`（本轮自写、可重跑）、`m2-first-review-r12-red.txt`（自造红态与还原记录）、`m2-first-review-r12-{node,e2e,validators,size,fp}.txt`（gate 原文）。
