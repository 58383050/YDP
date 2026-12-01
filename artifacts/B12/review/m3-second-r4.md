# 二审（第四轮）：B12 M3

**结论 FAIL。seq 946、832 的 M3 义务均未关闭，8 项阻断、1 项警告。** 定向 167 项、全量串行 2403 项均为 0 fail，四校验器、体积检查与归属快照通过。独立生产链回放复现了功能与结构缺口。

候选 HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`。以未提交工作区为准。按路径排序、逐文件 SHA-256 后再哈希清单，`src/`、`tests/`、`tools/` 共 1343 个文件，测试期间前后指纹均为 `51c0584af1744d707f22c59403b0f5a8bde3259474777ce8451b6294a05867e7`。范围依据 `ledger/BATCH_PLAN.csv:833,947`、`artifacts/B12/rulings.md:99-179` 及本轮派单。以下探针以回放取代外部传输，使用真实适配器、端口池、迁移后的 SQLite 和临时图库。附录 B 实际载入 `main.js`，在回环临时端口启动。两份脚本均可在仓库根目录直接运行。

## R-07 画师存在性

### F-01 同启动轮的请求没有按来源、查找键和实际出口统一去重

类别：需求义务失真，涉及 seq 946／832。 `src/server/identity/work-artist.js:46-74` 的缓存仅用 P UID 作键，缺少实际出口。 `src/server/identity/artist-rename-service.js:14-28` 又把缓存观测和本次作品反查获得的出口并在同一个结果里。 `src/server/wiring/artist-rename-startup.js:27-36` 用该出口标记已查首口，`src/server/identity/artist-existence.js:77-90` 跳过它。复核及对照走 `src/server/wiring/artist-existence-control.js:9-29`，未复用已有查找结果。

命令：附录 A（`node --unhandled-rejections=strict --input-type=module -`），取下列两行。实际输出摘录：

- `DUPLICATE_CONTROL` 两次出现 `Y /artist.json?name=YNow @7911`，两次出现 `Y /artist.json?name=ControlY @7911`。同次启动两个本地画师各走完整闸。
- `CACHED_OBSERVATION_WRONG_PORT` 依次发出 `P /ajax/user/88?full=1 @7911`（缺失）、`@7912`（存在）、第二个画师的作品查询 `/ajax/illust/102 @7912`，随后又发 `/ajax/user/88?full=1 @7911`（缺失）和 `/ajax/user/99?full=1 @7912`（对照存在）。结果 `renamed=1`，第二个画师记 `artist_absent`，目录保留 `Second`。它的原口 7912 已给出有效存在响应，候选却用先前 7911 的缺失观测顶替该结果。

这同时影响去重和多口判定正确性。整改同类核对需覆盖 P 首口、备用口、Y／D 名字查询及对照查询。

### F-02 首个同 UID 对照挡住库中真实独立的对照

类别：需求义务缺失，涉及 seq 946。 `src/server/wiring/artist-rename-startup.js:24` 只把来源与 `artistId` 传给选择器。 `src/server/wiring/startup-artist-rename.js:13-25` 按库中顺序返回首位有 P 名及账号的画师；`src/server/identity/artist-existence.js:67-72` 正确拒绝同 UID，却没有机会选择后续符合条件的画师。

命令：附录 A，`SAME_UID_CONTROL_ONLY` 和 `SAME_UID_THEN_INDEPENDENT`。实际两行均只发 `/ajax/illust/101 @7911`、`/ajax/user/88?full=1 @7911` 并以 `artist_uncertain` 跳过。前者只有 UID 88，反查后的复核和对照均零请求，符合安全边界。后者库中另有独立对照 UID 99，也没有发一次对照或备用口查询；相同响应在 `OUTSIDE_LIST_AND_SIX` 能用 99 完成确认。独立性的判断须覆盖候选筛选，否则一个已知不可用候选会截断查找。

### F-03 Y 分类查询可被省略，且同站多名可被压成首条

类别：需求义务失真，涉及 seq 946／832。 `src/server/identity/work-artist.js:9-23,87-95` 优先用普通详情里的 `artist:` 前缀，有值就跳过规定的分类查询；走分类查询时，`Object.entries(tags).find(...)` 只保留第一条画师标签，冲突无法到达 `src/server/wiring/artist-rename.js:52-56`。

命令：附录 A。实际输出摘录：

- `Y_CLASSIFICATION_FAIL` 给普通详情 `artist:YNow`，并将规定的分类查询配置成读体失败。实际仅发 `/post.json?tags=id%3A201&limit=20`、`/artist.json?name=YNow`，无 `api_version=2&include_tags=1`，仍 `renamed=1`。同一分类读体失败在没有前缀时确实被读取，`Y_CLASSIFICATION_ACTUAL_ERROR` 为 `renamed=0`、`reason=temporary`。
- `Y_TWO_TAGS` 的分类表返回两个 `artist` 键。实际只发 `/artist.json?name=FirstArtist`，`renamed=1`，图库根及 SQLite 当前名均为 `FirstArtist`。同一来源的两个名字应保留原名并判不确定。

### F-04 严格身份判定未核对响应来自正确端点

类别：需求义务失真，涉及 seq 946／832。 `src/server/platform/http-get.js:59-60,103-111` 跟随重定向并返回 `finalUrl`、`redirectedOffDomain`。 `src/server/platform/adapters/pixiv.js:31-69,99-122` 和 `src/server/identity/artist-existence.js:13-30,37-44,101-113` 都没保留或使用该响应来源事实，命中 JSON 形状就能把被引去其他站点所得正文当作身份观测。

命令：附录 A 的 `P_REDIRECT`。向实际 P 适配器回放从 `https://elsewhere.audit.invalid/echo` 返回的 `200`、正确 UID 88 和名称 `Redirected`，含真实传输层契约中的 `redirectedOffDomain:true`。实际 `renamed=1`、`roots=["Redirected"]` 并发送改名广播。R-07 只接受正确端点的完整响应，此响应应判不确定。相同丢字段路径也会把站外返回的缺失正文送入复核。

