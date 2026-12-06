# CLOSING-24 独立二审 r1

B02 · seq 1098。审核依据为 AGENTS.md 最高要求、REVIEW.md 与派单所列范围。


## 候选与依据

HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`，审核对象为该 HEAD 上含未提交改动的实际工作树。对 `src/`、`tests/` 的 1426 个代码文件按绝对路径排序，逐行汇总 `相对路径|字节数|SHA-256` 后计算指纹，初测为 `605e4837f879c2e267942795e123e4e5823b6be0ad44877d4af39a716c167215`。原件 S08-3/Pixiv 与 B02 账中 CLOSING-16 r1 的后发登录裁定共同约束在线核验、UID、加密与端口账号隔离。D/Y 端口号取本次派单与平台出口映射。A04 按 G19（seq 1046），动画作品排除按 GM-067（seq 695）。

## 阻断项

### F-01 · Y 站封面样图替换丢失原件准入与可用性（REVIEW.md §1.1 / §1.2）

- `src/server/platform/adapters/yandere.js:98–99` 同时给出样图和原图。`src/server/cover/fetcher.js:88–91` 选定样图后只保留它的 URL，`:113–122` 把样图字节交给 `:66–69` 判断动画。动态原件可以被静态样图送过 GM-067。高清预览和正式下载仍按原图 URL 取字节，见 `src/server/preview/hd.js:42`、`src/server/download/card-resolver.js:104–111`。
- 独立回环用真实两帧 WebP 原图与静态 JPEG 样图复现。候选只读取样图并返回成功。同一作品走改动前的原图选择时返回 `animatable_excluded`。Moebooru 上游把 WebP 纳入图片格式，允许生成 JPEG 样图，GIF 则明确跳过样图生成。Y 部署实际遇到动态原图与静态样图的频率本轮未取证。 [Moebooru 样图处理源码](https://github.com/moebooru/moebooru/blob/master/app/models/post/file_methods.rb#L294-L398)
- 同一 URL 选择还回归了静态作品。复现中样图持续 HTTP 404，原图 HTTP 200，且对应作品只有 Y 可用。候选返回 `cover_unavailable` 并重试同一个样图，原图选择直接成功。现有 `src/server/cover/generator.js:94–113` 会将失败转成封面重试，原图始终没有机会进入同一作品的取图流程。
- 整改验收覆盖原件为动态而样图为静态、样图缺失而静态原件可取两条反例，以及常规静态样图和 D/Y 同口的正例。两条反例来自同一处 URL 选择，动画排除继续由已有权威判定约束。

在仓库根目录执行以下回环命令。它使用真实适配器、封面取图器、HTTP 传输和解码。对照只移除新增的 `coverUrl`，保留同一份来源响应的其余字段。

```powershell
@'
import http from 'node:http';
import sharp from 'sharp';
import { once } from 'node:events';
import { createMoebooruClient } from './src/server/platform/adapters/yandere.js';
import { createCoverFetcher } from './src/server/cover/fetcher.js';
import { isAnimatable } from './src/server/image/format.js';

const frame = (background) => sharp({ create: { width: 64, height: 64, channels: 3, background } });
const animated = await sharp(await Promise.all([frame('red').png().toBuffer(), frame('blue').png().toBuffer()]),
  { join: { animated: true } }).webp({ delay: [100, 100] }).toBuffer();
