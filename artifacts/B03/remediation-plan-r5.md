# B03 整改方案增补 r5（针对 r4 二审 5 项阻断的修订）

> 针对 `remediation-plan-r4-second-review-r1.md`（r4 二审，35,226 B / SHA256 `D81F6B31…30B1`）的 **5 项阻断 R4SR-01—05** 逐项修订；NF4SR-01—02 只在 §8 登记、不整改。绑定 r4（`39F36485…F7CEB`）与代码候选 `candidates/m01-tree.txt`（`275392AA…5DE7`）。**r4 原件保留不动、未改动**。本单只出方案、不写任何产品代码（AGENTS.md §7.3）；方案两审 PASS 后由主控另派编码。

---

## 0. 绑定与判据出处

### 0.1 本单性质与只读边界

- 本方案是 r4 之上的**增补（delta）**：r4 中被二审 §7 判「符合（设计层）」的改法一律保留、不在本方案重述（清单见 §8.1）；本方案只写针对 R4SR-01—05 的修订。
- 开工第一步已重算 r4 / r4 一审 / r4 二审 / m01-tree 的 SHA256 与字节，与派单值比对一致（§1.1），**无 STOP**。
- **只读清单**（本轮一律不改）：`remediation-plan-r4.md`、`remediation-plan-r4-first-review-r1.md`、`remediation-plan-r4-second-review-r1.md`、`code-second-review-r1.md`、`fill.json`、`rule-table.md`、`construction-plan.md`、`remediation-plan-r3.md`、`candidates/m01-tree.txt`、任何 `src/`/`tests/` 文件。唯一落盘文件为本 `artifacts/B03/remediation-plan-r5.md`（UTF-8 无 BOM）。
- 判据最终回 `02_现行规则原件_已修正/`。**本方案不重述规则原文**：凡需「规则是什么」只给编号与原件位置（§0.2），由审核回原件逐字核对；方案只回答「放在哪个文件、怎么算、怎么验」。
- **本方案不作通过条件**：原件没写、需工程决定的一律标 `[选择]` 并给理由与替代方案（含行为后果）；`[选择]` 不进入任何验收断言；验收断言只验可观察行为与结构、不验存储拓扑。不把裁定/原文写宽一档；不新增界面入口判定；不连接生产实例。

### 0.2 判据出处（只回 02，不转述）

| 阻断 | 判据（回 02 原件，编号核对用） |
|---|---|
| R4SR-01 | AGENTS.md §4.4（工程选择的授权方式）；`02_现行规则原件_已修正/GM_F01.json` list[13] GM-213、list[14] GM-130；`02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:477` G-CAND-78（seq 72）；`tests/integration/identity/names.test.js:39` 既有断言。 |
| R4SR-02 | `GM_F01.json` list[4] GM-005、list[25] GM-243；改名重算落点见 `artifacts/B03/rule-table.md` seq 556（GM-213）。 |
| R4SR-03 | AGENTS.md 最高要求第 3、5 项与 r3 的 R13b 改法；`tests/integration/identity/schema-negative.test.js:27—40` 的 `scan()` 目录契约；非 02 单条规则；错误码文案不改。 |
| R4SR-04 | AGENTS.md 最高要求第 1、4 项；`construction-plan.md` §12「不为将来可能要用预置」边界；非 02 单条规则。 |
| R4SR-05 | `GM_F01.json` list[4] GM-005（核对结论：该条不含 `kind` 字段/`current` 行形态枚举要求）；`tests/integration/identity/names.test.js:14—25`（541 原用例）。 |

### 0.3 `[选择]` 指针（修正 r4:13）

原 r4:13 预告 §3.3 有 `[选择]` 而该节实际没有；该文字属 r4 原件、只读保留、不改动。本方案给出覆盖 r4+r5 的**经修正指针**（本方案 §0 为当前有效指针）：

- **本方案 §3.2 `[选择] U1`**（`source` 列不可变出处）、**§3.3 `[选择] U2`**（`setSourceNames` REPLACE／缺席键清空；`currentSourceNames` 排除证伪不排除 former）——本轮补标，R4SR-01，**不得推迟到编码阶段**。
- r4 已标、经二审 §7 判定「符合（设计层）」、本轮**保留不重述**的 `[选择]`：r4 §3.2（schema 一次成型）、r4 §4.1（守卫收口范围含 `candidate_not_found`／文件名保留）、r4 §5.1（store 收窄与保留 `Vue.observable`）。
- r4 §3.2 的 schema 泛化选择标题只决定「列／CHECK／索引怎么表达」，**不能替代** U1/U2 两处语义选择（R4SR-01 原判）。

---

## 1. 本席自跑实测事实（数字全部来自本席命令，不照抄一审／二审／主控数字）

> 以下脚本 A—D 全文可复放（根目录 PowerShell，`@'…'@ | node --input-type=module`；数据库仅 `SQLite :memory:`，不改任何被审文件）。§3—§7 的「怎么验」按脚本编号引用对应命令与输出，不再重贴全文。

### 1.1 哈希 / 字节（开工第一步；`Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`）

```
m01-tree.txt                              4132 B   275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7   FULL-MATCH
code-second-review-r1.md                 31737 B   DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB   PREFIX-MATCH + 字节一致
remediation-plan-r4.md                   40316 B   39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB   PREFIX-MATCH + 字节一致
remediation-plan-r4-first-review-r1.md   18299 B   5CEE8D6F35CF78823FC076C5ED994F24703DC8641B73F94852BF001EE7918FAD   PREFIX-MATCH + 字节一致
remediation-plan-r4-second-review-r1.md  35226 B   D81F6B31C27A1020D3AB8E557BAF04F2EFA2C218721FF7355BF67E8ED5302B1C   FULL-MATCH
```

行计数口径：r4 二审 405 个 LF、末字节为 LF，按 `text.split('\n').length` 计 406（派单「406 行」即此口径），按 `ReadAllLines` 计 405；r4 为 347；m01-tree 为 40 LF＋末行无 LF＝41 行。哈希与字节均与派单一致 → **不触发 STOP**。本轮对四份只读文件未写入一个字节。

### 1.2 grep 级结构事实（本席 Grep 工具 / `Select-String`，当前代码）

