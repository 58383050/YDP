# B03 整改方案增补 r7（针对 r6 一审 FR6-01 / FR6-02 的最小 delta 文字修正）

> 本方案针对 `artifacts/B03/remediation-plan-r6-first-review-r1.md`（r6 一审，21,549 B / SHA256 `072DA1FD…1817`）的**两项阻断 FR6-01 / FR6-02**——两处已补 `[选择]` 标签的「行为后果」陈述经自跑证伪。绑定方案原件 `artifacts/B03/remediation-plan-r6.md`（32,493 B / `DF932AB0…A275`）、`remediation-plan-r5.md`（54,131 B / `77697CD0…C307`）、`remediation-plan-r4.md`（40,316 B / `39F36485…F7CEB`）与代码候选 `artifacts/B03/candidates/m01-tree.txt`（4,132 B / `275392AA…5DE7`，**本轮未改、`src/`/`tests/` 零改动**）。**r4 / r5 / r6 原件全部保留不动、未改动一个字节**（§1.1 本席实跑全哈希与派单一致、无 STOP）。本单**只出方案、不写任何产品代码**（AGENTS.md §7.3）；唯一落盘文件即本 `artifacts/B03/remediation-plan-r7.md`（UTF-8 无 BOM）。本轮为第四层**最小 delta 文字修正**：默认走文字修正、三个 `[选择]` 的所选取与 r5 行为全部不变，只改两处失实的「行为后果 / 理由」文字。方案两审 PASS 后由主控另派编码席施工。

---

## 0. 绑定 + 更新版合并指针表 + 判据出处

### 0.0 判据（五项原文照抄，来自 AGENTS.md 顶部；优先于任何流程条款，PASS 需五项同时成立）

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

### 0.1 本单性质与只读边界

- **第四层最小 delta**：当前有效方案 = r4 保留项 + r5 §3—§7 修订 + r6 §2—§4 补标 + **r7 §2 / §3 文字修正**。本轮只改两处失实陈述（FR6-01 / FR6-02）并给更新版合并指针表；**不改任何已通过的改法、断言、5 份脚本、实测输出、r6 三个场景、产品行为**；不动 r5 §3—§7、r4 保留项、`001_identity.sql` 设计、任何 `src/`/`tests/` 文件。
- **默认走文字修正**：`[选择] A` 所选取「不回清」、`[选择] B` 所选取「登记空名」、`[选择] C` 所选取「只登记不重算」**全部不变**；未触发派单 §1 / §2 的改选路径（改选须给五份脚本 + r6 三场景逐条输出复核并显式声明改选，本席未做此举证、明确不走改选，见 §2 / §3 / §4）。
- 不新增产品行为、新断言、新测试、新公开面、新文件（除本 r7 本身）。
- 不重新塞进二审撤销的 NFR4-02 / NFR4-03、NF4SR-01 / NF4SR-02，不重新塞进 r6 一审非阻断 NFR6-01 / NFR6-02 / NFR6-03，不宣布已知挂账锁定或已实现（§5 单列「本轮不处理」）。
- 判据最终回 `02_现行规则原件_已修正/`；**本方案不重述 02 规则原文**。三个 `[选择]` 均为说明性标签，不进任何断言、不作通过条件、不验存储拓扑，方案阶段即可裁定、不推迟到编码（AGENTS.md §4.4 即 `AGENTS.md:67`；r5:357；r4 二审 R4SR-01）。
- **只读清单**（一律不改）：`remediation-plan-r4.md`、`remediation-plan-r4-second-review-r1.md`、`remediation-plan-r5.md`、`remediation-plan-r5-first-review-r1.md`、`remediation-plan-r6.md`、`remediation-plan-r6-first-review-r1.md`、`code-second-review-r1.md`、`fill.json`、`rule-table.md`、`construction-plan.md`、`remediation-plan-r3.md`、`candidates/m01-tree.txt`、任何 `src/`/`tests/` 文件。
- 本轮未读 `.codebuddy-accounts`、历史会话日志、全量历史报告；未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未连接生产实例、未碰生产库 / Cookie / Token；内存仿真仅 `SQLite :memory:` 与进程内 `fs.readFileSync` overlay，**未落盘任何脚本或库文件**（脚本经 PowerShell `@'…'@ | node --input-type=module` 从 stdin 喂入）；未执行任何 git 写操作。

### 0.2 更新版合并指针表（给编码席的单一入口，不是新的业务规则）

**当前有效方案 = r4 保留项（以 r5 §8.1 清单为准） + r5 §3—§7 修订 + r6 §2—§4 补标 + r7 §2 / §3 文字修正（覆盖 `r6:161` / `r6:183`）**。四层 delta 叠加；编码席按本表一处进入，不必读四份拼全貌。r6 §0.2 合并指针表**原件不动**，本表为其更新版当前有效入口。

| 层 | 文件 | 当前有效节 | 内容 | 编码席须读 |
|---|---|---|---|---|
| r4 保留项 | `remediation-plan-r4.md` | §0、§1、§2、§3.1—§3.6、§4.1—§4.4、§5.1—§5.3、§6.1、§7、§8（**剔除**下表作废段落） | R2C-01—04 保留改法；三处已标 `[选择]`（§3.2 schema / §4.1 守卫收口 / §5.1 store 收窄）；E01a/E01b/E02 回归；五项表态 | r4 原件 |
| r4 保留项清单 | `remediation-plan-r5.md` | **§8.1**（:599—608） | 「必须保留」逐项登记表（R2C-02/03/04、回归用例、`[选择]`、结构测试），回 r4 原件；**本方案不重述 SQL** | r5 §8.1 |
| r5 修订 | `remediation-plan-r5.md` | **§3—§7**（另 §0/§1/§2/§8/§9 为绑定、实测与自证） | 针对 r4 二审 R4SR-01—05 逐项修订：§3 U1/U2 补标、§4 三入口登记来源事实、§5 静态断言、§6 tests 期望、§7 541 通过条件 | r5 §3—§7 |
| r5 保留 / 不处理 | `remediation-plan-r5.md` | §8.2 / §8.3 | 二审撤销的 NFR4-02/03、NF4SR-01/02 与挂账守住，不回流 | 不回流 |
| r6 补标 | `remediation-plan-r6.md` | **§2 `[选择] A`、§3 `[选择] B`、§4 `[选择] C`、§5 勘误**；另 §0.0/§0.1/§0.3、§1、§6 保持有效（**§0.2 合并指针表由 r7 §0.2 更新版替代**，r6 原件不动） | 补 FR5-01(a)(b) 与 NFR5-03 的 `[选择]` 标签 + 判据出处索引勘误；**但 `r6:161` / `r6:183` 两处行为后果失实陈述由 r7 §2 / §3 覆盖** | r6 §2—§4（叠加 r7 §2/§3） |
| **r7 文字修正（本文件）** | **`remediation-plan-r7.md`** | **§2 `[选择] A` 行为后果/理由、§3 `[选择] B` 行为后果** | 按 r6 一审 FR6-01 / FR6-02 实测后果改写两处失实文字 + `[选择] A` 理由栏如实化；**所选取、改法、断言、脚本、输出、产品行为一律不变** | **本文件 §2 / §3** |

**作废与覆盖（明确清单，更新自 r6 §0.2）**：

