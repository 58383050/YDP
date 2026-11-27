# B05 施工 · M1 一审增量 r3（闭环二审 R01—R04）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**；超限只能按功能边界拆分，禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：整改后候选 `FILE=375 BYTES=24853` / `703c6750d65975752b8ff4707befe1e4db4255bd54a91479f10c17279506d32e`；整改报告 `artifacts/B05/m1-fix-r2.md`（16075 B / `0C702AC649BD6EED`，末行 `FIX: 4/4`）；二审 r1 `artifacts/B05/m1-second-review-r1.md`（`SECOND_REVIEW: FAIL/4`）。

本席结论：**FAIL/1**。R01／R02／R04 三条均以本席自建夹具跑出红→绿；R03 两件折回成立，但**剩余两件清单外文件仍只有报告文字，方案文件本身零变更**，未满足「方案范围变更的正式提案而不是报告自述」，亦未满足二审 r1 明写的「另经内容层方案范围变更审查」。

---

## ① 候选复算（开工／收工）

开工（19:23，读任何源文件之前）：

```text
$ node D:/tmp/b05-fp.cjs
FILE=375 BYTES=24853
SHA=703c6750d65975752b8ff4707befe1e4db4255bd54a91479f10c17279506d32e
```

与主控给定的整改后候选逐字节一致。收工复算见 §⑤ 末段，仍为 `FILE=375 BYTES=24853` / `703c6750…`，本轮审核期间 `src/`、`tests/` 未被本席改动。

历史结论未被覆盖（只读纪律）：

```text
$ ls -la artifacts/B05/
-rw-r--r-- 1 24964 197609  40182 Nov 15 18:42 m1-first-review-r2.md
-rw-r--r-- 1 24964 197609  38575 Nov 15 18:22 m1-first-review.md
```

两份 mtime 均早于本轮开工时刻（19:23），本轮只新建 `m1-first-review-r3.md`。

---

## ② I1 申报完备性（含文件数 377→375 的解释）

### 2.1 申报面 vs 实际改动面

整改报告 §「涉及改动」表展开为 10 个文件（含 3 个测试文件）＋ 2 个删除。本席按 mtime 独立扫本轮窗口（19:00 之后）：

```text
$ find src tests -type f -newermt "2026-11-15 19:00" -printf '%TH:%TM %s %p\n' | sort
19:17 13838 src/server/platform/works/admission.js
19:17 4515 src/server/waterfall/sort-key.js
19:17 5000 src/server/waterfall/prefs.js
19:17 6423 tests/unit/waterfall/sort-key.test.js
19:18 19525 tests/integration/waterfall/view.test.js
19:18 2478 src/server/platform/adapters/danbooru.js
19:18 4923 src/server/platform/adapters/yandere.js
19:19 1317 src/server/crawl/startup.js
19:19 19888 src/server/main.js
19:19 4014 src/server/waterfall/routes.js
19:19 5076 tests/integration/waterfall/routes.test.js
```

实际 11 件，申报 10 件。差额 1 件＝`src/server/crawl/startup.js`：报告改动表未列它，仅 §R03 第 3 条以文字讨论「保留并提案」。该文件本轮只改了头注释（`B05 M1 组合根功能边界拆分` 字样），属记录层，不改变行为；但**申报表与实际改动面对不齐**，如实记入 §⑦ O-r3-2。除此之外无未申报新增文件（`COUNT_GT20K=0`、`CODE_FILES=357`，见 §⑤）。

字节申报逐条核对（报告值 vs 实测值）：`admission.js 13838`／`sort-key.js 4515`／`prefs.js 5000`／`yandere.js 4923`／`danbooru.js 2478`／`routes.js 4014`／`main.js 19888` —— 七项全部一致，无夸大或缩报。

### 2.2 377→375 减掉的是哪两个文件

