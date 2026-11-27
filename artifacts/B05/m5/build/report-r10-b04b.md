# B05 M5 整改 r10-b04b：重排旗标漏实际浏览模式

## 1. `strict` 的唯一持久来源

读三处后结论：**浏览视图的 `strict` 唯一持久来源是 `ui_pref.waterfall_strict`**，请求参数只是该偏好的传递面。

- `src/server/waterfall/prefs.js:8` 定义 `WATERFALL_STRICT = 'waterfall_strict'`，`prefs.js:37` 只校验「非空字符串」，不另存枚举。
- `src/web/waterfall/WaterfallPage.vue:186` 首屏先 `GET /api/ui-prefs/waterfall_strict`，`WaterfallPage.vue:189` 写入会话态，`WaterfallPage.vue:191` 才用 `viewQuery(this.wf.strict)` 拼 `strict` 去请求 `/api/waterfall`。
- `src/web/waterfall/WaterfallPage.vue:270` 切换模式先 `PUT /api/ui-prefs/waterfall_strict`，再 `refreshView`；`WaterfallPage.vue:311` 刷新体同样取 `this.wf.strict`。
- 服务端 `src/server/waterfall/routes.js:31`/`:61` 只把请求里的 `strict` 原样转给 `view.buildView`，不读偏好、不写偏好。

因此「视图当前模式」＝`prefs.get(WATERFALL_STRICT)` 的当前值；`view.js` 的显式传参是该值的转发，不是第二个来源。实测两者会不一致的唯一原因就是改前 `order.js:17` 的 `strict = null` 缺省把「未传」解释成「无筛选」，而 runner 正走这条缺省。

**选择第一条改法**：在 `src/server/waterfall/order.js` 把缺省语义改为读同一偏好，`runner` 不新增注入，`view.js` 显式传参保持不变。理由：偏好是唯一持久事实，把它下沉到唯一排序入口即消除「视图按偏好、判定按无筛选」的分叉；不新增第二条取数路径，也不改组合根。

## 2. 改法

`src/server/waterfall/order.js:20` 的 `strict` 缺省由 `null`（＝无筛选）改为回落到 `prefs.get(WATERFALL_STRICT)`；同一文件的 `order.js:8` 新增 `WATERFALL_STRICT` 到既有 `prefs.js` import 行。显式传入（`'strict'`／`'lenient'`／`null`）一律优先，只有「未传」才取当前浏览模式。`view.js:40` 的 `orderKeys({ ..., strict })` 与 `routes.js:31/:61` 的转发一行未改；`runner.reorderedBy` 的两次 `orderOf` 调用（`runner.js:73`、`runner.js:77`）仍不传 `strict`，改后自动与视图同源。判定仍只有 `reorderedBy` 一处，`orderChanged` 未动。

## 3. 红态（改实现前，`node --test tests/unit/similarity/689-reordered-strict.test.js`）

```
✖ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false (31.6079ms)
✔ 689 严格模式：可见序真变化 → reordered=true (24.9806ms)
ℹ tests 2
ℹ pass 1
ℹ fail 1

✖ failing tests:
test at tests\unit\similarity\689-reordered-strict.test.js:76:1
✖ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false (31.6079ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  true !== false
      at TestContext.<anonymous> (file:///D:/program%20files/tools/codeg-YDP/tests/unit/similarity/689-reordered-strict.test.js:86:10)
  actual: true
  expected: false
  operator: strictEqual
```

第一条 `actual: true / expected: false` 即缺陷本体：作品 1（已下载，严格模式隐藏）与作品 4 成簇，未筛选全序由 `[1,2,3,4]` 变为 `[1,4,2,3]`（隐藏序变了），严格模式可见序 `[2,3,4]` 前后完全相同，却报了重排。第二条（可见序真变化 → `true`）此时已绿，作为回归保护，防止「一律返回 false」的假修复。

用例构型（`tests/unit/similarity/689-reordered-strict.test.js`）：

- 四张卡：`1`（postedAt 100，`owned=1`，严格模式被隐藏）、`2/3/4`（postedAt 200/300/400，未下载）。严格模式可见序＝`[2,3,4]`。
- 第一条配对 `1–4` 为 match：簇含一张隐藏成员与一张可见成员，簇块定位时间取可见新图 400，落点仍使可见序为 `[2,3,4]`。
- 第二条配对 `2–4` 为 match：可见簇块整体前移，可见序变为 `[2,4,3]`。
- `orderOf` 注入的是真实 `createWaterfallOrder(...).orderKeys`，`prefs.get(WATERFALL_STRICT)` 返回 `'strict'`，即复现「视图按严格模式、runner 未传 strict」的分叉，不是手写投影。

