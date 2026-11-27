本轮结论为 **FAIL/13**。两份候选及代码 manifest 均一致；E09、E10、E11 的原红条件已消除，但首次全量审查发现 13 项方案阻断。以下判定针对方案能否推出实现与证据。

下文 `P` 指 [construction-plan.md](<D:/program files/tools/codeg-YDP/artifacts/B05/construction-plan.md>)，`R` 指 [plan-remediation-r3.md](<D:/program files/tools/codeg-YDP/artifacts/B05/plan-remediation-r3.md>)。

**候选复算**

开工、结束复算一致：

| 对象 | 实测字节 | 实测 SHA-256 |
|---|---:|---|
| construction-plan.md | 126613 | `1e3f31c89ff06254ada9d33b8f0f5db8ad48fd93a7fec73f49e4cc2a8ef97c64` |
| plan-remediation-r3.md | 13166 | `60d1c291695cc5ac744c1d1cc7c6941a4f2441ef90137ba93f8b04156d9bde85` |
| src＋tests manifest | 23570 | `de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe` |

`COUNT=355`，与派单相符，未发现方案期代码变化。

**C1 覆盖性：PASS**

自写解析脚本通过 `python -B -` 执行，分别解析 P §1.1、§7、§9 和规则表，实产：

```text
PLAN_ROWS=153 UNIQUE=153 RULE_ROWS=153 UNIQUE=153
PLAN_MINUS_RULE=[] RULE_MINUS_PLAN=[]
DUPLICATES=[] SHORT_ROWS=[]

B05-01 DECLARED=53 ACTUAL=53
B05-02 DECLARED=35 ACTUAL=35
B05-03 DECLARED=18 ACTUAL=18
B05-04 DECLARED=15 ACTUAL=15
B05-05 DECLARED=15 ACTUAL=15
B05-06 DECLARED=11 ACTUAL=11
B05-07 DECLARED=3 ACTUAL=3
B05-08 DECLARED=3 ACTUAL=3
SUBITEM_UNION=153 DIFF=[] OVERLAP=0

M1 DECLARED=39 ACTUAL=39
M2 DECLARED=25 ACTUAL=25
M3 DECLARED=41 ACTUAL=41
M4 DECLARED=18 ACTUAL=18
M5 DECLARED=28 ACTUAL=28
M6 DECLARED=2 ACTUAL=2
MILESTONE_UNION=153 DIFF=[]
PAIRWISE_OVERLAPS=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
```

本会话文件系统权限为只读，临时脚本未落 `D:/tmp/`；检查以内存脚本完成。

**C2 规则逐字与义务切分：FAIL，S01、S02**

先独立核对全部 153 条原文：

```text
TABLE_VS_LEDGER_TEXT 153 MISMATCH []
LEDGER_VS_02_ORIGINAL_RECORD 153 MISMATCH []
```

抽样方法：

```python
random.Random(20261115).sample(sorted(seq集合), 17)
```

随机结果：

```text
664,17,751,128,677,458,702,462,75,22,648,991,460,118,47,998,756
```

并入必抽 41、128、521、640、693 后，共 21 条；1065 属 B01 接收项，另行核对。

| seq | P 行 | 义务切分核对 |
|---:|---:|---|
| 17 | 322 | 无构图筛选，比例显示保留，方向相符 |
| 22 | 327 | 不新增评分筛选，相符 |
| 41 | 333 | **遗漏旧翻译实机复现等前置义务，见 S01** |
| 47 | 336 | 最近浏览历史取消，既有恢复机制保留，相符 |
| 75 | 340 | 不恢复未关闭预览，位置恢复另验，相符 |
| 118 | 354 | Esc／失焦草稿处理及已提交跳页边界，相符 |
| 128 | 357 | 恢复最后生效主题，首次默认另随 521，相符 |
| 458 | 361 | 七入口完整顺序，相符 |
| 460 | 363 | 吸附及不改变按钮行为边界，相符 |
| 462 | 365 | 重新显示回首，持续可见不重置，相符 |
| 521 | 368 | 首次默认亮色、已选深色不覆盖，方向相符 |
| 640 | 369 | 两条建档入口调用既有写者，方向相符 |
| 648 | 377 | 筛选模式持久化义务保留；具体枚举受 S02 限制 |
| 664 | 393 | 可见附近渲染、后台继续，方向相符 |
| 677 | 406 | 簇默认展开，相符 |
| 693 | 422 | 有限容量自动淘汰，与长期封面缓存区分，相符 |
| 702 | 431 | 优先完整本地原图，相符 |
| 751 | 437 | DPY 人工更新，不凭滚动自动标记，相符 |
| 756 | 442 | 边界突破不突破尺寸准入，方向相符 |
| 991 | 448 | 跟随 106，无另建实现，相符 |
| 998 | 455 | 跟随固定 40 张分页，相符 |

