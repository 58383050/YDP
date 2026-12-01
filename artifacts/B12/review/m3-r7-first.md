# 一审（增量）：B12 M3 r7

**结论：9/10 闭合，1 条阻断（F-03 首口身份），5 条观察（均不改判定）。**

审核对象：`artifacts/B12/review/m3-second.md` 的 F-01…F-10 是否真闭合，以及本轮 Diff 的直接消费方。候选＝HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04` 上的当前未提交工作区；Node `v24.21.0`。已 PASS 项不重开。

口径：逐条自跑命令取证；`文件:行` 按当前工作区。分母＝派单列出的 10 条阻断。闭合判定以「二审描述的那条缺陷是否消除」为线，另按派单逐项断言复核；派单断言未成立的单独记阻断。

## 阻断项

### F-03 · 存在性首口不是该画师反查获授端口

派单三条：① 总口数＝1 原口＋4 备用＝5；② 存在性首口＝该画师反查获授端口；③ 5 口中第 5 口 `present` → 判 `present`。**①③ 成立，② 不成立。**

- ①③：`src/server/platform/port-pool.js:37`（`EXISTENCE_PORT_COUNT = 1 + LIMITS.MAX_ALTERNATE_PORTS`）、`:212-221`（原口 1＋备用最多 4）；`src/server/identity/artist-existence.js:6,64,70`（默认 5、`slice(0, 5)`）。用例 `tests/unit/b12/946-artist-existence.test.mjs`「946 多口总数含原口最多 5…」与 `tests/unit/b12/946-r7-regressions.test.mjs`「946 r7 F-03…」通过。
- ② 失败：反查获授端口在 `src/server/wiring/artist-rename-startup.js:47-59` 用完即 `slot.release()`，没有返回；存在性在 `:22-43` **另取一个池位**，把这次新授的 `slot.port` 当作 `target.reversePort`（`artist-existence.js:66` 的首口）。两次 `pool.acquire` 之间池状态可变，首口就不是反查口。
- 自跑（脚本化池、真实 `createStartupArtistRenameWiring`）：池给反查 7912、给存在性 7911 →

```text
{"result":{"renamed":1,"skipped":[]},"calls":[["illust",7912],["user",7912],["/ajax/user/1104?full=1",7911]],"lookupPort":7912,"existenceFirst":7911}
F03_FIRST_EQ_LOOKUP=false
```

- 对照（真实池＋二审原场景：占满 7911 的 AJAX 槽）：两次都授 7912，二审那条证据本身已修复 →

```text
{"result":{"renamed":1,"skipped":[]},"lookupPort":7912,"probePorts":[7912],"existencePorts":[7911,7912,7913,7914,7915]}
```

- 影响面：受检集合仍含反查口（作为备用），最坏结果是 `uncertain`（保留原名），不会产生假 `absent`；但派单②的字面义务未落地。`observation.port`（`src/server/identity/artist-rename-service.js:23`）本来已记下这个口，却没有消费方（见 W-04）。
- 口径分歧（交主控分诊）：若②的原意是「存在性这次请求获授的口」，本项成立（二审原场景已见首口 7912＝反查口 7912）；若按派单字面「该画师反查（作品号→画师）获授端口」，则不成立。本席按字面判阻断。
- 修法方向（一处）：`resolveNames` 把反查 `slot.port` 随结果返回（或反查池位保持到存在性结束），`src/server/wiring/artist-rename.js:77-82` 把该口传进 `exists`，`artist-rename-startup.js:34` 用它当 `reversePort`；不要再用存在性自取的口顶替。

## 通过项

### F-01 · 站点信号判定先于 404 ✓

- 判定顺序：`src/server/identity/artist-existence.js:23`（challenge 在 404 分支 `:33` 之前）、`:12-14`（403/429/`cfMitigated=challenge`）。
- P `present` 精确：`:30`（`status===200 && error===false && body.userId===uid`）；P `absent` 专属正文：`:33` + `:5`（`message` 全等，非 `includes`）。
- Y/D 只认 200＋空数组：`:46-47`（先 `ok`/`errorKind`/challenge，再 `status!==200 → uncertain`）、`:57`（`rows.length===0 → absent`）。
- 用例：`node --test --test-reporter=tap tests/unit/b12/946-artist-existence.test.mjs` →

```text
# tests 10
# pass 10
# fail 0
# skipped 0
```

- 真实 `httpGet`＋真实探针（本机服务回放四种反例）：

```text
404 HTML {"verdict":"uncertain","reason":"read_failed"}
503+UID {"verdict":"uncertain","reason":"identity_mismatch"}
challenge {"verdict":"uncertain","reason":"network"}
Y 503 [] {"verdict":"uncertain","reason":"http_status"}
P present {"verdict":"present","reason":"user_id_match","uid":"18026","id":"18026"}
```

### F-02 · 同站对照、P 对照带 UID、无同站对照零请求 ✓

- 选择按目标平台：`src/server/wiring/startup-artist-rename.js:12-17`（`currentSourceNames(artist.id)[platform.toLowerCase()]`）；P 必须带绑定 UID：`:18-21`。
- 兜底：`src/server/identity/artist-existence.js:77-86`（`platform` 不等或 P 缺 `uid` → `control_unavailable`，**在** `control()` 调用之前返回）。
- 用例：`node --test --test-reporter=tap tests/unit/b12/946-r7-regressions.test.mjs`「946 r7 F-02…」通过（`controlCalls=[{platform:'P',uid:'9001'}]`；跨站 D 对照时 `noControlCalls=[]`）。同文件 10/10 通过。
- 观察：选择对照时只按名字排除目标，见 W-01。

### F-04 · Y 反查读标签分类 ✓

- `src/server/platform/adapters/yandere.js:69-78`：`api_version=2`、`tags=id:<id>`、`include_tags=1`、`limit=20`（与冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:7362-7385` 同形）。
- `src/server/identity/work-artist.js:51-55`：无 `artist:` 前缀时取分类表；`artistFromTagMap` 只认 `kind==='artist'`（`:16-19`），无该分类则不产名字、不改名。
- 真实适配器自跑（本机回放 `artist_plain`）：