### F-05 画师已确认缺失时，当前作业只记跳过，未交付 R-07 状态联动

类别：需求义务缺失，涉及 seq 946。 `artifacts/B12/rulings.md:154-160` 要求确认后进入失效及复查流程。 `src/server/identity/artist-existence.js:90-95` 给出确认缺失，`src/server/wiring/artist-rename.js:102-105,129-142` 仅输出跳过与日志。对应的状态写入口在 `src/server/platform/works/availability.js:40-50`，本链没有交接。此项针对 R-07 的确认结果，作品端点自身的 R-06 失效及恢复矩阵仍登记于 B12-DEBT-10。

命令：附录 A 的 `OUTSIDE_LIST_AND_SIX`，种入绑定 UID 88 与本地作品 101 对应的真实 `work_source` 和版本。实际输出 `summary.skipped[0].reason="artist_absent"`、`workStatus="available"`、`roots=["Old"]`。五个目标出口均回专属缺失，独立对照 99 正常；原名保留正确，失效及复查交接没有发生。可用 `rg -n 'confirmSourceDeletion|artist_absent' src/server` 核查生产调用，输出只有 `availability.js:41,64` 定义及导出与 `artist-rename.js:104` 跳过分支。

### 其余 R-07 断言

| 义务 | 落点及独立实际证据 |
|---|---|
| 网络、读体、状态及 P UID | `pixiv-user-verdict.js:18-26`、`pixiv.js:99-122`。附录 A 的 `P_CONNECTION`、`P_TIMEOUT`、`P_HALF_READ`、`P_403`、`P_429`、`P_CHALLENGE`、`P_GENERIC_404`、`P_BARE_404`、`P_WRONG_UID` 均 `renamed=0`、`artist_uncertain`。专属 404 可参加确认，见 `OUTSIDE_LIST_AND_SIX`。 |
| Y／D 精确匹配与空结果 | `artist-existence.js:37-56`。`Y_NEAR`、`D_NOT_EXACT` 均保留旧名并为 `artist_uncertain`；`DUPLICATE_CONTROL` 的有效空数组经正常对照得到 `artist_absent`。 |
| 按来源过闸，闸在选名前 | `artist-rename.js:23-76,96-110`。`MIX` 的 P／Y／D 分别过闸后按 Y 改名；`MULTI_UID` 在 P UID 88 与 77 冲突时保留旧名；`WIKI_Y_BLOCKED` 中没有 P 样本且 Y 挑战，YWiki 无法放行，`WIKI_Y_PRESENT` 同配置经 Y 精确响应才改为 `Wiki`。 |
| 无闸 | `artist-rename.js:52-55,103-105`。`NO_GATE` 即使 P 反查得到严格存在信号也保留旧名；内部原因 `no_gate` 在作业摘要归为 `artist_uncertain`。 |
| 原口、备用、获授出口及取消 | `artist-rename-startup.js:27-36,44-64`、`artist-existence-control.js:9-27`。`OUTSIDE_LIST_AND_SIX` 次序为原口 7916、备用 7911／7912／7913／7914，略过 7915，总计 5 次目标查询，随后对照 99 获授 7911。`ALTERNATE_NAME` 在 7913 第一次确认存在，最终用该响应名 `Alternate`，未继续取口。`CANCELLED` 真实等待槽的 `cancel()` 返回 true；`NO_ELIGIBLE_GATE_PORT` 在反查后将原口冷却。两者均无存在性出网请求、保留原名、严格未处理拒绝模式下退出 0。 |

## R-08 启动自动改名

### F-06 包根深层内容被重写文件名

