B12_CLOSEOUT_SECOND: FAIL

# B12 终局二审

范围 B12 seq 829–990。独立判定，五条 M2 交付均有可复现阻断，M1 账目与结构阻断见各节。候选 HEAD 为 `797ed3bc5ea5181bf97aa646772b1262f803bd04`，审核对象包括未提交内容。

起审后工作树更新了两份 833 用例及 `src/server/attribution/confirm.js`。最终副本与工作树逐字节比对 1321 个输入，漂移 0，清单 SHA-256 `ab191ebc9e06691c2d013208689500996256c6e8687984760c76f7372342c367`。本轮判定按该副本，起审与中间快照输出另列。

## M1 账目

两载体逐条比较 seq、规则 ID、loc、plan、ev、状态。逐条回查包内 PF_CURRENT.json（121 条）及 FS_CURRENT_EFFECTIVE.json（41 条），原件记录与规则账一致 162/162。两个载体表字段差异 0。检查 377 个 loc 文件标记和 316 个 ev 文件标记的目标存在性、显式首行是否越界，发现 1 个不存在的文件标记，见 M1-03。语义错配另见下表。

| 载体 | 已实现 | 待依赖 | 未实现 | 不符 | 不涉及 | 空状态 | 合计 |
|---|---:|---:|---:|---:|---:|---:|---:|
| fill.json | 145 | 2 | 15 | 0 | 0 | 0 | 162 |
| rule-table.md | 145 | 2 | 15 | 0 | 0 | 0 | 162 |

- 830、842 均有 `depends=["@B02"]`。830 的现有证据明确只到来源按钮与选择。842 的 K 实际验收去向保留，错误锚点见 M1-03。
- 15 条未实现均有非空 gap。832、833、884、907、945 的 owed 分别命中 DEBT-02／01／04／05／03。835、857、865、870、894、896、906、920、946、948 对应十条原件 NO_GRILL，去向见 `debt.md:15–17`。920 的状态和归属成立，证据列仍串位。
- 971 按用户 R-01 取 GM_F09 侧。FS023 后半句失效。741、743 实测通过，971 保持已实现，计 0 条阻断。

| 上轮问题 | seq | 本轮独立复核 | 闭合 |
|---|---:|---|---|
| R3-01 | 884 | 普通 GET 对无效文件头能重建，图像数据块坏而文件头有效时仍返回坏字节。账保持未实现，现有缺口叙述仍写旧触发条件。见 M2-03。 | 否 |
| R3-02 | 907 | 真下载域即时请求可建替代名任务。来源临时限流后恢复时，强制重下意图在等待记录中丢失。桌面下载入口仍只发普通请求。见 M2-04。 | 否 |
| R3-03 | 920 | `rule-table.md:103`、`fill.json:664–670` 明写 920 文件实际上测 917，仍把它放在本行 ev，loc 仍指来源筛选控件。 `920-source-platform-filter.test.mjs:10–19` 的实际路由枚举与 PF-092 提示位置无关。M1-02。 | 否 |
| R3-04 | 839 | `rule-table.md:22` 已改到 P 登录路由、登录服务和浏览器启动器。真实统一路由使用本地浏览器协议夹具，回读会话状态 valid、加密凭据入库，839 单条通过。 | 是 |
| R3-05 | 841 | `rule-table.md:24` 补录 `tests/integration/platform/accounts.test.js:73–78`。真实服务与迁移库经统一端点拒绝 Y。B12 路由枚举和独立 P 认证用例均通过。账内“P 成功”应指 839，作为引文定位观察。 | 是 |

