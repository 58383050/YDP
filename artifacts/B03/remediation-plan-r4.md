# B03 代码二审 4 项阻断整改方案增补（r4）

## 0. 绑定与边界

- 本方案只针对 `artifacts/B03/code-second-review-r1.md` 的 **4 项阻断 R2C-01 / R2C-02 / R2C-03 / R2C-04**，是把已两审 PASS 的 `remediation-plan-r3.md`（R01—R19）承接本轮后的**增补**；r3 原件保留、不改一字。
- **绑定哈希**（见 §1.1，均由本席 `Get-FileHash` 自跑取得）：
  - 二审报告 `code-second-review-r1.md`：31,737 B / `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB`。
  - 代码候选 `candidates/m01-tree.txt`：4,132 B / `275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7`。
  - `remediation-plan-r3.md`：121,540 B / `12C17ABE87BE002BB4D6D7753F2038DCB3FEC48559C1E9E2B0008B7B745DD11C`，与派单一致，**未改动**。
  - `construction-plan.md`：59,964 B / `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD`；`fill.json`：194,675 B / `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB`。
- 本单**只出方案，不写任何产品代码**（AGENTS.md §7.3）。施工由主控另派编码席执行，方案两审 PASS 后方可动 `src/`/`tests/`。本单唯一落盘文件即 `artifacts/B03/remediation-plan-r4.md`。
- 判据最终回 `02_现行规则原件_已修正/`（GM_F01.json 等）。**本方案不重述规则原文**，凡需「规则是什么」只给编号与出处（§0.1）。方案只回答「放在哪个文件、怎么算、怎么验」。
- **本方案不作通过条件**。原件没写、需工程决定的一律标 `[选择]` 并给理由与替代方案（§3.2、§3.3、§4.1、§5.1）；`[选择]` 项不是验收判据，§6 的断言只验可观察行为/结构，不验存储拓扑（与 rule-table seq 550/551 的既有口径一致）。
- 本方案不把裁定/原文写宽一档；不新增界面入口判定；不连接生产实例。

### 0.1 判据出处（只回 02，不转述）

| 阻断 | 判据（回 02 原件，编号核对用） |
|---|---|
| R2C-01 | `02_现行规则原件_已修正/GM_F01.json` GM-243（seq 562，list[25]）、GM-005（seq 541，list[4]）；改名重算落点见 `artifacts/B03/rule-table.md` seq 556（GM-213）plan(2)、seq 562 plan。 |
| R2C-02 | GM-295（seq 564，list[27]）、GM-294（seq 563，list[26]）、GM-005（seq 541）；rule-table seq 564 plan(1)/plan(2)、seq 563 plan(3)、seq 550（GM-090）plan(2)。 |
| R2C-03 | 属 AGENTS.md 最高要求第 3、5 项与 r3 的 R13b 改法第 2 条，非 02 单条规则；错误码文案不改。 |
| R2C-04 | 属最高要求第 4 项与 `construction-plan.md` §12「不为将来可能要用预置」边界；非 02 单条规则。 |

---

## 1. 本席自跑实测事实（数字全部来自本席命令，不照抄一审/二审数字）

### 1.1 哈希 / 字节（PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`）

```
artifacts/B03/candidates/m01-tree.txt        4132 B  275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7
artifacts/B03/code-second-review-r1.md      31737 B  DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB
artifacts/B03/remediation-plan-r3.md       121540 B  12C17ABE87BE002BB4D6D7753F2038DCB3FEC48559C1E9E2B0008B7B745DD11C
artifacts/B03/construction-plan.md          59964 B  F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD
artifacts/B03/fill.json                    194675 B  3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB
```

r3 哈希与派单给定值逐字相同 → r3 原件未改动。

### 1.2 复现序列（本席以二审 §6.2 同一脚本，PowerShell here-string → `node --input-type=module` 自跑；SQLite `:memory:`）

```
E01a {"before":"WIKI_NEW","expected":"WIKI_NEW","actual":"WIKI_OLD"}
E01b {"expected":"Y_NAME","actual":"P_NEW"}
E02  {"formerAfterYRename":["Y_OLD"],"expectedFormer":["Y_OLD"],
      "actualHover":{"formerNames":[],"platformNames":["P_NEW","Y_NEW"]},
      "oldSearch":[{"artistId":1,"status":"confirmed","name":"Y_NEW"}],
      "names":[{Y_OLD kind:"platform" source:"p"},{P_OLD kind:"platform"},
               {Y_NEW kind:"current" source:"y"},{P_NEW kind:"platform"}]}
```

本席据此确认（二审 §3 现象成立，但数字为本席自跑）：
- E01a：改 P 显示名后标准名退回 `WIKI_OLD`；期望保持 `WIKI_NEW`。
- E01b：已登记 `Y_NAME`（无 y 账号）时改 P 名，标准名变 `P_NEW`；期望保持 `Y_NAME`。
- E02：Y 改名后 `formerNames=["Y_OLD"]` 成立；P 两次改名后 `formerNames=[]`，`Y_OLD` 行 `kind:"platform" source:"p"`（被覆盖），检索仍命中。**注意**：`oldSearch` 命中在改前改后都成立，不是本缺陷的 discriminating 断言；真正要打红的是 `formerNames` 退化为 `[]` 与标准名回退/降级。故回归用例必须断言 `hoverNames().formerNames` 与 `currentName()`，不能只测 `resolveStandardName` 纯函数，也不能只测「搜索命中」。

