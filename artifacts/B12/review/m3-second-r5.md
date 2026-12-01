# 二审（第五轮）：B12 M3

**结论 FAIL。** seq 946、832 的 M3 义务均未关闭，5 项阻断、1 项观察。定向 189 项与全量串行 2425 项均为 0 fail，独立生产链回放复现了数据写入及结构缺口。

候选是未提交工作区，HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`。范围依据 `ledger/BATCH_PLAN.csv:833,947`、`artifacts/B12/rulings.md:99-185` 与本轮派单。R-06 的作品端点独立确认及恢复仍归 B12-DEBT-10。本轮核查了 R-06 在 R-07 画师确认结果中的状态复用。`src/`、`tests/`、`tools/` 共 1353 个文件，逐文件 SHA-256 按完整路径排序后对清单取 SHA-256，核对前后均为 `decb94f5bf9f9109b2a073c0439fb82a65d63f395d44c9dbafe4d8dc87114fef`。四份 B12 受保护账目文件前后哈希一致。

## R-07 画师存在性

### F-01 同站跳到其他端点后，Pixiv 仍采信响应并改名

**需求义务失真，涉及 946、832。** `src/server/platform/http-get.js:103-110` 返回 `finalUrl` 和按 origin 比较的 `redirectedOffDomain`。`src/server/platform/adapters/pixiv.js:30-69,99-122` 经 `src/server/platform/failure.js:43-52` 只拦跨 origin 跳转，未验证最终端点。备用口和对照的 `src/server/identity/artist-existence.js:106-120` 同样只检查跨 origin 标记。R-07 要求从指定端点取得完整响应。

运行附录 A，取 `SAME_ORIGIN_WRONG_ENDPOINT*`。真实回环 HTTP 跟随 302 到 `/ajax/unrelated-endpoint`，传输返回 `offOrigin=false,status=200`，作业输出 `renamed=1,current=WrongEndpoint,refetch=1`。站外反例 `OFF_ORIGIN` 返回 `offOrigin=true`，输出 `renamed=0,reason=artist_uncertain,current=Old`。上轮站外反例已闭合，正确端点核验仍缺一段。

### F-02 画师确认失效按本地路径选行，写到其他画师的作品

**需求义务失真，涉及 946。** `src/server/wiring/artist-rename.js:103-108` 把确认结果交给标记入口。`src/server/wiring/startup-artist-rename.js:54-60` 只传图库文件枚举，`src/server/platform/works/artist-unavailable.js:8-23` 按文件名和 `(source,source_pid)` 选行。P 作品的主画师归属已有 `src/server/attribution/repository.js:41-74` 和 `src/server/attribution/ownership.js:72-86` 消费。

运行附录 A，取 `SKIP_CONTROL_AND_ISOLATE`。SQLite 中作品 101、103 归画师 1，作品 102 归画师 4。画师 1 的目录含 101、102 两张图，103 无本地文件。UID 88 经五口给出专属缺失，UID 99 对照正常。实际输出摘录如下。

```text
owners=[[101,1],[102,4],[103,1]]
rows=[["P","101","unavailable_confirmed"],["P","102","unavailable_confirmed"],["P","103","available"],["Y","101","available"]]
reason=artist_absent current=Old localBytes="Old/101 p0 Old.jpg"
```

已复用 `confirmSourceDeletion`，原名与本地字节保留，Y 来源未被写入。P 的 102 被误置失效，103 未被处理，目录成员与已绑定来源行在执行中被混用。

### F-03 Danbooru 的同站多名被当成一个名字判死

**需求义务失真，涉及 946。** `src/server/platform/adapters/danbooru.js:27-46` 的目录取数把 `tag_string_artist` 视作空格分隔的标签串。单作品链 `src/server/platform/adapters/danbooru.js:49-60` 只做 `trim()`，`src/server/identity/work-artist.js:67-77` 把整串送入 `src/server/wiring/artist-rename.js:35-37,53-75` 的名字集合，只留下一个元素。带两个画师标签的作品应因同站多名保持不确定。

运行附录 A，取 `D_MULTI_TAG`。真实 D 适配器解析 `tag_string_artist="DOne DTwo"` 后请求 `/artists.json?search[name]=DOne%20DTwo`。拼接名查询得到空数组、同站对照成功后，实际输出 `reason=artist_absent,rows=[["D","301","unavailable_confirmed"]]`。Y 的同类反例已通过，见下表。

### F-04 未过闸的库存来源名可成为标准名并提交改名

**需求义务失真，涉及 946、832。** `src/server/wiring/artist-rename.js:96-114` 只对本次工作样本逐来源过闸。`src/server/wiring/artist-rename.js:78-85` 仍将库存 Y／D／P 全部交给 `src/server/identity/names.js:6-13` 选名。因此某一通过闸的低优先级来源可以让未经过闸的高优先级库存名实际用于改名。

运行附录 A，取 `UNSAMPLED_Y`。画师库存 Y 名为 `StoredY`，本地仅有 P 作品。实际只请求 `/ajax/illust/101` 与 `/ajax/user/88?full=1`，P 同一响应名为 `PixivLive`。无任何 Y 端点请求，作业输出 `renamed=1,current=StoredY,library=["StoredY","StoredY/101 p0 StoredY.jpg"],refetch=1`，该库存名绕过了本轮的来源闸。

| 其余断言 | 落点与附录 A 实际输出 |
|---|---|
| 传输与 P 正文 | `platform/pixiv-user-verdict.js:9-26`、`platform/adapters/pixiv.js:99-122`。`CONNECTION`、`TIMEOUT`、`HALF_READ`、`HTTP_403`、`HTTP_429`、`CHALLENGE`、`BARE_404`、`GENERIC_404`、`WRONG_UID` 均 `renamed=0,reason=artist_uncertain,current=Old`。专属 404 的正例见 `SKIP_CONTROL_AND_ISOLATE`。 |
| Y 分类、同站冲突与精确名字 | `platform/adapters/yandere.js:68-76`、`identity/work-artist.js:11-14,79-84`、`identity/artist-existence.js:37-56`。`Y_CLASS_READ_FAILED` 只发带两个分类参数的作品查询，`temporary` 跳过。`Y_CLASS_MULTIPLE` 不发名字探针，`artist_uncertain`。`D_NEAR_MATCH` 对 `DLiveNear` 保留原名。`UID_CONFLICT` 观察到同站 UID 88／77，`artist_uncertain`。 |
| 跨来源、YWiki 与缺闸 | `wiring/artist-rename.js:52-76,102-115`。`MIXED_DEEP` 逐站确认后取 `YLive`。`WIKI_BLOCKED` 因 Y 403 保留 `Old`，`WIKI_VERIFIED` 精确查到 Y 名后改为 `WikiName`。`NO_GATE` 有 P 严格存在响应仍保留 `Old`，领域返回 `uncertain('no_gate')`，作业摘要归为 `artist_uncertain`。 |
| 对照和请求预算 | `wiring/startup-artist-rename.js:18-33,47-51`、`wiring/artist-rename-startup.js:24-38`、`identity/artist-existence.js:61-100`。`SKIP_CONTROL_AND_ISOLATE` 的目标口为 7916／7911／7912／7913／7914，各一次，跳过同 UID 候选，以 99 作同站对照。`NO_UID_CONTROL` 无有效 P 对照，反查首口后零复核请求。`NO_CONTROL` 只有 Y 作品反查，零名字探针。`SLOT_LOST` 在反查后冷却原口，零名字探针、保留原名、严格模式退出 0。 |
| 跨口缓存及重复对照 | `identity/artist-observation.js:3-5`、`identity/work-artist.js:39-65`、`wiring/artist-existence-control.js:29-37`。`ALTERNATE_ACROSS_FOLDERS` 对 UID 88 只发两次，7911 缺失、7912 存在并携名 `AlternateLive`。第二目录从 7912 反查，复用 7912 的观测，实际跳过原因为 `target_folder_exists`。`CONTROL_DEDUP` 两个画师合计各只查询一次 `YLive@7911` 和 `ControlY@7911`。 |

表内简写均相对 `src/server/`。

## R-08 启动自动改名

| 义务 | 落点与实际输出 |
|---|---|
| 本地编号与标准名 | `src/server/wiring/artist-rename.js:9-20,78-85,113-125`、`src/server/identity/names.js:6-13`。`MIXED_DEEP` 从本地文件名发出 P 101／102、Y 201、D 301 三站作品查询。快照使用唯一标准名计算，与登记的目录名比较。未过闸的库存名见 F-04。 |
| 深层搬迁与一层只删一次 | `src/server/library/renamer.js:51-103`、`src/server/library/package-link.js:40-52`。`MIXED_DEEP` 旧图库和包根均消失。一层图片变为 `YLive/sub/102 p0 YLive.jpg`，包根顶层 `.bin/.mpkg` 随之改名，深层 `YLive/sub/deep/333 p0 Old.jpg`、`YLive/sub/101 p0 Old.bin` 保持内部名。旧一层目录的删除记录为 `removed=[true]`。 |
| 三处及身份写入同一失败边界 | `src/server/library/renamer.js:163-199`、`src/server/library/rename-undo.js:77-93`。`IDENTITY_ABORT` 用 SQLite 触发器拒绝身份更新，输出 `fixture-identity-abort`，8 个图库／包根文件各回移一次，当前名及两根恢复、零广播。`ROOT_ABORT` 旧根删除失败，输出 `fixture-old-root-locked`，相同 8 次回移，`removed=[true]`。该画师目录与身份恢复，随后另一画师成功改名，`renamed=1`。 |
| 组合根触发与异常续跑 | `src/server/main.js:385-418`。附录 A 断言装配后请求数为 0。附录 B 真实监听后在资格尚未完成时返回 `GET /api/health` 200。`MAIN_normal` 顺序为 `observe → HTTP 200 → qualify → P work → P user → refresh`，根为 `New`。`MAIN_rename-error` 在资格后注入作业 SQLite 读错误，输出 `rename-query-error,fixture-folder-query,refresh`，根仍为 `Old`。两进程均退出 0。 |
| 广播 detail 与重取 | `src/server/wiring/artist-rename.js:127-130`、`src/server/main.js:81,398`、`src/server/artist-panel/stream.js:45-48`、`src/web/shell/stream-wiring.js:15-21`、`src/web/main.js:108-110,130-132`。`MIXED_DEEP` SSE 实产 `{"kind":"artist-rename","artistId":1,"from":"Old","to":"YLive"}`，输入实际前端分发器，记录 `refetch=1`。附录 B 进一步从真实组合根的 `/api/artist-panel/stream` 收到 `Old → New` 的 detail，再驱动同一前端 handler 请求实际 `GET /api/artist-panel`，返回 `panelNames=["New"]`。故障场景读取同一端点返回 `panelNames=["Old"]`。 |

## 结构与门禁

### F-05 确认链仍有无生产路径的分支与字段

**死公开面及重复校验，涉及 946。** `src/server/identity/artist-existence.js:71-95` 的 `ports=null` 单口分支和 `initial.verdict==='present'` 分支无生产路径。唯一生产调用 `src/server/wiring/artist-rename-startup.js:26-37` 始终由数组 `slice()` 传端口。唯一的 `initialObservation` 产出位 `src/server/wiring/artist-rename.js:57-75` 只在 P 已判 `absent` 时传入，`present` 直接返回。`src/server/identity/artist-existence.js:38` 的空名校验已由同文件 `:124-129` 唯一调用方处理。`:55` 的 `id` 也无生产读点。端口缓存只保存并返回结果，确认链和改名消费 verdict 或名字（`src/server/wiring/artist-existence-control.js:29-35`、`src/server/identity/artist-existence.js:86-99`、`src/server/wiring/artist-rename.js:103-111`）。

运行 `rg -n 'confirmArtistAbsence\(|checkNamedArtist\(|initial\.verdict ===|Array\.isArray\(ports\)|exact\.id' src/server tests/unit/b12/946-artist-existence.test.mjs`。实际命中唯一生产确认调用 `artist-rename-startup.js:33`，以及 `artist-existence.js:37,55,71,80,83,129`。测试 `946-artist-existence.test.mjs:45` 读取 `exact.id`，测试 `:77,88,95,106,127,143` 直接调用确认函数。上轮的 `exists` 覆盖与 `verdicts.length` 死分支已移除。运行 `rg -n 'passThroughExists|verdicts\.length' src/server/wiring` 无命中。

### W-01 作品欠账的现状描述滞后于画师确认接线

`artifacts/B12/fill.json:845`、`artifacts/B12/debt.md:15` 仍把 `confirmSourceDeletion` 纳入「无生产调用方」。运行 `rg -n 'confirmSourceDeletion' src/server/platform/works artifacts/B12/debt.md`，实际命中 `artist-unavailable.js:22` 的生产调用，以及 `availability.js:41,64` 的定义和导出。B12-DEBT-10 的作品端点独立确认仍有归属，此项记录画师链接入后的文字滞后。

依赖方向按生产调用核对。组合根通过导出函数装配端口池、客户端和观测表，平台状态写入通过注入取得图库枚举。新的观测表与客户端缓存在工厂实例内。相关 diff 无新增 `extends`，`rename-undo.js:7` 的 `extends Error` 在 HEAD 已有。快照显示 20 项持有者登记，未见本轮新增未登记模块级可变状态。体积按 AGENTS 的代码扩展名集合统计。全类型扫描另命中数据表 `src/server/pinyin-table.json` 266981 B 和 `src/server/tag-cn.json` 388749 B。

| 命令 | 实际输出 |
|---|---|
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，tests 189、pass 189、fail 0、skipped 0 |
| `node --test --test-concurrency=1` | exit 0，tests 2425、pass 2424、fail 0、skipped 1 |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，153 已实现／3 待依赖／6 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1820`，按属性名扫描 |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-m3-second-r5-contract.json` | exit 0，`SNAPSHOT modules=445 seq=252/2 missing=0 state=20` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件 |
| 见下方体积命令 | `CODE_COUNT=0`，最大 `526-batch-persist.test.js` 19912 B |

```powershell
$extensions = '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html'
$oversize = @(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -in $extensions })
'CODE_COUNT=' + $oversize.Count
```

## 独立复现

在仓库根目录运行。探针 A 的作品和画师响应使用离线回放，由真实适配器、真实端口池、生产接线、迁移后的临时 SQLite 和图库消费。两种重定向使用真实回环 HTTP 和 `httpGet`。输出中的端口索引 0–5 依次映射 7911–7916。探针 B 实际载入 `main.js`，通过测试接缝提供资格并记录刷新事件。探针 A 退出 0，共输出 31 行。探针 B 的两种模式均退出 0。按上文标签筛选输出。

```powershell
$report = Get-Content -Raw -Encoding utf8 artifacts/B12/review/m3-second-r5.md
$probe = [regex]::Matches($report, '(?ms)^\x60\x60\x60javascript\r?\n(.*?)^\x60\x60\x60')
$probe[0].Groups[1].Value | node --unhandled-rejections=strict --input-type=module -
$probe[1].Groups[1].Value | node --unhandled-rejections=strict --input-type=module - normal
$probe[1].Groups[1].Value | node --unhandled-rejections=strict --input-type=module - rename-error
```


### A · 生产装配和离线站点回放

```javascript
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { registerHooks } from 'node:module';

