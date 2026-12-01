FIRST_REVIEW: PASS

# B12 M1 一审（十八条守卫 + 162 行账目）

## 1. 审查范围与输入
- 席位：codeg「编码+审核组」一审席，新会话；本轮 r1 全量建问题池。
- 输入：`artifacts/B12/inv-A.md`／`inv-B.md`／`inv-C.md`、`artifacts/dispatch/B12-m1-guards.md`、`artifacts/B12/m1-guards.md`、`artifacts/B12/fill.json`、`artifacts/B12/rule-table.md`、`REVIEW.md` §1/§2/§4.3。
- 审查动作：独立跑 18 条守卫、独立核对 20 行抽验（三段覆盖，含 830/842 两条待依赖）、独立跑门禁与包/构建/校验器，并读真实实现面与测试观测面。
- 判据原文已随派单提供；本轮结论须五项同时成立。

## 2. Y1 十八条守卫
- 复现命令：`node --test <tests/unit/b12/*.test.mjs tests/integration/b12/*.test.mjs>`；实际输出：`tests 19 / pass 19 / fail 0 / duration_ms 1207.4484`。18 个 seq 文件名前缀齐全，`tools/export-contract.mjs --seqs ...` 实测 `missing=0`。
- 832：锚点 `src/server/library/renamer.js:46`（`doRename`）、`src/server/library/naming.js:156`（`replaceArtistName`）均真实。用例在真库真文件上扫描→更名→断言旧目录消失、新目录保留原字节；不是文件存在性断言。
- 833：锚点 `src/server/attribution/routes.js:29`、`src/server/attribution/review.js:96`、`src/server/attribution/confirm.js:77,159` 均真实。两条用例在真实 HTTP/DB 面验证事前不写绑定、人工 confirm 后 resolved；D 标签同理保留待核。
- 835：锚点 `src/server/identity/identify.js:47`、`src/server/platform/profile.js:22` 真实；报告中 `/api/identify` 路由另见 `identify.js:114`。用例真实 POST 拒作品 PID、接受账号 UID，非桩空响应。
- 837：真实 HTTP `/api/platform/accounts` 返回体只含 platform/accountUid/platformUsername，序列化无 cookie/cipher/iv/browser/port；`AccountPanel.vue:16,54` 模板面同时核 UID/名与 P/D 白名单。
- 841：真实平台路由对 `Y` 登录返回 400、`P` 返回 200，且无第二条 Y 登录端点；禁止型观测真实路由面。
- 846：真实审核路由对 `supplement/u-supp` 探测 404，保留原审核面；禁止型观测真实 HTTP 面。
- 851：真实审核面拒绝 `work_coop_auto_release`，普通 source_conflict 人工 confirm 不写归属，普通 work_owner_pending 不自动跨画师归属；锚点 `review.js:21,145` 真实。
- 854：真实审核端点提交 `other_note` 后文本保留、状态 open、计入待核、无归属写入；不是结论枚举断言。
- 861：真实抓取路由无 `new-round/recompute`，`POST /api/crawl/rescan` 唯一可用；锚点 `src/server/crawl/routes.js:24,28` 指向真实重扫入口。
- 875：真库启动真实 `GET /api/waterfall` 返回 200，断言同快照 `items/page/version`；锚点存在并对应首屏装配面。
- 881：真实 sharp 比较器输出 match/no_match 集合，真实簇仓启动轮次→替换簇→读回锚点成员一致；锚点 `comparator.js:164,205`、`cluster-store.js:11` 真实。
- 882：真实下载仓为同作品两页建独立任务、各自在途；真实 `statusBadge` 只给 downloaded 页出徽标，另一页 null；锚点仓库 `:26,205` 与 badge `:5` 真实。
- 883：真实本地原图经内容键命中，`fetchCover` 出 webp 且远端调用计数 0；锚点 `fetcher.js:148,152`、`content-key.js:5,9` 真实。
- 888：真实预览模型 + 组件模板断言 `rotate(${this.angle}deg)` 与同源导航；锚点 `PreviewImage.vue:49`、`preview-model.js:9,21,41` 真实。
- 913：真实纯函数验证序列定位、首尾停住、放大非 FitToPage 不换向；锚点 `preview-model.js:9,15,21,41` 真实。
- 918：真实瀑布流路由全集精确等于既有八条，无 hot/favorite/tag-stream/auto-switch；锚点 `routes.js:25` 真实路由装配面。
- 919：真视图先建快照，版本失配 `seekPage` 返回 `stale_view`，原快照 items 未变；锚点 `snapshot.js:41,66`、`view.js:52` 真实。
- 920：真实控件/store/路由只切换严格/宽松与已选来源，无 source/platform picker；锚点 `ViewFilterControl.vue:11,18`、`store.js:337,404`、`filter.js:13` 真实。
- 结论：`REVIEW.md` §2 禁止变异反证；本轮 18 条均观测真实实现/路由/库/组件出面，未发现 §1.1「只断言文件或函数存在」「桩件空响应」「空库 500 被跳过」类 FAIL。

