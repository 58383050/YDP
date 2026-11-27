PLAN_SHA=acad318d235fa4054bf2869b2e2f09eb11daec69788984eb1bd3d8d1dd8ffe79

# B05M5 方案整改 r8

对象：`artifacts/B05/m5-plan.md`。依据：二审增量 r9 `FAIL/10`（F01—F10）；一审增量 r9 `PASS`。

本轮不新增章节、不增删行：正文仍 947 行，全部既有 `:行号` 交叉引用保持有效。每条事实只保留一处权威，其余处只引用权威行号。

## 0 字节链与逆替换复算

| 项 | 整改前 | 整改后 |
|---|---|---|
| 整文件字节 | 304421 | 311850 |
| 整文件 SHA-256 | `68c85872f29f3b4569921f39a1250506a83f4351df67a6271de81c88b129b885` | `acad318d235fa4054bf2869b2e2f09eb11daec69788984eb1bd3d8d1dd8ffe79` |
| 正文口径字节 | 304303 | 311732 |
| 正文口径行数 | 945 | 945 |
| 正文口径 SHA-256 | `61bae6c873fd38e2a0fee3ebd5762c5374cad72a5793193a40bebba949a54a50` | `f053ff2a0163703641153658ee6bde6fb3f7542c00d60a874d0cda2ceaece83f` |

正文口径＝去掉末行 `M5_PLAN:` 及其前导 CRLF；末行自报已同步为：

```
M5_PLAN: PASS-READY bytes=311732 lines=945 sha256=f053ff2a0163703641153658ee6bde6fb3f7542c00d60a874d0cda2ceaece83f
```

复算命令与输出：

```
> node artifacts/B05/m5/r8-apply.mjs
{"before":{"bytes":304421,"sha256":"68c85872f29f3b4569921f39a1250506a83f4351df67a6271de81c88b129b885"},"after":{"bytes":311850,"sha256":"acad318d235fa4054bf2869b2e2f09eb11daec69788984eb1bd3d8d1dd8ffe79","bodyBytes":311732,"bodyLines":945,"bodySha":"f053ff2a0163703641153658ee6bde6fb3f7542c00d60a874d0cda2ceaece83f"},"edits":95,"globalHits":38,"reverse":"PASS"}
```

逆替换证明：脚本从整改前快照读取，按「行内替换逆序撤销 → 按逐行记录的原 `:419` 出现次数把 `:566` 还原为 `:419`」重建，结果与快照**逐字节相等**才输出 `reverse:"PASS"`；否则中止。全量旧/新子串清单在 `artifacts/B05/m5/r8-applied.json`（95 处行内替换＋38 处 `:419→:566` 引用转换）；除 92 条正文行与末行指纹外，其余行逐字节未变。

整改前快照：`artifacts/B05/m5/r8-before.md`（304421 B／`68c85872…b129b885`），供逆替换复算。

说明：方案正文没有首行 `PLAN_SHA=`；该行历来由审核报告首行承载。本轮报告首行即新整文件 SHA；方案自身末行指纹同步更新，未用新增首行破坏既有行号引用。

## 1 逐条整改

### F01 · 755 归属与既有 refresh 入口