1065 的 **8px 单一权威及不采纳 24px 的理由成立**；配色来源问题另见 C9。

**S01：seq 41 遗漏旧翻译运行复现义务。**

原件 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:294` 明确要求调查翻译触发、映射可用性、缓存、异常提示及不同站点真实输入，并先做旧翻译行为实机复现。

P:333、514—517 仅安排新映射四态测试和静态源码对应，没有承接这些义务。

最小修改：

> P:333 的“标签中文异步翻译有生产链……四态”  
> → 保留四态验收，并补入“施工前仅使用授权冻结原件完成旧翻译行为运行复现，记录真实标签输入、映射可用性、触发、缓存及异常提示证据”，在 M2 登记对应证据文件。

**S02：未核实状态枚举，却直接固定三态。**

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:698` 要求核验实际枚举、不得猜测映射。P:598 已选择“关闭／排除已下载／只看未下载”，P:267 将三态写入组件职责，P:705 又承认枚举未核。

两个谓词不同，不能推出该三态枚举。

最小修改：

> “三态（关闭／排除已下载／只看未下载）”  
> → “保留单一控件；实际枚举及谓词映射尚待允许来源证据，不预置枚举。未落实义务登记缺口与去向，不以三态切换测试代替枚举核验。”

同步修正 P:267、672、705 的相应表述；不得读取禁读旧工程。

**C3 落点可运行性：FAIL，S03—S07**

文件索引基本齐备：22 个前端文件在 P:262—283；服务端新文件在 P:133—156；既有文件在 §2.4。否定型行和登记型行使用证据载体，不应强行归入前端 22 文件。

对当前代码自跑字面定位，抽核超过 10 处：

| 当前文件 | 实测行 | 命中字面 |
|---|---:|---|
| src/server/main.js | 284 | `const routes = [` |
| src/server/main.js | 314 | `...createPlatformRoutes(...)` 装配 |
| src/web/App.vue | 14 | `<SourceButtons v-else ... />` |
| src/web/shell/AppBar.vue | 2 | `<v-app-bar app flat dense color="appBar">` |
| src/web/shell/store.js | 9 | `const uiState = Vue.observable({` |
| src/web/shell/theme.js | 22 | `export function createVuetify()` |
| src/web/main.js | 34 | `vuetify: createVuetify(),` |
| src/server/identity/binding.js | 188 | `export function denyCandidate(...)` |
| src/server/crawl/task-routes.js | 10 | `TASK_SPLIT_RATIO` |
| 同上 | 55 | `const value = Number(body?.value);` |
| src/server/artist-panel/stream.js | 17 | `CRAWL_CHANGED` |
| src/server/platform/works/admission.js | 49 | `INSERT INTO work_source ...` |
| src/web/artist-panel/SourceButtons.vue | 25 | `@contextmenu.prevent="openMenu(item)"` |
| src/web/artist-panel/PanelList.vue | 9 | `data-testid="panel-list"` |

以下缺口使“有文件和符号”尚不能推出相应生产证据。

**S03：上传日期只登记末端写库，上游会丢字段。**

P:119 只改 admission 的 INSERT，P:123 又声明 `adapters/*` 不改。

实读：

- `adapters/pixiv.js:53—57` 不输出上传日期；
- `adapters/yandere.js:40—48`、`danbooru.js:34—40` 不输出上传日期；
- `works/backfill.js:53—64、117—123` 重新构造记录时没有日期；
- `admission.js:46—51` 及三处创建调用没有日期参数。

用现有 `createRecordFetcher`、内存客户端输入日期字段，自跑：

```text
RECORD Y keys=source,sourcePid,contentKey,originUrl,resolution
postedAt=undefined created_at=undefined
RECORD D keys=source,sourcePid,contentKey,originUrl,resolution
postedAt=undefined created_at=undefined
```

最小修改：