```text
{"result":{"ok":true,"source":"Y","workId":"203","accountUid":"","name":"artist_plain"},"seen":["/post.json?tags=id%3A203&limit=20","/post.json?api_version=2&tags=id%3A203&include_tags=1&limit=20"]}
```

### F-05 · 闸检查最终采用的来源与名字 ✓

- `src/server/wiring/artist-rename.js:73-85`：先 `standardName(...)` 得 `chosen`，再用 `chosen.source`/`chosen.name` 过闸；`uid` 只用于 P。
- 用例：「946 r7 F-05…」断言 D/Y 双来源、优先级取 Y 时 `checked[0].name === 'better_y'`，通过。

### F-06 · 快照含 YWiki、比较磁盘目录名 ✓

- `src/server/wiring/artist-rename.js:23-31`（快照＝`identityRepo.currentSourceNames(artistId)` ∪ 反查结果）；`src/server/identity/repository.js:114-121` 返回键集 `{ywiki,y,d,p}`；`src/server/identity/names.js:6-13` 把 `ywiki` 排在第一。
- 比较对象：`artist-rename.js:86`（`folder === chosen.name`），`folder` 取 `library.repo.listFolders()` 的 `rel_path`，不是 `currentName`。
- 用例：「946 r7 F-06…」断言 `written=[{source:'ywiki',name:'WikiGood'},{current:'WikiGood'}]`，且 `currentName=Current104`、目录 `OldFolder` 时仍改名，通过。

### F-07 · 网络失败在画师边界收口、跳过原因可观测 ✓

