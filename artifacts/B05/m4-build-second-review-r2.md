M4_BUILD_SECOND_REVIEW_INC: FAIL/2

# B05 M4 施工二审增量 r2

日期：2026-11-17。对象：S-01—S-04 整改、方案 v3.2／变更单 2、三个产品文件及三个测试文件。一审 r3 的结论不作为本轮判据；以下源码、用例、指纹与输出均自行核读或执行。

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**结论：S-02、S-03 解除；S-01、S-04 尚未完整闭合，共 2 个阻断。** r1 的原始探针输入全部转绿，但新增资格判定与门的消费路径仍有可运行反例。它们是原两条阻断的未完成部分，不另计“第五／第六条”。本轮是增量审核；即使增量 PASS，终局仍须二审全量，当前不得据此收口。

## §1 S-01—S-04 逐条

### 1.1 S-01 请求生命周期：部分修复，仍阻断

已成立的部分：

- `src/web/waterfall/PreviewImage.vue:63` 在 beforeDestroy 先置 `dead=true`，再释放 URL、卸拖动监听（`:64`—`:65`）。
- `:70`—`:71` 的 isCurrent 同时用于响应后 `:92`、blob 后 `:98`、catch 内 `:101`；A→B 的旧成功／失败、关闭后的迟到成功／失败均受到限制。
- 没有 abort；`src/server/preview/cache.js` 继续独立完成在途获取。修法没有搬到父组件，没有让父组件读写子字段；既有 `$refs.image.resetOffset()` 不受影响。
- r1 的 STALE_REJECT／DESTROY_LATE 原始输入本轮均转绿，额外的关闭后迟到失败也不发 error，见 §2。

**未闭合点：资格判定仍把“同一张卡”当作“同一次仍有效的请求”。** `isCurrent(card)` 只判断 `!dead && this.card === card`。正常 A→B→A 导航后，旧 A1 请求的 card 又与当前 card 相等，重新获得提交资格；后发 A2 已成功时，旧 A1 的失败仍会写失败提示，旧 A1 的成功仍会覆盖当前 URL 而不 revoke 前一个。

这条路径在现有消费者中可达：`preview-model.js:40`—`:41` 只浅拷贝数组，`PreviewDialog.vue:74`—`:75` 按索引返回同一数组里的卡对象；返回 A 时不是一个新 card 实例。`PreviewImage.vue:55`—`:56` 每次切卡触发 load；服务端同键共享获取不保证两次浏览器 HTTP 交付同成同败，也不消除浏览器重复建 blob 的问题。侧边按钮更没有前导门；即便经键盘相隔超过 500ms 往返，也完全可能发生在一个慢请求结束前。

本轮独立实输出：

```text
ABA_REJECT {"current":1,"image":"blob:audit-1","events":[["error","preview_fetch_failed"]],"generated":1,"revoked":0}
ABA_SUCCESS {"current":1,"image":"blob:audit-2","generated":2,"revoked":0}
ABA_AFTER_CLOSE {"generated":2,"revoked":1}
```

第一行：当前 A2 已成功显示，A1 迟到拒绝仍发 error，父侧 `PreviewDialog.vue:157`—`:160` 会据此写 notice。后两行：A2、A1 各建一个 URL，A1 在 `Image:99` 直接替换 objectUrl；关闭只回收当前那个，仍遗留一个。即使两次响应的图片字节完全相同，错误提示和 URL 资源泄漏仍成立。

新增用例 `tests/e2e/waterfall/preview.spec.js:345` 只覆盖 A→B，没有再返回 A；`:368` 覆盖销毁，没有覆盖同实例内两代 A 请求，因此 20 passed 不能排除此反例。

**解除判据**：资格必须在切离后保持失效，不能因返回同一 card 而复活；A2 成功后 A1 的成功／失败均不得提交，也不得新建遗留 URL。修正应仍在 Image 的唯一请求提交职责内，不在父侧过滤提示，不在显示后清洗，不 abort 服务端缓存。如何表示当前有效请求由实施方选择；这里已经有真实并发输入，不属于“为以后可能”增加判定。该边界要求不等于新增模块级状态或新公开接口。

一审 r3 的新观察 O-1 已经描述相同后果，却以“按 card 身份”和“不该加令牌”为由降观察，本轮不采纳：r1 §1.2 要求的是**当前有效请求**，不是 card 重现即可重新提交；有错误提示与实际资源遗留的路径应维持原 S-01 阻断。

### 1.2 S-02 内容字节权威：解除

