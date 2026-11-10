# B02 整改报告 r3（记录层引用错配）

- 时点：2026-11-09。整改对象：`artifacts/B02/code-first-review-r3.md` 两项阻断（seq 1091 批次标注歧义、seq 603 GM 编号错配）。
- 判据＝项目最高要求五项（原文照抄见整改单头部）；§5 逐条表态。
- 本轮零改动面：`src/`、`tests/`、`ledger/`、勾选表、冻结件、任何 status/depends/三列目标批均未动；实改仅 fill.json 两行 ev 文本＋code-fix-report-r2.md 两行表格文本＋rule-table.md 脚本重生成。

## §0 改动前后四件载体哈希与字节

| 载体 | 改前 SHA256（前16） | 改前 bytes | 改后 SHA256（前16） | 改后 bytes |
|---|---|---|---|---|
| `artifacts/B02/fill.json` | 74430edd7516b80e | 139003 | 37979ea26be2f526 | 139117 |
| `artifacts/B02/rule-table.md` | f89bf823d07904a0 | 176960 | 54f2ddde2b74eb83 | 177074 |
| `artifacts/B02/plan-errata-r1.md` | 08b0a9fae0281b44 | 10067 | 08b0a9fae0281b44（未改，见 §2.3） | 10067 |
| `artifacts/B02/code-fix-report-r2.md` | 4a4798fdcdb3a6b0 | 8224 | d40e961134886390 | 8364 |

冻结件核验：三卷拼接哈希改后复算仍为 **`b5069e95`**。

## §1 阻断 1：seq 1091 批次标注歧义

- 事实核验：`grep -n "^610,\|^611," ledger/BATCH_PLAN.csv` → `610,GM-310,GM_F03.json,B02` / `611,GM-311,GM_F03.json,B02`（BATCH_PLAN.csv:611/612）——610/611 归属批 B02，B05 仅为最终验收证据所在批。
- **原句**（fill.json rows["1091"].ev，r2 登记段）：`…标签维消费另见 seq 610/611 B05）…`
- **新句**：`…标签维消费另见 seq 610/611（B02 同批，未实现；其最终验收证据所在批为 B05 的 seq 4/6））…`
- 归属批与验收批不依赖上下文即可分清；status / 三列目标（B10 设置入口）未动。
- 同类一并改：`code-fix-report-r2.md` §2 表 1091 行同款「seq 610/611（B05）」→「seq 610/611（B02 同批，未实现；其最终验收证据所在批为 B05 的 seq 4/6）」。

## §2 阻断 2：seq 603 GM 编号错配

事实核验：`GM_F03.json` 1-based index 2 = GM-060（= seq 595，fill rows["595"].id 实测 `GM-060`）；index 10 = GM-208（= seq 603 本条，fill rows["603"].id 实测 `GM-208`）。

### 2.1 fill.json rows["603"].ev

- **原句**：`…依赖点原文条款＝seq 608 GM-296（确认删除才置失效）、seq 595 GM-208 对象分工（全部来源永久不可达时卡片与本地原图供给）。…`
- **新句**：`…依赖点原文条款＝seq 608 GM-296（确认删除才置失效）、seq 595（GM-060）换源判定与 GM-208（本条）对象分工（全部来源永久不可达时卡片与本地原图供给）。…`

### 2.2 code-fix-report-r2.md §2 表 603 行

- **原句**：`608 GM-296 / 595 GM-208 对象分工`
- **新句**：`608 GM-296（确认删除才置失效）/ 595 GM-060（换源判定；GM-208 为本条 603）对象分工`

### 2.3 plan-errata-r1.md 第 10 项——实测不存在该错配，未改

一审将「plan-errata-r1.md 第 10 项」列为三处之一，穷尽扫描（§3）实测该文件 5 处「595」命中（:15/#2、:17/#4、:28/#8、:29/—、:47/#10）与全文「GM-208」命中均为 **0**——#10 行原文为「availability 消费面（595/608 正向触发）…跨批引用三列：源 seq 595/598/608…」，无 GM 编号相邻句。不凭空改正不存在之句；若一审另有所指（如要求 #10 行补 GM 编号），请复核时点名，按实存文本补改。