const transport = new URL('./src/server/platform/http-get.js', import.meta.url);
const { httpGet: realGet } = await import(transport.href + '?r5-loopback');
let replyToRequest;
globalThis.r5Wire = (...args) => replyToRequest(...args);
const hook = registerHooks({
  load(url, context, next) {
    if (url !== transport.href) return next(url, context);
    return {format:'module', shortCircuit:true, source:
      'export const httpGet = (...args) => globalThis.r5Wire(...args); export const httpStream = httpGet;'};
  },
});
const [
  {openDatabase, migrate}, {createIdentityRepository}, {createLibraryServices},
  {createPlatformClientFactory}, {createStartupArtistRenameWiring}, {startArtistRenameAtStartup},
  {createPortPool}, {LIMITS}, {createEventStream, PANEL_CHANGED}, {createStreamHandlers},
] = await Promise.all([
  './src/server/db.js', './src/server/identity/repository.js', './src/server/library/routes.js',
  './src/server/wiring/platform-clients.js', './src/server/wiring/startup-artist-rename.js',
  './src/server/wiring/artist-rename-startup.js', './src/server/platform/port-pool.js',
  './src/server/platform/limits.js', './src/server/artist-panel/stream.js', './src/web/shell/stream-wiring.js',
].map((module) => import(module)));
hook.deregister();