### 1.3 grep 级结构事实（本席 `Select-String` / Grep 工具，`src/server/identity/*.js`、`src/web`、`tests`）

```
account_not_found = 2 处   account-guard.js:6；binding.js:255
artist_not_found  = 3 处   binding.js:20 / 58 / 90
name_not_found    = 2 处   names.js:73 / 84
candidate_not_found = 2 处 binding.js:171 / 191      ← 同语义存在性判定的同类重复
uiState      : src=2 命中（store.js:4 定义、store.js:13 toggle）/ tests=0 命中
filterMode   : src=1 / tests=0        （仅定义）
searchDraft  : src=1 / tests=0        （仅定义）
scroll       : src=1 / tests=0        （仅定义）
overlay      : src=1 / tests=0        （仅定义）
togglePanel  : src=4 / tests=0        （AppBar.vue:3/8/12 + store.js:12；有真实消费者）
panelOpen    : src=2 / tests=0        （store.js:5/13，被 togglePanel 使用）
```

`account-guard.js:4-8` 已有 `requireAccount(repo, accountId)`（`getAccount` + `notFound('account_not_found')`）；`binding.js:254-255` 的 `restoreAccount` 复制了同一段。`binding.js:229/239`、`names.js:38` 已在用 `requireAccount`。

---

## 2. 落点总览（文件 : 行级职责）

改前行号取自当前候选（本席逐文件读得），改后由编码席按职责落位；`m01-tree.txt` 是候选登记，编码阶段按项目规定重算并重绑定，本单不改它。

| 文件 | 改前落点 | 改后职责 | 对应阻断 |
|---|---|---|---|
| `src/server/db/migrations/001_identity.sql` | `artist` :2-6；`artist_name` :7-17（`kind` CHECK :11-12、UNIQUE(artist_id,name) :16） | 一次成型加 `artist.source_names` 列；收窄 `artist_name.kind` 取值；加 `current` 部分唯一索引 | R2C-01/02 |
| `src/server/identity/repository.js` | :53-58 `listNames`、:59-62 `currentName`、:63-67 `getName`、:68-77 `addName`、:78-87 `upsertPlatformName`、:88-98 `setCurrentName`、:103-113 `searchArtists` | `upsertPlatformName`→`ensureName`（绝不回写既有行）；新增 `setSourceNames`/`setSourceName`/`currentSourceNames`；其余 SQL 不动 | R2C-01/02 |
| `src/server/identity/names.js` | :16-25 `applyArtistNames`、:36-57 `renamePlatformAccount`（:41-54 重算）、:92-104 `hoverNames` | 两条写入路径统一走 `currentSourceNames()` 重算；`hoverNames`/`searchArtists`/`falsifyAlias`/`restoreAlias`/`renameArtist` 主体不动 | R2C-01/02、R2C-03 |
| `src/server/identity/account-guard.js` | :4-8 `requireAccount` | 增 `requireArtist`/`requireName`/`requireCandidate`；四个 `_not_found` 码各 1 处 | R2C-03 |
| `src/server/identity/binding.js` | :20/58/90 `artist_not_found`、:171/191 `candidate_not_found`、:252-262 `restoreAccount` | `restoreAccount` 改指 `requireAccount`；6 处重复判定改指对应 guard | R2C-03 |
| `src/web/shell/store.js` | :4-10 `export const uiState`、:12-14 `togglePanel` | 撤 `export`、删 4 个无消费者字段；保留 `panelOpen`+`togglePanel` | R2C-04 |
| `tests/integration/identity/names.test.js` | :14-25（541 用例的 `kind` 断言）、其余领域用例 | 加 E01a/E01b/E02 三个连续操作回归用例；改 :19-21 的 `kind` 断言 | 验收 |
| `tests/integration/identity/schema-negative.test.js` | 已有 `scan()` 枚举助手 | 加 R2C-03 错误码各 1 处、R2C-04 公开面/字段 0 命中的负向断言 | 验收 |

`src/server/artist-panel/query.js:17`、`conflicts.js:11` 经 `repo.currentName()` 取名，接口不变，无需改动。`001_identity.sql:52` 的 `identity_event.kind`、`003_account_health.sql:10` 的 `kind`、`002_attribution.sql:12` 的 `kind` 是**别的表**，本轮一律不动（§2.1）。

---

## 3. R2C-01 / R2C-02：名称域统一当前来源名读取、历史保留与重算

### 3.1 根因（回 02，不重述）

- R2C-01：`applyArtistNames(names.js:16-25)` 用调用方传入的 `sources` 快照 `resolveStandardName(sources)` 直接定标准名，但该「各来源当前名」**没有权威持久化**；`renamePlatformAccount(names.js:46-54)` 改从「名称列表第一条未证伪 ywiki 行」＋「账号行 display_name」两条不同事实重建，前者混入 `former` 旧 YWiki 名，后者丢掉 `applyArtistNames` 已登记但尚无账号行的来源名（E01b）。同一来源「当前名」在两条写入路径按不同事实重建 → 违反第 1、5 项。
- R2C-02：`artist_name` 的**互斥 `kind`** 同时被赋予两个事实——「曾为标准名(former)」与「平台使用此名(platform)」；而「平台使用此名」本就由 `account.display_name`（绑定表）承载，`hoverNames.platformNames` 正是从绑定表读。第二处表示是冗余，`upsertPlatformName(repository.js:78-87)` 还把既有 `former` 行 `UPDATE ... SET kind='platform', source=?`（覆盖 `source` 且抹掉 `former`），随后 `hoverNames` 只认 `former` 行，历史身份消失 → 违反第 1、5 项，也触犯第 3 项「同一事实单一权威」。

