LEGACY_BUILD_SECOND_REVIEW_INCREMENTAL_R3: FAIL/1

# 存量整改施工 · 二审增量 r3

日期：2026-11-17；时区：Asia/Shanghai（UTC+08:00）。对象：整改 r4—r6、对应一审增量 r4/r5，以及二审增量 r2 的 R2。只判本段差异与闭环，不重做45条全量审计，不宣布整链收口。

判据 = 项目最高要求（五项原文照抄，按本轮派单）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四个子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许方案 §3 登记在案的持有者，新逻辑优先纯函数）。**单文件上限 20 KB**，超限只能按功能边界拆分，禁止压缩/生成绕过/调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**结论：代码整改通过；二审 r2 的 R2 未闭合。** 六项反推哈希全部命中，一审 r4 的两个代码阻断均闭合；本会话独立全量 node 为1023 pass / 0 fail / 1 skip，四校验器 PASS，CODE_COUNT=0。但原命令仍在启动前遭遇 `.last-run.json` EPERM；仅将 runner 输出目录移到获准的 `%TEMP%` 后，完整运行仍为 **224 passed / 3 failed**，三项均为固定截图路径 EPERM。只计一个既有验收出口阻断，不把它再拆成三个产品缺陷。

## J1 · 二审 r2 的 R2 是否闭合

**判据。** 保留所有用例、auto fixture、断言与阈值，读取配置的4 worker；独占部署路径、串行取数。历史绿轮须有完整成功编号与零失败；当前红态不能由历史绿轮抵消。本轮派单允许独立跑一轮，本审已执行。

**先校准阻断身份。** 实读二审 r2 `:17—:19`、`:130—:156`、`:255—:276`：当轮实际失败是三张截图 EPERM，两条 spawnCalls 用例均通过；三处零等待另列为确定性欠账。故“上轮剩余失败就是三处零等待”“并发已被确定为 EPERM 唯一根因”都不是上轮证据所证明的事实。本轮同时核代码竞态整改与输出访问障碍，不能用前者已修来代替后者已消失。这是事实校正，不因派单措辞另计阻断。

### 1. r6 五轮原始日志：绿轮成立；连续段补偿成立

以下均由本审直接读取 `D:/tmp/r7-*.txt`、按实际 UTF-16LE BOM 解码所得，未拿施工或一审结论作运行证据。成功行按 `^\s*ok\s+(\d+)\s+\[` 计数；同时查 `not ok`、`x`/失败行、退出码与汇总。每份全量日志 `:11` 为 `Running 227 tests using 4 workers`，`:247` 为最后一个成功行，`:249` 为汇总，`:250` 为 `EXITCODE=0`，`:251` 为 END。

| 轮／日志 | START | END | ok／唯一编号／唯一用例 | not ok／x | 末行原文 | 日志首部 webServer pid |
|---|---|---|---|---|---|---:|
| 1／`r7-round1.txt` | 17:28:28 | 17:42:38 | 227／1—227无缺重／227 | 0／0 | `227 passed (14.1m)` | 10880 |
| 2／`r7-round2.txt` | 17:42:50 | 17:51:52 | 227／1—227无缺重／227 | 0／0 | `227 passed (9.0m)` | 41036 |
| 3／`r7-round3.txt` | 17:52:27 | 18:01:02 | 227／1—227无缺重／227 | 0／0 | `227 passed (8.6m)` | 34204 |
| 4／`r7-round4.txt` | 18:01:37 | 18:10:26 | 227／1—227无缺重／227 | 0／0 | `227 passed (8.8m)` | 52604 |
| 5／`r7-round5.txt` | 18:24:19 | 18:33:38 | 227／1—227无缺重／227 | 0／0 | `227 passed (9.3m)` | 48020 |