- `src/server/wiring/artist-rename.js:66-67`：任一样本 `!resolved.ok` 立即返回该画师；`:112` 逐条 `logger`；`src/server/main.js:399` 注入 `logger: (line) => console.log(line)`。
- 用例：「946 r7 F-07…」断言一样本失败时 `renamed=0`、无事件，且 `logger` 收到 `artist rename skipped: 1 target_folder_exists`；`tests/integration/b12/946-startup-autorename.test.mjs` 4/4 通过（含「单个代表作品反查失败时该画师保留原名并跳过」）。

### F-08 · 身份写入与三处搬迁同一事务边界 ✓

- `src/server/library/renamer.js:131-166`：`repo.transaction(() => { doRename({commitDb:false}); if (moved.renamed) applyIdentity(); })`；失败 `catch` 先 `undoOperations(fsOps, operations)`，事务回滚路径写入。
- 用例：「946 r7 F-08…」用真实 SQLite 触发器在 `current` 名写入处抛错：图库与包根均在原位、`currentName` 仍 `OldIdentity`、`events=[]`，通过。

### F-09 · 无生产用途的新增面与重复取数已除 ✓

- `rg -n "checkPixivArtist|checkNamedArtist|artistAccountUid" src` 只剩模块内定义与内部调用：

```text
src\server\identity\artist-existence.js:20:async function checkPixivArtist({ uid, getJson, egress }) {
src\server\identity\artist-existence.js:40:async function checkNamedArtist({ platform, name, getJson, egress }) {
src\server\identity\artist-existence.js:109:    if (platform === 'P') return checkPixivArtist({ uid, getJson: get });
src\server\identity\artist-existence.js:110:    return checkNamedArtist({ platform, name, getJson: get });
```

- `artistAccountUid` 0 命中；D `fetchArtist` 已无 `egress` 形参（`src/server/platform/adapters/danbooru.js:62-66`）。
- `fetchUser` 解包：`src/server/platform/adapters/pixiv.js:41` 的 `getJson` 已取一层 `body`，`:80-86` 直接读 `userId`/`name`。
- 同一 UID 不再双请求：`src/server/identity/artist-rename-service.js:18-25` 产出 `observation:{verdict:'present'}`，`src/server/wiring/artist-rename.js:76` 据此跳过存在性。
- D 无列表回退：`src/server/identity/work-artist.js:36-45` 只走 `fetchPost`。
- 真实链自跑（真实 pixiv 适配器＋本机代理出口）：

```text
{"result":{"renamed":1,"skipped":[]},"originHits":["/ajax/illust/1104","/ajax/user/1104?full=1"],"proxyHits":["http://127.0.0.1:7938/ajax/illust/1104","http://127.0.0.1:7938/ajax/user/1104?full=1"]}
```

- 备注：两个适配器的 `fetchArtist` 仍无生产调用方，但那是 M3 之前既有面（现仅 `tests/integration/platform/adapters.test.js` 读取）；本轮只摘掉新增的 `egress` 形参，不重开旧面。

### F-10 · D 单作品请求携带获授出口 ✓

- `src/server/platform/adapters/danbooru.js:12-13`（`getJson(path, egress)` → `httpGet({egress})`）、`:49-50`（`fetchPost` 传入 `egress`）。
- 用例：「946 r7 F-10…」用真实 `createDanbooruClient`＋本机代理，`proxySeen` 与 origin 各命中 `/posts/301.json`，通过。

## 观察项

### W-01 · 对照可能选中目标画师自身（按名字排除，不按 artistId）

- `src/server/wiring/startup-artist-rename.js:15-17`：`if (!name || name === excludeName) continue;`。`excludeName` 是本次要检查的名字；目标画师**已存**的来源名与它不同（正是要改名的那类画师）时，目标会把自己当对照。
- 真实身份库＋真实 wiring 自跑（两个画师，站点只对 `NewY` 回 `[]`）：

