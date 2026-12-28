# B1–B31 断言强度与负例只读审计

2026-12-28 · 工作区基线 `b42d18a9` · B31 截点 `d0ad56bf` · **静态审计完成，补强待办，未运行测试，未验收。**

最先处理 **EA-278-04 的乱码负断言**，以及 **5 处任务列表和 1 处卡片列表可空过的检查**。这些检查即使没有验证到目标，也可能与其他正确断言一起通过。没有据此判定产品存在缺陷。

## 范围与口径

- 逐批读取 [B1](scope-b1.txt) 至 [B31](scope-b31.txt) 的 native/tests 清单，去重并与 B31 的 Git 树比对，均为 **167 个 .rs 文件**。其中 22 个在 B1 前已有，145 个为期间新增。按当前工作树复核，33 个文件相对 B31 有变化。表内行号指当前文件，选点避开后续新增用例。未纳入 B32 起新建的 ledger.rs、effective/ 等文件。
- 另核 31 份 astra-b*/contracts.csv，共 2,353 行关联记录，触及 143 个文件。同一测试可以关联多条义务。其余 24 个随清单进入的文件也逐一列出，便于区分迁移项和既有保障。表内批次为路径首次进入清单的时间，不能据此归因某条断言的引入批次。
- 并行分六组检查输入、动作、可观察结果、负例和辅助函数，交叉复核集合遍历、失败路径、末帧匹配和回放语义。工作树样本共 34,090 行，含 17 处 `.all(`、19 处 `.zip(`。33 个文件没有直接写 assert!/assert_eq!/assert_ne!，其中包含声明宏和共享辅助，不能按零断言处理。
- **按文件主发现互斥计数**。V 21 个有局部空绿风险，W 100 个判据偏弱，N 35 个建议增补负例或边界，OK 6 个未见明显薄弱点，H 5 个为入口或共享辅助。共 156 个文件有业务补强建议。每行列代表性发现，可能由其他场景部分兜底。N 表示该场景的建议，未证明全仓缺测。OK 不代表义务全部通过。
- 只做源码、清单和差异核对。未运行编译、测试、门禁、服务或数据操作，未改代码和业务台账。无实测耗时、实际失败率或全量 EA 验收结论。

## 首批补强清单

以下按可复现的错误输出组织。后续用公开输入、命令输出、回放帧、导出文件或真实回环请求验证，保留现有成功和拒绝路径。所有路径相对 `native/tests/`。

|优先级|位置|可能通过的错误行为|补强及负对照|
|---|---|---|---|
|P0|contracts/inventory/selected_task.rs 第 8、60、71 行|exact_round 的 OTHER 是 `任务 #82 · 画师 #2`，关闭步骤却排除 `?? #82 ? ?? #2`。真实标题仍在也通过该步。第 60 行附近的重启检查不覆盖同一时刻。|打开先核真实标题，关闭核真实标题消失和底层页面恢复，重开再核同一标题。省略关闭操作时必须失败。|
|P0|crawl.rs 第 133、176 行|续跑或双站响应为 tasks=[] 时 all 为真。请求路径和数据库数量仍可能正确。|前者核 alice、bob 对应任务，后者核 P、D 两站。各自断言恰两项、无重复、均 done。分别试空、少一项及重复同一项。|
|P0|crawl_catalog.rs 第 241 行|首轮有 7 项，完成轮为空时 for 不执行，再运行仍为空也可满足相等。|核预期七站和首轮任务身份，再逐项核 done、settling 及请求次数。用重复站替换缺站应失败。|
|P0|contracts/catalog.rs 第 170 行|首次长度 2 只约束 batch，第二次 done 可丢任务。|续批准确包含画师 1、2 各一项，每项 requests=1 且 round=settling。|
|P0|contracts/foreground_catalog.rs 第 119 行|两次 HTTP 请求不能保证 monitor 仍返回两项。|核账号 11、12 对应的 Y、D 两任务均完成，保留前台详情与返回页断言。|
|P0|contracts/feed.rs 第 254 行|unread=2 但 cards=[] 时仍满足 all。之后的 clear 是另一次读取。|清理前精确核 G499、S10-2 各一张且均 resolved，清理后仅余 S10-2，重启归零。|
|P0|contracts/layout.rs 第 250、292 行|恰好输出首行 6 张时纵向 zip 零次。恢复前后同样缺卡也可能等长。|前者锁定整页及第二行，后者先核夹具 4 张及 ID。再比坐标和尺寸。只返回首行或两次同缺一张应失败。|

## 第二批与后续清单

1. **P1 先证明动作确实发生。** 下表其余 V 项中，先处理 scheduler_hold 的启动同步、binding_scope 的初始提醒、progress 的当次成功样本和 lookup 的重置干扰。对旋转、滚动、打开后关闭等可逆动作，在中间帧增加可区分的正向证据。若用例只负责无副作用，保留其原边界并关联独立动作证据。
2. **P1 核对结果身份及拒绝原因。** 对 W 项优先核账号归属、备份恢复和审计回滚。计数相同但替换一个 ID、故意给错参数、错误原因不同、部分副作用残留，都应被相应判据识别。对 JSON 先区分必填空值和按约定省略的差异键，避免给后者强加显式 null。
3. **P1 前台优先级。** latency.rs 的采样和完成计数有效，P95 打印本身不能拦截性能回退。分别记录忙闲操作与实际后台工作重叠，按项目批准的预算判定。没有现成预算时保留测量与 WARNING，不自行创造阈值。
4. **P2 补边界与同类反例。** 对 N 项按相邻值、只改一个输入维度、错序、重复、同号异站、重启前后等逐条安排。先复用已覆盖同一条件的测试，再补缺失组合。不得把建议自动升级为业务规则。

### 已排除的误报

