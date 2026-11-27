# B06 M1 整改 J-2（R4-2 共灭划界）

| 处 | 改前（移走该问题→仍存活） | 改后（移走该问题→全部失效） | 结论 | 证据＝文件:行 | 一句话 |
|---|---|---|---|---|---|
| 服务端 sort-key | 问题＝展示来源＋排序；去排序，取源仍被下载／高清／仓储调用 | 问题＝排序；只剩秩与比较器，三者无排序外读者 | PASS | sort-key.js:11,18,27；display-source.js:12,18,25,31；order.js:6–7 | 取源/日期/ID 归展示来源模块。 |
| 前端 waterfall-model | 问题＝瀑布视图模型；去下载徽标，查询/锚点/身份/配色仍有调用 | 问题＝卡片面展示投影；三导出只服务卡片展示 | PASS | waterfall-model.js:10,19,28；WaterfallCard.vue:21；PreviewToolbar.vue:66；external-links.js:10 | 只剩来源行、展示位与下载角标。 |

移出落点：请求参数 `request-query.js:6,13`；页首锚点并入 `view-anchor.js:9`（与 :14 同失效单元）；卡片身份 `card-identity.js:5`；配色 `foreground-color.js:18`。消费方随迁：`page-navigation.js:4`、`WaterfallPage.vue:83–85`、`WaterfallMasonry.vue:32`、`preview-model.js:7`、`CardActions.vue:36`。

定向：`tests/unit/waterfall`＋`688` 两条守卫＋相关集成 → tests 166 / pass 166 / fail 0；`CODE_COUNT=0`。

跨批：`download/card-resolver.js:7`、`preview/hd.js:11` 仅 import 路径与注释随展示来源迁出，无逻辑改动，请主控收口时确认授权。

B06_M1_FIX_J2: DONE 2 / PARTIAL 0