## 3. Y2 账目与抽验
- 机器读账（node JSON.parse）：`rows=162 {"已实现":160,"待依赖":2}`；无「待填」。`node tools/verify-batch-table.mjs B12` 实跑 `PASS T1–T7 / PASS BATCH-TABLE B12`；`fill.json` 与 `rule-table.md` 同轮一致，不是只填一个载体。
- 抽 20 行：18 条守卫 seq 全抽 + 830/842 两条待依赖。18 条 `loc` 指向真实实现面或明确「缺席，由守卫用例承担」；`ev` 均为可跑且已实跑的 seq 前缀用例。
- 830：`status=待依赖`、`depends=["@B02"]`、`gap=@B02 账号主页权威字段未交付`，与 `inv-A.md` 一致。本轮不把「待依赖」误判已实现。
- 842：`status=待依赖`、`depends=["@B02"]`、`gap=@B02 原要求实现前需 403 可用性验收`，与 `inv-A.md`／`FS010` 一致；现有仅静态准入/未验收登记，未冒报已验收。
- 警告 W-01（非阻断）：`m1-guards.md` 锚点表中少数 `文件:行` 有偏行/空行/注释行，如 `identify.js:118`（文件 108 行，路由在 `:114`）、`comparator.js:205`（实际函数声明在 `:205`，报告正文表述为 164/205 与实现相符）、`download-badge.js:8`（文件 7 行，函数输出在 `:5`）、`AccountPanel.vue:54` 在 UTF-8 读法下为 P/D 白名单声明起始、`review.js:21/851` 为 KINDS 声明、`store.js:337/404` 为两个导出函数。按 `REVIEW.md` §1 需 FAIL 的是「账目锚点指向不存在/错误实现」；这些偏行未指向错误实现，实际出面已由可运行用例与相邻真实声明核对，故按 §2/§3 缺证据降级为 WARNING，不阻断。
- 结论：162 行账目分布与证据一致；无账目错指、无漏 seq、无把待依赖冒充已实现。

## 4. Y3 门禁
- `node --test` 全量：两次独立实跑均 `fail 1`，但失败项为无关 restore 测试的动态资源清理竞态：
  - 第一次 `tests/integration/restore/799-pending-nonblocking.test.js:126` 期望 `[9701]` 实得 `[]`；单跑 `node --test tests/integration/restore/799-pending-nonblocking.test.js` → `tests 5 / pass 5 / fail 0`。
  - 第二次 `tests/integration/restore/809-restore-composite-download.test.js` 报 `generated asynchronous activity after the test ended ... database is not open`；单跑 `node --test tests/integration/restore/809-restore-composite-download.test.js` → `tests 1 / pass 1 / fail 0`。
  - 两次失败对象不同、均为同域资源释放时序、单跑均绿，且不在 B12 18 seq/本轮 Diff 范围；按 `REVIEW.md` §2「未证实风险归 WARNING」、§4.3 同类标类，记为 W-02 `类别=restore 测试异步清理竞态/全量并行偶发`，不作为 B12 FAIL。B12 18 条守卫专项全绿已在上文复现。
