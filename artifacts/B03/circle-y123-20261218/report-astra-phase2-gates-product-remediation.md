# 第二阶段整体验收产品交付（消耗额度链，待独立复验）

基线 main 7562eb7 加接手时未提交成果。依据同目录 report-group-phase2-gates-independent-red.md、report-group-phase2-gates-red-recheck.md 及台账裁决 16。以下是静态调用链与已落盘改动，未执行测试、构建、门禁、实机、提交或推送。路径相对 src/server。

## 改动与验证入口

- 831/835　identity/input-resolve.js:113–135,320–330、platform/profile.js:81–102。原先未识别主页只准作品短链。现在 pixiv.me 单段账号别名可跟随跳转，须取得成功且非挑战的 Pixiv 账号页，并由 fetchUser 确认同一 UID。保留显式平台、UID、自报冲突和传输失败处理。拒绝通用 profile、作品、外站终点及未识别域输入。复验 b12/831 全组，含真实绑定及拦截消费。
- 25/574　library/scanner.js:103–113、library/routes.js:39–54。原先登记原图 stamp 改变即在目录遍历中等待读盘。现在候选样本按需先读，未被选中的变化文件在 onIndexed 返回后补读，扫描完成仍等待摘要更新。复验 25-real-startup 六场景、640-startup-library-scan，尤其锁定样本不得采用旧证据、a0 释放后须得到 B 摘要。
- 640/661/708　main.js:268,438–469、download/domain.js:74,152、download/card-resolver.js:139、download/deferred-request.js:13–62。原桌面分支检查前就启动执行器，且本地移档发生在建单之前。现在已发布卡片在取源、归属和移档前受保存闸门约束，先持久显示 waiting，检查通过后由 wiring/startup-jobs.js:72 启动并立即重新准入，正常暂时失败仍按 3 秒重试。检查失败沿用恢复路由。identity/credit-import.js:64–70、identity/work-artist.js:29–35、identity/split-candidate.js:69–70 将显式下载缺失的署名查询从默认后台目录队列改为下载优先级，保留失败结果供站口处理 429，拆分仍拒绝缺证。复验 640-fast-start 两例与失败下线、1066/708/472/549。既有超时仅定位到 tier=2 等写盘，缺内部失败记录，尚不能断定唯一原因。若仍红，需隔离记录放行后 deferred revision、署名响应、取原图地址、任务状态及失败码和落盘事件。
- 720/801　image/format.js:200–215,311,361–375,408,437。大图 stats 成功不足以证明 PNG 完整。两入口完整探测沿块边界读到完整空 IEND 才继续解码，保留部分输入分类和动画排除。复验 801-pending-terminal-no-retry、798–803，覆盖并发截断、完整图、尺寸及声明长度分流。未认定底层线程根因。
- 549　identity/split-candidate.js:177 仅删人工拆分结果无读者的 denied，identity/routes.js:47–49 取 artistId 并继续发现，拒绝及归属事务不变。普通 denyCandidate 未改。identity/startup-samples.js:123 清末尾空行。启动R275.bat 仅 ASCII CRLF 转 LF，保留原工作树启动命令及嵌入脚本，scanner.js 同步转 LF。对 HEAD 忽略 CR 后 bat 仍为接手时 +26/-5，scanner 为 +3/-3，目标暂存差异空。Group 在真实工作树复核 verify-readers、diff、快捷方式启动及五项要求。
- S1/S2/S11/S12　waterfall/order.js:23–31、repository.js:177–221、view.js:36–45。原来每名画师个人和参与两轮各读全体发布行、来源、署名及归属。现在一次同步排序只投影一次，共用按画师读取的文件和社团 PID、按站读取的域名，刷新重新求值。未改排序、筛选或冻结规则。复验 472/473/479、668/683/688/1068、640 与原 385 定向组。需补同轮多画师主卡优先、刷新后归属变化及发布集合读取次数对照。未实测提速，面板无独立热点证据。

## 实机尚未收口

复核 phase2-live/T0,T5,T10,T15.json 及两份实机报告。S3–S6 四轮 done 488、待确认 74、下载完成 8，抓取 running 37→579，重扫及建表在推进。crawl/task-drain.js:43–106 准入后可继续补任务，engine.js:96–136 等多站账号和结算，platform/works/record-fetcher.js:124–139 逐 PID 等 D 补查。快照只有分组数，无法将停滞归给具体任务。需对齐匿名任务的勾选状态、首次发起、分页/配对、结算、重试、下载字节和候选证据阶段，不强制完成或绑定。

S7–S10　Y 在 T10 四口窗口为 9/94/0/173，T15 无发起。site-ports.js:55–108 与 src/web/dashboard/PortCard.vue:71 明确为各口可竞争请求，81 不能加成 324 个作业。需同时取唯一作业、指定口、目录槽占用、许可等待及实际发起。request-lanes.js 按站点和端口分别计时，P 图片独立，R34 全站共用。按 docs/site-rate-limits.md 用窗口发起数核算，沿用分析报告纠偏口径，独立 900 秒 R34 为 594/900，66%。约 62 秒空窗、SKEB 4xx、P image 零记录不能单独证明调度或观测故障。保留 212 既有绿例，补同口异站、429、勾选与详情预加载竞争、缓存命中与真实发送对照。未改限流、端口资格和优先级次序。

S11–S13　需对齐 Node 热点、事件循环延迟、Python 租用/退出原因及并行门禁负载。下轮有序退出，实测双击到可读、可见封面，立即采 T0 并定点补三窗。8957ms 是独立浏览器冷加载，T0 迟约 55 秒。用真实面板路由和同次 viewId/version/page，废弃假路由样本。上述缺测交主控安排，未增探针接口。124/125 由矩阵任务处理，X 凭据缺测保留。