类别：需求义务失真，涉及 seq 832。 `src/server/library/package-link.js:12-24,40-49` 深度遍历包根后对每层 `.mpkg/.bin` 都执行 `replaceArtistName`；`src/server/library/renamer.js:73-85` 直接执行这些计划。派单要求深层内容搬入新根并保留内部名，R-08 `artifacts/B12/rulings.md:175` 将深层子目录排除在改名范围外。

命令：附录 A 的 `MIX`。实际顶层得到 `YNow/101 p0 YNow.bin` 与 `YNow/101 p0 YNow.mpkg`，深层包文件也变为 `YNow/nested/101 p0 YNow.bin`，应保留 `YNow/nested/101 p0 Old.bin`。同次图库深层文件 `YNow/one/inner/777 p0 Old.jpg` 正确保留原名。

### 其余 R-08 断言

| 义务 | 落点及独立实际证据 |
|---|---|
| 从本地作品号反查 | `artist-rename.js:9-20`、`work-artist.js:25-96`、`yandere.js:68-76`、`danbooru.js:49-60`。`MIX` 只查文件名中作品号，P 先 `/ajax/illust/101` 再 `/ajax/user/88?full=1`，D 走 `/posts/301.json`，Y 分类 URL 含 `id:201` 与两项分类参数。各请求携带获授出口 7911。Y 例外见 F-03。 |
| 标准名唯一计算及目录比较 | `identity/repository.js:114-127`、`identity/names.js:9-14`、`artist-rename.js:78-85,109-125`。从四个已登记来源名建快照，合入本次通过闸的观测，再调用统一名称优先级。直接比较扫描登记的目录名。 `MIX` 取 `YNow`，`WIKI_Y_PRESENT` 取 `Wiki`。 |
| 三处及身份事务、一次回放 | `renamer.js:161-198` 组合路径和身份写入，`rename-undo.js:76-93` 逆序回放。`IDENTITY_SQL_ABORT` 由真实 SQLite 触发器拒写，输出 `audit-identity-write-rejected`、`reverseMoves=5`（图库四张已索引图片和一张深层图片各回移一次），旧路径、包根和身份全部恢复，无广播。 `ROOT_LOCKED` 注入旧根删除 EPERM，`rootFailures=1`，原图库、深层内容、包根与当前名恢复，原因保留为 `audit-old-root-locked`；同轮另一个画师完成改名。 |
| 旧图库根及扫描 | `renamer.js:61-72,82-101`。`MIX` 成功后旧根消失，重扫索引只有 `YNow/` 前缀，一层图片改名，图库深层内部名维持原值。包根例外见 F-06。 |
| 组合根触发、异常继续及播报 | `main.js:385-425`、`artist-panel/stream.js:45-48`、`web/shell/stream-wiring.js:20-21`、`web/main.js:108-110,130-132`。附录 A 各场景装配后空转一轮均 `before=0`，`MIX` 只有一次带 `{kind,artistId,from,to}` 的广播并进入实际前端 handler 的 refresh。附录 B 输出 `MAIN_NORMAL {"timeline":["observed","qualified",["/ajax/illust/101",7911],["/ajax/user/88",7911],"refresh"],"roots":["New"]}`。真实作业首条 SQLite 查询抛错时，`MAIN_THROW {"timeline":["observed","qualified","rename_run_sql_fault",["artist rename startup failed","audit-folder-read-fault"],"refresh"],"roots":["Old"]}`。 |

## 结构与账目

### F-07 两条清理路径重复表示并删除同一个一层目录

类别：双重实现与多余操作，涉及 seq 832。 `src/server/library/renamer.js:51-72,77-101` 的 `residualDirs` 包含全部子目录，`groups` 又包含同一批一层目录；两者分别建目录、删旧目录。后一次删除在 `src/server/library/rename-undo.js:49-57` 折成 `noop`，运行成功掩盖了重复处理。

命令：附录 A 的 `MIX` 与 `ROOT_LOCKED`。两行均实得 `oneRemovals=[true,false]`，即一层目录首次确实存在，第二次仍调用 `rmdirSync` 时该目录已消失。移除一层目录这个问题只有一份结构事实，应由单一规划和日志消费。

### F-08 存在无生产调用方的装配选项及不可达分支

类别：死公开面／重复分支，涉及 seq 946／832。 `src/server/wiring/artist-rename-startup.js:8-18,20-43,67-72` 对外接收 `exists` 覆盖，唯一生产调用 `src/server/wiring/startup-artist-rename.js:44-53` 始终传 `probe/control/findControl`。注入 `exists` 分支只被测试使用，且 `existenceCheck` 已经由 `exists ?? …` 解析，`passThroughExists ? exists : existenceCheck` 再选一次没有新增输出。另 `src/server/wiring/artist-rename.js:97-108` 先拒绝空 works；`collectSamples` 每个成功样本必入 Map（同文件 `:23-49`），逐样本循环只有失败提前退出或压入 verdict 两种路径，因此抵达 `:108` 时长度不可能为零。

