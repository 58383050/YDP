# B05 施工 M2 · 整改 r11（闭合二审全量 r8 的四项阻断）

对象：`artifacts/B05/m2-second-review-r8.md`（`FAIL/4`＝M2S8-01…04）。基线候选：`FILE=400 BYTES=26496 SHA=4a85a04f…7903`。
改动面 9 件（`find src tests -newermt "2026-11-16 09:00"`）：`src/server/waterfall/{routes,view,snapshot,prefs,repository}.js`、`src/web/waterfall/WaterfallCard.vue`、`tests/integration/waterfall/{snapshot-scope,view}.test.js`、`tests/e2e/waterfall/rotate-download.spec.js`。未新建文件。

## §1 四条逐条

### 1.1 M2S8-01 · `GET /api/waterfall?viewId=` 重建分支零生产消费者（第 4 项）

- **位置**：`routes.js:46-53`（GET 处理器）、`view.js:43-53`（共用编排）。
- **修法**：GET 收回重建语义——处理器不再读 `query.get('viewId')`，`view.buildView` 只收到 `strict`／`anchorWorkId`（缺省 `viewId = null` ⇒ 新建文档，`routes.js:49-53`）；随之为 GET 重建保留的 `if (!result) fail(409,'stale_view')` 分支一并删除（该分支只在「给了身份但查不到」时才可达）。头注释 `routes.js:2` 由「带 viewId＝该文档重建」改为「只新建浏览文档」。`POST /refresh` 的必填判据（`routes.js:76`，r10 加）与 `snapshot.freeze` 一字未动。
- **为何不是补丁套补丁（第 3 项）**：职责切成两条唯一路径——GET＝新建文档，POST `/refresh`＝按身份刷新；两者仍走同一个 `freeze`，`snapshot.js` 只保留「`viewId == null` ⇒ 新建」这一份判定。没有新增第三条路由、没有在 web 侧为保住端点造调用。
- **是否新增公开面（第 4 项）**：只做减法。GET 少一个入参、少一个失败分支；`verify-readers` 的零读者键从 863 降到 861（删掉的两个公开面见 1.3）。
- **用例**：`tests/integration/waterfall/snapshot-scope.test.js:95-97`（ghost 只测 refresh）与 `:113-117`（GET 带已有身份 ⇒ 新 id、version 1）。「旧版本 seek 409」（`:93-94`）与「refresh 缺身份 409 且不占配额」（`:99-112`）两条原样保留，未放宽。
- **实跑**：`GET_FIRST=wf-1/v1` → `GET_WITH_VIEWID={asked:wf-1, status:200, viewId:wf-2, version:1}`（旧行为是同 id、version 2）；正对照 `REFRESH_WITH_VIEWID={status:200, viewId:wf-1, version:2}`。

### 1.2 M2S8-02 · 服务端受控 JSON 读面保留不可达回空（第 4 项）

- **位置一**：`prefs.js:94-100`（`parseBlacklistPref`）。
- **位置二**：`repository.js:58-61`（`cardOf` 的 tags 解析）。
- **修法**：
  - `parseBlacklistPref`：`stored == null` → `[]`（缺失值＝空名单，唯一保留语义），其余直接 `JSON.parse(stored)`。删除 `try/catch 回空`、`Array.isArray` 回空与 `String` 二次转换。`stored === ''` 也删：写面 `validatePrefValue` 的字符串分支产出 `JSON.stringify(importBlacklist(text))`，空文本落库是 `'[]'`（r8 `PREF_WRITE_CONTRACT` 实测 `{"input":"","stored":"[]"}`），`''` 是受控写面不可能产生的值。
  - `repository.cardOf`：删 `try/catch`，改 `const tags = meta?.tags_json ? JSON.parse(meta.tags_json) : []`；缺失（无标签记录/null）＝空集，已有值必为 `JSON.stringify` 产物（`work_meta` 唯一写者 `platform/works/metadata.js:24、:29-32`）。
- **为何不是补丁套补丁（第 3 项）**：规范化仍只在写面一处（`validatePrefValue`／`metadata.js`），读面回到「读上游保证的值」；没有把 catch 改成「返回 null 再判」，没有为历史库加迁移/兼容分支。
- **是否新增公开面（第 4 项）**：无。删的正是「为上游不可能产出的坏值准备的成功态」。
- **用例**：探针 p2（`evidence/probes/m2r8-probes.mjs`）直接驱动公开面：`parseBlacklistPref('[bad-json')` 抛 `SyntaxError`、`parseBlacklistPref(null/undefined)===[]`；真库把一行 `tags_json` 改成 `[bad-json` 后 `GET /api/waterfall` 返回 500 并把解析错误如实带出（不再静默成「无标签」成功载荷）。既有正向契约仍绿：`PREF_WRITE_CONTRACT`（空文本→`[]`、`not-json`→`["not-json"]`、`[bad-json`→`["[bad-json"]`、数组→JSON、非法类型 400）与 `TAG_WRITER_CONTRACT` 由 `node --test` 中的 blacklist/routes/view 用例覆盖。
- **实跑**：`PARSE_BLACKLIST_BAD_JSON={"threw":"SyntaxError"}`、`TAGS_BAD_JSON_READ={"status":500,...}`（修复前：`{"returned":[]}`）。

