# 二审：B12 M3

**FAIL · 5/18 项通过，10 条阻断，0 条观察。**

审核对象为 B12 M3、seq 946 与 832 的当前未提交候选。按 `artifacts/B12/rulings.md:99-185` 复核 R-06 的站点证据口径、R-07 画师存在性和 R-08 启动改名。对照已存实测 `artifacts/B12/artist-existence-probe-2026-11-30/report.md:5-41`。本单的 946 证据限于派单列出的反查和存在性链，作品失效写入及恢复另见 `artifacts/B12/debt.md:15`。闭合数以派单逐项的 7 项存在性、6 项启动改名、5 项结构红线为分母。

候选定位：HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`。按 `git hash-object` 记录当前工作区 `main.js` 为 `b7fdef93c150a014cb73a0ba1e745bdf3b83d64a`，`artist-existence.js` 为 `bee1adaa6dad0eb06bfd39fbfd7ad8284d32f3c0`，`artist-rename.js` 为 `627e6d0faa47e5ceae5a3b6f2618159d959ea5a1`，`startup-artist-rename.js` 为 `4808fb89193cb67c626cfdc42c9ea704cae85845`，`port-pool.js` 为 `0f56d8066c9402b7eaf5260b458c53f3b6517663`。Node `v24.21.0`。

## 阻断项

### F-01 · 站点信号判定提前接受非结论响应

- P 的 `404` 分支在挑战检查前。该分支只做字符串包含检测，未解析和核对专属 JSON。UID 命中分支也未要求 `200` 和 `error:false`。证据在 `src/server/identity/artist-existence.js:15-35`。Y/D 共用的名字判定只检查传输成功，任意 HTTP 状态的空数组都走 `absent`，见同文件 `:38-55`。`src/server/platform/http-get.js:103-110` 的 `ok:true` 表示已读完 HTTP 响应，覆盖非 2xx。
- 运行附录 `auth`。实际启动看到 `/ajax/user/1102?full=1` 的专属 404 正文带 `cf-mitigated: challenge`，结果为 `OldChallenge → artist_absent`。真实 HTTP 解析的独立对照输出为 `P/9001 404 HTML → absent/pixiv_missing_user`、`P/9002 503 + 匹配 UID → present/user_id_match`、`Y/broken_status 503 [] → absent/empty_result`。同一探针的通用 P 404、半读断线和 Y 近似名均为 `uncertain`，说明反例落在状态码、正文契约与挑战检查的具体缺口。

### F-02 · 降级对照跨平台且 P 对照无法携带 UID

- `src/server/wiring/startup-artist-rename.js:12-20,23-28` 取第一个恰有任意平台来源名的画师，未把目标平台传给这个选择过程，返回值也没有 P UID。`src/server/wiring/artist-existence-control.js:5-9` 丢弃调用参数，直接请求选出的画师。`src/server/identity/artist-existence.js:70-74,93-98` 接受对照的任意平台 `present`，P 对照缺 UID 则返回 `missing_uid`。
- 运行附录 `auth`。库中对照只有 D 来源名 `control_d`。四次 `/artist.json?name=gone_y` 均返回 `200 []`，实际又发出了 `/artists.json?search[name]=control_d`，`OldY` 最终是 `artist_absent`。无可靠同站对照时应停在 `uncertain`，并且没有对照请求。P 的同类调用路径为 `confirmArtistAbsence → control → findControl → probe`，现行 `findControl` 只给 `{ platform, name }`，所以选中 P 样本也无法发出合规的 UID 请求。

### F-03 · 多口少查一口，且原口身份丢失

- `src/server/platform/limits.js:12-15` 的 4 是备用口数。`src/server/platform/port-pool.js:245-255` 将其作为总口数，`src/server/identity/artist-existence.js:60-74` 又对总数裁一次。反查获授的 `slot.port` 在 `src/server/wiring/artist-rename-startup.js:31-39` 仅用于查询，存在性随后从全池另取首口。
- 运行附录 `auth`。真实池登记五个通过资格且互异的口，`existencePorts()` 只返回 `[7911,7912,7913,7914]`。单独把这五口交给真实 `confirmArtistAbsence`，设第 5 口为 `present`，命令实际给出 `checked=[7911,7912,7913,7914] → absent/confirmed`。额外占满 7911 的 AJAX 槽后，真实池给反查授出 7912，实际输出 `reversePort=7912 existenceFirst=7911`。

### F-04 · Y 作品号查询没有读取画师标签分类

- `src/server/identity/work-artist.js:16-21,50-59` 和 `src/server/platform/adapters/yandere.js:50-68` 只认人为前缀 `artist:`。冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:7362-7385` 用同一 `id:` 查询的 `api_version=2&include_tags=1` 取得名字到分类的表，其中分类是 `artist`。已存实测 `artifacts/B12/seq-946-live-probe-2026-11-30/report.md:29,46` 也记录普通数组端点。
- 运行附录 `auth`，回放普通标签名 `artist_plain landscape`，并在夹具提供原件形态的标签分类结果。实际只发 `/post.json?tags=id%3A203&limit=20`，没有取分类，也没有针对 `artist_plain` 发存在性请求，`OldPlain → artist_uncertain`。P、D 的作品号端点在同一轮均实际命中，三站反查缺口可定位到 Y 的标签分类读取。