实读 `src/server/preview/hd.js:91`—`:97`：先 sniffContentType(bytes)，再按 zip／GIF／WebP 对应结构判断；没有 URL／MIME 覆盖已取得内容的条件。`:144` 本地和 `:185` 远端都只传 bytes，仍是一个 isAnimatable，没有第二判定器。

本轮同输入得到 `CONTENT_WEBP ... declaredGif:true`、`CONTENT_PNG_ZIP_URL false`；`tests/unit/preview/preview-format.test.js:67`—`:78` 还覆盖 GIF／WebP 双向错标、静态图错标、PNG 错扩展名、ZIP 声明为 PNG。原有用例没有被放宽，新增断言在全量 Node 测试中通过。

415 链仍为 `hd.isAnimatable` → `reason:'animatable_excluded'` → `preview/routes.js:35`，没有新判定分支。**S-02 解除**。

### 1.3 S-03 缺页不偷换 p0：解除

实读 `hd.js:124`：`res.pages[pageIndexOf(pageKey)]`，原 `?? res.pages[0]` 已删除。`:125` 目标页不存在即 url:null；`:167`—`:170` 进入既有候选不可用路径，全空且无上游失败时 `:191` 返回 no_source。

`pageIndexOf:108`—`:111` 保留 null／空串映射 0；没有新增页数猜测、缺页校验器或首图兜底。同输入 p1 缺页为 `ok:false,reason:no_source,hits:[]`；同一独立 loopback 探针的缺省单页仍成功请求 `/p0.png`。`tests/integration/preview/hd-fetch.test.js:310`—`:344` 同时覆盖这两个方向，文件实跑 **15/15、0 fail**。

**S-03 解除**。Y/D 解析、同页跨源许可、未知／永久失败处理、展示来源选择与本地优先链没有在此处另写实现。

### 1.4 S-04 前导防抖：方法体已修，消费路径仍阻断

方法体确已恢复原件语义：`PreviewDialog.vue:164`—`:171` 在每次调用时清旧 timer、重设 500ms 静默窗口，仅原先无 timer 时放行。两门 `:69`—`:70` 独立，GATE_MS 仍唯一常量（`:53`）；beforeDestroy `:108`—`:109` 清理两 timer。独立探针验证自身两 timer 销毁后计数 2→0。

r1 的 1000／1400／1600ms 同输入已得到 true／false／false，静默到 2100ms 恢复 true，轮门仍可独立首发。纯门方法层的旧反例已经消失。

**未闭合点在调用方 `onKeyup:179`**：非 prev／next 的 keyup 在调用 passGate 前返回，因而未重置静默窗口。原件 `:9540`—`:9555` 是 debounce 包住整个 keyup 回调；其 `debounce:5326`—`:5336` 对每一个 keyup 都重设窗口，随后才在回调内判具体键。

选择原本就无动作的 q，不要求恢复 f/F 收藏，也不增加新快捷键：

| 时间 | 输入 | 当前实现 | 冻结原件 |
|---:|---|---|---|
| 1000ms | ArrowRight | 导航一次；门到 1500 | 导航一次；门到 1500 |
| 1400ms | q | 无动作，并在 `:179` 返回；门仍到 1500 | 无导航动作，但窗口延到 1900 |
| 1600ms | ArrowRight | 门已重新武装，**再次导航** | 距最后 keyup 仅 200ms，**不导航** |

本轮实调当前完整 onKeyup 和 passGate，dispatch 边界只收集意图，得到：

```text
KEYUP_TRACE {"time":1000,"key":"ArrowRight","current":["next"],"frozen":["next"]}
KEYUP_TRACE {"time":1400,"key":"q","current":["next"],"frozen":["next"]}
KEYUP_TRACE {"time":1600,"key":"ArrowRight","current":["next","next"],"frozen":["next"]}
```

生产 dispatch('next') 在 `:115`—`:117` 调 step，`:143`—`:145` 会推进索引，因此上述差异会反映为 3/N 对 2/N，确有可观察导航差异。新增 `preview.spec.js:397` 只输入 ArrowRight，既有 `:114` 对 q 的检查则每次先等 550ms，均没有覆盖这个混合输入时间序列。

**解除判据**：保留已经正确的方法体、两通道与 GATE_MS；按原件让相应 keyup 先更新导航门的静默状态，再决定是否产生导航意图，不能使无动作键直接穿过原本存在的计时效果。q 仍无新增动作，关闭／放大守卫与按键集不得因此改变。整改应在既有事件入口收敛，不另叠一层门。

