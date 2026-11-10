M4_PLAN_R2_DONE

# B03 / M4 方案整改 r2 报告（只修一审阻断 B-01 及其直接连带）

判据＝项目最高要求（五项原文照抄，见派单）。新候选两卷：`artifacts/B03/candidates/m04-plan.c60e265e.1.md`（§0—§5，17747 B）＋ `m04-plan.c60e265e.2.md`（§6—§11，15798 B），两卷按 1→2 拼接实算 sha256＝`c60e265e26a3a0d7fe7d994301b8d83ccc7e83a94d2f15db600a057352891e99`，前 8 位 `c60e265e` 与文件名一致；均 UTF-8 无 BOM、LF、<20000 B。卷 2 §11 仍为「本候选未宣布 PASS」。

## 1. B-01 逐条对账表（一审四点 → 改在哪 → 改成什么）

| # | 一审阻断点 | 改在哪一卷哪一节 | 改成什么 |
|---|---|---|---|
| 1 | `[选择]` S1 七类不含 `source_conflict`，但 §2.1/§3.2/§6 495 三处都用它 | 卷 2 §8 S1（取值改为八类并逐类标注 seq）；卷 1 §2.1 冲突状态段、卷 1 §3.2 冲突暂停行、卷 2 §6 495 行同步标注「KINDS 八类之一（§8 S1）」 | S1 取值＝八类：work_owner_pending / work_coop / source_link / artist_label / account_ownership / source_conflict / society_tag_conflict / file_repair（详见 §2 映射表）；正文所有 kind 用法均落在该清单内，无清单外类型 |
| 2 | §2.2 声明「迁移 CHECK 唯一权威」，但 002 的 `review_item.kind` 无 CHECK、008 也没给，权威落点不存在 | 卷 1 §2.2（整段重写） | 选择**方案 B**：删去「迁移 CHECK 唯一权威」声明，明确 KINDS（`review.js`）为唯一权威；不在迁移加 CHECK 的理由见 §3。同时删去原句「KINDS/VERDICTS 与迁移枚举的一致性由 schema-negative 同型用例固定」（无迁移枚举可对齐，该对齐断言随之不存在） |
| 3 | §4 #2 只收清单内 kind，open source_conflict 事项无法经真实 API 构造，495 三用例不可执行 | 卷 1 §3.2 冲突暂停行、卷 1 §4 #2 支撑列、卷 2 §6 495 验收列 | `source_conflict` 进八类清单后，#2 受理即合法路径：`POST /api/review/items {kind:'source_conflict', subjectKey:<作品 pid>, evidence:[冲突来源 ID/原始标签/作者 UID/历史人工结论及出处]}` → 建 open 事项；495 三用例前提建立步骤写入 §6 495 验收列（摘要见 §4） |
| 4 | §6 63 的「KINDS 唯一清单 / 枚举 0 命中」锚点不自洽 | 卷 2 §6 63 行 | 锚点改为具体子集：断言 KINDS 八类中**不存在 `cross_source_suspect` 类**（「跨来源已关联同作品但内容疑似不同」提醒类），且全仓无创建该类事项的代码路径——对 KINDS 该子集「枚举与代码路径双 0 命中」；不再引用不存在的完整清单 |
| 连带 | 一审另记：`society_tag_conflict` 枚举里有、正文不用 | 卷 2 §6 496 行 | 496 显式接线：`review.js`（受理 kind='society_tag_conflict'，KINDS 八类之一）＋ `ownership.js`（人工指定唯一归档社团）——该 kind 由 496 正文需要，不再是悬空枚举值 |
| 连带 | `source_link` 枚举里有、正文未显式用 | 卷 2 §6 498 行 | 498 显式接线：受理 kind='source_link'（新来源记录独立核实）；482/488 为其上的结论级动作 |

## 2. 新 kind 清单与「哪个 seq 需要它」映射（唯一一份，S1＝§3.2＝§6 495/63 全对齐）

