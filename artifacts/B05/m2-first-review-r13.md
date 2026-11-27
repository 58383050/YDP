FIRST_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 一审增量 r13

判整改 r11（`artifacts/B05/m2-fix-r11.md`）对二审全量 r8 四项阻断（M2S8-01…04）的闭合。基线＝本会话 `artifacts/B05/m2-first-review-r12.md`（`PASS/0`）。候选＝`FILE=400 BYTES=26496 SHA=7545990fe4da4245bbb28deedf0710bc8d6b9c3b42e6b24e3de8edd17bbab6d5`（开审、收尾各取一次，一致）。

本轮只判四条阻断＋新引入＋回归，不重判 r11/r12 已 PASS 项；增量 PASS 不构成 M2 收口。

## §1 增量资格与指纹

### 1.1 增量资格

- 上一轮（r12）判 `PASS/0`，基线无阻断遗留；本轮对象是 r8 全量 `FAIL/4` 与整改 r11 的九件改动。
- 四条阻断各有 r8 原文反证与整改自述，均可独立重跑：01 走真服务 HTTP，02 走真库＋真 PUT，03 走模块导出面，04 走真 Chrome 真点击。
- 候选指纹与主控给定值逐字相同（见 1.2），不存在候选漂移。

### 1.2 指纹（开审 / 收尾）

```text
开审（09:4x）: FILE=400 BYTES=26496 SHA=7545990fe4da4245bbb28deedf0710bc8d6b9c3b42e6b24e3de8edd17bbab6d5
收尾（10:0x）: FILE=400 BYTES=26496 SHA=7545990fe4da4245bbb28deedf0710bc8d6b9c3b42e6b24e3de8edd17bbab6d5
```

`BYTES=26496` 为清单文本长度（每行 sha16＋8 位宽＋路径），本轮九件改动前后字节数仍全为 4 位，行宽不变，故与文件数 `400` 一起构成同一口径。

### 1.3 改动面（自报 9 件 vs 实际 9 件）

`find src tests -type f -newermt "2026-11-16 09:00"` 恰好九条，与整改自报逐件一致；无新建文件（400→400）：

| 文件 | 字节 | mtime | Δ（整改自报） |
|---|---:|---|---:|
| `src/server/waterfall/routes.js` | 5040 | 09:35:11 | −336 |
| `src/server/waterfall/view.js` | 3872 | 09:35:15 | −359 |
| `src/server/waterfall/snapshot.js` | 5269 | 09:35:22 | −171 |
| `src/server/waterfall/prefs.js` | 5419 | 09:35:27 | +46 |
| `src/server/waterfall/repository.js` | 5315 | 09:35:27 | +98 |
| `tests/integration/waterfall/snapshot-scope.test.js` | 6981 | 09:35:56 | +167 |
| `tests/integration/waterfall/view.test.js` | 19732 | 09:35:56 | +164 |
| `tests/e2e/waterfall/rotate-download.spec.js` | 7963 | 09:36:57 | +2049 |
| `src/web/waterfall/WaterfallCard.vue` | 3868 | 09:37:40 | +256 |

其余 391 个 `src,tests` 文件 mtime 均早于 09:00。构建产物 `dist/web/assets/index-mNRxUe5O.js`（359863 B @09:37:55）晚于最后一件源码（09:37:40），本轮 e2e 读的是修后包。

**写入披露**：按派单 §3 跑 e2e 时，`tests/e2e/fixtures/proof.js` 的截图钩子重写了 `artifacts/B03/screenshots/` 下 43 张 PNG（`find … -newermt "2026-11-16 09:50" | wc -l` = 43）。这是 gate 命令的既有副作用，不是人工改动；除此之外本轮只新增本报告与 `evidence/m2-first-review-r13-*`。

## §2 四条逐条

### 2.1 M2S8-01 · GET 带 `viewId` 重建分支（第 4 项）

**r8 反证原文**（`m2-second-review-r8.md` §8 M2S8-01）：

```text
UNUSED_GET_REBUILD={"status":200,"sameId":true,"before":1,"after":2,"oldSeek":409}
```