| 类别 | 段落 | 处置 |
|---|---|---|
| r4 段落**已被 r5 作废** | `r4:206—207`（§4.3 正/负向断言）、`r4:236`（§5.2 `tests` 0 命中）、`r4:242`（§5.3 自证第 4 项）、`r4:309`（§6.2 R2C-04 期望）、`r4:215`（§4.4 全目录零命中自证）、`r4:164`（§3.5 541 `kind` 计数） | 由 r5 §5/§6/§7 对应改法替代；r4 原件只读保留、不改一字（同 r6 §0.2，不变） |
| r5 段落**被 r6 覆盖** | 仅限 r5 **§4.2**：`r5:415` 边界「不为改判分支回清旧画师来源」（FR5-01(a)）、`r5:408` 表 `writeBinding` 行「`setSourceName(artistId, platform, 该账号落定后的 display_name)`」（FR5-01(b)）；另 `r5:410`「`writeBinding` 只维护来源事实、不独立产生标准名」（NFR5-03 体例统一补标） | r6 §2/§3/§4 各补 `[选择]` 标签；**不改 r5 的改法文字**、断言代码、5 份脚本与实测输出（同 r6 §0.2，不变） |
| **r6 段落被 r7 覆盖（本轮）** | **`r6:161`**（`[选择] A` 行为后果「两取向在标准名行为上无差异，差异只在存储态」）、**`r6:183`**（`[选择] B` 行为后果「再次 `writeBinding` 时…以真值名覆写该键」） | **r7 §2 / §3 按 FR6-01 / FR6-02 实测改写；随同在 `[选择] A` 标签内部收窄 `r6:156` 理由 2 不加限定小标题「陈旧键不构成功能缺陷」（r6 一审 §7/§9 与 :161 并列点名，非第三个独立覆盖点）；r6 原件只读保留、不改一字；其余 r6 内容不变** |
| 判据出处表引用文字 | `r5:21`（§0.2）、`r5:330`（§1.7） | 由 r6 §0.3 重列用正确索引；r5 原件 :21/:330 不动（同 r6 §0.2，不变） |

### 0.3 判据出处（继承 r6 §0.3，不改动、不转述）

- 继承 r6 §0.3 的 R4SR-01—05 判据出处表（GM_F01 索引已勘误版：`list[4]=GM-005`、`list[13]=GM-090`、`list[14]=GM-130`、`list[19]=GM-213`、`list[25]=GM-243`、`list[26]=GM-294`、`list[27]=GM-295`；`G_CURRENT_EFFECTIVE_CLEAN.json:477` = G-CAND-78 seq 72）。该索引已经 r6 一审 §1 对 02 原件自跑核实。
- **本轮未重读 02 原件**：FR6-01 / FR6-02 的判据是 AGENTS.md §4.4（授权材料完整性；`AGENTS.md:67`）与最高要求第 5 项（可审核性：新权威事实的生命周期代价须如实声明），**非 02 单条规则**；02 未决定的语义选择归属沿用 r6:153 与 r6 一审 §3 A-1 已复核结论。本方案不转述任何 02 规则原文，审核回 02 逐字核对。

---

## 1. 本席自跑实测（哈希 + 复放输出；数字全部来自本席命令，不照抄一审 / 主控数字）

### 1.1 开工第一步：哈希 / 字节（PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`，本席实跑）

| 文件 | 字节 | SHA256（本席实跑全值） | 派单值 | 比对 |
|---|---:|---|---|---|
| `artifacts/B03/candidates/m01-tree.txt` | 4132 | `275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7` | 4132 / `275392AA…5DE7` | **FULL-MATCH** |
| `artifacts/B03/code-second-review-r1.md` | 31737 | `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB` | 31737 / `DD44B961…F6AB` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r4.md` | 40316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | 40316 / `39F36485…F7CEB` | **PREFIX+SUFFIX-MATCH**（派单给缩写） |
| `artifacts/B03/remediation-plan-r4-second-review-r1.md` | 35226 | `D81F6B31C27A1020D3AB8E557BAF04F2EFA2C218721FF7355BF67E8ED5302B1C` | 35226 / `D81F6B31…2B1C` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r5.md` | 54131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | 54131 / `77697CD0…C307` | **PREFIX+SUFFIX-MATCH**（派单给缩写） |
| `artifacts/B03/remediation-plan-r5-first-review-r1.md` | 21313 | `9F92C2B38BBC3972E4AF1B244C522AD3A32EC021837955BFA8A7F7762A950D71` | 21313 / `9F92C2B3…0D71` | **PREFIX+SUFFIX-MATCH**（派单给缩写） |
| `artifacts/B03/remediation-plan-r6.md` | 32493 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | 32493 / `DF932AB0…A275` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r6-first-review-r1.md` | 21549 | `072DA1FD628BDEB8D8E10F94270DE59145B7A608B643A8D787100501B2351817` | 21549 / `072DA1FD…1817` | **FULL-MATCH** |

- 开工第一步点名的 5 份文件（r6 / r6 一审 / r5 / r4 / m01-tree）哈希与字节均与派单一致 → **开工第一步通过、无 STOP**；另 3 份绑定文件亦一致。
- 行计数（本席 Read 逐行实读）：`remediation-plan-r6.md` 末行为第 **238** 行；`m01-tree.txt` 末行为第 **41** 行，与派单「238 行 / 41 行」一致。
- `src/`/`tests/` 零改动核验：`git status --porcelain` 实测无 `src/`/`tests/` 下任何 ` M` 条目（仅 `?? src/`、`?? tests/` 整体未跟踪基线）；并逐条实算复放所用 4 份源文件哈希与 `m01-tree.txt` 登记一致——
  `src/server/identity/binding.js` 13504 / `dae86a0885d29199caa7720235fd8cfaefd29472a699f1cfd159915aa594f7c7`、
  `src/server/identity/names.js` 4577 / `95a8fa1091bbf3489b402654be98b4a55032554ccb38186cababa9a9f56caf56`、
  `src/server/identity/repository.js` 11251 / `cdc38d96ea71665af9a401c996765498e65acff73aa6b67842402e5713c90e73`、
  `src/server/db/migrations/001_identity.sql` 2801 / `269b8946c2f432d508a2ef7e3a19e298a7cb84cc6035ee42412c3e232b61fa38`。
  `node --version` = `v24.21.0`，`node:sqlite DatabaseSync(':memory:')` 探针返回 `1`，复放运行时可用。

### 1.2 grep 级结构事实（本席 Grep 工具实跑，当前代码与方案原件）

```
AGENTS.md:67      → 4. **原件没写的才叫选择**：必须标 `[选择]` 并写明理由与替代方案；未标的 `[选择]` 视为越权。
binding.js:101    →       if (manual.artist_id === artistId) {
binding.js:102    →         repo.addEvent('binding_confirmed', `account:${manual.id}`, 'idempotent');
binding.js:103    →         return { skipped: false, account: manual, created: false };
binding.js:104    →       }                                   ← 同画师同 (platform,uid) 幂等提前返回；在 :140 addAccount / :108/:128 reassignAccount 之前，不经任何 setSourceName 登记点
binding.js:79     → displayName: displayName === null || displayName === undefined ? '' : String(displayName),   ← '' 真实可达
binding.js:140    → const accountId = repo.addAccount({ artistId, platform, accountUid, displayName, origin, evidence });
binding.js        → Grep `setCurrentName|recomputeStandardName|setSourceName` = 0 命中（现状 writeBinding 不登记；登记是 r5 计划的写时行为，复放以 overlay 建模）
names.js:8        →   if (ywiki) return { name: ywiki, source: 'ywiki' };
names.js:9        →   if (y) return { name: y, source: 'y' };
names.js:10       →   if (d) return { name: d, source: 'd' };
names.js:11       →   if (p) return { name: p, source: 'p' };    ← 真值判断，空串 ''（falsy）被跳过，该来源不参与标准名
r5:408            → `setSourceName(artistId, platform, 该账号落定后的 display_name)` **MERGE**（writeBinding 仅在 addAccount / reassignAccount 两时刻登记）
r5:415            → 「不为改判分支回清旧画师来源（不做后置补数据）；`source_names` 是外部馈入的来源事实，不由账号在否派生。」
r6:153            → r6 已自纠「`r5:415` 原措辞『不做后置补数据』是对 R4SR-02 禁令的错位引用…**不得作为本选择的理由**」
r6:156            → 理由 2 小标题「**陈旧键不构成功能缺陷**」（由最低优先级 p 单场景推出的不加限定泛化，伴随收窄）
r6:161            → 「两取向在标准名行为上无差异，差异只在存储态。」                       ← FR6-01 覆盖锚点
r6:183            → 「…再次 `writeBinding` 时，`setSourceName` MERGE 以真值名覆写该键，空名行自然让位」  ← FR6-02 覆盖锚点
r5 Grep `displayName: ''` → 0 命中（五份脚本 displayName 全非空：r5:143—165 / :425—426）
```

### 1.3 内存库复放脚本（本席自跑，`SQLite :memory:`，未落盘任何文件）

运行方式：PowerShell 设 `$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)`，以 `@'…'@ | node --input-type=module` 从 stdin 喂入。复放模型：直接 `import` 当前候选的 `writeBinding` / `archiveAccount` / `resolveStandardName` / `hoverNames` / `searchArtists` / `createIdentityRepository`（与 `m01-tree.txt` `275392AA…5DE7` 同字节，§1.1 已核 4 份源文件哈希）；`freshRaw()` 逐字取自 r5 §1.3 脚本 A 的 `fresh()`（`:memory:` 建库 + `source_names` 列 + 收窄 CHECK + 仓储方法 overlay，代表 r4/r5 既定目标设计）；`fresh()` = `freshRaw()`，供脚本 A/D/E 原样复放；`freshReg(clearOnLeave)` 在 `addAccount` / `reassignAccount` 两时刻按 `r5:408` 口径注入 `setSourceName` 登记（当前 `binding.js` Grep `setSourceName` = 0 命中，故为 r5 计划的写时行为建模），`clearOnLeave=true` 时在 `reassignAccount` 同事务内清除旧画师对应键（即替代方案「写时同事务清除」的建模）。脚本 A/D/E 正文按 r5 §1.3 / §1.6 / §4.4 逐字转写，与本轮新场景在同一 `node --input-type=module` 进程一次跑完；脚本 B/C 正文按 r5 §1.4 / §1.5 逐字转写，另以两个独立 stdin 进程运行以避免 `fs.readFileSync` overlay 相互覆盖。

**§1.3.1 领域复放脚本（脚本 A/D/E + r6 §1.4 三场景 + FR6-01 两取向 + FR6-02 及自愈）**

```js
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { writeBinding, archiveAccount } from './src/server/identity/binding.js';
import { resolveStandardName, hoverNames, searchArtists } from './src/server/identity/names.js';

