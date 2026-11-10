# B02 整改 r6 — 处置二审 r3 的 4 项阻断（R3-B01…B04）

判据＝项目最高要求五项（AGENTS.md 顶部原文，五项并列）。本轮改动范围严格限于 B02 域；`src/web/**`、`tests/e2e/**`（B03 M5 在建）、勾选表、`ledger/`、冻结件、他批文件零触碰（文末 §7 附核验）。

## §0 改动前后文件清单与哈希

冻结三卷拼接哈希（b02-plan.r6.1/2/3.md 原始字节拼接，SHA-256 前 8 位）：**`b5069e95`**（本轮复算，与 r4/r5 一致，未动）。

| 文件 | r6 改动性质 | 改动前 SHA-256（前 12 位） | 改动后 SHA-256（前 12 位） |
|---|---|---|---|
| `src/server/main.js` | 仅注释同步（资格读链口径） | `8f7fbaff3f6d`（r5 报告改动后值） | `fdd88769e48a` |
| `src/server/platform/port-pool.js` | B01：`exitKey` 默认 null；`exitSharedWithOtherAccount` 三态；`switchPort` 不再造 `exit:${p}` | `42aabcaf561d`（r4 报告改动后值；r5 未动） | `fa2a22f462d0` |
| `src/server/platform/port-qualification.js` | B01：isolation 改读池内登记事实（唯一读点） | `414556bf3dec`（r5 报告改动后值） | `cd033d35efd0` |
| `src/server/platform/works/backfill.js` | B03：取页失败→`pagesPending` 待定记录 | `a7ce0b40aacd`（r4 报告改动后值；r5 未动） | `a5abd7ba1099` |
| `src/server/platform/works/admission.js` | B03：待定分支＋零插行不报 versioned | `a455b940ec56`（r5 报告改动后值） | `7717d86bd2b2` |
| `tests/unit/platform/port-pool.test.js` | B01：隔离查询三态用例重写 | `7320aded5eb4`（r4 报告改动后值） | `e5ce7aaa26e1` |
| `tests/unit/platform/port-qualification.test.js` | B01：三态验收断言（3 用例）＋`heldListeners` 助手 | `a971e04f32a8`（r5 报告改动后值） | `0a0654b81452` |
| `tests/unit/platform/works-admission.test.js` | B03：复现＋零插行守卫＋恢复＋获取面 4 用例 | `89a2c7e67565`（r5 报告改动后值） | `6c36a592e97d` |
| `tests/integration/platform/port-qualification.test.js` | B01：登记出口→整链合格→池授予正链 | `71c94c6f83d1`（r5 报告改动后值） | `41025bc1dbfe` |
| `tests/integration/platform/row13-cross-source.test.js` | B03：429 失败断言改待定语义 | `728764b1e128`（r4 报告改动后值） | `a950087b4532` |
| `artifacts/B02/fill.json` | B01：seq 92/1083 两行 ev 承接更正（只更正这两行，其余逐字节不动） | `a0efc6800573`（二审 §0 复算值） | `bdd50bf79de7` |
| `artifacts/B02/rule-table.md` | 派生表重生成（`node tools/export-batch-table.mjs B02`，未手写） | `ee078515d537`（二审 §0 复算值） | `15df69650850` |
| `artifacts/B02/code-fix-report-r6.md` | **新建**（本报告） | — | 落盘后复算 |

fill.json 改动边界实证：本轮以精确子串替换实现，仅 seq 92、1083 两行 ev 的 r5 追加段尾被更正；两行 status 保持「未实现」；其余 73 行与改动前（`a0efc6800573`）逐字节一致（替换前后对 92/1083 之外的键未做任何写入；脚本含 not-found 即退出的守卫，两次替换均命中）。

## §1 R3-B01 处置：隔离核验读链、承接登记与默认出口假定

### 1.1 三件事逐条

**（1）删掉默认独立出口假定**（`port-pool.js:52`）：

```js
// 改前（二审 §3 引证，port-pool.js:50）
exitKey: `exit:${port}`, // 缺省每口独立出口；共享受限出口由 setExitMapping 显式登记
// 改后
exitKey: null, // 出口事实未登记＝未知（r6 R3-B01：不得以端口号默认「每口独立出口」）；唯一登记口 setExitMapping
```