const ports = LIMITS.PORT_CANDIDATES.slice(0, 6);
const q = { listener:true, cookieAccountUid:'fixture', resourceAccess:true, exitHealth:true,
  isolation:true, nodeIsolation:true };
const reply = (data, status = 200, headers = {}) => ({
  ok:true, status, errorKind:null, headers, body:JSON.stringify(data)
});
const user = (id, name) => reply({ error:false, body:{ userId:id, name } });
const emptyP = { error:true, message:'User has left pixiv or the user ID does not exist.', body:[] };
const noUser = () => reply(emptyP, 404);
const broken = (errorKind, status = 0) => ({ ok:false, errorKind, status, headers:{}, body:'' });

async function run(label, setup = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m3-r5-'));
  const libraryRoot = path.join(tmp, 'library');
  const packageRoot = path.join(tmp, 'package');
  const oldRoot = path.join(libraryRoot, 'Old');
  const mkdir = (dir) => fs.mkdirSync(dir, {recursive:true});
  function file(base, relative) {
    const p = path.join(base, relative);
    mkdir(path.dirname(p));
    fs.writeFileSync(p, relative);
  }
  mkdir(packageRoot);
  for (const name of setup.files ?? ['Old/101 p0 Old.jpg']) file(libraryRoot, name);
  if (setup.deep) {
    file(libraryRoot, 'Old/sub/deep/333 p0 Old.jpg');
    for (const name of ['Old/101 p0 Old.bin', 'Old/101 p0 Old.mpkg', 'Old/sub/101 p0 Old.bin']) file(packageRoot, name);
  }
  const removed = [];
  const rolledBack = [];
  const fsOps = {
    ...fs,
    rmdirSync(p) {
      if (p === path.join(oldRoot, 'sub')) removed.push(fs.existsSync(p));
      if (setup.failRoot && p === oldRoot) throw new Error('fixture-old-root-locked');
      fs.rmdirSync(p);
    },
    renameSync(from, to) {
      if ([oldRoot, path.join(packageRoot, 'Old')].some((base) => to.startsWith(base + path.sep))) {
        rolledBack.push(path.relative(tmp, to).replaceAll(path.sep, '/'));
      }
      fs.renameSync(from, to);
    },
  };
  const db = openDatabase(path.join(tmp, 'r275.db'));
  try {
    migrate(db);
    const repo = createIdentityRepository(db);
    const library = createLibraryServices({db, identityRepo:repo, config:{libraryRoot}, fsOps});
    library.pathConfig.setPackageRoot(packageRoot);
    library.scanner.scan();
    const artistId = library.repo.listFolders().find((row) => row.rel_path === 'Old').artist_id;
    for (const src of ['P','Y','D']) {
      db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?')
        .run(src === 'P' && setup.origin || 'https://' + src.toLowerCase() + '.r5.invalid', src);
    }
    function artist(platform, name, uid, id = repo.createArtist()) {
      if (name) repo.setSourceName(id, platform.toLowerCase(), name);
      if (uid) repo.addAccount({artistId:id, platform, accountUid:uid});
      return id;
    }
    for (const args of setup.controls ?? []) artist(...args);
    for (const [platform, name, uid] of setup.stored ?? []) artist(platform, name, uid, artistId);
    if (setup.seed) {
      const other = artist('P', 'OtherOwner', '77');
      for (const [source, pid, uid] of setup.seed) {
        const id = db.prepare('INSERT INTO work(created_at) VALUES (1)').run().lastInsertRowid;
        db.prepare('INSERT INTO work_source(work_id,source,source_pid) VALUES (?,?,?)').run(id,source,pid);
        db.prepare('INSERT INTO work_version(work_id,source,source_pid,source_work_id,created_at) VALUES (?,?,?,?,1)')
          .run(id,source,pid,uid);
        if (source === 'P') db.prepare('INSERT INTO work_attribution(pid,main_artist_id) VALUES (?,?)')
          .run(pid, uid === '88' ? artistId : other);
      }
    }
    if (setup.identityAbort) db.exec('CREATE TRIGGER deny_name BEFORE UPDATE OF source_names ON artist '
      + 'WHEN OLD.id=' + artistId + " BEGIN SELECT RAISE(ABORT,'fixture-identity-abort'); END");
    const pool = createPortPool();
    for (const index of setup.active ?? [0]) pool.setQualification(ports[index], q);
    const wire = [];
    replyToRequest = async (url, {egress} = {}) => {
      const u = new URL(url);
      const index = ports.indexOf(egress?.port);
      assert.notEqual(index, -1, url);
      wire.push([u.pathname + u.search, index]);
      const custom = await setup.respond?.(u, index, pool);
      if (custom) return custom;
      const id = u.pathname.split('/').pop();
      if (u.pathname.startsWith('/ajax/illust/')) return reply({error:false,body:{id,userId:'88',userName:'IgnorePostName'}});
      if (u.pathname.startsWith('/ajax/user/')) return user(id, id === '88' ? 'PixivLive' : 'ControlP');
      if (u.pathname === '/post.json') {
        if (u.searchParams.get('api_version') === '2' && u.searchParams.get('include_tags') === '1') {
          return reply({tags:{ YLive:'artist', landscape:'general' }});
        }
        return reply([{id:201,tags:'artist:YShortcut'}]);
      }
      if (u.pathname === '/posts/301.json') return reply({id:301,tag_string_artist:'DLive'});
      if (u.pathname === '/artist.json') return reply([{id:7,name:u.searchParams.get('name')}]);
      if (u.pathname === '/artists.json') return reply([{id:8,name:u.searchParams.get('search[name]')}]);
      throw new Error('Unexpected fixture URL ' + url);
    };
    const stream = createEventStream();
    const published = [];
    let refetch = 0;
    const handlers = createStreamHandlers({refresh:() => refetch++, bumpNotificationsRevision() {}});
    stream.subscribe({writeHead(){}, on(){}, write(frame) {
      if (!frame.startsWith('event: ')) return;
      const [event, message] = frame.split('\n');
      published.push(JSON.parse(message.slice(6)));
      handlers[event.slice(7)]();
    }});
    const logs = [];
    const config = {db, identityRepo:repo, library, clientFor:createPlatformClientFactory(db), pool,
      httpGet:replyToRequest, publishPanel:(detail) => stream.publish(PANEL_CHANGED, detail), logger:(line) => logs.push(line)};
    const job = setup.noGate
      ? startArtistRenameAtStartup({...config, clients:config.clientFor, observations:new Map()})
      : createStartupArtistRenameWiring(config);
    await new Promise(setImmediate);
    assert.equal(wire.length, 0, 'construction initiated traffic');
    const summary = await job.run();
    const files = (root) => fs.readdirSync(root, {recursive:true}).map((p) => p.replaceAll(path.sep, '/')).sort();
    const entry = {
      wire, summary, library:files(libraryRoot), package:files(packageRoot),
      removed, rolledBack, current:repo.currentName(artistId), names:repo.currentSourceNames(artistId),
      published, refetch, logs,
      owners:setup.seed ? db.prepare('SELECT pid,main_artist_id FROM work_attribution ORDER BY pid')
        .all().map((row) => [row.pid,row.main_artist_id]) : undefined,
      rows:db.prepare('SELECT source,source_pid,status FROM work_source ORDER BY source,source_pid').all()
        .map((r) => [r.source,r.source_pid,r.status]),
    };
    if (setup.seed && setup.files?.includes('Old/101 p0 Old.jpg')) entry.localBytes = fs.readFileSync(path.join(oldRoot, '101 p0 Old.jpg'), 'utf8');
    console.log(label, JSON.stringify(entry));
  } finally {
    db.close();
    fs.rmSync(tmp, {recursive:true, force:true, maxRetries:5});
  }
}

