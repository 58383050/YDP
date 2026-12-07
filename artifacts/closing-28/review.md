# CLOSING-28 独立二审 r1

批次 B02，seq 1098。范围为外链与作品回链的自动建联、P 名目录批量改回 Y 名，以及本轮门禁。

## 候选与判据

- 基线 `92214ece13802eb25fad7ebfe6f5383300ab1670`。以相对 HEAD 变更及新增的 11 个 `src/`、`tests/` 文件为候选，按路径排序并拼接每行「文件 SHA-256 空格 路径」，所得 UTF-8 清单 SHA-256 为 `519f8d2fb14a1567d14a366eb12af7a1742fc5231e3371362cf503bfc93da639`。
- 对照 `dispatch-exec.md:22`、`exec-report.md`、`rem-r1.md` 与 `first-review-r2.md`。原件 `02_现行规则原件_已修正/S_CURRENT.json:1` 的 `S08-3/Pixiv` 规定受控浏览器登录、自动验会话、加密复用与账号隔离。原件 `G09`（`GENERAL_LOCKED.json`）和 `S03-2`（`S_CURRENT.json`）规定画师名称来源顺序为 `Y > D > P`。本轮两个新增验收义务以派单为准。原登录用例随 seq 1098 定向门禁复核。
- 以下反证经 `node --input-type=module -` 从标准输入运行，使用 `tests/integration/identity/_startup-source-discovery-fixture.mjs` 的临时 SQLite、临时图库和环回 HTTP。网络回包与出口槽由夹具提供，身份写入、启动发现、外链核实和改名使用候选代码。本节列出的输出是观测值。

## 功能与阻断项

现有正向用例已确认 Y/D 唯一外链可以建联、普通冲突保留候选、Wiki 404 后可用记录链接、已绑定 P 与人工解绑受保护。整改 r1 的两个回归用例也独立通过。回链第一次 503 时只保留候选，恢复后冲突仍待审（`1098-artist-links.test.mjs:202–231`）。两个全新冲突候选均保存各自外链（同文件 `:234–250`）。

红态证据中，`rem-r1-red.log` 的两项失败均落在业务断言。初次执行的 `red-test.log` 中九项均在夹具调用未定义方法时抛出 `TypeError`，这份日志证明旧公开入口缺席，业务断言依靠此次绿态与下列独立反证核对。

### C28-01 · 回链共识在外链仲裁前提交 P 绑定

- 类别：需求义务失真（`REVIEW.md §1.1`）。同一轮发现的 P 回链与外链须共同参与冲突判断。
- 复核一审 r2 O-03。用 Y 作品 71、72 的两个独立本地文件，`source` 分别回链 P 作品 61、62，两作品作者均为 611。Y/710 的 `artist.json.urls` 指向可核实的 P/610。
- `src/server/identity/startup-discovery.js:41–64` 在回链共识成立后写入 P/611。调用处 `:300–306` 在该次写入后检查 `hasPixiv`，直接跳过 Y/D 外链读取。实测 `accounts=[["P","611"],["Y","710"]] candidates=[] links=[]`，其中 `links` 统计画师页面和 Pixiv 账号核实请求。初始无 P 绑定。

### C28-02 · 已有冲突候选丢失本轮提取的外链

- 类别：候选证据缺失（§1.1）。Y 作品 71 的单条回链先生成 P/610 待审；记录链接 `https://www.pixiv.net/users/610` 与 Wiki 链接 `https://www.pixiv.net/users/611` 同轮核实成功，冲突成立。
- `src/server/identity/startup-discovery.js:66–73` 写入回链候选，`:184–190` 对已有 UID 直接跳过，证据合并仅在 `:175–180` 的自动绑定分支。仓储 `src/server/identity/repository.js:320–335` 的待审同键处理也只返回原行。
- 实测仅保留 Y 绑定。P/610 的证据只有 `local_work_candidate`（环回站的 `/artworks/61`），P/611 保存 `homepage_link https://www.pixiv.net/users/611`。对两个 UID 的核实请求均已发生，P/610 候选缺少已提取的主页证据。整改 r1 的新候选用例仍然通过。

### C28-03 · 已绑定 Y 的混合图库仍有 P 名目录

