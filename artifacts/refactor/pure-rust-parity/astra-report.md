# 纯 Rust 原生端交互与功能恢复

2026-12-27 · Astra High · 基线 `ece8050` · 仅限隔离研发

**结论　已交付一批源码改动和两道 L0 证据。原版 1:1 手感及全量功能恢复尚未完成。** 本轮没有编译、启动或更新 `r275-lab.exe`。现有可执行文件无法展示本轮改动。未运行任何行为用例、全量测试、实站授权或性能采样。没有沿用 R9 的通过结论。

## 交接文件和证据

[同步清单](scope.txt) 按仓库相对路径和实际字节数列出完整 `native/`，共 110 项，包含 7 个新模块。本轮修改 22 个既有文件。Group 同步时须包含新增文件。隔离根为 `D:/tmp/r275-native/astra-parity-1227/`，只复制了 R9 的同源门禁程序，未生成业务数据或产品构建。未改动生产库、服务、快捷方式、冻结原件或 Web、Server 对照代码。未暂存、未提交、未发布。

| 本轮实测 | 结果 | 证据与解释 |
| --- | --- | --- |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope.txt` | 退出 0，110/110 | [逐文件结果](native-l0.txt)。核对路径、清单完整性、字节数、20,000 字节代码上限、尾随空白、状态持有者标记与禁用边界。锁文件按门禁原规则豁免代码大小限制 |
| `node tools/validate.mjs l0 --path <清单路径按逗号连接> --evidence artifacts/refactor/pure-rust-parity/l0` | 退出 0，PASS | [仓库报告](l0/report.md) · [结构化记录](l0/validation.json) · [退出码](exit-codes.txt)。工作树和暂存区差异检查通过，通用代码大小检查为 `checked=0`，Rust 大小以第一道结果为准 |

两道门禁均不检查 Rust 类型、链接、SQL 运行结果、窗口输入或实机表现。用户指定其余验证由 Group L3 执行，Astra 未运行 Cargo 构建、检查或测试，未派发额外测试。

## 以原版为依据的改动

| 用户动作 | 原版依据 | 原生源码改动及需复核之处 |
| --- | --- | --- |
| 启动、查看封面、滚动和跳页 | `src/web/shell/TopBar.vue`、`tokens.json`、`src/web/waterfall/layout-model.js`、`page-navigation.js` | `theme.rs`、`gallery.rs`、`waterfall.rs`、`cache.rs` 调整 Arial、微软雅黑和字体回退、字号、间距和明暗色。按窗口宽度排版，使用平滑滚动增量和 Ctrl 滚轮缩放。接近底部 640 个逻辑像素时向下滚动追加，显式跳页替换加载范围。沿用 10 MiB 封面纹理预算 |
| 编辑页码、切换面板、退回上层 | `src/shared/hotkey-bindings.js`、`src/web/shell/SettingsDrawer.vue`、`src/web/artist-panel/ArtistPanel.vue` | `gallery/navigation.rs`、`hotkeys.rs`、`manage/drawer.rs` 分开处理列表、页码、预览的 10 个键位。加入组合输入保护、同域冲突检查、保存与恢复默认。处理点击外部、Esc、画师栏离开计时、嵌套返回和焦点恢复 |
| 搜索画师、排序、勾选、重置、独看 | `src/web/artist-panel/{PanelHeader,PanelList,ArtistRow}.vue`、`panel-model.js`、`panel-selection.js`、`src/server/artist-panel/query.js` | `gallery/manage/artists.rs`、`interaction.rs` 采用左半屏和虚拟列表。支持名称、别名、UID、部分作品号与链接，用户名自然排序和文件夹修改时间排序，异常、新站、已选筛选，Shift 闭区间、筛选内全选和取消、重置、独看、F2 名称历史及缺失来源暂缓。相邻勾选合并提交，旧快照不覆盖新操作，写入失败提示并重读 |
| 查看新站首次入流作品 | `src/server/waterfall/new-site-ack.js`、`src/web/waterfall/new-site-api.js`、`NewSiteBanner.vue` | `sample/new_site.rs`、`sample.rs` 让角标与范围查询共用首次发布条件，排除旧站已发布的重复作品。支持角标独看、第二页起提示、显示全部和返回原页。明确操作才推进该画师已读时间 |
| 查看通知并处理 | `src/web/shell/NotificationSidebar.vue`、`src/server/` 的账号、审核、抓取和下载数据契约 | `review/feed.rs`、`gallery/notices.rs`、`gallery/manage.rs` 以标题半可见作为已读触发，支持分组、折叠、红点、清除单项或全部已解决项。按对象跳到画师、账号平台、任务、下载、审核、反查批次或当前结果内作品。接入归档、绑定、归属确认及反查记录处理 |
| 登录、查看状态、校验和停用 | `src/server/platform/accounts/{repository,gallery-accounts,login}.js`、[隔离授权要求](../../../docs/isolated-oauth-account-login-requirement-20261225.md) | `gallery/manage/accounts.rs`、`login.rs` 列出既有账号、按端口保存的 Y 身份和扩展账号上次健康状态。扩展账号支持启停。Bilibili 接原生扫码、身份和读取权限核验、DPAPI 本机授权、重登、校验及二次确认移除。本机授权和导入账号分列，保留两者不同生命周期 |
| 打开大图、切换、旋转和下载 | `src/web/waterfall/PreviewDialog.vue`、`preview-model.js`、`PreviewImage.vue`、`src/server/preview/`、`download/` | `gallery/preview.rs`、`interaction/hd.rs`、`download/transfer.rs`、`raster.rs`、`surface.rs` 固定打开时已加载序列，首尾停住。键盘和滚轮各自等待 500 ms 静默，非适应页面的放大态阻止键滚换图。加入四档缩放、拖动、旋转、工具条显隐、相似作品定位、标签链接、角度和分档下载。优先本地完成件，远端沿用受限路由，按版本丢弃过期回执 |
| 调整设置、备份与导入导出 | `src/server/platform/ui-pref-catalog.js`、`src/web/shell/SettingsDrawer.vue`、`src/server/backup/`、`import/` | `gallery/manage/settings.rs`、`theme.rs` 增加预加载开关、0–5 张预取、高清纹理缓存容量、缩放、日志、快捷键和拖放源路径。复用既有管理包导出、预览、确认合并与安全副本、只读比较和还原到新目录流程 |

表内原生路径相对 `native/src/`。上述内容只描述本轮源码。原始 Grill、后发裁决、[维护台账](../../B03/circle-y123-20261218/pending-user-requirements-20261219.md)和[有效矩阵](../../acceptance/effective-acceptance.csv)的主要影响索引包括 seq 1、2、4–6、41、51–53、69、85、95、98、106、110–119、126–128、143、174、186–203、457、459、462、469–471、500–513、521–526、532、645–656、664、668、690–707、736、798–803、839、1010、1040、1043–1059、1065、1096–1099、1103。未完成 1120 条原始规则、后发裁决和 2313 条有效义务逐条审计。

## 明确缺口和风险

- **账号阻塞**　只有 Bilibili 有端到端原生授权代码，本轮实站验证 0/18。其余站点的隔离会话、OAuth 客户端登记、令牌或 API 密钥自动交付、端口绑定与实际业务读取尚未打通。缺少协议交付的站点显示限制。未接入日常浏览器、手贴凭据或模拟成功。外部托管授权窗口若需改变现有单进程边界，仍待裁决。
- **交互 WARNING**　egui 字形、图标、阴影、屏幕缩放、滚动阻尼、键盘焦点和高 DPI 热区都需要与原版同机比较。原生批量勾选走合并事务，Web 逐条写入并允许部分成功，异常语义仍有差异。拼音、全站点链接、社团、来源管理、完整异常处理和后台实时刷新未完全恢复。
- **详情与通知未完成**　065 界面仍按作品投影，多页逐页身份及下载、跨完整结果集的相似关系、全部站点原图、恢复审核裁决和完整仪表盘未补齐。远端原图仅支持已有路由允许的 Y/P/D 图片地址或独立回环样本。预取实现使用内存纹理和最新请求优先，尚未复现服务端完整的后台队列与缓存语义。解码与绘制仍有尺寸、内存限制。
- **数据与性能未验**　管理包、全实例迁移、各类偏好导入后即时回显、失败恢复与并发任务屏障仍需实测。没有新的启动、回闲、滚动帧率或后台重压下的交互时延结论。

## Group L3 交接

1. 依 [scope.txt](scope.txt) 在独立工作区同步全部 110 项，使用单独构建目录与合成 schema 065 数据，保持生产库、端口 3001 和现有快捷方式不变。先构建，编译或链接失败保留首条错误及上下文。
2. `native/tests/gallery.rs` 新增五条公开行为用例，覆盖预览两通道与放大、独看和筛选选择持久化、账号弹层返回、新站首次入流与已读时间、失效通知跳转及清理。原有部分坐标脚本改用上一帧可见标签定位后发送物理点击。均待执行。另核对错误账号、取消、失效、停用不删授权、重启和导入不覆盖等负例。
3. 同机同视口以原版为对照，记录不同 DPI、窄屏、键盘和输入法、抽屉进出、触控板与滚轮、详情快切及下载的真实屏幕和操作回执。重扫同时切换有缓存画师时，优先核对前台是否被阻塞。未实际覆盖项继续标为未验。
4. 其余回归、实站、性能和有效矩阵审计由 Group L3 按授权执行。保留第一次失败和复测记录。此报告不构成验收、替换入口或发布依据。
