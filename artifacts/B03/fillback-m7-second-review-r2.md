旧 E01—E04 已改净；独立重核发现 **3 项阻断**。哈希及回归命令均被守卫拒绝，未计为通过。当前文件系统只读，未写入报告文件，按约定全文返回。

# B03 M7 记账收尾·二审 r2

## 1. 候选核对

四件实际字节数均与派单一致。下表哈希为派单固定值，**本轮均未复算**，不能声明哈希门禁通过。

| 文件 | 实际字节 | 固定 SHA-256 |
|---|---:|---|
| 验收矩阵 CSV | 283558 | `213678357fd968540f3b9a90b8f9c9571499b87cbd42c6cdec10400e418e6c57` |
| fill.json | 338471 | `3298908179a33360b7f56b53d81e0f5109d2c8fc6f149b7dece9a523396fd985` |
| rule-table.md | 507108 | `e49260140c97eb4860e52c4ed479f911d614024da70fe97519c4933a45a8bc51` |
| fillback-m7-report.md | 41055 | `c97a4afc42d3d95b9674d6b6699badc62d808b24ba125c48840adf0b6239a005` |

已读取二审 r1、一审 r5 和整改 r4 报告，未将其中的自证输出作为本轮实测。

## 2. E01—E04 整改复核

### E01：G-CAND-495——已改净

**核法：** 独立解析三账，回读原件第二段及 `societies.js`。

**实读证据：**

- CSV、fill seq 474、rule-table 状态均精确为 `未实现`。
- loc／ev 明确区分“行内类型标识已交付”和“整行未实现”。
- ev 指明 `societies.js:37` 仅按名称确定 confirmed，`:80–87` 仅按 confirmed 列出，未覆盖账号证据及实际接入／可用条件。
- 源码仍与上述缺段描述一致。
- 报告保留的 r2b 升级记录已有历史范围说明及 r4 撤回标注，不构成当前升级主张。

**判定：** 缺段属于本批内部义务，当前判未实现成立。

### E02：G-CAND-174——已改净

**核法：** 全量内容检索 `src/`、`tests/` 四个指定符号，实读服务装配与路由。

**实读证据：**

- 三账均为 `未实现`；fill seq 166 已无 `depends`。
- `recordTrusted404` 的生产源码调用点只有 `probe-runner.js:51`。
- `createProbeRunner` 只有 `account-health/routes.js:12` 构造点；`:23` 路由解构不取 runner。
- `runProbe` 无外部生产调用；`deliverResult` 仅被 runner 内部调用。
- `routes.js:79` 调用只读 `faultsForAccount`，不是归并写入。
- 测试目录存在直接调用，未将其计作生产调用。

**判定：** 原错误调用链已撤销；未实现判定成立。

### E03：G-CAND-192——已改净

**核法：** 解码 Markdown 单元格后逐字比较 seq 184，并回读按钮源码。

**本轮结果：**

```text
rule-table[6] == fill.loc    true
rule-table[8] == fill.ev     true
rule-table[9]               未实现
```

`SourceButtons.vue:179` 仍为：

```js
manual: '已进入人工处理',
```

旧“是否需人工已交付”证据已从该行删除。新版准确说明状态查询链存在，但未接入悬停提示。

**判定：** 已改净。

### E04：CSV 精确四值——已改净

**核法：** 使用 B03 assignments 建立白名单，检查状态原值和行内迁移说明。

**实读证据：**

- 121 行状态集合为 `{已实现, 待依赖, 未实现}`，非法值 0。
- 25 行待依赖的说明均保留在同一行证据列末尾；批号集合逐行与 `depends` 一致。
- G199／203 的“提示卡归 @B08”等说明仍在原行。
- G174／495 保留明确的撤销、缺段说明，未把旧分类继续当作当前结论。

**判定：** 精确取值及原值一致性通过；结果为 64／25／32。

## 3. E05—E10 独立重核

### E05：三本账精确比较——通过

本轮自编内存脚本独立解析 CSV、JSON 和带转义分隔符的 Markdown 表格；行集取自 `BATCH_PLAN.json`。未调用作者核对脚本，也未剥除状态后缀。

实际输出：

