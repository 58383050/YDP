# CLOSING-32 独立审核 r13

## 候选及范围

`BATCH=B03`，`SEQ=25`。基线为 `artifacts/closing-32/review-r12.md`，审核 `rem-r12.md` 对应工作树。Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。整改报告 SHA-256 为 `89aa1d4b4ce8ca0d8e40b49a31a137e581146b1002abcbeb150f8aa9f6651387`。将 `src/`、`tests/` 和三份账目的 1790 个路径排序，每行记录文件 SHA-256、两个空格、路径与 LF，得到清单 SHA-256 `253f5cd781699cfb70d1fbff567290a24446a7d5158d1b3a7402b10547359b09`。

## F-12 仍阻断

G-CAND-155、162–165 要求核实已保存的同一账号真实正常主页、排除错误及拦截页，证据不足时保持不确定。原件为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1025–1046`。本轮围绕 r12 的请求来源告示、接稿文案、命名字符引用与 P 站证据复核。行为缺口依 `REVIEW.md` §1.1 记入 F-12，保留 §4.1 的熔断记录。

原样运行 `review-r12.md` 两段复跑脚本，D 站 6/6，P 站 6/6，均退出 0。r12 的四个具体反例已关闭，两种错误页保持停用及复检，正常接稿说明恢复，`&QuOt;` 不进入 UID 查询。独立追加的 P 站 8 例也通过，覆盖合法 `&QUOT;`、非法混合大小写、无分号引号后接冒号/字母/等号、二次编码、自闭合与未闭合 SVG。

### 保存主页的真实停用链仍有误恢复及漏恢复

用同一回环 HTTP、临时库和真实停用路由建立逐例独立夹具，登记 D 站账号 `db-3` 的已核实主页 `/users/123`。经 HTTP 停用后推进时钟 30 天触发 `runDueProbes()`，访问同一保存路径。每例的主页响应均为 HTTP 200。

| 独立样本 | 预期 | 实际 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `apiRequestsNotice`，`Temporarily unavailable for API requests. Please try again later.` | 保持停用并复检 | **`success / active / 0`** |
| `apiRequestsNoticeControl`，同一告示明确加 `This site is` | 保持停用并复检 | `uncertain / disabled / 1703196800000` |
| `illustrationCommissions`，正常资料写 `Temporarily unavailable for custom illustration commissions.` | 恢复 | **`uncertain / disabled / 1703196800000`** |
| `illustrationCommissionsControl`，同一资料去掉 `illustration` | 恢复 | `success / active / 0` |
| `namedTab`，正文 `Access&Tab;denied` | 保持停用并复检 | **`success / active / 0`** |
| `numericTabControl`，同一正文使用 `Access&#9;denied` | 保持停用并复检 | `uncertain / disabled / 1703196800000` |

- `page-identity.js:90–100` 的 `ARTIST_SCOPE` 把 `API requests` 匹配为「修饰词＋接稿名词」。这一匹配发生在失败告示的负向前瞻内，因而明确的服务不可用告示被跳过。仅在内存恢复上轮的范围表达式时，同一输入的 `isNormalHomepage()` 由候选的 `true` 变为 `false`，确认回归来自本轮新增跨度。
- 同一个表达式只容一个修饰词。`custom illustration commissions` 清楚说明账号主人的接稿状态，代码却把它当成页面不可用。删掉 `illustration` 后同一资料恢复，说明个人说明仍受修饰词数量影响。
- `html-document.js:10–33,39–60` 的命名查表缺少标准的 `Tab` 项，`page-identity.js:122–124` 直接收到原样字符引用。标准库独立检查 `html.unescape` 得到两种表示同为 `'Access\tdenied'`。当前页的命名写法漏拦，数值写法拦截，结果与渲染后的同一告示不一致。
- 误恢复样本经 `src/server/account-health/probe-verdict.js:94–105` 被判成功，再由 `src/server/account-health/probe-runner.js:57–71,204–209` 恢复账号并取消复检。正常资料反例沿同一链仍保留停用与复检。

