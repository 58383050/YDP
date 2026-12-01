# 二审（第五轮）：B12 M3

本报告对应第六轮全量终局闸，`BATCH=B12`，`SEQ=946,832`。首行采用派单 §五 指定的文字，报告位置采用 `MUTATE` 指定的 `m3-second-r6.md`，保留既有第五轮报告。

**二审结论 FAIL。** seq 946、832 均未关闭。独立回放复现来源状态误写和缺失文件触发改名，存在性响应仍有死字段与重复表示。

候选为当前未提交工作区。HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`。`src/`、`tests/`、`tools/` 共 1354 个文件，按相对路径排序的逐文件 SHA-256 清单摘要为 `01d11d6a73ed91bf0d11f3bba5b169d242b59d327985442bdb81b9f83910c4ef`。义务依据为 `ledger/BATCH_PLAN.csv:833,947` 对应 PF-004、PF-118，以及 `artifacts/B12/rulings.md:99-185` 和本轮派单。R-06 的作品端点独立确认及恢复归 `B12-DEBT-10`，本轮检查其状态写入口在 R-07 的复用。`fill.json`、`rule-table.md`、`debt.md`、`rulings.md` 与 `m3-second-r5.md` 的 SHA-256 前后相同。

## 阻断项

### F-01 外来 UID 的缺失证据写到本画师另一个账号的作品

**需求义务失真，seq 946，延续来源状态联动的归属问题。** `src/server/wiring/artist-rename.js:9-19,39-45,62-70` 用图库文件取得 UID。`:109-112` 在确认后只传目录的 `artistId` 和平台，丢掉刚查证的 UID。`src/server/wiring/startup-artist-rename.js:54-59` 和 `src/server/platform/works/artist-unavailable.js:9-25` 依据该 `artistId` 的主作者记录筛选行，因而把 UID 88 的缺失结论应用到 UID 77 的作品。r17 修正了写入集合按主作者取行，仍需让结论与被写入行指向同一个已绑定来源身份。

运行附录 A，筛 `FOREIGN_ABSENCE`。`Old` 绑定 UID 77，目录中唯一图片是归另一画师且由 UID 88 所属的作品 101。作品 103 归 `Old` 并由 UID 77 所属。真实端口池分别在 7911、7912 取得 UID 88 的专属 404，再以 UID 99 作正常对照。请求中没有 UID 77。实际输出如下。

```text
reason=artist_absent current=Old
rows=[["P","101","available"],["P","103","unavailable_confirmed"]]
bytes="Old/101 p0 Old.jpg"
```

### F-02 已登记缺失的历史文件仍驱动启动改名

**需求义务缺失，seq 832，对应 R-08 的本地原图反查。** `src/server/library/presence.js:20-35` 按实际文件将缺失状态更新为 `present=0`，保留历史行。`src/server/library/repository.js:97-103` 列出全部历史行，`src/server/wiring/artist-rename.js:9-19` 逐行取路径作为样本，未使用已判定的在盘状态。`:117-133` 随后提交身份、目录和 SSE。反例先完成生产存在性核查，再运行同一生产作业，故与启动检查并发无关。

运行附录 A，筛 `STALE_LOCAL_FILE`。扫描后移走唯一一张图，等待 `library.verifyAtStartup()` 完成。实际输出如下。作业仍向 P 发起两次请求，把空根改成 `PixivNow`，SQLite 的缺失文件行继续指向 `Old/...`。

```text
presence=[["Old/101 p0 Old.jpg",0]]
wire=[["/ajax/illust/101",7911],["/ajax/user/88?full=1",7911]]
renamed=1 current=PixivNow gallery=["PixivNow"] refetch=1
```

### F-03 画师存在性响应仍带无消费字段，P 名字在同一反查结果中重复传递

**死公开面及重复表示，seq 946。** `src/server/identity/artist-existence.js:50-55` 的缺失结果携带 `platform` 和 `name`，确认链在 `:80-89` 只读缺失 verdict，重组确认结果。`src/server/platform/pixiv-user-verdict.js:18-26` 的 `uid`／`id` 只被展开到探针响应，Pixiv 适配器在 `src/server/platform/adapters/pixiv.js:110-128` 只读 `verdict`／`reason`，反查和确认另从请求携带 UID。`src/server/identity/work-artist.js:40-65` 把同一 P 名称写入 `name` 与 `strictObservation.name`，`src/server/identity/artist-rename-service.js:14-27` 同时把二者交给作业。`src/server/wiring/artist-rename.js:35-45,57-60` 把同一名称两次加入同一个集合，然后再用已观察名称选名。

运行附录 A，筛 `FIELDS`。真实领域接口的实际输出如下。`rg -n 'pixivUserVerdict\(|verdict\?*\.(name|verdict|reason|uid|id|platform)|observation\?*\.(name|verdict|reason|uid|id|platform)|resolved\.names' src/server` 给出上述消费路径，未命中观测返回 `uid`／`id`／`platform` 的读取。原 `Array.isArray(ports)`、`initial.verdict`、`exact.id` 已移除。

```text
absentFields={"verdict":"absent","reason":"empty_result","platform":"Y","name":"Missing"}
presentFields={"verdict":"present","reason":"user_id_match","uid":"88","id":"88","name":"Remembered"}
workFields={"ok":true,"names":[{"source":"P","name":"Remembered"}],"uid":"88","port":7911,"observation":{"verdict":"present","reason":"user_id_match","uid":"88","name":"Remembered"}}
```

## 八个指定反例及其余义务

表中的标签为附录 A 或 B 的实际输出首字段。

| 场景 | 落点与本轮实际输出 |
|---|---|
| 跨口缓存挪用 | `src/server/identity/artist-observation.js:3-5`、`src/server/identity/work-artist.js:40-68`、`src/server/wiring/artist-existence-control.js:29-35`。`ALTERNATE` 中 UID 88 在 7911 专属缺失，7912 确认为 `Alt`，两口各只问一次。另一目录复用已有观测，最后因 `target_folder_exists` 单独跳过。 |
| 重复对照、排除自身及候选跳过 | `src/server/wiring/startup-artist-rename.js:17-33,46-50`。`CONTROL_DEDUP` 两次应用同一对照，`YNow@7911` 与 `YControl@7911` 实际各请求一次。`NO_CONTROL` 目标自己的库存名不能作对照，只有一条分类反查，零存在性请求。`BOUND_ABSENCE` 跳过无 UID 和同 UID 候选，实际请求对照 UID 99。 |
| Y 分类失败、多名与同站冲突 | `src/server/platform/adapters/yandere.js:68-76`、`src/server/identity/work-artist.js:71-92`、`src/server/wiring/artist-rename.js:39-55`。`Y_HALF_CLASSIFICATION` 与 `Y_TWO_ARTISTS` 均仅请求带 `api_version=2&include_tags=1` 的分类端点，分别为 `temporary` 和 `artist_uncertain`。`D_MULTI` 无名字请求，`D_NEAR_MATCH` 不采信 `DNow_extra`，`P_MULTI_UID` 见 UID 88／77 后保留原名。 |
| 站外重定向 | `src/server/platform/http-get.js:103-110,231-233`、`src/server/platform/adapters/pixiv.js:35-41,105-128`、`src/server/identity/artist-existence.js:95-110`。真实回环重定向 `REDIRECT_off` 为 `[200,true,true]`、`REDIRECT_same` 为 `[200,true,false]`，均保留 `Old`。仅改变查询串的 `REDIRECT_query` 改为 `Loopback`。 |
| `artist_absent` 状态联动 | `src/server/platform/works/artist-unavailable.js:9-25`、`src/server/platform/works/availability.js:41-48`。`BOUND_ABSENCE` 的 101、103 置失效（103 无本地文件），他属 102 与 Y/201 状态保留，原图字节仍在。身份不一致的反例为 F-01。 |
| 深层包根改名 | `src/server/library/package-link.js:40-52`、`src/server/library/renamer.js:51-103`。`DEEP_SUCCESS` 包根、图库旧根均消失，顶层文件随改名，深层保留 `YNow/inner/deep/101 p0 Old.bin` 与 `YNow/one/deep/999 p0 Old.jpg`。 |
| 一层目录重复删除 | `src/server/library/renamer.js:59-68,88-103`。`DEEP_SUCCESS`、`ROOT_ABORT` 和 `IDENTITY_ABORT` 均为 `deletes=[true]`，旧一层目录各只删一次。 |
| 死面 | 历史阻断中点名的 `Array.isArray(ports)`、`initial.verdict`、`exact.id`、`passThroughExists`、`verdicts.length` 无命中。实际消费面仍有 F-03。 |
| 传输故障和 P 站点专属信号 | `src/server/platform/pixiv-user-verdict.js:9-26`。`CONNECTION`、`TIMEOUT`、`HALF_READ`、`403`、`429`、`CHALLENGE`、`BARE_404`、`GENERIC_404`、`WRONG_UID` 均 `artist_uncertain`、目录 `Old`。`BOUND_ABSENCE` 的目标检查合计 5 口。`PORT_LOST` 只有分类请求，`UNCONCLUSIVE_PORT` 第二口 429，二者均保留 `Old`。 |
| 闸先于唯一标准名与磁盘路径 | `src/server/wiring/artist-rename.js:52-76,78-89,101-129`、`src/server/identity/names.js:6-13`。`DEEP_SUCCESS` 从本地在盘样本分别查询 P/101、P/102、Y/201、D/301，选名为 `YNow`。`WIKI` 取 `WikiName`，`WIKI_BLOCKED` 受 Y 403 时保留 `Old`，`STORED_Y` 取已过闸的 `PixivNow`。无闸时 `judgeSample` 返回 `uncertain('no_gate')`，作业归为 `artist_uncertain`。实跑 `node --test --test-reporter=tap tests/unit/b12/946-r15-dead-surface.test.mjs` 为 2/2 通过。本地缺失文件反例见 F-02。 |
| 事务、单次回放和真实原因 | `src/server/library/renamer.js:163-199`、`src/server/library/rename-undo.js:77-93`。`ROOT_ABORT`／`IDENTITY_ABORT` 各回移 8 项，每项一次。图库、包根与身份恢复，零广播，分别记录 `audit-old-root-locked`／`audit-identity-abort`。`CONTINUE_AFTER_ROOT_ABORT` 的画师 1 回滚并记录原因，随后的画师 2 仍改为 `PixivNow`。目标目录冲突在 `ALTERNATE` 体现为该画师单独跳过。 |
| 组合根调度、广播及前端重取 | `src/server/main.js:385-419`、`src/server/artist-panel/stream.js:39-48`、`src/web/shell/stream-wiring.js:15-22`、`src/web/main.js:108-110,130-134`。附录 A 验证仅装配时零请求，改名后 `refetch=1`。附录 B 实际 HTTP 在资格完成前已监听，成功模式顺序为 `observe → HTTP 200 → qualify → P work → P user → refresh`，流返回 detail，重取画师名得 `New`。故障模式记录 `fixture-folder-query` 后继续 `refresh`，重取得 `Old`。 |

生产装配从组合根注入依赖，身份和图库经导出函数或事件契约相连。观测表在作业工厂内创建。快照为 20 个状态登记，未发现本轮新增未登记的模块级可变状态。`src/server/library/rename-undo.js:7` 的 `extends Error` 在 HEAD 已有。体积按 `AGENTS.md` 的代码扩展名检查，`CODE_COUNT=0`，最大文件 `tests/integration/misc-search/526-batch-persist.test.js` 为 19912 B。全类型扫描另命中数据表 `pinyin-table.json` 266981 B、`tag-cn.json` 388749 B。

## 观察项

### W-01 作品欠账的状态接线描述过时

`artifacts/B12/debt.md:15` 仍把 `confirmSourceDeletion` 记为无生产调用方。运行 `rg -n 'confirmSourceDeletion' src/server/platform/works artifacts/B12/debt.md`，实际命中 `src/server/platform/works/artist-unavailable.js:24` 的调用和 `src/server/platform/works/availability.js:41,64` 的定义及导出。欠账所指的作品端点独立确认及恢复仍有 `B12-DEBT-10` 归属。

### W-02 全量门禁扫到 B03 历史快照，回环端口偶发被拒

`node --test --test-concurrency=1` 有一次实测 exit 1。唯一失败定位到 `artifacts/B03/snapshots/m01-closed/tests/integration/server/http.test.js:68,77`，实际错误为 `TypeError: fetch failed`，下层 `Error: bad port`。现行文件 `tests/integration/server/http.test.js:67` 单独验证，`node --test --test-reporter=tap tests/integration/server/http.test.js` 实测 4/4 通过。按 `PLAYBOOK.md:399` 复跑完整命令，实测 exit 0、fail 0。

## 门禁实测

| 命令 | 实际输出 |
|---|---|
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，tests 194，pass 194，fail 0，skipped 0 |
| `node --test --test-concurrency=1`（保留完整输出的一次） | exit 1，tests 2430，pass 2428，fail 1，skipped 1。详见 W-02，原始日志 `D:/tmp/b12-m3-second-r6-full.log` |
| `node --test --test-concurrency=1`（W-02 复跑） | exit 0，tests 2430，pass 2429，fail 0，skipped 1，duration_ms 368357.7614。原始日志 `D:/tmp/b12-m3-second-r6-full-retry.log` |
| `node --test --test-reporter=tap tests/unit/b12/946-r17-closures.test.mjs tests/unit/attribution/dependency-direction.test.js tests/integration/identity/schema-negative.test.js` | exit 0，tests 19，pass 19，fail 0，skipped 0 |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，153 已实现、3 待依赖、6 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1827` |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-m3-second-r6-contract.json` | exit 0，`SNAPSHOT modules=445 seq=252/2 missing=0 state=20` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件 |
| 代码体积检查见下 | `CODE_COUNT=0`，最大 19912 B |

```powershell
$extensions = '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html'
$oversize = @(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -in $extensions })
'CODE_COUNT=' + $oversize.Count
```

## 附录 A · 本轮独立探针

在仓库根目录运行。生产启动接线、端口池、适配器、SSE 与前端分发器均实际执行。SQLite 迁移、文件操作及图库核验使用临时目录。站点正文离线回放，重定向用真实回环 HTTP 与生产 `httpGet`。实测退出码为 0，输出 33 行，含三个阻断场景 `FOREIGN_ABSENCE`、`STALE_LOCAL_FILE`、`FIELDS` 的观测数据。

```powershell
$report = Get-Content -Raw -Encoding UTF8 artifacts/B12/review/m3-second-r6.md
$probe = [regex]::Matches($report, '(?ms)^\x60\x60\x60javascript\r?\n(.*?)^\x60\x60\x60')
$probe[0].Groups[1].Value | node --unhandled-rejections=strict --input-type=module -
```

```javascript
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import { registerHooks } from 'node:module';
const boundary = new URL('./src/server/platform/http-get.js', import.meta.url);
const { httpGet } = await import(boundary.href + '?audit-r6');
const hook = registerHooks({ load(url, ctx, next) {
  if (url !== boundary.href) return next(url, ctx);
  return { format:'module', shortCircuit:true, source:
    'export const httpGet = (...args) => globalThis.auditR6(...args); export const httpStream = httpGet;' };
} });
const [{ openDatabase, migrate }, { createIdentityRepository }, { createAttributionRepository },
  { createLibraryServices }, { createPlatformClientFactory }, { createStartupArtistRenameWiring },
  { createPortPool }, { LIMITS }, { createEventStream, PANEL_CHANGED }, { createStreamHandlers }] =
  await Promise.all(['db.js', 'identity/repository.js', 'attribution/repository.js', 'library/routes.js',
    'wiring/platform-clients.js', 'wiring/startup-artist-rename.js', 'platform/port-pool.js',
    'platform/limits.js', 'artist-panel/stream.js'].map((m) => import('./src/server/' + m))
    .concat(import('./src/web/shell/stream-wiring.js')));