const controlP = ['P','ControlP','99'];
const controlY = ['Y','ControlY'];
const controlD = ['D','ControlD'];
const missing88 = (u) => u.pathname === '/ajax/user/88' ? noUser() : null;
const mixed = {
  files:['Old/101 p0 Old.jpg','Old/sub/102 p0 Old.jpg','Old/yande.re 201 Old.jpg','Old/D_301 Old.jpg'],
  controls:[controlY,controlD], deep:true,
};
await run('MIXED_DEEP', mixed);
await run('ROOT_ABORT', {...mixed, failRoot:true, files:[...mixed.files,'Second/103 p0 Second.jpg']});
await run('IDENTITY_ABORT', {...mixed, identityAbort:true});
await run('WIKI_BLOCKED', {files:['Old/yande.re 201 Old.jpg'],controls:[controlY],
  stored:[['ywiki','WikiName']],respond:(u) => u.pathname === '/artist.json' ? reply([],403) : null});
await run('WIKI_VERIFIED', {files:['Old/yande.re 201 Old.jpg'],controls:[controlY],stored:[['ywiki','WikiName']]});
await run('NO_UID_CONTROL', {controls:[['P','NoUid'],['P','SameUid','88']],respond:missing88});
await run('UNSAMPLED_Y', {stored:[['Y','StoredY']],controls:[controlY],
  respond:(u) => u.pathname === '/artist.json' ? reply([]) : null});