复算 END→下一 START 为 **12、35、35、833秒**。r1→r2 不满足20秒要求，不能改写为合规；r2→r3→r4→r5 确是四轮全部成功、三个间隔均合规的连续段。第五轮之前没有插入一轮红态再将其删掉。r4与r5之间的两个重复运行也都是绿：

| 原始日志 | START→END | 成功分布 | not ok／x | 末行 |
|---|---|---|---|---|
| `r7-paging-x10.txt` | 18:11:01→18:15:46 | `paging.spec.js:129` 各次共10条 | 0／0 | `10 passed (4.7m)` |
| `r7-source-filter-x10.txt` | 18:16:21→18:22:07 | 六个用例 `:17/:26/:41/:52/:73/:120` 各10条，共60条 | 0／0 | `60 passed (5.7m)` |

这七个记录的运行窗互不重叠。因此补偿成立，依据是具体连续时间段和完整结果，不是抽取任意四个绿色末行。20秒只用于核对本次运行协议，不上升为新的产品判据。

**字节归属及其限度。** 本审实测五件 SHA 见 J4；其 mtime 依次为 waterfall 16:11:02.406、paging 17:27:50.801、restart 15:34:03.165、artist-groups 16:37:08.655、source-filter 17:27:53.922，全部早于首轮17:28:28；配置为14:41:55.834。日志内用例位置也与当前候选相符。此组合支持五轮归属于同一最终候选，但日志没有逐轮嵌入源码 SHA，也没有全机进程清单：能独立证明记录内串行，不能仅凭这些文本证明历史时点不存在任何外部会话或字节曾被修改再恢复。历史独占声明与停服操作的证据强度按观察处理，不伪装成进程审计。

原始全量日志 SHA-256，便于复核本审读取的同一份证据：

```text
r7-round1.txt 35d3dda297c5ba2edce45b49d9241bd01501f7940d2732ba3b40c62cee224be5
r7-round2.txt cde4e1bf2ebbb08ba0b96572f89f812ce6fdd0e3f18e488d0058febe0652ef29
r7-round3.txt 626b0f13fee7c203f8ae752f317ae31544bf4d49a6836739ca8d0e4c250f0bb2
r7-round4.txt 5d3a40fc91bd8b88135c594ab531789d86af1b8ccc1c6af0251046019e9146b5
r7-round5.txt 897f92d70974467a4d3bf6ffa331d84f07b0cd685d1f1493ab89c36eedc2eb76
```

### 2. 本会话独立运行：原命令启动失败，补充完整运行224/3

启动前18:43:10读取 `Win32_Process`，没有 node Playwright 或 `src/server/main.js` 进程；node 全量结束后才运行 e2e。原命令进程自然退出后，才启动补充命令。期间没有第二个 Playwright 会话由本审启动，结束后也无遗留上述 node 进程。两次均未停止任何进程。

命令仅在子 shell 清空 HTTP_PROXY／HTTPS_PROXY／ALL_PROXY，并设 NO_PROXY 为 `127.0.0.1,localhost`，避免本地健康探测经过代理；未修改配置。stdout、stderr 合并落入 `%TEMP%`（本机实测为 `D:\tmp`），记录 START／EXITCODE／END。

**原命令，18:43:59.2486323→18:45:08.2521488：**

```powershell
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
```

日志 `D:/tmp/legacy-second-r3-e2e.txt:1` 起，完整实际输出为：

```text
START: 2026-11-17T18:43:59.2486323+08:00
Error: EPERM: operation not permitted, unlink 'D:\program files\tools\codeg-YDP\test-results\.last-run.json'

Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\test-results\.last-run.json'
EXITCODE=1
END: 2026-11-17T18:45:08.2521488+08:00
```

没有 `using N workers` 或用例汇总，因为尚未执行用例；不能写成227通过。该文件实读属性为 Archive，无只读属性；本审未改 ACL、未删运行产物，当前证据不能唯一确定是权限、占用或其它访问限制。

**补充完整运行，18:45:25.0525743→18:47:02.7157156：**