hook.deregister();
const ports = LIMITS.PORT_CANDIDATES.slice(0, 6);
const qualification = { listener:true, cookieAccountUid:'audit', resourceAccess:true,
  exitHealth:true, isolation:true, nodeIsolation:true };
const json = (body, status = 200, headers = {}) => ({
  ok:true, errorKind:null, status, body:JSON.stringify(body), headers,
});
const pixiv = (id, name) => ({ error:false, body:{ userId:id, name } });
const missing = () => json({ error:true,
  message:'User has left pixiv or the user ID does not exist.', body:[] }, 404);
function live(url) {
  const id = url.pathname.split('/').at(-1);
  if (url.pathname.startsWith('/ajax/illust/')) {
    return json({ error:false, body:{ id, userId:'88', userName:'PostName' } });
  }
  if (url.pathname.startsWith('/ajax/user/')) return json(pixiv(id, id === '88' ? 'PixivNow' : 'ControlP'));
  if (url.pathname === '/post.json') {
    assert.equal(url.searchParams.get('api_version'), '2');
    assert.equal(url.searchParams.get('include_tags'), '1');
    return json({ tags:{ YNow:'artist', landscape:'general' } });
  }
  if (url.pathname === '/artist.json') return json([{ name:url.searchParams.get('name') }]);
  if (url.pathname === '/posts/301.json') return json({ id:301, tag_string_artist:'DNow' });
  if (url.pathname === '/artists.json') return json([{ name:url.searchParams.get('search[name]') }]);
  throw new Error('Unexpected ' + url);
}
async function run(label, setup = {}) {
  const tempBase = path.resolve(os.tmpdir());
  const root = fs.mkdtempSync(path.join(tempBase, 'r275-m3-r6-'));
  assert.equal(path.dirname(path.resolve(root)), tempBase);
  const libraryRoot = path.join(root, 'gallery');
  const packageRoot = path.join(root, 'packages');
  const prior = path.join(libraryRoot, 'Old');
  function write(base, file) {
    const full = path.join(base, file);
    fs.mkdirSync(path.dirname(full), { recursive:true });
    fs.writeFileSync(full, file);
  }
  fs.mkdirSync(packageRoot);
  for (const file of setup.files ?? ['Old/101 p0 Old.jpg']) write(libraryRoot, file);
  for (const file of setup.packages ?? []) write(packageRoot, file);
  const deletes = [];
  const undone = [];
  const fsOps = { ...fs,
    rmdirSync(file) {
      if (file === path.join(prior, 'one')) deletes.push(fs.existsSync(file));
      if (setup.rootAbort && file === prior) throw new Error('audit-old-root-locked');
      fs.rmdirSync(file);
    },
    renameSync(from, to) {
      if ([prior, path.join(packageRoot,'Old')].some((base) => to.startsWith(base + path.sep))) {
        undone.push(path.relative(root,to).replaceAll(path.sep,'/'));
      }
      fs.renameSync(from,to);
    },
  };
  const db = openDatabase(path.join(root,'test.db'));
  try {
    migrate(db);
    const repo = createIdentityRepository(db);
    const attributionRepo = createAttributionRepository(db);
    const library = createLibraryServices({ db, identityRepo:repo, config:{ libraryRoot }, fsOps });
    library.pathConfig.setPackageRoot(packageRoot);
    library.scanner.scan();
    const id = library.repo.findFolderByRelPath('Old').artist_id;
    for (const source of ['P','Y','D']) db.prepare('UPDATE source_adapter SET target_domain=? WHERE source=?')
      .run(setup.origin ?? 'https://' + source + '.audit.invalid', source);
    function account(artistId, platform, name, uid) {
      if (name) repo.setSourceName(artistId, platform.toLowerCase(), name);
      if (uid) repo.addAccount({ artistId, platform, accountUid:uid });
    }
    for (const row of setup.own ?? []) account(id, ...row);
    for (const row of setup.controls ?? []) account(repo.createArtist(), ...row);
    if (setup.works) {
      const other = repo.createArtist();
      for (const row of setup.other ?? []) account(other, ...row);
      for (const { pid, owner, uid, linked = [] } of setup.works) {
        const work = db.prepare('INSERT INTO work(created_at) VALUES(1)').run().lastInsertRowid;
        for (const [source,key] of [['P',pid], ...linked]) {
          db.prepare('INSERT INTO work_source(work_id,source,source_pid) VALUES(?,?,?)').run(work,source,key);
        }
        db.prepare('INSERT INTO work_version(work_id,source,source_pid,source_work_id,created_at) VALUES(?,?,?,?,1)')
          .run(work,'P',pid,uid);
        attributionRepo.upsertAttribution(pid,{ mainArtistId:owner ? id : other });
      }
    }
    if (setup.identityAbort) db.exec("CREATE TRIGGER audit_fail BEFORE UPDATE OF source_names ON artist WHEN OLD.id="
      + id + " BEGIN SELECT RAISE(ABORT,'audit-identity-abort'); END");
    if (setup.remove) {
      fs.unlinkSync(path.join(libraryRoot, setup.remove));
      await library.verifyAtStartup();
    }
    const pool = createPortPool();
    for (const index of setup.active ?? [0]) pool.setQualification(ports[index], qualification);
    const wire = [];
    const redirects = [];
    globalThis.auditR6 = async (input, options) => {
      const url = new URL(input);
      const port = options.egress?.port;
      wire.push([url.pathname + url.search, port]);
      if (setup.origin) {
        const result = await httpGet(input,{ ...options, egress:undefined });
        if (url.pathname.startsWith('/ajax/user/')) {
          redirects.push([result.status,result.wrongEndpoint,result.redirectedOffDomain]);
        }
        return result;
      }
      return (await setup.respond?.(url,port,pool)) ?? live(url);
    };
    const events = [];
    let refetch = 0;
    const stream = createEventStream();
    const handlers = createStreamHandlers({ refresh:() => { refetch++; }, bumpNotificationsRevision(){} });
    stream.subscribe({ writeHead(){}, on(){}, write(frame) {
      if (!frame.startsWith('event: ')) return;
      const [event,detail] = frame.split('\n');
      events.push(JSON.parse(detail.slice(6)));
      handlers[event.slice(7)]();
    } });
    const logs = [];
    const wiring = { db, identityRepo:repo, attributionRepo, library, pool,
      clientFor:createPlatformClientFactory(db), httpGet:globalThis.auditR6,
      publishPanel:(event) => stream.publish(PANEL_CHANGED,event), logger:(line) => logs.push(line) };
    const job = createStartupArtistRenameWiring(wiring);
    await new Promise(setImmediate);
    assert.equal(wire.length,0);
    const summary = await job.run();
    const paths = (base) => fs.readdirSync(base,{ recursive:true }).map((f) => f.replaceAll(path.sep,'/')).sort();
    const rows = db.prepare('SELECT source,source_pid,status FROM work_source ORDER BY source,source_pid').all()
      .map((row) => [row.source,row.source_pid,row.status]);
    const bytes = setup.keep && fs.readFileSync(path.join(libraryRoot,setup.keep),'utf8');
    const presence = library.repo.listFiles(id).map((file) => [file.rel_path, file.present]);
    const result = { wire, redirects, summary, presence, current:repo.currentName(id), gallery:paths(libraryRoot),
      packages:paths(packageRoot), deletes, undone, rows, bytes, events, refetch, logs };
    console.log(label,JSON.stringify(result));
    return result;
  } finally {
    db.close();
    fs.rmSync(root,{ recursive:true, force:true, maxRetries:5 });
  }
}