await run('NO_GATE', {noGate:true});
await run('NO_CONTROL', {files:['Old/yande.re 201 Old.jpg']});
await run('UID_CONFLICT', {files:['Old/101 p0 Old.jpg','Old/102 p0 Old.jpg'],
  respond:(u) => u.pathname === '/ajax/illust/102' ? reply({error:false,body:{id:'102',userId:'77'}}) : null});
await run('SKIP_CONTROL_AND_ISOLATE', {files:['Old/101 p0 Old.jpg','Old/102 p0 Old.jpg'],
  controls:[['P','SelfUid','88'],controlP],stored:[['P','Old','88']],active:[5],
  seed:[['P','101','88'],['P','102','77'],['P','103','88'],['Y','101','88']],
  respond:(u,i,pool) => {
    if (u.pathname === '/ajax/user/88' && i === 5) {
      for (const p of ports.slice(0,5)) pool.setQualification(p,q);
    }
    return missing88(u);
  }});
await run('ALTERNATE_ACROSS_FOLDERS', {files:['Old/101 p0 Old.jpg','Second/102 p0 Second.jpg'],
  controls:[controlP],active:[0,1],
  respond:(u,i,pool) => {
    if (u.pathname !== '/ajax/user/88') return null;
    if (i === 0) return noUser();
    pool.markRateLimited(ports[0],60000);
    return user('88','AlternateLive');
  }});
