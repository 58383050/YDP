> 主控转写：记账二审 r2（codex ultra，只读沙箱）原文，因沙箱拒绝写盘由主控逐字节转写；正文未改写。源 `D:/tmp/b04m3m4fbrev2s.last`，21683 B。

报告写入被只读沙箱拒绝，未落盘。以下为完整报告，可由主控原文转写至 `artifacts/B04/m3m4-fillback-second-review-r2.md`。

# B04 · M3+M4 记账二审 r2

## §0 判据与阻断口径

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

仅功能缺漏阻断：未落地、实测判错、数字失真、崩溃/不可达、缺可运行证据。已实现虚报、反向漏判、状态与事实相反或不存在的证据锚点按功能缺漏处理。描述层观察不计数、不阻断、不要求重审。

本轮对象仅为10行改判。独立读取当前原件、源码与用例，亲跑能跑的 unit/integration；一审 PASS 和本会话上轮意见均未充当证据。沿用 Stop That Shit 的只读审查方式。未改账、产品或旧报告，未执行 `git add/commit/stash/checkout`。探针、快照及导出缓冲在内存执行，未写 `D:/tmp/`。

## §1 候选核对

| 文件 | 本次字节 | SHA-256 |
|---|---:|---|
| `artifacts/B04/fill.json` | 326884 | `b6a77dac1f72b02f705abf8fd7d0cf147c6bf73d6a48857123a110f6b57b0e13` |
| `artifacts/B04/rule-table.md` | 878232 | `d34814ba008e710cb4d58e0f03ce81b101790b6c5a7fe8e16ab5d72cefebd867` |
| `artifacts/B04/m3m4-fillback-r2.md` | 32118 | `683decd0207362ff4902dcf01d408221ffc689adc552945f372395ab535334d5` |

末次复核仍为以上字节和哈希。

整改报告末行确为：

```text
M3M4 FILLBACK R2 DONE n=10 142=已实现99/待依赖3/未实现40
```

独立重建范围：`m3-report.md:4` 的56行＋`m4-report.md` §2首列86行＝142。实测：

- 142行：99已实现／3待依赖／40未实现。
- 全315行：106已实现／4待依赖／205未实现。

数字机械统计正确，不代表每行分类正确。

10行及1017的 `ledger.record` 与 `02_` 原件对应对象深比较，全部相同。

以下缩写：

- **G**：`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`
- **UI**：同目录 `UI_CHOICES_EFFECTIVE.json`
- **web**：`src/web/dashboard/`
- **e2e**：`tests/e2e/dashboard/`

## §2 必判1—8

### 1. E01：250改待依赖是否成立

**判定：原“已实现”虚报已关闭；待依赖可成立。**

独立将 G:1598 切为：

1. 默认进入端口页。
2. 端口页内容边界、其他来源区域及八卡布局。
3. 成果、批次汇总、任务和轮次历史经其他分页查阅。
4. 四页签名称顺序、全局入口及既有功能保留。
5. 浏览不改变后台、不混入下载。
6. “只显示端口”属于内容范围限定。

实读 `DashboardPage.vue:19/:21/:25` 及 imports/components，只挂载 `PortMonitorPage`、`RuntimePage`、`TasksPage` 三个本体。全仓组件检索未发现成果内页消费链；`labels.js:10` 的 `results` 只是页签 key。**成果与批次汇总查阅确实仍缺。**

当前250：

- loc明确三页已交付、成果未挂载及 `tab=results` 可见子组件为0。
- ev明确成果查阅未交付。
- `status=待依赖`，`depends=["@M5"]`。
- 全fill旧假措辞“四内页分页挂载”命中0。

按 `BATCH_PLAN.md:210—213/:219` 核三条件：

| 条件 | 独立证据 |
|---|---|
| 已有运行期交付 | 默认页、页签、内容分离和三个本体存在生产链；`dashboard-shell.spec.js:16/:26` 有真实断言与通过记录；任务GET本次集成通过。 |
| 完整功能有明确承接 | `construction-plan.md:225` 列出 ResultsPage 职责；`:667` 将成果内页121行分配M5；`AGENTS.md:107` 同向。 |
| 已交付边界、缺段及依赖点明确 | 当前loc/ev/plan逐项记载成果未交付及M5去向，未把缺段计为已实现。 |