```powershell
$r3Output = Join-Path $env:TEMP 'legacy-second-r3-playwright-output'
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard --output="$r3Output"
```

`--output` 仅将 runner 产物放到获准的临时目录，不覆盖 workers、不改断言、不回避 auto screenshot fixture；它也不冒充原命令已绿。日志 `D:/tmp/legacy-second-r3-e2e-temp-output.txt:11`、`:311`起：

```text
Running 227 tests using 4 workers
  3 failed
    [chromium] › tests\e2e\waterfall\preview.spec.js:42:1 › 690 点击封面在软件内部打开大图预览（不离开瀑布流页面） ──────────
    [chromium] › tests\e2e\waterfall\tag-display.spec.js:70:1 › 41/B05-R3 迟到译表不改写已选文本：挂起取表→交互边界→释放响应
    [chromium] › tests\e2e\waterfall\waterfall.spec.js:341:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 ──
  224 passed (1.6m)
EXITCODE=1
END: 2026-11-17T18:47:02.7157156+08:00
```

本审复数为 **224条ok、3条x、0条not ok、227个总编号无缺号**。这里的 `not ok=0` 不等于0 failed，必须同时计 `x`；三条 `x` 对应日志 `:256/:275/:294`：

```text
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B03\screenshots\preview\01-690-点击封面在软件内部打开大图预览（不离开瀑布流页面）.png'
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B03\screenshots\tag-display\04-41-B05-R3-迟到译表不改写已选文本：挂起取表→交互边界→释放响应.png'
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B03\screenshots\waterfall\22-697-列数单一设置：全档可选、-8-档生效并刷新保持、自动回断点表.png'
```

共同调用点为 `tests/e2e/fixtures/proof.js:51`，固定截图路径定义在 `:25`，不受 runner `--output` 控制。该轮 waterfall:202、paging:129、restart:8、artist-groups:63、source-filter全部6例均为ok（日志 `:247/:181/:65/:49/:78/:83/:86/:89/:94/:97`），没有以修等待掩盖参数错误。

**自然退出／停服说明：** 两个 runner均自然退出码1；无停服pid，停前统计不适用；本审没有停止 webServer、runner、Chrome或其它进程。

本审日志指纹：

```text
legacy-second-r3-e2e.txt             317 B   b5b47628daace1020146d5416638207380d0b1d10ca335813d3400fe831a31ce
legacy-second-r3-e2e-temp-output.txt 44048 B 8d91dbed5601cc254ad2d29da76571c81c979314bdf87b2f1316b7014a0ff5f3
```

### 3. 停 webServer 后取末行的判定

**可接受为用例层通过证据，须折扣 teardown 证据强度。** 前提是227个成功id完整、无缺重、`not ok=0`且`x=0`、没有未完成用例；仅停止正确的 `node src/server/main.js`，随后由 runner 自己打印汇总。这样不能证明服务自然退出，但不会把失败用例抹掉。r6五轮日志的用例层结果满足这些条件；日志首部pid与报告所列停服pid吻合。

但五份日志没有停服时刻、执行停止命令的记录，故“停止对象/停止时刻/停前统计”不能全部由日志单独复原；不能把施工表格中的人工操作描述提升为本审亲见。此限度计观察O-2，不否定227个成功记录。当前本审的失败也没有使用停服取数。

**J1结论：历史五轮绿色及四轮合规连续段成立；本会话仍复现EPERM，R2未闭合。** 所需闭环是恢复本审实际运行环境对原产物路径的正常访问后，保持本候选、fixture和配置，用原命令独占运行并在本会话实际取得227 passed／0 failed。不是要求无限复跑，也不是用“连续若干绿”允许当轮红态通过。

## J2 · 二审 r2 点名的三处零等待是否清干净

**判据。** click只证明交互完成，不证明服务端注入桩已经执行；等待须来自同一个服务端事实，原完整参数断言不得弱化。

