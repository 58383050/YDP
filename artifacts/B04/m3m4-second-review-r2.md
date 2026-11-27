# B04 · M3+M4 整改 r4 —— 施工二审 r2

判据 = 项目最高要求（AGENTS.md 原文，五项）：功能完整（可运行证据、不丢 seq）、模块化（依赖单向、单文件 ≤20 KB）、禁止补丁套补丁、禁止给不存在的东西加判定／校验、必须留下良好的修改空间。

审核范围＝M3（S04 壳＋端口监控）＋ M4（任务内页）全量交付，与一审对等。候选 70 文件 548403 B；二审补核后 72 文件 555584 B（原清单漏列 port-live.spec.js 3909 B、task-split-ratio.spec.js 3272 B）。只读，未改候选、未覆盖 r1。

---

本轮发现 **3 条原阻断仍属表面关闭，另有 2 条新发现阻断**。当前只读权限禁止创建报告文件，因此以下为 `artifacts/B04/m3m4-second-review-r2.md` 的报告正文；未修改候选、未覆盖 r1、未派 agent。

**1. 候选复算与 gate 实跑**

```text
BEFORE TOTAL_BYTES=548403 FILES=70 MISSING=0
AFTER  TOTAL_BYTES=548403 FILES=70 MISSING=0
BEFORE_AFTER_MISMATCH=0
SIZE_COUNT=0
```

清单漏列了本轮使用的两个新增 spec；本次已补充核验，两次哈希一致：

| 文件 | 字节 | SHA-256 前16位 |
|---|---:|---|
| `tests/e2e/dashboard/port-live.spec.js` | 3909 | `f54efabad7a78e6d` |
| `tests/e2e/dashboard/task-split-ratio.spec.js` | 3272 | `204255c7e05467d9` |

清单加上述两件，共 **72 文件／555584 B**。

两个重点源文件当前内容与还原声明的哈希一致：

```text
labels.js 14566 B
8b1c8d85c419f3dadac433bb76b3d729774c6d5fcdebd0d9f12e61a7ff3c0013

PortCardDetail.vue 5769 B
55744b6f70d2bbd4119d4cad16c341886acb8b58f35465002bc4bf3bc7656067
```

实际 gate：

