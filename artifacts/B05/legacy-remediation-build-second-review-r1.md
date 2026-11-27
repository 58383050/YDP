LEGACY_BUILD_SECOND_REVIEW_FULL: FAIL/2

# 存量整改施工二审（全量，首轮）

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 0. 对象与结果

- 日期：2026-11-17；工程：`D:\program files\tools\codeg-YDP`。
- 判据：`ledger/legacy-remediation-plan.md` v4，独立复算 **100557 B / 867 行 / SHA-256 a02672e6fcf6380ae1b9eafc30f3635dd607a097ac856e07269c76c623d28201**；与派单和方案收口登记一致。不重审方案。
- 原账 45 条：**44 CLOSED / 1 OPEN**；唯一 OPEN 为 `1.3-17`。
- 阻断数 **2**：**R1＝1.3-17 登记义务未闭合**；**R2＝必跑 e2e 的截图输出权限阻断，技术出口未取得 0 failed**。R2 是整套验收出口的阻断，不虚构第 46 条，也不据此把已验证的代码改动判成回归。
- 一审整体判断：**存在一审判 CLOSED 而实际未闭合的条目：1.3-17；45/45 CLOSED 不成立。** 一审的历史 gate 输出未用作本轮证据。
- 本轮 `node --test`：1024 tests / 1023 pass / **0 fail** / 1 skip；四校验器 PASS；代码体积 COUNT=0。
- 本轮默认并发 e2e：原样命令启动前 EPERM；保留默认 **7 workers** 的输出目录回避运行得到 **224 passed / 3 failed**，三个错误均来自 auto fixture 截图写入 EPERM；隔离复跑 **2 passed / 1 failed**，预览首例同一截图路径仍失败。详见 §8，不把这些结果记为全绿。

## 1. 阻断

### R1 · 1.3-17 的登记仍指向已经不持有调用的文件

**触发输入**：按 P0 对 `1.3-17` 验收，逐行用方案 §3.3 的“调用方 → 被调用符号”查实际 import 和实例化位置。

**实际行为**：`ledger/legacy-remediation-plan.md:435`、`:436`、`:437` 仍把三条边登记为 `waterfall/routes.js → createGates/createPriorityResolver/createUiPrefs`；施工索引 `ledger/legacy-remediation-progress.md:34` 继续指向这三行。实际 import 分别在 `src/server/waterfall/domain.js:6`、`:7`、`:8`，实例化在 `:15`、`:23`、`:22`。`src/server/waterfall/routes.js:22` 只接收 `{ domain, reveal }`，不存在被登记的三个 import/调用。

**直接证据**：上述文件行；`routes.js:8` 自身也明确写了装配下沉 `domain.js`。审计原账 `ledger/legacy-audit.md:166` 的登记口径按“调用方 → 被调用符号”逐行核，不是只认域名相同。方案收口 `ledger/legacy-remediation-plan-closeout.md:44` 要求落点与现行代码错位时停止处理，不能直接宣称已对齐。

**为什么阻断**：本条的全部交付就是准确登记，当前登记的三个调用方均不真实。证明本批没有改动这两个文件，只能证明漂移并非本批造成，不能证明本批“登记义务”已交付。该问题属于本批明确负责的 B 类条目，不是范围外的既有代码质量意见。本轮不否定 M4 装配下沉，也不要求把代码迁回过期落点。

**解除判据**：主控依已有内容变更/两审流程，使唯一有效的登记及其索引准确覆盖 `domain.js` 的三条实际调用边，并明确旧 `routes.js` 归属不再代表当前调用事实；重新逐行核到 import、导出和实例化位置。保留已过审原件的证据历史，不靠改产品代码迁就登记。仅在整改报告说“已知漂移”不解除。

### R2 · 必跑 e2e 未取得 0 failed：auto fixture 写截图 EPERM

**触发输入**：运行指定的 waterfall＋dashboard 全套 e2e；每例结束时 `tests/e2e/fixtures/proof.js:49`—`:51` 自动调用 `shot`，由 `:24`—`:26` 写固定截图路径。

**实际行为**：原命令先因 `test-results/.last-run.json` EPERM 退出。按 PLAYBOOK §13 换测试输出目录、仅在当前测试 shell 清除代理环境后，227 例默认 7 worker 完成，其中三例在截图阶段报 EPERM：

1. `preview.spec.js:42` → `artifacts/B03/screenshots/preview/01-690-点击封面在软件内部打开大图预览（不离开瀑布流页面）.png`。
2. `tag-display.spec.js:70` → `artifacts/B03/screenshots/tag-display/04-41-B05-R3-迟到译表不改写已选文本：挂起取表→交互边界→释放响应.png`。
3. `waterfall.spec.js:340` → `artifacts/B03/screenshots/waterfall/22-697-列数单一设置：全档可选、-8-档生效并刷新保持、自动回断点表.png`。

**直接证据**：§8.2 原样失败栈，均指 `proof.js:51:7`；没有产品断言失败栈。三例隔离复跑后，预览首例在同一目标路径重复 EPERM，其余两例通过。故不能把全套红态直接归为产品回归，也不能把全套记成 227 passed。

**解除判据**：由具备环境维护权限的会话消除这些测试产物路径的写入障碍后，保持候选字节、auto fixture、断言、默认 worker 数不变，重新取得指定全套 **0 failed** 的实际结果；保留本轮失败证据。本单唯一手工写入授权是二审报告，因此本轮未改 ACL、截图设施、测试配置或已有截图文件属性。

## 2. 独立证据方法与零代码核对

### 2.1 冻结副本真实性

没有使用 `git diff HEAD`。独立核对本工程审计快照 `D:/tmp/legacy-snapshot2`，不是旧工程或旧补丁链。先算清单哈希，再逐条重新计算清单内全部文件哈希：

```text
Get-FileHash D:/tmp/legacy-snapshot2.manifest -Algorithm SHA256
Hash : 1CF334D5A7709DEA3CA6EC42ACB520FB52E0D986861DF3A5820001CDDFF46F7B

SNAPSHOT_FILES=434 HASH_MISMATCH=0
```

逐条核对的可复跑命令（在工程根执行；只读）：

```powershell
@'
const fs=require('fs'), crypto=require('crypto');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const lines=fs.readFileSync('D:/tmp/legacy-snapshot2.manifest','utf8').trim().split(/\r?\n/);
let bad=0;
for(const line of lines){
  const m=line.match(/^([\da-f]{64}) [* ](.+)$/);
  if(!m || sha('D:/tmp/legacy-snapshot2/'+m[2])!==m[1]) bad++;
}
console.log('SNAPSHOT_FILES='+lines.length+' HASH_MISMATCH='+bad);
'@ | node
```

文件不同不自动判“本批改动”，更不以 mtime 单独证明零改动。对重叠文件运行：

