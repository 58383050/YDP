# 站点明确标记社团 · 排查与修复

## 实机核对
GET /api/health 返回 ok。GET /api/artist-panel?q=niliu_chahui 返回 artistId 582，societies 长度 0。node:sqlite 以 readOnly 打开 .data/r275.db，society 为空。按 meta_source 和 json_extract(tags_json,'$.types.niliu_chahui') 分组，Y / circle 共 49 行。

## 根因和改动

- 472。Y 已解析分类，旧的元数据访问只写展示标签。合作署名里的名称特例不建社团，F17 又只收 confirmed，导致 #582 只有原画师行。现由 src/server/platform/works/metadata.js:14–37 将本地已有分类和新访问送入 src/server/identity/societies.js:14。新访问在展示源优先级筛选前采信证据，与作品准入同一事务。src/server/main.js:95 在正常启动时索引存量，无网络回访，无迁移脚本。
- 472。D 读取 tag_string_circle（src/server/platform/adapters/danbooru.js:31），P 保留 tags.tags[].type，详情取数透传 tagTypes（pixiv.js:98、record-fetcher.js:42）。D/P 使用本地 HTTP 响应夹具验证字段传递，未在生产站点取得这两种字段的实样。只采信实际出现且明确分类为 circle 的名称。普通文本 circle、artist 分类和未在作品中出现的分类字典键均不足以建档。
- 474。沿用 listForPanel、src/web/artist-panel/panel-model.js:153 和 ArtistRow.vue:28、45–52 的混排、短标签和名称按钮。保留 #582 的画师身份和目录，不推定成员、不转绑账号。
- 479。原先独立社团视图只有可信归档 PID 入口。src/server/identity/societies.js:28、waterfall/domain.js:65、waterfall/repository.js:220 现按已发布作品的来源号匹配站点证据，和原 PID 条件取并集。同一作品只走一次卡片投影，保留发布门、页面身份、过滤、下载与归档规则。
- [选择] 精确同名复用已确认的社团，不按昵称、近似拼写或画师 ID 合并。另一种做法是逐来源新建，但会使多站同名标记产生重复行。证据存入现有 identity_event，名称和“站点 + 本站作品号”共同去重，避免本地 ID 重排影响导入。已有合作署名的两个特例仍按原规则参与分档，不作为自动建档证据。

## 实机数据隔离回放

生产连接只执行查询。将上述 49 件的来源、版本、元数据及关联抓取事实读入独立 :memory: 库，调用 indexStoredCircles 两次，均为 1 个 niliu_chahui 社团、49 条站点证据，未重复。按生产状态回放，30 件为 candidate / pending_settle，另 19 件无抓取行，已发布 0 件。createWaterfallDomain 的独立视图返回 0 张。仅在内存库模拟这 30 件发布后，released=30、visible=30、uniqueWorks=30。未重启生产服务，未写生产库。新代码在下次正常启动时才会为存量证据建档，实际出图仍取决于发布与筛选。

## 测试和门禁

- 红测先行。node --test tests/integration/identity/472-site-circle.test.mjs 首轮 5 fail，三站和低优先级建档均为空，适配器分类缺失。472-coop-waterfall.test.mjs 新增的 479 存量场景首轮 1 fail，缺少 indexStoredCircles。
- 绿测。node --test tests/integration/identity/472*.mjs tests/integration/b03/479*.mjs tests/unit/b03/474*.mjs 得到 23 tests / 23 pass / 0 fail。覆盖三站独立确认、低优先级证据、跨站同号隔离、重复访问、无成员推断、存量启动、无 PID 视图、原可信归档、F17 渲染与点击。
- 改前和改后包核查均为 PASS_PACKAGE_CHECKS_ONLY。改后四校验器末行分别为 PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2194。按钩子代码扩展名扫描 src、tests，CODE_COUNT=0。main.js 19944 B。git diff --check 检查本轮涉及的跟踪文件无报错。
- node tools/export-contract.mjs --seqs 472,474,479 --out 临时目录下的 JSON，输出 SNAPSHOT modules=534 seq=385/3 missing=0 state=33。未覆盖仓内历史证据。
- 全仓首轮受环境代理影响，另检出平台层反向依赖与 613 元数据导出面不符。修正后组合根 main.js:95、139、353 分别为存量、绑定回捞和抓取注入 societies.onTags。平台层不引用身份域。将工作树中重复的 sourcedTagsOf 并入 tagFactsOf 的 withSource 选项（metadata.js:81–84，waterfall/repository.js:85），保留原接口断言。上述 23 项加 tests/unit/account-health/dependency-direction.test.js、tests/unit/platform/works-metadata.test.js、tests/integration/crawl/609-page-tag-types.test.mjs 共 40/40 通过。修正后重新回放 #582，发布前后仍为 0 和 30。
- 2026-12-14 全仓。测试进程 NO_PROXY=*，使用独立临时目录，node --test --test-concurrency=6 --test-timeout=180000 得到 3455 tests / 3452 pass / 2 fail / 1 skipped。失败为 seq 640 的 Windows batch startup after launcher probe（60197 ms）及其父测试。seq 80 Windows npm 恢复模式夹具退出时，核对临时目录、端口及 db_corrupt 后人工结束了临时服务，计入通过数。此前一轮还清理了超时的 640 测试进程及经 library/status 确认的临时服务。生产端口 3001 健康检查仍为 ok。
- 无其他全仓任务并发时单独执行 node --test --test-timeout=180000 tests/integration/library/640-startup-library-scan.test.mjs，11 tests / 11 pass / 0 fail。Windows 批启动 51166.902 ms，首页及静态模块均为 HTTP 200。没有调整原用例的 60 秒阈值。全仓轮次保留原始失败数，不据单项复跑宣称整轮全绿。

## 第 2—5 项自证

2. 模块化。适配器解码、平台层提供访问事实、身份域确认与匹配、瀑布流选卡，组合根通过函数注入连接。移除社团身份规则时，建档和该身份的来源匹配一并失效。无新增继承、全局可变状态或超限代码文件。依赖方向测试已通过。
3. 单一实现。存量和新访问进入同一个 recordSiteCircles，复用 createSociety 与既有事件仓储，不扩展硬编码名单，不另建表，不改原作品或归档结论。
4. 有效调用。onTags 由启动、抓取、回捞使用，hasEvent 由证据去重使用，siteWorksOfSociety 由瀑布流装配消费。未给普通文本标签或未知成员增加推断。
5. 修改空间。站点字段变化仅涉及相应适配器，社团证据与来源号匹配在 societies.js 集中定义。复用原混排组件、短标签和已有视图请求，未另设前端状态。
