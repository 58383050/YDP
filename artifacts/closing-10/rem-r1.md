# CLOSING-10 整改 r1

## 逐项对照

| 审核项 | 实现位置 | 可运行证据 |
| --- | --- | --- |
| F-01 默认启动的前端产物（验收项 2、4、6） | `启动R275.bat:14` 每次启动先调用 `npm.cmd run build`。构建成功才进入第 22 行的服务器启动路径。 | 将启动脚本复制到隔离夹具，预置 `dist/web/index.html` 为 `stale`，夹具构建命令从源文件写入 `fresh`。整改前运行 `.\start.bat` 直接输出 `SERVED=stale`。整改后输出 `BUILD_OK`、`SERVED=fresh`，退出 0。将夹具构建命令改为 `process.exitCode = 7` 后，脚本报告构建失败并退出 7，未执行服务器入口。 |
| F-02 两个平台并发登录（seq 1098、验收项 5） | `src/web/platform/AccountPanel.vue:77` 按平台持有轮询控制器。重新登录只取消同平台观察，面板销毁时取消所有观察。第 84 行的列表刷新仅应用最新发起的请求结果，避免较早请求迟到后覆盖新列表。 | `tests/e2e/settings/1098-pixiv-home-login.spec.js:49`。Chrome 在 Pixiv 首次状态查询后启动 Danbooru，让 Pixiv 先完成，并在 Danbooru 仍等待时确认页面出现 UID `777` 和保存反馈，最后确认两条账号行均可见。整改前独立构建运行同一用例，`account-uid-P` 等待 5000 ms 仍缺失，`1 failed`。 |

[选择] 每次启动均调用项目已有构建命令。替代方案是比较源码和构建配置的时间戳。无条件构建覆盖全部构建输入，代价是每次启动都等待一次构建。本轮 `npm.cmd run build` 在本机耗时 17.07 秒。

启动器探针可在项目根目录用 PowerShell 重跑：

```powershell
$probe = 'D:/tmp/r275-closing10-rem-r1/launcher'
New-Item -Force -ItemType Directory "$probe/dist/web", "$probe/src/server" | Out-Null
Copy-Item -LiteralPath '启动R275.bat' -Destination "$probe/start.bat"
Set-Content -Encoding Ascii "$probe/package.json" '{"scripts":{"build":"node build.cjs"}}'
Set-Content -Encoding Ascii "$probe/build.cjs" "require('node:fs').copyFileSync('src/web.html', 'dist/web/index.html'); console.log('BUILD_OK')"
Set-Content -Encoding Ascii "$probe/src/server/main.js" "console.log('SERVED=' + require('node:fs').readFileSync('dist/web/index.html', 'ascii').trim())"
Set-Content -Encoding Ascii "$probe/src/web.html" 'fresh'
Set-Content -Encoding Ascii "$probe/dist/web/index.html" 'stale'
Push-Location $probe
try {
  & '.\start.bat'
  "LAUNCH_EXIT=$LASTEXITCODE"
  Set-Content -Encoding Ascii './build.cjs' 'process.exitCode = 7'
  & '.\start.bat'
  "FAILED_BUILD_LAUNCH_EXIT=$LASTEXITCODE"
} finally { Pop-Location }
```

## 门禁

| 命令 | 实际结果 |
| --- | --- |
| `npm.cmd run build` | exit 0，更新默认 `dist/web`。JS 产物 `index-BOJ4WtUw.js` 的 SHA-256 为 `d62f550af7a46858365fea923f8e04328219fe76953697a5f51c383f0620ebf7`。Vite 输出 Sass 弃用及分块体积提示。 |
| 系统 Chrome 158.0.8127.89 定向套件，命令见下方 | 默认构建产物上 `51 passed (56.1s)`，exit 0，含新并发用例及原慢登录用例。 |
| `node --test --test-concurrency=1` | `2662 tests / 2661 pass / 0 fail / 1 skipped`，exit 0，`485076.0776 ms`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1886` |
| 按钩子代码后缀统计 `src/`、`tests/` 中文件大小超过 20000 字节的数量 | `CODE_COUNT=0`。面板 11436 字节，新用例所在文件 3489 字节，批处理脚本 2919 字节。 |
| `node tools/export-contract.mjs --seqs 262,654,1098 --out D:/tmp/r275-closing10-rem-r1/contract.json` | `modules=464 seq=274/3 missing=0 state=22` |

```powershell
$auditRoot = 'D:/tmp/r275-closing10-rem-r1'
$env:R275_E2E_WEB_ROOT = (Resolve-Path dist/web).Path
$env:R275_E2E_SCREENSHOTS = "$auditRoot/shots"
node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs --workers=2 --reporter=line --output "$auditRoot/results" '654-dashboard-exit' '654-selection-rebuild-top' '654-closing-7-ux' 'fast-scroll' '262-source-ports' 'platform-accounts.spec' '1098-pixiv-home-login' 'artist-panel/selection' 'artist-panel/panel-shell'
```

红态使用 `D:/tmp/r275-closing10-rem-r1/red-web` 这份改前构建，按用例名 `--grep '并发登录'` 单独运行。绿态日志见 `D:/tmp/r275-closing10-rem-r1/chrome.log`。并发过程截图在 `shots/1098-pixiv-home-login/`，两边保存后的 `account-settings.png` 在 `results/` 对应用例目录。

全仓日志见 `D:/tmp/r275-closing10-rem-r1/node.log`。第 2138 行记录唯一跳过的 `r5 B1 监听不过`，原因是候选端口均被外部占用，无法构造自持监听。

## 第 2–5 项自核

- **2 模块化**。F-01 沿已有 npm 构建入口和批处理启动顺序执行。F-02 沿已有 `api.js` 导出调用登录和轮询，取消控制器及列表请求归组件实例持有。两处改动均无新增深引用、继承和模块级可变状态。
- **3 禁止补丁套补丁**。F-01 直接修正启动器内的构建条件。F-02 直接修正账号面板里的取消范围，继续由同一个 `waitForLogin` 判断终态。
- **4 禁止给不存在的东西加判定、校验**。F-01 使用构建命令的退出码。F-02 的身份比较处理本组件已有的列表更新入口间可能发生的响应乱序，取消逻辑服务于现有登录与组件销毁入口。两处均未新增公开接口。
- **5 必须留下良好的修改空间**。F-01 只调用已有构建脚本。F-02 使用登录入口传入的 `platform` 作为唯一取消范围，复用同一套轮询与账号列表读取。

## 验证边界

启动器探针使用隔离目录和可退出的服务器夹具。Chrome 测试使用项目默认构建产物、本地假站点和临时数据库，实际平台账号和生产 Puppeteer 启动链未实测。
