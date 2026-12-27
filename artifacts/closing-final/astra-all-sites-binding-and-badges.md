# 全站点绑定与归档命名

基线 `1f115fa1116341a9ff6f171b0230da9f7129b073`。专项入口 `node --test tests/integration/platform/119-all-sites.test.mjs`。最终执行席验证通过，3684 项中 3682 通过、0 失败、2 跳过，`CODE_COUNT=0`，四条校验器全部 PASS。尚未独立审核。

## 交付范围与排序

2026-12-15，本轮按用户后发要求修改绑定、列表、下载和归档。保留原始规则账与终局勾选表，未提交、推送或执行生产库迁移。

| 用途 | 实际生效顺序与限制 |
| --- | --- |
| 画师按钮与绑定菜单 | Pixiv（P）→ Yande.re（Y）→ Danbooru（D）→ 一手来源 → 已启用的类 Yande 来源。同站账号保持原顺序并编号，隐藏停用账号不挪用编号。 |
| 一手来源 | Twitter/X（TW）→ Bluesky（BL）→ Skeb（SK）→ Misskey（M）→ Pawoo（PA）→ ArtStation（A）→ DeviantArt（DE）→ Tumblr（TU）→ Newgrounds（N）→ Bilibili（BI）→ Weibo（W）→ Lofter（L）。 |
| 类 Yande | 按登记键忽略大小写排序，同值按原键定序。K（Konachan）→ S（Sakugabooru），其他已启用实例按键插入。待验证站点不自动启用，停用实例的既有绑定仍可查。 |
| 文件夹名 | YWiki → Y → P → D → 上述一手顺序 → 上述实例顺序。YWiki 显示 Y。取当前有效来源名，无来源名沿用现用名，不推测站点。列表保留已有展示名，右侧仅标取名来源。启动改名只用本轮校验通过的名字和已有 YWiki 事实。 |
| 抓取 | `activeAccountsOf` 过滤未启用来源，再按按钮序稳定枚举同一画师的账号。并发完成顺序由调度器决定，保留已有端口、登录及重试约束。 |
| 下载 | 图片序固定子序列 Y → P → D。新登记一手来源按上表插位，其他实例默认按登记先后入队尾，已保存的相对顺序保留。正式下载按生效图片序选可用版本，确认缺失才换源，离线、暂时失败或缺登录态按原规则等待。 |
| 标签与标准名 | 标签序默认 Y → P → D，标准名设置默认 Y → D → P。新来源在这两维按登记顺序追加，保持独立调序，标签取当前有效最高源，不跨站混合。 |

[选择] 一手来源复用平台目录声明顺序，避免另建人工排名。实例使用登记键，避免因异步抓取先后导致按钮跳位。下载沿用既有图片序与用户调序，避免按按钮顺序重排已保存设置。缩写按当前站点集合计算，上表对应 K、S 同时在内的 17 站。单字符键保留，首字母冲突时多字母站点按名称后续字母选未用组合，必要时按字母表补足。没有 S 或其他同首字母来源时 Skeb 可显示 S。

## 实现与可运行证据

