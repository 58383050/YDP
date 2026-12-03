# CLOSING-4 · UI 原版视觉对齐独立审核

## 候选与范围

基线为 HEAD 9f79dd0。送审对象为当前工作树中的 R-13、R-14、R-15 及直接消费方，覆盖 seq 24、38、653、654、669、672。候选指纹为 `472e322511105eddaec93b1fca9daa6466d1a39e7e4355c2e385b54783df096c`，以 `src/`、`tests/`、裁决与送审报告共 1400 个文件的相对路径、字节数及 SHA-256 清单计算。独立运行目录的 `src/` 与候选逐文件哈希一致。

## 独立执行

- `npm.cmd run build -- --outDir D:/tmp/r275-cl4-independent-build` → exit 0，Vite 5.4.21，748 模块，33.50 s。Sass 弃用与 Vite 分块体积提示为构建告警。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`（102 文件，ZIP 对照开启）。冻结脚本 SHA-256 `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc`。
- 四校验器退出码均为 0，末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1867`。扫描 `src/`、`tests/`、`tools/` 的钩子代码后缀，`CODE_COUNT=0`。
- `node tools/export-contract.mjs --seqs 24,38,653,654,669,672 --out D:/tmp/r275-cl4-independent-contract.json` → `modules=456 seq=270/6 missing=0 state=21`。前缀快照供定位，规则义务按原件复核。

- 系统 Chrome `158.0.8127.89`。从临时运行目录执行 `node node_modules/@playwright/test/cli.js test --config playwright.audit.mjs --project chromium --output D:/tmp/r275-cl4-independent-results --reporter line 'shell/' 'waterfall/' 'settings/'` → `175 passed (1.8m)`。配置沿用仓库 Chrome project，三个 worker，本地夹具启动服务，临时运行目录中的组合根使用本轮构建。日志 `D:/tmp/r275-cl4-independent-e2e.log`。
- Chrome 实产 150 张截图，位于 `D:/tmp/r275-cl4-independent-shots`。候选 `screenshots/` 五张图与独立实拍的 SHA-256 逐张一致。核实顶栏、等高首行与 8px 间距、悬停 2/3/4 从近到远、设置抽屉及详情圆形按钮。候选图使用离线夹具图。详情截图也显示 Y 标签全部同色，见 F-01。
- 六个定向 Node 文件共 `27 pass / 0 fail`，含真实临时落盘 `tests/integration/download/738-redownload-tier-angle-rot.test.js`、来源规则与读模型、P 标签链接。浏览器下载用例验证选档 3 与 `angle: 90` 出网载荷，文件用例独立验证 `画师甲/3/`、图像字节和 `.rot`。
- 补充探针 `node D:/tmp/r275-cl4-independent-runtime/probe.mjs`（`R275_CL4_AUDIT_REPO` 指仓库，`R275_E2E_WEB_ROOT` 指独立构建），复用真库/真 HTTP 夹具，Chrome 对非回环请求执行拦截。`CHROME_NON_RESOURCE_ERRORS []`。探针在临时目录内，可复跑。以下结论同时列出产品路径。

- `node --test --test-concurrency=1` → exit 0，`2631 tests / 2630 pass / 0 fail / 1 skipped`，615.72 s。跳过项为 `tests/unit/platform/port-qualification.test.js:204`，本机可用候选口不足以构造监听不过的负向场景。日志 `D:/tmp/r275-cl4-independent-node.log`。

## 裁决、原件与发现

### F-01 · R-13，Y 站标签分类配色被抹平（REVIEW §1.1、§1.2）

冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:7351–7385` 从 Y 的 `include_tags` 响应读取类型并按类型生成颜色，`:9624`、`:9679` 给标签带 `tag_type_*`，`:66` 为画师、版权、角色等设有不同色。当前 `src/server/platform/adapters/yandere.js:55–56` 的抓取作品标签是纯字符串数组。`src/server/waterfall/repository.js:88` 读取当前标签数组，`src/web/waterfall/PreviewToolbar.vue:62–74,128–130,183–192` 对每一项都渲染同一个 `.img_detail_tag` 和同一背景。独立 Chrome 输出 `Y_TAG_RENDER`，`touhou`、`hakurei_reimu`、`tag_0` 三项均为 `rgb(194, 231, 255)`，均无类型 class。候选自己的截图和 `tests/e2e/waterfall/r13-visual-alignment.spec.js:95` 也把 Y 站版权标签 `touhou` 的浅蓝视为期望。该义务需要真实 Y 分类随唯一元数据链到详情，且有至少一组异类标签的实测对照。

### F-02 · R-13，存在作品页的 Y 卡片缺少悬停打开入口（REVIEW §1.1）

`src/server/platform/adapters/yandere.js:54` 允许 `source=null`。对这种有效作品，`src/web/waterfall/CardActions.vue:3,34–36` 用 `sourceWorkHref` 决定是否显示「新建标签打开」，`src/web/waterfall/WaterfallCard.vue:98–100` 也按内容回链执行。冻结原件 `:5744,9873,9900` 依 `postView` 从新标签打开平台作品详情。独立 Chrome 在真实夹具库加入 `Y 4100`，`origin_url=NULL` 且站点和作品 ID 完整，悬停输出 `COVER_WITH_NO_CONTENT_BACKLINK` 的按钮为 `["旋转","下载"]`，随后同卡点击详情作品 ID 输出 `Y_POST_PAGE_EXISTS [["https://yande.re/post/show/4100","_blank","noopener"]]`。已有 `external-links.js:30–35,50–53` 提供平台作品页读面和动作。打开原站内容回链的明示入口有独立义务。

### F-03 · 封面旋转图标失去 D019-1 已锁定的前景适应行为（REVIEW §1.1）

`artifacts/requirements/R275-GRILL-D019.md:23` 要求封面旋转图标按封面明暗选择前景色，R-13 对按钮个数和下载徽章的裁决没有覆盖这一义务。现路径为 `src/web/waterfall/CardActions.vue:7–9,47–79`，旋转按钮从悬停条继承固定白色 `--wf-mask-text`，SVG 用 `currentColor`，路径上没有图像明暗输入。Diff 删除了 `src/web/waterfall/foreground-color.js` 与其单测，并将 `tests/e2e/waterfall/rotate-download.spec.js:46–58` 的判断改为固定白色。独立 Chrome 经实际封面请求分别注入全白和全黑 PNG，读取图像像素与图标计算样式，输出 `ROTATE_FOREGROUNDS [{"pixel":[255,255,255],"color":"rgb(255, 255, 255)"},{"pixel":[0,0,0],"color":"rgb(255, 255, 255)"}]`。另有可观察的样式偏差：原件 `:66` 的遮罩是 `rgba(0,0,0,.4)` 加 `backdrop-filter:blur(10px)`，当前 Chrome 计算样式为 `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.4))` 和 `backdropFilter: none`（同一 `COVER_WITH_NO_CONTENT_BACKLINK` 探针）。

### F-04 · 交付报告的 seq 证据与原始义务错接（REVIEW §1.1）

`artifacts/closing-4/ui-align-report.md:8` 把页码输入当成 seq 38。`ledger/BATCH_PLAN.csv:39` 与原件 `G_CURRENT_EFFECTIVE_CLEAN.json:273–276` 对应的是 G-CAND-43，义务为保留文件定位，并禁止复制本地路径和来源 URL。页码输入属于 seq 117，见 `artifacts/B05/rule-table.md:49`。seq 672 在候选报告第 12 行只有手动回顶和顶栏，遗漏 GM-250 的普通后台更新锚点及全流相似度重排分支。下节给出这两项的现成通过证据，产品义务有对应运行覆盖，需修正施工的交付映射。工作副本既有 G-CAND-29/43 指针仍引用被移除的封面定位按钮，见矩阵第 25、39 行。本轮使用独立审核证据，回填留给获准席位。

### 已核实的裁决与边界

- 顶栏左区 `≡`、`40 Posts - Page [X]`、胶囊画师名与多选清空、设置抽屉浅灰蓝和胶囊控件均有 Chrome 证据。手动选择横向排版后等高、行宽和 8px 间隔通过。R-13 未单列首次启动默认值。新库探针输出 `FRESH_LAYOUT {"pref":"masonry","class":"wf-grid","firstRowHeights":[352,704,261]}`，与冻结原件 `:96` 的 `masonry` 默认一致。候选的 Justified 图为已选横向排版场景，分辨率角标也由测试显式打开。
- R-14，`src/server/platform/source-priority-defaults.js:2–8` 及 `src/server/platform/priority.js:23–29` 的有效图片维和标签维均为 `Y,P,D`，名称维 `Y,D,P`。真实混合来源 waterfall 读模型的定向集成验证显示行和排序。探针将历史旧位次写入临时库，实际 `orderFor` 的三维依上述顺序，旧 D 标签仍按正常再访问规则保留，D 新访问被拒为低优先源且 P 正常访问后覆盖标签。运行证据表明优先序已切换，旧标签事实会在正常访问有效最高源时更新。
- R-15，`src/web/waterfall/external-links.js:8–26,45–48` 使用展示来源登记的 origin 与 Pixiv 编码路径。Chrome 点击输出 `PIXIV_TAG_CLICK [["https://www.pixiv.net/tags/%E6%A5%B5%E4%B8%8A%E3%81%AE%E4%B9%B3%20%2F%20test/artworks","_blank","noopener"]]`，与 `tag-display.spec.js:205` 一致。恢复原生 `window.open` 后复点，Chrome 实际打开独立标签，输出 `newTab=true`、`openerIsNull=true` 与同一编码 URL。目标文档由 Playwright 本地响应。

## seq 核验

| seq / 权威规则 | 经独立 Chrome 通过的行为和证据 |
| --- | --- |
| 24 / G-CAND-29、GM-114 | `src/web/waterfall/CardContextMenu.vue:18` → `WaterfallPage.vue:357` → `reveal-api.js` → 服务端定位端点。`tests/e2e/waterfall/waterfall.spec.js:202` 单卡、`24-paging.spec.js:129` p0 与 p1 分别定位到各自文件。验证真库、本地文件、HTTP 及 Windows 定位进程参数。 |
| 38 / G-CAND-43 | `tests/e2e/waterfall/waterfall.spec.js:169,187` 实查来源 URL 复制和本地路径复制均无入口。同文件 `:202` 和 `24-paging.spec.js:129` 验证仍能定位。页码输入的真实回归额外由 `tests/e2e/shell/38-page-input.spec.js:183` 核对，对应 seq 117。 |
| 653 / GM-071 | `src/web/waterfall/WaterfallPage.vue:138,327–342`。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48` 实际滚动后严格、宽松分别重建一次并回顶，`restart-strict.spec.js:14` 用新组合根、新 Chrome 恢复模式。 |
| 654 / GM-081 | `src/web/waterfall/WaterfallPage.vue:139,341–342`。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14,131–147` 勾选回顶、响应两种先后以及断线后冻结页收尾。 |
| 669 / GM-224 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14` 观察搜索只改变侧栏可见行，勾选集合和瀑布流不随搜索刷新。`tests/e2e/shell/654-r13-topbar.spec.js:4` 被搜索隐藏的勾选画师仍显示于胶囊。 |
| 672 / GM-250 | `tests/e2e/waterfall/1068-keep-position.spec.js:27` 实际后台刷新跨页依当前作品保位。`688-completion-rescroll.spec.js:34,92` 整轮完成通过独立渠道无锚回首屏（GM-319 / RUN-02）。`654-selection-rebuild-top.spec.js:14,48` 手动勾选和切换筛选仍回顶。 |