function freshRaw() {
  const db = new DatabaseSync(':memory:');
  for (const file of fs.readdirSync('src/server/db/migrations').sort()) {
    let sql = fs.readFileSync('src/server/db/migrations/' + file, 'utf8');
    if (file === '001_identity.sql') {
      sql = sql.replace('id INTEGER PRIMARY KEY,', "id INTEGER PRIMARY KEY, source_names TEXT NOT NULL DEFAULT '{}',");
      sql = sql.replace("('current','former','platform','alias')", "('current','former','alias')");
      sql += "\nCREATE UNIQUE INDEX artist_name_one_current ON artist_name(artist_id) WHERE kind='current';";
    }
    db.exec(sql);
  }
  const repo = createIdentityRepository(db);
  const read = a => JSON.parse(db.prepare('SELECT source_names FROM artist WHERE id=?').get(a).source_names);
  const put = (a, s) => db.prepare('UPDATE artist SET source_names=? WHERE id=?').run(JSON.stringify(s), a);
  repo.ensureName = (a, name, source) => repo.listNames(a).find(n => n.name === name)?.id
    ?? repo.addName({ artistId: a, name, source, kind: 'alias' });
  repo.setSourceNames = (a, s) => put(a, Object.fromEntries(Object.entries(s)
    .map(([key, name]) => [key, repo.ensureName(a, name, key)])));
  repo.setSourceName = (a, key, name) => put(a, { ...read(a), [key]: repo.ensureName(a, name, key) });
  repo.currentSourceNames = a => Object.fromEntries(['ywiki','y','d','p'].map(key => {
    const id = read(a)[key];
    const row = id === undefined ? null : repo.getName(id);
    return [key, row && !row.is_falsified ? row.name : null];
  }));
  repo.setCurrentName = (a, name, source) => {
    const old = repo.listNames(a).find(n => n.kind === 'current');
    if (old?.name === name) return old.id;
    const id = repo.ensureName(a, name, source);
    if (old) db.prepare("UPDATE artist_name SET kind='former' WHERE id=?").run(old.id);
    db.prepare("UPDATE artist_name SET kind='current',is_falsified=0 WHERE id=?").run(id);
    return id;
  };
  return { db, repo };
}
function fresh() { return freshRaw(); }
function freshReg(clearOnLeave) {
  const { db, repo } = freshRaw();
  const origAdd = repo.addAccount, origReassign = repo.reassignAccount;
  const read = a => JSON.parse(db.prepare('SELECT source_names FROM artist WHERE id=?').get(a).source_names);
  const put = (a, s) => db.prepare('UPDATE artist SET source_names=? WHERE id=?').run(JSON.stringify(s), a);
  repo.addAccount = (args) => {
    const id = origAdd(args);
    repo.setSourceName(args.artistId, args.platform, args.displayName);
    return id;
  };
  repo.reassignAccount = (id, artistId, origin) => {
    const acc0 = repo.getAccount(id);
    const from = acc0.artist_id, platform = acc0.platform;
    origReassign(id, artistId, origin);
    const acc = repo.getAccount(id);
    repo.setSourceName(artistId, acc.platform, acc.display_name);
    if (clearOnLeave) put(from, { ...read(from), [platform]: null });
  };
  return { db, repo };
}
function recomputeStandardName(repo, a) {
  const standard = resolveStandardName(repo.currentSourceNames(a));
  if (standard.name) repo.setCurrentName(a, standard.name, standard.source);
  return standard;
}
function apply(repo, a, s) {
  return repo.transaction(() => {
    const snapshot = Object.fromEntries(['ywiki','y','d','p'].filter(k => s[k]).map(k => [k, s[k]]));
    repo.setSourceNames(a, snapshot);
    return recomputeStandardName(repo, a);
  });
}
function rename(repo, id, newName) {
  return repo.transaction(() => {
    const account = repo.getAccount(id);
    const a = account.artist_id;
    const oldName = account.display_name;
    repo.updateAccount(id, { displayName: newName });
    if (oldName && oldName !== newName && !repo.listNames(a).some(n => n.name === oldName)) {
      repo.addName({ artistId: a, name: oldName, kind: 'former', source: account.platform });
    }
    repo.setSourceName(a, account.platform, newName);
    recomputeStandardName(repo, a);
    return repo.currentName(a);
  });
}
function bind(repo, a, platform, name, fix) {
  const id = writeBinding(repo, { artistId:a, platform, accountUid: platform+'-1', displayName: name }).account.id;
  if (fix) repo.setSourceName(a, platform, name);
  return id;
}
function bindE(repo, a, platform, name, fix) {
  const id = writeBinding(repo, { artistId:a, platform, accountUid: platform+'-1', displayName: name }).account.id;
  if (fix) { repo.setSourceName(a, platform, name); recomputeStandardName(repo, a); }
  return id;
}

