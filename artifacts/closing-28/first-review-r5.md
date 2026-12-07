# CLOSING-28 一审 r5

批次 B02，seq 1098。范围：`artifacts/closing-28/review-r2.md` 的三项阻断（R2-01/02/03）、`artifacts/closing-28/rem-r4.md`、本轮工作树 Diff 与直接消费方联动回归、门禁复核。本轮只写本文件；未改产品代码、用例或账目。

## 候选

- `HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670` ＋ 工作树。`src/`、`tests/` 共 18 个文件参与本轮候选（12 个改动、6 个新增）：按路径排序，每行写成「文件 SHA-256 空格 路径」后以 LF 拼接，清单 SHA-256 为 `eec02e35b972ae577568b336532e68e396875444e8a428f3e17c05bafb87b510`。
- `node tools/export-contract.mjs --seqs 1098 --out <临时目录>` 实得 `modules=486 seq=274/1 missing=0 state=28`，生成内容 SHA-256 `b8f8ab6639a1aafde4bf6a5d1497e32f138326a7fddac415693bd883f2033e29`，与 `rem-r4-contract-snapshot.json` 逐字节相同；源码与用例自整改 r4 后未再变动。改动文件 mtime 均早于 `rem-r4.md`。
- 改动面：`artist-existence.js`、`artist-rename.js`（wiring）、`artist-record-links.js`（新）、`artist-links.js`（新）、`startup-discovery.js`、`startup-identity.js`、`binding.js`、`candidate-reads.js`、`repository.js`、Y/D 适配器，以及 `_startup-source-discovery-fixture.mjs`、`946-r17/r18` 与 4 个 1098 用例文件。

## 独立复现方法

- 绿态：本席自建 8 条环回/纯函数用例（临时目录，不入仓），复用 `_startup-source-discovery-fixture.mjs` 的环回 HTTP、临时 SQLite 与临时图库；断言磁盘目录、`currentName`、`currentSourceNames`、账号表、候选状态与请求序列。另跑仓内定向与全量用例。
- 红态：用 Node `registerHooks` 的 `load` 钩子**仅在进程内**替换目标模块源，把本轮修复逐项回退后重跑仓内用例，确认对应用例确实失败且失败形态与 `rem-r4-red.log` 一致；工作树文件未被改动。

## 三项阻断

### R2-01 · 改名不再把另一 UID 的现名写入磁盘及数据库

**实现位置**：`src/server/identity/artist-existence.js:57`（`present` 结果带记录 `id`）；`src/server/wiring/artist-rename.js:36,76`（Y/D 样本携带本画师已绑定 UID）、`:83-88`（`boundUids` 只读本画师、本平台账号行）、`:128-133`（`present` 的记录 `id` 不落在绑定 UID 集合即 `uncertain('record_uid_mismatch')`）；`:44-50`（命中当前名后保留该来源样本再早停）、`:66-79`（无本地样本时用已绑定账号的库存名补样本，仍走同一存在性闸）。

**独立复现**（全部通过）：

| 场景 | 实际结果 |
| --- | --- |
| 库存 Y 名 `former_y_name` 在站点解析为 Y/799，本画师绑定 Y/710 | `renamed=0`；目录仍 `Pixiv_1`；`currentName=Pixiv_1`；`source_names.y=former_y_name`；账号仍 `P/601`、`Y/710` |
| Y 作品标签名解析为 Y/799，本画师绑定 Y/710 | `renamed=0`；目录与库内当前名不变 |
| 库存 D 名解析为 D/899，本画师绑定 D/810 | `renamed=0`；目录、`currentName`、`source_names.d` 均不变 |

**红态**：回退 `judgeSample` 的 UID 闸后重跑仓内用例 `1098 C28-03 a stored Y name that resolves to another UID is not used for rename`（`tests/integration/identity/1098-batch-rename-y-name.test.mjs:185`），实得 `1 !== 0`（`renamed=1`），与 `rem-r4-red.log:39-55` 相同。