const p = ['P','ControlP','99'];
const y = ['Y','YControl'];
const d = ['D','DControl'];
const pTarget = (url) => url.pathname === '/ajax/user/88';
const reason = (result) => result.summary.skipped[0]?.reason;
const alternate = await run('ALTERNATE', {
  active:[0,1], files:['Old/101 p0 Old.jpg','Second/102 p0 Second.jpg'], controls:[p],
  respond:(url,port) => pTarget(url) ? (port === ports[0] ? missing() : json(pixiv('88','Alt'))) : null,
});
assert.deepEqual(alternate.wire.filter(([u]) => u.startsWith('/ajax/user/88')).map(([,port]) => port),ports.slice(0,2));
assert.equal(alternate.current,'Alt');
const repeated = await run('CONTROL_DEDUP', {
  files:['Old/yande.re 201 Old.jpg','Second/yande.re 202 Second.jpg'],
  controls:[y], respond:(u) => u.searchParams.get('name') === 'YNow' ? json([]) : null,
});
for (const name of ['YNow','YControl']) {
  assert.equal(repeated.wire.filter(([url]) => url === '/artist.json?name=' + name).length,1);
}
const noControl = await run('NO_CONTROL',{ files:['Old/yande.re 201 Old.jpg'], own:[['Y','Self']] });
assert.equal(noControl.wire.length,1);
assert.equal(reason(noControl),'artist_uncertain');
for (const [label,response,expected] of [
  ['Y_HALF_CLASSIFICATION',{ ok:false,errorKind:'read_failed',status:200,body:'{"tags":',headers:{} },'temporary'],
  ['Y_TWO_ARTISTS',json({ tags:{ YOne:'artist',YTwo:'artist' } }),'artist_uncertain'],
]) {
  const result = await run(label,{ files:['Old/yande.re 201 Old.jpg'], controls:[y],
    respond:(u) => u.pathname === '/post.json' ? response : null });
  assert.equal(reason(result),expected);
  assert.equal(result.wire.length,1);
}
let redirect;
let origin;
const server = http.createServer((req,res) => {
  const url = new URL(req.url,origin);
  if (url.pathname.startsWith('/ajax/illust/')) {
    return res.end(JSON.stringify({ error:false, body:{ id:'101',userId:'88' } }));
  }
  if (url.pathname === '/ajax/user/88' && url.search) {
    const location = redirect === 'off' ? origin.replace('127.0.0.1','localhost') + '/ajax/user/88'
      : redirect === 'same' ? '/other/88' : '/ajax/user/88';
    res.writeHead(302,{ location });
    return res.end();
  }
  res.end(JSON.stringify(pixiv('88','Loopback')));
});
server.listen(0,'::');
await once(server,'listening');
origin = 'http://127.0.0.1:' + server.address().port;
try {
  for (redirect of ['off','same','query']) {
    const result = await run('REDIRECT_' + redirect,{ origin });
    assert.equal(result.summary.renamed,redirect === 'query' ? 1 : 0);
  }
} finally {
  server.close();
  await once(server,'close');
}
const absent = (u) => pTarget(u) ? missing() : null;
const bound = await run('BOUND_ABSENCE', {
  own:[['P','Old','88']], controls:[['P','Bad'],['P','SameUid','88'],p],
  active:[0,1,2,3,4,5], files:['Old/101 p0 Old.jpg','Old/102 p0 Old.jpg'],
  works:[{ pid:'101',owner:true,uid:'88',linked:[['Y','201']] },
    { pid:'102',owner:false,uid:'77' },{ pid:'103',owner:true,uid:'88' }],
  respond:(u) => u.pathname === '/ajax/illust/102'
    ? json({error:false,body:{id:'102',userId:'88'}}) : absent(u),
  keep:'Old/101 p0 Old.jpg',
});
assert.deepEqual(bound.rows.map((row) => row[2]),['unavailable_confirmed','available','unavailable_confirmed','available']);
assert.equal(bound.wire.filter(([u]) => u.startsWith('/ajax/user/88')).length,5);
assert.equal(bound.bytes,'Old/101 p0 Old.jpg');
await run('FOREIGN_ABSENCE', {
  own:[['P','Own','77']], other:[['P','Other','88']], controls:[p], active:[0,1], keep:'Old/101 p0 Old.jpg',
  works:[{ pid:'101',owner:false,uid:'88' },{ pid:'103',owner:true,uid:'77' }], respond:absent,
});
const stale = await run('STALE_LOCAL_FILE', { remove:'Old/101 p0 Old.jpg' });
assert.deepEqual(stale.presence,[['Old/101 p0 Old.jpg',0]]);