五条序列的实测（`probe-order-r10-b04b.txt`，同构四卡、真实 `orderKeys`）：

```
null all [ 1, 2, 3, 4 ]
null cluster(1,4) [ 1, 4, 2, 3 ]
strict before [ 2, 3, 4 ]
strict cluster(1,4) [ 2, 3, 4 ]
strict cluster(2,4) [ 2, 4, 3 ]
```

第三、四行相等＝缺陷场景（可见序不变却报重排）；第三、五行不等＝必须报重排的场景。两行对照即「只有可见序变化才算重排」的完整判据。

## 4. 绿态

`node --test tests/unit/similarity/689-reordered-strict.test.js`（改实现后，原文见 `gate-689-r10-b04b.txt`）：

```
✔ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false (34.7538ms)
✔ 689 严格模式：可见序真变化 → reordered=true (23.8989ms)
✔ 689 orderKeys 缺省按浏览模式取数：严格模式排除已下载 (1.0127ms)
✔ 689 视图显式 strict 与 runner 缺省取数得到同一可见序 (0.9653ms)
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

前两条是缺陷用例（红→绿）；后两条是变异守护：`orderKeys` 不传 `strict` 时严格模式必须排除已下载，且与 `createWaterfallView({ strict: 'strict' })` 的可见序逐项相同——把两处「按浏览模式」钉成同一份输出，不是两次各自取数。

## 5. 变异红

把 `src/server/waterfall/order.js` 的缺省改回 `strict = null` 后，同一命令（原文 `mutation-red-r10-b04b.txt`）：

```
✖ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false (33.8834ms)
✔ 689 严格模式：可见序真变化 → reordered=true (22.9526ms)
✖ 689 orderKeys 缺省按浏览模式取数：严格模式排除已下载 (1.0608ms)
✖ 689 视图显式 strict 与 runner 缺省取数得到同一可见序 (1.0294ms)
ℹ tests 4
ℹ pass 1
ℹ fail 3

