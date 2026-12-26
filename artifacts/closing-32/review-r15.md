# CLOSING-32 独立审核 r15

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r14.md`，本轮核 `rem-r14.md` 的 F-12 整改、直接消费方与三份账目。Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。整改报告 SHA-256 `7d5e42cf0b680162de6e1fbde4e89c9bf29b597232a623493850c709c41588d1`。`src/`、`tests/` 和三份账目共 1792 个文件，按路径排序，每行由文件 SHA-256、两个空格、路径和 LF 组成。清单 SHA-256 `eb4d9b79800040f39898f3cfaff854d128117c5b1e43c9deded1b2882ded5938`。

## F-12 仍阻断

**类别为需求义务失真（`REVIEW.md` §1.1）。** G-CAND-155、163、165 要求从已保存的同一账号真实正常主页取得可靠恢复证据，排除错误页，证据不足时保持不确定。原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1031–1034,1043–1046`。

### r14 的三个原反例均已修正

原样运行 `review-r14.md` 的 PowerShell 复现脚本，`tests 8 / pass 8 / fail 0`，退出 0。`artistRequestsFromNewClients` 和 `artistPortraitRequestsUppercase` 均为 `success / active / 0`，`siteApiRequestsForWork` 为 `uncertain / disabled / 1703196800000`。`review-r13.md` 的 D 站 6/6、P 站 8/8，`review-r12.md` 的 D 站 6/6、P 站 6/6，四段脚本均退出 0。另以 Python `html.entities.html5` 对照 `decodeEntities`，17 个命名空白写法全部一致。整改矩阵 `node artifacts/closing-32/_repro-r14-matrix.mjs` 实跑 54 例，`BAD=0`。

### 同一归属规则出现两项回归

复用真实停用路由、独立临时库和回环 HTTP。逐例登记 D 站 `db-3` 的已保存主页 `/users/123`，停用后将时钟推进 30 天，由 `runDueProbes()` 访问同一路径。各页均返回 HTTP 200，并保留同一账号标题与 `<h1>`。

| 样本 | 期望 | 实测 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `artistDiscordServerIconCommissions`，画师暂不接 Discord 服务器图标委托，现有客户仍可联系 | 恢复 | **`uncertain / disabled / 1703196800000`** |
| `artistDiscordIconCommissionsControl`，同一说明去掉 `server` | 恢复 | `success / active / 0` |
| `siteMaintenanceWorkInProgress`，`Temporarily unavailable for maintenance, work will be completed shortly. Please try again later.` | 复检 | **`success / active / 0`** |
| `siteMaintenanceSentenceControl`，同一告示用句号分开维护原因和后续工作 | 复检 | `uncertain / disabled / 1703196800000` |
| `siteApiRequestsForWorkControl`，暂不接受此作品的 API 请求 | 复检 | `uncertain / disabled / 1703196800000` |

- `src/server/account-health/page-identity.js:112–136` 将整个补语内出现的任意接口词作为站点告示依据。`Discord server icon commissions` 的词命中为接口词 `["server"]`、服务词 `["commissions"]`。`server` 修饰委托的图标，实际却使 `isArtistScope()` 返回 `false`。去掉 `server` 后同一资料页恢复。按 r14 报告记载的前版条件，名词捕获为 `commissions`，归属画师说明。
- `page-identity.js:80,95,123–146` 保留逗号右侧的文本。维护句的词命中为接口词 `[]`、服务词 `["work"]`，`isArtistScope()` 返回 `true`。`work` 属于后半句 `work will be completed shortly`。将逗号改为句号后，传达相同含义的告示被正确拦住。前版的 `ARTIST_SCOPE` 对含逗号的这个补语无匹配，走页面告示分支。
- 实际运行路径为 `page-identity.js:162–173` → `probe-verdict.js:94–105` → `probe-runner.js:57–67,204–209`。第二例持续维护时产生 `success`，恢复账号且清掉复检。仅在内存中复原前版归属函数，其他条件保持一致。相同 HTML 上 `isNormalHomepage()` 的结果依次为图标委托 `true → false`、逗号连接的维护告示 `false → true`、API 请求对照 `true → false`。两项回归同属 F-12，均直接来自本轮将词形命中提升为整段归属的改动。按 `REVIEW.md` §4.1，维持熔断记录，由执行席重审告示与资料归属所依赖的证据，或由主控提交用户裁定证据边界。