### 1.3 M2S8-03 · 测试专用最近快照链维持第二份状态（第 4、5 项）

- **位置**：`snapshot.js:18-19`（`last`）、`:57-60`、`:90-94`（`currentSnapshot`）、`view.js:66-78`（`currentHead`）、`view.test.js:171/178`。
- **修法**：删 `last` 变量、它的唯一写入点、`currentSnapshot()` 及其导出；`view.js` 删 `currentHead()` 及其导出（返回值只剩 `buildView/seekPage/locateRevealTarget`）。「原子切换点」的注释移到 `documents.set` 同一行（事实仍在、不再有第二份指针）。测试改为经公开面取证：刷新失败后 `seekPage({viewId: v2.viewId, version: v2.version, page:1})` 仍 `ok` 且成员与刷新前 `v2.items` 逐条相同（`view.test.js:169-179`）。
- **为何不是补丁套补丁（第 3 项/第 5 项）**：`Map` 的插入顺序本就表示「最近建立/刷新」（`freeze` 每次 delete+set 重排），`last` 是同一事实的第二份表示，删除而非改名；失败保留旧快照的语义由既有 `seek` 取证，未新增测试专用导出。
- **是否新增公开面（第 4 项）**：只做减法；`verify-readers keys=861`（863−2＝`currentHead`、`currentSnapshot`）。
- **用例**：`tests/integration/waterfall/view.test.js:170-179`（改写既有「115 冻结与刷新替换」末段，断言更强：原来只比版本/页数字段，现在比成员序列）。
- **实跑**：`ACCESSOR_READS=[]`（修复前 8 处：`snapshot.js:19/90/94`、`view.js:66/67/78`、`view.test.js:171/178`）；`node --test` 全绿。

### 1.4 M2S8-04 · 真实旋转把覆盖层一起旋转并裁掉来源信息（第 1 项）

- **位置**：`WaterfallCard.vue:7-15`（模板边界）、`:34-39`（`coverStyle` transform）、`:56` 卡片 `overflow:hidden`。
- **修法**：在封面本体后补上缺失的 `</div>`（`WaterfallCard.vue:11`），来源位／状态角标／动作条成为 `.posts-image-card` 的直接子节点（与冻结原件 L9865 同构）；`transform` 仍只由 `coverStyle` 施加在 `.post-image-v` 上，覆盖层不再位于旋转子树。头注释补两句层级事实（`WaterfallCard.vue:6-7`）。**未**用反向 `transform: none`、**未**用绝对定位数值补偿。
- **为何不是补丁套补丁（第 3 项）**：修的是容器边界本身（缺闭合标签导致的嵌套错误），不是叠加视觉抵消；旋转角度唯一事实仍是 `WW/PVM:rotationState`。
- **是否新增公开面（第 4 项）**：无。模板层级与注释，无新组件/新 props/新事件。
- **用例**：`tests/e2e/waterfall/rotate-download.spec.js:106`「32 旋转后来源信息与动作条仍可见（覆盖层不随封面旋转）」——真实点击旋转按钮后断言：卡片子节点顺序＝`['post-image-v','posts-image-type','posts-image-wh','posts-image-actions']`、封面子节点数 0、封面 `transform=matrix(0,1,-1,0,0,0)`、来源与动作条的可见面积与旋转前逐值相等。**顺带收紧** O8-02 的弱锚点：`anchorBefore/After` 由 `(await fetch(...)).json().value`（Promise 上取 `.value` ⇒ 恒 undefined）改为 `(await (await fetch(...)).json()).value`（`:32`／`:38`），既有断言一条未删。
- **实跑**：修前 `ROTATE_OVERLAY_AFTER={cardChildren:["post-image-v"], coverChildren:3, source:0, actions:8892}`；修后 `{cardChildren:[post-image-v, posts-image-type, posts-image-wh, posts-image-actions], coverChildren:0, transform:matrix(0,1,-1,0,0,0), source:877.94, actions:11856}`（与旋转前逐值相同）。新用例红态：`expect(before.children).toEqual(...)` 收到 `["post-image-v"]`（`evidence/m2-fix-r11-red.txt`）；绿态 4 passed。截图落在 `artifacts/B03/screenshots/rotate-download/04-32-旋转后来源信息与动作条仍可见（覆盖层不随封面旋转）.png`（供人眼复核；本环境的判定依据是 DOM 实测面积与同层断言，未把截图当作唯一证据）。

