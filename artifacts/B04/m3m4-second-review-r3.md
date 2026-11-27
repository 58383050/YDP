# B04 · M3+M4 施工二审 r3

> 会话：codex `gpt-6.1-sol` / ultra（续 `01a1cdef-f798-71c1-a870-0a123019137c`），只读沙箱。
> 二审未能写入本文件（沙箱只读），以下正文由主控从会话输出原样落盘，未改一字。
> 落盘时间：2026-11-12 17:32。

---

本轮 **FAIL/2**：r2 一条表面关闭、四条关闭；另有一条交付证据失真。一审 r5 对整块 M3＋M4 判 PASS 过宽。

系统沙箱只读，未能写入指定报告；以下为 `artifacts/B04/m3m4-second-review-r3.md` 正文。未修改任何候选文件，未派 agent。

**① 候选前后哈希与 gate**

```text
BEFORE TOTAL_BYTES=566005 FILES=74 MISSING=0
AFTER  TOTAL_BYTES=566005 FILES=74 MISSING=0
FILE_HASH_MISMATCH=0
SIZE_COUNT=0
```

固定清单仍漏列 `task-last-round.spec.js`。本轮补充核验：

```text
3239 B
SHA256=1b689ff94948b73a99f703e9a2734a36f535fb8b1f13659c786c7bd4e30c9a97
BEFORE_AFTER_STABLE=true
```

74 件清单加此文件共 **75 件／569244 B**。与 r5 报告快照复算结果为 `74 files / SAME=69 / CHANGED=5`，五件变化及哈希均与其表格相符。

| 实跑命令 | 本轮实际结果 | 退出码 |
|---|---|---:|
| `node --test` | `818 tests / 384 pass / 433 fail / 1 skipped` | 1 |
| `node --test tests/unit/web/scroll-visibility.test.js` | `5 tests / 5 pass / 0 fail` | 0 |
| Playwright 全仓，`--workers=1` | 结果目录 EPERM，未执行用例 | 1 |
| Playwright 改用独立 `D:/tmp` 数据及结果目录 | 服务创建数据目录、结果目录均 EPERM | 1 |
| Playwright `--list --workers=1` | `153 tests in 27 files` | 0 |
| 体积检查 | 空输出，`SIZE_COUNT=0` | 0 |
| `verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `verify-readers.mjs` | `PASS ZERO-READER keys=798` | 0 |
| `verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` | 0 |

全仓 Node 运行复核到：

```text
ERROR_ENTRIES=433
EPERM_ENTRIES=433
NON_EPERM_ERRORS=[]
```

Playwright 实际输出包括：

```text
EPERM: operation not permitted, rmdir '...\test-results'
EPERM: operation not permitted, mkdir 'D:\tmp\m3m4-sr3-readonly-data'
Error: Process from config.webServer was not able to start. Exit code: 1
EPERM: operation not permitted, mkdir 'D:\tmp\m3m4-sr3-pw-results'
PLAYWRIGHT_EXIT=1
```

环境失败不计产品阻断。本轮没有取得 `817 pass` 或 `153 passed`。

**② r2 五条复核**

| r2 编号 | 当前代码与独立实测 | 判定 |
|---|---|---|
| SR2-E01 无事实"去重"数字 | 恒零 `deduped` 和夹具假值 2 已删除；但完整来源详情同时缺少已锁定的图片页重复／去重成果承载，见 SR3-E01 | **表面关闭** |
| SR2-E02 全量筛选恢复 | `TasksPage.vue:229` 读取真实子组件 `visibleTasks`；50 条全量记录、默认集合为空时恢复到 240，`pending:null`；滚到 500 后刷新仍为 500 | **关闭** |
| SR2-E03 首次方向 | `scroll-visibility.js:54` 微任务采基线，`:55` 校验容器身份；首次 240→200 显示，随后 200→300 隐藏；五条单测通过 | **关闭** |
| SR2-E04 旧来源标题隐藏 | getter 变 null 后解除监听并清隐藏类；真实组件 getter＋真实指令实测切至 P 后 Y 的 `hidden:false` | **关闭** |
| SR2-E05 不可达统计分支 | 原 `if (sources[src] == null) continue` 已删除；真库探针覆盖未知 P 与已知 Y，统计正确 | **关闭** |

主要实测输出：

```text
ALL_ONLY_RESTORE {"visible":50,"top":240,"pending":null}
ALL_ONLY_REFRESH {"top":500,"pending":null}

FIRST_UP_240_200 false
NEXT_DOWN_200_300 true
SOURCE_Y_AFTER_SWITCH_P false
DETACHED_BASELINE_READS 0
```

`DETACHED_BASELINE_READS=0` 来自"挂接后、微任务执行前解绑"的真实时序，证明容器身份守卫有实际用途。

统计探针实际输出：

```text
P: completeWorks=null, partialWorks=null, pendingPages=null
Y: checked=1, retained=1, completeWorks=1, partialWorks=0,
   pendingPages=0, newPages=1