await run('CONTROL_DEDUP', {files:['Old/yande.re 201 Old.jpg','Second/yande.re 202 Second.jpg'],
  controls:[controlY],respond:(u) => u.searchParams.get('name') === 'YLive' ? reply([]) : null});
await run('Y_CLASS_READ_FAILED', {files:['Old/yande.re 201 Old.jpg'],controls:[controlY],
  respond:(u) => u.searchParams.has('include_tags') ? broken('read_failed',200) : null});
await run('Y_CLASS_MULTIPLE', {files:['Old/yande.re 201 Old.jpg'],controls:[controlY],
  respond:(u) => u.searchParams.has('include_tags') ? reply({tags:{YLive:'artist',Other:'artist'}}) : null});
await run('D_MULTI_TAG', {files:['Old/D_301 Old.jpg'],controls:[controlD],seed:[['D','301','DOne']],
  respond:(u) => {
    if (u.pathname === '/posts/301.json') return reply({id:301,tag_string_artist:'DOne DTwo'});
    if (u.searchParams.get('search[name]') === 'DOne DTwo') return reply([]);
  }});
await run('D_NEAR_MATCH', {files:['Old/D_301 Old.jpg'],controls:[controlD],
  respond:(u) => u.pathname === '/artists.json' ? reply([{id:8,name:'DLiveNear'}]) : null});
