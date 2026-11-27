M4_BUILD_SECOND_REVIEW_INC: PASS/1

# B05 M4 施工二审增量 r4（交付文件 r5）

本轮只审 S-05／S-06 的整改闭合、消费端、已闭合路径的回归及指定 gate。阻断 0，观察 1。**本轮为增量；PASS 后终局仍须二审全量，本报告不构成 M4 施工第一段收口。** 整改报告、一审报告仅用于定位；以下判定来自本席重新打开的源码、测试和本轮实际运行。

## §1 S-05：697 合法列数档恢复——闭合

### 1.1 原件、控件与持久链

重新读取冻结原件 sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:8751：

~~~javascript
allColList = [0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20]
~~~

:8752 只对 virtual 布局按窗口过滤，不能据此裁剪当前单一 Grid 的合法档位。当前 src/web/shell/SettingsDialog.vue:76 完整列出同一集合，:77 从该集合派生选项对象；:15 的唯一 v-for、:18 同名 radio、:21 的 columnsDraft === opt.value 把全部 16 档接入原有控件。没有第二个列数／布局设置面，没有删除原有合法档位。

| 验收点 | 本轮打开的实际位置与判定 |
|---|---|
| 0＝自动 | SettingsDialog.vue:79 标示自动；src/web/waterfall/WaterfallPage.vue:181—:185 将 0／未设映射为 null；layout-model.js:13—:19 回断点表。保留。 |
| ui_pref 唯一持久权威 | src/server/waterfall/prefs.js:41—:44 唯一列数值校验；src/server/crawl/task-routes.js:64 校验后交既有写者；ui-prefs.js:7—:17 只读写 ui_pref。没有新增列数键或表。 |
| 未改小服务端上限 | prefs.js:43 仍接受非负整数，无 8 的上限；layout-model.js:15 仍原样采用任一正整数。 |
| 成功才通知 | SettingsDialog.vue:153—:155 非成功响应直接结束，:159—:160 异常只显示失败；只有 :157—:158 成功分支调用 bumpColumnsRevision()。 |
| 无值信号与消费方重读 | src/web/shell/store.js:301—:303 只发修订计数，不含列数；Page:132 订阅后调用 fetchColumns，:181 重读同一 GET。修订计数不是列数的第二份事实。 |
| >8 值回填 | SettingsDialog.vue:131—:138 原样接受读回的非负整数；模板 :21 有对应选项即可选中。9／20 的真实方法调用及浏览器实值见下。 |

既有 Node 用例也重新打开：tests/integration/waterfall/prefs-restart.test.js:56「697 列数单一设置：0＝自动／固定值，重启原样恢复，非法值不落库」，:63 锁定唯一键，:66—:87 覆盖 0、固定值、非法不落库与重开数据库恢复；tests/unit/waterfall/layout-model.test.js:63「697 单一列数设置（断点表与偏好覆盖）」覆盖固定值优先、0 回自动。两者均在本轮 node --test 中运行通过。

### 1.2 同输入独立复跑：旧红 → 新绿

以标准输入运行 node --input-type=module，重用本席 r4 §8.3 的列数脚本：打开当前 SFC 的真实 script/data/loadColumns，真实调用 validatePrefValue 和 columnCount，只在 GET 偏好边界注入 9／20。以下不是照抄整改方输出。

本轮 stdout，EXIT=0：

~~~text
COLUMNS_RANGE {"frozen":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"ui":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"missing":[]}
COLUMNS_CONSUMER {"value":9,"persisted":"9","rendered":9,"draft":9,"matchingRadioOptions":1}
COLUMNS_CONSUMER {"value":20,"persisted":"20","rendered":20,"draft":20,"matchingRadioOptions":1}
~~~

与本席 r4 §1.3 留存的实际反例逐项对照：

| 同一输入 | 旧输出 | 本轮新输出 |
|---|---|---|
| 冻结集与实际 UI 集比较 | missing=[9,10,12,14,16,18,20] | missing=[] |
| 9 | persisted="9", rendered=9, draft=9, matchingRadioOptions=0 | 前三项保持，matchingRadioOptions=1 |
| 20 | persisted="20", rendered=20, draft=20, matchingRadioOptions=0 | 前三项保持，matchingRadioOptions=1 |