独立复测退出 1，3 个对照通过，3 个反例与期望相反。命令复用 `review-r9.md` 中的停用/探活夹具，替换用例数据。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { exit 2 }
$caseBlock=@'
const cases = [
  ['apiRequestsNotice', '<main><h1>db-3</h1><p>Temporarily unavailable for API requests. Please try again later.</p></main>', 'uncertain'],
  ['apiRequestsNoticeControl', '<main><h1>db-3</h1><p>This site is temporarily unavailable for API requests. Please try again later.</p></main>', 'uncertain'],
  ['illustrationCommissions', '<main><h1>db-3</h1><p>Temporarily unavailable for custom illustration commissions.</p></main>', 'success'],
  ['illustrationCommissionsControl', '<main><h1>db-3</h1><p>Temporarily unavailable for custom commissions.</p></main>', 'success'],
  ['namedTab', '<main><h1>db-3</h1><p>Access&Tab;denied</p></main>', 'uncertain'],
  ['numericTabControl', '<main><h1>db-3</h1><p>Access&#9;denied</p></main>', 'uncertain'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{ param($match) $caseBlock })
$program | node --input-type=module -
exit $LASTEXITCODE
```

### P 站大小写及属性上下文

独立命令跑分类入口，使用本地模拟回执。三种正常证据（带自闭合 SVG、合法 `&QUOT;`、属性里紧跟冒号的历史写法）均得到 `success / same_account_homepage`，恰好查询一次同 UID。其余五种证据均得到 `uncertain / not_normal_homepage`，查询次数为 0。

```powershell
@'
import assert from 'node:assert/strict';
import {classifyObservation} from './src/server/account-health/probe-verdict.js';
const origin='https://www.pixiv.net';
const accountUid='18026';
const json=JSON.stringify({user:{18026:{userId:accountUid}}});
const regular=json.replaceAll('"','&quot;');
const cases=[
 ['literalWithSvg',json,'<svg viewBox="0 0 1 1"/>','success'],
 ['standardUppercaseQuote',json.replaceAll('"','&QUOT;'),'','success'],
 ['nonEntityMixedQuote',json.replaceAll('"','&QuOt;'),'','uncertain'],
 ['attributeLegacyBeforeColon',regular.replace('&quot;user&quot;:','&quot;user&quot:'),'','success'],
 ['attributeLegacyBeforeLetter',regular.replace('&quot;user','&quotuser'),'','uncertain'],
 ['attributeLegacyBeforeEquals',regular.replace('&quot;user','&quot=user'),'','uncertain'],
 ['doubleEncodedQuote',json.replaceAll('"','&amp;QUOT;'),'','uncertain'],
 ['unclosedSvg',json,'<svg>','uncertain'],
];
for (const [name,content,svg,expected] of cases) {
 const paths=[];
 const result=await classifyObservation({
  status:200,finalUrl:origin+'/users/'+accountUid,headers:{contentType:'text/html'},
  body:'<html><body>'+svg+'<meta name="preload-data" content=\''+content+'\'></body></html>',
 },{
  platform:'P',accountUid,baseUrl:origin,isHomepage:true,
  fetchGet(url){
   paths.push(new URL(url).pathname+new URL(url).search);
   return {ok:true,status:200,body:{error:false,body:{userId:18026}}};
  },
 });
 console.log(name,result.verdict,result.reason,JSON.stringify(paths));
 assert.equal(result.verdict,expected);
 assert.deepEqual(paths,expected==='success'?['/ajax/user/18026?full=1']:[]);
}
'@ | node --input-type=module -
```

## 模块、调用方和账目

- `html-document.js:52,263` 的公开输出都是 HTML 输入的文本解码值或元素记录。`page-identity.js:116,131` 则输出账号主页证据。拿掉 HTML 解释职责时前两项都无意义；拿掉账号主页核验职责时后两项在现有消费链都无用途。实际依赖边为 `probe-verdict.js:8` → `page-identity.js:5–6` → 公开的 HTML 函数和 P 站判定函数。前者只读取 HTML 函数的返回记录，两个模块都未新增继承或模块级可变状态。
- `decodeEntities` 仍是一处权威实现，新的 `inAttribute` 选项由 `page-identity.js:27` 实际调用。`NAMED_REFERENCES` 初始化后只有查表。`nextToken` 仍是单一记号入口，`contentEnd` 两处调用仍各先筛选，旧的重复词法和不可达兜底没有重现。实际出口和依赖与归属快照的 521 模块、31 个状态持有者一致。
- 按 `rows-update-r12.json` 对照 seq 148、156、158（G-CAND-155、163、165），`fill.json`、`rule-table.md`、验收矩阵的实现位置、验收计划、实际证据和状态各 3/3 一致。B03 表 196 行，工作矩阵 555 行，原件 536 行前六列逐行一致。本轮更新的代码和用例锚点可定位。

## 门禁

| 独立检查 | 实际结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按 Git 钩子后缀检查 `>20000 B` 的代码文件 | `CODE_COUNT=0`，`html-document.js` 15382 B，`page-identity.js` 8462 B |
| B03 与账号健康单元、集成及 946⑤、835、831 直接消费方 | 82 个文件，`tests 419 / pass 419 / fail 0 / skipped 0`，退出 0 |

另按 `AGENTS.md:105` 不筛后缀的命令执行，实得 103 个超 20000 B 的文件（101 PNG，2 JSON），这些后缀不在派单与 Git 钩子的代码体积限制范围。

全仓命令 node --test --test-concurrency=1 使用 Node v24.21.0、rg 15.2.0，测试进程内移除 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY。退出 0，实得 tests 3278 / pass 3277 / fail 0 / cancelled 0 / skipped 1，耗时 783579.435 ms。未传入跳过参数。

短期自建子进程实测 Windows 的 taskkill /T /F 退出 1，返回「错误: 拒绝访问」。JXL 恢复模式用例依赖这个命令清理，见 tests/integration/image/80-desktop-entry-jxl.test.mjs:114–120。核实全仓测试专属 JXL worker、其派生回环测试服务及 /api/health 返回 db_corrupt 后，仅结束该临时子服务。原命令记录「✔ 80 npm start 在解码器缺失时仍能进入数据库恢复模式 (40649.671ms)」后继续。

固定端口 7911–7918 被占用，端口池测试执行内置的退化断言。唯一跳过项为「r5 B1 监听不过」，同样源于候选端口被占用。全仓退出后，候选指纹和报告以外的工作树状态指纹与开审一致，Git HEAD 未变。

## 判定

r12 的四个具体反例和独立 P 站边界用例均已通过。F-12 仍阻断。D 站两种错误页误恢复、一种正常资料页漏恢复。API 请求告示误恢复可归因于本轮新增的单修饰词匹配，两个等价制表符写法仍产生不同的拦截结果。功能完整未通过，五项判据未同时成立。仅写入本报告，未提交。

CLOSING32_AUDIT_R13: FAIL
