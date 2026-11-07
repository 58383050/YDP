SECOND_REVIEW_PASS

# R275 Grill 裁决覆盖核对最终二审 r5

审核日期：2026-11-04。审核身份：独立 Codex 只读二审；未参与整改，未创建子代理，未启动其他审核会话。本轮只新增本报告，不修改四个候选、02 原件、规则账、分批计划或既有证据。

判据为 AGENTS.md:105 的 §7.3：逐句对 02 正文核同对象、同行为或同禁止事实，不能只靠 D 编号指针或主题相近。审核范围为当前四个候选全文、18 份 D001—D018 的 99 句、24 个 02 JSON 的全量检索与有关条文、SUP-01—15、承载条到 seq／批／A 项及三个已出对照表的链路。一审 r16/r17 与二审 r4 已按指定事项核读；旧版本没有留存的字节差分不作为本轮通过依据。

## 一、候选身份与前置条件

自行读取文件字节，用 SHA-256 和逐字节 0x0A／0x0D 计数，未以文本行数替代换行字节数。命令为文末独立复算脚本，经 UTF-8 标准输入执行 python -B -。四文件均无 BOM，以下实测与送审表及一审 r17:286—289 完全一致。

| 文件 | 字节 | SHA-256 | LF | CR |
|---|---:|---|---:|---:|
| artifacts/rule-ledger/grill-coverage-r1.md | 98999 | FE94D8CEE5BA96F597BC882E521DD8E3384C914CF6FDD13D88B63F5E114433F4 | 637 | 0 |
| ledger/DECISION_LEDGER.md | 35895 | E68B97A21DD0BF624DDCB3E0F21350C3205A4D0B1A1CD5FC20223DC8390F50BD | 210 | 0 |
| tools/verify-decision-ledger.mjs | 4531 | 720A8ED24657668EC5ADB55F3EA0B59C1782B102EA7BCB323485D0A359441B2D | 97 | 0 |
| AGENTS.md | 8883 | EE78FB48B3B9351EE0F8516B309EC4C3E567A681CFFE1DB713965CA9CFD22F08 | 120 | 0 |

前置实测输出：身份 4/4 与送审值及一审末尾一致。当前一审 r17 首行为 FIRST_REVIEW_PASS，可进入二审。背景轮次仅作校正：落盘一审 r11 是 FAIL，r12 已是 PASS；送审背景把 r12 写成 FAIL，与实际报告首行不同，不影响当前 r17 的前置条件，也不计为候选缺陷。

## 二、A—F 独立实测

A/B/C/D/F 的命令均为文末自写 Python 脚本，从工程根经 UTF-8 标准输入执行 python -B -；实测退出码 0，末行为 PASS 独立复算 A/B/C/D/F。E 为另行实际执行的四条 Node 命令，分别抄录真实末行。机械匹配只证明文字、结构与链路；对象与行为判定另读 02 正文，不用校验器输出代替。

### A．份数、句数、逐句与逐 D 判定

自行解析 18 个小节标题及 §3 的判定列，实测：

- D JSON：18 份；effective_requirement：99 句；逐 D 句数为 4,6,5,5,6,6,5,6,6,7,6,5,4,5,5,6,6,6。
- §3：18 节、99 行；判定值只有 P/F；89 P、10 F；逐 D 为 9 PASS、9 FAIL。
- 小节标题与表内计数不符：0；句子编号缺失、重复：0。
- F 集合正好为 D003-4、D004-3、D004-4、D005-6、D006-5、D007-5、D008-5、D010-2、D012-2、D015-2。

