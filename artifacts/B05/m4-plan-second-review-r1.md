M4_PLAN_SECOND_REVIEW: FAIL/4

# B05 M4 方案二审 r1（全量首轮，只判不写产品）

唯一候选：`artifacts/B05/m4-plan.md`，v2，46208 B／373 行，SHA-256 `65b4cc3fcc26187864bf56e17a282f501c3fccfaf40f38bf9ae64c66841ffb73`。审核判据回 `D:/tmp/b05-m4-obligations.md` 的全部 19 seq、`02_现行规则原件_已修正/GM_F05.json`／`GM_F07.json`、M2 移交表和后发 D019，不以一审结论或候选自述替代核对。

结论：19 条均有编号、文件落点和验收锚，无漏 seq；但存在 **4 个阻断**：S-01 标签外链使用了含义不符的来源字段；S-02 列数设置缺少更新当前布局的跨组件契约；S-03 预览导航遗漏原件的状态守卫及键盘防抖；S-04 角度归零没有可调用的状态写接口。S-01 属 M2 移交的附加义务，S-02／03／04 分别落在 697／698／701。其余表述矛盾及施工细节单列观察，不另计阻断。

## §1 19 条义务逐条结论

以下「通过」只判方案所交付的义务段与可施工契约；`@B06` 未交付段按归属登记，不据此宣称整行功能已实现。表中方案行号均指本次指纹对应的 v2。

| seq／原件编号 | 结论 | 文件落点、验收断言与一句依据 |
|---|---|---|
| 663／GM-194 | 观察 | `WaterfallPage.vue` 既有恢复链；方案 `:232/:246/:296` 明接 M1 欠账，验收锚为 `waterfall.spec.js::663 F5 位置恢复`，归属成立；但「与 651 锚点一致」尚不能独立证明「旧版真实 F5 行为」，见 O-S1。 |
| 690／GM-035 | 通过 | 方案 `:103/:104/:214/:247`：`WaterfallCard→WaterfallMasonry→WaterfallPage→PreviewDialog` 的打开事件完整，断言站内对话框出现、无 `window.open`、hash 不变。 |
| 691／GM-036 | 观察 | `preview/hd.js`、`PreviewImage.vue`；方案 `:96/:162/:180/:248` 有二进制取图、成功替换及失败提示断言；远端成功替换和错误原因的实际取得方式须按 O-12／O-r2-4 验证，低清封面段在 `:293` 指向 `@B06`。 |
| 692／GM-037 | 通过 | `preview-model.js#buildSequence/stepOf` 与 `PreviewDialog`；方案 `:67/:198/:200/:249` 明确消费筛后排序后的 `items`，逐页卡导航且首尾停住，不另排卡片。 |
| 693／GM-038 | 观察 | `preview/cache.js`；方案 `:40/:187/:190/:250` 有条数／字节双限、LRU 和不落库断言，职责成立；工厂构造点与实例生命周期仍须明确，沿袭 O-6。 |
| 694／GM-039 | 观察 | `preview/cache.js#prefetch` 与预取端点；方案 `:139/:189/:251` 要求打开／切换时预取下一张、切过去不上游重复取图；独立 POST 的选择理由未登记，沿袭 O-2。 |
| 695／GM-067 | 观察 | `preview/hd.js#isAnimatable`；方案 `:181/:252/:266` 覆盖 ugoira、动态 GIF／WebP 排除和静态 WebP 放行，列表／封面段 `:294` 归 `@B06`；本地类型嗅探和 415 原因读取沿袭 O-17／O-r2-4。 |
| 696／GM-114 | 通过 | `waterfall/repository.js#revealTarget`、`reveal.js`；方案 `:97/:98/:253` 保持页级定位回归，现有 `repository.js:100`、`routes.js:87` 按 workId＋pageKey 定位，不退到其他页。 |
| 697／GM-116 | **阻断 S-02** | `SettingsDialog.vue`、`prefs.js` 虽有落点（方案 `:100/:110/:254`），但新增设置到存活 `WaterfallPage.columns` 的通知／读取契约缺失；仅增加可保存的值不能实现「改后布局列数随之变化」。 |
| 698／GM-117 | **阻断 S-03** | `preview-model.js#keyIntent`、`PreviewDialog`；方案 `:201/:233/:255` 的完整键鼠清单没有冻结原件 `:9524` 的放大态导航守卫，也没有 `:9540` 的键盘 500 ms 前导防抖，未给未交付归属。 |
| 699／GM-125 | 通过 | `PreviewToolbar`、`downloadRequest`、page 下载接缝；方案 `:206/:218/:235/:256` 有当前卡片载荷和不前进／不关闭断言，执行段 `:291` 明归 `@B06`；回执措辞冲突保留 O-r2-3。 |
| 700／GM-127 | 观察 | `WaterfallPage#closePreview` 与 `PreviewDialog`；方案 `:106/:232/:257` 不新增滚动调用、实际比较开关前后的 `scrollY`，未强制定位最后一张；VDialog 自身锁滚动影响由 O-18 的实测核实。 |
| 701／GM-140 | **阻断 S-04** | `PreviewImage`、`preview-model.js`；方案 `:234/:258/:341` 要求退出放大角度归零，但 `:46/:107` 固定角度唯一持有者并仅扩纯函数，现有公开面只有 `rotationOf/rotate90`，无归零写入口。 |
| 702／GM-162 | 观察 | `repository.js#previewFacts`、`reveal.absolutePathOf`、`hd.js`；方案 `:152/:167/:259` 有本地优先和上游 0 次的断言，复用文件匹配而非重造；单页 pageKey 输入约定仍见 O-15。 |
| 703／GM-195 | 通过 | `preview/cache.js`；方案 `:141/:187/:260/:303` 有限容量自动淘汰且无清理 UI／端点，未把长期封面缓存混入临时缓存。 |
| 704／GM-203 | 观察 | `preview/cache.js#get`；方案 `:188/:261` 有已取得内容复用断言，正式下载消费者 `:289` 归 `@B06`；共享的具体实例装配沿袭 O-6，本轮不要求预置 B06 路由。 |
| 705／GM-204 | 观察 | `preview/cache.js#inflight/get`；方案 `:41/:188/:262` 有并发两次上游一次的断言，正式下载消费者 `:289` 归 `@B06`；与 704 同一个实例装配观察 O-6，不另计问题。 |
| 706／GM-205 | 通过 | `preview/cache.js`；方案 `:192/:263` 明确断开客户端不取消在途获取并最终入缓存；正式下载共享任务保存到 1an 的后半在 `:290` 逐项登记 `@B06`。 |
| 707／GM-225 | 通过 | `WaterfallPage.preview.cards`、`PreviewDialog.index`；方案 `:43/:198/:231/:264` 打开取序列快照，后台变更不改当次顺序，关闭重开取最新序列，失效路径一致。 |

