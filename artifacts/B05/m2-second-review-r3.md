SECOND_REVIEW_INCREMENTAL: FAIL/1

# B05 施工 M2 · 二审增量 r3

本轮沿用同一会话 r2 的 FAIL/3 基线。三条原阻断的直接原因均已闭合，但消费端反证新暴露一项当前可达的功能错误：旧分页响应会覆盖已成功提交的新筛选视图。因此本轮不能判“五项同时成立”。唯一阻断为 M2S3-01；不重判 25 条全量表，不填 G 行终态。

## §1 增量资格与指纹

### 1.1 审核基线与范围

基线为 artifacts/B05/m2-second-review-r2.md，SECOND_REVIEW_INCREMENTAL: FAIL/3；不是一审 r6 的 PASS，也不是整改自述。亲读 m2-fix-r3.md、m2-fix-r4.md、一审 r5/r6、三个原阻断对应代码/测试、交付报告与 seq 表的相关改动，以及方案变更 r2/r3/r4/r4b 与当前方案落点。仅对这些差异、直接消费链及本轮新暴露问题判定。

一般矩阵 I4 会因新增测试文件/修改公开面触发全量；本次用户当前明确指定“仅三件闭合与新问题，不重判 25 条”，故按当前指令执行本增量。上一轮未受本轮触及的视觉构件、角度/页级定位、黑名单单一实现及义务切分结论沿用；移出的长图、定位、失败处理用例仍随指定 E2E 亲跑。该沿用不是补全量结论。

### 1.2 开审指纹与实际差异集

亲跑 node D:/tmp/b05-fp.cjs：

~~~text
FILE=398 BYTES=26348
SHA=53d0105a98e6e9e47b98984539a4958995fe0db6b417036154112312d01e9615
~~~

与派单一致。BYTES 为指纹清单字节数，不是源码总体积。

本轮从上一轮本席的审核执行日志 D:/tmp/b05m2Sr2.err 提取保存于命令体内的完整 397 文件 SHA/大小清单，**重新按 b05-fp.cjs 的排序、16位摘要、8位宽大小、路径及换行格式计算**，复得 r2 候选：

~~~text
{"separator":"\n","files":397,"bytes":26286,"sha":"6016dd1ff3a16b2d56beca143ba641362ec591c03ef0fcb55d5421cb19c55de8"}
~~~

因此这次取得了可验证的 r2 文件级基线，不以 mtime 或一审自述替代差异集。对当前全 src/tests 逐文件 SHA 比较：8 件修改、1 件新增、0 件删除、389 件不变；实际差异恰为下表 9 件，与整改 r3/r4 声明相符。

| 文件 | r2 B → 当前 B | 本轮独立核到的职责变化 |
|---|---:|---|
| src/server/main.js | 19906 → 19923 | :310 注释把标签中文映射端点归 M4，装配调用未另开旁路 |
| src/server/waterfall/routes.js | 5032 → 4271 | 删除 tag-cn 路由、惰性映射读取及 fs import |
| src/web/waterfall/WaterfallPage.vue | 10607 → 11160 | pendingPage 在途关系；r4 删除 page<=this.page 死分支，改回真实入口保证 |
| src/web/waterfall/waterfall-model.js | 5167 → 4615 | 亮度中间函数私有、仅保留合法 hex 输入计算 |
| tests/e2e/waterfall/paging.spec.js | 无 → 6790 | 同层拆出四例；重复点击例增加请求次数/唯一卡断言 |
| tests/e2e/waterfall/tag-display.spec.js | 4924 → 4515 | 去端点直取及未用变量，保留页面缺席反证 |
| tests/e2e/waterfall/waterfall.spec.js | 19941 → 14284 | 四例移往 paging.spec.js，未另建 fixture |
| tests/unit/platform/m7-negatives.test.js | 10099 → 10089 | :127 读面注释删 /tag-cn，既有 /api/waterfall 范围守卫仍在 |
| tests/unit/waterfall/waterfall-model.test.js | 3094 → 2518 | 删除内部函数 import、rgb/rgba/非法输入合同；正常两支实值仍测 |

