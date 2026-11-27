SECOND_REVIEW: FAIL/12

# B05 施工 M2 · 二审第 1 轮（全量）

判据为本次派单的五项最高要求及现行两段收口口径。本轮没有二审基线，逐文件、逐义务审核；不以一审 PASS 或作者声明免验。不修改产品、测试、方案、账目或既有报告，不作 G 行终态回填。**现有 gate 均通过，但有 12 个独立阻断原因。**

## §1 复核范围与候选指纹

已读：AGENTS.md、PLAYBOOK.md、HANDOFF.md、批次计划 §2/§6/§8、SCHEDULE §1/§2/§6；B05 方案 §5.1/§6.1/§6.3/§7/§8.9/§9/§10.3；交付报告、seq 表、三份整改记录、两份一审报告及相应证据。逐文件核了 `src/web/waterfall/` 全部 12 文件，App.vue、store.js、tokens.json、theme.js，服务端 waterfall 的 routes/view/repository/snapshot/prefs/filter/sort-key/reveal，以及对应单元、集成、waterfall E2E 和夹具、账号按钮适配用例。

规则回核使用只读的 `02_现行规则原件_已修正/`：G_CURRENT_EFFECTIVE_CLEAN.json、GM_F05.json、GM_F07.json、GENERAL_LOCKED.json；后发旋转要求回 `artifacts/requirements/R275-GRILL-D019.md`。原始验收矩阵实读 536 行；本轮不改其状态。视觉基线亲读冻结原件第 63/64/66 行，相关构件再核实际模板第 8809—8815、9282—9288、9609 行。未读禁止的旧工程或存档 tag。

义务表实读 `D:/tmp/b05-m2-obligations.md`，标题段为 `EXPECTED=25 EXTRACTED=25`。注意：该表是**方案 §7 的 25 行机械摘录**，不是规则原文逐句导出；因此摘录省略的原件明示保留段仍须回核，不能凭摘录把它们消去。

开审及收尾亲跑 `node D:/tmp/b05-fp.cjs`，均为：

```text
FILE=398 BYTES=26332
SHA=d4cbf3af4ff0cd4b55d3f3e6d0f058b5e85ca036e3cca76d270d98bdc824021b
```

与派单一致。`BYTES` 是指纹脚本生成的 manifest 字节数，非源码总字节数。指纹覆盖 src/tests，包括未跟踪文件。本报告和临时探针不在候选指纹内。

## §2 义务表逐行判定（恰好 25 行）

`in` 只表示本行所审义务都有对应证据；`partial` 表示明示义务尚缺；`不符` 表示已接线行为存在反例。保留性约束不被泛化为重验全部他批规则，但原件明确要求保留的标签展示、预览导航、定位等实体不能用“未出现任何界面”证明完成。下列 P1/P2 是 §5.2 的本席独立浏览器探针，完整复跑代码内嵌于本报告，临时脚本清理后仍可重建。

