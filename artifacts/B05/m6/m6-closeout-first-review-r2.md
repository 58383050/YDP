# B05 M6 批次收口登记 · 一审 r2（增量复核）

> 审期：2026-11-23　席位：一审（同一任务续会话）　写入范围：仅本文件。
> 判据 = 项目最高要求之①功能完整 ＋ ②模块化四子条（2026-11-23 放宽裁定：本轮只看功能＋模块化，记录层散文微瑕挂账不阻断，仅本次有效）；3—5 挂账不阻断。
> 范围：只复核 r1 三条缺陷（F-01／F-02／F-03）的整改与登记同步（§0 SEQ=85,653,669）；不扩审其余 150 行，不复判 M1—M5。

## §0 审核对象与指纹（SHA-256 实测）

| 对象 | 字节 | SHA-256 |
|---|---|---|
| `artifacts/B05/m6-stage1-closeout.md` | 5078 | `B56CFB0E66CACDCEDAC345B707D54420799B619C924E3CAB230310E6115190C5` |
| `artifacts/B05/fill.json` | 99968 | `559AC0F8BEB9B4CE23452D735F279919ECF52EF024868E8F22A5B95698518100` |
| `artifacts/B05/rule-table.md` | 175655 | `431D9E7E68A8AEDEAE1EC0594477489781A0462D8CDA6A7A0274B9455EACB938` |
| `artifacts/B05/m6/rows-m6-sweep.csv`（未改，sweep 原记录） | 14396 | `2833F7BD5163141E2E8924C9CFF85B3398736825275D4AAE65B7F288FF1EE03E` |

零代码变更核对：`src/**`、`tests/**` 无 2026-11-23 16:10 之后的写入（`Get-ChildItem src,tests -Recurse | ? LastWriteTime -gt '16:10'` 为空），与「整改属记录层」一致。

## §1 E01—E04 逐条实测

### E01 三条缺陷按 §1 闭合 —— **闭合**

fill.json 实读（逐行全文已核）：

| seq | 整改后 status / depends | 关键证据 | 复核结果 |
|---|---|---|---|
| 85（G-CAND-91） | `已实现`／无 depends | ev 引 `src/web/waterfall/PreviewDialog.vue:173`＋`tests/unit/web/hotkeys.test.js:39` | ✔ 两锚点亲开：:173 为 `resolveKey('preview', event).action`；:39 用例含 :48—:50 三条 `preview.*` 断言。`node --test tests/unit/web/hotkeys.test.js` = 5 pass / 0 fail。r1 F-03 闭合 |
| 653（GM-071） | `未实现`／`["@B12"]` | ev 明写「切换筛选模式后回到顶部」无独立 scrollY 断言 | ✔ 不再以「已实现」冒充义务；缺口与 r1 F-01 一致，去向 @B12 |
| 669（GM-224） | `未实现`／`["@B12"]` | ev 明写「勾选集合未逐字段断言」 | ✔ 不再以「已实现」冒充义务；缺口与 r1 F-02 一致，去向 @B12 |

改动完备性：`D:/tmp/fill-m6-remediate.cjs` 实读，只写 `j.rows['85'|'653'|'669']` 三行（85 删 depends、653/669 改 status＋depends＋ev），无其他行写入；与 `fill.json` 现文一致。

### E02 登记计数与 fill 实际重算 —— **一致（一处概括性枚举见 O-02）**

本席自行重算（不经校验器）：

```text
KEYS 153
COUNTS {"已实现":111,"待依赖":28,"未实现":11,"不涉及":3}
DEAD_POINTERS []            # depends 数组中 @B05/M* 命中 0
未实现 11 行均带 depends：652/655/673/1034→@B06；653/654/657/662/669/670/671→@B12
```

与登记 §1 ③、§2 的「111／28／11／3」逐值相符；§1 ③ 的「11 未实现行全部跨批」逐行相符；「失效指针 `@B05/Mx` 清零（depends 字段 0 命中）」实测成立。

`rule-table.md` 现文三行状态已同步：序号 26／seq 85 = `已实现`，序号 67／seq 653 = `未实现`，序号 83／seq 669 = `未实现`。