修法方向：**把「各来源当前名」收敛成一个权威持久化事实供两条写入路径统一读取；把「平台使用此名」从 `artist_name.kind` 中彻底移除，令「曾为标准名」与「平台使用此名」分别落在别名表与绑定表两个互不覆盖的位置。**

### 3.2 `[选择]` schema 在既有 001_identity.sql 一次成型（禁止后置迁移）

现状 `UNIQUE(artist_id, name)`（一行一名）＋互斥 `kind` 决定无法在同一行同时表达「曾为标准名」与「平台使用此名」，且改名重算需要的「各来源当前名」根本无处可读。本工程是零基线新工程、基线一次性由 001 定义，**不允许用 005/006 或 ALTER 事后修缮**，故改造只在 `001_identity.sql` 内一次成型：

1. **`artist` 增一列** `source_names TEXT NOT NULL DEFAULT '{}'`：JSON 对象，键取 `ywiki/y/d/p`，值为对应 **`artist_name.id`**（不是名字字符串）。这是「各来源当前名」的唯一权威事实，存 id 引用而非字符串 → 不与 `artist_name.name` 重复表示同一事实（第 5 项）。`createArtist()` 的 `INSERT INTO artist (status) VALUES (?)` 靠 DEFAULT 生效，无需改。
2. **`artist_name.kind` 收窄**：CHECK 由 `('current','former','platform','alias')` 改为 `('current','former','alias')`，删去 `platform` 取值（`platform` 事实回归绑定表，别名表不再重复表达）。`UNIQUE(artist_id, name)` 保留，`source` 列保留为**不可变出处**（72 要求「原始来源…不删除」；`names.test.js:39` 断言 `falsified.source==='manual'`，故本轮起 `source` 只在新行 INSERT 时写、绝不 UPDATE）。
3. 加部分唯一索引 `CREATE UNIQUE INDEX artist_name_one_current ON artist_name(artist_id) WHERE kind='current'`：把「至多一个当前标准名」交由 schema 保证（当前 `currentName()`/`setCurrentName()` 靠查询约定，未由约束挡住）。

- **理由**：两个事实（曾用标准名 / 平台使用此名）本就不应由同一列表达——后者已在绑定表，别名表只需表达标准名生命周期 `current/former/alias`。把冗余取值删掉、把来源当前名收成单一列，是同时满足第 3（单一权威）、第 5（不重复表示）且改动半径最小的方案；JSON 列沿用本仓既有 `account.binding_evidence TEXT ... '[]'` 的「仓储层 encode/decode」模式（R05）。
- **替代方案（不取）**：
  - (a) 用四个独立布尔/标志列（`is_current`/`is_former`/`is_source_current`…）替换 `kind`：仍需另设「各来源当前名」映射，且会改动 `listNames/getName/currentName` 的 SELECT 列与 `names.test.js`、`transaction.test.js` 里所有 `r.kind`/`n.kind` 断言，半径更大，第 5 项更差。
  - (b) 另建 `artist_source_name` 映射表：被「不许另加名称表、覆盖层」排除，且等于把名字事实拆成第二套登记。
  - (c) 把四个来源当前名做成 `artist` 上四个 FK 列：与所选等价但列更多、扩展性差；JSON 单列更省。
  - (d) 只改 `upsertPlatformName` 不覆盖 `kind`（不改 schema）：能修 R2C-02，但 `kind='platform'` 冗余表示与「各来源当前名无处可读」仍在，R2C-01 无法统一读取，故不取。
- **不做的**：不建迁移、不建覆盖层、不建兼容分支、不为旧数据补历史；`identity_event.kind` 等别表列不动。

### 3.3 `repository.js` 行级改法与「怎么算」

所有列清单、JSON 编解码只在仓储（R05）；`artist_name` 仍是唯一写者。

- `:78-87 upsertPlatformName` → 改名 `ensureName(artistId, name, source)`：
  - 按 `(artist_id, name)` 查行；**命中即原样返回 id，绝不 UPDATE**（不改 `kind`、不改 `source`、不改 `is_falsified`）；未命中才 `INSERT ... kind='alias', source=?`（默认 alias，出处一次写入）。这一步是 R2C-02 的「更新语义」根修：`former` 行被平台同名采用时保持 `former`。
- 新增 `setSourceNames(artistId, snapshot)`（**replace**，供 `applyArtistNames`）：
  - 遍历 `snapshot` 的 `ywiki/y/d/p` 键，对每个 `name` 调 `ensureName` 取 `id`；组装 `{key: id}`；`UPDATE artist SET source_names=? WHERE id=?`（JSON.stringify）。缺失键即不写入 → 对应来源当前名为空。
- 新增 `setSourceName(artistId, source, name)`（**merge 一键**，供 `renamePlatformAccount`）：
  - `ensureName` 取 `name` 的 id → 读现有 `source_names` JSON → 置 `[source]=id` → 写回。只动这一个来源，其余来源的当前名保持不变（E01a/E01b 的关键：ywiki/y 不被 P 改名抹掉）。
- 新增 `currentSourceNames(artistId)`（**唯一权威读取**）：
  - 读 `artist.source_names` → 对每个键用 `getName(id)` 解析；**跳过 `is_falsified=1` 的行**（对齐 72「证伪退出」与旧 `ywiki` 查询的 `!is_falsified`）；返回 `{ywiki, y, d, p}`，缺失/证伪为 `null`。