```text
git diff --no-index --ignore-space-at-eol -- D:/tmp/legacy-snapshot2/<path> <path>
```

`git diff --no-index` 的退出码 1 表示存在差异；逐 hunk 核对本条负责的函数/字段。mtime 仅辅助区分此前 M3/M4 施工（不作为独立免责证据）。

### 2.2 文件级相同的 A/B 消费面

下列文件本轮均重新算出“当前 SHA＝清单验证过的冻结文件 SHA”。命令可用上一节 `sha` 对两个路径比较，或两次 `Get-FileHash`。

| 文件（省略共同前缀的地方见列内完整路径） | 当前与冻结副本相同的 SHA-256 |
|---|---|
| `src/server/crawl/port-observer.js` | c11b4cb89ed16ab0587eadce2d0ada4f0c44b1b31f5faa4d4b427bf377123b4e |
| `src/web/artist-panel/ArtistPanel.vue` | 52484b8c7610c0a3b789d42dca5893fe96f63d759e4f71476e4232cbc062913c |
| `src/web/dashboard/DashboardPage.vue` | 956048299cad93e8b6c0908e4debf0e68d8d794b2f6f64abb426c99a217ca5b3 |
| `src/web/dashboard/TasksPage.vue` | 12777bf9a4e76d0f0e25d994b35fe3687552b126ffdf0eacfdeeb7bbc4f9606a |
| `src/web/dashboard/TaskGroups.vue` | ce1ae1d32db9b42bf3b4797a65b477c130b8e19fc8090acca895691fd3599ea8 |
| `src/web/dashboard/TaskHistory.vue` | c67b9160c52eb58d7a6a4c62b4787e7ca6f71add55bedb294b7e2af4aa44cde1 |
| `src/web/dashboard/PortMonitorPage.vue` | 96fb5d40ab9f951e200199aeaaa61ed7706f54b93efe7a11aa3c54709365c968 |
| `src/web/App.vue` | df2890777ee7a07aa695e9eb1ef353fc9b2db40375282a5fa6558e34aba5c1a7 |
| `src/web/dashboard/other-sources-state.js` | f52eca675ada6662b2d60f635f90e764a585b3eca6a0ee7acd1f8184151bd2c3 |
| `src/web/review/ReviewWorkbench.vue` | a901e90877b105479f1ff308a73fb19f419875389834effc3f4e523aab381942 |
| `src/web/review/ReviewItem.vue` | 3998ae264b30ee2a0586a0a9a41b62c04b19b53c595d14680d1b9619eedde59c |
| `tests/unit/web/exit-flow.test.js` | 89287a7f8d63ee8bd00ce7957a712ad3a57e15b38c569e9326f0f7f94fd312f5 |
| `src/server/attribution/confirm.js` | e1062facb8ea5a4adb86513c8e4b86df9ad47f930eb9835476c62fab787999dc |
| `src/server/platform/adapters/danbooru.js` | c9c1e51bf00d0c352883fb18417573ab086059afb7aebf59df45757cf351894d |
| `src/server/platform/adapters/konachan.js` | df6324bd1b871dae1bb5b9b2c3f89891632ee4c6afd05126a673f27ead9a4285 |
| `src/server/platform/refresh.js` | 13fc715afd3a56951b663d4c8108fa9d56d631882052c986fe57274d62301131 |
| `src/server/db.js` | 4b103d28eb1e3bef2a688e61af7bbabb1a385f856cf9120d54314ff3072192cb |
| `src/server/artist-panel/stream.js` | da6a5b45191d9f0377369ebb4ae9a7249321b53571855b04ef8616f7fbc17b0b |
| `src/web/shell/scroll-visibility.js` | 9900a753aa264cff601483685d4f5e76f1a013a9f997a8367c80f56315337442 |
| `src/web/shell/error-report.js` | b3f1bc6e43b5530f7ccef9347a55bb65310031af96ca599af1258d4cd6a46403 |
| `src/server/waterfall/snapshot.js` | 1196c8ee8ae79e7b0d18a9f8c6534b11007eac34e614edb6b30435a63eba5546 |

### 2.3 同文件跨条目改动的精确范围

- `accounts/login.js`：diff 只删除 `fs`、常量/launcher 并增加 launcher import；从 `export function createAccountLogin` 到文件尾归一换行后逐字相等，SHA **22414a27c29b36986d5ebf0cace3dc2cdebf266181e94f49a9cdb246b9dd7cc6**。因此 A 类 `4-2/4-3` 的状态机、flows 与 inflightByPlatform 未改。
- `library/renamer.js`：diff 只迁走三个回退符号并增加 import；从 `export function createRenamer` 到文件尾逐字相等，SHA **6907b96b7c045e790f418b32f1cc4eac34479b98a6fd14077e93e375edfe4282**。B 类 `4-5` 状态体未改。
- `shell/store.js`：diff 为此前 M4 列数信号，以及本批七个 results setter；`getPanelUi/getTaskUi/setDashboardScroll` 和 panel/task 的既有持有/读写均未改。`ResultsPage.vue` 的滚动读写体未改，不能像一审措辞那样宣称整个 `ResultsPage.vue` “同哈希”。
- `WaterfallPage.vue`：A 类 `2-9` 所指 `applyView/consumeSeek/clearIntent/commit/loadMore/onBlacklistChanged` 的函数体逐一比较相等，`openCtx` 在 diff 中无变更；`clearIntent` 七处调用仍在 `:173/:250/:262/:274/:279/:293/:339`。本批 P4 仅加根节点只读属性；预览与列数订阅是此前 M4 的差异，未据此扩审 M4。
- `http.js`：与冻结副本唯一差异为 M4 错误响应 `err.payload` 的 hunk；A 类 `4-7` 的入口累加、finally 减计数与只读返回均无变更。
- `waterfall/repository.js`：差异始于 `:98` 后的 M4 preview/reveal 事实面；B 类 `1.3-16` 的 `:7` import 和 `:43` 命名解析调用逐字未改。
- `waterfall/routes.js`：冻结副本之后已有 M4 装配下沉与 tag-cn 端点差异（文件 mtime 为 2026-11-16T17:15:32.629Z，早于本批）；本批未再施工 `2-11`，也没有新增 services.js。该零代码结论不能代替 R1 的登记交付。

## 3. 45 条逐项判定

本节证据路径均相对工程根；“SHA 同冻结”均指 §2 的独立计算结果。全量 gate 有限度见 R2，CLOSED 只回答对应条目改动是否闭合，不等于本批已取得技术出口。

