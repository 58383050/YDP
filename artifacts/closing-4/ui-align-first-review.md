# CLOSING-4 · UI 原版视觉对齐一审（独立审核席）

## 候选与范围

- 基线 HEAD `9f79dd0`；候选＝当前工作树（含未提交改动）。审核对象为 R-13、R-14、R-15、R-16 及其直接消费方，覆盖 seq 24、38、653、654、669、672。
- 只读输入：`artifacts/closing-4/ui-align-review.md`（F-01～F-04）、`artifacts/closing-4/ui-align-rem-r1.md`、`artifacts/closing-4/ui-align-report.md`、`artifacts/B12/rulings.md:302-323`（R-13～R-16 用户裁决）。
- 关键文件 SHA-256（审核时点）：
  - `519645660e283f081499ef348c43b661c6a85f68b1fffbf24cdc57e70f112517  src/server/platform/adapters/yandere.js`
  - `f6be18185bab5c488ca8f8e1144324d4b305e62bcb1d043c820d52e247443a79  src/server/platform/works/metadata.js`
  - `7c71df4b582ca7e24d0c3002b110f077432e8902f3747ab6617faf6ca6f263dc  src/web/waterfall/PreviewToolbar.vue`
  - `8514ba7aee257b0a0d66f94eb77a4536472b59bf3961a4ab5457749bdbb1dfcb  src/web/waterfall/CardActions.vue`
  - `303d51d9f687decac7bd17962bc41c5ebddae72c2eca242b9e4382137e63909c  src/web/waterfall/WaterfallCard.vue`
  - `9649910da6f57533b729bce751057d3fc7854124b0678fa96c88886f03a5cf21  src/web/waterfall/download-badge.js`

## 独立执行（实际输出）

| 检查 | 实际结果 |
| --- | --- |
| `npm.cmd run build` | exit 0，Vite 5.4.x，`749 modules transformed`，`✓ built in 21.44s`；仅 Sass 弃用与分块体积告警。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`、`G=536`、`nonG=572`、`zip_compared=true`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，统计 `104/33/14/2`，exit 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1872`，exit 0；同时列出 `TEST_ONLY createMetadata.tagTypesOf src=0 tests=2`。 |
| `CODE_COUNT=0` | 按钩子后缀扫描 `src/`、`tests/`，超 20,000 B 文件 count=0。 |
| `node tools/export-contract.mjs --seqs 24,38,653,654,669,672` | `modules=458 seq=270/6 missing=0 state=21`。 |
| `node --test --test-concurrency=1` | exit 0，`2642 tests / 2641 pass / 0 fail / 1 skipped`，666.7 s；跳过项为 `tests/unit/platform/port-qualification.test.js` 的端口负向环境项。日志 `D:/tmp/r275-cl4-review-node.log`。 |
| Chrome E2E：`r13-visual-alignment`、`r16-status-colors`、`rotate-download`、`cluster` | `10 passed (12.8s)`，exit 0。 |
| Chrome E2E：`waterfall`、`24-paging`、`1068-keep-position`、`688-completion-rescroll`、`654-selection-rebuild-top`、`654-r13-topbar` | `44 passed (33.7s)`，exit 0。 |
| Chrome E2E：`tag-display`（含 R-15） | `12 passed (17.9s)`；首次进程 exit 1 但 12 passed，复跑 exit 0，失败未复现（疑为 Playwright teardown 竞态，非断言失败）。 |
| Node 定向：`priority`、`external-links`、`sort-key` | `15 pass / 0 fail`，覆盖 R-14 优先序与 R-15 标签路径编码。 |
| 实拍核对 | 查看 `r13-visual-alignment/06-…detail…png`：四类标签分别为橙/粉/绿/浅蓝；`rotate-download/02-…white.png` 白底深色旋转图标、`03-…black.png` 黑底白色旋转图标；`r16-status-colors/01-…png` 失败红、下载中/入队中黄。 |

## 逐项裁决

### F-01 · Y 站标签类型配色 —— 通过