- `:88-98 setCurrentName`：保留「旧 current → former、目标行 → current、`is_falsified=0`」语义。补两点：目标行经 `ensureName` 保证存在（不再复用 `upsertPlatformName`）；被 demote 的旧 `current` 置 `kind='former'` 后**不再被任何来源写入改回**（`ensureName` 不 UPDATE）。`source` 仅在 INSERT 新行时设定，`setCurrentName` 不再 `UPDATE ... source=?`（保护 72 出处）。
- `:53-58 listNames`、`:59-62 currentName`、`:63-67 getName`、`:68-77 addName`、`:99-101 setAliasFalsified`、`:103-113 searchArtists`：**SELECT/逻辑不变**（`kind` 列保留、`searchArtists` 仍「全 kind、排除已证伪」），故 `query.js`、`conflicts.js`、多数既有测试零改动。

### 3.4 `names.js` 两条写入路径的统一「怎么算」

`resolveStandardName`（:7-13，纯函数 Y>D>P、ywiki 优先）**判定本身正确，不改**；改的是它的**输入来源**，令两条路径都读 `currentSourceNames()` 这一处事实。

**`applyArtistNames(repo, artistId, sources)`（:16-25）——读哪个事实／顺序／写入什么**
1. `repo.transaction(...)`（沿用 R06 唯一事务原语）。
2. 按 `ywiki→y→d→p` 顺序取 `sources` 中真值键成 `snapshot`（现有循环顺序不变）。
3. `repo.setSourceNames(artistId, snapshot)`：一次写定「各来源当前名」＋ `ensureName` 保证每个平台名作为可检索别名入表（541 的「各平台名全部作为别名保留」）。
4. `const standard = resolveStandardName(repo.currentSourceNames(artistId))` —— **与改名路径同一读取**，不再用临时 `sources`。
5. `if (standard.name) repo.setCurrentName(artistId, standard.name, standard.source)`。
6. 返回 `standard`。

**`renamePlatformAccount(repo, accountId, newName)`（:36-57）——读哪个事实／顺序／写入什么**
1. `repo.transaction(...)`；`const account = requireAccount(repo, accountId)`（R2C-03 后统一）。
2. `oldName = account.display_name`；`repo.updateAccount(accountId, { displayName: newName })`（556：账号 ID 不变、只改显示名）。
3. 历史别名保留：`if (oldName && oldName!==newName && !repo.listNames(artistId).some(n=>n.name===oldName))` 才 `repo.addName({ kind:'former', source:account.platform })`。该守卫保留原语义，不新增判定。
4. `repo.setSourceName(artistId, account.platform, newName)`：只更新本平台来源的当前名（merge），**不碰 ywiki/y/d**。
5. **删去 :46-54 的「第一条 ywiki 行」与「账号行 byPlatform」重建**；改为 `const standard = resolveStandardName(repo.currentSourceNames(artistId))`。
6. `if (standard.name) repo.setCurrentName(artistId, standard.name, standard.source)`。
7. 返回 `{ account: repo.getAccount(accountId), standardName: repo.currentName(artistId) }`。

**`hoverNames(repo, artistId)`（:92-104）不改**：`formerNames` 仍取 `kind==='former' && !is_falsified`（别名表），`platformNames` 仍取 `listAccounts` 的 `display_name`（绑定表），空值不入结果。因 `ensureName` 不再把 `former` 覆写成 `platform`，E02 的 `Y_OLD` 行始终是 `former`，悬停自然恢复 `["Y_OLD"]`；**不在 `hoverNames` 硬拼任何本例字符串**。

**`renameArtist`（:28-33）不改**：它是 563 的人工标准名直设，仍 `setCurrentName(newName, source)`；不写 `source_names`（与现状一致：人工改名不参与来源重算输入）。`searchArtists`、`falsifyAlias`、`restoreAlias` 仅按 R2C-03 把 `getName+notFound` 换 `requireName`（§4）。

### 3.5 既有测试影响（功能完整，不丢 seq 覆盖）

- `names.test.js:19-21` 的 `kinds.filter(k=>k==='platform'||k==='current').length===3` 会因 `platform` 取值消失而失败 → 改为断言 `kind==='current'` 恰 1 行、`listNames(artistId).length===3`，三个名字仍各自 `searchArtists` 命中（541 判据不变，验可观察行为而非 kind 枚举）。
- `names.test.js:31/55/93/94/130`、`transaction.test.js:67/82` 的 `addName({kind:'former'|'alias'})` 取值仍合法（都在新 CHECK 内），**不需改**；`transaction.test.js:22` `r.kind` 形状断言、`schema-negative.test.js:111` `columns('artist_name').includes('kind')` 仍成立，**不需改**。
- `_fixture.js`、`repository.test.js`、`routes.test.js`、`query.js`、`conflicts.js` 零改动。
- 新增 3 个回归用例落 `names.test.js`（§6.1），不改纯函数 `tests/unit/identity/names.test.js`（该纯函数测试保留）。

### 3.6 自证（逐条不违反第 2—5 项）