```text
1.1-1 | 方案判定=D | 实际=符合 | 证据=src/web/shell/store.js:263/269/273/288/293/297/304 七 setter；src/web/dashboard/ResultsPage.vue:264/268/273/274/278/279/289/291/297/301；17 写点逐点表见 §4.1；旧 ui 写法消失 | 结论=CLOSED
1.1-2 | 方案判定=B | 实际=符合 | 证据=ledger/legacy-remediation-plan.md:168—178 登记 panel 键集；src/web/artist-panel/ArtistPanel.vue:121/139/148/151/159/168/178/208/215/272/355/399/426/439/446/484/499 只读登记键；文件 SHA 同冻结，store 的 panel 面无 diff | 结论=CLOSED
1.1-3 | 方案判定=B | 实际=符合 | 证据=方案:164—178；src/web/dashboard/DashboardPage.vue:71 返回只读本体、:158 读 dashboardScroll；文件 SHA 同冻结 | 结论=CLOSED
1.1-4 | 方案判定=B | 实际=符合 | 证据=方案:184—189；src/web/dashboard/TasksPage.vue:87/90/113/272 读 selectedTaskId，写走 setTaskSelection；文件 SHA 同冻结 | 结论=CLOSED
1.1-5 | 方案判定=B | 实际=符合 | 证据=方案:185—186；src/web/dashboard/TaskGroups.vue:18/23/98/112/113 读 search/statusFilter，写走 setter；文件 SHA 同冻结 | 结论=CLOSED
1.1-6 | 方案判定=B | 实际=符合 | 证据=方案:178；src/web/shell/store.js:26/178 唯一 dashboardScroll 与 setter；DashboardPage.vue:158、TasksPage.vue:215、ResultsPage.vue:183 三读点；滚动体无 diff，前两文件 SHA 同冻结 | 结论=CLOSED
1.1-7 | 方案判定=B | 实际=符合 | 证据=方案:168/176/177/189；src/web/App.vue:90/93、dashboard/PortMonitorPage.vue:64、dashboard/TaskHistory.vue:121 四处读写配对；三文件 SHA 同冻结 | 结论=CLOSED
1.1-8 | 方案判定=B | 实际=符合 | 证据=方案:187—188；src/web/dashboard/other-sources-state.js:14/27/53 与 store.js:234/240；progress/lastRound 两键匹配，文件 SHA 同冻结 | 结论=CLOSED
1.2-9 | 方案判定=C | 实际=符合 | 证据=tests/e2e/dashboard/results-kpi.spec.js:43—59 路由换序、:106—180 真实刷新/观察/判定；_results-payload.js:102/119/140 完整 overview 队列；本轮默认 7 worker 用例 ok 33；现行断言反例运行见 §5 | 结论=CLOSED
1.2-10 | 方案判定=D | 实际=符合 | 证据=src/web/waterfall/WaterfallPage.vue:10—14 五只读属性；tests/e2e/waterfall/paging.spec.js:11—36 DOM helper，13 点映射见 §4.2；该文件 __vue__ 零命中，3/4 键投影保留 | 结论=CLOSED
1.2-11 | 方案判定=D | 实际=符合 | 证据=src/web/waterfall/WaterfallMasonry.vue:14 data-resolution；tests/e2e/waterfall/waterfall.spec.js:224—234 比例断言、:267—281 公开 $listeners 读取；旧 vm.items/resOf 删除；本轮视觉用例 ok 223 | 结论=CLOSED
1.2-12 | 方案判定=D | 实际=符合 | 证据=tests/e2e/waterfall/restart-strict.spec.js:73/76/77/80/81/83，ready 属性＋既有选中类＋首屏参数/持久偏好；__vue__ 零命中，未增 data-value | 结论=CLOSED
1.2-13 | 方案判定=C | 实际=符合 | 证据=tests/e2e/waterfall/waterfall.spec.js:9/254/257、dashboard/dashboard-shell.spec.js:13/186/210、review-workbench-failure.spec.js:12/76/81；六处原内部写入均改先读 aria-pressed 再点顶栏，旧写入不存在 | 结论=CLOSED
1.3-14 | 方案判定=B′ | 实际=符合 | 证据=方案:431—432；src/server/attribution/undo.js:5 import、:35 unbindAccount、:40 writeBinding；binding.js:84/212 确有导出；两调用随 P5 迁入且未在旧 review.js 留定义 | 结论=CLOSED
1.3-15 | 方案判定=B′ | 实际=符合 | 证据=方案:433；src/server/attribution/confirm.js:8/169 → identity/binding.js:84 导出 writeBinding；confirm.js SHA 同冻结 | 结论=CLOSED
1.3-16 | 方案判定=B | 实际=符合 | 证据=方案:434；src/server/waterfall/repository.js:7/43 → library/naming.js:55 导出 parseImageName；该 import/调用区无 diff | 结论=CLOSED
1.3-17 | 方案判定=B | 实际=不符合 | 证据=方案:435—437 与 progress.md:34 仍登记 routes.js，实际 domain.js:6—8/:15/:22/:23；routes.js:22 无此装配；触发输入/行为/解除判据见 R1 | 结论=OPEN
1.3-18 | 方案判定=B′ | 实际=符合 | 证据=方案:438；src/server/platform/adapters/danbooru.js:7/44 与 konachan.js:8/13 复用 yandere.js:22/33 导出面；两消费文件 SHA 同冻结，未造转发模块 | 结论=CLOSED
2-1 | 方案判定=E | 实际=符合 | 证据=src/server/platform/authorization.js:5/9/16/27/37/55/57；main.js:50/54/125/148/161/210/281/285 构造及消费全接；旧四函数定义零命中；独立假依赖运行输出见 §6 | 结论=CLOSED
2-2 | 方案判定=E | 实际=符合 | 证据=src/server/library/rename-undo.js:6/21/34 单一定义；renamer.js:8 import、:128/150/288/311 调用、:146/183/217/307 四 instanceof；旧位置定义/再导出零命中 | 结论=CLOSED
2-3 | 方案判定=E | 实际=符合 | 证据=src/server/attribution/undo.js:7—73 撤销体；review.js:17/183/244—256 注入及返回；repairExecuted 仅 review 持有，undo 不 import review，requireItem 注入未复制 | 结论=CLOSED
2-4 | 方案判定=E | 实际=符合 | 证据=src/server/platform/accounts/browser.js:6/13 持常量/launcher；login.js:17/94 接默认注入，PROTOCOLS:20/:107/:152/:255/:299 留原位；常量仅一份、无反向 import | 结论=CLOSED
2-5 | 方案判定=A | 实际=符合 | 证据=src/server/crawl/port-observer.js SHA 同冻结；既有 query.js:268/310 持读模型，observer.js:116/126 写路径消费 mapOutcome/errorSummary，未造 port-views.js | 结论=CLOSED
2-6 | 方案判定=E | 实际=符合 | 证据=src/web/dashboard/useResultsToasts.js:7—90 静态 mixin，三状态、九方法与实例 timers；ResultsPage.vue:88/119/150—160 接线；旧定义已移除；实际销毁顺序运行见 O-2 | 结论=CLOSED
2-7 | 方案判定=A | 实际=符合 | 证据=src/web/artist-panel/ArtistPanel.vue SHA 同冻结；:489—505 键处理/离栏定时器及 modalOpen/panelPopover/activeElement/$el 守卫保持 | 结论=CLOSED
2-8 | 方案判定=A | 实际=符合 | 证据=src/web/dashboard/TasksPage.vue SHA 同冻结；:32/:45/:70 共用 detail，12798 B，无抽离/复制状态 | 结论=CLOSED
2-9 | 方案判定=A | 实际=符合 | 证据=src/web/waterfall/WaterfallPage.vue 目标七方法无改写；六函数体独立比较 BODY_EQUAL=true，openCtx 无 diff；clearIntent 七调用保留，见 §2.3 | 结论=CLOSED
2-10 | 方案判定=A | 实际=符合 | 证据=src/web/review/ReviewWorkbench.vue SHA 同冻结；:209 字面量 fetch 与 :236 verifyImport 流程不变；未造 import-flow.js | 结论=CLOSED
2-11 | 方案判定=A | 实际=符合 | 证据=src/server/waterfall/routes.js:22—86，冻结后差异为既有 M4 装配下沉/标签端点，未有本批再拆分；本批没有 services.js；1.3-17 的独立登记欠缺另列 R1 | 结论=CLOSED
2-12 | 方案判定=A | 实际=符合 | 证据=src/web/review/ReviewItem.vue SHA 同冻结，18545 B；同卡表单与四动作保留，未新增 ReviewActions.vue | 结论=CLOSED
3-1 | 方案判定=A′ | 实际=符合 | 证据=src/server/library/rename-undo.js:6—12 继承类与冻结原定义逐字同体，仅添加 export/迁移位置；renamer.js 旧类删除，四 instanceof 沿用同类 | 结论=CLOSED
3-2 | 方案判定=A | 实际=符合 | 证据=tests/unit/web/exit-flow.test.js SHA 同冻结；:51 CountingSource extends 同文件 :8 FakeEventSource 未改 | 结论=CLOSED
4-1 | 方案判定=C | 实际=符合 | 证据=src/server/platform/http-get.js:23—45，cap=8+4、命中 delete/set、超限删最早/close；独立 13 本地代理运行 capacity=12 renewedFirst=1 evictedSecond=2 latest=1，见 §7 | 结论=CLOSED
4-2 | 方案判定=A | 实际=符合 | 证据=src/server/platform/accounts/login.js:95/129/226/231 flows 保留查询与 size+1 ID；createAccountLogin 全体 SHA 与冻结相同，见 §2.3 | 结论=CLOSED
4-3 | 方案判定=A | 实际=符合 | 证据=src/server/platform/accounts/login.js:96/113/123/197/218/318 同平台登记及删除成对；同一 createAccountLogin 体相等 | 结论=CLOSED
4-4 | 方案判定=B | 实际=符合 | 证据=方案:144 S-04；src/server/platform/refresh.js:42/57/144/150/173/176 单在途轮与出口匹配；文件 SHA 同冻结 | 结论=CLOSED
4-5 | 方案判定=B | 实际=符合 | 证据=方案:145 S-05；src/server/library/renamer.js:77/91/179/185/195—223/333/341 单槽与覆盖/清空/失败快照匹配；createRenamer 体 SHA 同冻结，无 HTTP pending 消费面 | 结论=CLOSED
4-6 | 方案判定=C | 实际=符合 | 证据=方案:146—147 S-06/S-07；src/server/library/path-config.js:8/30—41 唯一 record；独立 500 条运行 length=200 first=resume r50 last=resume r249 paused=false copyIsolated=true，见 §7 | 结论=CLOSED
4-7 | 方案判定=A | 实际=符合 | 证据=src/server/http.js:92/95/139/143 在途加减与只读面同冻结，唯一 diff 为此前 M4 err.payload 响应体；计数面零改动 | 结论=CLOSED
4-8 | 方案判定=A | 实际=符合 | 证据=src/server/db.js SHA 同冻结；:23 WeakMap、:25/:28/:39 恢复原深度 d，未改成无条件归零 | 结论=CLOSED
4-9 | 方案判定=A | 实际=符合 | 证据=src/server/artist-panel/stream.js SHA 同冻结；:20 clients、:29 add、:30 close 删除，状态生命周期匹配 S-10 | 结论=CLOSED
4-10 | 方案判定=A | 实际=符合 | 证据=src/web/shell/scroll-visibility.js SHA 同冻结；:89—95 unbind 取消 raf/删除 WeakMap，符合 S-11，未新增第二清理路径 | 结论=CLOSED
4-11 | 方案判定=A | 实际=符合 | 证据=src/web/shell/error-report.js SHA 同冻结；:8/9 闭包态、:29/30 一次安装、:31—33 pagehide flush，符合 S-12 | 结论=CLOSED
4-12 | 方案判定=B | 实际=符合 | 证据=方案:153 S-13；src/server/main.js:50/61/88/102/110/111 登记槽，authorization:148 先实例化再在 :161/:210/:281 使用；旧槽本体保持、P5 新槽已登记 | 结论=CLOSED
4-13 | 方案判定=B′ | 实际=符合 | 证据=方案:154 S-14；src/server/waterfall/snapshot.js:14/17/18/56—58/65—68 上限8/淘汰/stale_view；文件 SHA 同冻结，前后端通过 viewId 关联 | 结论=CLOSED
```