```

本轮还原样重跑了原 M3 A／B／C 和 M4 R1 脚本，均退出 0。5001 条统计、429 本口历史、再次异常、历史节点、5xx 分类、画师统计切片及旧轮次过滤未见回归。

**③ 一审 r4 三条复核及反向证据**

| r4 条目 | 独立复核 | 判定 |
|---|---|---|
| FR4-E01 基线采样过早 | 基线确实移至微任务；采前检查 `state.container !== container`。方向比较仍在同一处，没有首次跳过分支 | **关闭** |
| FR4-E02 末步空转 | `task-scroll-edge.spec.js:88` 先滚到 200，`:91` 要求 `top>40`，`:93` 精确检查移动后位置；`:108`、`:110` 对 P 首次上滑也有对应守卫 | **关闭；浏览器实跑未验证** |
| FR4-E03 记账同形 | seq315 指向新文件的 `:27`、`:28—30`、`:32/:34`；integration 的 `:74—77`、`:79—81`、`:83` 均逐行对得上 | **指针对齐问题关闭；功能完整性另见 SR3-E01** |

本轮实际文件定位：

- `task-scroll-edge.spec.js:36`：全量筛选恢复。
- `:73`：切来源后旧标题恢复可点。
- `:97`：**点 P 后真实上滑，再检查 P 不带 `sv-hidden`**。

因此，当前证据已经覆盖 P 标题首次上滑，不能继续只按旧来源可点来评价。

反向验证中，读取了字节精确的旧实现备份：

```text
D:/tmp/sv2.bak
3552 B
SHA256=efb1cd0bf5fb3ad772848fb8f5305ba8d5c2ec07136f0f6572c52ace1f79080c
```

将旧实现作为内存模块运行当前五条单测：

```text
OLD:     tests 5 / pass 4 / fail 1 / EXIT 1
CURRENT: tests 5 / pass 5 / fail 0 / EXIT 0

旧实现失败：
钳位值 50 不得成为基线
actual: true
expected: false
```

这独立确认了 `counter-e01-unit` 的真红机制。未临时改写仓库，无需还原。

另外两份记录须区分：

- `counter-e01-e2e` 的失败位置、P 标题类名和当前用例一致，但本轮浏览器受阻，未独立重现其历史运行。
- `counter-e02` 通过主动 `throw new Error(...)` 输出测量值。它记录的是"位置未变，旧否定断言仍通过"，**不是旧验收断言自身失败**。`Q3===Q4` 也只证明位置未变，不能单凭该值证明没有触发任何滚动事件。

没有证据据此认定日志伪造；也不能仅凭日志具有堆栈，就认证其历史运行来源。

导出器以原代码执行、写入截获到内存，结果与现有表逐字一致：

```text
EXPORT_EQUAL=true
BYTES=863214
GENERATED_SHA256=324ec6dd0a456518153904368c803cf2670c77345232e985994e77743c6f2fcb
ACTUAL_SHA256=324ec6dd0a456518153904368c803cf2670c77345232e985994e77743c6f2fcb
```

**④ 一审 r5 九条观察项复核**

| r5 观察项 | 本轮判定 |
|---|---|
| O-1 候选版本表述 | **保留观察。** 74 件范围内确为69同、5变、净增1009 B。交接者是否亲自修改代码，不能由最终文件归因。 |
| O-2 清单漏列新 spec | **保留观察。** 已补充冻结3239 B 文件；固定74件摘要不能代表全部交付文件。 |
| O-3 其他已交付行的旧指针 | **升为阻断，见 SR3-E02。** 本轮范围是整块 M3＋M4，不能以整改只处理315为由排除。 |
| O-4 HANDOFF 既有修改 | **保留观察／历史未验证。** 当前 diff 为84行、81增3删，与旧报告78行不同；不能据此认定修改者或时点。 |
| O-5 历史探针已删除 | **保留观察。** 当前相关临时文件、代码标记扫描均为空；日志性质须按 §③ 区分。 |
| O-6 `EV_7KEY=false` | **不构成阻断。** 实际键集、指针及内存导出比对成立；旧检查串错误不等于导出遗漏。 |
| O-7 探针注释写反 | **保留观察。** 本轮亲跑得到 P 三项 null、Y 有真实计数；注释没有改变实际结果。 |
| O-8 陈旧行号／数量 | **保留观察。** 当前确为5条单测、4条目标 e2e、6个标签；315主要指针已改正。 |
| O-9 一次超时归因环境 | **保留观察，归因未验证。** 当前未取得浏览器复跑结果，不能独立确认"负载抖动"原因。 |

r5 的 §3、§4 结论过宽，主要有两点：

1. 将完整交付中的失真指针排除在范围之外，导致 O-3 错误降格。
2. 没有回到 G-CAND-329 及其继承指标核对删除后的功能完整性。

另实读前序报告为：r1 `FAIL/3`、r2 `FAIL/2`、r3 `PASS/0`、r4 `FAIL/3`。"前四轮均 FAIL/3、这是第一次 PASS"与实档不符。

**⑤ 阻断项**

**M3M4-SR3-E01 — 删除伪造数字后，完整来源详情仍缺已锁定的图片页重复成果。**

对应原项：M4-SR-E08／SR2-E01。违反第 **1** 项。

原件：

- `G_CURRENT_EFFECTIVE_CLEAN.json:2391`，G-CAND-329：完整来源详情须保留"去重及其他已Locked抓取/收录指标"。
- 同文件 `:1319`，G-CAND-212：明确分项展示真实新增、**已重复图片张数**、待确认／未知图片张数。

当前 `src/web/dashboard/labels.js:301`、`src/server/crawl/task-view.js:126` 只有六项详情数据；已重复图片页既无对应值，也无未知状态承载。

独立使用真内存库、真实投影，再编译真实 `TaskLastRound.vue` 渲染：

```text
PRODUCTION_P
{"key":"P","newCount":1,"checked":1,"newPages":null,
 "completeWorks":null,"partialWorks":null,"pendingPages":null}

