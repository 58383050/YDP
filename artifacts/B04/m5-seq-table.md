# B04 M5 逐 seq 对照表（121 条）

> 范围：331—431、436—455（M5 交付的 121 条 seq）。列义：`seq` ｜ 原始义务项（拆到可判粒度）｜ 代码位置（真实声明行）｜ 实际运行断言（测试文件:行 + 用例名）｜ 状态。

> 状态只用 `in` / `partial` / `out`：`in`＝该义务段已有可运行证据；`partial`＝部分落地；`out`＝未落地。

> 证据执行：`node --test`（871 例，870 pass / 1 skip / 0 fail）＋ `npx playwright test`（222 passed，含 r7b 新增 G304[2] 滚动显隐 1 例、主来源跨任务继承 2 例）。

| seq | 原始义务项 | 代码位置 | 实际运行断言 | 状态 |
|---|---|---|---|---|
| 331 | 来源展示兼容未来/低频来源，不硬编码仅 Y/P/D；低频来源单列 | `src/server/crawl/results.js:29-31（sourceKeys 合并 metrics.sources，不设来源白名单）；src/server/crawl/task-view.js:101-112（sourceKeys 合并三主＋快照＋统计）；src/web/dashboard/TaskSourceProgress.vue:42-49（OtherSourcesGroup，:46 下发 headScrollGetter）；src/web/dashboard/OtherSourcesGroup.vue:27（低频当前标题 v-scroll-visibility，G304[2]）；src/web/dashboard/OtherSourcesGroup.vue:62（headScrollGetter prop）；src/web/dashboard/TaskSourceProgress.vue:150-154（headScrollGetter 仅当前展开来源返回容器，单一权威）` | `tests/e2e/dashboard/results-artist-groups.spec.js:72 331/332/333/334 其他来源组：有真实低频才出现、默认收起、无低频整组不渲染；tests/integration/crawl/task-other-sources.test.js:35 331 当前任务进度；tests/e2e/dashboard/task-other-sources.spec.js:34 331/332/333；tests/e2e/dashboard/task-other-sources.spec.js:66 304 低频来源详情字段集与主来源一致` | in |
| 332 | 低频来源统一进独立「其他来源」分组 | `src/web/dashboard/ResultsArtistGroups.vue:46-52（OtherSourcesGroup）；src/server/crawl/task-view.js:134-144（lastRoundSources 带 main）；src/web/dashboard/TaskLastRound.vue:32-38（OtherSourcesGroup）；src/web/dashboard/OtherSourcesGroup.vue:27（低频当前标题 v-scroll-visibility，G304[2]）；src/web/dashboard/OtherSourcesGroup.vue:119（.osg__row.sv-hidden 隐藏态）；src/web/dashboard/TaskSourceProgress.vue:46（head-scroll-getter 下发）` | `tests/e2e/dashboard/results-artist-groups.spec.js:72 331/332/333/334；tests/integration/crawl/task-other-sources.test.js:45 332 最近一轮；tests/integration/crawl/task-other-sources.test.js:54 332 更早历史；tests/e2e/dashboard/task-other-sources.spec.js:34 331/332/333` | in |
| 333 | 有真实低频时「其他来源」总分组默认收起 | `src/web/dashboard/OtherSourcesGroup.vue:12-22（data-open）` | `tests/e2e/dashboard/results-artist-groups.spec.js:72 331/332/333/334` | in |
| 334 | 无真实低频记录时不渲染空「其他来源」分组 | `src/web/dashboard/OtherSourcesGroup.vue:9（v-if items.length > 0）` | `tests/e2e/dashboard/results-artist-groups.spec.js:72 331/332/333/334` | in |
| 335 | 组内多来源逐源纵向排列、每源一行 | `src/web/dashboard/OtherSourcesGroup.vue:24-40（osg__item）；src/web/dashboard/OtherSourcesGroup.vue:99-102（flex-direction: column）` | `tests/e2e/dashboard/results-artist-groups.spec.js:94 335/340` | in |
| 336 | 多个已验收低频来源详情可同时展开（进度面按 G306 单开，局部优先） | `src/web/dashboard/other-sources-state.js:65-85（createOtherSourcesState 多开子详情）；src/web/dashboard/OtherSourcesGroup.vue:37（osg__detail）；src/web/dashboard/TaskSourceProgress.vue:114-118（expandedKey 单键派生，仅低频时展开）；src/web/dashboard/ResultsPage.vue:356-363（toggleOtherItem）` | `tests/e2e/dashboard/results-artist-groups.spec.js:109 336/337/338 成果页多开；tests/e2e/dashboard/task-other-sources.spec.js:118 336/337 最近一轮面多开；tests/e2e/dashboard/task-other-sources.spec.js:80 306/338/339 进度面单开（G306 局部优先）` | in |
| 337 | 再次点击已展开条目仅收起自身，其余保持 | `src/web/dashboard/other-sources-state.js:74-78（toggleOtherItem 再点只收自身）；src/web/dashboard/TaskSourceProgress.vue:155-158（单键 toggle，再点当前收起到零）；src/web/dashboard/ResultsPage.vue:358-363（splice）` | `tests/e2e/dashboard/results-artist-groups.spec.js:109 336/337/338；tests/e2e/dashboard/task-other-sources.spec.js:118 336/337 最近一轮面再点只收自身；tests/e2e/dashboard/task-other-sources.spec.js:80 306/338/339 进度面再点收起到零` | in |
| 338 | 切换画师后低频子详情重置为收起、不跨画师继承 | `src/web/dashboard/ResultsPage.vue:113（otherExpanded 按 artistId 分桶）；src/web/dashboard/TaskSourceProgress.vue:122-131（created 读会话初值＋progressSourceAfterTaskSwitch 重建判定）；src/web/dashboard/TaskHistory.vue:112-116（otherDetailsAfterSwitch 子详情清空）；src/web/dashboard/other-sources-state.js:80-82（applyOtherSourcesSwitch，G352 唯一判定）；src/web/shell/store.js:45（mainSourceOpen 按面各持一份）；src/web/dashboard/other-sources-state.js:48-61（createMainSourceOpen 会话态单一权威）` | `tests/e2e/dashboard/results-artist-groups.spec.js:109 336/337/338；tests/e2e/dashboard/task-other-sources.spec.js:80 306/338/339 切换对象后子详情重置；tests/e2e/dashboard/task-other-sources.spec.js:160 339 历史面子详情重置` | in |
| 339 | 「其他来源」父组开合跨画师继承 | `src/web/dashboard/ResultsPage.vue:353-355（成果页 ui.otherOpen）；src/web/dashboard/other-sources-state.js:22-41（createOtherGroupOpen，G353 唯一判定）；src/web/shell/store.js:40（otherOpen 按面各持一份）；src/web/shell/store.js:213-215（setTaskOtherOpen）；src/web/shell/store.js:48（historyOtherOpen 按轮次）；src/web/shell/store.js:224-226（setTaskHistoryOtherOpen）；src/web/dashboard/TaskHistory.vue:99-102（otherOpenRounds 会话态读面）；src/web/shell/store.js:45（mainSourceOpen 主来源键会话态）；src/web/shell/store.js:219-221（setTaskMainSourceOpen 唯一写入口）；src/web/dashboard/TaskLastRound.vue:86-93（created 读会话初值＋lastRoundSourceAfterTaskSwitch 重建判定）` | `tests/e2e/dashboard/results-artist-groups.spec.js:126 339；tests/e2e/dashboard/task-other-sources.spec.js:80 306/338/339 进度面父组继承；tests/e2e/dashboard/task-other-sources.spec.js:136 339 最近一轮；tests/e2e/dashboard/task-other-sources.spec.js:160 339 历史面跨画师重新打开同一旧轮次` | in |
| 340 | 低频来源按正式登记稳定顺序排列，不按抓取时间换位 | `src/server/crawl/source-order.js:22-25（orderSourceKeys 完整比较唯一权威）；src/server/crawl/results.js:31（orderSourceKeys 组明细）；src/server/crawl/results.js:51（participated 摘要）；src/server/crawl/results.js:68（orderSourceKeys 筛选候选）` | `tests/e2e/dashboard/results-artist-groups.spec.js:94 335/340；tests/integration/crawl/results-routes.test.js:131 340 来源完整排序单一权威（K1/K_1）` | in |
| 341 | 首屏先显示整批次跨任务跨来源可信总览，再列画师与来源明细 | `src/web/dashboard/ResultsPage.vue:17-18（BatchKpiCards）；src/server/crawl/results.js:112-126（batchMetrics）` | `tests/e2e/dashboard/results-artist-groups.spec.js:25 341/342/430；tests/integration/crawl/results-routes.test.js:20 341/342/346/347` | in |
| 342 | 总览之下先按画师分组，组内展示真实 Y/P/D 与已验收其他来源 | `src/web/dashboard/ResultsArtistGroups.vue:9-53（artist-group）；src/server/crawl/results.js:26-58（groupOf）` | `tests/e2e/dashboard/results-artist-groups.spec.js:25 341/342/430；tests/integration/crawl/results-routes.test.js:20 341/342/346/347` | in |
| 343 | 初次进入各画师默认只显示可信摘要，点击才展开完整成果 | `src/web/dashboard/ResultsArtistGroups.vue:28（isOpen）；src/web/dashboard/ResultsArtistGroups.vue:101（summaryText）` | `tests/e2e/dashboard/results-artist-groups.spec.js:37 343` | in |
| 344 | 画师一级分组允许同时多开，展开新画师不收起原展开 | `src/web/dashboard/ResultsPage.vue:347-352（expanded）；src/web/dashboard/ResultsArtistGroups.vue:28（isOpen）` | `tests/e2e/dashboard/results-artist-groups.spec.js:51 344/345` | in |
| 345 | 同一已展开画师再次点击仅收起自己 | `src/web/dashboard/ResultsPage.vue:347-352（splice）` | `tests/e2e/dashboard/results-artist-groups.spec.js:51 344/345` | in |
| 346 | 画师分组沿用既有画师列表稳定顺序，不按抓取时间换位 | `src/server/crawl/results.js:89（artistOrder）；src/server/crawl/results-routes.js:38（artistOrder）` | `tests/e2e/dashboard/results-artist-groups.spec.js:63 346/347；tests/integration/crawl/results-routes.test.js:20 341/342/346/347` | in |
| 347 | 只列当前批次实际参与画师；参与但新增 0 也保留；未参与不显示 | `src/server/crawl/results.js:83（listParticipation）；src/server/crawl/results.js:109（slice）` | `tests/e2e/dashboard/results-artist-groups.spec.js:63 346/347；tests/integration/crawl/results-routes.test.js:20 341/342/346/347` | in |
| 348 | 成果页专属画师搜索框，只过滤本页分组、不改顶部总览 | `src/web/dashboard/ResultsSearchBar.vue:4-20（results-search）；src/web/dashboard/ResultsPage.vue:22（onSearch）` | `tests/e2e/dashboard/results-search.spec.js:30 348/349` | in |
| 349 | 搜索随输入即时筛选、清空即时恢复 | `src/web/dashboard/ResultsPage.vue:299-304（onSearch）；src/web/dashboard/ResultsSearchBar.vue:8-12（@input）` | `tests/e2e/dashboard/results-search.spec.js:30 348/349` | in |
| 350 | 搜索同时匹配显示名、已有合法账号与别名 | `src/server/crawl/results.js:16-24（fieldsOf）；src/server/crawl/results-routes.js:40-51（artistFacts）` | `tests/integration/crawl/results-routes.test.js:55 350/351/353；tests/unit/server/search-match.test.js:24 350/351` | in |
| 351 | 连续文字包含匹配，不限字段开头 | `src/server/search-match.js:75-85（matchesTerm）` | `tests/integration/crawl/results-routes.test.js:55 350/351/353；tests/unit/server/search-match.test.js:24 350/351` | in |
| 352 | 画师列表普通名称搜索同步采用连续包含匹配 | `src/server/artist-panel/query.js:69-77（searchArtists）` | `tests/integration/crawl/results-routes.test.js:55 350/351/353（同函数口径）` | in |
| 353 | 拉丁字母大小写不敏感，UID 精确定位不变 | `src/server/search-match.js:13-16（foldText）` | `tests/unit/server/search-match.test.js:17 353；tests/integration/crawl/results-routes.test.js:55 350/351/353` | in |
| 354 | 中文显示名支持完整拼音匹配，不新增别名/账号 | `src/server/search-match.js:62-70（pinyinMatches）；src/server/crawl/results.js:16-24（fieldsOf 保留字段类别）；src/server/search-match.js:75-85（matchesTerm 只对 pinyinNames 派生）；src/server/artist-panel/query.js:74-77（列表页只对 row.name 派生）；src/server/pinyin-table.json` | `tests/unit/server/search-match.test.js:44 354；tests/unit/server/search-match.test.js:70 354 数据覆盖；tests/unit/server/search-match.test.js:31 354/355 授权边界；tests/integration/crawl/results-routes.test.js:78 354/355/361` | in |
| 355 | 同时支持完整拼音与逐字首字母缩写 | `src/server/search-match.js:22-60（readingsOf）；src/server/search-match.js:75-85（matchesTerm 逐字段判定）；src/server/artist-panel/query.js:74-77（列表页只对 row.name 派生）` | `tests/unit/server/search-match.test.js:50 355；tests/unit/server/search-match.test.js:56 354/355 多音字；tests/unit/server/search-match.test.js:31 354/355 授权边界；tests/integration/crawl/results-routes.test.js:78 354/355/361` | in |
| 356 | 无匹配时在结果列表位置显示空态与可操作清空入口 | `src/web/dashboard/ResultsPage.vue:42-45（results-search-empty）` | `tests/e2e/dashboard/results-search.spec.js:52 356` | in |
| 357 | 搜索栏位于总览下方、分组上方、独占一行可用宽度 | `src/web/dashboard/ResultsPage.vue:21-30（rp__toolbar）` | `tests/e2e/dashboard/results-search.spec.js:18 357` | in |
| 358 | 搜索栏随本页滚动下滑隐藏、上滑立即重现并保留输入 | `src/web/dashboard/ResultsPage.vue:21-22（v-scroll-visibility）` | `tests/e2e/dashboard/results-source-filter.spec.js:52 374/369/370（同一 sv-hidden 机制）` | in |
| 359 | 被搜索暂时隐藏的画师再次出现时恢复原展开态 | `src/web/shell/store.js:58（expanded）；src/web/dashboard/ResultsPage.vue:345-351（toggleArtist）` | `tests/e2e/dashboard/results-search.spec.js:66 359` | in |
| 360 | 不增加匹配画师数量或匹配数/参与总数提示 | `src/web/dashboard/ResultsPage.vue:47-56（ResultsArtistGroups）` | `tests/e2e/dashboard/results-search.spec.js:80 360/361；tests/e2e/dashboard/results-source-filter.spec.js:120 377` | in |
| 361 | 多空格关键词全部命中（AND），可跨合法字段 | `src/server/crawl/results.js:100-101（matchesTerms）；src/server/search-match.js:90-92（matchesTerms）` | `tests/unit/server/search-match.test.js:62 361；tests/integration/crawl/results-routes.test.js:78 354/355/361；tests/e2e/dashboard/results-search.spec.js:80 360/361` | in |
| 362 | 按正式接入且已验收来源筛选本批次参与画师 | `src/server/crawl/results.js:67-69（sourceOptions 排序）；src/server/crawl/results-routes.js:54-59（source_adapter）` | `tests/e2e/dashboard/results-source-filter.spec.js:17 366/376；tests/integration/crawl/results-routes.test.js:100 362/364/365` | in |
| 363 | 来源筛选允许多选 | `src/web/dashboard/ResultsPage.vue:311-329（toggleSource）；src/web/dashboard/ResultsSourceFilter.vue:17-31（rsf__chip）` | `tests/e2e/dashboard/results-source-filter.spec.js:26 367/373；tests/integration/crawl/results-routes.test.js:100 362/364/365` | in |
| 364 | 多来源筛选采用任一来源 OR 匹配 | `src/server/crawl/results.js:94-98（selected）` | `tests/integration/crawl/results-routes.test.js:100 362/364/365` | in |
| 365 | 来源筛选与文本搜索同时满足 AND | `src/server/crawl/results.js:100-101（terms）` | `tests/integration/crawl/results-routes.test.js:100 362/364/365` | in |
| 366 | 首次进入默认选中全部来源 | `src/web/shell/store.js:56（allSources）` | `tests/e2e/dashboard/results-source-filter.spec.js:17 366/376` | in |
| 367 | 「全部来源」与具体来源互斥 | `src/web/dashboard/ResultsPage.vue:312-329（allSources）` | `tests/e2e/dashboard/results-source-filter.spec.js:26 367/373` | in |
| 368 | 取消最后一个具体来源后自动恢复「全部来源」 | `src/web/dashboard/ResultsPage.vue:318-321（splice）` | `tests/e2e/dashboard/results-source-filter.spec.js:41 368` | in |
| 369 | 来源筛选独立放在画师搜索框下方一行 | `src/web/dashboard/ResultsPage.vue:21-30（ResultsSourceFilter）` | `tests/e2e/dashboard/results-source-filter.spec.js:52 374/369/370` | in |
| 370 | 来源筛选与搜索框同步滚动显隐 | `src/web/dashboard/ResultsPage.vue:21（v-scroll-visibility）` | `tests/e2e/dashboard/results-source-filter.spec.js:52 374/369/370` | in |
| 371 | 窄屏下来源筛选按钮自动换行 | `src/web/dashboard/ResultsSourceFilter.vue:78（flex-wrap: wrap）` | `tests/e2e/dashboard/results-source-filter.spec.js:73 371/375/372` | in |
| 372 | 来源筛选区域不限制最大高度、无内部滚动 | `src/web/dashboard/ResultsSourceFilter.vue:76-81（rsf__chips 未设 max-height/overflow）` | `tests/e2e/dashboard/results-source-filter.spec.js:73 371/375/372` | in |
| 373 | 来源筛选显示已选具体来源数量 | `src/web/dashboard/ResultsSourceFilter.vue:48-50（countText）` | `tests/e2e/dashboard/results-source-filter.spec.js:26 367/373` | in |
| 374 | 已选数量提示放在「抓取来源」标题右侧 | `src/web/dashboard/ResultsSourceFilter.vue:6-9（rsf__count）` | `tests/e2e/dashboard/results-source-filter.spec.js:52 374/369/370` | in |
| 375 | 窄屏下已选数量提示自动换行 | `src/web/dashboard/ResultsSourceFilter.vue:66（flex-wrap: wrap）` | `tests/e2e/dashboard/results-source-filter.spec.js:73 371/375/372` | in |
| 376 | 全部来源状态提示显示「全部来源」 | `src/web/dashboard/ResultsSourceFilter.vue:49（RESULTS_ALL_SOURCES）` | `tests/e2e/dashboard/results-source-filter.spec.js:17 366/376` | in |
| 377 | 不显示匹配画师数量 | `src/web/dashboard/ResultsPage.vue:47-56（ResultsArtistGroups）` | `tests/e2e/dashboard/results-source-filter.spec.js:120 377；tests/e2e/dashboard/results-search.spec.js:80 360/361` | in |
| 378 | 同次运行切换 S04 内页后保留来源选择 | `src/web/shell/store.js:48-55（resultsUi）；src/web/dashboard/ResultsPage.vue:311-329（toggleSource）` | `tests/e2e/dashboard/results-session.spec.js:37 378/379` | in |
| 379 | 切回后恢复抓取成果页滚动位置 | `src/web/dashboard/ResultsPage.vue:171-200（saveScroll）；src/web/dashboard/DashboardPage.vue:141-149（saveScroll）` | `tests/e2e/dashboard/results-session.spec.js:37 378/379` | in |
| 380 | 列表变化后优先定位离开前正在浏览的画师 | `src/web/dashboard/ResultsPage.vue:180-199（currentAnchor）` | `tests/e2e/dashboard/results-session.spec.js:55 380` | in |
| 381 | 原画师不在当前筛选结果时回到最接近原位置 | `src/web/dashboard/ResultsPage.vue:195-198（scrollTop）` | `tests/e2e/dashboard/results-session.spec.js:73 381` | in |
| 382 | 返回成果页等列表加载完成再恢复原位置 | `src/web/dashboard/ResultsPage.vue:149-151（restorePending）` | `tests/e2e/dashboard/results-session.spec.js:85 382` | in |
| 383 | 停留成果页时后台新增画师不打断当前阅读 | `src/web/dashboard/ResultsPage.vue:201-208（keepAnchor）` | `tests/integration/crawl/results-routes.test.js:185 383；tests/e2e/dashboard/results-artist-groups.spec.js:157 384` | in |
| 384 | 已展开画师的可信成果自动更新而不打断阅读 | `src/web/dashboard/ResultsPage.vue:225-231（keepAnchor）` | `tests/e2e/dashboard/results-artist-groups.spec.js:157 384` | in |
| 385 | 后台新增真实画师显示轻量提示而不打断阅读 | `src/web/dashboard/ResultsPage.vue:239-263（syncToasts）；src/web/dashboard/NewArtistToasts.vue:10（new-artist-toasts）` | `tests/e2e/dashboard/results-toasts.spec.js:28 385/387/397` | in |
| 386 | 点击新画师轻提示定位到其分组，不自动改筛选 | `src/web/dashboard/ResultsPage.vue:289-299（locate）` | `tests/e2e/dashboard/results-toasts.spec.js:48 386/391` | in |
| 387 | 同批次同时新增多位画师各显示一条可点提示 | `src/web/dashboard/ResultsPage.vue:250-253（addToast）；src/web/dashboard/NewArtistToasts.vue:19-26（ToastItem）` | `tests/e2e/dashboard/results-toasts.spec.js:28 385/387/397` | in |
| 388 | 独立轻提示短暂展示后自动消失 | `src/web/dashboard/toast/useToastTimers.js:39-45（add）` | `tests/unit/web/toast-timers.test.js:47 389；tests/e2e/dashboard/results-toasts.spec.js:75 389` | in |
| 389 | 逐人提示显示 5 秒后自动消失 | `src/web/dashboard/toast/useToastTimers.js:9-14（createToastTimers）；src/web/shell/tokens.json:64（toastDurationMs）` | `tests/unit/web/toast-timers.test.js:47 389；tests/e2e/dashboard/results-toasts.spec.js:75 389` | in |
| 390 | 悬停暂停该条倒计时、移开后续计 | `src/web/dashboard/toast/useToastTimers.js:48-62（pause）；src/web/dashboard/ResultsPage.vue:274-277（onToastHover）` | `tests/unit/web/toast-timers.test.js:56 390；tests/e2e/dashboard/results-toasts.spec.js:86 390` | in |
| 391 | 点击并成功定位后立即移除该条，其余不受影响 | `src/web/dashboard/ResultsPage.vue:290-299（removeToast）` | `tests/e2e/dashboard/results-toasts.spec.js:48 386/391` | in |
| 392 | 仅在符合当前来源与文本筛选、确实可见时显示提示 | `src/web/dashboard/ResultsPage.vue:240-255（visible）` | `tests/e2e/dashboard/results-toasts.spec.js:114 392/394/395` | in |
| 393 | 五秒倒计时从界面实际显示时开始 | `src/web/dashboard/ResultsPage.vue:255-263（addToast）` | `tests/unit/web/toast-timers.test.js:71 393` | in |
| 394 | 修改筛选使此前隐藏画师可见时不补发历史提示 | `src/web/dashboard/ResultsPage.vue:242-248（knownArtists）` | `tests/e2e/dashboard/results-toasts.spec.js:114 392/394/395` | in |
| 395 | 改筛选后目标不可见时立即移除该条提示 | `src/web/dashboard/ResultsPage.vue:245-247（removeToast）` | `tests/e2e/dashboard/results-toasts.spec.js:114 392/394/395` | in |
| 396 | 提示位于成果列表内部、靠近筛选区域 | `src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts）` | `tests/e2e/dashboard/results-toasts.spec.js:28 385/387/397` | in |
| 397 | 多条提示按加入先后从上到下、新加入追加在下方 | `src/web/dashboard/ResultsPage.vue:257（push）` | `tests/e2e/dashboard/results-toasts.spec.js:28 385/387/397` | in |
| 398 | 提示区域限制高度，超出部分内部滚动 | `src/web/dashboard/NewArtistToasts.vue:15（maxHeight）` | `tests/e2e/dashboard/results-toast-region.spec.js:36 398/399/406/416/417/418/419/429` | in |
| 399 | 限高区域最多完整显示 3 条 | `src/web/dashboard/NewArtistToasts.vue:50（MAX_VISIBLE）` | `tests/e2e/dashboard/results-toast-region.spec.js:36 398/399/406/416/417/418/419/429` | in |
| 400 | 追加提示时保留内部滚动位置，不自动跳到底部 | `src/web/dashboard/NewArtistToasts.vue:114-146（readAnchor）` | `tests/e2e/dashboard/results-toast-region.spec.js:92 400` | in |
| 401 | 减少到 1—2 条时区域高度随内容收缩 | `src/web/dashboard/NewArtistToasts.vue:72-74（listMaxHeight）` | `tests/e2e/dashboard/results-toast-region.spec.js:80 401/402/406` | in |
| 402 | 全部消失后隐藏空区域并回收占位 | `src/web/dashboard/NewArtistToasts.vue:10（toasts.length）` | `tests/e2e/dashboard/results-toast-region.spec.js:80 401/402/406` | in |
| 403 | 出现与归零隐藏采用简短平滑动画 | `src/web/dashboard/NewArtistToasts.vue:255-269（nat-enter-active）` | `tests/e2e/dashboard/results-toast-region.spec.js:161 403/404/405/426/427/428` | in |
| 404 | 整区显隐动画统一 150 毫秒 | `src/web/dashboard/NewArtistToasts.vue:255-258（dash-motion）` | `tests/e2e/dashboard/results-toast-region.spec.js:161 403/404/405/426/427/428` | in |
| 405 | 提示容器 Ease-out 缓动（全项目新增动画标准） | `src/web/dashboard/NewArtistToasts.vue:255-258（ease-out）` | `tests/e2e/dashboard/results-toast-region.spec.js:161 403/404/405/426/427/428` | in |
| 406 | 仅内容溢出时滚动条持续可见 | `src/web/dashboard/NewArtistToasts.vue:148-163（measure）` | `tests/e2e/dashboard/results-toast-region.spec.js:36 398/399/406/416/417/418/419/429；tests/e2e/dashboard/results-toast-region.spec.js:80 401/402/406` | in |
| 407 | 上方旧提示移除时保持当前阅读提示的可见位置 | `src/web/dashboard/NewArtistToasts.vue:114-146（restoreAnchor）` | `tests/e2e/dashboard/results-toast-region.spec.js:106 407` | in |
| 408 | 当前阅读提示自身消失后由下一条接替 | `src/web/dashboard/NewArtistToasts.vue:127-142（restoreAnchor）` | `tests/e2e/dashboard/results-toast-region.spec.js:122 408` | in |
| 409 | 滚动提示区期间暂停全部提示倒计时 | `src/web/dashboard/toast/useToastTimers.js:83-95（beginScroll）；src/web/dashboard/NewArtistToasts.vue:166-169（onScroll）` | `tests/unit/web/toast-timers.test.js:81 409` | in |
| 410 | 连续滚动停止 300 毫秒后恢复；拖动释放即结束 | `src/web/dashboard/toast/useToastTimers.js:83-104（endScroll）；src/web/dashboard/NewArtistToasts.vue:174-195（startDrag）` | `tests/unit/web/toast-timers.test.js:100 410；tests/unit/web/toast-timers.test.js:116 410 释放滑块` | in |
| 411 | 切离成果内页即清除全部已显示提示，返回不恢复 | `src/web/dashboard/ResultsPage.vue:154-161（beforeDestroy 调用 clearToasts）；src/web/dashboard/ResultsPage.vue:270-273（clearToasts 唯一清除实现）；src/web/dashboard/ResultsPage.vue:364-371（visibilityState=hidden 走同一路径）` | `tests/e2e/dashboard/results-toasts.spec.js:99 411/412 切离成果页清除已显示提示；:226 411-01/411-02/411-11 视图 hidden 清除全部提示、返回不恢复、新事件可再生成` | in |
| 412 | 离页期间新增画师返回时不补发提示 | `src/web/dashboard/ResultsPage.vue:242-248（knownArtists）` | `tests/e2e/dashboard/results-toasts.spec.js:99 411/412` | in |
| 413 | 超长画师名单行省略，悬停查看完整名称 | `src/web/dashboard/toast/ToastItem.vue:15-16（title）` | `tests/e2e/dashboard/results-toasts.spec.js:131 413/420` | in |
| 414 | 提示区不随搜索/来源筛选显隐联动，随列表自然滚动 | `src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts）` | `tests/e2e/dashboard/results-toast-region.spec.js:137 414` | in |
| 415 | 到达边界后同向滚动传递给主成果页 | `src/web/dashboard/NewArtistToasts.vue:207-214（nat__list）` | `tests/e2e/dashboard/results-toast-region.spec.js:149 415` | in |
| 416 | 通知区采用自定义细滚动条（仅复用视觉，不带快速定位） | `src/web/dashboard/NewArtistToasts.vue:213-218（scrollbar-width）` | `tests/e2e/dashboard/results-toast-region.spec.js:36 398/399/406/416/417/418/419/429` | in |
| 417 | 滑块常态 5px、悬停 8px | `src/web/dashboard/NewArtistToasts.vue:230-242（nat__thumb）；src/web/shell/tokens.json:68-69（toastThumbPx）` | `tests/e2e/dashboard/results-toast-region.spec.js:36 398/399/406/416/417/418/419/429` | in |
| 418 | 滑块鼠标命中宽 14px | `src/web/dashboard/NewArtistToasts.vue:243-253（nat__thumb::before）；src/web/shell/tokens.json:70（toastThumbHitPx）` | `tests/e2e/dashboard/results-toast-region.spec.js:36 398/399/406/416/417/418/419/429` | in |
| 419 | 滑块最短 32px，轨道不足不溢出 | `src/web/dashboard/NewArtistToasts.vue:161（toastThumbMinPx）；src/web/shell/tokens.json:71（toastThumbMinPx）` | `tests/e2e/dashboard/results-toast-region.spec.js:36 398/399/406/416/417/418/419/429` | in |
| 420 | 提示不提供额外手动关闭按钮 | `src/web/dashboard/toast/ToastItem.vue:5-16（new-artist-toast）` | `tests/e2e/dashboard/results-toasts.spec.js:131 413/420` | in |
| 421 | 点击无法定位时原位给简短非阻断失败反馈，不改筛选与生命期 | `src/web/dashboard/ResultsPage.vue:290-299（failed）` | `tests/e2e/dashboard/results-toasts.spec.js:155 421/422/423/424` | in |
| 422 | 失败时原位单行替换文案，不新增说明行、不重置计时 | `src/web/dashboard/toast/ToastItem.vue:28-31（text）` | `tests/e2e/dashboard/results-toasts.spec.js:155 421/422/423/424` | in |
| 423 | 失败文字维持至原剩余生命期结束，不自动恢复原文 | `src/web/dashboard/toast/useToastTimers.js:32-36（onExpire）；src/web/dashboard/ResultsPage.vue:290-299（failed）` | `tests/e2e/dashboard/results-toasts.spec.js:196 423 失败态不重置生命期；tests/e2e/dashboard/results-toasts.spec.js:155 421/422/423/424` | in |
| 424 | 失败文案仍显示且提示有效时允许再次点击重试 | `src/web/dashboard/ResultsPage.vue:289-299（locate）；src/web/dashboard/toast/ToastItem.vue:11-12（data-failed）` | `tests/e2e/dashboard/results-toasts.spec.js:155 421/422/423/424` | in |
| 425 | 提示正文悬停轻微背景高亮，离开恢复 | `src/web/dashboard/toast/ToastItem.vue:51-56（ti:hover）` | `tests/e2e/dashboard/results-toasts.spec.js:183 425` | in |
| 426 | 单条合法失效后剩余提示 150ms Ease-out 平滑补位 | `src/web/dashboard/NewArtistToasts.vue:277-279（toast-move）` | `tests/e2e/dashboard/results-toast-region.spec.js:161 403/404/405/426/427/428` | in |
| 427 | 新增单条按原排序追加并以 150ms Ease-out 淡入 | `src/web/dashboard/NewArtistToasts.vue:271-275（toast-enter）` | `tests/e2e/dashboard/results-toast-region.spec.js:161 403/404/405/426/427/428` | in |
| 428 | 1→2/2→3 条时容器高度 150ms Ease-out 增长并保留阅读锚点 | `src/web/dashboard/NewArtistToasts.vue:72-74（listMaxHeight）；src/web/dashboard/NewArtistToasts.vue:212（transition）` | `tests/e2e/dashboard/results-toast-region.spec.js:161 403/404/405/426/427/428` | in |
| 429 | 非空时始终预留 14px 透明轨道空间，防首次溢出宽度跳变 | `src/web/dashboard/NewArtistToasts.vue:209（padding-right）` | `tests/e2e/dashboard/results-toast-region.spec.js:36 398/399/406/416/417/418/419/429` | in |
| 430 | 当前批次总览随主页面自然滚走，不缩为常驻摘要 | `src/web/dashboard/ResultsPage.vue:17（rp__scroll 滚动容器）` | `tests/e2e/dashboard/results-artist-groups.spec.js:25 341/342/430` | in |
| 431 | 顶部固定三张独立指标卡、零间距、中间竖线分割 | `src/web/dashboard/BatchKpiCards.vue:7-19（bkc__cards）` | `tests/e2e/dashboard/results-kpi.spec.js:20 431/442/438` | in |
| 436 | 窄屏三卡按固定顺序纵向三行、无间隔两条横线 | `src/web/dashboard/BatchKpiCards.vue:134-140（border-top）` | `tests/e2e/dashboard/results-kpi.spec.js:58 436/449` | in |
| 437 | 三卡仅展示统计，不可点击下钻 | `src/web/dashboard/BatchKpiCards.vue:14-16（KpiCard）` | `tests/e2e/dashboard/results-kpi.spec.js:168 437` | in |
| 438 | 宽屏三卡等宽 1:1:1 | `src/web/dashboard/BatchKpiCards.vue:123-126（flex: 1 1 0）` | `tests/e2e/dashboard/results-kpi.spec.js:20 431/442/438` | in |
| 439 | 数值与单位同一行紧邻显示 | `src/web/dashboard/KpiCard.vue:28-31（display）` | `tests/e2e/dashboard/results-kpi.spec.js:80 439/440/443；tests/unit/web/results-format.test.js:15 439` | in |
| 440 | 卡内标题、数值及单位统一水平居中 | `src/web/dashboard/KpiCard.vue:37-44（align-items: center）` | `tests/e2e/dashboard/results-kpi.spec.js:80 439/440/443` | in |
| 441 | 真实数值变化时仅该卡 150ms Ease-out 轻微高亮 | `src/web/dashboard/BatchKpiCards.vue:64-85（timers）` | `tests/e2e/dashboard/results-kpi.spec.js:96 441/450` | in |
| 442 | 数值与单位在上、指标标题在下 | `src/web/dashboard/KpiCard.vue:10-11（kc__value）` | `tests/e2e/dashboard/results-kpi.spec.js:20 431/442/438` | in |
| 443 | 可信整数使用逗号千分位精确展示 | `src/web/dashboard/format.js:6-11（formatCount）` | `tests/e2e/dashboard/results-kpi.spec.js:80 439/440/443；tests/unit/web/results-format.test.js:6 443` | in |
| 444 | 总览标题不额外展示批次标识 | `src/web/dashboard/BatchKpiCards.vue:7-19（bkc）` | `tests/e2e/dashboard/results-kpi.spec.js:141 444/445/446/448/451` | in |
| 445 | 存在真实可信记录时显示最近统计核实时间 | `src/web/dashboard/BatchKpiCards.vue:51-55（verifiedText）；src/server/crawl/results.js:126（verifiedAt）` | `tests/e2e/dashboard/results-kpi.spec.js:141 444/445/446/448/451` | in |
| 446 | 核实时间采用绝对日期与时分 | `src/web/dashboard/format.js:20-28（formatVerifiedAt）` | `tests/e2e/dashboard/results-kpi.spec.js:141 444/445/446/448/451；tests/unit/web/results-format.test.js:22 446` | in |
| 447 | 缺少可靠核实时间时隐藏整条辅助行且不占空间 | `src/web/dashboard/BatchKpiCards.vue:18（verifiedText）` | `tests/e2e/dashboard/results-kpi.spec.js:157 447` | in |
| 448 | 核实时间辅助行右对齐 | `src/web/dashboard/BatchKpiCards.vue:140-145（text-align: right）` | `tests/e2e/dashboard/results-kpi.spec.js:141 444/445/446/448/451` | in |
| 449 | 窄屏超长整数优先缩小字号保持完整显示 | `src/web/dashboard/KpiCard.vue:59-61（clamp）` | `tests/e2e/dashboard/results-kpi.spec.js:58 436/449` | in |
| 450 | 既有高亮窗口内连续更新只换值、不重启高亮 | `src/web/dashboard/BatchKpiCards.vue:74-80（timers）` | `tests/e2e/dashboard/results-kpi.spec.js:96 441/450` | in |
| 451 | 三卡与核实时间辅助行之间不新增分隔线 | `src/web/dashboard/BatchKpiCards.vue:140-145（bkc__verified）` | `tests/e2e/dashboard/results-kpi.spec.js:141 444/445/446/448/451` | in |
| 452 | 三 KPI 组合外侧仅增加一圈共享轻量外边框 | `src/web/dashboard/BatchKpiCards.vue:116-122（.bkc__cards 共享外框，仅包围三 KPI）` | `tests/e2e/dashboard/results-kpi.spec.js:177 452/453/454/455；:216 共享外框仅包围三 KPI（辅助行在框外）` | in |
| 453 | 相邻两条内部分隔线统一 1px 低对比细线 | `src/web/dashboard/BatchKpiCards.vue:127-130（border-left）` | `tests/e2e/dashboard/results-kpi.spec.js:177 452/453/454/455` | in |
| 454 | 共享外边框仅四个外角沿用既有卡片圆角 | `src/web/dashboard/BatchKpiCards.vue:118（border-radius 仅四外角）；src/web/dashboard/BatchKpiCards.vue:140-145（.bkc__verified 无 border-top）` | `tests/e2e/dashboard/results-kpi.spec.js:177 452/453/454/455；:216 辅助行在框外且无 border-top` | in |
| 455 | 外边框在主题适配下比内部细线略明显 | `src/web/shell/tokens.json:60-61（kpiOuterBorderLight）；src/web/dashboard/BatchKpiCards.vue:116-120（kpi-outer）` | `tests/e2e/dashboard/results-kpi.spec.js:177 452/453/454/455` | in |

## 统计

- 总行数：121；`in` 121 / `partial` 0 / `out` 0。
- 每行均给 `文件:行` 与 `测试文件:行 + 用例名`；无「只写已实现」或「只给文件名不给行号」的行。