## 4. 逐点迁移与旧写法消失

### 4.1 1.1-1：17 个原写点

旧行号来自已核验快照/方案 §3.1；新行号来自当前文件。合并多个赋值为一次入口没有丢掉对应义务。

| 原 ResultsPage.vue 行 | 当前落点 | 核查 |
|---|---|---|
| 317 q=value | ResultsPage.vue:264 → store.js:263 | query 同步接 page=1 |
| 318 page=1 | 同上 | 合并写 |
| 322 q='' | ResultsPage.vue:268 → store.js:263 | 清空与回首一起写 |
| 323 page=1 | 同上 | 合并写 |
| 329 allSources=false | ResultsPage.vue:273 → store.js:273 | 第一个分支 |
| 330 sources=[key] | 同上 | 同一分支 |
| 336 sources=list | 同上 | 多选切换/空列表归一 |
| 338 allSources=true | 同上 | 取消最后一源 |
| 339 sources=null | 同上 | 取消最后一源 |
| 342 page=1 | ResultsPage.vue:274 → store.js:269 | 切来源回首 |
| 346 allSources=true | ResultsPage.vue:278 → store.js:288 | 全部来源入口 |
| 347 sources=null | 同上 | 同一入口 |
| 348 page=1 | ResultsPage.vue:279 → store.js:269 | 回首 |
| 358 page=page | ResultsPage.vue:289 → store.js:269 | 翻页 |
| 360 expanded.splice | ResultsPage.vue:291 → store.js:293 | 翻页收起 |
| 369 list.push/splice | ResultsPage.vue:297 → store.js:297 | 单画师展开切换 |
| 373 otherOpen=!… | ResultsPage.vue:301 → store.js:304 | 父组开合 |

