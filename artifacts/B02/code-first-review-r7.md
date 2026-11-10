还原 **MATCH**——硬证明 r6 对 fill 的改动恰为 seq 92/1083 两行 ev，其余 73 行逐字节未变。全部实核完成，出 r7 正文。

# B02 代码一审 r7（复核整改 r6 对二审 r3 四项阻断 R3-B01…B04 的处置）

**PASS / 0**

判据＝项目最高要求五项（原文见派单，§5 逐条表态）。四项阻断全部经独立复跑闭合；整改报告声明与源码逐项相符，未发现新的事实错误。

---

## §0 送审件哈希复算

| 文件 | 实测（前 12） | 与 r6 报告 §0 |
|---|---|---|
| src/server/main.js | `fdd88769e48a` | 一致 |
| port-pool.js | `fa2a22f462d0` | 一致 |
| port-qualification.js | `cd033d35efd0` | 一致 |
| works/backfill.js | `a5abd7ba1099` | 一致 |
| works/admission.js | `7717d86bd2b2` | 一致 |
| port-pool.test.js | `e5ce7aaa26e1` | 一致 |
| port-qualification.test.js | `0a0654b81452` | 一致 |
| works-admission.test.js | `6c36a592e97d` | 一致 |
| integration port-qualification.test.js | `41025bc1dbfe` | 一致 |
| row13-cross-source.test.js | `a950087b4532` | 一致 |
| fill.json | `bdd50bf79de7` | 一致 |
| rule-table.md | `15df69650850` | 一致 |

冻结三卷拼接：**`b5069e952714cb65`**，未动。`artifacts/acceptance/` 保持 `??`（未跟踪），本轮无 B02 侧改动。

**fill 其余 73 行未变的硬验证**（不依赖报告说法）：我将上一轮（r6 一审时，fill 尚为 r5 版 `a0efc680`）留存的 seq 92/1083 完整 ev 文本替换回当前 fill，以实测确认的序列化格式（`json.dumps(indent=2, ensure_ascii=False)＋结尾换行`）重算哈希 → **精确还原 `a0efc68005730d61`**。由此证明：r6 对 fill 的改动**恰且仅**为这两行 ev，其余 73 行（loc/plan/status/ev 全部字段）逐字节未变。变更面计数：B02 域 35 项与 r6 时点一致；`src/web/**`、`tests/e2e/**` 差量仍为 B03 M5 并行在建产物（r6 §0 清单 12 文件哈希全对上，无清单外 B02 域改动迹象）。

## §1 R3-B01…B04 逐条闭合判定

**R3-B01 — 闭合 ✓**
- **(a) 默认出口假定删除**：`exitKey: null`（port-pool.js:52，注释明示不得以端口号默认独立出口）；`grep -rn 'exit:\${' src/server/` → **0 命中**；`switchPort` 的 `triedExits` 改为 `ports.get(p)?.exitKey`＋`filter(k => k != null)`（:266）——已试口出口未登记（null）不进比对集合，不构造替代标识。
- **(b) 三态可区分**：`exitSharedWithOtherAccount` 首行 `if (!s || s.exitKey == null) return null`（:97）——未登记返回 **null**（事实未知），循环命中返回 **true**（跨账号共享），否则 **false**（已登记且无共享）。单测三态断言在位（port-pool.test.js:147—158：无状态 null／未登记 null／他账号共享 true／同账号 false）。
- **(c) 唯一生产读点**：port-qualification.js:82-83 `const exitShared = pool.exitSharedWithOtherAccount(...); const isolation = exitShared == null ? null : !exitShared`；grep 全仓该符号，src 内唯一调用＝此行，其余 9 处全在 tests。
- **(d) `setExitMapping` 定位裁决（本轮明断）**：仍 src=0／tests=12，**判为「承接批的接入点」，不属第 4 项违规**。依据：①它与 `fact-journal.read`（被删时）性质不同——read 是无任何生产读者的纯输出面；setExitMapping 是登记**写入点**，其写入的 exitKey 事实被两个 src 内生产读点真实消费（qualifier:82 隔离判定、switchPort:266/272 同出口排除），读链已建成，缺的只是写点；②写点承接有原件定位：seq 239（G-CAND-251，BATCH_PLAN.csv 实查 **B04**）原文「路由切换前后必须验证不会制造IP冲突，保存冲突证据」，且末句明文「仅归档约束，不实施代码更改」——观测与登记能力归 B04 义务，非本批；③未登记出口在本批被如实判不合格（isolation=null→failedItems 含 isolation），未以任何形式置真。**前提**：B04 收口时该写点必须落地，届时若仍无生产写点则升格阻断（见 §4 O1）。
- **承接登记**：fill 92/1083 目标改 **seq 239（G-CAND-251）｜B04**（csv 实查 239=B04 ✓），自指「目标 seq 92 本条隔离段」已删；ev 引用原件「节点数/可验证IP不足，端口必须标为不可用或待确认并暂停相关请求，不能假装满足8口」逐字属实（rules.jsonl seq 239 原文比对）；status 仍「未实现」；r5 标记仍 6 处、r6 标记恰 92/1083 两行。
- 验收实跑：单测 39/38/0/1skip 含三态 4 用例；集成正链（登记出口→整链合格→池授予）3/3。