`@M5` 是B04内部里程碑去向。本单按用户指定的M3+M4记账范围核其部分交付与后续承接。`:247` 禁止部分交付冒充整行已实现，本行已撤销该虚报，没有提前验收成果页。

整改报告“一切有归属缺段均不适用:247”的泛化解释，不作为本报告依据，也不推广为新规则。

### 2. E02：9行是否都能抬为已实现

**8行成立；324仍有直接义务缺段。E02只能部分关闭。**

| seq | 本轮独立切分的义务与证据 | 判定 |
|---:|---|---|
| 301 | 事件单开、新开旧关、同条收起；详情在自身条目下，不删证据、不串其他开合层级。`TaskDetail.vue:52—55` 传当前events/taskId；`TaskFailureTimeline.vue:34/:67/:115` 实际导入消费状态机。unit`:115`和e2e task-page`:149`覆盖单开替换；本次真实模板点击详情数1→1→0，原事件不变。 | 已实现成立 |
| 302 | 首次事件全收起，未恢复异常不提前展开；倒序摘要仍在，显式点击才显示详情，不自动打开父组。`TaskFailureTimeline.vue:100—103` 初始化，`:20—25` 摘要，`:34` 条件详情；真实SFC初始详情0，unit通过。 | 已实现成立 |
| 303 | 保主组类型，B任务事件/步骤全收起；不沿用A事件或相同编号，不因B异常抢开。`TaskDetail.vue:148—149`、`TaskFailureTimeline.vue:105—112` 实际消费。unit`:55/:115`通过；本次A/B使用相同event id，切B全收起，显式打开只有B详情。 | 已实现成立 |
| 318 | 同源再点收起、异源替换、允许全关/重开；收起后汇总紧跟、无占位、不删数据。`TaskLastRound.vue:34/:43/:98—100` 实际消费。unit`:123`、e2e last-round`:17`、scroll`:174`有据；本次SFC开→关→重开，关闭后只有cards与汇总，来源数据不变。 | 已实现成立 |
| 324 | 原件要求随**右侧可用区域**变窄改三卡单列，并保留顺序、单位、未知状态和其他指标。固定KPI及600px窗口纵排有证；但宽视口合法拖窄右栏不触发当前媒体查询。 | **已实现不成立** |
| 1015 | UI[24]引用G138，跟随131。`task-view.js:19—20/:60`→`TaskGroups.vue:108`；`task-routes.test.js:15`真实集合、24h、全部可查断言本次通过。 | 同父行，成立 |
| 1016 | UI[25]引用G139，跟随132。`TaskGroups.vue:47/:48/:53/:54` 消费画师、状态、卡数、页数；integration`:15`保留身份及合法字段，本次通过。 | 同父行，成立 |
| 1018 | UI[27]引用G141，跟随134。`RuntimePage.vue:28—31/:110—111`消费真实GET；`port-observer-query.test.js:315`、`dashboard-routes.test.js:58`本次通过。 | 同父行，成立 |
| 1108 | S14直接两项：取消独立队列导航/页；逐任务状态和详情并入仪表盘。当前生产链存在，真实状态集合与失败/重试/恢复链本次集成通过。AppBar无队列入口；实际parseHash对队列路径返回home。 | 已实现成立 |

重新读取跟随状态：

```text
131=已实现 → 1015=已实现
132=已实现 → 1016=已实现
134=已实现 → 1018=已实现
133=未实现 → 1017=未实现
```

1017属于其余305行，逐字节未变，没有被邻行误抬。

断言覆盖边界：