- 类别：批量改名义务缺失（§1.1）。报告的三个目录只有 Y 图片，断言绑定也只有 Y（`tests/integration/identity/1098-batch-rename-y-name.test.mjs:37–51`），该用例可证明磁盘批量改名及文件保留。
- 独立在临时图库创建 30 个 `Pixiv_1…30` 目录，每个画师先绑定 P，记录当前 P 名，再经 `writeBinding` 绑定 Y。混合组额外绑定 D。通过生产 `createStartupArtistRenameWiring(...).run()` 查站点当前名并落盘，实测排序 `["Y","D","P"]`。30 个 Y 绑定均已写入且有 Y 名。

| 目录组 | 目录与本地作品 | 实际改回 Y 名 |
| --- | --- | ---: |
| 1–10 | P、Y、D 作品共存，P 的核实现名等于目录名 | 0/10 |
| 11–20 | 只有 P 作品，P 的核实现名等于目录名，已有 Y 绑定 | 0/10 |
| 21–30 | P、Y、D 作品共存，P 的核实现名与目录名不同 | 10/10 |

- 实测 `before=30 after=30 renamed=10 skipped=[] yLookups=10 pLookups=20`。磁盘目录和库内当前名代表项分别为 `Pixiv_1 → Pixiv_1`、`Pixiv_11 → Pixiv_11`、`Pixiv_21 → y_artist_21`。所有网络样本均为成功回包。
- `src/server/wiring/artist-rename.js:14–21` 仅从本地作品生成样本，`:40–43` 在任一当前样本名与目录名相等时提前返回，`:129–130` 将其视作未变化。优先级入口 `:103–114,160` 因此没有机会比较不同来源。该反证已在 Y 绑定完成后才执行改名作业，复现无需依赖启动任务的时序。

### C28-04 · D Wiki 暂时失败被画师页成功掩盖

- 类别：把未完成的信源当作已核实（§1.1）。D/810 记录指向 P/610，Wiki 首次返回 503 和 `Retry-After: 30`，同画师的 HTML 画师页回 200 且无外链。若 Wiki 进入第二次请求，则回 200 并指向 P/611。
- `src/server/platform/adapters/danbooru.js:127–149` 遇任意 Wiki 非成功即回退，成功的画师页把 Wiki 的 503 替换为 `ok`。`src/server/wiring/startup-identity.js:106–113` 因此无重试，随后链接仲裁自动绑定 P/610。
- 实测 `wikiCalls=1 waits=0 accounts=[["D","810"],["P","610"]] candidates=[]`，已访问 `/wiki_pages/sample_artist`、`/artists/810`、`/ajax/user/610?full=1`。对照组把 Wiki 改为 404、画师页改为真实锚点，确认该回退能够正常建联。

### C28-05 · HTML 非链接字段进入强证据路径

- 类别：证据判定失真（§1.1）。Y/710 记录的 `urls=[]`，返回的 HTML 只有 `<div data-href="https://www.pixiv.net/users/610">Text only</div>`，作品无回链。
- `src/server/platform/artist-record-links.js:3,12–26` 的正则在整段 HTML 上匹配，`data-href` 的连字符后也满足词边界。随后 `src/server/identity/startup-discovery.js:129–136,172–180` 把它当作主页外链核实并自动绑定。
- 实测访问 `/ajax/user/610?full=1`，得到 `accounts=[["P","610"],["Y","710"]] candidates=[]`。夹具 HTML 没有任何锚点或实际 `href` 属性。

### C28-06 · 按名补查可以读取另一条画师记录的外链

- 类别：跨记录证据串联（§1.1）。已绑定 Y/710，名为 `sample_artist`；按名查询仅返回同名记录 Y/799，该记录有 P/610 链接。Y/710 的页面没有 Pixiv 外链。
- `src/server/platform/adapters/yandere.js:139–155` 以名字选取 JSON 行，却以传入的绑定 ID 读页面。实测 `accounts=[["P","610"],["Y","710"]] candidates=[]`。D 的 `src/server/platform/adapters/danbooru.js:116–135` 使用同一分离方式。当前结果可以混用两个不同 ID 的记录和页面。