- **第 2 项 模块化**：改动全在 `db/migrations/001_identity.sql`（数据层）＋ `repository.js`（唯一写者）＋ `names.js`（领域）三层，依赖方向不变（web→routes→领域→repository→db）；`currentSourceNames` 是仓储读、领域可直接内存库脱离 UI 测试；无新增跨层 import。
- **第 3 项 禁止补丁套补丁**：当前 `grep` 事实——`artist_name.kind` 一条互斥列同时写 `former`(:43 addName)、`platform`(:82/:86 upsert)、`current`/`former`(:92/:94 setCurrentName)，且 `upsertPlatformName`(:81-82) 对既有行 `UPDATE SET kind='platform'` 覆盖前一事实；改后 `kind` 只表达标准名生命周期、`ensureName` **0 处 UPDATE 既有行**，「各来源当前名」1 处（`artist.source_names`）、重算 1 处（`currentSourceNames`）。无覆写链、无旁路、无兼容层、无后置迁移。
- **第 4 项 不给不存在的东西加判定**：不为「尚无账号的来源名」另建对象，`applyArtistNames` 本来就接收该快照；不写不可达分支；`setSourceName` 只对真实存在的来源键操作，`currentSourceNames` 对缺失/证伪键返回 `null`（沿用 `resolveStandardName` 既有空值语义，非新回退）。
- **第 5 项 修改空间 / 同一事实不重复**：改前 `kind` 一处冗余表达「平台使用此名」（与 `account.display_name` 重复）、「各来源当前名」在两条路径各自重建（E01a 第一条 ywiki 行、E01b 账号行）＝同一事实多处表示。改后「各来源当前名」只在 `artist.source_names` 一处，「平台使用此名」只在绑定表一处，「曾用标准名」只在 `artist_name.kind='former'` 一处；新增一个来源只改键集合，不动重算逻辑。`grep` 级预期：改后 `kind='platform'` 在 `src/` 命中 **0**（改前 `repository.js:82/86` 2 处写入 + `001_identity.sql:12` 1 处枚举）；`resolveStandardName(` 在 `names.js` 仍恰 **2 处**（:21、:53），但两处入参同为 `currentSourceNames()`。

---

## 4. R2C-03：账号存在性守卫收口

### 4.1 `[选择]` 收口范围与文件

收口到**既有** `src/server/identity/account-guard.js`（R13b 建立的中性守卫模块，已被 `binding.js`、`names.js` 单向 import，无环）。不新建错误框架、不新建补丁文件、不加外层预检；`errors.js` 的 `badRequest/notFound` 构造保持集中、文案不变。

- **理由**：该模块本就是「消除 binding↔names 循环」的中性存在性判定点，把四个同语义守卫并列放此最省改动、且不新增 import 边。
- **替代方案（不取）**：(a) 分别在各文件内就地改「一行」——仍是同一规则多实现，违反第 3 项；(b) 新建 `guards.js` 并改所有 import——新增文件与改图，半径更大。
- `[选择]` 收口范围：除派单点名的 `account_not_found`/`artist_not_found`/`name_not_found` 外，**一并收 `candidate_not_found`**（本席自跑 `candidate_not_found = 2 处`，`binding.js:171/191`，与另三个完全同语义）。理由：第 3 项要求「同一业务规则只有一个权威实现」，留下 2 处重复会复现二审对 R13b 的同类判定。替代方案＝只收派单点名的三个码（半径略小但留一处同类重复，不取）。
- `[选择]` 文件名保留 `account-guard.js`（不改名）：理由＝避免改 `m01-tree.txt` 与全部 import 边，第 5 项更优；替代方案＝改名 `guards.js`（语义更贴切但牵动更多文件，不取）。本模块注释改为「身份域存在性守卫」以名实相符。

### 4.2 落点与「哪些调用方改指向它」

`account-guard.js` 增四个并列函数，每个只做 `repo.get*()` + `notFound('<x>_not_found')` 并返回该行，错误码字面量各出现一次：

| 函数 | 码 | 改后调用方（改指向它） | 改前重复点 |
|---|---|---|---|
| `requireAccount`（已有 :4-8） | `account_not_found` | `binding.js:229/239`（已在用）、`names.js:38`（已在用）、**`restoreAccount` 新增** | `binding.js:255` 1 处复制 |
| `requireArtist`（新增） | `artist_not_found` | `binding.js:20`（setArtistSelection）、`:58`（confirmArtist）、`:90`（writeBinding） | 3 处 |
| `requireName`（新增） | `name_not_found` | `names.js:73`（falsifyAlias）、`:84`（restoreAlias） | 2 处 |
| `requireCandidate`（新增） | `candidate_not_found` | `binding.js:171`（confirmCandidate）、`:191`（denyCandidate） | 2 处 |

`restoreAccount(binding.js:252-262)` 的 `:254-255` 两行 `const account = repo.getAccount(accountId); if (!account) throw notFound('account_not_found');` → 改为 `const account = requireAccount(repo, accountId);`，其后 `account.artist_id` 用法不变。其余 6 处把「`get*()` + `if(!x) throw notFound(...)`」整段替换为对应 `require*` 调用（返回的 row 继续被下文使用，如 `candidate`/`row`，不重复再查）。`requireCandidate` 需沿用 `getCandidate` 的 evidence 解析（仓储已解析，直接返回）。

**「怎么算」**：`requireX(repo, id)` = `const x = repo.getX(id); if (!x) throw notFound('x_not_found'); return x;`。四个码的 404 语义、status、`err.status??500` 映射全部不变（R13b「改后错误构造 1 处、存在性判定 1 处」在本轮真正落地）。

### 4.3 静态 / 结构 / 负向断言（落 `tests/integration/identity/schema-negative.test.js`，复用其 `scan()` 枚举助手）

