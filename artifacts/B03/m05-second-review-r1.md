§0 送审件哈希复算（25 文件 + MANIFEST）

结论：候选字节一致，但不能维持一审 r2 的 PASS / 0；本次发现 5 项阻断。

用 Python hashlib 对文件原始字节计算完整 SHA-256，再按报告顺序拼接“相对路径 + 空格 + 完整小写 hex + LF”，计算聚合值。25/25 文件的哈希前缀、字节数均与施工报告 §0、整改报告 §0.2 一致。

以下列 SHA-256 前 16 位及字节数：

src/web/shell/tokens.json                      b39c0e358e42402b  1597
src/web/shell/store.js                         9f20bce9f52c6279  4153
src/web/shell/routes.js                        3c893aeec4529fad  1575
src/web/App.vue                                a3d38e80851f7018  3542
src/web/main.js                                526fcdcb2d46bff0  2324
src/web/artist-panel/SourceButtons.vue          50db851b787f2304  12431
src/web/artist-panel/RowStatus.vue              f546412a3600cfc9  3614
src/web/artist-panel/ArtistRow.vue              8ade71d6de8d3eef  7302
src/web/artist-panel/PanelHeader.vue            6690ea1e7c974506  5759
src/web/artist-panel/ArtistPanel.vue            bb7f58c78d61c38f  26198
src/web/artist-panel/FastScroll.vue             ca255a509b4457d7  6112
src/web/artist-panel/EmptyState.vue             c8aec42ceff50abd  3142
src/web/artist-panel/SearchCandidates.vue       984c50c08b059255  5876
src/web/artist-panel/ExceptionFilterBar.vue     3a5c6f731d0c1ed4  1429
src/web/artist-panel/OtherSourcesPopover.vue    161f5fa24d270cbf  5500
src/web/artist-panel/SourceManagerModal.vue     9ce4bf02e5048adb  11819
tests/e2e/fixtures/m5-env.js                    6dd36ff21fccb367  3997
tests/e2e/artist-panel/panel-shell.spec.js      214d8e3cd49d55b2  15179
tests/e2e/artist-panel/row-state.spec.js        11670e2aada8ecf8  14226
tests/e2e/artist-panel/fast-scroll.spec.js      47c2f199887265ba  6961
tests/e2e/artist-panel/exception-filter.spec.js 2f6c9347fd32f18b  12750
tests/e2e/artist-panel/other-sources.spec.js    739d7a862f39bb59  12020
tests/e2e/artist-panel/source-manager.spec.js  8af6d83ac193b574  13259
tests/unit/platform/m7-negatives.test.js       2681d39984405a41  7916
tests/integration/identity/schema-negative.test.js de53b10bec71ae1c 7248

MANIFEST(actual)：
423096829fe0bab5299521a316b86e0bca9430de02c0f61f27ac65a348ab837e

与报告一致；审查结束再次复算，未漂移。

冻结原件：469175 B，SHA-256：
c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc
与报告一致，git diff 未显示冻结原件变更。


§1 六项整改断裂点复判（B-1…B-6）

B-1：当前重冻闭合。
25 文件及 MANIFEST 可复算。旧 row-state 字节不可还原的问题保留为历史证据限制，当前哈希不能证明历史编辑的具体性质。

B-2：落点行号修正基本闭合。
抽查 12 行均找到相应代码；但 seq 501 的“承载代码存在”不等于行为成立，详见阻断 N-1。

B-3：[选择] 登记闭合。
施工报告 §3.B 已对 #3A2320、#22314A 给出选择口径、理由、替代方案和替换键路径；未将其伪称为原件精确色值。accountButtons 深色两格也已列入同类说明。

B-4：未完全闭合。
报告仍把已锁定的 150ms 写成“原件未锁定过渡秒数”，并把自行选定的 16px 安全边距写成“取值即 seq 原文给出的量”。详见 N-5。

B-5：闭合。
PanelHeader.vue:100—103 的实际顺序为：
submit() {
  if (this.composing) return;
  this.$emit('submit', this.term);
}
守卫确实在提交前；模板组合事件有对应维护，用例覆盖组合中不提交及结束后提交。

B-6：闭合。
全 src/web 只有 RowStatus.vue:38 定义 ERROR_STATES；ArtistRow.vue:71 导入并在 :105 消费，RowStatus.vue:55 消费，无第二份定义。


§2 六项独立复核（命令与输出摘要）

1. 视觉基线

独立读取冻结原件第 63、64、66 行及原件主题配置，并核对 02/G_CURRENT_EFFECTIVE_CLEAN.json。

