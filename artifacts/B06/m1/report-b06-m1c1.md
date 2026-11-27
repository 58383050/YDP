# B06 M1C1 施工报告（732—735）

## 红→绿
- 732：首跑即绿 `pass 1 / fail 0 / EXIT=0`（既有 pump 后台取件＋panel 读面）；反例断言＝取件未结束时 request 已返回且面板即见 running。
- 733：首跑即绿 `pass 1 / fail 0`；反例断言＝running+failed 同屏、完成文件仍在盘、重启 panel.history=0 而 management history 仍含成功项。
- 734：首跑即绿 `pass 2 / fail 0`；反例断言＝新图入队后 nextPending 仍为最旧 id、完成序 A→B→C→D、失败 40+ 次仍留队且复用同一任务行。
- 735：首跑即绿 `pass 2 / fail 0`；反例断言＝已有完整文件时不建任务、不调取件、字节不变、目录快照不变、目标路径无副本。
- 首跑原始输出与退出码：`artifacts/B06/m1/red-c1.txt`（tests 6 / pass 6 / fail 0 / EXIT=0）。本单零 `src` 改动：四条义务在 708—731 已落地，本轮以用例取证。

## gate
- 定向：展开 `tests/unit/download`＋`tests/integration/download` 全部 `.test.js` → tests 41 / pass 41 / fail 0 / EXIT=0。
- 全量：`node --test --test-timeout=60000` → tests 1520 / pass 1519 / fail 0 / skip 1 / EXIT=0。
- 体积：代码后缀 >20000 B → `CODE_COUNT=0`（`src/tests` 仅 2 个既有 JSON 数据表超限，非代码后缀）。
- 校验器：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS ZERO-READER keys=1270`。
- 归属快照：`node tools/export-contract.mjs --out artifacts/B06/m1/contract-c1.json` → modules=275 seq=62/30 missing=2（124/125 既有不涉及）。

## 五项自证
- 1 功能完整：四 seq 均有 `<seq>-<语义>.test.js` 与首跑/复跑证据；`artifacts/B06/m1/rows-b06-all.csv` 732—735 已填 `已实现`。
- 2 模块化：只新增 4 个用例文件、零 `src` 改动；无新增 `extends`、无模块级可变状态（`src/server/download/service.js:35` 为装配工厂，状态只在闭包内）；单文件均 <20 KB。
- 3 禁止补丁套补丁：未新增实现、覆写或旁路；四条义务各指向既有唯一实现（`src/server/download/admission.js:19`、`src/server/download/panel.js:19`、`src/server/download/repository.js:37`、`src/server/download/service.js:72`）。
- 4 禁止不存在判定：未新增公开面或校验；用例只调用既有导出 `service.request/panel/history`，并对负向路径断言（transfers=0、目标路径不存在）。
- 5 修改空间：一 seq 一用例文件、单一事实；后续改动仅需改被测模块与对应用例，`src` 无重复表示。

B06_M1C1: DONE 4 IMPL 4 DEP 0 UNIMPL 0
