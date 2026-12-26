# 瀑布流分辨率筛选设置

2026-12-22 · B03 跟踪 · 第四阶段 04-01 · Astra · 基线 `7cf0198`

## 变更前核对

- [当前台账](pending-user-requirements-20261219.md) 的 04-01 和本次指令覆盖 seq 21 临时筛选禁令及 720 下载尺寸硬门槛。按 seq 527 在右侧 400 px 抽屉加入独立设置，按 84 对接可迁移偏好。保留 532 显示偏好、656 封面比例及 112、113、997、998 先筛后分页和每页 40 张规则。核对原件、ledger/rules.jsonl 与有效矩阵对应条款。
- 写入由 `ui-pref-catalog.js` 校验，读取为 JSON 字符串或未配置。求值、逐版本准入和排序仍由服务端 `resolution-filter.js`、`resolution-admission.js`、`order.js` 负责。前端不计算准入，不修改下载、抓取、数据库或接口。
- 原 `preference-refresh.js` 只触发显示偏好重读。计划在 `src/web/shell/` 拆分编辑器和递归节点，保存与导入共用变更信号，`WaterfallPage.vue` 经现有无锚刷新入口重建。保留该文件已有的首帧通知和其他并行改动。
- 验证入口为 `tests/unit/web/` 的偏好映射与 seq 688 刷新守卫、phase4 模型及真库测试、`tests/e2e/settings/` 浏览器回归。覆盖非法值、写入失败、关闭恢复和草稿冲突。用 `tools/validate.mjs` 的临时副本、独立 dist/web、空闲端口和 [本轮证据](astra-resolution-filter-ui/) 下分轮 data 或 node-data。全量代码走 L0。

## 交付内容

在「设置 → 瀑布流分辨率筛选」勾选「启用筛选」，添加宽度或高度条件，选择 ≥、=、≤，填写非负整数像素。组内可选「与」或「或」，条件与整组都能取非。点击「保存筛选」后从第一页展示新结果。关闭总开关并保存会保留规则，撤销更改会恢复最近读取的配置。

| 边界 | 实现和证据 |
| --- | --- |
| 抽屉与条件树 | `SettingsDrawer.vue` 在列数和黑名单之间挂载 `ResolutionFilterEditor.vue`。后者管理草稿、保存、失败重试与重读顺序。`ResolutionNode.vue` 递归编辑节点，比较或取非也可作为导入的根节点。取非组的开关作用于外层，避免关闭内部组后取反排除所有图片。 |
| 即时刷新 | 直接 PUT 成功和偏好包实际应用项经 `preference-refresh.js`、`PreferencePackagePanel.vue` 汇入 `store.js` 的分辨率变更信号。信号不存条件。`WaterfallPage.vue` 调用原有 `rebuildFromTop`，抽屉若仍打开则重读配置，保留未保存草稿。仅显示图片尺寸仍走原显示偏好。 |
| 回归守卫 | `tests/unit/web/84-preference-refresh.test.mjs`、`688-refresh-body.test.js` 增补独立映射和无锚重建断言。`tests/e2e/settings/resolution-filter.spec.js` 新增 4 个浏览器场景，使用真实偏好 HTTP、SQLite、瀑布流视图及导入路由。 |

## 实测与修正

- [修改前红态](astra-resolution-filter-ui/red/validation.json) 7 项中 3 项失败，复现映射错误和缺少重建监听。[初轮浏览器](astra-resolution-filter-ui/e2e/validation.json) 32/33。由组切换到单条件根时 Vue 复用了选项不同的下拉框，导致图库已更新但高度字段显示空白。按节点类型标识控件行后，用原断言复测通过。
- [最终隔离构建和浏览器](astra-resolution-filter-ui/e2e-r2/validation.json) 端口 15333，Node v24.21.0，Vite 5.4.21 转换 796 个模块，构建 21.64 秒。6 个规格共 34/34，失败、跳过、重试通过均为 0。覆盖关闭抽屉后保存回执、失败不刷新、空值与负数及小数不提交、单条件导入和冲突草稿恢复。保留 Sass 弃用及分块超过 500 kB 的构建警告。
- [380 px 实测](astra-resolution-filter-ui/e2e-r2/screenshots/resolution-filter/01-04-01-嵌套与或非、回填、开关和删除-nested.png) 无横向溢出。12 张图应用「宽 ≥ 800 且非（高 = 600 或宽 ≤ 600）」后剩 4 张，关闭总开关恢复 12 张，单独关闭取非组剩 8 张，清空条件恢复 12 张。截图顶部连接横幅来自夹具未装配平台 ping 路由，筛选读写和视图刷新在本地完成。
- [最终隔离 L1](astra-resolution-filter-ui/l1-r2/validation.json) 端口 15321，108 文件，374/374，0 失败、0 跳过。包含先筛后分页、逐来源准入、去重、未知尺寸正向放行、比较边界、偏好包和请求出口守卫。命令用时 67.65 秒，超过 60 秒目标。
- [全量 L0](astra-resolution-filter-ui/l0/validation.json) 和 [台账更新后复跑](astra-resolution-filter-ui/l0-final/validation.json) 均通过。静态检查按验证器设计在工作树上执行，指定独立数据目录。全部 2,063 个代码文件均 ≤ 20,000 B，本轮最大 `store.js` 19,922 B。工作区与暂存区空白、批次计划、排期及矩阵结构、B00–B12 规则表、导出读者、platform 禁止项、JXL、gallery 和需求包检查通过。两轮命令累计分别为 6.98、8.88 秒，超过 5 秒目标。[原件记录](astra-resolution-filter-ui/originals.json) 三项字节数和 SHA-256 均一致。

## 复跑方法

在仓库根目录用 PowerShell 读取本轮实际范围，每次复跑创建新证据路径。

```powershell
$e = 'artifacts/B03/circle-y123-20261218/astra-resolution-filter-ui'
$run = "$e/recheck-$(Get-Date -Format yyyyMMdd-HHmmss)"
$node = (Get-Content "$e/l1-r2/validation.json" -Raw -Encoding UTF8 | ConvertFrom-Json).scope
$web = (Get-Content "$e/e2e-r2/validation.json" -Raw -Encoding UTF8 | ConvertFrom-Json).scope.e2e
$static = (Get-Content "$e/l0/validation.json" -Raw -Encoding UTF8 | ConvertFrom-Json).scope.paths
$args1 = @(foreach ($p in $node.paths) { '--path'; $p }) + @(foreach ($t in $node.tests) { '--test'; $t })
$args0 = foreach ($p in $static) { '--path'; $p }
node tools/validate.mjs l1 @args1 --evidence "$run/l1"
node tools/validate.mjs e2e @web --evidence "$run/e2e"
$env:R275_DATA_DIR = [IO.Path]::GetFullPath("$run/l0/data")
$env:R275_LIBRARY_ROOT = Join-Path $env:R275_DATA_DIR 'library'
node tools/validate.mjs l0 @args0 --evidence "$run/l0"
```

## 剩余事项

**前端接入和指定验证完成，未发布。** [后端边界实测](astra-resolution-filter-ui/negation.json) 发现宽度未知时「宽 ≥ 800」返回 true，外包「非」后返回 false，与 04-01 未知尺寸暂放行存在差异。下一步应在后端求值器单独核对这一负例。本轮仅接入前端，未改服务端或添加客户端判定。未执行 L2/L3 或真实图库验收，未启动或重启生产服务，未修改 `.data/r275.db`，未暂存、提交或推送。
