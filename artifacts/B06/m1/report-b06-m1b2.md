# B06 M1b2 交付报告（724—727）
- 口径：只做 724—727；逐句原文 `artifacts/B06/m1/seq-original.txt`，seq→用例见 `rows-b06-all.csv`。
## 红→绿（命令＋实际输出；全文 `red-b2.txt`）
- 724：`node --test --test-timeout=60000 tests/unit/download/724-single-progress-panel.test.js` → 实现前即 `pass 1 fail 0 EXIT=0`（负向规则，既有单一 panel 已满足）。
- 725：同型命令 `725-auto-retry-only.test.js` → 实现前即 `pass 1 fail 0 EXIT=0`（仅既有自动重试，无人工入口）。
- 726：同型命令 `726-shared-content-status.test.js` → 红 `fail 2 EXIT=1`（缺本地摘要、不同版本被误共享）；实现后 `pass 3 fail 0 EXIT=0`。
- 727：同型命令 `727-no-single-image-ignore.test.js` → 实现前即 `pass 1 fail 0 EXIT=0`（无单图忽略面，既有筛选/DPY 原义保持）。
## gate
| 项 | 实际输出 |
|---|---|
| 定向 | `tests 30 / pass 30 / fail 0`，EXIT=0（`green-b2.txt`） |
| 全量 | `tests 1504 / pass 1503 / fail 0 / skip 1`，EXIT=0（`full-b2.txt`） |
| 体积 | 代码后缀 >20000 B：`COUNT=0` |
| 校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS ZERO-READER keys=1269` |
| 快照 | `SNAPSHOT modules=275 seq=54/30 missing=2 state=0`；写 `contract-b2.json`（missing 124/125 非本单） |
## 五项自证
1. 功能完整：724 `panel.js:18`、725 `runner.js:35`、726 `service.js:70`、727 `filter.js:21/55`；4 条用例全绿，4 个 seq 均有可运行证据。
2. 模块化：摘要算法唯一于 `library/content-key.js:4/8`，仅函数导出；无 `extends`、无新增模块级可变状态（快照 `state=0`）；全部文件 ≤20000 B。
3. 禁止补丁套补丁：内容身份 `content-key.js:4`、共享判定 `service.js:70`、持久登记 `library/repository.js:70` 各一处，无覆写/旁路/兼容层。
4. 禁止给不存在的东西加判定：`contentKey` 由 `admission.js:29` 承接并被 `service.js:113` 实际消费；无未调用公开面、不可达分支或预留回退。
5. 修改空间：跨来源共享只改 `service.js:70` 一处；摘要只改 `content-key.js:4`；本地文件摘要只落 `local_file.content_key` 一列，同一事实不重复表示。
B06_M1B2: DONE 4 IMPL 4 DEP 0 UNIMPL 0