- `task-page.spec.js:102` 跨任务样例实际使用lastRound主组；failure清空另由真实watcher、unit和本次同id SFC探针证明。
- `task-page.spec.js:149` 没有点击前显式断言所有body为0；本次实际SFC初始化补证。
- `logs-modal.spec.js:67` 只枚举日志/诊断路由，不能当队列专测；1108负向另有实际解析器、AppBar和dashboard-shell证据。
- 324的600px窗口通过不能替代右侧区域变窄的触发场景。

### 3. 改动边界

自建当前候选内存字节快照：326884B、sha=`b6a77dac…`，再读相同。

第一路基线 `D:/tmp/fill-before-r2.json`：

```text
bytes=316878
sha256=f5cae06fe1c89269d67313502eff7fbae314927484edde79fcc2601d91368e60

rows_before=315 rows_after=315 key_set_identical=true
changed_keys=[250,301,302,303,318,324,1015,1016,1018,1108]
fields={loc:10,plan:10,ev:10,status:10,depends:7}
id_changed=0 outside_changed=0
top_level_metadata_unchanged=true
```

depends七处＝250新增一处，六个原`@M4`数组删除。250改前为键缺失，非null。

305行原始JSON对象字节片段逐条比较：`RAW_DIFF=[]`。按seq连接后，两侧SHA均为：

```text
667c988821d5b8620da1c8e221d573ad0e8fd97ea5e8933fccdd2eef4060fe9f
```

第二路旁证：

- `D:/tmp/fb-review-selfsnapshot.json` 是另一份r1候选，完整字节与改前相同，独立比较也只变上述10行。
- `D:/tmp/fb-rule-table-gen.md` 为868066B、sha=`fbe3fb00…`的改前导出表，独立比较315行，变化seq仍恰为上述10个。

边界成立。没有把自建当前快照冒充改前基线。

### 4. 锚点

以下21处均实开确认属于真实 `test(` 声明，并读取断言体：

| 文件 | 声明行与覆盖 |
|---|---|
| `tests/unit/web/task-state.test.js` | `:55`主组继承；`:115`事件开合/清空；`:123`来源开合；`:142`三KPI顺序、单位、未知 |
| `tests/e2e/dashboard/task-page.spec.js` | `:77`集合/搜索；`:102`主组开合/跨任务；`:149`时间线/单开 |
| `tests/e2e/dashboard/task-last-round.spec.js` | `:17`同源收起、汇总及未知KPI |
| `tests/e2e/dashboard/task-scroll.spec.js` | `:174`通栏及汇总位置；`:185`仅600px视口纵排 |
| `tests/e2e/dashboard/runtime-page.spec.js` | `:14`请求口径与四种任务状态 |
| `tests/e2e/dashboard/dashboard-shell.spec.js` | `:16`名称顺序；`:26`默认/重开；`:42`滚动记忆；`:111`入口负向 |
| `tests/e2e/dashboard/logs-modal.spec.js` | `:67`日志/诊断路由负向 |
| `tests/integration/crawl/task-routes.test.js` | `:15`真实任务集合/字段；`:71`真实失败重试恢复链 |
| `tests/unit/crawl/port-observer-query.test.js` | `:315`运行状态口径 |
| `tests/integration/crawl/dashboard-routes.test.js` | `:58`runtime GET |
| `tests/unit/crawl/port-observer.test.js` | `:116`真实调度计数 |

新loc/ev所指生产语句亦实读，包括：

- `DashboardPage.vue:19/:21/:25/:39/:43—44`
- `TasksPage.vue:32/:93/:132/:153`
- `TaskDetail.vue:52—55/:148—149`
- `TaskFailureTimeline.vue:34/:67/:100—118`
- `TaskLastRound.vue:34/:43/:98—100`
- `TaskRoundSummary.vue:47—50/:78/:123—129`
- `TaskGroups.vue:47—54/:108`
- `RuntimePage.vue:28—31/:110`
- `src/web/shell/routes.js:7—28`

实跑：

```text
node artifacts/B04/evidence/m4-anchor-scan.cjs

scanned=62 anchors against src/web/dashboard/labels.js (159 symbols)
ANCHORS OK n=62
```