| 阻断 | 类别 | 文件、证据与影响 |
|---|---|---|
| M1-01 | 账实不同步 | `rule-table.md:15–16,67,90,128` 与 `fill.json:29–45,405–413,571–579,841–849` 仍是 M1 旧事实。832 与 945 的“无生产调用”已可由 `http/routes.js:104–114,131–149,180–181` 直接证伪。833 空证据拒绝、884 非图坏缓存、907 已有文件显式 force 各自实测已成立。五行仍有阻断，未实现与 owed 可保留，loc/ev/gap 必须能准确复现现存缺口。 |
| M1-02 | 义务证据串位 | 920 的 loc/ev 仍配 917 守卫，见 R3-03。PF-092 未决，gap 可保留串位说明，ev 现在没有该义务证据。 |
| M1-03 | 依赖和原件义务记账 | `fill.json:106`、`rule-table.md:25` 的 `tests/tools/scan-konachan-net.mjs` 不存在。真实 `node tools/scan-konachan-net.mjs` 输出 `PASS konachan-net hits=0`，只核目的域。另在 `fill.json:936–941`、`rule-table.md:141`，958 把同一 K 正式接入判为已实现，指到的 `adapters-registry.test.js:22`、`port-qualification.test.js:106` 均无 K 实际 403 验收。迁移后临时真库输出 `{"source":"K","state":"pending_verification","target_domain":"https://konachan.com"}`，`adapters/registry.js:57–59` 保留待验状态。958 应与 842 的依赖事实一致。 |
| M1-04 | 运行证据失配 | 849 的 `fill.json:159` 仍指 `confirm.js:132–137`，M2 改动后落在 artist_label 的屏蔽分支。Y PID 实际经 `review.js:162–163 → confirm.js:152,168–173` 解链，账内现有 `decisions-correct.test.js:79–96` 可继续作为证据。另 972 的 `rule-table.md:155` 标已实现，普通封面自动替换义务受 M2-03 实测直接反证，与 971 的 R-01 无关。 |
| M1-05 | 守卫证据串位 | 965 的 `fill.json:985–990`、`rule-table.md:148` 记 33 的版本检查与 1107 的单画师补源守卫。两者不打新一轮查新端点。现成 `tests/integration/b12/861-no-global-new-round-entry.test.mjs:33–39` 走真实回环 POST 和路由枚举，且保留手动历史重扫，可作本行运行证据。960 的 `rule-table.md:143` 只在 ev 引 `plan.md:243`，方案不能证明历史来源 G 的缺席。 |

证据运行范围含 Node 全量与本批守卫定向复跑。已有 Playwright 证据按锚点核验，本轮门禁未包含 Playwright 全套。

## M2 交付

最终副本的本批守卫与平台账号测试 42 条通过。下表引用起审输出中未变动守卫的 TAP 编号，并以最终副本复跑校对。探针使用临时库、图库和回环站点。表内简写的源码路径从 `src/server/` 或 `src/web/` 起算。