```text
storedNames [["ControlY",{"ywiki":null,"y":"ControlY","d":null,"p":null}],["OldY",{"ywiki":null,"y":"OldY","d":null,"p":null}]]
artist rename skipped: 1 artist_absent
artist rename skipped: 2 artist_absent
{"result":{"renamed":0,"skipped":[{"artistId":1,"from":"ControlY","reason":"artist_absent"},{"artistId":2,"from":"OldY","reason":"artist_absent"}]},"calls":[["/artist.json?name=NewY","port"],["/artist.json?name=ControlY","direct"],["/artist.json?name=NewY","port"],["/artist.json?name=ControlY","direct"]]}
```

- 两条对照请求用的都是该画师自己的旧名（`ControlY`/`OldY`），不是另一个画师。今天这条只影响「是否改名」（`artist_absent` 即跳过）；按 R-07 的二态落地，`不存在` 会进删除／重查，届时会成为假判死入口。建议按 `artistId` 排除目标（`controlArtist(..., excludeArtistId)`），并在 R-07 落地前补一条「对照必须是另一画师」的用例。
- 归 WARNING 而非 FAIL：二审 F-02 描述的两条（跨平台对照、P 无 UID）均已消除；本条需站点同时出现「作品标签给的名字查不到、旧名仍能查到」才会触发，实测样本（`$ami`/`feofandik`）未出现该形态，按 `REVIEW.md` §2 归观察。

### W-02 · 端口总数公式两处重复

- `src/server/platform/port-pool.js:37` 与 `src/server/identity/artist-existence.js:6` 各写一次 `1 + LIMITS.MAX_ALTERNATE_PORTS`。两处都从 `LIMITS` 派生，暂不会漂移，但属「同一事实两处表示」。建议由 `port-pool.js` 导出该常量，`artist-existence.js` 引用。

### W-03 · 改名入口的前置校验与 gate 协议重复

- `src/server/library/renamer.js:105-112,123-127`（`renameArtistFolderOnce`）与 `:132-139,159-164`（`renameArtistFolderWithIdentity`）是同一段 `artistId/standardName` 校验＋`gate.assertRenameAllowed/pause/resume`＋`UndoFailure` 透传。核心 `doRename` 仍是单点，但外壳重复；建议抽一个共用包装（如 `withRenameGate(request, body)`）。

### W-04 · 死字段与不可达兜底

- `src/server/identity/artist-rename-service.js:23` 写入 `observation.port`，`src/server/wiring/artist-rename.js:69,76` 只读 `verdict`；`observation.port` 无读者。
- `src/server/wiring/artist-existence-control.js:5-9` 的 `artist ?? findControl?.()` 兜底不可达：`confirmArtistAbsence` 只在 `artist != null` 后调用 `control()`（`artist-existence.js:78-82`），且 `findControl()` 不带平台参数时返回 `null`（`startup-artist-rename.js:13-14`）。

### W-05 · 累积 Diff 里的注释删减（非本轮判定依据）

- `git diff -- src/server/platform/port-pool.js` 删了 `setQualification` 七项、`exitSharedWithOtherAccount` 三态、`switchPort` 换口纪律等注释；`git diff -- src/server/platform/adapters/yandere.js` 删了 `toPostedAtMs` 单位、`1066` 变体、`GM-018` 排序键等注释。HEAD `797ed3b` 早于整个 M3，无法从 `git diff` 区分是哪一轮删的，故只记观察：这些注释是需求锚点，建议后续补回，不要以「文件变小」为由长期缺失。

## 附加核查

**是否引入第二套实现。**