| seq | 实现位置 | 证据 |
| --- | --- | --- |
| 119、126、135 | `src/server/platform/artist-sites.js:6`、`src/server/artist-panel/query.js:77`、`src/web/artist-panel/SourceManagerModal.vue:96`、`src/web/artist-panel/SourceButtons.vue:87`、`src/web/artist-panel/panel-model.js:23` | `tests/integration/platform/119-all-sites.test.mjs:17` 逆序绑定 19 个来源（含两个冲突键），验证缩写唯一、优先级和文件夹来源。`tests/unit/b03/119-source-button-order.test.mjs` 验证 Vue 按钮编号、主页及 TW:31 检索。 |
| 541、562 | `src/server/identity/names.js:18`、`src/server/wiring/artist-rename.js:157`、`src/web/artist-panel/ArtistRow.vue:51` | `tests/integration/identity/541-gallery-bound-name.test.mjs:8` 验证 Y 归档后 P 接替。119 用例覆盖 YWiki，`tests/integration/identity/names.test.js:160` 覆盖三次改名。 |
| 594、835、946 | `src/server/identity/input-resolve.js:311`、`src/server/wiring/platform-clients.js:64`、`src/server/wiring/platform-clients.js:74` | `tests/integration/platform/119-all-sites.test.mjs:55` 由 S 作品链接和 K 标签链接进入识别、绑定、按核实标签取作品及列表导航。`tests/integration/platform/594-firstparty-worker.test.mjs:27` 等覆盖一手来源元数据和作者过滤。 |
| 708、1030 | `src/server/platform/gallery-worker.py:161`、`src/server/platform/firstparty-catalog.js:94`、`src/server/download/card-resolver.js:120`、`src/server/download/service.js:158`、`src/server/download/naming.js:6` | `tests/integration/platform/119-all-sites.test.mjs:43`、`:87` 与 `tests/integration/download/708-card-payload.test.js:101`。本机 gallery-dl 1.32.22 实际模板给出 `tumblr_` 与 `_42_01.jpg`、`yandere_42_abc.jpg`、`42_p1.jpg`。`A:B` 安全化后得到 `A_B/tumblr_A_B_42_01.jpg`。 |
| 710、726、738 | `src/server/library/naming.js:109`、`src/server/library/scanner.js:76`、`src/server/library/repository.js:118` | `tests/integration/download/710-local-complete-library-scan.test.js:55` 覆盖默认名及已有版本的无来源前缀文件。`726-version-in-flight-coexist.test.js:63` 验证新旧版不覆盖，`738-deleted-redownload.test.js:21` 验证删除后重下。 |
| 1036、1091 | `src/server/platform/priority.js:47`、`src/server/download/card-resolver.js:137`、`src/server/artist-panel/query.js:154` | `tests/unit/platform/1036-image-site-order.test.mjs` 与 `1091-binding-registration.test.mjs` 验证图片插位、三序独立、用户调序保留和停用实例菜单。 |
| 7、25、1046 | `tests/unit/b11/7-no-source-write.test.mjs:27`、`src/shared/artist-profile.js:1`、`src/web/shell/BindingCandidateDialog.vue:6` | `tests/integration/notifications/25-candidate-preview.test.mjs:55`、`:90` 验证明细与预览中的本地画师及 P/Y/D 档案链接。B11 重新定位实际 GET 入口，断言入口和表单边界存在，保留禁止收藏写入及反搜隔离检查。 |

### 命名边界

gallery-dl 返回的文件名按提取器默认模板格式化，在当前含画师字段的 Tumblr 模板中仅替换 `{blog_name}`，以已有画师目录末段或新目录的合法名称填充。无画师字段的模板不追加名字。真实扩展名、冲突去重和安全字符处理沿用已有逻辑。P 正式下载走原生分页接口，按对应默认格式 `作品ID_p页码.扩展名` 命名。未带 gallery 元数据的原生站点响应保留既有站点命名。无来源前缀且无版本记录的外部文件不猜来源。未批量重命名存量文件，未对全部站点执行带真实凭据的联网下载。

## 红绿记录

1. 首跑 `node --test tests/integration/platform/119-all-sites.test.mjs` 两项失败，缺少 `bindingSources` 且得到 `A_B/TUMBLR_42 A_B.jpg`。扩展后复现 S 识别结果为空、重扫 `updated=[]`、`TW:31` 无匹配。绑定、模板传递、版本查找及按钮检索落地后，119 与 710 组合 13 项通过。
2. 首轮全仓 `astra-all-sites-regression-r1.log` 为 3678 项、3649 通过、27 失败、2 跳过。首轮专项 `astra-all-sites-focused-r1.log` 为 770 项、759 通过、9 失败、2 跳过。按新 P 页名修改下载、版本冲突、重下和恢复夹具，保留内容、状态和路径断言，下载单元与 803/809 回归 130 项通过。
3. 第二轮日志 `astra-all-sites-regression-r2.log` 未产生完整汇总。单独复现小写 p 被提前写成标准名，修正为只初始化登记序中的扩展来源。另在隔离的基线 HEAD 复现通知两项及 B11 一项失败，9 项中 6 通过、3 失败。补回候选链接并修正 GET 扫描边界后，身份、通知、B11 与 119 组合 25/25 通过。
4. `1091` 新用例先在 `!panel.bindingSources.includes('K')` 失败。将绑定菜单和历史账号展示分开取值后，`node --test tests/unit/platform/1036-image-site-order.test.mjs tests/unit/platform/1091-binding-registration.test.mjs tests/integration/platform/119-all-sites.test.mjs` 为 6/6 通过。