grep 验收（实跑）：

```
$ grep -n 'exit:\${port}' src/server/platform/port-pool.js
（无输出，exit code 1 ＝ 0 命中）
$ grep -rn "exit:\${p}\|exit:\${port}" src/server/ | wc -l
0
```

`switchPort` 内 `triedExits` 的同型构造（原 `?? \`exit:${p}\``）一并移除：已试口出口事实缺失（null）不进比对集合——没有的事实不构造替代标识。合格口不变式：生产资格登记路径（port-qualification）中 isolation 成立 ⇔ 出口已登记，故合格候选必然带已登记出口（见 1.2），无需也不可能凭空造出口键。

**（2）隔离判定接真实生产读链**：

- `exitSharedWithOtherAccount`（port-pool.js:95）改三态：`true`＝已确认跨账号共享；`false`＝已登记且无跨账号共享；**`null`＝出口未登记（未知）**——`false` 会被读成「已确认不共享」，对未登记事实返回它就是给不存在的事实加判定，已消除。
- `port-qualification.js:82` isolation 判读改为该读点的**唯一生产消费**：

```js
const exitShared = pool.exitSharedWithOtherAccount(port, accountUid);
const isolation = exitShared == null ? null : !exitShared;
```

- `setExitMapping` 仍是出口事实唯一登记口，池内出口事实只有一处表示（exitKey 字段）；`setQualification`/`exitSharedWithOtherAccount` 由此重新获得生产调用方（qualifier），原 TEST_ONLY 挪动消除。未登记默认成不合格（isolation=null → failedItems 含 isolation），**未**为恢复流量新增任何常量 true。

读者实证（`node tools/verify-readers.mjs`，末行 `PASS ZERO-READER keys=542`）：

```
TEST_ONLY createPortPool.exitSharedWithOtherAccount  —— 0 条（src=1 生产调用：port-qualification.js:82）
TEST_ONLY createPortPool.setExitMapping  (port-pool.js:323)  src=0 tests=12
```

`setExitMapping` 仍为 tests-only 的实证：它是**登记写入点**，其生产供给方＝真实出口观测与登记能力，归 B04 seq 239（G-CAND-251：路由切换前后验证不制造 IP 冲突、保存冲突证据——观测动作在该条义务内）。读链已建成：`setExitMapping` 写入的 exitKey 是生产隔离判定（qualifier→`exitSharedWithOtherAccount`）与换口同出口排除（`switchPort`）的唯一事实来源，不再是测试专用面； TEST_ONLY 总数 88→87（`exitSharedWithOtherAccount` 移出）。

**（3）承接登记更正**（fill.json seq 92/1083，只动这两行 ev）：

- 目标更正为 **seq 239（G-CAND-251，BATCH_PLAN 归属 B04）**，删除「目标 seq 92 本条隔离段（实现点同条）」自指写法；
- ev 引用原件规则依据（G_CURRENT_EFFECTIVE_CLEAN.json seq 239 原文）：「节点数/可验证IP不足，端口必须标为不可用或待确认并暂停相关请求，不能假装满足8口」——本批出口事实未登记 → isolation=null → 整口判不合格并暂停池内请求，即该原文规定的行为，非本批功能缺失；
- **status 仍为「未实现」**（隔离观测段未交付），未改判已实现/不涉及。

### 1.2 验收断言实跑输出

三种断言（单测，`node --test tests/unit/platform/port-pool.test.js tests/unit/platform/port-qualification.test.js`，合计 39 tests / 38 pass / 0 fail / 1 skip）：

```
✔ 92(3)+R3-B01 隔离证据查询三态：未登记=null 未知、他账号共享=true、同账号/独享=false
✔ r6 R3-B01 未登记出口：isolation=null → failedItems 含 isolation，整口不合格
✔ r6 R3-B01 登记且无跨账号共享：isolation=true → failedItems 不含 isolation，整口合格
✔ r6 R3-B01 登记且与另一账号共享同一出口：isolation=false → failedItems 含 isolation，整口不合格
```

