M4_BUILD_SECOND_REVIEW_FULL: FAIL/4

# B05 M4 施工终局全量二审 r1

日期：2026-11-17。对象：工作区 `src/`、`tests/`；方案 v3.1；变更单 1；机读义务表 19 行；施工与整改报告；一审 r1 全量及 r2 增量。声明只作定位线索，以下源码、用例、指纹与运行输出均由本轮独立核查。

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**结论：4 个功能阻断，涉及 691／695／698。历史 F-1、F-2 均解除。** `node --test`、单文件 e2e、体积与四校验器全部通过，仍不能覆盖以下已复现反例。699／704／705／706 的正式下载段有 `@B06` 归属，不据此增加阻断。

本轮是 **M4 施工终局闸**：全量 PASS 才可按第一段收口；本轮 FAIL，尚不可收口。整改后须一审增量 PASS → 二审增量 PASS → 二审全量 PASS；不执行 B00—B12 结束后的 G 行终态勾选。

## §1 义务表逐行（19 行＋漏句自查）

位置简写仅用于本报告：`W/`＝`src/web/waterfall/`，`P/`＝`src/server/preview/`，`S/`＝`src/web/shell/`，`WF/`＝`src/server/waterfall/`；`U/`＝`tests/unit/`，`I/`＝`tests/integration/`，`E/`＝`tests/e2e/waterfall/`。均为真实路径，无新接口含义。

证据标记：**N**＝本轮 `node --test` 已执行；**E**＝本轮授权 `preview.spec.js` 已执行；**R**＝已打开相应测试及源码、保留可运行用例锚点，但该浏览器 spec 本轮没有执行；**X**＝§1.3 的无文件写入定向复现。R 不冒充本轮浏览器通过记录。每一行均实读源码与测试后判断。