| 阻断 | seq / 义务 | 真实出面及已成立部分 | 阻断证据与实测末行 |
|---|---|---|---|
| M2-01 | 832 / PF-004 | 真迁移库、真目录与文件。原用例 TAP `ok 28`、`ok 29`。扫描夹具先从旧目录建立记录。正常单画师调序走实际设置 handler，目录、命名与 `artist_folder.rel_path` 同步，字节保留。重建扫描走 `library/routes.js:84–85 → scanner.js:76`，该扫描没有调用改名器。 | 两画师同批改名，第二个正常遇到已占用目标。 `settings/routes.js:15 → platform/priority.js:116–120 → http/routes.js:108–114 → library/renamer.js:81–96`。前一个磁盘已搬完，整笔 SQLite 随后回滚。探针 `832-multi-artist.test.mjs` 输出 `error=target_folder_exists stored=旧名 files=[occupied-target,other-old,新标准名] order=[Y,D,P,K]`，库指向的目录不存在。末行 `# duration_ms 808.7526`，1 fail。 |
| M2-02 | 833 / PF-005 | 真审核 HTTP 与迁移 SQLite。最终副本两份 833 用例定向 11 pass、0 fail，末行 `# duration_ms 1778.8447`（工作树直接定向复跑）。涵盖空证据拒绝、D 标签绑定转移与普通作品关联和撤销。闸仅访问事项自己的 evidence，`rg dLabelCorrection src tests` 零命中。 | `attribution/routes.js:29,41 → review.js:59–61,152–154 → confirm.js:28–37,195–208`。事项含 `{type:"participant_update",marker:"audit metadata only"}`，与身份无关。最终副本探针 `833-evidence-pinned.test.mjs` 仍得 `http=200 status=resolved bindings=1 applied=1`，期望 400 `correction_evidence_required` 且 open、无绑定和 applied。末行 `# duration_ms 612.9631`，1 fail。直接消费链同时退化：`confirm.js:108–118` 走 D 绑定写入，`undo.js:25–47,55–67` 仅对 account_ownership 回绑，D 项只回写 open。`833-d-undo.test.mjs` 实测 `http=200 restored=true before=1 after=1 expected=2 item=open`，末行 `# duration_ms 455.2448`，1 fail。 |
| M2-03 | 884 / PF-056 | 真回环 GET、缓存文件、生成器与图片解码器。原用例 TAP `ok 17`，坏文件头确实单次重取、健康命中不二次取图。741 跨重启留存通过。 | `cover/routes.js:33–43 → generator.js:188–198 → image/format.js:349–371`。损坏 PNG 的 IDAT 字节，metadata 仍成功而像素解码失败。探针 `884-payload.test.mjs` 得 `http=200 fullyDecodes=false sourceFetches=1 stillCorrupt=true`，联合探针 `not ok 3`，末行 `# duration_ms 2295.037`。该结果同样反证 972 的自动替换段。 |
| M2-04 | 907 / PF-079 | 原用例 TAP `ok 19`，实际任务仓与文件验证重下完成后新旧字节各自保留，适配器手装。额外探针 `907-real-domain.test.mjs` 用实际瀑布流读面、下载域生产工厂、真实 HTTP 与 SQLite。即时手动请求 200、`created=true`、任务 2 预留 `画师甲/910 p0 画师甲-1.jpg`，原图不变，普通请求 `local_complete`。末行 `# duration_ms 851.4248`，1 pass。 | 同出面模拟首次 429，恢复后真实等待调度消费记录。 `library/routes.js:90–103 → download/domain.js:139–142 → service.js:222–229 → repository.js:250–285 → deferred-request.js:16–25 → service.js:179–182`。探针 `907-deferred.test.mjs` 得 `http=200 deferred=true waiting=false tasks=1 originalIntact=true`，应有任务 2，末行 `# duration_ms 3819.7241`，1 fail。桌面卡片与详情下载经 `WaterfallPage.vue:379–380`、`PreviewDialog.vue:160`、`download-actions.js:13` 走普通请求，生产前端没有新增重下入口的调用。 |
| M2-05 | 945 / PF-117 | 原用例 TAP `ok 21` 验证 HTTP、真 SQLite 与身份域写回，`945-archived-account-review.test.mjs:32–42` 替换了被断言的复查决策，且两条夹具走同一个归档写面。独立探针用实际账号健康域、真实 HTTP 检查及真实身份仓储。 | `account-health/routes.js:27–56 → http/routes.js:131–147,180–181 → account-health/probe-runner.js:100–126 → identity/binding.js:253–271`。真实人工停用后 POST 复查只探测走永久注销待确认→人工归档写面的对照账号，收到可信主页即写 active。GM-238 的可信归档恢复仍有效，本次反例证明 PF-117 的人工停用账号被漏掉，且两类未分流。 `945-production-runner.test.mjs` 输出 `manualBefore=disabled manualAfter=disabled permanent=active requests=["/profile/p/94502"] checked=1 restored=1`，联合探针 `not ok 4`，末行 `# duration_ms 2295.037`。用户界面的“恢复”仍直接 PATCH active（`SourceManagerModal.vue:37–43,189–194`），无复查调用。身份状态写回确实仅经 `applyAccountChange`。M2 差异没有新增 24h／30d 定时器。 |

884 清理范围单独核对。实际 `POST /api/cover/purge-artist` 可用，菜单经 `CardContextMenu.vue:21 → cover-api.js:40 → cover/routes.js:47–54` 调用。743 同时测得无全库清空路由。按画师入口符合 971 R-01 的 GM 侧，和本轮 884 表中“无……按画师清理入口”的字面要求重叠。保留可观察事实，884 的 FAIL 依据为独立复现的坏封面修复缺口，971 判定维持。

## 门禁