### §1.1 阻断 S-02：列数设置缺少到当前布局的更新契约

**位置**：方案 `:100/:106/:110/:254/:343`；关联原件 `GM_F07.json` 的 GM-116。

现有生产链是 `WaterfallPage.vue:153` 在初始化末尾调用一次 `fetchColumns()`，`:159` 读取偏好并写局部 `columns`，模板 `:22` 把它传给 Masonry。`SettingsDialog.vue:93` 现有保存只处理键位；它由 `TopBar.vue:29` 挂载，只有 `close` 事件。两者不是可直接调用彼此局部方法的父子组件。既有 PUT `/api/ui-prefs/:key`（`task-routes.js:54`）仅保存并返回值，没有向瀑布流通知列数变化。

v2 给 SettingsDialog 增加「写 waterfall_columns」的职责，却未定义保存动作以及成功后由谁通知、谁接收、谁更新当前 `columns`。WaterfallPage 增量行只登记预览接线；`store` 明确零改动；组件事件表也没有列数变更通道。因此，按已列契约保存列数后，当前 Masonry 的 prop 仍是旧值，直到重新初始化页面，`:254` 的即时布局断言没有生产链。这是跨模块接口缺口，不是要求薄规格列出保存按钮的实现代码。

**解除条件**：在既有职责内写明保存成功→更新当前布局的单一接口／事件契约及消费方，登记必要的文件归属；验收必须包含「保持同一瀑布流实例，设置固定列数后立即变列，再选自动立即恢复断点列数，刷新仍保持」。不要求新建设置页或新增第二个列数状态仓库。M2 已通过的单布局选择（`construction-plan.md:599`）不因本项重审。