```
tests/  五词 \b(uiState|filterMode|searchDraft|scroll|overlay)\b  = 0 命中（No matches found）
src/web 五词 = 6 命中，全在 store.js:4(uiState)、6(filterMode)、7(searchDraft)、8(scroll)、9(overlay)、13(uiState)
src/web/shell/AppBar.vue = togglePanel 3 处（:3/:8/:12），无 uiState（真实消费者）
_not_found' 在 src/server/identity = 9 处 / 3 文件：
  account_not_found  2  account-guard.js:6、binding.js:255
  artist_not_found   3  binding.js:20/58/90
  name_not_found     2  names.js:73/84
  candidate_not_found 2 binding.js:171/191
if (! ... 在 src/server/identity = 15 处；其中 9 处为上述 _not_found 守卫，
  另 6 处非守卫：routes.js:17、repository.js:240、binding.js:195/213/240/280
upsertPlatformName: 调用 names.js:19/45，定义 repository.js:78
kind='platform' 写入: repository.js:82(UPDATE)、:86(addName)、001_identity.sql:12(CHECK 枚举) = 3 处
resolveStandardName(: names.js:7(定义)、:21、:53(2 处调用)
setCurrentName 现状 repository.js:94 含 UPDATE ... source = ?（会改写出处）
```

### 1.3 脚本 A：领域模型（r4 原样 vs r5 修法），`SQLite :memory:`

按 r4:110—155 的明确步骤在**当前进程**构造解释（复用当前 `writeBinding`／仓储／`resolveStandardName`／`hoverNames`／`searchArtists`），`fix=false`＝r4 原样（绑定不登记来源），`fix=true`＝r5 修法（绑定入口在建立账号后 `setSourceName` 登记来源事实，**不单独重算标准名**）。`recomputeStandardName` 为单一权威重算，由 `apply`/`rename` 共用。

```powershell
@'
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { writeBinding } from './src/server/identity/binding.js';
import { resolveStandardName, hoverNames, searchArtists } from './src/server/identity/names.js';
function fresh() {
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
function recomputeStandardName(repo, a) {                 // 单一权威重算
  const standard = resolveStandardName(repo.currentSourceNames(a));
  if (standard.name) repo.setCurrentName(a, standard.name, standard.source);
  return standard;
}
function apply(repo, a, s) {
  return repo.transaction(() => {
    const snapshot = Object.fromEntries(['ywiki','y','d','p'].filter(k => s[k]).map(k => [k, s[k]]));
    repo.setSourceNames(a, snapshot);                     // REPLACE 四键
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
    repo.setSourceName(a, account.platform, newName);     // MERGE 单键
    recomputeStandardName(repo, a);
    return repo.currentName(a);
  });
}
function bind(repo, a, platform, name, fix) {
  const id = writeBinding(repo, { artistId:a, platform, accountUid: platform+'-1', displayName: name }).account.id;
  if (fix) repo.setSourceName(a, platform, name);         // r5：绑定入口登记来源事实，不单独重算
  return id;
}
function run(fix) {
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
run(false);
run(true);
'@ | node --input-type=module
```

本席实测输出：

```text
R4 E01a WIKI_NEW
R4 E01b Y_NAME
R4 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
R4 B01-bind-only {"expected":"Y_BOUND","actual":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}
R4 541 {"currentName":"Y?","searches":[[1],[1],[1]]}
R5 E01a WIKI_NEW
R5 E01b Y_NAME
R5 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
R5 B01-bind-only {"expected":"Y_BOUND","actual":"Y_BOUND","sourceNames":{"ywiki":null,"y":"Y_BOUND","d":null,"p":"P_NEW"}}
R5 541 {"currentName":"Y?","searches":[[1],[1],[1]]}
```

说明：`Y名` 在 PowerShell 控制台显示为 `Y?` 是**代码页显示口径**，`searches:[[1],[1],[1]]` 三路均命中 `artistId=1`，证明数据未变、不是功能差异。R4 列复现 r4 二审 §3「B01 实测 P_NEW」的缺口；R5 列证明修法后 B01 取回 `Y_BOUND`，且 E01a/E01b/E02 三个必须保留的连续操作用例输出与 R4 列一致。

### 1.4 脚本 B：静态断言（`scan()` 目录契约 / 收口后内存副本，不落盘）

先读 `schema-negative.test.js:27—40` 确认 `scan(pattern, dirs)` 对**目录**调 `fs.readdirSync`，传文件会 `ENOTDIR`。脚本提取真实 `scan()` 原函数，用 `fs.readFileSync` 内存 overlay 模拟「守卫收口后」与「新增 R4SR-04 断言后」的文本；不向磁盘写入。

```powershell
@'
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
'@ | node --input-type=module
```

本席实测输出：

```text
R4SR-03 account ["src/server/identity/account-guard.js"]
R4SR-03 artist ["src/server/identity/account-guard.js"]
R4SR-03 name ["src/server/identity/account-guard.js"]
R4SR-03 candidate ["src/server/identity/account-guard.js"]
R4SR-03 old-file-scope ENOTDIR
R4SR-03 old-zero-selfproof ["src/server/identity/account-guard.js"]
R4SR-04 fixed ["tests/integration/identity/schema-negative.test.js"]
```

前 4 行＝拟断言按写法返回期望值（非「确定失败」）；第 5 行复现 r4:207 传文件的 `ENOTDIR`；第 6 行复现 r4:215「全域零命中自证」收口后仍命中守卫；第 7 行＝R4SR-04 修正断言的确定返回值（仅检查文本所在文件命中）。

### 1.5 脚本 C：`src/web` 收口后静态断言（保留的 R2C-04 断言）

```powershell
@'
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
'@ | node --input-type=module
```

本席实测输出：

```text
export-const-uiState []
dead-fields []
uiState-only ["src/web/shell/store.js"]
```

### 1.6 脚本 D：U1/U2 `[选择]` 的行为后果

`fresh()` 与脚本 A 相同（此处省略同段，复放时按脚本 A 原样）；在收窄 CHECK 的内存库上分别验证 REPLACE／缺席键清空、former 不排除、`source` 不可变。

```powershell
# fresh() 同脚本 A；随后：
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
```

本席实测输出：