Node/build 在临时现行候选副本运行。最终副本为 `D:/tmp/b12-closeout-253c05fa/final-candidate`。副本排除了项目禁止读取的历史快照和工作树本地数据，保留现行测试与相应依赖。构建产物、探针、日志和归属快照都落在 `D:/tmp/b12-closeout-253c05fa`。

| # | 实际命令 | 末行 / 结果 |
|---:|---|---|
| 1 | `node --test --test-concurrency=1 --test-reporter=tap` | `# duration_ms 361295.1061`。2189 tests，2188 pass，0 fail，0 cancelled，1 skip（端口占用条件无法构造），exit 0。 |
| 2 | `npm.cmd run build` | `✓ built in 21.68s`，exit 0。Vite 给出 chunk 大小提示。 |
| 3 | `Get-ChildItem src,tests -Recurse -File`，按 `.git/hooks/pre-commit:18` 的 12 个后缀和忽略规则过滤，后取 `Length -gt 20000` | `SCANNED=1229 CODE_COUNT=0 MAX=19912 526-batch-persist.test.js`。 |
| 4 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0。 |
| 5 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0。 |
| 6 | `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，exit 0。 |
| 7 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1748`，exit 0。 |
| 8 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `{"status":"PASS_PACKAGE_CHECKS_ONLY","files":102,"G":536,"nonG":572,"do_not_reask":123,"byte_preserved_entries":38,"module_G_coverage":536,"business_code_files":1,"utility_scripts":1,"old_implementation_payloads":0,"source_archive_compared":false,"zip_compared":true,"functional_tests_executed":false}`，exit 0。 |
| 9 | `node tools/export-contract.mjs --seqs 832,833,884,907,945 --out D:/tmp/b12-closeout-253c05fa/contract-pinned.json` | `SNAPSHOT modules=434 seq=251/5 missing=0 state=20 out=../../../tmp/b12-closeout-253c05fa/contract-pinned.json`，exit 0。M1 指定的 21 个 seq 均在 `seqTests` 命中自己的 B12 目录文件，`GUARDS=21/21 MISSING=`。 |

B12 定向命令 `node --test --test-concurrency=1 --test-reporter=tap "tests/integration/b12/*.test.mjs" "tests/unit/b12/*.test.mjs" tests/integration/platform/accounts.test.js`，42 pass / 0 fail，末行 `# duration_ms 24653.6941`。独立复现脚本按上表名字位于同一临时目录，可用 `node --test --test-concurrency=1 --test-reporter=tap <临时脚本>` 原样运行。

## 结构四子条

| 子条 | 核对结论 |
|---|---|
| 组合优先 | 七个文件新增 `extends` 为 0。 |
| 状态纪律 | 归属快照命中 `http/routes.js:129 @state-holder archived-review`，`archivedCheckState` 初始化、读、写均在 `:130–134` 同一装配闭包。其余新增状态均为函数调用内局部值。 |
| 依赖接口 | `review → confirm` 走具名导出。 `generator → image/format` 走 `decodeProbe`。 `redownload → requestCard` 经工厂注入。 `http/routes → identity/names、identity/binding、account-health/probe-plan` 走实际导出。 `http/routes.js:131` 给已装配的 health 对象挂新方法，唯一消费者仍是本文件 `:181`。 |
| 单一职责 | 逐文件核对如下。发现规则重复及无消费输出，见 S-01／02。 |