当前 `ResultsPage.vue` 对 `this.ui.*` 只有读取；原直接赋值、expanded 的 list 别名写与 splice/push 全被上述入口替代。`setResultsSources` 没有定义或消费，本轮核为空集，不新增无调用方入口。setter 不含默认参数、typeof/整数/范围校验或非法输入回退。搜索、来源过滤、分页和组展开测试均在本轮 e2e 的通过部分。

### 4.2 1.2-10：13 个原读取点

| # | 原 paging.spec.js 行 | 当前替身 |
|---|---|---|
| 1 | 36 items.map | :67—70 从卡片 workId/pageKey 去重，single→空串 |
| 2 | 161 wf.version | :192 readVersion，Number(wfVersion) |
| 3 | 166 pendingPage | :195 pendingIdle，wfPending==='0' |
| 4 | 168 四键快照 | :196—197 readView，保留 viewId |
| 5 | 200 wf.version | :225 readVersion |
| 6 | 204 pendingPage | :227 pendingIdle |
| 7 | 244 wf.version | :266 readVersion |
| 8 | 251 三键比较 | :271—273 显式投影 version/strict/items |
| 9 | 262 四键比较 | :280—281 version/strict/page/items |
| 10 | 310 wf.version | :326 readVersion |
| 11 | 314 refreshError | :330 错误提示 DOM count=0 |
| 12 | 316 四键快照 | :331—332 readView，保留 viewId |
| 13 | 340 双页签 read | :352 readView，:358 比较 viewId、:364 比较 page |

`:277/:278` 加载更多 200/45 张、`:336/:337` 200/46 张、`:362/:363` 另一文档不使分页过期的断言都保留。五个根属性与分辨率属性均有实际 e2e 消费者；原 `__vue__` 读取在 paging/restart-strict 中零命中。`waterfall.spec.js` 保留的实例面只有两处 `$listeners`，KPI 用例保留 `vm.$el` 取 DOM，均为方案明确允许。

### 4.3 B/B′ 的调用方与键集

panel 实际读取的 panelOpen/panelMode/panelSearch/panelSort/panelScroll/panelPopover/viewingArtistId/exceptionNotice/logsOpen/portExpanded/dashboardScroll 均在 §2.3 登记；task 的 selectedTaskId/search/statusFilter/otherOpen/mainSourceOpen/historyOtherOpen 及两个 surface 键匹配；results 的 q/page/sources/allSources/expanded/otherOpen 六键匹配。写入口均在 store 持有者内。

`1.3-14` 的两处解绑/重绑与 `1.3-15/16/18` 的导出消费面均逐条核过，见 §3。**1.3-17 例外：符号正确不能补偿调用方错误，判 OPEN。** `4-4/5/12/13` 的状态持有者、实际读者和显式出口见 §3/§2.3；B/B′ 没有擅改这些原状态语义。

## 5. 1.2-9 判据鉴别力与默认并发

### 5.1 实码核查

`_results-payload.js:102` 队列元素为完整 overview；`:119` 只在真实路由处理时出队，`:123—128` 显式传入 payload；`:140` 是唯一队列写入口。首屏之后才设置队列。换序用例完全经路由载荷输入；三处 `vm.kpis` 写已删除。

高亮用例观察 class、文本子树，第一次闪烁回调在页面内用 **40ms** 排第二次 `visibilitychange`，Node 只等待响应，减少跨进程延迟；这里的定时器制造被测的两次更新间隔，末态通过响应、文本和 class 等待，没有用固定长睡眠替代成功判定。

现行判定是 `dispatch2-on>=30`、`assign2.flash=true`、上升沿仅1次、`120<=off-on<200`、`off-assign2<140`。v4 的 `assign2-on>=80/<150` 已被替换，不照抄作者“断言未变”说法：本轮按用户点名的当前判据独立验其辨别能力。产品侧 `BatchKpiCards.vue` 与冻结副本 SHA 相同（6e46c2b76572a18839346fa98a0bf42051780226a38f8f096909d152136401df），`:99` 仍遇已存在 timer 即 continue，`:103` 仍消费 150ms token。

### 5.2 直接执行当前断言块的反例

下列命令读取当前 spec 的 **157—180 行原断言**，不复制实现、不改源文件，以人工可核数字轨迹运行。它验证的是断言辨别能力；不是声称已对产品做源码变异测试。正常轨迹先绿，故“所有反例都因脚本语法错误而红”不可能充当本证据。

```powershell
@'
const fs=require('fs'),vm=require('vm');
const {expect}=require('@playwright/test');
const source=fs.readFileSync('tests/e2e/dashboard/results-kpi.spec.js','utf8');
const body=source.split(/\r?\n/).slice(156,180).join('\n');
const cases=[['correct',40,70,150],['immediate',0,5,150],
 ['restart',40,70,220],['restart-small-delta',40,45,195],
 ['short20',40,10,20],['short60',40,45,60],['short119',40,70,119]];
for(const [name,dispatch2At,a2,end] of cases){
 const trace=[{t:0,flash:true,text:'12,346 \u9875'},
  {t:a2,flash:true,text:'12,347 \u9875'},
  {t:end,flash:false,text:'12,347 \u9875'}];
 try{vm.runInNewContext(body,{trace,dispatch2At,expect});
  console.log(name+': ACCEPT d='+dispatch2At+' a2='+a2+' win='+end+' tail='+(end-a2));}
 catch(e){console.log(name+': REJECT '+e.message.split('\n')[0]);}
}
'@ | node
```

实际输出：

```text
correct: ACCEPT d=40 a2=70 win=150 tail=80
immediate: REJECT 第二次派发须晚于首闪 30ms 以上（δ 下界，挡「立刻派发」）
restart: REJECT 窗口时长不得被拉长
restart-small-delta: REJECT 窗口不得被重新锚定到第二次赋值（不得重启）
short20: REJECT 窗口不得被截短
short60: REJECT 窗口不得被截短
short119: REJECT 窗口不得被截短
```

特别是 `restart-small-delta` 的窗口 195ms 虽过 `<200`，其尾段 150ms 被 `<140` 独立拦下，补上仅靠总时长上界的假绿区。立刻派发 0ms 被30ms驱动下界拦；119ms被120ms窗口下界拦。`assign2.flash`/上升沿另核窗口内真实更新与未先灭再亮。允许的测量带宽是 `[120,200)`，不把它宣称为逐毫秒精确验证150。

### 5.3 没有靠 retries/降并发/改产品窗口取绿

