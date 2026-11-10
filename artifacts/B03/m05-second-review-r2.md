B03 M5 代码二审 r2

§0 送审件哈希复算

实际目录为 src/web/artist-panel/；派单中的 src/web/components/artist/ 不存在。本轮按报告清单及实际路径审核。

使用 hashlib 对原始字节逐个计算完整 SHA-256，按报告顺序拼接“相对路径 + 空格 + 完整小写 hex + LF”，再计算聚合值。

25/25 文件哈希、字节数均与整改 r2 §0 一致。以下显示哈希前 16 位及字节数：

src/web/shell/tokens.json                      b39c0e358e42402b  1597
src/web/shell/store.js                         9f20bce9f52c6279  4153
src/web/shell/routes.js                        3c893aeec4529fad  1575
src/web/App.vue                                a3d38e80851f7018  3542
src/web/main.js                                526fcdcb2d46bff0  2324
src/web/artist-panel/SourceButtons.vue          50db851b787f2304  12431
src/web/artist-panel/RowStatus.vue              f546412a3600cfc9  3614
src/web/artist-panel/ArtistRow.vue              8ade71d6de8d3eef  7302
src/web/artist-panel/PanelHeader.vue            6690ea1e7c974506  5759
src/web/artist-panel/ArtistPanel.vue            2b02d8318474cfac  26590
src/web/artist-panel/FastScroll.vue             ccbc508a553a05bf  6781
src/web/artist-panel/EmptyState.vue             c8aec42ceff50abd  3142
src/web/artist-panel/SearchCandidates.vue       984c50c08b059255  5876
src/web/artist-panel/ExceptionFilterBar.vue     3a5c6f731d0c1ed4  1429
src/web/artist-panel/OtherSourcesPopover.vue    161f5fa24d270cbf  5500
src/web/artist-panel/SourceManagerModal.vue     9ce4bf02e5048adb  11819
tests/e2e/fixtures/m5-env.js                    6dd36ff21fccb367  3997
tests/e2e/artist-panel/panel-shell.spec.js       214d8e3cd49d55b2  15179
tests/e2e/artist-panel/row-state.spec.js         11670e2aada8ecf8  14226
tests/e2e/artist-panel/fast-scroll.spec.js       d21a47d1815c28d5  10407
tests/e2e/artist-panel/exception-filter.spec.js  2f6c9347fd32f18b  12750
tests/e2e/artist-panel/other-sources.spec.js     3bd64ef176e07c8d  16490
tests/e2e/artist-panel/source-manager.spec.js   8af6d83ac193b574  13259
tests/unit/platform/m7-negatives.test.js        2681d39984405a41  7916
tests/integration/identity/schema-negative.test.js de53b10bec71ae1c 7248

四个变动文件完整 SHA-256：

ArtistPanel.vue：
2b02d8318474cfacd56949714fc387266b6d4fd5d5d7400cff0a697c3b1f471a

FastScroll.vue：
ccbc508a553a05bfc558ebe5177e1b096b38dac8a955da7a5bd79f15202a6165

fast-scroll.spec.js：
d21a47d1815c28d5543255c7b5fe4e529a08c54088bd9e37a8b8559047f56f33

other-sources.spec.js：
3bd64ef176e07c8dc33e1f610becdf6b5cb2a4055dbf6eb5abfabc6cd6c630b7

对照 r1 冻结表，恰有上述四文件变化，其余 21 文件一致。

首轮及审查结束复算均得到：
c0974bf4eaf2224530b44d0b479e202c795c6e45bc43fc52616b621f484a737a

与整改报告、施工报告及一审 r3 所载 MANIFEST 一致，审查期间未漂移。

冻结原件为 469175 B，SHA-256：
c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc
与前轮一致。


§1 N-1…N-5 独立闭合判定

N-1：闭合。

ArtistPanel.vue:257—259 的 popoverRow 仅从 entries 按 type、artistId 查找，不再回查完整 artists。entries 已承载过滤及排序结果。

:292—298 的 watcher：
行消失或来源清空时调用 closePopover；
行仍存在时在 nextTick 调用 reanchor。

:527—529 的 closePopover 同时清空 panelPopover 和 popoverTrigger；:538—552 的 reanchor 对入口失联、移出列表视口继续调用同一关闭函数。

独立运行实际组件脚本及 Vue 响应式运行时，使用受控几何替身验证：

过滤后仍有另一行、原画师被排除：
popoverRow=null、panelPopover=null、popoverTrigger=null。

排序后原画师仍可见：
panelPopover 保留，anchor.top 从 10 更新为 40。

排序后入口移出视口：
panelPopover、popoverTrigger 均清空。

新增 e2e 的隔离有效：
other-sources.spec.js:234 用纯键盘提交，断言原行及浮层消失，同时要求 mousedown=0、scroll=0，排除了前轮指出的两条旁路。
:270 的排序用例断言入口确实移动、浮层仍保留且贴合新入口；随后断言入口移出视口及浮层关闭，没有把“条件变化即关闭”冒充正确行为。

N-2：闭合。

FastScroll.vue:104—114 注册 pointermove、pointerup、pointercancel、blur。
:124—130 的 onDragEnd 统一结束拖动并注销四类监听。
:140—142 的 beforeDestroy 调用同一函数，没有复制注销实现。