| seq／原文义务（逐字） | 实现位置（文件:行） | 可运行证据与核读断言 | 判定 |
|---|---|---|---|
| 663／浏览器F5后的瀑布流滚动位置使用旧版真实行为，不擅自规定不同恢复策略。 | `W/WaterfallPage.vue:144` 读取既有锚点，`:166`—`:170` 用既有 `scrollIntoView({block:'center'})`；无新增恢复写者 | N：`I/waterfall/prefs-restart.test.js:92`「651 位置锚点」；R：`E/waterfall.spec.js:315`「663 F5 位置恢复沿用锚点路径（history.scrollRestoration 未被改写）」：滚动→reload→锚点卡入视口，前后均断言 auto；`rg -n 'scrollRestoration\|beforeunload' src` 零命中（实际检索使用正则交替） | **已实现**；沿用 651，不另立策略。本轮未执行 waterfall.spec.js |
| 690／点击瀑布流图片时在软件内部打开图片大图预览。 | `W/WaterfallCard.vue:11` → `WaterfallMasonry.vue:22` → `WaterfallPage.vue:360` → `PreviewDialog.vue:6` | E：`E/preview.spec.js:41`「690 点击封面在软件内部打开大图预览（不离开瀑布流页面）」：URL 不变、canvas 可见、序号 1/N；源码点击链未调用外链动作 | **已实现** |
| 691／点击封面打开大图预览后，可在后台获取高清原图并在获取成功时替换预览。 | `W/PreviewImage.vue:79`—`:96`；`P/hd.js:128`—`:187`；`P/routes.js:31`—`:47` | E：`preview.spec.js:52` 本地原图→blob 图像＋占位消失，`:61` 失败保持占位并提示；N：`I/preview/hd-fetch.test.js:87` 远端真实 loopback 字节通路；X：旧 A 拒绝会污染已成功的 B，销毁后仍建 blob；请求 p1 而缺页会成功返回 p0，见 S-01、S-03 | **部分／阻断**：成功链成立，迟到错误、销毁与缺页失败语义不完整。低清封面本体 `@B06`（方案 `:354`） |
| 692／预览中的上一张/下一张按用户当前瀑布流实际排序和筛选后的卡片顺序导航。 | `WF/view.js:21`—`:39` 先筛排序出 items；`W/WaterfallPage.vue:361`；`preview-model.js:52`；`PreviewDialog.vue:140` | N：`U/waterfall/preview-model.test.js:21` 序列步进、首尾停住；E：`preview.spec.js:69` 1→2→1，首尾不循环。前端不重排服务端 items | **已实现**（导航索引顺序；取图错页另由 691／S-03 判） |
| 693／高清预览缓存使用有限容量的自动淘汰机制，区别于长期封面缓存。 | `P/cache.js:7`—`:25`、`:45`—`:47`：16 条／128 MiB，LRU 双限；无落盘／落表 | N：`I/preview/preview-cache.test.js:102`「693 条目数限额…（LRU，非 FIFO）」先访问 1 再逐出 2；`:120`「693 字节限额…」；`:135` 24h 不续期。与 local_file、封面缓存无写链 | **已实现** |
| 694／查看大图预览时允许预取下一张高清预览图以便快速切换。 | `W/PreviewDialog.vue:103`、`:147`、`:186`—`:195`（末张早退）；`P/cache.js:57` 调同一 get；`P/routes.js:53` | E：`preview.spec.js:96` 预取体为下一张，末张请求数 0；N：`I/preview/preview-cache.test.js:38` 预取后 get 上游 1 次、`:48` 预取失败不缓存且真实取图重试 | **已实现**；没有另一套预取队列 |
| 695／排除动画类图片，包括Pixiv ugoira和动态GIF/WebP；静态WebP仍按普通图片处理。 | `P/hd.js:16`、`:38`、`:77`、`:89`—`:94`、`:140`、`:181`；`P/routes.js:35`；`W/PreviewImage.vue:88`／`PreviewDialog.vue:156` | N：`U/preview/preview-format.test.js:37` 动画族、`:45` 静态放行、`:52` 一个 MIME 错配；`I/preview/hd-fetch.test.js:102`、`:123` 远端／本地排除；X：ANIM WebP 声明为 GIF 时被放行，PNG 仅因 .zip URL 被排除，见 S-02 | **部分／阻断**：按内容的义务未全落实。封面／列表侧 `@B06`（方案 `:355`）；HTTP 415 与提示端到端仍缺用例 |
| 696／图片卡片提供在Windows资源管理器中定位其本地原始文件的操作。 | `W/WaterfallPage.vue:347`；`WF/routes.js:69`—`:77`；`WF/view.js:65`；`WF/repository.js:139`；`WF/reveal.js:13`—`:24` | N：`I/waterfall/routes.test.js:35`「696 资源管理器定位」：404／200、真路径与 explorer 参数；R：`E/waterfall.spec.js:196` 卡片定位直达同一端点 | **已实现（既有）**；「本 M 不涉及／非本 M 主落点」归类仍成立，但不能据此省略回归。此次仓库派生与路径抽取未改变定位语义 |
| 697／保留旧项目现有瀑布流列数/布局控制方式，不新增另一套列数设置。 | `WF/prefs.js:41`—`:44`；`S/SettingsDialog.vue:13`、`:129`、`:144`—`:159`；`S/store.js:299`—`:309`；`W/WaterfallPage.vue:132`、`:179`—`:185` | N：`I/waterfall/prefs-restart.test.js:56`：唯一键，0 自动，正整数固定，-1／2.5／字符串均 400 且旧值不变，重开库恢复；R：`E/waterfall.spec.js:338`：3→5 即时变化、reload 仍 5、自动回 3。信号参数为 revision，无列数值；消费者 GET 重读 | **已实现**；设置草稿是未提交输入，不是第二个持久仓库 |
| 698／保留旧项目现有的大图预览键盘、鼠标快捷操作，不擅自增加新按键。 | `W/preview-model.js:60`—`:74`；`S/hotkeys.js:14`—`:16`、`:141`；`W/PreviewDialog.vue:161`—`:183`、图像与侧边按钮事件 | N：`U/waterfall/preview-model.test.js:29` 守卫、`:37` 固定别名／f/F；E：`preview.spec.js:114` 别名与无动作键、`:138` 连按、`:146` Original 禁键／轮导航、`:282` 两通道独立；X：连续 0／400／600 ms 事件的结果与冻结 debounce 不同，见 S-04 | **部分／阻断**：两门与 500 常量存在，但门的重置语义没有保留原件。没有新增默认收藏／缩放键 |
| 699／大图预览页面点击下载只下载当前所看图片，不自动跳到下一张。 | `W/PreviewToolbar.vue:30`—`:44` 仅 2/3/4；`PreviewDialog.vue:149`—`:152`；`preview-model.js:90`—`:91`；`WaterfallPage.vue:371` 为执行接缝 | E：`preview.spec.js:196` 当前图档位 3、序号不变、dialog 仍开；N：`U/waterfall/preview-model.test.js:72` 当前卡身份与点击角度快照 | **部分（本 M 入口段已实现）**；下载执行／选档／落盘 `@B06`（方案 `:352`），不据此阻断本 M，不宣称已下载 |
| 700／关闭大图预览后，瀑布流保持旧软件现有的返回位置/滚动恢复行为；不新增强制定位最后预览图、强制回顶部等新规则。重构时由 WorkBuddy 根据旧代码核实具体细节并保持一致。 | `W/PreviewDialog.vue:117` 仅 emit；`WaterfallPage.vue:366`—`:367` 仅置 null。既有锚点恢复保持在 init，未移入关闭链 | E：`preview.spec.js:210` 在非页首开关，scrollY 差≤2px；关闭前先断言 >0；源码无 close→定位调用。两句原文均核：保旧恢复、不新设关闭定位 | **已实现** |
| 701／保持旧项目现有大图预览放大缩小交互方式。 | `W/preview-model.js:77`—`:85` 四档；`PreviewDialog.vue:123`—`:148`；`PreviewImage.vue:46`、`:73`、`:81`、`:99`—`:113` | N：`U/waterfall/preview-model.test.js:51` 四档、`:58` 归零后下载角度 0；E：`preview.spec.js:146`、`:171`、`:282` 701-a、`:306` 701-b；独立回原件 `:9391`—`:9405`、`:9475`—`:9478`、`:9493`—`:9497`、`:9573`—`:9578`，详见 §5 | **已实现**；F-1／F-2 解除，不以两处文书遗漏复开同一阻断 |
| 702／高清预览优先使用本地已有的对应完整图片原图。 | `P/hd.js:129`—`:142`；本地路径由 `WF/repository.js:106` 与 `WF/reveal.js:13` 出料，`src/server/http/routes.js:70` 读字节 | N：`I/preview/hd-fetch.test.js:59` 本地命中上游 0 次、`:72` 读盘失败如实失败不换远端；E：`preview.spec.js:52` 真库登记＋临时库内原图解码显示 | **已实现** |
| 703／高清预览缓存按既有容量限制与自动淘汰管理，不提供多余的手动清理入口。 | `P/cache.js:18`、`:63`；`P/routes.js:25`—`:59` 仅 hd／prefetch 两路由；工具条无清理项 | N：`I/preview/preview-cache.test.js:150` 公开面恰 get／prefetch；693 两项淘汰测试；源码搜索无 clear／purge 入口 | **已实现** |
| 704／若后台高清预览已完整取得该图片可作为正式原图的内容，用户点击下载时可复用现有已获取的原始内容。 | `P/cache.js:29`—`:38` 返回同一 result 原始 body；组合根 `src/server/http/routes.js:72` 单实例 | N：`I/preview/preview-cache.test.js:28` second===first，上游 1 次 | **部分（本 M 复用段已实现）**；点击正式下载的消费接线 `@B06`（方案 `:350`，目标 seq 708—739）；当前没有生产下载消费者，不写作整条义务完成 |
| 705／高清预览原图正在获取时，用户点击正式下载可复用同一原图请求，避免重复网络获取。 | `P/cache.js:28`、`:40`—`:53`，键含页身份；普通 get／prefetch 共用 inflight | N：`I/preview/preview-cache.test.js:66` 并发同页上游 1 次且结果同对象、`:86` 不同页分别请求、`:94` 缺省／null 同键 | **部分（本 M 在途共享段已实现）**；正式下载消费 `@B06`（方案 `:350`）。用例 `:94` 没有真的传空串，不借其标题声称测到空串；边界源码确有空串归一 |
| 706／关闭大图预览不会终止已启动的高清缓存获取；已点击正式下载时共享任务完成并保存到1an。 | `P/cache.js:42`—`:53` 无取消链；`W/PreviewDialog.vue:105`—`:107` 只移除监听；`PreviewImage.vue:62` 不 abort 请求 | N：`I/preview/preview-cache.test.js:155` 放弃等待后后台完成、再 get 上游仍 1 次；源码无 abort／cancel。该测试为缓存层放弃等待，不冒充真实 HTTP 断线测试 | **部分（本 M 关闭不终止段已实现）**；保存到 1an `@B06`（方案 `:351`）；前端对象生命周期另见 S-01，不要求中止服务端缓存 |
| 707／大图预览打开时冻结其上/下张导航序列，后台瀑布流新图更新不改变当次预览顺序；下次打开用最新顺序。 | `W/preview-model.js:40`—`:48`；`WaterfallPage.vue:360`—`:367`，cards 只在 open 时赋值，close 后失效 | N：`U/waterfall/preview-model.test.js:79`：快照非同一数组，原数组加项不改本轮长度，重开长度更新，p0／p1 定位不同；源码核实生产组件确实消费快照 | **已实现**；方案所列同名 707 e2e 不存在，保留观察，不凭空补写 PASS |