await run('SLOT_LOST', {files:['Old/yande.re 201 Old.jpg'],controls:[controlY],
  respond:(u,i,pool) => { if (u.pathname === '/post.json') pool.markRateLimited(ports[i],60000); }});
for (const [label, response] of Object.entries({
  CONNECTION:broken('connection'), TIMEOUT:broken('timeout'), HALF_READ:broken('read_failed',200),
  HTTP_403:reply(emptyP,403), HTTP_429:reply(emptyP,429), CHALLENGE:reply(emptyP,404,{cfMitigated:'challenge'}),
  BARE_404:{...reply(null,404),body:''}, GENERIC_404:reply({error:true,message:'Generic',body:[]},404),
  WRONG_UID:user('77','SomebodyElse'),
})) await run(label,{controls:[controlP],respond:(u) => u.pathname === '/ajax/user/88' ? response : null});

const redirectServer = http.createServer((req,res) => {
  const target = req.url.startsWith('/ajax/user/') ? locations.shift() : null;
  if (target) {
    res.writeHead(302,{location:target});
    res.end();
    return;
  }
  res.writeHead(200,{'content-type':'application/json'});
  res.end(JSON.stringify({error:false,body:{userId:'88',name:'WrongEndpoint'}}));
});
const locations = ['/ajax/unrelated-endpoint','http://localhost:0/ajax/unrelated-endpoint'];
await new Promise((resolve) => redirectServer.listen(0,'::',resolve));
const port = redirectServer.address().port;
locations[1] = locations[1].replace(':0/', ':' + port + '/');
const origin = 'http://127.0.0.1:' + port;
try {
  for (const label of ['SAME_ORIGIN_WRONG_ENDPOINT','OFF_ORIGIN']) {
    await run(label,{origin,controls:[controlP], respond:async (u) => {
      if (u.pathname !== '/ajax/user/88') return null;
      const wireResponse = await realGet(u.href,{timeoutMs:2000});
      console.log(label + '_HTTP', JSON.stringify({finalUrl:wireResponse.finalUrl,
        offOrigin:wireResponse.redirectedOffDomain,status:wireResponse.status}));
      return wireResponse;
    }});
  }
} finally {
  await new Promise((resolve) => redirectServer.close(resolve));
}
```


### B · 实际组合根的启动顺序与失败续跑

```javascript
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import { registerHooks, syncBuiltinESMExports } from 'node:module';
import { openDatabase, migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createLibraryServices } from './src/server/library/routes.js';
import { createStreamHandlers } from './src/web/shell/stream-wiring.js';

const mode = process.argv[2];
assert.ok(['normal','rename-error'].includes(mode));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-r5-root-'));
const libraryRoot = path.join(dir,'library');
fs.mkdirSync(path.join(libraryRoot,'Old'), {recursive:true});
fs.writeFileSync(path.join(libraryRoot,'Old','101 p0 Old.jpg'),'image fixture');
const db = openDatabase(path.join(dir,'app.db'));
migrate(db);
db.prepare("UPDATE source_adapter SET target_domain='https://p.r5.invalid' WHERE source='P'").run();
const identityRepo = createIdentityRepository(db);
createLibraryServices({db,identityRepo,config:{libraryRoot}}).scanner.scan();