```text
U2-replace-before {"ywiki":"WIKI_OLD","y":null,"d":null,"p":"P_OLD"} WIKI_OLD
U2-replace-after {"ywiki":null,"y":null,"d":null,"p":"P_NEW"} P_NEW
U2-former-row {"pResolvesTo":"Y_OLD","rowKind":"former","rowSource":"y","isFalsified":0}
U1-source-immutable {"source":"p","kind":"current"}
```

### 1.7 02 原件核对（只读，不转述）

`GM_F01.json`（28 条）list[4]=GM-005、list[13]=GM-213、list[14]=GM-130、list[25]=GM-243、list[26]=GM-294、list[27]=GM-295；`G_CURRENT_EFFECTIVE_CLEAN.json:477`=G-CAND-78（seq 72）。核对结论：GM-005 不含 `kind` 字段/`current` 行形态枚举要求；G-CAND-78 含「原始来源留存」与「已证伪不参与身份辅助判断」两处依据（用于 U1/U2 理由，不转述原文）。

---

## 2. 落点总览（文件 : 行级职责；r5 为 delta，r4 保留项不重列SQL）

| 文件 | r5 本轮动作 | 对应阻断 | 与 r4 关系 |
|---|---|---|---|
| `artifacts/B03/remediation-plan-r5.md` §3.2 / §3.3 | 新增 U1/U2 两处 `[选择]` 标签（理由＋替代＋行为后果），§0.3 修正指针 | R4SR-01 | 本轮唯一落盘文件 |
| `src/server/identity/binding.js` `writeBinding` | 账号落定后 `setSourceName` 登记来源事实 | R4SR-02 | r4 仅改守卫，未写 `source_names` → 本轮补齐 |
| `src/server/identity/repository.js` | `setSourceName`（单键 MERGE）作三入口共用唯一方法；`ensureName`/`setSourceNames`/`currentSourceNames`/`setCurrentName` 保留 r4 | R4SR-01/02 | 保留 r4 §3.3 语义；U1/U2 标签在此说明 |
| `src/server/identity/names.js` | 收成一处 `recomputeStandardName`（apply/rename 共用）；`hoverNames`/`renameArtist`/`searchArtists`/`falsifyAlias`/`restoreAlias` 保留 | R4SR-02 | 保留 r4 §3.4 改法，收口重算为单一权威 |
| `src/server/identity/account-guard.js` | 4 个 `require*` 保留 | R4SR-03 | 保留 r4 §4.1/§4.2，不删守卫 |
| `src/web/shell/store.js` | 产品改法保留（撤 export／删 4 字段／留 `panelOpen`+`togglePanel`） | R4SR-04 | 保留 r4 §5.1 |
| `tests/integration/identity/names.test.js` | 新增 `B01-bind-only` 回归；删 541 的 `kind` 分类计数，保留行为断言 | R4SR-02/05 | E01a/E01b/E02 保留 r4 §6.1 |
| `tests/integration/identity/schema-negative.test.js` | 替换 R4SR-03 错误断言、修正 R4SR-04 `tests` 断言；`scan()` 助手不动 | R4SR-03/04 | r4:206—207/236/242/309 改法作废 |
| `tests/unit/identity/import-graph.test.js` | 既有 4 断言不改 | R4SR-03 | 保留 r4:208 |

`src/server/artist-panel/query.js`、`conflicts.js`、`001_identity.sql`（别表 `kind` 不动）、`routes.js` 本轮无新增改点。m01-tree 由编码阶段重算重绑定；`fill.json`/`rule-table.md`/`r3`/`construction-plan.md` 本轮不改。

---

## 3. R4SR-01：`[选择]` 漏标（违反 AGENTS.md §4.4）

### 3.1 放哪个文件

- 改法在本方案**文档层**：`artifacts/B03/remediation-plan-r5.md` §3.2 / §3.3 两处显式 `[选择]` 标签（本轮唯一落盘文件），并修好 §0.3 指针。产品落点仍是 `src/server/identity/repository.js` 的 `source` 写入时机与 `setSourceNames`/`currentSourceNames` 语义（与 r4 §3.3 同一职责），**不改文件、不改接口、不改 r4 原文**。
- 不得把补标推迟到编码阶段：标签在方案审时即可裁定。

### 3.2 `[选择] U1`：`source` 列本轮起只在新行 INSERT 写、`setCurrentName` 不再 `UPDATE ... source=?`

- **所选取**：`source` 为不可变出处，仅在 `addName` 新行 INSERT 时落一次；`ensureName` 命中既有行不 UPDATE（含 `source`）；`setCurrentName` 的 UPDATE 只动 `kind`/`is_falsified`，去掉 `source=?`；`currentSourceNames` 不写 `source`。
- **理由**：G-CAND-78（seq 72）要求「原始来源…留存」，但 02 未指定「出处字段由哪个写入路径更新」的唯一模型；把 `source` 定为 INSERT-only 可避免同一行被后续 `setCurrentName`/复用改写掉初始出处，且 `names.test.js:39`（`falsified.source==='manual'`）不因复用被破坏。
- **替代方案（不取）**：`source` 随每次「当前采用者」更新，即 `setCurrentName`/`upsert` 均 `UPDATE source=?`（现状 `repository.js:94` 即含此）。
- **行为后果（替代）**：E02 中 `Y_OLD` 行（初始 `source`）被复用为 current/former 时出处被改成最新写入者，原始出处丢失、违反 G-CAND-78 留存；`source` 在 `:82`/`:94` 等多路径重复写，违反第 5 项「同一事实不重复表示」。所选取由脚本 D `U1-source-immutable {"source":"p","kind":"current"}` 自证（复用行后 `source` 仍为 INSERT 时的 `'p'`）。

### 3.3 `[选择] U2`：`setSourceNames` 的 REPLACE／缺席键清空语义；`currentSourceNames` 排除证伪不排除 former

- **所选取**：
  - (a) `setSourceNames(artistId, snapshot)` 用 **REPLACE**：按 `ywiki/y/d/p` 遍历快照键，`ensureName` 取 `artist_name.id` 后整对象覆盖 `artist.source_names`；快照缺席的键即清空为「该来源当前名为空」。
  - (b) `currentSourceNames(artistId)` 解析时**排除 `is_falsified=1` 行，不排除 `former` 行**；返回 `{ywiki,y,d,p}`，缺失/证伪为 `null`。