| 命令 | 本轮实际输出 | 退出码 |
|---|---|---:|
| `node --test` | `tests 813 / pass 379 / fail 433 / skipped 1` | 1 |
| `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 722 / pass 368 / fail 353 / skipped 1` | 1 |
| Playwright 全仓，`--workers=1` | 启动前遇到结果目录 `EPERM`，未执行浏览器用例 | 1 |
| Playwright 改用独立 `D:/tmp` 输出及数据目录 | 服务创建数据目录、结果目录均 `EPERM` | 1 |
| Playwright `--list --workers=1` | `Total: 150 tests in 25 files` | 0 |
| 体积检查 | `SIZE_COUNT=0` | 0 |
| `verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `verify-readers.mjs` | `PASS ZERO-READER keys=798` | 0 |
| `verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` | 0 |
| 需求包核查 | `PASS_PACKAGE_CHECKS_ONLY` | 0 |

Node 两套运行分别记录到 **433／353 个 EPERM 错误**，与失败数一致，样本为：

```text
EPERM: operation not permitted, mkdtemp 'D:\tmp\r275-m3-XXXXXX'
EPERM: operation not permitted, mkdtemp 'D:\tmp\r275-m4-db-XXXXXX'
```

Playwright 隔离目录重试：

```text
EPERM: operation not permitted, mkdir 'D:\tmp\m3m4-sr-r2-readonly-data'
Error: Process from config.webServer was not able to start. Exit code: 1
EPERM: operation not permitted, mkdir 'D:\tmp\m3m4-sr-r2-pw-results'
PLAYWRIGHT_EXIT=1
```

这些环境失败不计产品阻断；本轮**没有取得 `150 passed`**。

另实跑不依赖临时目录的相关单测：

```text
port-observer-query + task-state + routes-m4 + store
tests 35 / pass 35 / fail 0 / skipped 0
EXIT 0
```

**2. 上轮 10 条逐条复核**

M3 原 A／B／C 脚本原样执行，均退出 0。M4 原 R1 原样执行，退出 0。原 R2 探针因未绑定新增的真实 `isDisabled` 方法而退出；另用当前组件完整 methods／computed 绑定构造反例，未把探针失配当产品失败。

下表“关闭了缺段”仅指对应代码或断言缺段已补，浏览器及进程验收的限制另列。

| 上轮条目 | 本轮反例与实际输出 | 判定 |
|---|---|---|
| M3-SR-E07 可靠观测时间 | `pending@900 + ok@200 → observedAt:200`；仅 pending → `observedAt:null` | 关闭 |
| M3-SR-E10 UI 断言缺段 | 倒序已有严格比较；长摘要已有实际溢出及详情全文断言；新增可见性刷新用例；冻结原件明暗色核对均为 true | 关闭了断言缺段；浏览器实跑未验证 |
| M3-SR-E11 文档网段出口 | `198.51.100.1`、`203.0.113.1` 均 `registered:false,ip:null`；17 个特殊用途样本全拒；`8.8.8.8` 可登记 | 关闭 |
| M4-SR-E01 ABA 身份 | `1→2→1` 最新响应为 revision 3；最旧 503、旧 404 返回后仍保留 revision 3，`unavailable:false` | 关闭 |
| M4-SR-E08 完整合法详情 | 未知 P 的完整／部分／待确认页已为 null；但新增去重指标在任务轮次范围恒为 0，夹具却填 2 | **表面关闭，见 E01** |
| M4-SR-E09 滚动恢复 | 原“未选任务”路径恢复后 `pending:null`，继续滚到 500 后不回拉；全量筛选路径仍悬挂并回拉 | **表面关闭，见 E02** |
| M4-SR-E10 滚动方向 | 左 240 停住，右 0→200：隐藏；右 200→100、左 240→200：显示。但首次绑定于 240 后上滑到 200，仍隐藏 | **表面关闭，见 E03** |
| M4-SR-E11 比例路径证据 | 已增加切页、关闭重开两个 UI 用例；重启用例实现确为两次独立进程，当前实跑止于 `mkdtemp EPERM` | 关闭了用例缺段；UI／跨进程运行未验证 |
| r1 新 E01：`unknownWorks` | `src` 已无该键；来源详情字段未见以其他名称恢复同一未知作品汇总指标 | 关闭 |
| r1 新 E02：无消费者 `FIXTURE` | 两个 dashboard 载荷文件均已删除该导出；现存新增导出有实际消费者 | 关闭 |

ABA 独立实测：

```text
ABA_LATEST
{"detail":{"task":{"id":1},"revision":3},"unavailable":false,"seq":3}

ABA_OLD503
{"detail":{"task":{"id":1},"revision":3},"unavailable":false,"seq":3}

ABA_OLD404
{"detail":{"task":{"id":1},"revision":3},"unavailable":false,"seq":3}
```

原已关闭面的回归输出包括：

```text
5001 条：
stored=5001, actualWindow=5001, runtime=5001,
portRun=5001, portWindow=5001, detailEvents=5001

恢复后再异常：
{"abnormal":true,"recovered":false,"cleared":false}

M2_SCOPE：
artistId:null → metrics:3, snapshot:3
artistId:1    → metrics:1, snapshot:1
artistId:2    → metrics:2, snapshot:2
```

整轮默认统计口径仍保持。

**3. r4 两条复核**

| 条目 | 独立核验 | 判定 |
|---|---|---|
| FR2-E01 空态断言 | `port-monitor.spec.js:147–149` 位于无条件执行的真实服务用例中，没有分支跳过。当前真实 SFC 内存渲染得到事件行 0、正确空态文本；内存反例 A 删除空态后节点数为 0，反例 B 改坏文案后比较失败 | **代码修复成立；真实服务执行、运行时 events=0、`:149` 的浏览器反例均未验证** |
| FR2-E02 账目指针 | 221 的 3 个、225 的 2 个、233 的 4 个用例名全部命中当前定义；233 含 `port-card-states.spec.js:68` 指针；执行原导出器并将输出截获到内存，与现有表逐字一致 | 关闭 |

导出器实际结果：

```text
EXPORT_IN_MEMORY_BYTES 862181
CURRENT_BYTES          862181
EQUAL true

GENERATED_SHA256
29c4a72cc34cd70ab29ee4ff2f1519ec691118b06fd5015c9f6560252235b5d5

