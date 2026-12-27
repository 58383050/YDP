# 社团本地建档与画师勾选修复

2026-12-14，执行席自测。范围为 472、474、479、480、512、85。未发布，未重启生产服务，未修改生产数据库。

## 实机与根因

生产 GET `http://127.0.0.1:3001/api/health` 返回 `{"status":"ok"}`，GET `/api/artist-panel` 返回 918 个画师、82 条社团。以 SQLite `mode=ro` 查询 `.data/r275.db`，同名本地目录有两条。目录记录不能证明是谁手工添加的。

|本地目录|画师 ID|社团 ID|原勾选|
|---|---:|---:|---|
|niliu_chahui（逆流茶会）|582|13|是|
|otakueden1995|606|16|否|

旧版 recordSiteCircles 只检查站点类型和重复事件。启动索引和正常访问都会把未导入的标签建成 confirmed。旧版 buildEntries 又把社团追加为独立行，ArtistRow 对该行不渲染勾选框，批量选择也跳过它。

将生产 GET 的 artists 与新 listForPanel 的结果交给新 buildEntries。此连接使用 Node DatabaseSync 的 readOnly 选项，实测 918 行，标签仅在 a582 和 a606，勾选分别为 true、false，SELECT total_changes() 返回 0。80 条无本地对应的旧记录被排除，未删除。此项是候选代码对真实数据的只读验证，运行中的生产实例仍为原版本。

## 实现和证据

|seq|落点|运行证据|
|---|---|---|
|472、474|src/server/identity/repository.js:356，src/server/identity/societies.js:14、25、121|tests/integration/identity/472-site-circle.test.mjs:12、63、83 覆盖 Y/D/P、重复访问、无本地记录不写事件、历史孤立项、导入与移除、目录匹配及重名。tests/integration/attribution/reception.test.js 验证 HTTP 返回本地 artistId。|
|474、480、512|src/web/artist-panel/panel-model.js:156，ArtistRow.vue:16、29|tests/unit/b03/474-society-mixed-list.test.mjs 验证筛选、异常和唯一行。tests/e2e/artist-panel/row-state.spec.js:169 验证短标签、来源管理、勾选、重载、取消并核对隔离库。|
|85|PanelList.vue:35、132，panel-selection.js:6，ArtistPanel.vue:397 既有写入链|tests/e2e/artist-panel/selection.spec.js:65、84 将 A02 设为社团，验证 Ctrl+A、Shift 连选和真实写入。tests/unit/web/panel-selection.test.js 验证使用画师 ID。|
|479|ArtistRow.vue:34，ArtistPanel.vue:419|474 单测验证点击短标签发出独立 societyId。472-coop-waterfall.test.mjs 验证启动索引幂等和独立作品视图。名称点击沿用普通画师单独查看。|

[选择] 对未证伪名称或登记目录做精确匹配，并按画师 ID 去重。匹配多个画师时不猜归属，避免模糊匹配或取首条导致操作错人。保留短标签作为社团作品入口，名称按普通画师操作。未为某个名称设置白名单。

## 复跑

改实现前下列目标集 40 项中 30 通过、10 失败，包含远端被建档、旧记录未过滤、缺 artistId、重复行和短标签入口缺失。实现后 40/40。扩展回归 559/559，0 fail，0 skip。两个集合有重叠。

```powershell
node --test tests/integration/identity/472*.test.mjs tests/integration/attribution/reception.test.js tests/unit/b03/474*.test.mjs tests/unit/web/artist-panel-model.test.js tests/unit/web/panel-selection.test.js tests/unit/identity/societies.test.js tests/integration/b03/479*.test.mjs
node --test --test-concurrency=4 "tests/unit/b03/*.test.mjs" "tests/integration/b03/*.test.mjs" "tests/unit/web/*.test.js" "tests/unit/identity/*.test.js" "tests/integration/identity/472*.test.mjs" "tests/integration/attribution/*.test.js"
```

Chrome 使用临时构建与夹具自建的本地服务和数据库。首次默认配置的 9 项全部通过后，手动结束本轮临时服务进程，运行器退出码 0。复跑沿用项目 Chrome 配置并关闭多余的 webServer，17 passed (23.9s)，退出码 0。下列命令在项目根目录执行。

```powershell
$base=Join-Path $env:TEMP 'r275-circle-1214-local'
$env:R275_DATA_DIR="$base/db"
$env:R275_LIBRARY_ROOT="$base/library"
$env:R275_E2E_WEB_ROOT="$base/web"
$env:R275_E2E_SCREENSHOTS="$base/shots"

node node_modules/vite/bin/vite.js build --outDir "$base/web"
$root=(Get-Location).Path.Replace('\','/'); @"
import base from 'file:///$root/playwright.config.js';
export default {...base, testDir:'$root/tests/e2e', webServer:undefined};
"@ | Set-Content -Encoding utf8 "$base/isolated.mjs"; node node_modules/@playwright/test/cli.js test -c "$base/isolated.mjs" artist-panel/row-state.spec.js artist-panel/selection.spec.js --workers=1 --output="$base/results2" --reporter=list
node tools/export-contract.mjs --out "$base/contract.json" --seqs '472,474,479'
```

临时快照 modules=534，missing=0，state=33。需求包核查 PASS_PACKAGE_CHECKS_ONLY。四校验器末行依次为 PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2190。按钩子代码扩展名扫描 src、tests 得 CODE_COUNT=0，identity/repository.js 为 19898 B。无扩展名过滤时另有 101 个 PNG 和 2 个 JSON 超过 20000 B。未执行全仓所有测试，未对同期其他工作区变更作验收。

## 第 2—5 项自证

2. 模块化。仓储只返回本地匹配，身份域决定建档与展示资格，面板纯函数按 ID 组装，组件发出操作。无新增继承、跨模块内部字段访问或模块级可变状态。代码体积检查通过。
3. 禁止补丁套补丁。启动索引与访问共用 recordSiteCircles，建档与列表共用 localArtistId。直接移除重复行及禁选分支，无迁移或历史修补。
4. 禁止无对象判定。匹配缺失、同名歧义、历史孤立项都有用例。所有可见行有真实 artistId，单选、批量和管理无需再按类型排除。
5. 修改空间。本地对应规则集中在身份域。勾选只保存原画师选择，沿用现有端点和刷新流程，社团 ID 仅用于社团作品导航。