| seq | 判定 | 证据（位置／实际用例） | 说明、缺段与去向 |
|---:|---|---|---|
| 2 | partial | `external-links.js:13`、`waterfall-model.js:33`；`waterfall.spec.js:45`「2 无新增搜索模块」；`external-links.test.js:7` | hover 作品外链生产链可运行；`external-links.js:21 tagHref` 无 UI 消费。详情中作品 ID 点击与标签点击面均未交付，去 `@B05/M4` 的 PreviewToolbar。标签半段不能判 in；右键面另见 M2S-02。 |
| 5 | partial | `waterfall.spec.js:79`「5 无多图URL导出」；`WaterfallCard.vue:51` | 批量 URL 清单缺席成立；义务表“外链保留随 seq 2”的标签外链仍缺，去 `@B05/M4`。原件 G-CAND-05 明示保留的单图下载仍须 `@B06` 执行链，不能将负向枚举写成整行完成。 |
| 6 | partial | `waterfall.spec.js:84`「6 无标签文本导出」；`blacklist.spec.js:19` | 专门标签导出缺席、黑名单复制在位；但 G-CAND-06 明示保留的标签展示和详情标签外链均无实体（`tag-display.spec.js:35` 反证缺席），去 `@B05/M4`。 |
| 14 | in | `waterfall.spec.js:93`「14 无收藏星标」 | 页面、testid、交互构件三面真实枚举 0 命中；代码无收藏/星标功能入口。 |
| 15 | in | `waterfall.spec.js:98`「15 无随机入口」 | 独立随机浏览入口 0 命中；未将禁止范围扩至内部算法。 |
| 17 | in | `waterfall.spec.js:103`；`layout-model.test.js:9`「656 固有比例跨度」；`WaterfallMasonry.vue:63` | 构图筛选缺席；跨度按实际分辨率计算，未强制统一方图。虚拟窗口另有独立错误，见 42。 |
| 18 | in | `waterfall.spec.js:108`；`sort-key.test.js`「667 全局旧到新PYD稳定ID」；`view.js:19` | 时间区间筛选缺席；排序生产链、页首最早发布时间断言成立。义务表的“667 发布时间排序”为名称别称，现用例存在且已跑绿。 |
| 19 | in | `waterfall.spec.js:116`「19 无格式筛选」 | 格式浏览筛选缺席，不以此变更下载保留原格式的他批约束。 |
| 20 | in | `waterfall.spec.js:121`「20 无大小筛选」 | 文件大小区间浏览筛选缺席。 |
| 21 | in | `waterfall.spec.js:126`；`layout-model.test.js:9` | 分辨率阈值浏览筛选缺席；固有比例跨度链存在，未改 B02 准入规则。 |
| 22 | in | `waterfall.spec.js:131`「22 无评分筛选」；`view.js:19` | 评分筛选缺席；M2 未新增向来源站互动，也未替换既有排序。 |
| 24 | 不符 | `waterfall.spec.js:174` 单页定位绿；P2 实点 p1；`WaterfallPage.vue:204`、`repository.js:101` | p1 卡片定位却选中 p0 文件。当前定位功能错误，须在本 M 卡片→端点→仓库现有链修复，不能移交预览 M4，见 M2S-04。 |
| 25 | in | `waterfall.spec.js:136`「25 无EXIF模块」 | 独立 EXIF 模块缺席；M2 没有新增元数据/预览改写逻辑。本行不被当作尚未施工的预览本体已验收。 |
| 32 | in | `waterfall.spec.js:141`；`WaterfallCard.vue:51` | 来源 URL 专门复制入口缺席；hover 原站作品外链保留，未恢复批量 URL 导出。 |
| 36 | 不符 | `waterfall.spec.js:150`；P2；`repository.js:105` | 外部图片程序打开缺席成立；“定位保留”有 p1→p0 错误，须本 M 修。另缺内置预览保留段，去 `@B05/M4` 690—707。不能只因前一半 0 命中判 in。 |
| 38 | 不符 | `waterfall.spec.js:159`；P2；G-CAND-43 原件 | 路径复制入口缺席；原件本行明示继续有效的 GM-114 定位有页级反例，须本 M 修，见 M2S-04。 |
| 41 | partial | `tag-cn.test.js:9`；`routes.js:91`；`tag-display.spec.js:22`；旧翻译复现亲跑 | 词典与端点可用，四态单测绿；没有页面消费者，更没有选文/异步换字的浏览器四态验收。缺详情标签译文消费与四态，去 `@B05/M4`。不能将函数同输入自等证明为选文稳定。 |
| 42 | 不符 | `waterfall.spec.js:164` 负向绿；`layout-model.test.js:23`；P1；`WaterfallMasonry.vue:67` | 低资源开关缺席；虚拟窗口会移除仍在视口内的长图，正常浏览出现空卡。须本 M 修当前窗口计算，见 M2S-03。 |
| 43 | partial | `preview.spec.js:33`；原件 G-CAND-48；`WaterfallCard.vue:13` | 独立同 PID 模式缺席；保留的各页卡片已有数据，按当前瀑布流顺序的预览导航尚无消费者，去 `@B05/M4` seq 692。点击后“任何浏览面都没有”不能证明导航保留。 |
| 47 | partial | `waterfall.spec.js:169`；`WaterfallPage.vue:131`；`prefs-restart.test.js:51` | 最近浏览历史缺席；锚点写入有链。保留的关闭预览滚动恢复去 `@B05/M4` seq 700，F5 段去 `@B05/M3` seq 663，DPY 保留去 `@B05/M5` 751—761；不能只凭无“历史”字样判完整。 |
| 48 | partial | `preview.spec.js:45`；原件 G-CAND-53 | 自动轮播缺席；明示保留的手动前后导航仍缺，去 `@B05/M4` seq 692。静置无预览面只证负向。 |
| 51 | partial | `tag-display.spec.js:53`；G-CAND-56；`tag-cn.js:14` | 纠错词典入口/偏好键缺席；本行要求“中文辅助翻译仍必须实际可用”，当前无 UI 消费，随 41 去 `@B05/M4`。仅源码存在在原件中已明确不得充作验收。 |
| 57 | partial | `preview.spec.js:56`；G-CAND-62 原件 | 像素复制功能缺席；原件明示保留的 GM-035/036 预览/高清替换仍缺，去 `@B05/M4`。定位部分还受 M2S-04 影响。摘录只列负向不能抹去原件正向保留段。 |
| 75 | partial | `preview.spec.js:64`；`WaterfallPage.vue:131`；`prefs-restart.test.js:51` | 锚点回写成立；没有实际打开过预览，reload 后无预览不能证明“重启不恢复未关闭预览”。预览关闭/重启链去 `@B05/M4` seq 700；F5/相关位置段去 `@B05/M3` seq 663。 |
| 1040 | partial | `tag-display.spec.js:74`；GENERAL_LOCKED G13；冻结原件 `:8809`、`:9282` | 仅证明“不在卡片新增标签区”；旧版已有详情标签区，该区尚未还原，去 `@B05/M4` PreviewToolbar。不能以“全页面标签构件=0”证明“旧版哪里显示就继续哪里显示”。 |

**合计：in=10 / partial=11 / out=0 / 不符=4；共 25 行、25 个唯一 seq。** 一审/交付表的 21 in / 4 partial 不予采信。这里不要求立即清零 partial，也不代填终局勾选；阻断点是漏判义务、未准确登记全部缺段以及当前已接线行为错误，见 M2S-01。

seq 2、41 改 partial 的方向正确，但“去 M4 与方案完全吻合”不成立：方案 `:273` PreviewToolbar 的确承接详情标签/外链，§9 `:529` M4 也建该组件；然而 §9 `:527` 仍把翻译四态验收列为 M2 出口，§10.3 `:577` 仍把 B05-R3 标签展示面列为 M2。M4 是可信的施工归属，**不是方案已明确延期验收的事实**。需要主控按内容层处理该分工差异，并把相关跟随行一并登记；不能重做一份自我声明替代证据。

## §3 视觉基线逐构件结论

| 构件 | 冻结基线与现状 | 结论 |
|---|---|---|
| 布局/卡片间距 | L64 CSS Grid、1px 自动行、按 w/h 跨度；L66 紧凑卡片/8px；Masonry `:52`—`:60` 消费 `tokens.waterfall.cardGapPx=8` | 布局样式取值有出处；8px 单一权威成立。原件 L64 24px 未扩散。窗口行为不合格另见 M2S-03。 |
| 卡底/封面圆角 | L66 `.virtual-waterfall .posts-image-card` gainsboro、4px；Card `:65`、`:66`、`:77` | 同源，E2E 计算值灰底/4px 通过。 |
| `.posts-image-type` 基态 | L66 `background:rgba(0,0,0,.4)`，右上定位、2px 4px padding、4px 左下圆角、blur(10px) | Card `:80`—`:89` 与 tokens `:95` 同源。空格格式不同，不改变 CSS 值。 |
| `.theme--light .posts-image-type` | L66 `background:rgba(255,255,255,.4)` | Card `:92`—`:94`、Masonry `:59`、tokens `:96` 已形成真实消费；light→dark→light 的 computed style 断言亲跑通过。 |
| 上项文字色 | 原件该构件**没有 color 声明**，也没有为其规定“暗分支白字/浅分支另一字色” | 当前 Card `:80`—`:94` 无 color、随主题继承，整改正确；不能再造一个来源角标字色 token。新增 `font-size:12px` 是局部字体尺寸，不能据此声称整个构件逐字复刻，但本轮不以该微观差异单独阻断。 |
| `.posts-image-wh` | L66 白字、黑 .4 遮罩、0 8px、14px、4px 右上圆角；无 light 覆写 | Card `:95`—`:104` 同源；两主题暗遮罩用例通过。 |
| `.posts-image-actions` 悬停条 | L66 padding 2px、全宽底部、黑 .4、blur10、opacity/visibility 与 .4s | CardActions `:46`—`:58`、Card `:70`—`:73` 同源，hover 断言通过；旋转图形不符合后发要求，见 M2S-12。 |
| 右键菜单 | 原件使用实际 Vuetify v-menu；本实现也写相同标签 | 实际没有注册 VMenu/VList 等组件，是裸自定义标签，不能算复用成功，见 M2S-02。 |
| 右下筛选/按钮 | `#c2e7ff/#001d35` 来自 L66 浅色非 icon 按钮；4px 圆角在原件同类菜单按钮中存在；13px 在 L63 按钮中存在 | 未引入新色板/间距刻度。未预支 M3 全局主题验收。 |
| 黑名单模态/输入/遮罩 | 白面、黑 .4、4px、#bbb 边框及现有 Material 构件均有出处；模态位置/尺寸属同类构件拼装 | 未发现 #1976D2 扩散；白面深色适配留 M3，不据本 M 的负向测试宣称已验主题。 |
| 黑名单条目 chip | 原件 `:8810` 是 `v-chip label small outlined close`；L66 对 blacklist 的 chip 只改 margin-bottom。当前 `BlacklistModal.vue:174`—`:181` 是实底 span，底色取搜索输入框的 `#eaf1fb` | **不同源的构件语义错配**。P2 实测填充蓝底且无边框，见 M2S-11。色值“在原件出现过”不能代替“来自同类构件”。 |
| 令牌与默认色扩散 | 当前 tokens 的 waterfall 组 `:91`—`:103` 无 #1976D2；新目录没有引用既有默认 primary 来另造新面 | 默认值扩散未发现；不代表 waterfall 组每个 token 都正确使用。 |