console.log('===== SCRIPT A =====');
function runA(fix) {
  const tag = fix ? 'R5' : 'R4';
  { const {db,repo}=fresh(); const a=repo.createArtist(); const p=bind(repo,a,'p','P_OLD',fix);
    apply(repo,a,{ywiki:'WIKI_OLD',p:'P_OLD'}); apply(repo,a,{ywiki:'WIKI_NEW',p:'P_OLD'});
    console.log(tag,'E01a',rename(repo,p,'P_NEW')); db.close(); }
  { const {db,repo}=fresh(); const a=repo.createArtist(); const p=bind(repo,a,'p','P_OLD',fix);
    apply(repo,a,{y:'Y_NAME',p:'P_OLD'});
    console.log(tag,'E01b',rename(repo,p,'P_NEW')); db.close(); }
  { const {db,repo}=fresh(); const a=repo.createArtist();
    const p=bind(repo,a,'p','P_OLD',fix); const y=bind(repo,a,'y','Y_OLD',fix);
    apply(repo,a,{y:'Y_OLD',p:'P_OLD'}); rename(repo,y,'Y_NEW'); rename(repo,p,'Y_OLD'); rename(repo,p,'P_NEW');
    console.log(tag,'E02',JSON.stringify(hoverNames(repo,a))); db.close(); }
  { const {db,repo}=fresh(); const a=repo.createArtist();
    bind(repo,a,'y','Y_BOUND',fix); const p=bind(repo,a,'p','P_OLD',fix);
    console.log(tag,'B01-bind-only',JSON.stringify({expected:'Y_BOUND',actual:rename(repo,p,'P_NEW'),sourceNames:repo.currentSourceNames(a)})); db.close(); }
  { const {db,repo}=fresh(); const a=repo.createArtist();
    apply(repo,a,{y:'Y名',d:'D名',p:'P名'});
    console.log(tag,'541',JSON.stringify({currentName:repo.currentName(a),searches:['Y名','D名','P名'].map(n=>searchArtists(repo,n).map(r=>r.artistId))})); db.close(); }
}
runA(false); runA(true);

console.log('===== SCRIPT D =====');
const recompute = (repo,a) => { const s = resolveStandardName(repo.currentSourceNames(a)); if (s.name) repo.setCurrentName(a,s.name,s.source); return s; };
{ const {db,repo}=fresh(); const a=repo.createArtist();
  repo.setSourceNames(a,{ywiki:'WIKI_OLD',p:'P_OLD'});
  console.log('U2-replace-before',JSON.stringify(repo.currentSourceNames(a)),recompute(repo,a).name);
  repo.setSourceNames(a,{p:'P_NEW'});
  console.log('U2-replace-after',JSON.stringify(repo.currentSourceNames(a)),recompute(repo,a).name); db.close(); }
{ const {db,repo}=fresh(); const a=repo.createArtist();
  repo.setSourceNames(a,{y:'Y_OLD',p:'P_OLD'}); recompute(repo,a);
  repo.setCurrentName(a,'Y_NEW','y');
  repo.setSourceName(a,'p','Y_OLD');
  const pId = JSON.parse(db.prepare('SELECT source_names FROM artist WHERE id=?').get(a).source_names).p;
  const row = repo.getName(pId);
  console.log('U2-former-row',JSON.stringify({pResolvesTo:repo.currentSourceNames(a).p,rowKind:row.kind,rowSource:row.source,isFalsified:row.is_falsified})); db.close(); }
{ const {db,repo}=fresh(); const a=repo.createArtist();
  const id = repo.addName({artistId:a,name:'N1',kind:'alias',source:'p'});
  repo.setCurrentName(a,'N1','ywiki');
  const row = repo.getName(id);
  console.log('U1-source-immutable',JSON.stringify({source:row.source,kind:row.kind})); db.close(); }

console.log('===== SCRIPT E =====');
{ const {db,repo}=fresh(); const a=repo.createArtist();
  const p=bindE(repo,a,'p','P_OLD',true); const y=bindE(repo,a,'y','Y_OLD',true);
  apply(repo,a,{y:'Y_OLD',p:'P_OLD'}); rename(repo,y,'Y_NEW'); rename(repo,p,'Y_OLD'); rename(repo,p,'P_NEW');
  console.log('E02-bind-with-recompute',JSON.stringify(hoverNames(repo,a))); db.close(); }

console.log('===== r6 1.4 =====');
{ const { db, repo } = freshReg(false); const a = repo.createArtist();
  const r = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'' });
  const sid = JSON.parse(db.prepare('SELECT source_names FROM artist WHERE id=?').get(a).source_names).p;
  const row = repo.getName(sid); const csn = repo.currentSourceNames(a);
  console.log('empty-register', JSON.stringify({settledNameIsEmpty:r.account.display_name==='', rowKind:row.kind, currentSourceP:csn.p, isFalsy:!csn.p, currentName:repo.currentName(a)}));
  db.close(); }
for (const leaveClear of [false, true]) {
  const { db, repo } = freshReg(false); const a = repo.createArtist();
  const yId = writeBinding(repo, { artistId:a, platform:'y', accountUid:'y-1', displayName:'Y_OLD' }).account.id;
  const pId = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_OLD' }).account.id;
  archiveAccount(repo, pId, { confirmed: true });
  if (leaveClear) { const rr = x => JSON.parse(db.prepare('SELECT source_names FROM artist WHERE id=?').get(x).source_names); const pp=(x,s)=>db.prepare('UPDATE artist SET source_names=? WHERE id=?').run(JSON.stringify(s),x); pp(a,{...rr(a),p:null}); }
  rename(repo, yId, 'Y2');
  console.log(leaveClear ? 'A-alt-clear' : 'A-no-clear', JSON.stringify({leaveClear, sourceNames:repo.currentSourceNames(a), currentName:repo.currentName(a)}));
  db.close();
}

console.log('===== FR6-01 =====');
function fr601(clearOnLeave) {
  const { db, repo } = freshReg(clearOnLeave);
  const a = repo.createArtist(); const b = repo.createArtist();
  writeBinding(repo, { artistId:a, platform:'y', accountUid:'y-1', displayName:'Y_OLD' });
  const pId = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_OLD' }).account.id;
  writeBinding(repo, { artistId:b, platform:'y', accountUid:'y-1', displayName:'Y_OLD' });
  rename(repo, pId, 'P_NEW');
  console.log('FR6-01 clearOnLeave='+clearOnLeave, JSON.stringify({ currentName: repo.currentName(a), sourceNames: repo.currentSourceNames(a) }));
  db.close();
}
fr601(false); fr601(true);

console.log('===== FR6-02 =====');
{ const { db, repo } = freshReg(false); const a = repo.createArtist();
  const pId = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'' }).account.id;
  const r2 = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_REAL' });
  console.log('FR6-02', JSON.stringify({ skipped2:r2.skipped, created2:r2.created, sourceP:repo.currentSourceNames(a).p, currentName:repo.currentName(a) }));
  db.close(); }
{ const { db, repo } = freshReg(false); const a = repo.createArtist();
  const pId = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'' }).account.id;
  writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_REAL' });
  rename(repo, pId, 'P_REAL');
  console.log('FR6-02 selfheal-rename', JSON.stringify({ sourceP:repo.currentSourceNames(a).p, currentName:repo.currentName(a) }));
  db.close(); }
{ const { db, repo } = freshReg(false); const a = repo.createArtist();
  writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'' });
  writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_REAL' });
  apply(repo, a, { p:'P_APPLY' });
  console.log('FR6-02 selfheal-apply', JSON.stringify({ sourceP:repo.currentSourceNames(a).p, currentName:repo.currentName(a) }));
  db.close(); }
```

**§1.3.2 脚本 B（r5 §1.4 逐字转写，独立 stdin 进程）**

```js
import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const original = fs.readFileSync;
const src = original('tests/integration/identity/schema-negative.test.js','utf8');
const at = src.indexOf('function scan(');
const body = src.slice(at, src.indexOf("\ntest('", at));
const scan = new Function('fs','path','ROOT', body + ';return scan;')(fs, path, root);
const guard = [
  "// 身份域存在性守卫：唯一实现",
  "import { notFound } from '../errors.js';",
  "export function requireAccount(repo, accountId) { const account = repo.getAccount(accountId); if (!account) throw notFound('account_not_found'); return account; }",
  "export function requireArtist(repo, artistId) { const artist = repo.getArtist(artistId); if (!artist) throw notFound('artist_not_found'); return artist; }",
  "export function requireName(repo, nameId) { const row = repo.getName(nameId); if (!row) throw notFound('name_not_found'); return row; }",
  "export function requireCandidate(repo, candidateId) { const candidate = repo.getCandidate(candidateId); if (!candidate) throw notFound('candidate_not_found'); return candidate; }",
].join('\n');
const strip = d => d
  .replace(/notFound\('account_not_found'\)/g, 'requireAccount(repo, accountId)')
  .replace(/notFound\('artist_not_found'\)/g, 'requireArtist(repo, artistId)')
  .replace(/notFound\('candidate_not_found'\)/g, 'requireCandidate(repo, candidateId)')
  .replace(/notFound\('name_not_found'\)/g, 'requireName(repo, nameId)');