test at tests\unit\similarity\689-reordered-strict.test.js:77:1
✖ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false (33.8834ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  true !== false
      at tests/unit/similarity/689-reordered-strict.test.js:87:10
  actual: true
  expected: false

test at tests\unit\similarity\689-reordered-strict.test.js:107:1
✖ 689 orderKeys 缺省按浏览模式取数：严格模式排除已下载 (1.0608ms)
  actual: [ 1, 2 ]
  expected: [ 2 ]

test at tests\unit\similarity\689-reordered-strict.test.js:117:1
✖ 689 视图显式 strict 与 runner 缺省取数得到同一可见序 (1.0294ms)
  actual: [ 1, 2, 3, 4 ]
  expected: [ 2, 4 ]
```

三条独立红分别对应：缺陷本体（误报重排）、根因（隐藏卡进了可见序）、同源（视图与判定分叉）。第二条「可见序真变化 → `true`」保持绿，证明不是「一律返回 false」的假修复。还原后复跑 4/4 绿（§4）。全程未改 `runner.js`、`view.js`、`main.js`、`repository.js`、`wiring/similarity.js`。

## 6. `node --test` 末四行（全量）

```
ℹ pass 1181
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
```

原文 `gate-node-test-r10-b04b.txt`（`tests 1182 / suites 0 / todo 0`，`duration_ms 34391`）。四校验器本轮复跑：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1095`。

## 7. `rg -n "orderOf\(" src/server/similarity/runner.js` 逐处入参

```
73:    const beforeKeys = keysOf(orderOf({
77:    const afterKeys = keysOf(orderOf({
```

两处都只传 `{ artistIds, clustersOf }`，不传 `strict`——这正是缺陷触发面，也是本次不改 `runner.js` 的原因：一旦在 runner 里再读一次偏好或加一个 `strictOf` 注入，就出现第二个「当前浏览模式」取数点，与视图各取一份。缺省语义归一到 `order.js` 后，两处入参无需改动即与视图同源；`reorderedBy`（`runner.js:70-81`）仍是唯一判定点，`orderChanged`（`cluster.js`）未改，没有第二个排序入口。

## 8. 五项自证

1. **功能完整**：GM-320 原文「确实重排则提示检索完成且已重排，没有重排则只提示完成。不重复弹窗、不误报」——`689-reordered-strict.test.js` 两条用例分别钉住「隐藏序变化、可见序不变 → `reordered === false`」与「可见序真变化 → `true`」，事件载荷与 `similarity_round.reordered` 落库值同断言；红态、绿态、变异红三份实际输出均在 §3—§5。GM-319 的「整轮完成才统一重排」判定入口未改（`runner.js:70-81`），仅把它的取数面修正到与视图同一模式。本单不新增 seq，无 seq 覆盖缺口。
2. **模块化**：改动只有一个文件的一行签名与一处 import（`order.js`），依赖方向不变（`order.js` 早已 import `prefs.js`，未新增跨层依赖）。未新增 `extends`；未新增模块级可变状态（`orderKeys` 每次调用读 `prefs.get`，仍是纯投影，输入→输出）；未新增注入、未改组合根；无深引用。单一职责成立：移走「可见全序投影」这个问题，`orderKeys` 的全部输出一起失效，`prefs.get(WATERFALL_STRICT)` 只是它的输入之一，不是第二个问题。用例文件 5856 B、`order.js` 3004 B，均 < 20000 B。
3. **禁止补丁套补丁**：同一规则（「可见序由哪份 strict 决定」）仍只有 `orderKeys` 一处权威实现。没有新增旁路、没有在 `runner` 里补一次 `strict` 判断、没有兼容层，也没有「先按 null 算再修正」的后置修缮。第 3 项特别说明：判定仍只有一处——`runner.js:70-81` 的 `reorderedBy` 调 `orderChanged(beforeKeys, afterKeys)`，本次未动该函数、未新增第二个排序或比较入口；改的只是它下游 `orderKeys` 的缺省输入。
4. **禁止给不存在的东西加判定**：没有新增公开面、没有新增导出、没有为「以后可能传 strict」预留参数或回退分支。`strict` 缺省值不是新判定，而是把既有「未传即无筛选」的默认值换成既有偏好的当前值——偏好的读取面（`prefs.get`）与常量（`WATERFALL_STRICT`）本就在同一模块内已被使用（黑名单走同一 `prefs.get`）。没有对上层已保证的不变量重复校验：`orderKeys` 不校验 `strict` 取值，`downloadFilterOf` 仍只认 `'strict'`/`'lenient'`，其余按无筛选处理，一行未改。
5. **必须留下良好的修改空间**：「当前浏览模式」这一事实仍只有一处表示（`ui_pref.waterfall_strict`），视图与完成判定都从它取数，没有在 runner 或 wiring 里复制一份。后续要改模式语义（例如新增第三种模式），改 `prefs.js` 的取值与 `filter.js` 的谓词映射两处即可，`runner`、`view`、`wiring` 无需再动；一个小改动不再牵涉四处传参。

## 9. 未改动与越界说明

- 未改：`src/server/similarity/runner.js`、`src/server/wiring/similarity.js`、`src/server/main.js`、`src/server/waterfall/view.js`、`src/server/waterfall/snapshot.js`、`src/server/waterfall/repository.js`、`src/web/*`。
- 实际写入仅三件：`src/server/waterfall/order.js`、`tests/unit/similarity/689-reordered-strict.test.js`、本报告（另附两份 gate 原文）。
- 全仓 size 机检本轮 `CODE_COUNT=1`，超限件是 `src/web/waterfall/WaterfallPage.vue`（20436 B，未跟踪，mtime 08:32:50，属并行单在改，`report-r10-b03.md:189`、`report-r10-b03b.md:179` 已登记）。本单三件均远低于 20000 B；不越界改他人文件补这一刀。

## 10. 非阻断观察（不在本单范围，供二审登记）

- **显式传 `null` 仍等于「无筛选」**：`orderKeys({ strict: null })` 不走缺省，因此 `GET /api/waterfall` 不带 `strict` 时视图仍为未筛选，而完成判定按偏好取数。真实客户端不会出现该组合——`WaterfallPage.vue:191` 首屏与 `:311` 刷新体在偏好非空时必然带上 `strict`；只有直连 API 或测试才会省略。若要彻底消除这一残余，须让 `view.js` 的 `buildView` 在 `strict == null` 时也回落到同一偏好，但 `view.js` 不在本单可写范围，故只登记不改。
- **本单不新增 seq、不改记账**：修复落在既有 seq 689 的完成判定面（GM-319/320），未新增用例前缀或规则归属，`fill.json`／勾选表口径不变；B05 M5 记账回填仍按「随施工报告同轮核」执行。