| 文件 | 若移走所承载问题，一起失效的输出与直接消费者 |
|---|---|
| `attribution/confirm.js` | 移走把审核确认转成具体业务写入，六类 `confirm*`、修正类别和确认证据谓词失效。修复计划查询及摘要给同一审核流程核对待执行计划，由 `review.js` 消费。新增谓词由审核调度及标签写体消费。 |
| `attribution/review.js` | 移走审核事项生命周期，受理、列表、决策、备注、撤销和记录交换的服务出口共同失效。路由与通知读面都从该审核服务获取。 |
| `download/redownload.js` | 移走对已登记文件从瀑布流卡片发起重下，唯一工厂的 relPath 查找和请求转接共同失效，生产消费在 `download/domain.js:139–142`。 |
| `download/service.js` | 移走单卡片下载准入，解析、去重、在盘跳过、建单和保留意图的接口均失效，由下载域装配、HTTP 与延迟重试消费。 |
| `cover/generator.js` | 移走普通封面的生成与排程，`getCover/schedule/purgeArtist/busyCount/resume` 同时失效，由封面路由、导入活动和缓存调度接入。S-01 为新增重复规则。 |
| `http/routes.js` | 移走全应用 HTTP 装配，`createRoutes` 及其域间接线一起失效，由 `main.js:384` 装配。新增代码在路由组合中自行决定画师更名对象和归档筛选、节流，已超出接线职责。画师规则重复，见 S-01。归档选择的实质错误纳入 M2-05。 |
| `account-health/probe-runner.js` | 移走账号主页探活与送回决策，`runProbe/deliverResult/checkArchivedAccounts` 一起失效。现行巡检消费探活接口，复查路由消费 `decisions`。新增 `recordWrites` 无消费方，见 S-02。 |

- **S-01（同一规则双表示）**。 `http/routes.js:86–107` 与 `identity/names.js:25–34` 对两份名称序重复枚举画师、选前后来源及判定变化，二者在任意设置调序、偏好导入共用保存路径上先后执行。 `cover/generator.js:80–89,188–198` 在正常 GET 与生成路径独立写了同一段缓存读取、验证、失败再生成判定。两个确切调用路径分别见 M2-01、M2-03。修改相同义务需要同步改两处。
- **S-02（无生产读者的输出）**。 `probe-runner.js:104,120,126` 新构造并返回 `recordWrites`。现行唯一生产调用 `http/routes.js:136–149` 只读 `result.decisions` 并经身份域写回。 `rg -n 'recordWrites|checkArchivedAccounts' src tests` 只有生产者与测试桩定义命中该字段，真实复查探针也没有这条写面。

## 43 行复判

从当前两载体提取 43 条，与包内原件的 ID 逐条比对，43/43 相符。逐条比较当前 loc/ev 与 r3 二审表，43/43 字段相同。对 M2 直接触达的 884、907 用独立探针重开，其余 41 行沿用 r3 已核范围。920 单列 R3-03。表中 NO_GRILL 保留待裁口径。