一审 r3 新观察 O-7 称这“不产生可观察的导航差异”，与上面的实输出相反；本轮作为 **S-04 尚未完成** 处理，不把它另计一个阻断。

## §2 I2 实跑对照

### 2.1 r1 原始输入：旧输出 → 本轮输出

旧列取自**本会话二审 r1 的亲跑记录**，不取整改方的修前表。本轮全部重新执行当前代码；没有把产品临时改回旧实现。

| 探针／同一输入 | r1 旧输出 | 本轮新输出 | 局部判断 |
|---|---|---|---|
| STALE_REJECT：A 在途→B 成功→A 拒绝 | `{"current":2,"image":"blob:audit-1","events":[["error","preview_fetch_failed"]]}` | `{"current":2,"image":"blob:audit-1","events":[]}` | 原反例红→绿；不覆盖返回 A |
| DESTROY_LATE：关闭→旧响应成功 | `{"objectUrl":"blob:audit-2","generated":2,"revoked":0}` | `{"objectUrl":null,"generated":1,"revoked":0}` | 原反例红→绿 |
| CONTENT_WEBP：同一 ANIM WebP 分别声明 webp／gif | `{"sniffed":"image/webp","normal":true,"declaredGif":false}` | `{"sniffed":"image/webp","normal":true,"declaredGif":true}` | 红→绿 |
| CONTENT_PNG_ZIP_URL：PNG 字节配 .zip URL | `true` | `false` | 红→绿 |
| MISSING_P1：pages 仅 p0，请求 p1 | `{"requested":"p1","ok":true,"hits":["/p0.png"]}` | `{"requested":"p1","ok":false,"reason":"no_source","hits":[]}` | 红→绿 |
| GATE_TRACE：1000／1400／1600 | 当前旧门 `true,false,true`；冻结 `true,false,false` | 当前新门 `true,false,false`；冻结 `true,false,false` | 方法体红→绿；完整 keyup 路径仍有 §1.4 差异 |

本轮同输入实输出（原样）：

```text
STALE_REJECT {"current":2,"image":"blob:audit-1","events":[]}
DESTROY_LATE {"objectUrl":null,"generated":1,"revoked":0}
DESTROY_LATE_REJECT {"events":[]}
CONTENT_WEBP {"sniffed":"image/webp","normal":true,"declaredGif":true}
CONTENT_PNG_ZIP_URL false
MISSING_P1 {"requested":"p1","ok":false,"reason":"no_source","hits":[]}
DEFAULT_P0 {"ok":true,"source":"P","hits":["/p0.png"]}
GATE_TRACE {"time":1000,"new":true,"frozen":true}
GATE_TRACE {"time":1400,"new":false,"frozen":false}
GATE_TRACE {"time":1600,"new":false,"frozen":false}
INDEPENDENT_WHEEL true
AFTER_QUIET true
OWN_TIMERS_BEFORE 2
OWN_TIMERS_AFTER 0
```

复跑方式均为仓根 PowerShell UTF-8 here-string → `node --input-type=module`，不落脚本文件。内容字节和 loopback 输入与 r1 §1.3 相同。探针仅作以下适配以执行**相同生命周期事件**：关闭子例调用真实 `options.beforeDestroy.call(instance)`，让新增 dead 逻辑实际执行，而不是继续只模拟旧版 release＋手设 Vue 销毁标记；门子例使用现有字段名 keyGateTimer／wheelGateTimer 并注入虚拟 setTimeout／clearTimeout。没有修改被测方法体。单独 timer 清理检查不包含冻结参考函数的 timer；比较探针中参考函数自身剩余的 timer 不计为产品遗留。

### 2.2 未闭合部分的可运行反例

S-01 的额外输入就是正常卡片往返。以下脚本独立可跑，调用真实 SFC 的 data／load／isCurrent／beforeDestroy；替身仅在 fetch／URL／window 这些环境边界。它不创建任何文件：