```text
$ for p in src/server/platform/adapters/posted-at.js src/server/waterfall/services.js \
           src/server/crawl/startup.js tests/integration/waterfall/_waterfall-fixture.js; do
    printf "%-52s PLAN_LITERAL_HITS=%s EXISTS=%s\n" "$p" "$(grep -c "$(basename $p)" artifacts/B05/construction-plan.md)" \
      "$([ -f "$p" ] && echo yes || echo no)"; done
src/server/crawl/startup.js                          PLAN_LITERAL_HITS=0 EXISTS=yes
tests/integration/waterfall/_waterfall-fixture.js    PLAN_LITERAL_HITS=0 EXISTS=yes
src/server/platform/adapters/posted-at.js            PLAN_LITERAL_HITS=0 EXISTS=no
src/server/waterfall/services.js                     PLAN_LITERAL_HITS=0 EXISTS=no
```

- 减掉的第 1 件：`src/server/platform/adapters/posted-at.js`（原 1109 B）。职责＝`toPostedAtMs` 日期单位换算，去向＝`src/server/platform/adapters/yandere.js:22`（单一权威，danbooru 沿 konachan 先例跨适配器 import，见 `danbooru.js:7`）。
- 减掉的第 2 件：`src/server/waterfall/services.js`（原 1292 B）。职责＝瀑布流域内装配序列，去向＝`src/server/waterfall/routes.js`（方案 §3.1 已批准的 9 文件之一；其「被谁调用」列本就写明 repository/view/reveal 的消费方是 routes.js）。
- 377 − 2 = 375，与 `CODE_FILES 359 → 357` 同口径，账实相符。

### 2.3 有没有靠删测试或删实现来消 R03

没有。测试文件数不变、用例数反增：

```text
$ for f in tests/unit/waterfall/{filter,paging,sort-key}.test.js \
           tests/integration/waterfall/{binding,prefs-restart,routes,sort-key,view}.test.js; do
    printf "%-52s %s\n" "$f" "$(grep -c '^test(' "$f")"; done
tests/unit/waterfall/filter.test.js                  3
tests/unit/waterfall/paging.test.js                  3
tests/unit/waterfall/sort-key.test.js                7
tests/integration/waterfall/binding.test.js          1
tests/integration/waterfall/prefs-restart.test.js    2
tests/integration/waterfall/routes.test.js           2
tests/integration/waterfall/sort-key.test.js         1
tests/integration/waterfall/view.test.js             15
TOTAL=34
```

B05 域内 34 个用例，其中 3 个是本轮新增（`view.test.js` 的 `642 再访问回填…`、`R02 展示来源取值…`，`sort-key.test.js` 的 `R02 来源行选择…`）；全量用例 834（二审 r1 口径）→ 837（本轮口径），增量 +3 与新增用例数一致。**删掉的两件都是实现文件，且职责各有明确落点**；没有以删测试、删实现的方式换取 R03 表面清零——正相反，R03 只清了两件，另两件仍在。

---

## ③ R01—R04 逐条红→绿（本席自建夹具，不用作者探针输出）

红态一律用 Node 解析钩子把目标模块重定向到本席在 `D:/tmp/` 构造的「改前形态」副本，**不改 `src/` 一个字节**；绿态跑真实候选。同一夹具、同一夹具数据、只换一个模块，红绿可比。

### R01 · 既有来源记录收不到已成功取得的真实上传日期（seq 642/667）

红态构造：把 `admission.js` 的 116—118 行（`existing && record.postedAt != null` 的 `UPDATE work_source SET posted_at`）整块删除，其余逐字保留，经 `--import` 钩子把 `/platform/works/admission.js` 重定向到该副本。

```text
$ node --import file:///D:/tmp/b05-red-register.mjs D:/tmp/b05-r3-r01.mjs
PASS  ①首次无日期 → 存量行 posted_at=null  posted_at=null
FAIL  ②有日期再访问（revisited）→ 同行回填  revisited=1 posted_at=null
FAIL  ③版本变化（versioned）→ 仍回填  versioned=1 posted_at=null
FAIL  ④无日期再访问 → 不清空既有值  revisited=1 posted_at=null
PASS  ⑤ work_source 仍只有 1 行（非删旧插新）  rows=1
FAIL  ⑥ pagesPending 共同入口也回填  result=work_linked_page_pending posted_at=null (before=null)
FAIL  ⑦ pagesPending 无日期 → 保留既有值  posted_at=null
```

