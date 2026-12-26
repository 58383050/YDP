# B03 · 派单 SEQ 25 · 启动关联确认提速

2026-12-13，基线 3237077，Node v24.21.0。定向测试 117/117，无提交。生产库只读，未重启生产、修改候选或请求外站。下文耗时和请求数来自本地夹具，生产每小时确认数尚未实测。

## 回退原因排查

先查 git show c51ec01。它保留了按画师串行的队列和来源级暂停，改动了同一画师内部的执行顺序与缓存寿命。没有发现无条件阻止启动的分支。用新用例加载该提交实测，有正常确认，也有以下可重复的停滞路径。

1. 该版 cross-source-evidence.js 的 Promise.all 在 IQDB 搜第一件时预读第二件，第一件的命中留到 advanceY 才验。第二件先返回 429，shouldRetry 把 Y 加入 pausedSources，前件 lookup 也被挡下。旧版实发 source:*61*、source:*62*，未读 id:161 和作者。当前顺序为 source:*61*、id:161、作者、source:*62*，随后停止 Y 请求。两版在证据不完整时均保留 pending，当前版保住前件核验结果。
2. 该版 createYandeImageSearch 把成功空集缓存到整次发现结束，waitForRetry 未清理。第一件反搜为空，第二件 429，等待 90 秒后第一件已有命中也不再查，只有一件独立证据，仍 pending。新用例 :104 用注入时钟等待函数记录 90000 ms，退避后实查两件并 confirmed。回退版该场景上传 61、61、61、62，本版 61、61、62。
3. 两个历史版本都有队首阻塞。队首来源查询收到 429 后同轮只发 1 次，后面的可确认画师也保留 pending。完整阶段还要等全库完成，随后才进入退避。重启会重新从队首开始。没有限流时，缺第二件独立证据、已有绑定、作者冲突等也会使待办数保持不变。

现场归因有边界。14:32:01 至 14:43:01（两提交时间，UTC+8）port_observation 的 8377 request 仅 6 条，均 ok，不能定位到样本或 IQDB。快照最后一次 binding_auto 在 14:23:53。没有这次重启的完整发现请求轨迹，不能断言发生过 429、缓存空命中，或全部画师都未进入发现。新增 startup identity position 日志给出优先队列位置、事务是否有变化和是否需重试，暂停时推进位置不代表已经发出请求。

## 只读快照和实际入口

以 new DatabaseSync('.data/r275.db', {readOnly:true}) 开读事务，使用 createIdentityRepository、createLibraryRepository、pendingArtistIds 和 directArtists 读取索引，不调用扫描写入。binding_candidate 按 platform、status 聚合为 Y pending 115，Y confirmed 297，D confirmed 19。115 位中前两位 #7 已绑 Y、#582 有 Y 样本。其余 113 位为 P-only，共 336 件反查样本。109 位的历史线索只覆盖一件，四位覆盖两件，各自对应的两个内容键不同。

| 同一快照的优先队列 | #541 | #545 | #743 | #841 | 总数 / 唯一画师 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 回退版位置 | 51 | 52 | 90 | 108 | 115 / 115 |
| 当前位置 | 3 | 4 | 5 | 6 | 115 / 115 |

main.js:426 → wiring/startup-jobs.js:36–48 → library/routes.js:36–55。迁移就绪、扫描索引和在场核对后，onIndexed 先核待办样本内容键，交给 discoverPendingArtists。identity/startup-discovery.js:359 仅在完整阶段等 indexed.ready。优先阶段 P-only 走 Y 来源搜索，未命中再搜图，逐目标核实详情、作者和图片。每件来源和详情各可等 10 秒，IQDB 和原图各可等 15 秒。三件重复和长队头等待会累积。此处跳过 P 本站查询，调低 P 的 1800 ms 间隔无助于这条路径。

## 实现与取舍