```javascript
import fs from 'node:fs';
import { hdUrlOf, scaleStyleOf } from './src/web/waterfall/preview-model.js';
const code = fs.readFileSync('src/web/waterfall/PreviewImage.vue', 'utf8')
  .match(/<script>([\s\S]*?)<\/script>/)[1]
  .replace(/^import .*;\r?\n/gm, '').replace('export default', 'return');
const options = new Function('hdUrlOf', 'scaleStyleOf', code)(hdUrlOf, scaleStyleOf);
globalThis.window = { addEventListener() {}, removeEventListener() {} };
const A = { workId: 1 }, B = { workId: 2 };
let events, generated, revoked, queue;
function reset() {
  events = []; generated = 0; revoked = 0; queue = [];
  URL.createObjectURL = () => `blob:audit-${++generated}`;
  URL.revokeObjectURL = () => revoked++;
  globalThis.fetch = () => new Promise((resolve, reject) => queue.push({ resolve, reject }));
  const x = { ...options.data(), card: A, $emit: (...a) => events.push(a) };
  for (const [k, v] of Object.entries(options.methods)) x[k] = v.bind(x);
  return x;
}
const success = () => ({ ok: true, blob: async () => new Blob(['same-A']) });
let x = reset();
let a1 = x.load(); x.card = B; let b = x.load(); x.card = A; let a2 = x.load();
queue[2].resolve(success()); await a2;
queue[0].reject(Error('obsolete A1 failed after A2 success')); await a1;
console.log('ABA_REJECT', JSON.stringify({ current: x.card.workId, image: x.objectUrl, events, generated, revoked }));
queue[1].resolve(success()); await b;
x = reset();
a1 = x.load(); x.card = B; b = x.load(); x.card = A; a2 = x.load();
queue[2].resolve(success()); await a2;
queue[0].resolve(success()); await a1;
console.log('ABA_SUCCESS', JSON.stringify({ current: x.card.workId, image: x.objectUrl, generated, revoked }));
queue[1].resolve(success()); await b;
options.beforeDestroy.call(x);
console.log('ABA_AFTER_CLOSE', JSON.stringify({ generated, revoked }));
```

预期合格行为：ABA_REJECT 不发事件；ABA_SUCCESS 不接受 A1 的过期提交；关闭后没有多出的未回收 URL。当前输出见 §1.1，仍红。反例不依赖“同图两次取得不同内容”，这里只用标记区分响应完成次序。

S-04 反例调用当前**完整消费者**，不把门替换成自写逻辑；冻结参考仍使用原件 debounce 的实际函数体。dispatch 替身只收集输出意图：

```javascript
import fs from 'node:fs';
import * as model from './src/web/waterfall/preview-model.js';
import { resolveKey } from './src/web/shell/hotkeys.js';
const code = fs.readFileSync('src/web/waterfall/PreviewDialog.vue', 'utf8')
  .match(/<script>([\s\S]*?)<\/script>/)[1]
  .replace(/^import .*;\r?\n/gm, '').replace('export default', 'return');
const frozen = fs.readFileSync('sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js', 'utf8')
  .split(/\r?\n/).slice(5325, 5337).join('\n');
let t = 1000, sn = 0;
const timers = new Map();
const set = (f, ms) => { const id = ++sn; timers.set(id, { at: t + ms, f }); return id; };
const clear = id => timers.delete(id);
const advance = v => {
  t = v;
  for (const [id, x] of timers) if (x.at <= t) { timers.delete(id); x.f(); }
};
const deps = { PreviewImage: {}, PreviewToolbar: {}, tokens: {}, ...model, resolveKey,
  setTimeout: set, clearTimeout: clear };
const options = new Function(...Object.keys(deps), code)(...Object.values(deps));
const x = { ...options.data.call({ start: 0 }), out: [] };
for (const [k, v] of Object.entries(options.methods)) x[k] = v.bind(x);
x.dispatch = intent => x.out.push(intent);
const debounce = new Function('setTimeout', 'clearTimeout', frozen + ';return debounce;')(set, clear);
const originalOut = [];
const original = debounce(ev => {
  if (['ArrowRight', 'd', 'D'].includes(ev.key)) originalOut.push('next');
  if (['ArrowLeft', 'a', 'A'].includes(ev.key)) originalOut.push('prev');
}, 500, true);
for (const [time, key] of [[1000, 'ArrowRight'], [1400, 'q'], [1600, 'ArrowRight']]) {
  advance(time);
  const ev = { key, preventDefault() {} };
  x.onKeyup(ev); original(ev);
  console.log('KEYUP_TRACE', JSON.stringify({ time, key, current: [...x.out], frozen: [...originalOut] }));
}
```

本例保持非放大态、默认 ArrowRight 绑定，原件守卫为允许状态；q 在两边均无导航动作。因此比较差异只来自本轮防抖方法的消费范围，不涉及恢复已移除功能。

### 2.3 测试与 gate 实跑