## 验证记录

- 最终全仓 `node --test --test-concurrency=8 --test-reporter=spec` 退出码 0。`astra-all-sites-regression-r4.log` 记录 `tests 3684 / pass 3682 / fail 0 / cancelled 0 / skipped 2 / todo 0 / duration_ms 209382.384`，包括最后加入的四项测试。跳过的是 504 真实 X Cookie 验证与 r5 B1 全部候选端口被外部占用场景。
- 第三、四轮在 Windows 上的 `80-desktop-entry-jxl.test.mjs` 恢复模式断言完成后，`taskkill` 未能回收 npm 子进程。核实父进程链后单独结束对应测试临时服务，测试正常返回通过。未结束生产服务或更改该测试的断言，当前环境复跑时仍可能需要手动清理。
- `node --test --test-concurrency=6 --test-reporter=spec` 第三轮全仓 3680 项、3678 通过、0 失败、2 跳过。日志 `astra-all-sites-regression-r3.log`。本轮开始后补入 1036、1091 和 126 专项，因此最终以第四轮为准。
- `node --test --test-concurrency=4` 指定下载、恢复 803/809、907、身份、B03、平台、侧栏、图库、瀑布流、通知候选及 B11 用例，1257 项、1255 通过、0 失败、2 跳过。日志 `astra-all-sites-focused-r2.log`。
- `node --test tests/unit/b03/126-binding-menu.test.mjs` 两项通过。Vue 实际渲染新增站点选项，验证 POST 提交完整 `TUMBLR` 键及画师名右侧的 TU，未知来源不渲染标记。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 输出 `PASS_PACKAGE_CHECKS_ONLY`，102 个文件、536 G、572 非 G，`zip_compared=true`。
- `node tools/verify-batch-plan.mjs` 输出 `PASS V1–V7`。
- `node tools/verify-schedule.mjs` 输出 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B03` 输出 `PASS BATCH-TABLE B03`。
- `node tools/verify-readers.mjs` 输出 `PASS ZERO-READER keys=2296`。
- `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` 仅有 101 个 PNG、2 个 JSON。按钩子代码扩展名另含 Python 统计，`CODE_COUNT=0`，最大代码文件 19926 B。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 返回 0。
- `node tools/export-contract.mjs --out artifacts/closing-final/astra-all-sites-binding-and-badges-contract-r3.json --seqs 7,25,119,126,135,541,562,594,708,710,726,738,835,946,1030,1036,1046,1091` 输出 `SNAPSHOT modules=556 seq=418/18 missing=0 state=34`。前两份快照保留，分别缺 1036/1091 和 126 的文件名前缀。
- `npm.cmd run build -- --outDir <独立临时目录>` 输出 `built in 30.35s`。Vite 提示压缩后有分块超过 500 kB，未改变分块配置。

## 最高要求第 2—5 项自证

- 第 2 项。站点排序与缩写由纯函数生成，身份域负责来源名，平台适配器传递模板，下载域负责落盘命名，图库按版本识别。界面消费站点、顺位、缩写和来源字段。新增模块没有 `extends` 或未登记的模块可变状态，临时集合限于函数调用。归属快照仅作检索，独立审核另判。
- 第 3 项。绑定仍走 `writeBinding`，文件夹选名共用 `folderChoice`，下载选择仍消费图片优先级解析器。无覆写、事后迁移或双写补丁。
- 第 4 项。已启用站点才参与抓取，实例链接按已登记的唯一 origin 识别。无法核实的候选不生成猜测链接，未识别的文件不凭数字推断来源。新增导出均有生产调用方。
- 第 5 项。一手顺序来自 `firstPartySources`，站点顺位、缩写及按钮检索复用同一组数据。Y/D 档案路径由共享函数构造，模板中的其他字段由 gallery-dl 自己格式化。