`tests/unit/waterfall/single-representation.test.js:19`—`:28` 仅禁止 hex/rgb 字面量，`:31`—`:44` 只锁 cardGapPx 与有限文本形态。**不能发现 token 语义错配。** 它既无法识别 light 构件误取 dark token，也不能识别搜索框背景被用作 blacklist chip；也不检查组件注册、实际菜单开合、全部圆角/间距语义。当前 B05-R5 E2E 补上来源遮罩主题两支，但尚未覆盖 chip、真正右键菜单、文字色继承。以上为实证盲区，不建议为了读一份新清单再造检查层。

## §4 五项逐条结论

1. **功能完整：不成立。** 25 行均已给位置、已跑证据与判定，但实为 10/11/0/4；M2S-01 的误判会影响后续回填。M2S-02—07、11—12 另有当前实际功能/基线不符。未将 partial 本身作为禁止收口理由；只要求正确登记和当前交付段正确。两条新增 partial 的 M4 接收组件真实存在于方案，但 §9/§10.3 的 M2 出口未同步分工。gate 绿不消除这些反例。

2. **模块化：成立（按本项，不等于总 PASS）。** web 仅 import 本地视图模块、shell/store、tokens/Vue，并通过 `/api` 消费服务；routes 组装 view/repository/纯函数，无 web 反向 import server。layout-model、waterfall-model、external-links 可脱 DOM 独立测；tag-cn 是无 DOM 的取数适配器及文本求值，不能把整个模块称为纯函数。preview-model 是 Vue.observable 会话状态，非纯函数，但 Node 下无 DOM 也能运行，独立执行结果 `DOM_FREE_ROTATION=0,90,90`。这些职责没有为拆体积额外造层。旋转身份粒度错误按功能判，不把框架依赖本身误判成层次错误。

   体积亲核：钩子列出的 12 种代码扩展名 `CODE_COUNT=0`；裸命令 `ALL_COUNT=2`，pinyin-table.json 266981 B、tag-cn.json 388749 B。最大 M2 组件为 WaterfallPage.vue 9207 B，非报告所称 BlacklistModal 约 8.5 KB。

   **tag-cn.json 的 §8.9 豁免成立；“绕过体积限制的代码生成”不成立。** 文件是 11790 个顶层键、全部值均为字符串的只读词典，无可执行代码；SOURCE_RECORD.json `:114`—`:129` 登记上游、许可、字节、hash、键形/处理方式；实测完整 SHA 为 `d67f7126b3197c3579c7503ad0899bbd4356283601302957fda1c25bd916a4c7`，与登记一致。方案 §8.9/§11 P5/§14.2 明示数据文件口径，钩子 *.json 不进入代码 case，未压缩或生成产品代码来逃避 20 KB。**词典获豁免不等于翻译已有生产消费者**，后者仍失败。

3. **禁止补丁套补丁：不成立。** 本轮 r1 修正落回既有职责，未发现覆写链/兼容层/迁移修补；展示来源优先级只在 view.js `:23` 消费服务端权威，前端有效来源行已收敛为 `displaySourceRow`；黑名单导入拆分/去重仍唯一在 prefs.js `:85`。但是 M2 新复制生产导出格式，而保留服务端测试用同名实现（M2S-09）；删除状态文案/判定也出现测试版与生产版双表示（M2S-10）。最高要求本项同时要求同一业务规则一个权威实现，故整体不成立。

4. **禁止给不存在的东西加判定、校验：不成立。** resetRotation 已真删，`--wf-gap` 已真删；但 `tagHref`、loadTagCN/tagTextOf/tagTextsOf 仍为没有生产根消费者的公开面（M2S-08）。标 partial 只修正记账，不能豁免此条。新建“加载更多”分支依赖服务端从不返回的 pageCount（M2S-06），其条件在真实载荷下永远不成立。未要求加未来下载/导航的空按钮或回退。verify-readers 的 `keys=867` 不检查导出函数死子图，不能据此声称上述公开面有消费方。

5. **必须留下良好的修改空间：不成立。** 有效来源行、视觉 token 值、会话旋转存储等已有单点，但导出格式与已删除状态仍两份（M2S-09/10）；组件依赖未注册会把“改菜单”变成修全局注册与假绿测试（M2S-02）；页身份在 key 中有 pageKey，动作/角度却只存 workId，导致一个页面语义在几处采用不一致身份粒度（M2S-04/05）。需要收敛既有职责，不新增补丁层。

## §5 gate 亲跑原文与独立反例

### §5.1 指定 gate