**联动**：30 目录用例 `1098 C28-03 every P-named folder ...`（同文件 `:140`）通过，含 11—20 号仅 P 文件目录（`:180` 断言目录内只有 `1011 p0 y_artist_11.jpg`），说明“已绑定 Y 的 P 名目录批量改名”未因加闸而丢失；`:222-226` 同时断言落盘与数据库未写。

### R2-02 · 未结束的 `<a>` 开始标签不再触发自动绑定

**实现位置**：`src/server/platform/artist-record-links.js:39,43`（只有读到 `>` 才置 `closed`）、`:64-65`（EOF 退出时 `href` 置 `null` 并返回 `closed:false`）、`:109-111`（仅 `closed && name==='a' && href!==null` 才收集）。

**独立复现**（全部通过）：7 种 EOF 形态（引号内 EOF、无引号 EOF、引号闭合后 EOF、尾随空格、尾随 `/`、只有 `<a`、只有 `<a href`）均返回 `[]`；闭合标签的引号值、无引号值、自闭合 `/>` 仍返回链接。生产链以 `<p>Profile</p><a href=https://www.pixiv.net/users/610`（无引号、无 `>`）作 Y 画师页：账号仍只有 `Y/710`，候选为空，且未请求 `/ajax/user/610?full=1`。

**红态**：同时回退返回值的 `closed` 过滤与调用方的 `tag.closed` 条件后，`tests/unit/platform/1098-artist-record-links.test.mjs:52` 实得 `['https://www.pixiv.net/users/610']`；集成用例 `1098 C28-05 an unclosed anchor start tag does not bind P`（`1098-c28-link-arbitration.test.mjs:184`）实得 `[['P','610','auto'],['Y','710','auto']]`。与 `rem-r4-red.log:57-85,118-140` 一致。

### R2-03 · 无本地样本的外链发现不再自动绑定用户已否认的候选

**实现位置**：`src/server/identity/startup-discovery.js:24-97`（链接候选并入 `reconcileSource` 同一仲裁）、`:45-58`（链接证据合并、补 `platform`）、`:66`（统一 `hasBindingRemoval` 闸）、`:77`（既有候选必须全部为同一账号的 `pending`，`denied` 即不自动绑定）、`:210-215`（无 P 批次时补一个空 P 批次，让链接走同一仲裁）、`:345-347`（每轮一次提交）。旧的第二套自动确认函数已删除，`rg reconcileLinkCandidates` 全仓 0 命中。

**独立复现**（全部通过）：

| 场景 | 实际结果 |
| --- | --- |
| Y/710 已绑定、P/610 已否认、无本地样本、链接核验成功 | 账号仍只有 `Y/710`；P 候选仍 `610 denied`；`/ajax/user/610?full=1` 确有请求（链接确实被读取核验） |
| 已否认 P/611，链接只指向 P/610 | 不自动绑定；610 仅入 `pending`，611 仍 `denied` |
| 无任何否认的对照 | 仍自动绑定 `P/610`，候选清空（正向路径不回退） |

**红态**：把 `existing.every(...)` 状态闸替换为恒真后，`1098 C28-07 record links do not auto-bind a denied P candidate without local samples`（`:223`）与 `... work backlinks ... with local samples`（`:275`）均实得 `P/610 auto`，与 `rem-r4-red.log:88-116` 一致。人工解绑用例（`:251`）通过，解绑后 610 最多回到 `pending`。

## 直接消费方与联动回归