命令：`rg -n 'startArtistRenameAtStartup\(|passThroughExists|verdicts\.length' src tests/unit/b12`。实际生产调用只在 `startup-artist-rename.js:44`，定义及二次选择在 `artist-rename-startup.js:8,43,71`，空数组兜底唯一命中 `artist-rename.js:108`，其余调用命中四个测试文件。按上述调用路径核对了全部生产消费方。

### W-01 seq 946 欠账说明仍携带已失效的历史前置条件

`artifacts/B12/fill.json:845` 仍写「确认缺失还要有历史成功抓取记录」，`artifacts/B12/rulings.md:120` 已撤销该前置条件，`artifacts/B12/debt.md:15` 使用新口径。执行 `rg -n '历史成功抓取记录' artifacts/B12/fill.json artifacts/B12/rulings.md artifacts/B12/debt.md`，实际命中 `fill.json:845` 的旧文字和 `rulings.md:120` 的撤销裁决。欠账记录以「不再要求历史记录」表述，见 `debt.md:15`。`node tools/verify-batch-table.mjs B12` 仍出 `PASS BATCH-TABLE B12`，它校验行结构与对齐。该行本来即为未实现，旧欠账文字登记为非阻断观察。

已核对生产导入面与实例状态。新增模块的观测缓存、客户端缓存及池状态位于工厂实例内；快照含 20 项状态持有登记。 `src/server/library/rename-undo.js:7` 的 `UndoFailure extends Error` 在 HEAD 已存在，`git diff -U0 -- src/server/library/rename-undo.js | Select-String '^[+].*extends'` 无匹配。未发现本轮新增继承或模块级未登记可变状态；其余结构阻断见 F-07、F-08。对照、快照、事务的实际调用边按上述条目逐一核过。工作副本勾选表及四个受保护 B12 账目文件未改动。

## Gate 与复现

| 命令 | 实际输出 |
|---|---|
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，tests 167、pass 167、fail 0、cancelled 0、skipped 0 |
| `node --test --test-concurrency=1` | exit 0，tests 2403、pass 2402、fail 0、cancelled 0、skipped 1 |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，153 已实现／3 待依赖／6 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1815` |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-m3-second-r4-contract.json` | exit 0，`SNAPSHOT modules=443 seq=252/2 missing=0 state=20` |
| `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 -and $_.Extension -in '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html' }` | `CODE_COUNT=0`，`main.js` 19553 B |

## 附录 A · 生产装配、真实池与 SQLite 回放

在仓库根目录运行下面的 PowerShell 代码。每行输出一个场景的请求、库盘事实及结果；`before` 是装配完成后、组合根触发前的请求数。`reverseMoves` 统计回到旧图库根的文件搬移次数，`oneRemovals` 记录每次删一层旧目录时它是否存在。