**漏句自查**：实读 `D:/tmp/b05-m4-obligations.md:3`—`:96` 全文。19 个 seq 段、19 个 `rule:` 行；顺序为 663、690—707，未抽样，未改原表。700 行内两句、706 的分号两段、707 的本轮／下次两段均在上表判；本 M 交付与后续归属分开。原文行号依次为 6／11／16／21／26／31／36／41／46／51／56／61／66／71／76／81／86／91／96。统计 **12 已实现（含 696 既有）、7 部分、0 未实现，覆盖 19／19，漏 0**。7 部分中 691／695／698 有当前阻断；699／704／705／706 为有明确归属的后续下载段，不是本 M 的新增欠账。上述是本轮义务审核，不回填 G 终态。

### §1.2 阻断（只列功能缺漏）

| 编号 | 触发、实际行为与影响 | 直接证据／缺失反证 | 整改边界与验收判据 |
|---|---|---|---|
| **S-01：691 请求生命周期未闭合** | A 请求在途→切 B 并成功显示→A 网络或 blob 读取迟到拒绝，仍向当前 dialog 发失败，B 真图上出现无关失败提示。另在关闭销毁时尚未返回的成功响应，会重新创建无人 revoke 的 blob URL | `W/PreviewImage.vue:86,:92` 只在成功分支比较 card；`:94`—`:95` catch 无身份／生命周期检查；`:62`—`:64` 只释放当前 URL，既不使在途提交失效，也不改变 card。`PreviewDialog.vue:155`—`:158` 无请求身份，收到就写 notice。§1.3 实输出确证；`rg -n 'isDestroyed|beforeDestroy|card !==|catch|createObjectURL|revokeObjectURL' .../PreviewImage.vue` 可见没有销毁后的提交失效面 | 回到既有 Image 请求提交职责，成功和失败均只准当前有效请求提交；关闭后不创建遗留 URL。保留 706 服务端继续获取，不用 abort 缓存或渲染后清洗来掩盖。补“旧失败不改新图提示／关闭后迟到成功不新建 blob”反例 |
| **S-02：695 内容字节不是最终权威** | 有 ANIM 块的 WebP 若 HTTP 声明 image/gif，先进入 GIF 分支而返回 false，动态 WebP 被放行；PNG 字节仅因 URL 后缀 .zip 被判动图，静态图误排除 | `P/hd.js:91` URL／MIME 直接判 zip；`:92` GIF 的 MIME 条件抢在真实 WebP 字节之前；`:181` 传入的是原始上游 MIME，而非 `:177` 得到的 sniffed。§1.3 返回 normal=true、declaredGif=false、PNG .zip=true；`U/preview/preview-format.test.js:52` 只测“GIF 声明 JPEG”这一方向，不能证明所有错配 | 在现有 sniff／isAnimatable 单点按实际内容选格式，再按该格式块结构判动画；移除元数据覆盖已取得内容的分支。静态 WebP／GIF、ZIP、GIF／WebP 相互错标及静态内容错扩展名须有反例；不建第二判定器 |
| **S-03：691 目标页缺失时偷换为 p0** | 已发布卡请求 P 的 p1；单作品重查成功但 pages 只含 p0 时，返回 p0.png，结果 ok=true，随后还会按 p1 键缓存错误图 | `P/hd.js:120`：`res.pages[pageIndexOf(pageKey)] ?? res.pages[0]`；`:121` 令此替身有 URL；`:167`—`:184` 正常成功。`platform/adapters/pixiv.js:61`—`:72` 只映射实际返回数组，不保证其长度等于库内已发布页集合。§1.3 真 loopback 请求输出 `requested:p1,ok:true,hits:[/p0.png]`。现有 `hd-fetch.test.js:158` 只测跨源候选页许可，未测 P pages 缺目标页 | 删除既有 URL 解析中的跨页替身；缺省单页仍可取索引 0，明确 p1 缺页则复用现成“解析为空／候选不可用”路径。不得新增猜页校验或补回退；验收请求 p1 不得请求 p0 URL，更不得返回 p0 成功体 |
| **S-04：698 固定节流代替原件前导防抖** | 持续事件相隔 400ms、200ms 时，现门在累计 600ms 再放行一次；原件每个事件重设静默窗口，该次不放行。持续滚轮／按键会比原件多换图 | `W/PreviewDialog.vue:161`—`:165` 仅放行时更新时间戳；冻结 `:5326`—`:5336` 每事件 clearTimeout／setTimeout，`:9535`—`:9539`、`:9540`—`:9555` 各用一次 debounce(...,500,true)。§1.3 1000／1400／1600 trace 当前 true,false,true，原件 true,false,false。`preview.spec.js:138` 只按两次，不能测出持续输入差异 | 仍在既有两通道门内保留原件“最后一次事件后静默 500ms 才重新武装”的行为，两通道独立；补持续输入反例与静默后恢复断言。不得借此新增按键、改变导航守卫或另造旁路 |

S-01 是一审 O-B 中实际生命周期缺陷的升级；S-02／S-03／S-04 是本轮全量发现。均有当前调用路径、具体输入及可复现结果，不以缺测试本身作阻断。建议的整改均回到既有职责：Image、hd、passGate；无新公开面、无新业务状态副本、无第二权威实现，且不要求父组件读子字段，符合第 2—5 项的整改边界。

### §1.3 无文件写入的定向复现

在仓根用 PowerShell UTF-8 here-string 管道执行 `node --input-type=module`；不生成测试文件、不改 SFC、不构建、不访问生产。SFC 仅在内存剥离 import／export 包装以调用**原有方法体**；替身只在 fetch／URL 等边界。以下脚本可重跑前 3 个阻断；成功输出表示“缺陷复现”，不是产品功能 PASS。

