# 终局门禁执行复核 r1

状态：完成

## 候选与环境

- 候选 `HEAD` 为 `7b0c4d4d858271f692ed1614250638d1b18668c6`。`git status --short -- src tests` 输出为空。
- 工作区待验矩阵 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 的 SHA-256 为 `0B438935B8A86D9B19AF5DFA8B862B3C5914AF0763654A17168F98F91B46029D`。
- 当前运行环境为 Windows PowerShell，Node `v24.21.0`，Python `3.10.3`。进程环境变量存在性为 `HTTP_PROXY=True`、`HTTPS_PROXY=True`、`ALL_PROXY=False`、`NO_PROXY=True`。

## 历史日志与失败分组

历史命令 `node --test --test-concurrency=1` 的原始日志汇总为 3302 tests / 3272 pass / 29 fail / 0 cancelled / 1 skipped（789792.5568 ms）。前轮执行报告 §5.1 把 831 组计为 12 条，实际为 **11** 条。其余分组数正确，依次为 835 八条、946⑤ 一条、835/946⑤ refresh 一条、1066 六条、R2 缓冲分类一条、B06-01 一条，共 29 条。原始日志没有单独记录进程退出码。

独立审核 r24 使用同版本 Node，测试进程及后代清除了 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY，并可执行 ripgrep 15.2.0，报告退出 0，3302 tests / 3301 pass / 0 fail / 1 skipped。该次以 3ce67c2 为 HEAD 审核未提交候选。本轮 HEAD 7b0c4d4 的提交标题对应同次 r24。独立重建 HEAD 的 1796 个 src/tests 文件与 B03 fill、B03 rule-table、验收矩阵三个账目 Git blob 清单。按路径排序，每行写小写 SHA-256、两个空格、路径和 LF，1799 文件清单的 SHA-256 精确命中 r24 的 c56f35768b3d187ece6152970519dc2fbb02c9ffd7d9376ebfbfa00f73486a74。当前 1796 个 src/tests 文件均逐字节等于 HEAD blob。当前待验账目指纹取自工作区，见上段。实测见 `gate-exec-r1-manifest.log`。
 
| 原始日志起行 | 用例位置 | 测试名 |
| --- | --- | --- |
| 3420 | `artifacts/B06/m1/occupancy-zero-reader.test.mjs:26:1` | B06-01 / occupancy / 目标路径占用由唯一独立模块实现，且双生产链共同消费 |
| 3455 | `tests/integration/b12/831-member-php-p-api-verification.test.mjs:36:1` | 831 member.php 取到 UID 后生产入口核对 P 画师接口 /ajax/user/<uid>?full=1 |
| 3473 | `tests/integration/b12/831-member-php-p-api-verification.test.mjs:63:1` | 831 P 画师接口失败保留未知（不产出候选、不写账号） |
| 3491 | `tests/integration/b12/831-member-php-p-api-verification.test.mjs:77:1` | 831 P 画师接口 challenge 保留未知 |
| 3509 | `tests/integration/b12/831-member-php-p-api-verification.test.mjs:90:1` | 831 member.php 302 到 /en/users/<uid> 后仍核对 P 画师接口 |
| 3527 | `tests/integration/b12/831-member-php-p-api-verification.test.mjs:112:1` | 831 member.php 302 后 P 画师接口失败保留未知 |
| 3545 | `tests/integration/b12/831-member-php-p-api-verification.test.mjs:125:1` | 831 member.php 302 后 P 画师接口 challenge 保留未知 |
| 3563 | `tests/integration/b12/831-member-php-p-api-verification.test.mjs:144:1` | 831 member.php 302 到不同 UID：不能确认同一主体，保留未知 |
| 3581 | `tests/integration/b12/831-short-link-endpoint-trust.test.mjs:20:1` | 831 短链 302→404：不可信终点保留未知且候选为空 |
| 3599 | `tests/integration/b12/831-short-link-endpoint-trust.test.mjs:35:1` | 831 短链 302→403+challenge：不可信终点保留未知且候选为空 |
| 3617 | `tests/integration/b12/831-short-link-endpoint-trust.test.mjs:93:1` | 831 短链跨域到 Pixiv 终点：host 是 Pixiv 即接受，不要求与 baseUrl 同源 |
| 3635 | `tests/integration/b12/831-short-link-endpoint-trust.test.mjs:116:1` | 831 短链跳转环：如实返回 unreachable 且候选为空 |
| 3655 | `tests/integration/b12/835-declared-uid-conflict.test.mjs:20:1` | 835 旧式 member.php 终点自报身份冲突时 uncertain 且不发起 P 接口核对 |
| 3673 | `tests/integration/b12/835-declared-uid-conflict.test.mjs:45:1` | 835 现代主页终点自报身份冲突时同样 uncertain 且零绑定 |
| 3691 | `tests/integration/b12/835-homepage-work-endpoint.test.mjs:24:1` | 835 主页输入跳到作品页且 accountUid 不符时不得覆盖约束 |
| 3709 | `tests/integration/b12/835-homepage-work-endpoint.test.mjs:45:1` | 835 作品短链正例继续提取作品 PID 并关联作者 |
| 3727 | `tests/integration/b12/835-homepage-work-endpoint.test.mjs:75:1` | 835 直接作品 URL 的 accountUid 约束相符时保持强证据 |
| 3745 | `tests/integration/b12/835-homepage-work-endpoint.test.mjs:88:1` | 835 D 多作者作品按显式 accountUid 过滤候选且不随作者顺序变化 |
| 3763 | `tests/integration/b12/835-short-link-work.test.mjs:27:1` | 835 /i/<PID> 302 到 /en/artworks/<PID> 后提取 PID 并直接关联作者 |
| 3783 | `tests/integration/b12/835-work-challenge.test.mjs:13:1` | 835 作品证据遇 2xx + cf-mitigated: challenge 一律 uncertain 且零绑定 |
| 3801 | `tests/integration/download/1066-pixiv-unknown-size.test.js:24:1` | 1066 P 生产链：真实适配器无尺寸响应 → stream=1，取件带 Pixiv Referer |
| 3820 | `tests/integration/platform/refresh-challenge.test.js:46:1` | 835/946⑤ 200+challenge 分类为受限临时故障且作品识别不写绑定 |
| 3838 | `tests/unit/b12/946-debt11-production-baseurl.test.mjs:410:1` | 946⑤ 默认生产配置（无 baseUrl 覆盖）经 main.js 请求真实 Pixiv 主页并恢复 |
| 3861 | `tests/unit/download/1066-stream-no-content-length.test.js:28:1` | 1066 无 Content-Length 的分块响应按实际字节接收 |
| 3870 | `tests/unit/download/1066-stream-no-content-length.test.js:37:1` | 1066 声明字节与实际不符仍失败 |
| 3895 | `tests/unit/download/1066-streaming-transfer.test.js:34:1` | 1066 取件逐块交付，不整份进内存 |
| 3904 | `tests/unit/download/1066-streaming-transfer.test.js:45:1` | 1066 块间停滞按 idle 时限失败，且错误可区分于总超时 |
| 3929 | `tests/unit/download/1066-streaming-transfer.test.js:57:1` | 1066 实际字节与 Content-Length 不符即失败，不落半份文件 |
| 3954 | `tests/unit/download/r1-r7-fixes.test.js:156:1` | R2 缓冲下载非 2xx 错误正文不计入进度 |