绿态（真实候选，同一夹具）：

```text
$ node D:/tmp/b05-r3-r01.mjs
PASS  ①首次无日期 → 存量行 posted_at=null  posted_at=null
PASS  ②有日期再访问（revisited）→ 同行回填  revisited=1 posted_at=1700000100000
PASS  ③版本变化（versioned）→ 仍回填  versioned=1 posted_at=1700000200000
PASS  ④无日期再访问 → 不清空既有值  revisited=1 posted_at=1700000200000
PASS  ⑤ work_source 仍只有 1 行（非删旧插新）  rows=1
PASS  ⑥ pagesPending 共同入口也回填  result=work_linked_page_pending posted_at=1700000300000 (before=1700000200000)
PASS  ⑦ pagesPending 无日期 → 保留既有值  posted_at=1700000300000
EXIT=0
```

生产链真实性：夹具走 `fakeMoebooru`（真 HTTP 假站）→ `createMoebooruClient`（真适配器）→ `createRecordFetcher` → `createBackfill` → `admitSourceRecord`，不向末端补日期。三种情形全部覆盖：**再访问（revisited）**、**版本变化（versioned）**、**无日期不清空**；另加作者用例未覆盖的 `pagesPending` 共同入口（⑥⑦），证明回填落在「分支分派之前」而非某一个分支内。⑤ 证明修法是同行回填（UPDATE），不是删旧插新——`work_source` 始终 1 行。

实现位置：`src/server/platform/works/admission.js:116-118`（整改报告写 `:115-117`，行号偏一行，见 §⑦ O-r3-4）。唯一 INSERT 仍只有一处（`:49`），写者未增加。

### R02 · 展示来源取值消费可用来源行（seq 642/666/667）

红态构造：把 `sort-key.js` 的 `selectedRowOf` 里 `&& row.status !== 'unavailable_confirmed'` 去掉（恢复二审所指的「不带有效性条件的行查找」），其余逐字保留。

```text
$ node --import file:///D:/tmp/b05-red-sk-register.mjs D:/tmp/b05-r3-r02.mjs
PASS  A0 展示来源＝Y（P 与 Y11 均失效）  displaySource=Y
FAIL  A1 postedAtOf 取可用行 Y22 的 50  postedAt=100
FAIL  A2 sourcePidOf 取可用行 Y22 的 22  sourcePid=11
PASS  A3 旧逻辑（find 无有效性）会取失效行 Y11 → 红  old postedAt=100 pid=11
FAIL  A4 排序按可用行日期：A(50) 在 B(60) 前  order=[2,1]
FAIL  A5 卡片来源行如实保留 3 行（读取不丢历史）  rows=1
PASS  C0 展示来源＝P  displaySource=P
FAIL  C1 取可用 P 行（500/900）而非失效 P 行（1/1）  postedAt=1 pid=1
PASS  D0 全失效 → 展示来源 null
PASS  D1 全失效 → 日期/ID 均 null（不取失效行）
FAIL  E 两消费者对同一输入取同一行
```

绿态（真实候选）：

```text
$ node D:/tmp/b05-r3-r02.mjs
PASS  A0 展示来源＝Y（P 与 Y11 均失效）  displaySource=Y
PASS  A1 postedAtOf 取可用行 Y22 的 50  postedAt=50
PASS  A2 sourcePidOf 取可用行 Y22 的 22  sourcePid=22
PASS  A3 旧逻辑（find 无有效性）会取失效行 Y11 → 红  old postedAt=100 pid=11
PASS  A4 排序按可用行日期：A(50) 在 B(60) 前  order=[1,2]
PASS  A5 卡片来源行如实保留 3 行（读取不丢历史）  rows=3
PASS  C0 展示来源＝P  displaySource=P
PASS  C1 取可用 P 行（500/900）而非失效 P 行（1/1）  postedAt=500 pid=900
PASS  D0 全失效 → 展示来源 null
PASS  D1 全失效 → 日期/ID 均 null（不取失效行）
PASS  E 两消费者对同一输入取同一行
EXIT=0
```

