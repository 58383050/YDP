# CLOSING-4 · UI 原版视觉对齐

## seq 对照

| seq | 实现位置 | 可运行证据 |
| --- | --- | --- |
| 24 | `src/web/waterfall/CardContextMenu.vue` 的「定位已下载原图」经 `WaterfallPage.vue` 调原有定位端点。 | `24-paging.spec.js`「多页卡片定位」验证 p0/p1 各自路径，`waterfall.spec.js`「卡片定位动作直达既有 reveal 端点」验证单卡路径，`preview.spec.js`「无图像复制」与「点击封面在软件内部打开大图预览」覆盖预览义务。资源管理器参数由进程注入桩观测。 |
| 38 | `src/web/shell/PageInput.vue` 保留草稿与已提交页分离，`page-input-model.js` 提供整串 ASCII 数字白名单及有界换算。 | `38-page-input.spec.js`「非法文本整段拒绝有提示」覆盖非法内容不进入输入框、不请求，清空、超界、有效跳页及 IME 由同文件其他用例覆盖。 |
| 653 | `src/web/waterfall/WaterfallPage.vue` 的 `onStrictChange` 与 `rebuildFromTop`。 | `654-selection-rebuild-top.spec.js`「切换严格和宽松各重建一次并回顶」，`restart-strict.spec.js` 经临时库及新服务进程核实重启恢复。 |
| 654 | `src/web/waterfall/WaterfallPage.vue` 的勾选代次订阅与回顶重建。 | `654-selection-rebuild-top.spec.js`「手动勾选重建瀑布流并回顶」及两种响应乱序。 |
| 669 | `src/web/shell/TopBar.vue` 从应用已加载的画师行派生显示名，侧栏名称筛选继续由 `ArtistPanel.vue` 执行。 | `654-r13-topbar.spec.js` 验证侧栏搜索隐藏已勾选行后，顶栏仍显示原画师名。 |
| 672 | `src/web/waterfall/WaterfallPage.vue` 的勾选代次订阅与回顶重建，顶栏直接消费同一画师面板数据。 | `654-selection-rebuild-top.spec.js` 验证勾选重建与断线收尾，`654-r13-topbar.spec.js` 验证由一名变为多名后顶栏胶囊清空。 |

## R-13 视觉与操作证据

- 顶栏按冻结原件第 66 行取 64px 栏高、浅灰蓝栏面、24px 胶囊和图标前景色。页容量来自瀑布流快照的 `pageSize`。设置抽屉复用其胶囊与浅灰蓝表面，保留显示偏好和键位保存链路。
- Justified 沿用等高排布和 8px 间距，完整行铺满可用宽度，最后一行沿用原件的自然宽度。图像裁切独立于操作层，便于较矮卡片上的档位菜单向上展开。
- [选择] 把定位和人工重下放入现有卡片右键菜单，保留详情页的人工重下。与在悬停栏保留第四、第五个按钮相比，这一入口保留原操作且满足三按钮裁决。
- Chrome 测试操作旋转按钮和档位 3，并核对请求的作品身份、页键、档位和角度。浏览器只截获下载请求，已有 `tests/integration/download/738-redownload-tier-angle-rot.test.js` 独立验证临时目录中的 `画师甲/3/`、原图字节及 `.rot = 90`。

## 详情、来源与标签

- R-13 详情左上使用展示来源行的作品 ID、上传时间与面板中同一画师的名称，左侧纵排标签，右上为原件 Material 图标组，两侧保留翻页箭头。未提供「显示」与「导出」。`r13-visual-alignment.spec.js` 在系统 Chrome 断言胶囊配色、垂直标签、五个圆形按钮和禁用入口。预览下载入口的样式与鼠标命中范围由详情工具条声明，已有 `preview.spec.js` 的 699 用例真实点击档位并检查回执。
- R-14 `src/server/waterfall/display-source.js:12` 继续经实际来源解析器取展示行。`src/server/platform/source-priority-defaults.js:5` 定义图片与标签的固定子序列 Y → P → D。既有数据库的可移动来源保留原槽位，固定来源在这些固定槽位按裁决出料，读序不改库。图片维仍被既有高清预览与下载选源调用。名称维继续独立使用 Y → D → P。`tests/integration/waterfall/sort-key.test.js`、`works-metadata.test.js` 以及 `priority.test.js` 分别覆盖展示行、访问标签替换和旧存储顺序。
- R-15 `src/web/waterfall/external-links.js:8` 从展示来源行取站点 origin，再生成编码后的 Pixiv 标签路径。单测、真实读模型集成和系统 Chrome 分别覆盖 URL、站点选取与点击参数。Chrome 截获新标签打开动作，全程使用本地测试站点。

