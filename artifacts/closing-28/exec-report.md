# CLOSING-28 执行报告 — Y/D artist.json 与 Wiki 外链跨站自动建联 + 批量改回 Y 名验收

- 批次：`B02`
- seq：`1098`（`S08-3/Pixiv`）
- 日期：2026-12-07
- 结论：两项需求均已落地；红态可复现、绿态全绿；未提交 git。
- 终局门禁：`node --test --test-concurrency=1` = **2775 tests / 2774 pass / 0 fail / 1 skipped**；`CODE_COUNT=0`；四支校验器全 `PASS`；需求包 `PASS_PACKAGE_CHECKS_ONLY`；归属快照 `seq=274/1 missing=0`。

## 0. seq 1098 原有义务与本轮关系

- `1098` 原义务（Pixiv 受控浏览器登录、凭据密文保存、端口账号隔离）已有实现：`src/server/platform/accounts/login.js`；`artifacts/B02/fill.json` 的 `rows.1098` 为 `已实现`（CLOSING-16 证据）。
- 本轮**不改动**该登录路径；`node --test "tests/integration/platform/1098-*.test.mjs"` = **29 tests / 29 pass / 0 fail**。
- 本轮按用户当前明确指令新增两项验收（当前指令优先级最高）：
  1. 读取 Y/D `artist.json` 的 `urls` 与对应 Wiki 页外链，提取 Pixiv 账号/作品线索，进入跨站自动建联/核实；与作品 `source` 回链协同，唯一且无冲突时自动绑定。
  2. 绑定 Y 站账号后（`Y > D > P`），把已被改成 P 名的文件夹批量改回 Y 名，用真实临时图库 + 生产重命名作业实测。

## 1. 交付物

新增：

- `src/server/platform/artist-record-links.js`（1,357 B）— 纯函数：HTML 外链提取、Y/D 画师记录 `urls` 归一。
- `src/server/identity/artist-links.js`（980 B）— 纯函数：把外链解释为 Pixiv 账号/作品线索。
- `tests/integration/identity/1098-artist-links.test.mjs`（9 例）。
- `tests/integration/identity/1098-batch-rename-y-name.test.mjs`（1 例）。

修改：

- `src/server/platform/adapters/yandere.js:139` — `fetchArtistLinks`：`artist.json` 记录 + `artist/show/:id` 页外链。
- `src/server/platform/adapters/danbooru.js:116` — `fetchArtistLinks`：`artists.json` 记录 + `wiki_pages/:name`（缺页回退 `artists/:id`）。
- `src/server/identity/startup-discovery.js:82/121/165/300` — 记录枚举、链接候选收集、仲裁与自动绑定、链接阶段接线。
- `src/server/wiring/startup-identity.js:106/121` — `readArtistLinks`、`verifyPixivAccount` 组合根注入（复用既有重试分类与端口池）。
- `src/server/identity/candidate-reads.js:15` — `listArtistCandidates` 返回 `display_name`/`evidence`，供记录枚举读取候选名。
- `tests/integration/identity/_startup-source-discovery-fixture.mjs:21/81/88` — fixture 增加 `fetchUser`/`fetchArtistLinks` 模拟；`artistLinks` 默认关闭，既有用例请求面不变。
- `artifacts/closing-28/red-test.log`、`full-test.log`、`contract-snapshot.json`、`exec-report.md`。

## 2. 需求一：Y/D 记录与 Wiki 外链跨站自动建联

### 2.1 数据流与权威落点

1. **记录来源**：已绑定 Y/D 账号 + 每个未绑定平台仅一条 `pending` Y/D 候选（`artistRecords`，`startup-discovery.js:82`）。多候选视为存疑，不读记录。
2. **读取**：Y 读 `/artist.json?name=` 与 `/artist/show/:id`；D 读 `/artists.json?search[name]=` 与 `/wiki_pages/:name`，Wiki 缺页时回退 `/artists/:id`（`yandere.js:139`、`danbooru.js:116`）。
3. **外链事实**：只认绝对 `http(s)` 链接，相对、`mailto`、带凭据与畸形 `href` 一律不算证据（`artist-record-links.js:12`）；记录 `urls` 同时支持 Moebooru 对象数组与 Danbooru `url_string`（`artist-record-links.js:30`）。
4. **线索解释**：Pixiv 主页 → 账号线索；Pixiv 作品链接 → 作品线索（`artist-links.js:9`）。链接本身不构成绑定。
5. **核实**：账号线索经 `fetchUser` 查询，只有返回 `userId` 与请求 UID 精确相等才算存在（`pixiv-user-verdict.js:25`）；作品线索走既有 P 作品查询得到作者候选。
6. **仲裁**（`reconcileLinkCandidates`，`startup-discovery.js:165`）：仅当以下五项同时成立才自动绑定——
   - 候选账号唯一；
   - 作品 `source` 回链没有指向其他账号的 pending 候选；
   - 无人工解绑记录（`hasBindingRemoval`）；
   - 该 Pixiv 账号未被其他画师占用；
   - 本画师尚无 P 绑定。

   任一不成立时，全部线索只留 `pending` 候选，交人工确认。