git status --porcelain -- src tests 仍含大量相对 HEAD 的累计修改及未跟踪目录；其中 waterfall 目录被折叠成 ??。未将该状态当成 r2→r3 的内容差异。当前 398 文件另在开审保存 SHA/大小/mtime，用于收尾检查审核期间是否改变候选。

记录层逐处打开核对：

- 方案 :227/:336/:527/:529 把端点与真实消费者同归 M4；:697/:718 登记两个测试文件，:681 改件数。
- m2-seq-table.md:29 不再把端点计作 M2 证据；缺段仍有 @B05/M4。
- m2-report.md:10/:31/:99/:111/:124/:126/:127/:137 与端点删除、在途守卫、章节指针的事实对齐。
- m2-fix-r4.md:42 的 grep 现为“0 命中”，与本轮搜索一致。
- sources/SOURCE_RECORD.json:116 在用途说明中明确端点/消费方随 M4，数据的 bytes/sha256/keys 与实物一致。

## §2 三条原阻断的闭合

### 2.1 M2S2-01：同一视图的重复点击追加——已闭合

位置：WaterfallPage.vue:22—23、:68、:129—138、:154—178；paging.spec.js:7—40。

独立调用链检查结果：

- seekTo 当前只有 loadMore 在 :177 调用，传值为读取当时 this.page+1；模板 :23 是 loadMore 的唯一真实 UI 入口。没有另一处快捷键、外部函数或组件绕过它发起追加。
- :158 在发请求之前同步检查 pendingPage，:159 写在途目标，:173 finally 清；它表达正在执行的请求，不是第二份已提交页码。页码仍只从 wf.page 读取。
- 原 page<=this.page 判断对唯一调用方恒假，删除正确；没有把它换成另一个完成态守卫。末页由 :22 已有模板条件撤下入口。一次响应处理内提交页码后，Vue 的更新微任务先于后续真实点击任务处理；不需要为任意手调组件方法增加新保护。
- 非末页提交后按钮仍在，但下一次真实点击计算新的 page+1，目标是下一页，不是重复已完成页。末页提交后则没有可点入口。本轮没有发现绕过这一入口保证、在末页后重新发起同一页的生产路径。
- applyView :134 仍是原有的一处直接追加/替换，没有 Set 去重、追加后清洗或第二份 items。

本轮经 stdin 独立启动真实临时库/HTTP 服务/Chrome，延迟既有 /page 响应 400ms，使用真实按钮 dblclick。除 45 张原反例，另用 85 张验证“中间页仍可继续、末页停止”，输出：

~~~text
MORE_45_FIRST={"items":45,"unique":45,"page":2,"pageCount":2,"pendingPage":null,"moreBtn":0} REQUESTS=1
POST_COMPLETION_45=not_found REQUESTS=1
MORE_85_FIRST={"items":80,"unique":80,"page":2,"pageCount":3,"pendingPage":null,"moreBtn":1} REQUESTS=1
MORE_85_LAST={"items":85,"unique":85,"page":3,"pageCount":3,"pendingPage":null,"moreBtn":0} REQUESTS=2
POST_COMPLETION_85=not_found REQUESTS=2
~~~

POST_COMPLETION 为通过页面 locator 真实点击、300ms 内找不到按钮；没有为了测试调用产品不存在的公开入口。原 r2 本席的 DOUBLE_MORE=50/unique45/PAGE_REQUESTS=2 与此构成红→绿。另亲读整改既有 m2-fix-r3-red.txt，原断言确为 Expected:45 / Received:50；它不是本轮回退候选跑出的红态。

**边界：这里只闭合“同一视图重复发起/追加”原缺陷，不代表所有视图切换生命周期已成立。后者有独立反例，见 M2S3-01。**

### 2.2 M2S2-02：零生产消费翻译端点——已闭合

位置：routes.js:6—7、:13—18、:42—91；main.js:310；tag-display.spec.js:23—43；SOURCE_RECORD.json:114—128；方案:227/:336/:527/:529。