原件对象起始行＋index能定位真实记录；注释行如`TaskRoundSummary.vue:122`紧邻实际代码，不是不存位置。324问题是实现没有完整履行义务，不是锚点不存在。

### 5. 三本账

- fill全315行实际106/205/4；142范围99/40/3。
- 在内存执行仓库导出器，仅拦截目录创建和写盘，得到878232B、sha=`d34814ba…`，与当前rule-table逐字节相同。
- `verify-batch-table.mjs B04`实跑T1—T7 PASS，统计106/205/4。
- CSV共555行，142范围对应134个G-CAND全部仍为“未设计/未实现/未验收”；其余4个UI及4个S记录本就不在536个G行内。
- CSV终局勾选延后合规。

机械同步与计数通过；fill和导出表共同携带324错误分类，不能以同步替代功能正确。

### 6. gate与不回归

| 命令/检查 | 本会话实际结果 |
|---|---|
| `node --test` | exit1；836 tests／402 pass／433 fail／1 skip，伴随433个`mkdtemp EPERM` |
| `TEMP=D:/tmp TMP=D:/tmp node --test` | 同样exit1、402/433/1；**未能自跑取得全量成功结果，不算本次通过** |
| 相关unit五文件 | exit0；40 tests／40 pass／0 fail／0 skip |
| task-routes＋dashboard-routes integration | exit0；12 tests／12 pass／0 fail／0 skip |
| 体积机检 | `SIZE_COUNT=0` |
| `verify-batch-plan.mjs` | `PASS V1–V7` |
| `verify-schedule.mjs` | `PASS SCHEDULE（55项/1120条/后发19）` |
| `verify-batch-table.mjs B04` | 106/205/4；`PASS BATCH-TABLE B04` |
| `verify-readers.mjs` | `PASS ZERO-READER keys=801` |
| `srfixhash3.cjs` | `TOTAL_BYTES=645394 FILES=83 MISSING=0` |
| `git status --short -- src tests` | 66行 |

本轮前后83文件完整哈希清单比较：

```text
code_manifest_identical=true
```

本次亲跑命令：

```text
node --test tests/unit/web/task-state.test.js tests/unit/crawl/port-observer-query.test.js tests/unit/web/store.test.js tests/unit/web/scroll-visibility.test.js tests/unit/web/routes-m4.test.js

node --test tests/integration/crawl/task-routes.test.js tests/integration/crawl/dashboard-routes.test.js
```

既有成功记录单列，不冒称本次跑验：

- `D:/tmp/r2-nt-bare.txt`：92129B，sha=`b8639cd99fecc7aa62885e3db2efcd6fe8d78912ec45013b5d0ba6e2e190e55d`；`:854/:856/:857/:859`记录836/835/0/1。
- `D:/tmp/r2review-nodetest.txt`亦有836/835/0/1。
- `D:/tmp/m3m4-r2-nodetest-FRESH.txt`实际为745/744/0/1显式子集，未将它冒称836全量。
- `D:/tmp/m3m4-r2-e2e-target.txt:4—15`列出12个具名用例，`:16`为12 passed（8.6s）；FRESH`:17`为12 passed（8.8s）。本会话未重跑Playwright。

本次编译当前真实SFC、调用真实模板click和watcher，输出：

```text
301_302_REAL_TEMPLATE_CLICK PASS initial=0 click21=1 click22=1 reclick22=0 raw_events_unchanged=true

303_ACTUAL_SFC_EQUAL_EVENT_ID PASS:
switch_to_B=all_closed
explicit_open=B_ONLY_DETAIL
A_detail_absent
openStep=null

318_REAL_SFC PASS open-close-reopen=true
closed_children=["task-last-round-cards","TaskRoundSummary"]
raw_last_round_unchanged=true
```

这些是Vue/VNode层运行证据，未冒称浏览器像素或Playwright运行。

### 7. 五项逐条表态