| D | P / F | 本轮对 02 正文的核对要点及结论 |
|---|---:|---|
| D001 | 4 / 0 | G207 的本轮联网、全部必需页完整与不同 PID 计数，合并 G145 的统计分离；维持 P。 |
| D002 | 6 / 0 | G193/G197/G200/G204 明定互斥、退出后恢复、同次草稿及原提示；G530 处理真实搜索无匹配；维持 P。 |
| D003 | 4 / 1 | G197 明定重启清空；G193/G200 的作用域不能替重启时的持久数据保护；D003-4 维持 F，SUP-13 独立登记。 |
| D004 | 3 / 2 | G111 的当前范围与真实状态、G15/G29 的 A01 对象及 G30 重建通知可合成 D004-1；取消后台任务与无条件重跑两项未被同对象承载；维持原判定。 |
| D005 | 5 / 1 | G261 承载 20 轮及页码跳转；G340—344 承载倒序、独立最近成果、轮次开合及来源；翻页的后台副作用仍缺，D005-6 维持 F。 |
| D006 | 5 / 1 | G343 的切画师全收起同样覆盖切回原画师；切换引发后台操作的禁止仍缺，D006-5 维持 F。 |
| D007 | 4 / 1 | G343 的同任务切页全收起覆盖往返；不能据此推得不重置后台或不额外请求，D007-5 维持 F。 |
| D008 | 5 / 1 | G261/G294/G299 规定滚动层级；G343 规定收起；后台任务不变未被同对象承载，D008-5 维持 F。 |
| D009 | 6 / 0 | G344 直接写旧轮次 Y/P/D 完整详情直显、真实来源与轮次；低频来源与最近成果局部规则分开；维持 P。 |
| D010 | 6 / 1 | G215/G256 到确证空历史的禁用分组；唯一含空态词的 G314 是失败事件详情，不能移用；D010-2 维持 F。 |
| D011 | 6 / 0 | G356/G357 的点击画师后展开完整来源成果有实质内容；G359 的 D011 指针仅补充；G353 的父级继承未被挪用；维持 P。 |
| D012 | 4 / 1 | G380 规定筛选后 20 位页码分页，但未规定任一有效页直达；D012-2 维持 F；三项原未决边界另列，不混入遗漏。 |
| D013 | 4 / 0 | G217 明定未知标记、不得新增专用统计卡及不得改三 KPI，同时保留既有字段；维持 P。 |
| D014 | 5 / 0 | G290 区分浏览状态与重启，GM058 恢复真实未完任务，G296 保留分栏偏好；维持 P。 |
| D015 | 4 / 1 | G150 保护作品级与画师级异常边界；G494 文件／计数去重、G30 通知合并均不能证明底层作品级待办唯一；D015-2 维持 F。 |
| D016 | 6 / 0 | G199/G203 承载不同新增画师人数、先选后定位、失效目标及取消的边界，与 S04 提示分开；维持 P。 |
| D017 | 6 / 0 | G196/G203 及 GENERAL 通知条承载右侧普通区、生命周期、真实事件及非新待办；G204 与 S04 提示不迁移；维持 P。 |
| D018 | 6 / 0 | G204 实质承载当前可见区域顶部、3 秒、非 F13／非新待办、到期不改业务事实及两类通知分工；维持 P。 |

实测输出为 A 18份/99句/18节/89P/10F/9个P裁决/9个F裁决；标题差0；F集合一致。§0:18 的括注另有一处计数说明错误，列为 SR5-N04，不改变这些实测数字。

### B．引文纪律及归因

方法：JSON 解析后递归拼接 24 个文件的全部字符串值；去除 **、全部空白，将「」『』“”及 ASCII 双引号统一；对 §3 证据格按引号配平提取外层引文（保留嵌套内容），按 … 分段逐段检查子串，再回到单条原件及本行点名的编号核归属。

| 项目 | 实测 |
|---|---:|
| 02 文件 / 字符串值 | 24 / 5679 |
| 归一化语料字符 | 407461 |
| §3 证据格引文 / 省略分段后的非空片段 | 145 / 170 |
| 引文片段不在 02 | 0 |
| 无法在单条原件中找到完整引文各段 | 0 |
| 无法归到本行承载或显式点名规则 | 0 |
| 含内层引号的外层引文 | 3 |

三处嵌套位于候选:110、:165、:204，均按外层整体核对。F 行未把要求句或检索概括冒充 02 引文；要求句片段采用要求句的（…）格式，检索词另行标明。

归因并非一律落在承载格：130 段可归承载格，15 段只能归证据格显式点名规则。其中 13 段为部分承载、相邻条比较或排除说明；另 2 段是正向支持但未列进本行承载格，分别是候选:197 的 G217、:239 的 G196，见 SR5-N01。两者的真实编号、来源与 seq 均能核实，且已在 §2／其他承载行进入全局链路，不是错引 02。

归因抽核与正文判断如下：

| 候选行 | 引文归属 | 对象核对 |
|---|---|---|
| :98 D004-1 | G111／G30 | 当前范围与状态重算、重启后活动通知重建，合成对象经 G15/G29 接通。 |
| :100 D004-3 | G531、G532 | 已选计数提示，不是后台任务取消。 |
| :113 D005-6 | G261／G340 | 旧结果不追溯改写与不得编造历史分别有来源；G277 明确是缓存只读查看。 |
| :123 D006-5 | G291 | 同次运行关闭重开 S04 的恢复范围，非切画师。 |
| :155 D009-5 | G344 | 手动展开真实旧轮次是原件已有前提。 |
| :175 D011-2 | G356／G357；排除 G353 | 完整来源详情与低频来源父级跨画师继承是不同对象。 |
| :186 D012-2 | 对比 G261，承载 G380 | 20 位画师分页与 20 轮历史跳转是不同对象。 |
| :215 D015-2 | G494／G150 | 文件计数去重、名单去重不能替人工审核事项唯一。 |

实测输出：B 24文件/5679字符串/407461归一化字符/145引文/170片段；不符0；点名归因不符0。不符位置为空集；两处正向支持未入本行承载格已如实登记，没有把点名归因通过等同于承载格全部齐全。

### C．10 个 F 的无承载检索复核

