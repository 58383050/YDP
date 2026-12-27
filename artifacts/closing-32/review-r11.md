# CLOSING-32 独立审核 r11

## 候选与范围

`BATCH=B03`，`SEQ=25`。以 `artifacts/closing-32/review-r10.md` 为基线，审核 `rem-r10.md` 对应的工作树。Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。整改报告 SHA-256 为 `703576e7f7ea5cc423d7d47123c23f5a889f15a32e63466fa438be5b974e3103`。将 `src/`、`tests/` 和三份账目的 1788 个路径排序，每行记录文件 SHA-256、两个空格、路径与 LF，所得清单 SHA-256 为 `92acaaa5c6c2b90faf0289c1fd595cb010ecc9f4f9e2ff00988095055255e8cd`。

## F-12 仍阻断

G-CAND-155、162–165 要求核实已保存目标确系同一账号的真实正常主页，排除错误和拦截页，证据不足时保持不确定。原件为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1025–1046`。本轮复核相同的维护告示、资料内可用性说明、字符引用和隐藏断行，以及改动的 Pixiv 直接消费链。依 `REVIEW.md` §1.1 记录行为缺口，延续 §4.1 的熔断记录。

**上轮样本实测。** 原样运行 `review-r10.md` §「独立复跑」脚本，退出 0，8/8。无主语维护告示、当前页面主语错误告示与两种拒绝访问文案得到 `uncertain / disabled / 1703196800000`。接稿页说明、隐藏换行及两个正常对照得到 `success / active / 0`。

### 保存主页的 HTTP 200 仍有误恢复与漏恢复

复用停用状态的回环 HTTP 和临时库夹具，登记账号 `db-3` 的已核实主页 `/users/123`。逐例经真实 HTTP 路由停用，推进时钟 30 天，再触发 `runDueProbes()`。实际请求保持同一保存路径，下表的主页响应均为 HTTP 200。

| 独立样本 | 预期 | 实际 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `causeNotice`，独立告示 `Temporarily unavailable due to high traffic. Please try again later.` | 保持停用并复检 | **`success / active / 0`** |
| `causeNoticeControl`，同一告示加 `This page is` | 保持停用并复检 | `uncertain / disabled / 1703196800000` |
| `profileSecondClause`，正常资料 `This page shows my work; requests are unavailable until January.` | 恢复 | **`uncertain / disabled / 1703196800000`** |
| `profileSecondClauseControl`，将同一资料的 `unavailable` 改为 `open` | 恢复 | `success / active / 0` |
| `accessSpaceAlias`，正文 `Access&NonBreakingSpace;denied` | 保持停用并复检 | **`success / active / 0`** |
| `accessSpaceControl`，同一正文改写为 `Access&nbsp;denied` | 保持停用并复检 | `uncertain / disabled / 1703196800000` |

- `page-identity.js:358–368` 的无主语分支枚举原因和目的词，把 `due to high traffic` 也当成正常资料的补语。同一错误页增加主语后走另一分支，告示才被拦截。
- `page-identity.js:361–362` 的 `[^.!?\n]{0,32}?` 可跨分号并吞入第二个主语，实际把 `requests are unavailable` 归到前一子句的 `This page`。这是本轮扩大当前文档主语后可匹配跨度引入的正常页回归。
- `page-identity.js:11–23,387–389` 的有限命名引用解码对两个等价空白写法给出不同判定。独立以 Python 标准库 `html.unescape` 核对，两者都解码为 `Access\xa0denied`（同一个 U+00A0）。生产解码只处理其中的 `&nbsp;`，另一写法使拒绝访问文案漏拦。
- 两个误恢复样本由 `src/server/account-health/probe-verdict.js:94–105` 判为成功，再由 `src/server/account-health/probe-runner.js:57–71,204–209` 恢复账号并停止复检。正常资料页的反例经同一路径保留停用及复检。

### 复跑 D 站夹具

从仓库根目录执行，复用 r9 已存档的停用和探活脚本，仅替换用例表。独立执行退出 1，6 例中 3 个对照通过，另 3 例结果与预期相反。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { exit 2 }
$caseBlock=@'
const cases = [
  ['causeNotice', '<main><h1>db-3</h1><p>Temporarily unavailable due to high traffic. Please try again later.</p></main>', 'uncertain'],
  ['causeNoticeControl', '<main><h1>db-3</h1><p>This page is temporarily unavailable due to high traffic. Please try again later.</p></main>', 'uncertain'],
  ['profileSecondClause', '<main><h1>db-3</h1><p>This page shows my work; requests are unavailable until January.</p></main>', 'success'],
  ['profileSecondClauseControl', '<main><h1>db-3</h1><p>This page shows my work; requests are open until January.</p></main>', 'success'],
  ['accessSpaceAlias', '<main><h1>db-3</h1><p>Access&NonBreakingSpace;denied</p></main>', 'uncertain'],
  ['accessSpaceControl', '<main><h1>db-3</h1><p>Access&nbsp;denied</p></main>', 'uncertain'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{ param($match) $caseBlock })
$program | node --input-type=module -
exit $LASTEXITCODE
```

### P 站直接消费链回归

`src/server/account-health/page-identity.js:16–18` 的新解码器用 `[a-z]` 匹配命名引用起点，合法的 `&QUOT;` 未进入替换。 `:300–309` 因而无法解析 `meta-preload-data`。 `src/server/account-health/probe-verdict.js:83–92` 的现有生产调用会返回 `uncertain('not_normal_homepage')`，未调用相同 UID 的平台二次核实接口。本轮变更前的解码表达式可在 `artifacts/closing-32/scratch/revert-r10.mjs:36–42` 查到 `/gi`。以下独立命令只在内存中将候选的单一解码函数换成上一版表达式，两个版本都调用真实导出的 `confirmHomepageIdentity`，均只注入本地接口回执。