```text
B03_ASSIGNMENTS                    196
B03_G_RECORDS                      126
B03_UNIQUE_G_IDS                   121
CSV_DATA_ROWS                      555
CSV_FILL_RAW_MISMATCH                 0
CSV_RULE_TABLE_RAW_MISMATCH           0
CSV_FILL_ALL_126_G_MISMATCH            0
CSV_TABLE_ALL_126_G_MISMATCH           0
FILL_RULE_TABLE_ALL_MISMATCH           0
MISSING_ROWS                         0
FILL_EXTRA_KEYS                     []
FILL_MISSING_KEYS                   []
MARKDOWN_ROW_WIDTHS                 [10]

B03_G_STATES:
  已实现                            64
  待依赖                            25
  未实现                            32
  不涉及                             0

FILL_ALL_STATES:
  已实现                            94
  待依赖                            43
  未实现                            59

RULE_TABLE_ALL_STATES:
  已实现                            94
  待依赖                            43
  未实现                            59

DEPENDENT_ROWS                      25
DEPENDENT_ROWS_MISSING_AT_BXX        []
DEPENDENCY_TAIL_MISMATCH             []
```

这些数值证明账目状态一致，不能替代其业务判定真实性。

### E06：哈希——未复算

`Get-FileHash` 被守卫拒绝，原因：

```text
MUTABILITY_UNPROVEN
ARMED / answer
This program is not a supported read-only command.
```

报告自哈希同样**未复算**。

按报告 L256 自述口径去除末行和末尾空行、以 LF 连接并补一个 LF，独立计算载荷长度为 **40918 B**。末行声明：

```text
4c0c73dbe6c6e903d8595b1dc84ad4dbf481fc1b923ec9657e4d3cb6d3df4e24
40918 B
```

长度匹配不证明哈希匹配，本项不判通过。

### E07：守恒——通过静态检查

本轮独立读取：

```text
git status --short -- src/ tests/
96 行＝32 M＋64 ??
```

全树目录读取后独立筛选：

```text
最新 mtime：src/web/main.js，2026-11-10 05:59
精度：分钟
mtime ≥ 2026-11-10 06:00 的文件：0
超过 20000 B 的文件：7
```

七件文件及字节仍为既有清单：

```text
src/server/attribution/review.js                    28471
tests/integration/attribution/decisions.test.js     28223
src/web/artist-panel/ArtistPanel.vue                26590
tests/unit/platform/port-pool.test.js               25027
tests/e2e/review-workbench.spec.js                  24699
src/web/review/ReviewItem.vue                       21050
tests/integration/platform/refresh.test.js          20060
```

未处理拆分任务。

### E08：回归——全部未执行

以下五条均实际提交给执行工具，并在启动前被守卫拒绝：

| 命令 | 本轮结果 |
|---|---|
| `node tools/verify-batch-plan.mjs` | 未执行 |
| `node tools/verify-schedule.mjs` | 未执行 |
| `node tools/verify-batch-table.mjs B03` | 未执行 |
| `node tools/verify-readers.mjs` | 未执行 |
| `node --test` | 未执行 |

拒绝原因均为 `MUTABILITY_UNPROVEN`、程序不属于当前 answer 模式支持的静态只读命令。本轮没有产生 PASS 末行或测试计数。

### E09：SUP 表述——未通过

已回读 `DECISION_LEDGER.md:119`、`:140`。五类为：

1. 画师勾选集；
2. 人工待办与审核历史；
3. 抓取任务与历史成果；
4. 下载任务与已下载文件；
5. UI 偏好。

SUP-11 的“两类”表述与现有测试覆盖对应。

SUP-13 测试 `:98–100` 比较勾选、审核、账号绑定三组快照。其中**账号绑定不是五类清单中的第三类**。报告 L140 和 L185 仍写“五类中仅三类可验”，未改准确。

SUP-11／13 整行“未实现”的方向仍成立；该方向不能消除覆盖计数错误。

### E10：随机抽样回原件——未通过

使用固定种子 `20261110` 的 xorshift32，在三种状态组内分别洗牌取两行；排除 174／495／192。实际抽中：

| G 行／seq | 当前状态 | 原件与源码复核 |
|---|---|---|
| G526／505 | 已实现 | 摘要与展开组件存在；实际 UI 链路不能产出可确认候选，完整判定依据不足，见 M7S2-E02。 |
| G530／509 | 已实现 | 已读原件五段、EmptyState 状态区分、居中布局及 `clearSearch`。静态证据支持主要行为；本轮未运行几何与交互测试。 |
| G127／120 | 待依赖 | 真实 pendingArchive 读取、行内渲染和 B04 seq 629 登记存在；暗色呈现缺段未记，见 M7S2-E03。 |
| G129／122 | 待依赖 | 滑块、拖动、定位、浮窗及 B04 seq 629 登记存在；暗色呈现缺段未记，见 M7S2-E03。 |
| G203／195 | 未实现 | 已核 D016／D017；当前没有对应通知名单选择链，通用定位器不等于该行为已接线。 |
| G494／473 | 未实现 | 写库链存在；主作者作品视图读取只有定义，参与作品读取仅同域内部调用，没有视图消费链。缺段未实现判定成立。 |