夹具即二审要求的「P 行失效＋两行同平台 Y」：A 组＝P 失效 + Y11 失效 + Y22 有效；C 组＝P 有失效行（1/1）与有效行（500/900）并存；D 组＝全失效。A3 是自证红：同一夹具上「不带有效性条件的 find」确实取到失效行（100/11），说明红态并非本席构造失真。

**不是「二次排序」式修法**：`selectedRowOf` 是唯一选择函数（`sort-key.js:18-20`），`postedAtOf`（`:24-27`）与 `sourcePidOf`（`:32-35`）都只调它，比较器本体未加任何补偿分支。E 组直接断言两消费者对同一输入取同一行——把「同一事实两处判定」收成一处，符合第 5 项而非绕行。A5 在红态显示 `rows=1` 是夹具索引耦合（A4 序反后 `items[0]` 换了卡），不作红判据，已在 §⑦ O-r3-6 说明。

### R03 · 四个新增路径在固定方案文件清单外 —— 未闭环

整改后实际清单与逐文件字节：

```text
$ ls -l src/server/waterfall/ | awk 'NR>1 {printf "%6d %s\n", $5, $9}'
  2154 filter.js
  1564 paging.js
  5000 prefs.js
  4935 repository.js
  1189 reveal.js
  4014 routes.js
  3890 snapshot.js
  4515 sort-key.js
  3603 view.js
```

`waterfall/` 恰好等于方案 §3.1 批准的 9 文件，`posted-at.js`、`services.js` 均已不在。**但两件仍在清单外，且方案零变更：**

| 路径 | 字节 | 方案字面命中 | 存续 | 处置 |
|---|---:|---:|---|---|
| `src/server/crawl/startup.js` | 1317 | 0 | 在 | 报告 §R03-3 提案，方案未改 |
| `tests/integration/waterfall/_waterfall-fixture.js` | 4631 | 0 | 在 | 报告 §R03-4 提案，方案未改 |

```text
$ grep -n "startup" artifacts/B05/construction-plan.md
（0 命中）
$ grep -n "_waterfall-fixture" artifacts/B05/construction-plan.md
（0 命中）
$ stat -c '%y %n' artifacts/B05/construction-plan.md
2026-11-15 16:10:56.646389600 +0800 artifacts/B05/construction-plan.md
```

方案 mtime 停在 16:10:56，早于本轮整改（19:17—19:19），即**方案文件本身一个字没动**。方案 §3.1 模块表（`:133-142`）只有那 9 行；§14.2 测试清单（`:678-716`）列 9 个 `T/I` 测试文件与 `tests/e2e/fixtures/waterfall-env.js`，没有 `_waterfall-fixture.js`。

整改报告 §R03-3／§R03-4 虽以「最小方案范围变更提案」为题、并给出路径／职责／预算／调用方／组合根预拆五要素，但它仍是**整改报告内部的一节**——这正是二审 r1 与本次派单都点名排除的「报告自述」。二审 r1 原话是「需另经内容层方案范围变更审查……不能仅改交活报告声称清单一致」。作者没有声称清单一致（这点是诚实的：`PLAN_LITERAL_HITS=0` 如实打印），但「另经审查」这一动作没有发生，方案也没有被改。

另有一处加重：`src/server/main.js:268-269` 把报告文件当作结构决策的权威指针写进了产品代码——

```text
268: // 启动轮登记与恢复编排（B04 seq 614/616/621/628/631）：组合根字节已满，经 R03 字节测算
269: // 折回不可行，保留域内文件 crawl/startup.js（方案范围变更提案见 m1-fix-r2.md R03）。
```

代码注释指向一份会被后续轮次取代的审核报告，属第 5 项「同一事实多处表示」的轻度违例，记 §⑦ O-r3-3。

**折回不可行这件事本身，本席独立复算了：结论成立，但数字不对。** 用与作者同型的折叠（`createCrawlStartup({...})` 调用点改为内联 `{ register() {...} }`，`decideFetchMode` 并入既有 `./crawl/scope.js` 导入行，去掉新加的两行注释）：

```text
$ node D:/tmp/b05-fold.cjs && node --check D:/tmp/b05-fold-main.js
ORIG_MAIN=19888
STARTUP=1317
FOLDED_MAIN=20056
OVER_20K=56
SYNTAX_OK
```