CURRENT_SHA256
29c4a72cc34cd70ab29ee4ff2f1519ec691118b06fd5015c9f6560252235b5d5
```

空态内存渲染结果：

```text
CURRENT:
events=0
empty="本次运行暂无已记录事件"
equal=true

COUNTER_B_MEMORY:
events=0
empty="bad empty text"
equal=false

COUNTER_A_MEMORY_EMPTY_NODES=0
```

以上不是浏览器反例复跑。既存 `counter-b.txt` 的 `:149 Expected/Received` 不能替代本轮执行。

新增 `toHaveText` 不属于重复校验：`v-if` 保证空态节点的出现条件，并不保证其用户可见文案正确。删除的冗余循环也未削弱倒序断言，`:85` 仍要求：

```javascript
expect(times[0], '首行必须严格晚于次行').toBeGreaterThan(times[1]);
```

**4. 阻断项**

**M3M4-SR2-E01 — M4-SR-E08 未实质关闭：新增“去重”数字没有对应测量事实，测试注入了生产任务详情产不出的值。**

位置：[counters.js:47](</D:/program files/tools/codeg-YDP/src/server/crawl/counters.js:47>)、[repository.js:190](</D:/program files/tools/codeg-YDP/src/server/crawl/repository.js:190>)、`010_crawl.sql:58`、`_task-payload.js:66`。

数据库已保证：

```sql
UNIQUE (round_id, source, work_id)
```

任务详情调用的 `roundMetrics`／`roundSnapshot` 在单轮范围内，每个来源的登记行天然具有不同作品身份。因此：

```javascript
deduped: rows.length - checked
```

恒为 0，无法测出登记前已经去掉的重复发现。

独立真库实测：

```text
DUPLICATE_REGISTRATION
{"attempts":3,"rows":1,
 "source":{"checked":1,"retained":1,"deduped":0,
           "completeWorks":1,"partialWorks":0,"pendingPages":0,"newPages":1}}
```

重复登记信息已经被上游消去，当前统计没有证据区分“未发生重复”和“重复已被消去”。与此同时，e2e 夹具直接提供 `deduped:2`，掩盖了生产任务详情无法产出该值的事实；新增 integration 断言只是锁定“登记行数减不同身份数”的实现公式。

违反第 **1、4** 项。新增字段名未完成 G-CAND-329 的真实、准确、未知不伪造要求。

**M3M4-SR2-E02 — M4-SR-E09 未关闭：全量筛选有记录时，左栏恢复仍等待默认集合。**

位置：[TasksPage.vue:227](</D:/program files/tools/codeg-YDP/src/web/dashboard/TasksPage.vue:227>)、[TaskGroups.vue:108](</D:/program files/tools/codeg-YDP/src/web/dashboard/TaskGroups.vue:108>)。

合法路径：默认集合为空，`allTasks` 中存在较早完成任务，用户选择“全部”。左栏实际有可滚动记录，恢复判断却只检查 `list.tasks.length`。

执行当前组件真实方法：

```text
ALL_ONLY_RESTORE
{"visible":50,"top":0,"pending":{"left":240,"right":null}}

用户继续滚到500，随后默认集合出现一条新排队任务：
ALL_ONLY_REFRESH
{"top":240,"pending":null}
```

离页位置没有及时恢复，后续刷新又把用户当前位置拉回旧值。违反第 **1** 项，涉及 274／277。

**M3M4-SR2-E03 — M4-SR-E10 未关闭：首次采样无条件按下滑处理。**

位置：[scroll-visibility.js:26](</D:/program files/tools/codeg-YDP/src/web/shell/scroll-visibility.js:26>)、`:29`、`:37`。

指令挂接时未记录容器现有位置，首次非零采样一律隐藏。当前来源标题可在右栏已经滚动后才进入监听状态。

真实指令实测：

```text
绑定时 scrollTop=240
第一次滚动：240→200（上滑）