**实读证据。** `WaterfallPage.vue:357—:363` 经异步fetch发reveal；`src/server/waterfall/routes.js:75—:77` 查目标后调用reveal，`reveal.js:23` 才调用spawn。收集器由 `tests/e2e/fixtures/waterfall-env.js:66—:67` 的实例内数组和注入函数写入。因此三处新增等待直接等服务端spy的写入，不再误用客户端DOM作完成标志：

| 原点位→当前 | 实际等待门 | 等待后保留的断言 |
|---|---|---|
| waterfall `:207→:209` | `:209` `expect.poll(() => env.spawnCalls.length, { timeout: 5000 }).toBe(1)` | `:210` 完整数组；explorer、`/select,`、`100 artistA.png`、detached/stdio逐字未改 |
| paging 第一次 `:151→:152` | `:152` `expect.poll(() => multi.spawnCalls.length, { timeout: 5000 }).toBe(1)` | `:153` 完整数组，仍为p1自己的文件 |
| paging 第二次 原`:158→:159`、现click`:159` | `:160` `expect.poll(() => multi.spawnCalls.length, { timeout: 5000 }).toBe(2)` | `:161` 完整第二次参数，仍为p0自己的文件 |

5000ms等于安装版本默认expect超时（`node_modules/playwright/lib/matchers/expect.js:13178/:13392`），没有提高阈值。poll内部对同一事实重读，与测试失败后重跑整例的retries不同。精确反推见J3，证明原数组内容、顺序没有夹带修改。本审补充全量两条spawn用例均ok，历史paging×10也逐例通过。

**J2结论：三处均已清干净，CLOSED。**

## J3 · 一审增量 r4 的 R1／R2及六项反推

**判据。** R1等待位于第二次click之后、完整toEqual之前；R2三处仍精确要求Y／Y,P／空串；反推须精确命中各自旧字节，不能只核新增行存在。

**实读证据。** paging `:159` click、`:160` poll长度2、`:161—:163` 完整toEqual，顺序正确。source-filter `:33/:38/:49` 分别是：

```javascript
await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('Y');
await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('Y,P');
await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('');
```

`_results-payload.js:105/:116` 的requests在route回调内push；旧前置筛选文案来自 `ResultsSourceFilter.vue:48—:50` 的客户端selected/allSelected，`ResultsPage.vue:272—:275` 先改store再load，故原竞态确实存在。现poll直接读请求记录，缺请求得undefined，undefined与三个目标都不相等，空串也不能被缺值冒充。不是Truthy弱断言。

**六项独立内存反推。** 本审逐字节读取文件，在内存保留各行原始行尾；不落盘改源码。paging依次删当前160、152整行；waterfall删当前209整行及其CRLF；source-filter三行还原同步读；restart还原两个原读取表达式；artist-groups把当前65的既有count断言移回names.at(-1)之后。结果如下（全命中）：

| # | 文件／反推动作 | 反推字节 | 本审复算 SHA-256 |
|---|---|---:|---|
| 1 | paging 删160 | 18874 | `ecd1f6981a3b8c7f90f8e3eb8307fb326c5be4779557d62290bd7814cf46b32b` |
| 2 | paging 再删152 | 18793 | `16e2ec38a3dfbc9dceb18b0a4c3acff559a6c1d0f0d492339f7f7e9094a26746` |
| 3 | source-filter还原三行 | 7275 | `84af7b2fdb5a1877ece2ce74589a9708337f6200e9ac842868f3f85333d1f27d` |
| 4 | waterfall删209 | 19914 | `9d8210d1601286514c167c07060f75b3eab6f79b3205af76b20f66fc6c214da6` |
| 5 | restart还原15、27 | 1710 | `217246c1bedd35475fbf1c33ee173ab16578949468a6efc4830c3f1b4de149a8` |
| 6 | artist-groups移回count断言 | 10529 | `6d83cda257e5ab325ec572c6a3f513f2cbec48104bdaad31a5abfbd0b3685d0e` |

