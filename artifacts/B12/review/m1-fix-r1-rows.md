# B12 M1 加固单项清单（机检生成，源 artifacts/B12/m1-guards-fix-r1.md 的加固表）

ROWS=9（机检：表行数必须 9，否则本文件不生成）

| # | seq | 用例文件:行 | 原缺陷 | 新断言 | 反证点 | 整改自测末行 |
|---|---|---|---|---|---|---|
| 1 | 839 | ``tests/integration/b12/839-legacy-p-auth-entry.test.mjs:1`` | weak state/array anchor | P 真登录流程 awaiting→success，账号 P/777/valid，凭据密文落库 | ``assert.deepEqual accounts + credential cipher/iv`` | pass 1 / fail 0 |
| 2 | 862 | ``tests/integration/b12/862-no-daily-global-round.test.mjs:1`` | anchor only | 真启动挂 setInterval，断言无 ≥24h 定时、仅 backup/daily.js、crawl_round 仅一条 incremental | ``assert.equal(intervals.some(...DAY_MS), false) + rounds deepEqual`` | pass 1 / fail 0 |
| 3 | 875 | ``tests/integration/b12/875-visible-first-fill.test.mjs:1`` | 只断言数组与 DB 文件存在 | 41 真卡入库；首屏 40 张含精确 ID/page/version，第二页返回剩余 1 张 | ``assert.deepEqual(items.map(workId), expected)`` | pass 1 / fail 0 |
| 4 | 878 | ``tests/unit/b12/878-login-fault-vs-network.test.mjs:1`` | anchor only | 真响应→结果映射，403/网络故障/主页 404 三路可判别 | ``assert.deepEqual(outcome, expected)`` | pass 2 / fail 0 |
| 5 | 881 | ``tests/unit/b12/881-same-artist-similarity-clusters.test.mjs:1`` | 接受相反结果并手填簇 | 真比较器必须 match；真 pair 事实→簇 [101,102] 排除 103；簇仓读回 | ``assert.deepEqual(clusters[0].members, [101,102])`` | pass 1 / fail 0 |
| 6 | 882 | ``tests/unit/b12/882-multi-page-status-isolation.test.mjs:1`` | 手填徽标状态 | 真库两页任务 p0 running→completed、p1 仍在途；p0 downloaded 有徽标，p1 无徽标 | ``assert.equal(badgeOf(p1), null)`` | pass 1 / fail 0 |
| 7 | 888 | ``tests/integration/b12/888-preview-detail-rotates.test.mjs:1`` | 只正则匹配旋转源码 | 真 Chrome 打开真预览，可见图 transform 0°→90°→180° | ``assert.equal(await angleOf(), 90/180)`` | pass 1 / fail 0 |
| 8 | 913 | ``tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs:1`` | 未返回瀑布流 | 真 Chrome 滚到 600→开预览→下一张索引变化→关闭后回瀑布流且 scrollY=600 | ``assert.notEqual(after,before) + assert.equal(scrollY,600)`` | pass 1 / fail 0 |
| 9 | 919 | ``tests/unit/b12/919-error-keeps-current-content.test.mjs:1`` | 比较空快照长度 | 3 张真卡冻结；失配 seek 失败后 items 精确保留，成功刷新 version+1 且 ID 不变 | ``assert.deepEqual(items.map(workId), [1,2,3])`` | pass 1 / fail 0 |

逐行判据：① 新断言是否对真实出面成立（不是对桩件）；② 反证点是否真能因重犯变红；③ 整改自测末行是否 fail 0。

声明：本清单由脚本从施工报告表格解析生成，未人工增删行；任何行缺失或改写即视为派单缺陷。