- **唯一权威**：`:458–469`（`DPY/REPO:listMarkers` 注释块）。`:458` 明确「唯一定义与归属」：本批＝视图筛选＋refresh 入口；补扫执行段＝@B04 既有；@B06 封面供货不改变 755 归属。`:465–468` 明确：视图刷新恒走既有 `viewId` 路径并返回 200/视图结果；仅 `submitCacheRescan` 已注入时追加缓存补扫，未注入时零提交、零 kick。
- **其余改为引用**：`:32`（§1 行只引用 §2.2）、`:628`（撤出范围只引用 755 权威并声明 refresh 不在撤出范围）、`:739`（路由行引用 755 路径②）、`:892`（测试行只引用，4 次命中均为测试名/引用，不再复述归属）。
- **`rg` 命中标注**：`32` 引用；`458` 权威；`463` 权威块内（两条进入候选路径）；`628` 引用；`739` 引用；`892` 四次均为测试名/引用。
- **可跑断言**：`node artifacts/B05/m5/r8-assertions.mjs` → `F01 755_hits=9 authority=458 refs=32,739,892 crawl_engine_unavailable=0 refresh_observable=1`。正文含「只要有 `viewId` 就沿既有 refresh 返回 200 与视图结果，绝不因封面/引擎未就位返回 503」；`crawl_engine_unavailable` 全文 0 命中。
- **改动行**：`32,458,465,467,468,628,739,892`。
- **五项**：①功能完整＝无封面供货时 refresh 仍可观测（断言 1）；②模块化＝755 只读视图事实，crawl 侧不读 marker，无新状态；③单一权威＝归属只在 458 块定义；④无谓判定＝删掉 refresh 503 旁路，不保留兼容层；⑤修改空间＝其余四处均为引用。

### F02 · aligned 命中具名导出结构

- **唯一权威**：`:145` `alignedHitOf(metrics) -> { hit:boolean, alignment:{ source, window, coverage } | null }`；`:151` metrics 只存度量位置 `source/window`，不存 hit；`:146`／`:152` `comparePair` 只回 `'match'|'no_match'` 字符串。
- **其余改为引用**：`:870` 的 `'681 指纹覆盖'` 只读 `alignedHitOf(metrics)` 的 `hit`／`alignment.window`／`coverage`；不再要求 `comparePair` 携带命中字段；`:147` 导出面、`:148`／`:150` 判定列同步为 `decideAligned(...).hit`。
- **可跑断言**：`F02 hit=true window=4 miss=false null=true comparePair=string-only`。同一结构：aligned 命中 `hit=true` 且窗口为 4 元组；未命中 `hit=false`、`alignment=null`；`comparePair` 只回字符串。
- **改动行**：`143,144,145,146,147,148,150,151,152,870`。
- **五项**：①功能完整＝681 命中字段有唯一公开出口；②模块化＝比较器纯函数，导出结构不读 DB/配置；③单一权威＝`alignedHitOf` 一处产生 hit/window；④无谓判定＝metrics 不再重复存 hit/coverage；⑤修改空间＝870 只读该结构。

### F03 · 无账号事实的零落账与 POST 返回结构

- **唯一权威**：`:515` POST 成功返回 `{ computationId, decisionSeq, results:[{ artistId, platform, status, failedAccountUids }] }`；未注入 `accountBoundaryOf` 时 503 `dpy_account_provider_unavailable`，零 computation／target／账号结果／marker。`:628` 保留交付只在「已注入 `accountBoundaryOf`」时含 target 落账；`accountBoundaryOf` 的 `{ ok:boolean, reason?:string }` 只在 `:496` 定义一次。
- **其余改为引用**：`:29`、`:806`、`:836`、`:853` 只引用 §2.2 步骤 5；`:889` 断言只按 §2.3 定义校验，不复述返回结构，也不把 `{ok,reason?}` 放进 POST 响应。
- **可跑断言**：`F03 ledger_without_provider=0 provider_shape_defs=1 post_keys=computationId/decisionSeq/results`。`rg -n -o "\{ ?ok:boolean, reason\?:string ?\}"` 仅 `496` 一处。
- **改动行**：`29,515,628,806,836,853,889`。
- **五项**：①功能完整＝无账号事实零计算零落账；②模块化＝提供方内层返回不进 HTTP 合同；③单一权威＝响应结构只在 515；④无谓判定＝删掉 889 的伪结构断言；⑤修改空间＝缺口登记行只引用一处。

### F04 · orderProjection 构造次序与单一比较域