**本轮实跑**（`D:/tmp/r13-a.mjs` p1，真服务＋真 HTTP，3 张已发布）：

```text
P1_GET_FIRST={"status":200,"viewId":"wf-1-1700000000000","version":1,"items":3}
P1_GET_WITH_ID={"asked":"wf-1-1700000000000","status":200,"viewId":"wf-2-1700000000000","version":1,"sameId":false}
P1_REFRESH_WITH_ID={"status":200,"viewId":"wf-1-1700000000000","version":2,"sameId":true}
P1_OLD_SEEK={"status":409,"error":"stale_view"}
P1_NEW_DOC_SEEK={"status":200,"viewId":"wf-2-1700000000000","version":1}
```

- 旧行为（r8）：同 id、version 1→2、旧 seek 409 —— 说明当时 GET 真能挂回旧文档。
- 现行为：带旧 id 的 GET 得到**新**文档 `wf-2`、`version=1`，`sameId=false`；正对照 `POST /refresh` 仍同 id、`version=2`；旧版本 seek 仍 409；新建文档可正常 seek。

**代码面**

```text
routes.js:46      method: 'GET',
routes.js:47      path: '/api/waterfall',
routes.js:48      handler: ({ query }) =>
routes.js:49        view.buildView({
routes.js:50          strict: query.get('strict'),
routes.js:51          anchorWorkId: query.get('anchorWorkId') == null ? null : Number(query.get('anchorWorkId')),
routes.js:52        }),
```

`grep -n "viewId" src/server/waterfall/routes.js` 只剩 `/page`（`:58/:61/:64`）与 `/refresh`（`:76/:80`）——GET 入参已无 `viewId`，也没有任何失败分支（表达式体，无 `fail`）。

- **`if (!result) fail(409)` 已删且不可达**：GET 不传 `viewId` ⇒ `view.js:48` 取默认 `viewId = null` ⇒ `snapshot.js:40` `existing = null`、`:41` 的 `viewId != null && !existing` 不成立 ⇒ `freeze` 必返回 `head`，不可能返回 `null`。`view.js:52` 的 `result && {...}` 保留是给 POST 用的（POST 仍可能拿到 `null`），不是给 GET 的残留分支。
- **`buildView` 的 `viewId` 只由 POST 传**：`grep -rn "buildView(" src tests` 的 src 命中只有 `routes.js:49`（GET，无 `viewId`）与 `:77`（POST，带 `viewId`）；其余为测试直调。`snapshot.js` 的 `viewId == null` 判定仍只有 `:40-41` 一处（`seek` 的 `:66` 是读侧查找，不是「新建/替换」判定）。
- **`freeze` 的 GET 语义未改**：与 r12 §2.3 引用的原文逐字相同（当时在 `:41/:42`，本轮因删除 `last` 行整体上移一行到 `:40/:41`），只删了测试专用访问器，未动「缺省＝新建」这条唯一判定。

**用例改法（是否放宽）**：`snapshot-scope.test.js:93-94` 旧版本 409、`:96-97` ghost refresh 409、`:101-107` refresh 缺 `viewId` 409 且不带视图身份，三条原样保留；`:113-117` 新增「GET 带已有身份 ⇒ 新 id、version 1」。原 `:96-97` 的 ghost **GET** 409 断言被删除——这是语义变更的必然结果（GET 现在对任何输入都新建，断言 409 会与新契约冲突），不是放宽：被删断言所守的「不静默新建」义务现在只存在于唯一带身份的入口 POST，且由 `:96-97`／`:101-107` 两条继续覆盖。

**判：闭合。**

### 2.2 M2S8-02 · 服务端受控 JSON 读面不可达回空（第 4 项）

**r8 反证原文**：

```text
DEAD_SERVER_FALLBACK={"badJson":[],"nonArray":[],"nonStringItems":["1"]}
TAG_WRITER_CONTRACT={"examples":[{"tags":["touhou"],"stored":"[\"touhou\"]","actual":["touhou"]},{"tags":[],"stored":"[]","actual":[]},{"tags":["[bad-json"],"stored":"[\"[bad-json\"]","actual":["[bad-json"]}],"writerUsesJSONstringify":true,"readerBadJsonFallback":true}
```