即折回后 **20056 B，超限 56 B**，不是报告所称的 `20684 B`（超限 684 B），两者差 628 B。结论方向一致（都 > 20000，且不允许压缩），但**提案的核心量化前提是错的**，余量从「684 B」缩到「56 B」——这恰恰说明该结构决策必须落进方案、用可复算的数字固定，而不是留在一份会被覆盖的报告里。本席不复现作者数字，也不据作者数字判 R03。

**R03 判定：未闭环（1 个阻断）。** 关闭条件只需两件事，且都不需要改产品代码：① 把 §R03-3／§R03-4 的两条登记写成**方案范围变更的正式提案**（独立产物，或直接改方案 §3.1／§14.2），走方案自己的内容层审查；② 提案里的折回字节用可复算口径（本席给 20056 B；若作者坚持 20684 B，须给出与该数字一致的折叠代码）。

### R04 · 删除内部不可达分支，保留外部契约（seq 648）

红态构造：把 `prefs.js` 的两处冗余恢复（`typeof action !== 'string' ||` 与 `default: throw invalid('pref_not_found')`）。

```text
$ node D:/tmp/b05-r3-r04.mjs
INFO  红态 validatePrefValue('unknown_key') → throw status=400 code=undefined
INFO  绿态 validatePrefValue('unknown_key') → return undefined
PASS  R04-a 绿态未知键不再抛 pref_not_found（内部不可达分支已删）  return undefined
PASS  R04-b 红态未知键走 default 分支抛出（且状态码 400 而非 404，故旧分支本身也不守外部契约）  throw status=400 code=undefined
PASS  R04-c 上游 checkKey 仍以 404 pref_not_found 拦未知键
PASS  R04-d validatePrefValue 生产调用点唯一（task-routes.js:64）
EXIT=0
```

两处删除均已落地并可从源码复核：`prefs.js:62` 现为 `if (action.trim() === '')`（无 `typeof`）；`:68-69` 是说明注释而非 `default` 分支。顺带查清一件二审没写的事：旧 `default` 分支抛的是 `invalid()`，而 `invalid()`（`:27-29`）恒设 `status: 400`——所以那条分支即便可达，返回的也是 **400 配 pref_not_found 文案**，本就不守 404 契约。删它不只是删冗余，还消掉了一个错误状态码的潜在来源。

外部契约未受损：

```text
$ node --test tests/integration/waterfall/prefs-restart.test.js
✔ 648 重启恢复筛选模式与白名单按键值校验 (86.147ms)
✔ 651 位置锚点 (77.0493ms)
ℹ tests 2
ℹ pass 2
ℹ fail 0
```

该用例 `:38` 仍是端点级断言 `put.handler({ params: { key: 'unknown_key' } … })` 抛 `status === 404`；上游 `crawl/task-routes.js:23` 仍 `fail(404, 'pref_not_found')`，`:64` 仍是 `validatePrefValue` 的唯一生产调用点。全仓 `grep -rn "pref_not_found\|typeof action" src/ tests/` 现在只剩上游那一处与 `tests/e2e/dashboard/results-restart.spec.js:20`，无残留。

---

## ④ 受影响 seq 重判（本轮改动的义务段）

判据只认 `D:/tmp/b05-m1-obligations.md`（`EXPECTED=39 EXTRACTED=39`）的义务段原文；状态只回答「该义务段现在是否已有可运行证据」。未受本轮改动影响的其余 30 条沿用 r2 分档，不重述。

