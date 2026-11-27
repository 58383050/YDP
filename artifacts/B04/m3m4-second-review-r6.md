> 主控转写：施工二审 r6（codex ultra，只读沙箱）原文，因沙箱拒绝写盘由主控逐字节转写；正文未改写。源 `D:/tmp/b04m3m4sr6.last`，11153 B。

以下为报告全文；沙箱只读，未写入 `artifacts/B04/m3m4-second-review-r6.md`。

## §0 判据与阻断口径

执行任务书中的五项最高要求。仅将功能未落地、实测判错、数字失真、崩溃／不可达、缺可运行证据计为阻断；描述层问题不计数。

本席未修改仓库文件，未派 agent。

**验证限制：本席未能完成浏览器中的旧红／新绿及几何回归。** Playwright 和直接启动 Chrome 均遭 EPERM；以下明确区分本席实跑、静态推导及他席原始运行记录，按任务书允许的环境替代核验口径判定。

## §1 候选核对

审前、审后实际执行 `node D:/tmp/srfixhash3.cjs`：

```text
审前 TOTAL_BYTES=648624 FILES=83 MISSING=0
审后 TOTAL_BYTES=648624 FILES=83 MISSING=0
83 件逐文件比较：changed=[] added=[]
```

| 文件 | 实测字节 | SHA256 前16位 |
|---|---:|---|
| `TaskRoundSummary.vue` | 3934 | `ea0b6e95e5fd1393` |
| `task-scroll.spec.js` | 14414 | `8b9daf76fdaaf3da` |
| `fill.json` | 328365 | `0c55ff841c0269da` |
| `rule-table.md` | 879713 | `a9c13885ab6648b4` |

`git status --short -- src tests` 前后均为 **66 行**，输出 MD5：

```text
6b779289dc06f62cb8e1966485cabb20
```

本轮时间窗内，`src/tests` 只有以下两件文件：

```text
TaskRoundSummary.vue  2026-11-13 20:03:00
task-scroll.spec.js   2026-11-13 20:05:39
```

## §2 必判 1—7

### 1. 原件义务及查询作用域

已直接读取 G-CAND-338 全文，原件 `:2519—2524`。

| 义务段 | 独立核对结果 |
|---|---|
| 右侧可用区域变窄时纵排 | `.trs:77` 建立 inline-size 查询容器；`:126` 查询容器宽度，已移除该组件的视口查询 |
| 宽屏仍并排 | `.trs__kpis` 默认 flex row；只有容器条件命中才改 column |
| 每卡完整一行、固定①②③ | column 下交叉轴默认 stretch；没有 `order`、reverse 或换序规则；DOM 顺序保持 |
| 名称、单位、未知与真实零值 | 实际加载组件 computed，验证 `[12,null,3]`、`[0,0,null]`，结果正确，见下 |
| 不改变来源卡、窄屏任务模式和通栏详情 | scoped 规则只选 `.trs__kpis/.trs__kpi`；来源卡及任务页对应规则未改 |
| 下方其他指标保持默认显示 | `.trs__rows` 模板和列表生成未改，未新增隐藏或折叠条件 |
| 下载指标、旧失败恢复等边界保持 | 增量为布局 CSS 和测试；未增加指标、数据计算或失败恢复逻辑 |

**查询作用域推导：**

```text
.trs__kpis → .trs(container-type:inline-size)
.trs__kpi  → .trs__kpis(normal) → .trs(inline-size)
```