亲跑 rg -n 'tag-cn' src 只有 routes.js:6 的 M4 归属注释。路由表、tagCNMapping、readFileSync 均无残留；src/web 无该端点调用，没有保住端点而增假消费、skip 或兼容分支。真实 HTTP 探针结果：

~~~text
TAG_ENDPOINT_45=404
TAG_ENDPOINT_85=404
DICT={"bytes":388749,"keys":11790,"sha":"d67f7126b3197c3579c7503ad0899bbd4356283601302957fda1c25bd916a4c7"}
~~~

数据实算与来源登记三字段相同。tag-display.spec.js:23 现在只证明无译文/标签展示位，不能再叫当前中文翻译生产链；当前 seq 表仍为 partial，缺段与端点一起指向 M4，未改成 in。

功能完整判定：**该删除不构成 M2 新缺口。**原件 G-CAND-46/51 要求最终翻译实际可用及真实标签/成功/失败/选文不跳变验收，没有“必须在没有展示消费者的 M2 保留 HTTP 端点”这一要求；方案变更 r2/r3 已将完整消费链归 M4。最高要求 1 允许未交付段有明确归属，不要求本 M 将 partial 清零；第 4 项则要求当前不预置零消费公开面。

M2 剩余数据与旧行为复现证据可运行：亲跑 node D:/tmp/b05-tagrepro.mjs，exit=0，输出包括：

~~~text
A 触发（locale=en）: 不取数：window.__tagsCN=null，setTagText 调用 0 次
B 触发（locale=zh_CN）: fetch 1 次，__tagsCN 键数=11790
C 缓存: 第一次 fetch=true，sessionStorage.__YM_TAGS_CN_CACHE=281345 B，第二次后 fetch 仍=1（读缓存不取数）
D 异常: translateTags 抛出=true（原文 catch 吞掉），__tagsCN={}（无映射 → 元素保持原文，无异常提示注入）
~~~

该脚本使用授权冻结函数与桩，不是当前 UI 四态验收；281345 是脚本打印的缓存字符串 length，不充作文件字节数。其演示标签字符串包含手工键形回退，也不倒写成冻结函数本来已有该回退。这里沿用 r2 对证据效力的限制，没有因端点删除而扩大旧复现的证明范围。

### 2.3 M2S2-03：无依据非法颜色回退/公开中间函数——已闭合

位置：waterfall-model.js:46—62；CardActions.vue:36/:60；unit/waterfall/waterfall-model.test.js:6—10/:23—31。

relativeLuminance 现在为模块私有 function，仅解 #rgb/#rrggbb，正常 sRGB 亮度计算仍是一份。rgb/rgba 字符串解析、通道长度/有限值检查、范围钳制、明示非法输入降级注释及其单测锁均已删除。亮度职责的唯一公开面为 adaptiveForeground（不是说整个模型文件只剩这一个导出）。实际生产调用方仍是 CardActions，使用固定合法 token；没有为删除导出再加中间适配层。

本轮亲 import 模块/实算：

~~~text
MODEL_EXPORTS=["adaptiveForeground","anchorWorkOf","cardInstanceKey","displaySourceRow","pageQuery","sourceIdDisplay","statusBadge","viewQuery"]
FOREGROUND={"light":"#001d35","dark":"#fff"}
~~~

不把约定输入边界之外的任意字符串传入后产生的 JavaScript 数学结果再定义成“回退合同”。E2E 原亮底计算样式断言也亲跑绿。真实图像明暗输入仍按此前登记属 @B06，本轮没有预支其完整验收。

## §3 本轮新引入/新暴露的问题

### M2S3-01 · 阻断：旧分页响应覆盖已经提交的新筛选视图

**位置**：src/web/waterfall/WaterfallPage.vue:161—166（获取后无视图归属失效处理即提交）、:134/:137（追加并写回旧版本）、:180—191/:197—207（筛选重建可在旧分页在途时提交新视图）；ViewFilterControl.vue:12/:19 的真实筛选按钮为触发入口。