## §3 穷尽扫描（命令＋命中）

扫描范围：fill.json（含全部 75 行 loc+ev）、plan-errata-r1.md、code-fix-report-r1.md、code-fix-report-r2.md、construction-report.md。

1. 「seq 595 与 GM 号相邻」：
   ```bash
   grep -c "595 GM-208\|595（GM-208\|seq 595 GM" <五文件>
   # 改前命中：fill.json 1（seq 603 ev）、code-fix-report-r2.md 1（§2 表 603 行），其余 0
   # 改后命中：五文件全部 0
   ```
   全量相邻句核对（`/seq 595[^。；|]{0,30}|595[（(]GM[^）)]{0,12}/g`）改前共 8 处命中：seq 595 自身 3 处（choice/textSha256/三列登记，无 GM 错配）、seq 598 行 2 处（「承接 seq 595 ev」「seq 595（永久失效换源＋不删本地原图）」，语义正确）、seq 603 行 3 处（方案期原句 2 处无 GM 号；r2 登记段 1 处错配＝本轮已改）。
2. 「GM-208 全文出现」：`grep -n "GM-208"` 改前命中仅 fill.json seq 603（自身 id 与 r2 登记段）与 code-fix-report-r2.md §2 603 行——与本条无关的 GM-208 引用为 0，无其他错配。
3. 「610/611 与批次号相邻」（`/610[^0-9]…|611[^0-9]…/g` 限同行含批次号）：改前命中 4 处——fill seq 611 三列登记「目标 seq 4（…，B05）、6（…，B05）｜最终验收证据所在批 B05」（目标列语义即验收批，核对无误不改）、fill seq 1091「610/611 B05」（阻断 1 本体，已改）、code-fix-report-r2 §2 表 1091 行（同类，已改）、construction-report.md:273「604/609/610/611/613→B05 seq 6/4，触发面 B04」（箭头句式指目标 seq 落点＝B05 的 seq 6/4，与 fill 三列一致，非归属批写法，核对无误不改）。
   ```bash
   grep -n "610/611 B05\|610/611（B05）" artifacts/B02/fill.json artifacts/B02/code-fix-report-r2.md
   # 改后：无命中（clean）
   ```
4. code-fix-report-r1.md 与 construction-report.md 全文「595 GM / 610/611 裸 B05」改后均为 0 命中。

## §4 机检末行原样

```
node tools/export-batch-table.mjs B02
→ B02：75 条，已判定 75，未判定 0 → artifacts/B02/rule-table.md

node tools/verify-batch-table.mjs B02
→ PASS BATCH-TABLE B02

node tools/verify-schedule.mjs
→ PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-plan.mjs
→ PASS V1–V7

node tools/verify-readers.mjs
→ PASS ZERO-READER keys=531
```

## §5 五项自证

1. **功能完整**：纯记录层引用修正，75 行覆盖、全部 status/depends/三列目标不变；编号归属修正后引用链可回查性提升。
2. **模块化**：不涉依赖；批次标注歧义消除后「归属批 vs 验收批」职责更清晰。
3. **禁止补丁套补丁**：改的是错误引用本身（GM-060/GM-208 归属、批次标注），同一事实仍只在各载体一处表示；rule-table 仅经脚本重生成（`export-batch-table.mjs`），无手改。
4. **禁止给不存在的东西加判定、校验**：plan-errata #10 实测无错配处未做任何改动（不造改动）；未新增任何文本断言之外的校验。
5. **必须留下良好的修改空间**：改动四处均为单点文本替换；穷尽扫描命令与命中数留档（§3），后续同类核对可直接复用。

## §6 未决

1. 本轮仍属内容层变更，待一审同会话复核。
2. plan-errata-r1.md 第 10 项一审所指错配实测不存在（§2.3）——请复核时确认是否另有所指。