## 定向复现及结论

- 从历史原日志 `^test at` 记录去掉行号、去重，取 13 个原测试文件，统一执行 `node --test --test-concurrency=1 @files`。注入的临时守卫只允许 Node TCP 连接回环地址，不改候选代码与用例。用例自带 MockAgent、注入 fetch、回环传输、临时数据库和合成会话。清理测试进程的 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY、NODE_USE_ENV_PROXY，保留 NO_PROXY，并将 ripgrep 15.2.0 的实际目录置于 PATH 首位。退出 0，70 tests / 70 pass / 0 fail / 0 skipped。日志 `gate-exec-r1-targeted-clean.log`。
- 在同一范围设置 HTTP_PROXY 与 HTTPS_PROXY 指向新建的回环 HTTP 代理夹具，清除 NO_PROXY。代理记录 CONNECT 并返回 502，未向外转发。退出 1，70 tests / 35 pass / 35 fail，按文件与行号命中原出网失效 28 条中的 27 条。闭环用例 `831-short-link-endpoint-trust.test.mjs:116` 历史实际 `ok`，此处 502 的合法短路使结果为 `unreachable`，因此该夹具没有复现历史代理的具体响应。另有 8 条在此夹具失败，证明代理响应和 NO_PROXY 设置会改变症状范围。日志 `gate-exec-r1-targeted-local-proxy.log` 与 `gate-exec-r1-local-proxy-connect.log`。
- 保持其他条件，仅从执行命令的 PATH 去掉 ripgrep 的目录，以 Node 可执行文件绝对路径执行 `node --test --test-concurrency=1 artifacts/B06/m1/occupancy-zero-reader.test.mjs`。退出 1，1 test / 0 pass / 1 fail，和前轮一致为 `spawnSync rg ENOENT`。本地 PATH 补齐后该用例属于同批 70/70 通过。证据见 `gate-exec-r1-rg-missing.log`。
- 网络共同路径为 `src/server/platform/proxy-egress.js:24–32`（环境代理选择）→ `src/server/platform/http-get.js:65–69,96–99,182–188`（有代理便选用显式 Undici ProxyAgent，无代理走全局 fetch 或注入 fetch）。831、835 和 refresh 的 `tests/integration/b12/_identify-harness.js:10–15` 只设全局 MockAgent。946⑤ 的 `tests/unit/b12/_946-pixiv-intercept.mjs:17–34` 拦截真实域名形状的请求；1066 集成在 `tests/integration/download/1066-pixiv-unknown-size.test.js:62–73` 用全局 fetch 把图像主机重写为回环，1066 单元用例通过 `fetchImpl` 返回分块响应；R2 用全局 fetch 返回合成 503。显式代理路径绕过这些夹具。1066 用例在代理样本及前轮日志均在断言失败后出现数据库已关闭的异步尾迹，清除代理后的 70 条干净定向日志中无此尾迹。
- 上述定向证据定位到测试进程的代理继承和可执行文件搜索路径。28 条网络相关历史失败全部通过安全定向运行，无用例因出网限制而从定向运行剔除。短链环的历史响应细节目前无本地同态证据。历史环境变量实值未采集。