- **唯一权威**：`:333` `createWaterfallOrder({ repository, prefs, priority, siteOriginOf, markers })` 为唯一签名；`:112–115` 阶段 0 先建 018 repository，阶段 A 由 foundation 一次构造并持有 `prefs`（`createUiPrefs(db)`）、`priority`（`createPriorityResolver(db)`）、`siteOriginOf`（adapterRegistry 既有导出）、`markers`（`dpyRepository.listMarkers`）；`:557` 组合根按同一次序装配。
- **其余改为引用**：`:114` 只引用 §2.1 WF/ORDER 签名；`:345` 声明 view 与 SIM/RUN 共用 foundation 的同一实例、禁止另建无筛选排序；`:747`／`:749`／`:816` 启动次序补 `createDpyFoundation` 与 `dpyFoundation`；`:557` 的 `createWaterfallView` 不再接收 prefs/priority/siteOriginOf/markers。
- **可跑断言**：`F04 hiddenB=false markerRemoved=true order_signature_lines=1`。隐藏 B 前后均 `[A,X]`，`orderChanged=false`；移除 marker 后 B 进入且顺序变化，证明真实 markers 参与同一比较域。`rg -n -o "prefs, priority, siteOriginOf, markers"` 仅 `333`。
- **改动行**：`112,113,114,115,116,333,337,345,557,747,749,816`。
- **五项**：①功能完整＝真实可见性输入进入同一构造点；②模块化＝foundation 组合根装配，无迟绑定/未登记状态；③单一权威＝只有一个 orderProjection 实例与一份签名；④无谓判定＝删掉隐藏页第二比较域；⑤修改空间＝view 不再持筛选/排序参数。

### F05 · 一轮只允许一次终局动作

- **唯一权威**：`:680` session.flush 串行链＋持久游标；`:701` 登记 `flushChain`、每画师 `completedSeq`、applied 订阅者与 notify sink；`:918` 完成事实消费同指该闸门。
- **其余改为引用**：`:684` 所有 mount／SSE／重连入口只调 `session.flush`；`:690` WaterfallPage 不持游标；`:707` 状态声明同指 session；`:880` 新增 `'684 双 flush 单次终局'`。
- **可跑断言**：`F05 start=4,4 actions=1 notifications=1 cursor=5`。两个入口从同一 `completedSeq=4` 起跑，串行后只有第一个处理 seq5，终局动作与 notify 各 1 次。
- **改动行**：`680,684,690,701,705,707,880,918`。
- **五项**：①功能完整＝重复 flush 不再二次重排/通知；②模块化＝会话串行门已登记，非组件隐状态；③单一权威＝一个 flushChain＋一个游标；④无谓判定＝不设第二去重表；⑤修改空间＝所有入口只调同一 flush。

### F06 · 唯一进度源＝live 投影

- **唯一权威**：`:287` 进度源＝`SIM/REPO:listLiveClusters({roundId})`；`:516` group 载荷 `clusterCount` 同源；`:677` A01 条目读 GET running 的 `clusters`；`:513` GET running 分支即 listLiveClusters。物化簇只服务持久化与完成，不参与进度口径。
- **其余改为引用**：`:286`／`:291–292` 只引用该源；`:877` 断言 running 期 A01 成员含 O/N 两页；`:881` `clusterCount` 来源改为 listLiveClusters。
- **可跑断言**：`F06 materialized=1 live=2 same=false a01=2`。物化簇只有 O，live 投影含 O/N，A01 读到 2（未 settle 的 N 可见）。
- **改动行**：`286,287,291,292,516,677,877,881`。
- **五项**：①功能完整＝未 settle 的 N 进入 A01；②模块化＝live 投影与物化共用 buildClusters 规则、不同输入范围；③单一权威＝进度只认 listLiveClusters；④无谓判定＝不再用物化簇充当进度；⑤修改空间＝事件与 GET 同源。

### F07 · 离页仍消费完成提示

