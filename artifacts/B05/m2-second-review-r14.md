SECOND_REVIEW_INCREMENTAL: FAIL/2

# B05 施工 M2 · 二审增量 r13（报告编号 r14）

## §1 增量资格与指纹

基线为本席 `m2-second-review-r13.md` 全量 FAIL/2（M2S12-01、M2S12-02）；对象为整改 `m2-fix-r13.md`，一审入口为 `m2-first-review-r15.md` 增量 PASS/0。本轮独立核查两条闭合、派单明确点名的 repository 同族问题、新引入与旧 PASS 回归；不重判 25 行、不填 G 终态、不改账或方案。报告使用新文件，不覆盖既有报告。

开审亲跑 `node D:/tmp/b05-fp.cjs`：

~~~text
FILE=400 BYTES=26496
SHA=e9bbdd4454b8b502c96e2d0486d65cc6609a126f79c6fdfa94cb9cb98f684c29
~~~

与派单一致。BYTES 是指纹清单文本长度。证据目录 `artifacts/B05/evidence/m2-second-review-r14/`（E/），临时脚本、库和输出仅在 D:/tmp。W＝src/web/waterfall/，S＝src/server/waterfall/。本轮先落 §1—§2，再追加 §3—§6，最后更新首行。

## §2 两条逐条闭合

改动完备性以本席前轮 `evidence/m2-second-review-r13/gate-final-after.json` 的400件SHA清单和本轮开审清单逐件比较，实际为**4件源码＋1件测试**，无新增/删除文件。四源码与派单一致；测试为 tests/unit/waterfall/filter.test.js，删掉要求 null 修补的断言，保留空数组长度断言并增加空数组结果 deepEqual 原序列。不是删除合法业务断言，未改变 test() 数量。原文 diff.json 含 SHA、字节与 mtime；不能只把“4件源码”误当成 src/tests 全部变化。

| 基线反证 | 本轮独立实跑 | 判 |
|---|---|---|
| M2S12-01：anchor 的缺数组、卡片缺 sources、Masonry 漏 prop、filter 缺名单被补成正常空集合 | 四处直接消费/声明 required；六种缺数组哨兵自然 TypeError；真实空列表、无展示来源、无 anchor、黑名单未配置均正常；无换皮与新增手写校验 | **已闭合** |
| M2S12-02：placeColumns 将不可能到达的 null/0/负数再次修成1列 | 直接 new Array(columns) 且循环使用 columns；1/3列手写几何和真页面1/3/6列几何通过，无夹取/位或/调用方新补偿 | **已闭合** |

### 2.1 grep 与换皮核查

本席实际检索，输出保存为 E/grep.txt、grep-forbidden.txt：