- `vite build`：因 PowerShell `npm.ps1` 执行策略禁止，`npm run build` 无法启动；改跑等价 `npx.cmd vite build` → `✓ 743 modules transformed / ✓ built in 16.84s / EXIT=0`（日志 `D:/tmp/b12-m1-first-build.log`）。产物 chunk size warning 不改变构建成功事实。
- 单文件体积：`Get-ChildItem src,tests -Recurse -File | Where-Object { 后缀命中 hook 且 Length -gt 20000 }` → `COUNT=0`；18 个 B12 测试文件最大 2990 B。
- 需求包核查：`python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `{"status":"PASS_PACKAGE_CHECKS_ONLY","G":536,...}`。
- 四校验器逐条实跑：`node tools/verify-batch-plan.mjs` → `PASS V1–V7`；`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`node tools/verify-batch-table.mjs B12` → `PASS BATCH-TABLE B12`；`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1743`（TEST_ONLY 101 为既有账，未新增）。
- 归属快照：`node tools/export-contract.mjs --seqs 832,...,920` → `SNAPSHOT modules=434 seq=245/18 missing=0 state=19`。
- 结论：除 W-02 环境/既有竞态外，B12 本轮门禁均通过；W-02 需主控/执行席在后续收口前确认全量 `node --test` 0 fail 的门禁口径。

## 5. Y4 纪律与同类问题
- `git status --short -- tests/unit/b12 tests/integration/b12 artifacts/B12/review` 只出现 B12 新增测试目录与本评审目录；`artifacts/B12/fill.json`、`rule-table.md` 为本派单前已回填产物，本轮未改动。
- `git diff --name-only -- src` 有 23 个既有改动文件，`git ls-files --others --exclude-standard -- src` 有 5 个既有未跟踪文件；这些在派单背景中属前序批次积累，非本轮 B12 守卫 Diff。本轮未新增产品源码；18 条测试均只新增 `tests/**`。
- 单文件上限实测 `COUNT=0`；未发现仅供测试的公开面：`tools/export-contract.mjs` 的 TEST_ONLY 为前序存量，B12 新测试只消费既有导出/HTTP/DB面，未要求新增产品公开面。
- 同类问题分类：W-01 `类别=锚点行号索引偏差`；W-02 `类别=restore 测试异步清理竞态/全量并行偶发`。按 `REVIEW.md` §4.3 已成组标注，不逐点散报。
- 未提交、未接生产、未用真实凭据；验证产物落 `D:/tmp/b12-m1-first-*.log`。

## 6. Y5 最高要求 2—5
- **2 模块化**：PASS。18 条 seq 一用例一文件，测试可脱离 UI 调用真实领域/HTTP/DB面；新代码无 `extends`、无新增模块级可变状态、无深引用私有字段；`export-contract --seqs ... missing=0`；`COUNT=0`。W-01 是行号索引偏差，不是结构违规。
- **3 禁止补丁套补丁**：PASS。18 条禁止型义务由真实出面缺席验证，保留型由真实行为验证；未新增兼容层、覆写链或第二权威实现；830/842 保留待依赖，不用伪实现补洞。
- **4 禁止给不存在的东西加判定**：PASS。新测试未新增产品公开面，未写不可达分支；837/920 对组件模板只读断言现有绑定/控件，841/846/851/861/918 均为真实路由/端点缺席观测。
- **5 良好修改空间**：PASS。每条义务一个 seq 前缀测试，锚点直指现有权威实现或明确无实现；后续实现变化只改对应单文件与相应用例，不牵动其他 seq。
- 功能完整与 2—5 并列成立：18 条守卫有可运行证据，162 行账目有归属，且无结构/补丁/空校验/修改空间阻断项。

## 7. 结论
- FAIL：0。
- WARNING：2（W-01 非阻断锚点偏行；W-02 全量 `node --test` 两次不同 restore 测试单跑绿、疑似既有异步清理竞态）。
- 判终：本轮 B12 M1 一审 PASS；W-02 应进入主控收口门禁跟踪，但不构成本轮 18 条守卫或 162 行账目的 FAIL。

B12_M1_FIRST: PASS 18 / FAIL 0
