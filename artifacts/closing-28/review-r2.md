# CLOSING-28 独立二审 r2

批次 B02，seq 1098。上轮基线为 `artifacts/closing-28/review.md`。本轮核对 C28-01 至 C28-07、整改 r2/r3 的实际候选，以及改动文件的直接消费方。

## 候选与有效依据

- `HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670`。比较 `HEAD` 到工作树的 15 个 `src/`、`tests/` 改动及新增文件，按路径排序，将每行写成「文件 SHA-256 空格 路径」后以 LF 拼接。清单 SHA-256 为 `3767c7204af339a57f4564fcf7a8303f9f721c6d777a3848a28d36815f10a080`。
- `dispatch-exec.md:22–26` 给出 Y/D 记录与 Wiki 外链共同参与核实和仲裁，以及已绑定 Y 的 P 名目录批量改名义务。原件 `GENERAL_LOCKED.json` 的 G09 和 `S_CURRENT.json` 的 S03-2 确定画师名称优先级 `Y > D > P`。`S_CURRENT.json` 的 S08-3 是 seq 1098 既有登录、会话核验和复用义务，本轮定向集包含相关平台用例。
- 比对 `rem-r2-red.log`、`rem-r2-red-c28-03.log`、`rem-r3-red-unit.log` 和 `rem-r3-red-integration.log` 中的业务断言失败。下表红态以这些历史日志为依据。绿态及补充反证均由本席在当前候选上运行。
- 独立复跑两组红态时，以 Node `registerHooks` 的 `load` 钩子在进程内替换单一源模块。C28-03 使用上述 Git 基线的 `src/server/wiring/artist-rename.js`，回归用例在 `:175` 实得 `10 !== 30`，退出 1。C28-05 使用 `rem-r3.err.log:210–251` 留存的 r2 源码（1,434 B，SHA-256 `8157d562de6d7de1373c6b467e51981ca2c18f48fc1dd545c88f47a6f1c2276e`），纯函数 8/11 失败、集成 3/9 失败，均为 `ERR_ASSERTION`，两次退出 1。

## C28-01 至 C28-07

| 问题 | 历史红态 | 当前候选的复核结果 |
| --- | --- | --- |
| C28-01 回链抢先绑定 | 回链分支提前绑定 P/611 | **原反例闭合**。`startup-discovery.js:359–373` 在提交前取 Y/D 记录外链，`reconcileSource` 在 `:47–79` 合并外链与作品回链。`1098-c28-link-arbitration.test.mjs:67` 通过，保留 P/610、P/611 为候选。另见下节缺本地样本分支的联动回归。 |
| C28-02 既有候选丢外链 | P/610 候选缺少 `homepage_link` | **闭合**。`1098-c28-link-arbitration.test.mjs:86` 通过。另以独立夹具预置 P/610 的 pending 行并加入两个冲突外链，实得 `sameId=true`，610 保留 `local_work_candidate` 并合入 `homepage_link`，611 含 `homepage_link`，账号仍只有 Y/710。写入链为 `binding.js:189–200` → `repository.js:338–344`。 |
| C28-03 已绑定 Y 的 P 名目录未改回 | 30 目录中改回 10 个，断言 `10 !== 30` | **原反例通过，新增改名路径仍阻断**。`1098-batch-rename-y-name.test.mjs:139–181` 以真实临时图库复跑 30 个目录，`Pixiv_1…30` 改为 `y_artist_1…30`，验证纯 P 与 P/Y/D 混合目录文件，另有 `:38–86` 验库内当前名。新增库存名回退 `artist-rename.js:64–74` 可用另一 UID 的现名落盘，见 R2-01。 |
| C28-04 D Wiki 503 被回退掩盖 | `wikiCalls=1`，未执行恢复读取 | **原反例闭合**。`1098-c28-link-arbitration.test.mjs:105–132` 通过，第一次 Wiki 503 和画师页成功后仍只有 D/810，第二次读取恢复后两个 P 线索进入候选。`danbooru.js:130–156` 分别返回页面的状态，`startup-identity.js:108–119` 保留重试信号。 |
| C28-05 非链接内容被当作强证据 | r2 前命中 `data-href`，r3 前仍从注释、属性值和转义文本读出 P/610 | **未闭合**。`1098-artist-record-links.test.mjs` 11 条、`1098-c28-link-arbitration.test.mjs:134–181` 4 条均通过。r3 新扫描仍从 HTML 输入末尾的未闭合标签产出证据，生产链写入 P 绑定，见 R2-02。 |
| C28-06 同名其他记录串入外链 | Y/799 的 P 链接写进 Y/710 的身份 | **闭合**。`1098-c28-link-arbitration.test.mjs:183` 通过。另对 Y 与 D 分别给同名 799 行和空的 710 页面。Y 只请求 `/artist.json?name=sample_artist` 和 `/artist/show/710`，D 只请求 `/artists.json?search[name]=sample_artist` 和 `/artists/710`，均只保留各自的 710 绑定。守卫见 `yandere.js:145–157`、`danbooru.js:122–145`。 |
| C28-07 无本地样本的记录被过滤 | `/api/identify` 建档后，启动发现无请求 | **原反例通过，直连仲裁回归阻断**。`1098-c28-link-arbitration.test.mjs:198–215` 证明 0 文件的 Y/710 能读取外链并核实 P/610。`startup-discovery.js:328,352–380` 激活的无作品批次路径对否认状态的处理与有作品批次不同，见 R2-03。 |