- **理由**：`applyArtistNames` 的入参是「各来源当前名」的一次快照（r4 §3.4 步骤 2—3），快照语义要求「本次没给的来源即当前无名」；G-CAND-78（seq 72）已证伪行「不再参与名称搜索及自动身份辅助判断」，故证伪排除有原件依据；`former` 表示「曾为标准名」，仍可恰为某来源当前采用的名字（E02 中 P 当前取 `Y_OLD`、Y 当前取 `Y_NEW` 并存），02 无「former 不得作来源当前名」之规定，故不额外排除。
- **替代方案（不取）**：(a′) `setSourceNames` 用 MERGE（缺席键保留旧值）；(b′) `currentSourceNames` 连 `former` 一并排除；(b″) 连证伪行也不排除。
- **行为后果**：
  - (a′) MERGE：先 `apply({ywiki:'WIKI_OLD',p:'P_OLD'})` 再 `apply({p:'P_NEW'})`（ywiki 缺席）时 ywiki 仍为 `WIKI_OLD`，标准名滞留旧高优先级名 → 功能回归（违反 GM-005/243）。脚本 D `U2-replace-after {"ywiki":null,…,"p":"P_NEW"} P_NEW` 自证所选取清空生效。
  - (b′) 排除 former：E02 中 P 来源指向 `Y_OLD`（former 行）时 `currentSourceNames(p)` 变 `null`，标准名/悬停丢失。脚本 D `U2-former-row {"pResolvesTo":"Y_OLD","rowKind":"former",…}` 自证所选取仍解析。
  - (b″) 不排除证伪：证伪名仍参与标准名选择，违反 G-CAND-78 的「自动身份辅助判断排除」。
- **边界**：r4 §3.2 的 schema `[选择]` 只决定「列／CHECK／索引怎么表达」，不能替代上述两处语义选择（R4SR-01 原判）。U1/U2 均为**说明性标签**，不进任何断言。

### 3.4 怎么验

- 方案层：本文件 §3.2/§3.3 两处 `[选择]` 标题齐备（理由＋替代＋行为后果），§0.3 指针指向这两节；补标在方案阶段完成。
- 行为层：复放 §1.6 脚本 D，实测输出即 §1.6 四行 `U2-replace-*` / `U2-former-row` / `U1-source-immutable`。脚本用当前进程内存副本构造 r4:126—155 名称算法、只改 `:memory:` 库，不写被审文件；输出证明所选语义的后果，不是「确定失败」的断言。

### 3.5 自证（逐条不违反第 2—5 项）

- **第 2 项 模块化**：`[选择]` 是方案文档层的授权说明，产品职责仍落 `repository.js`（唯一写者）/`names.js`（领域），依赖方向不变，领域可脱离 UI 内存测试。
- **第 3 项**（grep 事实）：现状 `repository.js:94` 的 `setCurrentName` 含 `UPDATE … source = ?`（改写出处）；U1 收成「INSERT 时一次写」后该 UPDATE 去掉 `source=?`，`source` 写入点从「addName＋upsert＋setCurrentName」收敛为 1 处，无覆写链/旁路/兼容层。
- **第 4 项**（grep 事实）：不为「证伪行」「former 行」另建对象或回退分支；`currentSourceNames` 对缺失/证伪键返回 `null` 沿用 `resolveStandardName` 既有空值语义；`setSourceNames` 只对真实存在的快照键操作，不写不可达分支、不放无调用方公开面。
- **第 5 项**（grep 事实）：所选取下 `source` 只在 `addName`（`repository.js:68—77`）一处写；替代方案会让 `source` 在 `:82`/`:94` 等多处被 UPDATE，同一出处事实多处表示，增加同步点。

---

## 4. R4SR-02：绑定入口未维护新权威来源事实（功能回归）

### 4.1 放哪个文件

- `src/server/identity/binding.js`（`writeBinding`，绑定域）：在既有 `repo.transaction` 内、账号落定后登记来源事实。
- `src/server/identity/repository.js`（仓储）：`setSourceName` 作为「单键 MERGE 写入 `artist.source_names`」的唯一权威方法，三个入口共用（不改其 SQL）。
- `src/server/identity/names.js`（名称域）：`applyArtistNames` / `renamePlatformAccount` 共用同一处 `recomputeStandardName`（`resolveStandardName(currentSourceNames())` → `setCurrentName`）；本轮把 r4 §3.4 两处各自内联的重算收成一处（第 3 项单一权威）。
- 验收：`tests/integration/identity/names.test.js` 新增 `B01-bind-only` 回归用例（**不先调 `applyArtistNames`**）。

### 4.2 怎么算：哪个入口、何时、写哪个来源键、怎么算

| 入口（domain 函数 / HTTP） | 何时 | 写哪个来源键 | 怎么算 |
|---|---|---|---|
| `applyArtistNames`（来源快照：画师列表/外部源） | 收到快照时 | `ywiki/y/d/p` 四键（按真值键） | `setSourceNames` **REPLACE**：每键 `ensureName(name)` 取 `artist_name.id` 写入；缺席键清空（U2） |
| `renamePlatformAccount`（`PATCH /api/accounts/:id` 显示名） | 显示名变更后 | `account.platform` 单键 | `setSourceName` **MERGE**：`ensureName(newName)` 取 id 覆盖该键；其余来源键不动 |
| `writeBinding`（`POST /api/accounts`；入口① `confirmCandidate`、入口②、`denyCandidate` 建档、`autoAssociate` 强证据均经此） | `addAccount` 新建带 `displayName` 账号后 / `reassignAccount` 改判账号到目标 artist 后 | `platform` 单键 | `setSourceName(artistId, platform, 该账号落定后的 display_name)` **MERGE**，与 rename 同一仓储方法；新账号即入参 `displayName`，改判即账号既有 `display_name` |