PowerShell 默认把 npm/npx 解析成受执行策略限制的 ps1。本轮首次 `npm run build` 因此未启动；改用同安装目录的 npm.cmd/npx.cmd，未更改系统执行策略。首次 npx 还因继承的 socks5h 代理报协议错误；仅在该子进程环境清除 HTTP_PROXY/HTTPS_PROXY/ALL_PROXY，NO_PROXY 设 localhost,127.0.0.1 后完成。构建、测试目标、断言与项目配置均未改。Playwright 加 `--output=<本轮临时目录>/playwright` 隔离结果文件。

```text
$ npm.cmd run build
✓ 597 modules transformed.
../../dist/web/index.html                   0.44 kB │ gzip:  0.32 kB
../../dist/web/assets/index-Blks3ovL.css  756.65 kB │ gzip: 91.90 kB
../../dist/web/assets/index-DI6K00Ax.js   318.81 kB │ gzip: 95.78 kB
✓ built in 23.30s
EXIT=0

$ node --test
ℹ tests 935
ℹ suites 0
ℹ pass 934
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17891.6538
EXIT=0

$ npx.cmd playwright test tests/e2e/waterfall --output=<本轮临时目录>/playwright
  ok 28 [chromium] › tests\e2e\waterfall\waterfall.spec.js:186:1 › B05-R5 视觉基线：多列原始比例＋8px 间距＋4px 圆角＋gainsboro 卡底＋遮罩按主题分支取原件值（计算样式） (502ms)
  ok 29 [chromium] › tests\e2e\waterfall\waterfall.spec.js:231:1 › 122 刷新失败保留旧已提交页面可用并给出错误提示 (577ms)
  29 passed (4.3m)
EXIT=0

$ node tools/verify-batch-plan.mjs
PASS V1–V7
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=867

$ node D:/tmp/b05-fp.cjs
FILE=398 BYTES=26332
SHA=d4cbf3af4ff0cd4b55d3f3e6d0f058b5e85ca036e3cca76d270d98bdc824021b

$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
D:\program files\tools\codeg-YDP\src\server\pinyin-table.json 266981
D:\program files\tools\codeg-YDP\src\server\tag-cn.json       388749
ALL_COUNT=2
CODE_COUNT=0
```

补充需求包完整性亲跑：

```text
$ python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
{"status": "PASS_PACKAGE_CHECKS_ONLY", "files": 102, "G": 536, "nonG": 572, "do_not_reask": 123, "byte_preserved_entries": 38, "module_G_coverage": 536, "business_code_files": 1, "utility_scripts": 1, "old_implementation_payloads": 0, "source_archive_compared": false, "zip_compared": true, "functional_tests_executed": false}
EXIT=0
```

旧翻译脚本并非本环境缺件：亲跑 `node D:/tmp/b05-tagrepro.mjs` 成功。触发/缓存输出可复现：locale=en 不取数、zh_CN 11790 键；缓存第二次 fetch 仍=1；异常路径 translateTags 抛出、另一函数吞异常。它是冻结函数在 stub 环境的复现，不是当前 UI 四态，也不是旧站在线浏览器实机证据。脚本展示字符串部分手工加了下划线键回退，不能把这一输出倒写成 L9210 的原始行为；现有 repro.md §2 已说明原键形缺陷，故不另计阻断。统计 `281345 B` 实际是脚本 cached.length 字符数，亦不充作数据文件字节证据。

### §5.2 P1/P2 独立浏览器探针（亲跑，exit=0）

以下是最后一次运行的实际输出；临时目录名随运行变化：

```text
VIRTUAL_VISIBLE_UNRENDERED=[{"index":0,"id":"1","top":-2444,"bottom":5975}]
LOAD_MORE_COUNT=0
VIEW_STATE={"page":1,"pageCount":0,"pageCountKnown":true}
SEEK_FAILED_STATUS=500
SEEK_ERROR_UI={"global":0,"refresh":0,"reasonVisible":false}
CONTEXT_BEFORE_RIGHT_CLICK={"rawMenus":13,"realMenus":0,"itemVisible":true}
CONTEXT_MENU_GEOMETRY={"before":{"x":8,"y":365,"width":96,"height":21},"after":{"x":8,"y":365,"width":96,"height":21}}
BLACKLIST_CHIP_COMPUTED={"background":"rgb(234, 241, 251)","border":"0px none rgba(0, 0, 0, 0.87)","classes":"blacklist-modal__chip"}
MULTIPAGE_ROTATION=["matrix(0, 1, -1, 0, 0, 0)","matrix(0, 1, -1, 0, 0, 0)"]
REVEAL_P1_EXPECTED="D:\\tmp\\r275-wf-e2e-1LBwl5\\lib-root\\artistA\\100 p1 artistA.png"
REVEAL_P1_ACTUAL=[["explorer",["/select,","D:\\tmp\\r275-wf-e2e-1LBwl5\\lib-root\\artistA\\100 p0 artistA.png"],{"detached":true,"stdio":"ignore"}]]
EXIT=0
```

P1：45 张真实临时库已发布作品，第一张合法长图 800x16000，1280×900 视口滚至 2500；其容器仍跨越视口，却没有 WaterfallCard。不是空库、未发布作品或猜测极限。

P2：同一 work 的 p0/p1 两页卡，各有独立本地文件。先核菜单未点击便可见，再实际点击第一张旋转和第二张定位。黑名单另加不命中任何作品的 foo 以取 chip 计算样式。跳页 500 探针是直接调用现有组件 seekTo 来隔离“加载更多入口缺失”这个前置缺陷，**不声称它由缺失按钮触发**。

复跑：先 `npm.cmd run build`；将下列代码存为临时 `.mjs`，在仓库根 `node <临时脚本>`。代码仅使用现有测试夹具/临时数据库和本机 Chrome，spawn 为夹具记录桩，不打开资源管理器、不读生产数据；不改 src/tests。当前脚本是观察反例的命令，exit=0 表示采集完成，不代表产品通过。