按解析后的字符串值逐次计数，不把 ledger 中的复制文本或 JSON 转义序列重复计入。命令见文末脚本的 terms 循环。

| 检索词 | 次数 | 命中对象／判读 |
|---|---:|---|
| 其他持久数据 | 0 | 无。 |
| 其他规则授权的持久数据 | 0 | 无。 |
| 持久数据 | 1 | G107，Pixiv 高清详情 24 小时临时缓存与其他持久数据的边界，非重启清空搜索。 |
| 重复抓取 | 0 | 无。 |
| 网络探测 | 0 | 无。 |
| 不重置后台任务 | 0 | 无。 |
| 重跑 | 0 | 无。 |
| 暂无记录 | 1 | G314，失败／恢复事件下方无依据的详情，非空历史分组标题。 |
| 取消勾选 | 1 | G531，搜索隐藏不等于取消勾选及已选计数；非取消后台相似度任务。 |
| 后台抓取 | 10 | FS033；G89、G114、G123、G125、G164、G231、G462；GM010；PF048。分别为技术日志、ETA、主题、瀑布流页码输入／取消、探活、端口上限、成果 KPI、勾选与范围、旧取消功能清单；均非 S04 更早历史翻页。 |
| 无条件 | 6 | G172、G302、G396、G497、G514、G527；分别为探活、分组继承、返回滚动、身份历史、审核 UI、动效，不是相似度计算重跑。 |
| D004 | 0 | G111 未直接引用 D004；不能仅凭该次数否定有实质内容的合成承载。 |
| 未勾选 | 1 | G269，访谈功能清单的勾选状态，非任务优先级。 |
| 无需再点 | 1 | G353，低频来源父级展开跨画师继承，非画师组内逐来源详情。 |
| 从未勾选／第一优先／第二优先／第三优先／前台队列 | 各 0 | 未提供 D019 的三档与插队事实。 |

零命中不是单独的缺口证明。本轮同时查了实际相邻条及适用对象：

- D003-4：G197 承载重启清空；G193 只及互斥切换、G200/G204 只及清零退出，不能外推为重启数据保护。
- D004-3/4：G111 重算展示，G14/G15 保持后台与通知语义，仍未明定取消勾选不取消既有任务及重核不等于无条件重跑的边界。
- D005-6、D006-5、D007-5、D008-5：G261/G340/G343/G344 各有历史真实性、绑定与视觉开合事实；G277 缓存查看和 G291 关闭重开不能补入切画师／历史翻页的后台禁止。
- D010-2：G215 的禁用空分组不等于明确空历史说明；G314 是另一对象。
- D012-2：G380 的页码分页不含任一有效页直达；G261 与 G118—125 均属别的分页对象。
- D015-2：文件、统计、名单、通知去重与底层作品级审核事项不是同一对象；G174 的账号故障主待办也不能替代。

因此 10 个 F 的判定维持，不增加或撤销 F，也不以 SUP 登记把 F 改成 P。

### D．SUP 账的逐字、结构及断言边界

独立用字符串整串相等比较（不 normalize），10/10 通过：

| SUP | 对应原件句 |
|---|---|
| SUP-01 / SUP-02 | D004-3 / D004-4 |
| SUP-03 / SUP-04 | D010-2 / D012-2 |
| SUP-06 / SUP-07 | D015-2 / D005-6 |
| SUP-12 / SUP-13 | D007-5 / D003-4 |
| SUP-14 / SUP-15 | D006-5 / D008-5 |

15 个编号各一次且有序。SUP-05 恰 3 行，D019-1/2/3 有序，长度为 92/57/99，均 >30；SUP-08…11 各恰 1 行，D020-1…4 有序，长度为 74/43/66/109，均 ≥20。批次分布：B08-02×2、B04-01×10、B03-01×3，与账目表、逐项标题、候选 §9 一致。

抽读全部断言后的结论：

- SUP-04（账:66）已量化任一有效目标 k、任一其他有效起点，一次点击直达；只首／末页直达而中间逐页前进明确失败，未退回仅测末页的旧断言。
- SUP-11（账:119—123）只负责 D020-4 的清零自动退出场景及五类清单；G200/G204 仅有勾选集与人工待办／审核历史的部分承载，未被外推到重启。SUP-13（账:136—141）另有重启前后持久数据与空搜索框断言，两条互不代替。
- SUP-07/12/14/15 分别保留自己的翻页、跨页、切画师、浏览可见性与后台副作用断言，没有用同族说明替代某句的独立验收。
- SUP-06 检查底层作品级待办唯一，不能只靠通知合并。
- SUP-08 使用 G357/G358/G359 的画师组对象；没有借 G341—343 的历史轮次对象代替。
- SUP-09/10 的重启回第 1 页、页码超界钳至最后一页各自有登记；原三个未决项与遗漏分开列示。