```javascript
import fs from 'node:fs';
import http from 'node:http';
import { isAnimatable, sniffContentType, createHdFetcher } from './src/server/preview/hd.js';
import { hdUrlOf, scaleStyleOf } from './src/web/waterfall/preview-model.js';
const sfc = fs.readFileSync('src/web/waterfall/PreviewImage.vue', 'utf8');
const script = sfc.match(/<script>([\s\S]*?)<\/script>/)[1]
  .replace(/^import .*;\r?\n/gm, '').replace('export default', 'return');
const options = new Function('hdUrlOf', 'scaleStyleOf', script)(hdUrlOf, scaleStyleOf);
const events = [];
function instance(card) {
  const x = { ...options.data(), card, $emit: (...a) => events.push(a) };
  for (const [k, v] of Object.entries(options.methods)) x[k] = v.bind(x);
  return x;
}
const A = { workId: 1 }, B = { workId: 2 };
const native = { fetch, create: URL.createObjectURL, revoke: URL.revokeObjectURL };
let rejectA, generated = 0, revoked = 0;
URL.createObjectURL = () => `blob:audit-${++generated}`;
URL.revokeObjectURL = () => revoked++;
const x = instance(A);
globalThis.fetch = () => new Promise((_, reject) => { rejectA = reject; });
const pending = x.load();
x.card = B;
globalThis.fetch = async () => ({ ok: true, blob: async () => new Blob(['B']) });
await x.load();
rejectA(new Error('old A network failure'));
await pending;
console.log('STALE_REJECT', JSON.stringify({ current: x.card.workId, image: x.objectUrl, events }));
let resolveClosed;
const closed = instance(A);
globalThis.fetch = () => new Promise(resolve => { resolveClosed = resolve; });
const p = closed.load();
closed.release(); // beforeDestroy 中的资源释放；本例没有拖动监听
closed._isDestroyed = true;
resolveClosed({ ok: true, blob: async () => new Blob(['A']) });
await p;
console.log('DESTROY_LATE', JSON.stringify({ objectUrl: closed.objectUrl, generated, revoked }));
globalThis.fetch = native.fetch;
URL.createObjectURL = native.create;
URL.revokeObjectURL = native.revoke;
const webp = Buffer.alloc(26);
webp.write('RIFF', 0); webp.writeUInt32LE(18, 4); webp.write('WEBP', 8);
webp.write('ANIM', 12); webp.writeUInt32LE(6, 16);
const png = Buffer.from('89504e470d0a1a0a', 'hex');
console.log('CONTENT_WEBP', JSON.stringify({ sniffed: sniffContentType(webp),
  normal: isAnimatable({ bytes: webp, contentType: 'image/webp' }),
  declaredGif: isAnimatable({ bytes: webp, contentType: 'image/gif' }) }));
console.log('CONTENT_PNG_ZIP_URL', isAnimatable({ bytes: png, contentType: 'image/png', url: 'https://example.invalid/a.zip' }));
const hits = [];
const server = http.createServer((req, res) => {
  hits.push(req.url); res.writeHead(200, { 'content-type': 'image/png' }); res.end(png);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
try {
  const origin = `http://127.0.0.1:${server.address().port}`;
  const h = createHdFetcher({
    factsOf: () => ({ workId: 3, pageKey: 'p1', relPath: null,
      versions: [{ source: 'P', sourcePid: '3', page_key: 'p1', status: 'ok' }] }),
    priority: { pick: () => 'P' },
    clients: () => ({ origin, fetchIllustPages: async () => ({ ok: true, pages: [{ originUrl: `${origin}/p0.png` }] }) }),
    session: () => ({ cookies: 'offline-test' }), // 本地假值，未发送到外部服务
    readBytes: () => { throw Error('not expected'); },
  });
  const result = await h.fetchPreview({ workId: 3, pageKey: 'p1' });
  console.log('MISSING_P1', JSON.stringify({ requested: 'p1', ok: result.ok, hits }));
} finally { await new Promise(resolve => server.close(resolve)); }
```

本轮实输出：

```text
STALE_REJECT {"current":2,"image":"blob:audit-1","events":[["error","preview_fetch_failed"]]}
DESTROY_LATE {"objectUrl":"blob:audit-2","generated":2,"revoked":0}
CONTENT_WEBP {"sniffed":"image/webp","normal":true,"declaredGif":false}
CONTENT_PNG_ZIP_URL true
MISSING_P1 {"requested":"p1","ok":true,"hits":["/p0.png"]}
```

销毁子例是对真实 load／release 方法的隔离复现，结合 beforeDestroy 及 Vue 实例销毁后 card 不会自动改值的路径作静态判断；未宣称这是新增浏览器用例。服务端获取继续完成本身符合 706，错误在已销毁的显示实例仍提交并新建 URL。

S-04 使用原件函数＋现实现方法，虚拟时间，无等待、无产品改写：

```javascript
import fs from 'node:fs';
const src = fs.readFileSync('src/web/waterfall/PreviewDialog.vue', 'utf8');
const body = src.match(/passGate\(field\) \{([\s\S]*?)\n    \},/)[1];
let t = 1000;
const gate = new Function('GATE_MS', 'Date', 'return function(field){' + body + '}')(500, { now: () => t });
const lines = fs.readFileSync('sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js', 'utf8').split(/\r?\n/);
const timers = new Map(); let sn = 0;
const timeout = (f, delay) => { const id = ++sn; timers.set(id, { at: t + delay, f }); return id; };
const clear = id => timers.delete(id);
const debounce = new Function('setTimeout', 'clearTimeout', lines.slice(5325, 5337).join('\n') + ';return debounce;')(timeout, clear);
let calls = 0;
const old = debounce(() => calls++, 500, true);
const state = { keyGateAt: 0, wheelGateAt: 0 };
for (t of [1000, 1400, 1600]) {
  for (const [id, x] of timers) if (x.at <= t) { timers.delete(id); x.f(); }
  const before = calls; old();
  console.log('GATE_TRACE', JSON.stringify({ time: t, new: gate.call(state, 'keyGateAt'), frozen: calls > before }));
}
console.log('INDEPENDENT_WHEEL', gate.call(state, 'wheelGateAt'));
```

```text
GATE_TRACE {"time":1000,"new":true,"frozen":true}
GATE_TRACE {"time":1400,"new":false,"frozen":false}
GATE_TRACE {"time":1600,"new":true,"frozen":false}
INDEPENDENT_WHEEL true
```

两通道独立成立；“固定间隔”与“静默后重新武装”不等价。一审 r1 §3 把二者判为等价的判断，本轮不予沿用。

## §2 方案 v3.1 与变更单

### 2.1 差异集及现值

实算全文 `63352 B / 443 行 / 458c8c0600f4bb89747c315fad5a2c1a6df79102e40d3bfb23ed8187ccd8da00`，与派单一致；正文去掉 `方案指纹：` 行后为 `63097 B / 442 行 / 8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd`。

| 项 | 方案现值（逐字核） | 与变更单、源码及原件 |
|---|---|---|
| 1／`:47` 缩放态生命周期单元格 | `预览打开期间；切图不改变缩放态（原件 showNextPost 不改 imgScaleState）；退出放大只由 zoom-out 触发，并同时归零角度与位移`（标识符在原文有反引号） | 与变更单 §2 新句逐字相符；Dialog.step 不写缩放态，zoom-out 同点复位，原件 `:9391`—`:9405`／`:9493`—`:9497` 支持 |
| 2／`:205` | `indexOfCard(seq, card) -> number          // 按 cardInstanceKey 定位，返回索引；调用方保证卡在快照内，无缺项回退分支` | 逐字相符；`preview-model.js:46`—`:48` 直接 findIndex；唯一生产调用 `WaterfallPage.vue:361`—`:362` 的卡来自同次 items。**不要求实现补回退** |
| 3／`:238`—`:239` | `// 不持缩放态、不写角度：样式＝scaleStyleOf(mode)＋angle；放大拖动偏移只在本组件，复位点＝zoom-out`；续行 `//（与角度归零同一写点），切图复位可保留但不是唯一点` | 逐字含缩进相符；唯一复位方法及两调用点与原件换元素复位同义 |
| 元数据 | `:1` v3→v3.1；`:3` 新增正文指纹行及随附空行 | 变更单单独登记；不是第四个实质条款 |

本轮用 Node 在内存删除指纹行、标题退版本、去其新增空行，再把三处新句各反向替换 **1 次**。实输出：