### §1.2 阻断 S-03：698 的保留清单漏了实际可达的键鼠行为

**位置**：方案 `:45/:201/:219/:233/:255`；原件 GM-117；授权冻结脚本 `:9524`—`:9555`。

冻结原件的 `isTriggerEvent` 在放大态且缩放档不是 FitToPage 时禁止键盘／滚轮翻页（`:9529`）；`onWheel` 和 `onKeyup` 分别使用 `debounce(...,500,true)`（`:9535/:9540`）。这两条在本 M 的四档缩放、放大拖动和导航功能下真实可达，与已取消的收藏、视频或标签导出功能无关。

v2 只给滚轮登记 500 ms，键盘契约只传 `(event,resolvedAction)`，完整不变量和验收行均未给键盘防抖及放大态导航守卫；scaleMode 由 PreviewImage 持有，Dialog 的事件契约也没有声明如何取得守卫所需的当前档位。按清单施工会在查看 Original／FitToWidth／FitToHeight 大图时仍翻页，快速连续键盘事件也与原件不一致。r1 的 O-9 不是本轮的新要求；本轮对 GM-117 全量核对后，确认其中有明确功能段遗漏，升为本项一个阻断，不把未实现功能的守卫一起恢复。

**解除条件**：把有效的导航守卫、所需状态读取契约和键盘 500 ms 前导防抖纳入现有意图分派；补正反例：放大非 FitToPage 时键／轮均不换图，允许导航时第一次立即生效且短窗口重复事件不连跳。不新增按键、不恢复收藏或标签导出。

### §1.3 阻断 S-04：701 的角度归零无公开写入口

**位置**：方案 `:46/:107/:234/:258/:341`；原件 GM-140；冻结脚本 `:9493`—`:9496`；后发 D019 的单一实时角度要求。

v2 明确角度只由 `preview-model.js` 的 `state.angles` 持有，并要求保留 M2 的 `rotationOf/rotate90` 不动；同文件新增清单只有七个纯函数。实读 `preview-model.js:14` 的 state 未导出，`:16` 只读，`:21` 只支持累计 +90°。方案要求退出放大角度归零，却没有任何可执行的归零接口或调用契约。

反例：旋转一次后实时角度为 90；退出放大必须变成 0。当前导出不能令累计角度减回 0；补转到 360 也不是 `rotationOf===0`，且 `downloadRequest` 按实时值附着角度。组件自行改 transform 只会让显示角度与卡片／下载角度分叉；直接写私有 state 则违反接口依赖纪律。

**解除条件**：在现有角度持有者内登记真实消费的归零写接口及退出放大的调用方，保持封面／预览／下载读同一事实；补「旋转→退出放大→两面显示与下载载荷均为 0」断言。不得用第二套组件角度或私有字段访问实现归零。该项是状态接口缺失，不是要求更换 M2 已收口的角度模型。

## §2 F-1／F-2／F-3 闭合独立判定及差异范围

### §2.1 F-1：原三处契约已闭合

| 原阻断点 | 独立核对 | 判定 |
|---|---|---|
| priority.pick 缺有效性谓词 | 方案 `:168` 通过 `sort-key.js:9#displaySourceOf` 调用 `pick('image',isValid)`；该导出已有唯一有效性谓词，facts.versions 的 source／status 可直接消费。没有要求 hd 复制谓词或 P>Y>D。 | 闭合 |
| samePage 键名不符 | 方案 `:155`—`:157` 已返回 `page_key/content_key`；`failure.js:12`／`:58` 恰好消费这两个字段。work_version 与 work_source 可在仓库侧形成该契约，无需 hd 再保留 camelCase 副本。 | 闭合 |
| 未知 outcome 会抛错 | 方案 `:172` 明写调用点 try/catch；`failure.js:45` 实际会产出 http_404，而 `classifyOutcome` 对它抛 unknown_outcome，因此 catch 有真实输入，且不改既有分类器。 | 闭合 |

独立内存探针直接调用上述既有导出，输出：