**本轮实跑**（`r13-a.mjs` p2，真 PUT 入口＋真库）：

```text
P2_PUT_STRING_BADJSON={"status":200,"stored":"[\"[bad-json\"]"}
P2_PUT_ARRAY_BADJSON={"status":200,"stored":"[\"touhou\",\"[bad-json\"]"}
P2_PARSE_BAD_JSON={"threw":"SyntaxError","missingNull":[],"missingUndefined":[]}
P2_TAGS_FROM_WRITER={"status":200,"items":4,"workIds":[1,2,3,4],"tags":["[bad-json","touhou"]}
P2_TAGS_BAD_DB={"status":500,"body":{"error":"Unexpected token 'b', \"[bad-json\" is not valid JSON"}}
```

- 合法写入→读取往返成立，含形似坏 JSON 的字符串标签 `[bad-json`（写面把它变成 JSON 字符串元素 `"[\"[bad-json\"]"`），读回来仍是该字符串。
- `parseBlacklistPref('[bad-json')` 抛 `SyntaxError`（旧行为：静默 `[]`）；缺失值 `null/undefined` 仍 `[]`。
- 真库写入坏 `tags_json` 后，`GET /api/waterfall` 如实 500 并把解析错误带出（旧行为：静默成「无标签」成功载荷）。

**代码面**

```text
prefs.js:97   export function parseBlacklistPref(stored) {
prefs.js:98     if (stored == null) return [];
prefs.js:99     return JSON.parse(stored);
prefs.js:100  }

repository.js:61  const tags = meta?.tags_json ? JSON.parse(meta.tags_json) : [];
```

`grep -n "catch\|Array.isArray\|typeof.*string" src/server/waterfall/prefs.js src/server/waterfall/repository.js`：`Array.isArray`／`typeof` 仅出现在**写面** `validatePrefValue`（`:39/:49/:50/:56/:60/:66`），读面零 `catch`、零类型修补。`repository.js` 只剩「无记录/null ⇒ 空集」这一条缺失语义，`''` 不可能由写面产出（写面是 `JSON.stringify`）。

**写面唯一**：`PUT /api/ui-prefs/:key`（`crawl/task-routes.js:53-66`）→ `validatePrefValue`（`prefs.js:34-75`）→ `prefs.set`；`work_meta` 全仓唯一写点 `platform/works/metadata.js:29`（`INSERT … ON CONFLICT DO UPDATE`），`grep` 无第二处 `INSERT INTO work_meta`／`UPDATE work_meta`。

**判：闭合。** 坏值 500 属运维面（手工改库/外部写者）而非读面兜底缺失——按 r8 最小修法边界「不要新增数据迁移、修复器、第二验证层」，读面如实失败是正确终态。

### 2.3 M2S8-03 · 测试专用最近快照链（第 4、5 项）

**r8 反证原文**（`ACCESSOR_READS` 八处、`TEST_ONLY_HEAD_CHAIN`）：

```text
ACCESSOR_READS=["src/server/waterfall/snapshot.js:19","...:90","...:94","src/server/waterfall/view.js:66","...:67","...:78","tests/integration/waterfall/view.test.js:171","...:178"]
TEST_ONLY_HEAD_CHAIN：两文档同时存活时该链只读全局最后一个（A 仍合法但 currentHead 转向 B）
```

**本轮实跑**（`r13-a.mjs` p3）：

```text
P3_STORE_KEYS=["freeze","seek","anchorByCurrent"]
P3_VIEW_KEYS=["buildView","seekPage","locateRevealTarget"]
P3_TYPEOF={"currentSnapshot":"undefined","currentHead":"undefined"}
P3_FREEZE_V1={"viewId":"wf-1-1700000000000","version":1,"items":2}
P3_SEEK_AFTER_REFRESH={"ok":true,"workIds":[1,2,3]}
```

`grep -rn "currentHead\|currentSnapshot" src tests` → 无命中（exit 1）。`last` 变量在 `snapshot.js` 内已不存在（文件内 `last` 零命中；全仓同名局部变量只出现在 `port-observer-*`／`identity/repository.js`／`SourceManagerModal.vue` 等无关模块）。