- 基线反例 C28-01/02/04/05/06 的仓内用例在当前候选全部通过：回链与链接共同仲裁（`1098-c28-link-arbitration.test.mjs:68`）、既有候选保留本轮外链（`:87`）、D Wiki 503 不被画师页掩盖（`:106`）、`data-href`/注释/属性值/转义文本/未闭合标签均不成证据（`:135,163,170,177,184`）、同名异 ID 不供外链（`:191`）。
- 适配器 `fetchArtistLinks` 仅由 `wiring/startup-identity.js:108` 消费；`pixivClues` 仅由 `startup-discovery.js:182` 消费；`mergeEvidence`/`queueCandidate` 仅由 `binding.js` 与 `startup-discovery.js` 消费；`listArtistCandidates` 新增的 `display_name`/`evidence` 有生产读者（`:77`、`:88-95`、`:120-129`），`946 r17/r18` 已按真实读者同步。
- 未新增 `extends`；未新增 `@state-holder`（快照 `state=28` 与既有清单一致）；未发现对适配器或 identity 内部字段的深引用。

## 五项判据

1. **功能完整：PASS。** 三项阻断各有实现位置、仓内用例与红→绿实测；seq 1098 的 4 个用例文件均以 `1098` 开头；定向 151/151、全量 2803 pass/0 fail。未发现丢失的 seq 证据。
2. **模块化：PASS。** 外链事实（`artist-record-links.js`）、Pixiv 线索归一（`artist-links.js`）、候选→绑定仲裁（`startup-discovery.js`）职责单一；跨模块只经导出函数与注入端口；无新增继承、无新增模块级可变状态；`CODE_COUNT=0`。
3. **禁止补丁套补丁：PASS。** “记录是否属于本画师”只由绑定 UID 集合回答；“开始标签是否完成”只由 `closed` 回答；“候选能否自动确认”只在 `reconcileSource` 一处回答，旧的 `reconcileLinkCandidates` 已删除。
4. **禁止给不存在的东西加判定、校验：PASS。** `id`、`closed`、`wikiOutcome`/`pageOutcome`、`display_name`/`evidence` 均有生产读者；未发现不可达分支、无调用方的公开面或为“以后可能”预留的回退。
5. **必须留下良好的修改空间：PASS。** 三项事实各只表示一次；夹具把 Y/D 绑定 UID 改为站点记录 ID，消除了“夹具 UID 与记录 ID 两套事实”；改动面集中在 4 个产品模块与对应用例。

## 门禁（当前候选实跑）

| 命令 | 实际输出 | 退出码 |
| --- | --- | --- |
| `node --test --test-concurrency=1` | `tests 2804 / pass 2803 / fail 0 / cancelled 0 / skipped 1`，`duration_ms=805169.3158` | 0 |
| 定向 1098 与身份/平台邻域（identity 全部、`1098-*`、adapters、row13、640/832/946 启动邻域） | `tests 151 / pass 151 / fail 0 / skipped 0` | 0 |
| `src/`、`tests/` 代码后缀 `Length -gt 20000` | `FILES=1440 OVER=0`，最大 `tests/integration/waterfall/view.test.js` 19,926 B | 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-batch-table.mjs B02` | `未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4`；`PASS BATCH-TABLE B02` | 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980` | 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`，`G=536` | 0 |
| `git diff --check -- src tests` | 无输出 | 0 |
| `node tools/export-contract.mjs --seqs 1098 --out <临时目录>` | `modules=486 seq=274/1 missing=0 state=28`，与整改 r4 快照同哈希 | 0 |

## 观察项（非阻断）

- `artifacts/B05/m5/build/contract-snapshot.json` 仍是二审 r2 误覆盖后重建的未提交改动（`review-r2.md` 已登记原因）。它不在 `src/`、`tests/`，不影响本轮候选与门禁；后续收口时应一并处理。
- `startup-discovery.js:115,118` 对同一画师的 `listAccounts` 读取两次，仅为局部去重，无正确性影响；属可选清理，不构成本轮阻断。

## 结论

三项阻断均已在当前候选上独立复现为绿，且回退对应修复即复现原红态；定向、全量、体积、四支校验器、需求包核查与归属快照全部通过。未发现新的功能、结构或状态纪律问题。

CLOSING28_FIRST_R5: PASS
