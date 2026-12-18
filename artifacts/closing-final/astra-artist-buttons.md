# B03 · seq 25 画师列表来源按钮

2026-12-13。只读连接 .data/r275.db，未修改实库、未重启生产服务、未提交。以下是执行席定向验证，未作终局验收。

## P 按钮

实查 account 按 platform、status 分组为 Y active 508、D active 19，P 为 0。binding_candidate 没有 P 行，society_account 为空。platform_account 中 P active 2 是平台登录账号，不能据此认定任一画师的归属。可复查 SQL 为 SELECT platform,status,count(*) FROM account GROUP BY 1,2，分别换表 binding_candidate、platform_account。

src/server/artist-panel/query.js:50–59 逐画师读取绑定。src/web/artist-panel/ArtistRow.vue:89 传入整组 accounts，SourceButtons.vue:152–154 只隐藏停用账号。crawl/artist-panel-read.js 提供任务及成功时间。临时真库同一画师绑定 P/Y/D 后，Chrome 实测 P 可见且标签为 P。未将候选、登录账号或作品 ID 当作画师绑定。实库未保存足以判定历次 P 作者核验失败原因的记录，不能由登录账号数推断当轮授权或核验成功。上游核验入口见 src/server/wiring/startup-identity.js:43–64、139–146。

## Y、D 左键

旧读取面只取 verifiedHomepageUrl。只读逐条调用，Y、D 分别 0/508、0/19 有已保存主页。SourceButtons.vue:22–24 因此不设置 href。已有原生新标签行为可用，无需新增点击监听。

[选择] 保留已核实主页优先。无保存主页时，按已绑定的正整数画师 ID 导航到适配器实际使用的档案页，见 src/server/artist-panel/query.js:58–59、src/server/platform/profile.js:9–13、adapters/yandere.js:200、adapters/danbooru.js:148。相比回写历史绑定证据，读时派生不改变身份记录及探活依据。旧 461 用例中数字 Y ID 的禁止跳转预期由本次要求更新，保留非数字标签、其他来源、错误主机与作品回链的负例。

用 DatabaseSync(readOnly=true) 和 createIdentityRepository 调用 listArtistPanel，按平台统计修复后 homepageUrl 非空数，得到 Y 508/508、D 19/19、P 0/0。样例为 https://yande.re/artist/show/48129 和 https://danbooru.donmai.us/artists/237869 。

## 红绿证据

- 实现前运行 node --test tests/integration/artist-panel/25-artist-buttons.test.mjs，2 tests / 0 pass / 2 fail。两站实际均为 null，预期为 Y 37633 和 D 237869 的档案页。tests/e2e/25-artist-buttons.spec.js:25 红态为 Y 锚点没有 href，此前 P 可见及文字断言已通过。
- 实现后运行 node --test "tests/integration/artist-panel/*.test.*" "tests/integration/identity/1098*.test.mjs" tests/unit/b03/158-platform-homepage-url.test.mjs tests/unit/b11/8-no-popular-pool.test.mjs，95 tests / 95 pass / 0 fail / 0 skipped。
- node node_modules/@playwright/test/cli.js test --config "$env:TEMP/artist-buttons-25.config.mjs" 25-artist-buttons --workers=1，Chrome 1 passed。临时配置沿用项目浏览器，关闭额外 webServer，使用 startM3Env、已有 dist/web 和临时库。真实点击两次并断言各新标签 URL，HTTPS 由测试拦截，未验证外站实时可用性。
- 前后需求包 PASS_PACKAGE_CHECKS_ONLY，四校验器 PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2153。git diff --check 无输出。node tools/export-contract.mjs --seqs 25 --out "$env:TEMP/artist-buttons-25-contract.json" 得到 missing=0，含两份新增用例。
- 体积按钩子代码扩展名扫描 src、tests，超过 20000 B 的代码文件为 0。未过滤扩展名的 Get-ChildItem src,tests -Recurse -File | Where-Object Length -gt 20000 前后均为 103，含既有 101 张 PNG 和 pinyin-table.json、tag-cn.json，未删除或拆改数据。

## 结构自核

2. 档案 URL 由平台纯函数输出，读取面与适配器共用。无新继承或模块可变状态，组件交互未改。
3. 未加跳转旁路，未把导航地址写成核验证据，原适配器路径已迁至同一实现。
4. 非数字标签有用例，平台分支有实际调用方；无账号不生成按钮。
5. 路径变化只改平台函数，账号健康、绑定、候选和点击模板无需同步修改。