## §2 反证前后对照

四条共用一条可重跑探针（`node artifacts/B05/evidence/probes/m2r8-probes.mjs`），修前/修后同脚本、同断言。

修前（`evidence/m2-fix-r11-red.txt`，`M2R8_PROBES: FAIL 0/4`）：

```text
GET_WITH_VIEWID={"asked":"wf-1-1700000000000","status":200,"viewId":"wf-1-1700000000000","version":2}
PARSE_BLACKLIST_BAD_JSON={"returned":[]}
ACCESSOR_READS=["src/server/waterfall/snapshot.js:19","...:90","...:94","src/server/waterfall/view.js:66","...:67","...:78","tests/integration/waterfall/view.test.js:171","...:178"]
ROTATE_OVERLAY_AFTER={"cardChildren":["post-image-v"],"coverChildren":3,"transform":"matrix(0, 1, -1, 0, 0, 0)","source":0,"actions":8892}
```

修后（`evidence/m2-fix-r11-probes.txt`，`M2R8_PROBES: PASS 4/4`）：

```text
GET_WITH_VIEWID={"asked":"wf-1-1700000000000","status":200,"viewId":"wf-2-1700000000000","version":1}
REFRESH_WITH_VIEWID={"status":200,"viewId":"wf-1-1700000000000","version":2}
PARSE_BLACKLIST_BAD_JSON={"threw":"SyntaxError"}
PARSE_BLACKLIST_MISSING={"null":[],"empty":[]}
TAGS_BAD_JSON_READ={"status":500,"body":"{\"error\":\"Unexpected token 'b', \\\"[bad-json\\\" is not valid JSON\"}"}
ACCESSOR_READS=[]
ROTATE_OVERLAY_BEFORE={"cardChildren":["post-image-v","posts-image-type","posts-image-wh","posts-image-actions"],"coverChildren":0,"transform":"none","source":877.94,"actions":11856}
ROTATE_OVERLAY_AFTER={"cardChildren":["post-image-v","posts-image-type","posts-image-wh","posts-image-actions"],"coverChildren":0,"transform":"matrix(0, 1, -1, 0, 0, 0)","source":877.94,"actions":11856}
```

新 e2e 用例的红态（临时去掉封面闭合标签 → 重建 → 跑 → 还原 → 重建，`D:/tmp/b05-fix11pw-red`）：

```text
    - Expected  - 3
    + Received  + 0
      Array [ "post-image-v", -"posts-image-type", -"posts-image-wh", -"posts-image-actions" ]
      130 |   expect(before.children).toEqual([...]);
  1 failed  [chromium] › rotate-download.spec.js:106:1 › 32 旋转后来源信息与动作条仍可见
```

红态造法只临时改了这一处模板（备份 → 还原后重建产物 hash 回到 `index-mNRxUe5O.js`）。红态截图存 `artifacts/B05/evidence/m2-fix-r11-rotate-red.png`（未混入 `artifacts/B03/screenshots/` 的现行基线）。

## §3 gate 原文

`evidence/m2-fix-r11-gate.txt`：

```text
== 1) node --test ==
ℹ tests 938
ℹ suites 0
ℹ pass 937
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 14882.8651

== 2) playwright tests/e2e/waterfall ==
  ok 43 [chromium] › tests\e2e\waterfall\paging.spec.js:274:1 › 118/119 已销毁首屏实例的迟到响应不回写共享视图，加载更多仍可用 (1.6s)
  ok 44 [chromium] › tests\e2e\waterfall\paging.spec.js:332:1 › 118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期 (1.6s)

  44 passed (22.0s)

== 3) four validators ==
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=861
```

体积（`evidence/m2-fix-r11-size.txt`）：`ALL_COUNT=2`、`CODE_COUNT=0`（两件 `.json` 数据文件，266981／388749 B）。
`dist/web/assets/index-mNRxUe5O.js`（359863 B @09:37:55）晚于全部改动源（最晚 `WaterfallCard.vue` @09:37:40）⇒ 上述 e2e 跑的是修后包。e2e 43→44（新增 1 例）。

## §4 指纹与逐文件字节账

```text
FILE=400 BYTES=26496
SHA=7545990fe4da4245bbb28deedf0710bc8d6b9c3b42e6b24e3de8edd17bbab6d5
```