```javascript
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const root = process.cwd();
const require = createRequire(path.join(root, 'package.json'));
const { chromium } = require('playwright');
const { startWaterfallEnv, seedWaterfall } = await import(pathToFileURL(
  path.join(root, 'tests/e2e/fixtures/waterfall-env.js')));

async function run(makeData, inspect) {
  const env = await startWaterfallEnv();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const ids = await makeData(env);
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto(env.baseUrl);
    await page.locator('[data-testid="waterfall-card"]').first().waitFor();
    await inspect(page, env, ids);
    await context.close();
  } finally { await browser.close(); await env.close(); }
}
await run(async env => {
  const ids = await seedWaterfall(env, { count: 45 });
  env.db.prepare('UPDATE work_version SET resolution=? WHERE work_id=?')
    .run('800x16000', ids.workIds[0]);
  return ids;
}, async page => {
  await page.evaluate(() => scrollTo(0, 2500));
  await page.waitForTimeout(200);
  console.log('VIRTUAL_VISIBLE_UNRENDERED=' + JSON.stringify(await page
    .locator('[data-testid^="waterfall-item-"]').evaluateAll(els => els.flatMap((e,i) => {
      const r=e.getBoundingClientRect();
      return r.bottom>0 && r.top<innerHeight && !e.querySelector('[data-testid="waterfall-card"]')
        ? [{index:i,id:e.dataset.workId,top:r.top,bottom:r.bottom}] : [];
    }))));
  console.log('LOAD_MORE_COUNT=' + await page.getByTestId('waterfall-load-more').count());
  console.log('VIEW_STATE=' + JSON.stringify(await page.getByTestId('waterfall-page')
    .evaluate(el => ({page:el.__vue__.page,pageCount:el.__vue__.pageCount,
      pageCountKnown:el.__vue__.pageCountKnown}))));
  await page.route('**/api/waterfall/page?*', r => r.fulfill({status:500,body:'seek-down'}));
  const response=page.waitForResponse(r => r.url().includes('/api/waterfall/page?'));
  await page.getByTestId('waterfall-page').evaluate(el => el.__vue__.seekTo(2));
  console.log('SEEK_FAILED_STATUS=' + (await response).status());
  await page.waitForTimeout(250);
  console.log('SEEK_ERROR_UI=' + JSON.stringify({
    global:await page.getByTestId('waterfall-error').count(),
    refresh:await page.getByTestId('waterfall-refresh-error').count(),
    reasonVisible:/HTTP 500|seek-down|跳转未完成|加载失败/.test(await page.locator('body').innerText())
  }));
});
await run(async env => {
  const ids=await seedWaterfall(env), w=ids.workIds[0];
  env.db.prepare('UPDATE work_version SET page_key=? WHERE work_id=?').run('p0',w);
  env.db.prepare('INSERT INTO work_version (work_id,source,source_pid,resolution,page_key,page_basis,created_at) VALUES (?,?,?,?,?,?,?)')
    .run(w,'Y','100','800x600','p1',null,1700000000000);
  for (const p of ['p0','p1']) env.seed.localFile({artistId:ids.artistId,
    relPath:`artistA/100 ${p} artistA.png`,present:1,owned:1});
  return ids;
}, async (page,env,ids) => {
  const cards=page.locator(`[data-work-id="${ids.workIds[0]}"]`);
  await cards.nth(1).waitFor();
  console.log('CONTEXT_BEFORE_RIGHT_CLICK=' + JSON.stringify({
    rawMenus:await page.locator('v-menu').count(),realMenus:await page.locator('.v-menu').count(),
    itemVisible:await cards.nth(0).getByTestId('ctx-open-external').isVisible()}));
  const before=await cards.nth(0).getByTestId('ctx-open-external').boundingBox();
  await cards.nth(0).click({button:'right',position:{x:150,y:100}});
  const after=await cards.nth(0).getByTestId('ctx-open-external').boundingBox();
  console.log('CONTEXT_MENU_GEOMETRY=' + JSON.stringify({before,after}));
  await page.getByTestId('filter-blacklist').click();
  await page.getByTestId('blacklist-input').fill('foo');
  await page.getByTestId('blacklist-add').click();
  console.log('BLACKLIST_CHIP_COMPUTED=' + JSON.stringify(await page.getByTestId('blacklist-chip')
    .evaluate(e => ({background:getComputedStyle(e).backgroundColor,
      border:getComputedStyle(e).border,classes:e.className}))));
  await page.keyboard.press('Escape');
  await cards.nth(0).hover();
  await cards.nth(0).getByTestId('card-rotate').click();
  console.log('MULTIPAGE_ROTATION=' + JSON.stringify(await cards.getByTestId('card-cover')
    .evaluateAll(els => els.map(e => getComputedStyle(e).transform))));
  await cards.nth(1).hover();
  await cards.nth(1).getByTestId('card-reveal').click();
  await page.waitForTimeout(150);
  console.log('REVEAL_P1_EXPECTED=' + JSON.stringify(path.join(env.libRoot,'artistA/100 p1 artistA.png')));
  console.log('REVEAL_P1_ACTUAL=' + JSON.stringify(env.spawnCalls));
});
```

## §6 发现清单（12 个阻断原因）

### M2S-01 · 阻断：正向保留段漏判，21/4 不能作为后续回填依据

- 位置：`m2-seq-table.md:10`、`:11`、`:27`—`:33`；`m2-report.md:58`—`:59`；方案 `:527`、`:577`。
- 原件依据：G-CAND-05/06/48/52/53/56/62、GENERAL G13 的明示保留段，以及本次派单“缺一句即 partial”。
- 事实：负向枚举没有证明标签展示、标签外链、前后导航、DPY 等正向能力；51 原件还明确排除“源码存在即运行验收”。1040 全页面没有标签区，与“旧有详情标签区继续显示”不是同一命题。另有 24/36/38/42 行的实际行为反例。
- 为何阻断：记录会把尚缺义务回填成完成；不是措辞问题，也不是以 partial 清零为收口条件。改法：按 §2 修正判定与全部缺段归属，按内容层处理翻译/R3 的 M2 出口与 M4 接收分工，保留已交付证据；不要求本轮硬造详情面。

### M2S-02 · 阻断：右键菜单所需组件未注册，实际没有菜单

- 位置：`CardContextMenu.vue:5`—`:17`；`src/web/shell/theme.js:7`—`:10`；`waterfall.spec.js:67`—`:71`。
- 原件依据：冻结原件 L66 及原右键 v-menu 构件，GENERAL seq 1065 必须继承原悬停/右键行为。
- 事实：theme.js 仅注册 VApp/VAppBar/VBtn/VMain，菜单组件也未局部 import/register。P2 实测 rawMenus=13、realMenus=0，右键前菜单项已可见；右键前后框位置完全一致。`open/x/y` 未被真正的 Vuetify 菜单消费。
- 为何阻断：写出标签不等于功能存在；当前 E2E 只查点击后 visible，没有证明之前隐藏/随后按坐标打开，故假绿。修复既有组件注册/菜单承载，并在现有用例证明实际开合与坐标；不另建第二菜单。