- **重算单一权威**：`resolveStandardName(repo.currentSourceNames(artistId)) → setCurrentName` 只由 `applyArtistNames` / `renamePlatformAccount` 两处、经同一 `recomputeStandardName` 触发；`writeBinding` **只维护来源事实、不独立产生标准名**。理由：
  1. 当前基线 `writeBinding` 从不调用 `setCurrentName`（`binding.js:85—152` 全文核读），绑定本身不设标准名，本轮不新增该行为；
  2. 若在 bind 内也重算，绑定瞬间的过渡标准名会被记为 `former`，破坏必须保留的 E02 用例——脚本 E（§4.4）实测 `E02-bind-with-recompute {"formerNames":["P_OLD","Y_OLD"],…}`，与 §1.3 期望 `["Y_OLD"]` 不符；
  3. 不构成「第二套读入 / 读时纠偏 / 事后补数据」：`currentSourceNames()` 仍是唯一读入，`setSourceName` 是写时登记，不是读时补。
- **B01 计算链（所选取）**：bind y `Y_BOUND` → `setSourceName(y,'Y_BOUND')`；bind p `P_OLD` → `setSourceName(p,'P_OLD')`；`rename p→'P_NEW'` → `setSourceName(p,'P_NEW')` → `recomputeStandardName` 读 `{y:'Y_BOUND',p:'P_NEW'}` → 按 GM-005 取 `Y_BOUND`。**不先调 `applyArtistNames` 也成立**（§1.3 R5 列）。
- **边界**：不恢复两套读入、不加读时纠偏、不事后补数据；**不给现有绑定入口暗加「先调 `applyArtistNames`」前置条件**（`writeBinding` 直接写）；不为改判分支回清旧画师来源（不做后置补数据）；`source_names` 是外部馈入的来源事实，不由账号在否派生。

### 4.3 落地断言（可观察行为，不验存储拓扑）

落 `tests/integration/identity/names.test.js`，与 E01a/E01b/E02 并列：

```js
test('R4SR-02 B01 绑定后直接改名仍取已知 Y 名', (t) => {
  const { repo } = identityFixture(t);
  const a = repo.createArtist();
  writeBinding(repo, { artistId:a, platform:'y', accountUid:'y-1', displayName:'Y_BOUND' }); // 不调 applyArtistNames
  const p = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_OLD' }).account.id;
  applyAccountChange(repo, p, { displayName:'P_NEW' });
  assert.equal(repo.currentName(a), 'Y_BOUND');
});
```

### 4.4 怎么验

- 复放 §1.3 脚本 A（`run(false)`=r4 原样 / `run(true)`=r5 修法，`@'…'@ | node --input-type=module`），实测输出对照：
```text
R4 B01-bind-only {"expected":"Y_BOUND","actual":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}
R5 B01-bind-only {"expected":"Y_BOUND","actual":"Y_BOUND","sourceNames":{"ywiki":null,"y":"Y_BOUND","d":null,"p":"P_NEW"}}
R5 E01a WIKI_NEW
R5 E01b Y_NAME
R5 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
```
  R5 的 E01a/E01b/E02 与 R4 列逐字一致 → 三个必须保留的连续操作用例未被改法破坏。
- 脚本 E（被否决替代「bind 内也重算」的后果，证明本设计为何不在 bind 重算）：在脚本 A 的 `fresh()`/`recompute`/`apply`/`rename` 基础上把 `bind` 改为「`setSourceName` 后也 `recompute`」，单独跑 E02 序列，本席实测输出：
```text
E02-bind-with-recompute {"formerNames":["P_OLD","Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
```
  （对照 §1.3 期望 `{"formerNames":["Y_OLD"],…}` 不符，故该替代不取。）脚本全文与脚本 A 同 `fresh()`，仅 `bind` 多一行 `recompute(repo,a)`；复放时把脚本 A 的 `bind` 的 `if (fix) repo.setSourceName(...)` 改为 `if (fix) { repo.setSourceName(...); recomputeStandardName(repo,a); }` 并以 `fix=true` 跑 E02 段即可。

### 4.5 自证（逐条不违反第 2—5 项）

- **第 2 项 模块化**：`writeBinding`（绑定域）单向调用 `repo.setSourceName`（仓储）；`names.js` 不 import `binding.js`（`import-graph.test.js` 既有断言保持）；领域用例直接内存库运行、脱离 UI。
- **第 3 项**（grep 事实）：现状 `binding.js:140` `repo.addAccount({…,displayName})` 建立显示名却无 `source_names` 写入，r4 改名路径 `names.js:46—53` 另按「ywiki 行＋账号行」两套事实重建；改后三入口共用 `setSourceName` 一个写、`currentSourceNames()` 一个读、`recomputeStandardName` 一个算，无旁路/覆写/兼容层/后置迁移。
- **第 4 项**（grep 事实）：只为**真实存在**的 `writeBinding` 写分支补登记（`binding.js:140` 新账号、`:108`/`:128` 改判），不为「尚无账号的来源名」另建对象、不加「先调 `applyArtistNames`」前置、不写不可达分支；`renamePlatformAccount` 的历史别名守卫（`names.js:41`）保留。
- **第 5 项**（grep 事实）：改前「各来源当前名」在 `applyArtistNames`（临时 `sources`）与 `renamePlatformAccount`（`names.js:46—53` 两处重建）多处表示；改后只在 `artist.source_names` 一处、由三入口同一方法维护，新增入口只调 `setSourceName`，不动重算逻辑。

---

## 5. R4SR-03：静态断言与权威实现矛盾 + `scan()` 契约错

### 5.1 放哪个文件

- `tests/integration/identity/schema-negative.test.js`：替换 r4:206—207 的负向断言为「遵守目录契约 + 正向单权威 + 排除消费方」的断言；`scan()` 助手（:27—40）**不改**。
- r4 §4.4「全目录零命中自证」（r4:215）的错误文字属 r4 原件、只读保留；由本方案 §5.2 收窄后的事实替代为当前有效口径。
- `src/server/identity/account-guard.js`（4 个 `require*`）、`binding.js`/`names.js`（收口）**保留 r4 §4.1/§4.2 改法**，**不删任何真实存在性守卫**（含 `candidate_not_found`，二审 §6.1 判不越权）。

### 5.2 怎么算（遵守 `scan()` 目录契约，只排除消费方重复、保留正向断言）