- 原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:7351-7385` 的 `tagInfoMap` 与 `:66` 的 `.img_detail_tag.tag_type_artist/copyright/character` 是基线；实值 `#c97000/#ffdcb0`、`#ae3fc1/#f9d5ff`、`#0c9312/#c4ffc7`，general `#1a73e8/#c2e7ff`。
- 生产链：`src/server/platform/adapters/yandere.js:23` `tagFactsOf`、`:69-70` 固定 `api_version=2&include_tags=1`、`:76-95` 同时出料 `tags` 与 `tagTypes`；`src/server/platform/works/record-fetcher.js:91` 透传；`src/server/platform/works/metadata.js:41,55,73,101` 单列 `work_meta.tags_json` 存 `{tags,types}` 并兼容存量数组；`src/server/waterfall/repository.js:88` 经 `tagFactsOf` 取同一事实；`src/web/waterfall/PreviewToolbar.vue:68,89,133,139,251-261` 按类型渲染并排序。
- 证据：`tests/e2e/waterfall/r13-visual-alignment.spec.js:80` 经真实适配器→`fetchAccountRecords`→`admitSourceRecord`→库→repository→详情，断言 `touhou` 版权 `rgb(249,213,255)`、`hakurei_reimu` 角色 `rgb(196,255,199)`、`artist_a` 画师 `rgb(255,220,176)`、`scenery` general `rgb(194,231,255)`；我独立实跑该项 PASS，截图同色。单元 `tests/unit/platform/works-metadata.test.js:124`、`tests/integration/platform/adapters.test.js:56` 均 PASS。

### F-02 · 有作品页的 Y 卡片悬停打开入口 —— 通过

- `src/web/waterfall/CardActions.vue:3,43-44` 以 `postPageHref(card)`（平台作品页）判 `hasSource`，不再依赖 `sourceWorkHref`（`origin_url` 内容回链）；`src/web/waterfall/WaterfallCard.vue:112-114` 调 `openPostPage`；`src/web/waterfall/external-links.js:30,51` 是唯一构造/动作点。右键「打开原站页面」仍走 `openSourceWork`，两类事实分离。
- 证据：`tests/e2e/waterfall/r13-visual-alignment.spec.js:142` 在 `origin_url=NULL`、站点与作品 ID 完整的 Y 4100 上悬停出现「新建标签打开」，点击打开 `https://yande.re/post/show/4100` 且 `window.opener === null`；我独立实跑 PASS。夹具 `tests/e2e/fixtures/waterfall-env.js:150` 的 `originUrl` 缺省确为 `null`。

### F-03 · 封面旋转图标前景适应与原件遮罩 —— 通过

- `src/web/waterfall/foreground-color.js:19` 恢复 `adaptiveForeground`；`src/web/waterfall/WaterfallCard.vue:21,116-133` 在封面 `@load` 后用 1×1 canvas 取平均色，亮底取 `tokens.waterfall.actionButtonText`、暗底取 `tokens.waterfall.maskTextColor`；`src/web/waterfall/CardActions.vue:13,64-65` 只给旋转按钮覆写前景，动作条恢复 `var(--wf-mask)`（`rgba(0,0,0,.4)`）＋`blur(10px)`。
- 证据：`tests/e2e/waterfall/rotate-download.spec.js:47` 注入 80×60 全白/全黑 PNG，断言白底 `rgb(0,29,53)`、黑底 `rgb(255,255,255)`，动作条 `rgba(0,0,0,0.4)` 与 `blur(10px)`；我独立实跑 PASS，截图与断言一致。单元 `tests/unit/waterfall/req-d019-1-foreground.test.js` 两条 PASS。

### F-04 · seq 38/672 证据映射 —— 报告层通过，归属层未闭合（见 N-02）

- seq 38＝`G-CAND-43`（`ledger/rules.jsonl` seq 38）：不复制本地路径/来源 URL，保留文件定位。整改报告已正确改列 `tests/e2e/waterfall/waterfall.spec.js:169,187,202`、`24-paging.spec.js:129`；页码输入属 seq 117（`G-CAND-124`），不再混写。
- seq 672＝`GM-250`（`ledger/rules.jsonl` seq 672）：普通后台更新保位、手动勾选/筛选回顶、GM-319 整轮完成回顶。整改报告已列 `1068-keep-position.spec.js:27`、`688-completion-rescroll.spec.js:34,86`、`654-selection-rebuild-top.spec.js:14,131,136,140`；我独立实跑相关 44 项全部 PASS。
- 但整改只修了散文报告，未修产生错误归属的文件名，见 N-02。

### R-16 · 下载状态角标配色与相似度分组数字角标 —— 部分通过（文案阻断，见 N-03）