const mixed = {
  files:['Old/101 p0 Old.jpg','Old/one/102 p0 Old.jpg','Old/one/deep/999 p0 Old.jpg',
    'Old/yande.re 201 Old.jpg','Old/D_301 Old.jpg'],
  packages:['Old/101 p0 Old.bin','Old/101 p0 Old.mpkg','Old/inner/deep/101 p0 Old.bin'],
  controls:[y,d],
};
const deep = await run('DEEP_SUCCESS',mixed);
assert.equal(deep.current,'YNow');
assert.deepEqual(deep.deletes,[true]);
assert(deep.gallery.includes('YNow/one/deep/999 p0 Old.jpg'));
assert(deep.packages.includes('YNow/inner/deep/101 p0 Old.bin'));
assert.deepEqual(deep.events,[{ kind:'artist-rename',artistId:1,from:'Old',to:'YNow' }]);
assert.equal(deep.refetch,1);
for (const [label,extra,expected] of [
  ['ROOT_ABORT',{ rootAbort:true },'audit-old-root-locked'],
  ['IDENTITY_ABORT',{ identityAbort:true },'audit-identity-abort'],
]) {
  const result = await run(label,{ ...mixed,...extra });
  assert.equal(reason(result),expected);
  assert.equal(result.current,'Old');
  assert.equal(result.events.length,0);
  assert.equal(result.undone.length,8);
  assert.equal(new Set(result.undone).size,8);
  assert.deepEqual(result.deletes,[true]);
}
const dMulti = await run('D_MULTI',{ files:['Old/D_301 Old.jpg'], controls:[d],
  respond:(u) => u.pathname === '/posts/301.json' ? json({ id:301,tag_string_artist:'DOne DTwo' }) : null });