**断言强度（view.test.js:170-179）**

```text
170  // 刷新失败保留旧快照（G122）：装配抛错时不切换——旧版本仍 seek 回原成员
175  assert.throws(() => env.view.buildView({ viewId: v2.viewId }), /boom/);
177  const kept = env.view.seekPage({ viewId: v2.viewId, version: v2.version, page: 1 });
178  assert.equal(kept.ok, true);
179  assert.deepEqual(kept.items.map((c) => c.workId), v2.items.map((c) => c.workId)); // 版本与内容原样
```

不是「有响应就算过」：既要求 `ok === true`，又要求刷新后快照的**成员序列**与刷新前 `v2.items` 逐条相同；同时 `assert.throws(/boom/)` 保留「装配抛错必须抛出、不得吞掉」这一半。旧写法读全局最近头，新写法读文档身份（`v2.viewId/version`）——比原来更强，不是等价放宽。

**verify-readers 口径核对**：`tools/verify-readers.mjs` 的 `keys` ＝ `produced.length`，即**产出键路径条数**（每个 return 对象字面量的每个属性一条，`:279`、`:316`）。本席复制该工具到 `D:/tmp/keys-dump.mjs`（只改 ROOT 与 `@babel/parser` 的解析路径，规则一字未动）转储：

```text
产出键路径 861 条 / 唯一属性名 519 个
判定：ZERO_READER 0 / TEST_ONLY 88 / 通过 773
KEY src/server/waterfall/snapshot.js:88 createSnapshotStore.freeze
KEY src/server/waterfall/snapshot.js:88 createSnapshotStore.seek
KEY src/server/waterfall/snapshot.js:88 createSnapshotStore.anchorByCurrent
KEY src/server/waterfall/view.js:66 createWaterfallView.buildView
KEY src/server/waterfall/view.js:66 createWaterfallView.seekPage
KEY src/server/waterfall/view.js:66 createWaterfallView.locateRevealTarget
DUMP_TOTAL=861
DUMP_HAS_CURRENTHEAD=false
DUMP_HAS_CURRENTSNAPSHOT=false
```

863→861 的差正好等于 `createSnapshotStore.currentSnapshot` 与 `createWaterfallView.currentHead` 两条 return 键：本轮九件改动里其余三件（`routes`／`prefs`／`repository`）的导出面未变（`routes.js`／`prefs.js`／`repository.js` 的导出面原样：`createWaterfallRoutes`、键常量与 `validatePrefValue`／`importBlacklist`／`parseBlacklistPref`、`createWaterfallRepository`），没有新增键可抵消；`ZERO_READER 0` 说明**没有任何现存产出键因这次删除而失去读者**（若有误删有读者键，工具不会报 ZERO，但会表现为测试/调用失败——本轮 `node --test` 938/937/0/1 全绿）。

**判：闭合。**

### 2.4 M2S8-04 · 真实旋转把覆盖层一起旋转（第 1 项）

**r8 反证原文**：

```text
ROTATE_OVERLAY_BEFORE={"coverChildren":["posts-image-type","posts-image-wh","posts-image-actions"],"cardChildren":["post-image-v"],"transform":"none","card":{"width":628,"height":471},"source":{"x":588.09375,"y":0,"width":39.90625,"height":22,"visibleArea":877.9375},"actions":{"x":0,"y":442.5,"width":628,"height":28.5,"visibleArea":17898}}
ROTATE_OVERLAY_AFTER={"coverChildren":["posts-image-type","posts-image-wh","posts-image-actions"],"cardChildren":["post-image-v"],"transform":"matrix(0, 1, -1, 0, 0, 0)","card":{"width":628,"height":471},"source":{"x":527.5,"y":509.59375,"width":22,"height":39.90625,"visibleArea":0},"actions":{"x":78.5,"y":-78.5,"width":28.5,"height":628,"visibleArea":13423.5}}
```

**本轮实跑**（`D:/tmp/r13-b.mjs`，真 Chrome，1280×900，真点击 `card-rotate`）：