const events = [];
let openObservation;
const resumeAfterHealth = new Promise((resolve) => { openObservation = resolve; });
let refreshReached;
const done = new Promise((resolve) => { refreshReached = resolve; });
let server;
const startup = {
  db, dir, libraryRoot, events,
  wire(url, {egress} = {}) {
    const u = new URL(url);
    assert.equal(u.origin, 'https://p.r5.invalid');
    events.push([u.pathname + u.search, egress.port]);
    const body = u.pathname === '/ajax/illust/101' ? {id:'101',userId:'88'} : {userId:'88',name:'New'};
    return {ok:true,status:200,errorKind:null,headers:{},body:JSON.stringify({error:false,body})};
  },
  async observe() {
    events.push('observe');
    await resumeAfterHealth;
  },
  qualify(pool) {
    events.push('qualify');
    pool.setQualification(7911, {listener:true,cookieAccountUid:'fixture',resourceAccess:true,
      exitHealth:true,isolation:true,nodeIsolation:true});
  },
  refresh() {
    events.push('refresh');
    refreshReached();
  },
};
globalThis.r5Startup = startup;
const seams = {
  'config.js': 'export const loadConfig=()=>({host:"127.0.0.1",port:0,dataDir:a.dir,libraryRoot:a.libraryRoot,staticRoot:a.dir});',
  'db-bootstrap.js': 'export const bootstrapDatabase=()=>({mode:"normal",db:a.db});',
  'platform/http-get.js': 'export const httpGet=(...args)=>a.wire(...args); export const httpStream=httpGet;',
  'platform/authorization.js': 'export const createAuthorization=({ports})=>({pixivAuthorization:()=>({accountUid:"fixture"}),qualifyPixivPorts:()=>ports.auditQualification(),onArtistAccountBound(){},isolationAccountUid(){return "fixture"}});',
  'platform/port-qualification.js': 'export const createPortQualifier=({pool})=>({async auditQualification(){a.qualify(pool)}});',
  'crawl/port-observer.js': 'export const createPortObserver=()=>({observeExits:()=>a.observe(),taskRecorder:()=>()=>{}});',
  'platform/cache-maintenance.js': 'export const startCacheMaintenance=()=>{};',
  'platform/refresh.js': 'export const createStartupRefresh=()=>({async startRound(){a.refresh()}});',
};
const hook = registerHooks({
  load(url, context, next) {
    for (const [file, source] of Object.entries(seams)) {
      if (url.endsWith('/src/server/' + file)) return {format:'module',shortCircuit:true,source:
        'const a=globalThis.r5Startup;' + source};
    }
    return next(url, context);
  }
});
const prepare = db.prepare.bind(db);
if (mode === 'rename-error') {
  db.prepare = (sql) => {
    if (sql.includes('FROM artist_folder') && events.at(-1) === 'qualify') {
      events.push('rename-query-error');
      throw new Error('fixture-folder-query');
    }
    return prepare(sql);
  };
}
const createServer = http.createServer;
http.createServer = (...args) => {
  server = createServer(...args);
  return server;
};
syncBuiltinESMExports();
const oldConsoleError = console.error;
console.error = (...args) => {
  if (args[0] === 'artist rename startup failed') events.push(args[1].message);
  else oldConsoleError(...args);
};
const fetchLoopback = globalThis.fetch;
globalThis.fetch = (url, ...options) => {
  assert.equal(new URL(url).hostname, '127.0.0.1');
  return fetchLoopback(url, ...options);
};
const timer = setTimeout(() => { console.error('startup timeout', events); process.exit(1); }, 7000);
try {
  await import('./src/server/main.js');
  if (!server.listening) await once(server,'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const health = await fetchLoopback(base + '/api/health');
  await health.text();
  assert.equal(health.status, 200);
  assert.deepEqual(events, ['observe']);
  events.push('HTTP 200 before qualification');
  const stream = await fetchLoopback(base + '/api/artist-panel/stream');
  assert.equal(stream.status, 200);
  const reader = stream.body.getReader();
  const decoder = new TextDecoder();
  assert.match(decoder.decode((await reader.read()).value), /: connected/);
  openObservation();
  await done;
  const roots = fs.readdirSync(libraryRoot);
  if (mode === 'normal') {
    assert.deepEqual(roots,['New']);
    assert.deepEqual(events.slice(2),['qualify',['/ajax/illust/101',7911],['/ajax/user/88?full=1',7911],'refresh']);
  } else {
    assert.deepEqual(roots,['Old']);
    assert.deepEqual(events.slice(2),['qualify','rename-query-error','fixture-folder-query','refresh']);
  }
  async function fetchPanelNames() {
    const response = await fetchLoopback(base + '/api/artist-panel');
    assert.equal(response.status, 200);
    return (await response.json()).artists.map((artist) => artist.name);
  }
  let detail = null;
  let panelNames;
  if (mode === 'normal') {
    let frame = '';
    while (!frame.includes('\n\n')) {
      const read = await reader.read();
      assert.equal(read.done, false);
      frame += decoder.decode(read.value, {stream:true});
    }
    const [event, data] = frame.split('\n');
    assert.equal(event, 'event: panel-changed');
    detail = JSON.parse(data.slice(6));
    assert.deepEqual(detail, {kind:'artist-rename', artistId:1, from:'Old', to:'New'});
    const handlers = createStreamHandlers({refresh:fetchPanelNames, bumpNotificationsRevision() {}});
    panelNames = await handlers[event.slice(7)]({data:data.slice(6)});
    assert.deepEqual(panelNames, ['New']);
  } else {
    panelNames = await fetchPanelNames();
    assert.deepEqual(panelNames, ['Old']);
  }
  await reader.cancel();
  console.log('MAIN_' + mode, JSON.stringify({events,roots,detail,panelNames}));
  await new Promise((resolve) => server.close(resolve));
  db.close();
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});
} finally {
  clearTimeout(timer);
  hook.deregister();
}
process.exit(0);
```



M3_SECOND_R5_END: closed=0/2 fail=5 warn=1
