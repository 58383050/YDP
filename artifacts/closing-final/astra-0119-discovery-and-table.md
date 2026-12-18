# B05 · seq 25 画师发现与命名

## 实机核查与红态

Node SQLite `DatabaseSync('.data/r275.db', {readOnly:true})` 查询 `artist_folder`、`artist_name`、`artist.source_names`、`account`、`binding_candidate`。#10 目录 4kebidayo，#457 待定 Y 21982 的 folder_name 为ひとり。#11 当前 4ME，旧名 4meart0112，仅 P 91870725。#50 当前 ano，仅 P 20307366，Y 17467 与 D 87858 是待定 #460、#461，旧名 ano_(madoka23)。没有修改生产库。

接手已有未提交改动。`node --test --test-reporter=spec tests/integration/identity/25-folder-discovery.test.mjs` 初跑 fail 2，occupied 产生两个待定，跨画师调度顺序 Y81,Y82,D81,Y81,D61,D82,Y61,Y82。

## 交付与验证

### 实测范围与依据

生产库只读，未运行生产建表、批量回填、文件搬移或历史证据改写。真实站点通过项目 HTTP 出口取样，Y 8377 的 /artist.json 每页 25 条，page=2 可翻页。D 7907 的 /artists.json?only=id,name,other_names,urls&search[is_deleted]=false&limit=200&page=1 返回 HTTP 200、200 条，urls 含 is_active，后续使用 b 加本页最小 ID。

四个名称检索的真实响应合入隔离内存库，Y 为 16 条档案、16 个名称键、30 条链接，D 为 4 条档案、11 个名称键、21 条链接。以三个 Pixiv UID 查询，86001112 命中 Y 54874 与 D 372397，91870725 命中 Y 54062 与 D 419622，20307366 命中 D 307486。样本反查一万次约 72.39 ms。另用内存库模拟 Y 25000、D 75000 条，每条一个别名、两条外链。实测 profiles=100000 keys=400000 import_ms=5914.72，按 P:1 至 P:10000 反查 hits=20000，合计 176.65 ms。此处只计本地索引查询，不含远端下载或完整仲裁。

#50 的 Y 17467 指向 P 236373，D 87858 指向 P 699442，均与 P 20307366 不同。旧名 ano_(madoka23) 在 D 307486 对应 P 20307366，Y 未查到同一归属。确认 Y 后优先选 Y 的测试与实机同名冲突分开覆盖。

### 可运行证据

| seq | 落点 | 测试或结果 |
|---|---|---|
| 25 | src/server/identity/profile-cache.js:8、:22、:43，src/server/wiring/startup-identity.js:220 | 25 paged Y alias links D through X 两种 shared 情况。验证 only 字段，Pixiv 加 12 站共 13 个账号键，另存一个未知外链。25 incomplete refresh 验证半成品隔离和断点续页 |
| 25 | src/server/identity/profile-discovery.js:4、:44，src/server/identity/startup-discovery.js:246 | 25 cached profile aliases and verified P URLs avoid both source searches，25 completed background pages，25 bound Y profile，25 renamed P folder 七组正反例。命中跳过两站作品搜索，未命中走原作品回链 |
| 25、1046 | src/server/identity/candidate-reads.js:8，src/server/identity/repository.js:312 | 25 #457 folder evidence、25 historical #457、1046 A04 从通知打开详情时显示匹配的文件夹名。写入、详情与按画师列举统一对照实际目录。历史存储值保持原样 |
| 541、562、515、84 | src/server/identity/names.js:11、:34、:40，src/server/identity/profile-discovery.js:68 | 25 managed ano、25 #50 conflicting names、562 rediscovery links=0/1。515 与 84 的可调序用例采用 D 和 X，保留保存失败回滚、面板通知和偏好导入断言，Y 与 X 同在时验证 Y 固定胜出 |
| 566、592、1030、799 | src/server/library/naming.js:32、:49、:185，src/server/download/naming.js:6，src/server/download/domain.js:81 | 592 clean device names、25 local names sanitize、1030 Y 站多标签画师改名、566 first-party image and matching package move together、799 跨作品复用。下载沿用权威名，Y 标签首位固定画师，保留作品编号与页码，多词名反复改名幂等 |
| 1098 | src/server/wiring/artist-rename.js:207 | C28-03 两项。已存 Y 名查出其他 UID 时不搬盘，仅在本轮已核验目录来源时恢复现用名，保留来源快照 |

新增红态实测包括同轮 429 后请求次数 2 !== 1，人工否认 Y 后经 X 错绑 D 得到 [P,D]，既有 Y 绑定重查仍得到 artist 而非 verified_y。修复后两个 25 文件加 614-startup-during-scan 共 36/36。