7. **与作品回链协同**：先跑作品 `source` 回链的既有 `reconcile`，再跑链接阶段（`startup-discovery.js:298-318`）。两者一致 → 合并证据并确认同一候选；冲突 → 不自动绑定。

### 2.2 用例（9/9 pass）

| 用例（`tests/integration/identity/1098-artist-links.test.mjs`） | 断言 |
|---|---|
| `1098 Y artist.json urls and wiki links bind the unique Pixiv account`（:65） | Y 记录 `urls` + Wiki 作品链接唯一指向 610 → 自动绑定 P/610，候选清空 |
| `1098 conflicting artist record and wiki Pixiv links stay candidates`（:82） | 记录指向 610、Wiki 作品指向 611 → 不绑定，610/611 均留候选 |
| `1098 a work source backlink conflicting with artist links blocks the auto bind`（:97） | 作品回链 610 与链接 611 冲突 → 不绑定，两者均留候选 |
| `1098 a work source backlink agreeing with artist links confirms the same account`（:115） | 回链与链接同为 610 → 合并证据绑定，P 候选清空 |
| `1098 D artist record urls and wiki links bind the unique Pixiv account`（:132） | D 记录 + Wiki 外链唯一指向 610 → 自动绑定 P/610 |
| `1098 a manual Pixiv unbind suppresses the artist-link auto bind but keeps the candidate`（:147） | 人工解绑后不再自动绑定，但候选 610 保留 |
| `1098 an already bound Pixiv account is not replaced by a different artist link`（:164） | 已绑定 610 不被链接 611 替换，且不新增候选 |
| `1098 a missing wiki page does not discard artist.json Pixiv links`（:178） | Wiki 404 时仍用 `artist.json` 的 610 完成绑定 |
| `1098 a Pixiv work link in the wiki resolves the account owner`（:189） | 记录无 Pixiv 链接、Wiki 仅作品链接 → 经作品作者解析到 610 并绑定 |

### 2.3 关键判定

- **唯一性优先**：多账号、记录与 Wiki 冲突、回链冲突任一出现，均只入候选，不自动绑定。
- **人工优先**：人工解绑与已绑定账号不被自动链接覆盖。
- **缺失不扩大**：Wiki 缺失不丢弃记录 `urls`；404 按既有分类为结论性「无链接」，不触发重试。
- **他站外链**：Wiki 中非 Pixiv 链接只作为外链事实读取，不参与 Pixiv 身份解释，不会误绑定。

## 3. 需求二：P 名文件夹批量改回 Y 名

### 3.1 实测方式

- 真实临时图库：`tests/integration/library/_fixture.js:37` 使用 `fs.mkdtempSync` 建库，`makeFolder` 写入真实文件，`verifyAtStartup` 走真实扫描 API。
- 三个 P 名文件夹 `Pixiv A/B/C` 各含 2 张真实图片；`f.run()` 走真实启动发现，绑定 Y 账号 710/711/712。
- 随后调用生产重命名作业 `createStartupArtistRename(...).run()`（`src/server/wiring/artist-rename.js:117/180`），落盘走 `renameArtistFolderWithIdentity`（`artist-rename.js:168`）。
- 选名：`resolveStandardName(snapshot, identityRepo.nameSourceOrder())`（`artist-rename.js:103-114`）；本轮仅 Y 来源过闸，故取 Y 名，符合 `Y > D > P`。

### 3.2 前/后对比（`1098-batch-rename-y-name.test.mjs:37`）

| 前（P 名） | 后（Y 名） | 文件 |
|---|---|---|
| `Pixiv A` | `y_artist_a` | `yande.re 71 artist.jpg`、`yande.re 72 artist.jpg` |
| `Pixiv B` | `y_artist_b` | `yande.re 73 artist.jpg`、`yande.re 74 artist.jpg` |
| `Pixiv C` | `y_artist_c` | `yande.re 75 artist.jpg`、`yande.re 76 artist.jpg` |

断言结果：`before = ['Pixiv A','Pixiv B','Pixiv C']` → `after = ['y_artist_a','y_artist_b','y_artist_c']`；`result.renamed = 3`、`result.skipped = []`；每个目录内文件名保持不变；三个画师的 `currentName` 均以 `y_artist_` 开头。

### 3.3 边界（如实说明）

- 本项验证到「真实临时图库 + 生产重命名作业/重命名器」层，**不是**整机 server 启动后的 UI 点击验收；启动链的 Y 绑定由真实 `startup discovery`（`f.run()`）完成。
- 未对生产实例、真实站点或用户图库做任何操作。

## 4. 红 → 绿记录