- 站点信号解析：仅 `src/server/identity/artist-existence.js`（`PIXIV_MISSING_BODY` 只此一处，`rg` 0 其他命中）。✓
- 标准名：仅 `src/server/identity/names.js:6-13`；`artist-rename.js:23-31` 只是组装快照后调用它。✓
- 端口上限：公式两处（W-02）。`switchPort` 仍用 `LIMITS.MAX_ALTERNATE_PORTS` 作备用数（`port-pool.js:267`），语义未被 `EXISTENCE_PORT_COUNT` 改写。✓（除 W-02）
- 改名事务：文件/路径搬迁仍只有 `doRename` 一处；身份写入新入口 `renameArtistFolderWithIdentity` 的外壳重复见 W-03。✓（除 W-03）

**新增用例能否区分「实现缺失」与「测试写错」。** 逐条核对红态来源，均落在被测代码行为：

- F-01：旧序（404 在 challenge 前、`includes` 判正文）→ `challenge+专属正文` 得 `absent`；现断言 `uncertain`。
- F-02：旧选择（任意平台、无 UID）→ 跨站 D 对照会真发请求；现断言 `noControlCalls=[]`。
- F-03：旧 `existencePorts()` 返回 4 口；现断言 5 口全列。
- F-04：旧不调 `fetchPostTags` → `name=''`；现断言 `artist_plain`。
- F-05：旧查 `names[0]` → `different_d`；现断言 `better_y`。
- F-06：旧快照无 `ywiki` → 选 `NewGood`；现断言 `WikiGood`。
- F-07：旧继续累加样本 → `renamed=1`；现断言 `0` 且无事件。
- F-08：旧在事务外写身份 → 目录已搬走；现断言原位。
- F-09：旧 `body.body` 双层解包 → `user.name=''`；旧无条件发存在性 → `existsCalls=1`；现分别断言名字正确、`0`。
- F-10：旧 `getJson(path)` 丢 `egress` → `proxySeen=0`；现断言 `1`。
- 唯一非行为断言：`946 r7 F-03` 里的 `assert.equal(LIMITS.MAX_ALTERNATE_PORTS, 4)` 是常量断言，不构成行为红态；同文件第 5 口用例承担行为断言。

**全量口径。** 自跑一次：

```text
node --test --test-reporter=tap
# tests 2371
# pass 2370
# fail 0
# cancelled 0
# skipped 1
# todo 0
```

与报告「两次 2370 pass / 0 fail / 1 skip」一致。偶发归因成立：`tests/integration/download/1030-selected-y-tags-chain.test.js` 只 import `download/_fixture`、`platform/works/admission`、`crawl/repository`、`waterfall/domain`、`adapters/registry`、`download/size-admission`、`download/card-resolver`、`platform/works/metadata`；`adapters/registry.js` 不 import 三个被改适配器。`tests/integration/restore/799-pending-nonblocking.test.js` 只 import `db`、`wiring/download-domain`、`restore/_fixture`（后者 import `library/routes`、`download/*`、`restore-domain`）。两边都不触及 r7 报告列出的改动面（`renamer.js`、`main.js`、三个适配器、`port-pool.js` 与 7 个新文件）。

**技术出口。**

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | `# tests 135 / # pass 135 / # fail 0 / # skipped 0` |
| `node --test --test-reporter=tap` | `# tests 2371 / # pass 2370 / # fail 0 / # cancelled 0 / # skipped 1` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `已实现 153 / 待依赖 3 / 未实现 6`，`PASS BATCH-TABLE B12` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1799` |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-m3-r7-first-contract.json` | `SNAPSHOT modules=442 seq=252/2 missing=0 state=20` |
| `Get-ChildItem src,tests … >20000` | `CODE_COUNT=0`，`main.js bytes=19553` |

结构面：新模块均为工厂函数、无 `extends`、无未登记模块级可变状态（`export-contract` 的 `state=20` 与二审一致）。

## 附录 · 复跑探针

以下脚本在仓库根目录执行；只读产品代码，不写仓库。`__REPO__` 替换为 `file:///` + 仓库绝对路径（空格编码为 `%20`）。

### A. F-03 首口身份（脚本化池）