```text
P4_BEFORE={"card":{"width":416,"height":312},"cardChildren":["post-image-v","posts-image-type","posts-image-wh","posts-image-actions"],"coverChildren":[],"coverCount":0,"coverTransform":"none","cardTransform":"none","sourceTransform":"none","source":{"x":384.09,"y":56,"width":39.91,"height":22,"visibleArea":877.94},"actions":{"x":8,"y":339.5,"width":416,"height":28.5,"visibleArea":11856}}
P4_AFTER={"card":{"width":416,"height":312},"cardChildren":["post-image-v","posts-image-type","posts-image-wh","posts-image-actions"],"coverChildren":[],"coverCount":0,"coverTransform":"matrix(0, 1, -1, 0, 0, 0)","cardTransform":"none","sourceTransform":"none","source":{"x":384.09,"y":56,"width":39.91,"height":22,"visibleArea":877.94},"actions":{"x":8,"y":339.5,"width":416,"height":28.5,"visibleArea":11856}}
```

- 旋转后 `source.visibleArea=877.94`（r8 反例为 0）、位置 `x/y` 与旋转前逐值相同；`actions` 11856→11856（r8 反例被转成 28.5×628 竖条且只剩 13423.5）。
- 卡片子节点四个同层；封面 `coverChildren=0`（覆盖层不再在旋转子树里）；`card` 与 `source` 的计算 `transform` 均为 `none`，旋转只落在封面本体。
- 与整改自报 `source:877.94 / actions:11856` 一致（本席视图宽度不同导致卡片 416×312，绝对面积仍相同，因为角标尺寸由文本决定）。

**模板边界（WaterfallCard.vue:9-14）**

```text
 9    <div class="posts-image-card" data-testid="waterfall-card" @contextmenu.prevent="$emit('ctx', $event)">
10      <div class="post-image-v" data-testid="card-cover" :style="coverStyle"></div>
11      <div v-if="sourceId" class="posts-image-type" data-testid="card-source">{{ sourceId }}</div>
12      <div v-if="badge" class="posts-image-wh" data-testid="card-status" :data-status="badge.kind">{{ badge.label }}</div>
13      <CardActions :card="card" @open-external="openExternal" @reveal="$emit('reveal', card)" />
14    </div>
```

封面 `:10` 已自闭合，来源/角标/动作条是 `.posts-image-card` 的直接子节点（与冻结原件 L9865 同构）；`transform` 仍只由 `coverStyle`（`:36-41`）施加在 `.post-image-v` 上，没有反向 `transform:none`、没有绝对定位补偿。

**既有断言只增未删**：`rotate-download.spec.js` 的 :18／:46／:63 三例逐条对得上 r8 §3.1 所述断言（`transform` none→90→180→重载归零、p0/p1 各自独立、SVG path 与原件 :2469 逐字相同、`aria-label`、前景 `rgb(0, 29, 53)`），一条未删；`:106` 为新增第四例（断言 `cardChildren` 四同层、`coverChildren=0`、`source/actions` 前后面积相等）。

**弱锚点是否变强**：`:32`／`:38` 由 `(await fetch(...)).json().value`（Promise 上取 `.value` ⇒ 恒 `undefined`）改为 `(await (await fetch(...)).json()).value`。本席实测（`D:/tmp/r13-c.mjs`）：

```text
C_ANCHOR_BEFORE="1"
C_ANCHOR_AFTER="1"
C_ANCHOR_TYPES={"before":"string","after":"string"}
C_OLD_EXPR_WOULD_BE={}
RESULT C_ANCHOR_REAL_VALUE=PASS
```

旧写法两边都是 `undefined`，`undefined === undefined` 恒真；新写法两边是真实锚点串（`"1"`）。**不是只修 undefined**：断言现在真的比较了持久化锚点，虽然它只证明「旋转不改锚点」这一条弱事实，但已从恒真变为可失败。

**判：闭合。**

## §3 I1—I4