**冲突项**：最高要求 1 功能完整。原件 _intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:746 起 G-CAND-122 明文：“用户明确刷新后建立的新快照作为新的G121目标所属版本；等待中的旧快照跳页必须失效或被取消，避免过期异步响应覆盖新视图。”同条还规定主动切换严格/宽松结束旧筛选快照。此链已由当前 M2 的真实按钮、refreshView、seekTo 交付，不是要求提前实现 M3 页码面。

**实测**：先播种45张并打开首屏；点击“加载更多”，让服务端正常生成 version=1 的合法第2页响应，仅延迟将该真实响应送到浏览器；点击当前可见“严格”按钮，等待现有 /refresh 成功提交 version=2；最后放行旧分页响应。没有改产品状态、伪造 JSON、调用未暴露 UI 的组件方法。

第一次观测输出：

~~~text
NEW_VIEW_COMMITTED={"version":2,"viewId":"wf-1-1700000000000","page":1,"items":40,"pendingPage":2,"strict":"strict"}
AFTER_OLD_PAGE_RESPONSE={"version":1,"viewId":"wf-1-1700000000000","page":2,"items":45,"pendingPage":null,"strict":"strict"}
VERSIONS={"initial":1,"refresh":2}
~~~

随后独立重跑并加入断言，命令为仓根 PowerShell 的下列 stdin 脚本；finally 清临时夹具，**exit=1**：

~~~powershell
@'
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from './tests/e2e/fixtures/waterfall-env.js';
const env = await startWaterfallEnv();
let browser;
try {
  await seedWaterfall(env, { count: 45 });
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  await page.goto(env.baseUrl);
  await page.waitForFunction(() =>
    document.querySelector('.waterfall-page')?.__vue__?.items.length === 40);
  let release, ready;
  const held = new Promise(resolve => { release = resolve; });
  const received = new Promise(resolve => { ready = resolve; });
  await page.route('**/api/waterfall/page?*', async route => {
    const response = await route.fetch();
    ready();
    await held;
    await route.fulfill({ response });
  });
  await page.getByTestId('waterfall-load-more').click();
  await received;
  const refreshResponse = page.waitForResponse(r =>
    r.url().endsWith('/api/waterfall/refresh'));
  await page.getByTestId('filter-strict').click();
  const fresh = await (await refreshResponse).json();
  await page.waitForFunction(version =>
    document.querySelector('.waterfall-page').__vue__.wf.version === version,
    fresh.version);
  console.log('REFRESH_COMMITTED_VERSION=' + fresh.version);
  release();
  await page.waitForFunction(() =>
    document.querySelector('.waterfall-page').__vue__.pendingPage === null);
  const actual = await page.evaluate(() => {
    const vm = document.querySelector('.waterfall-page').__vue__;
    return { version: vm.wf.version, page: vm.page, items: vm.items.length };
  });
  console.log('AFTER_OLD_RESPONSE=' + JSON.stringify(actual));
  assert.equal(actual.version, fresh.version, '旧分页响应不得覆盖新筛选视图');
} finally {
  if (browser) await browser.close();
  await env.close();
}
'@ | node --input-type=module
~~~

实际输出摘录：

~~~text
REFRESH_COMMITTED_VERSION=2
AFTER_OLD_RESPONSE={"version":1,"page":2,"items":45}
AssertionError [ERR_ASSERTION]: 旧分页响应不得覆盖新筛选视图

1 !== 2

  actual: 1,
  expected: 2,
  operator: 'strictEqual',
EXIT=1
~~~

**为什么阻断**：已经成功切换的当前页/版本被过期操作恢复，明确违反原件；pendingPage 只阻止并发分页发起，没有使跨视图的旧操作失效。服务端 snapshot.seek 的版本校验发生在响应生成时，不能保证响应延迟送达时前端仍处于原视图；这不是上层已经保证的不变量，补齐它不会违反第 4 项。

这是本轮 I3 反证新暴露的现有消费链问题，**不宣称由 r4 删除死分支引入，也不把它重复计作同页双击缺陷未修**。现有35条 E2E把分页/刷新分别串行检查，没有覆盖这个真实交错，故全绿不反证本问题。