集成正链（真实 socket 全链：自持监听＋假源站＋真实 login.verifySession）：

```
✔ r6 R3-B01 集成：出口事实登记后隔离经池读链真实成立——整链合格、池授予、fn 经该口执行
  （断言：failedItems=[]、qualified=true、pool.run 授予该口、fn 收到 {kind:'port',port}）
```

## §2 R3-B03 处置：取页失败不再冒充「成功空页记录」

### 2.1 记录获取面（backfill.js）

```js
// 改前（二审引证 backfill.js:64）——失败被编码成成功空数组
const pages = r.ok ? r.result.pages : [];
records.push(pRecord(id, pages, origin));
// 改后——失败产出显式待定记录（命名随既有 work_linked_page_pending 待定语义）
records.push(pRecord(id, r.ok ? r.result.pages : null, origin, !r.ok));
```

`pRecord` 仅在失败时携带 `pagesPending: true`（pages=null）；成功且响应确为空数组才 `pages=[]`——「取到 0 页」与「没取到」自此可区分，且待定标记只出现在事实待定时（同一事实单一表示）。

### 2.2 准入面（admission.js）——版本结果与实际新增版本事实统一

- **待定分支**（`record.pagesPending`）：不参与版本比较、不插版本行、不计 versioned。已登记 pid → 原样返回 `work_linked_page_pending`＋`versionIds: []`（work 在册事实保留）；新发现 → 建 work＋work_source 行（目录在册是真实 work 级事实），页事实待定，待后续成功取页经既有再发现路径补齐——全在既有准入职责内，无去重旁路、无事后清理。
- **零插行守卫**（既有 602 路径）：`insertVersionRows` 返回空数组时不得返回 `versioned`——本次未产生任何新版本事实（如提交页均为已证未变页），按再发现未变化处理（`revisited`，不触旧行）。自此不变式成立：`result === 'versioned'` ⟺ 实际插入了 ≥1 条版本行。历史版本行一律保留。

### 2.3 验收断言实跑输出

`node --test tests/unit/platform/works-admission.test.js` 单独运行：**15 tests / 15 pass / 0 fail**。四条新用例：

```
✔ R3-B03 复现路径：已有两页作品 → 取页失败待定 → 不虚报 versioned、行数不变、统计不计 versioned
    （断言：result='work_linked_page_pending'、versionIds=[]、work_version 2 行不变、
      runBackfill 汇总 versioned=0 / pagePending=1）
✔ R3-B03 零插行守卫：提交页均为已证未变页（页集合规模不等但无新事实）→ revisited 不虚报 versioned
✔ R3-B03 待定后恢复：取页成功且事实一致 → revisited（待定不留脏状态）
✔ R3-B03 记录获取面：取页失败产出 pagesPending 待定记录（不冒充成功空页），成功空数组仍 pages=[]
    （含全链：失败待定记录经 runBackfill 汇总 versioned=0——二审复现脚本路径闭合）
```

回归（既有用例原样通过，未放宽）：

```
✔ B5（二审 r2）三连同输入：100x100→200x200→200x200 → 第三次 revisited，work_version 恰两行（不重复入库）
✔ B5（二审 r2）多页源对应页比较：两页源第二次同事实 revisited、单页变版 versioned 后不再重复
   （p0 未变、p1 变版 → 只插 p1 一行）
✔ D6（二审 r4）…100x100→200x200 → versioned 且两版本
```

## §3 一审 r6 事实更正对照表（不改一审报告，供一审 r7 复审对照）

一审报告是证据，未编辑。三处与源码不符的事实及本轮修复落点：

| # | 一审 r6 原文（code-first-review-r6.md） | 实际（二审已核实，本轮独立复验） | 本轮修复落点 |
|---|---|---|---|
| 1 | :25 状态转换在 `login.js:49` | 状态转换在 `login.js:42`（`if (res.status !== 200) return { ok:false, reason: \`status_${res.status}\` }`；:49 是 D 的 loginPath） | 无产品缺陷，仅行号错引；本表即更正记录，r7 复审按 :42 核对 |
| 2 | :26 「全 src 无端口号冒充出口」 | `port-pool.js:50` 实有 `exitKey: \`exit:${port}\`` 默认假定（另有 `switchPort` 内 `?? \`exit:${p}\`` 同型） | **已修**：两处删除，`exitKey` 默认 null、`triedExits` 不构造替代标识（§1.1，grep 0 命中） |
| 3 | :70 零插行判为「不可达」 | 可达：取页失败 → `pages=[]` → 既有作品报 `versioned`＋`versionIds=[]`（二审以生产记录构造器复现） | **已修**：失败改待定语义＋零插行守卫（§2），回归用例锁定 |