另用当前 dist、系统 Chrome 和只在内存中的 API 边界替身，实际点击单选项、保存、读取网格 style、刷新、重开设置。独立脚本 stdout：

~~~text
COLUMNS_BROWSER {"value":9,"immediate":"repeat(9, 1fr)","refreshed":"repeat(9, 1fr)","backfillChecked":true,"radioOptions":16}
COLUMNS_BROWSER {"value":20,"immediate":"repeat(20, 1fr)","refreshed":"repeat(20, 1fr)","backfillChecked":true,"radioOptions":16}
~~~

这组浏览器探针证明控件及消费渲染链；持久数据库证据由上述 Node 用例和指定 e2e 的真服务／临时真库给出，不把内存 API 替身冒称数据库验收。

### 1.3 测试断言没有放宽

重新打开 tests/e2e/waterfall/waterfall.spec.js:336—:370：

- :337 的期望集合独立写为原件 16 档；:349—:351 对实际 DOM 的数值数组作 toEqual，长度、顺序、档位与无重复同时受约束。旧的 count=9 是错误预期，新整表相等断言更精确。
- :352 选择 12，:353—:357 保存后实际变为 repeat(12, 1fr)；:359—:361 刷新仍为 12；:363—:364 重开设置已经选中 12；:365—:369 回自动恢复 repeat(3, 1fr)。
- 旧链路的保存回执、即时列数、刷新保持、回填、回自动断言全部仍在；替换的是被错误收窄的集合与只测 5 的输入。若回退旧选项表，:349 的整表相等立即失败，:352 也找不到 columns-12。

该例在本轮 33 passed 内通过。**I1 六项均满足，S-05 闭合。**

## §2 S-06：译表就绪先于可交互根实例——闭合

### 2.1 实际启动顺序与唯一写点

重新打开 src/web/main.js:39—:46：依次 await loadTheme()、await initBindings()、**await ensureTags()（:45）**，之后才 new Vue（:46）；实际挂载仍在 :99。修法落在既有启动装配职责。

src/web/waterfall/tag-cn.js:8 仍是同一模块内的 map；:10—:11 是只读查表，:15—:24 是唯一取表实现，:20 是唯一整体换表点。生产调用检索 rg -n 'ensureTags|state\.map' src/web 命中唯一启动调用 main:45、唯一 map 写点 tag-cn:20 及查表。没有第二次预热、第二词典或并行覆盖层。

消费者仍为 PreviewToolbar.vue:94—:95 的 tagRows 与 :58 的原文／并列译名模板；没有改写底层标签。对 main、SettingsDialog、tag-cn、Toolbar 检索 getSelection／selectionchange／selectionStart／selectionEnd 无命中，未把问题变成显示后选区修补。

方案 v3.2:253 要求“启动预热完成后再渲染”，:335 接收 B05-R3 的四态验收。当前实现落实该既有契约，没有改变方案。

### 2.2 本席独立挂起与选区复现

无落盘 Node 脚本读取并托管当前 dist/web，启动本机 HTTP 端口；API 在内存提供最小真实形状输入，使用系统 Chrome 运行实际编译后的启动入口、App、标签组件。译表响应在浏览器路由边界被挂起；**先等该请求确已进入挂起，再保留 600ms**，才检查交互边界。没有绕开 bootstrap 提前单独挂载 Toolbar。

本轮最终完整探针 EXIT=0，stdout：

~~~text
LATE_TAG_BOUNDARY {"tagRequestSeen":true,"heldMs":600,"whileHeld":{"shell":0,"cards":0,"preview":0}}
LATE_TAG_SELECTION {"before":{"text":"touhou [ 东方 ]","selected":"touhou [ 东方 ]"},"after":{"text":"touhou [ 东方 ]","selected":"touhou [ 东方 ]"},"unchanged":true}
~~~

时序含义：挂起 → 尝试建立交互／选文边界时不存在根界面、卡片和预览 → 释放 → 首次可选文本已经含译名 → 选中后再等 600ms → 同时读取 textContent 与原有 Selection，二者逐字不变。after 没有重新选择文本。