```powershell
@'
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { registerHooks } from 'node:module';

let replay;
globalThis.__m3AuditReplay = (...args) => replay(...args);
const hook = registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('/src/server/platform/http-get.js')) {
      return { format: 'module', shortCircuit: true, source:
        'export const httpGet = (...args) => globalThis.__m3AuditReplay(...args); export const httpStream = httpGet;' };
    }
    return nextLoad(url, context);
  },
});
const [
  { openDatabase, migrate },
  { createIdentityRepository },
  { createLibraryServices },
  { createPlatformClientFactory },
  { createStartupArtistRenameWiring },
  { startArtistRenameAtStartup },
  { createPortPool },
  { LIMITS },
  { createEventStream, PANEL_CHANGED },
  { createStreamHandlers },
] = await Promise.all([
  import('./src/server/db.js'),
  import('./src/server/identity/repository.js'),
  import('./src/server/library/routes.js'),
  import('./src/server/wiring/platform-clients.js'),
  import('./src/server/wiring/startup-artist-rename.js'),
  import('./src/server/wiring/artist-rename-startup.js'),
  import('./src/server/platform/port-pool.js'),
  import('./src/server/platform/limits.js'),
  import('./src/server/artist-panel/stream.js'),
  import('./src/web/shell/stream-wiring.js'),
]);
hook.deregister();

const ports = LIMITS.PORT_CANDIDATES.slice(0, 6);
const evidence = {
  listener: true, cookieAccountUid: 'audit-qualifier', resourceAccess: true,
  exitHealth: true, isolation: true, nodeIsolation: true,
};
const missingP = {
  error: true, message: 'User has left pixiv or the user ID does not exist.', body: [],
};
const reply = (body, status = 200, headers = {}) => ({
  ok: true, status, errorKind: null, body: JSON.stringify(body), headers,
});
const pUser = (userId, name) => reply({ error: false, body: { userId, name } });
const pWork = (id, userId) => reply({ error: false, body: { id, userId, userName: 'IgnoreMe' } });
const qualified = (pool, port) => pool.setQualification(port, evidence);

async function probe(label, options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b12-r4-audit-'));
  const libraryRoot = path.join(dir, 'library');
  const packageRoot = path.join(dir, 'packages');
  fs.mkdirSync(libraryRoot);
  fs.mkdirSync(packageRoot);
  const oldRoot = path.join(libraryRoot, 'Old');
  let rootFailures = 0;
  let reverseMoves = 0;
  const oneRemovals = [];
  const fsOps = {
    ...fs,
    rmdirSync(target) {
      if (target === path.join(oldRoot, 'one')) oneRemovals.push(fs.existsSync(target));
      if (options.failOldRoot && target === oldRoot) {
        rootFailures++;
        throw Object.assign(new Error('audit-old-root-locked'), { code: 'EPERM' });
      }
      fs.rmdirSync(target);
    },
    renameSync(from, to) {
      if (to.startsWith(oldRoot + path.sep)) reverseMoves++;
      fs.renameSync(from, to);
    },
  };
  const db = openDatabase(path.join(dir, 'audit.db'));
  try {
    migrate(db);
    const identityRepo = createIdentityRepository(db);
    for (const src of ['P', 'Y', 'D']) {
      db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?')
        .run('https://' + src.toLowerCase() + '.audit.invalid', src);
    }
    const library = createLibraryServices({ db, identityRepo, config: { libraryRoot }, fsOps });
    library.pathConfig.setPackageRoot(packageRoot);
    const files = options.files ?? ['101 p0 Old.jpg'];
    for (const [folder, names] of Object.entries({ Old: files, ...options.otherFolders })) {
      for (const f of names) {
        const local = path.join(libraryRoot, folder, f);
        fs.mkdirSync(path.dirname(local), { recursive: true });
        fs.writeFileSync(local, f);
      }
    }
    if (options.deep) {
      fs.mkdirSync(path.join(oldRoot, 'one', 'inner'), { recursive: true });
      fs.writeFileSync(path.join(oldRoot, 'one', 'inner', '777 p0 Old.jpg'), 'deep');
      fs.mkdirSync(path.join(packageRoot, 'Old', 'nested'), { recursive: true });
      fs.writeFileSync(path.join(packageRoot, 'Old', '101 p0 Old.mpkg'), 'package');
      fs.writeFileSync(path.join(packageRoot, 'Old', '101 p0 Old.bin'), 'binary');
      fs.writeFileSync(path.join(packageRoot, 'Old', 'nested', '101 p0 Old.bin'), 'deep-package');
    }
    library.scanner.scan();
    const target = identityRepo.listArtists().find(({ id }) => identityRepo.currentName(id) === 'Old').id;
    if (options.identityFault) {
      db.exec(`CREATE TRIGGER audit_deny_identity BEFORE UPDATE OF source_names ON artist
        WHEN OLD.id = ${target} BEGIN SELECT RAISE(ABORT, 'audit-identity-write-rejected'); END`);
    }
    if (options.seedWork) {
      identityRepo.addAccount({ artistId: target, platform: 'P', accountUid: '88' });
      const { lastInsertRowid } = db.prepare('INSERT INTO work (created_at) VALUES (1)').run();
      db.prepare("INSERT INTO work_source (work_id, source, source_pid) VALUES (?, 'P', '101')").run(lastInsertRowid);
      db.prepare("INSERT INTO work_version (work_id, source, source_pid, source_work_id, created_at) VALUES (?, 'P', '101', '88', 1)").run(lastInsertRowid);
    }
    if (options.wiki) identityRepo.setSourceName(target, 'ywiki', options.wiki);
    for (const [platform, name, uid] of options.controls ?? []) {
      const id = identityRepo.createArtist();
      identityRepo.setSourceName(id, platform, name);
      if (uid) identityRepo.addAccount({ artistId: id, platform, accountUid: uid });
    }
    const wire = [];
    const pool = createPortPool();
    const held = [];
    let cancelled = false;
    const observedPool = !(options.cancel || options.originalOnlyDuringReverse) ? pool : {
      ...pool,
      acquire(task, opts) {
        if (options.originalOnlyDuringReverse && !opts?.onlyPort && wire.length > 0) {
          return pool.acquire(task, { onlyPort: ports[1] });
        }
        if (options.cancel && opts?.onlyPort) {
          for (let i = 0; i < LIMITS.AJAX_CONCURRENCY_PER_PORT; i++) {
            held.push(pool.acquire(task, opts));
          }
        }
        const handle = pool.acquire(task, opts);
        if (options.cancel && opts?.onlyPort) cancelled = handle.cancel();
        return handle;
      },
    };
    replay = async (url, { egress } = {}) => {
      const u = new URL(url);
      const p = egress?.port ?? null;
      const src = u.hostname[0].toUpperCase();
      wire.push([src, u.pathname + u.search, p]);
      if (options.response) {
        const override = options.response(u, p, pool);
        if (override) return override;
      }
      const id = u.pathname.split('/').at(-1);
      if (u.pathname.startsWith('/ajax/illust/')) return pWork(id, '88');
      if (u.pathname.startsWith('/ajax/user/')) return pUser(id, 'PNow');
      if (u.pathname === '/post.json') {
        if (u.searchParams.get('include_tags') === '1') return reply({ tags: { YNow: 'artist' } });
        return reply([{ id: Number(u.searchParams.get('tags').slice(3)), tags: 'YNow' }]);
      }
      if (u.pathname === '/artist.json') return reply([{ id: 3, name: u.searchParams.get('name') }]);
      if (u.pathname === '/posts/301.json') return reply({ id: 301, tag_string_artist: 'DNow' });
      if (u.pathname === '/artists.json') return reply([{ id: 4, name: u.searchParams.get('search[name]') }]);
      throw new Error('Unexpected fixture URL: ' + url);
    };
    const frames = [];
    let refetches = 0;
    const stream = createEventStream();
    const handlers = createStreamHandlers({
      refresh: () => { refetches++; },
      bumpNotificationsRevision: () => {},
    });
    stream.subscribe({
      writeHead() {}, on() {},
      write(frame) {
        if (frame.startsWith('event: ')) {
          frames.push(JSON.parse(frame.split('\n')[1].slice(6)));
          handlers[frame.split('\n')[0].slice(7)]();
        }
      },
    });
    const logs = [];
    const clientFor = createPlatformClientFactory(db);
    const args = {
      db, identityRepo, library, clientFor, pool: observedPool,
      publishPanel: (detail) => stream.publish(PANEL_CHANGED, detail),
      logger: (line) => logs.push(line),
    };
    const job = options.noGate
      ? startArtistRenameAtStartup({ ...args, clients: clientFor, publish: args.publishPanel })
      : createStartupArtistRenameWiring(args);
    await new Promise(setImmediate);
    const before = wire.length;
    for (const p of options.ports ?? [ports[0]]) qualified(pool, p);
    let summary;
    try {
      summary = await job.run();
    } finally {
      for (const handle of held) (await handle.wait).release();
    }
    library.scanner.scan();
    const local = fs.readdirSync(libraryRoot, { recursive: true }).map((f) => f.split(path.sep).join('/')).sort();
    const packages = fs.readdirSync(packageRoot, { recursive: true }).map((f) => f.split(path.sep).join('/')).sort();
    console.log(label, JSON.stringify({
      before, wire, summary, roots: fs.readdirSync(libraryRoot), current: identityRepo.currentName(target),
      indexed: library.repo.listFiles(target).map((f) => f.rel_path), names: identityRepo.currentSourceNames(target),
      local: options.deep ? local : undefined, packages: options.deep ? packages : undefined,
      frames, refetches, logs, cancelled, rootFailures, reverseMoves, oneRemovals,
      workStatus: options.seedWork ? db.prepare("SELECT status FROM work_source WHERE source_pid = '101'").get().status : undefined,
    }));
  } finally {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const absentOrControl = (u) => {
  if (u.pathname === '/ajax/user/88') return reply(missingP, 404);
  if (u.pathname === '/ajax/user/99') return pUser('99', 'Control');
};
const mixed = { files: ['101 p0 Old.jpg', 'one/102 p0 Old.jpg', 'yande.re 201 Old.jpg', 'D_301 Old.jpg'],
  controls: [['Y', 'ControlY'], ['D', 'ControlD']], deep: true };
await probe('MIX', mixed);
await probe('MULTI_UID', { files: ['101 p0 Old.jpg', '102 p0 Old.jpg'],
  response: (u) => u.pathname === '/ajax/illust/102' ? pWork('102', '77') : null });
await probe('WIKI_Y_BLOCKED', { files: ['yande.re 201 Old.jpg'], wiki: 'Wiki',
  controls: [['Y', 'ControlY']], response: (u) => u.pathname === '/artist.json'
    ? reply([], 403, { cfMitigated: 'challenge' }) : null });
await probe('WIKI_Y_PRESENT', { files: ['yande.re 201 Old.jpg'], wiki: 'Wiki', controls: [['Y', 'ControlY']] });
await probe('ALTERNATE_NAME', { ports, controls: [['P', 'Control', '99']],
  response: (u, p) => u.pathname === '/ajax/user/88' && p === ports[2]
    ? pUser('88', 'Alternate') : absentOrControl(u) });
await probe('OUTSIDE_LIST_AND_SIX', { seedWork: true, ports: [ports[5]], controls: [['P', 'Control', '99']],
  response: (u, p, pool) => {
    if (u.pathname === '/ajax/user/88' && p === ports[5]) {
      for (const alternate of ports.slice(0, 5)) qualified(pool, alternate);
    }
    return absentOrControl(u);
  } });
await probe('SAME_UID_CONTROL_ONLY', { ports, controls: [['P', 'SameUid', '88']], response: absentOrControl });
await probe('SAME_UID_THEN_INDEPENDENT', {
  ports, controls: [['P', 'SameUid', '88'], ['P', 'Control', '99']], response: absentOrControl,
});
await probe('DUPLICATE_CONTROL', {
  files: ['yande.re 201 Old.jpg'],
  otherFolders: { Second: ['yande.re 202 Second.jpg'] },
  controls: [['Y', 'ControlY']],
  response: (u) => u.pathname === '/artist.json' && u.searchParams.get('name') !== 'ControlY'
    ? reply([]) : null,
});
await probe('NO_GATE', { noGate: true });
await probe('CANCELLED', { files: ['yande.re 201 Old.jpg'], controls: [['Y', 'ControlY']], cancel: true });
await probe('NO_PORT', { ports: [] });
await probe('ROOT_LOCKED', { ...mixed, failOldRoot: true, otherFolders: { Second: ['103 p0 Second.jpg'] } });
await probe('Y_CLASSIFICATION_FAIL', { files: ['yande.re 201 Old.jpg'], controls: [['Y', 'ControlY']],
  response: (u) => {
    if (u.pathname === '/post.json') {
      return u.searchParams.has('include_tags')
        ? { ok: false, status: 200, errorKind: 'read_failed', body: '', headers: {} }
        : reply([{ id: 201, tags: 'artist:YNow' }]);
    }
  } });
await probe('P_REDIRECT', { response: (u) => u.pathname === '/ajax/user/88'
  ? { ...pUser('88', 'Redirected'), redirectedOffDomain: true, finalUrl: 'https://elsewhere.audit.invalid/echo' }
  : null });
await probe('IDENTITY_SQL_ABORT', { ...mixed, identityFault: true });
await probe('Y_CLASSIFICATION_ACTUAL_ERROR', { files: ['yande.re 201 Old.jpg'], controls: [['Y', 'ControlY']],
  response: (u) => u.searchParams.has('include_tags')
    ? { ok: false, status: 200, errorKind: 'read_failed', body: '', headers: {} }
    : null });
await probe('Y_TWO_TAGS', { files: ['yande.re 201 Old.jpg'], controls: [['Y', 'ControlY']],
  response: (u) => u.searchParams.has('include_tags')
    ? reply({ tags: { FirstArtist: 'artist', SecondArtist: 'artist' } }) : null });
await probe('Y_NEAR', { files: ['yande.re 201 Old.jpg'], controls: [['Y', 'ControlY']],
  response: (u) => u.pathname === '/artist.json' ? reply([{ name: 'YNowOther' }]) : null });
for (const [label, getResponse] of Object.entries({
  P_CONNECTION: () => ({ ok: false, status: 0, errorKind: 'connection', headers: {}, body: '' }),
  P_TIMEOUT: () => ({ ok: false, status: 0, errorKind: 'timeout', headers: {}, body: '' }),
  P_HALF_READ: () => ({ ...pUser('88', 'No'), ok: false, errorKind: 'read_failed' }),
  P_403: () => reply(missingP, 403),
  P_429: () => reply(missingP, 429),
  P_CHALLENGE: () => reply(missingP, 404, { cfMitigated: 'challenge' }),
  P_GENERIC_404: () => reply({ error: true, message: "Couldn't find requested page", body: [] }, 404),
  P_BARE_404: () => ({ ...reply({}, 404), body: '' }),
  P_WRONG_UID: () => pUser('77', 'No'),
})) await probe(label, { ports, controls: [['P', 'Control', '99']],
  response: (u) => u.pathname === '/ajax/user/88' ? getResponse() : null });
await probe('CACHED_OBSERVATION_WRONG_PORT', {
  ports: ports.slice(0, 2), otherFolders: { Second: ['102 p0 Second.jpg'] },
  originalOnlyDuringReverse: true, controls: [['P', 'Control', '99']],
  response: (u, p) => u.pathname === '/ajax/user/88' && p === ports[1]
    ? pUser('88', 'Alternate') : absentOrControl(u),
});
await probe('NO_ELIGIBLE_GATE_PORT', { files: ['yande.re 201 Old.jpg'], controls: [['Y', 'ControlY']],
  response: (u, p, pool) => {
    if (u.searchParams.has('include_tags')) pool.markRateLimited(p, 60000);
  } });
await probe('D_NOT_EXACT', { files: ['D_301 Old.jpg'], controls: [['D', 'ControlD']],
  response: (u) => u.pathname === '/artists.json' ? reply([{ name: 'DNowOther' }]) : null });
'@ | node --unhandled-rejections=strict --input-type=module -
```

