# B02 代码一审 r6（复核整改 r5 对二审 r2 五项阻断 B1—B5 的处置）

**PASS / 0**

判据＝项目最高要求五项（原文见派单，§5 逐条表态）。B1—B5 全部经我独立复跑闭合；全量测试唯一失败项经定位归属 B03 M5 并行施工，与 B02 候选面零关联（§2.8、§3 O1）。

---

## §0 送审件哈希复算

| 文件 | 实测 SHA256（前 16） | 字节 | 与送审 |
|---|---|---:|---|
| code-fix-report-r5.md | `aed4118a2dc4f36f` | 17404 | 一致 |
| fill.json | `a0efc68005730d61` | 144041 | 一致 |
| rule-table.md | `ee078515d5375036` | 181998 | 一致 |
| 冻结三卷拼接 | **`b5069e952714cb65`** | — | 未动 ✓ |

r5 报告 §0 改动后哈希抽验 **12/12 一致**（src 6：main `8f7fbaff`、port-qualification `414556bf`、fact-journal `1b3bbf07`、admission `a455b940`、login `dc8012b9`、refresh `7a03100f`；tests 6：port-qualification.test `a971e04f`、works-admission.test `89a2c7e6`、egress-whitelist.test `6a1c4515`、integration port-qualification.test `71c94c6f`、refresh.test `7842374f`、_fixture `474f2336`）。

git 状态：`src tests migrations` 93 项，其中 B02 域（`src/server/platform/**`＋`tests/{unit,integration}/platform/**` 等）34 项与 r5 时点一致；差量（artist-panel、web、attribution、library 等）为 B03 M5 并行在建产物，非 r5 触碰（其 §0「未动」清单与实况吻合）。`ledger/` 3 M、`artifacts/acceptance/` ?? 为 r5 前既存状态，本轮无 B02 改动痕迹。

## §1 五项阻断逐条闭合判定

**B1（六项资格冒充）— 闭合 ✓**
- **status:0 防护**：`PROTOCOLS.P.verify` 对非 200 整数返回 `status_${res.status}`（login.js:49）→ `status_0` → 判读侧 regex `/^status_(\d+)$/` 捕获 0 → `status > 0` 不成立（port-qualification.js:67）→ exitHealth/resourceAccess 保持 false、cooldownClear 保持 null → 整口不合格。负数不匹配 `\d+`、errorKind 走 else 保持初值（:73）、异常置 `probe='threw'` 保持初值（:74-76）。单测实测：`{status:0}`／errorKind=connection／无响应三态 failedItems 均含 `cookie、resource_access、exit_health、isolation`。
- **isolation 不再伪装**：evidence 恒 `isolation: null`（:83，未核验），qualifier 不再调用 `setExitMapping`；池侧 `if (!evidence.isolation) failedItems.push('isolation')`（port-pool.js:71）→ 生产整口 `qualified=false`、不参与分配。grep 全 src 无端口号冒充出口、无常量 true 残留。
- **探测目标**：`PROTOCOLS.P.verifyPath` ＝ `/ajax/user/${uid}/profile`（login.js:29-31）；`grep -rn robots src/server` 唯一命中是 port-qualification.js:8 的注释（明示 robots 不构成证据），无实际 robots 请求。
- **Cookie 有效性**：`login.verifySession`（:336-338）委托 `PROTOCOLS.P.verify`——与 `verifyStored`（:293）、登录校验同一路径单一权威实现，无第二套会话判定；`hasCredential` 存在性判定已不参与合格判读。
- **依赖方向**：port-qualification.js 仅 `import net from 'node:net'`；verifySession/pool 由组合根注入（main.js:130），main.js 已无 http-get import（grep 0 命中），egress 白名单同步收紧（egress-whitelist.test.js:25）。