### C28-07 · 已有 Y 记录的无样本画师未进入外链发现

- 类别：已取得画师记录的入口缺失（§1.1）。调用 `POST /api/identify` 的生产处理器（`src/server/identity/identify.js:52–57`），请求为 `{yTag:"sample_artist",createArtist:true}`。站点返回 Y/710，`urls` 提供可核实的 P/610。
- 建档返回 `outcome=ok files=0 accounts=[["Y","710"]]`，请求只有 `/artist.json?name=sample_artist`。再次运行生产启动发现，实测 `requests=[] accounts=[["Y","710"]] candidates=[]`。`src/server/identity/startup-discovery.js:270–276` 在枚举画师时排除没有可解析在盘作品者，`:303–308` 的记录路径不会运行。派单 `dispatch-exec.md:23` 已包含取得 Y/D 记录的情形。

## 最高要求核对

- **功能完整**：现有用例覆盖上面的正向和两个整改分支。C28-01 至 C28-07 的实际输出仍与本轮义务冲突。
- **模块化**：外链事实提取（`platform/artist-record-links.js`）和 Pixiv 线索解释（`identity/artist-links.js`）均为纯函数，通过导出函数供两站适配器和启动发现消费。启动发现通过组合根获得网络能力，改名复用现有改名作业与域接口。新增代码没有 `extends` 或模块级可变状态，归属快照核对为 28 个既有状态持有者。单文件门禁 `CODE_COUNT=0`，本轮最大改动文件 `binding.js` 为 15,564 B。逐出口查看，新增解析模块的输出均随对应解析职责一起失效。
- **禁止补丁套补丁 / 修改空间**：`binding.js:178–191` 复用候选入队和绑定落库。P 是否可以自动确认仍在两个时点分别决定（`startup-discovery.js:45–64,167–181,300–314`），已产生 C28-01 的冲突遗漏。Y 的 `fetchArtist` / `fetchArtistLinks`（`yandere.js:129–146`）及 D 的同名方法（`danbooru.js:106–123`）各自重做同一路径的按名精确查询。C28-06 所涉记录归属需要两条查找分支同步维护。
- **禁止给不存在的东西加判定、校验**：`queueCandidate` 有生产调用方。新增 `listArtistCandidates` 的 `display_name` 与 `evidence` 有生产读取点（`startup-discovery.js:104–105,175–176`）；`candidate-reads.js:16` 新投影的 `artist_id` 在该方法全部消费方（`startup-discovery.js:96,199,312`，以及 lifetime 测试两个空数组断言）均无读点，属于新增无消费字段（§1.4）。
- **现场边界**：`main.js:427–435` 分开调度发现和改名，现行单测手工串行，未验证整机启动两者的时序；C28-03 已用绑定后真实作业独立复现。Y 的现有夹具把 Wiki 内容直接挂在 `/artist/show/:id`，此次仅验证该响应中的提取，实际 Wiki 页寻址未验证。

## 独立运行证据

| 门禁 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap "tests/integration/identity/1098-*.test.mjs" "tests/integration/platform/1098-*.test.mjs"` | 90 tests，90 pass，0 fail，0 skipped，退出 0 |
| `node --test --test-concurrency=1` | 独立全量退出 0（`FULL_EXIT=0`） |
| `node --test --test-concurrency=1 --test-reporter=tap` | 2777 tests，2776 pass，0 fail，1 skipped，退出 0（`FULL_TAP_EXIT=0`） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1974`，退出 0 |
| `src/`、`tests/` 代码扩展名筛选，长度 `-gt 20000` | `CODE_COUNT=0` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，G 536，退出 0 |
| `tools/export-contract.mjs --seqs 1098`（输出截留在内存） | `modules=486 seq=274/1 missing=0 state=28`。模块、seq、状态数组与整改快照一致 |

## 结论

回链共识可在冲突外链读取前写入 P 绑定，部分待审候选遗漏已核实的外链。真实临时图库中 30 个已绑定 Y 的 P 名目录只改回 10 个。上述反证和其余记录、Wiki 路径缺口均属于本轮验收范围，独立门禁通过后仍存在。

CLOSING28_AUDIT_R1: FAIL