```js
import { createStartupArtistRenameWiring } from "__REPO__/src/server/wiring/startup-artist-rename.js";
const calls = [];
const grants = [7912, 7911];
const pool = {
  acquire() { const port = grants.shift(); return { wait: Promise.resolve({ port, release() {} }) }; },
  existencePorts() { return [7911, 7912]; },
};
const identityRepo = {
  transaction: (fn) => fn(), nameSourceOrder: () => ["Y", "D", "P"],
  currentSourceNames: () => ({}), currentName: () => "旧名",
  setSourceName: () => {}, setCurrentName: () => {}, listArtists: () => [{ id: 1 }], listAccounts: () => [],
};
const library = {
  repo: { listFolders: () => [{ artist_id: 1, rel_path: "旧名" }], listFiles: () => [{ rel_path: "1104 p0 旧名.jpg" }] },
  renamer: { renameArtistFolderWithIdentity: () => ({ ok: true, renamed: true }) },
};
const clientFor = () => ({
  fetchIllust: async (id, opts) => { calls.push(["illust", opts?.egress?.port]); return { ok: true, illust: { sourceWorkId: "1104", artistName: "NewGood" } }; },
  fetchUser: async (uid, opts) => { calls.push(["user", opts?.egress?.port]); return { ok: true, user: { uid, name: "" } }; },
});
const httpGet = async (url, opts) => {
  const u = new URL(url);
  calls.push([u.pathname + u.search, opts?.egress?.port]);
  if (u.pathname === "/ajax/user/1104") {
    return { ok: true, status: 200, errorKind: null, body: JSON.stringify({ error: false, body: { userId: "1104", name: "NewGood" } }), headers: {} };
  }
  return { ok: true, status: 200, errorKind: null, body: "{}", headers: {} };
};
const db = { prepare: () => ({ get: () => ({ d: "https://www.pixiv.net" }) }) };
const job = createStartupArtistRenameWiring({ db, identityRepo, library, clientFor, pool, publishPanel: () => {}, httpGet });
const result = await job.run();
const lookupPort = calls.find(([k]) => k === "illust")?.[1];
const existenceFirst = calls.filter(([k]) => k === "/ajax/user/1104?full=1").map(([, p]) => p)[0];
console.log(JSON.stringify({ result, calls, lookupPort, existenceFirst }));
console.log("F03_FIRST_EQ_LOOKUP=" + String(existenceFirst === lookupPort));
```

### B. F-03 真实池＋二审场景

```js
import { createPortPool } from "__REPO__/src/server/platform/port-pool.js";
import { LIMITS } from "__REPO__/src/server/platform/limits.js";
import { startArtistRenameAtStartup } from "__REPO__/src/server/wiring/artist-rename-startup.js";
const ev = { listener: true, cookieAccountUid: "u", resourceAccess: true, exitHealth: true, isolation: true, cooldownClear: true, nodeIsolation: true };
const pool = createPortPool();
for (const p of LIMITS.PORT_CANDIDATES.slice(0, 5)) pool.setQualification(p, ev);
const holds = await Promise.all(Array.from({ length: LIMITS.AJAX_CONCURRENCY_PER_PORT }, () => pool.acquire({ kind: "ajax", category: "catalog", tier: "background", batchCount: 0 }).wait));
let lookupPort = null;
const probePorts = [];
const identityRepo = {
  transaction: (fn) => fn(), nameSourceOrder: () => ["Y", "D", "P"],
  currentSourceNames: () => ({}), currentName: () => "OLD",
  setSourceName: () => {}, setCurrentName: () => {}, listArtists: () => [{ id: 1 }], listAccounts: () => [],
};
const library = {
  repo: { listFolders: () => [{ artist_id: 1, rel_path: "OLD" }], listFiles: () => [{ rel_path: "1104 p0 OLD.jpg" }] },
  renamer: { renameArtistFolderWithIdentity: () => ({ ok: true, renamed: true }) },
};
const clients = () => ({
  fetchIllust: async (id, opts) => { lookupPort = opts?.egress?.port ?? null; return { ok: true, illust: { sourceWorkId: "1104", artistName: "NewP" } }; },
  fetchUser: async () => ({ ok: false, outcome: "http_429", user: null }),
});
const job = startArtistRenameAtStartup({
  identityRepo, library, clients, pool, publish: () => {}, logger: () => {},
  probe: async ({ egress }) => { probePorts.push(egress.port); return { verdict: "present" }; },
  control: async () => ({ verdict: "present" }),
  getPorts: () => pool.existencePorts(),
  findControl: () => ({ platform: "P", uid: "9001", name: "ctl" }),
});
console.log(JSON.stringify({ result: await job.run(), lookupPort, probePorts, existencePorts: pool.existencePorts() }));
for (const h of holds) h.release();
```

