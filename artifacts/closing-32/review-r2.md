# CLOSING-32 独立审核 r2

## 候选与范围

B03，派单 `SEQ=25`。增量审核基线为同席位 `artifacts/closing-32/review.md`，候选为 `rem-r1.md` 对应的现工作树，Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。复核 F-01 至 F-13、整改涉及的账目及代码、直接消费方和指定门禁。

## 原问题关闭情况

### F-01 至 F-05

| 编号 | 判定 | 验证结果 |
| --- | --- | --- |
| F-01 | **未关闭** | 左右入口现在共用路由解析。真实通知提供方仍过滤左侧用于显示错误的终态任务。另外，同画师同错误类型的跨任务聚合保留第一项任务目标。见下方反例。 |
| F-02 | 关闭 | 862 允许已登记的探活时钟来源，仍断言无 ≥24 小时全局新轮，以及真实库只登记一条启动增量轮。 |
| F-03 | 关闭 | `released-facts.js` 按各 P 行 PID 读取争议位，`ownership.js:167–179` 跳过争议 P 后再选归属。486 的多 P 行反例及 473 原作者视图回归纳入独立定向。 |
| F-04 | **未关闭** | 可信 Y 作品的归档目标和参与画师视图已接通。独立社团视图按错误的 ID 空间查作品，见下方反例。 |
| F-05 | **未关闭** | 同一左侧实例内完成、清理、L02 顺序和人工参数的用例已补。关闭左侧、保留右侧通知之后再完成待办，右侧仍可留下无法清理的 G199 卡。 |

**F-01 · 生产提供方和聚合目标（功能完整、契约）**。按 `1006-error-entry-real-chain.test.mjs:14–27` 在真实临时库建立重扫任务，改为 `failed_terminal` 并写实际失败事件。同一对象经 `crawl/artist-panel-read.js:44–47` 得 `[{"id":1,"queueId":1,"state":"failed"}]`，经真实 `createNotificationWiring` 的 `GET /api/notifications` handler 得 `B04 cards []`。`wiring/notification-domain.js:31–36` 不采集 `failed_terminal`，候选测试 :34 直接向聚合器喂终态任务，绕过了该过滤。另用 `buildCards` 输入同画师、同类型的两条任务失败，得到 `count=2, lastAt=2, target.taskId=1`。现在新增的可点击目标会指向较老任务，因 `notifications/cards.js:17–24,33–39` 合并状态和时间后沿用首目标。两处均触及 G-CAND-128 的同一真实报错。

**F-04 · 社团 ID 误作参与画师 ID（功能完整、契约）**。`waterfall/domain.js:29–31,49–57` 注入按参与画师查 PID 的 `societyWorksForArtist`。新增 `waterfall/repository.js:213–220` 用同一个实参位置传社团 ID。独立用 `createWaterfallEnv` 建立社团 1、上传画师 2、参与画师 3、真实发布的 YID 9124 与可信归属，实测参与画师卡 `[1]`，社团直接查询及真实 GET handler 都是 `[]`。现有 GET 正例的第一名画师 ID 恰等于第一社团 ID，且画师参与该作品。仓库已实现的按社团查作品出口没有接上此路径，见 F-09。

**F-05 · 批次状态跨左侧挂载丢失（功能完整、单一事实）**。`App.vue:25–35` 关闭左侧会销毁 `ArtistPanel`，:39 的右侧常驻。新 `exception-feed.js:33–38,75–85` 在实例内单存 `batchIds`，右侧展示使用会话 store。直接用生产 feed 先送入旧画师 1，再加入 2，记录右侧批次 `[2]`。按 App 挂载路径重建 feed，先送仍待处理的 2，再送已解决空集，得到 `{"batch":[2],"resolved":0}`。右侧没有收到解决转换。现有用例只在同一实例内解决。另有事件来源信号缺段，生产 `stream-wiring.js:21–22` 丢弃 review 事件的来源，`ArtistPanel.vue:309` 将全部 review 事件归为 manual。`review.js:42,65,91,154` 受理/合并和人工决定发送同一形状，本轮测试直接传 source，尚未从生产事件证实其归因。

补验新增的面板后台重读路径。给同一 feed 一条 `pendingArchive=true` 的有效画师，再模拟面板后台重取替换为 `false`，两次开放事项均返回空（此事项来自画师行的真实账号字段）。退出回调实得 `[]`。`exception-feed.js:66,72` 在同一份已更新 artists 上重算前后集合，遗失了旧面板的待归档状态。与 `ArtistPanel.vue:245–248` 的新增监听直接相关。

### F-06 至 F-09

| 编号 | 判定 | 验证结果 |
| --- | --- | --- |
| F-06 | **未关闭** | PATCH 的相同值去重及“旧 PATCH 撤销不得覆盖后发审核备注”已有版本保护。反向的审核备注结论撤销仍能覆盖较新的 PATCH。 |
| F-07 | **未关闭** | 原试验入口已删，启动与定时共用在途保护，预先已归档账号被排除。新调度在请求进行中确认归档仍可用返回值推进计划并建立故障。 |
| F-08 | 关闭 | 旧停用探活及归档批量复查迟到 404 都进入共同作废审计并保留返回类别，回归用例覆盖实际账户版本变化。 |
| F-09 | **未关闭** | 原无消费的 `readOpenItems`、旧投影属性和测试专用 URL 已删除。新增按社团 ID 读取 PID 的工厂公开方法没有生产消费方，见下方。 |