## 直接消费方与最高要求

三项反证均通过 `node --input-type=module -`，复用 `tests/integration/identity/_startup-source-discovery-fixture.mjs` 的环回 HTTP、临时 SQLite 与临时图库。请求由本地夹具应答，身份状态和改名由当前候选的生产函数写入。

### R2-01 · C28-03 新增库存名回退可用另一画师的名称改盘

类别为 `REVIEW.md §1.1` 的义务失真。输入为包含 `1001 p0 Pixiv_1.jpg` 的 `Pixiv_1`，绑定 P/601 与 Y/710，后者库存名 `former_y_name`。Y 站点夹具中 Y/710 的当前名是 `current_y_name`，旧名查到的是 Y/799。此外另建 Y/711 `control_y` 供生产存在性闸选择对照。P 作品与账号均正常返回。

- `artist-rename.js:64–74` 提取绑定名称时丢掉了 UID，`:115–116` 只传名字。生产装配 `startup-artist-rename.js:45–57,62–71` 接到 `artist-existence.js:39–58`，只要求返回记录的名字相同，Y/799 因此被当作 Y/710 的现名。`artist-rename.js:176–189` 随即写目录和库内当前名。
- 调用 `createStartupArtistRenameWiring(...).run()`，实得 `renamed=1`、`dirs=["former_y_name"]`、`current="former_y_name"`、绑定仍为 `[["P","601"],["Y","710"]]`。站点请求为 `/ajax/illust/1001`、`/ajax/user/601?full=1`、`/artist.json?name=former_y_name`。期望只有绑定 Y/710 的核实现名可以作为 Y 名落盘。仓内 30 目录回归在 `1098-batch-rename-y-name.test.mjs:103,155` 分别使用 `710+n` 与 `y<n>`，其绿态无法证明账号归属一致。

### R2-02 · C28-05 未结束的 HTML 开始标签触发自动绑定