| kind | 哪个 seq 需要它 |
|---|---|
| `work_owner_pending` | 475（待核入口受理）、478（受理集合边界，负向）；473/487 为该类事项上的结论级动作 |
| `work_coop` | 481（整 PID 确认）；487（单页结论扩展，同一事项上的结论级动作） |
| `source_link` | 498（新来源记录受理）；482/488（Y→P 纠错/解除的结论级动作对象） |
| `artist_label` | 483（Y 标签归属纠错） |
| `account_ownership` | 484/489（画师另一账号确认即绑定） |
| `source_conflict` | 495（冲突闸门前提，open 事项经 #2 受理建立） |
| `society_tag_conflict` | 496（冲突社团标签人工指定唯一归档社团） |
| `file_repair` | 497（待纠错清单与批准） |

结论级 seq 说明：485/490/492/494 是结论/撤销/计数层（other_note、pause、选择即存、审计），作用于任意已列 kind 的事项，不新增 kind，其用例夹具使用上表既有 kind。63 为负向断言锚点（KINDS 不含 `cross_source_suspect`），不需要正向 kind。八类之外无任何正文用法（已逐行核对卷 1 §3.2/§4 与卷 2 §6 全部 28 行）。

## 3. 唯一权威的选择与理由（方案 B）

**选择：`review.js` 的 KINDS 常量＝`review_item.kind` 枚举唯一权威；不在迁移加 CHECK。**

不在 008 给既有 `kind` 列加 CHECK（即不选方案 A）的理由：
1. `kind` 列属 002 基线既有列（`TEXT NOT NULL` + `UNIQUE(kind,subject_key)`）。SQLite 追加迁移无法给既有列补 CHECK，唯一途径是整表重建（建新表→拷贝→改名）——这正是最高要求 3 明文禁止的「后置迁移修缮基线」，比缺 CHECK 更差。
2. kind 的全部写入口（端点 #2 受理、#9 导入）都经 review.js 同一受理函数按 KINDS 判定，清单外即 400 invalid_kind / invalid_records——单一实现点已覆盖全部写入，DB 层重复校验反而违反五项之 4（对受理层已保证的不变量重复校验）。
3. 与 007/008 其他 CHECK 不矛盾：那些 CHECK 只随各自迁移**新增**的列走（`review_item.status`、`p_link_state`、`society_relation.kind`、`society.status` 等），CHECK 与列同生；`kind` 是唯一枚举语义落在基线旧列上的场景，权威留在受理层一处，无两处并存、无悬空。

## 4. 495 三条用例的前提建立步骤摘要

前提统一经真实 API 建立（与 §7.1「夹具一律经真实 API」一致），不需要任何预置归属行：
1. `POST /api/review/items {kind:'source_conflict', subjectKey:'<pid>', evidence:[原始 Y 记录、候选来源链接、历史人工结论及各自出处]}` → 返回 open 事项（#2 受理面合法，kind 在八类清单内，无 invalid_kind）。
2. `495 冲突暂停新归属`：用上述 open 事项，对同一 pid 的事项经 `POST #4` 提交归属结论 → 断言 409 conflict_paused、旧结论未被静默覆盖。
3. `495 原始证据可回查`：对该 source_conflict 事项断言 evidence 数组含原始 Y/候选链接/历史结论出处（争议 P 关联不作已确认来源的展示断言归 486 判定面）。
4. `495 无冲突不受累`：另取无 open source_conflict 事项的 pid，`POST #4` 正常结论应用 → 断言不受全局停止。

## 5. 旧候选删除记录

- 删除 `artifacts/B03/candidates/m04-plan.0b8bbceb.1.md`（16762 B）与 `m04-plan.0b8bbceb.2.md`（14612 B），`rm` 于本轮执行；删除后 candidates 目录中 m04-plan 系仅剩 `c60e265e` 两卷（`ls` 复核）。候选层恒为一份逻辑候选。

## 6. 未改动的非阻断项清单（一审 N-01…N-10）

N-01 未改｜N-02 未改｜N-03 未改｜N-04 未改｜N-05 未改｜N-06 未改｜N-07 未改｜N-08 未改｜N-09 未改｜N-10 未改。全部维持一审登记口径，本轮不顺手修。

本轮唯一触及的非 B-01 文字：卷 1 §2.1 冲突状态段的交叉引用「（§3.3）」改「（§3.2）」——该行本就因 B-01 第 1 点重写，原引用指向 §3.3（跨域调用点）系笔误，冲突暂停唯一状态机行在 §3.2；属重写该行的直接连带，非独立改动。