FIRST_UP_240_200
{"hidden":true}
```

跨栏原反例已修，但正常单容器首次上滑仍判反。违反第 **1** 项，涉及 275／287／290。

**M3M4-SR2-E04 — 新发现：切换来源后，旧来源标题永久保留隐藏状态。**

位置：[TaskSourceProgress.vue:102](</D:/program files/tools/codeg-YDP/src/web/dashboard/TaskSourceProgress.vue:102>)、[scroll-visibility.js:37](</D:/program files/tools/codeg-YDP/src/web/shell/scroll-visibility.js:37>)、`TaskSourceProgress.vue:166`。

使用真实 `headScrollGetter` 和真实指令：

```text
SOURCE_Y_OPEN_DOWN
{"open":"Y","hidden":true}

切换展开来源为P：
SOURCE_Y_COLLAPSED_AFTER_OPEN_P
{"open":"P","container":null,"hidden":true}

右栏再上滑：
SOURCE_Y_COLLAPSED_AFTER_UP
{"open":"P","hidden":true}
```

getter 变为 null 后，指令没有解除旧监听并清除隐藏类；回调也直接返回。旧 Y 标题保留 `opacity:0; pointer-events:none`，无法作为折叠来源入口重新操作。

违反第 **1** 项，涉及 290。此项是本轮新发现，不声称由 r4 的测试改动引入。

**M3M4-SR2-E05 — 新发现：新增统计分支重复检查内部已经保证的不变量。**

位置：[counters.js:97](</D:/program files/tools/codeg-YDP/src/server/crawl/counters.js:97>)：

```javascript
if (sources[src] == null) continue;
```

同一函数先为 `works` 的每个来源创建 `sources[source]`；`unverifiableSources` 又只从这些 `works` 的来源集合产生。因此，该集合中的每个 `src` 必然已有对应 `sources[src]`，此 `continue` 分支不可达。

违反第 **4** 项关于“不对上层已保证的不变量重复校验、不写不可达分支”的明确要求。正常路径测试通过不能证明该分支有存在依据。

**5. 五项逐条表态**

| 最高要求 | 本轮结论 |
|---|---|
| 功能完整 | **不通过**。E01—E04 有实质缺陷；完整 Node、浏览器及跨进程验收另受环境阻断，未冒称通过。 |
| 模块化 | 当前体积合规，领域及组件逻辑可脱离 UI 复验；未发现独立结构阻断。 |
| 禁止补丁套补丁 | 未发现独立阻断。统计、滚动、资格仍落在既有职责中，hub 未另建方向判定。 |
| 禁止不存在的判定、校验 | **不通过**。见 E01 的无测量事实指标及 E05 的不可达分支。旧无消费者导出已经删除。 |
| 良好修改空间、单一事实 | 未发现独立重复事实阻断。`fill.json` 是判定源，表格为可复现导出；store 离页快照、hub 当前事件快照、指令方向采样承担不同职责。 |

**6. 未验证项**

- 本轮未取得 `813/812/0/1`、`722/721/0/1` 或 `150 passed`；EPERM 不计产品缺陷。
- 未在真实服务浏览器运行中确认空态 events=0，也未亲自得到反例 B 在 `:149` 的 Expected／Received。
- 真实进程重启用例本轮止于临时目录创建，未完成两次启动。
- 两个重点源文件当前哈希、内容及本轮稳定性已核；缺少独立 r3 全量源码快照，不能仅凭总字节量证明所有 `src/` 与 r3 逐字一致。

**7. 观察项**

| 编号 | 结论 |
|---|---|
| M3M4-SR2-O01 | 冻结清单漏列两个新 spec，详见 §1；本轮已独立补核并确认稳定。 |
| M3M4-SR2-O02 | `repository.js` 19946 B／405 行／最长131字符；`main.js` 19856 B／362行／最长129字符；`task-page.spec.js` 19334 B／297行／最长137字符。未见压行，分别余54／144／666 B。 |
| M3M4-SR2-O03 | 数量差额已独立核实：快照目录12文件，AST识别91个测试声明；单独实跑也是91条。`722+91=813`；本轮通过数 `368+11=379`、失败数 `353+80=433` 同样吻合。r4 已纠正“多轮追加产物”的错误归因。 |
| M3M4-SR2-O04 | 比例切页／重开 spec 的偏好 GET／PUT 使用拦截记录器；它验证组件路径。磁盘持久化及真实进程边界由新增 integration 用例承担，两者应分别表述。 |
| M3M4-SR2-O05 | 当前构建产物同时包含空态 test id 和正确文案；这项静态核对不替代浏览器执行。 |

FINAL: FAIL/5