**B2（fact-journal 只有写没有生产读）— 闭合 ✓**
- fact-journal.js 现 18 行，`return { append }` 唯一公开面（:17）；`grep journal.read / .read()` src、tests 均 0 命中；refresh.test.js 改直读 JSONL 文件断言留存。读写分离如实承认（写侧＝生产交付、读侧承接消费批），未补伪读者。
- fill 90/1081→@B06（seq 1070 RUN-04，实查 BATCH_PLAN.csv 1070=B06 ✓）＋@B08；812→@B08（1053=B08 ✓）；813→@B06＋@B08。四行 status 全「未实现」。

**B3（整行判已实现）— 闭合 ✓**
- fill 90/92/1081/1083 status 全**「未实现」**；段级拆判在报告 §3（90 七段、92 四段：已交付段列证据、未交付段写明缺口与承接）；fill 行内「r5 二审整改」补登记段写明判读语义已实现／隔离与读侧未交付。1081/1083 与 90/92 双重登记互指同归，无第二套账。三列目标实查：636/637/1100→B04、89→B06 全吻合。
- rule-table 派生一致：4 行 ev 尾段文本比对全同值，「r5 二审整改（2026-11-09）」标记恰 6 处（=fill 6 行补登记，与报告 §0 声明一致）。

**B4（勾选表 22 行）— 按派单只核声明 ✓**
- 抽 8 行（CSV 行 10/14/50/89/91/93/96/105）行号与 G ID 实查**全部 HIT**、状态均「未执行／未设计未实现未验收」；`artifacts/acceptance/` 本轮无 B02 改动；报告 §3 明示「留待回填轮、本轮不伪造勾选」。

**B5（分辨率同版本重复入库）— 闭合 ✓**
- `latestPageRow(prior, index)` 只在 `page_key === 'p'+index` 同值行内取 `.at(-1)`（admission.js:106），不再用全表行数/序号直取；`unchanged` 多页判定＝页集合规模一致且每页由对应行实际事实证明（:117-119）；`insertVersionRows` 只对「无对应行或事实有差异」的页插行（:198-200）。比较与插行同在 admission 判定职责内、共用 `latestPageRow`/`provenByFacts`，无去重旁路、无事后清理。
- **独立复跑**（内存库，二审原脚本）：`independent → versioned → revisited`，`work_version` 恰两行 `[100x100, 200x200]`——与报告 §4 一致。回归用例 2 条实测 11/11 pass。

## §2 八项独立复核（命令与输出）

1. **B1 判读语义**：见 §1，全部成立。单测 9 用例 8 pass＋1 skip、集成 3/3（真实池＋真实 verifySession＋真实 socket）实测。
2. **生产后果如实**：池单测以池级登记 API（`setQualification` 构造合格口）验证换口/槽位/冷却，port-pool.test 27 用例在 npm test 内全绿——机制未做死；fill 92/1083 为「未实现」＋@B04 三列，**非**已实现。
3. **B2 公开面**：`return { append }` 唯一；src/tests `journal.read` 0 残留；直读 JSONL＝如实读写分离。
4. **B3**：四行 status「未实现」＋段级三列，无整行已实现。
5. **B4**：8 行抽核全 HIT；本轮未动 CSV。
6. **B5**：三连复跑吻合（§1）。
7. **verify-readers**：`ZERO_READER 0 / TEST_ONLY 88 / 通过 454；PASS ZERO-READER keys=542`——keys 与上轮持平；TEST_ONLY 86→88 的挪动＝`createPortPool.setExitMapping`（src=0 tests=8）、`createPortPool.exitSharedWithOtherAccount`（src=0 tests=5）因 B1 如实降级失去生产调用方，属降级的直接账面后果、随 @B04 承接恢复，非新增无读者导出。
8. **机检与全量**：
   ```
   verify-batch-table B02 → 统计：未实现 71 / 不涉及 4；PASS BATCH-TABLE B02
   verify-schedule        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
   verify-batch-plan      → PASS V1–V7
   verify-readers         → PASS ZERO-READER keys=542
   npm test（连跑两遍）   → tests 536 / pass 534 / fail 1 / skipped 1（两遍同值）
   ```
   **失败归属**：`tests/integration/identity/schema-negative.test.js:152 R2C-04`——第 4 断言期望 tests 域仅守卫文件自身命中死字段模式，实测多出 `tests/e2e/artist-panel/exception-filter.spec.js`（B03 M5 本轮在建新文件，`??` 未跟踪）。触发源与失败文件均在 B03 域，与 B02 r5 十二个候选文件零关联。**B02 域自证全绿**：unit platform 114/113/0/1skip＋integration platform 55/55/0。**skipped 1 核实**：port-qualification.test.js:145-146 输出环境诊断行（候选口全被 verge-mihomo 占用）后 `t.skip()`，退化断言由集成「无凭据」分支恒执行覆盖——如实声明，非掩盖失败（fail=0 与该 skip 无关）。