### C. F-02 对照自选（真实身份库）

```js
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openDatabase, migrate } from "__REPO__/src/server/db.js";
import { createIdentityRepository } from "__REPO__/src/server/identity/repository.js";
import { createLibraryServices } from "__REPO__/src/server/library/routes.js";
import { createStartupArtistRenameWiring } from "__REPO__/src/server/wiring/startup-artist-rename.js";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "b12-r7-f02-"));
const gallery = path.join(dir, "gallery");
const packages = path.join(dir, "packages");
fs.mkdirSync(gallery); fs.mkdirSync(packages);
const db = openDatabase(path.join(dir, "t.db")); migrate(db);
const repo = createIdentityRepository(db);
const library = createLibraryServices({ db, identityRepo: repo, config: { libraryRoot: gallery }, schedule: () => {} });
library.pathConfig.setPackageRoot(packages);
for (const [folder, file] of [["OldY", "yande.re 777 OldY.jpg"], ["ControlY", "yande.re 888 ControlY.jpg"]]) {
  fs.mkdirSync(path.join(gallery, folder), { recursive: true });
  fs.writeFileSync(path.join(gallery, folder, file), "x");
  fs.mkdirSync(path.join(packages, folder), { recursive: true });
  fs.writeFileSync(path.join(packages, folder, file.replace(/\.jpg$/, ".mpkg")), "x");
}
library.scanner.scan();
const byName = Object.fromEntries(repo.listArtists().map((a) => [repo.currentName(a.id), a.id]));
repo.setSourceName(byName.OldY, "y", "OldY");
repo.setSourceName(byName.ControlY, "y", "ControlY");
const calls = [];
const pool = { acquire() { return { wait: Promise.resolve({ port: 7911, release() {} }) }; }, existencePorts() { return [7911]; } };
const clientFor = () => ({ fetchPosts: async () => ({ ok: true, works: [{ tags: ["artist:NewY", "scenery"] }] }) });
const httpGet = async (url, opts) => {
  const u = new URL(url); calls.push([u.pathname + u.search, opts?.egress?.kind ?? opts?.egress?.port]);
  const name = u.searchParams.get("name");
  if (name !== "NewY") return { ok: true, status: 200, errorKind: null, body: JSON.stringify([{ id: 9, name }]), headers: {} };
  return { ok: true, status: 200, errorKind: null, body: "[]", headers: {} };
};
const job = createStartupArtistRenameWiring({
  db: { prepare: () => ({ get: () => ({ d: "https://yande.re" }) }) },
  identityRepo: repo, library, clientFor, pool, publishPanel: () => {}, httpGet,
});
console.log(JSON.stringify({ result: await job.run(), calls }));
db.close();
fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
```

### D. F-01 真实 `httpGet` 回放