> “admission.js 增列写入 posted_at；adapters/* 不改”  
> → “登记原站上传日期从既有适配器输出、recordFetcher 透传到 admission 参数及唯一写库点的完整增量；验收从来源响应进入生产构造链，不直接向末端夹具补日期。”

日期单位和转换只保留一个权威位置，不以入库日期替代。

**S04：seq 85 将当前不存在的侧栏多选处理器当成既有能力。**

P:121 要求“复用既有多选处理器，不新增处理器”，P:341 只安排冲突校验与瀑布流无多选测试。

当前代码：

- `ArtistRow.vue:127—128` 仅发送单条选择；
- `PanelList.vue:34` 仅转发事件；
- `ArtistPanel.vue:398—412` 仅提交单个 artistId；
- `ArtistPanel.vue:482—485` 键盘处理仅 Escape。

此外，P:281、293 要求键位持久化，但 P:117、139、219 的偏好接线清单遗漏 hotkeys。现有端点实跑：

```text
PREF GET waterfall_hotkeys status=404 message=pref_not_found
PREF PUT waterfall_hotkeys status=404 message=pref_not_found
```

最小修改：

> “侧栏 Ctrl+A／Shift／Ctrl 为既有能力保留，不重写”  
> → “在现有侧栏选择职责上补齐当前筛选结果全选、锚点范围选择、单项切换及事件接线，仍调用既有 selection 端点和 setSelection；补真实 UI 三种操作断言。键位持久化键同时纳入既有偏好白名单与按键值校验。”

**S05：引擎注入缝只有定义，方案未分配生产装配与驱动责任。**

自扫当前 `src/`：

```text
createEngine COUNT=1   仅 engine.js:9 定义
createGates COUNT=1    仅 gates.js:9 定义
releaseSet COUNT=1     仅 gates.js:51 定义
```

`main.js:228—244` 明确记载尚未构造 engine。P:107 只登记四个新域路由和仓库装配；P:177、502、646 使用 `pairs.similarity`，但没有安排 engine／gates 实例化、运行驱动，以及 B06 cover 缺席时的责任划分。

最小修改：

> “经 B04 engine 既有注入缝填充，不改引擎编排”  
> → “在组合根明确列出既有工厂实例化、依赖注入和生产触发链；逐项区分 B05 本批接线与 B06 未交付部分。未形成生产链的义务登记未实现和去向，不以夹具驱动称生产链成立。”

无需复制引擎或新增旁路。

**S06：逐作品成功回执无法承载逐对复用。**

P:145、178、414、605 计划用 `listLatestPairReceipts` 支持旧旧复用及新旧全配对，并据此禁止新的配对事实表示。

但 `engine.js:98—108` 写入的内容只有：

```text
workId, source, sourcePid, coverOk, similarityOk
```

`task-event-repository.js:51—60` 按单个 `source:sourcePid` 仅保留最新值。自跑现有读者：

```text
PAIR_EVENT_INPUT=2 LATEST_OUTPUT=1
OUTPUT_FIELDS=workId,source,sourcePid,coverOk,similarityOk
SECOND_ENDPOINT_FIELDS=
```

没有另一端图片身份、逐对结果或逐对完成状态，无法证明 GM-302 的配对复用与恢复。

最小修改：

> “消费 B04 配对回执，017 只存分组决定，不复制配对事实”  
> → “先区分逐作品发布门槛回执与逐对完成事实，明确两端身份、结果、恢复查询和唯一写者；在既有职责内扩展承载并登记接口／数据变化，不把单作品布尔当逐对回执，也不保留两套逐对事实。”

**S07：seq 681 的算法只有名称，没有允许来源或计算方案。**

P:410 写“沿用既有综合质量／覆盖算法”，验法却仅为“无用户阈值”。P:502 同时说明冻结原件没有相似簇。

允许源码中未找到被点名的综合质量／覆盖算法实现；冻结原件相关英文搜索仅命中 L6902 的 `order:quality` 查询选项，不能作为算法。

最小修改：

> “沿用既有综合质量／覆盖算法有链”  
> → “明确算法的允许来源、函数及输入输出／质量覆盖判定；无法取得时将该义务登记为缺口及去向，不以 qualityGate 符号或无阈值测试证明算法交付。”

不得自行创造算法后称“沿用”。

**C4 待依赖三条件：FAIL，S08**

方案期不要求已有 B05 实现，但必须把将来的交付证据和依赖契约设计清楚。

P:582—587 仅列批次及 seq，未到本轮要求的目标文件／函数颗粒度：

- 通知渲染 → B08；
- 下载复用、自动选档、落盘 → B06；
- 封面缓存 → B06；
- S12 仍写“归属待核”。

S12 归属其实可从现账确定：

```text
ledger/BATCH_PLAN.csv:1106:
1105,S12,S_CURRENT.json,B10,record:S_CURRENT.json
```

**S08 最小修改：**

> “依赖点写到具体目标 seq”  
> → “每项列本批生产链与验收用例、@批次、目标 seq、依赖文件／函数。尚未形成契约者不预列待依赖，登记未实现及去向；S12 明确指向 @B10／seq1105。”

704／705 还需明确点击正式下载的消费者。不能仅凭未来共享读面，预认当前生产链成立；706 的关闭不终止段可独立验收。

**C5 单一实现与跨批扫描：跨批重点项 PASS**

独立读代码确认：

- **640**：`library/routes.js:15—21、47—49 → scanner.js:86 → repository.js:241—245` 已有默认勾选；另一条 `identity/routes.js:34—39 → binding.js:195` 当前缺勾选，P:116、369 明确补调同一 `setSelection`。符合方向 A。
- **521**：P:112、113、283 将默认解析集中到 `theme-state.js#initialDark`；main 只取数并传值，theme 只接收布尔，未计划第二个默认判断。
- **693**：现有 `platform/cache-governor.js` 管 JSON 网络响应缓存；新高清二进制预览缓存是不同对象，不构成同规则重复实现。
- **808**：属管理选择语义，B05 未重新实现该条；不能据此替代 seq85 的侧栏义务。

本批内部常量归属冲突另见 S10。

**C6 无多余公开面：FAIL，S09**

**S09：提前建立仅供未来 B06 使用的公开端点。**

P:223 新建：

```text
GET /api/waterfall/hd-cache/:workId
```

唯一声明消费者为 B06；P:647 明确 B06 未施工。当前预览取图使用 P:221 的 `/api/preview/hd/:workId`，没有给额外端点安排本批消费者。

最小修改：

> “GET /api/waterfall/hd-cache/:workId，供 B06 下载复用”  
> → “本批在既有预览链内实现唯一缓存及在途共享责任；额外公开路由随 B06 实际消费者接线时建立，本批仅登记依赖，不预置公开面。”

不新建第二缓存。

**C7 修改空间：FAIL，S10**

计数核对没有发现当前失同步：§0 的 14 处增量对应 §2.4 的 14 个修改行，另有一行“不改”。

但存在职责和权威位置冲突：

- P:163、361、620 把 `SEVEN_ENTRIES` 权威放在 `TopBarActions.vue`；
- P:278 又把“七入口全序常量”归给 `topbar-model.js`；
- P:146—147 声明 `marker ↔ computation` 相互调用；
- P:150—151 声明 `cache ↔ hd` 相互调用。

**S10 最小修改：**

> “七入口全序只 WW/TBA:SEVEN_ENTRIES”  
> → “常量仅定义于 topbar-model.js，TopBarActions 只消费”，统一索引。

> “computation.js 被 marker.js、routes.js 调用”  
> → “协调由 routes 调 computation，computation 调纯 marker；marker 不反调协调器”。

> “cache.js 与 hd.js 互为调用方”  
> → 明确单向取图链，例如 routes → cache → hd，删除反向职责。

这些修改收束既有职责，不增加层或搬运命名空间。

**C8 20 KB 预拆：FAIL，S11**

自跑：

```text
FRONTEND_FILES=22
BYTES_SUM=132200
MAX=9200
```

22 个前端文件合格。但按完整路径核对，以下六个新 JS 只有行数，没有字节预算：

```text
P:139 server/waterfall/prefs.js
P:140 server/waterfall/routes.js
P:141 server/waterfall/reveal.js
P:150 server/preview/cache.js
P:151 server/preview/hd.js
P:152 server/preview/routes.js
```

§14.2 未补齐这六件。新增测试和 `waterfall-env.js` 也没有逐文件字节预算；迁移表仅列行数。

**S11 最小修改：**

> “服务端行数预估＋测试目录”  
> → 补齐全部新文件的“职责／字节预算／预拆边界”，将 §7 已命名测试及 fixture 展成逐文件清单。预算超过 20000 B 时在方案中按功能预拆。

不得留作施工超限后补救。

**C9 视觉基线：FAIL，S12；8px 项 PASS**

P:302、477、606 已明确 `cardGapPx=8`，并按 seq1065 解释不采 L64 的 24px，该部分成立。

**S12：额外扩大主题色取值来源。**

P:114、300、303 将 L1348—1365 的主题定义也作为新增令牌来源，超出本轮明确限定的三个样式块。

精确色值实扫：

```text
#BA68C8   STYLE_BLOCK_LINES []
#FF80AB   STYLE_BLOCK_LINES []
#ba68c833 STYLE_BLOCK_LINES [66]
#ba68c8b3 STYLE_BLOCK_LINES [66]
#1a73e8   STYLE_BLOCK_LINES [66]
#c2e7ff   STYLE_BLOCK_LINES [66]
```

透明度不同的值不能视为同值。

最小修改：

> “值取自冻结原件 L63/64/66 与 L1348—1365”  
> → “waterfall.* 按视觉角色只取 L63/64/66 的实际值或同类构件；L1348—1365 仅作原件记录，不作为新增令牌取值源。”

同步撤去额外两色作为新增令牌来源的承诺，保留唯一 token 载体。

**C10 负向清单与零账写入：FAIL，S13；当前账目状态合规**

**S13：收藏被组件职责复活。**

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:132` 禁新增收藏／星标；P:320、631 也承诺其缺席，但 P:266 写：

> 右键菜单（DPY 标记／收藏／下载／新标签打开）

最小修改：

> 上述原文  
> → 右键菜单（DPY 标记／下载／新标签打开）

账目自跑：

```text
RULE_ROWS=153
JUDGEMENT_CELLS=612
NON_PLACEHOLDER=[]
B05_FILL_EXISTS=False
B05_G_CSV_ROWS=53
STATE_COUNTS={'未设计/未实现/未验收':53}
REQ-D019-1/4 均为 未设计/未实现/未验收
```

CSV 相对 HEAD 无修改；SCHEDULE 的可见 diff 仅涉及 B04 勾选，B05 八子项、六接收项及两个 D019 项未勾选。没有证据将 B04 既有变更归因本轮。

四校验器均独立执行，末行：

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=823
```

这些结果不覆盖上述方案缺陷。

**I1—I4**

- **I1：PASS。** 在内存中逐项逆转 R §1 的五处申报，五处改后片段均唯一命中：

  ```text
  REVERSE_EDIT 1..5 MATCH_COUNT=1
  RECONSTRUCTED_BYTES=125979
  SHA256=6996a8db170110d9d8a92263b45bbc094d1778ae2980892b29fd413593eb83b3
  NEWLINES=712
  BASE_FINGERPRINT_MATCH=True
  ```

  P:579—606 的 `identity／640／不改／收录` 自扫均 0 命中，第六处条件未成立。

- **I2：PASS，旧红条件关闭。** registerArtist 未被重新作为生产落点；默认主题解析只在 initialDark；denyCandidate 真实建档分支明确补调既有 setSelection。这里只认定整改方案消除了原红条件。
- **I3：FAIL。** 640 两条入口链成立；日期透传、侧栏选择、engine 驱动、逐对回执和共享端点消费者分别存在 S03—S06、S09。
- **I4：PASS，本轮已全量。** 已核全文、153 行原文及文件／接口／数据结构登记。整改五处与重建指纹一致，未发现另藏未申报字节变化；不把本轮当增量验收。

**五项逐条认定**

1. **功能完整：未满足。** 覆盖数量成立，但 S01—S08、S13 使部分义务无法由方案推出证据。
2. **模块化：未满足。** S10 的职责互调和 S11 的预算缺失须关闭。
3. **禁止补丁套补丁：跨批重点项合规；整方案尚不能 PASS。** 640、521、693 未发现第二实现；S10 的常量权威位置仍冲突。
4. **禁止给不存在的东西加判定：未满足。** S09 提前建立无当前消费者的公开面；S13 复活取消功能。
5. **良好修改空间：未满足。** S10 未把调用方向和常量所有权收束成单一明确位置。

上述最小改法均落回既有职责：补必要生产接线、删除无依据面、统一唯一事实载体；不要求覆写、兼容层、重复写者或新增空层。

**观察项，不计入 13 项**

- 当前全文件 size 扫描为 `count=1`：`src/server/pinyin-table.json`，266981 B。JSON 确实不受代码钩子限制，但 P:69、665 的全文件 gate 没有后缀过滤；二者不能混为同一种检查。本轮不归因 B05。
- P:263、476 仍保留“最短列／left-top”表述，与已选单一 CSS Grid 有残留歧义，应收束。
- R:9、34 的 `query.js:56 selected` 实际应为 `:57`，不影响 640 链结论。

**没验证到的**

未运行产品测试、build、真实站点或冻结脚本的 UI；未验证尚不存在的 B05 实现。没有方案开始前独立账目快照，故只能证明当前状态及可见 diff，不能证明整个方案期从未短暂改账。临时脚本未落盘，仓库任何文件均未写入。

SECOND_REVIEW: FAIL/13
