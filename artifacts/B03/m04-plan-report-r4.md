M4_PLAN_R4_DONE

# B03 / M4 方案 r4 整改报告（只改二审 r2 阻断 SR-B02、SR-B03；B-01 与 SR-B01 零触碰）

判据＝项目最高要求（五项原文照抄，末尾 §4 逐条表态）。新候选两卷：`artifacts/B03/candidates/m04-plan.291c3d9d.1.md`（§0—§5，19486 B）＋ `m04-plan.291c3d9d.2.md`（§6—§11，19997 B），均 UTF-8 无 BOM、LF、<20000 B。

## 0. 候选哈希（两卷 + 拼接）

| 项 | 值 |
|---|---|
| 卷 1 SHA256 | `d3ed48591892b62466e84171e73ac7c5ad071ae94145d79fd233cc39ed87e911` |
| 卷 2 SHA256 | `6dd4086ab9b30a3e70f705a2306ca1d18a466229feb25eeef60a6e3a6dcd03a1` |
| 1→2 拼接 SHA256 | `291c3d9d1e60ac2a1e3fa8b459bdb3d5b0f7feee7bba32623faef39659b56730` |
| 前 8 位 | `291c3d9d`（与两卷文件名一致，`cat 1.md 2.md \| sha256sum` 实算复核） |

## 1. SR-B02：执行期内容变化的 HTTP 409 出口及验收（按二审 r2 §2.2 清单 1—3）

**补了什么**：
- **执行期出口**（清单 1）：apply 读取原批准快照后，由既有 `repair.js` 执行器核验当前文件；失败按既有 reason 逐项映射 HTTP——`source_digest_mismatch`→HTTP 409 `plan_changed`（内容变化，原因可追溯既有 reason）、`source_missing`/`target_unsafe`→409 原名透传（前提状态变化，**不笼统作内容变化**）、回滚中异常→500；一律不计成功、不静默重建清单、不替换批准快照。r3 已立的批准快照/digest 封印、撤销 409 plan_not_approved、重复 409 repair_already_executed、回执关联 decisionId 原样保留。
- **职责分工**（清单 2）：`library/routes.js` 只做执行器结果→HTTP 响应映射；`repair.js` 保持文件核验/回滚唯一实现点；`review.js#recordExecution` 成败回执均关联原 decisionId（失败不伪报成功）；真实反馈由卷 1 §5 `ReviewItem.vue` 既有失败反馈职责消费（含 409 `plan_changed`）；**不新增执行端点**。卷 1 §4 与卷 2 §10 均引用 §9.2-5 同一契约。
- **验收**（清单 3，6 步断言落既有 `tests/integration/attribution/repair-flow.test.js`）：①批准取得 decisionId（快照路径/大小/expectedDigest 与批准时清单一致）→②批准后、apply 前把源文件改为**同字节数不同 SHA256**→③真实 `POST /api/library/repair/:decisionId/apply` 断言 **HTTP 409 `plan_changed`**（原因＝`source_digest_mismatch`，不只断言 applied=0）→④文件与登记保持 apply 前状态、无成功回执→⑤审计回查失败回执关联原 decisionId、批准快照未被替换→⑥既有回滚用例断言保留不被新映射吞掉。
- **`[选择]` 登记**（清单 4）：§8 新增 S6——409 Conflict＋具名错误为工程取舍，**明文标注「非原件逐字要求」**（G-CAND-518 只要求执行期核验、拒绝不符内容与真实恢复）；替代＝200 携 reason（无法按状态码区分成败）/一律 500（误报服务端故障）。

**落在哪（文件:行号）**：卷 2 §9.2-5 第 111 行（执行期出口契约＋分工＋引文改注 `src/server/library/routes.js:63` 头注，纠正 r3 误引 construction-plan §8 M2 行）；卷 1 §4 第 128 行、卷 2 §10 第 127 行（同一契约引用与分工）；卷 1 §5 第 135 行（ReviewItem 消费 409 反馈）；卷 2 §6 第 36 行（用例 `497 批准后源内容变化返回 409 且不执行原批准`）、§7.1 第 60 行（6 步验收）；卷 2 §8 第 81 行（S6）。

**怎么验**：`npm test` 后 `evidence/m4-integration.txt` 留原始结果；断言真 HTTP 409、同字节数不同 SHA256 不被通过、零文件操作、快照不变、失败回执含 decisionId。

## 2. SR-B03：来源事实持久化、重启读回、ownership 接缝（按二审 r2 §2.3 清单 1—4）

**补了什么**（采用二审建议方案：`review_item.evidence` 结构化条目，取舍登记 §8 S7）：
- **存储**（清单 1，卷 1 §2.1 第 58 行）：attribution 存储层经既有端点 #2（必要时 #4）受理/结论路径、repository 唯一写口，把 552 来源事实写入 `review_item.evidence` 结构化条目：每条至少含 `sourceWorkId`（真实来源作品标识）、`platform`（来源作品发布平台，权威＝该条目；与 `account.platform`＝账号平台分层不同、不互为副本）、`uploadedAt`（**来源侧原始上传时间，来自来源证据，不以本地入库时间代替**）、上传者账号/画师引用键（追溯账号/已核实画师）、「重复相同原图」可信依据；不新增跨来源匹配算法；008 不因此加列、不建第二事实表；其余来源记录保留，主记录选择不是删除。
- **读回接缝**（清单 2）：卷 1 §3.1 第 78—80 行（repository 唯一写口＋「待判定作品及其关联来源」读取投影；review 随受理/结论持久化；ownership 接受持久投影）；卷 1 §3.2 第 98 行（判定输入＝repository 读回的持久投影＋现行 account 绑定；返回＝主来源标识＋保留关联标识集合；只认来源侧 uploadedAt，写入顺序/本地入库时间不作依据）。
- **域内链**（清单 3）：卷 1 §3.3 第 110 行注明 552 读回为 attribution 域内链（repository→ownership），沿既有依赖方向，不新建跨域入口；卷 2 §10 第 115 行把写口与投影落到 repository.js/ownership.js 职责；§8 第 82 行 S7 登记存储形式取舍（替代＝新建来源记录表（写入口倍增）/仅进程内对象（重启即失））。
- **重启读回验收**（清单 4，卷 2 §6.1 第 41—48 行）：经既有 #2（必要时 #4）写入 §2.1 结构化事实→**关闭库、销毁服务、重装 repository/ownership**→只从原库与现行绑定读回投影再判定——不重放夹具、不再传 uploadedAt/platform 数组、不借原进程内对象；§7.1 第 60 行把验收归既有 `attribution/source-preference.test.js`，不新建补丁文件。