**R3-B03 — 闭合 ✓**
- backfill.js：`pRecord(id, r.ok ? r.result.pages : null, origin, !r.ok)`（:70）；`pagesPending ? null : pages.map(...)`（:46）、`if (pagesPending) record.pagesPending = true`（:50）——取页失败产出 `pages:null＋pagesPending:true` 待定记录，成功空数组仍 `pages=[]`，「取到 0 页」与「没取到」可区分。
- admission.js：`pagesPending` 分支（:115-117 已在册→`work_linked_page_pending`＋`versionIds:[]`；:129 新发现→建 work/work_source、页事实待定）不比较、不插行、不计 versioned；零插行守卫 `if (versionIds.length === 0) return { result: 'revisited', ... }`（:148-149）——`versioned ⟺ 实际插行 ≥1` 不变式成立。
- **四路径探针独立复跑**（内存库，我的脚本 D:\tmp\r7-check.mjs）：
  ```
  P1 页集合规模不等但无新事实 → revisited、零插行、行数不变
  P2 两页作品取页失败（生产 createRecordFetcher 全链）→ pages:null,pagesPending:true；
     runBackfill 汇总 versioned=0 / pagePending=1、work_version 行数不变
  P3 100x100→200x200→200x200 → independent→versioned→revisited，恰 2 行
  P4 p0 未变 p1 变版 → versioned 只插 p1 一行（ids=[7]，累计 3 行）
  ```
- 二审 r3 复现路径（取页失败→冒充空页→versioned 虚报）实测已不可达。

**R3-B04 — 闭合 ✓**
- 更正表三处独立复核：`login.js:42` 实为 `if (res.status !== 200) return { ok:false, reason: \`status_${res.status}\` }`（:48-49 确为 D 块 loginPath）——表 1 行号正确；port-pool 两处默认出口已删（grep 0 命中，:52 现为 `exitKey: null`）——表 2 修复属实；零插行可达性已由 B03 修复＋回归锁定——表 3 属实。**报告无新增行号/事实错误。**

## §2 六项独立复核（命令与输出摘要）