```text
FULL 63352 443 458c8c0600f4bb89747c315fad5a2c1a6df79102e40d3bfb23ed8187ccd8da00
BODY 63097 442 8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd
PAIR_COUNT 1
PAIR_COUNT 1
PAIR_COUNT 1
REVERSED 62848 440 b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea
MATCH_V3 true
```

因此差异集确为三处条款＋标题／指纹元数据，无夹带第四处内容；不是只看变更单自述。没有读取禁用 tag／旧工程。

### 2.2 对 19 条 seq 判定的影响

三处变更本身没有推翻其他 18 条 seq 的方案落点或义务边界；第 1／3 处修正 701 的错误方案语义，第 2 处删除无调用场景的缺项回退契约，符合第 4 项。F-1／F-2 当前确实解除。

“不推翻原方案终局 PASS”不能转换为“19 条当前实现全 PASS”。本轮从未改动的 691／695／698 面发现 S-01—S-04，故施工终局仍 FAIL。变更单 §4 关于证据可沿用的表述不能免除本轮全量复核。方案 `:47` 失效路径列、`:251` 未补“位移”属于遗漏描述，不与 `:238`—`:239` 的明确方法契约形成另一实现命令，按用户要求降观察（§6 的 O-1／O-2）。

## §3 gate 独立复跑实输出

### 3.1 Node、体积与四校验器

```text
$ node --test
ℹ tests 1022
ℹ suites 0
ℹ pass 1021
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18452.4693
exit 0

代码体积：src,tests 递归，扩展名 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html
CODE_FILES=422
CODE_COUNT=0
FINAL_CODE_COUNT=0

$ node tools/verify-batch-plan.mjs
PASS V1–V7
exit 0
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
exit 0
$ node tools/verify-batch-table.mjs B05
统计：未实现 42 / 已实现 53 / 待依赖 10 / （待填） 48
PASS BATCH-TABLE B05
exit 0
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=951
exit 0
```

体积命令实用 `Get-ChildItem -LiteralPath src,tests -Recurse -File`，按上述扩展名过滤后统计 `Length -gt 20000`。最大六件为 `tests/e2e/waterfall/waterfall.spec.js 19842`、`src/server/crawl/repository.js 19819`、`tests/integration/waterfall/view.test.js 19732`、`tests/integration/crawl/counters-settlement.test.js 19506`、`W/WaterfallPage.vue 19135`、`src/server/library/renamer.js 19133`。JSON 数据表不在代码扩展名集合，不作 count 超限。

### 3.2 授权单文件 e2e

首跑命令在启动阶段退出，输出 `TypeError: Protocol "socks5h:" not supported. Expected "http:"`，没有完成用例。仅在随后这次 PowerShell 子进程中置空 HTTP_PROXY／HTTPS_PROXY／ALL_PROXY（及同名小写项），未改系统代理配置，再执行：

```text
node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js --output=D:/tmp/b05-m4-second-review-r1-e2e --reporter=line
Running 17 tests using 1 worker
[16/17] ... preview.spec.js:282:1 › 701-a FitToPage 放大态切图不改缩放态：键/轮仍可继续导航
[17/17] ... preview.spec.js:306:1 › 701-b 退出放大归零位移与角度；Original 放大态仍禁止换图
17 passed (24.2s)
exit 0
```

**没有跑全量 e2e**；不声称当前为 326 或 328 passed。测试使用现有 `dist/web/index.html` 引用的 `index-DP19slvZ.js`／`index-DnYWUz8O.css`（与整改报告产物标识相同）；本轮未构建。browser 证据的边界是这份既有构建产物，源码还另外独立核读并作 §1.3 定向复现。

### 3.3 施工报告引用的 6 条用例回读

| 报告中的用例引用 | 实文件行号（均已打开） | 与实际断言 |
|---|---|---|
| 690 点击封面在软件内部打开大图预览（不离开瀑布流页面） | `tests/e2e/waterfall/preview.spec.js:41` | URL 不变、canvas 可见、1/N；没有单独 spy window.open，见 O-C |
| 691 后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先） | 同文件 `:52` | 图像可见、src 为 blob、占位 0；未覆盖请求竞态 |
| 694 打开预览即预取下一张（末张不预取） | 同文件 `:96` | 下一张请求体、末张无预取；共享字节由 Node 集成证 |
| 698 固定别名 a/A/d/D 与可改键并存；未登记键不动作 | 同文件 `:114` | d→2、a→1、f/F/q 不动、Esc 关闭；没有在此例修改绑定 |
| 699 下载只作用于当前所看图片：不前进、不关闭、如实回执 | 同文件 `:196` | 档位 3 回执、序号不变、dialog 未关闭；不证下载落盘 |
| 700 关闭后回到原浏览位置（不强制回顶、不强制定位最后预览图） | 同文件 `:210` | 非页首、关闭后 scrollY 差≤2px |

以上 6 条本轮均在 17 passed 内。命令全绿只证其覆盖到的断言，不覆盖 S-01—S-04。

## §4 结构五条

### 4.1 依赖接口

`src/server/http/routes.js:55`—`:72` 组合根构造一次 waterfall 域、reveal、HD、cache；域公开 repository.previewFacts 注入 HD，cache.fetchPreview 注入，路由消费 get／prefetch。`P/hd.js:8`—`:10` 只消费既有导出 `classifyOutcome/outcomeFromResponse/previewFallbackPermitted`、`displaySourceOf`、`httpGet`；`WF/domain.js:6`—`:10` 只装配导出工厂。这里的叶文件导出正是方案登记的契约面，没有读取对方私有对象或另造仓库。

前端 `PreviewDialog.vue:46`—`:50`、`PreviewImage.vue:31`、`PreviewToolbar.vue:65`—`:67` 只消费组件默认导出与函数导出。复位通过 `PreviewImage.methods.resetOffset()`（`:73`）这个公开方法，父侧唯一调用 `PreviewDialog.vue:130`，没有 `$refs.image.offsetX/offsetY/drag` 的外部读写。两处调用 resetOffset 不等于两份实现。**接口依赖项通过**。

### 4.2 单一职责

| 新文件 | 一句话职责／核读结果 |
|---|---|
| `WF/domain.js` | 装配共享瀑布流读域。 |
| `P/hd.js` | 根据页事实解析候选并取得可预览原图。内容识别为取图准入的内部步骤；S-02／S-03 须在此根治。 |
| `P/cache.js` | 管理高清结果的容量、有效期与在途共享。 |
| `P/routes.js` | 把预览 HTTP 请求转换为缓存调用及响应。 |
| `W/PreviewDialog.vue` | 持有一次预览会话并分派交互意图。索引、缩放、提示均为该会话职责。 |
| `W/PreviewImage.vue` | 管理一个预览图像的加载、显示及拖动资源。生命周期缺口 S-01 不应转移到父组件补偿。 |
| `W/PreviewToolbar.vue` | 渲染并发出预览工具条操作。URL 拼接仍在 external-links。 |
| `W/tag-cn.js` | 预热标签译名表并提供查表。 |