- [选择] startup-samples.js:58–85 保留同站优先，随后稳定排列同一 Y 候选能覆盖两件当前 P 样本的画师，再遍历其余跨站画师。相比原固定顺序可更早复核这些线索。重复历史行只计一次，历史不参与本轮授信。候选并不保证可确认。若同站首请求受限，仍须遵守来源暂停。
- [选择] startup-discovery.js:375–383、input-resolve.js:208–218、wiring/startup-identity.js:76–112 在单画师单次处理内按平台和精确标签复用成功作者记录。不同作品仍各自查详情，冲突作者仍查。相比全局作者缓存，该范围不会跨画师沿用作者记录。三件同作者从 9 次 Y 请求降为 7 次，保留 6 次来源与详情查询。
- [选择] wiring/startup-identity.js:20–39、176、187–199 按内容键共享同轮成功的 IQDB 目标列表，错误重查，退避后清空。三件中一件错误、两件成功空集时，两阶段上传从 6 降到 4。继续逐件串行，避免跨样本预取改变限流顺序。Y 暂停也禁止新的原图请求。没有缩短退避、提高并发或提前结束第三件核验。

## 可运行证据

开始改实现前运行 node --test tests/integration/identity/25-startup-throughput.test.mjs，首批 4 项全红。追加退避用例时未清缓存版 5 pass / 1 fail，实际 pending。最终六项在 3237077 为 1 pass / 5 fail，c51ec01 为 2 pass / 4 fail，当前 6 pass / 0 fail。历史红态可在仓库根目录 PowerShell 运行下列脚本，替换 rev 即可，无需换工作树。

```powershell
@'
import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
const rev = 'c51ec01';
const files = ['identity/startup-discovery.js', 'identity/input-resolve.js',
  'identity/cross-source-evidence.js', 'wiring/startup-identity.js', 'identity/startup-samples.js'];
registerHooks({load(url, ctx, next) {
  const file = url.split('/src/server/')[1];
  if (!files.includes(file)) return next(url, ctx);
  return {shortCircuit:true, format:'module',
    source:execFileSync('git', ['show', rev + ':src/server/' + file], {encoding:'utf8'})};
}});
await import('./tests/integration/identity/25-startup-throughput.test.mjs');
'@ | node --input-type=module -
```

node --test --test-concurrency=1 tests/integration/identity/*.test.mjs 实测 tests 117 / pass 117 / fail 0 / cancelled 0 / skipped 0，44231.7054 ms。25-startup-throughput.test.mjs:32–50 同意时 8 次含末次 429，发布一次并 confirmed；第三件冲突时 9 次，仍 pending。:52、:64、:82、:104 分别核重复作者、搜图错误、限流次序、退避后恢复。

25-real-startup.test.mjs:52–164 用临时库、真实 main.js 子进程和本地 Y 代理。新增 cross 场景 159 → 0，forwarded=481，works=161，核对三件 P 来源及三件 Y 目标。normal、busy、stalled 也均剩 0。limited 只转发 1 次且保留 159，locked 扫描失败转发 0 次且保留 159。未跑全仓测试或独立审核。

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object {
  $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$'
} | Measure-Object
# Count = 0
```

最大改动代码文件 startup-discovery.js 19861 B。全后缀另有已有 JSON 2 件、PNG 101 件超限。需求包 PASS_PACKAGE_CHECKS_ONLY，四校验器末行 PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2153。tools/export-contract.mjs --seqs 25 在内存截取快照，modules=524 missing=0 state=33，含以上两份测试，四个改动模块 stateHolders 均为空。按限写范围没有另存快照。原测试文件为 Git -text CRLF，git -c core.whitespace=cr-at-eol diff --check -- src tests 通过。

## 五项自核

1. 本单 SEQ 25 有请求次序、真实状态转换、冲突保护、限流恢复和主进程证据。未改终局账。
2. 取样模块管顺序，发现模块管画师轮次，解析器传精确名，接线模块管请求复用和暂停。沿现有调用接口，缓存均为函数局部，无继承、新增全局状态或超限代码。
3. 继续使用唯一的回链、图片比对和事务仲裁，未引入旁路、迁移或补丁层。
4. 排序和复用均由真实队列调用，未新增公开面。无内容键和搜图错误均不缓存。
5. 只从当前样本和既有候选取线索，未持久化第二套进度或身份事实，平台限流仍由原分类器处理。