- **红**：在仓库内隔离副本（`.tmp-red-1098`）把 5 个被改源文件还原为 `HEAD` 版本后运行 `1098-artist-links.test.mjs`，结果 **9 tests / 0 pass / 9 fail**，失败原因为 `fetchArtistLinks`/`fetchUser` 尚不存在（fixture `client[method].bind` 取到 `undefined`）。日志：`artifacts/closing-28/red-test.log`。隔离副本已删除，工作树未受影响。
- **绿**：
  - 新增两文件：`node --test tests/integration/identity/1098-artist-links.test.mjs tests/integration/identity/1098-batch-rename-y-name.test.mjs` = **10 tests / 10 pass / 0 fail**。
  - identity 1098 全组：`node --test "tests/integration/identity/1098-*.test.mjs"` = **59 tests / 59 pass / 0 fail**。
  - 全量：**2775 tests / 2774 pass / 0 fail / 1 skipped**（`artifacts/closing-28/full-test.log`）。

## 5. 门禁实跑

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1` | `tests 2775` / `pass 2774` / `fail 0` / `skipped 1` |
| `Get-ChildItem src,tests -Recurse -File` 超 20000 B 过滤 | `CODE_COUNT=0` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（统计：未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1974` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`（G 536，`functional_tests_executed: false`） |

## 6. 归属快照

`node tools/export-contract.mjs --seqs 1098 --out artifacts/closing-28/contract-snapshot.json`：

```text
SNAPSHOT modules=486 seq=274/1 missing=0 state=28
```

- `seqHave` 含 1098；`seqMissing` 为空。
- `state=28` 与既有状态持有者清单一致；本轮新增文件无 `@state-holder` 登记，也未新增全局/模块级可变状态。

## 7. 边界与未覆盖

- 未做生产站点真实联网抓取；集成用例使用本地 HTTP fixture。Wiki 解析只读取 `href` 属性，不执行页面脚本。
- 未改 seq 1098 原有登录实现；原有平台 1098 用例 29/29 通过。
- 未更新 `fill.json`/勾选表：按派单只写本报告，账目由主控收口时统一回填。
- 未提交 git。

## 8. 最高要求自证（第 2—5 项）

### 第 2 项 模块化

- **依赖单向**：identity → platform（`artist-links.js` 引 `profile.js`/`source-url.js`）；platform 不反向 import identity（全仓检索 0 命中）。
- **单一职责**：
  - `artist-record-links.js`：只回答「记录/页面里有哪些外链事实」；
  - `artist-links.js`：只回答「哪些外链是 Pixiv 账号/作品线索」；
  - `startup-discovery.js`：只回答「何时读记录、如何仲裁、是否自动绑定」；
  - `startup-identity.js`：只回答「经哪条端口/重试策略读链接与核账号」；
  - Y/D adapter：只回答「本站记录与 Wiki 页在哪个端点、返回什么」。

  移走任一问题，其余模块输出不失效（无共灭）。
- **组合优先**：0 新增 `extends`；`readArtistLinks`/`verifyPixivAccount` 由组合根注入，未用继承或覆写。
- **状态纪律**：新文件 0 `@state-holder`；快照 `state=28`，未新增未登记全局/模块级可变状态；新逻辑为纯函数或组合根闭包内局部变量。
- **20 KB**：最大改动文件 `startup-discovery.js = 13,943 B`；全部改动/新增代码文件 < 20,000 B；`CODE_COUNT=0`。

### 第 3 项 禁止补丁套补丁

- 外链提取只有 `artist-record-links.js` 一处权威实现；Pixiv 线索解释只有 `artist-links.js` 一处；绑定仲裁只有 `reconcileLinkCandidates` 一处。
- 未新增覆写、旁路、兼容层，未用后置迁移修缮基线；Y/D adapter 只提供各自端点事实，不复制仲裁规则。

### 第 4 项 禁止给不存在的东西加判定、校验

- 本轮删除两处多余判定：
  1. `discoverPendingIdentities` 中 `typeof readArtistLinks === 'function'` 的不可达守卫（唯一生产调用方恒传两依赖）；
  2. `verifyPixivAccount` 中调用方已用 `isCurrent()` 保证的重复检查，以及从未被读取的 `cancelled` 字段。
- 新增导出 `externalLinksOfHtml`、`recordUrlsOf`、`pixivClues`、`fetchArtistLinks` 均有实际调用方与用例；无无调用方公开面、无「以后可能」回退。

### 第 5 项 修改空间

- 纯函数模块小（980 B / 1,357 B），站点差异留在各自 adapter；新增来源只需补一个 `fetchArtistLinks` 与线索解释，不改仲裁主链。
- 同一事实只有一处表示：Pixiv UID 精确匹配复用 `pixiv-user-verdict.js`；重试分类复用 `shouldRetry`/`outcomeFromResponse`；绑定写入复用 `autoAssociate`/`writeBinding`，未另建第二套。