- 颜色：`src/web/shell/tokens.json:109-112` `statusSuccess #4CAF50`、`statusFailure #FF5252`、`statusPending #FB8C00`、`statusText #FFFFFF`；`src/web/waterfall/WaterfallMasonry.vue:83-86` 注入 `--wf-status-*`；`src/web/waterfall/WaterfallCard.vue:284-296` 按 `data-status` 取色。`r16-status-colors.spec.js:18` 断言失败红 `rgb(255,82,82)`、下载中/入队中黄 `rgb(251,140,0)`；`waterfall.spec.js:255-256` 断言成功绿 `rgb(76,175,80)`；我独立实跑 PASS，截图一致。
- 相似度分组：`src/server/waterfall/view.js:29-46` 与 `clusterId` 同源出料 `clusterSize`；`WaterfallCard.vue:30-31` 右上只显示数字，来源位在有簇角标时下移到 `top:22px`；`cluster.spec.js:19` 断言 `['3','3','3']`、无「对照·N」、无折叠开关，PASS。
- 右下角悬浮汇总框：`src/web/waterfall/WaterfallPage.vue` 无该构件；`DownloadPanel.vue` 是独立模态，不是瀑布流右下悬浮汇总。通过。
- 文案：R-16 原文写「成功绿色（`已保存`）」，实现与新增用例写「已下载」，见 N-03。

### R-13（F 项之外的其余裁决） · 顶栏、设置抽屉、悬停档位、详情弹窗 —— 通过

- 顶栏：`src/web/shell/TopBar.vue`、`TopBarInfo.vue`、`topbar-model.js`；`tests/e2e/shell/654-r13-topbar.spec.js:4` 断言顶栏随画师勾选变更、搜索侧栏不改选中画师，我独立实跑 PASS。
- 瀑布流与设置抽屉：`tests/e2e/waterfall/r13-visual-alignment.spec.js:10` 断言横向等高排版、封面悬停档位、设置抽屉胶囊控件；`:52-54` 档位按钮 `3` 为白底 `rgb(255,255,255)`、圆角 `24px`，`:60-62` 点击出料 `tier:3, angle:90`，我独立实跑 PASS。
- 封面悬停操作栏：`src/web/waterfall/CardActions.vue:10-20` 仅旋转、下载（含档位菜单）、打开作品页三类动作，无下载列表与收藏；`PreviewDialog.vue` 无左下「显示」「导出」入口。
- 详情弹窗：`tests/e2e/waterfall/r13-visual-alignment.spec.js:80` 经真实适配器→库→repository→详情，断言来源/时间/画师/竖排标签；截图与断言一致。

### R-14 · 标签与来源展示优先级 Y > P > D —— 通过

- `src/server/platform/source-priority-defaults.js:2-3` 固定顺序 `['Y','P','D']`；`src/server/platform/priority.js:23-29` 三维解析均取该默认。
- 证据：`tests/unit/platform/priority.test.js:81`「R-14 已存可移动来源的槽位在固定顺序更新后仍生效」、`tests/integration/waterfall/sort-key.test.js:5`「643 R-14 默认选 Y，失效时依次回退 P 和 D」，我独立实跑 15 条定向用例全 PASS。

### R-15 · Pixiv 标签点击跳转 —— 通过

- `src/web/waterfall/external-links.js:8-26,45-48` 按展示来源 origin 构造 `/tags/${encodeURIComponent(tag)}/artworks`，唯一外链实现。
- 证据：`tests/unit/waterfall/external-links.test.js`「R-15 Pixiv 标签路径编码，空标签或缺少站点返回 null」；`tests/e2e/waterfall/tag-display.spec.js:205` 在系统 Chrome 点击后打开 `https://www.pixiv.net/tags/%E6%A5%B5%E4%B8%8A%E3%81%AE%E4%B9%B3%20%2F%20test/artworks`、`_blank`、`noopener`，我独立实跑 12 条全 PASS。

## 阻断项

### N-01 · `tagTypesOf` 是新增的无生产调用公开面（最高要求 4）

- `src/server/platform/works/metadata.js:65` 新增 `tagTypesOf`，`:118` 将其加入返回对象；`rg -n "tagTypesOf" src tests` 只有该定义、该导出与 `tests/unit/platform/works-metadata.test.js:109,133,136` 的测试断言，生产侧零调用。`repository.js:88` 实际消费的是 `tagFactsOf` 并自行解构 `types`。
- 独立 `verify-readers.mjs` 也输出 `TEST_ONLY createMetadata.tagTypesOf src=0 tests=2`。整改报告 §五项自核第 4 条「未新增无调用公开面」与事实不符。
- 修法：删除 `tagTypesOf` 及其测试断言，保留 `tagFactsOf` 这一处读取面；不得为「以后可能」保留第二出口。

### N-02 · seq 38 被页码输入用例文件错误占用，F-04 根因未除（最高要求 1、3）