1. **B01 三件事**：见 §1(a)(b)(c)，全成立。
2. **承接登记**：见 §1，239→B04 实查、自指删除、原文逐字、status 未实现、73 行还原法硬证未变。
3. **B03**：backfill/admission 源码＋四路径探针全闭合（§1）。
4. **B04 更正表**：三处逐一对源码，无新错误。
5. **哈希与边界**：12 文件＋冻结三卷全一致；fill 73 行未变＝还原 MATCH；acceptance 未动；`src/web/**`、`tests/e2e/**` 零触碰（B02 域清单外无改动迹象，差量归属 B03 M5 在建会话）。
6. **机检与域测试**（照录）：
   ```
   verify-batch-table B02 → 统计：未实现 71 / 不涉及 4；PASS BATCH-TABLE B02
   verify-schedule        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
   verify-batch-plan      → PASS V1–V7
   verify-readers         → 判定：ZERO_READER 0 / TEST_ONLY 87 / 通过 455；PASS ZERO-READER keys=542
   node --test tests/unit/platform/*.test.js tests/integration/platform/*.test.js
                          → tests 177 / pass 176 / fail 0 / skipped 1
   ```
   TEST_ONLY **87**（88→87）差异来源核实＝`createPortPool.exitSharedWithOtherAccount` 获得生产调用方（qualifier:82）移出 TEST_ONLY；`setExitMapping` 仍 TEST_ONLY（src=0 tests=12）——与 §1(d) 承接接入点裁决一致。未跑全量 npm test（遵派单：B03 M5 正改 `src/web/**`/`tests/e2e/**`，全量不可归因；全量绿由主控在 M5 收口后统一取）。skipped 1 性质同 r5/r6（:145-146 诊断行＋t.skip，环境不可构造，非掩盖）。

## §3 阻断清单

**无。**

## §4 观察项（不阻断）

- **O1（收口前置，需跟踪）**：`setExitMapping` 生产写点待 B04（seq 239）交付。建议主控将「出口观测登记能力落地、TEST_ONLY 归零」列入 B04 收口检查单；届时未落地则本裁决失效、升格阻断。
- **O2**：二审 r3 观察 1（fill 90/1081 内 RUN-04 的 DOMAIN_LOCKED.json index=4 应为 5）仍未纠正，属回填轮账目任务，非本轮对象。
- **O3**：二审 r3 观察 3（429 时 resourceAccess=true 证据强度偏强）本轮未改；cookie/isolation 仍拦截、无放行后果，维持观察。
- **O4**：skip 1 用例（监听不过分支）本机仍不可构造（候选口被外部占用）；退化覆盖同前轮口径，正链证据随 B04/收口回补。
- **O5**：我上一轮（r6）的三处事实错误已由二审 r3 指认、r6 报告 §3 更正表逐项确认；一审证据文件未编辑（本报告即 r7 复核记录），本轮独立复核证明更正表本身无新错误。

## §5 五项表态

1. **功能完整**：75 条覆盖不变、状态零改判（71 未实现＋4 不涉及）；隔离判定从无读链补成真实生产读链（三态＋唯一读点＋登记点）；取页失败不再冒充成功空页，`versioned ⟺ 实际插行` 不变式经四路径实测；未丢 seq、未虚报已实现；22 行勾选表未回填属回填轮（本轮不判收口）。
2. **模块化**：qualifier→pool 单向读点、backfill/admission 职责内修改、依赖注入保持；域测试 177 用例内存库/合成响应可脱离 UI 运行。
3. **禁止补丁套补丁**：出口事实仍只有 exitKey 一处表示；待定复用既有 `work_linked_page_pending` 语义；零插行守卫落在准入既有判定内；无覆写、无旁路、无第二实现。
4. **禁止给不存在的东西加判定、校验**：本轮恰消除两处伪判定（未登记出口不再返回 false、零插行不再返回 versioned）；`setExitMapping` 为有真实生产读链的承接接入点（§1(d) 裁决，附 B04 落地前提）；无新增无读者公开面。
5. **必须留下良好的修改空间**：隔离读链只动 qualifier 一处判读，B04 落地写点无需再改判读；fill 改动经还原法证明精确收敛于两行 ev；同一事实（出口登记、页待定、版本结果）各单点表示。

**结论边界**：本轮判 B02 代码层对二审 r3 四项阻断的处置质量＝PASS；不代表 B02 收口——勾选表 22 行回填、全量绿＋e2e（待 B03 M5 收口后统一取）、setExitMapping 写点随 B04 落地仍是收口前置，属主控收口动作与账目两审对象。

FINAL: PASS / 0