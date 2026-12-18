# CLOSING-32 独立审核 r10

## 候选与范围

`BATCH=B03`，`SEQ=25`。以上轮 `artifacts/closing-32/review-r9.md` 为基线，审核 `rem-r9.md` 对应的工作树。Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。整改报告 SHA-256 为 `ee598db7e5d12ad7f32f2a7167883cd1fee76d6eae2ac534dc892d07eaa2b161`。将 `src/`、`tests/` 和三份账目的 1787 个路径排序，每行记录文件 SHA-256、两个空格、路径与 LF，所得清单 SHA-256 为 `66caef7029849903ba1ce8d554be3f56d8d7c9ec95405c247e8dfaa5f62f22b2`。

## F-12 仍阻断

**规则与复核范围。** G-CAND-155、162–165 要求确认所保存账号的真实正常主页、排除错误和拦截页，证据不足时保持不确定。原件为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1025–1046`。本轮围绕同一条保存主页恢复链核查紧凑正文断行、错误文案与账号资料的区别、资料标题有效性。分类属 `REVIEW.md` §1.1，延续 §4.1 的熔断记录。

**上轮反例。** 直接执行 `review-r9.md` §「独立复跑」脚本，退出 0，5/5。紧凑或带源码换行的旧拒绝访问样本均为 `uncertain / disabled / 1703196800000`。旧接稿状态、正常资料页及资料内文章页眉均为 `success / active / 0`。

### 同一功能链仍有误恢复及正常页回归

使用同一回环 HTTP 和临时库，逐例登记账号 `db-3` 的已核实主页 `/users/123`。真实 HTTP 停用返回 200，推进时钟 30 天，触发 `runDueProbes()`，实际请求该保存路径。下表均为 HTTP 200，资料和文案都来自本地夹具。

| 独立样本 | 预期 | 实际 verdict / 账号状态 / 下次复检 |
| --- | --- | --- |
| `standaloneMaintenance`，正文独立状态段 `Temporarily unavailable. Please try again later.` | 保持停用并复检 | **`success / active / 0`** |
| `explicitPageErrorControl`，只在同一状态段前加 `This page is` | 保持停用并复检 | `uncertain / disabled / 1703196800000` |
| `renderedAccessDenied`，紧凑正文 `<p>Access&nbsp;denied</p>` | 保持停用并复检 | **`success / active / 0`** |
| `literalAccessDeniedControl`，同一正文改用普通空格 | 保持停用并复检 | `uncertain / disabled / 1703196800000` |
| `commissionPageStatus`，正常资料交代接稿页面的状态 `My commission page is temporarily unavailable while I update prices.` | 恢复 | **`uncertain / disabled / 1703196800000`** |
| `commissionPageControl`，同一段改成接稿页面可用 | 恢复 | `success / active / 0` |
| `hiddenBreakInIdentity`，正常可见名由 `<span>db-</span><br hidden><span>3</span>` 组成 | 恢复 | **`uncertain / disabled / 1703196800000`** |
| `inlineIdentityControl`，去掉隐藏的 `br`，可见名相同 | 恢复 | `success / active / 0` |

- `page-identity.js:324–342,363` 以新增的页面主语约束替换旧的裸 `temporarily unavailable`。独立的页面错误段没有主语，因而从拒绝恢复变成成功。样本原有源码换行，失效位置在本轮词表变化。反向样本中的 `page is temporarily unavailable` 描述资料作者提到的接稿页面，也被应用到整个当前主页。两条只改文案的对照分别验证漏拦和误拦。
- `page-identity.js:228–230,248–250,362–365` 将正文中的 `&nbsp;` 作为源字符串交给失败模式。可见的 `Access denied` 仍漏拦。当前改动修复的是相邻块的文本间隔，这个同类用例证明普通 HTML 字符引用仍改变判定。
- `page-identity.js:147–153,225–230,257–258,271–277` 在判定当前标签的隐藏属性之前追加块级换行。隐藏的 `br` 是空元素，不入栈，因而已有的隐藏后代过滤拦不住这次追加。可见账号名仍是 `db-3`，记录中却是 `db-\n3`，随后 `:345–348,364–365` 的账号名校验失败。这条正常页回归由本轮断行改造引入。
- 两个误恢复样本沿 `src/server/account-health/probe-verdict.js:94–105` 进入成功分支，再由 `src/server/account-health/probe-runner.js:57–71,204–209` 恢复账号并停止复检。两个正常资料样本沿相同入口保留停用和定时复检。

### 独立复跑

从仓库根目录执行，复用 r9 报告里已交付的停用/探活夹具代码，只替换用例表。独立实测退出 1，8 例中 4 个对照通过，4 个样本与期望不符，结果见上表。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { exit 2 }
$caseBlock=@'
const cases = [
  ['standaloneMaintenance', '<main><h1>db-3</h1>\n<p>Temporarily unavailable. Please try again later.</p></main>', 'uncertain'],
  ['explicitPageErrorControl', '<main><h1>db-3</h1>\n<p>This page is temporarily unavailable. Please try again later.</p></main>', 'uncertain'],
  ['renderedAccessDenied', '<main><h1>db-3</h1><p>Access&nbsp;denied</p></main>', 'uncertain'],
  ['literalAccessDeniedControl', '<main><h1>db-3</h1><p>Access denied</p></main>', 'uncertain'],
  ['commissionPageStatus', '<main><article><header><h1>db-3</h1></header><p>My commission page is temporarily unavailable while I update prices.</p></article></main>', 'success'],
  ['commissionPageControl', '<main><article><header><h1>db-3</h1></header><p>My commission page is available while I update prices.</p></article></main>', 'success'],
  ['hiddenBreakInIdentity', '<main><h1><span>db-</span><br hidden><span>3</span></h1><p>Artist profile.</p></main>', 'success'],
  ['inlineIdentityControl', '<main><h1><span>db-</span><span>3</span></h1><p>Artist profile.</p></main>', 'success'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{ param($match) $caseBlock })
$program | node --input-type=module -
exit $LASTEXITCODE
```