**J3结论：一审r4的R1、R2均CLOSED，无反推不命中、无五文件内夹带。** 注意它的R2是来源筛选三行代码缺陷，与本二审r2的R2验收出口不是同一项；一审r5将前者判闭合成立，不能据此将后者也判闭合。

## J4 · 四个子条与单文件上限

**判据。** 依赖、职责、组合与状态持有者不因加等待发生违规；五件均≤20000B，全树代码扩展名口径超限0；不得新建旁路或绕过测试。

**实测当前候选：**

| 文件（均位于 `tests/e2e/`） | B | SHA-256 |
|---|---:|---|
| `waterfall/waterfall.spec.js` | 19992 | `200467d048172788b50b867932a9747e364336f3a526469af80a2df6bff9c13f` |
| `waterfall/paging.spec.js` | 18955 | `9d327ce9a4207a163184e2e128b4be16932a10334dd59091435481ad1cc8ca9b` |
| `dashboard/results-restart.spec.js` | 1784 | `c0dca617080aac8720a1e42c628905b57f8e9e2f7d61fca0e43d818114ff52bd` |
| `dashboard/results-artist-groups.spec.js` | 10529 | `d00b8294d86aa9527cc33fded6ae24e6b20a1f32443efbe707f8e641c803c32c` |
| `dashboard/results-source-filter.spec.js` | 7386 | `e380cc34fe587985393e54e938986f61bff70a3c5f14cf3eeb1f127314e7d015` |