- 已读 `schema-negative.test.js:27—40` 确认：`scan(pattern, dirs)` 对每个 `dir` 调 `fs.readdirSync(dir, {withFileTypes:true})`，**参数是目录**；传文件路径会 `ENOTDIR`（§1.4 实测）；返回命中文件的正斜杠相对路径数组。
- r4:207 两处错：(A) 把 `binding.js` **文件**传给 `scan()` → `ENOTDIR`；(B) 用 `getAccount … notFound('account_not_found')` 在**身份域全目录**求 `[]`，但保留的 `requireAccount`（`account-guard.js:4—8`）正是该实现 → 收口后仍命中该文件（§1.4 `old-zero-selfproof`）。r4:215「全目录 `!x` 为 0」自证同样与 4 个真实守卫矛盾。
- **替换 r4:206—207 全部断言**为下列 4 条（落 `schema-negative.test.js`，`scan()` 不动）：

```js
// 正向：四个存在性错误码的权威实现恰各一处，且只在 account-guard.js（目录契约）
for (const code of ['account','artist','name','candidate']) {
  const re = new RegExp("notFound\\('" + code + "_not_found'\\)");
  assert.deepEqual(
    scan(re, ['src/server/identity']),
    ['src/server/identity/account-guard.js'],
    code,
  );
}
```

  - 该断言同时完成两件事：**正向**断言唯一权威实现存在且恰在 `account-guard.js`；**排除消费方重复实现**——若 `binding.js`/`names.js` 仍有该码，数组会多出文件而失败。不再单独写「`binding.js` 文件域 0 命中」或「全目录 `getAccount+notFound` 为 0」这类与权威实现冲突或违反目录契约的断言。`import-graph.test.js` 既有 4 断言保持不改（r4:208）。
- **收窄 r4:215 自证**：收口只针对 `get*()+notFound('…_not_found')` 存在性守卫——**改前 9 处 / 3 文件**（account-guard.js 1、binding.js 6、names.js 2，§1.2 grep）→ **改后 4 处 / 1 文件 `account-guard.js`**；消费方 0。其余 6 处 `if (!…)`（`routes.js:17` 输入校验、`repository.js:240` 读辅助返回 null、`binding.js:195/213/240/280` 幂等/校验/分派分支，§1.2 grep）本就不属该守卫规则、不因收口改动、不进零命中自证。**不得为通过断言删掉真实存在性守卫**。

### 5.3 怎么验

- 复放 §1.4 脚本 B（收口后内存副本 overlay，不改被审文件），实测输出：
```text
R4SR-03 account ["src/server/identity/account-guard.js"]
R4SR-03 artist ["src/server/identity/account-guard.js"]
R4SR-03 name ["src/server/identity/account-guard.js"]
R4SR-03 candidate ["src/server/identity/account-guard.js"]
R4SR-03 old-file-scope ENOTDIR
R4SR-03 old-zero-selfproof ["src/server/identity/account-guard.js"]
```
  前 4 行证明所提断言按写法返回期望值（非「确定失败」）；后 2 行分别复现 r4:207 的 `ENOTDIR` 与 r4:215「非零命中」，说明为何必须收窄。脚本用 `fs.readFileSync` 内存 overlay 模拟收口，不落盘。

### 5.4 自证（逐条不违反第 2—5 项）

- **第 2 项 模块化**：断言只在既有测试文件内、复用既有 `scan()`，不新增产品层 import/文件；`account-guard.js` 仍只 import `errors.js`。
- **第 3 项**（grep 事实）：改前 `_not_found'` 9 处 / 3 文件（§1.2），`restoreAccount`（`binding.js:254—255`）是第二套实现；改后 4 处 / 1 文件，无覆写/旁路。断言与唯一权威实现一致，不再冲突。
- **第 4 项**（grep 事实）：断言用「目录 + 精确错误码字面量」，不针对文件、不放无调用方公开面；4 个 `require*` 返回行均被真实调用方消费（`account.artist_id`、`row.name`、`candidate.evidence`）；6 处非守卫 `if(!…)` 不被误判为 0、不写不可达分支。
- **第 5 项**（grep 事实）：将来新增实体只加一个并列 `require*`、断言循环加一个 `code` 字符串，不动 `errors.js` 与各调用方判定逻辑；一处小改动只触一个守卫函数 + 一行断言数据。

---

## 6. R4SR-04：全 tests 零命中自命中

### 6.1 放哪个文件

- `tests/integration/identity/schema-negative.test.js`：把 r4:236/242/309 的 `scan(…, ['tests']) → []` 改为「区分检查文本与真实使用」的断言；`scan()` 不改。
- `src/web/shell/store.js` 的 R2C-04 产品改法（撤 `uiState` export、删 4 个零消费者字段、保留 `panelOpen`+`togglePanel`）**保留 r4 §5.1**；不制造消费者、不提前建 M5、不写新公开面。

### 6.2 怎么算（让扫描对象／匹配语义能区分真实使用与检查文本，消除自命中）

- 根因：r4:236 的正则字面量 `/\b(uiState|filterMode|searchDraft|scroll|overlay)\b/` 本身含五个待查词，且断言所在 `schema-negative.test.js` 就在 `['tests']` 扫描范围内 → 扫到自身（§1.4 `R4SR-04 fixed` 反例）。即使产品改法全部正确，r4 的 `[]` 断言也确定失败。r4:234/235 扫 `['src/web']`（检查文本在 tests，不在 src/web）**不自命中**，保留。
- **修法**：把「`tests` 全域 0 命中」改为「**恰只有检查文本所在文件命中**」——检查文本（断言自身的正则字面量）是允许的描述，任何**其它**测试文件出现这些词才是「真实消费者」，会让数组多出文件而失败：

```js
// 负向（区分检查文本与真实使用）：仅有本断言文件提到这些词，未为收口制造测试消费者
assert.deepEqual(
  scan(/\b(uiState|filterMode|searchDraft|scroll|overlay)\b/, ['tests']),
  ['tests/integration/identity/schema-negative.test.js'],
);
```

  - 同时保留 r4:233/234/235 三条 `src/web` 断言（`export const uiState` 0、4 字段 0、`uiState` 仅 store.js 1 文件），它们是产品侧「无公开面/无死字段」的实际判据，且检查文本不在扫描范围内、不自命中。
- 不制造消费者、不提前建 M5、不写新公开面：本修法只改断言的期望值与语义，产品代码不新增任何调用方或字段；真实使用（其它文件命中）与检查文本（checker 自身命中）被明确区分。