| 项 | 结论 | 证据 |
|---|---|---|
| **I1 改动完备性** | **成立** | 自报 9 件与实际 9 件逐件一致（§1.3）；无新建文件（400→400）；未改文件 391 件 mtime 均早于 09:00；构建产物晚于最后一件源码，e2e 读修后包。 |
| **I2 反证亲跑** | **成立** | 01 走真服务 HTTP（`P1_*`）、02 走真 PUT＋真库（`P2_*`）、03 走模块导出面（`P3_*`）、04 走真 Chrome 真点击（`P4_*`），四条全部自跑，非引用整改日志。另加跑 `r13-c.mjs` 验证锚点断言由恒真变可失败。 |
| **I3 零消费者/真实消费** | **成立** | 删：GET 的 `viewId` 入参（`grep` web 侧 GET 只发 `strict`／`anchorWorkId`，`waterfall-model.js:9-13`）、两处回空（读面无调用方）、`currentHead`／`currentSnapshot`（`grep` 零命中）。增/变：POST refresh 的 `viewId`（`WaterfallPage.vue:221-226` 真实发送）、四同层 DOM（CSS 悬停 `:64` 与 e2e `:106` 消费）、旋转断言（e2e `:106`）。 |
| **I4 增量资格** | **成立** | 只判 M2S8-01…04＋新引入＋回归；r11/r12 已 PASS 项未被破坏：`blacklist.spec.js:19/80/126`、`paging.spec.js:215/274/332`、`restart-strict.spec.js:14`、`layout-model.test.js` 全绿；e2e 43→44 为纯增量（新增旋转覆盖层一例）。 |

## §4 gate 原文

仓库根 `D:/program files/tools/codeg-YDP`；完整输出见 `artifacts/B05/evidence/m2-first-review-r13-{node,e2e,validators,size,fp}.txt`；e2e 的 cmd 直跑记录另存 `m2-first-review-r13-e2e-directcli.txt`。

### 4.1 `node --test`

```text
$ node --test
EXIT=0
ℹ tests 938
ℹ suites 0
ℹ pass 937
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 14701.3151
```

与整改 `m2-fix-r11-gate.txt` 的 938/937/0/1 一致；无新增跳过（skip 1 为既有基线）。

### 4.2 waterfall e2e（44 例 / 7 文件）

```text
$ npx playwright test tests/e2e/waterfall --reporter=line --output=D:/tmp/b05-r13pw3
[42/44] … paging.spec.js:215:1 › 118/119 乱序刷新不得回滚视图，加载更多仍可用
[43/44] … paging.spec.js:274:1 › 118/119 已销毁首屏实例的迟到响应不回写共享视图，加载更多仍可用
[44/44] … paging.spec.js:332:1 › 118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期
  44 passed (22.9s)
```

```text
$ npx playwright test tests/e2e/waterfall --list
Total: 44 tests in 7 files
```

43→44 的新增即 `rotate-download.spec.js:106:1 › 32 旋转后来源信息与动作条仍可见（覆盖层不随封面旋转）`。

**runner 观察（不改变判定）**：按派单原命令 `node node_modules\@playwright\test\cli.js test …` 在本 shell 直接跑，webServer 的 `node src/server/main.js` 找不到 `node`（Git Bash 的 PATH 是 POSIX 形态，cmd 不认），首跑报 `[WebServer] 'node' 不是内部或外部命令`、exit 1。改用 `cmd //c "set PATH=C:\Program Files\nodejs;%PATH% && node node_modules\@playwright\test\cli.js test …"` 后，两次运行都完整打印 `Running 44 tests using 7 workers` 与 `[1/44]…[44/44]` 全绿，但**不打印汇总行且 exit 1**；同一 cli、同一参数的 `npx playwright test` 给出 `44 passed (22.9s)`、exit 0。三份输出都无任何 `failed`／`✘` 行，44 个用例全部执行到并通过。记录为观察项 M2R13-03，不作为产品缺陷。

### 4.3 四条校验器

```text
$ node tools/verify-batch-plan.mjs        | tail -1
PASS V1–V7
$ node tools/verify-schedule.mjs          | tail -1
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05   | tail -1
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs           | tail -1
PASS ZERO-READER keys=861
```

### 4.4 单文件体积