assert.equal(reason(dMulti),'artist_uncertain');
assert.equal(dMulti.wire.length,1);
const continued = await run('CONTINUE_AFTER_ROOT_ABORT',{
  ...mixed, rootAbort:true, files:[...mixed.files,'Second/103 p0 Second.jpg'],
});
assert.equal(reason(continued),'audit-old-root-locked');
assert.equal(continued.summary.renamed,1);
assert(continued.gallery.includes('PixivNow/103 p0 PixivNow.jpg'));
assert.equal(continued.events[0]?.from,'Second');
const stored = await run('STORED_Y',{ own:[['Y','StoredY']],controls:[y] });
assert.equal(stored.current,'PixivNow');
const wiki = await run('WIKI',{ ...mixed,own:[['YWIKI','WikiName']] });
assert.equal(wiki.current,'WikiName');
const uncertainWiki = await run('WIKI_BLOCKED',{ ...mixed,own:[['YWIKI','WikiName']],
  respond:(u) => u.pathname === '/artist.json' ? json({},403) : null });
assert.equal(uncertainWiki.current,'Old');
for (const [label,reply] of [
  ['CONNECTION',{ ok:false,errorKind:'connection',status:0,headers:{},body:'' }],
  ['TIMEOUT',{ ok:false,errorKind:'timeout',status:0,headers:{},body:'' }],
  ['HALF_READ',{ ok:false,errorKind:'read_failed',status:404,headers:{},body:'{' }],
  ['403',json({},403)], ['429',json({},429)], ['CHALLENGE',json(pixiv('88','Wrong'),200,{ cfMitigated:'challenge' })],
  ['BARE_404',{ ...json({},404),body:'' }], ['GENERIC_404',json({error:true,message:'Generic'},404)],
  ['WRONG_UID',json(pixiv('77','Wrong'))],
]) {
  const result = await run(label,{ controls:[p],respond:(u) => pTarget(u) ? reply : null });
  assert.equal(reason(result),'artist_uncertain');
  assert.equal(result.current,'Old');
}