### F-05 · 存在性闸检查首个样本名，实际改成另一个来源的名字

- `src/server/wiring/artist-rename.js:55-75` 先查 `names[0]` 与 `firstResolution`，之后才按标准名权威求选中项。样本顺序与名称优先级互相独立。
- 运行附录 `auth`。同一画师有 D 作品 302 和优先级更高的 Y 作品 202。实际请求 D 的 `different_d`，其返回 `present`。Y 的 `better_y` 查询在夹具会返回 `[]`，但请求未发生。生产链仍将 `OldWrongSource → better_y`，并发该名字的 SSE。只确认另一个平台的名字存在就改名，绕过了目标候选的存在性闸。

### F-06 · 标准名输入漏掉 YWiki，改名条件沿用身份当前名

- `src/server/wiring/artist-rename.js:69-76,104-112` 喂给权威解析器的快照仅收反查结果。生产反查 `src/server/identity/artist-rename-service.js:14-25` 只产 P/Y/D，已有 YWiki 从未入快照。身份库在 `src/server/identity/repository.js:114-120` 已有该来源的读取契约。判断提前用 `currentName`，使磁盘目录与当前身份名分离时无法修复。
- 运行附录 `auth`。真实身份库有 `ywiki=WikiGood`，P 给 `NewGood`，实际改成 `NewGood` 并广播。另一个画师的当前显示名及 P 反查名都是 `Current104`，物理目录是 `OldFolder`。P 返回匹配 UID 后，磁盘仍保留 `OldFolder`，也没有改名事件。两处均经过现有 `resolveStandardName`，问题出在生产调用方的输入和比较对象。

### F-07 · 网络失败没有在画师边界收口，跳过原因未被启动链接收

- `src/server/wiring/artist-rename.js:40-58` 在失败后继续累加样本，仅在没有任何名字时消费失败；`src/server/identity/work-artist.js:28-31` 将 P 的失败收敛为临时失败。R-08 的网络失败、限流要保留该画师原名，后续画师继续。`src/server/wiring/artist-rename.js:86-98` 虽然返回冲突结果，`src/server/main.js:405-417` 的后续调用没有读取结果，目标占用原因只存于当次返回对象。
- 运行附录 `auth`。真实 P 适配器对作品 103 收到 `429`，同一画师的作品 113 成功，实际还是 `OldMix → NewMix` 并广播。另一个画师 `OldBlock` 确实单独跳过，原因 `package_target_exists` 由探针观察的 `run()` 返回值可见。没有生产日志或持久记录的消费边。后续画师仍执行，隔离链本身存在。