**F-06 · 后续真实写入仍可被旧撤销覆盖（数据回退）**。`attribution/repository.js:198–215` 的版本校验只包住备注编辑撤销。直接消费方 `attribution/undo.js:59–61` 撤销 `other_note` 时无条件写旧值。以真实 HTTP 和临时库提交审核备注 A，随后 PATCH B，再撤销 A 的结论，三次均返回 200，最终备注变成空字符串。G-CAND-513 对已变更的过期撤销要求真实拒绝。此反例与 F-13 的任务记录丢失可由同一次实际操作观察。

**F-07 · 归档仅在排程前检查（并发状态回归）**。`account-health/routes.js:24–28` 在枚举时排除归档，但 `scheduler.js:28–40` 的新例行路径没有结算时的归档约束。用真实账号停用，到点挂起请求，再经身份域 `archiveAccount(...,{confirmed:true})` 确认归档后放行同主页 404。实测 `archive=1, stage 0→1, voided=false, openFaults=1`。同域的归档复查早已有在途确认归档的作废语义，本轮 F-08 也实际复用。146 新增用例只覆盖请求前已确认归档。

**F-09 · 新增死公开读口（最高要求第 4 项）**。`attribution/ownership.js:204–209` 把 `societyPidsOf` 放进工厂返回面。检索 `rg -n 'societyPidsOf|listAttributionsBySociety' src tests` 可见该工厂方法没有调用点。两处实际使用 `societyPidsOf` 名称的仓库分支得到的是 `waterfall/domain.js:29–31` 自造的参与画师函数。零读者工具通过，仍可由具体调用图识别这处闲置公开面和 F-04 误接。

### F-10 至 F-13

| 编号 | 判定 | 验证结果 |
| --- | --- | --- |
| F-10 | 关闭 | `ArtistRow.vue:54–64` 提供用户入口，`NameHistory.vue:48–76` 从真实 GET 读稳定别名 ID 后对所选行证伪/撤销。72 的读写及跨画师反例纳入定向。 |
| F-11 | **未关闭** | 重用 `SourceButtons` 后，正常/故障账号保留真实链接和处理动作，单个停用按钮隐去。最后一个可用账号停用后，来源入口与已开浮层仍保留空壳。 |
| F-12 | **未关闭** | Y/D 在默认 Pixiv 地址下不再拼模板，错 UID 和挑战的常规例已加门。新保存主页匹配丢弃查询参数，对仅有同一 URL 外观的 200 也缺正常页面证据。 |
| F-13 | **未关闭** | 建议按 taskId 回写、期间编辑备注不再改任务原文。旧结论撤销现在会物理删除同一任务中的建议和引用证据，审计链仍能断裂。 |

**F-11 · 隐藏按钮后仍保留无可用账号的入口（契约、seq 465/466/500）**。生产 `artist-panel/query.js:61–71,85–88` 仍把停用账号计入来源组。新浮层改由 `OtherSourcesPopover.vue:19–30` 使用 `SourceButtons`，其 :152–154 隐藏停用按钮。直接消费方 `ArtistRow.vue:171–173` 与 `panel-model.js:188–190` 仍按未过滤组/账号数决定入口与浮层。通过真实已接入来源读面及 Vue 渲染检查设一个 K 来源、唯一真实主页账号已停用，实得 `{"groups":1,"accountState":"disabled","entry":1,"keepPopover":true,"buttons":0}`。G-CAND-521 要求最后合法账号消失时同步关闭浮层和无效入口。

**F-12 · 保存主页条件可吞掉明确不同的身份，或把登录页当主页（错误核验、seq 148/152/155/158）**。`probe-verdict.js:17–34` 在反解不同账号后，仍可用同源同 pathname 认作保存主页。直接调用真实分类器，以保存的 `https://www.pixiv.net/member.php?id=123` 为请求目标，最终同域 `member.php?id=999` 返回 404，实得 `still_not_recovered / trusted_404_410`。查询参数的 UID 正是 `platform/profile.js:45–48` 该官方形态的身份字段，当前回退抹掉了该区别。另以一个已核实的 D 主页 URL，返回同 URL 的 200 text/html 登录表单，无自报账号头，实得 `success / same_account_homepage`。`probe-verdict.js:64–92` 的 saved 分支跳过页面正常结构验证。G-CAND-155/162–165 要求最终同一身份与正常主页可确认后才恢复，G-CAND-159 要求错对象的 404 保持不确定。

**F-13 · 从任务提交到撤销的审计丢失（真实持久证据丢失、seq 491）**。本轮 `attribution/ai-proposals.js:22–36` 将 AI 建议及引用写到原任务行。直接消费方 `attribution/undo.js:59–61` 仍按旧设计删除原任务行。真实 HTTP 创建 Task A、编辑当前备注、按原 taskId 写建议和证据、撤销创建任务的人工结论，建议提交及撤销均返回 200。随后 `getProposal(taskId)=null`，原 decision 的 `payload.aiSuggestion=null`，建议与引用证据不可回读。`review.js:123–136` 的 decision 载体只存任务创建当时的字段，当时尚无建议。现有 491 新正例停在提交建议，未验证撤销的证据留存。