const nearD = await run('D_NEAR_MATCH',{ files:['Old/D_301 Old.jpg'], controls:[d],
  respond:(u) => u.searchParams.get('search[name]') === 'DNow' ? json([{name:'DNow_extra'}]) : null });
assert.equal(reason(nearD),'artist_uncertain');
const unavailablePort = await run('PORT_LOST',{ files:['Old/yande.re 201 Old.jpg'], controls:[y],
  respond:(u,port,pool) => {
    if (u.pathname === '/post.json') pool.markRateLimited(port,60000);
    return null;
  } });
assert.equal(unavailablePort.current,'Old');
assert.equal(unavailablePort.wire.length,1);
const conflictingP = await run('P_MULTI_UID',{ files:['Old/101 p0 Old.jpg','Old/102 p0 Old.jpg'],controls:[p],
  respond:(u) => u.pathname === '/ajax/illust/102'
    ? json({error:false,body:{id:'102',userId:'77'}}) : null });
assert.equal(reason(conflictingP),'artist_uncertain');
const noHealthConsensus = await run('UNCONCLUSIVE_PORT',{ active:[0,1],controls:[p],
  respond:(u,port) => pTarget(u) ? (port === ports[0] ? missing() : json({},429)) : null });
assert.equal(reason(noHealthConsensus),'artist_uncertain');