D019/D020 无 _intake 原件：账:160—174 已声明来源、效力及只在 ledger 登记，本轮只核其声明、结构、断言与用户提供的后发裁决背景，不声称做了不存在的外部原件逐字核验。10 个原件句的逐字通过与这 5 项后发登记严格区别。

tools/verify-decision-ledger.mjs 全文已读：D1 有序唯一；D2 对上述 10 句做不归一化的整串比较；D3/D3b 的数量、前缀和长度与账 §5 一致；D4 只核 A 项存在、不造白名单；D5 检查不入 1120；D0 核三个输入存在。未见以结构校验冒充 02 实质承载的实现。

实测输出：D 15项编号有序唯一；10/10原文逐字相等；SUP-05 3句；SUP-08至11各1句。

### E．四个校验入口

四条命令均实际执行，退出码均为 0；末行逐字如下：

| 命令 | 实际末行 |
|---|---|
| node tools/verify-batch-plan.mjs | PASS V1–V7 |
| node tools/verify-schedule.mjs | PASS SCHEDULE（55 项 / 1120 条） |
| node tools/verify-batch-table.mjs B02 | PASS BATCH-TABLE B02 |
| node tools/verify-decision-ledger.mjs | PASS DECISION-LEDGER（15 项） |

B02 末行之前的统计为：统计：未实现 70 / 不涉及 5。这不是末行。通过的是当前登记与结构核查，不是产品功能、性能或恢复验收。

### F．不入 1120、原件冻结、链路与交集

| 项目 | 实测 |
|---|---|
| SUP- 在 rules.jsonl／BATCH_PLAN.json／BATCH_PLAN.csv／SCHEDULE.md 的命中 | 0 / 0 / 0 / 0 |
| SCHEDULE A 项／其 seq 总数／唯一 seq 总数 | 55 / 1120 / 1120 |
| 02 JSON 的 SHA-256 及字节与 SHA256SUMS.json 一致 | 24 / 24 |
| G_CURRENT_EFFECTIVE_CLEAN.json SHA-256 | 3ACA24F7FCCC50694F05921B86E4103FDACE6B9AECEE3EC3E95D8D429FDF8908 |
| 18 份 D JSON 清单 SHA-256，按候选 §8 构造 | af45390788617634c2cf23ee8df484635d2f4f80ca4ecb0995c1105082b97d45 |
| §2＋§3 承载编号／全部匹配记录 seq | 111 / 112 |
| B00／B01／B02 的 rows 数 | 17 / 10 / 75 |
| 承载 seq 与 B00／B01／B02 rows 的交集 | 0 / 0 / 0 |

111 个承载编号对应 112 条记录，是因为 G-CAND-111 同时有 seq 105、1089；本轮把重复记录也计入，未用只取首个 id 的 111 个 seq 口径漏掉 1089。全部 112 条逐一核：ledger 记录与 02 对应文件、index 原记录一致；BATCH_PLAN.json 归批与 SCHEDULE 的唯一 A 项一致，错位 0。

A 项实测分布为 B03-01×18、B04-01×82、B04-02×1、B05-07×1、B08-01×8、B08-02×2。候选 §5 的六类分布成立；因此 B00/B01/B02 没有可被误判不涉及的承载对象。

§8 的 3 个原件哈希由 24/24 校验覆盖，6 个工作区输入哈希已分别复算，另 1 个 D 清单哈希按声明重建，10/10 相符。SCHEDULE 的核查只读取既有结构化 A 项与 seq 区间，没有恢复 S6/S6b 或增加中文散文解析器。

## 三、一审未采纳的三个非阻断：本轮独立裁定

1. r17-N-01：认可现状，保留为 SR5-N01 的呈现建议，不升级。AGENTS §7.3 要求事实、承载及完整链路可追溯，没有要求逐 D 索引与逐句证明逐条相等。§2 也含 §3 承载格未列、但属于该 D 上下文的规则；不能把两表集合相等自造为验收条件。6 个 D、18 条的单向差异实测存在，§5 已明确使用两节并集，112 条记录链路无遗漏，接受当前候选。建议把 §2 的摘要性质写明，避免被误当完整清单。
2. r17-N-02：判定不影响；认可非阻断，记 SR5-N02。r17 小节与账的上下文能确定其所指是一审 r16 的两项，未改变业务判定；裸编号与 §7 登记簿重名仍可改进。
3. r17-N-03：判定不影响；认可非阻断，记 SR5-N03。§8 实测哈希是当前正确值，§6 新增记录可见；描述未逐字穷尽 r16/r17 新增审核行，不影响其版本身份或规则承载。

## 四、二审 r4 遗留四点：本轮明确结论

### 1．D012-2 的 F 尺度：维持 F，认可现状

G380 原文为「先对现行来源与名称筛选后的真实画师集合做每页20位的页码分页，切换结果页码不得擅自清空筛选」。它限定集合、容量与筛选保留，没有量化任一目标页的直接到达。带当前页数字、只允许上一页／下一页的分页仍能满足这句话，却不能兑现要求句的（允许直接跳到任一存在的画师成果页）。