const sample = await frame('red').resize(32, 32).jpeg().toBuffer();
const staticOriginal = await frame('red').jpeg().toBuffer();
const hits = [];
let origin;
let unavailableSample = false;
let motion = true;
const server = http.createServer((req, res) => {
  const path = new URL(req.url, origin).pathname;
  hits.push(path);
  const originalPath = motion ? '/original.webp' : '/original.jpg';
  if (path === '/post.json') {
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify([{
      id: 42, width: 64, height: 64, file_url: origin + originalPath,
      sample_url: origin + '/sample.jpg', file_ext: motion ? 'webp' : 'jpg', sample_width: 32, sample_height: 32,
    }]));
  }
  if (path === '/sample.jpg' && unavailableSample) {
    res.statusCode = 404;
    return res.end();
  }
  res.setHeader('Content-Type', path.endsWith('.webp') ? 'image/webp' : 'image/jpeg');
  res.end(path === '/sample.jpg' ? sample : motion ? animated : staticOriginal);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
origin = 'http://127.0.0.1:' + server.address().port;
try {
  const client = createMoebooruClient({ origin });
  const originalOnly = { ...client, async fetchPosts(options) {
    const response = await client.fetchPosts(options);
    return { ...response, works: response.works.map(({ coverUrl, ...work }) => work) };
  } };
  async function run(name, clients) {
    hits.length = 0;
    const { fetchCover } = createCoverFetcher({ priority: { pick: () => 'Y' }, clients: () => clients });
    const { bytes, ...result } = await fetchCover({ versions: [{ source: 'Y', sourcePid: '42' }] });
    console.log(JSON.stringify({ name, hits, ...result }));
  }
  console.log(JSON.stringify({ originalAnimated: isAnimatable({ bytes: animated }), sampleAnimated: isAnimatable({ bytes: sample }) }));
  await run('candidate animated original', client);
  await run('original-only animated original', originalOnly);
  motion = false;
  unavailableSample = true;
  await run('candidate missing sample, static original available', client);
  await run('original-only missing sample, static original available', originalOnly);
} finally {
  server.close();
}
'@ | node --input-type=module -
```

```text
{"originalAnimated":true,"sampleAnimated":false}
{"name":"candidate animated original","hits":["/post.json","/sample.jpg"],"ok":true,"contentType":"image/jpeg"}
{"name":"original-only animated original","hits":["/post.json","/original.webp"],"ok":false,"reason":"animatable_excluded","retryable":false}
{"name":"candidate missing sample, static original available","hits":["/post.json","/sample.jpg"],"ok":false,"reason":"cover_unavailable","retryable":true}
{"name":"original-only missing sample, static original available","hits":["/post.json","/original.jpg"],"ok":true,"contentType":"image/jpeg"}
```



## 按范围核查

| 范围 | 独立审核结果 |
| --- | --- |
| D/Y 目录、详情与图片出口 | `src/server/crawl/engine.js:35–42` 将画师账号和目录目标交到记录抓取。组合根 `src/server/main.js:157` 注入 `src/server/platform/egress-ports.js:3–11` 的 D 7907 / Y 8377 映射。`src/server/platform/works/record-fetcher.js:80–87` 为目录调用传入出口，D 按 UID 找目录标签、跨页也沿用该出口，Y 列表经同一适配器 HTTP 入口。普通封面的作品详情与图片请求消费同一个 `egress`，见 `src/server/cover/fetcher.js:88`、`:109–135`。定向测试的 D/Y 抓取任务均完成，生产 Danbooru 多页绑定补扫与重扫用例 1/1 通过。样图准入与原图可用性见 F-01。 |
| Pixiv 在线核验 | `accounts/login.js:46–55`、`:87–132` 先按选定端口在线核验，再写入端口凭据。`pixiv-session.js:35–51` 的首个首页请求使用同一出口及 Cookie、Referer、User-Agent。已有浏览器 challenge 路径继续使用同口，登录首页正文仍须通过真实 UID 判定。三条请求头、同口 challenge 和异 UID 拒绝用例均通过。 |
| A04 与 A01 | `startup-discovery.js:100` 在提交待办变更后发布身份事件。`stream-wiring.js:39` 增加通知 revision，`notification-domain.js:41` 从真实 pending 行出料，`notifications/cards.js:64` 将同一候选 ID 发给处理入口。`NotificationSidebar.vue:214–228` 在通知快照收尾时释放刷新门并复取在途变更，A01 补读单独等待。用仓内 `dist/web` 跑 Chrome，A01 请求仍挂起时 A04 #42 已可见，另两条 A02 导航用例通过。服务端 A04 取数、候选处理和通知运行历史用例同时通过。另以真实 SFC 的 load 方法注入挂起请求，快照在途提交新 revision，实测 reads=2 且 appliedBeforeSimilaritySettled=true。 |

新增的出口端口映射从既有端口定义派生，目录与封面经组合根函数注入消费。请求头留在 Pixiv 会话核验模块，侧栏在组件生命周期中管理已有连接状态。核对上述改动的公开面、直接调用方及状态后，未发现新增继承、全局可变状态或第二套通知判定。封面 URL 策略的契约回归归入 F-01。

## 独立门禁与实测边界

- 四支校验器依次执行 `node tools/verify-batch-plan.mjs`、`node tools/verify-schedule.mjs`、`node tools/verify-batch-table.mjs B02`、`node tools/verify-readers.mjs`，实际末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1989`。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G。
- `src/`、`tests/` 按项目钩子的代码后缀扫描，`CODE_COUNT=0`，最大文件 `tests/integration/waterfall/view.test.js` 为 19,926 B，`src/server/main.js` 为 19,921 B。
- `node tools/export-contract.mjs --seqs 1098 --out D:/tmp/r275-closing24-audit-r1-contract.json` → `modules=481 seq=274/1 missing=0 state=28`。
- `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing24-audit-r1-web` 退出 0，转换 761 个模块。隔离构建和 `dist/web` 的文件集均为 3 个文件，文件 SHA-256 全匹配。实际入口脚本 `assets/index-anu7AHuw.js` 指纹 `5ef0c1b3c3309d1961b97496ac0460679c4a2ed5cd98b9c0b10b553d0aa650a6`。构建输出含 Sass 弃用和大块体积警告。
- `node node_modules/@playwright/test/cli.js test --config=tests/closing-10.playwright.config.mjs --workers=1 --output=D:/tmp/r275-closing24-audit-r1-playwright 1098-live-candidate-notice 504-notification-account-tab 504-notification-history` → 3 passed，加载实际 `dist/web`。
- `node --test --test-concurrency=1 --test-reporter=tap` 定向核查 `engine-egress.test.js`、`adapters.test.js`、`1098-pixiv-challenge.test.mjs`、`1098-startup-source-discovery.test.mjs`、`1046-binding-candidate-view.test.js`、`1046-notification-run-history.test.js` → 31 pass，0 fail。`node --test --test-name-pattern='multi-page Danbooru' tests/integration/crawl/1098-catalog-start.test.mjs` → 1 pass，0 fail。
- 外网真实帐号和真实图库链路核对执行席已生成的 `D:/tmp/r275-closing24-live/live-final.log` 摘要与两张截图。记录为 Pixiv 导入 HTTP 200、SSE 身份事件、A04 可见与确认 HTTP 200、20 条作品和 20 份封面缓存。该部分未再次使用真实凭据或连接真实图库。 [A04 列表](a04-sidebar-final.png) · [候选确认](a04-candidate-final.png)


- 全仓独立执行 `node --test --test-concurrency=1` → `NODE_TEST_EXIT=0`，无失败退出。本次输出筛选未保留默认 reporter 的计数行。另核对执行席完整日志 `D:/tmp/r275-closing24-live/full-final.log` 末行汇总为 2711 tests、2710 pass、0 fail、1 skipped。
- 门禁期间复核 `src/`、`tests/` 代码指纹同审核起点一致。

## 结论

D/Y 目录出口、Pixiv 请求头、A04 重连刷新和构建门禁已有独立正向证据。F-01 两条反例仍能复现，本轮有 1 个阻断项。

CLOSING24_AUDIT_R1: FAIL
