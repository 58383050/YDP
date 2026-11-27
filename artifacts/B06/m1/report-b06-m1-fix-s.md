# B06 M1 施工 — 整改 S（一审 r15 阻断）

- 依据：`artifacts/B06/review/B06-m1-build-first-r15.md`（PASS 12 / FAIL 2；R14-7 根因 → R14-4 联动反证 → R14-1 四行 721/726/735/736）。
- 状态：施工中。本报告随整改逐节补齐红态/绿态实测输出与账目同步记录。

## 1 根因与整改设计

- r15 根因（R14-7）：本地文件版本归属（`local_file.version_id`）无唯一写入方——下载完成写入方登记版本，扫描入库写入方（`src/server/library/scanner.js`）不登记；读面（`waterfall/repository.js`、`download/service.js`）按 `version_id` 认卡后，扫描路径的同一业务事实被判成另一套结果（基线 `downloaded`/`local_complete` → 当前 `not_downloaded`/重复下载）。
- 整改（根因修复，非症状）：
  1. 版本判定口收敛：`platform/works/versions.js` 增加 `latestForSourcePage`（同一 `latestVersionRows` 判定的来源侧出口）；下载域既有 `latestForPage` 不变。
  2. 站点身份收敛：`library/naming.js` 增加 `sourceSiteOf`/`parseFileIdentity`（`D_` 归一、P 带页、Y/D 单图），读面 `waterfall/repository.js#fileBelongsToCard` 与扫描写入方共用同一出口，删除读面私有的第二套站点判定。
  3. 扫描写入方闭合：`scanner.js` 按文件名解析站点身份查当前版本行写入 `version_id`；已归属行不翻写（首次写入为准，经 `upsertFile` 既有 `COALESCE` 保留），无归属行/新行回填。
  4. 组合根接线：`library/routes.js` 组合根注入 `versionIdOf`，不新增全局状态、不新增 `extends`、不新增模块。

## 2 用例先行（红）

- 用例（仓内，r15 两个红态探针合一 + 三条联动面 + 一条防翻写守护）：`tests/integration/download/710-local-complete-library-scan.test.js`
  - :60 `710 扫描入库无内容键 P 版本：扫描写入方登记版本归属，读面与下载同判`（真实 `scanner.scan()` → 下载入口 → cardsOf/previewFacts/revealTarget 三消费者）；
  - :123 `710/726 扫描入库无键 P 版本 + Y 等键字节：跨站共享已下载状态`（GM-207 前段经扫描写入方）；
  - :176 `710/738 扫描入库文件被外部删除：归属保留，下载态 deleted，预览定位不回退`（GM-317 经扫描写入方）；
  - :225 `710/726 重扫不翻写已归属行：历史版本行不再冒充当前版`（首次写入为准；守护 r9 病灶不复发）。
- 红态命令：`node --test --test-reporter=tap tests/integration/download/710-local-complete-library-scan.test.js`
- 红态实测（实现前，:60 用例）：
  ```
  not ok 2 - 710 扫描入库无内容键 P 版本：扫描写入方登记版本归属，读面与下载同判
    error: |-
      扫描写入方登记版本归属
      null !== 1
    operator: 'strictEqual'
  # tests 2
  # pass 1
  # fail 1
  ```
  扫描写入方 `version_id=null`（r15 R14-4 同一事实两套判定的仓内复现），与 r15 探针 `r15-scan-attribution*.test.mjs` 红态一致。

## 3 实现（绿）

- 改动位置（全部就地修改既有文件，不新增实现文件）：
  - `src/server/platform/works/versions.js:80` 新增 `latestForSourcePage`（与 `latestForPage` 同一 `latestVersionRows` 判定的来源侧出口；无新「最新」口径）。
  - `src/server/library/naming.js:51` 新增 `parseFileIdentity`（`D_` 归一、P 带页、Y/D 单图，单处解析；读面与扫描写入方共用）。
  - `src/server/library/scanner.js:47-55` 扫描写入方按文件名身份查当前版本行写 `version_id`；`existing?.versionId` 首次写入为准（经 `upsertFile` 既有 `COALESCE` 保留），重扫不翻写。
  - `src/server/library/routes.js:23-31` 组合根默认注入 `versionIdOf`（可覆盖；不新增模块、不新增状态）。
  - `src/server/waterfall/repository.js:27-36` `fileBelongsToCard` 改调 `naming.js#parseFileIdentity`，删除读面私有的 `platformWorkOf`/`siteOfParsed` 第二套站点判定。
- 绿态命令：同红态命令。
- 绿态实测：5/5 全绿（含三条联动面与防翻写守护）：
  ```
  ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留
  ok 2 - 710 扫描入库无内容键 P 版本：扫描写入方登记版本归属，读面与下载同判
  ok 3 - 710/726 扫描入库无键 P 版本 + Y 等键字节：跨站共享已下载状态
  ok 4 - 710/738 扫描入库文件被外部删除：归属保留，下载态 deleted，预览定位不回退
  ok 5 - 710/726 重扫不翻写已归属行：历史版本行不再冒充当前版
  # tests 5 / # pass 5 / # fail 0
  ```

## 4 r15 阻断项逐条对照