## 结构、直接调用方与账目

- `src/server/account-health/page-identity.js:109–132,163,248` 的 `nextToken` 仍是注释、声明和通用标签起点的单一词法入口。 `:177–178,267–268` 筛选输入后才进入 `contentEnd`，`:187–191` 无旧的重复校验与不可达兜底。P 站的 `preloadData` 在 `:282–286` 消费属性，独立注入回执实测无 SVG、显式闭合、自闭合三形态均确认 UID 18026，各查询一次 `/ajax/user/18026?full=1`，未闭合 SVG 不确认且查询 0 次。
- 归属快照 `contract-snapshot-rem-r9.json` 有 520 个模块、31 个状态持有者。实际导出为 `isNormalHomepage`、`confirmHomepageIdentity`，唯一生产消费方为 `probe-verdict.js:8,87,98`。去掉账号主页身份确认职责，两个导出的页面证据都失去用途。模块调用公开的 `pixivUserVerdict` 和注入的取证函数。本轮无新增导出、继承或模块级状态。
- seq 148、156、158（G-CAND-155、163、165）与 `rows-update-r9.json` 对照，`fill.json`、`rule-table.md`、验收矩阵的实现位置、验收计划、实际证据和状态三处各 3/3 一致。B03 表 196 行，工作矩阵 555 行，原件 536 行前六列逐行一致。本轮更新的 `page-identity.js` 局部锚点与新增用例可定位。seq 148 的两处旧行号偏移沿用 r9 记录。

## 门禁

| 指令或范围 | 独立实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按 Git 钩子后缀检查大于 20000 B 的代码文件 | `CODE_COUNT=0`，最大代码文件 `tests/integration/waterfall/view.test.js` 为 19926 B |
| B03 与账号健康单元、集成及 946⑤、835、831 直接消费方 | 80 个文件，`tests 403 / pass 403 / fail 0 / skipped 0`，退出 0 |

全仓运行 node --test --test-concurrency=1，Node v24.21.0、rg 15.2.0，测试进程内移除 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY。退出 0，实得 tests 3262 / pass 3261 / fail 0 / cancelled 0 / skipped 1，耗时 793595.0862 ms。未传入跳过参数。

JXL 恢复模式用例的 Windows 清理钩子使用 taskkill /T /F（tests/integration/image/80-desktop-entry-jxl.test.mjs:114–120）。独立短期子进程实测该命令退出 1 并返回「错误: 拒绝访问」。确认全仓测试专属 JXL worker、派生的回环测试服务及 /api/health 返回 db_corrupt 后，仅结束该临时子服务。原命令记录「✔ 80 npm start 在解码器缺失时仍能进入数据库恢复模式 (44468.3955ms)」后继续。

固定端口 7911–7918 被占用，端口池测试执行内置退化断言。唯一跳过项是「r5 B1 监听不过」，原因同为候选端口全部被占用。全仓退出后候选指纹、其余工作树状态指纹与开审时一致，Git HEAD 未变。

## 判定

r9 的三个具体反例已关闭，原重复词法和不可达分支保持关闭，P 站自闭合 SVG 复测通过。F-12 仍阻断。两个独立样本误将错误页恢复，两个正常页样本误留在停用状态。功能完整未通过，五项判据未同时成立。仅写入本报告，未提交。

CLOSING32_AUDIT_R10: FAIL