### M2S-03 · 阻断：平均跨度窗口会删掉仍可见的卡片

- 位置：`layout-model.js:41`—`:52`；`WaterfallMasonry.vue:67`—`:85`；`layout-model.test.js:23`—`:38`。
- 原件依据：G-CAND-47 明示保留虚拟瀑布流；GM-197“只渲染当前可见附近卡片”，并非允许删掉当前可见图；GENERAL seq 1065 浏览行为基线。
- 事实：P1 长图容器 top=-2444、bottom=5975，仍覆盖视口，内部 Card 却被 v-if 移除。平均高度×下标范围没有表达各卡实际占据的区间。单测用同一平均公式作预期，没验证真实可见容器与渲染卡集合。
- 为何阻断：真实浏览空图，属于当前布局责任；修既有布局/窗口计算并用混合高宽比的真实滚动反证，不新增低资源开关或全量旁路。

### M2S-04 · 阻断：多页卡片定位丢失 pageKey，p1 实际定位 p0

- 位置：`WaterfallPage.vue:204` 仅传 workId；`routes.js:98`—`:102`；`view.js:59`；`repository.js:101`—`:106` 取任意首个有 relPath 的卡。
- 原件依据：G-CAND-29、G-CAND-41、G-CAND-43 / GM-114 的卡片定位；GM-022（seq 646）各页独立卡片（仓库 `:5` 已据此建模）。
- 事实：P2 当前点击 p1，其已登记文件是 `100 p1 artistA.png`，spawn 实录却是 `100 p0 artistA.png`。单页 Y100 用例不能证明多页正确。
- 为何阻断：本 M 已交付的实际动作选错文件；须让既有链携带唯一页级身份并匹配该页，不以首个文件回退，不另造定位实现。

### M2S-05 · 阻断：不同图片页共享旋转角度

- 位置：`preview-model.js:8`—`:20`，CardActions `:39`、Masonry `:105` 只以 workId 读写；Masonry `:8` 的渲染 key 已包含 pageKey。
- 原件依据：D019-1 `:22` 的对应封面/详情图片实时旋转；D019-4 `:47` 当前显示角度；seq 646 各页独立卡片。
- 事实：P2 只点击 p0 的旋转，p0/p1 都变成 90° matrix。两个不同的图片页被当成同一角度事实；不是“同一图片封面/详情同步”。
- 为何阻断：当前按钮动作错误，不能只登记维护风险。应在既有角度事实中统一正确图片身份，供卡片与未来该页详情共同消费；不创建第二套角度状态。

### M2S-06 · 阻断：分页消费不存在的 pageCount，加载更多永远不可见

- 位置：`snapshot.js:13`—`:23` 未出 pageCount，`:39` 只存内部事实；Page `:124`—`:126` 将缺值置 0，模板 `:21` 要 page<pageCount。
- 原件依据：G-CAND-118/119 保留 PF-080 合法首次加载/加载更多；方案 §5.1/§5.2/§9 的本体分页消费；最高要求 4 不写不可达分支。
- 事实：P1 45 张作品、首屏 40 张，pageCountKnown=true、page=1、pageCount=0，LOAD_MORE_COUNT=0。现有套件只播种 12 张，故未覆盖第二页入口。
- 为何阻断：当前交付页面无从加载后五张，且新增条件消费一个未出料字段。修既有生产者/消费者契约，最终页数仍从权威快照得出，不用当前页长度猜末页；不能仅写“页码框随 M3”来掩盖现有本体入口失效。

### M2S-07 · 阻断：跳页失败没有用户可见原因

- 位置：`WaterfallPage.vue:144`—`:155` catch 空块。`refreshError` 只在 refreshView 写入，不覆盖 seekTo。
- 原件依据：G-CAND-121 明文失败应保留旧画面、给出原因并允许重试；G-CAND-122 当前冻结视图其他页失败也回此口径。
- 事实：P1 注入 page 500 后 SEEK_FAILED_STATUS=500，但 global=0、refresh=0、reasonVisible=false。后端状态码不等于页面给出错误；catch 注释“非 ok 已在响应内如实报”不成立。
- 为何阻断：一审 O-11 应升阻断。虽真实按钮先被 M2S-06 挡住，seekTo 是现有加载链责任，修入口不会修掉此错误。直接调用组件是隔离两个缺陷，未造未来需求。修本页现有错误反馈职责，不再加一套页面状态机。

### M2S-08 · 阻断：四个公开函数处于零生产消费者的子图

- 位置：`external-links.js:21 tagHref`；`tag-cn.js:14 loadTagCN`、`:28 tagTextOf`、`:35 tagTextsOf`。
- 原件依据：最高要求 4“不放无调用方的公开面”“不为以后可能写回退”；本次派单要求 grep 函数导出，TEST_ONLY 不能自动放行新公开面。
- 事实：全 src 非注释引用仅在定义/上述死子图内部；外部消费者只有 unit，tag-cn 端点由 E2E page.evaluate 手动取一次，不是应用消费者。tagTextOf 被 tagTextsOf 调用，不能把同一死子图内部引用计成生产链。
- 为何阻断：M2F-01/02 改 partial 只闭合误判，不闭合第 4 项。要么随真实消费方交付，要么推迟这些公开面到同一归属点；不得为“保住函数”增加假调用。若保留并接线，还需按冻结原件 `:9283`/`:9287` 区分 Y `/post?tags=` 与 D `/posts?tags=`，当前 tagHref 对所有来源硬拼前者，不能沿 Y 单源测试宣称跨来源正确。

### M2S-09 · 阻断：黑名单导出格式两份实现

- 位置：`prefs.js:80`—`:81` 与 `BlacklistModal.vue:117`—`:118`；前者只由 `prefs-restart.test.js:65` 使用。
- 原件依据：最高要求 3 同一业务规则一个权威实现、最高要求 5 同一事实不得多处表示；方案 §3.2 单一实现。
- 事实：两处都实现 String/map/join 换行的导出格式，生产走模态内联，领域用例测另一份。M2 明确把黑名单 UI 复制/导出作为附加交付，并由 blacklist E2E 实点，不能称“本 M 未交付导出链”而只观察。
- 为何阻断：改导出格式须改两份且可能测试与生产分离。应收敛到一个有实际消费者的职责，或删除没有责任的那份；不能加导出端点/适配层只为制造消费者。

