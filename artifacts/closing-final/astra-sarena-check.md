# sarena 独立建档排查

基线 c01d233。生产库只读。画师 919，Y 账号 527，候选 179。

## 现场与外链

2026-12-13，Node v24.21.0。以 DatabaseSync('.data/r275.db',{readOnly:true})、PRAGMA query_only=ON 和读事务查生产库。未打开写连接，未启动、重启或改配生产服务，未回填 919。工作区已有未提交的拆分发现、命名、Wiki 适配改动、测试和本报告骨架。本次以 HEAD 对照复现，保留这些改动并补强身份核验与测试。

- identity_event 531、532 分别于北京时间 16:00:20.634、.637 记录否认 179 和人工绑定 527。binding_candidate 179 属于 582，状态 denied。artist 919 为 confirmed，source_names={"y":1306}。account WHERE artist_id=919 只有 527，Y / 41950 / sarena / active / manual，first_full_done=0。artist_fetch_scope 有 919，故抓取集合已有登记。binding_candidate、artist_folder、local_file 按 artist_id=919 均为零。两个 P UID 在 account 的 P 记录均未占用。
- artist_name WHERE artist_id=919 只有 1306，sarena / alias / Y，未证伪。没有 current，也没有 ywiki 名称来源。账号表使用 artist_id、account_uid、display_name，没有 username、label 两列。YWiki 在命名优先序中是名称来源，画师页跳到 Wiki 不会增加一个账号。D、P 均未绑定。
- netstat 核对 127.0.0.1:3001 监听进程 46788，启动于 17:09:23，早于工作树 main.js 的 17:20:18。实查 GET /api/artist-panel?q=sarena 返回 artistId=919、name=null、platformNames=["sarena"]、accounts[0].displayName="sarena"、tasks=[]。未取得运行进程的 Git 指纹，不能把工作树修改视为已经部署。
- src/server/identity/repository.js:97 只读 current，artist-panel/query.js:76 用它填 name。src/web/artist-panel/ArtistRow.vue:44 渲染 entry.name，:272 设溢出省略。可以确认缺少显示用的画师名，库里没有写入字面量“...”。未从实机 DOM 复现具体省略符，不能把空值直接等同于 CSS 截断。

通过本机 Y 站出口 8377 只读 GET 核对，以下均返回 200。