```text
DISPLAY_SOURCE=P PREDICATE_SUPPLIED=true
SAME_PAGE_FALLBACK=true
OTHER_PAGE_FALLBACK=false
OUTCOME=http_404 TEMPORARY=false
```

接口注入／静态导入措辞、outcome 的唯一生产点继续按 O-r2-1／2 观察。`displaySourceOf` 返回平台名而非版本行，取对应有效行时仍须遵守现有有效行语义；本轮没有发现 v2 强制另写一套谓词。S-04 是另一接口问题，不重开 F-1 的这三处结论。

### §2.2 F-2：有落点、可点击段已补，但 **未闭合（阻断 S-01）**

v2 `:20/:89/:105/:236/:237/:274/:275` 已把 M2 seq 2／5／6 的作品 ID 和标签外链承接到 `external-links.js`＋PreviewToolbar；「文本不可编辑」与「点击外链」已区分，未另造内部搜索。标签函数与动作有实际消费者，原「无落点／只读即不点击」两处表面缺口已消除。

**新发现的实际契约反例**：方案 `:105/:348` 要求用展示来源行 `origin_url` 的 origin 作为 Y/D 标签站点。现有生产者并不保证该字段是展示平台的作品页：

- `platform/adapters/yandere.js:64` 明写 `originUrl: p.source`，注释为「原生 source 原文（含 _pN 页形态，不转写）」；Danbooru 的 `:38` 同样取 p.source。
- `platform/works/backfill.js:117`—`:125` 将该值原样传给准入，`admission.js:46`—`:51` 原样写 work_source.origin_url；它还在 `:73` 用这个回链找 Pixiv 作品，证明跨站回链正是该字段的正常用途。
- `waterfall/repository.js:30` 只是把 origin_url 别名为 originUrl；`external-links.js:13` 直接返回它，未把回链转换为 Y/D 原站作品页。

所以 Y 来源作品的 p.source 若为 `https://www.pixiv.net/artworks/999`，v2 将生成 **`https://www.pixiv.net/post?tags=tag`**，而非 Yande.re 标签页。p.source 为空时，真实已知的 Y/D 站点也被该办法当成无 href。这违反 G-CAND-02 的「相应来源站点」和 M2 移交表 seq 2 的 Y `/post?tags=`／D `/posts?tags=` 义务。作品 ID 复用原导出也不能证明 producer 保证了「原作品详情页」。本项不追溯撤销 M2 的 PASS；阻断的是 M4 新增链接契约把回链当作平台 origin 使用。

**受控复现命令（PowerShell，进程内替换 fetch，无外站访问／无文件写入）**：

```powershell
$OutputEncoding = New-Object System.Text.UTF8Encoding($false)
@'
import { createMoebooruClient } from './src/server/platform/adapters/yandere.js';
import { sourceWorkHref } from './src/web/waterfall/external-links.js';
import * as angles from './src/web/waterfall/preview-model.js';
const previousFetch = globalThis.fetch;
globalThis.fetch = async url => ({
  status:200, url:String(url), headers:new Headers(),
  text:async()=>JSON.stringify([{id:123,source:'https://www.pixiv.net/artworks/999',tags:'tag'}])
});
try {
  const r=await createMoebooruClient({origin:'https://yande.re'}).fetchPosts({tags:'id:123',limit:1});
  const row={source:'Y',sourcePid:r.works[0].sourcePid,status:'available',originUrl:r.works[0].originUrl};
  console.log('MOE_ORIGIN_URL='+row.originUrl);
  console.log('SOURCE_WORK_HREF='+sourceWorkHref({displaySource:'Y',sources:[row]}));
  console.log('V2_TAG_HREF='+new URL('/post?tags='+encodeURIComponent('tag'),new URL(row.originUrl).origin).href);
  console.log('ROTATION_EXPORTS='+Object.keys(angles).join(','));
  const c={workId:99112233,pageKey:'p0'};
  console.log('ANGLE_BEFORE='+angles.rotationOf(c));
  angles.rotate90(c);
  console.log('ANGLE_AFTER_ROTATE='+angles.rotationOf(c));
} finally { globalThis.fetch=previousFetch; }
'@ | node --input-type=module
```