### 6.3 怎么验

- 复放 §1.4 脚本 B 的 R4SR-04 段 + §1.5 脚本 C（收口后 store.js overlay），实测输出：
```text
R4SR-04 fixed ["tests/integration/identity/schema-negative.test.js"]
export-const-uiState []
dead-fields []
uiState-only ["src/web/shell/store.js"]
```
  第 1 行证明新断言按写法返回确定期望值（不再自命中失败）；后 3 行证明保留的 `src/web` 断言在收口后返回期望值。当前 `tests/` 五词命中为 0（§1.2 Grep），故加断言后恰只有 checker 自身命中；任何其它测试文件若被塞入消费者，数组会多出文件而失败。

### 6.4 自证（逐条不违反第 2—5 项）

- **第 2 项 模块化**：只改测试文件内断言，产品分层不变；`src/web` 仍不 import server。
- **第 3 项**（grep 事实）：`src/web` 五词当前 6 命中全在 `store.js:4/6/7/8/9/13`（§1.2）；收口后 `export const uiState` 0、4 字段 0。无覆写/兼容层。
- **第 4 项**（grep 事实）：`AppBar.vue:3/8/12` 是 `togglePanel` 的真实消费者（§1.2），保留链不动；`tests/` 当前 0 命中（§1.2），不为通过断言造假消费者、不建 M5、不加不可达分支。
- **第 5 项**（grep 事实）：收口后 `store.js` 公开导出 2→1（`togglePanel`）、字段 5→1（`panelOpen`）；M5 加状态只改此一处 + 一条断言，不牵动其它文件。

---

## 7. R4SR-05：541 验收把存储表示写成通过条件

### 7.1 放哪个文件

- `tests/integration/identity/names.test.js`：删 r4:164 作为 541 通过条件的 `kind==='current'` 恰 1 行（及同一改法带入的 `listNames.length===3` 行形态计数），保留 `names.test.js:18` 当前名值断言与 `:22—24` 三名检索断言。
- `schema-negative.test.js:111`（`columns('artist_name').includes('kind')`）是**列存在**的结构断言、既非 541 通过条件也非 `kind` 分类计数，保持不改（r4 二审 §6.1 已核）。
- 不新增任何把 `kind` 枚举/行形态写进验收的断言。

### 7.2 怎么算（删除通过条件，保留行为断言）

- 回 `02_现行规则原件_已修正/GM_F01.json` list[4]（GM-005）核对：该条不含 `kind` 字段、互斥分类或「`current` 恰 1 行」的行形态要求；`kind` 取值收窄（r4 §3.2）是本工程的 `[选择]`（schema 表达），不是 GM-005 判据。把它写成 541 通过条件＝把工程选择冒充判据（r4:164 虽称「不验 kind 枚举」，仍要求该内部表示与计数）。
- **541 修后断言**（删 `names.test.js:19—21` 的 `kinds.filter(…).length===3` 整段、不留替代结构断言；r4:164 新增的硬条件全部删除）：

```js
test('541 各平台名全部作为别名保留且可检索', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y:'Y名', d:'D名', p:'P名' });
  assert.equal(repo.currentName(artistId), 'Y名');                     // 标准名优先级（可观察）
  for (const name of ['Y名','D名','P名']) {                            // 别名保留 + 三名检索（可观察）
    assert.deepEqual(searchArtists(repo, name).map(r => r.artistId), [artistId]);
  }
});
```

  - 通过条件只剩：标准名优先级（`currentName`）、别名保留与三名检索（`searchArtists`）。不验 `kind`、不验行数、不验 `source_names` 拓扑。
  - 确需结构验证时：`schema-negative.test.js:111` 仅验「`artist_name` 表有 `kind` 列」这一结构事实（列存在），与 541 判据分离、不冒充 GM-005；本轮不新增结构断言。

### 7.3 怎么验

- 复放 §1.3 脚本 A 的 `541` 段（`apply(repo,a,{y:'Y名',d:'D名',p:'P名'})` + `currentName` + 三名 `searchArtists`），实测输出：
```text
R5 541 {"currentName":"Y?","searches":[[1],[1],[1]]}
```
  （`Y名` 控制台显示为 `Y?` 为代码页口径，`searches` 三路均命中 `[1]` 证明 `currentName`/检索行为正确。）三条断言在收窄 CHECK（删 `platform`）后仍成立：Y名 为 current，D名/P名 为可检索别名，无 `kind` 分类计数参与；可观察行为正确的其它内部表示不会因缺 `kind='current'` 而失败。

### 7.4 自证（逐条不违反第 2—5 项）

- **第 2 项 模块化**：只删/改 `names.test.js` 一处用例，产品分层不变；`resolveStandardName` 纯函数测试（`tests/unit/identity/names.test.js`）保留。
- **第 3 项**（grep 事实）：`names.js:7/21/53` 的 `resolveStandardName` 判定不改；删 `kind='platform'`（r4 §3.2 保留）不删名称/出处行。本项无覆写/旁路。
- **第 4 项**（grep 事实）：不为「可观察行为正确的其它表示」加 `kind` 兜底校验、不写不可达分支；`searchArtists`（`repository.js:103—113`）仍「全 kind、排除已证伪」，不新增判定。
- **第 5 项**（grep 事实）：删掉 `kind==='current'` 计数后，541 不再与 `artist_name.kind` 的取值/行形态耦合；将来 schema `[选择]` 变化不牵动该用例（r4 原改法会牵动）。

---

## 8. 保留项与「本轮不处理」清单

### 8.1 必须保留（二审 §7「符合（设计层）」；本方案不重述、不推倒重来）

| 项 | 保留内容（回 r4 原件） |
|---|---|
| R2C-02 | `ensureName` 命中不 UPDATE（r4:127）；`kind` CHECK 收窄删 `platform`（r4:111）；`hoverNames` 不硬拼字符串（r4:158） |
| R2C-03 | 守卫收口方向，含 `candidate_not_found`（r4 §4.1/§4.2，二审 §6.1 判不越权）；`account-guard.js` 4 个 `require*` 不删 |
| R2C-04 | 产品改法：撤 `uiState` export、删 4 个零消费者字段、保留 `panelOpen`+`togglePanel`（r4 §5.1） |
| 回归用例 | E01a/E01b/E02 三个连续操作用例（r4 §6.1，二审实测三者均得期望值）；§1.3 R5 列输出与 R4 列一致 |
| `[选择]` | r4 §3.2（schema）、§4.1（守卫收口）、§5.1（store 收窄）已标理由＋替代，保留（见 §0.3 指针） |
| 结构测试 | `import-graph.test.js` 4 断言、`schema-negative.test.js:111` 列存在断言、`scan()` 助手：均不改 |

