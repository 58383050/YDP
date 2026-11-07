结论：FAIL

# B03 / M3 r17e 独立二审

本轮唯一阻断为 **SR-M3-R17E-B01：当前代码注释仍把正文读取指向错误行号**。本轮用户明确要求四文件行号“错一处即阻断”，因此不沿用一审 N2 及前轮二审对此注释的非阻断级别。不是发现了新的功能回归。

上一轮 SR-M3-R17D-B01 已闭合：`query.js:72` 删除 `counts.shown`；保留 `counts.total`，两个测试仍读它。本席独立构建与实跑为 build exit 0、Node 277/277、按钮 E2E 20/20、smoke 1/1。全量返回键扫描没有确认本批新引入的无读者**公开返回面**；局部测试样本、框架样式对象、基线保留键均在下文逐键解释。

## 0. 阻断与可复现证据

**文件位置：**候选第 1145 行（§4 的 `src/server/platform/http-get.js` 代码块第 61 行）；镜像 `src/server/platform/http-get.js:61`。

**现象：**当前注释写“仅在本文件 :13 fetch 成功、:27 res.text() 成功后执行”，但 :27 是 `return {`，真正的 `await res.text()` 在 :25。代码块里的这句话没有历史限定。候选第 5680 行如实登记了该错误，却没有消除当前候选中的错误引用。

**违反：**第 5 项（同一位置事实在代码和数字注释中重复表示，删行后需要联动修改且已失同步），并直接违反本轮第 5 项必做实测的硬门槛“错一处即阻断”。未认定第 1 项功能失败；实际计时/异常行为通过测试。严重性来自本轮明确门槛，不能用既有审核报告的非阻断结论代替当前指令。

**可复现命令（PowerShell，node 读字节切行）：**

~~~powershell
@'
const fs = require('node:fs');
const p = 'D:/tmp/b03r17e-sr-01/src/server/platform/http-get.js';
const l = fs.readFileSync(p, 'utf8').split('\n');
console.log('splitLines=' + l.length + ' LF=' + (l.length - 1));
for (const n of [13, 25, 27, 61]) console.log(n + '|' + l[n - 1]);
'@ | node
~~~

输出（exit 0）：

