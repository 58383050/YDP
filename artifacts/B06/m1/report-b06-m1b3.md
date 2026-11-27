# B06 M1b3 交付报告（728—731）
- 口径：只做 728—731；逐句原文 `artifacts/B06/m1/seq-original.txt`，seq→用例见 `rows-b06-all.csv`；红/绿实跑全文 `red-b3.txt`。
## 红→绿（命令＋实际输出）
- 728：`node --test --test-timeout=60000 tests/unit/download/728-queue-dedupe.test.js` → 实现前 `tests 2 / pass 1 / fail 1 EXIT=1`（同内容键的另一作品页仍建任务）；实现后 `tests 2 / pass 2 / fail 0 EXIT=0`。实现＝`repository.js:12/23` 存内容键＋`023_download_task_content_key.sql:2` 加列＋`repository.js:40-47` 谓词加同内容键分支。
- 729：同型命令 `729-restart-keeps-success.test.js` → 实现前即 `tests 1 / pass 1 / fail 0 EXIT=0`（既有启动恢复已满足；断言成功文件保留、completed 不重置、仅未完成任务重跑）。
- 730：同型命令 `730-restart-from-scratch.test.js` → 实现前即 `pass 1 / fail 0 EXIT=0`（重试整份覆盖 1 B 残留；已成功不再取件）。
- 731：同型命令 `731-wait-network-recovery.test.js` → 实现前即 `pass 1 / fail 0 EXIT=0`（断网 20 tick 不空转、任务留队、恢复后一次重取即完成）。
## gate
| 项 | 实际输出 |
|---|---|
| 定向 | `tests 35 / pass 35 / fail 0`，EXIT=0（`green-b3.txt`） |
| 全量 | `tests 1514 / pass 1513 / fail 0 / skip 1`，EXIT=0（`full-b3.txt`） |
| 体积 | 代码后缀 >20000 B：`CODE_COUNT=0` |
| 校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS ZERO-READER keys=1270` |
| 快照 | `SNAPSHOT modules=275 seq=58/30 missing=2 state=0`，写 `contract-b3.json`（missing 124/125 非本单） |
## 五项自证
1. 功能完整：728 `repository.js:40`、729 `runner.js:52`、730 `runner.js:28`+`writer.js:14`、731 `runner.js:36`；4 用例全绿，4 seq 均有可运行证据。
2. 模块化：去重谓词唯一于 `repository.js:40`（服务只经导出面 `service.js:111` 调用）；同图身份复用 726 的内容键，未另立标识；无 `extends`、无新增模块级可变状态（快照 `state=0`）；全部代码文件 ≤20000 B。
3. 禁止补丁套补丁：728 只扩既有 `findActive` 谓词与建任务列（`repository.js:12/40`），无第二去重路径、无覆写/旁路/兼容层；729—731 产品代码零改动，仅用例取证。
4. 禁止给不存在的东西加判定：`contentKey` 由既有 `service.js:15` 规整、`admission.js:29` 透传，被 `findActive` 实际消费；`repository.js:47` 的 `? IS NOT NULL` 覆盖未给键的既有调用，无未调用公开面、不可达分支或预留回退。
5. 修改空间：同图身份扩展只改 `repository.js:40` 一处；`content_key` 仅落任务行一列（请求身份），不与 `local_file.content_key`（落盘字节身份）互相推导。
B06_M1B3: DONE 4 IMPL 4 DEP 0 UNIMPL 0