独立读 `playwright.config.js`：无 workers/retries/timeout 配置；本轮运行确实打印 `Running 227 tests using 7 workers`。spec 无 test.slow/configure 延长超时，无本用例长硬等，唯一新定时为上述40ms事件间隔；150ms产品实现与常量未改。该用例本轮全套 **ok 33**：

```text
  ok  33 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:100:1 › 441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口 (1.5s)
```

没有沿用一审“10/10”的重复运行结果；本轮独立执行是上述全套中的1次，足以证明本次默认并发绿，不宣称已证明长期无抖动。全套的截图失败另记 R2。

## 6. P5 拆分界面与调用面

| 拆分 | 当前边界与完整接线 | 旧位置反证 |
|---|---|---|
| main→authorization | 私有 activePixivAccountUids，授权/资格/补捞，返回四面；六个依赖全注入；main:50 先声明，:148 在 portQualifier 之后实例化，repo/login 惰性回调，startup/observer/listen 随后消费；publishLoginFact 留 main:237 | main 旧四函数定义0；新模块不反向 import main |
| renamer→rename-undo | 三符号一个定义，moveAll/undoMoves 两类调用均接；四处 instanceof 均认同一 UndoFailure | renamer 无三定义、无 UndoFailure 再导出；测试 import 无迁移需要 |
| review→undo | undoDecision 只在 undo；requireItem/repairExecuted/operator 等经参数注入；repairExecuted 仍在 review:183，供两消费方；原绑定 import 从 review 删除，头注改新归属 | undo 不 import review；原 undoDecision 体从 review 删除，返回面只装配 undo.undoDecision |
| login→browser | 常量和 launcher 一起迁，fs随迁，browser 仅导出 launcher；PROTOCOLS 四使用与流程状态仍留 login，签名/默认注入保持 | login 无常量/launcher 定义；browser 不 import login，无常量副本 |

反证命令与本轮输出：

```text
rg -n 'class UndoFailure|function undoMoves|function moveAll|export.*UndoFailure' src/server/library/renamer.js
RENAMER_OLD_RG_EXIT=1
rg -n '^import.*review' src/server/attribution/undo.js
UNDO_REVERSE_RG_EXIT=1
rg -n CHROME_CANDIDATES src/server/platform/accounts
src/server/platform/accounts\browser.js:2:// CHROME_CANDIDATES 是 launcher 的唯一输入，随实现同文件持有（不形成反向依赖、不复制常量）。
src/server/platform/accounts\browser.js:6:const CHROME_CANDIDATES = [
src/server/platform/accounts\browser.js:14:  const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
rg -n 'function (qualifyPixivPorts|pixivAuthorization|onArtistAccountBound|activePixivAccountUids)' src/server/main.js
MAIN_OLD_RG_EXIT=1
```

退出码1在这些 rg 上表示0命中。新模块都没有模块级可写状态；authorization 组合根槽已登记 S-13；UndoFailure 是 A′ 原类迁移，非新增继承体系。renamer 类/回退体、browser 常量/launcher 与冻结体核对没有业务改写；undo 唯一参数化差别为 OPERATOR 经注入取得。

独立假依赖运行 `createAuthorization`，使首账号无凭据、第二账号有假凭据，同时走 P 成功补捞和 D 失败日志；无真实账号/出网。断言包括六依赖消费、八口核验、目标99与授权7不混淆、成功与失败事件。实际输出：

```text
{"authorizationAccount":7,"isolationAccount":2,"ports":8,"fetches":[["D",42],["P",99,7]],"events":[{"type":"backfill_failed","platform":"D","accountUid":42,"reason":"fake-failure"},{"type":"backfill_completed","platform":"P","accountUid":99,"total":1}]}
```

这同时核实隔离枚举仍保留原“首活动账号”语义，不擅自改成授权凭据账号。回退/撤销/登录既有单元与集成链随本轮 node --test 0 fail；没有因服务端拆分删改它们的断言。

## 7. P2 可复跑运行证据（补足一审 O-5 的证据局限）

### 7.1 4-1：命中续期、超容量淘汰与连接复用

下面是本轮实际执行的完整命令；13个桩只监听本机，HTTP 响应由桩生成，不连接目标站，不读凭据，不写文件。填满12键后先命中0使其续期，再放入第13键；因此被淘汰的应是1而非0。后续访问验证0仍复用、1重建、最新键仍复用。

```powershell
@'
import net from 'node:net';
import assert from 'node:assert/strict';
import {httpGet} from './src/server/platform/http-get.js';
import {LIMITS} from './src/server/platform/limits.js';
const cap=LIMITS.PORT_CANDIDATES.length+4;
const servers=[],sockets=new Set(),connections=[];
try{
 for(let i=0;i<cap+1;i++){
  connections[i]=0;
  const server=net.createServer(socket=>{
   connections[i]++;sockets.add(socket);
   socket.on('close',()=>sockets.delete(socket));let buffer='';
   socket.on('data',chunk=>{
    buffer+=chunk.toString();
    for(;;){
     const end=buffer.indexOf('\r\n\r\n');if(end<0)return;
     const request=buffer.slice(0,end);buffer=buffer.slice(end+4);
     socket.write(request.startsWith('CONNECT ')
      ?'HTTP/1.1 200 Connection Established\r\n\r\n'
      :'HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: keep-alive\r\n\r\nOK');
    }
   });
  });
  await new Promise((resolve,reject)=>{
   server.once('error',reject);server.listen(16099+i,'127.0.0.1',resolve);
  });servers.push(server);
 }
 const hit=async i=>{
  const r=await httpGet('http://127.0.0.1:19999/local-audit',{
   egress:{kind:'proxy',url:'http://127.0.0.1:'+servers[i].address().port}});
  assert.equal(r.ok,true);assert.equal(r.body,'OK');
 };
 for(let i=0;i<cap;i++)await hit(i);
 await hit(0);await hit(cap);await hit(0);await hit(1);await hit(cap);
 assert.equal(connections[0],1);assert.equal(connections[1],2);
 assert.equal(connections[cap],1);
 console.log(JSON.stringify({capacity:cap,keys:servers.length,
  renewedFirst:connections[0],evictedSecond:connections[1],latest:connections[cap],connections}));
}finally{
 for(const s of sockets)s.destroy();
 await Promise.all(servers.map(s=>new Promise(r=>s.close(r))));
}
'@ | node --input-type=module
```

```text
{"capacity":12,"keys":13,"renewedFirst":1,"evictedSecond":2,"latest":1,"connections":[1,2,1,1,1,1,1,1,1,1,1,1,1]}
```

`close?.()` 调用位置独立核在 `http-get.js:42`，没有 destroy 替代；运行的连接重建/复用结果与 LRU 次序吻合。没有为测试新增缓存读取公开面。

### 7.2 4-6：500条只留最后200条