`WaterfallPage.vue` 当前 **19135 B**，新增为 `:51`—`:59` 宿主接线、`:130`—`:135` 列数订阅、`:179`—`:187` 重读、`:358`—`:371` 预览开合及下载接缝；没有把 HD、缓存、缩放、位移实现再塞入页面。职责仍为浏览文档编排，余量薄列 O-J，不凭体积接近阈值新增阻断。**单一职责项通过**。

### 4.3 extends

`rg -n '\bextends\b' src tests` 实得两处：

- `src/server/library/renamer.js:37`：`UndoFailure extends Error`，既有 B03 代码。
- `tests/unit/web/exit-flow.test.js:51`：`CountingSource extends FakeEventSource`，既有测试假类。

两文件 `git diff --numstat -- ...` 无当前差异；M4 文件全集没有新增 extends。**本 M 新增 0**；不据此宣布全仓存量整改完成。

### 4.4 状态纪律（方案实际登记面为 §2，§3 是依赖表）

| 持有者／行 | 可变事实、读写方 | 方案登记及判定 |
|---|---|---|
| `P/cache.js:14`—`:16` 工厂闭包 | entries、inflight、totalBytes；仅 get／evict／prefetch 管理，路由经公开面调用 | 方案 `:42`—`:44` 登记同一 cache 实例；totalBytes 是此容量账的内部计数。已登记 |
| `W/preview-model.js:16` 模块 observable | angles；`:26` rotate90、`:34` resetAngle 写；封面／预览／downloadRequest 消费 | 方案 `:48`，既有 M2 持有者，本 M 增唯一归零写接口。已登记 |
| `W/tag-cn.js:8` 模块 observable | map；ensureTags `:20` 一次预热写，translate `:11` 读 | 方案 `:49`；实际没有 ready 字段，比登记少一字段，没有未登记状态。已登记 |
| `S/store.js:76,:299` | columnsRevision 与订阅者 Set；bump／onColumnsChanged 管理，WaterfallPage 唯一生产订阅 | 方案 `:52`／`:55`，store 为既有豁免持有者；Set 为同一通知机制内部资源，无列数副本。已登记 |
| `WF/routes.js:24` 装配闭包 | tagCn 只读数据；构造时解析一次，handler 只返回 | 方案 `:50`，没有后续写者；不是新增可变全局 |
| `W/WaterfallPage.vue:90` | preview.cards／start，open `:362` 写、close `:367` 失效 | 方案 `:45`，组件实例态已明列 |
| `W/PreviewDialog.vue:64`—`:70` | index／scaleOn／scaleMode／notice／toolbarVisible／两通道门值 | 方案 `:46`／`:47`／`:53`；门值、可见性为实例瞬态，方案 `:55` 明确不要求逐字段入模块登记表。S-04 是行为差异，不是凭空漏登记 |
| `W/PreviewImage.vue:43` | objectUrl／offsetX／offsetY／drag，load／resetOffset／拖动回调管理 | 方案 `:55`、`:238`—`:239` 的组件局部瞬态；S-01 是资源生命周期错误，不是新增模块持有者 |
| `S/SettingsDialog.vue:93`—`:97`、`W/PreviewToolbar.vue:81` | 设置草稿／保存回执、下载菜单开合 | 组件瞬态；不持第二份生效列数／角度事实 |

`hd.js` 的 candidates／seen／failure 是每次请求的局部变量，不是跨请求持久闭包；MODES／MODE_LABEL／SCALE_STYLE／SCOPES 无生产写者，不当作可变业务仓库。测试中的 env／ids、可控时钟与计数桩均限测试进程，beforeAll／afterAll 管理，不是产品应用态。**本 M 产品新增未登记模块持有者 0 项**；但状态登记不能掩盖 S-01 的失效路径错误。

### 4.5 单一权威实现

高清字节获取只在 `P/hd.js` 经 `platform/http-get.js:33,:61`，组合根注入本地读盘 `http/routes.js:70`；前端 hdUrlOf 仅构造本地端点地址，不另建远端取图器。列数仅 prefs 白名单／校验→既有 ui_pref→页面重读，store 信号无列数值。角度归零仅 `preview-model.resetAngle:34`，唯一生产调用 `Dialog:129`；位移归零仅 `Image.resetOffset:74`—`:75`，调用为 load `:81` 与 zoom-out `Dialog:130`；拖动写位移不属于归零实现。

**不存在第二套 HD／列数／角度／位移复位权威**。但 `hd.js:120` 的跨页替身 S-03 直接违反“无错误回退”；不能因其只在一个文件就判第 3／4 项全部满足。外链仍只有 external-links 三构造点、站点事实由 `domain.js:24` 注入，未发现第二套站点表。

## §5 F-1／F-2 专项复核

### 5.1 F-1：解除

独立读冻结 `:9391`—`:9405`：showNextPost 改索引、loading、详情与预取，不写 imgScaleState／scaleOn。冻结 `:9475`—`:9478` 旋转写 FitToPage＋90°；`:9493`—`:9497` zoomOut 只清 scaleOn、归零角度并解绑拖动，不重置档位。新 `Dialog.step:140`—`:148` 只改 index／notice／预取，**没有 scaleOn 或 scaleMode 写入**；全局搜索写点为初始化、zoom、zoom-out、rotate。

`preview-model.canNavigate:72`—`:74` 仍为 `!(zoomed && mode !== 'FitToPage')`。FitToPage 放大态切图后条件继续为 true；Original 放大态键／轮仍为 false。没有第三态、强制退出放大、临时跳过守卫或后置修补。

`preview.spec.js:282` 701-a 本轮通过。旧实现若加回 `step()` 的 `scaleMode='Original'`，`:296` FitToPage 按钮 active 断言必红（active 来自 `PreviewToolbar.vue:22` 的 mode===currentMode）；即便略过该断言，`:300`—`:301` 第二次滚轮会被守卫拦住，期望 3/N 而实际仍 2/N。`:297` 还会阻止以“切图退出放大”来伪修。**这是静态回退论证，本轮未改产品文件做 mutation**。

### 5.2 F-2：解除

独立读冻结 `:9573`—`:9578`：非 scaleOn 用 img_detail_sample，scaleOn 用 img_detail_scale，退出切换元素；配合 `:9493`—`:9497`，拖动位移随放大元素消失。当前 `Dialog:127`—`:131` 在同一 zoom-out 分支写 `scaleOn=false`、调用 resetAngle 和 `this.$refs.image.resetOffset()`。`Image:73`—`:76` 是唯一位移归零方法；`imageStyle:46`—`:51` 没有非放大态强制 0 的渲染补偿。父组件不直接写 offset 字段。

`preview.spec.js:306` 701-b 本轮通过：`:326` 先证 translate(80px,60px)，`:329` 证 90°，`:334`—`:335` 退出后同时 0°／0px，`:338`—`:341` 回归 Original 禁换图。若仅删 `Dialog:130` 调用，该用例没有切图，load 不再触发，`:335` 将拿到 `rotate(0deg) translate(80px, 60px)` 而必红。若只在渲染侧隐藏位移，仍违反本轮唯一复位方法与真实状态归零的源码检查。四档样式另由单测 `:51` 与 e2e `:171` 逐值核对冻结 `:9467`—`:9472`。