- 正向结构断言：对 `src/server/identity/*.js` 逐文件读文本，`account_not_found|artist_not_found|name_not_found|candidate_not_found` 各 **恰 1 命中**，且 4 个命中文件全为 `account-guard.js`。
- 负向断言：`scan(/notFound\('account_not_found'\)/, ['src/server/identity/binding.js'])` → `[]`（`restoreAccount` 不再本地抛）；`scan(/getAccount\([\s\S]*?notFound\('account_not_found'\)/, ['src/server/identity'])` → `[]`。
- `tests/unit/identity/import-graph.test.js` 既有 4 个断言（无环、`names.js` 不 import `binding.js`、`binding→conflicts` 单向）保持，作为「新增 guard 未引入环」的结构回归，不改。

### 4.4 自证（逐条不违反第 2—5 项）

- **第 2 项**：`account-guard.js` 仍只 import `errors.js`，`binding`/`names` 单向指它，图无环；守卫是领域层，可脱离 UI 测。
- **第 3 项**：`grep` 事实——改前 4 个码共 **9 处**（2/3/2/2，见 §1.3），`restoreAccount` 是 `getAccount+notFound` 的第二套实现；改后 **4 处**（各 1，全在 `account-guard.js`），`ensureName` 式覆写/兼容层 0。无新增错误框架、无补丁文件、无外层预检。
- **第 4 项**：四个守卫的返回行都被真实调用方消费（`account.artist_id`、`row.name`、`candidate.evidence`），非无调用方公开面；不新增不可达分支，不重复校验上层已保证的不变量。
- **第 5 项**：`grep` 事实——改后 `getAccount/getArtist/getName/getCandidate` 的「`!x` 判定」在 `src/server/identity` 命中 **0**（改前 9 处 `notFound` 各伴一处判定）；将来新增实体只加一个并列守卫、不动 `errors.js` 与各调用方判定逻辑。一处小改动只触一个文件。

---

## 5. R2C-04：store.js 收窄公开面与无消费者状态

### 5.1 `[选择]` 改法（全部在既有 `src/web/shell/store.js` 内）

- 撤 `uiState` 的 `export`：`export const uiState = Vue.observable({...})` → 模块内 `const uiState = Vue.observable(...)`（公开面收窄，状态保持模块内部）。
- 删 4 个**零消费者**字段：`filterMode`、`searchDraft`、`scroll`、`overlay`（本席 `Select-String` 各 src=1「仅定义」/tests=0，见 §1.3）。
- 保留 `panelOpen` 与 `export function togglePanel()`：`togglePanel` 有真实消费者 `src/web/shell/AppBar.vue:3/8/12`（本席 src=4 命中），`panelOpen` 被 `togglePanel` 使用；删它们会删掉一条真实消费链，且属「为收口提前动界面」，不在本项范围（二审 §3「本项不要求为收口而现在实现 M5」）。
- **理由**：最高要求第 4 项要求「不放无调用方公开面、不为『以后可能』写回退」；`uiState` 的公开导出与 4 个字段正是「连测试消费者都没有」的预置状态。收窄到模块内 + 删死字段是最小改动；消费者与其所需状态在实际建面（M5）时一同落地。
- **替代方案（不取）**：(a) 保留 `export`、只删 4 字段——公开面仍在，不满足第 4 项；(b) 连 `panelOpen`/`togglePanel` 一起删——删掉 AppBar 的真实消费者、牵动 `.vue`、属提前实现 M5 边界外；(c) 造空壳调用或假测试给 4 字段「制造消费者」——派单明禁，且是无调用方公开面的反面。
- `[选择]` 保留 `Vue.observable` 包装：理由＝`panelOpen` 仍被 toggle，去掉需连 `import Vue` 一起删、改变 M5 将来要绑定的响应式契约，改动更大且与本阻断无关；替代方案＝改模块内 `let panelOpen=false` 纯布尔（行为等价、依赖更少，但改了 import 与响应式面，不取）。此项同样不是验收条件。
- **不做的**：不提前实现 M5 界面、不建新 UI 文件、不加测试桩消费者、不删「本阶段已有直接领域验收调用」的名称函数（二审 §5 对 NF-04 的保留裁定）。

### 5.2 静态 / 结构 / 负向断言（落 `tests/integration/identity/schema-negative.test.js`，复用 `scan()`）

- `scan(/export\s+const\s+uiState/, ['src/web'])` → `[]`。
- `scan(/\b(filterMode|searchDraft|scroll|overlay)\b/, ['src/web'])` → `[]`。
- `scan(/\buiState\b/, ['src/web'])` → `['src/web/shell/store.js']`（仅模块内 1 文件、无外部 import）。
- `scan(/\b(uiState|filterMode|searchDraft|scroll|overlay)\b/, ['tests'])` → `[]`（负向：没有为收口制造测试消费者/假测试）。

### 5.3 自证（逐条不违反第 2—5 项）

- **第 2 项**：只改 `src/web/shell/store.js` 单文件，web 仍不 import server（一审/二审已核 0 命中），依赖单向不变。
- **第 3 项**：删冗余状态、不新增覆盖层/兼容分支；`togglePanel` 仍是唯一开合实现点。
- **第 4 项**：`grep` 事实——改前 `uiState` src=2（导出定义 + 内部使用）/tests=0，4 字段各 src=1/tests=0；改后 `export const uiState` **0**、4 字段 **0**、`uiState` 仅 store.js 内 1 文件、`tests` 命中 **0**。无无调用方公开面、无假消费者、无不可达分支。
- **第 5 项**：`grep` 事实——改后 `store.js` 公开导出由 2（`uiState`+`togglePanel`）收为 **1**（`togglePanel`），字段由 5 收为 **1**（`panelOpen`）；M5 需要新状态时只在此一处加字段并恢复导出，不牵动其它文件。

