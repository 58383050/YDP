# B04 M6 记账回填（主控，2026-11-15）

判据 = 项目最高要求五项：功能完整（每条有可运行证据）／模块化／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间。另：审核阻断只对功能缺漏。

## 1 前置与授权

- 施工：整改 r6 交付 → 一审 r7 `FINAL: PASS/0`（`artifacts/B04/m6-first-review-r7.md`）→ 二审 r6 `SECOND_REVIEW: FAIL/1`（`artifacts/B04/m6-second-review-r6.md`）。
- 唯一阻断 **R6-B01**（`src/server/crawl/engine.js:219` entry 结算写盘失败无 failure 事件）经用户 2026-11-15 裁定**不修，挂 GAP-01**，不计入本批收口阻断：`artifacts/B04/m6-gap-01-ruling.md`。
- 收口表述固定为「二审 r6 FAIL/1；唯一阻断挂 GAP-01；其余 13 项 PASS；一审 r7 PASS/0」，**不写成二审 PASS**。
- 回填依据用户 2026-11-13 裁定：审核席只判不写账，账由主控在审核结论落地后回填。

## 2 数据源（全部机读，不手工归纳）

| 源 | 规模 | 用法 |
|---|---|---|
| `artifacts/B04/m6-sweep.md` §88 行逐行判定表 | 88 行 | 唯一终态来源：表内原建议 **已实现 34 / 待依赖 @B05/B06 50 / 未实现 4**；经二审 r1 §改判后为 **已实现 32 / 待依赖 50 / 未实现 6**（314、629 降级），逐行带「已交付部段／缺口依赖点／判定依据」 |
| `artifacts/B04/m6-closeout.md` §2/§3 | 6＋10 行 | B04-R1…R6、SUP 十项的点名用例（用于 SCHEDULE 勾选） |
| `artifacts/B04/fill.json` | 315 行 | 回填对象 |

回填脚本 `D:/tmp/b04m6-fillback.cjs`：解析 sweep 表 → 逐行写 `status`／`ev`／`plan` 尾注／`depends`，无人工文字新增。幂等：`ev` 以 `【M6 收口复核 · artifacts/B04/m6-sweep.md】` 前缀承载依据，旧证据原样保留在其后（`——原证据：`）。

## 3 回填结果

```
B04 fill.json：315 行 → 已实现 259 / 待依赖 50 / 未实现 6（回填前 227 / 84 / 4；二审 r1 后 314、629 降级，见 §8）
rule-table.md 由 node tools/export-batch-table.mjs B04 重生成（315 条，已判定 315）
```

| 终态 | 行数 | 字段落法 |
|---|---:|---|
| 已实现 | 259（含本批 32） | `status=已实现`；`ev` 前置 sweep 判定依据；`plan` 尾注 `判已实现（M6 复核）`；删除 `depends` |
| 待依赖 | 50 | `depends=["@B05/B06"]`（组合根接线：`createEngine`/`createGates` 全 src 无生产调用方，`src/server/main.js:230—232` 明载欠账）；具体依赖点写进 `ev` |
| 未实现 | 6 | 去向写进 `ev` 首段（4 行）或 §4 末两行；逐条见 §4／§8 |

**GAP-01 落法**：seq 261 记 `已实现`，`ev` 追加 `【GAP-01】…经用户 2026-11-15 裁定挂缺口不修…状态仍记已实现，缺口单独登记`。按裁定 §5：不得因缺口改判未实现（该 seq 主体三分类＋9 点＋准入事务已有可运行证据），缺口不混入状态字段。

## 4 六条未实现（本批欠账，逐行去向）

| seq | 去向（`m6-sweep.md` 原文摘要） |
|---|---|
| 199 | 抓取侧写入「本轮取得事实」载体（work_version／admission／work_meta 均不落事实，`rg validDetail` 0 命中）；跨批三列登记，**不写 @B05/B06 充抵** |
| 622 | §7 TSP 失败状态 UI 主落点＋点名 e2e |
| 625 | GM-219 右键「全量重扫」入口＋执行前确认 UI 半区 |
| 1033 | 三段分判均未实现：① engine 准入编排无生产调用方；② B05 seq 683/686、B06 740—750 本体未交付；③ 复用依赖② |
| 314 | 二审 r1 `FB-B01` 改判：`TaskLastRound.vue:222` 只有 `@media (max-width:640px)` 固定视口阈值，原件要求按真正可用空间；去向＝既有组件内改按可用空间判定＋补布局断言 |
| 629 | 二审 r1 `FB-B02` 改判：`artist-panel/query.js:53` 真实画师行无 `tasks` 字段，用例经 `seamPanel` 注入；去向＝既有读取职责补真实状态投影，以真链证据替换接缝证据 |