## 门禁

单文件机检 `CODE_COUNT=0`，最大代码文件 `src/web/shell/store.js` 为 19976 B。四校验器退出码均为 0，末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B03`、`PASS ZERO-READER keys=2149`。B03 批次表为 151 已实现、30 未实现、15 待依赖。

独立串行定向使用 `node --test --test-concurrency=1 --test-reporter=tap`，包含 B03、waterfall、similarity、account-health、attribution 的单元及集成套件，加 862、789、773、946⑤ 对应文件。实得 **726 tests / 726 pass / 0 fail / 0 skipped**，108360.8575 ms，退出码 0。全量串行流另输出 `✔ 862 启动只登记一次增量轮，不注册每日全局新一轮定时器`。本轮实测反例用于核对这批通过用例的实际覆盖边界。

再单跑关闭项所对应的 862、473、486、168 和 72 五个文件，实得 **16 tests / 16 pass / 0 fail**，5147.6634 ms。

已启动原命令 `node --test --test-concurrency=1`，并按整改报告另以同一命令、仅在子进程内清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 复跑。两次原命令仍无终态汇总。独立挑出 `tests/integration/image/80-desktop-entry-jxl.test.mjs`，加参数 `--test-timeout=8000 --test-name-pattern='80 npm start'`，实测 :92 的 npm 恢复模式测试返回 `failureType: hookFailed`、`failed running after hook`，直接等待子进程退出的清理位于 :114–123。这个文件与 HEAD 相同，已在 r1 同环境观察到同一阻塞。补充全仓串行仅排除该用例，其他测试参数保持原请求。

同样清除三个代理环境变量后执行 `node --test --test-concurrency=1 --test-reporter=tap --test-skip-pattern='80 npm start'`，实际得到 **3197 tests / 3196 pass / 0 fail / 0 cancelled / 1 skipped**，804646.1409 ms，退出码 0。历史 occupancy 在本轮补跑通过。该结果覆盖其余全仓用例，原命令的 JXL 清理阻塞仍单独登记。

## 账目与增量回归

按当前 HEAD 比对矩阵，原件 536 行，工作本 555 行，前六列零差异，差异仍为 r1 范围的 68 行。和 r1 的 `rows-update.json` 比对，`fill.json` 有 26 条证据/锚点更新。候选矩阵相对于该批 fill 有 27 行内容差异，涉及 loc 27、plan 27、ev 26，状态分布一致。差异中包含注释与缩写。以下为可核的实质冲突。

**F-14 · 改动行的验收计划与账面证据相反（账目回归、seq 1006）**。`artifacts/B03/fill.json` 的 1006 `plan` 和再生规则表仍写“B04 卡 target 恒为 null，点击只能提示”。同一行更新的 loc、ev 与矩阵 G-CAND-128 的新计划则写 B04 卡应有目标并与左侧共用。该冲突来自本轮更新了 1006 的实现与证据列，却保留 r1 的旧验收断言。用 CSV 的 G-CAND-128 与 fill 的 `rows["1006"]` 直接取值可重现。矩阵仍标为已实现，实际生产终态任务又因 F-01 无对应通知卡，需随业务证据统一回填。

## 归属与候选指纹

`node tools/export-contract.mjs --out artifacts/closing-32/review-r2.md --seqs <B03 196 seq>` 得 `modules=516 seq=373/196 missing=132 state=30`，快照 SHA-256 为 `77aa22deb9ce798592bf8aa34eecaf49043a720b696fb3bc4973fb65f5fcd05a`，提取后同一路径还原 Markdown。缺同名前缀数仅作为索引。健康域装配由 `wiring/account-health.js` 通过导出工厂接入，探活的在途集合随调度闭包并登记 `@state-holder`。两条归属消费边仍指向导出接口，F-04/F-09 给出新分支误用与闲置公开输出的具体证据。新增会话字段由原 store 持有，F-05 的批次状态则重复存在于可重建实例和全局右侧模型。改动未增加继承。

已跟踪及未跟踪未忽略的 `src/`、`tests/` 加三个账目共 1779 个文件，逐文件 SHA-256 加路径的清单指纹为 `e3ec11d9f4b5c1efbeb5e42e1cebd143be6e2a83ab5716db8f51b954cf7f01ad`。`rem-r1.md` SHA-256 为 `29f0a54590d9ecbad85f5c99ce1482a649b12f2e9308900685dd6f8ac065fdd8`。

## 判决

关闭 4/13，原问题仍有 9 项，新增同轮账目阻断 F-14，总计 10 项阻断。独立复现覆盖生产通知提供方、仓储及 HTTP 入口、保存后的证据与实际读取状态。门禁的通过项和定向绿测已记录，功能与结构仍未满足关闭条件。

CLOSING32_AUDIT_R2: FAIL