### M2S-10 · 阻断：已删除状态判定/文案为测试版与生产版双表示

- 位置：`filter.js:8`、`:19`—`:24` 的 isDeleted/deletedLabelOf/DELETED_LABEL；`waterfall-model.js:53` 再写 present===0 与同文案。
- 原件依据：最高要求 3/5；GM-026（seq 645）已删除可辨识状态。
- 事实：服务端这组声明在 src 无外部消费者，仅 filter.test.js 使用；M2 新增 UI statusBadge 实现同一事实，E2E 只覆盖 UI 版。这不是进程间传输两个投影，而是保留一份没有生产消费的规则实现再新写一份。
- 为何阻断：小改删除状态文案/判定会牵动两套权威及两套不同测试。收回既有职责的一份表示；不要求 web import server，也不授权为此新建公共层。

### M2S-11 · 阻断：黑名单 chip 借用搜索输入框底色，偏离同类构件基线

- 位置：`tokens.json:102 chipBackground=#eaf1fb`；`BlacklistModal.vue:174`—`:181`。
- 原件依据：最高要求及 AGENTS §0 的视觉同类构件要求；冻结 L66 的 #eaf1fb 用于 app-bar-tag-input；真实黑名单 selection 在 `:8810` 为 `v-chip label small outlined close`。本地 Vuetify CSS 也明确 outlined chip 使用 solid 边框。
- 事实：P2 实测新条目蓝实底、border=0px none；没有复用原件黑名单 outlined chip 的构件语义。原件对该 chip 的 L66 定制只有 margin-bottom:4px。
- 为何阻断：不是色值精度或文风，而是来自别类构件的视觉替换。回到同类 chip 责任/取值，不给错误映射再套一个 token 或覆写。single-representation 目前不能发现此错误。

### M2S-12 · 阻断：旋转按钮以文字取代了已锁定同形图标

- 位置：`CardActions.vue:6`、`:16`、`:65`；`m2-report.md:51` 的“动作图标以文字承载”选择。
- 原件依据：D019-1 `:22` 明文要求与“查看大图”菜单旋转按钮同一图形；冻结原件 `:2469` 给出 mdiRotateRight SVG path，`:9609` 为实际消费。
- 事实：交付只有“旋转”两个字，未使用该图形；不能以未装图标字体、零依赖的 [选择] 覆盖明确 Locked。自适应前景的已锁定义务也未交付/登记归属，当前 `:65` 固定 maskTextColor；具体色号可以选择，不等于可以取消适应行为。
- 为何阻断：M2 已交旋转按钮，图形义务即在当前交付面；下载执行链与按钮邻接的未交付部分可以准确归属后续，不得把本项改成“未来再说”却声明按钮已完整。修在既有按钮职责，复用授权图形，不为图形引入另一套图标系统。

以上 12 项按独立原因计数；同一定位错误影响 24/36/38，只计 M2S-04 一次。没有因措辞、时间耗时、历史指纹或未清零欠账另计阻断。

## §7 一审结论的采信与不采信

### §7.1 r1 六条逐条复核

| 一审项 | 独立核到的当前事实 | 结论 |
|---|---|---|
| M2F-01 | seq 表 `:9` 已为 partial；tagHref 没有 UI 消费；sourceWorkHref hover 有实际打开记录 | **原误判已改正**；但零消费者本身仍违反第 4 项，M2S-08；分工并非与 §10.3 完全一致。 |
| M2F-02 | seq 表 `:25` 已为 partial；词典端点/单测存在、组件消费者没有 | **原误判已改正**；不采信由此推出功能或结构已完整，M2S-01/08。 |
| M2F-03 | Card `:92`、Masonry `:59` 与 token 形成真消费；原件该构件不设字色；本轮 B05-R5 真实两主题计算样式绿 | **该具体视觉错误已闭合**，不重复阻断。其他构件基线仍须单判。 |
| M2F-04 | 全 src/tests `resetRotation` 0 命中；文件止于 rotate90 | **已闭合**。不能把删除一项解读成所有零消费者导出清零。 |
| M2F-05 | refreshView catch 只写 refreshError，旧 masonry 保留；新增 122 用例亲跑绿 | **该刷新失败错误已闭合**。seekTo 是另一条失败链，仍不反馈，见 M2S-07。 |
| M2F-06 | 前端有效行谓词仅 `waterfall-model.js:36` 一处，两消费者为 sourceIdDisplay/sourceWorkHref；无反向依赖 | **该前端重复已闭合**。跨进程服务端 selectedRowOf 是取元数据的现有边界，本轮不强迫共用代码。 |

八份历史红绿输出均亲读：03 的探针文件已删、05 行号位移；04 定义命中 1→0、06 谓词 2→1，与当前树相符。只读边界下没有再次回退/修改候选来造红。历史输出与本轮实际绿态的支持范围已区分。

### §7.2 r2 的 M2R2-01/02/03

| 项 | 复核结论 |
|---|---|
| M2R2-01 | **补齐**。m2-report.md `:87` 已说明 r1 未动、r1b 已删，当前 `--wf-gap` 0 命中，描述与文件一致。 |
| M2R2-02 | **补齐**。seq 表 `:9` 为 external-links `:13/:21`，与实际导出行相同。 |
| M2R2-03 | **说明已补齐，但命令仍非原样可跑**。m2-fix-r1b.md 文末明确探针已删、旧行号和历史输出性质。本轮用现有 B05-R5/122 重新执行验证绿态；不把历史命令可复跑性偷换为已恢复。 |

上述三条不另阻断。r2 使用 mtime 而非完整两轮字节 delta 证明“仅七文件改动”，本轮没有那一时点的全文件快照，**不采信这种排他性证明**；本轮按当前整个候选全量审核，不依赖它获得增量资格。r2 曾回退候选后恢复，也不授权本席重复其写产品操作。

### §7.3 O-01…O-19 逐项