| seq | 义务段要点（原文摘） | 本轮证据 | 重判 |
|---|---|---|---|
| 642 | 按原来源平台实际上传日期、旧图优先有链；`posted_at` 由 B02 采集 | `T/U sort-key::642 上传日期非created_at`；`T/I view::642 posted_at 写入链`；`T/I view::642 再访问回填真实上传日期`；本席 R01 红→绿 7/7（含 pagesPending 共同入口） | **已实现** |
| 643 | 多来源取优先选中来源时间信息、图片来源 P>Y>D 有链（B05-R6） | `T/I sort-key::643 展示来源PYD（含 B05-R6）`；R02 绿态不改变平台选择语义（A0/C0/D0 三组展示来源判定不变） | **已实现**（image 维；名称/标签维随 M2，报告已登记） |
| 647 | 同 PID 合格多页 p0/p1 连续、一页一卡；遇相似簇按 676 优先 | `T/U sort-key::647 p0p1连续与簇优先` 仅覆盖页序（沿二审 O3）；簇段＝`SIM/CLUS:clusterPriority`，随 M5 | **部分**（页序已实现；簇优先未实现，归属 M5/676） |
| 648 | 重启恢复上次严格/宽松模式有链；与页码回第 1 页分账 | `T/I prefs-restart::648` 绿；端点未知键 404 断言 `:38` 绿；R04 两处冗余已删且契约未损 | **已实现** |
| 650 | 普通后台更新以当前浏览作品为锚点保位有链 | `T/I view::650 后台更新保位`（含跨页 `items` 断言）；浏览器侧 `WW/WP:onBackgroundUpdate` 随前端里程碑 | **部分**（服务端锚点保位已实现；前端接线未交付） |
| 651 | 重启优先回到上次浏览作品附近有链（锚点键持久） | `T/I prefs-restart::651 位置锚点` 绿（存储级）；方案指定证据 `T/E waterfall.spec.js::651 重启回到上次附近` 尚未交付 | **部分**（存储已实现；浏览器附近恢复未交付） |
| 666 | 平台内按作品 ID 旧到新、跨平台同时间 P>Y>D 有链 | `T/U sort-key::666 平台内ID序与PYD并列`；`T/I view::666 平台内ID序（入库顺序与平台ID序相反）`；R02 后并列键取可用行 | **已实现** |
| 667 | 全局排序唯一权威：发布时间旧→新、同时间 P>Y>D、作品 ID 稳定；有生产调用链 | `T/U sort-key::667 全局旧到新PYD稳定ID`；`T/I view::667 生产调用链`；R01 回填使该键在再访问后可变正确 | **已实现** |
| 672 | 普通批次更新保位有链；整轮重排例外随 688 | `T/I view::672 普通批次更新保位（整轮重排例外随 688/M5）` | **部分**（整轮重排例外随 688/M5） |

汇总：本轮重判 9 行＝**已实现 5（642/643/648/666/667）／部分 4（647/650/651/672）／FAIL 0**。与 r2 相比，642 由「部分」升「已实现」（R01 补齐再访问/版本变化/无日期三态），其余分档未变。R03 不落在任何 seq 上，它是最高要求 2 的结构项；R04 落在 648 的「白名单值校验」义务段内，已随该行判「已实现」。

---

## ⑤ I3 改动面消费端反证（实跑原文）

### 5.1 全量测试（命令口径随证据注明）

```text
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 837
ℹ pass 836
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
EXIT=0
```

该命令即 `package.json:13` 的 `test` 脚本口径（`tests/unit`、`tests/integration` 两个 glob，共 134 个 `.test.js`，本席用 `find` 核过件数）。与二审 r1 的 O2 一致：总数必须带命令读，不得跨口径叠加（r1 记 834、本轮 837，差 3 恰为本轮新增用例）。

补充说明：本席早期曾用未加 glob 的裸 `node --test` 得到过 928 一档，该次发现范围与 `test` 脚本不一致，**本轮不引用该数字作证据**。

### 5.2 四支校验器

```text
$ node tools/verify-batch-plan.mjs
PASS V1–V7                                          [EXIT=0]
$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）           [EXIT=0]
$ node tools/verify-batch-table.mjs B05
统计：（待填） 153
PASS BATCH-TABLE B05                                [EXIT=0]
$ node tools/verify-readers.mjs
TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:48)  src=0 tests=5
PASS ZERO-READER keys=856                           [EXIT=0]
```

`keys=856`（r2 为 858），差额 2 与删除的两个实现文件同数，方向自洽。`BATCH-TABLE B05` 的「（待填）153」＝账目尚未回填，属预期（`fill.json` 不存在，见 5.4），不是缺漏。