- [回放实现](../../../native/src/gallery/replay.rs#L61)按可见控件完整名称定位，visible 多项还要求纵向有序，absent 检查同一帧。idle 每次推进 4 秒。与之不同，contracts/mod.rs 的 frame 对末帧用 contains，数字字段要检查边界。如 projection.rs 第 79 行的 detail=1 可误命中 detail=10。
- gallery.rs 第 63 行在 zip 后核 12 行，第 131 行后要求出现第二页。contracts/append.rs 第 146 行前锁定 40、50 张。contracts/catalog/admissions.rs 第 184 行前分别限定 probe 与 P 两条记录。上述位置不能仅凭 zip 或 all 定为空绿。
- contracts/layout.rs 第 48 行附近已有非空保护，无法证明第二行存在。contracts/diagnostics.rs 第 35 行前已比完整时间序列。contracts/feed.rs 的清理后结果有独立校验，问题局限在清理前快照。

## 逐文件补强表

路径均相对 [native/tests](../../../native/tests/)。批次后 * 表示相对 B31 有变化，括号为 31 份 CSV 中该路径的关联行数。0 表示仅由清单纳入。V 优先检查前置和对照，W 强化业务值，N 补负例或边界，H 随调用方处理。

### 直接关联迁移契约的文件

|首次清单（关联行）|文件与行号|主项|已有判据、漏检情形及建议|
|---|---|---|---|
|B1（5）|[contracts/accounts.rs:37](../../../native/tests/contracts/accounts.rs#L37)|W|校验 A02 数量及平台，同平台有效与失效账号互换仍可通过 → 核对告警 UID 为 200|
|B1（7）|[contracts/artists.rs:177](../../../native/tests/contracts/artists.rs#L177)|W|反向 Shift 只验选中三人，选错中间成员仍通过 → 重置前核对三个实际选中 ID|
|B1（6）|[contracts/notices.rs:96](../../../native/tests/contracts/notices.rs#L96)|W|定位审核项只验依据按钮和库中证据，未证明界面展示正确依据 → 展开核 D23|
|B1（7）|[contracts/packages.rs:280](../../../native/tests/contracts/packages.rs#L280)|W|篡改包三操作均验失败及无输出，其他错误也能通过 → 逐项核完整性错误及目标差异|
|B1（6）|[contracts/preview.rs:38](../../../native/tests/contracts/preview.rs#L38)|W|重排后只验详情序号和访问数，实际打开错误作品可漏 → 逐步核 Y 42、43、44|
|B1（3）|[download.rs:184](../../../native/tests/download.rs#L184)|W|取消后读取只排除正字节，连接超时也算通过 → 限时明确断言 EOF 或连接重置|
|B1（2）|[static_formats.rs:95](../../../native/tests/static_formats.rs#L95)|W|指纹只查输出含 phash，空值或错误摘要仍可通过 → 解析字段并核对各格式固定预期|
|B1（3）|[storage.rs:326](../../../native/tests/storage.rs#L326)|W|DDL 失败后仅验安全副本存在，重试覆盖或损坏可漏过 → 比对重试前后字节并验证可恢复|
|B2（8）|[contracts/backup.rs:138](../../../native/tests/contracts/backup.rs#L138)|N|已验坏库单检、作为第二份比较及恢复拒绝 → 补坏库作为第一份、正常库作为第二份|
|B2\*（7）|[contracts/catalog.rs:170](../../../native/tests/contracts/catalog.rs#L170)|V|首批验两任务，续批 all 可对空数组成立 → 核续批两画师各一次、请求和轮次。201 行另补排除误下载历史|
|B2（7）|[contracts/reviews.rs:121](../../../native/tests/contracts/reviews.rs#L121)|N|已验非法归属请求失败且待审列表不变 → 补核作品归属、参与者均未部分写入|
|B2（10）|[contracts/settings.rs:165](../../../native/tests/contracts/settings.rs#L165)|V|冲突后先恢复默认再退出，可能掩盖冲突键泄漏 → 直接退出重开验证原绑定|
|B2\*（6）|[originals/mod.rs:186](../../../native/tests/originals/mod.rs#L186)|OK|移除第 0 页后重启，逐项核两页索引与存在状态，能区分误删兄弟页|
|B2\*（4）|[reverse_search/mod.rs:81](../../../native/tests/reverse_search/mod.rs#L81)|N|已拒带查询参数的原站链接且不追随 → 补相似域名、错误协议和非作品路径负例|
|B3（11）|[archive/mod.rs:249](../../../native/tests/archive/mod.rs#L249)|W|已验候选扩展名、字节和次数，但服务端不区分请求路径 → 断言实际 GET 命中 match.jpg|
|B3（9）|[contracts/decisions.rs:140](../../../native/tests/contracts/decisions.rs#L140)|W|确认后验提醒消失及拒绝重放，误绑其他UID仍可能通过 → 核对实际绑定P:701及归属|
|B3（9）|[contracts/feed.rs:249](../../../native/tests/contracts/feed.rs#L249)|V|已解决卡片用all判真，空数组也成立，unread不能证明卡片集合 → 先断言两张卡及各自编码|
|B3（14）|[contracts/reader.rs:247](../../../native/tests/contracts/reader.rs#L247)|N|已验整簇移页及预览顺序 → 补后续页面排除已提前展示的簇成员|
|B3（7）|[contracts/reminders.rs:61](../../../native/tests/contracts/reminders.rs#L61)|W|已验暂停独立性和到期重现，剩余时间仅要求正数 → 核对对应阶段时长范围|
|B4\*（8）|[contracts/diagnostics.rs:75](../../../native/tests/contracts/diagnostics.rs#L75)|N|已验503、600、污染后缀及坏JSON → 补99、100、599和四位状态码边界|
|B4（15）|[contracts/focus.rs:101](../../../native/tests/contracts/focus.rs#L101)|W|编辑中连续next、previous仅验最终页，两次错误翻页可抵消 → 分开断言每次按键后的页码|
|B4（9）|[contracts/links.rs:120](../../../native/tests/contracts/links.rs#L120)|N|缺站点域名时已验标签不跳转，原站仅验可见 → 点击并核对独立回链地址|
|B4\*（13）|[contracts/similarity.rs:328](../../../native/tests/contracts/similarity.rs#L328)|V|三角环可由一跳查询通过 → 保留环例，再去掉 3–5 直边，核经 4 的同页可达性与跨页隔离|
|B4（15）|[contracts/sources.rs:274](../../../native/tests/contracts/sources.rs#L274)|W|已验隐藏前后首任务 ID 相同，字段同缺或新增重复任务可漏 → 核对有效 ID 和完整队列|
|B5（17）|[contracts/albums.rs:281](../../../native/tests/contracts/albums.rs#L281)|W|两页请求路径不同但返回相同字节，缓存串图仍可通过 → 使用不同尺寸原图并核验往返显示|
|B5（9）|[contracts/barrier.rs:127](../../../native/tests/contracts/barrier.rs#L127)|W|后台写入收到成功回执，但重启只验导入未执行 → 回读预加载偏好确认后台写入持久化|
|B5\*（9）|[contracts/chronology.rs:191](../../../native/tests/contracts/chronology.rs#L191)|W|边界回填只验第二页剩作品 40，未证明 41 正确插入 → 核对首页末尾 39、41|
|B5（12）|[contracts/continuations.rs:182](../../../native/tests/contracts/continuations.rs#L182)|W|全量重扫只验从首页开始，未证明增量游标未被消费 → 再续原批次确认请求第二页|
|B5（10）|[contracts/gestures.rs:74](../../../native/tests/contracts/gestures.rs#L74)|W|适应高度时验滚轮受阻，恢复页面适应后改用方向键 → 用同一滚轮验证导航恢复|
|B5（10）|[contracts/hd.rs:153](../../../native/tests/contracts/hd.rs#L153)|W|两图往返重取不能区分 LRU 和 FIFO → 让缓存恰容两图，访问 A、B、A、C 后核 A 命中、B 被淘汰|
|B5\*（15）|[contracts/identity.rs:258](../../../native/tests/contracts/identity.rs#L258)|W|拒绝后已核候选变化和无额外表差异，accountId 缺键也满足 is_null → 若约定显式空值，验键及 Null|
|B6（12）|[contracts/arrivals.rs:143](../../../native/tests/contracts/arrivals.rs#L143)|W|多站排序仅验总数和首项，剩余两项逆序仍通过 → 核对完整作品序列|
|B6\*（12）|[contracts/dimensions.rs:134](../../../native/tests/contracts/dimensions.rs#L134)|W|已验首个合格尺寸可见及不合格尺寸消失 → 补排除第二个合格尺寸2200x900串显|
|B6（15）|[contracts/placement.rs:231](../../../native/tests/contracts/placement.rs#L231)|W|跨页组核第二页数量和前三项，第四项错误可漏 → 核两页全部 ID 及无重漏|
|B6（11）|[contracts/progress.rs:46](../../../native/tests/contracts/progress.rs#L46)|V|展开本次完成记录仅有历史成功和当前失败，开关无效也可通过 → 加入本次成功核显隐|
|B6（10）|[contracts/viewer.rs:123](../../../native/tests/contracts/viewer.rs#L123)|V|四次旋转只验文件及队列无副作用，旋转完全失效也能通过 → 核对中间角度及复位|
|B6（12）|[receipts/mod.rs:189](../../../native/tests/receipts/mod.rs#L189)|W|跨站复用已验同一路径及徽标为1，未验历史实际条数 → 核对唯一回执 ID 和文件数量|
|B7（12）|[contracts/blocklist.rs:71](../../../native/tests/contracts/blocklist.rs#L71)|W|元字符仅验不会误匹配普通标签，直接忽略此类词也通过 → 加含字面星号标签的正命中|
|B7（12）|[contracts/groups.rs:45](../../../native/tests/contracts/groups.rs#L45)|W|新锚点携带旧成员仅验两张及首图，错误成员可补位 → 核对第二张确为Y 2|
|B7\*（13）|[contracts/lookup.rs:176](../../../native/tests/contracts/lookup.rs#L176)|V|编辑失效用例先重置再粘贴，重置已清旧结果 → 直接编辑已提交查询并核旧结果消失|
|B7（13）|[contracts/selection.rs:30](../../../native/tests/contracts/selection.rs#L30)|W|已验人数及两名画师可见，同一画师重复渲染仍可能通过 → 核对每人恰好一行|
|B8（7）|[contracts/clipboard.rs:107](../../../native/tests/contracts/clipboard.rs#L107)|W|空粘贴后再次全选，掩盖原选区丢失 → 不重新全选直接替换，核对复制结果|
|B8（15）|[contracts/closure.rs:27](../../../native/tests/contracts/closure.rs#L27)|W|多项桥接负例共用总数及首项断言，等量错误成员可混入 → 比较完整可达作品集合|
|B8\*（21）|[contracts/dpy.rs:71](../../../native/tests/contracts/dpy.rs#L71)|W|未注明日期作品仅验末页36张，其他作品补位也能通过 → 断言末页包含作品3及准确位置|
|B8\*（13）|[contracts/local_image.rs:62](../../../native/tests/contracts/local_image.rs#L62)|W|失效原件仅验 original=false 和可翻页，封面空白仍可通过 → 核实际封面绘制|
|B8（15）|[contracts/watermark.rs:138](../../../native/tests/contracts/watermark.rs#L138)|N|已验同时间戳并发到达归入确认批次 → 补随后更晚到达仍可见，排除水位越界|
|B9\*（15）|[contracts/columns.rs:8](../../../native/tests/contracts/columns.rs#L8)|W|列数按首行纵坐标为零的卡片数推断，重叠列仍可通过 → 核对不同横坐标及边界|
|B9（7）|[contracts/display.rs:113](../../../native/tests/contracts/display.rs#L113)|W|开启尺寸后详情验800x400，但卡片也显示相同文本 → 补切换详情后旧尺寸消失|
|B9\*（24）|[contracts/layout.rs:250](../../../native/tests/contracts/layout.rs#L250)|V|横向只要求能切出 6 张，恰 6 张时纵向循环零次 → 核完整卡数、两行 ID 和每列纵向间距|
|B9（11）|[contracts/receipts.rs:188](../../../native/tests/contracts/receipts.rs#L188)|W|已验导入前后计数相等及实际未读状态，两个计数字段同缺仍相等 → 断言具体计数|
|B10（15）|[contracts/page_input.rs:68](../../../native/tests/contracts/page_input.rs#L68)|N|非法粘贴已验原页保留，未覆盖已有未提交草稿 → 先输入有效草稿再粘贴非法值|
|B10（15）|[contracts/paging.rs:129](../../../native/tests/contracts/paging.rs#L129)|N|同时间跨页只核尾页 ID，首页同时间成员互换可漏 → 同时核首页完整顺序|
|B11（13）|[contracts/composition.rs:111](../../../native/tests/contracts/composition.rs#L111)|N|已验长按不重复翻页，未验释放后再次按键恢复 → 增加释放及新按键翻至第四页|
|B11（18）|[contracts/folding.rs:147](../../../native/tests/contracts/folding.rs#L147)|W|声称分页前折叠，实际仅四个候选，无法识别先分页后去重 → 加入跨40张边界的重复对|
|B11（32）|[contracts/live_view.rs:31](../../../native/tests/contracts/live_view.rs#L31)|W|锚点测试核页首和偏移量，中间作品错序仍可通过 → 核锚点 ID 与屏幕坐标|
|B11（13）|[contracts/seeking.rs:162](../../../native/tests/contracts/seeking.rs#L162)|W|取消后页码正确，单字符地标无法绑定输入框 → 用仅编辑框可出现的草稿值，核取消后复原|
|B12（10）|[contracts/album_blocks.rs:33](../../../native/tests/contracts/album_blocks.rs#L33)|OK|逐页核验顺序、总数及访问数，覆盖多锚点、已存兄弟页、重复版本及轮次替换|
|B12（13）|[contracts/append.rs:147](../../../native/tests/contracts/append.rs#L147)|W|追加前后仅比较卡片 ID、纵坐标，横向移列仍可通过 → 同时比较横坐标和尺寸|
|B12（12）|[contracts/block_pages.rs:19](../../../native/tests/contracts/block_pages.rs#L19)|OK|两页完整序列覆盖刚好容纳、跨页、隐藏成员、资格变化，另验追加及新轮次恢复|
|B12（10）|[contracts/frozen_views.rs:137](../../../native/tests/contracts/frozen_views.rs#L137)|W|新快照为空时旧窗口next再previous仅验首页，两个操作均失效也通过 → 中途验末页41–45|
|B13（8）|[contracts/inflight.rs:109](../../../native/tests/contracts/inflight.rs#L109)|W|延迟非空页验证 queued 和数量，游标未推进也能通过 → 续跑核对实际请求页码|
|B13（11）|[contracts/marker_events.rs:172](../../../native/tests/contracts/marker_events.rs#L172)|W|关闭通知后仅核失败项 ID 和状态，隐式重试再失败可漏 → 复用 unchanged 核四表|
|B13（11）|[contracts/panel_reset.rs:59](../../../native/tests/contracts/panel_reset.rs#L59)|N|首帧重置已验后续筛选，未证实旧请求确实迟到 → 控制旧响应在新查询后返回|
|B13（10）|[contracts/shell_state.rs:128](../../../native/tests/contracts/shell_state.rs#L128)|W|编辑时按 F11 后再退出，仅查最终窗口态 → 补退出前状态，防误入全屏后被抵消|
|B13（8）|[contracts/transfer.rs:134](../../../native/tests/contracts/transfer.rs#L134)|V|空粘贴后复制内容与前值相同，旧剪贴板可能掩盖草稿清空 → 保存重开核对|
|B14（10）|[contracts/grant_scope.rs:61](../../../native/tests/contracts/grant_scope.rs#L61)|N|独立库仅正验各自凭据匹配 → 交叉断言对方凭据不匹配，排除跨库同时接受|
|B14（23）|[contracts/marker_actions.rs:318](../../../native/tests/contracts/marker_actions.rs#L318)|W|重试只核目标数量和画师，重试仍失败也可能通过 → 核完成状态、边界及通知消退|
|B14（10）|[contracts/recovery.rs:5](../../../native/tests/contracts/recovery.rs#L5)|W|已核坏库字节与无副本，失败仅判非零，崩溃也可能通过 → 核预期业务错误及退出码|
|B14（4）|[contracts/revoke.rs:47](../../../native/tests/contracts/revoke.rs#L47)|W|已验保留端口号及凭据，但端口绑定对象互换仍可通过 → 核对端口与账号映射|
|B14\*（13）|[contracts/route_limits.rs:226](../../../native/tests/contracts/route_limits.rs#L226)|N|已验非法日期、负数、零值及精确到期 → 补超大整数 Retry-After 的溢出边界|
|B15\*（10）|[contracts/catalog_restart.rs:241](../../../native/tests/contracts/catalog_restart.rs#L241)|W|重复账号只验两请求均含 alice，双发同站仍可通过 → 精确核对 Y、D 各一次|
|B15\*（9）|[contracts/foreground_catalog.rs:119](../../../native/tests/contracts/foreground_catalog.rs#L119)|V|此用例任务数组all可空绿，其他用例已验双站及挂起交互 → 本例补两任务数量和站点集合|
|B15（14）|[contracts/remote_boundary.rs:182](../../../native/tests/contracts/remote_boundary.rs#L182)|W|已验 completed 及空边界，缺键也满足 is_null → 若契约要求显式 null，先验 boundaryWorkId 存在|
|B15（4）|[contracts/scheduler_hold.rs:37](../../../native/tests/contracts/scheduler_hold.rs#L37)|V|固定休眠后验静默，线程尚未启动也能通过 → 先确认调度任务已进入等待状态|
|B15（6）|[contracts/stale_grants.rs:76](../../../native/tests/contracts/stale_grants.rs#L76)|N|已验撤销其他 UID 不阻断当前刷新 → 补核刷新完成后被撤销的凭据仍不存在|
|B15（9）|[contracts/startup_switch.rs:58](../../../native/tests/contracts/startup_switch.rs#L58)|W|已验损坏主库及日志原样保留，新库仅查健康 → 补核确实恢复所选快照内容|
|B15（5）|[interrupted/mod.rs:97](../../../native/tests/interrupted/mod.rs#L97)|W|429 退避用远未来时间戳，普通延迟也能通过 → 使用真实近期时间及到期前后对照|
|B16（12）|[contracts/filtered_counts.rs:143](../../../native/tests/contracts/filtered_counts.rs#L143)|OK|已验别名去重、输入焦点、隐藏勾选、重复操作、空结果及落库ID，未见明显缺口|
|B16（15）|[contracts/live_search.rs:14](../../../native/tests/contracts/live_search.rs#L14)|W|通用助手只排除一个非目标画师，其他误命中可漏 → 核完整匹配集合|
|B16（8）|[contracts/portable_snapshots.rs:160](../../../native/tests/contracts/portable_snapshots.rs#L160)|W|日备损坏后手动恢复仅验命令成功 → 核恢复库选择、别名及 UID 关联|
|B16（8）|[contracts/switch_wal.rs:113](../../../native/tests/contracts/switch_wal.rs#L113)|N|已验候选 WAL 字节及恢复内容 → 补核候选主库字节未变，防原地改写输入|
|B17（16）|[contracts/post_owners.rs:22](../../../native/tests/contracts/post_owners.rs#L22)|OK|助手核目标顺序、排除其他画师及持久选择，覆盖同号冲突、伪域名和发布状态|
|B17（18）|[contracts/range_selection.rs:126](../../../native/tests/contracts/range_selection.rs#L126)|N|已验跨视口全选及筛选区间 → 补跨视口 Shift 连选并核对完整 ID 集合|
|B17（12）|[contracts/scope_changes.rs:15](../../../native/tests/contracts/scope_changes.rs#L15)|W|已验最终页码和选中集合，回首页用例未确认操作前到达第二页 → 补起始页断言|
|B18（15）|[archive/site_names.rs:97](../../../native/tests/archive/site_names.rs#L97)|N|已覆盖无序号、首图及两位序号 → 补零序号、非法后缀的文件名处理|
|B18（12）|[archive/tag_names.rs:82](../../../native/tests/archive/tag_names.rs#L82)|N|已验排序、去重及 UTF-8 长度边界 → 补中间标签超限而后续短标签仍可容纳的场景|
|B18（12）|[contracts/fresh_filter.rs:178](../../../native/tests/contracts/fresh_filter.rs#L178)|W|点击双图徽标仅验首图、数量和选中画师 → 补第二图ID及另一画师未读徽标仍在|
|B18（14）|[contracts/issue_counts.rs:63](../../../native/tests/contracts/issue_counts.rs#L63)|N|双站同人已覆盖逐站解除，仅初始卡片核数量 → 核对两条 UID、平台及归属集合|
|B19\*（11）|[contracts/dimensions/editor.rs:16](../../../native/tests/contracts/dimensions/editor.rs#L16)|W|即时结果只验数量和首图，另启进程才核完整顺序 → 同次应用后核完整 ID，防瞬时错序|
|B19（8）|[contracts/dimensions/pages.rs:106](../../../native/tests/contracts/dimensions/pages.rs#L106)|W|第二页应用严格条件后仅验空页，无法区分是否重置首页 → 补过滤后仍有两页的场景|
|B19（9）|[contracts/dimensions/predicates.rs:80](../../../native/tests/contracts/dimensions/predicates.rs#L80)|OK|已验跨版本禁止拼轴、局部否定、禁用组、端点及未知尺寸补测，未见明显弱判定|
|B19（5）|[interrupted/recovery.rs:107](../../../native/tests/interrupted/recovery.rs#L107)|N|已验等长全零暂存文件强制重取 → 补等长、可解码但内容错误的暂存文件|
|B20（9）|[contracts/hotkeys.rs:128](../../../native/tests/contracts/hotkeys.rs#L128)|W|仅凭可见数字和面板关闭难确认即时页码 → 同会话核第三页首图 81，保留重启校验|
|B20（13）|[contracts/hotkeys/persisted.rs:170](../../../native/tests/contracts/hotkeys/persisted.rs#L170)|W|非法配置已验翻页和预览整体回退，未验列表绑定 → 补ArrowUp失效及Ctrl+A恢复|
|B20\*（10）|[contracts/hotkeys/preview.rs:39](../../../native/tests/contracts/hotkeys/preview.rs#L39)|N|交换左右键后已验新方向 → 增加中途冲突直接放弃，原会话复查两方向未被局部交换|
|B21\*（8）|[contracts/dimensions/combined.rs:91](../../../native/tests/contracts/dimensions/combined.rs#L91)|W|取消后当前帧只核两张及首图 5，后续重新应用才核 [5,6] → 重新应用前核两张 ID 和选项|
|B21（9）|[contracts/dimensions/measurements.rs:67](../../../native/tests/contracts/dimensions/measurements.rs#L67)|W|补测失败后验备用版本接管，之前仅验作品顺序 → 补初始详情，排除始终选备用版本|
|B21（4）|[contracts/dimensions/reflow.rs:52](../../../native/tests/contracts/dimensions/reflow.rs#L52)|N|已验备用版本保住边界卡及接管详情 → 补备用版本也失效后的尾页顺序和数量|
|B22（36）|[contracts/inventory.rs:98](../../../native/tests/contracts/inventory.rs#L98)|W|校验缩放操作后能翻页，缩放比例始终不变也可通过 → 断言适高及缩小前后的实际比例|
|B22（19）|[contracts/inventory/operations.rs:171](../../../native/tests/contracts/inventory/operations.rs#L171)|W|停止后仅验证界面空态及旧历史不变，任务仅被隐藏仍可通过 → 重开并核对运行列表及角标|
|B22（24）|[contracts/inventory/ownership.rs:112](../../../native/tests/contracts/inventory/ownership.rs#L112)|W|人工归属拆分验失败和快照不变 → 核业务拒绝原因，并以允许拆分的候选作对照|
|B22（21）|[contracts/inventory/reading.rs:250](../../../native/tests/contracts/inventory/reading.rs#L250)|W|三张卡片只核对前两张同高及宽度比，第三张变形或重叠漏检 → 补第三张比例及布局边界|
|B23（8）|[contracts/inventory/archives.rs:46](../../../native/tests/contracts/inventory/archives.rs#L46)|W|仅扫描根目录四种后缀，子目录或其他格式的额外导出漏检 → 比较操作前后递归文件清单|
|B23（18）|[contracts/inventory/authorization.rs:21](../../../native/tests/contracts/inventory/authorization.rs#L21)|N|各站验证一种错误凭据及正确绑定，其他错误类型误放行仍可能漏检 → 补跨类型拒绝矩阵|
|B23（42）|[contracts/inventory/browsing.rs:129](../../../native/tests/contracts/inventory/browsing.rs#L129)|N|覆盖宽度不足及双轴等值边界，缺少仅高度不足 → 增加 1700×769 排除及修复回归|
|B23（46）|[contracts/inventory/controls.rs:32](../../../native/tests/contracts/inventory/controls.rs#L32)|N|文案缺失及翻页正常能证明入口限制 → 若关联静默检查禁令，另核无对外请求|
|B23（21）|[contracts/inventory/original_files.rs:35](../../../native/tests/contracts/inventory/original_files.rs#L35)|V|四次旋转后校验原件字节和文件数，旋转无效也可通过 → 逐次验证方向变化及最终复原|
|B24（24）|[contracts/inventory/adjudication.rs:40](../../../native/tests/contracts/inventory/adjudication.rs#L40)|W|blocked 宏校验失败及待审不变，参数解析失败也可通过 → 分别断言业务拒绝原因|
|B24（20）|[contracts/inventory/artist_scope.rs:82](../../../native/tests/contracts/inventory/artist_scope.rs#L82)|W|逐次确认目标账号消失，仅最终核对画师计数 → 首次处理后断言另一账号及该画师仍待审|
|B24（8）|[contracts/inventory/login_switch.rs:30](../../../native/tests/contracts/inventory/login_switch.rs#L30)|N|已拒绝成功消费过的旧票据，未覆盖身份验证失败票据重放 → 重用 wrong 并断言拒绝及凭据不变|
|B24（30）|[contracts/inventory/preferences.rs:19](../../../native/tests/contracts/inventory/preferences.rs#L19)|V|EA-502-02 只核入口和保留份数 → 若用于证明合并前快照，须实际合并并回读快照中的旧值|
|B24（25）|[contracts/inventory/task_history.rs:94](../../../native/tests/contracts/inventory/task_history.rs#L94)|N|最新事件时间、任务编号、插入顺序一致，错误排序也可通过 → 反序插入并让较小编号拥有最新事件|
|B24（18）|[contracts/inventory/toolbar.rs:60](../../../native/tests/contracts/inventory/toolbar.rs#L60)|W|导航后检查下载空态和诊断，无首次点击目标到达断言 → 每次返回前验证对应面板地标|
|B24（19）|[reverse_search/handoff.rs:60](../../../native/tests/reverse_search/handoff.rs#L60)|W|宏已验请求、分组和跳转，no_bulk_import 未直接验库 → 比对扫描及打开前后画师、账号集合|
|B25（20）|[contracts/catalog/observation.rs:137](../../../native/tests/contracts/catalog/observation.rs#L137)|N|已验无原图探测及下载任务，样本均有可识别文件后缀 → 补无后缀且缺格式字段的 URL|
|B25（22）|[contracts/inventory/inspection.rs:80](../../../native/tests/contracts/inventory/inspection.rs#L80)|N|往返滚动后核状态 → 若要证明滚动中保持状态，构造溢出并核中间位移及目标|
|B25（72）|[contracts/inventory/separation.rs:72](../../../native/tests/contracts/inventory/separation.rs#L72)|W|失败分支仅检查运行列表首项尝试次数，额外任务可漏检 → 断言唯一任务及作品、页码和状态|
|B26（31）|[contracts/inventory/directory.rs:25](../../../native/tests/contracts/inventory/directory.rs#L25)|W|查询宏只排除指定错误画师，其他非目标混入仍可能通过 → 核对筛选结果完整集合或精确数量|
|B26\*（40）|[contracts/inventory/incident.rs:128](../../../native/tests/contracts/inventory/incident.rs#L128)|W|bounded_history 仅生成四轮重试并核对完整历史，未触及容量边界 → 构造超限记录验证保留范围|
|B26（31）|[contracts/inventory/targeting.rs:43](../../../native/tests/contracts/inventory/targeting.rs#L43)|V|refresh 分支仅等待两次并检查来源汇总，详情自动收起仍可能通过 → 切换前复核任务标题及状态|
|B27（33）|[contracts/catalog/endpoints.rs:183](../../../native/tests/contracts/catalog/endpoints.rs#L183)|W|宏分别验八端口模拟时钟和单路真实失败，未串联两者 → 补真实多路失败后的独立状态|
|B27\*（34）|[contracts/catalog/participants.rs:140](../../../native/tests/contracts/catalog/participants.rs#L140)|W|逐账号统计请求使用子串包含，错误 UID 后缀仍可命中 → 解析查询参数并精确比较|
|B27（18）|[contracts/catalog/pid_receipts.rs:98](../../../native/tests/contracts/catalog/pid_receipts.rs#L98)|W|跨批次核验旧任务回执和轮次，未验旧任务状态 → 补旧任务终态及再次执行无请求|
|B27（27）|[contracts/catalog/snapshots.rs:18](../../../native/tests/contracts/catalog/snapshots.rs#L18)|W|changed_tag 宏提供更新标签，断言集中于轮次及请求 → 回读对应作品标签确认更新生效|
|B28\*（30）|[contracts/attribution.rs:151](../../../native/tests/contracts/attribution.rs#L151)|W|宏覆盖多归属及冲突，下载只验返回路径和目标内容 → 枚举新增文件排除额外副本|
|B28\*（14）|[contracts/binding_scope.rs:167](../../../native/tests/contracts/binding_scope.rs#L167)|V|拒绝后仅比较提醒前后相等，初始为空也通过 → 先确认 P 提醒存在，再验拒绝后仍在|
|B28\*（36）|[contracts/catalog/admissions.rs:12](../../../native/tests/contracts/catalog/admissions.rs#L12)|V|records 内连接来源，额外孤立候选可能被过滤 → 独立核候选总数与来源关联完整性|
|B28（22）|[contracts/fault_history.rs:124](../../../native/tests/contracts/fault_history.rs#L124)|W|宏覆盖多站及处理顺序，剩余同伴仅验UID和计数 → 补账号ID、画师ID及完整条目集合|
|B29（28）|[contracts/library_copy.rs:175](../../../native/tests/contracts/library_copy.rs#L175)|V|草稿源路径 source 未准备有效实例，误执行失败也可通过 → 使用有效源并核输出不存在|
|B29（23）|[contracts/preview_lifetime.rs:21](../../../native/tests/contracts/preview_lifetime.rs#L21)|W|两页响应使用相同字节，虽验请求序列仍可能串图 → 返回不同尺寸并核往返解码结果|
|B29（24）|[contracts/source_integrity.rs:256](../../../native/tests/contracts/source_integrity.rs#L256)|W|已验本地图及封面字节不变、运行队列为空 → 补核下载历史，排除瞬时创建任务|
|B29（24）|[contracts/task_history.rs:45](../../../native/tests/contracts/task_history.rs#L45)|W|已验恢复后首项为任务 10，任务 20 残留在后续项仍可通过 → 核对全部活动任务|
|B29（28）|[portability/mod.rs:189](../../../native/tests/portability/mod.rs#L189)|N|已验过期计划拒绝、原名称保留及账号未导入 → 补仅目标关联关系改变时的计划失效|
|B29\*（112）|[reconciliation/mod.rs:154](../../../native/tests/reconciliation/mod.rs#L154)|N|已验伴随文件冲突回滚及即时历史路径 → 重启并同步后复核路径、归属和文件完整性|
|B30（32）|[contracts/artist_boundaries.rs:60](../../../native/tests/contracts/artist_boundaries.rs#L60)|V|直接向上滚动后验工具栏可见 → 先证明列表离开顶部，再核回顶与工具栏状态|
|B30（47）|[contracts/inventory/surface_boundaries.rs:30](../../../native/tests/contracts/inventory/surface_boundaries.rs#L30)|W|紧凑布局点击主题、全屏和设置，仅核对主题与设置 → 补 560 宽度下全屏切换结果|
|B30（38）|[contracts/issue_boundaries.rs:56](../../../native/tests/contracts/issue_boundaries.rs#L56)|N|已有两个 idle 和勾选、待审快照校验 → 补点击后连续两个 idle，覆盖从最后操作重新计时的情况|
|B30\*（19）|[contracts/priority_boundaries.rs:69](../../../native/tests/contracts/priority_boundaries.rs#L69)|W|水位仅核总数和最大时间，写错画师或来源可漏 → 核画师、来源及时间完整记录|
|B31\*（22）|[contracts/catalog/batch_evidence.rs:74](../../../native/tests/contracts/catalog/batch_evidence.rs#L74)|W|宏传入长整数并核验存储，界面只验任务摘要及禁语 → 补窄屏实际数值与单位显示断言|
|B31（12）|[contracts/catalog/checkpoints.rs:96](../../../native/tests/contracts/catalog/checkpoints.rs#L96)|W|七次请求仅比较重试及尾页路径相等，固定错误页也可能通过 → 按站核对每次实际页码|
|B31\*（19）|[contracts/catalog/ownership.rs:103](../../../native/tests/contracts/catalog/ownership.rs#L103)|W|宏核对参与者、回执及第三站请求，前两次未验目标 UID → 逐次核对实际账户路径|
|B31\*（18）|[contracts/inventory/dashboard.rs:47](../../../native/tests/contracts/inventory/dashboard.rs#L47)|W|已核两次返回的偏移、上传量及首图，等量错图仍可漏 → 比较返回前后可见卡 ID 和封面内容|
|B31\*（31）|[contracts/inventory/selected_task.rs:71](../../../native/tests/contracts/inventory/selected_task.rs#L71)|V|EA-278-04 用乱码检查标题消失 → 关闭后排除真实 #82 标题，核关闭地标，再打开核同一任务|

### 清单内其他测试与辅助文件

|首次清单（关联行）|文件与行号|主项|已有判据、漏检情形及建议|
|---|---|---|---|
|B1（0）|[authorization.rs:38](../../../native/tests/authorization.rs#L38)|N|已拒绝跨会话、重放和过期，但交叉样本同时改变 UID 与端口 → 分别单独改变两者|
|B1（0）|[combined.rs:33](../../../native/tests/combined.rs#L33)|W|手工账号仅验 UID 和来源计数，误迁至另一画师仍可通过 → 锁定原 artist_id 和平台|
|B1\*（0）|[contracts/mod.rs:139](../../../native/tests/contracts/mod.rs#L139)|H|公共 frame 仅对子串匹配末帧，数字前缀可能误命中 → 按完整字段边界比较|
|B1（0）|[crawl_catalog.rs:241](../../../native/tests/crawl_catalog.rs#L241)|V|首轮验七任务，完成轮直接遍历，空数组可跳过全部完成态断言 → 先验七站任务集合|
|B1（0）|[crawl.rs:133](../../../native/tests/crawl.rs#L133)|V|两处完成态 all 未锁定返回集合 → 133、176 行各验两任务身份及状态。399 行按站点、PID 和归属比全量|
|B1（0）|[desktop_fixture/mod.rs:3](../../../native/tests/desktop_fixture/mod.rs#L3)|H|CLI 执行、成功断言及临时数据库初始化辅助，无独立业务用例|
|B1（0）|[desktop.rs:98](../../../native/tests/desktop.rs#L98)|W|重启恢复仅验17行，重复站点或错误结果仍可通过 → 比对逐站身份及恢复状态|
|B1（0）|[gallery.rs:361](../../../native/tests/gallery.rs#L361)|N|已验失效账号停用和面板返回，但仅一个账号 → 增加正常邻居，验证精准导航且邻居未变|
|B1（0）|[gate.rs:14](../../../native/tests/gate.rs#L14)|W|已测无标记及合法 view，未实际构造未知持有者 → 增加未登记的 @state-holder 负例|
|B1（0）|[latency.rs:180](../../../native/tests/latency.rs#L180)|W|采样数及任务完成有断言，P95 与最大值仅打印 → 核负载与操作重叠，按已批准预算独立判性能|
|B1（0）|[login.rs:30](../../../native/tests/login.rs#L30)|W|多数站点以同源 SITES 作预期，仅额外验 HTTPS 和非空原因 → 独立核对授权域名及限制原因|
|B1（0）|[loopback/mod.rs:8](../../../native/tests/loopback/mod.rs#L8)|H|高端口回环监听辅助，处理端口占用并持有监听器，无独立业务断言|
|B1（0）|[matrix.rs:257](../../../native/tests/matrix.rs#L257)|W|非法游标拒绝后只验还有记录，删掉部分异常行仍可通过 → 比对拒绝前后完整游标集合|
|B1\*（0）|[pairs_pixels.rs:37](../../../native/tests/pairs_pixels.rs#L37)|W|pHash 有固定预期，dHash 只验数组长度 → 核对四项独立预期值及方向顺序|
|B1\*（0）|[pairs_round.rs:353](../../../native/tests/pairs_round.rs#L353)|W|跨站折叠和同站链只验重排标志及强重复数量 → 核对具体配对与最终可见作品集合|
|B1（0）|[parity.rs:3](../../../native/tests/parity.rs#L3)|H|集成测试模块入口，仅挂载 contracts 和公共辅助模块，无独立断言|
|B1（0）|[projection.rs:37](../../../native/tests/projection.rs#L37)|W|重启选择用例只验首页容量，未发布作品替换中间已发布作品仍可通过 → 核对完整可见 ID 集合|
|B1（0）|[review_misc.rs:327](../../../native/tests/review_misc.rs#L327)|W|中断恢复已验零重发及回执路径，目标文件丢失或损坏仍可漏过 → 比对恢复后目标原始字节|
|B1（0）|[review.rs:228](../../../native/tests/review.rs#L228)|W|审计失败只验参与者表为空，归属表提前写入可能漏过 → 成功重试前核对归属及待审状态|
|B1（0）|[scale.rs:65](../../../native/tests/scale.rs#L65)|W|千万对投影只累计置位总数，错位可相互抵消 → 逐行核对对角线、有效位及尾部填充|
|B1（0）|[storage_full.rs:297](../../../native/tests/storage_full.rs#L297)|W|恢复实例浏览只验命令成功及封面字节 → 核对实际绘制、详情作品及前后翻页输出|
|B1（0）|[storage_package.rs:374](../../../native/tests/storage_package.rs#L374)|W|四类非法包连续修改同一源库且仅验失败退出 → 分离夹具，各验对应拒绝原因及目标无变更|
|B5（0）|[contracts/transport.rs:49](../../../native/tests/contracts/transport.rs#L49)|H|回环辅助已验 GET、Cookie 和 Authorization → 可补拒绝 Proxy-Authorization 泄漏|
|B28（0）|[contracts/platform_boundaries.rs:102](../../../native/tests/contracts/platform_boundaries.rs#L102)|N|逐站单独验证退避边界 → 同一时间线交错两个站点和端口，核长退避的影响范围|