CSV↔fill 差异现为且仅为 2 行（653、669），属本单 §1 明列的整改；`rows-m6-sweep.csv`／`report-m6-sweep.md` 保留 sweep 当时的判定（证据只增不改），登记 §2 已用「＋一审 r1 整改 3 行」写明更正来源。

### E03 三个生成/校验器复跑 —— **全部 PASS**

```text
node tools/verify-batch-table.mjs B05
PASS T6 fill 键集合 — 153 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 111 / 待依赖 28 / 不涉及 3 / 未实现 11
PASS BATCH-TABLE B05

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
```

`export-batch-table.mjs` 属写产物工具（写 `artifacts/B05/rule-table.md`）。为守「其余目录只读」，本席在临时目录镜像三份输入（`ledger/BATCH_PLAN.json`、`ledger/rules.jsonl`、`artifacts/B05/fill.json`）后对该工具原文件复跑：

```text
B05：153 条，已判定 153，未判定 0 → artifacts/B05/rule-table.md
临时产出 SHA-256 = 431D9E7E68A8AEDEAE1EC0594477489781A0462D8CDA6A7A0274B9455EACB938
仓库现文  SHA-256 = 431D9E7E68A8AEDEAE1EC0594477489781A0462D8CDA6A7A0274B9455EACB938
IDENTICAL=True
```

仓库 `rule-table.md` mtime 仍为 17:51:03（未被本席覆盖）；产出与仓库现文逐字节一致，证明「153 条／未判定 0」为当前 fill 的真实导出结果。

### E04 不扩审 —— **守住**

本轮只核 85／653／669 三行与登记 §1／§2／§5 的同步；其余 150 行按其 r1 已判内容不作复判。

## §2 缺陷

无。r1 三条阻断项均按 §1 指定方式闭合，未发现新缺陷。

## §3 观察项（非阻断，沿 r1 挂账或本轮记录层提示）

- **O-01（沿用 r1）** 登记 §0 的 M2 行仍写「终局审核＝二审 r13 §2 逐行实跑」，而 `m2-second-review-r13.md` 首行/末行为 `SECOND_REVIEW_FULL: FAIL/2`。M2 系依第一段三项收口（`m2-stage1-closeout.md` §1 有明述）。建议后续在列内标注 FAIL 状态，不阻断本次判定（不在本单整改范围）。
- **O-02（沿用 r1）** 登记 §1 ③「28 待依赖行 depends 指向 `@B06`／`@B08`」为概括枚举，实际分布：`@B06` 15、`@B06+@B08` 2、`@B08` 3、`@B12` 2、`@B02` 1，另有 5 行（695/699/704/705/706）`depends` 字段为空、依赖点写在 ev（「→ @B06（依赖点：…）」）。「各行写明依赖点」实质成立；建议下次改动时把枚举改成「见各行 depends／ev」。
- **O-03（本轮新增，记录层）** 登记 §3 仍按 sweep 原文写「643—1073 间 20 行均属已落地未记账」，其中 653／669 已被本单改判未实现；§2 已写明更正，§3 未回写。因 sweep CSV／report 属证据文件（只增不改），此处保持历史叙事可接受；若要求登记内部完全自洽，可在 §3 末加一行「其中 653/669 经一审 r1 改判，见 §2」。
- **O-04（本轮新增，可溯源性）** `fill-m6-remediate.cjs` 落在 `D:/tmp`，仓库内仅能从 fill.json 反推改动；fill.json 本身即证据，且脚本已在本报告 §1 转录核对，不阻断。若后续需要复现，可把该脚本副本登记到 `artifacts/B05/m6/`（只增不改）。

## §4 结论

①功能完整：85 补证后可运行（锚点＋用例实跑），653／669 不再冒充已实现且有 @B12 归属；②模块化：本轮零代码变更，无新增结构面；②的机检（153 条 0 未判定、体积此前 count=0）未受影响。放宽裁定下的记录层微瑕已挂 O-01—O-04，不阻断。三条整改闭合，本轮通过。

M6_CLOSEOUT_FIRST_REVIEW_R2: PASS/0
