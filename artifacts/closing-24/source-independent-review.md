# B02 · seq 1098 平台独立自动建联独立审核 r1

## 1. 候选与范围

审核对象为 B02 seq 1098 的最新裁定「每个平台各自根据强证据建联」。按 [执行派单](dispatch-source-independent.md)、[执行终态](source-independent-exec.md) 及 GRILL [GM_F01 原件](../../_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F01.json) 核对。GM-001／002 保护人工绑定，GM-003 允许未绑定平台凭强证据自动关联，GM-073 对身份无法确认的画师保留待识别且不直接抓取，GM-074 要求弱证据进入人工确认。[跨站作品一对一匹配裁定](cross-source-binding-decision.md) 排在本轮之后。

独立重算工作树与隔离候选，两份均为 `FILE=1582 BYTES=122692 SHA=dc9dc815e5be3debd678b63ec973f1452ee554cc32cc060194db3d9a5df0ceea`。`BYTES` 是路径、字节数和逐文件 SHA-256 前缀组成的清单字节数。HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`，索引检查退出 0。执行与审核派单机检均为 `OK (11 lines)`。

以执行终态引用的红态对照副本为本轮生产差异基线，重算红态指纹 `63de09e6547f2653f845da8cec6a9d3a9bd4647e725da91b0e15d14bdd9d27f4`。独立按路径和完整 SHA-256 比较，1582 条路径相同，只有 `src/server/identity/startup-discovery.js`、`identity-events.js`、`binding.js` 内容不同。红态副本已带最终用例。审核同时核对仓储、启动调度、账号补捞、候选 HTTP 与事件消费者。独立运行输出目录为 `D:/tmp/r275-source-independent-audit-r1`。

## 2. 行为回环与真实输入证据

独立回环定向测试 44 通过、0 失败、退出 0，日志 `targeted.log`。命令 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/identity/1098-startup-independent-platforms.test.mjs tests/integration/identity/1098-startup-source-discovery.test.mjs tests/integration/identity/binding.test.js tests/integration/crawl/1098-catalog-start.test.mjs`。用例使用真实本地文件扫描与 SQLite，P/Y/D 详情走实际适配器和回环 HTTP。定向夹具的目录回捞被替换为调用记录，实际目录请求由随后启动的隔离应用覆盖。独立重跑红态对照的两份 1098 用例得到 15 通过、9 失败，退出 1，#715 在 P 退避点仍为待识别。日志 `red-control.log`。

| 核验项 | 独立观察 |
| --- | --- |
| #715，P 两件作品首次 503 | 退避前已有 Y 自动绑定，既有同 UID 候选为 confirmed，画师进入抓取范围，1 条全量任务完成且抓取账号为 Y。P 两件作品各重试一次，恢复后增加 P 绑定。 |
| 多平台强证据 | P、Y 各自动绑定并各进目录抓取，本画师共 1 条启动任务。 |
| 同平台冲突与共有作品 | P 同平台两个 UID 均为待审，Y 独立绑定。Y 样本共有或远端 UID 已有人工作者时，Y 保留待审，P 独立绑定且原人工绑定保留。D 别名多义与 P 独立，D/Y 平台各走其配置端口。 |
| 已有人工绑定及解绑 | 原 Y 人工账号维持 UID 711，P 独立绑定。新增 P 解绑只保护 P。两种无平台历史格式在同一生命周期保护全画师，旧生命周期事件在 `artist_removed` 后失效。 |
| 明确否认及账号行复用 | 独立 `extra-review.test.mjs` 3/3 通过。真实否认入口后 P 两个强证据请求仍保留 denied，Y 自动绑定。实际复用已删除账号行 ID 为另一个画师的 Y 账号，平台型事件输出 `P=pending Y=auto`，历史无平台型输出 `P=pending Y=pending`。 |

单画师优先复验使用独立构建与同指纹副本。启动应用在 P 恢复前经 SQLite 观测到 Y 自动绑定、1 条抓取范围及 1 条任务。终态为 2 个自动绑定、1 条任务完成。真实隔离应用日志记录 Y 补捞 6 条、P 补捞 1 条。Chrome 实际选中画师、载入封面及打开预览，产出 3 张截图，控制台与页面异常 0。单样本 3 个静态封面供货，2 个已发布且界面可见，误收动态 0，回环越界 0。全量阶段以单画师阶段写出的相同指纹与输入哈希标记启动。

### 916 位隔离复验