| seq | ID | 复判 | 核对焦点 |
|---:|---|---|---|
| 880 | PF-052 | 沿用 r3 已核 | 内容键判重与源 PID／页键分别有 728、726 和 882 支撑。 |
| 884 | PF-056 | 重开 | 缺口重开。见 M2-03 的真缓存复现。 |
| 885 | PF-057 | 沿用 r3 已核 | 高清缓存容量淘汰与打开项保护，69 / 791。 |
| 886 | PF-058 | 沿用 r3 已核 | 页尺寸预览和静态格式链，80 实测排除动态 APNG／JXL。 |
| 887 | PF-059 | 沿用 r3 已核 | 点击旋转与角度归一，rotate-download / rotation-model。 |
| 889 | PF-061 | 沿用 r3 已核 | 按当前角度写 .rot；原图字节保留，738。 |
| 890 | PF-062 | 沿用 r3 已核 | 旋转事实以作品和页键关联，双页各自变化。 |
| 891 | PF-063 | 沿用 r3 已核 | 作品来源 ID 外链，tag-display:178。 |
| 892 | PF-064 | 沿用 r3 已核 | 原站标签列表外链，tag-display:164。 |
| 893 | PF-065 | 沿用 r3 已核 | 现有标签原文、延迟译表和选择边界，tag-display:34,52,70。 |
| 894 | PF-066 | 沿用 r3 已核 | NO_GRILL，现状行为锚点 tag-display:52。 |
| 895 | PF-067 | 沿用 r3 已核 | 来源 ID 前缀与实际来源行，726 / tag-display:178。 |
| 896 | PF-068 | 沿用 r3 已核 | NO_GRILL，现状证据为来源行及标签边界。 |
| 897 | PF-069 | 沿用 r3 已核 | 真补回待处理、裁决和重启读回，798 / 800。 |
| 898 | PF-070 | 沿用 r3 已核 | 缺失清单复合批量下载，809。 |
| 899 | PF-071 | 沿用 r3 已核 | 普通瀑布流单图入口与拒绝批量，712。 |
| 900 | PF-072 | 沿用 r3 已核 | 人工发起约束与保护旧字节，708 / 722。 |
| 901 | PF-073 | 沿用 r3 已核 | 现用图库路径配置与备份目录分开，path-config / 769。 |
| 902 | PF-074 | 沿用 r3 已核 | 启动原地核验与在盘跳过，517 / 721。 |
| 903 | PF-075 | 沿用 r3 已核 | 旋转后正式原图不被覆盖，738 两处用例。 |
| 904 | PF-076 | 沿用 r3 已核 | 工作页状态及各消费者，736 / 726。 |
| 905 | PF-077 | 沿用 r3 已核 | 永久重试与队列去重，714 / 728 / 725。 |
| 906 | PF-078 | 沿用 r3 已核 | NO_GRILL，当前正式入口有 708 与 1066 证据。 |
| 907 | PF-079 | 重开 | 缺口重开。真实后端正常场景通过，来源等待调度退化，见 M2-04。 |
| 908 | PF-080 | 沿用 r3 已核 | 初载及加载更多，paging / 684。 |
| 909 | PF-081 | 沿用 r3 已核 | 共享推送事件消费与跨页运行边界，1041 / 684。 |
| 910 | PF-082 | 沿用 r3 已核 | 同轮完结只一次重排，684 / 1053。 |
| 911 | PF-083 | 沿用 r3 已核 | 可见优先与占位稳定，746 / 744。 |
| 912 | PF-084 | 沿用 r3 已核 | 原图预览、缩放及全屏键，preview / preview-keys。 |
| 914 | PF-086 | 沿用 r3 已核 | 显示配置布局断言，532 / 84。 |
| 915 | PF-087 | 沿用 r3 已核 | 禁止自动切到另一作品流，918 守卫和瀑布流入口。 |
| 916 | PF-088 | 沿用 r3 已核 | 成人标签筛选和页键隔离，filter / 882。 |
| 917 | PF-089 | 沿用 r3 已核 | 来源平台筛选禁项，920 守卫观察面归本行。 |
| 921 | PF-093 | 沿用 r3 已核 | 右侧栏通知行为，1055／1056／1057。既有 1052 用例还断言 34 类。 |
| 922 | PF-094 | 沿用 r3 已核 | 右栏待办统一入口及同库归档通知，1045／1046。 |
| 923 | PF-095 | 沿用 r3 已核 | 本次完成历史与期间读面，718／739。 |
| 924 | PF-096 | 沿用 r3 已核 | 诊断留存与不设独立日志页，logs-domain / 31 / logs-modal。 |
| 925 | PF-097 | 沿用 r3 已核 | 临时失效重试与通知合并，1057 / 714 / 1048。 |
| 926 | PF-098 | 沿用 r3 已核 | 未处理提醒与审核通知流转，1-snooze / review。 |
| 927 | PF-099 | 沿用 r3 已核 | 前端异常入日志与脱敏请求证据，logs-domain / 31。 |
| 928 | PF-100 | 沿用 r3 已核 | 冷启动不接旧产物；新库内部持久化和升级前快照各有证据。 |
| 929 | PF-101 | 沿用 r3 已核 | 自动备份每日边界和覆盖集，768 / 781。 |
| 930 | PF-102 | 沿用 r3 已核 | 恢复链已有 773 / 781，预览亦可补查 46 的只读检查。 |

补充浏览器取证在临时副本对标签展示、画师勾选和快速定位三份 spec 启动 23 条。默认端口已被占用，改用临时端口。进度日志到 23/23，未取得 runner 汇总和退出码，本报告沿用 r3 的浏览器判定范围。指定九项门禁均有终态。

结论计数以 R3-01…R3-05 闭合数与本轮独立编号阻断数为准。M1 五项、M2 五项、结构两项。九项门禁通过，独立行为反例仍阻断收口。

B12_CLOSEOUT_SECOND closed=2/5 FAIL=12