G261 的「每页20轮并提供页码跳转」实际规定另一对象的跳转能力；这里并非只因两侧词语不一样就判 F，而是 G380 没有相同能力，且不能跨对象借用 G261。D005 的直达判 P、D012 的直达缺口判 F，尺度可区分；SUP-04 已承接完整能力，不会放过中间页不可直达的实现。

### 2．G291 的排他力：范围足以阻止本审核跨场景借用，维持相关 F

G291 明写「本次PG12的时间范围只涉及同一程序运行期间关闭并重新打开S04」，前文解释「此处的“保留”是界面查看状态，不是把后台业务运行状态冻结或对抓取、队列、缓存实施任何操作」，并写「也不能据此额外执行重试、探测、换口、抓取、暂停、下载等动作」。

“据此”由本条上下文恢复限定，不是一项覆盖所有界面浏览动作的全局禁止。原件没有逐字列出禁止引用到切画师／翻页，但审核按同对象条件，不能把此处对象扩大。这个结论不等于原件授权其他场景产生副作用；只是 G291 不能证明那些场景已有相同禁止。因此 D005-6、D006-5、D007-5、D008-5 继续 F，SUP-07/14/12/15 各自保留。

### 3．D004-1 合成承载：有效，认可现状

G111 规定当前勾选范围、可信任务状态及「选择范围/后台进度实时变化立即重算」；GENERAL G15 明定 A01 相似度检索状态为通知栏重要区持续条目，G29 又给出同一 A01 对象；G30 N04-A 明写「后端重启按真实任务、P/D登录状态、数据库及尚未处理待办重建活动通知」。

连接点是同一通知对象，不是把两个不相干主题拼合：G111 提供按何种当前事实得出结论，G30 提供重启后的重建依据，G15/G29 确认两者属于同一通知职责。合成不增加来源中没有的对象、动作或时长，§7.3 也未要求一项要求句只能由单条承载。候选:98 已明标合成及概括，故 D004-1 维持 P。它不因此覆盖 D004-3/4 的后台任务取消与重跑边界。

### 4．FR10-N05 的图片单／复数：判定不影响

账:73、:76 的当前图片／当前进行中的图片是无数量限定的集合表达，没有写只等一张。账:165 保留用户对当时已在抓取的若干图片完成后再暂停的转述；断言侧也以当前进行中的图片为边界。应按插队到达时已经开始抓取的全部在途图片理解：不能中断其中任一张，也不能持续新增低优先级图片以无限推迟暂停，高优先级结束立即接续。

现有原文与断言没有把在途集合收窄为单张，FR10-N05 不升级为阻断；也不新增固定线程数、固定张数或新的等待策略。本轮未获得 D019 外部原件，结论限于上述已声明的裁定文本及断言边界，不冒称外部逐字核验。

## 五、本轮问题登记

阻断：0 项。非阻断：4 项，SR5-N01—SR5-N04。均不要求修改当前候选后才能交付；主控已决定保留前三项送审，本轮不执行任何整改。

### SR5-N01｜承载索引的口径说明及局部承载格完备性

- 位置：artifacts/rule-ledger/grill-coverage-r1.md:37、:43、:46、:49、:50、:52、:55；另 :197、:239。
- 原文摘录：表头为 02 承载条（seq / 批 / A 项）；:52 将 D014 列为均 B04-01，而 :206 的逐句承载还列 GM-058（616 / B04-02）。:197 的承载格为 G211/G212/G214/G219，但证据格另正向引 G217；:239 承载格未列 G196，证据格却引其 F17 左侧更新语句。
- 实测：§3 有而 §2 未列的共 18 条，分属 D005 的 G216/G286/G291、D008 的 G345—354、D011 的 G344、D012 的 G261、D014 的 GM058、D017 的 G402/G404。另上述两处正向引文对应 G217 seq 209、G196 seq 188，均能回到 02；全局并集已包含。
- 判据与级别：§7.3 的链路可核要求已满足；未违反 02 的对象或行为判据，也没有两表必须相等的硬性要求。问题是索引未明示摘要口径、局部承载格未穷尽正向支持，保留非阻断。
- 怎么改：可将 §2 标为摘要索引、完整证明见 §3，并在 :197／:239 承载格补 G217／G196；也可补全两节清单，但不得据此改业务判定。当前链路与交集结论无需改判。

### SR5-N02｜裸 N 编号与本报告登记簿重名

- 位置：artifacts/rule-ledger/grill-coverage-r1.md:457、:458；ledger/DECISION_LEDGER.md:209；对照候选:379、:380。
- 原文摘录：r17 段把两项写作 N-01、N-02，§7 已把同名编号用于 AGENTS 份数和 D010 旧记录。
- 判据与级别：记录应可追溯；当前靠 r17 段及所引 r16 报告仍能分辨，不违反 02 承载判据，不改变任何判定、断言或批次。
- 怎么改：以后整理记录时写 FR16-N01／FR16-N02，避免裸编号撞名。认可一审将其列为非阻断。