[选择] 同库按站点分代，首轮每站最多预取两页，启动发现并行续抓，24 小时内复用完整代次，过期仍可先查旧代次。与每人单独遍历远端相比，分页只在仓储实例内共享一次。失败不在同轮立即重试，下轮从已提交游标恢复。未完成的首次同步仍走原反查。只用活跃、唯一、无冲突的账号作为建联依据。名称和别名只辅助消歧，未知及停用 URL 保留原值，不作为自动绑定键。

[选择] 参考 Danbooru app/models/artist_url.rb、Hydrus ClientNetworkingURLClass.py 的 URL 规范化思路和 gallery-dl gallery_dl/path.py 的路径清洗思路，复用项目 parseHomepageUrl 与 toFolderName，未引入第三方代码。固定 YWiki、Y 后沿用可配置来源序，默认 D、P，其他一手来源沿用注册顺序。手工现用名不因新增 D 账号被替换。

### 门禁

- node tools/verify-batch-plan.mjs → PASS V1–V7
- node tools/verify-schedule.mjs → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
- node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03
- node tools/verify-readers.mjs → PASS ZERO-READER keys=2264
- 需求包核查 PASS_PACKAGE_CHECKS_ONLY，src、tests 按钩子扩展名扫描 CODE_COUNT=0。git -c core.whitespace=cr-at-eol diff --check -- src tests 无输出。
- node tools/export-contract.mjs --out artifacts/closing-final/astra-0119-discovery-contract.json --seqs 25,84,515,541,562,566,592,799,1030,1046,1098 → SNAPSHOT modules=551 seq=414/11 missing=0 state=34。

### 最终运行结果

- node --test --test-concurrency=4 tests/integration/identity/*.test.* tests/unit/identity/*.test.* tests/unit/library/*.test.* tests/integration/library/*.test.* tests/integration/platform/135-firstparty.test.mjs tests/unit/download/*.test.* tests/integration/download/*.test.* tests/integration/settings/515-*.test.mjs tests/integration/settings/84-preference-package-http.test.mjs tests/integration/restore/799-cross-work-reuse.test.js tests/integration/notifications/1046-binding-candidate-view.test.js → 669 tests / 669 pass / 0 fail / 0 skipped。日志 astra-0119-discovery-targeted.log。
- node --test --test-name-pattern='1046 A04 从通知打开详情' tests/integration/notifications/25-candidate-preview.test.mjs → 1 pass / 0 fail。夹具已提供真实的受管目录行，保留原有证据断言。
- node --test --test-concurrency=7 → 3658 tests / 3654 pass / 3 fail / 0 cancelled / 1 skipped。日志 astra-0119-discovery-gate.log。Windows 的 80-desktop-entry-jxl 退出钩子等待 npm 恢复服务，核验 127.0.0.1:2787 的 health 为 db_corrupt 且 backupDir 属于本轮临时目录 r275-jxl-npm-W7MbYF 后，仅结束该测试服务。未改退出断言。
- 全仓尚未通过。两项为 tests/integration/notifications/25-candidate-preview.test.mjs 的详情与预览链接，src/web/shell/BindingCandidateDialog.vue:6 仍显示纯文本，归 0119 UI 单。一项为 tests/unit/b11/7-no-source-write.test.mjs:28 以 export async function httpGet 定位函数，src/server/platform/http-get.js:80 已是同步入口委托 observedGet，归网络单。三个失败断言、对应 Vue 和 HTTP 文件均未修改。未执行终局逐行勾选、提交或推送。

## 第 2—5 项自证

2. 模块化。profile-cache 管表、游标和索引，profile-discovery 只消费查询接口并调用原仲裁，wiring 注入请求。目录证据由候选仓储提供，命名纯函数可独立测试。移除某项职责即可移除该组输出。无新增 extends 或模块级可变状态，运行中的同步任务只属于仓储实例，体积扫描为零。快照供独立审核使用。
3. 无补丁链。匹配统一走 reconcileSource，名称统一走 resolveStandardName，文件名统一走 toFolderName 与 buildYandereFileName。未写生产迁移，历史错误证据由同一目录比对逻辑隔离。
4. 只处理已有输入。查询入口由启动与单画师发现消费。限流、断页、失效外链、已否认、占用、共享账号和同名异人都有实际消费路径。零读者校验通过。
5. 修改空间。站点主页解析复用平台契约，缓存不另抄十二套 URL 规则。名称来源序由 nameKeys 提供，下载与改名共用清洗，调整分页不涉及 UI 或候选证据格式。