实际输出：

```text
MOE_ORIGIN_URL=https://www.pixiv.net/artworks/999
SOURCE_WORK_HREF=https://www.pixiv.net/artworks/999
V2_TAG_HREF=https://www.pixiv.net/post?tags=tag
ROTATION_EXPORTS=rotate90,rotationOf
ANGLE_BEFORE=0
ANGLE_AFTER_ROTATE=90
```

后面三行同时支持 S-04 的现有导出面核对；本探针没有声称运行尚未施工的 tagHref。

**解除条件**：回到既有来源／链接职责，区分平台站点及原站作品页与内容回链的事实，给出可由生产者保证的链接输入契约；继续让三类外链从唯一构造点产出，不在工具条补拼域名、不改写原生回链语义。验收必须走适配器／入库的真实字段形状，覆盖 Y 和 D 的 p.source 指向 Pixiv、为空两类输入，核对实际外链站点。不能仅用把 originUrl 人工填成 Y/D 作品页的前端 fixture 证明该契约。

### §2.3 F-3：持有者与写点已闭合，回执传递措辞继续观察

方案 `:50/:106/:217/:219` 把 notice 收敛到 PreviewDialog，page 不再持提示副本；`:221`—`:224` 明确子组件 error(reason) 在 dialog 内映射写入、下载提示同样本地写、关闭销毁清空，`:248/:252` 有出现文本及关闭清空的断言。Vue 子→父事件能承载该写点，故原「无写路径」阻断 **闭合**。

O-r2-3 的 page「回执」没有回传契约、O-r2-4 的 HTTP 原因取得方式仍需统一，但候选已经给了 dialog 本地写点，未把两者重复计成 F-3 阻断。不得据此在施工时恢复 page.notice 或第二份提示状态。

### §2.4 v1→v2 差异范围核查

按 r1 所引 v1 文本逐处对照 v2，已核：F-1 的版本行／选源／分类，F-2 的外链职责／函数／点击断言及 P13，F-3 的提示持有者／事件／断言，O-1 的关闭与 F5 场景拆分；O-4 计数修正和 O-16 删除单值 linkHref 与这些修改直接相关。未见不相关产品功能或新的预览端点夹带。

**证据边界**：一审 r2 已声明 v1 字节未提交且副本不可得；本次 `git ls-files -- artifacts/B05/m4-plan.md` 也无输出。因此本节能证实的是引用锚、修订登记与全文语义范围一致，不能给出字节级「差异集仅有声明改动」证明。该限制列 O-S3；不伪称已完成不可执行的精确 diff，也不据此另增功能阻断。S-01～04 来自对 v2 全文及真实上游的独立审核，均非要求扩大本轮作者的历史整改范围。

## §3 最高要求五项逐条表态

| 最高要求 | 二审表态 | 依据 |
|---|---|---|
| 1. 功能完整 | **不满足，阻断 S-01～04** | 19 seq 编号／落点／断言齐全，未交付下载、封面段有 `@B06`，seq 128 有 `@B08`，但 M2 详情外链及 697／698／701 存在上述实际契约或保留段缺口；有一行验收名称不等于该行义务已可实现。 |
| 2. 模块化 | **主体成立，接口闭环尚不完整** | `routes→cache→hd`、组合根装配和纯函数方向成立；复用导出而非私有字段，未要求新增 extends；S-02 缺跨组件更新契约，S-04 缺唯一状态持有者的公开写路径，不能批准消费者靠私有访问补齐。 |
| 3. 禁止补丁套补丁 | **所列实现归属成立** | 文件匹配归 repository、路径归 reveal、分类归 failure、缓存归 cache、链接归 external-links；F-1 修订未建立并行谓词。整改 S-01／04 必须落回既有职责，不能新增旁路 URL／组件角度状态。 |
| 4. 禁止给不存在的东西加判定、校验 | **所列公开面与判定主体成立** | 预取、标签端点、error 事件有本 M 消费方；未知 outcome 的 catch 有真实可达输入；无清理路由和 B06 预置路由。O-S4 的 indexOfCard 缺项回退需在施工时按真实输入收敛，不另造无调用方机制。 |
| 5. 必须留下良好的修改空间 | **单一归属方向成立，S-01／04 的事实关系须补齐后才能五项同时 PASS** | 缓存／TTL、链接、角度各有单点；但 origin_url 回链被当平台 origin，角度归零又无单点写入口，照现契约施工容易迫使消费方派生第二套事实。解除条件已限定回原职责，不要求增加新层。 |