~~~text
splitLines=66 LF=65
13|      res = await fetch(url, { signal: controller.signal, redirect: 'follow' });
25|      await res.text();
27|      return {
61|// 调用前提由上游保证：仅在本文件 :13 fetch 成功、:27 res.text() 成功后执行，两参均已是
~~~

**必须整改：**回到既有注释职责，删除注释中的硬编码行号并保留前置条件语义。无需新文件、补偿校验或业务改动。本席不执行整改、不落产品代码。该项本轮不再列作非阻断。

## 1. 候选绑定、镜像与只读边界

| 项目 | 本席实测 |
| --- | --- |
| 候选 | artifacts/B03/candidates/m03-plan.c74bc0d7.md |
| SHA256 | c74bc0d777906a6fea2693315c2ed5ae8fbf1cf3940fb56f7a12c1dd7353000b |
| 字节 | 356065 |
| split行数 / LF | 5724 / 5723；CR=0，UTF-8无BOM |
| 候选层 m03-plan.* | 1，仅 m03-plan.c74bc0d7.md |
| 镜像 | D:/tmp/b03r17e-sr-01 |
| 镜像来源 | git ls-files -z：459 个跟踪文件；不复制仓库 dist/；以§4自抽的35块覆写 |
| 依赖 | node_modules目录联接至仓库既有依赖；未安装依赖 |
| 审核身份 | 本会话独立只读二审；未调用子代理、未另起GPT会话 |
| 开工 git status --porcelain -- src tests | 空字符串，0字节 |

初始化与扫描脚本、机器数据、日志只写 `D:/tmp/b03r17e-sr-tools/`；镜像只写 `D:/tmp/b03r17e-sr-01/`。仓库唯一授权新增物是本报告。未改仓库 src/tests、候选或既有报告；未提交 Git；未访问禁止的存档 tag、旧工程或生产凭据。

候选只按章节/行范围切片阅读，没有一次整文打印。行号使用 node 字节解码后 `split('\n')`；HEAD 由 node `execFileSync('git',['cat-file','blob',…])` 读 Buffer，未使用 PowerShell 管道计数。

## 2. 三向字节（35/35）

§3 表头写 **195726 B**。本席分别解析 §3 的 35 行、抽取 §4 的 35 个块（LF、无 BOM），再读取新镜像实际文件，逐项比较字节和 SHA256：**35/35 全等、表外块 0、缺块 0**。下表每行“三方”指表格 / 抽块 / 磁盘都相等。

逐行求和（不是用上一轮总数减差值代替）：

~~~text
4480 + 5678 + 4752 + 6665 + 2982 + 6658 + 4315 + 2696 + 2796 + 475 + 1803 + 4153 + 2347 + 2508 + 3622 + 1504 + 1210 + 755 + 10550 + 873 + 1305 + 997 + 6326 + 10570 + 7943 + 9338 + 4742 + 4156 + 2482 + 6903 + 20300 + 17287 + 3652 + 22593 + 6310 = 195726
~~~

另独立解析 r17d 二审 §2 的 35 行哈希表，重算其和为 195749 B。34 行与当前一致，唯一差异为 query.js：3645 → 3622（−23 B），所以 **195749 − 23 = 195726**，与上面独立逐行求和及候选表头一致。旧表是历史对照，不作为当前字节的替代证据。

| 文件 | §3/§4/镜像字节 | SHA256（三方一致） | 三方 |
| --- | --- | --- | --- |
| src/server/account-health/faults.js | 4480 | 2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30 | 相等 |
| src/server/account-health/human-actions.js | 5678 | 87d728e37886d927548e69575950a8406efac6f2f859367c8a02e91733c44b14 | 相等 |
| src/server/account-health/probe-plan.js | 4752 | c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6 | 相等 |
| src/server/account-health/probe-runner.js | 6665 | 2e7d6e9a29549a5b4e5939e4c23120fb7a68d5f2e1091b5e0c2ba6a7e21d7d17 | 相等 |
| src/server/account-health/probe-verdict.js | 2982 | 1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527 | 相等 |
| src/server/account-health/repository.js | 6658 | 15eda3ebc24d977a9df1f6393818526058dd52289d4d474a754dd745174b2ed4 | 相等 |
| src/server/account-health/routes.js | 4315 | 3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423 | 相等 |
| src/server/platform/http-get.js | 2696 | aba85fd709a67fdf0e96d7eec927213949f84ab20322fd973d66b35a6265fd7c | 相等 |
| src/server/platform/profile.js | 2796 | 6abf2d35f230ff22a2f4520c6510f45ba775ef97ff3b8f84c43c38ce1fab0bec | 相等 |
| src/server/platform/sessions.js | 475 | 11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4 | 相等 |
| src/server/artist-panel/stream.js | 1803 | 9d8c6cd43a9be19c13f19b0cc9d666df7ce5f7442482880ef16433c569bd7ea5 | 相等 |
| src/server/http.js | 4153 | 71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8 | 相等 |
| src/server/db/migrations/006_account_health_columns.sql | 2347 | 0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3 | 相等 |
| src/server/main.js | 2508 | f7841a7e508970c4786018585ef98f11ebcf78734083817dd45c112ccdab82b4 | 相等 |
| src/server/artist-panel/query.js | 3622 | 00ec9034d99ee23e8c6f319449c43e41ebc9c06c9d41177dbac9c470e7b4c18f | 相等 |
| src/server/artist-panel/routes.js | 1504 | 77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2 | 相等 |
| src/server/config.js | 1210 | f146bf1f8e0c2220a9d9a8b2f7bc38ab883506fa7ac5bb70b7d41286da83880c | 相等 |
| src/web/shell/tokens.json | 755 | e0ec7276a73b31cf8bfee3e6041a6d73652e06e94e38ef2d89e77a9ef9ea7312 | 相等 |
| src/web/artist-panel/SourceButtons.vue | 10550 | 204d025f0bf4260a84c0e09b9fe3e255f0d3438d6a77386288ee348b86d1bd71 | 相等 |
| src/web/App.vue | 873 | 2b6240a0c684200d21e7e859bbbf4da79cd8046d8a0d8c6a3582bc7d6a14cb4c | 相等 |
| src/web/main.js | 1305 | 59ed513e9ede360fe8ee84e5e5dfdf0a6c6168c97a8fd01f3b81827a8656ebef | 相等 |
| playwright.config.js | 997 | 6f882796550ff722cd0aa583a66314d6f694961c92f76dc621d27d6b2aaac7ad | 相等 |
| tests/unit/account-health/probe-plan.test.js | 6326 | fa3a3c2b36f1d53c6cf1416f086a43889d85cc20d020f6140d3f6ac5523c6980 | 相等 |
| tests/unit/account-health/probe-verdict.test.js | 10570 | 190fd27ac85e16412be2cd32bdb9b49f78258ad30b2b5781c958e5e05cd8b6d1 | 相等 |
| tests/unit/account-health/faults.test.js | 7943 | ef6807028e81995b0c7173b64ea4abfc9da5894d8db494135d0b01d34d8db388 | 相等 |
| tests/unit/account-health/human-actions.test.js | 9338 | 87170b7b8fbf4e7c4393639cd603ec442561a3475b39d331663f38e4f2271c69 | 相等 |
| tests/unit/account-health/dependency-direction.test.js | 4742 | 3df0e97b3ee5b19b5fc347c9fa6866f74b5becfa09b49e084b50b1efe033bea5 | 相等 |
| tests/unit/platform/egress-whitelist.test.js | 4156 | 33b60b8be6342cdd6c976521bed52eeb21ce9951fda03d24eb8ccd347e7a8063 | 相等 |
| tests/unit/server/config.test.js | 2482 | 36c7ad2884c3a2592a9346423edfffdb009482490038d4fa399f41d363f146a1 | 相等 |
| tests/integration/account-health/_fixture.js | 6903 | 810de23ce58c1d662a6a22a73338ed4ff00e61c9b24bcb2ed5f830894d21266d | 相等 |
| tests/integration/account-health/runner.test.js | 20300 | 19171d07c0e6a8651e36c17acad008360972d8d5d2016611c5cc1efc9ba27b9b | 相等 |
| tests/integration/account-health/actions.test.js | 17287 | 6902c29434b29ae4087dff29394c28c2340afd184ce7f27c55e9276981a6548e | 相等 |
| tests/integration/account-health/sse.test.js | 3652 | f2e2985438398f8c0e8635601464efa3d3b83e0c68017e247b511815b6d3c46f | 相等 |
| tests/e2e/account-buttons.spec.js | 22593 | cfa9b8b4cb36716078c49335644ec3108bf23e28ae1be975ef6d0c9f4ce93487 | 相等 |
| tests/e2e/fixtures/m3-env.js | 6310 | 58fc13e94192a9bd0c52b4f531830f7500fdc6613bdd4d54c7c3a7b5a757b6b4 | 相等 |

query.js 当前 `split('\n')` 长度 74、LF 73；`shown` 全文命中 0，整个 src/tests 82 文件也为 0。http-get.js 2696 B，全文字面 `body` 命中 0。两个已知清零点只是全量扫描的一部分。

## 3. 四条规定命令的独立实跑

工作目录为新镜像；node 直调，未用 npx。四条都来自本轮现场输出，不沿用候选历史日志。

### build

`node node_modules/vite/bin/vite.js build` — **exit 0**

~~~text
transforming...
✓ 84 modules transformed.
rendering chunks...
computing gzip size...
../../dist/web/index.html                   0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 7.24s
~~~

### unit

`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` — **exit 0**

~~~text
✔ 配置路径是目录时不静默回退默认配置 (4.6479ms)
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6021.2123
~~~

### account

`node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list` — **exit 0**

~~~text
  ok 18 [chromium] › tests\e2e\account-buttons.spec.js:352:1 › 184 详细记录入口为真实可点控件、点击可见该账号故障记录（r4 / SR-M3-B06） (441ms)
  ok 19 [chromium] › tests\e2e\account-buttons.spec.js:371:1 › 144 账号记录无权威主页字段时左键面不产生任何链接、不输出本机伪造主页 URL（r6 / B12 已登记移交） (460ms)
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (419ms)

  20 passed (12.7s)
~~~

### smoke

`node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list` — **exit 0**

~~~text

Running 1 test using 1 worker

  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (420ms)

  1 passed (3.1s)
~~~

构建产生镜像自身的 `dist/web`；未复制仓库 dist，也未把旧页面作为验收页面。build stderr 是 Vuetify/Sass 弃用警告；E2E stderr 是 NO_COLOR/FORCE_COLOR 提示。**两轮按钮E2E及smoke各自均首跑成功，未出现browserType.launch启动竞态。收尾读回发现镜像变为空目录后，从同一哈希候选重建指定镜像，四条命令整体重跑一次；本节贴重建后的末段。原第一轮日志另存run1.json，结论相同。**

初始化未完成时的一次辅助 build 调用因依赖联接尚未创建而 MODULE_NOT_FOUND（exit 1），没有计作上述规定命令的验收结果；镜像初始化及三向核验完成后才重新执行并得到上述 exit 0。辅助插桩首次把 Windows 绝对路径作为 --import specifier，因 URL scheme 被拒绝；改用 file:/// 后辅助 277 条也 exit 0。两次均是审核脚本调用问题，未修改候选解决；失败记录保留在会话及临时证据中。

## 4. 第 4 项全量重扫：口径与完整零读者清单

自写 `scan.cjs` 使用既有 @babel/parser：覆盖候选全部 **35 文件**，其中 33 个 JS/Vue 脚本解析，SQL 与 JSON 两个数据文件不含 JS return，单独登记。读者语料为 src/tests 的 **82 文件**，其中 JS/Vue 可解析模块 **74**；额外解析 Vue 模板表达式，识别成员访问、可选成员访问、字符串下标和对象解构，写入左值不当成读取。

严格“直接 return 对象及 resolve 对象，只数该层键”口径为 **60 对象 / 214 命名键 / 10 spread**。另纳入隐式箭头返回、返回数组内路由对象及嵌套 event/health/audit/tooltip 等，合计 **86 对象 / 282 命名键 / 16 spread**（两组是包含关系，不能相加）。同一位置第几层分别列出。调用参数对象不因处于 return 调用表达式内就误算为返回对象。

下方附完整 282 键清单。S/T 是全语料同名静态读取次数，**只用于定位，绝不等于同源对象读者**。本席再沿定义、参数、返回接收变量、HTTP JSON 读取及 Vue 绑定人工归属。特别排除了 assert.ok、HTTP请求 body、hoverNames返回值等同名对象。

为核验误归属，另用 node registerHooks 在加载时给同一批返回对象加 Proxy（内存变换，镜像落盘字节不变），独立执行 277 条。D 的 S/T/J 是本次同源对象运行读取次数/JSON序列化次数；spread拷贝和序列化不自动算业务消费，D=0也不把未执行分支判成死面。HTTP 序列化后身份断开，继续人工核到 JSON 接收端；例如字段用于快照比较，是测试断言消费，纯出站序列化则不是。

### 4.1 真实零读者及局部对象，逐键定性

| 键/位置 | 同源产品/测试读者 | 本批归属与独立依据 | 定性 |
| --- | --- | --- | --- |
| query.js:56 selected | 0 / 0 | HEAD:query.js:19已有；候选5562明确写“主控r13b裁定保留”并移交B03-01；实际读取body?.selected属于请求体，不是该行对象 | 非阻断：M2基线＋明确保留裁定 |
| query.js:57 formerNames | 0 / 0 | HEAD:20已有；候选5563明确与platformNames一并保留；names.formerNames是hoverNames输入，不是行输出读者 | 非阻断：M2基线＋明确保留裁定 |
| query.js:58 platformNames | 0 / 0 | HEAD:21已有；候选5563文字精确覆盖本键，且说明消费方尚在B03-01/B03-03 | 非阻断：M2基线＋明确保留裁定 |
| tests/unit/account-health/probe-verdict.test.js:32 obs().ok | 0 / 0；Proxy made47/read0 | 本批新增的文件内局部样本构造函数，未导出；结果只送classifyObservation，不是组件/API/注入服务公开返回面；同名两处obs.ok测试读取来自httpGet，不能冒充本样本读者 | 非阻断：局部测试样本的语法命中，不能写成TEST_ONLY读取或“分类器读ok” |
| 同文件:38 obs().body | 0 / 0；Proxy made47/read0 | 同为本批局部测试样本；:57、:157刻意给空正文/伪用户名头像正文，:158-159断言成功且分类器不得读body，是不依赖正文的反例刺激，不要求读取它 | 非阻断：局部负样本，不是公开返回能力；不得删掉负样本的验收意义 |

上述五个逻辑键是本次归属后无结果读者的完整集合（含两个明确排除的局部样本键）。**新增无读者公开返回键：0。**前三键的裁定文字已在当前候选5562/5563逐字核到，HEAD三行亦自读字节核到；不是用一审 PASS 推定裁定存在。两项局部样本是本批新增，但符合本轮允许列明的“局部对象扫描误报”类型；没有把它们谎报为产品消费或测试读取。

### 4.2 静态零成员命中的六个 CSS 键（逐键排除误报）

| 返回键/定义行（SourceButtons.vue） | JS成员 S/T | 实际消费 | 定性 |
| --- | --- | --- | --- |
| --sb-dark-bg :98 | 0/0 | cssVars→模板:2的:style；CSS:203 var(--sb-dark-bg) | 非阻断：Vue样式对象 |
| --sb-dark-text :99 | 0/0 | CSS:204/:230 | 非阻断：Vue样式对象 |
| --sb-light-text :100 | 0/0 | CSS:255/:266 | 非阻断：Vue样式对象 |
| --sb-light-surface :101 | 0/0 | CSS:254/:265 | 非阻断：Vue样式对象 |
| --sb-border-light :102 | 0/0 | CSS:225/:242/:252/:263/:272 | 非阻断：Vue样式对象 |
| --sb-border-dark :103 | 0/0 | CSS:229 | 非阻断：Vue样式对象 |

这些键是当前DOM样式输入，有框架/CSS消费者，不是无读者的公开服务返回面。模板中的 label/secondary/tooltip/issues/manual、data中的detailOpen/actionError已在模板表达式中检出，不能仅因script AST未写this读取就判零。buttonStyle/dotStyle的border/color/backgroundColor/width/height由模板:14/:23的:style消费，DOM断言验证；它们同样不要求有同名JS成员访问。

### 4.3 TEST_ONLY 与间接测试读取（登记，不冒充产品消费）

| 返回面 | 产品读取 / 测试读取 | 本席核到的真实测试落点 | 定性 |
| --- | --- | --- | --- |
| counts / counts.total | 0 / 2 个静态落点 | identity/schema-negative.test.js:74/:93，均只读total | TEST_ONLY，非阻断；测试文件与HEAD字节相同 |
| decideAction.hideButton | 0 / 1 个静态落点 | human-actions.test.js:30；产品隐藏靠SourceButtons.vue:110的state | TEST_ONLY，非阻断；HANDOFF §10已有M5登记，未新增消费者 |
| decideAction.event / event.action | 0 / event 3处；action 2处 | human-actions.test.js:34/:77/:84；77是noop无事件断言，34/84读action | TEST_ONLY，非阻断 |
| recordTrusted404.issue / created | 0 / 有 | faults.test.js:38读issue；:37/:80等读created；其余返回分支同一返回契约 | TEST_ONLY，非阻断 |
| initialPlan等计划的anchorAt/lastVerdict/pending/version | 业务直接读部分为0；存在测试/读回断言 | probe-plan.test.js:36/:39/:54/:65/:66/:78等；human-actions.test.js:115；runner持久化读回断言；字段逐个见附表 | TEST_ONLY/持久化契约，非阻断；复制或JSON落盘本身不当结果消费 |
| runProbe.skipped；checkArchivedAccounts.decisions/traces/intervalMs | 0 / 各有读取 | runner.test.js的冷却及560用例；decisions还做完整数组对象比较 | TEST_ONLY，非阻断；调度仍明确移交B04 |
| createProbeRunner返回3方法；services.runner | 当前产品调度读取0；测试读取存在 | runner/action/E2E夹具真实调用，方法分别静态T26/T18/T1；services.runner静态T45 | TEST_ONLY，非阻断；没有臆造B04产品消费者 |
| query行name/status/pendingArchive | 0 / 各1处同源测试落点 | identity/routes.test.js:188/:189；identity/repository.test.js:163 | TEST_ONLY，非阻断，M2既有返回形状 |
| stream.subscriberCount / close | 产品调用待核路径不作为依据；测试读取存在 | sse.test.js:69读subscriberCount，:33/:58调用close | TEST_ONLY，非阻断 |
| httpGet.ok | 0 / 2处同源静态落点 | runner.test.js:339/:367；Proxy在:27返回上实际读2次；不是assert.ok | TEST_ONLY，非阻断；同函数各返回分支共用观测形状 |
| getFaultState.events[].id / at | 产品结果读取未见；测试快照比较2次 | actions.test.js:281生成before.faults快照，:299把真实读回JSON与before.faults比较；事件id/at在该整体比较中参与断言 | TEST_ONLY（间接），非阻断；区别于仅发送JSON但接收端不读字段 |
| action HTTP响应state/version/nextDueAt及faults端点 | 产品只消费其必要反馈，其余有测试读者 | actions.test.js实际HTTP r.body.* / g.body.faults断言；完整字段落点见附表 | TEST_ONLY键非阻断；不把无接收者的出站序列化当消费 |

逐 return 表仍分开列出每个分支。函数同一结果契约已有读取代码时，不因某次固定测试输入只走另一分支就机械删掉该分支同名键；例如runProbe的record和httpGet的ok。Proxy仅辅助核归属，不以覆盖率代替静态调用契约。

### 4.4 已删除面与其余结构计数

httpGet三返回无body；deliverResult两返回仅voided/record、无faults/audit；query health只有state/faults、无lastVerdict；decideAction两个event只有action、无at/version；counts只有total、无shown。没有为这些键补造消费者。

本席AST重算导出为 **50具名声明＋2重导出＋3 default = 55面**；tokens真实叶子 **19**；loadConfig返回 **6键**（host/port/dataDir/dbFile/libraryRoot/staticRoot）。本轮唯一代码变化是删query一行中的23字节，无新增声明、参数、导入或导出。其余34块由三向字节及历史表对照验证不变。这些计数是本轮重算，不抄一审计数。

## 5. 四文件行号逐处表

下表是消除文件归属歧义后的 **63组引用场景**，每组保留候选位置；重复出现的同一行仍单列。简写 :24/:27/:47、:46/:47、:45-47、:14-23、:52-57、:63-65、:72 全部由node读取镜像字节打印原文。表中历史删除动作、明确“原”字段及r16探针仅核历史自洽，不假称当前对应行仍有被删字段；HEAD引用另读取HEAD字节，不拿当前M3行号机械偏移。

先核行数守恒：

| 文件 | split行数（含末空行） | LF |
| --- | --- | --- |
| src/server/platform/http-get.js | 66 | 65 |
| src/server/account-health/probe-runner.js | 127 | 126 |
| src/server/account-health/human-actions.js | 97 | 96 |
| src/server/artist-panel/query.js | 74 | 73 |
| HEAD:src/server/artist-panel/query.js | 37 | 36 |

候选中“r17删除lastVerdict :47”属于删除动作的旧目标位置，当前:47是faults，表中没有把它说成现行lastVerdict。首部/§3个别地方缺少“原”字属于历史描述精度，另登记；**当前代码注释直接声称:27是res.text()，则与字节不符，B01阻断。**

| 候选行 | 镜像/HEAD 文件:行 | node打印原文 | 逐处判定 |
| --- | --- | --- | --- |
| 3 | src/server/artist-panel/query.js:72 | `72&#124;  return { artists, counts: { total: rows.length } };` | 当前，shown 已删、total 保留 |
| 6 | src/server/platform/http-get.js:25 | `25&#124;      await res.text();` | 当前正文读取；同句原 :22/:36/:46 为删除前 return 末键，历史自洽 |
| 7 | src/server/account-health/probe-runner.js:56,59,60 | `56&#124;    repo.putFaultState(prevFaults, faults);`<br>`59&#124;    publish({ kind: 'account-health', accountId, change: verdict, at: nowMs });`<br>`60&#124;    return { voided: false, record };` | 当前落库、publish、返回形状相符 |
| 8 | src/server/artist-panel/query.js:46-47 | `46&#124;            state: rec.state,`<br>`47&#124;            faults: openFaultsByAccount.get(account.id) ?? [],` | r17 删除动作定位为历史 :47；当前两键 state/faults 相符 |
| 9 | src/server/account-health/human-actions.js:19,34 | `19&#124;    return { next, event: { action: 'disable' }, hideButton: true };`<br>`34&#124;  return { next, event: { action: 'normal' }, hideButton: false };` | 当前两个 event 均只有 action |
| 12 | src/server/artist-panel/query.js:56-59 | `56&#124;      selected: repo.isSelected(artist.id),`<br>`57&#124;      formerNames: names.formerNames,`<br>`58&#124;      platformNames: names.platformNames,`<br>`59&#124;      accounts,` | r17c 勘误记录：旧57/58/59→当前56/57/58，当前59是accounts |
| 13 | src/server/artist-panel/query.js:47-48 | `47&#124;            faults: openFaultsByAccount.get(account.id) ?? [],`<br>`48&#124;          },` | r17d 勘误记录：当前47为faults，48为闭括号 |
| 17 | HEAD:src/server/artist-panel/query.js:17-21 | `17&#124;      name: repo.currentName(artist.id),`<br>`18&#124;      status: artist.status,`<br>`19&#124;      selected: repo.isSelected(artist.id),`<br>`20&#124;      formerNames: names.formerNames,`<br>`21&#124;      platformNames: names.platformNames,` | 历史错误17—19已明确否定；HEAD19/20/21实测正确；旧M3 57/58/59属r15/r16时点 |
| 21 | HEAD:src/server/artist-panel/query.js:19-21 | `19&#124;      selected: repo.isSelected(artist.id),`<br>`20&#124;      formerNames: names.formerNames,`<br>`21&#124;      platformNames: names.platformNames,` | 基线引用正确，三个分项19/20/21也在该范围 |
| 25 | src/server/account-health/probe-runner.js:39 | `39&#124;      const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind });` | appendVoidedAudit当前39；human-actions.test:34/77/84及:64-69是测试引用，不冒充产品行 |
| 26 | HEAD:src/server/artist-panel/query.js:19-21 | `19&#124;      selected: repo.isSelected(artist.id),`<br>`20&#124;      formerNames: names.formerNames,`<br>`21&#124;      platformNames: names.platformNames,` | 基线三字段引用正确 |
| 121 | src/server/artist-panel/query.js:72 | `72&#124;  return { artists, counts: { total: rows.length } };` | 当前删shown，行号不变；测试74/93另读schema-negative文件 |
| 125 | src/server/platform/http-get.js:9,25,45-47 | `9&#124;  const timer = setTimeout(() => controller.abort(), timeoutMs);`<br>`25&#124;      await res.text();`<br>`45&#124;  } finally {`<br>`46&#124;    clearTimeout(timer);`<br>`47&#124;  }` | 当前timer/text/finally正确；原22/36/46及r16读取探针40/29仅历史，不冒充现行键 |
| 126 | src/server/account-health/probe-runner.js:45,48,51,56,59-60 | `45&#124;    let faults = prevFaults;`<br>`48&#124;      faults = resolveIssue(faults, { issue: sharedIssueId({ accountId, kind }), at: nowMs });`<br>`51&#124;      faults = recordTrusted404(faults, { accountId, kind, at: nowMs, trusted: true }).state;`<br>`56&#124;    repo.putFaultState(prevFaults, faults);`<br>`59&#124;    publish({ kind: 'account-health', accountId, change: verdict, at: nowMs });`<br>`60&#124;    return { voided: false, record };` | 当前局部faults/落库/publish/return全部对应；r16 :60.faults为删除前探针 |
| 127 | src/server/artist-panel/query.js:46-47 | `46&#124;            state: rec.state,`<br>`47&#124;            faults: openFaultsByAccount.get(account.id) ?? [],` | 当前投影state/faults正确；r16 :45.lastVerdict是旧探针；SourceButtons.vue:119/126另有文件归属 |
| 128 | src/server/account-health/human-actions.js:19,34 | `19&#124;    return { next, event: { action: 'disable' }, hideButton: true };`<br>`34&#124;  return { next, event: { action: 'normal' }, hideButton: false };` | 当前两个event仅action；同位置at/version探针明确属于r16历史 |
| 136 | src/server/account-health/human-actions.js:47 | `47&#124;  return { applied: true, record: decided.next };` | 原:47的event删除历史自洽；当前无event；测试34/77/84不是产品引用 |
| 137 | src/server/account-health/probe-runner.js:39,41 | `39&#124;      const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind });`<br>`41&#124;      return { voided: true, record };` | 原41.audit删除记录自洽，当前41仅voided/record；39落审计不变 |
| 138 | HEAD:src/server/artist-panel/query.js:19 | `19&#124;      selected: repo.isSelected(artist.id),` | 基线selected引用正确 |
| 201 | src/server/account-health/probe-runner.js:77 | `77&#124;    const { verdict, reason } = classifyObservation(obs, { platform, accountUid, baseUrl });` | r9回归链历史；classifyObservation调用当前仍77，源语句相符 |
| 227 | src/server/account-health/probe-runner.js:108-118 | `108&#124;      try {`<br>`109&#124;        const url = homepageUrl(acc.platform, acc.accountUid, baseUrl);`<br>`110&#124;        const obs = await fetchGet(url);`<br>`111&#124;        const { verdict } = classifyObservation(obs, {`<br>`112&#124;          platform: acc.platform,`<br>`113&#124;          accountUid: acc.accountUid,`<br>`114&#124;          baseUrl,`<br>`115&#124;        });`<br>`116&#124;        if (verdict === 'success') decisions.push({ accountId: acc.accountId, action: 'unarchive' });`<br>`117&#124;        else traces.push({ accountId: acc.accountId, verdict });`<br>`118&#124;      } catch (err) {` | 当前try主体至catch入口，出处只归fill plan，不扩写GM-239 |
| 304 | src/server/account-health/human-actions.js:19,34 | `19&#124;    return { next, event: { action: 'disable' }, hideButton: true };`<br>`34&#124;  return { next, event: { action: 'normal' }, hideButton: false };` | §3处置列event收窄位置相符 |
| 306 | src/server/account-health/probe-runner.js:56,59-60 | `56&#124;    repo.putFaultState(prevFaults, faults);`<br>`59&#124;    publish({ kind: 'account-health', accountId, change: verdict, at: nowMs });`<br>`60&#124;    return { voided: false, record };` | §3处置列落库/publish/返回位置相符 |
| 317 | src/server/artist-panel/query.js:46-47 | `46&#124;            state: rec.state,`<br>`47&#124;            faults: openFaultsByAccount.get(account.id) ?? [],` | §3描述r17删除动作；当前47为faults。缺“原”字的历史表述精度另登记，不把现行47说成lastVerdict |
| 4878 | src/server/platform/http-get.js:41 | `41&#124;      redirectedOffDomain: !sameOrigin(url, res.url),` | 唯一sameOrigin调用位置相符 |
| 5480 | src/server/account-health/human-actions.js:7,39,54,85,94 | `7&#124;export function decideAction(record, action, { nowMs, hasOpenFault = false } = {}) {`<br>`39&#124;export function commitAction(record, action, { nowMs, hasOpenFault, save }) {`<br>`54&#124;export function applyProbeResult(record, result, { nowMs } = {}) {`<br>`85&#124;export function recoverByProbe(record) {`<br>`94&#124;export function autoCheckPaused(record, nowMs) {` | 导出表列的是函数及测试消费者；:53为测试调用定位，不是human-actions.js:53函数体 |
| 5482 | src/server/account-health/probe-runner.js:17,65,23,100 | `17&#124;export function createProbeRunner({ repo, clock, publish, baseUrl, fetchGet = httpGet }) {`<br>`65&#124;  async function runProbe({ accountId, platform, accountUid, kind = HOMEPAGE_FAULT_KIND }, ctx = {}) {`<br>`23&#124;  function deliverResult(`<br>`100&#124;  async function checkArchivedAccounts(archivedAccounts, ctx = {}) {` | 工厂/方法定义核实；消费列runner:147/183/165属于runner.test，不属产品runner行 |
| 5486 | src/server/account-health/probe-runner.js:73,110 | `73&#124;    const obs = await fetchGet(url);`<br>`110&#124;        const obs = await fetchGet(url);` | httpGet导出表的产品消费方明确写probe-runner:73,110，两处均fetchGet |
| 5525 | src/server/platform/http-get.js:14-23 | `14&#124;    } catch (err) {`<br>`15&#124;      return {`<br>`16&#124;        ok: false,`<br>`17&#124;        status: 0,`<br>`18&#124;        finalUrl: url,`<br>`19&#124;        redirectedOffDomain: false,`<br>`20&#124;        errorKind: err?.name === 'AbortError' ? 'timeout' : 'connection',`<br>`21&#124;        headers: { accountUid: '', pageKind: '', isHomepage: false, requiresLogin: false, retryAfter: '' },`<br>`22&#124;      };`<br>`23&#124;    }` | fetch catch范围正确 |
| 5526 | src/server/platform/http-get.js:24-36 | `24&#124;    try {`<br>`25&#124;      await res.text();`<br>`26&#124;    } catch (err) {`<br>`27&#124;      return {`<br>`28&#124;        ok: false,`<br>`29&#124;        status: res.status,`<br>`30&#124;        finalUrl: res.url,`<br>`31&#124;        redirectedOffDomain: false,`<br>`32&#124;        // abort 打断正文读取同属超时路径（timeout），不降级为 read_failed；其余读错误保持 read_failed。`<br>`33&#124;        errorKind: err?.name === 'AbortError' ? 'timeout' : 'read_failed',`<br>`34&#124;        headers: collectHeaders(res.headers),`<br>`35&#124;      };`<br>`36&#124;    }` | text try/catch范围正确 |
| 5527 | src/server/platform/http-get.js:52-57 | `52&#124;    accountUid: headers.get('x-account-uid') ?? '',`<br>`53&#124;    pageKind: headers.get('x-page-kind') ?? '',`<br>`54&#124;    isHomepage: headers.get('x-homepage') === '1',`<br>`55&#124;    requiresLogin: headers.get('x-requires-login') === '1',`<br>`56&#124;    // 151：保留平台明确 Retry-After，随观察记录传到探活排期；不做产品判定，只采集。`<br>`57&#124;    retryAfter: headers.get('retry-after') ?? '',` | 五个header字段与??位置正确 |
| 5528 | src/server/platform/http-get.js:41,63-65 | `41&#124;      redirectedOffDomain: !sameOrigin(url, res.url),`<br>`63&#124;function sameOrigin(a, b) {`<br>`64&#124;  return new URL(a).origin === new URL(b).origin;`<br>`65&#124;}` | sameOrigin定义及调用正确；被删catch属历史 |
| 5530 | src/server/account-health/probe-runner.js:27,66,101 | `27&#124;    const nowMs = ctx.nowMs ?? now();`<br>`66&#124;    const sentAt = ctx.nowMs ?? now();`<br>`101&#124;    const nowMs = ctx.nowMs ?? now();` | 三处ctx.nowMs??now()正确 |
| 5531 | src/server/account-health/probe-runner.js:105 | `105&#124;      if (!isArchivedCheckDue(acc.lastCheckedAt ?? 0, nowMs)) {` | lastCheckedAt??0正确 |
| 5532 | src/server/account-health/probe-runner.js:108-119 | `108&#124;      try {`<br>`109&#124;        const url = homepageUrl(acc.platform, acc.accountUid, baseUrl);`<br>`110&#124;        const obs = await fetchGet(url);`<br>`111&#124;        const { verdict } = classifyObservation(obs, {`<br>`112&#124;          platform: acc.platform,`<br>`113&#124;          accountUid: acc.accountUid,`<br>`114&#124;          baseUrl,`<br>`115&#124;        });`<br>`116&#124;        if (verdict === 'success') decisions.push({ accountId: acc.accountId, action: 'unarchive' });`<br>`117&#124;        else traces.push({ accountId: acc.accountId, verdict });`<br>`118&#124;      } catch (err) {`<br>`119&#124;        traces.push({ accountId: acc.accountId, error: String(err?.message ?? err) });` | 候选108-118覆盖try到catch入口；119实际留痕，证据未声称catch体全在118 |
| 5533 | src/server/artist-panel/query.js:24,27,47 | `24&#124;      const list = openFaultsByAccount.get(f.accountId) ?? [];`<br>`27&#124;      list.push({ issue: f.issue, kind: f.kind, detail: detailByIssue.get(f.issue) ?? '' });`<br>`47&#124;            faults: openFaultsByAccount.get(account.id) ?? [],` | 三处get()的??数组/空串正确 |
| 5540 | src/server/account-health/human-actions.js:42-45 | `42&#124;  try {`<br>`43&#124;    save(decided.next);`<br>`44&#124;  } catch (err) {`<br>`45&#124;    return { applied: false, reason: 'save_failed', record, error: err };` | save的try/catch范围正确；:95为human-actions.test引用 |
| 5560 | src/server/account-health/human-actions.js:47 | `47&#124;  return { applied: true, record: decided.next };` | 原:47的event删除历史；当前只有applied/record，测试消费者另属tests |
| 5561 | src/server/account-health/probe-runner.js:39,41,81 | `39&#124;      const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind });`<br>`41&#124;      return { voided: true, record };`<br>`81&#124;    return deliverResult(` | 原41.audit已删，39仍落账，81返回deliverResult；runner.test:68/88/219不误归src |
| 5562 | src/server/artist-panel/query.js:56 | `56&#124;      selected: repo.isSelected(artist.id),` | 当前行selected正确 |
| 5562 | HEAD:src/server/artist-panel/query.js:19 | `19&#124;      selected: repo.isSelected(artist.id),` | 同句HEAD基线selected正确 |
| 5563 | src/server/artist-panel/query.js:57-58 | `57&#124;      formerNames: names.formerNames,`<br>`58&#124;      platformNames: names.platformNames,` | 当前formerNames/platformNames正确 |
| 5564 | src/server/platform/http-get.js:15,25 | `15&#124;      return {`<br>`25&#124;      await res.text();` | 当前fetch失败分支和正文读取保留；原22/36/46与r16探针40/29是已标原/时点的历史引用 |
| 5565 | src/server/account-health/probe-runner.js:45,48,51,56,59-60 | `45&#124;    let faults = prevFaults;`<br>`48&#124;      faults = resolveIssue(faults, { issue: sharedIssueId({ accountId, kind }), at: nowMs });`<br>`51&#124;      faults = recordTrusted404(faults, { accountId, kind, at: nowMs, trusted: true }).state;`<br>`56&#124;    repo.putFaultState(prevFaults, faults);`<br>`59&#124;    publish({ kind: 'account-health', accountId, change: verdict, at: nowMs });`<br>`60&#124;    return { voided: false, record };` | 原60.faults与旧探针自洽；当前无返回faults，内部用途完整 |
| 5566 | src/server/artist-panel/query.js:43-49 | `43&#124;        return {`<br>`44&#124;          ...account,`<br>`45&#124;          health: {`<br>`46&#124;            state: rec.state,`<br>`47&#124;            faults: openFaultsByAccount.get(account.id) ?? [],`<br>`48&#124;          },`<br>`49&#124;        };` | 原47.lastVerdict和旧探针45属于历史，当前health只有state/faults |
| 5567 | src/server/account-health/human-actions.js:19,34 | `19&#124;    return { next, event: { action: 'disable' }, hideButton: true };`<br>`34&#124;  return { next, event: { action: 'normal' }, hideButton: false };` | 原event.at/version删除，两个当前event均只有action；repo147是另一输入对象 |
| 5568 | src/server/artist-panel/query.js:72 | `72&#124;  return { artists, counts: { total: rows.length } };` | 三次:72（返回位置、删前定义、调用链）分别以本行核实 |
| 5579 | HEAD:src/server/artist-panel/query.js:19 | `19&#124;      selected: repo.isSelected(artist.id),` | 保留裁定的基线引用正确 |
| 5584 | src/server/account-health/probe-runner.js:108-119 | `108&#124;      try {`<br>`109&#124;        const url = homepageUrl(acc.platform, acc.accountUid, baseUrl);`<br>`110&#124;        const obs = await fetchGet(url);`<br>`111&#124;        const { verdict } = classifyObservation(obs, {`<br>`112&#124;          platform: acc.platform,`<br>`113&#124;          accountUid: acc.accountUid,`<br>`114&#124;          baseUrl,`<br>`115&#124;        });`<br>`116&#124;        if (verdict === 'success') decisions.push({ accountId: acc.accountId, action: 'unarchive' });`<br>`117&#124;        else traces.push({ accountId: acc.accountId, verdict });`<br>`118&#124;      } catch (err) {`<br>`119&#124;        traces.push({ accountId: acc.accountId, error: String(err?.message ?? err) });` | 防御分支出处为fill plan，当前try/catch可达 |
| 5589 | src/server/account-health/probe-runner.js:60 | `60&#124;    return { voided: false, record };` | 当前返回收窄正确 |
| 5589 | src/server/artist-panel/query.js:46-47 | `46&#124;            state: rec.state,`<br>`47&#124;            faults: openFaultsByAccount.get(account.id) ?? [],` | r17删除动作历史；当前投影两键正确 |
| 5589 | src/server/account-health/human-actions.js:19,34 | `19&#124;    return { next, event: { action: 'disable' }, hideButton: true };`<br>`34&#124;  return { next, event: { action: 'normal' }, hideButton: false };` | 当前event收窄正确 |
| 5603 | src/server/artist-panel/query.js:3-8,13,40-48 | `3&#124;// 账号健康域可读部分（M3 新增消费面 = 前端 GET /api/artist-panel，§5.1 / SR-M3-B06）：调用方传入`<br>`4&#124;// health = 账号健康域仓储（只读函数，经注入、本文件不 import 上层域）时，各账号记录并入 health`<br>`5&#124;// （状态 / 最近判定 / open 故障含共享标识 issue 与最近事件 detail）。`<br>`6&#124;// 144（B12 已登记移交）：账号记录无权威主页字段，本读取面不再以探活模板拼装 homepage；`<br>`7&#124;// 平台主页路径核实（G-CAND-165 PENDING / 09 缺口表 G162—G165）落地前，左键面不产生链接。`<br>`8&#124;import { hoverNames, searchArtists } from '../identity/names.js';`<br>`13&#124;  const faultState = health === null ? null : health.getFaultState();`<br>`40&#124;    if (health !== null) {`<br>`41&#124;      accounts = accounts.map((account) => {`<br>`42&#124;        const rec = health.getRecord(account.id);`<br>`43&#124;        return {`<br>`44&#124;          ...account,`<br>`45&#124;          health: {`<br>`46&#124;            state: rec.state,`<br>`47&#124;            faults: openFaultsByAccount.get(account.id) ?? [],`<br>`48&#124;          },` | 3-8无权威主页的说明、13健康读、40-48无主页伪造投影，范围正确 |
| 5605 | src/server/artist-panel/query.js:25-27 | `25&#124;      // 172（B14 批内移交 M4）：open 故障携带共享标识 issue，右键入口经同一 sharedIssueId`<br>`26&#124;      // 指向同一处理对象；M3 不自建第二套处理区，F13 宿主随 M4 建面即接。`<br>`27&#124;      list.push({ issue: f.issue, kind: f.kind, detail: detailByIssue.get(f.issue) ?? '' });` | issue投影范围正确；SourceButtons.vue:48-64为另一文件不误归query |
| 5676 | src/server/account-health/probe-runner.js:60 | `60&#124;    return { voided: false, record };` | r17修法记录与当前返回相符 |
| 5676 | src/server/artist-panel/query.js:46-47 | `46&#124;            state: rec.state,`<br>`47&#124;            faults: openFaultsByAccount.get(account.id) ?? [],` | r17删lastVerdict记录属删除前动作，现行两键相符 |
| 5676 | src/server/account-health/human-actions.js:19,34 | `19&#124;    return { next, event: { action: 'disable' }, hideButton: true };`<br>`34&#124;  return { next, event: { action: 'normal' }, hideButton: false };` | 当前event形状相符 |
| 5677 | src/server/platform/http-get.js:24-25 | `24&#124;    try {`<br>`25&#124;      await res.text();` | r17“let body”删除历史；当前24为try，25为await text，历史语义清楚 |
| 5678 | src/server/artist-panel/query.js:47,56-59 | `47&#124;            faults: openFaultsByAccount.get(account.id) ?? [],`<br>`56&#124;      selected: repo.isSelected(artist.id),`<br>`57&#124;      formerNames: names.formerNames,`<br>`58&#124;      platformNames: names.platformNames,`<br>`59&#124;      accounts,` | 旧57/58/59及删前47明确写原/成因；现行56/57/58字段逐个对应 |
| 5679 | src/server/artist-panel/query.js:47-48 | `47&#124;            faults: openFaultsByAccount.get(account.id) ?? [],`<br>`48&#124;          },` | 旧48误指已更正；实际47 faults、48闭括号相符 |
| 5680 | src/server/platform/http-get.js:13,25,27,61 | `13&#124;      res = await fetch(url, { signal: controller.signal, redirect: 'follow' });`<br>`25&#124;      await res.text();`<br>`27&#124;      return {`<br>`61&#124;// 调用前提由上游保证：仅在本文件 :13 fetch 成功、:27 res.text() 成功后执行，两参均已是` | 候选登记文字如实指出注释失效；现行代码注释:27仍错误，见B01 |
| 5681 | src/server/artist-panel/query.js:72 | `72&#124;  return { artists, counts: { total: rows.length } };` | r17e删shown、留total位置正确 |
| 1145 | src/server/platform/http-get.js:13,25,27,61 | `13&#124;      res = await fetch(url, { signal: controller.signal, redirect: 'follow' });`<br>`25&#124;      await res.text();`<br>`27&#124;      return {`<br>`61&#124;// 调用前提由上游保证：仅在本文件 :13 fetch 成功、:27 res.text() 成功后执行，两参均已是` | FAIL：§4内当前代码第61行指:27 res.text()，:27实际return {；无历史限定 |

完整原样输出另存临时 `refs-verified.txt`。机器检索初稿会把邻近测试行号误贴到产品文件；本表已人工分清human-actions.test、runner.test、SourceButtons.vue等接收方，不用“最近文件名”猜归属。

## 6. B16—B24、r13六删与r13b三删逐项

判据从 HANDOFF-2026-11-07.md §9 本轮读取，逐项核实际镜像；不是用本轮277总数替代删除面检查。

| 项 | 本轮实测字节/控制流与运行证据 | 结论 |
| --- | --- | --- |
| B16 | config全文platformBaseUrl=0；account-health/repository全文listRecords=0、countEvents=0。config六字段仅现有配置源。 | 不回退 |
| B17 | human-actions全文unknown_action=0；输入动作枚举只在routes.js:33保证。 | 不回退 |
| B20 | decideAction只有disable分支，之后无action===normal再次枚举；末尾:34显式return。:25的record.state===normal是幂等判定，不是动作枚举。 | 不回退 |
| B18 | E2E:132-142实际断borderTopWidth=2px、borderTopStyle=solid、状态色；没有焦点排除空断言，标题明确焦点PENDING；对应E2E通过。 | 不回退 |
| B19 | http-get:9建timer→:25 await text→:45-47 finally清理，timer未在响应头处清掉；runner:320/361两用例真实socket正文停滞/切断通过。 | 不回退；注释定位错误另以B01阻断 |
| B21 | sameOrigin:63-65直比URL.origin，无try/catch；调用方:41。 | 不回退 |
| B22 | tokens不存在spacing.unitPx、sizes.panelWidthPx；profile.parseHomepageUrl仍try/catch→null，畸形百分号边界158用例通过。 | 不回退 |
| B23-1 | m3-env.js:22仅export { profileReply, seedAccount };；:20本地call导入及:127调用仍在。 | 不回退 |
| B23-2 | _fixture.js:161 function startServer(t,routes)无export；同模块真实调用:122；原报告/候选残留:126笔误不改变私有性。 | 不回退 |
| B24 | background只有:148/:149/:150三条return；buttonStyle先mainColor早退，暗色两态都有返回；tokens.accountButtons.dark仅faultBackground/identityBackground。 | 不回退 |
| r13-1 fakePlatform.clear | resolve对象:77-83仅baseUrl/requests/set；没有clear方法；set与requests仍真实消费。 | 保持删除 |
| r13-2 m3Fixture.dir | 返回:127-136没有dir；局部dir仍供清理。 | 保持删除 |
| r13-3 m3Fixture.stream | 返回没有stream；局部stream仍构造publish。 | 保持删除 |
| r13-4 m3Fixture.clock | 返回没有clock；局部clock仍注入services。 | 保持删除 |
| r13-5 m3Fixture.publish | 返回没有publish；局部publish仍注入services并记录published。 | 保持删除 |
| r13-6 m3Fixture.routes | 返回没有routes；局部routes仍传startServer。 | 保持删除 |
| r13b-1 seedAccount.artistId | seedAccount:153返回accountId/platform/accountUid/homepagePath四键；无artistId；本地artistId仍是POST请求体输入。 | 保持删除且全链通过 |
| r13b-2 commitAction.event | commitAction三返回分别applied/reason/record；applied/reason/record/error；applied/record。没有event。 | 保持删除；decideAction.event的测试契约不受影响 |
| r13b-3 deliverResult.audit | deliverResult:41/:60均仅voided/record；:39 applied.audit仍交appendVoidedAudit落库。 | 保持删除；审计持久/旧结果作废用例通过 |

m3Fixture实数返回8键：`db / identityRepo / services / platform / published / setNow / api / START_MS`。schema-negative.test.js镜像字节与node读取的HEAD blob完全相等；没有改动测试为counts.total或删除项制造新读者。

## 7. seq覆盖与原件抽查

本席自解析§5.3：42行、42个唯一seq，集合恰为144—184及560，规则ID与ledger逐行比对0差异。原件判据不由ledger替代：下列四条再从02原JSON按id取记录，四条记录均与ledger.record字节序列化结果相同（见原件数组下标）。

| seq / ID | 02原件与0基下标 | 原件核到的边界 | 候选/代码核对 |
| --- | --- | --- | --- |
| 510 / G-CAND-531 | G_CURRENT_EFFECTIVE_CLEAN.json[509] | N来自完整真实勾选集合；M=该集合∩当前合法生效筛选集合；不得把筛选命中总人数当勾选人数。全文不要求服务端返回字段或counts.shown。 | counts.shown=artists.length不是N或M。删它没有删规则要求；也未把counts.total宣称为N/M，未宣布M3已经完成侧栏两数字。 |
| 560 / GM-239 | GM_F01.json[23] | 原文仅“后端运行时定期低频检查已归档的可靠身份账号是否恢复，确认后取消归档。” | checkArchivedAccounts返回unarchive决策；调度/实际归档写入仍登记B04/identity；失败只留痕出处明确归fill seq560 plan(3)，不是GM原文附加条件。 |
| 179 / G-CAND-187 | G_CURRENT_EFFECTIVE_CLEAN.json[178] | 2px状态边框，故障#A54438、待确认#66509B；键盘焦点框展示另待Grill，不默认同一边框。 | spec:132-142只断状态边框/线型/颜色并标焦点PENDING；没有把焦点排除规则写成已决。 |
| 183 / G-CAND-191 | G_CURRENT_EFFECTIVE_CLEAN.json[182] | 深色两态低饱和相近暗底，主色/对应字色/2px保持；暗底具体Hex和可读性验收未锁定。 | spec:199-214核暗底相对亮度、两态有别及主色/边框，不把实现的暗底Hex当验收锁定值；注释明示未锁定。 |

原件文件本轮SHA256：

| 文件 | SHA256 |
| --- | --- |
| G_CURRENT_EFFECTIVE_CLEAN.json | 3aca24f7fccc50694f05921b86e4103fdace6b9aecee3ec3e95d8d429fdf8908 |
| GM_F01.json | 1729a039bece3c8416c8cdf841708b77f55022784a70ed0d7f767866420222f9 |


## 8. 越界、选择与状态行

PENDING在候选§2.4-6（280-282行）仍明确“本批不填、不写验收条件”。seq150的启动大量账号节流、151的更长等待算法/大量账号节流、154未锁一致性边界、155/158平台实际主页/UID/官方跳转取证、180/183暗底Hex与可读性门槛均未宣布已决。seq158平台细则与seq179键盘焦点展示分别保留，不混淆；本轮派单提及的焦点范围没有被新增验收条件收窄。

§5.3的150/154/158仍有PENDING说明，179仍写焦点PENDING。155行备注为空是既有展示不齐，但§2.4及fill.ev仍明示PENDING，不能把空备注读成锁定。实现中的暗底常量和假平台/profile路径只当实现/测试取值，不构成平台真实规则或视觉门槛。

移交144→B02（5685-5694行）、184→M4（5695-5704行）均明确“本移交不写成已实现”；没有宣布真实主页/F13宿主已接通。560调度仍落B04；未把单元决策通过变成调度已交付。

`[选择]`字面8处，候选位置：117、252、254、541、1159、1164、2058、2061。其中117/252是标题、254是说明，代码内标记5处；未新增代码选择标记。34块与历史表相同；query唯一变动23字节不含选择标记。旧r17d候选全文已经更替，本席不声称对不存在的旧全文做了逐字diff；本轮字面计数及代码标记来源均可从现字节重算。

首部第3行仍含 **本候选未宣布 PASS**；本报告也不宣布跨批或全部B03完成。

## 9. 五项逐项独立结论

1. **功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。——PASS（当前获准的M3范围）。** 42条映射集合及ID无缺无多，当前build与277/20/1独立全绿；删shown未改变seq510要求。PENDING及144/184移交如实保留，没有用映射完整代替跨批功能完成。
2. **模块化：依赖单向，职责分层，领域可脱离 UI 测试。——PASS。** 领域策略/分类/处置/持久化/编排边界仍清楚；account-health经platform/db工作，侧栏读取以health注入，不在域内反向import UI；依赖方向/出网守卫及纯Node领域测试实际通过。
3. **禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。——PASS。** 删除发生在既有query返回对象；本轮未加文件/旁路/覆写/假消费；既有审计持久和状态规则各自单点保留，没有后置迁移为删键修缮基线。
4. **禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。——PASS（含本轮明确允许的既有裁定/TEST_ONLY/局部样本排除）。** 本席扫35文件的全部返回对象，不局限四个已知键；真实无读者公开面仅三个已有精确保留裁定的M2行字段。本批新增局部样本ok/body、六个CSS属性均已如实列明，不伪造读者；TEST_ONLY独立标注。未发现新的无读者公开面。
5. **必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。——FAIL。** http-get正文读取位置被同文件硬编码数字再次表示；删行后注释仍为:27、实际:25，说明修改需要维护两份同一位置事实且已经失同步。当前用户将四文件行号错误设为阻断，候选5680的S4登记不能豁免本轮门槛。见SR-M3-R17E-B01及逐处原文表。

五项需同时成立，故总评 **FAIL**。该结论不否定已闭合的counts.shown整改或已通过的运行证据。

## 10. 非阻断与未核验项

非阻断登记：

- N1：候选68/5638行仍写startServer同模块:126，当前真实调用:122（:126是闭括号）。独立读取确认私有性与同模块事实正确；不属于本轮四产品文件当前行号门槛，仍按记录精度登记，不整改。
- N2：selected/formerNames/platformNames仍真实零消费；保留裁定与HEAD基线已实核，不能写成“均有消费者”；UI接收组仍待施工。
- N3：hideButton只有测试读者，与state显隐事实重复的存量登记在HANDOFF §10明确留M5，本席未制造消费或扩改本轮；其它TEST_ONLY见§4.3。
- N4：首部及§3个别“:47删lastVerdict”没有重复“原”字；按r17删除动作历史理解自洽，当前health只两键已打印核到。r16探针40/29/45也只作为r16时点，不冒充当前读取计数。
- N5：8处选择标记包含标题与说明，不是8个代码取舍；seq155映射备注仍空，但上位PENDING没有撤销。均不据此宣布规则锁定。

一审N2所述http-get注释错误不在本节：本轮已按用户硬门槛转为B01阻断。不是把它漏记为“未核验”。

未核验/证据边界：

- 未访问执行席旧镜像或其r17e日志；当前四条结果均来自本席新镜像。
- 未复原已删除r17d/r16候选全文，未重跑历史反向加回/回退判别实验；旧探针只核其历史表述自洽。34块对照依据是本席独立解析的r17d报告35行哈希表，不假称读取过旧候选。
- 未把r13“98归因0键”的原始集合当当前事实复现；本席已重建现行60/214/10及扩展86/282/16清单，历史98及余89不能证明现行无缺项。
- Proxy辅助仅跑Node277条；Vue模板/CSS与浏览器JSON接收端用静态原文和本轮20+1真实浏览器证据核对，未声称Proxy覆盖浏览器。运行次数也不当静态读者个数。
- 原件重点抽查为510/560/179/183，其余M3条目做ID集合、落点/用例与边界复核；没有把本报告作为整个B03后续M4/M5/M6或B02/B04/B08功能验收。
- 未新增截图、未做真实平台/生产联网验收；这些不在本轮四条命令和只读候选审核授权范围内。

## 附 A. 全35文件扫描覆盖

| 文件 | JS/Vue对象数（扩展口径） | 命名键数 | spread |
| --- | --- | --- | --- |
| src/server/account-health/faults.js | 8 | 20 | 3 |
| src/server/account-health/human-actions.js | 13 | 31 | 1 |
| src/server/account-health/probe-plan.js | 5 | 19 | 4 |
| src/server/account-health/probe-runner.js | 5 | 12 | 0 |
| src/server/account-health/probe-verdict.js | 3 | 6 | 0 |
| src/server/account-health/repository.js | 7 | 28 | 2 |
| src/server/account-health/routes.js | 5 | 17 | 0 |
| src/server/platform/http-get.js | 5 | 28 | 0 |
| src/server/platform/profile.js | 1 | 2 | 0 |
| src/server/platform/sessions.js | 0 | 0 | 0 |
| src/server/artist-panel/stream.js | 1 | 4 | 0 |
| src/server/http.js | 0 | 0 | 0 |
| src/server/db/migrations/006_account_health_columns.sql | 数据文件，无JS return | 0 | 0 |
| src/server/main.js | 1 | 1 | 0 |
| src/server/artist-panel/query.js | 6 | 19 | 1 |
| src/server/artist-panel/routes.js | 2 | 7 | 0 |
| src/server/config.js | 3 | 6 | 0 |
| src/web/shell/tokens.json | 数据文件，无JS return | 0 | 0 |
| src/web/artist-panel/SourceButtons.vue | 7 | 28 | 0 |
| src/web/App.vue | 0 | 0 | 0 |
| src/web/main.js | 0 | 0 | 0 |
| playwright.config.js | 0 | 0 | 0 |
| tests/unit/account-health/probe-plan.test.js | 0 | 0 | 0 |
| tests/unit/account-health/probe-verdict.test.js | 3 | 7 | 3 |
| tests/unit/account-health/faults.test.js | 1 | 2 | 0 |
| tests/unit/account-health/human-actions.test.js | 1 | 4 | 1 |
| tests/unit/account-health/dependency-direction.test.js | 0 | 0 | 0 |
| tests/unit/platform/egress-whitelist.test.js | 0 | 0 | 0 |
| tests/unit/server/config.test.js | 0 | 0 | 0 |
| tests/integration/account-health/_fixture.js | 5 | 21 | 1 |
| tests/integration/account-health/runner.test.js | 0 | 0 | 0 |
| tests/integration/account-health/actions.test.js | 0 | 0 | 0 |
| tests/integration/account-health/sse.test.js | 0 | 0 | 0 |
| tests/e2e/account-buttons.spec.js | 3 | 13 | 0 |
| tests/e2e/fixtures/m3-env.js | 1 | 7 | 0 |

返回repo变量的仓储方法在实际返回对象各方法/调用链与导出表单独核过；返回变量没有凭空新增另一套命名键。无对象的函数（如usableSession返回null）、配置default调用表达式不会伪造return对象数。

## 附 B. 返回对象逐键完整表（282命名键＋16 spread）

每个数字均由本轮扫描重算。静态S/T是**同名检索次数**，D为同源运行读取S/T/JSON；两者不可混用。行号是键的定义行（对象起始行用于Proxy标签）；Vue读取包含模板表达式，CSS var消费见专表。空对象另占行，不占键序号。人工归属列给出真实读者或排除理由，不能仅凭同名计数宣布消费。

| 键序号 | 定义文件:行 | 函数/方法 | 键 | 静态S/T | D S/T/J | 同源归属或定性 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | src/server/account-health/faults.js:19 | entry | issue | 16/11 | 29/0/0 | repository.js:112将事件关联到故障 |
| 2 | src/server/account-health/faults.js:19 | entry | eventType | 1/11 | 34/7/0 | repository.js:120落库 |
| 3 | src/server/account-health/faults.js:19 | entry | at | 9/8 | 34/4/0 | repository.js:121落库 |
| 4 | src/server/account-health/faults.js:19 | entry | voided | 3/12 | 34/3/0 | repository.js:122落库 |
| 5 | src/server/account-health/faults.js:19 | entry | detail | 9/10 | 34/5/0 | repository.js:123落库 |
| 6 | src/server/account-health/faults.js:25 | recordTrusted404 | state | 20/44 | 0/3/0 | 故障状态契约：probe-runner:48/:51/:56；repository.putFaultState；query读取；faults单测 |
| 7 | src/server/account-health/faults.js:25 | recordTrusted404 | issue | 16/11 | 0/1/0 | TEST_ONLY：faults.test.js:38(issue)、:37/:80等(created)；同函数统一返回契约 |
| 8 | src/server/account-health/faults.js:25 | recordTrusted404 | created | 0/8 | 0/1/0 | TEST_ONLY：faults.test.js:38(issue)、:37/:80等(created)；同函数统一返回契约 |
| 9 | src/server/account-health/faults.js:30 | recordTrusted404 | state | 20/44 | 1/6/0 | 故障状态契约：probe-runner:48/:51/:56；repository.putFaultState；query读取；faults单测 |
| 10 | src/server/account-health/faults.js:30 | recordTrusted404 | issue | 16/11 | 0/0/0 | TEST_ONLY：faults.test.js:38(issue)、:37/:80等(created)；同函数统一返回契约 |
| 11 | src/server/account-health/faults.js:30 | recordTrusted404 | created | 0/8 | 0/0/0 | TEST_ONLY：faults.test.js:38(issue)、:37/:80等(created)；同函数统一返回契约 |
| spread | src/server/account-health/faults.js:30 | recordTrusted404 | ...state | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 12 | src/server/account-health/faults.js:30 | recordTrusted404 | events | 7/21 | 9/1/0 | 故障状态契约：probe-runner:48/:51/:56；repository.putFaultState；query读取；faults单测 |
| 13 | src/server/account-health/faults.js:34 | recordTrusted404 | state | 20/44 | 17/14/0 | 故障状态契约：probe-runner:48/:51/:56；repository.putFaultState；query读取；faults单测 |
| 14 | src/server/account-health/faults.js:35 | recordTrusted404 | issue | 16/11 | 0/0/0 | TEST_ONLY：faults.test.js:38(issue)、:37/:80等(created)；同函数统一返回契约 |
| 15 | src/server/account-health/faults.js:36 | recordTrusted404 | created | 0/8 | 0/1/0 | TEST_ONLY：faults.test.js:38(issue)、:37/:80等(created)；同函数统一返回契约 |
| 16 | src/server/account-health/faults.js:34 | recordTrusted404 | faults | 17/33 | 93/3/0 | 故障状态契约：probe-runner:48/:51/:56；repository.putFaultState；query读取；faults单测 |
| 17 | src/server/account-health/faults.js:34 | recordTrusted404 | events | 7/21 | 35/3/0 | 故障状态契约：probe-runner:48/:51/:56；repository.putFaultState；query读取；faults单测 |
| spread | src/server/account-health/faults.js:48 | resolveIssue | ...state | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 18 | src/server/account-health/faults.js:48 | resolveIssue | faults | 17/33 | 60/0/0 | 故障状态契约：probe-runner:48/:51/:56；repository.putFaultState；query读取；faults单测 |
| 19 | src/server/account-health/faults.js:48 | resolveIssue | events | 7/21 | 14/0/0 | 故障状态契约：probe-runner:48/:51/:56；repository.putFaultState；query读取；faults单测 |
| spread | src/server/account-health/faults.js:65 | appendVoidedAudit | ...state | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 20 | src/server/account-health/faults.js:65 | appendVoidedAudit | events | 7/21 | 4/3/0 | 故障状态契约：probe-runner:48/:51/:56；repository.putFaultState；query读取；faults单测 |
| 21 | src/server/account-health/human-actions.js:10 | decideAction | noop | 2/2 | 2/1/0 | commitAction:41 decided.noop；单测幂等断言 |
| 22 | src/server/account-health/human-actions.js:19 | decideAction | next | 2/14 | 20/7/0 | commitAction:43 save(decided.next)；领域单测 |
| 23 | src/server/account-health/human-actions.js:19 | decideAction | event | 0/3 | 0/2/0 | TEST_ONLY：human-actions.test.js:30/:34/:77/:84；两个event仅action |
| 24 | src/server/account-health/human-actions.js:19 | decideAction | hideButton | 0/1 | 0/1/0 | TEST_ONLY：human-actions.test.js:30/:34/:77/:84；两个event仅action |
| 25 | src/server/account-health/human-actions.js:19 | decideAction | action | 3/3 | 0/2/0 | TEST_ONLY：human-actions.test.js:30/:34/:77/:84；两个event仅action |
| 26 | src/server/account-health/human-actions.js:25 | decideAction | noop | 2/2 | 6/1/0 | commitAction:41 decided.noop；单测幂等断言 |
| 27 | src/server/account-health/human-actions.js:34 | decideAction | next | 2/14 | 21/6/0 | commitAction:43 save(decided.next)；领域单测 |
| 28 | src/server/account-health/human-actions.js:34 | decideAction | event | 0/3 | 0/0/0 | TEST_ONLY：human-actions.test.js:30/:34/:77/:84；两个event仅action |
| 29 | src/server/account-health/human-actions.js:34 | decideAction | hideButton | 0/1 | 0/0/0 | TEST_ONLY：human-actions.test.js:30/:34/:77/:84；两个event仅action |
| 30 | src/server/account-health/human-actions.js:34 | decideAction | action | 3/3 | 0/0/0 | TEST_ONLY：human-actions.test.js:30/:34/:77/:84；两个event仅action |
| 31 | src/server/account-health/human-actions.js:41 | commitAction | applied | 3/18 | 8/0/0 | routes.js:58/:65-69读取applied/reason/error/record；单测成功/失败/事务 |
| 32 | src/server/account-health/human-actions.js:41 | commitAction | reason | 6/23 | 4/0/0 | routes.js:58/:65-69读取applied/reason/error/record；单测成功/失败/事务 |
| 33 | src/server/account-health/human-actions.js:41 | commitAction | record | 5/19 | 12/0/0 | routes.js:58/:65-69读取applied/reason/error/record；单测成功/失败/事务 |
| 34 | src/server/account-health/human-actions.js:45 | commitAction | applied | 3/18 | 4/1/0 | routes.js:58/:65-69读取applied/reason/error/record；单测成功/失败/事务 |
| 35 | src/server/account-health/human-actions.js:45 | commitAction | reason | 6/23 | 2/1/0 | routes.js:58/:65-69读取applied/reason/error/record；单测成功/失败/事务 |
| 36 | src/server/account-health/human-actions.js:45 | commitAction | record | 5/19 | 6/1/0 | routes.js:58/:65-69读取applied/reason/error/record；单测成功/失败/事务 |
| 37 | src/server/account-health/human-actions.js:45 | commitAction | error | 2/16 | 2/1/0 | routes.js:58/:65-69读取applied/reason/error/record；单测成功/失败/事务 |
| 38 | src/server/account-health/human-actions.js:47 | commitAction | applied | 3/18 | 34/1/0 | routes.js:58/:65-69读取applied/reason/error/record；单测成功/失败/事务 |
| 39 | src/server/account-health/human-actions.js:47 | commitAction | record | 5/19 | 51/2/0 | routes.js:58/:65-69读取applied/reason/error/record；单测成功/失败/事务 |
| 40 | src/server/account-health/human-actions.js:57 | applyProbeResult | voided | 3/12 | 3/3/0 | probe-runner:36/:44/:47及repository.putRecord；领域状态/版本/计划契约 |
| 41 | src/server/account-health/human-actions.js:58 | applyProbeResult | record | 5/19 | 0/5/0 | probe-runner:36/:44/:47及repository.putRecord；领域状态/版本/计划契约 |
| 42 | src/server/account-health/human-actions.js:61 | applyProbeResult | audit | 1/6 | 3/6/0 | probe-runner:39展开并交审计落库；单测audit逐键 |
| 43 | src/server/account-health/human-actions.js:62 | applyProbeResult | at | 9/8 | 3/2/0 | audit传probe-runner:39→appendVoidedAudit；human-actions.test:64-69逐键 |
| 44 | src/server/account-health/human-actions.js:63 | applyProbeResult | accountId | 20/154 | 3/1/0 | audit传probe-runner:39→appendVoidedAudit；human-actions.test:64-69逐键 |
| 45 | src/server/account-health/human-actions.js:64 | applyProbeResult | reason | 6/23 | 3/1/0 | audit传probe-runner:39→appendVoidedAudit；human-actions.test:64-69逐键 |
| 46 | src/server/account-health/human-actions.js:65 | applyProbeResult | fromVersion | 1/1 | 3/1/0 | audit传probe-runner:39→appendVoidedAudit；human-actions.test:64-69逐键 |
| 47 | src/server/account-health/human-actions.js:66 | applyProbeResult | currentVersion | 1/1 | 3/1/0 | audit传probe-runner:39→appendVoidedAudit；human-actions.test:64-69逐键 |
| 48 | src/server/account-health/human-actions.js:79 | applyProbeResult | voided | 3/12 | 35/0/0 | probe-runner:36/:44/:47及repository.putRecord；领域状态/版本/计划契约 |
| 49 | src/server/account-health/human-actions.js:79 | applyProbeResult | record | 5/19 | 35/2/0 | probe-runner:36/:44/:47及repository.putRecord；领域状态/版本/计划契约 |
| spread | src/server/account-health/human-actions.js:88 | recoverByProbe | ...record | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 50 | src/server/account-health/human-actions.js:88 | recoverByProbe | state | 20/44 | 8/1/0 | probe-runner:36/:44/:47及repository.putRecord；领域状态/版本/计划契约 |
| 51 | src/server/account-health/human-actions.js:88 | recoverByProbe | version | 12/17 | 7/0/0 | probe-runner:36/:44/:47及repository.putRecord；领域状态/版本/计划契约 |
| 52 | src/server/account-health/probe-plan.js:37 | initialPlan | version | 12/17 | 9/12/7 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 53 | src/server/account-health/probe-plan.js:38 | initialPlan | stage | 1/9 | 9/13/7 | planAfterVerdict:91阶段递增；排期单测 |
| 54 | src/server/account-health/probe-plan.js:39 | initialPlan | anchorAt | 0/12 | 9/20/7 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 55 | src/server/account-health/probe-plan.js:40 | initialPlan | nextDueAt | 1/27 | 16/16/7 | routes:69响应；probe-plan/runner/actions实际排期断言 |
| 56 | src/server/account-health/probe-plan.js:41 | initialPlan | lastVerdict | 0/16 | 9/11/7 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 57 | src/server/account-health/probe-plan.js:42 | initialPlan | normalSince | 2/9 | 9/11/7 | withinCooldown:104实际判断；人工正常与重启单测 |
| 58 | src/server/account-health/probe-plan.js:43 | initialPlan | pending | 0/19 | 9/11/7 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| spread | src/server/account-health/probe-plan.js:64 | planAfterCatchup | ...plan | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 59 | src/server/account-health/probe-plan.js:65 | planAfterCatchup | stage | 1/9 | 0/1/0 | planAfterVerdict:91阶段递增；排期单测 |
| 60 | src/server/account-health/probe-plan.js:66 | planAfterCatchup | anchorAt | 0/12 | 0/1/0 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 61 | src/server/account-health/probe-plan.js:67 | planAfterCatchup | nextDueAt | 1/27 | 0/4/0 | routes:69响应；probe-plan/runner/actions实际排期断言 |
| 62 | src/server/account-health/probe-plan.js:68 | planAfterCatchup | lastVerdict | 0/16 | 0/1/0 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| spread | src/server/account-health/probe-plan.js:86 | planAfterVerdict | ...plan | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 63 | src/server/account-health/probe-plan.js:86 | planAfterVerdict | lastVerdict | 0/16 | 13/2/0 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 64 | src/server/account-health/probe-plan.js:86 | planAfterVerdict | nextDueAt | 1/27 | 13/5/0 | routes:69响应；probe-plan/runner/actions实际排期断言 |
| spread | src/server/account-health/probe-plan.js:89 | planAfterVerdict | ...plan | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 65 | src/server/account-health/probe-plan.js:89 | planAfterVerdict | lastVerdict | 0/16 | 0/4/7 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 66 | src/server/account-health/probe-plan.js:89 | planAfterVerdict | nextDueAt | 1/27 | 0/0/7 | routes:69响应；probe-plan/runner/actions实际排期断言 |
| spread | src/server/account-health/probe-plan.js:93 | planAfterVerdict | ...plan | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 67 | src/server/account-health/probe-plan.js:94 | planAfterVerdict | stage | 1/9 | 0/0/18 | planAfterVerdict:91阶段递增；排期单测 |
| 68 | src/server/account-health/probe-plan.js:95 | planAfterVerdict | anchorAt | 0/12 | 0/0/18 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 69 | src/server/account-health/probe-plan.js:96 | planAfterVerdict | nextDueAt | 1/27 | 0/0/18 | routes:69响应；probe-plan/runner/actions实际排期断言 |
| 70 | src/server/account-health/probe-plan.js:97 | planAfterVerdict | lastVerdict | 0/16 | 0/0/18 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 71 | src/server/account-health/probe-runner.js:41 | deliverResult | voided | 3/12 | 0/3/0 | TEST_ONLY：runner.test.js:68/:88/:219等voided断言；同返回契约 |
| 72 | src/server/account-health/probe-runner.js:41 | deliverResult | record | 5/19 | 0/0/0 | TEST_ONLY：runner.test.js:131/:139/:148/:371-372读取记录计划；同结果契约 |
| 73 | src/server/account-health/probe-runner.js:60 | deliverResult | voided | 3/12 | 0/0/0 | TEST_ONLY：runner.test.js:68/:88/:219等voided断言；同返回契约 |
| 74 | src/server/account-health/probe-runner.js:60 | deliverResult | record | 5/19 | 0/7/0 | TEST_ONLY：runner.test.js:131/:139/:148/:371-372读取记录计划；同结果契约 |
| 75 | src/server/account-health/probe-runner.js:69 | runProbe | skipped | 0/5 | 0/1/0 | TEST_ONLY：runner/actions冷却测试读取skipped |
| 76 | src/server/account-health/probe-runner.js:69 | runProbe | record | 5/19 | 0/0/0 | TEST_ONLY：runner.test.js:131/:139/:148/:371-372读取记录计划；同结果契约 |
| 77 | src/server/account-health/probe-runner.js:122 | checkArchivedAccounts | decisions | 0/2 | 0/2/0 | TEST_ONLY：runner.test.js:165起560用例读取decisions/traces/intervalMs（含整体对象比较） |
| 78 | src/server/account-health/probe-runner.js:122 | checkArchivedAccounts | traces | 0/2 | 0/2/0 | TEST_ONLY：runner.test.js:165起560用例读取decisions/traces/intervalMs（含整体对象比较） |
| 79 | src/server/account-health/probe-runner.js:122 | checkArchivedAccounts | intervalMs | 0/1 | 0/1/0 | TEST_ONLY：runner.test.js:165起560用例读取decisions/traces/intervalMs（含整体对象比较） |
| 80 | src/server/account-health/probe-runner.js:125 | createProbeRunner | runProbe | 0/26 | 0/23/0 | TEST_ONLY：runner/actions/E2E夹具真实调用该方法；B04调度移交未写实现 |
| 81 | src/server/account-health/probe-runner.js:125 | createProbeRunner | deliverResult | 0/18 | 0/16/0 | TEST_ONLY：runner/actions/E2E夹具真实调用该方法；B04调度移交未写实现 |
| 82 | src/server/account-health/probe-runner.js:125 | createProbeRunner | checkArchivedAccounts | 0/1 | 0/1/0 | TEST_ONLY：runner/actions/E2E夹具真实调用该方法；B04调度移交未写实现 |
| 83 | src/server/account-health/probe-verdict.js:6 | uncertain | verdict | 5/23 | 11/38/0 | probe-runner.js:77/:111对象解构；reason随:89 observation落库；分类单测 |
| 84 | src/server/account-health/probe-verdict.js:6 | uncertain | reason | 6/23 | 10/4/0 | probe-runner.js:77/:111对象解构；reason随:89 observation落库；分类单测 |
| 85 | src/server/account-health/probe-verdict.js:22 | classifyObservation | verdict | 5/23 | 5/2/0 | probe-runner.js:77/:111对象解构；reason随:89 observation落库；分类单测 |
| 86 | src/server/account-health/probe-verdict.js:22 | classifyObservation | reason | 6/23 | 5/0/0 | probe-runner.js:77/:111对象解构；reason随:89 observation落库；分类单测 |
| 87 | src/server/account-health/probe-verdict.js:41 | classifyObservation | verdict | 5/23 | 8/7/0 | probe-runner.js:77/:111对象解构；reason随:89 observation落库；分类单测 |
| 88 | src/server/account-health/probe-verdict.js:41 | classifyObservation | reason | 6/23 | 7/0/0 | probe-runner.js:77/:111对象解构；reason随:89 observation落库；分类单测 |
| 89 | src/server/account-health/repository.js:10 | emptyPlan | stage | 1/9 | 103/0/2 | planAfterVerdict:91阶段递增；排期单测 |
| 90 | src/server/account-health/repository.js:11 | emptyPlan | anchorAt | 0/12 | 92/0/2 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 91 | src/server/account-health/repository.js:12 | emptyPlan | nextDueAt | 1/27 | 93/0/2 | routes:69响应；probe-plan/runner/actions实际排期断言 |
| 92 | src/server/account-health/repository.js:13 | emptyPlan | lastVerdict | 0/16 | 92/0/2 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 93 | src/server/account-health/repository.js:14 | emptyPlan | normalSince | 2/9 | 92/0/2 | withinCooldown:104实际判断；人工正常与重启单测 |
| 94 | src/server/account-health/repository.js:15 | emptyPlan | pending | 0/19 | 92/0/2 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 95 | src/server/account-health/repository.js:16 | emptyPlan | version | 12/17 | 92/0/2 | 计划持久/读回契约；TEST_ONLY相应键断言及actions:280/:298整体回滚快照；不把复制当语义读者 |
| 96 | src/server/account-health/repository.js:32 | getRecord | accountId | 20/154 | 35/0/2 | 仓储返回契约：human-actions/probe-runner/query/routes实际读record与faultState；持久化/回滚断言 |
| 97 | src/server/account-health/repository.js:32 | getRecord | state | 20/44 | 63/1/2 | 仓储返回契约：human-actions/probe-runner/query/routes实际读record与faultState；持久化/回滚断言 |
| 98 | src/server/account-health/repository.js:32 | getRecord | version | 12/17 | 88/0/2 | 仓储返回契约：human-actions/probe-runner/query/routes实际读record与faultState；持久化/回滚断言 |
| 99 | src/server/account-health/repository.js:32 | getRecord | plan | 9/54 | 63/0/2 | 仓储返回契约：human-actions/probe-runner/query/routes实际读record与faultState；持久化/回滚断言 |
| 100 | src/server/account-health/repository.js:33 | getRecord | accountId | 20/154 | 22/0/4 | 仓储返回契约：human-actions/probe-runner/query/routes实际读record与faultState；持久化/回滚断言 |
| 101 | src/server/account-health/repository.js:33 | getRecord | state | 20/44 | 43/2/4 | 仓储返回契约：human-actions/probe-runner/query/routes实际读record与faultState；持久化/回滚断言 |
| 102 | src/server/account-health/repository.js:33 | getRecord | version | 12/17 | 73/7/8 | 仓储返回契约：human-actions/probe-runner/query/routes实际读record与faultState；持久化/回滚断言 |
| 103 | src/server/account-health/repository.js:33 | getRecord | plan | 9/54 | 45/35/4 | 仓储返回契约：human-actions/probe-runner/query/routes实际读record与faultState；持久化/回滚断言 |
| spread | src/server/account-health/repository.js:33 | getRecord | ...emptyPlan() | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| spread | src/server/account-health/repository.js:33 | getRecord | ...JSON.parse(row.plan) | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 104 | src/server/account-health/repository.js:52 | (arrow) | id | 41/67 | 9/0/3 | faults读模型：query.js:17/:22-27；域内faults/持久化处理与集成断言 |
| 105 | src/server/account-health/repository.js:53 | (arrow) | issue | 16/11 | 117/4/3 | faults读模型：query.js:17/:22-27；域内faults/持久化处理与集成断言 |
| 106 | src/server/account-health/repository.js:54 | (arrow) | accountId | 20/154 | 51/3/3 | faults读模型：query.js:17/:22-27；域内faults/持久化处理与集成断言 |
| 107 | src/server/account-health/repository.js:55 | (arrow) | kind | 27/2 | 12/0/3 | faults读模型：query.js:17/:22-27；域内faults/持久化处理与集成断言 |
| 108 | src/server/account-health/repository.js:56 | (arrow) | state | 20/44 | 114/5/3 | faults读模型：query.js:17/:22-27；域内faults/持久化处理与集成断言 |
| 109 | src/server/account-health/repository.js:61 | (arrow) | id | 41/67 | 0/0/2 | TEST_ONLY间接：actions.test:281/:299的getFaultState完整JSON快照比较；非纯出站序列化 |
| 110 | src/server/account-health/repository.js:62 | (arrow) | faultId | 1/0 | 0/0/2 | query.js:19 e.faultId关联issue |
| 111 | src/server/account-health/repository.js:63 | (arrow) | eventType | 1/11 | 0/16/2 | TEST_ONLY：runner.test.js:19/:39/:76-80等读取eventType/voided；快照也参与比较 |
| 112 | src/server/account-health/repository.js:64 | (arrow) | at | 9/8 | 0/0/2 | TEST_ONLY间接：actions.test:281/:299的getFaultState完整JSON快照比较；非纯出站序列化 |
| 113 | src/server/account-health/repository.js:65 | (arrow) | voided | 3/12 | 0/3/2 | TEST_ONLY：runner.test.js:19/:39/:76-80等读取eventType/voided；快照也参与比较 |
| 114 | src/server/account-health/repository.js:66 | (arrow) | detail | 9/10 | 0/2/2 | query.js:20 e.detail；runner审计原因测试 |
| 115 | src/server/account-health/repository.js:68 | getFaultState | faults | 17/33 | 270/17/2 | 仓储返回契约：human-actions/probe-runner/query/routes实际读record与faultState；持久化/回滚断言 |
| 116 | src/server/account-health/repository.js:68 | getFaultState | events | 7/21 | 107/8/2 | 仓储返回契约：human-actions/probe-runner/query/routes实际读record与faultState；持久化/回滚断言 |
| 117 | src/server/account-health/routes.js:13 | createAccountHealthServices | repo | 12/306 | 34/68/0 | routes.js:23解构repo/clock/publish；repo还注入query |
| 118 | src/server/account-health/routes.js:13 | createAccountHealthServices | runner | 0/45 | 0/40/0 | TEST_ONLY：services.runner有45处同名读取，具体方法被真实调用；B04接收未完成 |
| 119 | src/server/account-health/routes.js:13 | createAccountHealthServices | clock | 3/0 | 34/0/0 | routes.js:23解构repo/clock/publish；repo还注入query |
| 120 | src/server/account-health/routes.js:13 | createAccountHealthServices | publish | 4/6 | 34/0/0 | routes.js:23解构repo/clock/publish；repo还注入query |
| 121 | src/server/account-health/routes.js:28 | createAccountHealthRoutes | method | 6/10 | 27/0/0 | http.js createHandler按method/path选路并调用handler，实际HTTP集成/E2E |
| 122 | src/server/account-health/routes.js:29 | createAccountHealthRoutes | path | 1/15 | 25/0/0 | http.js createHandler按method/path选路并调用handler，实际HTTP集成/E2E |
| 123 | src/server/account-health/routes.js:30 | createAccountHealthRoutes | handler | 1/0 | 25/0/0 | http.js createHandler按method/path选路并调用handler，实际HTTP集成/E2E |
| 124 | src/server/account-health/routes.js:64 | (arrow) | applied | 3/18 | 0/0/23 | SourceButtons.vue:185-188处理反馈；actions.test HTTP断言 |
| 125 | src/server/account-health/routes.js:65 | (arrow) | reason | 6/23 | 0/0/23 | SourceButtons.vue:185-188处理反馈；actions.test HTTP断言 |
| 126 | src/server/account-health/routes.js:66 | (arrow) | detail | 9/10 | 0/0/23 | SourceButtons.vue:185-188处理反馈；actions.test HTTP断言 |
| 127 | src/server/account-health/routes.js:67 | (arrow) | state | 20/44 | 0/0/23 | TEST_ONLY：actions.test.js HTTP r.body.* / g.body.faults真实读取；不是仅序列化 |
| 128 | src/server/account-health/routes.js:68 | (arrow) | version | 12/17 | 0/0/23 | TEST_ONLY：actions.test.js HTTP r.body.* / g.body.faults真实读取；不是仅序列化 |
| 129 | src/server/account-health/routes.js:69 | (arrow) | nextDueAt | 1/27 | 0/0/23 | TEST_ONLY：actions.test.js HTTP r.body.* / g.body.faults真实读取；不是仅序列化 |
| 130 | src/server/account-health/routes.js:75 | createAccountHealthRoutes | method | 6/10 | 2/0/0 | http.js createHandler按method/path选路并调用handler，实际HTTP集成/E2E |
| 131 | src/server/account-health/routes.js:76 | createAccountHealthRoutes | path | 1/15 | 2/0/0 | http.js createHandler按method/path选路并调用handler，实际HTTP集成/E2E |
| 132 | src/server/account-health/routes.js:77 | createAccountHealthRoutes | handler | 1/0 | 2/0/0 | http.js createHandler按method/path选路并调用handler，实际HTTP集成/E2E |
| 133 | src/server/account-health/routes.js:79 | (arrow) | faults | 17/33 | 0/0/2 | TEST_ONLY：actions.test.js HTTP r.body.* / g.body.faults真实读取；不是仅序列化 |
| 134 | src/server/artist-panel/query.js:34 | (arrow) | id | 41/67 | 0/0/0 | account投影：query.js:42/:61及SourceButtons.vue:125/:128的id/平台/UID/显示名；账户状态测试 |
| 135 | src/server/artist-panel/query.js:35 | (arrow) | platform | 24/47 | 0/0/0 | account投影：query.js:42/:61及SourceButtons.vue:125/:128的id/平台/UID/显示名；账户状态测试 |
| 136 | src/server/artist-panel/query.js:36 | (arrow) | accountUid | 15/14 | 0/0/0 | account投影：query.js:42/:61及SourceButtons.vue:125/:128的id/平台/UID/显示名；账户状态测试 |
| 137 | src/server/artist-panel/query.js:37 | (arrow) | displayName | 10/2 | 0/0/0 | account投影：query.js:42/:61及SourceButtons.vue:125/:128的id/平台/UID/显示名；账户状态测试 |
| 138 | src/server/artist-panel/query.js:38 | (arrow) | status | 23/106 | 5/1/0 | account投影：query.js:42/:61及SourceButtons.vue:125/:128的id/平台/UID/显示名；账户状态测试 |
| spread | src/server/artist-panel/query.js:44 | (arrow) | ...account | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 139 | src/server/artist-panel/query.js:45 | (arrow) | health | 4/0 | — | SourceButtons.vue:119/:126读取health.faults/state |
| 140 | src/server/artist-panel/query.js:46 | (arrow) | state | 20/44 | — | SourceButtons.vue:119/:126读取health.faults/state |
| 141 | src/server/artist-panel/query.js:47 | (arrow) | faults | 17/33 | — | SourceButtons.vue:119/:126读取health.faults/state |
| 142 | src/server/artist-panel/query.js:53 | (arrow) | artistId | 18/24 | 8/12/0 | query.js:70筛选row.artistId；身份/图库测试 |
| 143 | src/server/artist-panel/query.js:54 | (arrow) | name | 23/27 | 0/1/0 | TEST_ONLY：identity/routes.test:188/:189及repository.test:163；M2既有形状 |
| 144 | src/server/artist-panel/query.js:55 | (arrow) | status | 23/106 | 0/1/0 | TEST_ONLY：identity/routes.test:188/:189及repository.test:163；M2既有形状 |
| 145 | src/server/artist-panel/query.js:56 | (arrow) | selected | 1/0 | 0/0/0 | 真实同源0/0；HEAD19/20/21已有，候选5562/5563主控r13b明确保留；非阻断 |
| 146 | src/server/artist-panel/query.js:57 | (arrow) | formerNames | 1/2 | 0/0/0 | 真实同源0/0；HEAD19/20/21已有，候选5562/5563主控r13b明确保留；非阻断 |
| 147 | src/server/artist-panel/query.js:58 | (arrow) | platformNames | 1/1 | 0/0/0 | 真实同源0/0；HEAD19/20/21已有，候选5562/5563主控r13b明确保留；非阻断 |
| 148 | src/server/artist-panel/query.js:59 | (arrow) | accounts | 3/5 | 0/4/0 | web/main.js:28 panel.artists.flatMap(row=>row.accounts)；HTTP测试 |
| 149 | src/server/artist-panel/query.js:61 | (arrow) | pendingArchive | 0/1 | 0/1/0 | TEST_ONLY：identity/routes.test:188/:189及repository.test:163；M2既有形状 |
| 150 | src/server/artist-panel/query.js:72 | listArtistPanel | artists | 1/19 | 0/16/0 | web/main.js:28 panel.artists.flatMap(row=>row.accounts)；HTTP测试 |
| 151 | src/server/artist-panel/query.js:72 | listArtistPanel | counts | 0/2 | 0/2/0 | TEST_ONLY：schema-negative.test:74/:93，两个counts.total读取 |
| 152 | src/server/artist-panel/query.js:72 | listArtistPanel | total | 0/2 | 0/2/0 | TEST_ONLY：schema-negative.test:74/:93，两个counts.total读取 |
| 153 | src/server/artist-panel/routes.js:12 | createPanelRoutes | method | 6/10 | 1/0/0 | http.js路由匹配/handler调用及raw SSE分支；HTTP与SSE实测 |
| 154 | src/server/artist-panel/routes.js:13 | createPanelRoutes | path | 1/15 | 1/0/0 | http.js路由匹配/handler调用及raw SSE分支；HTTP与SSE实测 |
| 155 | src/server/artist-panel/routes.js:14 | createPanelRoutes | handler | 1/0 | 0/0/0 | http.js路由匹配/handler调用及raw SSE分支；HTTP与SSE实测 |
| 156 | src/server/artist-panel/routes.js:24 | createPanelRoutes | method | 6/10 | 1/0/0 | http.js路由匹配/handler调用及raw SSE分支；HTTP与SSE实测 |
| 157 | src/server/artist-panel/routes.js:25 | createPanelRoutes | path | 1/15 | 1/0/0 | http.js路由匹配/handler调用及raw SSE分支；HTTP与SSE实测 |
| 158 | src/server/artist-panel/routes.js:26 | createPanelRoutes | raw | 1/0 | 1/0/0 | http.js路由匹配/handler调用及raw SSE分支；HTTP与SSE实测 |
| 159 | src/server/artist-panel/routes.js:27 | createPanelRoutes | handler | 1/0 | 1/0/0 | http.js路由匹配/handler调用及raw SSE分支；HTTP与SSE实测 |
| 160 | src/server/artist-panel/stream.js:15 | createEventStream | subscribe | 1/1 | 1/1/0 | main.js/artist-panel routes消费publish/subscribe；SSE真实socket测试 |
| 161 | src/server/artist-panel/stream.js:26 | createEventStream | publish | 4/6 | 0/56/0 | main.js/artist-panel routes消费publish/subscribe；SSE真实socket测试 |
| 162 | src/server/artist-panel/stream.js:31 | createEventStream | subscriberCount | 0/1 | 0/1/0 | TEST_ONLY：sse.test.js:69计数、:33/:58关闭 |
| 163 | src/server/artist-panel/stream.js:34 | createEventStream | close | 1/16 | 0/2/0 | TEST_ONLY：sse.test.js:69计数、:33/:58关闭 |
| — | src/server/config.js:13 | readConfigFile | {} | 0/0 | — | 空对象，无命名键 |
| — | src/server/config.js:18 | readConfigFile | {} | 0/0 | — | 空对象，无命名键 |
| 164 | src/server/config.js:28 | loadConfig | host | 3/1 | 0/1/0 | main.js装配与服务监听/库路径/静态根；config覆盖测试 |
| 165 | src/server/config.js:29 | loadConfig | port | 3/14 | 0/5/0 | main.js装配与服务监听/库路径/静态根；config覆盖测试 |
| 166 | src/server/config.js:30 | loadConfig | dataDir | 1/6 | 0/6/0 | 本地派生dbFile/libraryRoot及config测试读取 |
| 167 | src/server/config.js:31 | loadConfig | dbFile | 1/3 | 0/3/0 | main.js装配与服务监听/库路径/静态根；config覆盖测试 |
| 168 | src/server/config.js:32 | loadConfig | libraryRoot | 5/52 | 0/3/0 | main.js装配与服务监听/库路径/静态根；config覆盖测试 |
| 169 | src/server/config.js:33 | loadConfig | staticRoot | 2/0 | 0/0/0 | main.js装配与服务监听/库路径/静态根；config覆盖测试 |
| 170 | src/server/main.js:33 | (arrow) | status | 23/106 | — | GET /api/health响应契约；HTTP/Playwright服务就绪检查及smoke |
| 171 | src/server/platform/http-get.js:16 | httpGet | ok | 0/99 | — | TEST_ONLY：runner.test.js:339/:367的httpGet观测，非assert.ok；同函数观测形状 |
| 172 | src/server/platform/http-get.js:17 | httpGet | status | 23/106 | — | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 173 | src/server/platform/http-get.js:18 | httpGet | finalUrl | 1/0 | — | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 174 | src/server/platform/http-get.js:19 | httpGet | redirectedOffDomain | 1/0 | — | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 175 | src/server/platform/http-get.js:20 | httpGet | errorKind | 1/2 | — | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 176 | src/server/platform/http-get.js:21 | httpGet | headers | 8/5 | — | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 177 | src/server/platform/http-get.js:21 | httpGet | accountUid | 15/14 | — | headers观测契约→probe-verdict.js:21/:30/:34/:38 |
| 178 | src/server/platform/http-get.js:21 | httpGet | pageKind | 1/3 | — | headers观测契约→probe-verdict.js:21/:30/:34/:38 |
| 179 | src/server/platform/http-get.js:21 | httpGet | isHomepage | 1/3 | — | headers观测契约→probe-verdict.js:21/:30/:34/:38 |
| 180 | src/server/platform/http-get.js:21 | httpGet | requiresLogin | 1/3 | — | headers观测契约→probe-verdict.js:21/:30/:34/:38 |
| 181 | src/server/platform/http-get.js:21 | httpGet | retryAfter | 1/2 | — | probe-runner.js:78 parseRetryAfterMs(obs.headers.retryAfter) |
| 182 | src/server/platform/http-get.js:28 | httpGet | ok | 0/99 | 0/2/0 | TEST_ONLY：runner.test.js:339/:367的httpGet观测，非assert.ok；同函数观测形状 |
| 183 | src/server/platform/http-get.js:29 | httpGet | status | 23/106 | 2/0/0 | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 184 | src/server/platform/http-get.js:30 | httpGet | finalUrl | 1/0 | 0/0/0 | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 185 | src/server/platform/http-get.js:31 | httpGet | redirectedOffDomain | 1/0 | 0/0/0 | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 186 | src/server/platform/http-get.js:33 | httpGet | errorKind | 1/2 | 2/2/0 | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 187 | src/server/platform/http-get.js:34 | httpGet | headers | 8/5 | 2/0/0 | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 188 | src/server/platform/http-get.js:38 | httpGet | ok | 0/99 | 0/0/0 | TEST_ONLY：runner.test.js:339/:367的httpGet观测，非assert.ok；同函数观测形状 |
| 189 | src/server/platform/http-get.js:39 | httpGet | status | 23/106 | 92/0/0 | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 190 | src/server/platform/http-get.js:40 | httpGet | finalUrl | 1/0 | 8/0/0 | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 191 | src/server/platform/http-get.js:41 | httpGet | redirectedOffDomain | 1/0 | 14/0/0 | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 192 | src/server/platform/http-get.js:42 | httpGet | errorKind | 1/2 | 22/0/0 | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 193 | src/server/platform/http-get.js:43 | httpGet | headers | 8/5 | 49/0/0 | probe-verdict.js:13-28读取状态/错误/URL/重定向/headers；runner:78/:89；HTTP体超时集成 |
| 194 | src/server/platform/http-get.js:52 | collectHeaders | accountUid | 15/14 | 8/0/0 | headers观测契约→probe-verdict.js:21/:30/:34/:38 |
| 195 | src/server/platform/http-get.js:53 | collectHeaders | pageKind | 1/3 | 8/0/0 | headers观测契约→probe-verdict.js:21/:30/:34/:38 |
| 196 | src/server/platform/http-get.js:54 | collectHeaders | isHomepage | 1/3 | 5/0/0 | headers观测契约→probe-verdict.js:21/:30/:34/:38 |
| 197 | src/server/platform/http-get.js:55 | collectHeaders | requiresLogin | 1/3 | 8/0/0 | headers观测契约→probe-verdict.js:21/:30/:34/:38 |
| 198 | src/server/platform/http-get.js:57 | collectHeaders | retryAfter | 1/2 | 22/0/0 | probe-runner.js:78 parseRetryAfterMs(obs.headers.retryAfter) |
| 199 | src/server/platform/profile.js:29 | parseHomepageUrl | platform | 24/47 | 35/0/0 | sameAccount:39 parsed.platform |
| 200 | src/server/platform/profile.js:29 | parseHomepageUrl | stableUid | 1/0 | 32/0/0 | sameAccount:40 parsed.stableUid |
| 201 | src/web/artist-panel/SourceButtons.vue:92 | data | dark | 10/0 | — | Vue实例数据；模板及组件方法实际读取；框架解包后非返回对象成员语法 |
| 202 | src/web/artist-panel/SourceButtons.vue:92 | data | hoverId | 1/0 | — | Vue实例数据；模板及组件方法实际读取；框架解包后非返回对象成员语法 |
| 203 | src/web/artist-panel/SourceButtons.vue:92 | data | menu | 5/0 | — | Vue实例数据；模板及组件方法实际读取；框架解包后非返回对象成员语法 |
| 204 | src/web/artist-panel/SourceButtons.vue:92 | data | detailOpen | 2/0 | — | Vue实例数据；模板及组件方法实际读取；框架解包后非返回对象成员语法 |
| 205 | src/web/artist-panel/SourceButtons.vue:92 | data | actionError | 2/0 | — | Vue实例数据；模板及组件方法实际读取；框架解包后非返回对象成员语法 |
| 206 | src/web/artist-panel/SourceButtons.vue:98 | cssVars | --sb-dark-bg | 0/0 | — | 模板:2 :style→CSS var()；详§4.2，JS零成员命中是框架样式误报 |
| 207 | src/web/artist-panel/SourceButtons.vue:99 | cssVars | --sb-dark-text | 0/0 | — | 模板:2 :style→CSS var()；详§4.2，JS零成员命中是框架样式误报 |
| 208 | src/web/artist-panel/SourceButtons.vue:100 | cssVars | --sb-light-text | 0/0 | — | 模板:2 :style→CSS var()；详§4.2，JS零成员命中是框架样式误报 |
| 209 | src/web/artist-panel/SourceButtons.vue:101 | cssVars | --sb-light-surface | 0/0 | — | 模板:2 :style→CSS var()；详§4.2，JS零成员命中是框架样式误报 |
| 210 | src/web/artist-panel/SourceButtons.vue:102 | cssVars | --sb-border-light | 0/0 | — | 模板:2 :style→CSS var()；详§4.2，JS零成员命中是框架样式误报 |
| 211 | src/web/artist-panel/SourceButtons.vue:103 | cssVars | --sb-border-dark | 0/0 | — | 模板:2 :style→CSS var()；详§4.2，JS零成员命中是框架样式误报 |
| 212 | src/web/artist-panel/SourceButtons.vue:125 | toViewModel | id | 41/67 | — | 模板:9-64成员表达式及visibleAccounts/mainColor/openMenu消费；非零读者 |
| 213 | src/web/artist-panel/SourceButtons.vue:126 | toViewModel | state | 20/44 | — | 模板:9-64成员表达式及visibleAccounts/mainColor/openMenu消费；非零读者 |
| 214 | src/web/artist-panel/SourceButtons.vue:127 | toViewModel | kind | 27/2 | — | 模板:9-64成员表达式及visibleAccounts/mainColor/openMenu消费；非零读者 |
| 215 | src/web/artist-panel/SourceButtons.vue:128 | toViewModel | label | 1/0 | — | 模板:9-64成员表达式及visibleAccounts/mainColor/openMenu消费；非零读者 |
| 216 | src/web/artist-panel/SourceButtons.vue:129 | toViewModel | secondary | 1/0 | — | 模板:9-64成员表达式及visibleAccounts/mainColor/openMenu消费；非零读者 |
| 217 | src/web/artist-panel/SourceButtons.vue:130 | toViewModel | tooltip | 5/0 | — | 模板:9-64成员表达式及visibleAccounts/mainColor/openMenu消费；非零读者 |
| 218 | src/web/artist-panel/SourceButtons.vue:138 | toViewModel | issues | 1/0 | — | 模板:9-64成员表达式及visibleAccounts/mainColor/openMenu消费；非零读者 |
| 219 | src/web/artist-panel/SourceButtons.vue:139 | toViewModel | faults | 17/33 | — | 模板:9-64成员表达式及visibleAccounts/mainColor/openMenu消费；非零读者 |
| 220 | src/web/artist-panel/SourceButtons.vue:134 | toViewModel | type | 1/5 | — | 模板:9-64成员表达式及visibleAccounts/mainColor/openMenu消费；非零读者 |
| 221 | src/web/artist-panel/SourceButtons.vue:135 | toViewModel | reason | 6/23 | — | 模板:9-64成员表达式及visibleAccounts/mainColor/openMenu消费；非零读者 |
| 222 | src/web/artist-panel/SourceButtons.vue:136 | toViewModel | manual | 1/0 | — | 模板:9-64成员表达式及visibleAccounts/mainColor/openMenu消费；非零读者 |
| — | src/web/artist-panel/SourceButtons.vue:154 | buttonStyle | {} | 0/0 | — | 空对象，无命名键 |
| 223 | src/web/artist-panel/SourceButtons.vue:156 | buttonStyle | border | 2/0 | — | 模板:14/:23 :style→DOM CSS；浏览器getComputedStyle/尺寸断言 |
| 224 | src/web/artist-panel/SourceButtons.vue:156 | buttonStyle | color | 0/14 | — | 模板:14/:23 :style→DOM CSS；浏览器getComputedStyle/尺寸断言 |
| 225 | src/web/artist-panel/SourceButtons.vue:156 | buttonStyle | backgroundColor | 0/14 | — | 模板:14/:23 :style→DOM CSS；浏览器getComputedStyle/尺寸断言 |
| 226 | src/web/artist-panel/SourceButtons.vue:159 | dotStyle | width | 0/5 | — | 模板:14/:23 :style→DOM CSS；浏览器getComputedStyle/尺寸断言 |
| 227 | src/web/artist-panel/SourceButtons.vue:159 | dotStyle | height | 0/4 | — | 模板:14/:23 :style→DOM CSS；浏览器getComputedStyle/尺寸断言 |
| 228 | src/web/artist-panel/SourceButtons.vue:159 | dotStyle | backgroundColor | 0/14 | — | 模板:14/:23 :style→DOM CSS；浏览器getComputedStyle/尺寸断言 |
| 229 | tests/e2e/account-buttons.spec.js:35 | (arrow) | color | 0/14 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 230 | tests/e2e/account-buttons.spec.js:36 | (arrow) | borderTopColor | 0/23 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 231 | tests/e2e/account-buttons.spec.js:37 | (arrow) | borderTopWidth | 0/6 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 232 | tests/e2e/account-buttons.spec.js:38 | (arrow) | borderTopStyle | 0/2 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 233 | tests/e2e/account-buttons.spec.js:39 | (arrow) | backgroundColor | 0/14 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 234 | tests/e2e/account-buttons.spec.js:171 | (arrow) | bx | 0/1 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 235 | tests/e2e/account-buttons.spec.js:171 | (arrow) | by | 0/1 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 236 | tests/e2e/account-buttons.spec.js:171 | (arrow) | bw | 0/1 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 237 | tests/e2e/account-buttons.spec.js:171 | (arrow) | bh | 0/1 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 238 | tests/e2e/account-buttons.spec.js:171 | (arrow) | px | 0/1 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 239 | tests/e2e/account-buttons.spec.js:171 | (arrow) | py | 0/1 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 240 | tests/e2e/account-buttons.spec.js:357 | (arrow) | tag | 0/1 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 241 | tests/e2e/account-buttons.spec.js:358 | (arrow) | pointerEvents | 0/2 | — | TEST_ONLY：同文件页面evaluate返回值被computed样式/几何/元素语义expect读取 |
| 242 | tests/e2e/fixtures/m3-env.js:60 | startM3Env | api | 0/28 | — | TEST_ONLY：account-buttons.spec及seedAccount(env)参数通道；close用于afterAll清理 |
| 243 | tests/e2e/fixtures/m3-env.js:61 | startM3Env | baseUrl | 3/28 | — | TEST_ONLY：account-buttons.spec及seedAccount(env)参数通道；close用于afterAll清理 |
| 244 | tests/e2e/fixtures/m3-env.js:62 | startM3Env | db | 2/24 | — | TEST_ONLY：account-buttons.spec及seedAccount(env)参数通道；close用于afterAll清理 |
| 245 | tests/e2e/fixtures/m3-env.js:63 | startM3Env | identityRepo | 3/7 | — | TEST_ONLY：account-buttons.spec及seedAccount(env)参数通道；close用于afterAll清理 |
| 246 | tests/e2e/fixtures/m3-env.js:64 | startM3Env | services | 2/172 | — | TEST_ONLY：account-buttons.spec及seedAccount(env)参数通道；close用于afterAll清理 |
| 247 | tests/e2e/fixtures/m3-env.js:65 | startM3Env | platform | 24/47 | — | TEST_ONLY：account-buttons.spec及seedAccount(env)参数通道；close用于afterAll清理 |
| 248 | tests/e2e/fixtures/m3-env.js:66 | startM3Env | close | 1/16 | — | TEST_ONLY：account-buttons.spec及seedAccount(env)参数通道；close用于afterAll清理 |
| 249 | tests/integration/account-health/_fixture.js:78 | (arrow) | baseUrl | 3/28 | 0/38/0 | TEST_ONLY：platform.baseUrl注入；requests时间线断言；set注册真实假平台响应 |
| 250 | tests/integration/account-health/_fixture.js:79 | (arrow) | requests | 0/11 | 0/11/0 | TEST_ONLY：platform.baseUrl注入；requests时间线断言；set注册真实假平台响应 |
| 251 | tests/integration/account-health/_fixture.js:80 | (arrow) | set | 5/34 | 0/26/0 | TEST_ONLY：platform.baseUrl注入；requests时间线断言；set注册真实假平台响应 |
| 252 | tests/integration/account-health/_fixture.js:91 | profileReply | status | 23/106 | 0/9/0 | 局部假平台应答数据→fakePlatform:32/:39/:52/:61及40-44/62-65逐键读取，再走真实HTTP |
| 253 | tests/integration/account-health/_fixture.js:92 | profileReply | accountUid | 15/14 | 0/9/0 | 局部假平台应答数据→fakePlatform:32/:39/:52/:61及40-44/62-65逐键读取，再走真实HTTP |
| 254 | tests/integration/account-health/_fixture.js:93 | profileReply | pageKind | 1/3 | 0/9/0 | 局部假平台应答数据→fakePlatform:32/:39/:52/:61及40-44/62-65逐键读取，再走真实HTTP |
| 255 | tests/integration/account-health/_fixture.js:94 | profileReply | isHomepage | 1/3 | 0/9/0 | 局部假平台应答数据→fakePlatform:32/:39/:52/:61及40-44/62-65逐键读取，再走真实HTTP |
| spread | tests/integration/account-health/_fixture.js:95 | profileReply | ...overrides | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 256 | tests/integration/account-health/_fixture.js:128 | m3Fixture | db | 2/24 | 0/8/0 | TEST_ONLY：runner/actions/sse；identityRepo/api经seedAccount(fx)参数通道读取 |
| 257 | tests/integration/account-health/_fixture.js:129 | m3Fixture | identityRepo | 3/7 | 0/37/0 | TEST_ONLY：runner/actions/sse；identityRepo/api经seedAccount(fx)参数通道读取 |
| 258 | tests/integration/account-health/_fixture.js:130 | m3Fixture | services | 2/172 | 0/108/0 | TEST_ONLY：runner/actions/sse；identityRepo/api经seedAccount(fx)参数通道读取 |
| 259 | tests/integration/account-health/_fixture.js:131 | m3Fixture | platform | 24/47 | 0/39/0 | TEST_ONLY：runner/actions/sse；identityRepo/api经seedAccount(fx)参数通道读取 |
| 260 | tests/integration/account-health/_fixture.js:132 | m3Fixture | published | 0/2 | 0/2/0 | TEST_ONLY：runner/actions/sse；identityRepo/api经seedAccount(fx)参数通道读取 |
| 261 | tests/integration/account-health/_fixture.js:133 | m3Fixture | setNow | 0/6 | 0/6/0 | TEST_ONLY：runner/actions/sse；identityRepo/api经seedAccount(fx)参数通道读取 |
| 262 | tests/integration/account-health/_fixture.js:134 | m3Fixture | api | 0/28 | 0/64/0 | TEST_ONLY：runner/actions/sse；identityRepo/api经seedAccount(fx)参数通道读取 |
| 263 | tests/integration/account-health/_fixture.js:135 | m3Fixture | START_MS | 0/36 | 0/36/0 | TEST_ONLY：runner/actions/sse；identityRepo/api经seedAccount(fx)参数通道读取 |
| 264 | tests/integration/account-health/_fixture.js:154 | seedAccount | accountId | 20/154 | 0/140/0 | runProbe({...acc})参数解构及域/集成实际读取accountId/platform/accountUid |
| 265 | tests/integration/account-health/_fixture.js:155 | seedAccount | platform | 24/47 | 0/23/0 | runProbe({...acc})参数解构及域/集成实际读取accountId/platform/accountUid |
| 266 | tests/integration/account-health/_fixture.js:156 | seedAccount | accountUid | 15/14 | 0/30/0 | runProbe({...acc})参数解构及域/集成实际读取accountId/platform/accountUid |
| 267 | tests/integration/account-health/_fixture.js:157 | seedAccount | homepagePath | 0/31 | 0/51/0 | TEST_ONLY：platform.set(acc.homepagePath,…) |
| 268 | tests/integration/account-health/_fixture.js:177 | call | status | 23/106 | 0/44/0 | TEST_ONLY：seedAccount:143/:154与各HTTP集成读取status/body |
| 269 | tests/integration/account-health/_fixture.js:177 | call | body | 8/68 | 0/69/0 | TEST_ONLY：seedAccount:143/:154与各HTTP集成读取status/body |
| 270 | tests/unit/account-health/faults.test.js:19 | empty | faults | 17/33 | 21/2/0 | 局部单测样本→faults/human-actions纯函数，输入字段经对应域函数读取并验证输出 |
| 271 | tests/unit/account-health/faults.test.js:19 | empty | events | 7/21 | 16/3/0 | 局部单测样本→faults/human-actions纯函数，输入字段经对应域函数读取并验证输出 |
| 272 | tests/unit/account-health/human-actions.test.js:21 | rec | accountId | 20/154 | 15/0/0 | 局部单测样本→faults/human-actions纯函数，输入字段经对应域函数读取并验证输出 |
| 273 | tests/unit/account-health/human-actions.test.js:22 | rec | state | 20/44 | 28/2/0 | 局部单测样本→faults/human-actions纯函数，输入字段经对应域函数读取并验证输出 |
| 274 | tests/unit/account-health/human-actions.test.js:23 | rec | version | 12/17 | 30/2/0 | 局部单测样本→faults/human-actions纯函数，输入字段经对应域函数读取并验证输出 |
| 275 | tests/unit/account-health/human-actions.test.js:24 | rec | plan | 9/54 | 19/4/0 | 局部单测样本→faults/human-actions纯函数，输入字段经对应域函数读取并验证输出 |
| spread | tests/unit/account-health/human-actions.test.js:25 | rec | ...overrides | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| 276 | tests/unit/account-health/probe-verdict.test.js:32 | obs | ok | 0/99 | 0/0/0 | 同源0/0；未导出的局部分类样本，非公开返回面；body还承载不读正文的反例；见§4.1 |
| 277 | tests/unit/account-health/probe-verdict.test.js:33 | obs | status | 23/106 | 185/0/0 | 局部样本送classifyObservation，产品分类函数真正读取该观测键 |
| 278 | tests/unit/account-health/probe-verdict.test.js:34 | obs | finalUrl | 1/0 | 31/0/0 | 局部样本送classifyObservation，产品分类函数真正读取该观测键 |
| 279 | tests/unit/account-health/probe-verdict.test.js:35 | obs | redirectedOffDomain | 1/0 | 40/0/0 | 局部样本送classifyObservation，产品分类函数真正读取该观测键 |
| 280 | tests/unit/account-health/probe-verdict.test.js:36 | obs | errorKind | 1/2 | 48/0/0 | 局部样本送classifyObservation，产品分类函数真正读取该观测键 |
| 281 | tests/unit/account-health/probe-verdict.test.js:37 | obs | headers | 8/5 | 47/0/0 | 局部样本送classifyObservation，产品分类函数真正读取该观测键 |
| 282 | tests/unit/account-health/probe-verdict.test.js:38 | obs | body | 8/68 | 0/0/0 | 同源0/0；未导出的局部分类样本，非公开返回面；body还承载不读正文的反例；见§4.1 |
| spread | tests/unit/account-health/probe-verdict.test.js:39 | obs | ...rest | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| spread | tests/unit/account-health/probe-verdict.test.js:37 | obs | ...h | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| spread | tests/unit/account-health/probe-verdict.test.js:37 | obs | ...hOverrides ?? {} | — | — | 展开保留原对象契约；不新增命名返回键，继承字段依各自来源核对 |
| — | tests/unit/account-health/probe-verdict.test.js:37 | obs | {} | 0/0 | — | 空对象，无命名键 |

## 11. 收工核验

node再次读回：候选仍为356065 B / c74bc0d777906a6fea2693315c2ed5ae8fbf1cf3940fb56f7a12c1dd7353000b；镜像35文件的字节与哈希仍全部等于§3/§4；其余450个跟踪文件与仓库原始文件逐字节相等（不复制dist/，也没有拿旧镜像作来源）。收尾曾实测指定临时镜像变为空目录，未判断其原因；随后按原git ls-files复制＋候选35块流程重建，候选哈希未变，并重跑全部四条规定命令通过。上述字节读回及本节status来自重建后。规定四条命令均已结束，无运行中的审核测试需要等待。

~~~text
git status --porcelain -- src tests
（空，0字节；exit 0）
~~~

仓库src/tests、候选、既有报告均未改。唯一新增仓库文件为本次二审报告，UTF-8无BOM、LF；未执行git add/commit或产品集成。