类别为 `REVIEW.md §1.1` 的证据失真。`readStartTag` 在输入结束时仍返回名称与 `href`（`artist-record-links.js:38–42,61–64`），调用方在 `:107–109` 据此发出链接。引号闭合后遇 EOF 应只发出 EOF token。 [WHATWG HTML Standard §13.2.5.39](https://html.spec.whatwg.org/multipage/parsing.html#after-attribute-value-%28quoted%29-state)

- 复现输入为 HTTP 200 的 `/artist/show/710` 正文 `<p>Profile</p><a href="https://www.pixiv.net/users/610"`，尾端无 `>`。`/artist.json` 返回 Y/710 且 `urls=[]`。开始时只绑定 Y/710，Pixiv 核验端点返回严格匹配的 610。`externalLinksOfHtml` 实际返回 `["https://www.pixiv.net/users/610"]`。
- 生产运行路径为 `yandere.js:153–157` → `startup-discovery.js:167–187` → `:209–223`。实得 `accounts=[["Y","710"],["P","610"]]`，并请求 `/ajax/user/610?full=1`。预期只保留 Y/710，且无 Pixiv 核验请求。该输入覆盖本轮改写的标签完成条件，属于历史 `data-href`、注释和属性值反例的同一证据边界。

### R2-03 · C28-07 无本地样本入口绕过已否认候选

类别为 `REVIEW.md §1.2、§1.4` 的状态契约断裂和重复仲裁。`startup-discovery.js:70–85` 的作品分支检查所有现有候选状态，否认行既不会进入自动绑定，也不会重新排队。`startup-discovery.js:374–377` 为无 P 作品批次的链接入口先滤掉非 pending 行，`reconcileLinkCandidates` 在 `:209–223` 再实现自动确认，因而看不到同一账号的否认行。

- 两个环回用例均预先绑定 Y/710，以 `queueCandidate` 写入 P/610 并经 `denyCandidate` 否认。站点记录包含同一个 P/610 主页，两组均返回核验成功。对照组有一张 Y 作品，来源回链亦指向 P/610，现场组无本地作品。
- 现场组实得 `withLocal=false, status="denied", rows=[], bound=[["Y","710"],["P","610"]]`。对照组实得 `withLocal=true, status="denied", rows=[], bound=[["Y","710"]]`。本轮 C28-07 新放行的入口因样本缺席切换了仲裁规则，数据库同时保留用户否认与同一对象的自动绑定。

### 五项判据

1. **功能完整未通过。** 七项点名回归均已运行，R2-01、R2-02、R2-03 仍分别违反绑定 Y 的改名归属、真实链接证据和候选状态一致性。
2. **模块化检查。** 外链事实模块的两个导出均由 Y/D 适配器消费，移走记录及页面外链提取时一起失效。`pixivClues` 仅被启动身份发现消费，职责为链接到 Pixiv 线索的归一。候选证据读写通过 `listArtistCandidates`、`updateCandidate` 和 `queueCandidate` 的公开接口进行，改名仍复用原启动装配与磁盘事务。核对改动未见新增继承、模块级可变状态或私有深引用。归属快照统计与体积结果见门禁。
3. **禁止补丁套补丁未通过。** 同一 P 自动确认条件分别在 `reconcileSource` 和 `reconcileLinkCandidates` 实现，R2-03 证实两个分支对否认状态给出不同结果。
4. **禁止给不存在的东西加判定、校验未通过。** r1 的无读点 `artist_id` 投影已移除。`display_name`、`evidence` 与新导出均有生产读写方。R2-02 仍让不存在的链接成为强证据。
5. **修改空间未通过。** 外链事实提取已收敛到同一模块。候选能否自动转为绑定仍需在 R2-03 的两个分支中维护，状态规则改一处可继续分叉。

## 独立门禁

| 门禁 | 实际输出 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536`，退出 0 |
| `src/` 与 `tests/` 按钩子代码后缀检查 `Length -gt 20000` | `CODE_COUNT=0`，共 1440 个文件，最大 `view.test.js` 为 19,926 B |
| 下列定向命令（身份、平台适配、启动抓取、图库扫描和改名） | `tests=145 pass=145 fail=0 skipped=0`，退出 0 |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2798 pass=2797 fail=0 cancelled=0 skipped=1`，`FULL_EXIT=0`，`duration_ms=780308.4818` |
| `node tools/export-contract.mjs --seqs 1098` | `modules=486 seq=274/1 missing=0 state=28`，生成内容 SHA-256 `1bc4196ff42f951b7770c0475dd2c69da2ed2aee6eeacf2dfc6941949be390b6`，与 `rem-r3-contract-snapshot.json` 相同 |
| `git diff --check -- src tests` | 退出 0 |

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' `
  'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js `
  tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs `
  'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' `
  'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*'
```

快照核查时遗漏 `--out`，一度覆盖已有未提交改动的 `artifacts/B05/m5/build/contract-snapshot.json`。依据 `exec.err.log:20631–20638` 的原生成记录及同一执行候选的 `contract-snapshot.json` 重建，恢复后该文件 diff 为 `+8718/-3143`，全工作树 `97 files changed, 9130 insertions(+), 3173 deletions(-)`，与审核开始时一致。覆盖前没有取文件哈希，无法逐字节比对原文件。

## 结论

定向、全量、体积、四支校验器和需求包核查全部通过。三处独立复现仍阻断通过。改名会把另一 UID 的现名写入磁盘及数据库，未结束的开始标签能触发自动绑定，无本地样本的入口能自动绑定用户已否认的候选。

CLOSING28_AUDIT_R2: FAIL