两条历史缺陷确实关闭。S-04 是更下层防抖语义的独立差异，不把 F-1 重新编号或重复计数。

## §6 观察逐项处置

观察不是自动继承 PASS；以下逐条回到当前文件核对。O-B 的真实功能／资源错误已升级 S-01，其余文字、编号、证据描述差异保持观察。

### 6.1 一审 r1 O-A—O-L

| 项 | 本轮判 | 当前依据／影响 |
|---|---|---|
| O-A／707 缺 e2e | **仍挂，可接受** | 方案 `:325` 的 707 浏览器用例不存在；`U/waterfall/preview-model.test.js:79` 和生产快照接线实际存在，足以支撑当前实现判断。不得转抄不存在的 e2e |
| O-B／迟到响应与 blob | **仍挂，升阻断 S-01** | 切卡成功分支检查没有覆盖 catch／销毁；§1.3 已复现，不能继续仅作缺测试观察 |
| O-C／690 无 window.open spy | **仍挂，可接受** | `preview.spec.js:41` 未 spy；原点击链只 emit／赋会话／开 v-dialog，未调用 external-links 的 window.open |
| O-D／695 415 与文案无用例 | **仍挂，可接受（该观察本身）** | `P/routes.js:35` 与 Image:88／Dialog:156 有实实现，但无真实 HTTP 415→文案用例。内容误判另外升 S-02，不把“没测试”重复计成阻断 |
| O-E／HD now 参数 | **仍挂，可接受** | 方案 `:168` 含 now，实现 createHdFetcher 不收；TTL 时钟真实在 cache.js:9，HD 无时间消费者，不要求给不存在用途加参数 |
| O-F／indexOfCard 回退文本 | **已按方案落实** | v3.1 `:205` 与实现 findIndex 相符；不补回退 |
| O-G／P 标签按钮外观 | **仍挂，可接受** | Toolbar:49—:59 仍为 button；external-links.tagHref 对 P 返回 null，Toolbar:109 不打开。与原件 Y/D 分支的实际无动作同向，方案“不渲染可点元素”文字未同步，不新增 P 标签页功能 |
| O-H／0 自动两处映射 | **可接受** | SettingsDialog:134 是草稿回填，Page:183 是渲染输入；ui_pref 仍唯一持久事实，信号不带列数。不为了形式合并造共享状态层 |
| O-I／download 空接缝 | **仍挂，可接受** | Page:371 确为空；Dialog:152 明示未接入，方案 `:350`—`:352` 指向 @B06；不把它计成已落盘，也不为未来消费者新增下载路由 |
| O-J／文件余量 | **可接受** | Page 余 865 B；原一审提的 repository 19819 B 是 `src/server/crawl/repository.js`，非 WF/repository.js。只作后续按功能边界预拆提醒，本轮 count=0 |
| O-K／预取 e2e 只证请求 | **仍挂，可接受** | e2e:96 不证第二次上游；cache 集成:38／:66 在同一 get 路径确证去重，源码连接无旁路 |
| O-L／not_ready 第三提示 | **可接受** | Image 只产生动画排除／失败两类，Dialog 两态映射够用；无 not_ready 生产者，不要求补无用状态 |

### 6.2 一审 r2 的 8 条观察

| 项 | 本轮判 | 依据 |
|---|---|---|
| O-1／`:251` 少写位移 | **仍挂，可接受** | 文字未穷举，`:238`—`:239` 及实际 zoom-out 已明确位移复位；不是另一套产品规则。用户本轮明确措辞降观察，故不因一审建议“全量前收敛”自动升阻断 |
| O-2／`:47` 失效列少写位移 | **仍挂，可接受** | 同行生命周期列已写角度与位移，实际单一方法成立；同 O-1 |
| O-3／707 e2e 名称不存在 | **仍挂，可接受** | 与 r1 O-A 同一项，不重复计算缺陷 |
| O-4／Image props 写 url | **仍挂，可接受** | 方案 `:237` 旧形状；实际 props.card、hdUrlOf 导出唯一地址构造。生产调用方全量同形，无兼容层；文本需按实况同步 |
| O-5／施工报告仍列 v3 指纹 | **可接受** | 报告 `:3` 自述动工基线，§0 已登记 v3.1；§1“当前一致”若无时间限定会误导。审核以本轮 v3.1 实算为准 |
| O-6／326 vs 新增两例 | **仍挂，可接受** | 326 是施工全量历史值；本轮只得 17 passed，不能据加两例推算 328 全绿。不要求越权跑全量 e2e |
| O-7／方案用例名漂移 | **仍挂，可接受** | §3.3 按实际完整用例名及文件行号回读，未拿简称当精确可执行 pattern |
| O-8／701-b 合成 MouseEvent | **可接受** | 实际仍走产品 mousedown／mousemove／mouseup 方法，先证位移再证归零；未直接写组件字段。未证所有拖动中组合操作，不补无义务的组合矩阵 |

### 6.3 一审 r1 承接的方案观察 16 项

| 项 | 本轮判 | 当前落点 |
|---|---|---|
| O-2 POST 预取未标选择 | 可接受 | P/routes.js:50／cache.js:57，传输方法文字问题，无额外队列 |
| O-3 替代方案未逐项明列 | 可接受 | 方案选择 P1—P13 已有理由；不影响当前函数和消费者 |
| O-5 readBytes 提供方 | 已按方案落实 | http/routes.js:70 调 reveal.absolutePathOf，唯一构造点 |
| O-6 HD／cache 构造点 | 已按方案落实 | http/routes.js:64／:72 各一次，测试夹具同型 |
| O-7 WaterfallPage 体积 | 已按方案落实 | 19135 B；职责见 §4.2，余量同 r1 O-J |
| O-11 移动浮动标签位置 | 仍挂／可接受 | Toolbar:182—:193 沿原同类标签构件；未建移动位置开关不扩为另一套设置 |
| O-12 真实来源探测 | 仍挂／可接受 | 已打开 `evidence/hd-url-probe.md`：其自报 D 成功、Y/P 不可达；本轮不访问外站、不使用凭据，不把该历史报告作为本轮三来源实测。本机真实二进制通路由 hd-fetch:87 实跑；P 成功缺页另发现 S-03 |
| O-15 单页 pageKey | 已按方案落实 | P/routes.js:13／:55，WF/repository.js:107，cache.js:28 同一单页身份；单测:94 实际只传缺省／null，空串的断言名偏大保留文书观察 |
| O-18 VDialog 滚动锁 | 已按方案落实 | preview.spec.js:210 本轮通过，未新增关闭定位 |
| O-19／O-S1 F5 采样 | 已按方案落实（本轮只核读浏览器例） | waterfall.spec.js:315 与既有锚点链；该例没有在 reload 前显式断言 scrollY>0，不能沿一审描述补成其断言。700 另例的非页首断言不冒充此例自身证据 |
| O-r2-4 error(reason) 取得 | 已按方案落实／仍缺 415 用例 | Image:85—:95 读 HTTP 状态；生命周期完整性另升 S-01 |
| O-S4 indexOfCard 回退 | 已按方案落实 | v3.1:205 与实现、调用方不变量一致 |
| O-I2-01 dispatch 与门范围 | 已按方案落实（范围） | 只键／轮过门和守卫，侧边按钮直派。门的时间语义单独升 S-04 |
| O-I2-02 siteOriginOf 注入 | 已按方案落实 | domain:24→view:26；集成 external-links:21／:33／:43／:53／:63 均本轮 Node 执行通过 |
| O-I2-03 P 路径引用精度 | 可接受 | external-links.POST_PATH=/artworks/；集成:53 真卡字段消费成立，原件引用精度不作功能阻断 |
| O-I2-04 监听销毁 | 已按方案落实（键／轮） | Dialog:100—:107 装卸监听，当前时间戳无 timer；不因此忽略 Image 在途提交 S-01 |