## 7. `[选择]` S1 改动单列（派单 §3.3 要求）

| 项 | 内容 |
|---|---|
| 改动 | S1 取值由七类改为八类：新增 `source_conflict`；`society_tag_conflict`、`source_link` 取值不变、正文接线补齐 |
| 理由 | seq 495（G-CAND-516）原文「出现实质性互相矛盾证据时暂停据此作出新归属决定并转入人工冲突核查」——冲突事项必须由受理面可建（一审 B-01 第 2 点原件依据）；七类清单无法承载该用例。增量收敛为「枚举里已有的悬空值接线＋唯一缺口补一类」，未新增清单外概念 |
| 替代方案 | ①方案 A（迁移 CHECK）：因 002 基线旧列需整表重建，构成后置迁移修缮基线，弃（§3）；②把 495 冲突改由 `work_owner_pending` 等既有类承载：混淆「待核集合」（475/478）与「冲突暂停」（495）两种判定语义，478 的集合边界断言将被污染，弃；③每场景独立表：写入口倍增，违反单一实现（S1 原替代方案），弃 |

## 8. 五项自证（第 1 项见对账表，2—5 各一句）

2. **模块化**：满足处＝kind 权威仍在 `review.js`（受理语义层），不因本轮下沉或上浮到 HTTP/DB；最易违反处＝为「权威」另立第二处表示；挡住的设计＝§2.2 明文单一权威＋写入口单一受理函数，无对齐常量、无对齐用例。
3. **禁止补丁套补丁**：满足处＝修法是收敛清单与删去不成立的声明，不是加旁路；最易违反处＝给 002 旧列整表重建补 CHECK（后置修缮基线）；挡住的设计＝§3 理由 1 明文排除方案 A。
4. **禁止给不存在的东西加判定、校验**：满足处＝八类清单恰为受理面实际需要全集，多一类即违反（§6 63 负向断言、S1 理由）；最易违反处＝为「以后可能的冲突类型」预留枚举；挡住的设计＝S1 每类逐项标注需要的 seq，无 seq 支撑的类型进不了清单。
5. **必须留下良好的修改空间**：满足处＝kind 清单只存在一份（S1），新增一类＝S1 一行＋受理函数一值；最易违反处＝枚举在 S1、正文、断言三处漂移（即 B-01 本身）；挡住的设计＝S1 取值内嵌逐类 seq 映射，§3.2/§6 均回指 S1，单一表示。

## 9. 校验与回归

- `npm test`（既有全量）→ `ℹ tests 276 / ℹ pass 276 / ℹ fail 0`，零回归（本轮未动 `src/`、`tests/`）。
- 三支校验器末行原文：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条）`
  - `node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`

---
做了什么：只改一审阻断 B-01 及其直接连带，出唯一新候选 `m04-plan.c60e265e.1.md`/`.2.md`（S1 七类→八类并逐类标注 seq、§2.2 改方案 B 单一权威、§3.2/§4 #2/§6 495 写明 open source_conflict 经真实 API 可构造、§6 63 锚点改指 `cross_source_suspect` 子集、496/498 接线 society_tag_conflict/source_link、§2.1 交叉引用笔误连带修正），删除旧候选两卷，实算拼接 sha8=c60e265e 与文件名一致，报告落盘本文件。
测试：`npm test` → 通过 276，失败 0；`node tools/verify-batch-plan.mjs` → PASS V1–V7；`node tools/verify-schedule.mjs` → PASS SCHEDULE（55 项 / 1120 条）；`node tools/verify-batch-table.mjs B03` → PASS BATCH-TABLE B03。
截图：无，方案轮。
没验证到的：未跑 `npm run test:e2e`/Playwright 与 verify-readers（方案轮无施工产物，e2e 属施工/验收轮证据；verify-readers 按批次 gate 口径不进本轮）；未核新候选相对一审 N-01…N-10 的改善（本轮明确不动它们，留一审复核对原件时统判）；495 前提建立步骤是方案层路径，其可执行性待施工轮用例实证。