| 项 | 判定与依据 |
|---|---|
| 1 功能完整 | **不成立**。324仍有直接响应式义务缺段，却被抬为已实现。其他9行改判有相应证据。 |
| 2 模块化 | 本单范围成立。未改产品依赖，体积count0；40例unit、12例integration通过。全量运行限制如实说明。 |
| 3 禁止补丁套补丁 | 本单范围成立。修同一权威fill并确定性导出，无产品覆写、旁路或新增补丁实现。 |
| 4 禁止不存在的判定 | 本单范围成立。无新增产品公开面或校验分支，零读者801通过。324归功能状态错误，不重复计结构阻断。 |
| 5 修改空间 | 本单范围成立。改动集中10行，id及其余305行字节不变，导出仍为单源。 |

### 8. 一审r2观察项

| 项 | 独立分类 |
|---|---|
| 250改前depends缺失，非null | 描述层，不阻断。实测改前`hasOwn=false`，当前为合法数组。 |
| 注释/对象起始锚点 | 描述层，不阻断。真实记录可定位，代码/断言紧随且已实读。 |
| 8.6s与FRESH 8.8s | 描述层，不阻断。两份记录均为相同12例通过，没有混改通过数。 |
| 范围外旧措辞 | 描述层，不阻断。305行未动，不要求扩范围改旧报告。 |
| Playwright PATH | 环境层，不计功能阻断。未重演历史PATH修复，也未据此声称本次e2e通过。 |
| “容器查询”注释实际为视口查询 | 注释本身属于描述层；右侧区域变窄仍横排属于另一项直接行为缺漏，按R2-E01阻断。 |
| logs-modal`:67`泛称队列负向 | 描述层，不阻断。该测试只测日志/诊断，实际解析器和入口另有队列负向证据。 |
| 全量与显式子集文件并列 | 记录层观察，不阻断。本次已区分836全量和745子集，未混算本次结果。 |

## §3 新发现

### R2-E01（阻断）：324缺右侧可用宽度触发布局的路径，不能判整行已实现

**账目**：`artifacts/B04/fill.json:1150`为已实现；loc/ev引用`TaskRoundSummary.vue:122—131`和`task-scroll.spec.js:185`，声称该义务已完整履行。

**权威义务**：G:2519要求“当右侧可用区域变窄”时每卡完整一行、固定顺序上下排列，以真实可读、可操作的可用宽度适配。触发对象是右侧区域。

**当前生产路径：**

1. `TasksPage.vue:93`以ratio设置左栏百分比，`:153`实际onDrag合法接受0.8。
2. `task-state.js:13—20`允许0.8；`:25—26`只按整个任务根宽判窄屏；`TasksPage.vue:130—132`消费该判定。
3. `TasksPage.vue:287—298`右栏`min-width:0`，flex占剩余，允许宽视口下拖窄右侧。
4. `TaskRoundSummary.vue:78—80`默认flex横排；唯一纵排路径是`:123`的`@media(max-width:640px)`，条件看视口。没有随右栏宽度变化的容器查询或JS方向条件。

**本次亲跑源码级反例：**

从当前`TasksPage.vue`提取实际onDrag执行，import当前clampRatio/isNarrow，读取并校验实际CSS。几何为明示内存夹具：

```text
ACTUAL_ONDRAG ratio=0.8 task_isNarrow=false
GEOMETRY_FIXTURE viewport=1280 root=1280 right_nominal_width=256
ACTUAL_CSS @media(max-width:640px) matches=false KPI_direction=row(default) container_query=false
SOURCE_PATH_PROBE PASS; no browser pixel measurement; no filesystem writes
```

ratio是实际生产函数运行结果；约256px是夹具及实际百分比绑定的推算；横排是当前CSS条件不匹配后的确定性源码结论。**没有冒称实际卡片boundingBox测量或文字裁切。**

可复跑探针：