```powershell
@'
import assert from 'node:assert/strict';
import {createPathConfig} from './src/server/library/path-config.js';
const p=createPathConfig({repo:{ensureConfig(){}},initialRoot:'D:/audit-fake-root'});
for(let i=0;i<250;i++)p.gate.pause('r'+i);
for(let i=0;i<250;i++)p.gate.resume('r'+i);
const h=p.gate.history();
assert.equal(h.length,200);
assert.deepEqual(h[0],{action:'resume',reason:'r50'});
assert.deepEqual(h.at(-1),{action:'resume',reason:'r249'});
assert.equal(p.gate.isPaused(),false);
h[0].reason='mutated';
assert.equal(p.gate.history()[0].reason,'r50');
console.log(JSON.stringify({pushed:500,length:h.length,first:p.gate.history()[0],
 last:h.at(-1),paused:p.gate.isPaused(),copyIsolated:true}));
'@ | node --input-type=module
```

```text
{"pushed":500,"length":200,"first":{"action":"resume","reason":"r50"},"last":{"action":"resume","reason":"r249"},"paused":false,"copyIsolated":true}
```

## 8. 必跑验证：命令与原样输出摘录

成功逐例行不全抄；以下汇总、环境诊断、失败原文均来自本轮工具实际输出，未借用施工/一审日志。未跑构建、未改配置。

### 8.1 node --test

实际命令是 `node --test`；shell 仅缓存 stdout/stderr 并筛去以 `✔ ` 开头的成功逐例行，以保留全部诊断/错误/汇总：

```powershell
$runOut=@(& node --test 2>&1)
$runCode=$LASTEXITCODE
$runOut | Where-Object { $_.ToString() -notmatch '^✔ ' }
"EXIT_CODE=$runCode"
```

汇总原文：

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 20577.4552
EXIT_CODE=0
```

本机候选口被现有代理内核占用，若干既有真实端口全链分支仅执行退化断言；这限制端口实网覆盖，不能把1023通过解释为所有端口场景都执行。诊断示例原文：

```text
[行10] 环境诊断：候选口 7911,7912,7913,7914,7915,7916,7917,7918 已被外部进程占用（本机 verge-mihomo 代理内核），按监听核验不过降级；全链断言在自持监听 [] 上执行。
[行10] 场景「a 选口转发链」需自持监听 2 个，本机 0 个——全链分支未执行，仅执行退化断言。
[行10-补] 无自持监听：探测全链分支未执行，仅执行退化断言（无凭据不合格）。
[r6 R3-B01] 无自持监听：正链合格分支未执行（退化断言已由无凭据分支覆盖）。
﹣ r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过） (5.2937ms) # SKIP
```

`refresh.test.js` 本轮未红，无“红后只挑一次绿”的处理；文件与 `refresh.js` 均独立核 SHA 同冻结。没有触发派单“若红则单文件复跑”分支。

### 8.2 e2e：原命令与环境回避运行

**第一次，原样指定命令**：

```text
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
Error: EPERM: operation not permitted, unlink 'D:\program files\tools\codeg-YDP\test-results\.last-run.json'

Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\test-results\.last-run.json'
```

退出码1，未产生用例结论。按 PLAYBOOK.md:321 使用临时 output 目录，启动探针又遇到进程代理环境不被 Playwright 支持：

```text
TypeError: Protocol "socks5h:" not supported. Expected "http:"
```

因此最终回避命令只清理当前测试子进程的代理变量（不读取/打印代理值，不改用户配置），不指定 workers/retries，不改测试：

```powershell
$env:HTTP_PROXY=$null
$env:HTTPS_PROXY=$null
$env:ALL_PROXY=$null
$env:NO_PROXY='127.0.0.1,localhost'
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard --output=D:/tmp/legacy-build-second-r1-e2e
```

启动与末行原文：

```text
[WebServer] (node:31368) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)

Running 227 tests using 7 workers

  3 failed
    [chromium] › tests\e2e\waterfall\preview.spec.js:42:1 › 690 点击封面在软件内部打开大图预览（不离开瀑布流页面） ──────────
    [chromium] › tests\e2e\waterfall\tag-display.spec.js:70:1 › 41/B05-R3 迟到译表不改写已选文本：挂起取表→交互边界→释放响应
    [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 ──
  224 passed (1.2m)
```

三份失败输出中的直接原因原文分别为：

```text
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B03\screenshots\preview\01-690-点击封面在软件内部打开大图预览（不离开瀑布流页面）.png'
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B03\screenshots\tag-display\04-41-B05-R3-迟到译表不改写已选文本：挂起取表→交互边界→释放响应.png'
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B03\screenshots\waterfall\22-697-列数单一设置：全档可选、-8-档生效并刷新保持、自动回断点表.png'

       at fixtures\proof.js:51

      49 |     async ({ page }, use, testInfo) => {
      50 |       await use();
    > 51 |       await shot(testInfo, page);
         |       ^
      52 |     },
      53 |     { auto: true },
      54 |   ],
        at Object.base.extend.shotAfterEach.auto (D:\program files\tools\codeg-YDP\tests\e2e\fixtures\proof.js:51:7)