逐色值结果：

#1a73e8：
原件 66 行含“color:#1a73e8!important”，1358 行为 primary。

#c2e7ff：
原件 66 行含“background-color:#c2e7ff!important;border-color:#c2e7ff!important”，1359 行为 accent。

#FFFFFF：
原件 66 行含“.theme--light .v-app-bar{background-color:#fff!important}”及浅色图片容器 #fff，属于等价展开。

#e9eef6：
原件 66 行：
“.theme--light.v-list,.theme--light.v-navigation-drawer{background:#e9eef6!important}”。

#000000de：
原件 66 行：
“.theme--light .v-app-bar .v-icon,.theme--light .v-app-bar .v-btn--icon{color:#000000de!important}”。

#dadada：
原件 66 行含“border-left:1px solid #dadada”。

#BA68C8：
原件 1362 行 dark.primary；66 行还存在带透明度后缀的 #ba68c833、#ba68c8b3，不应把后者当成完全相同的色值。

#FF80AB：
原件 1363 行 dark.accent；第 66 行没有该精确色值。报告同时标“66、1363”不够准确。

#212121：
原件 66 行图片容器“background-color:#212121”；它不是原件深色页面背景 #121212。报告已登记此区别。

#252525：
G-CAND-127、G-CAND-129 原文明确规定深色侧栏背景。

#363636：
原件 66 行滚动条含“border:solid 3px #363636”。

#FCE8E6、#E8F0FE：
G-CAND-127 原文给出浅色异常红、扫描蓝参考。

#D0D9E6、#A6B7CD、#434B55、#697583：
G-CAND-129 原文逐值规定浅色常态/悬停、深色常态/悬停滑块颜色。

#A54438、#66509B：
G-CAND-183、184、185、187 等账号状态规则给出。

#3A2320、#22314A、#2A2438：
冻结样式块无精确出处；已在 §3.B 按选择登记。其中 #3A2320 同时用于行异常暗底及账号故障暗底。

dark.text 的 #FFFFFF：
报告依据是原件采用的 Vuetify 深色文字行为，不能据此声称原件样式块存在相应覆写。

全 src/web 大小写不敏感检索 #1976D2：0 命中。
不能扩大为“所有旧默认值全域 0 命中”：#1E1E1E 仍见于 platform 和 review 组件；未将 B02 并行域残留归罪于 M5。

新增动画另发现 100ms，见 N-4。

2. 行为真实性

命令：
rg -n ERROR_STATES src/web
rg -n composing src/web/artist-panel/PanelHeader.vue

结果：
ERROR_STATES 四处引用，其中仅一处定义。
IME 提交守卫位置正确，panel-shell.spec.js:156—174 有正反阶段断言。

但完整复核发现浮层成员条件及快滑取消生命周期缺口，见 N-1、N-2。

3. e2e 断言强度

六个 spec 共 37 个 test：10 / 8 / 4 / 5 / 5 / 5。

抽查断言原文如下，覆盖六个文件：

panel-shell.spec.js:46：
expect(box.width).toBe(PANEL_W);

panel-shell.spec.js:53：
expect(style.position).toBe('fixed');

panel-shell.spec.js:54：
expect(before.app).toEqual(await appWidth());

panel-shell.spec.js:169：
expect(await rows.count()).toBe(total);

panel-shell.spec.js:174：
await expect(page.getByTestId('empty-state')).toHaveAttribute('data-kind', 'no-match');

row-state.spec.js:75：
expect(await bg(seeds.scan)).toBe(SCANNING_BG);

row-state.spec.js:96：
expect(intersects(boxes.status, boxes.name)).toBe(false);

row-state.spec.js:155：
await expect(dated).toHaveText('26.11.09');

fast-scroll.spec.js:55：
expect(geom.thumbHeight).toBeCloseTo(Math.max(MIN_THUMB_H, ratio), 0);

fast-scroll.spec.js:59：
await expect.poll(() => thumb.evaluate((el) => el.getBoundingClientRect().width)).toBe(HOVER_W);

fast-scroll.spec.js:116：
expect(state.top).toBeGreaterThan(state.max * 0.6);

exception-filter.spec.js:66：
await expect(page.getByTestId('exception-count')).toHaveText('待人工确认 2 位画师');

exception-filter.spec.js:198：
expect(Math.abs(pos.noticeTop - pos.listTop)).toBeLessThanOrEqual(1);

other-sources.spec.js:97：
expect(Math.abs(popBox.y - (entryBox.y + entryBox.height))).toBeLessThanOrEqual(2);

other-sources.spec.js:169：
expect(await page.getByTestId('panel-list').evaluate((el) => el.scrollTop)).toBe(listScrollBefore);

source-manager.spec.js:42：
expect(Math.abs(geo.cx - geo.vw / 2)).toBeLessThanOrEqual(2);

source-manager.spec.js:198：
expect(confirmCalls).toHaveLength(1);

整体具有可观察行为断言，不能整体判为“只断言存在”。

具体缺口：
other-sources 的 seq 501 用例没有隔离过滤关闭路径，N-1 已验证其可被外点关闭掩盖。
exception-filter 的“193 筛选内更新”用例没有实际制造更新，仅验证进入筛选后不存在提示，不能证明更新后的行为。
快滑没有取消、失焦及销毁时的拖动清理用例。

本轮未运行 Playwright：现有 proof.js 的 afterEach 会落截图，违背本轮不新建文件要求。37 passed 为送审证据，本轮独立验证的是源码断言及下述内存复现。

4. §2 落点抽查与哈希

抽查 12 行：

seq 3：SourceButtons.vue:14、95，行内账号渲染及编号函数存在。
seq 10：ArtistPanel.vue:349、364，提交分派及 identify 请求存在。
seq 26：ArtistRow.vue:111—115，完整名称提示存在。
seq 66：ArtistPanel.vue:418—431，UID 等值检索存在。
seq 74：ArtistRow.vue:75—81、116—120，日期格式及缺失提示存在。
seq 119：ArtistPanel.vue:262—279、644—657，尺寸变量及 fixed 布局存在。
seq 120：ArtistRow.vue:104—109、144—149，状态判断及背景样式存在。
seq 122：FastScroll.vue:59—64、101—130，比例及拖动/轨道入口存在。
seq 126：SourceManagerModal.vue:122—142、195—218，键盘处理及新增入口存在。
seq 127：ArtistPanel.vue:621—638，Esc 及离栏延迟存在。
seq 143：ArtistPanel.vue:189—203、466—475，异常集合及待办读取存在。
seq 501：ArtistPanel.vue:223—235、289—296，列表及 watcher 存在，但未建立过滤结果到浮层合法性的依赖，行为不成立。

哈希复算见 §0。

5. 账目边界

git status --porcelain 实际显示：
fill.json、ledger 三文件已有修改；
artifacts/acceptance 为未跟踪目录；
src/server 下存在既有及并行域修改；
sources/frozen 无变更。

因此不能把工作区描述为“上述路径全部 clean”，也不能仅凭当前 status 证明每个历史改动的会话归属。

本轮没有修改或新建任何文件，没有将 B02 域改动计入 M5 缺陷。冻结原件哈希与报告一致。当前送审没有提供全部受限路径在 M5 开工时的字节快照，历史零改动声明只能有限核验。

6. 两处守卫改动

R2C-04：
结论为跟随语义收窄。
原来的裸词 scroll 会误伤 DOM 事件及 CSS 类名；现有模式仍拦 obj.scroll 和 scroll:。uiState、filterMode、searchDraft、overlay 的限制保留。
它仍是文本模式检查，不能宣称覆盖所有 JavaScript 字段写法。

m7-negatives：
结论为登记实际调用面，未发现为过检删除既有禁止断言。
新增三类出口对应用户提交识别、人工确认及画师选择；调用点均能回查，未发现新增服务端端点或自动抓取调用。
原有未登记出口阻断及 refresh/crawl/scan/start 等触发语义检查仍在。

独立实跑：
node --test --test-name-pattern=R2C-04 tests/integration/identity/schema-negative.test.js
结果：1 pass / 0 fail。

node --test tests/unit/platform/m7-negatives.test.js
结果：8 pass / 0 fail。

其余独立实跑：
需求包核查：PASS_PACKAGE_CHECKS_ONLY。
verify-batch-plan：PASS V1–V7。
verify-schedule：PASS SCHEDULE（55 项 / 1120 条 / 后发 19）。
verify-batch-table B03：PASS，61 已实现 / 23 待依赖 / 112 未实现。
verify-readers：PASS ZERO-READER keys=542。

全量 npm test 的 544 / 543 / 0 / 1 为主控提供结果，本轮未冒称独立复跑。


§3 阻断清单

N-1：seq 501 / G-CAND-522 的浮层过滤生命周期未实现完整。

位置：
ArtistPanel.vue:255—257、289—299、461—463。
other-sources.spec.js:216—227。

popoverRow 从完整 artists 查找，不依赖过滤后的 entries。entries.length 变化只调用 measure；排序也只调用 measure，没有重新核对入口可见性或重定位。

独立内存复核使用实际组件脚本及 Vue 响应式运行时，未挂载浏览器：
过滤前：entries=1，popoverArtist=1。
排除该画师并等待 nextTick 后：
entries=0，popoverArtist=1，popoverState=1。

现有 e2e 通过 fill 点击搜索输入框时，会先触发 onDocumentDown 的外点关闭；最后的浮层不存在断言不能证明过滤关闭成立。

应在既有浮层生命周期内统一依据实际结果及入口几何处理，并验证不经过外点关闭的过滤、排序路径。

N-2：seq 122 / G-CAND-129 的拖动取消及清理缺失。

位置：FastScroll.vue:101—122。

只监听 window.pointermove、pointerup；没有 pointercancel、失焦处理，也没有销毁时注销拖动监听。

原件明确要求“释放拖动、关闭侧栏、失焦/取消……浮窗消失”。

实际方法内存复核：
onThumbDown 后派发 pointercancel，dragging 仍为 true；
组件 beforeDestroy 为 undefined。

取消或失焦可留下拖动态；拖动中销毁组件还会留下 window 回调。应在 FastScroll 原职责内统一结束及清理。

N-3：存在无读者状态及不可达分支，违反最高要求第 4 项。

位置：FastScroll.vue:50、103、114—116。

hover 只有初始化和赋值，没有任何读取；真实悬停完全由 CSS :hover 实现。

onDragMove 已在 span <= 0 时返回，随后“span === 0 ? 0 : …”的真分支不可达。

verify-readers PASS 没有覆盖掉这些事实，不能据此宣称不存在无读者状态或不可达分支。应删除这两项冗余。

N-4：新增快滑过渡为 100ms，违反已锁定的 150ms 标准。

位置：FastScroll.vue:153。

实际：
transition: width 0.1s ease-out, margin-left 0.1s ease-out, background 0.1s ease-out;

02 原件 G-CAND-422 明确把未来全项目新增过渡统一为 150ms、ease-out。本组件为 M5 新建，未找到独立例外授权。

应消费现有 motionMs 单一值，避免另留 100ms 表示。

N-5：整改后的报告仍存在错误出处和选择说明。

位置：m05-build-report.md §3.A、§3.B；m05-fix-report-r1.md B-3/B-4 相关说明。

具体：
① motionMs=150 被写成“原件未锁定过渡秒数，只影响显隐过渡、不作判据”，并给 0、200 替代值；G-CAND-527 明确规定头部显隐采用 150ms Ease-out，G-CAND-422 还有全局要求，不能列为自由选择。
② otherSources.maxHeightMarginPx=16 被写成“取值即 seq 原文给出的量”；G-CAND-488 只规定实际视口及必要安全边距，没有规定 16。代码中的选择注释也不能支持报告声称它是原文数值。
③ #FF80AB 的精确出处为原件 1363 行，报告所列第 66 行无该值。

应按原件修正报告：区分锁定参数、工程选择及真实出处；16px 的选择应补齐理由与替代方案。


§4 观察项

O-1：深色主题整体取值及 src/web 其他域的 #1E1E1E 残留需要继续跟踪；本轮没有将其直接归入 M5 新增缺陷。

O-2：B04 三字段接缝测试替换了真实响应中的 tasks、lastSuccessAt、otherSources，只能证明渲染侧行为，不能证明产出侧完整；报告对此已有登记。

O-3：旧 row-state 字节缺失使历史 diff 不可追溯。当前重冻正确，不足以证明“旧改动只是加固”。

O-4：勾选表尚未完成。本次为代码二审，不得将任何代码审查结论换算为 B03 整批验收或收口。


§5 五项表态

1. 功能完整：不满足。seq 501 浮层条件变化及 seq 122 拖动取消存在缺口；当前测试没有充分阻断这两类错误。
2. 模块化：本轮未发现新增依赖倒置或领域依赖 UI 的阻断，组件职责总体可辨。
3. 禁止补丁套补丁：本轮未发现新增覆写链、兼容旁路；B-5、B-6 均落回既有职责。
4. 禁止给不存在的东西加判定、校验：不满足。存在无读者 hover 状态及不可达判断。
5. 必须留下良好的修改空间：尚不满足。浮层合法性未统一跟随实际列表，动画时长又出现独立硬编码。

FINAL: FAIL / 5