```powershell
@'
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { clampRatio, isNarrow } from './src/web/dashboard/task-state.js';

const t = fs.readFileSync('src/web/dashboard/TasksPage.vue', 'utf8');
const s = fs.readFileSync('src/web/dashboard/TaskRoundSummary.vue', 'utf8');
const body = t.match(/<script>([\s\S]*?)<\/script>/)[1]
  .match(/onDrag\(e\)\s*\{([\s\S]*?)\n    \},/)[1];
const drag = new Function(
  'clampRatio', 'return function(e){' + body + '}'
)(clampRatio);

const root = 1280, viewport = 1280;
const c = {
  dragging: true,
  ratio: .35,
  $refs: {
    root: { getBoundingClientRect: () => ({ left: 0, width: root }) }
  }
};
drag.call(c, { clientX: 1024 });
assert.equal(c.ratio, .8);
assert.equal(isNarrow(root), false);

const css = s.match(/<style scoped>([\s\S]*?)<\/style>/)[1];
const base = css.match(/\.trs__kpis\s*\{([^{}]*)\}/)[1];
assert.match(base, /display:\s*flex/);
assert.doesNotMatch(base, /flex-direction:\s*column/);

const q = [...css.matchAll(
  /@media\s*\(max-width:\s*(\d+)px\)\s*\{\s*\.trs__kpis\s*\{([^{}]*)\}/g
)];
assert.equal(q.length, 1);
assert.match(q[0][2], /flex-direction:\s*column/);
assert.doesNotMatch(css, /@container/);
assert.equal(viewport <= Number(q[0][1]), false);

console.log({
  acceptedRatio: c.ratio,
  taskNarrow: isNarrow(root),
  rightNominalWidth: Math.round(root * (1-c.ratio)),
  mediaMatches: false,
  cssDirection: 'row(default)'
});
'@ | node --input-type=module
```

既有测试不足以关闭此缺段：

- `task-scroll.spec.js:185`将整个viewport设为600，确实命中媒体查询。
- 它没有覆盖宽视口拖窄右栏。
- kpiDisplay单测证明名称、顺序和未知状态，不证明区域宽度触发。
- 比既有窄窗口场景更小的右侧区域，当前仍保持横排，没有对应布局切换路径。

本轮按用户允许的**源码级反例**判定，不把未完成的浏览器像素复测冒充像素失败。仅修改“容器查询”注释不能补上行为。

依`BATCH_PLAN.md:216/:218/:247`，不能把仅部分履行的规则抬为已实现。本单只核账，应撤回324本次抬高，记录600px窗口分支已交付及右侧宽度触发缺段；不要求本单修改产品代码来使账成真。

上一轮我对324的抬高建议过宽，本轮据原件触发对象和实际拖动/CSS路径更正。该缺段是当前代码已有事实，r2没有改坏产品代码。

### 其他发现（不阻断）

- 250已区分三个本体和成果缺段，待依赖不再冒充成果功能完成。
- 1108的logs-modal引用范围说宽，但有独立真实队列负向证据，不另增阻断。
- 计时、对象锚点及旧措辞按描述层处理，没有堆成额外功能问题。

## §4 未验证项／观察项

**未验证项**

- 全量`node --test`未能在只读环境成功完成；两次实际输出与既有成功记录已分开。
- 未重跑Playwright；已打开核对12例既有输出。
- 未取得宽视口拖窄右栏的浏览器截图、boundingBox或字体可读性测量。R2-E01采用实际onDrag运行及CSS/父布局源码反例，不声称完成这些测量。
- 未重审整个代码候选，未终局勾选CSV，未声明B04收口。

**观察项**

- §2.8各项按指定口径处理，只有324实际行为缺段另计阻断。
- 整改报告对`:247`的泛化解释未采作新规则，不要求改写旧报告。
- 其余305行未作新终态判定；本单结果不推出其他行全部正确。

## §5 结论

**不通过，1项阻断：seq324存在未履行的右侧可用宽度响应式义务，却被抬为已实现。**

原E01（250虚报）已关闭。原E02中的301/302/303/318/1015/1016/1018/1108八行改判成立；324不能随之整体关闭。机械统计、边界和同步通过，不抵消该行状态错误。描述观察项未计数，全量测试环境限制未伪称通过。

FINAL: FAIL/1