| r15 阻断项 | 根因 | 改动位置 `文件:行` | 用例名 | 红态输出 | 绿态输出 |
|---|---|---|---|---|---|
| R14-4（联动反证）／R14-1 的 721/726/735/736 | 扫描写入方不写 `version_id`，同一业务事实两套判定 | `src/server/library/scanner.js:55`（写入点）；`src/server/library/naming.js:51`（站点身份单处）；`src/server/platform/works/versions.js:80`（当前版单处）；`src/server/library/routes.js:23`（组合根接线）；`src/server/waterfall/repository.js:27`（读面删第二套判定） | `710-local-complete-library-scan.test.js:60/:123/:176/:225` | `version_id null !== 1`；扫描路径判 `not_downloaded`（r15 探针红态同型） | 5/5 全绿；扫描路径 `local_complete`／`downloaded`／共享／`deleted` 与下载写入方同判 |

## 5 账目同步

- `fill.json` 与 `rows-b06-all.csv` 同源同步（两处同一份锚点，无第二套索引）：
  - 721：`service.js:61/:84` + 新写入点 `scanner.js:55`、`naming.js:51`；`ev` 增 `710-local-complete-library-scan.test.js`。
  - 726：`scanner.js:52→:55`；`waterfall/repository.js:57/:81/:89→:48/:84/:92`；补 `naming.js:51`；`ev` 增同用例。
  - 735：`service.js:94/:84→:84/:89`；补 `scanner.js:55`；`ev` 增同用例。
  - 736：`waterfall/repository.js:57/:89/:121→:48/:100/:133/:154`；`download-state.js:5→:3`；补 `naming.js:51`；`ev` 增同用例。
  - 738（待依赖行）：`routes.js:54→:65`、`waterfall/repository.js:81→:92`；`ev` 增同用例（服务端 deleted 段经扫描行实证；UI 消费仍 @B06-M2）。

## 6 自证（第 2—5 项）

1. **依赖接口不依赖实现**：扫描写入方只消费注入的 `versionIdOf({source,sourcePid,pageKey})` 与 `naming.js#parseFileIdentity` 导出函数签名，不深引用 `platform/works/versions.js` 内部行结构；读面 `waterfall/repository.js` 只调 `naming.js` 导出；组合根接线只出现在 `library/routes.js`。`node tools/export-contract.mjs --seqs 708-739,1030,1031,1066,1070` → `modules=302 seq=74/36 missing=0 state=4`（真实 import 边核对通过）。
2. **单一职责**：`scanner.js` 全部输出仍只归属「扫描时本地文件与文件夹同步」——本次只补齐它写库时的版本归属事实，移走该问题其输出共灭；站点身份解析移出 `waterfall/repository.js` 后，`fileBelongsToCard`/`cardsOf`/`previewFacts`/`revealTarget` 仍只归属「本卡当前本地文件选择」，移走同样共灭；未出现「还…还…顺手…」式第二问题。
3. **组合优先于继承**：`extends` 新增 0；复用经注入（`versionIdOf`）与既有组合根装配，无新继承。
4. **状态纪律**：未新增任何模块级可变状态；`latestForSourcePage` 为纯查询，`parseFileIdentity` 纯函数（输入→输出）；`@state-holder` 登记不变（快照 `state=4` 与代码一致）。
5. **禁止补丁套补丁**：修的是根因（写入方缺版本归属），不是在读面加兜底或旁路；同时删除了读面 `platformWorkOf`/`siteOfParsed` 第二套判定（合并而非并存），无兼容层、无第二权威实现；`upsertFile` 的 `COALESCE` 保留语义是既有规则（首次写入为准）而非本次新造。
6. **禁止无主判定**：`latestForSourcePage`（读方：`routes.js` 组合根默认注入）、`parseFileIdentity`（读方：`scanner.js` 与 `waterfall/repository.js`）均有真实调用方；无不可达分支、无「以后可能」回退。
7. **修改空间**：改动集中在 5 个既有文件的既有职责内；版本判定、站点身份各留单点；后续如新增站点只改 `naming.js#parseFileIdentity` 一处。

## 7 gate

命令与末行实测（2026-11-25，整改后复跑）：

| 项 | 命令 | 末行 |
|---|---|---|
| 相关用例 | `node --test --test-reporter=tap tests/integration/download/710-local-complete-library-scan.test.js` | `# tests 5 / # pass 5 / # fail 0` |
| 下载集成全量 | `node --test --test-reporter=tap "tests/integration/download/*.test.js"` | `# tests 71 / # pass 71 / # fail 0` |
| 库域全量 | `node --test --test-reporter=tap "tests/unit/library/*.test.js" "tests/integration/library/*.test.js"` | `# tests 60 / # pass 60 / # fail 0` |
| 瀑布全量 | `node --test --test-reporter=tap "tests/unit/waterfall/*.test.js" "tests/integration/waterfall/*.test.js"` | `# tests 202 / # pass 202 / # fail 0` |
| 下载单元全量 | `node --test --test-reporter=tap "tests/unit/download/*.test.js"` | `# tests 76 / # pass 76 / # fail 0` |
| `node --test` 全量 | `node --test` | `ℹ tests 1676 / ℹ pass 1675 / ℹ fail 0 / ℹ skipped 1` |
| 单文件体积（钩子扩展名口径） | `Get-ChildItem src,tests -Recurse -File` 过滤 12 后缀 `>20000` | `CODE_COUNT=0` |
| 四校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B06` / `verify-readers` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B06` / `PASS ZERO-READER keys=1341` |
| 归属快照 | `node tools/export-contract.mjs --seqs 708-739,1030,1031,1066,1070` | `modules=302 seq=74/36 missing=0 state=4` |

B06_M1_FIX_S: DONE 2 / PARTIAL 0