```text
$ node --test
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18043.6106
exit 0

$ node --test tests/integration/preview/hd-fetch.test.js
ℹ tests 15
ℹ pass 15
ℹ fail 0
ℹ skipped 0
ℹ duration_ms 451.3663
exit 0

$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js --output=D:/tmp/b05-m4-second-review-r2-e2e --reporter=line
Running 20 tests using 1 worker
[18/20] ... preview.spec.js:345:1 › 691 旧请求失败不改变新图提示（切图后迟到拒绝被丢弃）
[19/20] ... preview.spec.js:368:1 › 691 关闭后迟到的成功不新建 blob URL
[20/20] ... preview.spec.js:397:1 › 698 持续输入只放行首发，静默 500 ms 后恢复放行
20 passed (28.1s)
exit 0
```

沿用 r1 已定位的代理环境处理：仅此次 PowerShell 测试进程置空 HTTP_PROXY／HTTPS_PROXY／ALL_PROXY（及小写同名项），没有改系统配置。测试使用既有 dist 的 `index-DB6WsJLe.js`／`index-DjjNGBFr.css`；本轮未构建、未跑全量 e2e。源码另行实读并执行上述定向反例，浏览器 20 passed 不冒充两个额外路径也通过。

补充独立复跑：

```text
node tools/verify-batch-plan.mjs       → PASS V1–V7                              exit 0
node tools/verify-schedule.mjs         → PASS SCHEDULE（55 项 / 1120 条 / 后发 19） exit 0
node tools/verify-batch-table.mjs B05  → PASS BATCH-TABLE B05                      exit 0
node tools/verify-readers.mjs          → PASS ZERO-READER keys=951                 exit 0
CODE_FILES=422
CODE_COUNT=0
```

体积按 src／tests 递归、扩展名 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 统计 >20000 B；本轮最大改动文件 preview.spec.js 19259 B。没有调整阈值、压缩或绕过钩子。

## §3 I3 消费端反证

| 项 | 独立实读／实跑 | 判 |
|---|---|---|
| S-03 删除替身后的 Y/D/P 候选链 | hd-fetch.test.js 15/15：`:87` Y 真 loopback 取字节；`:134` P 临时失败回退 D；`:158` 不同页拒绝；`:181` 永久失败；`:225` P 无会话；`:242` 无 URL；`:262` 展示来源优先；`:290` 同源去重；`:310` P 缺页及缺省单页 | **成立**。这是本地适配器桩＋真实二进制 HTTP 通路，非三来源在线认证探测 |
| S-02 是否仍为 415 唯一来源 | `hd.js:144,:185` 两调用同一 isAnimatable，仅其 true 产 animatable_excluded；`preview/routes.js:35` 唯一据此发 415；Image:94 只映射既有 HTTP 状态 | **成立**。未另建内容判定器或新的 415 来源 |
| 698 既有断言是否放宽 | 已逐行核 `preview.spec.js:114`—`:135` 别名／f/F/q／Esc；`:138`—`:143` 快速连按；`:146`—`:168` Original 键／轮守卫与退出恢复；`:282`—`:301` FitToPage 两通道导航。本轮均在 20 passed 内，断言与 r1 所核内容一致 | **未见放宽**。但它们没有混合 keyup 时间输入，不能据此解除 S-04 |
| S-04 原件守卫与键位集 | `preview-model.js:60`—`:74` keyIntent／canNavigate 未改变；Dialog:181／:187 仍各读守卫，GATE_MS 单点；作用域绑定不在本轮修改清单 | **守卫与动作集保持**；消费端事件过滤却漏了窗口更新，S-04 仍阻断 |
| S-01 是否转移到父侧或加公开接口 | Image 只导入 hdUrlOf／scaleStyleOf；isCurrent 为组件内部被 load 三处调用的方法，不新增导出、prop、emit。父组件无 dead／isCurrent／offset 字段访问，唯一 `$refs.image` 调用仍 resetOffset | **接口边界成立**；并不能证明资格判断已完整，A→B→A 仍失败 |
| 706 是否被 abort 掩盖 | Image 无 AbortController／abort；beforeDestroy 仅使显示实例失效并释放资源。cache 未进入本轮修改清单，没有新增取消链 | **成立**。S-01 后续整改仍须保留后台获取 |

S-01 新两个 e2e 可挡住原 r1 的旧行为：`:363` 要求 notice=0，`:391` 要求关闭后 createObjectURL 计数不增。S-02 新单测 `preview-format.test.js:69,:76` 分别挡 MIME 抢判和 zip 后缀误判；S-03 新集成 `hd-fetch.test.js:325`—`:326` 挡跨页替身；S-04 新 e2e `preview.spec.js:410` 挡固定节流。**这些断言有效，但没有覆盖 §1 的往返代际与无动作键插入，不因反例存在就否定已有用例的证明范围。**

## §4 I4 增量资格与变更单