**最小修法边界**：在既有 seekTo/refreshView 的请求归属与提交职责内，使旧筛选/旧版本的在途分页失效或取消；提交前使用实际请求归属与当前视图关系，拒绝把旧成功结果或旧错误反馈写入新视图。复用已有 viewId/version/筛选事实，不另造一份分页列表、完成页缓存、后置去重或补丁层。保留同视图重复点击、失败重试与正常加载下一页能力，并在当前分页测试族覆盖上述真实 UI 交错。本席不代写产品或测试。

### M2S3-02 · 非阻断：方案表头“34件测试＋夹具”的计数名词不准确

本轮亲数 construction-plan.md:681 后的表：T/U=13、T/I=9、T/E=12，即常规测试34；另 T/E后发1、fixture3、既有增量1，**全表39行**。:697/:718 两行已真实登记且各只有一行，没有漏文件或第二份清单。

因此不采信“34是全表含夹具件数”这一字面说法；它实际上延续原表只数三段常规测试的口径。此点与方案一审 PC4R2-01 的观察一致，但数量是本席独立统计。所有相关交付件均有位置，未导致义务/实现误判，不作为第二个阻断；后续可将表头明确为“常规测试34，其他行另列”，不需改规则、结构或再造登记表。

### 3.3 五项是否同时成立

| 最高要求 | 本轮结论及依据 |
|---|---|
| 1 功能完整 | **不成立**。三条原缺陷直接修复成立、端点缺段有M4归属；但真实旧分页响应能回滚新筛选版本，M2S3-01。 |
| 2 模块化 | **成立（增量面）**。依赖仍为 web→API→routes→既有域；亮度纯函数可脱离UI测试。paging.spec.js为同层四例分组，复用原 fixture，无新产品层；代码扩展名 CODE_COUNT=0。 |
| 3 禁止补丁套补丁 | **成立（增量面）**。在途守卫落既有seekTo；端点直接删；亮度算法仍一份，无覆写/旁路、追加后清洗或第二实现。 |
| 4 不给不存在的东西加判定 | **成立（本轮整改面）**。死完成态分支、零消费端点、非法输入合同均删除；保留在途守卫有真实双击消费，不与末页入口条件重复。 |
| 5 修改空间/单一事实 | **成立（本轮静态表示）**。pendingPage与已提交wf.page语义不同，items仍一份；两测试文件回填方案原表，记录更正落回原处。M2S3-01是缺少真实异步归属处理，不另虚计第二份状态。 |

## §4 矩阵 I1—I4

| 项 | 判定 | 本席证据与边界 |
|---|---|---|
| I1 改动完备性 | **成立（src/tests差异集）** | 从上一轮本席日志恢复完整397文件清单并复算r2指纹，当前实际差异严格为§1九件，无额外产品/测试文件。逐件阅读改动职责与直接调用方；本轮开审/收尾另比较398件，不能用一审r6“无暗改”的自述替代。记录层按用户列出的落点逐处实核，未把相对HEAD累计状态当整改差异。 |
| I2 红→绿 | **原三条成立** | 本席r2亲跑的双击50/2请求→当前45/1请求；paging.spec.js:32/:33/:39/:40四断言本轮亲跑绿；端点200→404；导出清单删除relativeLuminance，合法明暗实值不变。既有整改红态只作对照，没有改当前候选重造红。新增交错断言本轮亲跑红，列M2S3-01。 |
| I3 消费端反证 | **不成立** | pendingPage的双击、清理后下一页与末页行为成立；adaptiveForeground真实CardActions/单测绿；端点删除后web无调用。**同一页面的筛选重建消费链却允许旧分页回滚新视图**，独立断言actual1/expected2。不是因没有测试就推断失败，而是已实跑失败。 |
| I4 增量资格 | **按当前派单成立** | 基线明确为本席r2 FAIL/3，非作者或一审的自述。新增同层测试/接口收缩已全量列入差异；依当前“本轮增量、不重判25表”的明确范围执行，不以一般I4规则自行扩大本轮。后续全量仍必需。 |

对一审结论的关系：独立采信 r5 指出的已完成守卫恒假、r6 的删除与正常点击绿态；R6-01/R6-02 指出的记录残留当前也已更正。**不从这些正常串行用例推导完整消费端不破**，I3的新交错实测推翻当前“五项同时成立”的结论。