**薄规格纪律**：通过。v2 没有逐文件字节预算表，也没有单独逐测试文件建设清单；§6 的证据锚属于必要逐条验收映射。`:327` 是现状体积风险，非预算，不据此判违规。8 个新文件均有一句职责和消费方；PreviewToolbar 的动作均围绕当前图片详情工具条，不能仅因动作较多就认定跨职责。

**状态持有者登记**：主体齐备，但实际位于候选 **§2（:36）**，§3 是依赖表。entries／inflight／导航快照／索引／scaleOn／scaleMode／angles／标签映射／notice 均有持有者及生命周期；既有 hotkeys、ui_pref 仍沿既有归属。章节号差异是观察，不是遗漏一张状态表。S-04 是登记了持有者却没有归零写接口，不能以登记表存在抵销。

**20 KB**：本审实查 `src/tests` 代码后缀超 20000 B 数为 **0**；仍须在施工出口重跑。WaterfallPage 当前 17265 B 的余量风险保留 O-7，不要求恢复逐文件预算，也不把未生成的代码预判为超限。

## §4 观察项单列

### §4.1 沿袭一审增量 r2 的六项（均不另计阻断）

| 编号 | 本轮复核结论 |
|---|---|
| O-r2-1 outcome 生产点 | 保留。方案 `:172`—`:180` 应明确适配器失败沿用其 outcome，图像 httpGet 结果经 `failure.outcomeFromResponse` 唯一映射，不能自行拼新分类。F-1 的未知值处理本身已闭合。 |
| O-r2-2 注入与静态导入措辞 | 保留。`:168` 直接引用导出的纯函数与 `:357`「hd 只依赖注入面」不一致；选择一种接入表述即可，不能据此要求扩大公共面。 |
| O-r2-3 下载回执归属措辞 | 保留。`:218` 的 page 回执与 `:222` 的 dialog 本地写缺少统一说法；按已声明的本地写点归一即可，当前不判 notice 双持有。 |
| O-r2-4 error(reason) 的产生 | 保留。若仅用 img.onerror，无法读取 415／502 的 JSON 原因；施工必须实现可读取响应状态／正文的通道，并验证文案。候选未限定只能用 img.src，故不把一种可能错误的施工方式提前当已发生缺陷。 |
| O-r2-5 原件行号 | 保留。Y 的 window.open 实在冻结脚本 `:9284`，`:9283` 是 if；D `:9287` 正确。区间引用可消除歧义，S-01 不是由这一行偏移引起。 |
| O-r2-6 修改面声明 | 保留。§11 已登记 O-4／O-16／P13，均与必修段相关；后续交接宜照实列范围，精确 diff 限制另见 O-S3。 |

### §4.2 一审首轮未关闭观察的全量去向

- **已解决／无需继续挂账**：O-1 关闭预览与 F5 分场景表述已修；O-4 重复 domain 行和计数已修；O-16 单值 linkHref 已删。
- **升为阻断且不重复计数**：O-9 的有效导航守卫／键盘防抖归 S-03；O-13 单纯保存按钮细节仍可自行实现，但其跨组件更新缺口归 S-02。
- **保留工程接线观察**：O-5 readBytes 提供方、O-6 hd/cache 单实例构造点、O-8 导出面使用边界。特别是 cache 必须跨请求存活；不因 B06 尚无消费者预置其专用公开路由。
- **保留选择与空间观察**：O-2 POST 预取未标选择、O-3 替代方案未明确、O-7 WaterfallPage 余量、O-10 列数控件与已通过 M2 单布局／非 fit 默认的关系。O-10 不作撤销既有方案的理由。
- **保留展示与取图观察**：O-11 GENERAL G13 旧版移动端标签展示位应有对应断言，不能只用桌面标签可见代替；O-12 远端 HD 成功替换必须单独有成功证据，不能把「降级为无法获取高清」充作完成；O-14 raw 路由、O-15 单页 pageKey 约定、O-17 本地字节类型嗅探。方案的 raw 字节输出与页级语义已给出，施工细节本身不另计阻断。
- **保留验证／措辞观察**：O-18 VDialog 锁滚动、O-19 F5 采样点容差、O-20 translate 读模块状态宜称无副作用查表、O-21 T/E 等证据缩写应落真实目录。此处不新增散文机检工具。