独立运行执行终态的 `prove-cohort.mjs single` 后才运行 `full`，均退出 0。工作树和隔离候选全量指纹匹配，两阶段应用各 525 个源文件逐路径比对完整 SHA-256，差异 0。两阶段使用同一份授权清单 `D:/tmp/r275-closing24-cohort-916.json`，输入 SHA-256 为 `fefdd5f6b566783a943a5bc5b458eed94f06952c66e64b2fac9bb1fca45c61ad`。独立日志为 `single.log`、`cohort-full.log`，Chrome 三图在隔离候选的 `artifacts/closing-24/evidence/source-independent-harness/prove-it-screenshots/`。

| 核验面 | 独立回环与 SQLite 实测 |
| --- | --- |
| 清单导入 | 916 位，24351 条解析记录。35 位无可解析作品，保持待识别，账号、候选、抓取任务均为 0。881 位有解析记录并完成发现。 |
| 自动关联 | 881 位共 1166 个自动绑定，P 815、Y 331、D 20，277 位有多个平台绑定，人工确认事件 0。全组有 1 位的同平台 P 证据指向不同 UID，保留 2 条 P 待审候选，Y 自动绑定。 |
| 抓取登记与结束 | 抓取范围 881 位，881 条 `full_history/done` 任务对应 881 位。1166 个账号目录实际请求，独立详情键 3045。 |
| 供货和入流 | 1200 个合成目录作品中 795 个静态封面供货，405 个动态或动静证据不足未准入，误收 0。任务完成取样时发布数为 0。独立进程退出后读到 126 个已发布作品，均为夹具静态作品，执行席原库稍后取样为 104。 |

真实输入限于授权匿名画师清单与其可解析的平台作品号。临时目录及图片字节、远端作者 UID、目录和图片响应、Pixiv 登录和端口资格由回环夹具生成。实际应用入口为 `src/server/main.js`，走真实扫描、SQLite、身份与抓取调度、封面链及隔离 HTTP。夹具为隔离执行接管传输、模拟授权、缩短等待、为端口可用性补等待及插入观察点。回环越界与意外请求路径均为 0。真实站点的响应、账号归属与上线吞吐未在本轮验证。复核计数的只读查询输出见 `cohort-audit-sql.log`。

本轮从审核目录的 `candidate` 运行如下命令，`cohort/web` 使用同候选构建的静态资源。复跑使用同结构的新输出目录，`single-pass.json` 由第一阶段创建。

```powershell
$env:CLOSING24_CANDIDATE = 'dc9dc815e5be3debd678b63ec973f1452ee554cc32cc060194db3d9a5df0ceea'
node artifacts/closing-24/evidence/source-independent-harness/prove-cohort.mjs single D:/tmp/r275-closing24-cohort-916.json D:/tmp/r275-source-independent-audit-r1/cohort
node artifacts/closing-24/evidence/source-independent-harness/prove-cohort.mjs full D:/tmp/r275-closing24-cohort-916.json D:/tmp/r275-source-independent-audit-r1/cohort
```

### F-01 · FAIL · 延迟证据跨画师生命周期写入错误人工待办