## §3 新增／残留问题

**阻断：无。** 观察项（不阻断）：

- **O1 全量 gate 现非绿（B03 归属）**：自报「535/0」与本轮「534/1」的差异由 B03 M5 在 r5 落盘后继续写入 `tests/e2e/artist-panel/` 引发，无法回溯 r5 时点原值，不判 B02 自报不实；但 **B02 收口前须在 B03 M5 面稳定后取一次全量绿证据**（含 e2e），随回填轮跟踪。
- **O2 versioned 零插行理论边界**：页数减少且对应页事实全一致时返回 `versioned` 而 `versionIds=[]`（admission.js:118 页数不等→unchanged=false→过滤后零插行）。真实来源页数只增不减，属不可达边界；不阻断，建议 B04 抓取面接入时顺手对齐 result 语义。
- **O3 skip 覆盖表述不完全对位**：「退化断言由集成无凭据分支覆盖」覆盖的是凭据拒绝路径，非监听失败路径；监听失败分支本机确不可构造（诊断行在册），非 Windows 环境自动执行。可接受，随正链回补一并核。
- **O4**：fill 92 三列「目标 seq 92 本条隔离段（实现点同条）｜B04」为自指写法，语义无歧义但可读性一般，回填轮可改「目标＝本条隔离段（实现点同条）」。
- **O5**：D3 UI 运行证据（e2e）本轮仍未跑——dist 为旧构建且 vite build 受 B03 M5 阻断（r5 已实证复现），维持「随回填轮回补」登记。

## §4 阻断清单

**无。**

## §5 五项表态

1. **功能完整**：B1—B5 五项阻断逐条按原件义务实测闭合（B1 判读语义＋权威会话校验复用、B2 读写分离如实登记、B3 段级重判、B5 对应页版本事实）；不能核验项（隔离、读侧消费）如实降级并按三条件登记承接（@B04/@B06/@B08），未虚报已实现、未伪造勾选；缺口全部在案可追。
2. **模块化**：探测经组合根注入 `login.verifySession`，port-qualification 零上层依赖；versions.listBySource 唯一生产读者＝admission（同域）；出网白名单随 main 收紧；依赖单向保持。
3. **禁止补丁套补丁**：B1 落回资格核验既有职责、Cookie 有效性＝login 域单一权威实现；B5 落回 admission 版本比较职责、无去重旁路/事后清理；旧 robots 探测路径与 `exit:'port'` 伪装**删除**而非并存。
4. **禁止给不存在的东西加判定、校验**：删除无生产读者的 `fact-journal.read` 而非补伪读者；isolation 置 null 不置 true；status>0 防护拦住不可达为合格的分支；TEST_ONLY 挪动与降级账面一致。
5. **必须留下良好的修改空间**：出口事实登记点唯一（pool.setExitMapping，@B04 可直接接入）；latestPageRow/provenByFacts 供比较与插行共用；fill 6 行只增追加、rule-table 机械重生成（6 标记对齐）。

**结论边界**：本轮判 B02 代码层对二审 r2 五项阻断的处置质量＝PASS；不代表 B02 收口——勾选表 22 行回填（B4）、全量绿证据＋e2e（O1/O5）、隔离观测与读侧消费的承接批落地仍是收口前置，属主控收口动作与账目两审对象。

FINAL: PASS / 0