定位用例在真实候选服务观测进程注入桩的 Explorer 参数，未启动 Windows 资源管理器窗口。P 标签目的地由真实浏览器点击产生，页面内容来自离线路由。两种隔离均用于避免接触真实数据或远端站点。

## 五项判据与结论
1. **功能完整**。F-01 至 F-03 是可复现的义务缺口。F-04 是证据映射缺口，六个 seq 的实际用例全部列于上表。
2. **模块化**。本轮变更沿现有视图快照、画师公开数据、卡片事件、来源解析器和目录职责装配。检查了新导出及调用方，`pageSize` 由既有 `store.js` 持有，新增组件使用实例状态。未发现新增继承、未登记的模块级可变持有者或深引用私有字段。R-13 标签分类的跨层缺口见 F-01。`CODE_COUNT=0`。
3. **唯一业务实现**。新库种子与既有库有效来源次序共用 `sourcePriorityDefaults`。显示来源、标签写入、设置读出均经既有优先序解析器。定位和档位下载仍通过原端点与执行链。
4. **真实调用面**。定位和重下事件、封面和详情档位按钮以及 P 标签链接均走真实调用链。封面打开入口的守卫使用了错误的来源事实，见 F-02。
5. **修改空间**。顶栏与瀑布流共用服务端分页快照，顶栏与详情共用画师读面，两处下载菜单共用档位组件。来源次序修改点集中于来源域，标签分类缺口涉及生产链到详情的契约。

四项阻断已按独立运行结果与权威规则定位。本轮结果用于本次候选审核。

CLOSING4_AUDIT: FAIL