### 4.1 文件范围

以本会话 r1 报告 mtime（`2026-11-16T18:45:18.3957617Z`）为界，递归 src／tests 取 LastWriteTimeUtc 大于该值，实得：

| 文件 | 字节 | 本轮实读改动 |
|---|---:|---|
| `src/web/waterfall/PreviewImage.vue` | 6202 | dead、beforeDestroy 失效、isCurrent、三个提交点共用资格判定 |
| `src/server/preview/hd.js` | 8860 | 字节判定、去跨页替身、两处调用缩参 |
| `src/web/waterfall/PreviewDialog.vue` | 10055 | 两 timer、销毁清理、passGate 方法体、字段名调用同步 |
| `tests/unit/preview/preview-format.test.js` | 4780 | 追加 `:67` 内容错配反例 |
| `tests/integration/preview/hd-fetch.test.js` | 14042 | 追加 `:310` 缺页／缺省单页反例 |
| `tests/e2e/waterfall/preview.spec.js` | 19259 | 追加 `:345/:368/:397` 三例，并在 `:5` 引入测试图片常量 PNG_2PX |

**清单为 3 个产品文件＋3 个测试文件，没有第四／第五产品文件。** 六项均为本次获准范围，新增 PNG_2PX import 也在该测试文件内。git status 显示它们都是既有未跟踪文件，因此不能用普通 git diff 声称取到了上轮的完整内容差异；上面的范围证据为修改时间穷举＋实际内容核读，不冒称密码学逐字节证明。一次额外的内存反向重建源码试算未匹配 r1 全树摘要，**未将该试算作为“其它源码零改动”的证明**，也没有据此虚构一个越界产品文件。方案的逐字节未改动证明另见下节。

`rg -n '\bextends\b' src tests` 仍仅 `src/server/library/renamer.js:37` 的 Error 子类与 `tests/unit/web/exit-flow.test.js:51` 的测试假类，两处均非本轮新增。改动文件无新 extends。没有新模块级可变状态；dead 和两 timer 是组件实例 data，方案 `:55` 明示该类瞬态不入模块登记表。timer 自身清理实跑 2→0。六文件均 <20000 B，依赖与职责边界未扩张。

### 4.2 方案 v3.2／变更单 2 逐句与反向还原

实算全文与派单一致：**63664 B／443 行／`ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29`**。正文去掉 `方案指纹：` 行为 **63385 B／442 行／`e34f57d3710abb3d9739a7a8f8d94315930414a9049e01ad8919e7af9f09ae44`**。

| 变更单位置 | 当前方案逐字现值／范围 | 与实际源码 |
|---|---|---|
| §5.2 `:172` | `isAnimatable({bytes}) -> boolean                          // 纯函数：只按已取得的字节判定（见下）` | hd.js:91—:97 相符 |
| §5.2 `:183` | `//        → pages[pageKey 的序号].originUrl（＝urls.original；.zip 即 ugoira）；缺目标页＝该候选不可用（不跨页顶替；缺省单页取第 0 页）` | hd.js:108—:125、:167—:170 相符 |
| §5.2 `:187`—`:190` | 首行括注明确“已取得的字节是唯一权威，HTTP 声明与 URL 后缀不覆盖内容”；后续三行分别为 zip/GIF、WebP、其它字节与错标不改判 | 与单一 isAnimatable 相符。变更单这一格有缩写展示；四行实际内容均已打开，未把省略展示当完整字符串 |
| §5.4 `:250` | “首次事件立即生效，其后每个事件重设静默窗口且不放行，静默满 500 ms 才重新武装” | passGate 方法体相符；**完整 onKeyup 消费路径不相符**，见 S-04。不能以文书与局部方法一致替代消费端验收 |
| 元数据 | `:1` v3.1→v3.2；`:3` 更新正文指纹、两变更单引用 | 与变更单登记相符 |

本方在内存去指纹行、退标题版本、逐处反替本会话 r1 实读过的旧句；版本 1 个字符串＋实质 7 个字符串（其中动画说明 4 行），各命中 1 次。实输出：

```text
FULL 63664 443 ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29
BODY 63385 442 e34f57d3710abb3d9739a7a8f8d94315930414a9049e01ad8919e7af9f09ae44
PAIR_COUNT 1  （共 8 次，各恰一处）
REVERSE_V31_BODY 63097 442 8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd
MATCH_V31_BODY true
```

得到与本会话 r1 实算完全一致的 v3.1 正文摘要。因此方案差异集确为登记的四处实质条款＋版本／指纹元数据，没有额外正文改动；变更单 1 的三处保留。复算没有读取旧工程、禁用 tag 或其它会话快照。