### F-08 · 事务只包住文件和路径，身份写入失败后仍留下搬迁结果

- `src/server/library/renamer.js:63-96` 的图库与包根移动共享一份逆序日志，文件路径提交也在该故障边界内。`src/server/wiring/artist-rename.js:73-82,90-96` 在这一边界结束后写来源名与当前名。身份写入失败只记跳过，已提交的迁移没有回滚。`src/server/identity/repository.js:108-111,126-131` 的旧名降级与新名生效也是分步写入。
- 运行附录 `auth`。包文件搬移失败时，`OldRollback` 的图库、子目录图片、包索引和包目录都在原位，`NewRollback` 两处均未留下。把失败点移到实际 SQLite 当前名写入，`OldIdentity` 从图库和包根同时消失，`NewIdentity` 两处均存在，`currentAfterIdentityFailure=null`、`identitySse=false`，作业则报告 `audit name write failure`。这条执行路径直接验证了失败被报告但三处改名保留新路径。

### F-09 · 新公开面和重复的取数实现没有生产用途

- 执行 `rg -n 'checkPixivArtist|checkNamedArtist|artistAccountUid|\.fetchArtist\(' src tests/unit/b12 tests/integration/platform`。输出显示 `checkPixivArtist`、`checkNamedArtist` 生产只在本文件被工厂内部调用，跨模块直接导入只有单测，见 `src/server/identity/artist-existence.js:15,38,97-98`。新增 `artistAccountUid` 仅一处生产命中，即 `src/server/platform/adapters/pixiv.js:70` 的写入，实际反查读取同一个 UID 的 `sourceWorkId`，见 `src/server/identity/work-artist.js:35`。给既有 D `fetchArtist` 新增的 `egress` 调用面没有生产调用者。
- 运行附录 `auth`。一次 P 作品反查后，`/ajax/user/1104?full=1` 连发两次。先走 `src/server/identity/artist-rename-service.js:19-21 → src/server/platform/adapters/pixiv.js:76-88`，再走存在性探针。前一个解析器的 `getJson` 已取出一层 `body`（适配器 `:41`），`fetchUser` 又读 `body.body`（`:83`），标准响应下 `user.name` 为空，没有为改名提供事实。P 的同一 UID 请求因两条路径重复发出。D 的 `fetchPost` 在唯一工厂 `src/server/wiring/platform-clients.js:14` 中必有实现，`src/server/identity/work-artist.js:39-50` 为 D 缺该方法保留的列表回退只有非生产注入才能触发。

### F-10 · D 作品号请求不消费端口池分配的出口

- `src/server/wiring/artist-rename-startup.js:31-39` 为作品号反查获授端口，`src/server/identity/work-artist.js:39-40` 将 `egress` 传给 D 单作品查询。`src/server/platform/adapters/danbooru.js:11-14,54-55` 的 `getJson` 只接 `path`，实际 HTTP 丢弃了新接口承诺的出口。
- 运行附录 `auth`。传输边界实际截获 `["/posts/301.json","-"]` 和 `["/posts/302.json","-"]`，同批 P/Y 均记录获授的 7911，D 存在性请求也记录 7911。真实 D 请求持槽期间经缺省出口发出。

## 通过项和启动证据

| 派单范围 | 逐项结果 |
| --- | --- |
| R-07 画师存在性 | 1/2/3 → F-01，4 → F-05，5 → F-03，6 → F-02，7 → 通过 |
| R-08 启动自动改名 | 1 → F-04、F-10，2 → F-06，3 → F-08，4 → F-07，5/6 → 通过 |
| 结构与红线 | 1 → F-09，2/3 → 通过，4 → F-03，5 → F-09 |