```js
import http from "node:http";
import { once } from "node:events";
import { createArtistExistenceProbe } from "__REPO__/src/server/identity/artist-existence.js";
import { httpGet } from "__REPO__/src/server/platform/http-get.js";
const M = "User has left pixiv or the user ID does not exist.";
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  const send = (status, body, extra = {}) => { res.writeHead(status, { "Content-Type": "application/json", ...extra }); res.end(typeof body === "string" ? body : JSON.stringify(body)); };
  if (u.pathname === "/ajax/user/9001") return send(404, "<html>" + M + "</html>");
  if (u.pathname === "/ajax/user/9002") return send(503, { error: false, body: { userId: "9002" } });
  if (u.pathname === "/ajax/user/1102") return send(404, { error: true, message: M, body: [] }, { "cf-mitigated": "challenge" });
  if (u.pathname === "/artist.json") return send(503, []);
  if (u.pathname === "/ajax/user/18026") return send(200, { error: false, body: { userId: "18026", name: "ok" } });
  return send(200, {});
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
const probe = createArtistExistenceProbe({ originOf: () => origin, httpGet }).probe;
for (const [label, target] of [["404 HTML", { platform: "P", uid: "9001" }], ["503+UID", { platform: "P", uid: "9002" }], ["challenge", { platform: "P", uid: "1102" }], ["Y 503 []", { platform: "Y", name: "x" }], ["P present", { platform: "P", uid: "18026" }]]) {
  console.log(label, JSON.stringify(await probe(target)));
}
server.closeAllConnections(); server.close();
```

### E. F-09 真实链（pixiv 适配器＋代理出口）

```js
import http from "node:http";
import { once } from "node:events";
import { createPixivClient } from "__REPO__/src/server/platform/adapters/pixiv.js";
import { createStartupArtistRenameWiring } from "__REPO__/src/server/wiring/startup-artist-rename.js";
const hits = [];
const server = http.createServer((req, res) => {
  hits.push(req.url);
  res.writeHead(200, { "content-type": "application/json" });
  if (req.url.startsWith("/ajax/illust/")) return res.end(JSON.stringify({ body: { id: 1104, userId: 1104, userName: "NewP" } }));
  return res.end(JSON.stringify({ body: { error: false, userId: 1104, name: "NewP" } }));
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
const proxyHits = [];
const proxy = http.createServer((req, res) => {
  proxyHits.push(req.url);
  const u = new URL(req.url);
  const up = http.request({ host: u.hostname, port: u.port, path: u.pathname + u.search, method: req.method, headers: req.headers }, (r) => {
    res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res);
  });
  up.on("error", () => { res.writeHead(502); res.end(); });
  req.pipe(up);
});
proxy.listen(0, "127.0.0.1");
await once(proxy, "listening");
const client = createPixivClient({ origin });
const pool = { acquire() { return { wait: Promise.resolve({ port: proxy.address().port, release() {} }) }; }, existencePorts() { return [proxy.address().port]; } };
const identityRepo = {
  transaction: (fn) => fn(), nameSourceOrder: () => ["Y", "D", "P"],
  currentSourceNames: () => ({}), currentName: () => "OLD",
  setSourceName: () => {}, setCurrentName: () => {}, listArtists: () => [{ id: 1 }], listAccounts: () => [],
};
const library = {
  repo: { listFolders: () => [{ artist_id: 1, rel_path: "OLD" }], listFiles: () => [{ rel_path: "1104 p0 OLD.jpg" }] },
  renamer: { renameArtistFolderWithIdentity: () => ({ ok: true, renamed: true }) },
};
const job = createStartupArtistRenameWiring({
  db: { prepare: () => ({ get: () => ({ d: "https://www.pixiv.net" }) }) },
  identityRepo, library, clientFor: () => client, pool, publishPanel: () => {},
});
console.log(JSON.stringify({ result: await job.run(), originHits: hits, proxyHits }));
server.closeAllConnections(); server.close(); proxy.closeAllConnections(); proxy.close();
```

M3_R7_FIRST_END: closed=9/10 fail=1 warn=5