### 4.3 是否推翻 19 条 seq 已判项

- **691 不能升为整体已实现**：原始 A→B／销毁反例转绿，缺页替身解除，但 S-01 往返请求资格仍未闭合，维持 r1 的“部分”。
- **695 的本 M 内容判定段可以由部分改为已实现**：S-02 解除；封面／列表侧原有 @B06 归属不变，不宣称整条跨批义务终态完成。
- **698 不能升为整体已实现**：连续导航键的门已正确，混合 keyup 仍与原件不同，维持“部分”。
- 其余 16 条没有本轮新反证推翻；F-1／F-2 的 701-a／701-b 在本轮 20 passed 内通过。699／704／705／706 下载执行段与既有 @B06 归属不变，不在本轮重判旧观察或回填 G 终态。

因此，变更单“义务边界不变”成立；整改报告／一审 r3 将 691、698 都提升为已实现的主张，本轮不采纳。**未发现产品文件越界的具体证据；I4 的方案差异证明通过，但它不替代 I1／I3 尚未通过的行为验收。**

## §5 本轮观察

仅处理由本轮改动直接产生或显化的事项；不重判 r1 §6 的旧观察。

| 项 | 判 | 说明 |
|---|---|---|
| 本轮一审新 O-1：A→B→A 可以降观察 | **不成立，计入未闭合 S-01** | 两代请求共享 card 身份，已实证污染提示及遗留 URL。只计 S-01 一条，不重复计阻断 |
| 本轮一审新 O-7：无动作键不会造成可观察导航差异 | **不成立，计入未闭合 S-04** | q 无导航动作，但有原件计时效果；1000／1400／1600 的最终导航次数已不同。只计 S-04 一条 |
| 变更单动画说明首行的旧括注未逐字列全 | **可接受，文书观察** | 变更单以括注说明形式登记变更；本会话 r1 已实读旧句“按内容而非扩展名”，此次反向还原可独立命中旧正文摘要，不影响差异集实质完备性 |
| 三测试文件“只追加”描述不精确 | **可接受，文书观察** | preview.spec.js:5 另加 PNG_2PX import，是新增用例的必要输入；不在原 17 条断言中更改判据，未越界 |
| 代码修改范围证明的精度 | **明确限制，不虚构阻断** | 现有修改时间清单支持六文件范围，git 未跟踪文件不提供上轮内容基线；未匹配的源码逆算不作证据。方案反向还原和本审核期间产品字节守恒则分别有实际摘要证明 |

不因报告编号、字节计数旧注、词句遗漏或未运行全量 e2e 增加阻断；本轮两个阻断均来自实际功能反例。

## §6 五项逐条表态

1. **功能完整：不成立。** 四条均按本方 r1 验收边界实读，原始输入全部红→绿；S-02／S-03 完成，S-01／S-04 的真实消费路径仍有缺漏。Node 1023 pass、e2e 20 passed 只证明已有断言覆盖范围，不能抵消两条反例。相关 seq 691／698 维持部分；其它 seq 与后续归属没有丢失。
2. **模块化：本轮依赖、职责、组合、状态登记与体积符合；请求失效职责尚未实现完整。** 三产品文件职责没有扩张，父侧没有读写子内部字段，新导出／prop／emit 为 0；无新 extends、未登记模块持有者为 0、CODE_COUNT=0。dead 和 timer 都在组件生命周期内。不能把“状态放对位置”误判为“请求资格已经算对”。
3. **禁止补丁套补丁：当前整改落点符合。** 动画判定、页解析、门与请求提交都落回既有职责，没有兼容层或第二权威。后续修 S-01 应完善唯一资格判定，修 S-04 应收敛入口消费范围，不在父侧／渲染侧叠补偿或再建一层门。
4. **禁止给不存在的东西加判定、校验：本轮删错分支的方向符合。** URL/MIME 覆盖和跨页替身已删除，没有新猜页分支；定向反例是现有 A→B→A 和现有窗口 keyup 的真实输入，完善它们不属于为不存在功能加校验，更不要求恢复 f/F 收藏。
5. **必须留下良好的修改空间：单点结构保持，尚不能据此给整体 PASS。** 请求资格、动画、页选择、门各一处，修正可继续在 Image 和 Dialog 的既有职责内完成，不需要重复状态仓库、第二判定器或扩散消费者。文书观察不要求反向改变产品结构。

五项须同时满足。第一项明确不成立，故本轮结论 **FAIL/2**。