**落在哪（文件:行号）**：卷 1 §2.1 第 58 行、§3.1 第 78—80 行、§3.2 第 98 行、§3.3 第 110 行；卷 2 §6.1 第 41—48 行、§7.1 第 60 行、§8 第 82 行（S7）、§10 第 115 行。

**怎么验**（按二审三行表，首次与重启后均须成立）：①同画师同平台同一已证实原图两条来源、先插较晚上传者再插较早者→按 uploadedAt 选较早（不按写入顺序/本地创建时间），较晚来源仍按 sourceWorkId 查回、关联保留；②P 优先于更早的 Y，Y 关联与原始时间证据保留；③关闭并重开同一库、重装服务后从 repository 读回重算，结果一致、全部关联标识与平台/上传时间可追溯。

## 3. 直接连带与 r2 登记的文档非阻断落实

- 三处文档同步（二审 r2 §4 登记）：卷 1 §0 第 12 行「修改既有产品文件 9→11、新测试文件 15→16」与卷 2 §7.1/§10 对齐；§9.2-5 引文改注 `library/routes.js:63`（见上）。
- 其余非阻断（r1 的 N-01…N-10、r2 其他登记）未顺手修改；B-01（八类 kind、KINDS 唯一权威、495 前提，卷 1 §2.2/§3.2/§4 #2、卷 2 §6 63/475/478/481/483/484/489/490/492/494/495/496/498、§8 S1）与 SR-B01（卷 1 §2.2 society_relation 行、§3.2 关系历史行，卷 2 §6 476/477）字节零触碰。

## 4. 五项最高要求逐条表态

1. **功能完整**：满足——497 执行期内容变化有 409 出口且 6 步断言可检出遗漏（含同字节数不同 SHA256 伪实现）；552 持久事实→读回→判定→重开库复算链闭合，28 条 seq 覆盖不变。
2. **模块化**：满足——repair 核验/回滚、handler 映射、review 回执各归既有职责，无领域判断副本；552 读回为 attribution 域内 repository→ownership 单向链，判定唯一点不变。
3. **禁止补丁套补丁**：满足——批准快照唯一持久表示仍在 decision.payload，HTTP 映射复用执行器既有 reason，不建第二清单/第二判定/重启修补；expectedSize 在清单生成权威处补齐。
4. **禁止给不存在的东西加判定、校验**：满足——409/错误名登记为工程取舍（S6），来源事实字段均为 GM-131 判定的真实输入（S7），无无调用方公开面、无重复 SHA256 校验层。
5. **必须留下良好的修改空间**：满足——来源事实单一持久位置＋单一读取投影，新增判定输入只改条目结构与投影函数；执行失败从既有结果转换，不复制规则；状态码取舍单点登记（S6）。

## 5. 旧候选删除与校验

- 删除 `artifacts/B03/candidates/m04-plan.48251464.1.md`（19886 B）与 `.2.md`（19994 B）；候选目录 m04-plan 系仅剩 `291c3d9d` 两卷（`ls` 复核）。
- `npm test`（既有全量，本轮未动 `src/`、`tests/`）→ `ℹ tests 276 / ℹ pass 276 / ℹ fail 0`，零回归。
- 三支校验器末行原文：`node tools/verify-batch-plan.mjs` → `PASS V1–V7`；`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条）`；`node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`。

---
做了什么：只改二审 r2 两项阻断（SR-B02 执行期内容变化 409 出口＋6 步 API 验收＋S6 登记＋职责分工与 §4/§10 同一契约引用；SR-B03 来源事实持久化于 review_item.evidence 结构化条目＋repository 投影＋ownership 输入合同＋重启读回协议＋S7 登记）及其直接连带（§0 文件计数同步、§9.2-5 引文改注 routes.js:63），出唯一新候选 `m04-plan.291c3d9d.1.md`/`.2.md` 并实算拼接 sha8=291c3d9d 与文件名一致，删除 48251464 两卷，报告落盘本文件。
测试：`npm test` → 通过 276，失败 0；`node tools/verify-batch-plan.mjs` → PASS V1–V7；`node tools/verify-schedule.mjs` → PASS SCHEDULE（55 项 / 1120 条）；`node tools/verify-batch-table.mjs B03` → PASS BATCH-TABLE B03。
截图：无，方案轮。
没验证到的：未跑 `npm run test:e2e`/Playwright 与 verify-readers（方案轮无施工产物；verify-readers 按批次 gate 口径）；「497 批准后源内容变化返回 409」与 552 重启读回是方案层设计，可执行性待施工轮实证；HTTP 409 映射对既有 M2 端点行为的兼容性未运行验证。