### 8.2 二审撤销的一审疑点（不重新塞进改法）

- **NFR4-02**（demote→promote 顺序防御）：二审 §5 撤销，不构成缺陷；本方案不新增顺序防御。
- **NFR4-03**（`renameArtist` 人工改名组合）：二审 §5 撤销；本方案不新增人工标准名覆写层。

### 8.3 本轮不处理（单列，避免修改半径扩散）

| 项 | 不处理原因 |
|---|---|
| **NF4SR-01** 来源快照与账号显示名分歧 | 二审 §4 判「非阻断」：来源快照是画师级来源选名、账号显示名是具体账号属性，02 无「给定快照改写全部账号」之规定；GM-130（list[14]）允许同平台多账号，一个来源键不等于所有账号显示名；用 id 引用不等于重复保存名称事实。**真实绑定事实未进入新选名输入的确定缺口已由 R4SR-02 阻断并整改**，本条不反向豁免、不扩改法。 |
| **NF4SR-02** §6.2 PowerShell UI 诊断命令取证范围 | 二审 §4 判「非阻断」：辅助诊断命令的取证范围/表达错误，不在拟落盘测试执行逻辑内；真正无法通过的拟落盘断言已按 R4SR-03/04 整改。本条不要求重做原 NF2-02 路由 grep、不改代码。 |
| r4 §7 的 NF2-01…04 / seq 552 / `identity_event` / `/api/health` / seq 539 / 用例名挂账 | 均为已知挂账或记录层/未决事项，r4 §7 已逐条登记；本轮只在 R4SR-01—05 范围内施工，不宣布其锁定或已实现。 |

以上任何一项若被塞进改法都会把修改半径扩散到记录层/未决挂账，违反最高要求第 5 项与「本轮不处理」约束。

---

## 9. 五项自证与逐条表态

> 以下为**方案设计层**自证：按本方案（r4 保留项 + r5 §3—§7 修订）施工后成立。当前代码候选仍绑定 `code-second-review-r1.md` 的 FAIL，本表态不宣布当前候选已 PASS，也不把阶段审转换为 B03 196 条全批完成。施工后由编码席产出新候选、重算 `m01-tree.txt` 并重绑定，按 AGENTS.md §5 回一审、候选一致后二审；只有二审明确 PASS 且证据完整才算完成。

### 9.1 五项逐条表态（PASS/FAIL + 一句理由）

| # | 最高要求 | 表态 | 一句理由 |
|---|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **PASS** | R4SR-02 用 `B01-bind-only`（不先调 `applyArtistNames`）补齐真实绑定入口、P 改名后仍取 `Y_BOUND`（§1.3 实跑）；E01a/E01b/E02 保留且 R5 列与 R4 列一致；R4SR-03/04 静态断言、R4SR-05 541 行为断言均经 §1.4/§1.5/§1.3 实跑返回期望值，无「确定失败」项；seq 集合不减少。 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **PASS** | 改动限于 `binding.js`/`names.js`/`repository.js` 既有分层 + 两个测试文件；`names.js` 不 import `binding.js`、web 不依赖 server，领域用例直接内存库运行脱离 UI。 |
| 3 | 禁止补丁套补丁：同一规则单一权威，不覆写/旁路/兼容层/后置迁移 | **PASS** | 来源事实三入口共用 `setSourceName` 一个写、`currentSourceNames()` 一个读、`recomputeStandardName` 一个算；守卫收成 `account-guard.js` 一处 4 码；schema 只在 001 一次成型（r4 保留）；R4SR-03 断言与唯一权威实现一致，不靠删守卫过关。 |
| 4 | 禁止给不存在的东西加判定校验：无无调用方公开面、不重复校验、不写不可达分支/回退 | **PASS** | 撤 `uiState` 公开导出、删 4 个零消费者字段、不造假消费者/不提前建 M5；U1/U2 不建空值回退；`writeBinding` 只补真实写分支、不加「先调 `applyArtistNames`」前置；541 不验 `kind`；R4SR-04 断言区分检查文本与真实使用。 |
| 5 | 留下良好修改空间：小改动不牵连太多，同一事实不重复表示 | **PASS** | 「各来源当前名」只存 `artist.source_names` 一处、重算一处；541 不再与 `kind` 取值/行形态耦合（R4SR-05）；新增入口只调 `setSourceName`、新增守卫只加一个 `require*` + 一行断言数据；U1/U2 的 `[选择]` 说明与通过条件分离。 |

### 9.2 附加约束核对

- `[选择]` 全部在方案阶段标出（§3.2/§3.3 补标 + §0.3 修正指针；r4 三处保留），不进任何断言、不作通过条件。
- 验收断言只验可观察行为（`currentName`/`hoverNames`/`searchArtists`/`B01` 改名结果）与结构（错误码单权威、`src/web` 公开面/死字段、列存在），不验 `source_names` 拓扑、`kind` 枚举/行计数。
- 本方案未重述 02 规则原文；判据回 `02_现行规则原件_已修正/`（§0.2）。
- 本轮只读：未改 r4 / r4 一审 / r4 二审 / `fill.json` / `rule-table.md` / `construction-plan.md` / `r3` / `m01-tree.txt` / 任何 `src`/`tests` 文件；所有实测数字来自 §1 本席命令，无照抄一审/二审/主控数字。
- 新增静态断言均给出本席自跑的验证证据（§1.4/§1.5 脚本 B/C，证明按拟断言写法返回期望值）；新增领域回归断言均给出可复放脚本与实际输出（§1.3 脚本 A，含 `B01-bind-only` 与 E01a/E01b/E02；§4.4 脚本 E）。

> 功能完整与第 2—5 项并列：本方案五项同时 PASS（设计层），不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。方案两审 PASS 后方可由主控另派编码席施工。