| 观察项 | 本席结论及是否升级 |
|---|---|
| O-01 框架依赖 | preview-model 确实 import Vue，非纯函数；Node 无 DOM 能运行。作为 UI 会话态可接受，不单独阻断。r1 前文称“无单测”、后文称存在 preview-model.test.js，后者文件并不存在，不采信该文件声明。 |
| O-02 翻译四态造态 | 事实成立；纯函数自等不证明浏览器选文稳定。随 41/51/1040 的 partial 和 M2S-01/08 处理，不能当已验四态。 |
| O-03 方括号断言过宽 | 仍存在 `tag-display.spec.js:36`。不把潜在假阳性当当前功能反例，暂不阻断；它也没有证明翻译成功。 |
| O-04 剪贴板 stub | **不采信。** 当前 blacklist.spec.js `:20/:53/:62/:65` 是真实权限授予和 navigator.clipboard 读写；没有注入剪贴板 stub。window.open 的记录桩不等于剪贴板桩。 |
| O-05 页首锚点 | 写的是当前逻辑页首作品，事实成立；不是最后被用户逐张查看的图片。原件“附近”没有锁定更强逐张定位，本轮不另造约束；缺预览/F5 的保留段仍 partial。 |
| O-06 两测试口径 | 成立：npm test 有显式 glob，裸 node --test 935。当前本席按派单裸命令跑，不把二者混记。 |
| O-07 m2-build.txt 缺件 | 文件确实没有；亲跑 build 成功，不因缺这份历史构建日志单独阻断。 |
| O-08 最大组件 | 报告数字陈旧；实际 Page 9207 B，Blacklist 6924 B，均合规。不因大小叙述错误单独阻断。 |
| O-09 --wf-gap | 已真删，0 命中，关闭；不采用其“最初幻觉”的过程说法推翻当前事实。 |
| O-10 双导出格式 | **升阻断 M2S-09。** M2 已实际交付复制/导出 UI，“M2 未交付”与本轮产品/报告附加交付不符。 |
| O-11 seekTo 吞错 | **升阻断 M2S-07。** 有明确 G121 依据与浏览器 500 反例，不能因 25 行未单列 G121 免除本次新增消费链责任。 |
| O-12 列数阈值 | 单测未测精确边界，仍是盲区；未见 tokens 内另存该阈值表，故不采信“两份表”表述。不以猜测边界期望阻断。另：r1 §3 中把多页旋转共用 workId 也称 O-12，该事实现已实跑，**按 M2S-05 阻断**，不与观察表序号混淆。 |
| O-13 令牌语义锁盲区 | 成立，不能检测语义错配；本轮实际 chip 错配按 M2S-11 阻断，锁本身的盲区不是另一个阻断。 |
| O-14 maskBackgroundLight 零消费 | 已消解，Masonry 绑定、Card light 分支实际消费。不能从这一项消解推断所有 token 语义正确。 |
| O-15 Vue 2 angles 整体替换 | 当前机制可运行，已有成因注释；不要求再加预防层。身份粒度错误另归 M2S-05。 |
| O-16 错误 light 断言 | 已改成白/黑/白两主题真实计算样式并亲跑通过，关闭。 |
| O-17 旧翻译脚本仓外 | 仓内不包含脚本属实，但本次给定环境 `D:/tmp/b05-tagrepro.mjs` 在盘且亲跑成功，不能称当前不可运行；不冒充旧站实机或当前 UI 四态，限定如 §5.1。 |
| O-18 keys 口径 | 本轮明确实算顶层 11790 键，全部字符串值；hash/bytes 与登记一致。缺“顶层”二字本身不阻断。 |
| O-19 readers 不查函数导出 | 成立；本轮另做函数导出全树引用扫描，发现 M2S-08。是否扩展工具不是本轮施工义务，不以新检查器替代修当前死公开面。 |

## §8 深色主题两条 fixme 的裁定

**接受有条件挂账，不因两条 fixme 单独增加阻断。** 当前 `SourceButtons.vue:38`—`:44` 的 theme-toggle 只在 mode=list，App home 已替换 WaterfallPage，画师侧栏仅用 row；账号按钮测试中的真实目标因此缺失。visual `:165`、`:223` 两条 test.fixme 对应 G-CAND-188/191；原断言体仍在文件，不是已经完成的深色验收。

条件：

1. 作为 `@B05/M3` seq 128/521 的明确欠账，M3 出口恢复到现存活面，保留原状态色、2px 边框、暗底等断言，不降低义务。恢复时还须打开侧栏访问实际 row 账号按钮，不能仅把 fixme 改为 test 后继续找已退役宿主。
2. 两条只代表账号按钮深色验收未闭合；不得把全回归的 2 skipped 写成“所有验收全部通过”。本席的 waterfall 29 passed 不包含这两条，不能拿它抵消。
3. 若 M3 没有交付可达主题触发面，M3 必须报告其未完成归属/原因，不能无限顺延并继续称主题已交付。

同意其责任分期，不同意“原断言逐字仍在，所以恢复时无需接线调整”或“全局主题已通过”的推论。

## §9 自检与写入边界

- §2 数据表恰好 25 行，唯一 seq 与机检摘录完全相等；合计 10+11+0+4=25。未以表的 25 行齐全代替原件保留段核查，也未做 G 行终态回填。
- 指定 build、裸 node --test、waterfall E2E、四校验器、指纹、两种体积口径均亲跑；node fail=0，四校验器末行 PASS，指纹与派单一致。所有额外反例都使用临时真库/本机浏览器；未回退或修改候选造红。
- 本席没有写 src/tests、方案、账目、冻结原件或既有报告。候选开审/收尾 SHA 相同。只新增本报告及审核临时文件。临时目录 `D:/tmp/b05-m2-sr1-336b5fe35bb94aba91aa3a0a877b0964` 尚未清理：已核对绝对路径和全部 15 个自生成文件，递归清理及更窄的逐文件清理均被自动审批策略拒绝，返回原因只有 `blocked by policy`；未执行删除，也未改换机制绕过拒绝。日志、探针与 Playwright output 因此保留在该目录，未完成派单要求的临时文件清理。可复跑代码和必要输出已完整摘入本报告。
- gate 固有副作用需如实区分：build 重建 dist/web；既有 proof.js `:26` 固定把每例截图写往 `artifacts/B03/screenshots/<spec>/`，`--output` 不重定向这些截图。本轮 29 例会写该输出区，那里已有前轮截图；本席没有事前逐图备份，不能声称该区逐字节未被覆盖。为避免误删前轮证据，未按 mtime 删除或回滚既有截图区；这些输出不作为本报告新增验收依据。没有把“候选指纹不含 artifacts”误说成“全仓零副作用”。
- 发现清单按独立原因计 12 项；格式/文风、已说明的历史输出、JSON 数据体积、两条有归属 fixme 均不另计阻断。只读二审到此结束，不自行整改或回填。