```text
ALL_COUNT=400  CODE_COUNT=381  OVER=0
TOP5=[[19923,"src\server\main.js"],[19819,"src\server\crawl\repository.js"],[19732,"tests\integration\waterfall\view.test.js"],[19506,"tests\integration\crawl\counters-settlement.test.js"],[19133,"src\server\library\renamer.js"]]
```

`OVER=0`，钩子口径（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）无一件 >20000 B。最大者不是派单所说的 19732 B，而是 `src/server/main.js` 19923 B（余量 77 B）——见 M2R13-02。

### 4.5 指纹（开审 / 收尾一致）

```text
开审: FILE=400 BYTES=26496 SHA=7545990fe4da4245bbb28deedf0710bc8d6b9c3b42e6b24e3de8edd17bbab6d5
收尾: FILE=400 BYTES=26496 SHA=7545990fe4da4245bbb28deedf0710bc8d6b9c3b42e6b24e3de8edd17bbab6d5
```

与主控给定候选逐字相同；本轮未做任何临时还原/重写，源码字节全程未变（e2e 截图与 `D:/tmp` 探针不影响 `src,tests` 指纹）。

## §5 新引入与观察项（M2R13-xx）

### 5.1 新引入面逐项核

**(a) 删 GET 重建后的注释/命名一致性。** `view.js` 无半截注释：`:43-47` 的「viewId：刷新＝…；缺省＝GET 首次加载，新建文档」与现行为一致，`:48` 的 `viewId = null` 默认值也只有 POST 会覆盖。`routes.js:2` 已改为「只新建浏览文档」。**残留一处**在 `snapshot.js:6`（见 M2R13-01）。

**(b) 删回空后的 500 是运维面还是读面缺失。** 判为运维面：写面唯一且必产出合法 JSON（`validatePrefValue`／`metadata.js:24` 的 `JSON.stringify`），坏值只能来自手工改库或外部写者；读面如实失败符合第 4 项（不为不存在的输入写成功态），也符合 r8 的最小修法边界（不加迁移/修复器/第二验证层）。代价是单行坏值会让整次 `GET /api/waterfall` 500——这是「失败要响」的正常取舍，不是缺陷。

**(c) `ZERO-READER keys` 变化是否掩盖新增导出。** 没有：`grep -n "^export" src/server/waterfall/{routes,view,snapshot,repository}.js` 四个工厂导出原样；`prefs.js` 导出面未改。861 的构成已用转储逐键核对（§2.3），减少的正好是被删的两条访问器键。

**(d) 体积余量。** 见 M2R13-02：真正贴着钩子的是 `main.js`（19923 B，余 77 B），不是 `view.test.js`。

### 5.2 观察项（均非阻断）

| 编号 | 内容 | 处置建议 |
|---|---|---|
| **M2R13-01** | `src/server/waterfall/snapshot.js:6` 仍写「方案 §5.1 把 viewId 列为 GET 与 /page 入参」，而 GET 已不接受 `viewId`（本轮 M2S8-01 的直接结果）。纯注释，不影响行为。 | 下次触碰该文件时改一句（把「GET 与 /page」改为「/page 与 POST /refresh」）；不建议为一句注释单独开整改轮。若二审要求本轮清干净，我按指示补。 |
| **M2R13-02** | 派单称「单文件最大 19732 B（余量 268 B）」，实测最大是 `src/server/main.js` **19923 B（余量 77 B）**，其次 `src/server/crawl/repository.js` 19819 B；`view.test.js` 19732 B 只排第三。三者本轮都未改动。 | M3 起任何对 `main.js` 的新增都会撞 20 KB 钩子；方案阶段应按 §14.2 预拆（组合根已注明「只加一行 spread」）。本轮不改。 |
| **M2R13-03** | e2e 的派单原命令（`node node_modules\@playwright\test\cli.js`）在本 shell 因 PATH 形态找不到 `node`；用 cmd 注入 Windows PATH 后可跑完全部 44 例但缺汇总行且 exit 1；`npx playwright test` 同参数给出 `44 passed (22.9s)`、exit 0。三份输出均无失败用例。 | 后续 gate 统一用 `npx playwright test`（或按 §4.2 的 cmd 注入方式跑原命令），并在报告里注明；不要把「无汇总行」误读成失败。 |
| **M2R13-04** | 跑 e2e 时 `proof.js` 截图钩子重写了 `artifacts/B03/screenshots/` 下 43 张 PNG（工作树因此出现 43 个 modified 二进制文件）。 | 属 gate 副作用，非人工改动；若需保持工作树干净，由主控在收口时统一还原这 43 个文件（本席不执行写操作）。 |
| **M2R13-05** | `repository.js:61` 用真值判断 `meta?.tags_json ? … : []`：写面若收到 `tags: null` 会落 `'null'`，读面将返回 `tags: null` 而非 `[]`。当前唯一写者 `metadata.js` 的 `applyTagsFromVisit` 在生产链尚未接线（`grep` 仅测试命中），且契约是数组，故**当前不可达**。 | 不属本轮四条，也不构成现缺陷；若后续接线允许 `null`，应在写面把 `null` 归一为 `undefined`（不写）或 `[]`，不要在读面加回退（第 4 项）。 |
| **M2R13-06** | `snapshot-scope.test.js` 删除了 ghost **GET** 的 409 断言（语义变更所致），「不静默新建」现只由 POST 的两条覆盖。 | 已在 §2.1 判为必要替换而非放宽；记录在此，供二审判断是否要求补一条「GET 从不 409」的正向断言（本席认为现 `:113-117` 已覆盖）。 |