不能把修后根实例尚不存在时虚构成“已选中原文”。本席 r4 的输入意图仍相同，但整改把可交互边界排在释放之后；若沿用旧探针中“无视 bootstrap，立即挂载 Toolbar”的装配，测的是被绕过的旧时序。

旧红 → 新绿：

| 观测 | 本席 r4 §1.4 实际旧值 | 本轮实际新值 |
|---|---|---|
| 迟到译表与正在选中的标签 | before text/selected="touhou"，after 两者均变为 "touhou [ 东方 ]" | 挂起期 shell/cards/preview 全为 0；释放后 before/after 两者均为 "touhou [ 东方 ]"，unchanged=true |

同时读取实际产物 dist/web/assets/index-CMp_GXkN.js：启动片段为：

~~~javascript
async function JC(){const e=await Hf();await Wh(),await am(),new w(
~~~

am 是其中请求 /api/waterfall/tag-cn 的预热实现。产物的 await 同样先于根实例构造，e2e 和探针没有消费过期包。

### 2.3 失败即放行：三个实际分支

失败判据沿用 tag-cn 既有代码：

- :18 非 2xx 直接 return，ensureTags 正常落定。
- :17 fetch 拒绝，进入 :21—:23 的 catch 后正常落定。
- :19 JSON 解析拒绝，同一 catch 后正常落定。

没有重试、超时覆写、第二套默认译表或永久隐藏分支。await 只等待预热成功／失败落定；不是把一个已失败请求留在待决态。尚未返回的请求仍在预热阶段，本轮不为它另造未被契约要求的计时回退。

独立浏览器上下文逐一注入失败；每例重置探针内存偏好，避免上一组 20 列输入影响点选。stdout：

~~~text
TAG_FAIL_BRANCH {"failure":"HTTP_500","text":"touhou","opens":[["https://yande.re/post?tags=touhou","_blank","noopener"]],"interactive":true}
TAG_FAIL_BRANCH {"failure":"FETCH_REJECT","text":"touhou","opens":[["https://yande.re/post?tags=touhou","_blank","noopener"]],"interactive":true}
TAG_FAIL_BRANCH {"failure":"JSON_REJECT","text":"touhou","opens":[["https://yande.re/post?tags=touhou","_blank","noopener"]],"interactive":true}
~~~

三例均能创建界面、打开预览、显示原文并点击标签入口；没有请求外部站点，window.open 在观察边界被记录。

### 2.4 新用例实读与运行

重新打开 tests/e2e/waterfall/tag-display.spec.js：

| 用例与行 | 实际断言 |
|---|---|
| :70「41/B05-R3 迟到译表不改写已选文本：挂起取表→交互边界→释放响应」 | :75—:83 挂起／检查零卡片与零预览／释放；:89 首次标签含译名；:99—:106 选中后 text 与 Selection 等于 before。after 不重新选择。 |
| :110「41/B05-R3 取表失败不永久等待：可交互、原文如实显示、标签入口可用」 | :111—:113 固定 HTTP 500；:123—:126 界面和原文存在；:127—:130 真点击并断言唯一外链调用。 |
| :52 既有普通选文例 | 仍保留，未用它代替挂起响应的时序证据。 |

两个新例及原有 9 例均在本轮指定文件执行内通过；本席另以“请求已挂起＋600ms”固定独立探针的边界，未仅凭普通快速成功后的静置判闭合。**I2 满足，S-06 闭合。**

## §3 I3 回归：已闭合路径未被破坏

本轮没有重新开案 S-01—S-04、F-1／F-2。重新读取其当前相关源码，并将原始字节 SHA-256 与本席 r4 留存的内容指纹比较；下列产品文件完全相同。这是内容一致性核对，不采信历史 PASS 结论替代当前实读。

| 路径 | 当前实读要点 | 内容一致性 |
|---|---|---|
| S-01：PreviewImage.vue:43/:63/:71—:72/:90/:94/:100/:103 | 每次 load 领取自增代号；切卡领取新代、销毁再次递增。响应、blob 及失败三处都经同一 isCurrent；旧代先被拒绝再谈建 URL／发错误。未改成 card 身份比较，未加父侧过滤或公开字段。 | 6487 B，SHA 6dda9b153017c8ea9b9ff478b0018cbb7f4a8ae5d40d646f420a8aa0097827df，同 r4。 |
| S-02／S-03：hd.js:91—:96/:108—:110/:124—:125 | 字节识别格式后按同格式判动画；目标页只读 pages[index]，缺页给 null，空 pageKey 仍取 0。没有元数据覆盖、第二判定器或 p0 替身。 | 8860 B，SHA af8d33d19b835edd1ed667cdf073c0b1e9895d56c6ea282188a8545f3397898a，同 r4。 |
| S-04：PreviewDialog.vue:164—:171/:181—:184/:189—:190 | 同一 passGate 每个事件重设静默窗口；keyup 先过门再过滤 q 等无动作键；轮门独立；守卫仍调用 canNavigate。无第二份计时。 | 10322 B，SHA 5d4743e070c35829266b728789dc1cb1164e0b558359c714ca4a10931b1a015e，同 r4。 |
| F-1：PreviewDialog.vue:142—:149 | step 只换索引、清提示、预取；不写 scaleOn/scaleMode，保留 FitToPage 放大态。Original 等放大态守卫仍在。 | 同上。 |
| F-2：PreviewDialog.vue:129—:132；PreviewImage.vue:80—:83 | zoom-out 同一分派点清放大、resetAngle、经公开 resetOffset 归零位移。父侧没有直接写子字段；load 仍复用同一 resetOffset。 | 同上；preview-model.js 5058 B，SHA 94bbde49f9e125dc5f6fa66ea8d321ede77399ae9bcdd6384f0d80a011d47faf，同 r4。 |

本轮两个产品改动点没有触及这些路径。Node 全跑仍通过；没有越权运行 preview.spec.js／preview-keys.spec.js，也不把历史 e2e 输出当本轮输出。

## §4 I4 增量资格与 gate

### 4.1 改动面

本席读取 git status／git diff，并按 r4 报告成文时刻 2026-11-17 04:20:48 +08:00 查询 src/tests 的文件写入时刻。晚于该时刻的文件恰为：

| 文件 | 本轮自算字节 | 最后写入（+08:00） |
|---|---:|---|
| src/web/shell/SettingsDialog.vue | 9438 | 04:35:34 |
| src/web/main.js | 4717 | 04:35:35 |
| tests/e2e/waterfall/tag-display.spec.js | 9667 | 04:35:45 |
| tests/e2e/waterfall/waterfall.spec.js | 19939 | 04:37:03 |

产品只有 SettingsDialog／main 两件；测试只有指定两件，没有第五件产品／测试文件。Settings 当前正文在内存仅反替选项段并恢复原换行后，得到 **9301 B / SHA-256 33cd241a516d038744115a1b2c22e0235a05c9135069f2605cf6d41c10f370b3**，与 r4 留存原始指纹精确相同，确认该文件无其它夹带。

PreviewImage、PreviewDialog、hd、preview-model、Toolbar、tag-cn、WaterfallPage 的既有指纹均核同；其中 Toolbar 6337 B、tag-cn 976 B、WaterfallPage 19135 B。服务端 prefs／布局模型当前实现也已打开，未出现新上限或另一存储链。

证据边界：工作区跨多批含大量未跟踪文件，git diff HEAD 不是本轮增量 diff；未用“?? 数量”推导改动数。上述改动面采用本轮实际时刻盘点、关键文件旧摘要与当前正文核对，不把 mtime 夸称逐字节全仓历史证明；本轮起止全仓守恒另见 §7。整改方另更新施工报告相关行和既有 dist 产物，属于记录／运行产物，不是新增产品实现；本席未修改它们。

**I4 增量资格成立，未发现越出四件代码／测试范围的改动。**

### 4.2 node --test

运行命令：node --test（仅截取最后 10 行用于展示）。

~~~text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18787.661
EXIT=0
~~~

### 4.3 两个指定 e2e

本轮只运行 waterfall.spec.js 与 tag-display.spec.js，合计 22＋11＝33 例；没有全量 e2e。

本席先逐字读取现有 %TEMP%/b05-m4-r4-pw.config.mjs，确认 testDir 指向本仓、项目同为 chromium、Desktop Chrome＋系统 chrome，baseURL 与仓内配置相同；区别只有省略这两个 spec 不消费的全局 webServer。两个 spec 各自通过 waterfall-env.js:49 起真实进程内服务、临时真库并访问 env.baseUrl。复用已存在配置，**未新建或改写配置**，也未启动生产或全局主服务。

首轮从工程根运行，业务断言结束后两例在既有 proof.js:51 落图时 EPERM，实结果为 31 passed／2 failed（15.9s），不能把该次说成全绿。失败文件是新标题对应的截图路径，不是断言失败。

随后仅把进程 cwd 改为 D:/tmp，原 spec、夹具、项目和断言不变，使既有相对截图路径自动落到临时运行目录。实际命令：

~~~powershell
# cwd: D:/tmp；清空本进程代理环境后执行
node 'D:/program files/tools/codeg-YDP/node_modules/@playwright/test/cli.js' test waterfall/waterfall.spec.js waterfall/tag-display.spec.js --config "$env:TEMP/b05-m4-r4-pw.config.mjs" --reporter=line --output D:/tmp/b05-m4-second-review-r5-e2e-rerun
~~~

实输出末行：

~~~text
Running 33 tests using 2 workers
  33 passed (14.9s)
EXIT=0
~~~

文件分布为 waterfall 22 例、tag-display 11 例，所有 33 个标题均出现在实际运行输出。回读锚点包括 waterfall:45、:196、:208、:288、:315、:339，tag-display:34、:52、:70、:110、:133、:164；相关测试体已打开，未把报告简称当成实际用例名。

### 4.4 代码体积与四校验器

对 src/tests 的 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html 实际字节统计：

~~~text
CODE_SIZE {"codeFiles":423,"over20000Count":0,"over":[]}
~~~

两个本轮测试文件分别 19939／9667 B；产品两件 9438／4717 B。最大代码文件低于硬限；余量观察见 §5。

四命令独立复跑实值：

~~~text
node tools/verify-batch-plan.mjs
PASS V1–V7
BATCH_PLAN_EXIT=0

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
SCHEDULE_EXIT=0

node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
BATCH_TABLE_EXIT=0

node tools/verify-readers.mjs
PASS ZERO-READER keys=951
READERS_EXIT=0
~~~

方案指纹精确匹配 v3.2，见 §7。指定 gate 最终全绿，运行环境问题已如实保留。

## §5 观察

只计本轮新增或直接引出的 1 项，不重新判 r1—r4 的其它观察。

**O-1：waterfall.spec.js 的体积余量——可接受，非阻断。** 本席自算 19939 B，距 20000 B 硬限只余 61 B。本轮完整集合断言与 >8 链路成立，没有为减体积压缩或删掉业务断言；当前不超限。后续若扩展该文件，须按功能边界安排，不能靠压缩、生成或调阈值。此项仅记录当前修改空间，不据此要求本轮再拆文件。

首轮截图 EPERM 已以原用例在临时 cwd 重跑全绿，作为 §4 运行记录保留，不升成功能／结构阻断，也不额外重复计观察。

## §6 五项逐条表态

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

| 项 | 本轮逐项表态 |
|---|---|
| 1 功能完整 | **成立（本轮增量范围）。** S-05 的完整集合、9／20 回填与渲染、12 列真服务刷新链均有本席运行证据；S-06 的挂起交互边界、选区稳定、三条失败放行有独立输出；指定 gate 全绿。未以增量报告重判全部 19 seq，更不代替终局全量。 |
| 2 模块化 | **成立。** 选项属于既有 Settings，启动次序属于既有 main；两文件导入均消费既有导出面，无新增公开面、深字段写入或 extends。新增 COLUMN_VALUES 是只读使用的静态选项配置，未新增运行时可变状态持有者；列数信号仍由 store:301 持有，译表仍由 tag-cn:8 持有，分别在方案:52／:49 登记。代码超限 0。 |
| 3 禁止补丁套补丁 | **成立。** 选项对象由一个产品值集派生，列数保存／通知／重读仍单链；译表单写点只被移动到正确启动边界。未另建词典、覆盖层、选区修补或兼容迁移。 |
| 4 禁止给不存在的东西加判定、校验 | **成立。** 沿用已有非 2xx／异常失败判据，没有新增重试、超时回退、公开参数或空消费者；没有缩小服务端合法值域来迁就 UI。 |
| 5 必须留下良好的修改空间 | **成立，附 O-1。** 产品修正分别集中在一个选项段与一个启动 await；持久偏好、信号、译表各仍只有既有权威表示。测试保有独立期望集合，不是产品事实的第二写者；未为简单修正牵动已闭合预览路径。 |

## §7 指纹实算与收尾自检

### 7.1 原始字节指纹

SHA-256 按文件原始字节计算，不做换行归一化。

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| artifacts/B05/m4-plan.md（v3.2） | 63664 | ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29 |
| m4-plan-change-1.md | 8131 | 72370fa483cf59ee623eb4f25c70783c5561a7ae334e7bae84813383b6e206fd |
| m4-plan-change-2.md | 6788 | 54a3eb15e24f81d55ee3c3996e56e7538a8ea536c7efc02d2d25a61f5b6b059e |
| src/web/shell/SettingsDialog.vue | 9438 | 6dce6faaaf5c448c6846b926790998ad6cdbb613a0c94c6105fa8307e65ec20d |
| src/web/main.js | 4717 | 528d79b685f870a2eed3321862a1190fefc06c6507fecddce029fb768b26e116 |
| tests/e2e/waterfall/waterfall.spec.js | 19939 | 94ec932f0a34978268c1b36204157c4f4503797aa67d61c95dc8323cc0c7586a |
| tests/e2e/waterfall/tag-display.spec.js | 9667 | 798772db5d9ed2fef1773e31c139f9068d68bd9d738f71555697e406ccf78a9c |
| artifacts/B05/m4-build-second-review-r4.md | 61763 | c51b6077083d77ae71ea2940ccf174102fd6b42fc3e7bf3371fda34b7d7168b3 |
| dist/web/assets/index-CMp_GXkN.js（仅读取） | 406061 | e30c98c9bbd731e0e870871b126940a6e21609cb74fe536b4e21d735c0413c45 |

方案本轮开始及结束均为给定 63664 B／ccc746ce…104d29；两张变更单和 r4 报告的字节指纹也未变。没有顺手改方案或既有证据。

### 7.2 起止守恒与写入边界

用 PowerShell 按 FullName 排序 src/tests 的全部文件；每行是斜杠规范化相对路径＋空格＋文件 SHA-256 小写，LF 连接、无末尾 LF，对 UTF-8 清单取 SHA-256。清单只在内存，不落文件。审阅开始与测试／探针完成后的实值一致：

~~~text
FILES=442
MANIFEST_BYTES=45879
SRC_TESTS_SHA=76e36081982259e415bed4921e2cd1a44f2c2c1e03fefa683df95002fa5e19e7
~~~

**未改产品/测试文件。** 唯一手工写入交付物为 artifacts/B05/m4-build-second-review-r5.md；未改 ledger、方案与既有报告；未提交、未跑构建、未跑全量 e2e、未连接生产或使用生产凭据。没有临时回退候选代码后再恢复。

授权测试具有既有运行副产物：Node／e2e 夹具使用临时库；首轮 proof.js 自动尝试生成／覆盖仓内 waterfall、tag-display 截图，重跑改从 D:/tmp 启动后截图落入其临时 artifacts/B03/screenshots；Playwright 输出位于 D:/tmp/b05-m4-second-review-r5-e2e 及 -e2e-rerun。没有手工清理／改写这些副产物，也不声称整个磁盘只有报告一次写入。

定向脚本均经标准输入执行，未保存脚本、截图或配置；浏览器探针只读当前 dist，以本机内存 API 输入控制时序，退出时关闭上下文和 HTTP 端口。完整指定 e2e 的服务／数据库实现仍由原夹具提供。

本轮结论：S-05、S-06 闭合，I3 回归未破坏，I4 增量资格与指定 gate 满足；1 项观察不阻断。**PASS 后终局仍须二审全量，尚不能据此宣布 M4 施工可收口。**

M4_BUILD_SECOND_REVIEW_INC: PASS/1