独立内存运行实际组件方法，逐项验证：
pointerup：dragging=false，tooltip 为空，四类监听均为 0。
pointercancel：同上。
blur：同上。
拖动中销毁 Vue 实例：四类监听均为 0。

fast-scroll.spec.js:146—195 包含取消后浮窗消失、监听归零、继续移动不再改变 scrollTop，以及 Esc 销毁后监听归零的断言，覆盖了原缺陷。

N-3：闭合。

FastScroll 的 data 只剩 dragging、pointer。
检索 this.hover、hover: 无命中；--fs-thumb-hover-* 仍由 CSS :hover 消费。

onDragMove 在 span<=0 返回后直接计算，原不可达三元已删除。

onTrackDown 保留的 span===0 可达：列表可视高度小于滑块最小高度时，thumbHeight 可等于 trackHeight，保留该分支有实际输入依据。

N-4：闭合。

FastScroll.vue:36：
const MOTION_MS = tokens.layout.motionMs;

:80 输出 --fs-motion；:163 三段 transition 均消费该变量并使用 ease-out。tokens.layout.motionMs 实值为 150，token 文件与前轮字节一致。

src、tests、tools 的相关代码文件检索 0.1s 为 0 命中。历史报告中描述旧问题的文字不属于可执行残留。

fast-scroll.spec.js:55—56 读取计算样式 transitionDuration，要求各项为 0.15s；源码三段均已使用同一变量。

独立读取 02 原件，G-CAND-527 明确规定头部过渡采用 150ms Ease-out，G-CAND-422 明确规定未来新增过渡默认 duration=150ms、easing=ease-out。

N-5：闭合。

独立对照 tokens.json、冻结原件及 02 原件：

motionMs=150 已改为锁定值，撤销了“未锁定、不作判据”的错误说明。

maxHeightMarginPx=16 已改为工程选择；§3.B 给出安全边距理由、8/24 替代值及单键替换落点。G-CAND-488 原文确实没有规定 16。

#FF80AB 的精确出处为原件 1363 行；#BA68C8 的精确配置出处为 1362 行，报告已更正。

panelWidthPx=500 改引 G-CAND-126；状态边框 2px 改引对应账号规则，未继续误称为冻结样式的同一用途。

appBarHeightPx=48 与原件 64px 的差异已明列为缺口，字号已列为工程选择并补理由、替代方案。此处确认的是出处和分类纠正，没有把缺口登记解释为完成视觉整改。


§2 增量与机检复核

本轮四文件的实际改法均落回原职责：

ArtistPanel 直接使用 entries 表示当前合法结果，没有新增镜像集合或后置补判层。
FastScroll 共用 onDragEnd，没有增加第二套拖动状态或清理实现。
motionMs 仍为单一 token；新增 CSS 变量只是传值。
hover 状态及不可达分支被删除，未发现新增无读者键、公开导出、端点或出网调用。

独立实跑：

node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B03
PASS BATCH-TABLE B03
统计：61 已实现 / 23 待依赖 / 112 未实现

node tools/verify-readers.mjs
PASS ZERO-READER keys=542

本轮另完成上述 Vue 内存运行验证，没有写入文件。

未重新运行 build、Playwright 或全量 npm test。现有浏览器测试会写 test-results 和截图，不符合本轮只读边界。40 passed、543 pass / 0 fail / 1 skipped 属送审运行证据，本报告不将其表述为本轮独立复跑结果。


§3 阻断清单

无。N-1…N-5 均闭合，未发现需编号 N-6 的新增阻断。


§4 观察项

O-1：toggleOther:520 的既有关闭臂、beforeDestroy:344 仍直接调用 setPanelPopover(null)。因此“所有关闭路径均只经过 closePopover”并不精确；本轮修正的 watcher、外点和重定位路径已统一，没有新增第二实现。toggle 关闭留下的触发器会在下次打开时覆写，本轮未发现功能影响。

O-2：监听计数用例依赖 Vue 绑定方法名称的“bound on”前缀，存在测试与实现命名耦合。当前回调能被计数，且用例同时检查浮窗及滚动停止，不能据此判为空转。

O-3：48px 顶栏与原件 64px、深色主题整体取值等既有缺口仍然存在。N-5 通过只确认报告不再误引来源，不代表这些视觉缺口已修复。

O-4：本轮实查 m05-second-review-r1.md 仍不存在于工作区；前轮结论由本会话原文延续，未代写该文件。

O-5：本结论限于 M5 代码及本轮整改复审。勾选表未完成，不能据此宣布 B03 整批验收通过或收口。


§5 五项表态

1. 功能完整：本轮 N-1…N-5 整改范围成立。浮层结果变化及拖动结束路径已补齐，新增断言能隔离原错误路径；批次勾选表收口仍未完成。
2. 模块化：成立。结果合法性留在 ArtistPanel，拖动生命周期留在 FastScroll，领域层未引入 UI 依赖。
3. 禁止补丁套补丁：成立。修改落回既有组件，未新增补丁文件、覆写链或长期旁路。
4. 禁止给不存在的东西加判定、校验：成立。无读者 hover 和不可达三元已删除；新增事件清理均有真实触发源。
5. 必须留下良好的修改空间：成立。结果集、拖动结束函数和过渡时长各有明确权威来源，未增加需手工同步的第二份事实。

FINAL: PASS / 0