两个查询内选择器的适格祖先均为 `.trs`，不是 viewport，也没有查询容器自身的问题。Vue scoped 编译保留该关系。容器查询的祖先选择和 inline-size 语义符合现行 [CSS Conditional Rules Level 5](https://drafts.csswg.org/css-conditional-5/#container-type)。

`.trs` 处于父级 column flex 的 stretch 链中，宽度由父级可用空间确定；inline-size containment 不要求 block 轴高度归零。当前组件没有新增 paint containment、绝对定位或高度限制。**静态未发现尺寸塌陷或裁切来源，像素级副作用仍列未核。**

本席实际运行组件 computed：

```text
[12,null,3]
→ 12 页 / 未知/待核实（不挂单位） / 3 个

[0,0,null]
→ 0 页 / 0 个 / 未知/待核实
```

固定键顺序均为：

```text
newPages, completeWorks, partialWorks
```

### 2. e2e 可证伪性与真实拖拽

**测试结构成立；本席浏览器红绿未完成，不能登记为亲测通过。**

新增用例确实通过 UI：

```text
task-scroll.spec.js:224—227
mouse.move → mouse.down → mouse.move(steps:8) → mouse.up
```

生产链为：

```text
@mousedown → startDrag
window.mousemove → onDrag
→ clampRatio((clientX - rect.left) / rect.width)
```

没有直接赋 ratio、注入布局样式或修改组件属性。

断言包括：

- `:214—215`：默认比例下同 y、x 递增。
- `:228`：拖拽达到 `data-ratio="0.8000"`。
- `:234—236`：卡宽接近容器宽、x 相同、y 递增。
- `:240—247`：顺序、未知文案及边框方向。

属于几何和 computed-style 断言，具备拒绝旧媒体查询的结构。

**本席替代核验：**

在内存中独立构造旧 CSS：移除 `.trs` 的 `container-type`，将 `@container` 还原为 `@media`。重建结果与现有 `D:/tmp/r12-old-impl.css` **逐字节一致，744867 B**。

通过真实 Vue SFC 编译器编译当前源码：

```text
COMPILE_ERRORS=[]
SOURCE_DIST_CSS_RULES
sourceRules=12 builtRules=12 identical=true
```

因此现有 `dist/web/assets/index-Z7LLTXeq.css` 确实包含当前组件的全部 12 条规则。

条件级对照如下。宽度值作为输入，**不是本席浏览器测量**：

| viewport／组件宽 | 当前容器查询 | 旧媒体查询 |
|---|---|---|
| 1280／813.6 | row | row |
| 1280／244.8 | column | row |
| 600／580 | column | column |

这验证了触发对象差异，**不能替代浏览器几何红绿**。

本席另直接检查原始日志：

```text
D:/tmp/r12-pw-target.txt
:174 ok
:185 ok
:199 ok
11 passed (10.7s)

D:/tmp/r12-pw-full.txt
:174 ok 122
:185 ok 123
:199 ok 124
154 passed (2.2m)
PLAYWRIGHT_EXIT=0
```

上述明确属于他席运行记录。

### 3. 单一实现与公开面

实际执行：

```powershell
rg -n "@container" src
```

全仓有 **两处**：

```text
PortMonitorPage.vue:124   max-width:719px
TaskRoundSummary.vue:126 max-width:640px
```

因此不能称“全仓只有一个 `@container`”。但两处属于独立组件和规则；seq324 的规则只有后一处。

`TaskRoundSummary.vue` 中：

```text
@media                 0
container-type         1
@container             1
```

未新增 JS 状态、事件、watch、ResizeObserver、公开面或兼容分支。`TaskLastRound.vue:181` 的媒体查询仅作用于来源卡，符合 G-CAND-338 明文要求的保留范围。

### 4. 记账同步

`loc` 的组件调用链、`:77`、`:126—133` 均指向真实语句。`ev` 中 `task-scroll.spec.js:199` 的完整用例名及断言区间真实存在；`:185`、`task-state.test.js:142`、`task-last-round.spec.js:17` 也对应现有用例。

本席以 `D:/tmp/fill-before-r3.json` 为改前输入，自建两路比较：

```text
JSON 比较：
ROW_COUNTS 315 315
CHANGED_ROWS ['324']
TOP_LEVEL_OTHER_EQUAL {'batch':True,'notes':True}

原始字节片段比较：
RAW_OTHER_ROWS 314
RAW_CHANGED []
OUTSIDE_324_PREFIX_EQUAL True
OUTSIDE_324_SUFFIX_EQUAL True

324_CHANGED_FIELDS ['loc','plan','ev']
```

其余314行原始片段的合并 SHA256 前后均为：

```text
b515f775afbc756d8de7cf377c3439851e3fcd8c2de15039eb45e38f935c17d6
```

`status` 仍为 `已实现`。

导出器以**内存接收输出**执行，未写仓库或 D:/tmp：

```text
actualBytes=879713
generatedBytes=879713
actualSHA256=a9c13885ab6648b4401a947cbf226707c2818851a2c61df9361a3f37043e823f
generatedSHA256=a9c13885ab6648b4401a947cbf226707c2818851a2c61df9361a3f37043e823f
identical=true
```

### 5. Gate 实跑

| 检查 | 本席实际输出 |
|---|---|
| `node --test` | `836 tests / 402 pass / 433 fail / 1 skipped`；433个错误全部为 EPERM |
| 设置 `TEMP=TMP=D:/tmp` 后重跑 | 同样 `836/402/433/1`；全部433个错误仍为 EPERM |
| `node --test tests/unit/web/task-state.test.js` | **14 pass / 0 fail** |
| `npx.cmd playwright test --workers=1 --retries=0` | exit 1；清理 `test-results`、写 `.last-run.json` 被 EPERM 阻断 |
| 直接启动 Chrome | `mkdtemp D:\tmp\playwright-artifacts-XXXXXX` → EPERM |
| 浏览器工具替代路径 | 无可用浏览器；创建 iab 返回不可用 |
| 体积检查 | `SIZE_GT_20000_COUNT=0` |
| `verify-batch-plan.mjs` | `PASS V1–V7` |
| `verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `verify-readers.mjs` | `PASS ZERO-READER keys=801` |
| `verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |

全量 Node、Playwright 的环境阻断列未核，不计产品缺陷，也不写成本席全绿。

### 6. 五项逐条表态

| 项 | 判定 | 依据 |
|---|---|---|
| 1. 功能完整 | 替代核验支持成立，浏览器项未核 | 原件逐段对应；真实源码编译、组件取值及14条单测通过；存在具名几何测试及原始运行记录 |
| 2. 模块化 | 成立 | 改动在既有 scoped 样式职责内；领域函数可脱离 UI 测试；体积 count=0 |
| 3. 禁止补丁套补丁 | 成立 | 旧媒体查询被替换；seq324 没有第二条响应规则、覆写链或兼容层 |
| 4. 禁止不存在的判定 | 成立 | 无新增 JS 判定、状态、公开面或未来回退 |
| 5. 良好修改空间 | 成立 | 当前布局事实由一处容器查询表达；数据计算、组件状态及其余314行账目未扩散修改 |

### 7. 一审六条观察项逐条判定

| 一审项 | 本席分类及判定 |
|---|---|
| ① `plan` 也修改 | 描述层。实际三个字段变化已核，未影响其他行或状态 |
| ② `index=324` 的编号习惯 | 描述层。原件对象及行号可明确定位 |
| ③ 沿用640px阈值 | 实现参数观察，未发现功能缺漏；查询对象已改变，不能仅凭存在像素值判失败 |
| ④ 其他组件仍有容器／媒体查询 | 范围说明项，非功能缺漏；作用对象不同，未形成 seq324 双保险 |
| ⑤ 旧报告称新用例所有跑法通过／未运行 | 描述层。原始日志确有 `x146 :199`，同时记录服务 OOM、连接拒绝；该次不能称通过 |
| ⑥ 一审误跑写盘导出器 | 审计过程项，非功能缺漏。当前表与独立导出结果一致；本席未执行写盘导出 |

六项均不升为功能阻断。

## §3 新发现

**功能阻断：0。**

**不阻断观察：** 一审 §2.4 将 `inline-size` 直接等同于隐含 `contain:layout`，表述过宽。现行规范规定的是 style／inline-size containment 与独立格式化上下文。本席的作用域及尺寸分析不依赖该叙述；它不是当前代码的功能缺漏。

## §4 未验证项／观察项

### 未验证项

- **U01**：本席未完成浏览器中的旧红／新绿，以及 `:174/:185/:199` 的几何回归。原因是 Playwright 输出目录和浏览器临时目录均被 EPERM 阻断。已完成源码编译、构建规则一致性、内存旧实现条件对照及原始运行日志核验，不能将其冒充浏览器亲测。
- **U02**：全量 Node 中433个文件类用例受 EPERM 阻断；切换 TEMP/TMP 后仍未能自跑通过。
- **U03**：未能向 D:/tmp 写入新副本；旧实现及导出器比较均在内存完成。

### 观察项

一审六项及本报告 §3 的规范表述问题均不计阻断、不要求据此重审。

## §5 结论

seq324 的响应条件已从视口宽度改为组件可用宽度，作用域正确，构建产物与源码一致；未发现功能缺漏、双重响应实现或账目覆盖丢失。候选前后逐文件一致。

按本轮允许的环境替代核验口径，功能阻断为0。**本席独立浏览器红绿仍未完成，保留 U01，不将他席结果登记为本席实跑。**

FINAL: PASS/0