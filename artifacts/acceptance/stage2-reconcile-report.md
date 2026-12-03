# Stage-2 终局对账执行报告

最终同步的源码基线为 `861b8bb`。初轮对账与 r1／r2 门禁记录对应 `bc21caf`。原件 536 行和后发 19 行逐项对应。工作副本只改四个验收字段。

## 矩阵分布

| 范围 | 已实现 | 未实现 | 不涉及 | 合计 |
| --- | ---: | ---: | ---: | ---: |
| G-CAND | 409 | 121 | 6 | 536 |
| SUP／REQ | 19 | 0 | 0 | 19 |
| 合计 | 428 | 121 | 6 | 555 |

验收矩阵使用原始 G 主行。重复登记的跨域 seq 仍保留在其所属批次。每条「已实现」列出当前源码坐标和可执行的测试文件或用例坐标。保留部分实现的行只以有效义务段的完整证据升级。六条按适用范围记「不涉及」，依据逐条列于明细。

## 跨批结转与批次账

| 批次 | 已实现 | 待依赖 | 未实现 | 不涉及 | 本轮更新 seq |
| --- | ---: | ---: | ---: | ---: | --- |
| B00 | 0 | 0 | 1 | 16 | 已有账证一致 |
| B01 | 0 | 0 | 9 | 1 | 已有账证一致 |
| B02 | 27 | 9 | 35 | 4 | 65, 102, 604, 609, 610, 611, 613 |
| B03 | 83 | 32 | 81 | 0 | 45, 74, 120, 121, 123, 465, 481, 482, 483, 487, 488, 489, 494, 495, 496, 499, 505, 511；最终同步 45, 552 |
| B04 | 282 | 33 | 0 | 0 | 138, 197, 198, 199, 200, 201, 202, 204, 205, 206, 207, 209, 210, 248, 254, 258, 259, 314, 320, 433, 435, 453, 455, 622, 625, 629, 1018, 1033, 1092, 1108 |
| B05 | 109 | 33 | 9 | 2 | 4, 6, 19, 20, 24, 36, 38, 47, 57, 75, 106, 108, 109, 110, 114, 115, 130, 456, 458, 640, 645, 648, 651, 653, 654, 668, 669, 672, 696, 1073；最终同步 2, 5, 24, 32, 36, 38, 41, 57, 643, 653, 654, 666, 667, 668, 669, 671, 672, 677, 682, 696 |
| B06 | 74 | 1 | 1 | 0 | 69, 87；最终同步 71, 87 |
| B07 | 51 | 0 | 0 | 1 | 已有账证一致 |
| B08 | 23 | 0 | 1 | 0 | 105, 1053, 1054, 1089 |
| B09 | 5 | 0 | 0 | 0 | 已有账证一致 |
| B10 | 16 | 1 | 2 | 0 | 514, 515, 516, 532, 533 |
| B11 | 14 | 2 | 0 | 0 | 1039, 1080 |
| B12 | 158 | 3 | 0 | 1 | 835, 951；最终同步 896（R-12，已在原批次账登记） |

- CLOSING-1 的标签重访、配置自然生效、日期、重扫读面、有效 Pixiv 详情、封面配对以及通知生命周期已按当前运行路径更新。465 的真实低频分组及 1053 的 A09 后端已单列部分证据，缺口见下。独立审核链见 [CLOSING-1 r5](../closing-1/review-r5.md) 和 [r1 W-02](../closing-1/review-r1.md)。
- CLOSING-2 的 314、622、625、640、653、654、669、672、835 和 951 已核对当前用例。后发 SUP-01、02、11、13 与其他后发行更新在矩阵，原批次账维持 1120 条规则编号集合。独立审核链见 [CLOSING-2 r7](../closing-2/review-r7.md) 和 [r5](../closing-2/review-r5.md)。

### 矩阵外仍有本次指定缺口

| seq | 批次 | 证据边界 |
| --- | --- | --- |
| 830 | B12 | 主页链接仍有来源证据依赖 @B02，完整跳转缺统一可跑证据。 |
| 842 | B12 | K 独立账号与真实 403 可用性验收依赖 @B02。 |
| 958 | B12 | K 正式启用与作品来源接入依赖 @B02，403 可用性验收尚缺。 |
| 1053 | B08 | A09 后端真实恢复通知已实现，损坏模式 UI 当前只挂载恢复页，整条 F13 显示义务缺浏览器证据（CLOSING-1 r1 W-02）。 |

## 最终同步的审核证据

| 裁决 | 入账与通过的证据 |
| --- | --- |
| GM-114 | G-CAND-29／41／43／50／62／93 与 B03 seq 45、B05 seq 24／36／38／57／696、B06 seq 87 均为「已实现」。右键入口见 `src/web/waterfall/CardContextMenu.vue:18`。单卡与多页分别由 `tests/e2e/waterfall/waterfall.spec.js:202` 和 `tests/e2e/waterfall/24-paging.spec.js:129` 验证响应及 Explorer 参数。保留各行内置预览、复制入口缺席等证据。[CLOSING-3 r2](../closing-3/gm114-review-r2.md) · [CLOSING-4 r4](../closing-4/ui-align-review-r4.md) |
| R-12 | B12 seq 896（PF-068）按用户「不会有这个问题，忽略」记「不涉及」。该 seq 属批次账，555 行矩阵的原始行集不增加。[裁决](../B12/rulings.md) |
| R-13 | `tests/e2e/shell/654-r13-topbar.spec.js:4` 验证顶栏计数、画师胶囊及选择联动。`tests/e2e/waterfall/r13-visual-alignment.spec.js:11`、同文件第 81、212 行验证横向等高排版、设置抽屉、封面按钮与档位、Y 站详情布局及配色、无内容回链时的 Y 作品页打开。CLOSING-4 r4 Chrome 逐例日志确认曾失败的旋转覆盖层及预览同源旋转用例通过，G-CAND-37 与 REQ-D019-1 据此同步为「已实现」。[CLOSING-4 r4](../closing-4/ui-align-review-r4.md) |
| R-14 | B05 seq 643 及相关展示账按图片及标签默认 Y > P > D 更新。G-CAND-77 与 B06 seq 71 补入下载从图片维读取优先序的落点。锚点为 `src/server/platform/source-priority-defaults.js:2-8`、`tests/unit/platform/priority.test.js:81` 和 `tests/integration/waterfall/sort-key.test.js:5`。[CLOSING-4 r2](../closing-4/ui-align-review-r2.md) · [r4](../closing-4/ui-align-review-r4.md) |
| R-15 | G-CAND-02／05 与 B05 seq 2／5 增加 `tests/e2e/waterfall/tag-display.spec.js:205`，验证 Pixiv 标签编码地址在新标签打开。G-CAND-05 的画师主页验收缺口仍见明细。[CLOSING-4 r2](../closing-4/ui-align-review-r2.md) · [r4](../closing-4/ui-align-review-r4.md) |
| R-16 | B05 seq 653 补入筛选重建后保留红色失败角标的真实组合根用例 `tests/e2e/waterfall/r16-status-colors.spec.js:150`。同文件第 38 行验证进程态黄，`tests/e2e/waterfall/waterfall.spec.js:220` 验证绿色「已保存」，`tests/e2e/waterfall/cluster.spec.js:19` 验证封面簇数量角标，B05 seq 677／682 同步该用例。浏览器复核确认页面无右下汇总框。[CLOSING-4 r2](../closing-4/ui-align-review-r2.md) · [r3](../closing-4/ui-align-review-r3.md) · [r4](../closing-4/ui-align-review-r4.md) |
| D 站标签分类 | G-CAND-46 与 B05 seq 41／668 补 `src/server/platform/adapters/danbooru.js:15`、`tests/integration/platform/41-danbooru-tag-types.test.mjs:6` 和 `tests/e2e/waterfall/r13-visual-alignment.spec.js:150`。本地 HTTP 验证原文和原生类别，Chrome 经真实入库验证详情配色、译文及原来源标识。[CLOSING-5](../closing-5/danbooru-tags-review.md) |