### SR5-N03｜§8 变更描述未明列审核记录追加

- 位置：artifacts/rule-ledger/grill-coverage-r1.md:419；实际追加在 ledger/DECISION_LEDGER.md:208、:209。
- 原文摘录：r12—r17 修承载描述、检索计数、§5 与引文归属。
- 判据与级别：记录描述宜对应实际变化；该描述概括整个区间，未穷尽 r16/r17 的 §6 记录追加。当前哈希正确、追加行可见，未违反 02 业务判据，不构成候选身份错误。
- 怎么改：可写成 r12—r15 修承载描述、检索计数、§5 与引文归属；r16/r17 补 §6 审核记录。维持非阻断。

### SR5-N04｜摘要括注误把每个失败 D 都写成一条 F

- 位置：artifacts/rule-ledger/grill-coverage-r1.md:18。
- 原文摘录：FAIL：D003、D004、D005、D006、D007、D008、D010、D012、D015（各 1 句无 02 承载）。
- 违反判据：摘要计数说明应与 §3 明细一致；D004 的 :100、:101 明确是两句 F，其余八个失败 D 各一句。该括注在可核事实上不准确。
- 级别：非阻断。该行主数字 9 PASS / 9 FAIL、下一行 89 PASS / 10 FAIL、完整 F 集合及 D004 的 3/5 标题均正确，没有漏句、错判或未登记缺口；属于括注一处说明错误。
- 怎么改：将括注改为 D004 两句，其余各一句；不动判定列与 SUP 登记。

若后续采纳任何修改，应按 AGENTS §5 判断改动层并核对新候选，不能让本次 PASS 自动覆盖新字节。本轮保持四个候选不变。

## 六、结论及本轮候选哈希

SECOND_REVIEW_PASS。阻断 0 项；非阻断 4 项：SR5-N01、SR5-N02、SR5-N03、SR5-N04。

当前全文判定与原件相符；18/99、89P/10F、9P/9F、引文、10 句缺口及 15 项登记、原件哈希、链路和四个校验入口均有独立实测。候选一致、证据完整，可交付。该结论针对本次 Grill 裁决覆盖核对与补充登记，不表示产品功能、性能或恢复已验收；后发裁决缺少 _intake 原件的既有来源边界已明确披露。

本轮结论对应以下四个 SHA-256：

| 候选 | SHA-256 |
|---|---|
| artifacts/rule-ledger/grill-coverage-r1.md | FE94D8CEE5BA96F597BC882E521DD8E3384C914CF6FDD13D88B63F5E114433F4 |
| ledger/DECISION_LEDGER.md | E68B97A21DD0BF624DDCB3E0F21350C3205A4D0B1A1CD5FC20223DC8390F50BD |
| tools/verify-decision-ledger.mjs | 720A8ED24657668EC5ADB55F3EA0B59C1782B102EA7BCB323485D0A359441B2D |
| AGENTS.md | EE78FB48B3B9351EE0F8516B309EC4C3E567A681CFFE1DB713965CA9CFD22F08 |

## 附：本轮实际执行的独立复算脚本

下列脚本仅读取现有文件，不生成工具文件、不修改候选。工程根执行；PowerShell 向 python -B - 传入 UTF-8 标准输入，先设置控制台和管道编码为 UTF-8。E 的四条 Node 命令另见上表，均已实际执行。