const { createArtistExistenceProbe } = await import('./src/server/identity/artist-existence.js');
const { createArtistRenameLookup } = await import('./src/server/identity/artist-rename-service.js');
const probe = createArtistExistenceProbe({
  originOf:() => 'https://audit.invalid',
  httpGet:async (input) => new URL(input).pathname === '/artist.json' ? json([])
    : json(pixiv('88','Remembered')),
}).probe;
const absentFields = await probe({ platform:'Y',name:'Missing' });
const presentFields = await probe({ platform:'P',uid:'88' });
const workFields = await createArtistRenameLookup({ observations:new Map(),
  clientFor:() => ({
    fetchIllust:async () => ({ok:true,illust:{sourceWorkId:'88'}}),
    fetchUser:async () => ({ok:true,user:{name:'Remembered'}}),
  }),
}).resolveNames({source:'P', workId:'101', egress:{port:ports[0]}});
console.log('FIELDS',JSON.stringify({ absentFields,presentFields,workFields }));

```

## 附录 B · 实际组合根的回放

以已有回环夹具重跑本轮候选的 `main.js`，用真实 HTTP 响应和 SSE frame 独立取证。两个模式均 exit 0。脚本索引 1 为此前报告内的组合根夹具。

```powershell
$report = Get-Content -Raw -Encoding UTF8 artifacts/B12/review/m3-second-r5.md
$probe = [regex]::Matches($report, '(?ms)^\x60\x60\x60javascript\r?\n(.*?)^\x60\x60\x60')
$probe[1].Groups[1].Value | node --unhandled-rejections=strict --input-type=module - normal
$probe[1].Groups[1].Value | node --unhandled-rejections=strict --input-type=module - rename-error
```

```text
MAIN_normal {"events":["observe","HTTP 200 before qualification","qualify",["/ajax/illust/101",7911],["/ajax/user/88?full=1",7911],"refresh"],"roots":["New"],"detail":{"kind":"artist-rename","artistId":1,"from":"Old","to":"New"},"panelNames":["New"]}
MAIN_rename-error {"events":["observe","HTTP 200 before qualification","qualify","rename-query-error","fixture-folder-query","refresh"],"roots":["Old"],"detail":null,"panelNames":["Old"]}
```

M3_SECOND_R6_END: closed=0/2 fail=3 warn=2