## Chrome 实拍

[顶栏](screenshots/topbar.png) · [Justified 瀑布流](screenshots/justified.png) · [封面悬停](screenshots/hover.png) · [设置抽屉](screenshots/settings.png) · [详情弹窗](screenshots/preview.png)

截图使用临时数据库与离线测试图。悬停实拍显示档位 2 最靠近下载按钮，详情实拍核对了按钮图标与蓝色圆底。顶栏、设置和详情同时检查了相应颜色、形状与位置。

## 范围与剩余项

服务端 `src/server/platform/ui-pref-catalog.js` 将全新配置的布局默认为 `masonry`、分辨率角标默认为关闭。截图通过真实临时库显式启用 Justified 和分辨率角标；改变全新配置的默认值需扩展 R-13 的服务端写入范围。

现有预览卡片的 Y 站标签字段只有标签原文数组。详情已复用原件通用浅蓝标签和暖橙画师色。复刻 Y 站按类型区分版权、角色等标签的配色，需要服务端把真实分类随可用元数据送达。R-13 服务端链路的写入授权待确认。

## 最高要求 2—5 自查

1. 模块化。顶栏展示消费应用现有的画师读面，页码组件消费现有视图快照。封面、下载菜单、定位和手工重下各经既有模块出口。设置模板与设置视觉样式各自归属明确。全程使用组合。
2. 唯一业务实现。布局几何、画师勾选、旋转角度、下载档位和定位分别复用现有权威。页容量取服务端快照。
3. 真实调用方。封面按钮及右键菜单均实际接线。移除了失去消费方的封面自适应前景模块。页码过滤和提交用同一文本接受函数。
4. 修改空间。顶栏和抽屉共用浅灰蓝与胶囊令牌，预览和封面共用档位选择组件。新增 CSS 聚焦各自界面的布局和视觉。

## 验证

| 检查 | 实际结果 |
| --- | --- |
| `npm.cmd run build -- --outDir <临时静态目录>` | exit 0，Vite 33.30s。构建输出提示 Sass 弃用及分块体积告警。 |
| Playwright 系统 Chrome，`shell/`、`waterfall/`、`settings/` | 175 passed（1.8m）。沿用仓库的 Chrome project、三个目录各自的本地夹具及临时静态构建。临时配置省略用于其他套件的固定端口服务器。 |
| `node --test tests/integration/download/738-redownload-tier-angle-rot.test.js` | 1 pass，真实临时落盘验证档位目录、原图字节与 .rot。 |
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| `node tools/verify-batch-table.mjs B05` | PASS BATCH-TABLE B05 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=1867 |
| `src/`、`tests/`、`tools/` 按钩子代码后缀扫描 20,000 B 上限 | CODE_COUNT=0。两份既有大型 JSON 数据文件属于 PLAYBOOK §13 的数据口径。 |
| `node tools/export-contract.mjs --seqs 24,38,653,654,669,672 --out <临时快照>` | modules=456 seq=270/6 missing=0 state=21 |
| `node --test --test-concurrency=1` | 2631 tests / 2630 pass / 0 fail / 1 skipped。跳过项为本机可用监听端口不足时的负向网络用例。 |

定向用例红态先复现。R-14 首选 P、R-15 返回空链接与漏打开新标签，共 3 个断言失败。Chrome 详情红态缺少上传时间胶囊。修复后定向用例均通过，最终三组 Chrome 共 175 项全绿。