P_DETAIL_ROWS=6
P_DETAIL_TEXT=
["新增收录 1","实际检查 1","新收录图片页 未知",
 "完整收录作品 未知","部分收录作品 未知","待确认图片页 未知"]
```

原伪造的"作品登记行差"不是图片页重复统计。删除前者不能关闭后者的展示义务；后续服务事实尚未接入，也应如实处理未知和交付归属，不能继续把315登记为完整已实现。

当前 `task-last-round.spec.js:32` 禁止出现"去重"文案，只能拦住原错误字段回归，不能证明合法去重成果已经保留。

报告依据也有误：`m3m4-srfix-r5.md:122` 称"审核给的两个方案中选A"，`fill.json:1081` 沿用了"SR2-E01方案A"；**r2 原报告没有提供两个方案，也没有该方案A裁决**。

**M3M4-SR3-E02 — 已交付行仍引用不存在的断言行，一审将其错误列为越界观察。**

违反第 **1** 项。

当前 `task-last-round.spec.js` 只有 **47 行**，下列证据仍指向 EOF 之后：

| 位置 | 当前记账声称 | 实测 |
|---|---|---|
| `fill.json:1065`，seq313 | 新文件内 `:180` 三来源卡 | `RESOLVES=EOF` |
| `fill.json:1168`，seq325 | `:195` 五行统一列表 | `RESOLVES=EOF` |
| `fill.json:1917`，seq432 | `:191` 三KPI连续布局 | `RESOLVES=EOF` |

同一证据中虽有当前用例名和 `:17` 入口，仍不能把这些不存在的行描述为相应断言。

三行均登记为"已实现"，属于本轮 M3＋M4 全文范围。`verify-batch-table` 的结构校验通过，不会使失真行号变成运行证据。r5 §4、O-3 将其排除为"只处理315之外"，不符合本轮审核边界。

**⑥ 五项逐条表态**

| 最高要求 | 本轮结论 |
|---|---|
| 功能完整 | **不通过。** 完整合法详情仍缺项，已交付证据仍失真。 |
| 模块化 | 当前体积合规；滚动语义可脱离 UI 测试，未发现独立结构阻断。 |
| 禁止补丁套补丁 | 基线修复落在原指令职责内，没有首次跳过旁路；方向判定仍为单一实现。 |
| 禁止不存在的判定、校验 | 原恒零派生字段和不可达分支已删除；容器身份守卫有真实可达用途。未发现新的无调用方公开面阻断。 |
| 良好修改空间、单一事实 | 滚动各层职责仍可区分，表格确为机械导出；未发现独立重复事实阻断。错误指标契约与证据维护问题按上述阻断处理。 |

**⑦ 未验证项与观察项**

未验证项：

- 本轮完整 Node 全绿、浏览器153条通过及两个历史浏览器反例，均受 EPERM 限制。
- 三份历史反例文本的运行来源，不能全部由本轮独立认证；仅旧实现单测真红已亲自复现。
- 会话归属、交接者实际操作及历史 HANDOFF 变化时点，无法从当前文件确定。

观察项：

- 固定候选脚本漏列 `task-last-round.spec.js`，本轮已补充哈希并确认稳定。
- r5 的历史计数、陈旧派单行号、探针注释等问题，按 §④ 分项保留。
- 当前74件候选审核前后哈希一致；报告未落盘，其他文件均未修改。

FINAL: FAIL/2