### 5.3 体积与代码文件数

```text
$ find src tests -type f \( -name '*.js' … -name '*.html' \) -size +20000c
（无输出）
COUNT_GT20K=0
CODE_FILES=357
```

### 5.4 账目未被本轮改动

```text
$ sha256sum ledger/README.md ledger/SCHEDULE.md artifacts/B05/rule-table.md artifacts/B05/construction-plan.md
1295c369bbc52442 *ledger/README.md
a1831751d22df99d *ledger/SCHEDULE.md
b43b7d961d16f093 *artifacts/B05/rule-table.md
484d5c4b9a28d89a *artifacts/B05/construction-plan.md
$ ls -la artifacts/B05/fill.json
ls: cannot access 'artifacts/B05/fill.json': No such file or directory
$ grep -c "（待填）" artifacts/B05/rule-table.md
153
```

`rule-table.md` 与 `construction-plan.md` 的哈希与 r2 记录一致（`b43b7d96…`／`484d5c4b…`）；`ledger/` 两份 mtime 为 10:05:42／09:58:14，均远早于本轮窗口；`fill.json` 不存在，`rule-table.md` 153 行仍为「（待填）」。**没有把 642／648 等行提前记为已实现。**

### 5.5 候选指纹（收工）

```text
$ node D:/tmp/b05-fp.cjs
FILE=375 BYTES=24853
SHA=703c6750d65975752b8ff4707befe1e4db4255bd54a91479f10c17279506d32e
```

与开工一致，本轮审核未触碰 `src/`、`tests/`。

---

## ⑥ I4 增量资格

| 判定项 | 结论 | 根据 |
|---|---|---|
| 候选同源 | 是 | 整改前 `32203ae5…` → 整改后 `703c6750…`，本轮审核对象即该候选，无二次提交 |
| 范围同域 | 是 | 11 个改动文件全部落在 M1 已审模块（`waterfall/*`、`platform/works/admission.js`、`platform/adapters/*`、`crawl/startup.js`、`main.js` 与对应测试），无新增功能面、无新增端点、无新增公开符号（`verify-readers` keys 只减不增） |
| 契约面 | 未变 | 四个端点、`validatePrefValue` 签名、`buildView`／`freeze` 签名均未改；R04 删的是内部不可达分支，端点 404 契约仍由上游 `checkKey` 保证并有绿测 |
| 红→绿可复现 | 是 | R01／R02／R04 均由本席以「只换一个模块」的对照夹具跑出红与绿；R03 的红（清单外＋方案 0 命中）与现状同形，未变绿 |
| 增量资格结论 | **成立** | 本轮属同一 M1 范围内的增量整改，可按增量口径审；因 R03 未闭环，下一轮仍按增量处理，范围应收窄为 R03 单点及其波及（方案登记 + 折回字节口径），不必重跑全量功能面 |

---

## ⑦ 观察项（不计入阻断数）