---

## 6. 验收断言（可执行、可复现）：改后哪条命令、期望输出什么

工程统一测试命令（不改脚本，沿用 `package.json` 的 `test`）：
`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → 期望 **fail 0、exit 0**，含 §6.1 新增 3 用例与 §6.2 静态断言全部 pass。

### 6.1 三个领域回归用例（落 `tests/integration/identity/names.test.js`，覆盖连续操作序列）

新增 `import { writeBinding, applyAccountChange } from '../../../src/server/identity/binding.js';`（或用 `_fixture.js` 的 `seedBinding`，它已封装 `writeBinding`；测试夹具 `identityFixture(t)` 沿用）。三段均用 `repo.transaction` 包裹的领域函数，走真实内存库，不只测 `resolveStandardName` 纯函数参数优先级：

```js
// E01a：WIKI_OLD→WIKI_NEW 后再改 P 显示名，标准名不回退
test('R2C-01 E01a 更新 YWiki 后再改平台名，标准名保持最新 WIKI_NEW', (t) => {
  const { repo } = identityFixture(t);
  const a = repo.createArtist();
  const p = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_OLD' }).account.id;
  applyArtistNames(repo, a, { ywiki:'WIKI_OLD', p:'P_OLD' });
  applyArtistNames(repo, a, { ywiki:'WIKI_NEW', p:'P_OLD' });
  assert.equal(repo.currentName(a), 'WIKI_NEW');                       // 前置
  applyAccountChange(repo, p, { displayName:'P_NEW' });                // 连续操作
  assert.equal(repo.currentName(a), 'WIKI_NEW');                       // 期望（改前 WIKI_OLD）
  assert.deepEqual(searchArtists(repo,'WIKI_OLD').map(r=>r.artistId), [a]); // 历史别名仍可检索
});

// E01b：已登记 Y_NAME（无 y 账号）时改 P 名，标准名不降级
test('R2C-01 E01b 来源名已登记但无账号时改平台名，标准名保持 Y_NAME', (t) => {
  const { repo } = identityFixture(t);
  const a = repo.createArtist();
  const p = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_OLD' }).account.id;
  applyArtistNames(repo, a, { y:'Y_NAME', p:'P_OLD' });
  assert.equal(repo.currentName(a), 'Y_NAME');                         // 前置
  applyAccountChange(repo, p, { displayName:'P_NEW' });
  assert.equal(repo.currentName(a), 'Y_NAME');                         // 期望（改前 P_NEW）
});