- R-07.7、R-08.5：探针导入真实 `src/server/main.js:385-417`，通过组合根取得真实 `createPortPool()`。资格登记设屏障。有登录态时，HTTP 和 SSE 已可读且 `runs=0`，登记后实际 `runs=1` 并发存在性请求，无登录态时实际 `runs=1`、`ports=[]`、`traffic=[]`、全部跳过原因为 `no_port`。强制 `run` 抛错后，实际输出 `artist rename startup failed Error: audit run failure`，仍到达刷新入口 `refresh:true`。`src/server/wiring/startup-artist-rename.js:23-38` 与 `src/server/wiring/artist-rename-startup.js:7-49` 的装配返回作业，真实触发在组合根。
- R-08.6：从实际 SSE 端点收到 `event: panel-changed`，对应 `data: {"kind":"artist-rename","artistId":6,"from":"OldGood","to":"NewGood"}`。经真实 `createStreamHandlers()['panel-changed']` 执行重取，实际 `panelNewGood:true`。同次输出 `renamed:[true,true,true]`，分别是图库一层子目录图片、包根 `.mpkg`、`.bin`。链路锚点为 `src/server/main.js:81,392-398`、`src/server/artist-panel/stream.js:45-48`、`src/web/shell/stream-wiring.js:16-22`、`src/web/main.js:106-109,130-134`。证据覆盖真实 SSE、列表 HTTP 及既有前端订阅处理器。
- 结构归属按导出与生产调用方核对。存在性解析服务于同一三态判定。反查域经 `clientFor` 取得平台客户端，改名编排经库域对外 `repo`、`renamer` 和名称解析入口消费。图库与包根共用 `renameArtistFolderOnce → doRename → undoOperations`，见 `src/server/library/renamer.js:47-97,113-138` 和 `src/server/library/rename-undo.js:73-89`。候选新增模块未引入继承或模块级可变状态，平台客户端缓存是工厂实例内闭包，见 `src/server/wiring/platform-clients.js:6-19`。结构缺口按 F-03、F-09、F-10 的实际调用边判定。

## 技术出口实跑

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | `tests 122 / pass 122 / fail 0 / skipped 0` |
| `node --test --test-reporter=tap` | `tests 2358 / pass 2357 / fail 0 / skipped 1` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `已实现 153 / 待依赖 3 / 未实现 6`，`PASS BATCH-TABLE B12` |
| `node tools/verify-readers.mjs` | `ZERO_READER 0 / TEST_ONLY 98 / 通过 1713`，`PASS ZERO-READER keys=1811` |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-m3-second-contract.json` | `SNAPSHOT modules=442 seq=252/2 missing=0 state=20` |
| `node tools/check-dispatch.mjs artifacts/review-dispatch/B12-m3-second.md` | `OK artifacts/review-dispatch/B12-m3-second.md (11 lines)` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102 G=536 nonG=572 zip_compared=true` |

按钩子所列扩展名检查，`CODE_COUNT=0`，`src/server/main.js=19512 B`。不带扩展名过滤的扫描另命中两份 JSON 数据文件 `pinyin-table.json` 和 `tag-cn.json`。

```powershell
$ext = '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html'
$over = @(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Extension -in $ext -and $_.Length -gt 20000 })
'CODE_COUNT=' + $over.Count
'main.js bytes=' + (Get-Item -LiteralPath src/server/main.js).Length
```

## 附录 · 独立探针复跑

从仓库根目录用 PowerShell 执行。真实组合根、池、适配器、改名、SQLite、SSE 与列表端点参与运行。登录凭据及远端传输由合成资格和本机 HTTP 响应取代，观察到的端口是调用方实际交给传输的端口。原版站点数据形态依据已存实测与冻结原件。

```powershell
$report = Get-Content -Raw -Encoding UTF8 artifacts/B12/review/m3-second.md
$probe = [regex]::Match($report, '(?s)<!-- probe:start -->\s*```js\s*(.*?)\s*```\s*<!-- probe:end -->').Groups[1].Value
foreach ($mode in 'auth','noauth','throw') {
  $env:B12_AUDIT_MODE = $mode
  $probe | node --no-warnings --input-type=module -
  if ($LASTEXITCODE -ne 0) { throw "probe failed: $mode" }
}
```