```powershell
@'
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const path=resolve('src/server/account-health/page-identity.js');
const original=readFileSync(path,'utf8');
const platform=pathToFileURL(resolve('src/server/platform/pixiv-user-verdict.js')).href;
const decoder=String.raw`function decodeEntities(text) {
  const entities = {
    '&quot;': '"', '&#34;': '"', '&#x22;': '"', '&apos;': "'", '&#39;': "'", '&#x27;': "'",
    '&lt;': '<', '&gt;': '>', '&amp;': '&',
  };
  return text.replace(/&(?:quot|#34|#x22|apos|#39|#x27|lt|gt|amp);/gi, (token) => entities[token.toLowerCase()] ?? token);
}`;
const old=original.replace(/function decodeEntities\(text\) \{[\s\S]*?\r?\n\}/,decoder);
assert.notEqual(old,original);
const load=source=>import('data:text/javascript;base64,'+Buffer.from(source.replace('../platform/pixiv-user-verdict.js',platform)).toString('base64'));
const markup='<html><body><meta name="preload-data" content=\'{&QUOT;user&QUOT;:{&QUOT;18026&QUOT;:{&QUOT;userId&QUOT;:&QUOT;18026&QUOT;}}}\'></body></html>';
for (const [name,source] of [['candidate',original],['previousDecoderOnly',old]]) {
 const {confirmHomepageIdentity}=await load(source);
 let returned=0;
 const value=await confirmHomepageIdentity({body:markup},{origin:'https://www.pixiv.net',uid:'18026'},()=>{
  returned++;
  return {ok:true,status:200,body:{error:false,body:{userId:18026}}};
 });
 console.log(name,JSON.stringify(value),'lookup='+returned);
 assert.equal(value.urlConfirmed,name==='previousDecoderOnly');
 assert.equal(returned,name==='previousDecoderOnly'?1:0);
}
'@ | node --input-type=module -
```

输出为 `candidate {"urlConfirmed":false,"reason":"not_normal_homepage"} lookup=0` 与 `previousDecoderOnly {"urlConfirmed":true} lookup=1`，对比断言通过。另用当前候选验证文字引号（正文含自闭合 SVG）、小写命名引号、十六进制引号三形态，均确认 UID 18026 并调用一次 `/ajax/user/18026?full=1`。未闭合 SVG 不确认且调用 0 次。P 站的 SVG 修复保持有效，大写命名引号是共享解码器本轮引入的独立回归。

## 模块、调用方和账目

- `nextToken` 仍是单一记号入口（`page-identity.js:115–138,169,254`）。`contentEnd` 的两个调用点 `:183–184,276–277` 先筛原始文本和需跳过的元素，`:193–197` 保持三种分发，未重现之前的重复校验或不可达兜底。
- 归属快照 `contract-snapshot-rem-r10.json` 为 520 个模块、31 个状态持有者。实际导出仍只有 `isNormalHomepage`、`confirmHomepageIdentity`，唯一生产调用方为 `probe-verdict.js:8,87,98`。移除账号主页身份核验职责时，两条页面证据输出均失去意义。模块调用公开的 `pixivUserVerdict` 和注入的取证函数。本轮无新增导出、继承或模块级状态。
- 对照 `rows-update-r10.json` 的 seq 148、156、158（G-CAND-155、163、165）。`fill.json`、`rule-table.md`、验收矩阵三处在实现位置、验收计划、实际证据和状态上各 3/3 一致。B03 表 196 行，工作矩阵 555 行，原件 536 行前六列逐行一致。本轮更新的 `page-identity.js` 锚点和新增用例可定位。seq 148 的旧行号偏移在上轮已记录。

## 门禁

| 指令或范围 | 独立实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按 Git 钩子后缀检查大于 20000 B 的代码文件 | `CODE_COUNT=0`，最大代码文件 `tests/integration/waterfall/view.test.js` 为 19926 B |
| B03 与账号健康单元、集成及 946⑤、835、831 直接消费方 | 81 个文件，`tests 410 / pass 410 / fail 0 / skipped 0`，退出 0 |

全仓执行 node --test --test-concurrency=1，使用 Node v24.21.0、rg 15.2.0，测试进程内移除 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY。退出 0，实得 tests 3269 / pass 3268 / fail 0 / cancelled 0 / skipped 1，耗时 793357.9678 ms。未传入跳过参数。

单独用短期子进程验证 Windows 的 taskkill /T /F，退出 1，输出「错误: 拒绝访问」。JXL 恢复模式用例的清理钩子位于 tests/integration/image/80-desktop-entry-jxl.test.mjs:114–120。核实全仓测试专属 JXL worker、派生的回环测试服务及 /api/health 返回 db_corrupt 后，仅结束该临时子服务。原命令记录「✔ 80 npm start 在解码器缺失时仍能进入数据库恢复模式 (42124.4229ms)」后继续。

固定端口 7911–7918 被占用，端口池测试执行内置的退化断言。唯一跳过项为「r5 B1 监听不过」，原因同为候选端口全部被占用。全仓退出后，候选指纹、其余工作树状态指纹与开审一致，Git HEAD 未变。

## 判定

r10 的四个具体反例已修复，原重复词法和不可达分支保持关闭。F-12 仍阻断。D 站独立复跑有两例错误页误恢复、一例正常页漏恢复。共享解码器另使 P 站合法的大写命名引号无法进入 UID 核实。功能完整未通过，五项判据未同时成立。仅写入本报告，未提交。

CLOSING32_AUDIT_R11: FAIL