~~~text
$ rg -n 'const first = items.find|return card.sources.find|items:.*required: true|const words = blacklist.map|new Array\(columns\)|i < columns' src/web/waterfall/waterfall-model.js src/web/waterfall/WaterfallMasonry.vue src/web/waterfall/layout-model.js src/server/waterfall/filter.js
src/web/waterfall/layout-model.js:49:  const tops = new Array(columns).fill(0);
src/web/waterfall/layout-model.js:52:    for (let i = 1; i < columns; i += 1) {
src/server/waterfall/filter.js:13:  const words = blacklist.map((w) => String(w).toLowerCase());
src/web/waterfall/WaterfallMasonry.vue:40:    items: { type: Array, required: true },
src/web/waterfall/waterfall-model.js:26:  const first = items.find((c) => c.workId != null);
src/web/waterfall/waterfall-model.js:36:  return card.sources.find(
$ rg -n '\?\?\s*\[\]|\|\|\s*\[\]|Array\.isArray|default:.*\[\]' src/web/waterfall/waterfall-model.js src/web/waterfall/WaterfallMasonry.vue src/server/waterfall/filter.js
RG_EXIT=1
~~~

RG_EXIT=1 表示无匹配。另直接抽取 anchorWorkOf/displaySourceRow/applyBlacklist/placeColumns 的函数全文核签名与体内：无默认数组参数、无 Array.isArray、无新增 throw/assert 或调用方补数组。placeColumns 本体无 Math.max/|0；layout-model 中 cardSpan 原有比例计算的 Math.max 是另一职责，不能用整文件 grep 混为列数夹取。required:true 是本轮指定的 prop 契约声明，未新增手写 dev 校验器。Page 的显式 :items 与生产出料链未改。

### 2.2 独立探针与四种合法态

命令 `node D:/tmp/b05-sr13-closure.mjs`，exit=0、`CLOSURES_PASS=2/2`。真 fixture 服务、真临时库、真实 Chrome、现有 bundle；未 stub 业务函数、替换 fetch 或伪造成功 JSON。人为缺数组调用只在独立 Node 进程证明“不再修补”，不声称正常服务会输出这些输入。

~~~text
SENTINEL_NO_REPAIR={"anchorNull":"TypeError","anchorUndefined":"TypeError","sourcesNull":"TypeError","sourcesUndefined":"TypeError","blacklistNull":"TypeError","blacklistUndefined":"TypeError"}
HAND_WRITTEN_GEOMETRY=PASS
LEGAL_NONEMPTY_NO_ANCHOR_BLACKLIST={"items":4,"anchor":null,"unconfiguredBlacklist":null,"state":"ready"}
LEGAL_NO_DISPLAY_SOURCE={"workId":4,"displaySource":null,"sourcesArray":true,"coverVisible":true,"sourceCount":0}
LEGAL_EMPTY={"items":0,"pageCount":1,"page":1,"anchor":null,"anchorPuts":0,"emptyVisible":true,"anchorPref":null}
~~~

无展示来源使用真实 source X（未在 image 优先序中），服务端实际发出 displaySource:null、sources 数组；该卡封面实际可见且来源位0，不是把未渲染卡的0当成通过。无 anchor 同时验非空首屏 anchor:null 仍 ready，以及真空库不写 anchor；黑名单从未配置时偏好为 null，经唯一 parseBlacklistPref 产生 []，四张卡全部保留。自然 TypeError 来自直接解引用，没有以新 throw 保留旧判定。

### 2.3 真实列数几何

同一探针通过公开 PUT 列数后重载，以1280×900视口测量真实网格容器。下表为实际 width/height，三种分辨率依次 800×600、600×900、800×16000；完整原文 E/closure.txt：

| 列数 | 实测列宽 | 三张卡容器高度 | 与 width×h/w 的误差 |
|---:|---:|---|---|
| 1 | 1264 | 948 / 1896 / 25280 | 0 / 0 / 0 |
| 3 | 416 | 312 / 624 / 8320 | 0 / 0 / 0 |
| 6 | 204 | 153 / 306 / 4080 | 0 / 0 / 0 |

手写期望同时验证一列长图累计偏移 [0,16000,16300,16600] 及三列落点 [0,1,2,1]，未使用实现公式生成这些期望。容器包含可见窗口外同跨度占位，未把所有卡均有封面 DOM 当作虚拟渲染要求；本轮既有长图滚入内部的 e2e 另通过。浏览器 pageerrors=[]、Vue warnings=[]；捕获到的404均为 fixture 未装配的 /api/platform/connection，不是本次缺 prop 或数组异常。

## §3 新引入与 repository.js:62 判定

**两条指定整改均闭合；本轮另有两条阻断。** 两条新发现都不冒称由本次四件源码修改引入：第一条为派单明确点名的同族余留，第二条为亲跑 gate 暴露并独立复现的旧 PASS 面交错缺陷。“本轮未改”不能覆盖这两项已明确纳入的审查事实。

### 3.1 M2S13-01：已保证 Map 键后的再次补空（阻断）

**位置**：S/repository.js:62；上游为 :90—91 的 listCards 与 :103—104 的 revealTarget。**冲突：最高要求第4项**，与 M2S12-01 使用同一判据。

先纠正对象：当前文件**没有** `catch { tags = [] }`。:61 的 `meta?.tags_json ? JSON.parse(meta.tags_json) : []` 处理真实缺失记录/标签值，本席实跑无标签记录得到 []，不是解析失败回空，不据此判阻断。真正余留是：

~~~text
62: const files = filesByArtist.get(row.artist_id) ?? [];
~~~

cardOf 是私有函数，仅两条调用路径：listCards 先按同一 row.artist_id 检查/填入 listFiles 结果，再调用 cardOf；revealTarget 先取 listFiles，再以该 artist_id 构造单键 Map 传入。libraryRepo.listFiles 的真 SQL 读面无记录时已经返回 []。所以“无本地文件”是**键存在、值为 []**，不能作为 Map 缺键补空的理由。

本席命令 `node D:/tmp/b05-sr13-repository.mjs`，exit=0。探针只在隔离 Node 进程临时观察 Map.get（原值原样返回，finally 还原），按实际 cardOf 调用栈记录键是否存在；没有改产品、导出私有状态或替换业务返回值。真库经过两条实际生产函数读面：

~~~text
REPOSITORY_NO_JSON_CATCH=true
REPOSITORY_ARRAY_FALLBACK=[{"line":62,"text":"const files = filesByArtist.get(row.artist_id) ?? [];"}]
ACTUAL_PRIVATE_MAP_READS=[{"phase":"listCards-no-file","key":1,"present":true,"array":true,"length":0},{"phase":"reveal-no-file","key":1,"present":true,"array":true,"length":0},{"phase":"reveal-with-file","key":1,"present":true,"array":true,"length":1}]
LEGAL_MISSING_TAGS_AND_FILES={"tags":[],"relPath":null,"noFileTarget":null,"withFileTarget":{"workId":1,"relPath":"artistA/500 artistA.png"}}
REPOSITORY_PROBE_COMPLETED
~~~

静态穷尽两处私有调用证明缺键不可达；三次运行说明“空文件集合”在真实路径中已有数组表示，而不是用缺键模拟。补空目前不造成功能反例，却为上层已保证的事实重复定义正常替代结果，故按第4项阻断。它与原 M2S12-01 的四处闭合不互相抵消。

**最小修法边界**：只在 cardOf 删除该 `?? []`，消费两条既有调用路径已保证的 Map 值；保留 listFiles 的合法空数组、标签真实缺失归一、无文件 reveal 返回 null/404。不要新增缺键调用方、二次校验/throw、默认参数、缓存或新文件；复跑无文件/有文件与页级定位即可。本席不代写代码。

### 3.2 M2S13-02：关闭模态丢失保存完成通知，黑名单视图不更新（阻断）

**位置**：W/BlacklistModal.vue:73、:117—121；W/WaterfallPage.vue:39、:242—243；现有失败断言 tests/e2e/waterfall/blacklist.spec.js:56。**冲突：最高要求第1项**。G-CAND-04 要求名单增删配置及命中隐藏，不配置不得默认屏蔽；本 M 声明并测试“增删与视图重建联动”。删除名单已成功持久化，却永久保留旧名单的隐藏结果，不是正常等待中的旧快照保留。

本轮 e2e 首跑先于独立反证，实际为43 passed/1 failed：删除 chip 后 Esc 关闭，5000ms 内期望12张，实际0。无端口冲突，不属于派单列明的假红，不能用重跑覆盖它。

本席进一步运行 `node D:/tmp/b05-sr13-close-race.mjs`，**exit=1**，使用真实按钮/真实服务/真实响应：先以 touhou 隐藏12张，再点 chip 删除；route.fetch 让真实 PUT 已在服务器成功落库，仅暂停向浏览器交付这份响应；Esc 关闭后再放行原响应。未伪造 JSON、替换 fetch 或调用内部业务方法。原文：

~~~text
BEFORE_DELETE={"items":0,"viewId":"wf-1-1700000000000","version":2,"blacklistOpen":true,"error":"","stored":"[\"touhou\"]"}
CLOSE_WHILE_TRUE_RESPONSE_HELD={"items":0,"viewId":"wf-1-1700000000000","version":2,"blacklistOpen":false,"error":"","stored":"[]"}
AFTER_TRUE_SAVE_RESPONSE={"items":0,"viewId":"wf-1-1700000000000","version":2,"blacklistOpen":false,"error":"","stored":"[]","refreshAfterClear":0,"freshServerItems":12,"pageerrors":[]}
ExpectError: expect(locator).toHaveCount(expected) failed
Expected: 12
Received: 0
Timeout:  5000ms
~~~

原因可核到代码：Page:39 的 v-if 随 close 立即销毁模态；模态 enqueue:119 要等 put 成功才发 changed；响应迟到时该组件已经销毁，事件订阅已被 Vue 清除（本地 vue.runtime.esm.js:3840 的销毁清理），Page 的 onBlacklistChanged 没有收到通知，因此没有 refresh 请求。探针实录 refreshAfterClear=0、服务端新视图12张、页面仍旧v2/0张，排除了“服务端名单没清掉”与“数组 TypeError”的解释。截图与失败 error-context 均归档。

**最小修法边界**：让真实在途保存完成后的视图重建由仍存活的页面持有，或在销毁前移交完成通知的所有权；保持原保存串行链，成功后只通知/重建一次，失败仍明确提示。修回现有页面/模态职责，不新增影子名单/快照、轮询/重试旁路，不靠加测试等待或要求用户再刷新来掩盖。补“保存响应在途→Esc关闭→真实成功响应到达”的用例并保留本次反例。本席不指定新产品交互或代写代码。

### 3.3 其余新引入面与观察

四件源码未新增导出、数据字段、队列或第二实现；required prop 的唯一宿主始终提供数组，真实挂载无 Vue 警告。删除 test 中人为 null 输入断言与本轮真实输入域一致，合法 [] 的恒等断言增强，不把它判为“删测试造绿”。实际 dist 的 items prop 已是 required、列放置为直接 new Array(t)，bundle SHA与片段见 E/bundle.txt，没有以未更新包取得闭合假绿。

不采信一审把 repository 同族问题留到下轮的范围解释：本轮派单已明确要求独立裁定它，且当前证据满足与 M2S12-01 相同的第4项。其余记录层行号偏移、fixture /api/platform/connection 404、既有截图钩子副作用与接近20KB的提醒不新增阻断；本轮未因它们扩改产品。

## §4 相关回归与增量矩阵

本轮重新运行独立 `four.mjs`、`regress.mjs`、`contract.mjs`，三条均 exit0；不直接采信旧报告结论。但这些已覆盖场景通过，**不能覆盖 §3.2 本轮新增的关闭交错反例**，黑名单整体回归不能记为全绿。

| 面 | 本席实跑结果 | 判定边界 |
|---|---|---|
| r8 四项 | GET 带旧/ghost ID 仍新建v1；POST 同ID升v2、旧seek409；JSON合法字符串标签含 [bad-json 不丢；失败刷新后公开seek保留旧快照；旋转 source.visibleArea 877.9375→877.9375，actions不变，真实锚点 string 1→1 | 四项指定反例仍通过；repository Map 补空是另一个事实，不改写此结果 |
| r6 比例/销毁 | 3/2列实测比例误差0；旧首屏销毁后迟到不覆盖新ID，更多200/46张 | 未回归 |
| r6 黑名单串行 | 持模态打开时，暂停添加→删除→放行，writes=[[touhou],[]]、stored=[]、chips0、作品12；本轮网络失败后第二PUT用例也通过 | 原串行交错通过；关闭后通知丢失为新增暴露，不能据此称黑名单全通过 |
| r6 恢复/文档/open/JSON | 真新进程 strict恢复、两页签互不撤销且更多200/45、无open监听/交互外观、受控JSON无坏值回空 | 指定反例未回归 |
| M2S10-01 | 首屏/刷新/追加/真实HTTP跳页五字段一致；真实409与注入500保留旧五字段；空列表0/1/1、首屏失败不半写；Page/store字节对前轮未变 | 指定整改仍闭合，PROBE_PASS |

命令原文与终止行：

~~~text
$ node D:/tmp/b05-sr13-four.mjs
SR13_FOUR_CLOSURES: PASS/4
EXIT=0
$ node D:/tmp/b05-sr13-regress.mjs
SR13_REGRESSION_PROBES: completed
EXIT=0
$ node D:/tmp/b05-sr13-contract.mjs
PROBE_PASS
EXIT=0
~~~

| 矩阵 | 结论 |
|---|---|
| I1 改动完备性 | 两次400件清单比出4源码＋1测试，测试调整已逐条核，不隐去第5件；审期及探针后字节变化0。成立 |
| I2 红→绿复现 | 本席r12实测 null→正常空结果/非法列数→1列的原文仍在基线；本轮六个哨兵自然TypeError、直接列数与合法几何通过，不在仓内还原代码造红。两条闭合成立；新关闭交错为真红，保留 exit1 |
| I3 消费端反证 | 真空库、无来源卡、无anchor、无黑名单与1/3/6列均走真实消费者；repository两条路径记录到键已存在；关闭响应交错证明完成通知没有消费者。事实齐，但仍有两条阻断 |
| I4 增量资格 | 基线是本席全量 FAIL/2，一审r15 PASS与当前指纹核实；只判两条、明确点名同族与相关回归，不重判25行。成立 |

## §5 gate 亲跑原文

本轮长任务由 D:/tmp/launcher.cjs 启动，Node、Playwright、四校验器顺序执行；原始 stdout/stderr 与 exit 文件分别在 E/node.txt、e2e.txt、plan.txt、schedule.txt、table.txt、readers.txt 及同名 -exit.txt。以下为末段原文，完整输出已归档。未改 playwright.config.js；临时库和输出在 D:/tmp。

### 5.1 Node

~~~text
$ node --test
ℹ tests 938
ℹ suites 0
ℹ pass 937
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 21634.375
EXIT=0
~~~

首跑即绿，无 artifacts/B03/snapshots 历史副本路径假红，未重跑。已知历史副本噪声会影响默认发现命令对候选的归因，必须核路径、留原文后才能剥离；本轮无须用该例外。

### 5.2 Waterfall e2e —— 实际未全绿

~~~text
$ node node_modules\@playwright\test\cli.js test tests/e2e/waterfall --output=D:/tmp/b05-sr13pw
Running 44 tests using 7 workers
  x   4 [chromium] › tests\e2e\waterfall\blacklist.spec.js:19:1 › 4 黑名单UI段：名单读取/添加/删除/复制/剪贴板导入规范化与视图重建联动 (8.0s)

  1) [chromium] › tests\e2e\waterfall\blacklist.spec.js:19:1 › 4 黑名单UI段：名单读取/添加/删除/复制/剪贴板导入规范化与视图重建联动

    Error: expect(locator).toHaveCount(expected) failed

    Locator:  locator('[data-testid^="waterfall-item-"]')
    Expected: 12
    Received: 0
    Timeout:  5000ms

      54 |   await expect(page.getByTestId('blacklist-empty')).toBeVisible();
      55 |   await page.keyboard.press('Escape');
    > 56 |   await expect(page.locator('[data-testid^="waterfall-item-"]')).toHaveCount(12);
         |                                                                  ^

  1 failed
    [chromium] › tests\e2e\waterfall\blacklist.spec.js:19:1 › 4 黑名单UI段：名单读取/添加/删除/复制/剪贴板导入规范化与视图重建联动
  43 passed (3.6m)
EXIT=1
~~~

没有15199占用或 webServer 启动错误，不按“端口噪声”重跑来抹掉这次失败。§3.2 又以可控真实响应交错独立得到相同12→0反例，故它是当前候选的可达功能缺陷，不是仅凭一次时序失败猜根因。断言失败、error-context 与截图均保存。

收尾披露：44条均已完成（43条ok、1条x）后 CLI 仍等待自己启动的 webServer。本席先前要求44条ok的清理守卫拒绝，未停止进程；查明失败后，以44条完成记录及本轮日志 `[WebServer] node:29668`、进程路径和启动时间 `2026-11-16T13:03:12.8323198+08:00` 核验，只清理这个已完成测试的辅助服务，随后取得完整失败汇总与 exit1。没有杀测试/审核或其他服务；这次清理发生在失败之后，不是该失败原因。3.6m 含收尾等待，记录见 E/cleanup.txt。

### 5.3 四校验器

~~~text
$ node tools/verify-batch-plan.mjs
PASS V1–V7
EXIT=0
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
EXIT=0
$ node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
EXIT=0
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=861
EXIT=0
~~~

keys=861 仍是返回对象属性名读者扫描；不能发现冗余 Map 补空或异步完成事件随销毁丢失。因此与两条新阻断没有冲突，不用它替代人工结构/交错复核。

### 5.4 20KB 体积

~~~text
$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
D:\program files\tools\codeg-YDP\src\server\pinyin-table.json 266981
D:\program files\tools\codeg-YDP\src\server\tag-cn.json       388749
ALL_COUNT=2
CODE_COUNT=0
~~~

CODE_COUNT 按钩子的 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html 口径；两件 JSON 数据不计代码。未改 LIMIT=20000，未压缩/生成代码绕限。

### 5.5 开审、gate收尾及全部探针后指纹

三个时点均亲跑 `node D:/tmp/b05-fp.cjs`，输出同值：

~~~text
FILE=400 BYTES=26496
SHA=e9bbdd4454b8b502c96e2d0486d65cc6609a126f79c6fdfa94cb9cb98f684c29
~~~

全400件清单逐件比对（包括 gate结束后另跑的交错反证）：

~~~text
FILES=400
START_END_CHANGED=0
BASELINE_CHANGED=5 SRC=4 TEST=1
~~~

before.json、after.json、after-probes.json、diff.json、hash-compare.txt 与 git status 原文均归档。六件相关文件的250ms观测 changes=0；不把取样相等夸大为排除任意瞬时改写。bundle索引确为 index-D0V1tU-e.js，SHA=098f621c7c274fc2033e32774475939304de5bd4ea19bb3f2ee4cf3d0cae3e24，取证片段见 E/bundle.txt。没有以 mtime 先后推断包新旧。

## §6 结论与边界

**SECOND_REVIEW_INCREMENTAL: FAIL/2。** M2S12-01、M2S12-02 均已闭合；两条新阻断为：

| 编号 | 冲突项 | 位置/结论 |
|---|---|---|
| M2S13-01 | 第4项 | S/repository.js:62 对两调用者已保证的 Map 值再次补空；最小删除边界与实测见 §3.1。不是不存在的 JSON catch，也不删除真实无标签/无文件处理。 |
| M2S13-02 | 第1项 | W/BlacklistModal.vue:119 的保存完成通知在 Page:39 销毁后丢失，名单已清但当前视图仍0张；gate与独立真实响应反证均红，最小生命周期/通知归属修正边界见 §3.2。 |

未把 E2E 的同一失败再计第三条，也未用观察项凑阻断数。Node、四校验器、体积、指纹符合；E2E 实际43过1失败，故本轮 gate 未全绿。两条指定整改正确，不抵消当前候选仍违反第1/4项的事实；不得写为“五项同时成立”。

自检：只核本增量及相关回归、I1—I4齐；未重判25行、未填G终态；只新建本报告与本轮证据，临时文件在D:/tmp；未人工修改产品、测试、方案、账目、冻结原件或既有报告，未 commit/checkout/stash，未改阈值或配置。gate既有截图钩子自动写B03截图目录为命令副作用，未人工改图/还原；全部候选字节守恒。反证只操作隔离fixture进程与真实临时服务，未连接生产实例。

**本轮即使增量 PASS 也不等于 M2 收口。** 按 AGENTS.md §5，增量二审 PASS 后仍须补一次全量二审，全量 PASS 才构成 M2 收口前提；本轮为 FAIL/2，记账回填仍由主控在满足条件后组织，本轮不改账。

FAIL/2