## 全量门禁与校验器

下表均在当前候选实跑。每条校验器输出及退出码保存在 `gate-exec-r1-validators.log`。

| 命令 | 退出码 | 输出末行 |
| --- | --- | --- |
| `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 0 | `PASS BATCH-TABLE B03` |
| `node tools/verify-batch-table.mjs B02` | 0 | `PASS BATCH-TABLE B02` |
| `node tools/verify-batch-table.mjs B12` | 0 | `PASS BATCH-TABLE B12` |
| `node tools/verify-readers.mjs` | 0 | `PASS ZERO-READER keys=2141` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 0 | `PASS_PACKAGE_CHECKS_ONLY`，files=102，G=536，nonG=572，zip_compared=true |

以 `.git/hooks/pre-commit:5,17–18` 的 20000 字节阈值、后缀与排除项扫 `src/`、`tests/`，共 1640 个代码文件，`CODE_COUNT=0`。本候选 `src/server/main.js` 为 19599 B。

全量复跑为 `node --test --test-concurrency=1`，在仓库根目录执行，采用定向干净组的 PATH 与代理隔离。完整输出写入 `gate-exec-r1-full.log`，进程退出后追加 `EXIT_CODE`。实际退出 0，3302 tests / 3301 pass / 0 fail / 0 cancelled / 1 skipped，786482.1337 ms。回环守卫拒绝 0 次。唯一跳过项与 r24 相同，为 r5 B1 监听失败，候选端口均被外部占用时夹具不可构造。全量日志验证了本轮没有需要补红态的产品回归。

### 复跑环境

将 `gate-exec-r1-fixture-source.log` 第一段的 Node 回环守卫另存为系统临时目录中的 `r275-final-gate-7b0c4d4-loopback.cjs`。该脚本拦截 Node 的 TCP 出站 Socket，阻止连接非回环主机并记录拒绝，保留非 TCP 的命名管道。对 `spawn` 启动且重写 NODE_OPTIONS 的 Node 子进程补传同一守卫。PowerShell 启动方法如下。

```powershell
$guard = (Join-Path ([IO.Path]::GetTempPath()) 'r275-final-gate-7b0c4d4-loopback.cjs').Replace('\','/')
$env:NODE_OPTIONS = '--require "' + $guard + '"'
$rgDir = Split-Path -Parent (Get-Command rg -CommandType Application | Select-Object -First 1).Source
$env:Path = $rgDir + ';' + $env:Path
foreach ($proxyName in @('HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','NODE_USE_ENV_PROXY')) {
  Remove-Item -LiteralPath "Env:$proxyName" -ErrorAction SilentlyContinue
}
node --test --test-concurrency=1
$LASTEXITCODE
```

定向复现使用同样的启动环境，将 `@files` 附在 Node 测试参数末尾。文件列表是历史 `full-test.log` 中 `^test at (.+?):\d+:\d+$` 的捕获组 1，按首次出现去重。代理组另从 `gate-exec-r1-fixture-source.log` 第二段还原代理脚本，以任一临时路径为 `node <代理脚本> <端口文件>` 的第二参数，待端口文件出现后仅在测试执行进程将 HTTP_PROXY 和 HTTPS_PROXY 指向该回环端口并清除 NO_PROXY。

## 最高要求 2—5 与后续范围
2. 模块化。本轮独立核查覆盖 20 KB 实测，`CODE_COUNT=0`。执行范围内无源码与用例编辑，未引入接口、继承、状态持有者或模块拆分。四个结构子条仍由相应审核席核。
3. 禁止补丁套补丁。测试进程的临时回环守卫与窄范围代理夹具均在系统临时目录，候选源码没有补丁、覆写和旁路。
4. 禁止给不存在的东西加判定、校验。没有添加公开面、产品判定或生产校验。零读者校验器实测通过。
5. 必须留下良好的修改空间。取证过程未向产品写入第二处业务事实或改变调用方。历史日志和候选保持原样。

结束复核见 `gate-exec-r1-after.log`。HEAD 和工作矩阵 SHA-256 均与开始一致，`git status --short --untracked-files=all -- src tests` 仍为空。测试按既有夹具创建并清理临时目录、数据库、回环监听和临时浏览器会话。Git 可见的改动路径集合与开始一致。本轮报告和取证日志均在获准目录，临时网络夹具在系统临时目录。

GATE_EXEC_R1: PASS