```

**隔离复跑**（同样仅当前 shell 清代理）：

```text
npx.cmd playwright test tests/e2e/waterfall/preview.spec.js:42 tests/e2e/waterfall/tag-display.spec.js:70 tests/e2e/waterfall/waterfall.spec.js:340 --output=D:/tmp/legacy-build-second-r1-isolate
Running 3 tests using 3 workers
  ok 3 [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 (1.6s)
  x  2 [chromium] › tests\e2e\waterfall\preview.spec.js:42:1 › 690 点击封面在软件内部打开大图预览（不离开瀑布流页面） (1.3s)
  ok 1 [chromium] › tests\e2e\waterfall\tag-display.spec.js:70:1 › 41/B05-R3 迟到译表不改写已选文本：挂起取表→交互边界→释放响应 (1.6s)
  1 failed
    [chromium] › tests\e2e\waterfall\preview.spec.js:42:1 › 690 点击封面在软件内部打开大图预览（不离开瀑布流页面） ──────────
  2 passed (5.5s)
```

预览失败原因仍为同一截图 EPERM。3 workers 是3个文件的默认并发结果，没有传 `--workers`。本轮 runner 均自然退出，不存在“全 ok 只差末行”状态，**没有停止任何 webServer**；无需编造停服 pid/统计。全套启动 webServer pid 为31368，隔离运行 pid为53160。

### 8.3 四校验器

```text
node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B05
PASS T1 行数 — 表 153 / 计划 153
PASS T2 seq 序列 — 153 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 123 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 41 / 已实现 66 / 待依赖 15 / （待填） 30 / 不涉及 1
PASS BATCH-TABLE B05

node tools/verify-readers.mjs
扫描产出面 src .js 140 文件 / 消费面 src .js+.vue 199 文件 / tests .js 228 文件
产出键路径 971 条 / 唯一属性名 552 个
消费读点 src 9126 / tests 28895（按属性名全局计数，不归因对象）
判定：ZERO_READER 0 / TEST_ONLY 87 / 通过 884
PASS ZERO-READER keys=971
```

四命令退出码均0；batch-plan 仅摘录末行，readers 仅省略87条 TEST_ONLY 明细。它们证明结构校验通过，不替代 R1 的调用边实读或 R2 的运行 gate。

### 8.4 体积

```powershell
$bad=@(Get-ChildItem src,tests -Recurse -File | Where-Object {
  $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$'
})
$bad | Select-Object FullName,Length
"COUNT=$($bad.Count)"
```

```text
COUNT=0
```

关键候选体积：main 15592 B、authorization 2984 B、renamer 17393 B、rename-undo 2022 B、review 13283 B、undo 3920 B、login 14290 B、browser 1584 B、store 15633 B、ResultsPage 14827 B、useResultsToasts 3996 B、WaterfallPage 19452 B、WaterfallMasonry 4972 B、results-kpi 18223 B、paging spec18793 B、waterfall spec19914 B。未修改钩子。两个JSON数据表不在用户本单指定的代码扩展名清单内。

## 9. 一审五条观察逐条复核

### O-1：升为阻断 R1

判 **阻断**。一审正确发现漂移，却以“不是本批造成”免除了本批的登记义务。实际 import 方和登记方不一致，属于本条交付本身未完成；完整触发/直接证据/解除条件见 R1。

### O-2：保留观察，纠正“钩子顺序等价”说法

判 **观察，不阻断**。实际落在 `src/web/dashboard/useResultsToasts.js`，与方案的 toast 子目录不同；但新文件职责、公开导出、状态持有者、单向 import 和全部九方法边界一致，ResultsPage 没有留下重复实现。这一位置差别没有形成第二路径或实质职责变更。

`$once('hook:beforeDestroy')` 与选项 `beforeDestroy` 的**调用顺序不相同**。本地 Vue 实现 `node_modules/vue/dist/vue.runtime.common.dev.js:3992—4000` 先调用全部选项钩子，再 emit hook 事件。本轮用真实 Vue 和实际 mixin（只替换 tokens/计时器为内存假件）运行 `$destroy()`，得到：

```text
{"hookOrder":["component-beforeDestroy","toast-clear"],"toasts":[],"timerInstance":true}
```

当前组件 `ResultsPage.vue:174—176` 的自有钩子只退订 crawl 与 visibilitychange；没有读取/改写 toast/timers。随后同一同步销毁过程内唯一清理调用仍执行，当前没有因顺序差异造成的消费端反例。故不能把“不完全同序”直接当功能阻断；同时撤销施工报告“早于组件自身 beforeDestroy”的说明。销毁清理与定时器仍在同一 mixin，未叠加第二清理通道。

### O-3：保留观察，本轮未复现

判 **观察，不阻断**。本轮 node 全量 0 fail；`refresh.js` SHA见§2，`tests/integration/platform/refresh.test.js` SHA独立计算为 **579838a90cdc1b1a961f1cd94751b1f42d54cd11087fb3c5cb621b8fe784fc79**，同冻结。没有本批产品改动或本轮稳定红的证据。历史偶发不能冒充本轮失败，也不能因本轮绿宣称历史抖动已修复；本轮不需要触发“红后复跑”分支。

### O-4：保留观察，测试两条断言不能证明完成渲染

判 **观察，不阻断**。`results-restart.spec.js:14` 读的是 `data-page`，它由会话页码驱动；`:15` 一次性读桩请求数组末项，证明最多是新页请求已发起，不能单独保证末页响应与画师列表已渲染。该文件 SHA **217246c1bedd35475fbf1c33ee173ab16578949468a6efc4830c3f1b4de149a8** 与冻结相同，不在本批施工集合。更完整页码/列表行为另有本轮通过的 results-paging 用例；未找到本批改动引起的反例，本轮该重启用例也通过。

### O-5：保留“没有仓内专用回归用例”的观察，运行证据已独立补足

判 **观察，不阻断**。一审将两条仅凭20行实读推成“无功能风险”，论证过强；本轮没有采用施工报告的不可复跑输出，而是独立执行 §7 两个完整命令，并把命令和实际输出同时留入本报告。最高要求接受“命令＋实际输出”，方案也未要求为P2新增测试文件，所以“没有落盘 .test.js”本身不构成缺项。本轮补证不等于宣称新增了仓内自动回归覆盖。

以上观察中只有 O-1 升阻断；O-2/O-3/O-4/O-5 均给出不阻断的实际理由。另立 R2 为本轮新增验收环境阻断，不将它藏在观察项中。

## 10. 五项逐条结论与写入边界

1. **功能完整：未全部成立。** 45行已全覆盖，44条改动/零代码义务闭合；1.3-17登记仍错位；e2e必跑出口未得0 failed。不能签发全量PASS。
2. **模块化：代码改造面满足，登记闭合仍有R1。** 五个新职责文件均单向依赖/组合装配；存量类仅迁移；状态在登记持有者内；COUNT=0。跨域登记仍有一条未精确指向实际消费文件，不能据“同域”免除。
3. **禁止补丁套补丁：本轮改造面成立。** 三个服务端旧定义已消失，没有兼容再导出；toast/store/DOM观测面各有唯一实现，没有恢复内部直写旁路。
4. **禁止给不存在的东西加判定：本轮改造面成立。** 新setter有实际调用且无重复入参校验；六个DOM属性有消费者；无新增无读者公开面。P2容量与历史限额照已PASS方案，不重审其选值。
5. **良好修改空间：本轮改造面成立。** 回退、撤销、浏览器启动、授权、toast按功能边界分离；没有重复SELECT/常量/窗口计时器；小改动已有明确归属。登记错误的修复应在登记载体处完成，不能以再迁代码补文档。

审核开始与写报结束分别对 `src/`、`tests/`、`tools/`、`ledger/` 全树以及 AGENTS/HANDOFF/PLAYBOOK/playwright.config.js 取 SHA-256 清单，在会话内逐路径对比。结束核查实际输出：`verifiedFiles=485, changed=[], removed=[]`。45行报告格式核查：`rows=45, unique=45, expected=45, missing=[], extra=[], closed=44, open=1`。

本轮唯一手工新建文件为本报告。测试自身产生的运行产物遵循测试既有行为；未改 `src/`、`tests/`、`tools/`、`ledger/`、方案、AGENTS/HANDOFF/PLAYBOOK、钩子、配置，未执行 git add/commit/checkout/stash。未访问生产实例、生产数据库或凭据；没有读取旧工程、旧补丁链或禁读tag。

**审结：FAIL/2；44 CLOSED、1 OPEN。R1登记交付与R2技术出口均解除后方可推进通过判定。**