G127／129 的他批依赖本身有依据：原件 GM-223 与 assignments 均确认 **seq 629 → B04**。问题在于账目没有同时登记本批仍缺少的呈现义务。

## 4. 问题清单

### M7S2-E01：SUP-13 覆盖计数仍错误

位置：[报告:140](<D:/program files/tools/codeg-YDP/artifacts/B03/fillback-m7-report.md:140>)、[报告:185](<D:/program files/tools/codeg-YDP/artifacts/B03/fillback-m7-report.md:185>)、[验收矩阵:550](<D:/program files/tools/codeg-YDP/artifacts/acceptance/G_需求到新实现_验收矩阵.csv:550>)。

| 栏 | 内容 |
|---|---|
| 原文要求 | `DECISION_LEDGER.md:140` 列定五类快照；本轮 E09 明确要求覆盖计数逐项对应。 |
| 方案声称 | SUP-13“五类中仅三类可验”。 |
| 实际 | 测试 `sup-13-restart-snapshot.test.js:98–100` 只覆盖清单中的勾选、审核两类，另验账号绑定。不能把额外快照算成第三类。报告及 CSV 仍保留错误计数。 |

应明确写成“五类中两类，另有账号绑定快照”。未实现结论保持。

### M7S2-E02：G526 的人工确认没有可达的真实 UI 链路

位置：[fill.json:874](<D:/program files/tools/codeg-YDP/artifacts/B03/fill.json:874>)、[验收矩阵:506](<D:/program files/tools/codeg-YDP/artifacts/acceptance/G_需求到新实现_验收矩阵.csv:506>)。

| 栏 | 内容 |
|---|---|
| 原文要求 | `G_CURRENT_EFFECTIVE_CLEAN.json:4605–4607` 要求候选展示、选择及既有人工确认；BATCH_PLAN §6 要求正向义务具有生产调用链。 |
| 方案声称 | fill seq 505 判已实现，称 identify／confirm 真实端点覆盖人工确认与入库反馈。 |
| 实际 | `ArtistPanel.vue:370–374` 只提交 `{url}`；`identify.js:84–85` 因缺 artistId 直接返回无 candidateId 的候选。`SearchCandidates.vue:35` 要求 candidateId 才显示确认按钮，因此这条真实 UI 路径无法进入确认。e2e `source-manager.spec.js:135–158` 注入候选响应及 candidateId，只能证明组件消费该响应，不能证明真实链路具备该字段。 |

组件和服务端端点分别存在，不足以证明整行已实现。须登记缺段并重新判定。

### M7S2-E03：G127／G129 漏记本批暗色呈现缺段

位置：[fill.json:114](<D:/program files/tools/codeg-YDP/artifacts/B03/fill.json:114>)、[fill.json:135](<D:/program files/tools/codeg-YDP/artifacts/B03/fill.json:135>)；对应 CSV L121、L123。

| 栏 | 内容 |
|---|---|
| 原文要求 | G127 原件 L780 要求暗色低亮度红／蓝背景；G129 原件 L792 明确浅暗两套滑块配色。待依赖须准确写出本批交付范围及尚缺义务。 |
| 方案声称 | 渲染、滑块配色已交付，剩余依赖为 B04 任务状态数据。 |
| 实际 | `ArtistPanel.vue:275–276` 始终绑定 Light 行色；`FastScroll.vue:76–77` 始终绑定 light／lightHover。全 `src/web/` 检索暗色键只见 tokens 定义，没有这两个呈现面的消费或覆盖。B04 下发任务数据不能补齐本地暗色呈现。 |

需要把本批暗色缺段记入两行，并按义务段重核判定；不能只列 B04 数据依赖。

## 5. 五项自证

1. **功能完整**：旧四项逐条复核；另以固定随机样本回原件和生产链，未把状态一致当成功能成立。
2. **模块化**：零源码改动；只核七件体积守恒，未实施拆分。
3. **禁止补丁套补丁**：未改候选、账目或钩子；问题指向现有职责及记账缺段。
4. **禁止无依据判定**：区分真实调用、测试注入、规格函数与静态读取；哈希和回归均明确记为未完成。
5. **修改空间**：沿用同一二审会话；区分旧问题闭合与本轮新发现，不用一审 PASS 或作者 A1—A9 替代证据。

自动审批审查拒绝了文件哈希和五条回归命令，理由均为 `MUTABILITY_UNPROVEN`：无法在当前 `ARMED / answer` 模式确认它们为受支持的静态只读命令。报告受只读文件系统限制未落盘，以上全文供主控归档。

FINAL: FAIL/3