1. [画师页](https://yande.re/artist/show/41950) 最终到达 [同名 Wiki](https://yande.re/wiki/show?title=sarena)。[画师 JSON](https://yande.re/artist.json?name=sarena) 的 41950 和 Wiki 都列出 P 9368614、75736365，另有两个 Twitter、两个 Fanbox 链接，未见 D 账号。用工作树 createMoebooruClient.fetchArtistLinks 和 pixivClues 实测 outcome=ok、wikiOutcome=ok，记录 6 条、页面 15 条，合并只得到上述两个 P UID。
2. [Y 作品 1131428](https://yande.re/post.json?tags=id:1131428) 的 source 指向 i.pximg.net 的 113227275_p0.jpg，与库中 work_source 52936 一致。原候选证据是 catalog_tag 和 local_work_candidate，919 没有本地样本。回链提供作品号，无法单凭该号在两个账号中指定作者。没有用生产登录态发起 P 核验。

## 修复与测试

以下产品路径以 src/server/ 为根。

- seq 549。identity/split-candidate.js:78–96 在文件归属核对后调用 denyCandidate，:93 的名称参数用于文件夹。identity/binding.js:263–282 在同一事务中创建 artistId 并将候选显示名写入新账号。基线只写来源名，现于 writeBinding 后调用 names.js:20–28 的 initializeStandardName，沿用名称优先序。无文件时也会生成 current。
- seq 549 / 1098。基线 deny 路由只发布变化，afterBind 的抓取登记不触发跨站发现。identity/routes.js:43–51 在独立建档成功后传递返回的新 artistId，普通否认直接返回。http/routes.js:174、main.js:383、wiring/startup-identity.js:32、197 接入既有发现服务。identity/startup-discovery.js:316–341 按 ID 只处理新画师，全量启动路径保留。identity/artist-links.js:27 起归集 Y/D 账号与唯一待核候选，绑定账号只查一次。无本地文件也可检查画师外链。
- seq 1098。原适配器把 Y 画师页到 Wiki 的正常跳转判为 wrong_endpoint。wiring/startup-identity.js:43–58、122–142 会要求重试，影响完整仲裁。JSON 仍可提供线索，不能由此推断实机从未发起过外站请求。platform/adapters/yandere.js:194–210 仅对同源 /wiki/show、唯一 title 精确匹配且无同名异 ID 冲突的重定向接受正文。登录、限流及网络错误仍由原分类器处理。
- [选择] 拆分成功后异步复用发现流程，避免等待外站重试阻塞 HTTP 返回。另一种做法是等下次全库启动，会延迟新画师发现。identity/startup-discovery.js:88–135、183–229 统一核验和仲裁。若两个 P 均核验成功则进入待确认，单一且无冲突才可自动绑定。Y/D 外链解析面只提取 P 线索，没有从 Y 标签猜 D 账号的路径。此次不扩展 D 猜测规则，不对历史数据新增启动补写。

### 运行证据

1. 以 Node module.registerHooks 在内存中从 git show HEAD:<路径> 加载基线 binding、routes、startup-discovery、artist-links、startup-identity、yandere，保留工作树夹具和两个新测试。原四例 fail 4，分别观察到 null !== 'sarena'、发现次数 0 !== 1、缺少 P 绑定、wrong_endpoint 而非 ok。未切换工作树。随后对已有修复补测同名异 ID 的跳转，1098-y-wiki-redirect.test.mjs:28 实测 'ok' 而预期 'wrong_endpoint'，加入 own 条件后转绿。
2. node --test tests/integration/identity/549-split-discovery.test.mjs tests/integration/identity/1098-y-wiki-redirect.test.mjs → tests 4 / pass 4 / fail 0。549 三例分别检查无文件标准名及账号归属、仅新画师发现且两处重复链接只核验两个 UID 并留待确认、唯一已核验 UID 自动绑定。1098 覆盖同源同名正例、错名、错路径、跨源、重复 title 和同名异 ID。
3. node --test --test-concurrency=1 "tests/integration/identity/*.test.mjs" "tests/unit/identity/*.test.mjs" "tests/integration/artist-panel/*.test.mjs" "tests/integration/platform/*.test.mjs" → tests 216 / pass 216 / fail 0 / skipped 0，82056.4696 ms。使用隔离测试库和夹具，未运行全仓测试。
4. python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip → PASS_PACKAGE_CHECKS_ONLY。node tools/verify-batch-plan.mjs → PASS V1–V7。node tools/verify-schedule.mjs → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）。node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03。node tools/verify-readers.mjs → PASS ZERO-READER keys=2164。
5. 按 pre-commit 代码扩展名递归检查 src、tests 大于 20000 B 的文件，CODE_COUNT=0，main.js 19944 B。git diff --check -- src tests 无输出。node tools/export-contract.mjs --seqs 549,1098 --out 临时目录/sarena-45340.json → modules=527 seq=380/2 missing=0 state=33。未提交、未推送。

## 第 2—5 项自证

2. 模块化。路由负责触发，组合根注入依赖，身份域负责命名、发现与仲裁，Y 适配器只核对站点响应。无新增继承、模块级可变状态或 UI 依赖，文件体积检查通过。
3. 无补丁链。新建事务复用标准名初始化，定向与启动发现共用核验和写入逻辑。未加界面覆写、历史迁移或专用绑定分支。
4. 无空设校验。重定向判断对应实际页面和反例，artistId 由成功拆分结果提供。没有新增 username、label 假字段或无调用方的入口。
5. 修改空间。名称顺序、外链去重、候选竞争和账号绑定各保留一个权威实现。站点重定向规则只在 Y 适配器维护，生产逻辑没有硬编码 sarena 或两个 UID。