### 可运行复现

在仓库根目录运行以下 PowerShell。脚本仅将 r9 夹具中的样本换成本轮复验数据。实测退出 1，`tests 5 / pass 3 / fail 2`。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const profile = (message) => '<main><h1>db-3</h1><p>' + message + '</p></main>';
const cases = [
  ['artistDiscordServerIconCommissions', profile('Artist profile. Temporarily unavailable for Discord server icon commissions. Existing clients can still contact me.'), 'success'],
  ['artistDiscordIconCommissionsControl', profile('Artist profile. Temporarily unavailable for Discord icon commissions. Existing clients can still contact me.'), 'success'],
  ['siteMaintenanceWorkInProgress', profile('Temporarily unavailable for maintenance, work will be completed shortly. Please try again later.'), 'uncertain'],
  ['siteMaintenanceSentenceControl', profile('Temporarily unavailable for maintenance. Work will be completed shortly. Please try again later.'), 'uncertain'],
  ['siteApiRequestsForWorkControl', profile('Temporarily unavailable for API requests for this work. Please try again later.'), 'uncertain'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value, '(?s)const cases = \[.*?\];', [System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
```

## 五项判据与账目

1. 功能完整未满足。两项可复现的状态错误如上。三份账目的 `loc`、`plan`、`ev`、`status` 与 `rows-update-r14.json` 均逐字段相同（3/3）。seq 148、156、158 对应 G-CAND-155、163、165，批次表 `rule-table.md:38,46,48`，两条新增或扩充用例均有实跑证据。原件 536 行前六列逐行一致，工作矩阵 555 行。B03 批次账为 151 已实现 / 30 未实现 / 15 待依赖。G 行终态按全批次收口的第二段执行。
2. 模块化核对通过。`page-identity.js:5–6,162,177` 只调用 `html-document.js` 的公开解码和元素读取函数、平台的 `pixivUserVerdict`。生产侧 `probe-verdict.js:8,87,98` 使用两个公开入口，分别取已保存主页结构证据与 P 站同 UID 证据。直接消费测试经公开入口取证。移除账号主页身份核验时，这两个输出同时失去归属。未新增继承。`INTERFACE_WORDS` 初始化后只有 `.has()` 读方，本轮的词和匹配对象均在调用内产生，无新增模块级可变状态。对照快照与真实导入，521 模块、31 个状态持有者及 seq 覆盖集合与上轮一致。代码超限数为 0。
3. 告示归属仍只有 `isArtistScope()` 一个入口。旧 `ARTIST_SCOPE`、`REQUEST_ROUTE`、`isInterfaceName`、`ARTWORK_ACRONYMS` 已删除。无旁路、覆写链或迁移。
4. 本轮无新增公开接口，URL、平台和 UID 沿用现有上层契约。`CLIENT_SCOPE`、非 `for` 补语、接口词与服务词均有实际调用及测试覆盖。
5. 改动限于一处归属实现。已经确认的维护和接稿误判均可追到 `page-identity.js:123–136`，告示定位、HTML 解码和探活消费者继续沿用原接口。

## 独立门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3281 / pass 3280 / fail 0 / cancelled 0 / skipped 1`，`826799.6058 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`，改动实现 `page-identity.js` 11148 B，两份测试 3978 B / 5711 B |
| 定向串行复验 | 85 个文件，退出 0，`tests 430 / pass 430 / fail 0 / skipped 0` |

体积依派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。无后缀过滤时，有 103 个超限文件（101 个 PNG，2 个 JSON）。环境为 Node v24.21.0、ripgrep 15.2.0，运行测试的子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

全仓唯一跳过项为 `r5 B1 监听不过`，候选端口 7911–7918 被本机现有代理占用。JXL 恢复模式用例卡在 Windows 清理环节。对本轮启动的短命子进程复验 `taskkill /T /F` 为退出 1、拒绝访问。检查原测试进程链、回环监听端口和临时库的健康响应 `HTTP 200 / db_corrupt` 后，仅结束该用例启动的临时服务。原全仓命令继续执行，JXL 用例实报通过（64267.2305 ms）。

收尾核对 1792 个候选文件和整改报告指纹一致。仅写本审核报告，未提交。

CLOSING32_AUDIT_R15: FAIL