## §6 结论

**判定：`PASS/0`。**

1. **M2S8-01 闭合。** GET 不再读 `viewId`：带旧 id 的 GET 得新文档 `wf-2`／`version=1`（旧行为同 id／v2）；POST 刷新仍同 id／v2；旧版本 seek 仍 409；GET 的 `fail(409)` 分支已删且不可达；`freeze` 的「缺省＝新建」仍是唯一判定；web 侧 GET 从未发送 `viewId`。
2. **M2S8-02 闭合。** 两处读面回空删净（读面零 `catch`、零 `Array.isArray`），只剩「缺失＝空集」；写面仍唯一（`validatePrefValue`＋`metadata.js` 单点）；合法往返含 `[bad-json` 字符串标签成立；坏 JSON 如实抛 `SyntaxError`／HTTP 500。
3. **M2S8-03 闭合。** `currentHead`／`currentSnapshot`／`last` 全仓零命中；`view.test.js:177-179` 断言更强（`ok`＋成员序列）；`verify-readers` 861 经逐键转储核对，减量恰为两条被删键，`ZERO_READER 0`。
4. **M2S8-04 闭合。** 真实旋转后卡片四子节点同层、封面零子节点、`transform` 只落封面；来源可见面积 877.94→877.94、动作条 11856→11856（r8 反例为 0／13423.5）；既有三例断言一条未删，锚点断言由恒真（`undefined===undefined`）变为真实值比较（`"1"`）。
5. **新引入 0 阻断。** 唯一残留是 `snapshot.js:6` 的一句过时注释（M2R13-01）；体积真实余量 77 B（M2R13-02）已披露。
6. **gate 全绿。** `node --test` 938/937/0/1；e2e 44 passed（7 文件，43→44 纯增量）；四校验器 `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=861`；`CODE_COUNT=381 OVER=0`；开/收尾指纹同为 `FILE=400 BYTES=26496 SHA=7545990f…b6d5`。

**效力边界。** 本报告是**增量**一审 PASS。按 AGENTS.md §5「增量 PASS 后补一次全量，全量 PASS 才算收口」，**不构成 M2 收口**，也不构成功能已实现；M2 交付项登记与 G 行终态仍待全量审核与第二段统一执行。M2R13-01～06 为观察项，不阻断二审入口；若二审认为 M2R13-01（过时注释）或 M2R13-06（断言替换）应在收口前处理，请明确指示，我按新派单处理。

**本轮证据。** `artifacts/B05/evidence/m2-first-review-r13-probes.txt`（三条探针原始输出）、`probes/r13-{a,b,c}.mjs`（自写、可重跑）、`m2-first-review-r13-{node,e2e,validators,size,fp}.txt`（gate 原文）。