## §7 指纹实算与收尾自检

| 对象 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/B05/m4-plan.md` | 63664 | `ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29` |
| v3.2 正文（删指纹行） | 63385 | `e34f57d3710abb3d9739a7a8f8d94315930414a9049e01ad8919e7af9f09ae44` |
| 内存反向还原 v3.1 正文 | 63097 | `8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd` |
| `artifacts/B05/m4-plan-change-2.md` | 6788 | `54a3eb15e24f81d55ee3c3996e56e7538a8ea536c7efc02d2d25a61f5b6b059e` |
| `artifacts/B05/m4-build-remediation-r2.md` | 15351 | `906457b7957bee74c924e694902ea01c5c1f5fde171c3a2a0ca8d99b03c9b065` |
| `artifacts/B05/m4-build-first-review-r3.md` | 29461 | `a50c32696f709073f41ebb6bdb1c1b0cc30c8193551ef589c882624fb3579f0d` |
| 本会话二审 r1 报告 | 50879 | `b426466c22f9452e41313c5219ed7841708541f1dffd2447453efd3f47ee9220` |
| `src/web/waterfall/PreviewImage.vue` | 6202 | `f53efd2ce3ee720a443a495b43afd58d63fb270c9d0baac3c84c88071571da13` |
| `src/web/waterfall/PreviewDialog.vue` | 10055 | `954533c59a1ca6f8aa1792adb5d837234ea7889df4c82f1c5341c4374d333cec` |
| `src/server/preview/hd.js` | 8860 | `af8d33d19b835edd1ed667cdf073c0b1e9895d56c6ea282188a8545f3397898a` |
| `tests/unit/preview/preview-format.test.js` | 4780 | `2db1a72d91e8247a92f73d7a0c438f85203b5bdc68ca076bea71cbd0eddd879d` |
| `tests/integration/preview/hd-fetch.test.js` | 14042 | `0be875f55ef8c9ed51604d0d6467b979d8a19999acecaf4b82cb4fa9f133bd5c` |
| `tests/e2e/waterfall/preview.spec.js` | 19259 | `c2a6baa17ca495cd1d94cfdb635c6394ecde4307e722df383bd58837a602d914` |

本审核开始与所有测试／探针结束后，src／tests 全文件内容摘要完全一致。算法与 r1 相同：Get-ChildItem 全文件按 FullName 排序；每行是规范化相对路径＋空格＋文件 SHA-256 小写，以 LF 连接、无末尾 LF，对 UTF-8 manifest 取摘要，manifest 不写盘。两次实输出：

```text
SRC_TESTS_FILES=441
SRC_TESTS_MANIFEST_BYTES=45773
SRC_TESTS_SHA=165e95f3f2a18436e54824ece47d4ec18e64a31491c798211100cc7c62b7831b
```

自检：

- **未改产品／测试文件**：本轮起止 src／tests 全树摘要相同；没有把产品临时改回旧版、没有新增测试文件或落脚本文件、没有回滚原工作区改动。
- 唯一手工交付物为本报告。方案、变更单、整改报告、一审 r3、既有二审 r1 均仅读取；上述开头／收尾复算值一致。未改 ledger、冻结原件或既有报告，未提交、未连接生产。
- 所有定向复现使用内存替身或 127.0.0.1；`offline-test` 是本地假 Cookie 字符串，不是生产凭据。没有在线来源认证或生产请求。
- 授权单文件 e2e 会按既有 fixture 自动产生截图、临时数据库、测试服务器运行产物；输出目录为 `D:/tmp/b05-m4-second-review-r2-e2e`，截图仍由 `tests/e2e/fixtures/proof.js` 写到既有 `artifacts/B03/screenshots/preview/`。这些为授权测试固有副产物，不声称整个文件系统只有报告发生写入；未手工改运行产物。
- Node 0 fail、hd-fetch 15/15、preview.spec.js **20 passed**、四校验器 PASS、代码超限 0。未跑全量 e2e、未构建；没有依据追加用例数推算全量通过数。
- 本轮只重判 S-01—S-04 及其直接相关消费者；未重复审核 r1 §6 的历史观察，也未执行终局 G 表勾选或代主控回填。

结论：**增量 FAIL/2，S-01／S-04 须继续整改，S-02／S-03 已解除。** 整改后续同任务一审增量→二审增量；增量 PASS 后终局仍须二审全量。本轮不是全量，不能据本轮结论使用“全量 FAIL 且仅一条”的跳审例外。

M4_BUILD_SECOND_REVIEW_INC: FAIL/2