## §5 gate 亲跑原文

以下为本轮亲跑，不引用主控/整改方的通过数字替代。本轮未重建 dist；现有浏览器资产mtime为03:14:29，晚于r4的Vue改动，独立浏览器探针也实际观察到当前pendingPage守卫行为；没有为跑测试修改配置或源码。

~~~text
$ node --test
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18341.1513
EXIT=0

$ node node_modules\@playwright\test\cli.js test tests/e2e/waterfall --output=D:/tmp/b05-sr3-pw
  ok  3 [chromium] › tests\e2e\waterfall\paging.spec.js:7:1 › 118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料） (6.2s)
  ok 19 [chromium] › tests\e2e\waterfall\paging.spec.js:46:1 › 121 跳页失败保留旧页并给出原因（与刷新失败同一提示位） (2.0s)
  ok 24 [chromium] › tests\e2e\waterfall\paging.spec.js:69:1 › 664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0 (2.1s)
  ok 29 [chromium] › tests\e2e\waterfall\paging.spec.js:97:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0） (706ms)
  35 passed (4.2m)
EXIT=0

$ node tools/verify-batch-plan.mjs
PASS V1–V7
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=863

$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
src/server/pinyin-table.json 266981
src/server/tag-cn.json 388749
ALL_COUNT=2
CODE_COUNT=0

$ node D:/tmp/b05-fp.cjs
FILE=398 BYTES=26348
SHA=53d0105a98e6e9e47b98984539a4958995fe0db6b417036154112312d01e9615
~~~

CODE_COUNT 按钩子 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html 统计；两个 JSON 是原登记数据，未借生成代码绕过限制。main.js为19923 B，本轮只核现有事实，没有替审查任务顺手拆它。

E2E环境记录：仅给命令子进程补 C:\Program Files\nodejs 到 PATH、清除代理变量并设置 localhost/127.0.0.1 的 NO_PROXY。全部35条ok后，Playwright再次停在Windows WebServer收尾；停止本次日志明确标识的自启动WebServer进程30144后，CLI自行输出上述35 passed及exit0。没有跳断言、改配置或停止仍在执行的测试。4.2m包含收尾等待；没有用“已打印35条ok”冒充命令退出。standalone新交错探针的exit1是§3的行为反例，裸node测试的fail仍为0。

## §6 自检

- 基线是同一审核会话的 r2 FAIL/3；三条逐项覆盖，当前直接修复均闭合。只报告一项新暴露阻断，不把已修双击问题重复计数，不以partial未清零另加阻断。
- 无重判25条全量、无G行终态回填；无git commit/checkout/stash；未改产品/测试/方案/账目/既有报告/冻结原件或20KB阈值。人工持久写入仅本报告。
- 探针经stdin运行，临时数据库/浏览器资源在finally关闭清理；Playwright输出按用户指定落D:/tmp/b05-sr3-pw。fixtures/proof.js仍会按其既定逻辑写artifacts/B03/screenshots，此为指定gate固有产物，未手改其写出路径或测试机制；不宣称这些截图字节完全不变。
- gate均亲跑；四校验器末行PASS、代码体积0、裸测0fail、waterfall35通过；独立新反例真实失败，不用绿gate覆盖它。
- 收尾指纹与开审完全相同；逐文件SHA/大小/mtime比较亲跑结果 checked=398、changes=[]、failures=[]，总文件数仍398。四支校验器另独立取末行并核退出码，均为0。方案收尾146916 B／SHA=d18458e1cfb18269d0529f55fdf79ac4d93036cac8293a447c7ac8e7a9b8ab16；来源登记10805 B／SHA=e3689eec99ba72d9a9b5f08613341a2418ec1d1c0e8f135db22fe7777a715e57，均保留当前被审事实。
- **本轮FAIL/1，M2尚未达成五项同时成立。未来即使增量二审PASS，也不等于M2收口；按AGENTS.md §5及本次指令，之后仍须补一次全量二审，全量PASS才算收口。**