<!-- probe:start -->
```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import { registerHooks } from 'node:module';
import { openDatabase, migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createLibraryServices } from './src/server/library/routes.js';
import { LIMITS } from './src/server/platform/limits.js';
import { httpGet as realGet } from './src/server/platform/http-get.js';
import { createPortPool } from './src/server/platform/port-pool.js';
import { createArtistExistenceProbe, confirmArtistAbsence } from './src/server/identity/artist-existence.js';
import { createStreamHandlers } from './src/web/shell/stream-wiring.js';

const mode = process.env.B12_AUDIT_MODE ?? 'auth';
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m3-audit-'));
const gallery = path.join(root, 'gallery');
const packages = path.join(root, 'packages');
fs.mkdirSync(gallery);
fs.mkdirSync(packages);
Object.assign(process.env, { R275_DATA_DIR: root, R275_LIBRARY_ROOT: gallery, R275_PORT: '0' });
const db = openDatabase(path.join(root, 'r275.db'));
migrate(db);
const repo = createIdentityRepository(db);
const library = createLibraryServices({ db, identityRepo: repo, config: {libraryRoot: gallery} });
library.pathConfig.setPackageRoot(packages);
const known = repo.createArtist();
repo.setSourceName(known, 'd', 'control_d');
const rows = [
  ['OldGood', ['101 p0 OldGood.jpg', 'sub/110 p0 OldGood.jpg'], { ywiki: 'WikiGood' }],
  ['OldChallenge', ['102 p0 OldChallenge.jpg']],
  ['OldMix', ['103 p0 OldMix.jpg', '113 p0 OldMix.jpg']],
  ['OldY', ['yande.re 201 scenery.jpg']],
  ['OldD', ['D_301 OldD.jpg']],
  ['OldFolder', ['104 p0 OldFolder.jpg'], {}, 'Current104'],
  ['OldWrongSource', ['D_302 OldWrongSource.jpg', 'yande.re 202 nature.jpg']],
  ['OldPlain', ['yande.re 203 artist_plain landscape.jpg']],
  ['OldBlock', ['105 p0 OldBlock.jpg']],
  ['OldRollback', ['106 p0 OldRollback.jpg', 'sub/116 p0 OldRollback.jpg']],
  ['OldIdentity', ['107 p0 OldIdentity.jpg']],
];
for (const [folder, files] of rows) {
  fs.mkdirSync(path.join(packages, folder));
  fs.writeFileSync(path.join(packages, folder, '105 p0 ' + folder + '.mpkg'), 'archive');
  fs.writeFileSync(path.join(packages, folder, '105 p0 ' + folder + '.bin'), 'index');
  for (const rel of files) {
    const file = path.join(gallery, folder, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, rel);
  }
}
fs.mkdirSync(path.join(packages, 'Busy'));
library.scanner.scan();
for (const [folder, , names = {}, current] of rows) {
  const id = library.repo.findFolderByRelPath(folder).artist_id;
  for (const [source, name] of Object.entries(names)) repo.setSourceName(id, source, name);
  if (current) repo.setCurrentName(id, current, 'p');
  repo.setSelection(id, true);
}
db.exec(`CREATE TRIGGER audit_name_write BEFORE UPDATE OF kind ON artist_name
         WHEN NEW.kind = 'current' AND NEW.name = 'NewIdentity'
         BEGIN SELECT RAISE(ABORT,'audit name write failure'); END;`);
db.close();
const nativeRename = fs.renameSync;
fs.renameSync = (from, to) => {
  if (from === path.join(packages,'OldRollback','105 p0 OldRollback.mpkg')) throw Error('audit package move failure');
  return nativeRename(from, to);
};

const missing = {error:true,message:'User has left pixiv or the user ID does not exist.',body:[]};
const pNames = {101:'NewGood',102:'NewChallenge',110:'NewGood',113:'NewMix',104:'Current104',105:'Busy',106:'NewRollback',116:'NewRollback',107:'NewIdentity'};
const fixture = http.createServer((req,res) => {
  const u = new URL(req.url,'http://fixture');
  const send = (status, body, extra = {}) => {
    res.writeHead(status, {'Content-Type':'application/json',...extra});
    res.end(typeof body === 'string' ? body : JSON.stringify(body));
  };
  if (u.pathname.startsWith('/ajax/illust/')) {
    const id = Number(u.pathname.split('/').at(-1));
    return id === 103 ? send(429, {}) : send(200,{error:false,body:{userId:String(id+1000),userName:pNames[id]}});
  }
  if (u.pathname === '/ajax/user/1102' && u.searchParams.has('full')) {
    return send(404,missing,{'cf-mitigated':'challenge'});
  }
  if (u.pathname === '/ajax/user/9001') return send(404, '<html>' + missing.message + '</html>');
  if (u.pathname === '/ajax/user/9002') return send(503, {error:false,body:{userId:'9002'}});
  if (u.pathname === '/ajax/user/9003') return send(404, {error:true,message:"Couldn't find requested page",body:[]});
  if (u.pathname === '/ajax/user/9004') {
    res.writeHead(200, {'Content-Length':999});
    res.write('{"error":false');
    return setTimeout(() => res.socket.destroy(), 10);
  }
  if (u.pathname.startsWith('/ajax/user/')) {
    const id = u.pathname.split('/').at(-1);
    return send(200,{error:false,body:{userId:id,name:pNames[Number(id)-1000]}});
  }
  if (u.pathname === '/post.json') {
    const id = Number(u.searchParams.get('tags').split(':').at(-1));
    const tags = {201:'scenery artist:gone_y',202:'nature artist:better_y',203:'artist_plain landscape'}[id];
    if (id === 203 && u.searchParams.has('include_tags')) {
      return send(200,{posts:[{id,tags}],tags:{artist_plain:'artist',landscape:'general'}});
    }
    return send(200,[{id,tags}]);
  }
  if (u.pathname.startsWith('/posts/')) {
    const id = Number(u.pathname.split('/').at(-1).split('.')[0]);
    return send(200,{id,tag_string_artist:id === 301 ? 'new_d' : 'different_d'});
  }
  if (u.pathname === '/artist.json') {
    const name = u.searchParams.get('name');
    if (name === 'broken_status') return send(503,[]);
    if (name === 'near') return send(200,[{id:1,name:'nearby'}]);
    return send(200,[]);
  }
  if (u.pathname === '/artists.json') {
    const name = u.searchParams.get('search[name]');
    return send(200, [{id:44,name}]);
  }
  return send(200,{});
});
fixture.listen(0,'127.0.0.1');
await once(fixture,'listening');
const local = 'http://127.0.0.1:' + fixture.address().port;
const get = (url, opts) => {
  const u = new URL(url);
  return realGet(local + u.pathname + u.search, {...opts,egress:{kind:'direct'}});
};
const traffic = [];
let pool;
let appDb;
let allowQualification;
const ready = new Promise(resolve => { allowQualification = resolve; });
const appListening = Promise.withResolvers();
const downstream = Promise.withResolvers();
const nativeListen = http.Server.prototype.listen;
http.Server.prototype.listen = function (...args) {
  if (args[0] === 0) this.once('listening', () => appListening.resolve(this));
  return nativeListen.apply(this,args);
};
let runs = 0;
let result;
const audit = {
  observe(deps) { pool = deps.pool; },
  async qualify() {
    await ready;
    for (const port of LIMITS.PORT_CANDIDATES.slice(0,5)) {
      pool.setExitMapping(port, 'fixture-' + port);
      assert.equal(pool.setQualification(port, {
        listener:true,cookieAccountUid:'fixture',resourceAccess:true,exitHealth:true,
        isolation:true,cooldownClear:true,nodeIsolation:true,
      }).qualified, true);
    }
  },
  async get(url, opts = {}) {
    const u = new URL(url);
    traffic.push([u.pathname + u.search, opts.egress?.port ?? opts.egress?.kind ?? '-']);
    const wire = await get(url,opts);
    if (wire.errorKind) console.log(JSON.stringify({path:u.pathname,local,errorKind:wire.errorKind,status:wire.status}));
    return wire;
  },
  async run(job) {
    runs++;
    if (mode === 'throw') throw new Error('audit run failure');
    result = await job.run();
    return result;
  },
  refresh() { downstream.resolve(); },
  capture(boot) { appDb = boot.db; return boot; },
  auth() { return mode === 'noauth' ? null : {accountUid:'fixture'}; },
};
globalThis.__b12Audit = audit;
const hooks = registerHooks({
  resolve(specifier, ctx, nextResolve) {
    const result = nextResolve(specifier,ctx);
    if (result.url.endsWith('/platform/http-get.js')) return {...result,url:result.url+'?audit-hook'};
    return result;
  },
  load(url, ctx, nextLoad) {
    const code = {
      'port-observer.js': "import {createPortObserver as original} from URL; export const createPortObserver = deps => { __b12Audit.observe(deps); return {...original(deps), observeExits: async () => {}}; };",
      'authorization.js': "import {createAuthorization as original} from URL; export const createAuthorization = deps => ({...original(deps), pixivAuthorization: __b12Audit.auth, qualifyPixivPorts: __b12Audit.qualify});",
      'db-bootstrap.js': "import {bootstrapDatabase as original} from URL; export const bootstrapDatabase = opts => __b12Audit.capture(original(opts));",
      'http-get.js?audit-hook': "export {httpStream} from URL; export const httpGet = __b12Audit.get;",
      'startup-artist-rename.js': "import {createStartupArtistRenameWiring as original} from URL; export const createStartupArtistRenameWiring = deps => { const job = original(deps); return {run: () => __b12Audit.run(job)}; };",
      'refresh.js': "export * from URL; import {createStartupRefresh as original} from URL; export const createStartupRefresh = deps => ({...original(deps), startRound: __b12Audit.refresh});",
    }[url.split('/').at(-1)];
    return code ? {format:'module',source:code.replaceAll('URL', JSON.stringify(url.split('?')[0]+'?audit-original')),shortCircuit:true} : nextLoad(url,ctx);
  },
});
try {
  await import('./src/server/main.js');
  const app = await appListening.promise;
  const appUrl = 'http://127.0.0.1:' + app.address().port;
  const panel = async () => JSON.stringify(await (await fetch(appUrl+'/api/artist-panel')).json());
  const initial = await panel();
  assert(initial.includes('OldGood'));
  let sse;
  let reader;
  if (mode === 'auth') {
    sse = await fetch(appUrl+'/api/artist-panel/stream',{signal:AbortSignal.timeout(7000)});
    reader = sse.body.getReader();
    assert.equal(runs,0);
  }
  allowQualification();
  await Promise.race([downstream.promise, new Promise((_,reject)=>setTimeout(()=>reject(Error('startup timed out')),4500).unref())]);
  const after = await panel();
  console.log(JSON.stringify({mode,runs,refresh:true,result,ports:pool.existencePorts(),folders:fs.readdirSync(gallery),traffic}));
  assert.equal(runs,1);
  if (mode === 'auth') {
    let frame = '';
    while (!frame.includes('"from":"OldGood"')) {
      const {value,done} = await reader.read();
      if (done) throw Error('missing SSE');
      frame += Buffer.from(value).toString();
    }
    const handlers = createStreamHandlers({refresh: panel,bumpNotificationsRevision() {}});
    const viaHandler = await handlers['panel-changed']();
    assert(viaHandler.includes('NewGood'));
    assert(frame.includes('event: panel-changed'));
    assert(frame.includes('"from":"OldGood"'));
    assert(frame.includes('"to":"NewGood"'));
    assert(after.includes('NewGood'));
    const renamed = [
      path.join(gallery,'NewGood','sub','110 p0 NewGood.jpg'),
      path.join(packages,'NewGood','105 p0 NewGood.mpkg'),
      path.join(packages,'NewGood','105 p0 NewGood.bin'),
    ].map(f => fs.existsSync(f));
    assert.deepEqual(renamed,[true,true,true]);
    console.log(JSON.stringify({frame, panelNewGood:viaHandler.includes('NewGood'), renamed}));
    const identity = createIdentityRepository(appDb);
    const folders = createLibraryServices({db:appDb,identityRepo:identity,config:{libraryRoot:gallery}}).repo;
    const failedWriteId = folders.findFolderByRelPath('NewIdentity')?.artist_id;
    const rollback = Object.fromEntries(['OldRollback','NewRollback','OldBlock','Busy','OldIdentity','NewIdentity'].map(name => [name, {
      gallery:fs.existsSync(path.join(gallery,name)), package:fs.existsSync(path.join(packages,name)),
    }]));
    assert.equal(fs.readFileSync(path.join(gallery,'OldRollback','sub','116 p0 OldRollback.jpg'),'utf8'),'sub/116 p0 OldRollback.jpg');
    assert.equal(fs.readFileSync(path.join(packages,'OldRollback','105 p0 OldRollback.bin'),'utf8'),'index');
    console.log(JSON.stringify({rollback,currentAfterIdentityFailure:identity.currentName(failedWriteId),identitySse:frame.includes('NewIdentity')}));
    const holds = await Promise.all(Array.from({length:LIMITS.AJAX_CONCURRENCY_PER_PORT},()=>pool.acquire({kind:'ajax',category:'catalog',tier:'background',batchCount:0}).wait));
    const reverseSlot = await pool.acquire({kind:'ajax',category:'catalog',tier:'background',batchCount:0}).wait;
    console.log(JSON.stringify({reversePort:reverseSlot.port, existenceFirst:pool.existencePorts()[0]}));
    reverseSlot.release();
    for (const slot of holds) slot.release();
    await reader.cancel();
    const {probe} = createArtistExistenceProbe({originOf:()=>local,httpGet:realGet});
    for (const [platform, key, term] of [['P','uid','9001'],['P','uid','9002'],['P','uid','9003'],['P','uid','9004'],['Y','name','broken_status'],['Y','name','near']]) {
      const verdict = await probe({platform,[key]:term});
      console.log(JSON.stringify({platform,term,verdict}));
    }
    const checked = [];
    const missingResult = await confirmArtistAbsence({
      ports:LIMITS.PORT_CANDIDATES.slice(0,5),
      probe:async ({egress}) => {
        checked.push(egress.port);
        return {verdict:egress.port===7915?'present':'absent'};
      },
      control:async()=>({verdict:'present'}),
    });
    console.log(JSON.stringify({fifthPortIsPresent:true,checked,missingResult}));
  }
  app.closeAllConnections();
  await new Promise(resolve=>app.close(resolve));
} finally {
  fs.renameSync = nativeRename;
  appDb?.close();
  hooks.deregister();
  fixture.closeAllConnections();
  await new Promise(resolve=>fixture.close(resolve));
  const absolute = fs.realpathSync(root);
  assert.equal(path.dirname(absolute).toLowerCase(),fs.realpathSync(os.tmpdir()).toLowerCase());
  assert(path.basename(absolute).startsWith('r275-m3-audit-'));
  fs.rmSync(absolute,{recursive:true,force:true,maxRetries:5});
}
process.exit(0);
```
<!-- probe:end -->

M3_SECOND_END: closed=5/18 fail=10 warn=0
