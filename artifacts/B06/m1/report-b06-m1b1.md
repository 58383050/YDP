# B06 M1b1 交付报告（seq 720—723）
- 口径：只做 720—723；逐句原文 `artifacts/B06/m1/seq-original.txt`；seq→用例见 `rows-b06-all.csv`（708—719 未改动）。
- 720 [选择]：原件“1700+770”读作宽≥1700 且高≥770（两项同时满足）；替代“任一/面积”会放行缩略图，未采用。
## 红 → 绿（命令＋实际输出；全文 `red-b1.txt`、`full-b1.txt`）
- 720 红：`node --test --test-timeout=60000 "tests/unit/download/720-*.test.js"` → `ERR_MODULE_NOT_FOUND`(size-admission.js) fail 1 EXIT=1；绿：同命令 pass 3 fail 0 EXIT=0。
- 721 红：同命令 721 文件 → `true !== false`（未登记本地文件被当作未下载）fail 1 EXIT=1；绿：pass 2 fail 0 EXIT=0。
- 722 负向规则（无施工）：首跑 pass 2 fail 0 EXIT=0；禁止面=无自动检测/重下/修复/替换，红态同 721（未登记本地文件曾建任务）。
- 723 红：同命令 → pass 1 fail 1（第二次请求 created=true）EXIT=1；绿：单测 pass 2 ＋ 集成 pass 1 EXIT=0。
## gate
| 项 | 实际输出 |
|---|---|
| 定向 | `tests 24 / pass 24 / fail 0`，EXIT=0 |
| 全量 | `tests 1498 / pass 1497 / fail 0 / skip 1`，EXIT=0（1475 基线＋本单 10＋并行 misc-search 用例） |
| 体积 | 代码后缀 >20000 B：`CODE_COUNT=0`；`src/server/{pinyin-table,tag-cn}.json` 为并行新增数据文件（非代码后缀、非本单） |
| 校验器 | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS ZERO-READER keys=1267` |
| 快照 | `SNAPSHOT modules=274 seq=50/30 missing=2 state=0`；写 `contract-b1.json`（保 M1A `contract.json`，证据只增不改；missing 124/125 非本单） |
## 五项自证
1. 功能完整：720 `size-admission.js:7`＋`service.js:74`；721 `service.js:44/55/58`；722 `service.js:44`（只判非空、不验内容）；723 `repository.js:38`＋`service.js:97`＋`routes.js:11`；10 条用例全绿。
2. 模块化：尺寸准入单文件唯一输出=准入裁决；依赖注入 `service.js:36/74/127`；无 extends、无新增模块级可变状态；单文件 ≤20000 B。
3. 禁止补丁套补丁：尺寸 `size-admission.js:7`、完整文件 `service.js:44`、有效任务 `repository.js:38` 各一条权威实现；无覆写/旁路/兼容层。
4. 禁止给不存在加判定：`verifyOriginal`（`service.js:74`）与 `findActive`（`service.js:97`）均有生产调用方；无未调用公开面、无不可达分支。
5. 修改空间：“完整=非空文件”只在 `service.js:44`；“有效任务状态”复用 `repository.js:4` 的 `ACTIVE`（`abortForArtist`/`findActive` 同源），未另立副本。
B06_M1B1: DONE 4 IMPL 4 DEP 0 UNIMPL 0