- **唯一权威**：`:670–672` 会话级 `createSimilaritySession({ ..., notify })`，仅 `web/main.js` 构造一次；`:680–683` 完成消费、notify 与视图刷新分离；`:701` 会话状态登记；`:691`／`:751` 主入口创建并持有会话。
- **其余改为引用**：`:26` 改指 `similarity-session.js`；`:679` 范围判据用 session 的 `selectedArtists()`；`:684` 离开瀑布流页不退订、不停 flush；`:690`／`:758` WaterfallPage 只订阅 applied、卸载不退会话；`:752`／`:754`／`:791` 文件职责与预拆同步；`:880`／`:899`／`:900` 断言离页消费。
- **可跑断言**：`F07 mounted=false notify=1 refresh=0 cursor=5`。页面未挂载时完成事件仍被消费、notify 恰 1 次、游标推进；仅视图 refresh 被跳过。`rg "similarity-subscribe"` 0 命中。
- **改动行**：`26,670,671,672,679,680,681,683,684,690,691,701,705,707,751,752,754,758,791,880,885,899,900`。
- **五项**：①功能完整＝离页仍有完成提示；②模块化＝会话层消费、B08 只渲染、页面只刷新；③单一权威＝一条 SSE 订阅、一个 session；④无谓判定＝不把消费契约推给渲染方，不设页面去重；⑤修改空间＝页面卸载不影响会话。

### F08 · 恢复资格单一函数与多页 fail-fast

- **唯一权威**：`:566` `partialReleaseEligible`；`:564` 恢复入口明确持久分支为 `(a)∨(d)`；`:609`／`:611`／`:621`／`:623` 是同一函数的推导表/引用，不是第二判定。`:419` 是 `WF/FLT:applyBoundary` 边界筛选，`:621`／`:872` 明确它不得被引作资格判定。
- **多页边界**：`:546` 全部必要页对 completed 且无 failed 才 `ok=true`；`:550` 任一对抛错即停，但只有全部必要页对 completed 才可 ok，存在 failed 或未尝试对时整组不发布、不写成功回执——要么全对终态（全部 completed）、要么整组不发布。
- **可跑断言**：`F08 recovery=true derivation=true all_pairs_terminal_gate=1`。同一 `(a)=false/(d)=true` 事实在恢复与推导两处结果一致；`rg "只剩 (a)"` 0 命中。
- **改动行**：`546,550,564,566,621,872`；另 `:419→:566` 资格引用转换涉及 `94,97,166,386,561,611,617,697,732,923`（这些行只改引用，不改业务事实）。
- **五项**：①功能完整＝(a)/(d) 不再相反，多页末件不提前放行；②模块化＝恢复只调 gates 判定函数；③单一权威＝partialReleaseEligible 一处实现；④无谓判定＝删除「恢复只 (a)」的第二判据；⑤修改空间＝推导表只引用 :566。

### F09 · queued 自主再入

- **唯一权威**：`:569` 唯一退避定时器的触发条件＝failed_retryable 重扫、failed_retryable 任务**或可认领 queued 普通任务**；终止条件＝两者皆无；新增「queued 自主再入（F09）」段：重试预算耗尽回 queued 与 failed_retryable 同等触发同一定时器，到点开链 `claimNext` 认领；重启恢复不是常驻再入源。`:704` 状态行同步触发条件。
- **其余改为引用**：`:883` 新增 `'686 queued 任务自主再入'` 断言。
- **可跑断言**：`F09 state_in=queued recurse=false timer=true executed=1`。在 `STATE=queued; RECURSE=false` 下 TIMER 为真，且无用户交互时任务执行一次。
- **改动行**：`569,704,883`。
- **五项**：①功能完整＝queued 空窗有自主唤醒；②模块化＝仍只有一个 drain 定时器，无第二调度器；③单一权威＝触发/终止条件只在 :569；④无谓判定＝不新增轮询/常驻 tick；⑤修改空间＝重启恢复与常驻再入分离。

### F10 · 补扫遍历全部未尝试段