## 5 SCHEDULE 勾选（23 项）

- B04-01…B04-07 七项（本批施工完成：交付项有可运行证据、未交付项有归属）。
- B04-R1…R6 六项（`m6-closeout.md` §2：4 条新增命名用例全 pass，R6 随 R2 证据不双计）。
- SUP-03/04/05/07/08/09/10/12/14/15 十项（`m6-closeout.md` §3：均有命名用例，0 补充）。
- 勾选只表示第一段口径的归属核对与证据在场；**终态判定随最高要求 1 第二段统一执行**。

## 6 gate（本次实跑）

| 检查 | 实际输出 |
|---|---|
| `node tools/verify-batch-table.mjs B04` | T1—T7 全 PASS，统计 `已实现 259 / 待依赖 50 / 未实现 6`，末行 `PASS BATCH-TABLE B04` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS S6 后发需求对应 — 19 条` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=823` |
| `node --test` / build / playwright | **未重跑**：本次只写 `fill.json`、`rule-table.md`、`SCHEDULE.md`，`src/`、`tests/` 零改动；施工侧最终 gate 见 `artifacts/B04/evidence/m6-fix-r6-gate.txt`（894/893/0/1、size 0、build EXIT=0、e2e 232 passed、候选 `de68bdd9…a36b60fe`） |

**完整留痕**：`artifacts/B04/evidence/m6-fillback-gate.txt`（四支校验器末 4 行原文、`export-batch-table` 裸 CLI 幂等复算 `BEFORE=AFTER=89615673c820742c`、候选两次 SHA 一致、`CODE_FILES=338 / COUNT_GT20K=0`、`src/tests` 最新 mtime 早于回填窗口、窗口内变更 0 文件）。**本文件内所有计数以 `259/50/6` 为唯一口径**（§3、§4、§6、§8、末行一致）。

## 7 边界

- 未改 `src/`、`tests/`、`AGENTS.md`、`PLAYBOOK.md`；未 `git add/commit/tag`。
- 未做 G 行终态复判（536 行随第二段统一执行）；未把任何待依赖行写成已实现。
- 本次改动属**内容层**（`fill.json` 判定字段），须回一审；一审 PASS 且候选一致后才转二审。

## 8 整改 r2（二审 r1 `FAIL/3` 的三条）

来源 `artifacts/B04/m6-fillback-second-review-r1.md`（26740 B，末行 `SECOND_REVIEW: FAIL/3`；C1—C7 全 PASS，A2/A3/A4 PASS，唯一 A1 观察项不计阻断）。

| 编号 | 二审认定 | 本轮处置 | 证据 |
|---|---|---|---|
| `FB-B01` | seq 314 状态抬高：`TaskLastRound.vue:222` 唯一纵排条件 `@media (max-width:640px)`，无可用空间判定 | **降级** `已实现 → 未实现`，先改 sweep 再同源回填；去向＝既有组件内改按可用空间判定＋补布局断言 | `m6-sweep.md` §改判；`fill.json` seq 314 `ev` 首段；二审实跑 `FIXED_VIEWPORT_BREAKPOINTS=['640']`／`CONTAINER_QUERY=False`／`WIDTH_OBSERVER=False`／`REFERENCED_E2E_LAYOUT_ASSERTIONS=False`（EXIT=1） |
| `FB-B02` | seq 629 以测试注入字段代替生产读取链：`artist-panel/query.js:53` 真实行无 `tasks` | **降级** `已实现 → 未实现`，同上顺序；去向＝既有读取职责补真实状态投影 | 同上；二审实跑 `tasks=null`（EXIT=1） |
| `FB-B03` | C8 指定裸 CLI 未执行 | **补跑**两次裸 CLI ＋ 前后 SHA | `RUN1/RUN2`：`B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md`，`EXIT=0`，两次 SHA 均 `89615673C820742C802BD8970DD7C3D100D751F839177DBA43738B947E362ADB`／`948027 B`，`IDEMPOTENT=True` |

处置原则：两条都是「交付项功能未落实」，不是记账笔误；按「先 sweep、再同源回填」把状态降到与实物一致的终态并写去向，不靠改措辞保留已实现。降级后全表 `259 / 50 / 6`，未交付 6 条逐条有去向，符合第一段 ③。

FILLBACK: 88 行已回填 / 315 行终态 259·50·6（二审 r1 后）/ gate 见 §6＋§8