## 附录 B · 实际 main.js 启动顺序及异常续跑

在仓库根目录运行下面的 PowerShell 代码。两次各自用临时库启动真实组合根。资格与观测接缝提供确定的离线事件并登记到实际端口池，启动刷新接缝记录顺序。

```powershell
$probe = @'
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { registerHooks, syncBuiltinESMExports } from 'node:module';

const mode = process.argv[2];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m3-main-audit-'));
const libraryRoot = path.join(dir, 'library');
fs.mkdirSync(path.join(libraryRoot, 'Old'), { recursive: true });
fs.writeFileSync(path.join(libraryRoot, 'Old', '101 p0 Old.jpg'), 'test-image');
const { openDatabase, migrate } = await import('./src/server/db.js');
const { createIdentityRepository } = await import('./src/server/identity/repository.js');
const { createLibraryServices } = await import('./src/server/library/routes.js');
const db = openDatabase(path.join(dir, 'r275.db'));
migrate(db);
db.prepare("UPDATE source_adapter SET target_domain='https://p.audit.invalid' WHERE source='P'").run();
const repo = createIdentityRepository(db);
const library = createLibraryServices({ db, identityRepo: repo, config: { libraryRoot } });
library.scanner.scan();
const timeline = [];
let finish;
const done = new Promise((resolve) => { finish = resolve; });
let server;
const audit = globalThis.__m3MainAudit = {
  mode, db, timeline, finish, dir, libraryRoot,
  wire(url, options) {
    const u = new URL(url);
    timeline.push([u.pathname, options?.egress?.port ?? null]);
    if (u.hostname !== 'p.audit.invalid') throw new Error('Unexpected network origin ' + url);
    return { ok: true, status: 200, errorKind: null, headers: {},
      body: JSON.stringify({ error: false, body: u.pathname.startsWith('/ajax/illust/')
        ? { id: '101', userId: '88' } : { userId: '88', name: 'New' } }) };
  },
};
const seams = {
  'config.js': 'export const loadConfig = () => ({host:"127.0.0.1",port:0,dataDir:a.dir,libraryRoot:a.libraryRoot,platformBaseUrl:"https://p.audit.invalid",staticRoot:a.dir});',
  'db-bootstrap.js': 'export const bootstrapDatabase = () => ({mode:"normal", db:a.db});',
  'platform/http-get.js': 'export const httpGet=(...args)=>a.wire(...args); export const httpStream=httpGet;',
  'platform/authorization.js': 'export const createAuthorization = ({ports}) => ({pixivAuthorization:()=>({accountUid:"fixture"}),qualifyPixivPorts:()=>ports.qualifyForAudit(),onArtistAccountBound(){},isolationAccountUid(){return "fixture"}});',
  'platform/port-qualification.js': 'export const createPortQualifier = ({pool}) => ({async qualifyForAudit(){a.timeline.push("qualified");pool.setQualification(7911,{listener:true,cookieAccountUid:"fixture",resourceAccess:true,exitHealth:true,isolation:true,nodeIsolation:true})}});',
  'crawl/port-observer.js': 'export const createPortObserver = () => ({async observeExits(){a.timeline.push("observed")},taskRecorder(){return ()=>{}}});',
  'platform/cache-maintenance.js': 'export const startCacheMaintenance = () => {};',
  'platform/refresh.js': 'export const createStartupRefresh = () => ({async startRound(){a.timeline.push("refresh");a.finish()}});',
};
const originalCreateServer = http.createServer;
http.createServer = (...args) => { server = originalCreateServer(...args); return server; };
syncBuiltinESMExports();
const origError = console.error;
console.error = (...args) => {
  if (args[0] === 'artist rename startup failed') timeline.push([args[0], args[1].message]);
  else origError(...args);
};
globalThis.fetch = async () => { throw new Error('Unexpected direct network'); };
const hook = registerHooks({
  load(url, context, nextLoad) {
    for (const [suffix, source] of Object.entries(seams)) {
      if (url.endsWith('/src/server/' + suffix)) {
        return { format: 'module', shortCircuit: true, source: 'const a=globalThis.__m3MainAudit;' + source };
      }
    }
    return nextLoad(url, context);
  },
});
if (mode === 'throw') {
  // Force the actual rename job's initial SQLite repository query to fail after setup.
  const prepare = db.prepare.bind(db);
  db.prepare = function(sql) {
    if (sql.includes('FROM artist_folder') && audit.timeline.includes('qualified') && !audit.timeline.includes('refresh')) {
      timeline.push('rename_run_sql_fault');
      throw new Error('audit-folder-read-fault');
    }
    return prepare(sql);
  };
}
await import('./src/server/main.js');
const timeout = setTimeout(() => { console.error('audit timeout', timeline); process.exit(1); }, 4000);
await done;
clearTimeout(timeout);
await new Promise(setImmediate);
console.log('MAIN_' + mode.toUpperCase(), JSON.stringify({timeline, roots:fs.readdirSync(libraryRoot)}));
await new Promise((resolve) => server.close(resolve));
hook.deregister();
db.close();
fs.rmSync(dir, { recursive: true, force: true });
process.exit(0);
'@
$probe | node --unhandled-rejections=strict --input-type=module - normal
$probe | node --unhandled-rejections=strict --input-type=module - throw
```

`closed` 以本轮两个 seq 的 M3 义务计数。两者均有阻断。

M3_SECOND_R4_END: closed=0/2 fail=8 warn=1
