# B06 M1c3（1030/1031/1066/1070）
判据＝项目最高要求五项（原文见 `AGENTS.md`「最高要求」）；证据均在 `artifacts/B06/m1/`（合成红态 `red-c3.txt`）。
| seq | 红态（命令＋输出） | 绿态（命令＋输出） | 实现位置 / 用例 |
|---|---|---|---|
| 1030 | `red-c3-1030.txt` ERR_MODULE_NOT_FOUND naming.js，fail 1 | `green-c3-1030.txt` pass 1 / fail 0 | `src/server/download/naming.js:12`；`src/server/download/admission.js:23` / `tests/unit/download/1030-site-naming.test.js` |
| 1031 | `red-c3-1031.txt` 首跑即绿 pass 1 / fail 0（反例：无 pause/cancel/stop 路由与服务入口） | `green-c3-1031.txt` pass 1 / fail 0 | `src/server/download/runner.js:27`；`src/server/download/repository.js:45`；`src/server/download/service.js:109` / `tests/unit/download/1031-infinite-retry-no-pause.test.js` |
| 1066 | `red-c3-1066.txt` ERR_MODULE_NOT_FOUND source-selection.js，fail 1 | `green-c3-1066.txt` pass 4 / fail 0 | `src/server/download/source-selection.js:33`；`service.js:113`；`transfer.js:17`；`repository.js:28`；`src/server/db/migrations/024_download_task_version.sql:2` / `tests/unit/download/1066-static-version-selection.test.js` |
| 1070 | `red-c3-1070.txt` 首跑即绿 pass 1 / fail 0（反例：路由仅 3 条、无 pause/cancel） | `green-c3-1070.txt` pass 1 / fail 0 | `src/server/download/repository.js:98`；`src/server/download/runner.js:53`；`src/server/download/routes.js:4` / `tests/unit/download/1070-unfinished-resume.test.js` |
**1030 三站核实**（冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`）：
- P：原件只定义源 URL 的 PID/页（L6368—L6369），本地名「原件未定义」→ [选择] `<pid> p<n> <画师>.<ext>`；替代＝省页段会在多页作品相撞。
- Y：原件下载名＝`hostname id tags`（L2357、L8188、L8401），本地名「原件未定义」→ [选择] `<id> <画师>.<ext>`；站内 id 规则，不把 tags 当画师名。
- D：原件 `fileDownloadName`＝`domain_id_WxH`（L6355—L6356）＋domain 配置（L5779—L5782），本地名「原件未定义」→ [选择] `D_<id> <画师>.<ext>`，与库样本 `tests/unit/library/naming.test.js:75` 的 D_ 前缀一致。
- 1066 原件依据：`jpegUrl/jpegWidth/jpegHeight/jpegFileSize`（L6310—L6347）＋sample 尺寸/体积（L6322—L6338）＋`file_ext` 优先（L6319—L6320）；[选择] 流式总超时 10 分钟（30 秒必然永久失败、无上限会挂死；替代＝按 Content-Length 动态算，站点不保证该头）。
**gate**
- 定向 `node --test --test-timeout=60000 "tests/unit/download/**/*.test.js" "tests/integration/download/**/*.test.js"` → tests 53 / pass 53 / fail 0；全量 `node --test --test-timeout=60000` → tests 1532 / pass 1531 / fail 0 / skip 1（`green-c3-targeted.txt`、`full-c3.txt`）
- 体积（代码后缀 >20000 B）→ CODE_COUNT=0（`size-c3.txt`）；`verify-batch-plan` PASS V1–V7；`verify-schedule` PASS SCHEDULE（55 项 / 1120 条 / 后发 19）；`verify-readers` PASS ZERO-READER keys=1284（`validators-c3.txt`）
- 归属快照 `node tools/export-contract.mjs --out artifacts/B06/m1/contract-c3.json` → modules=277 seq=70/30 missing=2（既有 124/125）
**五项自证**：1 功能完整＝上表四 seq 的 red/green 实跑；2—5 逐条附 `文件:行`：
- 1 功能完整：四 seq 均有 `<seq>-<语义>.test.js` 与 red/green 实跑证据（上表、`red-c3.txt`）。
- 2 模块化：版本选择是独立纯函数 `source-selection.js:33`，仅经 `service.js:13` 导入，无新增 `extends`，新增状态落任务行字段 `024_download_task_version.sql:2`，无模块级可变状态。
- 3 禁止补丁套补丁：阈值/选择只有 `source-selection.js:4/33` 一处权威实现；`service.js:113` 与 `transfer.js:17` 只消费结果。
- 4 未加不存在判定：无候选时 `service.js:113` 沿用请求 URL（既有无候选路径）；`selectDownloadVersion` 只读站点候选集，无未来回退分支。
- 5 修改空间：新增 1 个 49 行纯函数模块＋3 处窄改（`transfer.js:17`、`repository.js:28`、`service.js:113`）＋1 条迁移（`024_download_task_version.sql:2`）；阈值/选择单一表示。
B06_M1C3: DONE 4 IMPL 4 DEP 0 UNIMPL 0