## 失效路径清单

初轮缺口清单登记批次账 44 行、矩阵 20 行。重复出现的同一旧路径在同一行合并显示。旧路径按完整文件名比较，避免把已有 JSON 路径误计作 JS 残留。

| 台账 | 规则／seq | 原记录路径 | 可回查位置／本轮处置 |
| --- | --- | --- | --- |
| B05 | G-CAND-04／4 | `src/server/waterfall/prefs.js` | `src/server/platform/ui-pref-catalog.js:90`，本轮更新 |
| B05 | G-CAND-46／41 | `src/server/tag-cn.js` | `src/server/tag-cn.json`，基线已更新 |
| B06 | G-CAND-75／69 | `src/web/shell/SettingsDialog.vue` | `src/web/shell/SettingsDrawer.vue:75`，本轮更新 |
| B05 | G-CAND-81／75 | `src/server/waterfall/prefs.js` | `src/server/platform/ui-pref-catalog.js:99`，本轮更新 |
| B03 | G-CAND-182／174 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B03 | G-CAND-183／175 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B03 | G-CAND-184／176 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B03 | G-CAND-185／177 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B03 | G-CAND-186／178 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B03 | G-CAND-187／179 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B03 | G-CAND-188／180 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B03 | G-CAND-189／181 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B03 | G-CAND-190／182 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B03 | G-CAND-191／183 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B04 | G-CAND-267／254 | `src/web/shell/AppBar.vue` | `src/web/shell/topbar-model.js:8`，本轮更新 |
| B04 | G-CAND-271／258 | `src/web/dashboard/DashboardPage.vue/PortCard.vue` | `src/web/dashboard/DashboardPage.vue:1；src/web/dashboard/PortCard.vue:1`，本轮更新 |
| B04 | G-CAND-368／354 | `src/server/pinyin-table.js` | `src/server/pinyin-table.json`，基线已更新 |
| B04 | G-CAND-406／389 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B04 | G-CAND-434／417 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B04 | G-CAND-435／418 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B04 | G-CAND-436／419 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B04 | G-CAND-476／455 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，基线已更新 |
| B03 | G-CAND-486／465 | `artifacts/B02/fill.js` | `artifacts/B02/fill.json`，基线已更新 |
| B03 | G-CAND-493／472 | `artifacts/B02/fill.js` | `artifacts/B02/fill.json`，基线已更新 |
| B03 | G-CAND-502／481 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-confirm.test.js:28`，本轮更新 |
| B03 | G-CAND-503／482 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-correct.test.js:11`，本轮更新 |
| B03 | G-CAND-504／483 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-correct.test.js:37`，本轮更新 |
| B03 | G-CAND-508／487 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-confirm.test.js:78`，本轮更新 |
| B03 | G-CAND-509／488 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-correct.test.js:79`，本轮更新 |
| B03 | G-CAND-510／489 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-confirm.test.js:96`，本轮更新 |
| B03 | G-CAND-515／494 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-gate.test.js:77`，本轮更新 |
| B03 | G-CAND-516／495 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-gate.test.js:51`，本轮更新 |
| B03 | G-CAND-517／496 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-confirm.test.js:126`，本轮更新 |
| B03 | G-CAND-520／499 | `tests/e2e/review-workbench.spec.js` | `tests/e2e/review-workbench-list.spec.js:23`，本轮更新 |
| B03 | G-CAND-521／500 | `artifacts/B02/fill.js` | `artifacts/B02/fill.json`，基线已更新 |
| B03 | G-CAND-522／501 | `artifacts/B02/fill.js` | `artifacts/B02/fill.json`，基线已更新 |
| B05 | GM-026／645 | `src/web/waterfall/waterfall-model.js` | `src/web/waterfall/download-badge.js:8`，本轮更新 |
| B05 | GM-026／645 | `tests/unit/waterfall/waterfall-model.test.js` | `tests/unit/waterfall/filter.test.js:12`，本轮更新 |
| B05 | GM-043／648 | `src/server/waterfall/prefs.js` | `src/server/platform/ui-pref-catalog.js:84`，本轮更新 |
| B05 | GM-052／651 | `src/server/waterfall/prefs.js` | `src/server/platform/ui-pref-catalog.js:99`，本轮更新 |
| B05 | GM-217／668 | `src/web/waterfall/waterfall-model.js` | `src/web/waterfall/source-display.js:16`，本轮更新 |
| B05 | GM-217／668 | `tests/unit/waterfall/waterfall-model.test.js` | `tests/unit/waterfall/668-display-source-authority.test.js:40`，本轮更新 |
| B04 | F17-S04-CONTENT-C04／1018 | `src/web/shell/AppBar.vue` | `src/web/shell/topbar-model.js:8`，本轮更新 |
| B05 | RUN-07／1073 | `src/server/waterfall/prefs.js` | `src/server/platform/ui-pref-catalog.js:99`，本轮更新 |
| B04 | S04／1092 | `src/web/shell/AppBar.vue` | `src/web/shell/topbar-model.js:8`，本轮更新 |
| B04 | S14／1108 | `src/web/shell/AppBar.vue` | `src/web/shell/topbar-model.js:8`，本轮更新 |
| 矩阵 | G-CAND-182 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，已回填 |
| 矩阵 | G-CAND-183 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，已回填 |
| 矩阵 | G-CAND-184 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，已回填 |
| 矩阵 | G-CAND-185 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，已回填 |
| 矩阵 | G-CAND-186 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，已回填 |
| 矩阵 | G-CAND-187 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，已回填 |
| 矩阵 | G-CAND-188 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，已回填 |
| 矩阵 | G-CAND-189 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，已回填 |
| 矩阵 | G-CAND-190 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，已回填 |
| 矩阵 | G-CAND-191 | `src/web/shell/tokens.js` | `src/web/shell/tokens.json`，已回填 |
| 矩阵 | G-CAND-493 | `artifacts/B02/fill.js` | `artifacts/B02/fill.json`；当前矩阵采用本行有效锚点 |
| 矩阵 | G-CAND-502 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-confirm.test.js:28`，已回填 |
| 矩阵 | G-CAND-503 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-correct.test.js:11`，已回填 |
| 矩阵 | G-CAND-504 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-correct.test.js:37`，已回填 |
| 矩阵 | G-CAND-508 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-confirm.test.js:78`，已回填 |
| 矩阵 | G-CAND-509 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-correct.test.js:79`，已回填 |
| 矩阵 | G-CAND-510 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-confirm.test.js:96`，已回填 |
| 矩阵 | G-CAND-515 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-gate.test.js:77`，已回填 |
| 矩阵 | G-CAND-516 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-gate.test.js:51`，已回填 |
| 矩阵 | G-CAND-517 | `tests/integration/attribution/decisions.test.js` | `tests/integration/attribution/decisions-confirm.test.js:126`，已回填 |

## 独立审核 r1 历史整改明细

| 阻断 | 整改及证据 |
| --- | --- |
| F-01 | G-CAND-266 改为「未实现」。延期登记第 37–45 行保留 `OPEN_DEFERRED`，缺真实应用区域逐项复检。B04 seq 253 的阶段延期登记仍有证据。 |
| F-02 | G-CAND-456 与 B04 seq 435 回指成果页。`tests/e2e/dashboard/results-kpi.spec.js:20-38` 从 `tests/e2e/dashboard/results-kpi.spec.js:22` 读取三张成果卡并断言卡位与布局，第 40 行用例断言服务端顺序消费，`tests/integration/crawl/counters-settlement.test.js:273` 验证整批独立统计。生产渲染见 `src/web/dashboard/BatchKpiCards.vue:53`。 |
| F-03 | 六条矩阵义务与 B05 seq 696 均记「未实现」。独立审核复现单卡／多页 p1 定位失败。诊断为同一本地文件补入 `versionId` 后，请求由 404、零次启动变为 200、一次启动。保留带版本关联的端点集成证据。 |
| F-04 | B10 seq 532 恢复「待依赖」及 `depends: ["B06","B12"]`，G-CAND-553 改为「未实现」。抽屉显示样本图待封面样本变体供货接入，见 `src/web/shell/SettingsDrawer.vue:37`。 |
| F-05 | G-CAND-474、476 改为「已实现」。独立审核复跑通过 `tests/e2e/dashboard/results-kpi.spec.js:224`，明暗主题与 1280／420 px 的四种组合均确认 1px 内线和更明显的共享外框。实现见 `src/web/dashboard/BatchKpiCards.vue:80,140-161` 与 `src/web/dashboard/DashboardPage.vue:78`。 |

## 独立审核 r2 历史整改明细

| 项目 | 批次账调整 |
| --- | --- |
| F-03 | B05 seq 36、38、57 记为「未实现」。Chrome 单卡及多页 p1 定位夹具的本地文件缺少 `versionId` 关联，完整定位义务仍缺浏览器运行证据。B03 seq 45、B06 seq 87 记为「待依赖」，指向 B05 seq 696。终局矩阵五行仍为「未实现」。 |
| F-05 | B04 seq 453、455 的运行锚点同步到 `tests/e2e/dashboard/results-kpi.spec.js:224`。独立审核 r2 已复跑确认该处为共享外框与内部细线用例。 |

## 未实现及不涉及明细

| 规则 | 批次及 seq | 状态 | 尚缺义务或适用依据 |
| --- | --- | --- | --- |
| G-CAND-03 | B03／3 | 未实现 | 已有已核实账号按钮。第一阶段主页权威字段依赖 @B02，须核对 P/Y/D 各自真实跳转并保留错误状态边界。 见 B03 批次账 seq 3。 |
| G-CAND-05 | B05／5 | 未实现 | 多图 URL 清单缺席、单图下载及备份已各有用例。保留段仍包含已核实画师主页直达，随 seq 3 的跨平台真实跳转验收。 见 B05 批次账 seq 5。 |
| G-CAND-08 | B11／8 | 未实现 | 负向外站连线边界有守卫。保留已核实来源主页直达的完整义务仍随 seq 3、830 取证。 见 B11 批次账 seq 8。 |
| G-CAND-09 | B02／9 | 未实现 | K 的可靠账号／作品访问、持久化失败诊断及受限后的恢复仍缺正式接入验收。 见 B02 批次账 seq 9。 |
| G-CAND-14 | B03／10 | 未实现 | 画师名称及别名读取已接通。账号主页真实定位链须补 P/Y/D 逐来源证据。 见 B03 批次账 seq 10。 |
| G-CAND-31 | B03／26 | 未实现 | 悬停别名可见。仍缺真实改名时间线和名称历史持久审计的闭环证据。 见 B03 批次账 seq 26。 |
| G-CAND-54 | B02／49 | 未实现 | 保留段未全交付：S06-B 自动网络自愈的线路验证与切换（network-health.js verifyLine/pickHealthyLine）无生产调用方（verify-readers：TEST_ONLY），仅 isLineFault 经 port-pool.js:261 进入生产换口判定——「自动切换、失败安全回退」未接入运行期（见 seq 1094 同判）；保留面不全 → 未实现 见 B02 批次账 seq 49。 |
| G-CAND-65 | B02／60 | 未实现 | 存在来源注册与状态验证构件。真实验收、用户关闭及运行态切换仍需一起验证。 见 B02 批次账 seq 60。 |
| G-CAND-78 | B03／72 | 未实现 | 改名历史保留和可恢复别名的真实用户入口仍缺运行证据。 见 B03 批次账 seq 72。 |
| G-CAND-82 | B02／76 | 未实现 | 配置和测试夹具已支持已验 source 加入顺序。正式新来源登记、验收与生产可用状态链仍待取证。 见 B02 批次账 seq 76。 |
| G-CAND-86 | B06／80 | 未实现 | 原字节保存、高清预览、封面及相似度的静态 JXL 全链缺少可跑证据。 见 B06 批次账 seq 80。 |
| G-CAND-94 | B02／88 | 未实现 | 自定义域校验构件存在。实际用户主动登记、验收与正式启用的入口尚缺完链证据。 见 B02 批次账 seq 88。 |
| G-CAND-96 | B02／90 | 未实现 | 已验证启动查新登录失效归属及刷新状态。完整验收还需同时覆盖缓存先显、每稳定账号和授权出口隔离及已锁定的恢复链。 见 B02 批次账 seq 90。 |
| G-CAND-98 | B02／92 | 未实现 | 端口候选、备用及失败规则有单测。元数据、封面、高清和正式下载四类在真实组合根共享及备用上限需要统一取证。 见 B02 批次账 seq 92。 |
| G-CAND-99 | B02／93 | 未实现 | 端口池槽位有单测。封面、高清和原图传输的真实三路共池上限需要联合运行证据。 见 B02 批次账 seq 93。 |
| G-CAND-100 | B02／94 | 未实现 | 端口分配优先级有单测。前台详情与正式下载公平性须在真实消费链同时验证。 见 B02 批次账 seq 94。 |
| G-CAND-101 | B02／95 | 未实现 | 普通高清取图已实现。原件要求的直通和离场专用 LIFO 请求面未找到完整运行证据。 见 B02 批次账 seq 95。 |
| G-CAND-102 | B02／96 | 未实现 | 现有高清取图有缓存。离场专用队列与普通每口三个槽位独立计账未获证。 见 B02 批次账 seq 96。 |
| G-CAND-103 | B02／97 | 未实现 | 现有缓存支持请求复用。离场 LIFO 队列独立并行预算和已开始请求继续运行未获证。 见 B02 批次账 seq 97。 |
| G-CAND-104 | B02／98 | 未实现 | 缓存重试行为可跑。离场队列以最后入队者为先且无例外的义务未获证。 见 B02 批次账 seq 98。 |
| G-CAND-105 | B02／99 | 未实现 | 预览缓存以作品及具体页区分。仅实际打开且尚未完成的页入专用 LIFO 队列未获证。 见 B02 批次账 seq 99。 |
| G-CAND-106 | B02／100 | 未实现 | 专用 LIFO 队列与退出清空的生命周期缺运行证据。 见 B02 批次账 seq 100。 |
| G-CAND-107 | B02／101 | 未实现 | 已验证写入后 24 小时失效、命中不续期。安全回收使用中对象以及正式文件隔离仍需合并取证。 见 B02 批次账 seq 101。 |
| G-CAND-109 | B02／103 | 未实现 | 普通缓存断开后后台继续有集成测试。应用退出时离场队列及尚未完成字节安全丢弃缺实测。 见 B02 批次账 seq 103。 |
| G-CAND-110 | B02／104 | 未实现 | 重复取已缓存高清不触上游已测。跨授权作用域及版本变化后的隔离或失效缺完整证据。 见 B02 批次账 seq 104。 |
| G-CAND-118 | B05／111 | 未实现 | 二审全量 r1 通过。证据：E/page-input「111/996」不改筛选、两页不相交（归属 @B08 @B12） 见 B05 批次账 seq 111。 |
| G-CAND-119 | B05／112 | 未实现 | 未交付段「F13 通知保持（归属 @B06 @B08 @B12） 见 B05 批次账 seq 112。 |
| G-CAND-127 | B03／120 | 未实现 | 真实重扫读面已接线，常态背景与状态同列有浏览器用例。暗色状态并存、异常优先和可读性仍需独立浏览器证据。 见 B03 批次账 seq 120。 |
| G-CAND-128 | B03／121 | 未实现 | 真实进度和错误文本已接到实际任务及故障读面。仍缺完整同报错、无授权反例及深色覆盖的合并运行证据。 见 B03 批次账 seq 121。 |
| G-CAND-129 | B03／122 | 未实现 | 整改 r5 改判：未实现——暗色滑块配色段未闭合：原文（G_CURRENT_EFFECTIVE_CLEAN.json:792）明写「深色背景#252525、常态#434B55、悬停#697583」，而 FastScroll.vue:76-77 恒绑 `FS.thumb.light`／`FS.thumb.lightHover`，全 【批次账锚点】 无暗色消费方 见 B03 批次账 seq 122。 |
| G-CAND-130 | B03／123 | 未实现 | 已执行轮次有实际任务关联，排队未建任务时目标为 null。无任务或多候选分支未证明精确进入同一任务详情。 见 B03 批次账 seq 123。 |
| G-CAND-131 | B05／124 | 不涉及 | （不涉及：无本批运行功能落点）；M5 seq 表（30 seq：124/125 不涉及） 原件 G-CAND-131。 见 B05 批次账 seq 124。 |
| G-CAND-132 | B05／125 | 不涉及 | （不涉及：无本批运行功能落点）；M5 seq 表（30 seq：124/125 不涉及） 原件 G-CAND-132。 见 B05 批次账 seq 125。 |
| G-CAND-135 | B05／128 | 未实现 | 二审全量 r1 通过·依赖子段（O-07 观察挂账）。证据：E/theme 3 例（顶栏/侧栏/来源管理/日志同色、重载仍暗、暗色无亮块）＋U/theme-state 4 例＋E/account-buttons-visual 180/183（#A54438/#66509B 深色保持，触发面 topbar-theme）。缺：F13 提醒宿主（义务子句）→ @B08（归属 @B08） 见 B05 批次账 seq 128。 |
| G-CAND-142 | B04／135 | 未实现 | 窗口与事件计数投影已接线。仍缺真实 Y 来源固定本轮边界、游标和状态三项同屏证据。 见 B04 批次账 seq 135。 |
| G-CAND-143 | B04／136 | 未实现 | 检查数及保留数已有投影。仍需证明同一真实 Y 轮次在跨源去重及失败恢复时独立显示。 见 B04 批次账 seq 136。 |
| G-CAND-144 | B04／137 | 未实现 | 已有 P 来源读面。缺真实候选总数、处理位置与遍历状态同屏且按来源识别的完整用例。 见 B04 批次账 seq 137。 |
| G-CAND-146 | B04／139 | 未实现 | 需验证 P 可用状态各合法值与可靠证据、原因和核对时点成组进入页面。 见 B04 批次账 seq 139。 |
| G-CAND-147 | B04／140 | 未实现 | 需验证 P 失效影响范围及后续授权处理提示与真实状态相符。 见 B04 批次账 seq 140。 |
| G-CAND-148 | B04／141 | 未实现 | 需验证同一画师多 UID 的实际访问状态独立显示以及列表 404 不被解释成全账号注销。 见 B04 批次账 seq 141。 |
| G-CAND-149 | B04／142 | 未实现 | 逐 UID 不加候选数还须验证画师聚合候选和新增统计完整保留。 见 B04 批次账 seq 142。 |
| G-CAND-151 | B03／144 | 未实现 | r6 / B12 已登记移交）'（tests/ 内 seq 命名用例共 6 例）；(b) @B02 交付真实主页 URL 结构（来源适配与网络），@B12 功能清单回扫（main.js 注释「144（B12 已登记移交）：读取面不再拼装主页 URL，组合根不再向其传平台 origin」已登记移交）（归属 B02 B12） 见 B03 批次账 seq 144。 |
| G-CAND-152 | B03／145 | 未实现 | 人工停用隐藏按钮及人工恢复可跑。自动探活重入及 1／2／4 月节奏没有覆盖到真实定时入口。 见 B03 批次账 seq 145。 |
| G-CAND-153 | B03／146 | 未实现 | 未实现：②「探活仅检查同一已保存身份的账号真实主页……核实恢复成功后按G152同账号按钮自动重新显示、无额外提示」＝探活运行段无生产入口：createProbeRunner 仅 account-health/routes.js:12 构造（:13 进 services 返回，全 src 无 runProbe/deliverResult 生产调用；路由 handler 只走 commitAction 人工链），recordTrusted404 唯一生产调用在 probe-runner.js:51——与 seq 166（G174 已判未实现）为同一断点 见 B03 批次账 seq 146。 |
| G-CAND-155 | B03／148 | 未实现 | 全 src/ 无 setInterval/cron 探活调度），profile.js 同链 0，按 r7 口径 0 生产调用方一律改判未实现 见 B03 批次账 seq 148。 |
| G-CAND-156 | B03／149 | 未实现 | 回填整改 r7(2026-11-09)：承载符号 classifyObservation（probe-verdict.js:8）生产调用链 0（同 148），按 r7 口径 0 生产调用方一律改判未实现 见 B03 批次账 seq 149。 |
| G-CAND-157 | B03／150 | 未实现 | 离线补检算法有单测。需要应用重启后实际只发一轮补检，并以真实补检时点排定下一次。 见 B03 批次账 seq 150。 |
| G-CAND-158 | B03／151 | 未实现 | 回填整改 r7(2026-11-09)：承载符号 parseRetryAfterMs/planAfterVerdict 的 Retry-After 路径（【批次账锚点】:84）仅 probe-runner 引用，生产调用链 0，按 r7 口径 0 生产调用方一律改判未实现；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 151。 |
| G-CAND-159 | B03／152 | 未实现 | 回填整改 r7(2026-11-09)：承载符号 classifyObservation（probe-verdict.js:8）生产调用链 0（同 148），按 r7 口径 0 生产调用方一律改判未实现；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 152。 |
| G-CAND-160 | B03／153 | 未实现 | 仅单独调未接入的 planAfterCatchup 才得 stage=3／nextDay=360，planAfterCatchup 生产调用方 0 见 B03 批次账 seq 153。 |
| G-CAND-162 | B03／155 | 未实现 | 09_需求补全与用户裁决/当前仍待核实的需求缺口.md 第 2 行把平台实际 UID、主页路径、官方跳转取证列为待验证事实【批次账锚点】 '155 同一官方域名内合法跳转允许，跨域名迁移保持不确定（真实 302）'（tests/ 内 seq 命名用例共 5 例）；回填整改 r7(2026-11-09)：承载符号 classifyObservation（probe-verdict.js:8）生产调用链 0（同 148），按 r7 口径 0 生产调用方一律改判未实现 见 B03 批次账 seq 155。 |
| G-CAND-163 | B03／156 | 未实现 | 回填整改 r7(2026-11-09)：承载符号 classifyObservation（probe-verdict.js:8）生产调用链 0（同 148），按 r7 口径 0 生产调用方一律改判未实现；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 156。 |
| G-CAND-164 | B03／157 | 未实现 | 回填整改 r7(2026-11-09)：承载符号 classifyObservation（probe-verdict.js:8）生产调用链 0（同 148），按 r7 口径 0 生产调用方一律改判未实现；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 157。 |
| G-CAND-165 | B03／158 | 未实现 | 各平台按自身真实主页地址/官方 URL 结构识别未落地（【批次账锚点】 自造同一主页路径模板、:22 同构解析器套用全部平台、:8 注明真实平台规则待补），该细则为原件 PENDING 项，移交 B02（notes[18](1)）；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 158。 |
| G-CAND-166 | B03／159 | 未实现 | 回填整改 r7(2026-11-09)：「旧队列失效+在途不作数」的作废判定承载符号 applyProbeResult（【批次账锚点】）仅 probe-runner 引用，生产调用链 0（decideAction 的版本推进/pending 清零 :29-30 已生产，但本条 distinctive 行为在作废侧），按 r7 口径 0 生产调用方一律改判未实现；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 159。 |
| G-CAND-167 | B03／160 | 未实现 | 回填整改 r7(2026-11-09)：作废审计承载符号 applyProbeResult（human-actions.js:54，audit 组装 :59-67）生产调用链 0（同 159），按 r7 口径 0 生产调用方一律改判未实现；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 160。 |
| G-CAND-170 | B03／163 | 未实现 | 未实现：②「此账号以后再次出现新的、与其身份可靠绑定并符合现行规则的404故障时，仍须通过原F13/已Locked账号故障处理路径重新进入处理区」＝新可信 404 的生产写入入口缺段：recordTrusted404 唯一生产调用在 probe-runner.js:51，runner（createProbeRunner routes.js:12）全 src 无生产调用方；②为本批内部缺段（§6.1(c) 不成立）→ 未实现 见 B03 批次账 seq 163。 |
| G-CAND-172 | B03／164 | 未实现 | 回填整改 r7(2026-11-09)：「人工新停用优先于旧恢复结果」承载符号 applyProbeResult/recoverByProbe（human-actions.js:54/:85）生产调用链 0（同 159），按 r7 口径 0 生产调用方一律改判未实现；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 164。 |
| G-CAND-173 | B03／165 | 未实现 | 回填整改 r7(2026-11-09)：承载符号 recoverByProbe（human-actions.js:85）仅 probe-runner 引用，生产调用链 0，按 r7 口径 0 生产调用方一律改判未实现；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 165。 |
| G-CAND-174 | B03／166 | 未实现 | 写入链无生产调用方：recordTrusted404（faults.js:24）唯一调用点在 probe-runner.js:51，而 createProbeRunner 仅在 account-health/routes.js:12 构造、runProbe/deliverResult 无生产调用方（全 src/ grep 仅 probe-runner.js 内部 :65/:23/:81 定义与内部调用）；原件 G-CAND-174 要求写入进入既有 F13 处理路径 → §6.1(b) 不成立 → 未实现（2026-11-10 整改 r4 撤销「待依赖 @B04、@B08」） 见 B03 批次账 seq 166。 |
| G-CAND-175 | B03／167 | 未实现 | 回填整改 r7(2026-11-09)：24 小时保护门承载符号 autoCheckPaused（human-actions.js:94，withinCooldown:103 同链）仅 probe-runner 引用，生产调用链 0，按 r7 口径 0 生产调用方一律改判未实现；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 167。 |
| G-CAND-176 | B03／168 | 未实现 | 回填整改 r7(2026-11-09)：迟到结果作废标记承载符号 applyProbeResult（human-actions.js:54）生产调用链 0（同 159），按 r7 口径 0 生产调用方一律改判未实现；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 168。 |
| G-CAND-177 | B03／169 | 未实现 | r10 改判（一审 r9 阻断 2）：(乙) 正向行为无生产调用方（24 小时冷却计算链 autoCheckPaused→withinCooldown 仅 probe-runner.js:68 runProbe 可达，runProbe 生产调用方 0），按判据 D「只有规格函数 + 单测而无生产调用方，不算 (乙) 成立」，不得判已实现；规格符号在册、运行期未接线：COOLDOWN_MS 【批次账锚点】、withinCooldown probe-plan.js:103、autoCheckPaused human-actions.js:94 见 B03 批次账 seq 169。 |
| G-CAND-179 | B03／171 | 未实现 | 回填整改 r7(2026-11-09)：24 小时保护适用面承载符号 autoCheckPaused（human-actions.js:94）生产调用链 0（同 167），按 r7 口径 0 生产调用方一律改判未实现；运行期接线（探活调度执行）未落地，(乙) 不成立 见 B03 批次账 seq 171。 |
| G-CAND-180 | B03／172 | 未实现 | (2) 错误文案/关联标色/计数的跨侧同步展示随 M5（界面未建）（归属 B08） 见 B03 批次账 seq 172。 |
| G-CAND-181 | B03／173 | 未实现 | 可信故障守卫有定向用例。多端口故障确认与实际 F13/侧栏暂不标红的贯通仍需证据。 见 B03 批次账 seq 173。 |
| G-CAND-192 | B03／184 | 未实现 | review_item.status 查询链真实存在（GET /api/review/items?subject= 按 subject_key 精确查询）但止于 ReviewWorkbench.locateByIssue 详细记录定位、未接入悬停提示；账号故障 subject_key=acct:… 无 review_item 投影（@B08 未建）按 subject 查得 notFound → 第三义务段未交付，按 BATCH_PLAN.md:245 段级最严整行记未实现（一审 E01 撤回升级、整改 r2 精确口径） 见 B03 批次账 seq 184。 |
| G-CAND-194 | B03／186 | 未实现 | 已验证待办减少后转到相邻画师。等长替换、读取失败和首位边界仍需证据完整覆盖。 见 B03 批次账 seq 186。 |
| G-CAND-195 | B03／187 | 未实现 | 未实现：②的「显示当前符合G150条件的实际画师数量……无符合画师时如实表示空结果，不虚构待办」（原件 :1220 尾段）在读取失败分支不成立——ArtistPanel.vue:470-471 `fetch('/api/review/items?status=open')` 对非 ok 响应返回 `{ items: [] }`，:473 `this.openSubjects = data.items.map(...)` 用空集覆盖真实集合 → 计数显示「待人工确认 0 位画师」，把「读取失败」伪装成「无符合画师」；本批内部缺段（§6.1(c) 不成立）→ 未实现 见 B03 批次账 seq 187。 |
| G-CAND-196 | B03／188 | 未实现 | 整改 r9（E04）撤销待依赖改判未实现：L02=B 最近新建待办优先排序为原件明写义务（:1226），左侧列表无该分支；未实现：「并按已定L02=B『最近新建人工待办优先』顺序调整」（原件 :1226）＝ArtistPanel.vue:216-220 sortedArtists 只有 default（原始序）与 name-desc/name-asc（名称比较器）两支，无待办优先分支 见 B03 批次账 seq 188。 |
| G-CAND-198 | B03／190 | 未实现 | 整改 r9（E06）撤销待依赖改判未实现：原件首段左侧定位是本批义务，不能记「等 B08」；用例 exception-filter 186/194 未覆盖等长成员替换与 viewing=首位场景 见 B03 批次账 seq 190。 |
| G-CAND-199 | B03／191 | 未实现 | M5 回填(2026-11-09)：义务①「新增数字＝本次真正新进入集合的不同画师数」②「已在集合内画师新增 2 待办不计、同一新画师多项只算 1 人」③「同主待办附加 404 历史不算新增」④「该数≠筛选内总人数/未读数」（乙）：计数只对 B08 提示卡有意义，本批 0 代码、0 生产调用链 → 按 BATCH_PLAN §6.1 条件 (b) 不成立判未实现（不写待依赖） 见 B03 批次账 seq 191。 |
| G-CAND-200 | B03／192 | 未实现 | 真实清零自动退出和五类快照已有 SUP-11 证据。未证明读取失败或迟到响应绝不会触发虚假清零。 见 B03 批次账 seq 192。 |
| G-CAND-201 | B03／193 | 未实现 | 未实现（两段）：①「只实时更新该画师的问题状态、行内提醒及L02=B的最近新建待办排序」（原件 :1256）——L02=B 排序分支不存在（ArtistPanel.vue:216-220 只有 default/name 两支，:473 重取不重排），与 seq 188 同一排序缺段（细节单处表示见 188，本行引用）；本批内部缺段 → 未实现 见 B03 批次账 seq 193。 |
| G-CAND-202 | B03／194 | 未实现 | 已验证按当前集合向相邻定位。原件的真正结项、末位及异步更新边界仍缺完整同场景证据。 见 B03 批次账 seq 194。 |
| G-CAND-203 | B03／195 | 未实现 | M5 回填(2026-11-09)：义务①「仅点击提示才定位、出现不自动跳转」②「多位新增先列名单供选择、选定才定位、不自动首位/不轮换」③「名单与该次新增事件关联、不混入既有异常、不重复列」④「点击不改勾选/不打开 F13/不启动处置/不影响右侧焦点」（乙）＝提示与点击链均不在本批，0 生产调用链 → 按 BATCH_PLAN §6.1 条件 (b) 不成立判未实现 见 B03 批次账 seq 195。 |
| G-CAND-204 | B03／196 | 未实现 | 真实清零后一次提示已验证。失败读取与回放不会误触自动退出的反例仍未完成。 见 B03 批次账 seq 196。 |
| G-CAND-211 | B04／203 | 未实现 | 页事实与有效详情已有独立来源。缺基本单 PID 详情与多页有效进度两套实时量共场景证据。 见 B04 批次账 seq 203。 |
| G-CAND-219 | B04／211 | 未实现 | 已有最近一轮及批次 KPI。抓取成果首页按 P 分别突出新增 PID 和实际图片张数仍缺独立页面证据。 见 B04 批次账 seq 211。 |
| G-CAND-264 | B04／252 | 未实现 | 浏览器未通过「252/254/258 壳负向：无独立大标题/副说明/徽标；页签不进顶栏；无手动重试控件」。 见 B04 批次账 seq 252。 |
| G-CAND-266 | B04／253 | 未实现 | S04 截图差异仍为 OPEN_DEFERRED。整体验收须在真实应用中逐项对照登记区域，目前缺复检结果。 见 B04 批次账 seq 253。 |
| G-CAND-267 | B04／254 | 未实现 | 浏览器未通过「252/254/258 壳负向：无独立大标题/副说明/徽标；页签不进顶栏；无手动重试控件」。 见 B04 批次账 seq 254。 |
| G-CAND-269 | B04／256 | 不涉及 | 本行裁定 S04 需求确认与审查的阶段顺序，属于工程过程义务。 原件 G-CAND-269。 见 B04 批次账 seq 256。 |
| G-CAND-270 | B04／257 | 不涉及 | 本行裁定功能确认阶段的预览交付边界，属于工程过程义务。 原件 G-CAND-270。 见 B04 批次账 seq 257。 |
| G-CAND-271 | B04／258 | 未实现 | 浏览器未通过「252/254/258 壳负向：无独立大标题/副说明/徽标；页签不进顶栏；无手动重试控件」。 见 B04 批次账 seq 258。 |
| G-CAND-279 | B04／265 | 不涉及 | 本行登记 S04 功能范围已确认，属于需求阶段裁决。 原件 G-CAND-279。 见 B04 批次账 seq 265。 |
| G-CAND-280 | B04／266 | 不涉及 | 本行登记 S04 暂定的四组讨论范围，最终界面由 G283/G284 单列验收。 原件 G-CAND-280。 见 B04 批次账 seq 266。 |
| G-CAND-415 | B04／398 | 未实现 | 浏览器未通过「398/399/406/416/417/418/419/429 限高最多完整 3 条、溢出常显细滑块、轨道恒预留 14px」。 见 B04 批次账 seq 398。 |
| G-CAND-416 | B04／399 | 未实现 | 浏览器未通过「398/399/406/416/417/418/419/429 限高最多完整 3 条、溢出常显细滑块、轨道恒预留 14px」。 见 B04 批次账 seq 399。 |
| G-CAND-433 | B04／416 | 未实现 | 浏览器未通过「398/399/406/416/417/418/419/429 限高最多完整 3 条、溢出常显细滑块、轨道恒预留 14px」。 见 B04 批次账 seq 416。 |
| G-CAND-434 | B04／417 | 未实现 | 浏览器未通过「398/399/406/416/417/418/419/429 限高最多完整 3 条、溢出常显细滑块、轨道恒预留 14px」。 见 B04 批次账 seq 417。 |
| G-CAND-435 | B04／418 | 未实现 | 浏览器未通过「398/399/406/416/417/418/419/429 限高最多完整 3 条、溢出常显细滑块、轨道恒预留 14px」。 见 B04 批次账 seq 418。 |
| G-CAND-436 | B04／419 | 未实现 | 浏览器未通过「398/399/406/416/417/418/419/429 限高最多完整 3 条、溢出常显细滑块、轨道恒预留 14px」。 见 B04 批次账 seq 419。 |
| G-CAND-450 | B04／429 | 未实现 | 浏览器未通过「398/399/406/416/417/418/419/429 限高最多完整 3 条、溢出常显细滑块、轨道恒预留 14px」。 见 B04 批次账 seq 429。 |
| G-CAND-477 | B05／456 | 未实现 | 快捷入口相邻断言实测预期差值 1，结果 0，串行复跑仍失败。 见 B05 批次账 seq 456。 |
| G-CAND-482 | B05／461 | 未实现 | 二审全量 r1 通过·依赖子段。证据：E/account-buttons-states「461」尺寸/位置/边框不变、不打开主页、离开恢复。缺：来源主页真实链接 → @B12。（归属 @B12） 见 B05 批次账 seq 461。 |
| G-CAND-484 | B05／463 | 未实现 | 二审全量 r1 通过·依赖子段。证据：E/account-buttons-states「463」亮度更低、布局不位移、松开恢复、无自动确认。缺：主页真实链接 → @B12。（归属 @B12） 见 B05 批次账 seq 463。 |
| G-CAND-485 | B05／464 | 未实现 | 未交付段「G151 左键打开已核实主页」归 @B12（归属 @B12） 见 B05 批次账 seq 464。 |
| G-CAND-486 | B03／465 | 未实现 | 真实低频账号分组已接通。已核实主页字段和浮层直接跳转缺完整运行证据（CLOSING-1 r1 W-02）。 见 B03 批次账 seq 465。 |
| G-CAND-487 | B03／466 | 未实现 | 已有每来源一项的隔离夹具。实际来源主页字段与低频账号的生产数据入口仍需整段验收。 见 B03 批次账 seq 466。 |
| G-CAND-488 | B03／467 | 未实现 | 已有浮层限高滚动端到端证据。低频来源实际启用和真实数据入口仍需整段验收。 见 B03 批次账 seq 467。 |
| G-CAND-489 | B03／468 | 未实现 | 已有浮层向上定位端到端证据。低频来源实际启用和真实数据入口仍需整段验收。 见 B03 批次账 seq 468。 |
| G-CAND-490 | B03／469 | 未实现 | 已有同入口和外部点击关闭的端到端证据。低频来源实际启用和真实数据入口仍需整段验收。 见 B03 批次账 seq 469。 |
| G-CAND-491 | B03／470 | 未实现 | 已有从真实画师 A 切换到 B 的单开行为测试。低频来源实际启用和真实数据入口仍需整段验收。 见 B03 批次账 seq 470。 |
| G-CAND-492 | B03／471 | 未实现 | 已有滚动重定位和离开视口关闭的测试。低频来源实际启用和真实数据入口仍需整段验收。 见 B03 批次账 seq 471。 |
| G-CAND-494 | B03／473 | 未实现 | M4 回填整改 r1（2026-11-09）：分段判定——第 1 段（归入主作者作品视图＋参与关联入口）＝乙型，写库链已交付、读面未交付；2026-11-09 主控裁定：完整功能承载方为本批自身，B05 共 153 条内无任何一条承载「按主作者归属渲染前台作品视图」，故不构成可回查的跨批依赖，不得判待依赖（指向自身批次不成立，二审 B-1）→ 整条不成立，撤销已实现，判未实现 见 B03 批次账 seq 473。 |
| G-CAND-495 | B03／474 | 未实现 | 缺段属本批内部义务、不属任何他批交付项（§6.1(c) 不成立）→ 整行未实现（2026-11-10 整改 r4 撤回 r2b 升级）；整行状态＝未实现，因原文第二段「社团出现条件」义务段未闭合 见 B03 批次账 seq 474。 |
| G-CAND-497 | B03／476 | 未实现 | societies.js:66-72 → repository.js:363-364 断点实读成立（evidence 参数在退出时无持久化路径），义务段「保留有证据的历史变化（含退出）」未闭合 → 整行改判未实现（本批内部缺段）；未实现：「保留**有证据的**历史变化」的退出半边——societies.js:66-72 leave 分支只调 repo.setRelationEnded(active.id, startedAt)，evidence 参数（:59 必填）在退出时无任何持久化路径 见 B03 批次账 seq 476。 |
| G-CAND-498 | B03／477 | 未实现 | 现有测试 societies.test.js:102 只验两类枚举与 ended 不判在任，未验退出证据留存 → 按 476 同型互斥口径改判未实现（本批内部缺段，§6.1(c)）；未实现：义务②「该历史必须按G497保留（有证据的历史变化）」的退出半边——societies.js:66-72 leave 分支只调 repo.setRelationEnded(active.id, startedAt)，evidence 参数在退出时无持久化路径（repository.js:363-364 只改 status/ended_at），与 seq 476 同一缺段（「确证的已退出」无证据可依）→ 按互 见 B03 批次账 seq 477。 |
| G-CAND-499 | B03／478 | 未实现 | 待核接收已可跑。由真实 F13 重要区卡片打开并定位同一待核记录需补贯通证据。 见 B03 批次账 seq 478。 |
| G-CAND-500 | B03／479 | 未实现 | M4 回填（2026-11-09）：乙——(b) 不成立（resolveArchiveTarget/societyWorksForArtist 在 src/ 内无生产调用方，仅单测/集成测试调用），不得判待依赖，维持未实现并登记：落盘执行消费归 B06（接缝登记见 m04-plan.3e99fd4f 卷 3 §9.1）、渲染验收随 B03 后续里程碑完成后本行才勾满（m04-plan-report-r5.md:39 明文）；落盘执行消费归 B06、视图渲染随 B03 后续里程碑——按 m04-plan-report-r5.md:39 约定 M4 收口不勾满，状态维持未实现 见 B03 批次账 seq 479。 |
| G-CAND-505 | B03／484 | 未实现 | 乙类（第 3 段）无生产调用链不成立 → 整条不成立，撤销已实现，判未实现；未交付：账号级继承读面——effectiveOwnership（【批次账锚点】，[选择] S4）读时派生规格在册、生产消费方 0（全 src 仅定义），继承判定在运行期无生产消费链 见 B03 批次账 seq 484。 |
| G-CAND-506 | B03／485 | 未实现 | 未实现：可审计链对 other_note 分支不成立——原件 :4453 第四段「应保留任务原文、AI建议、引用证据、人工确认者和实际处理结果/失败反馈的可审计链」：review.js:141-146 的 decision payload 只有 taskId/operator、before 只有旧 note/taskId，新备注原文 T 不在 decision 任何字段；本批内部缺段（§6.1(c) 不成立）→ 未实现 见 B03 批次账 seq 485。 |
| G-CAND-507 | B03／486 | 未实现 | 删除为主控裁定，属删除错误判断、非删证据）——首段即原文要求的前台不展示义务（瀑布流前台不能将 P 作品链接、P 作者归属或 P 图源标识展示为已确认正确图源），本批未交付；本条 plan 第 18 行虽记 B05（判定面本批取证），但 B05 共 153 条内无任何一条承载『按争议状态渲染前台展示』，故不构成可回查的跨批依赖，判未实现 见 B03 批次账 seq 486。 |
| G-CAND-512 | B03／491 | 未实现 | 未实现（两段）：①「应保留任务原文……可审计链」（原件 :4453 第四段）对 other_note 分支不成立——T 只存 ai_proposal.task_text、decision 无 T、撤销物理删除后不可恢复（同一缺段，细节单处表示见 seq 485，本行引用）；本批内部缺段 → 未实现 见 B03 批次账 seq 491。 |
| G-CAND-513 | B03／492 | 未实现 | 未实现：②③的备注写入半边＝备注保存链 routes.js:36 → review.js:459-465 editNote → repository.js:162-164 setItemNote 直接 UPDATE review_item SET note：无保存前值留存、无审计记录、无对应撤销入口（ReviewItem.vue:178 canUndo 依赖 latestDecision，备注保存不产生 decision）——原件 :4462「每次实际写入都需提供明确可发现的撤销路径」「撤销操作同样纳入审核日志」对备注写入不成立；本批内部缺段（§6.1(c) 不成立）→ 未实现 见 B03 批次账 seq 492。 |
| G-CAND-514 | B03／493 | 未实现 | 未实现：③「结合G512的AI建议人工确认、G513的选择即存及可靠撤销」＝G513 备注保存缺撤销/审计（同一缺段传导，细节单处表示见 seq 492）：本段要求的「选择即存及可靠撤销」未完整成立；③为本批内部缺段 → 未实现 见 B03 批次账 seq 493。 |
| G-CAND-520 | B03／499 | 未实现 | 工作台的精确深链和未找到退路已可跑。由同一 F13 待核提醒进入定位的真实入口缺完整证据。 见 B03 批次账 seq 499。 |
| G-CAND-521 | B03／500 | 未实现 | 源 seq 500｜目标 seq 76（G82）｜B02——引用未收口：B02 已完成的是规则对照表两审通过，【批次账锚点】 中 seq 76 的 status 仍为未实现（loc 写将来实现、ev 写 src/ 未建），SCHEDULE.md 的 B02 A 块 7 项均未勾选，故本条的新源接入与实机验收证据尚未取得，最终验收仍归 B02 收口时在其 【批次账锚点】 取证（归属 B02 B04） 见 B03 批次账 seq 500。 |
| G-CAND-522 | B03／501 | 未实现 | 源 seq 501｜目标 seq 76（G82）｜B02——引用未收口：B02 已完成的是规则对照表两审通过，【批次账锚点】 中 seq 76 的 status 仍为未实现（loc 写将来实现、ev 写 src/ 未建），SCHEDULE.md 的 B02 A 块 7 项均未勾选，故本条的新源接入与实机验收证据尚未取得，最终验收仍归 B02 收口时在其 【批次账锚点】 取证（归属 B02 B04） 见 B03 批次账 seq 501。 |
| G-CAND-528 | B03／507 | 未实现 | 单行省略和 title/aria 已验证。触摸等无悬停情况下读取完整真实姓名的运行取证仍缺。 见 B03 批次账 seq 507。 |
| G-CAND-534 | B03／513 | 未实现 | 添加来源的真实写入与主动查看有用例。新建画师成功时原滚动位置、筛选协调和唯一身份定位尚缺同一条链的验证。 见 B03 批次账 seq 513。 |
| G-CAND-536 | B10／515 | 未实现 | 保存事务及回滚已运行。取消或保存后清掉待处理离开确认的浏览器用例两次超时。 见 B10 批次账 seq 515。 |
| G-CAND-542 | B05／521 | 未实现 | 默认亮色已有单测。设置、下载和数据管理面在既有暗色重启下的统一主题完整证据仍缺，浏览器用例遇到两个 header 的严格模式错误。 见 B05 批次账 seq 521。 |
| G-CAND-553 | B10／532 | 未实现 | 六键服务端持久化已交付。五项现役偏好经同一读面生效，切列后保留原可视锚点，横向基准宽驱动卡片 CSS。样本图实际取图待 @B06/@B12 封面样本变体供货，抽屉仅显示待接入态。 见 B10 批次账 seq 532。 |
| G-CAND-554 | B10／533 | 未实现 | 取消或保存草稿后清掉待处理的离开确认，浏览器用例两次超时。 见 B10 批次账 seq 533。 |
| G-CAND-557 | B01／536 | 未实现 | 真实软件尚未实现、运行验收未做的事实如实写入本行 status 与 ev；第 5 段 判明处理：验五字段待核队列（编号、具体冲突句、证据路径、风险、验证动作）载体是否存在，缺载体即判未实现 见 B01 批次账 seq 536。 |

## 初轮与 r2 历史门禁

| 验证 | 实测 |
| --- | --- |
| `python -B D:/tmp/r275-stage2.py verify` | 555 行。空状态、失效文件行号、缺失运行证据、无效测试锚点和缺口清单残留均为 0。原件前六列及后发编号一致。135 条「未实现／不涉及」明细与矩阵逐 ID、逐状态一致。 |
| `node --test --test-reporter=tap tests/unit/web/532-display-pref-contract.test.mjs` | 整改前 1 通过、1 失败，状态断言实际为「已实现」。恢复依赖后 2 通过、0 失败，退出 0。 |
| `node --test --test-concurrency=1` | 整改复跑 2,632 项，2,631 通过、0 失败、1 跳过，退出 0。日志 `D:/tmp/r275-stage2-reconcile-r1-node.log`。 |
| `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-stage2-web` | 退出 0，日志 `D:/tmp/r275-stage2-build.log`。 |
| Chrome 初轮浏览器复核 | 400 通过，25 失败，0 跳过。报告 `D:/tmp/r275-stage2-real-chrome.json`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs Bxx` | B00 至 B12 在初轮全部通过。本轮复跑 B04、B05、B10，均输出 `PASS BATCH-TABLE`。三批共 487 行，双载体四列差异为 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1867`。 |
| 需求包离线核查 | `PASS_PACKAGE_CHECKS_ONLY`，102 个文件、536 G。 |
| 20 KB 体积扫描 | 钩子代码后缀 `CODE_COUNT=0`。全文件 `ALL_COUNT=2`，两份数据字典 `src/server/pinyin-table.json` 266,981 B、`src/server/tag-cn.json` 388,749 B。 |
| `git -c core.whitespace=cr-at-eol diff --check` | 退出 0，按工作副本原有 CRLF 行尾检查。 |

全量 Chrome 使用临时工作区的真实组合根、临时数据库及当次构建。另以原工作区、普通构建目录和各用例自己的临时服务串行复跑 9 例，实际为 4 通过、5 失败、0 跳过。定向报告 `D:/tmp/r275-stage2-target-chrome.json`。SUP-13 在全量复跑遇到 Windows 符号链接权限错误，定向用例通过。seq 251 在临时镜像缺冻结原件，原工作区对应断言通过。矩阵采用这些用例可复现的成功证据。

### r2 验收实测

| 验证 | 实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03`（同样运行 B04、B05、B06） | 四批均输出 `PASS BATCH-TABLE`，共 740 行 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1867` |
| 七条目标行逐项核对 | `RECONCILE_R2_TARGET_ROWS=7 PASS`。核对批次双载体、矩阵状态、依赖指向及边框锚点 |
| `git diff --exit-code bc21caf -- src tests tools` 与未跟踪文件检查 | 退出 0，三个目录无差异、无未跟踪文件 |
| `src/`、`tests/`、`tools/` 钩子后缀体积扫描 | `CODE_COUNT=0 SCANNED=1380 MAX_BYTES=19957` |

本轮验收复跑账目和结构门禁。浏览器现象沿用独立审核 r2 的运行结果。

### 初轮全量复跑记录中的浏览器失败

- `tests/e2e/artist-panel/sup-13-restart-search-empty.spec.js` · SUP-13 同源同库重启保留五类持久数据并清空搜索
- `tests/e2e/dashboard/dashboard-shell.spec.js` · 252/254/258 壳负向：无独立大标题/副说明/徽标；页签不进顶栏；无手动重试控件
- `tests/e2e/dashboard/dashboard-shell.spec.js` · 251 S04 视觉走 tokens（S04_FOLLOW_ORIGINAL_WATERFALL_VISUAL）：cssVars 与 tokens.json 一致，不另起配色体系
- `tests/e2e/dashboard/logs-modal.spec.js` · 828/1104 无独立运行错误日志/技术诊断页面：路由与导航枚举 0 命中
- `tests/e2e/dashboard/results-kpi.spec.js` · 452/453/454/455 仅一圈共享外边框、内部 1px 低对比线、外角沿用卡片圆角、外框略明显
- `tests/e2e/dashboard/results-toast-region.spec.js` · 398/399/406/416/417/418/419/429 限高最多完整 3 条、溢出常显细滑块、轨道恒预留 14px
- `tests/e2e/settings/504-notification-history.spec.js` · 504 opening A02 twice adds no history entry
- `tests/e2e/settings/515-stale-confirm.spec.js` · 515/533 cancelling or saving the draft drops the pending leave confirmation
- `tests/e2e/shell/theme.spec.js` · 521 已有深色不被覆盖；不增首次选择向导、不恢复语言入口
- `tests/e2e/shell/topbar.spec.js` · 456 下载与 S04 相邻（中间无其他项），且各自独立可点
- `tests/e2e/shell/topbar.spec.js` · 107/992 无界面语言切换入口；全屏入口存在且失败/退出如实反馈
- `tests/e2e/waterfall/admission.spec.js` · 683 封面未就位：瀑布流照常渲染，不发起相似轮请求
- `tests/e2e/waterfall/paging.spec.js` · 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）
- `tests/e2e/waterfall/preview-keys.spec.js` · 698/701 放大态（非 FitToPage）不换图；退出放大归零角度
- `tests/e2e/waterfall/preview-keys.spec.js` · 701 四档缩放按原件 scaleImgStyleMap 取值
- `tests/e2e/waterfall/preview-keys.spec.js` · 701-a FitToPage 放大态切图不改缩放态：键/轮仍可继续导航
- `tests/e2e/waterfall/preview-keys.spec.js` · 701-b 退出放大归零位移与角度；Original 放大态仍禁止换图
- `tests/e2e/waterfall/preview.spec.js` · 691 后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先）
- `tests/e2e/waterfall/preview.spec.js` · 691 解码失败保持占位并给出如实原因（HTTP 200 但字节不可解码）
- `tests/e2e/waterfall/preview.spec.js` · 43 无独立多页模式：预览内只有一张图，无连续浏览面
- `tests/e2e/waterfall/restart-strict.spec.js` · 648/653 真实重启后恢复上次筛选模式并用于首屏取数
- `tests/e2e/waterfall/rotate-download.spec.js` · 32 旋转后来源信息与动作条仍可见（覆盖层不随封面旋转）
- `tests/e2e/waterfall/rotate-download.spec.js` · REQ-D019-1 预览内旋转：封面/预览同源，关闭不归零，退出放大归零
- `tests/e2e/waterfall/waterfall.spec.js` · 24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩）
- `tests/e2e/waterfall/waterfall.spec.js` · B05-R5 视觉基线：多列原始比例＋8px 间距＋4px 圆角＋gainsboro 卡底＋遮罩按主题分支取原件值（计算样式）

此处保留初轮失败记录。最终同步采用上文各独立审核的通过证据。

## 最终同步门禁

| 命令或检查 | 实测 |
| --- | --- |
| `python -B -X utf8 D:/tmp/r275-stage2.py verify` | `MATRIX_ROWS=555 G=536 POST=19 SOURCE_COLUMNS_MATCH=1`，空状态、缺运行证据、失效文件行号、失效测试锚点和旧路径残留均为 0。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs` 逐批传入 B03、B05、B06 | 三批分别输出 `PASS BATCH-TABLE`，共 425 行。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1871` |
| 提交钩子代码后缀体积检查 | `CODE_COUNT=0 SCANNED=1391 MAX_BYTES=19957` |
| 需求包离线核查 | `PASS_PACKAGE_CHECKS_ONLY`，102 个文件，ZIP 对照通过。 |
| `git diff --exit-code 861b8bb -- src tests` 与未跟踪文件检查 | 退出 0，`src/`、`tests/` 与基线一致。 |

初扫发现 18 处失效文件行号和 29 处失效测试锚点，其中部分引用被两项检查同时计数。矩阵把改名、移位的用例引用恢复到当前定义。浏览器通过证据采自上列独立审核，本轮运行账目与结构门禁。

## 项目判据自检

- 第 2 项。改动限于账目与报告，模块接口、依赖方向、职责、继承与状态持有者沿用 `861b8bb`。
- 第 3 项。批次状态与证据在 `fill.json` 修正，并用现有生成器再生规则表。
- 第 4 项。验证沿用现有入口，目标行对照通过一次性检查执行。
- 第 5 项。跨批定位证据统一引用 B05 seq 696，B03、B05、B06 规则表均由对应批次账生成。