```python
from pathlib import Path
import json,re,hashlib,collections,csv
root=Path('_intake/extracted/R275_D018')
srcdir=root/'02_现行规则原件_已修正'
dird=root/'09_需求补全与用户裁决'
def read(p):return Path(p).read_text(encoding='utf-8-sig')
def walk(v):
 if isinstance(v,str):yield v
 elif isinstance(v,list):
  for x in v:yield from walk(x)
 elif isinstance(v,dict):
  for x in v.values():yield from walk(x)
src={p.name:json.loads(read(p)) for p in sorted(srcdir.glob('*.json'))}
ss=[t for o in src.values() for t in walk(o)]
def norm(s):return re.sub(r'\s+','',s.replace('**','').translate(str.maketrans({q:'"' for q in '「」『』“”"'})))
corpus=norm('\n'.join(ss))
ds={re.search(r'D\d{3}',p.name)[0]:json.loads(read(p)) for p in sorted(dird.glob('R275-GRILL-D*.json'))}
lines=read('artifacts/rule-ledger/grill-coverage-r1.md').splitlines()
rows=[]
for n,l in enumerate(lines,1):
 if re.match(r'^\| D\d{3}-\d+ ',l):
  c=l.split('|')[1:-1]
  rows.append(dict(line=n,id=re.match(r'(D\d{3}-\d+)',c[0].strip())[0],mark=c[1].strip().replace('**',''),carrier=c[2].strip(),evidence=c[3].strip()))
ledger=[json.loads(l) for l in read('ledger/rules.jsonl').splitlines()]
def original(r):
 o=src[r['file']]
 return o[r['index']-1] if isinstance(o,list) else None
byid=collections.defaultdict(list)
for r in ledger:byid[str(r['id'])].append(r)
def quotes(s):
 depth=0;start=0
 for i,c in enumerate(s):
  if c=='「':
   if depth==0:start=i+1
   depth+=1
  elif c=='」':
   depth-=1
   if depth==0:yield s[start:i]
 assert depth==0

def ids_in(s):
 ids=[]
 for m in re.finditer(r'(?<![A-Za-z0-9-])(G-CAND-|GM-|G-N|G)(\d+)(?:[.…—–]+(?:G-CAND-|GM-|G-N|N|G)?(\d+))?',s):
  pre,a,z=m.groups();a=int(a);z=int(z or a)
  if pre=='G-N':
   ids += ['G-N05-N08','G-N09-N12','G-N13-N16','G-N17-N19']
  else:
   for i in range(a,z+1):ids.append(pre+(str(i).zfill(3) if pre=='GM-' else str(i)))
 return set(ids)

expected=[
('artifacts/rule-ledger/grill-coverage-r1.md',98999,'FE94D8CEE5BA96F597BC882E521DD8E3384C914CF6FDD13D88B63F5E114433F4',637),
('ledger/DECISION_LEDGER.md',35895,'E68B97A21DD0BF624DDCB3E0F21350C3205A4D0B1A1CD5FC20223DC8390F50BD',210),
('tools/verify-decision-ledger.mjs',4531,'720A8ED24657668EC5ADB55F3EA0B59C1782B102EA7BCB323485D0A359441B2D',97),
('AGENTS.md',8883,'EE78FB48B3B9351EE0F8516B309EC4C3E567A681CFFE1DB713965CA9CFD22F08',120)]
r17=read('artifacts/rule-ledger/grill-coverage-first-review-r17.md')
for f,n,h,lf in expected:
 b=Path(f).read_bytes()
 assert (len(b),hashlib.sha256(b).hexdigest().upper(),b.count(b'\n'),b.count(b'\r'))==(n,h,lf,0)
 assert not b.startswith(b'\xef\xbb\xbf') and h in r17
print('身份 4/4 与送审值及一审末尾一致')
heads=[]
for l in lines:
 m=re.match(r'^### (D\d{3})（(\d+)/(\d+) P',l)
 if m:heads.append((m[1],int(m[2]),int(m[3])))
for d,p,n in heads:
 rr=[r for r in rows if r['id'].startswith(d+'-')]
 assert len(rr)==n==len(ds[d]['effective_requirement']) and sum(r['mark']=='P' for r in rr)==p
fs=[r['id'] for r in rows if r['mark']=='F']
want=['D003-4','D004-3','D004-4','D005-6','D006-5','D007-5','D008-5','D010-2','D012-2','D015-2']
assert len(ds)==len(heads)==18 and len(rows)==99 and fs==want
assert sum(len(o['effective_requirement']) for o in ds.values())==99
assert all(r['mark'] in ['P','F'] for r in rows)
print('A 18份/99句/18节/89P/10F/9个P裁决/9个F裁决；标题差0；F集合一致')
print('F集合 '+','.join(fs))
qn=sn=0;outside=[]
for r in rows:
 carriers=ids_in(r['carrier']);mention=ids_in(r['evidence'])
 mention|={'G-CAND-'+str(int(n)) for n in re.findall(r'G-(\d+)',r['evidence'])}
 mention|={'G-CAND-'+str(int(n)) for n in re.findall(r'(?<![A-Z-])G(\d+)',r['evidence']) if 'G-CAND-'+str(int(n)) in byid}
 for q in quotes(r['evidence']):
  segs=[norm(s) for s in q.split('…') if norm(s)]
  qn+=1;sn+=len(segs)
  assert all(t in corpus for t in segs),(r['id'],r['line'],q)
  hits={id for id in carriers|mention if any(all(t in norm('\n'.join(walk(original(rr)))) for t in segs) for rr in byid[id] if original(rr) is not None)}
  assert hits,(r['id'],r['line'],q)
  if not hits&carriers:outside.append((r['id'],r['line'],sorted(hits)))
print(f'B 24文件/{len(ss)}字符串/{len(corpus)}归一化字符/{qn}引文/{sn}片段；不符0；点名归因不符0')
print('承载格外显式点名引文 '+json.dumps(outside,ensure_ascii=False))
terms=['其他持久数据','其他规则授权的持久数据','持久数据','重复抓取','网络探测','不重置后台任务','重跑','暂无记录','取消勾选','后台抓取','无条件','D004','未勾选','无需再点','从未勾选','第一优先','第二优先','第三优先','前台队列']
for term in terms:
 hits=[]
 for f,o in src.items():
  for ix,rec in enumerate(o if isinstance(o,list) else [o],1):
   c=sum(t.count(term) for t in walk(rec))
   if c:hits.append((f,ix,rec.get('id','?'),c))
 print('C',term,sum(t.count(term) for t in ss),json.dumps(hits,ensure_ascii=False))
sup=read('ledger/DECISION_LEDGER.md');blocks={};cur=None
for l in sup.splitlines():
 m=re.match(r'^### (SUP-\d{2}) ｜ (.+?) ｜ (B\d{2}-\d{2})',l)
 if m:cur=m[1];assert cur not in blocks;blocks[cur]={'batch':m[3],'text':[]}
 elif l.startswith('### '):cur=None
 if cur and l.startswith('- 原文（逐字）：'):blocks[cur]['text'].append(l[len('- 原文（逐字）：'):])
assert list(blocks)==[f'SUP-{n:02}' for n in range(1,16)]
pairs={'SUP-01':('D004',3),'SUP-02':('D004',4),'SUP-03':('D010',2),'SUP-04':('D012',2),'SUP-06':('D015',2),'SUP-07':('D005',6),'SUP-12':('D007',5),'SUP-13':('D003',4),'SUP-14':('D006',5),'SUP-15':('D008',5)}
for s,(d,i) in pairs.items():assert blocks[s]['text']==[ds[d]['effective_requirement'][i-1]],s
assert len(blocks['SUP-05']['text'])==3
for i,t in enumerate(blocks['SUP-05']['text'],1):assert t.startswith(f'D019-{i} ') and len(t)>30
for i,s in enumerate(['SUP-08','SUP-09','SUP-10','SUP-11'],1):
 assert len(blocks[s]['text'])==1 and blocks[s]['text'][0].startswith(f'D020-{i} ') and len(blocks[s]['text'][0])>=20
print('D 15项编号有序唯一；10/10原文逐字相等；SUP-05 3句；SUP-08至11各1句')
print('D 原文字数',[len(t) for s in ['SUP-05','SUP-08','SUP-09','SUP-10','SUP-11'] for t in blocks[s]['text']])
checks=json.loads(read(root/'SHA256SUMS.json'))
for f in src:
 p=srcdir/f;b=p.read_bytes();e=checks[p.relative_to(root).as_posix()]
 assert hashlib.sha256(b).hexdigest()==e['sha256'] and len(b)==e['bytes'],f
print('F 原件哈希及字节 24/24')
for f in ['ledger/rules.jsonl','ledger/BATCH_PLAN.json','ledger/BATCH_PLAN.csv','ledger/SCHEDULE.md']:
 assert read(f).count('SUP-')==0
 print('F SUP- 命中',f,0)
ids=set().union(*(ids_in(r['carrier']) for r in rows))
sec=''
for l in lines:
 if l.startswith('## '):sec=l
 if sec.startswith('## 2.') and re.match(r'^\| D\d{3} ',l):ids|=ids_in(l.split('|')[3])
seqs={r['seq'] for id in ids for r in byid[id]}
schedule=[]
for l in read('ledger/SCHEDULE.md').splitlines():
 m=re.search(r'^- \[[ x]\] (B\d{2}-\d{2}).*〔seq ([\d,-]+)〕',l)
 if m:
  ns=set()
  for part in m[2].split(','):
   a=[int(t) for t in part.split('-')];ns.update(range(a[0],a[-1]+1))
  schedule.append((m[1],ns))
assert len(schedule)==55 and sum(len(ns) for b,ns in schedule)==len(set().union(*(ns for b,ns in schedule)))==1120
plan={r['seq']:r for r in json.loads(read('ledger/BATCH_PLAN.json'))['assignments']}
for seq in seqs:
 rr=next(r for r in ledger if r['seq']==seq)
 assert original(rr)==rr['record'],seq
 a=[b for b,ns in schedule if seq in ns]
 assert len(a)==1 and a[0].split('-')[0]==plan[seq]['batch']
for b in ['B00','B01','B02']:
 ks=set(map(int,json.loads(read(f'artifacts/{b}/fill.json'))['rows']))
 assert not ks&seqs
 print('F 交集',b,len(ks),len(ks&seqs))
print('F 承载编号',len(ids),'seq',len(seqs),'A项分布',dict(collections.Counter(next(b for b,ns in schedule if seq in ns) for seq in seqs)))
files=sorted(dird.glob('R275-GRILL-D*.json'),key=lambda p:p.name.encode('utf-8'))
mh=hashlib.sha256('\n'.join(p.name+'\t'+hashlib.sha256(p.read_bytes()).hexdigest() for p in files).encode()).hexdigest()
assert mh=='af45390788617634c2cf23ee8df484635d2f4f80ca4ecb0995c1105082b97d45'
print('F 裁决清单',len(files),mh)
print('PASS 独立复算 A/B/C/D/F')

```