- **文件数 400 → 400**：无新建文件（四条都落在既有文件/既有用例内）。
- **清单字节 26496 → 26496**：指纹口径是 manifest 文本长度；九件改动文件长度均仍为 4 位，行宽不变（同 r10 口径说明）。
- **内容字节逐件**（前值取本轮开工前 `wc -c`）：

| 文件 | 前 | 后 | Δ | 来源 |
|---|---:|---:|---:|---|
| `src/server/waterfall/prefs.js` | 5373 | 5419 | +46 | 回空三删、注释改写 |
| `src/server/waterfall/repository.js` | 5217 | 5315 | +98 | 删 try/catch，补两行权威说明 |
| `src/server/waterfall/routes.js` | 5376 | 5040 | −336 | GET 处理器收缩为表达式体、删失败分支与 viewId 入参 |
| `src/server/waterfall/snapshot.js` | 5440 | 5269 | −171 | 删 `last`／`currentSnapshot` 及其注释 |
| `src/server/waterfall/view.js` | 4231 | 3872 | −359 | 删 `currentHead`、注释收窄 |
| `src/web/waterfall/WaterfallCard.vue` | 3612 | 3868 | +256 | 补闭合 `</div>`、层级注释 |
| `tests/e2e/waterfall/rotate-download.spec.js` | 5914 | 7963 | +2049 | 新增 1 例 ＋ 锚点 await 收紧 |
| `tests/integration/waterfall/snapshot-scope.test.js` | 6814 | 6981 | +167 | ghost 只留 refresh、新增 GET 忽略 viewId |
| `tests/integration/waterfall/view.test.js` | 19568 | 19732 | +164 | 断言改走 seek |

合计 +1914 B。`view.test.js` 19732 B（上限 20000）——仍在限内，余量 268 B；本轮未压缩、未拆，若 M3 再加用例须先按用例族拆分。

## §5 五项自证

1. **功能完整**：四条各有「代码位置＋可运行断言」——01 `routes.js:49-53` ＋ `snapshot-scope.test.js:113-117`；02 `prefs.js:97-100`／`repository.js:58-61` ＋ 探针 p2；03 `snapshot.js:18/57`／`view.js:66` ＋ `view.test.js:170-179`；04 `WaterfallCard.vue:10-15` ＋ `rotate-download.spec.js:106`。seq 32 的来源可见性有旋转后实测（877.94→877.94，动作条 11856→11856）与同层断言；已交付 seq 未丢——25 行落点中 01/02/03 属结构面、04 回填 seq 32 的 out，其余行未触碰，`SCHEDULE`／`BATCH-TABLE` 仍 PASS。
2. **模块化**：改动全落在 `routes`／`view`／`snapshot`／`prefs`／`repository`／`WaterfallCard` 既有职责内；`snapshot.js`、`waterfall-model.js`、`layout-model.js` 仍可脱离 UI 直接 `node --test`；`CODE_COUNT=0`，最大代码文件 19732 B。
3. **禁止补丁套补丁**：GET/POST 切成「新建／刷新」两条唯一路径，`freeze` 单一判定；不可达回空**删**而非改名；第二快照指针**删**而非迁就（`Map` 顺序＝唯一事实）；覆盖层**移出**旋转子树而非反向抵消。没有覆写、旁路、兼容层或后置迁移。
4. **禁止给不存在的东西加判定**：删的都是不可达分支与零读者面（`currentHead`／`currentSnapshot`／GET 的 viewId 分支／两处坏值回空）；新增的只有测试断言与注释，没有新校验；r10 已加的「POST 必须带 viewId」未重复加。
5. **修改空间**：「刷新属某文档」只在 `routes.js:76` 一处表示；「标签/名单只由写面规范化」在读面已无第二份实现；「旋转只作用于图片本体」只由 `WaterfallCard` 模板的容器边界表达。后续改语义各只需动一处。

## §6 未闭合项

无。r8 的四项全部闭合；O8-01（单一表示测试盲区）、O8-03（深色 fixme）未在本轮范围，按 r8 结论留 M3/M4。已知环境噪声（`node --test` 偶发首跑扫描到 `artifacts/B03/snapshots/`）本轮未复现，未改任何配置。

## §7 纪律

未改方案文档、`ledger/`、`fill.json`、`rule-table.md`、`m2-report.md`、`m2-seq-table.md`、既有审核报告、`sources/frozen/`、`playwright.config.js`、20 KB 阈值；未 `git commit`／`checkout`／`stash`；未改既有用例的断言（`rotate-download.spec.js` 只加断言与修正 await）。

EXEC_M2_FIX11: PASS 4/4
