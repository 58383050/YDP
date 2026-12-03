# CLOSING-3 · B05 GM-114 浏览器定位证据

## 改动与复现

依据 `artifacts/acceptance/stage2-audit-r3.md` F-03。先给两个定位用例补上实际 POST 响应断言，再用系统 Chrome 运行两个用例。修复前均返回 `404 {"error":"local_file_not_found"}`，结果为 `2 failed`，退出码 1。

| 范围 | 实现与断言 |
| --- | --- |
| Seq 24 / 696 单卡定位 | `tests/e2e/fixtures/waterfall-env.js:176` 复用版本读面，标准种子在 :250 起将本地文件关联到相应的单页版本。`tests/e2e/waterfall/waterfall.spec.js:202` 在真实卡片点击后断言 `POST /api/waterfall/reveal` 返回 200、`ok=true`，服务端调用记录恰好一条且选中单卡原文件。 |
| Seq 24 / 696 多页定位 | `tests/e2e/waterfall/paging.spec.js:129` 为 p0 和 p1 写入实际 PNG 并分别关联各页版本。先点击 p1，断言真实 POST 返回 200、`ok=true`，调用记录恰好一条且选中 p1 文件，再点击 p0 验证选中 p0 文件。 |
| Seq 38 回归 | `tests/e2e/waterfall/waterfall.spec.js:187` 枚举页面文本和交互面，断言路径复制入口命中数为 0。 |

前端独立构建输出到临时目录。Playwright 临时配置沿用仓库配置的 Desktop Chrome 与 `channel: 'chrome'`，两个 spec 由现有夹具启动各自的回环服务和临时 SQLite 数据库。真实路线处理本地文件定位，资源管理器进程边界沿用注入桩，记录 `explorer` 的参数。

首次完整 Chrome 运行得到 27 通过、3 失败，两个定位和无路径复制均通过。关联生效后，乱序刷新和刷新失败恢复所切换的宽松模式排除两张已取得的种子卡，所以上述用例的完整卡数分别是 43 和 10，并逐张验证两张卡已被筛掉。视觉用例复用共享种子，删除用例内的重复播种，并在精确事件清单中补录现行 `WaterfallCard.vue` 与 `WaterfallMasonry.vue` 已接线的 `redownload`。

下一轮完整运行得到 29 通过、1 失败。Seq 122 切换宽松筛选后，原本共用的服务端临时库让 seq 663 重载时继承筛选，隐藏了被断言的首张卡。将 `waterfall.spec.js` 的环境生命周期改为每例新建和清理，隔离持久化偏好与锚点，保留 seq 663 原断言。

## 运行证据

运行环境为 Node v24.21.0、系统 Chrome 158.0.8127.89。临时目录为 `D:/tmp/r275-gm114-49cb6f59e78d4890b57d98230ca960c3`。从仓库根目录运行以下命令，`$qa` 指向该目录。临时配置从仓库根目录的 `playwright.config.js` 导入，设置绝对 `testDir` 并将 `webServer` 设为 `undefined`，两个 spec 自行启动夹具服务。

```powershell
$qa = 'D:/tmp/r275-gm114-49cb6f59e78d4890b57d98230ca960c3'
$env:R275_E2E_WEB_ROOT = Join-Path $qa 'web'
$env:R275_E2E_SCREENSHOTS = Join-Path $qa 'delivery-screenshots'
node node_modules/vite/bin/vite.js build --outDir "$env:R275_E2E_WEB_ROOT"
node node_modules/@playwright/test/cli.js test --config "$qa/playwright.config.mjs" --workers=1 --retries=0 --reporter=list --output "$qa/delivery-results" tests/e2e/waterfall/waterfall.spec.js tests/e2e/waterfall/paging.spec.js
```

| 命令 | 实际输出 |
| --- | --- |
| 上述 Vite 构建 | `748 modules transformed`，退出码 0。有 Vite 打包体积提示。 |
| 上述系统 Chrome 两份 spec | `30 passed (38.9s)`，退出码 0。分页 9 项、瀑布流 21 项，含两个定位用例和「38 无路径复制」。 |
| `node --test --test-concurrency=1` | `tests 2632 / pass 2631 / fail 0 / skipped 1`，退出码 0，日志 `$qa/node.log`。 |
| `node --test tests/integration/waterfall/routes.test.js` | `tests 2 / pass 2 / fail 0`，包括「696 资源管理器定位」，退出码 0。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出码 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出码 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，退出码 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1867`，退出码 0。 |
| `Get-ChildItem src,tests -Recurse -File`，按钩子代码后缀与 `Length -gt 20000` 筛选计数 | `CODE_COUNT=0`。三份改动代码文件分别为 13,092、18,529、19,389 B。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，退出码 0。 |
| `git -c core.whitespace=cr-at-eol diff --check` | 无输出，退出码 0。 |

共享夹具直接消费方另跑 `preview.spec.js` 与 `532-layout-remediation.spec.js`，沿用上述 Chrome 参数并加 `--grep '本地已有原图优先|取图失败保持占位|样式变量直接驱动'`，结果 `3 passed (6.8s)`，退出码 0。覆盖在盘原图、已删除作品的取图失败，以及仅播种一张作品的场景。

全仓串行运行在最后一次合并夹具播种数据来源前启动。交付版重跑了所有直接导入该夹具的 Node 用例，命令为 `node --test --test-concurrency=1 tests/integration/b12/888-preview-detail-rotates.test.mjs tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs`，结果 `tests 2 / pass 2 / fail 0`，退出码 0。全仓日志中的一项跳过和代理探测降级由本机候选端口已被占用触发。

浏览器截图共 30 张，位于 `$qa/delivery-screenshots`。定位证据为 `paging/04-24-多页卡片定位：p1-卡定位到-p1-自己的文件（不取同作品-p0）.png` 和 `waterfall/18-24-卡片定位动作直达既有-reveal-端点（随-696-证据，spawn-注入桩）.png`，无路径复制为 `waterfall/15-38-无路径复制.png`。HTTP 状态、响应体和调用次数由上述用例断言取证。

## 最高要求 2–5 自证

2. 模块化。版本身份取自既有 `createVersions().versionRows(workId)` 读面，文件经既有库写者播种。夹具管理测试数据，spec 通过页面和 HTTP 响应观察行为。新增逻辑均为函数内局部数据，沿用夹具的组合与 spawn 注入，三份文件均小于 20 KB。
3. 禁止补丁套补丁。关联写入发生在种子创建时，两个定位用例执行同一真实路由及其原文件选择逻辑。本次改动集中在测试夹具和断言。
4. 禁止给不存在的东西加判定。单页默认按 `pageKey=null` 匹配，多页使用本例实际创建的具体页键。共享种子只给实际播种的前两张作品生成文件行。
5. 保留修改空间。单页下载态与版本关联集中于标准种子，视觉用例直接消费同一数据。多页通过同一个页键确定文件名和版本行。

本次交付为执行席取证。Git 提交数为 0。