### §4.3 本轮新增观察

| 编号 | 观察与处置 |
|---|---|
| O-S1 F5 的独立比对依据 | 方案 `:232/:246` 的断言以既有 651 页首锚点为参照；GM-194 则要求旧版真实行为。冻结脚本 `:8092` 初始化还存在 virtual 模式写 scrollTop=1 的分支，不能只以没有 scrollRestoration 字样推导等价。应以授权冻结原件的适用模式／真实复现建立对照，补非页首位置的 F5 采样。现阶段保留已通过的 651 路径，不据静态分支臆断旧版所有模式应回顶，亦不新增恢复策略。 |
| O-S2 状态表章号 | 持有者表在 §2，非派单泛称的 §3；报告已按实际表审查。统一引用即可，不改成内容缺陷。 |
| O-S3 无 v1 字节级差集 | 已逐个回核一审引用锚及 v2 全文，未发现不相关功能；但 v1 无可核字节，不能证明未被 r1 引用的段落完全未变。该限制保留为审核证据范围，不把一审「无夹带」自述当作精确 diff。 |
| O-S4 indexOfCard 的缺项回退 | 方案 `:199` 写「不存在时 0」，正常打开路径来自当前卡片和其 items 快照。施工应先沿调用链确认是否存在真实缺项输入；若上层已经保证包含当前卡，删除该回退，避免悄悄打开首张。未证实真实输入前，不另增校验或兼容分支。 |

## §5 候选指纹与收尾自检

| 检查 | 实际结果 |
|---|---|
| 唯一候选路径 | `artifacts/B05/m4-plan.md` |
| 文件字节数／行数 | **46208 B／373 行**，与派单一致 |
| SHA-256 | **65b4cc3fcc26187864bf56e17a282f501c3fccfaf40f38bf9ae64c66841ffb73**，与派单一致 |
| 义务覆盖 | **19/19**：663＋690—707；M2 详情外链、标签展示、B05-R1/R2/R3、D019-1/4 前半与未交付归属另核，无漏号 |
| F-1／F-2／F-3 | F-1 三处闭合；F-2 有实体和点击断言但因 S-01 未闭合；F-3 单持有者及 error 写点闭合 |
| 阻断去重 | **4**：S-01（M2 详情外链），S-02（697），S-03（698），S-04（701）；未把下载执行 `@B06`、seq 128 `@B08` 当本批阻断 |
| 需求包校验 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → exit 0，`PASS_PACKAGE_CHECKS_ONLY`，`zip_compared:true` |
| 四校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`；`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`；`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=929`；均 exit 0 |
| 单文件体积 | `src/tests` 的项目代码后缀 `>20000 B` **COUNT=0** |
| 运行核对 | §2 的既有接口／受控适配器反例在独立 Node 进程运行；没有访问外站、读取生产凭据或写库。施工 `node --test`／e2e 未在本次方案审重跑；结构校验结果不作功能通过证据。 |
| 写入范围 | 本会话只新建本报告；候选、需求原件、冻结源码、账和代码均未修改。收尾期间另出现本会话未写入的 `ledger/legacy-remediation-plan-review-r1.md`（mtime 23:31:19）；排除该新增文件与本报告后，覆盖 src/tests/tools/ledger/sources/_intake/artifacts/B05 的原有 **1067** 文件聚合 SHA-256 仍为 `3a44b83d173a150af8ab53ece2e641393f185b2c0be8e659b5e075686a723bb1`，与审前一致；不把并行新增报告冒充本次改动，也不声称全树没有外部变化。 |

**最终判定：M4_PLAN_SECOND_REVIEW: FAIL/4。** 这是方案二审结论；本报告不构成 M4 施工收口或功能已实现声明。