## §4 账目改动

只动 seq 92、1083 两行的 ev（r5 追加段尾的承接三列更正，§1.1(3)）；status 均保持「未实现」；其它 73 行逐字节未动（§0 边界实证）。派生表 `rule-table.md` 由 `node tools/export-batch-table.mjs B02` 重生成（75 条，已判定 75，未判定 0），未手写。

## §5 B02 域测试输出与不跑全量的原因

```
$ node --test tests/unit/platform/*.test.js tests/integration/platform/*.test.js
ℹ tests 177
ℹ pass 176
ℹ fail 0
ℹ skipped 1        （r5 B1「监听不过」分支：本机 8 候选口全被 verge-mihomo 占用，环境不可构造；
                     退化断言由集成无凭据分支恒覆盖，诊断行随测试输出）
```

不跑全量 `npm test` 的原因（派单 §0 明示）：工作区有 B03 M5 在建文件，全量会因他批未完成文件失败（已知 `tests/integration/identity/schema-negative.test.js:152` 被 M5 新增 spec 触发，二审 §6 已独立复核同型）。全量绿证据由主控在 M5 收口后统一取，本轮不以「环境不允许」代替，也不伪造全量数字。

## §6 五项自证（逐条表态）

1. **功能完整**：本批 75 条 seq 覆盖不变（verify-batch-table PASS，未实现 71／不涉及 4，状态零改判）；本轮把「隔离判定」从无生产读链补成真实读链（三态语义＋登记点＋唯一读点），把「取页失败」从冒充成功空页改为待定语义并统一版本结果与插行事实；隔离观测能力按 G-CAND-251（seq 239）如实承接 B04，未虚报。未丢覆盖、未添虚账。
2. **模块化**：改动全部落在既有职责内（池＝登记事实持有者、qualifier＝核验动作、backfill＝记录获取、admission＝准入判定）；依赖单向（qualifier→pool 读点，无反向）；领域测试全用内存库/合成响应可脱离 UI 运行。
3. **禁止补丁套补丁**：无覆写链、无旁路、无第二实现——出口事实仍只有 exitKey 一处表示；版本结果与插行统一在准入同一判定内；待定语义复用既有 `work_linked_page_pending` 枚举与计数，不新造第二套待定通道。
4. **禁止给不存在的东西加判定、校验**：本轮正是消除两处此类判定——未登记出口不再返回 `false`（冒充「已确认不共享」）、零插行不再返回 `versioned`（冒充「内容变化」）；同时未新增任何无调用方公开面（`exitSharedWithOtherAccount` 获得生产调用方；`setExitMapping` 为 B04 承接的登记点，读链已实证）。
5. **必须留下良好的修改空间**：一个小改动牵涉面收敛——隔离读链只动 qualifier 的 isolation 一处判读；待定语义只动记录构造与准入入口两处；同一事实（出口登记、页待定、版本结果）各只有一处表示；三态返回值让后续 B04 登记真实出口时无需再改判读逻辑。

## §7 附：本轮禁改范围核验

本轮编辑动作仅限 §0 清单所列 12 个文件＋本报告。`src/web/**`、`tests/e2e/**`（B03 M5 在建）、`artifacts/acceptance/**`、`sources/**`、`_intake/**`、`src/server/attribution/**`、`src/server/account-health/**` 本轮零触碰。说明：git 工作区中 `ledger/**`、`src/server/identity/repository.js`、`src/server/library/removal.js` 存在**先前轮次**的在途改动（r4 对 repository.js 的 D4 `onAccountAdded` 接线、主控侧 ledger 登记），非本轮产生，本轮未在其中追加任何编辑。冻结三卷哈希 `b5069e95` 不变。