- **唯一权威**：`:394` `E`＝同画师、有 crawl_task 登记、早于 R 的**全部更早轮次集合**；`:395` 至少一轮有尝试且无成功回执即成立；`:402` `E1 真实失败／E2 未尝试／R 达标 ⇒ true`。`:628` 的 refresh/补扫入口只引用 `recoveryOf`，不重判、不以 R 达标跳过更早失败/未尝试段。
- **其余改为引用**：`:893` 断言改为「最近一轮 E2 未尝试但更早 E1 失败 ⇒ true；所有更早轮均无行才 false」。
- **可跑断言**：`F10 trio=true all_untried=false released_excluded=false`。三元组成立；全部未尝试为 false；已发布排除。
- **改动行**：`394,395,397,402,628,893`。
- **五项**：①功能完整＝跨过 E2 仍补回 E1 漏抓；②模块化＝recoveryOf 单一只读函数；③单一权威＝资格只在 recoveryOf；④无谓判定＝发布时间不参与；⑤修改空间＝入口只引用一套资格。

## 2 同步清单

本轮正文改动行（不含末行指纹 947）共 92 行：

```
26,29,32,94,97,112,113,114,115,116,143,144,145,146,147,148,150,151,152,166,
286,287,291,292,333,337,345,386,394,395,397,402,458,465,467,468,515,516,
546,550,557,561,564,566,569,611,617,621,628,670,671,672,677,679,680,681,
683,684,690,691,697,701,704,705,707,732,739,747,749,751,752,754,758,791,
806,816,836,853,870,872,877,880,881,883,885,889,892,893,899,900,918,923
```

末行 `947` 仅更新自报字节/行/SHA；`948` 为文件末尾空行，未改动。旧/新子串与逐行计数见 `artifacts/B05/m5/r8-applied.json`。

## 3 结构校验输出

```
> node artifacts/B05/m5/r8-assertions.mjs
STRUCT lines=947 bodyBytes=311732 bodyLines=945 fingerprint=OK
F01 755_hits=9 authority=458 refs=32,739,892 crawl_engine_unavailable=0 refresh_observable=1
F02 hit=true window=4 miss=false null=true comparePair=string-only
F03 ledger_without_provider=0 provider_shape_defs=1 post_keys=computationId/decisionSeq/results
F04 hiddenB=false markerRemoved=true order_signature_lines=1
F05 start=4,4 actions=1 notifications=1 cursor=5
F06 materialized=1 live=2 same=false a01=2
F07 mounted=false notify=1 refresh=0 cursor=5
F08 recovery=true derivation=true all_pairs_terminal_gate=1
F09 state_in=queued recurse=false timer=true executed=1
F10 trio=true all_untried=false released_excluded=false
```

引用计数：

```
> rg -n -o "prefs, priority, siteOriginOf, markers" artifacts/B05/m5-plan.md
333:prefs, priority, siteOriginOf, markers

> rg -n -o "\{ ?ok:boolean, reason\?:string ?\}" artifacts/B05/m5-plan.md
496:{ ok:boolean, reason?:string }

> rg -n -o "similarity-subscribe|crawl_engine_unavailable" artifacts/B05/m5-plan.md
（无输出）

> rg -n -o ":419" artifacts/B05/m5-plan.md
621::419
872::419
```

`:419` 余下两处均为「boundary 筛选、不是资格判定」的反向说明；资格引用统一为 `:566`。

## 4 五项总表态

1. **功能完整**：F01—F10 每条均有可跑断言与实际输出（§3），不把计划、散文或依赖供货写成已实现；@B06/@B04/@B08 的归属未改写。
2. **模块化**：新增会话状态全部登记在 §3（`:701`）；foundation 组合根一次注入；无 `extends`；相似域不深引用 view；B08 只渲染。
3. **禁止补丁套补丁**：755、orderProjection、partialReleaseEligible、进度源、完成闸门各只剩一处权威；删除 refresh 503 旁路，不保留兼容层。
4. **禁止给不存在的东西加判定**：删除第二个比较域、第二个进度源、第二个恢复判据、第二个去重表；未新增无调用方面。
5. **必须留下良好的修改空间**：不增删行，` :行号` 引用不漂移；同一事实一处定义，其余为引用；92 条改动行的同步清单与逆替换证据已给。

B05M5_REMEDIATION: DONE