**类别**为 REVIEW.md §1.1 需求义务失真及 §1.5 可复现运行缺陷。启动把待重试工作绑定至整数画师 ID（[startup-discovery.js L79](../../src/server/identity/startup-discovery.js#L79)、[L90](../../src/server/identity/startup-discovery.js#L90)、[L110](../../src/server/identity/startup-discovery.js#L110)）。本轮将两处门控由 `pending_identity` 改为 ID 存在即可（[L67](../../src/server/identity/startup-discovery.js#L67)、[L91](../../src/server/identity/startup-discovery.js#L91)）。扫描移除画师会删行并登记生命周期边界（[library/scanner.js L126](../../src/server/library/scanner.js#L126)、[identity/repository.js L275](../../src/server/identity/repository.js#L275)、[identity-events.js L20](../../src/server/identity/identity-events.js#L20)）。恢复时整数 ID 可指向另一位画师。旧作品当前不归此人使强证据检查失败（[L36](../../src/server/identity/startup-discovery.js#L36)），但弱证据分支仍以同一 ID 写候选（[L51](../../src/server/identity/startup-discovery.js#L51)）。人工待办读出该候选，显示新画师 ID 和旧 P 账号（[notification-domain.js L41](../../src/server/wiring/notification-domain.js#L41)、[notifications/routes.js L85](../../src/server/notifications/routes.js#L85)）。

独立复现 `node --test --test-concurrency=1 --test-reporter=tap D:/tmp/r275-source-independent-audit-r1/artist-lifetime-repro.test.mjs`。启动扫描旧画师 P61，详情返回 503。在退避期间通过真实图库扫描路径移除旧画师，扫描新画师 P62，沿现有账号路由人工绑定其 Y711。SQLite 将 ID 1 分配给新画师。当前候选实测再次请求 P61，向新画师留下 `{"artist_id":1,"platform":"P","account_uid":"610","works":["61"]}`，本地唯一文件为 `fresh/62 p0 fresh.jpg`。真实待审详情 HTTP 200 返回 `artistName=fresh, platform=P, accountUid=610, workId=61, status=pending`。用例 **0 通过、1 失败，退出 1**。只通过进程加载钩子恢复红态对照的 `startup-discovery.js`，同一用例 **1 通过、0 失败，退出 0**，仅首次请求 P61，人工待办为空。日志 `artist-lifetime-repro.log` 与 `artist-lifetime-control.log`。实际手动扫描入口为 `POST /api/library/rescan`（[library/routes.js L84](../../src/server/library/routes.js#L94)）。

整改验收同时守住两条路径。同一画师因首次绑定变为 confirmed 时，仍完成本人的其他来源重试。画师被移除时，其旧生命周期中已发请求、待重试采样及会写出候选的结果停止应用到复用 ID 的新画师。

## 3. 全仓与结构校验

以下命令在隔离候选执行，日志与退出码文件在审核目录。

| 命令 | 实际输出 |
| --- | --- |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 个文件，G 536，nonG 572，退出 0。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1989`，退出 0。 |
| `node tools/export-contract.mjs --seqs 1098 --out D:/tmp/r275-source-independent-audit-r1/contract.json` | `modules=481 seq=274/1 missing=0 state=28`，退出 0。 |
| `Get-ChildItem src,tests -Recurse -File`，筛选钩子代码后缀与 `Length -gt 20000` | `CODE_COUNT=0`。最大 19926 B，`main.js` 19921 B。 |
| `node node_modules/vite/bin/vite.js build` | 退出 0。新构建供隔离 Chrome 流程加载。 |
| `node --test --test-concurrency=1 --test-reporter=tap` | 完整串行复跑 2733 项，2732 通过、0 失败、1 跳过，退出 0，耗时 957604.9278 ms（`full-node-rerun.log`）。跳过原因为候选监听口占用。首轮 2733 项，2728 通过、4 失败、1 跳过，退出 1（`full-node.log`）。4 个 TAP 失败含 640 的子项及父项。 |

首轮隔离副本遗漏根目录的 `启动R275.bat`，640 的 Windows 启动子用例因此未进入应用。已从工作树逐字节复制到隔离副本并比对 SHA-256。640 与首轮超出轮询预算的 736 一起定向重跑，12 通过、0 失败，退出 0（`recover-640-736.log`）。首轮 799 在任务完成后第一次读取待确认列表时得到空结果，其用例文件独立复验 3 通过、0 失败，退出 0（`recover-799.log`）。首轮退出后启动完整串行复跑，三处首轮失败均通过。完成后重算工作树与隔离候选，两份指纹继续匹配执行终态，输入清单 SHA-256 相同，索引仍无差异。

## 4. 五项判据与裁决

1. **功能完整 · FAIL。** 正常平台、同源冲突、待审转正、手工保护及抓取链都有可运行证据。F-01 证明重试期间画师被替换时，旧作品能污染另一画师的人工待办。
2. **模块化 · 通过本轮结构检查。** `startup-discovery.js` 的唯一输出是启动时按来源产生候选或绑定，角色局限于采样和仲裁。`identity-events.js` 的全部输出服务于同一身份事件存取与生命周期查询，解绑只通过其函数接口。`binding.js` 变更限于账号解绑时转送已读取的平台值。以实际 import、导出和调用方核对，新增深引用、继承和未登记模块级可变状态均为 0。采样缓存及退避队列隶属单次发现调用。
3. **单一权威实现 · 通过本轮结构检查。** 确认与候选共用 `autoAssociate` 和既有事务；账号补捞继续经 `onArtistAccountBound`，抓取范围新增后经 `crawlStartup.enroll` 进入现有任务调度。解绑读写共用 `removalDetail`，历史记录按其原有字段读取。
4. **有实际调用面 · 通过本轮结构检查。** 解绑写入由 DELETE 路由经绑定服务调用，保护查询由启动判定调用，格式函数为事件模块内部函数。账户、候选和抓取范围继续使用仓储的真实接口与持久状态。
5. **修改空间 · 通过本轮结构检查。** 平台分组使用统一作品解析结果，候选按仓储平台键分组，解绑事件格式集中。F-01 的关联边界缺口位于启动采样到结果提交的同一条数据流。

审核问题池有 1 项 FAIL。需求包、全仓复跑、四条校验器、体积、单画师和 916 位隔离验收均已完成。F-01 在同指纹候选上复现，阻断本轮。

SOURCE_INDEPENDENT_AUDIT_R1: FAIL