- **O-r3-1｜折回字节数对不上。** 整改报告称折回后 `main.js = 20684 B`（超限 684 B），本席按同型折叠实算 **20056 B**（超限 56 B），差 628 B。结论方向一致（均 > 20000），但提案的量化前提失真，且真实余量只有 56 B——这会让「折回不可行」的论证比报告所述脆弱得多。报告须订正数字或给出与该数字一致的折叠代码。
- **O-r3-2｜`crawl/startup.js` 改动未申报。** 报告改动表 10 件，实际 11 件（见 §2.1）。差额文件本轮只改头注释，属记录层，不影响行为；但申报表应补齐，否则「申报 vs 实际」无法机械对账。
- **O-r3-3｜产品代码注释把审核报告当权威指针。** `main.js:268-269` 写「方案范围变更提案见 m1-fix-r2.md R03」。报告会被下一轮整改取代，代码注释随之失效；结构决策的权威应只有方案一处（第 5 项）。建议在 R03 闭环时一并改为指向方案条目。
- **O-r3-4｜行号偏一。** 报告写 `admission.js:115-117`，实际回填块为 `:116-118`（`:112-115` 是注释）。不影响判读，回填时按实际行号写。
- **O-r3-5｜报告内 642 的实现位置已失效（回填前必改）。** `artifacts/B05/m1-report.md:30` 仍写 `platform/adapters/posted-at.js#toPostedAtMs`，该文件本轮已删除，实际宿主为 `platform/adapters/yandere.js:22`。账目尚未回填（`fill.json` 不存在、`rule-table.md` 153 行待填），暂无污染，但回填时若照抄该行会把实现位置记到不存在的文件上。同段 `:163` 的「r1 改判」说明仍在，O-r2-1 的定性问题已解决一半。
- **O-r3-6｜R02 夹具 A5 与 A4 索引耦合。** 红态 A5 显示 `rows=1`，是因 A4 序反后 `items[0]` 取到了另一张卡，不是「来源行被删」。A5 只作绿态正向断言（`rows=3`），不作红判据；后续若要复用该夹具，应改成按 workId 取卡。
- **O-r3-7｜测试总数三种口径。** 二审 r1 记 834（`test` 脚本 glob）、本轮 837（同口径，+3 新增）、本席早期裸 `node --test` 曾得 928（发现范围不同）。三者不可混用；本报告只认 837 及其命令。
- **O-r3-8｜651 的证据指针仍是 e2e。** 义务表指定 `T/E waterfall.spec.js::651 重启回到上次附近`，当前只有 `T/I prefs-restart::651 位置锚点`（存储级）。沿二审 O3，不得以存储级用例代替浏览器附近恢复；本席据此判「部分」。
- **O-r3-9｜本席没验证到的。** ① 未跑 e2e／Playwright（本轮无前端改动，且 `test:e2e` 不在 `test` 脚本内）；② 未在真实浏览器里验证 650／651 的滚动行为；③ 未复核 B02 侧 `recordFetcher` 对 `postedAt` 的透传在**其它平台适配器**（pixiv）上的行为，只验了 Moebooru 链；④ 未审计 `main.js` 全量装配顺序是否与方案 §2.4 逐行一致，只核了 `createWaterfallRoutes` 与 `createCrawlStartup` 两个调用点。

---

## ⑧ 五项最高要求逐项认定

| 最高要求 | 认定 | 根据 |
|---|---|---|
| 1 功能完整 | **满足**（就本轮范围） | R01／R02／R04 三条红→绿均由本席复现；受影响 9 行重判＝已实现 5／部分 4／FAIL 0，部分行均有明确归属（647→M5/676、650/651→前端、672→688）；未受影响的 30 行沿用 r2 分档。本批服务端义务段无新缺漏 |
| 2 模块化 | **不满足（阻断）** | 两件清单外文件仍在（`crawl/startup.js` 1317 B、`_waterfall-fixture.js` 4631 B），方案 §3.1／§14.2 零命中且方案文件零变更；「方案阶段按功能预拆、施工不得产出清单外文件」这一条未成立。分层与体积本身通过（`COUNT_GT20K=0`、无跨 UI 反向 import） |
| 3 禁止补丁套补丁 | **满足** | 回填落在既有唯一写者的事务内、唯一 INSERT 未增（`admission.js:49`）；可用行选择收成单一函数 `selectedRowOf`，比较器无补偿分支；两处折回沿既有边界（yandere 单点、routes 域内装配），未造新层 |
| 4 禁止给不存在的东西加判定 | **满足** | 两处冗余（`typeof action`、`default: pref_not_found`）已删且不补假调用方；端点 404 契约仍由上游 `checkKey` 承担并有绿测；本轮未新增无调用方的公开面（`keys` 856 只减不增） |
| 5 修改空间、单一事实 | **基本满足** | 642 的日期事实现在只有一处取值（`selectedRowOf`）；648 的键域事实只有一处（`checkKey`）。轻度违例：`main.js:268-269` 把结构决策的依据指向审核报告，形成第二处表示（O-r3-3），随 R03 一并修 |

**阻断计数：1**（最高要求 2 · R03）。

---

## ⑨ 末行

R01／R02／R04 关闭；R03 未关闭——方案范围变更仍是报告自述，方案文件零变更，且折回字节数不可复现。

FIRST_REVIEW: FAIL/1
