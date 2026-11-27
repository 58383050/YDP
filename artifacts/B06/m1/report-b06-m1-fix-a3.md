# B06 M1 fix-A3（E4／E5／E6）
判据 = 项目最高要求（五项原文见 `AGENTS.md`「最高要求」）；证据均在 `artifacts/B06/m1/`。

| 项 | seq | 红（命令＋输出） | 绿（命令＋输出） | 实现位置 / 用例 |
|---|---|---|---|---|
| E4 | 1066 | `fix-a3-red-e4.txt`：9 tests / 3 pass / 6 fail（无流式入口、无块间停滞、无尺寸校验、选版后 `format_mismatch`） | `fix-a3-green-e4.txt`：9/9 pass；定向 67/67 | `platform/http-get.js:103` 流式；`download/writer.js:30` 原子 sink；`download/transfer.js:22`；`download/naming.js:36`；`download/size-admission.js:12` / `tests/unit/download/1066-streaming-transfer.test.js` |
| E5 | 719 | `fix-a3-red-e5.txt`：2 tests / 0 pass / 2 fail（`engine.abortForArtist is not a function`；removal 未接 crawl） | `fix-a3-green-e5.txt`：2/2 pass；下载域 64/64、crawl 域 75/75 | `crawl/engine.js:233`；`library/removal.js:21`；`library/routes.js`；`main.js` 注入 / `tests/integration/download/719-crawl-terminates.test.js` |
| E6 | 736 | `fix-a3-red-e6.txt`：ERR_MODULE_NOT_FOUND（读面无单卡下载态，null 兼表多义） | `fix-a3-green-e6.txt`：2/2 pass | `library/download-state.js:5`；`waterfall/repository.js:116` / `tests/integration/download/736-download-state.test.js` |

**变异反证**（证明用例能杀变异，非首跑即绿）
- E4：临时把流式退回全量取件 ＋ 清掉扩展名对齐 → 3 条转红（`fix-a3-red-e4.txt` 末段）；恢复后 9/9 绿。
- E6：删掉 `cardOf` 的 `downloadState` 赋值 → 「未下载卡不得继承」转红（`fix-a3-red-e6.txt` 末段）；恢复后 2/2 绿。

**跨批改动单列（为什么不能放在本域）**
- `src/server/platform/http-get.js`：仅新增 `httpStream()`；`httpGet` 的 `arrayBuffer()` 路径与语义未改。取件权威只在此处，download 域另写一份即第二实现（第 3 条）。
- `src/server/crawl/engine.js`：仅新增 `abortForArtist()`，只用仓储既有导出（`listTasksByStatus`/`updateTask`/`listRescanByStatus`/`updateRescan`），不新增 crawl 仓储写面——635 负向断言要求仓储不提供排除/跳过类写面；抓取任务状态属 crawl 域，download 域无权改。
- `src/server/waterfall/repository.js`：仅为 E3 在 `matchLocalFile` 单处归一 `D_` 前缀；匹配与命名同源。

**gate**
- 定向 `node --test "tests/unit/download/**/*.test.js" "tests/integration/download/**/*.test.js"` → tests 67 / pass 67 / fail 0（`fix-a3-targeted.txt`）
- 全量 `node --test --test-timeout=60000` → tests 1559 / pass 1558 / fail 0 / skip 1（`fix-a3-full.txt`）
- 体积：代码后缀 >20000 B → `CODE_COUNT=0`（`fix-a3-size.txt`）
- 校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS ZERO-READER keys=1297`（`fix-a3-validators.txt`）
- 归属快照：`contract-fix-a3.json` modules=279 seq=70/30 missing=2（既有 124/125）

**五项自证**
1. 功能完整：E4—E6 每条 seq 均有 `<seq>-<语义>.test.js` 与红→绿实跑证据；1066 五条要求（分块流式／块间停滞／完整性尺寸校验／失败恢复／扩展名对齐）各有独立断言。
2. 模块化：新增 `download-state.js`、`withExtension` 均为纯函数；流式 sink 与全量写共用路径守卫；无新增 `extends`；无模块级可变状态；依赖单向（download→platform、waterfall→library）。
3. 禁止补丁套补丁：取件权威只 `http-get.js` 一处；扩展名对齐只 `withExtension` 一处；`D_` 归一只 `matchLocalFile` 一处；下载态判定只 `download-state.js` 一处。
4. 未加不存在判定：`httpStream` 仅由 `createHttpTransfer` 流式分支调用；`abortForArtist` 仅由 `removal.js` 调用；无不可达回退分支。
5. 修改空间：每项改动集中单文件单一职责；同一事实（身份、扩展名、下载态、终止范围）各只有一处表示。

B06_M1_FIX_A3: DONE 3 / PARTIAL 0