// E02：Y 改名→P 临时采用其旧名→P 再改名，悬停仍保留曾用标准名
test('R2C-02 E02 三次改名序列后曾用标准名不被平台同名写入抹掉', (t) => {
  const { repo } = identityFixture(t);
  const a = repo.createArtist();
  const p = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_OLD' }).account.id;
  const y = writeBinding(repo, { artistId:a, platform:'y', accountUid:'y-1', displayName:'Y_OLD' }).account.id;
  applyArtistNames(repo, a, { y:'Y_OLD', p:'P_OLD' });
  applyAccountChange(repo, y, { displayName:'Y_NEW' });
  assert.deepEqual(hoverNames(repo,a).formerNames, ['Y_OLD']);        // 前置成立
  applyAccountChange(repo, p, { displayName:'Y_OLD' });                // 平台临时采用同名
  applyAccountChange(repo, p, { displayName:'P_NEW' });                // 再改名
  assert.equal(repo.currentName(a), 'Y_NEW');
  assert.deepEqual(hoverNames(repo,a).formerNames, ['Y_OLD']);        // 期望（改前 []）
  assert.deepEqual(hoverNames(repo,a).platformNames, ['P_NEW','Y_NEW']);
  assert.deepEqual(searchArtists(repo,'Y_OLD').map(r=>r.artistId), [a]); // 旧名仍检索命中
});
```

- 改后命令：`node --test tests/integration/identity/names.test.js` → 期望这 3 个 `test(` 全 pass，且 `tests/unit/identity/names.test.js` 的纯函数用例不受影响仍 pass。
- 改后重跑 §1.2 同一 §6.2 脚本，期望：`E01a actual='WIKI_NEW'`、`E01b actual='Y_NAME'`、`E02 actualHover.formerNames=['Y_OLD']`（`oldSearch` 命中同改前后，不作为通过依据）。
- **负向补充**：E02 断言里显式断言 `formerNames` 不等于 `[]`；三段都断言 `currentName`/`formerNames` 可观察结果，不验存储拓扑（不写 `kind`/`source_names` 内部值），符合「方案不把工程选择写成验收条件」。

### 6.2 静态 / 结构 / 负向断言落点与命令

| 项 | 落点文件 | 命令 | 期望输出 |
|---|---|---|---|
| R2C-03 错误码各 1 处 | `schema-negative.test.js` | `node --test tests/integration/identity/schema-negative.test.js` | pass；断言四码各 1 命中、全在 `account-guard.js`；`binding.js` 内 `notFound('account_not_found')` 0 命中 |
| R2C-03 结构无环 | `import-graph.test.js`（既有 4 断言不改） | `node --test tests/unit/identity/import-graph.test.js` | 4/4 pass |
| R2C-04 公开面/死字段 0 命中 | `schema-negative.test.js` | `node --test tests/integration/identity/schema-negative.test.js` | pass；`export const uiState` 0、4 字段 0、`uiState` 仅 store.js 1 文件、`tests` 0 命中 |
| 复现核对（结构事实，数字以本席命令为准） | — | PowerShell `Select-String -Path "src/server/identity/*.js" -Pattern "_not_found"` | 改后 4 命中（account/artist/name/candidate 各 1，全在 `account-guard.js`）；改前为 9（2/3/2/2） |
| 复现核对（UI 事实） | — | PowerShell `Select-String -Path "src/web/**/*","tests/**/*" -Pattern "uiState\|filterMode\|searchDraft\|scroll\|overlay"` | 改后仅 `uiState` 在 store.js 命中、`tests` 0、4 字段 0 |
| 全量回归 | — | `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | fail 0、exit 0 |
| 既有机械校验（不改逻辑） | — | `node tools/verify-batch-plan.mjs` / `node tools/verify-schedule.mjs` / `node tools/verify-batch-table.mjs B03` | 末行分别 `PASS V1–V7` / `PASS SCHEDULE` / `PASS BATCH-TABLE B03`（只核覆盖性，不替代功能） |

> 说明：按 AGENTS.md §5「重审触发线」，本轮施工会改 `src/`、`tests/`、`001_identity.sql`（内容层），`m01-tree.txt` 须在编码阶段重算并重绑定；`fill.json` 判定字段、`rule-table.md`、`r3`、`construction-plan.md` 本轮一律不改。本方案中的 `[选择]` 不进入任何断言。

---

## 7. 本轮不处理（单列，避免修改半径扩散）

| 项 | 来源 | 不处理原因 |
|---|---|---|
| NF2-01 | 二审 §4：r3 :725 承诺的 R14 删除符号承接断言未写入 `schema-negative.test.js` | 删除本体已可核实、符号确已不存在；补计划措辞会反向添加无调用方产品面，属记录层文字，不进改法。 |
| NF2-02 | 二审 §4：方案 :315 路由 grep / :436 deepEqual(keys) grep 范围写宽 | 取证命令范围问题，合法命中与被清理对象不同，不构成产品缺陷，不改代码。 |
| NF2-03 | 二审 §4：方案 :341/:659/:669 平台改名审计事件表述、`transaction.test.js:43-61` 实为插名失败触发 | 02 的 GM-213 未要求新增改名审计事件；不借方案措辞强加新规则。事务与插名失败回滚已有反向构造证据。 |
| NF2-04 | 二审 §4：`binding.js:83` 注释仍枚举界面入口①② | 注释文字差异，未生成第三入口/第二套写入；不扩大为业务阻断。 |
| seq 552 归属差异 | 二审 §6.4 挂账 | 一审已登记为归属差异挂账，非阻断、未写已实现；本轮不动判定字段。 |
| `identity_event` 未登 §4 | 已知挂账 | 登记/文面问题，非产品行为缺陷。 |
| `/api/health` 未登 §5.1 | 已知挂账 | 同上。 |
| seq 539 触发面 | 已知挂账 | 触发面验收属后续界面/调度批，本轮不动。 |
| 用例名宽于实现 | 已知挂账 | 用例命名问题，不借本轮改 `tests` 命名扩大半径（本轮只加 3 个回归用例与静态断言，不改既有用例名）。 |

以上均只在派单指定的 4 项阻断范围内施工；任何一项若被塞进改法都会把修改半径扩散到记录层/未决挂账，违反最高要求第 5 项与「本轮不处理」约束。二审结论中的非阻断项与已知挂账由后续批次按各自登记收口，本方案不宣布其已锁定或已实现。

---

## 8. 五项逐条表态（针对本方案的设计，按方案施工后成立）

| # | 最高要求 | 表态 | 一句理由 |
|---|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **PASS** | R2C-01/02 用 E01a/E01b/E02 三个连续操作回归用例覆盖 GM-005/243/294/295 的跨操作行为，R2C-03/04 给静态与负向断言；既有用例与纯函数用例全部保留，seq 集合不减少。 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **PASS** | 改动限于 sql/repository/names/account-guard/binding/store 既有分层，import 图无环、web 不依赖 server，领域用例直接内存库运行不靠 UI。 |
| 3 | 禁止补丁套补丁：同一规则单一权威，不覆写/旁路/兼容层/后置迁移 | **PASS** | 「各来源当前名」收成 `artist.source_names` 一处、重算收成 `currentSourceNames()` 一处、`ensureName` 不再 UPDATE 既有行、4 个错误码各 1 处；schema 只在 001 一次成型，无迁移/覆盖层/兼容分支。 |
| 4 | 禁止给不存在的东西加判定校验：无无调用方公开面、不重复校验、不写不可达分支/回退 | **PASS** | 撤 `uiState` 公开导出、删 4 个零消费者字段、不造假消费者不提前建 M5；守卫返回行均被真实消费；`currentSourceNames` 空值沿用 `resolveStandardName` 既有语义，非新回退。 |
| 5 | 留下良好修改空间：小改动不牵连太多，同一事实不重复表示 | **PASS** | 改前 `kind` 冗余表达平台事实、两路径各自重建来源名；改后三事实各归一处，新增来源只改键集合、新增实体只加一个并列守卫、M5 加状态只改 store.js 一处。 |

> 以上为**方案设计层**自证，不是当前候选已 PASS 的声明——当前候选仍以 `code-second-review-r1.md` 的 FAIL 为准。施工完成后由编码席产出新候选、重算 `m01-tree.txt` 并重绑定，再按 AGENTS.md §5 回一审、二审；只有二审明确 PASS 且证据完整才算完成。