- `tests/e2e/shell/38-page-input.spec.js:1` 文件头自述「seq 111—118 / 996—1003」，其测试标题依次为 `112/113/997/998`、`111/996`、`111/114`、`114/999`、`114`、`116/1001`、`117/1002`、`118/1003`；没有任何 seq 38 义务。该文件由 HEAD 的 `tests/e2e/shell/page-input.spec.js` 改名而来（git 状态：旧文件删除、新文件未跟踪）。
- `ledger/rules.jsonl` seq 38＝`G-CAND-43`（不复制路径/URL、保留定位）；seq 117＝`G-CAND-124`（页码输入）。`export-contract` 按文件名前缀归属，当前快照 `seqTests["38"] = ["tests/e2e/shell/38-page-input.spec.js"]`，而 `seqTests["117"]` 为空。这正是 F-04 所判「页码输入被当成 seq 38」的同一错误，只是从报告搬到了文件名/机读归属。
- 修法：将该文件改名为 `117-page-input.spec.js`（或 `111-page-input.spec.js`，按主 seq 口径），并让 seq 38 的既有 `waterfall.spec.js` 证据有可核归属（新增 `38-*.test.js` 或按项目归属机制登记）；随后再生 `export-contract` 快照，确认 seq 38/117 不再互换。

### N-03 · R-16 成功角标文案与用户裁决不一致（最高要求 1）

- `artifacts/B12/rulings.md:321` 原文：「成功绿色（`已保存`）、失败红色、过程中黄色（过程中分为：`入队中`、`排队中`、`下载中`）」。
- `src/web/waterfall/download-badge.js:18` 返回 `{ label: '已下载', kind: 'downloaded' }`；`tests/unit/waterfall/r16-status-badge.test.js:8` 也把 `已下载` 写成期望；`artifacts/closing-4/ui-align-rem-r1.md:45` 明写「本地成功仍「已下载」」。
- 这与 `ledger/rules.jsonl` seq 738（GM-317）中「立即更新为“已下载”」的既有措辞冲突。R-16 是 2026-12-03 最新用户裁决，按权威顺序应优先；当前实现未经用户裁决即保留旧文案，属静默取舍。
- 修法：按 R-16 改为 `已保存` 并同步用例，或由主控取得用户明确裁决「保留 `已下载`」后再放行；不得以「配色正确」代替文案义务。

## 非阻断观察

- `artifacts/B05/fill.json` seq 38 与 `artifacts/B05/rule-table.md:28` 仍写 `CardActions.vue:14（card-reveal）` 且状态「未实现」；`card-reveal` 已移除。整改单未获准改这两份账，主控需在代码修正后再生 `fill.json`/`rule-table.md`，并同步工作副本矩阵第 25、39 行。
- `artifacts/closing-4/ui-align-report.md:8` 仍是旧的 seq 38 页码输入映射；`ui-align-rem-r1.md` 已给出正确映射，但旧报告未标注作废，易被后续引用。
- `tagsOf` 在整改前即为 test-only 导出（`verify-readers` 同样报 `src=0 tests=10`），不属本次新增；建议并入存量登记审，不与 N-01 混算。
- `src/web/review/ReviewItem.vue:303-312` 仍硬编码与 `tokens.waterfall.tagType*` 相同的三组标签色；本次整改在 tokens 新增了同值第二表示。属既有重复表示的延续，建议在存量整改审统一到 tokens，不在本单阻断。
- `src/web/waterfall/WaterfallCard.vue:3` 新增 `tabindex="0"`；有 `:focus-visible` CSS 消费者，不是零读者面，但该键盘焦点行为未见于本轮裁决，建议主控确认是否保留。

## 五项判据

1. **功能完整：不成立。** F-01/F-02/F-03、R-13 其余项、R-14、R-15 与 R-16 配色/分组/无汇总框均有可运行证据；但 N-02 使 seq 38 的机读归属仍错、N-03 使 R-16 成功文案未按原文落地。
2. **模块化：成立。** 标签类型沿「适配器→record-fetcher→metadata→repository→view」单向；任务态沿「download repository→card-states→read-model→routes→view」单向；外链仍只由 `external-links.js` 构造；未新增 `extends`，未新增未登记模块级可变状态（`card-states.js` 为纯工厂）。`CODE_COUNT=0`。
3. **唯一业务实现：成立（本单改动面）。** 标签与类型同存 `work_meta.tags_json` 单列、单次 `tagFactsOf` 读取；平台作品页只经 `postPageHref`；前景判定只经 `adaptiveForeground`；任务态只经 `cardStatesOf`；预览标签色只经 `tokens.waterfall.*`。
4. **禁止空判定：不成立。** N-01 的新增 `tagTypesOf` 无生产调用方，属无调用公开面。
5. **修改空间：成立（有观察）。** 每处只改一个事实来源；标签类型不新建表/列，任务态不复制本地文件判定，簇数量与 `clusterId` 同源出料；`ReviewItem.vue` 的重复色值属存量观察。

CLOSING4_FIRST_REVIEW: FAIL