额外核读的文书限度：`preview-model.js:3`—`:4` 称除 resetAngle 外全纯函数，但 rotate90 本来就写 angles；以实际写接口与登记表为准，注释不增加阻断。`external-links.js:17` 私有 siteOriginOf 当前无调用，不是新增公开面；未因这一个小私有死函数宣称模块职责失控。

## §7 五项逐条表态

1. **功能完整：不成立。** 19 行逐句覆盖、后续段归属明确；701 两条整改通过，但 691 的请求提交与目标页身份、695 的内容权威、698 的原件防抖存在 S-01—S-04。四项定向反例已运行；不能用现有 1021 pass／17 passed 抹掉这些输入。
2. **模块化：接口、职责、组合、持有者登记与体积项成立；生命周期完整性有缺口。** 未发现深读／私写子组件字段；新增 extends 0、未登记产品模块持有者 0、CODE_COUNT=0。S-01 的显示资源失效应在唯一 Image 持有者内部处理，不能以已登记状态为理由继续接受泄漏。
3. **禁止补丁套补丁：单一实现布局成立，整体暂不能 PASS。** 原 F-1 是删错写点，F-2 收在唯一复位方法；没有新增兼容层。S-03 的跨页替身则是有实际错误效果的回退，须从现有解析职责移除，不能在响应后检测、换图或清缓存补救。
4. **禁止给不存在的东西加判定、校验：不成立。** indexOfCard 已正确无兜底，缓存无清理／预置下载接口，not_ready 没有被造出来；但 hd.js:120 无契约依据地把目标缺页补成第一页，违反本项。整改应走已存在的 URL 为空语义，不另加不可达校验／猜页规则。
5. **必须留下良好的修改空间：当前分层与写点集中成立，不能替功能失败作总 PASS。** HD／缓存／偏好／角度／位移各单点；四个阻断都能回原职责作小范围修正，不需要新状态仓库或旁路。O-1／O-2 等重复文书表述待同步，不以措辞强迫改产品结构。

五项必须同时满足。本轮第一、第四项已明确不成立，终局结论 **FAIL/4**。

## §8 指纹实算与收尾自检

| 对象 | 实算字节／行数（有记录者） | SHA-256 |
|---|---|---|
| m4-plan.md 全文 | 63352 B／443 行 | `458c8c0600f4bb89747c315fad5a2c1a6df79102e40d3bfb23ed8187ccd8da00` |
| 去文首指纹行的正文 | 63097 B／442 行 | `8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd` |
| 内存反向还原 v3 | 62848 B／440 行 | `b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea` |
| m4-plan-change-1.md | 8131 B | `72370fa483cf59ee623eb4f25c70783c5561a7ae334e7bae84813383b6e206fd` |
| m4-build-report.md | 24588 B | `14b277d5884a9ef64b2b074e0f66691af049122ed205035abf8343b0e110b809` |
| m4-build-remediation-r1.md | 13581 B | `e456811242c745e0f9251d3855faecf1ea8af25ba0e5d9653b5c7aff3b4bc678` |
| m4-build-first-review-r1.md | 35234 B | `ee8019f5308cc85331b5560f61ad920fea1523c24b932fbe5eb8f327badcca03` |
| m4-build-first-review-r2.md | 22401 B | `d6df4f29aeac2bd2eb83a9edd09a0af83f40e2832a8297d50fa2c0d635119097` |
| D:/tmp/b05-m4-obligations.md | 2921 B | `acf6ddf499fa2fa435888aaa952bed359c57a3dca1b0ad88035b43dba1d73653` |

**产品／测试字节守恒**：读审起点与全部测试／定向复现完成后，分别递归 src／tests 全文件（含未跟踪文件），按绝对路径排序，构造 `相对路径(斜杠规范化) + 空格 + 文件 SHA-256小写`，以 LF 连接、末尾不加 LF，对 UTF-8 manifest 取 SHA-256；没有把 manifest 写盘。两次实输出完全一致：

```text
SRC_TESTS_FILES=441
SRC_TESTS_MANIFEST_BYTES=45773
SRC_TESTS_SHA=854f8b42f1aaccba7235fb811ca1c0de83a6694a4050cd7d1c966c34a124410c
```

自检：

- **未改产品／测试文件**：src／tests 起止全文件内容指纹相同；没有临时回退 F-1／F-2、没有新增测试文件、没有格式化或回滚工作区既有改动。
- 手工写入／唯一审核交付物仅本报告。未改 ledger、方案、变更单、既有报告、义务表、原件、冻结来源；未提交、未连接生产、未读取或使用生产凭据。loopback 用例中的 offline-test 是自造测试字符串。
- 授权 e2e 的既有 `tests/e2e/fixtures/proof.js:24` 会自动写 `artifacts/B03/screenshots/preview/`；Playwright 运行输出目录为 `D:/tmp/b05-m4-second-review-r1-e2e`，测试夹具还使用系统临时真库。这些是实际测试副产物，不声称整个文件系统只有报告发生写入；未手工改这些副产物或既有报告。当前截图目录在 git 中为未跟踪目录。
- 未跑全量 e2e，未构建；本轮仅一个 spec，准确结果 17 passed。四校验器各自 exit 0／末行 PASS，体积 count=0，Node 0 fail；仍按已复现功能缺口判 FAIL。
- 全量范围、19 行原文、后续依赖、F-1／F-2、方案三处差异与所有指定观察均已核；没有以抽样替代逐行，没有进行 G 终态回填。

收尾结论：**M4 施工本轮不可按第一段收口**。先整改 S-01—S-04，再按同任务审核会话续跑一审增量→二审增量→二审全量；全量 PASS 且交付／依赖登记齐全后，M4 施工才可收口。文书观察本身不另占阻断位。

M4_BUILD_SECOND_REVIEW_FULL: FAIL/4
