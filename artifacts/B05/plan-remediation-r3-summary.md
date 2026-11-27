整改 r3 完成，只改了方案文档，闭环 `B05P-E11`。

**改动（5 处局部 `Edit`，第 6 处条件未成立）**
- `§2.4` 表增 `src/server/identity/binding.js`（B03）一行：`denyCandidate` 建档后调既有写者 `repo.setSelection(artistId, true)`，基线字面 = `binding.js:188` 真实签名（已实核）。
- `§7:368→369` 640 行换为一审 r3 diff 新文本（两条生产建档入口各一断言），补第二用例 `T/I/binding.test.js::'640 否认后独立建档默认勾选'`。
- `§0` 13 处→14 处；`§2.4`「不改」行补回「仅 `binding.js` 一行调用增量」；`§4:200→201` 640 行改两条入口、只读引用既有写者。
- `§10.4/§11` 实扫无「不改 identity」绝对表述 → 不改，已记入报告。

**采用 A 而非 B**：640 义务段是「首次收录新画师」事件，`denyCandidate` 建档分支是真实收录且生产可达（`routes.js:34-39`），B 靠改措辞排除等于缩水义务；A 只是第二次调用同一写者 `identity/repository.js#setSelection`（`repository.js:228`），无新写者/表/判定，不构成第二实现。

**四条自查（实跑，原样入报告）**
- ① §7 `153 / uniq 153 / DUP 0 / MISSING 0 / EXTRA 0 / SHORT_ROWS 0`
- ② `UNION 153 SUM_EXPAND 153 / OVERLAP 0`
- ③ `COUNT=355 BYTES=23570 SHA=de68bdd9…a36b60fe`（候选未动，方案期零代码）
- ④ 三条旧模式全 0 命中（`MATCH_COUNT=0`）

**改后 `construction-plan.md`**：`126613 B` / SHA-256 `1e3f31c89ff06254ada9d33b8f0f5db8ad48fd93a7fec73f49e4cc2a8ef97c64` / `wc -l 713`（净 +1 行 / +634 B）。

**报告**：`artifacts/B05/plan-remediation-r3.md`（13166 B / 122 行，I1 清单、E11 闭环、四条输出、五项表态、末行 `FIX: 1/1`）。未碰 `src/`、`tests/`、账目、CSV、`SCHEDULE.md`；未读禁读目录；锚点与派单/一审 r3 全一致，无冲突需停下改判。