fs.readFileSync = function(p, ...args) {
  const abs = path.resolve(String(p));
  if (abs === path.resolve('src/server/identity/account-guard.js')) return guard;
  const data = original.call(this, p, ...args);
  if (abs === path.resolve('src/server/identity/binding.js') || abs === path.resolve('src/server/identity/names.js')) return strip(data);
  return data;
};
for (const code of ['account','artist','name','candidate']) {
  const re = new RegExp("notFound\\('" + code + "_not_found'\\)");
  console.log('R4SR-03', code, JSON.stringify(scan(re, ['src/server/identity'])));
}
try { console.log('R4SR-03 old-file-scope', JSON.stringify(scan(/notFound\('account_not_found'\)/, ['src/server/identity/binding.js']))); }
catch(e) { console.log('R4SR-03 old-file-scope', e.code); }
console.log('R4SR-03 old-zero-selfproof', JSON.stringify(scan(/getAccount\([\s\S]*?notFound\('account_not_found'\)/, ['src/server/identity'])));
const checker = 'tests/integration/identity/schema-negative.test.js';
const addition = "assert.deepEqual(scan(/\\b(uiState|filterMode|searchDraft|scroll|overlay)\\b/, ['tests']), ['" + checker + "']);";
fs.readFileSync = function(p, ...args) {
  const data = original.call(this, p, ...args);
  return path.resolve(String(p)) === path.resolve(checker) ? data + '\n' + addition : data;
};
console.log('R4SR-04 fixed', JSON.stringify(scan(/\b(uiState|filterMode|searchDraft|scroll|overlay)\b/, ['tests'])));
```

**§1.3.3 脚本 C（r5 §1.5 逐字转写，独立 stdin 进程）**

```js
import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const original = fs.readFileSync;
const src = original('tests/integration/identity/schema-negative.test.js','utf8');
const at = src.indexOf('function scan(');
const body = src.slice(at, src.indexOf("\ntest('", at));
const scan = new Function('fs','path','ROOT', body + ';return scan;')(fs, path, root);
const storeAfter = [
  "import Vue from 'vue';",
  "const uiState = Vue.observable({",
  "  panelOpen: false,",
  "});",
  "export function togglePanel() {",
  "  uiState.panelOpen = !uiState.panelOpen;",
  "}",
].join('\n');
fs.readFileSync = function(p, ...args) {
  if (path.resolve(String(p)) === path.resolve('src/web/shell/store.js')) return storeAfter;
  return original.call(this, p, ...args);
};
console.log('export-const-uiState', JSON.stringify(scan(/export\s+const\s+uiState/, ['src/web'])));
console.log('dead-fields', JSON.stringify(scan(/\b(filterMode|searchDraft|scroll|overlay)\b/, ['src/web'])));
console.log('uiState-only', JSON.stringify(scan(/\buiState\b/, ['src/web'])));
```

### 1.4 本席实测输出（下列全部为本席命令的实际 stdout）

```text
===== SCRIPT A =====
R4 E01a WIKI_NEW
R4 E01b Y_NAME
R4 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
R4 B01-bind-only {"expected":"Y_BOUND","actual":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}
R4 541 {"currentName":"Y名","searches":[[1],[1],[1]]}
R5 E01a WIKI_NEW
R5 E01b Y_NAME
R5 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
R5 B01-bind-only {"expected":"Y_BOUND","actual":"Y_BOUND","sourceNames":{"ywiki":null,"y":"Y_BOUND","d":null,"p":"P_NEW"}}
R5 541 {"currentName":"Y名","searches":[[1],[1],[1]]}
===== SCRIPT D =====
U2-replace-before {"ywiki":"WIKI_OLD","y":null,"d":null,"p":"P_OLD"} WIKI_OLD
U2-replace-after {"ywiki":null,"y":null,"d":null,"p":"P_NEW"} P_NEW
U2-former-row {"pResolvesTo":"Y_OLD","rowKind":"former","rowSource":"y","isFalsified":0}
U1-source-immutable {"source":"p","kind":"current"}
===== SCRIPT E =====
E02-bind-with-recompute {"formerNames":["P_OLD","Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
===== r6 1.4 =====
empty-register {"settledNameIsEmpty":true,"rowKind":"alias","currentSourceP":"","isFalsy":true,"currentName":null}
A-no-clear {"leaveClear":false,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":"P_OLD"},"currentName":"Y2"}
A-alt-clear {"leaveClear":true,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":null},"currentName":"Y2"}
===== FR6-01 =====
FR6-01 clearOnLeave=false {"currentName":"Y_OLD","sourceNames":{"ywiki":null,"y":"Y_OLD","d":null,"p":"P_NEW"}}
FR6-01 clearOnLeave=true {"currentName":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}
===== FR6-02 =====
FR6-02 {"skipped2":false,"created2":false,"sourceP":"","currentName":null}
FR6-02 selfheal-rename {"sourceP":"P_REAL","currentName":"P_REAL"}
FR6-02 selfheal-apply {"sourceP":"P_APPLY","currentName":"P_APPLY"}
===== SCRIPT B =====
R4SR-03 account ["src/server/identity/account-guard.js"]
R4SR-03 artist ["src/server/identity/account-guard.js"]
R4SR-03 name ["src/server/identity/account-guard.js"]
R4SR-03 candidate ["src/server/identity/account-guard.js"]
R4SR-03 old-file-scope ENOTDIR
R4SR-03 old-zero-selfproof ["src/server/identity/account-guard.js"]
R4SR-04 fixed ["tests/integration/identity/schema-negative.test.js"]
===== SCRIPT C =====
export-const-uiState []
dead-fields []
uiState-only ["src/web/shell/store.js"]
```

- 脚本 A 的 `541` 行本席输出 `{"currentName":"Y名","searches":[[1],[1],[1]]}`；r5 §1.3 记为 `Y?` 系 PowerShell 代码页显示口径（r5 §1.3 已明文说明），本席设 UTF-8 输出编码后显示为真字，数值与三路 `searches:[[1],[1],[1]]` 一致，非功能差异。
- §1.4 的 FR6-01 / FR6-02 输出为**本席独立复放所得**（`freshReg()` 建模见 §1.3），与派单转述的主控输出逐字一致；本方案引用的数字取本席命令 stdout，不是照抄一审 / 主控数字。

### 1.5 一致性声明（文字修正路径）

**五份脚本与 r6 三个场景的实测输出全部不变**。本席 §1.3 按 r5 原文逐字复放 A/B/C/D/E 与 r6 §1.4 三场景，与在档输出逐条比对：

| 项 | 本席实测 | 在档 | 结论 |
|---|---|---|---|
| 脚本 A（r5 §1.3，10 行） | §1.4 前 10 行 | r5:175—184 | 逐字一致（`541` 仅代码页显示差异，见上） |
| 脚本 B（r5 §1.4，7 行） | §1.4 SCRIPT B 段 | r5:243—249 | 逐字一致 |
| 脚本 C（r5 §1.5，3 行） | §1.4 SCRIPT C 段 | r5:288—290 | 逐字一致 |
| 脚本 D（r5 §1.6，4 行） | §1.4 SCRIPT D 段 | r5:322—325 | 逐字一致 |
| 脚本 E（r5 §4.4，1 行） | `E02-bind-with-recompute {"formerNames":["P_OLD","Y_OLD"],…}` | r5:445 | 逐字一致，与期望 `["Y_OLD"]` 不符、被否替代成立 |
| r6 §1.4 `empty-register` | §1.4 r6 1.4 段第 1 行 | r6:140 | 五字段逐字一致 |
| r6 §1.4 `A-no-clear` / `A-alt-clear` | §1.4 r6 1.4 段第 2/3 行 | r6:143—144 | 逐字一致，均 `currentName:"Y2"` |

不变的原因是可核事实：r7 只改文档文字，不改任何代码 / 脚本 / 断言 / 产品行为；复放进程与代码候选 `275392AA…5DE7` 同字节（§1.1）。FR6-01 / FR6-02 是本轮新增的**可达场景复放**（r6 §1.4 未覆盖的高优先级离场与幂等重绑），用于证伪 r6 两处概括，**不构成对任何既有脚本输出的改动**；`selfheal-rename` / `selfheal-apply` 为 §3 自愈口径的补充取证，同样不触碰既有脚本。

---

## 2. `[选择] A` 行为后果修正（对应 FR6-01）

- **覆盖锚点**：`r6:161`（行为后果「两取向在标准名行为上无差异，差异只在存储态」）；随同在 `[选择] A` 标签内部收窄 `r6:156` 理由 2 不加限定小标题「陈旧键不构成功能缺陷」。r6 原件不动，r7 §2 为覆盖层；**所选取「不回清」不变**。
- **所选取（不变，同 r6:152）**：账号因 `reassignAccount`（`binding.js:108`/:128）、`unbindAccount`（`:210—224`）、`archiveAccount`（`:237—249`）离开画师后，旧画师 `source_names` 中该账号对应来源键保持原状，直到下一次该来源的 MERGE（`setSourceName`）或完整快照 REPLACE（`setSourceNames`，U2）自然覆盖。
- **理由栏（按 FR6-01 如实化，替换 r6:156/理由 2 的泛化；不再以错位引用或程序性约束当挡箭牌）**：
  1. **如实承认 02 未决定**：`GM_F01.json` 各条与 `G_CURRENT_EFFECTIVE_CLEAN.json:477`（G-CAND-78）只规定「原始来源留存」「已证伪不参与身份辅助判断」，**未规定「账号离开画师后来源事实是否清除」**。按 AGENTS.md §4.4（`AGENTS.md:67`），这是 02 未决定的可观察语义选择，必须在方案阶段标 `[选择]`。该「02 未决定」归属已经 r6:153 与 r6 一审 §3 A-1 复核成立，本轮继承、不转述 02 原文。
  2. **不再引用「不做后置补数据」当挡箭牌**：`r5:415` 原措辞「不做后置补数据」是对 R4SR-02 禁令的**错位引用**（r6:153 已自纠；r5 一审 §4 疑点 1、r6 一审 §3 A-1 均判定）——改判事务内的写时清除属写时行为，不属事后补数据。本理由栏**不以它、也不以「本轮不得改行为 / 最小 delta / 须重跑脚本触发内容层重审」等程序性约束为选择作语义辩护**：后者只说明本轮**为何不改选**，不说明该选择**为何正确**。
  3. **真实代价（如实写明，取代「陈旧键不构成功能缺陷」的泛化）**：当离场来源的优先级**高于**画师在册其余来源（如 `y` / `ywiki` 账号人工改判、解绑、归档离场，而画师仍有 `p` / `d` 账号）时，不回清取向的 `source_names` 保留陈旧离场名（`Y_OLD`），`resolveStandardName`（`names.js:8—11`，按 ywiki>y>d>p 取真值键）会让该陈旧高优先级键胜出，标准名**持续取** `Y_OLD` 而非在册来源名；回清取向清掉该键后标准名取在册低优先级来源名（`P_NEW`）。即「**陈旧高优先级键压制在册低优先级来源名**」，两取向**有**可观察行为差异，不是「差异只在存储态」。该压制持续到该来源下一次 `setSourceName` MERGE、`setSourceNames` REPLACE 快照、或账号再次入册为止。
  4. **保持「不回清」的语义理由（非挡箭牌）**：`source_names` 存的是外部馈入来源名的 `artist_name.id` 引用（r4 §3.2、r5 §3.2 U1/U2），不是账号在否的派生状态；账号离开是绑定关系变更，不是来源事实的删除事件。登记路径只由 `applyArtistNames` / `renamePlatformAccount` / `writeBinding` 三条经 `setSourceName` 落库（r5:404—408 三入口表，r6 一审 §3 A-1 核读「无第四条漏登入口」）；若在离开时清除，须在 `reassignAccount` / `unbindAccount` / `archiveAccount` 三个事务里新增一次 `source_names` 写，等于给「来源事实」引入第二个写入动机（账号生命周期），扩大写入路径数量，与第 3 项「同一业务规则只有一个权威实现」、第 5 项「小改动不牵涉太多」相悖。此理由如实说明取舍，**不否认第 3 点代价**。
- **替代方案（真实替代，不取但不再以「无差异」否认）**：账号离开画师时，在**同一事务内、写时**清除旧画师 `source_names` 中该账号对应来源键（如 `setSourceNames` REPLACE 排除该键，或等价单键删除），使来源事实随账号在否派生。r6 一审 §3 A-1 / §7 已判定该替代为「改判事务内写时清除、不属 R4SR-02 所禁的事后补数据」，是真实存在且此前未被如实比较的替代。本轮仍不取（理由见上 + 派单默认文字修正），但**不再声称两取向标准名无差异**。
- **行为后果（本席自跑 §1.3 / §1.4，逐字输出；替换 r6:159—162 行为后果段）**：
  - **高优先级离场场景（FR6-01，`y` 账号改判离场、`p` 改名 `P_NEW`）**：
    - 所选取（不回清）：`FR6-01 clearOnLeave=false {"currentName":"Y_OLD","sourceNames":{"ywiki":null,"y":"Y_OLD","d":null,"p":"P_NEW"}}` —— 旧画师保留 `y:"Y_OLD"` 陈旧键，`p` 改名触发重算后标准名仍取陈旧的 `Y_OLD`；陈旧高优先级键压制在册低优先级来源名。
    - 替代（写时同事务清除）：`FR6-01 clearOnLeave=true {"currentName":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}` —— 清掉 `y` 键后标准名取 `P_NEW`。
    - **结论**：两取向标准名行为可观察地不同（`Y_OLD` vs `P_NEW`），r6:161「两取向在标准名行为上无差异」被证伪。
  - **低优先级离场场景（r6 §1.4，结论不变）**：`A-no-clear {"leaveClear":false,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":"P_OLD"},"currentName":"Y2"}` 与 `A-alt-clear {"leaveClear":true,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":null},"currentName":"Y2"}` —— 当离场来源优先级**不高于**在册其余来源（`p` 最低优先级离场、`y` 改名 `Y2`）时，两取向标准名一致（均 `Y2`），差异只在 `p` 键存储态。该场景结论成立、本轮不改；但**不得**把它泛化为全部来源（r6:156 小标题与 r6:161 的泛化即由此被证伪）。
  - **代价消退条件**：压制只在该来源下一次真值写入前存在；`renamePlatformAccount`（改名路径）经 `setSourceName` MERGE、`applyArtistNames`（apply 路径）经 `setSourceNames` REPLACE 以真值覆写 / 重建该键后自然消退（§1.4 `FR6-02 selfheal-rename` / `selfheal-apply` 佐写真值写入覆写空键的效果；`A-alt-clear` 佐写时清除的效果）。
- **未改选声明（默认文字修正）**：保持「不回清」不变；**未**改选为「写时清除」。按派单 §1 的例外路径，改选须给 r5 五份脚本 + r6 三个场景的逐条输出复核（哪些输出会变、断言是否需同步改）并显式声明改选；本席未做此举证，**按默认走文字修正**。§1.4 的 FR6-01 两取向输出只用于证伪失实陈述，不作为改选证据。
- **自证（逐条不违反第 2—5 项）**：
  - **第 2 项 模块化**：本修正全在方案文档层；产品职责仍落 `repository.js`（唯一写者）/ `names.js`（领域），依赖方向不变，领域可脱离 UI 做内存测试（§1.3 复放即脱离 UI）。
  - **第 3 项**（grep 事实）：三入口仍共用 `setSourceName`（MERGE）/ `setSourceNames`（REPLACE）两处仓储方法（`r5:404—408` 三入口表无第四入口）；`binding.js` Grep `setCurrentName|recomputeStandardName|setSourceName` = **0 命中**（现状不登记，登记是 r5 计划的写时行为，本轮不改）；不新增旁路 / 覆写 / 兼容层 / 后置迁移。替代（写时清除）会新增第二写入动机，故不取。
  - **第 4 项**（grep 事实）：`reassignAccount`（`binding.js:108`/:128）、`unbindAccount`（`:210—224`）、`archiveAccount`（`:237—249`）现状不写 display_name、不写 `source_names`（r5 一审 §3 R4SR-02 行核读）；所选取**不为「账号在否」新增派生判定**、不写不可达分支、不放无调用方公开面、不重复校验上层已保证的不变量。FR6-01 场景各步骤均在 r5/r6 已定改法内（改判入 B 登记、旧画师键存续、p 改名触发重算），无一步是外加行为。
  - **第 5 项**（grep 事实）：「各来源当前名」仍只在 `artist.source_names` 一处表示；取舍只在 r7 §2 一处说明（r6:161 被覆盖、r6:156 伴随收窄），不在断言 / 脚本 / 测试 / 产品代码多处重复表示；将来 02 若补裁定，只改这一处标签与一个写动作，不牵动重算与断言。
- **裁定阶段**：方案阶段即可裁定（`AGENTS.md:67`、r5:357、r4 二审 R4SR-01），不推迟到编码；`[选择]` 不进任何断言、不作通过条件。

---

## 3. `[选择] B` 行为后果修正（对应 FR6-02）

- **覆盖锚点**：`r6:183`（行为后果「所选取」条中的自愈路径陈述）。r6 原件不动，r7 §3 为覆盖层；**所选取「登记空名」不变**；`[选择] B` 其余各条（落点、事实、所选取、理由 1—3、替代方案、五份脚本输出不变条、自证、裁定阶段）全部保持有效、不改一字。
- **所选取（不变，同 r6:176）**：`writeBinding` 对落定后的 `display_name` 一律 `setSourceName(artistId, platform, display_name)`（`r5:408` MERGE），不增设真值过滤；空 `display_name` 也照常登记。
- **事实（grep，§1.2）**：`normalizeBindingInput`（`binding.js:67` 定义、`:79` `displayName === null || undefined ? '' : String(displayName)`、`:87` 调用、`:140` 落库）允许 `''` 落定，登记路径无真值过滤，而 apply 路径有「真值键」过滤（`r4:143`）；空 `display_name` 是**真实可达输入**，不是虚构分支。**`binding.js:101—104`** 为同画师同 `(platform, accountUid)` 的幂等提前返回：`if (manual.artist_id === artistId) { repo.addEvent('binding_confirmed', …, 'idempotent'); return { skipped: false, account: manual, created: false }; }` —— 该分支在 `:140 addAccount` 与 `:108`/:128 `reassignAccount` **之前**返回，**不经过任何 `setSourceName` 登记点**（r5 §4.2 表只在 addAccount / reassignAccount 两时刻登记；r5 一审 §3「无第四条漏登入口」核读即含此）。`resolveStandardName`（`names.js:8—11`）以 `if (ywiki)/if (y)/if (d)/if (p)` 取真值键，空串 `''` falsy 被跳过。
- **行为后果（本席自跑 §1.3 / §1.4，逐字输出；替换 r6:183「所选取」条）**：
  - **空名登记**：`empty-register {"settledNameIsEmpty":true,"rowKind":"alias","currentSourceP":"","isFalsy":true,"currentName":null}` —— 空名登记产生一行 `name=''` 的 `alias` 行并令该来源键指向它；`currentSourceNames()[p]` 解析为 `''`（falsy），`resolveStandardName` **跳过该键**，该来源**不参与**标准名解析；`currentName` 为 `null`。
  - **幂等重绑不自愈（如实更正 r6:183「再次 `writeBinding` 时…以真值名覆写该键」）**：`FR6-02 {"skipped2":false,"created2":false,"sourceP":"","currentName":null}` —— 同画师、同 `platform + accountUid`、以真值名 `P_REAL` 再次 `writeBinding` 走 `binding.js:101—104` 提前返回（`binding_confirmed` / `idempotent`），`created:false`、**不登记、不覆写空键**；空键存续并使该来源以 `''`（falsy）继续被 `resolveStandardName` 跳过，账号现名 `P_REAL` 不进入标准名。因此空名行**不是**「无害历史行、后续重绑自然让位」，而是**压制该来源参与标准名**的存续态。
  - **自愈仅经两条真值写入路径成立**：`FR6-02 selfheal-rename {"sourceP":"P_REAL","currentName":"P_REAL"}`（`renamePlatformAccount` 改名路径经 `setSourceName` MERGE 以真值覆写该键）；`FR6-02 selfheal-apply {"sourceP":"P_APPLY","currentName":"P_APPLY"}`（`applyArtistNames` apply 路径经 `setSourceNames` REPLACE 重建该键）。**不经幂等重绑**。
  - **不得把「重绑自愈」写进标签或任何断言**：r7 §3 只陈述上述实测；三个 `[选择]` 均不进断言、不作通过条件（r5 §6/§7 断言清单不变）。
  - **五份脚本输出不变（硬要求）**：所选取与替代（跳过登记）都只作用于 `display_name === ''` 这一五份脚本均未触达的分支（r5 Grep `displayName: ''` = **0 命中**；`r5:143—165` / `r5:425—426` 全部 `bind` / 断言 displayName 非空）；本席 §1.3 / §1.4 已按 r5 原文逐字复放 A/B/C/D/E，输出与在档一致（§1.5）。选择本身不进入脚本、不另给复放。
- **替代方案（不取，不变）**：**跳过登记** —— 登记路径增加真值过滤，`display_name === ''` 时不调用 `setSourceName`，与 apply 路径「真值键」过滤口径一致（`r4:143`）。该替代需在登记路径新增一次真值判定（一个此前不存在的判定面）且改变 r5 既有行为，故不取。
- **未改选声明（默认文字修正）**：保持「登记空名」不变；**未**扩 `writeBinding` 登记面到 idempotent 分支。按派单 §2 的例外路径，若主张「让幂等重绑也登记」，须给五份脚本 + r6 三个场景逐条输出复核并显式声明改选；本席未做此举证，**按默认走文字修正**。
- **自证（逐条不违反第 2—5 项）**：
  - **第 2 项 模块化**：修正全在方案文档层；产品落点仍是 `binding.js`（绑定域）→ `repo.setSourceName`（仓储），依赖单向不变。
  - **第 3 项**（grep 事实）：登记路径唯一写者仍 `setSourceName`（r5 §4.1/§4.2），apply 路径唯一写者仍 `setSourceNames`；`binding.js:101—104` 提前返回不经登记，`binding.js` Grep `setCurrentName|recomputeStandardName|setSourceName` = **0 命中**；无第二套登记逻辑、不覆写、不加兼容层、不做后置迁移。
  - **第 4 项**（grep 事实）：空 `display_name` 是 `binding.js:79` 真实可达输入，非为不存在的东西加判定；`names.js:8—11` 的 falsy 跳过、`binding.js:101—104` 的幂等提前返回均为既有真实分支；所选取**不新增任何判定 / 过滤 / 回退 / 公开面 / 断言**，替代方案反而会新增一个真值判定面，故不取。
  - **第 5 项**（grep 事实）：空名语义只在 `r5:408` 一处表行 + r7 §3 一次说明，不在断言 / 脚本 / 测试 / 产品代码多处重复表示；将来 02 若补裁定，只改这一处标签与一次写动作。
- **裁定阶段**：方案阶段即可裁定，不推迟到编码；`[选择]` 不进任何断言、不作通过条件。

---

## 4. 覆盖声明（r6 哪两处被 r7 覆盖）

| 覆盖单元 | 锚点（r6 原文位置） | 被覆盖的失实陈述 | r7 替换文字 | 随同收窄 |
|---|---|---|---|---|
| 1 | **`r6:161`** | 「两取向在标准名行为上无差异，差异只在存储态。」 | **r7 §2** 行为后果段（FR6-01 两取向输出、`Y_OLD` vs `P_NEW` 可观察差异、低优先级离场场景 `Y2` 结论不变、代价消退条件） | 同一 `[选择] A` 标签内 `r6:156` 理由 2 小标题「陈旧键不构成功能缺陷」为对最低优先级 `p` 单场景的不加限定泛化，随本单元一并如实收窄（r6 一审 §7/§9 与 :161 并列点名）；**非第三个独立覆盖点** |
| 2 | **`r6:183`** | 「…再次 `writeBinding` 时，`setSourceName` MERGE 以真值名覆写该键，空名行自然让位」 | **r7 §3** 行为后果「所选取」条（`binding.js:101—104` 幂等提前返回、不覆写空键、空键压制该来源参与标准名；自愈仅经 `renamePlatformAccount` / `applyArtistNames` 真值写入） | 无 |

- **其余 r6 内容不变**：`r6 §0.0 / §0.1 / §0.3`、`§1`（哈希 / grep / 五份脚本复放）、`§2` 的落点 / 所选取 / 02 未决定如实说明（`r6:153`）/ 理由 1 / 理由 3 / 替代方案概述 / 裁定阶段 / 自证、`§3` 的落点 / 事实 / 所选取 / 理由 1—3 / 替代 / 五份脚本输出不变条 / 自证 / 裁定阶段、`§4`（`[选择] C` 全节）、`§5`（勘误登记）、`§6`（五项表态）**全部逐字有效、不改一字**；r6 文件字节不动（§1.1 实测 `32493 B / DF932AB0…A275` 与派单一致）。r6 §0.2 合并指针表原件不动，r7 §0.2 为其**更新版当前有效入口**（第四层）。
- **所选取与行为不变**：三个 `[选择]` 的所选取（A 不回清 / B 登记空名 / C 只登记不重算）与 r5 行为全部不变；r5 §3—§7 改法、断言代码、5 份脚本与实测输出、r4 保留项、`001_identity.sql` 设计、`src/`/`tests/` 全部不变（§1.5 复放一致性 + §1.1 源哈希一致）。
- **不改选**：本轮走文字修正（默认），未触发派单 §1 / §2 的改选举证规则，故无需给「五份脚本 + r6 三场景逐条输出复核 + 显式改选声明」；FR6-01 / FR6-02 的新增场景复放只用于证伪失实陈述，不构成改选、不改变任何既有脚本输出。
- 编码席按 **r7 §0.2 单一入口**施工：r4 保留项 + r5 §3—§7 + r6 §2—§4（其中 r6:161 / r6:183 以 r7 §2 / §3 为准）+ r7 §2/§3 文字修正。

---

## 5. 本轮不处理（单列，避免修改半径扩散）

| 项 | 来源 | 不处理原因 |
|---|---|---|
| **NFR6-01**（合并指针表 r4 §6.1 / §6.2 归类灰区） | r6 一审 §8 非阻断 | 非阻断；r7 §0.2 更新版合并指针表按 r6 §0.2 原样继承 r4 保留项清单（含「§6.1」措辞），不借本次文字修正改动记录层归类，避免把非阻断项混入 FR6-01/02 收口。r6 原件不动。 |
| **NFR6-02**（「哈希勘误」措辞不精确） | r6 一审 §8 非阻断 | 实质合规（无判定字段触碰、无改判定通道），措辞不精确而已；r6 原件不动，本轮不处理。 |
| **NFR6-03**（r6 §1.4 未附脚本正文） | r6 一审 §8 非阻断 | 本轮已按同一体例在 §1.3 附**本席自跑**的完整复放脚本与 §1.4 输出（覆盖 FR6-01/02、r6 §1.4 三场景、脚本 A—E）；此为对 r7 新场景的取证，不回头改 r6 §1.4 原件。 |
| NFR4-02 / NFR4-03（二审撤销的一审疑点） | r4 二审 §5 / r5 §8.2 | 不重新塞进改法。 |
| NF4SR-01 / NF4SR-02 | r4 二审 §4 / r5 §8.3 | 非阻断，不回流。 |
| r4 §7 的 NF2-01…04 / seq 552 / `identity_event` / `/api/health` / seq 539 / 用例名挂账 | r4 §7 / r5 §8.3 | 已知挂账或记录层 / 未决事项，本轮不宣布锁定或已实现。 |
| 改选（A 写时清除 / B 扩 `writeBinding` 登记面到 idempotent 分支） | 派单 §1 / §2 例外路径 | 未做举证、显式不走改选；保持所选取，仅文字修正。 |
| 新断言 / 新测试 / 新公开面 / 新产品行为 / 新文件（除 r7 本身） | 派单硬边界 | 一律不新增。 |

以上任何一项若被塞进改法都会把修改半径扩散到记录层 / 未决挂账 / 改选举证，违反最高要求第 5 项与本单「最小 delta 文字修正」边界。

---

## 6. 五项逐条表态（方案设计层）

| # | 最高要求 | 表态 | 一句理由 |
|---|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **PASS** | 三个 `[选择]` 仅改两处失实的行为后果 / 理由文字，不改任何改法 / 断言 / 脚本 / 产品行为；脚本 A/B/C/D/E 与 r6 §1.4 三场景本席逐字复放输出全部不变（§1.3 / §1.4 / §1.5），FR6-01/02 新增可达场景复放证伪失实陈述而不减少 seq 覆盖、不引入新缺口。 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **PASS** | 修正全在方案文档层；产品分层 binding→repository→names、import 图、领域内存库测试（§1.3 复放即脱离 UI）不变，未新增跨层 import / 文件。 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线 | **PASS** | 三入口仍共用 `setSourceName` 一写、`currentSourceNames()` 一读、`recomputeStandardName` 一算（`binding.js` Grep 三方法 = 0 命中，登记为 r5 计划写时行为）；r7 是覆盖 r6 两处文字的单一 delta 层，不新建旁路基线、不覆写 r4/r5/r6 原件、无兼容层 / 后置迁移；A 的替代（写时清除）会新增第二写入动机、B 的替代（真值过滤）会新增判定面，均不取。 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退 | **PASS** | 空 `display_name` 是 `binding.js:79` 真实可达输入，`binding.js:101—104` 幂等提前返回与 `names.js:8—11` falsy 跳过均为既有真实分支（§1.2 grep）；所选取不新增任何判定 / 过滤 / 回退 / 公开面 / 断言，三个 `[选择]` 都不进断言；r7 只把文字改到与可复现行为一致，不为「以后可能」写回退。 |
| 5 | 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示 | **PASS** | 两处修正各在 r6 单一落点（`r6:161` / `r6:183`）由 r7 §2 / §3 覆盖，r4/r5/r6 原件不动；同一事实（来源名、标准名、自愈路径）不在断言 / 脚本 / 测试 / 产品代码重复表示；将来 02 若补裁定，只改对应一处标签与一次写动作，不牵动重算与断言。 |

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。本方案五项同时 PASS（设计层）。

**本表态为方案设计层，不宣布当前代码候选已 PASS**：当前代码候选仍绑定 `code-second-review-r1.md`（31,737 B / `DD44B961…F6AB`）的 FAIL；本轮 `src/`/`tests/` 零改动、`m01-tree.txt`（`275392AA…5DE7`）未重算；r4 / r5 / r6 原件未改动一个字节（§1.1）。方案两审 PASS 后方可由主控另派编码席施工；施工后产出新候选、重算 `m01-tree.txt` 并重绑定，按 AGENTS.md §5 回一审、候选一致后二审；只有二审明确 PASS 且证据完整才算完成。本席不宣布 B03 完成权，二审提交与否由主控裁定。