对 `src,tests` 递归枚举 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`，实际输出：

```text
SCANNED=428 CODE_COUNT=0
[]
```

JSON数据表不属该代码扩展名集合，未把pinyin-table.json或tag-cn.json计入代码超限。waterfall尚余8B，当前没有压缩、生成或上调阈值。

依赖仍经原fixture的导出函数与实例收集器；没有新import、新模块职责或新增extends。`spawnCalls`由每次`startWaterfallEnv()`持有，`requests`由每次`installResultsRoutes()`持有（J2/J3所列写点），没有移成全局状态。五文件反推证明只加等待/换等待及前移一条既有断言；没有第二套业务实现。`rg`扫描测试执行开关 `test.skip/test.slow/expect.soft/describe.configure/test.fixme/.only(` 零命中；retries只命中配置历史说明和`_port-payload.js:6`的假错误字符串，没有执行配置。

本审另查 `src/tests/tools/ledger` 在15:30之后的mtime，仅命中这五件；`tests/e2e`该时窗没有新建文件。时间元数据只作写集补证，不冒充SHA历史证明。开始/测试后对这些四树及AGENTS、HANDOFF、PLAYBOOK、config、package两件逐文件计算SHA，**487→487，changes=[]，missing=[]**，本审期间候选未漂移。

配置实测 `2318 B / b8dc06f2e4db4be416f0ef4f55546be7eb0afcb46c8fe8d7605df2f890a025fa`；方案实测 `101040 B / d732ca55b3b96c2f9b93ace2644a7f68b429ba22b1733afbb569a157aa6296fa`。本增量未重判方案内容。

**J4结论：通过。**

## J5 · 一审r5的六条观察逐条复判

**判据。** 只将功能缺漏、结构违规或必需运行证据缺失升级为阻断；证据强度与文字/包装差异单列，不增设新门槛。

| 原编号 | 本审判定 | 实读证据与理由 |
|---|---|---|
| O-1 隐式屏障 | 接受为观察 | source-filter `:18` 调helper，helper`:13`确有count20；ResultsPage `:47—:49`仅渲染data.groups，data由`:242`载荷赋值。首次进入不是拿store保证route完成，而是确有载荷屏障，当前不缺等待。无须为了形式统一再重复一条poll。 |
| O-2 停服取末行 | 接受为观察 | 五份日志均227个完整ok、零x、退出0；pid吻合，但停止命令与时刻未在原日志封存。足以支持用例结果，不足以证明自然teardown或完整停服操作链。J1已划清。 |
| O-3 8.6—14.1分钟 | 接受现象为观察；不采纳“原因已证实”的推断 | 本审读到r7末行14.1/9.0/8.6/8.8/9.3m；r5原日志第1/3/4/5/6轮1.5m、第2轮226/1为8.4m，r6旧四轮均1.5m。日志没有逐行时间与CPU负载采样，不能独立证明差值全部来自等待收尾/本机负载。无retries配置或重复成功id，未改变性能验收阈值，时长差异本身不是功能失败。 |
| O-4 无.err.txt | 接受为观察 | 实际r7-*.err.txt为0件；主txt有WebServer NO_COLOR警告及NativeCommandError包装，说明stderr被合并保留。是约定文件形态差异，无缺失错误被隐去的证据。 |
| O-5 search poll未显式5000 | 不予采纳为缺陷 | search`:84`已poll；安装代码`:13178`默认5000、`:13392`选择poll/default超时，config未覆盖expect.timeout。运行语义相同，不要求增一处常量表示来“统一”。 |
| O-6 60 passed而非10 | 不予采纳为缺陷 | 原日志60个唯一编号、六个用例各10次，符合全文件repeat-each=10。正确结果不是覆盖缺漏；派单数字误写仅属表述。 |

**J5结论：原六项无一应升级为新代码阻断；接受O-1—O-4的有限观察，O-5/O-6不作为缺陷采纳。** 一审r5对其自身r4两项代码整改未见漏闭合；它未亲跑本轮二审运行环境，不能把其PASS/6外推为本审R2已过。

## J6 · 独立扫描异步快照读取面

**判据。** 对有调用方的实际读取，沿写入位置检查前置屏障与当前操作的因果关系；客户端状态变化不能代替route/spawn写入完成。负向“未发请求”、显式挂起的Promise和正向读取分别判断，不仅搜索`expect.poll`字样。

**方法与实读。** `rg -n 'requests|spawnCalls|\.writes|\bheld\b' tests/e2e`覆盖62件JS中的19件、102条匹配；再以`.push(`、`allTextContents(`、数组length/空数组断言扩大查找，检查别名posts、confirmCalls、rec.details、refreshes、writes以及page.on/request、route回调。逐处读取用例上下文及写者，非只抄r6的8行。

八个重点候选独立判定：

| 读取位置 | 当前操作对应的真实屏障 | 本审判定 |
|---|---|---|
| source-filter`:21` | helper`:13`首屏group20，源自返回载荷 | 有屏障 |
| session`:47` | leaveAndReturn先等results卸载，`:34`再等新实例group20 | 有屏障；不是旧列表count残留 |
| search`:37` | 切dataset为3后`:35`等count3，区别于原20 | 有屏障 |
| search`:48` | 原3，恢复dataset45后`:47`等count20 | 有屏障 |
| search`:85` | `:84`直接poll该requests的q | 有屏障 |
| results-paging`:27` | 先前page1，`:25`等载荷data.page变3 | 有屏障 |
| results-paging`:46` | 先前page3，`:45`等缩小载荷钳到1；请求仍须为3 | 有屏障 |
| results-paging`:62` | 先等画师021，再`:61`等返回001；非原值自满足 | 有屏障 |

共同因果依据是 `_results-payload.js:116`先push请求再`:120`fulfill；`ResultsPage.vue:13`绑定的是data.page，`:242`收到载荷才替换data，分组同样取data.groups，筛选store不会自己修改这些事实。

其它读取面的复核：

- spawn正向三处及restart两处已直接poll（J2/J3）；artist-groups`:65`等待20后`:66`才allTextContents，名字目标未动。
- preview的held读取均有poll：`:124/:149/:271/:300/:343/:364`；blacklist`:114/:121/:159/:164`等route内resolve的Promise；paging挂起场景`:190/:223/:264/:317`先等gotPage/firstFetched，后续等真实响应版本和分页结果。不是用客户端“已点击”假装拦截器已收到请求。
- selection别名posts的`:77/:116`之前，`:76/:115`poll的是`selectedIds()`；该函数`:47—:50`真实GET持久选择集合，不是checkbox客户端勾选态。source-manager`:198`之前`:197`等确认请求失败的实际错误提示；该错误属于await写请求的结果。
- task-sup的rec.details由`_task-payload.js:202`先记录再fulfill，用例经任务详情id/历史载荷断言完成真实导航后比较；dashboard-shell`:246`显式await读取tasks响应。未找到把待写的正向记录当已写完成读取的点。
- task-sup`:55/:76/:110/:133/:172`的writes空数组、shell/page-input、topbar、account-buttons、artist-panel/fast-scroll/row-state/selection中的“无请求”断言，是实际只读/禁触发动作后的负向断言；waterfall`:204`则是点击前基线空数组。它们不是等一个必然应该出现的正向记录；本审未将有限观测窗口夸大成“永远无副作用”，也不因这类负向断言本身而虚构新缺陷。platform-accounts`:69`的fakeD请求日志同属停用无远端调用的负向检查，前面`:65—:67`已等停用生效；不能把fakeD日志误说成同步DB读取。
- 扩扫的allTextContents点还包括dashboard静态页签、artist-panel行标签、task-notes`:89`、task-page`:164`；上下文是静态构件或同载荷下已有可见/数量/文本屏障。本轮修正的artist-groups读取是唯一该文件对应的零等待点。

**J6结论：在本轮所查实际收集器及上述扩扫读取面，未发现仍以客户端派生守卫抢读正向异步快照的新阻断。** 不将此结论扩大为对所有未来异步行为的保证；不新增抽象等待框架或重复断言。

## 本审补跑 gate 原样结果

`node --test` 独立运行窗18:43:17.9440657→18:43:42.3500000，自然退出0；日志 `D:/tmp/legacy-second-r3-node.txt:1044`起：

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 24278.2326
EXITCODE=0
END: 2026-11-17T18:43:42.3500000+08:00
```

该日志 `110954 B / 3495799af43bfff79385e79e87db9aa6aa8b1d7dd753f4c680795da35b62e4c6`。另直接读取r7-node-test原日志末行，确为1024/1023/0/1、duration_ms 20136.2447；没有用作者报告代替读取。

四条独立校验命令及末行（均退出0）：

```text
node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05

node tools/verify-readers.mjs
PASS ZERO-READER keys=971
```

## 唯一阻断项与解除判据

**R2 · 验收出口仍未取得本会话227 passed／0 failed，OPEN（沿用二审r2编号）。**

- **违反：** 最高要求第1项的必需可运行验收证据尚缺；不另判第2—5项代码违规。
- **触发输入：** 当前五文件、workers4、全部auto fixture，以原全量命令运行；启动前已无其它Playwright。将runner输出改到TEMP的补充命令也完整复现截图错误。
- **实际行为：** 原命令在 `.last-run.json` unlink/open失败；补充完整运行224/3，失败均为截图EPERM，runner自然退出1。
- **直接位置：** `tests/e2e/fixtures/proof.js:25`固定输出路径、`:51`等待截图的auto fixture；失败用例 `preview.spec.js:42`、`tag-display.spec.js:70`、`waterfall.spec.js:341`。对应本审原始日志 `legacy-second-r3-e2e.txt:2/:4` 和 `legacy-second-r3-e2e-temp-output.txt:256/:275/:294`。
- **必须处理：** 在有环境维护授权的会话中恢复二审执行环境对 `.last-run.json` 与这三个固定截图文件的正常写/删除访问，保留当前产品、spec、fixture、配置与断言。不得删spy、停截图、skip、加retries或把截图失败忽略；本单不授权改ACL，故本审未处理环境权限。
- **验收断言：** 环境处理后，保持候选SHA，在同一时刻仅一个Playwright的条件下以原命令执行本轮要求的一轮全量，实际出现`Running 227 tests using 4 workers`、227个成功id无缺重、零x/failed、末行`227 passed`且退出0。若仅teardown挂住，可按本单口径记录成功数/零失败和正确webServer pid后停该服务，由runner打印末行。该例外不能用于本轮已有3条x的结果。

R2是单一运行证据阻断；代码竞态整改已完成，不要求再修改已正确的五件spec。历史五轮绿色证明历史能过，不能覆盖本轮实际红态；独占下仍复现访问失败，也不能再把“排除并发即必然解决”当解除事实。

## 观察项：为何不阻断

| 编号 | 现象／直接证据 | 为何不阻断 |
|---|---|---|
| O-1 | source-filter`:21`依赖helper`:13`的载荷count屏障 | 当前因果成立，直接读取前已有真实屏障；不要求重复poll同一事实。 |
| O-2 | r7五轮非自然teardown；停服命令/时刻及全机独占清单未在原日志封存 | 227个完整成功id、零x、退出0独立成立；折扣生命周期与操作归因的证据强度，不抹掉用例结果。 |
| O-3 | r7全量8.6—14.1m，与旧绿轮1.5m差异大 | 时长实据保留，原因不作已证判断；无新的时长判据被放宽，无用例重试痕迹，不能单凭差值判功能缺漏。 |
| O-4 | `.err.txt`缺件，stderr合入主txt | 原始错误流可见，属于证据包装/措辞差异，无需拆日志来“修”代码。 |
| O-5 | `D:/tmp/r5-node-final.txt`曾1022/1/1：sessions`:105`用例、`:112`期望awaiting实得verifying；其后final2为1023/0/1 | 是既有同平台登录轮询状态窗口的真实风险；本审全量和r7-node全量均0 fail，且该测试/实现非五文件差异。此轮无node红态需要豁免；以后若当轮红仍照红记录，不能凭此观察永久放过。 |

O-5对应原日志本审直接读取ASCII断言差异与末行；未把一审对其“偶发”的用词直接当证据。EPERM已列R2阻断，未降成观察。

## 五项逐条表态与写集

1. **功能完整：未满足本轮完整出口。** 三处spawn、两处restart、artist-groups顺序和来源三处等待都已落地，目标不变、覆盖未删，历史及本审用例有实际证据；唯独本审完整e2e出口仍红，R2 OPEN。
2. **模块化：本增量满足。** 导出接口与职责不变，未新增extends或状态持有者；实例收集器不变，428件代码超限0，五件均≤20000B。
3. **禁止补丁套补丁：满足。** 修改落于原用例等待位置，无旁路文件、兼容层或第二业务实现，六项逆向精确还原。
4. **禁止给不存在的东西加判定：满足。** 等的都是既有调用产生的事实；没有新增公开面/不可达分支，optional chaining缺值仍不能匹配目标。
5. **必须留下良好的修改空间：满足。** 既有断言目标与数组内容保留；artist-groups原count行移动而非复制；没有因写法统一再增加一套等待或重复常量。

本审手工只新建本报告，并在获准的TEMP落运行日志/runner产物；没有改spec、产品码、配置、ledger、AGENTS、HANDOFF或hooks，没有Git写操作。获准测试会按既有fixture刷新其截图产物，未手改这些产物，也未为消除EPERM删除或放宽任何文件访问设置。487件候选前后SHA完全一致。

**增量判定：J2—J4通过，J6未发现新阻断；一审r4两项代码阻断闭合；J1的二审r2 R2未闭合。FAIL/1。**
